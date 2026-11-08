import { describe, it, expect } from "vitest";
import { matchSubject, freeSlots, streakOf, todayKey } from "@/lib/store";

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
