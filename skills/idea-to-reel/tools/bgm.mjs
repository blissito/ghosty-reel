#!/usr/bin/env node
/**
 * Cama musical: se busca en Openverse/Jamendo (CC BY, instrumental), se MIDE y se elige; nunca de oído
 * ni de memoria, y nunca la misma pista en dos reels (registro en ~/.config/ghosty-reel/used-bgm.json).
 *
 *   node tools/bgm.mjs search "ambient piano cinematic" music [--speed calm|fast|any] [--n 20]
 *       baja ~2.5 MB de cada candidata (alcanza para medir) + music/creditos.json
 *   node tools/bgm.mjs measure music [--min-sec 60]
 *       tabla por puntaje: BPM, RMS (cuerpo) y punch (qué tan marcado el golpe)
 *   node tools/bgm.mjs pick music 07 music/bed.mp3
 *       baja COMPLETA la elegida, la registra como usada e imprime la línea de crédito para el post
 *
 * --speed: «calm» (default) descarta lo que Jamendo marca rápido. Una voz que explica 1–3 min se cansa y
 * se pierde con una cama rápida aunque vaya bajita; «fast» sólo para piezas cortas sin narración densa.
 * Descarta covers/remixes de obra comercial a ojo: el CC BY del que la subió no limpia la canción original.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

const API = "https://api.openverse.org/v1/audio/";
const UA = { "User-Agent": "ghosty-reel/1.0" };
const USED = join(homedir(), ".config", "ghosty-reel", "used-bgm.json");
const used = existsSync(USED) ? JSON.parse(readFileSync(USED, "utf8")) : [];
const [cmd, ...rest] = process.argv.slice(2);
const flag = (n, d) => { const i = rest.indexOf(`--${n}`); return i > -1 ? rest[i + 1] : d; };
const pos = rest.filter((a, i) => !a.startsWith("--") && !rest[i - 1]?.startsWith("--"));
const clean = (t) => t.replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
const credit = (c) => `Música: "${c.titulo}" de ${c.autor} — ${c.licencia.replace(" (pide crédito)", "")}`;

async function search(query, dir) {
  const speed = flag("speed", "calm"), want = Number(flag("n", 20));
  const usedPages = new Set(used.map((u) => u.pagina));
  const ok = (r) => {
    const tags = (r.tags ?? []).map((t) => t.name.toLowerCase());
    const fast = tags.includes("speed_high") || tags.includes("speed_veryhigh");
    if (usedPages.has(r.foreign_landing_url) || tags.includes("vocal") || !tags.includes("instrumental")) return false;
    if (speed === "calm" && fast) return false;
    if (speed === "fast" && !fast) return false;
    return (r.duration ?? 0) >= 60_000 && r.duration <= 360_000;
  };
  // Openverse hace AND estricto: cada palabra se busca por separado y se juntan
  const seen = new Set(), picks = [], byArtist = new Map();
  for (const term of query.split(/\s+/).filter(Boolean)) {
    for (let page = 1; page <= 8 && picks.length < want; page++) {
      const res = await fetch(`${API}?q=${encodeURIComponent(term)}&license=by,cc0&source=jamendo&page_size=20&page=${page}`, { headers: UA });
      if (res.status === 400) break;
      if (!res.ok) throw new Error(`Openverse ${res.status}`);
      const { results = [] } = await res.json();
      if (!results.length) break;
      for (const r of results) {
        const n = byArtist.get(r.creator) ?? 0;
        if (seen.has(r.url) || !ok(r) || n >= 2 || picks.length >= want) continue;
        seen.add(r.url); byArtist.set(r.creator, n + 1); picks.push(r);
      }
    }
  }
  mkdirSync(dir, { recursive: true });
  const cred = [];
  for (const [i, p] of picks.entries()) {
    const id = String(i + 1).padStart(2, "0");
    try {
      execFileSync("curl", ["-sL", "--max-time", "45", "-r", "0-2500000", "-o", join(dir, `${id}.mp3`), p.url]);
      cred.push({ archivo: `${id}.mp3`, titulo: clean(p.title), autor: p.creator,
        licencia: p.license === "cc0" ? "CC0" : `CC ${p.license.toUpperCase()} ${p.license_version} (pide crédito)`,
        pagina: p.foreign_landing_url, duracionSeg: Math.round(p.duration / 1000) });
      writeFileSync(join(dir, "creditos.json"), JSON.stringify(cred, null, 2));
      console.log(`${id}  ${String(Math.round(p.duration / 1000)).padStart(3)} s  ${clean(p.title)} — ${p.creator}`);
    } catch { console.error(`${id} falló`); }
  }
  console.log(`\n${cred.length} candidatas. Ahora: node tools/bgm.mjs measure ${dir}`);
}

function measure(dir) {
  const SR = 8000, HOP = 256, minSec = Number(flag("min-sec", 0));
  const cred = existsSync(join(dir, "creditos.json")) ? Object.fromEntries(JSON.parse(readFileSync(join(dir, "creditos.json"), "utf8")).map((c) => [c.archivo, c])) : {};
  const rows = [];
  for (const f of readdirSync(dir).filter((f) => /^\d+\.mp3$/.test(f))) {
    const c = cred[f];
    if (c && c.duracionSeg < minSec) continue;
    const buf = execFileSync("ffmpeg", ["-v", "error", "-ss", "8", "-t", "60", "-i", join(dir, f), "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
    const x = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
    const n = Math.floor(x.length / HOP), en = new Float64Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < HOP; j++) s += x[i * HOP + j] ** 2; en[i] = Math.sqrt(s / HOP); }
    const rms = en.reduce((a, b) => a + b, 0) / n;
    const fl = new Float64Array(n); for (let i = 1; i < n; i++) fl[i] = Math.max(0, en[i] - en[i - 1]);
    const mean = fl.reduce((a, b) => a + b, 0) / n, punch = mean ? Math.max(...fl) / mean : 0;
    const fps = SR / HOP; let best = 0, lag0 = 0;
    for (let lag = Math.round(fps * 60 / 180); lag <= Math.round(fps * 60 / 60); lag++) {
      let s = 0; for (let i = lag; i < n; i++) s += fl[i] * fl[i - lag]; if (s > best) { best = s; lag0 = lag; }
    }
    const bpm = lag0 ? fps * 60 / lag0 : 0;
    // RMS ~0.12: cuerpo suficiente que cabe debajo de la voz; punch alto = golpe marcado
    rows.push({ id: f.slice(0, 2), titulo: c ? `${c.titulo} — ${c.autor}`.slice(0, 44) : "", seg: c?.duracionSeg ?? "",
      bpm: bpm.toFixed(0), rms: rms.toFixed(3), punch: punch.toFixed(1), puntaje: (punch / 12 - Math.abs(rms - 0.12) * 6).toFixed(2) });
  }
  rows.sort((a, b) => b.puntaje - a.puntaje);
  console.table(rows);
  console.log("Elige con el video en mente (largo ≥ duración del reel, BPM acorde a la voz) y: node tools/bgm.mjs pick", dir, "<id> <destino.mp3>");
}

function pick(dir, id, out) {
  const c = JSON.parse(readFileSync(join(dir, "creditos.json"), "utf8")).find((x) => x.archivo === `${id}.mp3`);
  if (!c) throw new Error(`no hay ${id}.mp3 en ${dir}/creditos.json`);
  const track = c.pagina.match(/track\/(\d+)/)?.[1];
  execFileSync("curl", ["-sfL", "--max-time", "120", "-o", out, `https://prod-1.storage.jamendo.com/?trackid=${track}&format=mp31`]);
  mkdirSync(join(homedir(), ".config", "ghosty-reel"), { recursive: true });
  used.push({ pagina: c.pagina, titulo: c.titulo, autor: c.autor, fecha: new Date().toISOString().slice(0, 10), reel: process.cwd() });
  writeFileSync(USED, JSON.stringify(used, null, 2));
  writeFileSync(out.replace(/\.mp3$/, ".credit.txt"), credit(c) + "\n");
  console.log(`${out} listo y registrado como usado.\n${credit(c)}  ← va en el texto del post`);
}

if (cmd === "search" && pos.length === 2) await search(pos[0], pos[1]);
else if (cmd === "measure" && pos.length === 1) measure(pos[0]);
else if (cmd === "pick" && pos.length === 3) pick(...pos);
else { console.error(readFileSync(new URL(import.meta.url)).toString().split("*/")[0]); process.exit(1); }
