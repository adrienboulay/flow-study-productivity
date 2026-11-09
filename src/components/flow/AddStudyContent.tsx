import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Plus } from "lucide-react";
import { useFlow, uid } from "@/lib/store";
import { Btn, Input, Textarea } from "./ui";
import { SubjectBadge } from "./StudyInsights";
import { cn } from "@/lib/utils";
import { parseStudyImport } from "@/lib/study-import";

type Format = "fiche" | "flash" | "qcm" | "cloze" | "feynman";
const formats: { id: Format; label: string; tone: string }[] = [
  { id: "fiche", label: "Ajouter une Fiche", tone: "tint-fiche" },
  { id: "flash", label: "Ajouter des Flashcards", tone: "tint-flash" },
  { id: "qcm", label: "Ajouter un QCM", tone: "tint-qcm" },
  { id: "cloze", label: "Ajouter un Texte à trous", tone: "tint-cloze" },
  { id: "feynman", label: "Ajouter Feynman", tone: "tint-feynman" },
];
export function AddStudyContent({ onDone }: { onDone: (subject: string, lessonId: string) => void }) {
  const s = useFlow();
  const [step, setStep] = useState(1);
  const [subject, setSubject] = useState(s.subjects[0] ?? "");
  const [title, setTitle] = useState("");
  const [existingId, setExistingId] = useState("");
  const [format, setFormat] = useState<Format>("fiche");
  const [texts, setTexts] = useState({ fiche: "", cloze: "", feynman: "" });
  const [front, setFront] = useState(""); const [back, setBack] = useState("");
  const [question, setQuestion] = useState(""); const [choices, setChoices] = useState(["", "", "", ""]);
  const [answer, setAnswer] = useState(0); const [explain, setExplain] = useState("");
  const [saved, setSaved] = useState("");
  const [createdId, setCreatedId] = useState("");
  const [bulk, setBulk] = useState("");
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const existing = s.lessons.find((l) => l.id === existingId);
  const lessonTitle = existing?.title ?? title.trim();
  const parsed = parseStudyImport(bulk, format === "qcm" ? "qcm" : "flash");
  const save = () => {
    setError("");
    const id = existingId || createdId || uid();
    const actualSubject = existing?.subject ?? subject;
    if (!actualSubject || !lessonTitle) return;
    const group = importing && (format === "flash" || format === "qcm");
    if (group && (!preview || !parsed.items.length)) { setError("Analysez le texte et vérifiez l’aperçu avant d’enregistrer."); return; }
    const flashcards = group ? parsed.items.map((i) => [i.question, [i.response, i.explanation].filter(Boolean).join("\n\n")]) : [[front.trim(), back.trim()]];
    if (format === "flash" && flashcards.some((p) => p.length !== 2 || !p[0] || !p[1])) { setError("Chaque flashcard doit contenir une question et une réponse."); return; }
    if (format === "qcm" && !group && (!question.trim() || choices.some((c) => !c.trim()))) { setError("Complétez la question et les quatre réponses."); return; }
    if ((format === "fiche" || format === "cloze" || format === "feynman") && !texts[format].trim()) { setError("Ajoutez le texte avant d’enregistrer."); return; }
    s.set((st) => {
      const old = st.lessons.find((l) => l.id === id);
      const lesson = old ?? { id, subject: actualSubject, title: lessonTitle, content: "" };
      const updated = format === "fiche" ? { ...lesson, content: texts.fiche.trim() } : format === "cloze" ? { ...lesson, cloze: texts.cloze.trim() } : format === "feynman" ? { ...lesson, feynman: texts.feynman.trim() } : lesson;
      return {
        lessons: old ? st.lessons.map((l) => l.id === id ? updated : l) : [...st.lessons, updated],
        cards: format === "flash" ? [...st.cards, ...flashcards.map(([f, b]) => ({ id: uid(), lessonId: id, front: f, back: b }))] : st.cards,
        qcms: format === "qcm" ? [...st.qcms, ...(group ? parsed.items.map((i) => ({ id: uid(), lessonId: id, q: i.question, choices: i.choices, answer: i.answer, explain: i.explanation })) : [{ id: uid(), lessonId: id, q: question.trim(), choices: choices.map((c) => c.trim()), answer, explain: explain.trim() }])] : st.qcms,
      };
    });
    setCreatedId(id); setSaved(group ? `${parsed.items.length} ${format === "flash" ? "cartes" : "questions"} enregistrées` : "Contenu enregistré"); setFront(""); setBack(""); setBulk(""); setPreview(false); setQuestion(""); setChoices(["", "", "", ""]); setExplain("");
  };
  return <section className="space-y-4 border-t pt-4">
    <div className="flex items-center gap-3 text-xs font-semibold"><span className={step === 1 ? "text-primary" : "text-muted-foreground"}>1 · Matière & leçon</span><ArrowRight className="size-3" /><span className={step === 2 ? "text-primary" : "text-muted-foreground"}>2 · Format</span></div>
    {step === 1 ? <div className="space-y-3">
      <label className="block text-xs text-muted-foreground">Matière<select aria-label="Matière de la leçon" value={subject} onChange={(e) => { setSubject(e.target.value); setExistingId(""); setCreatedId(""); }} className="mt-1 h-11 w-full rounded-xl bg-muted px-3 text-sm text-foreground">{s.subjects.map((x) => <option key={x}>{x}</option>)}</select></label>
      <select aria-label="Leçon nouvelle ou existante" value={existingId} onChange={(e) => { setExistingId(e.target.value); setCreatedId(""); }} className="h-11 w-full rounded-xl bg-muted px-3 text-sm"><option value="">Nouvelle leçon</option>{s.lessons.filter((l) => l.subject === subject).map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select>
      {!existingId && <Input placeholder="Titre de la leçon" value={title} onChange={(e) => setTitle(e.target.value)} />}
      <Btn className="w-full" disabled={!subject || !lessonTitle} onClick={() => setStep(2)}>Continuer<ArrowRight className="size-4" /></Btn>
    </div> : <>
      <div className="flex items-center gap-2"><Btn variant="ghost" className="px-2" aria-label="Revenir à la matière" onClick={() => { setStep(1); setSaved(""); }}><ArrowLeft className="size-4" /></Btn><div className="min-w-0"><p className="break-words text-sm font-semibold">{lessonTitle}</p><SubjectBadge subject={subject} /></div></div>
      <div role="tablist" aria-label="Format à ajouter" className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">{formats.map((f) => <Btn key={f.id} role="tab" aria-selected={format === f.id} variant="ghost" className={cn("h-auto min-h-10 shrink-0 text-xs", f.tone, format === f.id && "ring-1 ring-current")} onClick={() => { setFormat(f.id); setSaved(""); setError(""); setPreview(false); }}>{f.label}</Btn>)}</div>
      {(format === "flash" || format === "qcm") && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={importing} onChange={(e) => { setImporting(e.target.checked); setPreview(false); }} />Import en masse · Gemini</label>}
      {importing && (format === "flash" || format === "qcm") ? <div className="space-y-3">
        <Textarea aria-label="Texte à importer" rows={8} placeholder={format === "flash" ? "QUESTION: …\nREPONSE: …\nEXPLICATION: …" : "1. Question…\nA) …\nB) …\nREPONSE: B\nEXPLICATION: …"} value={bulk} onChange={(e) => { setBulk(e.target.value); setPreview(false); setSaved(""); }} />
        <Btn variant="soft" disabled={!bulk.trim()} onClick={() => setPreview(true)}>Analyser le texte<ArrowRight className="size-4" /></Btn>
        {preview && <section aria-label="Aperçu de l’import" className="space-y-3 border-t pt-3"><p role="status" className="text-sm font-semibold">{parsed.items.length} {format === "flash" ? "cartes détectées" : "questions détectées"}</p>
          {parsed.warnings.map((w, i) => <p key={i} className="text-xs text-warning">{w}</p>)}
          {!parsed.items.length && <p role="alert" className="text-sm text-warning">Aucune question complète reconnue.</p>}
          <div className="max-h-80 overflow-y-auto divide-y">{parsed.items.map((item, i) => <article key={i} className="py-3 text-sm"><p className="whitespace-pre-wrap font-semibold">{i + 1}. {item.question}</p>{item.choices.map((c, k) => <p key={k} className={k === item.answer ? "text-success" : "text-muted-foreground"}>{String.fromCharCode(65 + k)}) {c}{k === item.answer && " ✓"}</p>)}{format === "flash" && <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{item.response}</p>}{item.explanation && <p className="mt-2 whitespace-pre-wrap text-xs text-muted-foreground">{item.explanation}</p>}</article>)}</div>
        </section>}
      </div> : format === "flash" ? <div className="space-y-3"><Input placeholder="Question de la flashcard" value={front} onChange={(e) => setFront(e.target.value)} /><Textarea placeholder="Réponse de la flashcard" value={back} onChange={(e) => setBack(e.target.value)} rows={3} /></div>
      : format === "qcm" ? <div className="space-y-3"><Input placeholder="Question du QCM" value={question} onChange={(e) => setQuestion(e.target.value)} /><div className="space-y-2">{choices.map((c, i) => <label key={i} className="flex items-center gap-3"><input type="radio" name="correct-answer" aria-label={`Bonne réponse ${i + 1}`} checked={answer === i} onChange={() => setAnswer(i)} className="accent-qcm" /><Input aria-label={`Réponse ${i + 1}`} placeholder={`Réponse ${i + 1}`} value={c} onChange={(e) => setChoices(choices.map((x, k) => k === i ? e.target.value : x))} /></label>)}</div><Textarea rows={2} placeholder="Explication de la réponse" value={explain} onChange={(e) => setExplain(e.target.value)} /></div>
      : <Textarea rows={8} placeholder={format === "fiche" ? "Contenu de la fiche" : format === "cloze" ? "Texte à mémoriser" : "Texte de référence Feynman"} value={texts[format]} onChange={(e) => setTexts({ ...texts, [format]: e.target.value })} />}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {saved && <p role="status" className="flex items-center gap-2 text-sm text-success"><Check className="size-4" />{saved}</p>}
      <div className="flex flex-wrap gap-2"><Btn disabled={importing && (format === "flash" || format === "qcm") && (!preview || !parsed.items.length)} onClick={save}><Plus className="size-4" />{importing && (format === "flash" || format === "qcm") ? "Valider l’import" : "Enregistrer ce format"}</Btn>{(createdId || existingId) && <Btn variant="soft" onClick={() => onDone(subject, existingId || createdId)}>Terminer<Check className="size-4" /></Btn>}</div>
    </>}
  </section>;
}