// A generic daily "shift": a short, deterministic day of tickets built from a content pack's concepts.
// Concepts unlock over the first days, missed concepts come back first the next day, and everything else returns on a
// Leitner schedule. One counted shift per calendar day; practice runs never change the schedule.

export type ConceptNote = { title: string; note: string; examTerm: string; objective: string };

export type ProofQuestion<C extends string = string> = {
  id: string;
  /** A concept from the pack, or a general item that fits any day (for example "contract"). */
  concept: C | (string & {});
  objective: string;
  prompt: string;
  /** Every option carries its own rationale: all of them are shown once the answer is checked. */
  options: readonly (readonly [key: string, text: string, rationale: string])[];
  /**
   * The right option's key, or for a multi-response item ("Choose two.") every right key. Write the prompt without the
   * "Choose two." line: the question shows it from `select`. Multi-response items score all-or-nothing.
   */
  correct: string | readonly string[];
  /** How many responses to select (multi-response items only; defaults to `correct.length`). */
  select?: number;
  explanation: string;
};

/** The right keys of a proof item, always as a list (one key for a single-answer item). */
export function proofKeys(question: Pick<ProofQuestion, "correct">): readonly string[] {
  return typeof question.correct === "string" ? [question.correct] : question.correct;
}

/** Whether the item asks for several responses (checkboxes, "Choose two."). */
export function isMultiResponse(question: Pick<ProofQuestion, "correct">) {
  return typeof question.correct !== "string";
}

/** How many responses the item asks for: 1 for a single-answer item. */
export function proofSelect(question: Pick<ProofQuestion, "correct" | "select">) {
  return typeof question.correct === "string" ? 1 : question.select ?? question.correct.length;
}

const numberWords = ["zero", "one", "two", "three", "four", "five", "six"];
/** The line a multi-response item shows under its stem ("Choose two."), or null for a single-answer item. */
export function chooseLine(question: Pick<ProofQuestion, "correct" | "select">) {
  if (!isMultiResponse(question)) return null;
  const count = proofSelect(question);
  return `Choose ${numberWords[count] ?? count}.`;
}

/** Right only when the picks are exactly the right keys (all-or-nothing, order ignored, the same rule as the scored checks). */
export function proofRight(question: Pick<ProofQuestion, "correct" | "select">, picks: string | readonly string[] | null) {
  const chosen = picks === null ? [] : typeof picks === "string" ? [picks] : picks;
  const keys = proofKeys(question);
  return chosen.length === proofSelect(question) && new Set(chosen).size === chosen.length && chosen.length === keys.length &&
    keys.every((key) => chosen.includes(key));
}

/** The picks after clicking `key`: a single-answer item swaps its pick, a multi-response item ticks or unticks it. */
export function togglePick(question: Pick<ProofQuestion, "correct">, picks: readonly string[], key: string): string[] {
  if (!isMultiResponse(question)) return [key];
  return picks.includes(key) ? picks.filter((pick) => pick !== key) : [...picks, key];
}

/** Whether the picks are ready to check: exactly as many as the item asks for. */
export function proofReady(question: Pick<ProofQuestion, "correct" | "select">, picks: readonly string[]) {
  return picks.length === proofSelect(question);
}

export type ShiftTicket<C extends string, I> = {
  id: string;
  concept: C;
  returning: boolean;
  customer: string;
  line: string;
  /** "pair": several items, each matched to the request it answers instead of routed. */
  kind: "single" | "pair";
  items: readonly I[];
};

export type ShiftPlan<C extends string, I> = { number: number; tickets: readonly ShiftTicket<C, I>[]; introduces: readonly C[] };

export type ConceptPick<C extends string> = { concept: C; returning: boolean };

/** Everything the engine needs from a building's content. */
export type ShiftContent<C extends string, I> = {
  /** Concepts in their "day one" teaching order. */
  concepts: readonly C[];
  /** Which concepts each of the first days adds. */
  unlockOrder: readonly (readonly C[])[];
  /** A concept every shift includes once, so there is always one easy win. */
  easy: C;
  /** Tickets in shift `number`. */
  size: (number: number) => number;
  /** How many tickets of one concept a shift may hold (default 2). */
  maxPerShift?: Partial<Record<C, number>>;
  conceptNotes: Record<C, ConceptNote>;
  proofQuestions: readonly ProofQuestion<C>[];
  /** How many exam-style questions close a day (default 2). */
  proofPerDay?: number;
  /** Turns the ordered picks into tickets (people, items). Must only use `random` for variation. */
  tickets: (picks: readonly ConceptPick<C>[], number: number, random: () => number) => ShiftTicket<C, I>[];
};

