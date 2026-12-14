/* Sustituye a google.script.run cuando la web no corre en Apps Script.
   Todo se resuelve en el navegador con window.MOTOR y localStorage. */
(function () {
  'use strict';
  var CLAVE_ALERTAS = 'erasmus-alertas';
  var CLAVE_ENLACES = 'erasmus-enlaces';

  function alertas() {
    try { return JSON.parse(localStorage.getItem(CLAVE_ALERTAS) || '[]') || []; } catch (e) { return []; }
  }
  function guardarAlertas(l) {
    try { localStorage.setItem(CLAVE_ALERTAS, JSON.stringify(l)); } catch (e) {}
  }

  var API = {
    getMeta: function () {
      return window.MOTOR.getMeta();
    },
    getFichas: function (f) {
      return window.MOTOR.getFichas(f);
    },
    getFichasPorIds: function (ids) {
      return window.MOTOR.getFichasPorIds(ids);
    },
    buscarCursos: function (q, f) {
      return window.MOTOR.buscarCursos(q, f);
    },
    buscarPorCompetencias: function (q, f) {
      return window.MOTOR.buscarPorCompetencias(q, f);
    },
    estadoVigilado: function () {
      return {};
    },
    getAlertas: function () {
      return alertas();
    },
    guardarAlertaBusqueda: function (a) {
      a = a || {};
      if (!a.email || a.email.indexOf('@') < 1) throw new Error('Correo no válido.');
      var l = alertas();
      var nueva = {
        id: 'al_' + Date.now(),
        modalidad: a.modalidad || 'todos',
        tema: a.tema || 'todos',
        pais: a.pais || 'todos',
        email: a.email,
        creada: new Date().toISOString()
      };
      l.push(nueva); guardarAlertas(l);
      return nueva;
    },
    borrarAlertaBusqueda: function (id) {
      guardarAlertas(alertas().filter(function (x) { return x.id !== id; }));
      return true;
    },
    comprobarEnlaces: function () {
      try { return JSON.parse(localStorage.getItem(CLAVE_ENLACES) || '{}') || {}; } catch (e) { return {}; }
    },
    setAvisos: function () { return []; }
  };

  function make(cb, fallo) {
    return new Proxy({}, {
      get: function (t, k) {
        if (k === 'withSuccessHandler') return function (f) { return make(f, fallo); };
        if (k === 'withFailureHandler') return function (f) { return make(cb, f); };
        if (typeof k !== 'string' || k === 'then') return undefined;
        return function () {
          var args = Array.prototype.slice.call(arguments);
          setTimeout(function () {
            try {
              var r = API[k] ? API[k].apply(null, args) : undefined;
              if (cb) cb(r);
            } catch (e) {
              if (fallo) fallo(e);
              else if (window.console) console.error(k + ': ' + e.message);
            }
          }, 0);
        };
      }
    });
  }

  if (typeof window.google === 'undefined') window.google = {};
  if (!window.google.script) window.google.script = {};
  window.google.script.run = make(null, null);
})();
