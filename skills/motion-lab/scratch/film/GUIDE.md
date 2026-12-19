# Desde cero: cómo hacer el video

Aquí no hay plantilla ni estilo de la casa. `film.html` llega **vacío** y tú decides cómo se ve, cómo se mueve y cómo se cuenta. El motor sólo pone la voz, los tiempos, los subtítulos, la cámara, las transiciones y las revisiones. Editas `lines.json` (lo que se dice) y `film.html` (lo que se ve).

## 1. Primero la dirección
Antes de dibujar, escribe la de **este** video. Sin ella no se arma.
```js
direction({
  idea: "qué entiende quien lo ve y con qué imagen se cuenta",
  world: "dónde ocurre, de qué está hecho, qué luz y qué trazo tiene",
  camera: "qué hace la cámara de principio a fin",
  sound: "qué debe sentir quien lo oye y qué música lo da",
  transitions: { precio: "qué objeto o movimiento lleva a esta escena" },   // una por cada escena, menos la primera
});
```
- Sale del tema, no de la costumbre: una ferretería no se cuenta como una florería. Piensa tres mundos distintos (material, época, escala, punto de vista) y quédate con el que explica mejor. Si tu idea sirve igual para otro negocio, todavía no es una idea.
- **No repitas la misma receta**: título arriba, objeto al centro y botón abajo en cada escena es una plantilla. Cambia de escena a escena la escala, el lugar del texto, la distancia y el vacío.
- `sound` decide `music`: un relato con trampa o misterio pide `tense` o `calm`; `playful` suena infantil, sólo si el tema lo es.
- **Dibuja primero la escena más difícil** (la de las manos, el recipiente o el objeto raro) y mírala: ahí se decide si el estilo sirve. Las demás siguen a ésa.
- Después elige `colors`, `fonts`, `captions` y `music` para ese mundo. Los colores salen de su logo, sus fotos o su producto.

## 2. El guion: lo que se oye no es lo que se ve
Cada renglón de `lines.json` es una escena: `{id, text, say, see, point}`.
- `say`: lo que dice la voz, con números y siglas en letras. `text`: lo mismo, como subtítulo.
- `see`: qué se ve en ese momento, con objetos concretos.
- `point`: qué aprende quien lo ve o qué razón le da para comprar. Uno distinto por escena.

La voz dice lo que el dibujo no puede: el dato, la causa, la consecuencia, la razón. Nunca describas la imagen ni la cámara («entramos», «aquí vemos», «se enciende»). Si quitas una frase y no se pierde nada, sobra.
- Un solo hilo: algo que le pasa a quien lo ve, por qué pasa, qué cambia, qué hacer. Cada escena empuja a la siguiente.
- El arranque puede ser pregunta, dato, contradicción o reto; el cierre, una acción, una respuesta o la imagen del inicio transformada. No hay fórmula obligatoria.
- Nunca inventes precios, cifras, fechas, direcciones, teléfonos ni promesas. Frases completas que se entienden solas, de tú.

## 3. El gancho: el primer cuadro es la portada
La primera escena lleva `s.hook("…")`: el gancho completo, grande y **solo**. Es la miniatura en WhatsApp y en las redes. Diez palabras o menos. La escena entra después (desde `s.at(0.95)`), y el motor detiene lo que se asome antes. Un fondo hecho con `s.paint` puede ir detrás con `veil: 14` (desenfocado).
`s.hook(texto, {size, align, x, y, w, h, color, accent, accentColor, font, upper, lead, then, until})`. `then`: `"stay"` se queda, `"leave"` se va, `{x, y, scale}` se acomoda como título. `until` (mínimo 0.9) es cuándo.

## 4. Escenas
```js
scene("marea", { bg: "noche", label: "La marea", via: { by: "pan", to: "down" } }, (s) => {
  const red = s.svg(RED, { x: 540, y: 820, w: 900, h: 640, view: "0 0 900 640", name: "red", hero: true });
  s.show(red, s.at(0.1), "down");
  s.tl.to(red.q("#nudo"), { scale: 1.3, svgOrigin: "450 320", duration: 0.8 }, s.word("aguanta"));
  s.show(s.text("Aguanta 40 kilos", { x: 90, y: 300, size: 96, align: "left" }), s.word("cuarenta"), "wipe");
});
```
`scene(id, {bg, via, label, captions, lead, voice}, (s) => …)`. `bg`: un color o `["#arriba", "#abajo"]`. `captions: false` si el texto ya está en pantalla, o `{y}`. `voice: false`: sin voz.

