---
name: spring-curves
description: |
  Siete curvas medidas cuadro a cuadro que completan nuestros resortes: caída, aparición, golpe, encoger, asentir,
  lanzamiento y letras estiradas. Un solo archivo JS sin dependencias, función pura del tiempo.
triggers:
  - "que rebote sólo una vez y se asiente"
  - "letras que caen o entran estiradas"
  - "reacción a un golpe / cabeceo / que se cuelgue en el aire"
origin: medición de un video de Piqo Studio subido por alimations (instagram-alimations.mp4), 15 dic 2026
---

# spring-curves

Demo: `preview.mp4` (línea lila = nuestra curva; puntos lima = lo medido).

```js
y = lerp(y0, y1, SpringCurves.dropSettle(t - t0))            // u en segundos, como el spring(u) de las otras recetas
gsap.to(el, { y: 0, duration: SpringCurves.DUR.dropSettle, ease: SpringCurves.ease("dropSettle") })
```
Opciones: `dur` (segundos totales) y `amount` (cuánto exagera; 1 = lo medido).

## Cuál usar
| curva | para qué | dura | qué hace | error (RMSE) | confianza |
|---|---|---|---|---|---|
| `dropSettle` | algo cae a su lugar, flotando | 0.81 s | 0 → 1.41 → 0.91 → 1 | 0.001 | alta: tres piezas dieron lo mismo |
| `popRing` | aparece un sello, punto o botón (escala) | 0.63 s | 0 → 1.33 → 0.93 → 1 | 0.007 | alta, salvo el primer cuadro |
| `hitRecoil` | reacción a un golpe (giro o posición) | 0.89 s | 1 a los 0.09 s → −0.62 → 0 | 0.003 | media: un solo golpe, la subida son 3 cuadros |
| `dipRebound` | encoge de más y toma su nuevo tamaño | 0.67 s | 0 → 1.71 → 1 | 0.008 | media: una sola pieza |
| `turnNod` | cabeceo al voltear o asentir | 0.61 s | 1 a los 0.11 s → −0.49 → 0 | 0.008 | alta: dos veces iguales |
| `hangArc` | sube, se cuelga y cae | 0.93 s | sube en 36 %, baja en 64 % | 0.018 | media: el arranque viene de fuera de cuadro |
| `edgeStretch` | letras o barras que entran estiradas | 0.25 s (`y`) · 0.41 s (`x`) | da `lead` y `trail`, lo que falta a cada borde | 0.002 · 0.001 | alta en la llegada; la distancia de entrada es estimada |

- `hitRecoil` acepta `rest`: en el original la pieza no volvió a su sitio, quedó en 0.534. Aquí el default es 0.
- `edgeStretch`: largo extra = `(trail − lead) × distancia`. Es deformación: sólo para texto o barras, nunca para Ghosty ni íconos.
- Escalonado medido: gotas cada 0.10 s; letras cada 0.03–0.10 s, en orden revuelto.
- Con `dropSettle` la pieza se pasa 40 %: deja espacio abajo, no la uses sobre un piso.

## Por qué no bastaba `spring(k, c)`
Un resorte que se pasa 40 % sigue rebotando; estas curvas rebotan una vez y se asientan. El mejor resorte posible erró
0.033 en `dropSettle`, 0.037 en `popRing`, 0.155 en `dipRebound` y 0.14–0.22 en las dos reacciones.

## Lo que el video trae y ya teníamos (no se duplicó)
- Giro de la cresta: `spring(82, 9.3)` (error 0.020, menor que la diferencia entre sus dos giros).
- Punto que nace y logo que hace espacio: `expo.inOut` · cabeza que sube y zoom hacia afuera: `expo.out`.
- Círculos que se encogen: `power3.inOut` de ~1.1 s · ícono que crece: `power4.out`.

## Qué no se pudo sacar
- El video no enseña valores ni curvas en pantalla: todo es medido a 30 fps; los tiempos traen ±1 cuadro de origen.
- Órbita de los tres círculos (se tapan), plumas cayendo (giran en 3D) y el zoom lento del cierre (no se ve su arranque).

`npm test` revisa extremos, orden de cuadros y error contra `tools/measured.json`. `npm run render` rehace la demo.
