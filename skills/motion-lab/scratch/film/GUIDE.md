# Desde cero: cómo hacer el video

Aquí no hay plantilla ni estilo de la casa. `film.html` llega **vacío** y tú decides cómo se ve, cómo se mueve y cómo se cuenta. El motor sólo pone la voz, los tiempos, los subtítulos, la cámara, las transiciones y las revisiones. Editas `lines.json` (lo que se dice) y `film.html` (lo que se ve).

## 0. Antes de escribir
Lee `guias/guion.md`: cómo encontrar la idea y probarla. Las demás, sólo si hacen falta: `interfaz.md` (vas a enseñar una app o un sistema), `estilos.md` (la persona pide un estilo por su nombre), `estilo.md` (dudas de encimados o cámara), `voz.md` (música y efectos).
Ahí se habla de `ghosty video …`, `STORY.md`, aprobaciones, cuotas y 30 a 60 s: **eso no aplica aquí**. Si algo se contradice, manda esta GUÍA.

**Primero una muestra.** En el primer pedido decide todo, pero arma poco:
1. Escribe la dirección y el guion **completo** en `guion.json` (mismo formato que `lines.json`).
2. En `lines.json` y `film.html` pon sólo la **portada y la escena más difícil**, terminadas: su voz, su movimiento y sus personajes finales. Ahí se ve el estilo del video.
3. `look`, corrige y termina el turno: la historia en una frase y «¿Sigo así o le cambio algo?».

Con el sí, pasa a `lines.json` lo que falta de `guion.json` y arma las demás escenas; lo aprobado no se rehace. Si pide cambios, corrige la muestra y enséñala otra vez. **Sin muestra** sólo si pide el video completo, de corrido o sin preguntas.

**Los ejemplos de esta GUÍA enseñan la forma, no la idea.** Nunca uses su tema, sus objetos ni sus frases.

## 1. Primero la dirección
Antes de dibujar, escribe la de **este** video. Sin ella no se arma.
```js
direction({
  idea: "qué entiende quien lo ve y con qué imagen se cuenta",
  twist: "qué espera quien lo ve y qué pasa en su lugar: el giro, el chiste o la sorpresa",
  world: "dónde ocurre, de qué está hecho, qué luz y qué trazo tiene",
  camera: "qué hace la cámara de principio a fin",
  motion: "cómo se mueve ESTE mundo: qué pesa, qué rebota, qué va preciso",
  bounce: 0.7,   // cuánto se pasan las piezas antes de asentarse: 0 a 0.3 sobrio (salud, leyes, lujo) · 0.7 vivo · 1 a 1.5 juguetón
  sound: "qué debe sentir quien lo oye y qué música lo da",
  transitions: { precio: "qué objeto o movimiento lleva a esta escena" },   // una por cada escena, menos la primera
});
```
- Sale del tema, no de la costumbre. `start` te da tres mundos sorteados: elige el que mejor cuente ESTE negocio, o uno tuyo que sea más raro y más claro. Si tu idea sirve igual para otro negocio, todavía no es una idea.
- **Lo primero que se te ocurre es lo que ya hicieron todos**, y aquí no sale: fondo casi negro con luces de color, laptop o celular al centro, tarjetas con iconos, un botón que se pone rojo, muñequitos de cabeza redonda, cables que unen cajitas. Ningún negocio trae estilo asignado, tampoco los de tecnología ni FixterGeek.
- **Cuenta lo que vive la gente, no la herramienta.** Un sitio o una app se cuenta con lo que pasa fuera de la pantalla: quién la usa, dónde está, qué se le resuelve. La pantalla sale una vez, si hace falta, y no es la protagonista.
- **Con chiste.** Un anuncio que sólo enumera lo que hace el producto no se recuerda. Busca algo que pase: alguien quiere algo, se le complica de una manera exagerada pero verdadera, y se resuelve de golpe. El giro se **ve**, no se explica. Escribe tres, quédate con el más inesperado que siga siendo cierto, y colócalo antes de la mitad.
- **No repitas dibujo.** La misma pantalla con el mismo muñequito en cada escena es quedarse sin ideas y no se arma. Cambia de objeto, de escala o de punto de vista. Sólo el protagonista puede volver, con `cast: true`, y transformado.
- **No repitas la misma receta**: título arriba, objeto al centro y botón abajo en cada escena es una plantilla. Cambia de escena a escena la escala, el lugar del texto, la distancia y el vacío.
- **Antes de las escenas, busca cómo moverlo.** La casa tiene su galería, motion-lab: `recipes {query: "…"}` con lo que quieres contar (contar, separar, apilar, cruzar, interfaz, barras, cámara). Lee una o dos con `recipes {name}` y pasa su **mecánica** (qué se mueve, en qué orden, cuánto tarda) a tus piezas con lo de la sección «Movimiento». No copies su archivo ni su estilo: trae su propio reloj y no corre aquí.
- `sound` decide `music`: un relato con trampa o misterio pide `tense` o `calm`; `playful` suena infantil, sólo si el tema lo es.
- **Dibuja primero la escena más difícil** (la de las manos, el recipiente o el objeto raro) y mírala: ahí se decide si el estilo sirve. Las demás siguen a ésa.
- Después elige `colors`, `fonts` y `music` para ese mundo. Los colores salen de su logo, sus fotos o su producto.

