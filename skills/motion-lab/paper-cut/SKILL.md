---
name: paper-cut
description: |
  Papel recortado con stop-motion: el video se describe en scene.json (11 tipos de escena, 38 objetos, Ghosty actuando)
  y el motor acomoda letras, tiempos, voz, cortinas, música y efectos. Trae candado que revisa antes de renderizar.
triggers:
  - "short / reel en papel recortado, stop-motion o collage"
  - "video para un negocio con su historia, sin 3D"
  - "video rápido que sólo se llena con textos"
origin: «Cobra al reservar» de Deník (15 dic 2026); generalizada para que la llene cualquier agente
---

# paper-cut

Ejemplo: `preview.mp4` (una pastelería, 24.5 s). Léete `GUIDE.md`: es todo lo que hace falta para escribir `scene.json`.

1. Copia la carpeta a `videos/<short>/` y reescribe `scene.json`.
2. `node tools/build.mjs` revisa el candado, sintetiza música y efectos, y arma `index.html`. Si algo no pasa, dice qué y dónde.
3. Con voz: `voice/voice.wav` + `voice/timing.json` = `{"voice": [segundos por escena], "words": [[{"w","t","e"}]]}`. Primero la voz; la imagen se ancla a ella.
4. `npx hyperframes render --fps 30 -o out/<tres-palabras>.mp4` (~40 s para 24 s de video).

| archivo | qué es |
|---|---|
| `score.js` | cerebro puro: tiempos, tamaño de letra, cajas de texto y `problems(scene)` (el candado). Corre igual en node |
| `kit.js` `props.js` `ghosty.js` `engine.js` | papel, objetos, personaje y escenas |
| `tools/audio.mjs` | música y efectos originales desde la misma línea de tiempo |
| `tools/compose.mjs` | junta todo en un solo HTML; `sheet: [segundos]` pinta una hoja de cuadros en una imagen |
| `tools/letters.py` | letras de tijera desde Outfit (OFL): sólo se estiran los tramos rectos |

## Lo que costó
- Los objetos son rígidos: entran, giran y brincan, nunca se estiran. Sólo Ghosty se aplasta, y poco.
- 15 dibujos por segundo y el grano del papel brinca cada cuatro: ahí está el stop-motion. Subirlo lo vuelve digital y lento.
- La última cortina trae el color de la escena que sigue, y el primer renglón ya viene entrando al abrirse: nunca hay un cuadro vacío.
- Los cortes caen en medios segundos porque la música va a 120 golpes por minuto.
- Todo es función de `t`: los cuadros se pueden pedir en cualquier orden.
- Para agregar un objeto: una función en `props.js` dentro de 200×200 y su nombre en `PROPS` de `score.js`.
