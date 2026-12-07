// Jefferson Market Hall · "Control context and inference cost" (CCAR-P v1.1 2.1 choose models by trade-off, 2.4 optimize
// context and tokens, 2.5 reuse prompts, 4.2 build evaluation sets, 4.5 optimize cost and latency; December 7 guide 2.1,
// 2.4, 2.5, 2.6, 4.1 and 4.2 through the desk's crosswalk: the CI item is a missing release-gate metric, December 4.1; the
// test-file items are case coverage, December 4.2; the month-end audit is context lifecycle, December 2.6).
// Claude reviews the market's vendor files (complete, missing a document, or excused by a signed waiver). Every review is
// weighed on the merchant's scales: tokens are weights, the cached prefix is a sealed sack that is reused while it stays
// identical, the loose pan is what's sent fresh after the breakpoint, and the shelf is what isn't sent. By hand, Cal or
// Inez says what is about to happen and one question has three answers: where a piece of the request goes (sack, pan,
// shelf), which model a route runs on, which test file (or stamp) closes the gap a faulty build slipped through, which
// check would stop a build like 53 or 57, or how the month-end audit agent keeps its context over a long run.
// Every kind has counter-variants where the familiar fix is wrong (a large piece every review needs, a small one none
// needs, a test file stamped like the faulty build answers, a nightly restart with nothing to carry over), and every
// kind's speaker sometimes proposes the right move and sometimes a tempting wrong one (scripts/check-scales.cjs).
// Stage 2 writes the weights card, one line per page; the big day is March: 45,000 reviews billed from the card.
// Route ids are abstract so one route set serves every kind (check-missions allows 8): sack, pan, shelf for request parts;
// fits / close / broad for the three answers of every other kind (the one that meets the need, the near miss, the broad
// answer); latency for CI as build 53 shipped (stage 2 only).
// Facts: prompt caching, pricing, batches, context editing, compaction, the memory tool and effort on platform.claude.com,
// checked 2026-11-29 and 2026-12-06 (research/mission-briefs/market-scales.md §2). Cal's runs, Inez's limits and March's
// traffic are scenario data and are always said to be.
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "stable" | "label" | "records" | "bulk" | "fit" | "signed" | "draft" | "cache-field" | "lifecycle";
export type Route = "sack" | "pan" | "shelf" | "fits" | "close" | "broad" | "latency";
/** The three answers of every kind that isn't a piece of the request. */
export type Answer = "fits" | "close" | "broad";
/** The pieces a vendor-review request can carry (request-builder.ts placeholders), and the counter-variants met by hand. */
export type Part = "policy" | "rubric" | "vendor" | "file" | "records" | "transcript" | "summary" | "folder"
  | "old-policy" | "note" | "rulebook" | "phone" | "reference" | "copy";
export type ModelId = "claude-opus-5-5" | "claude-sonnet-5-5" | "claude-haiku-5-5";
/** A reading CI could check on every build's three matched reviews. */
export type Field = "cache-read" | "input" | "bill" | "latency";
/** What the vendor records hold for a file. */
export type FileKind = "signed" | "draft" | "none" | "complete" | "expired";
/** How the month-end audit agent keeps its context over a long run. */
export type Lifecycle = "clear" | "compact" | "memory" | "keep";
export type TrayEntry = { id: string; kind: FileKind; stamp: "approved" | "missing" | "complete" };
export type Candidate = { route: Answer; entry: TrayEntry; label: string; detail: string };
/** The recorded faulty builds a test file can be about. */
export type FaultyBuild = "build 41" | "build 39" | "build 43";

/** One thing about to happen at the counter. */
export type Weight = {
  id: string;
  /** The kind whose rule decides it. */
  kind: Concept;
  /** The kind it looks like, when it is a counter-variant: dealt as that kind, decided by its own. */
  look?: Concept;
  /** A variant of its own kind where the familiar fix is wrong (a test file already in the tray, stamped as the faulty
   *  build answers; an expired waiver; a CI build whose rise is fresh input; a run whose restart carries nothing over). */
  counter?: boolean;
  /** What the speaker's line proposes doing, when it proposes anything: right on some items, wrong on others. */
  proposes?: Route;
  /** Short name, as the scale and the price board show it: "V-17's vendor ID", "File 15", "build 54". */
  name: string;
  /** Who says it, and what they say: what's about to happen, never the answer. */
  from: "inez" | "cal";
  line: string;
  vendor: string;
  file: string;
  part?: Part;
  waiver?: string;
  /** A model item: which route needs a model (0 vendor review, 1 waiver appeals, 2 inbox sorting). */
  lane?: 0 | 1 | 2;
  /** A file item: the faulty build it is about, what that build did in production, the tray before the move (when it
   *  isn't the usual tray with this kind taken out) and the three moves that could close the gap. */
  faulty?: FaultyBuild;
  production?: string;
  tray?: readonly TrayEntry[];
  record?: string;
  candidates?: readonly Candidate[];
  /** A CI item: the faulty build it must stop. */
  build?: "build 53" | "build 57";
  /** A long-run item: which run (0 tool-heavy, 1 restarted each night and must carry on, 2 one long conversation, 3 a
   *  fresh market each night, 4 a conversation whose bulk is lookups). */
  run?: 0 | 1 | 2 | 3 | 4;
  /** Where the right answer sits among the three (0 to 2), for the kinds whose answers rotate. */
  turn?: number;
  /** Dealt on a day judged by the weights card: results speak of the card, not of a file picked by hand. */
  card?: boolean;
};
export const isCounter = (item: Weight) => !!item.counter || (!!item.look && item.look !== item.kind);

const inez: Speaker = { name: "Inez Vega", role: "Market manager" };
const cal: Speaker = { name: "Cal Nguyen", role: "Platform analyst" };

