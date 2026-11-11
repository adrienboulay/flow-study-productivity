import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronUp, ChevronDown, Moon, Sun, Download, Upload, Trash2, Plus, Webhook, Train, Zap } from "lucide-react";
import { Page, Card, Btn, Input, download, useReorder } from "@/components/flow/ui";
import { TAB_META } from "@/components/flow/TabBar";
import { useFlow, uid, todayKey } from "@/lib/store";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SubjectBadge } from "@/components/flow/StudyInsights";

export const Route = createFileRoute("/settings")({
  validateSearch: (s: Record<string, unknown>): { action?: string; text?: string } => ({ action: s['action'] as string | undefined, text: s['text'] as string | undefined }),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Réglages — Flow" },
      { name: "description", content: "Thème, barre d'onglets, widgets, matières, raccourcis iOS et sauvegarde." },
      { property: "og:title", content: "Réglages — Flow" },
      { property: "og:description", content: "Personnalisez Flow." },
    ],
  }),
  component: Settings,
});

const WIDGET_LABEL = { overview: "Aperçu du jour", streak: "Séries", pomodoro: "Pomodoro rapide", flashcard: "Carte du jour", freetime: "Créneaux libres" };

function Row({ children, i, n, move }: { children: React.ReactNode; i: number; n: number; move: (a: number, b: number) => void }) {
  return (
    <div className="flex items-center gap-2 border-b py-2 last:border-0">
      <div className="flex-1 text-sm">{children}</div>
      <button aria-label="Monter" disabled={i === 0} onClick={() => move(i, i - 1)} className="disabled:opacity-20"><ChevronUp className="size-4" /></button>
      <button aria-label="Descendre" disabled={i === n - 1} onClick={() => move(i, i + 1)} className="disabled:opacity-20"><ChevronDown className="size-4" /></button>
    </div>
  );
}

