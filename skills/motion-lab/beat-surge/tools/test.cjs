// Avance sin retroceso, orden de cuadros y error contra lo medido. node tools/test.cjs
const assert = require("assert"), surge = require("../beat-surge.js"), M = require("./measured.json");
const beats = [0, 0.5, 1, 1.5], f = (t) => surge(t, { beats }), T = [...Array(240).keys()].map((n) => n / 60);
assert.strictEqual(f(0), 0);
T.slice(1).forEach((t, i) => assert(f(t) - f(T[i]) >= 248 / 60 - 1e-6, "se frenó en " + t));
assert.deepStrictEqual(T.map(f), [...T].reverse().map(f).reverse());
assert(Math.abs(f(10) - (2480 + 4 * 289)) < 1e-6);
const d = M.map(([t, x]) => x - f(t)), o = d.reduce((a, b) => a + b) / d.length; // el origen del texto medido es arbitrario
const rmse = Math.sqrt(d.reduce((s, e) => s + (e - o) ** 2, 0) / d.length);
console.log("rmse", rmse.toFixed(2), "px · máximo", Math.max(...d.map((e) => Math.abs(e - o))).toFixed(2), "px · recorrido", M.at(-1)[1].toFixed(0), "px");
assert(rmse < 1.5);
