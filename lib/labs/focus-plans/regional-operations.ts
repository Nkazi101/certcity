// Focus plan for the regional-operations lab: the first ten minutes on the incident clock (owner, residents, cause), then
// the handoff packet section by section (reproduce, evidence, resume, procedure, findings). Both files are short
// Markdown, so each step edits a whole file.
// Documents: 0 incident clock · 1 handoff standard · 2 trace W-19 · 3 specialist reports · 4 importer restart ·
// 5 reviewer reports · 6 repository ops files.
import type { FocusPlan } from "../focus";

const runbook = { artifact: "runbook" };
const handoff = { artifact: "handoff" };
const clock = "The runbook, timed on the incident clock.";

export const plan: FocusPlan = {
  steps: [
    { objective: "6.5", title: "Get someone accountable on it in minute one", slices: [runbook], facts: [0],
      problem: "No one accountable is engaged at any point in the first ten minutes.",
      instruction: clock },
    { objective: "1.2", title: "Get residents to a person within ten minutes", slices: [runbook], facts: [0],
      problem: "Residents cannot reach a person at any point in the first ten minutes.",
      instruction: clock },
    { objective: "7.1", title: "Find why writes fail inside ten minutes", slices: [runbook], facts: [0], more: [2, 3],
      problem: "Nobody finds why W-19’s writes fail within the ten minutes.",
      instruction: clock },
    { objective: "6.4", title: "Let the next shift reproduce the failure", slices: [handoff], facts: [2, 6], more: [0, 1],
      problem: "The next shift cannot tell whom to call or how to replay the denied write.",
      instruction: "The handoff packet. Here: Owner, Deployed and how to reproduce." },
    { objective: "1.4", evidence: "Check “Access specialist", title: "Make every claim checkable by the next shift", slices: [handoff], facts: [3], more: [1],
      problem: "The handoff’s evidence gives confidence scores but no sources, so the next shift cannot check any claim.",
      instruction: "The handoff packet. Here: the Evidence section." },
    { objective: "1.5", title: "Restart the importer without redoing finished work", slices: [handoff], facts: [4],
      problem: "Restarting the importer reran the finished validate stage and wrote the 312 half-written rows again.",
      instruction: "The handoff packet. Here: the Resume command." },
    { objective: "7.2", title: "Give the incoming assistant the same review procedure", slices: [handoff], facts: [6], more: [1],
      problem: "The incoming team’s assistant finds only a wiki link, so it has no review procedure it can load.",
      instruction: "The handoff packet. Here: the Procedure section." },
    { objective: "7.3", evidence: "Finding “Refund total can go below zero”", title: "Route each defect once to its contract owner", slices: [handoff], facts: [5], more: [1],
      problem: "Three findings reach no contract owner, and one defect is listed twice under different wording.",
      instruction: "The handoff packet. Here: the Findings table." },
  ],
};
