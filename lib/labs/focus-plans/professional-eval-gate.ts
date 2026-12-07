// Focus plan for the professional-eval-gate lab: the dashboard, small organizations, the canary and its stop rules,
// then the rest of the gate's coverage and grading. That last step edits the whole plan because the judge block it
// needs does not exist in the deployed file yet.
// Documents: 0 labelled corpus · 1 reviewer desk · 2 promotion rules · 3 canary feed · 4 last month's dashboard ·
// 5 eval-plan.json fields.
import type { FocusPlan } from "../focus";

const slices = "The slices the gate measures: cases, trials, grader and bar.";

export const plan: FocusPlan = {
  steps: [
    { objective: "4.1", title: "Let any slipping measure hold the release", slices: [{ artifact: "plan", pointer: "/report" }, { artifact: "plan", pointer: "/slices" }], facts: [4], more: [5],
      problem: "The release dashboard shows one blended number and recommends promotion, so nobody can see which measure got worse.",
      instruction: "How the gate reports its results, and the slices it measures." },
    { objective: "5.5", evidence: "Small organizations: not in the gate", title: "Catch small-organization exclusions before release", slices: [{ artifact: "plan", pointer: "/slices" }], facts: [], more: [0, 5],
      problem: "Small organizations are never tested, so the new version could turn them away and nothing would stop the release.",
      instruction: slices },
    { objective: "4.3", title: "Compare the canary on like-for-like traffic", slices: [{ artifact: "plan", pointer: "/canary" }], facts: [3], more: [5],
      problem: "The new version only saw Harbor’s traffic, where appeals are rare, so its results can’t be compared with the current version’s.",
      instruction: "Which requests the canary arm handles, and what share of traffic." },
    { objective: "4.6", title: "Stop the canary the day harm appears", slices: [{ artifact: "plan", pointer: "/stop_rules" }], context: [{ artifact: "plan", pointer: "/canary" }], facts: [2], more: [3, 5],
      problem: "Appeals handling slipped from day 3, yet the canary kept running and promotion continued to every office.",
      instruction: "The stop rules checked each canary day: a metric, an optional slice, a limit and an action." },
    { objective: "4.2", title: "Catch every regression the gate still misses", slices: [{ artifact: "plan" }], facts: [1], more: [0, 2, 5],
      problem: "Appeals and new supplier forms never reach the gate, and correct handoff answers fail just for different wording.",
      instruction: "The whole eval plan the runner reads." },
  ],
};
