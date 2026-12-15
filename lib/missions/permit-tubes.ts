// The Old Courthouse's pneumatic tubes. Claude asks for lookups (tool calls, each tagged with its tool_use_id) and the
// counter's code sends each down a brass tube to the address, eligibility or fee office; capsules come back in any order,
// some empty (no answer in 30 s), some with a "no". By hand you work what reaches the counter: check the rack the old
// counter filled in landing order and send the set up to Claude the way it needs it, decide whether send_acknowledgment
// may run, choose where a picked-up file's history comes from, and decide who picks an application's lookups. For permit
// day you set the counter's standing procedure (which slot a capsule goes in, what gets a red tab, when the set goes up,
// when the acknowledgment may go out, where a picked-up file's history comes from, who decides the lookups), and that
// procedure amounts to the pack's per-kind rules. Judgements come from the permit-intake pack.
// Pure logic; scripts/check-tubes.cjs runs it. The room (lib/scene/tubes-room.ts) reads a TubesScene built here.
import { arranged } from "./arrange";
import { permitIntake } from "./packs/permit-intake";
import type { Concept, Moment, Office, Route, Status } from "./packs/permit-intake";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";

const pack = permitIntake as unknown as AnyPack;

// ---- Stage 2: the tube plan --------------------------------------------------------------------------------------------

export type Plan = {
  join: "tag" | "arrival" | null;
  errors: "failed" | "any-no" | "none" | null;
  timing: "all" | "each" | null;
  gate: "both" | "all-three" | "first" | "claude" | null;
  resume: "id" | "recent" | "log" | null;
  steps: "fit" | "claude" | "code" | null;
};
export type SettingId = keyof Plan;

// Option ids are kept from the first tube plan, so saved plans still load ("log" now means matching by name, still a
// wrong plan; "steps" is new, so a plan saved before it asks for that one page).
export const settings: readonly { id: SettingId; label: string; options: readonly { id: string; label: string; detail: string }[] }[] = [
  { id: "join", label: "Which slot each capsule goes in", options: [
    { id: "tag", label: "By the tag", detail: "each answer goes under the call it answers" },
    { id: "arrival", label: "In the order they land", detail: "the first capsule back fills the first slot" },
  ] },
  { id: "errors", label: "What goes up with a red tab", options: [
    { id: "failed", label: "Only a call that didn't run", detail: "a timeout or an outage" },
    { id: "any-no", label: "Anything that isn't a pass", detail: "a timeout, and a “not eligible” too" },
    { id: "none", label: "Nothing", detail: "every capsule goes up just as it came back" },
  ] },
  { id: "timing", label: "When the set goes up", options: [
    { id: "all", label: "When all are back", detail: "a timeout counts as back at 30 s" },
    { id: "each", label: "As each capsule lands", detail: "Claude hears about each lookup the moment it's back" },
  ] },
  { id: "gate", label: "When the acknowledgment may go out", options: [
    { id: "both", label: "Once address and eligibility pass", detail: "until then it says why not" },
    { id: "all-three", label: "Once all three lookups pass", detail: "it waits for the fee too" },
    { id: "first", label: "As soon as any result is back", detail: "applicants hear back fastest" },
    { id: "claude", label: "Whenever Claude calls it", detail: "its prompt says wait for both" },
  ] },
  { id: "resume", label: "Where a picked-up file's history comes from", options: [
    { id: "id", label: "By file number", detail: "the ID saved on the file's record" },
    { id: "recent", label: "The console's last open conversation", detail: "whatever the shared console had up" },
    { id: "log", label: "By the applicant's name", detail: "the newest file under that name" },
  ] },
  { id: "steps", label: "Who decides an application's lookups", options: [
    { id: "fit", label: "Whichever fits the application", detail: "code for a path listed ahead, Claude for one that isn't" },
    { id: "claude", label: "Always Claude", detail: "it adapts to any application, renewals included" },
    { id: "code", label: "Always our code", detail: "one audited path for every application" },
  ] },
];