function Settings() {
  const s = useFlow();
  const { action, text } = Route.useSearch();
  const [sub, setSub] = useState(""); const [quote, setQuote] = useState("");
  const [line, setLine] = useState("");
  const [scT, setScT] = useState(""); const [scS, setScS] = useState("");
  const moveTab = useReorder(s.tabOrder, (tabOrder) => s.set({ tabOrder }));
  const moveW = useReorder(s.widgets, (widgets) => s.set({ widgets }));
  const moveS = useReorder(s.subjects, (subjects) => s.set({ subjects }));

  // iOS Shortcuts webhook: /settings?action=task|note|habit&text=...
  useEffect(() => {
    if (!action || !text) return;
    if (action === "task") s.set((st) => ({ tasks: [{ id: uid(), title: text, status: "todo", due: todayKey(), createdAt: Date.now() }, ...st.tasks] }));
    if (action === "note") s.set((st) => ({ notes: [{ id: uid(), title: text.slice(0, 40), body: text, cat: "Vie Perso", updatedAt: Date.now() }, ...st.notes] }));
    if (action === "habit") s.set((st) => ({ habits: st.habits.map((h) => h.name.toLowerCase().includes(text.toLowerCase()) && !h.log.includes(todayKey()) ? { ...h, log: [...h.log, todayKey()] } : h) }));
    alert(`Action « ${action} » exécutée`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, text]);

  const exportAll = () => { const { set: _s, ...data } = useFlow.getState(); download(`flow-backup-${todayKey()}.json`, JSON.stringify(data, null, 2)); };
  const importAll = (f?: File) => f && f.text().then((t) => { try { s.set(JSON.parse(t)); alert("Données restaurées"); } catch { alert("Fichier invalide"); } });
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <Page title="Réglages">
      <Card title="Apparence">
        <div className="grid grid-cols-2 gap-2">
          <Btn variant={s.theme === "dark" ? "solid" : "soft"} onClick={() => s.set({ theme: "dark" })}><Moon className="size-4" />Sombre</Btn>
          <Btn variant={s.theme === "light" ? "solid" : "soft"} onClick={() => s.set({ theme: "light" })}><Sun className="size-4" />Clair</Btn>
        </div>
      </Card>
      <Card title="Focus & minuteur">
        {([
          ["autoBreak", "Lancer la pause automatiquement après le travail"],
          ["autoWork", "Enchaîner automatiquement une session après la pause"],
          ["alarmWork", "Alarme sonore à la fin du travail"],
          ["alarmBreak", "Alarme sonore au début de la pause"],
          ["alarmExam", "Alarme sonore à la fin d'un examen"],
        ] as const).map(([k, label]) => (
          <label key={k} className="flex items-center justify-between gap-3 border-b py-2.5 text-sm last:border-0">
            {label}
            <input type="checkbox" className="size-4 accent-primary" checked={s.focus?.[k] ?? true} onChange={(e) => s.set((st) => ({ focus: { ...st.focus, [k]: e.target.checked } }))} />
          </label>
        ))}
        <p className="mt-2 text-xs text-muted-foreground">Le minuteur reste précis même si vous changez d'onglet ou d'application.</p>
      </Card>
      <Card title="Barre d'onglets">
        {s.tabOrder.map((id, i) => { const { Icon, label } = TAB_META[id]; return <Row key={id} i={i} n={s.tabOrder.length} move={moveTab}><span className="flex items-center gap-2"><Icon className="size-4" />{label}</span></Row>; })}
      </Card>
      <Card title="Widgets de l'accueil">
        {s.widgets.map((w, i) => (
          <Row key={w.id} i={i} n={s.widgets.length} move={moveW}>
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-primary" checked={w.on} onChange={() => s.set((st) => ({ widgets: st.widgets.map((x) => x.id === w.id ? { ...x, on: !x.on } : x) }))} />{WIDGET_LABEL[w.id]}</label>
          </Row>
        ))}
      </Card>
      <Card title="Matières du semestre">
        {s.subjects.map((x, i) => <Row key={x} i={i} n={s.subjects.length} move={moveS}><span className="flex items-center justify-between"><SubjectBadge subject={x} /><button aria-label="Supprimer" onClick={() => s.set((st) => ({ subjects: st.subjects.filter((y) => y !== x) }))}><Trash2 className="size-3.5 text-muted-foreground" /></button></span></Row>)}
        <div className="mt-2 flex gap-2"><Input placeholder="Nouvelle matière" value={sub} onChange={(e) => setSub(e.target.value)} /><Btn aria-label="Ajouter" onClick={() => { if (sub.trim()) s.set((st) => ({ subjects: [...st.subjects, sub.trim()] })); setSub(""); }}><Plus className="size-4" /></Btn></div>
      </Card>
      <Card title="Raccourcis de tâches" icon={<Zap className="size-4" />}>
        {(s.taskShortcuts ?? []).map((sc) => <div key={sc.id} className="flex items-center justify-between gap-2 border-b py-2 text-sm last:border-0"><span className="flex items-center gap-2">{sc.title}{sc.subject && <SubjectBadge subject={sc.subject} />}</span><button aria-label={`Supprimer ${sc.title}`} onClick={() => s.set((st) => ({ taskShortcuts: st.taskShortcuts.filter((x) => x.id !== sc.id) }))}><Trash2 className="size-3.5 text-muted-foreground" /></button></div>)}
        <div className="mt-2 flex gap-2"><Input placeholder="Intitulé du raccourci" value={scT} onChange={(e) => setScT(e.target.value)} /><Btn aria-label="Ajouter un raccourci" disabled={!scT.trim()} onClick={() => { const t = scT.trim(); if (t) s.set((st) => ({ taskShortcuts: [...(st.taskShortcuts ?? []), { id: uid(), title: t, ...(scS ? { subject: scS } : {}) }] })); setScT(""); setScS(""); }}><Plus className="size-4" /></Btn></div>
        <select aria-label="Matière du raccourci" value={scS} onChange={(e) => setScS(e.target.value)} className="mt-2 h-10 w-full rounded-lg bg-muted px-3 text-sm"><option value="">Matière (optionnelle)</option>{s.subjects.map((x) => <option key={x}>{x}</option>)}</select>
        <p className="mt-2 text-xs text-muted-foreground">Ils apparaissent sous le bloc d'ajout des Tâches.</p>
      </Card>
      <Card title="Mes lignes RATP · Dauphine" icon={<Train className="size-4" />}>
        <div className="flex flex-wrap gap-2">{s.ratpLines.map((l) => <span key={l} className="inline-flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm">{l}<Btn variant="ghost" className="h-6 px-1" aria-label={`Supprimer ${l}`} onClick={() => s.set({ ratpLines: s.ratpLines.filter((x) => x !== l) })}><Trash2 className="size-3" /></Btn></span>)}</div>
        <div className="mt-3 flex gap-2"><Input aria-label="Ligne RATP favorite" placeholder="RER A, Ligne 9…" value={line} onChange={(e) => setLine(e.target.value)} /><Btn disabled={!line.trim()} aria-label="Ajouter une ligne" onClick={() => { const l = line.trim(); if (l && !s.ratpLines.includes(l)) s.set({ ratpLines: [...s.ratpLines, l] }); setLine(""); }}><Plus className="size-4" /></Btn></div>
      </Card>
      <Card title="Citations motivantes">
        {s.quotes.map((q, i) => <div key={i} className="flex items-center justify-between gap-2 py-1.5 text-sm"><span className="italic">« {q} »</span><button aria-label="Supprimer" onClick={() => s.set((st) => ({ quotes: st.quotes.filter((_, k) => k !== i) }))}><Trash2 className="size-3.5 text-muted-foreground" /></button></div>)}
        <div className="mt-2 flex gap-2"><Input placeholder="Nouvelle citation" value={quote} onChange={(e) => setQuote(e.target.value)} /><Btn aria-label="Ajouter" onClick={() => { if (quote.trim()) s.set((st) => ({ quotes: [...st.quotes, quote.trim()] })); setQuote(""); }}><Plus className="size-4" /></Btn></div>
      </Card>
      <Card title="Raccourcis iOS & Siri" icon={<Webhook className="size-4" />}>
        <p className="mb-2 text-sm text-muted-foreground">Dans Raccourcis, ajoutez « Ouvrir l'URL » avec :</p>
        <code className="block break-all rounded-xl bg-muted p-3 text-xs">{origin}/settings?action=task&text=Acheter%20du%20pain</code>
        <p className="mt-2 text-xs text-muted-foreground">Actions : <b>task</b>, <b>note</b>, <b>habit</b> (valide l'habitude du jour).</p>
      </Card>
      <Card title="Sauvegarde locale">
        <p className="mb-3 text-sm text-muted-foreground">Toutes vos données restent sur cet appareil.</p>
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="soft" onClick={exportAll}><Download className="size-4" />Exporter</Btn>
          <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-secondary text-sm font-semibold"><Upload className="size-4" />Importer<input type="file" accept="application/json" hidden onChange={(e) => importAll(e.target.files?.[0])} /></label>
        </div>
      </Card>
      <Card title="Mode d'emploi">
        <Accordion type="multiple">
          {[
            ["Accueil", "Le rapport matinal affiche météo, cours, trajets et priorités. Le bilan du soir valide vos tâches, calcule le Burnout Meter et reporte les tâches non terminées au lendemain."],
            ["Focus", "Pomodoro (10/25/60 min) ou mode Examen (30 min à 2 h, chrono ou décompte). Après quelques secondes sans toucher l'écran, les secondes deviennent « -- ». Touchez pour réveiller."],
            ["Agenda", "Glissez un événement pour le déplacer, tirez son bord inférieur pour changer sa durée, double-tapez pour le supprimer. Les pointillés représentent le trajet."],
            ["Règles de collage (Révisions)", "Flashcards : « Question :: Réponse » par ligne. QCM : « Question | A | *Bonne | C | Explication ». La matière est reconnue même avec « la/le/les », accents ou majuscules."],
            ["Format JSON du webhook", '{ "action": "task" | "note" | "habit", "text": "…" } — passé en paramètres d\'URL à /settings.'],
            ["Dépannage", "Dictée indisponible : utilisez Safari ou Chrome et autorisez le micro. Son coupé en arrière-plan : lancez la lecture depuis l'onglet Ambiance puis verrouillez l'écran. Données perdues : restaurez votre dernière sauvegarde JSON."],
          ].map(([t, c]) => (
            <AccordionItem key={t} value={t}><AccordionTrigger className="text-sm">{t}</AccordionTrigger><AccordionContent className="text-sm text-muted-foreground">{c}</AccordionContent></AccordionItem>
          ))}
        </Accordion>
      </Card>
    </Page>
  );
}
