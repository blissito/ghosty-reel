// La nave: logo y personaje a la vez. `pose(estado, t)` es pura (mismo t, mismo dibujo): sirve en la interfaz y en un video cuadro por cuadro.
(function (root) {
  "use strict";
  var CREAM = "#FFF8EC", MINT = "#87D8C8", NIGHT = "#191A20", LILAC = "#9A99EA", BLUSH = "#F2A7A0";
  var sin = Math.sin, PI = Math.PI, SC = root.SpringCurves; // curvas medidas de motion-lab (web/curves.js)
  // Cada ojo es una curva de tres puntos con grosor: por eso cualquier expresión se vuelve otra sin cortes.
  function pill(x, y, h, w, lean) { return [x - (lean || 0), y - h / 2, x, y, x + (lean || 0), y + h / 2, w]; }
  function arc(x, y, r, bend, w) { return [x - r, y + bend / 2, x, y - bend, x + r, y + bend / 2, w]; }
  function dot(x, y, w) { return pill(x, y, 0.1, w); }
  function blink(t, every) { var p = t % every; return p > every - 0.16 ? 0.08 : 1; }
  // Brinco con gravedad: se agacha, vuela en parábola y cae. Regresa altura (0..1), agachada, avance en el aire y segundos desde el golpe.
  function leap(u, air) { var c = 0.2, v = (u - c) / air; return { h: v > 0 && v < 1 ? 4 * v * (1 - v) : 0, dip: u < c ? sin(u / c * PI / 2) : 0, v: Math.max(0, Math.min(1, v)), hit: u - c - air }; }
  function swap(t, every, dur, amount) { var i = Math.floor(t / every), side = i % 2 ? -1 : 1; return side * (2 * SC.dropSettle(t - i * every, { dur: dur, amount: amount }) - 1); }
  function nod(t, every) { return SC.turnNod(t % every); }
  function body(o) { return Object.assign({ rot: -7, x: 0, y: 0, sx: 1, sy: 1, cheeks: 0, play: 0, mid: 0, light: 0, glow: 0, puff: -1, pix: 0, burst: 0 }, o); }
  var LX = 214, RX = 298, EY = 226;

  var STATES = {
    // Ojos de pausa: te espera, parpadea y voltea
    idle: { label: "Espera", pose: function (t) { var k = blink(t, 3.4), i = Math.floor(t / 2.2), side = i % 2 ? -1 : 1, x = i ? side * (2 * SC.dropSettle(t - i * 2.2, { amount: 0.4 }) - 1) : SC.dropSettle(t, { amount: 0.4 }); return body({ l: pill(LX + x * 14 + 6, EY, 46 * k, 25), r: pill(RX + x * 14 - 6, EY, 46 * k, 25), x: x * 14, rot: -4 + x * 6, y: sin(t * 1.8) * 9 }); } },
    hello: { label: "Saluda", pose: function (t) { var n = nod(t, 1.5); return body({ l: pill(LX, EY, 46, 25), r: arc(RX, EY + 4, 18, 20, 19), rot: -7 + n * 24, x: n * 16, y: -n * 26, cheeks: 1 }); } },
    listening: { label: "Escucha", pose: function (t) { var k = blink(t, 2.6), n = nod(t, 1.7); return body({ l: pill(LX + 2, EY + 8, 18 * k, 44), r: pill(RX - 2, EY + 8, 18 * k, 44), rot: 5 + n * 8, y: 8 + n * 16 + sin(t * 2.4) * 4 }); } },
    thinking: { label: "Piensa", pose: function (t) { var b = function (i) { return -SC.hangArc((t + 3 - SC.stagger(i, 0.16)) % 1.3, { dur: 0.8 }) * 34; }, x = swap(t, 1.3, 0.9, 0.5); return body({ l: dot(196, EY + b(0) + 12, 27), r: dot(316, EY + b(2) + 12, 27), mid: 27, my: EY + b(1) + 12, x: x * 14, rot: -3 + x * 9 }); } },
    working: { label: "Crea tu video", pose: function (t) { var x = swap(t, 0.5, 0.48, 0.7); return body({ l: pill(LX + x * 24, EY, 24, 25), r: pill(RX + x * 24, EY, 24, 25), x: x * 26, rot: -2 + x * 10, y: -Math.abs(sin(t * 2 * PI)) * 16, glow: 1, light: (t * 0.9) % 1 }); } },
    ready: { label: "Video listo", pose: function (t) { var u = t % 1.9, j = leap(u, 0.5); return body({ l: dot(250, EY, 1), r: dot(262, EY, 1), play: 1 + (j.hit > 0 ? (SC.popRing(j.hit) - 1) * 0.5 : 0) + j.h * 0.15, y: -j.h * 84, rot: -7 + j.h * 5, glow: 0.6, light: (t * 0.5) % 1, sx: 1 + j.dip * 0.2, sy: 1 - j.dip * 0.26, puff: j.hit }); } },
    happy: { label: "Feliz", pose: function (t) { var i = Math.floor(t / 1.15), j = leap(t - i * 1.15, 0.5), side = i % 2 ? -1 : 1; return body({ l: arc(LX, EY + 6, 21, 25, 20), r: arc(RX, EY + 6, 21, 25, 20), y: -j.h * 112, cheeks: 1, rot: -5 + j.h * 12 * side, sx: 1 + j.dip * 0.2, sy: 1 - j.dip * 0.26, puff: j.hit }); } },
    shy: { label: "Le da pena", pose: function (t) { var k = blink(t, 1.9), n = SC.hitRecoil(t % 2.6); return body({ l: pill(LX - 2 - n * 12, EY + 14, 26 * k, 24), r: pill(RX - 20 - n * 12, EY + 14, 26 * k, 24), x: -n * 40, y: 18 + n * 24 + sin(t * 2) * 3, sx: 0.95 - n * 0.07, sy: 0.94 - n * 0.07, cheeks: 1.25, rot: -13 - n * 11 }); } },
    surprised: { label: "Se sorprende", pose: function (t) { var j = leap(t + 0.2, 0.46), e = SC.popRing(t); return body({ l: pill(LX - 6, EY, 8, 56 * e), r: pill(RX + 6, EY, 8, 56 * e), y: -j.h * 120 + (j.hit > 0.5 ? sin((j.hit - 0.5) * 3) * 4 : 0), rot: 0, puff: j.hit }); } },
    oops: { label: "Algo falló", pose: function (t) { var k = blink(t, 3), d = SC.dropSettle(t), n = SC.hitRecoil(t % 2.6); return body({ l: [LX - 16, EY + 16, LX, EY + 4, LX + 15, EY - 5 * k, 22], r: [RX - 15, EY - 5 * k, RX, EY + 4, RX + 16, EY + 16, 22], x: n * 34, y: 24 * d + sin(t * 1.5) * 4, rot: -7 - 9 * d + n * 10, sy: 0.95 }); } },
    sleep: { label: "Descansa", pose: function (t) { var b = sin(t * 1.3), n = nod(t + 0.4, 3.6); return body({ l: arc(LX, EY + 12, 19, -11, 15), r: arc(RX, EY + 12, 19, -11, 15), y: 16 + b * 8 + n * 15, sy: 0.97 + b * 0.02, rot: -11 - n * 5 }); } },
    celebrate: { label: "Celebra", pose: function (t) { var j = leap(t % 1.9, 0.74), a = j.v * j.v * (3 - 2 * j.v); return body({ l: arc(LX, EY + 4, 22, 28, 20), r: arc(RX, EY + 4, 22, 28, 20), rot: -7 + a * 360, y: -j.h * 96, cheeks: 1, glow: 1, light: (t * 1.2) % 1, sx: 1 + j.dip * 0.2, sy: 1 - j.dip * 0.26, puff: j.hit }); } },
    // Tiembla, se vuelve cuadritos, se desarma y se arma otra vez
    pixel: { label: "Se pixela", pose: function (t) { var u = t % 3.4, size = u < 0.3 ? 0 : u < 0.42 ? 10 : u < 0.54 ? 16 : u < 0.66 ? 22 : u < 1.95 ? 28 : u < 2.07 ? 22 : u < 2.19 ? 16 : u < 2.31 ? 10 : 0, b = SC.hangArc(u - 0.85, { dur: 1 }), n = SC.hitRecoil(u - 1.85), shake = u < 0.66 ? sin(u * 70) * 9 * u : 0, joy = u > 1.85; return body({ l: joy ? arc(LX, EY + 6, 21, 25, 20) : pill(LX, EY, 46, 25), r: joy ? arc(RX, EY + 6, 21, 25, 20) : pill(RX, EY, 46, 25), x: shake, y: n * 16 + sin(t * 1.8) * 4, sx: 1 + n * 0.14, sy: 1 - n * 0.2, rot: -4, cheeks: u > 2.31 ? 1 : 0, pix: size, burst: b, puff: u - 1.85 }); } },
    // Movimientos de cuerpo entero
    arrive: { label: "Llega", pose: function (t) { var u = t % 3, v = Math.min(1, u / 0.62); return body({ l: arc(LX, EY + 6, 21, 25, 20), r: arc(RX, EY + 6, 21, 25, 20), x: (1 - v) * 620, y: -420 * (1 - v * v), rot: -3 - (1 - v) * 26, cheeks: 1, puff: u - 0.62 }); } },
    leave: { label: "Se va", pose: function (t) { var u = t % 3, b = SC.dropSettle(u, { dur: 0.6 }), g = Math.max(0, Math.min(1, (u - 0.62) / 0.5)); g = g * g * g; return body({ l: pill(LX + 14, EY, 46, 25), r: pill(RX + 2, EY, 46, 25), x: -b * 54 + g * 760, y: b * 22 - g * 360, rot: -7 + b * 14 - g * 34, sx: 1 + b * 0.12 * (1 - g), sy: 1 - b * 0.16 * (1 - g) }); } },
    yes: { label: "Dice que sí", pose: function (t) { var n = nod(t, 0.8); return body({ l: arc(LX, EY + 8 + n * 12, 20, 24, 20), r: arc(RX, EY + 8 + n * 12, 20, 24, 20), y: n * 48, rot: -2 + n * 5 }); } },
    no: { label: "Dice que no", pose: function (t) { var n = SC.hitRecoil(t % 1.1); return body({ l: pill(LX + n * 22, EY, 32, 25), r: pill(RX + n * 22, EY, 32, 25), x: n * 54, rot: -2 + n * 13 }); } },
    dance: { label: "Baila", pose: function (t) { var i = Math.floor(t / 0.62), j = leap(t - i * 0.62, 0.38), side = i % 2 ? 1 : -1, x = side * (2 * j.v - 1); return body({ l: arc(LX, EY + 5, 21, 25, 20), r: arc(RX, EY + 5, 21, 25, 20), x: x * 46, y: -j.h * 66, rot: x * 15, cheeks: 1, glow: 0.6, light: (t * 0.5) % 1, sx: 1 + j.dip * 0.2, sy: 1 - j.dip * 0.26, puff: j.hit }); } },
    search: { label: "Busca", pose: function (t) { var i = Math.floor(t / 1.1), at = [-1, 1, 0.2, -0.6], a = at[i % 4], b = at[(i + 1) % 4], x = a + (b - a) * SC.dropSettle(t - i * 1.1, { dur: 0.7, amount: 0.6 }); return body({ l: pill(LX + x * 24, EY, 8, 46), r: pill(RX + x * 24, EY + 2, 8, 28), x: x * 34, rot: -2 + x * 13, y: sin(t * 2) * 5, glow: 0.6, light: (t * 0.5) % 1 }); } },
  };

  // El color acompaña la emoción: [casco, panza, luz]. En reposo son los de la marca.
  var BRAND = [CREAM, LILAC, MINT], TINT = {
    listening: [CREAM, "#6CC2B1", MINT], thinking: [CREAM, "#8483E0", "#C3C2FA"], working: [CREAM, "#5AA9F0", "#8CCBFF"], search: [CREAM, "#5AA9F0", "#8CCBFF"],
    ready: [CREAM, "#5CC98A", "#86E8AC"], yes: [CREAM, "#5CC98A", "#86E8AC"], happy: [CREAM, "#F5C04B", "#FFDB70"], celebrate: [CREAM, "#F08BB4", "#FFDB70"], dance: [CREAM, "#F08BB4", "#FFB3D1"],
    shy: ["#FFEFEA", "#F2A7A0", "#FFC4BC"], surprised: [CREAM, "#F5A05B", "#FFC68A"], oops: [CREAM, "#E8705F", "#FF9A88"], no: [CREAM, "#E8705F", "#FF9A88"], sleep: ["#DDE0F2", "#5E6BB8", "#8E9AE0"],
  };
  function mixColor(a, b, k) { if (a === b || k >= 1) return b; if (k <= 0) return a; var o = "#"; for (var i = 1; i < 7; i += 2) { var x = parseInt(a.substr(i, 2), 16), y = parseInt(b.substr(i, 2), 16); o += ("0" + Math.round(x + (y - x) * k).toString(16)).slice(-2); } return o; }

  var KEYS = ["rot", "x", "y", "sx", "sy", "cheeks", "play", "mid", "my", "light", "glow", "puff"];
  function raw(state, t) { var p = (STATES[state] || STATES.idle).pose(Math.max(0, t)); if (p.my === undefined) p.my = EY + 8; p.tint = TINT[state] || BRAND; return p; }
  function pose(state, t) { return weigh(raw(state, t), function (ago) { return raw(state, t - ago); }); }

  // ── Peso: las orillas y el domo siguen al centro con un resorte. `past(s)` dice dónde estaba hace s segundos. ──
  // Resortes de motion-lab/pixel-springs: lo que cuelga (k 260, c 12) llega tarde y se pasa; el cuerpo (k 560, c 15) se aplasta al caer.
  var STEP = 0.02, N = 36, KERNEL = [], BODY = []; (function () { var sum = 0, i, u, v; for (i = 0; i < N; i++) { u = i * STEP; v = Math.exp(-6 * u) * sin(14.97 * u); KERNEL.push(v); sum += v; BODY.push(Math.exp(-7.5 * u) * sin(22.45 * u) / 22.45); } KERNEL = KERNEL.map(function (v) { return v / sum; }); })();
  function turn(a) { return a - 360 * Math.round(a / 360); } // una vuelta completa no es un jalón
  function soft(v, max) { return max * Math.tanh(v / max); }
  function weigh(p, past) {
    var x = 0, y = 0, r = 0, dx = 0, dy = 0, dr = 0, last = p, cut = false, squash = 0, after = null, vx = 0, vy = 0;
    for (var i = 1; i < N; i++) {
      var q = cut ? last : past(i * STEP); if (Math.abs(q.x - last.x) > 150 || Math.abs(q.y - last.y) > 150) { cut = true; q = last; } // el ciclo volvió a empezar
      var v = (last.y - q.y) / STEP; if (i === 1) { vy = v; vx = (last.x - q.x) / STEP; }
      if (after !== null && after < v) squash += BODY[i - 1] * 0.026 * (Math.max(0, -after) - Math.max(0, -v) - 1.25 * (Math.max(0, v) - Math.max(0, after))); // cae: se aplasta · despega: se estira
      after = v; dx += q.x - last.x; dy += q.y - last.y; dr += turn(q.rot - last.rot); last = q;
      x += KERNEL[i] * dx; y += KERNEL[i] * dy; r += KERNEL[i] * dr;
    }
    var a = -p.rot * PI / 180, c = Math.cos(a), d = sin(a);
    p.lx = soft((x * c - y * d) * 1.7, 88); p.ly = soft((x * d + y * c) * 1.25, 74); p.lr = soft(r * 1.9, 34);
    p.st = soft(squash + Math.min(0.2, Math.abs(vy) * 0.00022) - Math.min(0.2, Math.abs(vx) * 0.00022), 0.4);
    return p;
  }
  // Mueve un punto del dibujo según el retraso: el domo se inclina, el plato se dobla y la orilla de atrás se estira
  function warp(p, x, y) {
    var lx = p.lx || 0, ly = p.ly || 0, lr = (p.lr || 0) * PI / 180, u = (x - 256) / 242, rim = u * u, top = Math.pow(Math.max(0, Math.min(1, (330 - y) / 200)), 1.3);
    var trail = u * lx > 0 ? 0.6 : 0.18;
    return [x + lx * 0.75 * top + lx * trail * rim * (1 - top) - lr * (y - 306) * 0.9 * top + (x - 256) * ly * 0.0032 * (0.4 + top),
      y + ly * 1.05 * rim + ly * 0.42 * top + lr * (x - 256) * 0.75 * rim - Math.abs(lx) * 0.12 * top];
  }
  // Trazos en curvas cúbicas absolutas: [inicio, [c1, c2, fin]…]
  var DOME = [[14, 306], [14, 285, 52, 282, 88, 268], [150, 244, 138, 130, 256, 130], [374, 130, 362, 244, 424, 268], [460, 282, 498, 285, 498, 306], [498, 350, 390, 382, 256, 382], [122, 382, 14, 350, 14, 306]];
  var UNDER = [[16, 314], [64, 341, 154, 354, 256, 354], [358, 354, 448, 341, 496, 314], [486, 354, 384, 382, 256, 382], [128, 382, 26, 354, 16, 314]];
  var GLASS = [[256, 160], [336, 160, 364, 180, 364, 227], [364, 274, 336, 296, 256, 296], [176, 296, 148, 274, 148, 227], [148, 180, 176, 160, 256, 160]];
  function bend(p, shape) { return shape.map(function (c, i) { var o = []; for (var k = 0; k < c.length; k += 2) { var w = warp(p, c[k], c[k + 1]); o.push(n(w[0]), n(w[1])); } return (i ? "C" : "M") + o.join(" "); }).join("") + "Z"; }
  function blend(a, b, u) {
    var body = SC.dropSettle(u, { dur: 0.6, amount: 0.45 }), eyes = SC.popRing(u, { dur: 0.45, amount: 0.6 }), o = {};
    var m = function (x, y) { return x + (y - x) * eyes; }, mb = function (x, y) { return x + (y - x) * body; };
    b.rot = a.rot + turn(b.rot - a.rot); // por el lado corto
    KEYS.forEach(function (f) { o[f] = f === "light" || f === "glow" || f === "puff" ? b[f] : f === "play" || f === "mid" || f === "my" ? m(a[f], b[f]) : mb(a[f], b[f]); });
    o.tint = b.tint.map(function (c, i) { return mixColor(a.tint[i], c, u / 0.35); });
    o.pix = a.pix && u < 0.36 ? [22, 16, 10][Math.floor(u / 0.12)] : b.pix; o.burst = a.burst * Math.max(0, 1 - u / 0.3) + b.burst; // al salir a medias se vuelve a armar
    o.l = a.l.map(function (x, i) { return m(x, b.l[i]); }); o.r = a.r.map(function (x, i) { return m(x, b.r[i]); });
    return o;
  }
  var n = function (x) { return Math.round(x * 100) / 100; };
  // La nave en cuadritos de verdad: se pregunta de qué color es cada celda. `burst` las avienta y las regresa.
  function flat(p, shape) {
    var o = [], a = shape[0], x = a[0], y = a[1]; for (var i = 1; i < shape.length; i++) { var c = shape[i]; for (var k = 1; k <= 8; k++) { var u = k / 8, v = 1 - u; o.push(place(p, warp(p, v * v * v * x + 3 * v * v * u * c[0] + 3 * v * u * u * c[2] + u * u * u * c[4], v * v * v * y + 3 * v * v * u * c[1] + 3 * v * u * u * c[3] + u * u * u * c[5]))); } x = c[4]; y = c[5]; } return o;
  }
  function place(p, w) { var st = squeeze(p), x = (w[0] - 256) * st[0], y = 380 + (w[1] - 380) * st[1] - 262, a = p.rot * PI / 180, c = Math.cos(a), d = sin(a); return [256 + x * c - y * d + p.x, 262 + x * d + y * c + p.y]; }
  function inside(poly, x, y) { var hit = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var a = poly[i], b = poly[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; } return hit; }
  function cells(p, l, r) {
    var out = ["", "", "", "", "", ""], s = p.pix; if (!s) return out;
    var shapes = [DOME, UNDER, GLASS].map(function (q) { return flat(p, q); }), eyes = [];
    [l, r].forEach(function (e) { for (var i = 0; i <= 8; i++) { var u = i / 8, v = 1 - u, q = place(p, [v * v * e[0] + 2 * v * u * e[2] + u * u * e[4], v * v * e[1] + 2 * v * u * e[3] + u * u * e[5]]); eyes.push([q[0], q[1], Math.max(e[6], s) / 2]); } });
    for (var y = -84 + s / 2; y < 556; y += s) for (var x = -64 + s / 2; x < 576; x += s) {
      var c = inside(shapes[1], x, y) ? 1 : inside(shapes[0], x, y) ? 0 : -1; if (inside(shapes[2], x, y)) c = 2; if (c < 0) continue;
      if (c === 2 && eyes.some(function (e) { return Math.hypot(e[0] - x, e[1] - y) < e[2]; })) c = 3;
      var h = Math.abs(sin(x * 12.9 + y * 78.2) * 43758.5) % 1, b = p.burst * (0.35 + h * 0.75), w = s * (1 - p.burst * 0.35 * h) + 0.4, X = x + (x - 256) * b * 0.75 + sin(h * 40) * 34 * b, Y = y + (y - 290) * b * 1.15 - b * 46 + Math.cos(h * 50) * 40 * b;
      if (p.burst > 0.12 && c !== 3) c = [0, 1, 3, 4, 5][Math.floor(h * 97) % 5]; // desarmada es confeti
      out[c] += "M" + n(X - w / 2) + " " + n(Y - w / 2) + "h" + n(w) + "v" + n(w) + "h" + n(-w) + "Z";
    }
    return out;
  }
  // Aplastar sin que se salga de la pantalla: el ancho cede menos que el alto
  function squeeze(p) { var k = 1 + (p.st || 0); return [p.sx * Math.pow(k, -0.6), p.sy * k]; }
  // Pedacitos que saltan con el golpe y se frenan con el aire
  function puff(u) {
    if (!(u > 0 && u < 0.5)) return { d: "M0 0", opacity: 0 };
    var d = "", k = 1 - Math.exp(-7 * u); for (var i = 0; i < 10; i++) { var side = i % 2 ? 1 : -1, j = i >> 1, r = (13 - j * 1.6) * (1 - u / 0.5), x = 256 + side * (130 + j * 22 + k * (70 + j * 26)), y = 392 - k * (12 + j * 24) + u * u * 260; d += "M" + n(x - r) + " " + n(y) + "a" + n(r) + " " + n(r) + " 0 1 0 " + n(2 * r) + " 0a" + n(r) + " " + n(r) + " 0 1 0 " + n(-2 * r) + " 0Z"; }
    return { d: d, opacity: 1 };
  }
  function attrs(p) {
    // La cara va dentro del domo y llega un poco después que el vidrio
    var slide = function (x, y) { var w = warp(p, x, y); return [w[0] - x + (p.lx || 0) * 0.16, w[1] - y + (p.ly || 0) * 0.16]; };
    var moved = function (e) { var s = slide(e[2], e[3]); return e.map(function (v, i) { return i === 6 ? v : v + s[i % 2]; }); }, L = moved(p.l), R = moved(p.r), px = cells(p, L, R), st = squeeze(p), hull = p.tint[0], belly = p.tint[1], glow = p.tint[2];
    var eye = function (e) { return { d: "M" + n(e[0]) + " " + n(e[1]) + "Q" + n(e[2]) + " " + n(e[3]) + " " + n(e[4]) + " " + n(e[5]), stroke: glow, "stroke-width": n(Math.max(0, e[6])) }; };
    var q = Math.max(0, p.play), a = p.light * PI, hide = q > 0.6 ? 0 : 1, face = slide(256, EY), lamp = warp(p, 256 - Math.cos(a) * 178, 336 + sin(a) * 26);
    return {
      puff: Object.assign(puff(p.puff), { fill: glow }),
      ship: { transform: "translate(" + n(p.x) + " " + n(p.y) + ") rotate(" + n(p.rot) + " 256 262) translate(256 380) scale(" + n(st[0]) + " " + n(st[1]) + ") translate(-256 -380)", opacity: p.pix ? 0 : 1 },
      px0: { d: px[0] || "M0 0", fill: hull }, px1: { d: px[1] || "M0 0", fill: belly }, px2: { d: px[2] || "M0 0" }, px3: { d: px[3] || "M0 0", fill: glow }, px4: { d: px[4] || "M0 0" }, px5: { d: px[5] || "M0 0" },
      l: Object.assign(eye(L), { opacity: hide }), r: Object.assign(eye(R), { opacity: hide }),
      dome: { d: bend(p, DOME), fill: hull }, under: { d: bend(p, UNDER), fill: belly }, glass: { d: bend(p, GLASS) },
      mid: { fill: glow, cx: n(256 + face[0]), cy: n(p.my + face[1]), r: n(Math.max(0, p.mid / 2)) },
      play: { fill: glow, stroke: glow, transform: "translate(" + n(262 + face[0]) + " " + n(EY + face[1]) + ") scale(" + n(q) + ")", opacity: q < 0.05 ? 0 : 1 },
      cheeks: { transform: "translate(" + n(face[0]) + " " + n(face[1]) + ")", opacity: n(Math.max(0, Math.min(1, p.cheeks * 0.8))) },
      light: { fill: hull, cx: n(lamp[0]), cy: n(lamp[1]), opacity: n(p.glow * sin(a)) },
    };
  }
  var at = function (o) { return Object.keys(o).map(function (k) { return k + '="' + o[k] + '"'; }).join(" "); };
  function svg(p) {
    var a = attrs(p);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-64 -84 640 640" aria-hidden="true"><path data-k="puff" ' + at(a.puff) + '/><g data-k="ship" ' + at(a.ship) + '>' +
      '<path data-k="dome" ' + at(a.dome) + '/>' +
      '<path data-k="under" ' + at(a.under) + '/>' +
      '<ellipse data-k="light" rx="34" ry="9" ' + at(a.light) + '/>' +
      '<path data-k="glass" fill="' + NIGHT + '" ' + at(a.glass) + '/>' +
      '<g data-k="cheeks" fill="' + BLUSH + '" ' + at(a.cheeks) + '><ellipse cx="182" cy="259" rx="13" ry="7"/><ellipse cx="330" cy="259" rx="13" ry="7"/></g>' +
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path data-k="l" ' + at(a.l) + '/><path data-k="r" ' + at(a.r) + '/></g>' +
      '<circle data-k="mid" ' + at(a.mid) + '/>' +
      '<path data-k="play" stroke-width="22" stroke-linejoin="round" d="M-24 -29L28 0L-24 29Z" ' + at(a.play) + '/></g>' +
      ["", "", NIGHT, "", "#FFDB70", "#F08BB4"].map(function (c, i) { return '<path data-k="px' + i + '" ' + (c && 'fill="' + c + '" ') + at(a["px" + i]) + '/>'; }).join("") + '</svg>';
  }

  // ── En la página: una sola vuelta de animación para todas las copias ──
  var all = [], running = false, calm = root.matchMedia ? root.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  // Te sigue con la mirada y se inclina hacia ti; si dejas quieto el mouse, vuelve a lo suyo
  var aim = { x: 0, y: 0, at: -1e9 }, CARES = { sleep: 0, celebrate: 0, arrive: 0, leave: 0, pixel: 0, ready: 0.3, working: 0.5, thinking: 0.5, search: 0.4, happy: 0.6, dance: 0.5 };
  if (root.document) root.document.addEventListener("pointermove", function (e) { aim.x = e.clientX; aim.y = e.clientY; aim.at = performance.now(); }, { passive: true });
  function gaze(m, p, now) {
    var g = m.gaze, dt = Math.min(0.05, (now - (g.at || now)) / 1000), care = CARES[m.state] === undefined ? 1 : CARES[m.state], on = now - aim.at < 3500 && care > 0, ease = 1 - Math.exp(-dt * 11); g.at = now;
    var x = 0, y = 0; if (on) { var b = m.host.getBoundingClientRect(), s = Math.max(120, b.width); x = Math.tanh((aim.x - b.left - b.width / 2) / s); y = Math.tanh((aim.y - b.top - b.height / 2) / s); }
    g.x += (x * care - g.x) * ease; g.y += (y * care - g.y) * ease; g.on += ((on ? 1 : 0) - g.on) * ease;
    var own = m.state === "idle" ? p.x * g.on : 0, ex = g.x * 32 - own, ey = g.y * (g.y > 0 ? 24 : 20); // en espera deja de voltear sola
    [p.l, p.r].forEach(function (e) { for (var i = 0; i < 6; i++) e[i] += i % 2 ? ey : ex; });
    p.rot += g.x * 11 - own * 0.43; p.x += g.x * 20 - own; p.y += g.y * 12; return p;
  }
  function frame(now) {
    all = all.filter(function (m) { return m.host.isConnected; });
    all.forEach(function (m) {
      if (m.still && calm.matches) return;
      var p = raw(m.state, calm.matches ? 0.6 : (now - m.since) / 1000), u = (now - m.since) / 1000;
      if (!calm.matches) gaze(m, p, now);
      if (m.from && u < 0.6 && !calm.matches) p = blend(m.from, p, u); else m.from = null;
      if (!calm.matches) { m.trail.unshift({ at: now, x: p.x, y: p.y, rot: p.rot }); while (m.trail.length > 2 && now - m.trail[m.trail.length - 2].at > 700) m.trail.pop(); var j = 0; weigh(p, function (ago) { var want = now - ago * 1000, tr = m.trail; while (j < tr.length - 1 && tr[j + 1].at > want) j++; var b = tr[j], c = tr[j + 1]; if (!c) return b; var k = Math.max(0, Math.min(1, (b.at - want) / (b.at - c.at || 1))); return { x: b.x + (c.x - b.x) * k, y: b.y + (c.y - b.y) * k, rot: b.rot + turn(c.rot - b.rot) * k }; }); }
      m.now = p; m.still = true; var a = attrs(p);
      Object.keys(a).forEach(function (key) { Object.keys(a[key]).forEach(function (f) { m.part[key].setAttribute(f, a[key][f]); }); });
    });
    if (all.length) requestAnimationFrame(frame); else running = false;
  }
  function mount(host, state) {
    var m = { host: host, state: STATES[state] ? state : "idle", since: performance.now(), from: null, trail: [], part: {}, gaze: { x: 0, y: 0, on: 0, at: 0 } };
    m.now = pose(m.state, 0); host.innerHTML = svg(m.now);
    host.querySelectorAll("[data-k]").forEach(function (e) { m.part[e.dataset.k] = e; });
    m.set = function (s) { if (!STATES[s] || s === m.state) return; m.from = m.now; m.state = s; m.since = performance.now(); m.still = false; };
    all.push(m); if (!running) { running = true; requestAnimationFrame(frame); } return m;
  }
  root.Ship = { STATES: STATES, pose: pose, svg: svg, mount: mount, raw: raw, blend: blend, weigh: weigh, attrs: attrs };
})(typeof window === "undefined" ? globalThis : window);
