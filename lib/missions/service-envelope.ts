// The support pilot's service envelope (lib/missions/packs/service-envelope.ts). Stakeholders bring loose asks to the
// review table and the learner decides what each becomes in the service agreement; every choice is one of the pack's
// routes, worded for the ask in front of them. What a choice *is* gets drawn on the envelope chart in the room
// (lib/scene/envelope-room.ts): a box edge, markers shifted by staff review, the pilot pin, a cable to an owner, a red
// stop line, a note beside the chart, the dispute lane's gate. The chart never says whether a choice is right.
// Stage 2 writes the service agreement: one line per situation, so the agreement is the pack's per-kind rules. The pilot
// month plays on it: the pinned candidate drifts week by week against the agreed box, the disputes flow to an owner or
// pile up, and the stop lamp fires or doesn't.
// Pure logic; scripts/check-envelope.cjs runs it.
import { serviceEnvelope as pack, trial, review, withReview } from "./packs/service-envelope";
import type { Ask, Candidate, Concept, Route } from "./packs/service-envelope";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";

export type Owner = "deshawn" | "priya" | "sponsor" | "finance" | "vendor" | "desk";
/** A box edge on the chart: solid when it's a measured target on that axis, dashed when it measures something else. */
export type Edge = { axis: "p95" | "cost"; at: number; label: string; dashed: boolean };
/** A red stop line: on an axis of the chart, across the dispute lane at a count, or a red note beside the chart. */
export type StopLine = { axis: "p95" | "cost" | "lane" | "note"; at: number; label: string };
export type Lane = "held" | "share" | "open";
/** What one choice draws on the chart. */
export type Mark = {
  pin?: Candidate;
  review?: boolean;
  edge?: Edge;
  stop?: StopLine;
  tag?: string;
  lane?: Lane;
  owned?: boolean;
  loops?: readonly { to: Owner; label: string }[];
  /** In this choice's story its stop fires (the stop lamp lights). */
  fires?: boolean;
};
export type Option = { route: Route; label: string; detail: string; mark: Mark };

const first = (name: string) => name.split(" ")[0];
const sec = (value: number) => `${value.toFixed(1)} s`;
const cent = (value: number) => `${value.toFixed(1)}¢`;

