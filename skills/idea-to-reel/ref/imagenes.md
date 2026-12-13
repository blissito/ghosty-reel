# Imágenes generadas (MAI Flash)

**Ilustración plana NO significa sólo vectores.** El objeto protagonista de cada escena va como imagen MAI Flash
en estilo plano: eso ES ilustración plana. Lo simple y geométrico (flechas, checks, barras, subrayados) sigue en
SVG. Se decide desde el guion: columna «Imagen» de la tabla de beats en `STORY.md`.

## Cómo

- **Siempre `generate_image`** (enruta a MAI Flash). **Prohibidos los bancos de stock** (Unsplash, Pexels,
  Pixabay, Freepik…) y las fotos bajadas de la web: no tienen la dirección de arte del reel ni licencia clara.
- Única tool: **`generate_image`** en su `stage` por default (`sketch` = MAI Image Flash, rápido y barato;
  nunca `final`). Luego `remove_background` para el PNG con alfa, y a `assets/`.
- Prompt en el estilo de la piel. En casa: «ilustración plana, rellenos sólidos, formas redondeadas, borde
  fino, sombra suave, sin gradiente ni grano», más la paleta de la marca.
- **Una sola dirección de arte**: la primera imagen marca el estilo y todas las demás se piden con
  `style_urls: [<esa imagen>]` para que el reel no se vea parchado.
- El PNG se anima igual que un SVG (pop, flote, parallax, máscara) con GSAP/CSS.
- Personas y productos: foto generada con `generate_image`, nunca personas ilustradas.
- **Nunca se genera a Ghosty ni los logos**: van oficiales, sin repintar. Ghosty es siempre
  `https://formmy.app/logo.png` (o el vector del rig), aunque el estilo se saque de la página de otra marca que
  tenga su propio avatar de Ghosty.

## Presupuesto por reel: $1–2 MXN

A 1K cada imagen con su fondo quitado cuesta ≈ $0.20 MXN → 4–8 imágenes. Usa 1K salvo que el objeto llene la
pantalla. Hasta **$5 MXN** sólo si una escena de verdad lo necesita, y se anota el porqué en `STORY.md`; nunca
como costumbre.
