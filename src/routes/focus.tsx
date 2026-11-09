import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Plus, Check } from "lucide-react";
import { useFlow } from "@/lib/store";
import { initialTimer, timerSeconds, toggleTimer, type FocusTimer } from "@/lib/focus-timer";
import { Btn } from "@/components/flow/ui";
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

const ITEM = 44;

/** Scrollable vertical wheel (scroll-snap) for picking a number. */
function Wheel({ value, max, step = 1, label, onChange }: { value: number; max: number; step?: number; label: string; onChange: (v: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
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
  const set = useFlow((s) => s.set);
  const timerState = useFlow((s) => s.timer);
  const { mode, countUp, total, endAt, startAt, phase, finished } = timerState;
  const update = (patch: Partial<FocusTimer>) => set((s) => ({ timer: { ...s.timer, ...patch } }));
  const [now, setNow] = useState(Date.now());
  const left = timerSeconds(timerState, now);
  useEffect(() => {
    if (m && Number.isFinite(m) && m > 0 && useFlow.getState().timer.endAt === null && useFlow.getState().timer.startAt === null && useFlow.getState().timer.left === useFlow.getState().timer.total && !useFlow.getState().timer.finished) {
      set({ timer: initialTimer(Math.min(299, m)) });
    }
  }, [m, set]);
  const [stealth, setStealth] = useState(false);
  const linked = link?.kind === "task" ? allTasks.find((t) => t.id === link.id) : events.find((e) => e.id === link?.id);
  const idle = useRef(0);

  useEffect(() => {
    const tick = () => { setNow(Date.now()); idle.current++; setStealth(idle.current > 32); };
    const interval = setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", tick); };
  }, []);
  const running = endAt !== null || startAt !== null;
  const wake = () => { idle.current = 0; setStealth(false); };
  const toggle = () => { wake(); set({ timer: toggleTimer(useFlow.getState().timer, Date.now()) }); setNow(Date.now()); };
  const pick = (min: number, nextMode = mode) => {
    const seconds = Math.max(1, min) * 60;
    update({ mode: nextMode, total: seconds, left: countUp ? 0 : seconds, endAt: null, startAt: null, phase: "work", finished: false });
  };
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const hh = Math.floor(left / 3600);
  const wheelH = Math.floor(total / 3600);
  const wheelM = Math.floor((total % 3600) / 60);

  if (finished) {
    return (
      <div onPointerDown={wake} className={cn(mode === "exam" ? "focus-done" : "focus-break", "fixed inset-0 z-40 flex flex-col items-center justify-center px-6 pb-40 text-oled-foreground")}>
        <Check className="size-16" />
        <p className="mt-6 text-3xl font-semibold">{mode === "exam" ? "Examen terminé" : phase === "break" ? "Session terminée" : "Pause terminée"}</p>
        <p className="mt-2 text-sm opacity-70">{mode === "exam" ? "Prenez une vraie pause, vous l'avez mérité." : phase === "break" ? "Place à la récupération." : "Prêt à repartir ?"}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          {mode === "pomo" && phase === "break" && (
            <Btn variant="ghost" onClick={() => { update({ finished: false, endAt: Date.now() + BREAK * 1000, left: BREAK }); }} className="rounded-lg bg-oled-foreground px-5 py-3 text-sm font-semibold text-oled">Lancer la pause (5 min)</Btn>
          )}
          {mode === "pomo" && phase === "work" && (
            <Btn variant="ghost" onClick={() => { update({ finished: false, endAt: Date.now() + total * 1000, left: total }); }} className="rounded-lg bg-oled-foreground px-5 py-3 text-sm font-semibold text-oled">Reprendre le travail</Btn>
          )}
          <Btn variant="ghost" onClick={() => { update({ finished: false, phase: "work", left: countUp ? 0 : total, endAt: null, startAt: null }); }} className="rounded-lg border border-oled-foreground/30 px-5 py-3 text-sm font-semibold">Fermer</Btn>
        </div>
      </div>
    );
  }

  return (
    <div onPointerDown={wake} className={cn("fixed inset-0 z-40 flex flex-col items-center overflow-y-auto px-6 pt-8 pb-44 text-oled-foreground transition-colors duration-700", phase === "break" && mode === "pomo" ? "focus-break" : "bg-oled")}>
      <div className="my-auto flex w-full max-w-lg flex-col items-center py-4">
      <div className="mb-10 flex gap-1 rounded-lg bg-secondary/40 p-1 text-xs font-semibold">
        {(["pomo", "exam"] as const).map((x) => (
          <Btn variant="ghost" key={x} onClick={() => { pick(x === "pomo" ? 25 : 60, x); }} className={cn("rounded-md px-4 py-1.5", mode === x ? "bg-secondary" : "opacity-50")}>{x === "pomo" ? "Pomodoro" : "Examen"}</Btn>
        ))}
      </div>
      <p className="mb-2 text-xs uppercase tracking-[0.3em] opacity-50">{mode === "pomo" ? (phase === "work" ? "Concentration" : "Pause") : countUp ? "Chrono" : "Compte à rebours"}</p>
      <p className="font-mono text-7xl font-extralight tabular-nums tracking-tight sm:text-8xl">
        {hh > 0 ? `${hh}:${String(Math.floor((left % 3600) / 60)).padStart(2, "0")}` : mm}:{stealth && running ? "--" : ss}
      </p>
      {linked && <p className="mt-4 max-w-full break-words text-center text-sm opacity-60">↳ {linked.title}</p>}
      <div className="mt-10 flex items-center gap-4">
        <Btn variant="ghost" aria-label="Réinitialiser" onClick={() => pick(total / 60)} className="grid size-14 place-items-center rounded-full bg-secondary/40"><RotateCcw className="size-5" /></Btn>
        <Btn variant="ghost" aria-label={running ? "Pause" : "Démarrer"} onClick={toggle} className="grid size-20 place-items-center rounded-full bg-oled-foreground text-oled">{running ? <Pause className="size-8" /> : <Play className="size-8 translate-x-0.5" />}</Btn>
        <Btn variant="ghost" aria-label="+15 min" onClick={() => { if (endAt !== null) update({ endAt: endAt + 900000 }); else if (!countUp) update({ left: left + 900 }); }} className="grid size-14 place-items-center rounded-full bg-secondary/40 text-xs font-semibold"><Plus className="size-4" />15</Btn>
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
          <Btn variant="ghost" key={x} onClick={() => pick(x)} className={cn("rounded-full px-4 py-1.5 text-xs font-semibold", total === x * 60 ? "bg-secondary" : "bg-secondary/30 opacity-70")}>{x >= 60 ? `${Math.floor(x / 60)}h${x % 60 ? x % 60 : ""}` : `${x} min`}</Btn>
        ))}
        {mode === "exam" && <Btn variant="ghost" onClick={() => { update({ countUp: !countUp, left: countUp ? total : 0, endAt: null, startAt: null }); }} className="rounded-full bg-secondary/30 px-4 py-1.5 text-xs font-semibold">{countUp ? "↓ Décompte" : "↑ Chrono"}</Btn>}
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
