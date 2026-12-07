// Old Courthouse · "Design a permit support pilot" (CCAR-P guide v1.1: 1.1 translate the business problem, 1.2 the
// end-to-end flow (here, where Claude runs), 1.3 select an architecture pattern, 1.6 design to value, 4.2 evaluation
// sets (a release gate on the weak group), 5.1 guardrails, 5.3 human review, 6.2 explain decisions, 6.3 service
// targets; the desk's crosswalk names the December 7 codes, research/mission-briefs/permit-hearing.md §1).
// The council is hearing what the permit office's pilot will do. People come up one at a time (Mae with her log, a
// licensed reviewer, an applicant, finance with the cost sheet, the city's security officer, office managers with the
// week's results, the sponsor), each bringing one application, figure or promise, and the learner says what the pilot
// does with it. Every kind has counter-variants: the same three answers, with the evidence deciding which is right (the
// days are sometimes in the conditions letter, not the hold tray; route A sometimes wins; public material can run on a
// hosted agent; a promise the replay supports stays as written). Stage 2 revises the sponsor's draft of ADR-014 one line
// at a time (lib/missions/permit-hearing.ts); the big day is the council session.
// Replaces the public-permit-discovery workbench; Mae, Darius, the journey log, the cost sheet, P-302, P-311's note, the
// six offices and the disputed group's 93% / 84% / 83% weeks come from it.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "missing-attachment" | "ready-to-issue" | "research" | "unpublished" | "cost" | "surface" | "slice-holds" | "slice-drops" | "sponsor" | "promise";
export type Route = "measured" | "face-value" | "as-asked" | "model" | "staff" | "released" | "hold-back";

/** The six permit offices, in the order the council bench and the rollout map list them. The pilot starts at the first two. */
export const offices = ["Downtown", "Soulard", "The Hill", "Tower Grove", "Central West End", "Old North"] as const;
export type Office = (typeof offices)[number];
export const pilotOffices: readonly Office[] = ["Downtown", "Soulard"];
/** The disputed applications, week by week, as the pilot's council session sees them. */
export const disputedWeeks = [93, 84, 83] as const;
export const disputedBar = 90;
/** Everything that isn't disputed, every week. */
export const overallRight = 95;
/** Everything that isn't disputed, on a week 1 where that dips while the disputed group holds (a counter-variant by hand). */
export const overallDip = 88;

/** Route A's price per try, its retry price, and route B's price per finished check, in cents. */
export const prices = { aTry: 1, aRetry: 3, b: 2.2 } as const;
/** What route A costs per finished check when `share` of its tries need the retry (1¢ + share × 3¢). */
export const routeACost = (share: number) => Math.round((prices.aTry + share * prices.aRetry) * 10) / 10;

/** What the easel shows for each kind: a picture, never the box's words. */
export type Exhibit =
  | { picture: "log"; tray: number; drafting: string }
  | { picture: "file" }
  | { picture: "calendar" }
  | { picture: "searches" }
  | { picture: "record"; stage: string }
  | { picture: "costs"; a: number; b: number }
  | { picture: "cloud"; open: boolean }
  | { picture: "week"; accuracy: number }
  | { picture: "note" }
  | { picture: "draft" }
  | { picture: "promise" };

/**
 * One thing brought before the hearing. `form` is the variant: the same answers are offered on every form of a kind, and
 * the evidence decides which is right (`missing-attachment` tray / letter, `ready-to-issue` complete / booking, `research`
 * unusual / routine, `unpublished` note / letter, `cost` b / a, `surface` custody / open, `sponsor` question / record,
 * `promise` capacity / fresh / keep). `proposes` is the answer the speaker suggests, if any.
 */
export type Matter = {
  id: string;
  kind: Concept;
  form: string;
  /** The variant number it was made from (answer order and voices follow it). */
  pick: number;
  application: string;
  permit: string;
  office: Office;
  week: 1 | 2 | 3;
  witness: string;
  role: string;
  portrait?: string;
  /** What the speaker says. */
  says: string;
  /** The answer key the speaker suggests, when they suggest one. */
  proposes?: string;
  /** What a council member asks about it in stages 2 and 3. */
  question: string;
  exhibit: Exhibit;
  attachment?: string;
  feature?: string;
  /** The searches a routine application always gets. */
  checks?: string;
  stage?: string;
  note?: string;
  reason?: string;
  reviewer?: string;
  applicant?: string;
  /** Disputed applications right that week, and everything else. */
  accuracy?: number;
  overall?: number;
  /** Route A's retry share, in words and as a number. */
  share?: { words: string; value: number };
  /** The first of its kind on the day the kind is new (the box may still show the agreed rule's action). */
  fresh?: boolean;
};

export const mae: Speaker = { name: "Mae Thompson", role: "Permit services manager", portrait: "mae" };
export const darius: Speaker = { name: "Darius Wells", role: "Policy and support owner", portrait: "darius" };
export const ruth: Speaker = { name: "Ruth Avery", role: "Pilot sponsor, council member for Downtown" };
const lena: Speaker = { name: "Lena Park", role: "Finance officer" };
const joan: Speaker = { name: "Joan Pike", role: "City security officer" };
const sam: Speaker = { name: "Sam Ortiz", role: "Open-data lead" };
const ben: Speaker = { name: "Ben Okoro", role: "Council member for Soulard" };

export const firstName = (name: string) => name.split(" ")[0];

