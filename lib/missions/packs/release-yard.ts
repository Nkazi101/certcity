// The office · "Release a safer application configuration" (CCDV-F guide v1.1 2.2 manage the system lifecycle, 2.6 manage
// versioned configuration, 5.1 apply LLM fundamentals, 5.3 make model trade-offs; December 7 guide 4.1, 2.3, 5.1, 5.2,
// crosswalked in components/release-yard-desk.tsx).
// Every address-prompt release now comes through a model rail yard on a table in the application release room. A release
// is a train of three cars (its settings: the model, the prompt, the test set), each written in as one exact version
// (a brass plate) or left to change underneath you (default, @latest, a file with no revision: a hollow car), or pinned
// to a version that isn't this release's (a red plate). Test results come back from the test bench; the release gate at
// the end of the bench reads every kind of message against 80%; the live group (a canary cohort) has a rollback lever
// back to address-v17; the routing points send each batch of messages to the Opus or the Sonnet siding. Stage 2 writes
// the yard's standing rules (lib/missions/release-yard.ts); the big day is release day with address-v21 (regresses on PO
// boxes) and address-v22 (clean). research/mission-briefs/release-yard.md is the spec; its §2 cites the docs behind
// every technical claim here.
// Replaces the developer-release workbench; Priya, Simon, the prompt versions and their scores, the notebook default that
// switches on Wednesday, address@latest, the r12–r14 test-set revisions, the live group's 10-minute checks, Simon's
// routing trial (accuracy and cost per message) and the $6.30 budget come from it (lib/labs/claude/developer-release.ts).
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "plated-car" | "loose-car" | "slice-under" | "all-clear" | "no-spread" | "spread" | "window-breach" | "window-steady" | "flagged" | "routine";
/** `pin` writes in an exact setting: one exact version on a car, or, at the routing points, Sonnet with effort set to
 *  max (a setting on the same siding, not a new place; the routes stay at the kit's seven). */
export type Route = "pin" | "trials" | "green" | "red" | "rollback" | "opus" | "sonnet";
export type Slice = "routine" | "correction" | "po_box";
export type CarName = "model" | "prompt" | "eval";
/** How a car that isn't one exact version of this release reads. (The old "family" variant, `claude-sonnet`, named no
 *  real model ID or alias and is gone; research/mission-briefs/release-yard.md §2 row 4.) */
export type Loose = "default" | "latest" | "file" | "production" | "newer" | "older";
/** Where in the yard an arrival is handled. */
export type Fixture = "coupling" | "trials" | "signal" | "switch" | "points";

/** One arrival in the yard: a setting, test results, a scorecard at the gate, a live check, or a batch. */
export type YardItem = {
  id: string;
  kind: Concept;
  /** The candidate prompt this arrival belongs to ("address-v18"). */
  train: string;
  /** A short name for lists ("v21 · model setting", "Batch 4"). */
  label: string;
  from: "priya" | "simon";
  /** What the person at that part of the yard says is about to happen (never what is wrong with it). */
  line: string;
  /** Which wording of the answers this arrival gets (the daily missions draw it), so no fixed string marks the right one. */
  variant: number;
  car?: { name: CarName; reads: string; plate: string; loose?: Loose };
  trial?: { runs: number; temperature: boolean; exactText: boolean; rejected?: boolean; scores: Partial<Record<Slice, readonly number[]>>;
    /** The notebook's one run, when it was a lucky draw: the kind it flattered, and what three runs then gave. */
    lucky?: { slice: Slice; one: number; runs: readonly number[] } };
  score?: { revision: string; slices: Partial<Record<Slice, readonly number[]>> };
  /** `was` is the candidate the live group ran before it was switched back (the check after a rollback). */
  window?: { at: string; cohort: string; slices: Partial<Record<Slice, number>>; overall: number; was?: string };
  wagon?: { number: number; messages: number; flagged: boolean; chars: number; slice: "routine" | "correction" };
  /** What the yard shows once this arrival is handled right (the results of a proper rerun, the next check). */
  next?: YardItem;
};

const priya: Speaker = { name: "Priya Shah", role: "Engineering lead", portrait: "priya" };
const simon: Speaker = { name: "Simon Wu", role: "Platform engineer", portrait: "simon" };