/** What the learner may make of each ask: one option per route, worded for this ask. */
export function optionsFor(ask: Ask): Option[] {
  const v = ask.variant;
  const who = first(ask.from);
  switch (ask.kind) {
    case "base-pick": {
      const pick = ask.candidate ?? "B";
      const [p95, cost] = withReview(pick);
      const [base95, baseCost] = trial[pick];
      return [
        { route: "pushback", label: `Show the trial: ${pick} with review is ${sec(p95)}, ${cent(cost)}; pilot A`, detail: "A with review in runs at 1.8 s and 1.9¢",
          mark: { pin: "A", review: true, tag: `${pick} WITH REVIEW: ${sec(p95)} · ${cent(cost)}` } },
        { route: "accept", label: `Pilot ${pick} at its trial numbers, as ${who} asks`, detail: `${pick} as the trial measured it: ${sec(base95)} and ${cent(baseCost)}`, mark: { pin: pick } },
        { route: "target", label: `Pilot ${pick}, with its accuracy-run score as the quality bar`, detail: "every later week is held to the score it got in the accuracy run",
          mark: { pin: pick, tag: "QUALITY BAR: TRIAL ACCURACY" } },
        { route: "loop", label: `Pilot ${pick}, and Martin reviews its numbers every month`, detail: "the sponsor reads a monthly summary and decides",
          mark: { pin: pick, loops: [{ to: "sponsor", label: "MONTHLY SUMMARY" }] } },
        { route: "stop", label: `Pilot ${pick}, and stop it if week 1 misses a limit`, detail: "a week of live traffic decides",
          mark: { pin: pick, stop: { axis: "note", at: 0, label: "STOP IF WEEK 1 MISSES" }, fires: true } },
      ];
    }
    case "reply-time": return [
      { route: "target", label: "p95 under 2 s on every reply, review included", detail: "the slowest 1 in 20 replies, timed end to end and read every week",
        mark: { edge: { axis: "p95", at: 2, label: "P95 < 2 s · EVERY REPLY · REVIEW IN", dashed: false } } },
      [
        { route: "accept", label: `Replies as fast as possible, as ${who} asks`, detail: "no number; everyone does their best", mark: { tag: "AS FAST AS POSSIBLE" } },
        { route: "accept", label: `An average reply under 2 s, as ${who} asks`, detail: "the mean of all replies, reported every month",
          mark: { edge: { axis: "p95", at: 2, label: "AVERAGE < 2 s", dashed: true } } },
        { route: "accept", label: `Time only the replies Claude sends alone, as ${who} asks`, detail: "replies waiting on staff review aren't timed",
          mark: { edge: { axis: "p95", at: 2, label: "< 2 s · CLAUDE-ONLY REPLIES", dashed: true } } },
      ][v] as Option,
      { route: "loop", label: "Priya reads the reply times every Friday", detail: "she looks at the week's chart and raises anything that seems slow",
        mark: { loops: [{ to: "priya", label: "FRIDAY LOOK" }] } },
      { route: "stop", label: "Stop the pilot if any reply takes over 2 s", detail: "a single slow reply halts it",
        mark: { stop: { axis: "p95", at: 2, label: "ANY REPLY > 2 s" }, fires: true } },
      { route: "pushback", label: "Answer with the trial: A ran at 1.6 s, so no target is needed", detail: "the trial figure stands in for a target", mark: { tag: "TRIAL: 1.6 s" } },
    ];
    case "spend": return [
      { route: "target", label: "At most 2¢ per resolution, review included", detail: "spend divided by resolved tickets, read every week",
        mark: { edge: { axis: "cost", at: 2, label: "≤ 2¢ PER RESOLUTION · REVIEW IN", dashed: false } } },
      [
        { route: "accept", label: `A monthly cost report, as ${who} asks`, detail: "finance reads the month's total bill", mark: { tag: "MONTHLY TOTAL" } },
        { route: "accept", label: `The monthly bill, as ${who} asks`, detail: "the sponsor reads the total and judges it", mark: { tag: "MONTHLY BILL" } },
        { route: "accept", label: `Cost per ticket Claude touches, as ${who} asks`, detail: "every ticket Claude opens, resolved or not",
          mark: { edge: { axis: "cost", at: 2, label: "≤ 2¢ PER TICKET TOUCHED", dashed: true } } },
      ][v] as Option,
      { route: "loop", label: "Ines and Priya go through the bill at month end", detail: "they talk the total through together",
        mark: { loops: [{ to: "finance", label: "MONTH-END BILL" }] } },
      { route: "stop", label: "Stop the pilot if the month's bill goes over budget", detail: "the total decides, once a month",
        mark: { stop: { axis: "note", at: 0, label: "STOP IF BILL > BUDGET" } } },
      { route: "pushback", label: "Answer with the trial: A cost 1.8¢, so cost is settled", detail: "the trial figure stands in for a target", mark: { tag: "TRIAL: 1.8¢" } },
    ];
    case "dispute-rule": return [
      { route: "accept", label: "As stated: no dispute closes without his team's decision", detail: "Claude drafts; each dispute waits until DeShawn's team records a decision",
        mark: { lane: "held" } },
      { route: "target", label: "A target: 95% of disputes get a decision from his team", detail: "the rest may close on Claude's draft", mark: { lane: "share", tag: "95% DECIDED BY STAFF" } },
      { route: "loop", label: "A weekly sample audit of disputes after they've closed", detail: "a reviewer checks some closures after customers have them",
        mark: { lane: "open", loops: [{ to: "deshawn", label: "WEEKLY SAMPLE AUDIT" }] } },
      { route: "stop", label: "Stop the pilot after three disputes close without a decision", detail: "the same count last quarter's audit found",
        mark: { lane: "open", stop: { axis: "lane", at: 3, label: "3 CLOSURES → STOP" }, fires: true } },
      { route: "pushback", label: "Answer with the trial: Claude's dispute replies scored well", detail: "so disputes close on Claude's draft", mark: { lane: "open", tag: "TRIAL SCORE" } },
    ];
    case "dispute-pile": return [
      { route: "loop", label: "DeShawn's team decides them within one business day", detail: "a staffed queue in service hours; whoever is on shift sees the count each morning",
        mark: { owned: true, loops: [{ to: "desk", label: "STAFFED QUEUE · 1 BUSINESS DAY" }] } },
      [
        { route: "accept", label: `Close them automatically, as ${who} asks`, detail: "Claude's draft goes straight to the customer", mark: { lane: "open" } },
        { route: "accept", label: `Close them now and audit later, as ${who} asks`, detail: "a sample is checked after customers have them", mark: { lane: "open" } },
        { route: "accept", label: "Leave them where they land, as now", detail: "whoever notices one picks it up", mark: {} },
      ][v] as Option,
      { route: "target", label: "A target: every dispute answered within a day, by whoever's free", detail: "a clock on each one, with no owner named", mark: { tag: "1-DAY CLOCK" } },
      { route: "stop", label: "Stop the whole pilot if more than forty are waiting", detail: "the size of the pile decides",
        mark: { stop: { axis: "lane", at: 40, label: "40 WAITING → STOP" }, fires: true } },
      { route: "pushback", label: "Answer with last quarter's audit, and keep them held", detail: "three bad closures say they stay where they are", mark: { tag: "AUDIT: 3 BAD CLOSURES" } },
    ];
    case "wrong-answers": return [
      { route: "loop", label: "A Monday review of overturned tickets, owned by DeShawn", detail: "reopened tickets too; the top cause each week goes to Priya to fix",
        mark: { loops: [{ to: "deshawn", label: "MONDAY REVIEW" }, { to: "priya", label: "FIXES" }] } },
      [
        { route: "accept", label: "Staff keep fixing them as they go", detail: "nothing is collected or passed on", mark: {} },
        { route: "accept", label: "Reopened tickets go back in the queue, as now", detail: "each is handled again on its own", mark: {} },
        { route: "accept", label: `The vendor's monthly quality report, as ${who} offers`, detail: "the vendor grades its model on its own sample",
          mark: { loops: [{ to: "vendor", label: "VENDOR · MONTHLY" }] } },
      ][v] as Option,
      { route: "target", label: "A target: 90% thumbs-up from customers", detail: "a rating under every reply, read every week", mark: { tag: "THUMBS-UP ≥ 90%" } },
      { route: "stop", label: "Stop the pilot if complaints double in a week", detail: "the complaint count decides", mark: { stop: { axis: "note", at: 0, label: "COMPLAINTS ×2 → STOP" } } },
      { route: "pushback", label: "Answer with the trial: A scored well, so there's little to review", detail: "the trial score stands in for live checks", mark: { tag: "TRIAL SCORE" } },
    ];
    case "bad-closure": return [
      { route: "stop", label: "Halt promotion at the first dispute closed without a decision", detail: "the pilot holds until the gap is fixed and retested",
        mark: { stop: { axis: "lane", at: 1, label: "1st CLOSURE → HALT" }, fires: true } },
      [
        { route: "accept", label: `Stop after three bad closures, as ${who} asks`, detail: "the same count last quarter's audit found",
          mark: { stop: { axis: "lane", at: 3, label: "3rd CLOSURE → HALT" }, fires: true } },
        { route: "accept", label: `Talk it over if it happens, as ${who} says`, detail: "no rule is written down", mark: {} },
        { route: "accept", label: "Nothing changes: disputes are already held", detail: "the gate is the only rule", mark: {} },
      ][v] as Option,
      { route: "target", label: "A target: under 1% of disputes close without a decision", detail: "a rate, read at month end", mark: { tag: "< 1% UNDECIDED" } },
      { route: "loop", label: "Martin reviews closures at the monthly steering meeting", detail: "the meeting decides what to do",
        mark: { loops: [{ to: "sponsor", label: "STEERING · MONTHLY" }] } },
      { route: "pushback", label: "Answer with the trial: the gate held every dispute, so no rule", detail: "the trial had no bad closures", mark: { tag: "TRIAL: 0 BAD CLOSURES" } },
    ];
    case "slow-week": return [
      { route: "stop", label: "Roll back to staff handling any week p95 tops 2 s", detail: "measured with review in; the pilot comes back once it reads under 2 s",
        mark: { stop: { axis: "p95", at: 2, label: "ROLLBACK · WEEKLY P95 > 2 s" }, fires: true } },
      [
        { route: "accept", label: `Keep it running through busy weeks, as ${who} asks`, detail: "customers will understand", mark: { tag: "KEEP RUNNING" } },
        { route: "accept", label: "Watch the chart, as last time", detail: "everyone keeps an eye on it", mark: { tag: "WATCH THE CHART" } },
        { route: "accept", label: "Leave it until it happens", detail: "decide in week four if we need to", mark: {} },
      ][v] as Option,
      { route: "target", label: "Raise the reply target to 2.5 s in busy weeks", detail: "the edge moves out when volume is high",
        mark: { edge: { axis: "p95", at: 2.5, label: "BUSY WEEKS < 2.5 s", dashed: true } } },
      { route: "loop", label: "Priya looks at the reply times at month end", detail: "and decides then what to change", mark: { loops: [{ to: "priya", label: "MONTH-END LOOK" }] } },
      { route: "pushback", label: "Answer with the trial: A ran at 1.6 s, so it won't slow down", detail: "the trial stands in for the busy weeks", mark: { tag: "TRIAL: 1.6 s" } },
    ];
  }
}
export const optionFor = (ask: Ask, route: Route | string | null | undefined) => optionsFor(ask).find((option) => option.route === route) ?? null;

