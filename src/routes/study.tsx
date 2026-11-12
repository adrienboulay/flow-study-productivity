import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Siren, Share, Shuffle, ArrowLeft, ChevronDown, ChevronRight, BookOpen, Loader, GraduationCap, Plus } from "lucide-react";
import { Page, Card, Btn, Textarea, Pill, Empty, share } from "@/components/flow/ui";
import { useFlow, todayKey, similarity, type Card as FCard, type Lesson, type Qcm } from "@/lib/store";
import { AddStudyContent } from "@/components/flow/AddStudyContent";
import { SubjectBadge } from "@/components/flow/StudyInsights";
import { DictationEditor } from "@/components/flow/DictationEditor";
import { daysUntil, nearestExams, recentLessons, relativeDay } from "@/lib/insights";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/study")({
  validateSearch: (s: Record<string, unknown>): { lesson?: string } => ({ lesson: typeof s["lesson"] === "string" ? s["lesson"] : undefined }),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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
  { v: "fiche", l: "Fiches" }, { v: "flash", l: "Flashcards" }, { v: "qcm", l: "QCM" },
  { v: "cloze", l: "Texte à trous" }, { v: "feynman", l: "Feynman" },
];
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

function methodLessons(s: { lessons: Lesson[]; cards: FCard[]; qcms: Qcm[] }, mode: Mode) {
  return s.lessons.filter((l) =>
    mode === "fiche" ? !!l.content
    : mode === "cloze" ? !!l.cloze
    : mode === "feynman" ? !!l.feynman
    : mode === "flash" ? s.cards.some((c) => c.lessonId === l.id)
    : mode === "qcm" ? s.qcms.some((q) => q.lessonId === l.id)
    : false);
}

function Study() {
  const s = useFlow();
  const search = Route.useSearch();
  const requested = s.lessons.find((l) => l.id === search.lesson);
  const [lessonId, setLessonId] = useState(requested?.id ?? "");
  const [mode, setMode] = useState<Mode>("fiche");
  const lesson = s.lessons.find((l) => l.id === lessonId);
  const markReview = () => { if (lessonId) s.set((st) => ({ lessons: st.lessons.map((l) => l.id === lessonId ? { ...l, reviewedAt: Date.now() } : l) })); };
  useEffect(() => { if (requested) setLessonId(requested.id); }, [search.lesson]);
  const setScore = (sc: number, tot: number) => { if (lessonId) s.set((st) => ({ lessons: st.lessons.map((l) => l.id === lessonId ? { ...l, qcmScore: sc, qcmTotal: tot } : l) })); };
  const setClozePct = (pct: number) => { if (lessonId) s.set((st) => ({ lessons: st.lessons.map((l) => l.id === lessonId ? { ...l, clozePct: pct } : l) })); };

  return (
    <Page title="Révisions" subtitle="Study Hub" action={<div className="flex gap-2"><Btn aria-label="Ajouter une leçon" onClick={() => { setMode("add"); setLessonId(""); }}><Plus className="size-4" /></Btn><Btn variant="danger" onClick={() => { setMode("panic"); setLessonId(""); }}><Siren className="size-4" />J-1</Btn></div>}>
      {mode !== "add" && <><StudyDashboard onPick={setLessonId} />
      <div role="tablist" aria-label="Formats de révision" className="flex gap-2 overflow-x-auto px-1 py-3 no-scrollbar">{MODES.map((m) => <Btn role="tab" aria-selected={mode === m.v} key={m.v} variant="ghost" className={cn("satin-control h-10 shrink-0 text-xs", { fiche: "tint-fiche", flash: "tint-flash", qcm: "tint-qcm", cloze: "tint-cloze", feynman: "tint-feynman", add: "tint-muted", panic: "tint-danger" }[m.v], mode === m.v && "themed-selected ring-1 ring-current")} onClick={() => { setMode(m.v); setLessonId(""); }}>{m.l}</Btn>)}</div></>}
      {mode === "panic" ? <Panic /> : mode === "add" ? <AddStudyContent onCancel={() => setMode("fiche")} onDone={(_sub, id, format) => { setLessonId(id); setMode(format); }} />
        : !lesson ? <SubjectBrowser mode={mode} onPick={setLessonId} />
        : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Btn variant="ghost" className="h-8 px-2 text-xs" onClick={() => setLessonId("")}><ArrowLeft className="size-4" />Matières</Btn>
              <SubjectBadge subject={lesson.subject} />
              <Btn variant="ghost" className="h-8 px-2 text-xs" onClick={markReview}>Valider la révision</Btn>
            </div>
            {mode === "fiche" ? <Card className="border-fiche/20" title={lesson.title} right={<button onClick={() => share(lesson.title, lesson.content)} aria-label="Partager"><Share className="size-4" /></button>}><p className="whitespace-pre-wrap text-sm leading-relaxed">{lesson.content}</p></Card>
            : mode === "flash" ? <Flash key={lesson.id} cards={s.cards.filter((c) => c.lessonId === lesson.id)} onReview={markReview} />
            : mode === "qcm" ? <Quiz key={lesson.id} qs={s.qcms.filter((q) => q.lessonId === lesson.id)} onReview={markReview} onScore={setScore} />
            : mode === "cloze" ? <Cloze key={lesson.id} text={lesson.cloze ?? lesson.content} onPct={setClozePct} />
            : <Feynman key={lesson.id} text={lesson.feynman ?? lesson.content} />}
          </>
        )}
    </Page>
  );
}

