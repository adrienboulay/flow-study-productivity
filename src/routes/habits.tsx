import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Mic, Trash2, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, format } from "date-fns";
import { weekDates } from "@/lib/insights";
import { Page, Card, Btn, Input, Empty, dictate } from "@/components/flow/ui";
import { useFlow, uid, todayKey, streakOf } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/habits")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Habitudes — Flow" },
      { name: "description", content: "Suivi d'habitudes, séries de flammes et commande vocale." },
      { property: "og:title", content: "Habitudes — Flow" },
      { property: "og:description", content: "Construisez vos routines." },
    ],
  }),
  component: Habits,
});

function Habits() {
  const s = useFlow();
  const [name, setName] = useState("");
  const today = todayKey();
  const [offset, setOffset] = useState(0);
  const week = weekDates(addDays(new Date(), offset * 7));
  const add = (n = name) => { if (!n.trim()) return; s.set((st) => ({ habits: [...st.habits, { id: uid(), name: n, log: [] }] })); setName(""); };
  const toggle = (id: string, d: string) => s.set((st) => ({ habits: st.habits.map((h) => h.id === id ? { ...h, log: h.log.includes(d) ? h.log.filter((x) => x !== d) : [...h.log, d] } : h) }));
  const voice = () => dictate((t) => {
    const h = s.habits.find((x) => t.toLowerCase().includes(x.name.toLowerCase().split(" ")[0]));
    if (h) toggle(h.id, today); else add(t);
  });

  return (
    <Page title="Habitudes" subtitle="Routines">
      <Card>
        <div className="flex gap-2">
          <Input placeholder="Nouvelle habitude" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
          <Btn onClick={() => add()} aria-label="Ajouter"><Plus className="size-4" /></Btn>
          <Btn variant="soft" onClick={voice} aria-label="Commande vocale"><Mic className="size-4" /></Btn>
        </div>
      </Card>
      <div className="flex items-center justify-between"><Btn variant="ghost" aria-label="Semaine précédente" className="px-2" onClick={() => setOffset(offset - 1)}><ChevronLeft className="size-4" /></Btn><p className="text-xs font-semibold">{format(new Date(`${week[0]}T12:00:00`), "dd/MM")} – {format(new Date(`${week[6]}T12:00:00`), "dd/MM")}</p><Btn variant="ghost" aria-label="Semaine suivante" className="px-2" onClick={() => setOffset(offset + 1)}><ChevronRight className="size-4" /></Btn></div>
      {s.habits.length === 0 && <Empty>Aucune habitude.</Empty>}
      <section className="overflow-x-auto">
        <div className="grid min-w-[360px] grid-cols-[minmax(90px,1.7fr)_repeat(7,minmax(30px,1fr))] items-center gap-1 border-b pb-3"><span className="text-xs text-muted-foreground">Habitude · 🔥</span>{["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((d, i) => <div key={d} className="text-center text-[10px] font-semibold text-muted-foreground">{d}<p className="mt-1">{week[i].slice(8)}</p></div>)}</div>
      {s.habits.map((h) => {
        const st = streakOf(h.log);
        return (
          <div key={h.id} className="grid min-w-[360px] grid-cols-[minmax(90px,1.7fr)_repeat(7,minmax(30px,1fr))] items-center gap-1 border-b py-3">
            <div className="min-w-0 pr-2">
              <p className="break-words text-xs font-semibold">{h.name}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className={cn("text-sm font-semibold", st ? "text-warning" : "text-muted-foreground")}>🔥 {st}</span>
                <Btn variant="ghost" className="h-6 px-1" aria-label={`Supprimer ${h.name}`} onClick={() => s.set((x) => ({ habits: x.habits.filter((y) => y.id !== h.id) }))}><Trash2 className="size-3 text-muted-foreground" /></Btn>
              </div>
            </div>
              {week.map((d) => (
                <Btn key={d} role="checkbox" aria-checked={h.log.includes(d)} aria-label={`${h.name} ${d}`} disabled={d > today} variant="ghost" onClick={() => toggle(h.id, d)} className={cn("aspect-square h-auto w-full px-0 text-[10px]", h.log.includes(d) ? "tint-success" : "bg-muted text-muted-foreground", d === today && "ring-1 ring-ring")}>
                  {h.log.includes(d) ? <Check className="size-4" /> : <span className="size-3 rounded-sm border border-current opacity-40" />}
                </Btn>
              ))}
          </div>
        );
      })}
      </section>
    </Page>
  );
}
