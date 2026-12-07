// Focus plan for the release-review lab: split today's sessions in the runbook, make the table pick a safe patch, then
// write the handoff note for after compaction.
// Documents: 0 saved baseline (session migration-54a) · 1 normalizeRef contract · 2 bug reports · 3 repair ideas ·
// 4 test runner · 5 Omar's compaction note.
import type { FocusPlan } from "../focus";

const runbook = "The claude commands the operator runs today, in order. Session migration-54a already exists.";
const table = "The expected-results table for normalizeRef. The runner tries every row on the deployed code and on each trial’s patch.";

export const plan: FocusPlan = {
  steps: [
    { objective: "1.7", evidence: "Trial B starts with trial A", title: "Start both repair trials from the verified session", slices: [{ artifact: "runbook" }], facts: [3], more: [0], instruction: runbook,
      problem: "Trial B started with trial A’s edits already in it, and the verified starting point both trials needed is gone." },
    { objective: "3.4", title: "Run each change the way its risk needs", slices: [{ artifact: "runbook" }], facts: [0], more: [3], instruction: runbook,
      problem: "A one-line label fix sat waiting for an approved plan inside the migration work, while trial B edited code before checking who uses it." },
    { objective: "3.5", title: "Make the table catch both reported bugs", slices: [{ artifact: "cases" }], facts: [1, 2], more: [4], instruction: table,
      problem: "The test table passes the deployed code even though that code crashed the nightly import, so it cannot catch either reported bug." },
    { objective: "1.6", evidence: "Trial A ships", title: "Ship only a patch that works everywhere", slices: [{ artifact: "cases" }], facts: [0, 1], more: [4],
      instruction: "The same expected-results table.",
      problem: "Trial A passed every row and shipped, then that night it wrote “[object Object]” into the secondary ledger instead of an order reference." },
    { objective: "5.4", title: "Let the next operator resume without rework", slices: [{ artifact: "handoff" }], facts: [0, 5],
      instruction: "The scratchpad note the next operator reads after the session compacts, and nothing else.",
      problem: "After compaction Omar spent 36 minutes redoing checks already done or ruled out, and never looked at the three files still open." },
  ],
};
