import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Play, Pause, SkipBack, SkipForward, Volume2 } from "lucide-react";
import { Page, Card } from "@/components/flow/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sounds")({
  head: () => ({
    meta: [
      { title: "Ambiance — Flow" },
      { name: "description", content: "Bruit blanc, pluie, café et ondes alpha pour se concentrer." },
      { property: "og:title", content: "Ambiance — Flow" },
      { property: "og:description", content: "Ambiances sonores de concentration." },
    ],
  }),
  component: Sounds,
});

const TRACKS = [
  { id: "white", name: "Bruit blanc", emoji: "🌫️" },
  { id: "brown", name: "Bruit brun", emoji: "🟤" },
  { id: "rain", name: "Pluie", emoji: "🌧️" },
  { id: "cafe", name: "Café", emoji: "☕" },
  { id: "alpha", name: "Ondes alpha", emoji: "🧠" },
] as const;

/** Renders a 30 s loopable WAV so playback goes through <audio> (lock-screen + Media Session friendly). */
function renderWav(kind: string): string {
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

const cache: Record<string, string> = {};

function Sounds() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [vol, setVol] = useState(0.6);
  const t = TRACKS[i];

  const play = (idx = i) => {
    const tr = TRACKS[idx];
    cache[tr.id] ??= renderWav(tr.id);
    if (!audio.current) { audio.current = new Audio(); audio.current.loop = true; }
    const a = audio.current;
    if (a.src !== cache[tr.id]) a.src = cache[tr.id];
    a.volume = vol;
    a.play().then(() => setPlaying(true)).catch(() => {});
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: tr.name, artist: "Flow · Ambiance", album: "Focus" });
    }
  };
  const pause = () => { audio.current?.pause(); setPlaying(false); };
  const go = (d: number) => { const n = (i + d + TRACKS.length) % TRACKS.length; setI(n); if (playing) play(n); };

  useEffect(() => { if (audio.current) audio.current.volume = vol; }, [vol]);
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.setActionHandler("play", () => play());
    navigator.mediaSession.setActionHandler("pause", pause);
    navigator.mediaSession.setActionHandler("previoustrack", () => go(-1));
    navigator.mediaSession.setActionHandler("nexttrack", () => go(1));
  });
  useEffect(() => () => audio.current?.pause(), []);

  return (
    <Page title="Ambiance" subtitle="Lecteur audio">
      <div className="surface flex flex-col items-center p-8">
        <div className={cn("grid size-40 place-items-center rounded-3xl bg-muted text-7xl transition-transform duration-700", playing && "scale-105")}>{t.emoji}</div>
        <p className="mt-6 text-xl font-semibold">{t.name}</p>
        <p className="text-sm text-muted-foreground">Boucle continue</p>
        <div className="mt-6 flex items-center gap-6">
          <button aria-label="Précédent" onClick={() => go(-1)}><SkipBack className="size-7" /></button>
          <button aria-label={playing ? "Pause" : "Lecture"} onClick={() => (playing ? pause() : play())} className="grid size-16 place-items-center rounded-full bg-primary text-primary-foreground">{playing ? <Pause className="size-7" /> : <Play className="size-7 translate-x-0.5" />}</button>
          <button aria-label="Suivant" onClick={() => go(1)}><SkipForward className="size-7" /></button>
        </div>
        <div className="mt-6 flex w-full max-w-xs items-center gap-3"><Volume2 className="size-4 text-muted-foreground" /><input type="range" min={0} max={1} step={0.01} value={vol} onChange={(e) => setVol(+e.target.value)} className="w-full accent-primary" /></div>
      </div>
      <Card title="Ambiances">
        <div className="grid grid-cols-2 gap-2">
          {TRACKS.map((x, k) => <button key={x.id} onClick={() => { setI(k); play(k); }} className={cn("rounded-xl p-3 text-left text-sm font-medium", k === i ? "tint-primary" : "bg-muted")}>{x.emoji} {x.name}</button>)}
        </div>
      </Card>
    </Page>
  );
}
