import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Mic, Trash2, Check } from "lucide-react";
import { Page, Card, Btn, Input, Empty, dictate } from "@/components/flow/ui";
import { useFlow, uid, todayKey, streakOf } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/habits")({
  head: () => ({
    meta: [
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
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return todayKey(d); });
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
        <p className="mt-2 text-xs text-muted-foreground">Dites « Sport » pour valider, ou un nouveau nom pour créer.</p>
      </Card>
      {s.habits.length === 0 && <Empty>Aucune habitude.</Empty>}
      {s.habits.map((h) => {
        const st = streakOf(h.log);
        return (
          <div key={h.id} className="surface p-4">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{h.name}</p>
              <div className="flex items-center gap-3">
                <span className={cn("text-sm font-semibold", st ? "text-warning" : "text-muted-foreground")}>🔥 {st}</span>
                <button aria-label="Supprimer" onClick={() => s.set((x) => ({ habits: x.habits.filter((y) => y.id !== h.id) }))}><Trash2 className="size-4 text-muted-foreground" /></button>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-7 gap-1.5">
              {week.map((d) => (
                <button key={d} onClick={() => toggle(h.id, d)} className={cn("flex aspect-square flex-col items-center justify-center rounded-xl text-[10px] font-semibold transition", h.log.includes(d) ? "tint-success" : "bg-muted text-muted-foreground", d === today && "ring-2 ring-ring")}>
                  {h.log.includes(d) ? <Check className="size-4" /> : new Date(d).toLocaleDateString("fr-FR", { weekday: "narrow" })}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </Page>
  );
}