export const emptyPlan = (): Plan => ({ join: null, errors: null, timing: null, gate: null, resume: null, steps: null });
/** The procedure a careful counter runs (used by the checks; never shown as an answer). */
export const soundPlan: Plan = { join: "tag", errors: "failed", timing: "all", gate: "both", resume: "id", steps: "fit" };
/** The old counter: racked in landing order with failures sent plain, acknowledged on the first result, reopened the last
 *  conversation, and let Claude pick every application's lookups. */
export const oldPlan: Plan = { join: "arrival", errors: "none", timing: "all", gate: "first", resume: "recent", steps: "claude" };
export const planComplete = (plan: Plan | null): plan is { [K in SettingId]: NonNullable<Plan[K]> } =>
  !!plan && settings.every(({ id }) => plan[id] !== null);

const has = (moment: Moment, status: Status) => moment.back.some((capsule) => capsule.status === status);
const passed = (moment: Moment, office: Office) => moment.back.some((capsule) => capsule.office === office && capsule.status === "ok");

/** What the procedure does with one moment at the counter. */
export function routeFromPlan(moment: Moment, plan: Plan): Route {
  if (moment.steps) return moment.steps.open ? (plan.steps === "code" ? "hold" : "release") : (plan.steps === "claude" ? "release" : "hold");
  if (moment.kind === "resume") return plan.resume === "id" ? "file" : "arrival";
  if (moment.kind.startsWith("ack-")) {
    switch (plan.gate) {
      case "both": return passed(moment, "address") && passed(moment, "eligibility") ? "release" : "hold";
      case "all-three": return passed(moment, "address") && passed(moment, "eligibility") && passed(moment, "fee") ? "release" : "hold";
      case "first": return "release";
      // The mission's model of a prompt line: Claude waits on a plain "no", but a check that never answered slips by.
      default: return has(moment, "no") ? "hold" : "release";
    }
  }
  if (plan.timing === "each") return "release";
  if (moment.out.length) return "hold";
  if (plan.join === "arrival") return "arrival";
  if (plan.errors === "none") return has(moment, "empty") ? "plain" : "pair";
  if (plan.errors === "any-no") return has(moment, "no") ? "flag-no" : "pair";
  return "pair";
}

/** The per-kind rules a plan amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(plan: Plan): Record<string, string> {
  return Object.fromEntries(permitIntake.rules.kinds.map(({ id, sample }) => [id, routeFromPlan(sample, plan)]));
}
export function playPlan(plan: Plan, customers: readonly DayCustomer<Moment>[], limits?: { staffMinutes: number; spendCents: number }): DayResult<Moment> {
  return runDay(pack, kindRules(plan), customers, limits) as DayResult<Moment>;
}

/** The part of the procedure behind a step that went wrong (its last wrong move decides), in the learner's words. */
export function settingAtFault(step: DayStep<Moment>, plan?: Plan): { setting: SettingId; because: string } {
  const action = step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!;
  const moment = action.item as Moment;
  const route = action.route as Route;
  if (moment.steps) return { setting: "steps", because: moment.steps.open ? "a closure's lookups were fixed in code, so properties went unchecked" : "Claude picked a renewal's lookups, an extra request for steps that never change" };
  if (moment.kind === "resume") return { setting: "resume", because: plan?.resume === "log" ? "the newest file under that name was loaded" : "the console's last conversation was loaded" };
  if (moment.kind.startsWith("ack-")) return { setting: "gate", because: route === "release" ? "the acknowledgment went out before both checks had passed" : "the acknowledgment waited for the fee" };
  if (route === "arrival") return { setting: "join", because: "racked in landing order, so an answer reached the wrong call" };
  if (route === "plain") return { setting: "errors", because: "an empty capsule went up with no red tab" };
  if (route === "flag-no") return { setting: "errors", because: "a “not eligible” went up marked failed, so Claude asked again" };
  return { setting: "timing", because: "results went up before every call had one (a 400)" };
}

