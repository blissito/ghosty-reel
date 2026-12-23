// Biblioteca de subtítulos. Cada estilo con `draws: true` en captions.json tiene aquí su dibujo.
// Para sumar uno: su renglón en captions.json, su letra en assets/ y su función aquí. El motor no se toca.
//   words  cuántas palabras salen juntas, como máximo
//   draw(c, { t, line, tall, width, x, y, wide })   line = { n, start, words: [{ text, at, color, big }] } · t en segundos del video
//   wide(text, size) da el ancho real de la letra (igual en el ensayo que en el navegador)
(function (G) {
  "use strict";
  const { min, max, floor, exp, sin, cos } = Math, hash = (n) => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
  const shade = (hex, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
  const L = (G.Captions = {});

  // Cómic tosco (reel de la libreta, 21-dic-2026): cae enorme, se clava, letras chuecas que tiemblan y bloque negro pesado
  L.comic = { words: 3, draw(c, { t, line, tall, width, x, y, wide }) {
    const gap = 0.36, words = line.words.map((w) => ({ ...w, text: w.text.toUpperCase().replace(/[.,;:]+$/, "") })), len = (r) => r.reduce((s, w) => s + wide(w.text, 100), 0) + 100 * gap * (r.length - 1);
    let rows = [words]; if (tall && words.length > 1 && (100 * width) / len(words) < 135) { let best = Infinity; for (let n = 1; n < words.length; n++) { const r = [words.slice(0, n), words.slice(n)], m = max(len(r[0]), len(r[1])); if (m < best) { best = m; rows = r; } } }
    const lens = rows.map(len), S = min(tall && words.some((w) => w.big) ? 215 : rows.length > 1 ? 172 : 165, (100 * width) / max(...lens)), step = S * 1.04, boil = floor(t * 10), put = [];
    rows.forEach((r, n) => { let at = (-lens[n] * S) / 200; for (const w of r) { const m = wide(w.text, S); put.push({ ...w, m, x: at + m / 2, y: (n - (rows.length - 1)) * step }); at += m + S * gap; } });
    const drift = 1 + 0.05 * min(1, max(0, (t - line.start) / 1.2));
    c.save(); c.translate(x, y); c.rotate((line.n % 2 ? 1 : -1) * 0.04); c.scale(drift, drift); c.font = `${S}px "Caption"`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
    const each = (fn) => put.forEach((w, i) => {
      const u = t - w.at + 0.05; if (u < 0) return;
      const drop = u < 0.1, fall = drop ? 1 + 1.1 * (1 - u / 0.1) ** 2 : 1 - 0.13 * exp(-(u - 0.1) * 13) * cos((u - 0.1) * 34), hit = drop ? 0 : exp(-(u - 0.1) * 9);
      c.save(); c.translate(w.x + 16 * hit * (hash(boil * 3 + i) - 0.5), w.y + 16 * hit * (hash(boil * 5 + i) - 0.5)); c.rotate((i % 2 ? 1 : -1) * 0.2 * (drop ? 1 - u / 0.1 : 0) + 0.05 * hit * sin(u * 60)); c.scale(fall * (1 + 0.1 * hit), fall * (1 - 0.12 * hit));
      let at = -w.m / 2; [...w.text].forEach((ch, n) => { const cw = wide(ch, S), h = (z) => hash(i * 17 + n * 5 + z) - 0.5, b = (z) => hash(i * 13 + n * 7 + boil * 11 + z) - 0.5, z = 1 + 0.16 * h(4); c.save(); c.translate(at + cw / 2 + 4 * b(1), S * (0.36 + 0.09 * h(2)) + 5 * b(2)); c.rotate(0.13 * h(3) + 0.035 * b(3)); c.scale(z, z); fn(ch, w); c.restore(); at += cw; }); c.restore();
    });
    c.strokeStyle = "#000"; c.lineWidth = S * 0.22; c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 24; c.shadowOffsetY = 16; each((ch) => c.strokeText(ch, S * 0.07, S * 0.12)); c.shadowColor = "transparent"; each((ch) => { c.strokeText(ch, S * 0.035, S * 0.06); c.strokeText(ch, 0, 0); });
    each((ch, w) => { c.fillStyle = w.color ? shade(w.color, 0.72) : "#a9a3b8"; c.fillText(ch, 0, 0); });
    each((ch, w) => { c.save(); c.beginPath(); c.rect(-S, -S * 1.2, S * 2, S * 0.96); c.clip(); c.fillStyle = w.color || "#fff"; c.fillText(ch, 0, 0); c.restore(); }); c.restore();
  } };
})(typeof window !== "undefined" ? window : globalThis);
