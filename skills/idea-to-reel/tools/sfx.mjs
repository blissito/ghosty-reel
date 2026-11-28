#!/usr/bin/env node
/**
 * Efectos de sonido CC0 de Openverse (fuente Freesound), uno por rol, sin atribución que cargar.
 * Baja dos variantes por rol (pop.mp3 y pop-2.mp3) para no repetir el mismo dos veces seguidas.
 *
 *   node tools/sfx.mjs sfx pop whoosh thud stamp      → sfx/pop.mp3, sfx/pop-2.mp3, …, sfx/creditos.json
 *   node tools/sfx.mjs sfx pop --again                 → cambia las variantes de «pop» por otras
 *
 * Roles con búsqueda afinada: los de ROLES; cualquier otra palabra se busca tal cual.
 * El sonido dura lo que dura el movimiento: se filtra a 0.15–2 s (riser hasta 4 s).
 */
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const API = "https://api.openverse.org/v1/audio/";
const ROLES = {
  pop: "pop bubble", whoosh: "whoosh swoosh", thud: "thud impact", tick: "tick click", ding: "ding bell",
  stamp: "stamp", riser: "riser", paper: "paper", sparkle: "sparkle chime", typing: "typing keyboard",
  coin: "coin", swipe: "swipe", hit: "hit punch", glitch: "glitch", camera: "camera shutter",
};
const args = process.argv.slice(2);
const again = args.includes("--again");
const [dir, ...roles] = args.filter((a) => !a.startsWith("--"));
if (!dir || !roles.length) {
  console.error(`uso: node sfx.mjs <dir> <rol> [rol…] [--again]\nroles: ${Object.keys(ROLES).join(", ")}`);
  process.exit(1);
}
await mkdir(dir, { recursive: true });
const rutaCred = join(dir, "creditos.json");
const cred = existsSync(rutaCred) ? JSON.parse(await readFile(rutaCred, "utf8")) : {};

async function candidates(role) {
  const maxMs = role === "riser" ? 4000 : 2000;
  const seen = new Set(), out = [];
  for (const term of (ROLES[role] ?? role).split(/\s+/)) {
    for (let page = 1; page <= 2; page++) {
      const res = await fetch(`${API}?q=${encodeURIComponent(term)}&license=cc0&source=freesound&page_size=20&page=${page}`,
        { headers: { "User-Agent": "ghosty-reel/1.0" } });
      if (!res.ok) break;
      const { results = [] } = await res.json();
      for (const r of results) {
        const ms = r.duration ?? 0;
        if (seen.has(r.id) || ms < 150 || ms > maxMs || !r.url) continue;
        seen.add(r.id); out.push(r);
      }
      if (!results.length) break;
    }
  }
  return out;
}

for (const role of roles) {
  const usados = new Set(Object.values(cred).filter((c) => c.rol === role).map((c) => c.origen));
  if (!again && existsSync(join(dir, `${role}.mp3`)) && existsSync(join(dir, `${role}-2.mp3`))) {
    console.log(`${role}: ya está`); continue;
  }
  const pool = (await candidates(role)).filter((r) => !again || !usados.has(r.foreign_landing_url));
  // los más cortos primero: suenan a «golpe», no a ambiente
  pool.sort((a, b) => a.duration - b.duration);
  let n = 0;
  for (const r of pool) {
    if (n === 2) break;
    const name = n === 0 ? `${role}.mp3` : `${role}-2.mp3`;
    const res = await fetch(r.url);
    if (!res.ok) continue;
    await writeFile(join(dir, name), Buffer.from(await res.arrayBuffer()));
    cred[name] = { rol: role, titulo: r.title, autor: r.creator, licencia: "CC0", duracionMs: r.duration, origen: r.foreign_landing_url };
    await writeFile(rutaCred, JSON.stringify(cred, null, 2));
    console.log(`${name.padEnd(16)} ${String(r.duration).padStart(5)} ms  ${r.title} — ${r.creator}`);
    n++;
  }
  if (!n) console.error(`${role}: sin resultados CC0 (prueba otra palabra)`);
}