/** Dashboard: recent lessons, in-progress lessons, lessons tied to upcoming exams. */
function StudyDashboard({ onPick }: { onPick: (id: string) => void }) {
  const s = useFlow();
  const recent = recentLessons(s.lessons);
  const inProgress = s.lessons.filter((l) =>
    s.cards.some((c) => c.lessonId === l.id && (c.lastRating ?? 0) <= 3)
    || (l.qcmTotal != null && (l.qcmScore ?? 0) < l.qcmTotal)
    || (!l.reviewedAt && (l.content || l.cloze || l.feynman)),
  ).slice(0, 3);
  const upcoming = nearestExams(s.exams);
  const examLessons = s.lessons.filter((l) => upcoming.some((e) => e.subject === l.subject)).slice(0, 3);
  const sections: { title: string; icon: React.ReactNode; list: Lesson[]; empty: string; badge?: (l: Lesson) => React.ReactNode }[] = [
    { title: "Dernières leçons", icon: <BookOpen className="size-4 text-fiche" />, list: recent, empty: "Aucune révision enregistrée." },
    { title: "En cours", icon: <Loader className="size-4 text-flash" />, list: inProgress, empty: "Rien en cours." },
    { title: "Liées aux examens", icon: <GraduationCap className="size-4 text-qcm" />, list: examLessons, empty: "Aucun examen à venir.", badge: (l) => { const e = upcoming.find((x) => x.subject === l.subject); return e ? <Pill tone={daysUntil(e.date) <= 2 ? "danger" : daysUntil(e.date) <= 7 ? "warning" : "success"}>J-{daysUntil(e.date)}</Pill> : null; } },
  ];
  return (
    <section className="grid gap-3 sm:grid-cols-3">
      {sections.map((sec) => (
        <div key={sec.title} className="surface min-w-0 p-3">
          <h3 className="mb-2 flex items-center gap-2 eyebrow">{sec.icon}{sec.title}</h3>
          {sec.list.length ? sec.list.map((l) => (
            <button key={l.id} onClick={() => onPick(l.id)} className="flex w-full items-center gap-2 rounded-md px-1 py-1.5 text-left hover:bg-accent">
              <span className="min-w-0 flex-1 break-words text-xs font-medium">{l.title}</span>
              {sec.badge?.(l)}
            </button>
          )) : <p className="py-1 text-[11px] text-muted-foreground">{sec.empty}</p>}
        </div>
      ))}
    </section>
  );
}

