import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, CalendarPlus, Trash2 } from "lucide-react";
import { Page, Card, Btn, Input, Pill, Empty } from "@/components/flow/ui";
import { useFlow, uid, todayKey, type Exam } from "@/lib/store";
import { SubjectBadge } from "@/components/flow/StudyInsights";
import { daysUntil, relativeDay } from "@/lib/insights";

export const Route = createFileRoute("/uni")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Examens — Flow" },
      { name: "description", content: "Examens, devoirs, objectifs de note et rétro-planning automatique." },
      { property: "og:title", content: "Examens — Flow" },
      { property: "og:description", content: "Planifiez vos révisions à rebours." },
    ],
  }),
  component: Uni,
});

const PRIO = { low: { l: "Basse", t: "muted" }, mid: { l: "Moyenne", t: "warning" }, high: { l: "Haute", t: "danger" } } as const;

/** Retro-planning: revision sessions at J-14, J-7, J-3, J-1 (only future dates). */
export function retroPlan(examDate: string, from = new Date()) {
  return [14, 7, 3, 1].map((n) => { const d = new Date(examDate); d.setDate(d.getDate() - n); return { n, date: todayKey(d) }; }).filter((x) => x.date >= todayKey(from));
}

function Uni() {
  const s = useFlow();
  const [f, setF] = useState<Omit<Exam, "id">>({ title: "", subject: s.subjects[0] ?? "", date: todayKey(), target: 14, priority: "mid" });
  const add = () => { if (!f.title.trim()) return; s.set((st) => ({ exams: [...st.exams, { ...f, id: uid() }] })); setF({ ...f, title: "" }); };
  const plan = (e: Exam) => {
    const evs = retroPlan(e.date).map(({ n, date }) => ({ id: uid(), title: `Révision ${e.subject} (J-${n})`, date, start: 18, end: 19.5, kind: "course" as const }));
    s.set((st) => ({ events: [...st.events, ...evs] }));
    alert(`${evs.length} sessions ajoutées à l'agenda`);
  };
  const days = daysUntil;

  return (
    <Page title="Examens" subtitle="Université">
      <Card title="Nouvel examen / devoir">
        <div className="space-y-2">
          <Input placeholder="Intitulé" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <select className="h-11 rounded-xl bg-muted px-3 text-sm" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })}>{s.subjects.map((x) => <option key={x}>{x}</option>)}</select>
            <Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
            <Input type="number" min={0} max={20} value={f.target} onChange={(e) => setF({ ...f, target: +e.target.value })} placeholder="Note visée" />
            <select className="h-11 rounded-xl bg-muted px-3 text-sm" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Exam["priority"] })}>{Object.entries(PRIO).map(([k, v]) => <option key={k} value={k}>{v.l}</option>)}</select>
          </div>
          <Btn className="w-full" onClick={add}><Plus className="size-4" />Ajouter</Btn>
        </div>
      </Card>
      {s.exams.length === 0 && <Empty>Aucun examen planifié.</Empty>}
      {[...s.exams].sort((a, b) => a.date.localeCompare(b.date)).map((e) => (
        <div key={e.id} className="surface p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold">{e.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{relativeDay(e.date)} · {new Date(`${e.date}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</p>
              <div className="mt-1 flex flex-wrap gap-1"><SubjectBadge subject={e.subject} /><Pill tone={PRIO[e.priority].t}>{PRIO[e.priority].l}</Pill><Pill>🎯 {e.target}/20</Pill></div>
            </div>
            <Pill tone={days(e.date) < 0 ? "muted" : days(e.date) <= 2 ? "danger" : days(e.date) <= 7 ? "warning" : "success"}>{days(e.date) < 0 ? "Passé" : `J-${days(e.date)}`}</Pill>
          </div>
          <div className="mt-3 flex gap-2">
            <Btn variant="soft" className="flex-1" onClick={() => plan(e)}><CalendarPlus className="size-4" />Rétro-planning</Btn>
            <Btn variant="ghost" aria-label="Supprimer" onClick={() => s.set((st) => ({ exams: st.exams.filter((x) => x.id !== e.id) }))}><Trash2 className="size-4" /></Btn>
          </div>
        </div>
      ))}
    </Page>
  );
}
