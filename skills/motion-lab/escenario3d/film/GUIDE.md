# escenario3d: cómo hacer el video

Un escenario 3D fijo (piso de rejilla en perspectiva, rayos de luz, polvo) donde entran **piezas**: una pila de discos, números con volumen y tarjetas inclinadas. Sirve para listas: «7 cosas que…», «5 pasos para…», «3 errores de…».

Editas **dos archivos**: `lines.json` (lo que se dice) y `film.html` (lo que se ve). En `film.html` las escenas son **sólo datos**: no se escribe animación.

## Pasos
1. Guion en `lines.json`: `[{"id","text","say"}]`. `text` = subtítulo literal. `say` = lo mismo escrito para la voz: números y siglas con letras («160» → «ciento sesenta»).
2. En `film.html`: `COLORS`, `stage({ kind, icon })` y las escenas. Cada `scene("id", {…})` usa el renglón con su mismo id.
3. `node tools/build.mjs --check` revisa en un segundo. Si falla, dice qué y en qué escena: arréglalo y repite.
4. `node tools/build.mjs` arma `index.html`, `audio.m4a` y `film.json`. Requiere `voice/<id>.wav` de cada renglón (la pone Studio).

## Estructura (siempre en este orden)
1. **Portada** `type: "stack"`: la pregunta sola y grande en el cuadro 0; luego cae un disco y se abre la pila con todos los puntos de la lista.
2. **Por cada punto de la lista** (2 a 9): una escena `type: "number"` (su tarjeta «#N» con nombre) y luego **una o dos** escenas de demostración de cualquier tipo de la tabla.
3. **Resumen** `type: "orbit"`: todos los puntos giran alrededor de un centro cuyo texto cambia.
4. **Cierre** `type: "cta"`: tarjeta clara con la invitación y el botón.

Los `n` de las escenas `number` van seguidos desde 1. Para agregar un punto: una escena `number` con el `n` que sigue, su demostración y sus renglones en `lines.json`; la pila, los cuadritos de avance y la órbita se acomodan solos. Para quitarlo: borra sus escenas y sus renglones y recorre los `n`.

## Guion
- La portada abre con una **pregunta directa** sobre la situación real de quien mira, de 10 palabras o menos. Prohibido «Tu X ya hace Y».
- El renglón de cada `number` es corto: «La primera: captura de pedidos.» (3 a 6 palabras).
- Cada demostración: una o dos frases completas que se entienden solas (8 a 18 palabras).
- **Nunca inventes** precios, cifras, fechas, direcciones ni promesas. Si no te lo dijeron, no va.
- El cierre lleva verbo y a dónde ir: «Crea tu propio Agente de IA en ghosty.studio».

## Tipos de escena y sus datos
Todas aceptan: `label` (nombre en la lista de escenas) · `accent: ["palabra"]` palabras del subtítulo que se quedan en color · `captions: false` · `enter`: `streak` (franja diagonal), `iris` (círculo que crece), `paper` (sube la hoja clara). Si no pones `enter`, cada tipo trae la suya.

| type | qué se ve | datos |
|---|---|---|
| `stack` | portada + pila de discos con los nombres | `hook` (la pregunta), `accent` (final de la pregunta, en color), `sticker` (etiqueta inclinada, ≤ 16 letras), `tag` (línea bajo la pila) |
| `number` | círculo con icono, «#N» con volumen y rayos, nombre | `n`, `name` (≤ 26 letras), `short` (1 palabra, para la órbita), `icon` opcional |
| `browser` | ventana inclinada con un formulario que se llena solo, cursor y sello | `url`, `title`, `fields: [[etiqueta, valor]]` (1–2), `button`, `done`, `stamp` (≤ 9 letras), `note` |
| `timeline` | línea de 3 momentos + tarjeta de memoria + renglón tachado | `points` (3), `title`, `checks` (1–3), `beforeTitle`, `before` |
| `counter` | número que sube y piso de cuadritos que se encienden | `count` (1–400), `unit`, `from`, `to` |
| `docs` | 3 hojas que se unen en una tarjeta de conclusiones | `files` (3), `title`, `points` (1–3) |
| `shield` | escudo + lista de permitido / bloqueado | `who`, `yes`, `no`, `rules: [[acción, true|false]]` (2–4) |
| `panels` | dos tarjetas inclinadas lado a lado | `left: { title, rows }`, `right: { title, rows }` (2–4 renglones) |
| `layers` | capas apiladas en perspectiva + lista de archivos + frase | `top`, `layers`, `title`, `files` (2–6), `says` |
| `bars` | barras de avance que corren a la vez | `rows: [[clave, nombre]]` (2–4), `chip`, `from`, `to` |
| `diagram` | diagrama: arriba → centro → 3 ramas → final | `top`, `mid`, `nodes` (3), `end`, `note` |
| `orbit` | los puntos de la lista giran alrededor de un centro | `center` (1–3 textos de ≤ 2 palabras por renglón), `tags` (3 etiquetas) |
| `cta` | tarjeta clara con producto y botón | `question` (2 renglones con `\n`), `accent`, `sub`, `name`, `url`, `about`, `stats: [[valor, etiqueta]]` (3), `button` |

`stage({ kind, icon })`: `kind` es cómo se llama cada punto en la barra de arriba («tarea», «paso», «error»); `icon` el del círculo: `spark`, `bolt`, `chat`, `gear`, `heart`, `store`, `check`.

## Tiempos
No se escriben segundos. Cada escena dura lo que su voz y se queda **quieta y completa al menos 2.5 s** antes de la cortinilla. Lo que aparece dentro (campos, palomitas, barras) se reparte solo a lo largo de la frase.

## Formato
Arriba de `film.html` va `format("vertical")`, `"square"` o `"wide"`. Las escenas son datos, así que **sólo cambia esa línea**: el motor acomoda título, tarjetas, avance y subtítulos en cada lienzo. Nada más se toca.
- `wide` va en dos columnas: a la izquierda el «#N», el nombre del punto y el subtítulo; a la derecha la demostración, más grande. La tarjeta del número va sola al centro y el cierre pone la pregunta a la izquierda y la tarjeta a la derecha.
- En `wide` el nombre de cada punto (`name`) se lee mejor en 3 palabras o menos.

## Colores
`COLORS` trae los 12 del video. Para otra marca cambia `main` (el que brilla), `mid` y `low` (dos tonos más oscuros del mismo color), y `night`, `deep`, `line` (fondos casi negros con un poco de ese color). `paper`, `dark`, `link` y `warm` son del cierre claro.

## Reglas
- Sólo se cambian datos: textos, listas, colores, orden y cantidad de escenas. No se escribe HTML ni animación en `film.html`.
- Textos cortos, del largo de los del ejemplo: si algo no cabe, recorta el texto, no la letra.
- Sin fotos ni logotipos de terceros: todo se dibuja.

## Canción
Si la persona quiere una canción en vez de la música del estilo, guárdala como `assets/musica.mp3` (de la galería: `media {id, name: "musica"}`; propia: `music {style, name: "musica"}`). Suena ésa en todo el video, en bucle si es corta y más bajita bajo la voz; los efectos siguen. Para volver a la música del estilo, bórrala.
