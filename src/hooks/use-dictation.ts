import { useEffect, useRef, useState } from "react";

interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
}
export function useDictation() {
  const recognition = useRef<Recognition | null>(null);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const clearTimer = () => { if (fallbackTimer.current) clearTimeout(fallbackTimer.current); };
  const stop = () => {
    clearTimer();
    const r = recognition.current;
    if (r) { r.onresult = null; r.onend = null; r.onerror = null; r.abort(); }
    recognition.current = null; setListening(false);
  };
  const start = (base: string, onText: (value: string) => void) => {
    stop(); setError("");
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SR) { setError("Micro indisponible sur ce navigateur. La saisie clavier reste disponible."); return; }
    const r = new SR(); recognition.current = r;
    r.lang = "fr-FR"; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      clearTimer();
      const text = Array.from(e.results).map((result) => result[0].transcript).join(" ");
      onText([base.trim(), text.trim()].filter(Boolean).join(" "));
    };
    r.onerror = (e) => { setError(e.error === "not-allowed" ? "Accès au micro refusé. Vous pouvez écrire au clavier." : "Dictée interrompue. Vous pouvez continuer au clavier."); stop(); };
    r.onend = () => { clearTimer(); recognition.current = null; setListening(false); };
    try {
      r.start(); setListening(true);
      fallbackTimer.current = setTimeout(() => { setError("Le micro ne répond pas. Continuez au clavier ou réessayez."); stop(); }, 10000);
    } catch { setError("Impossible de démarrer le micro. Continuez au clavier."); stop(); }
  };
  useEffect(() => () => { if (fallbackTimer.current) clearTimeout(fallbackTimer.current); recognition.current?.abort(); }, []);
  return { start, stop, listening, error };
}