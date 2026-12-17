#!/usr/bin/env node
/* Regenera assets/ e index.html a partir de fuente/ (Code.gs, Index.html, AppJs.html). */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(import.meta.dirname, '..');
process.chdir(raiz);

const fuente = process.env.FUENTE || 'fuente';
for (const f of ['Code.gs', 'Index.html', 'AppJs.html']) {
  if (!fs.existsSync(path.join(fuente, f))) {
    console.error('Falta ' + path.join(fuente, f));
    process.exit(1);
  }
}

console.log('1/4 · exportando datos');
execFileSync('node', ['scripts/exportar-datos.js', path.join(fuente, 'Code.gs')], { stdio: 'inherit' });

console.log('2/4 · extrayendo motor');
execFileSync('python3', ['scripts/extraer_engine.py', path.join(fuente, 'Code.gs'), 'engine_funcs.js'], { stdio: 'inherit' });

const datosObj = JSON.parse(fs.readFileSync('datos.json', 'utf8'));
const funcs = fs.readFileSync('engine_funcs.js', 'utf8');

const leerJSON = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const slug = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

// Datos extra verificados (datos-extra.json) y catálogo en vivo descargado.
const extra = leerJSON('datos-extra.json') || { entidades: [], fuentes: [] };
const catalogoVivo = (leerJSON('catalogo.json') || {}).cursos || [];

const normNombre = (t) => String(t || '').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Entidades y fuentes extra: solo si no están ya (por id, nombre o web).
let extraEnt = 0, extraFu = 0;
for (const e of (extra.entidades || [])) {
  datosObj.ENTIDADES = datosObj.ENTIDADES || [];
  const dup = datosObj.ENTIDADES.some(x => x.id === e.id || normNombre(x.nombre) === normNombre(e.nombre)
    || (e.web && x.web && normNombre(x.web) === normNombre(e.web)));
  if (dup) continue;
  datosObj.ENTIDADES.push(e);
  extraEnt++;
}
// Avisos del tablón (datos-extra.json): se suman a los que ya traiga la exportación.
const extraAvisos = (extra.avisos || []).filter(a => a && a.texto && !(datosObj.AVISOS || []).some(x => x.texto === a.texto));
datosObj.AVISOS = (datosObj.AVISOS || []).concat(extraAvisos);
if (extraAvisos.length) console.log('· avisos:', extraAvisos.length, 'aviso(s) del tablón');

for (const f of (extra.fuentes || [])) {
  datosObj.FUENTES = datosObj.FUENTES || [];
  if (datosObj.FUENTES.some(x => x.id === f.id || normNombre(x.nombre) === normNombre(f.nombre))) continue;
  datosObj.FUENTES.push(f);
  extraFu++;
}
if (extraEnt || extraFu) console.log('· extra:', extraEnt, 'entidades y', extraFu, 'fuentes');

// Catálogo en vivo: entra en HOJA para que el motor lo busque (antes se perdía
// al regenerar datos.js desde Code.gs; de ahí que «CNC» diera 0 resultados).
let catAdd = 0;
if (catalogoVivo.length) {
  datosObj.HOJA = datosObj.HOJA || [];
  const vistos = new Set(datosObj.HOJA.map(c => normNombre(c.t) + '|' + normNombre(c.o)));
  for (const c of catalogoVivo) {
    const k = normNombre(c.t) + '|' + normNombre(c.o);
    if (vistos.has(k)) continue;
    vistos.add(k);
    datosObj.HOJA.push(c);
    catAdd++;
  }
  console.log('· catálogo en vivo:', catAdd, 'cursos añadidos · total HOJA:', datosObj.HOJA.length);
}

// Entidades candidatas: las aprobadas desde la web se incorporan al directorio.
const candDetectadas = (leerJSON('candidatas.json') || {}).candidatas || [];
const candAprobadas = (leerJSON('candidatas-aprobadas.json') || {}).lista || [];
const candDescartadas = (leerJSON('candidatas-descartadas.json') || {}).lista || [];

