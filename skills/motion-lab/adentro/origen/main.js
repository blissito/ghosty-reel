const { min, max, sin, cos, PI, floor } = Math, W = 1080, H = 1920, CREAM = "#fff8ec", INK = "#191a20";
const mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, "0")).join("");
const rnd = (i) => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - floor(x); };
const T = THREE, { mat, mesh, make } = makers(T), root = document.getElementById("root");
const gl = new T.WebGLRenderer({ canvas: document.getElementById("cv"), antialias: true, preserveDrawingBuffer: true });
gl.setPixelRatio(1); gl.setSize(W, H, false); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, W / H, 0.1, 160); scene.background = new T.Color();
const sun = new T.DirectionalLight(0xffffff, 1.9); sun.position.set(-8, 18, 13); sun.target.position.set(0, 4, 0); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 15, bottom: -13, near: 1, far: 60 });
scene.add(new T.HemisphereLight(0xffffff, 0xe6dcc8, 1.9), sun, sun.target);

// ---------- el mundo: lomas con casitas y arbolitos, para que el producto se vea gigante ----------
const HOP = [], CLOUDS = [];
function world(c) {
  const g = new T.Group(); scene.add(g);
  const hill = (x, y, z, r, q, k = 0.4) => { const h = mesh(new T.SphereGeometry(r, 72, 48), mat(q), g, x, y - r * k, z); h.scale.y = k; return (a, b) => { const px = x + a, pz = z + b, d = 1 - (a * a + b * b) / (r * r); return [px, y - r * k + r * k * Math.sqrt(max(0, d)), pz]; }; };
  const main = hill(0, 0, 0, 24, c.ground, 0.22), left = hill(-11, 1.6, -13, 9, c.far), right = hill(11, 2.6, -17, 11, c.far2);
  const tree = (p, s, i) => { const t = new T.Group(); t.position.set(...p); t.scale.setScalar(s); g.add(t); HOP.push([t, p[1], Math.hypot(p[0], p[2])]); mesh(new T.CylinderGeometry(0.07, 0.09, 0.4, 12), mat("#8a5a3c"), t, 0, 0.2); if (i % 2) mesh(new T.ConeGeometry(0.36, 0.95, 28), mat(c.tree), t, 0, 0.8); else { mesh(new T.SphereGeometry(0.4, 24, 18), mat(c.tree2), t, 0, 0.72); } };
  [[-3.9, 1.6], [-3.3, 3.2], [3.8, 0.6], [4.3, 2.6], [2.9, 4.1], [-4.6, -1.2], [4.8, -2], [-1.6, 4.9], [-5, 4]].forEach(([a, b], i) => tree(main(a, b), 0.75 + rnd(i) * 0.45, i));
  [[2.5, 7.2], [4.4, 6.4]].forEach(([a, b], i) => { tree(left(a, b), 0.95, i); });
  const house = (p, s, q, r) => { const h = new T.Group(), b = new T.Group(); h.position.set(...p); h.scale.setScalar(s); h.rotation.y = r; g.add(h); h.add(b); HOP.push([h, p[1], Math.hypot(p[0], p[2])]); make.casa(b, q, { cream: CREAM, dark: mix(q, INK, 0.45) }); };
  house(main(-4.1, 0.2), 0.62, "#ff8d7a", 0.5); house(main(3.3, 2.3), 0.62, "#ffc861", -0.5); house(main(-2.5, 4.2), 0.55, "#8cc8f0", 0.35); house(left(2, 5), 0.95, "#ffc861", 0.4); house(right(-3.4, 8.4), 0.8, "#ff8d7a", -0.3);
  const cloud = (x, y, z, s) => { const q = new T.Group(); q.position.set(x, y, z); q.scale.setScalar(s); g.add(q); CLOUDS.push([q, x, y]); [[0, 0, 1], [1.05, -0.15, 0.75], [-1.05, -0.2, 0.7], [0.45, 0.45, 0.72]].forEach(([a, b, r]) => { const m = mesh(new T.SphereGeometry(r, 30, 22), mat(c.cloud), q, a, b); m.castShadow = false; }); };
  cloud(-7.4, 18.6, -20, 1.2); cloud(8.2, 20.4, -20, 0.9);
  return g;
}

