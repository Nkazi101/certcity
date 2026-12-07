// Focus plan for the enrollment-replies lab: check the drafts' claims against signed sources, then hold the exception
// for the person who decides it.
// Documents: 0 Claude's draft replies · 1 signed bulletin · 2 last year's reply template · 3 unsigned newsletter draft ·
// 4 late request policy · 5 Morgan's message.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "2.3", title: "Check each reply claim against the signed sources", slices: [{ artifact: "checklist" }], facts: [0, 1, 3],
      instruction: "checklist.md: one row per claim in Claude’s drafts, with its source, verdict and the fix before sending.",
      problem: "Avery is told last year’s deadline, and Cameron is promised a reopening date that no paper gives." },
    { objective: "2.4", evidence: "Morgan receives", title: "Let the right person decide Morgan’s request", slices: [{ artifact: "checklist" }], facts: [4, 5],
      instruction: "The same checklist. Each row’s verdict and fix decide what happens to that reply.",
      problem: "Morgan is told the late application was approved before Felicia, who decides such requests, has even seen it." },
  ],
};
