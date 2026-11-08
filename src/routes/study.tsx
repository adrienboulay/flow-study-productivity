import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Siren, Plus, Mic, Share, Shuffle } from "lucide-react";
import { Page, Card, Btn, Input, Textarea, Pill, Empty, Segmented, dictate, share } from "@/components/flow/ui";
import { useFlow, uid, matchSubject, similarity, type Card as FCard, type Qcm } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/study")({
  head: () => ({
    meta: [
      { title: "Révisions — Flow" },
      { name: "description", content: "Fiches, flashcards, QCM, texte à trous et méthode Feynman." },
      { property: "og:title", content: "Révisions — Flow" },
      { property: "og:description", content: "Votre suite d'apprentissage actif." },
    ],
  }),
  component: Study,
});

type Mode = "fiche" | "flash" | "qcm" | "cloze" | "feynman" | "add" | "panic";
const MODES: { v: Mode; l: string }[] = [
  { v: "fiche", l: "📑 Fiches" }, { v: "flash", l: "⚡ Flash" }, { v: "qcm", l: "🎯 QCM" },
  { v: "cloze", l: "✏️ Trous" }, { v: "feynman", l: "🎙️ Feynman" }, { v: "add", l: "＋ Ajouter" },
];
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

function Study() {
  const s = useFlow();
  const [subject, setSubject] = useState(s.subjects[0] ?? "");
  const lessons = s.lessons.filter((l) => l.subject === subject);
  const [lessonId, setLessonId] = useState(lessons[0]?.id ?? "");
  const lesson = s.lessons.find((l) => l.id === lessonId);
  const [mode, setMode] = useState<Mode>("fiche");
  const count = (id: string) => ({ c: s.cards.filter((x) => x.lessonId === id).length, q: s.qcms.filter((x) => x.lessonId === id).length });

  return (
    <Page title="Révisions" subtitle="Study Hub" action={<Btn variant="danger" onClick={() => setMode("panic")}><Siren className="size-4" />J-1</Btn>}>
      <div className="grid grid-cols-2 gap-2">
        <select className="h-11 rounded-xl bg-card px-3 text-sm font-medium" value={subject} onChange={(e) => { setSubject(e.target.value); setLessonId(s.lessons.find((l) => l.subject === e.target.value)?.id ?? ""); }}>
          {s.subjects.map((x) => <option key={x}>{x}</option>)}
        </select>
        <select className="h-11 rounded-xl bg-card px-3 text-sm font-medium" value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
          <option value="">Leçon…</option>
          {lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
        </select>
      </div>
      {lesson && <div className="flex flex-wrap gap-1"><Pill tone="primary">📑 Fiche</Pill><Pill tone="warning">⚡ {count(lesson.id).c}</Pill><Pill tone="uni">🎯 {count(lesson.id).q}</Pill><Pill tone="success">✏️ Trous</Pill><Pill>🎙️ Feynman</Pill></div>}
      <Segmented value={mode} onChange={setMode} options={MODES} />
      {mode === "panic" ? <Panic /> : mode === "add" ? <AddContent onDone={(sub, id) => { setSubject(sub); setLessonId(id); setMode("fiche"); }} />
        : !lesson ? <Empty>Choisissez une leçon ou ajoutez-en une.</Empty>
        : mode === "fiche" ? <Card title={lesson.title} right={<button onClick={() => share(lesson.title, lesson.content)} aria-label="Partager"><Share className="size-4" /></button>}><p className="whitespace-pre-wrap text-sm leading-relaxed">{lesson.content}</p></Card>
        : mode === "flash" ? <Flash cards={s.cards.filter((c) => c.lessonId === lesson.id)} />
        : mode === "qcm" ? <Quiz qs={s.qcms.filter((q) => q.lessonId === lesson.id)} />
        : mode === "cloze" ? <Cloze text={lesson.content} />
        : <Feynman text={lesson.content} />}
    </Page>
  );
}

function Flash({ cards }: { cards: FCard[] }) {
  const set = useFlow((s) => s.set);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  if (!cards.length) return <Empty>Aucune flashcard.</Empty>;
  const c = cards[i % cards.length];
  const rate = (r: number) => { set((s) => ({ cards: s.cards.map((x) => x.id === c.id ? { ...x, lastRating: r, ratedAt: Date.now() } : x) })); setFlip(false); setI(i + 1); };
  return (
    <div className="space-y-4">
      <button onClick={() => setFlip(!flip)} className="flip-card block h-56 w-full">
        <div className={cn("flip-inner h-full", flip && "flipped")}>
          <div className="flip-face surface grid place-items-center p-6 text-lg font-semibold">{c.front}</div>
          <div className="flip-face flip-back surface grid place-items-center p-6 text-base">{c.back}</div>
        </div>
      </button>
      <p className="text-center text-xs text-muted-foreground">{(i % cards.length) + 1}/{cards.length} · touchez pour retourner</p>
      {flip && <div className="grid grid-cols-5 gap-2">{[1, 2, 3, 4, 5].map((r) => <Btn key={r} variant="soft" className={r <= 2 ? "tint-danger" : r === 3 ? "tint-warning" : "tint-success"} onClick={() => rate(r)}>{r}</Btn>)}</div>}
    </div>
  );
}

function Quiz({ qs }: { qs: Qcm[] }) {
  const set = useFlow((s) => s.set);
  const list = useMemo(() => shuffle(qs).map((q) => ({ ...q, order: shuffle(q.choices.map((_, k) => k)) })), [qs]);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  if (!list.length) return <Empty>Aucun QCM.</Empty>;
  const q = list[i % list.length];
  const answer = (k: number) => {
    setPick(k);
    set((s) => ({ qcms: s.qcms.map((x) => x.id === q.id ? { ...x, failedAt: k === q.answer ? undefined : Date.now() } : x) }));
  };
  return (
    <Card title={`Question ${(i % list.length) + 1}/${list.length}`}>
      <p className="mb-4 font-semibold">{q.q}</p>
      <div className="space-y-2">
        {q.order.map((k) => (
          <button key={k} disabled={pick !== null} onClick={() => answer(k)} className={cn("w-full rounded-xl p-3 text-left text-sm font-medium", pick === null ? "bg-muted" : k === q.answer ? "tint-success" : k === pick ? "tint-danger" : "bg-muted opacity-50")}>{q.choices[k]}</button>
        ))}
      </div>
      {pick !== null && <><p className="mt-4 rounded-xl bg-muted p-3 text-sm">{pick === q.answer ? "✅ Correct. " : "❌ Incorrect — ajouté au suivi d'erreurs. "}{q.explain}</p>
        <Btn className="mt-3 w-full" onClick={() => { setPick(null); setI(i + 1); }}>Suivante</Btn></>}
    </Card>
  );
}

function Cloze({ text }: { text: string }) {
  const [pct, setPct] = useState(30);
  const [seed, setSeed] = useState(0);
  const [shown, setShown] = useState<Set<number>>(new Set());
  const [expert, setExpert] = useState(false);
  const [copy, setCopy] = useState("");
  const words = text.split(/(\s+)/);
  const hidden = useMemo(() => {
    const idx = words.map((w, i) => (/\w{4,}/.test(w) ? i : -1)).filter((i) => i >= 0);
    return new Set(shuffle(idx).slice(0, Math.round((idx.length * pct) / 100)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, pct, seed]);
  return (
    <Card title="Texte à trous" right={<button onClick={() => { setSeed(seed + 1); setShown(new Set()); }} aria-label="Mélanger"><Shuffle className="size-4" /></button>}>
      <div className="mb-3 flex flex-wrap gap-1">{[15, 30, 50, 75, 100].map((p) => <button key={p} onClick={() => setPct(p)}><Pill tone={pct === p ? "primary" : "muted"}>{p}%</Pill></button>)}
        <button onClick={() => setExpert(!expert)}><Pill tone={expert ? "uni" : "muted"}>Recopie expert</Pill></button></div>
      {expert ? (
        <><Textarea rows={6} value={copy} onChange={(e) => setCopy(e.target.value)} placeholder="Recopiez la leçon de mémoire…" />
          <p className="mt-2 text-sm">Fidélité : <b>{Math.round(similarity(copy, text) * 100)}%</b></p></>
      ) : (
        <p className="text-sm leading-loose">{words.map((w, i) => hidden.has(i) && !shown.has(i)
          ? <button key={i} onClick={() => setShown(new Set(shown).add(i))} className="mx-0.5 inline-block rounded-md bg-muted px-1 text-transparent">{w}</button>
          : <span key={i}>{w}</span>)}</p>
      )}
    </Card>
  );
}

function Feynman({ text }: { text: string }) {
  const [said, setSaid] = useState("");
  const score = said ? similarity(said, text) : 0;
  const tone = score > 0.6 ? "success" : score > 0.3 ? "warning" : "danger";
  return (
    <Card title="Feynman / Blurting">
      <p className="mb-3 text-sm text-muted-foreground">Expliquez la leçon à voix haute, comme à un enfant.</p>
      <Btn className="w-full" onClick={() => dictate((t) => setSaid((p) => `${p} ${t}`.trim()))}><Mic className="size-4" />Parler</Btn>
      <Textarea rows={4} className="mt-3" value={said} onChange={(e) => setSaid(e.target.value)} placeholder="…ou tapez votre explication" />
      {said && <div className="mt-3 flex items-center gap-2"><Pill tone={tone}>{Math.round(score * 100)}% des concepts clés</Pill><span className="text-xs text-muted-foreground">{tone === "success" ? "Excellent" : tone === "warning" ? "À compléter" : "À revoir"}</span></div>}
    </Card>
  );
}

function Panic() {
  const s = useFlow();
  const week = Date.now() - 7 * 864e5;
  const weak = s.cards.filter((c) => (c.lastRating ?? 5) <= 2 && (c.ratedAt ?? 0) > week);
  const failed = s.qcms.filter((q) => (q.failedAt ?? 0) > week);
  return (
    <div className="space-y-4">
      <Card title="Crash Course J-1"><p className="text-sm text-muted-foreground">{weak.length} cartes faibles · {failed.length} QCM ratés (7 derniers jours)</p></Card>
      {weak.length > 0 && <Flash cards={weak} />}
      {failed.length > 0 && <Quiz qs={failed} />}
      {!weak.length && !failed.length && <Empty>Rien à rattraper. Bravo !</Empty>}
    </div>
  );
}

function AddContent({ onDone }: { onDone: (subject: string, lessonId: string) => void }) {
  const s = useFlow();
  const [sub, setSub] = useState(""); const [title, setTitle] = useState(""); const [content, setContent] = useState("");
  const [cards, setCards] = useState(""); const [qcm, setQcm] = useState("");
  const matched = sub ? matchSubject(sub, s.subjects) : undefined;
  const save = () => {
    const subject = matched ?? sub.trim(); if (!subject || !title.trim()) return;
    const id = uid();
    const fc = cards.split("\n").map((l) => l.split("::")).filter((p) => p.length === 2).map(([f, b]) => ({ id: uid(), lessonId: id, front: f.trim(), back: b.trim() }));
    const qs = qcm.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((p) => p.length >= 4).map((p) => {
      const choices = p.slice(1, -1); const correct = choices.findIndex((c) => c.startsWith("*"));
      return { id: uid(), lessonId: id, q: p[0], choices: choices.map((c) => c.replace(/^\*/, "")), answer: Math.max(0, correct), explain: p[p.length - 1] };
    });
    s.set((st) => ({ subjects: st.subjects.includes(subject) ? st.subjects : [...st.subjects, subject], lessons: [...st.lessons, { id, subject, title, content }], cards: [...st.cards, ...fc], qcms: [...st.qcms, ...qs] }));
    onDone(subject, id);
  };
  return (
    <Card title="Nouvelle leçon">
      <div className="space-y-2">
        <Input placeholder="Matière (ex. « la micro-économie »)" value={sub} onChange={(e) => setSub(e.target.value)} />
        {sub && <p className="text-xs">{matched ? <Pill tone="success">→ {matched}</Pill> : <Pill tone="warning">Nouvelle matière</Pill>}</p>}
        <Input placeholder="Titre de la leçon" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Textarea rows={5} placeholder="Contenu de la fiche (collez votre cours)" value={content} onChange={(e) => setContent(e.target.value)} />
        <Textarea rows={3} placeholder={"Flashcards — une par ligne :\nQuestion :: Réponse"} value={cards} onChange={(e) => setCards(e.target.value)} />
        <Textarea rows={3} placeholder={"QCM — une par ligne :\nQuestion | Choix A | *Bonne réponse | Choix C | Explication"} value={qcm} onChange={(e) => setQcm(e.target.value)} />
        <Btn className="w-full" onClick={save}><Plus className="size-4" />Enregistrer</Btn>
      </div>
    </Card>
  );
}
