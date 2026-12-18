# chat: cómo hacer el video

Video vertical de 40 a 50 s para un negocio que **agenda o recibe pedidos por chat** (estética, dentista, taller). Una historia: alguien escribe, el asistente contesta con horarios, aparta el lugar y confirma. Con música, sin voz.

Editas **un archivo**: `film.html`. Arriba `COLORS` y `cast`; abajo las escenas, un bloque `scene("id", { type, label, … })` cada una. Quita, mueve o agrega bloques completos: tiempos, música y efectos se acomodan solos.

## Pasos
1. Cambia `COLORS` a los del negocio y **todas** las escenas. No dejes nada del ejemplo (Estudio Brisa, Luna, Mariana, el facial).
2. `node tools/build.mjs --check` revisa en un segundo y dice qué falta y en qué renglón.
3. `look` y míralo como lo vería un cliente.

## Guion
- Una persona, un servicio, un día y una hora, iguales en todas las escenas: lo que pide en el chat es lo que cae en la agenda y lo que se confirma.
- La primera escena es `portada` y abre con una **pregunta al cliente sobre su situación**: «¿Tus pacientes / te escriben para / *agendar *cita?». Se entiende sola: es la miniatura.
- La última es `cierre`: frase corta («Tú *atiendes. / !Luna *agenda.»), su logo y lo que se puede hacer («Escríbenos por WhatsApp», su página o su número).
- Orden que funciona: portada → presenta → chat → horarios → chat → aparta → agenda → titulo → chat → cierre.
- Frases completas y concretas, de tú. **Nunca inventes** precios, direcciones, páginas, teléfonos ni promesas: si no te los dieron, no van.
- Horarios que cuadren: lo `busy` de `horarios` son las otras citas de la `agenda`.

## Tipos de escena
| type | qué se ve | qué lleva |
|---|---|---|
| `portada` | la pregunta, completa desde el primer cuadro | `lines` (2–4, máx. 22 letras) |
| `presenta` | «Te presentamos a / Nombre / …» | `top`, `name` (máx. 14), `sub` |
| `mensajes` | las preguntas le llueven al negocio | `lines` (1–2), `bubbles` (2–4, máx. 26 letras) |
| `chat` | el WhatsApp del negocio; sigue donde se quedó el anterior | `contact` (en el primero), `msgs` (1–5) |
| `horarios` | horas: las ocupadas se tachan, las libres se encienden | `lines`, `slots` (2–6), `busy` |
| `aparta` | la cita cae como tarjeta | `lines`, `card: { title, detail, time }` |
| `agenda` | el día; la cita nueva entra en su hueco con confeti | `day`, `count` opcional `["2 citas", "3 citas"]`, `events` (2–4) |
| `titulo` | una frase grande a pantalla completa | `lines` (1–3), `bg` opcional: `"soft"`, `"accent"`, `"paper"` |
| `cierre` | la frase sube y cae el logo con su botón | `lines` (1–2, máx. 18), `logo`, `url` (máx. 30), `note` opcional |
| `libre` | lo que dibujes | `html` y `draw(t, el, h)` (abajo) |

**En los títulos** (`lines`, `sub`): `*palabra` va en negritas y `!palabra` en negritas con el color del negocio.

**`chat`**: `contact: { name: "Daniel", note: "WhatsApp de Dental Alba" }` (y `photo: "ref-1.jpg"` si te dieron la foto). Cada mensaje es uno de estos:
- `{ client: "Hola, ¿tienen lugar el lunes?" }` lo que escribe el cliente (máx. 120 letras, hasta 4 renglones).
- `{ reply: "El lunes tengo:", options: ["4:00", "6:00"], end: "¿Cuál te aparto?" }` lo que contesta el asistente; `options` y `end` son opcionales; `react: "❤️"` pone la reacción del cliente.
- `{ client: "A las 4:00", pick: "4:00" }` escoge una de las `options` anteriores y se enciende.
- `{ status: "Revisando la agenda…" }` el asistente trabaja un segundo (máx. 32 letras).

**`agenda`**: `events: [{ time: "9:00", title: "Sara", detail: "Limpieza" }, { time: "4:00", title: "Daniel", detail: "Revisión", added: true }]`. Sólo una lleva `added: true`: la misma de `aparta`.

**En cualquier escena:** `label` (cómo se llama esa parte) · `extra: 1` segundos de más · `soft: true` música tranquila.

## Asistente
`cast({ ghosty: true })` pone a Ghosty abajo, actuando en cada escena. **Sólo si lo piden** o si el asistente se llama Ghosty; si no, `false` y el nombre que te den. Nunca dibujes otro personaje.

## Iconos y logos
`logo` es un archivo de `assets/` («ref-2.png») o un icono: calendar clock chat heart star check bell store house scissors cup tooth wrench car paw leaf bag gift cake people truck pin phone.
Otro icono, en `icons({...})`, lienzo 100×100, sólo líneas: `taza: '<path d="M16 34H70V84H16Z"/><path d="M70 44Q90 50 70 66"/>'`.
Con el logo real del negocio, úsalo antes que un icono. Nunca lo repintes.

## Colores
`bg` casi blanco · `ink` casi negro · `main` el color del negocio, fuerte (lleva texto blanco: burbujas del asistente, horas libres, botón final) · `accent` claro y vivo (lleva texto negro: la hora escogida, la palomita). El `--check` avisa si alguno no se lee.

## Voz (sólo si la piden)
`lines.json` empieza vacío (`[]`) y así se queda. Si piden voz: agrega `{"id","text","say"}` (en `say`, números y siglas con letras) y en la escena `voice: "id"`. La escena se alarga hasta que quepa la frase.

## Escena libre
```js
scene("mapa", { type: "libre", label: "Dónde estamos", html: `<div class="w" style="position:absolute;left:0;width:1080px;text-align:center;font-size:120px;font-weight:700;top:760px">En el centro</div>`,
  draw(t, el, h) { const w = h.$(".w", el), k = h.spring(t); w.style.transform = `translateY(${(1 - k) * 300}px)`; } });
```
`t` = segundos desde que abre. Ayudas en `h`: `spring(t)`, `ss(a, b, t)`, `lerp`, `cl`, `$`, `$$`, `colors`. Todo sale de `t`: nada de azar, relojes, ligas ni `!important`.

## Espacio
Lo importante entre y 240 y 1400. Si algo no cabe, acorta el texto; no lo hagas chico.

## No toques
`assets/engine.js`, `base.css`, `rig.js`, `tools/`.

## Ejemplo: del estudio de belleza a un taller
- `COLORS` main `#c2410c`, accent `#fcd34d`; sin Ghosty, asistente «Toño».
- portada «¿Tus clientes / te escriben para / *revisar *su *auto?» · `chat` «¿Me revisan los frenos el sábado?» · `horarios` del sábado · `aparta` «Carlos · Frenos · 10:00» · `agenda` · `cierre` con `logo: "wrench"`.

## Canción
Si la persona quiere una canción en vez de la música del estilo, guárdala como `assets/musica.mp3` (de la galería: `media {id, name: "musica"}`; propia: `music {style, name: "musica"}`). Suena ésa en todo el video, en bucle si es corta y más bajita bajo la voz; los efectos siguen. Para volver a la música del estilo, bórrala.
