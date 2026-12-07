// Focus plan for the school-notice-pilot lab: the reply prompt first (documents, the logged fixes, the survey, blank
// dates), then the pilot report's honest numbers.
// Documents: 0 signed checklist · 1 correction log · 2 survey export · 3 shift notes · 4 rerun forms.
import type { FocusPlan } from "../focus";

const prompt = "The prompt Claude follows to write each reply to a family.";

export const plan: FocusPlan = {
  steps: [
    { objective: "4.1", evidence: "Reply R04", title: "Keep every required document in each reply", slices: [{ artifact: "prompt" }], facts: [0], instruction: prompt,
      problem: "Families are asked for the student record only, but the principal’s signed checklist requires two documents." },
    { objective: "1.3", title: "Get the sent-back replies right, and count them", slices: [{ artifact: "prompt" }, { artifact: "report" }], facts: [1], more: [4],
      instruction: "The reply prompt, and the pilot report the board reads.",
      problem: "Replies that review sent back go wrong the same way again, and the board reports none sent back while the log lists four." },
    { objective: "2.2", evidence: "Reply R04", title: "Speak only for families the survey reached", slices: [{ artifact: "prompt" }], facts: [2], instruction: prompt,
      problem: "Every family is told that families prefer the new pickup hours, though the survey never reached weekend families." },
    { objective: "4.3", title: "Hold forms that can’t be answered yet", slices: [{ artifact: "prompt" }], facts: [], more: [4], instruction: prompt,
      problem: "A family whose form had no visit date got a reply booking a visit on a day nobody chose." },
    { objective: "4.5", title: "Make the board’s saving match the real time", slices: [{ artifact: "report" }], facts: [3],
      instruction: "The pilot report the board reads.",
      problem: "The board claims 210 minutes saved, but the staff timesheets show only 90." },
  ],
};
