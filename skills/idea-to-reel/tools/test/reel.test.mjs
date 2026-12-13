// Tests de reel.mjs:  node --test skills/idea-to-reel/tools/test/
// Lo puro (CDN, tiempos de cortinilla, franja del PNG, rig sólo con estilo casa) corre siempre. Las comprobaciones
// dentro de la página (cortinilla en las 4 esquinas, colocación sin el falso positivo de #__tapa) corren en Chrome
// headless si está instalado; si no, se saltan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { deflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { findRemoteRefs, wipeTimes, hasWipes, projectProblems, preflight, stripeOf, storyBeats, PLACEMENT_CHECK, WIPE_CHECK, hydrateTurnEnv, inlineLocalFiles, HOLD_CHECK, holdsOf, storyProblems, maxBeats, deliveredSummary } from "../reel.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const tmp = () => mkdtempSync(join(tmpdir(), "reel-test-"));

test("preflight de CDN: scripts, hojas, fuentes y medios remotos", () => {
  const html = `<link href="https://fonts.googleapis.com/css2?family=Poppins" rel="stylesheet" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <style>@import url('https://fonts.googleapis.com/x'); @font-face{src:url(https://cdn.x/f.woff2)}</style>
    <img src="//example.com/a.png"><script type="module">import gsap from "https://esm.sh/gsap"</script>`;
  const r = findRemoteRefs(html);
  assert.ok(r.some((x) => x.startsWith("script https://cdn.jsdelivr")));
  assert.ok(r.some((x) => x.startsWith("link https://fonts.googleapis")));
  assert.ok(r.some((x) => x.startsWith("@import")));
  assert.ok(r.some((x) => x.startsWith("url() https://cdn.x")));
  assert.ok(r.some((x) => x.startsWith("img //example.com")));
  assert.ok(r.some((x) => x.startsWith("import https://esm.sh")));
});

test("preflight de CDN: lo local pasa (la plantilla del proyecto)", () => {
  const html = `<script src="assets/gsap.min.js"></script><script src="score.gen.js"></script>
    <style>@font-face{font-family:Inter;src:url(assets/inter.woff2) format("woff2")}</style>
    <a href="https://ghosty.studio">texto</a><svg xmlns="http://www.w3.org/2000/svg"></svg>`;
  assert.deepEqual(findRemoteRefs(html), []);
  const tpl = readFileSync(join(HERE, "../../templates/composition/index.html"), "utf-8");
  assert.deepEqual(findRemoteRefs(tpl), [], "la plantilla no debe bajar nada de internet");
  for (const f of ["gsap.min.js", "poppins-latin-700-normal.woff2", "inter-latin-wght-normal.woff2"]) assert.ok(existsSync(join(HERE, "../../templates/composition/assets", f)), f);
});

test("projectProblems: CDN y assets con subcarpetas", () => {
  const d = tmp();
  writeFileSync(join(d, "index.html"), `<script src="https://cdn.jsdelivr.net/npm/gsap/dist/gsap.min.js"></script>`);
  mkdirSync(join(d, "assets", "fonts"), { recursive: true });
  const p = projectProblems(d);
  assert.ok(p.some((x) => /baja cosas de internet/.test(x)));
  assert.ok(p.some((x) => /assets\/ debe ser plano/.test(x)));
});

test("tiempos de cortinilla: data-wipe-at + --wipes, sin repetir y en orden", () => {
  const htmls = [["index.html", `<div data-role="wipe" data-wipe-at="9.8"></div><div data-role="wipe" data-wipe-at='4.25'></div>`]];
  assert.deepEqual(wipeTimes(htmls, "12,4.25"), [4.25, 9.8, 12]);
  assert.equal(hasWipes(htmls), true);
  assert.equal(hasWipes([["a", "<div></div>"]]), false);
});

test("preflight: el rig de Ghosty sólo se exige con «Estilo: casa»", () => {
  const story = (estilo) => `Estilo: ${estilo}\nAprobado por la persona: 2026-12-12 «sí, va»\n| Beat | Tiempo | Se ve | Frase |\n|---|---|---|---|\n| a | 0–3 s | x | ¿Hola? |\n| b | 3–6 s | y | Dos. |\n| c | 6–9 s | z | Tres. |\n`;
  const d = tmp();
  writeFileSync(join(d, "index.html"), `<div class="scene" data-role="hero"></div>`);
  writeFileSync(join(d, "STORY.md"), story("palabra-a-palabra"));
  assert.deepEqual(preflight(d), []);
  writeFileSync(join(d, "STORY.md"), story("casa"));
  assert.ok(preflight(d).some((x) => /Ghosty sin rig/.test(x)));
});

