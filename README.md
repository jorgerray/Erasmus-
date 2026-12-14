# Buscador Erasmus+ FP · versión estática para GitHub Pages

Catálogo de cursos de formación y de entidades de acogida para job shadowing
Erasmus+, pensado para profesorado de Formación Profesional.

## Qué hay aquí

```
index.html                     la web completa (una sola página con vistas)
assets/datos.js                datos: 50 fuentes, 279 cursos, 130 fichas, 25 portales
assets/engine.js               motor de búsqueda portado de Apps Script
assets/app.js                  interfaz
assets/shim.js                 sustituye google.script.run por el motor local
fuente/Code.gs, Index.html, AppJs.html   origen (para reconstruir)
scripts/build.mjs              regenera assets/ e index.html desde fuente/
scripts/actualizar.mjs         comprueba enlaces y detecta cursos nuevos
.github/workflows/             ejecución diaria de la actualización
estado-actualizacion.json      último informe de la comprobación
```

## Publicar

1. Crea un repositorio (puede ser público o privado con Pages de pago).
2. Sube el contenido de esta carpeta a la raíz del repositorio.
3. En **Settings → Pages**, elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`.
4. En dos minutos estará en `https://TUUSUARIO.github.io/TUREPO/`.

No hace falta ningún servidor, ni claves, ni cuenta de Google.

## Qué funciona y qué no

Funciona todo en el navegador: buscador por tema y por competencia, filtros por
país, presupuesto y duración, fichas con evidencia, directorio con contactos,
mapa por país, comparador, calculadora de presupuesto, asistente de tres pasos,
expediente por entidad, exportar a PDF y Word, y modo claro y oscuro.

**La búsqueda en vivo de los catálogos ya no se hace al consultar.** El navegador
no puede pedir esas webs directamente (CORS), así que el catálogo se consolida
en `assets/datos.js` y la GitHub Action lo revisa cada día. Es la diferencia
principal frente a la versión de Apps Script.

## Actualizar los datos

- **Enlaces y cursos nuevos:** se hace solo con la Action diaria. También puedes
  lanzarla a mano en *Actions → Actualizar catálogo y enlaces → Run workflow*.
- **Cambios de contenido (fichas, fuentes, textos):** edita los archivos de
  `fuente/` y ejecuta:

```
node scripts/build.mjs       # requiere Node 20+ y Python 3
```

El informe de cada pasada queda en `estado-actualizacion.json`: cuántos enlaces
están vivos, bloqueados o rotos, y cuántos cursos nuevos se han añadido. Se
marcan como «detectado por la acción» para que no se confundan con los revisados
a mano.

## Criterios que aplica

- Un enlace con **403 no se marca como roto**: muchos servidores rechazan bots.
- Un enlace solo entra como curso nuevo si su dirección parece de curso y el
  título no es genérico; se deduplica por título y organizadora.
- Una ficha no es una plaza: el estado «Confirmado» es el registro del usuario.
- Los enlaces de alojamiento son búsquedas, no plazas ni precios verificados.

## Privacidad

La lista corta, los estados, el expediente y los avisos se guardan solo en
`localStorage` del navegador. No se envía nada a ningún servidor.

## Mapa

Usa Leaflet desde su CDN (unpkg). Si el CDN no carga, la sección muestra una
lista de países que funciona igual.
