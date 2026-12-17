#!/usr/bin/env node
/**
 * Filtro de IA (Gemini) para fuentes candidatas.
 *
 * El rastreador y la búsqueda web descartan dominios cuyo título no dice
 * «courses», «training» ni «erasmus» (p. ej. VisitEDUfinn o Spain Internship).
 * Este paso lee la portada de esos dominios «dudosos» y pregunta a Gemini si
 * son un proveedor de formación para profesorado, un anfitrión de job
 * shadowing o una intermediaria Erasmus+. Los que confirma pasan a la misma
 * cola de Fuentes candidatas, con la evidencia del filtro.
 *
 * Nivel gratuito de Gemini: basta una clave GEMINI_API_KEY (Google AI Studio,
 * sin tarjeta). Sin la clave, el paso se salta. Nunca publica: solo propone.
 * Cada dominio se pregunta una vez (queda en llm-informe.json).
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  textoVisible, tituloDe, sitioDe, nombreDeTitle, esAparcado, paisDe, tipoDe,
  normaliza, dominioBase, detectarApi, pide, leerJSON,
} from './fuentes-lib.mjs';

const KEY = process.env.GEMINI_API_KEY || '';
if (!KEY) {
  console.log('Sin GEMINI_API_KEY: no se revisa con IA (se salta).');
  process.exit(0);
}

const RAIZ = path.resolve(process.cwd());
const DUDOSAS = path.join(RAIZ, 'fuentes-dudosas.json');
const SALIDA = path.join(RAIZ, 'fuentes-candidatas.json');
const INFORME = path.join(RAIZ, 'llm-informe.json');
const APROBADAS = path.join(RAIZ, 'fuentes-candidatas-aprobadas.json');
const DESCARTADAS = path.join(RAIZ, 'fuentes-candidatas-descartadas.json');
const BASE = (process.env.GEMINI_URL || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/$/, '');
const MAX = Number(process.env.GEMINI_MAX || 8);     // dominios por ejecución
const LOTE = 4;                                     // dominios por pregunta
const PAUSA = Number(process.env.PAUSA || 300);

function cargarDatos() {
  const s = {};
  new Function('window', fs.readFileSync(path.join(RAIZ, 'assets', 'datos.js'), 'utf8'))(s);
  return s.DATA || {};
}

/** Modelos gratuitos en orden preferente: Flash-Lite estables, Flash estables, alias. */
function ordenaModelos(nombres) {
  const num = n => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? Number(m[1]) : 0; };
  const utiles = nombres.filter(n => /^gemini/i.test(n)
    && !/image|tts|audio|live|omni|embedding|lyria|nano|pro\b|thinking|exp\b|experimental/i.test(n));
  const estables = utiles.filter(n => !/preview/i.test(n));
  const flashLite = estables.filter(n => /flash-lite/i.test(n)).sort((a, b) => num(b) - num(a));
  const flash = estables.filter(n => /flash/i.test(n) && !/flash-lite/i.test(n)).sort((a, b) => num(b) - num(a));
  const alias = ['gemini-flash-lite-latest', 'gemini-flash-latest'].filter(n => utiles.includes(n));
  const preview = utiles.filter(n => /preview/i.test(n)).sort((a, b) => num(b) - num(a));
  return [...new Set([...flashLite, ...flash, ...alias, ...preview])];
}

