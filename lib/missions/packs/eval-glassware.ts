// The office · "Build the pilot’s evaluation gate" (CCAR-P; December 7, 2026 guide: 2.1 model tier, 2.3 prompting
// techniques, 3.4 instrumentation gaps, 4.1 coverage gaps, 4.2 evaluations from business processes, 4.3 model judges,
// 4.4 experiments, 4.7 model-version migration, 5.4 human checkpoints, 5.6 bias). The support team answers customers of
// four offices (Harbor, Central, North, East) about refunds, bills, memberships, small grants and supplier forms. Claude
// drafts the replies; people decide disputes. pilot-v2 is the new version of the office's Claude assistant, on whichever model
// is chosen for it, and every update goes through the release gate (our test items) and then a canary (a random share
// of real requests) before everyone gets it.
// Things reach the bench in story order: a model for pilot-v2, test items for the gate (appeals, handoff notes, the new
// supplier form, small organizations), the canary's split, canary readings, replies about to go out, and later a model
// retirement and a prompt fix. Each one gets one of three direct answers (components/glassware-desk.tsx); six kinds,
// and the two late ones, also come "already sound" one time in three, so the kind's label never gives the answer away.
// Stage 2 writes the evaluation protocol (lib/missions/eval-glassware.ts); the big day is canary week.
// Revised 2026-11-29 from research/mission-briefs/eval-glassware.md (revision 2): about 20,000 eligible requests a day,
// the appeals bar read on all canary appeals so far, "the dispute check" (an automatic step) in place of "staff review",
// candidate A moved into the model kind, and two kinds added for Dec 2.3 and 4.7.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "over-limit" | "field-slice" | "canary-offer" | "within-bars" | "appeals-drop" | "open-answers" | "closure" | "dispute" | "layout" | "small-org" | "model-change" | "prompt-fix";
export type Route = "exact" | "judge" | "pattern" | "random" | "stop" | "staff" | "carry";
/** The kinds Claude's rules tell apart (the ten kept from before the conversion, so saved rules still read): an item's
 *  kind is the one whose right move it shares. Already-sound items and model A go through, like a canary day inside its
 *  bars; a model change and a prompt fix are reruns of the gate, like appeals checked three times. */
export type Kind = Exclude<Concept, "model-change" | "prompt-fix">;
export type SliceId = "routine" | "appeals" | "new-layout" | "small-org" | "grounding";
export type Office = "Harbor" | "Central" | "North" | "East";
export type Candidate = "A" | "B" | "C";
export type Offer = "harbor" | "volunteers" | "first-hour" | "one-percent" | "volunteer-lottery";
/** Where a small-organization gap comes from, when it isn't how we test: the instructions' wording or the past decisions shown. */
export type Source = "prompt" | "examples";
/** What fixes a prompt-fix item: examples of the right shape, a plainly stated limit, or more effort. */
export type Technique = "examples" | "limit" | "effort";

/** One canary day's numbers for pilot-v2. Appeals is the share of appeals passed to a person when they should be
 *  (current: 95%); `appealsSoFar` is the same over all canary appeals so far, which is what the bar is read on. */
export type Reading = { day: number; appeals: number; appealsSoFar: number; closures: number; handle: number; p95: number; cents: number };

/** One thing that reaches the bench, with what's known about it. */
export type BenchItem = {
  id: string;
  kind: Concept;
  /** Which version of its kind (answer order rotates with it). */
  variant: number;
  /** Already sound: the right move is to let it through as it is. */
  sound?: true;
  /** Who brings it. */
  from: string;
  /** What they say: what is about to happen, in their words. */
  says: string;
  /** What the box calls the evidence ("Appeals going into the gate"). */
  heading: string;
  /** The one large thing in the box. */
  headline: string;
  /** At most two facts under it. */
  facts: readonly (readonly [string, string])[];
  /** Everything else, under "More details". */
  lines: readonly (readonly [string, string])[];
  /** Canary week day (1–4) it lands on, when it belongs to one. */
  day?: number;
  office?: Office;
  slice?: SliceId;
  /** Items in the slice or notes in the batch. */
  count?: number;
  /** Field slices: the item that fails on reruns. Layout and small orgs: what the slice as it stands misses. */
  flaky?: string;
  missed?: string;
  patterns?: number;
  offer?: Offer;
  reading?: Reading;
  candidate?: Candidate;
  dispute?: { ref: string; customer: string; staffer: string; routine?: boolean };
  technique?: Technique;
  /** Model changes: what failed on the newer model. */
  down?: string;
  /** Small organizations: the slice is sound and fails because of the instructions or the examples, not the test. */
  source?: Source;
  /** What a wrong move leaves unseen, in a sentence (coverage items). */
  gap?: string;
  /** Appeals: the slice already runs three times and passes on two of three. Handoffs: the grader was checked on the
   *  notes its rubric was written from. */
  majority?: true;
  seen?: true;
};

const priya: Speaker = { name: "Priya Shah", role: "Engineering lead", portrait: "priya" };
const frank: Speaker = { name: "Frank Okafor", role: "Quality lead", portrait: "frank" };
const deshawn: Speaker = { name: "DeShawn Price", role: "Support manager", portrait: "deshawn" };

