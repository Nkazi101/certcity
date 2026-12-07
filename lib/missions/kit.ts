// The mission kit: what every building's mission is made of, in the shape City Dispatch set.
//   Stage 1, by hand: the daily mission. People arrive with work; the learner routes each item (the shared shift engine).
//   Stage 2, Claude's rules: one choice per kind of situation; Claude then works a normal day on those choices.
//   Stage 3, the big day: a hard day with limits on staff time and spend, judged by goals, shown in the room.
// A building pack (lib/missions/packs/*.ts) supplies the content and one consequence model; everything here is generic.
// Pure TypeScript with no browser access, so the checks (scripts/check-missions.cjs) run every pack.
import type { TrackId } from "../claude/blueprints";
import type { ShiftContent, ShiftTicket } from "../shifts/engine";

export type Speaker = { name: string; role: string; portrait?: string };
export type Choice<R extends string> = { id: R; label: string; hint: string };

/** What one routing did. Phrase `text` as the symptom the city sees, never as the fix. */
export type Outcome<I> = {
  correct: boolean;
  text: string;
  /** Follow-up staff minutes this created (0 when it was right). */
  minutes: number;
  /** The building's signature harm happened (City Dispatch: a customer told their order doesn't exist). */
  stake?: boolean;
  /** Something went to someone who shouldn't have it (details, records, a decision). */
  exposed?: boolean;
  /** A further item to route, e.g. the result of a retry. */
  follow?: I;
  /** Spend this item adds on the big day, on top of personCents and the route's routeCents (a per-item cost, such as a
   *  heavy load or a long document). */
  cents?: number;
};

/** The thing on the counter, as data the panel renders: a heading, labelled fields, an optional quoted line. */
export type ItemCard = { heading: string; lines?: readonly (readonly [field: string, value: string])[]; quote?: string };
/** Papers or screens beside the item that bear on it. `trusted` marks the one that counts (a signed sheet, a live system). */
export type ContextPaper = { title: string; text: string; tag?: string; trusted?: boolean };

export type DayCustomer<I> = { name: string; line: string; item: I };
export type DayLimits = { staffMinutes: number; spendCents: number };

