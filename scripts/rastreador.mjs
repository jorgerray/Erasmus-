/**
 * Rastreador de cursos y job shadowing con cola de revisión.
 *
 * Qué hace: recorre las fuentes que publican API de WordPress (y algunas que
 * exponen su catálogo en HTML), detecta cursos nuevos y los deja en una COLA
 * DE REVISIÓN. No los publica: nada entra en el catálogo sin aprobación.
 *
 * Lee y escribe revisar.json:
 *   { pendientes: [...], aprobados: [...], descartados: [...] }
 */
import fs from 'fs';
import path from 'path';

const RAIZ = path.resolve(process.cwd());
const DATOS = path.join(RAIZ, 'assets', 'datos.js');
const COLA = path.join(RAIZ, 'revisar.json');
const UA = 'Mozilla/5.0 (compatible; BuscadorErasmusFP/1.0; revisión manual)';
const PAUSA = 350; // ms entre fuentes, para no martillear

// Palabras que descartan un título: navegación, blog, avisos y ruido.
const RUIDO = [
  'home', 'inicio', 'backup', 'test', 'preview', 'sample', 'lorem',
  'cookie', 'privacy', 'privacidad', 'legal', 'contact', 'contacto',
  'about', 'quienes', 'quiénes', 'blog', 'news', 'noticia', 'event',
  'evento', 'job vacancy', 'empleo', 'login', 'register', 'cart',
  'checkout', 'account', 'search', 'buscar', 'menu', '404', 'newsletter',
  'subscribe', 'suscrip', 'faq', 'terms', 'condiciones', 'sitemap',
  'category', 'categoría', 'tag', 'archivo', 'archive', 'page',
  'booking', 'form', 'calendar', 'calendario', 'destination', 'provider',
  'benefits', 'why ', 'choose', 'meet ', 'review', 'opinion', 'story',
  'learn more', 'read more', 'top ', 'best ', 'tips', 'guide to',
  'presenting', 'expand your', 'location:', 'new location',
  // entradas de blog y títulos genéricos que no son un curso concreto
  'how to', 'what is', 'what it', 'ways to', 'reasons', 'mistakes',
  'usa ', 'january', 'february', 'march', 'april', 'may courses', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
  'courses and training', 'language courses', 'all courses',
];
// Señales de que el título es un curso de verdad.
const SENAL = [
  'course', 'curso', 'training', 'formación', 'formacion', 'clil',
  'erasmus', 'teacher', 'profesor', 'methodolog', 'metodolog',
  'shadowing', 'job shadow', 'observa', 'stem', 'robot', 'digital',
  'inclusion', 'inclusión', 'sustainab', 'sostenib', 'language', 'idioma',
  'english', 'inglés', 'assessment', 'evaluación',
];

