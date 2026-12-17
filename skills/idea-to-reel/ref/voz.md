# Voz, música y mezcla

## Narración

- Español: **`em_santa` (Kokoro) en `es-419`** por default, siempre. **Nunca `ef_dora` ni otra** sin que la
  persona la pida (queda en STORY.md: `Voz pedida por la persona: …`; sin esa línea `reel.mjs` la rechaza).
  Nunca `es` (sale castellana), con el léxico de la casa y **speed 1.0** (≈3.2 palabras/s). Más ritmo sólo si la persona lo pide: 1.15 (medido el 11-dic-2026, Parakeet
  la transcribe completa); más de 1.3 se atropella. En caja: `VOICE_SPEED=1.15 node $SK/tools/reel.mjs voz`.
- Inglés: voces Kokoro en inglés. Voces: español `em_santa` (casa), `em_alex`, `ef_dora`; inglés `af_heart`,
  `af_bella`, `am_michael`, `am_adam` (en-us) y `bf_emma`, `bm_george` (en-gb).
- **En tu Mac**:
  ```sh
  ~/.venvs/kokoro/bin/python $SK/tools/voice.py script.json   # voice/<id>.wav, em_santa es-419 + léxico de la casa
  bash $SK/tools/timings.sh                                   # voice/tr-<id>/transcript.json (parakeet)
  python3 $SK/tools/score.py                                  # score.gen.json/js + data-duration de index.html
  ```
- **En caja**: `node $SK/tools/reel.mjs voz` pide cada frase literal de la tabla de `STORY.md` a `kokoro-svc` y
  la pone en el segundo de su beat en `voice/voz.wav`, con los tiempos en `voice/voz.json`. Avisa si una frase
  no cabe en su beat: se recorta texto o se alarga el beat. Kokoro no se instala en la caja.
- **URLs**: en la frase hablada se escriben como se dicen («formmy punto app») o se evitan («en su propia
  dirección»); la URL completa va sólo en pantalla. De respaldo, el léxico de la casa lee dentro de una URL
  `.app` → «punto ap», `.com` → «punto com» y `/` → nada.
- Palabra mal leída (siglas, marcas, inglés) → `lexicon.json` en la carpeta del reel (`{"CFDI": "ce efe de i"}`);
  el texto nunca se cambia: es el subtítulo literal.

## Cambiar una frase sin que suene a otra persona

Pasó en un video real: se repitieron tres frases con la misma voz pero con otra instrucción de estilo, y parecían de otra persona.

- **Se repite sólo la frase que cambia, con la configuración idéntica**: mismo modelo, misma voz, misma velocidad y la misma
  instrucción de estilo, palabra por palabra. Guarda esa configuración junto a la voz (`voice/`) para poder repetirla.
- La pronunciación se corrige en **cómo se escribe la palabra**, nunca en la instrucción de estilo: eso cambia la interpretación.
- Las voces que interpretan (Gemini, ElevenLabs) varían entre tomas aun con todo igual: saca 3 o 4 y quédate con la más parecida a
  las frases vecinas en **tono, ritmo y timbre**, medido. Igualar el volumen no basta. Ayuda grabarla junto con la frase de al lado y cortarla.
- Sólo si ninguna toma empata se regenera la narración completa.

**Marcas y consonantes finales**: revisa que se oiga la última letra («Deník» salía «deni»). Un transcriptor normal lo esconde
porque adivina la palabra: usa `$SK/tools/fonetica.py <wav o mp4>` (en tu Mac; pide torch y transformers) y revisa también la mezcla final, con la música encima.

## Personajes

- **Nunca la misma voz en dos personajes**: reparto en `STORY.md` (`Personaje | Voz | Preset | Nota`).
- **Ghosty no tiene voz ni boca**: habla con el rig (gestos), nunca «mueve la boca».
- Personajes que hablan (no Ghosty) llevan visemas con los tiempos por palabra de la mezcla final.
- Presets (sólo en tu Mac, `bash $SK/tools/voice-preset.sh <preset> in.wav out.wav`, antes de mezclar). En caja
  no hay ffmpeg: usa voces distintas por personaje.

| Preset | Qué hace | Para |
|---|---|---|
| `natural` | nada | narrador |
| `duende` | +6 semitonos (tono y formantes), highpass 160 Hz | duendes, ayudantes chiquitos |
| `ardilla` | +9 semitonos | caricatura, animalito |
| `gigante` | −5 semitonos, más grave y lento | gigante, jefe, monstruo amable |
| `abuelo` | 8 % más lento con vibrato suave | abuelo, sabio |
| `radio` | banda 300–3400 Hz + bitcrush leve | locutor, anuncio viejo |
| `telefono` | banda 450–3000 Hz + bitcrush | llamada, nota de voz del cliente |
| `robot` | bitcrush 8 bits + eco metálico de 6 ms | bot, máquina |
| `cueva` | reverb corta (eco 70/140 ms) | lugar grande, recuerdo |
| `rapido` | 12 % más rápido | personaje nervioso |

