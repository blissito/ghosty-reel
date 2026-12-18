# bodega3d: cómo hacer el video

Video vertical (1080×1920) de 12 a 30 s, **con voz**, dentro de una bodega 3D ya horneada (mostrador, anaqueles, lámpara; de noche o de día). Encima van las **cosas del negocio**, de plastilina, y cada escena tiene su **toma** (dónde está la cámara). La cámara se desliza sola de una toma a la siguiente; los tiempos, la música y los efectos se acomodan solos.

Editas **dos archivos**:
- `lines.json`: lo que dice la voz, una frase por escena: `{"id", "text", "say"}`. `say` es como se pronuncia (números y direcciones con letras).
- `film.html`: `format("vertical")`, `video({...})`, las cosas (`prop`) y una `scene("id", {...})` por escena, con el mismo `id` de su frase.

## Pasos
1. Cambia **todas** las escenas, frases y cosas del ejemplo (la distribuidora de Pachuca).
2. `node tools/build.mjs --check` revisa en un segundo y dice qué falta y en qué renglón.
3. `look` y míralo como lo vería un cliente.

## Guion
- 3 a 7 escenas, una idea por escena: pregunta directa al espectador → el negocio lo resuelve → resultado → cierre con la acción y la dirección.
- Cada frase de 4 a 14 palabras, de tú. Los renglones grandes (`lines`) dicen lo esencial: 1 a 3 renglones de máx. 18 letras, en mayúsculas.
- **Nunca inventes** precios, horarios ni cifras: sólo los datos que dio la persona.

## video({...})
`url` (la dirección del cierre, máx. 28 letras) · `mood`: `"playful"`, `"warm"` o `"urgent"` (la música).

## prop("id", {...}): las cosas
`what`: `jug` (garrafa) · `box` (caja) · `bottle` (botella) · `bucket` (cubeta) · `crate` (huacal) · `plant` (planta) · `bag` (bolsa) · `sign` (letrero, con `text` de máx. 24 letras).
`color`: menta, lila, lavanda, durazno, rosa, amarillo, crema, cielo, verde, rojo, cafe, blanco, tinta o `#rrggbb`. `size`: 0.3 a 4 (1 = tamaño real).
`place` dice dónde va, **en un solo texto que empieza con su id**: `"garrafa-1: -0.18 0.94 0.42 giro 15"` = x (izquierda − / derecha +), altura, fondo (+ hacia la cámara), en metros, y el giro en grados.
- Sobre el mostrador: altura `0.94`, x de −0.45 a 0.55, fondo de 0.25 a 0.55.
- En el piso, frente al mostrador: altura `0.00`, x de −1.0 a 1.0, fondo de 0.85 a 1.4.
- Dos cosas nunca en el mismo lugar. La persona puede mover cosas con la mano desde la app: el `place` cambia solo; respétalo.

## scene("id", {...})
`lines` (0–3 renglones) · `light`: `"noche"` o `"dia"` · `show`: lista de ids de las cosas que se ven (sin `show` se ven todas; `show: []` ninguna) · `seconds` para que dure más · `label` (cómo se llama esa parte).
`shot` es la toma, **en un solo texto que empieza con el id de la escena**: `"portada: 0.95 2.10 4.60 mira 0.02 1.15 -0.05 lente 48"` = dónde está la cámara (x y z), a qué punto mira y qué tan abierta (lente 25 cerrada, 50 abierta).
Tomas que funcionan:
- toda la bodega: `0.95 2.10 4.60 mira 0.02 1.15 -0.05 lente 48`
- el mostrador de cerca: `0.20 1.70 2.70 mira 0.00 0.95 0.40 lente 38`
- de lado: `-0.90 1.70 3.10 mira 0.00 1.00 0.30 lente 44`
- el piso de enfrente: `0.10 1.20 3.20 mira 0.00 0.40 1.00 lente 40`
La persona puede fijar la toma desde la app: el `shot` cambia solo y termina en `fija` (`"… lente 38 fija"`). **Una toma `fija` no se toca** salvo que la persona pida cambiar esa toma; si cambias otras escenas, déjala igual.

## Reglas
- Ghosty **nunca** va dentro de la bodega.
- La primera escena es la portada: su `lines` es la pregunta y se ve completa desde el primer cuadro.
- No pongas `<style>`, ligas, azar ni relojes: el mismo segundo siempre pinta el mismo cuadro.

## Canción
Si la persona quiere una canción en vez de la música del estilo, guárdala como `assets/musica.mp3` (de la galería: `media {id, name: "musica"}`; propia: `music {style, name: "musica"}`). Suena ésa en todo el video, en bucle si es corta y más bajita bajo la voz; los efectos siguen. Para volver a la música del estilo, bórrala.
