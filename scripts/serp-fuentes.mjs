#!/usr/bin/env node
/**
 * Búsqueda web (SerpApi) de FUENTES CANDIDATAS.
 *
 * Las webs conocidas solo enlazan a quien tienen cerca; este paso pregunta a
 * un buscador por proveedores de formación y anfitriones de job shadowing y
 * propone los dominios nuevos. Usa la misma verificación que el rastreador de
 * fuentes (portada HTTP 200, <title> real, señal de oferta + docencia, API de
 * WordPress) y los deja en la misma cola (fuentes-candidatas.json), donde se
 * aprueban o descartan en la web.
 *
 * NUNCA publica nada: solo propone. Necesita la variable SERPAPI_KEY (secreta
 * en la Action). Sin ella se salta sin error. Las consultas van por turnos:
 * cada ejecución hace SERP_MAX y apunta en serp-informe.json por dónde sigue.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  RUIDO, esSenalFuerte, normaliza, dominioBase, tituloDe, sitioDe, nombreDeTitle,
  esAparcado, paisDe, tipoDe, detectarApi, pide, leerJSON,
} from './fuentes-lib.mjs';

const KEY = process.env.SERPAPI_KEY || '';
if (!KEY) {
  console.log('Sin SERPAPI_KEY: no se ejecuta la búsqueda web.');
  process.exit(0);
}

const RAIZ = path.resolve(process.cwd());
const DATOS = path.join(RAIZ, 'assets', 'datos.js');
const SALIDA = path.join(RAIZ, 'fuentes-candidatas.json');
const INFORME = path.join(RAIZ, 'serp-informe.json');
const APROBADAS = path.join(RAIZ, 'fuentes-candidatas-aprobadas.json');
const DESCARTADAS = path.join(RAIZ, 'fuentes-candidatas-descartadas.json');

const MAX_CONSULTAS = Number(process.env.SERP_MAX || 4);
const MAX_NUEVAS = Number(process.env.SERP_MAX_NUEVAS || 10);
const PAUSA = Number(process.env.PAUSA || 200);

/** Consultas: se rotan por turnos. En inglés, que devuelve más proveedores. */
const CONSULTAS = [
  '"Erasmus+" "job shadowing" vocational teachers host organisation',
  '"job shadowing" Erasmus+ VET college courses',
  'Erasmus+ teacher training courses "job shadowing" Italy',
  'Erasmus+ teacher training courses Spain "job shadowing"',
  '"Erasmus+" "staff mobility" courses teachers training provider',
  '"cursos Erasmus+" "job shadowing" profesores formación profesional',
  'Erasmus+ KA1 courses teachers CLIL "teacher training"',
  '"Erasmus+" "job shadowing" school host "training courses"',
  'Erasmus+ "teacher training courses" Ireland Malta',
  '"Erasmus+" course providers teachers "staff mobility"',
  'Erasmus+ "job shadowing" VET hosting partner organisation',
  'Erasmus+ courses teachers "special needs" training provider',
];

function cargarDatos() {
  const s = {};
  new Function('window', fs.readFileSync(DATOS, 'utf8'))(s);
  return s.DATA || {};
}

async function serp(q) {
  const u = 'https://serpapi.com/search.json?engine=google&num=20&hl=en&gl=us&q='
    + encodeURIComponent(q) + '&api_key=' + encodeURIComponent(KEY);
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 30000);
  try {
    const r = await fetch(u, { signal: c.signal });
    const j = await r.json();
    if (j.error) return { error: j.error, organic: [] };
    return { organic: j.organic_results || [] };
  } catch (e) {
    return { error: e.name, organic: [] };
  } finally { clearTimeout(t); }
}

