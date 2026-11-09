import { useEffect, useRef, useState } from "react";

interface RecognitionResult extends ArrayLike<{ transcript: string }> { isFinal?: boolean }
interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
}

/**
 * Streaming dictation: final segments are committed as they arrive and only the
 * in-flight interim segment is replaced, so no word is ever duplicated or lost.
 * If the browser auto-stops after a silence while the user still wants to
 * dictate, recognition restarts immediately to avoid dropped words.
 */
export function useDictation() {
  const recognition = useRef<Recognition | null>(null);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = useRef(false);
  const finals = useRef("");
  const base = useRef("");
  const emit = useRef<(value: string) => void>(() => {});
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");

  const clearTimer = () => { if (fallbackTimer.current) clearTimeout(fallbackTimer.current); };

  const stop = () => {
    active.current = false;
    clearTimer();
    const r = recognition.current;
    if (r) { r.onresult = null; r.onend = null; r.onerror = null; r.abort(); }
    recognition.current = null;
    setListening(false);
  };

  const launch = () => {
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SR) return false;
    const r = new SR();
    recognition.current = r;
    r.lang = "fr-FR"; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      clearTimer();
      let interim = "";
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finals.current = [finals.current, res[0].transcript.trim()].filter(Boolean).join(" ");
        else interim = res[0].transcript;
      }
      emit.current([base.current, finals.current, interim.trim()].filter(Boolean).join(" "));
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed") { setError("Accès au micro refusé. Vous pouvez écrire au clavier."); stop(); }
      else if (e.error === "no-speech" || e.error === "network") { /* onend will restart while active */ }
      else { setError("Dictée interrompue. Vous pouvez continuer au clavier."); stop(); }
    };
    r.onend = () => {
      clearTimer();
      recognition.current = null;
      if (active.current) {
        // Browser stopped after a silence: restart instantly so no word is lost.
        if (!launch()) { active.current = false; setListening(false); }
      } else setListening(false);
    };
    try {
      r.start();
      return true;
    } catch { recognition.current = null; return false; }
  };

  const start = (initial: string, onText: (value: string) => void) => {
    stop();
    setError("");
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    if (!w.SpeechRecognition && !w.webkitSpeechRecognition) { setError("Micro indisponible sur ce navigateur. La saisie clavier reste disponible."); return; }
    base.current = initial.trim();
    finals.current = "";
    emit.current = onText;
    active.current = true;
    if (launch()) {
      setListening(true);
      fallbackTimer.current = setTimeout(() => { setError("Le micro ne répond pas. Continuez au clavier ou réessayez."); stop(); }, 10000);
    } else { active.current = false; setError("Impossible de démarrer le micro. Continuez au clavier."); }
  };

  useEffect(() => () => { active.current = false; if (fallbackTimer.current) clearTimeout(fallbackTimer.current); recognition.current?.abort(); }, []);
  return { start, stop, listening, error };
}