async function elegirModelos() {
  if (process.env.GEMINI_MODEL) return [process.env.GEMINI_MODEL];
  try {
    const r = await fetch(`${BASE}/models?key=${encodeURIComponent(KEY)}`);
    if (!r.ok) { console.log('No se pudo listar modelos:', r.status); return []; }
    const j = await r.json();
    const ms = (j.models || [])
      .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map(m => String(m.name || '').replace(/^models\//, ''));
    return ordenaModelos(ms);
  } catch (e) { console.log('No se pudo listar modelos:', e.message); return []; }
}

function promptDe(items) {
  const lineas = items.map((it, i) =>
    `${i + 1}. dominio: ${it.dominio} | título: ${(it.title || '').slice(0, 100)} | texto: ${(it.texto || '').slice(0, 900)}`);
  return `Eres el filtro de un buscador de formación Erasmus+ para profesorado de Formación Profesional.
Para cada web (dominio, título y texto de su portada) decide si sirve como fuente del buscador.
- "util": true si ofrece cursos de formación para profesorado, acoge job shadowing o movilidad de profesorado, es un instituto/universidad que puede acoger, o es una empresa intermediaria de movilidad Erasmus+.
- "util": false si no tiene relación (agencia nacional, ministerio, revista, noticias, portal generalista, empresa ajena, blog suelto...).
Devuelve SOLO este JSON, sin texto alrededor:
{"resultados":[{"id":1,"util":true,"tipo":"organizadora|intermediaria|instituto|universidad|no","pais":"","confianza":"alta|media|baja","motivo":"máx. 12 palabras"}]}
Webs:
${lineas.join('\n')}`;
}

async function preguntarCon(modelo, items) {
  const body = {
    contents: [{ parts: [{ text: promptDe(items) }] }],
    generationConfig: { temperature: 0, responseMimeType: 'application/json' },
  };
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 60000);
  try {
    const r = await fetch(`${BASE}/models/${encodeURIComponent(modelo)}:generateContent?key=${encodeURIComponent(KEY)}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: c.signal,
    });
    const txt = await r.text();
    if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + txt.slice(0, 160));
    const j = JSON.parse(txt);
    const salida = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts || [])
      .map(p => p.text || '').join('').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    const ini = salida.indexOf('[');
    const iniObj = salida.indexOf('{');
    let datos;
    try { datos = JSON.parse(salida); } catch {
      const desde = ini >= 0 && (iniObj < 0 || ini < iniObj) ? ini : iniObj;
      datos = JSON.parse(salida.slice(desde, salida.lastIndexOf(salida.trim().startsWith('[') ? ']' : '}') + 1));
    }
    const lista = Array.isArray(datos) ? datos : (datos.resultados || datos.result || []);
    return lista;
  } finally { clearTimeout(t); }
}

/** Prueba los modelos en orden hasta que uno responda (uno retirado o lento no rompe el lote). */
async function preguntarLote(modelos, items, preferido) {
  const lista = preferido ? [preferido, ...modelos.filter(m => m !== preferido)] : modelos;
  let ultimo;
  for (const m of lista.slice(0, 6)) {
    try { const r = await preguntarCon(m, items); return { modelo: m, res: r }; }
    catch (e) {
      ultimo = e;
      const recuperable = /^HTTP (400|403|404)/.test(e.message) || e.name === 'AbortError' || /timeout|aborted/i.test(e.message);
      console.log('  · modelo', m, '→', e.message.slice(0, 80));
      if (!recuperable) break;
    }
  }
  throw ultimo || new Error('sin modelos');
}

async function principal() {
  const fecha = new Date().toISOString().slice(0, 10);
  const DATA = cargarDatos();
  const domConocidos = new Set();
  const nomConocidos = new Set();
  for (const e of [...(DATA.ENTIDADES || []), ...(DATA.FUENTES || [])]) {
    for (const u of [e.web, e.base, e.url]) { if (!u) continue; try { domConocidos.add(dominioBase(new URL(u).hostname)); } catch { /* nada */ } }
    if (e.nombre) nomConocidos.add(normaliza(e.nombre));
  }
  const aprobadas = leerJSON(APROBADAS, { lista: [] });
  const descartadas = leerJSON(DESCARTADAS, { lista: [] });
  const decididas = new Set();
  [...(aprobadas.lista || []), ...(descartadas.lista || [])].forEach(c => {
    if (c && c.dominio) decididas.add(c.dominio);
    if (c && c.nombre) decididas.add('n:' + normaliza(c.nombre));
  });

  const previas = leerJSON(SALIDA, { candidatas: [] });
  const enCola = new Set((previas.candidatas || []).map(c => c && c.dominio));
  const prevInf = leerJSON(INFORME, {});
  const vistas = prevInf.vistas || {};

  const dud = leerJSON(DUDOSAS, { lista: [] });
  const cola = (dud.lista || []).filter(d =>
    d && d.dominio && !decididas.has(d.dominio) && !decididas.has('n:' + (d.nombre || '')) && !domConocidos.has(d.dominio) && !enCola.has(d.dominio) && !vistas[d.dominio]);
  if (!cola.length) {
    console.log('Filtro IA: no hay dominios dudosos pendientes.');
    return;
  }

  const modelos = await elegirModelos();
  if (!modelos.length) { console.log('Filtro IA: la clave no ofrece modelos generateContent; no se sigue.'); return; }
  console.log(`Filtro IA: ${Math.min(MAX, cola.length)} de ${cola.length} dudosas · candidatos: ${modelos.slice(0, 4).join(', ')}${modelos.length > 4 ? '…' : ''}`);

  const lote = cola.slice(0, MAX);
  const items = [];
  const procesados = new Set();   // salen de la cola: portada resuelta o clasificada
  for (const d of lote) {
    const base = 'https://' + d.host + '/';
    const r = await pide(d.url || base, 1);
    if (r.estado !== 'ok') { vistas[d.dominio] = { fecha, util: false, motivo: 'no responde (' + r.estado + ')', intentos: 1 }; procesados.add(d.dominio); continue; }
    const title = tituloDe(r.html);
    if (!title || esAparcado(title)) { vistas[d.dominio] = { fecha, util: false, motivo: 'título vacío o dominio aparcado', intentos: 1 }; procesados.add(d.dominio); continue; }
    items.push({ dominio: d.dominio, host: d.host, base, html: r.html, title, texto: textoVisible(r.html, 1000), evidencia: d.evidencia || '', estado: r.codigo || 0 });
    await new Promise(res => setTimeout(res, PAUSA));
  }

  const resultados = [];
  const fallidos = [];
  let modelo = '';
  for (let i = 0; i < items.length; i += LOTE) {
    const parte = items.slice(i, i + LOTE);
    try {
      const q = await preguntarLote(modelos, parte, modelo);
      modelo = q.modelo;
      q.res.forEach((x, k) => {
        const it = parte[(Number(x.id) || (k + 1)) - 1] || parte[k];
        if (it) { resultados.push({ item: it, r: x }); procesados.add(it.dominio); }
      });
    } catch (e) {
      console.log('  ! pregunta falló (quedan en cola):', e.message);
      parte.forEach(it => fallidos.push(it.dominio));
    }
    await new Promise(res => setTimeout(res, PAUSA));
  }

  let promovidas = 0;
  for (const { item, r } of resultados) {
    const veredicto = {
      fecha, util: !!r.util, tipo: r.tipo || 'no', pais: r.pais || '',
      confianza: r.confianza || 'media', motivo: String(r.motivo || '').slice(0, 120),
    };
    vistas[item.dominio] = veredicto;
    if (!r.util || (r.confianza || 'media') === 'baja') continue;
    const nombre = sitioDe(item.html) || nombreDeTitle(item.title) || item.host;
    if (nombre.length < 3 || nomConocidos.has(normaliza(nombre))) continue;
    let eps = [];
    try { eps = await detectarApi(item.base); } catch { /* sin API */ }
    const tipos = ['organizadora', 'intermediaria', 'instituto', 'universidad'];
    previas.candidatas = previas.candidatas || [];
    previas.candidatas.push({
      dominio: item.dominio, base: item.base, web: item.base, nombre,
      pais: r.pais || paisDe(nombre, item.base),
      tipo: tipos.includes(r.tipo) ? r.tipo : tipoDe(nombre, item.dominio),
      api: eps.length > 0, eps, html: eps.length ? '' : item.base + '?s=',
      estado_http: item.estado, title: item.title,
      evidencia: 'filtro IA (Gemini): ' + veredicto.motivo + ' · «' + item.title.slice(0, 80) + '»',
      confianza: veredicto.confianza, detectado: fecha, origen: 'llm',
    });
    promovidas++;
    nomConocidos.add(normaliza(nombre));
  }

  // Los procesados salen de la cola (decisión tomada: vista o promovida).
  const restantes = (dud.lista || []).filter(d => !procesados.has(d.dominio));
  fs.writeFileSync(DUDOSAS, JSON.stringify({ generado: fecha, lista: restantes }, null, 1));
  fs.writeFileSync(SALIDA, JSON.stringify({ generado: fecha, candidatas: previas.candidatas || [] }, null, 1));

  // Historial acotado (últimos 3000 vistos).
  const claves = Object.keys(vistas);
  if (claves.length > 3000) claves.slice(0, claves.length - 3000).forEach(k => delete vistas[k]);
  fs.writeFileSync(INFORME, JSON.stringify({
    fecha, modelo: modelo || (modelos[0] || ''), revisadas: procesados.size, promovidas, vistas,
  }, null, 1));

  // Cuota del mes (correo semanal): dominios enviados a Gemini este mes.
  const CUOTA = path.join(RAIZ, 'cuota.json');
  const mes = new Date().toISOString().slice(0, 7);
  const cq = leerJSON(CUOTA, {}) || {};
  const antes = cq.mes === mes ? Number(cq.gemini) || 0 : 0;
  fs.writeFileSync(CUOTA, JSON.stringify({ ...cq, mes, gemini: antes + items.length, actualizado: new Date().toISOString() }, null, 1));

  console.log(`Filtro IA: modelo ${modelo || '—'} · ${procesados.size} resueltas · ${resultados.length} clasificadas · ${promovidas} promovidas a candidatas · en cola de candidatas: ${(previas.candidatas || []).length} · quedan ${restantes.length} dudosas${fallidos.length ? ' · ' + fallidos.length + ' sin clasificar (siguen en cola)' : ''}`);
  for (const { item, r } of resultados) {
    console.log(`  ${r.util ? '✓' : '✗'} ${item.dominio} · ${r.util ? (r.tipo || '') + ' · ' + (r.pais || 'sin país') + ' · ' + (r.confianza || '') : 'no útil'} · ${r.motivo || ''}`);
  }
}

principal().catch(e => { console.error('Error:', e.message); process.exit(1); });