test("storyBeats: frase literal y tiempo por beat", () => {
  const b = storyBeats(`| Beat | Tiempo aprox. | Lo que se ve | Frase literal |\n|---|---|---|---|\n| hook | 0–3 s | un rayo | ¿Viste un rayo? |\n| x | | | — |`);
  assert.deepEqual(b, [{ id: "hook", start: 0, end: 3, text: "¿Viste un rayo?", voice: "", armed: null, still: null }]);
  const t = storyBeats(`| Beat | Tiempo | Lo que se ve | Armado hasta | Quieta hasta | Frase literal |\n|---|---|---|---|---|---|\n| hook | 0–5 s | rayo | 1.8 s | 4.6 s | ¿Viste un rayo? |\n| dato | 5–10 s | nube | 7.9 s | 9.6 s | La nube se carga. |`);
  assert.deepEqual(t.map((x) => [x.armed, x.still]), [[1.8, 4.6], [7.9, 9.6]]);
  assert.ok(storyProblems(`| Beat | Tiempo | Lo que se ve | Armado hasta | Quieta hasta | Frase literal |\n|---|---|---|---|---|---|\n| dato | 5–10 s | nube | 7.9 s | 9.6 s | La nube se carga. |`).some((p) => /1\.7 s de lectura/.test(p)));
});

test("hydrateTurnEnv: busca .gs-turn.json hacia arriba y no pisa lo que ya está (salvo claves del turno)", () => {
  const d = tmp();
  mkdirSync(join(d, "reels", "x"), { recursive: true });
  writeFileSync(join(d, ".gs-turn.json"), JSON.stringify({ GS_VIDEO_URL: "http://v", FLEET_TOKEN: "nuevo", GS_SUBAGENT_PROGRESS_KEY: "k2" }));
  const env = { FLEET_TOKEN: "viejo", GS_SUBAGENT_PROGRESS_KEY: "k1" };
  assert.ok(hydrateTurnEnv(join(d, "reels", "x"), env).endsWith(".gs-turn.json"));
  assert.deepEqual(env, { FLEET_TOKEN: "viejo", GS_SUBAGENT_PROGRESS_KEY: "k2", GS_VIDEO_URL: "http://v" });
});

// PNG RGB mínimo con la fila de arriba de un color (lo que deja la franja del candado).
function png(w, h, topRgb, rest = [240, 240, 240]) {
  const rows = [];
  for (let y = 0; y < h; y++) {
    const line = Buffer.alloc(1 + w * 3);
    const c = y < Math.ceil(24 * h / 1920) ? topRgb : rest;
    for (let x = 0; x < w; x++) line.set(c, 1 + x * 3);
    rows.push(line);
  }
  const chunk = (t, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    return Buffer.concat([len, Buffer.from(t, "ascii"), data, Buffer.alloc(4)]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(Buffer.concat(rows))), chunk("IEND", Buffer.alloc(0))]);
}
test("stripeOf: franja magenta = colocación, cian = cortinilla, nada = limpio", async () => {
  const d = tmp();
  const cases = { m: [[255, 0, 255], "placement"], c: [[0, 255, 255], "wipe"], n: [[240, 240, 240], null] };
  for (const [k, [rgb, want]] of Object.entries(cases)) {
    writeFileSync(join(d, `${k}.png`), png(108, 192, rgb));
    assert.equal(await stripeOf(join(d, `${k}.png`)), want, k);
  }
});

// ── En el navegador ──────────────────────────────────────────────────────────────────────
const CHROME = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(existsSync);
function shot(html) {
  const d = tmp();
  writeFileSync(join(d, "p.html"), html);
  const out = join(d, "p.png");
  spawnSync(CHROME, ["--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1080,1920", "--virtual-time-budget=1500", `--screenshot=${out}`, `file://${join(d, "p.html")}`], { encoding: "utf-8", timeout: 60_000 });
  assert.ok(existsSync(out), "Chrome no dejó la captura");
  return out;
}
const page = (body, check) => `<!doctype html><html><head><style>*{margin:0}html,body{width:1080px;height:1920px;overflow:hidden;background:#fdf6ee}</style></head><body>${body}${check}</body></html>`;
const slices = (skew) => `<div data-role="wipe" style="position:absolute;inset:0;pointer-events:none">${[0, 1, 2, 3]
  .map((i) => `<div style="position:absolute;top:-200px;height:2400px;left:${i * 270 - 40}px;width:330px;background:#85DDCB;transform:skewX(${skew}deg)"></div>`).join("")}</div>`;

