// Focus plan for the market-scale lab: the cache that stopped hitting and the misfiled waiver first (the opening's two
// symptoms), then the model choice they feed, the holdout set and the CI usage check. Every file is short, so each step
// edits a whole file.
// Documents: 0 signed limits · 1 candidate runs · 2 request-builder placeholders · 3 matched requests replayed ·
// 4 bank of past filings · 5 recorded builds · 6 holdout.json and cost-check.json fields.
import type { FocusPlan } from "../focus";

const request = { artifact: "request" };

export const plan: FocusPlan = {
  steps: [
    { objective: "2.5", title: "Make later requests reuse the shared prompt", slices: [request], facts: [2], more: [3],
      problem: "Another vendor’s request processes the identical policy and rubric again from scratch.",
      instruction: "The request template. Here: its system blocks." },
    { objective: "2.4", title: "Get each request its recorded disposition", slices: [request], facts: [2], more: [4],
      problem: "Case 15’s signed waiver comes back as a missing document.",
      instruction: "The request template. Here: what the user message carries." },
    { objective: "2.1", title: "Meet accuracy, cost and p95 limits together", slices: [request], facts: [1], more: [0],
      problem: "The chosen model misses the signed limits Inez set for cost or speed.",
      instruction: "The request template. Here: the model it calls." },
    { objective: "2.3", title: "Make the holdout catch both faulty builds", slices: [{ artifact: "holdout" }], facts: [4], more: [5, 6],
      problem: "Build 41 still scores 100% on the holdout, although it gets real cases wrong.",
      instruction: "holdout.json: the labelled filings every build is scored on." },
    { objective: "4.5", title: "Let CI fail the build behind the spike", slices: [{ artifact: "check" }], facts: [5], more: [6],
      problem: "CI passes build 53, the build behind the March spend spike.",
      instruction: "cost-check.json: the assertions CI runs on every build’s matched requests." },
  ],
};
