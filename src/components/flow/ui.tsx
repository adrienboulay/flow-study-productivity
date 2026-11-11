import { useLocation } from "@tanstack/react-router";
import { TAB_META } from "@/components/flow/TabBar";
import type { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Page({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-12 pb-44 animate-rise">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          {subtitle && <p className="eyebrow mb-1">{subtitle}</p>}
           <h1 className="break-words font-display text-3xl font-bold tracking-tight">{title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <PageIcon />
          {action}
        </div>
      </header>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

export function Card({ title, icon, children, className, right }: { title?: string; icon?: ReactNode; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <section className={cn("surface p-4", className)}>
      {title && (
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-sm font-semibold tracking-tight text-foreground/85">{icon}{title}</h2>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

const tones = { success: "tint-success", warning: "tint-warning", danger: "tint-danger", uni: "tint-uni", primary: "tint-primary", muted: "tint-muted", fiche: "tint-fiche", flash: "tint-flash", qcm: "tint-qcm", cloze: "tint-cloze", feynman: "tint-feynman" } as const;
export type Tone = keyof typeof tones;
export function Pill({ tone = "muted", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn("satin-pill inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide", tones[tone], className)}>{children}</span>;
}

export function Btn({ variant = "solid", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "solid" | "soft" | "ghost" | "danger" }) {
  const v = {
    solid: "bg-primary text-primary-foreground",
    soft: "bg-secondary text-secondary-foreground",
    ghost: "text-foreground hover:bg-accent",
    danger: "tint-danger",
  }[variant];
  return <button {...p} className={cn("inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-40", variant !== "ghost" && "satin-control", v, className)} />;
}

export function Input(p: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cn("h-11 w-full rounded-lg bg-muted px-4 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring", p.className)} />;
}
export function Textarea(p: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={cn("w-full rounded-lg bg-muted p-4 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring", p.className)} />;
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { v: T; l: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-lg bg-muted p-1 no-scrollbar">
      {options.map((o) => (
        <Btn key={o.v} variant="ghost" onClick={() => onChange(o.v)} aria-pressed={value === o.v} className={cn("h-auto flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition", value === o.v ? "satin-control bg-card text-foreground" : "text-muted-foreground")}>
          {o.l}
        </Btn>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>;
}

/** Simple pointer-based reorder list (touch + mouse). */
export function useReorder<T>(items: T[], onChange: (next: T[]) => void) {
  return (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const n = [...items]; const [x] = n.splice(from, 1); n.splice(to, 0, x); onChange(n);
  };
}

export function dictate(onText: (t: string) => void) {
  const SR = (window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }).SpeechRecognition
    ?? (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;
  if (!SR) { alert("La dictée vocale n'est pas disponible sur ce navigateur."); return; }
  const r = new SR(); r.lang = "fr-FR"; r.interimResults = false;
  r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0].transcript).join(" "));
  r.start();
}
interface SpeechRec { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; start: () => void }

export function download(name: string, text: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}
export async function share(title: string, text: string) {
  if (navigator.share) { try { await navigator.share({ title, text }); return; } catch { return; } }
  await navigator.clipboard.writeText(text); alert("Copié dans le presse-papiers");
}

function PageIcon() {
  const { pathname } = useLocation();
  const meta = Object.values(TAB_META).find((m) => (m.to === "/" ? pathname === "/" : pathname.startsWith(m.to)));
  if (!meta) return null;
  const { Icon } = meta;
  const key = pathname.split("/")[1] ?? "";
  const tone = ({ agenda: "text-warning", study: "text-fiche", notes: "text-fiche", tasks: "text-success", habits: "text-success", sounds: "text-muted-foreground", settings: "text-muted-foreground" } as Record<string, string>)[key] ?? "text-primary";
  return <Icon aria-hidden className={cn("size-9 opacity-90", tone)} strokeWidth={1.6} />;
}