test("cortinilla que cubre las 4 esquinas pasa", { skip: !CHROME && "sin Chrome" }, async () => {
  assert.equal(await stripeOf(shot(page(slices(0), WIPE_CHECK))), null);
});
test("cortinilla sesgada que deja esquinas al aire falla (cian)", { skip: !CHROME && "sin Chrome" }, async () => {
  // Franjas angostas y sesgadas: las esquinas de abajo quedan descubiertas (el caso del 12-dic).
  const body = `<div data-role="wipe" style="position:absolute;inset:0">${[0, 1, 2].map((i) => `<div style="position:absolute;top:0;height:1920px;left:${200 + i * 260}px;width:160px;background:#85DDCB;transform:skewX(-20deg)"></div>`).join("")}</div>`;
  assert.equal(await stripeOf(shot(page(body, WIPE_CHECK))), "wipe");
});
test("cortinilla invisible (opacity 0) no cuenta", { skip: !CHROME && "sin Chrome" }, async () => {
  assert.equal(await stripeOf(shot(page(`<div style="opacity:0">${slices(0)}</div>`, WIPE_CHECK))), "wipe");
});
test("colocación: un proyecto limpio no se marca solo con #__tapa (bug #7)", { skip: !CHROME && "sin Chrome" }, async () => {
  const body = `<div data-role="hero" style="position:absolute;left:200px;top:500px;width:600px;height:500px;background:#8DCF6E"></div>
    <div style="position:absolute;left:200px;top:1100px;width:600px;height:120px;background:#0E1317"></div>`;
  assert.equal(await stripeOf(shot(page(body, PLACEMENT_CHECK))), null);
});
test("colocación: texto en la zona de TikTok falla (magenta); la cortinilla no cuenta", { skip: !CHROME && "sin Chrome" }, async () => {
  const bad = `<div data-role="hero" style="position:absolute;left:200px;top:500px;width:600px;height:500px;background:#8DCF6E"></div><p style="position:absolute;left:100px;top:1500px;font-size:60px">abajo</p>`;
  assert.equal(await stripeOf(shot(page(bad, PLACEMENT_CHECK))), "placement");
  const withWipe = `<div data-role="hero" style="position:absolute;left:200px;top:500px;width:600px;height:500px;background:#8DCF6E"></div>${slices(0)}`;
  assert.equal(await stripeOf(shot(page(withWipe, PLACEMENT_CHECK))), null);
});
test("colocación: el aviso #__tapa no se reporta a sí mismo (bug #7)", { skip: !CHROME && "sin Chrome" }, () => {
  const d = tmp();
  writeFileSync(join(d, "p.html"), page(`<div data-role="hero" style="position:absolute;left:200px;top:500px;width:600px;height:500px;background:#8DCF6E"></div><p style="position:absolute;left:100px;top:1500px;font-size:60px">abajo</p>`, PLACEMENT_CHECK));
  const r = spawnSync(CHROME, ["--headless", "--disable-gpu", "--window-size=1080,1920", "--virtual-time-budget=1500", "--dump-dom", `file://${join(d, "p.html")}`], { encoding: "utf-8", timeout: 60_000 });
  assert.match(r.stdout, /p en zona TikTok/);
  assert.doesNotMatch(r.stdout, /div en zona TikTok/);
});
test("cortinilla en SVG (polígono) que tapa todo pasa", { skip: !CHROME && "sin Chrome" }, async () => {
  const body = `<svg data-role="wipe" width="1080" height="1920" style="position:absolute;left:0;top:0"><polygon points="-300,0 1080,0 1380,1920 0,1920" fill="#0E1317"/></svg>`;
  assert.equal(await stripeOf(shot(page(body, WIPE_CHECK))), null);
});

