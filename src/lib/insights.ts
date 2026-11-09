import { addDays, differenceInCalendarDays, format, startOfWeek } from "date-fns";
import type { Exam, Lesson, Task } from "./store";

export function daysUntil(date: string, now = new Date()) {
  return differenceInCalendarDays(new Date(`${date}T12:00:00`), now);
}
export function relativeDay(date: string, now = new Date()) {
  const d = daysUntil(date, now);
  if (d === -2) return "avant-hier";
  if (d === -1) return "hier";
  if (d === 0) return "aujourd'hui";
  if (d === 1) return "demain";
  if (d === 2) return "après-demain";
  return new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
export function nearestExams(exams: Exam[], now = new Date()) {
  return exams.filter((e) => daysUntil(e.date, now) >= 0).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
}
export function recentLessons(lessons: Lesson[]) {
  return lessons.filter((l) => l.reviewedAt !== undefined).sort((a, b) => (b.reviewedAt ?? 0) - (a.reviewedAt ?? 0)).slice(0, 3);
}
export function weekDates(now = new Date()) {
  const monday = startOfWeek(now, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => format(addDays(monday, i), "yyyy-MM-dd"));
}
export function cognitiveLoad(tasks: Task[], exams: Exam[], manual: number, now = new Date()) {
  const urgent = tasks.filter((t) => t.status !== "done" && t.due && daysUntil(t.due, now) <= 2).length;
  const near = exams.filter((e) => { const d = daysUntil(e.date, now); return d >= 0 && d <= 7; }).length;
  const automatic = Math.min(100, urgent * 12 + near * 20);
  const score = Math.min(100, Math.max(0, Math.round(automatic * 0.6 + manual * 4)));
  return { score, urgent, near, automatic, tone: score > 70 ? "danger" as const : score > 40 ? "warning" as const : "success" as const };
}

export const subjectTones = ["fiche", "flash", "qcm", "cloze", "feynman", "danger"] as const;
export function subjectTone(subject: string) {
  const hash = Array.from(subject).reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 0);
  return subjectTones[hash % subjectTones.length];
}