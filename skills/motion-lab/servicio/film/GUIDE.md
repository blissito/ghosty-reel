# servicio: cómo hacer el video

Ghosty presenta un negocio de servicios (escuela, consultorio, taller, estudio, despacho): qué ofrece y cuánto cuesta, cómo se empieza, la cita que se aparta, lo que dicen sus clientes y el cierre. De 25 a 45 s, con voz. Ghosty está en cada escena junto a **una tarjeta**. Vertical, cuadrado u horizontal.

Editas **dos archivos**:
- `lines.json`: lo que dice la voz, una frase por escena: `{"id", "text", "say"}`. `text` = subtítulo literal («$1,450», «puenteingles.mx»). `say` = cómo se pronuncia, con números en letras («mil cuatrocientos cincuenta pesos», «puente inglés punto eme equis»).
- `film.html`: arriba `format("…")`, `COLORS`, `BIZ` y `SERVICES`; abajo una `scene("id", …)` por renglón, con el mismo id.

## Pasos
1. Cambia `COLORS`, `BIZ`, `SERVICES` y **todas** las escenas y frases. No dejes nada del ejemplo (Academia Puente, inglés, Mérida, las reseñas).
2. `node tools/build.mjs --check` dice qué falta y en qué renglón.
3. `look` y míralo como un cliente.

## Guion
- 4 a 7 escenas, una frase por escena (6 a 16 palabras), de tú, como habla la gente.
- La primera abre con una **pregunta directa a quien mira** sobre su situación («¿Quieres hablar inglés en tu trabajo este año?»). Prohibido «Tu X ya hace Y».
- Orden típico: pregunta → servicios → cómo empiezas → la cita → opiniones → cierre. Quita lo que no aplique.
- **Nunca inventes** servicios, precios, horarios, pasos, calificaciones, número de opiniones ni reseñas: sólo lo que te dio la persona. Sin calificación real, no hay `reviews`.
- El cierre dice la acción con la dirección: «Agenda tu clase de prueba en puenteingles.mx».

## Una escena
```js
scene("servicios", { bg: "mist", enter: "ball", label: "Servicios" }, (s) => {
  s.rise(s.text("Elige cómo aprender", { size: 76 }), s.beat(0.4)); // título arriba (máx. 5 palabras)
  s.host({ does: ["look", "nod", "happy"] }); // Ghosty, ANTES de la tarjeta
  s.menu({ title: BIZ.name, items: SERVICES, at: s.beat(1) });
});
```
`s.host()` pone a Ghosty a un lado y la tarjeta se acomoda sola en el resto, en los tres formatos: no le pongas `x` ni `y`. `does`: 2 o 3 gestos en orden (`look wave nod happy think hop proud shy`); `on: "palabra"` lo hace asentir cuando la voz la dice. En la primera escena va `s.host({ alone: true, does: ["wave", "happy", "hop"] })` sin tarjeta: Ghosty grande, después de la portada. Una sola vez por escena. El cierre va sin Ghosty.

**Opciones de la escena:** `bg` (`paper`, `mist`, `soft`, `main`, `deep` o un `#color`; no repitas el mismo dos seguidas) · `enter`: `ball`, `halves`, `columns`, `disc`, `burst` (cortinilla; no repitas dos seguidas) · `label` · `soft: true` música tranquila · `captions: false` si el texto ya está en pantalla.

**Tiempos:** `at`, `on`, `pickOn`, `timeOn`, `doneOn`, `urlOn` llevan una **palabra de la frase** («horario») y caen cuando la voz la dice, o `s.beat(n)` (golpes de medio segundo). La primera escena: nada antes de `s.beat(2)`.

## Tarjetas
| pieza | qué se ve | qué lleva |
|---|---|---|
| `s.menu({...})` | los servicios con su nota y precio | `title`, `items`: 2 a 4 `{ name, note, price, icon, color, photo, on }` |
| `s.steps({...})` | cómo se empieza, pasos numerados | `items`: 2 a 4 `{ title, note, icon, on }` |
| `s.booking({...})` | la semana, el día y la hora que se eligen y «confirmada» | `title`, `month`, `days` (3 a 7), `pick` (índice del día), `times` (2 a 4, o `[]` si no dio horas), `time` (índice), `done`, `note`, `pickOn`, `timeOn`, `doneOn` |
| `s.reviews({...})` | calificación que cuenta, estrellas y 1 o 2 reseñas | `score` («4.9»), `count` («212 opiniones en Google»), `items`: `{ name, text }` (máx. 90 letras) |
| `s.whatsapp({...})` | el cliente pregunta y el negocio contesta | `name`, `status`, `messages`: 2 a 6 `{ text, me, time, on }` |
| `s.checkout({...})` | el pago de un anticipo o servicio | `shop`, `method`, `items` 1 a 3 `["concepto", "$precio"]`, `total`, `payOn`, `done` |
| `s.product({...})` | un servicio en grande | `photo` o `icon`+`color`, `name`, `price`, `tag`, `note` |
| `s.ending({...})` | cierre: icono o foto, la acción y la dirección | `photo` o `icon`+`color`, `title` (2 a 5 palabras), `url`, `urlOn`. Siempre al final |

`s.dance(end.photo, { nod: 3, every: 4 })` hace latir el cierre. En `scenes.html` hay escenas de ejemplo (WhatsApp, anticipo, aviso, panel).

## Fotos e iconos
Fotos de la persona: `assets/ref-1.jpg`, `ref-2.png`… y van con `photo`. Su logo no se recorta ni se repinta. Sin foto, `icon` + `color`: `bag cake gift cup store truck cart money heart star camera phone scissors house tree clock calendar doc chat pin people search book`. Si ninguno es el servicio (un diente, una pesa), dibújalo arriba con trazos en un cuadro de 100: `icons({ tooth: '<path d="…"/>' })`. Nunca un icono que no es. No dibujes personas.

## Formato
`format("vertical")` va en la primera línea del `<script>`, una sola vez. `"square"` 1080×1080 y `"wide"` 1920×1080: todo se reacomoda solo.

## No toques
`assets/engine.js`, `base.css`, `rig.js`, `tools/`. Nada de ligas remotas, `<audio>`, azar ni `!important`. Ghosty no se repinta ni se cambia de color. Logos de otras marcas, sólo el de WhatsApp del chat.

## Ejemplo: de la escuela de inglés a un consultorio dental en Querétaro
`COLORS` de su logo; `BIZ` «Sonrisa Clara», `sonrisaclara.mx`; `SERVICES` limpieza, blanqueamiento y ortodoncia con sus precios; `pasos` valoración → plan → tratamiento; `agenda` con sus horarios; `opiniones` sólo si dio su calificación; `cierre` «Agenda tu valoración».

## Canción
Si la persona quiere una canción en vez de la música del estilo, guárdala como `assets/musica.mp3` (de la galería: `media {id, name: "musica"}`; propia: `music {style, name: "musica"}`). Suena ésa en todo el video, en bucle si es corta y más bajita bajo la voz; los efectos siguen. Para volver a la música del estilo, bórrala.
