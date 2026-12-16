---
name: ink-world
description: |
  Mundo 3D que se ve dibujado a tinta (línea clara, colores planos): planos amplios y casi vacíos, un personaje chico y
  una sola cosa en movimiento. Para contar una metáfora y vender sólo al final.
triggers:
  - "video como cómic / ilustración a tinta / estilo Moebius"
  - "paisaje dibujado con ruinas, musgo y agua"
  - "corto poético de marca, marketing sutil"
origin: corto «Mil años» de Ghosty (15 dic 2026)
---

# ink-world

Ejemplo: `preview.mp4` (24 s, 1080×1920, 30 fps, sin sonido). Three.js dentro de HyperFrames. Inspirado en el lenguaje visual
de «Echoes», de Hugo Pablo Moreno; los planos, la historia y el código son propios.

## Cuándo usarla
Una idea que cabe en una metáfora («mensajes sin contestar = ruinas»). **No** para enseñar pantallas de un producto
(`desk-in-a-click`) ni para datos y precios (`paper-cut`).

## Cómo aplicarla
1. Copia la carpeta a `videos/<short>/` y corre `npm install`.
2. Escribe primero la historia: qué quiere el personaje, hacia dónde va y qué cambia. Después, los planos.
3. `src/story.json`: textos y segundos de cada golpe (`shots` = inicio de cada plano). Úsalo también para el sonido.
4. `src/main.js`: un bloque `{ … SHOTS.push }` por plano. Los objetos son `column`, `phone`, `bubble`, `makeGround` y `makeSky`.
5. `npm run build && node tools/shot.mjs salida.png 6 1 1.8 5.5 9 …` saca fotos en esos segundos.
6. `npm run render`. Para voz o música agrega un `<audio>` en `index.html`; el repo no trae sonido. Si cambias la duración,
   cámbiala en `index.html` (aparece varias veces).

## Cómo se logra
- **Dos pases**: color plano, y {objeto, pieza, profundidad} en flotante. La tinta sale donde un vecino es de otro objeto, otra pieza o salta de profundidad.
- **Línea a mano**: la imagen se lee corrida unos pixeles con ruido. La forma queda quieta y sólo el grano cambia, a 8 dibujos por segundo.
- **Paleta mínima**: cielo, pasto, musgo, piedra y tinta. El color del personaje no se repite en el paisaje.
- **Horizonte** (`flat`): se corre la proyección en vez de inclinar la cámara, así las columnas no se caen.
- **Agua**: copias espejadas y teñidas, sin letras.

## Trampas que ya costaron
- Llenar el plano mata la escala: vacío, un objeto enorme y un personaje chico.
- El personaje mira hacia donde camina. De espaldas, los lentes van detrás del cuerpo.
- Si la línea completa tiembla, hierve: mueve sólo el grano.
- Necesita GPU: por CPU es lentísimo. Probada sólo en una Mac con HyperFrames 0.9.107; falta probarla en la nube con `ghosty video`.
- `nunito.ttf` es Nunito (licencia OFL en `assets/Nunito-OFL.txt`).
