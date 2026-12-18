# papel: cómo hacer el video

Video de 15 a 35 s en papel recortado (vertical, cuadrado u horizontal), **con voz**: el problema de una persona, el negocio que lo resuelve y el cierre. Cada escena muestra lo que dice su frase; los tiempos, la música y los efectos se acomodan solos.

Editas **dos archivos**:
- `lines.json`: lo que dice la voz, una frase por escena: `{"id", "text", "say"}`. `text` es como se escribe («$650», «vetsanroque.mx») y `say` como se pronuncia («seiscientos cincuenta pesos», «vet san roque punto eme equis»).
- `film.html`: arriba `format("vertical")` y `video({...})` con la marca y abajo una `scene("id", {...})` por escena. La escena usa la frase de `lines.json` con su mismo `id` (o la que digas con `voice: "otro-id"`).

## Pasos
1. Cambia `video({...})` y **todas** las escenas y frases. No dejes nada del ejemplo (la pastelería, el pastel, Lupita).
2. `node tools/build.mjs --check` revisa en un segundo y dice qué falta y en qué renglón.
3. `look` y míralo como lo vería un cliente.

## Guion
- 5 a 8 escenas, una idea por escena. Orden: pregunta → el problema → aparece el negocio → se ve funcionando con datos reales → resultado → cierre.
- La primera escena es `title` con la pregunta directa al espectador sobre su situación («¿YA LE TOCA / SU VACUNA?»). Es la miniatura: sale completa desde el primer cuadro.
- Cada frase de 4 a 14 palabras, como habla la gente, de tú. Todas juntas: unas 2.3 palabras por segundo.
- Los renglones grandes (`lines`) no repiten la voz: dicen lo esencial, de 1 a 3 palabras cada uno, máx. 15 letras, en mayúsculas.
- **Nunca inventes** precios, horarios, cifras, clientes ni promesas: sólo los datos que te dio la persona.
- La última escena es `cta` y su frase dice la acción con la dirección: «Agenda su cita en vetsanroque.mx».

## Formato
`format("vertical")` va en la primera línea del `<script>`, una sola vez, con comillas dobles. Hay tres lienzos:
- `"vertical"` 1080×1920: renglones arriba, la escena abajo.
- `"square"` 1080×1080: renglones grandes arriba (el logo en la esquina de arriba a la izquierda) y la escena abajo, tan grande como quepa sin pisar la marca de agua.
- `"wide"` 1920×1080: la escena a la izquierda y los renglones a la derecha; la portada (`title` sin `prop`) y el cierre van centrados.
Para cambiarlo, cambia sólo esa palabra: el motor vuelve a acomodar cada escena en su lienzo (nunca franjas ni el vertical encogido). Las `x`/`y` de `stage` y `prop` **no se cambian**: van en el espacio de la escena (abajo) y valen igual en los tres. Luego `--check` y míralo.

## video({...})
`url` (la dirección del cierre, máx. 26 letras) · `colors: { main, accent, soft, dark }` (los del negocio, `#rrggbb`; `soft` muy claro y `dark` muy oscuro) · `logo: "logo.png"` (su logo en `assets/`; sale arriba todo el video y crece en el cierre) · `mood`: `"playful"`, `"warm"` o `"urgent"` (la música).

