import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, Copy, Layers, ListChecks, Play, TextCursorInput, Mic, Trash2, Plus } from "lucide-react";
import { useFlow, uid } from "@/lib/store";
import { Btn, Input, Textarea, Pill, Segmented } from "./ui";
import { SubjectBadge } from "./StudyInsights";
import { cn } from "@/lib/utils";
import { isValidStudyQuestion, parseStudyImport, type ImportedQuestion, type StudyFormat } from "@/lib/study-import";

const formats = [
  { id: "qcm", label: "QCM", icon: ListChecks },
  { id: "flash", label: "Flashcards", icon: Layers },
  { id: "fiche", label: "Fiche de synthèse", icon: BookOpen },
  { id: "cloze", label: "Texte à trous", icon: TextCursorInput },
  { id: "feynman", label: "Feynman", icon: Mic },
] as const;
const examples: Record<StudyFormat, string> = {
  qcm: "QUESTION 1 : Quelle est la capitale économique du Brésil ?\nA) Rio de Janeiro\nB) Brasília\nC) São Paulo\nD) Salvador\nREPONSE: C\nEXPLICATION: São Paulo est le premier centre financier du pays.\n\nQUESTION 2 : Que mesure le PIB ?\nA) La richesse accumulée des ménages\n[x] B) La valeur des biens et services finaux produits\nC) Le solde commercial\nEXPLICATION: Le PIB mesure la production sur une période donnée.",
  flash: "QUESTION: Que mesure l’élasticité-prix ?\nREPONSE: La sensibilité de la demande aux variations du prix.\nEXPLICATION: Elle compare les variations relatives de quantité et de prix.\n\nQUESTION: Quand la demande est-elle élastique ?\nREPONSE: Lorsque la valeur absolue de l’élasticité dépasse 1.",
  fiche: "L’élasticité-prix\n\nDéfinition\nL’élasticité-prix mesure la sensibilité de la quantité demandée à une variation du prix.\n\nFormule\nVariation relative de la quantité / variation relative du prix.\n\nÀ retenir\nLa demande est élastique lorsque la valeur absolue dépasse 1.",
  cloze: "L’élasticité-prix mesure la sensibilité de la quantité demandée à une variation du prix. La demande est élastique lorsque la valeur absolue dépasse un.",
  feynman: "L’élasticité-prix compare la variation relative de la quantité demandée à celle du prix. Une demande élastique réagit plus que proportionnellement à une variation de prix.",
};

