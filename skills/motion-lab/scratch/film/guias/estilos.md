# Estilos de short

La persona elige el estilo; tú no le impones el de la casa. Pon el elegido en `STORY.md` como `Estilo: <id>`.
Lo de calidad aplica a TODOS los estilos: guion aprobado, cuadro 0 completo, sin cuadros negros, zonas
seguras, mezcla medida, subtítulos con los tiempos reales y escenas legibles.

## casa — FixterGeek / Ghosty (sólo para contenido de esas marcas)
Ilustración plana sobre `#0E1317` con fondo animado, Ghosty con su rig oficial, cortinillas con mecánica,
karaoke de una línea a 72 px y pregunta directa de apertura. `verify.sh` exige fondo animado, paleta y rig.

## muro-celulares — varios shorts a la vez
2 a 4 mockups de celular reproduciendo clips en paralelo. El activo se marca con un marco de color y una
pastilla con su nombre que se enciende cuando la voz lo nombra. Sirve para comparar (antes/después,
A contra B) o enseñar un catálogo. Clips adentro con `object-fit: cover` y esquinas del teléfono redondeadas.

## pasos-voz — pasos numerados al ritmo de la voz
Título corto y 3 pasos numerados («1 estilo = 1 skill»). Cada paso aparece en la palabra que lo nombra
(tiempos de la transcripción) y, al completarse, la lista se queda quieta al menos 2.5 s.

## presentador-claves — frase con palabras clave de color
Logo o cara del creador y una frase grande en la que 1–3 palabras clave cambian de color cuando se dicen.

## teaser-serie — «lo que viene»
Rejilla de miniaturas de los próximos episodios con «PRÓXIMAMENTE →». Cierra una serie y deja gancho.

## cta-insignias — cierre con insignias
Remate de una frase («Tú sólo creas.»), insignia «GRATIS» y la URL. Máximo 3 elementos en pantalla.

## comic-sello — onomatopeyas de cómic
Palabra en estrella o explosión («¡LISTO!», «¡STOP!») que entra con `back.out` y un SFX de golpe en el
impacto (`1/(s+1)` del tween). Va en el remate de cada beat.

## palabra-a-palabra — subtítulo de una palabra
Una sola palabra grande al centro con contorno, cambiando con cada palabra de la voz (tiempos de
Parakeet). Ritmo alto; para hooks y frases cortas.

## cronometro — chip de tiempo
Chip con un cronómetro corriendo («0:09») en una esquina segura, para retos o «en X segundos».

## anuncio-producto — mercancía, tienda o catálogo de una persona (ref. caso «muro exhibidor», 11-dic-2026, 3/10)
Producto y persona con **foto generada** (nunca ilustrados); la persona señala o sostiene la pieza que la voz
nombra. **Encuadre nuevo cada ≤ 1.5 s** (acercamiento a la pieza, plano del muro, mano con el producto, cara):
una toma fija de 10 s es un error. Abre con pregunta al espectador antes del diálogo dictado; cierra con el
mismo muro/producto transformado. **CTA visible y dicho**: verbo + WhatsApp o URL en pantalla y en la voz,
con marca o logo en la tarjeta final. Subtítulo **karaoke de color** (palabra actual en color, dichas en
blanco, por decir en gris), nunca bloque estático. Cola sin voz ≤ 1.5 s. `verify.sh` exige CTA con contacto,
cola corta y −14.5 ±1 LUFS en todos los estilos.

## historia-3d — explicador narrado en un mundo 3D (ref. «The Planes That Never Came Back», 11-dic-2026)
Escenarios 3D estilo animación (Blender en la granja, Cycles, luz de hora dorada a atardecer, bloom) con
personajes 2D planos parados dentro de la escena como planos con textura que miran a cámara. Los gráficos
2D (contadores, dibujos en pizarrón, marcas rojas) van como textura de video sobre superficies 3D.
**Cámara (medido cuadro a cuadro):** casi sin cortes duros (6 en 63 s), pero un **encuadre nuevo cada ≈1.6 s**
con movimientos rápidos: contrapicado bajo el ala, primerísimo plano a la cara, POV a través de un agujero,
inserto del objeto que se nombra (tazas, bote de basura). Cada frase importante tiene SU plano; la cámara
va a lo que la voz nombra en ese instante.
**Audio (voz separada con demucs):** voz −14.6 LUFS; todo lo demás ≈10 dB abajo (−24 LUFS). No hay canción
protagonista: ambiente continuo grave + **whoosh de aire en cada movimiento grande de cámara** + clics de
foley chiquitos (alfileres, gis) + **un tono sostenido en el giro emocional** («debían volver 12, vuelven 9»)
+ un remate tonal al final. El sonido narra la cámara, no la música.
**Transiciones por coincidencia (del making-of de Zelva/Ricks Clips):** el cielo se vuelve el siguiente cielo,
una vela se vuelve un periódico, dos manos rojas se vuelven una caja roja: forma o color de una escena pasa a la
siguiente. Los movimientos grandes caen justo en la palabra que los nombra. Antes del render final, borradores
chicos en movimiento para dirigir («la transición del periódico es caótica»), y revisión de choques (nadie dentro
de un objeto ni atravesando paredes: `armar.py -- choques`). Voz
rápida (≈3.5 palabras/s: em_santa a speed 1.15) y subtítulo de UNA palabra al centro. El 3D se renderiza a
720×1280 (≈2.2× más barato) y lo 2D que se lee va encima a 1080×1920.
Guion: UNA idea verdadera contada con objetos (sesgo del sobreviviente = aviones con agujeros). Abre con una
acción absurda y concreta; dos personajes con visiones opuestas; evidencia que crece en pantalla; giro con un
número; la analogía doméstica explica EL MISMO mecanismo (las tazas rotas ya se tiraron), no uno parecido;
el remate repite la primera frase ya transformada. Si la analogía hay que explicarla, sobra.

