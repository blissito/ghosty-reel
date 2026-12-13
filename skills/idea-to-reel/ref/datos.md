# Carrera de datos (line chart race / bar chart race)

**Cuándo:** la persona pide ver cómo cambia algo con los años: cuánto vende o vale una marca, usuarios de apps,
PIB, tipo de cambio, rankings, históricos («quién iba ganando», «cómo creció X»). Es un estilo de reel propio:
una sola escena continua (sin cortinillas), con la gráfica corriendo, el contador de fecha y un rótulo por era.

## La regla que no se rompe: datos reales, con fuente en pantalla

- **Nunca inventes ni «estimes» un número.** Cada serie sale de una fuente primaria que leíste (Banco Mundial,
  INEGI, Banxico, FRED, reportes oficiales de la empresa). Fila por fuente en `FUENTES.md` con URL y fecha.
- **Si no hay datos verificables, díselo a la persona** («no encontré una serie pública de los usuarios de X;
  ¿tienes tú los datos o cambiamos de tema?») y no armes la carrera.
- `race.config.json` exige `source` (se pinta en pantalla todo el video) y conviene `sources` (URLs). Si citas
  «consultado el …», usa la fecha real. Los rótulos de era sólo dicen lo que los datos muestran (nada de causas
  que no estén en una fuente).
- APIs públicas sin llave que sirven: Banco Mundial `api.worldbank.org/v2/country/MEX;BRA/indicator/<código>?format=json`,
  FRED CSV `fred.stlouisfed.org/graph/fredgraph.csv?id=EXMXUS` (peso-dólar mensual). Banxico SIE pide token gratis.

## Pasos

```sh
bash $SK/tools/new.sh ~/reels/<slug>          # (en caja: /data/reels/<slug>)
node $SK/tools/datos.mjs new ~/reels/<slug>   # index.html de carrera, assets/race.js, race.config.json, datos.csv, compositions/ghosty.html
# 1) datos.csv: series,fecha,valor (fecha AAAA, AAAA-MM o AAAA-MM-DD; también ancho: fecha,MEX,BRA,…) o datos.json
# 2) race.config.json: título, fuente, series (nombre, color, logo), números, eras, tiempos, tema
node $SK/tools/datos.mjs build ~/reels/<slug>  # → race.data.js + data-duration; imprime eras y adelantamientos
node $SK/tools/datos.mjs cues  ~/reels/<slug>  # → --sfx FILE@S de cada adelantamiento (whoosh) y cambio de era (pop)
```

`datos.mjs` es node puro sin red (también en caja). Luego el flujo normal: `frames` (en caja `reel.mjs frames`,
en la Mac `ghosty video frames`), aprobación, `render` con los `--sfx` que dio `cues`. **Sin voz** la mezcla de la
casa deja la cama a −26 LUFS: en la Mac sube con ganancia fija medida (`volume=+9.5dB,alimiter`, nunca `loudnorm`)
hasta ~−16 LUFS, o pon voz (`reel.mjs voz`) si el guion la lleva.

## race.config.json

| Campo | Qué hace |
|---|---|
| `mode` | `"line"` (líneas que crecen, etiquetas a la derecha) o `"bar"` (barras ordenadas que se reacomodan; `top`: cuántas) |
| `aspect` | `"9:16"` (respeta las zonas de TikTok), `"4:5"` (1080×1350, LinkedIn/IG) o `"1:1"`. En 4:5 cambia el `<meta viewport>`, `html,body`, `#root` y sus `data-width/height` a 1080×1350 |
| `title`, `titleLines`, `subtitle` | encabezado (pregunta directa al espectador, ≤ 2 renglones) |
| `source`, `sourceShort`, `sources` | fuente en pantalla (obligatoria), versión corta para el cierre y URLs |
| `series[]` | `{id, name, color, logo?, badge?}` — `logo` = imagen en `assets/` (logo real, sin repintar); si no, `badge` (2 letras) |
| `numbers` | `{div, decimals, prefix, suffix, locale, compact, axisSuffix}`. Ej. PIB: `{div:1e9, suffix:" mmd"}`; pesos: `{prefix:"$", suffix:" MXN", decimals:2}`; usuarios: `{compact:true}` → «1.2 mil M» |
| `timing` | `{start, race, hold, outro, lead}` en segundos; `lead` = fracción de la historia ya dibujada en el cuadro 0 (la miniatura nunca sale vacía) |
| `slow[]` | `{at:"1999", factor:0.55, span:3}` frena el reloj alrededor de una fecha (un adelantamiento importante) |
| `eras[]` | `{from, kicker, label}` — rótulo por época; **≤ 42 caracteres** y **≥ 2.5 s en pantalla** (`check` lo exige) |
| `headroom`, `minSpan`, `top`, `fps` | aire arriba del líder (1.14), años mínimos del eje X al arrancar, series visibles, cuadros por segundo de las tablas |
| `theme` | `{bg, ink, muted, grid, accent, track, font, fontText}` — **la paleta y tipografía de la marca que se pida**, no la de la referencia |
| `cta` | `{text, url}` para el cierre (con `timing.outro`): la gráfica se encoge y entra la idea grande (+ Ghosty sólo en estilo casa) |

## Cómo está hecha (para no romperla)

- `assets/race.js` precalcula cada cuadro en `build()` y `render(t)` sólo lee tablas: es **seek-safe** (un tween de
  GSAP en la timeline pausada la llama). Nada de `requestAnimationFrame` ni reloj propio.
- Interpolación monótona (Fritsch–Carlson): curva suave que no se pasa de los datos. En cada fecha del CSV el valor
  en pantalla es el dato exacto.
- Eje Y: sube rápido (τ 0.28 s) y baja lento (τ 0.7 s); en `line` cabe toda la historia dibujada (un pico viejo nunca
  se sale). Rejilla 1-2-5 que se funde al cambiar de paso, sin brincos.
- Etiquetas: se ordenan por valor, se empujan para no encimarse (alto fijo) y se deslizan con suavizado (τ 0.12 s);
  conector punteado de la punta de la línea a su etiqueta.
- Eventos: `race.events` / `window.__raceEvents` = adelantamientos estables (≥ 0.3 s), entradas de series y cambios
  de era; `datos.mjs cues` los vuelve SFX sin encimar (< 0.35 s gana el adelantamiento).
- **No escribas etiquetas de cierre de script dentro de `race.js`**: el bundle lo mete en línea y rompería la página.

## Lo que retiene (medido en la referencia y en el género)

Referencia medida (`video-linkedin 2.mp4`, 30 s, 720×900): ~1.75 meses/s casi lineal (46 meses en 26 s), eje Y
continuo cada cuadro (máx ≈ líder × 1.2), etiquetas apiladas a la derecha que se cruzan en ~0.3 s, rótulo de era
cada 2–6 s con fundido, 4 s quieto al final; audio sólo música (~143 BPM) que va subiendo (−16.7 → −13.5 dB RMS),
corte a los 25 s y remate en el cuadro final; sin SFX.
Del género (Flourish, d3 bar-chart-race, FT/Observable, «data is beautiful»): gancha porque **es una gráfica que
todos saben leer** y el drama son **los adelantamientos** (ver a alguien pasar al líder); la crítica es que informa
lento, así que: pocas series (≤ 6 líneas; más → `bar`), un rótulo que diga qué está pasando, frenar en el
adelantamiento clave (`slow`) y un SFX en cada uno. Abre con la pregunta, cierra con el resultado quieto ≥ 2.5 s.