export function AddStudyContent({ onDone, onCancel }: { onDone: (subject: string, lessonId: string, format: StudyFormat) => void; onCancel: () => void }) {
  const s = useFlow();
  const [step, setStep] = useState(1);
  const [format, setFormat] = useState<StudyFormat>("qcm");
  const [subject, setSubject] = useState(s.subjects[0] ?? "");
  const [title, setTitle] = useState("");
  const [existingId, setExistingId] = useState("");
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState<ImportedQuestion[]>([]);
  const [error, setError] = useState("");
  const [previewMode, setPreviewMode] = useState<"edit" | "play">("edit");
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const structured = format === "qcm" || format === "flash";
  const parsed = useMemo(() => parseStudyImport(text, format === "qcm" ? "qcm" : "flash"), [text, format]);
  const existing = s.lessons.find((l) => l.id === existingId);
  const lessonTitle = existing?.title ?? title.trim();
  const validCount = drafts.filter((d) => isValidStudyQuestion(d, format === "qcm" ? "qcm" : "flash")).length;
  const update = (index: number, patch: Partial<ImportedQuestion>) => { setDrafts((ds) => ds.map((d, i) => i === index ? { ...d, ...patch } : d)); setError(""); setPicks({}); };
  const analyse = () => {
    setError("");
    if (structured && !parsed.drafts.length) { setError("Aucun bloc reconnu. Utilisez QUESTION: pour commencer chaque question."); return; }
    setDrafts(parsed.drafts); setPreviewMode("edit"); setPicks({}); setRevealed({}); setStep(3);
  };
  const save = () => {
    if (!subject || !lessonTitle || !text.trim()) return;
    if (structured && (!drafts.length || validCount !== drafts.length)) { setError("Complétez chaque carte et sélectionnez une seule bonne réponse par QCM, ou retirez les cartes incomplètes."); return; }
    const id = existingId || uid();
    s.set((st) => {
      const old = st.lessons.find((l) => l.id === id);
      const lesson = old ?? { id, subject, title: lessonTitle, content: "" };
      const updated = format === "fiche" ? { ...lesson, content: text.trim() } : format === "cloze" ? { ...lesson, cloze: text.trim() } : format === "feynman" ? { ...lesson, feynman: text.trim() } : lesson;
      return {
        lessons: old ? st.lessons.map((l) => l.id === id ? updated : l) : [...st.lessons, updated],
        cards: format === "flash" ? [...st.cards, ...drafts.map((d) => ({ id: uid(), lessonId: id, front: d.question.trim(), back: [d.response.trim(), d.explanation.trim()].filter(Boolean).join("\n\n") }))] : st.cards,
        qcms: format === "qcm" ? [...st.qcms, ...drafts.map((d) => ({ id: uid(), lessonId: id, q: d.question.trim(), choices: d.choices.map((c) => c.trim()), answer: d.answer, explain: d.explanation.trim() }))] : st.qcms,
      };
    });
    onDone(existing?.subject ?? subject, id, format);
  };
  return <section aria-label="Ajouter une leçon" className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
      <Btn variant="ghost" className="px-2" onClick={() => step === 1 ? onCancel() : setStep(step - 1)}><ArrowLeft className="size-4" />{step === 1 ? "Annuler" : "Retour"}</Btn>
      <p className="text-xs text-muted-foreground"><span className="data text-foreground">{step}/3</span> · {step === 1 ? "Format" : step === 2 ? "Contenu & leçon" : "Vérification"}</p>
    </div>
    {step === 1 ? <>
      <h2 className="font-display text-xl font-semibold">Quel contenu déposez-vous ?</h2>
      <div className="grid grid-cols-2 gap-3">{formats.map(({ id, label, icon: Icon }) => <Btn key={id} variant="ghost" className={cn("surface h-auto min-h-28 flex-col items-start gap-3 whitespace-normal p-4 text-left", `tint-${id}`)} onClick={() => { if (id !== format) { setText(""); setDrafts([]); } setFormat(id); setError(""); setStep(2); }}><Icon className="size-6" /><span className="font-display text-sm">{label}</span></Btn>)}</div>
    </> : <>
      <div className="flex flex-wrap items-center gap-2"><Pill tone={format}>{formats.find((f) => f.id === format)?.label}</Pill>{step === 3 && <><SubjectBadge subject={subject} /><h2 className="w-full break-words font-display text-lg font-semibold">{lessonTitle}</h2></>}</div>
      {step === 2 ? <>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs text-muted-foreground">Matière<select aria-label="Matière de la leçon" value={subject} onChange={(e) => { setSubject(e.target.value); setExistingId(""); }} className="h-11 w-full rounded-lg bg-muted px-3 text-sm text-foreground">{s.subjects.map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="space-y-1 text-xs text-muted-foreground">Leçon<select aria-label="Leçon nouvelle ou existante" value={existingId} onChange={(e) => setExistingId(e.target.value)} className="h-11 w-full rounded-lg bg-muted px-3 text-sm text-foreground"><option value="">Nouvelle leçon</option>{s.lessons.filter((l) => l.subject === subject).map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></label>
        </div>
        {!existingId && <Input aria-label="Titre de la leçon" placeholder="Titre de la leçon" value={title} onChange={(e) => setTitle(e.target.value)} />}
        <details className="border-y py-3"><summary className="cursor-pointer text-sm font-medium">Modèle de texte · {formats.find((f) => f.id === format)?.label}</summary><pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted p-3 font-mono text-xs text-muted-foreground">{examples[format]}</pre></details>
        <div className="flex flex-wrap items-center justify-between gap-2"><label htmlFor="study-paste" className="text-sm font-semibold">Texte à déposer</label><Btn variant="soft" className="text-xs" onClick={() => { setText(examples[format]); setError(""); }}><Copy className="size-3" />Insérer un exemple</Btn></div>
        <Textarea id="study-paste" aria-label="Texte à importer" rows={10} placeholder={structured ? "QUESTION: …\n" + (format === "qcm" ? "A) …\nB) …\nREPONSE: B\nEXPLICATION: …" : "REPONSE: …\nEXPLICATION: …") : "Collez votre texte…"} value={text} onChange={(e) => { setText(e.target.value); setError(""); }} />
        {structured && text.trim() && <p role="status" className="text-xs text-muted-foreground">{parsed.drafts.length} blocs détectés · {parsed.items.length} complets</p>}
        <Btn className="w-full" disabled={!subject || !lessonTitle || !text.trim()} onClick={analyse}>Analyser et vérifier<ArrowRight className="size-4" /></Btn>
      </> : <>
        {structured ? <>
          <div className="flex flex-wrap items-center justify-between gap-3"><p role="status" className="text-sm font-semibold">{validCount}/{drafts.length} {format === "qcm" ? "questions valides" : "cartes valides"}</p><Segmented value={previewMode} options={[{ v: "edit", l: "Modifier" }, { v: "play", l: "Tester" }]} onChange={(v) => { setPreviewMode(v); setPicks({}); setRevealed({}); }} /></div>
          {drafts.map((d, i) => <article key={i} aria-label={`Carte ${i + 1}`} className={cn("surface space-y-3 p-4", !isValidStudyQuestion(d, format === "qcm" ? "qcm" : "flash") && "border-warning")}>
            <div className="flex items-center justify-between"><Pill tone={format}>{format === "qcm" ? "Question" : "Carte"} {i + 1}</Pill><Btn variant="ghost" className="size-8 p-0" aria-label={`Supprimer la carte ${i + 1}`} title="Supprimer la carte" onClick={() => { setDrafts((ds) => ds.filter((_, k) => k !== i)); setPicks({}); setRevealed({}); }}><Trash2 className="size-4" /></Btn></div>
            {previewMode === "edit" ? <>
              <Textarea aria-label={`Question ${i + 1}`} rows={2} value={d.question} onChange={(e) => update(i, { question: e.target.value })} />
              {format === "qcm" ? <>
                {d.choices.map((c, k) => <label key={k} className="flex items-center gap-2"><input type="radio" name={`draft-answer-${i}`} aria-label={`Question ${i + 1} bonne réponse ${String.fromCharCode(65 + k)}`} className="size-4 shrink-0 accent-qcm" checked={d.answer === k} onChange={() => update(i, { answer: k })} /><span className="data text-xs text-muted-foreground">{String.fromCharCode(65 + k)}</span><Textarea aria-label={`Question ${i + 1} proposition ${String.fromCharCode(65 + k)}`} rows={2} value={c} onChange={(e) => update(i, { choices: d.choices.map((x, n) => n === k ? e.target.value : x) })} /></label>)}
                <Btn variant="ghost" className="text-xs" onClick={() => update(i, { choices: [...d.choices, ""] })}><Plus className="size-3" />Ajouter une proposition</Btn>
              </> : <Textarea aria-label={`Réponse de la carte ${i + 1}`} rows={3} value={d.response} onChange={(e) => update(i, { response: e.target.value })} />}
              <Textarea aria-label={`Explication ${i + 1}`} placeholder="Explication (facultative)" rows={2} value={d.explanation} onChange={(e) => update(i, { explanation: e.target.value })} />
              {!isValidStudyQuestion(d, format === "qcm" ? "qcm" : "flash") && <p role="alert" className="text-xs text-warning">{format === "qcm" ? "Complétez la question, les propositions et cochez une seule bonne réponse." : "Complétez la question et la réponse."}</p>}
            </> : <>
              <p className="whitespace-pre-wrap break-words font-semibold">{d.question}</p>
              {format === "qcm" ? <>{d.choices.map((c, k) => <Btn key={k} variant="soft" disabled={picks[i] !== undefined || !isValidStudyQuestion(d, "qcm")} aria-label={`Tester question ${i + 1} réponse ${String.fromCharCode(65 + k)}`} className={cn("h-auto min-h-11 w-full justify-start whitespace-pre-wrap break-words p-3 text-left", picks[i] !== undefined && (k === d.answer ? "tint-success" : k === picks[i] ? "tint-danger" : "opacity-50"))} onClick={() => setPicks({ ...picks, [i]: k })}>{c}</Btn>)}{picks[i] !== undefined && <p role="status" className="whitespace-pre-wrap text-sm text-muted-foreground">{picks[i] === d.answer ? "Correct. " : "Incorrect. "}{d.explanation}</p>}</> : <><Btn variant="soft" onClick={() => setRevealed({ ...revealed, [i]: !revealed[i] })}>{revealed[i] ? "Masquer" : "Révéler la réponse"}</Btn>{revealed[i] && <p className="whitespace-pre-wrap text-sm text-muted-foreground">{d.response}{d.explanation && `\n\n${d.explanation}`}</p>}</>}
            </>}
          </article>)}
        </> : <article className="border-y py-4"><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{text}</p></article>}
        <Btn className="h-auto min-h-11 w-full whitespace-normal py-3" disabled={structured && (!drafts.length || validCount !== drafts.length)} onClick={save}>{format === "qcm" ? <Play className="size-4 shrink-0" /> : <Check className="size-4 shrink-0" />}{format === "qcm" ? "Valider et jouer le QCM" : "Enregistrer et réviser"}</Btn>
      </>}
    </>}
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
  </section>;
}