export type MissionPack<C extends string = string, I = unknown, R extends string = string, K extends string = string> = {
  /** Storage and shift id, e.g. "central-library". Lowercase letters, digits and hyphens. */
  id: string;
  /** The pathway mission this building's mission is (kept from the missions it replaces, so saves and orientation carry over). */
  missionId: string;
  /** Older pathway missions this one replaces (retired from the pathway). */
  replaces: readonly string[];
  track: TrackId;
  /** City place id (lib/world.ts). */
  place: string;
  building: string;
  /** The room, e.g. "Local history reading room". */
  room: string;
  title: string;
  /** Exam objectives this mission teaches, as the track's guide numbers them. */
  objectives: readonly string[];
  people: {
    /** Opens each daily mission. */
    brief: Speaker;
    /** Closes each daily mission. */
    summary: Speaker;
    /** Explains a miss. */
    why: (concept: C) => Speaker;
    /** Introduces Claude's rules. */
    setup: Speaker;
    /** Sets up the big day. */
    bigDay: Speaker;
  };

  // ---- Stage 1: by hand ----------------------------------------------------------------------------------------------
  content: ShiftContent<C, I>;
  routes: readonly Choice<R>[];
  correctRoute: (item: I) => R;
  /** What the system the learner replaces did with this item (for the city impact comparison). */
  replacedRoute: (item: I) => R;
  consequence: (item: I, route: R) => Outcome<I>;
  card: (item: I) => ItemCard;
  context?: (ticket: ShiftTicket<C, I>) => readonly ContextPaper[];
  /** Field names on the card that the glossary defines (shown as "What the fields mean"). */
  fieldTerms?: readonly string[];
  /** When set, the item arrives after a button press ("Run the lookup"). */
  reveal?: { label: string; busy: string };
  copy: {
    /** What one person at the counter is called ("Patron", "Vendor"). */
    person: string;
    routesLabel: string;
    itemsLabel: string;
    howto: string;
    /** Shown when today's mission is done. */
    done: string;
    back: string;
    first: string;
    clean: (mission: number) => string;
    callbacks: (mission: number, minutes: number) => string;
    unlock: Partial<Record<C, string>>;
    closingClean: string;
    closingSome: (minutes: number) => string;
    /** The stake, counted ("Unsourced figures on the wall"). */
    stakeLabel: string;
  };

  // ---- Stage 2: Claude's rules -------------------------------------------------------------------------------------
  rules: {
    intro: string;
    /** Each kind of situation Claude must tell apart, with one sample item that shows it. */
    kinds: readonly { id: K; label: string; detail: string; sample: I }[];
    /**
     * The kind an item belongs to, read from its deciding fact (not from how the card looks): the rules map one route
     * per kind, and every item is routed by the rule for kindOf(item). A counter-variant (a card that looks like kind X
     * but whose deciding fact makes another rule apply) is therefore just an item whose kindOf returns the kind whose
     * rule decides it; it needs no rule of its own. scripts/check-missions.cjs checks that every item of one kind has
     * the same right route.
     */
    kindOf: (item: I) => K;
    fieldTerms?: readonly string[];
  };

  // ---- Stage 3: the big day ----------------------------------------------------------------------------------------
  day: {
    /** "Peak day", "Exhibit opening". */
    name: string;
    /** The kind of day, as the lineup names it: Rush, Handover, Crash, Cutover, Launch. */
    kind: string;
    brief: string;
    limits: DayLimits;
    /** Staff minutes a route takes even when it's right (a handoff, a review). */
    routeMinutes: Partial<Record<R, number>>;
    /** Spend per person served, and extra spend a route adds (a retry, a large-model pass). */
    personCents: number;
    routeCents: Partial<Record<R, number>>;
    /** Routes that pass the person to someone (the room shows → instead of ✓). */
    handoffRoutes: readonly R[];
    /** The first goal, when "Every <person> got the right reply" doesn't fit the mission. */
    allGoal?: string;
    stakeGoal: string;
    exposedGoal?: string;
    /** false when the day has no spend to judge (claude.ai is priced per seat, not per chat): no spend goal. */
    spend?: false;
    normal: () => DayCustomer<I>[];
    big: () => DayCustomer<I>[];
    held: string;
    missed: string;
    /** What the replaced system did on the same day, as a sentence the summary fills in. */
    replacedName: string;
  };
  /** The room's signature prop in 3D (see lib/scene/room-reactions.ts), and how the work is staged there: a line at a
   *  station (the default) or, for Northline, the migration night on a war-room wall (lib/scene/night-room.ts). */
  /** How the building plays: "queue" (the default desk), one of the CCAR-F mechanics (night, map, crib, wall, shelf,
   *  lanes, pipeline), or a mechanic registered in lib/scene/mission-rooms.ts and components/missions/desks.ts. */
  scene: { stake: string; shape?: string };
  /** How each stage is briefed and guided on screen (components/missions/briefing.tsx): the briefing conversation that
   *  comes before the work, and the goal and steps pinned above it while you work. */
  guide?: { hand: StageGuide; setup: StageGuide; bigDay: StageGuide };
};

/**
 * One stage's briefing and on-screen guide. The briefing is supportive information (why, what's at stake, what you'll
 * handle), said by the stage's person in a few learner-paced beats; the goal and steps are the procedural information,
 * pinned right above the work where they're needed, naming the parts on screen.
 */
export type StageGuide = {
  /** The stage's name, as its tab reads ("The reading room"). */
  name: string;
  /** One sentence: what this stage is for and what done looks like. Pinned at the top of the work. */
  goal: string;
  /** The stage's person (people.brief, people.setup, people.bigDay) talking with you: each beat is their line and the reply
   *  you give to move on. Your last reply starts the work. 2–4 beats. */
  talk: readonly { line: string; reply: string }[];
  /** How to work what's on screen, in order, naming the parts you see ("the caption", "the records below it"). 2–5 steps. */
  steps: readonly string[];
};

export type AnyPack = MissionPack<string, any, string, string>;
export type Rules<R extends string = string, K extends string = string> = Partial<Record<K, R>>;

export type DayStep<I> = {
  customer: DayCustomer<I>;
  actions: readonly { item: I; route: string; text: string; correct: boolean }[];
  correct: boolean;
  scene: "served" | "handed-off" | "callback" | "told-not-found" | "exposed";
  staffMinutes: number;
  spendCents: number;
  stake: number;
  exposed: number;
};
export type DayResult<I = unknown> = {
  steps: readonly DayStep<I>[];
  served: number; correct: number; staffMinutes: number; spendCents: number; stake: number; exposed: number;
  goals: readonly { label: string; passed: boolean }[];
  passed: boolean;
};