/** One routed item. `cost` is the follow-up minutes it created; `counts` are pack-specific tallies (e.g. falseNotFound). */
export type Decision = {
  ticketId: string; correct: boolean; cost: number; counts?: Readonly<Record<string, number>>;
  /** What the system the learner replaced would have done with the same item, on the same scale (for city impact). */
  baseline?: { cost: number; counts?: Readonly<Record<string, number>> };
};

export type ConceptRecord = { box: number; lastShift: number; seen: number; correct: number };
export type ShiftRecord<C extends string = string> = {
  /** Unique per record so saves from two devices merge: the date for a counted shift, a practice-… id otherwise. */
  id: string;
  number: number;
  date: string;
  practice?: boolean;
  served: number;
  correct: number;
  callbackMinutes: number;
  counts?: Record<string, number>;
  /** The same tickets as the replaced system would have handled them: its minutes and counts. Absent on older saves. */
  baseline?: { minutes: number; counts: Record<string, number> };
  missed: C[];
  /** On a practice record, the concepts with at least one move made (a practice day leaves the concepts untouched, so this
   *  is how a kind answered right on one still counts as met). Absent on counted records and older saves. */
  played?: C[];
  proof: Record<string, boolean>;
};
export type ShiftState<C extends string = string> = { version: 1; shifts: ShiftRecord<C>[]; concepts: Partial<Record<C, ConceptRecord>> };

export function emptyShiftState<C extends string = string>(): ShiftState<C> {
  return { version: 1, shifts: [], concepts: {} };
}

const reviewGap = [0, 1, 2, 4];

export function unlockedConcepts<C extends string>(content: { unlockOrder: readonly (readonly C[])[] }, shift: number): C[] {
  return content.unlockOrder.slice(0, Math.max(1, Math.min(shift, content.unlockOrder.length))).flat();
}

export function dueConcepts<C extends string>(state: ShiftState<C>, shift: number): C[] {
  return (Object.entries(state.concepts) as [C, ConceptRecord][])
    .filter(([, record]) => shift - record.lastShift >= reviewGap[Math.min(record.box, reviewGap.length - 1)])
    .sort((left, right) => left[1].box - right[1].box || left[1].lastShift - right[1].lastShift)
    .map(([concept]) => concept);
}

export function planShift<C extends string, I>(content: ShiftContent<C, I>, state: ShiftState<C>, number: number, seed = number): ShiftPlan<C, I> {
  const random = rng(seed * 7919 + 17);
  const unlocked = unlockedConcepts(content, number);
  const introduces = (content.unlockOrder[number - 1] ?? []).filter((concept) => !state.concepts[concept]);
  const missedLast = new Set(completedShifts(state).at(-1)?.missed ?? []);
  const due = dueConcepts(state, number).filter((concept) => unlocked.includes(concept));
  const size = content.size(number);
  const limit = (concept: C) => content.maxPerShift?.[concept] ?? 2;
  const picks: ConceptPick<C>[] = [];
  for (const concept of [...missedLast]) if (picks.length < 2 && unlocked.includes(concept)) picks.push({ concept, returning: true });
  for (const concept of introduces) if (!picks.some((pick) => pick.concept === concept)) picks.push({ concept, returning: false });
  for (const concept of due) if (picks.length < size - 1 && !picks.some((pick) => pick.concept === concept)) picks.push({ concept, returning: false });
  // Always one easy win, then fill with a varied mix.
  if (!picks.some(({ concept }) => concept === content.easy)) picks.push({ concept: content.easy, returning: false });
  while (picks.length < size) {
    const options = unlocked.filter((concept) => picks.filter((pick) => pick.concept === concept).length < limit(concept));
    if (!options.length) break;
    picks.push({ concept: options[Math.floor(random() * options.length)], returning: false });
  }
  // Day one opens gently in teaching order; later days are mixed, with returning tickets first.
  const rank = (concept: C) => content.concepts.indexOf(concept);
  const ordered = number === 1
    ? [...picks].sort((a, b) => rank(a.concept) - rank(b.concept))
    : shuffle(picks, random).sort((a, b) => Number(b.returning) - Number(a.returning));
  return { number, tickets: content.tickets(ordered.slice(0, size), number, random), introduces };
}

// ---- Outcome --------------------------------------------------------------------------------