// ---------- hamburguesa: seis capas, cada una con la base en y = 0 ----------
const R = 2.5, lathe = (p, n = 72) => new T.LatheGeometry(p.map(([x, y]) => new T.Vector2(x, y)), n);
const pill = (r, h, e = h / 2) => { const p = [[0, 0]]; for (let i = 0; i <= 10; i++) { const a = -PI / 2 + (i / 10) * PI / 2; p.push([r - e + cos(a) * e, e + sin(a) * e]); } for (let i = 0; i <= 10; i++) { const a = (i / 10) * PI / 2; p.push([r - e + cos(a) * e, h - e + sin(a) * e]); } p.push([0, h]); return lathe(p); };
const food = {
  base(g) { mesh(pill(R, 0.85, 0.36), mat("#e9a04f"), g); mesh(new T.CylinderGeometry(R - 0.2, R - 0.2, 0.05, 64), mat("#ffe2ab"), g, 0, 0.84); return 0.85; },
  carne(g) { const m = mesh(pill(R + 0.08, 0.8, 0.38), mat("#8a4a30"), g), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.018 * sin(a * 11 + y * 7) + 0.012 * sin(a * 23 - y * 9); p.setX(i, x * k); p.setZ(i, z * k); } m.geometry.computeVertexNormals(); for (const x of [-1.2, -0.4, 0.4, 1.2]) mesh(new T.RoundedBoxGeometry(0.17, 0.05, 2 * Math.sqrt(5 - x * x), 3, 0.02), mat("#5f2f20"), g, x, 0.8); return 0.8; },
  queso(g) { const b = new T.BoxGeometry(4.35, 0.17, 4.35, 48, 1, 48), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const d = max(0, Math.hypot(p.getX(i), p.getZ(i)) - 2.25); p.setY(i, p.getY(i) + 0.085 - min(0.75, d * 0.95 + d * d * 0.3)); } b.computeVertexNormals(); const m = mesh(b, mat("#ffc23d"), g); m.rotation.y = PI / 4; return 0.17; },
  jitomate(g) { [[-0.95, 0.35, 0], [1.0, 0.3, 0.02], [0.05, -1.0, 0.04], [0, 1.15, 0.06]].forEach(([x, z, y]) => { const q = new T.Group(); q.position.set(x, y, z); g.add(q); mesh(pill(1.28, 0.3, 0.12), mat("#e8483c"), q); mesh(new T.CylinderGeometry(1.1, 1.1, 0.02, 48), mat("#ff8069"), q, 0, 0.3); for (let i = 0; i < 6; i++) { const a = i * PI / 3, s = mesh(new T.SphereGeometry(0.2, 16, 10), mat("#ffd08a"), q, cos(a) * 0.68, 0.31, sin(a) * 0.68); s.scale.set(1.2, 0.12, 0.8); s.rotation.y = -a; } }); return 0.36; },
  lechuga(g) { [["#7ccb5b", 0, 2.95, 9], ["#a2e07a", 0.14, 2.6, 11]].forEach(([q, y, r, n], j) => { const N = 220, M = 14, v = [], ix = []; for (let i = 0; i <= M; i++) for (let k = 0; k <= N; k++) { const a = (k / N) * PI * 2, u = i / M, rr = r * u * (1 + 0.035 * sin(a * n * 0.5 + j)); v.push(cos(a) * rr, y + 0.16 + Math.pow(u, 5) * (0.2 * sin(a * n) + 0.09 * sin(a * n * 2.3 + j)) - Math.pow(u, 8) * 0.12, sin(a) * rr); } for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const p = i * (N + 1) + k, o = p + N + 1; ix.push(p, p + 1, o, o, p + 1, o + 1); } const e = new T.BufferGeometry(); e.setAttribute("position", new T.Float32BufferAttribute(v, 3)); e.setIndex(ix); e.computeVertexNormals(); const m = mat(q); m.side = T.DoubleSide; mesh(e, m, g); }); return 0.36; },
  pan(g) { const p = [[0, 0]]; for (let i = 0; i <= 8; i++) { const a = -PI / 2 + (i / 8) * PI / 2; p.push([R - 0.3 + cos(a) * 0.3, 0.3 + sin(a) * 0.3]); } for (let i = 1; i <= 24; i++) { const a = (i / 24) * PI / 2; p.push([R * Math.pow(cos(a), 0.72), 0.3 + 1.45 * sin(a)]); } mesh(lathe(p), mat("#f0a653"), g); for (let i = 0; i < 46; i++) { const e = 0.32 + 0.62 * Math.sqrt(rnd(i + 5)) , a = i * 2.39996, th = e * PI / 2, r = R * Math.pow(cos(PI / 2 - th * 0.86), 0.72) * 0.985, y = 0.3 + 1.45 * sin(PI / 2 - th * 0.86), s = mesh(new T.SphereGeometry(0.085, 12, 8), mat("#fff1cf"), g, cos(a) * r, y + 0.02, sin(a) * r); s.scale.set(0.75, 0.5, 1.35); s.rotation.set(0, -a + rnd(i) * 2, 0); } return 1.75; },
};
function build(kinds) { return kinds.map((k) => { const n = new T.Group(); scene.add(n); n.userData.h = food[k](n); return n; }); }
const LAYERS = ["base", "carne", "queso", "jitomate", "lechuga", "pan"], parts = build(LAYERS);
const closed = []; { let y = 0; parts.forEach((n, i) => { closed.push(y); y += n.userData.h - (i === 4 ? 0.12 : 0); }); }

