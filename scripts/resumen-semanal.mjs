/**
 * Resumen semanal de los lunes.
 *
 * Junta lo que ha hecho el rastreador en los últimos 7 días y lo manda por
 * correo. Si no hay credenciales todavía, NO falla: escribe el resumen para
 * poder leerlo y deja constancia en estado-correo.json.
 *
 * Variables de entorno:
 *   MAIL_USER  cuenta de envío (p. ej. una dirección de Gmail)
 *   MAIL_PASS  contraseña de aplicación de esa cuenta
 *   MAIL_TO    destinatarios, separados por comas (por defecto jrgmartn@gmail.com)
 *   MAIL_HOST / MAIL_PORT  por defecto smtp.gmail.com:465
 */
import fs from 'fs';
import path from 'path';
import { enviarCorreo } from './smtp.mjs';

const RAIZ = path.resolve(process.cwd());
const WEB = 'https://jorgerray.github.io/Erasmus-/';
const DIAS = 7;

function leerJSON(p, porDefecto) {
  try { return JSON.parse(fs.readFileSync(path.join(RAIZ, p), 'utf8')); }
  catch { return porDefecto; }
}

const cola = leerJSON('revisar.json', { pendientes: [], aprobados: [], descartados: [] });
const informe = leerJSON('rastreo-informe.json', { fuentes: [], nuevos: 0 });
const publiDesc = leerJSON('descartados.json', { lista: [] });
const cand = leerJSON('candidatas.json', { candidatas: [] });
const candAp = leerJSON('candidatas-aprobadas.json', { lista: [] });
const candDe = leerJSON('candidatas-descartadas.json', { lista: [] });
const fc = leerJSON('fuentes-candidatas.json', { candidatas: [] });
const serp = leerJSON('serp-informe.json', null);
const cuota = leerJSON('cuota.json', null) || {};
const mesActual = new Date().toISOString().slice(0, 7);
const cuotaSerp = cuota.mes === mesActual ? Number(cuota.serpapi) || 0 : 0;
const cuotaGem = cuota.mes === mesActual ? Number(cuota.gemini) || 0 : 0;
const publicados = Array.isArray(publiDesc) ? publiDesc : (publiDesc.lista || []);

const pendientes = cola.pendientes || [];
const aprobados = cola.aprobados || [];

const limite = new Date(Date.now() - DIAS * 24 * 3600 * 1000).toISOString().slice(0, 10);
const esDeLaSemana = x => String(x.detectado || x.fecha || '').slice(0, 10) >= limite;

const nuevos = pendientes.filter(esDeLaSemana);
const aprobadosSemana = aprobados.filter(esDeLaSemana);

// Recuento por organizadora (de los nuevos de la semana, o de toda la cola).
const porFuente = {};
for (const p of nuevos) {
  porFuente[p.fuente || '(sin organizadora)'] = (porFuente[p.fuente || '(sin organizadora)'] || 0) + 1;
}
const filas = Object.entries(porFuente).sort((a, b) => b[1] - a[1]);

const hoy = new Date();
const fechaTexto = hoy.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });

// El correo se lanza a mano para probar; el pie no debe afirmar que es automático.
const esLunes = new Intl.DateTimeFormat('es-ES', { weekday: 'long', timeZone: 'Europe/Madrid' })
  .format(hoy).toLowerCase().startsWith('lunes');

const asunto = nuevos.length
  ? `Erasmus+ FP · ${nuevos.length} curso${nuevos.length === 1 ? '' : 's'} nuevo${nuevos.length === 1 ? '' : 's'} esta semana`
  : `Erasmus+ FP · resumen semanal, sin cursos nuevos`;

