import { useRouterState } from "@tanstack/react-router";

const tones: Record<string, string> = {
  agenda: "agenda", study: "study", notes: "study", tasks: "growth", habits: "growth", sounds: "neutral", settings: "neutral",
};

export function BackgroundAura() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const key = path.split("/")[1] ?? "";
  if (key === "focus") return null;
  return <div aria-hidden className="app-aura" data-tone={tones[key] ?? "home"} />;
}