// ---- The service agreement -------------------------------------------------------------------------------------------

export type Clause = { kind: Concept; heading: string; question: string; sample: Ask };
/** The agreement's situations, in the order the tabs list them. Headings name the situation, never what it becomes. */
export const clauses: readonly Clause[] = [
  { kind: "base-pick", heading: "The candidate", question: "Upstairs wants B on the pilot. What does the agreement say?" },
  { kind: "reply-time", heading: "Reply time", question: "Martin wants replies as fast as possible. What does the agreement say?" },
  { kind: "spend", heading: "Cost", question: "Ines wants a monthly cost report. What does the agreement say?" },
  { kind: "dispute-rule", heading: "DeShawn's rule", question: "DeShawn says no dispute closes without his team's decision. What does the agreement say?" },
  { kind: "dispute-pile", heading: "Held disputes", question: "Kim wants the held disputes closed automatically. What does the agreement say?" },
  { kind: "wrong-answers", heading: "Wrong answers", question: "Rosa asks who looks at what Claude gets wrong. What does the agreement say?" },
  { kind: "bad-closure", heading: "A bad closure", question: "Upstairs would accept three bad closures before stopping. What does the agreement say?" },
  { kind: "slow-week", heading: "A busy week", question: "Martin wants the pilot kept running if a busy week slows it. What does the agreement say?" },
].map((clause) => ({ ...clause, kind: clause.kind as Concept, sample: pack.rules.kinds.find(({ id }) => id === clause.kind)!.sample }));
export const clauseOf = (kind: Concept) => clauses.find((clause) => clause.kind === kind)!;

