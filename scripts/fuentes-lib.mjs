/**
 * Utilidades comunes del rastreador de FUENTES CANDIDATAS.
 * Las usan scripts/fuentes-candidatas.mjs (barrido de webs conocidas + sitemaps)
 * y scripts/serp-fuentes.mjs (búsqueda web con SerpApi).
 */
import fs from 'node:fs';

export const UA = 'Mozilla/5.0 (compatible; BuscadorErasmusFP/1.0; fuentes candidatas)';
export const TIEMPO_DEF = Number(process.env.TIEMPO || 8000);

/** Plataformas, redes, reservas y webs oficiales: nunca una fuente de cursos. */
export const RUIDO = new Set(`facebook.com twitter.com x.com instagram.com linkedin.com youtube.com
youtu.be tiktok.com pinterest.com whatsapp.com wa.me telegram.me t.me
google.com googleapis.com gstatic.com googletagmanager.com google-analytics.com
doubleclick.net fonts.googleapis.com fonts.gstatic.com unpkg.com jsdelivr.net
cdnjs.cloudflare.com cloudflare.com cloudflareinsights.com bootstrapcdn.com
w3.org schema.org gmpg.org wordpress.org jquery.com gravatar.com
sharepoint.com office365.com office.com microsoft.com outlook.com live.com
lc.chat livechatinc.com tidio.co intercom.io crisp.chat zendesk.com
booking.com airbnb.com tripadvisor.com tripadvisor.es expedia.com hotels.com
skyscanner.net skyscanner.com kayak.com
paypal.com stripe.com eventbrite.com calendly.com mailchimp.com hubspot.com
vimeo.com issuu.com scribd.com slideshare.net
wikipedia.org
ec.europa.eu europa.eu epale.ec.europa.eu esep.ec.europa.eu
erasmusplus.ec.europa.eu erasmus-plus.ec.europa.eu school-education.ec.europa.eu
salto-youth.net etwinning.net eacea.ec.europa.eu
nitrocdn.com cloudfront.net amazonaws.com wp.com
hotjar.com facebook.net
docs.google.com sites.google.com forms.gle fliphtml5.com learn.microsoft.com teams.microsoft.com
medium.com substack.com blogger.com blogspot.com`
  .split(/\s+/).filter(Boolean));

export const TLD_PAIS = {
  ie: 'Irlanda', mt: 'Malta', it: 'Italia', fr: 'Francia', pl: 'Polonia',
  pt: 'Portugal', gr: 'Grecia', es: 'España', de: 'Alemania', at: 'Austria',
  be: 'Bélgica', nl: 'Países Bajos', dk: 'Dinamarca', se: 'Suecia',
  fi: 'Finlandia', cz: 'Chequia', hr: 'Croacia', si: 'Eslovenia',
  sk: 'Eslovaquia', hu: 'Hungría', ro: 'Rumanía', bg: 'Bulgaria',
  lt: 'Lituania', lv: 'Letonia', ee: 'Estonia', cy: 'Chipre', lu: 'Luxemburgo',
  no: 'Noruega', is: 'Islandia', tr: 'Turquía', rs: 'Serbia', mk: 'Macedonia del Norte',
  uk: 'Reino Unido', ch: 'Suiza',
};

export const CIUDAD_PAIS = [
  [/dublin|dublín|cork|galway|limerick|sligo|athlone|waterford|wexford|tralee/i, 'Irlanda'],
  [/malta|valletta|msida|sliema|gozo|birkirkara/i, 'Malta'],
  [/split|zadar|zagreb|dubrovnik|rijeka|croatia|hrvatska/i, 'Croacia'],
  [/athens|atenas|thessaloniki|salonica|piraeus|crete|patras/i, 'Grecia'],
  [/lisbon|lisboa|porto|braga|coimbra|faro|setubal/i, 'Portugal'],
  [/warsaw|warszawa|krakow|kraków|cracow|wroclaw|poznan|gdansk|lodz/i, 'Polonia'],
  [/paris|lyon|nice|normandy|rouen|toulouse|bordeaux|marseille|lille/i, 'Francia'],
  [/berlin|hamburg|munich|münchen|leipzig|schkeuditz|cologne|köln|frankfurt/i, 'Alemania'],
  [/rome|roma|milan|milano|brescia|florence|firenze|bologna|naples|napoli|turin|torino|padua|padova/i, 'Italia'],
  [/madrid|barcelona|valencia|sevilla|zaragoza|bilbao|granada|málaga|malaga|alicante/i, 'España'],
  [/prague|praha|brno|plzen/i, 'Chequia'],
  [/vienna|wien|graz|salzburg|linz/i, 'Austria'],
  [/brussels|bruges|ghent|leuven|antwerp|liege/i, 'Bélgica'],
  [/helsinki|turku|tampere|espoo/i, 'Finlandia'],
  [/copenhagen|aarhus|odense/i, 'Dinamarca'],
  [/amsterdam|rotterdam|utrecht|eindhoven/i, 'Países Bajos'],
  [/reykjavik|akureyri/i, 'Islandia'],
  [/oslo|bergen|trondheim/i, 'Noruega'],
];

