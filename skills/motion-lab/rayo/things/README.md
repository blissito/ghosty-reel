# Objetos de «Yivi lo arma»

- `list.json`: los modelos que sí se usan (paquete, archivo, giro, colores, ojos).
- `pack.mjs`: convierte los `.obj` en `film/assets/cosa-<nombre>.glb`.
- Originales (Quaternius, CC0): `video/bench/sources/quaternius-2026-12-24.tgz` en el almacén privado de gs (8 zips).

**Rehacerlos:** extraer los zips y copiar cada `.obj`/`.mtl` a una carpeta como `<pack>__<archivo>.obj` (`pack` es el de `list.json`), y luego
`node pack.mjs <carpeta> ../film/assets-nuevos`; cada salida se copia como `cosa-<nombre>.glb`.

**Agregar uno:** entrada en `list.json`, nombre en `GLB` de `film/assets/engine.js`, nombre en `film/GUIDE.md`, crédito en `film/assets/COSAS.txt`.
Verlo en cuadros y publicar con `scripts/video-bench-template.sh <film> rayo` de ghosty-studio.

`fetch.py` baja de Drive sin sesión; el 24-dic-2026 Drive lo rechazó por cuota y se bajaron desde el navegador.
Personas: ver `PERSONAS.md` (no usar).
