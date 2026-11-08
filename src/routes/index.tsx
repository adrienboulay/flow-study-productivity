import type React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Sun, Moon, CloudSun, Flame, Timer, Zap, Clock, Cake, Train, Quote, Target, Gauge } from "lucide-react";
import { Page, Card, Pill, Btn, Segmented, Textarea } from "@/components/flow/ui";
import { useFlow, todayKey, streakOf, freeSlots, fmtH, type WidgetId } from "@/lib/store";
import { StudyInsights, SubjectBadge } from "@/components/flow/StudyInsights";
import { cognitiveLoad } from "@/lib/insights";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Accueil — Flow" },
      { name: "description", content: "Rapport matinal, bilan du soir et tableau de bord personnalisable." },
      { property: "og:title", content: "Accueil — Flow" },
      { property: "og:description", content: "Votre journée en un coup d'œil." },
    ],
  }),
  component: Home,
});

const WMO: Record<number, string> = { 0: "Ciel clair", 1: "Peu nuageux", 2: "Nuageux", 3: "Couvert", 45: "Brouillard", 51: "Bruine", 61: "Pluie", 63: "Pluie", 71: "Neige", 80: "Averses", 95: "Orage" };

function Weather() {
  const [w, setW] = useState<{ t: number; code: number; max: number; min: number } | null>(null);
  useEffect(() => {
    fetch("https://api.open-meteo.com/v1/forecast?latitude=48.871&longitude=2.274&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FParis&forecast_days=1")
      .then((r) => r.json())
      .then((d) => setW({ t: d.current.temperature_2m, code: d.current.weather_code, max: d.daily.temperature_2m_max[0], min: d.daily.temperature_2m_min[0] }))
      .catch(() => {});
  }, []);
  return (
    <Card title="Météo · Paris" icon={<CloudSun className="size-4" />}>
      {w ? (
        <div className="flex items-end justify-between">
          <span className="text-5xl font-light tracking-tight">{Math.round(w.t)}°</span>
          <div className="text-right text-sm text-muted-foreground"><p>{WMO[w.code] ?? "—"}</p><p>↑{Math.round(w.max)}° ↓{Math.round(w.min)}°</p></div>
        </div>
      ) : <p className="text-sm text-muted-foreground">Chargement…</p>}
    </Card>
  );
}