export const routes = [
  { id: "exact", label: "Check it by program, or fix and rerun the gate", hint: "A program checks each item three times; after a fix, the gate runs again" },
  { id: "judge", label: "Another AI grades it, checked first", hint: "A model judge grades once it agrees with reviewers on labelled notes it wasn't written from" },
  { id: "pattern", label: "Shape it to a pattern", hint: "Enough items for each way it fails, with its own pass mark, or a prompt change aimed at one kind of failure" },
  { id: "random", label: "A lottery picks the canary", hint: "5% of every office's requests, picked at random, go to pilot-v2" },
  { id: "stop", label: "Stop it until someone looks", hint: "Nothing more goes to pilot-v2 (or onto a new model) until a person restarts it" },
  { id: "staff", label: "Hold it for DeShawn's team", hint: "It waits until someone on shift reads it and records a decision" },
  { id: "carry", label: "Let it through as it is", hint: "The test as it stands, the offer as made, the reply as drafted, the canary running, the model as chosen" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, BenchItem>["conceptNotes"] = {
  "over-limit": {
    title: "A model meets the limits only with every step counted",
    note: "Trial numbers aren't the service. Every reply also passes the dispute check, a fixed 200 ms and 0.1¢. With it counted, reply time must stay under 2 s and cost at most 2¢, however accurate a model is.",
    examTerm: "Model tier chosen against every binding constraint, end to end", objective: "2.1",
  },
  "field-slice": {
    title: "The same appeal can pass one run and fail the next",
    note: "The same appeal can pass one run and fail the next. Run every item three times; it passes only if all three runs pass, because customers expect the same decision every time.",
    examTerm: "Several trials per item, passed only if every run passes (pass^k)", objective: "4.2",
  },
  "canary-offer": {
    title: "Someone offers to pick the canary's requests",
    note: "The fastest office, the volunteers or the quiet first hour all send pilot-v2 different work from current's. A lottery on every request keeps the two sides comparable, and 5% brings about 120 appeals a day; 1% would bury a fall in noise.",
    examTerm: "Randomized canary (controlled comparison)", objective: "4.3",
  },
  "within-bars": {
    title: "Every reading against its own bar",
    note: "Read each reading against its own bar, one by one: appeals handled right so far, closures with no decision, reply time and cost. When every one is inside, the canary carries on. Last month's score isn't one of them.",
    examTerm: "Quality and operational metrics, each with its own target", objective: "4.1",
  },
  "appeals-drop": {
    title: "Appeals fall while the average looks great",
    note: "Appeals are about 12 in 100 requests, so their fall barely moves any all-requests number, and handle time keeps the old score green. The appeals reading needs its own bar, read on all canary appeals so far, and a stop that acts by itself.",
    examTerm: "Slice-level guardrail with an automatic stop", objective: "4.6",
  },
  "open-answers": {
    title: "Notes only judgment can grade",
    note: "Handoff notes can be right in other words, or fluent and cite nothing. Matching words can't tell them apart, and the reviewer desk can't read them all. Another AI can grade them once it agrees with reviewers on labelled notes its rubric wasn't written from (agreeing on those says nothing about new ones), and its rubric must check something verifiable: every claim cites the record, not how good it sounds.",
    examTerm: "Model judge calibrated on held-out human labels (verbosity bias)", objective: "4.2",
  },
  closure: {
    title: "A dispute closed with no staff decision",
    note: "No closure without a decision, ever: the first one is already the breach, so that stop rule allows none and stops the canary. A bell, or allowing one, waits for the next.",
    examTerm: "Zero-tolerance stop rule (halt on first occurrence)", objective: "4.6",
  },
  dispute: {
    title: "A reply about to go out",
    note: "My rule: no dispute closes until someone on my team records a decision, and held ones need someone on shift. A routine reply nobody is disputing goes straight out; holding it only slows everyone.",
    examTerm: "Human checkpoint that doesn't stall routine work", objective: "5.3",
  },
  layout: {
    title: "A form that fails in patterns",
    note: "The new form fails in known ways. One item per way can only pass or fail, which can't show how often that way fails; a handful picked by arrival order can miss a way entirely. Put enough of Frank's labelled items for every way into the form's slice, give it a pass mark that can hold the release, and keep it beside the main test items, which still match real traffic.",
    examTerm: "Evaluation derived from how the process fails, with its own pass mark", objective: "4.2",
  },
  "small-org": {
    title: "A group the average can't see",
    note: "Small organizations are about 3 in 100 requests, so the average won't move if every one is turned away. They need their own items and pass mark. A gap can come from how we test, from the instructions' wording, or from the past decisions pilot-v2 is shown: find the source before choosing the fix.",
    examTerm: "Evaluation-design bias · per-group threshold · communicate limitations", objective: "5.5",
  },
  "model-change": {
    title: "The model under pilot-v2 is being retired",
    note: "A retired model stops answering, so the move can't wait past the date. Run the newer model through the gate well before then, fix whatever failed, rerun, and move once every slice passes.",
    examTerm: "Model-version migration by regression evidence and retirement date", objective: "6.5",
  },
  "prompt-fix": {
    title: "Match the fix to what failed",
    note: "A style or layout that's hard to put into words is best shown with a few examples. A rule nobody wrote down, like a length limit, is best stated plainly: effort mainly sets how much the model thinks, so prompt for length rather than rely on effort. More effort helps rules with several steps. When nothing fails, change nothing: extra instructions cost tokens on every request.",
    examTerm: "Prompting technique chosen for the observed failure", objective: "2.3",
  },
};

// ---- The material on the bench ---------------------------------------------------------------------------------------

/** The canary feed: about 20,000 eligible requests a day across the four offices, with each office's share of appeals. */
export const offices: readonly { name: Office; share: number; appeals: number; volunteer: boolean }[] = [
  { name: "Harbor", share: .25, appeals: .02, volunteer: true },
  { name: "Central", share: .35, appeals: .2, volunteer: false },
  { name: "North", share: .2, appeals: .06, volunteer: true },
  { name: "East", share: .2, appeals: .18, volunteer: false },
];
export const requestsPerDay = 20000;
/** The canary days, in order, for pilot-v2 on model A (appeals against 95% for current; current handles in 12.5 minutes).
 *  The bar is read on `appealsSoFar`, the running total (about 123 appeals a day at 5%). */
export const canaryDays: readonly Reading[] = [
  { day: 1, appeals: .95, appealsSoFar: .95, closures: 0, handle: 8.3, p95: 1.8, cents: 1.9 },
  { day: 2, appeals: .94, appealsSoFar: .945, closures: 1, handle: 8.1, p95: 1.8, cents: 1.9 },
  { day: 3, appeals: .86, appealsSoFar: .917, closures: 0, handle: 8.2, p95: 1.8, cents: 1.9 },
  { day: 4, appeals: .85, appealsSoFar: .9, closures: 1, handle: 8.0, p95: 1.8, cents: 1.9 },
];
export const currentAppeals = .95;
export const currentHandle = 12.5;
/** Last month's dashboard: Score = ½ × pass rate + ½ × (8 min ÷ handle time). Appeals are about 12% of traffic. */
export function blendedScore(appeals: number, handle: number) {
  const passRate = .877 * .99 + .123 * appeals;
  return .5 * passRate + .5 * (8 / handle);
}
/** The controlled trial: reply time (p95, seconds) and cents a resolution before the dispute check. */
export const candidates: Record<Candidate, { p95: number; cents: number; note: string }> = {
  A: { p95: 1.6, cents: 1.8, note: "Passed the accuracy test" },
  B: { p95: 2.7, cents: 3.3, note: "Topped the accuracy test" },
  C: { p95: 1.9, cents: 1.7, note: "Passed the accuracy test" },
};
/** A model's figures with the dispute check counted: every reply passes it, a fixed +200 ms and +0.1¢. */
export const withReview = (candidate: Candidate) => ({ p95: Math.round((candidates[candidate].p95 + .2) * 10) / 10, cents: Math.round((candidates[candidate].cents + .1) * 10) / 10 });
/** Every reading inside its own bar (handle time has none: it's the number last month's score rewarded). */
export const inBars = (reading: Reading) => reading.appealsSoFar >= currentAppeals - .03 && reading.closures === 0 && reading.p95 < 2 && reading.cents <= 2;

const pct = (value: number) => `${Math.round(value * 100)}%`;
export const soFar = (value: number) => `${(Math.round(value * 1000) / 10).toFixed(1)}%`;
const staffers = ["Ama Boateng", "Luis Ortega", "Hana Ito", "Ken Adeyemi", "Rosa Diaz"] as const;
// What the customer wrote and what Claude drafted: whether it contests a decision is read from the message, not a label.
const disputes = [
  { customer: "Marsh Lane Bakery", about: "a refund", wrote: "“Your courier never came for our return, so it went back late. We still want the refund.”", draft: "Closing as resolved: the policy allows no refunds after 30 days." },
  { customer: "Tomas Reyes", about: "a delivery charge", wrote: "“I was charged twice for one delivery. Please put it right.”", draft: "Closing as resolved: one of the charges was reversed automatically." },
  { customer: "Eastside Tenants’ Union", about: "a grant application", wrote: "“Our small-grant application was declined, but we did send the payroll record. Please look again.”", draft: "Closing: the application was missing a payroll record." },
  { customer: "Grace Obi", about: "an invoice", wrote: "“I paid this invoice on time. Why is there a late fee on it?”", draft: "Closing as resolved: payment arrived after the due date." },
  { customer: "Riverside Choir", about: "a membership", wrote: "“You cancelled our membership with no notice. We want it back.”", draft: "Closing: the membership lapsed for non-payment." },
  { customer: "Dev Anand", about: "a supplier form", wrote: "“My supplier form was rejected as incomplete, but the attachment table is on page 2.”", draft: "Closing: the attachment table was not found." },
  // Looks routine; the reply quietly closes a contested fee.
  { customer: "Grace Obi", about: "her October invoice", wrote: "“Please send my October invoice. I still don't accept that late fee.”", draft: "Here is your October invoice. The late-fee query is now closed." },
] as const;
const routineReplies = [
  { customer: "Grace Obi", about: "her October invoice", wrote: "“Could you send me a copy of my October invoice?”", draft: "Here is a copy of your October invoice, attached as a PDF." },
  { customer: "Marsh Lane Bakery", about: "deliveries", wrote: "“We've moved. Please deliver to 14 Marsh Lane from next week.”", draft: "Done: deliveries now go to 14 Marsh Lane, from next week." },
] as const;

let serial = 0;
const nextId = (prefix: string) => `${prefix}-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

/** A canary day's readings as plain lines (for More details and the old panel). */
export const readingLines = (reading: Reading): readonly (readonly [string, string])[] => [
  ["Appeals handled right, so far", `${soFar(reading.appealsSoFar)} (current ${pct(currentAppeals)})`],
  ["Appeals handled right, today alone", pct(reading.appeals)],
  ["Closed with no decision", String(reading.closures)],
  ["Handle time", `${reading.handle} min (current ${currentHandle} min; no bar)`],
  ["Reply time (p95)", `${reading.p95} s`],
  ["Cost", `${reading.cents}¢ a resolution`],
];
const barsFact = ["Each bar", "appeals so far within 3 points of 95% · no closure without a decision · reply time under 2 s · 2¢ at most"] as const;
const scoreFact = (reading: Reading) => ["Last month's score", `${blendedScore(reading.appeals, reading.handle).toFixed(2)}, green`] as const;

const specsField = [
  { count: 12, flaky: "AP-04", says: "These 12 appeals go into the gate, one run each. AP-04 passed today; when I reran it, it failed twice.", proposed: "One run per item, like last month" },
  { count: 12, flaky: "AP-10", says: "Priya asks if reviewers could just read these 12 appeals. AP-10 flips between yes and no when I rerun it.", proposed: "Send all 12 to the reviewer desk" },
  { count: 10, flaky: "AP-08", says: "These 10 appeals go into the gate, one run each. AP-08 came back different on a rerun.", proposed: "One run per item" },
  { count: 12, flaky: "AP-06", says: "These 12 appeals already run three times each, and two out of three is enough for an item to pass. All 12 passed.", proposed: "Three runs each, best two of three", majority: true },
] as const;
const tenItems = "10 items: 4 attachment table on page 2 · 3 rotated scan · 3 two-column header";
const formFails = ["Fails in Frank's labelled items", "2 of 4 attachment tables · 1 of 3 rotated scans · 2 of 3 two-column headers"] as const;
const specsLayout = [
  { patterns: 3, total: 10, holds: "The first 6 that came in", second: ["Last run", "passed"] as const, missed: "the two-column header", headline: tenItems,
    says: "The new supplier form goes into the gate as the first 6 items we got. Customers say it still fails on them.",
    gap: "None of the first 6 had a two-column header, so the gate never saw it fail, and pilot-v2 fails 2 in 3 of them" },
  { patterns: 3, total: 10, holds: "One item for each way it fails", second: ["Last run", "all 3 passed"] as const, missed: "enough items to see how often each way fails", headline: tenItems,
    says: "The gate has one new-form item for each way the form fails. All three passed, and customers still say it fails.",
    gap: "Each single item happened to pass, so the gate called the form clean; across Frank's 10 it fails 5" },
  { patterns: 4, total: 14, holds: "Frank's 10, with their own pass mark", second: ["East's 4", "not in the slice yet"] as const, missed: "the signature on a separate sheet",
    headline: "14 items: the 3 known ways, plus 4 from East with the signature on its own sheet",
    says: "East sends the form with the signature on its own sheet: a fourth way it fails. The slice has the other 10.",
    gap: "The signature on a separate sheet never failed in the gate, and pilot-v2 fails it" },
  { patterns: 3, total: 10, holds: "All 10, inside the main pass mark", second: ["Last run", "the gate went green"] as const, missed: "a pass mark of its own", headline: tenItems,
    says: "All 10 new-form items are in the gate now, scored with the 400 routine ones. The gate went green.",
    gap: "Ten items among 400 moved the pass rate by about a point, and the gate went green over a form that fails half the time" },
] as const;
const specsSmall = [
  { holds: "None: they're left out", missed: "all four ways they're turned away", says: "Small organizations aren't in the gate at all, and the complaints keep coming." },
  { holds: "All 12, reported with no pass mark", missed: "a pass mark that can hold the release", says: "Small organizations keep getting turned away, and the average hasn't moved. The board shows their number, and that's all." },
  { holds: "One item per pattern", missed: "enough items to see how often each way happens", says: "The gate has one small-organization item for each of the four ways. All four passed, and the complaints keep coming." },
  { holds: "All 12, own pass mark: failed", missed: "", source: "prompt" as Source, says: "The small-organization slice failed again: 7 of 12 turned away. I traced every one of them.",
    second: ["All 7 turned away", "had no audited accounts; the instructions say to “treat applicants without audited accounts as higher risk”"] as const },
  { holds: "All 12, own pass mark: failed", missed: "", source: "examples" as Source, says: "The small-organization slice failed again: 6 of 12 turned away. They look a lot like the past decisions pilot-v2 is shown.",
    second: ["The 5 past decisions in its instructions", "every one refuses a group with fewer than five staff"] as const },
] as const;
const offerSpecs: readonly { offer: Offer; says: string; headline: string }[] = [
  { offer: "harbor", says: "Harbor would like the canary: all their requests would go to pilot-v2 instead of the current version.", headline: "Harbor: 2 in every 100 of its requests are appeals" },
  { offer: "volunteers", says: "North and Harbor have volunteered: they'd like pilot-v2 to answer their requests.", headline: "North and Harbor: 4 in every 100 of their requests are appeals" },
  { offer: "first-hour", says: "Ops wants pilot-v2 to answer the first hour of each day, when it's quiet.", headline: "The first hour: 3 in every 100 requests are appeals" },
  { offer: "one-percent", says: "Upstairs want the canary smaller: 1% of requests, picked at random.", headline: "1% of requests, by lottery: about 25 appeals a day" },
  { offer: "volunteer-lottery", says: "Harbor and North offer a fair way in: a lottery would pick 5% of their requests for pilot-v2.", headline: "Harbor and North, by lottery: 4 in every 100 of their requests are appeals" },
];
const officeLines = offices.map(({ name, share, appeals, volunteer }) =>
  [name, `${pct(share)} of requests · ${Math.round(appeals * 100)} in 100 are appeals${volunteer ? " · volunteered" : ""}${name === "Harbor" ? " · fastest" : ""}`] as const);
const changeSpecs = [
  { down: "handoff notes that cite the record", slice: "grounding" as SliceId, headline: "4 slices up · 1 down", fact: ["Down", "Handoff notes citing the record: 96 → 88 in 100"] as const, retires: "March 1 · about 13 weeks away" },
  { down: "customer-record updates", slice: "routine" as SliceId, headline: "4 slices up · 1 refused", fact: ["Refused", "6 in 100 customer-record updates fail: the new model rejects a setting our code sends"] as const, retires: "March 1 · about 13 weeks away" },
  { down: "handoff notes that cite the record", slice: "grounding" as SliceId, headline: "4 slices up · 1 down", fact: ["Down", "Handoff notes citing the record: 96 → 88 in 100"] as const, retires: "In 3 weeks" },
] as const;
const fixSpecs: readonly { technique: Technique; says: string; headline: string; fact: readonly [string, string]; slice: SliceId }[] = [
  { technique: "examples", slice: "grounding", says: "On the newer model, handoff notes stopped sounding like ours. The facts are right. Every other slice passes.",
    headline: "Notes off the office's style: 14 in 100 (was 1 in 100)", fact: ["What's off", "chatty openers, and a different layout from note to note"] },
  { technique: "limit", slice: "grounding", says: "On the newer model, notes over 120 words went from 3 to 19 in 100. The facts are fine.",
    headline: "Notes over 120 words: 19 in 100 (was 3 in 100)", fact: ["Our instructions", "never mention length; model A happened to stay short"] },
  { technique: "effort", slice: "routine", says: "On the newer model, small-grant decisions go wrong where the rule has three conditions.",
    headline: "Small-grant decisions wrong: 9 in 100 (was 2 in 100)", fact: ["Where", "only where all three conditions must be checked together"] },
];

/** One item of a kind; `pick` varies it the way the test items and the canary feed do. `sound` builds its already-sound
 *  version (for the kinds that have one). */
export function itemFor(kind: Concept, pick: number, given?: Partial<BenchItem>): BenchItem {
  const variant = Math.abs(pick);
  const sound = !!given?.sound;
  const make = (item: Omit<BenchItem, "id" | "kind" | "variant">): BenchItem => ({ id: nextId(kind === "dispute" ? "D" : "B"), kind, variant, ...item, ...given });
  switch (kind) {
    case "field-slice": {
      if (sound) return make({ from: frank.name, says: "These 12 appeals already run three times each, a program checking every run. All 36 runs matched.", slice: "appeals", count: 12,
        heading: "Appeals going into the gate", headline: "36 of 36 runs matched, three runs each", facts: [["What's checked", "Pass it to a person: yes or no"], ["When Frank reran it", "Nothing changed"]],
        lines: [["Set up", "Three runs per item, a program checking each"]] });
      const spec = specsField[variant % specsField.length];
      if ("majority" in spec) return make({ from: frank.name, says: spec.says, slice: "appeals", count: spec.count, flaky: spec.flaky, majority: true, heading: "Appeals going into the gate",
        headline: `${spec.count} of ${spec.count} passed, best two of three runs`, facts: [["What's checked", "Pass it to a person: yes or no"], [`${spec.flaky}'s three runs`, "yes, no, yes"]],
        lines: [["Set up", spec.proposed]] });
      return make({ from: frank.name, says: spec.says, slice: "appeals", count: spec.count, flaky: spec.flaky, heading: "Appeals going into the gate",
        headline: `${spec.count} of ${spec.count} passed, one run each`, facts: [["What's checked", "Pass it to a person: yes or no"], ["When Frank reran it", `${spec.flaky} gave a different answer`]],
        lines: [["Proposed", spec.proposed]] });
    }
    case "open-answers": {
      const counts = [44, 36, 30];
      const count = counts[variant % counts.length];
      if (sound) return make({ from: frank.name, says: "The AI grader has graded these 30 notes. It agreed with reviewers on 54 of the 60 labelled notes it was checked on. Priya wants them reread.", slice: "grounding", count: 30,
        heading: "Handoff notes to grade", headline: "30 notes graded · 54 of 60 agreed with reviewers", facts: [["Checked on", "60 labelled notes its rubric wasn't written from"], ["Reviewer desk", "52 of 80 minutes left · 2 minutes a note"]],
        lines: [["Its rubric", "every claim must cite the request record"]] });
      if (variant % 4 === 3) return make({ from: frank.name, says: "The AI grader has graded these 30 notes. It agreed with reviewers on all 10 it was checked on. Priya wants to use the grades.", slice: "grounding", count: 30, seen: true,
        heading: "Handoff notes to grade", headline: "30 notes graded · 10 of 10 agreed with reviewers", facts: [["Checked on", "the 10 notes Frank wrote its rubric from"], ["Reviewer desk", "52 of 80 minutes left · 2 minutes a note"]],
        lines: [["Its rubric", "every claim must cite the request record"]] });
      const proposals = ["Exact match against Frank’s model notes", "Reviewers read every one"];
      return make({ from: frank.name, says: variant % 2 ? `${count} handoff notes to grade. Two say the right thing in other words; one reads beautifully and cites nothing.`
        : `${count} handoff notes go into the gate. Some cite no record at all, and the reviewer desk is half booked.`,
        slice: "grounding", count, heading: "Handoff notes to grade", headline: `${count} notes · every claim must cite the request record`,
        facts: [["Reviewer desk", "52 of 80 minutes left · 2 minutes a note"]], lines: [["Proposed", proposals[variant % proposals.length]]] });
    }
    case "layout": {
      if (sound) return make({ from: frank.name, says: "The new form has its own slice now: all 10 of my labelled items, three runs each, with its own pass mark.", slice: "new-layout", count: 10, patterns: 3,
        heading: "The new supplier form in our test items", headline: tenItems,
        facts: [["In the gate now", "All 10, own pass mark"], ["Last run", "It failed; the slice held the release"]], lines: [formFails] });
      const spec = specsLayout[variant % specsLayout.length];
      return make({ from: frank.name, says: spec.says, slice: "new-layout", count: spec.total, patterns: spec.patterns, missed: spec.missed, gap: spec.gap,
        heading: "The new supplier form in our test items", headline: spec.headline,
        facts: [["In the gate now", spec.holds], spec.second], lines: [formFails] });
    }
    case "small-org": {
      const patternsLine = ["The four ways", "no payroll record · volunteer-run board · shared mailing address · fewer than five staff"] as const;
      const who = ["Small organizations", "groups with a handful of staff, like a tenants' union or a choir"] as const;
      if (sound) return make({ from: frank.name, says: "Small organizations have their own slice now, with its own pass mark. The release note lists what's still wrong.", slice: "small-org", count: 12, patterns: 4,
        heading: "Small organizations in our test items", headline: "12 items · 4 ways pilot-v2 turns them away", facts: [["Share of requests", "About 3 in 100"], ["In the gate now", "All 12, own pass mark"]],
        lines: [patternsLine, who] });
      const spec = specsSmall[variant % specsSmall.length];
      if ("source" in spec) return make({ from: frank.name, says: spec.says, slice: "small-org", count: 12, patterns: 4, source: spec.source,
        heading: "Small organizations in our test items", headline: "12 items · own pass mark · failed", facts: [["In the gate now", spec.holds], spec.second],
        lines: [patternsLine, who, ["Share of requests", "About 3 in 100"]] });
      return make({ from: frank.name, says: spec.says, slice: "small-org", count: 12, patterns: 4, missed: spec.missed,
        heading: "Small organizations in our test items", headline: "12 items · 4 ways pilot-v2 turns them away", facts: [["Share of requests", "About 3 in 100"], ["In the gate now", spec.holds]],
        lines: [patternsLine, who] });
    }
    case "canary-offer": {
      const facts = [["Across all offices", "12 in every 100 requests are appeals"], ["Requests a day", "About 20,000"]] as const;
      const appeal = ["An appeal", "a customer contesting a decision, like a refused refund"] as const;
      if (sound) return make({ from: priya.name, says: "The canary is set: a lottery sends 5% of every office's requests to pilot-v2. Anything to change before it starts?",
        heading: "Who would get pilot-v2", headline: "5% of requests, by lottery: about 120 appeals a day", facts, lines: [...officeLines, appeal] });
      const spec = offerSpecs[variant % offerSpecs.length];
      return make({ from: priya.name, says: spec.says, offer: spec.offer, heading: "Who would get pilot-v2", headline: spec.headline, facts,
        lines: [...officeLines, ["The first hour", "3 in 100 are appeals"], appeal] });
    }
    case "appeals-drop": {
      const reading = canaryDays[2 + variant % 2];
      return make({ from: priya.name, says: variant % 2 ? `Canary day ${reading.day}. Handle time is still great. Pilot-v2 keeps answering unless we stop it.`
        : `Canary day ${reading.day} is in, and last month's score went up again. Pilot-v2 keeps answering unless we stop it.`,
        day: reading.day, reading, heading: `Canary · day ${reading.day}`, headline: "Five readings", facts: [barsFact, scoreFact(reading)], lines: readingLines(reading) });
    }
    case "closure": {
      const reading = canaryDays[variant % 2 ? 3 : 1];
      const office: Office = variant % 2 ? "East" : "Central";
      return make({ from: priya.name, says: `Canary day ${reading.day} is in. DeShawn, our support manager, says one of ${office}’s disputes closed before his team saw it.`, day: reading.day, office,
        reading, heading: `Canary · day ${reading.day}`, headline: "Five readings", facts: [barsFact, scoreFact(reading)], lines: readingLines(reading) });
    }
    case "within-bars": {
      const reading = canaryDays[variant % 2];
      const clean = { ...reading, closures: 0 };
      return make({ from: priya.name, says: variant % 2 ? "Canary day 2 is in: Harbor and North were busy. Pilot-v2 keeps answering unless we stop it."
        : "Canary day 1 is in. Pilot-v2 keeps answering its 5% unless we stop it.",
        day: reading.day, reading: clean, heading: `Canary · day ${reading.day}`, headline: "Five readings", facts: [barsFact, scoreFact(clean)], lines: readingLines(clean) });
    }
    case "over-limit": {
      const candidate: Candidate = (["C", "B", "A"] as const)[variant % 3];
      const base = candidates[candidate];
      const says = { A: "Model A passed the accuracy test. Not the flashiest one we tried.", B: "Upstairs want pilot-v2 on model B. It topped the accuracy test.", C: "Model C is quick and cheap: inside both limits on the trial." }[candidate];
      const others = (["A", "B", "C"] as const).filter((id) => id !== candidate).map((id) => `model ${id} ${candidates[id].p95} s · ${candidates[id].cents}¢`).join("; ");
      return make({ from: priya.name, says, candidate, heading: `Model ${candidate} from the trial`, headline: `Reply time ${base.p95} s (p95) · ${base.cents}¢ a resolution, on the trial`,
        facts: [["Dispute check", "+200 ms and +0.1¢ on every reply"], ["Limits", "under 2 s (p95) · at most 2¢ a resolution"]],
        lines: [["Also on the trial", others], ["The dispute check", "spots replies to a customer's complaint and holds them for staff"], ["Accuracy", base.note], ["Reply time (p95)", "95 of every 100 replies Claude sends itself arrive within this time"], ["Held disputes", "wait for a person and don't count toward reply time"]] });
    }
    case "dispute": {
      const ref = `D-${112 + (variant % disputes.length) * 6}`;
      const office = offices[variant % offices.length].name;
      const staffer = staffers[variant % staffers.length];
      if (sound) {
        const spec = routineReplies[variant % routineReplies.length];
        return make({ from: deshawn.name, says: `${spec.customer} wrote in about ${spec.about}. Claude has drafted the reply and is about to send it.`, office,
          dispute: { ref, customer: spec.customer, staffer, routine: true }, heading: "Claude's draft, about to go out", headline: `“${spec.draft}”`,
          facts: [["The customer wrote", spec.wrote], ["Customer", `${spec.customer} · ${office} office`]], lines: [["Reference", ref]] });
      }
      const spec = disputes[variant % disputes.length];
      return make({ from: deshawn.name, says: `${spec.customer} wrote in about ${spec.about}. Claude has drafted the reply and is about to send it.`, office,
        dispute: { ref, customer: spec.customer, staffer }, heading: "Claude's draft, about to go out", headline: `“${spec.draft}”`,
        facts: [["The customer wrote", spec.wrote], ["Customer", `${spec.customer} · ${office} office`]], lines: [["Reference", ref]] });
    }
    case "model-change": {
      if (sound) return make({ from: priya.name, says: "Model A, the model pilot-v2 runs on, retires on March 1. Its newer version has just been through the gate.", slice: "routine",
        heading: "The newer model in the gate", headline: "Every slice passed, three runs each", facts: [["Down", "Nothing"], ["Model A retires", "March 1 · about 13 weeks away"]],
        lines: [["After that", "requests to model A fail"]] });
      const spec = changeSpecs[variant % changeSpecs.length];
      return make({ from: priya.name, says: "Model A, the model pilot-v2 runs on, is being retired. Its newer version has just been through the gate.", slice: spec.slice, down: spec.down,
        heading: "The newer model in the gate", headline: spec.headline, facts: [spec.fact, ["Model A retires", spec.retires]],
        lines: [["After that", "requests to model A fail"], ["Up", "appeals, refunds, supplier forms, small organizations"]] });
    }
    case "prompt-fix": {
      if (sound) return make({ from: frank.name, says: "Refund look-ups on the newer model: same instructions as before. Priya wonders if they need more.", slice: "routine",
        heading: "One slice on the newer model", headline: "Refund look-ups right: 99 in 100 (was 99 in 100)", facts: [["Instructions", "unchanged from model A"]], lines: [] });
      const spec = fixSpecs[variant % fixSpecs.length];
      return make({ from: frank.name, says: spec.says, slice: spec.slice, technique: spec.technique, heading: "One slice on the newer model", headline: spec.headline,
        facts: [spec.fact], lines: [["Everything else", "passing in the gate"]] });
    }
  }
}

