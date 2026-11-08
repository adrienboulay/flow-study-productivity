import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Plus, Link2 } from "lucide-react";
import { Page, Card, Btn, Input, Segmented, Pill } from "@/components/flow/ui";
import { useFlow, uid, todayKey, fmtH, type CalEvent } from "@/lib/store";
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
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<CalEvent["kind"]>("event");
  const [commute, setCommute] = useState(0);
  const [rt, setRt] = useState(true);
  const [ical, setIcal] = useState("");
  const days = Array.from({ length: +view }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return todayKey(d); });

  const add = (t = title, k = kind) => {
    if (!t.trim()) return;
    const h = Math.max(H0, new Date().getHours() + 1);
    s.set((st) => ({ events: [...st.events, { id: uid(), title: t, date: days[0], start: h, end: h + 1, kind: k, commute: commute || undefined, roundTrip: rt }] }));
    setTitle("");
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
    <Page title="Agenda" subtitle="Calendrier">
      <Segmented value={view} onChange={setView} options={[{ v: "1", l: "Jour" }, { v: "3", l: "3 jours" }, { v: "7", l: "Semaine" }]} />
      <div className="surface overflow-hidden">
        <div className="flex border-b">
          <div className="w-10 shrink-0" />
          {days.map((d) => <div key={d} className="flex-1 py-2 text-center text-[11px] font-semibold text-muted-foreground">{new Date(d).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })}</div>)}
        </div>
        <div className="relative flex max-h-[60vh] overflow-y-auto">
          <div className="w-10 shrink-0">
            {Array.from({ length: H1 - H0 }, (_, i) => <div key={i} style={{ height: PX }} className="pr-1 text-right text-[10px] text-muted-foreground">{H0 + i}h</div>)}
          </div>
          {days.map((d) => <DayCol key={d} date={d} />)}
        </div>
      </div>
      <Card title="Ajouter">
        <div className="space-y-2">
          <Input placeholder="Titre de l'événement" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            {(["event", "course", "birthday"] as const).map((k) => <button key={k} onClick={() => setKind(k)}><Pill tone={kind === k ? "primary" : "muted"}>{{ event: "Événement", course: "Cours", birthday: "Anniversaire" }[k]}</Pill></button>)}
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Trajet</span>
            <Input type="number" className="w-20" value={commute} onChange={(e) => setCommute(+e.target.value)} />min
            <label className="ml-auto flex items-center gap-2"><input type="checkbox" checked={rt} onChange={(e) => setRt(e.target.checked)} className="accent-primary" />Aller-retour</label>
          </div>
          <Btn className="w-full" onClick={() => add()}><Plus className="size-4" />Ajouter</Btn>
          <div className="flex flex-wrap gap-2 pt-2">
            {CAMPUS.map((c) => <Btn key={c} variant="soft" className="h-8 text-xs" onClick={() => add(c, "campus")}>{c}</Btn>)}
          </div>
        </div>
      </Card>
      <Card title="Flux iCal externe" icon={<Link2 className="size-4" />}>
        <div className="flex gap-2"><Input placeholder="https://…/calendar.ics" value={ical} onChange={(e) => setIcal(e.target.value)} /><Btn onClick={importIcal}>Importer</Btn></div>
      </Card>
    </Page>
  );
}

function DayCol({ date }: { date: string }) {
  const s = useFlow();
  const evs = s.events.filter((e) => e.date === date);
  const colRef = useRef<HTMLDivElement>(null);
  const drag = (e: React.PointerEvent, ev: CalEvent, resize: boolean) => {
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const y0 = e.clientY, s0 = ev.start, e0 = ev.end;
    const move = (m: PointerEvent) => {
      const dh = Math.round(((m.clientY - y0) / PX) * 4) / 4;
      s.set((st) => ({ events: st.events.map((x) => x.id !== ev.id ? x : resize ? { ...x, end: Math.max(s0 + 0.25, e0 + dh) } : { ...x, start: Math.max(H0, s0 + dh), end: Math.max(H0, s0 + dh) + (e0 - s0) }) }));
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  return (
    <div ref={colRef} className="relative flex-1 border-l" style={{ height: (H1 - H0) * PX }}>
      {Array.from({ length: H1 - H0 }, (_, i) => <div key={i} style={{ top: i * PX }} className="absolute inset-x-0 border-t border-border/50" />)}
      {evs.map((ev) => (
        <div key={ev.id}>
          {ev.commute ? <div className="absolute inset-x-1 rounded-md border border-dashed" style={{ top: (ev.start - H0 - ev.commute / 60) * PX, height: (ev.commute / 60) * PX }} /> : null}
          <div onPointerDown={(e) => drag(e, ev, false)} onDoubleClick={() => s.set((st) => ({ events: st.events.filter((x) => x.id !== ev.id) }))}
            className={cn("absolute inset-x-1 touch-none select-none overflow-hidden rounded-lg px-1.5 py-1 text-[11px] font-semibold", kindStyle[ev.kind])}
            style={{ top: (ev.start - H0) * PX, height: (ev.end - ev.start) * PX }}>
            {ev.title}<div className="font-normal opacity-70">{fmtH(ev.start)}</div>
            <div onPointerDown={(e) => drag(e, ev, true)} className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize" />
          </div>
        </div>
      ))}
    </div>
  );
}
