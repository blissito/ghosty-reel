// Pantallas dibujadas en canvas: barra, chat, cotización, agenda y letrero. Unidades del mundo × PX.
export const PX = 300, C = { ink: "#14121f", panel: "#1b1930", line: "#34315a", lilac: "#9a99ea", soft: "#c9c8f6", violet: "#5a4df2", lime: "#c9f56b", white: "#ffffff", dim: "#a7a4cf" };
const clamp = (v) => Math.max(0, Math.min(1, v)), back = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2);
export const canvas = (w, h) => { const q = document.createElement("canvas"); q.width = Math.round(w * PX); q.height = Math.round(h * PX); return q; };
const font = (g, s, w = 600) => { g.font = `${w} ${s}px Outfit`; };
const box = (g, x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const text = (g, s, x, y, size, color, w = 600, al = "left") => { font(g, size, w); g.fillStyle = color; g.textAlign = al; g.fillText(s, x, y); };
export function icon(g, k, x, y, s, color = "#fff") {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.strokeStyle = g.fillStyle = color; g.lineWidth = 8; g.lineCap = g.lineJoin = "round"; g.beginPath();
  if (k === "chat") { g.arc(2, -3, 38, 2.5, 2.5 + Math.PI * 1.78); g.lineTo(-42, 40); g.closePath(); g.stroke(); for (const i of [-16, 2, 20]) { g.beginPath(); g.arc(i, -3, 5, 0, 7); g.fill(); } }
  if (k === "quote") { g.roundRect(-30, -42, 60, 84, 10); g.moveTo(-14, -20); g.lineTo(14, -20); g.moveTo(-14, -2); g.lineTo(14, -2); g.moveTo(-14, 20); g.lineTo(-4, 28); g.lineTo(14, 12); g.stroke(); }
  if (k === "cal") { g.roundRect(-38, -32, 76, 72, 12); g.moveTo(-38, -10); g.lineTo(38, -10); g.moveTo(-18, -44); g.lineTo(-18, -24); g.moveTo(18, -44); g.lineTo(18, -24); g.moveTo(-14, 14); g.lineTo(-3, 24); g.lineTo(16, 4); g.stroke(); }
  if (k === "gear") { g.arc(0, 0, 14, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * 27, Math.sin(a) * 27); g.lineTo(Math.cos(a) * 36, Math.sin(a) * 36); g.stroke(); } }
  if (k === "check") { g.lineWidth = 14; g.moveTo(-30, 2); g.lineTo(-8, 24); g.lineTo(32, -22); g.stroke(); }
  g.restore();
}
export function bar(g, w, h, icons) {
  g.fillStyle = "#16142a"; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "rgba(154,153,234,.34)"); gr.addColorStop(.5, "rgba(154,153,234,.05)"); gr.addColorStop(1, "rgba(90,77,242,.3)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(201,200,246,.55)"; g.lineWidth = 9; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 80); g.stroke();
  for (const [k, x] of icons) icon(g, k, w / 2 + x * PX, h / 2, 150); text(g, "9:41", w / 2 + 2.75 * PX, h / 2 + 44, 124, "#fff", 700, "center"); icon(g, "gear", w / 2 + 4.05 * PX, h / 2, 140);
  g.fillStyle = "rgba(201,200,246,.35)"; g.fillRect(w / 2 + 1.5 * PX, h * .28, 5, h * .44);
}
const frame = (g, w, h, title, k) => { g.fillStyle = C.ink; g.fillRect(0, 0, w, h); box(g, 18, 18, w - 36, h - 36, 60, C.panel); icon(g, k, 130, 132, 96, C.lilac); text(g, title, 205, 158, 80, "#fff", 700); g.fillStyle = C.line; g.fillRect(60, 226, w - 120, 4); };
const bubble = (g, u, x, y, w, h, color, lines, ink, right) => { if (u <= 0) return; const s = back(clamp(u / .3)); g.save(); g.translate(right ? x + w : x, y + h); g.scale(s, s); g.translate(right ? -x - w : -x, -y - h); box(g, x, y, w, h, 56, color); g.beginPath(); g.fillStyle = color; if (right) { g.moveTo(x + w - 60, y + h - 50); g.lineTo(x + w + 12, y + h + 6); g.lineTo(x + w - 120, y + h - 4); } else { g.moveTo(x + 60, y + h - 50); g.lineTo(x - 12, y + h + 6); g.lineTo(x + 120, y + h - 4); } g.fill(); lines.forEach((l, i) => text(g, l, x + 54, y + 108 + i * 92, 78, ink, 600)); g.restore(); };
// cada pantalla recibe tau = segundos desde su clic
export function chat(g, w, h, u) {
  frame(g, w, h, "Mensajes", "chat"); box(g, 70, 268, 130, 130, 65, "#f2b6c6"); text(g, "A", 135, 360, 84, C.ink, 800, "center"); text(g, "Ana", 230, 328, 72, "#fff", 700); text(g, "en línea", 230, 388, 50, C.lime, 500);
  bubble(g, u - .62, 80, 460, 930, 345, "#322f57", ["Hola, ¿cuánto", "cuesta el tinte", "con corte?"], "#fff", false);
  const d = u - 1.0; if (d > 0 && d < .42) { box(g, w - 400, 900, 310, 150, 75, C.lilac); for (let i = 0; i < 3; i++) { g.fillStyle = C.ink; g.beginPath(); g.arc(w - 325 + i * 80, 975 - 18 * Math.max(0, Math.sin(u * 16 - i)), 20, 0, 7); g.fill(); } }
  bubble(g, u - 1.42, 250, 895, 1010, 345, C.lime, ["¡Hola, Ana! Te", "mando tu cotización", "ahora mismo."], C.ink, true); if (u > 1.7) text(g, "Ghosty · 9:41", 262, 1306, 50, C.dim, 500);
}
export function quote(g, w, h, u) {
  frame(g, w, h, "Cotización", "quote"); text(g, "Para Ana", 80, 340, 64, C.dim, 500);
  [["Tinte completo", 900], ["Corte", 350]].forEach(([s, n], i) => { const v = clamp((u - .6 - i * .16) / .22); if (v <= 0) return; g.globalAlpha = v; box(g, 70, 400 + i * 190, w - 140, 160, 40, "#28254a"); text(g, s, 120 - (1 - v) * 60, 502 + i * 190, 72, "#fff", 600); text(g, "$" + n, w - 120, 502 + i * 190, 72, C.soft, 700, "right"); g.globalAlpha = 1; });
  const v = clamp((u - 1.0) / .55), n = Math.round(1250 * (1 - (1 - v) ** 3)); if (v > 0) { box(g, 70, 820, w - 140, 300, 56, C.lilac); text(g, "Total", 125, 1000, 84, C.ink, 700); text(g, "$" + n.toLocaleString("en-US"), w - 120, 1024, 172, C.ink, 800, "right"); }
  const q = back(clamp((u - 1.6) / .28)); if (q > 0) { g.save(); g.translate(360, 1250); g.scale(q, q); box(g, -290, -70, 580, 140, 70, C.lime); icon(g, "check", -215, 0, 90, C.ink); text(g, "Enviada a Ana", -150, 22, 60, C.ink, 700); g.restore(); }
}
export const COLS = ["Lun", "Mar", "Mié", "Jue", "Vie"];
export function agenda(g, w, h, u) {
  frame(g, w, h, "Agenda", "cal"); const cw = (w - 140) / 5; COLS.forEach((d, i) => { const x = 70 + i * cw; box(g, x + 8, 262, cw - 16, h - 320, 34, i === 4 ? "#2f2b5c" : "#232041"); text(g, d, x + cw / 2, 338, 60, i === 4 ? C.lime : C.dim, 700, "center"); });
  [[0, 400, 190, "Luz", C.violet], [0, 690, 190, "Sara", "#7a78d8"], [1, 520, 250, "Mar", C.violet], [2, 400, 240, "Paty", "#7a78d8"], [2, 780, 190, "Inés", C.violet], [3, 600, 250, "Rosa", "#7a78d8"], [4, 400, 190, "Eva", C.violet]].forEach(([i, y, hh, s, c], k) => { const q = back(clamp((u - .4 - k * .05) / .24)); if (q <= 0) return; const x = 70 + i * cw + cw / 2; g.save(); g.translate(x, y + hh / 2); g.scale(q, q); box(g, -cw / 2 + 22, -hh / 2, cw - 44, hh, 30, c); text(g, s, 0, 20, 60, "#fff", 600, "center"); g.restore(); });
}
export function appointment(g, w, h) { g.fillStyle = C.lime; g.fillRect(0, 0, w, h); text(g, "Ana", w / 2, h / 2 - 4, 84, C.ink, 800, "center"); text(g, "5:00", w / 2, h / 2 + 76, 68, C.ink, 600, "center"); }
export function sign(g, w, h) { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#f4f3ff"); gr.addColorStop(1, "#d9d8fb"); g.fillStyle = gr; g.fillRect(0, 0, w, h); text(g, "Tu negocio trabaja.", w / 2, 290, 252, C.ink, 800, "center"); text(g, "Tú sólo das clic.", w / 2, 560, 252, "#4a3fe0", 800, "center"); }
export function url(g, w, h) { g.fillStyle = C.lime; g.fillRect(0, 0, w, h); text(g, "ghosty.studio", w / 2, h / 2 + 56, 172, C.ink, 800, "center"); }
export function key(g, w, h, k) { g.fillStyle = "#1d1a38"; g.fillRect(0, 0, w, h); icon(g, k, w / 2, h / 2 - 16, w * .52); box(g, w * .26, h * .84, w * .48, h * .05, 10, C.lime); }
export function weave(g, w, h) { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = (x + y) / 8 % 2 ? "#a8a8a8" : "#585858"; g.fillRect(x + 1, y + 1, 6, 6); } }
export function grid(g, w, h) { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#6f6de0"); gr.addColorStop(1, "#b9b8f6"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 3; for (let x = 0; x < w; x += 30) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
