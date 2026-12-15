/* Vuelca los datos de Code.gs a datos.json, sin necesitar Google Apps Script. */
const fs = require('fs');
const ruta = process.argv[2] || 'fuente/Code.gs';
const c = fs.readFileSync(ruta, 'utf8');

global.PropertiesService = { getScriptProperties: () => ({ getProperty: () => null, setProperty: () => {}, deleteProperty: () => {} }) };
global.UrlFetchApp = { fetch: () => ({ getResponseCode: () => 200, getContentText: () => '', getHeaders: () => ({}) }), fetchAll: () => [] };
global.CacheService = { getScriptCache: () => ({ get: () => null, put: () => {} }) };
global.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) };
global.ScriptApp = { getProjectTriggers: () => [], deleteTrigger: () => {}, newTrigger: () => ({ timeBased: () => ({ everyDays: () => ({ atHour: () => ({ create: () => {} }) }) }) }) };
global.MailApp = { sendEmail: () => {} };
global.Utilities = { formatDate: () => '' };

eval(c);

const out = {
  ENTIDADES, PORTALES, FUENTES, HOJA, COMPETENCIAS, FICHAS, TEMAS_CURSO, DOSIERES,
  AYUDA_OFICIAL: typeof AYUDA_OFICIAL !== 'undefined' ? AYUDA_OFICIAL : '',
  AVISOS: [],
  generado: new Date().toISOString()
};
fs.writeFileSync('datos.json', JSON.stringify(out));
console.log('datos.json:', 'fuentes=' + FUENTES.length, 'hoja=' + HOJA.length, 'fichas=' + FICHAS.length, 'dosieres=' + DOSIERES.length);