## 2. El guion: lo que se oye no es lo que se ve
Cada renglón de `lines.json` es una escena: `{id, text, say, see, point}`.
- `say`: lo que dice la voz, con números y siglas en letras. `text`: lo mismo, como subtítulo.
- `see`: qué se ve en ese momento, con objetos concretos.
- `point`: qué aprende quien lo ve o qué razón le da para comprar. Uno distinto por escena.

La voz dice lo que el dibujo no puede: el dato, la causa, la consecuencia, la razón. Nunca describas la imagen ni la cámara («entramos», «aquí vemos», «se enciende»). Si quitas una frase y no se pierde nada, sobra.
- Un solo hilo: algo que le pasa a quien lo ve, por qué pasa, qué cambia, qué hacer. Cada escena empuja a la siguiente.
- El arranque puede ser pregunta, dato, contradicción o reto; el cierre, una acción, una respuesta o la imagen del inicio transformada. No hay fórmula obligatoria.
- Nunca inventes precios, cifras, fechas, direcciones, teléfonos ni promesas. «Desde» va sólo en el precio que lo trae. Frases completas que se entienden solas, de tú.

## 3. La portada: el primer cuadro
Es la miniatura en WhatsApp y en las redes. Las palabras van **completas y grandes** (diez o menos) desde el cuadro 0, y el cuadro va lleno: unas letras chicas sobre un fondo vacío no se arman. Cómo se ve lo decides tú, y sale del mundo de este video:
- **Las palabras son parte del mundo**: el letrero de la fachada, un boleto, el encabezado de un periódico, una caja, la pizarra. Dibújalo como cualquier pieza con su `<text>` adentro y dile `s.hook(pieza)`. La cámara puede salir de ahí y seguir en la misma toma.
- **Las palabras sobre el mundo**: `s.hook("…", {on: "#color de atrás"})` y el dibujo puesto desde el inicio; si lo toca, `over: true` en el dibujo.
- **Las palabras lo son todo**: llenan el cuadro de orilla a orilla y luego se rompen, se caen o se vuelven la escena.
`s.hook(texto, {size, align, x, y, w, h, color, accent, accentColor, font, upper, lead, on, then, until})`. `then`: `"stay"` se queda, `"leave"` se va, `{x, y, scale}` se acomoda. `until` (mínimo 0.9) es cuándo. Con `align: "center"`, `x` es el centro; si también das `w`, `x` es la orilla izquierda de esa caja.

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
- `s.clip("clip-1.mp4", {from, cuts, zoom})`: el video de la persona, en movimiento y sin taparle el producto. Uno por escena; va primero. Se llega y se sale con `pan` o `pass`.
  `cuts: [{at: s.word("borde"), from: 25, zoom: 1.4, x: 0.6, y: 0.4}]` salta en ese instante a otro segundo del mismo video; `zoom` (1 a 2.2) se acerca al punto `x`, `y` (de 0 a 1). Lo que la voz nombra, se ve en ese momento. Con cortes, junta 2 o 3 frases en una escena.
- `pieza.q("#parte")` da una parte para moverla con `s.tl`. `s.get("nombre")` recupera una pieza de la misma toma; `s.carried`, la que llegó viajando.

Opciones de todas: `name` · `hero: true` (el protagonista; uno por escena) · `depth` (1 se mueve con la cámara, 0 queda pegada al cuadro, entre 0 y 1 da profundidad) · `over: true` (encimar a propósito) · `uneven: true` (tarjetas disparejas a propósito) · `bleed: true` (cortar a propósito) · `turn` (giro) · `z`.

