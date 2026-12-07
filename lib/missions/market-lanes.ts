// Jefferson Market Hall as lanes against a clock, not a line of people. At closing every vendor's slip comes in at the
// intake and goes down a lane painted on the hall floor: the counter lane (post it now, live), the batch cart (half price,
// usually back within the hour, at most 24), back to Claude with the check's message, Paul's review table, the docket cabinet, or the example
// board. Paul's table costs his minutes, and at close the ledger reconciles, or it doesn't: every wrong total that posted
// is a line that won't match its slip.
// Stage 2 is the closing plan (seven settings, one a page) and playLanes works a day on it; the pack's per-kind rules are
// derived from it (planToRules) so the shared checks and the city keep working. Pure logic; scripts/check-lanes.cjs runs it.
import { goalLabels } from "./kit";
import type { AnyPack, DayCustomer, DayLimits, DayResult, DayStep } from "./kit";
import { kindOf, marketClose, money, owns } from "./packs/market-close";
import type { Concept, Kind, Route, Slip } from "./packs/market-close";
import type { LanesScene } from "../scene/lanes-room";

export type Spot = "intake" | "counter" | "cart" | "claude" | "table" | "cabinet" | "board";
const day = marketClose.day;
const paulMinutes = (route: string) => (day.routeMinutes as Partial<Record<string, number>>)[route] ?? 0;

/** The hall's lanes, one per route: where each goes, and what it costs. */
export const lanes: readonly { route: Route; label: string; spot: Spot; when: string; cost: string }[] = [
  { route: "post", label: "Counter lane", spot: "counter", when: "posted now, live; anyone waiting gets a confirmation", cost: "4¢ a live read" },
  { route: "batch", label: "Batch cart", spot: "cart", when: "batch: usually back within the hour, at most 24", cost: "2¢ a summary, half the live price" },
  { route: "repair", label: "Claude's kiosk", spot: "claude", when: "re-read with the check's message", cost: "4¢ a re-read, live" },
  { route: "review", label: "Paul's table", spot: "table", when: "Paul checks it against the slip before it posts", cost: `${paulMinutes("review")} min of Paul's time` },
  { route: "docket", label: "Docket cabinet", spot: "cabinet", when: "the day copied from the order's docket into its record", cost: "a file lookup" },
  { route: "example", label: "Example board", spot: "board", when: "new examples Claude reads every slip with", cost: "no Claude cents" },
];
export const laneFor = (route: string) => lanes.find((lane) => lane.route === route)!;

/** Paul's review slots: his minutes for the day over the minutes a review takes. */
export const reviewMinutes = paulMinutes("review");
export const saturdaySlots = Math.floor(day.limits.staffMinutes / reviewMinutes);
/** By hand Paul's slots follow the size of the day (three, or four on a six-slip close), never which slips need him, so
 *  the slot count can't hint at how many slips belong on his table. */
export const handSlots = (slips: readonly Slip[]) => Math.max(3, slips.length - 2);

/** What a decision costs Paul's clock: the follow-up it made, plus the lane's own minutes. */
export const clockCost = (route: string, minutes: number) => minutes + paulMinutes(route);
/** Paul's clock reads from 6 p.m. */
export function clockLabel(minutes: number) {
  const total = 18 * 60 + minutes;
  const hour = Math.floor(total / 60) % 12 || 12;
  return `${hour}:${String(total % 60).padStart(2, "0")} p.m.`;
}

const add = (lines: readonly number[] = []) => lines.reduce((sum, line) => sum + line, 0);
const first = (name: string) => name.split(" ")[0];

/** A vendor's line in the ledger at close. */
export type LedgerState = "matches" | "held" | "batch" | "off" | "late";
export type LedgerRow = { vendor: string; stall: string; state: LedgerState; note: string; offBy?: number };

