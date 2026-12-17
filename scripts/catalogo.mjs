#!/usr/bin/env node
/**
 * Descarga el catálogo completo de las fuentes que publican API y lo deja en
 * catalogo.json, para que la web pueda buscar por cualquier tema.
 *
 * Por qué existe: en Apps Script la búsqueda se hacía en vivo contra cada
 * catálogo, así que "CNC" o "soldadura" encontraban cursos que mencionan esos
 * términos en su ficha. En GitHub Pages no hay servidor y el navegador no
 * puede llamar a esas webs (CORS), así que solo quedaban los 159 cursos de la
 * hoja del IES. Este script trae el catálogo entero y el build lo publica.
 *
 * Filtro: solo páginas que parecen un curso de formación para profesorado.
 * Deduplica por título normalizado y organizadora. No publica nada solo:
 * escribe un JSON que revisa el build.
 */
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(process.cwd());
const DATOS = path.join(RAIZ, 'assets', 'datos.js');
const SALIDA = path.join(RAIZ, 'catalogo.json');
const INFORME = path.join(RAIZ, 'catalogo-informe.json');

const TOPE_TOTAL = Number(process.env.TOPE_CATALOGO || 700);
const POR_PAGINA = 100;
const MAX_PAGINAS = 4;          // hasta 400 entradas por endpoint
const PAUSA = 120;
const UA = 'Mozilla/5.0 (compatible; BuscadorErasmusFP/1.0; catalogo estatico)';

/** Ruido: páginas que nunca son un curso. */
const RUIDO = /\b(backup|borrador|draft|test|prueba|sample|lorem|cookie|privacy|privacidad|aviso legal|legal notice|terms|condiciones|contact|contacto|about|quienes|quiénes|blog|news|noticias|staff|team|equipo|nuestro equipo|our staff|faq|cart|checkout|login|register|search|buscar|menu|home|inicio|highlights|eventos?|gallery|gallería|galería)\b/i;

/** Señales de que el título es un curso. */
const SENAL = /\b(course|courses|curso|cursos|training|formación|formacion|clil|erasmus|teacher|teachers|profesor|profesorado|methodolog|metodolog|shadowing|job shadow|stem|steam|robot|robotic|digital|inclusion|inclusión|sustainab|sostenib|language|idioma|english|inglés|assessment|evaluación|pedagog|classroom|aula|mobility|movilidad|ict|tic|ai\b|inteligencia artificial)\b/i;

const norm = (t) => String(t || '').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/&[a-z]+;/g, ' ')
  .replace(/[^a-z0-9]+/g, ' ').trim();

const limpia = (t) => String(t || '')
  .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(Number(d)))
  .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&rsquo;|&lsquo;/g, "'")
  .replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function esCurso(titulo, url) {
  const t = limpia(titulo);
  if (t.length < 10 || t.length > 150) return false;
  if (t.split(' ').length < 3) return false;
  if (RUIDO.test(t)) return false;
  if (!SENAL.test(t)) return false;
  // La URL debe parecer una ficha, no la portada ni una sección.
  if (url && !/(course|curso|training|formacion|shadow|mobility|erasmus|program|clase|class)/i.test(url)) {
    // Se acepta igualmente si el título es muy claro y no es una portada.
    if (/\/$/.test(new URL(url).pathname) && new URL(url).pathname.split('/').filter(Boolean).length === 0) return false;
  }
  return true;
}

async function pide(url) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 20000);
  try {
    const r = await fetch(url, {
      redirect: 'follow',
      headers: { 'user-agent': UA, accept: 'application/json' },
      signal: c.signal,
    });
    if (!r.ok) return { estado: 'http', codigo: r.status };
    const j = await r.json();
    return { estado: 'ok', datos: j };
  } catch (e) {
    return { estado: 'error', motivo: e.name };
  } finally { clearTimeout(t); }
}

function cargarDatos() {
  const s = {};
  new Function('window', fs.readFileSync(DATOS, 'utf8'))(s);
  return s.DATA;
}

