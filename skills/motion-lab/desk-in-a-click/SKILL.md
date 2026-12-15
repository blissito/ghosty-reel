---
name: desk-in-a-click
description: |
  Escritorio 3D de una app: el cursor pica tres íconos de una barra de tela, cada pantalla se desenrolla como hoja y la
  cámara se aleja hasta ver todo junto; el cursor se convierte en el personaje y baja un letrero con el cierre.
triggers:
  - "video 3D de producto / enseñar las pantallas de una app"
  - "hojas que se desenrollan, barra que se ondula, cursor 3D"
  - "versión de un-solo-clic para otra marca"
origin: un-dia-en-clic (15 dic 2026), a partir de un loop de 3 s de juancioffi
---

# desk-in-a-click

Ejemplo: `preview.mp4` (13.1 s, 1080×1920, 30 fps). Three.js dentro de HyperFrames.

## Cómo aplicarla
1. Copia la carpeta a `videos/<short>/` y corre `npm install`.
2. Escribe UNA historia que pase por las tres pantallas (Ana pregunta → su cotización → su cita). No tres demos sueltas.
3. Cambia las pantallas en `src/ui.js` (canvas 2D, 300 px por unidad). Cada una recibe `u` = segundos desde su clic.
4. Ajusta en `src/main.js`: `ICONS`, `sheets` (posición, tamaño, color del reverso), `CLICK`, `FLY` (cursor), `CAM`.
5. `node tools/shot.mjs salida.png 5 12 0 1.4 2.9 …` saca fotos en segundos (12 = pasadas por cuadro).
6. La música y la voz no vienen en el repo: pon tu mezcla en `assets/mezcla.wav` (o quita el `<audio>` de `index.html`). Luego
   `npm run build && npx hyperframes render --fps 30 --browser-gpu -w 2 -o out/<tres-palabras>.mp4` (~1 min en la M4).

## Por qué parece render de estudio
`renderAt` promedia 36 pasadas por cuadro moviendo tiempo, lente, subpíxel y luces. De ahí salen a la vez el desenfoque de
movimiento y de lente, el suavizado y las sombras de área. Con 12 pasadas los textos en movimiento se ven repetidos.

- **Hoja** (`Sheet`): lo que falta por abrir va en espiral sobre un cilindro que se adelgaza; al final ondea y levanta una esquina.
- **Barra** (`ripple`): sólo se mueve z, con una onda amortiguada que sale del ícono.

## Trampas que ya costaron
- **Ghosty:** la mica lleva SU reflejo aprobado (ventana suave sobre fondo oscuro), sin destello directo de las luces y sin
  proyectar sombra. Con las luces móviles salían chispas en los ojos y la cara. Los ojos son negro plano.
- El resplandor necesita muestras giradas por píxel y tope de brillo, o repite los destellos en puntitos.
- El cursor sube junto con la tecla después del clic, o la atraviesa.
- Para leer un panel de 4.5 de ancho, la cámara va a ~17; a 12 sólo cabe el ícono.
- Lo importante queda arriba de y = −6.3: abajo lo tapa TikTok.
- Clics cada 2.5 s (4 tiempos a 96 bpm), para que caigan con una pista de ese tempo.
- **Otra marca sobre fondo oscuro**: baja `specularIntensity` y `clearcoat` de barra y hojas o se ven grises, calcula el resplandor con el canal más alto o el amarillo suelta un halo rojo, y marca los tramos lineales de `CAM` con bandera.