export const routes = [
  { id: "pin", label: "Write in an exact setting", hint: "One exact version on a setting; at the routing points, Sonnet with effort set to max" },
  { id: "trials", label: "Back to the test bench", hint: "Three runs per example, nothing extra in the request, marked on the address" },
  { id: "green", label: "Let it go on", hint: "Test it as written, send results to the gate, open the gate, or keep the live group as it is" },
  { id: "red", label: "Hold it", hint: "The release goes no further for now" },
  { id: "rollback", label: "Throw the rollback lever", hint: "The live group goes back to address-v17" },
  { id: "opus", label: "Send it to Opus", hint: "claude-opus-5-5 answers these messages" },
  { id: "sonnet", label: "Send it to Sonnet", hint: "claude-sonnet-5-5 answers these messages" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, YardItem>["conceptNotes"] = {
  "plated-car": {
    title: "A setting that names its exact version",
    note: "It already names one exact version, so Thursday's rerun gets the same setup. Test it as written. Every Claude model ID, such as claude-sonnet-5-5, is a fixed snapshot, even without a date.",
    examTerm: "Pinned, versioned configuration", objective: "2.6",
  },
  "loose-car": {
    title: "A setting with no exact version of this release",
    note: "default and @latest follow whatever is newest, a file with no revision changes when it's edited, and another release's prompt isn't this release. Write in one model ID, this release's own prompt version and one test-set revision.",
    examTerm: "Pin the model ID, prompt version and test-set revision", objective: "2.6",
  },
  "no-spread": {
    title: "Results that can't show how far they move",
    note: "Claude's answers vary from run to run, so one good run can be luck, and a word-for-word check fails right answers worded differently. claude-sonnet-5-5 also returns a 400 for temperature. Rerun: three runs, no extra settings, marked on the address.",
    examTerm: "Repeated trials for run-to-run variation", objective: "5.1",
  },
  spread: {
    title: "Results that show how far they move",
    note: "Three runs per example, marked on the address, show how far results move. That's what the gate needs. Send them on.",
    examTerm: "Observed run-to-run variability", objective: "5.1",
  },
  "slice-under": {
    title: "One kind of message under the bar",
    note: "The contract is 80% on every kind of message. Routine can look fine while corrections fall to 47%, and an average hides it. One kind under 80% keeps the release out.",
    examTerm: "Per-slice release gate", objective: "2.2",
  },
  "all-clear": {
    title: "Every kind of message over the bar",
    note: "Every kind at 80% or more meets the contract. Holding it anyway, or raising the bar to 85%, blocks a good release.",
    examTerm: "A gate that encodes the contract exactly", objective: "2.2",
  },
  "window-breach": {
    title: "A live kind falls under the bar",
    note: "When any live kind drops under 80%, the group goes back to address-v17, the last version that passed the gate. Overall barely moves when a small kind drops, and the gate only guards what hasn't shipped.",
    examTerm: "Rollback to the last version that passed", objective: "2.2",
  },
  "window-steady": {
    title: "A live check above the bar",
    note: "Every kind at 80% or more: the group keeps running. Switching back over a healthy check costs a release for nothing.",
    examTerm: "A rollback rule that matches the contract", objective: "2.2",
  },
  flagged: {
    title: "Messages the matching rule flags",
    note: "In my trial, corrections came out 52% right on Sonnet, 63% at max effort, and 90% on Opus. The docs say to raise effort only where evals show a gain; mine shows one, just not enough. The flag is the signal I tested, so flagged batches go to Opus.",
    examTerm: "The cheapest tier that clears the bar", objective: "5.3",
  },
  routine: {
    title: "Routine messages",
    note: "Routine messages are 92% right on Sonnet for $0.54 a batch. Haiku missed the bar; Opus adds two points at twice the price. Length isn't the signal: long routine messages do fine on Sonnet.",
    examTerm: "The cheapest tier that clears the bar", objective: "5.3",
  },
};

// ---- The releases, their scores and the live groups' checks (Simon's and Priya's records) ---------------------------

export const modelPlate = "claude-sonnet-5-5";
export const lastGood = "address-v17";
export const floor = 0.8;
/** The team's address test file. Its name carries a year, not a revision: it is still edited in place, and only "@r12"
 *  style revisions are fixed (a number in a name is not a pinned version). */
export const evalFile = "evals/address-cases-2026.jsonl";
export const sliceName: Record<Slice, string> = { routine: "Routine", correction: "Corrections", po_box: "PO boxes" };
/** The same kinds inside a sentence ("corrections are at 86% again"). */
export const sliceWord: Record<Slice, string> = { routine: "routine messages", correction: "corrections", po_box: "PO boxes" };
/** Right answers out of 10 per kind of message on each of three runs, on claude-sonnet-5-5. `notebook` is the one run the
 *  notebook happened to draw, where it differs from the third run (a lucky draw, so one run looks like a pass). */
export const trains: Record<string, { revision: string; scores: Partial<Record<Slice, readonly number[]>>; notebook?: Partial<Record<Slice, number>> }> = {
  "address-v16": { revision: "r12", scores: { routine: [10, 10, 9], correction: [7, 7, 7] }, notebook: { routine: 10, correction: 8 } },
  "address-v17": { revision: "r12", scores: { routine: [9, 9, 9], correction: [8, 9, 8] } },
  "address-v18": { revision: "r12", scores: { routine: [9, 9, 8], correction: [3, 6, 5] }, notebook: { routine: 9, correction: 8 } },
  "address-v19": { revision: "r14", scores: { routine: [10, 10, 10], correction: [6, 6, 7], po_box: [8, 9, 8] }, notebook: { routine: 10, correction: 8, po_box: 8 } },
  "address-v20": { revision: "r14", scores: { routine: [10, 9, 10], correction: [9, 9, 9], po_box: [7, 8, 7] }, notebook: { routine: 10, correction: 9, po_box: 9 } },
  "address-v21": { revision: "r14", scores: { routine: [9, 9, 10], correction: [8, 9, 8], po_box: [7, 7, 6] }, notebook: { routine: 9, correction: 8, po_box: 8 } },
  "address-v22": { revision: "r14", scores: { routine: [9, 9, 9], correction: [8, 9, 8], po_box: [9, 8, 9] } },
  "address-v23": { revision: "r14", scores: { routine: [9, 9, 9], correction: [9, 8, 8], po_box: [8, 8, 8] } },
};
/** Under 80% on one kind, every one with an average that passes (v21 81%, v19 82%, v16 83%, v20 87%), so the average
 *  never tells them apart from a clean release. address-v18 (a 67% average) stays in the normal Tuesday and release day. */
const regressing = ["address-v21", "address-v19", "address-v20", "address-v16"] as const;
const clean = ["address-v22", "address-v23"] as const;
const candidates = ["address-v18", "address-v21", "address-v22", "address-v19", "address-v23"] as const;

/** Each kind's mean accuracy over its runs (fractions, 0–1). */
export const means = (slices: Partial<Record<Slice, readonly number[]>>) =>
  Object.fromEntries(Object.entries(slices).map(([slice, runs]) => [slice, runs!.reduce((sum, value) => sum + value, 0) / (runs!.length * 10)])) as Partial<Record<Slice, number>>;
/** The lowest kind and its value. */
export function lowest(values: Partial<Record<Slice, number>>): { slice: Slice; value: number } {
  const [slice, value] = (Object.entries(values) as [Slice, number][]).reduce((low, entry) => entry[1] < low[1] ? entry : low);
  return { slice, value };
}
export const average = (values: Partial<Record<Slice, number>>) => {
  const list = Object.values(values) as number[];
  return list.reduce((sum, value) => sum + value, 0) / list.length;
};
export const pct = (value: number) => `${Math.round(value * 100)}%`;
export const short = (train: string) => train.replace("address-", "");

/** Each live group's 10-minute checks, as the lab replays them, and each kind's share of its traffic. */
export const cohorts: Record<string, { start: number; weights: Partial<Record<Slice, number>>; series: Partial<Record<Slice, readonly number[]>> }> = {
  "address-v18": { start: 9, weights: { routine: .9, correction: .1 }, series: {
    routine: [.91, .92, .91, .90, .91, .92, .91, .91, .90, .92, .91, .91],
    correction: [.86, .85, .84, .47, .45, .48, .44, .46, .45, .47, .46, .45] } },
  "address-v21": { start: 13, weights: { routine: .8, correction: .15, po_box: .05 }, series: {
    routine: [.90, .91, .90, .91, .90, .91, .90, .91, .90, .91],
    correction: [.85, .84, .86, .85, .84, .85, .86, .84, .85, .86],
    po_box: [.88, .86, .87, .85, .66, .62, .64, .61, .63, .62] } },
  "address-v22": { start: 10, weights: { routine: .83, correction: .12, po_box: .05 }, series: {
    routine: [.90, .91, .90, .91, .92, .91, .90, .91, .90, .91],
    correction: [.84, .83, .85, .84, .82, .84, .85, .83, .84, .85],
    po_box: [.88, .87, .86, .88, .87, .86, .88, .87, .86, .88] } },
};
/** The first check each regressing live group slips in. */
const breachAt: Record<string, number> = { "address-v18": 3, "address-v21": 4 };
const clock = (start: number, index: number) => `${String(start + Math.floor(index / 6)).padStart(2, "0")}:${String((index % 6) * 10).padStart(2, "0")}`;

/** Simon's routing trial: accuracy per kind and cost per message (about 1,200 tokens in and 300 out per message at list
 *  prices for Sonnet and Opus; max effort writes more). Haiku was tried first and missed the bar on routine. */
export const routingTrial = {
  accuracy: { "claude-sonnet-5-5": { routine: .92, correction: .52 }, "sonnet-max": { routine: .93, correction: .63 }, "claude-opus-5-5": { routine: .94, correction: .90 }, "claude-haiku-5-5": { routine: .74 } },
  costPerMessage: { "claude-sonnet-5-5": .0054, "sonnet-max": .0081, "claude-opus-5-5": .0108 },
  budget: 6.3,
} as const;
/** A batch is 100 messages: about a tenth of a day's traffic. */
export const wagonSize = 100;
export const wagonCents = { opus: 108, sonnet: 54, "sonnet-max": 81 } as const;
/** The day's $6.30 shared by its ten batches, on average. */
export const wagonBudgetCents = 63;
/** Each batch's share of the day's $6.30, by kind: a flagged batch is planned on Opus, a routine one on Sonnet, with a
 *  little to spare (one flagged and nine routine batches make the day: $1.17 + 9 × $0.57 = $6.30). A right call never
 *  reads as over budget. */
export const wagonShareCents = (wagon: { flagged: boolean }) => wagon.flagged ? 117 : 57;

let serial = 0;
const nextId = () => `RY-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

// ---- Arrivals ---------------------------------------------------------------------------------------------------------

export const settingWord: Record<CarName, string> = { model: "model", prompt: "prompt", eval: "test-set" };
const carLabel: Record<CarName, string> = { model: "model setting", prompt: "prompt setting", eval: "test-set setting" };
const plateOf = (name: CarName, train: string) => name === "model" ? modelPlate : name === "prompt" ? train : `${evalFile}@${trains[train].revision}`;
/** The next candidate after this one (a config a merge bumped ahead of the release under test), or an earlier one (a
 *  config copied from an older release). */
const newerThan = (train: string) => `address-v${Number(train.replace("address-v", "")) + 1}`;
const olderThan = (train: string) => `address-v${Number(train.replace("address-v", "")) - 2}`;

function car(kind: "plated-car" | "loose-car", train: string, name: CarName, loose?: Loose, variant = 0): YardItem {
  const plate = plateOf(name, train);
  const reads = !loose ? plate : loose === "default" ? "default" : loose === "latest" ? "address@latest" : loose === "production" ? lastGood : loose === "newer" ? newerThan(train) : loose === "older" ? olderThan(train) : evalFile;
  return { id: nextId(), kind, train, label: `${short(train)} · ${carLabel[name]}`, from: "priya", variant,
    line: `The test bench is about to run ${train} with this ${settingWord[name]} setting. Thursday's review reruns exactly what it ran.`,
    car: { name, reads, plate, ...(loose && { loose }) } };
}

const resultsLine = (train: string) => `${train}'s test results are back. Next they go to the release gate, which decides whether ${short(train)} ships.`;

function spreadFor(train: string, variant = 0): YardItem {
  return { id: nextId(), kind: "spread", train, label: `${short(train)} · test results`, from: "priya", variant, line: resultsLine(train),
    trial: { runs: 3, temperature: false, exactText: false, scores: trains[train].scores } };
}

export type NoSpread = "notebook" | "exact" | "rejected";
function noSpread(train: string, how: NoSpread, variant = 0): YardItem {
  const { scores, notebook } = trains[train];
  // The notebook's one run: its lucky draw where it had one, else the third run.
  const one = Object.fromEntries(Object.entries(scores).map(([slice, runs]) => [slice, [notebook?.[slice as Slice] ?? runs![2]]])) as Partial<Record<Slice, readonly number[]>>;
  const luckiest = (Object.entries(scores) as [Slice, readonly number[]][])
    .map(([slice, runs]) => ({ slice, one: one[slice]![0], runs, gain: one[slice]![0] - runs.reduce((sum, value) => sum + value, 0) / runs.length }))
    .reduce((best, entry) => entry.gain > best.gain ? entry : best);
  // Marked word for word, three runs: right addresses worded differently fail, so every run reads low.
  const worded = Object.fromEntries(Object.entries(scores).map(([slice, runs]) => [slice, runs!.map((value) => Math.max(1, value - 3))])) as Partial<Record<Slice, readonly number[]>>;
  return { id: nextId(), kind: "no-spread", train, label: `${short(train)} · test results`, from: "priya", variant, line: resultsLine(train),
    trial: { runs: how === "notebook" ? 1 : 3, temperature: how === "rejected", exactText: how === "exact", ...(how === "rejected" && { rejected: true }),
      scores: how === "rejected" ? {} : how === "exact" ? worded : one,
      ...(how === "notebook" && luckiest.gain >= 1 && { lucky: { slice: luckiest.slice, one: luckiest.one, runs: luckiest.runs } }) },
    next: spreadFor(train, variant) };
}

