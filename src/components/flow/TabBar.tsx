import { Link, useLocation } from "@tanstack/react-router";
import { Home, Timer, CalendarDays, CheckCircle2, GraduationCap, BookOpen, StickyNote, Flame, Headphones, Settings } from "lucide-react";
import { useFlow, type TabId } from "@/lib/store";
import { cn } from "@/lib/utils";

export const TAB_META: Record<TabId, { to: string; label: string; Icon: typeof Home }> = {
  home: { to: "/", label: "Accueil", Icon: Home },
  focus: { to: "/focus", label: "Focus", Icon: Timer },
  agenda: { to: "/agenda", label: "Agenda", Icon: CalendarDays },
  tasks: { to: "/tasks", label: "Tâches", Icon: CheckCircle2 },
  uni: { to: "/uni", label: "Exams", Icon: GraduationCap },
  study: { to: "/study", label: "Révisions", Icon: BookOpen },
  notes: { to: "/notes", label: "Notes", Icon: StickyNote },
  habits: { to: "/habits", label: "Habitudes", Icon: Flame },
  sounds: { to: "/sounds", label: "Ambiance", Icon: Headphones },
  settings: { to: "/settings", label: "Réglages", Icon: Settings },
};

export function TabBar() {
  const order = useFlow((s) => s.tabOrder);
  const { pathname } = useLocation();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 glass border-x-0 border-b-0 pb-safe">
      <div className="mx-auto flex max-w-2xl gap-1 overflow-x-auto px-2 pt-2 no-scrollbar">
        {order.map((id) => {
          const { to, label, Icon } = TAB_META[id];
          const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
          return (
            <Link key={id} to={to} className={cn("flex min-w-[64px] flex-col items-center gap-1 rounded-xl px-2 py-1.5 transition", active ? "text-primary" : "text-muted-foreground")}>
              <Icon className="size-6" strokeWidth={active ? 2.2 : 1.7} />
              <span className="text-[10px] font-medium">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