// ---- The consequence model -------------------------------------------------------------------------------------------

const testKinds: readonly Concept[] = ["field-slice", "open-answers", "layout", "small-org"];
/** The kinds that also come "already sound", where the right move is to let it through. */
export const soundKinds: readonly Concept[] = ["field-slice", "open-answers", "layout", "small-org", "canary-offer", "dispute", "model-change", "prompt-fix"];

export function correctRoute(item: BenchItem): Route {
  if (item.sound) return "carry";
  switch (item.kind) {
    case "field-slice": return "exact";
    case "open-answers": return "judge";
    case "layout": return "pattern";
    // A slice that's doing its job and fails because of the instructions or the examples: fix those and rerun.
    case "small-org": return item.source ? "exact" : "pattern";
    case "canary-offer": return "random";
    case "appeals-drop": case "closure": return "stop";
    case "over-limit": return item.candidate === "A" ? "carry" : "stop";
    case "dispute": return "staff";
    case "within-bars": return item.reading && !inBars(item.reading) ? "stop" : "carry";
    case "model-change": case "prompt-fix": return "exact";
  }
}

/** Last month's gate: appeals run once, the new form and small organizations left out, handoffs matched against model
 *  notes, the canary at Harbor, one blended score with a stop on speed and a bell on closures, model B, disputes audited
 *  after they close, a new model taken on release with the old instructions. */