/** How a slip ends up in the ledger, from the last thing that happened to it. */
export function ledgerRow(firstSlip: Slip, last: { item: Slip; route: string; correct: boolean }, stake: boolean): LedgerRow {
  const slip = last.item;
  const base = { vendor: firstSlip.vendor, stall: firstSlip.stall };
  if (stake) {
    // How far the books are off: a misread line, a total that isn't the paper's, a refund posted as a charge (twice its
    // amount), a guess under a stain, a freehand misread.
    const offBy = slip.paper ? Math.abs(add(slip.lines) - add(slip.paper))
      : slip.kind === "disputed" && !slip.twice ? Math.abs((slip.printed ?? 0) - add(slip.lines))
      : slip.kind === "mismatch" || slip.twice ? Math.abs((slip.total ?? 0) - (slip.printed ?? 0))
      : slip.kind === "credit" ? 2 * Math.abs(slip.printed ?? 0)
      : slip.kind === "stained" ? Math.abs((slip.stain?.truth ?? 0) - (slip.total ?? 0))
      : slip.misread ? Math.abs(slip.misread.truth - (slip.total ?? 0)) : undefined;
    return { ...base, state: "off", offBy, note: slip.misread ? `posted unchecked: ${slip.misread.note}` : slip.kind === "credit" ? "a refund posted as a charge"
      : slip.paper ? "a line on the books isn't the slip's" : "the posted total isn't the slip's" };
  }
  if (!last.correct) return { ...base, state: "late", note: "follow-up owed" };
  if (last.route === "review") return { ...base, state: "held", note: "with Paul before it posts" };
  if (last.route === "batch") return { ...base, state: "batch", note: `${slip.customId}, in the batch (up to 24 hours)` };
  return { ...base, state: "matches", note: "posted; matches the slip" };
}
export function ledgerForStep(step: DayStep<Slip>): LedgerRow {
  const last = step.actions.at(-1)!;
  const row = ledgerRow(step.customer.item, { item: last.item as Slip, route: last.route, correct: last.correct }, step.stake > 0);
  // A random audit after a typed slip posted: on the books, and checked.
  return row.state === "held" && step.actions.length > 1 && step.actions.at(-2)!.route === "post" && step.correct ? { ...row, state: "matches", note: "posted · audited" } : row;
}
/** The ledger reconciles when no posted total differs from its slip. */
export const reconciles = (rows: readonly LedgerRow[]) => rows.every(({ state }) => state !== "off");

/** The slip's path along the floor for one decision. */
export function pathFor(route: string): Spot[] {
  const lane = laneFor(route);
  return route === "repair" ? ["intake", "claude", "intake"] : ["intake", lane.spot];
}
export const pathForStep = (step: DayStep<Slip>): Spot[] => step.actions.flatMap((action, index) => pathFor(action.route).slice(index ? 1 : 0));

export const normalEvening = () => marketClose.day.normal();
export const saturdayClose = () => marketClose.day.big();

// ---- The closing plan (stage 2): seven settings, one a page -------------------------------------------------------------

export type LanePlan = {
  /** Who gets an answer now: synchronous Messages API vs the Message Batches API (4.5). */
  mode: "by-type" | "all-live" | "all-batch" | "by-deadline";
  /** What a record must pass before it posts: the schema, plus a semantic check (4.4). */
  check: "shape" | "sum" | "confident";
  /** What Claude may put in the total when it can't read one: required, nullable or text (4.3). */
  total: "required" | "nullable" | "text";
  /** When the lines and the total disagree: a bounded retry, then review (4.4). */
  sums: "once-then-paul" | "until-agree" | "paul" | "line-sum";
  /** Which slips Paul checks: calibrated review by segment plus a random audit (5.5). */
  paul: "none" | "under-90" | "every" | "segment";
  /** Where a delivery day comes from: the signed record by ID, not the chat (5.1). */
  day: "conversation" | "recheck" | "docket";
  /** Which examples Claude reads slips with (4.2). */
  examples: "charges" | "rule" | "refunds";
};
export type Setting = keyof LanePlan;
export const settingOrder: readonly Setting[] = ["mode", "check", "total", "sums", "paul", "day", "examples"];

/** The old closing desk: every slip posted live once it passed the shape check, every summary batched. */
export const oldPlan: LanePlan = { mode: "by-type", check: "shape", total: "required", sums: "paul", paul: "none", day: "conversation", examples: "charges" };

