# pulse: cómo hacer el video

Editas **dos archivos**: `lines.json` (lo que se dice) y `film.html` (lo que se ve). Todo cae solo en el pulso de la música.

## Pasos
1. Escribe el guion en `lines.json`: `[{"id","text","say"}]`. `text` = subtítulo literal. `say` = lo mismo escrito para la voz: números y siglas con letras («39» → «treinta y nueve»).
2. En `film.html` cambia arriba `COLORS`, `icons`, `TEXT` y el dibujo del producto. Luego las escenas. Cada `scene("id", …)` usa el renglón con su mismo id.
3. `node tools/build.mjs --check` revisa en un segundo. Si falla, dice qué y en qué línea: arréglalo y repite.
4. `node tools/build.mjs` arma `index.html`, `audio.m4a` y `film.json`. Requiere `voice/<id>.wav` de cada renglón (la pone Studio; si cambias `say`, esa voz se vuelve a generar).

## Guion
- 4 a 6 escenas, una frase corta por escena (6 a 18 palabras). 25 a 45 s.
- Abre con una pregunta sobre la situación real de quien mira, de 10 palabras o menos. Prohibido «Tu X ya hace Y».
- Frases completas que se entienden solas. Habla a los clientes del negocio.
- **Nunca inventes** precios, cifras, fechas, sabores, direcciones ni promesas. Si no te lo dijeron, no va. Sin cifras reales no hay gráfica.
- Cierra con una acción concreta: «Escríbenos hoy y aparta tu pastel».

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

## Fotos de la persona
Son `assets/ref-1.jpg`, `ref-2.png`… Si muestran su producto o su local, van grandes: copia la escena FOTO de `scenes.html` y pon `s.photo("ref-1.jpg", {x:540, y:690, w, h})` con `w` y `h` en la **misma proporción** de la foto (máximo 860 de ancho y 900 de alto), para no recortarla. El logo va con `s.logo("ref-2.png", {x,y,r})`: no se recorta ni se repinta. Con foto del producto ya no dibujes ese producto: repite la foto, más chica, en la portada o en el cierre.

## Iconos y dibujos
Hay: search doc calendar clock cake gift tree heart star chat phone camera store truck cart money pin scissors cup bag house people.
Otro icono, en `icons({...})`, lienzo 100×100, sólo líneas: `taza: '<path d="M16 34H70V84H16Z"/><path d="M70 44Q90 50 70 66"/>'`.
Dibujo grande: formas sólidas en 200×200 con `fill="main"` (nombres de COLORS), como `CAKE`. Dibuja un objeto que se reconozca: el producto del negocio. Sin degradados, sin contorno grueso, sin sombra dura.

## Personas
Clientes, pacientes o empleados van con `s.person({x, y, r, who})`: busto plano recortado limpio dentro de su círculo. `who`: 0 mujer de pelo largo · 1 hombre de pelo corto · 2 mujer de chongo · 3 hombre rizado con barba · 4 mujer de cola de caballo · 5 hombre con lentes. `color` es el fondo del círculo; la playera cambia sola si se confunde con él (o pon `shirt`). **Nunca dibujes personas en `icons` ni en `s.svg`**: el pelo sale como velo y la figura se sale del círculo.

## No toques
`assets/engine.js`, `base.css`, `tools/`. Nada de ligas remotas, `<audio>`, azar, relojes ni `!important`. Ghosty y otras marcas sólo si te los piden.

## Ejemplo: de la pastelería a una estética canina en León
- `COLORS`: main `#2b6f8f`, deep `#163a4b`, soft `#b7dfd0`, peach `#f3b79b`.
- `icons`: `paw: '<circle cx="28" cy="40" r="8"/><circle cx="50" cy="28" r="8"/><circle cx="72" cy="40" r="8"/><path d="M50 50Q76 70 64 82Q50 74 36 82Q24 70 50 50Z"/>'`. Cambia `CAKE` por un perro o una tina.
- Guion: «¿Tu perro ya necesita un baño?» / «En León bañamos y cortamos el pelo a tu perro.» / «Puedes bañarlo en el patio y terminar empapado. O puedes traerlo con nosotros.» / «Aparta su baño hoy con un mensaje.»
- Escenas: pregunta (perro + iconos `clock`, `scissors`, `heart`), oferta con `paw`, antes/ahora cambiando textos, iconos y las palabras de `s.word(...)`, y cierre con `s.button("Aparta su baño")`. Se quitó «agenda» completa.

## Canción
Si la persona quiere una canción en vez de la música del estilo, guárdala como `assets/musica.mp3` (de la galería: `media {id, name: "musica"}`; propia: `music {style, name: "musica"}`). Suena ésa en todo el video, en bucle si es corta y más bajita bajo la voz; los efectos siguen. Para volver a la música del estilo, bórrala.
