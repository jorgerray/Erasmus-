#!/usr/bin/env node
/* Actualiza el catálogo estático:
   1) comprueba los enlaces de las fichas (HEAD y GET de respaldo),
   2) detecta cursos nuevos en las fuentes que publican API de WordPress,
   3) reescribe assets/datos.js y deja un informe.
   Nunca marca un enlace como roto por un 403. */
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(import.meta.dirname, '..');
const rutaDatos = path.join(raiz, 'assets/datos.js');
const informe = { cuando: new Date().toISOString(), enlaces: {}, fuentes: {}, nuevos: 0 };

const src = fs.readFileSync(rutaDatos, 'utf8');
const DATA = {};
new Function('window', src)(DATA);
const D = DATA.DATA;
if (!D) { console.error('No se pudo leer window.DATA'); process.exit(1); }

const AHORA = new Date().toISOString().slice(0, 10);
const UA = 'Mozilla/5.0 (compatible; BuscadorErasmusFP/1.0; +https://github.com/)';

async function comprobar(url) {
  const intento = async (metodo) => {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(url, { method: metodo, redirect: 'follow', headers: { 'User-Agent': UA }, signal: ctl.signal });
      return { code: r.status, final: r.url };
    } catch (e) {
      return { code: 0, error: e.name };
    } finally { clearTimeout(t); }
  };
  let r = await intento('HEAD');
  if (r.code === 405 || r.code === 403 || r.code === 0) r = await intento('GET');
  const c = r.code;
  let estado = 'sin_comprobar';
  if (c >= 200 && c < 300) estado = 'ok';
  else if ([301, 302, 307, 308].includes(c)) estado = 'ok';
  else if (c === 404 || c === 410) estado = 'broken';
  else if ([401, 403, 405, 406, 429, 502].includes(c) || c === 0) estado = 'blocked';
  return { estado, code: c, final: r.final || url };
}

async function conLimite(items, limite, fn) {
  const cola = items.slice();
  const trabajadores = Array.from({ length: limite }, async () => {
    while (cola.length) {
      const it = cola.shift();
      await fn(it);
    }
  });
  await Promise.all(trabajadores);
}

// 1) enlaces de fichas
const enlaces = [];
D.FICHAS.forEach((f) => (f.enlaces || []).forEach((e) => { if (e.url) enlaces.push({ f, e }); }));
let ok = 0, blocked = 0, broken = 0;
await conLimite(enlaces, 8, async ({ e }) => {
  const r = await comprobar(e.url);
  e.estado = r.estado;
  e.fecha = AHORA;
  if (r.final && r.final !== e.url) e.url_final = r.final;
  if (r.estado === 'ok') ok++; else if (r.estado === 'broken') broken++; else blocked++;
});
informe.enlaces = { total: enlaces.length, ok, bloqueados: blocked, rotos: broken };

// 2) fuentes con API de WordPress
const fuentesApi = D.FUENTES.filter((f) => f.base && Array.isArray(f.eps) && f.eps.length);
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const urlsConocidas = new Set(D.HOJA.map((c) => String(c.u || '').replace(/\/$/, '')).filter(Boolean));
const titulosConocidos = new Set(D.HOJA.map((c) => norm(c.t) + '|' + norm(c.o)));
const TOPE = Number(process.env.TOPE_NUEVOS || 120);
const nuevos = [];

await conLimite(fuentesApi, 6, async (f) => {
  let detectados = 0, añadidos = 0;
  for (const ep of f.eps) {
    const url = f.base.replace(/\/$/, '') + '/wp-json/wp/v2/' + ep + '?per_page=100&_fields=title,link';
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 15000);
      const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: ctl.signal });
      clearTimeout(t);
      if (!r.ok) continue;
      const lista = await r.json();
      if (!Array.isArray(lista)) continue;
      for (const it of lista) {
        const enlace = (it.link || '').replace(/\/$/, '');
        const titulo = (it.title && (it.title.rendered || it.title)) || '';
        if (!enlace || !titulo) continue;
        // Solo cuentan las páginas que parecen un curso de verdad.
        if (!/(course|curso|training|job-shadow|shadowing)/i.test(enlace)) continue;
        const limpio = titulo.replace(/<[^>]*>/g, '').trim();
        if (limpio.length < 8 || limpio.length > 140) continue;
        if (/^(home|about|contact|blog|news|courses?|our courses|all courses|privacy|cookies?|terms|faq|cart|shop|login|register)$/i.test(limpio)) continue;
        if (/\b(blog|news|article|privacy|cookies?)\b/i.test(limpio)) continue;
        detectados++;
        if (urlsConocidas.has(enlace)) continue;
        const clave = norm(limpio) + '|' + norm(f.nombre);
        if (titulosConocidos.has(clave)) continue;
        if (nuevos.length >= TOPE) continue;
        if (añadidos >= 25) continue;
        urlsConocidas.add(enlace);
        titulosConocidos.add(clave);
        nuevos.push({ p: f.pais || 'Sin especificar', c: '', t: limpio.slice(0, 140), o: f.nombre, u: enlace, d: 'detectado por la acción', pr: '' });
        añadidos++;
      }
    } catch (e) { /* fuente caída: se ignora en esta pasada */ }
  }
  informe.fuentes[f.id] = { nombre: f.nombre, detectados, añadidos };
});

if (nuevos.length) {
  D.HOJA = D.HOJA.concat(nuevos);
  informe.nuevos = nuevos.length;
}

D.generado = new Date().toISOString();
fs.writeFileSync(rutaDatos, 'window.DATA = ' + JSON.stringify(D) + ';\n');
fs.writeFileSync(path.join(raiz, 'estado-actualizacion.json'), JSON.stringify(informe, null, 1));
console.log('enlaces:', JSON.stringify(informe.enlaces));
console.log('fuentes consultadas:', Object.keys(informe.fuentes).length, '| cursos nuevos:', nuevos.length);

