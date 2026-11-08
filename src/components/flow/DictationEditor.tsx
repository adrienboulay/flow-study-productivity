import { useRef } from "react";
import { Keyboard, Mic, Square } from "lucide-react";
import { useDictation } from "@/hooks/use-dictation";
import { Btn } from "./ui";

export function DictationEditor({ value, onChange, rows = 5, placeholder = "Écrire…" }: { value: string; onChange: (text: string) => void; rows?: number; placeholder?: string }) {
  const d = useDictation();
  const text = useRef<HTMLTextAreaElement | null>(null);
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2">
      <Btn variant="soft" className={d.listening ? "tint-danger" : "tint-feynman"} onClick={() => d.listening ? d.stop() : d.start(value, onChange)}>{d.listening ? <Square className="size-4" /> : <Mic className="size-4" />}{d.listening ? "Arrêter" : "Dicter"}</Btn>
      <Btn variant="ghost" onClick={() => { d.stop(); text.current?.focus(); }}><Keyboard className="size-4" />Clavier</Btn>
      {d.listening && <span role="status" className="self-center text-xs text-feynman">Écoute en cours…</span>}
    </div>
    <textarea ref={text} aria-label={placeholder} rows={rows} value={value} onChange={(e) => { if (d.listening) d.stop(); onChange(e.target.value); }} placeholder={placeholder} className="w-full rounded-xl bg-muted p-4 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring" />
    {d.error && <p role="status" className="text-xs text-warning">{d.error}</p>}
  </div>;
}