// Convierte aprobados.json en assets/aprobados.js sin depender de build.mjs
// (que necesita Python y la carpeta fuente/, que no están en el repositorio).
import fs from 'node:fs';

const RUTA = 'aprobados.json';
const SALIDA = 'assets/aprobados.js';
let cursos = [];

if (fs.existsSync(RUTA)) {
  try {
    const a = JSON.parse(fs.readFileSync(RUTA, 'utf8'));
    cursos = Array.isArray(a) ? a : (a.cursos || []);
    cursos = cursos.filter(c => c && c.titulo && c.url);
  } catch (e) {
    console.error('aprobados.json no es JSON válido:', e.message);
    process.exit(1);
  }
}

fs.writeFileSync(SALIDA, 'window.APROBADOS = ' + JSON.stringify({ cursos }) + ';\n');
console.log(`${SALIDA}: ${cursos.length} aprobados`);