/** A step's moves in plain words, for the day's run line ("answers up by tag → letter held"). */
export function runWords(step: DayStep<Moment>, plan?: Plan): string {
  return step.actions.map(({ item, route }) => {
    const moment = item as Moment;
    if (moment.steps) return route === "hold" ? "lookups run by our code" : route === "release" ? "Claude picked the lookups" : "nothing started";
    if (moment.kind === "resume") return route === "file" ? "history from its own record" : plan?.resume === "log" ? "the newest file by that name" : "the console's last conversation";
    if (moment.kind.startsWith("ack-")) return route === "release" ? "letter sent" : route === "hold" ? "letter held" : "no decision";
    const words: Partial<Record<Route, string>> = { pair: "answers up by tag", arrival: "slots crossed", plain: "empty capsule, no red tab", "flag-no": "a no marked failed", hold: "held", release: "sent early" };
    return words[route as Route] ?? "nothing sent";
  }).join(" → ");
}

/** The plan as saved (lib/missions/kit useMissionData's setup): JSON of each setting. */
export const planToRaw = (plan: Plan) => JSON.stringify(plan);
export function rawToPlan(raw: string | null | undefined): Plan | null {
  if (!raw) return null;
  try {
    const stored = JSON.parse(raw) as Record<string, unknown>;
    const plan = emptyPlan();
    for (const { id, options } of settings) {
      const value = stored?.[id];
      if (typeof value === "string" && options.some((option) => option.id === value)) (plan as Record<SettingId, string | null>)[id] = value;
    }
    return plan;
  } catch {
    return null;
  }
}

// ---- Stage 1: by hand -------------------------------------------------------------------------------------------------

/** What the counter did with the capsules: which capsule sits in each call's slot, which went up marked failed, and
 *  whether the set went up or was held. */
export type Assembly = { slots: Readonly<Record<string, string | null>>; flagged: readonly string[]; action: "send" | "hold" };

export const isCapsules = (moment: Moment) => moment.kind === "timeout" || moment.kind === "split" || moment.kind === "early";

/** The routes a moment offers by hand (the capsule moments reach theirs through the rack). */
export function movesFor(moment: Moment): readonly Route[] {
  if (moment.steps) return ["hold", "release"];
  if (moment.kind === "resume") return ["file", "arrival", "plain"];
  if (moment.kind.startsWith("ack-")) return ["release", "hold"];
  // A set whose slow office is far behind: sending all three now, the slow one marked failed, is the right ("hold") move;
  // keeping them at the counter ("plain") is the wrong one.
  if (moment.slow) return ["release", "hold", "plain"];
  if (moment.out.length) return ["release", "hold"];
  return ["pair", "arrival", "plain", "flag-no", "release"];
}

/** A rack the learner filled, as the route it amounts to. */
export function routeFromAssembly(moment: Moment, assembly: Assembly): Route {
  if (assembly.action === "hold") return moment.slow ? "plain" : "hold";
  if (moment.slow && moment.out.every((id) => assembly.flagged.includes(id) && moment.calls.some(({ id: call }) => assembly.slots[call] === id))) {
    return crossedRack(moment, assembly.slots) ? "arrival" : "hold";
  }
  if (moment.out.length) return "release";
  if (moment.calls.some(({ id }) => assembly.slots[id] && assembly.slots[id] !== id)) return "arrival";
  if (moment.calls.some(({ id }) => !assembly.slots[id])) return "release";
  const failed = moment.back.filter(({ status }) => status === "empty").map(({ id }) => id);
  if (failed.some((id) => !assembly.flagged.includes(id))) return "plain";
  if (assembly.flagged.some((id) => !failed.includes(id))) return "flag-no";
  return "pair";
}

