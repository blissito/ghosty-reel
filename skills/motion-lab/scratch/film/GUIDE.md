# Desde cero: cómo hacer el video

Aquí no hay plantilla: `film.html` llega **vacío** y tú escribes la historia y todas las escenas. El motor ya trae la voz (Santa), la música, los subtítulos que se encienden palabra por palabra, las cortinillas, los sonidos, los tres formatos y las revisiones. Editas **dos archivos**: `lines.json` (lo que se dice) y `film.html` (lo que se ve). Todo cae solo en el pulso de la música.

## 1. Primero la historia, en tres renglones
Antes de escribir una sola escena, escribe esto como comentario arriba de las escenas en `film.html` y respétalo:
```js
// ABRE:  ¿Pregunta directa al espectador sobre su situación real? (10 palabras o menos)
// CIERRA: acción concreta con verbo y cómo hacerla («Escríbenos por WhatsApp y aparta tu lugar»)
// SE LLEVA: lo que el espectador recuerda del negocio, en una frase
```
- **Prohibido** abrir con «Tu X ya hace Y. Ahora Z.» o «¿Y si tu X…?». Abre con su situación: «¿Se te acabó el café a media mañana?».
- Circular: el objeto de la portada **vuelve transformado** en el cierre (la taza vacía regresa llena).
- Un solo hilo: pregunta → el problema que vive → lo que hace el negocio → la prueba o el cómo → la acción. 4 a 6 escenas, 25 a 45 s.
- Frases completas y concretas que se entienden solas, sin «esto», «la suya» ni pronombres que apunten a otra frase. Habla a los clientes del negocio, de tú.
- **Nunca inventes** precios, cifras, fechas, direcciones, teléfonos, páginas ni promesas. Si no te lo dijeron, no va. Sin cifras reales no hay gráfica.

## El look: cada video se ve distinto
Desde cero **no es una plantilla**: cada video tiene su propia cara. Arriba de `film.html`, junto a `format`, elige con `look("…")` las letras y el subtítulo que van con el negocio:
- `clasica`: tecnología, servicios, apps (la de pulse: úsala sólo si la piden).
- `elegante`: joyería, bodas, florerías, spa, restaurantes finos, despachos.
- `divertida`: juguetes, dulces, fiestas, fans, mascotas, niños.
- `fuerte`: gimnasios, talleres, ferreterías, deportes, ofertas de impacto.
- `suave`: salud, bebés, limpieza, panaderías, cuidado personal.
- `moderna`: tiendas en línea, diseño, música, moda urbana.
- `editorial`: librerías, cafés de especialidad, revistas, galerías, cursos.
- `manuscrita`: repostería, cafeterías de barrio, artesanías, regalos hechos a mano.

- Elige por el negocio y sus fotos, no por costumbre. **No uses `clasica`** salvo que la persona la pida: es la cara de otra plantilla.
- `COLORS` también sale del negocio: de su logo, sus fotos o su producto (las libretas rosas → rosa y lila; el taller → azul y amarillo). Nunca dejes los colores de ejemplo.
- Varía también la composición: no todas las escenas con el mismo fondo de puntos (`waves`) ni la misma cortinilla. Usa `split`, fondos de color lleno, fotos grandes y `marquee` cuando ayuden a contar.
- Si la persona pide otra letra («más elegante», «más divertida»), cambia el `look` y revisa que todo siga cabiendo.

