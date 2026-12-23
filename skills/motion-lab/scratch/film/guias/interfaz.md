# Mostrar una app o interfaz en un reel

Úsalo cuando el producto es una app, un sitio o un sistema. Sale en HTML y GSAP, sin 3D.

## Antes de dibujar

- **Parte de pantallas reales.** Si la persona no las tiene, busca la ficha pública en la App Store: `https://itunes.apple.com/search?term=<app>&country=mx&entity=software` y luego `lookup?id=<id>` (campo `screenshotUrls`). Confirma que quien publica sea el cliente: hay apps con el mismo nombre.
- **Vuelve a dibujar el componente**, no pegues la captura entera: una tarjeta grande con dos o tres datos se lee en el celular; una pantalla completa no.
- Usa nombres y cifras de ejemplo que cuadren entre sí (8 de 12 ganados = 67 %). Lo que no exista en la app se le dice a la persona antes de publicar.
- No mezcles una escena con textura y luz (3D, foto) con personajes planos: se ven pobres al lado.

## Estructura

Problema, promesa, producto, funciones (una por escena), recompensa y cierre.

## Cómo se mueve

1. **La pantalla nueva nace de lo que se tocó.** El botón crece hasta ser la tarjeta y luego aparece su contenido.
2. **El título nace grande al centro y sube** para dejarle su lugar a la interfaz. Palabra por palabra, de borroso a nítido; la palabra clave va en una pastilla.
3. **La tarjeta entra desde abajo inclinada** (`rotationX` -34 a 3), se pasa un poco, se asienta y queda casi quieta.
4. **Los datos cambian ya con la tarjeta quieta**: los números ruedan, las filas se encienden, la palomita cae al final.
5. **Una o dos tarjetas satélite** llegan después y se enciman en una orilla, nunca sobre el dato principal.
6. **La luz sale de atrás de la tarjeta**, sobre fondo casi negro.
7. **La mano señala desde abajo a la derecha**, se inclina al moverse y se quita al terminar: no debe tapar nombres ni cifras.
8. **Tiempo para leer:** dentro de una misma escena, cada función queda quieta al menos 1.2 s ya con sus datos completos (1.5 s o más si lleva cifras). Antes de una cortinilla o del final siguen siendo 2.5 s.
9. **La tarjeta anterior sale antes de que entre la siguiente** y el título nuevo pasa en ese hueco: si se cruzan, el título queda encima de la tarjeta.

## Resortes, no curvas

Con `power3.out` o `back.out` todo llega igual y se siente genérico. Simula resortes con masa y calcula cada valor en función del tiempo, para que el cuadro salga idéntico en cada render:

```js
// goal(t) = a dónde va; kicks = [[segundo, empujón], ...]
function spring(k, c, goal, kicks = [], dur = 30, H = 240) {
  const n = Math.ceil(dur * H), out = new Float32Array(n + 1);
  let x = goal(0), v = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / H;
    for (const [at, p] of kicks) if (Math.round(at * H) === i) v += p;
    v += (k * (goal(t) - x) - c * v) / H; x += v / H; out[i] = x;
  }
  return t => out[Math.max(0, Math.min(n, Math.round(t * H)))];
}
```

- **Firme, no gelatina:** usa `c` entre `1.5 * Math.sqrt(k)` y `1.7 * Math.sqrt(k)`, que deja un rebote de 1 a 3 %. Por debajo de `1.2 * Math.sqrt(k)` una interfaz tiembla y se ve de juguete; eso queda para personajes.
- **Aplastar y estirar, casi nada:** 2 o 3 % al llegar; si se nota, es demasiado.
- **El clic empuja:** la tarjeta se ladea hacia donde se tocó, los elementos vecinos se mueven un poco después según su distancia y sale una onda corta (con una forma de la marca, si la tiene).
- **El cursor es una manita lisa**, blanca con contorno oscuro; ni flecha ni pixelada. Vuela en una curva amplia, frena al llegar, deja una estela corta, y la punta del dedo cae exacta en el botón. Se encoge a ~84 % justo antes del clic.
- **La cámara responde:** se acerca al dato mientras cambia y da un golpe leve en cada clic.
- El rebote es para lo que llega. Las cifras y los textos ya puestos no rebotan.

## Trampas

- Un elemento con `filter: blur()` se recorta si mide más que la pantalla, y también corta su propio resplandor y lo que sobresale, incluso con `blur(0px)`. Pon la tarjeta en una envoltura transparente de 1080 × 1920 y anima la envoltura.
- Dos tarjetas dentro del mismo `preserve-3d` se atraviesan y se ve un corte diagonal. Dale a cada una su propia `perspective`.
- Apaga una escena con `display: none`: con `visibility: hidden`, un hijo que tenga `visibility: visible` se sigue viendo.
- Con `transform-style: preserve-3d`, un elemento inclinado tapa a la mano aunque vaya después en el HTML. La mano va en otra capa, fuera de la escena 3D.
- Revisa cuadros de al menos 400 px de ancho, incluidos los de media transición. En una hoja más chica no se ven los recortes.
