import { describe, expect, it } from "vitest";
import { parseStudyImport } from "@/lib/study-import";
import { advanceTimer, initialTimer, timerSeconds, toggleTimer } from "@/lib/focus-timer";
import { useFlow } from "@/lib/store";
import { relativeDay } from "@/lib/insights";

describe("Bulk study import", () => {
  it("extracts QUESTION REPONSE EXPLICATION and Q R blocks together", () => {
    expect(parseStudyImport("QUESTION: Élasticité ?\nREPONSE: ΔQ / ΔP\nEXPLICATION: Variations relatives.\nQ: Capitale ?\nR: Paris", "flash").items).toEqual([
      { question: "Élasticité ?", response: "ΔQ / ΔP", explanation: "Variations relatives.", choices: [], answer: -1 },
      { question: "Capitale ?", response: "Paris", explanation: "", choices: [], answer: -1 },
    ]);
  });
  it("extracts numbered questions and double-colon cards", () => {
    expect(parseStudyImport("1. Définition ?\nR: Première ligne\nDeuxième ligne\n2) Exemple ?\nREPONSE: Test\nTroisième :: Réponse", "flash").items.map((i) => i.response)).toEqual(["Première ligne\nDeuxième ligne", "Test", "Réponse"]);
  });
  it("extracts multiple QCM with correct answer labels or exact answer text", () => {
    const r = parseStudyImport("1. Capitale ?\nA) Lyon\nB) Paris\nREPONSE: B\nEXPLICATION: France\nQUESTION: Deux plus deux ?\nA. Trois\nB. Quatre\nBonne réponse: Quatre", "qcm");
    expect(r.items.map((i) => [i.question, i.choices, i.answer, i.explanation])).toEqual([["Capitale ?", ["Lyon", "Paris"], 1, "France"], ["Deux plus deux ?", ["Trois", "Quatre"], 1, ""]]);
  });
  it("rejects incomplete or ambiguous questions without guessing", () => {
    expect(parseStudyImport("Q: Incomplète\nQ: QCM ambigu\nA) Oui\nB) Non\nR: Peut-être", "qcm")).toMatchObject({ items: [], warnings: [expect.any(String), expect.any(String)] });
  });
});

describe("Global timestamp timer", () => {
  it("pauses using the current absolute deadline and resumes without losing seconds", () => {
    const running = toggleTimer(initialTimer(25), 1000);
    const paused = toggleTimer(running, 6500);
    expect(paused.left).toBe(1495);
    expect(paused.endAt).toBeNull();
    expect(toggleTimer(paused, 100000).endAt).toBe(1595000);
  });
  it("catches up automatic work and five-minute rest cycles after suspension", () => {
    const t = { ...initialTimer(25), endAt: 1500000 };
    expect(advanceTimer(t, { autoBreak: true, autoWork: true }, 1750000)).toMatchObject({ phase: "break", endAt: 1800000 });
    expect(advanceTimer(t, { autoBreak: true, autoWork: true }, 3700000)).toMatchObject({ phase: "work", endAt: 5100000 });
  });
  it("stops at rest until explicitly started when automatic break is disabled", () => {
    expect(advanceTimer({ ...initialTimer(), endAt: 1500000 }, { autoBreak: false, autoWork: true }, 9000000)).toMatchObject({ phase: "break", left: 300, endAt: null, finished: true });
  });
  it("finishes an exam and never enters a pomodoro break", () => {
    expect(advanceTimer({ ...initialTimer(1), mode: "exam", endAt: 60000 }, { autoBreak: true, autoWork: true }, 70000)).toMatchObject({ phase: "work", left: 0, endAt: null, finished: true });
  });
  it("stores deadlines globally for navigation and reload", () => {
    useFlow.getState().set({ timer: toggleTimer(initialTimer(25), 1000) });
    expect(useFlow.getState().timer.endAt).toBe(1501000);
    expect(timerSeconds(useFlow.getState().timer, 11000)).toBe(1490);
  });
  it("supports pause and resume for a count-up exam", () => {
    const t = toggleTimer({ ...initialTimer(), mode: "exam", countUp: true, left: 0 }, 1000);
    expect(toggleTimer(t, 11500).left).toBe(10);
    expect(timerSeconds(toggleTimer(toggleTimer(t, 11500), 50000), 53000)).toBe(13);
  });
});

it("uses all five nearby calendar-day labels", () => {
  expect([7, 8, 9, 10, 11].map((d) => relativeDay(`2026-11-${String(d).padStart(2, "0")}`, new Date("2026-11-09T12:00:00")))).toEqual(["avant-hier", "hier", "aujourd'hui", "demain", "après-demain"]);
});