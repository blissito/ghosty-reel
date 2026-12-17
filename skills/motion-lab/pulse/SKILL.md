---
name: pulse
description: |
  Video vertical 2D con voz, subtítulo palabra por palabra y música propia a 120 pulsos. Cada escena es un bloque de
  film.html cuyo inicio y largo salen de su voz; todo cae en el pulso. build.mjs revisa y arma sin navegador.
triggers:
  - "video de una oferta, noticia o producto con voz y mucho ritmo"
  - "video de negocio que un modelo chico pueda editar sin romperlo"
---

# pulse

Sale del video de DeepSeek V4.1 Flash (16-dic-2026). `film/` es el paquete completo; lee `film/GUIDE.md`.

1. Copia `film/` a tu carpeta. Edita `lines.json` y `film.html`. `node tools/build.mjs --check` revisa en un segundo, aun sin voz.
2. Pon `voice/<id>.wav` de cada renglón. `node tools/build.mjs` escribe `index.html`, `audio.m4a` y `film.json`.
3. Requiere Node 22, Python 3 con numpy, y ffmpeg. Sin Chrome ni `npm install`.

| archivo | qué es |
|---|---|
| `film/film.html` · `lines.json` | lo que se edita; trae de ejemplo una pastelería, sin personaje |
| `film/scenes.html` | más escenas para copiar: gráfica, foto, conversación, lista, Ghosty |
| `film/assets/engine.js` | tiempos, piezas, cortinillas, karaoke y revisión de encimes; corre igual en Node |
| `film/tools/build.mjs` | ensaya el guion con DOM y gsap simulados: saca efectos, marcas y errores con su línea |
| `film/tools/audio.py` | segundo de cada palabra, música según las escenas, efectos y mezcla |
| `example-deepseek/` | el video original hecho con la plantilla (se copia encima de `film/`) |
| `tools/shots.mjs` | hoja de cuadros para revisar en la Mac |

## Lo que costó
- El largo de una escena depende de cuándo termina de armarse, y eso sólo se sabe corriendo el guion: build repite el ensayo hasta que los largos ya no cambian. Por eso ninguna entrada se amarra a `s.end`.
- Los golpes van en una capa interior (`.n`) y la posición en la exterior: `kick` regresa a cero sin borrar un `move`.
- Los anchos de letra salen de la fuente (cmap y hmtx), así que «no cabe» y «se encima» se saben sin navegador.
- Sin `voice/words.json` los tiempos por palabra se estiman por sílabas y pausas reales: ~0.1 s de error mediano contra la transcripción, 0.3 s en el peor caso.