## 2. Cada escena: un objeto concreto que se mueve
- **Ninguna escena de puro texto.** Cada una tiene un objeto que se reconoce (una taza, una llave, una bicicleta, un frasco, una caja), dibujado en SVG. Nada de diagramas ni flechas sueltas.
- **Grande y llenando el cuadro:** el objeto principal mide en vertical al menos 605 de ancho (~60 %; mejor 620–700) y en cuadrado y horizontal al menos 486 (el motor lo exige). Nunca un ícono chico perdido en el fondo.
- **El dibujo llena su caja:** el `viewBox` es justo el tamaño del dibujo, sin margen grande alrededor (si la bota ocupa la mitad del lienzo, se ve de la mitad del tamaño que pediste). Y **contrasta con el fondo**: nunca del mismo tono que el `bg` de su escena; si el fondo es café, el objeto va claro.
- **Apila y el motor centra:** título, objeto justo debajo y lo demás (etiqueta o botón) justo debajo del objeto, en una sola columna sin huecos grandes (en cuadrado y horizontal puede ir texto a la izquierda y objeto a la derecha). El motor centra ese bloque en el área segura, arriba del subtítulo; no lo empujes tú hacia arriba ni hacia abajo.
- **Con vida, no quieto:** cada objeto hace **2 o 3 acciones** que siguen la frase (entra con peso, luego una parte se mueve —la rueda gira, la tapa se abre, el líquido sube, la cola se mueve— y al final un remate: brillo, rebote o sello). Dale `id` a sus partes y muévelas (ver «Mover partes de un dibujo»). Un ícono que sólo aparece no cuenta.
- **El cierre:** el objeto de la portada regresa transformado y grande, y la acción va en un `s.button` grande (deja su tamaño por defecto o más) justo debajo, con el verbo al frente.
- El objeto cuenta lo que dice la frase en ese momento: entra o cambia con `s.word("palabra")`.
- **Quieta y completa al menos 2.5 s** ya armada antes de la cortinilla (el motor lo exige; no le pongas `hold` menor). Si no cabe, recorta texto, nunca el tiempo de lectura.
- Cortinillas: cada escena con su `enter`, sin repetir dos seguidas. Duran lo que trae el motor (0.6 a 0.9 s).
- La portada (`s.cover`) es sólo la pregunta, completa desde el primer cuadro: es la miniatura. Ahí no sale subtítulo (el motor lo deja entrar cuando la pregunta sube a su lugar). El objeto entra después del golpe 2.
- El subtítulo vive en su franja de abajo (y ≈ 1284 en vertical, 930 en cuadrado y horizontal): ningún texto ni objeto se mete ahí.
- Movimiento con peso y sin bucles infinitos (`repeat` siempre con número). `dance` deja vivas las piezas al ritmo.
- Estilo plano: rellenos sólidos, formas redondeadas. Sin degradados, grano, contorno negro grueso ni sombra dura.

## Pasos
1. Historia en tres renglones (arriba). Luego el guion en `lines.json`: `[{"id","text","say"}]`, un renglón por escena. `text` = subtítulo literal. `say` = lo mismo escrito para la voz: números y siglas con letras («39» → «treinta y nueve»).
2. En `film.html`: `COLORS` del negocio, `icons` propios, el dibujo grande del objeto en una constante, y las escenas (`scene("id", …)` usa el renglón con su mismo id). Escríbelo completo con `write`.
3. `node tools/build.mjs --check` revisa en un segundo. Si falla, dice qué y en qué línea: arréglalo y repite.
4. `look` y mira la hoja como cliente: ¿se lee todo?, ¿nada cortado, encimado ni vacío?, ¿cada escena tiene su objeto y se mueve?, ¿el cierre trae la acción? Corrige y vuelve a mirar.

## Mover partes de un dibujo
Dale `id` a las partes del SVG y anímalas en la línea de tiempo de la escena (GSAP dentro de un `<svg>`: siempre `svgOrigin`, nunca `transformOrigin`):
```js
const mug = s.drop(s.svg(MUG, { x: 540, y: 760, w: 520, view: "0 0 200 200" }), s.beat(2));
s.tl.set(mug.querySelector("#cafe"), { scaleY: 0, svgOrigin: "100 170" }, s.beat(0));
s.tl.to(mug.querySelector("#cafe"), { scaleY: 1, svgOrigin: "100 170", duration: 1.2, ease: "power2.out" }, s.word("lleno"));
s.tl.to(mug.querySelector("#vapor"), { y: -12, opacity: 0.9, duration: 0.8, yoyo: true, repeat: 3 }, s.word("lleno") + 0.6);
```
Lo que deba empezar oculto, ponlo con `s.tl.set(pieza, {…}, s.beat(0))`. Para algo que depende del tiempo cuadro a cuadro: `s.frame((t) => { … })` (`t` en segundos del video; la escena empieza en `s.start`). Todo sale de `t`: nada de azar ni relojes.

## Una escena
```js
scene("oferta", { bg: "main", enter: "ball", label: "Oferta" }, (s) => {
  s.waves();                                                    // fondo de puntos
  const badge = s.fall(s.icon("cake", { x: 540, y: 510, r: 200, color: "white" }), s.beat(0));
  s.rise(s.text(TEXT.offer, { y: 770, size: 92, align: "center" }), s.beat(0.5));
  s.dance(badge, { nod: 7 });                                   // sigue el pulso
});
```
Crear pieza → darle entrada con un tiempo → `dance`. Quita, mueve, duplica o agrega bloques completos: los tiempos, la música y los efectos se acomodan solos. Para duplicar: id nuevo y renglón nuevo. La escena dura lo que su voz, y al menos 2.5 s quieta ya armada.

**Opciones:** `bg` un color, o dos `["mist","soft"]` partidos en `split` (760) · `enter`: `ball`, `halves`, `columns`, `disc`, `burst` (no repitas dos seguidas) · `colors` de la cortinilla · `soft: true` música tranquila · `captions: false` si el texto ya está en pantalla · `voice: false` sin voz · `label`.