/** Señal de que una web o un enlace habla de cursos / formación / movilidad. */
export const OFERTA = /\b(courses?|cursos?|corso|corsi|training|formaci[oó]n|formacion|formazione|formation|fortbildung|weiterbildung|seminars?|workshops?|academy|shadowing|mobility|movilidad)\b/i;
export const PERFIL = /\b(erasmus|teachers?|teaching|educators?|docentes?|profesor(?:ado|es)?|staff|pedagog\w*|clil|schools?|escuelas?|educaci[oó]n)\b/i;
export const SHADOW = /\bjob\s?shadowing\b/i;

/** Hace falta oferta Y público docente (o job shadowing). Un enlace genérico no pasa. */
export function esSenalFuerte(cadena) {
  return SHADOW.test(cadena) || (OFERTA.test(cadena) && PERFIL.test(cadena));
}

/** Rutas internas que merece la pena mirar en la web de una entidad. */
export const RUTA_INTERES = /(course|cursos?|formazi|formazione|formation|training|erasmus|mobility|movilidad|job.?shadow|shadowing|partner|international|internacional|about|nosotros|chi-siamo|projects|proyectos)/i;

/** Tipos de WordPress que no son contenido de cursos. */
export const TIPOS_BASURA = /^(rcb|elementor|acf|yith|ct_|tribe_|shop_|sz|vc_|wprm|wpforms|nf_|frm_|gform|ai1ec|mp_|ld-|groups|learnpress|avada|fusion|et_|divi|brizy|faq|testimonial)/i;
export const TIPOS_NOISE = new Set(['attachment', 'nav_menu_item', 'wp_block', 'wp_navigation',
  'wp_template', 'wp_template_part', 'wp_global_styles', 'wp_font_family', 'wp_font_face',
  'wp_pattern', 'wp_font_family_fallback']);

export function normaliza(s) {
  return String(s || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function dominioBase(host) {
  const h = String(host || '').replace(/^www\./, '').toLowerCase();
  const p = h.split('.');
  if (p.length <= 2) return h;
  const dos = p.slice(-2).join('.');
  if (/^(co|com|org|net|ac|gov|edu|sch|nhs)\.(uk|mt|tr|es|pt|ie|au|nz|br|mx|ar)$/.test(dos)) return p.slice(-3).join('.');
  return dos;
}

export function dominiosDe(e) {
  const out = [];
  for (const u of [e.web, e.base, e.url]) {
    if (!u) continue;
    try { out.push(dominioBase(new URL(u).hostname)); } catch { /* nada */ }
  }
  return out;
}

export function limpia(s) {
  return String(s || '')
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(Number(d)))
    .replace(/&ndash;|&mdash;/g, '-').replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"').replace(/&hellip;/g, '...')
    .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function pide(url, intentos = 1, tiempo = TIEMPO_DEF) {
  for (let i = 0; i < intentos; i++) {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), tiempo);
    try {
      const r = await fetch(url, {
        redirect: 'follow',
        headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml' },
        signal: c.signal,
      });
      const tipo = r.headers.get('content-type') || '';
      if (!/text\/html|application\/xhtml/.test(tipo)) return { estado: 'nohtml', codigo: r.status };
      if (!r.ok) return { estado: 'http', codigo: r.status };
      return { estado: 'ok', codigo: r.status, url: r.url, html: await r.text() };
    } catch (e) {
      if (i === intentos - 1) return { estado: 'error', motivo: e.name };
    } finally { clearTimeout(t); }
    await new Promise(res => setTimeout(res, 500));
  }
  return { estado: 'error' };
}

