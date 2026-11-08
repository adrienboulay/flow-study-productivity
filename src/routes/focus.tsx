import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Plus } from "lucide-react";
import { useFlow } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Btn } from "@/components/flow/ui";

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

function Focus() {
  const { m } = Route.useSearch();
  const allTasks = useFlow((s) => s.tasks);
  const tasks = allTasks.filter((t) => t.status !== "done");
  const events = useFlow((s) => s.events);
  const link = useFlow((s) => s.focusLink);
  const set = useFlow((s) => s.set);
  const [mode, setMode] = useState<"pomo" | "exam">("pomo");
  const [countUp, setCountUp] = useState(false);
  const [total, setTotal] = useState((m ?? 25) * 60);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [left, setLeft] = useState(total);
  const [phase, setPhase] = useState<"work" | "break">("work");
  const [stealth, setStealth] = useState(false);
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
          if (mode === "pomo") { const nx = phase === "work" ? "break" : "work"; setPhase(nx); const d = nx === "break" ? 5 * 60 : total; setLeft(d); }
          try { navigator.vibrate?.(300); } catch { /* noop */ }
        }
      }
      idle.current++;
      setStealth(idle.current > 8);
    }, 1000);
    return () => clearInterval(t);
  }, [endAt, startAt, countUp, mode, phase, total]);

  const running = !!endAt || !!startAt;
  const wake = () => { idle.current = 0; setStealth(false); };
  const toggle = () => {
    wake();
    if (running) { setEndAt(null); setStartAt(null); if (countUp) setLeft(left); return; }
    if (countUp) setStartAt(Date.now() - left * 1000); else setEndAt(Date.now() + left * 1000);
  };
  const pick = (min: number) => { setTotal(min * 60); setLeft(countUp ? 0 : min * 60); setEndAt(null); setStartAt(null); setPhase("work"); };
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const hh = Math.floor(left / 3600);

  return (
    <div onPointerDown={wake} className="fixed inset-0 z-40 flex flex-col items-center overflow-y-auto bg-oled px-6 pt-8 pb-28 text-oled-foreground">
      <div className="my-auto flex w-full max-w-lg flex-col items-center py-4">
      <div className="mb-10 flex gap-1 rounded-xl bg-secondary/40 p-1 text-xs font-semibold">
        {(["pomo", "exam"] as const).map((x) => (
          <button key={x} onClick={() => { setMode(x); pick(x === "pomo" ? 25 : 60); }} className={cn("rounded-lg px-4 py-1.5", mode === x ? "bg-secondary" : "opacity-50")}>{x === "pomo" ? "Pomodoro" : "Examen"}</button>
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
      <div className="mt-10 flex flex-wrap justify-center gap-2">
        {(mode === "pomo" ? POMO : EXAM).map((x) => (
          <button key={x} onClick={() => pick(x)} className={cn("rounded-full px-4 py-1.5 text-xs font-semibold", total === x * 60 ? "bg-secondary" : "bg-secondary/30 opacity-70")}>{x >= 60 ? `${Math.floor(x / 60)}h${x % 60 ? x % 60 : ""}` : `${x} min`}</button>
        ))}
        <input type="number" min={1} placeholder="min" onChange={(e) => +e.target.value > 0 && pick(+e.target.value)} className="w-16 rounded-full bg-secondary/30 px-3 py-1.5 text-center text-xs outline-none" />
        {mode === "exam" && <button onClick={() => { setCountUp(!countUp); setLeft(countUp ? total : 0); setEndAt(null); setStartAt(null); }} className="rounded-full bg-secondary/30 px-4 py-1.5 text-xs font-semibold">{countUp ? "↓ Décompte" : "↑ Chrono"}</button>}
      </div>
      <select aria-label="Lier la session" value={link ? `${link.kind}:${link.id}` : ""} onChange={(e) => { const [kind, id] = e.target.value.split(":"); set({ focusLink: id && (kind === "task" || kind === "event") ? { kind, id } : null }); }} className="mt-6 w-full max-w-xs rounded-xl bg-secondary/30 px-4 py-2.5 text-sm outline-none">
        <option value="">Session libre</option>
        <optgroup label="Tâches">{tasks.map((t) => <option key={t.id} value={`task:${t.id}`}>{t.title}</option>)}</optgroup>
        <optgroup label="Agenda">{[...events].sort((a, b) => a.date.localeCompare(b.date)).map((e) => <option key={e.id} value={`event:${e.id}`}>{e.date} · {e.title}</option>)}</optgroup>
      </select>
      </div>
    </div>
  );
}
