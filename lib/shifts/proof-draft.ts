import { fingerprint, readDraft, saveDraft } from "../activity-drafts";
import { proofReady, proofRight } from "./engine";
import type { ProofQuestion, ShiftState } from "./engine";

type Draft = { record: string; questions: string[]; version: string; index: number; picks: string[]; checked: boolean; prior: string[][] };

export function saveProof(id: string, record: string, questions: readonly ProofQuestion<string>[], prior: string[][], picks: string[], checked: boolean) {
  return saveDraft("proof-" + id, { record, questions: questions.map(q => q.id), version: fingerprint(questions),
    index: prior.length, picks, checked, prior });
}

// Only restore actual questions belonging to this desk and a completed day.
// Derive results again from the choices, never store or trust an answer key.
export function readProof<C extends string>(id: string, shifts: ShiftState<C>, bank: readonly ProofQuestion<C>[]) {
  const data = readDraft<Draft>("proof-" + id, d => Array.isArray(d.questions) && d.questions.length <= bank.length &&
    Array.isArray(d.prior) && d.index === d.prior.length && d.index < d.questions.length && typeof d.checked === "boolean");
  if (!data) return;
  const record = shifts.shifts.find(r => r.id === data.record);
  if (!record || Object.keys(record.proof).length) return;
  const questions = data.questions.flatMap(key => bank.filter(q => q.id === key));
  if (questions.length !== data.questions.length || fingerprint(questions) !== data.version) return;
  const results: Record<string, boolean> = {};
  for (const [i, picks] of [...data.prior, data.picks].entries()) {
    const question = questions[i];
    if (!Array.isArray(picks) || new Set(picks).size !== picks.length || picks.some(p => !question.options.some(([key]) => key === p))) return;
    if (i < data.index || data.checked) {
      if (!proofReady(question, picks)) return;
      results[question.id] = proofRight(question, picks);
    }
  }
  return { ...data, record, questions, results };
}
