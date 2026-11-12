import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AddStudyContent } from "@/components/flow/AddStudyContent";
import { useFlow } from "@/lib/store";

vi.mock("@/components/flow/StudyInsights", () => ({ SubjectBadge: ({ subject }: { subject: string }) => <span>{subject}</span> }));
afterEach(cleanup);

it("saves corrected QCM drafts as playable questions and opens the QCM format", () => {
  const original = useFlow.getState();
  const done = vi.fn();
  useFlow.getState().set({ lessons: [], qcms: [], subjects: ["Statistiques"] });
  render(<AddStudyContent onDone={done} onCancel={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: /^QCM$/ }));
  fireEvent.change(screen.getByLabelText("Titre de la leçon"), { target: { value: "Probabilités" } });
  fireEvent.change(screen.getByLabelText("Texte à importer"), { target: { value: "Q: Probabilité certaine ?\nA) 0\nB) 1\nEXPLICATION: Un événement certain a une probabilité de 1." } });
  fireEvent.click(screen.getByRole("button", { name: "Analyser et vérifier" }));
  expect(screen.getByRole("button", { name: "Valider et jouer le QCM" })).toBeDisabled();
  fireEvent.click(screen.getByLabelText("Question 1 bonne réponse B"));
  fireEvent.click(screen.getByRole("button", { name: "Valider et jouer le QCM" }));
  const state = useFlow.getState();
  expect(state.qcms).toHaveLength(1);
  expect(state.qcms[0]).toMatchObject({ lessonId: state.lessons[0].id, q: "Probabilité certaine ?", choices: ["0", "1"], answer: 1, explain: "Un événement certain a une probabilité de 1." });
  expect(done).toHaveBeenCalledWith("Statistiques", state.lessons[0].id, "qcm");
  act(() => useFlow.setState(original));
});