/** Subject buttons with stats; expandable lesson previews per learning method. */
function SubjectBrowser({ mode, onPick }: { mode: Mode; onPick: (id: string) => void }) {
  const s = useFlow();
  const [open, setOpen] = useState<string | null>(null);
  const lessons = methodLessons(s, mode);
  const groups = s.subjects
    .map((name) => ({ name, lessons: lessons.filter((l) => l.subject === name) }))
    .filter((g) => g.lessons.length);
  if (!groups.length) return <Empty>Aucun contenu pour cette méthode. Ajoutez-en avec le bouton + en haut.</Empty>;
  return (
    <div className="space-y-2">
      {groups.map(({ name, lessons: ls }) => {
        const last = Math.max(0, ...ls.map((l) => l.reviewedAt ?? 0));
        let avg: number | null = null;
        if (mode === "qcm") { const scored = ls.filter((l) => l.qcmTotal); if (scored.length) avg = Math.round((scored.reduce((a, l) => a + (l.qcmScore ?? 0) / (l.qcmTotal ?? 1), 0) / scored.length) * 100); }
        if (mode === "flash") { const rated = s.cards.filter((c) => ls.some((l) => l.id === c.lessonId) && c.lastRating != null); if (rated.length) avg = Math.round((rated.reduce((a, c) => a + (c.lastRating ?? 0), 0) / rated.length / 5) * 100); }
        const expanded = open === name;
        return (
          <div key={name} className={cn("surface overflow-hidden", expanded && "themed-selected", `tint-${mode}`)}>
            <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => setOpen(expanded ? null : name)} aria-expanded={expanded}>
              <SubjectBadge subject={name} />
              <span className="min-w-0 flex-1 text-xs text-muted-foreground">
                {ls.length} leçon{ls.length > 1 ? "s" : ""}{avg != null && ` · réussite ${avg}%`}{last > 0 && ` · ${relativeDay(todayKey(new Date(last)))}`}
              </span>
              <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180")} />
            </button>
            {expanded && (
              <div className="border-t">
                {ls.map((l) => (
                  <button key={l.id} className="flex w-full items-center gap-3 border-b p-3 text-left last:border-0 hover:bg-accent" onClick={() => onPick(l.id)}>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-medium">{l.title}</p>
                      <p className="text-[11px] text-muted-foreground">{l.reviewedAt ? `vue ${relativeDay(todayKey(new Date(l.reviewedAt)))}` : "jamais révisée"}</p>
                      <LessonProgress mode={mode} lesson={l} cards={s.cards.filter((c) => c.lessonId === l.id)} />
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function LessonProgress({ mode, lesson, cards }: { mode: Mode; lesson: Lesson; cards: FCard[] }) {
  if (mode === "qcm" && lesson.qcmTotal) return <p className="mt-1"><Pill tone="qcm">Dernier score : {lesson.qcmScore ?? 0}/{lesson.qcmTotal}</Pill></p>;
  if (mode === "flash" && cards.length) return <FlashBar cards={cards} />;
  if (mode === "cloze" && lesson.clozePct != null) return <p className="mt-1"><Pill tone="cloze">{lesson.clozePct}% de mots cachés</Pill></p>;
  return null;
}

/** Segmented mastery bar: blue = perfectly known, green/orange/red = weaker, grey = unrated. */
function FlashBar({ cards }: { cards: FCard[] }) {
  const groups = [
    { n: cards.filter((c) => c.lastRating === 5).length, cls: "bg-primary" },
    { n: cards.filter((c) => c.lastRating === 4).length, cls: "bg-success" },
    { n: cards.filter((c) => c.lastRating === 3).length, cls: "bg-warning" },
    { n: cards.filter((c) => c.lastRating != null && c.lastRating <= 2).length, cls: "bg-danger" },
    { n: cards.filter((c) => c.lastRating == null).length, cls: "bg-muted-foreground/30" },
  ];
  return (
    <div className="mt-1.5">
      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
        {groups.map((g, i) => g.n > 0 && <div key={i} className={g.cls} style={{ width: `${(g.n / cards.length) * 100}%` }} />)}
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">{cards.filter((c) => c.lastRating === 5).length}/{cards.length} parfaitement sues</p>
    </div>
  );
}

function Flash({ cards, onReview }: { cards: FCard[]; onReview?: () => void }) {
  const set = useFlow((s) => s.set);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  if (!cards.length) return <Empty>Aucune flashcard.</Empty>;
  const c = cards[i % cards.length];
  const rate = (r: number) => { onReview?.(); set((s) => ({ cards: s.cards.map((x) => x.id === c.id ? { ...x, lastRating: r, ratedAt: Date.now() } : x) })); setFlip(false); setI(i + 1); };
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

function Quiz({ qs, onReview, onScore }: { qs: Qcm[]; onReview?: () => void; onScore?: (score: number, total: number) => void }) {
  const set = useFlow((s) => s.set);
  const [list] = useState(() => shuffle(qs).map((q) => ({ ...q, order: shuffle(q.choices.map((_, k) => k)) })));
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  if (!list.length) return <Empty>Aucun QCM.</Empty>;
  const q = list[i % list.length];
  const answer = (k: number) => {
    setPick(k);
    onReview?.();
    const ok = k === q.answer;
    const next = correct + (ok ? 1 : 0);
    setCorrect(next);
    onScore?.(next, list.length);
    set((s) => ({ qcms: s.qcms.map((x) => x.id === q.id ? { ...x, failedAt: ok ? undefined : Date.now() } : x) }));
  };
  return (
    <Card className="border-qcm/20" title={`Question ${(i % list.length) + 1}/${list.length}`} right={<Pill tone="qcm">{correct} bonne{correct > 1 ? "s" : ""}</Pill>}>
      <p className="mb-4 font-semibold">{q.q}</p>
      <div className="space-y-2">
        {q.order.map((k) => (
          <button key={k} disabled={pick !== null} onClick={() => answer(k)} className={cn("w-full rounded-md border p-3 text-left text-sm font-medium", pick === null ? "bg-muted" : k === q.answer ? "tint-success" : k === pick ? "tint-danger" : "bg-muted opacity-50")}>{q.choices[k]}</button>
        ))}
      </div>
      {pick !== null && <><p className="mt-4 rounded-md bg-muted p-3 text-sm">{pick === q.answer ? "✅ Correct. " : "❌ Incorrect — ajouté au suivi d'erreurs. "}{q.explain}</p>
        <Btn className="mt-3 w-full" onClick={() => { setPick(null); setI(i + 1); }}>Suivante</Btn></>}
    </Card>
  );
}

function Cloze({ text, onPct }: { text: string; onPct?: (pct: number) => void }) {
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
  const choose = (p: number) => { setPct(p); onPct?.(p); };
  return (
    <Card className="border-cloze/20" title="Texte à trous" right={<button onClick={() => { setSeed(seed + 1); setShown(new Set()); }} aria-label="Mélanger"><Shuffle className="size-4" /></button>}>
      <div className="mb-3 flex flex-wrap gap-1">{[15, 30, 50, 75, 100].map((p) => <button key={p} onClick={() => choose(p)}><Pill tone={pct === p ? "primary" : "muted"}>{p}%</Pill></button>)}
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
    <Card className="border-feynman/20" title="Feynman / Blurting">
      <p className="mb-3 text-sm text-muted-foreground">Expliquez la leçon à voix haute, comme à un enfant.</p>
      <DictationEditor value={said} onChange={setSaid} placeholder="Votre explication" />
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
