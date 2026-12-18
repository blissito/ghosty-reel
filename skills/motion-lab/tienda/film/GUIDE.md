# tienda: cómo hacer el video

Recorrido de 25 a 45 s por un negocio que vende: su tienda en línea, WhatsApp, el pago, el envío y el cierre. Lo cuentan **tarjetas de interfaz** (navegador, chat, cobro, guía, panel) que llegan inclinadas y se asientan.

Editas **dos archivos**:
- `lines.json`: lo que dice la voz, una frase por escena: `{"id", "text", "say"}`. `text` = subtítulo literal («$1,290», «pasosmx.com»). `say` = cómo se pronuncia, con números en letras («mil doscientos noventa pesos», «pasos eme equis punto com»).
- `film.html`: arriba `format("…")`, `COLORS`, `SHOP` y `PRODUCTS`; abajo una `scene("id", …)` por renglón, con el mismo id.

## Pasos
1. Cambia `COLORS`, `SHOP`, `PRODUCTS` y **todas** las escenas y frases. No dejes nada del ejemplo (Pasos MX, los tenis, la talla 25, Puebla).
2. `node tools/build.mjs --check` dice qué falta y en qué renglón.
3. `look` y míralo como un cliente.

## Guion
- 4 a 7 escenas, una frase por escena (6 a 16 palabras), de tú, como habla la gente.
- La primera abre con una **pregunta directa a quien mira** sobre su situación («¿Buscas tenis cómodos para caminar todo el día?»). Prohibido «Tu X ya hace Y».
- Orden típico: pregunta + producto → la tienda → WhatsApp → pago → envío → cierre. Quita lo que el negocio no hace (sin envíos, sin `shipping`).
- **Nunca inventes** precios, productos, tallas, horarios, cifras, direcciones ni formas de pago: sólo lo que te dio la persona. Si no hay cifras reales, no hay `dashboard`.
- El cierre dice la acción con la dirección: «Pide tus tenis hoy en pasosmx.com».

## Una escena
```js
scene("tienda", { enter: "ball", label: "La tienda" }, (s) => {
  s.rise(s.text("Toda la tienda en línea", { size: 76 }), s.beat(0.4)); // título arriba (opcional, máx. 5 palabras)
  s.store({ url: SHOP.url, name: SHOP.name, products: PRODUCTS, at: s.beat(1), buyOn: "precio" });
});
```
Un título corto y **una tarjeta grande** por escena; se acomoda sola en los tres formatos: no le pongas `x` ni `y`. Si el título ocupa dos renglones, la tarjeta se encoge; si no cabe, `--check` te lo dice.

**Opciones de la escena:** `bg` (`paper`, `mist`, `soft`, `main`, `deep` o un `#color`; no repitas el mismo dos seguidas) · `enter`: `ball`, `halves`, `columns`, `disc`, `burst` (cortinilla; no repitas dos seguidas) · `label` · `soft: true` música tranquila · `captions: false` si el texto ya está en pantalla.

**Tiempos:** `at`, `on`, `buyOn`, `payOn`, `urlOn` llevan una **palabra de la frase** («precio») y caen cuando la voz la dice, o `s.beat(n)` (n golpes de medio segundo). La primera escena: nada antes de `s.beat(2)`.

## Tarjetas
| pieza | qué se ve | qué lleva |
|---|---|---|
| `s.product({...})` | un producto grande con foto, nombre, precio y etiqueta | `photo` o `icon`+`color`, `name` (máx. 22), `price`, `tag` («Nuevo», máx. 12), `note` (máx. 30), `at` |
| `s.store({...})` | el navegador: la dirección se escribe y caen 2 a 4 productos | `url`, `name`, `products`, `cart` («Carrito»), `buyOn` (se agrega uno al carrito) |
| `s.whatsapp({...})` | chat de WhatsApp: el cliente pregunta y el negocio contesta | `name`, `status`, `photo` (avatar), `messages`: 2 a 6 `{ text, me, photo, price, time, on }`. `me: true` = contesta el negocio. Máx. 90 letras |
| `s.checkout({...})` | el cobro: se presiona pagar, se aprueba y cae el aviso | `shop`, `method` («Pago con tarjeta»), `items`: 1 a 3 `["concepto", "$precio"]`, `total`, `payOn`, `done` («Pedido confirmado»), `paid` (globo del cliente, opcional), `account` (la cuenta del negocio que sube; sólo si el video le habla al dueño) |
| `s.shipping({...})` | la guía y el camión que avanza por los pasos | `title`, `code`, `steps` (3 a 5), `reach` (hasta qué paso llega), `eta`, `on` |
| `s.chats({...})` | el problema: el reloj y los chats sin contestar | `time` («23:04»), `label`, `count`, `countLabel`, `rows`: 2 a 5 `{ name, text, time, on }` |
| `s.dashboard({...})` | panel con cifras que cuentan, barras y pedidos | `title`, `kpis`: 1 a 3 `{ label, value }`, `bars` (3 a 14 números), `barsLabel`, `orders`: hasta 3 `{ name, note, tag }` |
| `s.notice({...})` | un aviso en el teléfono | `app`, `title`, `note`, `icon`, `color`, `when` |
| `s.ending({...})` | cierre: la foto, la acción en grande y la dirección que se escribe | `photo` o `icon`, `title` (2 a 5 palabras), `url`, `urlOn`. Siempre en la última escena |

`s.dance(tarjeta.photo, { nod: 3 })` hace latir la foto del cierre con la música. En `scenes.html` hay escenas de ejemplo de cada tarjeta.

## Fotos de la persona
Son `assets/ref-1.jpg`, `ref-2.png`… Si mandó fotos de sus productos, van en `PRODUCTS` con `photo` (se recortan en cuadro: el producto al centro). Su logo no se recorta ni se repinta. Sin fotos, cada producto lleva `icon` y `color`: `bag cake gift cup store truck cart money heart star camera phone scissors house tree clock calendar doc chat pin people search`. Si ninguno es el producto (una llanta, un diente), dibújalo arriba con trazos en un cuadro de 100: `icons({ wheel: '<circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="12"/>' })` y usa `icon: "wheel"`. Nunca un icono que no es (un reloj por una llanta). No dibujes personas.

## Formato
`format("vertical")` va en la primera línea del `<script>`, una sola vez. `"square"` 1080×1080 y `"wide"` 1920×1080: las tarjetas se reacomodan solas (en horizontal, en columnas).

## No toques
`assets/engine.js`, `base.css`, `tools/`. Nada de ligas remotas, `<audio>`, azar ni `!important`. Logos de otras marcas sólo el de WhatsApp que ya trae el chat. Ghosty sólo si te lo piden.

## Ejemplo: de la tienda de tenis a una florería en Mérida
- `COLORS` de su logo; `SHOP` «Flor de Mayo», `flordemayo.mx`; `PRODUCTS` con las fotos que mandó (ramo, caja, arreglo) y sus precios.
- `pregunta` «¿Ya tienes las flores para el 14?» con `product` del ramo · `tienda` · `whatsapp` («¿Entregan hoy en Altabrisa?» → foto del ramo y precio) · `pago` · `envio` con `steps: ["Pagado", "Armado", "En camino", "Entregado"]` · `cierre` «Pide tu ramo hoy».

## Canción
Si la persona quiere una canción en vez de la música del estilo, guárdala como `assets/musica.mp3` (de la galería: `media {id, name: "musica"}`; propia: `music {style, name: "musica"}`). Suena ésa en todo el video, en bucle si es corta y más bajita bajo la voz; los efectos siguen. Para volver a la música del estilo, bórrala.
