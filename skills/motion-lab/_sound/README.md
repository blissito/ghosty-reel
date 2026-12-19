# Sonido: uno solo para todos los estilos

Se elige por **lo que pasa en pantalla**. `sounds.json` dice qué significa cada uno, cuándo usarlo y cuándo no; `python3 sound.py ls` lo enseña.

- `at: contact`: el golpe cae en el cuadro exacto en que se tocan. `at: start`: empieza con el movimiento.
- No todo suena. Antes de un golpe que importa, deja un respiro en silencio.
- Un gesto grande lleva dos capas (por ejemplo `pass` al viajar y `land` al caer), no un solo sonido más fuerte.
- `impact` una vez por video, dos como mucho.
- Variantes: se turnan solas; nunca suena la misma dos veces seguidas.

Grabaciones CC0 (Freesound, vía Openverse) con autor y liga en `credits.json`. Aquí **sólo** entra CC0: este repo es público. Lo que no gustó va
en `rejected.json` y `fetch.py <nombre>` busca otras. El estilo pixel conserva sus sonidos de 8 bits y los de papel los suyos.
