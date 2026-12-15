/**
 * Cliente SMTP mínimo, sin dependencias (solo módulos nativos de Node).
 *
 * Motivo: la Action no necesita npm install, así que no puede fallar por
 * el registro de paquetes ni ralentizarse. Habla SMTP por TLS implícito
 * (puerto 465), que es lo que usa Gmail con contraseña de aplicación.
 *
 * No pretende cubrir todo RFC 5321: solo lo justo para un correo de texto
 * con una parte HTML, autenticando con AUTH LOGIN.
 */
import tls from 'node:tls';

const CRLF = '\r\n';

/** Envuelve el socket en algo con líneas y respuestas multiparte. */
function lector(socket) {
  let buffer = '';
  let esperando = null;

  const alimentar = () => {
    // Una respuesta SMTP puede ocupar varias líneas: 250-... y la última 250 ...
    while (esperando) {
      const lineas = buffer.split(CRLF);
      if (lineas.length < 2) return;
      let i = 0;
      let codigo = null;
      const texto = [];
      let completa = false;
      while (i < lineas.length - 1) {
        const l = lineas[i];
        if (l.length < 3) { i++; continue; }
        const c = l.slice(0, 3);
        if (!/^\d{3}$/.test(c)) { i++; continue; }
        codigo = c;
        texto.push(l.slice(4));
        i++;
        if (l[3] !== '-') { completa = true; break; }
      }
      if (!completa) return;
      buffer = lineas.slice(i).join(CRLF);
      const resolver = esperando;
      esperando = null;
      resolver({ codigo: Number(codigo), texto: texto.join(' ') });
    }
  };

  socket.on('data', d => { buffer += d.toString('utf8'); alimentar(); });

  return {
    respuesta() {
      return new Promise((resolve, reject) => {
        esperando = resolve;
        alimentar();
        setTimeout(() => {
          if (esperando === resolve) { esperando = null; reject(new Error('SMTP: sin respuesta')); }
        }, 20000).unref?.();
      });
    },
    cerrar() { try { socket.end(); } catch { /* ya cerrado */ } },
  };
}

/** Codifica una cabecera con acentos o símbolos según RFC 2047. */
export function cabecera(txt) {
  if (!/[^\x20-\x7e]/.test(txt)) return txt;
  return '=?UTF-8?B?' + Buffer.from(txt, 'utf8').toString('base64') + '?=';
}

/** Escapa un mensaje para el modo DATA: una línea con solo "." acaba el envío. */
export function escaparData(txt) {
  return txt.replace(/\r?\n/g, CRLF).replace(/^\./gm, '..');
}

/**
 * Envía un correo.
 * @param {object} o
 * @param {string} o.host     servidor (por defecto smtp.gmail.com)
 * @param {number} o.puerto   465 por defecto (TLS implícito)
 * @param {string} o.usuario  cuenta de envío
 * @param {string} o.clave    contraseña de aplicación
 * @param {string} o.de       remitente visible
 * @param {string[]} o.para   destinatarios
 * @param {string} o.asunto
 * @param {string} o.texto
 * @param {string} [o.html]
 */
export async function enviarCorreo(o) {
  const host = o.host || 'smtp.gmail.com';
  const puerto = Number(o.puerto || 465);
  const de = o.de || o.usuario;

  const socket = tls.connect({ host, port: puerto, servername: host });
  const lector1 = lector(socket);

  const espera = async (codigosValidos, paso) => {
    const r = await lector1.respuesta();
    if (!codigosValidos.includes(r.codigo)) {
      throw new Error(`SMTP ${paso}: ${r.codigo} ${r.texto}`);
    }
    return r;
  };

  try {
    await new Promise((resolve, reject) => {
      socket.once('secureConnect', resolve);
      socket.once('error', reject);
      setTimeout(() => reject(new Error('SMTP: no se pudo conectar')), 20000).unref?.();
    });

    await espera([220], 'saludo');
    const manda = async (linea, codigos, paso) => {
      socket.write(linea + CRLF);
      return espera(codigos, paso);
    };

    await manda('EHLO buscador-erasmus', [250], 'EHLO');
    const auth = Buffer.from(o.usuario).toString('base64');
    const pass = Buffer.from(o.clave).toString('base64');
    await manda('AUTH LOGIN', [334], 'AUTH');
    await manda(auth, [334], 'usuario');
    await manda(pass, [235], 'contraseña');

    await manda(`MAIL FROM:<${o.usuario}>`, [250], 'MAIL FROM');
    for (const d of o.para) await manda(`RCPT TO:<${d}>`, [250, 251], 'RCPT TO');
    await manda('DATA', [354], 'DATA');

    const frontera = 'erasmus-' + Date.now().toString(36);
    const cabeceras = [
      `From: ${de.includes('<') ? de.replace(/^([^<]+)</, (m, n) => cabecera(n.trim()) + ' <') : cabecera(de)}`,
      `To: ${o.para.join(', ')}`,
      `Subject: ${cabecera(o.asunto)}`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${frontera}"`,
    ];
    const cuerpo = [
      '',
      `--${frontera}`,
      'Content-Type: text/plain; charset="utf-8"',
      'Content-Transfer-Encoding: 8bit',
      '',
      o.texto,
      `--${frontera}`,
      ...(o.html
        ? ['Content-Type: text/html; charset="utf-8"', 'Content-Transfer-Encoding: 8bit', '', o.html]
        : ['Content-Type: text/html; charset="utf-8"', 'Content-Transfer-Encoding: 8bit', '', `<pre>${o.texto}</pre>`]),
      `--${frontera}--`,
      '',
    ].join(CRLF);

    socket.write(escaparData(cabeceras.join(CRLF) + cuerpo) + CRLF + '.' + CRLF);
    await espera([250], 'envío');
    socket.write('QUIT' + CRLF);
    await espera([221], 'QUIT').catch(() => {});

    return { ok: true };
  } finally {
    lector1.cerrar();
  }
}
