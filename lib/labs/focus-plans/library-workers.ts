// Focus plan for the library-workers lab: what workers hand back, then their coverage, then the catalog server, then the
// shared review Skill.
// Documents: 0 worker reports this morning · 1 catalog consumers · 2 how the coordinator and catalog server use your files ·
// 3 this quarter's checklist.md.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "6.1", title: "Hand the editor findings it can cite", slices: [{ artifact: "schema" }], facts: [0], more: [2],
      problem: "The editor got over 20,000 tokens of worker logs, and the draft names no accession for the register finding.",
      instruction: "The JSON Schema every collection worker’s final result must match." },
    { objective: "1.3", evidence: "no completion event", title: "Report each worker’s coverage as it really was", slices: [{ artifact: "schema" }], facts: [0],
      problem: "The map worker never finished, but the editor’s draft says the maps were searched and nothing was found.",
      instruction: "The same worker result schema. The coordinator only knows what it says." },
    { objective: "8.2", title: "Let the app and Claude reach the catalog", slices: [{ artifact: "manifest" }], facts: [1], more: [2],
      problem: "The reader app can’t open the lending policy, and Claude answers a reader’s Eastside question without searching the catalog.",
      instruction: "What the catalog MCP server answers to resources/list, tools/list and prompts/list." },
    { objective: "8.3", title: "Give every desk the current review procedure", slices: [{ artifact: "skill" }], facts: [3], more: [1],
      problem: "None of the three desks loaded the review procedure, so each improvised its own quarterly review.",
      instruction: "The review Skill’s SKILL.md, committed in .claude/skills/collection-review/ for every desk." },
  ],
};
