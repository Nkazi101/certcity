// Focus plan for the tenant-tools lab: the leaked job first, then each assistant's tools, what tools/list offers, and the
// nightly file route. authz.json is 11 lines, so every step edits the whole file.
// Documents: 0 assistant contracts · 1 tenant isolation rule · 2 gateway identity notes · 3 shared tool catalog ·
// 4 operations map · 5 authz.json fields · 6 how the replay works.
import type { FocusPlan } from "../focus";

const policy = { artifact: "authz" };

export const plan: FocusPlan = {
  steps: [
    { objective: "3.2", title: "Keep every shop’s records inside that shop", slices: [policy], facts: [2], more: [5, 1, 6],
      problem: "A caller signed in as one shop changed a request field and got another shop’s repair job.",
      instruction: "The gateway’s authz.json. Here: where a caller’s shop comes from and what enforces it." },
    { objective: "3.1", evidence: "payroll.view (instruction found", title: "Let each assistant run exactly its contract", slices: [policy], facts: [0], more: [3, 5],
      problem: "The triage assistant ran payroll.view because a repair note told it to; payroll is not part of its job.",
      instruction: "The gateway’s authz.json. Here: the tools each assistant client may run." },
    { objective: "3.8", evidence: "tools/list for triage", title: "Offer each assistant only tools it can run", slices: [policy], facts: [5],
      problem: "Each assistant’s tool list still shows tools it isn’t allowed to run, such as billing and payroll for triage.",
      instruction: "The gateway’s authz.json. Here: what tools/list shows each client." },
    { objective: "3.7", title: "Load the nightly parts files without misread dates", slices: [policy], facts: [4], more: [5],
      problem: "An agent now reads the nightly parts files, costing model turns and storing 98 rows with the wrong date.",
      instruction: "The gateway’s authz.json. Here: how the nightly file transfer is routed." },
  ],
};
