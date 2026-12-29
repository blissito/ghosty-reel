# Guion: la historia manda

La historia es el producto; los efectos la sirven. **Nada de HTML, voz, cuadros ni render antes de que la
persona apruebe `STORY.md`** (`reel.mjs` lo rechaza sin la línea de aprobación). Un minuto cuenta una historia
completa; no es un demo de efectos.

## Primero la idea (se aprueba antes de la tabla)

Se puede llenar toda la plantilla (pregunta, cierre circular, beats) y no decir nada. Por eso, en este orden:

1. **Público:** una persona en una situación («ya paga la herramienta y sólo la usa para corregir textos»), no
   «emprendedores». Si el pedido no lo dice, propónlo tú.
2. **Evidencia:** busca qué está haciendo ya la gente con eso (quién, qué hizo, qué logró), abre las ligas, compara
   al menos tres casos y anota el elegido en `FUENTES.md`. En un explicativo, el caso es el experimento o el hecho
   real. Cuenta el caso con crédito; su material sólo con permiso. **Personaje inventado sólo si no hay caso real**,
   y lo dices al proponer la idea y en pantalla («Historia ilustrativa»).
3. **Idea:** una oración que sale de esa evidencia: qué piensa o hace esa persona al terminar.
4. **Mándala en 2–4 renglones** y espera el sí: `Para · Idea · Le importa porque · Caso (con liga)`. Con el sí, anota
   `Idea aprobada por la persona: <fecha> «<literal>»`. Si la rechaza, cambia público o evidencia, no sólo el personaje.

**Pruebas antes de mandarla.** Si falla una, regresa a la evidencia; no se arregla con estructura:
- **Cambia el logo:** ¿serviría igual para otro producto o tema? Es genérica. Aplícala también a personaje, objetos
  y frases: la dueña de una tienda cualquiera, el reloj que apura o «lo que imaginas» caben en cualquier anuncio.
- **¿Y qué?:** ¿qué hace, decide o le cuenta a alguien esa persona después? «Se entera de lo nuevo» no alcanza.
- **Una sola:** si necesita «y además», es una lista o son dos videos.
- **El CTA sale solo:** es el siguiente paso de lo que se vio. Si hay que saltar al producto, la idea está mal.

**¿Hay que explicar algo para que se antoje?** Usa la receta `ref/ensena-y-vende.md`: raíz, vuelta, causa y, después del 60 %, el producto.

## Si piden clonar un video

Míralo completo y separa dos cosas: **qué se calca** (ritmo, encuadre, cámara, transiciones; toma por toma y
comparado lado a lado en movimiento) y **qué idea comunica**. Ilustraciones, marca y personajes son propios. Si el
original es una lista, dilo y pregunta: «¿La calco como lista o la reescribo alrededor de una idea?». Si pide
calcarla, no hay idea que aprobar: anota su respuesta en `STORY.md`; la prueba de los objetos sigue valiendo.

## STORY.md (plantilla en `$SK/templates/STORY.md`)

1. **Flyer primero** si hay marca o evento: una pieza fija que decide paleta, objetos y tono; el video lo reusa.
2. `Estilo: <id>` (catálogo en `$SK/templates/estilos/ESTILOS.md`; ver `ref/estilo.md`).
3. **Idea** aprobada y **3 líneas:** frase con la que abre · frase con la que cierra · qué se lleva (la idea, dicha
   como la repetiría el espectador; no lo bien que queda la marca).
4. **Guion por beat** en tabla: beat · tiempo · lo que se ve (objeto concreto) · **imagen** (qué se genera con
   `generate_image`, o «—») · **armado hasta** (segundo en que entra el último elemento) · **quieta hasta**
   (segundo en que entra la cortinilla; ≥ 2.5 s después) · frase literal (voz y subtítulo). Columna opcional
   «Voz» por beat (`am_michael en-us`).
5. **Reparto** (`Personaje | Voz | Preset | Nota`) si hay más de una voz (`ref/voz.md`).
6. Con el sí: `Aprobado por la persona: <fecha> «<lo que respondió, literal>»` al inicio de una línea.

## Reglas de guion

- **Abre con una pregunta directa al espectador sobre su situación real** (o con un objeto concreto en
  pantalla). Prohibido «Tu X ya hace Y. Ahora Z» y «¿Y si tu X…?».
- **El primer cuadro es la portada:** el gancho completo, grande y solo texto, visible desde el segundo 0 (nada de
  «¿Todavía» a medias ni la escena compitiendo detrás). La escena entra hacia el 0.9 s y el texto se va a su lugar de
  título. WhatsApp y las redes usan ese cuadro como miniatura: sácalo y míralo antes de entregar.
- **Cierre circular**: la imagen de apertura vuelve transformada.
- **Entre beats va «pero» o «por eso», no «y luego»** ([Parker y Stone](https://perell.com/note/but-therefore-rule/)).
  Ordena la idea; no la sustituye.
- **Frases concretas** que se entienden solas, sin pronombres que apunten a otra frase.
- **Clímax en el orden real** del proceso (p. ej. pago → «cerró una venta»).
- **Nunca cerrar contra la marca.**
- **CTA con verbo, URL y fecha** si aplica, como consecuencia de lo que se vio. Por defecto «Crea tu propio Agente
  de IA en ghosty.studio», sólo si la idea lleva ahí.
- **Duración: 30–60 s**, ≥ 3 escenas y **máximo 6 beats en 30 s (8 en 45, 10 en 60)**; el dato más fuerte
  antes del segundo 3.
- **Cada escena con un objeto concreto protagonista**, grande; ninguna casi vacía (un logo chico al centro no es
  escena; va la terminal, el celular con el cobro, el ticket).
  **Cada objeto contesta «¿qué le dice a quien no conoce la marca?»**: arte de lanzamiento, adorno o mascota de
  remate que no conteste, fuera.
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
para saltarse la estructura**. Público e idea salen de su texto: confírmalos. Igual propones, alrededor de él:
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