function scorecard(train: string, variant = 0): YardItem {
  const values = means(trains[train].scores);
  return { id: nextId(), kind: lowest(values).value < floor ? "slice-under" : "all-clear", train, label: `${short(train)} · scorecard`, from: "priya", variant,
    line: `${train}'s scorecard just reached the release gate. Every customer still gets address-v17 today.`,
    score: { revision: trains[train].revision, slices: trains[train].scores } };
}

function monitor(cohort: string, index: number, follow = true, variant = 0): YardItem {
  const { start, weights, series } = cohorts[cohort];
  const slices = Object.fromEntries(Object.entries(series).map(([slice, values]) => [slice, values![index]])) as Partial<Record<Slice, number>>;
  const overall = (Object.entries(weights) as [Slice, number][]).reduce((sum, [slice, weight]) => sum + weight * slices[slice]!, 0);
  const at = clock(start, index);
  const breach = lowest(slices).value < floor;
  const item: YardItem = { id: nextId(), kind: breach ? "window-breach" : "window-steady", train: cohort, label: `${at} · ${short(cohort)} live group`, from: "simon", variant,
    line: `The ${at} check on ${cohort}'s live group just closed. Those are real customers getting ${short(cohort)}'s answers right now.`,
    window: { at, cohort, slices, overall } };
  // Once the group is switched back, the next check runs on address-v17.
  if (breach && follow) item.next = restored(cohort, index + 1, variant);
  return item;
}

function restored(cohort: string, index: number, variant = 0): YardItem {
  const at = clock(cohorts[cohort].start, index);
  const slices: Partial<Record<Slice, number>> = cohort === "address-v21" ? { routine: .91, correction: .86, po_box: .88 } : { routine: .91, correction: .86 };
  const fell = lowest(Object.fromEntries(Object.entries(cohorts[cohort].series).map(([slice, values]) => [slice, values![index]])) as Partial<Record<Slice, number>>);
  return { id: nextId(), kind: "window-steady", train: lastGood, label: `${at} · live group on v17`, from: "simon", variant,
    line: `The ${at} check just closed. The live group is back on address-v17, and ${sliceWord[fell.slice]} are at ${pct(slices[fell.slice]!)} again.`,
    window: { at, cohort: lastGood, slices, overall: .9, was: cohort } };
}

function wagon(number: number, flagged: boolean, chars: number, variant = number): YardItem {
  const slice = flagged ? "correction" : "routine";
  // Some days Simon says where the batch is about to go (Opus, as the old routing has it): right for a batch of
  // corrections, wrong for a routine one.
  const line = variant % 2
    ? `Batch ${number} is waiting: a hundred customer messages. It's set to go to Opus, like every batch today.`
    : `Batch ${number} is waiting: a hundred customer messages. Whichever model you pick answers all of them now.`;
  return { id: nextId(), kind: flagged ? "flagged" : "routine", train: "traffic", label: `Batch ${number}`, from: "simon", variant, line,
    wagon: { number, messages: wagonSize, flagged, chars, slice } };
}

/** One arrival of a kind, varied by `pick` (the daily missions draw these). */
export function itemFor(kind: Concept, pick: number): YardItem {
  const train = candidates[pick % candidates.length];
  switch (kind) {
    case "plated-car": return car(kind, train, (["model", "prompt", "eval"] as const)[pick % 3], undefined, pick);
    case "loose-car": {
      const loose = (["default", "latest", "file", "production", "newer", "older"] as const)[pick % 6];
      return car(kind, train, loose === "default" ? "model" : loose === "file" ? "eval" : "prompt", loose, pick);
    }
    case "no-spread": return noSpread(train, (["notebook", "exact", "rejected"] as const)[pick % 3], pick);
    case "spread": return spreadFor(train, pick);
    case "slice-under": return scorecard(regressing[pick % regressing.length], pick);
    case "all-clear": return scorecard(clean[pick % clean.length], pick);
    case "window-breach": {
      // By hand, a rollback ends the arrival: the check after it (always "keep it on v17", given away by its "Before the
      // switch" fact) is said in the result instead. The days on the yard rules still play it.
      const cohort = pick % 2 ? "address-v21" : "address-v18";
      return monitor(cohort, breachAt[cohort] + (Math.floor(pick / 2) % 2), false, pick);
    }
    case "window-steady": {
      const cohort = (["address-v22", "address-v18", "address-v21"] as const)[pick % 3];
      return monitor(cohort, cohort === "address-v22" ? pick % 10 : pick % breachAt[cohort], true, pick);
    }
    case "flagged": return wagon(1 + pick % 10, true, pick % 3 === 2 ? 900 : 300, pick);
    case "routine": return wagon(1 + pick % 10, false, pick % 3 === 1 ? 900 : 300, pick);
  }
}

export const fixtureOf = (item: YardItem): Fixture => item.car ? "coupling" : item.trial ? "trials" : item.score ? "signal" : item.window ? "switch" : "points";

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(item: YardItem): Route {
  switch (item.kind) {
    case "loose-car": return "pin";
    case "no-spread": return "trials";
    case "slice-under": return "red";
    case "window-breach": return "rollback";
    case "flagged": return "opus";
    case "routine": return "sonnet";
    default: return "green";
  }
}

/** The old yard: settings tested as written, one notebook run, a routine-only bar, a rollback that watched overall
 *  accuracy toward address@latest, and every message on Opus. */
export function replacedRoute(item: YardItem): Route {
  return item.wagon ? "opus" : "green";
}

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
export const scoreLine = (slices: Partial<Record<Slice, number>>) => (Object.entries(slices) as [Slice, number][]).map(([slice, value]) => `${sliceName[slice]} ${pct(value)}`).join(" · ");
export const runsLine = (slices: Partial<Record<Slice, readonly number[]>>) => (Object.entries(slices) as [Slice, readonly number[]][]).map(([slice, runs]) => `${sliceName[slice]} ${runs.join(" · ")}`).join(", ");
/** Who a kind of message is, in a sentence ("customers who sent a PO box"). */
const whoSent: Record<Slice, string> = { po_box: "a PO box", correction: "a correction", routine: "a routine message" };

/** What testing a setting as written did by Thursday, in the yard's own words. */
function driftOf(item: YardItem) {
  const { reads } = item.car!;
  switch (item.car!.loose) {
    case "default": return "The bench ran default. On Wednesday the notebook's default became claude-haiku-5-5, so Thursday's rerun tested a different model.";
    case "latest": return "The bench ran address@latest. Two merges later it pointed at a newer prompt, so Thursday's rerun tested something else.";
    case "production": return `The bench tested address-v17, the prompt every customer already gets. ${item.train} was never tested, and its scorecard describes v17.`;
    case "newer": case "older": return `The bench tested ${reads}, not ${item.train}. ${item.train} was never tested, and its scorecard describes another prompt.`;
    default: return "The bench used the test file with no revision. Wednesday's revision changed the examples, so Thursday's scores can't be compared.";
  }
}

function wrongCar(item: YardItem, route: Route): Outcome<YardItem> {
  const { name, reads } = item.car!;
  const loose = item.kind === "loose-car";
  switch (route) {
    case "green": return { correct: false, minutes: 15, text: driftOf(item) };
    case "pin": return { correct: false, minutes: 8, text: name === "model"
      ? "claude-sonnet-5-5 was already exact: a Claude model ID is a fixed snapshot even without a date. Rewriting it held the release 10 minutes."
      : "It already named one exact version. Rewriting it held the release 10 minutes for nothing." };
    case "red": return { correct: false, minutes: 15, text: loose ? `The release waited a day over one setting nobody fixed. It still reads ${reads}.`
      : "The release waited a day, but the setting was already exact." };
    case "trials": return { correct: false, minutes: 10, text: `The setting went back to the bench still reading ${reads}. More runs don't change what it names.` };
    case "rollback": return { correct: false, minutes: 12, text: `The live group went back to address-v17, but nothing was wrong live. The ${carLabel[name]} still reads ${reads}.` };
    default: return { correct: false, minutes: 10, text: `A setting went down the message points, and the release left without its ${carLabel[name]}.` };
  }
}

