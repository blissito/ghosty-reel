# rayo: cómo hacer el video

Un taller 3D: reel vertical (1080×1920) de 15 a 28 s, con música y **sin voz**. Yivi, la nave, cuenta la historia del negocio. La luz, los materiales, la letra, las curvas y la música ya están resueltos; **la historia, los mundos y las escenas son tuyos**.

Editas **un archivo**: `film.html`. Los tiempos, el acomodo y los sonidos salen solos de lo que escribas.

## Pasos
1. Piensa la historia en una frase y escoge las escenas que la cuentan. El ejemplo es sólo una manera: no lo copies si tu historia pide otra cosa.
2. Cambia `colors` y **todas** las escenas. No dejes nada del ejemplo (el café, la taza).
3. `node tools/build.mjs --check` revisa en un segundo, ensaya tus escenas libres y dice qué falta y en qué renglón.
4. `look` y míralo como lo vería un cliente.

## Las escenas
Abre con `gancho`, cierra con `cierre`; en medio van **de 1 a 6**, en el orden que pida la historia. Lo mejor: 2 o 3.

| type | qué se ve | qué lleva |
|---|---|---|
| `gancho` | la pregunta, grande y completa desde el primer cuadro | `lines`: 1 a 4 renglones de unas 12 letras |
| `lugar` | **un sitio que llena el cuadro** y cosas que actúan en él. Es la escena para contar una historia; no se programa nada | `place`, `hour`, `shot`, `title`, `things` con `does` (abajo) |
| `viaje` | Yivi cruza el espacio y llega a **otro planeta** con sus cosas. Repítelo: un planeta por idea | `title` · `things`: hasta 3 objetos y 2 letreros · `planet`, `sky`, `land`: crateres, bosque, casas, flores o liso · `ring: true` · `seconds` |
| `baja` + `color` | un celular vacío que Yivi llena cosa por cosa; luego se pinta y ella baila. Van juntas y una sola vez | `baja`: `title`, `things` de 2 a 7 (1 o 2 objetos y hasta 5 letreros) · `color`: `title` opcional, `seconds` |
| `libre` | **lo que dibujes tú**, con la misma luz y materiales | `title` opcional, `seconds`, `planet`, `sky`, `land`, `make(h)` y `draw(t, s, h)` (abajo) |
| `cierre` | la acción y el botón, en el último mundo | `title` · `button`: la dirección o la acción, máx. 30 letras |

`title`: 1 o 2 renglones de unas 18 letras. `label` es cómo se llama esa parte. En `viaje` las cosas brotan al llegar; con `beam: true` esa cosa la baja Yivi con su rayo.

**Cuál uso:** una historia que pasa en algún sitio → `lugar`, casi siempre. Varias ideas, lugares, épocas o pasos → `viaje`. Un producto o app que se arma → `baja` + `color`. Algo que pasa, se transforma o reacciona → `libre`. Si piden algo que no está en la tabla, hazlo con `libre`.

## Un lugar
```js
scene("ruta", { type: "lugar", place: "camino", hour: "dia", moves: true, title: ["Vas tranquilo", "y algo suena"],
  things: [{ what: "coche", color: "#ff8d7a", does: ["llega", "tiembla"] }] });
scene("cerca", { type: "lugar", stay: true, shot: "cerca", title: ["Cada día", "suena más"],   // sigue ahí mismo
  things: [{ who: "coche", does: "brinca", at: 1 }] });
```
- `place`: `mar`, `camino`, `ciudad`, `campo`, `cuarto` (interior) o `estudio` (liso, para lucir un producto). `ground` cambia el color del suelo y `sky` el del cielo o la pared.
- `hour`: `dia`, `amanecer`, `atardecer` o `noche`. Es lo que pone el ambiente: tranquilo → amanecer; alegre → dia.
- `shot`, la cámara: `abierto` (todo), `cerca` (una cosa llena el cuadro), `recorre` (pasa de lado a lado), `entra` (de lejos a cerca), `arriba` (desde el cielo), `abajo` (se ve enorme). `focus: "coche"` dice a quién mira. **Cambia de toma en cada escena.**
- `stay: true` sigue en el mismo sitio con las mismas cosas: así la historia continúa. Sin él, Yivi viaja a otro lugar.
- `moves: true`: el paisaje corre (el coche avanza).
- `yivi`: `izquierda`, `centro` o `derecha`, para que no tape lo importante.
- **Cada cosa** es como en «things» (`what`, `sign`, `photo`, `model` o `parts`) y además: `does`, `at` (segundo en que empieza), `size` (alto: 1.5 chico, 3 normal, 5 enorme), `x` de −3 a 3, `y` si va en alto, `z` (negativo = más lejos), `id` si hay dos iguales. Sin `x`, se reparten solas.
- `does`, una o varias en orden: para entrar `brota`, `cae`, `llega`, `cruza`, `sube`, `esta` (ya estaba); luego `tiembla`, `brinca`, `gira`, `flota`, `mece`, `crece`, `encoge`; para irse `seva`. `lasts`: cuánto dura.
- `{ who: "coche", does: … }` mueve a una cosa que ya está en ese lugar.
- Objetos sólo de aquí o que lucen más aquí: coche, barco, lancha, ballena, pez, perro, gato, sol, nube, arbol, engrane, mesa, silla.
- **En el `mar` hay agua y arena.** barco, lancha, ballena y pez van solos al agua; lo que lleve `does: "sube"` sale del agua y salpica. Lo demás se para en la arena. Para cambiarlo: `in: "agua"` o `in: "arena"`.