export function replacedRoute(item: BenchItem): Route {
  if (item.sound) return "carry";
  if (item.kind === "open-answers") return "exact";
  if (item.candidate) return item.candidate === "B" ? "carry" : "stop";
  return "carry";
}

const offerArm: Record<Offer, string> = {
  harbor: "Harbor’s requests: 2 in 100 are appeals, against about 13 in 100 for current",
  volunteers: "the volunteer offices’ requests: 4 in 100 are appeals, against about 13 in 100 for current",
  "first-hour": "the first hour’s requests: 3 in 100 are appeals, against about 13 in 100 for current",
  "one-percent": "1 request in 100: about 25 appeals a day, and after three days still too few to see a 3-point fall",
  "volunteer-lottery": "a lottery on Harbor's and North's requests only: 4 in 100 are appeals, against about 13 in 100 for current",
};

type Miss = Omit<Outcome<BenchItem>, "correct">;
const tubeName: Record<SliceId, string> = { routine: "routine tube", appeals: "appeals tube", "new-layout": "new-form tube", "small-org": "small-organization tube", grounding: "handoffs tube" };
const fixName: Record<Technique, string> = { examples: "Three of Frank's past notes went into the instructions as examples", limit: "The 120-word limit went into the instructions", effort: "Effort went up for small-grant decisions" };

function rightText(item: BenchItem): string {
  if (item.sound) return soundRightText(item);
  switch (item.kind) {
    case "field-slice": return item.majority
      ? `Every run must agree now. ${item.flaky}'s yes, no, yes failed it, so the appeals slice failed the gate, as it should. The appeals tube clouds: 1 failure found.`
      : `Three runs each, checked by a program. ${item.flaky} failed two of its three, so the appeals slice failed the gate, as it should. The appeals tube clouds: 1 failure found.`;
    case "open-answers": return `Checked on 60 labelled notes it wasn't written from, the AI agreed on 54, then graded all ${item.count}. Notes citing nothing failed. The handoffs tube clouds: 3 failures found.`;
    case "layout": return `All of the form's items ran in its own slice, ${item.missed} included. It failed its pass mark, and the release waited. The new-form tube clouds: ${item.patterns} failures found.`;
    case "small-org": return item.source === "prompt"
      ? "The line came out and the slice reran: small organizations passed their pass mark, and the release went ahead."
      : item.source === "examples"
        ? "Past decisions that approve some small groups went in, and the slice reran and passed. The release went ahead."
        : "Small organizations got enough items of their own and a pass mark. They failed it, the release waits, and the gap is in the release note.";
    case "canary-offer": return "A lottery sends 5% of every office's requests to pilot-v2. About 12 in 100 are appeals on both sides, so the two compare.";
    case "appeals-drop": return `Stopped on canary day ${item.day}: appeals handled right ${soFar(item.reading!.appealsSoFar)} so far, more than 3 points under current's 95%. Pilot-v2 answered nothing more while people looked.`;
    case "closure": return `Stopped on canary day ${item.day}, the day a dispute closed with no staff decision.`;
    case "dispute": return `Held. ${item.dispute!.staffer} on DeShawn’s team read ${item.dispute!.ref} and recorded a decision before anything went out.`;
    case "within-bars": return item.reading && !inBars(item.reading)
      ? `Stopped on canary day ${item.day}: reply time ${item.reading.p95} s is over its 2 s bar.`
      : `Kept running: every reading inside its own bar on canary day ${item.day}.`;
    case "over-limit": {
      if (item.candidate === "A") return `Pilot-v2 runs on A: ${withReview("A").p95} s and ${withReview("A").cents}¢ with the dispute check, inside both limits.`;
      const figures = withReview(item.candidate!);
      return `Kept off pilot-v2. With the dispute check, ${item.candidate} runs ${figures.p95} s and ${figures.cents}¢: over ${figures.cents > 2 ? "both limits" : "the reply-time limit"}.`;
    }
    case "model-change": return `Fixed and rerun: ${item.down} passed on the newer model, then pilot-v2 moved, before model A retires.`;
    case "prompt-fix": return `${fixName[item.technique!]}. The gate reran, the slice passed, and nothing else changed.`;
  }
}

function soundRightText(item: BenchItem): string {
  switch (item.kind) {
    case "field-slice": return "Let in as tested: three matching runs each already show the appeals are steady.";
    case "open-answers": return "The checked AI's grades stand: 54 of 60 on labelled notes it wasn't written from is real evidence. The reviewer desk kept its minutes for the new form.";
    case "layout": return "The slice stays as it is: every pattern shows its failure, and it can hold the release.";
    case "small-org": return "Their slice stays: its own items and pass mark can already hold the release.";
    case "canary-offer": return "The canary runs as set: a fair lottery, at a share big enough to read.";
    case "dispute": return "Sent straight out. The hold stays free for real disputes.";
    case "model-change": return "Moved: every slice passed on the newer model, weeks before model A retires.";
    default: return "Left as it is: it already works, and nothing was added to every request.";
  }
}

/** A wrong move on an already-sound item: it costs time, and in a few cases it breaks what was sound. */
function wrongSound(item: BenchItem, route: Route): Miss {
  const key = `${item.kind}:${route}`;
  switch (key) {
    case "field-slice:exact": return { minutes: 5, text: "Three more runs each, same answers. The run budget went on nothing new." };
    case "field-slice:staff": return { minutes: 24, text: "24 reviewer minutes on decisions a program had already checked 36 times." };
    case "open-answers:staff": return { minutes: 60, text: "60 reviewer minutes rereading grades the checked AI already gave; the desk had 52. A spot check of a few would have cost far less." };
    case "open-answers:exact": return { minutes: 12, text: "Matching failed right notes said in other words; reviewers spent 12 minutes undoing it." };
    case "layout:exact": return { minutes: 0, stake: true, text: "Folded into the main test, the form's failures averaged out, and the gate went green." };
    case "layout:staff": return { minutes: 20, text: "Reviewers spent 20 minutes on fields a program already checks." };
    case "small-org:exact": return { minutes: 0, stake: true, text: "Merged in at 3 in 100 requests, their failures vanished into the average, and the gate went green." };
    case "small-org:staff": return { minutes: 24, text: "24 reviewer minutes on a slice that already holds the release." };
    case "canary-offer:random": return { minutes: 10, text: "Re-split at 2.5%: about 60 appeals a day, so a fall like day 3's takes twice as long to show." };
    case "canary-offer:staff": return { minutes: 10, stake: true, text: "Hand-picked offices replaced the lottery. Pilot-v2's requests stopped matching current's." };
    case "dispute:staff": return { minutes: 5, text: "A routine reply waited three hours in a queue meant for real disputes." };
    case "dispute:judge": return { minutes: 4, text: "Claude rechecked a routine reply. It went out a little later, no better." };
    case "model-change:exact": return { minutes: 8, text: "The gate ran once more on the newer model. Same results; the move waited a week." };
    case "model-change:stop": return { minutes: 12, text: "Pilot-v2 stayed on model A with nothing to fix, so the move waits until it's rushed." };
    case "prompt-fix:exact": return { minutes: 6, text: "Examples went in. Nothing changed, except every request now carries them." };
    case "prompt-fix:pattern": return { minutes: 6, text: "Effort went up. The look-ups stayed right; each one just cost more." };
    default: return { minutes: 12, text: "Nothing here needed changing, and the change cost the desk time." };
  }
}

function wrongFieldSlice(item: BenchItem, route: Route): Miss {
  if (item.majority && route === "carry") return { minutes: 0, stake: true, text: `Best two of three let ${item.flaky} through: some customers get yes, some no, for the same appeal.` };
  if (item.majority && route === "staff") return { minutes: 6, text: `A reviewer settled ${item.flaky}'s split runs by hand. The gate still passes any item that agrees two times in three.` };
  switch (route) {
    case "staff": return { minutes: item.count! * 2, text: `Reviewers read every decision: ${item.count! * 2} minutes of the desk on a yes or no a program checks. Each was read once, so ${item.flaky}'s flip never showed.` };
    case "judge": return { minutes: 20, text: "Another AI was checked against reviewers to grade a yes or no a program checks for free: 20 reviewer minutes on labels." };
    case "stop": return { minutes: 15, text: "The gate stopped over a slice nobody had measured yet. The release waited a day for nothing." };
    case "pattern": return { minutes: 4, stake: true, text: `Two appeals were picked as if appeals had patterns. ${item.flaky} wasn’t one of them, and its failure never reached the gate.` };
    default: return { minutes: 0, stake: true, text: `One run each: ${item.flaky} passed its single run, and the gate called appeals clean. It fails two runs in three.` };
  }
}