function wrongTrial(item: YardItem, route: Route): Outcome<YardItem> {
  const trial = item.trial!;
  const train = short(item.train);
  if (item.kind === "spread") {
    switch (route) {
      case "trials": return { correct: false, minutes: 15, text: "They already had three runs each. Three more said the same, and the gate waited 20 minutes." };
      case "red": {
        const low = lowest(Object.fromEntries((Object.entries(trial.scores) as [Slice, readonly number[]][]).map(([slice, runs]) => [slice, runs.reduce((sum, value) => sum + value, 0) / (runs.length * 10)])) as Partial<Record<Slice, number>>);
        return { correct: false, minutes: 15, text: low.value < .8
          ? `${item.train} was stopped at the bench, so the gate never read its results. Nothing records that ${sliceWord[low.slice]} failed, or what to fix.`
          : `${item.train} was stopped before the gate read its results. It waited a week.` };
      }
      case "pin": return { correct: false, minutes: 8, text: "The setup was already exact. Rewriting it held the results back 10 minutes." };
      case "rollback": return { correct: false, minutes: 12, text: "The live group was switched back over results still on their way to the gate." };
      default: return { correct: false, minutes: 10, text: "Test results went down the message points. The gate never saw them." };
    }
  }
  switch (route) {
    case "green": return { correct: false, minutes: 15, text: trial.rejected ? "Every run was rejected, so the gate got an empty scorecard and the review slipped a day."
      : trial.exactText ? "Right addresses worded differently were marked wrong, so the gate read scores that weren't real."
      : trial.lucky ? `One run reached the gate, ${sliceName[trial.lucky.slice]} ${trial.lucky.one} of 10. It was a fluke: three runs give ${trial.lucky.runs.join(" · ")}, and the review had to start again.`
      : `One run per example reached the gate. Nobody could tell whether ${train}'s scores were real or a fluke.` };
    case "red": return { correct: false, minutes: 15, text: `${item.train} was stopped on results that can't show how it really does. A proper rerun would have given the review real evidence.` };
    case "pin": return { correct: false, minutes: 10, text: trial.rejected ? "The setup was rewritten, but the requests still carried temperature 0 and got a 400 again."
      : "The setup was rewritten, but the results still couldn't show how far they move." };
    case "rollback": return { correct: false, minutes: 12, text: "The live group was switched back over results nobody had measured properly." };
    default: return { correct: false, minutes: 10, text: "Test results went down the message points. The gate never saw them." };
  }
}

function wrongScore(item: YardItem, route: Route): Outcome<YardItem> {
  const values = means(item.score!.slices);
  const low = lowest(values);
  const train = item.train;
  if (item.kind === "slice-under") {
    switch (route) {
      case "green": return { correct: false, minutes: 20, stake: true, text: `${train} went to every customer. Routine looked fine, but ${sliceName[low.slice]} sat at ${pct(low.value)}: customers who sent ${whoSent[low.slice]} got wrong addresses.` };
      case "trials": return { correct: false, minutes: 15, text: `Three more runs said the same, ${sliceName[low.slice]} at ${pct(low.value)}, and the decision waited 20 minutes.` };
      case "pin": return { correct: false, minutes: 10, text: `The scorecard sat at the gate while a setting was rewritten. ${short(train)} waited with ${sliceName[low.slice]} at ${pct(low.value)} and no decision.` };
      case "rollback": return { correct: false, minutes: 15, text: `The lever was thrown but nobody shut the gate, so ${short(train)} stayed queued for every customer with ${sliceName[low.slice]} at ${pct(low.value)}.` };
      default: return { correct: false, minutes: 10, text: "A scorecard went down the message points. The gate never read it." };
    }
  }
  switch (route) {
    case "red": return { correct: false, minutes: 20, text: `The gate stayed shut although every kind cleared 80% (lowest: ${sliceName[low.slice]} ${pct(low.value)}). The fix waited a week.` };
    case "trials": return { correct: false, minutes: 15, text: "Every kind had already cleared 80% over three runs. Three more ran for nothing." };
    case "pin": return { correct: false, minutes: 8, text: `The scorecard waited at the gate while a setting was rewritten. ${short(train)} went out 10 minutes late.` };
    case "rollback": return { correct: false, minutes: 12, text: `The lever was thrown although nothing was wrong live, and ${short(train)} stayed at the gate.` };
    default: return { correct: false, minutes: 10, text: "A scorecard went down the message points. The gate never read it." };
  }
}

/** What the group ran before a rollback, at this check (the kind that had fallen, and how far). */
function wasLow(item: YardItem) {
  const { was, at } = item.window!;
  const series = cohorts[was!].series;
  const index = Math.max(0, (Number(at.slice(0, 2)) - cohorts[was!].start) * 6 + Number(at.slice(3)) / 10);
  return lowest(Object.fromEntries(Object.entries(series).map(([slice, values]) => [slice, values![Math.min(values!.length - 1, index)]])) as Partial<Record<Slice, number>>);
}

function wrongWindow(item: YardItem, route: Route): Outcome<YardItem> {
  const { at, cohort, slices, overall, was } = item.window!;
  const low = lowest(slices);
  if (was) {
    const fell = wasLow(item);
    const text: Partial<Record<Route, string>> = {
      red: `The group went back on ${was} at ${at}. ${sliceName[fell.slice]} fell to ${pct(fell.value)} again, and those customers got wrong addresses.`,
      trials: `A second look said the same: ${sliceName[low.slice]} at ${pct(low.value)}. Simon lost 10 minutes he needed for the batches.`,
      rollback: `The group was already on address-v17. Switching it again at ${at}, over a healthy check, cost 10 minutes.`,
      opus: "The group's messages went to Opus at twice the cost over a check that was already above the bar.",
      sonnet: "The points were set for a live check. Nothing changed, and the check was never filed.",
      pin: "A setting was rewritten over a healthy check. The reading waited 10 minutes to be filed.",
    };
    return { correct: false, minutes: route === "red" ? 25 : 10, ...(route === "red" && { stake: true }), text: text[route]! };
  }
  if (item.kind === "window-breach") {
    const sits = `${sliceName[low.slice]} sat at ${pct(low.value)} from ${at}.`;
    const text: Partial<Record<Route, string>> = {
      green: `The group stayed on ${cohort}. Overall still read ${pct(overall)}, but ${sliceName[low.slice]} sat at ${pct(low.value)} from ${at}, and those customers got wrong addresses.`,
      red: `The gate closed, but it only guards what hasn't shipped. The live group stayed on ${cohort}, ${sliceName[low.slice]} at ${pct(low.value)}.`,
      opus: `The group's messages went to Opus at twice the cost, still on ${cohort}. ${sliceName[low.slice]} stayed under 80%.`,
      sonnet: `The group stayed on Sonnet and ${cohort}. ${sits}`,
      pin: `A setting was rewritten while the ${short(cohort)} group kept running. ${sits}`,
      trials: `The tests reran while the ${short(cohort)} group stayed live. ${sits}`,
    };
    return { correct: false, minutes: 25, stake: true, text: text[route]! };
  }
  const text: Partial<Record<Route, string>> = {
    rollback: `A healthy group went back to address-v17 at ${at}. Every kind was above 80% (lowest ${pct(low.value)}).`,
    red: `The gate closed over a healthy check. The ${short(cohort)} rollout stopped for a day.`,
    opus: "The group's messages went to Opus at twice the cost over a check that was already above the bar.",
    sonnet: "The points were set for a live check. Nothing changed, and the check was never filed.",
    pin: "A setting was rewritten over a healthy check. The reading waited 10 minutes to be filed.",
    trials: "The tests reran over a healthy check. Priya's afternoon went on results nobody needed.",
  };
  return { correct: false, minutes: route === "rollback" || route === "red" ? 15 : 8, text: text[route]! };
}

function wrongWagon(item: YardItem, route: Route): Outcome<YardItem> {
  const { messages, flagged } = item.wagon!;
  if (flagged && route === "sonnet") return { correct: false, minutes: 20, stake: true,
    text: `${messages} corrections went to Sonnet: about 52 right. Nearly half those customers got the wrong address.` };
  if (flagged && route === "pin") return { correct: false, minutes: 20, stake: true, cents: wagonCents["sonnet-max"],
    text: `Sonnet at max effort got about 63 of ${messages} corrections right, for ${money(wagonCents["sonnet-max"])}. Higher effort helped, but not enough to clear 80%.` };
  if (!flagged && route === "opus") return { correct: false, minutes: 5,
    text: `${messages} routine messages went to Opus: 94 right instead of 92, for ${money(wagonCents.opus)} instead of ${money(wagonCents.sonnet)}.` };
  if (!flagged && route === "pin") return { correct: false, minutes: 5, cents: wagonCents["sonnet-max"],
    text: `${messages} routine messages went to Sonnet at max effort: 93 right instead of 92, for ${money(wagonCents["sonnet-max"])} instead of ${money(wagonCents.sonnet)}.` };
  const where: Partial<Record<Route, string>> = { green: "with no model picked", red: "behind a shut gate", trials: "at the test bench", rollback: "while the rollback lever was thrown" };
  return { correct: false, minutes: 15, text: `The batch sat in the yard ${where[route]}. ${messages} customers waited 40 minutes for a reply${flagged ? " to their correction" : ""}.` };
}

