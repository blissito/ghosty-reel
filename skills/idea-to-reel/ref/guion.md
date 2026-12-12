# Guion: la historia manda

La historia es el producto; los efectos la sirven. **Nada de HTML, voz, cuadros ni render antes de que la
persona apruebe `STORY.md`** (`reel.mjs` lo rechaza sin la línea de aprobación). Un minuto cuenta una historia
completa; no es un demo de efectos.

## STORY.md (plantilla en `$SK/templates/STORY.md`)

1. **Flyer primero** si hay marca o evento: una pieza fija que decide paleta, objetos y tono; el video lo reusa.
2. `Estilo: <id>` (catálogo en `$SK/templates/estilos/ESTILOS.md`; ver `ref/estilo.md`).
3. **3 líneas:** frase con la que abre · frase con la que cierra · qué se lleva el espectador sobre la marca.
4. **Guion por beat** en tabla: beat · tiempo · lo que se ve (objeto concreto) · **imagen** (qué se genera con
   MAI Flash, o «—») · frase literal (voz y subtítulo). Columna opcional «Voz» por beat (`am_michael en-us`).
5. **Reparto** (`Personaje | Voz | Preset | Nota`) si hay más de una voz (`ref/voz.md`).
6. Con el sí: `Aprobado por la persona: <fecha> «<lo que respondió, literal>»` al inicio de una línea.

## Reglas de guion

- **Abre con una pregunta directa al espectador sobre su situación real** (o con un objeto concreto en
  pantalla). Prohibido «Tu X ya hace Y. Ahora Z» y «¿Y si tu X…?».
- **Cierre circular**: la imagen de apertura vuelve transformada.
- **Frases concretas** que se entienden solas, sin pronombres que apunten a otra frase.
- **Clímax en el orden real** del proceso (p. ej. pago → «cerró una venta»).
- **Nunca cerrar contra la marca.**
- **CTA con verbo, URL y fecha** si aplica; por defecto «Crea tu propio Agente de IA en ghosty.studio».
- **Duración: 30–60 s**, 8–12 frases, ≥ 3 escenas; el dato más fuerte antes del segundo 3.

## Diálogo dictado o texto literal

«Que diga exactamente…» o un anuncio con su copy: la voz se respeta palabra por palabra, pero **no es permiso
para saltarse la estructura**. Igual propones, alrededor de su texto:
- una **pregunta de gancho** al espectador antes de su diálogo (o pide permiso para abrir con ella);
- un **cierre circular**;
- una **tarjeta final con marca y CTA dicho y escrito**: verbo + WhatsApp o URL (y logo si lo hay).

Sin esos datos (marca, logo, WhatsApp o URL) **no renderizas**: pregunta «¿Cuál es tu WhatsApp o tu página para
el cierre? ¿Tienes logo?». Un «sí» a «¿pongo marca?» significa pedir esos datos. **Nunca «sin marca» por
default**: sólo si la persona lo pide con esas palabras, y queda escrito en `STORY.md`.

Si piden algo de 10–15 s, es **excepción explícita aprobada** («queda de 12 s en vez de 30–60 s, ¿va?») y se
anota en `STORY.md`. Aun corto: nada de cola sin voz > 1.5 s, karaoke de color y CTA.

## En tu Mac: script.json

Pasa el guion aprobado a `script.json` (escenas → líneas con `id` y `text`; `cues` = disparadores anclados a la
palabra que los motiva, `"l2:palabra"`; `sfx` = un efecto por animación). En caja no hace falta: `reel.mjs voz`
lee la tabla de `STORY.md`.