const texto = [
  `Resumen de la semana · ${fechaTexto}`,
  '',
  `Pendientes de revisar: ${pendientes.length}`,
  `Nuevos en los últimos ${DIAS} días: ${nuevos.length}`,
  `Aprobados esta semana: ${aprobadosSemana.length}`,
  `Descartes publicados: ${publicados.length}`,
  `Entidades candidatas por revisar: ${(cand.candidatas || []).length}`,
  `Entidades aprobadas: ${(candAp.lista || []).length} · descartadas: ${(candDe.lista || []).length}`,
  `Fuentes candidatas por revisar: ${(fc.candidatas || []).length}`,
  (serp && String(serp.fecha || '').slice(0, 10) >= limite
    ? `Búsqueda web esta semana: ${(serp.consultas || []).length} consultas · ${serp.dominios || 0} dominios nuevos · ${serp.nuevos || 0} fuentes candidatas`
    : null),
  `Cuota del mes: SerpApi ${cuotaSerp} consultas · Gemini ${cuotaGem} dominios revisados`,
  '',
  filas.length ? 'Nuevos, por organizadora:' : 'Sin cursos nuevos esta semana.',
  ...filas.map(([k, v]) => `  · ${v}  ${k}`),
  '',
  `Revisar: ${WEB}#/revision`,
  'Pestaña «Revisión y aprobados»: cursos por revisar, aprobados, entidades candidatas y fuentes candidatas.',
  '',
  'Aviso: el correo solo informa; aprobar o descartar se hace en la web.',
].filter(l => l !== null).join('\n');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const HTML = `<!doctype html><html lang="es"><body style="margin:0;padding:24px;background:#f4f5f8;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1c1f26">
<div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e2e5ec;border-radius:14px;overflow:hidden">
  <div style="background:#13379e;padding:20px 24px;color:#fff">
    <div style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;opacity:.85">Buscador Erasmus+ FP</div>
    <div style="font-size:21px;font-weight:700;margin-top:6px">Resumen de la semana</div>
    <div style="font-size:13px;opacity:.9;margin-top:4px">${esc(fechaTexto)}</div>
  </div>
  <div style="padding:22px 24px">
    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin-bottom:20px">
      <tr>
        <td style="padding:10px;text-align:center;border:1px solid #e2e5ec;border-radius:10px 0 0 10px"><div style="font-size:22px;font-weight:700;color:#13379e">${nuevos.length}</div><div style="font-size:12px;color:#5b6270">nuevos</div></td>
        <td style="padding:10px;text-align:center;border:1px solid #e2e5ec;border-left:0"><div style="font-size:22px;font-weight:700;color:#13379e">${pendientes.length}</div><div style="font-size:12px;color:#5b6270">por revisar</div></td>
        <td style="padding:10px;text-align:center;border:1px solid #e2e5ec;border-left:0"><div style="font-size:22px;font-weight:700;color:#13379e">${aprobadosSemana.length}</div><div style="font-size:12px;color:#5b6270">aprobados</div></td>
        <td style="padding:10px;text-align:center;border:1px solid #e2e5ec;border-radius:0 10px 10px 0;border-left:0"><div style="font-size:22px;font-weight:700;color:#13379e">${(cand.candidatas || []).length}</div><div style="font-size:12px;color:#5b6270">entidades</div></td>
      </tr>
    </table>
    ${filas.length ? `<div style="font-size:14px;font-weight:600;margin-bottom:8px">Nuevos, por organizadora</div>
    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px">
      ${filas.map(([k, v]) => `<tr><td style="padding:6px 0;border-bottom:1px solid #eef0f4">${esc(k)}</td><td style="padding:6px 0;border-bottom:1px solid #eef0f4;text-align:right;font-weight:600;color:#13379e">${v}</td></tr>`).join('')}
    </table>` : ''}
    ${filas.length ? '' : '<p style="margin:0 0 18px;font-size:15px;color:#3b4250">Sin cursos nuevos esta semana. No hay nada que revisar.</p>'}
    <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#3b4250">Entidades candidatas por revisar: <b>${(cand.candidatas || []).length}</b>. Aprobar o descartar se hace en la web.</p>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#3b4250">Fuentes candidatas por revisar: <b>${(fc.candidatas || []).length}</b>. Aprobar o descartar se hace en la web.</p>
    ${serp && String(serp.fecha || '').slice(0, 10) >= limite ? `<p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#3b4250">Búsqueda web esta semana: <b>${(serp.consultas || []).length}</b> consultas · <b>${serp.dominios || 0}</b> dominios nuevos · <b>${serp.nuevos || 0}</b> fuentes candidatas.</p>` : ''}
    <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#3b4250">Cuota del mes: SerpApi <b>${cuotaSerp}</b> consultas · Gemini <b>${cuotaGem}</b> dominios revisados.</p>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#3b4250">El correo solo informa. Aprobar o descartar se hace en la web.</p>
    <a href="${WEB}#/revision" style="display:inline-block;background:#13379e;color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:10px">Abrir la revisión</a>
  </div>
  <div style="padding:14px 24px;background:#f7f8fa;border-top:1px solid #e2e5ec;font-size:12px;color:#5b6270">
    ${esLunes ? 'Enviado automáticamente cada lunes por la mañana.' : 'Envío manual: el automático sale los lunes por la mañana.'}
  </div>
