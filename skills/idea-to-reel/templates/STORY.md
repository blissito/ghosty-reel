# <título del reel>

> Estado: ⬜ idea · ⬜ aprobación 1 (guion) · ⬜ aprobación 2 (arranque) · ⬜ entregado

Estilo: <id de templates/estilos/ESTILOS.md; «casa» sólo para FixterGeek o Ghosty>

<!-- Con el sí de la persona, deja aquí la línea (sin ella no hay /frames ni render):
   formato: «Aprobado por la persona: 2026-12-11 «sí, va»» al inicio de una línea  -->

## La frase de la persona
«<lo que pidió, literal>»

## Idea (se aprueba antes de llenar lo demás; pruebas en `ref/guion.md`)
- **Para:** <una persona en una situación concreta>
- **Idea:** <una oración: qué piensa o hace al terminar>
- **Le importa porque:** <qué gana, evita o decide>
- **Caso real:** <quién hizo qué + liga; si no hay: «no encontré; personaje inventado»>
- **Si es clon:** <qué se calca · qué idea comunica el original · «calcar» o «reescribir», lo que respondió la persona>

<!-- Con el sí a la idea: «Idea aprobada por la persona: 2026-12-11 «sí, ésa»» al inicio de una línea -->

## Storytelling (3 renglones)
- **Abre con:** <pregunta directa al espectador sobre su situación real, o un objeto concreto que se ve>
- **Cierra con:** <la imagen de apertura vuelve transformada>
- **Se lleva:** <la idea de arriba, como la repetiría el espectador>

## Guion por beat
Cada frase se entiende sola: nada de «eso», «lo anterior», pronombres que apunten a otra frase.
Entre beats va «pero» o «por eso», no «y luego». Primer segundo = la frase que detiene el scroll. El dato más fuerte va antes del segundo 3.

Columna «Imagen»: qué objeto se genera con `generate_image` (MAI Flash) en estilo plano (ver `ref/imagenes.md`;
$1–2 MXN por reel) o «—». Nunca fotos de bancos de stock.

**Tiempo de lectura:** «Armado hasta» = segundo en que entra el último elemento de la escena; «Quieta hasta» =
segundo en que entra su cortinilla. Entre los dos van **≥ 2.5 s**. Máximo **6 beats en 30 s** (8 en 45, 10 en 60).
Si no cabe, se recorta texto o beats, nunca el tiempo de lectura.

| Beat | Tiempo aprox. | Lo que se ve (objeto concreto, no diagrama) | Imagen | Armado hasta | Quieta hasta | Frase literal (voz y subtítulo) |
|---|---|---|---|---|---|---|
| hook | 0–5 s | | | | | |
| … | | | | | | |
| cierre | | | | | | CTA con verbo; la URL se dice como se lee («formmy punto app») y completa va sólo en pantalla |

## Datos y fuentes
Cada número o afirmación del guion tiene su fila en `FUENTES.md`. Lo que no tenga fuente se quita o se
dice como pregunta.

## ✅ Aprobación 1 — guion
Se enseña: idea ya aprobada, storytelling, guion por beat y fuentes. **No se sintetiza voz ni se renderiza nada antes del sí.**

## ✅ Aprobación 2 — arranque
Se enseña: la hoja de cuadros del video completo y los primeros 3 s con voz y música. Es lo que decide si
alguien se queda. Antes, revísalos tú con la lista del 10/10 de SKILL.md y corrige.
- **En tu Mac:** `npx hyperframes snapshot --at …` y `npx hyperframes render --end 3 -o renders/arranque-mudo.mp4` + `mix.sh`.
- **En caja:** `node $SK/tools/reel.mjs frames 0,…` y `node $SK/tools/reel.mjs arranque 3`.

Mensaje: «Esto es el arranque: los primeros 3 s con voz y música. La hoja son N cuadros del video completo. ¿Va así?»

## ✅ Aprobación 3 — video final
Se enseña el video con sus números (LUFS, cuadro 0, negros). No se publica sin el sí.