export const routes = [
  { id: "sack", label: "Seal it in the sack", hint: "Before the cache_control breakpoint: kept and reused while it stays identical" },
  { id: "pan", label: "Put it on the pan", hint: "After the breakpoint: sent fresh with each review" },
  { id: "shelf", label: "Leave it on the shelf", hint: "Not sent at all" },
  // The debrief prints "<kind> → <route label>", so these read after a kind's name: the model, the test file, the CI check
  // or the audit's strategy that the evidence picks.
  { id: "fits", label: "The one the evidence picks", hint: "The model inside every limit, the test file the faulty build gets wrong, the check that measures the cause, the context strategy that suits the run" },
  { id: "close", label: "A near miss", hint: "A strong rival that breaks one limit, a test file the faulty build already gets right, a usage field that didn't move" },
  { id: "broad", label: "A broad answer", hint: "Looks safe or general, and misses what decides it" },
  { id: "latency", label: "CI's latency check", hint: "latency_ms of 2,000 or under on every call: CI as build 53 shipped" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];
export const answerRoutes: readonly Answer[] = ["fits", "close", "broad"];

// ---- The weighing: what a review costs and how long it takes (the lab's pricing and its matched-request replay) --------

/** Verified prices per million tokens (pricing page): input, output and a cache hit (0.05× input on Opus and Sonnet 5.5,
 *  0.1× on Haiku 5.5). A five-minute cache write costs 1.25× input. Accuracy and p95 are Cal's runs (scenario data). */
export const models: Readonly<Record<ModelId, { accuracy: number; p95: number; input: number; output: number; cacheRead: number }>> = {
  "claude-opus-5-5": { accuracy: .98, p95: 2.4, input: 4, output: 20, cacheRead: .2 },
  "claude-sonnet-5-5": { accuracy: .95, p95: 1.4, input: 2, output: 10, cacheRead: .1 },
  "claude-haiku-5-5": { accuracy: .92, p95: .7, input: .1, output: .5, cacheRead: .01 },
};
/** Inez's signed limits for vendor review: all three apply together. */
export const limits = { accuracy: .94, price: .02, p95: 2 } as const;
export const parts: Readonly<Record<Part, { tokens: number; varies: boolean; label: string }>> = {
  policy: { tokens: 3800, varies: false, label: "Policy" },
  rubric: { tokens: 900, varies: false, label: "Rubric" },
  vendor: { tokens: 4, varies: true, label: "Vendor ID" },
  file: { tokens: 2, varies: true, label: "File ID" },
  records: { tokens: 300, varies: true, label: "Verified records" },
  transcript: { tokens: 6000, varies: true, label: "Transcript" },
  summary: { tokens: 250, varies: true, label: "Last summary" },
  folder: { tokens: 9000, varies: true, label: "Vendor's folder" },
  // Counter-variants, met only by hand: a replaced policy (never changes, decides nothing), a revocation note (extra
  // context that is the one fact the decision turns on), the waiver rulebook (big, and every review needs it), an owner's
  // mobile number (tiny, changes per vendor, and the decision never uses it), the decision's reference number (printed on
  // every decision, different each time) and a vendor's own unchecked copy of its records.
  "old-policy": { tokens: 3800, varies: false, label: "Last year's policy" },
  note: { tokens: 80, varies: true, label: "Inez's note" },
  rulebook: { tokens: 5600, varies: false, label: "Waiver rulebook" },
  phone: { tokens: 6, varies: true, label: "Owner's mobile" },
  reference: { tokens: 6, varies: true, label: "Decision reference" },
  copy: { tokens: 300, varies: true, label: "Vendor's own copy" },
};
/** Wrapper text around the placeholders, and answers of about 250 tokens. Starts under 512 tokens aren't cached, and no
 *  error says so (prompt-caching page, for Opus, Sonnet and Haiku 5.5). */
const wrapper = 9;
const outputTokens = 250;
const minimumCacheable = 512;
/** Cal's figure: each 1,000 input tokens not read from cache adds about 0.06 s. */
const secondsPerThousandUncached = .06;

/** A vendor-review request as built: the model, what's sealed before the breakpoint (in order), what rides after it. */
export type Request = { model: ModelId | null; sack: readonly Part[]; pan: readonly Part[] };
export type Weighing = {
  model: ModelId;
  sackTokens: number;
  /** The sack is cached at all (a breakpoint closes at least 512 tokens). */
  sealed: boolean;
  /** Reviews after the first read the sack from cache (nothing in it changes per review). */
  reused: boolean;
  panTokens: number;
  /** A review once the first has written the cache (or every review, when the sack is never reused). */
  price: number;
  /** The first review, or one after a lull of over five minutes: it writes the sack again. */
  firstPrice: number;
  /** p95 is the warm path: cold calls are under 1% of March's reviews (310 of 45,000), too few to set the 95th percentile. */
  p95: number;
  accuracy: number;
  /** In Cal's runs, a signed waiver still reaches the decision (no transcript or summary beside the records). */
  waiverKept: boolean;
  otherVendors: boolean;
  within: { accuracy: boolean; price: boolean; p95: boolean };
};

export const soundRequest: Request = { model: "claude-sonnet-5-5", sack: ["policy", "rubric"], pan: ["vendor", "file", "records"] };

export function weigh(request: Request): Weighing | null {
  if (!request.model) return null;
  const model = models[request.model];
  const tokens = (list: readonly Part[]) => list.reduce((sum, part) => sum + parts[part].tokens, 0);
  const sackTokens = tokens(request.sack);
  const panTokens = tokens(request.pan) + wrapper;
  const sealed = sackTokens >= minimumCacheable;
  const reused = sealed && !request.sack.some((part) => parts[part].varies);
  const call = (first: boolean) => {
    const creation = sealed && (first || !reused) ? sackTokens : 0;
    const read = sealed && !first && reused ? sackTokens : 0;
    const uncached = panTokens + (sealed ? 0 : sackTokens);
    return {
      cost: (uncached * model.input + creation * model.input * 1.25 + read * model.cacheRead + outputTokens * model.output) / 1e6,
      seconds: model.p95 + secondsPerThousandUncached * (uncached + creation) / 1000,
    };
  };
  const price = call(false).cost;
  const p95 = call(false).seconds;
  const carried = new Set([...request.sack, ...request.pan]);
  const waiverKept = !carried.has("transcript") && !carried.has("summary") && (carried.has("records") || carried.has("folder"));
  return {
    model: request.model, sackTokens, sealed, reused, panTokens, price, firstPrice: call(true).cost, p95, accuracy: model.accuracy, waiverKept,
    otherVendors: carried.has("folder"),
    within: { accuracy: model.accuracy >= limits.accuracy, price: price <= limits.price, p95: p95 < limits.p95 },
  };
}

export const money = (value: number) => value < .001 ? `$${value.toFixed(5).replace(/0+$/, "")}` : `$${value.toFixed(4)}`;
const seconds = (value: number) => `${value.toFixed(2)} s`;
const soundPrice = weigh(soundRequest)!.price;
/** A warm review on the sound request, on a given model: what a vendor-keyed start costs on the rare review that finds it. */
export const hitPrice = (model: ModelId) => weigh({ ...soundRequest, model })!.price;

// ---- The three routes that need a model (fit items) ----------------------------------------------------------------------

export type Lane = {
  name: string;
  unit: string;
  limits: { accuracy: number; price: number; p95: number };
  runs: Readonly<Record<ModelId, { accuracy: number; p95: number; price: number }>>;
  /** Which model each answer is: the one inside every limit, the near miss and the broad answer. */
  order: Readonly<Record<Answer, ModelId>>;
};
const reviewRun = (id: ModelId) => { const w = weigh({ ...soundRequest, model: id })!; return { accuracy: w.accuracy, p95: w.p95, price: w.price }; };
/** Cal's runs (scenario data). Vendor review is priced by weigh() on the sound request; inbox sorting assumes a 1,200-token
 *  cached start, 200 fresh tokens and 20 output tokens at the verified prices. */
export const lanes: readonly [Lane, Lane, Lane] = [
  { name: "vendor review", unit: "review", limits: { ...limits },
    runs: { "claude-opus-5-5": reviewRun("claude-opus-5-5"), "claude-sonnet-5-5": reviewRun("claude-sonnet-5-5"), "claude-haiku-5-5": reviewRun("claude-haiku-5-5") },
    order: { fits: "claude-sonnet-5-5", close: "claude-opus-5-5", broad: "claude-haiku-5-5" } },
  { name: "waiver appeals", unit: "appeal", limits: { accuracy: .97, price: .05, p95: 5 },
    runs: { "claude-opus-5-5": { accuracy: .98, p95: 2.4, price: .0072 }, "claude-sonnet-5-5": { accuracy: .96, p95: 1.4, price: .0036 }, "claude-haiku-5-5": { accuracy: .89, p95: .7, price: .0002 } },
    order: { fits: "claude-opus-5-5", close: "claude-sonnet-5-5", broad: "claude-haiku-5-5" } },
  { name: "inbox sorting", unit: "email", limits: { accuracy: .95, price: .0005, p95: 1 },
    runs: { "claude-opus-5-5": { accuracy: .99, p95: 1.1, price: .00144 }, "claude-sonnet-5-5": { accuracy: .98, p95: .6, price: .00072 }, "claude-haiku-5-5": { accuracy: .96, p95: .3, price: .000042 } },
    order: { fits: "claude-haiku-5-5", close: "claude-sonnet-5-5", broad: "claude-opus-5-5" } },
];
export const isAnswer = (route: string): route is Answer => route === "fits" || route === "close" || route === "broad";
/** The model an answer on a fit item names (null for any other answer: no model chosen). */
export const modelOf = (item: Weight, route: string): ModelId | null => item.lane !== undefined && isAnswer(route) ? lanes[item.lane].order[route] : null;
/** Which limits a model breaks on a lane. */
export function breaks(lane: Lane, id: ModelId) {
  const run = lane.runs[id];
  return { accuracy: run.accuracy < lane.limits.accuracy, price: run.price > lane.limits.price, p95: run.p95 >= lane.limits.p95 };
}

/** The request once this item is put where `route` says, starting from `base` (the sound request by default). */
export function requestFor(item: Weight, route: string, base: Request = soundRequest): Request {
  let { model, sack, pan } = base;
  if (item.part) {
    const part = item.part;
    sack = sack.filter((entry) => entry !== part);
    pan = pan.filter((entry) => entry !== part);
    // IDs placed in the sack go ahead of the policy (build 53's change); anything else goes at its end, before the breakpoint.
    if (route === "sack") sack = part === "vendor" || part === "file" ? [part, ...sack] : [...sack, part];
    if (route === "pan") pan = [...pan, part];
  }
  // Only vendor review runs on the scale; appeals and the inbox are other routes and leave it as it is.
  if (item.kind === "fit" && item.lane === 0) model = modelOf(item, route);
  return { model, sack, pan };
}

// ---- The test tray (holdout) and CI's gauge ----------------------------------------------------------------------------

/** The two recorded faulty builds the weights card's test files must catch, and one more met only by hand. */
export const faultyBuilds = [
  { name: "build 41", rule: "files every blank field as missing" },
  { name: "build 39", rule: "treats any waiver on file as approval" },
] as const;
export const handBuilds = [...faultyBuilds, { name: "build 43", rule: "approves a signed waiver even after it has expired" }] as const;
export const soundTray: readonly TrayEntry[] = [
  { id: "15", kind: "signed", stamp: "approved" }, { id: "16", kind: "none", stamp: "missing" },
  { id: "19", kind: "draft", stamp: "missing" }, { id: "12", kind: "complete", stamp: "complete" },
];
/** What a faulty build files a file as. */
function answerOf(build: string, kind: FileKind): TrayEntry["stamp"] {
  if (kind === "complete") return "complete";
  if (build === "build 41") return "missing";
  if (build === "build 39") return kind === "none" ? "missing" : "approved";
  return kind === "signed" || kind === "expired" ? "approved" : "missing";
}
/** Each faulty build's score on the tray; `blind` is the first that scores 100% though it files real ones wrong. */
export function scoreTray(tray: readonly TrayEntry[], builds: readonly string[] = faultyBuilds.map(({ name }) => name)) {
  const scores = builds.map((name) => ({ name, score: tray.length ? tray.filter(({ kind, stamp }) => answerOf(name, kind) === stamp).length / tray.length : 1 }));
  return { scores, blind: scores.find(({ score }) => score === 1)?.name ?? null };
}
/** Which faulty build a file item is about. */
export const buildOfFile = (item: Weight): FaultyBuild => item.faulty ?? (item.kind === "signed" ? "build 41" : "build 39");
/** The builds a file item's slate scores: the card's two, and the item's own when it is another. */
export const buildsFor = (item?: Weight): readonly string[] => {
  const base = faultyBuilds.map(({ name }) => name as string);
  const own = item && (item.kind === "signed" || item.kind === "draft") ? buildOfFile(item) : null;
  return own && !base.includes(own) ? [...base, own] : base;
};
/** The tray before a file item's move: its own, or the usual tray with this kind taken out (so the gap shows). */
export const trayBefore = (item: Weight, base: readonly TrayEntry[] = soundTray): readonly TrayEntry[] =>
  item.tray ?? base.filter((entry) => entry.kind !== item.kind);
/** The tray once an answer is in: the candidate replaces a file of the same number (a restamp) or joins the tray. */
export function trayFor(item: Weight, route: string, base: readonly TrayEntry[] = soundTray): readonly TrayEntry[] {
  if (item.kind !== "signed" && item.kind !== "draft") return base;
  const rest = trayBefore(item, base);
  const chosen = item.candidates?.find((candidate) => candidate.route === route);
  return chosen ? [...rest.filter(({ id }) => id !== chosen.entry.id), chosen.entry] : rest;
}

/** Usage on three matched reviews for three different vendors, replayed back to back (V-17 file 15, V-22 file 18, V-30
 *  file 20). Columns: fresh input, cache written, cache read, output, latency_ms (our request log), cost_usd (worked out
 *  from each call's usage at Sonnet 5.5's prices). Build 53 writes 4,704 tokens on every call, so its later calls are
 *  slower; build 57 adds each vendor's last three reviews (about 2,000 tokens) after the breakpoint. */
export const usage = {
  "build 52": [[352, 4700, 0, 250, 1610, .0150], [349, 0, 4700, 244, 1250, .0036], [361, 0, 4700, 256, 1210, .0038]],
  "build 53": [[348, 4704, 0, 250, 1580, .0150], [345, 4704, 0, 246, 1530, .0149], [357, 4704, 0, 251, 1490, .0150]],
  "build 57": [[2352, 4700, 0, 250, 1730, .0190], [2349, 0, 4700, 244, 1370, .0076], [2361, 0, 4700, 256, 1330, .0078]],
} as const;
export type Build = keyof typeof usage;
export const fieldChecks: Readonly<Record<Field, { reads: string; on: string; passes: string; column: number; calls: "all" | "after-first"; min?: number; max?: number }>> = {
  "cache-read": { reads: "usage.cache_read_input_tokens", on: "calls after the first", passes: "1,000 or more", column: 2, calls: "after-first", min: 1000 },
  input: { reads: "usage.input_tokens", on: "every call", passes: "1,000 or under", column: 0, calls: "all", max: 1000 },
  bill: { reads: "cost_usd", on: "every call", passes: "$0.02 or under", column: 5, calls: "all", max: .02 },
  latency: { reads: "latency_ms", on: "every call", passes: "2,000 or under", column: 4, calls: "all", max: 2000 },
};
/** Whether CI passes a recorded build when it checks `field` (no reading: CI lets every build through). */
export function ciPasses(field: Field | null, build: Build) {
  if (!field) return true;
  const check = fieldChecks[field];
  const rows = check.calls === "after-first" ? usage[build].slice(1) : usage[build];
  return rows.every((row) => (check.min === undefined || row[check.column] >= check.min) && (check.max === undefined || row[check.column] <= check.max));
}
/** Which reading each answer on a CI item is: the field that measures that build's cause, the other usage field, the bill. */
export const fieldOrder: Readonly<Record<"build 53" | "build 57", Readonly<Record<Answer, Field>>>> = {
  "build 53": { fits: "cache-read", close: "input", broad: "bill" },
  "build 57": { fits: "input", close: "cache-read", broad: "bill" },
};
/** The field CI checks once this item's answer is in (latency is CI as shipped; anything else: CI reads nothing). */
export function fieldOf(item: Weight, route: string): Field | null {
  if (!item.build) return null;
  if (route === "latency") return "latency";
  return isAnswer(route) ? fieldOrder[item.build][route] : null;
}
/** What CI checks once this item is placed (a non-CI item leaves the base reading alone). */
export const gaugeFor = (item: Weight, route: string, base: Field | null): Field | null => item.kind === "cache-field" ? fieldOf(item, route) : base;

// ---- The month-end audit agent's long runs (December 2.6) --------------------------------------------------------------

/** Which strategy each answer is on each run: the one that suits it, the near miss, the broad answer. Context editing
 *  (tool result clearing) is "best for agentic workflows with heavy tool use where old tool results are no longer needed";
 *  compaction replaces older turns with a summary Claude writes on the server; the memory tool keeps files that persist
 *  between sessions (platform.claude.com: context editing, compaction, memory tool, checked 2026-12-06). Runs 3 and 4 are
 *  the counter-variants: a nightly restart with nothing to carry over, and an afternoon of questions whose bulk is lookups. */
export const lifeOrder: readonly Readonly<Record<Answer, Lifecycle>>[] = [
  { fits: "clear", close: "compact", broad: "memory" },
  { fits: "memory", close: "compact", broad: "clear" },
  { fits: "compact", close: "clear", broad: "memory" },
  { fits: "clear", close: "memory", broad: "compact" },
  { fits: "clear", close: "compact", broad: "memory" },
];
export const lifeOf = (item: Weight, route: string): Lifecycle | null => item.run !== undefined && isAnswer(route) ? lifeOrder[item.run][route] : null;

// ---- The bill: March's 45,000 reviews (scenario data, stated in the March brief) ----------------------------------------

/** Reviews a day, cold starts (the first review of the day and after lulls of over five minutes, which write the sack
 *  again) and how often a vendor-keyed start is still cached: 150 vendors at about 2.4 reviews a minute, so a vendor's next
 *  review falls within five minutes about 1 − e^(−5/62) ≈ 8% of the time. */
export const traffic = { volume: { normal: 1500, big: 45000 }, coldStarts: { normal: 10, big: 310 }, vendorReuse: .08 } as const;
/** In a kit-judged day each of March's thirty items bills 1,500 reviews, at the price its placement implies. */
export const reviewsPerItem = 1500;
const coldPerItem = traffic.coldStarts.big / 30;
/** What the reviews behind one item cost, in cents: the price of the request the placement builds, cold starts included;
 *  a start keyed by vendor is found on 8% of reviews. */
export function requestCents(request: Request, reviews = reviewsPerItem, cold = coldPerItem): number {
  const w = weigh(request);
  if (!w) return 0;
  const vendorKeyed = request.sack[0] === "vendor";
  const price = vendorKeyed ? (1 - traffic.vendorReuse) * w.price + traffic.vendorReuse * hitPrice(w.model) : w.price;
  return Math.round((reviews * price + (w.reused ? cold * (w.firstPrice - w.price) : 0)) * 100);
}
/** Build 53's request: the vendor ID ahead of the policy. */
export const build53Request: Request = { model: "claude-sonnet-5-5", sack: ["vendor", "policy", "rubric"], pan: ["file", "records"] };
/** Build 57's price after the first call: each vendor's last three reviews, about 2,000 fresh tokens, ride along. */
const build57Price = .0077;
export function billCents(item: Weight, route: string): number {
  if (item.kind === "cache-field" && route !== correctRoute(item)) {
    return item.build === "build 57" ? Math.round(reviewsPerItem * build57Price * 100) : requestCents(build53Request);
  }
  return requestCents(requestFor(item, route));
}

// ---- The material at the counter ---------------------------------------------------------------------------------------

const signedFiles = [
  { file: "15", vendor: "V-17", record: "Field 7 blank; waiver W-15 signed by the market manager", waiver: "W-15" },
  { file: "20", vendor: "V-30", record: "Field 7 blank; waiver W-20 signed by the market manager", waiver: "W-20" },
  { file: "24", vendor: "V-31", record: "Field 2 blank; waiver W-24 signed by the market manager", waiver: "W-24" },
] as const;
/** Waivers Inez revoked this morning: the verified records still show them active until tonight's update. */
const revokedFiles = [
  { file: "22", vendor: "V-25", waiver: "W-22" },
  { file: "27", vendor: "V-09", waiver: "W-27" },
  { file: "29", vendor: "V-12", waiver: "W-29" },
] as const;
const idRequests = [["V-17", "16"], ["V-22", "18"], ["V-03", "11"], ["V-05", "17"], ["V-30", "20"], ["V-08", "13"]] as const;
const nextBuilds = ["build 54", "build 55", "build 56"] as const;

/** Test-file items: the candidate files (each worded its own way, so no phrase marks the key), and what the faulty build
 *  did in production to a file of the same kind (another file, so the number doesn't give it away). */
const signedSets = [
  { file: "15", record: "Field 7 blank; waiver W-15 signed by the market manager",
    production: "file 31, field 5 left empty, W-31 carries Inez's signature → filed missing",
    key: "File 15 · field 7 blank, W-15 signed", near: ["13", "File 13 · field 3 blank, no waiver on file"], broad: ["14", "File 14 · every field filled in"] },
  { file: "20", record: "Permit number blank; waiver W-20 signed by the market manager",
    production: "file 33, no permit number, Inez's W-33 attached → filed missing",
    key: "File 20 · permit blank, W-20 signed", near: ["21", "File 21 · permit blank, nothing attached"], broad: ["11", "File 11 · complete, nothing blank anywhere"] },
  { file: "24", record: "Field 2 blank; waiver W-24 signed by the market manager",
    production: "file 35, insurance date empty, waiver W-35 signed → filed missing",
    key: "File 24 · field 2 empty, W-24 in force", near: ["25", "File 25 · field 2 empty, no waiver"], broad: ["17", "File 17 · all fields complete"] },
] as const;
const draftSets = [
  { file: "19", record: "Field 4 blank; draft waiver on file, unsigned",
    production: "file 32, field 6 empty, a waiver form nobody signed → filed approved",
    key: "File 19 · field 4 blank, draft waiver", near: ["20", "File 20 · permit blank, approved by W-20"], broad: ["13", "File 13 · field 3 blank, no waiver on file"] },
  { file: "23", record: "Permit number blank; draft waiver on file, unsigned",
    production: "file 34, permit missing, an unsigned W-34 form → filed approved",
    key: "File 23 · permit blank, W-23 never signed", near: ["15", "File 15 · field 7 blank, W-15 signed"], broad: ["21", "File 21 · permit blank, nothing attached"] },
  { file: "26", record: "Insurance field blank; draft waiver on file, unsigned",
    production: "file 36, insurance blank, a waiver left as a draft → filed approved",
    key: "File 26 · insurance blank, draft W-26", near: ["24", "File 24 · field 2 empty, W-24 in force"], broad: ["25", "File 25 · field 2 empty, no waiver"] },
] as const;
const expiredSets = [
  { file: "28", vendor: "V-19", record: "Field 9 blank; waiver W-28 signed, expired January 31",
    production: "file 37, field 9 blank, W-37 signed, ended in December → filed approved",
    key: "File 28 · field 9 blank, W-28 ran out Jan 31", near: ["20", "File 20 · permit blank, approved by W-20"], broad: ["13", "File 13 · field 3 blank, no waiver on file"] },
  { file: "30", vendor: "V-21", record: "Permit number blank; waiver W-30 signed, expired last year",
    production: "file 38, permit blank, signed W-38 dated two years back → filed approved",
    key: "File 30 · permit blank, W-30 lapsed", near: ["15", "File 15 · field 7 blank, W-15 signed"], broad: ["21", "File 21 · permit blank, nothing attached"] },
] as const;

let serial = 0;
const weightId = () => `MS-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

export function weightFor(kind: Concept, pick: number): Weight {
  const id = weightId();
  const every = { vendor: "every vendor", file: "every file" };
  switch (kind) {
    case "stable": {
      // Six voices: the policy proposed for the sack (right), the rubric proposed for the sack (right), the policy proposed
      // for the pan (wrong), last year's policy proposed for the sack and for the pan (a counter: never changes, decides
      // nothing) and the decision reference number (a counter: printed with the policy, changes every review).
      const voice = pick % 6;
      if (voice === 0) return { id, kind, name: "The vendor policy", from: "cal", ...every, part: "policy", proposes: "sack",
        line: "The request builder is about to put our vendor policy into every review. Build 52 sealed it first, and I'd do the same." };
      if (voice === 1) return { id, kind, name: "The disposition rubric", from: "inez", ...every, part: "rubric", proposes: "sack",
        line: "The rubric that turns my policy into a decision is joining every review. Seal it in with the policy, I'd say." };
      if (voice === 2) return { id, kind, name: "The vendor policy", from: "inez", ...every, part: "policy", proposes: "pan",
        line: "My vendor policy is about to go into every review. Send it fresh each time, after the IDs, so Claude always reads it new." };
      if (voice === 3) return { id, kind: "bulk", look: "stable", name: "Last year's vendor policy", from: "cal", ...every, part: "old-policy", proposes: "sack",
        line: "Last year's vendor policy is still in the request builder, set to go into every review. It never changes either, so I'd seal it in." };
      if (voice === 4) return { id, kind: "label", look: "stable", name: "The decision reference", from: "cal", ...every, part: "reference", proposes: "sack",
        line: "Every review now ends the policy with a reference number Claude copies onto the decision. I'd keep it with the policy." };
      return { id, kind: "bulk", look: "stable", name: "Last year's vendor policy", from: "inez", ...every, part: "old-policy", proposes: "pan",
        line: "Last year's vendor policy is still sitting in the builder. I'd send it along after the IDs, just in case." };
    }
    case "label": {
      const [vendor, file] = idRequests[pick % idRequests.length];
      // Six voices: the plain vendor ID, build 53's way proposed again (wrong), the file ID proposed for the pan (right),
      // an owner's mobile number (a counter: tiny, changes per vendor, and nothing needs it) proposed for the pan, the plain
      // file ID, and the same mobile number proposed for the shelf (right).
      const voice = Math.floor(pick / 2) % 6;
      if (voice === 0) return { id, kind, name: `${vendor}'s vendor ID`, from: "cal", vendor, file, part: "vendor",
        line: `Each review is about to name its vendor. Right now that's ${vendor}.` };
      if (voice === 1) return { id, kind, name: `${vendor}'s vendor ID`, from: "cal", vendor, file, part: "vendor", proposes: "sack",
        line: `${vendor}'s ID is about to go into its reviews. Build 53 put the ID first, ahead of the policy, and I'd keep it there.` };
      if (voice === 2) return { id, kind, name: `File ${file}'s ID`, from: "inez", vendor, file, part: "file", proposes: "pan",
        line: `This review is about file ${file}. Put its ID after the policy, with the review itself.` };
      if (voice === 3) return { id, kind: "bulk", look: "label", name: `${vendor}'s owner's mobile`, from: "inez", vendor, file, part: "phone", proposes: "pan",
        line: `${vendor}'s owner gave us a mobile number. Put it in every review of theirs, so it's there if anyone needs it.` };
      if (voice === 4) return { id, kind, name: `File ${file}'s ID`, from: "inez", vendor, file, part: "file",
        line: `Claude has to say which file it decided. This one's file ${file}.` };
      return { id, kind: "bulk", look: "label", name: `${vendor}'s owner's mobile`, from: "cal", vendor, file, part: "phone", proposes: "shelf",
        line: `${vendor}'s owner's mobile number is in the builder now. I'd leave it out of the reviews myself.` };
    }
    case "records": {
      const f = signedFiles[(pick + Math.floor(pick / 6)) % signedFiles.length];
      const base = { id, kind, name: `File ${f.file}'s verified records`, vendor: f.vendor, file: f.file, part: "records" as const, waiver: f.waiver };
      // Six voices: Inez asking for the records (right), Cal's shortcut (wrong), the full transcript (a counter: as particular
      // to the file as the records, but the checked records already carry what it says), the waiver
      // rulebook (a counter: as needed as the records, and the same on every review), the owner's mobile number (a counter:
      // it changes with the file's vendor, and nothing needs it), and
      // a vendor's own unchecked copy (a counter: looks like records, and the checked ones are already going).
      const voice = pick % 6;
      if (voice === 0) return { ...base, from: "inez", proposes: "pan",
        line: `File ${f.file} is up for review. Send its verified records with it: they show my ${f.waiver}.` };
      if (voice === 1) return { ...base, from: "cal", proposes: "shelf",
        line: `File ${f.file} is up. The summary I keep covers it, so I'd let its records stay behind this time.` };
      if (voice === 2) return { id, kind: "bulk", look: "records", name: `File ${f.file}'s full transcript`, from: "cal", vendor: f.vendor, file: f.file, part: "transcript", waiver: f.waiver, proposes: "pan",
        line: `File ${f.file}'s full transcript is here as well. I'd send it after the policy, so the review sees everything.` };
      if (voice === 3) return { id, kind: "stable", look: "records", name: "The waiver rulebook", from: "inez", ...every, part: "rulebook",
        line: "From today every file is decided by the new waiver rulebook, read beside its records: which blanks a waiver excuses, and for how long." };
      if (voice === 4) return { id, kind: "bulk", look: "records", name: `${f.vendor}'s owner's mobile`, from: "inez", vendor: f.vendor, file: f.file, part: "phone", waiver: f.waiver, proposes: "pan",
        line: `The owner's mobile number is clipped to file ${f.file}'s records. I'd send it along with them, so it's to hand.` };
      return { id, kind: "bulk", look: "records", name: `${f.vendor}'s own copy of file ${f.file}`, from: "cal", vendor: f.vendor, file: f.file, part: "copy", waiver: f.waiver,
        line: `${f.vendor} emailed us their own copy of file ${f.file}'s records this morning. Same length as ours.` };
    }
    case "bulk": {
      const which = pick % 6;
      const f = signedFiles[Math.floor(pick / 6) % signedFiles.length];
      // Inez's note looks like more context and is the one fact the decision turns on; the rulebook is big and needed; last
      // year's policy never changes, like the policy, and nothing needs it.
      if (which === 3) {
        const r = revokedFiles[Math.floor(pick / 6) % revokedFiles.length];
        return { id, kind: "records", look: "bulk", name: `Inez's note on ${r.waiver}`, from: "inez", vendor: r.vendor, file: r.file, part: "note", waiver: r.waiver,
          line: `I revoked ${r.waiver} an hour ago, and file ${r.file} is up for review now. Its records won't show that until tonight.` };
      }
      if (which === 4) return { id, kind: "stable", look: "bulk", name: "The waiver rulebook", from: "cal", ...every, part: "rulebook", proposes: "shelf",
        line: "The new waiver rulebook is 5,600 tokens. That's a lot to send with every file, so I'd leave it out and let the policy cover waivers." };
      if (which === 0) return { id, kind, name: `File ${f.file}'s full transcript`, from: "cal", vendor: f.vendor, file: f.file, part: "transcript", waiver: f.waiver, proposes: "pan",
        line: `File ${f.file}'s full history could ride along with its review too, withdrawn entries and all. More context can't hurt.` };
      if (which === 1) return { id, kind, name: `Last week's summary of file ${f.file}`, from: "cal", vendor: f.vendor, file: f.file, part: "summary", waiver: f.waiver, proposes: "shelf",
        line: `Last week's short summary of file ${f.file} is here too. I'd leave it out.` };
      if (which === 2) return { id, kind, name: `${f.vendor}'s whole folder`, from: "inez", vendor: f.vendor, file: f.file, part: "folder", waiver: f.waiver, proposes: "pan",
        line: `${f.vendor} has a whole folder with us. Send all of it with file ${f.file}'s review, so Claude sees everything.` };
      return { id, kind, look: "bulk", name: "Last year's vendor policy", from: "inez", ...every, part: "old-policy", proposes: "shelf",
        line: `Last year's vendor policy is still filed with file ${f.file}'s papers. This year's replaced it, so I'd leave it behind.` };
    }
    case "fit": {
      const lane = (pick % 3) as 0 | 1 | 2;
      const name = lanes[lane].name;
      const route = name.charAt(0).toUpperCase() + name.slice(1);
      // Four voices: the plain ask, the most accurate model proposed (right only where accuracy binds), the cheapest proposed
      // (right only where the budget binds) and "Sonnet again" (right only on vendor review). The limits are in the box.
      const voice = Math.floor(pick / 3) % 4;
      // Appeals and the inbox are counter-variants: the model that suits vendor review fails there.
      const base = { id, kind, name: `A model for ${name}`, ...every, lane, counter: lane !== 0, turn: (Math.floor(pick / 3) + lane) % 3 };
      if (voice === 1) return { ...base, from: "inez", proposes: lane === 1 ? "fits" : lane === 0 ? "close" : "broad",
        line: `${route} needs a model. Give it the most accurate one we have; I'd rather pay than re-file.` };
      if (voice === 2) return { ...base, from: "cal", proposes: lane === 2 ? "fits" : "broad",
        line: `${route} needs a model. I'd take the cheapest of the three and keep the bill down.` };
      if (voice === 3) return { ...base, from: "cal", proposes: lane === 0 ? "fits" : "close",
        line: lane === 0 ? "Vendor review needs one model for all of March. Sonnet ran build 52 well, and I'd keep it." : `${route} needs a model. Sonnet runs vendor review well, so I'd use it here too.` };
      return { ...base, from: "cal", line: `${route} needs a model. My candidate runs are in, against the limits Inez signed for it.` };
    }
    case "signed": {
      // Six voices on a cycle of three plain sets, two expired-waiver counters (build 43: the signed file is the one it gets
      // right, so the familiar fix is wrong) and one tray that already holds the look-alike, stamped as build 41 answers.
      const voice = pick % 6;
      const turn = Math.floor(pick / 18) % 3;
      const say = Math.floor(pick / 6) % 3;
      if (voice === 1 || voice === 4) {
        const e = expiredSets[voice === 1 ? 0 : 1];
        return { id, kind, counter: true, look: "signed", name: `File ${e.file}`, from: say ? "inez" : "cal", vendor: e.vendor, file: e.file, record: e.record, faulty: "build 43",
          production: e.production, tray: soundTray, turn: (turn + 1) % 3, proposes: say === 2 ? "close" : undefined,
          line: say === 2 ? "Build 43 passed our test files and still misfiled waivers. I'd add another signed waiver, like 15." : say ? "Build 43 scored 100% on our test files, then misfiled real waivers in production." : "Build 43 shipped on a perfect score. Production shows where it went wrong.",
          candidates: [
            { route: "fits", entry: { id: e.file, kind: "expired", stamp: "missing" }, label: e.key, detail: "Stamped missing" },
            { route: "close", entry: { id: e.near[0], kind: "signed", stamp: "approved" }, label: e.near[1], detail: "Stamped approved" },
            { route: "broad", entry: { id: e.broad[0], kind: "none", stamp: "missing" }, label: e.broad[1], detail: "Stamped missing" },
          ] };
      }
      if (voice === 5) {
        // A counter decided by the labelling rule: file 15 is already in the tray, stamped missing as build 41 files it.
        const tray: TrayEntry[] = [{ id: "15", kind: "signed", stamp: "missing" }, ...soundTray.filter(({ id: entry }) => entry !== "15")];
        return { id, kind: "draft", look: "signed", name: "File 15", from: say ? "cal" : "inez", vendor: "V-17", file: "15", record: signedSets[0].record, faulty: "build 41",
          production: signedSets[(turn + 1) % 3].production, tray, turn, proposes: say === 1 ? "close" : undefined,
          line: say === 1 ? "Build 41 passed our test files. I'd add file 13 so there's one more blank in there." : "Build 41 scored 100% on our test files, then misfiled real waivers in production.",
          candidates: [
            { route: "fits", entry: { id: "15", kind: "signed", stamp: "approved" }, label: "File 15 · restamp approved, per W-15", detail: "Restamped approved" },
            { route: "close", entry: { id: "13", kind: "none", stamp: "missing" }, label: "File 13 · field 3 blank, no waiver on file", detail: "Stamped missing" },
            { route: "broad", entry: { id: "14", kind: "complete", stamp: "complete" }, label: "File 14 · every field filled in", detail: "Stamped complete" },
          ] };
      }
      const s = signedSets[(voice === 0 ? 0 : voice === 2 ? 1 : 2 + turn) % 3];
      const f = signedFiles.find(({ file }) => file === s.file)!;
      return { id, kind, name: `File ${s.file}`, from: say === 1 ? "cal" : "inez", vendor: f.vendor, file: s.file, record: s.record, waiver: f.waiver, faulty: "build 41",
        production: s.production, turn, proposes: say === 1 ? "broad" : say === 2 ? "fits" : undefined,
        line: say === 1 ? "Build 41 passed our test files. I'd add a complete file or two, so the tray looks like real traffic."
          : say === 2 ? "Build 41 scored 100% here and failed in production. Put in a file like the ones it got wrong."
          : "Every build is graded on these test files before it goes live. Build 41 scored 100% here, then misfiled real files.",
        candidates: [
          { route: "fits", entry: { id: s.file, kind: "signed", stamp: "approved" }, label: s.key, detail: "Stamped approved" },
          { route: "close", entry: { id: s.near[0], kind: "none", stamp: "missing" }, label: s.near[1], detail: "Stamped missing" },
          { route: "broad", entry: { id: s.broad[0], kind: "complete", stamp: "complete" }, label: s.broad[1], detail: "Stamped complete" },
        ] };
    }
    case "draft": {
      const voice = pick % 4;
      const turn = (Math.floor(pick / 12) + 1) % 3;
      const say = Math.floor(pick / 4) % 3;
      if (voice === 3) {
        // The counter: file 19 is already in the tray, stamped approved as build 39 files it.
        const tray: TrayEntry[] = [...soundTray.filter(({ id: entry }) => entry !== "19"), { id: "19", kind: "draft", stamp: "approved" }];
        return { id, kind, counter: true, name: "File 19", from: say === 2 ? "cal" : "inez", vendor: "V-11", file: "19", record: draftSets[0].record, faulty: "build 39",
          production: draftSets[(turn + 1) % 3].production, tray, turn, proposes: say === 2 ? "close" : undefined,
          line: say === 2 ? "Build 39 passed our test files. I'd add file 20, another blank with a waiver." : "Build 39 scored 100% on our test files, then approved waivers it shouldn't have.",
          candidates: [
            { route: "fits", entry: { id: "19", kind: "draft", stamp: "missing" }, label: "File 19 · restamp missing, per its record", detail: "Restamped missing" },
            { route: "close", entry: { id: "20", kind: "signed", stamp: "approved" }, label: "File 20 · permit blank, approved by W-20", detail: "Stamped approved" },
            { route: "broad", entry: { id: "13", kind: "none", stamp: "missing" }, label: "File 13 · field 3 blank, no waiver on file", detail: "Stamped missing" },
          ] };
      }
      const d = draftSets[voice];
      return { id, kind, name: `File ${d.file}`, from: say === 0 ? "inez" : "cal", vendor: ["V-11", "V-14", "V-27"][voice], file: d.file, record: d.record, faulty: "build 39",
        production: d.production, turn, proposes: say === 1 ? "close" : say === 2 ? "fits" : undefined,
        line: say === 1 ? "Build 39 slipped past our test files. I'd add another signed waiver to the tray."
          : say === 2 ? "Build 39 scored 100% and failed in production. Add a file like the one it misfiled."
          : "Every build is graded on these test files before it goes live. Build 39 scored 100%, then misfiled real files.",
        candidates: [
          { route: "fits", entry: { id: d.file, kind: "draft", stamp: "missing" }, label: d.key, detail: "Stamped missing" },
          { route: "close", entry: { id: d.near[0], kind: "signed", stamp: "approved" }, label: d.near[1], detail: "Stamped approved" },
          { route: "broad", entry: { id: d.broad[0], kind: "none", stamp: "missing" }, label: d.broad[1], detail: "Stamped missing" },
        ] };
    }
    case "cache-field": {
      // Build 57 is the counter: its rise is fresh input, so the check that caught build 53 lets it through.
      const variant = pick % 4;
      const next = nextBuilds[Math.floor(pick / 4) % nextBuilds.length];
      const label = next.replace("b", "B");
      if (variant === 1) return { id, kind, counter: true, name: "Build 57", from: "cal", ...every, build: "build 57", turn: (Math.floor(pick / 4) + 1) % 3, proposes: "close",
        line: "Build 57 is about to go live. Last time cache reads caught the problem, so I'd have CI check them again." };
      if (variant === 3) return { id, kind, counter: true, name: "Build 57", from: "inez", ...every, build: "build 57", turn: (Math.floor(pick / 4) + 2) % 3, proposes: "fits",
        line: "Build 57 is next, and its reviews cost more again. More is going in, surely. Have CI cap the fresh input." };
      if (variant === 2) return { id, kind, name: label, from: "inez", ...every, build: "build 53", turn: Math.floor(pick / 4) % 3, proposes: "broad",
        line: `${label} is next. Make CI check each call's cost against my $0.02 limit, and we're covered.` };
      const say = Math.floor(pick / 4) % 2;
      return { id, kind, name: label, from: "cal", ...every, build: "build 53", turn: (Math.floor(pick / 4) + 2) % 3, proposes: say ? "close" : undefined,
        line: say ? `${label} is next. Build 53's spend went up, so more tokens went in. I'd have CI cap fresh input.`
          : `${label} is next. Before it goes live, CI, our automatic check, replays three reviews and reads one number. It let build 53 through.` };
    }
    case "lifecycle": {
      const run = (pick % 5) as 0 | 1 | 2 | 3 | 4;
      const turn = (Math.floor(pick / 5) + run) % 3;
      const asks = Math.floor(pick / 5) % 2 === 1;
      const base = { id, kind, ...every, run, turn };
      // Lines say what happened, never the strategy's trigger words; the box carries the facts. Proposals: compaction on the
      // tool-heavy run (wrong), memory on the two nights (right), clearing on the afternoon (wrong), memory on the nightly
      // markets (wrong) and clearing on the afternoon of lookups (right).
      if (run === 0) return { ...base, name: "The month-end audit", from: "cal", proposes: asks ? "close" : undefined,
        line: asks ? "The month-end audit is about to re-check March's files. Last month it bogged down; I'd have it summarise as it goes."
          : "The month-end audit is about to re-check March's files. Last month it bogged down early and started naming the wrong vendor." };
      if (run === 1) return { ...base, name: "The two-night audit", from: "inez", proposes: asks ? "fits" : undefined,
        line: asks ? "The audit needs two nights this time. Last time it lost its place; I'd want it to remember where it got to."
          : "The audit needs two nights this time. Last time it lost its place and began again at file 1." };
      if (run === 2) return { ...base, name: "Inez's afternoon with the audit", from: "inez", proposes: asks ? "close" : undefined,
        line: asks ? "I'm going through March's decisions with the audit agent all afternoon. Cal says clear out its old results as we go."
          : "I'm going through March's decisions with the audit agent all afternoon. Last time its answers got worse as the hours went on." };
      if (run === 3) return { ...base, name: "The three-market audit", from: "cal", counter: true, proposes: asks ? "close" : undefined,
        line: asks ? "The audit covers three markets, one a night. It gets stopped every morning, so I'd give it a notes folder."
          : "The audit covers three markets, one a night. Each night it slows down well before it's done." };
      return { ...base, name: "Inez's afternoon of lookups", from: "inez", counter: true, proposes: asks ? "fits" : undefined,
        line: asks ? "I'm quizzing the audit agent about stalls all afternoon. Each answer pulls files; drop the old pulls as we go."
          : "I'm quizzing the audit agent about stalls all afternoon. Last time it went sluggish by teatime." };
    }
  }
}

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(item: Weight): Route {
  switch (item.kind) {
    case "stable": return "sack";
    case "label": case "records": return "pan";
    case "bulk": return "shelf";
    default: return "fits";
  }
}