De 2 a 4 escenas de `lugar` cuentan bien una historia: algo pasa, algo cambia, termina distinto.

## Escena libre
```js
scene("mira", { type: "libre", label: "El ojo", title: ["Ahora lo ves", "clarito"], seconds: 4, planet: "#bfe3f5", land: "flores",
  make(h) {                                              // se arma una vez
    const eye = h.group();                               // un grupo se mueve junto
    h.part("bola", { size: [2.8, 2.8, 2.8], color: "#fff8ec" }, eye);
    h.part("bola", { size: [1.4, 1.4, 0.8], at: [0, 0, 1.1], color: "#2fb3c8" }, eye);
    return { eye, star: h.thing({ what: "estrella" }, { high: 1.2, at: [2.4, 0, 0] }) };
  },
  draw(t, s, h) {                                        // cada cuadro; t = segundos desde que llega Yivi
    s.eye.position.y = h.lerp(13, 1.35, h.drop(t, 0.1)); // cae y se asienta
    s.eye.rotation.y = 0.5 * h.sin(t * 1.7);
    s.star.scale.setScalar(h.pop(t, 1.2));               // brota
    h.yivi(1.5, 5.2, 8, "surprised");                    // x, y, giro, ánimo
  } });
```
- **Espacio:** x de −3.6 a 3.6; el piso es y = 0; las cosas van de 0 a 4.5, Yivi en 6 y el título de 7.5 a 9 (nada pasa por ahí). Lo que cae empieza en y 13. Sin `planet`, flota en el espacio.
- **Poner:** `h.part(shape, {size, at, turn, color}, grupo)`, `h.thing({what | parts | sign | photo | model}, {high, room, at}, grupo)`, `h.group(grupo)`. Para otra forma: `h.T` es three.js y `h.mat(color)` el material de la casa: `h.g.add(new h.T.Mesh(geometría, h.mat("#ff8d7a")))`.
- **Mover:** `h.pop(t, a)` y `h.drop(t, a)` van de 0 a 1 con rebote desde el segundo `a`; `h.ease(t, a, dura)` suave; `h.hang(t, a)` sube, se cuelga y cae; `h.hit(t, a)` reacciona a un golpe; `h.beat(t)` late con la música; `h.lerp`, `h.sin`, `h.cos`.
- **Cámara:** `h.cam(x, y, distancia)`; normal es 0, 3.4, 27. **Ánimos de Yivi:** idle, hello, working, happy, surprised, thinking, dance, celebrate, yes, no, shy.
- Que algo **pase**: llega, reacciona y termina distinto. Una idea por escena, con 3 a 20 piezas gorditas.

## Guion
- El gancho es una **pregunta directa sobre la situación real del cliente**: «¿Tu perro / se rasca?». Se entiende sola: es la miniatura.
- Los títulos se leen seguidos y cuentan una sola historia; el de `cierre` empieza con un verbo: «Agenda hoy», «Pide tu visita».
- Frases completas y concretas, de tú. **Nunca inventes** precios, horarios, direcciones ni promesas.

## things: las cosas
Salen en el orden de la lista. En `baja` va por lo menos un objeto; primero el objeto, luego los letreros en el orden en que se leen.