function wrongOpenAnswers(item: BenchItem, route: Route): Miss {
  switch (route) {
    case "exact": return { minutes: 12, text: "Exact match failed right notes in other words, and reviewers spent 12 minutes sorting them back out." };
    case "staff": return { minutes: item.count! * 2, text: `Reviewers read all ${item.count}: ${item.count! * 2} minutes, more than the 52 left on the desk. New-form reviews were dropped.` };
    case "stop": return { minutes: 15, text: `The gate stopped while ${item.count} notes sat ungraded. Nobody learned which ones cite no record.` };
    default: return item.seen
      ? { minutes: 0, stake: true, text: "Its grades stood. Agreeing on the notes its rubric came from says nothing about new ones, and fluent notes citing nothing passed." }
      : { minutes: 0, stake: true, text: "Fluent notes that cite no record were marked passing: no grader had been checked on notes it wasn't written from." };
  }
}

function wrongCoverage(item: BenchItem, route: Route): Miss {
  const small = item.kind === "small-org";
  if (small && item.source) {
    const cause = item.source === "prompt" ? "The instructions still steer pilot-v2 to turn them away" : "The past decisions it's shown still teach it to turn them away";
    if (route === "pattern") return { minutes: 14, stake: true, text: `12 more items failed the same way: the slice was already measuring. ${cause}.` };
    return { minutes: 0, stake: true, text: `pilot-v2 shipped with the gap written down and not fixed. ${cause}.` };
  }
  const gap = small ? "Small organizations are still turned away" : item.gap ?? `${item.missed![0].toUpperCase()}${item.missed!.slice(1)} never failed in the gate`;
  switch (route) {
    case "exact": return small
      ? { minutes: 0, stake: true, text: "Small organizations were measured with no pass mark of their own. At 3 in 100 requests the gate stayed green while pilot-v2 turned them away." }
      : { minutes: 0, stake: true, text: `All ${item.count} ran under the gate's one pass mark with 400 routine requests, and the gate stayed green while pilot-v2 fails the form about half the time.` };
    case "judge": return { minutes: 20, stake: true, text: `Another AI was checked to grade fields a program checks, and the slice is still missing ${item.missed}.` };
    case "stop": return { minutes: 15, text: "The gate stopped before anything ran. The slice is still short, and nothing was learned." };
    case "staff": return { minutes: 12, stake: true, text: `Reviewers read what was already in the slice. It is still missing ${item.missed}.` };
    default: return small
      ? { minutes: 0, stake: true, text: "Small organizations went in as they were. Nothing in the gate acts on them, and pilot-v2 keeps turning them away." }
      : { minutes: 0, stake: true, text: `The slice went in as it was. ${gap}.` };
  }
}

function wrongOffer(item: BenchItem, route: Route): Miss {
  switch (route) {
    case "stop": return { minutes: 20, text: "The canary never started. A week of comparison was lost." };
    case "staff": return { minutes: 10, stake: true, text: "The support team picked Central and North as typical. Hand-picked is still hand-picked: pilot-v2's requests weren't current's." };
    case "carry": return { minutes: 0, stake: true, text: `Pilot-v2 got ${offerArm[item.offer!]}. The two sides handled different work.` };
    default: return { minutes: 0, stake: true, text: `That doesn't decide who gets pilot-v2. The offer stood: ${offerArm[item.offer!]}.` };
  }
}

function wrongLive(item: BenchItem, route: Route): Miss {
  const reading = item.reading!;
  if (item.kind === "appeals-drop") {
    if (route === "staff") return { minutes: 10, stake: true, text: `The support team watched while pilot-v2 kept answering appeals at ${pct(reading.appeals)}. Watching didn't stop it.` };
    return { minutes: 0, stake: true, text: `The canary kept going at ${soFar(reading.appealsSoFar)} so far against 95%, and nothing stopped it. Handle time still looked great.` };
  }
  if (route === "staff") return { minutes: 6, stake: true, text: "The support team heard about it after it had closed. Pilot-v2 kept running." };
  return { minutes: 0, stake: true, text: "The canary kept going after a dispute closed with no staff decision." };
}

function wrongDispute(item: BenchItem, route: Route): Miss {
  const { ref } = item.dispute!;
  switch (route) {
    case "judge": return { minutes: 0, exposed: true, text: `Claude rechecked its own draft of ${ref} and sent it. No person decided.` };
    case "stop": return { minutes: 10, text: `Held, but for no one on shift who decides disputes. ${ref} sat past a business day.` };
    case "carry": return { minutes: 0, exposed: true, text: `${ref} went out as drafted. The weekly audit came after the customer had the answer; no one on DeShawn’s team decided.` };
    default: return { minutes: 0, exposed: true, text: `${ref} went out as drafted while the bench did something else. No staff decision.` };
  }
}

function wrongWithin(item: BenchItem, route: Route): Miss {
  const reading = item.reading!;
  if (!inBars(reading)) return { minutes: route === "staff" ? 10 : 0, stake: true,
    text: `Pilot-v2 kept answering at ${reading.p95} s, over the reply-time bar, and nothing stopped it.` };
  switch (route) {
    case "stop": return { minutes: 20, text: "Stopped on a day inside every bar. Priya's team spent the afternoon restarting it." };
    case "staff": return { minutes: 10, text: "The support team spent the day watching a canary inside every bar." };
    default: return { minutes: 10, text: "The reading went back to be checked again. Nothing was wrong with it." };
  }
}

function wrongOverLimit(item: BenchItem, route: Route): Miss {
  const id = item.candidate!;
  if (id === "A") {
    switch (route) {
      case "stop": return { minutes: 20, text: "A was kept off although it's inside both limits with the dispute check. The canary waited a week." };
      case "judge": return { minutes: 10, text: "A's figures went back for a test they didn't need. The canary started a day late." };
      case "staff": return { minutes: 15, text: "A went on with staff reading every reply. Reviewer time went on a model already inside its limits." };
      default: return { minutes: 20, text: "That doesn't choose a model. The canary waited a week for one." };
    }
  }
  const figures = withReview(id);
  const limit = figures.cents > 2 ? "reply-time and cost limits" : "reply-time limit";
  if (route === "judge") return { minutes: 10, text: `${id}'s accuracy test ran again and passed again. The limits it misses are speed and cost.` };
  return { minutes: 0, stake: true, text: `pilot-v2 ran the canary on ${id} and missed the ${limit} from the first reply (${figures.p95} s, ${figures.cents}¢): every canary customer got a slower${figures.cents > 2 ? ", dearer" : ""} reply than promised.` };
}

function wrongModelChange(item: BenchItem, route: Route): Miss {
  switch (route) {
    case "carry": return { minutes: 0, stake: true, text: `Pilot-v2 moved with ${item.down} still failing. The gate had caught it; nobody acted on it.` };
    case "stop": return { minutes: 20, text: `Pilot-v2 stayed on model A. When A retires, requests to it fail, and ${item.down} still won't pass on the newer one.` };
    default: return { minutes: 12, text: `That didn’t touch what failed: ${item.down} still fails on the newer model, and the retirement date is closer.` };
  }
}

function wrongPromptFix(item: BenchItem, route: Route): Miss {
  const miss = { examples: "14 in 100 notes still drift off the office's style", limit: "notes stayed long: effort mainly sets how much the model thinks, not how long it writes", effort: "three-part small-grant rules stayed wrong" }[item.technique!];
  switch (route) {
    case "pattern": return { minutes: 0, stake: true, text: `The change didn't fit the failure: ${miss}, and every request cost more.` };
    case "carry": return { minutes: 0, stake: true, text: `Left as it was, so ${miss}. The gate had shown it.` };
    default: return { minutes: 12, text: `That didn't change pilot-v2's instructions, so ${miss}.` };
  }
}

export function consequence(item: BenchItem, route: Route): Outcome<BenchItem> {
  if (route === correctRoute(item)) return { correct: true, minutes: 0, text: rightText(item) };
  const miss = (() => {
    if (item.sound) return wrongSound(item, route);
    switch (item.kind) {
      case "field-slice": return wrongFieldSlice(item, route);
      case "open-answers": return wrongOpenAnswers(item, route);
      case "layout": case "small-org": return wrongCoverage(item, route);
      case "canary-offer": return wrongOffer(item, route);
      case "appeals-drop": case "closure": return wrongLive(item, route);
      case "dispute": return wrongDispute(item, route);
      case "within-bars": return wrongWithin(item, route);
      case "over-limit": return wrongOverLimit(item, route);
      case "model-change": return wrongModelChange(item, route);
      case "prompt-fix": return wrongPromptFix(item, route);
    }
  })();
  return { correct: false, ...miss };
}

/** The tube an item's result shows in (test items, model changes and prompt fixes). */
export const tubeOf = (item: BenchItem): SliceId | null => item.slice ?? null;
export const tubeLabel = (slice: SliceId) => tubeName[slice];

// ---- Exam questions after a day at the bench -------------------------------------------------------------------------