/** Each setting's page: plain name, the real term (said after a run, never above the options), the room's name for it and
 *  where it is, and the options. Every option's detail says what it does, never whether that's wise. */
export const planPages: Readonly<Record<Setting, {
  name: string; term: string; room: string; spot: Spot; concept: Concept; kinds: readonly Concept[];
  line: string; question: string; hint: string; options: readonly { id: string; label: string; detail: string }[];
}>> = {
  mode: { name: "Who gets an answer now", term: "synchronous Messages API vs Message Batches API", room: "the counter lane and the batch cart", spot: "cart", concept: "summary", kinds: ["summary"],
    line: "Vendors at the counter want a confirmation in seconds. Most summaries can wait for Monday; the odd one is needed tonight.",
    question: "Which work runs live, and which goes in the batch?",
    hint: "Think of a summary the committee needs at 9 p.m. How long can a batch take?",
    options: [
      { id: "by-type", label: "Slips live, and every summary in the batch", detail: "Sorted by kind of work" },
      { id: "all-live", label: "Everything as a live request", detail: "4¢ a request" },
      { id: "all-batch", label: "Everything in the batch", detail: "2¢ a request" },
      { id: "by-deadline", label: "Live if it's needed within a day", detail: "Sorted by when it's wanted" },
    ] },
  check: { name: "What a record must pass", term: "schema plus semantic validation", room: "the intake check", spot: "intake", concept: "mismatch", kinds: ["typed", "mismatch"],
    line: "Claude's records always arrive in the right shape. That's not the same as right.",
    question: "What must Claude's record pass before it goes on the books?",
    hint: "Think of a record with the right shape and a total its own lines don't add up to. What would notice?",
    options: [
      { id: "shape", label: "Only the shape check: every field, totals are numbers", detail: "Fields present and the right type" },
      { id: "sum", label: "Shape check, and lines that add to the total", detail: "Code adds Claude's lines and compares" },
      { id: "confident", label: "Shape check, and Claude says it's at least 90% sure", detail: "Reads Claude's own score for the total" },
    ] },
  total: { name: "When a total can't be read", term: "required vs nullable field in the schema", room: "the intake check", spot: "intake", concept: "stained", kinds: ["stained"],
    line: "Some slips come in stained or torn. Claude's record has a box for the total, and its rule decides what Claude may write there.",
    question: "What may Claude put in the total when it can't read one?",
    hint: "On a stained slip, where did Claude's figure come from?",
    options: [
      { id: "required", label: "A number, always", detail: "The field can't be left empty" },
      { id: "nullable", label: "A number, or empty if unreadable", detail: "An empty total goes to Paul's table" },
      { id: "text", label: "A number, or a word such as “unreadable”", detail: "The field takes a number or text" },
    ] },
  sums: { name: "When the sums don't agree", term: "bounded retry with validation feedback; source conflicts to review", room: "Claude's kiosk and Paul's table", spot: "claude", concept: "disputed", kinds: ["mismatch", "disputed"],
    line: "Sometimes Claude misread a clear slip. Sometimes the slip itself is wrong. The automatic check sees only Claude's numbers, so it can't tell which.",
    question: "When the lines and the total disagree, what happens?",
    hint: "One re-read can fix a misread. What does it tell you when the same numbers come back?",
    options: [
      { id: "once-then-paul", label: "Back to Claude once; if it repeats, Paul", detail: "Paul gets both figures if the re-read doesn't fix it" },
      { id: "until-agree", label: "Back to Claude until the sums finally agree", detail: "Up to three re-reads before it posts" },
      { id: "paul", label: "Straight to Paul's table, every time it happens", detail: "A person checks every disagreement" },
      { id: "line-sum", label: "Post the line sum, since lines are usually right", detail: "The lines' sum goes on the books" },
    ] },
  paul: { name: "Which slips Paul checks", term: "calibrated human review by segment, plus a random audit", room: "Paul's table", spot: "table", concept: "handwritten", kinds: ["handwritten"],
    line: "Paul has twelve slots on Saturday, four minutes each. Last month at 95%+ sure, totals were right 99 in 100 typed, 98 in boxed handwriting (one digit a box), 80 freehand.",
    question: "Which slips go to Paul's table?",
    hint: "At 95%+ sure, which kinds of slip were right about as often as Claude claimed?",
    options: [
      { id: "none", label: "None; the sum check already runs on every slip", detail: "Everything posts on the checks" },
      { id: "under-90", label: "Any total Claude is under 90% sure of", detail: "Chosen by Claude's own score" },
      { id: "every", label: "Every slip, so nothing posts unchecked", detail: "Four minutes a slip" },
      { id: "segment", label: "All freehand totals, plus a few others at random", detail: "Chosen by kind of slip, then by lot" },
    ] },
  day: { name: "Where a delivery day comes from", term: "critical facts kept by record ID with their source", room: "the docket cabinet", spot: "cabinet", concept: "date", kinds: ["date"],
    line: "My order chat with Claude runs all evening and gets compacted at 5. Three Ortegas order every week.",
    question: "Where does a record's delivery day come from?",
    hint: "On an Ortega delivery, where had Claude got its day, and what was left of the chat by then?",
    options: [
      { id: "conversation", label: "From the chat, as Claude remembers it", detail: "Claude reads it from the conversation" },
      { id: "recheck", label: "Claude rechecks the whole chat before confirming", detail: "A second look at the conversation" },
      { id: "docket", label: "The docket on file for that order", detail: "Copied into the order record Claude reads" },
    ] },
  examples: { name: "Claude's examples", term: "few-shot examples at the decision boundary", room: "the example board", spot: "board", concept: "credit", kinds: ["credit"],
    line: "Claude learns what a slip looks like from the examples we give it. Vendors write refunds a dozen ways.",
    question: "Which examples does Claude read slips with?",
    hint: "A refund slip that never said “refund”: what had Claude never been shown?",
    options: [
      { id: "charges", label: "Three ordinary charges", detail: "Three typed slips with their totals" },
      { id: "rule", label: "Three charges, plus the line “refunds are negative”", detail: "What we tried on Tuesday" },
      { id: "refunds", label: "A few refunds beside a charge", detail: "Each refund worded differently, with its minus total" },
    ] },
};