/** Whether any slot of a rack holds another call's capsule. */
export const crossedRack = (moment: Moment, slots: Readonly<Record<string, string | null>>) =>
  moment.calls.some(({ id }) => !!slots[id] && slots[id] !== id);

/** The rack a route stands for (by tag, or in landing order), for the checks and the day's playback. `arrival` is also how
 *  the old counter racks a turn before anyone checks it. */
export function assemblyFor(moment: Moment, route: Route): Assembly {
  const byTag = Object.fromEntries(moment.calls.map(({ id }) => [id, moment.back.some((capsule) => capsule.id === id) ? id : null]));
  const failed = moment.back.filter(({ status }) => status === "empty").map(({ id }) => id);
  switch (route) {
    case "arrival": return { slots: Object.fromEntries(moment.calls.map(({ id }, index) => [id, moment.back[index]?.id ?? null])), flagged: [], action: "send" };
    case "plain": return { slots: byTag, flagged: [], action: moment.slow ? "hold" : "send" };
    case "flag-no": {
      const answered = moment.back.find(({ status }) => status === "no") ?? moment.back.find(({ status }) => status === "ok");
      return { slots: byTag, flagged: [...failed, ...(answered ? [answered.id] : [])], action: "send" };
    }
    // A slow office's set goes up whole, the slow call marked failed; waiting for it is "plain".
    case "hold": return moment.slow ? { slots: Object.fromEntries(moment.calls.map(({ id }) => [id, id])), flagged: [...moment.out], action: "send" } : { slots: byTag, flagged: [], action: "hold" };
    // Only the two that answered: the empty capsule's slot stays bare (with one still out, everything that landed goes).
    case "release": return moment.out.length ? { slots: byTag, flagged: [], action: "send" }
      : { slots: Object.fromEntries(Object.entries(byTag).map(([call, sits]) => [call, sits && failed.includes(sits) ? null : sits])), flagged: [], action: "send" };
    default: return { slots: byTag, flagged: failed, action: "send" };
  }
}

/** The two drawers' places in the FILES cabinet for a file (top first): they swap from file to file, so an answer is never
 *  a remembered position. */
export type DrawerOrder = readonly ["id" | "recent", "id" | "recent"];
export const drawerOrder = (moment: Moment): DrawerOrder => arranged(moment.id, ["id", "recent"] as const, (which) => which) as unknown as DrawerOrder;

// ---- The room ---------------------------------------------------------------------------------------------------------

export type TubeShot = {
  /** Changes with every exchange, so the room replays it. */
  id: number;
  file: string;
  /** The rack's slots: one per call, in Claude's order, with the short tag printed on it. */
  calls: readonly { tag: string; office: Office }[];
  /** Capsules back, in landing order: the call each answers and what it holds. */
  back: readonly { call: number; status: Status }[];
  /** Calls whose capsules are still in the tube. */
  out: readonly number[];
  /** What sits in each call's slot (a call index), and whether it went up marked failed. */
  slots: readonly ({ call: number; flagged: boolean } | null)[];
  /** Capsules fly out to the offices and back for this exchange. */
  fly: boolean;
  /** What happened up at Claude: read every answer right, read one crossed, read a timeout as an answer, called a tool
   *  again, bounced the set with a 400, or nothing went up. */
  claude: "read" | "crossed" | "misread" | "again" | "bounced" | "idle";
  /** The office Claude called again, when it did. */
  again?: Office;
  /** A held set's last capsule landing after the rest: into the open slot, with an answer (8 s) or empty (30 s). When
   *  `claude` isn't idle, the set climbs to Claude once it has docked. */
  late?: { call: number; slot: number; status: Status; after: number };
  /** Who ran an application's lookups: the counter's code, all at once, or Claude, one at a time, choosing each from the
   *  last (`flights` in order). */
  steps?: { by: "code" | "claude"; flights: readonly Office[]; right: boolean };
  /** The acknowledgment: posted to the outbox as it should be, leaked there when it shouldn't, held on the spike, or
   *  stuck on the spike when it should have gone. */
  ack: "posted" | "leaked" | "held" | "stuck" | null;
  /** The FILES drawer: which drawer opened, the folder's label, whether it's someone else's, and the drawers' places. */
  drawer: { which: "id" | "recent"; label: string; wrong: boolean; order: DrawerOrder } | null;
  /** The rack as it stands before the move (the capsules in their slots, no marks and no lit cradles: nothing is judged yet). */
  preview?: boolean;
};
/** What stage 2's open page is about, so the room turns to it. */
export type TubesView = "rack" | "tab" | "claude" | "spike" | "drawers" | "steps";
export type TubesScene = {
  shot: TubeShot | null;
  /** Envelopes in the outbox on the day: acknowledgments that should have gone, and ones that leaked. */
  outbox: { posted: number; leaked: number };
  /** The kind of thing at the counter right now (stage 1, before and after the move), for the camera and the people. */
  at?: "capsules" | "ack" | "resume" | "steps" | null;
  /** The drawers' places while a file is being picked up (the room labels them before the move). */
  drawers?: DrawerOrder;
  /** Stage 2's open page. */
  view?: TubesView | null;
  /** A played day moves faster than people walk: they keep to their places. */
  speed?: number;
};

