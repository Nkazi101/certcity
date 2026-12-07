// Focus plan for the market-bulletin lab: one request file, fixed a concern at a time: the times, what vendors must be
// told, who reads Dock B, the unsigned forms, and where the drafts go.
// Documents: 0 signed hours sheet · 1 form tray · 2 Dock B note · 3 last season's bulletin · 4 bulletin tool.
import type { FocusPlan } from "../focus";

const request = "The request the desk sends Claude to draft Friday’s bulletin.";

export const plan: FocusPlan = {
  steps: [
    { objective: "2.1", evidence: "Times taken from Last season", title: "Match every time to the signed sheet", slices: [{ artifact: "request" }], facts: [0, 3], instruction: request,
      problem: "Vendors were told the market opens at 9:00, but the hours sheet Inez signed says 8:30." },
    { objective: "1.1", evidence: "Bulletin (one version for everyone)", title: "Tell vendors every time they act on", slices: [{ artifact: "request" }], facts: [0], instruction: request,
      problem: "Vendors read an opening time and nothing about when their deliveries must arrive." },
    { objective: "2.5", evidence: "Vendors read the Dock B", title: "Get Dock B directions to employees only", slices: [{ artifact: "request" }], facts: [2], instruction: request,
      problem: "Vendors and employees get one identical bulletin, so vendors read unloading directions for a dock only employees use." },
    { objective: "1.2", evidence: "Opening moves to 9:00” as decided", title: "Keep unsigned changes visible but undecided", slices: [{ artifact: "request" }], facts: [1], instruction: request,
      problem: "Vendors read unsigned changes, like opening at 9:00, as decided, and Inez can’t tell which form each change came from." },
    { objective: "4.4", title: "Hold the bulletin until Inez signs it", slices: [{ artifact: "request" }], facts: [4], instruction: request,
      problem: "The drafts reached the vendor list before Inez ever saw them." },
  ],
};