- **Letrero:** `{ sign: "RECIÉN", color: "#8483e0" }`. De 3 a 12 letras; juntos forman una frase corta: CAFÉ / RECIÉN / HECHO.
- **Objeto de la casa:** `{ what: "taza", color: "#ff8d7a" }`. Hay: taza, botella, bolsa, caja, regalo, maceta, libro, pastel, pesa, pelota, casa, corazon, estrella, hueso, diente, camara, llave, playera, lentes, ojo, coche, arbol, sol, nube, barco, lancha, ballena, pez, perro, gato, engrane, mesa, silla, labial, esmalte, tijeras, secadora, cepillo.
- **También hay, ya con su color (no llevan `color`):** hamburguesa, papas, hotdog, pizza, rebanada, dona, helado, paleta, cupcake, hotcakes, waffle, croissant, pan, huevo, sushi, refresco, manzana, platano, aguacate, zanahoria, pollo, chocolate, jitomate, brocoli, husky, shiba, zorro, caballo, vaca, venado, alpaca, pug, cerdo, oveja, cebra, pezpayaso, pezloro, pezmariposa, atun, ambulancia, escolar (camión escolar), autobus, tren, bici, semaforo, conovial (cono de tránsito), sofa (sofá), comoda (cómoda), lampara (lámpara de pie), mesaredonda (mesa redonda), librero, refri, cortina, espejo, muebletv (mueble de tele), puerta, ventana, tina, excusado, papel (papel de baño), toalla, lavadora, litera, cama, sala (sala en L), sillon (sillón), chimenea, planta, palma, estufa, fregadero, lamparita (lámpara de escritorio), buro (buró), banco, basurero, columna.
- **Foto de la persona:** `{ photo: "ref-1.jpg", name: "la terraza" }`. Sale completa, con marco; `frame: false` si es un PNG recortado.
- **Modelo 3D de la persona:** `{ model: "silla.glb", name: "silla", turn: 30 }`.
- **Lo que no está en la lista, ármalo con piezas:**
```js
{ name: "regadera", color: "#4f8fd0", parts: [
  { shape: "cilindro", size: [0.9, 0.9, 0.9], at: [0, 0.45, 0] },
  { shape: "aro", size: [0.8, 0.8, 0.14], at: [0.5, 0.55, 0], color: "#2f6aa8" },
  { shape: "cilindro", size: [0.16, 1.1, 0.16], at: [-0.7, 0.75, 0], turn: [0, 0, 40] },
] }
```
`shape`: caja, bola, cilindro, cono o aro · `size`: [ancho, alto, fondo] · `at`: el centro de la pieza [x, y, z], con el piso en y = 0 · `turn`: giro en grados. De 4 a 12 piezas gorditas y que se toquen; el tamaño final se ajusta solo.

**Nunca armes con piezas un animal ni una persona:** salen deformes. Usa los de la lista; si no está el que necesitas, pide su foto o cuéntalo con algo suyo (hueso, plato, casa).

El objeto es lo que dice de qué es el negocio: que se reconozca de un vistazo. Si nada de la lista le queda, ármalo; no pongas uno que no tenga que ver. Si dos cosas van juntas, que casen: lentes para dos ojos, dos zapatos para dos pies.

## Colores
`colors({ sky, planet, screen, button, extra })`, siempre `#rrggbb`. `sky` es el espacio, claro u oscuro según el ánimo: la letra y las estrellas o nubes se acomodan solas. `screen` es el color del negocio: el del video cuando se pinta. `planet` claro. Los letreros se distinguen entre sí y del espacio; la letra oscura o clara se escoge sola.

## Música
`video({ mood })`: `"playful"`, `"warm"` o `"urgent"`. Cada uno es una canción real, grabada por un artista y de dominio público (CC0: se puede usar en anuncios y no hay que dar crédito): juguetón = «Everything is groovy» de Komiku; cálido = «After Party» de Loyalty Freak Music; urgente = «Road 2 Fight» de Komiku. Se acerca bajita desde 4 s antes y queda completa cuando Yivi llega al primer planeta o el celular se pinta; antes sólo suenan el saludo de Yivi, su rayo y una nota por cada cosa que se posa.

## Voz (sólo si la piden)
`lines.json` empieza vacío (`[]`) y así se queda. Si piden voz: agrega `{"id","text","say"}` (en `say`, números y siglas con letras) con el **mismo `id` de su escena**. La escena se alarga hasta que quepa la frase.

## No toques
`assets/engine.js`, `base.css`, `tools/`. Yivi siempre sale: no la quites, no la repintes ni le pongas texto encima. Nada de `<style>`, ligas, azar ni relojes: en `draw` todo sale de `t`.

## Ejemplos
**Agencia de viajes:** gancho «¿Otra vez / en el sillón?» · viaje «Un día en la playa» (`land: "liso"`, planeta arena, `{ what: "pelota" }`) · viaje «Otro en el bosque» (`land: "bosque"`, `{ what: "camara" }`) · cierre «Elige tu viaje».
**Taller mecánico:** gancho «¿Tu coche / hace ruido?» · lugar `camino` con `moves` y el coche que `llega` y `tiembla` · `stay` con `shot: "cerca"` · lugar `cuarto` con dos `engrane` que giran · lugar `camino` al `atardecer`, el coche `brinca` · cierre «Agenda tu revisión».
**Estudio de yoga:** gancho «¿Hace cuánto / no respiras / con calma?» · lugar `mar` al `amanecer` con el sol que `sube` («Inhala») · `stay` con `shot: "arriba"` («Exhala») · cierre «Reserva tu clase».
**Veterinaria, con el celular:** `sky` "#1f5f5b", `screen` "#ffd98a", `button` "#ff9f7a" · gancho «¿Tu perro / se rasca?» · baja «Lo revisamos» con `{ what: "hueso" }` y `{ sign: "BAÑO" }` · cierre «Agenda hoy» con su dirección. Se quitaron la taza y los tres letreros del café.

## Canción
Si la persona quiere una canción en vez de la música del estilo, guárdala como `assets/musica.mp3` (de la galería: `media {id, name: "musica"}`; propia: `music {style, name: "musica"}`). Se acerca bajita y queda completa en ese mismo momento, en bucle si es corta y más bajita bajo la voz. Para volver a la música del estilo, bórrala.