const worldA = world({ ground: "#57b58c", far: "#3f9d80", far2: "#348a78", tree: "#2f8a63", tree2: "#8fd694", cloud: "#d7f1ea" });
const beam = new T.Mesh(new T.CylinderGeometry(0.5, 1, 1, 48, 1, true), new T.MeshBasicMaterial({ color: 0xc9fff2, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false })); scene.add(beam);


// ================= tiempos: todo cae en golpes de medio segundo =================
const SC = SpringCurves, D = 17, LAND = 2, LIFT = [4, 5, 6, 7, 8], ORDER = [5, 4, 3, 2, 1], LET = 10.35, FALL = { 1: 10.75, 2: 11, 3: 11.25, 4: 11.5, 5: 12 }, SLAM = 12, CTA = 12.75;
const NAMES = { 5: ["Pan", "de hoy"], 4: ["Lechuga", "fresca"], 3: ["Jitomate", "en rodajas"], 2: ["Queso", "derretido"], 1: ["Carne", "a la parrilla"] };
const SIDE = { 5: 1, 4: -1, 3: 1, 2: -1, 1: 1 }, OUT = 2.3, GAP = 2.15, FIRST = 1.3;
const cl = (x, a = 0, b = 1) => max(a, min(b, x)), lerp = (a, b, k) => a + (b - a) * k, at = (t, a, d) => cl((t - a) / d), sm = (k) => k * k * (3 - 2 * k), inn = (k) => k * k * k;
const ring = (d, a, damp = 7, f = 17) => (d < 0 ? 0 : a * Math.exp(-d * damp) * cos(d * f)), rise = (t, a) => SC.dropSettle(t - a, { amount: 0.3 });
const kf = (t, ks) => { let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1], k = sm(at(t, a[0], b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); };
const CAM = [[0, 7, 34, 6.4], [1.5, 7, 33, 6.4], [3.6, 7, 32.4, 6.3], [4.4, 7, 33, 6.6], [6, 7.4, 34.5, 7.1], [8.6, 8, 37.5, 7.9], [10.3, 8, 36.4, 7.9], [11.9, 7.8, 37, 7.7], [12.7, 5.6, 27, 5.3], [D, 5.5, 25.8, 5.2]];

