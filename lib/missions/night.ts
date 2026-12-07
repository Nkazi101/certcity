// Northline's migration as a night on a timeline, not a line of people. Work sits in lanes (one per Claude Code session)
// from 8 p.m. to 6 a.m. How each task is worked takes time: planning costs more up front than a direct edit, and the wrong
// approach adds rework that pushes everything after it in that lane later. At 2:04 a.m. the reconcile session dies; how
// well it recovers depends on whether its notes were written at 1:20. The cutover must finish by 6 a.m.
// Every judgement (right or wrong approach, orders lost) comes from the migration-review pack's consequence model, so the
// timeline and the pack's checks always agree. Pure logic; scripts/check-night.cjs runs it.
import { answerFor, beatOf, migrationReview } from "./packs/migration-review";
import type { Beat, Concept, Route, Task } from "./packs/migration-review";
import type { DayCustomer } from "./kit";

export const nightStart = 20 * 60; // 8 p.m., in minutes after midnight the day before
export const nightLength = 10 * 60; // to 6 a.m.
/** 2:04 a.m., in minutes after 8 p.m. */
export const crashAt = 4 * 60 + 2 * 60 + 4;

export type LaneId = "import" | "reconcile" | "billing";
export const lanes: readonly { id: LaneId; label: string; session: string; rack: string }[] = [
  { id: "import", label: "Import & cutover", session: "cutover-prep", rack: "import" },
  { id: "reconcile", label: "Reconcile", session: "reconcile-trace", rack: "reconcile" },
  { id: "billing", label: "Billing & lookup", session: "billing-refs", rack: "billing" },
];
export const laneIndex: Record<LaneId, number> = { import: 0, reconcile: 1, billing: 2 };

/** Time each route takes on top of the task itself, for a route a kind doesn't offer (minutes of night). */
export const approachMinutes: Record<Route, number> = { direct: 5, plan: 20, split: 15, resume: 5, fork: 10, offload: 10, refine: 15 };
/** The time a move takes on this task: the kind's own answer says it (a copy with its own files takes longer to set up). */
export const minutesOf = (task: Task, route: Route) => answerFor(task.kind, route)?.minutes ?? approachMinutes[route];
/** Every task's own work, before the approach. */
export const baseMinutes = 20;
/** Rework from a wrong approach: each minute of follow-up the pack charges is this many minutes of night. */
export const reworkFactor = 7;
/** Orders dropped each time a change goes out the wrong way (the pack's stake). */
export const ordersPerLoss = 15;
export const ordersOnShelf = 120;
/** Extra minutes the 2:04 pickup spends re-checking when nothing was written down before it. */
export const recheckMinutes = 30;

export type Slot = { index: number; lane: LaneId; at: number; crash?: boolean; needs?: number };

/** The cutover's schedule, aligned to the pack's big day (migrationReview.day.big()). `at` is minutes after 8 p.m. */
export const cutoverSlots: readonly Slot[] = [
  { index: 0, lane: "import", at: 0 }, { index: 1, lane: "import", at: 20 }, { index: 2, lane: "billing", at: 10 },
  { index: 3, lane: "reconcile", at: 30 }, { index: 4, lane: "billing", at: 60 }, { index: 5, lane: "import", at: 90 },
  { index: 6, lane: "reconcile", at: 100 }, { index: 7, lane: "billing", at: 130 }, { index: 8, lane: "import", at: 150 },
  { index: 9, lane: "reconcile", at: 180 }, { index: 10, lane: "billing", at: 200 },
  // 2:04 a.m.: the reconcile session dies. Its recovery leans on the notes written at 1:20 (slot 16).
  { index: 11, lane: "reconcile", at: crashAt, crash: true, needs: 16 },
  { index: 12, lane: "billing", at: 270 }, { index: 13, lane: "import", at: 230 }, { index: 14, lane: "reconcile", at: 250 },
  { index: 15, lane: "import", at: 280 }, { index: 16, lane: "reconcile", at: 320 }, { index: 17, lane: "import", at: 330 },
  { index: 18, lane: "billing", at: 380 }, { index: 19, lane: "import", at: 400 }, { index: 20, lane: "billing", at: 430 },
  { index: 21, lane: "reconcile", at: 450 }, { index: 22, lane: "import", at: 490 }, { index: 23, lane: "billing", at: 510 },
];

