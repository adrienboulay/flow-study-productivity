import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward, Volume2, Headphones } from "lucide-react";
import { Link, useLocation } from "@tanstack/react-router";
import { useFlow } from "@/lib/store";
import { renderWav, TRACKS } from "@/lib/ambient-audio";
import { Page, Btn } from "./ui";
import { cn } from "@/lib/utils";

export function AmbientPlayer() {
  const { pathname } = useLocation();
  const visible = pathname === "/sounds";
  const settings = useFlow((s) => s.audio);
  const set = useFlow((s) => s.set);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const audio = useRef<HTMLAudioElement | null>(null);
  const context = useRef<AudioContext | null>(null);
  const gain = useRef<GainNode | null>(null);
  const cache = useRef<Record<string, string>>({});
  const current = useRef(settings);
  current.current = settings;
  const track = TRACKS[settings.track] ?? TRACKS[0];

  const play = useCallback(async (idx = current.current.track) => {
    const a = audio.current;
    const tr = TRACKS[idx];
    if (!a || !tr) return;
    setError("");
    cache.current[tr.id] ??= renderWav(tr.id);
    if (a.src !== cache.current[tr.id]) a.src = cache.current[tr.id];
    try {
      if (!context.current) {
        const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
        const AC = w.AudioContext ?? w.webkitAudioContext;
        if (AC) {
          const ctx = new AC(); context.current = ctx;
          const source = ctx.createMediaElementSource(a);
          const node = ctx.createGain(); gain.current = node;
          source.connect(node); node.connect(ctx.destination);
        }
      }
      if (gain.current && context.current) {
        a.volume = 1;
        gain.current.gain.setTargetAtTime(current.current.volume, context.current.currentTime, 0.02);
        await context.current.resume();
      } else a.volume = current.current.volume;
      await a.play();
      if ("mediaSession" in navigator && typeof MediaMetadata !== "undefined") navigator.mediaSession.metadata = new MediaMetadata({ title: tr.name, artist: "Flow · Ambiance", album: "Concentration" });
    } catch { setError("La lecture a été interrompue. Touchez Lecture pour reprendre."); }
  }, []);
  const pause = useCallback(() => { audio.current?.pause(); }, []);
  const go = useCallback((direction: number) => {
    const idx = (current.current.track + direction + TRACKS.length) % TRACKS.length;
    set((s) => ({ audio: { ...s.audio, track: idx } }));
    void play(idx);
  }, [play, set]);
  useEffect(() => {
    if (gain.current && context.current) gain.current.gain.setTargetAtTime(settings.volume, context.current.currentTime, 0.02);
    else if (audio.current) audio.current.volume = settings.volume;
  }, [settings.volume]);
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const handlers = { play: () => void play(), pause, previoustrack: () => go(-1), nexttrack: () => go(1), stop: pause };
    for (const [action, handler] of Object.entries(handlers)) { try { navigator.mediaSession.setActionHandler(action as MediaSessionAction, handler); } catch { /* Optional browser support. */ } }
    return () => { for (const action of Object.keys(handlers)) { try { navigator.mediaSession.setActionHandler(action as MediaSessionAction, null); } catch { /* Optional. */ } } };
  }, [play, pause, go]);
  useEffect(() => { if ("mediaSession" in navigator) navigator.mediaSession.playbackState = playing ? "playing" : "paused"; }, [playing]);
  useEffect(() => () => { audio.current?.pause(); void context.current?.close(); Object.values(cache.current).forEach(URL.revokeObjectURL); }, []);
  return <>
    <audio ref={audio} loop playsInline preload="none" aria-label="Audio d’ambiance" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => { setPlaying(false); setError("Audio indisponible. Réessayez la lecture."); }} />
    {visible && <Page title="Ambiance" subtitle="Lecteur audio">
      <section className="flex flex-col items-center border-b py-8">
        <div className={cn("tint-feynman grid size-36 place-items-center rounded-lg text-7xl transition-transform duration-700", playing && "scale-105")}>{track.emoji}</div>
        <p className="mt-6 text-xl font-semibold">{track.name}</p>
        <p className="mt-1 text-xs text-muted-foreground">{playing ? "Lecture en cours" : "En pause"}</p>
        <div className="mt-6 flex items-center gap-5">
          <Btn variant="ghost" aria-label="Précédent" title="Ambiance précédente" className="size-12 px-0" onClick={() => go(-1)}><SkipBack className="size-6" /></Btn>
          <Btn aria-label={playing ? "Pause" : "Lecture"} className="size-16 rounded-full px-0" onClick={() => playing ? pause() : void play()}>{playing ? <Pause className="size-7" /> : <Play className="size-7" />}</Btn>
          <Btn variant="ghost" aria-label="Suivant" title="Ambiance suivante" className="size-12 px-0" onClick={() => go(1)}><SkipForward className="size-6" /></Btn>
        </div>
        <div className="mt-6 flex w-full max-w-xs items-center gap-3"><Volume2 className="size-4 text-feynman" /><input aria-label="Volume d’ambiance" type="range" min={0} max={1} step={0.01} value={settings.volume} onChange={(e) => set((s) => ({ audio: { ...s.audio, volume: Number(e.target.value) } }))} className="w-full accent-feynman" /><span className="w-10 text-xs tabular-nums text-muted-foreground">{Math.round(settings.volume * 100)}%</span></div>
        {error && <p role="alert" className="mt-4 text-sm text-warning">{error}</p>}
      </section>
      <section><h2 className="mb-3 flex items-center gap-2 text-sm font-semibold"><Headphones className="size-4 text-feynman" />Ambiances</h2><div className="grid grid-cols-2 gap-2">{TRACKS.map((t, i) => <Btn key={t.id} variant="ghost" className={cn("h-auto justify-start py-4", i === settings.track ? "tint-feynman ring-1 ring-feynman/30" : "bg-muted")} onClick={() => { set((s) => ({ audio: { ...s.audio, track: i } })); void play(i); }}>{t.emoji}<span>{t.name}</span></Btn>)}</div></section>
    </Page>}
    {!visible && playing && <aside aria-label="Mini-lecteur d’ambiance" className="floating-surface fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-50 border-y px-4 py-2">
      <div className="mx-auto flex max-w-2xl items-center gap-3">
        <Link to="/sounds" className="flex min-w-0 flex-1 items-center gap-2 text-sm"><Headphones className="size-4 shrink-0 text-feynman" /><span className="truncate">{track.name}</span></Link>
        <input aria-label="Volume du mini-lecteur" type="range" min={0} max={1} step={0.01} value={settings.volume} onChange={(e) => set((s) => ({ audio: { ...s.audio, volume: Number(e.target.value) } }))} className="w-20 accent-feynman sm:w-32" />
        <Btn variant="ghost" aria-label="Ambiance suivante" title="Ambiance suivante" className="size-9 p-0" onClick={() => go(1)}><SkipForward className="size-4" /></Btn>
        <Btn variant="soft" aria-label="Mettre l’ambiance en pause" title="Pause" className="size-9 p-0" onClick={pause}><Pause className="size-4" /></Btn>
      </div>
    </aside>}
  </>;
}