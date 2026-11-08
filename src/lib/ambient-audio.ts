export const TRACKS = [
  { id: "white", name: "Bruit blanc", emoji: "🌫️" },
  { id: "brown", name: "Bruit brun", emoji: "🟤" },
  { id: "rain", name: "Pluie", emoji: "🌧️" },
  { id: "cafe", name: "Café", emoji: "☕" },
  { id: "alpha", name: "Ondes alpha", emoji: "🧠" },
] as const;

/** Renders a 30 s loopable WAV so playback goes through <audio> (lock-screen + Media Session friendly). */
export function renderWav(kind: string): string {
  const sr = 22050, secs = 30, n = sr * secs;
  const L = new Float32Array(n), R = new Float32Array(n);
  let b = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    let l = 0, r = 0;
    if (kind === "white") { l = w * 0.25; r = (Math.random() * 2 - 1) * 0.25; }
    else if (kind === "brown") { b = (b + 0.02 * w) / 1.02; l = r = b * 3; }
    else if (kind === "rain") { lp = lp * 0.7 + w * 0.3; const drop = Math.random() < 0.002 ? Math.random() : 0; l = lp * 0.35 + drop * 0.3; r = lp * 0.35 + (Math.random() < 0.002 ? 0.3 : 0); }
    else if (kind === "cafe") { b = (b + 0.02 * w) / 1.02; const murmur = Math.sin(i / sr * 2 * Math.PI * 0.3) * 0.5 + 0.5; l = b * 2 * (0.6 + murmur * 0.4) + (Math.random() < 0.0004 ? 0.25 : 0); r = l; }
    else { const t = i / sr; l = Math.sin(2 * Math.PI * 200 * t) * 0.2; r = Math.sin(2 * Math.PI * 210 * t) * 0.2; }
    const fade = Math.min(1, i / 2000, (n - i) / 2000);
    L[i] = l * fade; R[i] = r * fade;
  }
  const buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, k) => v.setUint8(o + k, c.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + n * 4, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true);
  v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) {
    v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
    v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true);
  }
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