/** A normal night for watching the runbook: the pack's normal day, two lanes, 8 p.m. to past midnight. */
/** Nine tasks (the pack's normal day: scripts/check-night.cjs checks the count). */
export const normalSlots: readonly Slot[] = Array.from({ length: 9 }, (_, index) => ({ index, lane: index % 2 ? "billing" : "import", at: index * 26 }));
/** By hand, tasks reach the wall every 26 minutes, alternating between the import and billing lanes. */
export const handSlot = (index: number): Slot => ({ index, lane: index % 2 ? "billing" : "import", at: 10 + index * 26 });
/** The lane (and rack) each saved session runs in: the reconcile session is the reconcile lane. */
export const sessionLane: Readonly<Record<string, LaneId>> = {
  "cutover-prep": "import", "cutover-main": "import", "reconcile-trace": "reconcile", "ledger-trace": "reconcile", "ledger-map-3": "reconcile",
  "billing-refs": "billing", "lookup-trace": "billing", "retry-design": "billing",
};
/** By hand, a task that belongs to a session runs in that session's lane; any other task alternates import and billing.
 *  So the lane on the wall, the rack in the room and the reading's "Reconcile lane" always name the same place. */
export const laneFor = (item: Task, index: number): LaneId => (item.session && sessionLane[item.session]) || handSlot(index).lane;
const handSlotFor = (item: Task, index: number): Slot => ({ ...handSlot(index), lane: laneFor(item, index) });

export type Action = { task: Task; route: Route; correct: boolean; text: string; beat: Beat; minutes: number };
export type Bar = {
  index: number;
  lane: LaneId;
  customer: DayCustomer<Task>;
  /** Minutes after 8 p.m. */
  scheduled: number;
  start: number;
  /** The task's own work plus its approach. */
  work: number;
  /** Rework added by a wrong approach (and by a recovery that had no notes to lean on). */
  rework: number;
  end: number;
  actions: readonly Action[];
  correct: boolean;
  ordersLost: number;
  crash: boolean;
  /** A dependency that wasn't met (the notes behind a recovery). */
  missingNeed?: string;
  /** Still waiting on a move (by hand, a follow-up not answered yet). */
  open?: boolean;
};

export type NightResult = {
  bars: readonly Bar[];
  /** When each lane finished, minutes after 8 p.m. */
  laneEnds: Record<LaneId, number>;
  finish: number;
  ordersLost: number;
  reviewMinutes: number;
  spendCents: number;
  correct: number;
  served: number;
  goals: readonly { label: string; passed: boolean }[];
  passed: boolean;
};

export const nightGoals = [
  "Every task worked the right way",
  "No orders lost in the cutover",
  "Cutover finished by 6 a.m.",
  `Priya's review time within ${migrationReview.day.limits.staffMinutes} minutes`,
  `Claude spend within $${(migrationReview.day.limits.spendCents / 100).toFixed(2)}`,
] as const;

/**
 * Play a night: each task goes the way the rules (or the learner's picks) say, in its lane, and delays carry forward.
 * `pick` may return undefined for a move not made yet (by hand): the bar stops there, open.
 */
export function playNight(pick: (task: Task) => Route | undefined, customers: readonly DayCustomer<Task>[], slots: readonly Slot[], judged = true): NightResult {
  const pack = migrationReview;
  const laneFree: Record<LaneId, number> = { import: 0, reconcile: 0, billing: 0 };
  const results = new Map<number, Bar>();
  let reviewMinutes = 0;
  let spendCents = 0;
  for (const slot of [...slots].sort((left, right) => left.at - right.at || left.index - right.index)) {
    const customer = customers[slot.index];
    if (!customer) continue;
    const actions: Action[] = [];
    let work = baseMinutes;
    let rework = 0;
    let lost = 0;
    let open = false;
    spendCents += pack.day.personCents;
    for (let task: Task | undefined = customer.item, tries = 0; task && tries < 3; tries += 1) {
      const route = pick(task);
      if (!route) { open = true; break; }
      const outcome = pack.consequence(task, route);
      const minutes = minutesOf(task, route);
      actions.push({ task, route, correct: outcome.correct, text: outcome.text, beat: beatOf(task, route), minutes });
      work += minutes + (tries ? baseMinutes : 0);
      rework += outcome.minutes * reworkFactor;
      reviewMinutes += outcome.minutes + (pack.day.routeMinutes[route] ?? 0);
      spendCents += (pack.day.routeCents[route] ?? 0) + (outcome.cents ?? 0);
      lost += outcome.stake ? ordersPerLoss : 0;
      task = outcome.correct ? outcome.follow : undefined;
    }
    let missingNeed: string | undefined;
    const need = slot.needs !== undefined ? results.get(slot.needs) : undefined;
    if (need && !need.correct && actions.length && actions.every(({ correct }) => correct)) {
      rework += recheckMinutes;
      missingNeed = `The findings weren't written down at ${clock(need.start)}, so the session, picked up from its latest summary, spent half an hour re-checking what it had already ruled out.`;
    }
    const start = Math.max(slot.at, laneFree[slot.lane]);
    const end = start + work + rework;
    laneFree[slot.lane] = end;
    results.set(slot.index, {
      index: slot.index, lane: slot.lane, customer, scheduled: slot.at, start, work, rework, end, actions,
      correct: actions.length > 0 && actions.every(({ correct }) => correct), ordersLost: lost, crash: !!slot.crash, missingNeed, ...(open ? { open } : {}),
    });
  }
  const bars = [...results.values()].sort((left, right) => left.start - right.start || left.index - right.index);
  const finish = Math.max(0, ...Object.values(laneFree));
  // The shelf holds 120: once it is empty, nothing more can be lost.
  const ordersLost = Math.min(ordersOnShelf, bars.reduce((sum, bar) => sum + bar.ordersLost, 0));
  const correct = bars.filter((bar) => bar.correct && !bar.missingNeed).length;
  const goals = judged ? [
    { label: nightGoals[0], passed: correct === bars.length },
    { label: nightGoals[1], passed: ordersLost === 0 },
    { label: nightGoals[2], passed: finish <= nightLength },
    { label: nightGoals[3], passed: reviewMinutes <= pack.day.limits.staffMinutes },
    { label: nightGoals[4], passed: spendCents <= pack.day.limits.spendCents },
  ] : [];
  return { bars, laneEnds: laneFree, finish, ordersLost, reviewMinutes, spendCents, correct, served: bars.length, goals, passed: judged && goals.every(({ passed }) => passed) };
}