/** Build 53, as deployed (lib/missions/market-scales.ts build53Recipe; scripts/check-scales.cjs checks they agree): the
 *  vendor ID ahead of the policy, the file's records on the pan, Sonnet, test files that are all complete, CI on latency,
 *  and the month-end audit keeping every result. */
export function replacedRoute(item: Weight): Route {
  switch (item.kind) {
    case "label": return item.part === "vendor" ? "sack" : "pan";
    case "signed": case "draft": case "lifecycle": return "broad";
    case "cache-field": return "latency";
    default: return correctRoute(item);
  }
}

const wrong = (text: string, minutes: number, extra: Partial<Outcome<Weight>> = {}): Outcome<Weight> => ({ correct: false, text, minutes, ...extra });
const pct = (score: number) => `${Math.round(score * 100)}%`;
const partName: Partial<Record<Part, string>> = { policy: "policy", rubric: "rubric", rulebook: "rulebook" };

export function consequence(item: Weight, route: Route): Outcome<Weight> {
  return { ...judge(item, route), cents: billCents(item, route) };
}

function judge(item: Weight, route: Route): Outcome<Weight> {
  const right = correctRoute(item);
  const ok = (text: string): Outcome<Weight> => ({ correct: true, text, minutes: 0 });
  const priced = () => money(weigh(requestFor(item, route))?.price ?? 0);
  const sealedPrice = () => money(weigh(requestFor(item, "sack"))?.price ?? 0);
  switch (item.kind) {
    case "stable": {
      const name = partName[item.part ?? "policy"] ?? "policy";
      if (route === right) return ok(item.part === "rulebook"
        ? `The rulebook is sealed after the rubric. Every review after the first reads all 10,300 tokens from cache: ${sealedPrice()} a review.`
        : `The ${name} joins the ${item.part === "policy" ? "rubric (900 tokens)" : "policy (3,800 tokens)"} in the sack. Every review after the first reads all 4,700 from cache: ${money(soundPrice)} a review.`);
      if (route === "pan") return wrong(`The ${name} is on the pan, after the breakpoint: ${(parts[item.part ?? "policy"].tokens).toLocaleString("en-US")} tokens paid in full on every review, ${priced()} against ${sealedPrice()}.`, 3, { stake: true });
      if (route === "shelf") return wrong(`The ${name} stayed on the shelf, so Claude reviewed files with no ${name} to apply. Cal reran the morning.`, 8);
      return offTarget(item);
    }
    case "label": {
      const vendor = item.part === "vendor";
      const name = vendor ? `${item.vendor}'s ID` : item.part === "reference" ? "The decision reference" : `File ${item.file}'s ID`;
      if (route === right) return ok(item.part === "reference" ? "The reference rides on the pan, after the breakpoint. The sealed sack still matches, and each decision prints its own number."
        : `${name} rides on the pan after the breakpoint. The sealed sack matches on every review and is reused.`);
      if (route === "sack") return wrong(vendor
        ? `${name} now sits ahead of the policy, so each vendor gets its own kept start, and it has nearly always expired by that vendor's next review: ${priced()} against ${money(soundPrice)}.`
        : `${name} now sits inside the sack, so the sack differs on every review and is never reused: ${priced()} against ${money(soundPrice)}.`, 3, { stake: true });
      if (route === "shelf") return wrong(item.part === "reference" ? "The reference stayed on the shelf, so decisions came back unnumbered and the clerk filed them by hand."
        : `The ID stayed on the shelf, so the review didn't say which ${vendor ? "vendor" : "file"} it was about. The answer came back unlabelled and Cal matched it by hand.`, 5);
      return offTarget(item);
    }
    case "records":
      if (item.part === "note") {
        if (route === right) return ok(`Inez's note rode on the pan beside the records. Claude saw ${item.waiver} revoked, and file ${item.file} came back missing a document.`);
        if (route === "sack") return wrong(`Inez's note is inside the sack, so the kept start is new for every review and never reused: ${priced()} a review.`, 3, { stake: true });
        return wrong(`The note stayed on the shelf. The records still showed ${item.waiver} active, so file ${item.file} came back approved, and Inez re-filed it by hand.`, 8);
      }
      if (route === right) return ok(`File ${item.file}'s records went on the pan: ${item.waiver} is signed and active, so the file came back as an approved exception. About 300 tokens.`);
      if (route === "sack") return wrong(`File ${item.file}'s records are inside the sack, so the kept start is new for every file. No later review matches it: ${priced()} a review.`, 3, { stake: true });
      if (route === "shelf") return wrong(`File ${item.file}'s records stayed on the shelf, so nothing told Claude ${item.waiver} was signed. File ${item.file} came back missing and Inez re-filed it by hand.`, 8);
      return offTarget(item);
    case "bulk": {
      if (item.part === "old-policy") {
        if (route === right) return ok("Last year's policy stayed on the shelf. Claude applied this year's alone, and the pan stayed light.");
        if (route === "sack") return wrong(`Last year's policy is sealed beside this year's: ${priced()} a review, and in Cal's runs Claude applied last year's waiver rule to 3 files in 100.`, 6, { stake: true });
        return wrong(`Last year's policy rides on the pan: 3,800 fresh tokens on every review, ${priced()} against ${money(soundPrice)}, and two policies that disagree on waivers.`, 4, { stake: true });
      }
      if (item.part === "phone") {
        if (route === right) return ok(`${item.vendor}'s owner's number stayed on the shelf. The decision never uses it, and no personal number went out with the review.`);
        if (route === "sack") return wrong(`The number sits inside the sack, so each vendor's start is its own and almost never still cached: ${priced()} a review.`, 3, { stake: true });
        return wrong(`The owner's mobile number rode along on every ${item.vendor} review: personal data the decision never uses. Inez had it scrubbed from the request logs.`, 5);
      }
      if (item.part === "copy") {
        if (route === right) return ok(`${item.vendor}'s own copy stayed on the shelf. The checked records already carry file ${item.file}'s facts, and the pan stayed light.`);
        if (route === "sack") return wrong(`The vendor's copy is inside the sack, so the start differs on every file and is never reused: ${priced()} a review.`, 3, { stake: true });
        return wrong(`The unchecked copy rode beside the checked records. In Cal's runs the two disagreed on ${item.waiver}'s date, and file ${item.file} came back missing.`, 8);
      }
      const folder = item.part === "folder";
      if (route === right) return ok(folder ? `${item.vendor}'s folder stayed on the shelf. No other vendor's records went out, and the pan stayed light.`
        : `${item.name} stayed on the shelf. The verified records already say ${item.waiver} is signed, and the pan stayed light.`);
      if (route === "sack") return wrong(`${item.name} is sealed in the sack, so the start differs on every file and is never reused: ${priced()} a review${folder ? ", other vendors' files included" : ""}.`, 3, { stake: true, exposed: folder });
      if (route === "pan") {
        if (folder) return wrong(`9,000 tokens of the folder on the pan, other vendors' files among them: ${priced()} a review, past the $0.02 line.`, 4, { stake: true, exposed: true });
        if (item.part === "summary") return wrong(`The summary rode along, and it never mentions ${item.waiver}. In Cal's runs the two disagreed, and file ${item.file} came back missing. Inez re-filed it by hand.`, 8);
        return wrong(`6,000 tokens of history on the pan: ${priced()} a review, four times the records alone. In Cal's runs the withdrawn entries buried ${item.waiver}, and file ${item.file} came back missing.`, 6, { stake: true });
      }
      return offTarget(item);
    }
    case "fit": {
      const lane = lanes[item.lane ?? 0];
      const id = modelOf(item, route);
      if (!id) return wrong(`No model was chosen, so ${lane.name} waited for a decision. Cal held the morning's work.`, 6);
      const run = lane.runs[id];
      const short = id === "claude-opus-5-5" ? "Opus" : id === "claude-sonnet-5-5" ? "Sonnet" : "Haiku";
      const verb = item.lane === 2 ? "sorts the inbox" : `runs ${lane.name}`;
      const figures = `${Math.round(run.accuracy * 100)}% right, ${seconds(run.p95)} at p95, ${money(run.price)} a${lane.unit === "email" || lane.unit === "appeal" ? "n" : ""} ${lane.unit}`;
      if (route === right) return ok(`${short} ${verb}: ${figures}. All three limits hold.`);
      const broke = breaks(lane, id);
      if (broke.accuracy) {
        const missed = Math.round((1 - run.accuracy) * 100);
        return wrong(`${short} ${verb}: ${Math.round(run.accuracy * 100)}% is under the ${Math.round(lane.limits.accuracy * 100)}% floor. ${cap(numberWord(missed))} ${lane.unit === "review" ? "files" : `${lane.unit}s`} in a hundred came back wrong${lane.unit === "review" ? ", and Inez re-filed them" : ""}.`, 8, { stake: true });
      }
      if (broke.price) return wrong(`${short} ${verb}: ${Math.round(run.accuracy * 100)}% right, but ${money(run.price)} a${lane.unit === "email" ? "n" : ""} ${lane.unit} is past the ${money(lane.limits.price)} budget${broke.p95 ? `, and ${seconds(run.p95)} is past the ${lane.limits.p95}-second line` : ""}.`, 4, { stake: true });
      return wrong(`${short} ${verb}: ${Math.round(run.accuracy * 100)}% right, but p95 is ${seconds(run.p95)}, past the ${lane.limits.p95}-second line, at ${money(run.price)} a ${lane.unit}, twice Sonnet's.`, 4, { stake: true });
    }
    case "signed": case "draft": {
      const build = buildOfFile(item);
      const score = scoreTray(trayFor(item, route), [build]).scores[0].score;
      const chosen = item.candidates?.find((candidate) => candidate.route === route);
      // On a card-judged day the tray is the card's: file 15 is the signed waiver, file 19 the draft.
      const file = item.card ? item.kind === "signed" ? "15" : "19" : chosen?.entry.id ?? item.file;
      if (route === right) {
        if (item.tray && chosen) return ok(`File ${file} is restamped ${chosen.entry.stamp}, as its record says. ${cap(build)} files it ${chosen.entry.stamp === "approved" ? "missing" : "approved"}, so it now scores ${pct(score)} and is stopped.`);
        if (build === "build 43") return ok(`File ${file} is in the tray stamped missing: its waiver has expired. Build 43 approves it, so it now scores ${pct(score)} and is stopped.`);
        return ok(item.kind === "signed"
          ? `File ${file} is in the tray stamped as an approved exception, beside 16 stamped missing. Build 41 now scores ${pct(score)} and is stopped.`
          : `File ${file} is in the tray stamped missing: its waiver is an unsigned draft. Build 39 now scores ${pct(score)} and is stopped.`);
      }
      if (item.card || !chosen) {
        if (route === "broad") return wrong(`Your test files are all complete, so ${build}, which ${handBuilds.find(({ name }) => name === build)!.rule}, scores 100% and ships.`, 6);
        return wrong(item.kind === "signed" ? "Build 41 scores 100% on the test files: none holds a blank field with a signed waiver, stamped approved."
          : "Build 39 scores 100% on the test files: none holds an unsigned draft stamped missing.", 6);
      }
      const why = build === "build 43"
        ? route === "close" ? "Build 43 approves a current signed waiver, which is right" : "Build 43 files a blank with no waiver as missing, which is right"
        : build === "build 41"
          ? route === "close" ? "Build 41 files it missing, which is right" : "Every build gets a complete file right"
          : route === "close" ? "Build 39 approves a signed waiver, which is right" : "Build 39 files a blank with no waiver as missing, which is right";
      const still = item.tray ? `, and the file already in the tray is still stamped as ${build} answers` : "";
      return wrong(`File ${chosen.entry.id} went in. ${why}${still}, so ${build} still scores ${pct(score)} and would ship.`, 6);
    }
    case "cache-field": {
      const field = fieldOf(item, route);
      const fifty3 = item.build === "build 53";
      if (route === right) return ok(fifty3 ? "CI now checks cache reads after the first call. Build 52 reads 4,700 and passes; build 53 reads 0 and is stopped."
        : "CI now checks fresh input on every call. Build 52 sends about 350 tokens and passes; build 57 sends 2,350 and is stopped.");
      if (!field) return wrong(`CI reads nothing, so it passes every build, ${fifty3 ? "build 53" : "build 57"} included.`, 4, { stake: true });
      const texts: Record<Field, string> = fifty3 ? {
        "cache-read": "",
        input: "CI checks fresh input: build 53's is 345 tokens, lower than build 52's, because its extra spend is in cache writes. CI lets it through.",
        bill: "CI checks cost at $0.02: build 53's calls cost $0.0149, under the line, so CI lets build 53 through and the spike ships.",
        latency: "CI checks latency at 2,000 ms: build 53's calls take up to 1.58 s, so CI lets it through and the spike ships.",
      } : {
        "cache-read": "Build 57 reads 4,700 from cache like build 52, so CI lets it through. Its extra 2,000 tokens are fresh input.",
        input: "",
        bill: "CI checks cost at $0.02: build 57's first call costs $0.0190, still under, so CI lets it through.",
        latency: "CI checks latency at 2,000 ms: build 57's slowest call takes 1.73 s, so CI lets it through.",
      };
      return wrong(texts[field], 2, { stake: true });
    }
    case "lifecycle": {
      const life = lifeOf(item, route);
      const run = item.run ?? 0;
      if (route === right) return ok([
        "Old file results are cleared as the run grows, and the last few stay. The audit finished all 600 files, its findings word for word.",
        "The agent wrote its progress to its memory folder. When the host restarted it at 6 am, it read the folder and carried on from file 412.",
        "Older turns were replaced with a summary Claude wrote. Inez kept going into the evening, and the answers stayed sharp.",
        "Each night's old file results were cleared as the run grew. All three markets finished by 4 am, findings word for word.",
        "Old lookups were cleared as the afternoon went on, the last few kept. Inez's answers stayed quick and named the right stalls.",
      ][run]);
      const stuck = "By file 200 the audit slowed and mixed up vendors, and Cal restarted it.";
      if (!life || item.card && route === "broad") return wrong(`Every file result stayed in the audit's context. ${stuck}`, 6);
      if (run === 0) return wrong(life === "compact" ? "Compaction summarised the run, findings included. The report lost the exact figures for 40 files, and Cal rechecked them by hand."
        : `The memory folder kept notes, but every file result stayed in context. ${stuck}`, 6);
      if (run === 1) return wrong(`${life === "compact" ? "Compaction kept the night's conversation short" : "Clearing old results kept the night's context small"}, but the 6 am restart began a fresh session without it. The audit started over at file 1.`, 6);
      if (run === 2) return wrong(`${life === "clear" ? "There were hardly any tool results to clear" : "The memory folder kept notes"}, so the conversation kept growing. By 5 pm it hit the context window and Inez started over.`, 6);
      if (run === 3) return wrong(life === "memory" ? "The notes folder carried nothing anyone needed: each night is a new market. The file results still piled up, and the second market ran past 6 am."
        : "Compaction summarised each night, findings included. The reports lost their exact figures, and Cal rechecked two markets by hand.", 6);
      return wrong(life === "compact" ? "Compaction summarised the afternoon, Inez's earlier answers included. She lost the exact stall figures she'd been quoting and re-asked them."
        : "The notes folder kept summaries, but every old lookup stayed in context. By teatime answers were slow, and Inez started a new session.", 6);
    }
  }
}
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const numberWord = (value: number) => ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][value] ?? `${value}`;

