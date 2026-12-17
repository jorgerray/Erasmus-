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

async function comprobar(url, ficha) {
  const intento = async (metodo) => {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(url, { method: metodo, redirect: 'follow', headers: { 'User-Agent': UA }, signal: ctl.signal });
      // Solo se lee el cuerpo con GET y solo si es texto (HTML); PDF y binarios no se leen.
      const tipo = r.headers.get('content-type') || '';
      let texto = '';
      if (metodo === 'GET' && r.status < 400 && /text|html|xml/i.test(tipo)) {
        try { texto = (await r.text()).slice(0, 200000); } catch (e) { texto = ''; }
      }
      return { code: r.status, final: r.url, texto };
    } catch (e) {
      return { code: 0, error: e.name, texto: '' };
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
  // Un 200 no basta: si es HTML, se pide el cuerpo y se mira que siga hablando de
  // la entidad, de Erasmus o de formación. Una página de dominio aparcado o un
  // «404 suave» también responden 200. No se marca roto: se marca dudoso.
  if (estado === 'ok' && c >= 200 && c < 300 && !r.texto) r = await intento('GET');
  if (estado === 'ok' && c >= 200 && c < 300 && r.texto) {
    const senal = senalDeContenido(r.texto, ficha, r.final || url);
    if (senal === false) estado = 'dudoso';
  }
  return { estado, code: c, final: r.final || url };
}

// Texto que delata que la página ya no es la de la entidad (aparcado, 404 suave…).
const TEXTO_MUERTO = /domain (is )?for sale|buy this domain|this domain (is )?(for sale|parked)|en venta|dominio aparcado|parked (free|domain)|coming soon|under construction|en construcci|p[aá]gina no encontrada|page not found|404 not found|no se ha encontrado la p[aá]gina|just a moment\.\.\.|checking your browser/i;

function sinAcentos(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
function senalDeContenido(html, ficha, url) {
  const texto = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (TEXTO_MUERTO.test(texto.slice(0, 4000))) return false;  // aparcado o 404 suave
  const t = sinAcentos(texto);
  const nombre = sinAcentos(ficha && ficha.nombre);
  const GENERICAS = new Set(['the', 'and', 'for', 'with', 'from', 'school', 'centre', 'center', 'academy',
    'institute', 'university', 'college', 'escuela', 'centro', 'instituto', 'universidad', 'group', 'international', 'global']);
  const palabras = nombre.split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !GENERICAS.has(w));
  if (palabras.some(w => t.includes(w))) return true;
  try {
    const host = new URL(url).hostname.replace(/^www\./, '').split('.')[0];
    if (host.length >= 3 && t.includes(host)) return true;
  } catch (e) {}
  // Términos generales del tema (varios idiomas: las sedes no siempre están en inglés).
  if (/erasmus|course|curso|training|formaci|shadowing|mobility|movilidad|teacher|docente|educaci|education|learning|aprendizaje|kurs|ausbildung|weiterbildung|bildung|fortbildung|seminare|formation|cours|stage|studia|szkolen|uczelnia|politechnik|uniwersytet|formazione|corso|forma[cç][aã]o|ensino|escola|instituto/.test(t)) return true;
  // Página con contenido real pero sin ninguna palabra reconocible: no se castiga.
  // Solo se duda de las que responden vacías o casi (un cascarón, un aviso de cookies).
  return texto.length >= 300;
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
let ok = 0, blocked = 0, broken = 0, dudosos = 0;
await conLimite(enlaces, 8, async ({ f, e }) => {
  const r = await comprobar(e.url, f);
  e.estado = r.estado;
  e.fecha = AHORA;
  if (r.final && r.final !== e.url) e.url_final = r.final;
  if (r.estado === 'ok') ok++; else if (r.estado === 'broken') broken++; else if (r.estado === 'dudoso') dudosos++; else blocked++;
});
informe.enlaces = { total: enlaces.length, ok, bloqueados: blocked, rotos: broken, dudosos };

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
