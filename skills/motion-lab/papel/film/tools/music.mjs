// papel · música y efectos originales (no se edita). Música y efectos originales, sintetizados desde la misma línea de tiempo del video: cada efecto cae en su acción,
// la música crece en el primer corte, se calla antes del cierre y remata con él. 120 golpes por minuto.
// synthBed(score, {mood, voice:[[t0,t1]]}) → Float32Array intercalado (estéreo, 44.1 kHz)
export const SR = 44100, MOODS = ["playful", "warm", "urgent"];
const TAU = Math.PI * 2, mf = (m) => 440 * 2 ** ((m - 69) / 12);
export function synthBed(score, { mood = "playful", voice = [], seed = 5 } = {}) {
  const N = Math.round(score.seconds * SR), M = [new Float32Array(N), new Float32Array(N)], X = [new Float32Array(N), new Float32Array(N)];
  let rs = seed * 7919 + 1; const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const add = (b, t, x, g = 1, p = 0.5) => { const i = Math.round(t * SR); for (let k = Math.max(0, -i); k < x.length && i + k < N; k++) { b[0][i + k] += x[k] * g * (1 - p) * 1.4; b[1][i + k] += x[k] * g * p * 1.4; } };
  const make = (d, f) => { const n = Math.round(d * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = f(i / SR, i); return o; };
  const bq = (x, type, f0, q = 0.7) => { const w = (TAU * f0) / SR, al = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + al, [b0, b1, b2] = type === "lp" ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2]; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x.map((v) => { const y = (b0 * v + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = y; return y; }); };
  const noise = (d, lo, hi, env) => bq(bq(make(d, () => rnd()), "hp", lo), "lp", hi).map((v, i) => v * env(i / SR));
  const V = { // instrumentos
    kick: make(0.3, (t) => Math.sin(TAU * (48 * t + 5.5 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 12)),
    clap: noise(0.17, 900, 6500, (t) => [0, 0.011, 0.023].reduce((a, d) => a + (t >= d ? Math.exp(-(t - d) * 62) : 0), 0) * 0.8),
    hat: noise(0.05, 5200, 14000, (t) => Math.exp(-t * 90)), shaker: noise(0.09, 4200, 11000, (t) => Math.sin(Math.min(1, t / 0.03) * Math.PI / 2) * Math.exp(-t * 40)),
  };
  const bass = (m, d = 0.34) => make(d, (t) => { const f = mf(m); return (Math.sin(TAU * f * t) + 0.35 * Math.sin(2 * TAU * f * t) * Math.exp(-t * 9) + 0.12 * Math.sin(3 * TAU * f * t)) * Math.exp(-t * 5) * Math.min(1, t * 300) * Math.min(1, (d - t) * 60); });
  const mar = (m) => make(0.55, (t) => { const f = mf(m); return (Math.sin(TAU * f * t) * Math.exp(-t * 8) + 0.4 * Math.sin(TAU * f * 3.93 * t) * Math.exp(-t * 28)) * Math.min(1, t * 900); });
  const pad = (ms, d) => make(d, (t) => ms.reduce((a, m) => a + Math.sin(TAU * mf(m) * t + Math.sin(t * 4.4) * 0.08) + 0.3 * Math.sin(2 * TAU * mf(m) * 1.003 * t), 0) / ms.length * Math.min(1, t * 2.5) * Math.min(1, (d - t) * 2.5));
  const pluck = (m) => make(0.4, (t) => { const f = mf(m); let v = 0; for (let k = 1; k < 7; k++) v += (Math.sin(k * TAU * f * t) / k) * Math.exp(-t * (7 + k * 5)); return v * Math.min(1, t * 700); });
  const P = { playful: { ch: [[45, [57, 60, 64, 67]], [50, [57, 62, 65, 69]], [43, [55, 59, 62, 65]], [48, [55, 60, 64, 67]]], lead: mar, lg: 0.16, kick: 0.62, clap: 0.34, pad: 0.05 }, warm: { ch: [[48, [55, 60, 64, 71]], [45, [57, 60, 64, 67]], [41, [53, 57, 60, 64]], [43, [55, 59, 62, 67]]], lead: pluck, lg: 0.13, kick: 0.42, clap: 0.18, pad: 0.12 }, urgent: { ch: [[40, [52, 55, 59, 62]], [40, [52, 55, 59, 64]], [43, [55, 59, 62, 66]], [38, [54, 57, 62, 66]]], lead: pluck, lg: 0.17, kick: 0.7, clap: 0.4, pad: 0.06 } }[mood] || null;
  const A = P || { ch: [[45, [57, 60, 64, 67]]], lead: mar, lg: 0.16, kick: 0.6, clap: 0.3, pad: 0.05 }, cuts = score.cuts, B = 0.5, drop = cuts[0] ?? 2, last = cuts[cuts.length - 1] ?? score.seconds - 3;
  for (let b = 0; b * B < score.seconds - 0.3; b++) {
    const t = b * B, [root, ch] = A.ch[Math.floor(b / 4) % A.ch.length], full = t >= drop && !(t >= last - 0.5 && t < last), end = t > score.seconds - 1.1;
    if (end) break;
    if (full || (t < drop && b % 2 === 0)) add(M, t, V.kick, A.kick); if (full && b % 2) add(M, t, V.clap, A.clap);
    if (t < last - 0.5 || t >= last) { add(M, t, V.hat, 0.1, 0.62); add(M, t + 0.25, V.hat, 0.17, 0.62); if (full && mood !== "warm") for (const h of [0.125, 0.375]) add(M, t + h, V.shaker, 0.1, 0.35); }
    if (full) { add(M, t, bass(root), 0.4); if (b % 2) add(M, t + 0.25, bass(root + (b % 4 === 1 ? 7 : 12)), 0.28); [0, 2, 1, 3].forEach((j, k) => { if ((b + k) % 3 || k === 0) add(M, t + k * 0.125, A.lead(ch[j] + 12), A.lg, 0.3 + 0.4 * (k % 2)); }); if (b % 4 === 0) add(M, t, pad(ch, 2.1), A.pad); if (t >= last && b % 2 === 0) add(M, t, A.lead(ch[2] + 24), A.lg * 0.7, 0.6); }
    else if (t < drop) { add(M, t, bass(A.ch[0][0], 0.2), 0.32); add(M, t + 0.25, A.lead(b % 2 ? 69 : 72), 0.12); if (mood === "urgent") add(M, t + 0.375, A.lead(71), 0.1); }
  }
  for (let k = 0; k < 8; k++) add(M, last - 0.5 + k / 16, V.clap, 0.05 + k * 0.025); // redoble antes del cierre
  [48, 60, 64, 67, 72].forEach((m, i) => add(M, score.seconds - 1, A.lead(m + (i ? 0 : 0)), 0.32, 0.3 + i * 0.1)); add(M, score.seconds - 1, V.kick, 0.6);
  // efectos de papel
  const slap = () => { const a = noise(0.13, 250, 5200, (t) => Math.exp(-t * 52)); return a.map((v, i) => v * 1.1 + 0.7 * Math.sin((TAU * 150 * i) / SR) * Math.exp((-i / SR) * 45)); }, swish = (d = 0.34, hi = 7000) => noise(d, 900, hi, (t) => Math.sin((Math.PI * t) / d) ** 2 * (1 + 0.6 * Math.sin(TAU * 34 * t + 3 * Math.sin(40 * t)))), flick = () => noise(0.06, 1500, 9000, (t) => Math.exp(-t * 70) * 1.4), ding = (m) => make(0.9, (t) => { const f = mf(m); return (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 10)) * Math.exp(-t * 5) * Math.min(1, t * 900); }), blip = (m) => make(0.14, (t) => Math.sin(TAU * mf(m) * (t + 0.35 * t * t)) * Math.exp(-t * 22) * Math.min(1, t * 900));
  let pops = 0;
  for (const e of score.events) { const t = e.t; switch (e.kind) {
    case "flick": for (let i = 0; i < Math.min(10, e.n || 4); i++) add(X, t + i * 0.028, flick(), 0.14, i / 10); break;
    case "fan": for (let i = 0; i < Math.min(9, e.n || 6); i++) add(X, t + 0.1 + i * 0.06, flick(), 0.2, 0.2 + i * 0.07); break;
    case "slap": add(X, t, slap(), 0.32); break; case "hit": add(X, t, slap(), 0.52); add(X, t + 0.03, ding(81), 0.15); break;
    case "stamp": add(X, t, slap(), 0.4); add(X, t + 0.02, ding(76 + (e.n || 0) * 3), 0.16); break; case "tap": add(X, t, slap(), 0.2); break;
    case "win": [79, 84, 88].forEach((m, i) => add(X, t + i * 0.09, ding(m), 0.17)); break; case "ding": add(X, t, slap(), 0.26); add(X, t, ding(84), 0.16); break;
    case "pop": add(X, t, blip(67 + (pops++ % 4) * 3), 0.2); add(X, t, flick(), 0.1); break; case "swish": add(X, t, swish(0.36), 0.2); break; case "fly": add(X, t, swish(0.62, 5000), 0.2); break;
    case "cover": add(X, t - 0.04, swish(0.48), 0.28); break; case "roll": for (let i = 0; i * 0.07 < e.d; i++) add(X, t + i * 0.07, blip(62 + (i * 0.07 / e.d) * 20), 0.07); break; } }
  // la música baja cuando hay voz (suave, 120 ms) y todo termina en silencio
  const Y = new Float32Array(N * 2); let duck = 0, peak = 0; const pole = Math.exp(-1 / (0.12 * SR));
  for (let i = 0; i < N; i++) { const t = i / SR, on = voice.some(([a, b]) => t > a - 0.12 && t < b + 0.1) ? 1 : 0; duck = on + (duck - on) * pole; const f = Math.min(1, (N - i) / (SR * 0.35)); for (let c = 0; c < 2; c++) { const v = Math.tanh((M[c][i] * (1 - 0.6 * duck) + X[c][i] * (1 - 0.35 * duck)) * 1.15) * f; Y[i * 2 + c] = v; peak = Math.max(peak, Math.abs(v)); } }
  const k = 0.8 / (peak || 1); for (let i = 0; i < Y.length; i++) Y[i] *= k; return Y;
}
export function wav(Y, ch = 2) { const b = Buffer.alloc(44 + Y.length * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + Y.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * ch * 2, 28); b.writeUInt16LE(ch * 2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(Y.length * 2, 40); for (let i = 0; i < Y.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Y[i])) * 32767), 44 + i * 2); return b; }
