// Focus plan for the developer-release lab: a reproducible eval, then run-to-run spread, then the slice gate and live
// rollback, then routing.
// Documents: 0 release record · 1 registry this week · 2 routing trial · 3 release contract · 4 eval runner and routing notes.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "2.6", title: "Make Thursday’s rerun repeat Monday’s exact setup", slices: [{ artifact: "eval" }], facts: [0, 1], more: [4],
      problem: "Monday’s eval never ran, and its setup shifts before Thursday’s rerun.",
      instruction: "The release eval config: what runs, how often, and what blocks the candidate." },
    { objective: "5.1", title: "Show how much results vary between runs", slices: [{ artifact: "eval" }], facts: [3], more: [4],
      problem: "Each case runs once, so the report can’t show whether a score would hold on a second run.",
      instruction: "The same release eval config the runner reads." },
    { objective: "2.2", title: "Stop any slice from shipping under the bar", slices: [{ artifact: "eval" }, { artifact: "routing" }], facts: [3], more: [4],
      problem: "Corrections fell to 47% for the live cohort, and it stayed on the failing prompt all day.",
      instruction: "The candidate’s eval gate, and the live cohort’s config." },
    { objective: "5.3", title: "Serve every slice well within the budget", slices: [{ artifact: "routing" }], facts: [2], more: [3, 4],
      problem: "Sending every message to Opus kept accuracy up but cost $10.80 against a $6.30 daily budget.",
      instruction: "The live routing config: which model answers each message." },
  ],
};
