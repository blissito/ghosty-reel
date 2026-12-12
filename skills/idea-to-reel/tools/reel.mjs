#!/usr/bin/env node
// reel — idea-to-reel dentro de una caja de Ghosty. La caja del agente sólo ESCRIBE el proyecto; ver cuadros,
// renderizar, mezclar y Blender corren en la caja de video (GS_VIDEO_URL) o en la granja de GPUs.
//
// Autosuficiente: trae su propio cliente HTTP a la caja de video, así que funciona aunque el SDK horneado de la
// caja sea viejo (12-dic-2026: la caja de Ghosty Power era del 5-dic y no tenía bundleProject/frames). Del SDK
// sólo usa lo que existe desde hace meses: `storage.mjs` (publish) y la hidratación de `turn-env.mjs`.
//
//   node $SK/tools/reel.mjs doctor                    → revisa la caja, las variables y el proyecto (corre solo antes de todo)
//   node $SK/tools/reel.mjs voz                       → voice/voz.wav: cada frase literal de STORY.md en el segundo de su beat
//   node $SK/tools/reel.mjs frames 0,1.5,4,8 [--wipes 4.2,9.8]
//                                                     → PNGs en frames/ + cuadro a la mitad de cada cortinilla en
//                                                       frames/cortinillas/ (síncrono; míralos con Read)
//   node $SK/tools/reel.mjs arranque [seg=3] [--voice …] [--bed …] [--sfx …]
//                                                     → los primeros N s con voz y música (aprobación 2), ASÍNCRONO
//   node $SK/tools/reel.mjs render "<qué es>" [--bed music/bed.mp3[@seg]] [--voice voice/voz.wav[@seg]] [--sfx pop.wav@seg]… [--keep-audio]
//                                                     → video final + mezcla de la casa (voz −15, cama −26 con sidechain,
//                                                       SFX 0.7), ASÍNCRONO: devuelve jobId; avisa y termina el turno
//   node $SK/tools/reel.mjs granja <carpeta> <scene.py> <desde> <hasta> [fps] [samples] → 3D en la granja de GPUs → MP4
//   node $SK/tools/reel.mjs blender <carpeta> [entry] [maxMin]   → 3D en un pod GPU (respaldo)
//   node $SK/tools/reel.mjs status <jobId>
//   node $SK/tools/reel.mjs unpack <url> <carpeta>    → abre el .tgz de Blender (out/)
// Corre desde la carpeta del proyecto (la que tiene index.html y STORY.md).
//
// Cortinillas (convención de esta herramienta): el elemento que tapa el cuadro lleva data-role="wipe" y
// data-wipe-at="<segundo de la MITAD de la cortinilla>". Si el tiempo sale del score en JS, pásalo con --wipes.
// `frames` saca un cuadro en cada uno y falla si alguna de las 4 esquinas no queda cubierta.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve, basename } from "node:path";
import { fileURLToPath } from "node:url";

const SDK_DIR = process.env.GS_SDK_DIR || "/opt/gs-sdk";
const STOP = "Avisa a la persona con este error tal cual y detente: no armes otro camino (nada de npx hyperframes, ffmpeg, npm i, sandbox.mjs ni otra caja).";