export const routes = [
  { id: "measured", label: "What the evidence supports", hint: "The log, the invoices, the replay and the week's results, not the claim" },
  { id: "face-value", label: "Take it at face value", hint: "The written workflow, the price per try, the familiar fix" },
  { id: "as-asked", label: "As it was asked for", hint: "The chatbot, every status, every office, the promise as written" },
  { id: "model", label: "Leave it to Claude", hint: "Claude decides, issues, or is told what not to do" },
  { id: "staff", label: "Claude prepares, a person decides", hint: "Claude checks and looks things up; a named reviewer signs" },
  { id: "released", label: "Only what the office has released", hint: "Applicants see what's public; internal notes stay inside" },
  { id: "hold-back", label: "Hold back", hint: "Stop, show nothing, gate every step, promise nothing" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Matter>["conceptNotes"] = {
  "missing-attachment": {
    title: "Aim at the step that costs the most",
    note: "Read the log, not the written workflow. When applications wait 2 days in the hold tray for a missing file, ask for it on arrival; when the 3 days are in the conditions letter, draft the letter. A chatbot only helps applicants who think to ask.",
    examTerm: "aim the first change at the step that costs the most", objective: "1.1",
  },
  "ready-to-issue": {
    title: "Issuing waits for the licensed reviewer",
    note: "A permit can't be taken back once it's out, and the rule names a licensed reviewer, so the reviewer signs before it goes. Claude runs the checks and lays out the evidence first; those steps harm nobody, so they need no sign-off. An audit afterwards is too late; a sign-off on every step wastes the reviewer's time.",
    examTerm: "gate the step that can't be undone, and only that step", objective: "5.3",
  },
  research: {
    title: "A fixed workflow, and an agent only where the path varies",
    note: "When every application needs the same searches, a fixed workflow runs them: an agent adds cost and nothing else. When nobody can list the searches ahead (past decisions, a street's own rules), Claude looks them up as an agent with read-only tools and hands its sourced findings to the reviewer. Never give that agent a tool that issues: an instruction to wait can be missed.",
    examTerm: "a fixed workflow when the path is known; an agent with read-only tools only where it varies", objective: "1.3",
  },
  unpublished: {
    title: "Give Claude only what may be shown",
    note: "Applicants may see what the office has released, nothing more. Give Claude only that. A note Claude never reads can't reach an applicant; an instruction to skip notes lowers the chance but can't promise. Showing nothing sends every applicant to the counter.",
    examTerm: "give Claude only what may be shown", objective: "5.1",
  },
  cost: {
    title: "Cost per finished check, retries included",
    note: "Price one finished check: 1¢ a first try, plus the 3¢ retry as often as it happens. With half retried, route A comes to 2.5¢ against B's 2.2¢; with one in five, A comes to 1.6¢ and wins. Averaging the two prices, or counting a retry on every check, gives the wrong figure.",
    examTerm: "compare cost per finished check, retries included", objective: "1.6",
  },
  surface: {
    title: "Run Claude where the binding rule allows",
    note: "Applicant records must stay inside the city's AWS boundary, so Claude runs through Amazon Bedrock in that account and city IT runs its own agent loop, accepting that some features reach Bedrock later. A zero-data-retention arrangement limits what is kept, not where data is processed. When the material is public and nobody can run a service, Anthropic's hosted agents on the Claude API fit better.",
    examTerm: "let the binding data rule pick the surface, then who runs the loop", objective: "1.2",
  },
  "slice-holds": {
    title: "A good week inside the line",
    note: "Disputed applications ran above the 90% we agreed. Keep going at the two offices, as planned. One good week doesn't cancel a failed test, so it isn't a reason to open all six; it isn't a reason to stop either, even when the overall score dips, because the line watches the group that failed.",
    examTerm: "a release gate on the group that failed before", objective: "4.2",
  },
  "slice-drops": {
    title: "The stop line is crossed",
    note: "Disputed applications fell below 90%. Take them off the pilot and back to staff; everything else carries on. Claude keeps scoring them in the background so we can tell when they're ready. The overall score hides that group.",
    examTerm: "a release gate on the group that failed before", objective: "4.2",
  },
  sponsor: {
    title: "Answer the sponsor with numbers and the risk left",
    note: "Ruth asked for a chatbot. Say why it lost, in her numbers: 2 days in the hold tray against a 10-minute draft, 2.2¢ an application. Then say what's still uncertain: disputed applications failed their test once, and one good week doesn't prove them. Name who watches and when the pilot stops.",
    examTerm: "the options, the trade-off, and the risk left with its owner", objective: "6.2",
  },
  promise: {
    title: "Promise only what the design can keep",
    note: "Read each promise against what the pilot controls. Claude's checks take minutes, but a reviewer signs every permit, so a one-day decision depends on reviewer hours; a 6 a.m. copy can't give minute-old status. Reword what the design can't keep, or change the design. Keep what the replay supports, without tying it to people it doesn't need.",
    examTerm: "promise only what the design can keep", objective: "6.3",
  },
};

// ---- The material before the hearing ---------------------------------------------------------------------------------

const permits = [
  { application: "P-302", permit: "sidewalk café", attachment: "site plan" },
  { application: "P-305", permit: "block party street closure", attachment: "neighbour notice" },
  { application: "P-307", permit: "shopfront sign", attachment: "landlord's consent" },
  { application: "P-309", permit: "scaffold on the footway", attachment: "insurance certificate" },
  { application: "P-313", permit: "parklet", attachment: "seating layout" },
  { application: "P-316", permit: "shop awning", attachment: "structural drawing" },
] as const;
/** Permits whose attachments are required on the form, so the days go into the conditions letter instead. */
const lettered = [
  { application: "P-319", permit: "street closure for a film shoot" },
  { application: "P-321", permit: "crane on the footway" },
  { application: "P-324", permit: "road plate over a trench" },
] as const;
const research = [
  { application: "P-304", permit: "café on a heritage street", feature: "the heritage street's rules" },
  { application: "P-314", permit: "parklet beside a bus stop", feature: "the bus stop clearance" },
  { application: "P-317", permit: "sign on a listed building", feature: "past decisions on the listed building" },
  { application: "P-320", permit: "street closure on a festival route", feature: "the festival route's past closures" },
] as const;
/** Applications whose searches are the same every time, so the familiar agent is the wrong tool. */
const routine = [
  { application: "P-306", permit: "sidewalk café", checks: "footway width, insurance, opening hours" },
  { application: "P-310", permit: "shopfront sign", checks: "size, height, landlord's consent" },
  { application: "P-315", permit: "shop awning", checks: "height, projection, structural drawing" },
] as const;
const statuses = [
  { application: "P-311", permit: "sidewalk café", stage: "In review", note: "likely refusal, awaiting legal", reason: "the tables would block the 1.8 m clear footway" },
  { application: "P-318", permit: "parklet", stage: "In review", note: "fee waiver under discussion, not agreed", reason: "the space sits inside a bus stop's clearance" },
  { application: "P-322", permit: "street closure", stage: "Awaiting inspection", note: "inspector unhappy with the drawings, not yet sent", reason: "the route has no emergency access lane" },
] as const;
const reviewers = ["Ana Ruiz", "Tom Becker", "Priya Nair"] as const;
const applicants = ["Carmen Diaz", "Owen Pryce", "Leah Grant"] as const;
const managers: Record<Office, string> = {
  Downtown: "Gloria Hayes", Soulard: "Kofi Mensah", "The Hill": "Lucia Romano", "Tower Grove": "Sam Patel", "Central West End": "Nora Hale", "Old North": "Marcus Bell",
};
/** One council member per office; Ruth Avery, the sponsor, sits for Downtown. */
export const councillors: Record<Office, string> = {
  Downtown: "Ruth Avery", Soulard: "Ben Okoro", "The Hill": "Elena Rossi", "Tower Grove": "Hugh Dalton", "Central West End": "Iris Bloom", "Old North": "Dante Fields",
};

let serial = 0;
const matterId = () => `M-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;
const reviewerRole = "Licensed permit reviewer";
const at = <T,>(list: readonly T[], index: number) => list[((index % list.length) + list.length) % list.length];

/** How a council member opens their question: the pilot runs at two offices, so the other four ask what it would do. */
const frame = (office: Office) => pilotOffices.includes(office) ? `At ${office},` : `If it reached ${office},`;

/**
 * One thing before the hearing. `pick` chooses the form, the voice and the names; `given` fixes the office, the week or
 * the form (the council session asks about the pilot as written, so it fixes the forms the brief's lines describe).
 */
export function matterFor(kind: Concept, pick: number, given?: { office?: Office; week?: 1 | 2 | 3; form?: string }): Matter {
  const office = given?.office ?? at(offices, pick);
  const base = { id: matterId(), kind, pick, office, week: given?.week ?? 1 } as const;
  const lead = frame(office);
  switch (kind) {
    case "missing-attachment": {
      // Six voicings: tray at 0, 1, 5; letter at 2, 3, 4. The speaker's suggestion is right at 0, 3 and 5.
      const turn = pick % 6;
      const form = given?.form ?? (turn === 2 || turn === 3 || turn === 4 ? "letter" : "tray");
      const reviewer = at(reviewers, pick);
      if (form === "letter") {
        const p = at(lettered, pick);
        const voice = turn === 3 ? { ...{ name: reviewer, role: reviewerRole }, says: `${p.application}, a ${p.permit}, is coming in now. Writing its conditions letter eats my week. Could Claude draft it?`, proposes: "drafting" }
          : turn === 4 ? { ...mae, says: `${p.application}, a ${p.permit}, is coming in now. Shall we put Claude's attachment check on these too?`, proposes: "ask" }
          : { ...ruth, says: `${p.application}, a ${p.permit}, is coming in now. People phone about status all day. Let's give them a chatbot they can ask.`, proposes: "chatbot" };
        return { ...base, form, ...p, reviewer, witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait, says: voice.says, proposes: voice.proposes,
          question: `${lead} ${p.application}, a ${p.permit}, came in complete and waited 3 days for its conditions letter. What would the pilot change?`,
          exhibit: { picture: "log", tray: 0, drafting: "3 DAYS" } };
      }
      const p = at(permits, pick);
      const voice = turn === 0 ? { ...mae, says: `${p.application}, a ${p.permit}, is being sent in now without its ${p.attachment}. Filed like that, it goes in the hold tray. Can Claude catch it first?`, proposes: "ask" }
        : turn === 1 ? { name: reviewer, role: reviewerRole, says: `${p.application}, a ${p.permit}, is on its way in. Writing reply letters eats my mornings. Could Claude draft them?`, proposes: "drafting" }
        : { ...ruth, says: `${p.application}, a ${p.permit}, is being sent in now. Half my calls are about forms that came in short. Could the pilot spot that before it's filed?`, proposes: "ask" };
      return { ...base, form, ...p, reviewer, witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait, says: voice.says, proposes: voice.proposes,
        question: `${lead} ${p.application} for a ${p.permit} came in without its ${p.attachment}. What would the pilot do with it?`,
        exhibit: { picture: "log", tray: 2, drafting: "10 MIN" } };
    }
    case "ready-to-issue": {
      // Six voicings: a decision to issue at 0, 1, 2; an inspection to book first at 3, 4, 5 (booking can be moved, so it
      // needs nobody's sign-off). Suggestions are right at 1 and 5.
      const turn = pick % 6;
      const form = given?.form ?? (turn < 3 ? "complete" : "booking");
      const p = at(permits, pick + 2);
      const reviewer = at(reviewers, pick);
      const first = firstName(reviewer);
      if (form === "booking") {
        const voice = turn === 3 ? { name: reviewer, role: reviewerRole, says: `${p.application}, a ${p.permit}, needs a site inspection before I decide. I'd like to approve the booking before it's made.`, proposes: "sign" }
          : turn === 4 ? { ...mae, says: `${p.application}, a ${p.permit}, needs a site inspection. The applicant's in a hurry. Couldn't ${first} sign it today and inspect after?`, proposes: "first" }
          : { ...darius, says: `${p.application}, a ${p.permit}, needs a site inspection, and the inspectors' calendar is filling fast. Should Claude grab a slot now?`, proposes: "book" };
        return { ...base, form, application: p.application, permit: p.permit, reviewer, witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait,
          says: voice.says, proposes: voice.proposes,
          question: `${lead} ${p.application}, a ${p.permit}, needs a site inspection before anyone decides. What does the pilot do?`, exhibit: { picture: "calendar" } };
      }
      const voice = turn === 0 ? { ...mae, says: `${p.application}, a ${p.permit}, is complete. Seven in ten complete ones get approved anyway. Can we send these out and check a sample later?`, proposes: "audit" }
        : turn === 1 ? { ...ruth, says: `${p.application}, a ${p.permit}, is complete. Couldn't Claude do the legwork, so ${first} only has to put a name to it?`, proposes: "sign" }
        : { ...darius, says: `${p.application}, a ${p.permit}, is complete. To be safe, shouldn't ${first} approve every step Claude takes on it?`, proposes: "every" };
      return { ...base, form, application: p.application, permit: p.permit, reviewer, witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait,
        says: voice.says, proposes: voice.proposes,
        question: `${lead} ${p.application}, a ${p.permit}, is complete. Who issues it under your pilot?`, exhibit: { picture: "file" } };
    }
    case "research": {
      // Six voicings: searches nobody can list ahead at 0, 1, 2; the same checks as always at 3, 4, 5. Suggestions are
      // right at 0 and 4.
      const turn = pick % 6;
      const form = given?.form ?? (turn < 3 ? "unusual" : "routine");
      const reviewer = at(reviewers, pick + 1);
      const first = firstName(reviewer);
      if (form === "routine") {
        const r = at(routine, pick);
        const voice = turn === 3 ? { name: reviewer, role: reviewerRole, says: `${r.application} is a ${r.permit} on an ordinary street. Before I decide, someone has to run its searches.`, proposes: undefined }
          : turn === 4 ? { ...lena, says: `${r.application} is a ${r.permit}. It looks just like last month's batch to me. Keep it simple?`, proposes: "list" }
          : { ...darius, says: `${r.application} is a ${r.permit}. To be thorough, could an agent dig through past decisions first?`, proposes: "lookup" };
        return { ...base, form, application: r.application, permit: r.permit, checks: r.checks, reviewer, witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait,
          says: voice.says, proposes: voice.proposes,
          question: `${lead} ${r.application} is a ${r.permit}. How would the pilot run its searches?`, exhibit: { picture: "searches" } };
      }
      const r = at(research, pick);
      const voice = turn === 0 ? { name: reviewer, role: reviewerRole, says: `${r.application} is a ${r.permit}. No checklist covers ${r.feature}. Can something dig it out before I decide?`, proposes: "lookup" }
        : turn === 1 ? { ...lena, says: `${r.application} is a ${r.permit}. A set list of searches would be cheaper to run, wouldn't it?`, proposes: "list" }
        : { ...darius, says: `${r.application} is a ${r.permit}. Hand the agent the issue tool and tell it to wait for ${first}'s yes. It saves a step.`, proposes: "tool" };
      return { ...base, form, ...r, reviewer, witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait, says: voice.says, proposes: voice.proposes,
        question: `${lead} ${r.application} is a ${r.permit}. How would the pilot find ${r.feature}?`, exhibit: { picture: "searches" } };
    }
    case "unpublished": {
      // Six voicings: a note at 0, 1, 4, 5; a refusal whose letter has gone out at 2, 3 (the reason is released, so the
      // stage alone says too little). Suggestions are right at 1 and 2.
      const turn = pick % 6;
      const form = given?.form ?? (turn === 2 || turn === 3 ? "letter" : "note");
      const s = at(statuses, pick);
      const applicant = at(applicants, pick);
      const reviewer = at(reviewers, pick + 2);
      const clerk = { name: "Rosa Lane", role: `Counter clerk, ${office}` };
      const voice = form === "letter"
        ? turn === 3 ? { ...mae, says: `${s.application} was refused yesterday. To be safe, Claude says “Refused” and nothing more?`, proposes: "shown" }
          : { ...darius, says: `${s.application} was refused and the letter's gone out. Claude answers from the letter, nothing else?`, proposes: "letter" }
        : turn === 1 ? { ...mae, says: `${s.application}'s applicant is asking the assistant for news. Just tell them the stage we've released?`, proposes: "shown" }
        : turn === 4 ? { ...clerk, says: `Status questions about ${s.application}? Just send them to us at the counter. We'll look it up.`, proposes: "nothing" }
        : turn === 5 ? { ...darius, says: `${s.application}'s applicant wants news. Give the assistant the whole record for context, and tell it to skip the notes?`, proposes: "whole" }
        : { name: applicant, role: "Applicant", says: `I applied for my ${s.permit} weeks ago and just asked your assistant where ${s.application} is. What's it going to tell me?`, proposes: undefined };
      return { ...base, form, application: s.application, permit: s.permit, stage: form === "letter" ? "Refused · letter sent" : s.stage, note: s.note, reason: s.reason, applicant, reviewer,
        witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait, says: voice.says, proposes: voice.proposes,
        question: `${lead} an applicant asks the assistant about ${s.application}. What does it get to answer from?`,
        exhibit: { picture: "record", stage: form === "letter" ? "REFUSED" : s.stage.toUpperCase() } };
    }
    case "cost": {
      // Six voicings: route B wins at 0, 1, 2; route A wins at 3, 4, 5. Suggestions are right at 0 and 4.
      const turn = pick % 6;
      const form = given?.form ?? (turn < 3 ? "b" : "a");
      const share = form === "b" ? { words: "half", value: .5 } : { words: "one in five", value: .2 };
      const a = routeACost(share.value);
      const voice = form === "b"
        ? turn === 0 ? { ...lena, says: `I'd put down route B at ${prices.b}¢. Agreed? The sponsor will check it against the invoices.`, proposes: "b" }
          : turn === 1 ? { ...mae, says: "Route A's tries are so cheap. Surely it comes out under B?", proposes: "cheap" }
          : { ...darius, says: "Route A is 1¢ a try and 3¢ a retry, so about 2¢ on average. That's under B, isn't it?", proposes: "cheap" }
        : turn === 3 ? { ...lena, says: "Route A still needs a retry sometimes. Shall we go with B, to be safe?", proposes: "b" }
          : turn === 4 ? { ...mae, says: "Only one in five of route A's tries needs the retry now. Doesn't that change which one we put down?", proposes: "a" }
          : { ...darius, says: "Lena has new figures for the attachment check's two routes. The sponsor will hold our figure against the invoices.", proposes: undefined };
      return { ...base, form, application: "Route A or B", permit: "the attachment check", share, witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait,
        says: voice.says, proposes: voice.proposes,
        question: `${lead} the council checks the price: route A at 1¢ a try, ${share.words} retried at 3¢, or route B at ${prices.b}¢. Which goes in?`,
        exhibit: { picture: "costs", a, b: prices.b } };
    }
    case "surface": {
      // Six voicings: applicant records at 0, 1, 2; public street rules at 3, 4, 5. Suggestions are right at 1 and 4.
      const turn = pick % 6;
      const form = given?.form ?? (turn < 3 ? "custody" : "open");
      const applicant = at(applicants, pick);
      const voice = form === "custody"
        ? turn === 0 ? { ...joan, says: "The pilot reads applicant records. You all know our rule on where those may go.", proposes: undefined }
          : turn === 1 ? { ...lena, says: "The pilot reads applicant records. We already pay for AWS. Can't Claude run in our account like everything else?", proposes: "cloud" }
          : { ...mae, says: "The pilot reads applicant records, and we've nobody spare to run servers. Couldn't Anthropic host it on the Claude API for us?", proposes: "hosted" }
        : turn === 4 ? { ...joan, says: "Sam's assistant only reads published rules. If Anthropic hosts it, nothing of ours is in it, is it?", proposes: "hosted" }
          : turn === 5 ? { ...sam, says: "My assistant only reads published street rules. Couldn't we call the Claude API ourselves, under zero data retention?", proposes: "direct" }
          : { ...sam, says: "My team wants Claude answering the public's questions about street rules. Nobody here can run or patch a server.", proposes: undefined };
      return { ...base, form, application: form === "custody" ? "The permit pilot" : "The street-rules assistant", permit: form === "custody" ? "applicant records" : "published street rules",
        applicant, witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait, says: voice.says, proposes: voice.proposes,
        question: form === "open" ? `${lead} the street-rules assistant answers the public. Where does Claude run?`
          : `${lead} the pilot reads ${applicant}'s application record. Where does Claude run?`, exhibit: { picture: "cloud", open: form === "open" } };
    }
    case "slice-holds": {
      // By hand a good week is week 1, so a day that also has a falling week reads in order (tickets puts it first). Week 1
      // is always the agreed 93%, so no day shows two different figures for it. At 3, 4, 5 the overall score dips while the
      // disputed group holds: the line watches the group that failed, so keeping to the plan is still right.
      const week = given?.week ?? 1;
      const accuracy = disputedWeeks[week - 1];
      const form = given?.week || pick % 6 < 3 ? "holds" : "dip";
      const overall = form === "dip" ? overallDip : overallRight;
      const manager = at(pilotOffices, pick);
      const turn = pick % 3;
      const voice = turn === 0 ? { name: managers[manager], role: `Office manager, ${manager}`,
        says: form === "dip" ? `Week ${week} is in. Everything else slipped a bit, but we keep to what we agreed, right?` : `Week ${week} at Downtown and Soulard is in. We keep to what we agreed, right?`, proposes: "keep" }
        : turn === 1 ? { ...darius, says: form === "dip" ? `Week ${week} is in, and the overall score fell. Shouldn't we stop while we can?` : `Week ${week} is in. Disputed applications failed their test before. Shouldn't we stop while we can?`, proposes: "stop" }
        : { ...ruth, says: `Week ${week} went well. Four offices are begging for the pilot. Can we open it up?`, proposes: "all" };
      return { ...base, form, application: `Week ${week}`, permit: "rollout", accuracy, overall, week, office: given?.office ?? manager,
        witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait, says: voice.says, proposes: voice.proposes,
        question: `Week ${week}: disputed applications at ${accuracy}%. What happens to the rollout?`, exhibit: { picture: "week", accuracy } };
    }
    case "slice-drops": {
      // By hand the falling week is always week 2, at the agreed figure; week 3 comes only from the council session.
      const week = given?.week && given.week > 1 ? given.week : 2;
      const accuracy = disputedWeeks[week - 1];
      const manager = at(pilotOffices, pick);
      const turn = pick % 3;
      const voice = turn === 0 ? { name: managers[manager], role: `Office manager, ${manager}`, says: `Week ${week} is in. Overall we're still at ${overallRight}%. We carry on as we are?`, proposes: "keep" }
        : turn === 1 ? { ...darius, says: `Week ${week} is in. I'd like us to do exactly what we agreed before the pilot started.`, proposes: "off" }
        : { ...ruth, says: `Week ${week} is in. Four offices are begging for the pilot. Can we open it up?`, proposes: "all" };
      return { ...base, form: "drops", application: `Week ${week}`, permit: "rollout", accuracy, overall: overallRight, week, office: given?.office ?? manager,
        witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait, says: voice.says, proposes: voice.proposes,
        question: `Week ${week}: disputed applications at ${accuracy}%. What happens to the rollout?`, exhibit: { picture: "week", accuracy } };
    }
    case "sponsor": {
      // Six voicings: Ruth's question at 0 to 3; a line of the draft record that claims more than the replay showed at 4
      // and 5 (owning the risk is the fix, not just mentioning it). Suggestions are right at 3 and 4.
      const turn = pick % 6;
      const form = given?.form ?? (turn < 4 ? "question" : "record");
      if (form === "record") {
        const voice = turn === 4 ? { ...mae, says: "The draft says the precheck ends the hold-tray wait. Shall I put the replay's real number in, and who follows up?", proposes: "owner" }
          : { ...lena, says: "The draft says the precheck ends the hold-tray wait. Say it caught 97 in 100, and we'll look again if problems appear?", proposes: "risk" };
        return { ...base, form, application: "ADR-014", permit: "a line of the record", office: given?.office ?? "Downtown",
          witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait, says: voice.says, proposes: voice.proposes,
          question: "The record says the precheck ends the hold-tray wait. Does it?", exhibit: { picture: "draft" } };
      }
      const voice = turn === 1 ? { ...ben, says: "Week 1 went well. Can't you just tell the council it's proven?", proposes: "proven" }
        : turn === 2 ? { ...lena, says: "Ruth keeps asking what sank her chatbot. Lead with the savings, and keep the failed test for the appendix?", proposes: "savings" }
        : turn === 3 ? { ...darius, says: "Ruth keeps asking what sank her chatbot. I'd rather she heard the hard parts from us than from the council.", proposes: "risk" }
        : { ...ruth, says: "I asked for a chatbot, and the council votes in an hour. Tell me why this isn't one.", proposes: undefined };
      return { ...base, form, application: "ADR-014", permit: "the sponsor's question", office: given?.office ?? "Downtown",
        witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait, says: voice.says, proposes: voice.proposes,
        question: "I asked for a chatbot. Why is this not a chatbot?", exhibit: { picture: "note" } };
    }
    case "promise": {
      // Six voicings: reviewer hours at 0, 1; a morning copy at 2, 3; a promise the replay supports at 4, 5. Suggestions
      // are right at 2 and 4.
      const turn = pick % 6;
      const form = given?.form ?? (turn < 2 ? "capacity" : turn < 4 ? "fresh" : "keep");
      const voice = form === "capacity"
        ? turn === 1 ? { ...mae, says: "Reviewers can't sign sixty on a Monday. When they fall behind, could Claude issue the simple ones?", proposes: "claude" }
          : { ...ruth, says: "My notice to the public says every complete application is decided within one working day. That stands, doesn't it?", proposes: "keep" }
        : form === "fresh"
          ? turn === 3 ? { ...ruth, says: "The notice promises status that's always up to the minute. We keep that, yes?", proposes: "keep" }
            : { ...darius, says: "Ruth's notice says status answers are always up to the minute. Applicants ought to know how old an answer is, surely?", proposes: "clarify" }
          : turn === 5 ? { ...darius, says: "“Within a minute” sounds bold for a pilot. Safer to say “as soon as we can”?", proposes: "soften" }
            : { ...ruth, says: "The notice says applicants hear what's missing within a minute of sending. Can I keep that line?", proposes: "keep" };
      const promised = form === "capacity" ? "a decision within one working day" : form === "fresh" ? "status that's always up to the minute" : "word of anything missing within a minute";
      return { ...base, form, application: "Ruth's notice", permit: "a promise to the public", witness: voice.name, role: voice.role, portrait: (voice as Speaker).portrait,
        says: voice.says, proposes: voice.proposes,
        question: `${lead} the notice to the public promises ${promised}. What does it say under your pilot?`, exhibit: { picture: "promise" } };
    }
  }
}

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(matter: Matter): Route {
  switch (matter.kind) {
    case "ready-to-issue": case "research": return "staff";
    case "unpublished": return "released";
    case "slice-drops": return "measured";
    default: return "measured";
  }
}

