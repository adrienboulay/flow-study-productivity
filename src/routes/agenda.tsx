import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Plus, Link2, X, Cake, ChevronLeft, ChevronRight } from "lucide-react";
import { Page, Card, Btn, Input, Segmented, Pill } from "@/components/flow/ui";
import { useFlow, uid, todayKey, fmtH, type CalEvent } from "@/lib/store";
import { relativeDay } from "@/lib/insights";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Agenda — Flow" },
      { name: "description", content: "Calendrier jour, 3 jours et semaine avec trajets campus." },
      { property: "og:title", content: "Agenda — Flow" },
      { property: "og:description", content: "Calendrier et trajets intelligents." },
    ],
  }),
  component: Agenda,
});

const H0 = 7, H1 = 23, PX = 48;
const kindStyle: Record<CalEvent["kind"], string> = { course: "tint-uni", campus: "tint-success", event: "tint-primary", birthday: "tint-warning" };
const CAMPUS = ["BU Dauphine", "Crous Dauphine", "Sport Dauphine"];

function Agenda() {
  const s = useFlow();
  const [view, setView] = useState<"1" | "3" | "7">("3");
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<CalEvent["kind"]>("event");
  const [commute, setCommute] = useState(0);
  const [rt, setRt] = useState(true);
  const [ical, setIcal] = useState("");
  const [bday, setBday] = useState<CalEvent | null>(null);
  const [anchor, setAnchor] = useState(() => todayKey());
  const days = Array.from({ length: +view }, (_, i) => { const d = new Date(`${anchor}T12:00:00`); d.setDate(d.getDate() + i); return todayKey(d); });
  const shift = (n: number) => { const d = new Date(`${anchor}T12:00:00`); d.setDate(d.getDate() + n * +view); setAnchor(todayKey(d)); };
  const [evDate, setEvDate] = useState("");
  const [evStart, setEvStart] = useState("09:00");
  const [evEnd, setEvEnd] = useState("10:00");
  const toH = (t: string) => { const [h, m] = t.split(":").map(Number); return (h ?? 9) + (m ?? 0) / 60; };
  const monthLabel = new Date(`${anchor}T12:00:00`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  const add = (t = title, k = kind) => {
    if (!t.trim()) return;
    const start = Math.max(0, toH(evStart)), end = Math.max(start + 0.25, toH(evEnd));
    const date = evDate || anchor;
    s.set((st) => ({ events: [...st.events, { id: uid(), title: t, date, start, end, kind: k, commute: commute || undefined, roundTrip: rt }] }));
    setAnchor(date);
    setTitle("");
    setAdding(false);
  };
  const importIcal = async () => {
    try {
      const txt = await (await fetch(ical)).text();
      const evs: CalEvent[] = [];
      txt.split("BEGIN:VEVENT").slice(1).forEach((b) => {
        const g = (k: string) => b.match(new RegExp(`${k}[^:]*:(.+)`))?.[1]?.trim();
        const st = g("DTSTART"), en = g("DTEND");
        if (!st) return;
        const p = (x: string) => +x.slice(9, 11) + +x.slice(11, 13) / 60;
        evs.push({ id: uid(), title: g("SUMMARY") ?? "Événement", date: `${st.slice(0, 4)}-${st.slice(4, 6)}-${st.slice(6, 8)}`, start: p(st) || 9, end: en ? p(en) || 10 : 10, kind: "course" });
      });
      s.set((x) => ({ events: [...x.events, ...evs] }));
      alert(`${evs.length} événements importés`);
    } catch { alert("Impossible de lire ce flux (le serveur doit autoriser l'accès)."); }
  };

  return (
    <Page title="Agenda" subtitle="Calendrier" action={<Btn onClick={() => setAdding(!adding)} aria-label="Nouvel événement"><Plus className="size-4" /></Btn>}>
      {adding && (
        <Card title="Nouvel événement">
          <div className="space-y-2">
            <Input placeholder="Titre de l'événement" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} autoFocus />
            <div className="flex flex-wrap gap-2">
              {(["event", "course", "birthday"] as const).map((k) => <button key={k} onClick={() => setKind(k)}><Pill tone={kind === k ? "primary" : "muted"}>{{ event: "Événement", course: "Cours", birthday: "Anniversaire" }[k]}</Pill></button>)}
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <label className="col-span-3 space-y-1"><span className="text-muted-foreground">Date</span><Input type="date" value={evDate || anchor} onChange={(e) => setEvDate(e.target.value)} /></label>
              <label className="space-y-1"><span className="text-muted-foreground">Début</span><Input type="time" value={evStart} onChange={(e) => setEvStart(e.target.value)} /></label>
              <label className="space-y-1"><span className="text-muted-foreground">Fin</span><Input type="time" value={evEnd} onChange={(e) => setEvEnd(e.target.value)} /></label>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Trajet</span>
              <Input type="number" min={0} inputMode="numeric" placeholder="0" className="w-20" value={commute || ""} onChange={(e) => setCommute(Math.max(0, +e.target.value || 0))} />min
              <label className="ml-auto flex items-center gap-2"><input type="checkbox" checked={rt} onChange={(e) => setRt(e.target.checked)} className="accent-primary" />Aller-retour</label>
            </div>
            <Btn className="w-full" onClick={() => add()}><Plus className="size-4" />Ajouter</Btn>
            <div className="flex flex-wrap gap-2 pt-2">
              {CAMPUS.map((c) => <Btn key={c} variant="soft" className="h-8 text-xs" onClick={() => add(c, "campus")}>{c}</Btn>)}
            </div>
          </div>
        </Card>
      )}
      <Segmented value={view} onChange={setView} options={[{ v: "1", l: "Jour" }, { v: "3", l: "3 jours" }, { v: "7", l: "Semaine" }]} />
      <div className="flex items-center gap-2">
        <Btn variant="soft" className="h-8 px-2" aria-label="Période précédente" onClick={() => shift(-1)}><ChevronLeft className="size-4" /></Btn>
        <Btn variant="soft" className="h-8 text-xs" onClick={() => setAnchor(todayKey())}>Aujourd'hui</Btn>
        <Btn variant="soft" className="h-8 px-2" aria-label="Période suivante" onClick={() => shift(1)}><ChevronRight className="size-4" /></Btn>
        <span className="flex-1 truncate text-center text-sm font-semibold capitalize">{monthLabel}</span>
        <Input type="date" aria-label="Aller à la date" className="h-8 w-36 text-xs" value={anchor} onChange={(e) => e.target.value && setAnchor(e.target.value)} />
      </div>
      <div className="surface overflow-hidden">
        <div className="flex border-b">
          <div className="w-10 shrink-0" />
          {days.map((d) => {
            const bdays = s.events.filter((e) => e.kind === "birthday" && e.date.slice(5) === d.slice(5));
            return (
              <div key={d} className="min-w-0 flex-1 py-2 text-center">
                <p className="text-[11px] font-semibold text-muted-foreground">{new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })}</p>
                <p className="text-[9px] text-muted-foreground/70">{relativeDay(d)}</p>
                {bdays.map((b) => (
                  <button key={b.id} onClick={() => setBday(b)} className="tint-warning mx-auto mt-1 flex max-w-full items-center gap-0.5 truncate rounded px-1 py-0.5 text-[9px] font-semibold">
                    <Cake className="size-2.5 shrink-0" /><span className="truncate">{b.title}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
        <div className="relative flex max-h-[60vh] overflow-y-auto">
          <div className="w-10 shrink-0">
            {Array.from({ length: H1 - H0 }, (_, i) => <div key={i} style={{ height: PX }} className="pr-1 text-right text-[10px] text-muted-foreground">{H0 + i}h</div>)}
          </div>
          {days.map((d) => <DayCol key={d} date={d} />)}
        </div>
      </div>
      {bday && (
        <Card title="Anniversaire" icon={<Cake className="size-4" />} right={<button aria-label="Fermer" onClick={() => setBday(null)}><X className="size-4" /></button>}>
          <p className="text-sm font-semibold">🎂 {bday.title}</p>
          <p className="mt-1 text-xs text-muted-foreground">{new Date(`${bday.date}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} · revient chaque année</p>
          <Btn variant="ghost" className="mt-3 h-8 text-xs" onClick={() => { s.set((st) => ({ events: st.events.filter((x) => x.id !== bday.id) })); setBday(null); }}><X className="size-3.5" />Supprimer</Btn>
        </Card>
      )}
      <Card title="Flux iCal externe" icon={<Link2 className="size-4" />}>
        <div className="flex gap-2"><Input placeholder="https://…/calendar.ics" value={ical} onChange={(e) => setIcal(e.target.value)} /><Btn onClick={importIcal}>Importer</Btn></div>
      </Card>
    </Page>
  );
}

function DayCol({ date }: { date: string }) {
  const s = useFlow();
  const evs = s.events.filter((e) => e.date === date && e.kind !== "birthday");
  const colRef = useRef<HTMLDivElement>(null);
  const [edit, setEdit] = useState<CalEvent | null>(null);
  const drag = (e: React.PointerEvent, ev: CalEvent, resize: boolean) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    const y0 = e.clientY, s0 = ev.start, e0 = ev.end;
    let proposed = { ...ev };
    const x0 = e.clientX;
    let hold: ReturnType<typeof setTimeout> | undefined = resize ? undefined : setTimeout(() => {
      cleanup(); s.set((st) => ({ events: st.events.map((x) => x.id === ev.id ? ev : x) })); navigator.vibrate?.(15); setEdit(ev);
    }, 1000);
    const move = (m: PointerEvent) => {
      if (hold && Math.hypot(m.clientX - x0, m.clientY - y0) < 6) return;
      if (hold) { clearTimeout(hold); hold = undefined; }
      const dh = Math.round(((m.clientY - y0) / PX) * 4) / 4;
      const day = document.elementFromPoint(m.clientX, m.clientY)?.closest<HTMLElement>("[data-calendar-date]")?.dataset['calendarDate'];
      const start = Math.max(H0, Math.min(H1 - (e0 - s0), s0 + dh));
      proposed = resize ? { ...ev, end: Math.min(H1, Math.max(s0 + 0.25, e0 + dh)) } : { ...ev, date: day ?? proposed.date, start, end: start + (e0 - s0) };
      s.set((st) => ({ events: st.events.map((x) => x.id === ev.id ? proposed : x) }));
    };
    const cleanup = () => { if (hold) clearTimeout(hold); hold = undefined; window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", cancel); if (target.hasPointerCapture(e.pointerId)) target.releasePointerCapture(e.pointerId); };
    const up = () => { cleanup(); };
    const cancel = () => { s.set((st) => ({ events: st.events.map((x) => x.id === ev.id ? ev : x) })); cleanup(); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
  };
  return (
    <div ref={colRef} data-calendar-date={date} aria-label={`Journée ${date}`} className="relative min-w-0 flex-1 border-l" style={{ height: (H1 - H0) * PX }}>
      {Array.from({ length: H1 - H0 }, (_, i) => <div key={i} style={{ top: i * PX }} className="absolute inset-x-0 border-t border-border/50" />)}
      {evs.map((ev) => (
        <div key={ev.id}>
          {ev.commute ? <div aria-label="Trajet aller" className="pointer-events-none absolute inset-x-1 overflow-hidden rounded-md border border-dashed border-warning/60 bg-warning/15 px-1 text-[9px] font-medium text-warning" style={{ top: (ev.start - H0 - ev.commute / 60) * PX, height: (ev.commute / 60) * PX }}>Aller · {ev.commute} min</div> : null}
          {ev.commute && ev.roundTrip ? <div aria-label="Trajet retour" className="pointer-events-none absolute inset-x-1 overflow-hidden rounded-md border border-dashed border-warning/60 bg-warning/15 px-1 text-[9px] font-medium text-warning" style={{ top: (ev.end - H0) * PX, height: (ev.commute / 60) * PX }}>Retour · {ev.commute} min</div> : null}
          <div onPointerDown={(e) => drag(e, ev, false)} onDoubleClick={() => s.set((st) => ({ events: st.events.filter((x) => x.id !== ev.id) }))}
            className={cn("group absolute inset-x-1 touch-none select-none overflow-hidden rounded-md px-1.5 py-1 text-[11px] font-semibold", kindStyle[ev.kind])}
            style={{ top: (ev.start - H0) * PX, height: (ev.end - ev.start) * PX }}>
            <span className="block break-words pr-4">{ev.title}</span><div className="data font-normal opacity-70">{fmtH(ev.start)}</div>
            <Btn variant="ghost"
              aria-label={`Supprimer ${ev.title}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); s.set((st) => ({ events: st.events.filter((x) => x.id !== ev.id) })); }}
              className="absolute right-0.5 top-0.5 grid size-4 place-items-center rounded-sm bg-background/40 p-0 opacity-70 transition hover:opacity-100"
            ><X className="size-3" /></Btn>
            <div onPointerDown={(e) => drag(e, ev, true)} className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize" />
          </div>
        </div>
      ))}
      {edit && <EditEvent ev={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

const hhmm = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;
function EditEvent({ ev, onClose }: { ev: CalEvent; onClose: () => void }) {
  const s = useFlow();
  const [d, setD] = useState({ title: ev.title, date: ev.date, start: hhmm(ev.start), end: hhmm(ev.end), kind: ev.kind, commute: ev.commute ?? 0, roundTrip: ev.roundTrip ?? true });
  const toH = (t: string) => { const [h, m] = t.split(":").map(Number); return (h ?? 0) + (m ?? 0) / 60; };
  const save = () => {
    const start = toH(d.start); const end = Math.max(start + 0.25, toH(d.end));
    s.set((st) => ({ events: st.events.map((x) => x.id === ev.id ? { ...x, title: d.title.trim() || x.title, date: d.date, start, end, kind: d.kind, commute: d.commute || undefined, roundTrip: d.roundTrip } : x) }));
    onClose();
  };
  return (
    <div className="fixed inset-0 z-[100] grid place-items-end overflow-y-auto bg-background/70 p-3 pb-[calc(env(safe-area-inset-bottom)+5.5rem)] sm:place-items-center" onPointerDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-label="Modifier l'événement" className="surface max-h-full w-full max-w-md space-y-3 overflow-y-auto p-4 text-sm">
        <div className="flex items-center justify-between"><h2 className="font-display text-base font-semibold">Modifier l'événement</h2><Btn variant="ghost" aria-label="Fermer" onClick={onClose}><X className="size-4" /></Btn></div>
        <Input aria-label="Titre" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
        <div className="grid grid-cols-3 gap-2">
          <label className="col-span-3 space-y-1"><span className="text-muted-foreground">Date</span><Input type="date" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} /></label>
          <label className="space-y-1"><span className="text-muted-foreground">Début</span><Input type="time" value={d.start} onChange={(e) => setD({ ...d, start: e.target.value })} /></label>
          <label className="space-y-1"><span className="text-muted-foreground">Fin</span><Input type="time" value={d.end} onChange={(e) => setD({ ...d, end: e.target.value })} /></label>
          <label className="space-y-1"><span className="text-muted-foreground">Trajet (min)</span><Input type="number" min={0} inputMode="numeric" placeholder="0" value={d.commute || ""} onChange={(e) => setD({ ...d, commute: Math.max(0, +e.target.value || 0) })} /></label>
        </div>
        <select aria-label="Type" value={d.kind} onChange={(e) => setD({ ...d, kind: e.target.value as CalEvent["kind"] })} className="h-10 w-full rounded-lg bg-muted px-3"><option value="course">Cours</option><option value="campus">Campus</option><option value="event">Événement</option><option value="birthday">Anniversaire</option></select>
        <label className="flex items-center gap-2"><input type="checkbox" className="accent-primary" checked={d.roundTrip} onChange={(e) => setD({ ...d, roundTrip: e.target.checked })} />Trajet aller-retour</label>
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="soft" onClick={() => { s.set((st) => ({ events: st.events.filter((x) => x.id !== ev.id) })); onClose(); }}>Supprimer</Btn>
          <Btn onClick={save}>Enregistrer</Btn>
        </div>
      </div>
    </div>
  );
}
