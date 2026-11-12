import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Quiz, shuffleQuestions } from "@/components/flow/Quiz";
import type { Qcm } from "@/lib/store";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const qs: Qcm[] = [
  { id: "test-a", lessonId: "test", q: "Question A", choices: ["Vrai A", "Faux A"], answer: 0, explain: "Explication A" },
  { id: "test-b", lessonId: "test", q: "Question B", choices: ["Vrai B", "Faux B"], answer: 0, explain: "Explication B" },
  { id: "test-c", lessonId: "test", q: "Question C", choices: ["Vrai C", "Faux C"], answer: 0, explain: "Explication C" },
];

it("shuffles cards without deleting, duplicating or mutating them", () => {
  const result = shuffleQuestions(qs, () => 0);
  expect(result.map((q) => q.id)).toEqual(["test-b", "test-c", "test-a"]);
  expect(qs.map((q) => q.id)).toEqual(["test-a", "test-b", "test-c"]);
});

it("ends after every question exactly once and reports the final score and corrections", () => {
  vi.spyOn(Math, "random").mockReturnValue(0.99);
  const score = vi.fn();
  render(<Quiz qs={qs.slice(0, 2)} onScore={score} onExit={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Vrai A" }));
  expect(screen.getByRole("button", { name: "Vrai A" })).toBeDisabled();
  expect(score).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Suivante" }));
  fireEvent.click(screen.getByRole("button", { name: "Faux B" }));
  expect(score).toHaveBeenCalledExactlyOnceWith(1, 2);
  fireEvent.click(screen.getByRole("button", { name: "Voir le bilan" }));
  expect(screen.getByText("1/2")).toBeInTheDocument();
  expect(screen.getByText("Votre réponse : Faux B")).toBeInTheDocument();
  expect(screen.getByText("Bonne réponse : Vrai B")).toBeInTheDocument();
  expect(screen.getByText("Explication B")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Suivante" })).not.toBeInTheDocument();
});

it("reshuffles only unanswered cards and never repeats an answered question", () => {
  const random = vi.spyOn(Math, "random").mockReturnValue(0.99);
  render(<Quiz qs={qs} onExit={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Vrai A" }));
  fireEvent.click(screen.getByRole("button", { name: "Suivante" }));
  random.mockReturnValue(0);
  fireEvent.click(screen.getByRole("button", { name: "Mélanger les cartes" }));
  expect(screen.getByRole("button", { name: "Vrai C" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Vrai C" }));
  fireEvent.click(screen.getByRole("button", { name: "Suivante" }));
  expect(screen.getByRole("button", { name: "Vrai B" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Vrai A" })).not.toBeInTheDocument();
});

it("returns to the QCM lessons when exiting the completed session", () => {
  const exit = vi.fn();
  render(<Quiz qs={qs.slice(0, 1)} onExit={exit} />);
  fireEvent.click(screen.getByRole("button", { name: "Vrai A" }));
  fireEvent.click(screen.getByRole("button", { name: "Voir le bilan" }));
  fireEvent.click(screen.getAllByRole("button", { name: "Retour aux leçons QCM" })[0]);
  expect(exit).toHaveBeenCalledOnce();
});