export function recordShift<C extends string, I>(state: ShiftState<C>, plan: ShiftPlan<C, I>, decisions: readonly Decision[],
  proof: Record<string, boolean>, date: string, practice = false, id?: string): ShiftState<C> {
  const byTicket = new Map<string, Decision[]>();
  for (const decision of decisions) byTicket.set(decision.ticketId, [...(byTicket.get(decision.ticketId) ?? []), decision]);
  const results = plan.tickets.map((ticket) => {
    const made = byTicket.get(ticket.id) ?? [];
    return { ticket, correct: made.length > 0 && made.every(({ correct }) => correct) };
  });
  const counts: Record<string, number> = {};
  for (const decision of decisions) for (const [key, value] of Object.entries(decision.counts ?? {})) counts[key] = (counts[key] ?? 0) + value;
  // The replaced system's result is recorded only when every ticket carries one, so a comparison is never partial.
  const compared = plan.tickets.length > 0 && plan.tickets.every((ticket) => decisions.some((decision) => decision.ticketId === ticket.id && decision.baseline));
  const baselineCounts: Record<string, number> = {};
  for (const { baseline } of decisions) for (const [key, value] of Object.entries(baseline?.counts ?? {})) baselineCounts[key] = (baselineCounts[key] ?? 0) + value;
  const record: ShiftRecord<C> = {
    id: id ?? (practice ? `practice-${date}-${Math.random().toString(36).slice(2, 8)}` : date),
    number: plan.number, date, practice: practice || undefined, served: results.length,
    correct: results.filter(({ correct }) => correct).length,
    callbackMinutes: decisions.reduce((sum, { cost }) => sum + cost, 0),
    counts,
    ...(compared && { baseline: { minutes: decisions.reduce((sum, { baseline }) => sum + (baseline?.cost ?? 0), 0), counts: baselineCounts } }),
    missed: [...new Set(results.filter(({ correct }) => !correct).map(({ ticket }) => ticket.concept))], proof,
  };
  if (practice) {
    const played = [...new Set(plan.tickets.filter((ticket) => byTicket.has(ticket.id)).map(({ concept }) => concept))];
    return { ...state, shifts: [...state.shifts, { ...record, played }] };
  }
  // One step on the review schedule per concept per shift: up a box only if every ticket of it went right.
  const concepts = { ...state.concepts };
  const today = new Map<C, { seen: number; correct: number }>();
  for (const { ticket, correct } of results) {
    const entry = today.get(ticket.concept) ?? { seen: 0, correct: 0 };
    today.set(ticket.concept, { seen: entry.seen + 1, correct: entry.correct + Number(correct) });
  }
  for (const [concept, { seen, correct }] of today) {
    const previous = concepts[concept] ?? { box: 0, lastShift: 0, seen: 0, correct: 0 };
    concepts[concept] = {
      box: correct === seen ? Math.min(previous.box + 1, 3) : 0,
      lastShift: plan.number, seen: previous.seen + seen, correct: previous.correct + correct,
    };
  }
  return { ...state, shifts: [...state.shifts, record], concepts };
}

/**
 * The day's exam-style questions (`proofPerDay`, default 2; every mission pack sets 3): on today's work, first on what
 * went wrong today, then on what is newest. Concepts rank missed today > new today (and dealt today) > today's other
 * skills > general items (a concept outside the pack) > the pack's skills met on an earlier day but not dealt today >
 * skills never met. A general item counts as today's work only when its objective is one a concept dealt today trains
 * (left out, a general item on another objective waits with the skills not dealt today). The day's questions come from
 * what was played that day: an item already answered on one of today's
 * skills is asked again before any skill off today's desk (a question on a skill not played today would be a preview, not
 * a check). In order:
 *   1. unanswered items on today's skills and general items, plus any item on a skill missed today (the learner needs it
 *      now, answered on an earlier day or not; within it an unanswered item comes first);
 *   2. answered items on today's other skills;
 *   3. unanswered items on skills not dealt today (met before first);
 *   4. everything else (answered general items, answered items off today's desk).
 * Within each step a concept gets at most one question until every concept in the step has one. Ties break by id, so
 * the pick is deterministic.
 */