let incorporadas = 0;
for (const c of candAprobadas) {
  if (!c.tipo) { console.warn('candidata sin tipo, no se incorpora:', c.nombre); continue; }
  const id = 'cand-' + slug(c.nombre);
  if ((datosObj.ENTIDADES || []).some(e => e.id === id || e.nombre === c.nombre)) continue;
  datosObj.ENTIDADES = datosObj.ENTIDADES || [];
  datosObj.ENTIDADES.push({
    id,
    nombre: c.nombre,
    tipo: c.tipo,
    pais: c.pais || '',
    ciudad: '',
    oid: '',
    web: c.web || '',
    emails: [],
    telefono: '',
    perfiles: '',
    nota: 'Incorporada desde entidades candidatas el ' + (c.aprobado || '') + '. Evidencia: ' + (c.evidencia || 'sin registrar') + '. Faltan OID y contacto: compruébalos antes de escribir.',
    estado: 'por confirmar',
  });
  if (c.web && c.tipo !== 'instituto' && c.tipo !== 'universidad') {
    datosObj.FUENTES = datosObj.FUENTES || [];
    if (!datosObj.FUENTES.some(f => f.id === id)) {
      datosObj.FUENTES.push({
        id, nombre: c.nombre, pais: c.pais || '', tipo: c.tipo,
        base: c.web.replace(/(.)\/.*$/, '$1/'), eps: [], web: c.web, html: '',
      });
    }
  }
  incorporadas++;
}
if (incorporadas) console.log('· candidatas incorporadas al directorio:', incorporadas);

// Fuentes candidatas: las aprobadas desde la web se incorporan a FUENTES.
const fcDetectadas = (leerJSON('fuentes-candidatas.json') || {}).candidatas || [];
const fcAprobadas = (leerJSON('fuentes-candidatas-aprobadas.json') || {}).lista || [];
const fcDescartadas = (leerJSON('fuentes-candidatas-descartadas.json') || {}).lista || [];
const hostDeUrl = (u) => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
let fcIncorporadas = 0;
for (const f of fcAprobadas) {
  if (!f || !f.nombre) continue;
  const dom = (f.dominio || hostDeUrl(f.base) || '').toLowerCase();
  const id = 'fc-' + slug(f.nombre || dom);
  datosObj.FUENTES = datosObj.FUENTES || [];
  if (datosObj.FUENTES.some(x => x.id === id || (dom && hostDeUrl(x.base || x.web) === dom))) continue;
  datosObj.FUENTES.push({
    id,
    nombre: f.nombre,
    pais: f.pais || '',
    tipo: f.tipo || 'organizadora',
    base: f.base || ('https://' + dom + '/'),
    eps: Array.isArray(f.eps) ? f.eps : [],
    web: f.web || f.base || ('https://' + dom + '/'),
    html: f.html || '',
  });
  fcIncorporadas++;
}
if (fcIncorporadas) console.log('· fuentes candidatas incorporadas:', fcIncorporadas);

fs.mkdirSync('assets', { recursive: true });

console.log('3/4 · escribiendo assets');
fs.writeFileSync('assets/candidatas.js', 'window.CANDIDATAS = ' + JSON.stringify({
  generado: (leerJSON('candidatas.json') || {}).generado || '',
  candidatas: candDetectadas, aprobadas: candAprobadas, descartadas: candDescartadas,
}) + ';\n');
console.log('assets/candidatas.js:', candDetectadas.length, 'detectadas ·', candAprobadas.length, 'aprobadas ·', candDescartadas.length, 'descartadas');
fs.writeFileSync('assets/fuentescand.js', 'window.FUENTES_CAND = ' + JSON.stringify({
  generado: (leerJSON('fuentes-candidatas.json') || {}).generado || '',
  candidatas: fcDetectadas, aprobadas: fcAprobadas, descartadas: fcDescartadas,
}) + ';\n');
console.log('assets/fuentescand.js:', fcDetectadas.length, 'detectadas ·', fcAprobadas.length, 'aprobadas ·', fcDescartadas.length, 'descartadas');
fs.writeFileSync('assets/datos.js', 'window.DATA = ' + JSON.stringify(datosObj) + ';\n');

// Cursos detectados y aprobados (si existen)
const rutaAprobados = 'aprobados.json';
if (fs.existsSync(rutaAprobados)) {
  const a = JSON.parse(fs.readFileSync(rutaAprobados, 'utf8'));
  const cursos = Array.isArray(a) ? a : (a.cursos || []);
  fs.writeFileSync('assets/aprobados.js', 'window.APROBADOS = ' + JSON.stringify({ cursos }) + ';\n');
  console.log('assets/aprobados.js:', cursos.length, 'aprobados');
} else {
  fs.writeFileSync('assets/aprobados.js', 'window.APROBADOS = { cursos: [] };\n');
}

// Descartes publicados (si existen)
if (fs.existsSync('descartados.json')) {
  const d = JSON.parse(fs.readFileSync('descartados.json', 'utf8'));
  const lista = Array.isArray(d) ? d : (d.lista || []);
  fs.writeFileSync('assets/descartados.js', 'window.DESCARTADOS = ' + JSON.stringify({ lista }) + ';\n');
  console.log('assets/descartados.js:', lista.length, 'descartes');
} else {
  fs.writeFileSync('assets/descartados.js', 'window.DESCARTADOS = { lista: [] };\n');
}