## Karaoke

Una sola línea a la vez, 72 px, partida en puntuación o pausas > 0.6 s; palabra actual en color, dichas en tinta,
por decir en gris. **En tu Mac** los tiempos salen de transcribir la mezcla final
(`npx hyperframes transcribe <wav> --engine parakeet --json`, sin `-l` ni `-m`). **En caja** salen de
`voice/voz.json` (inicio y fin de cada frase); reparte las palabras de la frase en proporción a sus letras.

## Música y efectos

**A la medida:** `ghosty video music . --style <estilo> --hits 4.2,9.8` → `music/bed.mp3`, en Mac y en caja. Estilos: `warm` (voz que
explica), `lofi` (muy de fondo), `drive` (lanzamiento, tecnología), `cinematic` (historia, logo), `dark` (tensión), `playful`
(humor). En `--hits` van los 1 a 4 segundos que importan (revelación, logo). Si la composición cambia de largo, córrelo otra
vez; `--seed 2` da otra versión. Entrega dos y que elija la persona. Con instrumentos reales o un género que no está ahí, busca una pista:

```sh
node $SK/tools/bgm.mjs search "ambient piano cinematic" music      # --speed calm por default
node $SK/tools/bgm.mjs measure music --min-sec <duración del reel>  # sólo en tu Mac (usa ffmpeg)
node $SK/tools/bgm.mjs pick music <id> music/bed.mp3                # rechaza vetadas y registra la pista: nunca se repite
node $SK/tools/sfx.mjs sfx pop whoosh thud tick                     # CC0, dos variantes por rol
python3 $SK/tools/sfx.py                                            # sólo en tu Mac: sfx.wav con cada efecto en su cue
```
- **Música sólo de `ghosty video music`, de `bgm.mjs`** o de la skill `musica-cc`: las dos últimas leen `vetadas.json` y `usadas.json`. Vetadas: «Little
  Tomcat», «Make Believe» de VITNE, «spaceman girly hips» y nada de rock. Antes de mezclar (en tu Mac):
  `node <musica-cc>/scripts/check-pista.mjs music/<pista>.mp3` (✗ = elige otra).
- Cama **calma** para voz que explica; `--speed fast` sólo para piezas cortas sin narración densa. Instrumental
  siempre; descarta covers y remixes. Entra suave (fade de 1.2 s); en seco sólo si el guion lo pide (`BED_IN=0`).
- Un efecto por animación, nunca el mismo dos veces seguidas (`pop` / `pop-2`); con `back.out(s)` el golpe va en
  `1/(s+1)` del tween. En caja cada efecto va como `--sfx sfx/<archivo>@<segundo>`.

## Mezcla y verificación

Reglas de la casa (las aplica `mix.sh` en tu Mac y la caja de video en caja): voz −15 LUFS, cama **−26 LUFS** con
`sidechaincompress` cuya llave es la voz sola, SFX al 0.7, ganancia fija medida con `ebur128` + `alimiter`, nunca
`loudnorm` al final, `apad=whole_dur` en cada entrada, nunca `-shortest`. **La cama nunca va como `<audio>` en
la composición**.

- **En tu Mac**: `bash $SK/tools/mix.sh` (sin `score.gen.json` pasa a modo sin voz) y
  `bash $SK/tools/verify.sh renders/final.mp4`. Si la música tiene una levantada, alinéala al cierre:
  `BED_AT=<segundo en la pista> CUE=cierre bash $SK/tools/mix.sh`. En **todos** los estilos `verify.sh` falla
  con LUFS fuera de −14.5 ±1, cola sin voz > 1.5 s y ningún CTA con contacto (URL, WhatsApp o teléfono) en la
  voz ni en la tabla de `STORY.md`. No entregues con una ✗.
- **En caja**: `reel.mjs render` devuelve `detail.mix` (ganancias medidas) y `detail.verify` (start_time,
  negros, cuadro 0, LUFS, `problems[]`). Si `problems` no viene vacío, corrige y vuelve a renderizar.
- No puedes oír: mide. En la entrega di «medido, no oído» y los números.

## Doblar un video que ya existe (en tu Mac)

Transcribe el original por ventanas (`$SK/tools/timings.sh` sobre el audio extraído), corrige sólo los errores de
oído y escribe `lines.tsv` (`segundo<TAB>frase`). Luego
`~/.venvs/kokoro/bin/python $SK/tools/voice.py --dub lines.tsv voz.wav --total <duración>`. Cada frase entra en
su segundo original; las que no caben se aceleran lo justo (tope 1.18×). Subtítulos o tarjetas quemados que ya
no aplican se tapan con una pieza propia **opaca desde antes de que aparezcan** que siga su movimiento. Si el
video se va a negro al final, congela un cuadro anterior al fundido: nunca un cuadro negro.