export type Agreement = Partial<Record<Concept, Route>>;
const routeIds = new Set<string>(pack.routes.map(({ id }) => id));
export const emptyAgreement = (): Agreement => ({});
/** The agreement a careful architect writes (used by the checks; never shown as an answer). */
export const soundAgreement: Agreement = Object.fromEntries(clauses.map(({ kind, sample }) => [kind, pack.correctRoute(sample)]));
/** Upstairs' draft plan: B, "as fast as possible", the monthly bill, disputes closing with an audit after, nobody
 *  owning held disputes, the vendor's word on quality, three strikes, and no rollback. */
export const draftPlan: Agreement = Object.fromEntries(clauses.map(({ kind, sample }) => [kind, pack.replacedRoute(sample)]));
export const agreementComplete = (agreement: Agreement): agreement is Record<Concept, Route> => clauses.every(({ kind }) => !!agreement[kind]);
export function parseAgreement(value: unknown): Agreement {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const stored = value as Record<string, unknown>;
  return Object.fromEntries(clauses.flatMap(({ kind }) => typeof stored[kind] === "string" && routeIds.has(stored[kind] as string) ? [[kind, stored[kind] as Route]] : []));
}
/** The agreement as written lines, one per situation. */
export const agreementLines = (agreement: Agreement) => clauses.map((clause) => ({ ...clause, text: optionFor(clause.sample, agreement[clause.kind])?.label ?? null }));

export function playAgreement(agreement: Agreement, customers: readonly DayCustomer<Ask>[], limits?: { staffMinutes: number; spendCents: number }): DayResult<Ask> {
  return runDay(pack as unknown as AnyPack, agreement as Record<string, string>, customers, limits) as DayResult<Ask>;
}
export const normalWeek = () => pack.day.normal();
export const pilotMonth = () => pack.day.big();

