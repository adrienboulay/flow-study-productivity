import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Mic, Trash2, Share, Download, RotateCcw } from "lucide-react";
import { Page, Btn, Input, Textarea, Segmented, Pill, Empty, dictate, download, share } from "@/components/flow/ui";
import { useFlow, uid, type Note, type NoteCat } from "@/lib/store";
import { DictationEditor } from "@/components/flow/DictationEditor";

export const Route = createFileRoute("/notes")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Notes — Flow" },
      { name: "description", content: "Notes par catégorie, dictée vocale, corbeille 24 h et export." },
      { property: "og:title", content: "Notes — Flow" },
      { property: "og:description", content: "Vos notes Maison, Vie Perso et Université." },
    ],
  }),
  component: Notes,
});

const CATS: NoteCat[] = ["Maison", "Vie Perso", "Université"];
const DAY = 864e5;

function Notes() {
  const s = useFlow();
  const [cat, setCat] = useState<NoteCat | "all" | "trash">("all");
  const [edit, setEdit] = useState<Note | null>(null);
  const now = Date.now();
  const live = s.notes.filter((n) => !n.deletedAt);
  const trash = s.notes.filter((n) => n.deletedAt && now - n.deletedAt < DAY);
  const list = cat === "trash" ? trash : live.filter((n) => cat === "all" || n.cat === cat);
  const save = (n: Note) => s.set((st) => ({ notes: st.notes.some((x) => x.id === n.id) ? st.notes.map((x) => (x.id === n.id ? { ...n, updatedAt: Date.now() } : x)) : [n, ...st.notes] }));
  const md = (n: Note) => `# ${n.title}\n\n_${n.cat}_\n\n${n.body}`;

  if (edit) return (
    <Page title={edit.title || "Nouvelle note"} action={<Btn onClick={() => { save(edit); setEdit(null); }}>OK</Btn>}>
      <Input placeholder="Titre" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
      <Segmented value={edit.cat} onChange={(c) => setEdit({ ...edit, cat: c })} options={CATS.map((c) => ({ v: c, l: c }))} />
      <DictationEditor rows={14} value={edit.body} onChange={(body) => setEdit((e) => e ? { ...e, body } : e)} placeholder="Écrire…" />
      <div className="flex flex-wrap gap-2">
        <Btn variant="soft" onClick={() => share(edit.title, md(edit))}><Share className="size-4" />Partager</Btn>
        <Btn variant="soft" onClick={() => download(`${edit.title || "note"}.md`, md(edit), "text/markdown")}><Download className="size-4" />.md</Btn>
      </div>
    </Page>
  );

  return (
    <Page title="Notes" subtitle={`${live.length} notes`} action={<Btn onClick={() => setEdit({ id: uid(), title: "", body: "", cat: CATS.includes(cat as NoteCat) ? (cat as NoteCat) : "Vie Perso", updatedAt: now })} aria-label="Nouvelle note"><Plus className="size-4" /></Btn>}>
      <Segmented value={cat} onChange={setCat} options={[{ v: "all", l: "Toutes" }, ...CATS.map((c) => ({ v: c, l: c })), { v: "trash", l: `Corbeille${trash.length ? ` (${trash.length})` : ""}` }]} />
      {cat !== "trash" && live.length > 0 && <Btn variant="ghost" className="h-8 text-xs" onClick={() => download("flow-notes.json", JSON.stringify(live, null, 2))}><Download className="size-3.5" />Exporter tout en JSON</Btn>}
      {list.length === 0 && <Empty>{cat === "trash" ? "La corbeille est vide. Les notes y restent 24 h." : "Aucune note."}</Empty>}
      <div className="grid gap-3 sm:grid-cols-2">
        {list.map((n) => (
          <div key={n.id} className="surface p-4">
            <button className="w-full text-left" onClick={() => cat !== "trash" && setEdit(n)}>
              <Pill tone={n.cat === "Université" ? "uni" : n.cat === "Maison" ? "warning" : "success"}>{n.cat}</Pill>
              <p className="mt-2 font-semibold">{n.title || "Sans titre"}</p>
              <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{n.body}</p>
            </button>
            <div className="mt-2 flex justify-end">
              {cat === "trash"
                ? <Btn variant="ghost" className="h-8 text-xs" onClick={() => s.set((st) => ({ notes: st.notes.map((x) => x.id === n.id ? { ...x, deletedAt: undefined } : x) }))}><RotateCcw className="size-3.5" />Restaurer</Btn>
                : <Btn variant="ghost" className="h-8" aria-label="Supprimer" onClick={() => s.set((st) => ({ notes: st.notes.map((x) => x.id === n.id ? { ...x, deletedAt: Date.now() } : x) }))}><Trash2 className="size-3.5" /></Btn>}
            </div>
          </div>
        ))}
      </div>
    </Page>
  );
}
