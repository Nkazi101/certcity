// Focus plan for the community-handoff lab: guard booking changes, then keep the guard precise and normalize calendar
// times, then the handoff ticket staff read.
// Documents: 0 session log · 1 check-approval.sh · 2 iso-time.sh · 3 desk handoff template fields · 4 front desk lead.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "1.4", title: "Stop booking changes that lack a current approval", problem: "Room 17 went to the choir eleven minutes after staff withdrew its approval; the approval check only complained once the change was made.", slices: [{ artifact: "settings" }], facts: [1], more: [0],
      instruction: ".claude/settings.json: the hooks Claude Code runs around tool calls in this project." },
    { objective: "1.5", title: "Let reads through; give Claude readable calendar times", problem: "The calendar refused to hold a room because Claude passed it the time as a long number of seconds, not a date.", slices: [{ artifact: "settings" }], facts: [2], more: [1],
      instruction: "The same settings file. Each hook entry names its event, the tools it matches and its script." },
    { objective: "5.2", title: "Give staff a ticket they can act on", problem: "Ticket 31 reached staff with only a chat log: no request, no current booking, nothing about earlier tries.", slices: [{ artifact: "template" }], facts: [3, 4],
      instruction: ".claude/handoff.md: the ticket body the desk handoff tool fills in for staff." },
  ],
};
