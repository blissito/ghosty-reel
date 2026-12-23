# rayo: cómo hacer el video

Reel vertical (1080×1920) de 15 a 26 s, con música y **sin voz**. Un celular con un video gris y vacío; llega Yivi, la nave, y con su rayo baja una por una las cosas del negocio. Al terminar, el video se pinta de color, entra la música, Yivi baila y cierra con la acción.

Editas **un archivo**: `film.html`. Los tiempos, el acomodo, la música y los sonidos salen solos de lo que escribas.

## Pasos
1. Cambia `colors` y **todas** las escenas. No dejes nada del ejemplo (el café, la taza).
2. `node tools/build.mjs --check` revisa en un segundo y dice qué falta y en qué renglón.
3. `look` y míralo como lo vería un cliente.

## Las cuatro escenas (siempre estas, en este orden)
| type | qué se ve | qué lleva |
|---|---|---|
| `gancho` | la pregunta, grande y completa desde el primer cuadro; luego sube el celular vacío | `lines`: 1 a 4 renglones de unas 12 letras |
| `baja` | Yivi baja las cosas | `title`: 1 o 2 renglones de unas 18 letras · `things`: de 2 a 7 cosas |
| `color` | el video se pinta, entra la música y Yivi baila | `title` opcional (sin él se queda el de antes) · `seconds` para que baile más |
| `cierre` | la acción y el botón | `title`: 1 o 2 renglones · `button`: la dirección o la acción, máx. 30 letras |

`label` es cómo se llama esa parte.

## Guion
- El gancho es una **pregunta directa sobre la situación real del cliente**: «¿Tu perro / se rasca?». Se entiende sola: es la miniatura.
- `title` de `baja` dice qué hace el negocio; el de `cierre` empieza con un verbo: «Agenda hoy», «Pide tu visita».
- Frases completas y concretas, de tú. **Nunca inventes** precios, horarios, direcciones ni promesas.

## things: lo que baja Yivi
Bajan en el orden de la lista. Va **por lo menos un objeto** (máximo 2) y hasta 5 letreros. Lo mejor: un objeto y 2 o 3 letreros. Primero el objeto, luego los letreros en el orden en que se leen, de arriba a abajo.

- **Letrero:** `{ sign: "RECIÉN", color: "#8483e0" }`. De 3 a 12 letras; juntos forman una frase corta: CAFÉ / RECIÉN / HECHO.
- **Objeto de la casa:** `{ what: "taza", color: "#ff8d7a" }`. Hay: taza, botella, bolsa, caja, regalo, maceta, libro, pastel, pesa, pelota, casa, corazon, estrella, hueso, diente, camara, llave, playera.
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

El objeto es lo que dice de qué es el negocio: que se reconozca de un vistazo. Si nada de la lista le queda, ármalo; no pongas uno que no tenga que ver.

## Colores
`colors({ sky, planet, screen, button, extra })`, siempre `#rrggbb`. `sky` es el espacio: **oscuro**, porque los títulos van en crema encima. `screen` es el color del negocio: el del video cuando se pinta. `planet` claro. Los letreros se distinguen entre sí y del espacio; la letra oscura o clara se escoge sola.

## Música
`video({ mood })`: `"playful"`, `"warm"` o `"urgent"`. Cada uno es una canción real, grabada por un artista y de dominio público (CC0: se puede usar en anuncios y no hay que dar crédito): juguetón = «Everything is groovy» de Komiku; cálido = «After Party» de Loyalty Freak Music; urgente = «Road 2 Fight» de Komiku. Se acerca bajita desde 4 s antes y queda completa cuando el video se pinta; antes sólo suenan el saludo de Yivi, su rayo y una nota por cada cosa que se posa.

## Voz (sólo si la piden)
`lines.json` empieza vacío (`[]`) y así se queda. Si piden voz: agrega `{"id","text","say"}` (en `say`, números y siglas con letras) con el **mismo `id` de su escena**. La escena se alarga hasta que quepa la frase.

## No toques
`assets/engine.js`, `base.css`, `tools/`. Yivi siempre es la que baja las cosas: no la quites, no la repintes ni le pongas texto encima. Nada de `<style>`, ligas, azar ni relojes.

## Ejemplo: de la cafetería a una veterinaria
`sky` "#1f5f5b", `screen` "#ffd98a", `button` "#ff9f7a" · gancho «¿Tu perro / se rasca?» · baja «Lo revisamos» con `{ what: "hueso" }` y `{ sign: "BAÑO" }` · cierre «Agenda hoy» con su dirección. Se quitaron la taza y los tres letreros del café.

## Canción
Si la persona quiere una canción en vez de la música del estilo, guárdala como `assets/musica.mp3` (de la galería: `media {id, name: "musica"}`; propia: `music {style, name: "musica"}`). Se acerca bajita y queda completa cuando el video se pinta, en bucle si es corta y más bajita bajo la voz. Para volver a la música del estilo, bórrala.
