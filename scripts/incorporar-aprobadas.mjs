#!/usr/bin/env node
/**
 * Incorpora a assets/datos.js lo aprobado desde la web, sin depender de build.mjs
 * (la Action no tiene Python ni la carpeta fuente/).
 *
 *   candidatas-aprobadas.json           → ENTIDADES (+ FUENTES si son organizadora/intermediaria)
 *   fuentes-candidatas-aprobadas.json   → FUENTES
 *
 * Es idempotente: si ya está, no lo repite. No borra nada; solo añade.
 */
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(import.meta.dirname, '..');
const RUTA = path.join(raiz, 'assets', 'datos.js');

const leerJSON = (f, def) => { try { return JSON.parse(fs.readFileSync(path.join(raiz, f), 'utf8')); } catch { return def; } };
const slug = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const hostDe = (u) => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };

const src = fs.readFileSync(RUTA, 'utf8');
const W = {};
new Function('window', src)(W);
const D = W.DATA;
if (!D) { console.error('No se pudo leer window.DATA de assets/datos.js'); process.exit(1); }

D.ENTIDADES = D.ENTIDADES || [];
D.FUENTES = D.FUENTES || [];
let ent = 0, fue = 0;

// Entidades candidatas aprobadas.
for (const c of (leerJSON('candidatas-aprobadas.json', {}) || {}).lista || []) {
  if (!c || !c.nombre || !c.tipo) continue;
  const id = 'cand-' + slug(c.nombre);
  if (D.ENTIDADES.some(e => e.id === id || e.nombre === c.nombre)) continue;
  D.ENTIDADES.push({
    id, nombre: c.nombre, tipo: c.tipo, pais: c.pais || '', ciudad: '', oid: '', web: c.web || '',
    emails: [], telefono: '', perfiles: '',
    nota: 'Incorporada desde entidades candidatas el ' + (c.aprobado || '') + '. Evidencia: ' + (c.evidencia || 'sin registrar') + '. Faltan OID y contacto: compruébalos antes de escribir.',
    estado: 'por confirmar',
  });
  ent++;
  if (c.web && c.tipo !== 'instituto' && c.tipo !== 'universidad' && !D.FUENTES.some(f => f.id === id)) {
    D.FUENTES.push({
      id, nombre: c.nombre, pais: c.pais || '', tipo: c.tipo,
      base: c.web.replace(/(.)\/.*$/, '$1/'), eps: [], web: c.web, html: '',
    });
    fue++;
  }
}

// Fuentes candidatas aprobadas.
for (const f of (leerJSON('fuentes-candidatas-aprobadas.json', {}) || {}).lista || []) {
  if (!f || !f.nombre) continue;
  const dom = (f.dominio || hostDe(f.base) || '').toLowerCase();
  const id = 'fc-' + slug(f.nombre || dom);
  if (D.FUENTES.some(x => x.id === id || (dom && hostDe(x.base || x.web) === dom))) continue;
  D.FUENTES.push({
    id, nombre: f.nombre, pais: f.pais || '', tipo: f.tipo || 'organizadora',
    base: f.base || ('https://' + dom + '/'),
    eps: Array.isArray(f.eps) ? f.eps : [],
    web: f.web || f.base || ('https://' + dom + '/'),
    html: f.html || '',
  });
  fue++;
}

if (ent || fue) {
  fs.writeFileSync(RUTA, 'window.DATA = ' + JSON.stringify(D) + ';\n');
  console.log('Incorporadas: ' + ent + ' entidades y ' + fue + ' fuentes (ahora ' + D.ENTIDADES.length + ' entidades, ' + D.FUENTES.length + ' fuentes)');
} else {
  console.log('Sin incorporaciones nuevas.');
}