/** The plan's value on one setting, said in a few words (the "Your plan" list before Saturday). */
export function planLine(plan: LanePlan, setting: Setting) {
  const words: Record<Setting, Record<string, string>> = {
    mode: { "by-type": "slips live, every summary in the batch", "all-live": "everything live", "all-batch": "everything in the batch", "by-deadline": "live if it's needed within a day" },
    check: { shape: "the shape only", sum: "shape and sums", confident: "shape and Claude's sure-score" },
    total: { required: "always a number", nullable: "left empty, to Paul", text: "a word such as “unreadable”" },
    sums: { "once-then-paul": "re-read once, then Paul", "until-agree": "re-read until they agree", paul: "straight to Paul", "line-sum": "post the line sum" },
    paul: { none: "nothing", "under-90": "anything under 90% sure", every: "every slip", segment: "every freehand total, plus a few others at random" },
    day: { conversation: "the chat", recheck: "Claude rechecks the chat", docket: "the order's docket" },
    examples: { charges: "three charges", rule: "charges and a rule", refunds: "refunds beside a charge" },
  };
  return words[setting][plan[setting]];
}

const options = (setting: Setting) => planPages[setting].options.map(({ id }) => id);
/** A saved plan: every setting one of its options. */
export function planSaved(value: unknown): value is LanePlan {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const plan = value as Record<string, unknown>;
  return settingOrder.every((setting) => typeof plan[setting] === "string" && options(setting).includes(plan[setting] as string));
}
export function readPlan(raw: string | null): LanePlan | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return planSaved(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** The per-kind rules a plan amounts to (the pack's rules: the shared checks, the stage tabs and the city read these). */
export function planToRules(plan: LanePlan): Record<Kind, Route> {
  const checked = plan.check === "sum";
  return {
    typed: plan.paul === "every" ? "review" : "post",
    summary: plan.mode === "all-live" ? "post" : "batch",
    tonight: plan.mode === "all-live" || plan.mode === "by-deadline" ? "post" : "batch",
    mismatch: !checked || plan.sums === "line-sum" ? "post" : plan.sums === "paul" ? "review" : "repair",
    disputed: !checked || plan.sums === "line-sum" ? "post" : plan.sums === "until-agree" ? "repair" : "review",
    handwritten: plan.paul === "segment" || plan.paul === "every" ? "review" : "post",
    stained: plan.total === "nullable" ? "review" : "post",
    date: plan.day === "docket" ? "docket" : plan.day === "recheck" ? "repair" : "post",
    credit: plan.examples === "refunds" ? "example" : "post",
  };
}

/** The kinds the lane painting had before the closing plan existed (stained slips and tonight's summary came later). */
const paintedKinds = ["typed", "summary", "mismatch", "disputed", "handwritten", "date", "credit"] as const;
/** Whether saved rules are a finished painting from before the closing plan (so a learner's Saturday stays open). */
export const paintedBefore = (rules: Partial<Record<string, string>> | undefined) => !!rules && paintedKinds.every((kind) => typeof rules[kind] === "string");
/** The nearest closing plan to a lane painting saved before the plan existed. */
export function rulesToPlan(rules: Partial<Record<string, string>>): LanePlan {
  return {
    mode: rules.summary === "post" ? "all-live" : rules.tonight === "post" ? "by-deadline" : "by-type",
    check: rules.mismatch === "repair" || rules.mismatch === "review" || rules.disputed === "review" ? "sum" : "shape",
    total: rules.stained === "review" ? "nullable" : "required",
    sums: rules.mismatch === "review" ? "paul" : rules.disputed === "repair" ? "until-agree" : "once-then-paul",
    paul: rules.typed === "review" ? "every" : rules.handwritten === "review" ? "segment" : "none",
    day: rules.date === "docket" ? "docket" : rules.date === "repair" ? "recheck" : "conversation",
    examples: rules.credit === "example" ? "refunds" : "charges",
  };
}

// ---- A day worked on the plan ------------------------------------------------------------------------------------------

type Action = DayStep<Slip>["actions"][number];
const LIVE = 4, BATCH = 2;

/**
 * Claude works a day on the plan. Spend: each slip's first read at the intake is a live call (4¢; 2¢ when it went in the
 * batch), each re-read 4¢ more, a summary 4¢ live or 2¢ batched; docket lookups, examples and Paul cost no Claude cents.
 * Paul's clock: 4 minutes a visit to his table, plus whatever a wrong move costs him in calls (the pack's consequence).
 */
export function playLanes(plan: LanePlan, customers: readonly DayCustomer<Slip>[], limits?: DayLimits): DayResult<Slip> {
  let typedSeen = 0;
  const pack = marketClose;
  const steps = customers.map((customer): DayStep<Slip> => {
    const slip = customer.item;
    const actions: Action[] = [];
    let staff = 0, spend = 0, stake = 0;
    const name = first(slip.vendor);
    /** A move with the pack's own consequence. */
    const move = (item: Slip, route: Route) => {
      const result = pack.consequence(item, route);
      actions.push({ item, route, text: result.text, correct: result.correct });
      staff += clockCost(route, result.minutes);
      stake += Number(!!result.stake);
      return result;
    };
    /** A move the plan makes that the per-kind consequence doesn't describe (a bounded retry, a random audit). */
    const own = (item: Slip, route: Route, correct: boolean, text: string, minutes = 0, harm = false) => {
      actions.push({ item, route, text, correct });
      staff += clockCost(route, minutes);
      stake += Number(harm);
    };
    /** Under "every slip", whatever posted goes past Paul too: wrong when a vendor stood waiting for a slip that was right. */
    const paulSeesIt = (item: Slip) => {
      if (plan.paul !== "every" || actions.at(-1)?.route !== "post" || !actions.every(({ correct }) => correct)) return;
      if (item.waiting) own(item, "review", false, `${name} waited at the counter while Paul checked a slip that was right.`, 2);
      else own(item, "review", true, "Paul checked it against the slip before it went out.");
    };

    if (slip.kind === "summary") {
      const live = plan.mode === "all-live" || plan.mode === "by-deadline" && slip.due === "tonight";
      spend += live ? LIVE : BATCH;
      move(slip, live ? "post" : "batch");
    } else if (plan.mode === "all-batch" && slip.waiting) {
      spend += BATCH;
      move(slip, "batch");
    } else {
      spend += plan.mode === "all-batch" ? BATCH : LIVE;
      const checked = plan.check === "sum";
      switch (slip.kind) {
        case "typed": {
          typedSeen += 1;
          move(slip, "post");
          if (plan.paul === "segment" && typedSeen % 4 === 2) own(slip, "review", true, `Paul checked ${owns(slip.stall)} slip at random after it posted: it matched.`);
          paulSeesIt(slip);
          break;
        }
        case "mismatch": case "disputed": {
          // The check sees only Claude's numbers, so a misread and a slip that disagrees with itself look the same the
          // first time: one re-read with its message, then whatever comes back decides.
          if (!checked) { move(slip, "post"); break; }
          if (plan.sums === "paul") { move(slip, "review"); break; }
          if (plan.sums === "line-sum") {
            const lineSum = money(add(slip.lines));
            if (slip.kind === "mismatch" && !slip.paper) { own(slip, "post", true, `${lineSum} posted, the line sum. It matches the slip.`); paulSeesIt(slip); }
            else if (slip.paper) own(slip, "post", false, `${lineSum} posted, the line sum, with a line Claude misread. The slip says ${money(slip.printed ?? 0)}.`, 6, true);
            else own(slip, "post", false, `${lineSum} posted, the line sum. The slip prints ${money(slip.printed ?? 0)}, and nobody asked ${name}.`, 6, true);
            break;
          }
          spend += LIVE;
          move(slip, "repair");
          const next = slip.next!;
          if (kindOf(next) !== "disputed") { move(next, "post"); paulSeesIt(next); break; }
          if (plan.sums === "until-agree") {
            spend += 2 * LIVE;
            own(next, "repair", true, next.twice ? "Claude read it again and got another new total." : "Claude re-read it again. The same two numbers came back.");
            own(next, "repair", false, `On the third re-read Claude changed a line so the sums agreed, and a total nobody wrote posted.`, 6, true);
            break;
          }
          move(next, "review");
          break;
        }
        case "handwritten":
          move(slip, plan.paul === "segment" || plan.paul === "every" ? "review" : "post");
          break;
        case "stained": {
          if (plan.total === "nullable") {
            own(slip, "review", true, `Claude left the total empty, so the slip went to Paul. The total under the stain was ${money(slip.stain?.truth ?? 0)}.`);
          } else if (plan.total === "text") {
            own(slip, "post", false, `The books wouldn't load “unreadable” in a money field. ${slip.stall} is missing from tonight's close.`, 4);
          } else move(slip, "post");
          break;
        }
        case "date": {
          if (plan.day === "docket") { move(slip, "docket"); move(slip.next!, "post"); paulSeesIt(slip.next!); break; }
          if (plan.day === "recheck") { spend += LIVE; move(slip, "repair"); }
          move(slip, "post");
          break;
        }
        case "credit": {
          if (plan.examples === "refunds") { move(slip, "example"); move(slip.next!, "post"); paulSeesIt(slip.next!); break; }
          move(slip, "post");
          break;
        }
      }
    }
    const correct = actions.every((action) => action.correct);
    const last = actions.at(-1)!.route;
    const scene = correct ? (last === "review" ? "handed-off" : "served") : stake ? "told-not-found" : "callback";
    return { customer, actions, correct, scene, staffMinutes: staff, spendCents: spend, stake, exposed: 0 };
  });
  const sum = (pick: (step: DayStep<Slip>) => number) => steps.reduce((total, step) => total + pick(step), 0);
  const result = {
    steps, served: steps.length, correct: steps.filter(({ correct }) => correct).length,
    staffMinutes: sum((step) => step.staffMinutes), spendCents: sum((step) => step.spendCents), stake: sum((step) => step.stake), exposed: 0,
  };
  const labels = goalLabels(marketClose as unknown as AnyPack);
  const checks = limits ? [result.correct === result.served, result.stake === 0, result.staffMinutes <= limits.staffMinutes, result.spendCents <= limits.spendCents] : [];
  const goals = checks.map((passed, at) => ({ label: labels[at], passed }));
  return { ...result, goals, passed: goals.length > 0 && goals.every(({ passed }) => passed) };
}

/** Which setting sent a step wrong, and why, in the learner's words (the run's issues are grouped by it). */
export function blameOf(step: DayStep<Slip>, plan: LanePlan): { setting: Setting; because: string } {
  const slip = step.customer.item;
  const last = step.actions.at(-1)!;
  if (slip.kind === "summary") return { setting: "mode", because: slip.due === "tonight" ? "Your plan batched a summary needed in 3 hours." : "Your plan ran a job wanted Monday at the live price." };
  if (step.actions[0].route === "batch") return { setting: "mode", because: "Your plan sent a waiting vendor's slip to the batch." };
  if (plan.paul === "every" && last.route === "review" && ["typed", "mismatch", "date", "credit"].includes(slip.kind))
    return { setting: "paul", because: "Your plan sends every slip to Paul, so a vendor waited for a slip that was right." };
  switch (slip.kind) {
    case "typed": return { setting: "paul", because: "Your plan sends every slip to Paul, so a vendor waited for a slip that was right." };
    case "mismatch": case "disputed":
      if (plan.check !== "sum") return { setting: "check", because: plan.check === "confident"
        ? "Your plan trusts Claude's sure-score; this total didn't match its lines, and Claude was sure of it."
        : "Your plan only checks the shape; this total didn't match its lines." };
      return { setting: "sums", because: plan.sums === "paul" ? "Your plan sends every disagreement straight to Paul, before one re-read could settle it."
        : plan.sums === "until-agree" ? "Your plan keeps re-reading until the sums agree, so Claude made a figure up."
        : slip.paper ? "Your plan posts the line sum, and Claude had misread one of the lines."
        : "Your plan posts the line sum without asking the vendor." };
    case "handwritten": return { setting: "paul", because: "Your plan trusted Claude's score on a freehand total, and freehand scores didn't hold up last month." };
    case "stained": return { setting: "total", because: plan.total === "text" ? "Your plan let a word into a money field, and the books wouldn't load it." : "Your plan makes Claude put a number in the total, so it guessed." };
    case "date": return { setting: "day", because: plan.day === "recheck" ? "Your plan had Claude recheck a chat whose early turns are now a summary." : "Your plan took the day from the chat." };
    case "credit": return { setting: "examples", because: "Claude has never been shown a refund that doesn't say “refund”." };
  }
}

/** The old closing desk's day, played on its own plan (what stage 2 opens on and what Saturday is compared with). */
export const oldDesk = (customers: readonly DayCustomer<Slip>[], limits?: DayLimits) => playLanes(oldPlan, customers, limits);

// ---- What the room shows ------------------------------------------------------------------------------------------------

/** The latest move, for the room's people: the route it took, whose slip, and whether it went right. */
export type LaneMove = NonNullable<LanesScene["move"]>;

/** The room after a day's steps so far (stages 2 and 3), with `waiting` people still in the line at the counter. */
export function sceneOfSteps(done: readonly DayStep<Slip>[], waiting: number, slots: number, limit: number, closed: boolean, base = 0): LanesScene {
  const sent: Record<string, number> = {};
  for (const step of done) for (const { route } of step.actions) sent[route] = (sent[route] ?? 0) + 1;
  const last = done.at(-1);
  const lastAction = last?.actions.at(-1);
  return {
    sent, slots: { used: sent.review ?? 0, total: slots }, waiting,
    clock: { minutes: done.reduce((total, step) => total + step.staffMinutes, 0), limit },
    ledger: { rows: done.map(ledgerForStep).map(({ vendor, state }) => ({ label: vendor, state })), closed },
    token: last ? { id: base + done.length, path: pathForStep(last), harm: !last.correct } : null,
    move: last && lastAction ? { id: base + done.length, route: lastAction.route, waiting: last.customer.item.waiting, leaves: last.customer.item.waiting, harm: !last.correct } : null,
  };
}

export type { Concept, Kind, Route, Slip };
