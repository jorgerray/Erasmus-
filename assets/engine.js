(function () {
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

function buscarCursos(consulta, filtros) {
  filtros = filtros || {};
  var q = normalizar(consulta || '');
  var palabras = q.split(/\s+/).filter(function (t) { return t.length > 1; });
  var temas = filtros.temas || [];
  var pais = filtros.pais || 'todos';
  var presupuesto = filtros.presupuesto || 'todos';
  var orden = filtros.orden || 'relevancia';
  var duracionFiltro = filtros.duracion || 'todas';
  var tope = Number(filtros.tope) || 0;
  var hits = [];

  HOJA.forEach(function (c) {
    if (pais !== 'todos' && c.p !== pais) return;

    var tituloNorm = normalizar(c.t || '');
    var texto = normalizar([c.t, c.o, c.p, c.c, c.d].join(' '));

    if (palabras.length) {
      var enTitulo = palabras.every(function (w) { return tituloNorm.indexOf(w) !== -1; });
      var enTodo = palabras.every(function (w) { return texto.indexOf(w) !== -1; });
      if (!enTitulo && !enTodo) return;
    }

    if (temas.length) {
      var cumple = temas.some(function (id) {
        var def = temaCurso_(id);
        if (!def) return false;
        return def.terminos.some(function (z) { return texto.indexOf(normalizar(z)) !== -1; });
      });
      if (!cumple) return;
    }

    var precio = parseFloat(String(c.pr || '').replace(/[^0-9.]/g, ''));
    if (presupuesto === 'hasta_tope' && !(precio && tope && precio <= tope)) return;
    if (presupuesto === 'sobre_tope' && !(precio && tope && precio > tope)) return;
    if (presupuesto === 'sin_precio' && c.pr) return;

    var semanas = semanasDe_(c.d);
    if (duracionFiltro === '1' && semanas !== 1) return;
    if (duracionFiltro === '2' && semanas !== 2) return;

    hits.push({
      titulo: c.t, organizadora: c.o, pais: c.p, ciudad: c.c || '',
      duracion: c.d || '', semanas: semanasDe_(c.d), precioNum: (parseFloat(String(c.pr || '').replace(/[^0-9.]/g, '')) || null), precio: c.pr || '', url: c.u || '',
      coincide: palabras.length && tituloNorm.indexOf(palabras[0]) !== -1 ? 'título' : (palabras.length ? 'contenido' : 'tema')
    });
  });

  function precioOrden(h) { return h.precioNum === null ? Infinity : h.precioNum; }
  hits.sort(function (a, b) {
    if (orden === 'precio_asc') return precioOrden(a) - precioOrden(b);
    if (orden === 'precio_desc') {
      var pa = a.precioNum === null ? -1 : a.precioNum, pb = b.precioNum === null ? -1 : b.precioNum;
      return pb - pa;
    }
    if (orden === 'duracion_asc') return (a.semanas || 99) - (b.semanas || 99);
    if (orden === 'duracion_desc') return (b.semanas || 0) - (a.semanas || 0);
    if (a.coincide !== b.coincide) return a.coincide === 'título' ? -1 : 1;
    return a.titulo.localeCompare(b.titulo);
  });

  return {
    consulta: consulta || '',
    hits: hits,
    total: hits.length,
    temas: temas,
    orden: orden,
    aviso: hits.length ? '' : 'Ningún curso del listado coincide. Prueba con otro tema o con el término en inglés.'
  };
}

function buscarPorCompetencias(consulta, filtros) {
  filtros = filtros || {};
  var incluir = filtros.incluirDesconocidos !== false;
  var tope = Number(filtros.tope) > 0 ? Number(filtros.tope) : 1500;
  var pais = String(filtros.pais || 'todos');
  var idioma = String(filtros.idioma || 'todos');
  var fechas = String(filtros.fechas || 'todos');
  var presupuesto = String(filtros.presupuesto || 'todos');
  var encaje = String(filtros.encaje || 'todos');
  var tipo = String(filtros.tipo || 'todos');
  var modalidad = String(filtros.modalidad || 'todos');
  var marcas = filtros.competencias || [];

  consulta = String(consulta || '').trim().slice(0, 120);
  var terminos = normalizar(consulta).split(/\s+/).filter(function (t) { return t.length > 1; });

  // Competencias activas: las marcadas y las que aparecen en la consulta.
  var activas = {};
  marcas.forEach(function (m) { activas[m] = true; });
  COMPETENCIAS.forEach(function (c) {
    var todos = c.es.concat(c.en);
    for (var i = 0; i < todos.length; i++) {
      if (contieneTermino_(normalizar(consulta), normalizar(todos[i]))) { activas[c.id] = true; break; }
    }
  });

  if (!terminos.length && !Object.keys(activas).length) {
    return {
      consulta: consulta, hits: [], total: 0, filtros: filtros, tope: tope,
      aviso: 'Escribe un término o marca un perfil de competencia.'
    };
  }

  var hits = [];
  FICHAS.forEach(function (f) {
    var coincidencias = [];
    var vistos = {};

    function anadir(termino, campo, fragmento, competencia) {
      var k = normalizar(termino) + '|' + campo;
      if (vistos[k]) return;
      vistos[k] = true;
      coincidencias.push({ termino: termino, campo: campo, fragmento: fragmento, competencia: competencia || '' });
    }

    // Términos libres sobre los campos de la ficha.
    terminos.forEach(function (t) {
      f.campos.forEach(function (c) {
        if (coincidencias.length >= 6) return;
        if (contieneTermino_(normalizar(c.texto), t)) {
          anadir(t, c.campo, fragmentoCon_(c.texto, t));
        }
      });
    });

    // Competencias activas: solo si hay evidencia textual en la ficha.
    Object.keys(activas).forEach(function (id) {
      (f.especialidades || []).forEach(function (esp) {
        if (esp.competencia === id && coincidencias.length < 8) {
          anadir(esp.etiqueta, esp.campo, esp.fragmento, id);
        }
      });
    });

    if (!coincidencias.length) return;

    // Filtros. Los desconocidos se incluyen salvo que se desmarquen.
    if (pais !== 'todos' && f.pais !== pais) return;
    if (tipo !== 'todos' && f.tipo !== tipo) return;
    if (modalidad !== 'todos') {
      var esCurso = (f.tipo === 'programa' || f.tipo === 'curso');
      var esAnfitrion = (f.tipo === 'instituto' || f.tipo === 'universidad' || f.tipo === 'intermediaria');
      if (modalidad === 'curso' && !esCurso) return;
      if (modalidad === 'shadowing' && !esAnfitrion) return;
    }

    if (idioma !== 'todos') {
      var esDesconocido = f.idioma.estado === 'desconocido';
      if (idioma === 'desconocido') {
        if (!esDesconocido) return;
      } else {
        if (f.idioma.valor !== idioma) {
          if (esDesconocido && !incluir) return;
          if (!esDesconocido) return;
        }
      }
    }

    if (fechas !== 'todos') {
      var est = f.edicion.estado;
      if (fechas === 'con_fecha') {
        if (est !== 'anunciada' && est !== 'caducada') return;
      } else if (fechas === 'sin_fechas') {
        if (est !== 'sin_fechas_publicadas') return;
      } else if (fechas === 'sin_verificar') {
        if (est !== 'sin_verificar') return;
      }
    }

    if (presupuesto !== 'todos') {
      var sub = f.coste.subtotal;
      if (presupuesto === 'hasta_tope') {
        if (sub === null || sub === undefined || sub > tope) {
          if (sub === null && incluir && f.coste.estado === 'sin_datos') { /* se queda, marcado */ }
          else return;
        }
      } else if (presupuesto === 'sobre_tope') {
        if (sub === null || sub === undefined || sub <= tope) return;
      } else if (presupuesto === 'sin_precio') {
        if (f.coste.estado !== 'sin_datos') return;
      }
    }

    if (encaje !== 'todos') {
      if (f.encajeFP.nivel !== encaje) {
        if (f.encajeFP.nivel === 'desconocido' && incluir) { /* se queda */ }
        else return;
      }
    }

    var puntos = coincidencias.length * 2;
    if (f.nombre && terminos.some(function (t) { return contieneTermino_(normalizar(f.nombre), t); })) puntos += 3;
    if (f.oferta.categoria === 'acogida') puntos += 2;

    hits.push({
      id: f.id,
      titulo: f.nombre + (f.detalle ? ' · ' + f.detalle : ''),
      nombre: f.nombre,
      pais: f.pais,
      ciudad: f.ciudad,
      tipo: f.tipo,
      origen: f.origen,
      web: f.web,
      emails: f.emails,
      oferta: f.oferta,
      edicion: f.edicion,
      coste: { estado: f.coste.estado, subtotal: f.coste.subtotal, texto: textoCoste_(f, tope), mencionados: f.coste.mencionados },
      encajeFP: f.encajeFP,
      disponibilidad: disponibilidadDe_(f),
      idioma: f.idioma,
      especialidades: f.especialidades,
      coincidencias: coincidencias,
      interes: Object.keys(activas),
      puntos: puntos
    });
  });

  hits.sort(function (a, b) { return b.puntos - a.puntos; });

    // Si no hay resultados, decir qué perfiles sí están documentados.
  var alternativas = [];
  if (!hits.length) {
    COMPETENCIAS.forEach(function (c) {
      var n = FICHAS.filter(function (f) {
        return (f.especialidades || []).some(function (e) { return e.competencia === c.id; });
      }).length;
      if (n > 0) alternativas.push({ id: c.id, etiqueta: c.etiqueta, n: n });
    });
  }

return {
    consulta: consulta,
    alternativas: alternativas,
    hits: hits,
    total: hits.length,
    filtros: {
      pais: pais, idioma: idioma, fechas: fechas, presupuesto: presupuesto,
      encaje: encaje, tipo: tipo, incluirDesconocidos: incluir, tope: tope
    },
    tope: tope,
    competenciasActivas: Object.keys(activas),
    aviso: hits.length ? '' : 'Ninguna ficha documenta lo que buscas con estos filtros. Prueba un perfil con resultados o incluye datos desconocidos.'
  };
}

function contieneTermino_(textoNorm, terminoNorm) {
  if (!textoNorm || !terminoNorm) return false;
  var esc = String(terminoNorm).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return new RegExp('(^|[^a-z0-9])' + esc + '([^a-z0-9]|$)').test(textoNorm);
}

function disponibilidadDe_(f) {
  var over = leerJSON_(PROP_DISP, {}) || {};
  if (over[f.id]) return { estado: over[f.id], origen: 'manual' };
  var c = f.oferta && f.oferta.categoria;
  if (c === 'oferta') return { estado: 'acepta', origen: 'fuente' };
  if (c === 'reciproco' || c === 'busca_anfitrion' || c === 'precedente') {
    return { estado: 'por_confirmar', origen: 'fuente' };
  }
  return { estado: 'sin_info', origen: 'sin datos' };
}

function escribirJSON_(clave, valor) {
  try { props_().setProperty(clave, JSON.stringify(valor)); return true; }
  catch (e) { return false; }
}

function estadoDeUrl_(url) {
  var m = estadoEnlaces_();
  return m[url] || { estado: 'sin_comprobar', codigo: 0, fecha_comprobacion: '', fecha_regeneracion: '' };
}

function estadoEnlaces_() { return leerJSON_(PROP_ENLACES, {}) || {}; }

function fichaLigera_(f) {
  var c = {};
  for (var k in f) if (k !== 'campos') c[k] = f[k];
  if (c.especialidades) {
    c.especialidades = c.especialidades.map(function (e) {
      return {
        competencia: e.competencia, etiqueta: e.etiqueta, termino: e.termino,
        campo: e.campo, fragmento: String(e.fragmento || '').slice(0, 200)
      };
    });
  }
  if (c.oferta && c.oferta.evidencia) {
    c.oferta.evidencia = {
      campo: c.oferta.evidencia.campo,
      fragmento: String(c.oferta.evidencia.fragmento || '').slice(0, 220)
    };
  }
  c.disponibilidad = disponibilidadDe_(f);
  c.enlaces = (c.enlaces || []).map(function (e) {
    var est = estadoDeUrl_(e.url);
    return { tipo: e.tipo, url: e.url, etiqueta: e.etiqueta, estado: est.estado, codigo: est.codigo, fecha: est.fecha_comprobacion };
  });
  if (c.experiencia) c.experiencia.detalle = String(c.experiencia.detalle || '').slice(0, 240);
  if (c.sede) c.sede.detalle = String(c.sede.detalle || '').slice(0, 200);
  return c;
}

function fragmentoCon_(texto, terminoNorm) {
  var t = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  var partes = t.split(/(?:\u2022|;|\.\s+)/);
  for (var i = 0; i < partes.length; i++) {
    if (contieneTermino_(normalizar(partes[i]), terminoNorm)) {
      var s = partes[i].trim();
      return s.length > 240 ? s.slice(0, 237) + '…' : s;
    }
  }
  return t.length > 240 ? t.slice(0, 237) + '…' : t;
}

function getAvisos_() {
  var a = leerJSON_(PROP_AVISOS, null);
  if (a && a.length) return a;
  // En la versión estática los avisos van en datos.js (build.mjs); en Apps Script
  // AVISOS no existe y esta rama no se ejecuta.
  if (typeof AVISOS !== 'undefined' && AVISOS && AVISOS.length) return AVISOS;
  return [];  // sin aviso por defecto; se fija con setAvisos([...])
}

function getFichas(filtro) {
  filtro = filtro || {};
  var pais = String(filtro.pais || 'todos');
  var tipo = String(filtro.tipo || 'todos');
  var origen = String(filtro.origen || 'todos');
  var ofrece = String(filtro.ofrece || 'todos');
  var temporada = String(filtro.temporada || 'todos');
  var q = normalizar(filtro.q || '');
  var offset = Math.max(0, Number(filtro.offset) || 0);
  var limite = Math.min(60, Math.max(1, Number(filtro.limite) || 24));
  // Las fichas del directorio ya tienen su propia seccion: no se repiten aqui.
  var conDirectorio = !!filtro.incluirRepetidas || String(filtro.ofrece || 'todos') !== 'todos';
  var lista = FICHAS.filter(function (f) {
    if (!conDirectorio && f.origen === 'directorio') return false;
    if (pais !== 'todos' && f.pais !== pais) return false;
    if (tipo !== 'todos' && f.tipo !== tipo) return false;
    if (origen !== 'todos' && f.origen !== origen) return false;
    if (temporada !== 'todos') {
      var mes = mesesDeEdicion_(f.edicion);
      if (temporada === 'verano' && !mes.some(function (m) { return m >= 6 && m <= 8; })) return false;
      if (temporada === 'otono' && !mes.some(function (m) { return m >= 9 || m <= 2; })) return false;
      if (temporada === 'todo_ano' && !mes.length) return false;
    }
    if (ofrece === 'sin_datos') { if (f.ofrece) return false; }
    else if (ofrece !== 'todos') { if (String(f.ofrece || '').indexOf(ofrece) === -1) return false; }
    if (q) {
      var t = normalizar([f.nombre, f.detalle, f.pais, f.ciudad, f.tipo, f.oferta.motivo].join(' '));
      if (t.indexOf(q) === -1) return false;
    }
    return true;
  });
  var total = lista.length;
  return {
    fichas: lista.slice(offset, offset + limite).map(fichaLigera_),
    total: total, offset: offset, limite: limite,
    hayMas: offset + limite < total
  };
}

function getFichasPorIds(ids) {
  var mapa = {};
  FICHAS.forEach(function (f) { mapa[f.id] = f; });
  return (ids || []).slice(0, 8).map(function (id) {
    return mapa[id] ? fichaLigera_(mapa[id]) : null;
  }).filter(Boolean);
}

function getMeta() {
  var tipos = [];
  for (var k in TIPOS) tipos.push({ id: k, etiqueta: TIPOS[k].etiqueta, corto: TIPOS[k].corto });
  var paises = {};
  ENTIDADES.forEach(function (e) { paises[e.pais] = true; });
  var paisesFichas = {};
  FICHAS.forEach(function (f) { paisesFichas[f.pais] = true; });
  // Reino Unido y Suiza son países asociados a Erasmus+ desde el 1 de enero de 2027:
  // aparecen en todos los filtros y desplegables aunque aún no haya fichas suyas.
  ['Reino Unido', 'Suiza'].forEach(function (p) { paises[p] = true; paisesFichas[p] = true; });
  return {
    tipos: tipos,
    paises: Object.keys(paises).sort(),
    paisesFichas: Object.keys(paisesFichas).sort(),
    entidades: ENTIDADES,
    fuentes: FUENTES.concat(FUENTES_SERVICIOS).map(function (f) {
      // Una organizadora imparte el curso por definicion; una intermediaria declara lo suyo.
      var of = f.ofrece || (f.tipo === 'organizadora' ? 'cursos' : '');
      return { id: f.id, nombre: f.nombre, pais: f.pais, tipo: f.tipo, web: f.web, ofrece: of };
    }),
    totalEntidades: ENTIDADES.length,
    totalDosieres: DOSIERES.length,
    hoja: HOJA,
    totalHoja: HOJA.length,
    portales: PORTALES,
    totalPortales: PORTALES.length,
    totalFuentes: FUENTES.concat(FUENTES_SERVICIOS).length,
    totalFichas: FICHAS.length,
    competencias: COMPETENCIAS,
    temasCurso: TEMAS_CURSO,
    ayuda: AYUDA_OFICIAL,
    avisos: getAvisos_(),
    version: '2026-12-06'
  };
}

function leerJSON_(clave, defecto) {
  try {
    var v = props_().getProperty(clave);
    return v ? JSON.parse(v) : defecto;
  } catch (e) { return defecto; }
}

function limpiar(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#8211;/g, '-').replace(/&#8212;/g, '-')
    .replace(/&#8216;|&#8217;/g, "'").replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#038;|&amp;/g, '&').replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"').replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function mesesDeEdicion_(ed) {
  var t = normalizar((ed && ed.detalle) || '');
  var nombres = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  var cortos = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  var meses = [];
  nombres.forEach(function (n, i) { if (t.indexOf(n) !== -1) meses.push(i + 1); });
  cortos.forEach(function (c, i) { if (new RegExp('\\b' + c + '\\b').test(t)) meses.push(i + 1); });
  return meses.filter(function (v, i, a) { return a.indexOf(v) === i; });
}

function normalizar(s) {
  return limpiar(s).toLowerCase()
    .normalize ? limpiar(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
               : limpiar(s).toLowerCase();
}

function props_() { return PropertiesService.getScriptProperties(); }

function semanasDe_(texto) {
  var m = String(texto || '').match(/(\d+)\s*semana/i);
  return m ? Number(m[1]) : null;
}

function setAvisos(lista) {
  escribirJSON_(PROP_AVISOS, lista || []);
  return getAvisos_();
}

function temaCurso_(id) {
  for (var i = 0; i < TEMAS_CURSO.length; i++) if (TEMAS_CURSO[i].id === id) return TEMAS_CURSO[i];
  return null;
}

function textoCoste_(f, tope) {
  var sub = f.coste.subtotal;
  if (sub === null || sub === undefined) {
    return f.coste.estado === 'mencion_sin_desglose'
      ? 'Importe mencionado sin desglose (no significa gratis)'
      : 'Sin coste publicado (no significa gratis)';
  }
  return sub + ' € conocidos · incompleto' + (sub > tope ? ' · supera el tope' : '');
}

  window.MOTOR = {
    getMeta: getMeta,
    getFichas: getFichas,
    getFichasPorIds: getFichasPorIds,
    buscarCursos: buscarCursos,
    buscarPorCompetencias: buscarPorCompetencias
  };
})();