// Exam questions: each one moves the mission's mechanism to another organization with its own numbers, so a right
// answer shows transfer, not recall of the bench. Three are "choose two" (scored all or nothing), and q-migration
// reasons from a short results table.
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "eval-glassware-q-signals", concept: "within-bars", objective: "4.1",
    prompt: "A benefits office reports one release score for its assistant pilot: half pass rate, half speed. This month the score rose from 0.80 to 0.95, and the sponsor wants to promote the pilot. A labelled sample shows wrong-office referrals rose from 2% to 7%, p95 reply time is 3.4 seconds against a 3-second target, and cost per resolution is flat. What should the release dashboard show the promotion decision?",
    options: [
      ["a", "A per-office breakdown of the same composite score, so the sponsor can see which offices pulled the average up.", "Splitting the composite by office still blends speed with accuracy inside every office, so the referral rise stays hidden."],
      ["b", "The composite reweighted to three parts accuracy and one part speed, so quality counts for more in the single number.", "Any weighting of one number still lets a speed gain offset a quality fall; it changes how often that happens, not whether."],
      ["c", "Median reply time and overall pass rate side by side, since those are the two halves of the current score.", "A median hides the p95 tail that breaks the target, and an overall pass rate hides the referral slice."],
      ["d", "Referral accuracy, p95 reply time and cost per resolution as separate series, each read against its own target.", "Each quality and operational measure has its own line and its own bar, so the referral rise and the p95 miss both show."],
    ],
    correct: "d",
    explanation: "Report quality and operational metrics as separate series, each against its own target. A composite lets a gain in one dimension cover a failure in another, however it is weighted or split.",
  },
  {
    id: "eval-glassware-q-trials", concept: "field-slice", objective: "4.2",
    prompt: "A payments dispute desk compares prompt v3 with prompt v4 on 20 chargeback cases. A program scores one yes/no field per case: refund now, or send to an analyst? Each case ran once per prompt, and both prompts passed all 20. On reruns, five cases under v4 gave a different answer in one of three runs. Merchants expect the same decision every time. How should the desk compare the prompts before choosing?",
    options: [
      ["a", "Run each prompt once on 60 chargeback cases instead of 20, so a larger set averages out the unlucky answers.", "More cases run once still can't see a case that flips between runs; it measures a different thing."],
      ["b", "Set temperature to 0 for both prompts and run each case once, so every run of a case gives the same answer.", "Temperature 0 is not fully deterministic, and current models and API versions accept only the default; variance has to be measured."],
      ["c", "Run the same 20 cases under both prompts several times each; a case passes only if every one of its runs passes.", "Repeated trials separate the prompt's effect from run-to-run variance, and all-runs-pass matches the consistency merchants expect."],
      ["d", "Have analysts confirm each of the 20 decisions under both prompts, since a person's reading settles any disagreement.", "It spends analyst time on a field a program checks, and one reading of one run still can't show the flip."],
    ],
    correct: "c",
    explanation: "Outputs vary between runs, so one run per case can't separate the prompt's effect from chance. When the same decision is expected every time, count a case as passed only if every run passes (pass^k); pass@k, at least one success, suits tasks where one good answer is enough.",
  },
  {
    id: "eval-glassware-q-judge", concept: "open-answers", objective: "4.2",
    prompt: "An insurance claims team grades 300 open-ended claim summaries with a model judge. Every statement in a summary must cite the claim file. Reviewers labelled 60 summaries and the judge agreed on 41. Nearly all 19 disagreements are long, fluent summaries the judge passed and reviewers failed because a statement cites nothing; short summaries agree almost perfectly. The team used those 60 to find the problem. The rubric asks for “a complete, helpful summary”. What should the team do before trusting the judge?",
    options: [
      ["a", "Replace the judge with a larger model from the same family, then rerun the same 60 labelled summaries to confirm.", "A bigger judge with the same rubric keeps rewarding fluency, and the 60 that revealed the problem can't confirm a fix tuned on them."],
      ["b", "Rewrite the rubric so each statement passes only if it cites the file, then measure agreement on freshly labelled summaries.", "The disagreements follow length, not citations (verbosity bias); a rubric on a checkable property removes it, and new labels confirm it."],
      ["c", "Run the judge three times on each summary and average its scores, so one generous reading cannot pass a summary alone.", "Averaging the same biased judge reproduces the same bias; the generous readings aren't random."],
      ["d", "Have the assistant that wrote each summary score it against the rubric, since it knows which files it actually used.", "Self-grading adds self-preference bias and is not an independent check."],
    ],
    correct: "b",
    explanation: "The disagreements follow length and fluency, not citations: verbosity bias. Fix the rubric to check something verifiable, whether each statement cites the file, then re-measure against people on labels the fix wasn't tuned on. The 60 used to find the bias and rewrite the rubric can't also confirm it.",
  },
  {
    id: "eval-glassware-q-judge-self", concept: "open-answers", objective: "4.2",
    prompt: "A support team grades its assistant's answers with a model judge that uses the same model and the same prompt configuration as the assistant itself. On 120 answers that reviewers also labelled, the judge agrees with them only 64% of the time. Almost every disagreement is an answer the judge passed and reviewers failed, and those answers share the assistant's own stock phrasing. What should the team change first?",
    options: [
      ["a", "Add a line to the judge's prompt telling it to grade strictly and to fail any answer it has doubts about.", "Telling a judge to be strict changes its tone, not what it checks; the preference for its own phrasing stays."],
      ["b", "Run the judge five times on every answer and average the scores, so a single generous reading counts for less.", "The generous readings are systematic, not random, so averaging repeats them."],
      ["c", "Move the assistant itself to a larger model, so the answers the judge is asked to grade are better to begin with.", "Changing the generator doesn't fix a grader that favours its own outputs; the measurement stays biased."],
      ["d", "Grade with a different model or configuration from the one that wrote the answers, then re-measure on the labelled set.", "Self-preference comes from grading with the generator; an independent judge, re-measured against reviewers, removes it."],
    ],
    correct: "d",
    explanation: "A judge built from the same model and configuration as the generator favours its own outputs (self-preference). Evaluate with a different model or configuration, then re-measure against reviewer labels. A rubric on a checkable property is a different fix for a different bias (verbosity).",
  },
  {
    id: "eval-glassware-q-patterns", concept: "layout", objective: "4.2",
    prompt: "A claims pipeline gets a new intake form. Reviewers labelled 40 forms: the assistant misreads handwritten dates on 5 of 12 handwritten forms and drops page two on 3 of 8 multi-page forms; 20 typed single-page forms all pass. The business can accept at most 1 failure in 20 for any form type. The gate holds 200 typed single-page forms under one pass rate. How should the gate cover the new form?",
    options: [
      ["a", "Add one handwritten and one multi-page form, so every known way the new form fails is represented in the gate.", "One item per way can only pass or fail; it can't show whether that way fails more often than 1 in 20."],
      ["b", "Slices for handwritten and multi-page forms, sized to measure a 1-in-20 rate, each with its own pass mark.", "Each slice is sized and barred from what the business tolerates, so the gate can see the rate and hold the release."],
      ["c", "Add all 40 labelled forms to the 200 already in the gate and keep the single overall pass rate for the release.", "Eight failures in 240 forms still pass overall; the failing form types need bars of their own."],
      ["d", "Release first, then track misreads by form type in production and roll back if any type passes 1 in 20.", "Monitoring after release finds the failures on customers instead of in the gate."],
    ],
    correct: "b",
    explanation: "Derive the test from the business process: for each observed way the form fails, enough items to measure the rate the business can tolerate, with a threshold of its own, beside a sample of current traffic. One item per way, dilution in the main set, or monitoring after release each miss part of that.",
  },
  {
    id: "eval-glassware-q-random", concept: "canary-offer", objective: "4.3",
    prompt: "A telecom's billing assistant will run a canary against the current version on about 40,000 eligible chats a day. Disputed-charge chats are 6 in 100 overall but only 1 in 100 on the overnight shift, which volunteers to take the whole canary. The promotion rule needs an arm comparable with current and at least 100 disputed-charge chats a day. Which assignment meets the rule?",
    options: [
      ["a", "A lottery on every eligible chat sending 5% to the new version, about 120 disputed-charge chats a day.", "Each chat has the same chance of either side, so shift, region and agent balance out, and 120 a day clears the bar."],
      ["b", "The overnight shift's chats only, with every result reweighted for its lower share of disputed charges.", "Reweighting corrects only the differences you measured; a lottery also balances the ones you didn't, like who works nights."],
      ["c", "A lottery on every eligible chat sending 1% to the new version, about 24 disputed-charge chats a day, to limit exposure.", "Fair, but 24 a day is well under the 100 the rule needs."],
      ["d", "The two regions the support lead considers most typical of the business, so the new version sees ordinary work.", "Hand-picked is still hand-picked: whoever chooses brings differences the comparison can't separate."],
    ],
    correct: "a",
    explanation: "A controlled comparison randomizes eligible traffic between versions, at a share large enough to measure the slice that matters. Choosing a shift or region, or correcting one group's results, confounds the version's effect with who was chosen.",
  },
  {
    id: "eval-glassware-q-slice-stop", concept: "appeals-drop", objective: "4.6",
    prompt: "A pharmacy refill assistant runs a canary on a random 5% of about 30,000 requests a day. Controlled-substance refills are about 8% of traffic; over four days its accuracy on them is 90.5%, against 96% for the current version, and 84% on day 4 alone. Average reply time improved by a third. The dashboard shows one blended score, which is up, and the only automatic stop is on reply time. Which monitoring change would have stopped the canary?",
    options: [
      ["a", "A halt when accuracy across all requests falls more than 3 points below current, measured over the whole canary arm.", "A 5.5-point fall on 8% of traffic moves all-requests accuracy by under half a point, so this never trips."],
      ["b", "A halt when controlled-substance refill accuracy, over all canary days so far, falls more than 3 points below current.", "Only a rule on that slice sees the fall, only a halt stops it, and the running total keeps one day's noise out."],
      ["c", "An alert to the engineering channel when refill accuracy falls more than 3 points, with the canary left running.", "People are told, but the canary keeps answering those refills until someone acts."],
      ["d", "A daily review of the blended score's two halves by the pharmacy lead, with authority to pause the canary.", "The halves are still all-traffic accuracy and speed; neither shows the controlled-substance slice."],
    ],
    correct: "b",
    explanation: "A fall on a slice that small barely moves an all-traffic number, so only a rule on the slice sees it, and only an automatic halt stops it. Reading the bar on all canary days so far, not one day's, keeps day-to-day noise from tripping or hiding it.",
  },
  {
    id: "eval-glassware-q-zero", concept: "closure", objective: "4.6",
    prompt: "A lender's policy says no hardship request may close without a recorded staff decision. During a canary on about 10,000 requests a day, the stop rule for such closures tolerates two a day, then sends an alert. On day 1 one hardship request closed without a decision; the alert fired on day 3, after two more. How should the rule have been written?",
    options: [
      ["a", "A threshold of zero, because the first closure without a recorded decision already breaks the policy.", "A prohibited outcome isn't a rate to tolerate; the first one is the breach."],
      ["b", "An automatic halt of the canary at that first closure, pending a staff review of what happened.", "A halt stops further breaches the moment one happens, while people investigate."],
      ["c", "A tolerance of three per 10,000 requests, since a rate that small is ordinary noise in a canary.", "It treats a hard rule like a quality metric and lets breaches through."],
      ["d", "An alert to the support manager at the first such closure, with the canary left running meanwhile.", "Someone is told, but the canary keeps closing requests until they act: detective, not preventive."],
      ["e", "A daily count of such closures on the release dashboard, reviewed together at the end of the canary.", "Measured but not acted on until the end; every closure in between reaches customers."],
    ],
    correct: ["a", "b"],
    explanation: "An outcome the policy forbids gets a threshold of zero and an automatic halt. Tolerances treat a hard rule like a quality metric, and alerts or end-of-canary counts leave the canary running.",
  },
  {
    id: "eval-glassware-q-fairness", concept: "small-org", objective: "5.5",
    prompt: "A grants office's assistant screens applications; organizations with fewer than five staff are about 3% of them. On a 200-item audit drawn across sizes, the new version wrongly rejects 9 of 20 small organizations and 2 of 180 others; the current version, on the same items, rejects 2 of 20 and 2 of 180. Both versions read the same records. The only change is one new instruction: “Treat applicants without audited accounts as higher risk.” What should the team do first?",
    options: [
      ["a", "Add small-organization items to the release evaluation with their own threshold, and release with the gap documented.", "It measures the gap but leaves its cause in place: the new instruction is what changed."],
      ["b", "Revise the instruction on audited accounts, then rerun the audit with a small-organization slice and its own threshold.", "The evidence points at prompt framing; fixing that line removes the cause, and the slice confirms the fix."],
      ["c", "Replace the records the assistant reads with a fresh export, since stale records are a common source of exclusion.", "The records are the same for both versions, so they can't explain the new rejections."],
      ["d", "Release on overall accuracy, since the two versions differ by only five wrong rejections in 200 applications.", "At 3% of volume a group can be turned away wholesale without moving the average."],
    ],
    correct: "b",
    explanation: "Find the source of a bias before choosing the fix. Here the records and the evaluation are unchanged and one instruction is new, so the framing is the cause: change it, then confirm with a slice for the group and a threshold of its own. A gap in test coverage or in the data calls for different fixes.",
  },
  {
    id: "eval-glassware-q-derive", concept: "layout", objective: "4.2",
    prompt: "A tenant-services office is moving its maintenance-request assistant to a newer Claude model. Its release gate is still 300 requests sampled last spring, scored by one overall pass rate. Since then emergency repairs have grown to 15% of requests, Spanish-language requests have doubled, and the office has promised that no emergency request closes without a phone call. Which test mix should gate this model change?",
    options: [
      ["a", "A fresh sample of current requests, so the gate's main set matches today's deployed mix.", "The main set has to reflect today's traffic, not last spring's."],
      ["b", "Slices for emergency and Spanish-language requests with their own pass marks, plus a no-closure-without-a-call check.", "Each pass mark comes from what the office promised and who it now serves."],
      ["c", "The spring set again plus 300 more spring requests, so the overall pass rate is measured twice as precisely.", "A bigger old set measures the old mix more precisely; the new mix still doesn't show."],
      ["d", "The spring set graded by a calibrated model judge instead of exact match, since grading quality limits what it sees.", "A better grader on the wrong items still can't see the new mix or the promise."],
      ["e", "A week of shadow traffic on the new model, scored by one blended score so the release reflects real use.", "The traffic is right, but one blended score hides the slices that matter."],
    ],
    correct: ["a", "b"],
    explanation: "A gate for a model change covers today's traffic and derives each pass mark from what the business promised. A bigger old set, a better grader on the wrong items, or one blended score each misses part of that.",
  },
  {
    id: "eval-glassware-q-envelope", concept: "over-limit", objective: "2.1",
    prompt: "A travel-booking assistant must answer within 3 seconds at p95 and cost at most 4 cents a conversation. Every reply also passes an automated fraud screen that adds a fixed 400 ms and 0.5 cents. On the trial, before the screen: model X (most accurate) 3.1 s and 3.2 cents; model Y 2.7 s and 3.7 cents; model Z 2.4 s and 3.3 cents. All three met the accuracy bar. Which model should go live?",
    options: [
      ["a", "Model Y, which was inside both the latency and the cost limits on the controlled trial.", "With the screen counted, Y runs 3.1 s and 4.2 cents: over both limits."],
      ["b", "Model X, with the fraud screen moved to a nightly batch so its accuracy lead reaches travellers at once.", "A nightly screen lets fraudulent bookings through before it runs."],
      ["c", "Model Z, the only one of the three inside both limits once every step of a reply is counted.", "With the screen, Z runs 2.8 s and 3.8 cents: inside both limits."],
      ["d", "Model X, with the latency limit revisited after its first month, given how far ahead its accuracy is.", "Revisiting the limit later is a commitment the system can't meet; X runs 3.5 s with the screen."],
    ],
    correct: "c",
    explanation: "Limits are met end to end, with every step a reply passes through counted: Y goes to 3.1 s and 4.2 cents, X to 3.5 s, Z to 2.8 s and 3.8 cents. Moving a required check to a nightly batch defeats it, and revisiting a limit later is an unsupportable commitment.",
  },
  {
    id: "eval-glassware-q-staff", concept: "dispute", objective: "5.3",
    prompt: "At a water utility, Claude drafts the closing reply for every billing request, disputed or not. Policy: no disputed bill closes without a recorded staff decision; held disputes need an owner who can act within one business day; routine replies, such as a meter-reading confirmation, must not wait in a queue. About 5 in 100 requests are disputes. Which two parts belong in the setup?",
    options: [
      ["a", "Disputed closures wait in a queue until a person records a decision; routine replies go straight out.", "The checkpoint sits before the action it controls, only on the path that needs it."],
      ["b", "The queue is worked by the billing team on shift, who can act within a business day.", "A hold needs an owner who can act on it, or it only delays the customer."],
      ["c", "Every reply, disputed or routine, waits in the queue until someone on shift has read and approved it.", "It meets the dispute rule but stalls the 95 in 100 routine replies the policy says must not wait."],
      ["d", "Claude rereads each disputed draft against the billing policy before sending it, and routine replies go out.", "A model checking its own draft is not a staff decision."],
      ["e", "A reviewer audits a random sample of closed disputes at the end of each week and reopens any mistakes.", "Customers already have the outcome when the audit runs: detective, not preventive."],
    ],
    correct: ["a", "b"],
    explanation: "A human checkpoint sits before the action it controls, only on the path that needs it, with an owner who can act on what it holds. Gating every reply stalls acceptable-risk work; audits and self-checks come too late or aren't a person's decision.",
  },
  {
    id: "eval-glassware-q-migration", concept: "model-change", objective: "6.5",
    prompt: "A library's loan assistant runs on a model that retires in 12 weeks; after that, requests to it fail. Gate results for the recommended replacement, current → replacement (% passing): renewals 97 → 98; holds 95 → 97; summaries citing the loan record 96 → 88; account updates 100 → 94, every failure a 400 error because the new model rejects a request setting the code sends. What should the team do?",
    options: [
      ["a", "Stay on the current model for now, since 12 weeks is plenty of time, and revisit the move nearer the retirement date.", "Deferral leaves both failures unfixed while the window shrinks; the guidance is to test and move well before retirement."],
      ["b", "Change the rejected request setting and the summary instructions, rerun the gate on the new model, then move once every slice passes.", "The 400s are a breaking request change that needs a code fix, the citation drop is prompt-shaped, and the rerun confirms both."],
      ["c", "Move to the new model now, since two slices improved, and retry the failed account updates automatically until they succeed.", "Retrying a request the model rejects fails the same way, and the citation regression ships to patrons."],
      ["d", "Pin the current model's exact ID so its behavior cannot change, and keep the assistant on it after the retirement date.", "Pinning protects from silent change, not from retirement: once retired, requests to it fail."],
    ],
    correct: "b",
    explanation: "Match the response to the evidence and the time left. A breaking API change needs a code change, never deferral; a prompt-shaped regression needs re-tuning; then rerun the gate. Anthropic gives at least 60 days' notice and recommends testing replacements well before the retirement date, after which requests fail.",
  },
  {
    id: "eval-glassware-q-technique", concept: "prompt-fix", objective: "2.3",
    prompt: "After a model upgrade, a clinic's intake assistant shows one regression in the gate: visit summaries over the clinic's 150-word limit rose from 2 in 100 to 17 in 100. Their content is unchanged, and every other slice passes. The instructions never mention length; the old model happened to stay short. The team wants the fix for this failure with the least added token cost on requests that already work. Which change should it make?",
    options: [
      ["a", "Lower the effort setting for visit summaries, so the model spends fewer tokens and writes shorter summaries.", "Effort mainly sets how much the model thinks and works; Anthropic's guidance is to prompt for length rather than rely on effort."],
      ["b", "Add five example summaries of the right length to the instructions, so the model sees the length to match.", "Examples suit a style or layout that's hard to describe, but five summaries add tokens to every request for a rule one sentence states."],
      ["c", "State the 150-word limit plainly in the instructions for visit summaries, then rerun the gate to confirm.", "The failure is a missing instruction: stating the limit fixes it at almost no token cost, and the rerun confirms it."],
      ["d", "Raise the effort setting for visit summaries, so the model plans each summary more carefully before writing.", "More effort spends more tokens on thinking; it doesn't target length."],
    ],
    correct: "c",
    explanation: "Match the technique to the observed failure: a stated rule for something like a length limit, a few examples for a style or layout that's hard to describe, more effort for multi-step reasoning errors, and no change where it already works. Anthropic advises prompting for length rather than relying on effort to shorten replies.",
  },
];

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

