# trailer: cómo hacer el video

Tráiler vertical de 25 a 45 s para estrenar o presentar algo: una app, un producto, un servicio, un local. Va con música y texto grande, **sin voz**. Todo cae solo en el golpe de la música.

Editas **un archivo**: `film.html`. Arriba `COLORS` e `icons`; abajo las escenas. Cada escena es un bloque `scene("id", { type, label, … })` que empieza en la orilla del renglón. Quita, mueve, duplica o agrega bloques completos: los tiempos, la música y los efectos se acomodan solos.

## Pasos
1. Cambia `COLORS` a los del negocio y **todas** las escenas. No dejes nada del ejemplo (la cafetería, la taza, el grano).
2. `node tools/build.mjs --check` revisa en un segundo y dice qué falta y en qué renglón.
3. `look` y míralo como lo vería un cliente.

## Guion
- 7 a 10 escenas, una idea por escena. La primera es `portada` y la última `cierre`.
- La portada dice la noticia completa en 2 o 3 renglones cortos: «Pide tu café / desde tu / celular». Se entiende sola: es la miniatura.
- Frases completas y concretas, de tú. **Nunca inventes** precios, cifras, fechas, tiendas, funciones ni promesas. «Descárgala» sólo si de verdad hay app; si no, el botón dice lo que sí se puede: «Escríbenos», «Aparta», «Visítanos».
- No uses todos los tipos: escoge los que cuenten algo de ESE negocio. No repitas un tipo dos veces seguidas.

## Tipos de escena
| type | qué se ve | qué lleva |
|---|---|---|
| `portada` | el gancho completo sobre luz | `lines` (2–4, máx. 18 letras) |
| `telefono` | un teléfono 3D con tu pantalla | `screen`, `move`: `"canto"` (de lado a frente), `"giro"` (da la vuelta) o `"frente"`; `title` opcional (1–2 renglones) |
| `palabra` | una o dos palabras enormes | `lines` (1–3, máx. 16 letras), `look`: `"letras"`, `"luz"` (texto con degradado) o `"pleno"` (fondo de color) |
| `tambor` | «Pide tu…» y la palabra gira mientras se llena un muro de iconos | `start`, `words` (3–7), `total` (1–2 renglones, opcional), `tiles` (4–30) |
| `hojas` | tres hojas que se vuelven tres tarjetas | `cards`: 3 de `{ title, icon, rows: [hasta 4] }` o una foto. Ponles `icon` y mínimo 2 renglones (que no repitan el título); `title` opcional |
| `pedido` | alguien pide algo y se va palomeando | `bar`, `ask` (máx. 90 letras), `steps` (1–5), `screen` |
| `trio` | tres teléfonos con su letrero | `phones`: 3 de `{ screen, label }`; `title` opcional |
| `paso` | un paso o ficha en perspectiva | `step`, `title`, `rows`: `[["Con", "Apple o Google"], ["Pagos", ["money", "cart"]]]` (1–5) |
| `lista` | razones que caen una por una | `items` (2–6, máx. 26 letras), `title` opcional |
| `boton` | tocan el botón, llena la pantalla y se abre la siguiente | `name`, `button` (máx. 12 letras), `icon`, `lines` opcional. Va justo antes del `cierre` |
| `cierre` | el nombre sube y el logo le cae encima | `name`, `logo`, `url`, `note`, `around` (hasta 14 iconos alrededor) |
| `libre` | lo que dibujes | `html` y `draw(t, el, h)` (abajo) |

**Pantallas** (`screen`): `"ref-1.jpg"` (captura o foto vertical; se ve desde arriba) · `{ title, rows: [["Café de olla", "Caliente", "cup"], …] }` (hasta 6: texto, detalle, icono) · `{ title, chat: ["> lo que escribe el cliente", "lo que contestas", …] }` (hasta 6) · `{ logo: "cup" }`, y con `dark: true` sobre fondo oscuro (úsalo si el logo se pierde en el color).

**En cualquier escena:** `label` (cómo se llama esa parte) · `beats: 9` para que dure más (un golpe = 0.43 s; nunca la dejes más corta de lo normal) · `exit`: `"up"`, `"left"`, `"fall"` o `"zoom"`, cómo se va · `soft: true` música tranquila.

## Iconos y logos
Donde diga icono puedes poner un nombre o un archivo de `assets/` («ref-2.png»). Hay: search doc calendar clock cake gift tree heart star chat phone camera store truck cart money pin scissors cup bag house people check bell mail mic chart lock play bolt paw.
Otro icono, en `icons({...})`, lienzo 100×100, sólo líneas: `taza: '<path d="M16 34H70V84H16Z"/><path d="M70 44Q90 50 70 66"/>'`.
Logos de otras marcas sólo si la persona te los manda. Nunca los repintes.

## Fotos de la persona
Son `assets/ref-1.jpg`, `ref-2.png`… Capturas de su app o fotos verticales: en `screen` de `telefono`, `trio` o `pedido`. Fotos de su producto: en `hojas`. Su logo: en `cierre` (`logo`), `boton` (`icon`) y `screen: { logo }`. Con fotos reales, úsalas antes que pantallas dibujadas.

## Colores
`night` casi negro con un toque del color del negocio · `main` el color del negocio (fuerte: lleva texto blanco encima) · `soft` el mismo más claro · `spark` el destello. El texto va en blanco: `night` siempre oscuro.

## Voz (sólo si la piden)
`lines.json` empieza vacío (`[]`) y así se queda. Si piden voz: agrega `{"id","text","say"}` (en `say`, números y siglas con letras) y en la escena `voice: "id"`. La escena se alarga hasta que quepa la frase.

## Escena libre
```js
scene("mapa", { type: "libre", label: "Dónde estamos", html: `<div class="w" style="font-size:150px;top:700px">En el centro</div>`,
  draw(t, el, h) { const w = h.$(".w", el), k = h.spring(t); w.style.transform = `translateY(${(1 - k) * 300}px)`; } });
```
`t` = segundos desde que abre. Ayudas en `h`: `spring(t)`, `ss(a, b, t)`, `lerp`, `cl`, `$`, `$$`, `colors`. Todo sale de `t`: nada de azar, relojes, ligas ni `!important`.

## Espacio
Lo importante entre y 240 y 1400. Si algo no cabe, acorta el texto; no lo hagas chico.

## No toques
`assets/engine.js`, `base.css`, `tools/`. Ghosty y otras marcas sólo si te los piden.

## Ejemplo: de la cafetería a un gimnasio en León
- `COLORS`: night `#04070d`, main `#1f7a5c`, soft `#8fd9bd`, spark `#e8f06a`. `icons`: una pesa.
- portada «Entrena / a tu hora» · `palabra` con el nombre · `tambor` «Ven a tu» + pesas, spinning, yoga, box · `hojas` con el horario de tres clases reales · `pedido` «Quiero apartar spinning el jueves» con los pasos · `lista` con tres razones ciertas · `boton` «Escríbenos» · `cierre` con su logo y dirección. Se quitaron los teléfonos: no tiene app.

## Canción
Si la persona quiere una canción en vez de la música del estilo, guárdala como `assets/musica.mp3` (de la galería: `media {id, name: "musica"}`; propia: `music {style, name: "musica"}`). Suena ésa en todo el video, en bucle si es corta y más bajita bajo la voz; los efectos siguen. Para volver a la música del estilo, bórrala.
