// Focus plan for the permit-agent lab: report every lookup back (and which one never ran), put each answer under its own
// call, gate the acknowledgment, then resume the right history.
// Documents: 0 assistant turn · 1 tool completions in finishing order · 2 authorized case record · 3 shared console's
// last session · 4 counter procedure.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "1.2", title: "Report every lookup back, including failures", slices: [{ artifact: "request", pointer: "/messages/2" }], context: [{ artifact: "request", pointer: "/messages/1" }], facts: [1], more: [0],
      problem: "The fee estimate never came back, yet Claude reported it as a finished lookup, as if the city had answered.",
      instruction: "The user turn your loop sends after Claude’s three lookups: one block per lookup. The rest of the request is unchanged." },
    { objective: "2.1", title: "Get each answer to the call that asked", slices: [{ artifact: "request", pointer: "/messages/2" }], context: [{ artifact: "request", pointer: "/messages/1" }], facts: [1], more: [0],
      problem: "Claude’s reply put each lookup’s answer under the wrong heading: the fee timeout became the address result.",
      instruction: "The same user turn. Each block carries one lookup’s answer back to Claude." },
    { objective: "1.1", title: "Hold the acknowledgment until both checks pass", slices: [{ artifact: "request", pointer: "/tools" }], facts: [4], more: [1],
      problem: "Rosa Lind was told her intake was complete, though her eligibility lookup said not eligible.",
      instruction: "The tools this request lets Claude call on this turn." },
    { objective: "2.5", title: "Resume only this applicant’s own history", slices: [{ artifact: "request", pointer: "/messages/0" }], facts: [2, 3],
      problem: "Claude’s reply to Rosa repeated “9 Elm Court” from another resident’s parking renewal left open on the shared console.",
      instruction: "The first message of the resumed conversation, where Claude’s history for this application starts." },
  ],
};