**Cortinillas (`enter`):** tapan el cambio de escena y van **encima** de las dos: no son parte de ningún dibujo. Empiezan hasta 1 s antes de su escena, así que se ven sobre la escena anterior. Si piden quitar o cambiar algo que cae, cruza o tapa justo antes de un cambio de escena, es el `enter` de la escena **que sigue**: cambia eso y no toques el dibujo.
- `ball`: cae una bola del color de la escena nueva y crece hasta taparlo todo · `halves`: dos mitades se cierran · `columns`: tres columnas suben y bajan · `disc`: un círculo enorme pasa de arriba abajo · `burst`: cuatro círculos salen del centro y caen.
- `enter: "ball", from: { x, y, r }`: **no cae nada**; un círculo que ya está en pantalla (un día del calendario, un botón, una rueda) crece hasta ser la escena que sigue. `x`,`y`,`r` = centro y radio de ese círculo en el lienzo, y `bg` de la escena nueva = su mismo color. En un `s.svg` de ancho `w` y lienzo 200: x del círculo = x del dibujo + (cx − 100) × w/200; igual en y.

**Tiempos, nunca segundos sueltos:** `s.beat(n)` = n golpes de medio segundo desde que abre la escena · `s.word("pedidos")` = cuando la voz dice esa palabra de `text` · `s.word("tienda", 2)` = la segunda vez · se les puede sumar: `s.word("hoy") + 0.2`.

**Piezas** (lienzo del formato, ver «Formato»; `x`,`y` = centro; en `text`, `button` y `bubble`, `y` = borde de arriba):
`s.text(txt,{x,y,size,color,align,lines,bold})` · `s.icon(nombre,{x,y,r,color,check})` · `s.svg(dibujo,{x,y,w,h,view})` · `s.photo("foto.jpg",{x,y,w,h})` · `s.person({x,y,r,who,color,shirt,hair,skin,check})` (una persona dentro de su círculo) · `s.logo("logo.png",{x,y,r})` · `s.button(txt,{y,color})` · `s.bubble(txt,{y,mine})` · `s.coin({x,y,r})` (moneda con $; sólo si se habla de dinero, nunca de fondo de un logo) · `s.rect({x,y,w,h,color})` · `s.floor(y)` · `s.stopwatch({x,y})` · `s.html(html,{x,y,w,h})`

**Entradas** `(pieza, tiempo)`: `pop` aparece · `rise` texto que sube · `drop` cae con peso · `fall` cae y rebota · `fly` sale de `{from:[x,y]}` · `slide` de lado `{from:"left"}`. **Después:** `s.move(p,t,{x,y,scale})` · `s.check(p,t)` · `s.hide(p,t)` · `s.kick(p,t,{y,rotation})` · `s.pulse(p,t)` · `s.scatter([p])` salen volando al cortar.

**Conjuntos:** `s.cover(pregunta,{accent})` sólo en la primera (parte los renglones sola; si la persona pide un salto, ponlo con `\n`: en `cover` y en `text` manda el tuyo) · `s.waves()` · `s.marquee("NAVIDAD")` · `s.columns([{label,value,at}])` · `s.pile(n,t,{x,y,cols,make})` · `s.send(a,b,t)` pelotita que va y vuelve · `s.steps({x,y},[[t,"1"],[t,"2"]])`.

Cada entrada ya trae su efecto. Otro: `{sound:"ding"}` (pop, swish, whoosh, ding, thud, slam, coin, zip, bloop, tick, rise).

En `scenes.html` hay más escenas para copiar: gráfica, foto, conversación, lista.

## Formato
Arriba de `film.html` va `format("vertical")`. Hay tres, y cada uno es su propio lienzo:
- `vertical` 1080×1920: el de siempre. Zonas en «Espacio».
- `square` 1080×1080: contenido entre y 70 y 900, subtítulos en y 930–1040. Título a 64–80; nada menor de 34.
- `wide` 1920×1080: contenido entre y 70 y 900 y entre x 80 y 1840, subtítulos en y 930–1040. Título a 72–90.
- En `square` y `wide` ningún texto empieza antes de x 80: la orilla izquierda es de la plataforma.
Si piden otro formato, cambia esa línea y **vuelve a acomodar todas las escenas** para ese lienzo: nunca franjas, ni el vertical encogido o recortado. Lo que dice la voz y el guion no cambian.
- `wide`: aprovecha lo ancho. Texto a la izquierda (x 100–900) y el objeto grande a la derecha (x 1300–1500), o el objeto al centro con textos a los lados. Columnas, pilas y listas van en renglón, no en torre.
- `square`: como el vertical pero más compacto: título arriba (y 80–200), objeto al centro (y 300–700), una línea o botón abajo (y 740–880). Piezas y letras ~25 % más chicas.
- La portada (`s.cover`), las cortinillas, `waves`, `marquee`, `columns` y los valores por omisión (`floor`, `button`) ya se acomodan solos al formato; las `x`/`y` que tú pones, no: cámbialas todas.