**Moverlas** (cuál y cuándo, en «Movimiento»). `s.show(p, t, modo, {dur, sound, bounce})`: `fade pop drop left right up down grow`; textos también `rise wipe letters`; trazos `draw`; o `{x, y, scale, opacity}` de donde sale. `s.move(p, t, {x, y, scale, rotate, dur})` · `s.hide(p, t)` · `s.sway(p, {y: -10}, 2)` vaivén · `s.frame((t) => …)` · `s.tl.to/fromTo/set(…)` GSAP normal (dentro de un svg, `svgOrigin`).
Sonidos, con `sound:` o `s.cue(t, nombre)`: pop whoosh swish ding thud coin zip bloop tick rise slam. Sólo cuando algo los provoca.

Luces, brillos y fondos llevan `decor: true`: no cuentan como contenido y pueden ir detrás de todo.

**3D de verdad sobre el dibujo.** Va en un lienzo transparente, encima o detrás de lo demás, y se mueve con `s.show`, `s.move` y las curvas como cualquier pieza. Un solo objeto 3D bien iluminado levanta una escena plana.
- `s.device("phone" | "laptop", {screen, view, x, y, w, h, color, face, tilt, spin})`: celular o laptop con **tu** pantalla adentro. `screen` es un dibujo SVG (0 0 480 1000 en celular, 0 0 1500 940 en laptop, u otro con `view`) o una foto de `assets/`. `s.screen(p, t, otra)` cambia la pantalla en ese instante. Sólo si hay que ver la pantalla: no es el protagonista de cada video.
- `s.model("microfono.glb", {x, y, w, h, face, tilt, spin, shadow})`: un objeto real. Búscalo con `model {query: "microphone"}` (en inglés, una palabra) y tráelo con `model {id, name}`. Comprueba en `look` que se reconoce.
- `s.pose(p, t, {turn, tilt, roll, zoom, lift, dur, sound})`: gira (grados), acerca o levanta los dos anteriores. `face` es hacia dónde mira al llegar y `spin`, los grados que gira solo cada segundo. Gíralo cuando la voz lo nombra.
- `s.three((T, k) => { …k.scene.add(…); return (t) => {…}; }, {x, y, w, h})`: lo que no exista, con three.js (`T.RoundedBoxGeometry`, `await k.load("x.glb")`, `k.fit(objeto)`). Todo en función de `t`.
Hasta 6 piezas 3D por video. No mezcles una escena con textura y luz real con muñequitos planos al lado: se ven pobres.

**Primero búscalo hecho; dibuja sólo lo que no exista.** Dibujar una cámara, un coche o un pan a mano tarda y sale peor. Pide varios de una vez:
- `media {query: "bread", kind: "icon"}` (en inglés): iconos SVG para objetos y símbolos. Pégalo en `s.svg` grande, con los colores de tu mundo; varios del mismo estilo forman familia.
- `media {query, kind: "image"}` y `kind: "broll"`: fotos y video reales. Una foto a todo el cuadro ya es un mundo.
- `model {query}`: objetos 3D.
A mano, lo que es de ESTE video: el lugar, el personaje, lo que se transforma.

**Volumen.** Una tarjeta o un objeto puede girar en 3D: `s.tl.fromTo(p.inner, {transformPerspective: 1400, rotationY: -50}, {rotationY: 0, duration: 0.9, ease: "power3.out", immediateRender: false}, t)`. Es la pieza plana vista en perspectiva.

**Tarjetas que van juntas.** Mismo ancho, mismo alto, misma línea y el mismo aire a cada lado del cuadro. Lo de adentro también: icono, título y texto a la misma altura en todas. Un título nunca queda encima de una tarjeta.

**Sostener.** El motor deja 0.8 s a la vista la última acción antes de la transición. Lo que se mueve dentro de `s.paint` o `s.frame` no lo ve: di cuándo termina con `s.lands(t)`.

**Cámara.** `s.camera(t, {x, y, zoom, rotate, dur})`: el punto del mundo que queda al centro. El mundo puede ser más grande que el cuadro. Giros de 90° como máximo. Los textos quedan pegados al cuadro: cuida que, al llegar la cámara, caigan sobre aire y no sobre líneas.

### Movimiento
Las entradas ya traen las curvas medidas de la casa: llegan rápido, se pasan un poco y se asientan con peso. No les pongas `ease` salvo que quieras otra cosa. Que entren no basta: **algo tiene que pasar después, mientras la voz habla.**

