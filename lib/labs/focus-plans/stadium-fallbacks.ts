// Focus plan for the stadium-fallbacks lab: what happens on each failure first, then the shared call capacity.
// reliability-policy.json is 14 lines and the fix adds top-level keys the starter lacks, so both steps edit the whole file.
// Documents: 0 Saturday log (317 words) · 1 Claude API responses (138) · 2 game-day operations note (117) ·
// 3 reliability-policy.json keys (115). With the orientation, problem and evidence on screen, any one of them would push
// the first screen past 180 words, so all sit one tap away ("more"), the policy keys first in each step. The log is where
// the output length the guests need is recorded; the operations note holds the 1.5-calls-per-question capacity.
import type { FocusPlan } from "../focus";

const policy = { artifact: "policy" };

export const plan: FocusPlan = {
  steps: [
    { objective: "2.1", title: "Serve every guest without an error page",
      problem: "Five fans got error pages after the same request failed five times, and rate-limited questions were resent before the wait the API asked for.",
      slices: [policy], facts: [], more: [3, 0, 1, 2],
      instruction: "The assistant’s reliability policy: what it does after each error or stop reason." },
    { objective: "2.2", title: "Stay within the shared call capacity",
      problem: "The assistant made 51 model calls for 18 questions, almost three each, against a shared allowance of 1.5, so ticketing hit rate limits.",
      slices: [policy], facts: [], more: [3, 2],
      instruction: "The assistant’s reliability policy. Here: how many extra calls it may spend in all." },
  ],
};
