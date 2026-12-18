# pixel: cómo hacer el video

Video vertical de 14 s en **pixel art** para un negocio al que algo se le descompone (pedidos, citas, ventas, inventario): de noche unos bichos descomponen tres datos del negocio, el héroe salta y los arregla golpe a golpe, una ola de luz vuelve todo de día y cierra con la acción. Música y efectos van solos; sin voz.

Editas **un archivo**: `film.html`. Cambias colores, héroe, escenario, las 3 tarjetas y los textos de las 4 escenas. La coreografía no se toca: se acomoda sola.

## Pasos
1. Cambia **todo** lo del ejemplo (Pastelería Luna, Horno, el pastel, el rodillo).
2. `node tools/build.mjs --check` revisa en un segundo y dice qué falta y en qué renglón.
3. `look` y míralo como lo vería un cliente.

## Guion
- Las 4 escenas van en este orden y no se agregan otras: `portada` → `arregla` → `dia` → `cierre`. Cada una lleva `lines` (1 o 2 renglones cortos).
- `portada` abre con una **pregunta al cliente sobre su situación**: «¿Tus pedidos / se descomponen?». Se ve completa desde el primer cuadro: es la miniatura.
- `arregla` dice quién lo arregla: «Horno los arregla / uno por uno.». `dia` dice cómo queda: «Cada pastel sale / a tiempo.».
- `cierre`: `lines` (1 renglón) y `url`: a dónde ir o qué hacer («Escríbenos por WhatsApp», su página).
- Frases completas y concretas, de tú. **Nunca inventes** precios, páginas, teléfonos ni promesas: si no te los dieron, no van.

## Tarjetas (`cards`)
Tres datos del negocio, en la pantalla: dos chicas y la grande al final. Cada una: `{ icon, label, good, bad }`.
- `label` lo que es («PEDIDO 8», «CITA ANA»); `good` el dato bien («$640», «4:00 PM»); `bad` cómo se ve descompuesto («-$640», «25:99», «ERROR»).
- Chicas: `label` hasta 10 letras (8 con icono), `good`/`bad` hasta 8. Grande: `label` hasta 11 con icono y `good`/`bad` de 3 a 5 letras grandes.
- Sólo letras, números y `$ , . : - / % # + ! ? ( )`. Los acentos y la Ñ sí salen.
- `icon` (opcional): cake box calendar clock cart heart star tooth paw car truck money person bell scissors cup bag house bread flower check.

## Escenario (`place`)
`title` el nombre del negocio en la barra (hasta 24 letras) · `left` y `right` lo que hay en el escritorio: mug plant cake cupcakes flowers books bag toolbox bowl. Escoge lo que haga reconocer el negocio.

## Héroe (`cast`)
- `cast({ ghosty: false, hero: "rollingpin" })`: el héroe es un objeto del negocio con ojos, que salta y pega con los mismos resortes. Es lo normal.
- `cast({ ghosty: true, tool: "wrench" })`: Ghosty con su herramienta flotando. **Sólo si lo piden** o si el que arregla es Ghosty. Nunca dibujes otro personaje.
- Objetos: rollingpin broom hammer wrench whisk spatula toothbrush pencil.

## Dibujos propios (`sprites`)
Si falta un objeto, dibújalo en pixeles (la «cabeza», lo que pega, a la izquierda):
```js
sprites({ comb: { rows: ["kkkkkkkkkkkkkkkkkkkk", "k.k.k.k.kkkkkkkkkkkk", "k.k.k.k.k..........."], colors: { k: "#6b3d22" } } });
```
Herramienta o héroe hasta 26×12; escritorio hasta 22×26; icono hasta 9×9. Úsalo por su nombre en `hero`, `tool`, `left`, `right` o `icon`.

## Colores
`night` pared de noche, casi negra (letras blancas encima) · `day` pared de día, clara · `main` el color del negocio en la barra (lleva letras blancas) · `desk` el escritorio · `ink` letras de día · `link` la acción del cierre (oscuro). El `--check` avisa si alguno no se lee. Sin degradados.

## Tiempo
En cualquier escena: `extra: 1` (segundos de más, hasta 4) · `label` (cómo se llama esa parte).

## Voz (sólo si la piden)
`lines.json` empieza vacío (`[]`) y así se queda. Si piden voz: agrega `{"id","text","say"}` (en `say`, números y siglas con letras) y en la escena `voice: "id"`. La escena se alarga hasta que quepa la frase; el héroe sigue brincando.

## No toques
`assets/` (engine.js, sprites.js, ghosty.js, base.css) ni `tools/`.

## Ejemplo: de la pastelería a una veterinaria
- `COLORS` main `#2f7d6d`, day `#e6f4ee`; `cast({ ghosty: false, hero: "broom" })`; `place({ title: "VETERINARIA ROCKY", left: "bowl", right: "plant" })`.
- tarjetas: `paw` «CITA LUNA» 11:00/99:99 · `money` «COBRO» $450/-$450 · `calendar` «CITAS HOY» 9/ERROR.
- portada «¿Tus citas / se enredan?» · arregla «Rocky las ordena / una por una.» · dia «Cada mascota llega / a su hora.» · cierre «Agenda tu cita» + «Escríbenos por WhatsApp».