## Tipos de escena
| type | qué se ve | qué lleva |
|---|---|---|
| `title` | la frase en grande | `lines` (1–3); `prop` opcional: `{ what: "cake" }` |
| `pile` | dudas que se amontonan | `notes` (3–9): «¿CUÁNTO / CUESTA?» (« / » parte el renglón) mezcladas con «?», «$», «!». Sin `lines` |
| `mark` | un papel del negocio con el dato encerrado en rojo | `title` (16), `detail` (30), `icon`, `text` (30, lo que se encierra), `markOn` |
| `stage` | objetos que entran y hacen algo | `items` (abajo). Un protagonista de 420 a 620 y 2 a 4 de 200 a 320; algo pasa cada 1.5 s |
| `chat` | globos de conversación | `messages`: 2–5 `{ text }` (el cliente) o `{ from: "me", text }` (el negocio), máx. 54 letras |
| `phone` | se toca el botón y queda listo | `app` (20), `detail` (30), `amount` («$350»), `button` (14), `done` (18), `pressOn` |
| `sheet` | llega una tarjeta a la agenda | `header` (18), `rows` (2–4, p. ej. horas), `row`, `card: { title, note }`, `landOn` |
| `grid` | horarios u opciones; unos tachados y uno elegido | `cells` (4–12, máx. 9 letras), `busy: [índices]`, `pick`, `pickOn` |
| `inbox` | un aviso cae en el teléfono | `app`, `rows`: 2–3 `{ title, note }` de antes, `new: { title, note }`, `landOn` |
| `checklist` | cosas que se palomean | `items` (2–4, máx. 22 letras) |
| `counter` | un número que sube | `from`, `to`, `prefix`, `suffix`, `label`, `landOn`. Sólo cifras reales |
| `compare` | antes y después | `before: { text: "A MANO / 2 HORAS", what }`, `after: { text, what }` |
| `crew` | personas que entran con su etiqueta | `people` (2–6), `tag` (8), `total: { to, prefix }` o `seal` (6) con `sealOn` |
| `cta` | el cierre con la dirección | `lines`, `people: 4` (personas festejando). Siempre la última |

**En cualquier escena:** `bg` (fondo: `brand`, `accent`, `soft`, `dark` u otro color de abajo; nunca el mismo dos escenas seguidas) · `label` (cómo se llama esa parte) · `out`: `"bars"`, `"slabs"`, `"petals"` o `"drop"` (la cortinilla) · `seconds` para que dure más. No pongas tres escenas seguidas del mismo tipo.

**Cuándo pasa algo:** `markOn`, `pressOn`, `landOn`, `pickOn`, `sealOn` y `on` llevan una palabra de la frase («on: "anticipo"»): cae justo cuando la voz la dice. O `at: 1.2` (segundos desde que abre la escena).

## Objetos (`stage`, `prop`, `icon`)
arrow bag bell bill book box bread bubble bug cake calendar card check clock coin cross cup dumbbell flower gear heart key laptop letter lock moon paw person phone plane receipt scissors seal shop sign star sun tag tooth truck wrench.
Cada item: `{ what, x: 0–1080, y: 700–1650, size, color, in: "drop|pop|left|right|up|toss", do: "still|sway|hop|shake|spin", at o on, moves: [{ at o on, x, y, rot, size, how: "spring|arc|slide" }], leaveOn }`.
`person` lleva `who` (0–5), `mood` (`ok`, `sad`, `happy`), `cheerOn`. `tag`, `seal` y `sign` llevan `text` (8, 6 y 20 letras). Foto propia: `{ image: "ref-1.png", x, y, size }`.
Colores: `brand accent soft dark` y `indigo yellow lime teal pink orange lila cream ink white green red brown`.

## Espacio
Las `x`/`y` de los objetos son del **espacio de la escena**: x 0–1080, y 700–1650, en los tres formatos (el motor lo lleva a su lugar en cada lienzo). Ahí los renglones quedan arriba (hasta y≈600): no subas objetos hasta ellos. Nada importante abajo a la derecha (x > 820, y > 1680): en cada lienzo esa esquina es de la marca de agua; si un objeto cae ahí, `--check` lo avisa con el formato. Si algo no cabe, acorta el texto.

## No toques
`assets/engine.js`, `assets/letters.js`, `base.css`, `tools/`. Sin personaje: la historia la cuentan los objetos y las personas. Logos de otras marcas sólo si te los mandan.

## Ejemplo: de la pastelería a una veterinaria en Querétaro
- `video`: url «vetsanroque.mx», `colors` verde y ámbar de su logo, `logo: "logo.svg"`, mood «warm».
- `title` «¿YA LE TOCA / SU VACUNA?» · `mark` la cartilla con «Próxima: 12 de marzo» encerrado · `grid` con las horas libres y «12:00» elegida en «hora» · `inbox` el recordatorio que llega · `stage` la huella, la persona que se alegra en «feliz» y el sello «LISTO» · `cta` «AGENDA / SU CITA».

## Canción
Si la persona quiere una canción en vez de la música del estilo, guárdala como `assets/musica.mp3` (de la galería: `media {id, name: "musica"}`; propia: `music {style, name: "musica"}`). Suena ésa en todo el video, en bucle si es corta y más bajita bajo la voz; los efectos siguen. Para volver a la música del estilo, bórrala.