test("bundle: los <script>/<link> locales fuera de assets/ van en línea (score.gen.js no se pierde)", () => {
  const d = mkdtempSync(join(tmpdir(), "inline-"));
  writeFileSync(join(d, "score.gen.js"), "window.SCORE={a:1};// </script> dentro");
  writeFileSync(join(d, "estilo.css"), "body{color:red}");
  const html = '<head><script src="assets/gsap.min.js"></script><script src="score.gen.js"></script>'
    + '<script src="https://cdn.x/y.js"></script><script src="no-existe.js"></script>'
    + '<link rel="stylesheet" href="estilo.css"><link rel="stylesheet" href="assets/a.css"></head>';
  const out = inlineLocalFiles(html, d);
  assert.match(out, /<script src="assets\/gsap.min.js"><\/script>/);
  assert.match(out, /<script>\/\* score.gen.js \*\/\nwindow.SCORE=\{a:1\};\/\/ <\\\/script> dentro\n<\/script>/);
  assert.doesNotMatch(out, /src="score.gen.js"/);
  assert.match(out, /src="https:\/\/cdn.x\/y.js"/);
  assert.match(out, /src="no-existe.js"/);
  assert.match(out, /<style>\/\* estilo.css \*\/\nbody\{color:red\}\n<\/style>/);
  assert.match(out, /href="assets\/a.css"/);
});

// ── Tiempo de lectura: cada escena quieta ≥ 2.5 s antes de su cortinilla (HOLD_CHECK + holdsOf) ──
const GSAP = join(HERE, "../../templates/composition/assets/gsap.min.js");
const timeline = (body, script, dur = 9) => `<!doctype html><html><head><script src="file://${GSAP}"></script>
  <style>*{margin:0}html,body{width:1080px;height:1920px;overflow:hidden;background:#fdf6ee}</style></head>
  <body><div id="root" data-composition-id="main" data-start="0" data-duration="${dur}">${body}</div>
  <script>window.__timelines={};const tl=gsap.timeline({paused:true});${script};window.__timelines.main=tl;</script>${HOLD_CHECK}</body></html>`;
const STAGE = `<div data-role="bg" id="bg"></div><div id="a" data-role="hero"></div><div id="b"></div><div id="kara"><i id="w0_0">hola</i></div>
  <div id="gh-layer"><svg id="gh-stage"><g id="gBody"></g></svg></div><div id="wipe" data-role="wipe"><i></i><i></i></div>`;

test("tiempo quieto: escena que se arma tarde falla y la que respira pasa", { skip: !CHROME && "sin Chrome" }, async () => {
  // Escena 1 termina de armarse en 1.1 s y su cortinilla entra en 2.0 → 0.9 s quieta (falla).
  // Escena 2 se arma hasta 3.1 s y su cortinilla entra en 6.0 → 2.9 s (pasa). Final: 9 − 6.8 = 2.2 s (falla).
  const script = `tl.fromTo("#a",{opacity:0},{opacity:1,duration:0.3},0.8);
    tl.fromTo("#wipe i",{y:2000},{y:0,duration:0.3,stagger:0.05},2.0);tl.to("#wipe i",{y:-2000,duration:0.3},2.4);
    tl.fromTo("#b",{scale:0},{scale:1,duration:0.4},2.7);
    tl.fromTo("#wipe i",{y:2000},{y:0,duration:0.3},6.0);tl.to("#wipe i",{y:-2000,duration:0.3},6.4);
    tl.fromTo("#a",{x:-50},{x:0,duration:0.3},6.5);`;
  const r = await holdsOf(shot(timeline(STAGE, script)));
  assert.deepEqual(r.holds.map((h) => [h.scene, h.hold, h.final]), [[1, 0.9, false], [2, 2.9, false], [3, 2.2, true]]);
});

test("tiempo quieto: fondo, Ghosty, karaoke y bucles no cuentan como «armado»", { skip: !CHROME && "sin Chrome" }, async () => {
  const script = `tl.fromTo("#a",{opacity:0},{opacity:1,duration:0.3},0.2);
    tl.to("#bg",{x:300,duration:9},0);                       // deriva del fondo todo el video
    tl.to("#gBody",{y:-20,duration:0.4,yoyo:true,repeat:1},3.5); // Ghosty actúa justo antes de la cortinilla
    tl.set("#w0_0",{color:"#f00"},3.8);                       // karaoke palabra por palabra
    tl.to("#b",{rotation:10,duration:0.5,yoyo:true,repeat:5},0.5); // bucle de vida sobre un objeto
    tl.fromTo("#wipe i",{y:2000},{y:0,duration:0.3},4.0);tl.to("#wipe i",{y:-2000,duration:0.3},4.4);
    tl.fromTo("#b",{opacity:0},{opacity:1,duration:0.3},4.5);`;
  const r = await holdsOf(shot(timeline(STAGE, script, 8)));
  assert.equal(r.holds[0].hold, 3.5);
  assert.ok(r.holds[1].final && r.holds[1].hold >= 3);
});