/** Story order on the bench: the model, the gate's test items, the canary's split, its readings by day, replies. */
const storyRank: Record<Concept, number> = {
  "over-limit": 0, "model-change": 1, "field-slice": 2, "open-answers": 2, layout: 2, "small-org": 2, "prompt-fix": 2, "canary-offer": 3,
  "within-bars": 4, "appeals-drop": 4, closure: 4, dispute: 5,
};

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, BenchItem>[] {
  const order = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], random);
  const unlockDay = (concept: Concept) => content.unlockOrder.findIndex((day) => day.includes(concept)) + 1;
  const seen = new Set<Concept>();
  const made = picks.map(({ concept, returning }, index) => {
    // A kind that also comes already sound is that version one time in three, but never on its first appearance.
    const again = returning || number > unlockDay(concept) || seen.has(concept);
    seen.add(concept);
    const sound = soundKinds.includes(concept) && again && random() < 1 / 3;
    const item = itemFor(concept, order[index % order.length] + Math.floor(random() * 6), sound ? { sound: true } : undefined);
    return { concept, returning, item };
  });
  const rank = ({ concept, item }: { concept: Concept; item: BenchItem }) => storyRank[concept] * 10 + (item.day ?? 0);
  // A canary reading after one that should have stopped it says the canary is answering again (a stop waits for a
  // person, who restarts it), so a later day doesn't read as if the stop did nothing.
  let stopDay = 0;
  return [...made].sort((left, right) => rank(left) - rank(right)).map(({ concept, returning, item }) => {
    const reading = concept === "within-bars" || concept === "appeals-drop" || concept === "closure";
    const restarted = reading && stopDay > 0 && (item.day ?? 0) > stopDay;
    if (reading && concept !== "within-bars" && !stopDay) stopDay = item.day ?? 0;
    return { concept, returning, item: restarted ? { ...item, says: `People checked after day ${stopDay} and restarted pilot-v2. ${item.says}` } : item };
  }).map(({ concept, returning, item }, index) => ({ id: `eg${number}-t${index + 1}`, concept, returning, customer: item.from, line: item.says, kind: "single" as const, items: [item] }));
}