## Espacio (vertical)
Contenido entre y 240 y 1260; los subtítulos viven en y 1284–1396. De y 880 a 1400 deja libre x > 930. Una idea grande por escena, con aire. Título a 80–90; nada menor de 34.

## Clips: el video de la persona, en movimiento
Cuando la persona sube SU video (su producto, su local, su gente), la mesa lo deja en `assets/clip-<n>.mp4` (sin audio) y te dice cuánto dura. Va DENTRO del reel, en movimiento; nunca una foto fija sacada de él.
- `s.clip("clip-1.mp4", { from: 3 })` llena la escena con el video desde su segundo 3; corre mientras dura la escena. Va primero en la escena: todo lo demás se pinta encima.
- Ventana en vez de pantalla completa: `s.clip("clip-2.mp4", { from: 0, w: 820, h: 1100, y: 900, round: 40 })`; fuera de la ventana se ve el `bg` de la escena.
- **Córtalo al ritmo de la voz** (`cuts`): `s.clip("clip-1.mp4", { from: 0, cuts: [{ at: s.word("Vegeta"), from: 25, zoom: 1.4, x: 0.6, y: 0.4 }, { at: s.word("Goku", 2), from: 0.5 }] })`. En cada `at` salta a otro segundo del mismo video; `zoom` (1 a 2.2) se acerca al punto `x`,`y` (0 a 1). Cuando la voz nombra algo que sale en el video, en ese instante se ve ESO. Repetir un tramo corto (ida y vuelta) es un chiste; dejar correr el clip con letreros encima es aburrido.
- Con cortes, junta 2 o 3 frases en una sola escena: hay menos cortinillas y el video dura menos.
- Un clip por escena. Si tienes 3 videos, repártelos: un tramo distinto (`from`) en cada escena, siguiendo lo que dice la voz.
- Encima, poco y en las orillas: título arriba o un botón abajo. El producto del clip nunca queda tapado.
- Si el build dice que el clip no alcanza, usa un `from` más chico o escribe menos voz en esa escena.

## Fotos de la persona
Son `assets/ref-1.jpg`, `ref-2.png`… Si muestran su producto o su local, van grandes: copia la escena FOTO de `scenes.html` y pon `s.photo("ref-1.jpg", {x:540, y:690, w, h})` con `w` y `h` en la **misma proporción** de la foto (máximo 860 de ancho y 900 de alto), para no recortarla. El logo va con `s.logo("ref-2.png", {x,y,r})`: no se recorta ni se repinta. Con foto del producto ya no dibujes ese producto: repite la foto, más chica, en la portada o en el cierre.

## Iconos y dibujos
Hay: search doc calendar clock cake gift tree heart star chat phone camera store truck cart money pin scissors cup bag house people.
Otro icono, en `icons({...})`, lienzo 100×100, sólo líneas: `taza: '<path d="M16 34H70V84H16Z"/><path d="M70 44Q90 50 70 66"/>'`.
Dibujo grande: formas sólidas en 200×200 con `fill="main"` (nombres de COLORS), guardado en una constante arriba (`const CUP = \`…\``). Dibuja un objeto que se reconozca: el producto del negocio. Sin degradados, sin contorno grueso, sin sombra dura.

## Personas
Clientes, pacientes o empleados van con `s.person({x, y, r, who})`: busto plano recortado limpio dentro de su círculo. `who`: 0 mujer de pelo largo · 1 hombre de pelo corto · 2 mujer de chongo · 3 hombre rizado con barba · 4 mujer de cola de caballo · 5 hombre con lentes. `color` es el fondo del círculo; la playera cambia sola si se confunde con él (o pon `shirt`). **Nunca dibujes personas en `icons` ni en `s.svg`**: el pelo sale como velo y la figura se sale del círculo.

## No toques
`assets/engine.js`, `base.css`, `tools/`. Nada de ligas remotas, `<audio>`, azar, relojes ni `!important`. Ghosty y otras marcas sólo si te los piden.

## Canción
Si la persona quiere una canción en vez de la música del estilo, guárdala como `assets/musica.mp3` (de la galería: `media {id, name: "musica"}`; propia: `music {style, name: "musica"}`). Suena ésa en todo el video, en bucle si es corta y más bajita bajo la voz; los efectos siguen. Para volver a la música del estilo, bórrala.
