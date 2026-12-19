# Guion: la historia manda

> **⏱ Tiempo de lectura antes que todo:** cada escena queda **completa y quieta ≥ 2.5 s** después de que entra
> su último elemento, antes de su cortinilla (0.6–0.9 s). Máximo **6 beats en 30 s, 8 en 45, 10 en 60**. Si no
> cabe, se recorta texto o beats, nunca el tiempo de lectura. `reel.mjs` lo comprueba en STORY.md (beats y
> columnas) y en la línea de tiempo (`frames`).

La historia es el producto; los efectos la sirven. **Nada de HTML, voz, cuadros ni render antes de que la
persona apruebe `STORY.md`** (`reel.mjs` lo rechaza sin la línea de aprobación). Un minuto cuenta una historia
completa; no es un demo de efectos.

## STORY.md (plantilla en `$SK/templates/STORY.md`)

1. **Flyer primero** si hay marca o evento: una pieza fija que decide paleta, objetos y tono; el video lo reusa.
2. `Estilo: <id>` (catálogo en `$SK/templates/estilos/ESTILOS.md`; ver `ref/estilo.md`).
3. **3 líneas:** frase con la que abre · frase con la que cierra · qué se lleva el espectador sobre la marca.
4. **Guion por beat** en tabla: beat · tiempo · lo que se ve (objeto concreto) · **imagen** (qué se genera con
   `generate_image`, o «—») · **armado hasta** (segundo en que entra el último elemento) · **quieta hasta**
   (segundo en que entra la cortinilla; ≥ 2.5 s después) · frase literal (voz y subtítulo). Columna opcional
   «Voz» por beat (`am_michael en-us`).
5. **Reparto** (`Personaje | Voz | Preset | Nota`) si hay más de una voz (`ref/voz.md`).
6. Con el sí: `Aprobado por la persona: <fecha> «<lo que respondió, literal>»` al inicio de una línea.

## Reglas de guion

- **Las transiciones se aprueban con el guion.** Cada beat dice qué objeto o movimiento de cámara lleva al siguiente;
  nada de cortes secos. Si no se te ocurre, falta una idea en la historia.
- **El tono de la música se aprueba con el guion**: qué debe sentirse. Un relato con trampa o misterio no lleva música juguetona.
- **La escena más difícil va primero** (manos, recipientes, el objeto raro): una imagen fija de ésa decide el estilo antes
  de dibujar las demás.
- **Abre con una pregunta directa al espectador sobre su situación real** (o con un objeto concreto en
  pantalla). Prohibido «Tu X ya hace Y. Ahora Z» y «¿Y si tu X…?».
- **El primer cuadro es la portada:** el gancho completo, grande y solo texto, visible desde el segundo 0 (nada de
  «¿Todavía» a medias ni la escena compitiendo detrás). La escena entra hacia el 0.9 s y el texto se va a su lugar de
  título. WhatsApp y las redes usan ese cuadro como miniatura: sácalo y míralo antes de entregar.
- **Cierre circular**: la imagen de apertura vuelve transformada.
- **Frases concretas** que se entienden solas, sin pronombres que apunten a otra frase.
- **Clímax en el orden real** del proceso (p. ej. pago → «cerró una venta»).
- **Nunca cerrar contra la marca.**
- **CTA con verbo, URL y fecha** si aplica; por defecto «Crea tu propio Agente de IA en ghosty.studio».
- **Duración: 30–60 s**, ≥ 3 escenas y **máximo 6 beats en 30 s (8 en 45, 10 en 60)**; el dato más fuerte
  antes del segundo 3.
- **Cada escena con un objeto concreto protagonista**, grande; ninguna escena casi vacía (pasó con «Mercado
  Pago»: un logo chico al centro no es escena; va el objeto: la terminal, el celular con el cobro, el ticket).
- **URLs en la voz:** se escriben como se dicen («formmy punto app») o se evitan («en su propia dirección»);
  la URL completa va sólo en pantalla. `reel.mjs voz` rechaza una frase con URL.
- **Voz `em_santa` es-419** siempre; otra sólo si la persona la pide, con la línea
  `Voz pedida por la persona: <lo que dijo>` en STORY.md (sin ella `reel.mjs` la rechaza).

## Ritmo: se mide, no se adivina

- Con un video de referencia, mide primero (`npx hyperframes measure cuts ref.mp4`): duración media de toma y qué pasa en cada una.
- Cada entrada se ancla a la palabra que la motiva, no a un segundo inventado. Sin voz, los cortes caen en el golpe de la música.
- La transición ya trae el color o un objeto de la escena que sigue, y su primer texto viene entrando al abrirse: ningún cuadro vacío.
- Un texto se queda lo que tarda en leerse: 0.38 s por palabra, mínimo 1.15 s; la transición, 0.6 s. Con 0.27 y 0.4 no se alcanzaba a leer.
- Un video de negocio lleva su logo a la vista y sus colores en fondos, objetos y transiciones.
- Los objetos son rígidos: entran, giran y brincan con curvas; no se estiran. Deformar un ícono para «darle vida» se ve roto.
- La cámara gira máximo 90° por transición (~1.1 s, con arranque y frenado suaves) y siempre hacia el mismo lado; 180° de
  golpe se siente violento. Un objeto acompaña el giro para que no barra el vacío.
- Todo es función del tiempo y cada cuadro pinta el lienzo completo.
- Mira una hoja de cuadros de la versión EXACTA que vas a renderizar: si el paquete no se volvió a armar, el render sale con lo viejo.

## Reel que enseña un producto

- Cuenta algo del producto que aún no se haya contado, comprobado en la app o en su código. No prometas resultados: «que tu día flojo deje de ser flojo», no «se llena».
- Interfaz fiel: etiquetas, textos y colores se copian de la app. DOM + CSS + GSAP basta.
- La cámara se acerca campo por campo, sin pasar de ~1.3×: con 1.5× se cortaban las etiquetas.
- El cuadro 0 es la portada y se lee completo: ahí sólo se mueve lo que ya está.
- Palabra gigante partida en letras: `white-space: nowrap` y mide el ancho; si no cabe, una letra se baja y se encima.
- Voz en una sola toma, cortada en sus pausas y acomodada por frase.
- Tras un render, revisa el código de salida y la hora del archivo: si falló, las hojas de cuadros salen del mp4 anterior y parecen correctas.
- La copia ligera puede pesar más que el original: compara antes de mandarla.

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