const short = (id: string) => id.slice(-5);

/** What kind of thing a moment is at the counter. */
export const atOf = (moment: Moment): NonNullable<TubesScene["at"]> =>
  moment.steps ? "steps" : moment.kind === "resume" ? "resume" : moment.kind.startsWith("ack-") ? "ack" : "capsules";

/** One exchange at the counter as the room shows it. `assembly` is what the learner built by hand (default: the route's). */
export function shotFor(moment: Moment, route: Route, id: number, assembly?: Assembly): TubeShot {
  const right = permitIntake.correctRoute(moment) === route;
  const calls = moment.calls.map(({ id: tag, office }) => ({ tag: short(tag), office }));
  const callIndex = (tag: string) => moment.calls.findIndex(({ id: call }) => call === tag);
  const back = moment.back.map(({ id: tag, status }) => ({ call: callIndex(tag), status }));
  const out = moment.out.map(callIndex);
  const base = { id, file: moment.file, calls, back, out, again: undefined, ack: null, drawer: null } as const;
  if (moment.kind === "resume") {
    const recent = route === "arrival";
    return { ...base, calls: [], back: [], out: [], slots: [], fly: false, claude: "idle",
      drawer: route === "file" || recent ? { which: recent ? "recent" : "id", wrong: recent, order: drawerOrder(moment),
        label: recent ? `${moment.console.session} · ${moment.console.place}` : `${moment.file} · ${moment.place}` } : null };
  }
  const paired = moment.calls.map((_, index) => ({ call: index, flagged: false }));
  if (moment.steps) {
    if (route === "hold") return { ...base, slots: paired, fly: true, claude: right ? "read" : "misread",
      steps: { by: "code", flights: moment.calls.map(({ office }) => office), right } };
    // Claude picking (and, on "flag-no", sending the letter itself): one capsule at a time from the CLAUDE box. Our code
    // running every lookup ("plain"): all at once from the counter, the wrong way.
    if (route === "release" || route === "flag-no") return { ...base, slots: [], fly: false, claude: "idle",
      steps: { by: "claude", flights: moment.steps.open ? ["address", ...Array.from({ length: moment.steps.parcels }, () => "eligibility" as const)] : moment.calls.map(({ office }) => office), right } };
    if (route === "plain") return { ...base, slots: paired, fly: true, claude: "misread", steps: { by: "code", flights: moment.calls.map(({ office }) => office), right: false } };
    return { ...base, slots: [], fly: false, claude: "idle" };
  }
  const settled = moment.calls.map((_, index) => ({ call: index, flagged: moment.back.some(({ id: tag, status }) => callIndex(tag) === index && status === "empty") }));
  if (moment.kind.startsWith("ack-")) {
    // "plain" on an acknowledgment is one caught by hand: it waits on the spike, though the answer was wrong.
    const ack = route === "release" ? (right ? "posted" : "leaked") : route === "hold" ? (right ? "held" : "stuck") : route === "plain" ? "held" : null;
    return { ...base, slots: settled, fly: false, claude: "idle", ack };
  }
  const rack = assembly ?? assemblyFor(moment, route);
  const slots = moment.calls.map(({ id: tag }) => {
    const sits = rack.slots[tag];
    return sits ? { call: callIndex(sits), flagged: rack.flagged.includes(sits) } : null;
  });
  // A held set: the last capsule lands in the open slot. With an answer, the whole set then goes up.
  if (moment.kind === "early" && !moment.slow && (route === "hold" || (route === "arrival" && moment.lands))) {
    const open = Math.max(0, slots.findIndex((slot) => !slot));
    const late = { call: out[0] ?? 0, slot: open, status: (moment.lands ? "ok" : "empty") as Status, after: moment.lands?.after ?? 30 };
    return { ...base, slots, fly: true, late, claude: moment.lands ? (route === "hold" ? "read" : "crossed") : "idle" };
  }
  // A set sent up whole with its slow call marked failed is read; one marked failed too soon sends Claude back to ask again;
  // one kept waiting for a slow office goes nowhere.
  const early = moment.kind === "early";
  const claude: TubeShot["claude"] = early && moment.slow && route === "hold" ? "read" : early && route === "pair" ? "again" : early && route === "plain" ? "idle"
    : route === "hold" ? "idle" : route === "release" ? "bounced" : route === "arrival" ? (moment.out.length ? "bounced" : "crossed")
    : route === "plain" ? "misread" : route === "flag-no" ? "again" : route === "pair" ? "read" : "idle";
  const again = early && route === "pair" ? moment.calls.find(({ id: tag }) => moment.out.includes(tag))?.office : route === "flag-no" ? moment.back.find((capsule) => rack.flagged.includes(capsule.id) && capsule.status !== "empty")?.office : undefined;
  return { ...base, slots, fly: true, claude, again };
}