function normaliza(s) {
  return String(s || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&#8211;|&#8217;|&#039;|&#8220;|&#8221;/g, '')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

function esCurso(titulo) {
  const t = normaliza(titulo);
  if (t.length < 12 || t.length > 140) return false;
  // Un título de una o dos palabras es una sección, no un curso.
  if (t.split(' ').length < 3) return false;
  if (RUIDO.some(r => t.includes(normaliza(r)))) return false;
  // Un título con HTML crudo no es un curso.
  if (/<|>/.test(titulo)) return false;
  const senales = SENAL.filter(s => t.includes(normaliza(s))).length;
  // Hacen falta dos señales, o una si el título es corto y empieza por ella.
  if (senales >= 2) return true;
  if (senales === 1 && t.split(' ').length <= 7) return true;
  return false;
}

function limpiaEntidades(t) {
  return String(t || '')
    .replace(/&#8211;|&ndash;/g, '-')
    .replace(/&#8217;|&#039;|&rsquo;/g, "'")
    .replace(/&#8220;|&#8221;|&quot;/g, '"')
    .replace(/&#038;|&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ').trim();
}

function clave(titulo, organizadora) {
  return normaliza(titulo).slice(0, 70) + '|' + normaliza(organizadora).slice(0, 30);
}

async function pide(url, tipo = 'json') {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 15000);
  try {
    const r = await fetch(url, {
      redirect: 'follow',
      headers: { 'user-agent': UA, accept: tipo === 'json' ? 'application/json' : 'text/html' },
      signal: c.signal,
    });
    if (!r.ok) return { estado: 'bloqueado', codigo: r.status };
    const txt = await r.text();
    if (tipo === 'json') {
      try { return { estado: 'ok', datos: JSON.parse(txt) }; }
      catch { return { estado: 'bloqueado', codigo: r.status }; }
    }
    return { estado: 'ok', datos: txt };
  } catch (e) {
    return { estado: 'error', motivo: e.name };
  } finally { clearTimeout(t); }
}

function cargarDatos() {
  const src = fs.readFileSync(DATOS, 'utf8');
  const sandbox = {};
  new Function('window', src)(sandbox);
  return sandbox.DATA;
}

function leerCola() {
  if (!fs.existsSync(COLA)) return { pendientes: [], aprobados: [], descartados: [] };
  try {
    const j = JSON.parse(fs.readFileSync(COLA, 'utf8'));
    return { pendientes: j.pendientes || [], aprobados: j.aprobados || [], descartados: j.descartados || [] };
  } catch { return { pendientes: [], aprobados: [], descartados: [] }; }
}

function guardarCola(cola) {
  fs.writeFileSync(COLA, JSON.stringify(cola, null, 1));
}

/** Fuentes con API de WordPress ya verificadas. */
function fuentesWP(DATA) {
  const ids = ['erasmuslearn', 'learning', 'cultivating', 'croatia', 'pms', 'ntredu',
    'englishmatters', 'azureducation', 'frenchnormandy', 'erasmusireland', 'edustay',
    'iberico', 'idec', 'buinho', 'futurelearning', 'atlas', 'lyonbleu'];
  return DATA.FUENTES.filter(f => ids.includes(f.id));
}

async function deWordPress(f) {
  const base = (f.base || f.web).replace(/\/$/, '');
  const url = `${base}/wp-json/wp/v2/search?search=course&per_page=50&_fields=title,url,subtype`;
  const r = await pide(url, 'json');
  if (r.estado !== 'ok' || !Array.isArray(r.datos)) return { estado: r.estado || 'sin_api', items: [] };
  const items = r.datos
    .filter(x => x && x.title && x.url)
    .filter(x => !x.subtype || /post|page|course/i.test(x.subtype))
    .filter(x => esCurso(x.title))
    .map(x => ({ titulo: limpiaEntidades(x.title), url: x.url, fuente: f.nombre, idFuente: f.id, pais: f.pais || '' }));
  return { estado: 'ok', items };
}

/** Evita meter variantes del mismo curso ("X" y "X all courses"). */
function esVariante(titulo, lista) {
  const n = normaliza(titulo);
  return lista.some(p => {
    const q = normaliza(p.titulo);
    if (!q) return false;
    if (q === n) return true;
    const corto = n.length < q.length ? n : q;
    const largo = n.length < q.length ? q : n;
    return corto.length > 18 && largo.startsWith(corto.slice(0, 18)) && Math.abs(largo.length - corto.length) < 24;
  });
}

async function principal() {
  const DATA = cargarDatos();
  const cola = leerCola();
  const conocidos = new Set();
  (DATA.HOJA || []).forEach(c => conocidos.add(clave(c.t, c.o)));
  cola.pendientes.forEach(p => conocidos.add(clave(p.titulo, p.fuente)));
  cola.aprobados.forEach(p => conocidos.add(clave(p.titulo, p.fuente)));
  cola.descartados.forEach(p => conocidos.add(clave(p.titulo, p.fuente)));

  // Descartes publicados desde la web: no vuelven a proponerse nunca.
  try {
    if (fs.existsSync('descartados.json')) {
      const d = JSON.parse(fs.readFileSync('descartados.json', 'utf8'));
      const lista = Array.isArray(d) ? d : (d.lista || []);
      const descartes = new Set(lista.map(x => clave(x.titulo, x.fuente)));
      descartes.forEach(k => conocidos.add(k));
      // Y se quitan de la cola los que ya estuvieran pendientes.
      const antes = cola.pendientes.length;
      cola.pendientes = cola.pendientes.filter(p => !descartes.has(clave(p.titulo, p.fuente)));
      const quitados = antes - cola.pendientes.length;
      console.log(`Descartes respetados: ${lista.length}${quitados ? ` · retirados de la cola: ${quitados}` : ''}`);
    }
  } catch (e) { console.warn('descartados.json ilegible:', e.message); }

  const hoy = new Date().toISOString().slice(0, 10);
  const informe = { fecha: hoy, fuentes: [], nuevos: 0, yaConocidos: 0 };

  for (const f of fuentesWP(DATA)) {
    const r = await deWordPress(f);
    let nuevos = 0;
    for (const it of r.items) {
      if (/\b(all courses|old|original|copy|duplicado)\b/i.test(it.titulo)) continue;
      const k = clave(it.titulo, it.fuente);
      if (esVariante(it.titulo, cola.pendientes)) continue;
      if (conocidos.has(k)) { informe.yaConocidos++; continue; }
      conocidos.add(k);
      cola.pendientes.push({
        ...it,
        detectado: hoy,
        estado: 'pendiente',
        motivo: 'Detectado por la API de WordPress de ' + f.nombre,
      });
      nuevos++;
    }
    informe.nuevos += nuevos;
    informe.fuentes.push({ id: f.id, estado: r.estado, vistos: r.items.length, nuevos });
    process.stdout.write(`${r.estado.padEnd(10)} ${f.id.padEnd(16)} vistos=${String(r.items.length).padStart(2)} nuevos=${nuevos}\n`);
    await new Promise(res => setTimeout(res, PAUSA));
  }

  guardarCola(cola);
  fs.writeFileSync(path.join(RAIZ, 'rastreo-informe.json'), JSON.stringify(informe, null, 1));
  console.log(`\nPendientes de revisión: ${cola.pendientes.length} · nuevos hoy: ${informe.nuevos}`);
}

principal().catch(e => { console.error('Error:', e.message); process.exit(1); });