// ================= textos =================
const div = (cls, rows, size) => { const e = document.createElement("div"); e.className = cls; e.style.fontSize = size + "px"; e.innerHTML = rows.join("<br>"); root.appendChild(e); return e; };
const yivi = document.createElement("div"); yivi.className = "y"; root.appendChild(yivi);
const hook = div("x", ["¿Qué trae", "esta", "hamburguesa?"], 126), title = div("x", ["Pídela hoy"], 150), button = div("x b", ["tunegocio.com"], 60), tags = Object.fromEntries(ORDER.map((i) => [i, div("x", NAMES[i], 74)]));
const put = (e, on, x, y, k = 1, r = 0) => { e.style.visibility = on ? "visible" : "hidden"; if (on) e.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${r}deg) scale(${k})`; };

// polvo de los dos golpes grandes
const dust = Array.from({ length: 14 }, () => { const m = mesh(new T.SphereGeometry(0.42, 20, 14), mat("#e4f6ea"), scene); m.castShadow = false; return m; });
const MOOD = [[0, "idle"], [2.5, "surprised"], [3.75, "working"], [SLAM + 0.05, "celebrate"], [SLAM + 1.95, "dance"]];
const V = new T.Vector3(), project = (x, y, z = 0) => { V.set(x, y, z).project(cam); return [(V.x * 0.5 + 0.5) * W, (0.5 - V.y * 0.5) * H]; };

// Dónde va cada capa: Yivi jala la de arriba y las demás la siguen, como un acordeón
function layerAt(i, t) {
  const j = ORDER.indexOf(i); if (j < 0) return { x: 0, y: closed[i], up: 0 };
  const p = rise(t, LIFT[j]), live = t >= LIFT[j]; let y = closed[i] + p * FIRST;
  for (let m = j + 1; m < ORDER.length; m++) y += rise(t, LIFT[m]) * (GAP - (closed[ORDER[m] + 1] - closed[ORDER[m]]));
  y += live ? 0.07 * sin(t * 2.1 + i * 1.3) * cl((t - LIFT[j]) / 0.8) * (1 - at(t, LET, 0.3)) : 0;
  const back = sm(at(t, LET, 0.34)), land = FALL[i], u = at(t, land - 0.34, 0.34);
  return { x: SIDE[i] * OUT * p * (1 - back), y: lerp(y, closed[i], u * u), up: cl(p) * (1 - back), air: live && t < land, tilt: (1 - u) * (live ? 1 : 0), p };
}

function frame(t) {
  const [cy, cz, ly] = kf(t, CAM), thud = ring(t - LAND, 0.3, 6, 26) + ring(t - SLAM, 0.38, 6, 26) + [1, 2, 3, 4].reduce((n, i) => n + ring(t - FALL[i], 0.05, 9, 30), 0);
  cam.position.set(0, cy + thud * 0.5, cz); cam.lookAt(0, ly + thud, 0); cam.updateMatrixWorld(); scene.background.set("#16636a");
  HOP.forEach(([g, y, d], i) => { let h = 0; for (const [s, a] of [[LAND, 0.75], [SLAM, 1]]) { const u = (t - s - d * 0.022) / 0.42; if (u > 0 && u < 1) h += a * 4 * u * (1 - u) * (0.6 + 0.4 * rnd(i)); } g.position.y = y + h; g.rotation.z = 0.02 * sin(t * 1.6 + i) + h * 0.12 * (i % 2 ? 1 : -1); });
  CLOUDS.forEach(([g, x, y], i) => g.position.set(x + (i % 2 ? -1 : 1) * t * 0.06, y + 0.12 * sin(t * 0.8 + i), g.position.z));

  // ---- la hamburguesa: cae entera, se abre, y vuelve a caer capa por capa
  const drop = t < LAND ? 19 * (1 - at(t, LAND - 0.5, 0.5) ** 2) : 0, beat = t > SLAM + 1 ? 0.022 * Math.exp(-((t - SLAM) % 0.5) * 9) : 0;
  const squash = ring(t - LAND, 0.17, 6, 17) + [1, 2, 3, 4].reduce((n, i) => n + ring(t - FALL[i], 0.05, 8, 20), 0) + ring(t - SLAM, 0.2, 5.5, 16) + beat - (t < LAND && t > LAND - 0.4 ? 0.1 * at(t, LAND - 0.4, 0.3) : 0);
  const spin = 2 * PI * sm(at(t, 8.85, 1.4)) + 0.5 * PI * 0 + (t > CTA ? 0.22 * sin((t - CTA) * 0.9) : 0), tremble = t > 3.7 && t < 4 ? 0.03 * sin(t * 90) : 0; let pan = null;
  parts.forEach((g, i) => { const q = layerAt(i, t), s = q.air ? 0 : squash; g.visible = t > LAND - 0.5; const k = lerp(1, 0.84, q.up);
    g.position.set(q.x + tremble, (q.y + (q.air ? 0 : 0)) * (1 - s) + drop, 0); g.scale.set(k * (1 + s * 0.5), k * (1 - s), k * (1 + s * 0.5));
    const lean = q.up * (i === 2 ? 0.12 : 0.2), fall = q.air && t > LET ? 0.1 * sin(i * 2.4) * at(t, LET, 0.3) * (1 - at(t, FALL[i] - 0.12, 0.12)) : 0;
    g.rotation.set(lean, -0.35 + spin * (q.air || t > SLAM ? 1 : i ? 1 : 0) + q.up * 0.3 * sin(t * 0.9 + i), -SIDE[i] * 0.07 * q.up + fall || 0); if (i === 5) pan = g.position; });
  dust.forEach((m, i) => { const s = t >= SLAM ? SLAM : LAND, u = at(t, s, 0.75), a = (i / dust.length) * PI * 2 + 0.2, r = 2.5 + 2.4 * (1 - (1 - u) ** 3); m.visible = t >= s && u < 1; m.position.set(cos(a) * r, 0.25 + 0.5 * u, sin(a) * r); m.scale.setScalar(max(0.001, (1 - u) * (0.7 + 0.8 * rnd(i)) * (s === SLAM ? 1.3 : 1))); });

  // ---- Yivi: se asoma, engancha el pan y jala
  const hold = [pan.x, pan.y + 3.95], bob = 0.08 * sin(t * 2.3); let x, y, r;
  if (t < 3.45) [x, y, r] = kf(t, [[0, 9, 7.4, -18], [2.4, 9, 7.4, -18], [3.05, 1.6, 9.0, 9], [3.45, 1.5, 8.9, 5]]);
  else if (t < SLAM - 0.34) { const k = sm(at(t, 3.45, 0.45)); x = lerp(1.5, hold[0], k); y = lerp(8.9, hold[1], k); r = lerp(5, SIDE[5] * 3 * at(t, 4, 0.5), k); }
  else [x, y, r] = kf(t, [[SLAM - 0.34, 0, closed[5] + 0, 0], [SLAM - 0.33, 0, 14.7, 0], [SLAM, 0, 14.9, 0], [CTA, 1.4, 6.62, 6], [D, 1.3, 6.5, 4]]);
  if (t >= SLAM - 0.34 && t < SLAM - 0.33) y = 14.7;
  const on = at(t, 3.8, 0.2) * (1 - at(t, SLAM - 0.36, 0.1)); beam.visible = on > 0.01; if (beam.visible) { const top = y - 0.35, len = max(0.01, (top - (pan.y + 0.95)) * on); beam.position.set(lerp(x, pan.x, 0.5), top - len / 2, 0); beam.scale.set(1.95, len, 1.6); beam.material.opacity = 0.28 + 0.05 * sin(t * 9); }
  gl.render(scene, cam);
  let n = 0; while (n < MOOD.length - 1 && t >= MOOD[n + 1][0]) n++; const [since, mood] = MOOD[n], was = MOOD[max(0, n - 1)], age = t - since, now = Ship.pose(mood, mood === "dance" ? age * 1.24 : age), seen = t > 2.4;
  yivi.style.visibility = seen ? "visible" : "hidden"; if (seen) { const [px, py] = project(x, y + bob, 0.9), k = 33 / cz * 0.98; yivi.innerHTML = Ship.svg(age < 0.5 && was[1] !== mood ? Ship.blend(Ship.pose(was[1], t - was[0]), now, age) : now); yivi.style.transform = `translate(${px - 260}px, ${py - 260}px) rotate(${r}deg) scale(${k})`; }

  // ---- textos
  const up = SC.dropSettle(t - 0.85, { amount: 0.35 }), gone = inn(at(t, 3.45, 0.28)); put(hook, t < 3.73, 540 - 1150 * gone, lerp(740, 345, up), lerp(1, 0.72, up), -10 * gone);
  ORDER.forEach((i, j) => { const q = layerAt(i, t), a = LIFT[j] + 0.28, z = 1 - inn(at(t, LET - 0.25, 0.22)), [px, py] = project(-SIDE[i] * (cz * 0.1505 / 2 + 0.05), q.y + parts[i].userData.h * 0.42 - (i === 2 ? 0.1 : 0)); put(tags[i], t >= a && z > 0.01, px, py, lerp(0.5, 1, SC.popRing(t - a, { amount: 0.5 })) * z); });
  put(title, t >= CTA, 540, 310, lerp(0.55, 1, SC.popRing(t - CTA, { amount: 0.5 })), 0);
  const bt = CTA + 0.5, tap = 0.09 * Math.exp(-(((t - 15) / 0.09) ** 2)); put(button, t >= bt, 540, 480, lerp(0.55, 1, SC.popRing(t - bt, { amount: 0.5 })) * (1 - tap));
}
let want = 0, shown = -1, ok = false; const go = () => { const n = floor(want * 30 + 0.001); if (ok && n !== shown) { frame(cl(want, 0, D)); shown = n; } };
const ready = document.fonts.load("800 100px Poppins").then(() => { ok = true; go(); }); ((window.__hf ??= {}).buildReady ??= {}).capas = ready;
window.addEventListener("hf-seek", (e) => { want = e.detail.time; go(); e.detail.waitUntil?.(ready); });
const tl = gsap.timeline({ paused: true }), clock = { t: 0 }; tl.to(clock, { t: D, duration: D, ease: "none", onUpdate: () => { want = clock.t; go(); } }, 0); (window.__timelines ??= {}).main = tl;
