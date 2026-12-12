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
import { findRemoteRefs, wipeTimes, hasWipes, projectProblems, preflight, stripeOf, storyBeats, PLACEMENT_CHECK, WIPE_CHECK, hydrateTurnEnv, inlineLocalFiles } from "../reel.mjs";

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
  assert.deepEqual(b, [{ id: "hook", start: 0, end: 3, text: "¿Viste un rayo?", voice: "" }]);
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
