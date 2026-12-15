---
name: pixel-springs
description: |
  DEFAULT de la casa para videos 2D en pixel art. Motor en un canvas de 216×384 (×5) donde
  los personajes, la herramienta, las tarjetas y la cámara son resortes simulados, no curvas. Todo en código.
triggers:
  - "video / short / reel en pixel art"
  - "pixel art con feeling spring"
  - "Ghosty en pixel que pelea, brinca o repara"
origin: short-ghosty-caza-bugs (15 dic 2026)
---

# pixel-springs

Ejemplo vivo: `preview.mp4` (Ghosty repara los bugs de una app, 14 s). Se parte copiando esta carpeta completa.

## Cuándo NO
- UI que deba leerse real (va con la app de verdad) o piezas en 3D.

## Cómo aplicarla
1. Copia la carpeta a `videos/<short>/`. Escribe primero la historia: cada golpe o salto debe cambiar algo del producto.
2. En `engine.js` cambia el bloque «guion» (`BITE`, `HIT`, `FIX`, `MOVES`), los sprites, `room`/`monitor`/`card` y los
   textos de `index.html`. Se quedan `spring`, `sprite`, partículas, `burst`, `crescent` y la ola noche → día.
3. `npx hyperframes render --fps 60` (~11 s para 14 s de video). Mira cuadros alrededor de cada golpe y corrige.
4. `python3 tools/mezcla.py` (numpy) escribe `assets/mezcla.wav`: córrelo antes de renderizar. Sintetiza efectos y música; termina en ~−15.5 LUFS. Pide a una persona que lo escuche.

## Los resortes
`spring(k, c, goal(t), kicks)` simula una vez al cargar y se lee en cualquier `t` (determinista).

| pieza | k | c | qué da |
|---|---|---|---|
| tarjeta o piso que recibe el golpe | 260–300 | 7 | se hunde y rebota varias veces |
| cuerpo (aplastar y estirar) | 560 | 15 | rebote corto; tope ±20 % |
| herramienta que flota detrás | 260 | 15 | llega tarde y se pasa |
| giro de la herramienta | 420 | 25 | cabeceo sin quedar chueca al golpear |
| sacudida de cámara | 420–520 | 9 | vibra y se apaga |

La trayectoria (`MOVES`) es balística y la pone el guion; los resortes reaccionan a ella. `kicks` = empujones en el
segundo exacto del contacto.

## Receta de un golpe
Anticipación → tajo de 5–6 cuadros (la herramienta se esconde dentro) → silueta blanca ~0.09 s + estrella 0.2 s →
pedacería con freno de aire → la pieza se repara 0.12–0.15 s después, con su propio rebote.

## Trampas
- Escala entera siempre; nunca mezclar tamaños de pixel sin querer.
- Ghosty: `ghosty.js` (26×30, aprobado). Sin brazos y sin boca: lo que usa flota a su lado.
- Los bugs con lunares parecen catarinas: caparazón por segmentos y ceño.
- Nada se atraviesa: revisar tarjetas contra herramienta al subir y al rebotar.
- Titulares con `white-space: nowrap`, margen ≥ 60 px, y cambio de color sincronizado con la ola de luz.
- El CTA manda a la página que promete lo que se vio (bugs → `/factory`, Excel → `/apps`).
- Si se estudia un video ajeno, sólo se toma el feeling: personajes, escenario y coreografía son nuestros.

## Fondo con un modelo de imagen
Los personajes y los resortes van en código; el escenario puede salir de un modelo de imagen.
1. Pide 3 fondos de día: vista frontal, pared lisa para el texto, piso en la altura
   donde pisan los personajes, centro libre de muebles, utilería sólo en las orillas, sin texto ni personas.
2. Edita el elegido para quitar lo que estorbe y saca de ESA imagen la versión de noche. Sale corrida unos pixeles: se
   alinea por anclas en `tools/bg.py`, que además baja todo a 216×384 con paleta corta y escribe `bg.js`.
3. `room()` elige día o noche por pixel con `lit(x, y)`; lo que cuelga (papel picado, plantas) se mece con `sway`/`flap`.
4. Repisas, mesa y reloj siguen en código porque reciben golpes. Cuida que la ropa contraste con el zócalo.
