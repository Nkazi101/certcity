// Focus plan for the kitchen-billing-audit lab: one shared template, fixed a section at a time: reading refunds, posting
// them, the standing format, then routing.
// Documents: 0 Export A · 1 Export B · 2 Export B changelog · 3 Arturo's correction note · 4 reviewed standing
// instructions · 5 Bea's shift notes · 6 cost trial · 7 this week's export.
import type { FocusPlan } from "../focus";

const template = "The shared template every clerk’s new chat loads.";

export const plan: FocusPlan = {
  steps: [
    { objective: "7.1", evidence: "Order 27", title: "Read every refund as a refund", slices: [{ artifact: "template" }], facts: [0, 1, 2], instruction: template,
      problem: "Order 27 was money given back to a customer, but the summary counts it as a new sale." },
    { objective: "7.2", evidence: "Arturo’s reviewed ledger", title: "Make the week match Arturo’s ledger", slices: [{ artifact: "template" }], facts: [3], instruction: template,
      problem: "The summary’s week shows 112.55, while Arturo’s reviewed ledger for the same rows shows 75.75." },
    { objective: "7.3", title: "Give every clerk the reviewed format", slices: [{ artifact: "template" }], facts: [4, 5], instruction: template,
      problem: "Bea retypes her own notes each shift, so her summary rounds amounts, groups lines by day and mixes refunds in with sales." },
    { objective: "3.3", title: "Send each row where it belongs", slices: [{ artifact: "template" }], facts: [6, 7], instruction: template,
      problem: "Lina pays the expensive price on every routine row, and a row nobody can read posts as a sale without Arturo seeing it." },
  ],
};