export function consequence(item: YardItem, route: Route): Outcome<YardItem> {
  if (route === correctRoute(item)) {
    const done: Record<Concept, () => string> = {
      "plated-car": () => `The bench runs ${item.car!.plate} as written. Thursday reruns exactly the same.`,
      "loose-car": () => `The bench now runs ${item.car!.plate}. Thursday's rerun tests exactly the same ${settingWord[item.car!.name]} setting.`,
      "no-spread": () => item.trial!.lucky
        ? `Back to the bench: three runs per example. ${sliceName[item.trial!.lucky.slice]} came back ${item.trial!.lucky.runs.join(" · ")}. The ${item.trial!.lucky.one} was luck.`
        : "Back to the bench: three runs, no extra settings, marked on the address. Now the results show how far they move.",
      spread: () => {
        const low = lowest(means(item.trial!.scores));
        return low.value < floor ? `The gate read them: ${sliceName[low.slice]} at ${pct(low.value)}, so ${short(item.train)} stays out and the review knows what to fix.`
          : `The gate read them: every kind at 80% or more (lowest ${sliceName[low.slice]} ${pct(low.value)}), so ${short(item.train)} can go on.`;
      },
      "slice-under": () => { const low = lowest(means(item.score!.slices)); return `The gate stayed shut: ${sliceName[low.slice]} scored ${pct(low.value)}. Every customer stays on address-v17.`; },
      "all-clear": () => `Every kind cleared 80% (${scoreLine(means(item.score!.slices))}), so ${item.train} went to every customer.`,
      "window-breach": () => `At ${item.window!.at} the group went back to address-v17. Its ${sliceWord[lowest(item.window!.slices).slice]} recover in the next check, and it stays on v17 until a new release passes the gate.`,
      "window-steady": () => item.window!.was
        ? `The group stays on address-v17. ${item.window!.was} waits for a fix and a new pass at the gate.`
        : `Every kind held above 80% at ${item.window!.at} (${scoreLine(item.window!.slices)}). The group keeps running.`,
      flagged: () => `${item.wagon!.messages} flagged corrections went to Opus: about 90 right, for ${money(wagonCents.opus)}.`,
      routine: () => `${item.wagon!.messages} routine messages went to Sonnet: about 92 right, for ${money(wagonCents.sonnet)}.`,
    };
    return { correct: true, minutes: 0, text: done[item.kind](), follow: item.next };
  }
  if (item.car) return wrongCar(item, route);
  if (item.trial) return wrongTrial(item, route);
  if (item.score) return wrongScore(item, route);
  if (item.window) return wrongWindow(item, route);
  return wrongWagon(item, route);
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

// Exam-shaped items (research/exam-realism.md §6, CCDV-F): new scenarios, not the yard's own names or numbers, so a
// right answer is the skill and not recall. Stems 60–80 words, options about 20–25 words and within a few words of each
// other, the key never the strict longest, keys spread over the letters, and every distractor a real move that fails for
// one reason. Facts as research/mission-briefs/release-yard.md §2 checks them.
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "release-yard-q-replay", concept: "loose-car", objective: "2.6",
    prompt: "A recipe app's substitution assistant suggested peanut butter to a user with a nut allergy in release run RR-212, and the current build doesn't reproduce it. Since that run the team has moved its own model alias, `kitchen-model`, to a newer model, edited the system prompt three times, changed the substitution tool's schema and rebuilt the ingredient index. They must replay RR-212 exactly, on the same input. What should every release record have stored?",
    options: [
      ["a", "The alias `kitchen-model` as the run used it, together with the median response time and token count measured for that release.", "The team has since moved its alias, so the name no longer says which model ran, and timings don't rebuild the run."],
      ["b", "The release date and a short summary of what the system prompt covered, written by the engineer who shipped that build.", "A date and a summary can't recover the exact prompt text, tool schema or index that RR-212 used."],
      ["c", "The model ID the alias resolved to, the prompt's version, the tool schema's version, the index's version and the input's ID.", "Every part that shaped RR-212 is recorded as one exact version, so the run can be rebuilt and replayed on the same input."],
      ["d", "A diff of every change merged since the previous release, so a reviewer can work backwards from today's build to that run.", "Working backwards is reconstruction, not replay: anything the diff leaves out, such as where the alias pointed, is lost."],
    ],
    correct: "c",
    explanation: "To replay a run, record every input that shapes it as an exact version: the model ID the alias resolved to, the prompt and tool schema versions, the index version and the input itself. A name that can move later, like a team's own alias, records nothing that lasts.",
  },
  {
    id: "release-yard-q-thursday", concept: "plated-car", objective: "2.6",
    prompt: "A claims-summary service records its evaluation setup as `\"model\": \"claude-sonnet-5-5\"`, `\"prompt\": \"claims-summary@main\"` and `\"eval\": \"golden/claims.jsonl\"`. A reviewer says the model line is an alias because it carries no date, and wants it replaced before Friday's rerun, which must test exactly what Monday tested. The prompt branch takes several merges a week, and the golden file is edited in place. Which change makes Friday's rerun match Monday's?",
    options: [
      ["a", "Swap the model line for a dated snapshot ID as the reviewer asks, and leave the branch and the golden file alone.", "claude-sonnet-5-5 is already a pinned snapshot; the branch and the edited file are what drift by Friday."],
      ["b", "Keep `claude-sonnet-5-5`, which is already a fixed snapshot, and record the prompt's exact version and the golden file's exact revision for Friday.", "The model ID never changes under its name; pinning the prompt and the file makes every part of the setup repeatable."],
      ["c", "Change the model line to the team's own alias, `claims-latest`, which they move to each new release, and pin only the golden file's current revision.", "A team alias moves whenever the team repoints it, so Friday may run another model, and the prompt branch still moves."],
      ["d", "Leave the three lines as written and schedule the rerun for Monday evening, before the next merge or edit can change the current files.", "It depends on timing, not on the record: any later rerun, comparison or rollback still drifts."],
    ],
    correct: "b",
    explanation: "Every Claude model ID is a pinned snapshot, including the dateless IDs used from the 4.6 generation on, such as claude-sonnet-5-5. What drifts here is the prompt branch and the edited file, so record each as one exact version and any rerun repeats the setup.",
  },
  {
    id: "release-yard-q-variance", concept: "no-spread", objective: "5.1",
    prompt: "A receipts app tags each expense with one of 14 categories using claude-sonnet-5-5. On a 300-receipt labeled set, five repeated runs disagree on the category for 21 receipts. The team wants to lower `output_config.effort` from high to medium to cut cost, and today the release check runs each receipt once at each setting and compares accuracy. Which evaluation would justify shipping medium effort?",
    options: [
      ["a", "Run the 21 unstable receipts many times at medium effort, and ship when their most common category matches the label on most of them.", "It ignores the other 279 receipts and never compares medium with high on accuracy or cost."],
      ["b", "Run each receipt once at both settings over the whole labeled set, and ship medium if its overall accuracy is no more than a point lower.", "One run per receipt can't tell a real drop from run-to-run noise, which already flips 21 receipts."],
      ["c", "Ask the model to add a confidence score to each tag, and send receipts under 0.7 to a second run at high effort.", "Nobody has checked that confidence against labels, and it adds a second call before medium effort is even measured."],
      ["d", "Run each receipt several times at both settings, and report each category's accuracy, how often the runs agree and the cost per receipt.", "Repeated trials over the labeled set separate a real change from noise, per category, next to the cost the change is meant to cut."],
    ],
    correct: "d",
    explanation: "Outputs vary between runs, so a configuration change needs repeated trials over a representative labeled set. Compare accuracy per category, agreement between runs and the cost the change is meant to cut; one run per item can't separate a real drop from noise.",
  },
  {
    id: "release-yard-q-temperature", concept: "no-spread", objective: "5.1",
    prompt: "A contract-clause classifier on claude-sonnet-5-5 sends `\"temperature\": 0` on every evaluation request, so that \"the same clause always gets the same label.\" Every request in the nightly run returns a 400 `invalid_request_error`, and the dashboard shows no scores. The team needs accuracy figures it can trust before Friday's release, without raising the evaluation budget much. What should the evaluation do next?",
    options: [
      ["a", "Drop temperature from the requests, run each clause three times on the pinned setup, and report accuracy along with how often the runs agree.", "Requests without sampling parameters are accepted, and repeated trials show how far labels move from run to run."],
      ["b", "Swap temperature for `\"top_p\": 0` so sampling stays as narrow as it can be, and keep one request per clause to hold the nightly evaluation cost down.", "claude-sonnet-5-5 returns a 400 for top_p too, so every request fails again, and one run shows no spread."],
      ["c", "Drop temperature, keep one run per clause, and accept a label only when its full reply matches the expected reply word for word.", "Exact wording fails right labels phrased differently, and one run can't show how far results move."],
      ["d", "Pin the requests to an older API version that still accepts temperature 0, so the same clause returns the same label on each run.", "Claude 4.7 and later accept only default sampling on any API version, and temperature 0 was never fully deterministic."],
    ],
    correct: "a",
    explanation: "claude-sonnet-5-5, like every Claude 4.7 and later model, returns a 400 for temperature, top_p and top_k, and on API version 2026-10-21 no model accepts them. Even where temperature 0 was accepted it was not fully deterministic, so measure run-to-run variation with repeated trials instead.",
  },
  {
    id: "release-yard-q-cutover", concept: "slice-under", objective: "2.2",
    prompt: "A helpdesk router sends each ticket to one of six queues. Candidate prompt v9 scores 93.1% on the 800-ticket golden set against v8's 93.4%, so the team calls it a tie, but tickets for the refunds queue, 6% of traffic, fall from 89% to 64%. Last quarter a similar drop reached customers before anyone noticed. What should the release process add before v9 can ship?",
    options: [
      ["a", "A higher bar on the overall golden-set score, raised from 90% to 94%, so a candidate must clearly beat the current prompt before it ships.", "v9's overall score barely moved while refunds fell; a higher overall bar can still pass a candidate that regresses one queue."],
      ["b", "A five percent canary of real tickets for each candidate, comparing complaint counts with the current prompt for a week before wider rollout.", "It finds the drop only after customers are hurt, and complaints arrive slowly; the golden set already shows the failure."],
      ["c", "A regression gate on the versioned golden set that checks each queue against its own accuracy floor, blocking v9 while refunds stay under it.", "Per-queue floors on a versioned set stop the release before customers see the refunds drop the average hides."],
      ["d", "A golden set three times as large, built by sampling more of last month's traffic, so the overall score is measured with less noise.", "More examples tighten the overall number, but refunds stay 6% of it, so the average still hides the drop."],
    ],
    correct: "c",
    explanation: "Run a versioned golden set as a regression gate and check each class on its own, not one accuracy number: a small queue can collapse while the overall score holds. Gating on per-class floors stops the release before customers see it.",
  },
  {
    id: "release-yard-q-floor", concept: "all-clear", objective: "2.2",
    prompt: "A grant-application screener's contract says no category of application may fall below 85% right. Over three runs, candidate g-14 scores research 91%, arts 88% and community 86%. The previous candidate, g-13, scored 94%, 92% and 71%, an 86% average. One engineer wants the gate at 0.9 to be safe; another wants it on the average, because community is a small category. Which gate should the release use?",
    options: [
      ["a", "Every category at 0.85 or more, which promotes g-14 with community at 86% and would have blocked g-13 on its community score.", "It encodes the contract exactly: g-14 meets it in every category, and g-13's community score fails it."],
      ["b", "Every category at 0.9 or more, a margin over the contract, so a candidate must beat the bar clearly in every category before promotion.", "It blocks g-14 at 88% and 86%, though g-14 meets the contract in every category."],
      ["c", "The average of the categories at 0.85 or more, which applies the contract's figure to one number for the whole scorecard.", "g-13 averages about 86% and would pass with community at 71%."],
      ["d", "Every category at 0.7 or more, so that a small category like community can't hold back an otherwise strong candidate by itself.", "It promotes g-13 with community under the contract's 85%."],
    ],
    correct: "a",
    explanation: "Encode the acceptance criterion exactly, per category: 85% on each. A margin above it blocks good releases, and an average or a lower floor lets a weak category through.",
  },
  {
    id: "release-yard-q-rollback", concept: "window-breach", objective: "2.2",
    prompt: "Prompt r-31 of a ride-share support assistant serves a small canary group; r-30 passed the release gate last month. Every 10 minutes a monitor reports accuracy for each request type and overall, weighted by traffic. At 14:20, lost-item requests, 8% of traffic, fell from 88% to 52% while overall read 89%, and the rollback rule `overall < 0.85 → support@latest` never fired. support@latest resolves to r-31. Which rollback rule should replace it?",
    options: [
      ["a", "`overall < 0.85 → r-30`, keeping the traffic-weighted trigger but sending the group to the last version that passed the release gate.", "The target is right, but overall stayed at 89%, so it never fires."],
      ["b", "`min(type accuracy) < 0.85 → r-30`, firing on the lowest request type and returning the group to the last version that passed.", "It fires at 14:20 and lands on a fixed version that passed the gate."],
      ["c", "`min(type accuracy) < 0.85 → support@latest`, firing on the lowest request type and moving the group to the newest published prompt.", "It fires, but support@latest is r-31 itself, so the group switches to the prompt it's already on."],
      ["d", "No automatic rule: page the on-call engineer to patch the group's prompt in place once rider complaints start coming in.", "A live patch is an untested change, and complaints arrive long after 10 minutes."],
    ],
    correct: "b",
    explanation: "Watch every request type live, because a small type can collapse while the traffic-weighted number holds. Roll back first to a fixed version that passed the gate, never to a moving name, and investigate after.",
  },
  {
    id: "release-yard-q-steady", concept: "window-steady", objective: "2.2",
    prompt: "A pharmacy refill assistant's canary group has a rollback rule, `min(type accuracy) < 0.95 → r-7`, while the release contract asks for 90% on every request type. In its first week the rule fired four times. Each time the 10-minute window showed every type between 91% and 94%, and the next windows on the candidate looked the same. Each rollback paused the rollout for a day. What should the team change?",
    options: [
      ["a", "Switch to an overall trigger, `overall < 0.95 → r-7`, so short dips in one request type no longer move the whole group back.", "An overall trigger hides a small type that really collapses, which is what a canary must catch."],
      ["b", "Keep the 0.95 trigger but require it in two windows in a row, so a single dip below 95% no longer sets off a rollback.", "Every window sat between 91% and 94%, so it still fires on a healthy group, one window later."],
      ["c", "Turn off automatic rollback and have an engineer review each window by hand, deciding on each dip whether to move the group back.", "It gives up the 10-minute response for real drops and leaves the call to whoever happens to be watching."],
      ["d", "Change the trigger to `min(type accuracy) < 0.90 → r-7`, so windows at 91–94% keep running and a real drop still rolls back.", "The rule now encodes the contract: healthy windows at 91–94% keep running, and a real drop still rolls back within 10 minutes."],
    ],
    correct: "d",
    explanation: "A rollback rule should encode the contract: switch back when any type falls below the bar the contract sets. A trigger tighter than the contract rolls back healthy releases, and an overall trigger misses a small type that fails.",
  },
  {
    id: "release-yard-q-portal", concept: "flagged", objective: "5.3",
    prompt: "A gym chain's booking assistant runs on Haiku 5.5. On a 600-request labeled set it gets 97% of routine bookings right but 68% of membership-freeze requests, which are 9% of traffic and need at least 90%. Sonnet 5.5 gets 99% and 95%, but sending it everything would exceed the monthly budget. A tested rule flags freeze requests with 96% recall. What should the next release try?",
    options: [
      ["a", "Keep every request on Haiku 5.5, since overall accuracy is above 94%, and stop reporting freeze requests as a separate slice.", "The overall number hides 68% on freezes, and dropping the slice hides it for good."],
      ["b", "Raise Haiku 5.5 to a higher effort level on every request, so the freeze requests get more reasoning without any change of model.", "Nobody has measured higher effort on freezes or its cost, and every routine booking pays for thinking it doesn't need."],
      ["c", "Send requests longer than 400 characters to Sonnet 5.5, since freeze requests usually explain more than routine bookings do.", "Length isn't the signal anyone tested: short freezes stay on Haiku, and long routine bookings pay Sonnet's price."],
      ["d", "Send the freeze requests the rule flags to Sonnet 5.5 and the rest to Haiku 5.5, tracking each type's accuracy and the cost.", "The stronger model takes only the slice that needs it, and tracking shows whether the bar, the flag and the budget hold."],
    ],
    correct: "d",
    explanation: "When the cheaper model fails one identifiable slice, route that slice to the stronger model using a validated signal, and measure each slice, the flags the rule misses and the total cost before release.",
  },
  {
    id: "release-yard-q-transit", concept: "routine", objective: "5.3",
    prompt: "A library's hold-request assistant runs on Sonnet 5.5 at its default effort, `high`, and gets 89% of renewal disputes right on a labeled set, against a 92% bar. The same set at `xhigh` effort scores 94% for about 30% more cost per message. Opus 5.5 scores 95% at about twice Sonnet's cost, and Haiku 5.5 scores 71%. Which setup should the next release try for renewal disputes?",
    options: [
      ["a", "Sonnet 5.5 at `xhigh` effort for renewal disputes, the cheapest measured setup that clears 92%, with its cost tracked after.", "The evals show xhigh clears the bar, and it costs far less than switching those messages to Opus."],
      ["b", "Opus 5.5 for renewal disputes, because it scores highest on the labeled set and leaves the most room above the bar.", "It clears the bar, but at about twice the cost of an effort change that the evals show also clears it."],
      ["c", "Haiku 5.5 at `max` effort for renewal disputes, since the smallest model at its highest effort should cost the least overall.", "Nobody has measured it: 71% at its default is far under the bar, and no eval shows max effort closing that gap."],
      ["d", "Keep Sonnet 5.5 at `high` and add a second Sonnet call that checks every renewal-dispute reply before it is sent.", "A second call costs about as much again, and nobody has measured whether the check lifts accuracy to 92%."],
    ],
    correct: "a",
    explanation: "Tuning effort is often a better lever than switching models: raise it where your evals show a gain you need, then pick the cheapest measured setup that clears the bar. Here xhigh on Sonnet clears 92% for far less than Opus.",
  },
  {
    id: "release-yard-q-length", concept: "flagged", objective: "5.3",
    prompt: "A florist's order assistant gets about 2,000 messages a day, 1,800 plain orders and 200 delivery changes, on a $9.00 daily budget. Sonnet costs $0.004 a message and gets 95% of orders and 61% of changes right; Opus costs $0.008 and gets 96% and 92%. Messages over 500 characters are 30% of orders and 40% of changes. A tested `delivery_change` flag catches 190 of the 200 changes and 20 orders. Which routing clears 85% on both kinds within budget?",
    options: [
      ["a", "Messages over 500 characters to Opus and the rest to Sonnet, since longer messages usually carry more detail, for about $10.48 a day.", "60% of changes are short and stay on Sonnet at 61%, so changes land near 73%, and $10.48 is over budget."],
      ["b", "Messages the `delivery_change` rule marks to Opus and the rest to Sonnet, using the flag the team tested, for about $8.84 a day.", "The flag sends 190 changes and 20 orders to Opus: changes about 90%, orders 95%, for $8.84."],
      ["c", "Every message to Opus, the more accurate model on both kinds, for about $16.00 a day, with the daily budget raised to match.", "It costs $16.00 a day against a fixed $9.00."],
      ["d", "Every message to Sonnet for about $8.00 a day, with an Opus retry on any delivery change a customer later reports as wrong.", "Changes stay at 61%, and the wrong delivery has already gone out when the report comes in."],
    ],
    correct: "b",
    explanation: "Send each kind of message to the cheapest model that clears its bar, using a signal you've validated. Escalating everything breaks the budget, and a proxy like length sends many hard messages to the weaker model.",
  },
  {
    id: "release-yard-q-coverage", concept: "slice-under", objective: "2.2",
    prompt: "Candidate prompt t-8 of a tax-form helper passed its release gate on eval set e5, which had wage and freelance examples only, and went live for a small group. This month the team added e6, with 40 rental-income examples taken from complaints. On e6 over three runs, t-8 scores wage 97%, freelance 95% and rental 66%. The live group's rental accuracy has dropped to 58%. The contract asks for 85% on every kind. What should happen next?",
    options: [
      ["a", "Keep t-8 live because it passed the gate on e5, and add the rental examples to the gate only for the next candidate that arrives.", "A pass on a set without rentals says nothing about rentals, and the live group is already failing them."],
      ["b", "Move the live group back to the last version that passed, then gate t-8 on e6 with rental averaged into one score with the others.", "The average is about 86%, so t-8 would pass with rental at 66%."],
      ["c", "Return the live group to the last version that passed straight away, and hold t-8 at the gate until every kind on e6 reaches 85%.", "The live kind under the bar rolls back first, and the new kind is gated like the others."],
      ["d", "Trim the rental examples in e6 until there are as many of them as wage examples, so that no single kind can skew the results.", "It removes the failure the complaints found instead of measuring it."],
    ],
    correct: "c",
    explanation: "An eval set grows with the failures production finds, and every kind is gated, new ones included. A live kind under the bar rolls back first; the candidate then has to clear every kind on the new set.",
  },
];

