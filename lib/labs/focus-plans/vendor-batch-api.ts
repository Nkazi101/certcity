// Focus plan for the vendor-batch-api lab: complete requests per order, then the import join and resubmission, then the
// cached handbook prefix, then the unreadable-versus-blank extraction rule.
// Documents: 0 tonight's archive orders · 1 provider outcome per order · 2 how submit-batch.ts uses the files ·
// 3 import-plan.json fields · 4 reading the scans.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "2.3", evidence: "\"stop_reason\":\"max_tokens\"", title: "Send one complete request per order",
      slices: [{ artifact: "batch", pointer: "/requests" }], facts: [0, 2],
      problem: "Claude’s answers for A-102 and A-103 stopped partway through, leaving their extracted details incomplete.",
      instruction: "The batch’s requests, one per archive order. The submit code sends them exactly as written." },
    { objective: "2.4", title: "Import each order once, on its own row", slices: [{ artifact: "plan" }], facts: [1, 3],
      problem: "A-103’s details landed on A-101’s archive row, and orders that had already succeeded were imported a second time.",
      instruction: "import-plan.json: how the importer matches results to archive rows, and what it sends again tomorrow night." },
    { objective: "5.4", evidence: "2 \u00b7 usage", title: "Let later requests read the handbook from cache", slices: [{ artifact: "prompt" }], facts: [2],
      problem: "Each request paid in full to read the same handbook again; none read it from the cache.",
      instruction: "prompt.json: the system blocks sent with every request in the batch." },
    { objective: "6.2", title: "Tell an illegible ID from a missing one", slices: [{ artifact: "prompt" }], facts: [4],
      problem: "A smudged vendor ID and a blank one were both filed as missing, so staff would phone vendors whose ID is on the invoice.",
      instruction: "The same system blocks. The extraction follows the rules and examples they give." },
  ],
};
