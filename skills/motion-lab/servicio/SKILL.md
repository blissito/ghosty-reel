---
name: servicio
description: |
  Ghosty presenta un negocio de servicios (escuela, consultorio, taller, despacho): servicios con precio, cómo se empieza,
  la cita que se aparta, opiniones y cierre. Tarjetas de interfaz con Ghosty al lado, voz, karaoke y música. Tres formatos.
triggers:
  - "video de un servicio, consultorio, escuela o taller presentado por Ghosty"
  - "video para que agenden una cita o una clase de prueba"
---

# servicio

Motor de `tienda` (pulse) + Ghosty de anfitrión (`s.host`) y cuatro tarjetas nuevas: `menu`, `steps`, `booking`, `reviews`.
`film/` es el paquete completo; lee `film/GUIDE.md`. Ejemplo: Academia Puente, escuela de inglés en Mérida.

1. Copia `film/` a tu carpeta. Edita `lines.json` y `film.html`. `node tools/build.mjs --check` revisa en un segundo, aun sin voz.
2. Pon `voice/<id>.wav` de cada renglón. `node tools/build.mjs` escribe `index.html`, `audio.m4a` y `film.json`.

## Lo que costó
- Con `s.host()` la tarjeta usa un área más chica (`AREA_HOST`) y Ghosty se para en `HOST` de cada formato; por eso host va antes de la tarjeta.
- En la portada Ghosty va solo y grande (`alone: true`) y nunca antes de 1.5 s: el cuadro 0 es sólo la pregunta.
- `build.mjs` mete `rig.js` y `ghosty.svg` cuando el film usa `.ghosty(` o `.host(`.
