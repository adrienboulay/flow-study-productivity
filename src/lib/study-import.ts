export interface ImportedQuestion { question: string; response: string; explanation: string; choices: string[]; answer: number }
export interface StudyImport { items: ImportedQuestion[]; warnings: string[] }
/** Deterministic local parser; never guesses a correct QCM answer. */
export function parseStudyImport(text: string, mode: "flash" | "qcm"): StudyImport {
  const blocks: { question: string; response: string; explanation: string; choices: { label: string; text: string }[] }[] = [];
  let current: typeof blocks[number] | undefined;
  let field: "question" | "response" | "explanation" = "question";
  const start = (q: string) => { current = { question: q, response: "", explanation: "", choices: [] }; blocks.push(current); field = "question"; };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\*\*/g, "").replace(/^\s*[-•]\s*/, "").trim();
    if (!line || /^```|^#{1,6}\s|^---+$/.test(line)) continue;
    if (mode === "flash" && line.includes("::")) { const [q, ...r] = line.split("::"); start(q.trim()); if (current) current.response = r.join("::").trim(); continue; }
    const q = line.match(/^(?:(?:question|q)\s*(?:\d+)?\s*[:.)-]|\d+\s*[.)])\s*(.+)$/i);
    if (q) { start(q[1]); continue; }
    if (!current) continue;
    const response = line.match(/^(?:bonne\s+r[ée]ponse|r[ée]ponse(?:\s+correcte)?|answer|r)\s*[:：-]\s*(.*)$/i);
    const explain = line.match(/^(?:explication|explanation|justification)\s*[:：-]\s*(.*)$/i);
    const choice = line.match(/^([A-Ha-h]|[1-8])\s*[).:\-]\s*(.+)$/);
    if (response) { field = "response"; current.response = response[1]; }
    else if (explain) { field = "explanation"; current.explanation = explain[1]; }
    else if (choice && mode === "qcm") current.choices.push({ label: choice[1].toUpperCase(), text: choice[2] });
    else current[field] += `${current[field] ? "\n" : ""}${line}`;
  }
  const items: ImportedQuestion[] = [], warnings: string[] = [];
  blocks.forEach((b, index) => {
    const label = b.response.match(/^([A-H]|[1-8])(?:\s*[).:\-]|\s|$)/i)?.[1]?.toUpperCase();
    const answer = b.choices.findIndex((c) => c.label === label || c.text.toLocaleLowerCase() === b.response.toLocaleLowerCase());
    if (!b.question || !b.response || (mode === "qcm" && (b.choices.length < 2 || answer < 0))) { warnings.push(`Question ${index + 1} ignorée : ${mode === "qcm" ? "choix ou bonne réponse non reconnus" : "réponse manquante"}.`); return; }
    items.push({ question: b.question, response: b.response, explanation: b.explanation, choices: b.choices.map((c) => c.text), answer });
  });
  return { items, warnings };
}