// Extremos, orden de cuadros y error contra lo medido. node tools/test.cjs
const assert = require("assert"), C = require("../spring-curves.js"), M = require("./measured.json");
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const rmse = (pts, f) => Math.sqrt(pts.reduce((s, [t, v]) => s + (f(t) - v) ** 2, 0) / pts.length);
for (const k of Object.keys(C.TRACKS)) {
  const end = C.TRACKS[k].kind === "arrive" ? 1 : 0, N = [...Array(60).keys()];
  near(C[k](-1), 0); near(C[k](0), 0); near(C[k](C.DUR[k]), end); near(C[k](99), end); near(C.ease(k)(0), 0); near(C.ease(k)(1), end);
  const fwd = N.map((n) => C[k](n / 30)), back = [...N].reverse().map((n) => C[k](n / 30)).reverse(); assert.deepStrictEqual(fwd, back);
  for (let n = 1; n < 600; n++) assert(Math.abs(C[k](n / 600) - C[k]((n - 1) / 600)) < 0.06, k + " brinca");
  near(C[k](C.DUR[k], { dur: 2 * C.DUR[k] }), C[k](C.DUR[k] / 2), 1e-9);
  const opt = k === "hitRecoil" ? { rest: 0.534 } : {};
  console.log(k.padEnd(12), "dur", C.DUR[k].toFixed(3), "rmse", rmse(M[k], (t) => C[k](t, opt)).toFixed(4));
}
near(C.hangArc(0), 0); near(C.hangArc(0.333), 1, 1e-4); near(C.hangArc(C.DUR.hangArc), 0); console.log("hangArc      dur", C.DUR.hangArc, "rmse", rmse(M.hangArc, C.hangArc).toFixed(4));
for (const [axis, key] of [["x", "edgeH"], ["y", "edgeV"]]) {
  const e0 = C.edgeStretch(0, { axis }), e1 = C.edgeStretch(9, { axis }); near(e0.lead, 1); near(e1.lead, 0); near(e1.trail, 0);
  // la distancia de arranque no se ve (entra desde fuera de cuadro): se ajusta una sola escala para los dos bordes
  const a = [], b = []; for (const [e, n] of [["l", "lead"], ["t", "trail"]]) for (const [t, v] of M[key][e]) { a.push(C.edgeStretch(t, { axis })[n]); b.push(v); }
  const s = a.reduce((q, x, i) => q + x * b[i], 0) / a.reduce((q, x) => q + x * x, 0), m = Math.max(...b);
  console.log("edgeStretch", axis, "escala px", s.toFixed(0), "rmse", (Math.sqrt(a.reduce((q, x, i) => q + (x * s - b[i]) ** 2, 0) / a.length) / m).toFixed(4));
}
console.log("ok");
