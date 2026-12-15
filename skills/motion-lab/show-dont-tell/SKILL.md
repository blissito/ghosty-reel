---
name: show-dont-tell
description: |
  «No se lo dices. Se lo demuestras.» Short de 21 s de una marca: pregunta rayada a mano, estallido de color, silueta
  térmica, carrusel de objetos pixel art y tres golpes «haces X, así de fácil», con cierre en las letras del nombre.
triggers:
  - "una versión de se-lo-demuestras para otra marca"
  - "short de marca con trazos a mano, pixel art y mapa de calor"
origin: ghosty-demuestra (15 dic 2026), a partir de un reel de jordans-archivess
---

# show-dont-tell

Ejemplo: `preview.mp4`. Se parte copiando esta carpeta completa a `videos/<short>/`. 1080×1920, 24 fps, 21.25 s.

## Qué cambia por marca
| qué | dónde |
|---|---|
| frases y sus segundos | `L1`, `L2`, `s3`, `s4`, `s5`, `hero(...)`, `s10`, `s12` en `engine.js` |
| objetos del giro (10 PNG con alfa, lado mayor 420 px) | `assets/` + `OBJ` + los `<img>` de `index.html` |
| las tres acciones | `s6` (celular: globos), `s7` (recibo: se imprime), `s8` (calendario: vuelan hojas) |
| nombre final, letra por letra | `NAME`, `LO`, `LBG`; si no tiene 6 letras, ajustar `LOOSE`, el tamaño 226 y los 0.156 s por letra |
| personaje y dirección web | `IM.ghosty` y las últimas líneas de `s12` |
| colores | `HOT LILAC DEEP LIME SUN` |

## Reglas que costaron
- **Los objetos son rígidos.** Nada de estirarlos ni sesgarlos (se ve barato): vuelan con `rigid(k, f, t, s)` sobre una
  bézier (`bz`), llegan con `land` (se pasan y regresan), giran con `sway` y luego HACEN algo que explica la frase.
- Los cortes van en una retícula de 0.625 s (96 bpm). Los golpes de la música caen en 2.5, 7.5 y 17.5 s; silencio en 4.4 s.
- Los rayos de los golpes salen hacia abajo, nunca cruzan el texto.

## Audio
- La música y la voz no vienen en el repo: pon tu mezcla en `assets/mezcla.wav` (o quita el `<audio>` de `index.html`). El ejemplo usa un break a 96 bpm y una voz de corrido con dirección de actor, partida por línea.
- `python3 tools/audio.py` (numpy) sintetiza los efectos en `assets/fx.wav`.
- `npx hyperframes render --fps 24 -o out/<tres-palabras>.mp4`