/** Play a night on a runbook (Claude's rules for each kind of task). */
export const playRunbook = (rules: Record<string, string>, customers: readonly DayCustomer<Task>[], slots: readonly Slot[], judged = true) =>
  playNight((task) => rules[migrationReview.rules.kindOf(task)] as Route, customers, slots, judged);

export const cutover = () => migrationReview.day.big();
export const normalNight = () => migrationReview.day.normal();

/** "2:04 a.m." for minutes after 8 p.m. */
export function clock(minutes: number) {
  const total = (nightStart + Math.round(minutes)) % (24 * 60);
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  return `${hours % 12 || 12}:${String(mins).padStart(2, "0")} ${hours < 12 ? "a.m." : "p.m."}`;
}

// ---- By hand: the night so far ---------------------------------------------------------------------------------------

/** One move by hand, as the shared stage-1 flow records it (components/missions/talk-hand.tsx HandDone). */
export type HandMove = { item: Task; route: string; correct: boolean; entry: number };

/**
 * Tonight by hand, folded from the moves so far: each queue entry with a move is a bar in its slot, played as the
 * learner answered it; a session picked up later in the night leans on the latest handover of the same session before it
 * (its notes). `current` is the task waiting at the wall (it has no bar yet), and `reviewing` says a result is on screen.
 * `now` is where the wall's needle stands: the end of the latest bar while its result is read, the waiting task's start
 * while it waits, the end of the night once everything is done.
 */
export function nightSoFar(done: readonly HandMove[], current: { item: Task; entry: number } | null, reviewing: boolean) {
  const firsts = new Map<number, Task>();
  for (const move of done) if (!firsts.has(move.entry)) firsts.set(move.entry, move.item);
  const entries = [...firsts.keys()].sort((left, right) => left - right);
  const picks = new Map<string, Route>(done.map(({ item, route }) => [item.id, route as Route]));
  const customers: DayCustomer<Task>[] = [];
  const slots: Slot[] = [];
  for (const entry of entries) {
    const item = firsts.get(entry)!;
    customers[entry] = { name: "", line: item.line, item };
    const slot = handSlotFor(item, entry);
    if (item.kind === "dead-session" && item.session) {
      const before = entries.filter((other) => other < entry && firsts.get(other)!.kind === "context-full" && firsts.get(other)!.session === item.session);
      if (before.length) slot.needs = before.at(-1);
    }
    slots.push(slot);
  }
  const result = playNight((task) => picks.get(task.id), customers, slots, false);
  const lastEntry = done.at(-1)?.entry;
  const latest = lastEntry === undefined ? undefined : result.bars.find(({ index }) => index === lastEntry);
  const waiting = current && !reviewing ? handSlotFor(current.item, current.entry) : null;
  const due = waiting ? { lane: waiting.lane, at: Math.max(waiting.at, result.laneEnds[waiting.lane]) } : null;
  const now = reviewing && latest ? latest.end : due ? due.at : result.finish;
  return { result, now, due, latest };
}

/** Rework so far, in minutes of night. */
export const reworkOf = (result: NightResult) => result.bars.reduce((sum, bar) => sum + bar.rework, 0);

export type { Concept, Route, Task };
