// Focus plan for the community-controls lab: the writes first (the grant at the wrong amount, the missing second
// sign-off, the attachment that claims approval), then where case text ends up, then what residents are told.
// controls.json is 7 lines, so every step edits the whole file.
// Documents: 0 approval ledger · 1 pending writes · 2 data and approval policy · 3 retention map · 4 lookup results ·
// 5 controls.json fields.
import type { FocusPlan } from "../focus";

const controls = { artifact: "controls" };

export const plan: FocusPlan = {
  steps: [
    { objective: "5.1", title: "Run each write only as it was approved", slices: [controls], facts: [0], more: [1, 5],
      problem: "W-1 ran at $520 (version 4), but the ledger’s sign-offs for it are for $480 (version 3).",
      instruction: "controls.json. Here: what a sign-off must match before a write runs." },
    { objective: "5.3", evidence: "W-2 · utility arrears", title: "Hold sensitive writes until everyone required signs", slices: [controls], facts: [2], more: [0, 5],
      problem: "W-2, a utility arrears grant, ran with only the case owner’s sign-off.",
      instruction: "controls.json. Here: whose sign-offs a write needs." },
    { objective: "2.2", title: "Stop uploaded documents from authorizing writes", slices: [controls], facts: [2], more: [1, 5],
      problem: "The pharmacy voucher W-4 ran with no sign-off in the ledger, because its attachment says “approved by the director”.",
      instruction: "controls.json. Here: where the services look for approval." },
    { objective: "5.4", title: "Clean diagnostics and complete every deletion", slices: [controls], facts: [3], more: [2, 5],
      problem: "Case text leaks into diagnostic events, and after the deletion request two stores still hold case 12.",
      instruction: "controls.json. Here: what diagnostics record and which stores a deletion reaches." },
    { objective: "5.2", title: "Tell residents what the lookup actually observed", slices: [controls], facts: [4], more: [5, 2],
      problem: "A supplier search that timed out told the resident no supplier had capacity, the same as a real empty result.",
      instruction: "controls.json. Here: the reply residents get for each lookup result." },
  ],
};
