// Focus plan for the printworks-rules lab: the shop's conventions in a clean checkout, the release Skill, then the
// paper-size rule's scope.
// Documents: 0 Riley's ~/.claude/CLAUDE.md · 1 Riley's release checklist · 2 the clean checkout's tracked files ·
// 3 Lee Morgan (prepress) · 4 shop runbook.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "3.1", title: "Have clean checkouts name proofs the shop’s way", problem: "Dana’s release saved the proof as 4471-poster-final.pdf: nothing her copy loads says how the shop names proofs.", slices: [{ artifact: "claude" }], facts: [0, 2, 4],
      instruction: "The project’s CLAUDE.md, committed to the repo." },
    { objective: "3.2", title: "Let operators run the full release checklist", problem: "Dana’s release skipped three checklist steps and could not open the approved example, and Claude later began a release nobody asked for.", slices: [{ artifact: "skill" }], facts: [1, 4], more: [2],
      instruction: "The release Skill’s SKILL.md, committed in .claude/skills/release-proofs/." },
    { objective: "3.3", title: "Load the paper-size rule only for proof tests", problem: "Claude had the paper-size rule in mind while Dana fixed invoice rounding in billing code, which has nothing to do with paper.", slices: [{ artifact: "claude" }, { artifact: "rule" }], facts: [2, 3],
      instruction: "The project’s CLAUDE.md and the rule file in .claude/rules/." },
  ],
};
