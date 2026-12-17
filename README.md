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
scripts/rastreador.mjs         cola de revisión de cursos nuevos
scripts/candidatas.mjs         entidades candidatas (institutos, universidades…)
scripts/fuentes-candidatas.mjs  fuentes candidatas (dominios nuevos con oferta)
scripts/fuentes-lib.mjs        utilidades comunes (red, títulos, API, sitemaps)
scripts/serp-fuentes.mjs       búsqueda web de fuentes (SerpApi, lunes)
scripts/llm-fuentes.mjs        filtro de IA (Gemini) de dominios dudosos
scripts/incorporar-aprobadas.mjs  mete en datos.js lo aprobado desde la web
scripts/publicar-js.mjs        pasa los JSON de los rastreadores a assets/*.js
scripts/resumen-semanal.mjs    resumen de los lunes por correo
scripts/smtp.mjs               envío SMTP sin dependencias
.github/workflows/             ejecución diaria de la actualización
estado-actualizacion.json      último informe de la comprobación
estado-correo.json             último intento de envío del resumen
candidatas.json                entidades candidatas detectadas (sin aprobar)
```

## Publicar

1. Crea un repositorio (puede ser público o privado con Pages de pago).
2. Sube el contenido de esta carpeta a la raíz del repositorio.
3. En **Settings → Pages**, elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`.
4. En dos minutos estará en `https://TUUSUARIO.github.io/TUREPO/`.

No hace falta ningún servidor, ni claves, ni cuenta de Google.

Para recibir el resumen semanal por correo hay que crear tres secretos (ver más abajo). Para la búsqueda web (SerpApi) hace falta un cuarto: `SERPAPI_KEY`.
Sin ellos, la web funciona igual y el correo simplemente no se envía.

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

Leaflet va **autohospedado** en `assets/leaflet/`, no se carga de ningún CDN: así
no hay peticiones a terceros ni dependencia de que unpkg siga sirviendo la versión.
Si el mapa no se dibuja, la sección muestra una lista de países que funciona igual.

## Rastreador y cola de revisión

`scripts/rastreador.mjs` recorre cada día las fuentes que publican API de WordPress,
detecta cursos que **no están** en el catálogo y los deja en `revisar.json` como
pendientes. **No los publica**: en la web aparecen en *Revisión y aprobados* → «Revisión de lo detectado»,
donde se aprueban («Añadir al catálogo») o se descartan.

- Apruebas/descartas en tu navegador; se guarda en `localStorage`.
- Para que el catálogo crezca de verdad, exporta los aprobados y pásalos a `fuente/Code.gs`.
- Cada ejecución escribe `rastreo-informe.json` con el estado por fuente.
- Las fuentes que bloquean bots (403) o no responden quedan fuera solas.

Fuentes con API fiable hoy (17): erasmuslearn, learning, cultivating, croatia, pms,
ntredu, englishmatters, azureducation, frenchnormandy, erasmusireland, edustay,
iberico, idec, buinho, futurelearning, atlas, lyonbleu.

### De aprobado a publicado, sin tocar código

1. En «Revisión de lo detectado» apruebas los cursos que encajan.
2. En «Cursos detectados y aprobados» pulsas **Descargar aprobados**: obtienes `aprobados.json`.
3. Subes `aprobados.json` a la raíz del repositorio y haces commit.
4. El build lo lee y publica los cursos en esa sección, separados del listado del IES VP.
   La GitHub Action también reconstruye y guarda `assets/aprobados.js`.

Los aprobados se guardan en el navegador; el JSON es la única forma de que pasen al sitio publicado.

## Resumen semanal por correo

El rastreo sigue siendo **diario** (mantiene fresca la cola y comprueba los enlaces),
pero el correo sale **solo los lunes por la mañana**: qué cursos nuevos han aparecido,
cuántos quedan por revisar y cuántos has aprobado, con un enlace directo a la revisión.

### Activarlo (una sola vez)

1. En la cuenta desde la que quieras enviar (por ejemplo tu Gmail), activa la
   verificación en dos pasos y crea una **contraseña de aplicación** de 16 caracteres.
   No sirve la contraseña normal de la cuenta.
2. En el repositorio: **Settings → Secrets and variables → Actions → New repository secret**.
   Crea estos tres:

   | Secreto | Contenido | Ejemplo |
   |---|---|---|
   | `MAIL_USER` | cuenta de envío | `jrgmartn@gmail.com` |
   | `MAIL_PASS` | contraseña de aplicación (16 caracteres) | `abcd efgh ijkl mnop` |
   | `MAIL_TO` | destinatarios, separados por comas | `jrgmartn@gmail.com` |

3. No hay que tocar el workflow: el paso detecta los secretos y se activa solo.
   Para probarlo sin esperar al lunes: *Actions → Actualizar catálogo y enlaces →
   Run workflow*.

`MAIL_TO` es opcional: si falta, se envía a `jrgmartn@gmail.com`.

### Si algo va mal

- **El correo no llega pero la Action sale en verde:** mira `estado-correo.json`.
  Ahí queda la fecha del último intento, el motivo y, si falló, el error de SMTP.
- **El correo falla y el catálogo sí se actualiza:** es a propósito. Un problema de
  correo no debe impedir que la web se actualice, así que el fallo se registra y el
  trabajo termina bien.
- **Sin secretos:** el paso se salta y no se envía nada. No hay riesgo de que la
  Action quede en rojo cada lunes por esto.

## Entidades candidatas

Además de cursos, el rastreador busca **entidades de acogida** que no estén ya en el
directorio: institutos, universidades, organizadoras e intermediarias. Aparecen en
*Revisión y aprobados → Entidades candidatas*.

### De dónde salen (y de dónde no)

Solo de páginas que ya conocemos, con tres vías:

1. **Datos estructurados** de la página de curso (`provider`, `organizer`,
   `parentOrganization`): la fuente más fiable.
2. **Texto**: «organised by X», «delivered by X», «in partnership with X»…
3. **Enlaces a socios** desde las páginas de curso y desde las páginas
   `/partners`, `/about`, `/networks` de cada organizadora.

**No** se inventa nada: no se adivinan dominios ni se busca en directorios
externos. Se probó a sacar entidades de los enlaces salientes de las webs y de
los agregadores de cursos, y el resultado era turismo, reservas y proveedores de
software; por eso el filtro es estricto: **el nombre debe tener forma institucional**
(College, University, Institute, School, Academy, ETB, Istituto, Lycée, Foundation,
GmbH, S.L.…). Lo que no la tiene se descarta aunque parezca una organización.

### Qué trae cada candidata y qué no

| Campo | ¿Automático? |
|---|---|
`nombre`, `web`, `dominio` | Sí |
`estado_http` y `<title>` reales | Sí, se comprueba al detectarla |
`país` | Solo si lo dice el dominio o el nombre (nunca por el texto: atribuyó Croacia a una escuela de Burdeos) |
`tipo` sugerido | Sí, por palabras del nombre; **se cambia en la ficha** |
`oid`, `contacto` | **Nunca**: van vacíos a propósito |

Un OID inventado o un correo equivocado en una solicitud Erasmus es peor que un
campo vacío. Esos dos los rellena una persona con la web de la entidad delante.

### Flujo

1. Revisas la lista y, en cada ficha, confirmas o cambias el **tipo**.
2. **Añadir al directorio** (o *Añadir todas las que se ven*, que respeta el filtro).
   Sin tipo no entra: el botón avisa y no la añade.
3. **Publicar candidatas** (con el token que ya usas en «Cursos detectados y
   aprobados») o **Descargar candidatas aprobadas** y subir el JSON.
4. El build reconstruye: la entidad pasa al directorio con su nota de procedencia
   y «Faltan OID y contacto». Los descartes quedan en `candidatas-descartadas.json`
   y no se vuelven a proponer.

Un descarte es definitivo también para las ejecuciones siguientes: el rastreador
lee `candidatas-descartadas.json` y no vuelve a proponer lo que ya descartaste.

## Fuentes candidatas (desde 2026-12-16)

`scripts/fuentes-candidatas.mjs` recorre las webs de las entidades del
directorio y las de las fuentes aprobadas, sigue los enlaces de cursos, socios
y Erasmus+ y propone como **fuente candidata** todo dominio externo que parezca
un proveedor de formación para docentes y no esté ya en FUENTES. Aparecen en
*Revisión y aprobados → Fuentes candidatas*.

Cada candidata trae nombre, base, web, dominio, país (solo si lo dice el
dominio), tipo sugerido (organizadora o intermediaria), estado HTTP, título
real, de qué página salió (evidencia) y si su web tiene **API de WordPress**
(`eps`, p. ej. `pages` o `posts`), que es lo que permite al catálogo diario
descargar sus cursos.

Al añadirla y publicar (`fuentes-candidatas-aprobadas.json`), la Action la
mete en `FUENTES` con id `fc-…` y el catálogo empieza a recorrerla. Los
descartes van a `fuentes-candidatas-descartadas.json` y no se vuelven a
proponer; la cola conserva entre ejecuciones lo que aún no has decidido.

### Tres vías para llegar a dominios nuevos (2026-12-16)

| Vía | Script | Qué hace |
|---|---|---|
| Enlaces de las webs conocidas | `fuentes-candidatas.mjs` | Portada + 2 páginas internas de cada entidad/fuente |
| **Sitemaps** | `fuentes-candidatas.mjs` | Lee `robots.txt`, `sitemap.xml`, `sitemap_index.xml` y `wp-sitemap.xml` de cada web y añade hasta 2 páginas de cursos, movilidad o socios que la portada no enlaza (`MAX_SITEMAP`, 2 por defecto). En el primer lote: 12 páginas extra de 8 webs |
| **Búsqueda web (SerpApi)** | `serp-fuentes.mjs` | Pregunta a Google (vía SerpApi) por proveedores de formación y anfitriones de job shadowing. Rota 12 consultas en inglés por turnos (`SERP_MAX`, 4 por ejecución) y pasa la misma verificación que el rastreador. Solo corre los lunes y con `SERPAPI_KEY`; sin la clave se salta |

La búsqueda web **nunca publica**: deja lo que encuentra en la misma cola
`fuentes-candidatas.json` (evidencia: `búsqueda web «consulta» · «título»`).
Cuida la cuota: 4 consultas los lunes ≈ 17 al mes. Con `workflow_dispatch`
se puede lanzar a mano cualquier día (`SERPAPI_KEY` como secreto del repositorio).

El detector de API de WordPress ahora usa el `rest_base` del tipo (post → posts,
page → pages) y descarta tipos de plugins y temas (cookies `rcb-*`, `avada_*`,
`elementor`, `faq`…). Primera pasada de SerpApi: 2 consultas → 8 resultados →
4 dominios → 1 candidata (The IBD Partnership Group, api posts+pages).

### Filtro de IA (Gemini): los dominios que el patrón no reconoce (2026-12-16)

El filtro por palabras clave descarta webs válidas cuyo título no dice
«courses», «training» ni «erasmus» (p. ej. VisitEDUfinn). Los dos rastreadores
guardan ahora esos dominios con señal débil en `fuentes-dudosas.json`.

`scripts/llm-fuentes.mjs` lee la portada de cada dudoso (título + 900 caracteres
de texto visible), pregunta a **Gemini** (nivel gratuito, sin tarjeta; secreto
`GEMINI_API_KEY`) si es un proveedor de formación para profesorado, un anfitrión
de job shadowing o una intermediaria, y **solo promueve** lo que confirma como
útil (`evidencia: filtro IA (Gemini): …`, `origen: llm`). Cada dominio se
pregunta una vez (historial en `llm-informe.json`, acotado a 3 000). Tope diario
`GEMINI_MAX` (8 dominios = 2 peticiones). El modelo se elige solo de la lista
de la clave, ordenados por versión (probado: `gemini-3.5-flash-lite`) y con
respaldo si uno falla o está retirado (`GEMINI_MODEL` lo fuerza); sin clave,
el paso se salta. Prueba real (16-12-2026): `visitedufinn.com` y
`spain-internship.com`, descartados por el patrón, → 2 candidatas promovidas
con tipo y país; en el simulador: 4 → 2 promovidas, 2 rechazadas.
En el nivel gratuito Google puede usar el texto enviado para mejorar sus
productos: solo se envían páginas públicas.

### Otras claves API: veredicto (16-12-2026)

- **Gemini (Google AI Studio)**: sí. Nivel gratuito permanente (modelos Flash /
  Flash-Lite), sin tarjeta; límites por proyecto (ver panel de AI Studio).
- **OpenAI / ChatGPT API**: no hay nivel gratuito; prepago desde ~5 $ y solo
  suscriptores Pro/Business reciben créditos API. No compensa para esto.
- **SearchApi.io (`SEARCHAPI_KEY`)**: 100 búsquedas gratis **una sola vez**
  (luego desde 40 $/mes). SerpApi ya cubre con tus cuentas: no es prioritario.

### Qué escribe la Action además

La Action no corre `build.mjs` (necesita Python y `fuente/`), así que dos
scripts nuevos cierran el circuito:

- `scripts/incorporar-aprobadas.mjs`: pasa a `assets/datos.js` las entidades y
  fuentes aprobadas. Es idempotente.
- `scripts/publicar-js.mjs`: pasa los JSON (`revisar.json`, `candidatas.json`,
  `fuentes-candidatas.json`, `descartados.json`…) a los `assets/*.js` que lee
  la web. Antes de esto, los JSON se actualizaban pero la web seguía leyendo
  los JS antiguos hasta un build local.

Publicar desde la web (`aprobados.json`, `candidatas-*.json`,
`fuentes-candidatas-*.json`) dispara la Action por `push`.

## Países del programa: Reino Unido y Suiza desde 2027

Comprobado el 2026-12-15 en la página de la Comisión sobre la ampliación de
Erasmus+ 2027:

- **Reino Unido** vuelve al programa con una **asociación** (no como Estado
  miembro): entra en 2027, con la universidad y la FP incluidas.
- **Suiza** también entra en 2027, con **movilidades de largo plazo** y
  **asociaciones de cooperación**; las de corto plazo quedan fuera al principio.
- Eso deja el programa en unos **35 países participantes**, de los que 8 no son
  de la UE (Islandia, Liechtenstein, Macedonia del Norte, Noruega, Serbia,
  Turquía, más Reino Unido y Suiza).

Para el buscador: la ficha de GOV.UK sigue sin descripción a propósito, y las
entidades británicas y suizas se pueden añadir al directorio sin cambiar nada.
El OID y las condiciones de cada convocatoria hay que confirmarlos con la
agencia nacional cuando publiquen las bases de 2027.

## Catálogo consolidado (desde 2026-12-15)

`scripts/catalogo.mjs` descarga cada día el catálogo de las fuentes que
publican API de WordPress (`/wp-json/wp/v2/{pages|posts|product|event|curso}`)
y escribe `catalogo.json`. `scripts/build.mjs` lo fusiona en `HOJA`, de forma
que la búsqueda de la web recorre **el catálogo completo** y no solo la hoja
del centro. Sin ese paso, reejecutar el build borraba los cursos detectados y
la búsqueda se quedaba con los 159 del IES.

Hallazgo al medirlo: los catálogos de formación docente **no tienen cursos de
CNC, soldadura, mecanizado ni metrología** (0 coincidencias en 487 títulos).
Esos contenidos están en el job shadowing de institutos de FP y empresas, no en
los cursos Erasmus+ de profesorado; la web lo dice en el aviso de «sin
resultados» y ofrece los temas que sí existen con su recuento.

## Fuentes de entidades y webs que bloquean

`datos-extra.json` guarda las entidades y fuentes verificadas por HTTP, y las
**semillas** que recorre el rastreador de candidatas (páginas de job shadowing
y de socios).

No se pueden leer de forma automática, comprobado el 2026-12-15:

- `school-education.ec.europa.eu` (Partner Search de ESEP): **HTTP 403** a
  cualquier bot. Se enlaza para que el usuario la abra a mano.
- `erasmustrainingcourses.com`: alterna 200 y bloqueo por IP; no se usa como
  fuente automática.

Sí responden y están en las semillas: `shipcon.eu.com`, `mobilityfriends.org`,
`promimpresa.eu`, `infoleducation.com`, `smallcodes.com`, `lexema.net`,
`projectedu.eu`, `akmi-international.com`, `erasmus-croatia.com`,
`piktalent.com`, `dcas.ie`, `evbb.eu/members/` y los contactos Erasmus+ de la
Comisión.

## Iconos y marcadores de Safari (desde 2026-12-15)

Safari no mostraba el icono en Favoritos. Motivo: los iconos vivían solo en
`assets/` y Safari pide `/favicon.ico` en la raíz del sitio; además ignora
`sizes="any"` y **no admite SVG** como icono de marcador.

Ahora `favicon.ico`, `favicon-16.png`, `favicon-32.png`, `favicon.svg` y
`apple-touch-icon.png` están también en la raíz, y el `<head>` los declara con
tipo explícito, más `site.webmanifest` con 192/512/180 px. El build los copia
en cada reconstrucción.

Aun así, Safari guarda el icono en el marcador **cuando lo creas**: si lo
añadiste antes, hay que borrarlo y volver a añadirlo (o vaciar la caché) para
ver el icono nuevo. Y en macOS, Safari → Ajustes → Favoritos debe tener marcada
la opción de mostrar iconos de sitios web.

## Reino Unido y Suiza (16-12-2026)

Desde el 1 de enero de 2027 Reino Unido y Suiza son países asociados de
Erasmus+ 2027 (35 países en total). La web lo muestra en:

- **Filtros y desplegables**: `paises` y `paisesFichas` del motor y
  `conPaises2027()` del JS añaden siempre «Reino Unido» y «Suiza» a todos
  los selectores de país; `PAISES_SOCIO` los incluye para socios y atajos.
- **Directorio**: 43 entidades verificadas más (21 UK: colleges de FP,
  y 22 CH: escuelas profesionales y universidades). En `datos-extra.json`.
- **Portales**: agencia nacional UK, Movetia, AoC, convocatoria 2027 y
  nota del SEPIE.
- **Aviso**: el banner de cabecera muestra el aviso del tablón (leído de
  `AVISOS` en `datos.js`; en Apps Script, de `setAvisos`).
- **Plazos 2027**: movilidad KA1 de FP, escuelas, adultos y educación
  superior: 18 de febrero de 2027; asociaciones: 9 de marzo de 2027.

## Publicar con token en Job shadowing

El bloque «Publicar directamente en GitHub» existe ahora en dos sitios:
«Cursos detectados y aprobados» (ids sin sufijo: `ghToken`, `ghRepo`,
`btnPublicar`, `publicaEstado`) y «Entidades candidatas» (ids con sufijo
`J`: `ghTokenJ`, `ghRepoJ`, `btnPublicarJ`, `publicaEstadoJ`). Comparten
el mismo token (`erasmus-gh-token`) y repositorio. En Cursos se quitó el
bloque antiguo de descarga de `aprobados.json` y los cuatro pasos.

## Frescura, enlaces compartidos y cuota (17-12-2026)

- **Pie con fechas:** `#pieVersion` muestra «· Buscador Erasmus+ FP · Datos del
  DD/MM/AAAA · enlaces comprobados el DD/MM/AAAA». Si los datos tienen más de 7
  días o los enlaces más de 14, añade «aviso: datos de hace N días» en ámbar
  (`#pieVersion.pie-aviso`) para que se note que la Action se ha parado
  (`pintarFrescura()` en AppJs).
- **Cuenta atrás del plazo:** un aviso de `datos-extra.json` puede llevar
  `"plazo": "2027-02-18"`; el banner añade «Quedan 64 días para el plazo
  (18/02/2027).» (`textoPlazo`).
- **Copiar enlace de esta búsqueda:** botón junto a Buscar
  (`#btnCompartirBusqueda` → `enlaceBusqueda()`). El enlace lleva los filtros en
  el hash: `#/cursos?q=CLIL&pais=Irlanda&tema=ia,clil&comp=…&idioma=…&fechas=…&
  temporada=…&presup=…&encaje=…&orden=…&duracion=…&tope=…&desconocidos=0`. Al
  abrirlo, `aplicarEnlaceCompartido()` pone los filtros y lanza `buscar()`.
- **Compartir mis seleccionados:** botón en «2 · Mis seleccionados»
  (`#btnCompartirSeleccion`); enlace `#/shadowing?sel=<base64url(ids)>`. Quien
  lo abre ve `#panelCompartido` («Selección compartida · N fichas») y «Añadir a
  mis seleccionados» suma las que quepan (máximo 4) a `erasmus-corta-v3`.
  `getFichasPorIds` lee las fichas del catálogo (ids filtrados por expresión).
- **Cuota mensual:** `scripts/serp-fuentes.mjs` suma sus consultas a
  `cuota.json` (`serpapi`) y `scripts/llm-fuentes.mjs` los dominios enviados a
  Gemini (`gemini`), con `mes: 'YYYY-MM'` (se reinicia al cambiar de mes). El
  correo semanal muestra «Cuota del mes: SerpApi N consultas · Gemini M
  dominios revisados». La Action lo guarda en el repo.
- **Correo no repetido:** `resumen-semanal.mjs` guarda `ultimoEnviado` en
  `estado-correo.json`; si el último envío cae en la misma semana (lunes-domingo),
  no se repite. Para forzar: `FORZAR_CORREO=1`.
- **Workflow a prueba de fallos:** los pasos de recolección llevan
  `continue-on-error: true` y «Guardar cambios» lleva `if: always()`: si falla
  una fuente, un paso o el correo, la Action sigue y guarda lo que haya.
- **Guardián del catálogo:** `catalogo.mjs` suma lo nuevo a lo anterior (ya no
  se vacía cuando todo está en la hoja) y, si hoy ve menos de la mitad de
  cursos que ayer (hallados), conserva el catálogo anterior y lo anota en
  `catalogo-informe.json` (`conservado`).
- **Un 200 no basta:** `actualizar.mjs` mira el contenido del enlace; si la
  página está vacía, aparcada o es un soft-404, o no menciona a la entidad ni a
  formación/ Erasmus (términos en varios idiomas), el estado pasa a `dudoso`
  («responde sin señal»), nunca a `ok` ni a roto. Un 403/429 sigue siendo
  `blocked`.