**Tiempos.** `s.word("palabra")` = cuando la voz la dice (`s.word("pan", 2)`, la segunda vez) · `s.at(seg)` desde que abre la escena · `s.beat(n)` pulsos de la música. Nunca segundos sueltos.

**Piezas** (`x`, `y` = centro; en `text`, `y` es el borde de arriba y `x` el lado de `align`, que de entrada es la izquierda):
- `s.text(txt, {x, y, size, w, lines, align, color, font: "title"|"body", on, upper})`. `on` = color real que tiene detrás, si no es el fondo.
- `s.svg(dibujo, {x, y, w, h, view})`: `view` es el viewBox **justo del tamaño del dibujo**. Un `fill="noche"` toma el color de `colors`.
- `s.html(html, {x, y, w, h})` · `s.rect({x, y, w, h, color, round})` · `s.photo("ref-1.jpg", {x, y, w, h, fit, focus, round})`
- `s.paint((c, t, b) => …, {x, y, w, h})`: lienzo que dibujas cuadro a cuadro con `t` (agua, humo, partículas, texturas).
- `s.bubble("CACAO", {x, y, size, bg, color, tail: "down|up|left|right"|null})`: globo de diálogo a la medida de su palabra, con aire parejo. `x`, `y` = centro del globo. No dibujes globos a mano.
- `s.clip("clip-1.mp4", {from})`: el video de la persona, en movimiento y sin taparle el producto. Uno por escena; va primero.
- `pieza.q("#parte")` da una parte para moverla con `s.tl`. `s.get("nombre")` recupera una pieza de la misma toma; `s.carried`, la que llegó viajando.

Opciones de todas: `name` · `hero: true` (el protagonista; uno por escena) · `depth` (1 se mueve con la cámara, 0 queda pegada al cuadro, entre 0 y 1 da profundidad) · `over: true` (encimar a propósito) · `bleed: true` (cortar a propósito) · `turn` (giro) · `z`.

**Moverlas.** `s.show(p, t, modo, {dur, sound})`: `fade pop drop left right up down grow`; textos también `rise wipe`; trazos `draw`; o `{x, y, scale, opacity}` de donde sale. `s.move(p, t, {x, y, scale, rotate, dur})` · `s.hide(p, t)` · `s.sway(p, {y: -10}, 2)` vaivén · `s.frame((t) => …)` · `s.tl.to/fromTo/set(…)` GSAP normal (dentro de un svg, `svgOrigin`).
**Sonidos**, con `sound:` o `s.cue(t, nombre)`. Se eligen por lo que PASA, no por cómo suenan:
`appear` aparece · `emerge` sale de otra cosa · `grow` crece · `touch` se tocan · `count` uno más · `land` se asienta con peso · `impact` golpe que cambia la historia (uno por video) · `pass` pasa rápido · `transition` cambia la escena · `reveal` aquí está lo valioso · `confirm` salió bien · `money` dinero · `draw` dibuja · `type` teclea · `page` pasa la hoja · `close` se cierra · `wave` el mar · `thunder` poder o castigo · `fire` arde · `creak` madera que cede.
Los de contacto (`touch land impact close count`) van en el cuadro exacto del toque. No todo suena, y antes de un golpe importante deja un respiro. Un gesto grande lleva dos: `pass` al viajar y `land` al caer.

**Sostener.** El motor deja 0.8 s a la vista la última acción antes de la transición. Lo que se mueve dentro de `s.paint` o `s.frame` no lo ve: di cuándo termina con `s.lands(t)`.

**Cámara.** `s.camera(t, {x, y, zoom, rotate, dur})`: el punto del mundo que queda al centro. El mundo puede ser más grande que el cuadro. Giros de 90° como máximo. Los textos quedan pegados al cuadro: cuida que, al llegar la cámara, caigan sobre aire y no sobre líneas.

