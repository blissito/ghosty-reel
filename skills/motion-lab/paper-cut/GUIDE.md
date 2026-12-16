# Video en papel recortado (paper-cut)
Describes el video en un JSON; el motor dibuja, acomoda letras, sincroniza con la voz y pone música y efectos. No escribes código.

## Antes de escribir
1. Una persona concreta con un problema concreto (oficio, momento, objeto). La primera escena es SU dolor, en palabras que oye o dice cada día. Nada de «¿Sabías que…?».
2. Orden: dolor → se agrava → aparece la ayuda → se ve funcionando con datos reales (precio, hora, nombre) → resultado → cierre. Quitar una escena debe romper la historia.
3. Cada escena muestra lo que dice la voz. Si la voz dice «te pagan», se ve el pago. Nunca un objeto de adorno.
4. 5 a 8 escenas, 12 a 25 s. Una idea por escena. Los renglones son frases completas repartidas («COBRA EL / ANTICIPO»), de 1 a 3 palabras cada uno.
5. Al menos una escena `stage` con los objetos de ESE negocio haciendo algo que cuente la historia (el pedido llega, el dinero entra, lo viejo sale volando). Un protagonista grande (size 420–620) y 2 a 4 secundarios (200–320); algo pasa cada 1.5 s como máximo.
6. Alterna tipos y fondos: nunca dos escenas seguidas con el mismo fondo ni tres del mismo tipo.
7. Usa sólo datos que te dio la persona. No inventes cifras, clientes ni promesas.

## Archivo
{"title", "url": "midominio.com", "mood": "playful|warm|urgent", "voice": "em_santa|em_alex|ef_dora|none", "colors": {"indigo": "#hex"} (opcional, cambia la paleta a la marca), "scenes": [...]}
Colores: indigo yellow lime teal pink orange lila cream ink white green red brown.

Toda escena: {"type", "bg": color, "lines": ["UNO", "DOS"], "say": "frase de la voz", "ghosty"?, "prop"?, "seconds"?, "out"?: "bars|slabs|petals|drop"}
- Renglón: máximo 15 letras; puede ser {"text", "color", "on": "palabra de la voz en la que entra"}. Sin `on` se acomoda solo.
- `say`: 4 a 14 palabras, como habla la gente. Números y siglas escritos como se pronuncian. Con voz, la escena dura lo que dura la frase.
- Cualquier momento se fija con "on": "palabra" (con la voz) o "at": segundos desde el inicio de la escena.

## Tipos
- pile — el problema se amontona. "notes": 3 a 9: frases cortas («¿YA ME / PAGASTE?», « / » parte el renglón) mezcladas con «?», «$», «!». Sin lines.
- title — mensaje grande con Ghosty u objeto.
- stage — escena libre. "items": [{"what": objeto, "x": 0–1080, "y": 700–1650, "size", "color", "in": "drop|pop|left|right|up|toss", "do": "still|sway|hop|shake|spin", "on"/"at", "moves": [{"at"/"on", "x", "y", "rot", "size", "how": "spring|arc|slide"}], "leave": segundo en que sale volando}]. Los renglones ocupan hasta y≈600: no los tapes.
- chat — "messages": [{"text"}, {"from": "me", "text"}] 2 a 5, máximo 54 letras.
- phone — "app", "detail", "amount": "$350", "button", "done", "tags": [2 etiquetas], "pressOn": palabra.
- sheet — hoja con renglones a la que llega una tarjeta: "header", "rows" (2–4, p. ej. horas), "row": índice, "card": {"title", "note"}, "landOn".
- grid — "cells" (4–12), "busy": [índices tachados], "pick": índice, "pickOn".
- checklist — "items": 2 a 4 textos de hasta 22 letras.
- counter — "from", "to", "prefix", "suffix", "label", "landOn". Sólo con cifras reales.
- compare — "before": {"text": "A MANO / 2 HORAS", "what": objeto}, "after": {"text", "what", "on"}.
- cta — siempre la última: "lines", "url".
Objetos: arrow bag bell bill book box bread bubble bug cake calendar card check clock coin cross cup dumbbell flower gear heart key laptop letter lock moon paw phone plane receipt scissors shop star sun taco tooth truck wrench.

## Ghosty
"ghosty": {"do": "float|run|cheer|think|scared|proud|wave|wait|sleep", "enter": "rise|left|right|drop", "x", "y" (pies), "size", "look": [x, y], "then": [{"at"/"on", "do"}]}. Es lila: nunca sobre lila ni indigo. Actúa la historia (se asusta, piensa, corre, festeja): no está de adorno. Si el video es de otra marca, usa los objetos de su negocio y no pongas a Ghosty salvo que lo pidan.

## Revisa la hoja de cuadros antes de entregar
¿Se entiende sin sonido? ¿El primer segundo detiene a alguien? ¿Hay una escena vacía o repetida? ¿Algo tapa, se corta o se encima? ¿El protagonista hace algo? Corrige lo que falle y vuelve a mirar.