export async function jsonPide(url, tiempo = TIEMPO_DEF) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), tiempo);
  try {
    const r = await fetch(url, {
      redirect: 'follow',
      headers: { 'user-agent': UA, accept: 'application/json' },
      signal: c.signal,
    });
    if (!r.ok) return { ok: false, codigo: r.status };
    const j = await r.json();
    return { ok: true, codigo: r.status, j };
  } catch (e) {
    return { ok: false, codigo: 0 };
  } finally { clearTimeout(t); }
}

/** Texto plano/XML (robots.txt, sitemaps…): acepta cualquier content-type de texto. */
export async function pideTexto(url, tiempo = TIEMPO_DEF) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), tiempo);
  try {
    const r = await fetch(url, { redirect: 'follow', headers: { 'user-agent': UA }, signal: c.signal });
    if (!r.ok) return { ok: false, codigo: r.status, texto: '' };
    const tipo = r.headers.get('content-type') || '';
    if (/image\/|audio\/|video\/|application\/pdf|application\/octet-stream/i.test(tipo)) return { ok: false, codigo: r.status, texto: '' };
    return { ok: true, codigo: r.status, texto: (await r.text()).slice(0, 600000) };
  } catch (e) {
    return { ok: false, codigo: 0, texto: '' };
  } finally { clearTimeout(t); }
}

