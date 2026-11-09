export interface FocusTimer {
  mode: "pomo" | "exam";
  countUp: boolean;
  total: number;
  left: number;
  endAt: number | null;
  startAt: number | null;
  phase: "work" | "break";
  finished: boolean;
}
export const initialTimer = (minutes = 25): FocusTimer => ({ mode: "pomo", countUp: false, total: minutes * 60, left: minutes * 60, endAt: null, startAt: null, phase: "work", finished: false });
export function timerSeconds(t: FocusTimer, now: number) {
  if (t.startAt !== null) return Math.max(0, Math.floor((now - t.startAt) / 1000));
  if (t.endAt !== null) return Math.max(0, Math.ceil((t.endAt - now) / 1000));
  return t.left;
}
export function toggleTimer(t: FocusTimer, now: number): FocusTimer {
  if (t.endAt !== null || t.startAt !== null) return { ...t, left: timerSeconds(t, now), endAt: null, startAt: null };
  return { ...t, finished: false, endAt: t.countUp ? null : now + t.left * 1000, startAt: t.countUp ? now - t.left * 1000 : null };
}
export function advanceTimer(t: FocusTimer, cfg: { autoBreak: boolean; autoWork: boolean }, now: number): FocusTimer {
  if (t.endAt === null || now < t.endAt) return t;
  if (t.mode === "exam") return { ...t, left: 0, endAt: null, finished: true };
  let next = { ...t };
  // Skip whole elapsed cycles, keeping the original deadline as the time anchor.
  if (cfg.autoBreak && cfg.autoWork) {
    const cycle = (Math.max(1, t.total) + 300) * 1000;
    next.endAt = t.endAt + Math.floor((now - t.endAt) / cycle) * cycle;
  }
  while (next.endAt !== null && now >= next.endAt) {
    const deadline = next.endAt;
    const phase = next.phase === "work" ? "break" : "work";
    const left = phase === "break" ? 300 : Math.max(1, next.total);
    const auto = phase === "break" ? cfg.autoBreak : cfg.autoWork;
    next = { ...next, phase, left, finished: !auto, endAt: auto ? deadline + left * 1000 : null };
  }
  return next;
}