import { useEffect } from "react";
import { useFlow } from "@/lib/store";
import { advanceTimer } from "@/lib/focus-timer";

function alarm() {
  try {
    const ctx = new AudioContext();
    const oscillator = ctx.createOscillator(), gain = ctx.createGain();
    oscillator.connect(gain); gain.connect(ctx.destination);
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    oscillator.start(); oscillator.stop(ctx.currentTime + 0.6);
    oscillator.onended = () => { void ctx.close(); };
    void ctx.resume();
  } catch { /* Audio permission remains browser-dependent. */ }
}
export function FocusClock() {
  useEffect(() => {
    const tick = () => {
      const s = useFlow.getState();
      const next = advanceTimer(s.timer, s.focus, Date.now());
      if (next === s.timer) return;
      const enabled = s.timer.mode === "exam" ? s.focus.alarmExam : s.timer.phase === "work" ? s.focus.alarmWork : s.focus.alarmBreak;
      s.set({ timer: next });
      if (enabled) alarm();
      try { navigator.vibrate?.(300); } catch { /* Optional. */ }
    };
    tick();
    const interval = setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", tick); window.removeEventListener("focus", tick); };
  }, []);
  return null;
}