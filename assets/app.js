
(function () {
  'use strict';

  var ETIQUETA = {
    universidad: 'Universidad',
    instituto: 'Instituto',
    intermediaria: 'Intermediaria',
    organizadora: 'Organizadora',
    anuncio: 'Anuncio',
    programa: 'Programa',
    precedente: 'Precedente',
    normativa: 'Normativa'
  };

  var ETIQUETA_OFERTA = {
    acogida: 'Oferta de acogida',
    reciproco: 'Intercambio recíproco',
    busca_anfitrion: 'Busca anfitrión o socio',
    precedente: 'Precedente histórico',
    desconocida: 'Categoría desconocida'
  };

  var ETIQUETA_EDICION = {
    anunciada: 'Edición anunciada',
    sin_fechas_publicadas: 'Sin fechas publicadas',
    caducada: 'Edición caducada',
    sin_verificar: 'Sin fechas verificadas'
  };

  var ETIQUETA_ESTADO = {
    por_consultar: 'Por consultar',
    contactado: 'Contactado',
    respondio: 'Respondió',
    confirmado: 'Confirmado'
  };

  var CLAVE_CORTA = 'erasmus-corta-v3';
  var CLAVE_ESTADOS = 'erasmus-estados-v3';
  var CLAVE_HUELLAS = 'erasmus-huellas-v3';

  var estado = {
    tipoBusqueda: 'todos',
    tipoEntidad: 'todos',
    pais: 'todos',
    entidades: [],
    fichas: [],
    competencias: [],
    activas: {},
    temas: {},
    meta: null,
    limHoja: 24,
    limFue: 24,
    limPort: 24,
    fichasOffset: 0,
    fichasTotal: 0,
    vista: 'inicio',
    ultimaBusqueda: 0
  };

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Solo se enlaza http(s): nunca javascript:, data: ni rutas inventadas.
  function urlSegura(u) {
    var s = String(u || '').trim();
    return /^https?:\/\//i.test(s) ? s : '';
  }

  function enlace(u, texto, clase) {
    var ok = urlSegura(u);
    if (!ok) return '<span class="mono">' + esc(texto || 'sin enlace acreditado') + '</span>';
    return '<a href="' + esc(ok) + '" target="_blank" rel="noopener"' + (clase ? ' class="' + clase + '"' : '') + '>' + esc(texto) + ' ↗</a>';
  }

  // ------------------------------------------------ Países asociados en 2027
  // Reino Unido y Suiza participan en Erasmus+ como países asociados desde el
  // 1 de enero de 2027 (Convocatoria 2027: EAC/A11/2026). Deben aparecer en
  // todos los filtros, desplegables y búsquedas aunque aún no haya datos suyos.
  var PAISES_2027 = ['Reino Unido', 'Suiza'];
  function conPaises2027(lista) {
    var out = (lista || []).slice();
    PAISES_2027.forEach(function (p) { if (out.indexOf(p) === -1) out.push(p); });
    return out.sort(function (a, b) { return normaliza(a).localeCompare(normaliza(b), 'es'); });
  }

  function normaliza(s) {
    return String(s || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function leer(clave, defecto) {
    try {
      var v = localStorage.getItem(clave);
      return v ? JSON.parse(v) : defecto;
    } catch (e) { return defecto; }
  }

  function guardar(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); return true; } catch (e) { return false; }
  }

  function badge(texto, clase) {
    return '<span class="badge ' + (clase || 'b-neutro') + '">' + esc(texto) + '</span>';
  }

  function badgeTipo(t) {
    return '<span class="badge b-' + esc(t) + '">' + esc(ETIQUETA[t] || t || '—') + '</span>';
  }

  function badgeOferta(o) {
    var clase = o.categoria === 'acogida' ? 'b-ok' : o.categoria === 'desconocida' ? 'b-neutro' : 'b-warn';
    return badge(ETIQUETA_OFERTA[o.categoria] || 'Categoría desconocida', clase);
  }

  function badgeEdicion(e) {
    var clase = e.estado === 'anunciada' ? 'b-ok' : e.estado === 'caducada' ? 'b-mal' : 'b-neutro';
    return badge(ETIQUETA_EDICION[e.estado] || 'Sin fechas verificadas', clase);
  }

  // ------------------------------------------------------------- API
  function api() {
    if (typeof google !== 'undefined' && google.script && google.script.run) return google.script.run;
    return window.__DEMO_API || null;
  }

  function llamar(nombre, args, ok, fallo) {
    var r = api();
    if (!r) { if (fallo) fallo(new Error('Sin conexión con Apps Script.')); return; }
    var cadena = r;
    if (typeof r.withSuccessHandler === 'function') {
      cadena = r.withSuccessHandler(ok);
      if (fallo) cadena = cadena.withFailureHandler(fallo);
      cadena[nombre].apply(cadena, args);
    } else {
      r[nombre].apply(r, args.concat([ok, fallo]));
    }
  }

  // ------------------------------------------------------------- tema
  function iniciarTema() {
    var btn = $('btnTema');
    if (!btn) return;
    function actual() {
      return document.documentElement.getAttribute('data-tema') === 'oscuro' ? 'oscuro' : 'claro';
    }
    function pintarBoton() {
      var oscuro = actual() === 'oscuro';
      btn.setAttribute('aria-pressed', oscuro ? 'true' : 'false');
      var txt = $('txtTema');
      if (txt) txt.textContent = oscuro ? 'Claro' : 'Oscuro';
      btn.setAttribute('title', oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
    }
    btn.addEventListener('click', function () {
      var nuevo = actual() === 'oscuro' ? 'claro' : 'oscuro';
      if (nuevo === 'oscuro') document.documentElement.setAttribute('data-tema', 'oscuro');
      else document.documentElement.removeAttribute('data-tema');
      try { localStorage.setItem('erasmus-tema', nuevo); } catch (e) {}
      pintarBoton();
    });
    pintarBoton();
  }

  // ------------------------------------------------------------- competencias

  function pintarTemas() {
    var caja = $('chipsTemas');
    if (!caja) return;
    var lista = estado.meta ? (estado.meta.temasCurso || []) : [];
    caja.innerHTML = lista.map(function (t) {
      return '<button type="button" class="chipC chipT" data-tema="' + esc(t.id) + '" aria-pressed="false">' + esc(t.etiqueta) + '</button>';
    }).join('');
  }

  function temaActivo(id) { return !!estado.temas[id]; }

  function pintarCompetencias() {
    var caja = $('chipsCompetencias');
    if (!caja) return;
    caja.innerHTML = (estado.competencias || []).map(function (c) {
      return '<button type="button" class="chipC" data-comp="' + esc(c.id) + '" aria-pressed="false" title="' +
        esc(c.etiqueta) + '">' + esc(c.corto || c.etiqueta) + '</button>';
    }).join('');
    caja.querySelectorAll('[data-comp]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-comp');
        if (estado.activas[id]) delete estado.activas[id];
        else estado.activas[id] = true;
        b.classList.toggle('activo', !!estado.activas[id]);
        b.setAttribute('aria-pressed', estado.activas[id] ? 'true' : 'false');
        if ($('q').value.trim().length >= 2 || Object.keys(estado.activas).length) buscar();
      });
    });
  }

  function pintarPaisesBusqueda(paises) {
    var sel = $('paisBusqueda');
    if (!sel) return;
    var actual = sel.value;
    sel.innerHTML = '<option value="todos">Todos</option>' + (paises || []).map(function (p) {
      return '<option value="' + esc(p) + '">' + esc(p) + '</option>';
    }).join('');
    if (actual) sel.value = actual;
  }

  // ------------------------------------------------------------- búsqueda
  function enlaceExterno() {
    var el = $('busquedaWeb');
    if (!el) return;
    var destinos = { Irlanda: 'Ireland', España: 'Spain', 'España (agencia)': 'Spain', Italia: 'Italy', Francia: 'France', Alemania: 'Germany', Polonia: 'Poland', Finlandia: 'Finland', Grecia: 'Greece', Croacia: 'Croatia', Chipre: 'Cyprus', Chequia: 'Czechia', Hungría: 'Hungary', Islandia: 'Iceland', Portugal: 'Portugal', Malta: 'Malta', Austria: 'Austria', 'Países Bajos': 'Netherlands', Eslovenia: 'Slovenia', 'Reino Unido': 'United Kingdom', Suiza: 'Switzerland' };
    var pais = $('paisBusqueda') ? $('paisBusqueda').value : 'todos';
    var q = $('q') ? $('q').value.trim() : '';
    var consulta = ['Erasmus+ KA122 VET', 'job shadowing', q, destinos[pais] || (pais !== 'todos' ? pais : '')].filter(Boolean).join(' ');
    el.href = 'https://www.google.com/search?q=' + encodeURIComponent(consulta);
    el.textContent = 'Búsqueda en internet ↗';
  }

  function filtros() {
    return {
      pais: $('paisBusqueda').value || 'todos',
      idioma: $('fIdioma').value || 'todos',
      fechas: $('fFechas').value || 'todos',
      presupuesto: $('fPresupuesto').value || 'todos',
      encaje: $('fEncaje').value || 'todos',
      tipo: estado.tipoBusqueda,
      modalidad: $('modalidad') ? $('modalidad').value : 'todos',
      tope: Number($('fTope').value) || 1500,
      incluirDesconocidos: $('fDesconocidos').checked,
      competencias: Object.keys(estado.activas),
      temas: Object.keys(estado.temas).filter(function (k) { return estado.temas[k]; }),
      orden: ($('fOrden') && $('fOrden').value) || 'relevancia',
      duracion: ($('fDuracion') && $('fDuracion').value) || 'todas'
    };
  }

  function buscar() {
    enlaceExterno();
    var q = $('q').value.trim();
    var activas = Object.keys(estado.activas);
    var temasOn = Object.keys(estado.temas).filter(function (k) { return estado.temas[k]; });
    // Se puede buscar solo con país (o sin nada): devuelve el catálogo filtrado.
    var hayFiltro = ($('paisBusqueda') && $('paisBusqueda').value !== 'todos');
    if (q.length === 1 && !activas.length && !temasOn.length && !hayFiltro) {
      $('estado').textContent = 'Escribe al menos dos caracteres, elige un tema o un país.';
      return;
    }
    var turno = ++estado.ultimaBusqueda;
    var enCursos = (estado.vista === 'cursos');
    $('estado').textContent = enCursos ? 'Buscando en los cursos del listado…' : 'Buscando coincidencias en las fichas…';
    $('btnBuscar').disabled = true;
    var fn = enCursos ? 'buscarCursos' : 'buscarPorCompetencias';
    llamar(fn, [q, filtros()], function (r) {
      if (turno !== estado.ultimaBusqueda) return;
      $('btnBuscar').disabled = false;
      if (enCursos) {
        // Si el motor devuelve poco, se completa con la búsqueda textual sobre
        // todo el catálogo: es lo que encuentra los cursos en inglés.
        var qq = ($('q') && $('q').value) || '';
        if (qq && (r.hits || []).length < 5) {
          var locales = busquedaLocalCursos(qq);
          var vistos = {};
          (r.hits || []).forEach(function (h) { vistos[normTxt(h.titulo)] = true; });
          var extra = locales.filter(function (h) { return !vistos[normTxt(h.titulo)]; });
          if (extra.length) {
            r.hits = (r.hits || []).concat(extra);
            r.total = r.hits.length;
            r.aviso = '';
          }
        }
        pintarCursos(r);
        return;
      }
      pintarResultados(r);
      return;
    }, function () {
      if (turno !== estado.ultimaBusqueda) return;
      $('btnBuscar').disabled = false;
      $('estado').textContent = 'No se pudo completar la consulta. Reintenta o usa la búsqueda externa.';
      $('resultados').innerHTML = '';
    });
  }

  function chipDisponibilidad(d) {
    var v = (d && d.estado) || 'sin_info';
    if (v === 'acepta') return '<span class="disp disp-ok" title="La fuente publica que acepta acogida">● Acepta</span>';
    if (v === 'por_confirmar') return '<span class="disp disp-por" title="Hay indicios, falta confirmación escrita">● Por confirmar</span>';
    return '<span class="disp disp-sin" title="La fuente no permite saberlo">● Sin info</span>';
  }

  function textoCoste(c) {
    return c.texto || 'Sin coste publicado (no significa gratis)';
  }

  function tarjetaResultado(h) {
    var coincide = (h.coincidencias || []).slice(0, 5).map(function (c) {
      return '<li><b>' + esc(c.termino) + '</b> <span class="campo">' + esc(c.campo) + '</span><br>' + esc(c.fragmento) + '</li>';
    }).join('');
    var enCorta = (leer(CLAVE_CORTA, []) || []).indexOf(h.id) !== -1;
    return '<article class="res-card" data-tipo="' + esc(h.tipo) + '" data-id="' + esc(h.id) + '">' +
      '<h3>' + esc(h.nombre) + (h.ciudad ? ' · ' + esc(h.ciudad) : '') + '</h3>' +
      '<div class="fila">' + badgeTipo(h.tipo) + ' ' + badgeOferta(h.oferta) + ' ' + badgeEdicion(h.edicion) + ' ' + chipDisponibilidad(h.disponibilidad) +
        ' ' + badge(esc(h.pais), 'b-neutro') + ' ' + badge(h.encajeFP.etiqueta, h.encajeFP.nivel === 'alto' ? 'b-ok' : h.encajeFP.nivel === 'bajo' ? 'b-mal' : 'b-warn') + '</div>' +
      '<div class="fila"><span class="mono">Coste</span> ' + esc(textoCoste(h.coste)) + '</div>' +
      '<ul class="coinc">' + coincide + '</ul>' +
      '<div class="acciones">' +
        '<button type="button" data-ver="' + esc(h.id) + '">Ver ficha con evidencias</button>' +
        '<button type="button" data-corta="' + esc(h.id) + '">' + (enCorta ? 'Quitar de Mis seleccionados' : 'Añadir a Mis seleccionados') + '</button>' +
        '<button type="button" data-consulta="' + esc(h.id) + '">Copiar borrador de consulta</button>' +
      '</div></article>';
  }


  // Sinónimos español → inglés: los catálogos Erasmus+ están casi todos en
  // inglés, así que buscar "soldadura" o "inteligencia artificial" a secas no
  // encontraba sus cursos. Se aplican solo a la búsqueda textual local.
  var SINONIMOS = {
    'inteligencia artificial': ['artificial intelligence', ' ai ', 'ai ', 'machine learning'],
    'ia': ['artificial intelligence', ' ai '],
    'soldadura': ['weld', 'soldering'],
    'mecanizado': ['machining', 'cnc', 'machine tool'],
    'metrologia': ['metrolog', 'dimension', 'measurement'],
    'mantenimiento': ['maintenance', 'maintaining'],
    'energia': ['energy', 'renewable', 'solar'],
    'robotica': ['robot'],
    'impresion 3d': ['3d print', '3d printing', 'additive'],
    'automatizacion': ['automat', 'plc'],
    'fabricacion': ['manufactur', 'fabrication'],
    'digital': ['digital', 'ict', 'technology'],
    'inclusion': ['inclus', 'diversity', 'special needs'],
    'idiomas': ['english', 'language', 'clil'],
    'metodologias': ['methodolog', 'project based', 'pbl', 'flipped'],
    'sostenibilidad': ['sustainab', 'climate', 'environment'],
    'clil': ['clil', 'aicle'],
    'bienestar': ['wellbeing', 'well-being', 'mindful']
  };

  function terminosBusqueda(q) {
    var n = normTxt(q).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!n) return [];
    var out = [n];
    Object.keys(SINONIMOS).forEach(function (k) {
      if (n.indexOf(k) !== -1) out = out.concat(SINONIMOS[k]);
    });
    // Palabras sueltas de más de 3 letras, para búsquedas compuestas.
    n.split(' ').forEach(function (w) { if (w.length > 3) out.push(w); });
    return out.filter(function (x, i, a) { return a.indexOf(x) === i; });
  }

  /** Busca en el catálogo completo (hoja + catálogo consolidado) por texto. */
  function busquedaLocalCursos(q) {
    var hoja = (window.DATA && window.DATA.HOJA) || [];
    var terminos = terminosBusqueda(q);
    if (!terminos.length) return [];
    var out = [];
    hoja.forEach(function (c) {
      var heno = normTxt((c.t || '') + ' ' + (c.o || '') + ' ' + (c.d || '') + ' ' + (c.pr || ''));
      var cual = null;
      for (var i = 0; i < terminos.length; i++) {
        if (heno.indexOf(terminos[i]) !== -1) { cual = terminos[i]; break; }
      }
      if (!cual) return;
      out.push({
        titulo: c.t, organizadora: c.o, pais: c.p, ciudad: c.c, url: c.u,
        duracion: c.d, precio: c.pr, coincide: 'título'
      });
    });
    return out;
  }

  function normTxt(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function pintarCursos(r) {
    var hits = r.hits || [];
    $('estado').textContent = hits.length
      ? hits.length + (hits.length === 1 ? ' curso' : ' cursos') + ' del listado coinciden.' +
        (r.temas && r.temas.length ? ' Filtrado por tema.' : '')
      : (r.aviso || 'Ningún curso coincide.');
    if (!hits.length) {
      // Sin resultados: decimos qué sí hay, en vez de dejar al usuario a ciegas.
      var temas = [
        ['inteligencia artificial', 'inteligencia artificial'],
        ['CLIL', 'CLIL'],
        ['metodologías activas', 'metodolog'],
        ['inclusión', 'inclu'],
        ['competencia digital', 'digital'],
        ['sostenibilidad', 'sostenib'],
        ['robótica y STEAM', 'robot'],
        ['idiomas', 'english']
      ];
      var hoja = (window.DATA && window.DATA.HOJA) || [];
      var disponibles = temas.map(function (t) {
        var n = hoja.filter(function (c) { return normTxt((c.t || '') + ' ' + (c.d || '')).indexOf(t[1]) !== -1; }).length;
        return { etiqueta: t[0], n: n };
      }).filter(function (t) { return t.n > 0; });

      $('resultados').innerHTML = '<div class="vacio">' + esc(r.aviso || 'Sin coincidencias.') +
        (disponibles.length
          ? '<div style="margin-top:12px"><b>Temas que sí tienen cursos en el catálogo:</b>' +
            '<div class="chips" style="margin-top:8px">' +
            disponibles.map(function (t) {
              return '<button type="button" class="chip" data-tema-c="' + esc(t.etiqueta) + '">' + esc(t.etiqueta) + ' · ' + t.n + '</button>';
            }).join('') + '</div></div>'
          : '') +
        '<p style="margin:12px 0 0"><b>Los catálogos de formación docente no incluyen mecanizado, CNC ni soldadura.</b> ' +
        'Esos contenidos se encuentran en el <b>job shadowing</b> de institutos de FP y empresas, no en cursos Erasmus+ de profesorado. ' +
        '<a href="#/shadowing" data-ir="shadowing">Ver entidades de acogida</a>.</p>' +
        ' <a href="' + esc(($('busquedaWeb') && $('busquedaWeb').href) || '#') + '" target="_blank" rel="noopener">Buscar en internet ↗</a></div>';
      return;
    }
    $('resultados').innerHTML = hits.map(function (h) {
      var meta = [h.organizadora, h.pais, h.ciudad].filter(Boolean).join(' · ');
      return '<article class="res-card curso-card">' +
        '<h3>' + (h.url ? enlace(h.url, h.titulo) : esc(h.titulo)) + '</h3>' +
        '<div class="fila"><span class="badge b-curso">Curso</span> ' +
          (h.duracion ? '<span class="mono">' + esc(h.duracion) + '</span> ' : '') +
          (h.precio ? '<b class="precio">' + esc(h.precio) + '</b> ' : '<span class="mono">Precio no publicado</span> ') +
          '<span class="mono">' + esc(h.coincide === 'título' ? 'coincide en el título' : h.coincide === 'contenido' ? 'coincide en el contenido' : 'por tema') + '</span>' +
        '</div>' +
        '<div class="fila"><span class="mono">' + esc(meta) + '</span></div>' +
        '</article>';
    }).join('');
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-tema-c]') : null;
    if (!b) return;
    if ($('q')) $('q').value = b.getAttribute('data-tema-c');
    if ($('btnBuscar')) $('btnBuscar').click();
  });

  function pintarResultados(r) {
    var hits = r.hits || [];
    $('estado').textContent = hits.length
      ? hits.length + ' coincidencias · cada una indica el término y el dato que coincide.' +
        (r.filtros && r.filtros.incluirDesconocidos ? ' Se incluyen datos desconocidos.' : ' Solo datos comprobados.')
      : (r.aviso || 'Sin coincidencias con estos filtros.');
    var alt = (r.alternativas || []);
    $('resultados').innerHTML = hits.length
      ? hits.map(tarjetaResultado).join('')
      : '<div class="vacio">' + esc(r.aviso || 'Sin coincidencias.') +
        (alt.length ? '<div class="alt" style="margin-top:10px"><span class="mono">Perfiles con fichas documentadas:</span><div class="chips" style="margin-top:8px">' +
          alt.map(function (a) {
            return '<button type="button" class="chip alt-chip" data-alt="' + esc(a.id) + '">' + esc(a.etiqueta) + ' · ' + a.n + '</button>';
          }).join('') + '</div></div>' : '') +
        '</div>';
  }

  // ------------------------------------------------------------- lista corta
  function corta() { return leer(CLAVE_CORTA, []) || []; }
  function estados() { return leer(CLAVE_ESTADOS, {}) || {}; }

  function alternarCorta(id) {
    var l = corta();
    var i = l.indexOf(id);
    if (i === -1) {
      if (l.length >= 4) {
        $('estadoCorta').textContent = 'Mis seleccionados admite cuatro fichas. Quita una antes de añadir otra.';
        return;
      }
      l.push(id);
    } else {
      l.splice(i, 1);
    }
    guardar(CLAVE_CORTA, l);
    pintarCorta();
    asegurarFichasCorta(function () { pintarCorta(); });
    if ($('resultados').children.length) buscar();
  }

  function fichaPorId(id) {
    for (var i = 0; i < estado.fichas.length; i++) if (estado.fichas[i].id === id) return estado.fichas[i];
    return null;
  }

  // Las fichas guardadas pueden no estar en la página cargada: se piden por id.
  function asegurarFichasCorta(hecho) {
    var l = corta();
    var faltan = l.filter(function (id) { return !fichaPorId(id); });
    if (!faltan.length) { if (hecho) hecho(); return; }
    llamar('getFichasPorIds', [faltan], function (lista) {
      (lista || []).forEach(function (f) { if (f && !fichaPorId(f.id)) estado.fichas.push(f); });
      if (hecho) hecho();
    }, function () { if (hecho) hecho(); });
  }

  // ---------------------------------------------------- F7 · presupuesto
  function euros(n) { return (Math.round(Number(n) || 0)).toLocaleString('es-ES') + ' €'; }

  function calcularPresupuesto() {
    var salida = $('calcSalida');
    if (!salida) return;
    var campos = [
      ['Vuelo', 'cVuelo'], ['Alojamiento', 'cAloj'], ['Manutención', 'cManut'],
      ['Transporte local', 'cTrans'], ['Matrícula o gestión', 'cMatr'], ['Otros', 'cOtros']
    ];
    var total = 0;
    var filas = campos.map(function (c) {
      var v = Number(($(c[1]) && $(c[1]).value) || 0);
      total += v;
      return '<tr><td>' + c[0] + '</td><td>' + euros(v) + '</td></tr>';
    }).join('');
    var beca = Number(($('cBeca') && $('cBeca').value) || 0);
    var dias = Math.max(1, Number(($('cDias') && $('cDias').value) || 1));
    // Se reserva un 20 % de la beca como margen de seguridad.
    var disponible = Math.round(beca * 0.8);
    var margen = beca - disponible;
    var saldo = disponible - total;
    var dia = total / dias;
    salida.innerHTML = '<table>' + filas +
      '<tr><td class="tot">Coste total</td><td class="tot">' + euros(total) + '</td></tr>' +
      '<tr><td>Beca esperada</td><td>' + euros(beca) + '</td></tr>' +
      '<tr><td>Margen de seguridad (20 %)</td><td>' + euros(margen) + '</td></tr>' +
      '<tr><td class="tot">Presupuesto disponible</td><td class="tot">' + euros(disponible) + '</td></tr>' +
      '<tr><td class="tot">Saldo</td><td class="tot ' + (saldo >= 0 ? 'pos' : 'neg') + '">' +
        (saldo >= 0 ? '+' : '−') + euros(Math.abs(saldo)) + '</td></tr>' +
      '<tr><td>Coste por día (' + dias + ')</td><td>' + euros(dia) + '</td></tr>' +
      '</table>';
  }

  // ---------------------------------------------------- F6 · expediente por entidad
  var CLAVE_EXP = 'erasmus-expedientes';

  function expedientes() {
    try { return JSON.parse(localStorage.getItem(CLAVE_EXP) || '{}') || {}; } catch (e) { return {}; }
  }

  function guardarExpediente(id, datos) {
    var t = expedientes();
    t[id] = datos;
    try { localStorage.setItem(CLAVE_EXP, JSON.stringify(t)); } catch (e) {}
  }

  function expedienteHtml(id) {
    var e = expedientes()[id] || {};
    var docs = ['Programa o edición', 'Carta de acogida', 'Learning agreement', 'Seguro', 'Billetes'];
    return '<div class="exp" data-exp="' + esc(id) + '">' +
      '<h5>Expediente de la entidad</h5>' +
      '<div class="exp-grid">' +
        '<label>Fechas tentativas<input type="text" data-campo="fechas" value="' + esc(e.fechas || '') + '" placeholder="20-26 jun 2027"></label>' +
        '<label>Estado del contacto<select data-campo="contacto">' +
          ['', 'Sin escribir', 'Correo enviado', 'Respondido', 'Aceptado por escrito'].map(function (o) {
            return '<option value="' + esc(o) + '"' + ((e.contacto || '') === o ? ' selected' : '') + '>' + esc(o || '—') + '</option>';
          }).join('') + '</select></label>' +
        '<label style="grid-column:1/-1">Notas<textarea data-campo="notas" placeholder="Persona de contacto, condiciones, dudas…">' + esc(e.notas || '') + '</textarea></label>' +
        '<div class="docs">' + docs.map(function (d) {
          var k = 'doc_' + d;
          return '<label style="text-transform:none;letter-spacing:0;font-size:13px"><input type="checkbox" data-campo="' + esc(k) + '"' + (e[k] ? ' checked' : '') + '> ' + esc(d) + '</label>';
        }).join('') + '</div>' +
      '</div></div>';
  }

  // ---------------------------------------------------- F5 · mapa por país
  var COORD = {
    'Irlanda':[53.41,-8.24],'Malta':[35.90,14.51],'Polonia':[51.92,19.15],'Italia':[42.50,12.50],
    'Francia':[46.23,2.21],'Alemania':[51.17,10.45],'Portugal':[39.40,-8.22],'Austria':[47.52,14.55],
    'Grecia':[39.07,21.82],'España':[40.46,-3.75],'España (agencia)':[40.46,-3.75],'Bélgica':[50.50,4.47],
    'Chipre':[35.13,33.43],'Croacia':[45.10,15.20],'Finlandia':[61.92,25.75],'Islandia':[64.96,-19.02],
    'Suecia':[60.13,18.64],'Turquía':[38.96,35.24],'Chequia':[49.82,15.47],'Reino Unido':[55.38,-3.44],
    'Países Bajos':[52.13,5.29],'Hungría':[47.16,19.50],'Varias sedes':[50.00,10.00],
    'Suiza':[46.82,8.23],'Eslovenia':[46.15,14.99]
  };

  function fichasPorPais() {
    var g = {};
    (estado.fichasMapa || []).forEach(function (f) {
      var p = f.pais || 'Sin país';
      (g[p] = g[p] || []).push(f);
    });
    return g;
  }

  function abrirPaisMapa(pais) {
    var panel = $('panelMapa');
    if (!panel) return;
    var lista = (fichasPorPais()[pais] || []);
    panel.innerHTML = '<h4>' + esc(pais) + '</h4>' +
      (lista.length ? '<ul>' + lista.map(function (f) {
        return '<li>' + (f.web ? enlace(f.web, f.nombre) : esc(f.nombre)) +
          '<span class="tipo">' + esc(f.tipo || '') + (f.ofrece ? ' · ' + esc(etiquetaServicio(f.ofrece)) : '') + '</span></li>';
      }).join('') + '</ul>' : '<p class="estado">Sin fichas.</p>');
  }

  function pintarMapa() {
    var caja = $('mapa');
    var porPais = fichasPorPais();
    var paises = Object.keys(porPais).filter(function (p) { return COORD[p]; }).sort();

    // lista de países siempre disponible (respaldo y accesible)
    var lp = $('listaPaisesMapa');
    if (lp) {
      lp.innerHTML = paises.map(function (p) {
        return '<button type="button" data-pais-mapa="' + esc(p) + '">' + esc(p) + '</button>';
      }).join('');
    }
    if (!caja) return;
    if (typeof L === 'undefined') {
      caja.innerHTML = '<div class="vacio" style="margin:12px">El mapa no ha podido cargarse. Usa los botones de país.</div>';
      return;
    }
    if (estado.mapa) { estado.mapa.remove(); estado.mapa = null; }
    var mapa = L.map(caja, { scrollWheelZoom: false }).setView([50, 10], 4);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 12, attribution: '© OpenStreetMap'
    }).addTo(mapa);
    paises.forEach(function (p) {
      var c = COORD[p];
      var n = porPais[p].length;
      L.circleMarker(c, { radius: Math.min(6 + n, 22), color: '#6d28d9', weight: 2,
        fillColor: '#6d28d9', fillOpacity: .35 })
        .addTo(mapa)
        .bindTooltip(p + ' · ' + n, { direction: 'top' })
        .on('click', function () { abrirPaisMapa(p); });
    });
    estado.mapa = mapa;
  }

  function pintarCorta() {
    var caja = $('listaCorta');
    if (!caja) return;
    var l = corta();
    var est = estados();
    if (!l.length) {
      caja.innerHTML = '<div class="vacio">Aún no has añadido fichas. </div>';
      return;
    }
    caja.innerHTML = '<div class="corta">' + l.map(function (id) {
      var f = fichaPorId(id);
      if (!f) return '<div class="vacio">Ficha no disponible: ' + esc(id) + '</div>';
      var e = est[id] || 'por_consultar';
      var correos = (f.emails || []).join(' · ') || 'Sin correo publicado';
      var coste = f.coste && f.coste.texto ? f.coste.texto :
        (f.coste && f.coste.estado === 'mencion_sin_desglose' ? 'Importe mencionado sin desglose' : 'Sin coste publicado');
      return '<article class="cmp-card" data-id="' + esc(id) + '">' +
        '<h4>' + esc(f.nombre) + (f.detalle ? ' · ' + esc(f.detalle) : '') + '</h4>' +
        '<dl>' +
          modulo('Estado', '<span class="badge b-warn">' + esc(ETIQUETA_ESTADO[e]) + '</span>') +
          modulo('Tipo de oferta', badgeOferta(f.oferta) + ' ' + esc(f.oferta.motivo)) +
          modulo('Edición', badgeEdicion(f.edicion) + ' ' + esc(f.edicion.detalle)) +
          modulo('Sede y taller', esc(f.sede.texto || 'Sin sede registrada') + ' — ' + esc(f.sede.detalle)) +
          modulo('Coste total', esc(coste)) +
          modulo('Contacto', esc(correos)) +
          modulo('Respuesta escrita', e === 'respondio' || e === 'confirmado' ? 'Sí, según tu registro' : 'No consta respuesta escrita') +
          modulo('Enlaces', enlacesFicha(f)) +
        '</dl>' +
        '<div class="estado-sel" role="group" aria-label="Estado de la consulta">' +
          Object.keys(ETIQUETA_ESTADO).map(function (k) {
            return '<button type="button" data-estado="' + esc(k) + '" data-ficha="' + esc(id) + '" aria-pressed="' + (e === k) + '">' + esc(ETIQUETA_ESTADO[k]) + '</button>';
          }).join('') +
        '</div>' +
        expedienteHtml(id) +
        '<div class="acciones">' +
          '<button type="button" data-borrador="' + esc(id) + '">Copiar borrador de consulta</button>' +
          '<button type="button" data-quitar="' + esc(id) + '">Quitar</button>' +
        '</div>' +
        '</article>';
    }).join('') + '</div>' +
      '<p class="nota-priv">Tu estado «Confirmado» es tu propio registro de la respuesta recibida: no es una verificación pública de la plaza.</p>';
  }

  // ------------------------------------------------------- F13 · asistente
  var CLAVE_DOCS = 'erasmus-docs-movilidad';

  function wzEstado() {
    if (!estado.wz) estado.wz = { paso: 1, modalidad: 'todos' };
    return estado.wz;
  }

  function pintarWizard() {
    var selT = $('wzTema'), selP = $('wzPais');
    if (!selT || !selP) return;
    var vista = estado.vista === 'shadowing' ? 'shadowing' : 'cursos';
    var opciones = [];
    if (vista === 'cursos') {
      ((estado.meta && estado.meta.temasCurso) || []).forEach(function (t) { opciones.push([t.id, t.etiqueta]); });
    } else {
      (estado.competencias || []).forEach(function (c) { opciones.push([c.id, c.etiqueta]); });
    }
    selT.innerHTML = '<option value="todos">Cualquier tema</option>' + opciones.map(function (o) {
      return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>';
    }).join('');
    var paises = conPaises2027((estado.meta && (estado.meta.paisesFichas || estado.meta.paises)) || []);
    selP.innerHTML = '<option value="todos">Cualquier país</option>' + paises.map(function (x) {
      return '<option value="' + esc(x) + '">' + esc(x) + '</option>';
    }).join('');
    pintarDocs();
    irWzPaso(wzEstado().paso);
  }

  function irWzPaso(n) {
    var w = wzEstado();
    w.paso = Math.min(2, Math.max(1, n));
    var paneles = document.querySelectorAll('[data-wz]');
    for (var i = 0; i < paneles.length; i++) {
      paneles[i].hidden = Number(paneles[i].getAttribute('data-wz')) !== w.paso;
    }
    var pasos = document.querySelectorAll('.wz-paso');
    for (var j = 0; j < pasos.length; j++) {
      var k = Number(pasos[j].getAttribute('data-wz-paso'));
      pasos[j].classList.toggle('activo', k === w.paso);
      pasos[j].classList.toggle('hecho', k < w.paso);
    }
    if ($('wzAtras')) $('wzAtras').hidden = w.paso === 1;
    if ($('wzSiguiente')) $('wzSiguiente').hidden = w.paso >= 2;
    if ($('wzBuscar')) $('wzBuscar').hidden = w.paso !== 2;
    var m = { curso: 'Cursos de formación', shadowing: 'Job shadowing', todos: 'Cursos y job shadowing' }[w.modalidad] || 'Todo';
    var tema = $('wzTema');
    var et = tema && tema.value !== 'todos' ? tema.options[tema.selectedIndex].text : 'cualquier tema';
    var pais = $('wzPais');
    var ep = pais && pais.value !== 'todos' ? pais.value : 'cualquier país';
    if ($('wzResumen')) $('wzResumen').textContent = m + ' · ' + et + ' · ' + ep;
  }

  function pintarDocs() {
    var guardados = leer(CLAVE_DOCS, {}) || {};
    var cajas = document.querySelectorAll('.wz-check input[data-doc]');
    for (var i = 0; i < cajas.length; i++) {
      cajas[i].checked = !!guardados[cajas[i].getAttribute('data-doc')];
    }
  }

  function aplicarWizard() {
    var w = wzEstado();
    if ($('modalidad')) $('modalidad').value = w.modalidad;
    if ($('paisBusqueda') && $('wzPais')) $('paisBusqueda').value = $('wzPais').value;
    estado.temas = {};
    estado.activas = {};
    var tema = $('wzTema') ? $('wzTema').value : 'todos';
    if (tema !== 'todos') {
      if (estado.vista === 'shadowing') estado.activas[tema] = true;
      else estado.temas[tema] = true;
    }
    var chips = document.querySelectorAll('.chipT[data-tema], .chipC[data-comp]');
    for (var i = 0; i < chips.length; i++) {
      var id = chips[i].getAttribute('data-tema') || chips[i].getAttribute('data-comp');
      var on = id === tema;
      chips[i].classList.toggle('activo', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if ($('q')) $('q').value = '';
    buscar();
  }

  // ------------------------------------------------- F15 · aviso por correo
  function pintarAlertas(lista) {
    var caja = $('listaAlertas');
    if (!caja) return;
    if (!lista || !lista.length) { caja.innerHTML = ''; return; }
    caja.innerHTML = '<div class="alertas-guardadas">' + lista.map(function (a) {
      var et = {
        curso: 'Cursos', shadowing: 'Job shadowing', todos: 'Cursos y job shadowing'
      }[a.modalidad] || a.modalidad;
      return '<div class="alerta-item"><span>' + esc(et) + ' · ' + esc(a.tema) + ' · ' + esc(a.pais) +
        ' · <span class="mono">' + esc(a.email) + '</span></span>' +
        '<button type="button" data-borrar-alerta="' + esc(a.id) + '">Quitar</button></div>';
    }).join('') + '</div>';
  }

  function cargarAlertas() {
    llamar('getAlertas', [], function (l) { pintarAlertas(l); }, function () {});
  }

  function guardarAlerta() {
    var email = ($('wzEmail') && $('wzEmail').value || '').trim();
    var w = wzEstado();
    if (!email || email.indexOf('@') < 1) {
      if ($('wzAlertaEstado')) $('wzAlertaEstado').textContent = 'Escribe un correo válido para recibir el aviso.';
      return;
    }
    var tema = $('wzTema') ? $('wzTema').value : 'todos';
    var pais = $('wzPais') ? $('wzPais').value : 'todos';
    if ($('wzAlertaEstado')) $('wzAlertaEstado').textContent = 'Guardando el aviso…';
    llamar('guardarAlertaBusqueda', [{ modalidad: w.modalidad, tema: tema, pais: pais, email: email }], function (a) {
      if ($('wzAlertaEstado')) {
        $('wzAlertaEstado').textContent = 'Aviso guardado para ' + a.email +
          '. Se enviará un correo solo cuando aparezcan coincidencias nuevas.';
      }
      cargarAlertas();
    }, function (e) {
      if ($('wzAlertaEstado')) $('wzAlertaEstado').textContent = 'No se pudo guardar: ' + (e && e.message ? e.message : 'error');
    });
  }

  // ---------------------------------------------- F11/F12 · comparar y exportar
  function datosFicha(id) {
    var f = fichaPorId(id);
    if (!f) return null;
    var est = estados()[id] || 'por_consultar';
    var exp = expedientes()[id] || {};
    var docs = [];
    for (var k in exp) {
      if (k.indexOf('doc_') === 0 && exp[k]) docs.push(k.slice(4));
    }
    return {
      id: id,
      nombre: f.nombre,
      detalle: f.detalle || '',
      pais: f.pais || '',
      ciudad: f.ciudad || '',
      tipo: f.tipo || '',
      oferta: f.oferta || null,
      edicion: f.edicion || null,
      sede: f.sede || null,
      coste: f.coste || null,
      correos: f.emails || [],
      telefono: f.telefono || '',
      web: f.web || '',
      estado: ETIQUETA_ESTADO[est] || est,
      fechas: exp.fechas || '',
      contacto: exp.contacto || '',
      notas: exp.notas || '',
      docs: docs
    };
  }

  function seleccionDatos(maximo) {
    var ids = corta();
    var out = [];
    for (var i = 0; i < ids.length && out.length < (maximo || 3); i++) {
      var d = datosFicha(ids[i]);
      if (d) out.push(d);
    }
    return out;
  }

  function textoCoste(d) {
    if (!d.coste) return 'Sin coste publicado';
    if (d.coste.texto) return d.coste.texto;
    if (d.coste.estado === 'mencion_sin_desglose') return 'Importe mencionado sin desglose';
    return 'Sin coste publicado';
  }

  var FILAS_COMPARAR = [
    ['Estado de tu consulta', function (d) { return d.estado; }],
    ['Tipo de oferta', function (d) { return d.oferta ? d.oferta.etiqueta + ' — ' + d.oferta.motivo : 'Sin datos'; }],
    ['Edición', function (d) { return d.edicion ? (d.edicion.detalle || d.edicion.estado) : 'Sin datos'; }],
    ['Sede y taller', function (d) { return d.sede ? (d.sede.texto || 'Sin sede registrada') : 'Sin datos'; }],
    ['Coste total', textoCoste],
    ['País y ciudad', function (d) { return d.pais + (d.ciudad ? ' · ' + d.ciudad : ''); }],
    ['Contacto', function (d) { return d.correos.length ? d.correos.join(' · ') : 'Sin correo publicado'; }],
    ['Fechas tentativas', function (d) { return d.fechas || 'Sin fechas'; }],
    ['Estado del contacto', function (d) { return d.contacto || 'Sin registrar'; }],
    ['Documentación preparada', function (d) { return d.docs.length ? d.docs.join(', ') : 'Ninguna marcada'; }],
    ['Respuesta escrita', function (d) { return (d.estado === 'Respondió' || d.estado === 'Confirmado') ? 'Sí, según tu registro' : 'No consta'; }],
    ['Notas', function (d) { return d.notas || '—'; }]
  ];

  function compararSeleccion() {
    var caja = $('tablaComparar');
    if (!caja) return;
    var ds = seleccionDatos(3);
    if (ds.length < 2) {
      caja.hidden = false;
      caja.innerHTML = '<p class="vacio">Añade al menos dos fichas a Mis seleccionados para compararlas.</p>';
      return;
    }
    var html = '<table><thead><tr><th>Atributo</th>';
    ds.forEach(function (d) {
      html += '<th>' + esc(d.nombre) + (d.detalle ? '<br><span class="mono">' + esc(d.detalle) + '</span>' : '') + '</th>';
    });
    html += '</tr></thead><tbody>';
    FILAS_COMPARAR.forEach(function (fila) {
      html += '<tr><th>' + esc(fila[0]) + '</th>';
      ds.forEach(function (d) { html += '<td>' + esc(String(fila[1](d))) + '</td>'; });
      html += '</tr>';
    });
    html += '</tbody></table>';
    var total = corta().length;
    if (total > 3) {
      html += '<p class="nota-priv">Comparando las tres primeras de ' + total + ' seleccionadas. Quita alguna para ver otras.</p>';
    }
    caja.hidden = false;
    caja.innerHTML = html;
  }

  function documentoImpresion() {
    var ds = seleccionDatos(30);
    if (!ds.length) return '';
    var hoy = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });
    var html = '<h1>Mis seleccionados · Buscador Erasmus+ FP</h1>' +
      '<p class="meta-imp">' + ds.length + ' fichas · generado el ' + esc(hoy) +
      '. Los estados y las notas son tu propio registro; una ficha no es una plaza concedida.</p>';
    ds.forEach(function (d) {
      html += '<div class="ficha-imp"><h2>' + esc(d.nombre) + (d.detalle ? ' · ' + esc(d.detalle) : '') + '</h2><dl>';
      FILAS_COMPARAR.forEach(function (fila) {
        var v = String(fila[1](d));
        if (!v || v === '—') return;
        html += '<dt>' + esc(fila[0]) + '</dt><dd>' + esc(v) + '</dd>';
      });
      if (d.web) html += '<dt>Web</dt><dd>' + esc(d.web) + '</dd>';
      html += '</dl></div>';
    });
    return html;
  }

  function exportarPDF() {
    var zona = $('zonaImpresion');
    if (!zona) return;
    var doc = documentoImpresion();
    if (!doc) { $('estadoCorta').textContent = 'Añade fichas antes de exportar.'; return; }
    zona.innerHTML = doc;
    zona.hidden = false;
    setTimeout(function () { window.print(); zona.hidden = true; }, 120);
  }

  function exportarWord() {
    var doc = documentoImpresion();
    if (!doc) { $('estadoCorta').textContent = 'Añade fichas antes de exportar.'; return; }
    var cabecera = '<html xmlns:o="urn:schemas-microsoft-com:office:office" ' +
      'xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><title>Mis seleccionados</title>' +
      '<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt}' +
      'h1{font-size:16pt} h2{font-size:12pt;margin:14pt 0 6pt}' +
      'dl{display:block} dt{font-weight:bold;margin-top:4pt} dd{margin:0 0 2pt 14pt}' +
      '.ficha-imp{border-bottom:1px solid #ccc;padding-bottom:8pt;margin-bottom:10pt}</style></head><body>';
    var blob = new Blob(['\ufeff', cabecera + doc + '</body></html>'], { type: 'application/msword' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'seleccion-erasmus-' + new Date().toISOString().slice(0, 10) + '.doc';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    $('estadoCorta').textContent = 'Documento de Word generado con ' + corta().length + ' fichas.';
  }

  function modulo(et, valor) {
    return '<div class="cmp-mod"><dt>' + esc(et) + '</dt><dd>' + valor + '</dd></div>';
  }

  function enlacesFicha(f) {
    var l = (f.enlaces || []).map(function (e) {
      var est = e.estado || 'sin_comprobar';
      var txt = { ok: 'enlace vivo', blocked: 'bloquea bots', broken: 'enlace roto', dudoso: 'responde sin señal', sin_comprobar: 'sin comprobar' }[est] || est;
      var cl = { ok: 'disp-ok', blocked: 'disp-por', broken: 'disp-sin', dudoso: 'disp-por', sin_comprobar: 'disp-sin' }[est] || 'disp-sin';
      var fecha = e.fecha ? ' · ' + String(e.fecha).slice(0, 10) : '';
      return enlace(e.url, e.etiqueta) + ' <span class="disp ' + cl + '">' + esc(txt) + esc(fecha) + '</span>';
    });
    var directo = (f.enlaces || []).some(function (e) {
      return e.tipo === 'programa' || e.tipo === 'edicion' || e.tipo === 'inscripcion' || e.tipo === 'taller' || e.tipo === 'departamento' || e.tipo === 'movilidad';
    });
    if (!directo) l.push('<span class="mono">Sin enlace directo a programa, edición o taller acreditado</span>');
    return l.length ? l.join('<br>') : '<span class="mono">Sin enlaces verificados</span>';
  }

  function cambiarEstado(id, e) {
    var est = estados();
    est[id] = e;
    guardar(CLAVE_ESTADOS, est);
    pintarCorta();
    $('estadoCorta').textContent = 'Estado guardado en este navegador.';
  }

  // ------------------------------------------------------------- borradores
  function textoFicha(id) {
    var f = fichaPorId(id);
    if (!f) return '';
    var correos = (f.emails || []).join('; ') || '[correo por localizar]';
    var lineas = [];
    lineas.push('Asunto: Consulta de movilidad Erasmus+ KA122 VET · ' + f.nombre + (f.detalle ? ' (' + f.detalle + ')' : ''));
    lineas.push('');
    lineas.push('Estimado equipo de ' + f.nombre + ',');
    lineas.push('');
    lineas.push('Soy profesor de Formación Profesional en el IES Virgen del Pilar (Zaragoza), en los ciclos de Fabricación Mecánica, Diseño en Fabricación Mecánica, Instalación y Mantenimiento y Energía y Agua. Estamos preparando una movilidad KA122 VET y queremos consultar la posibilidad de observación profesional (job shadowing) en su centro.');
    lineas.push('');
    lineas.push('DATOS QUE FIGURAN EN NUESTRA FICHA (proceden de la fuente indicada; no son una plaza confirmada):');
    lineas.push('· Entidad: ' + f.nombre + (f.detalle ? ' · ' + f.detalle : ''));
    lineas.push('· País y sede: ' + (f.pais || 'sin dato') + (f.sede && f.sede.texto ? ' · ' + f.sede.texto : ' · sede sin comprobar'));
    lineas.push('· Tipo de oferta según la fuente: ' + (ETIQUETA_OFERTA[f.oferta.categoria] || 'categoría desconocida') + ' (' + f.oferta.motivo + ')');
    lineas.push('· Edición: ' + (ETIQUETA_EDICION[f.edicion.estado] || 'sin fechas verificadas'));
    lineas.push('· Contacto registrado: ' + correos);
    lineas.push('');
    lineas.push('LO QUE NECESITAMOS CONFIRMAR POR ESCRITO (pendiente):');
    lineas.push('1. Si pueden acoger a un docente en job shadowing en el curso 2026-2027 y en qué fechas.');
    lineas.push('2. Qué taller, departamento o empresa concreta se podría observar, y quién sería el mentor principal.');
    lineas.push('3. Actividades reales que se desarrollan en esas fechas (no las del catálogo general).');
    lineas.push('4. Costes desglosados: matrícula o gestión, alojamiento, viaje y transporte local; qué incluye cada partida.');
    lineas.push('5. Idioma de la actividad y nivel exigido.');
    lineas.push('6. Documento de confirmación (carta de acogida o equivalente) y condiciones de cancelación.');
    lineas.push('');
    lineas.push('Si lo prefieren, podemos concertar una videollamada breve para concretarlo.');
    lineas.push('');
    lineas.push('Gracias por su tiempo.');
    lineas.push('Un saludo,');
    lineas.push('[Nombre y apellidos] · IES Virgen del Pilar · [teléfono] · [correo]');
    return lineas.join('\n');
  }

  function textoAnexo() {
    var l = corta();
    var est = estados();
    if (!l.length) return 'No hay fichas en la lista corta.';
    var conf = [], pend = [];
    l.forEach(function (id) {
      var f = fichaPorId(id);
      if (!f) return;
      var e = est[id] || 'por_consultar';
      var cab = f.nombre + (f.detalle ? ' · ' + f.detalle : '') + ' (' + f.pais + ')';
      var bloque = [];
      bloque.push('· ' + cab);
      bloque.push('  Estado de nuestra consulta: ' + ETIQUETA_ESTADO[e]);
      if (e === 'confirmado' || e === 'respondio') {
        bloque.push('  Respuesta escrita: sí consta en nuestro registro (estado «' + ETIQUETA_ESTADO[e] + '»).');
      } else {
        bloque.push('  Respuesta escrita: no consta todavía.');
      }
      bloque.push('  Fuente de la ficha: ' + (f.fuente || 'sin fuente') + (f.fecha ? ' · comprobada el ' + f.fecha : ' · fecha sin comprobar'));
      var destino = (e === 'confirmado') ? conf : pend;
      destino.push(bloque.join('\n'));
    });
    var out = [];
    out.push('ANEXO II · BORRADOR PARA REVISAR (no enviar sin comprobar)');
    out.push('Movilidad KA122 VET · IES Virgen del Pilar · curso 2026-2027');
    out.push('');
    out.push('1. CONFIRMADO (con respuesta escrita o documento)');
    out.push(conf.length ? conf.join('\n') : '· Nada confirmado todavía. Ninguna ficha se da por confirmada por el hecho de figurar en la web.');
    out.push('');
    out.push('2. PENDIENTE (por confirmar)');
    out.push(pend.length ? pend.join('\n') : '· Sin pendientes en la lista corta.');
    out.push('');
    out.push('3. ENCAJE TÉCNICO');
    l.forEach(function (id) {
      var f = fichaPorId(id);
      if (!f) return;
      var esp = (f.especialidades || []).map(function (x) { return x.etiqueta; }).join(', ') || 'sin especialidad acreditada en la fuente';
      out.push('· ' + f.nombre + ': ' + esp + '. ' + f.encajeFP.etiqueta + ' — ' + f.encajeFP.motivo);
    });
    out.push('');
    out.push('4. TRANSFERENCIA AL AULA');
    l.forEach(function (id) {
      var f = fichaPorId(id);
      if (!f) return;
      var obs = (f.especialidades || []).map(function (x) {
        var c = (estado.competencias || []).filter(function (y) { return y.id === x.competencia; })[0];
        return c ? c.transferencia : '';
      }).filter(Boolean);
      out.push('· ' + f.nombre + ': ' + (obs.length ? obs[0] : 'Definir una actividad concreta de aplicación al volver.'));
    });
    out.push('');
    out.push('Nota: este borrador separa lo confirmado de lo pendiente y no eleva anuncios ni fichas a plazas.');
    return out.join('\n');
  }

  function copiar(texto, destinoId, mensaje) {
    function listo() {
      if (destinoId && $(destinoId)) {
        $(destinoId).value = texto;
        $(destinoId).style.display = 'block';
      }
      if (mensaje) $('estadoCorta').textContent = mensaje;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(listo, function () { listo(); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      listo();
    }
  }

  // ------------------------------------------------------------- fichas
  function cargarFichas(offset) {
    var f = {
      pais: $('pFicha').value || 'todos',
      tipo: $('tFicha').value || 'todos',
      origen: $('oFicha').value || 'todos',
      q: $('qFicha').value || '',
      offset: offset || 0,
      limite: 24,
      incluirRepetidas: !!($('fConDirectorio') && $('fConDirectorio').checked),
      ofrece: ($('sFicha') && $('sFicha').value) || 'todos',
      temporada: ($('fTemporada') && $('fTemporada').value) || 'todos'
    };
    llamar('getFichas', [f], function (r) {
      estado.fichasOffset = r.offset;
      estado.fichasTotal = r.total;
      if ($('nTabTodas')) $('nTabTodas').textContent = r.total;
      if (r.offset === 0) estado.fichas = r.fichas.slice();
      else estado.fichas = estado.fichas.concat(r.fichas);
      pintarFichas(r);
      if ($('nTabTodas')) $('nTabTodas').textContent = r.total;
    }, function () {
      $('estadoFicha').textContent = 'No se pudieron cargar las fichas.';
    });
  }

  function pintarFichas(r) {
    $('nFichaFiltro').textContent = r.total;
    var caja = $('listaFichas');
    var html = estado.fichas.map(tarjetaFicha).join('');
    var restantes = r.total - estado.fichas.length;
    if (restantes > 0) {
      html += '<button class="mas" id="btnMasFichas">Ver más fichas (' + restantes + ' restantes)</button>';
    }
    caja.innerHTML = html || '<div class="vacio">Sin fichas con ese filtro.</div>';
    var b = $('btnMasFichas');
    if (b) b.addEventListener('click', function () { cargarFichas(estado.fichas.length); });
  }

  // ------------------------------------------- F14 · alojamiento y movilidad
  function alojamientoHtml(f) {
    var lugar = [f.ciudad, f.pais].filter(function (x) { return x; }).join(', ');
    if (!lugar) return '';
    var q = encodeURIComponent;
    var guias = [
      ['Residencias y colegios mayores', 'https://www.google.com/maps/search/?api=1&query=' + q('residencias de estudiantes ' + lugar)],
      ['Pisos y habitaciones compartidas', 'https://www.google.com/search?q=' + q('habitaciones para estudiantes ' + lugar + ' Erasmus')],
      ['Transporte público y abonos', 'https://www.google.com/maps/search/?api=1&query=' + q('transporte publico ' + lugar)],
      ['Cómo llegar desde el aeropuerto', 'https://www.google.com/search?q=' + q('aeropuerto a ' + lugar + ' transporte')]
    ];
    return '<div class="aloja">' +
      '<p class="aloja-t"><b>Alojamiento y movilidad local</b> <span class="mono">enlaces de búsqueda, no plazas ni precios verificados</span></p>' +
      '<div class="aloja-l">' + guias.map(function (g) {
        return '<a href="' + g[1] + '" target="_blank" rel="noopener">' + esc(g[0]) + ' ↗</a>';
      }).join('') + '</div></div>';
  }

  function tarjetaFicha(f) {
    var evi = [];
    (f.especialidades || []).forEach(function (e) {
      evi.push('<li><span class="et">Especialidad · ' + esc(e.etiqueta) + '</span><br>«' + esc(e.fragmento) + '» <span class="mono">(' + esc(e.campo) + ')</span></li>');
    });
    evi.push('<li><span class="et">Sede o taller</span><br>' + esc(f.sede.detalle) + ' <span class="mono">' + esc(f.sede.estado) + '</span></li>');
    evi.push('<li><span class="et">Experiencia previa</span><br>' + esc(f.experiencia.detalle) + ' <span class="mono">' + esc(f.experiencia.estado) + '</span></li>');
    evi.push('<li><span class="et">Disponibilidad</span><br>' + esc(f.disponibilidad.detalle) + ' <span class="mono">' + esc(f.disponibilidad.estado) + '</span></li>');
    if (f.oferta.evidencia) {
      evi.push('<li><span class="et">Oferta · ' + esc(ETIQUETA_OFERTA[f.oferta.categoria]) + '</span><br>«' + esc(f.oferta.evidencia.fragmento) + '» <span class="mono">(' + esc(f.oferta.evidencia.campo) + ')</span></li>');
    }
    var coste = f.coste || {};
    var costeHtml = '<div class="coste-caja">' +
      '<span>Matrícula o gestión</span><span class="imp">' + (coste.modulos && coste.modulos.matricula != null ? esc(coste.modulos.matricula) + ' €' : 'sin dato') + '</span>' +
      '<span>Alojamiento</span><span class="imp">' + (coste.modulos && coste.modulos.alojamiento != null ? esc(coste.modulos.alojamiento) + ' €' : 'sin dato') + '</span>' +
      '<span>Viaje</span><span class="imp">' + (coste.modulos && coste.modulos.viaje != null ? esc(coste.modulos.viaje) + ' €' : 'sin dato') + '</span>' +
      '<span>Transporte local</span><span class="imp">' + (coste.modulos && coste.modulos.transporte_local != null ? esc(coste.modulos.transporte_local) + ' €' : 'sin dato') + '</span>' +
      '<span><b>Subtotal conocido</b></span><span class="imp"><b>' + (coste.subtotal != null ? esc(coste.subtotal) + ' €' : 'incompleto') + '</b></span>' +
      '<span>Ayuda Erasmus+ (aparte)</span><span class="imp">' + esc(f.ayuda || 'según convocatoria') + '</span>' +
      '</div>';
    var correos = (f.emails || []).map(function (m) {
      return '<a href="mailto:' + encodeURIComponent(m) + '">' + esc(m) + '</a>';
    }).join(' · ') || 'Sin correo publicado';
    return '<article class="ficha-evi" data-tipo="' + esc(f.tipo) + '" id="ficha-' + esc(f.id) + '">' +
      '<h3>' + esc(f.nombre) + (f.detalle ? ' · ' + esc(f.detalle) : '') + '</h3>' +
      '<div class="fila">' + badgeTipo(f.tipo) + ' ' +
      '<span class="badge b-servicio">' + esc(f.ofrece ? etiquetaServicio(f.ofrece) : 'servicio sin datos') + '</span> ' +
      badgeOferta(f.oferta) + ' ' + badgeEdicion(f.edicion) +
        ' ' + badge(esc(f.pais) + (f.ciudad ? ' · ' + esc(f.ciudad) : ''), 'b-neutro') + '</div>' +
      '<ul class="evi">' + evi.join('') + '</ul>' +
      '<div class="enlaces-ficha">' + (f.enlaces || []).map(function (e) {
        return enlace(e.url, e.etiqueta) + ' ' +
          '<span class="mono">' + esc(e.estado) + (e.fecha ? ' · ' + esc(e.fecha) : ' · sin comprobar') + '</span><br><span class="usar">' + esc(e.nota) + '</span>';
      }).join('') +
      ((f.enlaces || []).some(function (e) {
        return e.tipo === 'programa' || e.tipo === 'edicion' || e.tipo === 'inscripcion' || e.tipo === 'taller' || e.tipo === 'departamento' || e.tipo === 'movilidad';
      }) ? '' : '<span class="mono">Sin enlace directo a programa, edición o taller acreditado: solo portada o anuncio</span>') +
      '</div>' +
      costeHtml +
      alojamientoHtml(f) +
      '<div class="enlaces-ficha"><span class="mono">Contacto</span> ' + correos + '</div>' +
      '<div class="acciones">' +
        '<button type="button" data-corta="' + esc(f.id) + '">' + (corta().indexOf(f.id) !== -1 ? 'Quitar de Mis seleccionados' : 'Añadir a Mis seleccionados') + '</button>' +
        '<button type="button" data-consulta="' + esc(f.id) + '">Copiar borrador de consulta</button>' +
      '</div></article>';
  }

  // ------------------------------------------------------------- cobertura
  function pintarCobertura(cob) {
    var caja = $('cobertura');
    if (!caja || !cob) return;
    var filas = [
      ['Correo de contacto', cob.conEmail, cob.pct.email],
      ['Web o dominio', cob.conWeb, cob.pct.web],
      ['Especialidad acreditada', cob.conEspecialidad, cob.pct.especialidad],
      ['Oferta clasificada', cob.conOfertaClasificada, cob.pct.oferta],
      ['Edición con fecha', cob.conEdicionFechada, cob.pct.edicion],
      ['Coste con algún dato', cob.conCoste, cob.pct.coste],
      ['Idioma comprobado', cob.conIdioma, cob.pct.idioma],
      ['Enlace directo a programa o taller', cob.conEnlaceDirecto, cob.pct.enlaceDirecto],
      ['Sede o taller identificado', cob.conSede, cob.pct.sede],
      ['Experiencia previa documentada', cob.conExperiencia, cob.pct.experiencia]
    ];
    var paises = Object.keys(cob.porPais).sort().map(function (p) {
      return esc(p) + ' (' + cob.porPais[p] + ')';
    }).join(' · ');
    caja.innerHTML =
      '<table class="tabla-cob"><thead><tr><th>Campo</th><th>Con dato</th><th style="width:40%">Cobertura</th></tr></thead><tbody>' +
      filas.map(function (f) {
        return '<tr><td>' + esc(f[0]) + '</td><td>' + f[1] + ' de ' + cob.total + '</td><td><span class="barra"><i style="width:' + f[2] + '%"></i></span> ' + f[2] + '%</td></tr>';
      }).join('') +
      '</tbody></table>' +
      '<p class="estado">Total: <b>' + cob.total + '</b> fichas en <b>' + Object.keys(cob.porPais).length + '</b> países o ámbitos. ' + paises + '.</p>' +
      '<p class="estado">Pendientes declarados: edición ' + cob.pendientes.edicion + ', coste ' + cob.pendientes.coste + ', idioma ' + cob.pendientes.idioma + ', enlace directo ' + cob.pendientes.enlaceDirecto + ', experiencia ' + cob.pendientes.experiencia + '. No se ha hecho verificación exhaustiva de todos los campos.</p>';
  }

  // ------------------------------------------------------------- avisos
  function revisarGuardados() {
    if (!$('avisos')) return;
    var l = corta();
    var caja = $('avisos');
    if (!caja) return;
    if (!l.length) {
      caja.innerHTML = '<div class="aviso-item ok"><b>Sin fichas guardadas</b>Añade fichas a la lista corta para poder comparar sus cambios.</div>';
      return;
    }
    caja.innerHTML = '<div class="aviso-item"><b>Comprobando…</b>Comparando con los datos locales del proyecto.</div>';
    llamar('estadoVigilado', [l], function (actual) {
      var previas = leer(CLAVE_HUELLAS, {}) || {};
      var avisos = [];
      var fallos = 0;
      l.forEach(function (id) {
        var a = actual[id];
        if (!a) { fallos++; return; }
        var p = previas[id];
        if (!p) {
          avisos.push({ tipo: 'ok', t: a.titulo, m: 'Primera referencia guardada: se comparará a partir de ahora.' });
          return;
        }
        if (p.sede !== a.sede) {
          avisos.push({ tipo: 'warn', t: a.titulo, m: 'Sede distinta: antes «' + (p.sede || 'sin dato') + '», ahora «' + (a.sede || 'sin dato') + '».' });
        }
        if (p.edicion !== a.edicion && (a.edicion === 'caducada' || a.edicion === 'anunciada')) {
          avisos.push({ tipo: a.edicion === 'caducada' ? 'mal' : 'warn', t: a.titulo, m: 'Edición: ' + (ETIQUETA_EDICION[a.edicion] || a.edicion) + '.' });
        }
        if (p.oferta !== a.oferta && (a.oferta === 'reciproco' || a.oferta === 'acogida')) {
          avisos.push({ tipo: 'warn', t: a.titulo, m: 'Tipo de oferta: ahora «' + (ETIQUETA_OFERTA[a.oferta] || a.oferta) + '».' });
        }
        var nuevos = (a.programa || []).filter(function (u) { return (p.programa || []).indexOf(u) === -1; });
        if (nuevos.length) {
          avisos.push({ tipo: 'warn', t: a.titulo, m: 'Programa publicado: ' + nuevos.length + ' enlace(s) nuevo(s).' });
        }
      });
      guardar(CLAVE_HUELLAS, actual);
      var html = avisos.map(function (a) {
        return '<div class="aviso-item ' + a.tipo + '"><b>' + esc(a.t) + '</b>' + esc(a.m) + '</div>';
      }).join('');
      if (fallos) {
        html += '<div class="aviso-item mal"><b>' + fallos + ' ficha(s) sin datos</b>No se pudo comparar: no se genera ningún aviso para ellas.</div>';
      }
      if (!avisos.length && !fallos) {
        html = '<div class="aviso-item ok"><b>Sin cambios</b>Los datos locales coinciden con lo guardado.</div>';
      }
      html += '<p class="estado">Comparación hecha ahora, al pulsar el botón. No hay monitorización en segundo plano.</p>';
      caja.innerHTML = html;
    }, function () {
      caja.innerHTML = '<div class="aviso-item mal"><b>No se pudo comparar</b>La consulta falló; no se genera ningún aviso para evitar falsos cambios.</div>';
    });
  }

  // ------------------------------------------------------------- directorio, fuentes, hoja, portales
  function pintarPaises(paises) {
    var cont = $('filtrosPais');
    if (!cont) return;
    var html = '<span class="mono">País</span><button class="chipP activo" data-pais="todos">Todos</button>';
    (paises || []).forEach(function (p) {
      html += '<button class="chipP" data-pais="' + esc(p) + '">' + esc(p) + '</button>';
    });
    cont.innerHTML = html;
    cont.querySelectorAll('.chipP').forEach(function (b) {
      b.addEventListener('click', function () {
        cont.querySelectorAll('.chipP').forEach(function (x) { x.classList.remove('activo'); });
        b.classList.add('activo');
        estado.pais = b.getAttribute('data-pais');
        pintarEntidades();
      });
    });
  }

  function pintarEntidades() {
    var lista = estado.entidades.filter(function (e) {
      if (estado.tipoEntidad !== 'todos' && e.tipo !== estado.tipoEntidad) return false;
      if (estado.pais !== 'todos' && e.pais !== estado.pais) return false;
      return true;
    });
    var caja = $('entidades');
    if (!caja) return;
    if (!lista.length) {
      caja.innerHTML = '<div class="vacio" style="grid-column:1/-1">No hay entidades con ese filtro.</div>';
      return;
    }
    caja.innerHTML = lista.map(function (e) {
      var correos = (e.emails || []).filter(function (m) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m);
      }).map(function (m) {
        return '<a href="mailto:' + encodeURIComponent(m) + '">' + esc(m) + '</a>';
      }).join('<br>') || '<span style="color:var(--placeholder)">No publica correo</span>';
      var filas = '<dt>Tipo</dt><dd>' + badgeTipo(e.tipo) + '</dd>';
      if (e.oid) filas += '<dt>OID</dt><dd>' + esc(e.oid) + '</dd>';
      if (e.telefono) filas += '<dt>Teléfono</dt><dd>' + esc(e.telefono) + '</dd>';
      if (e.perfiles) filas += '<dt>Perfil</dt><dd>' + esc(e.perfiles) + '</dd>';
      filas += '<dt>Contacto</dt><dd>' + correos + '</dd>';
      if (e.web) filas += '<dt>Web</dt><dd>' + enlace(e.web, String(e.web).replace(/^https?:\/\//, '')) + '</dd>';
      return '<article class="ficha" data-tipo="' + esc(e.tipo) + '">' +
        '<div class="lugar">' + esc(e.pais) + (e.ciudad ? ' · ' + esc(e.ciudad) : '') + '</div>' +
        '<h3>' + esc(e.nombre) + '</h3><dl>' + filas + '</dl>' +
        (e.nota ? '<p class="nota">' + esc(e.nota) + '</p>' : '') + '</article>';
    }).join('');
  }

  function pintarPaisesFuente() {
    var sel = $('pFuente');
    if (!sel) return;
    var vistos = {};
    (estado.fuentes || []).forEach(function (f) { if (f.pais) vistos[f.pais] = true; });
    var paises = conPaises2027(Object.keys(vistos));
    sel.innerHTML = '<option value="todos">País: todos</option>' +
      paises.map(function (p) { return '<option value="' + esc(p) + '">' + esc(p) + '</option>'; }).join('');
  }

  function etiquetaServicio(of) {
    return {
      'cursos': 'solo cursos',
      'shadowing': 'solo job shadowing',
      'alumnado': 'solo alumnado',
      'cursos+shadowing': 'cursos y job shadowing',
      'cursos+alumnado': 'cursos y alumnado'
    }[of] || of;
  }

  function pintarFuentes() {
    var caja = $('listaFuentes');
    if (!caja) return;
    var q = normaliza(($('qFuente') && $('qFuente').value) || '');
    var serv = ($('sFuente') && $('sFuente').value) || 'todos';
    var pais = ($('pFuente') && $('pFuente').value) || 'todos';
    var tipo = ($('tFuente') && $('tFuente').value) || 'todos';
    var lista = (estado.fuentes || []).filter(function (f) {
      if (pais !== 'todos' && f.pais !== pais) return false;
      if (tipo !== 'todos' && f.tipo !== tipo) return false;
      if (serv === 'sin_datos') { if (f.ofrece) return false; }
      else if (serv !== 'todos' && String(f.ofrece || '').indexOf(serv) === -1) return false;
      if (!q) return true;
      return normaliza(f.nombre + ' ' + f.pais).indexOf(q) !== -1;
    });
    // orden alfabético por país y, dentro de cada país, por nombre
    lista = lista.slice().sort(function (a, b) {
      var pa = normaliza(a.pais || ''), pb = normaliza(b.pais || '');
      if (pa !== pb) return pa.localeCompare(pb, 'es');
      return normaliza(a.nombre || '').localeCompare(normaliza(b.nombre || ''), 'es');
    });
    if ($('nFuenteFiltro')) $('nFuenteFiltro').textContent = lista.length;
    caja.innerHTML = lista.length ? lista.map(function (f) {
      return '<span class="resultado">' +
        '<span class="titulo">' + esc(f.nombre) + '</span>' +
        '<span class="meta">' + badgeTipo(f.tipo) + ' ' + esc(f.pais) +
          (f.ofrece && f.ofrece !== 'cursos' ? ' · <span class="servicio">' + esc(etiquetaServicio(f.ofrece)) + '</span>' : '') + '</span>' +
        '<span class="abrir">' + enlace(f.web, 'Abrir su web') + '</span></span>';
    }).join('') : '<div class="vacio">Ninguna organizadora coincide con ese filtro.</div>';
  }

  function pintarHoja() {
    var caja = $('listaHoja');
    if (!caja) return;
    var q = normaliza(($('qHoja') && $('qHoja').value) || '');
    var pais = ($('pHoja') && $('pHoja').value) || 'todos';
    var lista = (estado.hoja || []).filter(function (c) {
      if (pais !== 'todos' && c.p !== pais) return false;
      if (!q) return true;
      return normaliza(c.t + ' ' + c.o + ' ' + c.c + ' ' + (c.d||'') + ' ' + (c.pr||'')).indexOf(q) !== -1;
    });
    if ($('nHojaFiltro')) $('nHojaFiltro').textContent = lista.length;
    var vis = lista.slice(0, estado.limHoja);
    caja.innerHTML = vis.map(function (c) {
      var dentro = '<span class="resultado">';
      return dentro +
        '<span class="titulo">' + (c.u ? enlace(c.u, c.t) : esc(c.t)) + '</span>' +
        '<span class="meta"><span class="badge b-hoja">Curso</span> ' +
          esc(c.o) + ' · ' + esc(c.p) + (c.c && normaliza(c.c).trim() !== normaliza(c.p).trim() ? ' · ' + esc(c.c) : '') +
          (c.d ? ' · ' + esc(c.d) : '') +
          (c.pr ? ' · <b class="precio">' + esc(c.pr) + '</b>' : '') + '</span></span>';
    }).join('') + (lista.length > vis.length ? '<button class="mas" data-mas="hoja">Ver ' + (lista.length - vis.length) + ' cursos más</button>' : '');
  }

  function pintarPaisesHoja() {
    var sel = $('pHoja');
    if (!sel) return;
    var vistos = {};
    (estado.hoja || []).forEach(function (c) { if (c.p) vistos[c.p] = true; });
    sel.innerHTML = '<option value="todos">País: todos</option>' +
      conPaises2027(Object.keys(vistos)).map(function (p) { return '<option value="' + esc(p) + '">' + esc(p) + '</option>'; }).join('');
  }

  function pintarPortales() {
    var caja = $('listaPort');
    if (!caja) return;
    var GRUPO = {
      organizaciones: 'Buscar entidad de acogida', proyectos: 'Buscar proyectos', cursos: 'Catálogos de cursos',
      shadowing: 'Job shadowing', alumnado: 'Prácticas de alumnado', normativa: 'Normativa y guías',
      academias: 'Academias de profesores'
    };
    var q = normaliza(($('qPort') && $('qPort').value) || '');
    var g = ($('gPort') && $('gPort').value) || 'todos';
    var permitidos = GRUPOS_VISTA[estado.vista] || null;
    var lista = (estado.portales || []).filter(function (p) {
      if (permitidos && permitidos.indexOf(p.g) === -1) return false;
      if (g !== 'todos' && p.g !== g) return false;
      if (!q) return true;
      return normaliza(p.n + ' ' + p.d + ' ' + (GRUPO[p.g] || '')).indexOf(q) !== -1;
    });
    var grupos = {};
    lista.forEach(function (p) { (grupos[p.g] = grupos[p.g] || []).push(p); });
    var orden = ['organizaciones', 'shadowing', 'cursos', 'proyectos', 'alumnado', 'normativa', 'academias'];
    var html = '';
    orden.forEach(function (k) {
      if (!grupos[k]) return;
      html += '<h3 class="subg">' + esc(GRUPO[k] || k) + '</h3>';
      html += grupos[k].map(function (p) {
        return '<span class="resultado">' +
          '<span class="titulo">' + enlace(p.u, p.n) + '</span>' +
          '<span class="meta"><span class="badge b-ficha">Portal</span>' + (p.oid ? ' <span class="badge b-universidad">OID</span>' : '') + '</span>' +
          '<span class="usar">' + esc(p.d) + '</span></span>';
      }).join('');
    });
    caja.innerHTML = html || '<div class="vacio">Sin resultados con ese filtro.</div>';
  }

  function pintarGruposPort() {
    var sel = $('gPort');
    if (!sel) return;
    var GRUPO = { organizaciones: 'Entidad de acogida', proyectos: 'Proyectos', cursos: 'Cursos',
                  shadowing: 'Job shadowing', alumnado: 'Alumnado', normativa: 'Normativa', academias: 'Academias' };
    var vistos = {};
    var permitidos = GRUPOS_VISTA[estado.vista] || null;
    (estado.portales || []).forEach(function (p) {
      if (permitidos && permitidos.indexOf(p.g) === -1) return;
      vistos[p.g] = true;
    });
    sel.innerHTML = '<option value="todos">Grupo: todos</option>' +
      Object.keys(vistos).map(function (k) { return '<option value="' + esc(k) + '">' + esc(GRUPO[k] || k) + '</option>'; }).join('');
  }

  function pintarPaisesFicha(paises) {
    var sel = $('pFicha');
    if (!sel) return;
    sel.innerHTML = '<option value="todos">País: todos</option>' + (paises || []).map(function (p) {
      return '<option value="' + esc(p) + '">' + esc(p) + '</option>';
    }).join('');
  }


  // ------------------------------------------------ Rastreador · cola de revisión
  var CLAVE_COLA = 'erasmus-cola-v1';

  var CLAVE_DESC = 'erasmus-descartados';

  /** Firma estable de un pendiente: título normalizado + fuente. */
  function clavePendiente(p) {
    return normaliza((p.titulo || '') + '|' + (p.fuente || ''));
  }

  function descartados() {
    var locales = leer(CLAVE_DESC, []) || [];
    var repo = (window.DESCARTADOS && window.DESCARTADOS.lista) || [];
    var vetados = {};
    (leer('erasmus-recuperados', []) || []).forEach(function (k) { vetados[k] = true; });
    var vistos = {}, lista = [];
    repo.concat(locales).forEach(function (d) {
      var k = clavePendiente(d);
      if (vistos[k] || vetados[k]) return;
      vistos[k] = true;
      lista.push(d);
    });
    return lista;
  }

  function clavesDescartadas() {
    var set = {};
    descartados().forEach(function (d) { set[clavePendiente(d)] = true; });
    return set;
  }

  function cola() {
    var c = leer(CLAVE_COLA, null);
    if (!c || !c.pendientes) {
      c = { pendientes: (window.REVISAR && window.REVISAR.pendientes) || [] };
    }
    // Un descarte es definitivo: se aplica también a lo que trae el rastreador.
    var no = clavesDescartadas();
    (leer('erasmus-recuperados', []) || []).forEach(function (k) { delete no[k]; });
    var antes = c.pendientes.length;
    c.pendientes = c.pendientes.filter(function (p) { return !no[clavePendiente(p)]; });
    if (c.pendientes.length !== antes) guardar(CLAVE_COLA, c);
    return c;
  }

  function guardarCola(c) { guardar(CLAVE_COLA, c); }

  function revisaFiltrada(c) {
    c = c || cola();
    var q = normaliza(($('qRevisa') && $('qRevisa').value) || '');
    var f = ($('fRevisaFuente') && $('fRevisaFuente').value) || 'todas';
    return c.pendientes.filter(function (p) {
      if (f !== 'todas' && p.fuente !== f) return false;
      if (!q) return true;
      return normaliza(p.titulo + ' ' + p.fuente).indexOf(q) !== -1;
    });
  }

  function pintarRevisa() {
    if ($('nTabPend')) $('nTabPend').textContent = cola().pendientes.length;
    var caja = $('listaRevisa');
    if (!caja) return;
    var c = cola();
    if ($('nPendientes')) $('nPendientes').textContent = c.pendientes.length;
    if ($('revisaFecha')) {
      var f = (window.REVISAR && window.REVISAR.fecha) || '';
      $('revisaFecha').textContent = f ? new Date(f + 'T00:00:00').toLocaleDateString('es-ES') : '—';
    }
    var sel = $('fRevisaFuente');
    if (sel && !sel.options.length) {
      var fuentes = {};
      c.pendientes.forEach(function (p) { fuentes[p.fuente] = true; });
      sel.innerHTML = '<option value="todas">Fuente: todas</option>' +
        Object.keys(fuentes).sort().map(function (f) {
          return '<option value="' + esc(f) + '">' + esc(f) + '</option>';
        }).join('');
    }
    var lista = revisaFiltrada(c);
    if (!lista.length) {
      caja.innerHTML = '<div class="vacio">' + (c.pendientes.length
        ? 'Ningún pendiente con ese filtro.'
        : 'No hay novedades pendientes. El rastreador las irá añadiendo cada día.') + '</div>';
      return;
    }
    caja.innerHTML = lista.map(function (p, i) {
      var idx = c.pendientes.indexOf(p);
      return '<article class="rev" data-idx="' + idx + '">' +
        '<div class="rev-cab"><span class="titulo">' + esc(p.titulo) + '</span></div>' +
        '<div class="rev-meta"><span class="badge b-servicio">' + esc(p.fuente) + '</span>' +
          (p.pais ? ' <span class="mono">' + esc(p.pais) + '</span>' : '') +
          ' <span class="mono">detectado ' + esc(p.detectado || '') + '</span></div>' +
        '<div class="rev-acc">' +
          '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">Ver en su web ↗</a>' +
          '<button type="button" data-aprobar="' + idx + '">Añadir al catálogo</button>' +
          '<button type="button" class="sec" data-descartar="' + idx + '">Descartar</button>' +
        '</div></article>';
    }).join('');
  }

  function aprobarPendiente(i) {
    var c = cola();
    var p = c.pendientes[i];
    if (!p) return;
    c.pendientes.splice(i, 1);
    guardarCola(c);
    var aprobados = leer('erasmus-aprobados', []) || [];
    aprobados.push({ titulo: p.titulo, url: p.url, organizadora: p.fuente, pais: p.pais, aprobado: new Date().toISOString().slice(0, 10) });
    guardar('erasmus-aprobados', aprobados);
    pintarRevisa();
    pintarDescartadas();
    pintarAprobados();
    if ($('revisaEstado')) $('revisaEstado').insertAdjacentHTML('afterbegin', '<span class="ok-txt">Añadido: ' + esc(p.titulo) + '</span> ');
  }

  function descartarPendiente(i) {
    var c = cola();
    if (!c.pendientes[i]) return;
    var p = c.pendientes.splice(i, 1)[0];
    guardarCola(c);
    var d = descartados();
    var k = clavePendiente(p);
    if (!d.some(function (x) { return clavePendiente(x) === k; })) {
      d.push({ titulo: p.titulo, url: p.url, fuente: p.fuente, descartado: new Date().toISOString().slice(0, 10) });
      guardar(CLAVE_DESC, d);
    }
    pintarRevisa();
    pintarDescartadas();
  }


  // ------------------------------------- Pestaña de descartadas
  /** Deshace un descarte: vuelve a la cola de pendientes. */
  function recuperarDescarte(titulo, sinPublicar) {
    var k = normaliza(titulo || '');
    var repo = (window.DESCARTADOS && window.DESCARTADOS.lista) || [];
    var locales = leer(CLAVE_DESC, []) || [];
    var todos = repo.concat(locales);
    var original = null;
    todos.forEach(function (d) { if (!original && normaliza(d.titulo) === k) original = d; });
    if (!original) return;
    var kFull = clavePendiente(original);

    // 1) Fuera de los descartes locales
    var quedan = locales.filter(function (d) { return normaliza(d.titulo) !== k; });
    guardar(CLAVE_DESC, quedan);

    // 2) Si venía del repositorio, se veta en local para que no reaparezca
    if (repo.some(function (d) { return normaliza(d.titulo) === k; })) {
      var r = leer('erasmus-recuperados', []) || [];
      if (r.indexOf(kFull) === -1) { r.push(kFull); guardar('erasmus-recuperados', r); }
    }

    // 3) Vuelve a la cola de pendientes
    var c = cola();
    if (!c.pendientes.some(function (p) { return clavePendiente(p) === kFull || normaliza(p.titulo) === k; })) {
      c.pendientes.unshift({
        titulo: original.titulo, url: original.url || '',
        fuente: original.fuente || '', pais: original.pais || '',
        detectado: original.descartado || '', estado: 'pendiente',
        motivo: 'Recuperado de descartadas'
      });
      guardarCola(c);
    }
    pintarRevisa();
    pintarDescartadas();
    if (!sinPublicar) return propagarVeto();
  }

  function recuperarTodosLosDescartes() {
    var lista = descartados();
    if (!lista.length) return;
    if (!window.confirm('¿Recuperar ' + lista.length + (lista.length === 1 ? ' curso' : ' cursos') + '? Volverán a «Por revisar».')) return;
    lista.forEach(function (d) { recuperarDescarte(d.titulo, true); });
    return propagarVeto();
  }

  function pintarDescartadas() {
    var caja = $('listaDesc');
    if (!caja) return;
    var lista = descartados();
    if ($('nTabDesc')) $('nTabDesc').textContent = lista.length;
    if (!lista.length) {
      caja.innerHTML = '<div class="vacio">No has descartado ningún curso.</div>';
      return;
    }
    caja.innerHTML = '<div class="corta">' + lista.map(function (d) {
      return '<div class="rev desc-item">' +
        '<div class="rev-cab"><b class="rev-tit">' + esc(d.titulo || '') + '</b>' +
          (d.fuente ? '<span class="rev-fuente">' + esc(d.fuente) + '</span>' : '') +
        '</div>' +
        (d.url ? '<a class="rev-url" href="' + esc(d.url) + '" target="_blank" rel="noopener">Ver en su web ↗</a>' : '') +
        (d.descartado ? '<div class="mono" style="margin-top:4px">descartado el ' + esc(d.descartado) + '</div>' : '') +
        '<div class="acciones"><button type="button" data-recuperar="' + esc(d.titulo || '') + '">Recuperar</button></div>' +
      '</div>';
    }).join('') + '</div>';
  }

  // ------------------------------------- Cursos detectados y aprobados
  var CLAVE_APROBADOS = 'erasmus-aprobados';

  function aprobados() { return leer(CLAVE_APROBADOS, []) || []; }

  function guardarAprobados(l) { guardar(CLAVE_APROBADOS, l); }

  function pintarAprobados() {
    var caja = $('listaAprobados');
    if (!caja) return;
    // Los que ya están publicados en el repositorio + los aprobados en este navegador
    var publicados = (window.APROBADOS && window.APROBADOS.cursos) || [];
    var locales = aprobados();
    var vistos = {};
    var todos = [];
    publicados.forEach(function (c) {
      var k = normaliza(c.titulo);
      if (vistos[k]) return;
      vistos[k] = true;
      todos.push({ titulo: c.titulo, url: c.url, organizadora: c.organizadora, pais: c.pais, aprobado: c.aprobado, origen: 'publicado' });
    });
    locales.forEach(function (c, i) {
      var k = normaliza(c.titulo);
      if (vistos[k]) return;
      vistos[k] = true;
      todos.push({ titulo: c.titulo, url: c.url, organizadora: c.organizadora, pais: c.pais, aprobado: c.aprobado, origen: 'local', idx: i });
    });
    if ($('nAprobados')) $('nAprobados').textContent = todos.length;
    if (!todos.length) {
      caja.innerHTML = '<div class="vacio">Todavía no has aprobado ningún curso. Los que apruebes en «Cursos detectados» aparecerán aquí.</div>';
      return;
    }
    caja.innerHTML = todos.map(function (c) {
      return '<article class="rev">' +
        '<div class="rev-cab"><span class="titulo">' +
          (c.url ? enlace(c.url, c.titulo) : esc(c.titulo)) + '</span></div>' +
        '<div class="rev-meta">' +
          '<span class="badge b-servicio">detectado y aprobado</span>' +
          (c.organizadora ? ' <span class="mono">' + esc(c.organizadora) + '</span>' : '') +
          (c.pais ? ' <span class="mono">' + esc(c.pais) + '</span>' : '') +
          (c.aprobado ? ' <span class="mono">aprobado ' + esc(c.aprobado) + '</span>' : '') +
        '</div>' +
        (c.origen === 'local'
          ? '<div class="rev-acc"><button type="button" class="sec" data-quitar-aprobado="' + c.idx + '">Quitar</button></div>'
          : '') +
        '</article>';
    }).join('');
  }

  function quitarAprobado(i) {
    var l = aprobados();
    if (!l[i]) return;
    l.splice(i, 1);
    guardarAprobados(l);
    pintarAprobados();
  }

  // ------------------------------------------------ Entidades candidatas
  var CLAVE_CAND = 'erasmus-cand-aprobadas';
  var CLAVE_CAND_DESC = 'erasmus-cand-descartadas';
  var CLAVE_CAND_TIPOS = 'erasmus-cand-tipos';

  function candDetectadas() { return (window.CANDIDATAS && window.CANDIDATAS.candidatas) || []; }
  function candAprobadas() {
    return ((window.CANDIDATAS && window.CANDIDATAS.aprobadas) || []).concat(leer(CLAVE_CAND, []) || []);
  }
  function candDescartadas() {
    return ((window.CANDIDATAS && window.CANDIDATAS.descartadas) || []).concat(leer(CLAVE_CAND_DESC, []) || []);
  }
  function claveCand(c) { return normaliza(c.nombre || '') + '|' + (c.dominio || ''); }
  function candPendientes() {
    var ap = {}, de = {};
    candAprobadas().forEach(function (c) { ap[claveCand(c)] = true; });
    candDescartadas().forEach(function (c) { de[claveCand(c)] = true; });
    return candDetectadas().filter(function (c) { return !ap[claveCand(c)] && !de[claveCand(c)]; });
  }
  function tiposCand() { return leer(CLAVE_CAND_TIPOS, {}) || {}; }
  function tipoDeCand(c) {
    var g = tiposCand()[normaliza(c.nombre || '')];
    return g !== undefined ? g : (c.tipo || '');
  }

  var ETIQUETA_TIPO_CAND = { instituto: 'Instituto', universidad: 'Universidad', intermediaria: 'Intermediaria', organizadora: 'Organizadora', '': 'Sin clasificar' };

  function candFiltradas() {
    var q = normaliza(($('qCand') && $('qCand').value) || '');
    var t = ($('fCandTipo') && $('fCandTipo').value) || 'todos';
    var pa = ($('fCandPais') && $('fCandPais').value) || 'todos';
    return candPendientes().filter(function (c) {
      if (t !== 'todos' && tipoDeCand(c) !== t) return false;
      if (pa !== 'todos' && (c.pais || '') !== pa) return false;
      if (!q) return true;
      return normaliza((c.nombre || '') + ' ' + (c.pais || '') + ' ' + (c.web || '') + ' ' + (c.title || '')).indexOf(q) !== -1;
    });
  }

  function estadoHttpCand(c) {
    var n = Number(c.estado_http || 0);
    if (!n) return '<span class="mono">sin comprobar</span>';
    var ok = n >= 200 && n < 300;
    return '<span class="mono" style="color:' + (ok ? 'var(--bien, #1a7f37)' : 'var(--aviso, #9a6700)') + '">' +
      (ok ? 'responde ' : 'revisar ') + n + '</span>';
  }

  function pintarCandidatas() {
    var caja = $('listaCand');
    if (!caja) return;
    var cola = candPendientes();
    if ($('nCandidatas')) $('nCandidatas').textContent = cola.length;
    if ($('nTabCand')) $('nTabCand').textContent = cola.length;
    if ($('nTabCandDesc')) $('nTabCandDesc').textContent = candDescartadas().length;
    if ($('candFecha')) {
      var f = (window.CANDIDATAS && window.CANDIDATAS.generado) || '';
      $('candFecha').textContent = f ? new Date(f + 'T00:00:00').toLocaleDateString('es-ES') : '—';
    }
    // Países del desplegable, sin inventar
    var selP = $('fCandPais');
    if (selP && selP.options.length <= 1) {
      var paises = {};
      candPendientes().forEach(function (c) { if (c.pais) paises[c.pais] = true; });
      selP.innerHTML = '<option value="todos">País: todos</option>' + conPaises2027(Object.keys(paises)).map(function (p) {
        return '<option value="' + esc(p) + '">' + esc(p) + '</option>';
      }).join('');
    }
    var lista = candFiltradas();
    if (!lista.length) {
      caja.innerHTML = '<div class="vacio">' + (cola.length
        ? 'Ninguna candidata con ese filtro.'
        : 'No hay entidades candidatas pendientes. El rastreador propone entidades de cursos o de socios que ya conocemos.') + '</div>';
      return;
    }
    caja.innerHTML = lista.map(function (c) {
      var k = encodeURIComponent(claveCand(c));
      var t = tipoDeCand(c);
      var opciones = ['instituto', 'universidad', 'intermediaria', 'organizadora', ''].map(function (x) {
        return '<option value="' + x + '"' + (x === t ? ' selected' : '') + '>' + ETIQUETA_TIPO_CAND[x] + '</option>';
      }).join('');
      return '<article class="rev cand-item" data-clave="' + esc(k) + '">' +
        '<div class="rev-cab"><span class="titulo">' + esc(c.nombre) + '</span></div>' +
        '<div class="rev-meta">' +
          (c.pais ? '<span class="mono">' + esc(c.pais) + '</span>' : '<span class="mono">país por confirmar</span>') +
          (c.confianza === 'alta'
            ? '<span class="badge b-servicio">evidencia directa</span>'
            : '<span class="mono">de un enlace</span>') +
          estadoHttpCand(c) +
        '</div>' +
        '<p class="cand-evidencia mono">' + esc(c.evidencia || 'sin evidencia registrada') + (c.title ? ' · «' + esc(c.title) + '»' : '') + '</p>' +
        '<div class="rev-acc">' +
          (c.web ? '<a href="' + esc(c.web) + '" target="_blank" rel="noopener">Abrir su web ↗</a>' : '<span class="mono">sin web</span>') +
          '<label class="cand-tipo">Tipo <select data-tipo-cand="' + esc(k) + '">' + opciones + '</select></label>' +
          '<button type="button" data-cand-aprobar="' + esc(k) + '">Añadir al directorio</button>' +
          '<button type="button" class="sec" data-cand-descartar="' + esc(k) + '">Descartar</button>' +
        '</div></article>';
    }).join('');
  }

  function buscarCand(clave) {
    return candPendientes().filter(function (c) { return claveCand(c) === clave; })[0] || null;
  }

  function aprobarCand(clave, silencioso) {
    var c = buscarCand(clave);
    if (!c) return false;
    var t = tipoDeCand(c);
    if (!t) {
      if (!silencioso) candEstado('Elige un tipo para «' + c.nombre + '» antes de añadirla: sin tipo no entra al directorio.', 'mal');
      return false;
    }
    var lista = leer(CLAVE_CAND, []) || [];
    lista.push({
      nombre: c.nombre, web: c.web || '', dominio: c.dominio || '',
      pais: c.pais || '', tipo: t,
      evidencia: c.evidencia || '', confianza: c.confianza || 'media',
      estado_http: c.estado_http || 0,
      oid: '', contacto: '',
      aprobado: new Date().toISOString().slice(0, 10)
    });
    guardar(CLAVE_CAND, lista);
    if (!silencioso) pintarCandidatas();
    return true;
  }

  function descartarCand(clave) {
    var c = buscarCand(clave);
    if (!c) return;
    var lista = leer(CLAVE_CAND_DESC, []) || [];
    lista.push({ nombre: c.nombre, dominio: c.dominio || '', web: c.web || '', evidencia: c.evidencia || '', descartado: new Date().toISOString().slice(0, 10) });
    guardar(CLAVE_CAND_DESC, lista);
    pintarCandidatas();
    pintarCandDescartadas();
  }

  function recuperarCand(clave) {
    // Solo se puede recuperar lo descartado: se quita de la lista local y se
    // apunta como recuperado para que no vuelva a filtrarse lo publicado.
    var lista = leer(CLAVE_CAND_DESC, []) || [];
    var resta = lista.filter(function (c) { return normaliza(c.nombre) !== clave; });
    if (resta.length !== lista.length) guardar(CLAVE_CAND_DESC, resta);
    var rec = leer('erasmus-cand-recuperadas', []) || [];
    if (rec.indexOf(clave) === -1) rec.push(clave);
    guardar('erasmus-cand-recuperadas', rec);
    pintarCandidatas();
    pintarCandDescartadas();
  }

  function pintarCandDescartadas() {
    var caja = $('listaCandDesc');
    if (!caja) return;
    var lista = candDescartadas();
    if ($('nTabCandDesc')) $('nTabCandDesc').textContent = lista.length;
    if (!lista.length) {
      caja.innerHTML = '<div class="vacio">No has descartado ninguna entidad candidata.</div>';
      return;
    }
    caja.innerHTML = '<div class="corta">' + lista.map(function (c) {
      return '<div class="rev desc-item">' +
        '<div class="rev-cab"><b class="rev-tit">' + esc(c.nombre || '') + '</b></div>' +
        (c.web ? '<a class="rev-url" href="' + esc(c.web) + '" target="_blank" rel="noopener">Ver su web ↗</a>' : '') +
        (c.descartado ? '<div class="mono" style="margin-top:4px">descartada el ' + esc(c.descartado) + '</div>' : '') +
        '<div class="acciones"><button type="button" data-cand-recuperar="' + esc(encodeURIComponent(normaliza(c.nombre || ''))) + '">Recuperar</button></div>' +
      '</div>';
    }).join('') + '</div>';
  }

  function aprobarTodasCand() {
    var lista = candFiltradas();
    if (!lista.length) return;
    if (!window.confirm('¿Añadir ' + lista.length + ' entidad' + (lista.length === 1 ? '' : 'es') + ' al directorio con el tipo que muestra cada ficha?')) return;
    var n = 0, sinTipo = 0;
    lista.forEach(function (c) { if (aprobarCand(claveCand(c), true)) n++; else sinTipo++; });
    pintarCandidatas();
    var msg = 'Añadidas ' + n + ' al directorio';
    if (sinTipo) msg += ' · ' + sinTipo + ' sin tipo, no se añaden';
    if ($('candEstado')) $('candEstado').insertAdjacentHTML('afterbegin', '<span class="ok-txt">' + msg + '</span> ');
  }

  function descargarCandidatas() {
    var lista = candAprobadas();
    var cuerpo = JSON.stringify({ generado: new Date().toISOString().slice(0, 10), lista: lista }, null, 1);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([cuerpo], { type: 'application/json' }));
    a.download = 'candidatas-aprobadas.json';
    document.body.appendChild(a); a.click(); a.remove();
    if ($('candAyuda')) $('candAyuda').textContent = 'Descargado candidatas-aprobadas.json con ' + lista.length + '. Súbelo a la raíz del repositorio.';
  }

  function candEstado(msg, tipo) {
    var e = $('publicaEstadoJ');
    if (!e) return;
    e.textContent = msg;
    e.className = 'estado' + (tipo ? ' gh-' + tipo : '');
  }

  /** PUT de un JSON del repositorio; devuelve el código HTTP. */
  function ghPut(ruta, objeto, mensaje, token, repo) {
    var api = 'https://api.github.com/repos/' + repo + '/contents/' + ruta;
    var cab = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(objeto, null, 1))));
    return fetch(api, { headers: cab })
      .then(function (r) { return r.status === 200 ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (actual) {
        var cuerpo = { message: mensaje, content: b64, branch: 'main' };
        if (actual && actual.sha) cuerpo.sha = actual.sha;
        return fetch(api, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, cab), body: JSON.stringify(cuerpo) });
      })
      .then(function (r) { return r.status; })
      .catch(function () { return 0; });
  }

  function publicarCandidatas() {
    var token = ghValorToken() || leer(CLAVE_GH, '');
    var repo = ghValorRepo() || leer(CLAVE_REPO, 'jorgerray/Erasmus-');
    if (!token) { candEstado('Falta el token. Pégalo arriba y pulsa «Guardar token».', 'mal'); return; }
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { candEstado('El repositorio debe ser usuario/repositorio.', 'mal'); return; }
    var ap = candAprobadas(), de = candDescartadas();
    if (!ap.length && !de.length) { candEstado('No hay nada que publicar todavía.', 'mal'); return; }
    if (!window.confirm('¿Publicar ' + ap.length + ' aprobadas y ' + de.length + ' descartadas en ' + repo + '?')) return;
    candEstado('Publicando…');
    if ($('btnPublicarJ')) $('btnPublicarJ').disabled = true;
    var hoy = new Date().toISOString().slice(0, 10);
    ghPut('candidatas-aprobadas.json', { generado: hoy, lista: ap }, 'Candidatas aprobadas: ' + ap.length, token, repo)
      .then(function (c1) {
        return ghPut('candidatas-descartadas.json', { generado: hoy, lista: de }, 'Candidatas descartadas: ' + de.length, token, repo)
          .then(function (c2) { return [c1, c2]; });
      })
      .then(function (cs) {
        if (cs[0] === 200 || cs[0] === 201) {
          guardar(CLAVE_GH, token); guardar(CLAVE_REPO, repo);
          candEstado('Publicado: ' + ap.length + ' aprobadas y ' + de.length + ' descartadas. En un minuto el build las incorpora al directorio.', 'ok');
        } else if (cs[0] === 401) candEstado('Token rechazado (401): puede haber caducado.', 'mal');
        else if (cs[0] === 403) candEstado('Sin permiso (403): el token necesita Contents: Read and write.', 'mal');
        else if (cs[0] === 404) candEstado('Repositorio no encontrado (404).', 'mal');
        else candEstado('No se pudo publicar (HTTP ' + cs[0] + ').', 'mal');
      })
      .then(function () { if ($('btnPublicarJ')) $('btnPublicarJ').disabled = false; });
  }


  // ------------------------------------------------ Fuentes candidatas
  // Dominios nuevos que el rastreador descubre en las webs de las entidades y
  // de las fuentes aprobadas. Entran en FUENTES solo si se aprueban aquí.
  var CLAVE_FC = 'erasmus-fc-aprobadas';
  var CLAVE_FC_DESC = 'erasmus-fc-descartadas';
  var CLAVE_FC_TIPOS = 'erasmus-fc-tipos';
  var CLAVE_FC_REC = 'erasmus-fc-recuperadas';

  function fcDetectadas() { return (window.FUENTES_CAND && window.FUENTES_CAND.candidatas) || []; }
  function fcAprobadas() {
    return ((window.FUENTES_CAND && window.FUENTES_CAND.aprobadas) || []).concat(leer(CLAVE_FC, []) || []);
  }
  function claveFc(c) { return (c.dominio || '') + '|' + normaliza(c.nombre || ''); }
  function fcDescartadas() {
    var rec = leer(CLAVE_FC_REC, []) || [];
    var todas = ((window.FUENTES_CAND && window.FUENTES_CAND.descartadas) || []).concat(leer(CLAVE_FC_DESC, []) || []);
    return todas.filter(function (c) {
      var k = claveFc(c);
      return rec.indexOf(k) === -1 && rec.indexOf(normaliza(c.nombre || '')) === -1;
    });
  }
  function fcPendientes() {
    var ap = {}, de = {};
    fcAprobadas().forEach(function (c) { ap[claveFc(c)] = true; });
    fcDescartadas().forEach(function (c) { de[claveFc(c)] = true; });
    return fcDetectadas().filter(function (c) { return !ap[claveFc(c)] && !de[claveFc(c)]; });
  }
  function tiposFc() { return leer(CLAVE_FC_TIPOS, {}) || {}; }
  function tipoDeFc(c) {
    var g = tiposFc()[normaliza(c.nombre || '')];
    return g !== undefined ? g : (c.tipo || '');
  }
  var ETIQUETA_TIPO_FC = { organizadora: 'Organizadora', intermediaria: 'Intermediaria', '': 'Sin clasificar' };

  function fcFiltradas() {
    var q = normaliza(($('qFc') && $('qFc').value) || '');
    var t = ($('fFcTipo') && $('fFcTipo').value) || 'todos';
    return fcPendientes().filter(function (c) {
      if (t !== 'todos' && tipoDeFc(c) !== t) return false;
      if (!q) return true;
      return normaliza((c.nombre || '') + ' ' + (c.pais || '') + ' ' + (c.web || '') + ' ' + (c.dominio || '') + ' ' + (c.title || '')).indexOf(q) !== -1;
    });
  }

  function fcAviso(msg, tipo) {
    var e = $('fcAviso');
    if (!e) return;
    e.textContent = msg || '';
    e.className = 'estado' + (tipo ? ' gh-' + tipo : '');
  }

  function pintarFuentesCand() {
    var caja = $('listaFc');
    if (!caja) return;
    var cola = fcPendientes();
    if ($('nFuentesCand')) $('nFuentesCand').textContent = cola.length;
    if ($('nTabFc')) $('nTabFc').textContent = cola.length;
    if ($('nTabFcDesc')) $('nTabFcDesc').textContent = fcDescartadas().length;
    if ($('fcFecha')) {
      var f = (window.FUENTES_CAND && window.FUENTES_CAND.generado) || '';
      $('fcFecha').textContent = f ? new Date(f + 'T00:00:00').toLocaleDateString('es-ES') : '—';
    }
    var lista = fcFiltradas();
    if (!lista.length) {
      caja.innerHTML = '<div class="vacio">' + (cola.length
        ? 'Ninguna fuente con ese filtro.'
        : 'No hay fuentes candidatas pendientes. El rastreador propone dominios nuevos que encuentra enlazados en las webs de las entidades y de las fuentes aprobadas.') + '</div>';
      return;
    }
    caja.innerHTML = lista.map(function (c) {
      var k = encodeURIComponent(claveFc(c));
      var t = tipoDeFc(c);
      var opciones = ['organizadora', 'intermediaria', ''].map(function (x) {
        return '<option value="' + x + '"' + (x === t ? ' selected' : '') + '>' + ETIQUETA_TIPO_FC[x] + '</option>';
      }).join('');
      var api = (c.eps && c.eps.length)
        ? '<span class="badge b-servicio">API: ' + esc(c.eps.join('+')) + '</span>'
        : '<span class="mono">sin API</span>';
      return '<article class="rev cand-item" data-clave="' + esc(k) + '">' +
        '<div class="rev-cab"><span class="titulo">' + esc(c.nombre) + '</span></div>' +
        '<div class="rev-meta">' +
          (c.pais ? '<span class="mono">' + esc(c.pais) + '</span>' : '<span class="mono">país por confirmar</span>') +
          api +
          estadoHttpCand(c) +
        '</div>' +
        '<p class="cand-evidencia mono">' + esc(c.evidencia || 'sin evidencia registrada') + (c.title ? ' · «' + esc(c.title) + '»' : '') + '</p>' +
        '<div class="rev-acc">' +
          (c.web ? '<a href="' + esc(c.web) + '" target="_blank" rel="noopener">Abrir su web ↗</a>' : '<span class="mono">sin web</span>') +
          (c.base && c.base !== c.web ? '<a href="' + esc(c.base) + '" target="_blank" rel="noopener">Portada ↗</a>' : '') +
          '<label class="cand-tipo">Tipo <select data-tipo-fc="' + esc(k) + '">' + opciones + '</select></label>' +
          '<button type="button" data-fc-aprobar="' + esc(k) + '">Añadir a fuentes</button>' +
          '<button type="button" class="sec" data-fc-descartar="' + esc(k) + '">Descartar</button>' +
        '</div></article>';
    }).join('');
  }

  function buscarFc(clave) {
    return fcPendientes().filter(function (c) { return claveFc(c) === clave; })[0] || null;
  }

  function aprobarFc(clave, silencioso) {
    var c = buscarFc(clave);
    if (!c) return false;
    var t = tipoDeFc(c);
    if (!t) {
      if (!silencioso) fcAviso('Elige un tipo para «' + c.nombre + '» antes de añadirla: sin tipo no entra a fuentes.', 'mal');
      return false;
    }
    var lista = leer(CLAVE_FC, []) || [];
    lista.push({
      nombre: c.nombre, dominio: c.dominio || '', base: c.base || '', web: c.web || '',
      pais: c.pais || '', tipo: t, eps: c.eps || [], html: c.html || '',
      evidencia: c.evidencia || '', confianza: c.confianza || 'media',
      estado_http: c.estado_http || 0,
      aprobado: new Date().toISOString().slice(0, 10)
    });
    guardar(CLAVE_FC, lista);
    if (!silencioso) { pintarFuentesCand(); fcAviso('Añadida «' + c.nombre + '» a fuentes. Se incorpora al catálogo al publicar y reconstruir.', 'ok'); }
    return true;
  }

  function descartarFc(clave) {
    var c = buscarFc(clave);
    if (!c) return;
    var lista = leer(CLAVE_FC_DESC, []) || [];
    lista.push({ nombre: c.nombre, dominio: c.dominio || '', web: c.web || '', evidencia: c.evidencia || '', descartado: new Date().toISOString().slice(0, 10) });
    guardar(CLAVE_FC_DESC, lista);
    pintarFuentesCand();
    pintarFcDescartadas();
  }

  function recuperarFc(clave) {
    var lista = leer(CLAVE_FC_DESC, []) || [];
    var resta = lista.filter(function (c) { return claveFc(c) !== clave; });
    if (resta.length !== lista.length) guardar(CLAVE_FC_DESC, resta);
    var rec = leer(CLAVE_FC_REC, []) || [];
    if (rec.indexOf(clave) === -1) rec.push(clave);
    guardar(CLAVE_FC_REC, rec);
    pintarFuentesCand();
    pintarFcDescartadas();
  }

  function pintarFcDescartadas() {
    var caja = $('listaFcDesc');
    if (!caja) return;
    var lista = fcDescartadas();
    if ($('nTabFcDesc')) $('nTabFcDesc').textContent = lista.length;
    if (!lista.length) {
      caja.innerHTML = '<div class="vacio">No has descartado ninguna fuente candidata.</div>';
      return;
    }
    caja.innerHTML = '<div class="corta">' + lista.map(function (c) {
      return '<div class="rev desc-item">' +
        '<div class="rev-cab"><b class="rev-tit">' + esc(c.nombre || '') + '</b></div>' +
        (c.web ? '<a class="rev-url" href="' + esc(c.web) + '" target="_blank" rel="noopener">Ver su web ↗</a>' : '') +
        (c.descartado ? '<div class="mono" style="margin-top:4px">descartada el ' + esc(c.descartado) + '</div>' : '') +
        '<div class="acciones"><button type="button" data-fc-recuperar="' + esc(encodeURIComponent(claveFc(c))) + '">Recuperar</button></div>' +
      '</div>';
    }).join('') + '</div>';
  }

  function aprobarTodasFc() {
    var lista = fcFiltradas();
    if (!lista.length) return;
    if (!window.confirm('¿Añadir ' + lista.length + ' fuente' + (lista.length === 1 ? '' : 's') + ' a fuentes con el tipo que muestra cada ficha?')) return;
    var n = 0, sinTipo = 0;
    lista.forEach(function (c) { if (aprobarFc(claveFc(c), true)) n++; else sinTipo++; });
    pintarFuentesCand();
    var msg = 'Añadidas ' + n + ' a fuentes';
    if (sinTipo) msg += ' · ' + sinTipo + ' sin tipo, no se añaden';
    fcAviso(msg, 'ok');
  }

  function descargarFuentesCand() {
    var lista = fcAprobadas();
    var cuerpo = JSON.stringify({ generado: new Date().toISOString().slice(0, 10), lista: lista }, null, 1);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([cuerpo], { type: 'application/json' }));
    a.download = 'fuentes-candidatas-aprobadas.json';
    document.body.appendChild(a); a.click(); a.remove();
    if ($('fcAyuda')) $('fcAyuda').textContent = 'Descargado fuentes-candidatas-aprobadas.json con ' + lista.length + '. Súbelo a la raíz del repositorio.';
  }

  function fcPubEstado(msg, tipo) {
    var e = $('publicaEstadoFc');
    if (!e) return;
    e.textContent = msg;
    e.className = 'estado' + (tipo ? ' gh-' + tipo : '');
  }

  function publicarFuentesCand() {
    var token = ghValorToken() || leer(CLAVE_GH, '');
    var repo = ghValorRepo() || leer(CLAVE_REPO, 'jorgerray/Erasmus-');
    if (!token) { fcPubEstado('Falta el token. Pégalo en «Cursos detectados y aprobados» y pulsa «Guardar token».', 'mal'); return; }
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { fcPubEstado('El repositorio debe ser usuario/repositorio.', 'mal'); return; }
    var ap = fcAprobadas(), de = fcDescartadas();
    if (!ap.length && !de.length) { fcPubEstado('No hay nada que publicar todavía.', 'mal'); return; }
    if (!window.confirm('¿Publicar ' + ap.length + ' fuentes aprobadas y ' + de.length + ' descartadas en ' + repo + '?')) return;
    fcPubEstado('Publicando…');
    if ($('btnPublicarFc')) $('btnPublicarFc').disabled = true;
    var hoy = new Date().toISOString().slice(0, 10);
    ghPut('fuentes-candidatas-aprobadas.json', { generado: hoy, lista: ap }, 'Fuentes candidatas aprobadas: ' + ap.length, token, repo)
      .then(function (c1) {
        return ghPut('fuentes-candidatas-descartadas.json', { generado: hoy, lista: de }, 'Fuentes candidatas descartadas: ' + de.length, token, repo)
          .then(function (c2) { return [c1, c2]; });
      })
      .then(function (cs) {
        if (cs[0] === 200 || cs[0] === 201) {
          guardar(CLAVE_GH, token); guardar(CLAVE_REPO, repo);
          fcPubEstado('Publicado: ' + ap.length + ' aprobadas y ' + de.length + ' descartadas. En un minuto el build las incorpora a las fuentes.', 'ok');
        } else if (cs[0] === 401) fcPubEstado('Token rechazado (401): puede haber caducado.', 'mal');
        else if (cs[0] === 403) fcPubEstado('Sin permiso (403): el token necesita Contents: Read and write.', 'mal');
        else if (cs[0] === 404) fcPubEstado('Repositorio no encontrado (404).', 'mal');
        else fcPubEstado('No se pudo publicar (HTTP ' + cs[0] + ').', 'mal');
      })
      .then(function () { if ($('btnPublicarFc')) $('btnPublicarFc').disabled = false; });
  }

  // ------------------------- Publicar en GitHub con token (Contents: Read and write)
  var CLAVE_GH = 'erasmus-gh-token';
  var CLAVE_REPO = 'erasmus-gh-repo';

  function ghTexto(sel) { return ($(sel) && $(sel).value || '').trim(); }

  // El mismo bloque existe en dos vistas: Cursos (ids sin sufijo) y Job
  // shadowing (ids con sufijo «J»). Los mensajes se escriben en el panel visible.
  function ghEstado(msg, tipo, suf) {
    var e = $('publicaEstado' + (suf || ''));
    if (!e) return;
    e.textContent = msg;
    e.className = 'estado' + (tipo ? ' gh-' + tipo : '');
  }

  function ghEstadoAmbos(msg, tipo) {
    ghEstado(msg, tipo, '');
    ghEstado(msg, tipo, 'J');
  }

  /** Valor de los dos paneles: primero el de la vista activa, luego el otro. */
  function ghValorToken() {
    var activo = estado.vista === 'shadowing' ? 'ghTokenJ' : 'ghToken';
    var otro = estado.vista === 'shadowing' ? 'ghToken' : 'ghTokenJ';
    return ghTexto(activo) || ghTexto(otro);
  }
  function ghValorRepo() {
    var activo = estado.vista === 'shadowing' ? 'ghRepoJ' : 'ghRepo';
    var otro = estado.vista === 'shadowing' ? 'ghRepo' : 'ghRepoJ';
    return ghTexto(activo) || ghTexto(otro);
  }

  function cargarConfigGitHub() {
    var t = leer(CLAVE_GH, '');
    var r = leer(CLAVE_REPO, 'jorgerray/Erasmus-');
    ['ghToken', 'ghTokenJ'].forEach(function (id) { if ($(id) && t) $(id).value = t; });
    ['ghRepo', 'ghRepoJ'].forEach(function (id) { if ($(id) && r) $(id).value = r; });
  }

  function guardarConfigGitHub(suf) {
    // Con addEventListener llega un Event: solo se acepta 'J' o nada.
    suf = (typeof suf === 'string' && suf === 'J') ? 'J' : '';
    var otro = suf === 'J' ? '' : 'J';
    var t = ghTexto('ghToken' + suf) || ghTexto('ghToken' + otro);
    var r = ghTexto('ghRepo' + suf) || ghTexto('ghRepo' + otro);
    if (!/^[\w.-]+\/[\w.-]+$/.test(r)) { ghEstadoAmbos('El repositorio debe escribirse como usuario/repositorio.', 'mal'); return; }
    if (!t) { ghEstadoAmbos('Falta el token.', 'mal'); return; }
    guardar(CLAVE_GH, t);
    guardar(CLAVE_REPO, r);
    ['ghToken', 'ghTokenJ'].forEach(function (id) { if ($(id)) $(id).value = t; });
    ['ghRepo', 'ghRepoJ'].forEach(function (id) { if ($(id)) $(id).value = r; });
    ghEstadoAmbos('Token guardado en este navegador.', 'ok');
  }

  function borrarTokenGitHub() {
    try { localStorage.removeItem(CLAVE_GH); } catch (e) {}
    try { localStorage.removeItem(CLAVE_REPO); } catch (e) {}
    ['ghToken', 'ghTokenJ'].forEach(function (id) { if ($(id)) $(id).value = ''; });
    ghEstadoAmbos('Token borrado de este navegador.', 'ok');
  }

  /** Lista completa de aprobados: los publicados más los de este navegador. */
  function listaAprobadosCompleta() {
    var publicados = (window.APROBADOS && window.APROBADOS.cursos) || [];
    var locales = aprobados();
    var vistos = {}, lista = [];
    publicados.concat(locales).forEach(function (c) {
      var k = normaliza(c.titulo);
      if (vistos[k]) return;
      vistos[k] = true;
      lista.push({
        titulo: c.titulo, url: c.url,
        organizadora: c.organizadora || '', pais: c.pais || '',
        aprobado: c.aprobado || new Date().toISOString().slice(0, 10)
      });
    });
    return lista;
  }

  /** Sube descartados.json para que ningún rastreador los resucite. */
  /** Sube descartados.json y devuelve { ok, lista, status }. */
  function publicarDescartes(token, repo) {
    var lista = descartados().filter(function (x) { return x && x.titulo; });
    var apiVacia = 'https://api.github.com/repos/' + repo + '/contents/descartados.json';
    var cabV = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (!lista.length) {
      // Sin descartes: si el archivo existe en el repositorio, se borra.
      return fetch(apiVacia, { headers: cabV })
        .then(function (r) { return r.status === 200 ? r.json() : null; })
        .then(function (f) {
          if (!f || !f.sha) return { ok: true, lista: 0, vacio: true };
          return fetch(apiVacia, { method: 'DELETE', headers: Object.assign({ 'Content-Type': 'application/json' }, cabV),
            body: JSON.stringify({ message: 'Descartes: sin pendientes', sha: f.sha, branch: 'main' }) })
            .then(function (r) { return { ok: r.status === 200 || r.status === 204, lista: 0, vacio: true, status: r.status }; });
        })
        .catch(function () { return { ok: false, lista: 0, status: 0 }; });
    }
    var cuerpo = JSON.stringify({ generado: new Date().toISOString().slice(0, 10), lista: lista }, null, 1);
    var api = 'https://api.github.com/repos/' + repo + '/contents/descartados.json';
    var cab = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    return fetch(api, { headers: cab })
      .then(function (r) { return r.status === 200 ? r.json() : null; })
      .then(function (actual) {
        var put = { message: 'Descartes: ' + lista.length + (lista.length === 1 ? ' curso' : ' cursos'), content: btoa(unescape(encodeURIComponent(cuerpo))), branch: 'main' };
        if (actual && actual.sha) put.sha = actual.sha;
        return fetch(api, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, cab), body: JSON.stringify(put) });
      })
      .then(function (r) { return { ok: r.status === 200 || r.status === 201, lista: lista.length, status: r.status }; })
      .catch(function () { return { ok: false, lista: lista.length, status: 0 }; });
  }

  /** Token y repositorio guardados en este navegador, si los hay. */
  function credencialesGuardadas() {
    var t = ghValorToken() || leer(CLAVE_GH, '') || '';
    var r = ghValorRepo() || leer(CLAVE_REPO, 'jorgerray/Erasmus-') || '';
    return { token: t, repo: r };
  }

  function descEstado(msg, tipo) {
    var e = $('descEstado');
    if (!e) return;
    e.textContent = msg || '';
    e.className = 'estado' + (tipo ? ' gh-' + tipo : '');
  }

  /** Propaga el veto al repositorio si hay token guardado. */
  function propagarVeto() {
    var c = credencialesGuardadas();
    if (!c.token) { descEstado('Recuperado en este navegador. Sin token guardado, el cambio no se propaga a otros dispositivos.', 'aviso'); return Promise.resolve(); }
    if (!/^[\w.-]+\/[\w.-]+$/.test(c.repo)) { descEstado('Recuperado en este navegador. El repositorio guardado no es válido.', 'mal'); return Promise.resolve(); }
    descEstado('Publicando el cambio en el repositorio…');
    return publicarDescartes(c.token, c.repo).then(function (r) {
      if (r.ok) {
        descEstado(r.vacio
          ? 'Recuperados y publicado: ya no queda ningún descarte en el repositorio.'
          : 'Recuperado y publicado. Otros dispositivos dejarán de verlo como descartado en un minuto.', 'ok');
      } else if (r.status === 401) {
        descEstado('Recuperado aquí, pero el token fue rechazado (401). El cambio no se propagó.', 'mal');
      } else if (r.status === 403) {
        descEstado('Recuperado aquí, pero sin permiso (403). Revisa Contents: Read and write.', 'mal');
      } else {
        descEstado('Recuperado aquí, pero no se pudo publicar (HTTP ' + r.status + '). El cambio queda solo en este navegador.', 'mal');
      }
    });
  }

  /** Escribe aprobados.json en el repositorio (crea o actualiza). */
  function publicarEnGitHub() {
    var token = ghValorToken() || leer(CLAVE_GH, '');
    var repo = ghValorRepo() || leer(CLAVE_REPO, 'jorgerray/Erasmus-');
    if (!token) { ghEstado('Falta el token. Pégalo y pulsa «Guardar token».', 'mal'); return; }
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { ghEstado('Repositorio mal escrito: debe ser usuario/repositorio.', 'mal'); return; }

    var lista = listaAprobadosCompleta();
    if (!lista.length) { ghEstado('No hay aprobados que publicar.', 'mal'); return; }
    var confirmado = window.confirm('¿Publicar ' + lista.length + ' cursos en ' + repo + '?\n\nSe sustituye aprobados.json en el repositorio.');
    if (!confirmado) return;

    var cuerpo = JSON.stringify({ generado: new Date().toISOString().slice(0, 10), cursos: lista }, null, 1);
    var b64 = btoa(unescape(encodeURIComponent(cuerpo)));
    var api = 'https://api.github.com/repos/' + repo + '/contents/aprobados.json';
    var cab = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };

    ghEstado('Publicando…');
    if ($('btnPublicar')) $('btnPublicar').disabled = true;

    fetch(api, { headers: cab })
      .then(function (r) { return r.status === 200 ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (actual) {
        var cuerpoPut = { message: 'Aprobados: ' + lista.length + ' cursos (' + new Date().toISOString().slice(0, 10) + ')', content: b64, branch: 'main' };
        if (actual && actual.sha) cuerpoPut.sha = actual.sha;
        return fetch(api, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, cab), body: JSON.stringify(cuerpoPut) });
      })
      .then(function (r) {
        if (r.status === 200 || r.status === 201) {
          guardar(CLAVE_GH, token); guardar(CLAVE_REPO, repo);
          // Los descartes viajan con la publicación para que no vuelvan nunca.
          return publicarDescartes(token, repo).then(function () {
            ghEstado('Publicado: ' + lista.length + (lista.length === 1 ? ' curso' : ' cursos') + '. En un minuto la Action reconstruye y aparecerán en la web.', 'ok');
          });
        } else if (r.status === 401) {
          ghEstado('Token rechazado (401). Revisa que no haya caducado y que sea del repositorio correcto.', 'mal');
        } else if (r.status === 403) {
          ghEstado('Sin permiso (403). El token necesita Contents: Read and write en este repositorio.', 'mal');
        } else if (r.status === 404) {
          ghEstado('Repositorio no encontrado (404). Revisa el nombre o los permisos del token.', 'mal');
        } else if (r.status === 409) {
          ghEstado('Conflicto (409): el archivo cambió mientras publicabas. Vuelve a intentarlo.', 'mal');
        } else {
          ghEstado('No se pudo publicar (HTTP ' + r.status + ').', 'mal');
        }
      })
      .catch(function () { ghEstado('No se pudo conectar con GitHub. Revisa la conexión.', 'mal'); })
      .then(function () { if ($('btnPublicar')) $('btnPublicar').disabled = false; });
  }

  /** Aprueba de golpe los pendientes que cumplen el filtro actual. */
  function aprobarTodosVisibles() {
    var c = cola();
    var lista = revisaFiltrada(c);
    if (!lista.length) {
      if ($('avisoAprobarTodos')) $('avisoAprobarTodos').textContent = 'No hay pendientes con ese filtro.';
      return;
    }
    var confirmado = window.confirm('¿Aprobar ' + lista.length + ' cursos de golpe?\n\nSe añadirán al catálogo tal como están, sin revisarlos uno a uno. Después puedes quitar los que no encajen.');
    if (!confirmado) return;

    var aprobados = leer(CLAVE_APROBADOS, []) || [];
    var yaEsta = {};
    aprobados.forEach(function (a) { yaEsta[normaliza(a.titulo)] = true; });
    var hoy = new Date().toISOString().slice(0, 10);
    var n = 0;

    // Se recorren de atrás hacia delante para poder borrar por índice sin descolocar la cola.
    for (var i = c.pendientes.length - 1; i >= 0; i--) {
      var p = c.pendientes[i];
      if (lista.indexOf(p) === -1) continue;
      c.pendientes.splice(i, 1);
      if (!yaEsta[normaliza(p.titulo)]) {
        yaEsta[normaliza(p.titulo)] = true;
        aprobados.push({
          titulo: p.titulo, url: p.url,
          organizadora: p.fuente, pais: p.pais, aprobado: hoy
        });
        n++;
      }
    }
    guardarCola(c);
    guardar(CLAVE_APROBADOS, aprobados);
    pintarRevisa();
    pintarAprobados();
    if ($('avisoAprobarTodos')) {
      $('avisoAprobarTodos').textContent = 'Añadidos ' + n + ' cursos. Están en «Cursos detectados y aprobados».';
    }
  }

  /** Descarga aprobados.json: se sube al repositorio y el build lo publica. */
  function descargarAprobados() {
    var publicados = (window.APROBADOS && window.APROBADOS.cursos) || [];
    var locales = aprobados();
    var vistos = {}, lista = [];
    publicados.concat(locales).forEach(function (c) {
      var k = normaliza(c.titulo);
      if (vistos[k]) return;
      vistos[k] = true;
      lista.push({
        titulo: c.titulo, url: c.url,
        organizadora: c.organizadora || '', pais: c.pais || '',
        aprobado: c.aprobado || new Date().toISOString().slice(0, 10)
      });
    });
    if (!lista.length) {
      if ($('aprobAyuda')) $('aprobAyuda').textContent = 'No hay cursos aprobados que descargar.';
      return;
    }
    var json = JSON.stringify({ generado: new Date().toISOString().slice(0, 10), cursos: lista }, null, 1);
    var blob = new Blob([json], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'aprobados.json';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    if ($('aprobAyuda')) $('aprobAyuda').textContent = 'Descargado aprobados.json con ' + lista.length + ' cursos. Súbelo a la raíz del repositorio y el build los publicará.';
  }

  // ------------------------------------------------------------- arranque
  function pintarBanner(avisos) {
    var caja = $('bannerAvisos'), txt = $('bannerTexto');
    if (!caja || !txt) return;
    var lista = (avisos || []).filter(function (a) { return a && a.texto; });
    if (!lista.length) { caja.hidden = true; txt.textContent = ''; return; }
    txt.innerHTML = lista.map(function (a) {
      var pl = textoPlazo(a);
      return '<b>' + esc(a.texto) + '</b>' + (a.detalle ? ' <span>' + esc(a.detalle) + '</span>' : '') + (pl ? ' <span class="plazo">' + esc(pl) + '</span>' : '');
    }).join(' &nbsp;·&nbsp; ');
    caja.hidden = false;
  }

  function construirIndice(m) {
    var idx = [], vistos = {};
    function add(nombre, tipo, pais, ciudad) {
      var k = normaliza(nombre + ' ' + (pais || ''));
      if (!nombre || vistos[k]) return;
      vistos[k] = true;
      idx.push({ nombre: nombre, tipo: tipo || '', pais: pais || '', ciudad: ciudad || '', clave: k });
    }
    (m.entidades || []).forEach(function (e) { add(e.nombre, e.tipo, e.pais, e.ciudad); });
    (m.fuentes || []).forEach(function (f) { add(f.nombre, 'organizadora', f.pais, ''); });
    (m.hoja || []).forEach(function (c) { if (c.o) add(c.o, 'organizadora', c.p, c.c); });
    return idx;
  }

  function cerrarSugerencias() {
    var caja = $('sugerenciasAuto'), q = $('q');
    if (caja) { caja.hidden = true; caja.innerHTML = ''; }
    if (q) q.setAttribute('aria-expanded', 'false');
    estado.autoIndice = -1;
  }

  function pintarSugerencias(term) {
    var caja = $('sugerenciasAuto'), q = $('q');
    if (!caja || !q) return;
    var t = normaliza(term).trim();
    if (t.length < 2 || !estado.indiceAuto) { cerrarSugerencias(); return; }
    var partes = t.split(/\s+/);
    var hits = estado.indiceAuto.filter(function (x) {
      return partes.every(function (p) { return x.clave.indexOf(p) !== -1; });
    }).slice(0, 7);
    if (!hits.length) { cerrarSugerencias(); return; }
    estado.autoLista = hits;
    estado.autoIndice = -1;
    caja.innerHTML = hits.map(function (h, i) {
      return '<button type="button" class="auto-item" role="option" data-auto="' + i + '">' + esc(h.nombre) +
        '<span class="auto-tipo">' + esc([h.tipo, h.pais, h.ciudad].filter(Boolean).join(' · ')) + '</span></button>';
    }).join('');
    caja.hidden = false;
    q.setAttribute('aria-expanded', 'true');
  }

  function elegirSugerencia(i) {
    var h = (estado.autoLista || [])[i];
    if (!h) return;
    $('q').value = h.nombre;
    cerrarSugerencias();
    buscar();
  }

  function moverSugerencia(delta) {
    var items = document.querySelectorAll('#sugerenciasAuto .auto-item');
    if (!items.length) return;
    estado.autoIndice = (estado.autoIndice + delta + items.length) % items.length;
    items.forEach(function (el, i) { el.classList.toggle('activo', i === estado.autoIndice); });
    items[estado.autoIndice].scrollIntoView({ block: 'nearest' });
  }

  function cargarMeta() {
    llamar('getMeta', [], function (m) {
      estado.meta = m;
      estado.entidades = m.entidades || [];
      estado.hoja = m.hoja || [];
      estado.fichasMapa = (m.dosieres || []).map(function (d) {
        return { nombre: d.n, detalle: d.d || '', pais: d.p, tipo: d.t, web: d.w || '', ofrece: d.ofrece || '' };
      }).concat((m.entidades || []).map(function (e) {
        return { nombre: e.nombre, detalle: e.ciudad || '', pais: e.pais, tipo: e.tipo, web: e.web || '', ofrece: e.ofrece || '' };
      }));
      estado.portales = m.portales || [];
      estado.fuentes = m.fuentes || [];
      estado.competencias = m.competencias || [];
      estado.indiceAuto = construirIndice(m);
      pintarBanner(m.avisos);
      $('nEnt').textContent = m.totalEntidades;
      $('nFue').textContent = m.totalFuentes;
      if ($('nHoja')) $('nHoja').textContent = m.totalHoja;
      if ($('nDos')) $('nDos').textContent = m.totalFichas;
      pintarFrescura();
      pintarCompetencias();
      pintarTemas();
      pintarWizard();
      pintarPaisesFuente();
      pintarMapa();
      pintarPaisesBusqueda(conPaises2027(m.paisesFichas || m.paises));
      pintarPaisesFicha(conPaises2027(m.paisesFichas || m.paises));
      pintarPaises(conPaises2027(m.paises));
      pintarPaisesHoja();
      pintarGruposPort();
      pintarPortales();
      pintarHoja();
      pintarFuentes();
      pintarEntidades();
      cargarFichas(0);
      asegurarFichasCorta(function () {
        pintarCorta();
        if (corta().length) revisarGuardados();
      });
      aplicarEnlaceCompartido();
    }, function (e) {
      $('estado').textContent = 'No se pudo cargar el directorio: ' + (e && e.message ? e.message : 'error');
    });
  }

  // ------------------------------------------------------------- vistas
  var VISTAS = { inicio: 'Inicio', cursos: 'Cursos de formación', shadowing: 'Job shadowing', revision: 'Revisión y aprobados' };

  // ----------------------------------------- enlace compartido y frescura
  // El hash puede llevar los filtros de una búsqueda:  #/cursos?q=CNC&pais=Irlanda&tema=ia
  // o una selección de fichas:                         #/shadowing?sel=<ids en base64url>
  function hashPartes() {
    var h = String(location.hash || '').replace(/^#\/?/, '');
    var i = h.indexOf('?');
    return { vista: (i === -1 ? h : h.slice(0, i)).toLowerCase(), query: i === -1 ? '' : h.slice(i + 1) };
  }
  function b64uCod(texto) {
    try { return btoa(unescape(encodeURIComponent(texto))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
    catch (e) { return ''; }
  }
  function b64uDec(texto) {
    try {
      var t = String(texto || '').replace(/-/g, '+').replace(/_/g, '/');
      while (t.length % 4) t += '=';
      return decodeURIComponent(escape(atob(t)));
    } catch (e) { return ''; }
  }
  function avisoCompartida(texto, mal) {
    var el = $('avisoCompartida');
    if (!el) return;
    el.textContent = texto || '';
    el.hidden = !texto;
    el.classList.toggle('disp-por', !!mal);
  }
  function copiarPortapapeles(texto) {
    return new Promise(function (resolve) {
      var respaldo = function () {
        var ta = document.createElement('textarea');
        ta.value = texto; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.top = '-1000px';
        document.body.appendChild(ta); ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        resolve(ok);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texto).then(function () { resolve(true); }, respaldo);
      } else respaldo();
    });
  }
  function enlaceBusqueda() {
    var p = [];
    var q = $('q') ? $('q').value.trim() : '';
    if (q) p.push('q=' + encodeURIComponent(q));
    if ($('paisBusqueda') && $('paisBusqueda').value && $('paisBusqueda').value !== 'todos') p.push('pais=' + encodeURIComponent($('paisBusqueda').value));
    var temas = Object.keys(estado.temas || {}).filter(function (k) { return estado.temas[k]; });
    if (temas.length) p.push('tema=' + encodeURIComponent(temas.join(',')));
    var comp = Object.keys(estado.activas || {}).filter(function (k) { return estado.activas[k]; });
    if (comp.length) p.push('comp=' + encodeURIComponent(comp.join(',')));
    [['idioma', 'fIdioma', 'todos'], ['fechas', 'fFechas', 'todos'], ['temporada', 'fTemporada', 'todos'],
     ['presup', 'fPresupuesto', 'todos'], ['encaje', 'fEncaje', 'todos'],
     ['orden', 'fOrden', 'relevancia'], ['duracion', 'fDuracion', 'todas']].forEach(function (c) {
      var el = $(c[1]);
      if (el && el.value && el.value !== c[2]) p.push(c[0] + '=' + encodeURIComponent(el.value));
    });
    var tope = $('fTope') ? Number($('fTope').value) : 1500;
    if (tope && tope !== 1500) p.push('tope=' + encodeURIComponent(String(tope)));
    if ($('fDesconocidos') && !$('fDesconocidos').checked) p.push('desconocidos=0');
    return location.href.split('#')[0] + '#/' + (estado.vista === 'shadowing' ? 'shadowing' : 'cursos') + (p.length ? '?' + p.join('&') : '');
  }
  function compartirBusqueda() {
    if (estado.vista !== 'cursos' && estado.vista !== 'shadowing') return;
    var url = enlaceBusqueda();
    copiarPortapapeles(url).then(function (ok) {
      if (!ok) { avisoCompartida('No se pudo copiar. Copia la dirección de la barra después de pulsar Buscar.', true); return; }
      try { history.replaceState(null, '', url); } catch (e) {}
      avisoCompartida('Enlace copiado. Quien lo abra verá esta misma búsqueda con los filtros puestos.', false);
    });
  }
  function aplicarEnlaceCompartido() {
    var q = hashPartes().query;
    if (!q) return false;
    var u;
    try { u = new URLSearchParams(q); } catch (e) { return false; }
    if (u.get('sel')) { aplicarSeleccionCompartida(u.get('sel')); return true; }
    if (estado.vista !== 'cursos' && estado.vista !== 'shadowing') return false;
    var v = function (k) { return u.get(k); };
    var poner = function (id, valor) {
      var el = $(id);
      if (!el || !valor || !el.options) return false;
      for (var i = 0; i < el.options.length; i++) if (el.options[i].value === valor) { el.value = valor; return true; }
      return false;
    };
    estado.temas = {};
    estado.activas = {};
    if ($('q')) $('q').value = v('q') || '';
    ['paisBusqueda', 'fIdioma', 'fFechas', 'fTemporada', 'fPresupuesto', 'fEncaje', 'fOrden', 'fDuracion'].forEach(function (id) {
      var el = $(id); if (el && el.options && el.options.length) el.selectedIndex = 0;
    });
    poner('paisBusqueda', v('pais'));
    [['idioma', 'fIdioma'], ['fechas', 'fFechas'], ['temporada', 'fTemporada'], ['presup', 'fPresupuesto'],
     ['encaje', 'fEncaje'], ['orden', 'fOrden'], ['duracion', 'fDuracion']].forEach(function (c) { poner(c[1], v(c[0])); });
    if ($('fTope')) { var t = Number(v('tope')); $('fTope').value = (t > 0) ? String(t) : '1500'; }
    if ($('fDesconocidos')) $('fDesconocidos').checked = (v('desconocidos') !== '0');
    String(v('tema') || '').split(',').filter(Boolean).forEach(function (k) { estado.temas[k] = true; });
    if ($('chipsTemas')) $('chipsTemas').querySelectorAll('.chipT').forEach(function (b) {
      var on = !!estado.temas[b.getAttribute('data-tema')];
      b.classList.toggle('activo', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    String(v('comp') || '').split(',').filter(Boolean).forEach(function (k) { estado.activas[k] = true; });
    if ($('chipsCompetencias')) $('chipsCompetencias').querySelectorAll('.chipC').forEach(function (b) {
      var on = !!estado.activas[b.getAttribute('data-comp')];
      b.classList.toggle('activo', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    avisoCompartida('Búsqueda compartida cargada: se han puesto sus filtros.', false);
    buscar();
    return true;
  }
  function compartirSeleccion() {
    var l = corta();
    if (!l.length) { $('estadoCorta').textContent = 'Añade alguna ficha a Mis seleccionados para poder compartir la lista.'; return; }
    var url = location.href.split('#')[0] + '#/shadowing?sel=' + b64uCod(JSON.stringify(l));
    copiarPortapapeles(url).then(function (ok) {
      $('estadoCorta').textContent = ok
        ? 'Enlace copiado con ' + l.length + ' ficha' + (l.length === 1 ? '' : 's') + '. Quien lo abra podrá añadirlas a su lista.'
        : 'No se pudo copiar el enlace de la selección.';
    });
  }
  function aplicarSeleccionCompartida(val) {
    var lista = [];
    try { lista = JSON.parse(b64uDec(val) || '[]'); } catch (e) { lista = []; }
    if (!Array.isArray(lista)) lista = [];
    lista = lista.filter(function (x) { return typeof x === 'string' && /^[a-zA-Z0-9:_.\-]{1,80}$/.test(x); }).slice(0, 8);
    if (!lista.length) { avisoCompartida('El enlace compartido no trae fichas válidas.', true); return; }
    llamar('getFichasPorIds', [lista], function (fichas) {
      fichas = (fichas || []).filter(function (f) { return f && f.id; });
      if (!fichas.length) { avisoCompartida('Esta selección compartida ya no está en el catálogo.', true); return; }
      pintarSeleccionCompartida(fichas);
    }, function () { avisoCompartida('No se pudieron leer las fichas del enlace compartido.', true); });
  }
  function pintarSeleccionCompartida(fichas) {
    var caja = $('panelCompartido');
    if (!caja) return;
    estado.compartida = fichas.map(function (f) { return f.id; });
    caja.innerHTML = '<h3>Selección compartida · ' + fichas.length + ' ficha' + (fichas.length === 1 ? '' : 's') + '</h3>' +
      '<ul>' + fichas.map(function (f) { return '<li>' + esc(f.nombre || f.id) + (f.pais ? ' <span class="mono">' + esc(f.pais) + '</span>' : '') + '</li>'; }).join('') + '</ul>' +
      '<p class="estado" style="margin:4px 0 8px">Te han pasado esta lista. Al añadirla se suman a «Mis seleccionados» las que quepan (máximo 4).</p>' +
      '<div class="acciones"><button type="button" class="principal" id="btnSumarCompartida">Añadir a mis seleccionados</button>' +
      '<button type="button" id="btnCerrarCompartida">Cerrar</button></div>';
    caja.hidden = false;
  }
  function sumarSeleccionCompartida() {
    var ids = estado.compartida || [];
    var l = corta();
    var puestas = 0;
    ids.forEach(function (id) { if (l.indexOf(id) === -1 && l.length < 4) { l.push(id); puestas++; } });
    guardar(CLAVE_CORTA, l);
    var caja = $('panelCompartido'); if (caja) caja.hidden = true;
    asegurarFichasCorta(function () { pintarCorta(); if (corta().length) revisarGuardados(); });
    $('estadoCorta').textContent = puestas
      ? 'Añadidas ' + puestas + ' ficha' + (puestas === 1 ? '' : 's') + ' a Mis seleccionados desde el enlace compartido.'
      : 'No se añadió ninguna: ya estaban en tu lista o la lista está completa (máximo 4).';
  }

  function fechaCorta(iso) {
    var p = String(iso || '').slice(0, 10).split('-');
    return (p.length === 3 && p[0].length === 4) ? p[2] + '/' + p[1] + '/' + p[0] : '';
  }
  function diasDesde(iso) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(String(iso || ''))) return null;
    var t = Date.parse(String(iso).slice(0, 10) + 'T12:00:00Z');
    if (isNaN(t)) return null;
    return Math.max(0, Math.floor((Date.now() - t) / 86400000));
  }
  function pintarFrescura() {
    var pie = $('pieVersion');
    if (!pie) return;
    var D = window.DATA || {};
    var gen = String(D.generado || '').slice(0, 10);
    var maxF = '';
    (D.FICHAS || []).forEach(function (f) { (f.enlaces || []).forEach(function (e) { if (e.fecha && String(e.fecha) > maxF) maxF = String(e.fecha); }); });
    var partes = ['· Buscador Erasmus+ FP'];
    if (gen) partes.push('Datos del ' + fechaCorta(gen));
    if (maxF) partes.push('enlaces comprobados el ' + fechaCorta(maxF));
    var dGen = diasDesde(gen), dEnl = diasDesde(maxF);
    var viejo = (dGen !== null && dGen > 7) || (dEnl !== null && dEnl > 14);
    if (viejo) partes.push('aviso: ' + (dGen !== null && dGen > 7 ? 'datos de hace ' + dGen + ' días' : 'enlaces de hace ' + dEnl + ' días'));
    pie.textContent = partes.join(' · ');
    pie.classList.toggle('pie-aviso', !!viejo);
    pie.title = viejo ? 'La actualización diaria puede estar detenida.' : 'Se actualiza a diario con la Action del repositorio.';
  }
  function textoPlazo(a) {
    if (!a || !a.plazo) return '';
    var p = String(a.plazo).slice(0, 10).split('-');
    if (p.length !== 3) return '';
    var fin = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 23, 59, 59));
    if (isNaN(fin.getTime())) return '';
    var dias = Math.ceil((fin.getTime() - Date.now()) / 86400000);
    var f = p[2] + '/' + p[1] + '/' + p[0];
    if (dias > 1) return 'Quedan ' + dias + ' días para el plazo (' + f + ').';
    if (dias >= 0) return 'Último día del plazo (' + f + ').';
    return 'Plazo vencido el ' + f + '.';
  }

  function vistaDeUrl() {
    var h = hashPartes().vista;
    if (VISTAS[h] && h !== 'inicio') return h;
    try {
      var q = new URLSearchParams(location.search).get('vista');
      if (q && VISTAS[q]) return q.toLowerCase();
    } catch (e) {}
    return 'inicio';
  }

  // Qué grupos de portales sirven en cada vista.
  var GRUPOS_VISTA = {
    cursos: ['cursos', 'academias', 'normativa'],
    shadowing: ['organizaciones', 'shadowing', 'proyectos', 'normativa']
  };

  var PAISES_SOCIO = ['todos', 'Irlanda', 'Malta', 'Portugal', 'Francia', 'Italia', 'Alemania',
    'Polonia', 'Finlandia', 'Suecia', 'Países Bajos', 'Bélgica', 'Austria', 'Grecia', 'Croacia',
    'Chequia', 'Hungría', 'Islandia', 'Estonia', 'Lituania', 'Letonia', 'Eslovenia', 'Eslovaquia',
    'Rumanía', 'Bulgaria', 'Dinamarca', 'Noruega', 'Turquía', 'Chipre',
    'Reino Unido', 'Suiza'];

  var ATAJOS_SOCIO = [
    { t: 'mecanizado CNC', p: 'todos', tipo: 'todas', e: 'Mecanizado y CNC' },
    { t: 'soldadura fabricación metálica', p: 'todos', tipo: 'todas', e: 'Soldadura y fabricación' },
    { t: 'mantenimiento electromecánico automatización', p: 'todos', tipo: 'todas', e: 'Electromecánica' },
    { t: 'energía renovable eficiencia', p: 'todos', tipo: 'todas', e: 'Energía' },
    { t: 'job shadowing VET', p: 'Irlanda', tipo: 'todas', e: 'Job shadowing · Irlanda' },
    { t: 'job shadowing VET', p: 'Malta', tipo: 'todas', e: 'Job shadowing · Malta' },
    { t: 'job shadowing VET', p: 'Reino Unido', tipo: 'todas', e: 'Job shadowing · Reino Unido' },
    { t: 'job shadowing VET', p: 'Suiza', tipo: 'todas', e: 'Job shadowing · Suiza' }
  ];

  function enlacesSocio(tema, pais, tipo) {
    var terminos = [tema, pais !== 'todos' ? pais : '', tipo === 'ofrezco' ? 'hosting' : (tipo === 'busco' ? 'looking for partner' : '')]
      .filter(function (x) { return x; }).join(' ').trim();
    var q = encodeURIComponent(terminos);
    return [
      { n: 'ESEP · Partner search', u: 'https://school-education.ec.europa.eu/en/connect/partner-search?search_api_fulltext=' + q,
        d: 'Anuncios de centros que buscan socio u ofrecen acogida. Filtra por país y por palabra clave.' },
      { n: 'EPALE · Partner search', u: 'https://epale.ec.europa.eu/es/partner-search',
        d: 'Socios de educación de adultos y FP; pega los términos en su buscador.' },
      { n: 'PartnerMatch', u: 'https://partnermatch.eu',
        d: 'Anuncios de socios por sector; útil para fabricación y energía.' },
      { n: 'Buscador de organizaciones Erasmus+', u: 'https://webgate.ec.europa.eu/erasmus-esc/index/organisations/search-for-an-organisation',
        d: 'Ficha oficial de la entidad con OID y acreditaciones.' }
    ];
  }

  function pintarSocios(tema, pais, tipo) {
    var caja = $('enlacesSocios');
    if (!caja) return;
    var t = (tema || '').trim();
    var enlaces = enlacesSocio(t, pais || 'todos', tipo || 'todas');
    var cab = '<p class="estado" style="margin:0 0 8px">Búsqueda con: <b>' +
      esc([t || 'sin tema', pais === 'todos' ? 'todos los países' : pais,
           tipo === 'ofrezco' ? 'ofrezco acogida' : (tipo === 'busco' ? 'busco socio' : 'cualquier anuncio')].join(' · ')) +
      '</b></p>';
    caja.innerHTML = cab + enlaces.map(function (e) {
      return '<a class="socio" href="' + esc(e.u) + '" target="_blank" rel="noopener">' +
        '<span class="n">' + esc(e.n) + ' ↗</span>' +
        '<span class="d">' + esc(e.d) + '</span>' +
        '<span class="x">Se abre en otra pestaña</span></a>';
    }).join('') +
    '<div class="acciones" style="margin-top:8px"><button type="button" class="chip" id="btnCopiarTerminos">Copiar términos de búsqueda</button></div>';
  }

  function pintarAtajosSocio() {
    var caja = $('atajosSocios');
    if (!caja) return;
    caja.innerHTML = '<span class="mono">Atajos</span>' + ATAJOS_SOCIO.map(function (a, i) {
      return '<button type="button" class="chip" data-soc="' + i + '">' + esc(a.e) + '</button>';
    }).join('');
  }

  function irVista(v, silencioso) {
    // El mapa se inicializa oculto: recalcular tamaño al mostrarlo.
    setTimeout(function () {
      if (typeof pintarMapa === 'function') pintarMapa();
      if (estado.mapa && estado.mapa.invalidateSize) estado.mapa.invalidateSize();
    }, 80);
    v = VISTAS[v] ? v : 'inicio';
    document.body.setAttribute('data-v', v);

    estado.vista = v;
    if (v === 'cursos' || v === 'shadowing') {
      if (!estado.wz) estado.wz = { paso: 1, modalidad: v === 'cursos' ? 'curso' : 'shadowing' };
      estado.wz.paso = 1;
      estado.wz.modalidad = v === 'cursos' ? 'curso' : 'shadowing';
      if (typeof pintarWizard === 'function') {
        pintarWizard();
        document.querySelectorAll('[data-wz-mod]').forEach(function (x) {
          x.classList.toggle('activo', x.getAttribute('data-wz-mod') === estado.wz.modalidad);
        });
      }
    }
    var portada = $('portada'), contenido = $('contenido');
    if (portada) portada.hidden = v !== 'inicio';
    if (contenido) contenido.hidden = v === 'inicio';

    if (v !== 'inicio') {
      var sel = $('modalidad');
      if (sel) sel.value = (v === 'cursos') ? 'curso' : (v === 'shadowing' ? 'shadowing' : 'curso');
      if ($('vistaActual')) $('vistaActual').textContent = VISTAS[v];
      document.title = VISTAS[v] + ' · Buscador Erasmus+';
    } else {
      document.title = 'Buscador Erasmus+ · cursos y job shadowing';
    }

    if (estado.portales && estado.portales.length) { pintarGruposPort(); pintarPortales(); }
    var esCursos = (v === 'cursos');
    if ($('tituloBusqueda')) {
      $('tituloBusqueda').textContent = esCursos
        ? 'Buscar cursos de formación'
        : 'Buscar entidades de acogida (job shadowing)';
    }
    if ($('ayudaBusqueda')) {
      $('ayudaBusqueda').textContent = esCursos
        ? 'Elige un tema y verás los cursos con su precio y duración.'
        : 'Elige un perfil de competencia';
    }
    // al cambiar de vista no se arrastran resultados ni filtros de la otra
    if (estado.vistaPrevia !== v) {
      estado.temas = {};
      estado.activas = {};
      estado.vistaPrevia = v;
      if ($('resultados')) $('resultados').innerHTML = '';
      if ($('q')) $('q').value = '';
      if ($('estado')) $('estado').textContent = '';
      if ($('chipsTemas')) $('chipsTemas').querySelectorAll('.chipT').forEach(function (b) { b.classList.remove('activo'); });
      if ($('chipsCompetencias')) $('chipsCompetencias').querySelectorAll('.chipC').forEach(function (b) { b.classList.remove('activo'); });
    }
    if ($('q')) $('q').placeholder = esCursos
      ? 'CLIL, inteligencia artificial, robótica…'
      : 'Metrología, CNC, mantenimiento, energía…';
    if ($('chipsTemas')) $('chipsTemas').hidden = !esCursos;
    if ($('chipsCompetencias')) $('chipsCompetencias').hidden = esCursos;
    if (esCursos) {
      ['fIdioma', 'fFechas', 'fEncaje'].forEach(function (id) { var e = $(id); if (e) e.disabled = true; });
    } else {
      ['fIdioma', 'fFechas', 'fEncaje'].forEach(function (id) { var e = $(id); if (e) e.disabled = false; });
    }
    renumerar();

    if (!silencioso) {
      try {
        var base = location.pathname + location.search;
        history.replaceState(null, '', v === 'inicio' ? base : base + '#/' + v);
      } catch (e) {}
      window.scrollTo(0, 0);
    }
  }

  // Numera las secciones visibles de 1 a n, para que cada vista tenga su orden.
  function renumerar() {
    var n = 0;
    document.querySelectorAll('main section[data-vista]').forEach(function (sec) {
      if (!sec.offsetParent) return;
      var h = sec.querySelector('h2');
      if (!h) return;
      n++;
      h.textContent = h.textContent.replace(/^\s*\d+\s*·\s*/, '');
      h.textContent = n + ' · ' + h.textContent;
    });
  }

  function enlazarVistas() {
    document.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-ir]') : null;
      if (!b) return;
      ev.preventDefault();
      irVista(b.getAttribute('data-ir'));
    });
    window.addEventListener('hashchange', function () {
      irVista(vistaDeUrl(), true);
      if (hashPartes().query) aplicarEnlaceCompartido();
    });
    if ($('btnCompartirBusqueda')) $('btnCompartirBusqueda').addEventListener('click', compartirBusqueda);
    if ($('btnCompartirSeleccion')) $('btnCompartirSeleccion').addEventListener('click', compartirSeleccion);
    document.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('#btnSumarCompartida, #btnCerrarCompartida') : null;
      if (!b) return;
      if (b.id === 'btnSumarCompartida') sumarSeleccionCompartida();
      else { var c = $('panelCompartido'); if (c) c.hidden = true; }
    });
  }

  function iniciar() {
    iniciarTema();
    enlazarVistas();
    irVista(vistaDeUrl(), true);

    $('btnBuscar').addEventListener('click', function () {
      if (hashPartes().query) { try { history.replaceState(null, '', location.pathname + location.search + '#/' + vistaDeUrl()); } catch (e) {} }
      avisoCompartida('');
      buscar();
    });
    $('q').addEventListener('keydown', function (ev) {
      var abierto = $('sugerenciasAuto') && !$('sugerenciasAuto').hidden;
      if (abierto && ev.key === 'ArrowDown') { ev.preventDefault(); moverSugerencia(1); return; }
      if (abierto && ev.key === 'ArrowUp') { ev.preventDefault(); moverSugerencia(-1); return; }
      if (abierto && ev.key === 'Escape') { cerrarSugerencias(); return; }
      if (ev.key === 'Enter') {
        if (abierto && estado.autoIndice >= 0) { ev.preventDefault(); elegirSugerencia(estado.autoIndice); return; }
        cerrarSugerencias();
        buscar();
      }
    });
    $('q').addEventListener('input', function () { enlaceExterno(); pintarSugerencias($('q').value); });
    $('q').addEventListener('blur', function () { setTimeout(cerrarSugerencias, 150); });
    document.addEventListener('click', function (ev) {
      var tab = ev.target && ev.target.closest ? ev.target.closest('.tab[data-tab]') : null;
      if (tab) {
        var cual = tab.getAttribute('data-tab');
        document.querySelectorAll('.tab[data-tab]').forEach(function (t) {
          t.classList.toggle('activo', t === tab);
        });
        var dir = document.getElementById('s5'), todas = document.getElementById('s3');
        if (dir) dir.hidden = (cual !== 'dir');
        if (todas) todas.hidden = (cual !== 'todas');
        if (cual === 'todas' && !estado.fichas.length) cargarFichas(0);
        renumerar();
        return;
      }
      var ct = ev.target && ev.target.closest ? ev.target.closest('.chipT[data-tema]') : null;
      if (ct) {
        var idt = ct.getAttribute('data-tema');
        estado.temas[idt] = !estado.temas[idt];
        ct.classList.toggle('activo', !!estado.temas[idt]);
        ct.setAttribute('aria-pressed', estado.temas[idt] ? 'true' : 'false');
        if ($('q').value.trim().length >= 2 || Object.keys(estado.temas).some(function (k) { return estado.temas[k]; })) buscar();
        return;
      }
      var alt = ev.target && ev.target.closest ? ev.target.closest('.alt-chip') : null;
      if (alt) {
        estado.activas = {}; estado.activas[alt.getAttribute('data-alt')] = true;
        document.querySelectorAll('.chipC[data-comp]').forEach(function (b) {
          b.classList.toggle('activo', b.getAttribute('data-comp') === alt.getAttribute('data-alt'));
        });
        buscar(); return;
      }
      var b = ev.target.closest ? ev.target.closest('[data-auto]') : null;
      if (b) { elegirSugerencia(Number(b.getAttribute('data-auto'))); return; }
      if (!ev.target.closest || !ev.target.closest('.campo-busqueda')) cerrarSugerencias();
    });
    if ($('modalidad')) $('modalidad').addEventListener('change', function () { if ($('q').value.trim().length >= 2) buscar(); });
    ['fOrden', 'fDuracion'].forEach(function (id) {
      var e = $(id);
      if (e) e.addEventListener('change', function () {
        if ($('q').value.trim().length >= 2 || Object.keys(estado.temas).some(function (k) { return estado.temas[k]; })) buscar();
      });
    });
    ['paisBusqueda', 'fIdioma', 'fFechas', 'fPresupuesto', 'fEncaje', 'fTope', 'fDesconocidos'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('change', function () {
        enlaceExterno();
        if ($('q').value.trim().length >= 2 || Object.keys(estado.activas).length) buscar();
      });
    });
    document.querySelectorAll('[data-tema-busqueda]').forEach(function (b) {
      b.addEventListener('click', function () {
        $('q').value = b.getAttribute('data-tema-busqueda');
        buscar();
      });
    });

    ['qFicha', 'pFicha', 'tFicha', 'oFicha'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', function () { cargarFichas(0); });
    });

    if ($('btnRevisar')) $('btnRevisar').addEventListener('click', revisarGuardados);

    // Buscador de socios (plataforma europea)
    if ($('socPais')) {
      $('socPais').innerHTML = PAISES_SOCIO.map(function (x) {
        return '<option value="' + esc(x) + '">' + (x === 'todos' ? 'País: todos' : esc(x)) + '</option>';
      }).join('');
    }
    pintarAtajosSocio();
    if ($('btnSocios')) {
      $('btnSocios').addEventListener('click', function () {
        pintarSocios($('socTema').value, $('socPais').value, $('socTipo').value);
      });
    }
    document.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('[data-soc]') : null;
      if (a) {
        var at = ATAJOS_SOCIO[Number(a.getAttribute('data-soc'))];
        if (at) {
          $('socTema').value = at.t; $('socPais').value = at.p; $('socTipo').value = at.tipo;
          pintarSocios(at.t, at.p, at.tipo);
          var box = $('enlacesSocios'); if (box) box.scrollIntoView({ block: 'nearest' });
        }
        return;
      }
      if (ev.target && ev.target.id === 'btnCopiarTerminos') {
        var t = $('socTema').value.trim();
        var pv = $('socPais').value;
        copiar([t, pv !== 'todos' ? pv : '', $('socTipo').value === 'ofrezco' ? 'hosting' : 'job shadowing']
          .filter(function (x) { return x; }).join(' '));
      }
    });
    $('btnBorradorAnexo').addEventListener('click', function () {
      var texto = textoAnexo();
      copiar(texto, 'borradorAnexo', 'Borrador de Anexo II copiado. Revísalo antes de usarlo.');
      $('estadoCorta').textContent = 'Borrador de Anexo II generado y copiado. Separa confirmados y pendientes antes de usarlo.';
    });
    // F13 · asistente
    document.querySelectorAll('[data-wz-mod]').forEach(function (b) {
      b.addEventListener('click', function () {
        wzEstado().modalidad = b.getAttribute('data-wz-mod');
        document.querySelectorAll('[data-wz-mod]').forEach(function (x) { x.classList.remove('activo'); });
        b.classList.add('activo');
        irWzPaso(2);
      });
    });
    if ($('wzAtras')) $('wzAtras').addEventListener('click', function () { irWzPaso(wzEstado().paso - 1); });
    if ($('wzSiguiente')) $('wzSiguiente').addEventListener('click', function () { irWzPaso(wzEstado().paso + 1); });
    if ($('wzBuscar')) $('wzBuscar').addEventListener('click', aplicarWizard);
    if ($('wzTema')) $('wzTema').addEventListener('change', function () { irWzPaso(wzEstado().paso); });
    if ($('wzPais')) $('wzPais').addEventListener('change', function () { irWzPaso(wzEstado().paso); });
    if ($('btnDescargarAprobados')) $('btnDescargarAprobados').addEventListener('click', descargarAprobados);
    if ($('btnAprobarTodos')) $('btnAprobarTodos').addEventListener('click', aprobarTodosVisibles);
    if ($('btnRecuperarTodos')) $('btnRecuperarTodos').addEventListener('click', recuperarTodosLosDescartes);
    // Entidades candidatas
    if ($('btnAprobarTodasCand')) $('btnAprobarTodasCand').addEventListener('click', aprobarTodasCand);
    if ($('btnDescargarCand')) $('btnDescargarCand').addEventListener('click', descargarCandidatas);
    if ($('qCand')) $('qCand').addEventListener('input', pintarCandidatas);
    if ($('fCandTipo')) $('fCandTipo').addEventListener('change', pintarCandidatas);
    if ($('fCandPais')) $('fCandPais').addEventListener('change', pintarCandidatas);
    if ($('btnRecuperarTodasCand')) $('btnRecuperarTodasCand').addEventListener('click', function () {
      var de = candDescartadas();
      if (!de.length) return;
      if (!window.confirm('¿Recuperar ' + de.length + ' entidad' + (de.length === 1 ? '' : 'es') + ' descartada' + (de.length === 1 ? '' : 's') + '?')) return;
      guardar(CLAVE_CAND_DESC, []);
      var rec = leer('erasmus-cand-recuperadas', []) || [];
      de.forEach(function (c) {
        var k = normaliza(c.nombre || '');
        if (rec.indexOf(k) === -1) rec.push(k);
      });
      guardar('erasmus-cand-recuperadas', rec);
      pintarCandidatas(); pintarCandDescartadas();
    });
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('.tab[data-tabcand]') : null;
      if (t) {
        var cual = t.getAttribute('data-tabcand');
        document.querySelectorAll('.tab[data-tabcand]').forEach(function (x) { x.classList.toggle('activo', x === t); });
        if ($('panelCand')) $('panelCand').hidden = cual !== 'pend';
        if ($('panelCandDesc')) $('panelCandDesc').hidden = cual !== 'desc';
        if (cual === 'desc') pintarCandDescartadas();
        return;
      }
      var a = ev.target && ev.target.closest ? ev.target.closest('[data-cand-aprobar]') : null;
      if (a) { aprobarCand(decodeURIComponent(a.getAttribute('data-cand-aprobar'))); return; }
      var d = ev.target && ev.target.closest ? ev.target.closest('[data-cand-descartar]') : null;
      if (d) { descartarCand(decodeURIComponent(d.getAttribute('data-cand-descartar'))); return; }
      var r = ev.target && ev.target.closest ? ev.target.closest('[data-cand-recuperar]') : null;
      if (r) { recuperarCand(decodeURIComponent(r.getAttribute('data-cand-recuperar'))); return; }
    });
    document.addEventListener('change', function (ev) {
      var sel = ev.target && ev.target.closest ? ev.target.closest('[data-tipo-cand]') : null;
      if (!sel) return;
      var clave = decodeURIComponent(sel.getAttribute('data-tipo-cand'));
      var nombre = clave.split('|')[0];
      var g = tiposCand();
      g[nombre] = sel.value;
      guardar(CLAVE_CAND_TIPOS, g);
    });
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('.tab[data-tabrev]') : null;
      if (t) {
        var cual = t.getAttribute('data-tabrev');
        document.querySelectorAll('.tab[data-tabrev]').forEach(function (x) { x.classList.toggle('activo', x === t); });
        if ($('panelPend')) $('panelPend').hidden = cual !== 'pend';
        if ($('panelDesc')) $('panelDesc').hidden = cual !== 'desc';
        if (cual === 'desc') pintarDescartadas();
        return;
      }
      var r = ev.target && ev.target.closest ? ev.target.closest('[data-recuperar]') : null;
      if (r) { recuperarDescarte(r.getAttribute('data-recuperar')); return; }
    });
    if ($('btnPublicar')) $('btnPublicar').addEventListener('click', publicarEnGitHub);
    if ($('btnGuardarToken')) $('btnGuardarToken').addEventListener('click', function () { guardarConfigGitHub(''); });
    if ($('btnBorrarToken')) $('btnBorrarToken').addEventListener('click', borrarTokenGitHub);
    if ($('btnPublicarJ')) $('btnPublicarJ').addEventListener('click', publicarCandidatas);
    if ($('btnGuardarTokenJ')) $('btnGuardarTokenJ').addEventListener('click', function () { guardarConfigGitHub('J'); });
    if ($('btnBorrarTokenJ')) $('btnBorrarTokenJ').addEventListener('click', borrarTokenGitHub);

    // Fuentes candidatas
    if ($('btnAprobarTodasFc')) $('btnAprobarTodasFc').addEventListener('click', aprobarTodasFc);
    if ($('btnDescargarFc')) $('btnDescargarFc').addEventListener('click', descargarFuentesCand);
    if ($('qFc')) $('qFc').addEventListener('input', pintarFuentesCand);
    if ($('fFcTipo')) $('fFcTipo').addEventListener('change', pintarFuentesCand);
    if ($('btnRecuperarTodasFc')) $('btnRecuperarTodasFc').addEventListener('click', function () {
      var de = fcDescartadas();
      if (!de.length) return;
      if (!window.confirm('¿Recuperar ' + de.length + ' fuente' + (de.length === 1 ? '' : 's') + ' descartada' + (de.length === 1 ? '' : 's') + '?')) return;
      guardar(CLAVE_FC_DESC, []);
      var rec = leer(CLAVE_FC_REC, []) || [];
      de.forEach(function (c) { var k = claveFc(c); if (rec.indexOf(k) === -1) rec.push(k); });
      guardar(CLAVE_FC_REC, rec);
      pintarFuentesCand(); pintarFcDescartadas();
    });
    if ($('btnPublicarFc')) $('btnPublicarFc').addEventListener('click', publicarFuentesCand);
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('.tab[data-tabfc]') : null;
      if (t) {
        var cual = t.getAttribute('data-tabfc');
        document.querySelectorAll('.tab[data-tabfc]').forEach(function (x) { x.classList.toggle('activo', x === t); });
        if ($('panelFc')) $('panelFc').hidden = cual !== 'pend';
        if ($('panelFcDesc')) $('panelFcDesc').hidden = cual !== 'desc';
        if (cual === 'desc') pintarFcDescartadas();
        return;
      }
      var a = ev.target && ev.target.closest ? ev.target.closest('[data-fc-aprobar]') : null;
      if (a) { aprobarFc(decodeURIComponent(a.getAttribute('data-fc-aprobar'))); return; }
      var d = ev.target && ev.target.closest ? ev.target.closest('[data-fc-descartar]') : null;
      if (d) { descartarFc(decodeURIComponent(d.getAttribute('data-fc-descartar'))); return; }
      var r = ev.target && ev.target.closest ? ev.target.closest('[data-fc-recuperar]') : null;
      if (r) { recuperarFc(decodeURIComponent(r.getAttribute('data-fc-recuperar'))); return; }
    });
    document.addEventListener('change', function (ev) {
      var sel = ev.target && ev.target.closest ? ev.target.closest('[data-tipo-fc]') : null;
      if (!sel) return;
      var clave = decodeURIComponent(sel.getAttribute('data-tipo-fc'));
      var nombre = clave.split('|')[1] || '';
      var g = tiposFc();
      g[nombre] = sel.value;
      guardar(CLAVE_FC_TIPOS, g);
    });
    cargarConfigGitHub();
    pintarAprobados();
    if ($('qRevisa')) $('qRevisa').addEventListener('input', pintarRevisa);
    if ($('fRevisaFuente')) $('fRevisaFuente').addEventListener('change', pintarRevisa);
    document.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('[data-aprobar]') : null;
      if (a) { aprobarPendiente(Number(a.getAttribute('data-aprobar'))); return; }
      var d = ev.target && ev.target.closest ? ev.target.closest('[data-descartar]') : null;
      if (d) { descartarPendiente(Number(d.getAttribute('data-descartar'))); ev.preventDefault(); return; }
      var q = ev.target && ev.target.closest ? ev.target.closest('[data-quitar-aprobado]') : null;
      if (q) { quitarAprobado(Number(q.getAttribute('data-quitar-aprobado'))); ev.preventDefault(); return; }
    });
    pintarRevisa();
    pintarDescartadas();
    pintarCandidatas();
    pintarCandDescartadas();
    pintarFuentesCand();
    pintarFcDescartadas();
    if ($('btnAvanzada')) $('btnAvanzada').addEventListener('click', function () {
      var caja = $('busquedaAvanzada');
      if (!caja) return;
      caja.hidden = !caja.hidden;
      $('btnAvanzada').textContent = caja.hidden ? 'Búsqueda avanzada con filtros' : 'Ocultar búsqueda avanzada';
    });
    document.querySelectorAll('.wz-check input[data-doc]').forEach(function (c) {
      c.addEventListener('change', function () {
        var g = leer(CLAVE_DOCS, {}) || {};
        g[c.getAttribute('data-doc')] = c.checked;
        guardar(CLAVE_DOCS, g);
      });
    });
    if ($('wzGuardarAlerta')) $('wzGuardarAlerta').addEventListener('click', guardarAlerta);
    document.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-borrar-alerta]') : null;
      if (!b) return;
      llamar('borrarAlertaBusqueda', [b.getAttribute('data-borrar-alerta')], function () { cargarAlertas(); }, function () {});
    });
    cargarAlertas();
    if ($('btnComparar')) $('btnComparar').addEventListener('click', compararSeleccion);
    if ($('btnExportarPDF')) $('btnExportarPDF').addEventListener('click', exportarPDF);
    if ($('btnExportarWord')) $('btnExportarWord').addEventListener('click', exportarWord);
    $('btnVaciarCorta').addEventListener('click', function () {
      guardar(CLAVE_CORTA, []);
      guardar(CLAVE_ESTADOS, {});
      pintarCorta();
      $('estadoCorta').textContent = 'Lista corta vaciada.';
    });

    // F7: calculadora reactiva
    ['cVuelo','cAloj','cManut','cTrans','cMatr','cOtros','cBeca','cDias'].forEach(function (id) {
      if ($(id)) $(id).addEventListener('input', calcularPresupuesto);
    });
    if ($('calcSalida')) calcularPresupuesto();

    // F6: expediente guardado en localStorage
    document.addEventListener('input', function (ev) {
      var c = ev.target;
      if (!c || !c.getAttribute || !c.getAttribute('data-campo')) return;
      var caja = c.closest('[data-exp]');
      if (!caja) return;
      var id = caja.getAttribute('data-exp');
      var datos = expedientes()[id] || {};
      datos[c.getAttribute('data-campo')] = (c.type === 'checkbox') ? c.checked : c.value;
      guardarExpediente(id, datos);
    });
    document.addEventListener('change', function (ev) {
      var c = ev.target;
      if (!c || !c.getAttribute || !c.getAttribute('data-campo')) return;
      var caja = c.closest('[data-exp]');
      if (!caja) return;
      var id = caja.getAttribute('data-exp');
      var datos = expedientes()[id] || {};
      datos[c.getAttribute('data-campo')] = (c.type === 'checkbox') ? c.checked : c.value;
      guardarExpediente(id, datos);
    });

    // F9: hoja inferior de filtros en movil
    function cerrarSheet() {
      if ($('panelFiltros')) $('panelFiltros').classList.remove('abierto');
      if ($('sheetFondo')) $('sheetFondo').hidden = true;
    }
    if ($('btnFiltros')) $('btnFiltros').addEventListener('click', function () {
      var abierto = $('panelFiltros').classList.toggle('abierto');
      if ($('sheetFondo')) $('sheetFondo').hidden = !abierto;
    });
    if ($('sheetFondo')) $('sheetFondo').addEventListener('click', cerrarSheet);
    document.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-pais-mapa]') : null;
      if (b) abrirPaisMapa(b.getAttribute('data-pais-mapa'));
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarSheet(); });

    if ($('sFicha')) $('sFicha').addEventListener('change', function () { cargarFichas(0); });
    if ($('fTemporada')) $('fTemporada').addEventListener('change', function () { cargarFichas(0); });
    if ($('fConDirectorio')) $('fConDirectorio').addEventListener('change', function () { cargarFichas(0); });
    var qf = $('qFuente'); if (qf) qf.addEventListener('input', pintarFuentes);
    if ($('pFuente')) $('pFuente').addEventListener('change', pintarFuentes);
    if ($('sFuente')) $('sFuente').addEventListener('change', pintarFuentes);
    if ($('tFuente')) $('tFuente').addEventListener('change', pintarFuentes);
    var qh = $('qHoja'); if (qh) qh.addEventListener('input', pintarHoja);
    var ph = $('pHoja'); if (ph) ph.addEventListener('change', pintarHoja);
    var qp = $('qPort'); if (qp) qp.addEventListener('input', pintarPortales);
    var gp = $('gPort'); if (gp) gp.addEventListener('change', pintarPortales);

    document.querySelectorAll('.chipE[data-tipo]').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('.chipE[data-tipo]').forEach(function (x) { x.classList.remove('activo'); });
        b.classList.add('activo');
        estado.tipoEntidad = b.getAttribute('data-tipo');
        pintarEntidades();
      });
    });

    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var b;
      if ((b = t.closest('[data-corta]'))) { alternarCorta(b.getAttribute('data-corta')); return; }
      if ((b = t.closest('[data-consulta]'))) {
        copiar(textoFicha(b.getAttribute('data-consulta')), null, 'Borrador de consulta copiado. Revísalo antes de enviarlo.');
        $('estadoCorta').textContent = 'Borrador de consulta copiado al portapapeles. No se ha enviado nada.';
        return;
      }
      if ((b = t.closest('[data-borrador]'))) {
        copiar(textoFicha(b.getAttribute('data-borrador')), null, 'Borrador copiado.');
        return;
      }
      if ((b = t.closest('[data-estado]'))) { cambiarEstado(b.getAttribute('data-ficha'), b.getAttribute('data-estado')); return; }
      if ((b = t.closest('[data-quitar]'))) { alternarCorta(b.getAttribute('data-quitar')); return; }
      if ((b = t.closest('[data-ver]'))) {
        var id = b.getAttribute('data-ver');
        var el = $('ficha-' + id);
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        else { $('qFicha').value = ''; cargarFichas(0); $('estadoFicha').textContent = 'Ficha en la lista; búscala por su nombre.'; }
        return;
      }
      if ((b = t.closest('.mas[data-mas="hoja"]'))) { estado.limHoja += 48; pintarHoja(); }
    });

    cargarMeta();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