// ── Entorno del turno ──────────────────────────────────────────────────────────────────────
// Igual que /opt/gs-sdk/turn-env.mjs (que se usa si existe): las variables del turno viven en .gs-turn.json,
// que se busca del cwd hacia arriba; si no está, en el hogar. Las claves por turno pisan las del proceso.
const PER_TURN = /^(GHOSTY_TOOLS_TOKEN|CONNECTORS_TOOLS_URL|GS_SUBAGENT_PROGRESS_KEY|GS_TOOLS_TOKEN|GS_AGENT_GROUP_ID|GS_WEB)$/;
export function hydrateTurnEnv(start = process.cwd(), env = process.env) {
  const dirs = [];
  let dir = resolve(start);
  for (let i = 0; i < 8; i++) {
    dirs.push(dir);
    const up = dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  if (env.HOME) dirs.push(env.HOME);
  for (const d of dirs) {
    try {
      const raw = JSON.parse(readFileSync(join(d, ".gs-turn.json"), "utf-8"));
      for (const [k, v] of Object.entries(raw)) if (typeof v === "string" && v && (!env[k] || PER_TURN.test(k))) env[k] = v;
      return join(d, ".gs-turn.json");
    } catch {}
  }
  return "";
}
async function loadTurnEnv() {
  try {
    await import(`${SDK_DIR}/turn-env.mjs`);
  } catch {}
  // Aunque el SDK lo haya hidratado, esto no pisa nada que ya esté (salvo las claves del turno, que son las mismas).
  return hydrateTurnEnv();
}

// ── Revisiones del proyecto que no necesitan red (exportadas para los tests) ──────────────────
/** Archivos HTML del proyecto: [ruta, contenido]. */
export function projectHtml(dir = ".") {
  const files = ["index.html", ...(existsSync(join(dir, "compositions")) ? readdirSync(join(dir, "compositions")).filter((f) => f.endsWith(".html")).sort().map((f) => `compositions/${f}`) : [])];
  return files.filter((f) => existsSync(join(dir, f))).map((f) => [f, readFileSync(join(dir, f), "utf-8")]);
}

/** Scripts, hojas, fuentes o medios que se bajan de internet. La caja de video puede no tener red: todo va en assets/. */
export function findRemoteRefs(html) {
  const found = [];
  const add = (what, url) => found.push(`${what} ${url.slice(0, 90)}`);
  for (const m of html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']?((?:https?:)?\/\/[^"'\s>]+)/gi)) add("script", m[1]);
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const href = m[0].match(/\bhref\s*=\s*["']?((?:https?:)?\/\/[^"'\s>]+)/i);
    if (href && /\brel\s*=\s*["']?(stylesheet|preload|modulepreload|preconnect|import)/i.test(m[0])) add("link", href[1]);
  }
  for (const m of html.matchAll(/@import\s+(?:url\()?\s*["']?((?:https?:)?\/\/[^"')\s;]+)/gi)) add("@import", m[1]);
  for (const m of html.matchAll(/url\(\s*["']?((?:https?:)?\/\/[^"')\s]+)/gi)) add("url()", m[1]);
  for (const m of html.matchAll(/<(img|video|audio|source|image)\b[^>]*\b(?:src|href|xlink:href)\s*=\s*["']?((?:https?:)?\/\/[^"'\s>]+)/gi)) add(m[1], m[2]);
  for (const m of html.matchAll(/\bimport\s*(?:[\w{}\s*,]+from\s*)?["']((?:https?:)?\/\/[^"']+)/g)) add("import", m[1]);
  return [...new Set(found)];
}

/** Segundos de la mitad de cada cortinilla: data-wipe-at="…" en el HTML más los de --wipes. */
export function wipeTimes(htmls, extra = "") {
  const t = [];
  for (const [, h] of htmls) for (const m of h.matchAll(/data-wipe-at\s*=\s*["']?([\d.]+)/g)) t.push(Number(m[1]));
  for (const x of String(extra || "").split(",")) if (x.trim()) t.push(Number(x));
  return [...new Set(t.filter((x) => Number.isFinite(x) && x >= 0))].sort((a, b) => a - b);
}
export const hasWipes = (htmls) => htmls.some(([, h]) => /data-role\s*=\s*["']wipe["']/.test(h));

/** Problemas del proyecto (sin red). `need` dice qué subcomando se va a correr. */
export function projectProblems(dir = ".") {
  const problems = [];
  if (!existsSync(join(dir, "index.html"))) return [`no hay index.html en ${resolve(dir)}: corre reel.mjs desde la carpeta del reel`];
  for (const [f, h] of projectHtml(dir)) {
    const remote = findRemoteRefs(h);
    if (remote.length) problems.push(`${f} baja cosas de internet (${remote.slice(0, 3).join("; ")}): la caja de video no tiene CDN. GSAP y las fuentes ya vienen en assets/ de la plantilla (gsap.min.js, *.woff2); úsalas con src="assets/…" y @font-face, y baja lo demás a assets/`);
  }
  const ad = join(dir, "assets");
  if (existsSync(ad)) for (const f of readdirSync(ad)) if (statSync(join(ad, f)).isDirectory()) problems.push(`assets/ debe ser plano: mueve lo de assets/${f}/ a assets/ y ajusta las rutas del HTML`);
  return problems;
}

// ── Candados de la casa antes de gastar cómputo (frames, arranque y render) ─────────────────
export function preflight(dir = ".") {
  const problems = [];
  const story = existsSync(join(dir, "STORY.md")) ? readFileSync(join(dir, "STORY.md"), "utf-8") : "";
  const house = /^Estilo:\s*casa\b/im.test(story);
  if (!story) problems.push("falta STORY.md (fase 0 · Historia): escríbelo, enséñalo y espera el sí");
  else {
    if (!/^Aprobado por la persona:\s*(?!<)\S.*«.+»/m.test(story))
      problems.push("STORY.md sin aprobar: cuando la persona diga que sí, agrega la línea «Aprobado por la persona: <fecha> «<lo que respondió>»»");
    const rows = story.split("\n").filter((l) => l.startsWith("|") && !/^\|[\s:|-]+\|?\s*$/.test(l));
    if (rows.length < 4) problems.push("STORY.md: falta el guion por beat (tabla: tiempo | lo que se ve | frase literal)");
    if (/tu [^.?!]{1,40} ya hace/i.test(story)) problems.push("STORY.md abre/usa el cliché «Tu X ya hace Y»: abre con una pregunta directa al espectador");
  }
  const all = projectHtml(dir);
  const text = all.map(([, h]) => h).join("\n");
  if (/#0e1420/i.test(text)) problems.push("paleta: #0E1420 no es de la casa; el fondo FixterGeek es #0E1317");
  if (/#85ddcb/i.test(text) && !/#0e1317/i.test(text)) problems.push("paleta FixterGeek sin su fondo #0E1317");
  for (const [f, h] of all) if (/repeat\s*:\s*-1/.test(h)) problems.push(`${f}: repeat: -1 (los bucles son finitos)`);
  for (const [f, h] of all) if (/<audio[^>]+(bed|music|musica|cama)/i.test(h)) problems.push(`${f}: la cama no va como <audio>; va en --bed (mezcla de la casa)`);
  // El rig de Ghosty sólo es obligatorio con «Estilo: casa» (a nadie más se le impone Ghosty).
  if (house) {
    if (!/GhostyRig\.create/.test(text)) problems.push("Estilo casa: Ghosty sin rig; copia templates/ghosty/{ghosty.html,rig.js} (rig.js a assets/) y úsalo como capa");
    else {
      const actions = (text.match(/rig\.(look|blink|nod|lean|think|happy|sad|surprise|celebrate|coin|sparkles|wave|proud|shy|hop|doubleTake|confused|laugh|wink|hearts|check|work|enter|exit|follow|scared|shake|sleep|accessory|land|hopAnticipated)\(/g) || []).length;
      const scenes = Math.max(1, (text.match(/class="[^"]*\bscene\b/g) || []).length, all.length - 2);
      if (actions < scenes * 3) problems.push(`rig: ${actions} acciones para ~${scenes} escenas; van 2–3 por escena más parpadeos/miradas (nunca quieto > 1.2 s)`);
    }
  }
  if (!/data-role=["']hero["']/.test(text)) problems.push("marca al objeto protagonista con data-role=\"hero\" (la comprobación de colocación lo usa)");
  return problems;
}

// ── Cliente de la caja de video ────────────────────────────────────────────────────────────
// Copia de sandbox-host templates/claude-worker/sdk/video.mjs (request, sourceUrl, bundleProject, frames,
// render, blender, status, unpack) al 12-dic-2026. Si cambia el contrato de video-svc, cambia aquí y allá.
const env = (k) => process.env[k] || "";
async function publish(bytes, name) {
  const { publish: p } = await import(`${SDK_DIR}/storage.mjs`);
  return p(bytes, name);
}
async function request(url, init, label, timeoutMs = 60_000) {
  let res;
  try {
    res = await fetch(url, {
      ...init,
      headers: { "content-type": "application/json", authorization: `Bearer ${env("FLEET_TOKEN")}`, ...(init?.headers ?? {}) },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw new Error(`caja de video (${label}): no respondió (${e.name === "TimeoutError" ? `${timeoutMs / 1000} s sin respuesta` : e.message}). Reintenta UNA vez; si vuelve a fallar: ${STOP}`);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`caja de video (${label}) → ${res.status} ${String(body?.error ?? "").slice(0, 400)}`);
  return body;
}
async function sourceUrl(raw) {
  const v = String(raw || "").trim();
  if (!v || /^https?:\/\//i.test(v)) return v;
  const path = v.replace(/^file:\/\//, "");
  if (!existsSync(path)) throw new Error(`no existe ${path} (ni es una liga https)`);
  return publish(readFileSync(path), `mix-${basename(path)}`);
}

// La caja de video sólo recibe index.html, compositions/*.html y assets/ (plano): un <script src> o
// <link rel=stylesheet> a un archivo local FUERA de assets/ (p. ej. score.gen.js en la raíz) se perdía y
// la escena salía estática sin error (arranque de ghosty-lunes, 12-dic-2026). Se meten en línea.
export function inlineLocalFiles(html, dir, read = (p) => readFileSync(p, "utf-8"), exists = existsSync) {
  const local = (u) => u && !/^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(u) && !/^(?:\.\/)?assets\//.test(u) && !u.split(/[?#]/)[0].split("/").includes("..");
  const path = (u) => join(dir, u.split(/[?#]/)[0].replace(/^\.\//, ""));
  return String(html)
    .replace(/<script\b([^>]*?)\bsrc\s*=\s*["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (whole, a, u, b) => {
      if (!local(u) || !exists(path(u))) return whole;
      return `<script${(a + b).trimEnd()}>/* ${u} */\n${read(path(u)).replace(/<\/script/gi, "<\\/script")}\n</script>`;
    })
    .replace(/<link\b[^>]*>/gi, (tag) => {
      const u = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
      if (!/\brel\s*=\s*["']?stylesheet/i.test(tag) || !local(u) || !exists(path(u))) return tag;
      return `<style>/* ${u} */\n${read(path(u)).replace(/<\/style/gi, "<\\/style")}\n</style>`;
    });
}

const ASSET_CACHE = ".gs-video-assets.json";
const ASSET_TTL_MS = 6 * 24 * 3600_000; // las ligas firmadas duran 7 días
export async function bundleProject(dir = ".") {
  const { createHash } = await import("node:crypto");
  const index = join(dir, "index.html");
  if (!existsSync(index)) throw new Error(`no hay index.html en ${dir}`);
  const indexHtml = inlineLocalFiles(readFileSync(index, "utf-8"), dir);
  const scenes = [];
  const compDir = join(dir, "compositions");
  if (existsSync(compDir)) {
    for (const f of readdirSync(compDir).sort()) {
      if (!f.endsWith(".html")) continue;
      const id = f.replace(/\.html$/i, "");
      if (!/^[\w-]+$/.test(id)) throw new Error(`escena con nombre inválido compositions/${f} (sólo letras, números, _ y -)`);
      scenes.push({ id, html: inlineLocalFiles(readFileSync(join(compDir, f), "utf-8"), dir) });
    }
  }
  const assets = [];
  const assetDir = join(dir, "assets");
  if (existsSync(assetDir)) {
    const cachePath = join(dir, ASSET_CACHE);
    let cache = {};
    try { cache = JSON.parse(readFileSync(cachePath, "utf-8")); } catch {}
    let dirty = false;
    for (const f of readdirSync(assetDir).sort()) {
      const p = join(assetDir, f);
      if (statSync(p).isDirectory()) throw new Error(`assets/ debe ser plano; mueve lo de assets/${f}/ a assets/ y ajusta las rutas del HTML`);
      if (f.startsWith(".")) continue;
      const bytes = readFileSync(p);
      const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
      const hit = cache[f];
      let url = hit && hit.hash === hash && Date.now() - hit.at < ASSET_TTL_MS ? hit.url : "";
      if (!url) {
        url = await publish(bytes, f);
        cache[f] = { hash, url, at: Date.now() };
        dirty = true;
      }
      assets.push({ name: f, url });
    }
    if (dirty) writeFileSync(cachePath, JSON.stringify(cache, null, 1));
  }
  return { indexHtml, scenes, assets };
}
async function framesRequest(bundle, times, save) {
  const out = await request(env("GS_VIDEO_URL"), { method: "POST", body: JSON.stringify({ type: "frames", ...bundle, times }) }, "frames", 170_000);
  mkdirSync(save, { recursive: true });
  for (const f of out.frames || []) {
    const r = await fetch(f.url, { signal: AbortSignal.timeout(30_000) }).catch(() => null);
    if (!r?.ok) continue;
    f.path = join(save, `f-${String(f.t).replace(".", "_")}.png`);
    writeFileSync(f.path, Buffer.from(await r.arrayBuffer()));
  }
  return out;
}
async function tarball(dir) {
  const { spawnSync } = await import("node:child_process");
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const tmp = mkdtempSync(join(process.env.TMPDIR && existsSync(process.env.TMPDIR) ? process.env.TMPDIR : tmpdir(), "reel-"));
  try {
    const tgz = join(tmp, "escena.tgz");
    const r = spawnSync("tar", ["czf", tgz, "--exclude=./out", "--exclude=./.git", "-C", resolve(dir), "."], { encoding: "utf-8" });
    if (r.status !== 0) throw new Error(`no pude empaquetar ${dir}: ${r.stderr}`);
    return await publish(readFileSync(tgz), `${basename(resolve(dir)) || "escena3d"}.tgz`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// ── Comprobaciones dentro de la vista previa ──────────────────────────────────────────────
// Se inyectan sólo en /frames. Si algo falla, el cuadro sale con una franja de color arriba (y 0–24) y el
// texto del problema; reel.mjs lee los PNG y falla. Colocación = franja magenta; cortinilla = franja cian.
// Colocación: nada se cruza con data-role="hero"; Ghosty completo; nada en las zonas que tapa TikTok
// (y 0–240, y 1400–1920, x 930–1080 entre y 880–1400). Fondo y decoración: data-role="bg"; cortinillas: "wipe".
const STRIPE = { placement: "#FF00FF", wipe: "#00FFFF" };
const PAGE_COMMON = `var W=1080,H=1920;
function vis(e){var c=getComputedStyle(e);if(c.visibility==='hidden'||c.display==='none')return false;var o=1,n=e;while(n&&n.nodeType===1){o*=+getComputedStyle(n).opacity;n=n.parentElement}return o>0.05}
function tapa(probs,color){var b=document.getElementById('__tapa');if(!b){b=document.createElement('div');b.id='__tapa';b.style.cssText='position:fixed;left:0;right:0;top:0;z-index:99999;pointer-events:none';document.body.appendChild(b)}
probs=probs.filter(function(x,i){return probs.indexOf(x)===i}).slice(0,6);
b.innerHTML=probs.length?'<div style="height:24px;background:'+color+'"></div><div style="background:#e11d48;color:#fff;font:700 34px sans-serif;padding:10px 16px;margin-top:300px">'+probs.join('<br>')+'</div>':''}`;
export const PLACEMENT_CHECK = `<script>(function(){${PAGE_COMMON}
function skip(e){return !!(e.closest('[data-role="bg"]')||e.closest('[data-role="wipe"]')||e.closest('#__tapa'))}
function ar(r){return Math.max(0,r.width)*Math.max(0,r.height)}
function inter(a,b){return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))}
function name(e){return (e.id?'#'+e.id:e.tagName.toLowerCase()+(e.className&&e.className.baseVal===undefined?'.'+String(e.className).split(' ')[0]:''))}
function chk(){var probs=[];var heroes=[].slice.call(document.querySelectorAll('[data-role="hero"]')).filter(vis);
var g=document.querySelector('#gBody'),gr=g&&vis(g)?g.getBoundingClientRect():null;
if(gr&&ar(gr)>0){if(gr.left<0||gr.top<0||gr.right>W||gr.bottom>H)probs.push('Ghosty cortado por el borde');
 if(gr.top<240||gr.bottom>1400||(gr.right>930&&gr.bottom>880&&gr.top<1400))probs.push('Ghosty en zona que tapa TikTok')}
var leaves=[].slice.call(document.querySelectorAll('body *')).filter(function(e){if(e.children.length&&e.tagName!=='svg'&&e.tagName!=='IMG')return false;if(e.closest('svg')&&e.tagName!=='svg')return false;if(e.closest('#gh-stage'))return false;if(skip(e)||!vis(e))return false;var r=e.getBoundingClientRect();return ar(r)>200&&ar(r)<0.5*W*H});
leaves.forEach(function(e){var r=e.getBoundingClientRect();
 heroes.forEach(function(h){if(h===e||h.contains(e)||e.contains(h))return;var hr=h.getBoundingClientRect();if(inter(r,hr)>0.08*Math.min(ar(r),ar(hr)))probs.push(name(e)+' encima de hero '+name(h))});
 if(r.top<240||r.bottom>1400||(r.right>930&&r.bottom>880&&r.top<1400))probs.push(name(e)+' en zona TikTok')});
if(gr)heroes.forEach(function(h){var hr=h.getBoundingClientRect();if(inter(gr,hr)>0.08*Math.min(ar(gr),ar(hr)))probs.push('Ghosty tapa hero '+name(h))});
tapa(probs,'${STRIPE.placement}')}
chk();setInterval(chk,40)})();</script>`;
// Cortinilla: en su punto medio, cada esquina del cuadro tiene encima un elemento visible de data-role="wipe".
// Se usa la prueba de impacto del navegador (respeta transform, clip-path y formas SVG); pointer-events se
// prende en línea porque una cortinilla suele llevar pointer-events:none y entonces no «se toca».
export const WIPE_CHECK = `<script>(function(){${PAGE_COMMON}
// Sólo cuenta lo que pinta: un contenedor transparente a pantalla completa no tapa nada.
function paints(e){var t=e.tagName.toLowerCase(),c=getComputedStyle(e);
if(/^(img|canvas|video|image|use)$/.test(t))return true;
if(/^(path|rect|polygon|polyline|circle|ellipse|text)$/.test(t))return (c.fill&&c.fill!=='none'&&!/rgba\([^)]*,\s*0\)/.test(c.fill))||(c.stroke&&c.stroke!=='none');
if(c.backgroundImage&&c.backgroundImage!=='none')return true;
var m=c.backgroundColor.match(/rgba?\(([^)]+)\)/);if(!m)return false;var p=m[1].split(',');return p.length<4||+p[3]>0.05}
function chk(){var VW=Math.min(W,innerWidth||W),VH=Math.min(H,innerHeight||H);
var C=[[8,8,'arriba izquierda'],[VW-8,8,'arriba derecha'],[8,VH-8,'abajo izquierda'],[VW-8,VH-8,'abajo derecha']];
var ws=[].slice.call(document.querySelectorAll('[data-role="wipe"], [data-role="wipe"] *'));
ws.forEach(function(e){e.style.pointerEvents='auto'});
var probs=[];if(!ws.length)probs.push('no hay cortinilla (data-role="wipe") en este cuadro');
else C.forEach(function(c){var hit=document.elementsFromPoint(c[0],c[1]).some(function(e){var w=e.closest&&e.closest('[data-role="wipe"]');return w&&paints(e)&&vis(e)&&vis(w)});
 if(!hit)probs.push('la cortinilla no tapa la esquina '+c[2])});
tapa(probs,'${STRIPE.wipe}')}
chk();setInterval(chk,40)})();</script>`;
function inject(html, check) {
  return html.includes("</body>") ? html.replace("</body>", check + "</body>") : html + check;
}

/** PNG → color de la franja de arriba ("placement" | "wipe" | null). Decodificador mínimo: 8 bits, RGB/RGBA, filtros 0–4. */
export async function stripeOf(path) {
  const { inflateSync } = await import("node:zlib");
  const b = readFileSync(path);
  let o = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (o < b.length) {
    const n = b.readUInt32BE(o), t = b.toString("ascii", o + 4, o + 8);
    if (t === "IHDR") { w = b.readUInt32BE(o + 8); h = b.readUInt32BE(o + 12); ct = b[o + 17]; }
    if (t === "IDAT") idat.push(b.subarray(o + 8, o + 8 + n));
    o += 12 + n;
  }
  const bpp = ct === 6 ? 4 : 3, stride = w * bpp, raw = inflateSync(Buffer.concat(idat));
  let prev = Buffer.alloc(stride);
  const rows = Math.min(h, Math.ceil(20 * h / 1920) + 1);
  for (let y = 0; y < rows; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      line[i] = (line[i] + (f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? up : c) : 0)) & 255;
    }
    prev = line;
    if (y >= Math.floor(5 * h / 1920)) {
      const x = Math.floor(w / 2) * bpp, [r, g, bl] = [line[x], line[x + 1], line[x + 2]];
      if (r > 240 && g < 20 && bl > 240) return "placement";
      if (r < 20 && g > 240 && bl > 240) return "wipe";
    }
  }
  return null;
}

// Huella del proyecto: render/arranque exigen que la última vista previa de ESTE proyecto haya pasado.
async function projectHash() {
  const { createHash } = await import("node:crypto");
  const h = createHash("sha256");
  for (const [, html] of projectHtml(".")) h.update(html);
  return h.digest("hex").slice(0, 16);
}

// ── doctor ────────────────────────────────────────────────────────────────────────────────
// Corre solo al inicio de cada subcomando (una vez por proceso). `need` = variables que ese subcomando usa.
const NEEDS = {
  doctor: ["GS_VIDEO_URL", "FLEET_TOKEN", "GS_TTS_URL"],
  voz: ["GS_TTS_URL"],
  frames: ["GS_VIDEO_URL", "FLEET_TOKEN"],
  arranque: ["GS_VIDEO_URL", "FLEET_TOKEN"],
  render: ["GS_VIDEO_URL", "FLEET_TOKEN"],
  granja: ["GS_VIDEO_URL", "FLEET_TOKEN"],
  blender: ["GS_VIDEO_URL", "FLEET_TOKEN"],
  status: ["GS_VIDEO_URL", "FLEET_TOKEN"],
  unpack: [],
};
const USES_STORAGE = new Set(["doctor", "frames", "arranque", "render", "granja", "blender"]);
const CHECKS_PROJECT = new Set(["doctor", "frames", "arranque", "render"]);
async function doctor(cmd) {
  const errs = [], ok = [];
  if (!existsSync(SDK_DIR)) {
    errs.push(`no hay ${SDK_DIR}: esto es para una caja de Ghosty. En tu Mac usa el carril «En tu Mac» de SKILL.md (npx hyperframes + mix.sh).`);
    return { errs, ok };
  }
  const turnFile = await loadTurnEnv();
  for (const k of NEEDS[cmd] || []) {
    if (env(k)) ok.push(k);
    else errs.push(`falta ${k} en el entorno${turnFile ? ` (se cargó ${turnFile} y no venía)` : " y no encontré .gs-turn.json (corre reel.mjs desde tu workspace o una subcarpeta suya, no desde /tmp)"}`);
  }
  if (USES_STORAGE.has(cmd)) {
    try {
      const s = await import(`${SDK_DIR}/storage.mjs`);
      if (typeof s.publish !== "function") throw new Error("sin publish()");
      ok.push("storage.publish");
    } catch (e) {
      errs.push(`${SDK_DIR}/storage.mjs no sirve (${e.message}): la caja necesita reciclarse`);
    }
  }
  if (CHECKS_PROJECT.has(cmd) && (cmd !== "doctor" || existsSync("index.html"))) errs.push(...projectProblems("."));
  return { errs, ok };
}

// ── Narración desde STORY.md: una sola pista (voice/voz.wav) con cada frase en el segundo de su beat ──
// Sin ffmpeg: los WAV PCM16 de kokoro-svc se pegan en node con silencio entre frases.
export function storyBeats(story) {
  const rows = story.split("\n").filter((l) => l.startsWith("|"));
  let header = null;
  const beats = [];
  for (const row of rows) {
    const cells = row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    if (/^[\s:|-]+$/.test(cells.join(""))) continue;
    if (/frase/i.test(cells.at(-1))) { header = cells.map((c) => c.toLowerCase()); continue; }
    if (!header) continue;
    const iT = header.findIndex((h) => /tiempo/.test(h)), iV = header.findIndex((h) => /^voz/.test(h));
    const phrase = cells.at(-1).replace(/[«»"*_`]/g, "").trim();
    const m = (cells[iT] || "").match(/([\d.]+)\s*[–-]\s*([\d.]+)/);
    if (!phrase || phrase === "—" || !m) continue;
    beats.push({ id: cells[0], start: Number(m[1]), end: Number(m[2]), text: phrase, voice: iV >= 0 ? cells[iV] : "" });
  }
  return beats;
}
function wavPcm(buf) {
  let o = 12, fmt = null, data = null;
  while (o + 8 <= buf.length) {
    const id = buf.toString("ascii", o, o + 4), n = buf.readUInt32LE(o + 4);
    if (id === "fmt ") fmt = { ch: buf.readUInt16LE(o + 10), sr: buf.readUInt32LE(o + 12), bits: buf.readUInt16LE(o + 22) };
    if (id === "data") data = buf.subarray(o + 8, o + 8 + n);
    o += 8 + n + (n % 2);
  }
  if (!fmt || !data || fmt.bits !== 16) throw new Error("voz: WAV inesperado de kokoro-svc");
  return { ...fmt, data };
}
async function narrate() {
  const story = readFileSync("STORY.md", "utf-8");
  const beats = storyBeats(story);
  if (!beats.length) throw new Error("voz: no encontré beats con tiempo y frase literal en STORY.md");
  const TTS = env("GS_TTS_URL").replace(/\/$/, "");
  mkdirSync("voice", { recursive: true });
  let sr = 24000, ch = 1;
  const parts = [], timing = [];
  for (const b of beats) {
    const [vname, lang] = (b.voice || "em_santa").split(/\s*[·/ ]\s*/).concat("es-419");
    // Velocidad de la casa 1.0 (≈3.2 palabras/s). Sólo si la persona pide más ritmo: VOICE_SPEED=1.15 (tope 1.3).
    const speed = process.env.VOICE_SPEED || "1.0";
    const res = await fetch(`${TTS}/speak?voice=${encodeURIComponent(vname)}&format=wav&lang=${encodeURIComponent(lang)}&speed=${encodeURIComponent(speed)}`, {
      method: "POST", headers: { "content-type": "text/plain; charset=utf-8" }, body: Buffer.from(b.text, "utf8"), signal: AbortSignal.timeout(120_000),
    });
    if (!res.ok) throw new Error(`voz ${b.id}: kokoro-svc ${res.status} ${(await res.text()).slice(0, 200)}`);
    const w = wavPcm(Buffer.from(await res.arrayBuffer()));
    sr = w.sr; ch = w.ch;
    const dur = w.data.length / (2 * ch * sr);
    timing.push({ id: b.id, text: b.text, voice: vname, lang, start: b.start, end: +(b.start + dur).toFixed(2), slot: b.end });
    if (b.start + dur > b.end + 0.3) console.log(`⚠ ${b.id}: la frase dura ${dur.toFixed(1)} s y su beat ${(b.end - b.start).toFixed(1)} s (recorta texto o alarga el beat)`);
    parts.push({ at: b.start, data: w.data });
  }
  const total = Math.max(...parts.map((p) => p.at + p.data.length / (2 * ch * sr))) + 0.5;
  const pcm = Buffer.alloc(Math.ceil(total * sr) * 2 * ch);
  for (const p of parts) p.data.copy(pcm, Math.round(p.at * sr) * 2 * ch);
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(ch, 22); h.writeUInt32LE(sr, 24);
  h.writeUInt32LE(sr * 2 * ch, 28); h.writeUInt16LE(2 * ch, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  writeFileSync("voice/voz.wav", Buffer.concat([h, pcm]));
  writeFileSync("voice/voz.json", JSON.stringify(timing, null, 1));
  for (const t of timing) console.log(`${t.id}\t${t.start}–${t.end} s\t${t.voice}\t${t.text}`);
  console.log(`→ voice/voz.wav (${total.toFixed(1)} s) y voice/voz.json. Entran solas a arranque y render (o --voice voice/voz.wav@0).`);
  console.log("→ Aviso a la persona (un renglón): «Voz lista; sigo con las escenas.»");
}

// ── Subcomandos ───────────────────────────────────────────────────────────────────────────
async function main(cmd, args) {
  const flag = (k) => {
    const i = args.indexOf(k);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const all = (k) => args.flatMap((a, i) => (a === k && args[i + 1] ? [args[i + 1]] : []));
  const out = (x) => console.log(JSON.stringify(x, null, 1));
  const positional = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--") && args[i - 1] !== "--keep-audio"));

  if (!NEEDS[cmd]) {
    console.error("uso: reel.mjs doctor|voz|frames|arranque|render|granja|blender|status|unpack …  (lee el encabezado de tools/reel.mjs)");
    process.exit(2);
  }
  const d = await doctor(cmd);
  if (d.errs.length && !existsSync(SDK_DIR)) {
    console.error(`✗ ${d.errs[0]}`);
    process.exit(2);
  }
  if (d.errs.length) {
    console.error(`✗ reel.mjs ${cmd}: no puedo seguir.\n` + d.errs.map((x) => "  · " + x).join("\n") + `\n→ Si es del proyecto (CDN, assets, index.html), corrígelo tú. Si es de la caja (variables, ${SDK_DIR}): ${STOP}`);
    process.exit(2);
  }
  if (cmd === "doctor") {
    console.log(`✓ caja lista: ${d.ok.join(", ")}${existsSync("index.html") ? "; proyecto sin CDN y con assets/ plano" : ""}.`);
    return;
  }
  if (["frames", "arranque", "render"].includes(cmd)) {
    const p = preflight(".");
    if (p.length) {
      console.error("✗ no paso a la caja de video; corrige primero:\n" + p.map((x) => "  · " + x).join("\n"));
      process.exit(3);
    }
  }

  // Pistas de la mezcla: "ruta[@segundo]" → {url https, at}. Sin --voice/--bed se usan voice/voz.wav y music/bed.mp3 si existen.
  const track = async (raw) => {
    const m = String(raw).match(/^(.*?)(?:@([\d.]+))?$/);
    return { url: await sourceUrl(m[1]), at: Number(m[2] || 0) };
  };
  const mixFromArgs = async () => {
    const mix = {};
    const voice = flag("--voice") || (existsSync("voice/voz.wav") ? "voice/voz.wav@0" : "");
    const bed = flag("--bed") || (existsSync("music/bed.mp3") ? "music/bed.mp3@0" : "");
    if (voice) mix.voice = await track(voice);
    if (bed) mix.bed = await track(bed);
    if (all("--sfx").length) mix.sfx = await Promise.all(all("--sfx").map(track));
    if (args.includes("--keep-audio")) mix.keepCompositionAudio = true;
    console.log(`mezcla: voz ${voice || "—"} · cama ${bed || "—"} · ${all("--sfx").length} sfx`);
    return Object.keys(mix).length ? mix : undefined;
  };
  const needFramesOk = async () => {
    if (!existsSync(".frames-ok") || readFileSync(".frames-ok", "utf-8").trim() !== (await projectHash())) {
      console.error(`✗ ${cmd}: la última vista previa no pasó las comprobaciones o el proyecto cambió después. Corre reel.mjs frames (con tiempos de cada escena) hasta que salga ✓.`);
      process.exit(4);
    }
  };
  const postRender = async (extra) => {
    const bundle = await bundleProject(".");
    return request(env("GS_VIDEO_URL"), { method: "POST", body: JSON.stringify({ type: "render", ...bundle, ...extra, progressKey: env("GS_SUBAGENT_PROGRESS_KEY") }) }, extra.name);
  };

  if (cmd === "frames") {
    const times = String(positional[0] ?? "0").split(",").map(Number);
    if (!times.length || times.length > 24 || times.some((t) => !Number.isFinite(t) || t < 0)) throw new Error("frames: tiempos = lista de 1 a 24 segundos ≥ 0 separados por coma");
    const htmls = projectHtml(".");
    const wipes = wipeTimes(htmls, flag("--wipes"));
    const t0 = Date.now();
    const bundle = await bundleProject(".");
    const r = await framesRequest({ ...bundle, indexHtml: inject(bundle.indexHtml, PLACEMENT_CHECK) }, times, "frames");
    for (const f of r.frames || []) console.log(`t=${f.t}s → ${f.path ?? f.url}`);
    const bad = [];
    for (const f of r.frames || []) if (f.path && (await stripeOf(f.path))) bad.push(f.t);
    // Cortinillas: un cuadro a la mitad de cada una, con su propia comprobación de las 4 esquinas.
    const badWipes = [];
    if (wipes.length) {
      for (let i = 0; i < wipes.length; i += 24) {
        const chunk = wipes.slice(i, i + 24);
        const rw = await framesRequest({ ...bundle, indexHtml: inject(bundle.indexHtml, WIPE_CHECK) }, chunk, "frames/cortinillas");
        for (const f of rw.frames || []) {
          console.log(`cortinilla t=${f.t}s → ${f.path ?? f.url}`);
          if (f.path && (await stripeOf(f.path))) badWipes.push(f.t);
        }
      }
    } else if (hasWipes(htmls)) {
      badWipes.push("sin tiempo");
    } else if ((bundle.indexHtml.match(/class="[^"]*\bscene\b/g) || []).length + bundle.scenes.length > 1) {
      console.log('⚠ hay varias escenas y ninguna cortinilla marcada: marca cada una con data-role="wipe" data-wipe-at="<mitad en s>" para que se compruebe.');
    }
    rmSync(".frames-ok", { force: true });
    if (bad.length) console.error(`✗ colocación con errores en t=${bad.join(", ")} s: abre esos PNG de frames/ con Read (el texto rojo dice qué) y corrige.`);
    if (badWipes.includes("sin tiempo")) console.error('✗ hay cortinillas (data-role="wipe") sin tiempo: ponles data-wipe-at="<segundo de su mitad>" o pasa --wipes 4.2,9.8.');
    else if (badWipes.length) console.error(`✗ cortinilla que no tapa las 4 esquinas en t=${badWipes.join(", ")} s: abre frames/cortinillas/ con Read y agranda o sesga más las franjas.`);
    if (bad.length || badWipes.length) process.exit(4);
    writeFileSync(".frames-ok", await projectHash());
    console.log(`✓ colocación: nada sobre el protagonista, Ghosty completo, zonas de TikTok libres${wipes.length ? `; ${wipes.length} cortinilla(s) tapan las 4 esquinas` : ""}.`);
    console.log("→ Mira los PNG con Read y repasa la lista del 10/10 de SKILL.md antes de enseñarlos.");
    console.log(`→ Aviso a la persona (un renglón): «Cuadros listos (${Math.round((Date.now() - t0) / 1000)} s); sigo con el arranque.»`);
  } else if (cmd === "arranque") {
    await needFramesOk();
    const seg = Number(positional[0] ?? 3);
    if (!Number.isFinite(seg) || seg < 1 || seg > 15) throw new Error("arranque: segundos entre 1 y 15 (por defecto 3)");
    const mix = await mixFromArgs();
    out(await postRender({ end: seg, mix, name: "arranque.mp4", label: `arranque: los primeros ${seg} s con voz y música (aprobación 2)` }));
    console.log(`→ Aviso a la persona (un renglón): «Se está armando el arranque (${seg} s con voz y música); te lo paso en cuanto salga.» Termina el turno: Studio te despierta con la liga.`);
    console.log(`→ Al llegar, usa la plantilla de la aprobación 2: «Esto es el arranque: los primeros ${seg} s con voz y música. La hoja son N cuadros del video completo. ¿Va así?»`);
  } else if (cmd === "render") {
    await needFramesOk();
    const label = positional[0] || "reel";
    const mix = await mixFromArgs();
    out(await postRender({ mix, name: "final.mp4", label }));
    console.log("→ Aviso a la persona (un renglón): «Se está renderizando el video completo; te aviso al salir.» Termina el turno: Studio te despierta con la liga. No esperes en un bucle.");
  } else if (cmd === "voz") {
    if (!existsSync("STORY.md")) throw new Error("voz: no hay STORY.md aquí; corre desde la carpeta del reel");
    await narrate();
  } else if (cmd === "blender") {
    const [dir, entry, maxMin] = positional;
    if (!dir) throw new Error("uso: reel.mjs blender <carpeta> [entry] [maxMin]");
    const url = await tarball(dir);
    out(await request(env("GS_VIDEO_URL"), { method: "POST", body: JSON.stringify({ type: "blender", url, entry, maxMinutes: maxMin ? Number(maxMin) : undefined, name: basename(resolve(dir)), label: `escena 3D ${dir}`, progressKey: env("GS_SUBAGENT_PROGRESS_KEY") }) }, "blender"));
    console.log("→ Aviso a la persona (un renglón): «La escena 3D se está renderizando.» Termina el turno.");
  } else if (cmd === "granja") {
    // 3D en la granja de GPUs (RunPod Serverless): reparte los cuadros en bloques entre hasta 10 GPUs
    // baratas y devuelve un MP4 armado. El scene.py sólo ARMA la escena (sin render()); siempre se
    // renderiza con Cycles en GPU (OptiX), aunque la escena diga EEVEE. Nada queda prendido.
    const [dir, entry = "scene.py", desde = "1", hasta, fps = "30", samples = "48"] = positional;
    if (!dir || !hasta) throw new Error("uso: reel.mjs granja <carpeta> <scene.py|scene.blend> <cuadroInicial> <cuadroFinal> [fps] [samples]");
    // Revisión previa sin Blender (sintaxis y nombres sin definir): un error tonto en la granja cuesta una vuelta
    // de varios minutos. Si no pudo correr, se dice: nunca se salta en silencio.
    if (entry.endsWith(".py")) {
      const { spawnSync } = await import("node:child_process");
      const pre = join(dirname(fileURLToPath(import.meta.url)), "blender", "precheck.py");
      const pc = spawnSync("python3", [pre, resolve(dir)], { encoding: "utf-8" });
      if (pc.status === 1) { console.error(pc.stdout || pc.stderr); console.error("→ Corrige y vuelve a lanzar; no se mandó nada a la granja."); process.exit(1); }
      if (pc.status === 0) console.log("✓ precheck: sintaxis y nombres bien (no prueba la API de Blender 5.3: eso lo ve la granja).");
      else console.log(`⚠ el precheck NO corrió (${pc.error ? pc.error.message : `salió ${pc.status}: ${(pc.stderr || "").trim().slice(0, 200)}`}). Relee tú el scene.py (sintaxis, nombres, API de Blender 5.3) antes de esperar el resultado.`);
    } else console.log(`⚠ ${entry} no es .py: el precheck no aplica.`);
    const url = await tarball(dir);
    out(await request(env("GS_VIDEO_URL"), { method: "POST", body: JSON.stringify({ type: "blender", mode: "farm", url, entry, frameStart: Number(desde), frameEnd: Number(hasta), fps: Number(fps), samples: Number(samples), name: basename(resolve(dir)), label: `escena 3D ${dir}`, progressKey: env("GS_SUBAGENT_PROGRESS_KEY") }) }, "granja"));
    console.log("→ Aviso a la persona (un renglón): «La escena 3D va a la granja de GPUs; te aviso al salir.» Termina el turno: Studio te despierta con el MP4. No esperes en un bucle.");
  } else if (cmd === "status") {
    if (!positional[0]) throw new Error("uso: reel.mjs status <jobId>");
    out(await request(`${env("GS_VIDEO_URL")}?status=${encodeURIComponent(positional[0])}`, { method: "POST" }, "status"));
  } else if (cmd === "unpack") {
    const [url, dest = "."] = positional;
    if (!url) throw new Error("uso: reel.mjs unpack <url> <carpeta>");
    const { spawnSync } = await import("node:child_process");
    mkdirSync(dest, { recursive: true });
    const r = await fetch(url, { signal: AbortSignal.timeout(300_000) });
    if (!r.ok) throw new Error(`unpack: ${r.status} al bajar ${url.slice(0, 120)}`);
    const tgz = join(dest, ".unpack.tgz");
    writeFileSync(tgz, Buffer.from(await r.arrayBuffer()));
    const t = spawnSync("tar", ["xzf", tgz, "-C", dest], { encoding: "utf-8" });
    rmSync(tgz, { force: true });
    if (t.status !== 0) throw new Error(`unpack: tar falló: ${t.stderr}`);
    console.log(dest);
  }
}

// Corre sólo como comando (reel.mjs o su alias caja.mjs); importado desde los tests no hace nada.
if (/(^|[\\/])(reel|caja)\.mjs$/.test(process.argv[1] || "")) {
  const [cmd, ...args] = process.argv.slice(2);
  main(cmd, args).catch((e) => {
    console.error(`✗ ${e.message}`);
    process.exit(1);
  });
}
