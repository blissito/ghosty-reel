---
name: beat-surge
description: |
  Avance que nunca se detiene y recibe un empujón en cada golpe de la música. Para marquesinas, carruseles, fondos,
  giros y cámara que hoy se mueven parejo. Un solo archivo JS sin dependencias, función pura del tiempo.
triggers:
  - "marquesina o carrusel que avance con la música"
  - "que el fondo se mueva a empujones con cada beat"
  - "que no se vea parejo, que lleve el ritmo sin frenarse"
origin: medición del reel de Cevox (@cevox__), https://www.instagram.com/reel/DeF8z3XoLdh/, 16 dic 2026
---

# beat-surge

Deriva constante más un empujón `expo.out` en cada beat. Los empujones se suman y el avance nunca se frena.

```js
const x = beatSurge(t, { beats, drift: 248, kick: 289, dur: 0.426 });   // t y beats en segundos
el.style.transform = `translateX(${-(x % loopWidth)}px)`;
```

## Cuándo usarla
- Textos o tarjetas que pasan en bucle, fondos, giros lentos, avance de cámara: todo lo que hoy lleva `ease: "none"`.
- Cuando hay música con pulso claro y no quieres un corte en cada beat.

## Cuándo NO (contención)
- Algo que debe llegar a un punto y quedarse: usa un ease normal o `spring-curves`.
- Texto que se tiene que leer completo mientras pasa, o voz sin música.
- Una sola pieza por escena; si todo empuja a la vez, cansa.

## Cómo aplicarla
1. Copiar `beat-surge.js` junto a la composición; para la marquesina y el carrusel ya hechos, copiar también `recipe.html` y editar `PARAMS`.
2. Sacar los beats: `BeatSnap.grid({ bpm, offset, duration })` o `npx hyperframes beats` con `BeatSnap.beats()` (`../_lib/beat-snap.js`).
3. Llamarla desde el `onUpdate` de un tween lineal en la timeline pausada, como en `recipe.html`.

## Parámetros
| clave | tipo | default | qué controla |
|---|---|---|---|
| `beats` | number[] | `[]` | segundos de cada golpe |
| `drift` | número/s | 248 | lo que avanza siempre (px, grados, lo que muevas) |
| `kick` | número | 289 | lo que suma cada beat |
| `dur` | s | 0.426 | cuánto tarda el empujón |

Los defaults son los medidos, en un cuadro de 1920 px de ancho a 120 BPM: 413 px por beat, 70 % de ellos en el empujón.
Para otra escala conserva la proporción: `kick ≈ 1.17 × drift` a 120 BPM. Negativo = al revés.

## SFX sugerido
Ninguno propio: el golpe ya lo da la música. Si no hay batería, un golpe grave y bajito en cada beat.

## Trampas
- Con `dur` mayor que el espacio entre beats los empujones se enciman y se pierde el golpe.
- Al repetir en bucle, el módulo va sobre el ancho de **una** copia, no de toda la tira.
- Renderiza a 60 fps si empuja texto grande; a 30 se ven saltos.

## Contra el original
Error medio 0.9 px y máximo 2.2 px en 1,623 px de recorrido (117 cuadros a 60 fps); `npm test` lo repite. El reel no enseña
valores: todo es medido. Se tomó la mecánica, no su diseño.
