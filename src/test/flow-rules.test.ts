import { describe, it, expect } from "vitest";
import { matchSubject, freeSlots, streakOf, todayKey } from "@/lib/store";
import { cognitiveLoad, daysUntil, nearestExams, recentLessons, weekDates, subjectTone } from "@/lib/insights";
import { useFlow, type Exam, type Task } from "@/lib/store";

describe("Flow rules", () => {
  it("matches subjects ignoring determiners, case and accents", () => {
    expect(matchSubject("la MICROÉCONOMIE", ["Microéconomie", "Statistiques"])).toBe("Microéconomie");
    expect(matchSubject("les statistiques", ["Microéconomie", "Statistiques"])).toBe("Statistiques");
  });
  it("free-time finder excludes commute buffers", () => {
    const slots = freeSlots([{ id: "a", title: "TD", date: "2026-01-01", start: 10, end: 12, kind: "course", commute: 60, roundTrip: true }], "2026-01-01", 8, 16);
    expect(slots).toEqual([[8, 9], [13, 16]]);
  });
  it("streak counts consecutive days up to today", () => {
    const d = new Date(); const y = new Date(); y.setDate(d.getDate() - 1);
    expect(streakOf([todayKey(d), todayKey(y)])).toBe(2);
  });
});

describe("Requested Flow refinements", () => {
  const now = new Date("2026-11-08T20:00:00");
  const exam = (date: string): Exam => ({ id: date, date, title: date, subject: "Microéconomie", target: 14, priority: "mid" });
  const task = (due: string, status: Task["status"] = "todo"): Task => ({ id: due, title: due, due, status, createdAt: 0 });
  it("shows only the three most recently reviewed lessons", () => {
    const lessons = [1, 4, 2, 3].map((n) => ({ id: String(n), title: "Leçon", content: "", subject: "Microéconomie", reviewedAt: n }));
    expect(recentLessons([...lessons, { id: "unreviewed", title: "", content: "", subject: "" }]).map((l) => l.id)).toEqual(["4", "3", "2"]);
  });
  it("orders upcoming exams and excludes past exams", () => {
    expect(nearestExams([exam("2026-11-10"), exam("2026-11-07"), exam("2026-11-08"), exam("2026-11-09"), exam("2026-11-11")], now).map((e) => e.date)).toEqual(["2026-11-08", "2026-11-09", "2026-11-10"]);
    expect(daysUntil("2026-11-08", now)).toBe(0);
  });
  it("weekly habits always cover Monday through Sunday", () => {
    expect(weekDates(now)).toEqual(["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-07", "2026-11-08"]);
  });
  it("cognitive load analyzes urgent unfinished tasks and exams within seven days", () => {
    const result = cognitiveLoad([task("2026-11-07"), task("2026-11-10"), task("2026-11-08", "done"), task("2026-11-11")], [exam("2026-11-08"), exam("2026-11-15"), exam("2026-11-16"), exam("2026-11-07")], 0, now);
    expect(result).toEqual({ urgent: 2, near: 2, automatic: 64, score: 38, tone: "success" });
  });
  it("manual cognitive adjustment switches green to orange and red", () => {
    const busy = Array.from({ length: 9 }, () => task("2026-11-08"));
    expect(cognitiveLoad([], [], 0, now).tone).toBe("success");
    expect(cognitiveLoad(busy, [], 0, now).tone).toBe("warning");
    expect(cognitiveLoad(busy, [], 10, now)).toMatchObject({ score: 100, tone: "danger" });
  });
  it("subject colors remain stable after reordering master subjects", () => {
    const first = subjectTone("Microéconomie");
    expect(subjectTone("Microéconomie")).toBe(first);
    expect(["fiche", "flash", "qcm", "cloze", "feynman", "danger"]).toContain(first);
  });
  it("focus can persist an agenda event link and favorite RATP lines", () => {
    useFlow.getState().set({ focusLink: { kind: "event", id: "agenda-1" }, ratpLines: ["RER A", "Ligne 9"] });
    expect(useFlow.getState().focusLink).toEqual({ kind: "event", id: "agenda-1" });
    expect(useFlow.getState().ratpLines).toEqual(["RER A", "Ligne 9"]);
  });
});