/** Todos los <a href> de una página, con su texto, resueltos contra la URL base. */
export function enlacesDe(html, urlPagina) {
  const out = [];
  const re = /<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]{0,300}?)<\/a>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    let u;
    try { u = new URL(m[1].trim(), urlPagina); } catch { continue; }
    if (!/^https?:$/.test(u.protocol)) continue;
    out.push({ url: u.href.replace(/#.*$/, ''), host: u.hostname.replace(/^www\./, '').toLowerCase(), ruta: u.pathname, texto: limpia(m[2]).slice(0, 120) });
  }
  return out;
}

export function tituloDe(html) {
  const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return t ? limpia(t[1]).slice(0, 140) : '';
}

/** Nombre del sitio a partir de og:site_name. */
export function sitioDe(html) {
  const m = html.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']{2,80})["']/i)
         || html.match(/<meta[^>]+content=["']([^"']{2,80})["'][^>]+property=["']og:site_name["']/i);
  return m ? limpia(m[1]) : '';
}

export function nombreDeTitle(t) {
  const s = limpia(t);
  if (!s) return '';
  const partes = s.split(/\s+[|–—·]\s+|\s+-\s+/).map(x => x.trim()).filter(Boolean);
  const util = partes.filter(p => !/^(home|inicio|start|welcome|bienvenida|inicio de sesión|login|how to apply|apply now|apply|courses?|training|contact( us)?|about( us)?|search|menu|news|events|enrol|enrol now|book now|register|sign in|log in)$/i.test(p.trim()));
  // Un segmento que es una frase ("Online Courses for Teachers, Free & Paid")
  // no sirve como nombre: se elige el más corto que no tenga coma ni muchas palabras.
  const corto = util.slice().sort((a, b) => a.length - b.length)
    .find(p => p.length >= 3 && !/,/.test(p) && p.split(/\s+/).length <= 4);
  return (corto || util[0] || s).slice(0, 70);
}

export function esAparcado(t) {
  return /domain (is )?for sale|buy this domain|está a la venta|parked domain|sedo\b|godaddy|afternic|dan\.com|hugedomains/i.test(t || '');
}

export function paisDe(nombre, web) {
  const todo = (nombre || '') + ' ' + (web || '');
  for (const [re, pais] of CIUDAD_PAIS) if (re.test(todo)) return pais;
  if (web) {
    try {
      const tld = new URL(web).hostname.toLowerCase().split('.').pop();
      if (TLD_PAIS[tld]) return TLD_PAIS[tld];
    } catch { /* nada */ }
  }
  return '';
}

export function tipoDe(nombre, dominio) {
  return /\b(mobility|movilidad|agency|agencia|intermediar|consult|network|exchange)\b/i.test((nombre || '') + ' ' + (dominio || ''))
    ? 'intermediaria' : 'organizadora';
}

/** ¿La web tiene WordPress y responde a la API? Devuelve los endpoints con contenido. */
export async function detectarApi(base) {
  const eps = [];
  const r = await jsonPide(base + 'wp-json/wp/v2/types');
  if (!r.ok || !r.j || typeof r.j !== 'object') return eps;
  // Se usa el rest_base (post→posts, page→pages), que es lo que se consulta.
  // Se descartan los tipos que no son contenido: menús, plantillas, cookies…
  const pares = Object.entries(r.j)
    .filter(([k, v]) => v && !TIPOS_NOISE.has(k) && !TIPOS_BASURA.test(k + ' ' + (v.rest_base || '')))
    .map(([k, v]) => ({ base: (v.rest_base || k).replace(/^\/+|\/+$/g, ''), nombre: (v.name || k) }))
    .filter(t => t.base && !TIPOS_BASURA.test(t.base));
  for (const t of pares.slice(0, 6)) {
    const c = await jsonPide(base + 'wp-json/wp/v2/' + encodeURIComponent(t.base) + '?per_page=1&_fields=id');
    if (c.ok && Array.isArray(c.j) && c.j.length) eps.push(t.base);
    await new Promise(res => setTimeout(res, 120));
  }
  return [...new Set(eps)];
}

/**
 * URLs de la propia web sacadas de su sitemap (robots.txt → sitemap.xml →
 * sitemap_index → hijos), filtradas a páginas que pueden hablar de cursos,
 * movilidad o socios. Sirve para llegar a páginas que no enlaza la portada.
 */
const SITEMAP_INTERES = /(erasmus|job[-_]?shadow|shadowing|staff[-_]?mobility|teacher[-_]?training|teacher[-_]?courses?|training[-_]?courses?|mobility[-_]?programme|partner[-_]?search|courses?\/|cursos?\/|formazione|formaci[oó]n|training\/)/i;
const SITEMAP_EXCLUIR = /\/(blog|news|noticias|eventos?|events?|wp-content|wp-json|author|tag|category|categoria|feed)\//i;

export async function urlsDeSitemap(origen, propio, max = 2) {
  const salida = [];
  const vistos = new Set();
  const robots = await pideTexto(origen + '/robots.txt');
  let raices = [];
  if (robots.ok) raices = [...robots.texto.matchAll(/^\s*Sitemap:\s*(\S+)/gim)].map(m => m[1].trim());
  for (const r of ['/sitemap.xml', '/sitemap_index.xml', '/wp-sitemap.xml']) raices.push(origen + r);
  raices = [...new Set(raices)].slice(0, 5);

  async function leer(url, nivel) {
    if (salida.length >= max || vistos.has(url) || vistos.size >= 8) return;
    vistos.add(url);
    const r = await pideTexto(url);
    if (!r.ok || !/<(urlset|sitemapindex)/i.test(r.texto)) return;
    const locs = [...r.texto.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(m => m[1].replace(/&amp;/g, '&'));
    if (/<sitemapindex/i.test(r.texto)) {
      if (nivel >= 1) return;
      const hijos = locs
        .map((u, i) => ({ u, i, peso: (SITEMAP_INTERES.test(u) ? 2 : 0) + (/page|pages|shop|product|course/i.test(u) ? 1 : 0) }))
        .sort((a, b) => b.peso - a.peso || a.i - b.i)
        .slice(0, 4);
      for (const h of hijos) {
        if (salida.length >= max) break;
        await leer(h.u, nivel + 1);
      }
      return;
    }
    for (const u of locs) {
      if (salida.length >= max) break;
      let x;
      try { x = new URL(u); } catch { continue; }
      if (dominioBase(x.hostname) !== propio) continue;
      if (SITEMAP_EXCLUIR.test(x.pathname)) continue;
      if (!SITEMAP_INTERES.test(x.pathname)) continue;
      salida.push(x.href.replace(/#.*$/, ''));
    }
  }

  for (const raiz of raices) {
    if (salida.length >= max) break;
    await leer(raiz, 0);
  }
  return salida;
}

/** Texto visible de una página (sin scripts, estilos ni etiquetas), recortado. */
export function textoVisible(html, max = 1200) {
  return limpia(String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' '))
    .slice(0, max);
}

/** Señal débil: el dominio puede ser útil aunque su título no diga «courses». */
export const SENAL_DEBIL = /erasmus|course|cursos?|training|formazi|formazione|formation|mobility|movilidad|shadow|educat|teacher|docente|academy|academia|college|institute|institu|school|escuela|learning|learning/i;

/** Lee un JSON del directorio actual; devuelve el valor por defecto si falla. */
export function leerJSON(ruta, def) {
  try { return JSON.parse(fs.readFileSync(ruta, 'utf8')); } catch { return def; }
}
