import { useEffect } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useFlow } from "@/lib/store";
import { TAB_META } from "@/components/flow/TabBar";

const EDGE = 40;
const MIN_DX = 60;

/** Swipe from the left/right screen edge to move to the previous/next tab. */
export function EdgeSwipe() {
  const order = useFlow((s) => s.tabOrder);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    let start: { x: number; y: number; side: "l" | "r" } | null = null;
    const down = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t || e.touches.length > 1) return;
      const w = window.innerWidth;
      start = t.clientX <= EDGE ? { x: t.clientX, y: t.clientY, side: "l" } : t.clientX >= w - EDGE ? { x: t.clientX, y: t.clientY, side: "r" } : null;
    };
    const up = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      const s = start;
      start = null;
      if (!s || !t) return;
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (Math.abs(dx) < MIN_DX || Math.abs(dy) > Math.abs(dx)) return;
      const idx = order.findIndex((id) => { const to = TAB_META[id].to; return to === "/" ? pathname === "/" : pathname.startsWith(to); });
      if (idx < 0) return;
      const next = s.side === "l" && dx > 0 ? idx - 1 : s.side === "r" && dx < 0 ? idx + 1 : null;
      const id = next === null ? undefined : order[next];
      if (id) navigate({ to: TAB_META[id].to });
    };
    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchend", up, { passive: true });
    return () => { window.removeEventListener("touchstart", down); window.removeEventListener("touchend", up); };
  }, [order, pathname, navigate]);

  return null;
}
