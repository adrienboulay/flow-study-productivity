export type StudyFormat = "fiche" | "flash" | "qcm" | "cloze" | "feynman";
export interface ImportedQuestion { question: string; response: string; explanation: string; choices: string[]; answer: number }
export interface StudyImport { items: ImportedQuestion[]; drafts: ImportedQuestion[]; warnings: string[] }
export function isValidStudyQuestion(item: ImportedQuestion, mode: "flash" | "qcm") {
  return !!item.question.trim() && (mode === "flash" ? !!item.response.trim() : item.choices.length >= 2 && item.choices.every((c) => !!c.trim()) && Number.isInteger(item.answer) && item.answer >= 0 && item.answer < item.choices.length);
}
/** Local, explicit-answer parsing; incomplete blocks remain available for correction. */
export function parseStudyImport(text: string, mode: "flash" | "qcm"): StudyImport {
  type Block = { question: string; response: string; explanation: string; choices: { label: string; text: string; marked: boolean }[] };
  const blocks: Block[] = [];
  let current: Block | undefined;
  let field: "question" | "response" | "explanation" | "choice" = "question";
  const start = (question: string) => { current = { question, response: "", explanation: "", choices: [] }; blocks.push(current); field = "question"; };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\*\*/g, "").replace(/^\s*#{1,6}\s*/, "").trim();
    if (!line || /^```|^---+$/.test(line)) continue;
    if (mode === "flash" && line.includes("::")) { const [q, ...r] = line.split("::"); start(q.trim()); if (current) current.response = r.join("::").trim(); continue; }
    const explicit = line.match(/^(?:question|q)\s*(?:\d+)?\s*[:.)-]\s*(.*)$/i);
    if (explicit) { start(explicit[1]); continue; }
    const numbered = line.match(/^\d+\s*[.)]\s*(.+)$/);
    // Numeric proposals belong to the current unanswered QCM, not a new question.
    if (numbered && !(mode === "qcm" && current && !current.response && field !== "explanation")) { start(numbered[1]); continue; }
    if (!current) continue;
    const response = line.match(/^(?:bonne\s+r[ée]ponse|r[ée]ponse(?:\s+correcte)?|answer|r)\s*[:：-]\s*(.*)$/i);
    const explain = line.match(/^(?:explication|explanation|justification|note)\s*[:：-]\s*(.*)$/i);
    if (response) { field = "response"; current.response = response[1]; continue; }
    if (explain) { field = "explanation"; current.explanation = explain[1]; continue; }
    const marked = /^\s*(?:[-•]\s*)?(?:\[x\]|\*|✓|✅)/i.test(line);
    const clean = line.replace(/^[-•]\s*/, "").replace(/^(?:\[[ xX]\]|\*|✓|✅)\s*/, "");
    const choice = clean.match(/^([A-Ha-h]|[1-8])\s*(?:[).:\-]|(?=\s))\s*(.+)$/);
    const bullet = /^[-•]\s+|^\[[ xX]\]\s+|^\*\s+/.test(line);
    if (mode === "qcm" && (choice || bullet) && field !== "explanation" && field !== "response") {
      current.choices.push({ label: choice ? choice[1].toUpperCase() : String.fromCharCode(65 + current.choices.length), text: choice ? choice[2] : clean, marked }); field = "choice";
    } else if (field === "choice") {
      const last = current.choices.at(-1); if (last) last.text += `\n${line}`;
    } else current[field] += `${current[field] ? "\n" : ""}${line}`;
  }
  const items: ImportedQuestion[] = [], drafts: ImportedQuestion[] = [], warnings: string[] = [];
  blocks.forEach((b, index) => {
    const label = b.response.match(/^([A-H]|[1-8])(?:\s*[).:\-]|\s|$)/i)?.[1]?.toUpperCase();
    const explicitMatches = b.choices.map((c, i) => (c.label === label || c.text.toLocaleLowerCase() === b.response.toLocaleLowerCase()) ? i : -1).filter((i) => i >= 0);
    const markedMatches = b.choices.map((c, i) => c.marked ? i : -1).filter((i) => i >= 0);
    const candidates = [...new Set([...explicitMatches, ...markedMatches])];
    const answer = candidates.length === 1 && (!b.response || explicitMatches.length === 1) ? candidates[0] : -1;
    const item = { question: b.question, response: b.response, explanation: b.explanation, choices: b.choices.map((c) => c.text), answer };
    drafts.push(item);
    if (!isValidStudyQuestion(item, mode)) { warnings.push(`Question ${index + 1} ignorée : ${mode === "qcm" ? "choix ou bonne réponse non reconnus" : "réponse manquante"}.`); return; }
    items.push(item);
  });
  return { items, drafts, warnings };
}
