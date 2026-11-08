import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDictation } from "@/hooks/use-dictation";

class MockRecognition {
  static latest: MockRecognition;
  lang = ""; continuous = false; interimResults = false;
  onresult: ((e: { results: { transcript: string }[][] }) => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  start = vi.fn(); abort = vi.fn(); stop = vi.fn();
  constructor() { MockRecognition.latest = this; }
}
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
describe("Streaming voice input", () => {
  it("replaces interim speech instead of duplicating it", () => {
    vi.stubGlobal("SpeechRecognition", MockRecognition);
    const text = vi.fn(); const { result } = renderHook(() => useDictation());
    act(() => result.current.start("Début", text));
    const r = MockRecognition.latest;
    expect(r.interimResults).toBe(true);
    expect(r.lang).toBe("fr-FR");
    act(() => r.onresult?.({ results: [[{ transcript: "une" }]] }));
    act(() => r.onresult?.({ results: [[{ transcript: "une phrase" }]] }));
    expect(text.mock.calls.map(([t]) => t)).toEqual(["Début une", "Début une phrase"]);
  });
  it("keyboard interruption stops recording and ignores subsequent speech", () => {
    vi.stubGlobal("SpeechRecognition", MockRecognition);
    const { result } = renderHook(() => useDictation());
    act(() => result.current.start("", vi.fn()));
    const r = MockRecognition.latest;
    act(() => result.current.stop());
    expect(r.abort).toHaveBeenCalled();
    expect(r.onresult).toBeNull();
    expect(result.current.listening).toBe(false);
  });
  it("stops a stalled microphone and offers keyboard fallback", () => {
    vi.useFakeTimers(); vi.stubGlobal("SpeechRecognition", MockRecognition);
    const { result } = renderHook(() => useDictation());
    act(() => result.current.start("", vi.fn()));
    act(() => vi.advanceTimersByTime(10000));
    expect(result.current.listening).toBe(false);
    expect(result.current.error).not.toBe("");
    expect(MockRecognition.latest.abort).toHaveBeenCalled();
  });
});