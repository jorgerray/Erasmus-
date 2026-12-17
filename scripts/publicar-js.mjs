#!/usr/bin/env node
/**
 * Pasa a los JS que carga la web los JSON que escriben los rastreadores.
 *
 * La Action no ejecuta build.mjs (necesita Python y la carpeta fuente/, que no
 * están en el repositorio), así que sin este paso la web seguiría leyendo los
 * assets/*.js antiguos aunque los JSON ya estuvieran actualizados.
 *
 * Mismos formatos que build.mjs:
 *   revisar.json                    → assets/revisar.js
 *   candidatas*.json                → assets/candidatas.js
 *   fuentes-candidatas*.json        → assets/fuentescand.js
 *   descartados.json                → assets/descartados.js
 */
import fs from 'node:fs';

const leerJSON = (f, def) => {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return def; }
};
const lista = (f) => {
  const j = leerJSON(f, null);
  if (!j) return [];
  return Array.isArray(j) ? j : (j.lista || []);
};
const escribir = (ruta, varName, valor) => {
  fs.mkdirSync('assets', { recursive: true });
  fs.writeFileSync(ruta, 'window.' + varName + ' = ' + JSON.stringify(valor) + ';\n');
};

// Cola de revisión de cursos.
if (fs.existsSync('revisar.json')) {
  const cola = leerJSON('revisar.json', {}) || {};
  const info = leerJSON('rastreo-informe.json', {}) || {};
  escribir('assets/revisar.js', 'REVISAR', { pendientes: cola.pendientes || [], fecha: info.fecha || '' });
  console.log('assets/revisar.js:', (cola.pendientes || []).length, 'pendientes');
}

// Entidades candidatas.
escribir('assets/candidatas.js', 'CANDIDATAS', {
  generado: (leerJSON('candidatas.json', {}) || {}).generado || '',
  candidatas: (leerJSON('candidatas.json', {}) || {}).candidatas || [],
  aprobadas: lista('candidatas-aprobadas.json'),
  descartadas: lista('candidatas-descartadas.json'),
});
console.log('assets/candidatas.js:', ((leerJSON('candidatas.json', {}) || {}).candidatas || []).length, 'detectadas ·', lista('candidatas-aprobadas.json').length, 'aprobadas');

// Fuentes candidatas.
escribir('assets/fuentescand.js', 'FUENTES_CAND', {
  generado: (leerJSON('fuentes-candidatas.json', {}) || {}).generado || '',
  candidatas: (leerJSON('fuentes-candidatas.json', {}) || {}).candidatas || [],
  aprobadas: lista('fuentes-candidatas-aprobadas.json'),
  descartadas: lista('fuentes-candidatas-descartadas.json'),
});
console.log('assets/fuentescand.js:', ((leerJSON('fuentes-candidatas.json', {}) || {}).candidatas || []).length, 'detectadas ·', lista('fuentes-candidatas-aprobadas.json').length, 'aprobadas');

// Descartes de cursos publicados.
escribir('assets/descartados.js', 'DESCARTADOS', { lista: lista('descartados.json') });
console.log('assets/descartados.js:', lista('descartados.json').length, 'descartes');