export function rulesComplete(pack: AnyPack, rules: Rules | undefined): rules is Record<string, string> {
  return !!rules && pack.rules.kinds.every(({ id }) => !!rules[id] && pack.routes.some((route) => route.id === rules[id]));
}

/** The rules a careful operator would write (used by checks, never shown as an answer). */
export function soundRules(pack: AnyPack): Record<string, string> {
  return Object.fromEntries(pack.rules.kinds.map(({ id, sample }) => [id, pack.correctRoute(sample)]));
}

/** The replaced system, written as rules. */
export function replacedRules(pack: AnyPack): Record<string, string> {
  return Object.fromEntries(pack.rules.kinds.map(({ id, sample }) => [id, pack.replacedRoute(sample)]));
}

/** Saved rules: unknown kinds and routes are dropped. */
export function parsePackRules(pack: AnyPack, value: unknown): Rules {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const stored = value as Record<string, unknown>;
  const routeIds = new Set(pack.routes.map(({ id }) => id));
  return Object.fromEntries(pack.rules.kinds.flatMap(({ id }) => typeof stored[id] === "string" && routeIds.has(stored[id] as string) ? [[id, stored[id] as string]] : []));
}

/** The big day's goals, in the order runDay judges them. */
export function goalLabels(pack: AnyPack) {
  return [
    pack.day.allGoal ?? `Every ${pack.copy.person.toLowerCase()} got the right reply`,
    pack.day.stakeGoal,
    ...(pack.day.exposedGoal ? [pack.day.exposedGoal] : []),
    `Staff follow-up within ${pack.day.limits.staffMinutes} minutes`,
    ...(pack.day.spend === false ? [] : [`Spend within $${(pack.day.limits.spendCents / 100).toFixed(2)}`]),
  ];
}

/** Claude works a day on the rules: each item goes the way its kind's rule says, and a follow-up item is routed too. */
export function runDay<I>(pack: AnyPack, rules: Record<string, string>, customers: readonly DayCustomer<I>[], limits?: DayLimits): DayResult<I> {
  const steps = customers.map((customer): DayStep<I> => {
    const actions: DayStep<I>["actions"][number][] = [];
    let current: I | undefined = customer.item;
    let staff = 0;
    let spend = pack.day.personCents;
    let stake = 0;
    let exposed = 0;
    let last = "";
    for (let tries = 0; current !== undefined && tries < 4; tries += 1) {
      const route = rules[pack.rules.kindOf(current)];
      const result = pack.consequence(current, route) as Outcome<I>;
      actions.push({ item: current, route, text: result.text, correct: result.correct });
      staff += result.minutes + (pack.day.routeMinutes[route] ?? 0);
      spend += (pack.day.routeCents[route] ?? 0) + (result.cents ?? 0);
      stake += Number(!!result.stake);
      exposed += Number(!!result.exposed);
      last = route;
      current = result.correct ? result.follow : undefined;
    }
    const correct = actions.every((action) => action.correct);
    const scene = correct ? (pack.day.handoffRoutes.includes(last) ? "handed-off" : "served")
      : stake ? "told-not-found" : exposed ? "exposed" : "callback";
    return { customer, actions, correct, scene, staffMinutes: staff, spendCents: spend, stake, exposed };
  });
  const sum = (pick: (step: DayStep<I>) => number) => steps.reduce((total, step) => total + pick(step), 0);
  const result = {
    steps, served: steps.length, correct: steps.filter(({ correct }) => correct).length,
    staffMinutes: sum((step) => step.staffMinutes), spendCents: sum((step) => step.spendCents),
    stake: sum((step) => step.stake), exposed: sum((step) => step.exposed),
  };
  const labels = goalLabels(pack);
  // Judged in goalLabels' order, so each check takes the label at its own place.
  const checks = limits ? [
    result.correct === result.served,
    result.stake === 0,
    ...(pack.day.exposedGoal ? [result.exposed === 0] : []),
    result.staffMinutes <= limits.staffMinutes,
    ...(pack.day.spend === false ? [] : [result.spendCents <= limits.spendCents]),
  ] : [];
  const goals = checks.map((passed, at) => ({ label: labels[at], passed }));
  return { ...result, goals, passed: goals.length > 0 && goals.every(({ passed }) => passed) };
}

/** Helper for packs: a deterministic counter for ids, reset per generated day. */
export function idMaker(prefix: string, start = 0) {
  let serial = start;
  return () => `${prefix}${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;
}
