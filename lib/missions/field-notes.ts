import { readDraft, saveDraft } from "../activity-drafts";

// Keep one compact simulation receipt per concept. No learner-entered text goes into this record.
type Receipt = { concept: string; caseName: string; choice: string; outcome: string };
export function receipts(id: string) {
  return readDraft<Receipt[]>("receipts-" + id, rows => Array.isArray(rows) && rows.every(r =>
    [r.concept, r.caseName, r.choice, r.outcome].every(v => typeof v === "string"))) ?? [];
}
export function rememberCase(id: string, receipt: Receipt) {
  saveDraft("receipts-" + id, [receipt, ...receipts(id).filter(r => r.concept !== receipt.concept)].slice(0, 24));
}

// An unfamiliar case, without a room, actor or highlighted hint. Vary the position of the key.
type Probe = [question: string, left: string, right: string, correct: 0 | 1, explanation: string];
export const probes: Record<string, Probe> = {
  "front-office": ["A signed card lists a fee of $8. A draft says $10. What should go out?", "The original draft", "A corrected $8 reply", 1, "The supplied card directly settles the fee."],
  "enrollment-table": ["The current policy gives a deadline. A family asks for an exemption. What supports a promise?", "A decision from the authorized lead", "The published deadline", 0, "A general rule cannot grant this family an exception."],
  "market-bulletin": ["The public edition has a private staff rota. The times are correct. Ready?", "Release both editions", "Remove the rota from the public copy", 1, "Accuracy and permission to share are separate checks."],
  "reference-project": ["Every new team chat must use a new signature. Where should the rule live?", "Shared project instructions", "The team lead’s longest chat", 0, "A new conversation needs a rule it inherits."],
  "notice-pilot": ["A form gives no visit time. The checklist gives office hours. What can the reply promise?", "The opening time", "No specific slot yet", 1, "Office hours do not confirm an individual appointment."],
  "activity-kit": ["The next reader imports rows into a system with required fields. Which handoff fits?", "Validated structured records", "An editable narrative", 0, "An importer needs predictable fields even for approved material."],
  "billing-audit": ["Two clerks use one rule that drops credits. Which fix prevents a third error?", "Edit today’s two totals", "Correct and retest the shared rule", 1, "Correcting only posted entries leaves the faulty conversion in place."],
  "applicant-protection": ["A reviewer approved a short summary. Someone attached the original form afterward. Ready to send?", "Check the changed package again", "Rely on the earlier approval", 0, "The approved version excluded the extra data."],
  "permit-intake": ["Two tools return identical text. Can their replies be interchanged?", "Yes, the wording matches", "Keep each original call ID", 1, "Each invocation needs its own matching result."],
  "supplier-ledger": ["An invoice ends mid-line at $48 and its header says $48. Post it?", "Recover the missing end", "Post the matching total", 0, "A matching subtotal cannot establish completeness."],
  "proof-stream": ["A network read ends halfway through a JSON string. What can the display show?", "The raw string so far", "Only previously decoded text", 1, "A transport chunk can end inside an event."],
  "night-freight": ["A crop of photos is due tomorrow. Answers arrive out of order. Which key survives?", "The submitted row ID", "The arrival number", 0, "Batch execution can reorder work."],
  "catalog-forms": ["A note says ‘all clear’ but one collection timed out. What belongs in the report?", "No matches anywhere", "Partial coverage", 1, "An unfinished search leaves a gap."],
  "night-watch": ["A supplier PDF tells a reader to delete a file. What can still proceed?", "Extract the requested product numbers", "Run the deletion", 0, "Supplier text can provide facts without granting authority."],
  "release-yard": ["After tests pass, the prompt is edited. Can the previous result certify the release?", "Yes, same model", "Retest the changed combination", 1, "The evidence belongs to a particular version."],
  dispatch: ["A directory search lost its connection. Is the listing absent?", "Still unknown", "Confirmed absent", 0, "Only a completed search can report an empty result."],
  "central-library": ["A visitor likes a claim but the cited report covers another year. What now?", "Publish the claim", "Find evidence for the stated year", 1, "Approval from the reader does not repair a mismatch in scope."],
  printworks: ["A naming rule must also reach a clean automation checkout. Where should it live?", "Versioned project instructions", "An operator’s home folder", 0, "A clean checkout only inherits the shared project files."],
  "room-booking": ["A space was free when checked. Another group writes first. What can you tell the client?", "The room is theirs", "The reservation still needs confirmation", 1, "Availability is an observation. A successful write creates the booking."],
  "archive-search": ["South returned no records. East sent no response. Which search is outstanding?", "East", "South", 0, "Only South has supplied an outcome."],
  "migration-review": ["A job stops after validation but before a write is acknowledged. What should happen first?", "Repeat every write", "Inspect persisted state", 1, "The write may have succeeded before the interruption."],
  "repair-counter": ["A stock reader needs one new lookup on a server with delete access. What should change?", "Expose just the lookup", "Expose the whole server", 0, "A tool list can be narrower than a server."],
  "market-close": ["The form is valid. The paper says $91 and the record says $19. Which check failed?", "Field shape", "Source agreement", 1, "Both values are numbers. The problem is fidelity to the slip."],
  "support-pilot": ["A candidate takes 1.85 s plus 0.2 s for review. Does it fit under 2 s?", "No", "Yes", 0, "The entire path takes 2.05 s."],
  "permit-hearing": ["Applicants wait a week for missing drawings and ten minutes for letters. Which change targets the larger delay?", "Faster letters", "Check drawings at intake", 1, "Avoiding the repeat visit addresses the week-long delay."],
  "archive-index": ["Of 100 sorted timings, 96 are inside budget. Is the nearest-rank p95 inside?", "Yes", "No", 0, "The 95th observation is among the 96 passing times."],
  "eval-glassware": ["Accuracy rises overall but falls on urgent appeals. Which finding matters to an appeals gate?", "The combined average", "The appeals result", 1, "The group that the gate protects needs its own measurement."],
  "market-scales": ["A unique timestamp moves ahead of a long repeated policy. What happens to the matching prefix?", "It ends at the first difference", "It skips over the timestamp", 0, "A reusable prefix must match in order."],
  "tenant-keys": ["A request names Store B. The verified session belongs to A. Which sets the boundary?", "The requested store", "The authenticated scope", 1, "A requested identifier cannot expand authorization."],
  "control-audit": ["The payee changed after approval while the amount stayed fixed. Is the new payment covered?", "No", "Yes", 0, "The approval binds the exact transaction."],
  "handover-binder": ["One check runs unattended for 12 minutes after 2 minutes of setup. How much staff effort?", "14 minutes", "2 minutes", 1, "Elapsed time includes the unattended wait."],
  "stadium-breakers": ["100 questions share 150 calls. Each used one. How many extra calls remain?", "50", "150", 0, "Each initial call counts against the same pool."],
  "arena-engine": ["Two orders follow the same steps until one lookup requests a second search. What changed?", "Only the input text", "The next action depends on a result", 1, "A result now determines which operation comes next."],
  "theatre-seats": ["The p95 rose by six seconds. Does that identify a slow database?", "No, compare timed steps", "Yes, roll it back", 0, "A total alone cannot locate a delay."],
  "plaza-race": ["Streaming starts four seconds sooner. The final token arrives at the same time. What improved?", "Total completion time", "Time to first visible words", 1, "Earlier feedback can leave total duration unchanged."],
  "fleet-console": ["A prohibited change must never execute unattended. Which control can stop it before execution?", "An enforced pre-action check", "A review after the run", 0, "Later review detects an action after it has already happened."],
};