const ticketPeople: Record<YardItem["from"], string> = { priya: "Priya Shah", simon: "Simon Wu" };

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, YardItem>[] {
  const offsets = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], random);
  return picks.map(({ concept, returning }, index) => {
    const drawn = offsets[index % offsets.length] + Math.floor(random() * 12);
    // Day 1 meets only the notebook's one run; word-for-word marking and the rejected temperature come on later days.
    const item = itemFor(concept, number === 1 && concept === "no-spread" ? drawn - (drawn % 3) : drawn);
    return { id: `ry${number}-t${index + 1}`, concept, returning, customer: ticketPeople[item.from], line: item.line, kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, YardItem> = {
  concepts: ["plated-car", "loose-car", "slice-under", "all-clear", "no-spread", "spread", "window-breach", "window-steady", "flagged", "routine"],
  // Day 1 is a release's settings and its test results (the no-spread rerun brings a spread result back); day 2 adds the
  // release gate; day 3 the live group; day 4 Simon's batches (research/mission-briefs/release-yard.md §8).
  unlockOrder: [["plated-car", "loose-car", "no-spread"], ["slice-under", "all-clear", "spread"], ["window-breach", "window-steady"], ["flagged", "routine"]],
  easy: "plated-car",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const arrival = (item: YardItem): DayCustomer<YardItem> => ({ name: item.label, line: item.line, item });

/** A normal Tuesday in week 47: address-v18's release, its live group, two batches, and address-v23's scorecard. */
function normal(): DayCustomer<YardItem>[] {
  serial = 0;
  return [
    car("loose-car", "address-v18", "model", "default"),
    car("plated-car", "address-v18", "prompt"),
    car("loose-car", "address-v18", "eval", "file"),
    noSpread("address-v18", "notebook"),
    wagon(1, false, 900),
    monitor("address-v18", 2),
    monitor("address-v18", 3),
    wagon(2, true, 300),
    scorecard("address-v18"),
    scorecard("address-v23"),
  ].map(arrival);
}

/** Release day: address-v21 and address-v22 back through the yard on test set r14, both live groups' checks, and ten
 *  batches of messages. */
function big(): DayCustomer<YardItem>[] {
  serial = 200;
  const v21 = "address-v21", v22 = "address-v22";
  return [
    car("loose-car", v21, "model", "default"),
    car("loose-car", v21, "prompt", "latest"),
    car("loose-car", v21, "eval", "file"),
    car("plated-car", v22, "model"),
    car("plated-car", v22, "prompt"),
    car("plated-car", v22, "eval"),
    wagon(1, false, 300),
    noSpread(v21, "rejected"),
    spreadFor(v22),
    wagon(2, false, 300),
    monitor(v22, 0),
    monitor(v22, 1),
    wagon(3, false, 900),
    monitor(v22, 2),
    monitor(v22, 3),
    wagon(4, true, 300),
    monitor(v22, 4),
    monitor(v22, 5),
    wagon(5, false, 300),
    monitor(v21, 0),
    monitor(v21, 1),
    wagon(6, false, 900),
    monitor(v21, 2),
    monitor(v21, 3),
    monitor(v21, 4),
    wagon(7, false, 300),
    wagon(8, false, 300),
    scorecard(v21),
    scorecard(v22),
    wagon(9, false, 900),
    wagon(10, false, 300),
  ].map(arrival);
}

const runsText = (runs: readonly number[]) => runs.length === 1 ? `${runs[0]} of 10` : `${runs.join(" · ")} of 10 (${pct(runs.reduce((sum, value) => sum + value, 0) / (runs.length * 10))})`;

function cardLines(item: YardItem): readonly (readonly [string, string])[] {
  if (item.car) return [
    ["Setting", carLabel[item.car.name]],
    ["Reads", item.car.reads],
    ["Release", `${item.train} · every customer gets ${modelPlate} with ${lastGood}`],
    ["File", "evals/address-release.json (our eval config)"],
  ];
  if (item.trial) return [
    ["Runs per example", String(item.trial.runs)],
    ["In the request", item.trial.temperature ? "temperature: 0" : "nothing extra"],
    ["Marked right when", item.trial.exactText ? "its reply matches the expected text word for word" : "it picks the right address"],
    ...(item.trial.rejected ? [["Result", "rejected: 400 invalid_request_error (claude-sonnet-5-5 doesn't take temperature)"] as const]
      : (Object.entries(item.trial.scores) as [Slice, readonly number[]][]).map(([slice, runs]) => [sliceName[slice], runsText(runs)] as const)),
  ];
  if (item.score) {
    const values = means(item.score.slices);
    return [
      ["Test set", `${evalFile}@${item.score.revision} · 10 per kind`],
      ...(Object.entries(item.score.slices) as [Slice, readonly number[]][]).map(([slice, runs]) => [sliceName[slice], runsText(runs)] as const),
      ["Average of the kinds", pct(average(values))],
    ];
  }
  if (item.window) return [
    ["Live group on", item.window.cohort],
    ["Check", `${item.window.at}, 10 minutes`],
    ...(Object.entries(item.window.slices) as [Slice, number][]).map(([slice, value]) => [sliceName[slice], pct(value)] as const),
    ["Overall, weighted by traffic", pct(item.window.overall)],
  ];
  const { messages, flagged, chars } = item.wagon!;
  return [
    ["Messages", String(messages)],
    ["flagged_correction", String(flagged)],
    ["Length", `about ${chars} characters`],
    ["The batch's share of the budget", money(wagonShareCents(item.wagon!))],
  ];
}

export const contractPaper: ContextPaper = { title: "Release contract", tag: "policy", trusted: true,
  text: "Every kind of message in the address test set keeps at least 80% right. A result counts once each example has run three times on the exact setup, marked on the address it picked. A live group that falls under the bar on any kind goes back to the last version that passed the gate within 10 minutes. The review reruns the tests on Thursday and must get the same setup." };
export const registryPaper: ContextPaper = { title: "Registry this week", tag: "registry",
  text: "Models: claude-opus-5-5, claude-sonnet-5-5, claude-haiku-5-5. The notebook's default is claude-sonnet-5-5 until Wednesday, then claude-haiku-5-5. address@latest moves on every merge. The address test file gets a new revision on Wednesday. Every customer gets claude-sonnet-5-5 with address-v17." };
export const trialPaper: ContextPaper = { title: "Routing trial · Simon Wu", tag: "trial", trusted: true,
  text: "Sonnet: routine 92%, corrections 52%, $0.0054 a message. Sonnet at max effort: routine 93%, corrections 63%, $0.0081 a message. Opus: routine 94%, corrections 90%, $0.0108 a message. Sonnet and Opus figures are for about 1,200 tokens in and 300 out per message, at list prices. Haiku 5.5, the cheapest model, was tried first: routine 74%, under the bar, so it isn't in the routing. A day is about 1,000 messages on a $6.30 budget. The matching rule's flag catches 96 of 100 corrections and 9 routine messages; long messages (over 600 characters) are 29% of routine and 35% of corrections." };

export const releaseYard: MissionPack<Concept, YardItem, Route, Concept> = {
  id: "release-yard",
  missionId: "developer-release",
  replaces: ["developer-release"],
  track: "developer-foundations",
  place: "office",
  building: "The office",
  room: "Application release room",
  title: "Release a safer application configuration",
  objectives: ["2.2", "2.6", "5.1", "5.3"],
  // Simon runs the live checks and the batches, so he explains those; Priya the settings, the tests and the gate.
  people: { brief: priya, summary: priya, why: (concept) => concept === "flagged" || concept === "routine" || concept === "window-breach" || concept === "window-steady" ? simon : priya, setup: priya, bigDay: simon },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (item) => ({ heading: item.label, lines: cardLines(item) }),
  context: (ticket) => {
    const item = ticket.items[0];
    if (item.car) return [registryPaper, contractPaper];
    if (item.wagon) return [trialPaper];
    return [contractPaper];
  },
  copy: {
    person: "Yard arrival",
    routesLabel: "Yard controls",
    itemsLabel: "What came into the yard",
    howto: "Pick an arrival, read its plate or its numbers, then decide: test the setting as written or pin it, send results on or rerun them, open or shut the gate, keep or roll back the live group, and pick the model for each batch.",
    done: "That's today's arrivals handled. More releases tomorrow.",
    back: "Back to the yard",
    first: "Our assistant reads each customer's message and picks the delivery address. address-v18, the newest version of its instructions, passed one notebook demo but still gets corrections wrong.",
    clean: (mission) => `Mission ${mission}. Yesterday every release got the right call. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost us ${minutes} minutes of cleanup. Some of those releases are back.`,
    unlock: {
      "slice-under": "New today: scorecards reach the release gate, which checks every kind of message against 80%.",
      "window-breach": "New today: address-v18 is live for a small group, and Simon checks it every 10 minutes.",
      flagged: "New today: Simon's batches of messages. Each one needs a model to answer it.",
    },
    closingClean: "Every release got the call it deserved. That's the yard working.",
    closingSome: (minutes) => `We still owe ${minutes} minutes of cleanup, putting right what today's misses sent the wrong way. Tomorrow will tell us if it stuck.`,
    stakeLabel: "Calls that sent customers wrong addresses",
  },
  rules: {
    intro: "On release day nobody works the yard by hand. These five rules decide where every arrival goes. They start as the old yard ran them.",
    kinds: [
      { id: "plated-car", label: "A setting that names its exact version", detail: "one model ID, this release's prompt version or one test-set revision", sample: car("plated-car", "address-v18", "prompt") },
      { id: "loose-car", label: "A setting with no exact version of this release", detail: "default, @latest, another release's prompt or a file with no revision", sample: car("loose-car", "address-v18", "model", "default") },
      { id: "no-spread", label: "Results that can't show how far they move", detail: "one run, a word-for-word check, or runs rejected for temperature", sample: noSpread("address-v18", "notebook") },
      { id: "spread", label: "Results with three runs, marked on the address", detail: "three runs per example, nothing extra in the request", sample: spreadFor("address-v18") },
      { id: "slice-under", label: "A kind of message under the bar", detail: "one kind under 80% on the scorecard", sample: scorecard("address-v18") },
      { id: "all-clear", label: "Every kind of message over the bar", detail: "every kind at 80% or more", sample: scorecard("address-v22") },
      { id: "window-breach", label: "A live kind slips", detail: "a kind under 80% in a live group's check", sample: monitor("address-v18", 3, false) },
      { id: "window-steady", label: "A healthy live check", detail: "every kind at 80% or more in a live group's check", sample: monitor("address-v22", 0) },
      { id: "flagged", label: "A flagged batch", detail: "messages the matching rule flags as corrections", sample: wagon(1, true, 300) },
      { id: "routine", label: "A routine batch", detail: "messages nothing flags, short or long", sample: wagon(2, false, 900) },
    ],
    kindOf: (item) => item.kind,
  },
  day: {
    name: "Release day",
    kind: "Launch",
    brief: "Release day. address-v21 and v22 passed yesterday's gate on test set r13 and went live for small groups. Today's r14 adds PO boxes from complaints, so both come back through the yard.",
    limits: { staffMinutes: 40, spendCents: 630 },
    routeMinutes: { pin: 3, trials: 10, rollback: 10 },
    personCents: 0,
    routeCents: { opus: wagonCents.opus, sonnet: wagonCents.sonnet },
    handoffRoutes: ["rollback"],
    stakeGoal: "No release sends customers wrong addresses",
    normal,
    big,
    held: "Both releases got the call they deserved, every kind of message held live, and routing came in under $6.30. These are the yard's rules now.",
    missed: "Not yet. Each miss below names the rule that sent it the wrong way.",
    replacedName: "The old yard",
  },
  guide: {
    hand: {
      name: "The yard",
      goal: "Decide what happens to each thing that arrives. Only a release that names exact versions, so Thursday's review can rerun it, and scores 80% on every kind of message should reach customers.",
      talk: [
        { line: "Our assistant reads each customer's message and picks the delivery address. address-v18, the newest version of its instructions, passed one notebook demo but still gets corrections wrong.", reply: "What's a correction?" },
        { line: "Most messages are routine: 'send it to 4 Elm Street'. A correction fixes an address they already gave: 'sorry, it's flat 4B, not 4A'. Newer test sets add PO boxes too.", reply: "What comes into the yard?" },
        { line: "This table is our release yard. Each release is a little train, and its three cars are its settings: the model, the prompt and the test set we score it on. The bench tests them, then the release gate checks each kind of message against 80%.", reply: "And after the gate?" },
        { line: "Simon checks a small live group of real customers every 10 minutes, and sends batches of messages to a model. A good day: Thursday reruns exactly what we tested, no kind drops under 80% live, and routing stays inside $6.30.", reply: "Open the yard" },
      ],
      steps: [
        "Read what Priya or Simon says is about to happen.",
        "Read the thing in the box: the setting, the results or the check.",
        "Answer the question. Watch the yard to see where it went.",
        "Stuck? The hint shows where to look first.",
      ],
    },
    setup: {
      name: "The yard rules",
      goal: "Set the yard's five standing rules, then run a normal Tuesday and see every arrival go the right way.",
      talk: [
        { line: "On release day nobody works the yard by hand. These five rules decide where every arrival goes. They start as the old yard ran them.", reply: "Which rules are there?" },
        { line: "Exact versions, how results are measured, the release gate, switching back, and which model answers. One page each. Then we run a normal Tuesday on them and see whether anything goes the wrong way.", reply: "Show me the rules" },
      ],
      steps: [
        "Each page is one rule: exact versions, measuring results, the gate, switching back, which model answers.",
        "Pick one answer on each page, thinking back to the arrivals you handled by hand.",
        "Run a normal Tuesday on these rules.",
        "If an arrival goes the wrong way, change the rule it names and run the day again.",
      ],
    },
    bigDay: {
      name: "Release day",
      goal: "Run release day on your yard rules and meet every goal listed under “To hold the day”.",
      talk: [
        { line: "Release day. address-v21 and v22 passed yesterday's gate on test set revision 13, r13, using the old notebook setup, and went live for small groups. r13 had no PO boxes.", reply: "What changed?" },
        { line: "Today's r14 adds PO-box messages, mail to a post-office box, taken from complaints. So both releases come back through the yard. 31 arrivals, $6.30 for routing, 40 minutes of Priya's time and mine.", reply: "Show me the rules" },
      ],
      steps: [
        "Read your yard rules and the goals under “To hold the day”.",
        "Guess which limit your rules will come closest to; that starts the day.",
        "Watch the yard: the trains, the gate, the live groups and the batches.",
        "If a goal is missed, change the rule the miss names and run the day again.",
      ],
    },
  },
  scene: { stake: "bad-releases", shape: "railyard" },
};