// Cola de revisión del rastreador (si existe)
const rutaRevisar = 'revisar.json';
if (fs.existsSync(rutaRevisar)) {
  const cola = JSON.parse(fs.readFileSync(rutaRevisar, 'utf8'));
  const info = fs.existsSync('rastreo-informe.json')
    ? JSON.parse(fs.readFileSync('rastreo-informe.json', 'utf8')) : {};
  const salida = { pendientes: cola.pendientes || [], fecha: info.fecha || '' };
  fs.writeFileSync('assets/revisar.js', 'window.REVISAR = ' + JSON.stringify(salida) + ';\n');
  console.log('assets/revisar.js:', salida.pendientes.length, 'pendientes');
}

const cabeza = `(function () {
  'use strict';
  var D = window.DATA || {};
  var ENTIDADES = D.ENTIDADES || [], PORTALES = D.PORTALES || [], FUENTES = D.FUENTES || [];
  var HOJA = D.HOJA || [], COMPETENCIAS = D.COMPETENCIAS || [], FICHAS = D.FICHAS || [];
  var TEMAS_CURSO = D.TEMAS_CURSO || [];
  var DOSIERES = D.DOSIERES || [];
  var Propiedades = {};
  function props_() { return Propiedades; }
  var TIPOS = {
    instituto: { etiqueta: 'Instituto', corto: 'Instituto' },
    universidad: { etiqueta: 'Universidad', corto: 'Universidad' },
    intermediaria: { etiqueta: 'Intermediaria', corto: 'Intermediaria' },
    organizadora: { etiqueta: 'Organizadora', corto: 'Organizadora' }
  };
  var AYUDA_OFICIAL = D.AYUDA_OFICIAL || '';
  var AVISOS = D.AVISOS || [];
  var COBERTURA = D.COBERTURA || {};
  var FUENTES_SERVICIOS = [];
  var PROP_DISP = 'disp', PROP_ENLACES = 'enlaces', PROP_AVISOS = 'avisos', PROP_CURSOR = 'cursor', PROP_ALERTAS = 'alertas';
  var UrlFetchApp = { fetch: function () { return { getResponseCode: function () { return 0; }, getContentText: function () { return ''; }, getHeaders: function () { return {}; } }; }, fetchAll: function () { return []; } };
  var CacheService = { getScriptCache: function () { var m = {}; return { get: function (k) { return m[k] || null; }, put: function (k, v) { m[k] = v; } }; } };
  var MailApp = { sendEmail: function () {} };
  var ScriptApp = { getProjectTriggers: function () { return []; }, deleteTrigger: function () {}, newTrigger: function () { return { timeBased: function () { return { everyDays: function () { return { atHour: function () { return { create: function () {} }; } }; } }; } }; } };
  var Utilities = { formatDate: function () { return ''; } };

`;

const cola = `

  window.MOTOR = {
    getMeta: getMeta,
    getFichas: getFichas,
    getFichasPorIds: getFichasPorIds,
    buscarCursos: buscarCursos,
    buscarPorCompetencias: buscarPorCompetencias
  };
})();
`;
fs.writeFileSync('assets/engine.js', cabeza + funcs + cola);

const app = fs.readFileSync(path.join(fuente, 'AppJs.html'), 'utf8').trim();
const cuerpoApp = app.replace(/^<script>/, '').replace(/<\/script>$/, '');
fs.writeFileSync('assets/app.js', cuerpoApp);

console.log('4/4 · escribiendo index.html');
let idx = fs.readFileSync(path.join(fuente, 'Index.html'), 'utf8');
idx = idx.replace("<?!= include('AppJs'); ?>", `<script src="assets/datos.js"></script>
<script src="assets/engine.js"></script>
<script src="assets/shim.js"></script>
<script src="assets/revisar.js"></script>
<script src="assets/aprobados.js"></script>
<script src="assets/descartados.js"></script>
<script src="assets/candidatas.js"></script>
<script src="assets/fuentescand.js"></script>
<script src="assets/app.js"></script>`);
fs.writeFileSync('index.html', idx);

for (const tmp of ['datos.json', 'engine_funcs.js']) fs.rmSync(tmp, { force: true });
// Safari pide los iconos en la raíz del sitio y no acepta SVG en marcadores.
// Se copian en cada build para que no se pierdan al reconstruir.
for (const [origen, destino] of [
  ['assets/favicon.ico', 'favicon.ico'],
  ['assets/favicon-16.png', 'favicon-16.png'],
  ['assets/favicon-32.png', 'favicon-32.png'],
  ['assets/favicon.svg', 'favicon.svg'],
  ['assets/apple-touch-icon.png', 'apple-touch-icon.png'],
]) {
  if (fs.existsSync(path.join(raiz, origen))) fs.copyFileSync(path.join(raiz, origen), path.join(raiz, destino));
}

console.log('Listo. Publica la carpeta tal cual en GitHub Pages.');