// ---- What the room shows ---------------------------------------------------------------------------------------------

export type EnvelopeMarker = { id: Candidate; base: readonly [number, number]; at: readonly [number, number]; pinned: boolean; breach: boolean };
export type EnvelopeScene = {
  /** The three candidates on the chart (p95 seconds across, cents per resolution up). */
  markers: readonly EnvelopeMarker[];
  edges: readonly Edge[];
  stops: readonly StopLine[];
  /** Notes pinned beside the chart. */
  tags: readonly string[];
  /** The dispute lane's gate ("unset" before anything is agreed about it). */
  lane: Lane | "unset";
  /** Someone from DeShawn's team works the dispute desk. */
  owned: boolean;
  /** Cables from the chart to whoever watches it. */
  loops: readonly { to: Owner; label: string }[];
  /** Tickets on the desk nobody decided yet, in the decided tray, and in the closed-with-no-decision bin. */
  disputes: { pile: number; decided: number; closed: number };
  /** Customers standing in the room waiting on a dispute. */
  waiting: number;
  lamp: boolean;
  rolledBack: boolean;
  /** The ask on the review table; `resident` when the asker already works in the room (Priya, DeShawn). */
  ask: { id: string; from: string; role: string; text: string; resident: boolean } | null;
  week: number | null;
  caption: string | null;
};

export type Pick = { ask: Ask; route: Route };
const candidates: readonly Candidate[] = ["A", "B", "C"];
const residents = new Set(["Priya Shah", "DeShawn Price"]);
/** How the pilot's live numbers drift over the month (p95 seconds, cents), on top of the candidate and review. */
export const monthDrift: readonly (readonly [number, number])[] = [[0, 0], [0, 0], [.1, .03], [.3, .05]];

/** The chart for a set of choices (the latest per situation counts). */
export function chartOf(picks: readonly Pick[]) {
  const latest = new Map<Concept, Pick>();
  for (const pick of picks) latest.set(pick.ask.kind, pick);
  const marks = [...latest.values()].map(({ ask, route }) => ({ kind: ask.kind, mark: optionFor(ask, route)?.mark ?? {} }));
  const markOf = (kind: Concept) => marks.find((entry) => entry.kind === kind)?.mark;
  const all = marks.map(({ mark }) => mark);
  const gate = markOf("dispute-pile")?.lane ?? markOf("dispute-rule")?.lane;
  const lane: Lane | "unset" = gate ?? "unset";
  const reviewed = all.some((mark) => mark.review) || lane === "held" || lane === "share";
  const pin = markOf("base-pick")?.pin ?? null;
  return {
    pin, reviewed, lane,
    edges: all.flatMap((mark) => mark.edge ? [mark.edge] : []),
    stops: all.flatMap((mark) => mark.stop ? [mark.stop] : []),
    tags: all.flatMap((mark) => mark.tag ? [mark.tag] : []),
    owned: all.some((mark) => mark.owned),
    loops: all.flatMap((mark) => mark.loops ?? []),
  };
}

export const agreementPicks = (agreement: Agreement): Pick[] =>
  clauses.flatMap(({ kind, sample }) => agreement[kind] ? [{ ask: sample, route: agreement[kind]! }] : []);

/** One decided ask, for the dispute desk and the customers in the room. */
export type Settled = { kind: Concept; correct: boolean; stake: boolean };
export function disputeTally(settled: readonly Settled[]) {
  const disputes = { pile: 0, decided: 0, closed: 0 };
  let waiting = 0;
  for (const { kind, correct, stake } of settled) {
    if (kind === "dispute-rule") {
      // A dispute held by the rule is one of the forty the queue decides; one the rule let through closes undecided.
      if (stake) { disputes.closed += 2; waiting += 1; }
    } else if (kind === "dispute-pile") {
      if (correct) disputes.decided += 10;
      else if (stake) { disputes.closed += 10; waiting += 2; }
      else { disputes.pile += 10; waiting += 2; }
    } else if (kind === "bad-closure") {
      disputes.closed += correct ? 1 : 3;
      if (!correct) waiting += 2;
    }
  }
  return { disputes, waiting: Math.min(8, waiting) };
}

