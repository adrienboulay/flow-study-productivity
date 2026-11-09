import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Plus, Check } from "lucide-react";
import { useFlow } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/focus")({
  validateSearch: (s: Record<string, unknown>): { m?: number } => ({ m: s['m'] ? Number(s['m']) : undefined }),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Focus — Flow" },
      { name: "description", content: "Pomodoro et mode examen, interface OLED sans distraction." },
      { property: "og:title", content: "Focus — Flow" },
      { property: "og:description", content: "Pomodoro et minuteur d'examen." },
    ],
  }),
  component: Focus,
});

const POMO = [10, 25, 60];
const EXAM = [30, 60, 90, 120];
const BREAK = 5 * 60;
const DEFAULT_CFG = { autoBreak: false, autoWork: false, alarmWork: true, alarmBreak: true, alarmExam: true };

/** Short triple beep via Web Audio — no asset needed, works offline. */
function beep(times = 3) {
  try {
    const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const AC = w.AudioContext ?? w.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    for (let i = 0; i < times; i++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.frequency.value = 880; o.type = "sine";
      const t0 = ctx.currentTime + i * 0.28;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.start(t0); o.stop(t0 + 0.24);
    }
    setTimeout(() => void ctx.close(), times * 280 + 500);
  } catch { /* noop */ }
}

const ITEM = 44;

/** Scrollable vertical wheel (scroll-snap) for picking a number. */
function Wheel({ value, max, step = 1, label, onChange }: { value: number; max: number; step?: number; label: string; onChange: (v: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const items = useMemo(() => Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step), [max, step]);
  useEffect(() => { const el = ref.current; if (el) el.scrollTop = (value / step) * ITEM; }, [value, step]);
  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const idx = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / ITEM)));
      const v = items[idx];
      el.scrollTo({ top: idx * ITEM, behavior: "smooth" });
      if (v !== value) onChange(v);
    }, 90);
  };
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative h-[176px] w-20 overflow-hidden">
        <div ref={ref} onScroll={onScroll} className="h-full snap-y snap-mandatory overflow-y-auto no-scrollbar" style={{ paddingTop: (176 - ITEM) / 2, paddingBottom: (176 - ITEM) / 2 }}>
          {items.map((v) => (
            <div key={v} style={{ height: ITEM }} className={cn("flex snap-center items-center justify-center text-2xl font-extralight tabular-nums transition-opacity", v === value ? "opacity-100" : "opacity-30")}>
              {String(v).padStart(2, "0")}
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-1 top-1/2 h-[44px] -translate-y-1/2 rounded-lg border border-current opacity-15" />
      </div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] opacity-50">{label}</p>
    </div>
  );
}

