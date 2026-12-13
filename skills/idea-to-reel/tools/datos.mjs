#!/usr/bin/env node
/**
 * Carrera de datos (line/bar chart race) para un reel: datos reales con fuente → race.data.js → revisión → SFX.
 *
 *   node $SK/tools/datos.mjs new <carpeta>            copia la plantilla (index.html, race.js, race.config.json, datos.csv,
 *                                                     compositions/ghosty.html) sobre un reel creado con new.sh
 *   node $SK/tools/datos.mjs build [carpeta]          datos.csv (o datos.json) + race.config.json → race.data.js
 *   node $SK/tools/datos.mjs check [carpeta]          fuente en pantalla, eras ≥ 2.5 s, duración y data-duration
 *   node $SK/tools/datos.mjs cues  [carpeta] [--overtake sfx/whoosh.mp3,sfx/whoosh-2.mp3] [--era sfx/pop.mp3,sfx/pop-2.mp3]
 *                                                     adelantamientos y cambios de era → flags --sfx FILE@S (alternando variantes)
 *
 * CSV largo: `series,fecha,valor` (fecha AAAA, AAAA-MM o AAAA-MM-DD). También vale ancho: `fecha,MEX,BRA,…`.
 * JSON: [{series, fecha, valor}] o {rows:[…]}. Los datos se citan: sin `source` en race.config.json no se arma.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";

// vive en tools/ (plugin) o junto a la plantilla en templates/datos/ (skill del CLI)
const HERE = dirname(new URL(import.meta.url).pathname);
const TPL = existsSync(join(HERE, "race.js")) ? HERE : join(HERE, "..", "templates", "datos");
// race.js es un script de navegador con salida CommonJS: se evalúa a mano (un package.json con
// "type": "module" más arriba haría que require() lo tratara como ESM y no exportara nada)
const loadRace = () => { const m = { exports: {} }; new Function("module", "exports", readFileSync(join(TPL, "race.js"), "utf8"))(m, m.exports); return m.exports; };
const [cmd = "help", ...rest] = process.argv.slice(2);
const flag = (n) => { const i = rest.indexOf(`--${n}`); return i > -1 ? rest[i + 1] : null; };
const dir = rest.find((a, i) => !a.startsWith("--") && !rest[i - 1]?.startsWith("--")) || ".";
const die = (m) => { console.error("✗ " + m); process.exit(1); };

function parseCSV(txt) {
  const lines = txt.replace(/\r/g, "").split("\n").filter((l) => l.trim() && !l.startsWith("#"));
  const split = (l) => { const out = []; let cur = "", q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === "," && !q) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out.map((s) => s.trim()); };
  const head = split(lines[0]).map((h) => h.toLowerCase());
  const rows = lines.slice(1).map(split);
  const iS = head.findIndex((h) => ["series", "serie", "name", "marca"].includes(h));
  const iF = head.findIndex((h) => ["fecha", "date", "año", "ano", "year", "periodo"].includes(h));
  const iV = head.findIndex((h) => ["valor", "value", "v"].includes(h));
  if (iS > -1 && iF > -1 && iV > -1) return rows.map((r) => [r[iS], r[iF], r[iV] === "" ? null : +r[iV]]);
  if (iF > -1) { // ancho: fecha + una columna por serie
    const cols = split(lines[0]);
    return rows.flatMap((r) => cols.map((c, j) => (j === iF ? null : [c, r[iF], r[j] === "" ? null : +r[j]])).filter(Boolean));
  }
  die("el CSV necesita columnas series,fecha,valor (largo) o fecha + una columna por serie (ancho)");
}

function readRows(d) {
  if (existsSync(join(d, "datos.csv"))) return parseCSV(readFileSync(join(d, "datos.csv"), "utf8"));
  if (existsSync(join(d, "datos.json"))) { const j = JSON.parse(readFileSync(join(d, "datos.json"), "utf8")); return Array.isArray(j) ? j : j.rows; }
  die(`no encuentro ${d}/datos.csv ni ${d}/datos.json`);
}

function loadCfg(d) {
  const p = join(d, "race.config.json");
  if (!existsSync(p)) die(`falta ${p} (node $SK/tools/datos.mjs new ${d})`);
  const cfg = JSON.parse(readFileSync(p, "utf8"));
  cfg.rows = readRows(d);
  return cfg;
}

function check(d, quiet) {
  const cfg = loadCfg(d);
  const R = loadRace();
  let M; try { M = R.build(cfg); } catch (e) { die(e.message); }
  const errs = [], warn = [];
  if (!/\d{4}/.test(cfg.source)) warn.push("la fuente no dice cuándo se consultó (agrega «consultado el 12-dic-2026»)");
  if (!cfg.sources || !cfg.sources.length) warn.push("race.config.json sin `sources` (URL de cada dato): anótalas también en FUENTES.md");
  for (const e of M.eras) if (e.visible < 2.5) errs.push(`la era «${e.label}» sólo se ve ${e.visible} s (mínimo 2.5): junta eras, frena con \`slow\` o alarga timing.race`);
  for (const e of M.eras) if ((e.label || "").length > 42) errs.push(`la era «${e.label}» pasa de 42 caracteres: no cabe en un renglón, recórtala`);
  const S = M.series.length;
  if (M.mode === "line" && S > 7) warn.push(`${S} líneas: más de 7 se vuelve espagueti; usa mode "bar" o quita series`);
  const html = existsSync(join(d, "index.html")) ? readFileSync(join(d, "index.html"), "utf8") : "";
  const m = html.match(/id="root"[^>]*data-duration="([\d.]+)"/);
  if (m && Math.abs(+m[1] - M.D) > 0.05) errs.push(`index.html dice data-duration="${m[1]}" y la carrera dura ${M.D.toFixed(2)} s: corre build otra vez o ajusta timing`);
  const mpm = ((M.dEnd - M.dStart) / M.tm.race).toFixed(2);
  if (!quiet) {
    console.log(`Carrera ${M.mode} ${M.fmt}: ${S} series, ${R.parseDate ? "" : ""}${(M.dEnd - M.dStart) / 12} años en ${M.tm.race} s (${mpm} meses/s), dura ${M.D.toFixed(2)} s`);
    for (const e of M.eras) console.log(`  era ${e.t0.toFixed(2)}–${e.t1.toFixed(2)} s (${e.visible} s) «${e.label}»`);
    for (const e of M.events.filter((x) => x.type === "overtake")) console.log(`  ⇄ ${e.t.toFixed(2)} s ${e.text}`);
    for (const w of warn) console.log("  ⚠ " + w);
    for (const e of errs) console.log("  ✗ " + e);
    console.log(errs.length ? "✗ corrige antes de renderizar" : "✓ carrera lista");
  }
  if (errs.length) { if (quiet) for (const e of errs) console.error("✗ " + e); process.exit(10); }
  return M;
}

if (cmd === "new") {
  if (!existsSync(join(dir, "assets"))) die(`${dir} no es un reel: primero bash $SK/tools/new.sh ${dir}`);
  mkdirSync(join(dir, "compositions"), { recursive: true });
  for (const f of ["index.html", "race.config.json", "datos.csv"]) if (!existsSync(join(dir, f)) || f === "index.html") copyFileSync(join(TPL, f), join(dir, f));
  copyFileSync(join(TPL, "race.js"), join(dir, "assets", "race.js"));
  if (!existsSync(join(dir, "assets", "rig.js"))) copyFileSync(join(TPL, "..", "ghosty", "rig.js"), join(dir, "assets", "rig.js"));
  // Ghosty (sólo estilo casa): el rig oficial con las acciones del cierre de la carrera
  const gh = readFileSync(join(TPL, "..", "ghosty", "ghosty.html"), "utf8");
  const a = gh.indexOf("const DUR = 60;"), b = gh.indexOf("rig.finalize(DUR);");
  const outro = readFileSync(join(TPL, "ghosty-outro.js"), "utf8");
  writeFileSync(join(dir, "compositions", "ghosty.html"), gh.slice(0, a) + outro.trim() + "\n    " + gh.slice(b).replace('tl.set("#gh-layer", { opacity: 1 }, 0);', "// visible desde la entrada (arriba)"));
  console.log(`Listo: ${dir}. Pon tus datos en datos.csv (con fuente), edita race.config.json y corre: node $SK/tools/datos.mjs build ${dir}`);
} else if (cmd === "build") {
  const cfg = loadCfg(dir);
  let M; try { M = loadRace().build(cfg); } catch (e) { die(e.message); }
  writeFileSync(join(dir, "race.data.js"), `// GENERADO por datos.mjs build desde race.config.json + datos.${existsSync(join(dir, "datos.csv")) ? "csv" : "json"}. No editar a mano.\nwindow.RACE = ${JSON.stringify(cfg)};\n`);
  // data-duration del root y de Ghosty = duración de la carrera
  const p = join(dir, "index.html");
  if (existsSync(p)) writeFileSync(p, readFileSync(p, "utf8").replace(/(data-duration=")[\d.]+(")/g, `$1${M.D.toFixed(2)}$2`));
  console.log(`✓ race.data.js (${cfg.rows.length} filas) · dura ${M.D.toFixed(2)} s`);
  check(dir);
} else if (cmd === "check") {
  check(dir);
} else if (cmd === "cues") {
  const M = check(dir, true);
  const list = (f, def) => (flag(f) || def).split(",");
  const files = { overtake: list("overtake", "sfx/whoosh.mp3,sfx/whoosh-2.mp3"), era: list("era", "sfx/pop.mp3,sfx/pop-2.mp3") };
  const out = [], n = { overtake: 0, era: 0 }; let last = -9;
  for (const e of M.events) {
    if (!files[e.type]) continue;
    // nunca dos golpes encimados (< 0.35 s); si chocan, gana el adelantamiento sobre el cambio de era
    if (e.t - last < 0.35) { const p = out[out.length - 1]; if (!(p && p.type === "era" && e.type === "overtake")) continue; out.pop(); n.era--; }
    const f = files[e.type][n[e.type]++ % files[e.type].length];
    out.push({ t: e.t, type: e.type, file: f, why: e.text || e.label }); last = e.t;
  }
  for (const o of out) console.error(`  ${o.t.toFixed(2)} s  ${o.file}  ${o.why}`);
  console.log(out.map((o) => `--sfx ${o.file}@${o.t.toFixed(2)}`).join(" "));
} else {
  console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 16).join("\n"));
}
