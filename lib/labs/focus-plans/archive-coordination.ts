// Focus plan for the archive-coordination lab: which work goes out this round, what each worker is given, then what the
// map worker reports back.
// Documents: 0 first round's worker traces · 1 editor's requirements · 2 Mina Cho (map archivist) ·
// 3 register-search.md already in the repo · 4 collection access policy.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "1.2", title: "Send out only the map work still missing", problem: "The register worker searched all six wards again, though the register search was already complete and verified.", slices: [{ artifact: "dispatch" }], facts: [0], more: [2],
      instruction: "The coordinator’s Agent tool calls for this round, one object per worker." },
    { objective: "1.3", title: "Give the map worker exactly what it needs", problem: "The map worker returned a 1931 sheet for a 1904–1912 exhibit, cited nothing, and read the register’s closed rolls.", slices: [{ artifact: "dispatch" }, { artifact: "agent" }], facts: [1], more: [4],
      instruction: "This round’s dispatch, and the map worker’s definition in .claude/agents/." },
    { objective: "5.3", evidence: "Editor’s brief · Quarry", title: "Let the editor see every gap and why", problem: "The editor’s brief says Quarry has no matching map sheets, but the map server never answered for Quarry.", slices: [{ artifact: "agent" }], facts: [1], more: [3],
      instruction: "The map worker’s definition: its tools, its instructions and what it returns." },
  ],
};
