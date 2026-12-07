// Focus plan for the printworks-ci lab: the CI run itself (unattended, typed, no repeats), then the drift rule, then an
// independent reviewer for the cross-component mismatch.
// Documents: 0 runner environment · 1 press rule · 2 comment publisher contract · 3 changed components.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "3.6", title: "Run unattended and post valid findings once", slices: [{ artifact: "command" }, { artifact: "schema" }], facts: [0, 2],
      instruction: "ci/review.sh runs the review; ci/review-schema.json is its schema file.",
      problem: "The review can change the code it checks, posts prose the publisher can’t read, and repeats old comments." },
    { objective: "4.1", title: "Flag only drift the spec does not allow", slices: [{ artifact: "criteria" }], facts: [1],
      instruction: "ci/criteria.md: the rules the reviewer applies to every proof.",
      problem: "The review flagged poster proof P-1 for a 1 mm drift that the press rule allows." },
    { objective: "4.6", evidence: "No cross-component finding", title: "Catch the mismatch between the two changed components", slices: [{ artifact: "command" }], facts: [0, 3],
      instruction: "The same CI step: how the reviewer is started and what it is asked to read.",
      problem: "The release passed review although the label renderer and order formatter name the order field differently; the reviewer was the session that wrote the change." },
  ],
};