/** The rack before the move, as the learner sees it in the box: the capsules in the slots they sit in, nothing judged. */
export function previewShot(moment: Moment, slots: Readonly<Record<string, string | null>>, id: number, flagged: string[] = []): TubeShot {
  return { ...shotFor(moment, "hold", id, { slots, flagged, action: "hold" }), fly: false, claude: "idle", late: undefined, preview: true };
}

/** A day step as the room shows it: the wrong exchange if there was one, else the last. */
export function shotForStep(step: DayStep<Moment>, id: number): TubeShot {
  const action = step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!;
  return shotFor(action.item as Moment, action.route as Route, id);
}

/** Envelopes in the outbox after these moves (a played day's steps, or stage 1's moves). */
export function outboxOf(moves: readonly { item: unknown; route: string; correct: boolean }[]): TubesScene["outbox"] {
  let posted = 0, leaked = 0;
  for (const { item, route, correct } of moves) {
    if (route !== "release" || !(item as Moment).kind.startsWith("ack-")) continue;
    if (correct) posted += 1; else leaked += 1;
  }
  return { posted, leaked };
}
/** The moves of a played day's steps, flattened. */
export const movesOfSteps = (steps: readonly DayStep<Moment>[]) => steps.flatMap(({ actions }) => actions);

/** Which kinds a step's application passed through, in order (for the day's list). */
export const kindsOf = (step: DayStep<Moment>): Concept[] => step.actions.map(({ item }) => (item as Moment).kind);

export const normalMorning = () => permitIntake.day.normal();
export const permitDay = () => permitIntake.day.big();

export type { Concept, Moment, Office, Route, Status };
