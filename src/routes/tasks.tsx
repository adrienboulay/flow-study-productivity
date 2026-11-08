import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Star, Trash2 } from "lucide-react";
import { Page, Card, Btn, Input, Pill, Empty, type Tone } from "@/components/flow/ui";
import { useFlow, uid, todayKey, type Task, type TaskStatus } from "@/lib/store";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Tâches — Flow" },
      { name: "description", content: "Gestionnaire de tâches à 4 états avec urgences et retards." },
      { property: "og:title", content: "Tâches — Flow" },
      { property: "og:description", content: "Suivez l'avancement de vos tâches." },
    ],
  }),
  component: Tasks,
});

const STATUS: Record<TaskStatus, { l: string; t: Tone }> = {
  todo: { l: "Pas commencé", t: "muted" },
  progress: { l: "En cours", t: "primary" },
  advanced: { l: "Bien avancé", t: "uni" },
  done: { l: "Terminé", t: "success" },
};
const NEXT: Record<TaskStatus, TaskStatus> = { todo: "progress", progress: "advanced", advanced: "done", done: "todo" };

export function temporal(t: Task, now = new Date()): { l: string; t: Tone } | null {
  if (t.status === "done" || !t.due) return null;
  const today = todayKey(now);
  if (t.due < today) return { l: "En retard", t: "danger" };
  if (t.due === today) return t.start && t.start <= now.toTimeString().slice(0, 5) ? { l: "Actif", t: "success" } : { l: "Urgent", t: "warning" };
  return null;
}

function Tasks() {
  const s = useFlow();
  const [title, setTitle] = useState("");
  const [due, setDue] = useState(todayKey());
  const add = () => { if (!title.trim()) return; s.set((st) => ({ tasks: [{ id: uid(), title, status: "todo", due, createdAt: Date.now() }, ...st.tasks] })); setTitle(""); };
  const upd = (id: string, p: Partial<Task>) => s.set((st) => ({ tasks: st.tasks.map((t) => (t.id === id ? { ...t, ...p } : t)) }));
  const sorted = [...s.tasks].sort((a, b) => (a.status === "done" ? 1 : 0) - (b.status === "done" ? 1 : 0) || (a.due ?? "z").localeCompare(b.due ?? "z"));

  return (
    <Page title="Tâches" subtitle={`${s.tasks.filter((t) => t.status !== "done").length} en cours`}>
      <Card>
        <div className="flex gap-2">
          <Input placeholder="Nouvelle tâche" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
          <Btn onClick={add} aria-label="Ajouter"><Plus className="size-4" /></Btn>
        </div>
        <Input type="date" className="mt-2" value={due} onChange={(e) => setDue(e.target.value)} />
      </Card>
      <div className="space-y-2">
        {sorted.length === 0 && <Empty>Aucune tâche.</Empty>}
        {sorted.map((t) => {
          const tmp = temporal(t);
          return (
            <div key={t.id} className="surface flex items-center gap-3 p-3">
              <button onClick={() => upd(t.id, { oneThing: !t.oneThing })} aria-label="The One Thing"><Star className={t.oneThing ? "size-4 fill-warning text-warning" : "size-4 text-muted-foreground"} /></button>
              <div className="min-w-0 flex-1">
                <p className={t.status === "done" ? "truncate text-sm text-muted-foreground line-through" : "truncate text-sm font-medium"}>{t.title}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <button onClick={() => upd(t.id, { status: NEXT[t.status] })}><Pill tone={STATUS[t.status].t}>{STATUS[t.status].l}</Pill></button>
                  {tmp && <Pill tone={tmp.t}>{tmp.l}</Pill>}
                  {t.due && <Pill>{new Date(t.due).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</Pill>}
                </div>
              </div>
              <button aria-label="Supprimer" onClick={() => s.set((st) => ({ tasks: st.tasks.filter((x) => x.id !== t.id) }))}><Trash2 className="size-4 text-muted-foreground" /></button>
            </div>
          );
        })}
      </div>
    </Page>
  );
}
