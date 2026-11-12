import { useState } from "react";
import { ArrowLeft, Check, Shuffle, X } from "lucide-react";
import { Btn, Card, Empty, Pill } from "./ui";
import { useFlow, type Qcm } from "@/lib/store";
import { cn } from "@/lib/utils";

export function shuffleQuestions<T>(items: T[], random = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function Quiz({ qs, onReview, onScore, onExit }: {
  qs: Qcm[];
  onReview?: () => void;
  onScore?: (score: number, total: number) => void;
  onExit: () => void;
}) {
  const set = useFlow((s) => s.set);
  const [list, setList] = useState(() => shuffleQuestions(qs).map((q) => ({ ...q, order: shuffleQuestions(q.choices.map((_, k) => k)) })));
  const [answers, setAnswers] = useState<number[]>([]);
  const [i, setI] = useState(0);
  const correct = answers.reduce((sum, pick, index) => sum + (pick === list[index]?.answer ? 1 : 0), 0);
  if (!list.length) return <Empty>Aucun QCM.</Empty>;

  if (i >= list.length) return (
    <div className="space-y-4">
      <Card title="Bilan du QCM" className="border-qcm/20" right={<Pill tone="qcm">Terminé</Pill>}>
        <p className="data text-3xl font-semibold text-qcm">{correct}/{list.length}</p>
        <p className="mt-2 text-sm text-muted-foreground">{Math.round(correct / list.length * 100)} % de réussite · {list.length - correct} erreur{list.length - correct > 1 ? "s" : ""}</p>
        <Btn className="mt-4 h-auto min-h-11 w-full whitespace-normal py-3" onClick={onExit}><ArrowLeft className="size-4 shrink-0" />Retour aux leçons QCM</Btn>
      </Card>
      <section aria-label="Compte rendu des réponses" className="space-y-3">
        {list.map((q, index) => {
          const ok = answers[index] === q.answer;
          return <Card key={q.id} title={`Question ${index + 1}`} right={<Pill tone={ok ? "success" : "danger"}>{ok ? <Check className="size-3" /> : <X className="size-3" />}{ok ? "Correct" : "Incorrect"}</Pill>}>
            <p className="break-words font-semibold">{q.q}</p>
            <p className={cn("mt-2 whitespace-pre-wrap break-words text-sm", ok ? "text-success" : "text-danger")}>Votre réponse : {q.choices[answers[index]]}</p>
            {!ok && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-success">Bonne réponse : {q.choices[q.answer]}</p>}
            {q.explain && <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{q.explain}</p>}
          </Card>;
        })}
      </section>
      <Btn variant="soft" className="h-auto min-h-11 w-full whitespace-normal py-3" onClick={onExit}><ArrowLeft className="size-4 shrink-0" />Retour aux leçons QCM</Btn>
    </div>
  );

  const q = list[i];
  const pick = answers[i];
  const answer = (k: number) => {
    if (pick !== undefined) return;
    const next = [...answers, k];
    setAnswers(next);
    onReview?.();
    if (next.length === list.length) onScore?.(correct + (k === q.answer ? 1 : 0), list.length);
    set((s) => ({ qcms: s.qcms.map((x) => x.id === q.id ? { ...x, failedAt: k === q.answer ? undefined : Date.now() } : x) }));
  };
  return <div className="space-y-3">
    <div className="flex justify-end"><Btn variant="ghost" disabled={pick !== undefined || list.length - i < 2} onClick={() => setList((current) => [...current.slice(0, i), ...shuffleQuestions(current.slice(i))])}><Shuffle className="size-4" />Mélanger les cartes</Btn></div>
    <Card className="border-qcm/20" title={`Question ${i + 1}/${list.length}`} right={<Pill tone="qcm">{correct} bonne{correct > 1 ? "s" : ""}</Pill>}>
      <p className="mb-4 break-words font-semibold">{q.q}</p>
      <div className="space-y-2">{q.order.map((k) => <Btn key={k} variant="soft" disabled={pick !== undefined} onClick={() => answer(k)} className={cn("h-auto min-h-11 w-full justify-start whitespace-pre-wrap break-words border p-3 text-left text-sm", pick !== undefined && (k === q.answer ? "tint-success" : k === pick ? "tint-danger" : "opacity-50"))}>{q.choices[k]}</Btn>)}</div>
      {pick !== undefined && <>
        <p role="status" className="mt-4 whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-sm">{pick === q.answer ? "Correct. " : "Incorrect — ajouté au suivi d’erreurs. "}{q.explain}</p>
        <Btn className="mt-3 w-full" onClick={() => setI(i + 1)}>{i === list.length - 1 ? "Voir le bilan" : "Suivante"}</Btn>
      </>}
    </Card>
  </div>;
}