test("tiempo quieto: sin línea de tiempo o sin cortinilla en ella es error, no ✓", { skip: !CHROME && "sin Chrome" }, async () => {
  const none = `<!doctype html><html><body style="margin:0;width:1080px;height:1920px">${STAGE}${HOLD_CHECK}</body></html>`;
  assert.match((await holdsOf(shot(none))).error, /línea de tiempo/);
  const noWipe = timeline(STAGE, `tl.fromTo("#a",{opacity:0},{opacity:1,duration:0.3},0.2)`);
  assert.match((await holdsOf(shot(noWipe))).error, /ninguna cortinilla/);
});

test("guion: beats por duración, voz de la casa y URLs en la voz", () => {
  assert.deepEqual([30, 45, 60].map(maxBeats), [6, 8, 10]);
  const row = (i, a, b, voz, f) => `| b${i} | ${a}–${b} s | objeto | ${voz} | ${f} |`;
  const head = "| Beat | Tiempo | Lo que se ve | Voz | Frase literal |\n|---|---|---|---|---|\n";
  const nine = head + Array.from({ length: 9 }, (_, i) => row(i, i * 3.4, (i + 1) * 3.4, "em_santa", "Una frase concreta.")).join("\n");
  assert.ok(storyProblems(nine).some((p) => /9 beats en 31 s; el máximo es 6/.test(p)));
  const dora = head + row(1, 0, 5, "ef_dora", "¿Vendes por WhatsApp?");
  assert.ok(storyProblems(dora).some((p) => /ef_dora: la voz es em_santa/.test(p)));
  assert.deepEqual(storyProblems("Voz pedida por la persona: «quiero voz de mujer»\n" + dora), []);
  const url = head + row(1, 0, 5, "", "Entra a formmy.app/tienda-en-linea hoy.");
  assert.ok(storyProblems(url).some((p) => /trae una URL/.test(p)));
  assert.deepEqual(storyProblems(head + row(1, 0, 5, "", "Entra a formmy punto app hoy. Son las 7 p.m. y cuesta 1.5 pesos.")), []);
});

test("verify: resume la verificación del MP4 entregado", () => {
  const job = { state: "done", url: "https://x/final.mp4", detail: { verify: { problems: [], lufs: -15.7, startTimes: [{ type: "video", start: 0 }, { type: "audio", start: 0 }], blackSegments: [], durationSeconds: 30.6 } } };
  assert.deepEqual(deliveredSummary(job), { state: "done", url: "https://x/final.mp4", durationSeconds: 30.6, lufs: -15.7, startTime: 0, frame0Ok: true, blackSegments: [], problems: [] });
  assert.equal(deliveredSummary({ state: "done", detail: {} }).problems.length, 1);
  assert.equal(deliveredSummary({ state: "running" }).problems.length, 0);
});

test("plantilla: la cortinilla tapa las 4 esquinas, sella con el logo (no Ghosty) y deja medir el tiempo quieto", { skip: !CHROME && "sin Chrome" }, async () => {
  const TPL = join(HERE, "../../templates/composition");
  const tpl = readFileSync(join(TPL, "index.html"), "utf-8");
  assert.match(tpl, /<img id="wipeGlyph" src="assets\/avatar\.png"/, "el glifo es el logo de la marca");
  assert.doesNotMatch(tpl.match(/<div id="wipe"[\s\S]*?<\/div>/)[0], /ghosty|gBody|rig/i, "Ghosty no sella el corte");
  const score = { scenes: [{ id: "hook", t0: 0, t1: 6 }, { id: "explica", t0: 6, t1: 12 }, { id: "cierre", t0: 12, t1: 18 }], T: {}, caps: [], endCard: null };
  assert.deepEqual(wipeTimes([["index.html", tpl]], "", score), [6.05, 12.05]);
  const html = tpl.replaceAll('src="assets/', `src="file://${TPL}/assets/`).replace('<script src="score.gen.js"></script>', `<script>window.SCORE=${JSON.stringify(score)}</script>`)
    .replace("</body>", `<script>window.__timelines.main.seek(6.05)</script>${WIPE_CHECK}${HOLD_CHECK}</body>`);
  const png = shot(html);
  assert.equal(await stripeOf(png), null, "la cortinilla de la plantilla tapa las 4 esquinas");
  const r = await holdsOf(png);
  assert.equal(r.holds[0].hold, 5.6, "escena 1 vacía: quieta desde 0 hasta que entra la cortinilla (6 − 0.4)");
  assert.ok(r.holds.length >= 2 && r.holds.every((h) => h.hold >= 2.5), JSON.stringify(r.holds));
});
