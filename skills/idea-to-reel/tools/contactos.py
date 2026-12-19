#!/usr/bin/env python3
# Hoja de contactos: acerca cada momento en que algo toca, sostiene, contiene o tapa a otra cosa.
# Uso, dentro de la carpeta del reel: python3 contactos.py contactos.json salida.png   (pide Pillow y el CLI `ghosty`)
# contactos.json = [[segundo, x, y, lado, "lo que DEBE verse"], …] en pixeles del video
import json, subprocess, sys

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit("falta Pillow: pip install pillow")
if len(sys.argv) != 3:
    sys.exit("uso: contactos.py contactos.json salida.png")

spots, frames = json.load(open(sys.argv[1], encoding="utf-8")), {}
if not spots:
    sys.exit("contactos.json está vacío")
times = sorted({s[0] for s in spots})
for i in range(0, len(times), 16):
    part = times[i:i + 16]
    out = subprocess.run(["ghosty", "video", "frames", ".", ",".join(map(str, part)), "--json"], capture_output=True, text=True)
    try:
        r = json.loads(out.stdout.strip().splitlines()[-1])
    except (IndexError, ValueError):
        sys.exit(f"no salieron los cuadros: {(out.stderr or out.stdout)[-400:]}")
    if len(r.get("frames") or []) < len(part):
        sys.exit(f"no salieron los cuadros: {r.get('error') or 'faltan cuadros'}")
    if not r.get("ok"):
        print("aviso: los cuadros no pasan la revisión:", r.get("error") or r.get("reasons") or "", file=sys.stderr)
    frames.update({t: f["path"] for t, f in zip(part, r["frames"])})

sheet = Image.new("RGB", (2000, -(-len(spots) // 4) * 540), "white")
draw, font = ImageDraw.Draw(sheet), ImageFont.load_default(20)
for n, (t, x, y, side, what) in enumerate(spots):
    left, top, h = n % 4 * 500, n // 4 * 540, side // 2
    sheet.paste(Image.open(frames[t]).convert("RGB").crop((x - h, y - h, x + h, y + h)).resize((494, 494)), (left, top))
    draw.text((left + 4, top + 500), f"{n + 1}. {t}s {what}"[:48], fill="black", font=font)
sheet.save(sys.argv[2])
