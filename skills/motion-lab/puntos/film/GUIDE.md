# puntos: cómo hacer el video

Video vertical de 25 a 45 s con voz. La imagen principal sale **hecha de puntos** (la foto del producto o la que manda la persona), cada escena tiene **un color plano**, el texto mezcla **sans gruesa** con *serif itálica*, la interfaz se arma sola y cada escena se va con **un punto que crece**.

Editas **dos archivos**: `film.html` (las escenas) y `lines.json` (lo que dice la voz). Cada escena es un bloque `scene("id", { type, label, voice, … })` en la orilla del renglón. Quita, mueve o agrega bloques completos: tiempos, música y efectos se acomodan solos.

## Pasos
1. Cambia `COLORS`, `brand(...)` y **todas** las escenas y frases. No dejes nada del ejemplo (la cafetería, la taza, la concha).
2. `node tools/build.mjs --check` revisa en un segundo y dice qué falta y en qué renglón.
3. `node tools/build.mjs` arma `index.html`, `audio.m4a` y `film.json`. Requiere `voice/<id>.wav` de cada renglón de `lines.json` (la pone Studio; si cambias `say`, esa voz se vuelve a grabar).
4. `look` y míralo como un cliente.

## Guion
- 6 a 8 escenas, una idea por escena. La primera es `portada`, la última `cierre`.
- La portada abre con una **pregunta directa** al que mira sobre su situación: «¿Se te antoja / *un café* / de olla?». Se ve completa en el primer cuadro: es la miniatura.
- Frases completas y concretas, de tú. **Nunca inventes** precios, cifras, fechas, sucursales, funciones ni promesas. El cierre lleva una acción: «Pide por WhatsApp», «Aparta tu lugar».
- Lo escrito en pantalla repite palabras de la voz: así cada palabra sube cuando se dice.
- No uses todos los tipos: escoge los que cuenten algo de ESE negocio. No repitas un tipo dos veces seguidas.

## Texto con dos letras
Lo que va entre asteriscos sale en serif itálica y en acento: `"*una sola frase.*"`. Una o dos palabras por escena.

## Tipos de escena
| type | qué se ve | qué lleva |
|---|---|---|
| `portada` | la pregunta enorme; luego sube y entra la imagen en puntos | `lines` (2–4, máx. 20 letras), `image` opcional, `bubble` opcional (globo de 14 letras: «Aquí hay.») |
| `tarjetas` | un título y caen 2 o 3 tarjetas, cada una con su objeto | `title` (1–2), `cards`: `{ image o icon, top, name }` (`name` máx. 16, `top` máx. 14), `image` opcional abajo |
| `imagen` | la foto grande, se revela punto por punto | `image`, `lines` (0–2), `tag` opcional (máx. 24: «Recién horneado») |
| `chat` | un teléfono: alguien escribe su pedido y toca enviar | `title` (1–2), `name` (el negocio), `ask` (máx. 60), `greet` opcional, `logo` (icono o archivo), `button` (máx. 8), `image` opcional |
| `taller` | tarjetas que se arman solas, se palomean y cae el sello | `cards` (2–6) y `stamp` (máx. 10, «Listo.»); `title` opcional (1 renglón) |
| `remate` | la frase que se queda, sobre fondo oscuro; la 2.ª mitad en acento | `lines` (2–4), `image` opcional abajo |
| `cierre` | el nombre sube letra por letra, la imagen se asoma detrás | `name` (máx. 14), `tagline`, `button` (máx. 22), `url` (máx. 26), `image` opcional |
| `libre` | lo que dibujes | `html` y `draw(t, el, h)` (abajo) |

**Tarjetas del `taller`** (cada una lleva `label`, máx. 18, y **una** de estas):
`lines: ["Café de olla", "Dos conchas"]` (1–3 renglones que se escriben solos, máx. 26) · `image: "ref-1.jpg"` (en puntos) · `icon: "bell"` · `wave: true` (onda de voz) · `bars: true` (barras de música) · `count: 120` (número que cuenta, con `unit` y `button` opcionales). `wave` y `bars` aceptan `value` y `unit`: `{ label: "música", bars: true, value: "120", unit: "golpes por minuto" }`.

**En cualquier escena:** `label` (sale arriba: «// 03 — cómo se pide») · `bg`: `"paper"`, `"main"`, `"soft"`, `"night"`, `"mist"` o un `#rrggbb` (cada tipo ya trae el suyo; cámbialo si dos seguidas quedan iguales) · `beats: 16` para que dure más (un golpe = 0.5 s; nunca más corta de lo normal) · `soft: true` música tranquila.

## Imágenes en puntos
En `assets/`, **png, jpg o webp** (un svg no). Mejor un solo objeto, bien iluminado, sobre fondo liso o transparente (el fondo liso se quita solo). Las de la persona: `ref-1.jpg`, `ref-2.png`… Si no hay foto, usa `icon` en las tarjetas y quita `image`. La misma imagen en varias escenas se vuelve el personaje: entra, brinca y se asoma en el cierre.

## Iconos
Hay: search doc calendar clock cake gift heart star chat phone camera store truck cart money pin cup bag house people check bell mail mic chart lock play bolt paw scissors tree.
Otro icono, en `icons({...})`, lienzo 100×100, sólo líneas: `taza: '<path d="M16 34H70V84H16Z"/><path d="M70 44Q90 50 70 66"/>'`. Logos de otras marcas sólo si la persona los manda; nunca los repintes.

## Colores
`main` el color del negocio (fuerte: lleva texto blanco) · `soft` el mismo más claro · `night` casi negro con un toque del color · `mist` gris muy claro · `paper` casi blanco. El texto y el acento se escogen solos para que se lean.

## Voz
`lines.json`: `[{ "id", "text", "say" }]` y en la escena `voice: "id"`. `say` es cómo se dice (números y siglas con letras). Una frase corta por escena: la escena se alarga hasta que quepa.

## Escena libre
```js
scene("mapa", { type: "libre", label: "dónde estamos", voice: "mapa", html: `<div class="w" style="position:absolute;left:62px;top:700px;font:700 150px Outfit">En el centro</div>`,
  draw(t, el, h) { const w = h.$(".w", el), k = h.spring(t); w.style.transform = `translateY(${(1 - k) * 300}px)`; } });
```
`t` = segundos desde que abre. Ayudas en `h`: `spring(t)`, `ss(a, b, t)`, `lerp`, `cl`, `$`, `$$`, `colors`. Todo sale de `t`: nada de azar, relojes, ligas ni `!important`.

## Espacio
Lo importante entre y 240 y 1400. Si algo no cabe, acorta el texto; no lo hagas chico.

## No toques
`assets/engine.js`, `base.css`, las fuentes y `tools/`. Ghosty y otras marcas sólo si te los piden.

## Ejemplo: de la cafetería a una veterinaria en Querétaro
main `#1f6f78`, soft `#a8dde2`, `brand("Patitas")`, la foto del perro en `ref-1.jpg` · `portada` «¿Tu perro / *ya tiene* / sus vacunas?» · `tarjetas` consulta, vacunas, baño (con `icon`) · `chat` «Agenda en / *una sola frase.*» · `taller` con la cita y el sello · `remate` · `cierre` «Agenda por WhatsApp».

## Canción
Si la persona quiere una canción en vez de la música del estilo, guárdala como `assets/musica.mp3` (de la galería: `media {id, name: "musica"}`; propia: `music {style, name: "musica"}`). Suena ésa en todo el video, en bucle si es corta y más bajita bajo la voz; los efectos siguen. Para volver a la música del estilo, bórrala.