| Qué es | Cómo se mueve |
|---|---|
| Algo con peso que aterriza | `s.show(p, t, "drop", {sound: "thud"})`, si no hay un título arriba en su camino |
| Un botón, sello o aviso | `s.show(p, t, "pop")` |
| Lo que viene de otro lado o hace pareja | `"left"` / `"right"` |
| Una palabra o un nombre que debe pegar | `s.show(txt, t, "letters")`: cada letra llega estirada |
| Una pantalla, tarjeta o lista | déjala puesta y ármala: `s.parts(p, "#barra, .fila", t, "up pop left right grow stretch fade", {gap: 0.09})` (uno solo de esos modos). Dale `id` o clase a cada parte del dibujo. Deja algo puesto desde el inicio (la barra, el título): una tarjeta hueca se siente rota |
| Un precio o dato | `s.count(txt, t)`, o dentro de un dibujo `s.count(p, t, {part: "#precio"})`. Escribe el número final |
| Tocar un botón | `s.click(boton, t)`: el cursor llega, presiona, el botón cede y sale una onda. `t` es el instante del clic (desde `s.at(0.75)`). No dibujes el cursor a mano ni le sumes un círculo de color encima: taparía lo que se tocó. Después del clic, que algo cambie a la vista |
| Algo recibe un golpe, afirma, cede o brinca | `s.react(p, t, "hit | nod | dip | jump", {amount})` (uno). `amount`: 1 normal, 2 máximo. Vuelve solo a su lugar |
| Fondo, luces o cámara que respiran | `s.drift(p, {x: 24, y: 10})` por segundo, o `s.drift("camera", {scale: 0.012})`: nunca se frena y la empuja la música |

- Cada movimiento tiene causa: el botón cede **porque** lo tocan; la tarjeta vecina hace `hit` **porque** otra aterriza a su lado. Pon la reacción 0.05 a 0.2 s después de lo que la provoca.
- Contrasta: una acción grande por escena y las demás chicas. Si todo rebota igual, nada importa. No repitas la misma entrada en todas las piezas.
- Un dato entra con su palabra, `s.word(…)`, nunca con un segundo fijo: si el precio sale antes de que se diga, se siente desfasado.
- No escondas piezas con `opacity: 0` para sacarlas luego: usa `s.show`.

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
- Ninguna escena llega vacía: el lugar, la mesa, la tarjeta o el título van puestos **sin** `s.show`, y así viajan con ella; después entra lo demás. Las luces y los fondos no cuentan.
- En vertical, los textos se quedan arriba de y 1150, pero el mundo llega hasta el borde de abajo: piso, mesa, ola, sombra, la misma pantalla que se sigue. Un tercio de cuadro vacío se siente sin terminar.
- El subtítulo no cae encima de una tarjeta ni de un dibujo. Acomoda las piezas arriba de él o muévelo con `captions: {y}`.
- Cada escena cambia mientras la voz habla: reparte las acciones con `s.word`. Más de 2 s sin voz ni movimiento no sale.
- Dibuja lo que cuenta la frase, reconocible y con partes que se mueven; no un ícono que aparece. Nada atraviesa a otra cosa por accidente.
- No hace falta texto en todas las escenas. Cuando vaya, que aporte algo que el subtítulo no dice.

### Cuando algo toca, sostiene, contiene o tapa a otra cosa
- Un recipiente son dos dibujos: fondo, luego lo que lleva dentro con su sombra, y encima el borde de enfrente. Un pellizco es índice detrás, objeto, pulgar delante.
- Donde dos cosas se tocan hay una sombra corta. Si tienen colores parecidos, una línea clara las separa.
- En cada mano hecha por IA, cuenta los dedos.

### Un personaje en varias poses
- Primero su imagen base; todas las poses salen de ella con `from_assets`. En una acción (golpear, lanzar, servir), el contacto sale de la pose de carga.
- Junta las poses y compáralas antes de animar: misma cara y ropa, dos brazos y dos piernas, y **el mismo brazo, seguido desde el hombro**, en carga, contacto y final.
- El cuerpo y la mirada van **de frente a lo que golpea o toca**, nunca de espaldas; el contacto ocurre adelante del cuerpo y el final apunta a donde se fue el objeto.
- Ya montado, `look` con 6 `times` seguidos en cada acción: ¿lo que toca está donde llega su mano?
- Si la persona señala una pose, cambia **sólo ésa**. Si otra también necesita ajuste, díselo antes de tocarla.

### Declara los contactos
Declara cada uno de esos momentos, ya terminado el movimiento: `s.touch(t, pieza, "el grano dentro del plato, con su sombra")` o `s.touch(t, {x, y, w}, "…")` en pixeles de la pantalla. Hasta 8 por video. Míralos con `look` y `times` en esos segundos.

