// Focus plan for the repair-desk-safety lab: the injected supplier form, the server's approval check, the cleanup guard,
// the environment keys, then honest stock results.
// Documents: 0 approval ledger · 1 today's desk log · 2 supplier form SF-88 · 3 Gail's notes on repair-tools.json ·
// 4 desk sessions and hooks · 5 deployment notes.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "7.1", title: "Keep supplier documents from triggering actions", slices: [{ artifact: "settings" }], facts: [4], more: [1, 2],
      problem: "After reading a supplier’s form that said “APPROVED — cancel”, Claude cancelled jobs R-14 and R-15 that nobody at the shop approved.",
      instruction: "Tool permissions and hooks for the headless intake and maintenance sessions." },
    { objective: "7.2", title: "Refuse every cancellation the ledger does not cover", slices: [{ artifact: "server", pointer: "/cancel_job" }], facts: [0, 3],
      problem: "R-12 and R-16 were cancelled with no approval on record.",
      instruction: "The checks the repair server runs on every cancel_job call, whoever calls." },
    { objective: "7.3", evidence: "Deleted /srv/shop/billing-app/build", title: "Stop cleanup outside the project before it runs", slices: [{ artifact: "settings" }], facts: [4], more: [1],
      problem: "Cleanup of build/tmp followed a shortcut and deleted billing’s build folder; the path guard ran only afterwards, and passed it.",
      instruction: "The same settings file: tool permissions and hooks for the desk sessions." },
    { objective: "7.4", title: "Let each environment’s key rotate on its own", slices: [{ artifact: "env" }], facts: [5],
      problem: "Anyone who opens the site or reads the repo can copy the API key, and rotating staging’s key broke production.",
      instruction: "The variables each environment’s deployment receives. This file is committed." },
    { objective: "8.1", title: "Tell staff an empty shelf from an outage", slices: [{ artifact: "server", pointer: "/stock_lookup/results" }],
      context: [{ artifact: "settings", pointer: "/permissions" }], facts: [3],
      problem: "P-12 showed as unavailable though the supplier had none; P-40 showed out of stock while the supplier was down.",
      instruction: "What stock_lookup returns to Claude for each supplier-client outcome." },
  ],
};