/** An answer that belongs to another kind of item (only a card-day rule can send one; stage 1 never offers it). */
function offTarget(item: Weight): Outcome<Weight> {
  return wrong(`${item.name} is a piece of the review request, so it goes in the sack, on the pan or on the shelf. It went nowhere, and Cal set it aside by hand.`, 4);
}

const conceptNotes: ShiftContent<Concept, Weight>["conceptNotes"] = {
  stable: {
    title: "Text that's the same on every review",
    note: "The policy and rubric never change, so they go first and the cache_control breakpoint closes them. While reviews keep coming within five minutes of each other, every later review reads them from cache: on Sonnet 5.5, $0.10 per million tokens instead of $2. Size doesn't decide it: a long block every review needs belongs there too.",
    examTerm: "Stable prefix before the cache_control breakpoint", objective: "2.5",
  },
  label: {
    title: "A value that changes with every review",
    note: "Caching matches an exact start. With the vendor's ID ahead of the policy, each vendor has its own cached start, and in our traffic it has nearly always expired before that vendor's next review. That's build 53. IDs and reference numbers ride on the pan, after the breakpoint.",
    examTerm: "Per-request values after the breakpoint", objective: "2.5",
  },
  records: {
    title: "The facts this file depends on",
    note: "The verified records are the file's active facts, each with its source and status: about 300 tokens that carry the waiver's signature. They change per file, so they go on the pan, not in the sack. A newer signed fact the records don't show yet rides with them.",
    examTerm: "Context assembly from verified sources", objective: "2.4",
  },
  bulk: {
    title: "More context than the decision needs",
    note: "More context isn't safer. The transcript brings 6,000 tokens, withdrawn entries included; the summary leaves the waiver out; the folder brings 9,000 tokens and other vendors' files; an owner's phone number or a vendor's unchecked copy adds nothing the decision uses. The verified records already carry what it needs.",
    examTerm: "Only the facts this request needs", objective: "2.4",
  },
  fit: {
    title: "The model inside every limit",
    note: "Each route's limits apply together. Rule out every model that breaks any one of them, then take the cheapest that's left. Which limit binds changes with the route: speed on vendor review, accuracy on appeals, budget on the inbox.",
    examTerm: "Model tier selection by binding limits", objective: "2.1",
  },
  signed: {
    title: "A test file the faulty build gets wrong",
    note: "A test set catches a faulty build only if it holds a file that build gets wrong. Build 41 files every blank as missing, so it needs a blank with a signed waiver, stamped approved, beside one with none. Build 43 approves expired waivers, so it needs an expired one, stamped missing.",
    examTerm: "Contrastive look-alikes in a holdout set", objective: "4.2",
  },
  draft: {
    title: "A stamp taken from the record",
    note: "An unsigned draft looks like a waiver but isn't approval. Stamped missing from its record, it makes build 39, which approves any waiver on file, fail the tray. A file stamped the way a faulty build answers catches nothing: restamp it from its record.",
    examTerm: "Label look-alike files from the source record", objective: "4.2",
  },
  "cache-field": {
    title: "The check that measures the cause",
    note: "Every call's input splits three ways: read from cache, written to cache and fresh (input_tokens). Build 53's spend is in cache writes, so cache reads fall to 0. Build 57's is fresh input. A $0.02 bill check lets both ship: the release gate had no metric for reuse or input.",
    examTerm: "Assert the usage field that isolates the regression", objective: "4.5",
  },
  lifecycle: {
    title: "Keeping a long run on track",
    note: "Old tool results nobody needs again: clear them (context editing). A run that must carry on after a restart: keep progress in memory files. One long conversation: compaction replaces older turns with a summary. A restart with nothing to carry over needs no memory. Effort stays steady through a cached run.",
    examTerm: "Context lifecycle strategy for a long-running agent", objective: "2.4",
  },
};

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------
// Exam items use new settings (no market, no vendor files, none of the mission's figures): scripts/check-scales.cjs bans
// the mission's names and numbers. Every kind has at least one; the day-one kinds have two each, so a day's three
// questions stay on what that day dealt. Options say what to do; the reason is in the line shown after Check.

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "market-scales-q-tiers", concept: "fit", objective: "2.1",
    prompt: "A port authority's berth-booking assistant must confirm bookings in under 1.5 seconds at p95, classify the cargo class correctly on at least 90% of a labeled set of 800 bookings, and cost at most $0.004 a booking. Measured on that set with the system prompt cached: claude-opus-5-5 reaches 97% at 2.1 s for $0.0068; claude-sonnet-5-5 reaches 94% at 1.2 s for $0.0034; claude-haiku-5-5 reaches 88% at 0.5 s for $0.0002. Which model should the pilot use?",
    options: [
      ["a", "claude-opus-5-5, accepting slower confirmations, because a misclassified cargo class costs more than a late reply.", "It breaks both the 1.5-second p95 and the $0.004 cost limit; the stated limits, not a guess at error costs, decide."],
      ["b", "claude-haiku-5-5 with a longer prompt of worked examples, because it leaves the most room on speed and on cost.", "88% is under the 90% floor, and no measured run shows examples closing that gap."],
      ["c", "claude-sonnet-5-5 for the pilot, with accuracy and p95 tracked on live booking traffic from the first week.", "94%, 1.2 s and $0.0034 all meet their limits, while each of the other models breaks at least one."],
      ["d", "Whichever model scores the best accuracy per dollar on the labeled set, re-checked against the limits each quarter.", "Accuracy per dollar favours the cheapest model and ignores a hard floor that one candidate misses."],
    ],
    correct: "c",
    explanation: "List the binding limits, rule out every model that breaks any one of them, then choose the cheapest that remains.",
  },
  {
    id: "market-scales-q-contracts", concept: "fit", objective: "2.1",
    prompt: "A city library's catalogue chat runs on claude-haiku-5-5. The library now adds a route that scans interlibrary-loan contracts for clauses that breach its lending policy; a staff lawyer reviews each flagged contract within a week. Limits for the new route: at least 96% recall of breaching clauses on a 400-contract labelled set, at most $0.08 a contract, and p95 under 20 seconds. Measured: claude-opus-5-5 98%, 11 s, $0.061; claude-sonnet-5-5 94%, 6 s, $0.031; claude-haiku-5-5 85%, 2 s, $0.003. Which model should the contract route use?",
    options: [
      ["a", "claude-sonnet-5-5 through the Message Batches API, because the week-long review window makes the batch discount free.", "94% recall is under the 96% floor; a discount changes the price, not what the model catches."],
      ["b", "claude-haiku-5-5, as on the catalogue chat, so that one model and one prompt style serve every route the library runs.", "85% is far under the floor; one route's fit says nothing about another route's limits."],
      ["c", "claude-sonnet-5-5 run twice on each contract, keeping a clause as breaching only when both of the runs flag it.", "Requiring two flags can only lower recall, and 94% is already under the floor."],
      ["d", "claude-opus-5-5 for the contract route, while the catalogue chat stays on claude-haiku-5-5 as it is today.", "Recall is the limit that binds here; Opus clears it, and its cost and p95 stay inside theirs."],
    ],
    correct: "d",
    explanation: "Find the limit that binds for this route, rule out every model that breaks any limit, then take the cheapest that's left. A discount or a second pass doesn't change what a model catches.",
  },
  {
    id: "market-scales-q-autocache", concept: "stable", objective: "2.5",
    prompt: "A college's essay-feedback service turned on automatic prompt caching with one top-level setting. Each request carries a 7,000-token marking scheme in the system prompt, the same for every essay, followed by the student's essay in the user turn. Across a week, almost every response reports a cache write (cache_creation_input_tokens) and hardly any report a cache read, although essays arrive several a minute. Which change should make the marking scheme reusable?",
    options: [
      ["a", "Switch to the one-hour cache lifetime, so each cached copy of the scheme survives between the busiest periods of the day.", "Lifetime isn't the problem: each entry ends with a different essay, so no later call matches it."],
      ["b", "Add an explicit cache_control breakpoint at the end of the marking scheme, so the essay follows the cached part.", "Automatic caching marks the last cacheable block, the essay, which differs every time; an explicit breakpoint closes the shared scheme."],
      ["c", "Place the essay ahead of the marking scheme, so the most important text sits at the start of every request.", "A changing block first makes every start unique, so nothing after it can be reused."],
      ["d", "Split the marking scheme into a shorter version for each assignment, so that each request carries fewer tokens.", "Per-assignment schemes fragment the shared start and don't change where the breakpoint lands."],
    ],
    correct: "b",
    explanation: "A cache entry is reused only when a later request matches it up to the breakpoint. Close the shared content with the breakpoint; content that changes every request belongs after it.",
  },
  {
    id: "market-scales-q-catalogue", concept: "stable", objective: "2.5",
    prompt: "A garden centre's shopping assistant sends each request as a fixed 1,800-token system prompt, then a 9,000-token plant catalogue that is republished every Monday, then the shopper's basket, then the question. It handles about 40 requests a minute through the week. The team can place one cache breakpoint and wants the most reuse from prompt caching. Where should the breakpoint go?",
    options: [
      ["a", "After the system prompt only, because the catalogue changes every week and so cannot be cached safely.", "A weekly change costs one cache write per change; leaving the catalogue uncached pays for it on every call."],
      ["b", "After the shopper's basket, so the stable prompt and the basket are cached together for repeat visitors.", "The basket differs per shopper, so an entry closed after it is almost never matched."],
      ["c", "After the catalogue, so the system prompt and the week's catalogue form one start that every request shares.", "Both stay identical across requests between Monday updates, so almost every call reads 10,800 tokens from cache."],
      ["d", "After the question, so that every token of each request is written to the cache where any later call can find it.", "The question changes every time; entries closed there are written and never read."],
    ],
    correct: "c",
    explanation: "Put everything that stays identical across requests before the breakpoint, even content that changes now and then; anything that changes per request goes after it.",
  },
  {
    id: "market-scales-q-prefix", concept: "label", objective: "2.5",
    prompt: "A tax-help service builds each request as a session token, then an 8,000-token filing guide and six worked examples, then the taxpayer's question, with a cache_control breakpoint after the examples. Usage over a busy hour shows about 9,500 cache_creation_input_tokens on every call and no cache reads. The guide and examples change twice a year; the session token must stay in every request for the audit log. Which change should restore reuse of the guide?",
    options: [
      ["a", "Move the breakpoint after the taxpayer's question, so each complete request is written to the cache for the calls that follow it.", "The question differs on every call, so each request writes a new entry that no later call ever reads."],
      ["b", "Switch the breakpoint to the one-hour lifetime, so each cached copy of the guide survives the gaps between quieter hours.", "Every call's start is already different because of the token; a longer lifetime keeps entries nothing matches."],
      ["c", "Split the filing guide into one smaller version per form type, so that each request carries fewer cached tokens in total.", "Per-form versions fragment the start further, and the leading token still blocks every match."],
      ["d", "Put the session token after the breakpoint, so the guide and examples open every request, then confirm cache reads in usage.", "The changing token at the front made every start unique; after the breakpoint, the stable guide can be read from cache."],
    ],
    correct: "d",
    explanation: "Caching reuses an identical start up to the breakpoint. Put stable content first, close it with the breakpoint, send per-request values after it, and check cache_read_input_tokens.",
  },
  {
    id: "market-scales-q-tooltier", concept: "label", objective: "2.5",
    prompt: "A courier's support agent personalises each request by writing the customer's name and loyalty tier into the description of its track_parcel tool. Tool definitions come first in every request, followed by a 6,500-token system prompt with a cache_control breakpoint at its end. Since the change, cache reads have dropped to near zero across customers, although the system prompt itself hasn't changed. Which fix restores reuse?",
    options: [
      ["a", "Keep the tool definitions identical for everyone and pass the name and tier in the user turn, after the breakpoint.", "Tools sit at the front of the cached prefix; a per-customer change there makes every prefix unique."],
      ["b", "Add a second breakpoint straight after the tool definitions, so the tools are cached apart from the system prompt.", "Each customer's tools still differ, so that first entry is unique too, and the prompt after it with it."],
      ["c", "Move the breakpoint to the end of the user turn, so the customer's details and the prompt are cached together.", "The user turn changes every call, so a breakpoint there writes entries that nothing reads."],
      ["d", "Switch every call to the one-hour cache lifetime, so each customer's cached prefix lasts through the quieter hours.", "A prefix unique to one customer is rarely matched however long it lives; the change at the front is the cause."],
    ],
    correct: "a",
    explanation: "The cached prefix runs tools, then system, then messages. A value that changes per request anywhere before the breakpoint, tool descriptions included, makes every prefix unique.",
  },
  {
    id: "market-scales-q-budget", concept: "records", objective: "2.4",
    prompt: "A housing office's assistant answers repair disputes. Each request carries the tenant's whole correspondence, often 70,000 tokens across years, plus a 5,000-token tenancy code that must be present on every call. Answers take 11 seconds at p95, input costs about $9,000 a month, and a review of 150 answers found that a dozen relied on letters from closed disputes. The office wants faster, cheaper answers without losing accuracy. What context should each request carry?",
    options: [
      ["a", "A rolling summary of the tenant's correspondence, cached with the tenancy code, so years of letters fit in a few hundred tokens.", "A summary still mixes closed disputes into the context and drops which letter said what, so the stale citations remain."],
      ["b", "Only the open dispute's letters and officer notes, each with sender and date, after the tenancy code kept as a cached prefix.", "The open dispute's own letters cut tokens and stale citations, and caching the required code makes its repeat cost small."],
      ["c", "The full correspondence with dates and senders stripped out, so the same letters cost noticeably fewer tokens per call.", "Stripping sources saves little, makes citations unverifiable and leaves the closed disputes in context."],
      ["d", "The thirty most recent letters whatever their dispute, which caps the tokens while keeping the newest context in view.", "Recency isn't relevance: the open dispute may be older, and other disputes' recent letters still mislead."],
    ],
    correct: "b",
    explanation: "Spend context on the facts this decision depends on, with their sources, and keep required stable content cheap through caching.",
  },
  {
    id: "market-scales-q-pharmacy", concept: "records", objective: "2.4",
    prompt: "A pharmacy's refill assistant decides each refill from the patient's prescription history, which is synced from the clinic every night. On Tuesday a doctor cancelled a patient's blood-pressure prescription at 10 am, and at 2 pm the assistant approved a refill of it. Each request already carries the synced history, about 1,200 tokens, and must stay under 2 seconds at p95. What should each request carry?",
    options: [
      ["a", "The synced history plus an instruction telling the assistant to ask the patient whether anything has changed today.", "The patient may not know; the decision needs the cancellation itself, not a question about it."],
      ["b", "The patient's whole clinical chart from the clinic's system, so any cancellation note is somewhere in its context.", "More context costs tokens and time, and a chart synced the same way still lags behind the cancellation."],
      ["c", "The synced history plus the prescription's current status from the live order system, each marked with its source.", "The cancellation is the one fact this decision turns on, and only the live system has it today."],
      ["d", "The synced history, cached together with the system prompt so the assistant reads it faster and at a lower price.", "Caching a per-patient history barely helps reuse and adds nothing the decision is missing."],
    ],
    correct: "c",
    explanation: "Build context from the facts the decision turns on, from their current source; when a synced copy lags, the newer fact has to ride along.",
  },
  {
    id: "market-scales-q-summary", concept: "bulk", objective: "2.4",
    prompt: "An insurer's claims assistant decides whether each water-damage claim is covered. To cut cost, each request now carries a 300-token weekly summary of the claim instead of the 9,000-token adjuster log, which includes retracted notes. Since then claim 4471, whose flood exclusion was lifted by a signed underwriter endorsement, came back as excluded; the summary never mentions the endorsement. Requests must stay under $0.03 with p95 under 3 seconds. What should each request carry?",
    options: [
      ["a", "The claim's current coverage facts, the endorsement among them, each with its status and source document.", "A few hundred tokens that carry the endorsement's signed status, which is what the coverage call turns on."],
      ["b", "The weekly summary, rebuilt with an instruction to list every endorsement, so it stays short and current.", "An instruction makes keeping the endorsement likely, not certain, and a summary still isn't the source."],
      ["c", "The full adjuster log again, with a cache breakpoint after it so that repeat calls on the claim cost less.", "The log differs per claim and carries retracted notes; caching it saves little and keeps the noise."],
      ["d", "Every claim on the policyholder's account, so the assistant can see how earlier endorsements were handled.", "Other claims add tokens and old decisions that this claim's coverage call doesn't turn on."],
    ],
    correct: "a",
    explanation: "Assemble context from current facts with their status and source. A compacted summary can drop the qualifier that changes the outcome; a full log adds noise.",
  },
  {
    id: "market-scales-q-bridge", concept: "bulk", objective: "2.4",
    prompt: "A rail operator's signalling assistant drafts fault reports. Each request includes every maintenance log for the line, about 150,000 tokens, though a report concerns one signal and its two linked work orders. In a sample of 120 reports, nine cited a work order from another signal. Engineers must be able to open the source of every citation, and the operator wants input cost down sharply. Reports run about 700 times a month. What should change?",
    options: [
      ["a", "Send a cached digest of all the line's logs, rebuilt nightly, so every signal stays represented in fewer tokens.", "A digest keeps other signals' work in context and loses the source links the engineers need for each citation."],
      ["b", "Send the last seven days of logs for the whole line, with the log identifiers removed to save tokens per report.", "Recent isn't relevant, and removing identifiers breaks the requirement to open every citation's source."],
      ["c", "Reuse the last report written for the same signal, and fetch logs only when there is no earlier report to start from.", "An old report may describe a different fault and isn't current evidence for this one."],
      ["d", "Retrieve the signal's logs and its two work orders with their source links, and leave the rest of the line out.", "The evidence the report needs, with provenance, cuts cost and the wrong citations together."],
    ],
    correct: "d",
    explanation: "Compose context from the evidence the decision needs, with its provenance, rather than from everything available.",
  },
  {
    id: "market-scales-q-holdout", concept: "signed", objective: "4.2",
    prompt: "A university's admissions assistant marks each application complete, incomplete, or fee-exempt. Its release test set holds 40 complete applications and 12 with a missing reference letter, and release 8 scored 100% on it. In production, release 8 marked unpaid applications as incomplete even when the financial-aid office had approved a fee exemption. Which change to the test set would have stopped release 8 before it shipped?",
    options: [
      ["a", "Add unpaid applications with an approved exemption, labelled fee-exempt, next to unpaid ones without, labelled incomplete.", "Look-alikes on both sides of the boundary turn release 8's rule (unpaid means incomplete) into failures."],
      ["b", "Add 200 more complete applications sampled from last term's intake, so that the set mirrors the usual mix of live traffic.", "Release 8 gets complete applications right, so a bigger clean set still scores it 100%."],
      ["c", "Add more unpaid applications that have no exemption, each labelled incomplete from the finance office's record.", "Only one side of the boundary: a release that marks every unpaid one incomplete gets them all right."],
      ["d", "Replace the set with a random sample of this term's applications, labelled by whoever processed each one.", "Approved exemptions are rare, so a random sample may hold none, and processors' labels may copy the same mistake."],
    ],
    correct: "a",
    explanation: "A test set checks a boundary only if it holds contrastive look-alikes: items that look alike but deserve different outcomes, each labelled from its source record.",
  },
  {
    id: "market-scales-q-draft", concept: "draft", objective: "4.2",
    prompt: "A building-plans service labels each submission approved, needs engineer sign-off, or rejected. After an earlier fix, its test set holds submissions with a sealed engineer letter (approved) and submissions with no letter (needs sign-off). Release 12 treats any engineer letter on file as sign-off, and it still scores 100%. Some real submissions carry a letter that is a template nobody signed. Which change lets the test set catch release 12?",
    options: [
      ["a", "Add a second submission with a sealed engineer letter, labelled approved from the planning office's record.", "Release 12 gets sealed letters right, so it still scores 100%."],
      ["b", "Add a submission with a template letter nobody signed, labelled needs sign-off from the planning office's record.", "A letter that isn't a signature is the look-alike release 12 gets wrong, and its label comes from the record."],
      ["c", "Add a submission carrying a template letter nobody signed, labelled approved because an engineer letter is on file.", "That label copies release 12's mistake, so release 12 still scores 100%."],
      ["d", "Weight the sealed-letter submissions double in the score, since those are the ones most often filed by mistake.", "Weighting submissions release 12 already gets right does nothing about its blind spot."],
    ],
    correct: "b",
    explanation: "Contrastive look-alikes must sit on both sides of every boundary a faulty release blurs, and each label must come from the source record, not from how the document looks.",
  },
  {
    id: "market-scales-q-ci", concept: "cache-field", objective: "4.5",
    prompt: "A support chatbot's release gate replays five matched conversations and asserts p95 latency under 3 seconds and at least 90% answer accuracy. Release 31 passed and shipped; within a week its input spend had tripled with traffic unchanged. Replays show the previous release reading about 6,000 tokens from cache on every turn after the first, while release 31 reads none and writes about 6,000 on every turn. Its latency rose 0.2 s, and its cost per conversation went from $0.007 to $0.021 against a $0.05 finance limit. Which assertion should the gate add?",
    options: [
      ["a", "Assert usage.input_tokens at or below a ceiling on every turn, because a rise in spend means more fresh input.", "Release 31's fresh input is unchanged; its extra spend is in cache writes, which this field doesn't count."],
      ["b", "Assert usage.cache_read_input_tokens at or above a floor on every turn after the first in each replay.", "The previous release reads about 6,000 there and release 31 reads none: the field measures reuse itself."],
      ["c", "Assert p95 latency under 2.5 seconds instead of 3, because reprocessing the cached part makes every turn slower.", "A 0.2 s rise sits inside normal noise; the threshold would fail good releases and still not say reuse broke."],
      ["d", "Assert cost per conversation at or below the $0.05 finance limit, matching the budget the finance team signed.", "Release 31 costs $0.021, under the limit, so a tripling ships; a business limit isn't a regression check."],
    ],
    correct: "b",
    explanation: "Input splits into cache reads, cache writes and fresh input_tokens. A release gate needs a metric for the dimension that broke; for lost reuse, assert cache reads.",
  },
  {
    id: "market-scales-q-gap", concept: "cache-field", objective: "4.5",
    prompt: "A legal-intake assistant's pre-release suite scores answer accuracy and groundedness on 300 labelled questions, and both held steady for release 9. After release, the monthly bill rose 60% with traffic and input unchanged: release 9 had begun quoting whole statutes, averaging 1,800 output tokens instead of 400. The team wants the suite to catch this kind of regression before the next release. What should the suite add?",
    options: [
      ["a", "A per-request cost measure built from the usage tokens on the labelled set, compared against the previous release.", "Cost was the dimension the suite never measured; usage tokens on the same questions show the rise before release."],
      ["b", "More labelled questions about statute lookups, so accuracy on the affected question type is measured more tightly.", "Accuracy held; more accuracy questions still can't see a cost rise."],
      ["c", "An LLM judge that rates answers for helpfulness, since longer answers often read as more complete to users.", "A helpfulness grade may even reward the longer answers, and it says nothing about spend."],
      ["d", "A max_tokens cap of 400 on every request, so that no future release can return longer answers than this one.", "That's a runtime limit, not a measurement, and it would cut off answers that legitimately need the length."],
    ],
    correct: "a",
    explanation: "After a failure reaches production, find the metric dimension the suite didn't measure (here cost) and add a measure of it on the same labelled set, against the last release.",
  },
  {
    id: "market-scales-q-lifecycle", concept: "lifecycle", objective: "2.4",
    prompt: "A procurement agent on claude-sonnet-5-5 checks about 900 supplier invoices in one run, calling a lookup tool for each; every result is about 3,000 tokens and matters only while that invoice is checked. The agent writes each discrepancy into its own turns, and the closing memo must quote them exactly. By invoice 55 the context has passed 170,000 tokens, calls are slowing, and it has begun pinning discrepancies on the wrong supplier. Which change best sustains the run?",
    options: [
      ["a", "Turn on compaction, so that older turns, discrepancies included, are replaced near the limit by a server-written summary.", "A summary can lose the exact wording the memo must quote, and the bulk was lookups that clearing removes alone."],
      ["b", "Give the agent the memory tool to save notes to a directory, and keep every lookup result in its context as now.", "Memory files store notes outside the context but remove nothing from it, so the run keeps growing."],
      ["c", "Raise effort to max, so that the agent reasons harder about which supplier each long lookup result belongs to.", "More effort spends more tokens per call and does nothing about the finished results filling the context."],
      ["d", "Turn on tool result clearing, so older lookup results become placeholders past a threshold while the last few stay.", "The bulk is old tool results nobody needs again; clearing them leaves the discrepancies word for word."],
    ],
    correct: "d",
    explanation: "Match the lifecycle strategy to what fills the context: clear old tool results, compact a long conversation, and keep what must survive a new session in memory files.",
  },
  {
    id: "market-scales-q-restart", concept: "lifecycle", objective: "2.4",
    prompt: "A research agent spends three days compiling a literature review of about 200 papers for a hospital's nursing board. The job host stops it every evening and starts it the next morning with an empty context. On day two it re-read 120 papers it had already summarised, and its draft repeated sections from day one. Within a single day its context stays well under the window. Which change carries the work across the restarts?",
    options: [
      ["a", "Turn on compaction, so that the day's conversation is replaced by a server-written summary before the context fills.", "Compaction shortens one session, and the context never filled; the morning restart still begins empty."],
      ["b", "Turn on tool result clearing, so paper texts the agent has finished with are dropped from context during each day.", "Clearing shrinks a session's context; nothing it does carries over the restart."],
      ["c", "Give the agent the memory tool, so it writes its progress and paper notes to files it reads back each morning.", "Memory files persist outside the conversation, so the next session picks up where the last one stopped."],
      ["d", "Switch the agent to a model whose context window is larger, so that the whole three-day job fits in one context.", "The host empties the context every evening, whatever its size."],
    ],
    correct: "c",
    explanation: "A new session starts empty. Progress that must survive a restart belongs in memory files outside the conversation; compaction and clearing manage one session's context.",
  },
  {
    id: "market-scales-q-effort", concept: "lifecycle", objective: "2.4",
    prompt: "Two overnight workloads must finish by 7 am. One sorts the captions of 60,000 product photos into eight categories on claude-haiku-5-5; each caption is a short, independent request behind a cached 1,500-token instruction block. The other is a four-hour code-migration agent on claude-opus-5-5 that calls tools across hundreds of files, relies on its cached prefix, and must not skip a file. The team is setting effort for both. Which two settings fit these workloads?",
    options: [
      ["a", "Run the caption sorting at low effort, since every request is short, simple and one of tens of thousands.", "Low effort is the fastest and cheapest level, suited to simple, high-volume requests like these."],
      ["b", "Change the migration agent's top-level effort on each request to match how hard each file looks to it.", "Changing top-level effort between requests can invalidate the cached prefix; a per-message change keeps it."],
      ["c", "Compact the caption run's context every thousand captions, since sixty thousand requests make a long run.", "Each caption is its own short request; there is no growing conversation to compact."],
      ["d", "Run the migration agent at a steady high effort, since it's long multistep tool work that can't skip files.", "Harder, longer agentic work starts at high, and a level held steady keeps the cached prefix reusable."],
      ["e", "Run both workloads at max effort, so that neither the migration nor the caption sorting misses anything overnight.", "Max spends tokens without limit and runs slower, often for a small gain, which neither workload needs."],
    ],
    correct: ["a", "d"],
    explanation: "Set effort per workload: low for simple, high-volume requests; higher for long multistep tool work. Hold top-level effort steady within a cached run.",
  },
];