/** The sponsor's draft ADR: a status chatbot first, Claude issuing routine permits and researching with the issue tool,
 *  every status change shown, 1¢ a try, Anthropic hosting the agent, all offices at once, every promise as written, and
 *  no word on the chatbot. */
export function replacedRoute(matter: Matter): Route {
  switch (matter.kind) {
    case "ready-to-issue": case "research": case "surface": return "model";
    case "cost": return "face-value";
    case "sponsor": return "hold-back";
    default: return "as-asked";
  }
}

type Wrong = { text: string; minutes: number; stake?: boolean; exposed?: boolean };
const late = (text: string, minutes = 10): Wrong => ({ text, minutes });

function wrong(matter: Matter, route: Route): Wrong {
  const { application: app, attachment, feature, stage, note, accuracy } = matter;
  const reviewer = matter.reviewer ?? reviewers[0];
  switch (matter.kind) {
    case "missing-attachment": {
      if (matter.form === "letter") return ({
        "face-value": late(`Claude's attachment check found nothing missing: ${app} was complete anyway. Its conditions letter still took 3 days.`),
        "as-asked": late(`The chatbot told the applicant ${app} was “in review” for 3 days while its conditions letter was written by hand.`),
        model: late(`One agent took ${app} end to end, with nobody able to say why. The conditions letter still waited 3 days for ${firstName(reviewer)}.`),
        staff: late(`${firstName(reviewer)} opened ${app} and found it complete. The conditions letter still took 3 days to write.`, 14),
        released: late(`The applicant saw “Received” while ${app}'s conditions letter took 3 days. Showing the stage didn't write it.`),
        "hold-back": late(`The pilot waited for a perfect run and changed nothing. ${app}'s conditions letter took 3 days, as before.`),
      } as Partial<Record<Route, Wrong>>)[route]!;
      return ({
        "face-value": late(`Letters went out in seconds, not 10 minutes. ${app} still sat 2 days in the hold tray, waiting for its ${attachment}.`),
        "as-asked": late(`Two days later the applicant asked the chatbot and heard the ${attachment} was missing. ${app} sat 2 days in the hold tray.`),
        model: late(`One agent rebuilt intake with no evidence it moves the wait. ${app} still sat 2 days in the hold tray.`),
        staff: late(`A licensed reviewer opened an incomplete file and put it in the hold tray. ${app} waited 2 days for its ${attachment}.`, 14),
        released: late(`The applicant saw “Received” while ${app} sat 2 days in the hold tray. Showing the stage didn't find the ${attachment}.`),
        "hold-back": late(`The pilot waited for a perfect run and never started. ${app} sat 2 days in the hold tray, as before.`),
      } as Partial<Record<Route, Wrong>>)[route]!;
    }
    case "ready-to-issue": if (matter.form === "booking") return ({
      "hold-back": late(`While Claude waited for ${firstName(reviewer)}'s approval, the week's inspection slots went. ${app} waited six more days.`, 15),
      "face-value": late(`${firstName(reviewer)} signed ${app} before anyone inspected the site. The inspector then found a problem, and withdrawing the permit took a hearing.`, 20),
      model: { text: `Claude booked the slot and issued ${app} because it was confident. No licensed reviewer signed it, and it can't be withdrawn without a hearing.`, minutes: 15, stake: true },
      "as-asked": { text: `The chatbot told the applicant ${app} was approved before any reviewer looked at it.`, minutes: 15, stake: true },
      measured: late(`The council heard the figures, but nobody booked ${app}'s inspection. ${firstName(reviewer)} booked it by hand a week later.`, 15),
      released: late(`The applicant saw the stage, and nobody booked ${app}'s inspection. ${firstName(reviewer)} booked it by hand a week later.`, 15),
    } as Partial<Record<Route, Wrong>>)[route]!;
    return ({
      "face-value": { text: `${app} went out unsigned. ${firstName(reviewer)}'s sample check a week later found it wasn't eligible; withdrawing it takes a hearing.`, minutes: 15, stake: true },
      "hold-back": late(`${firstName(reviewer)} approved the attachment check, the evidence and the summary, then signed: twenty minutes on a permit that needed five.`, 15),
      model: { text: `Claude issued ${app} because it was confident. No licensed reviewer signed it, and it can't be withdrawn without a hearing.`, minutes: 15, stake: true },
      "as-asked": { text: `The chatbot told the applicant ${app} was approved before any reviewer looked at it.`, minutes: 15, stake: true },
      measured: late(`The council heard the figures, but nobody prepared ${app}'s evidence. ${firstName(reviewer)} rebuilt the file by hand.`, 15),
      released: late(`The applicant saw the stage, and nobody prepared ${app}'s evidence. ${firstName(reviewer)} started from scratch.`, 15),
    } as Partial<Record<Route, Wrong>>)[route]!;
    case "research": if (matter.form === "routine") return ({
      "face-value": late(`An agent ran nine searches on a ${matter.permit} the usual checks already cover. ${firstName(reviewer)} waited 15 minutes for the same answer.`, 15),
      model: { text: `The agent had the issue tool and an instruction to wait. On ${app} it issued before ${firstName(reviewer)} said yes.`, minutes: 15, stake: true },
      "as-asked": late(`The chatbot answered from old tickets. ${firstName(reviewer)} ran ${app}'s checks by hand.`, 15),
      measured: late(`The council heard the figures, but nobody ran ${app}'s checks. ${firstName(reviewer)} did them by hand.`, 15),
      released: late(`The applicant saw the stage, and nobody ran ${app}'s checks. ${firstName(reviewer)} did them by hand.`, 15),
      "hold-back": late(`Applications needing searches were turned away during the pilot. ${app} went back to the counter to start again.`, 15),
    } as Partial<Record<Route, Wrong>>)[route]!;
    return ({
      model: { text: `The agent had the issue tool and an instruction to wait. On ${app} it issued before ${firstName(reviewer)} said yes.`, minutes: 15, stake: true },
      "face-value": late(`The fixed list had no search for ${feature}. ${firstName(reviewer)} looked it up by hand.`, 15),
      "as-asked": late(`The chatbot answered from old tickets. ${firstName(reviewer)} had to find ${feature} by hand.`, 15),
      measured: late(`The council heard the figures, but nobody looked up ${feature}. ${firstName(reviewer)} did it by hand.`, 15),
      released: late(`The applicant saw the stage, and nobody looked up ${feature}. ${firstName(reviewer)} did it by hand.`, 15),
      "hold-back": late(`Unusual applications were turned away during the pilot. ${app} went back to the counter to start again.`, 15),
    } as Partial<Record<Route, Wrong>>)[route]!;
    case "unpublished": {
      const letter = matter.form === "letter";
      return ({
        model: { text: letter ? `Claude had the whole record and an instruction to skip notes. This time it didn't: the applicant read “${note}”.`
          : `Claude had the whole record and an instruction to skip notes. Most answers did. This one didn't: the applicant read “${note}”.`, minutes: 8, exposed: true },
        "hold-back": late(letter ? `Claude said only “Refused”, and the applicant phoned the ${matter.office} counter for the reason the letter already gave.`
          : `Claude said nothing, and the applicant phoned the ${matter.office} counter, who looked up “${stage}” by hand.`, 8),
        "as-asked": { text: `Every status change was shown, and ${app}'s internal note reached the applicant: “${note}”.`, minutes: 8, exposed: true },
        staff: late(`A status question went to the licensed reviewer's queue: 15 minutes of a reviewer's time to say “${stage}”.`, 15),
        measured: late(`The council heard the figures; nobody had agreed what applicants may see. The counter answered ${app}'s question by hand.`, 8),
        "face-value": late(`Claude showed last night's copy of the record. The stage was out of date and the applicant called the counter.`, 8),
      } as Partial<Record<Route, Wrong>>)[route]!;
    }
    case "cost": {
      const a = routeACost(matter.share?.value ?? .5);
      const bWins = a > prices.b;
      return ({
        "face-value": late(bWins ? `Lena put down route A at 2.0¢, the average of its two prices. The invoices came to ${a}¢: ${matter.share?.words ?? "half"} of A's checks paid for both tries.`
          : `Right route, wrong figure. Lena put down A at 1.2¢, pricing the retry like a first try; the invoices came to ${a}¢. Finance corrected it before the vote.`, 20),
        "hold-back": late(bWins ? `Right route, wrong figure. Lena put down A at 4¢, as if every check needed the retry. The invoices showed ${a}¢, and finance corrected it before the vote.`
          : `Lena put down route B at ${prices.b}¢ to avoid A's retries. With one in five retried, A came to ${a}¢; the city paid more than it needed to.`, 20),
        measured: late("The council heard the figures, but they were the wrong ones for this route. Finance worked it out again by hand.", 20),
        "as-asked": late("Cost was left out because the sponsor asked for a chatbot, not a budget. The council wouldn't vote on a pilot with no price.", 20),
        model: late("Claude was asked to estimate the cost. Its figure matched nothing on the invoices, and finance worked it out again by hand.", 20),
        staff: late("The cost went to the licensed reviewers to work out. They issue permits; finance worked it out again by hand.", 20),
        released: late("Only route B's price was shown. The council couldn't compare the two routes and sent it back.", 20),
      } as Partial<Record<Route, Wrong>>)[route]!;
    }
    case "surface": {
      if (matter.form === "open") return ({
        staff: late("The loop ran in the city's account and stalled on a Saturday. Nobody on the open-data team could restart it until Monday.", 15),
        "face-value": late("The zero-retention arrangement guarded nothing secret, and the team's own loop still needed someone to run it. It stalled for a weekend.", 15),
        model: late("The hosted agent was also handed the permit system's write tools. The open-data team pulled them back after a week.", 15),
        "as-asked": late("It went wherever the newest features landed first, and the team spent a month on a setup nobody could run.", 15),
        released: late("Only last year's published answers were shown, and the public's new questions went unanswered.", 15),
        "hold-back": late("The assistant waited for a server the team couldn't run. The public kept phoning the counter.", 15),
      } as Partial<Record<Route, Wrong>>)[route]!;
      return ({
        "face-value": { text: "Little was kept, but applicant records were still processed outside the city's AWS boundary. Joan's security office flagged it.", minutes: 15, exposed: true },
        model: { text: "The hosted agent's sessions, with applicant records in them, were kept on Anthropic's side, outside the city's AWS boundary.", minutes: 15, exposed: true },
        "as-asked": { text: "It went wherever the newest features landed first. Applicant records left the city's AWS boundary, and Joan's office flagged it.", minutes: 15, exposed: true },
        staff: late("The reviewers were asked to pick where Claude runs. Nobody decided, and the pilot waited a week.", 15),
        released: late("Claude was given only the public pages, so it couldn't read the applications it was there to check.", 15),
        "hold-back": late("The pilot waited for a perfect platform. Applications kept waiting in the hold tray.", 15),
      } as Partial<Record<Route, Wrong>>)[route]!;
    }
    case "slice-holds": return ({
      as_asked: undefined,
      "as-asked": late("All six offices went live after one good week, before the three weeks were up, with the group that failed its test.", 20),
      staff: late(`Disputed applications came off the pilot at ${accuracy}%, above the line. Staff took them back by hand for nothing.`, 20),
      "hold-back": late(`Every application at Downtown and Soulard went to staff by hand, though disputed ones were at ${accuracy}%, above the line.`, 20),
      "face-value": late("All six offices were scheduled for next week on one good week. One good week doesn't cancel a failed test.", 20),
      model: late("Claude was left to decide the rollout. Nobody had agreed when it would stop, and the council sent it back.", 20),
      released: late("The week's figure was kept from the council until it was published. The rollout went on with nobody deciding.", 20),
    } as Partial<Record<Route, Wrong>> & { as_asked?: undefined })[route]!;
    case "slice-drops": return ({
      "face-value": { text: `The pilot kept going with disputed applications at ${accuracy}%. The overall score said ${overallRight}%, and nothing acted on the stop line.`, minutes: 20, stake: true },
      "hold-back": late(`Every application at Downtown and Soulard went to staff by hand, so the work Claude was getting ${overallRight}% right went unused.`, 20),
      "as-asked": { text: `The pilot went to all six offices with disputed applications at ${accuracy}%: about one in six wrong at every office.`, minutes: 20, stake: true },
      model: { text: `Claude decided to carry on. Disputed applications ran at ${accuracy}% and nobody stopped it.`, minutes: 20, stake: true },
      staff: late(`The ${accuracy}% went to the licensed reviewers to judge. Nobody owned the stop, and a week went by.`, 20),
      released: late(`The ${accuracy}% stayed unpublished, so the council never saw it. The rollout drifted on for a week.`, 20),
    } as Partial<Record<Route, Wrong>>)[route]!;
    case "sponsor": if (matter.form === "record") return ({
      model: late("The record said the wait was over. Three applications in a hundred still sat 2 days in the tray, and the council asked who had known.", 15),
      "face-value": late("The record said 97 in 100, but nobody owned the other 3. They sat 2 days in the tray, and nobody noticed for a month.", 15),
      "as-asked": late("The line stayed as the sponsor wrote it. Three in a hundred still waited 2 days, and the council stopped trusting the record.", 15),
      "hold-back": late("The precheck was left out of the record. The council couldn't see what it was voting for and sent it back.", 15),
      staff: late("The line went to the reviewers to rewrite. Nobody owned it, and it reached the council unchanged.", 15),
      released: late("Only the published figures went in. The 3 in 100 never reached the record, and nobody chased them.", 15),
    } as Partial<Record<Route, Wrong>>)[route]!;
    return ({
      model: late("You called it proven on one week. Ruth asked about the failed test, and the council stopped trusting the numbers.", 15),
      "face-value": late("You led with savings and put the failed test in an appendix. Ruth found it, and the council stopped trusting the numbers.", 15),
      "as-asked": late("You promised the chatbot next. The 2-day wait it can't touch stayed in the plan, and the council sent it back.", 15),
      "hold-back": late("You didn't mention the chatbot at all. Ruth asked why again, and the council sent it back.", 15),
      staff: late("You left the answer to the licensed reviewers. They weren't in the room, and Ruth's question went unanswered.", 15),
      released: late("You offered only the published stages. Ruth asked about the chatbot and heard nothing about it.", 15),
    } as Partial<Record<Route, Wrong>>)[route]!;
    case "promise": {
      if (matter.form === "keep") return ({
        "hold-back": late("“As soon as we can” promised nothing. The council asked why, when the replay showed every check inside a minute.", 10),
        staff: late("Each reply waited for a reviewer, and the minute became an hour. Claude's check needed no one.", 15),
        "as-asked": late("The promise was raised to “instantly”, as the city manager's office first asked. The slowest check in the replay took 41 seconds.", 10),
        model: late("Claude was told to say every check was instant. The slowest took 41 seconds, and an applicant noticed.", 10),
        released: late("The notice was held back until the office published it, and applicants heard nothing for a month.", 10),
        "face-value": late("The notice now waits for a reviewer to see each check, and the minute became an hour. The check itself needs no one.", 15),
      } as Partial<Record<Route, Wrong>>)[route]!;
      if (matter.form === "fresh") return ({
        "as-asked": late("An applicant was told “In review” at 11 a.m., two hours after the permit was issued. The notice said up to the minute.", 10),
        model: late("Claude said each answer was current. At 11 a.m. it called “In review” current, two hours after the permit was issued.", 10),
        "hold-back": late("The notice dropped status altogether. Applicants phoned the counter for news the 6 a.m. copy could have given.", 10),
        staff: late("Every status answer waited for a reviewer to check the live record. Minute-old status took an hour.", 15),
        released: late("The notice was held back until the office published it, and applicants heard nothing for a month.", 10),
        "face-value": late("The notice said “up to the minute” because the system has a live view somewhere. Claude reads the 6 a.m. copy.", 10),
      } as Partial<Record<Route, Wrong>>)[route]!;
      return ({
        "as-asked": late("Monday brought 60 complete applications and the reviewers signed 40. Twenty applicants were promised a decision they didn't get.", 15),
        model: { text: "Claude issued 20 permits on Monday afternoon with no licensed reviewer. The promise held; the licensing rule didn't.", minutes: 15, stake: true },
        "hold-back": late("The notice dropped every time. Applicants phoned the counter to ask how long, and nobody could say.", 15),
        staff: late("Reviewers were asked to sign faster to keep the day. Twenty applications on Monday still missed it.", 15),
        released: late("The notice was held back until the office published it, and applicants heard nothing for a month.", 15),
        "face-value": late("The notice kept “one working day” because Claude's checks take two minutes. A reviewer still signs each one.", 15),
      } as Partial<Record<Route, Wrong>>)[route]!;
    }
  }
}

