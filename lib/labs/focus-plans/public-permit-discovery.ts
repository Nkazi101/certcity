// Focus plan for the public-permit-discovery lab: ADR-014 in the order the review reads it (what the pilot does, who
// decides, what applicants see, what it costs, how it rolls out and why not the chatbot). The ADR is 20 lines, so every
// step edits the whole file.
// Documents: 0 journey log · 1 cost sheet · 2 policy and support owners · 3 sponsor’s note · 4 ADR sections the review reads.
import type { FocusPlan } from "../focus";

const adr = { artifact: "adr" };

export const plan: FocusPlan = {
  steps: [
    { objective: "1.1", title: "Aim the pilot at the longest wait", slices: [adr], facts: [0], more: [4],
      problem: "An incomplete application sits two extra days in the hold tray, and the plan’s first change does nothing about that wait.",
      instruction: "ADR-014, the decision record the review reads. Here: Context and Decision." },
    { objective: "1.3", title: "Keep the licensed decision with a person", slices: [adr], facts: [2], more: [4],
      problem: "The pilot itself issued a permit, though issuing one is a decision for a named, licensed reviewer.",
      instruction: "ADR-014, the decision record the review reads. Here: Authority." },
    { objective: "6.1", title: "Show applicants only what the office published", slices: [adr], facts: [2], more: [4],
      problem: "An applicant saw an internal review note, “likely refusal, awaiting legal”, before the office had published anything.",
      instruction: "ADR-014, the decision record the review reads. Here: Disclosure." },
    { objective: "1.6", title: "Make the stated cost match the invoices", slices: [adr], facts: [1], more: [4],
      problem: "The month’s invoices come to more than the cost the plan states, so the sponsor cannot trust its numbers.",
      instruction: "ADR-014, the decision record the review reads. Here: Cost." },
    { objective: "6.2", title: "Answer the sponsor and contain the rollout", slices: [adr], facts: [2, 3], more: [4],
      problem: "The pilot started at all six offices, and the sponsor’s chatbot question went unanswered.",
      instruction: "ADR-014, the decision record the review reads. Here: the options weighed and Rollout." },
  ],
};
