#!/usr/bin/env node
/**
 * Rastreador de FUENTES CANDIDATAS.
 *
 * Recorre las webs de las entidades que ya están en el directorio (ENTIDADES),
 * mira sus enlaces externos (páginas de cursos, socios, Erasmus, job shadowing)
 * y propone como «fuente candidata» todo dominio nuevo que parezca una
 * organizadora o intermediaria de cursos.
 *
 * Por qué existe: el rastreador de entidades candidatas solo lee páginas de las
 * fuentes que ya conocemos. Este da la vuelta: cada entidad aprobada pasa a ser
 * punto de partida para descubrir fuentes nuevas.
 *
 * NUNCA publica nada. Escribe fuentes-candidatas.json y la web las enseña para
 * que una persona las apruebe o las descarte. De cada una deja lo comprobable:
 * dominio, web, estado HTTP, <title> real, país (solo por TLD o nombre), y si
 * su WordPress responde a la API (para que, al aprobarla, el catálogo en vivo
 * la pueda leer).
 *
 * El avance va por turnos (cursor en el informe): cada ejecución revisa un
 * lote de entidades y la siguiente sigue donde se quedó.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  UA, RUIDO, RUTA_INTERES, SENAL_DEBIL, esSenalFuerte, normaliza, dominioBase, dominiosDe,
  enlacesDe, tituloDe, sitioDe, nombreDeTitle, esAparcado, paisDe, tipoDe,
  detectarApi, urlsDeSitemap, pide,
} from './fuentes-lib.mjs';

const RAIZ = path.resolve(process.cwd());
const DATOS = path.join(RAIZ, 'assets', 'datos.js');
const SALIDA = path.join(RAIZ, 'fuentes-candidatas.json');
const INFORME = path.join(RAIZ, 'fuentes-candidatas-informe.json');
const APROBADAS = path.join(RAIZ, 'fuentes-candidatas-aprobadas.json');
const DESCARTADAS = path.join(RAIZ, 'fuentes-candidatas-descartadas.json');

const MAX_ENTIDADES = Number(process.env.MAX_ENTIDADES || 25);
const MAX_PAGINAS = Number(process.env.MAX_PAGINAS || 3);   // por entidad, tras la suya
const MAX_NUEVAS = Number(process.env.MAX_NUEVAS || 15);    // candidatas por ejecución
const MAX_SITEMAP = Number(process.env.MAX_SITEMAP || 2);    // páginas extra desde el sitemap
const PAUSA = Number(process.env.PAUSA || 250);

function cargarDatos() {
  const s = {};
  new Function('window', fs.readFileSync(DATOS, 'utf8'))(s);
  return s.DATA;
}

function leerJSON(p, def) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return def; }
}

async function principal() {
  const DATA = cargarDatos();
  // Webs de partida: las entidades del directorio y también las fuentes aprobadas.
  const entidades = [];
  const vistosOrigen = new Set();
  const agregaWeb = (nombre, url) => {
    if (!url) return;
    let o;
    try { o = new URL(url).origin; } catch { return; }
    if (vistosOrigen.has(o)) return;
    vistosOrigen.add(o);
    entidades.push({ nombre, web: url });
  };
  (DATA.ENTIDADES || []).forEach(e => agregaWeb(e.nombre, e.web || e.base));
  (DATA.FUENTES || []).forEach(f => agregaWeb(f.nombre, f.base || f.web));

  const domConocidos = new Set();
  const nomConocidos = new Set();
  for (const e of [...(DATA.ENTIDADES || []), ...(DATA.FUENTES || [])]) {
    dominiosDe(e).forEach(d => { if (d) domConocidos.add(d); });
    if (e.nombre) nomConocidos.add(normaliza(e.nombre));
  }
  // Lo que ya es candidata a entidad no se propone como fuente.
  for (const f of ['candidatas.json', 'candidatas-aprobadas.json', 'candidatas-descartadas.json']) {
    const j = leerJSON(path.join(RAIZ, f), {});
    [...(j.candidatas || []), ...(j.lista || [])].forEach(c => { if (c && c.dominio) domConocidos.add(c.dominio); });
  }

  const previas = leerJSON(SALIDA, { candidatas: [] });
  const aprobadas = leerJSON(APROBADAS, { lista: [] });
  const descartadas = leerJSON(DESCARTADAS, { lista: [] });
  const decididas = new Set();
  [...(aprobadas.lista || []), ...(descartadas.lista || [])].forEach(c => {
    if (c && c.dominio) decididas.add(c.dominio);
    if (c && c.nombre) decididas.add('n:' + normaliza(c.nombre));
  });

  // Las pendientes de días anteriores siguen en la cola (no se pierden).
  const pendientesPrev = (previas.candidatas || []).filter(c =>
    c && c.dominio && !decididas.has(c.dominio) && !decididas.has('n:' + normaliza(c.nombre || '')) && !domConocidos.has(c.dominio));
  const yaVistos = new Set(pendientesPrev.map(c => c.dominio));

  const infPrev = leerJSON(INFORME, {});
  const inicio = entidades.length ? (Number(infPrev.siguiente) || 0) % entidades.length : 0;
  const lote = [];
  for (let i = 0; i < Math.min(MAX_ENTIDADES, entidades.length); i++) lote.push(entidades[(inicio + i) % entidades.length]);
  const siguiente = entidades.length ? (inicio + lote.length) % entidades.length : 0;

  const fecha = new Date().toISOString().slice(0, 10);
  const informe = { fecha, entidades: entidades.length, revisadas: 0, paginas: 0, nuevas: 0, pendientes: 0, siguiente, detalle: [] };
  const nuevas = [];

  const brutos = new Map();   // dominio → { url, texto, evidencia, puntos }
  const dudosos = new Map();  // dominios con señal débil: los revisa el filtro de IA
  const anotaEnlace = (href, texto, evidencia, propio) => {
    let u;
    try { u = new URL(href); } catch { return; }
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    const dom = dominioBase(host);
    if (!dom || dom === propio) return;
    if (RUIDO.has(host) || RUIDO.has(dom)) return;
    if (domConocidos.has(dom) || decididas.has(dom) || yaVistos.has(dom)) return;
    if (/\.(pdf|docx?|pptx?|xlsx?|zip|jpg|jpeg|png|gif|webp|mp4|mp3)(\?|$)/i.test(u.pathname)) return;
    let ruta = u.pathname;
    try { ruta = decodeURIComponent(ruta); } catch { /* nada */ }
    const cadena = (texto || '') + ' ' + (host + ' ' + ruta).replace(/[-_/.]+/g, ' ');
    if (!esSenalFuerte(cadena)) {
      // Señal débil: puede ser un proveedor cuyo título no dice «courses» ni
      // «training». Se guarda en la cola del filtro de IA (Gemini), que lee su portada.
      if (SENAL_DEBIL.test(cadena) && !dudosos.has(dom)) {
        dudosos.set(dom, { dominio: dom, host, url: u.href.replace(/#.*$/, ''), texto: (texto || '').slice(0, 120), evidencia, detectado: fecha });
      }
      return;
    }
    const puntua = (h) => (/course|curso|training|formazi|formazione|formation|erasmus|mobility|shadow/i.test(h.ruta) ? 2 : 0) + (esSenalFuerte(h.texto || '') ? 2 : 0) + (h.url.split('/').filter(Boolean).length >= 4 ? 1 : 0);
    const previo = brutos.get(dom);
    const puntos = puntua({ url: u.href, ruta: u.pathname, texto });
    if (!previo || puntos > previo.puntos) {
      brutos.set(dom, { dominio: dom, host, url: u.href.replace(/#.*$/, ''), ruta: u.pathname, texto: texto || '', evidencia, puntos });
    }
  };

  for (const e of lote) {
    const entrada = e.web || e.base;
    let origen;
    try { origen = new URL(entrada).origin; } catch { continue; }
    const propio = dominioBase(new URL(origen).hostname);
    informe.revisadas++;

    const r0 = await pide(entrada, 1);
    informe.paginas++;
    if (r0.estado !== 'ok') {
      informe.detalle.push({ entidad: e.nombre, url: entrada, estado: r0.estado, codigo: r0.codigo || 0, enlaces: 0 });
      await new Promise(res => setTimeout(res, PAUSA));
      continue;
    }

    // Páginas de la propia entidad que merece la pena visitar.
    const internas = [];
    const vistasPag = new Set([r0.url || entrada]);
    for (const l of enlacesDe(r0.html, r0.url || entrada)) {
      if (dominioBase(l.host) !== propio) continue;
      if (!RUTA_INTERES.test((l.ruta || '').replace(/[-_/]+/g, ' '))) continue;
      if (vistasPag.has(l.url)) continue;
      vistasPag.add(l.url);
      internas.push(l.url);
      if (internas.length >= MAX_PAGINAS) break;
    }

    // Fase sitemaps: páginas de la propia web que la portada no enlaza
    // (cursos, job shadowing, socios…), sacadas de robots.txt / sitemap.xml.
    const deSitemap = await urlsDeSitemap(origen, propio, MAX_SITEMAP);
    for (const u of deSitemap) {
      if (vistasPag.has(u)) continue;
      vistasPag.add(u);
      internas.push(u);
    }
    if (deSitemap.length) informe.sitemap = (informe.sitemap || 0) + deSitemap.length;

    let enlacesHallados = 0;
    const paginas = [{ url: r0.url || entrada, html: r0.html }];
    for (const u of internas) {
      const r = await pide(u, 1);
      informe.paginas++;
      if (r.estado === 'ok') paginas.push({ url: r.url || u, html: r.html });
      await new Promise(res => setTimeout(res, 150));
    }
    for (const p of paginas) {
      for (const l of enlacesDe(p.html, p.url)) {
        if (dominioBase(l.host) === propio) continue;
        const antes = brutos.size;
        anotaEnlace(l.url, l.texto, 'enlace desde ' + p.url, propio);
        if (brutos.size > antes) enlacesHallados++;
      }
    }
    informe.detalle.push({ entidad: e.nombre, url: entrada, estado: 'ok', paginas: paginas.length, sitemap: deSitemap.length, enlaces: enlacesHallados });
    if (informe.revisadas % 10 === 0) console.log('  … ' + informe.revisadas + '/' + lote.length + ' webs · páginas ' + informe.paginas + ' · brutos ' + brutos.size);
    await new Promise(res => setTimeout(res, PAUSA));
  }

  // Traza de lo que se ha visto antes de verificar (útil para depurar el filtro).
  informe.brutos = [...brutos.values()].map(b => ({ dominio: b.dominio, url: b.url, texto: b.texto, puntos: b.puntos }));

  // Verificación de cada dominio nuevo: portada, título, señal y API de WordPress.
  for (const b of [...brutos.values()].slice(0, MAX_NUEVAS)) {
    const base = 'https://' + b.host + '/';
    const r = await pide(base, 1);
    informe.paginas++;
    if (r.estado !== 'ok') continue;
    const title = tituloDe(r.html);
    if (!title || esAparcado(title)) continue;
    if (!esSenalFuerte(title + ' ' + b.host.replace(/[-.]+/g, ' '))) {   // no parece una web de cursos para docentes
      if (!dudosos.has(b.dominio)) dudosos.set(b.dominio, { dominio: b.dominio, host: b.host, url: base, texto: (b.texto || '').slice(0, 120), evidencia: b.evidencia + ' · portada «' + title.slice(0, 80) + '»', detectado: fecha });
      continue;
    }
    if (/\b(national agency|agencia nacional|narodowa agencja|nationale agentur|agentstvo|ministry|ministerio|european commission)\b/i.test(title)) continue;
    const nombre = sitioDe(r.html) || nombreDeTitle(title) || b.host;
    if (nombre.length < 3) continue;
    if (nomConocidos.has(normaliza(nombre))) continue;

    // ¿La página enlazada sigue viva? Si sí, se guarda como «web»; si no, la portada.
    let web = base;
    if (b.url && b.url.replace(/\/$/, '') !== base.replace(/\/$/, '')) {
      const rd = await pide(b.url, 1);
      informe.paginas++;
      if (rd.estado === 'ok') web = b.url;
    }

    const eps = await detectarApi(base);
    informe.paginas += 1;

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
      evidencia: b.evidencia + (b.texto ? ' · «' + b.texto + '»' : ''),
      confianza: b.puntos >= 3 ? 'alta' : 'media',
      detectado: fecha,
    });
    yaVistos.add(b.dominio);
    await new Promise(res => setTimeout(res, PAUSA));
  }

  // Cola de dudosas para el filtro de IA: entran una vez y salen cuando el LLM las ve.
  const DUDOSAS = path.join(RAIZ, 'fuentes-dudosas.json');
  const INF_LLM = path.join(RAIZ, 'llm-informe.json');
  const prevDud = leerJSON(DUDOSAS, { lista: [] });
  const vistasLlm = new Set(Object.keys(leerJSON(INF_LLM, {}).vistas || {}));
  const vistosDud = new Set(prevDud.lista.map(d => d.dominio));
  const listaDud = prevDud.lista.filter(d => d && !decididas.has(d.dominio) && !domConocidos.has(d.dominio));
  let nuevasDud = 0;
  for (const [dom, d] of dudosos) {
    if (vistosDud.has(dom) || vistasLlm.has(dom) || domConocidos.has(dom) || decididas.has(dom) || yaVistos.has(dom)) continue;
    listaDud.push(d); vistosDud.add(dom); nuevasDud++;
    if (listaDud.length >= 120) break;
  }
  fs.writeFileSync(DUDOSAS, JSON.stringify({ generado: fecha, lista: listaDud.slice(-120) }, null, 1));
  informe.dudosas = nuevasDud;

  const out = pendientesPrev.concat(nuevas);
  informe.nuevas = nuevas.length;
  informe.pendientes = out.length;
  fs.writeFileSync(SALIDA, JSON.stringify({ generado: fecha, candidatas: out }, null, 1));
  fs.writeFileSync(INFORME, JSON.stringify(informe, null, 1));

  console.log(`Entidades revisadas: ${informe.revisadas} de ${entidades.length} (siguiente turno desde la ${siguiente + 1}) · páginas: ${informe.paginas} (${informe.sitemap || 0} de sitemap) · fuentes candidatas nuevas: ${nuevas.length} · en cola: ${out.length} · dudosas +${nuevasDud} (cola ${listaDud.length})`);
  for (const c of nuevas) {
    console.log(`  ${String(c.estado_http || '—').padStart(3)} ${c.tipo.padEnd(13)} ${c.nombre} · ${c.base}${c.eps.length ? ' · API: ' + c.eps.join('+') : ''}${c.pais ? ' · ' + c.pais : ''}`);
  }
  if (!nuevas.length) console.log('Ninguna fuente nueva en este lote.');
}

principal().catch(e => { console.error('Error:', e.message); process.exit(1); });