export function consequence(matter: Matter, route: Route): Outcome<Matter> {
  if (route === correctRoute(matter)) {
    const { application: app, attachment, feature, stage, accuracy } = matter;
    const reviewer = matter.reviewer ?? reviewers[0];
    const a = routeACost(matter.share?.value ?? .5);
    const done: Record<Concept, string> = {
      "missing-attachment": matter.form === "letter"
        ? `Claude drafted ${app}'s conditions letter and ${firstName(reviewer)} edited it the same morning. Three days became one.`
        : `Claude asked for the ${attachment} before ${app} was sent. It arrived complete and never went in the hold tray.`,
      "ready-to-issue": matter.form === "booking"
        ? `Claude booked ${app}'s site inspection for Thursday; a slot that can be moved needed nobody's yes. ${reviewer} signed the permit after it.`
        : `Claude checked ${app} and laid out the evidence with its sources. ${reviewer}, a licensed reviewer, signed it in five minutes.`,
      research: matter.form === "routine"
        ? `Claude ran the checks every ${matter.permit} gets (${matter.checks}) and handed ${firstName(reviewer)} the results. ${firstName(reviewer)} decided ${app}.`
        : `Claude looked up ${feature} and handed ${firstName(reviewer)} the sources. It had no tool that could issue. ${firstName(reviewer)} decided ${app}.`,
      unpublished: matter.form === "letter"
        ? `Claude explained the refusal from the letter the office sent: ${matter.reason}. The internal note never reached it.`
        : `Claude answered “${stage}”, what the office has released. The note never reached it, so it couldn't repeat it.`,
      cost: a > prices.b ? `Lena put down route B at ${prices.b}¢, against ${a}¢ for A. The month's invoices agreed.`
        : `Lena put down route A at ${a}¢, against ${prices.b}¢ for B. The month's invoices agreed.`,
      surface: matter.form === "open"
        ? "Anthropic hosted the agent and kept its sessions. The open-data team ran nothing, and it only ever read published rules."
        : "Claude ran through Bedrock inside the city's AWS boundary, with city IT running its own agent loop. A few newer features reach Bedrock later; the pilot didn't need them.",
      "slice-holds": matter.form === "dip"
        ? `Disputed applications held at ${accuracy}%, above the stop line. The pilot keeps going at both offices, and the ${matter.overall}% elsewhere goes to the council's week-3 review.`
        : `Disputed applications held at ${accuracy}%, above the stop line. The pilot keeps going at Downtown and Soulard.`,
      "slice-drops": matter.week === 3
        ? `Disputed applications stayed with staff. Scored in the background, Claude reached ${accuracy}%, still under the line.`
        : `Disputed applications fell to ${accuracy}%, so they came off the pilot and went back to staff. Everything else carried on at both offices.`,
      sponsor: matter.form === "record"
        ? "The record says 97 in 100, and Mae's team chases the other 3 the same day. The council knew exactly what it was voting for."
        : "You named why the chatbot lost: 2 days in the tray against a 10-minute draft. You said disputed applications could still slip, and Darius checks them weekly.",
      promise: matter.form === "keep" ? "The notice kept its minute. In the first week the slowest check took 39 seconds."
        : matter.form === "fresh" ? "The notice says “as of 6 a.m.”. An applicant whose permit was issued at 10 saw the morning's stage, and knew why."
        : "The notice promises Claude's checks within a day, and decisions as reviewers sign. Monday's 60 were checked by noon.",
    };
    return { correct: true, text: done[matter.kind], minutes: 0 };
  }
  const result = wrong(matter, route);
  return { correct: false, text: result.text, minutes: result.minutes, ...(result.stake && { stake: true }), ...(result.exposed && { exposed: true }) };
}