async function principal() {
  const D = cargarDatos();
  const fuentes = (D.FUENTES || []).filter(f => f.base && Array.isArray(f.eps) && f.eps.length);
  const informe = { fecha: new Date().toISOString().slice(0, 10), fuentes: [], total: 0 };
  const cursos = [];
  const vistos = new Set();

  const yaEnHoja = new Set((D.HOJA || []).map(c => norm(c.t) + '|' + norm(c.o)));

  for (const f of fuentes) {
    const base = f.base.replace(/\/$/, '');
    let hallados = 0, guardados = 0;
    for (const ep of f.eps) {
      for (let p = 1; p <= MAX_PAGINAS; p++) {
        const url = `${base}/wp-json/wp/v2/${ep}?per_page=${POR_PAGINA}&page=${p}&_fields=title,link,type`;
        const r = await pide(url);
        if (r.estado !== 'ok' || !Array.isArray(r.datos) || !r.datos.length) break;
        for (const it of r.datos) {
          const titulo = limpia(it.title && (it.title.rendered || it.title));
          const enlace = String(it.link || '').replace(/\/$/, '');
          if (!titulo || !enlace) continue;
          hallados++;
          if (!esCurso(titulo, enlace)) continue;
          const k = norm(titulo) + '|' + norm(f.nombre);
          if (vistos.has(k) || yaEnHoja.has(k)) continue;
          vistos.add(k);
          if (cursos.length >= TOPE_TOTAL) break;
          cursos.push({
            p: f.pais || '', c: '', t: titulo.slice(0, 150), o: f.nombre,
            u: enlace, d: 'catálogo en vivo · ' + f.id, pr: '', tema: '',
          });
          guardados++;
        }
        if (r.datos.length < POR_PAGINA) break;
        await new Promise(res => setTimeout(res, PAUSA));
      }
      await new Promise(res => setTimeout(res, PAUSA));
    }
    informe.fuentes.push({ id: f.id, nombre: f.nombre, hallados, guardados });
    console.log(`${String(guardados).padStart(4)} guardados / ${String(hallados).padStart(4)} vistos · ${f.id}`);
  }

  informe.total = cursos.length;
  const halladosHoy = informe.fuentes.reduce((a, f) => a + f.hallados, 0);
  informe.hallados = halladosHoy;

  // Lo que trae hoy se suma a lo que ya había en catalogo.json: tras un build
  // casi todo está ya en la hoja y antes se escribía una lista vacía (y el
  // siguiente build se quedaba sin catálogo).
  const previo = (() => { try { return JSON.parse(fs.readFileSync(SALIDA, 'utf8')); } catch { return null; } })();
  const cursosPrevios = previo && Array.isArray(previo.cursos) ? previo.cursos : [];
  const informePrevio = (() => { try { return JSON.parse(fs.readFileSync(INFORME, 'utf8')); } catch { return null; } })();
  const halladosAntes = ((informePrevio && informePrevio.fuentes) || []).reduce((a, f) => a + (f.hallados || 0), 0);

  // Guardián: si hoy se ven menos de la mitad de cursos que ayer (una web caída,
  // un cambio de API), no se pisa el catálogo bueno: se conserva el anterior.
  if (halladosAntes >= 50 && halladosHoy < halladosAntes * 0.5) {
    informe.conservado = { hallados_ayer: halladosAntes, hallados_hoy: halladosHoy, cursos: cursosPrevios.length };
    console.log(`\nAviso: hoy se han visto ${halladosHoy} cursos frente a ${halladosAntes} ayer (menos de la mitad). Se conserva el catálogo anterior (${cursosPrevios.length} cursos).`);
  } else {
    const union = cursosPrevios.slice();
    const ya = new Set(union.map(c => norm(c.t) + '|' + norm(c.o)));
    for (const c of cursos) {
      const k = norm(c.t) + '|' + norm(c.o);
      if (!ya.has(k)) { ya.add(k); union.push(c); }
    }
    informe.catalogo = union.length;
    fs.writeFileSync(SALIDA, JSON.stringify({ generado: informe.fecha, cursos: union }, null, 1));
  }
  fs.writeFileSync(INFORME, JSON.stringify(informe, null, 1));
  console.log(`\nCatálogo en vivo: ${cursos.length} nuevos hoy · ${informe.catalogo != null ? informe.catalogo : cursosPrevios.length} en catalogo.json · ${fuentes.length} fuentes`);

  // Medición de temas del interés del centro, para dejar constancia.
  const temas = ['CNC', 'soldadura', 'mecanizado', 'metrología', 'mantenimiento', 'energía',
    'robótica', 'impresión 3D', 'automatización', 'fabricación digital', 'inteligencia artificial'];
  console.log('\nCoincidencias por tema (título):');
  for (const t of temas) {
    const n = norm(t);
    console.log('  ' + String(cursos.filter(c => norm(c.t).includes(n)).length).padStart(4) + '  ' + t);
  }
}

principal().catch(e => { console.error('Error:', e.message); process.exit(1); });