export function proofFor<C extends string, I>(content: ShiftContent<C, I>, state: ShiftState<C>, plan: ShiftPlan<C, I>, missed: readonly C[]): ProofQuestion<C>[] {
  const answered = new Set(state.shifts.flatMap(({ proof }) => Object.keys(proof)));
  const missedToday = new Set<string>(missed);
  const today = new Set<string>(plan.tickets.map(({ concept }) => concept));
  // A concept the day introduces counts as new only if a ticket of it was dealt (a full day can drop one).
  const introduced = new Set<string>(plan.introduces.filter((concept) => today.has(concept)));
  const known = new Set<string>(content.concepts);
  // Met before today: a counted record, or played (or missed) on a practice day.
  const met = new Set<string>(Object.keys(state.concepts).filter((concept) => state.concepts[concept as C]));
  for (const { practice, missed: was, played } of state.shifts) if (practice) for (const concept of [...was, ...played ?? []]) met.add(concept);
  // The objectives today's dealt concepts train: a general item on one of them is today's work, one on another isn't.
  const notes = content.conceptNotes as Partial<Record<string, ConceptNote>> | undefined;
  const dayObjectives = new Set(plan.tickets.map(({ concept }) => notes?.[concept]?.objective).filter((code): code is string => !!code));
  const generalToday = (question: ProofQuestion<C>) => !question.objective || !dayObjectives.size || dayObjectives.has(question.objective);
  const tier = (question: ProofQuestion<C>) => {
    const concept = question.concept;
    return missedToday.has(concept) ? 0 : introduced.has(concept) ? 1 : today.has(concept) ? 2
      : !known.has(concept) ? generalToday(question) ? 3 : 4 : met.has(concept) ? 4 : 5;
  };
  const rank = (question: ProofQuestion<C>) => tier(question) * 2 + (answered.has(question.id) ? 1 : 0);
  const step = (question: ProofQuestion<C>) => {
    const level = tier(question);
    const done = answered.has(question.id);
    return level === 0 || (level <= 3 && !done) ? 1 : level <= 2 ? 2 : !done ? 3 : 4;
  };
  const ordered = [...content.proofQuestions].sort((left, right) => rank(left) - rank(right) || left.id.localeCompare(right.id));
  const count = content.proofPerDay ?? 2;
  const picked: ProofQuestion<C>[] = [];
  const take = (pool: readonly ProofQuestion<C>[]) => {
    // One question per concept first, in rank order; then the rest of the pool, still in rank order.
    const used = new Set(picked.map(({ concept }) => concept as string));
    for (const question of pool) if (picked.length < count && !used.has(question.concept)) { picked.push(question); used.add(question.concept); }
    for (const question of pool) if (picked.length < count && !picked.includes(question)) picked.push(question);
  };
  for (const at of [1, 2, 3, 4]) take(ordered.filter((question) => step(question) === at));
  return picked;
}

export function completedShifts<C extends string>(state: ShiftState<C>) {
  return state.shifts.filter(({ practice }) => !practice);
}

export function nextShiftNumber(state: ShiftState) {
  return completedShifts(state).length + 1;
}

export function localDate(now = Date.now()) {
  const date = new Date(now);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** One counted shift per calendar day, FarmVille-style; practice runs are always open. */
export function shiftAvailableToday(state: ShiftState, now = Date.now()) {
  return !completedShifts(state).some(({ date }) => date === localDate(now));
}

export function streak(state: ShiftState, now = Date.now()) {
  const days = new Set(completedShifts(state).map(({ date }) => date));
  let count = 0;
  const cursor = new Date(now);
  if (!days.has(localDate(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(localDate(cursor.getTime()))) { count++; cursor.setDate(cursor.getDate() - 1); }
  return count;
}

/**
 * The concepts the next counted shift will review: yesterday's misses and anything due on the spaced schedule, or the
 * day-one set for a newcomer. Empty once today's shift is done.
 */
export function upcomingConcepts<C extends string, I>(content: ShiftContent<C, I>, state: ShiftState<C>, now = Date.now()): C[] {
  if (!shiftAvailableToday(state, now)) return [];
  const number = nextShiftNumber(state);
  const unlocked = unlockedConcepts(content, number);
  const missed = (completedShifts(state).at(-1)?.missed ?? []).filter((concept) => unlocked.includes(concept));
  const due = dueConcepts(state, number).filter((concept) => unlocked.includes(concept));
  const introduces = (content.unlockOrder[number - 1] ?? []).filter((concept) => !state.concepts[concept]);
  return [...new Set([...missed, ...due, ...introduces])];
}

// ---- Deterministic helpers ------------------------------------------------------------------

export function rng(seed: number) {
  let value = (seed * 2654435761) >>> 0 || 1;
  return () => {
    value ^= value << 13; value >>>= 0;
    value ^= value >>> 17;
    value ^= value << 5; value >>>= 0;
    return value / 4294967296;
  };
}

export function shuffle<T>(values: readonly T[], random: () => number) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const pick = Math.floor(random() * (index + 1));
    [result[index], result[pick]] = [result[pick], result[index]];
  }
  return result;
}
