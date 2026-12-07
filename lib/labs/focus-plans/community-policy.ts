// Focus plan for the community-policy lab: trim the outgoing packet, then fix the desk rules one situation at a time.
// Documents: 0 program policy · 1 queue log · 2 youth program mailbox thread · 3 last training slot · 4 routing audit ·
// 5 desk practice. The a23 scenario's documents put the application first, so its positions are shifted by one.
import type { FocusPlan } from "../focus";

const rules = "The desk rules: for each situation, who acts and the rule they follow.";

export const plan: FocusPlan = {
  steps: [
    { objective: "6.2", title: "Keep private details out of the analysis packet", slices: [{ artifact: "packet" }], facts: [0],
      instruction: "The application packet that goes to the analysis workspace.",
      problem: "The analysis team receives Dana’s name, phone, address, birth date and health details along with what she wants to learn." },
    { objective: "4.2", title: "Start no draft without a real date", slices: [{ artifact: "rules" }], facts: [1], instruction: rules,
      problem: "Four forms with no start date wait an extra day while staff chase the missing date." },
    { objective: "6.3", title: "Connect the mailbox only once it’s allowed", slices: [{ artifact: "rules" }], facts: [0, 2], instruction: rules,
      problem: "The youth program mailbox went live Tuesday, before its owner agreed to anything." },
    { objective: "6.1", title: "Give the last slot an accountable decision", slices: [{ artifact: "rules" }], facts: [0], more: [3], instruction: rules,
      problem: "Claude handed the last training slot to Jo Park, though Sam Ito meets more of the program’s criteria." },
    { objective: "6.4", evidence: "Weekly routing report", title: "Show who the routing errors land on", slices: [{ artifact: "rules" }], facts: [4], instruction: rules,
      problem: "The report gives one overall error figure, so Malik can’t tell which applicants are wrongly sent back." },
  ],
};