## 5. Transiciones: nunca un corte seco
Siempre lleva la cámara o un objeto. `via` dice cómo se llega a la escena (`dur` de 0.4 a 2 s):
- `{by: "stay"}`: la misma toma sigue; sólo se mueve la cámara y entran piezas. Un video entero puede ser una sola toma.
- `{by: "pan", to: "right|left|up|down"}`: la escena está junto a la anterior.
- `{by: "into", piece: "puerta"}` (o `x, y, r`): la cámara se mete en esa pieza.
- `{by: "back", x, y, w, round}`: se aleja, y lo anterior era algo dentro de ésta.
- `{by: "carry", piece: "llave", x, y, w}`: la pieza viaja y sigue viva en la que llega.
- `{by: "pass", draw: "<svg…>", w, h, to}`: un objeto de ese mundo cruza y deja la escena nueva. Debe medir el alto del cuadro.
- `{by: "own", dur, run: (c) => {…}}`: la tuya, con `c.from`, `c.to`, `c.make(css, html)`, `c.tl`, `c.t`, `c.dur`, `c.W`, `c.H`. `c.to` sale encima de `c.from` en cuanto la mueves.

Usa la que pide la historia, no un catálogo: dos o tres bien elegidas valen más que todas. La voz termina antes del cambio, para que ningún subtítulo quede a medias.

## 6. Que se vea grande y vivo
- El protagonista ocupa de veras el cuadro. Si sale chico, acerca la cámara o recorta el `view`. Se rechaza una franja vacía de casi media pantalla.
- Cada escena cambia mientras la voz habla: reparte las acciones con `s.word`. Más de 2 s sin voz ni movimiento no sale.
- Dibuja lo que cuenta la frase, reconocible y con partes que se mueven; no un ícono que aparece. Nada atraviesa a otra cosa por accidente.
- No hace falta texto en todas las escenas. Cuando vaya, que aporte algo que el subtítulo no dice.

### Cuando algo toca, sostiene, contiene o tapa a otra cosa
- Un recipiente son dos dibujos: fondo, luego lo que lleva dentro con su sombra, y encima el borde de enfrente. Un pellizco es índice detrás, objeto, pulgar delante.
- Donde dos cosas se tocan hay una sombra corta. Si tienen colores parecidos, una línea clara las separa.
- En cada mano hecha por IA, cuenta los dedos.
- Declara cada uno de esos momentos, ya terminado el movimiento: `s.touch(t, pieza, "el grano dentro del plato, con su sombra")` o `s.touch(t, {x, y, w}, "…")` en pixeles de la pantalla. Hasta 8 por video: `look` te los enseña de cerca.

## 7. Letras, subtítulos, música y formato
Van arriba, antes de las escenas:
- `fonts({title, body})`, archivos de `assets/`: Poppins-ExtraBold, Poppins-SemiBold, Onest-SemiBold, Unbounded-ExtraBold (ancha, técnica), Anton (condensada, fuerte), AbrilFatface y Gloock (con remates), Fredoka-SemiBold (redonda), LuckiestGuy (cómic), Nunito-ExtraBold (suave), Pacifico (manuscrita). Todas `.ttf`.
- `captions({y, size, font, color, active, bg, edge, round, words, upper})`. `bg: null` quita la caja; entonces pon `edge`, el contorno.
- `music({mood, bpm})`: `warm pulse calm tense playful none`, de 60 a 150. Para una canción propia, guárdala como `assets/musica.mp3`.
- `format("vertical")` 1080×1920: textos entre y 240 y 1230, subtítulos en y 1270; abajo de y 880 no pases de x 930. `"square"` 1080×1080 y `"wide"` 1920×1080: textos entre y 56 y 890, x desde 80, subtítulos en y 920. Al cambiar de formato, vuelve a acomodar cada escena para ese lienzo.

## 8. Pasos
1. Dirección. 2. Guion con `see` y `point`. 3. Escenas, primero la más difícil.
4. `node tools/build.mjs --check`: dice en un segundo qué falla y en qué escena, y cuánto durará.
5. `look` y mira la hoja como quien no sabe nada del tema: ¿se entiende sin sonido?, ¿se lee?, ¿algo chico, vacío, cortado o encimado?, ¿se parece a cualquier otro video? Corrige y vuelve a mirar.
6. En los acercamientos: ¿qué va delante y qué detrás?, ¿hay sombra donde se tocan?, ¿cabe?, ¿choca con un texto?

Fotos de la persona: `assets/ref-1.jpg`…, grandes y en su proporción; el logo no se recorta ni se repinta.
**No toques** `assets/engine.js`, `base.css` ni `tools/`. Nada de ligas remotas, `<audio>`, azar, relojes, bucles sin fin ni `!important`. Ghosty y otras marcas, sólo si las piden.