function Home() {
  const hour = new Date().getHours();
  const [mode, setMode] = useState<"morning" | "evening">(hour >= 18 ? "evening" : "morning");
  const s = useFlow();
  const today = todayKey();
  const quote = useMemo(() => s.quotes[new Date().getDate() % Math.max(1, s.quotes.length)], [s.quotes]);
  const todayEvents = s.events.filter((e) => e.date === today).sort((a, b) => a.start - b.start);
  const birthdays = s.events.filter((e) => e.kind === "birthday" && e.date.slice(5) === today.slice(5));
  const topTasks = s.tasks.filter((t) => t.status !== "done").slice(0, 3);
  const commute = todayEvents.reduce((a, e) => a + (e.commute ?? 0) * (e.roundTrip ? 2 : 1), 0);

  const widgets: Record<WidgetId, React.ReactElement> = {
    overview: (
      <Card key="overview" title="Aperçu du jour" icon={<Target className="size-4" />}>
        <div className="grid grid-cols-3 gap-2 text-center">
          <Stat n={s.tasks.filter((t) => t.status === "done").length} l="Faites" />
          <Stat n={s.tasks.filter((t) => t.status !== "done").length} l="Restantes" />
          <Stat n={todayEvents.length} l="Événements" />
        </div>
      </Card>
    ),
    streak: (
      <Card key="streak" title="Séries" icon={<Flame className="size-4" />}>
        <div className="flex flex-wrap gap-2">
          {s.habits.map((h) => <Pill key={h.id} tone="warning">🔥 {streakOf(h.log)} · {h.name}</Pill>)}
        </div>
      </Card>
    ),
    pomodoro: (
      <Card key="pomodoro" title="Pomodoro rapide" icon={<Timer className="size-4" />}>
        <div className="flex gap-2">
          {[10, 25, 60].map((m) => (
            <Link key={m} to="/focus" search={{ m }} className="flex-1 rounded-xl bg-muted py-3 text-center text-sm font-semibold">{m} min</Link>
          ))}
        </div>
      </Card>
    ),
    flashcard: (() => {
      const c = s.cards[new Date().getDate() % Math.max(1, s.cards.length)];
      return (
        <Card key="flashcard" title="Carte du jour" icon={<Zap className="size-4" />}>
          {c ? <details><summary className="cursor-pointer text-sm font-medium">{c.front}</summary><p className="mt-2 text-sm text-muted-foreground">{c.back}</p></details> : <p className="text-sm text-muted-foreground">Aucune carte.</p>}
        </Card>
      );
    })(),
    freetime: (
      <Card key="freetime" title="Créneaux libres" icon={<Clock className="size-4" />}>
        <div className="flex flex-wrap gap-2">
          {freeSlots(s.events, today).map(([a, b]) => <Pill key={a} tone="success">{fmtH(a)} – {fmtH(b)}</Pill>)}
        </div>
      </Card>
    ),
  };

  return (
    <Page subtitle={new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} title={mode === "morning" ? "Bonjour" : "Bonsoir"}>
      <StudyInsights />
      <Segmented value={mode} onChange={setMode} options={[{ v: "morning", l: <span className="flex items-center justify-center gap-1"><Sun className="size-3.5" />Rapport matinal</span> }, { v: "evening", l: <span className="flex items-center justify-center gap-1"><Moon className="size-3.5" />Bilan du soir</span> }]} />
      {mode === "morning" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Weather />
            <Card title="Trajets & alertes" icon={<Train className="size-4" />}>
              <p className="text-2xl font-semibold">{commute} min</p>
              <p className="text-sm text-muted-foreground">de trajet prévu aujourd'hui</p>
              <div className="mt-3 flex flex-wrap gap-2">{s.ratpLines.map((line) => <a key={line} href={ratpUrl(line)} target="_blank" rel="noopener noreferrer" className="tint-primary rounded-lg px-3 py-2 text-xs font-semibold">{line} ↗</a>)}</div>
              <p className="mt-2 text-xs text-muted-foreground">{s.ratpLines.length ? "Info trafic : consulter RATP" : "Aucune ligne favorite configurée."}</p>
            </Card>
          </div>
          <Card title="Cours & événements" icon={<Clock className="size-4" />}>
            {todayEvents.length ? todayEvents.map((e) => (
              <div key={e.id} className="flex items-center justify-between border-b py-2 last:border-0">
                <span className="text-sm font-medium">{e.title}</span>
                <span className="text-xs text-muted-foreground">{fmtH(e.start)} – {fmtH(e.end)}</span>
              </div>
            )) : <p className="text-sm text-muted-foreground">Journée libre.</p>}
          </Card>
          {birthdays.length > 0 && <Card title="Anniversaires" icon={<Cake className="size-4" />}>{birthdays.map((b) => <p key={b.id} className="text-sm">🎂 {b.title}</p>)}</Card>}
          <Card title="Priorités" icon={<Target className="size-4" />}>
            {topTasks.map((t) => <div key={t.id} className="py-2"><p className="text-sm">{t.oneThing && "⭐ "}{t.title}</p><SubjectBadge subject={t.subject} /></div>)}
          </Card>
          {s.widgets.filter((w) => w.on).map((w) => widgets[w.id])}
          <QuoteCard q={quote} />
        </>
      ) : <Evening quote={quote} />}
    </Page>
  );
}

function Stat({ n, l }: { n: number; l: string }) {
  return <div className="rounded-xl bg-muted py-3"><p className="text-2xl font-semibold">{n}</p><p className="text-[11px] text-muted-foreground">{l}</p></div>;
}
function QuoteCard({ q }: { q?: string }) {
  return <Card><p className="flex gap-2 text-sm italic text-muted-foreground"><Quote className="size-4 shrink-0" />{q}</p></Card>;
}