</div></body></html>`;

// Google muestra la contraseña de aplicación en cuatro grupos de cuatro
// caracteres ("abcd efgh ijkl mnop") y los espacios son decorativos: si se
// pegan tal cual, AUTH LOGIN falla. Se limpian aquí, no en el secreto.
const usuario = (process.env.MAIL_USER || '').trim();
const clave = (process.env.MAIL_PASS || '').replace(/\s+/g, '');
const destino = (process.env.MAIL_TO || 'jrgmartn@gmail.com').split(',').map(s => s.trim()).filter(Boolean);

const estado = { fecha: new Date().toISOString(), nuevos: nuevos.length, pendientes: pendientes.length, enviado: false };

// No se repite el resumen si esta semana ya se envió (p. ej. el cron de la mañana
// y luego alguien lanza la Action a mano el mismo lunes). Para forzar: FORZAR_CORREO=1.
const previo = leerJSON('estado-correo.json', null) || {};
const ultimoEnviado = previo.ultimoEnviado || (previo.enviado ? previo.fecha : '') || '';
if (ultimoEnviado) estado.ultimoEnviado = ultimoEnviado;
const lunesDe = (iso) => {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  return t.toISOString().slice(0, 10);
};
if (ultimoEnviado && lunesDe(ultimoEnviado) === lunesDe(estado.fecha) && process.env.FORZAR_CORREO !== '1') {
  estado.omitido = true;
  if (previo.enviado) estado.enviado = true;
  estado.motivo = `Ya se envió el resumen de esta semana (${String(ultimoEnviado).slice(0, 10)}). No se repite.`;
  fs.writeFileSync(path.join(RAIZ, 'estado-correo.json'), JSON.stringify(estado, null, 1));
  console.log(estado.motivo);
  process.exit(0);
}

if (!usuario || !clave) {
  // Sin credenciales: no se envía y no se rompe la ejecución.
  // Fuera del repositorio cuando corre en la Action, para no ensuciarlo.
  const destinoPreview = process.env.RUNNER_TEMP
    ? path.join(process.env.RUNNER_TEMP, 'resumen-semanal-preview.html')
    : path.join(RAIZ, 'resumen-semanal-preview.html');
  fs.writeFileSync(destinoPreview, HTML);
  estado.preview = destinoPreview;
  estado.motivo = 'Faltan MAIL_USER o MAIL_PASS: resumen generado, no enviado.';
  console.log(estado.motivo);
  console.log('Previsualización: ' + destinoPreview);
} else {
  try {
    await enviarCorreo({
      host: process.env.MAIL_HOST || 'smtp.gmail.com',
      puerto: process.env.MAIL_PORT || 465,
      usuario, clave,
      de: `Buscador Erasmus+ FP <${usuario}>`,
      para: destino,
      asunto, texto, html: HTML,
    });
    estado.enviado = true;
    estado.ultimoEnviado = estado.fecha;
    estado.destino = destino;
    console.log(`Enviado a ${destino.join(', ')} · nuevos: ${nuevos.length}`);
  } catch (e) {
    estado.error = e.message;
    console.error('No se pudo enviar:', e.message);
    // Sale con éxito igualmente: el catálogo ya se actualizó y no queremos
    // que la Action entera quede en rojo por el correo.
  }
}

fs.writeFileSync(path.join(RAIZ, 'estado-correo.json'), JSON.stringify(estado, null, 1));
console.log(texto);
