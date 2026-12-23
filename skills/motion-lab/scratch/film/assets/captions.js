// Biblioteca de subtítulos. UN ESTILO = UN BLOQUE de este archivo: ni el motor ni el armador se tocan para sumar, quitar o cambiar uno.
// El video lo elige con captions({ style: "…" }); sin eso sale DEFAULT.
//   font    archivo de assets/, o "title" / "body" para usar la letra del video
//   words   cuántas palabras salen juntas, como máximo
//   size(line, o)   { above, below }: cuánto ocupa arriba y abajo de `y`, para que el motor no deje encimar textos
//   draw(c, o)      pinta un grupo. o = { t, line, out, ghost, tall, width, x, y, wide }
//                   line = { n, start, end, leave, words: [{ text, at, color, big }] } · out: 0 en pantalla, 0 a 1 mientras se va
//                   ghost: copia de la estela, sin sombra · wide(text, size): ancho real de la letra
// Cada estilo pasa por `relay`: entra barrido, deja estela y sale disparado antes de que llegue el siguiente.
(function (G) {
  "use strict";
  const { min, max, abs, floor, exp, sin, cos } = Math, hash = (n) => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
  const shade = (hex, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
  const L = (G.Captions = {}), ENTER = 0.13, SIDES = [[-1, 0.12], [0.1, 1], [1, 0.12], [-0.1, 1]]; // izquierda, abajo, derecha, abajo: nunca por arriba, que cruza el dibujo y los títulos (bliss, 23-dic-2026)
  G.CaptionDefault = "comic";

  // relevo en movimiento (libreta Goku y Vegeta, v16): lo que se mueve lleva tres copias detrás
  const relay = (draw) => (c, o) => {
    const { t, line, out = 0 } = o, moving = out > 0 || line.words.some((w) => t - w.at + 0.05 >= 0 && t - w.at + 0.05 < ENTER + 0.02);
    for (const g of moving ? [3, 2, 1, 0] : [0]) { if (g && out > 0 && out - g * 0.11 <= 0) continue; c.save(); c.globalAlpha = g ? 0.34 - g * 0.08 : 1; draw(c, { ...o, t: t - g * 0.014, out: max(0, out - g * 0.11), ghost: g > 0 }); c.restore(); }
  };
  // a dónde se va el grupo entero, y de dónde llega cada palabra
  const leave = (c, line, out, tilt) => { if (!(out > 0)) return; const to = SIDES[(line.n + 2) % 4], go = out * out; c.translate(to[0] * go * 1250, to[1] * go * 1500); c.rotate(to[0] * go * tilt); c.scale(1 + abs(to[0]) * go * 0.9, 1 + abs(to[1]) * go * 0.9); };
  const from = (line, row, rows, i) => (i ? [1, 0] : line.n % 2 || (rows > 1 && !row) ? [-1, 0] : [0, 1]);
  // renglones y tamaño: si en uno queda chico, se apila en dos por el corte más parejo
  const layout = (texts, { width, wide, tall }, { one, two, big, gap, stack }) => {
    const len = (r) => r.reduce((s, w) => s + wide(w, 100), 0) + 100 * gap * (r.length - 1); let cut = 0;
    if (tall && texts.length > 1 && (100 * width) / len(texts) < stack) { let best = Infinity; for (let n = 1; n < texts.length; n++) { const m = max(len(texts.slice(0, n)), len(texts.slice(n))); if (m < best) { best = m; cut = n; } } }
    const rows = cut ? [texts.slice(0, cut), texts.slice(cut)] : [texts], lens = rows.map(len); return { cut, rows, lens, S: min(big && tall ? 200 : cut ? two : one, (100 * width) / max(...lens)) };
  };
  const place = (words, texts, fit, { wide }, gap, step) => { const put = []; let k = 0; fit.rows.forEach((r, n) => { let at = (-fit.lens[n] * fit.S) / 200; r.forEach((text, i) => { const m = wide(text, fit.S); put.push({ ...words[k++], text, m, row: n, i, x: at + m / 2, y: (n - (fit.rows.length - 1)) * step }); at += m + fit.S * gap; }); }); return put; };

  // ---------- comic: cae enorme, se clava, letras chuecas que tiemblan y bloque negro pesado
  const C = { one: 165, two: 150, gap: 0.36, stack: 135 }, loud = (line) => line.words.map((w) => w.text.toUpperCase().replace(/[«»"“”]/g, "").replace(/[.,;:]+$/, "")), fitC = (line, o) => layout(loud(line), o, { ...C, big: line.words.some((w) => w.big) }), up = (S) => 0.6 * max(0, S - 165);
  L.comic = { font: "KomikaAxis.ttf", words: 3,
    size(line, o) { const f = fitC(line, o); return { above: 0.6 * f.S + up(f.S) + (f.rows.length - 1) * f.S * 1.12, below: 118 }; },
    draw: relay((c, o) => {
      const { t, line, out, ghost, x, y, wide } = o, f = fitC(line, o), S = f.S, boil = floor(t * 10), put = place(line.words, loud(line), f, o, C.gap, S * 1.12), drift = 1 + 0.05 * min(1, max(0, (t - line.start) / 1.2));
      c.translate(x, y - up(S)); c.rotate((line.n % 2 ? 1 : -1) * 0.04); leave(c, line, out, 0.35); c.scale(drift, drift); c.font = `${S}px "Caption"`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
      const each = (fn) => put.forEach((w, i) => {
        const u = t - w.at + 0.05; if (u < 0) return; const side = from(line, w.row, f.rows.length, w.i), far = (1 - min(1, u / ENTER)) ** 2 * 760;
        const drop = u < 0.1, fall = drop ? 1 + 0.7 * (1 - u / 0.1) ** 2 : 1 - 0.13 * exp(-(u - 0.1) * 13) * cos((u - 0.1) * 34), hit = drop ? 0 : exp(-(u - 0.1) * 9);
        c.save(); c.translate(side[0] * far + w.x + 16 * hit * (hash(boil * 3 + i) - 0.5), side[1] * far + w.y + 16 * hit * (hash(boil * 5 + i) - 0.5)); c.rotate((i % 2 ? 1 : -1) * 0.2 * (drop ? 1 - u / 0.1 : 0) + 0.05 * hit * sin(u * 60)); c.scale(fall * (1 + 0.1 * hit), fall * (1 - 0.12 * hit));
        let at = -w.m / 2; [...w.text].forEach((ch, n) => { const cw = wide(ch, S), h = (z) => hash(i * 17 + n * 5 + z) - 0.5, b = (z) => hash(i * 13 + n * 7 + boil * 11 + z) - 0.5, z = 1 + 0.16 * h(4); c.save(); c.translate(at + cw / 2 + 4 * b(1), S * (0.36 + 0.09 * h(2)) + 5 * b(2)); c.rotate(0.13 * h(3) + 0.035 * b(3)); c.scale(z, z); fn(ch, w); c.restore(); at += cw; }); c.restore();
      });
      c.strokeStyle = "#000"; c.lineWidth = S * 0.22; if (!ghost) { c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 24; c.shadowOffsetY = 16; } each((ch) => c.strokeText(ch, S * 0.07, S * 0.12)); c.shadowColor = "transparent"; each((ch) => { c.strokeText(ch, S * 0.035, S * 0.06); c.strokeText(ch, 0, 0); });
      each((ch, w) => { c.fillStyle = w.color ? shade(w.color, 0.72) : "#a9a3b8"; c.fillText(ch, 0, 0); });
      each((ch, w) => { c.save(); c.beginPath(); c.rect(-S, -S * 1.2, S * 2, S * 0.96); c.clip(); c.fillStyle = w.color || "#fff"; c.fillText(ch, 0, 0); c.restore(); });
    }) };

  // ---------- clean: el mismo relevo, sobrio. Letra del video, derecha, sin temblor y con un asiento corto
  const N = { one: 118, two: 96, gap: 0.28, stack: 80 }, calm = (line) => line.words.map((w) => w.text.replace(/[«»"“”]/g, "").replace(/[.,;:]+$/, "")), fitN = (line, o) => layout(calm(line), o, N);
  L.clean = { font: "body", words: 4,
    size(line, o) { const f = fitN(line, o); return { above: 70 + (f.rows.length - 1) * f.S * 1.16, below: 70 }; },
    draw: relay((c, o) => {
      const { t, line, out, ghost, x, y } = o, f = fitN(line, o), S = f.S, put = place(line.words, calm(line), f, o, N.gap, S * 1.16);
      c.translate(x, y); leave(c, line, out, 0); c.font = `${S}px "Caption"`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
      const each = (fn) => put.forEach((w) => { const u = t - w.at + 0.05; if (u < 0) return; const side = from(line, w.row, f.rows.length, w.i), far = (1 - min(1, u / ENTER)) ** 2 * 420, z = u < 0.1 ? 1 + 0.14 * (1 - u / 0.1) : 1 - 0.045 * exp(-(u - 0.1) * 13) * cos((u - 0.1) * 30); c.save(); c.translate(w.x + side[0] * far, w.y + side[1] * far); c.scale(z, z); fn(w); c.restore(); });
      c.strokeStyle = "#0b0b0f"; c.lineWidth = S * 0.16; if (!ghost) { c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 22; c.shadowOffsetY = 6; } each((w) => c.strokeText(w.text, 0, S * 0.35)); c.shadowColor = "transparent";
      each((w) => { c.fillStyle = w.color || "#fff"; c.fillText(w.text, 0, S * 0.35); });
    }) };

  // ---------- box: renglón fijo en una caja, sin dibujo propio. Lo pinta el motor con { size, font, color, active, bg, edge, round, words, upper }
  L.box = { words: 5 };
})(typeof window !== "undefined" ? window : globalThis);
