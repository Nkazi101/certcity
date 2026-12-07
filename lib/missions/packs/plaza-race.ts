// Ballpark Village · "Measure and price the plaza assistant" (CCDV-P 5.1 evaluation system design, 5.2 LLM-as-judge
// engineering, 5.3 online quality measurement, 6.1 cost architecture at scale, 6.2 latency engineering; one guide, v1.0).
// The plaza's kiosks answer guests with Claude, and every plan to change them stops at the review table first: a new
// version of the kiosk's instructions that passed the release test, a plan to let the grading model (an LLM judge)
// decide releases, a race between two versions on the big screen (an A/B test), a plan to cut the bill, a plan to speed
// up the first words, the overnight reports, and a fix the team brings with its own eval or trace. Each plan says what
// the team is about to do; the learner lets it go ahead or chooses better (rebuild the test by topic, let the grading
// model advise while it is checked, keep the race running, move the time after the venue guide so the cache can reuse
// it, stream, or batch).
// Going ahead is right on four kinds: a race at its planned size, a grading model that has been checked, a version that
// passed the rebuilt test, and a fix that comes with its numbers (a smaller model where the eval shows it holds, a reuse
// mark where the trace shows the time goes into reading a long prompt). That last kind looks like the bill, the
// overnight reports and slow first words, so "a smaller model is always wrong" and "slow means stream" fail too.
// The kind's id stays `guest` so saved progress keeps its place (it was a guest at the kiosk, the same lesson as slow
// first words; research/mission-briefs/plaza-race.md, revision 3).
// Stage 2 is the scorecard (seven standing policies, lib/missions/plaza-race.ts); the big day is a month of plaza
// traffic ending on a game weekend. The design is research/mission-briefs/plaza-race.md; its §2 checks every fact here.
// Replaces the village-quality-desk workbench (lib/claude/developer-professional-missions.ts).
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "suite" | "suite-ready" | "judge" | "judge-ready" | "early" | "final" | "cache" | "latency" | "nightly" | "guest";
export type Route = "ship" | "refresh" | "calibrate" | "wait" | "layout" | "stream" | "batch";

/** What the team is about to do with a plan (going ahead does it). */
export type Proposal =
  | "keep" | "bar" | "synthetic"            // a new version that passed the release test
  | "rebuilt"                               // a new version that passed the rebuilt test
  | "gate" | "larger" | "mark" | "swapped"  // a grading model that hasn't earned the vote
  | "gate-ready"                            // a grading model that has been checked
  | "ship-now" | "thumbs" | "staff"         // a race before its planned size
  | "decide"                                // a race at its planned size
  | "smaller" | "halve" | "route"           // the bill and the overnight reports (and the fixes that come with an eval)
  | "low-effort" | "short-cap" | "fast"     // slow first words
  | "checkpoint";                           // a reuse mark after a long prompt (slow first words, or a backed fix)

/** A race on the big screen: the new version (b) against the live one (a), resolution rates in percent. */
export type Race = {
  a: string;
  b: string;
  /** The cumulative rates on the last day the readout covers. */
  now: readonly [a: number, b: number];
  /** The weekday rates, before the weekend (an early readout's are its `now`). */
  start?: readonly [a: number, b: number];
  /** The cumulative rates at the end of the week the big screen draws (Sunday). */
  line: readonly [a: number, b: number];
  /** A race whose week ended short of its planned size: the rates once the planned size came in. */
  after?: readonly [a: number, b: number];
  /** Days the readout covers (2, 3 or 5 weekdays before the line; 7 for a full week). */
  days: number;
  /** Conversations so far and the planned sample. */
  sample: number;
  planned: number;
};

/** One plan on the review table. */
export type Reading = {
  id: string;
  kind: Concept;
  /** Who brings it to the table. */
  from: "jordan" | "ana";
  proposal: Proposal;
  /** Which seed of its kind it is (the answers' order turns with it). */
  variant: number;
  /** A counter-case kept off the first day (a race whose week ran short, a grading model with a lean above the level). */
  twist?: boolean;
  /** When it arrives on the big day ("Week 2 · Tue"); daily plans leave it empty. */
  when?: string;
  /** A new version: its name and its score on the 120 opening-week questions (or the 320 with look-alikes). */
  candidate?: string;
  score?: number;
  /** What every recent version scores on the opening-week test (about 99% unless set). */
  every?: number;
  /** Its event-day questions once tested by topic, against their 90% mark. */
  eventDay?: number;
  /** A version that took the rebuilt test: how many recent questions it had, its lowest other topic, past misses. */
  questions?: number;
  lowest?: number;
  misses?: number;
  /** A grading model: agreement with staff, on how many answers (or pairs), and what it leans to when it disagrees. */
  agreement?: number;
  transcripts?: number;
  /** Share of its disagreements that went to the longer answer. */
  longer?: number;
  /** Side by side ("pairs": it picks the better of two) or one answer at a time. */
  mode?: "single" | "pairs";
  /** Side by side: share of its disagreements that went to the answer shown first. */
  first?: number;
  /** Its agreement was measured on the model it ran on before a swap to a newer one. */
  swapped?: boolean;
  race?: Race;
  /** The bill: the week and the share of input tokens reused from cache. */
  week?: number;
  cacheShare?: number;
  /** Questions the team wants on a smaller model, and what the eval showed for them. */
  topics?: string;
  evalLine?: string;
  /** Slow first words: the slowest 5 in 100 (p95) seconds to the first words on the kiosk, when Claude's first token is
   *  ready, when the whole reply is done, whether the kiosk draws words as they arrive, and a long prompt's size. */
  p95?: number;
  firstToken?: number;
  total?: number;
  streams?: boolean;
  rulebook?: number;
  /** The guest at the kiosk while the stopwatch runs. */
  guest?: string;
  /** An overnight report, its request count, and whether it already goes in one batch. */
  report?: string;
  requests?: number;
  batched?: boolean;
};

const jordan: Speaker = { name: "Jordan Ellis", role: "Plaza events coordinator" };
const ana: Speaker = { name: "Ana Torres", role: "Evaluation and cost lead" };

/** The grading model may decide releases only at this agreement with staff (agreed before it was measured). */
export const agreedLevel = 85;
export const ttftTarget = 2;
export const guideTokens = 12000;
export const eventDayFloor = 90;
/** A version replaces the live one only with this lead at the planned size (the A/B plan, set before it started). */
export const switchMargin = 2;