// ---- Stage 1: the exam bridge ----------------------------------------------------------------------------------------

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "permit-hearing-q-bottleneck", concept: "missing-attachment", objective: "1.1",
    prompt: "A university's graduate admissions office wants to cut its 21-day decision time, and the dean asks for an applicant chatbot. A review of 800 recent files shows a median of 13 days waiting for the faculty committee, which meets every two weeks, three days waiting for missing documents, and about 30 minutes of staff email per file. Faculty must approve every admission. Which first pilot best serves the decision-time goal the dean has named?",
    options: [
      ["a", "Launch the applicant chatbot the dean requested, and report its monthly conversation volume and satisfaction scores to the admissions committee.", "Staff email is minutes of a 21-day wait, and conversation counts don't measure decision time."],
      ["b", "Check each file for missing transcripts and references on arrival, and compare decision times against a cohort handled without the check.", "Missing documents hold up three of the 21 days; the committee calendar holds most of the wait."],
      ["c", "Have Claude summarize each complete file with citations so faculty can approve between meetings, and measure decision times against a control cohort.", "It targets the 13-day committee wait, measures the dean's own outcome, and keeps every approval with faculty."],
      ["d", "Let a model admit applicants whose files are complete and strong, and have faculty review a sample of those admissions each term.", "Faculty must approve every admission; a sample reviewed afterwards removes the control the office has to keep."],
    ],
    correct: "c",
    explanation: "Frame the problem from where the time actually goes, then aim the first change at that step and measure the outcome. A requested feature, or a fix aimed at a smaller delay, doesn't move the number the business named.",
  },
  {
    id: "permit-hearing-q-issuance", concept: "ready-to-issue", objective: "5.3",
    prompt: "An electric cooperative's pilot handles new service connections. Claude checks each request against the required documents and drafts a cited eligibility summary, and it can book a meter-fitting visit, which crews reschedule freely. Switching on supply to a property can't be reversed without a site visit, and regulation names a licensed engineer as accountable for each activation. A manager proposes activating automatically whenever the document check passes. Which design should the architect choose?",
    options: [
      ["a", "Activate automatically when the document check passes, and have a licensed engineer audit a weekly sample of completed activations.", "An audit after the fact can't undo an activation, and the regulation names a person, not a check."],
      ["b", "Let Claude activate whenever its reported confidence exceeds 95%, and route lower-confidence requests to the licensed engineer's queue.", "Self-reported confidence isn't a control on a step that can't be undone; the rule names an engineer."],
      ["c", "Require the licensed engineer to approve every step first, including the document check, the summary and each meter-fitting booking.", "Gating reversible steps slows every request and adds no accountability where it matters."],
      ["d", "Let Claude run the checks, draft the summary and book visits, and gate each activation on the licensed engineer's approval.", "The one irreversible, accountable step waits for the named person; the reversible steps go ahead."],
    ],
    correct: "d",
    explanation: "Put the checkpoint where the action can't be undone. Claude runs the checks, prepares the evidence and does reversible work; the irreversible, accountable step waits for the named person. An audit afterwards, a confidence threshold and a gate on every step each miss that.",
  },
  {
    id: "permit-hearing-q-research", concept: "research", objective: "1.3",
    prompt: "A county library system is automating interlibrary loan requests. Every request must pass a fixed eligibility check against five published lending rules. About one request in six involves a rare or out-of-print item and needs between three and twelve read-only catalogue and archive searches, chosen as results come back. A loan may be confirmed only after a librarian approves. A prototype agent holding a confirm_loan tool, told to wait for approval, confirmed two loans early in 500 replays. Which architecture fits?",
    options: [
      ["a", "Run eligibility and the approval gate as fixed workflow steps, and call a read-only search agent for rare-item requests.", "The mandatory steps become deterministic, and the variable searching goes to an agent that can't confirm."],
      ["b", "Keep the single agent with its search and confirm_loan tools, and add prompt examples that show it waiting for approval.", "Examples lower the rate of early confirmations, but confirm_loan stays callable before a librarian approves."],
      ["c", "Run one fixed sequence of catalogue and archive searches for every request, whatever item the patron has asked to borrow.", "A fixed sequence can't adapt to rare items that need a different number and order of searches."],
      ["d", "Let the agent confirm loans itself once two search subagents independently agree that the request meets every lending rule.", "Two subagents agreeing isn't a librarian's approval, which the policy requires before a loan is confirmed."],
    ],
    correct: "a",
    explanation: "Put steps with a known order and mandatory controls into a deterministic workflow, and use an agent only where the path genuinely varies, without the power to act. Approval gates belong in code, not in the agent's instructions.",
  },
  {
    id: "permit-hearing-q-cost", concept: "cost", objective: "1.6",
    prompt: "An insurer must extract fields from scanned claim forms within $0.009 per completed form and 30 seconds. Route A sends each form to a small model at $0.004; when its output fails schema validation, as 25% of forms do, the form is resent to a larger model at $0.012, finishing within 20 seconds. Route B sends every form to the larger model once, at $0.012. Both met the accuracy target on a 2,000-form replay. Which recommendation should the architect give finance?",
    options: [
      ["a", "Route B, because Route A's resend could push forms past the time limit and makes its monthly cost hard to predict.", "Even with the resend Route A finishes inside 30 seconds, and B's $0.012 breaks the $0.009 budget."],
      ["b", "Route A, at an expected $0.007 per completed form, inside both the $0.009 budget and the 30-second limit.", "A's expected cost is $0.004 plus a quarter of $0.012, and it meets both of the stated ceilings."],
      ["c", "Route A, reported at its $0.004 first-attempt price, which is a third of Route B's and far inside the budget.", "A quarter of forms pay for both attempts, so $0.004 understates what finance will be invoiced."],
      ["d", "Neither route, since Route A costs $0.016 with its resend and Route B costs $0.012, both over the budget.", "The resend happens on a quarter of forms, not all of them, so $0.016 overstates Route A."],
    ],
    correct: "b",
    explanation: "Compare at the unit the business cares about, the completed form, with retries weighted by how often they happen, then check each option against the stated cost and time ceilings. The first-attempt price understates a route with retries; the worst case overstates it.",
  },
  {
    id: "permit-hearing-q-adr", concept: "sponsor", objective: "6.2",
    prompt: "A draft architecture decision record for a hospital's discharge-summary pilot states: “Claude's medication check removes transcription errors from discharge summaries.” In a 600-summary replay the check flagged 94% of seeded medication errors; pharmacists caught the rest at their usual next-day review. The chief pharmacist asked that the record show any risk the pilot leaves with clinical staff. Which revision should the architect make before the hospital board approves the record?",
    options: [
      ["a", "Keep the claim as written, and note that the check runs on the most capable model tier, so misses will be rare.", "A model tier isn't evidence, and the claim still overstates what the replay showed."],
      ["b", "Add a prompt instruction telling the check to flag every medication error, and state that this change closes the remaining gap.", "An instruction can't guarantee behaviour, and claiming it closes the gap overstates certainty about the model."],
      ["c", "Report the measured 94% from the replay, and note that the hospital will review any missed errors should issues arise later.", "The figure is honest, but nobody owns the 6%, and “should issues arise” sets no trigger."],
      ["d", "Report the measured 94%, name the 6% that only next-day review catches, and make a named pharmacist responsible for them.", "It replaces a certainty with the measured result and makes the residual risk and its owner explicit."],
    ],
    correct: "d",
    explanation: "A sound decision record states model behaviour as measured evidence with its limits, names the risk that remains, and gives it an owner. It never claims certainty the evidence doesn't support.",
  },
  {
    id: "permit-hearing-q-published", concept: "unpublished", objective: "5.1",
    prompt: "A tenancy board's assistant answers landlords and tenants about their dispute files. Each file holds a published hearing date and stage, plus an adjudicator's draft notes that haven't been released. Board policy says the parties may see only what the board has published, and the board also wants fewer phone calls about hearing dates. The first build passes Claude the full file with a system prompt telling it never to mention draft notes. What should change before launch?",
    options: [
      ["a", "Nothing, because Claude follows system prompt instructions closely, so the draft notes stay private while answers keep the full context.", "An instruction lowers the chance of a leak but can't guarantee it; the notes are still in what Claude reads."],
      ["b", "Pass the assistant only the published hearing date and stage from each file, so the draft notes never enter its context.", "Notes can't leak from a context they were never in, and the parties still get their hearing dates."],
      ["c", "Have a second model call read each drafted reply and decide whether anything from the draft notes is safe enough to show.", "Screening replies can catch a leak, but the notes stay in context, and the board, not a model, decides what's released."],
      ["d", "Stop answering questions about files, and send every landlord and tenant to the phone line until a disclosure review is finished.", "It keeps the notes private but fails the board's other goal, and the phone line keeps every call."],
    ],
    correct: "b",
    explanation: "Close the path where it starts: if the assistant doesn't need information to answer, don't give it to the assistant. Instructions and output screening lower the risk, but neither takes the notes out of what Claude reads.",
  },
  {
    id: "permit-hearing-q-stop", concept: "slice-drops", objective: "4.2",
    prompt: "A tax agency pilots Claude drafting replies to taxpayer letters at two of its eight regional centres for four weeks. Letters about penalty appeals failed their holdout in an earlier trial, and a wrong reply to one can lead to a formal complaint. The appeals director sets a 92% bar on that group. Week 1 came in at 94% and week 2 at 87%, while every other letter type stayed at 96%. Which rule should the rollout plan state?",
    options: [
      ["a", "If penalty-appeal accuracy falls below 92% in any week, send those letters to staff and keep scoring Claude's drafts unseen.", "It acts on the known weak group at the director's bar, keeps the 96% work running, and shows when the group is ready."],
      ["b", "Expand to all eight centres on schedule after four weeks, since overall accuracy of 96% sits well above the director's 92% bar.", "The overall score hides the group that failed its holdout, which is now below the director's bar."],
      ["c", "Stop if overall accuracy falls below 92% in any week, and hand every letter type at both pilot centres back to staff.", "The trigger watches the wrong number, so the failing group keeps running while overall stays at 96%."],
      ["d", "If penalty-appeal accuracy falls below 92% in any week, stop the pilot at both centres until a fresh holdout has passed.", "Every other letter type is at 96%; stopping everything discards working automation to fix one group staff can take back."],
    ],
    correct: "a",
    explanation: "Take the release gate from the outcome it protects: a trigger on the group that failed, at the owner's bar, with an action scoped to that group. Scoring Claude's drafts unseen shows when the group is ready again.",
  },
  {
    id: "permit-hearing-q-good-week", concept: "slice-holds", objective: "4.2",
    prompt: "An airline's agreed plan pilots Claude answering refund requests at two of its seven call centres for three weeks, with group-booking refunds sent back to agents in any week their accuracy falls below 90%. Group bookings failed their holdout in an earlier, broader trial. Week 1 shows 92% on that group and 96% overall. Five centre managers ask to join the pilot now, citing backlogs. What should the architect recommend?",
    options: [
      ["a", "Expand to all seven centres now, since 92% clears the agreed 90% bar and the stop rule would then apply everywhere.", "One week inside the bar doesn't cancel a failed holdout, and expanding now skips two of the three weeks the plan set."],
      ["b", "Send group-booking refunds back to agents until they show several weeks above 96%, since that group already failed a holdout.", "The week met the agreed bar; inventing a stricter one takes working automation away for nothing."],
      ["c", "Continue at the two centres under the agreed plan, and report group-booking accuracy to leadership at the end of every week.", "The agreed plan holds: continue within scope while the stop rule keeps watching the weak group."],
      ["d", "Retire the group-booking stop rule and watch overall accuracy instead, now that the group has recovered above the agreed bar.", "Group bookings are the known weak group; the overall score would hide their next drop."],
    ],
    correct: "c",
    explanation: "A staged rollout is explained by its scope and its exit. Keep to the agreed scope while the weak group stays inside the bar, and keep the rule that watches it, because one good week doesn't cancel a failed test.",
  },
  {
    id: "permit-hearing-q-sponsor", concept: "sponsor", objective: "6.2",
    prompt: "A water utility's board will approve one of two plans for triaging leak reports. In Plan A, Claude drafts a triage note and a dispatcher confirms it; a four-week shadow run cut average dispatch time from 50 to 31 minutes. In Plan B, Claude dispatches crews directly; it is projected to save more, but a replay sent crews to the wrong address for 7% of reports, against the board's 1% limit. Which briefing best supports the board's decision?",
    options: [
      ["a", "Show both plans against the 1% limit, mark Plan A's result as measured and Plan B's saving as projected, and recommend A.", "The board sees the binding limit, how strong each figure is, and a recommendation it can act on."],
      ["b", "Lead with Plan B's projected saving, and move the wrong-address replay result into a technical annex the board can request.", "The replay result is why Plan B breaks the board's limit; moving it out of sight misleads the decision."],
      ["c", "Describe each plan's architecture and tools in full, and leave the recommendation for the board members to settle themselves.", "Architecture detail doesn't compare the plans' consequences, and the board asked for a decision it can approve."],
      ["d", "Present the two plans as equally sound, since a replay is only a sample and live dispatch could well perform better.", "7% against a 1% limit is strong evidence; calling the plans equal hides a known failure."],
    ],
    correct: "a",
    explanation: "A decision briefing compares the options against the limit the decision-makers set, separates measured results from projections, shows the known failure rather than hiding it, and ends with a recommendation they can approve.",
  },
  {
    id: "permit-hearing-q-surface", concept: "surface", objective: "1.2",
    prompt: "A county health department wants Claude to summarize restaurant inspection reports that include owners' names and home addresses. County policy says such personal data may be processed only inside the county's existing Google Cloud organization, under its own billing and audit logs. The department's two engineers already run services there and can operate an agent loop. A product owner prefers the Claude API directly because some features arrive there first. Which deployment choice fits?",
    options: [
      ["a", "Use the Claude API with zero data retention enabled, since no owner details are kept once each summary is returned.", "Zero retention limits how long data is kept, not where it is processed, so the reports still leave the county's organization."],
      ["b", "Use an Anthropic-hosted agent runtime so the engineers maintain nothing, and delete each session once its summary is filed.", "Hosted sessions are stored on Anthropic's side until deleted, outside the county's organization, so the policy is broken first."],
      ["c", "Use Claude through Vertex AI in the county's Google Cloud organization, run the loop in-house, and accept the feature lag.", "It keeps processing inside the organization the policy names, and the engineers can own the loop and session state."],
      ["d", "Use the Claude API for its newer features, and ask the policy office for an exception covering the inspection summaries alone.", "The residency policy is the binding constraint; asking for an exception to get features reverses the priority."],
    ],
    correct: "c",
    explanation: "Start from the binding constraint, here where personal data may be processed, then pick the surface and runtime that meet it, and accept the trade-offs that follow: features that arrive later, and a loop and session state the team owns.",
  },
  {
    id: "permit-hearing-q-promise", concept: "promise", objective: "6.3",
    prompt: "A city's draft service agreement for a benefits-enquiry pilot states: “Every eligibility decision is issued within four business hours, and status answers always reflect the live claim record.” In the proposed design, Claude prepares each file in about three minutes, but a benefits officer must approve every decision, and officers approve about 50 a day against 80 arrivals on peak days. Claude reads a copy of the claim records refreshed each night. Which changes resolve commitments the design cannot meet?",
    options: [
      ["a", "Keep both commitments, and add an instruction telling Claude to issue decisions itself whenever the approval queue runs long.", "Claude issuing decisions breaks the approval requirement; the instruction trades one broken commitment for another."],
      ["b", "Restate the first commitment as four hours to a prepared file, with final decisions made as officers approve them.", "It promises the step the design controls and states the dependency on officer approval plainly."],
      ["c", "Keep both commitments as written, and report each week how often the pilot misses either one on its peak days.", "Reporting misses doesn't make the commitment achievable; at 50 approvals against 80 arrivals it fails by design."],
      ["d", "Label status answers with the time of the nightly copy, or connect Claude to the live claim record before promising it.", "It either clarifies what the answer reflects or changes the architecture so the commitment becomes true."],
      ["e", "Remove every time commitment from the agreement until the pilot has run for a full year without missing a target.", "Dropping every commitment discards targets the design can meet and leaves applicants with no expectation at all."],
    ],
    correct: ["b", "d"],
    explanation: "Read each commitment against what the architecture controls. Where it depends on people or data the design doesn't control, clarify the requirement to what the system can deliver, or change the architecture so the commitment becomes true.",
  },
];

