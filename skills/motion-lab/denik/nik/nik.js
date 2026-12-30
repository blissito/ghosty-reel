// Nik oficial (con cabello, ojos cerrados) como recorte de papel. El motor le pide cuadros en cualquier orden:
// el rig guarda estado (el rebote del pelo), así que al retroceder se reinicia y se vuelve a simular desde que entra.
// Se arma con `npm run build` aquí al lado; assets/nik.js es el resultado y no se edita.
import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { makeNik2D, applyPoses } from "nik-3d/nik2d.js";
import SVG from "nik-3d/nik-oficial.svg";
window.PaperNik = (H) => {
  const { clamp, lerp, ink } = window.Paper, spring = window.PaperScore.spring, S = 1000, DT = 1 / 15;
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = S; return c; }, A = mk(), B = mk(), a = A.getContext("2d"), b = B.getContext("2d");
  let nik = null, cur = null; // cur: { s, n } lo último que se simuló
  const ready = (async () => {
    nik = await makeNik2D({ url: "", svg: SVG, THREE, SVGLoader, handStyle: "ball", shadow: false, showHair: true });
    const rig = nik.rig; rig.pose.face.eyesOnly = true; rig.pose.face.talk = 0;
    const R = rig.bodyC.filter(([x]) => x > rig.apex[0] + 40), low = Math.max(...R.map((q) => q[1])), tip = R.filter((q) => q[1] > low - 14);
    rig.shoes.R.ank.splice(0, 2, tip.reduce((s, q) => s + q[0], 0) / tip.length, tip.reduce((s, q) => s + q[1], 0) / tip.length);
    const solve0 = rig.solve, c = [450, 260], W3 = [[450, 260], [550, 260], [450, 360]].map(([x, y]) => [rig.V(x, y), { ...rig.weights(x, y), wL: 0, wR: 0 }]);
    rig.solve = (t, dt) => { const r = solve0(t, dt), [o, x, y] = W3.map(([v, w]) => rig.deform(v, w, new THREE.Vector3())); r.faceFrame = { o, x, y, at: c }; return r; };
  })();
  const UP = { armL: { raise: 2.2, elbow: 0.2 }, armR: { raise: 2.2, elbow: 0.2 } };
  const hop = (name, u) => { if (name !== "cheer") return 0; const p = (u % 1.15) / 0.62; return p < 1 ? Math.sin(p * Math.PI) : 0; };
  function poses(s, t) {
    let i = 0; while (i + 1 < s.steps.length && t >= s.steps[i + 1].t) i++;
    const one = (st, w) => { const u = t - st.t; return st.do === "cheer" ? [[UP, w * (0.85 + 0.15 * Math.sin(u * 9))], ["crouch", w * clamp(0.5 - hop("cheer", u) * 2) * 0.5]] : st.do === "wave" ? [[{ armR: { raise: 2 + 0.35 * Math.sin(u * 8), elbow: 0.3 }, armL: { raise: 0.35 } }, w]] : [[{ armL: { raise: 0.5 }, armR: { raise: 0.5 } }, w]]; };
    const k = i ? clamp((t - s.steps[i].t) / 0.2) : 1; return { list: [...(i && k < 1 ? one(s.steps[i - 1], 1 - k) : []), ...one(s.steps[i], k)], h: hop(s.steps[i].do, t - s.steps[i].t) * k };
  }
  function draw(g, s, t) {
    const n = Math.floor((t - s.t) / DT + 1e-3); if (n < 0 || !nik) return; const rig = nik.rig;
    const set = (q) => { applyPoses(rig.pose, q.list); rig.expression("happy"); rig.look(0, 0); };
    if (!cur || cur.s !== s || n < cur.n) { rig.reset(); cur = { s, n: -1 }; }
    // el tiempo del rig sale del número de cuadro, no de lo que pidan: el mismo cuadro da siempre el mismo dibujo
    while (cur.n < n) { cur.n++; const q = s.t + cur.n * DT; set(poses(s, q)); if (cur.n % 40 === 20) rig.blink(q); if (cur.n < n) rig.solve(q, DT); else { a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, S, S); a.translate(50, 160); nik.draw(a, q, DT); } }
    const p = poses(s, s.t + n * DT);
    b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = "source-over"; b.clearRect(0, 0, S, S); for (let i = 0; i < 14; i++) b.drawImage(A, Math.cos((i / 14) * 6.2832) * 15, Math.sin((i / 14) * 6.2832) * 15);
    b.globalCompositeOperation = "source-in"; b.fillStyle = ink(b, "cream", 3); b.fillRect(0, 0, S, S); b.globalCompositeOperation = "source-over"; b.drawImage(A, 0, 0);
    const e = spring(t - s.t, 1.9, 0.55), y = lerp(H + s.size * 1.6, s.y, e) - p.h * 80 * (s.size / 470), k = s.size / 700;
    g.save(); g.translate(s.x, y); g.scale(k, k); g.shadowColor = "rgba(26,18,10,.42)"; g.shadowBlur = 16; g.shadowOffsetX = 4; g.shadowOffsetY = 9; g.drawImage(B, -500, -882); g.restore();
  }
  return { draw, ready };
};