## 7. Letras, subtítulos, música y formato
Van arriba, antes de las escenas:
- `fonts({title, body})`, archivos de `assets/`: Onest-SemiBold, Unbounded-ExtraBold (ancha, técnica), Anton (condensada, fuerte), AbrilFatface y Gloock (con remates), Fredoka-SemiBold (redonda), LuckiestGuy (cómic), Nunito-ExtraBold (suave), Pacifico (manuscrita), Poppins-ExtraBold y Poppins-SemiBold (la de siempre: sólo si la usa su marca). Todas `.ttf`. Elige la que sale de tu mundo.
- **Los subtítulos ya vienen animados.** Sin escribir nada sale `comic`: de 1 a 3 palabras, cada una entra barrida justo cuando se dice, se clava y tiembla, y el grupo sale disparado con estela. La palabra clave de cada grupo toma los colores vivos de `colors`.
  - `captions({ style: "clean" })`: el mismo movimiento con la letra del video, derecha y sin temblor. Sólo para lo serio: salud, leyes, finanzas, lujo, duelo. Un negocio cualquiera que vende va con `comic`.
  - `captions({ style: "box", y, size, font, color, active, bg, edge, round, words, upper })`: renglón quieto en una caja. Sólo si la persona lo pide.
  - En `comic` y `clean`: `colors: {pizza: "#ffb36b"}` pinta sólo las palabras que digas, `big: ["pizza"]` las agranda y `y` los mueve. Nada de `size`, `bg` ni `color`: traen lo suyo.
  - Si la persona pide «la letra animada», «la de cómic» o «la de siempre», es `comic`: quita tu `captions({…})`. Cambiar de estilo es cambiar esa palabra. Nunca digas que un subtítulo resalta o se mueve sin haberlo visto en `look`.
  - Ocupan más alto que un renglón: en vertical deja libre de y 1160 a 1390 (desde y 1000 si apila dos renglones); en cuadrado y horizontal, desde y 810.
- **La canción es real y no es opcional.** Búscala por lo que dice `direction.sound` con `media {query: "funk alegre", kind: "music"}` (prueba dos o tres búsquedas: género, ánimo, instrumento), y tráela con `media {id, name: "musica"}`. Elige por ficha y BPM: 110 a 130 para vender con energía, 85 a 100 para algo cálido. Si ninguna va, `music {style: "drive", duration, name: "musica"}`. Nada de música de caricatura salvo que el tema sea de niños.
  Luego `music({bpm})` con el BPM de su ficha, para que `s.beat` caiga con ella. Arranca sola donde ya suena llena; `music({bpm, from: 32})` elige otro segundo. Sin música, sólo a propósito: `music({mood: "none"})`.
- `format("vertical")` 1080×1920: textos entre y 240 y 1150, subtítulos en y 1270; abajo de y 880 no pases de x 930. `"square"` 1080×1080 y `"wide"` 1920×1080: textos entre y 56 y 800, x desde 80, subtítulos en y 920. Al cambiar de formato, vuelve a acomodar cada escena para ese lienzo.

## 8. Pasos
1. Dirección y canción, buscando de una vez iconos, fotos y modelos. 2. Guion con `see` y `point`. 3. Muestra: portada y la escena más difícil. Con el sí, las demás.
4. `node tools/build.mjs --check`: dice en un segundo TODO lo que falla y en qué escena, y cuánto durará. Corrígelo todo en una sola edición. Los AVISOS son opiniones: atiende los que mejoren el video y sigue.
5. `look` y mira la hoja como quien no sabe nada del tema: ¿se entiende sin sonido?, ¿se lee?, ¿algo chico, vacío, cortado o encimado?, ¿hay dos tarjetas disparejas?, ¿se parece a cualquier otro video?, ¿dónde está el giro y se entiende sin sonido? Mira también, con `times`, la mitad de cada transición: ningún cuadro queda vacío. Junta todas las correcciones, hazlas de una vez y mira otra vez. **Dos vueltas de `look`; una tercera sólo si algo quedó roto.**
   **El movimiento no se ve en cuadros sueltos**: pide `look` con 6 `times` seguidos cada 0.08 s en la entrada más importante, y otros 6 en una reacción o clic. ¿Llega, se pasa y se asienta?, ¿algo responde?, ¿o sólo aparece?
6. En cada contacto: ¿qué va delante y qué detrás?, ¿hay sombra donde se tocan?, ¿cabe?, ¿choca con un texto?

Fotos de la persona: `assets/ref-1.jpg`…, grandes y en su proporción; el logo no se recorta ni se repinta.
**No toques** `assets/engine.js`, `curves.js`, `captions.js`, `base.css` ni `tools/`. Nada de ligas remotas, `<audio>`, azar, relojes, bucles sin fin ni `!important`. Ghosty y otras marcas, sólo si las piden.