function Evening({ quote }: { quote?: string }) {
  const s = useFlow();
  const today = todayKey();
  const existing = s.journal.find((j) => j.date === today);
  const [gratitude, setG] = useState(existing?.gratitude ?? "");
  const [stress, setS] = useState(existing?.stress ?? "");
  const [load, setLoad] = useState(existing?.load ?? 5);
  const open = s.tasks.filter((t) => t.status !== "done");
  const one = s.tasks.find((t) => t.oneThing);
  const { score: burnout, tone, urgent, near, automatic } = cognitiveLoad(s.tasks, s.exams, load);

  const save = () => {
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    s.set((st) => ({
      journal: [...st.journal.filter((j) => j.date !== today), { date: today, gratitude, stress, load }],
      tasks: st.tasks.map((t) => (t.status !== "done" && t.due && t.due <= today ? { ...t, due: todayKey(tomorrow) } : t)),
    }));
  };

  return (
    <>
      {one && (
        <Card title="The One Thing" icon={<Target className="size-4" />}>
          <div className="flex items-center justify-between"><span className="text-sm font-medium">{one.title}</span>
            <Btn variant={one.status === "done" ? "soft" : "solid"} onClick={() => s.set((st) => ({ tasks: st.tasks.map((t) => t.id === one.id ? { ...t, status: "done" } : t) }))}>{one.status === "done" ? "Validé ✓" : "Valider"}</Btn>
          </div>
        </Card>
      )}
      <Card title="Tâches & habitudes">
        {s.tasks.map((t) => (
          <label key={t.id} className="flex items-center gap-3 py-1.5 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={t.status === "done"} onChange={(e) => s.set((st) => ({ tasks: st.tasks.map((x) => x.id === t.id ? { ...x, status: e.target.checked ? "done" : "todo" } : x) }))} />
            {t.title}
          </label>
        ))}
        {s.habits.map((h) => (
          <label key={h.id} className="flex items-center gap-3 py-1.5 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={h.log.includes(today)} onChange={() => s.set((st) => ({ habits: st.habits.map((x) => x.id === h.id ? { ...x, log: x.log.includes(today) ? x.log.filter((d) => d !== today) : [...x.log, today] } : x) }))} />
            🔥 {h.name}
          </label>
        ))}
      </Card>
      <Card title="Micro-journal">
        <div className="space-y-2">
          <Textarea rows={2} placeholder="Je suis reconnaissant pour…" value={gratitude} onChange={(e) => setG(e.target.value)} />
          <Textarea rows={2} placeholder="Ce qui m'a stressé…" value={stress} onChange={(e) => setS(e.target.value)} />
        </div>
      </Card>
      <Card title="Burnout Meter" icon={<Gauge className="size-4" />} right={<Pill tone={tone}>{burnout}%</Pill>}>
        <div className={`load-track mb-3 ${tone === "success" ? "text-success" : tone === "warning" ? "text-warning" : "text-danger"}`}><progress aria-label="Charge cognitive" max={100} value={burnout} /></div>
        <p className="mb-3 text-sm font-semibold">{tone === "success" ? "Charge équilibrée" : tone === "warning" ? "Charge soutenue" : "Besoin de récupération"}</p>
        <div className="mb-4 flex flex-wrap gap-2"><Pill tone="warning">{urgent} tâches urgentes</Pill><Pill tone="uni">{near} examens sous 7 jours</Pill><Pill>Charge planifiée {automatic}%</Pill></div>
        <p className="mb-2 text-xs text-muted-foreground">Charge mentale ressentie : {load}/10</p>
        <input aria-label="Charge mentale ressentie" type="range" min={0} max={10} step={0.1} value={load} onChange={(e) => setLoad(+e.target.value)} className={tone === "success" ? "w-full accent-success" : tone === "warning" ? "w-full accent-warning" : "w-full accent-danger"} />
      </Card>
      <Btn className="w-full" onClick={save}>Clôturer la journée · reporter {open.length} tâche(s)</Btn>
      <QuoteCard q={quote} />
    </>
  );
}

function ratpUrl(line: string) {
  const rer = line.match(/^RER\s*([A-E])$/i);
  if (rer) return `https://www.ratp.fr/infos-trafic/rer/${rer[1].toLowerCase()}`;
  const metro = line.match(/^(?:ligne|métro|metro|m)\s*(\d{1,2})(bis)?$/i);
  if (metro && Number(metro[1]) >= 1 && Number(metro[1]) <= 14) return `https://www.ratp.fr/infos-trafic/metro/${metro[1]}${metro[2] ?? ""}`;
  return "https://www.ratp.fr/infos-trafic";
}