**Mundo lowpoly (receta probada, 11-dic-2026):** assets CC0 (Kenney/Quaternius) antes que figuras de cubos,
mar facetado sin Toon, todo asentado sobre la ola, neblina por distancia, tres capas de profundidad y cielo en
franjas sólo para cámara. Variante de apertura: «el mundo se construye frente a ti» (alambre menta sobre
`#0E1317` → arcilla gris → color, objeto por objeto). Todo en `tools/blender/MUNDOS-LOWPOLY.md`.

## demo-del-proceso — vender la herramienta con la película que hizo (ref. «Zelva Studio x Ricks Clips», 11-dic-2026)
Promo horizontal de ≈4:45 de un skill de Claude Code que hace shorts animados (competencia directa del plugin).
Abre en frío con el short terminado («Gold! Gold from the American River!»), corta a «esto no lo dibujó un
artista; lo hizo Claude, cuadro por cuadro, en mi compu», y luego 6 pasos que el usuario VIVE (estudia la
referencia → guion aprobado → construcción → cámara → tú diriges con borradores → acabado). Cada paso con una
cifra de prueba en grande (300 cuadros medidos, 6 lugares, 19 personajes, 138 movimientos, 54 posiciones de
cámara, 139 SFX, 1,982 cuadros revisados, «1 día»). Tarjetas de UI planas sobre azul marino con clips de la
película; el short vuelve tres veces (apertura, medio, cierre). Voz ≈3 palabras/s; música 17 dB bajo la voz.
Cierre: «Pick a video you love, give it to Claude, and make it yours» + comunidad de Skool.
**El look de sus mundos (el que vale copiar como lenguaje, no las piezas):** 3D low-poly con sombreado PLANO, dos
colores fuertes (salmón #F08A7A y azul cobalto #2F4FB0) + crema; **las sombras son azules, no negras**, duras, de sol
bajo; texturas dibujadas con líneas (tablones de madera con raya fina) en vez de fotos; fuego, agua y piedras como
formas planas. Pueblo entero en toma aérea, muelle con barcos, herrería. Personajes 2D hechos en código como
recortes. En Blender por código: material emisivo/plano con mezcla «luz → color, sombra → azul» (Shader to RGB /
ColorRamp de 2 pasos en EEVEE, o Light Path en Cycles), texturas de líneas procedurales, sin gradientes ni bloom.
Regla para usarlo: los pasos son lo que la persona ve y decide; nunca la infraestructura (GPUs, proveedores, costos).

## zelva-original — referencia de techo (short «Stoffel», Zelva, 11-dic-2026)
115 s, 1080×1920 a 23.976. **Encuadre nuevo cada ≈1.1 s** (104 cambios), cámara con desenfoque de movimiento y
profundidad de campo. Voz 2.95 palabras/s a −16.9 LUFS; ambiente+SFX 13 dB abajo, sin canción protagonista.
Ilustración con tinta y achurado (pelo, arrugas) sobre paleta naranja/salmón + azul cobalto + crema, sombras
azules. Personajes animales y humanos expresivos: **eso NO sale de personajes en código** (el skill de Ricks Clips
usa monitos de palo por eso); es nivel ilustrador o generación de imagen/video. Con Blender por código se alcanza
el MUNDO y la paleta, no esos personajes.
Segundo short medido («Hugh Glass», 93 s): **encuadre cada 0.81 s**; vocabulario de cine (POV por el cañón del
rifle, cenital, ojo en primerísimo plano, sobre el hombro); **la luz cuenta el arco**: día verde (abandono) → noche
azul (agonía) → atardecer nevado (venganza). Diálogos cortos con voz de personaje. Remate: el nombre se revela al
final y se amarra a algo que todos conocen (The Revenant, el Óscar de DiCaprio).
Guion: historia real con **escalera de escalada**: el héroe escapa → le quitan la herramienta → inventa otra
(rama, piedras, rastrillo, bola de lodo), cada peldaño más absurdo y concreto; giro a medianoche; cierre que
regresa a la primera imagen («le dicen rey de la selva al león…»).

Combinables: p. ej. `muro-celulares` + `comic-sello` + `cta-insignias`. Si la persona trae una referencia
(un video o una cuenta), descríbele el estilo con estos nombres y confírmalo antes del guion.