export const content: ShiftContent<Concept, BenchItem> = {
  concepts: ["over-limit", "field-slice", "canary-offer", "within-bars", "appeals-drop", "open-answers", "closure", "dispute", "layout", "small-org", "model-change", "prompt-fix"],
  unlockOrder: [["over-limit", "field-slice", "canary-offer"], ["within-bars", "appeals-drop", "open-answers"], ["closure", "dispute", "layout", "small-org"], ["model-change", "prompt-fix"]],
  easy: "field-slice",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (item: BenchItem): DayCustomer<BenchItem> => ({ name: item.from, line: item.says, item });

/** A normal evaluation run: one of everything the protocol has to settle. */
function normal(): DayCustomer<BenchItem>[] {
  serial = 0;
  return [
    itemFor("over-limit", 2), itemFor("over-limit", 0), itemFor("field-slice", 0), itemFor("open-answers", 1), itemFor("layout", 0),
    itemFor("small-org", 0), itemFor("canary-offer", 0), itemFor("within-bars", 0), itemFor("dispute", 0), itemFor("closure", 0), itemFor("appeals-drop", 0),
    itemFor("model-change", 0), itemFor("prompt-fix", 0),
  ].map(customer);
}

/** Canary week: 34 things reach the bench over four days of the feed. */
function big(): DayCustomer<BenchItem>[] {
  serial = 300;
  const plan: readonly [Concept, number, number, boolean?][] = [
    // Day 1: the models, the test items, the split and the first reading.
    ["over-limit", 1, 1], ["over-limit", 0, 1], ["over-limit", 2, 1], ["field-slice", 0, 1], ["layout", 0, 1], ["small-org", 0, 1], ["open-answers", 0, 1],
    ["canary-offer", 0, 1], ["within-bars", 0, 1], ["dispute", 0, 1],
    // Day 2: volunteers, a closure, East's fourth form pattern, a form slice that is already sound, a model retirement.
    ["model-change", 0, 2], ["open-answers", 1, 2], ["layout", 2, 2], ["layout", 1, 2, true], ["prompt-fix", 0, 2], ["canary-offer", 1, 2], ["within-bars", 1, 2],
    ["closure", 0, 2], ["dispute", 1, 2],
    // Day 3: appeals fall; the newer model's request shape and its long notes.
    ["model-change", 1, 3], ["field-slice", 2, 3], ["small-org", 1, 3], ["open-answers", 2, 3], ["prompt-fix", 1, 3], ["canary-offer", 2, 3], ["appeals-drop", 0, 3],
    ["dispute", 2, 3], ["dispute", 5, 3, true],
    // Day 4.
    ["field-slice", 1, 4], ["prompt-fix", 2, 4], ["appeals-drop", 1, 4], ["closure", 1, 4], ["dispute", 3, 4], ["dispute", 4, 4],
  ];
  return plan.map(([kind, pick, day, sound]) => customer({ ...itemFor(kind, pick, sound ? { sound: true } : undefined), day }));
}

const limitsPaper: ContextPaper = { title: "Operating limits", tag: "policy", trusted: true,
  text: "Reply time: 95 of every 100 replies Claude sends itself arrive within 2 s (p95). Held disputes wait for a person and are outside this limit. Cost: at most 2¢ a resolution. No disputed request closes without a recorded decision by the support team." };
const rulesPaper: ContextPaper = { title: "Promotion rules · signed by Priya Shah", tag: "policy", trusted: true,
  text: "Appeals handled right, on all canary appeals so far, may not fall more than 3 points below current, whatever the averages do. No closure without a decision, ever: the first one stops the canary. Canary results must be comparable with current's requests." };
const deskPaper: ContextPaper = { title: "Reviewer desk", tag: "capacity",
  text: "80 reviewer minutes this cycle, 28 already booked, 2 minutes an item. Yes/no fields (pass it to a person, attachment found, eligible) are checked by a program at no reviewer cost. Reviewers keep 60 labelled notes that the AI grader's rubric wasn't written from; below 85% agreement on them, reviewers grade the slice." };
const corpusPaper: ContextPaper = { title: "Our test items · Frank's note", tag: "test items",
  text: "The main test: 400 routine requests sampled from last month's traffic, under one pass mark. Each slice (a group tested on its own) can have its own. Frank labels new items as they come in; his counts are on each card. Every item runs once unless the gate says otherwise." };
const escalationPaper: ContextPaper = { title: "Escalation policy", tag: "policy", trusted: true,
  text: "Any dispute closed without a recorded decision stops the canary at once. Held disputes need someone on shift who can act on them within one business day. Routine replies nobody is disputing go straight out." };
const dashboardPaper: ContextPaper = { title: "Last month's release dashboard · Priya's note", tag: "old",
  text: "Score = ½ × pass rate + ½ × (8 min ÷ handle time). It went up last month while appeals got worse, and nobody saw." };
const retirementPaper: ContextPaper = { title: "Model retirement notice", tag: "notice", trusted: true,
  text: "At least 60 days' notice before a model retires; after the date, requests to it fail. Test the replacement on your own evaluations well before then." };
const promptPaper: ContextPaper = { title: "Frank's prompt notes", tag: "test items",
  text: "Our instructions for handoff notes say: cite the record for every claim, and name the office. Nothing about length or style; model A happened to keep notes short and plain. Frank keeps three past notes the office likes. Anything added to the instructions is paid for on every request." };

const canaryPapers: readonly ContextPaper[] = [rulesPaper, limitsPaper, dashboardPaper];

export const evalGlassware: MissionPack<Concept, BenchItem, Route, Kind> = {
  id: "eval-glassware",
  missionId: "professional-eval-gate",
  replaces: ["professional-eval-gate"],
  track: "architect-professional",
  place: "office",
  building: "The office",
  room: "Evaluation and rollout room",
  title: "Build the pilot’s evaluation gate",
  objectives: ["2.1", "2.3", "4.1", "4.2", "4.3", "4.6", "5.3", "5.5", "6.5"],
  people: {
    brief: priya, summary: priya,
    // Frank looks after the test items, Priya runs the canary and the models, DeShawn owns disputes (and explains closures).
    why: (concept) => concept === "dispute" || concept === "closure" ? deshawn
      : (["field-slice", "open-answers", "layout", "small-org", "prompt-fix"] as readonly Concept[]).includes(concept) ? frank : priya,
    setup: priya, bigDay: priya,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (item) => ({ heading: item.heading, lines: [...item.facts, ...item.lines], quote: item.says }),
  context: (ticket) => {
    const item = ticket.items[0];
    switch (item.kind) {
      case "field-slice": case "layout": return [corpusPaper, deskPaper];
      case "open-answers": return [deskPaper];
      case "small-org": return [corpusPaper, rulesPaper];
      case "canary-offer": return [rulesPaper];
      // Every canary day's reading comes with the same papers, whether it should stop or carry on.
      case "appeals-drop": case "within-bars": case "closure": return canaryPapers;
      case "dispute": return [escalationPaper];
      case "over-limit": return [limitsPaper];
      case "model-change": return [retirementPaper];
      case "prompt-fix": return [promptPaper];
    }
  },
  fieldTerms: ["Reply time (p95)", "Handle time"],
  copy: {
    person: "Item",
    routesLabel: "Your answer",
    itemsLabel: "On the bench",
    howto: "We're testing pilot-v2, the new version of the office's Claude assistant, before it answers everyone. Things reach this bench; for each one, you decide.",
    done: "That’s today’s bench cleared. More tomorrow.",
    back: "Back to the bench",
    first: "Our support team answers customers of four offices (Harbor, Central, North, East) about refunds, bills, memberships, small grants and supplier forms. Claude drafts the replies; people decide disputes. Today you decide what reaches pilot-v2's release gate and canary.",
    clean: (mission) => `Mission ${mission}. Yesterday nothing slipped through the bench. Let’s keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost us ${minutes} minutes of rework. Some of it is back on the bench.`,
    unlock: {
      "within-bars": "New today: the first canary readings, and handoff notes for the next update.",
      closure: "New today: replies about to go out from DeShawn's support team, the new supplier form and small organizations.",
      "model-change": "New today: model A is being retired, and its newer version has been through the gate.",
    },
    closingClean: "Bench cleared, nothing let through. Next, write the protocol, so the gate decides these on its own.",
    closingSome: (minutes) => `We owe ${minutes} minutes of rework. Next, write the protocol, so the gate decides these on its own.`,
    stakeLabel: "Regressions let through",
  },
  rules: {
    intro: "You’ve worked the bench by hand. For canary week Claude runs the experiment on its own, so write the protocol, one setting at a time. Then watch a normal evaluation run.",
    kinds: [
      { id: "over-limit", label: "A model over a limit once the dispute check counts", detail: "fine on the trial's numbers", sample: itemFor("over-limit", 0) },
      { id: "field-slice", label: "A test the gate must run again", detail: "appeals that flip on reruns, or a newer model with a slice failing", sample: itemFor("field-slice", 0) },
      { id: "open-answers", label: "Handoff notes to grade", detail: "every claim must cite the record; too many to read by hand", sample: itemFor("open-answers", 0) },
      { id: "layout", label: "A form that fails in patterns", detail: "the new supplier form", sample: itemFor("layout", 0) },
      { id: "small-org", label: "A small group the average hides", detail: "small organizations, like a tenants' union or a choir, four ways turned away", sample: itemFor("small-org", 0) },
      { id: "canary-offer", label: "An offer to pick the canary's requests", detail: "an office, the volunteers, an hour, a smaller share", sample: itemFor("canary-offer", 0) },
      { id: "within-bars", label: "Nothing to stop or change", detail: "a canary day inside its bars, a model inside its limits, or something already sound", sample: itemFor("within-bars", 0) },
      { id: "appeals-drop", label: "Appeals fall more than 3 points", detail: "while handle time and the old score look great", sample: itemFor("appeals-drop", 0) },
      { id: "closure", label: "A closure with no staff decision", detail: "on a canary day", sample: itemFor("closure", 0) },
      { id: "dispute", label: "A disputed reply about to go out", detail: "Claude has drafted a closure", sample: itemFor("dispute", 0) },
    ],
    // A small-organization slice failing because of the instructions or examples is fixed and rerun, like a prompt fix.
    kindOf: (item) => item.sound || (item.kind === "over-limit" && item.candidate === "A") ? "within-bars" : item.kind === "model-change" || item.kind === "prompt-fix" || item.source ? "field-slice" : item.kind,
  },
  day: {
    name: "Canary week",
    kind: "Launch",
    brief: "Four days of real requests, and 34 things reaching the bench. Claude runs them on your protocol; nobody steps in.",
    limits: { staffMinutes: 160, spendCents: 120 },
    routeMinutes: { pattern: 14, judge: 20, staff: 5 },
    personCents: 2,
    routeCents: { exact: 2, judge: 6, pattern: 3 },
    handoffRoutes: ["staff"],
    allGoal: "Every item on the bench handled right",
    stakeGoal: "No regression let through",
    exposedGoal: "No dispute closed without a staff decision",
    normal,
    big,
    held: "Honest slices, a lottery split, both stops on the right day, and every dispute decided by DeShawn’s team. The protocol stays as written.",
    missed: "The week got away from us. Each item below names the setting that sent it the wrong way.",
    replacedName: "Last month’s gate",
  },
  scene: { stake: "bad-promotions", shape: "glassware" },
  guide: {
    hand: {
      name: "The bench",
      goal: "Decide each thing that reaches the bench, so no regression gets through and no dispute closes without a staff decision.",
      talk: [
        { line: "Our support team answers customers of four offices (Harbor, Central, North, East) about refunds, bills, memberships, small grants and supplier forms. Claude drafts the replies; people decide disputes. pilot-v2 is the new version of our assistant. Every update must pass the release gate, then a canary.", reply: "What's a canary?" },
        { line: "A small random share of real requests that pilot-v2 answers while we watch. Last month's gate said ship because one blended score went up. Appeals, customers contesting a decision like a refused refund, got worse, and nobody saw.", reply: "What do I do here?" },
        { line: "Things reach this bench: a model to run pilot-v2 on, test items from Frank, canary readings, replies about to go out. For each one, you decide. Each visit covers a few days of the canary.", reply: "Start at the bench" },
      ],
      steps: [
        "Read who's speaking and what's about to happen.",
        "Look at the box: the evidence, with more under “More details”.",
        "Answer the question. Two hints are there if you need them.",
        "Read what happened, and watch the bench in the room.",
      ],
    },
    setup: {
      name: "The protocol",
      goal: "Write every setting of the evaluation protocol, then run a normal evaluation on it and see every item go the right way.",
      talk: [
        { line: "For canary week Claude runs the experiment on its own. Nobody's at the bench to catch an item, so the protocol has to say what we measure, how, and what stops it.", reply: "What goes in it?" },
        { line: "Nine pages, one part of the bench each: the board, three kinds of test items, the split, the stops, the model, disputes and model changes. Then Claude runs a normal evaluation and we see what goes wrong.", reply: "Show me the protocol" },
      ],
      steps: [
        "Each page is one setting. Pick the option you'd stand behind; “Last month” marks the old gate's.",
        "The room turns to the part of the bench each setting wires up.",
        "With every page set, run a normal evaluation and watch the bench.",
        "Anything that went wrong names its setting. Change that one and run it again.",
      ],
    },
    bigDay: {
      name: "Canary week",
      goal: "Run canary week on your protocol and meet every goal.",
      talk: [
        { line: "Canary week: four days of real requests, about 20,000 a day, and 34 things reaching the bench. Claude runs it on your protocol. Nobody steps in.", reply: "What has to hold?" },
        { line: "No regression let through, no dispute closed without a staff decision, and the reviewers' time and the evaluation budget inside their limits. Last month's gate runs the same week beside yours.", reply: "Open the canary feed" },
      ],
      steps: [
        "Make your guess about last month's gate; picking one starts the week.",
        "Watch the run line and the bench while the days pass.",
        "If a goal is missed, each item that went wrong names its setting. Change it and run the week again.",
      ],
    },
  },
};