function Focus() {
  const { m } = Route.useSearch();
  const allTasks = useFlow((s) => s.tasks);
  const tasks = allTasks.filter((t) => t.status !== "done");
  const events = useFlow((s) => s.events);
  const link = useFlow((s) => s.focusLink);
  const cfg = useFlow((s) => s.focus) ?? DEFAULT_CFG;
  const set = useFlow((s) => s.set);
  const [mode, setMode] = useState<"pomo" | "exam">("pomo");
  const [countUp, setCountUp] = useState(false);
  const [total, setTotal] = useState((m ?? 25) * 60);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [left, setLeft] = useState(total);
  const [phase, setPhase] = useState<"work" | "break">("work");
  const [stealth, setStealth] = useState(false);
  const [finished, setFinished] = useState(false);
  const linked = link?.kind === "task" ? allTasks.find((t) => t.id === link.id) : events.find((e) => e.id === link?.id);
  const idle = useRef(0);

  // Timestamp-based ticking keeps time accurate when the tab is backgrounded.
  useEffect(() => {
    const t = setInterval(() => {
      if (countUp && startAt) setLeft(Math.floor((Date.now() - startAt) / 1000));
      else if (endAt) {
        const l = Math.max(0, Math.round((endAt - Date.now()) / 1000));
        setLeft(l);
        if (l === 0) {
          setEndAt(null);
          try { navigator.vibrate?.(300); } catch { /* noop */ }
          if (mode === "exam") {
            if (cfg.alarmExam) beep();
            setFinished(true);
          } else if (phase === "work") {
            if (cfg.alarmWork) beep();
            setPhase("break");
            setLeft(BREAK);
            if (cfg.autoBreak) setEndAt(Date.now() + BREAK * 1000);
            else setFinished(true);
          } else {
            if (cfg.alarmBreak) beep();
            setPhase("work");
            setLeft(total);
            if (cfg.autoWork) setEndAt(Date.now() + total * 1000);
          }
        }
      }
      idle.current++;
      setStealth(idle.current > 8);
    }, 1000);
    return () => clearInterval(t);
  }, [endAt, startAt, countUp, mode, phase, total, cfg]);

  const running = !!endAt || !!startAt;
  const wake = () => { idle.current = 0; setStealth(false); };
  const toggle = () => {
    wake();
    setFinished(false);
    if (running) { setEndAt(null); setStartAt(null); return; }
    if (countUp) setStartAt(Date.now() - left * 1000); else setEndAt(Date.now() + left * 1000);
  };
  const pick = (min: number) => { const v = Math.max(1, min); setTotal(v * 60); setLeft(countUp ? 0 : v * 60); setEndAt(null); setStartAt(null); setPhase("work"); setFinished(false); };
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const hh = Math.floor(left / 3600);
  const wheelH = Math.floor(total / 3600);
  const wheelM = Math.floor((total % 3600) / 60);

  if (finished) {
    return (
      <div onPointerDown={wake} className="focus-done fixed inset-0 z-40 flex flex-col items-center justify-center px-6 text-oled-foreground">
        <Check className="size-16" />
        <p className="mt-6 text-3xl font-semibold">{mode === "exam" ? "Examen terminé" : phase === "break" ? "Session terminée" : "Pause terminée"}</p>
        <p className="mt-2 text-sm opacity-70">{mode === "exam" ? "Prenez une vraie pause, vous l'avez mérité." : phase === "break" ? "Place à la récupération." : "Prêt à repartir ?"}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          {mode === "pomo" && phase === "break" && (
            <button onClick={() => { setFinished(false); setEndAt(Date.now() + BREAK * 1000); setLeft(BREAK); }} className="rounded-lg bg-oled-foreground px-5 py-3 text-sm font-semibold text-oled">Lancer la pause (5 min)</button>
          )}
          {mode === "pomo" && phase === "work" && (
            <button onClick={() => { setFinished(false); setEndAt(Date.now() + total * 1000); setLeft(total); }} className="rounded-lg bg-oled-foreground px-5 py-3 text-sm font-semibold text-oled">Reprendre le travail</button>
          )}
          <button onClick={() => { setFinished(false); setPhase("work"); setLeft(countUp ? 0 : total); }} className="rounded-lg border border-oled-foreground/30 px-5 py-3 text-sm font-semibold">Fermer</button>
        </div>
      </div>
    );
  }

  return (
    <div onPointerDown={wake} className={cn("fixed inset-0 z-40 flex flex-col items-center overflow-y-auto px-6 pt-8 pb-28 text-oled-foreground transition-colors duration-700", phase === "break" && mode === "pomo" ? "focus-break" : "bg-oled")}>
      <div className="my-auto flex w-full max-w-lg flex-col items-center py-4">
      <div className="mb-10 flex gap-1 rounded-lg bg-secondary/40 p-1 text-xs font-semibold">
        {(["pomo", "exam"] as const).map((x) => (
          <button key={x} onClick={() => { setMode(x); pick(x === "pomo" ? 25 : 60); }} className={cn("rounded-md px-4 py-1.5", mode === x ? "bg-secondary" : "opacity-50")}>{x === "pomo" ? "Pomodoro" : "Examen"}</button>
        ))}
      </div>
      <p className="mb-2 text-xs uppercase tracking-[0.3em] opacity-50">{mode === "pomo" ? (phase === "work" ? "Concentration" : "Pause") : countUp ? "Chrono" : "Compte à rebours"}</p>
      <p className="font-mono text-7xl font-extralight tabular-nums tracking-tight sm:text-8xl">
        {hh > 0 ? `${hh}:${String(Math.floor((left % 3600) / 60)).padStart(2, "0")}` : mm}:{stealth && running ? "--" : ss}
      </p>
      {linked && <p className="mt-4 max-w-full break-words text-center text-sm opacity-60">↳ {linked.title}</p>}
      <div className="mt-10 flex items-center gap-4">
        <button aria-label="Réinitialiser" onClick={() => pick(total / 60)} className="grid size-14 place-items-center rounded-full bg-secondary/40"><RotateCcw className="size-5" /></button>
        <button aria-label={running ? "Pause" : "Démarrer"} onClick={toggle} className="grid size-20 place-items-center rounded-full bg-oled-foreground text-oled">{running ? <Pause className="size-8" /> : <Play className="size-8 translate-x-0.5" />}</button>
        <button aria-label="+15 min" onClick={() => { if (endAt) setEndAt(endAt + 900000); else setLeft(left + 900); }} className="grid size-14 place-items-center rounded-full bg-secondary/40 text-xs font-semibold"><Plus className="size-4" />15</button>
      </div>
      {!running && !countUp && (
        <div className="mt-8 flex items-start gap-4">
          <Wheel label="heures" value={wheelH} max={4} onChange={(h) => pick(h * 60 + wheelM)} />
          <span className="mt-16 text-2xl font-extralight opacity-40">:</span>
          <Wheel label="minutes" value={wheelM} max={59} onChange={(min) => pick(wheelH * 60 + min)} />
        </div>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {(mode === "pomo" ? POMO : EXAM).map((x) => (
          <button key={x} onClick={() => pick(x)} className={cn("rounded-full px-4 py-1.5 text-xs font-semibold", total === x * 60 ? "bg-secondary" : "bg-secondary/30 opacity-70")}>{x >= 60 ? `${Math.floor(x / 60)}h${x % 60 ? x % 60 : ""}` : `${x} min`}</button>
        ))}
        {mode === "exam" && <button onClick={() => { setCountUp(!countUp); setLeft(countUp ? total : 0); setEndAt(null); setStartAt(null); }} className="rounded-full bg-secondary/30 px-4 py-1.5 text-xs font-semibold">{countUp ? "↓ Décompte" : "↑ Chrono"}</button>}
      </div>
      <select aria-label="Lier la session" value={link ? `${link.kind}:${link.id}` : ""} onChange={(e) => { const [kind, id] = e.target.value.split(":"); set({ focusLink: id && (kind === "task" || kind === "event") ? { kind, id } : null }); }} className="mt-6 w-full max-w-xs rounded-lg bg-secondary/30 px-4 py-2.5 text-sm outline-none">
        <option value="">Session libre</option>
        <optgroup label="Tâches">{tasks.map((t) => <option key={t.id} value={`task:${t.id}`}>{t.title}</option>)}</optgroup>
        <optgroup label="Agenda">{[...events].sort((a, b) => a.date.localeCompare(b.date)).map((e) => <option key={e.id} value={`event:${e.id}`}>{e.date} · {e.title}</option>)}</optgroup>
      </select>
      </div>
    </div>
  );
}