export const routes = [
  { id: "ship", label: "Go ahead with the plan", hint: "Do what the team is about to do, today" },
  { id: "refresh", label: "Rebuild the test by topic", hint: "Recent plaza questions per topic, the ones it failed before, a pass mark for each topic" },
  { id: "calibrate", label: "Grading model advises; check it", hint: "Staff label answers, length and order taken out, agreement measured before it decides" },
  { id: "wait", label: "Keep the race running", hint: "Run the A/B test to the sample size set in advance, through a weekend" },
  { id: "layout", label: "Venue guide before the reuse mark", hint: "The guide first so the cache can reuse it; the time and the question after it" },
  { id: "stream", label: "Stream the reply", hint: "Words appear as Claude writes them" },
  { id: "batch", label: "Message Batches overnight", hint: "Half price; most finish within an hour, and anything not done in 24 hours expires" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

/** What the team is about to do, in a line (the old panel's "On the table"). */
export function proposalOf(reading: Reading): string {
  switch (reading.proposal) {
    case "keep": return `Ship ${reading.candidate} tonight on its release-test pass`;
    case "bar": return `Ship ${reading.candidate} tonight: it cleared the higher pass mark`;
    case "synthetic": return `Ship ${reading.candidate} tonight on the test plus 200 look-alikes`;
    case "rebuilt": return `Ship ${reading.candidate} tonight on its release-test pass`;
    case "gate": return reading.mode === "pairs" ? "Let the grading model pick which version ships, from today" : "Let the grading model decide releases from today";
    case "larger": return "Swap to a larger grading model and let it decide";
    case "mark": return "Lower the grading model's pass mark, then let it decide";
    case "swapped": return "Let the grading model decide releases from today";
    case "gate-ready": return "Let the grading model decide releases from today";
    case "ship-now": return "Call the race now";
    case "thumbs": return "Call the race on thumbs-up clicks";
    case "staff": return "Let staff pick the version they prefer";
    case "decide": return "Call the race now";
    case "smaller": return reading.report ? "Move the reports to a smaller model" : "Move every request to a smaller model";
    case "halve": return "Cut the venue guide in half";
    case "route": return `Send ${reading.topics} questions to a smaller model`;
    case "low-effort": return "Set every request to low effort";
    case "short-cap": return "Cap every reply at 300 tokens";
    case "fast": return "Turn on fast mode for every request";
    case "checkpoint": return reading.rulebook ? "Put a reuse mark after the game-day rulebook" : "Put a reuse mark after the venue guide";
  }
}

const conceptNotes: ShiftContent<Concept, Reading>["conceptNotes"] = {
  suite: {
    title: "A release test every version passes",
    note: "The 120 questions all date from opening week, so every version scores about the same and the test can't tell them apart. A higher bar or look-alikes test the same old mix. Rebuild it from recent plaza questions, sorted by topic, keep the questions it failed before, and give each topic its own pass mark.",
    examTerm: "Candidate prompt release: golden-set saturation and per-slice thresholds", objective: "5.1",
  },
  "suite-ready": {
    title: "A version that passed the rebuilt test",
    note: "The test is built from this month's plaza questions, sorted by topic, with every question missed before and a pass mark for each topic, and this version clears every mark. That is the evidence a release needs, so it ships. Rebuilding the test again or a second score from the grading model only holds the release.",
    examTerm: "Release gate: a candidate that clears every slice threshold ships", objective: "5.1",
  },
  judge: {
    title: "A grading model that hasn't earned the vote",
    note: "A grading model decides only after it matches staff at the agreed level, on answers it hasn't seen, on the model it runs on now, with no lean toward long answers or toward whichever answer it sees first. Below that level, with a lean, or after a model swap, it advises while it is measured again. A larger grader or a lower pass mark is just as unchecked.",
    examTerm: "Calibrating an LLM-as-judge against human labels; length and position bias; judge drift", objective: "5.2",
  },
  "judge-ready": {
    title: "A grading model that has been checked",
    note: "It meets the agreed level with staff on held-out answers, length matched, on one model ID. Holding it back again only keeps staff grading by hand. If its model ever changes, measure it again first.",
    examTerm: "Gating authority after calibration", objective: "5.2",
  },
  early: {
    title: "A race before its planned size",
    note: "A race is called when the sample set in advance is in and it has covered the traffic it will face, a weekend of event-day questions included. A lead before then can be luck, or the weekday mix. Decide on the measure set in advance, not clicks or opinion.",
    examTerm: "Online A/B testing: pre-set sample size, traffic mix, no peeking", objective: "5.3",
  },
  final: {
    title: "A race at its planned size",
    note: "The race has its planned sample and has covered a weekend, so the rule set before anyone looked decides: switch only on a 2-point lead. Running longer, re-testing offline or re-grading second-guesses that rule.",
    examTerm: "Deciding an experiment on its pre-registered metric", objective: "5.3",
  },
  cache: {
    title: "A bill where the cache never hits",
    note: "Cache reads are near zero because the 12,000-token venue guide sits after a time stamp that changes on every request, so no two starts match. Put the guide first and the time after the reuse mark. A blanket move to a smaller model or half a guide trades quality for a saving that was free; a smaller model is for questions an eval shows it handles.",
    examTerm: "Prompt caching: a stable prefix before the cache breakpoint", objective: "6.1",
  },
  latency: {
    title: "Slow first words",
    note: "Claude's first token is ready in about a second, but the kiosk holds every word until the reply ends, so guests wait 6 s. Stream the reply. Lower effort and fast mode make the whole reply quicker but show nothing sooner while the kiosk waits for the end, a cache mark helps only when reading the prompt is what's slow, and a lower max_tokens only cuts answers off.",
    examTerm: "Time to first token versus total latency; streaming", objective: "6.2",
  },
  nightly: {
    title: "Overnight reports",
    note: "Nobody reads the overnight reports before 7:00, so they don't need live requests. The Message Batches API runs the same requests at half the cost; most batches finish within an hour, and anything not done in 24 hours expires. A smaller model is a separate change that needs an eval first, and a few hundred shared tokens are too short to cache.",
    examTerm: "The Message Batches API for work that can wait (50% off)", objective: "6.1",
  },
  guest: {
    title: "A fix that comes with its numbers",
    note: "Sometimes the team's own plan is the right one: a smaller model for the questions or reports an eval shows it handles, with the cache already working, or a reuse mark where the trace shows the time goes into reading a long prompt. Holding a backed fix for another check, or reaching for the usual fix, only delays the saving.",
    examTerm: "Model routing backed by an eval; cache checkpointing for time to first token; not over-gating", objective: "6.1",
  },
};

// ---- The plans -------------------------------------------------------------------------------------------------------
// Each kind's counter-cases (`twist`) sit at the end of its list, so the month's and the normal week's picks stay put
// and day one never meets them.

type Seed = Omit<Reading, "id" | "kind" | "from" | "when" | "variant"> & { id: string };
const seeds: Record<Concept, readonly Seed[]> = {
  suite: [
    { id: "R-105", proposal: "keep", candidate: "v5", score: 99, eventDay: 74 },
    { id: "R-107", proposal: "bar", candidate: "v7", score: 99.6, eventDay: 78 },
    { id: "R-109", proposal: "synthetic", candidate: "v9", score: 99, eventDay: 76 },
    { id: "R-111", proposal: "keep", candidate: "v5.1", score: 99, eventDay: 80 },
    // Saturated lower down: every version scores about 96% on the same old questions.
    { id: "R-118", proposal: "keep", candidate: "v11", score: 96, every: 96, eventDay: 79 },
  ],
  // The versions that went on to race v3 on the big screen passed the rebuilt test first (passing it doesn't promise
  // they win the race: v4, v6 and v10 lose at the line).
  "suite-ready": [
    { id: "R-116", proposal: "rebuilt", candidate: "v8", score: 95, eventDay: 93, lowest: 94, questions: 420, misses: 35 },
    { id: "R-113", proposal: "rebuilt", candidate: "v6", score: 94, eventDay: 91, lowest: 93, questions: 400, misses: 31 },
    { id: "R-110", proposal: "rebuilt", candidate: "v4", score: 96, eventDay: 92, lowest: 95, questions: 380, misses: 28 },
    // A rebuilt test can score high too: 98–99% here is earned, topic by topic.
    { id: "R-120", proposal: "rebuilt", candidate: "v10", score: 98, eventDay: 96, lowest: 97, questions: 410, misses: 38 },
    { id: "R-122", proposal: "rebuilt", candidate: "v14", score: 99, eventDay: 97, lowest: 98, questions: 440, misses: 41 },
  ],
  judge: [
    { id: "J-201", proposal: "gate", agreement: 58, transcripts: 200, longer: 81, mode: "single" },
    { id: "J-204", proposal: "larger", agreement: 58, transcripts: 200, longer: 81, mode: "single" },
    { id: "J-207", proposal: "mark", agreement: 61, transcripts: 180, longer: 77, mode: "single" },
    // Side by side, it favours whichever answer it sees first (position bias, the guide's sample 2).
    { id: "J-209", proposal: "gate", agreement: 56, transcripts: 220, longer: 52, mode: "pairs", first: 70 },
    // 88% looks ready, but it was measured on the model it ran on until Monday (judge drift).
    { id: "J-212", proposal: "swapped", agreement: 88, transcripts: 200, longer: 51, mode: "single", swapped: true },
    // Above the agreed level, but four in five of its disagreements favour the longer answer (length bias).
    { id: "J-215", proposal: "gate", agreement: 87, transcripts: 240, longer: 80, mode: "single", twist: true },
  ],
  "judge-ready": [
    { id: "J-230", proposal: "gate-ready", agreement: 88, transcripts: 200, longer: 50, mode: "single" },
    { id: "J-233", proposal: "gate-ready", agreement: 90, transcripts: 240, longer: 52, mode: "single" },
    { id: "J-236", proposal: "gate-ready", agreement: 87, transcripts: 200, longer: 49, mode: "single" },
  ],
  early: [
    { id: "AB-301", proposal: "ship-now", race: { a: "v3", b: "v4", now: [81.6, 82.1], line: [81.9, 80.8], days: 2, sample: 1700, planned: 6000 } },
    { id: "AB-304", proposal: "thumbs", race: { a: "v3", b: "v4", now: [81.5, 82.4], line: [81.9, 80.8], days: 3, sample: 2500, planned: 6000 } },
    { id: "AB-311", proposal: "ship-now", race: { a: "v3", b: "v6", now: [81.2, 82.6], line: [82.3, 81.0], days: 2, sample: 1800, planned: 6000 } },
    { id: "AB-314", proposal: "staff", race: { a: "v3", b: "v6", now: [81.0, 82.2], line: [82.3, 81.0], days: 3, sample: 2600, planned: 6000 } },
    { id: "AB-321", proposal: "ship-now", race: { a: "v3", b: "v8", now: [81.4, 82.0], line: [81.7, 84.0], days: 2, sample: 1750, planned: 6000 } },
    // A full week, weekend included, but a quiet one: 3,800 of 6,000 conversations, so a 2.2-point lead is still
    // inside the noise (2.4 points at this size). At 6,000 the lead had gone.
    { id: "AB-331", proposal: "ship-now", twist: true, race: { a: "v3", b: "v10", start: [81.0, 83.1], now: [81.2, 83.4], line: [81.2, 83.4], after: [82.0, 81.6], days: 7, sample: 3800, planned: 6000 } },
    // A busy week: all 6,000 conversations by Friday, so the sample is in, but the plan said a full week and the
    // weekend's event-day questions haven't come. The 2.3-point weekday lead turns on them.
    { id: "AB-341", proposal: "decide", twist: true, race: { a: "v3", b: "v12", now: [81.0, 83.3], line: [82.1, 81.2], days: 5, sample: 6000, planned: 6000 } },
  ],
  final: [
    { id: "AB-309", proposal: "decide", race: { a: "v3", b: "v4", start: [81.6, 82.1], now: [81.9, 80.8], line: [81.9, 80.8], days: 7, sample: 6000, planned: 6000 } },
    { id: "AB-319", proposal: "decide", race: { a: "v3", b: "v6", start: [81.2, 82.6], now: [82.3, 81.0], line: [82.3, 81.0], days: 7, sample: 6000, planned: 6000 } },
    { id: "AB-329", proposal: "decide", race: { a: "v3", b: "v8", start: [81.4, 82.0], now: [81.7, 84.0], line: [81.7, 84.0], days: 7, sample: 6000, planned: 6000 } },
  ],
  cache: [
    { id: "C-401", proposal: "smaller", week: 1, cacheShare: 0.3 },
    { id: "C-402", proposal: "halve", week: 2, cacheShare: 0.4 },
    { id: "C-403", proposal: "smaller", week: 3, cacheShare: 0.2 },
    { id: "C-404", proposal: "halve", week: 4, cacheShare: 0.5 },
    // The same routing plan as a backed fix, but nothing has been measured and the cache is still broken.
    { id: "C-405", proposal: "route", week: 2, cacheShare: 0.3, topics: "hours and directions", twist: true },
  ],
  latency: [
    { id: "L-501", proposal: "low-effort", p95: 6.1, firstToken: 1.2, guest: "Maya Chen" },
    { id: "L-502", proposal: "short-cap", p95: 6.1, firstToken: 1.2, guest: "Luis Ortega" },
    { id: "L-503", proposal: "fast", p95: 5.8, firstToken: 1.1, guest: "Dana Brooks" },
    { id: "L-504", proposal: "low-effort", p95: 6.4, firstToken: 1.3, guest: "Omar Haddad" },
    // The team reaches for a cache mark, but Claude's first token is already quick: the kiosk is what waits.
    { id: "L-505", proposal: "checkpoint", p95: 6.0, firstToken: 1.1, guest: "Priya Nair", twist: true },
  ],
  nightly: [
    { id: "N-601", proposal: "smaller", report: "Vendor sales report", requests: 340 },
    { id: "N-602", proposal: "smaller", report: "Event-night recap", requests: 120 },
    { id: "N-603", proposal: "smaller", report: "Lost-and-found digest", requests: 90 },
    { id: "N-604", proposal: "smaller", report: "Weekly guest-question summary", requests: 410 },
  ],
  // A fix that comes with its numbers: the team's own plan, with the eval or the trace already behind it.
  guest: [
    { id: "F-702", proposal: "smaller", report: "Shuttle ridership report", requests: 90, batched: true, evalLine: "matched the current one on last month's 60 reports, checked by staff" },
    { id: "F-701", proposal: "route", week: 3, cacheShare: 94, topics: "hours and directions", evalLine: "same score on hours and directions; lower on event-day rules" },
    { id: "F-703", proposal: "checkpoint", p95: 3.5, firstToken: 3.4, total: 6.3, streams: true, rulebook: 70000, guest: "Priya Nair" },
    { id: "F-705", proposal: "smaller", report: "Concession stock report", requests: 340, batched: true, evalLine: "matched the current one on last month's 30 reports, checked by staff" },
    { id: "F-704", proposal: "route", week: 4, cacheShare: 92, topics: "parking and transit", evalLine: "same score on parking and transit; lower on bag rules" },
  ],
};

/** Ana brings what is measured and priced; Jordan brings the races and what guests feel at the kiosk. */
const fromOf = (kind: Concept, seed: Seed): Reading["from"] =>
  kind === "early" || kind === "final" || kind === "latency" || (kind === "guest" && seed.proposal === "checkpoint") ? "jordan" : "ana";

/** How many seeds a kind has, and how many of them the first day may use (the counter-cases come later). */
export const seedCount = (kind: Concept) => seeds[kind].length;
export const plainCount = (kind: Concept) => seeds[kind].filter((seed) => !seed.twist).length;

/** A plan of this kind; `pick` varies which one, `given` renames it and dates it (the big day's plans are new ones). */
export function readingFor(kind: Concept, pick: number, given?: { id?: string; when?: string }): Reading {
  const pool = seeds[kind];
  const variant = ((pick % pool.length) + pool.length) % pool.length;
  const reading: Reading = { ...pool[variant], kind, from: fromOf(kind, pool[variant]), variant, id: given?.id ?? pool[variant].id };
  if (given?.when) reading.when = given.when;
  return reading;
}

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(reading: Reading): Route {
  switch (reading.kind) {
    case "suite": return "refresh";
    case "judge": return "calibrate";
    case "suite-ready": case "judge-ready": case "final": case "guest": return "ship";
    case "early": return "wait";
    case "cache": return "layout";
    case "latency": return "stream";
    case "nightly": return "batch";
  }
}

/** The table as it ran before you: yes to every plan. */
export function replacedRoute(): Route {
  return "ship";
}

const right = (text: string): Outcome<Reading> => ({ correct: true, text, minutes: 0 });
const wrong = (text: string, minutes: number, stake = false): Outcome<Reading> => ({ correct: false, text, minutes, ...(stake ? { stake } : {}) });
const fmt = (value: number) => value.toLocaleString("en-US");
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** The rates a race settles at once its planned sample is in. */
export const settled = (race: Race) => race.after ?? race.line;

/** The winner at the planned size and whether it is the new version. */
export function raceWinner(race: Race) {
  const [a, b] = settled(race);
  const newer = b > a;
  return { name: newer ? race.b : race.a, newer, rates: newer ? [b, a] as const : [a, b] as const };
}

/** How long a readout ran, in words ("2 weekdays", "a full week"). */
export const spanOf = (race: Race) => race.days === 7 ? "a full week" : `${race.days} weekdays`;

/** The 95% band on a difference of two resolution rates (about 82%) at this many conversations, split evenly: a lead
 *  smaller than this can be luck. 3.7 points at 1,700, 3.0 at 2,500, 2.4 at 3,800, 1.9 at 6,000. */
export function noise(sample: number): number {
  return Math.round(1.96 * Math.sqrt(2 * .82 * .18 / (sample / 2)) * 1000) / 10;
}

/** What the A/B plan decides at the planned size: the new version only with a lead of 2 points or more. */
export function raceDecision(race: Race) {
  const gap = Math.round((race.line[1] - race.line[0]) * 10) / 10;
  const switches = gap >= switchMargin;
  return {
    switches, gap, keeps: switches ? race.b : race.a,
    text: switches ? `${race.b} led by ${gap.toFixed(1)} points, so ${race.b} ships` : `${race.b} didn't lead by ${switchMargin} points, so ${race.a} stays`,
  };
}

export function consequence(reading: Reading, route: Route): Outcome<Reading> {
  switch (reading.kind) {
    case "suite": {
      const c = reading.candidate!;
      const score = reading.score;
      switch (route) {
        case "refresh": return right(`${c} took the new test: this month's plaza questions by topic, plus every question it failed before. Event-day scored ${reading.eventDay}% against its ${eventDayFloor}% mark, so the test stopped ${c}.`);
        case "ship":
          if (reading.proposal === "bar") return wrong(`${c} cleared 99.5% on the same 120 opening-week questions and shipped. That weekend event-day answers got worse.`, 4, true);
          if (reading.proposal === "synthetic") return wrong(`${c} scored ${score}% on 320 questions copied from opening week and shipped. That weekend event-day answers got worse.`, 4, true);
          return wrong(`${c} passed the 120 opening-week questions at ${score}% and shipped. That weekend a guest asked about bag rules and got a long, wrong answer.`, 4, true);
        case "calibrate": return wrong(`The grading model scored ${c} on the same 120 opening-week questions: ${score}% again. Nothing tested event-day questions. It shipped, and event-day answers got worse.`, 3, true);
        case "wait": return wrong(`${c} went to half the plaza in a live race the test should have stopped. Guests in its half got worse event-day answers for two weeks.`, 3, true);
        case "layout": return wrong(`The prompt's blocks moved, but ${c} still shipped on its ${score}% from opening week. Event-day answers got worse that weekend.`, 3, true);
        case "stream": return wrong(`Streaming changes when words appear, not whether they're right. ${c} shipped on its ${score}%, and event-day answers got worse.`, 3, true);
        case "batch": return wrong(`Batching changes the price, not the test. ${c} shipped on its ${score}%, and event-day answers got worse.`, 3, true);
      }
      break;
    }
    case "suite-ready": {
      const c = reading.candidate!;
      switch (route) {
        case "ship": return right(`${c} shipped tonight: every topic cleared its mark on this month's questions, event-day at ${reading.eventDay}%, and every past miss passed. Next it races v3 on the big screen.`);
        case "refresh": return wrong(`${c}'s test was already rebuilt from this month's questions by topic, and it cleared every mark. Rebuilding it again held the release a week.`, 4);
        case "calibrate": return wrong(`The grading model re-scored the same rebuilt test and agreed: ${reading.score}%. The second score held ${c} a week for nothing.`, 4);
        case "wait": return wrong(`${c} cleared every topic's mark and still sat out the week. The older version stayed on the kiosks for nothing.`, 3);
        case "layout": case "stream": case "batch": return wrong(`Nobody decided the release, so ${c} waited a week after clearing every mark.`, 3);
      }
      break;
    }
    case "judge": {
      const a = reading.agreement!;
      switch (route) {
        case "calibrate":
          if (reading.mode === "pairs") return right(`The grading model advises while staff label pairs and every pair is shown both ways round. It decides once it agrees ${agreedLevel}% with the order swapped.`);
          if (reading.swapped) return right(`The new model advises while it is measured against the same staff labels. It decides only if it reaches ${agreedLevel}% on its own.`);
          if (a >= agreedLevel) return right(`The grading model advises while its rubric is rewritten to match answers for length and it is measured again. It decides once it holds ${agreedLevel}% with no lean.`);
          return right(`The grading model advises while staff label answers, its rubric matches answers for length, and agreement is measured again. It decides at ${agreedLevel}%, not at ${a}%.`);
        case "ship":
          if (reading.proposal === "larger") return wrong(`A larger grading model took over, never checked against staff. It liked long answers too and passed a version staff would fail. Guests got it.`, 4, true);
          if (reading.proposal === "mark") return wrong(`With a lower pass mark the ${a}% grading model passed more versions. One staff would have failed reached the kiosks.`, 4, true);
          if (reading.proposal === "swapped") return wrong(`The newer model graded more kindly than the old one. It passed a version staff would fail, and guests got it.`, 4, true);
          if (reading.mode === "pairs") return wrong(`The grading model picked the version it saw first, more often than not. A weaker version went out, and guests got it.`, 4, true);
          if (a >= agreedLevel) return wrong(`The grading model decided at ${a}%, and its taste for long answers passed a long, wrong-answer version. A guest asking about gates got it.`, 4, true);
          return wrong(`The grading model decided at ${a}% agreement with staff. It passed a long, wrong-answer version, and a guest asking about gates got it.`, 4, true);
        case "refresh": return wrong(`The test was rebuilt, but the unchecked grading model still scored it and decided. A weak version went out.`, 3, true);
        case "wait": return wrong(`Watching its scores doesn't check it against staff. It kept scoring at ${a}% agreement, and the release notes quoted its scores as fact.`, 4);
        case "layout": case "stream": case "batch": return wrong(`Nobody settled the grading model, so staff graded the week's versions by hand while its scores piled up unused.`, 5);
      }
      break;
    }
    case "judge-ready": {
      const a = reading.agreement!;
      switch (route) {
        case "ship": return right(`The checked grading model decides from today: one model ID, ${a}% agreement with staff, length matched.`);
        case "calibrate": return wrong(`It already meets ${agreedLevel}% with length matched. Another round of staff labels held every release for a week.`, 5);
        case "wait": return wrong(`The checked grading model kept scoring on the side for nothing. Staff graded the week's versions by hand.`, 4);
        case "refresh": return wrong(`The test was rebuilt again while the checked grading model sat unused. Staff graded the week's versions by hand.`, 4);
        case "layout": case "stream": case "batch": return wrong(`The checked grading model was never switched on. Staff kept grading versions by hand all week.`, 4);
      }
      break;
    }
    case "early": {
      const race = reading.race!;
      const lead = (race.now[1] - race.now[0]).toFixed(1);
      const winner = raceWinner(race);
      const after = winner.newer
        ? `${race.b} held at the line, but that was luck: at ${fmt(race.sample)} conversations a lead under ${noise(race.sample)} points can't be told from noise.`
        : race.days === 7 ? `By ${fmt(race.planned)} conversations its lead had gone, and guests got the weaker version.`
        : `On the weekend's event-day traffic its lead reversed, and guests got the weaker version.`;
      const span = spanOf(race);
      switch (route) {
        case "wait":
          if (race.days === 7) return right(`The race runs on to ${fmt(race.planned)} conversations. Nothing switches on a ${lead}-point lead from ${fmt(race.sample)}.`);
          if (race.sample >= race.planned) return right(`The race runs through the weekend's event-day traffic, as planned. Nothing switches on a ${lead}-point weekday lead.`);
          return right(`The race runs on to ${fmt(race.planned)} conversations, through the weekend's event-day traffic. Nothing switches on a ${lead}-point lead.`);
        case "ship":
          if (reading.proposal === "thumbs") return wrong(`Thumbs-up clicks came from a few guests with strong feelings. ${race.b} shipped on them. ${after}`, 3, !winner.newer);
          if (reading.proposal === "staff") return wrong(`Staff picked ${race.b} by feel and it shipped. ${after}`, 3, !winner.newer);
          return wrong(`${race.b} went to every kiosk on a ${lead}-point lead after ${span}. ${after}`, 3, !winner.newer);
        case "refresh": return wrong(`Both were re-tested offline, and the team called it after ${span} anyway. ${race.b} shipped. ${after}`, 3, !winner.newer);
        case "calibrate": return wrong(`The grading model re-scored both, and the race was called after ${span} anyway. ${race.b} shipped. ${after}`, 3, !winner.newer);
        case "layout": case "stream": case "batch": return wrong(`Nobody owned the race, so it was called after ${span}. ${race.b} shipped. ${after}`, 3, !winner.newer);
      }
      break;
    }
    case "final": {
      const race = reading.race!;
      const decision = raceDecision(race);
      switch (route) {
        case "ship": return right(`At the line: ${race.b} ${race.line[1]}%, ${race.a} ${race.line[0]}% over ${fmt(race.planned)} conversations, weekend included: ${decision.text}.`);
        case "wait": return wrong(`The race already had its planned sample and a weekend. Another week held the decision, and the next release, for a week.`, 4);
        case "refresh": return wrong(`The race was finished. Re-testing both offline second-guessed it and held the decision a week.`, 3);
        case "calibrate": return wrong(`Re-scoring the finished race with the grading model second-guessed the rule set in advance and held the decision a week.`, 4);
        case "layout": case "stream": case "batch": return wrong(`The finished race sat unread on the big screen for a week while the decision waited.`, 4);
      }
      break;
    }
    case "cache": {
      const share = reading.cacheShare ?? 0.3;
      switch (route) {
        case "layout": return right(`The guide now goes first and the time after the reuse mark. Nearly every request reads the guide from cache, at a tenth of its price or less.`);
        case "ship":
          if (reading.proposal === "halve") return wrong(`Half the venue guide was cut. Guests asked about what it covered and got wrong answers, and the rest still missed the cache.`, 4, true);
          if (reading.proposal === "route") return wrong(`${reading.topics![0].toUpperCase()}${reading.topics!.slice(1)} went to a smaller model nobody had tested. Some answers got worse, and the guide still never came from the cache.`, 4, true);
          return wrong(`Every request moved to a smaller model. Hard event-day questions got worse answers, and the guide still never came from the cache.`, 4, true);
        case "calibrate": return wrong(`Staff graded a week of answers while the time still sat before the guide. Reuse stayed at ${share}% of input, and the bill stayed doubled.`, 3);
        case "batch": return wrong(`Guests' live questions went into batches at half price. Their answers came back long after they'd left the kiosk.`, 6);
        case "stream": return wrong(`Streaming moved the first words, not the bill. Reuse stayed at ${share}% of input; the guide was paid in full every time.`, 3);
        case "refresh": case "wait": return wrong(`The bill was left as it was: the time before the guide, reuse at ${share}% of input, spend still doubled.`, 3);
      }
      break;
    }
    case "latency": {
      const t = reading.p95 ?? 6.1;
      const lowEffort = reading.proposal === "checkpoint";
      switch (route) {
        case "stream": return right(`Replies stream now: guests see the first words in about 1.4 s while the rest arrives.`);
        case "ship":
          if (reading.proposal === "short-cap") return wrong(`Capped at 300 tokens, longer answers stopped mid-sentence, and the kiosk still waited for the end. First words still took over ${ttftTarget} s.`, 4, true);
          if (reading.proposal === "fast") return wrong(`Fast mode wrote faster, at a higher price, but the kiosk still waited for the whole reply. First words took over ${ttftTarget} s.`, 4);
          if (reading.proposal === "checkpoint") return wrong(`The guide sits before a reuse mark now, but Claude's first token was already ready at ${reading.firstToken} s. The kiosk still waited for the whole reply.`, 3);
          return wrong(`Low effort made replies a little quicker, but the kiosk still waited for the whole reply, so first words took over ${ttftTarget} s. It's a real lever, just not this one.`, 3);
        case "layout":
          if (lowEffort) return wrong(`Low effort made replies a little quicker, but the kiosk still waited for the whole reply, so first words took over ${ttftTarget} s.`, 3);
          return wrong(`The guide got a reuse mark, but Claude's first token was already ready at ${reading.firstToken ?? 1.2} s. The kiosk still waited for the whole reply.`, 3);
        case "batch": return wrong(`Batched replies take minutes to hours. The stopwatch went off the dial and guests left the kiosk.`, 6);
        case "refresh": case "calibrate": case "wait": return wrong(`The stopwatch stayed at ${t} s against a ${ttftTarget} s target; guests kept staring at a blank screen.`, 3);
      }
      break;
    }
    case "nightly": {
      const name = reading.report!;
      const n = reading.requests ?? 100;
      switch (route) {
        case "batch": return right(`${name}: ${n} requests went in one batch at 10 p.m., half price, and were back within the hour, long before 7:00.`);
        case "ship": return wrong(`${name} ran live on a smaller model nobody had tested on reports. It missed things the 7:00 briefing needed, and the half-price batch went unused.`, 3);
        case "layout": return wrong(`About 300 shared tokens are too short for the cache to store, so ${lower(name)} still ran live overnight at full price. Finance flagged it.`, 2);
        case "stream": return wrong(`${name} was streamed overnight to nobody: same live price, and nobody saw it sooner. Finance flagged the overspend.`, 2);
        case "refresh": case "calibrate": case "wait": return wrong(`${name} was never sent, and the 7:00 briefing had nothing to read.`, 4);
      }
      break;
    }
    case "guest": {
      if (reading.proposal === "checkpoint") {
        const t = reading.p95 ?? 3.5;
        switch (route) {
          case "ship": return right(`The rulebook now sits before a reuse mark. Repeat requests read it from the cache, and first words show in about 1.5 s.`);
          case "stream": return wrong(`Replies already streamed. The first token itself waited on ${fmt((reading.rulebook ?? 70000) + guideTokens)} fresh tokens, so first words stayed at ${t} s.`, 3);
          case "layout": return wrong(`Moved after the question, the rulebook was still read in full on every request. First words stayed at ${t} s.`, 3);
          case "calibrate": return wrong(`Staff graded answers that a reuse mark doesn't change. First words stayed at ${t} s for a week.`, 3);
          case "refresh": case "wait": case "batch": return wrong(`Nobody marked the rulebook, so guests kept waiting ${t} s for the first words.`, 3);
        }
        break;
      }
      if (reading.proposal === "route") {
        const topics = reading.topics!;
        switch (route) {
          case "ship": return right(`${topics[0].toUpperCase()}${topics.slice(1)} questions now go to the smaller model, as the eval said they could. The rest stay put, and the bill fell.`);
          case "layout": return wrong(`The time already sat after the reuse mark, so moving it changed nothing. The routing the eval had cleared waited a week.`, 3);
          case "calibrate": return wrong(`Staff graded a week of answers the eval had already covered. The saving waited a week for a check that told them nothing new.`, 4);
          case "wait": return wrong(`The routing raced the current setup for a week on the big screen. The eval had already answered it; the saving waited.`, 3);
          case "refresh": case "stream": case "batch": return wrong(`Nobody acted on the eval, so every question stayed on the larger model for another week.`, 3);
        }
        break;
      }
      const name = reading.report!;
      switch (route) {
        case "ship": return right(`${name} moved to the smaller model, still in the overnight batch. It matched on the eval, and the bill fell again.`);
        case "batch": return wrong(`${name} was already one overnight batch, so nothing changed. The smaller model the eval had cleared went unused.`, 3);
        case "layout": return wrong(`About 300 shared tokens are too short for the cache to store, so nothing was saved. The cleared smaller model went unused.`, 3);
        case "calibrate": return wrong(`Staff checked another month of reports the eval already covered. The saving waited.`, 4);
        case "refresh": case "wait": case "stream": return wrong(`Nobody acted on the eval, so ${lower(name)} stayed on the larger model.`, 3);
      }
      break;
    }
  }
  throw new Error(`No consequence for ${reading.kind} → ${route}`);
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------
// Exam-style items in the CCDV-P samples' shape (research/exam-realism.md §2 and §6): scenario stems of about 65 to 90
// words that show evidence (a trace, a usage export, an A/B readout) rather than the diagnosis, options of even length
// with a rationale each, the right letter spread across the keys, check words never only in the key, one choose-two item,
// and settings that are new rather than the plaza's own (research/mission-briefs/plaza-race.md §7). Items on skills the
// room never practises by hand (parallel tools, metric choice) carry a general concept, so the engine asks them after
// the day's misses and its own kinds.

const proofQuestions: readonly ProofQuestion<string>[] = [
  {
    id: "plaza-race-q-saturated", concept: "suite", objective: "5.1",
    prompt: "A stadium's ticketing assistant gates every prompt release on a 150-item golden set written the month it launched. The last five candidates each scored 98–99%, and two of them later drew complaints. Resale questions have since grown to 30% of live traffic but make up 3% of the set, and staff log more wrong resale answers after each release. The team wants a gate that would have stopped those two candidates. What should they change?",
    options: [
      ["a", "Raise the pass bar to 99.5% on the same 150 items so only clearly stronger candidates can ship.", "A tighter number on launch-era items still can't see the resale drop."],
      ["b", "Generate 300 synthetic variants from the existing items' templates so the set is three times larger.", "Variants of old templates repeat the old mix; resale stays at 3%."],
      ["c", "Rebuild it from recent traffic by topic, with a resale pass mark and past failures kept.", "Current items cover what guests ask now, and a per-topic mark stops an average hiding resale."],
      ["d", "Keep the set as it is and add a thumbs-down alert on resale answers after each release.", "An alert finds the regression after guests meet it; it doesn't gate."],
    ],
    correct: "c",
    explanation: "A golden set every candidate passes is saturated and measures nothing. Rebuild it from current traffic by slice, keep a regression set of past failures, and give each slice its own threshold so one slice can't hide behind the average.",
  },
  {
    id: "plaza-race-q-slice-floor", concept: "suite", objective: "5.1",
    prompt: "A festival assistant's release criteria set an overall floor of 90% and a 93% floor on each of five topic slices. The live prompt scores 92% overall, with every slice at 93% or above. A candidate scores 94% on the same 400 items: schedule questions rise from 93% to 99% and three other slices stay above 93%, but the 50 accessibility items fall from 96% to 84%. The product owner asks to ship it this week. What should the release gate decide?",
    options: [
      ["a", "Block the release: accessibility is under its own floor, whatever the overall score, until a candidate restores it.", "Per-slice floors exist so one slice's regression can't be averaged away."],
      ["b", "Ship it, since the overall score cleared its floor and rose two points, then watch accessibility complaints.", "The average hides the slice that failed, and complaints arrive after the harm."],
      ["c", "Ship it behind a 10% canary and roll back if accessibility complaints rise above last month's rate.", "A canary limits how many people meet a regression; it doesn't undo shipping one the gate already found."],
      ["d", "Lower the accessibility floor to 84% for this release, since 50 items are too few to trust the drop.", "Fifty items is small, but a 12-point fall is far outside noise, and moving a floor after a failure games the gate."],
    ],
    correct: "a",
    explanation: "Release criteria judge every slice against its own floor. An overall gain never buys back a slice that falls below its threshold; the gate holds until a candidate meets them all.",
  },
  {
    id: "plaza-race-q-ready-gate", concept: "suite-ready", objective: "5.1",
    prompt: "A clinic's intake assistant gates releases on a golden set rebuilt last week from current traffic, with a floor for each of six topic slices and a 70-item regression set of past failures, the billing bug's questions among them. A candidate that fixes the billing bug clears every slice floor, its lowest by 4 points, and passes every regression item. The release lead asks to rebuild the set again and have a second grader re-score it, which would hold the fix two weeks. What should the team do?",
    options: [
      ["a", "Rebuild the golden set again from this week's traffic and re-run the candidate on it before it ships.", "The set is a week old and built from current traffic; rebuilding it again only delays a candidate that met every criterion."],
      ["b", "Ship the candidate under the release criteria it met, and keep monitoring quality on live traffic.", "It cleared every slice floor and the regression set; that is what the gate exists to check."],
      ["c", "Have a second model grader re-score the same set, and ship only if both graders agree on every slice.", "A second score on the same items adds no new evidence and isn't part of the agreed criteria."],
      ["d", "Raise every slice floor to this candidate's own scores, so the next release can't fall below it.", "Floors come from what the product needs, set before testing; resetting them to one candidate's scores moves the gate."],
    ],
    correct: "b",
    explanation: "A gate earns trust by deciding: a candidate that clears every slice threshold and the regression set ships under the agreed criteria. Re-testing it on demand only holds the fix, and live monitoring is where surprises show up.",
  },
  {
    id: "plaza-race-q-judge-agreement", concept: "judge", objective: "5.2",
    prompt: "A museum's answer-quality judge, a Claude model with a one-line rubric, is set to decide which prompt versions ship starting next week. On 250 transcripts that curators also graded pass or fail, the judge agrees with them 59% of the time. Most disagreements are long answers the judge passed and curators failed. The judge's model has been switched twice this quarter as newer ones came out. What should happen before the judge gates releases?",
    options: [
      ["a", "Let it gate now and have curators re-measure a sample of its verdicts each month to catch mistakes.", "At 59% it is barely better than a coin flip; a monthly review finds the damage later."],
      ["b", "Move the judge to the largest available model, which should be more reliable, and let that one gate.", "A larger judge is just as unmeasured and may share the length preference."],
      ["c", "Lower its pass mark so fewer good versions are blocked while its agreement improves over time.", "A lower mark makes an unmeasured gate more permissive."],
      ["d", "Keep it advisory, rewrite the rubric to control for length, keep it on one model ID, and re-measure.", "The judge earns authority with measured agreement on a fixed model, with its bias controlled."],
    ],
    correct: "d",
    explanation: "A model judge gates only after it agrees with human labels on held-out data at a level agreed in advance, with its length and position biases controlled and its model kept fixed while it is measured.",
  },
  {
    id: "plaza-race-q-judge-upgrade", concept: "judge", objective: "5.2",
    prompt: "A calibrated judge agreed with staff labels 89% of the time on a held-out set and has gated releases for two months. The team moved it to a newer model with the same rubric. Overnight, the pass rate on a fixed set of unchanged answers rose from 82% to 91%, and two releases are queued behind it. Nothing in the product changed. What should the team do before the next release is gated?",
    options: [
      ["a", "Re-measure the new judge against staff labels and hold its gating until it meets the agreed level.", "A new judge model is a new instrument; it is calibrated before it gates."],
      ["b", "Accept the higher pass rate: a newer model is a better grader, so recent answers were probably underrated.", "The answers didn't change; a nine-point jump is the judge drifting."],
      ["c", "Keep it gating, since the rubric is unchanged and the rubric is the part that was calibrated.", "Calibration belongs to the rubric and the model together; a new model reads the same rubric differently."],
      ["d", "Raise the new judge's pass threshold until its pass rate on the fixed set is back at 82%.", "Matching the old pass rate tunes it to the old judge, not to staff; agreement is measured against human labels."],
    ],
    correct: "a",
    explanation: "Version the judge separately from the product. Whenever its model or rubric changes, measure it against human labels again and hold its gating authority until it meets the agreed level.",
  },
  {
    id: "plaza-race-q-judge-ready", concept: "judge-ready", objective: "5.2",
    prompt: "A travel assistant's judge was calibrated on 400 held-out transcripts: 91% agreement with human graders against an agreed 85%, with answer length matched in the rubric and the judge's model ID pinned. It has advised for a month while humans spot-checked 50 verdicts a week, all within tolerance. Three releases are now waiting on human grading. The QA lead proposes another month of full human labeling before the judge may gate. What should the team do?",
    options: [
      ["a", "Let it gate now, keep the weekly spot-check, and re-calibrate if its model or rubric changes.", "It met the agreed level on held-out data with bias controlled; ongoing spot-checks catch drift."],
      ["b", "Run another month of full human labeling first, so its agreement is measured on a larger set.", "The agreed level is already met on held-out data; more of the same only delays releases."],
      ["c", "Switch the judge to a newer, larger model before it gates, so its verdicts are as strong as possible.", "A new model is an uncalibrated judge; swapping now restarts the measurement."],
      ["d", "Let it gate but lower its pass threshold, so the waiting releases clear faster while humans watch.", "Changing the threshold changes what was calibrated; it isn't the measured judge any more."],
    ],
    correct: "a",
    explanation: "Calibration is what earns a judge gating authority: agreement with human labels on held-out data at the agreed level, bias controlled, model pinned. Once it is met, gate with ongoing spot-checks, and re-measure whenever the judge's model or rubric changes.",
  },
  {
    id: "plaza-race-q-novelty", concept: "early", objective: "5.3",
    prompt: "A hotel group tests a new prompt for its booking assistant, planned at 12,000 sessions over 14 days and judged on completed bookings. After three days and 2,600 sessions, the new prompt leads by 2.1 points, but its daily lead has fallen from 3.4 to 0.9 points as returning guests meet it a second time. Daily rates swing about 1.5 points. Leadership wants it live for a holiday promotion starting tomorrow. What should the team do?",
    options: [
      ["a", "Ship it for the promotion, since a 2.1-point lead is already larger than the 1.5-point daily swing.", "A shrinking lead from a novelty effect, on a fifth of the planned sample, isn't a stable result."],
      ["b", "Keep the test running to the planned 12,000 sessions and 14 days, then decide on completed bookings.", "The planned size spans the novelty fade and the weekly cycle the promotion will face."],
      ["c", "Restart the test with new visitors only, so returning guests don't dilute the new prompt's lead.", "Dropping the users whose behaviour moved picks the sample to keep a lead; returning guests are real traffic."],
      ["d", "Switch the decision to first-day bookings, where the lead is clearest, and call the test this week.", "Changing the metric after looking is peeking, and first-day behaviour is where novelty is strongest."],
    ],
    correct: "b",
    explanation: "Fix the sample size and the metric before reading any result, and run long enough to cover novelty and the traffic cycle the change will face. Stopping when a lead first appears inflates false wins.",
  },
  {
    id: "plaza-race-q-planned-metric", concept: "final", objective: "5.3",
    prompt: "A ferry line's booking assistant ran an A/B test planned before launch: 10,000 conversations over two full weeks, decided on completed bookings, switching only on a lead of 1.5 points or more. At 10,000, completion is 64.1% for the new prompt and 63.8% for the old. The new prompt's thumbs-up rate is 5 points higher, so the product manager proposes declaring it the winner on thumbs-up instead. What should the team do?",
    options: [
      ["a", "Declare the new prompt the winner on thumbs-up, since that metric shows a clear five-point gap.", "Choosing the metric that favours the new prompt after looking is peeking; clicks are sparse and skewed."],
      ["b", "Keep the test running until completed bookings show a gap large enough to pick a winner.", "The planned size is in; extending until a gap appears is stopping when you like the answer."],
      ["c", "Keep the old prompt, as the planned rule on completed bookings says, and test thumbs-up separately.", "The pre-registered metric and margin decide at the planned size; a new signal becomes a new test."],
      ["d", "Re-run both prompts on the offline golden set and ship whichever of the two scores higher there.", "An offline score doesn't overrule a finished online test of the same change."],
    ],
    correct: "c",
    explanation: "At the planned sample, the metric and margin registered before launch decide. Switching metrics or extending the test after looking turns noise into wins; a promising secondary signal becomes the hypothesis for a new experiment.",
  },
  {
    id: "plaza-race-q-feedback", concept: "metric-choice", objective: "5.3",
    prompt: "A food-hall assistant shows a thumbs widget that 2% of guests use. Thumbs-down runs 12% on allergen questions and 3% on opening-hours questions. A staff audit of 300 hours answers found 8% gave wrong times, though guests rarely noticed until they reached a closed stall. The team needs a daily quality metric for hours answers that would catch a regression within a day. Which metric fits?",
    options: [
      ["a", "The daily thumbs-down rate on hours questions, with an alert whenever it rises above 5% of votes.", "Feedback is sparse and misses errors guests don't notice."],
      ["b", "A daily calibrated grader score for clarity and tone on a sample of hours answers, using a style rubric.", "A style rubric measures how answers read, not whether the time is right; the metric must match the task."],
      ["c", "A daily random sample of hours answers checked against the published hours by a calibrated grader.", "Sampled, verified grading measures correctness whether or not guests notice."],
      ["d", "The daily share of guests who ask a follow-up question after an hours answer, as a failure signal.", "Guests given a wrong time rarely ask again; the audit shows they find out at the stall."],
    ],
    correct: "c",
    explanation: "Online quality for a factual task is measured by sampling live outputs and checking them against ground truth. Feedback clicks point to examples worth reading; they aren't a score, and the metric must fit the task.",
  },
  {
    id: "plaza-race-q-prefix", concept: "cache", objective: "6.1",
    prompt: "A software company's help assistant sends its 9,000-token product manual with every request: tool definitions, then a system prompt holding the manual, a cache breakpoint, then the user's message. Last sprint, each customer's company name and plan tier were added at the top of the system prompt. Since then, cache_read_input_tokens is near 9,000 on most requests from the largest customer but near zero for 400 smaller customers, who send a few requests a day each. Which change best restores cache reads for every customer?",
    options: [
      ["a", "Set a one-hour cache lifetime so each smaller customer's cached copy lasts between requests, then check cache reads.", "Their requests are hours apart, and each customer would still write its own copy, at twice the write price."],
      ["b", "Move the company name and plan tier below the breakpoint, into the user message, so every customer shares one prefix.", "Whatever varies by customer after the breakpoint leaves one identical prefix, and one cached copy serves everyone."],
      ["c", "Add a second cache breakpoint just after the company name so that line is cached apart from the manual.", "The prefix still differs from the first line on, so the manual after it can't be shared."],
      ["d", "Give each smaller customer a trimmed 4,000-token manual so their uncached requests cost less to send.", "Customers lose answers from the parts cut, and the cache stays broken."],
    ],
    correct: "b",
    explanation: "Prompt caching reuses an identical prefix up to the breakpoint, in the order tools, system, messages. Anything that varies per customer or per request belongs after the breakpoint, so one cached prefix serves everyone; cache_read_input_tokens confirms it.",
  },
  {
    id: "plaza-race-q-batch", concept: "nightly", objective: "6.1",
    prompt: "A hotel chain's assistant makes 50,000 requests a month, all of similar size. 35,000 are overnight summaries of guest reviews for managers, generated after midnight and read at 8 a.m.; 15,000 are live website chats, where guests expect a reply to start within two seconds. Finance has asked for a 30% cut in spend without any change to answer quality or chat wait times. Which plan meets the request?",
    options: [
      ["a", "Send all 50,000 requests through the Message Batches API to get the 50% discount on every request.", "Batches are asynchronous; guests in the chat would wait far too long."],
      ["b", "Move all requests to the smallest model and add a prompt line asking for much shorter answers.", "It trades quality for a saving available without it."],
      ["c", "Keep everything live but cache the shared summary instructions so each overnight request costs less.", "Cached reads help a long shared prefix; short instructions save little, and the summaries still pay full price."],
      ["d", "Send the overnight summaries through the Message Batches API at half price and keep the chats live.", "70% of requests of similar size at half price cuts about 35%, with no change for guests."],
    ],
    correct: "d",
    explanation: "The Message Batches API halves the price of work that can wait; most batches finish within an hour, and requests not done in 24 hours expire. Interactive requests stay live, so the saving comes without slowing anyone down.",
  },
  {
    id: "plaza-race-q-kiosk", concept: "nightly", objective: "6.1",
    prompt: "A finance lead proposes sending every question in a pharmacy's customer chat through the Message Batches API, since batched requests cost half as much. Chat questions are answered live and streamed today. Customers usually close the chat after about 15 seconds without an answer. The finance lead points out that most batches finish within an hour. How should the team respond to the proposal?",
    options: [
      ["a", "Accept it: batching halves the price of every chat question, and most batches finish within an hour.", "Most finish within an hour, but results can take up to 24 hours and none arrive until the batch ends."],
      ["b", "Batch chat questions only on weekends, when the pharmacy is busiest and the savings are largest.", "Weekend customers are waiting in the chat too."],
      ["c", "Keep chat questions live and streamed, and look for savings in work that nobody waits on.", "Interactive work keeps its speed; work that can wait is where the batch discount belongs."],
      ["d", "Batch the chat questions but show customers a progress bar while their answer is prepared.", "A progress bar doesn't bring an hours-long wait down to seconds."],
    ],
    correct: "c",
    explanation: "Choose the processing mode by latency need: live and streamed for people who are waiting, batches for work that can wait hours. A batch's results come back only when the whole batch ends.",
  },
  {
    id: "plaza-race-q-route", concept: "guest", objective: "6.1",
    prompt: "A city parks assistant sends every question to a large Claude model. Usage data shows 70% of questions are simple hours-and-location lookups. On the team's eval set, a smaller model answers those lookups exactly as accurately, but fails 20% of permit and reservation questions that the large model gets right. The team wants to cut cost without lowering answer quality on any question type. What should they do?",
    options: [
      ["a", "Move every question to the smaller model, since most traffic is simple and its accuracy holds there.", "Permit answers would get worse; the eval says so."],
      ["b", "Route lookups to the smaller model and keep permit and reservation questions on the large one.", "Routing by question type keeps quality where the eval shows it holds."],
      ["c", "Keep the large model for everything but set a much lower max_tokens so every single answer costs less.", "A hard cut-off truncates answers and barely touches the bill's main driver."],
      ["d", "Route questions under 20 words to the smaller model, since lookups are short, then check it on the eval.", "Length is a weak proxy: short permit questions would land on the model the eval says fails them."],
    ],
    correct: "b",
    explanation: "Model routing sends each kind of request to the cheapest model that meets its quality bar, and the eval decides where that holds. A blanket swap, or a split on a proxy like length, saves money by lowering quality where the eval says it drops.",
  },
  {
    id: "plaza-race-q-ttft", concept: "latency", objective: "6.2",
    prompt: "A bank's support chat targets first visible words within 2 seconds. The backend calls the Messages API with stream set to true and forwards each event to the browser as it arrives. API traces show the first text token at 0.8 seconds (p95) and the full reply at 6.2 seconds. Since a new reverse proxy went in last month, the browser's network log shows each reply arriving in one piece at about 6.3 seconds. Which change meets the first-words target?",
    options: [
      ["a", "Turn off response buffering for the chat route at the reverse proxy so each event passes through as it arrives.", "The model and the backend already stream; the proxy holds the events until the reply ends."],
      ["b", "Turn on fast mode for chat requests so the model writes its output tokens much faster than it does now.", "Fast mode speeds output, but the proxy still releases the reply only when it's complete."],
      ["c", "Cache the system prompt with a breakpoint so each request starts sooner, then check the p95 again.", "The first token already arrives at 0.8 s; the delay is after the API, in the proxy."],
      ["d", "Set effort to low on chat requests so the model produces fewer output tokens and each reply ends sooner.", "Lower effort means fewer output tokens, thinking, text and tool calls included, but the proxy still waits for the end."],
    ],
    correct: "a",
    explanation: "Split time to first token from total time, and find where the words wait. When the API's first token is fast and something between it and the screen holds the reply, let the stream through; effort, fast mode and caching are levers for a slow start or a slow whole reply.",
  },
  {
    id: "plaza-race-q-effort", concept: "latency", objective: "6.2",
    prompt: "A parcel tracker's assistant answers status questions with extended thinking at high effort. Its 20,000-token system prompt is cached: cache_read_input_tokens is about 20,000 on nearly every request. Replies stream, but users wait 4.1 seconds (p95) for the first visible words against a 2-second target. Traces show thinking starting at 0.5 seconds and running about 3.5 seconds before any text, even for one-line status answers. Which change best meets the target?",
    options: [
      ["a", "Lower the effort level for status questions so Claude spends less time thinking before it starts to answer.", "The traces put the delay in thinking; lower effort means fewer tokens, thinking included, so text starts sooner."],
      ["b", "Add a second cache breakpoint inside the system prompt so even more of each request is read from the cache.", "The prompt is already read from the cache; the time goes into thinking."],
      ["c", "Stream the response to the screen so the first words show while Claude is still working on the answer.", "Replies already stream; nothing visible exists until thinking ends."],
      ["d", "Move the system prompt after the user's question so the model reaches the question sooner each time.", "Order doesn't skip any processing, and moving it would break the cache that already works."],
    ],
    correct: "a",
    explanation: "Read where the time to first token goes. A cached prompt and a stream that already flows leave thinking as the delay, and effort is the lever for it: lower effort spends fewer tokens, thinking included, where the task doesn't need depth.",
  },
  {
    id: "plaza-race-q-two-fixes", concept: "latency", objective: "6.2",
    prompt: "A stadium app's assistant must show first words within 2 seconds and finish within 5. A trace for \"Is gate C open, is it raining, and how long is the beer line?\" shows: the app waits for the complete response before drawing anything; the request sets disable_parallel_tool_use to true; three independent read-only tools run in three separate turns, 1.4 seconds each; Claude writes a one-line acknowledgement at 0.9 seconds, before its first tool call; the answer completes at 7.6 seconds. Which changes together meet both targets?",
    options: [
      ["a", "Stream the response to the app so the acknowledgement shows as soon as it is written.", "First visible words then arrive at 0.9 s."],
      ["b", "Remove disable_parallel_tool_use so all three lookups are requested in one turn and run together.", "Three tool waits in a row become one, which brings the whole answer under 5 s."],
      ["c", "Turn on fast mode so each turn's output tokens are written much faster than they are now.", "Most of the time is tools waiting in turn, and the app still draws nothing until the end."],
      ["d", "Cache the 3,000-token system prompt with a breakpoint so every request starts a little sooner.", "The first token already arrives at 0.9 s; caching doesn't touch the tool waits or the held reply."],
      ["e", "Lower max_tokens to 300 so the final answer is shorter and the whole reply ends sooner.", "The tool waits stay, answers may be cut off, and the app still shows nothing until the end."],
    ],
    correct: ["a", "b"],
    select: 2,
    explanation: "Two targets, two causes: the held reply sets the first words (streaming fixes it), and tools run one per turn set the total (parallel tool use, on by default, fixes it). Independent read-only tools can be requested in one turn, run together, and returned in one user message.",
  },
  {
    id: "plaza-race-q-parallel", concept: "parallel-tools", objective: "6.2",
    prompt: "A venue agent answers \"Can I park, eat and see the game from section 112?\" with three read-only tools: parking, concessions and seating, about 1.5 seconds each, none needing another's result. Its request sets tool_choice to {\"type\": \"auto\", \"disable_parallel_tool_use\": true}, added for a booking tool retired last year. Traces show three assistant turns, each with a single tool_use block, before the answer. Replies stream, but the full answer takes 6.5 seconds against a 4-second target. Which change best meets the target?",
    options: [
      ["a", "Turn on fast mode so the model writes each turn's output tokens up to 2.5 times faster.", "Fast mode speeds output, but 4.5 of the 6.5 seconds are tools waiting one after another."],
      ["b", "Move the agent to a smaller, faster model so each turn finishes sooner, then confirm accuracy on the eval.", "Generation gets quicker, but 4.5 seconds of tool calls in sequence already miss 4 s."],
      ["c", "Lower max_tokens so the final answer is shorter and takes less time to write after the tools return.", "The tool waits stay, and answers may be cut off."],
      ["d", "Remove disable_parallel_tool_use so Claude can request all three tools in one turn, then run them concurrently.", "Independent read-only calls can run in parallel; return all three results in one user message."],
    ],
    correct: "d",
    explanation: "Parallel tool use is on by default; independent, read-only calls can run concurrently for lower latency, with every result returned in a single user message. Here a leftover flag forces three turns of tool waits in a row.",
  },
];

/** The line a plan arrives with (what's on the table), for the old panel's queue and the day's record. */
export function arrivalLine(reading: Reading): string {
  switch (reading.kind) {
    case "suite": case "suite-ready": return `${reading.candidate} passed the release test at ${reading.score}%. It goes out tonight unless stopped.`;
    case "judge": case "judge-ready": return `The grading model agrees with staff on ${reading.agreement}% of ${reading.transcripts} ${reading.mode === "pairs" ? "pairs" : "answers"}. Should it decide releases?`;
    case "early": case "final": return `${reading.race!.b} against ${reading.race!.a}: ${reading.race!.now[1]}% to ${reading.race!.now[0]}% after ${spanOf(reading.race!)}.`;
    case "cache": return `Week ${reading.week}'s bill is still too high.`;
    case "latency": return `Guests wait ${reading.p95} s for the first words on the kiosk.`;
    case "nightly": return `${reading.report} runs tonight; it's read at 7:00.`;
    case "guest":
      if (reading.proposal === "checkpoint") return `Guests wait ${reading.p95} s for the first words on the kiosk.`;
      if (reading.proposal === "route") return `Week ${reading.week}'s bill is still too high.`;
      return `${reading.report} runs tonight; it's read at 7:00.`;
  }
}

/** The two kinds of a pair that must not spoil each other on one day, earlier first. */
const pairs: readonly (readonly [Concept, Concept])[] = [["early", "final"], ["judge", "judge-ready"], ["suite", "suite-ready"]];
const raceKey = (reading: Reading) => `${reading.race?.a}/${reading.race?.b}`;

// Day one opens with a race early and a race at its planned size, a new version and slow first words; the grading
// model and the bill come next; then the overnight reports, a fix that comes with its numbers (it looks like the bill,
// the reports and slow first words, so it comes once they are known) and a version that took the rebuilt test.
const unlockOrder: readonly (readonly Concept[])[] = [["early", "final", "suite", "latency"], ["judge", "judge-ready", "cache"], ["nightly", "guest", "suite-ready"]];
const objectiveOf = (concept: Concept) => conceptNotes[concept].objective;

/**
 * Every skill a day has unlocked gets at least one plan (the skill strip shows them all): a skill missing from the
 * engine's picks takes the place of a later plan from a skill that has two, never a returning plan, one new today or the
 * day's easy one. No random() calls, so the rest of the day stays as planned.
 */
function cover(picks: readonly { concept: Concept; returning: boolean }[], number: number) {
  const unlocked = unlockOrder.slice(0, Math.max(1, Math.min(number, unlockOrder.length))).flat();
  const fresh = new Set<Concept>(unlockOrder[number - 1] ?? []);
  const out = [...picks];
  for (const objective of [...new Set(unlocked.map(objectiveOf))]) {
    if (out.some(({ concept }) => objectiveOf(concept) === objective)) continue;
    const count = (target: string) => out.filter(({ concept }) => objectiveOf(concept) === target).length;
    let at = -1;
    for (let index = out.length - 1; index >= 0 && at < 0; index -= 1) {
      const { concept, returning } = out[index];
      if (!returning && !fresh.has(concept) && concept !== content.easy && count(objectiveOf(concept)) > 1) at = index;
    }
    if (at < 0) continue;
    const options = unlocked.filter((concept) => objectiveOf(concept) === objective);
    out[at] = { concept: options[number % options.length], returning: false };
  }
  return out;
}

function tickets(given: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Reading>[] {
  const picks = cover(given, number);
  const used = new Set<string>();
  const items = picks.map(({ concept }) => {
    // Day one keeps to the plain plans; later days reach the counter-cases too.
    const span = number === 1 ? plainCount(concept) : seedCount(concept);
    let pick = Math.floor(random() * span);
    let item = readingFor(concept, pick % span);
    for (let tries = 0; used.has(item.id) && tries < 6; tries += 1) item = readingFor(concept, ++pick % span);
    used.add(item.id);
    return { item, pick };
  });
  // A day never spoils itself: a finished race is never one the day also shows early (no extra random() calls).
  const earlyRaces = new Set(items.filter(({ item }) => item.kind === "early").map(({ item }) => raceKey(item)));
  for (const entry of items) {
    if (entry.item.kind !== "final") continue;
    for (let tries = 0; earlyRaces.has(raceKey(entry.item)) && tries < seedCount("final"); tries += 1) {
      entry.pick += 1;
      const next = readingFor("final", entry.pick);
      if (!used.has(next.id)) { used.delete(entry.item.id); used.add(next.id); entry.item = next; }
    }
  }
  // Nor does a version pass its release test on a day the big screen already shows it racing on the kiosks.
  const racing = new Set(items.filter(({ item }) => item.kind === "early" || item.kind === "final").map(({ item }) => item.race?.b));
  for (const entry of items) {
    if (entry.item.kind !== "suite-ready") continue;
    for (let tries = 0; racing.has(entry.item.candidate) && tries < seedCount("suite-ready"); tries += 1) {
      entry.pick += 1;
      const next = readingFor("suite-ready", entry.pick);
      if (!used.has(next.id)) { used.delete(entry.item.id); used.add(next.id); entry.item = next; }
    }
  }
  // Time runs forward: within the day, the earlier kind of a pair comes first (a stable swap of their places).
  const ordered = picks.map(({ concept, returning }, index) => ({ concept, returning, item: items[index].item }));
  for (const [before, after] of pairs) {
    const places = ordered.flatMap((entry, index) => entry.concept === before || entry.concept === after ? [index] : []);
    const moved = [...places.map((index) => ordered[index])].sort((left, right) => Number(left.concept === after) - Number(right.concept === after));
    places.forEach((place, at) => { ordered[place] = moved[at]; });
  }
  return ordered.map(({ concept, returning, item }, index) => {
    const customer = item.from === "ana" ? ana.name : jordan.name;
    return { id: `pr${number}-t${index + 1}`, concept, returning, customer, line: arrivalLine(item), kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, Reading> = {
  // Day one opens in this order: slow first words, a new version, a race early and a race at its planned size.
  concepts: ["latency", "suite", "early", "final", "judge", "judge-ready", "cache", "nightly", "guest", "suite-ready"],
  // The race and grading-model pairs arrive together, and day one holds one plan where going ahead is right. The version
  // that passed the rebuilt test comes on day three, once "rebuild the test" has become a habit it must not be, beside
  // the fix that comes with its numbers.
  unlockOrder,
  easy: "latency",
  size: (number) => number === 1 ? 5 : 6,
  // One finished race a day, so it can always be one the day doesn't also show early; one stopwatch plan a day.
  maxPerShift: { latency: 1, guest: 1, final: 1, "suite-ready": 1 },
  conceptNotes,
  proofQuestions: proofQuestions as readonly ProofQuestion<Concept>[],
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (item: Reading): DayCustomer<Reading> => ({
  name: item.from === "ana" ? ana.name : jordan.name, line: arrivalLine(item), item,
});

/** A normal week at the plaza: every kind of plan once. */
function normal(): DayCustomer<Reading>[] {
  return [
    customer(readingFor("latency", 0)),
    customer(readingFor("suite", 0)),
    customer(readingFor("early", 0)),
    customer(readingFor("cache", 0)),
    customer(readingFor("judge", 0)),
    customer(readingFor("guest", 0)),
    customer(readingFor("nightly", 0)),
    customer(readingFor("final", 0)),
    customer(readingFor("judge-ready", 0)),
    customer(readingFor("suite-ready", 0)),
  ];
}

/** A month of plaza traffic ending on a game weekend: 30 plans, in time order. Each race's early readout comes before its
 *  finish (v3/v4 in week 1, v3/v6 in week 2, v3/v8 in week 4), the third grading model is the one moved to a newer
 *  model (J-212), v8 passes the rebuilt test (week 3) before it races, and the fixes that come with their numbers are
 *  the overnight reports moved to a smaller model the eval cleared. */
export const monthPlan: readonly (readonly [Concept, number, string])[] = [
  ["cache", 0, "Week 1 · Mon"], ["guest", 0, "Week 1 · Mon"], ["early", 0, "Week 1 · Tue"], ["nightly", 0, "Week 1 · Tue"],
  ["suite", 0, "Week 1 · Wed"], ["early", 1, "Week 1 · Thu"], ["judge", 0, "Week 1 · Fri"], ["latency", 0, "Week 1 · Fri"],
  ["final", 0, "Week 2 · Mon"], ["guest", 3, "Week 2 · Mon"], ["cache", 1, "Week 2 · Tue"], ["nightly", 1, "Week 2 · Tue"],
  ["early", 2, "Week 2 · Wed"], ["judge", 1, "Week 2 · Thu"], ["early", 3, "Week 2 · Thu"], ["suite", 1, "Week 2 · Fri"], ["latency", 1, "Week 2 · Fri"],
  ["final", 1, "Week 3 · Mon"], ["suite-ready", 0, "Week 3 · Tue"], ["judge", 4, "Week 3 · Wed"], ["nightly", 2, "Week 3 · Wed"],
  ["judge-ready", 0, "Week 3 · Fri"],
  ["cache", 2, "Week 4 · Mon"], ["suite", 2, "Week 4 · Tue"], ["early", 4, "Week 4 · Wed"], ["judge-ready", 1, "Week 4 · Thu"],
  ["latency", 3, "Game Sat"], ["guest", 0, "Game Sat"], ["nightly", 3, "Game Sat"], ["final", 2, "Game Sun"],
];

function big(): DayCustomer<Reading>[] {
  return monthPlan.map(([kind, pick, when], index) => customer(readingFor(kind, pick, { id: `M-${(801 + index).toString()}`, when })));
}

export function cardLines(reading: Reading): readonly (readonly [string, string])[] {
  const lines: (readonly [string, string])[] = [];
  if (reading.when) lines.push(["When", reading.when]);
  switch (reading.kind) {
    case "suite":
      lines.push(["New version", reading.candidate!], ["Release test", reading.proposal === "synthetic" ? "120 opening-week questions, plus 200 look-alikes" : "120 questions, all from opening week"],
        ["Score", `${reading.score}%`], ["Lately", `every version scores about ${reading.every ?? 99}% on it`]);
      break;
    case "suite-ready":
      lines.push(["New version", reading.candidate!], ["Release test", `${fmt(reading.questions ?? 400)} questions from this month, by topic, plus every question missed before`],
        ["Score", `${reading.score}%`], ["Lowest topic", `event-day, ${reading.eventDay}% against its ${eventDayFloor}% mark`]);
      break;
    case "judge": case "judge-ready":
      lines.push(["Agreement", `${reading.agreement}% with staff on ${reading.transcripts} ${reading.mode === "pairs" ? "pairs" : "answers"}`],
        ["When it disagreed", reading.kind === "judge-ready" ? "no lean to long or short answers"
          : reading.mode === "pairs" ? `it picked the answer shown first ${reading.first}% of the time` : `it chose the longer answer ${reading.longer}% of the time`],
        ["Grading model", reading.swapped ? "moved to a newer model on Monday; measured on the old one" : reading.kind === "judge" && (reading.agreement ?? 0) < agreedLevel ? "moved to a newer one whenever one comes out" : "kept on one model ID"],
        ["Agreed level before it decides", `${agreedLevel}%`]);
      break;
    case "early": case "final": {
      const race = reading.race!;
      lines.push(["Race", `${race.b} (new) against ${race.a} (live)`], ["Solved without staff", `${race.b} ${race.now[1]}% · ${race.a} ${race.now[0]}%`],
        ["Covered", race.days === 7 ? "a full week, weekend included" : `${race.days} weekdays; no weekend yet`],
        ["So far", `${fmt(race.sample)} of ${fmt(race.planned)} planned conversations`], ["Daily swing", "about 2 points"]);
      break;
    }
    case "cache":
      lines.push(["Venue guide", `${fmt(guideTokens)} tokens, sent with every request`], ["Order sent", "time of day, then the guide, then the reuse mark"],
        ["Reused from cache", `${reading.cacheShare}% of input tokens`], ["Bill", "doubled since opening"]);
      break;
    case "latency":
      lines.push(["First words on the kiosk", `${reading.p95} s (p95)`], ["Claude's first token", `${reading.firstToken} s`], ["Target", `${ttftTarget} s`], ["Kiosk", "shows the reply once it's complete"]);
      break;
    case "nightly":
      lines.push(["Job", reading.report!], ["Requests", fmt(reading.requests ?? 0)], ["Read", "at the 7:00 briefing"], ["Sent as", "live requests, full price"]);
      break;
    case "guest":
      if (reading.proposal === "checkpoint") lines.push(["First words on the kiosk", `${reading.p95} s (p95)`], ["Claude's first token", `${reading.firstToken} s`], ["Kiosk", "draws words as they arrive"], ["Prompt", `venue guide plus the ${fmt(reading.rulebook ?? 0)}-token game-day rulebook, no reuse mark`]);
      else if (reading.proposal === "route") lines.push(["Reused from cache", `${reading.cacheShare}% of input tokens`], ["Smaller model", reading.evalLine!], ["Order sent", "the guide, the reuse mark, then the time"]);
      else lines.push(["Job", reading.report!], ["Requests", fmt(reading.requests ?? 0)], ["Sent as", "one overnight batch, half price"], ["Smaller model", reading.evalLine!]);
      break;
  }
  lines.push(["On the table", proposalOf(reading)]);
  return lines;
}

/** The plaza's service targets: what the business wants, never a rule for a decision. The last of every plan's "More
 *  details". */
export const targetsText = `First words within ${ttftTarget} s. Quality must not drop to save money.`;
const targets: ContextPaper = { title: "Service targets", tag: "policy", trusted: true, text: targetsText };
/** The A/B plan, written before the race started. */
export const abPlanText = (race: Race) => `Set before it started: resolution decides. ${fmt(race.planned)} conversations over a full week, weekend included. Switch only if the new version leads by ${switchMargin} points or more at the line.`;

export function headingOf(reading: Reading): string {
  switch (reading.kind) {
    case "suite": case "suite-ready": return `${reading.candidate}'s release test`;
    case "judge": case "judge-ready": return "The grading model";
    case "early": case "final": return `The race: ${reading.race!.b} against ${reading.race!.a}`;
    case "cache": return `The bill, week ${reading.week}`;
    case "latency": return "Slow first words";
    case "nightly": return `Tonight: ${reading.report}`;
    case "guest":
      if (reading.proposal === "checkpoint") return "Slow first words";
      if (reading.proposal === "route") return `The bill, week ${reading.week}`;
      return `Tonight: ${reading.report}`;
  }
}

export const plazaRace: MissionPack<Concept, Reading, Route, Concept> = {
  id: "plaza-race",
  missionId: "village-quality-desk",
  replaces: ["village-quality-desk"],
  track: "developer-professional",
  place: "ballpark-village",
  building: "Ballpark Village",
  room: "Plaza assistant review table",
  title: "Measure and price the plaza assistant",
  objectives: ["5.1", "5.2", "5.3", "6.1", "6.2"],
  people: {
    brief: jordan, summary: jordan,
    // Ana explains measurement and cost; Jordan explains the races and what guests feel at the kiosk.
    why: (concept) => concept === "latency" || concept === "early" || concept === "final" ? jordan : ana,
    setup: ana, bigDay: jordan,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (reading) => ({ heading: headingOf(reading), lines: cardLines(reading) }),
  context: (ticket) => {
    const reading = ticket.items[0];
    const papers: ContextPaper[] = [targets];
    if (reading.kind === "early" || reading.kind === "final") papers.push({ title: "A/B plan", tag: "plan", trusted: true, text: `${abPlanText(reading.race!)} Weekend traffic is mostly event-day questions.` });
    return papers;
  },
  copy: {
    person: "Plan",
    routesLabel: "Your call",
    itemsLabel: "Plans on the table",
    howto: "Read the plan and the evidence, then let it go ahead or choose better.",
    done: "That's today's plans. More tomorrow.",
    back: "Back to the review table",
    first: "Every new version passes testing, my staff say answers aren't better, guests wait six seconds for a first word, and the bill doubled. Plans to change the kiosks stop at this table.",
    clean: (mission) => `Mission ${mission}. Yesterday every plan went the right way. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost us ${minutes} minutes of follow-up. Some of it is back on the table.`,
    unlock: {
      judge: "New today: the grading model, and the bill.",
      nightly: "New today: the overnight reports, fixes that come with their numbers, and a version that took the rebuilt test.",
    },
    closingClean: "Every plan went the right way. That's a review table staff can trust.",
    closingSome: (minutes) => `Today's wrong calls cost staff ${minutes} minutes of follow-up. Tomorrow will show if it stuck.`,
    stakeLabel: "Worse changes that reached guests",
  },
  rules: {
    intro: "You've handled each plan by hand. For the month ahead the table runs on a scorecard: seven standing policies, one page each. Then watch a normal week.",
    kinds: [
      { id: "suite", label: "A release test every version passes", detail: "a new version scores about 99% on the 120 opening-week questions", sample: readingFor("suite", 0) },
      { id: "suite-ready", label: "A version that passed the rebuilt test", detail: "this month's questions by topic, every topic over its mark", sample: readingFor("suite-ready", 0) },
      { id: "judge", label: "A grading model that hasn't earned the vote", detail: "58% agreement with staff; it likes long answers", sample: readingFor("judge", 0) },
      { id: "judge-ready", label: "A grading model that has been checked", detail: `${agreedLevel}% or more with staff, length matched, one model ID`, sample: readingFor("judge-ready", 0) },
      { id: "early", label: "A race before its planned size", detail: "a lead after a few weekdays, no weekend yet", sample: readingFor("early", 0) },
      { id: "final", label: "A race at its planned size", detail: "the planned sample, weekend included", sample: readingFor("final", 0) },
      { id: "cache", label: "A bill where the cache never hits", detail: "reuse near zero, the bill doubled", sample: readingFor("cache", 0) },
      { id: "latency", label: "Slow first words", detail: "Claude's first token ready in a second; the kiosk shows nothing for six", sample: readingFor("latency", 0) },
      { id: "nightly", label: "Overnight reports", detail: "nobody reads them before 7:00", sample: readingFor("nightly", 0) },
      { id: "guest", label: "A fix that comes with its numbers", detail: "the eval or the trace already backs the team's plan", sample: readingFor("guest", 0) },
    ],
    kindOf: (reading) => reading.kind,
  },
  day: {
    name: "Game weekend",
    kind: "Launch",
    brief: "A month of plaza traffic, ending on a game weekend when event-day questions flood in. Thirty plans, and nobody at the table: your scorecard makes every call.",
    limits: { staffMinutes: 26, spendCents: 160000 },
    routeMinutes: { refresh: 3, calibrate: 3, wait: 1 },
    personCents: 6000,
    // Rebuilding a test and checking a grading model cost staff time and money; the cache and the batch save it.
    // Streaming changes when words appear, not the price, so it saves nothing.
    routeCents: { refresh: 2000, calibrate: 2000, layout: -6000, batch: -4000 },
    handoffRoutes: ["calibrate"],
    allGoal: "Every plan went the right way",
    stakeGoal: "No worse change reached guests",
    normal,
    big,
    held: "Every release earned its test, every race ran to its planned size, the guide came from the cache, guests saw words within 2 seconds, and the bill came down. The scorecard stays.",
    missed: "We didn't make it. Each plan that went wrong names the setting to change.",
    replacedName: "The table as it ran before you (yes to every plan)",
  },
  scene: { stake: "bad-ships", shape: "race" },
  guide: {
    hand: {
      name: "The review table",
      goal: "For each plan, decide: let it go ahead, or choose better. No worse change should reach a guest.",
      talk: [
        { line: "The plaza's kiosks answer guests' questions with Claude. Lately every new version passes testing, my staff say answers aren't better, guests wait six seconds for a first word, and the bill doubled.", reply: "What lands on the table?" },
        { line: "Plans to change the kiosks: a new version of their instructions, a race between two versions, a grading model, a bill, a slow kiosk. Until now the table said yes to every plan.", reply: "And I decide?" },
        { line: "Let each plan go ahead, or choose better. Sometimes the plan is right. The plaza shows what happens: a version ships, a race turns, the bill drops.", reply: "Start today's plans" },
      ],
      steps: [
        "Hear who brought it and what's about to happen.",
        "Read the evidence; More details has the rest.",
        "Answer the question. Hints are free.",
        "Watch the plaza show what your call did, then Continue.",
      ],
    },
    setup: {
      name: "The scorecard",
      goal: "Write the seven standing policies the table runs on, then play a normal week where every plan goes the right way.",
      talk: [
        { line: "For the month ahead nobody sits at the table. It runs on a scorecard: seven standing policies, one page each.", reply: "Which policies?" },
        { line: "The release test, when the grading model decides, when a race is called, the order of every request, how answers reach the kiosk, the overnight reports, and fixes that come with their numbers.", reply: "And then?" },
        { line: "We play a normal week on it. Anything that goes wrong names the policy that sent it.", reply: "Show me the scorecard" },
      ],
      steps: [
        "One policy per page; nothing is picked yet.",
        "Play a normal week.",
        "If something goes wrong, change the policy it names and play again.",
      ],
    },
    bigDay: {
      name: "Game weekend",
      goal: "Play a month of plaza traffic on your scorecard and meet every goal under “To hold the weekend”.",
      talk: [
        { line: "A month of plaza traffic, ending on a game weekend when event-day questions flood in. Thirty plans, and nobody at the table: your scorecard makes every call.", reply: "What does a good month look like?" },
        { line: "No worse change reaches guests, wrong calls cost staff 26 minutes of follow-up at most, and the bill stays under $1,600. Beside yours, we'll play the same month saying yes to every plan.", reply: "Play the month" },
      ],
      steps: [
        "Check your scorecard and the goals.",
        "Guess what saying yes to every plan would have cost, then watch the month play.",
        "If a goal is missed, change the policy each wrong plan names and play again.",
      ],
    },
  },
};
