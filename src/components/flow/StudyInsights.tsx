import { Link } from "@tanstack/react-router";
import { BookOpen, Clock3, GraduationCap } from "lucide-react";
import { useFlow } from "@/lib/store";
import { daysUntil, nearestExams, recentLessons, subjectTone } from "@/lib/insights";
import { Pill } from "./ui";

export function SubjectBadge({ subject }: { subject?: string }) {
  if (!subject) return <span className="text-[11px] text-muted-foreground">Sans matière</span>;
  return <Pill tone={subjectTone(subject)}><span className="size-1.5 shrink-0 rounded-full bg-current" />{subject}</Pill>;
}

export function StudyInsights() {
  const lessons = useFlow((s) => s.lessons);
  const exams = useFlow((s) => s.exams);
  const recent = recentLessons(lessons);
  const next = nearestExams(exams);
  return (
    <section className="study-insights border-y py-4">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold"><Clock3 className="size-4 text-flash" />Activité récente & urgences partiels</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="min-w-0">
          <h3 className="mb-2 text-[11px] font-medium uppercase text-muted-foreground">Dernières révisions</h3>
          {recent.length ? recent.map((l) => <Link key={l.id} to="/study" search={{ lesson: l.id }} className="flex items-center gap-2 py-2"><BookOpen className="size-4 shrink-0 text-fiche" /><div className="min-w-0"><p className="break-words text-sm font-medium">{l.title}</p><SubjectBadge subject={l.subject} /></div></Link>) : <p className="py-2 text-xs text-muted-foreground">Aucune révision enregistrée.</p>}
        </div>
        <div className="min-w-0">
          <h3 className="mb-2 text-[11px] font-medium uppercase text-muted-foreground">Prochains examens</h3>
          {next.length ? next.map((e) => { const d = daysUntil(e.date); return <Link key={e.id} to="/uni" className="flex items-center gap-2 py-2"><GraduationCap className="size-4 shrink-0 text-qcm" /><div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{e.title}</p><SubjectBadge subject={e.subject} /></div><Pill tone={d <= 2 ? "danger" : d <= 7 ? "warning" : "success"}>J-{d}</Pill></Link>; }) : <p className="py-2 text-xs text-muted-foreground">Aucun examen à venir.</p>}
        </div>
      </div>
    </section>
  );
}