async function principal() {
  const DATA = cargarDatos();
  const fecha = new Date().toISOString().slice(0, 10);

  // Dominios que ya conocemos: no se proponen otra vez.
  const conocidos = new Set();
  const nomConocidos = new Set();
  for (const e of [...(DATA.ENTIDADES || []), ...(DATA.FUENTES || []), ...(DATA.PORTALES || [])]) {
    const urls = [e.web, e.base, e.url, e.u];
    for (const u of urls) { if (!u) continue; try { conocidos.add(dominioBase(new URL(u).hostname)); } catch { /* nada */ } }
    if (e.nombre || e.n) nomConocidos.add(normaliza(e.nombre || e.n));
  }
  const extra = leerJSON(path.join(RAIZ, 'datos-extra.json'), { semillas: [] });
  for (const u of (extra.semillas || [])) { try { conocidos.add(dominioBase(new URL(u).hostname)); } catch { /* nada */ } }

  const previas = leerJSON(SALIDA, { candidatas: [] });
  const aprobadas = leerJSON(APROBADAS, { lista: [] });
  const descartadas = leerJSON(DESCARTADAS, { lista: [] });
  const decididas = new Set();
  [...(aprobadas.lista || []), ...(descartadas.lista || [])].forEach(c => {
    if (c && c.dominio) decididas.add(c.dominio);
    if (c && c.nombre) decididas.add('n:' + normaliza(c.nombre));
  });
  const pendientesPrev = (previas.candidatas || []).filter(c =>
    c && c.dominio && !decididas.has(c.dominio) && !decididas.has('n:' + normaliza(c.nombre || '')) && !conocidos.has(c.dominio));
  const yaEnCola = new Set(pendientesPrev.map(c => c.dominio));

  const infPrev = leerJSON(INFORME, {});
  const inicio = Number(infPrev.siguiente) || 0;
  const lote = [];
  for (let i = 0; i < Math.min(MAX_CONSULTAS, CONSULTAS.length); i++) lote.push(CONSULTAS[(inicio + i) % CONSULTAS.length]);
  const siguiente = (inicio + lote.length) % CONSULTAS.length;

  const nuevas = [];
  const dudosos = [];   // descartadas por el patrón: las mira el filtro de IA
  const brutos = new Map();   // dominio → { host, url, titulo, consulta }
  for (const q of lote) {
    const r = await serp(q);
    if (r.error) { console.log('SerpApi:', r.error); break; }
    for (const x of r.organic) {
      const link = x.link || '';
      let u;
      try { u = new URL(link); } catch { continue; }
      if (!/^https?:$/.test(u.protocol)) continue;
      const host = u.hostname.replace(/^www\./, '').toLowerCase();
      const dom = dominioBase(host);
      if (!dom || RUIDO.has(host) || RUIDO.has(dom)) continue;
      if (conocidos.has(dom) || decididas.has(dom) || yaEnCola.has(dom) || brutos.has(dom)) continue;
      if (/\.(pdf|docx?|pptx?|xlsx?|zip|jpg|jpeg|png|gif|webp|mp4|mp3)(\?|$)/i.test(u.pathname)) continue;
      brutos.set(dom, { dominio: dom, host, url: link.replace(/#.*$/, ''), titulo: x.title || '', consulta: q });
    }
    console.log(`  «${q.slice(0, 50)}» → ${r.organic.length} resultados`);
    await new Promise(res => setTimeout(res, PAUSA));
  }
  console.log('dominios nuevos candidatos:', brutos.size);

  // Verificación de cada dominio, igual que el rastreador de fuentes.
  for (const b of [...brutos.values()].slice(0, MAX_NUEVAS)) {
    const base = 'https://' + b.host + '/';
    const r = await pide(base, 1);
    if (r.estado !== 'ok') { console.log('  ✗', b.host, r.estado, r.codigo || ''); continue; }
    const title = tituloDe(r.html);
    if (!title || esAparcado(title)) continue;
    if (!esSenalFuerte(title + ' ' + b.host.replace(/[-.]+/g, ' '))) {
      console.log('  ✗ sin señal:', b.host, '·', title.slice(0, 50));
      dudosos.push({ dominio: b.dominio, host: b.host, url: base, texto: (b.titulo || '').slice(0, 120), evidencia: 'búsqueda web «' + b.consulta + '»', detectado: fecha });
      continue;
    }
    if (/\b(national agency|agencia nacional|narodowa agencja|nationale agentur|agentstvo|ministry|ministerio|european commission)\b/i.test(title)) continue;
    const nombre = sitioDe(r.html) || nombreDeTitle(title) || b.host;
    if (nombre.length < 3 || nomConocidos.has(normaliza(nombre))) continue;

    let web = base;
    if (b.url && b.url.replace(/\/$/, '') !== base.replace(/\/$/, '')) {
      const rd = await pide(b.url, 1);
      if (rd.estado === 'ok') web = b.url;
    }
    const eps = await detectarApi(base);
    nuevas.push({
      dominio: b.dominio,
      base,
      web,
      nombre,
      pais: paisDe(nombre, base),
      tipo: tipoDe(nombre, b.dominio),
      api: eps.length > 0,
      eps,
      html: eps.length ? '' : base + '?s=',
      estado_http: r.codigo || 0,
      title,
      evidencia: 'búsqueda web «' + b.consulta + '» · «' + (b.titulo || '').slice(0, 90) + '»',
      confianza: 'media',
      detectado: fecha,
      origen: 'serpapi',
    });
    console.log('  ✓', nombre, '·', base, eps.length ? '· API: ' + eps.join('+') : '· sin API', b.pais ? '· ' + paisDe(nombre, base) : '');
    await new Promise(res => setTimeout(res, PAUSA));
  }

  // Los dominios que el patrón no reconoce van a la cola del filtro de IA.
  const DUDOSAS = path.join(RAIZ, 'fuentes-dudosas.json');
  const INF_LLM = path.join(RAIZ, 'llm-informe.json');
  if (dudosos.length) {
    const prevDud = leerJSON(DUDOSAS, { lista: [] });
    const vistasLlm = new Set(Object.keys(leerJSON(INF_LLM, {}).vistas || {}));
    const vistos = new Set(prevDud.lista.map(d => d.dominio));
    const lista = prevDud.lista.filter(d => d && !decididas.has(d.dominio) && !conocidos.has(d.dominio));
    let n = 0;
    for (const d of dudosos) {
      if (vistos.has(d.dominio) || vistasLlm.has(d.dominio) || conocidos.has(d.dominio) || decididas.has(d.dominio) || yaEnCola.has(d.dominio)) continue;
      lista.push(d); vistos.add(d.dominio); n++;
      if (lista.length >= 120) break;
    }
    fs.writeFileSync(DUDOSAS, JSON.stringify({ generado: fecha, lista: lista.slice(-120) }, null, 1));
    if (n) console.log('  dudosas para el filtro de IA: +' + n + ' (cola ' + lista.length + ')');
  }

  const out = pendientesPrev.concat(nuevas);
  fs.writeFileSync(SALIDA, JSON.stringify({ generado: fecha, candidatas: out }, null, 1));
  fs.writeFileSync(INFORME, JSON.stringify({
    fecha, consultas: lote, siguiente, total_consultas: (Number(infPrev.total_consultas) || 0) + lote.length,
    dominios: brutos.size, nuevos: nuevas.length, pendientes: out.length,
  }, null, 1));

  // Cuota del mes (para el correo semanal): consultas SerpApi gastadas este mes.
  const CUOTA = path.join(RAIZ, 'cuota.json');
  const mes = new Date().toISOString().slice(0, 7);
  const cq = leerJSON(CUOTA, {}) || {};
  const antes = cq.mes === mes ? Number(cq.serpapi) || 0 : 0;
  fs.writeFileSync(CUOTA, JSON.stringify({ ...cq, mes, serpapi: antes + lote.length, actualizado: new Date().toISOString() }, null, 1));

  console.log(`Búsqueda web: ${lote.length} consultas · ${brutos.size} dominios nuevos · ${nuevas.length} fuentes candidatas · en cola: ${out.length} (siguiente consulta: ${siguiente + 1})`);
}

principal().catch(e => { console.error('Error:', e.message); process.exit(1); });