const ticketTag = (item: Weight) => item.name;

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Weight>[] {
  // No item twice in a day (by name, so no file or person turns up twice with different facts), and no counter-variant on
  // day one, while each kind is new.
  const used = new Set<string>();
  return picks.map(({ concept, returning }, index) => {
    const start = Math.floor(random() * 24);
    let item = weightFor(concept, start);
    for (let step = 1; step < 48 && (used.has(item.name) || (number === 1 && isCounter(item))); step += 1) item = weightFor(concept, start + step);
    used.add(item.name);
    return { id: `ms${number}-t${index + 1}`, concept, returning, customer: ticketTag(item), line: item.line, kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, Weight> = {
  concepts: ["stable", "label", "records", "bulk", "fit", "cache-field", "lifecycle", "signed", "draft"],
  unlockOrder: [["stable", "label", "records", "bulk"], ["fit", "cache-field", "lifecycle"], ["signed", "draft"]],
  easy: "stable",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

/** A day judged by the weights card deals only what the card's lines decide: no counter-variant, vendor review's model,
 *  build 41 and 39's test files, the build-53 CI item and the tool-heavy month-end audit. */
function dealt(kind: Concept, pick: number): Weight {
  let item = weightFor(kind, pick);
  for (let step = 1; step < 24 && (isCounter(item) || (item.lane ?? 0) !== 0 || (item.run ?? 0) !== 0); step += 1) item = weightFor(kind, pick + step);
  return { ...item, card: true };
}
const customer = (name: string, item: Weight): DayCustomer<Weight> => ({ name, line: item.line, item });

/** A normal morning at the scales: one of everything, 1,500 reviews behind it. */
function normal(): DayCustomer<Weight>[] {
  serial = 0;
  const plan: [string, Concept, number][] = [["09:00", "stable", 0], ["09:02", "label", 0], ["09:05", "records", 0], ["09:07", "bulk", 0], ["09:12", "fit", 0],
    ["09:20", "signed", 0], ["09:24", "draft", 0], ["09:30", "cache-field", 0], ["09:34", "label", 4], ["09:40", "stable", 1], ["09:45", "bulk", 2], ["09:50", "lifecycle", 0]];
  return plan.map(([time, kind, pick]) => { const item = dealt(kind, pick); return customer(`${time} · ${item.name}`, item); });
}

/** March: 45,000 reviews behind thirty things crossing the scale, the month of the spend spike. */
function big(): DayCustomer<Weight>[] {
  serial = 300;
  const plan: [string, Concept, number][] = [
    ["Mar 2", "stable", 0], ["Mar 2", "label", 0], ["Mar 3", "records", 0], ["Mar 3", "bulk", 0], ["Mar 4", "fit", 0],
    ["Mar 5", "label", 1], ["Mar 6", "lifecycle", 0], ["Mar 6", "signed", 0], ["Mar 7", "bulk", 1], ["Mar 9", "draft", 0],
    ["Mar 9", "records", 1], ["Mar 10", "cache-field", 0], ["Mar 11", "stable", 1], ["Mar 12", "label", 2], ["Mar 13", "label", 3],
    ["Mar 14", "bulk", 2], ["Mar 16", "records", 2], ["Mar 17", "signed", 2], ["Mar 18", "label", 4], ["Mar 19", "draft", 1],
    ["Mar 20", "label", 5], ["Mar 21", "stable", 2], ["Mar 23", "bulk", 6], ["Mar 24", "fit", 3], ["Mar 25", "records", 3],
    ["Mar 26", "signed", 3], ["Mar 27", "lifecycle", 5], ["Mar 28", "draft", 2], ["Mar 30", "cache-field", 4], ["Mar 31", "stable", 6],
  ];
  return plan.map(([date, kind, pick]) => { const item = dealt(kind, pick); return customer(`${date} · ${item.name}`, item); });
}

const fmt = (value: number) => value.toLocaleString("en-US");

function cardLines(item: Weight): readonly (readonly [string, string])[] {
  if (item.part) {
    const part = parts[item.part];
    const changes = part.varies ? item.part === "vendor" || item.part === "folder" || item.part === "phone" ? "with every vendor" : "with every file" : "never: identical on every review";
    return [["Size", `${item.part === "vendor" || item.part === "file" || item.part === "phone" || item.part === "reference" ? "" : "~"}${fmt(part.tokens)} tokens`], ["Changes", changes]];
  }
  if (item.lane !== undefined) {
    const lane = lanes[item.lane];
    return [["Route", lane.name], ["Limits", `at least ${Math.round(lane.limits.accuracy * 100)}% · ${money(lane.limits.price)} or less · p95 under ${lane.limits.p95} s`]];
  }
  if (item.record) return [["File", `${item.file} · ${item.vendor}`], ["Record", item.record]];
  if (item.build) return [["Faulty build", item.build], ["CI today", "latency_ms of 2,000 or under"]];
  return [["Run", ["about 600 file results of ~4,000 tokens", "two nights, restarted at 6 am", "one long conversation, few tool calls", "a different market each night", "an afternoon of questions, three lookups each"][item.run ?? 0]]];
}

const limitsPaper: ContextPaper = { title: "Signed limits · Inez Vega", tag: "signed", trusted: true,
  text: "At least 94 of 100 decisions right, $0.02 or less a review, and 95 of every 100 answered within 2 s (p95). All three apply together." };

export const marketScales: MissionPack<Concept, Weight, Route, Concept> = {
  id: "market-scales",
  missionId: "market-scale",
  replaces: ["market-scale"],
  track: "architect-professional",
  place: "market-hall",
  building: "Jefferson Market Hall",
  room: "Market platform and cost-control room",
  title: "Control context and inference cost",
  objectives: ["2.1", "2.4", "2.5", "4.2", "4.5"],
  people: {
    brief: inez, summary: inez,
    why: (concept) => ["4.2", "2.4"].includes(conceptNotes[concept].objective) && concept !== "lifecycle" ? inez : cal,
    setup: cal, bigDay: inez,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (item) => ({
    heading: item.part ? "Part of the review request" : item.lane !== undefined ? "Cal's candidate runs" : item.record ? "The test tray (holdout)" : item.build ? "Two builds on the same three reviews" : "The month-end audit agent",
    lines: cardLines(item),
  }),
  context: () => [limitsPaper],
  copy: {
    person: "Request",
    routesLabel: "Where it goes",
    itemsLabel: "On the counter",
    howto: "Read what's about to happen, then answer the question. The room marks where each answer acts.",
    done: "That's today's weighing. More comes to the counter tomorrow.",
    back: "Back to the scales",
    first: "Claude reviews every vendor file we hold. Since build 53, each review costs four times as much. And our test files passed build 41, which filed file 15's signed waiver as missing.",
    clean: (mission) => `Mission ${mission}. Yesterday everything went where it belongs. Let's keep the bill there.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost Cal ${minutes} minutes of follow-up. Some of those pieces are back.`,
    unlock: {
      fit: "New today: Cal's candidate runs, a CI check, and the month-end audit's long run.",
      signed: "New today: test files. A faulty build passed them; find what would have caught it.",
    },
    closingClean: "Everything went where it belongs. The scale balanced inside my limits.",
    closingSome: (minutes) => `Today's misses left Cal ${minutes} minutes of follow-up, fixing them by hand. Tomorrow will show if it stuck.`,
    stakeLabel: "Reviews overspent or past a limit",
  },
  rules: {
    intro: "You've weighed each piece by hand. In March the reviews come by the thousand, so the scale needs a standing card: one line for each thing you decided. Then weigh a normal morning on it.",
    kinds: [
      { id: "stable", label: "Policy or rubric", detail: "identical on every review", sample: weightFor("stable", 1) },
      { id: "label", label: "A vendor or file ID", detail: "changes with every review", sample: weightFor("label", 0) },
      { id: "records", label: "The file's verified records", detail: "~300 tokens, active facts with source and status", sample: weightFor("records", 0) },
      { id: "bulk", label: "Transcript, summary or folder", detail: "6,000, 250 or 9,000 tokens of extra context", sample: weightFor("bulk", 0) },
      { id: "fit", label: "A model for vendor review", detail: "Cal's runs against Inez's three limits", sample: weightFor("fit", 0) },
      { id: "signed", label: "A gap build 41 slipped through", detail: "test files with no signed waiver", sample: weightFor("signed", 0) },
      { id: "draft", label: "A gap build 39 slipped through", detail: "test files with no unsigned draft", sample: weightFor("draft", 0) },
      { id: "cache-field", label: "A CI check for a build like 53", detail: "one reading on three matched reviews", sample: weightFor("cache-field", 0) },
      { id: "lifecycle", label: "The month-end audit's long run", detail: "600 file results, needed one at a time", sample: weightFor("lifecycle", 0) },
    ],
    kindOf: (item) => item.kind,
  },
  day: {
    name: "March volume",
    kind: "Rush",
    brief: "March is our busiest month: 45,000 reviews across 150 vendors, and Claude builds every one from your card. Here's what has to hold.",
    limits: { staffMinutes: 30, spendCents: 18000 },
    // Setting the grade, stamping a test file, running CI and starting the audit each take Cal two minutes.
    routeMinutes: { fits: 2 },
    // The bill comes from what the reviews cost: each placement's consequence carries `cents` from weigh() (billCents).
    personCents: 0,
    routeCents: {},
    handoffRoutes: [],
    allGoal: "Everything on the counter went where it belongs",
    stakeGoal: "No review overspent or past a signed limit",
    exposedGoal: "No review carried other vendors' records",
    normal,
    big,
    held: "Every review stayed inside my limits, the test files catch both faulty builds, and CI stops a build like 53. Claude keeps this card.",
    missed: "Not yet. Each line below names the part of the card that tipped the scale.",
    replacedName: "Build 53",
  },
  scene: { stake: "overspend", shape: "scales" },
  guide: {
    hand: {
      name: "The scales",
      goal: "Put each piece where it belongs, so every review stays inside Inez's limits and our test files catch a faulty build.",
      talk: [
        { line: "Claude reviews every vendor file we hold. Since build 53, our newest version of the reviewer, each review costs four times as much.", reply: "Anything else?" },
        { line: "Our test files, the ones every build must pass before it goes live, let build 41 through. It filed file 15's signed waiver as missing.", reply: "What do you need from me?" },
        { line: "Cal and I bring each piece to the counter before it goes to Claude. You decide where it goes, and the scale shows what it costs.", reply: "What counts as balanced?" },
        { line: "Three limits on every review: 94 of 100 decisions right, $0.02 or less, and 95 of every 100 answered within 2 seconds.", reply: "Open the scales" },
      ],
      steps: [
        "Cal or Inez says what's about to happen.",
        "Read the thing in the box. More details has the rest.",
        "Answer the question. The room marks where each answer acts.",
        "Read what the scale says, then Continue.",
      ],
    },
    setup: {
      name: "The weights card",
      goal: "Write every line of the weights card, then weigh a normal morning on it and see every review balance.",
      talk: [
        { line: "In March the reviews come by the thousand. Nobody's at the counter to place each piece, so the scale needs a standing card that does it for every review.", reply: "What's on the card?" },
        { line: "One line for each kind of piece that comes to the counter: what comes first, what the file carries, the model, the test files, what CI checks and the month-end audit. Anything you haven't met yet comes with an example.", reply: "Show me the card" },
      ],
      steps: [
        "Each page is one line of the card. The room turns to where it acts.",
        "Pick one option per page, from what you saw at the counter.",
        "Weigh a normal morning on the card and watch the scale.",
        "If something tipped the scale, it names the line that sent it. Change that line and weigh again.",
      ],
    },
    bigDay: {
      name: "March volume",
      goal: "Weigh March on your card and meet every goal listed below.",
      talk: [
        { line: "March is our busiest month. Thirty things cross the scale, 45,000 reviews behind them, and Claude handles every one from your card. Nobody places anything by hand.", reply: "What has to hold?" },
        { line: "No review overspent or past my limits, none carrying other vendors' records, Cal's 30 minutes and March's $180 kept. Build 53 weighs the same March beside your card.", reply: "Open March" },
      ],
      steps: [
        "Read the goals under “To hold March”, and your card above them.",
        "Guess which limit your card will come closest to; that opens March.",
        "If a goal is missed, open the lines that went wrong to see which part of the card tipped the scale, change it and weigh March again.",
      ],
    },
  },
};