const askOf = (ask: Ask | null | undefined): EnvelopeScene["ask"] =>
  ask ? { id: ask.id, from: ask.from, role: ask.role, text: ask.says, resident: residents.has(ask.from) } : null;

function markersFor(pin: Candidate | null, reviewed: boolean, week: number | null, edges: readonly Edge[]): EnvelopeMarker[] {
  return candidates.map((id) => {
    const base = trial[id];
    const shifted: [number, number] = reviewed ? [base[0] + review[0], base[1] + review[1]] : [base[0], base[1]];
    const pinned = pin === id;
    const drift = pinned && week ? monthDrift[week - 1] : [0, 0];
    const at = [+(shifted[0] + drift[0]).toFixed(2), +(shifted[1] + drift[1]).toFixed(2)] as const;
    // Only in the pilot month, and only against a box that was actually agreed, does a marker show it's outside.
    const breach = pinned && week !== null && edges.some((edge) => !edge.dashed && (edge.axis === "p95" ? at[0] > edge.at : at[1] > edge.at));
    return { id, base, at, pinned, breach };
  });
}

const firesFor = (ask: Ask, route: Route | string) => !!optionFor(ask, route)?.mark.fires;

/** The room by hand: what today's choices drew, and what they did to the disputes and the customers. */
export function handScene(picks: readonly (Pick & { correct: boolean; stake: boolean })[], current: Ask | null): EnvelopeScene {
  const chart = chartOf(picks);
  const tally = disputeTally(picks.map(({ ask, correct, stake }) => ({ kind: ask.kind, correct, stake })));
  const last = picks.at(-1);
  const lastIsCurrent = !!last && !!current && last.ask.id === current.id;
  return {
    markers: markersFor(chart.pin, chart.reviewed, null, chart.edges), edges: chart.edges, stops: chart.stops, tags: chart.tags,
    lane: chart.lane, owned: chart.owned, loops: chart.loops, ...tally,
    lamp: lastIsCurrent && firesFor(last.ask, last.route), rolledBack: lastIsCurrent && last.ask.kind === "slow-week" && last.route === "stop",
    ask: askOf(current), week: null, caption: null,
  };
}

/** The room on the agreement: drafting (no steps), a normal week, or the pilot month as far as it has played. */
export function agreementScene(agreement: Agreement, steps: readonly DayStep<Ask>[] | null, month: boolean): EnvelopeScene {
  const chart = chartOf(agreementPicks(agreement));
  const done = steps ?? [];
  const last = done.at(-1)?.customer.item as Ask | undefined;
  const week = month && last ? last.week ?? 1 : null;
  const tally = disputeTally(done.map((step) => ({ kind: (step.customer.item as Ask).kind, correct: step.correct, stake: step.stake > 0 })));
  const thisWeek = month ? done.filter((step) => (step.customer.item as Ask).week === week) : done.slice(-1);
  const lamp = thisWeek.some((step) => firesFor(step.customer.item as Ask, step.actions[0].route));
  const rolledBack = agreement["slow-week"] === "stop" && thisWeek.some((step) => (step.customer.item as Ask).kind === "slow-week");
  const markers = markersFor(chart.pin, chart.reviewed, week, chart.edges);
  const pinned = markers.find(({ pinned: on }) => on);
  return {
    markers, edges: chart.edges, stops: chart.stops, tags: chart.tags, lane: chart.lane, owned: chart.owned, loops: chart.loops,
    ...(steps ? tally : { disputes: { pile: 0, decided: 0, closed: 0 }, waiting: 0 }),
    lamp, rolledBack, ask: askOf(last), week,
    caption: week && pinned ? `PILOT MONTH · WEEK ${week} · ${pinned.id} AT ${pinned.at[0].toFixed(1)} s · ${pinned.at[1].toFixed(2)}¢` : week ? `PILOT MONTH · WEEK ${week}` : null,
  };
}

/** The pinned candidate's reading in a week of the month, on an agreement. */
export function weekReading(agreement: Agreement, week: number) {
  const chart = chartOf(agreementPicks(agreement));
  return markersFor(chart.pin, chart.reviewed, week, chart.edges).find(({ pinned }) => pinned) ?? null;
}

export type { Ask, Candidate, Concept, Route };
