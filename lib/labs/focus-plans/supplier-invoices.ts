// Focus plan for the supplier-invoices lab: one objective (6.3), so one step over the output schema and the posting rule.
// Documents: 0 this week's supplier copies · 1 ledger procedure · 2 how extract-invoice.ts uses your files.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "6.3", title: "Post only invoices whose numbers hold up", slices: [{ artifact: "format", pointer: "/format/schema" }, { artifact: "rule" }], facts: [1], more: [2, 0],
      problem: "Invoice 303 entered the ledger at 11000¢ though its items add to 10000¢, and 318’s smudged total became a figure nobody printed.",
      instruction: "The schema Claude’s extraction must match, and the importer’s posting rule with the note staff see." },
  ],
};