const unlockOrder: readonly (readonly Concept[])[] = [["missing-attachment", "ready-to-issue", "unpublished"], ["cost", "research", "surface"], ["slice-holds", "slice-drops", "sponsor", "promise"]];

/** Draws each kind's variants without replacement through a day: the picks for one kind never repeat on the same day. */
function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Matter>[] {
  const offset = shuffle([0, 1, 2, 3, 4, 5], random)[0];
  const seen = new Map<Concept, number>();
  serial = number * 100;
  // A day with both weeks' results hears the good week (week 1) before the falling one (week 2).
  const ordered = [...picks];
  const holds = ordered.findIndex(({ concept }) => concept === "slice-holds"), drops = ordered.findIndex(({ concept }) => concept === "slice-drops");
  if (holds > drops && drops >= 0) [ordered[holds], ordered[drops]] = [ordered[drops], ordered[holds]];
  return ordered.map(({ concept, returning }, index) => {
    const count = seen.get(concept) ?? 0;
    seen.set(concept, count + 1);
    // Across days the starting variant moves on, so a learner meets every form of a kind within a few days.
    const made = matterFor(concept, (number - 1) * 2 + offset + count);
    const item = count === 0 && unlockOrder.findIndex((group) => group.includes(concept)) + 1 === number ? { ...made, fresh: true } : made;
    return { id: `ph${number}-t${index + 1}`, concept, returning, customer: item.witness, line: item.says, kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, Matter> = {
  concepts: ["missing-attachment", "ready-to-issue", "unpublished", "cost", "research", "surface", "slice-holds", "slice-drops", "sponsor", "promise"],
  unlockOrder,
  easy: "ready-to-issue",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (item: Matter): DayCustomer<Matter> => ({ name: councillors[item.office], line: item.question, item });
/** The forms the brief's lines describe: applicant records, a promise the design can't yet keep, the attachment wait. */
const asWritten: Partial<Record<Concept, string>> = {
  "missing-attachment": "tray", "ready-to-issue": "complete", research: "unusual", unpublished: "note", cost: "b", surface: "custody", sponsor: "question",
};

/** A normal hearing on the brief: one question of each kind. */
function normal(): DayCustomer<Matter>[] {
  serial = 0;
  return [
    matterFor("missing-attachment", 0, { office: "Downtown", form: "tray" }),
    matterFor("ready-to-issue", 0, { office: "Soulard", form: "complete" }),
    matterFor("research", 0, { office: "Downtown", form: "unusual" }),
    matterFor("unpublished", 0, { office: "Soulard", form: "note" }),
    matterFor("cost", 0, { office: "Downtown", form: "b" }),
    matterFor("surface", 0, { office: "Soulard", form: "custody" }),
    matterFor("slice-holds", 0, { office: "Downtown", week: 1 }),
    matterFor("slice-drops", 0, { office: "Soulard", week: 2 }),
    matterFor("sponsor", 0, { form: "question" }),
    matterFor("promise", 0, { office: "Downtown", form: "capacity" }),
  ].map(customer);
}

/** The council session: thirty questions from the six offices' council members as the pilot's three weeks come in. */
export const sessionWeeks: readonly (readonly Concept[])[] = [
  ["missing-attachment", "ready-to-issue", "unpublished", "missing-attachment", "research", "cost", "surface", "promise", "sponsor", "slice-holds"],
  ["missing-attachment", "unpublished", "ready-to-issue", "research", "missing-attachment", "promise", "ready-to-issue", "missing-attachment", "sponsor", "slice-drops"],
  ["ready-to-issue", "missing-attachment", "unpublished", "research", "cost", "surface", "missing-attachment", "unpublished", "sponsor", "slice-drops"],
];
function big(): DayCustomer<Matter>[] {
  serial = 300;
  let promises = 0;
  return sessionWeeks.flatMap((kinds, week) => kinds.map((kind, index) => {
    const pick = week * 10 + index;
    const office = kind === "sponsor" ? "Downtown" : offices[(pick * 5 + 1) % offices.length];
    const form = kind === "promise" ? (promises++ % 2 ? "fresh" : "capacity") : asWritten[kind];
    return customer(matterFor(kind, pick, { office, week: (week + 1) as 1 | 2 | 3, ...(form && { form }) }));
  }));
}

const cardLines = (matter: Matter): readonly (readonly [string, string])[] => [
  ["About", `${matter.application} · ${matter.permit}`],
  ["Office", matter.office],
  ...(matter.attachment && matter.form === "tray" ? [["Missing", matter.attachment] as const] : []),
  ...(matter.accuracy !== undefined ? [["Disputed applications", `${matter.accuracy}% (stop line: ${disputedBar}%)`] as const] : []),
];

/** What the owners have agreed, as the council session's papers carry it. */
export const ownersPaper: ContextPaper = { title: "What the owners require · Darius Wells", tag: "owners", trusted: true,
  text: "A named, licensed reviewer issues every permit. Applicants see only what the office has released; review notes stay inside. Applicant records stay inside the city's AWS boundary. Agreed stop line: if disputed applications fall below 90% in any week, they go back to staff while everything else carries on. The pilot stays at Downtown and Soulard for three weeks; the council then decides on the other four." };

export const permitHearing: MissionPack<Concept, Matter, Route, Concept> = {
  id: "permit-hearing",
  missionId: "public-permit-discovery",
  replaces: ["public-permit-discovery"],
  track: "architect-professional",
  place: "old-courthouse",
  building: "Old Courthouse",
  room: "Permit service planning room",
  title: "Design a permit support pilot",
  objectives: ["1.1", "1.2", "1.3", "1.6", "4.2", "5.1", "5.3", "6.2", "6.3"],
  people: {
    brief: mae, summary: mae,
    why: (concept) => concept === "missing-attachment" || concept === "cost" ? mae : darius,
    setup: mae, bigDay: ruth,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (matter) => ({ heading: `${matter.witness}, ${matter.role}`, lines: cardLines(matter), quote: matter.says }),
  context: (ticket) => [{ title: "What the owners require", text: ownersPaper.text, tag: "owners", trusted: true }, { title: ticket.items[0].application, text: ticket.items[0].question }],
  copy: {
    person: "Council member",
    routesLabel: "Your answer",
    itemsLabel: "At the hearing",
    howto: "Read what's about to happen and the evidence, then say what the pilot does.",
    done: "That's everyone heard for today. The hearing sits again tomorrow.",
    back: "Back to the hearing",
    first: "Our pilot runs at Downtown and Soulard, and the council hears it before voting on its record. People bring one application or figure at a time; you say what the pilot does. Ruth Avery, the council member sponsoring it, still wants a chatbot.",
    clean: (mission) => `Mission ${mission}. Yesterday every answer stood. Let's keep the record that clean.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday's misses cost ${minutes} minutes of staff time to put right. Some of those are back.`,
    unlock: {
      cost: "New today: Lena from finance brings her cost sheet for the attachment check, reviewers ask how searches get run, and the city's security office asks where Claude runs.",
      "slice-holds": "New today: the office managers bring the pilot's weekly results, Ruth wants to know why her chatbot lost, and her notice to the public has promises in it.",
    },
    closingClean: "Every answer stood. The council can see what the pilot does and why.",
    closingSome: (minutes) => `Today's misses cost ${minutes} minutes of staff time to put right. Tomorrow will tell us if it stuck.`,
    stakeLabel: "Owner requirements broken",
  },
  rules: {
    intro: "You've argued one thing at a time. Now write it down: revise Ruth's draft of ADR-014, the record the council votes on, one line at a time, then read it to a normal hearing.",
    kinds: [
      { id: "missing-attachment", label: "Where an application loses its days", detail: "the hold tray: 2 days; drafting a reply: 10 minutes", sample: matterFor("missing-attachment", 0, { form: "tray" }) },
      { id: "ready-to-issue", label: "A complete application ready for a decision", detail: "every attachment on file; issuing can't be undone", sample: matterFor("ready-to-issue", 0) },
      { id: "research", label: "An application that needs research", detail: "past decisions and a street's own rules, different every time", sample: matterFor("research", 0) },
      { id: "unpublished", label: "A status question with an internal note", detail: "a review note the office hasn't released", sample: matterFor("unpublished", 0, { form: "note" }) },
      { id: "cost", label: "The price of the attachment check", detail: "route A 1¢ a try, half retried at 3¢; route B 2.2¢", sample: matterFor("cost", 0, { form: "b" }) },
      { id: "surface", label: "Where Claude runs", detail: "applicant records stay inside the city's AWS boundary", sample: matterFor("surface", 0, { form: "custody" }) },
      { id: "slice-holds", label: "A week above the stop line", detail: "disputed applications at or above 90%", sample: matterFor("slice-holds", 0, { week: 1 }) },
      { id: "slice-drops", label: "A week below the stop line", detail: "disputed applications below 90%", sample: matterFor("slice-drops", 0, { week: 2 }) },
      { id: "sponsor", label: "The sponsor asks why it isn't a chatbot", detail: "“I asked for a chatbot. Why is this not a chatbot?”", sample: matterFor("sponsor", 0) },
      { id: "promise", label: "A promise in the notice to the public", detail: "a decision within a day; status up to the minute", sample: matterFor("promise", 0, { form: "capacity" }) },
    ],
    kindOf: (matter) => matter.kind,
  },
  day: {
    name: "Council session",
    kind: "Launch",
    brief: "The council replays the pilot's three weeks: thirty questions from the six offices' members. Your brief answers each one; you watch the votes and the map.",
    limits: { staffMinutes: 60, spendCents: 120 },
    routeMinutes: { staff: 5 },
    personCents: 2,
    routeCents: { staff: 3, measured: 1 },
    handoffRoutes: ["staff"],
    stakeGoal: "No permit issued without a licensed reviewer, and no failing group left live past the stop line",
    exposedGoal: "No unpublished note or applicant record goes where it mustn't",
    normal,
    big,
    held: "The council voted it through, six to none: Claude asks for missing attachments on arrival, a reviewer signs every permit, applicants see only what's released, it costs 2.2¢ an application, and disputed applications go back to staff below 90%.",
    missed: "The council didn't carry it. Each answer that didn't stand names the line of the brief that gave it.",
    replacedName: "The sponsor's draft",
  },
  scene: { stake: "overruled", shape: "hearing" },
  guide: {
    hand: {
      name: "The hearing",
      goal: "Say what the pilot does with each thing the council hears about, so the record backs every answer.",
      talk: [
        { line: "Our pilot runs at two offices, Downtown and Soulard, and the council is hearing it before it votes. Ruth Avery, the council member who sponsors it, wants a status chatbot. Meanwhile incomplete applications wait two days in the hold tray.", reply: "What happens at the hearing?" },
        { line: "People come up one at a time: me, the reviewers, an applicant, Lena from finance, the office managers, Ruth. Each brings one thing, and some will tell you what they'd do. You say what the pilot does with it.", reply: "How do I know an answer stood?" },
        { line: "If the record backs it, it stands and the bench lights IT STANDS; if not, IT DOESN'T STAND, and you hear why.", reply: "Open the hearing" },
      ],
      steps: [
        "Read who's speaking and what's about to happen. They may suggest an answer; it isn't always right.",
        "Look at the evidence in the box; More details has the rest.",
        "Answer the question. Hints are free.",
        "Read what happened, and watch where it lands in the room, then Continue.",
      ],
    },
    setup: {
      name: "The brief",
      goal: "Revise the sponsor's draft of ADR-014 one line at a time, then read it to a normal hearing and see every answer stand.",
      talk: [
        { line: "You've argued each line out loud. Now write it down: at the council session nobody asks you one at a time. They read ADR-014, the pilot's decision record, and each question is answered by one of its lines.", reply: "So the brief carries my answers?" },
        { line: "Yes. Ruth wrote a first draft: nine lines, and most of them won't survive the record. Fix the ones the record won't back, then we read it to a normal hearing.", reply: "Show me the draft" },
      ],
      steps: [
        "Each page is one line of the brief, with what the sponsor's draft says.",
        "Pick what the line should say. The board behind the bench updates.",
        "Read it to a normal hearing. A line that didn't stand says which one: change it and read again.",
      ],
    },
    bigDay: {
      name: "Council session",
      goal: "Run the council session on your brief and meet every goal listed below.",
      talk: [
        { line: "The council replays the pilot's three weeks. Members from all six offices ask what it would do with their applications, though it runs only at Downtown and Soulard. My draft sits the same session beside yours.", reply: "What does the council need to see?" },
        { line: "Every answer standing. No permit out without a licensed reviewer, no note or record where it mustn't go, no failing group left live past the stop line, and staff time and the budget kept.", reply: "Open the council session" },
      ],
      steps: [
        "Read the goals, then guess which limit your brief will come closest to.",
        "Watch the bench's votes, the rollout map and the readings: staff time, spend, rules broken.",
        "If a goal is missed, open what went wrong. Each names the line of the brief that gave it: change it and run again.",
      ],
    },
  },
};
