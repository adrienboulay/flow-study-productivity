import { create } from "zustand";
import { persist } from "zustand/middleware";
import { initialTimer, type FocusTimer } from "./focus-timer";

export const uid = () => Math.random().toString(36).slice(2, 10);
export const todayKey = (d = new Date()) => d.toISOString().slice(0, 10);

export type TaskStatus = "todo" | "progress" | "advanced" | "done";
export interface Task { id: string; title: string; subject?: string; status: TaskStatus; due?: string; start?: string; oneThing?: boolean; createdAt: number }
export interface Habit { id: string; name: string; log: string[]; days?: number[] }
export type NoteCat = "Maison" | "Vie Perso" | "Université";
export interface Note { id: string; title: string; body: string; cat: NoteCat; updatedAt: number; deletedAt?: number }
export interface CalEvent { id: string; title: string; date: string; start: number; end: number; kind: "course" | "campus" | "event" | "birthday"; commute?: number; roundTrip?: boolean }
export interface Exam { id: string; title: string; subject: string; date: string; target: number; priority: "low" | "mid" | "high" }
export interface Lesson { id: string; subject: string; title: string; content: string; cloze?: string; feynman?: string; reviewedAt?: number; qcmScore?: number; qcmTotal?: number; clozePct?: number }
export interface Card { id: string; lessonId: string; front: string; back: string; lastRating?: number; ratedAt?: number }
export interface Qcm { id: string; lessonId: string; q: string; choices: string[]; answer: number; explain: string; failedAt?: number }
export interface Journal { date: string; gratitude: string; stress: string; load: number }

export const TABS = ["home", "focus", "agenda", "tasks", "uni", "study", "notes", "habits", "sounds", "settings"] as const;
export type TabId = (typeof TABS)[number];
export const WIDGETS = ["overview", "streak", "pomodoro", "flashcard", "freetime"] as const;
export type WidgetId = (typeof WIDGETS)[number];

interface State {
  theme: "dark" | "light";
  tabOrder: TabId[];
  widgets: { id: WidgetId; on: boolean }[];
  subjects: string[];
  quotes: string[];
  tasks: Task[];
  habits: Habit[];
  notes: Note[];
  events: CalEvent[];
  exams: Exam[];
  lessons: Lesson[];
  cards: Card[];
  qcms: Qcm[];
  journal: Journal[];
  ratpLines: string[];
  taskShortcuts: { id: string; title: string; subject?: string }[];
  focusLink: { kind: "task" | "event"; id: string } | null;
  audio: { track: number; volume: number };
  timer: FocusTimer;
  focus: { autoBreak: boolean; autoWork: boolean; alarmWork: boolean; alarmBreak: boolean; alarmExam: boolean };
  set: (p: Partial<State> | ((s: State) => Partial<State>)) => void;
}

const d0 = todayKey();
const seedLesson = { id: "l1", subject: "Microéconomie", title: "Élasticité-prix", content: "L'élasticité-prix de la demande mesure la sensibilité de la quantité demandée à une variation du prix. Elle est calculée comme la variation relative de la quantité divisée par la variation relative du prix. Une demande est élastique lorsque la valeur absolue dépasse un." };

export const useFlow = create<State>()(
  persist(
    (set) => ({
      theme: "dark",
      tabOrder: [...TABS],
      widgets: WIDGETS.map((id) => ({ id, on: true })),
      subjects: ["Microéconomie", "Droit des contrats", "Statistiques", "Comptabilité"],
      quotes: ["Fais une chose à la fois, et fais-la bien.", "La discipline bat la motivation.", "Petit pas, grande constance."],
      tasks: [
        { id: uid(), title: "Relire le chapitre 3 de micro", status: "progress", due: d0, oneThing: true, createdAt: Date.now() },
        { id: uid(), title: "Envoyer le dossier de stage", status: "todo", due: d0, createdAt: Date.now() },
      ],
      habits: [{ id: uid(), name: "Méditation 10 min", log: [] }, { id: uid(), name: "Sport", log: [] }],
      notes: [{ id: uid(), title: "Idées week-end", body: "Marché, ciné, appel à Mamie.", cat: "Vie Perso", updatedAt: Date.now() }],
      events: [
        { id: uid(), title: "TD Statistiques", date: d0, start: 9, end: 10.5, kind: "course", commute: 30, roundTrip: true },
        { id: uid(), title: "BU Dauphine", date: d0, start: 14, end: 16, kind: "campus" },
      ],
      exams: [],
      lessons: [seedLesson],
      cards: [
        { id: uid(), lessonId: "l1", front: "Définition de l'élasticité-prix ?", back: "Variation relative de Q / variation relative de P." },
        { id: uid(), lessonId: "l1", front: "Demande élastique si…", back: "|e| > 1" },
      ],
      qcms: [{ id: uid(), lessonId: "l1", q: "Si |e| = 0,4, la demande est…", choices: ["Élastique", "Inélastique", "Unitaire"], answer: 1, explain: "|e| < 1 : la quantité réagit moins que proportionnellement au prix." }],
      journal: [],
      ratpLines: [],
      taskShortcuts: [{ id: "ts1", title: "Relire le cours" }, { id: "ts2", title: "Faire les exercices" }],
      focusLink: null,
      audio: { track: 0, volume: 0.6 },
      timer: initialTimer(),
      focus: { autoBreak: false, autoWork: false, alarmWork: true, alarmBreak: true, alarmExam: true },
      set: (p) => set(p as never),
    }),
    { name: "flow-v1", skipHydration: true },
  ),
);

export const normalize = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/\b(la|le|les|l'|de|du|des|d')\s*/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

export const matchSubject = (input: string, subjects: string[]) => {
  const n = normalize(input);
  return subjects.find((s) => normalize(s) === n || n.includes(normalize(s)) || normalize(s).includes(n));
};

export const streakOf = (log: string[]) => {
  let n = 0; const d = new Date();
  if (!log.includes(todayKey(d))) d.setDate(d.getDate() - 1);
  while (log.includes(todayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
};

export const similarity = (a: string, b: string) => {
  const wa = new Set(normalize(a).split(" ").filter((w) => w.length > 3));
  const wb = new Set(normalize(b).split(" ").filter((w) => w.length > 3));
  if (!wb.size) return 0;
  let hit = 0; wb.forEach((w) => wa.has(w) && hit++);
  return hit / wb.size;
};

export const freeSlots = (events: CalEvent[], date: string, from = 8, to = 22) => {
  const busy = events.filter((e) => e.date === date)
    .map((e) => [e.start - (e.commute ?? 0) / 60, e.end + (e.roundTrip ? (e.commute ?? 0) / 60 : 0)])
    .sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = []; let cur = from;
  for (const [s, e] of busy) { if (s - cur >= 0.5) out.push([cur, s]); cur = Math.max(cur, e); }
  if (to - cur >= 0.5) out.push([cur, to]);
  return out;
};

export const fmtH = (h: number) => `${Math.floor(h)}h${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;
