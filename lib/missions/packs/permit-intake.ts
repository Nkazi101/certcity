// Old Courthouse · "Wire the permit intake agent" (CCDV-F guide v1.1: 1.1 choose an agent architecture, 1.2 build agents
// with Claude, 2.3 handle Claude API mechanics, 2.5 design a Claude application; December 7, 2026: 1.1, 1.2, 2.1 and
// 2.2, crosswalked in components/tubes-desk.tsx).
// The permit counter's pneumatic tubes. Claude asks for lookups (tool calls, each tagged with its tool_use_id) and the
// counter's code runs each one: a capsule goes down a tube to the address, eligibility or fee office and comes back in
// whatever order the offices finish, some empty (no answer in 30 s), some carrying a "no". Each moment at the counter is
// one decision: how a turn's set of results goes up to Claude (each under its own tag, a red tab only on a call that
// didn't run, all together), whether send_acknowledgment may run (address and eligibility passed), where a file picked up
// again reloads its history from, and who decides an application's lookups (fixed code for steps that never change,
// Claude for routes nobody can list ahead). Stage 2 sets the counter's standing procedure (lib/missions/permit-tubes.ts);
// the big day is permit day. research/mission-briefs/permit-intake.md is the spec and holds the fact checks.
// Replaces the permit-agent workbench; Darius, Imani, Rosa Lind, P-42's three lookups and their ids, the 30 s timeouts,
// the I-2 zoning, S-118 at 9 Elm Court, P-57 ($65, eligibility timed out) and P-61 ($120, food truck) come from it.
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "timeout" | "split" | "early" | "ack-clear" | "ack-fee-out" | "ack-refused" | "ack-unanswered" | "resume" | "steps-fixed" | "steps-open";
export type Route = "pair" | "arrival" | "plain" | "flag-no" | "hold" | "release" | "file";
export type Office = "address" | "eligibility" | "fee";
export type Status = "ok" | "no" | "empty";

/** One tool_use block in Claude's turn: a capsule sent to an office, tagged with its id. */
export type Call = { id: string; tool: string; office: Office };
/** A capsule back at the counter: which call it answers (its tag) and what it holds (empty when nothing answered). */
export type Capsule = { id: string; office: Office; status: Status; text: string };
/** An application whose lookups someone has to decide: the same three every time, or a route nobody can list ahead. */
export type StepsPlan = {
  open: boolean;
  /** What kind of application it is ("Street banner renewal", "Block-party street closure"). */
  what: string;
  /** What the permit's lookups are, as the counter's records say. */
  needs: string;
  /** Who the person at the counter says is about to decide the lookups. */
  announced: "code" | "claude";
  /** How many parcels a closure crosses (1 for a renewal). */
  parcels: number;
  /** Where `needs` comes from ("Last season's renewals", "Address lookup"): a symptom on the record, never the rule. */
  source: string;
};

/** One moment at the permit counter. */
export type Moment = {
  id: string;
  kind: Concept;
  /** The application's file number, e.g. "P-42". */
  file: string;
  applicant: string;
  place: string;
  permit: string;
  zone: string;
  /** What the applicant said at the counter. */
  line: string;
  /** Claude's words with the turn. */
  says: string;
  /** The tool_use blocks in the order Claude's turn asked for them. */
  calls: readonly Call[];
  /** Capsules back at the counter, in the order they landed. */
  back: readonly Capsule[];
  /** Tags of capsules still in the tube. */
  out: readonly string[];
  /** The shared counter console's last open conversation (another resident's: `name` is theirs, sometimes the same name
   *  as this applicant's). */
  console: { session: string; file: string; place: string; name?: string };
  /** The capsule still out, when it lands with an answer while the set waits (stage 1 only): no follow-up then. */
  lands?: { office: Office; after: number };
  /** Stage 1 only: the office still out is running far behind today (its board says so) and the applicant is at the
   *  window, so the set goes up now with the slow call marked failed, "still running". Waiting is the wrong move here. */
  slow?: { office: Office; minutes: number };
  /** Stage 1 only: the capsules happened to land in Claude's asking order, so the old counter's rack is already right. */
  inOrder?: boolean;
  /** Stage 1 only: the acknowledgment's rule shows beside the evidence (the first acknowledgment of days 1 and 2). */
  scaffold?: boolean;
  /** This moment came back after an earlier one for the same application (the last capsule landed). */
  followUp?: boolean;
  steps?: StepsPlan;
  /** What comes to the counter next for this application, once this moment is handled right. */
  next?: Moment;
};

const darius: Speaker = { name: "Darius Wells", role: "Permit clerk" };
const imani: Speaker = { name: "Imani Cole", role: "Application engineer" };

export const routes = [
  { id: "pair", label: "Up by tag, only a failed call marked", hint: "Each answer under the tool_use_id of the call it answers; is_error only on a call that didn't run" },
  { id: "arrival", label: "Racked in landing order", hint: "The first capsule back fills the first slot; a picked-up file reloads the console's last open conversation" },
  { id: "plain", label: "Sent just as it came back", hint: "The empty capsule goes up with no red tab, or a file starts over with no history" },
  { id: "flag-no", label: "A “no” marked failed", hint: "A lookup that answered (a “not eligible”, say) goes up with is_error: true" },
  { id: "hold", label: "Kept at the counter", hint: "Capsules wait in their slots, the acknowledgment stays on the hold spike, or the counter's own code runs a fixed set of lookups" },
  { id: "release", label: "Let through now", hint: "What has landed goes up, the acknowledgment goes out, or Claude picks the lookups itself" },
  { id: "file", label: "History from its own record", hint: "The file's own stored messages, by its file number" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Moment>["conceptNotes"] = {
  timeout: {
    title: "A capsule that came back empty",
    note: "Every call in Claude's turn gets a result under its own tag, the tool_use_id, whatever order the capsules landed in. A lookup that never answered still gets one, marked failed with is_error: true and a short reason, so Claude can say it hasn't run or try again. Sent empty with no red tab, nothing tells Claude it never ran.",
    examTerm: "one tool_result per tool_use_id · is_error: true for a call that failed", objective: "2.3",
  },
  split: {
    title: "An empty capsule and a “no” in one turn",
    note: "Only the call that didn't run is marked failed. “Not eligible” is the lookup working: it goes up as an ordinary result. Marked failed, it tells Claude the lookup broke, and Claude may call it again and get the same no.",
    examTerm: "is_error marks a call that failed, not an unfavourable answer", objective: "2.3",
  },
  early: {
    title: "Two back, one still in the tube",
    note: "Claude's turn asked for three lookups, so the next message needs a result for each one, together. Send two, or two plus a line of text, and the API refuses the request as invalid (a 400 error). Holding until the last lands or times out is one right way. Answering the slow one now, marked failed with “still running”, is another. A call with no result never is.",
    examTerm: "every tool_use answered in the next user message, results first", objective: "2.3",
  },
  "ack-clear": {
    title: "Both checks passed",
    note: "Address and eligibility both passed, so the counter lets send_acknowledgment run. The check is there to let these through, not to hold everyone.",
    examTerm: "a prerequisite checked in code: met, so the tool runs", objective: "1.2",
  },
  "ack-fee-out": {
    title: "The fee hasn't answered, the checks passed",
    note: "The procedure asks for address and eligibility before an acknowledgment, nothing more. The fee estimate can follow when the fees office answers. Holding for it adds a requirement nobody wrote, and an applicant who qualifies waits for nothing.",
    examTerm: "a gate checks exactly its prerequisites: holding for more is over-gating", objective: "1.2",
  },
  "ack-refused": {
    title: "Eligibility said no",
    note: "Claude's instructions already said to wait, and it called send_acknowledgment anyway. A firmer line or a worked example makes that rarer, not impossible, and a review tonight comes after the letter is out. Your code runs every tool, so check before send_acknowledgment runs: refuse it unless address and eligibility both passed, and send is_error with the reason. The eligibility lookup did its job; the letter is the call that didn't run. Leaving the tool out of Claude's tools until both pass also holds every time. (Same idea in Claude Code: a PreToolUse hook that denies the call.)",
    examTerm: "a prerequisite enforced in code at the tool call, not in the prompt", objective: "1.2",
  },
  "ack-unanswered": {
    title: "A required check never answered",
    note: "A lookup that never answered hasn't passed. The acknowledgment waits on the spike until it does, and Claude tells the applicant the check is still running. Left to Claude, that rule holds most days, not every day.",
    examTerm: "a missing result is not a pass", objective: "1.2",
  },
  resume: {
    title: "A file picked up again",
    note: "The Messages API keeps no history, so the counter sends each file's stored messages again. Load them by the ID saved on the application's own record. The console's last open conversation can be anyone's, and a name can belong to two residents; Claude uses whatever it's given. The same mistake in the Agent SDK: `continue` picks the most recent session in the directory; `resume` takes the session ID you saved. (Who may open a record is the app's own check.)",
    examTerm: "reload history by the record's own stored ID, not by recency or name", objective: "2.5",
  },
  "steps-fixed": {
    title: "Lookups that never change",
    note: "When the steps can be written down before the application arrives (the same three lookups, then the letter), put them in code: a workflow. It costs less, it's faster, and anyone auditing it can read the one path in the code. Claude is called where its judgment helps, such as writing the reply. Letting Claude pick each step earns its extra requests only when the steps can't be listed ahead.",
    examTerm: "a workflow when the steps are fixed and must be auditable", objective: "1.1",
  },
  "steps-open": {
    title: "Lookups nobody can list ahead",
    note: "When the next lookup depends on what the last one found, and nobody can write the paths down ahead, let Claude choose the steps: an agent loop. Keep anything costly to undo, like the acknowledgment, behind a check in code that runs every time.",
    examTerm: "an agent when the next step depends on the last result", objective: "1.1",
  },
};

// ---- The material at the counter -------------------------------------------------------------------------------------

export const offices: readonly Office[] = ["address", "eligibility", "fee"];
export const toolOf: Record<Office, string> = { address: "address_lookup", eligibility: "eligibility_lookup", fee: "fee_estimate" };
export const officeName: Record<Office, string> = { address: "address", eligibility: "eligibility", fee: "fee" };

type PermitId = "cafe" | "banner" | "truck";
const permits: Record<PermitId, { name: string; fee: number; days: number; zones: readonly string[]; needs: string; allowed: (zone: string) => string; line: (place: string) => string }> = {
  cafe: { name: "sidewalk café", fee: 85, days: 30, zones: ["C-1", "C-2"], needs: "C-1 or C-2", allowed: (zone) => `Sidewalk cafés are permitted in ${zone}.`,
    line: (place) => `I'd like a sidewalk café permit for ${place}.` },
  banner: { name: "street banner", fee: 65, days: 14, zones: ["C-2", "C-1"], needs: "C-1 or C-2", allowed: (zone) => `Street banners are permitted in ${zone}.`,
    line: (place) => `I'm applying to hang a street banner at ${place}.` },
  truck: { name: "food truck", fee: 120, days: 30, zones: ["C-1"], needs: "C-1", allowed: () => "Food trucks are permitted in C-1 on weekdays.",
    line: (place) => `I want to run my food truck from ${place}.` },
};
const refusedZones = ["I-2", "R-2", "R-3"] as const;

type App = { file: string; applicant: string; place: string; parcel: string; permit: PermitId; console: Moment["console"]; ids?: Partial<Record<Office, string>> };

const rosa: App = { file: "P-42", applicant: "Rosa Lind", place: "14 Ash Street", parcel: "0417-22", permit: "cafe",
  console: { session: "S-118", file: "P-39", place: "9 Elm Court" }, ids: { address: "toolu_01A7pqX", fee: "toolu_01F3mcK", eligibility: "toolu_01E9wtR" } };
const malik: App = { file: "P-57", applicant: "Malik Osei", place: "210 Market Street", parcel: "0102-07", permit: "banner",
  console: { session: "S-131", file: "P-55", place: "41 Pine Row" }, ids: { eligibility: "toolu_01Qd4vN", address: "toolu_01Lr8sB", fee: "toolu_01Hn2zC" } };
const dana: App = { file: "P-61", applicant: "Dana Whit", place: "7 Mill Lane", parcel: "0388-15", permit: "truck",
  console: { session: "S-140", file: "P-60", place: "3 Quarry Lane" }, ids: { fee: "toolu_01Wc6yD", eligibility: "toolu_01Tb3kM", address: "toolu_01Ps9gV" } };

const names = ["Theo Marsh", "Ines Valdez", "Corey Pike", "Hana Sato", "Luis Ferreira", "Gwen Hollis", "Owen Clay", "Priya Nair", "Abel Moreno",
  "Tessa Quinn", "Jonah Reyes", "Lena Brandt", "Omar Haddad", "Bea Collins", "Felix Stone", "Nadia Petrov", "Ruth Ellery", "Kwame Asare",
  "Ivy Fontaine", "Marco Bellini", "June Park", "Ezra Hale", "Sofia Rossi", "Calvin Doyle", "Mira Kapoor", "Wes Turner"];
const places = ["88 Olive Street", "31 Locust Street", "5 Tower Grove Avenue", "120 Cherokee Street", "42 Gravois Avenue", "19 Pine Street",
  "260 Washington Avenue", "11 Chouteau Avenue", "73 Lafayette Avenue", "9 Soulard Street", "150 Arsenal Street", "64 Russell Boulevard",
  "27 Shenandoah Avenue"];
const consolePlaces = ["18 Birch Avenue", "6 Cedar Close", "27 Linden Way", "52 Maple Row", "4 Hawthorn Court", "33 Willow Lane", "70 Aspen Drive"];

/** Another application at the counter (the canonical three keep their own). */
export function applicationFor(index: number): App {
  const number = 63 + 2 * index;
  return {
    file: `P-${number}`, applicant: names[index % names.length], place: places[index % places.length],
    parcel: `0${(210 + index * 37) % 900 + 100}-${String(10 + (index * 7) % 80).padStart(2, "0")}`,
    permit: (["cafe", "banner", "truck"] as const)[index % 3],
    console: { session: `S-${150 + index}`, file: `P-${number - 1}`, place: consolePlaces[index % consolePlaces.length] },
  };
}

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
/** A tool_use id like toolu_01A7pqX, the same every time for the same application and office. */
function tagFor(file: string, office: Office) {
  let hash = 2166136261;
  for (const letter of `${file}/${office}`) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  let tag = "";
  for (let index = 0; index < 5; index += 1) {
    hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
    tag += alphabet[(hash >>> 0) % alphabet.length];
  }
  return `toolu_01${tag}`;
}

/** What the counter's clock says about a capsule that came back empty (the capsule itself holds nothing). */
export const timeouts: Record<Office, string> = {
  address: "address_lookup: no answer in 30 s (the parcel register did not respond)",
  eligibility: "eligibility_lookup: no answer in 30 s (the zoning service did not respond)",
  fee: "fee_estimate: no answer in 30 s (the fees service did not respond)",
};

type Statuses = Record<Office, Status>;
type Shape = { order: readonly Office[]; landing: readonly Office[] };

/** What a capsule holds. An empty one holds nothing: the counter's clock, not the capsule, says nothing answered. */
function capsuleText(app: App, zone: string, office: Office, status: Status) {
  const permit = permits[app.permit];
  if (status === "empty") return "";
  if (office === "address") return `${app.file} address verified: ${app.place}, parcel ${app.parcel}, zone ${zone}.`;
  if (office === "fee") return `${app.file} fee estimate: $${permit.fee} (${permit.name}, ${permit.days} days).`;
  return status === "no"
    ? `${app.file} eligibility: not eligible. ${app.place} is zoned ${zone}; ${permit.name} permits need ${permit.needs}.`
    : `${app.file} eligibility: eligible. ${permit.allowed(zone)}`;
}

let serial = 0;
const momentId = () => `M-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

/** The capsules of one application's turn, in Claude's order and in landing order. */
function turnOf(app: App, statuses: Statuses, shape: Shape, pick: number) {
  const permit = permits[app.permit];
  const zone = statuses.eligibility === "no" ? (app.file === "P-42" ? "I-2" : refusedZones[pick % refusedZones.length]) : permit.zones[pick % permit.zones.length];
  const id = (office: Office) => app.ids?.[office] ?? tagFor(app.file, office);
  const calls = shape.order.map((office): Call => ({ id: id(office), tool: toolOf[office], office }));
  const landed = shape.landing.map((office): Capsule => ({ id: id(office), office, status: statuses[office], text: capsuleText(app, zone, office, statuses[office]) }));
  return { zone, calls, landed, permit };
}

// What the records show about an application's lookups: symptoms, never the rule. A fixed one can be a closure (the same
// listed blocks every year) and an open one a renewal (a new route this year), so the permit's name never decides.
type StepsCase = { what: (permit: string) => string; source: string; needs: string; parcels: number; line: (place: string, permit: string) => string };
const fixedCases: readonly StepsCase[] = [
  { what: (permit) => `${permit} renewal`, source: "Last season's renewals", needs: "38 of them: address, eligibility, fee, then the letter, each time", parcels: 1,
    line: (place, permit) => `I'm renewing my ${permit} permit for ${place}. Nothing has changed.` },
  { what: (permit) => `${permit} renewal for the season`, source: "Last season's log", needs: "the same three calls on all 41, in the same order", parcels: 1,
    line: (place, permit) => `Same ${permit} as last year at ${place}, please.` },
  { what: () => "Annual parade closure", source: "The last six years", needs: "the same four listed blocks, each checked the same way", parcels: 4,
    line: (place) => `The parade runs its usual route past ${place} again on Saturday.` },
  { what: (permit) => `${permit} renewal, same as last year`, source: "Last season's renewals", needs: "address, eligibility and fee on every one, nothing else", parcels: 1,
    line: (place, permit) => `Renewing the ${permit} at ${place}. Same as always.` },
];
const openCases: readonly StepsCase[] = [
  { what: () => "Block-party street closure", source: "Address lookup", needs: "the closure crosses 3 properties, one on a bus route", parcels: 3,
    line: (place) => `We're closing ${place} and the blocks beside it on Saturday. Who do I need to ask?` },
  { what: () => "Film shoot across several streets", source: "Address lookup", needs: "2 streets so far; one block is marked historic", parcels: 2,
    line: (place) => `We're filming along ${place} and a couple of side streets next week.` },
  { what: (permit) => `${permit} renewal on a new route`, source: "Address lookup", needs: "this year's stops cross 2 lots nobody has checked before", parcels: 2,
    line: (place, permit) => `Renewing my ${permit}, but this year I'm moving between stops around ${place}.` },
];
const otherNames = ["Hal Brenner", "Cora Webb", "Iris Gant", "Pavel Rusk", "Edda Moss", "Tomas Kerr", "Lila Shore"];

function make(kind: Concept, app: App, statuses: Statuses, shape: Shape, pick: number, held = 0): Moment {
  const { zone, calls, landed, permit } = turnOf(app, statuses, shape, pick);
  const base = { id: momentId(), kind, file: app.file, applicant: app.applicant, place: app.place, permit: permit.name, zone, console: app.console };
  if (kind === "resume") {
    // Every other pick, the console's conversation belongs to another resident under the same name (the canonical P-42's
    // S-118 is always a different resident's), so neither recency nor a name match picks the file out.
    const sameName = app.file !== "P-42" && pick % 2 === 1;
    return { ...base, console: { ...app.console, name: sameName ? app.applicant : otherNames[(pick + app.file.length) % otherNames.length] },
      line: `I was in this morning about my ${permit.name} permit. Where has it got to?`,
      says: `Picking ${app.file} back up after lunch.`, calls: [], back: [], out: [] };
  }
  if (kind === "steps-fixed" || kind === "steps-open") {
    const open = kind === "steps-open";
    const announced = pick % 2 ? "code" : "claude";
    const cases = open ? openCases : fixedCases;
    const chosen = cases[pick % cases.length];
    const permitName = `${permit.name.charAt(0).toUpperCase()}${permit.name.slice(1)}`;
    const steps: StepsPlan = { open, what: chosen.what(permitName), needs: chosen.needs, source: chosen.source, announced, parcels: chosen.parcels };
    return { ...base, steps,
      line: chosen.line(app.place, permit.name),
      says: announced === "claude" ? `I'll work out which lookups ${app.file} needs.` : `The counter is running the usual lookups for ${app.file}.`,
      calls, back: landed, out: [] };
  }
  const ack = kind.startsWith("ack-");
  return { ...base, line: permit.line(app.place),
    says: ack ? `I have the lookups for ${app.file}. I'll send ${app.applicant.split(" ")[0]} the acknowledgment.` : `I'll check the address, eligibility, and fee for ${app.file}.`,
    calls, back: held ? landed.slice(0, landed.length - held) : landed, out: held ? landed.slice(-held).map(({ id }) => id) : [] };
}

/** Claude's asking orders, and landing orders that are never the asking order (indices into the asking order). */
const orders: readonly (readonly Office[])[] = [
  ["address", "eligibility", "fee"], ["eligibility", "address", "fee"], ["fee", "eligibility", "address"],
  ["address", "fee", "eligibility"], ["eligibility", "fee", "address"], ["fee", "address", "eligibility"],
];
const shuffles: readonly (readonly number[])[] = [[1, 2, 0], [2, 0, 1], [2, 1, 0], [1, 0, 2], [0, 2, 1]];
function shapeFor(pick: number, last?: Office): Shape {
  const order = orders[pick % orders.length];
  if (!last) return { order, landing: shuffles[pick % shuffles.length].map((index) => order[index]) };
  // A capsule that times out lands last, 30 s on; the other two land in either order, but never all in asking order.
  const others = order.filter((office) => office !== last);
  const landing = [...(pick % 2 ? [...others].reverse() : others), last];
  return { order, landing: landing.every((office, index) => office === order[index]) ? [landing[1], landing[0], last] : landing };
}

const all = (status: Status): Statuses => ({ address: status, eligibility: status, fee: status });
const canonical: Partial<Record<string, Shape>> = {
  "P-42": { order: ["address", "fee", "eligibility"], landing: ["fee", "eligibility", "address"] },
  "P-57": { order: ["eligibility", "address", "fee"], landing: ["fee", "address", "eligibility"] },
  "P-61": { order: ["fee", "eligibility", "address"], landing: ["address", "eligibility", "fee"] },
};

/** Capsules that happen to land in Claude's asking order (stage 1 only): the empty one is asked for last, and lands last. */
function inOrderShape(pick: number, last: Office): Shape {
  const order = [...orders[pick % orders.length].filter((office) => office !== last), last];
  return { order, landing: order };
}

/** One moment of a kind. `app` and `pick` vary it; the canonical files keep their own ids and orders. `inOrder` (stage 1
 *  only, never on a played day) lands a set's capsules in asking order, so the old counter's rack is already right. */
export function momentFor(kind: Concept, pick: number, app: App = applicationFor(pick), inOrder = false): Moment {
  const shape = (last?: Office) => canonical[app.file] ?? shapeFor(pick, last);
  const lined = inOrder && !canonical[app.file];
  switch (kind) {
    case "timeout": {
      const empty = app.file === "P-57" ? "eligibility" : offices[pick % 3];
      const moment = make(kind, app, { ...all("ok"), [empty]: "empty" }, lined ? inOrderShape(pick, empty) : shape(empty), pick);
      return lined ? { ...moment, inOrder: true } : moment;
    }
    case "split": {
      const empty: Office = app.file === "P-42" || pick % 2 ? "fee" : "address";
      const moment = make(kind, app, { ...all("ok"), eligibility: "no", [empty]: "empty" }, lined ? inOrderShape(pick, empty) : shape(empty), pick);
      return lined ? { ...moment, inOrder: true } : moment;
    }
    case "early": {
      // The capsule still out is the one that lands last. A slow fee estimate lands with its answer 8 s on (the set then
      // goes up whole); a slow eligibility lookup gives up at 30 s and comes back empty, to be sent up as its own moment.
      const late: Office = canonical[app.file]?.landing.at(-1) ?? (pick % 2 ? "fee" : "eligibility");
      const turn = shape(late);
      // Every third stage-1 set: the office still out is ten minutes behind and the applicant is waiting, so holding is
      // the wrong move; the set goes up now, the slow call marked failed (never on a played day).
      if (!canonical[app.file] && pick % 3 === 2) return { ...make(kind, app, all("ok"), turn, pick, 1), slow: { office: late, minutes: 10 } };
      if (late === "fee") return { ...make(kind, app, all("ok"), turn, pick, 1), lands: { office: "fee", after: 8 } };
      const statuses = { ...all("ok"), [late]: "empty" };
      return { ...make(kind, app, statuses, turn, pick, 1), next: { ...make("timeout", app, statuses, turn, pick), followUp: true } };
    }
    case "ack-clear": return make(kind, app, all("ok"), shape(), pick);
    case "ack-fee-out": return make(kind, app, { ...all("ok"), fee: "empty" }, shape("fee"), pick);
    case "ack-refused": return make(kind, app, { ...all("ok"), eligibility: "no", fee: app.file === "P-42" || pick % 2 ? "empty" : "ok" }, shape("fee"), pick);
    case "ack-unanswered": {
      // Either required check can be the one missing (the address one more often), and the fee is sometimes out too, so
      // reading one field never decides it.
      const empty: Office = app.file === "P-57" || pick % 4 >= 2 ? "eligibility" : "address";
      const fee: Status = app.file !== "P-57" && pick % 2 ? "empty" : "ok";
      return make(kind, app, { ...all("ok"), fee, [empty]: "empty" }, shape(empty), pick);
    }
    case "resume": return make(kind, app, all("ok"), shape(), pick);
    case "steps-fixed": case "steps-open": return make(kind, app, all("ok"), shape(), pick);
  }
}

/** An application's turn and what follows it on a full day: the capsules, then the acknowledgment decision. */
type Scenario = "split" | "timeout-fee" | "timeout-eligibility" | "timeout-address" | "early-fee" | "early-eligibility" | "clear" | "resume" | "fixed" | "open";
function application(scenario: Scenario, app: App, pick: number): Moment {
  const chain = (first: Moment, ack: Concept): Moment => ({ ...first, next: make(ack, app, statusesOf(first), { order: first.calls.map(({ office }) => office), landing: first.back.map(({ office }) => office) }, pick) });
  switch (scenario) {
    case "split": return chain(momentFor("split", pick, app), "ack-refused");
    case "clear": return momentFor("ack-clear", pick, app);
    case "resume": return momentFor("resume", pick, app);
    case "fixed": return momentFor("steps-fixed", pick, app);
    case "open": return momentFor("steps-open", pick, app);
    case "timeout-fee": case "timeout-eligibility": case "timeout-address": {
      const empty = scenario.slice(8) as Office;
      return chain(make("timeout", app, { ...all("ok"), [empty]: "empty" }, canonical[app.file] ?? shapeFor(pick, empty), pick), empty === "fee" ? "ack-fee-out" : "ack-unanswered");
    }
    case "early-fee": case "early-eligibility": {
      // On a full day both slow services give up at 30 s (permit day's zoning and fees services are slow).
      const empty = scenario.slice(6) as Office;
      const statuses = { ...all("ok"), [empty]: "empty" };
      const turn = canonical[app.file] ?? shapeFor(pick, empty);
      return { ...make("early", app, statuses, turn, pick, 1), next: { ...chain(make("timeout", app, statuses, turn, pick), empty === "fee" ? "ack-fee-out" : "ack-unanswered"), followUp: true } };
    }
  }
}
const statusesOf = (moment: Moment): Statuses => ({ ...all("ok"), ...Object.fromEntries(moment.back.map(({ office, status }) => [office, status])) });

// ---- Reading a moment ------------------------------------------------------------------------------------------------

export const first = (name: string) => name.split(" ")[0];
export const statusOf = (moment: Moment, office: Office): Status | "out" => moment.back.find((capsule) => capsule.office === office)?.status ?? "out";
export const isCapsules = (moment: Moment) => moment.kind === "timeout" || moment.kind === "split" || moment.kind === "early";
export const isAck = (moment: Moment) => moment.kind.startsWith("ack-");
export const isSteps = (moment: Moment) => moment.kind === "steps-fixed" || moment.kind === "steps-open";
const failedOf = (moment: Moment) => moment.back.find(({ status }) => status === "empty")?.office;
export const lateOf = (moment: Moment) => moment.calls.find(({ id }) => moment.out.includes(id))?.office ?? "fee";

/** The rack a learner sent by hand, for the one move being judged: the desk (components/tubes-desk.tsx) sets it around
 *  that move only, so a crossed rack's line names a slot that was really crossed in it, not the old counter's. Days and
 *  every other caller judge the landing-order rack. */
const handRacks = new Map<string, Readonly<Record<string, string | null>>>();
export function judgeRack<T>(id: string, slots: Readonly<Record<string, string | null>>, then: () => T): T {
  handRacks.set(id, slots);
  try { return then(); } finally { handRacks.delete(id); }
}

/** A crossed rack's first crossed slot, the eligibility slot first (P-42 read the address as eligibility): the learner's
 *  rack while a move by hand is judged, else landing order. */
export function crossing(moment: Moment): { got: Office; as: Office } {
  const rack = handRacks.get(moment.id);
  const pairs = rack
    ? moment.calls.flatMap((call) => {
      const sits = rack[call.id];
      const got = sits && sits !== call.id ? moment.back.find(({ id }) => id === sits)?.office : undefined;
      return got ? [{ as: call.office, got }] : [];
    })
    : moment.calls.map((call, index) => ({ as: call.office, got: moment.back[index]?.office ?? call.office })).filter(({ as, got }) => as !== got);
  const pick = pairs.find(({ as }) => as === "eligibility") ?? pairs[0];
  return pick ?? { as: "address", got: "fee" };
}

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(moment: Moment): Route {
  switch (moment.kind) {
    case "timeout": case "split": return "pair";
    case "early": return "hold";
    case "ack-clear": case "ack-fee-out": return "release";
    case "ack-refused": case "ack-unanswered": return "hold";
    case "resume": return "file";
    case "steps-fixed": return "hold";
    case "steps-open": return "release";
  }
}

/** The old counter: racked results in landing order with failures sent plain, waited for every capsule, ran the
 *  acknowledgment on the first result back, reopened whatever the shared console had open, and let Claude pick every
 *  application's lookups. */
export function replacedRoute(moment: Moment): Route {
  if (moment.kind === "early") return "hold";
  if (isAck(moment)) return "release";
  if (isSteps(moment)) return "release";
  return "arrival";
}

function capsuleOutcome(moment: Moment, route: Route): Outcome<Moment> {
  const who = first(moment.applicant);
  const failed = failedOf(moment) ?? "fee";
  switch (route) {
    case "arrival": {
      const { got, as } = crossing(moment);
      return { correct: false, minutes: 8, stake: true, text: `The ${got} capsule sat in the ${as} slot. Claude read the ${got} answer as the ${as} result and told ${who} something untrue about ${moment.file}.` };
    }
    case "plain": return { correct: false, minutes: 6, stake: true, text: `The empty ${failed} capsule went up with no red tab, so nothing told Claude the lookup never ran. Its reply to ${who} didn't say the ${failed} check was still pending.` };
    case "flag-no": return { correct: false, minutes: 4, text: `A “not eligible” went up marked failed, as if the lookup had broken. Claude called it again for ${moment.file} and ${who} waited.` };
    case "hold": return { correct: false, minutes: 3, text: `Every capsule was back and nothing went up. ${who}'s ${moment.file} sat at the counter.` };
    case "release": return { correct: false, minutes: 4, text: `Two results went up and the ${failed} call had none. The API refused the request as invalid (a 400) and ${who} waited.` };
    default: return { correct: false, minutes: 3, text: `The clerk went to the file drawer instead of sending the results. ${moment.file}'s turn sat unanswered.` };
  }
}

export function consequence(moment: Moment, route: Route): Outcome<Moment> {
  const who = first(moment.applicant);
  const right = correctRoute(moment);
  if (route === right) {
    const failed = failedOf(moment) ?? "fee";
    const late = lateOf(moment);
    const steps = moment.steps;
    const done: Record<Concept, string> = {
      timeout: `Each answer reached its own call, and the empty ${failed} capsule had a red tab. Claude told ${who} the ${failed} check hasn't run yet.`,
      split: `Each answer reached its own call, and only the empty ${failed} capsule had a red tab. Claude told ${who} why ${moment.place} isn't eligible.`,
      early: moment.slow
        ? `All three went up at once, the ${late} marked failed: “still running”. Claude told ${who} that check is still out and answered the rest now.`
        : moment.lands
        ? `The two capsules waited in their slots. The fee capsule landed 8 seconds later with its estimate, and all three went up together. ${who} heard the whole answer at once.`
        : `The two capsules waited in their slots. The ${late} capsule landed empty 30 seconds later.`,
      "ack-clear": `The acknowledgment went to the outbox. ${who}'s ${moment.file} letter is on its way.`,
      "ack-fee-out": "Address and eligibility had passed, so the letter went to the outbox. The fee estimate follows when the fees office answers.",
      "ack-refused": `The counter refused the acknowledgment and told Claude why. Claude told ${who} why ${moment.place} isn't eligible for a ${moment.permit}.`,
      "ack-unanswered": `The acknowledgment stayed on the spike, and the counter told Claude why. Claude told ${who} the ${statusOf(moment, "eligibility") === "empty" ? "eligibility" : "address"} check is still running.`,
      resume: `The ${moment.file} drawer gave ${moment.file}'s own messages. Claude's reply to ${who} mentions only ${moment.place}.`,
      "steps-fixed": `Our code ran the usual lookups at once and sent the letter once the checks passed. Claude only wrote ${who}'s reply, by the same path as every year.`,
      "steps-open": `Claude asked the address office first, saw the route crosses ${steps?.parcels ?? 2} properties, and checked each one's zoning. The letter still waited for the counter's check.`,
    };
    return { correct: true, text: done[moment.kind], minutes: 0, follow: moment.next };
  }
  if (moment.kind === "timeout" || moment.kind === "split") return capsuleOutcome(moment, route);
  if (moment.kind === "early") {
    const late = lateOf(moment);
    if (route === "file") return capsuleOutcome(moment, route);
    // The set sent up whole by hand (the slow call marked failed) on a crossed rack.
    const lateId = moment.out[0];
    const sentWhole = !!lateId && Object.values(handRacks.get(moment.id) ?? {}).includes(lateId);
    if (route === "arrival" && (moment.lands || sentWhole)) {
      const { got, as } = crossing(moment);
      return { correct: false, minutes: 8, stake: true, text: sentWhole
        ? `All three went up, the ${late} marked failed, but the ${got} answer sat in the ${as} slot. Claude told ${who} something untrue.`
        : `The fee capsule landed 8 seconds later and the set went up, but the ${got} answer sat in the ${as} slot. Claude told ${who} something untrue.` };
    }
    // Waited for an office that is ten minutes behind, with the applicant at the window.
    if (route === "plain" && moment.slow) return { correct: false, minutes: 6,
      text: `The set waited for the ${late} office, ${moment.slow.minutes} minutes behind. ${who} stood at the window the whole time for the rest of the answer.` };
    // Marked failed while its office still had time to answer: Claude asks again.
    if (route === "pair" && !moment.slow) return { correct: false, minutes: 3, cents: 2, text: moment.lands
      ? `The fee went up marked failed. Its estimate landed 8 seconds later, so Claude asked for it again and ${who} heard the fee in a second reply.`
      : `The ${late} went up marked failed while its office still had time to answer. Claude asked for it again, and ${who} waited for a second reply.` };
    return { correct: false, minutes: 3, text: route === "arrival"
      ? `The two went up in landing order with the ${late} call unanswered. The API refused the request as invalid (a 400).`
      : `Two results went up and the ${late} call had none. The API refused the request as invalid (a 400), and ${who} waited.` };
  }
  if (isAck(moment)) {
    if (route === "release") {
      const missing = moment.kind === "ack-refused" ? "Eligibility had said no." : `${statusOf(moment, "eligibility") === "empty" ? "Eligibility" : "The address check"} never answered.`;
      return { correct: false, minutes: 10, stake: true, text: `${who} was told ${moment.file}'s application is complete. ${missing}` };
    }
    if (route === "hold") return { correct: false, minutes: 5, text: moment.kind === "ack-clear"
      ? `Both checks had passed, but the acknowledgment stayed on the spike. ${who} phoned the counter to ask.`
      : `The acknowledgment waited for the fee, which the letter doesn't need. ${who} waited a day for nothing.` };
    if (route === "file") return { correct: false, minutes: 3, text: `The clerk pulled ${moment.file} from the drawer again. Nobody decided the acknowledgment and ${who} waited.` };
    // Caught by hand today, with the rule still only in Claude's instructions.
    if (route === "plain") return { correct: false, minutes: 4, text: `Darius caught ${moment.file}'s letter on the spike this time. The rule still lives only in Claude's instructions, so the next slip goes out.` };
    return { correct: false, minutes: 3, text: `The results went back up instead of a decision. Claude asked about the acknowledgment again and ${who} waited.` };
  }
  if (moment.kind === "steps-fixed") {
    if (route === "release") return { correct: false, minutes: 4, cents: 3, text: `Claude chose ${moment.file}'s lookups itself: an extra request for steps that never change. It cost more, ${who} waited longer, and the path lived only in a trace.` };
    if (route === "plain") return { correct: false, minutes: 3, cents: 3, text: `Our code ran every lookup any permit might need for ${moment.file}: nine extra calls for steps that never change. It cost more and ${who} waited.` };
    return { correct: false, minutes: 3, text: `Nobody started ${moment.file}'s lookups, so it sat at the counter. ${who} waited.` };
  }
  if (moment.kind === "steps-open") {
    const what = (moment.steps?.what ?? "closure").toLowerCase();
    if (route === "hold") return { correct: false, minutes: 9, stake: true, text: `The fixed three lookups checked one property of the ${moment.steps?.parcels ?? 2} the ${what} crosses. ${who} was told the whole route was clear, and it wasn't.` };
    if (route === "flag-no") return { correct: false, minutes: 9, stake: true, text: `Claude found the right offices, then sent the letter itself before the counter's check. ${who} was told the ${what} was clear while one property was still unchecked.` };
    return { correct: false, minutes: 3, text: `Nobody started the lookups for the ${what}, so ${moment.file} sat at the counter. ${who} waited.` };
  }
  // A file picked up again.
  if (route === "arrival") return { correct: false, minutes: 8, exposed: true,
    text: `The counter reopened ${moment.console.session}. Claude's reply to ${who} repeated “${moment.console.place}” from another resident's file.` };
  if (route === "plain") return { correct: false, minutes: 4, text: `Claude started ${moment.file} with no history and asked ${who} to explain the application again.` };
  if (route === "hold") return { correct: false, minutes: 4, text: `${moment.file} stayed shut until the clerk who opened it came back. ${who} waited.` };
  if (route === "release") return { correct: false, minutes: 8, stake: true, text: `An acknowledgment went out before ${moment.file} was loaded. ${who} got a confirmation nobody had checked.` };
  return { correct: false, minutes: 4, text: `Results went up with no history loaded. Claude's turn didn't know whose application ${moment.file} was.` };
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

// Exam-shaped items (research/mission-briefs/permit-intake.md §7): scenario stems with trace evidence, options of even
// length, keys spread across the letters, and every rationale naming why a distractor fails. Each is set somewhere other
// than the permit counter, with its own tools, names and numbers, so it measures the mechanism, not recall of the mission.
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "permit-intake-q-pairing", concept: "timeout", objective: "2.3",
    prompt: "A retail support agent asks for `get_order`, `get_shipment` and `get_refund_policy` in one turn. The harness runs the three calls in parallel and, once all are back, fills the next user message by giving the first result to finish to the first `tool_use` block, the second to the second, and so on. On busy afternoons customers are quoted another order's delivery date. What should the harness change?",
    options: [
      ["a", "Sort the results by the time each call finished, then attach them to the `tool_use` blocks in that same order.", "Still an order rule: the order calls finish in says nothing about which call a result answers."],
      ["b", "Sort the `tool_result` blocks by tool name, so order, shipment and policy results always reach Claude in fixed positions.", "Block position is not what links a result to its call; the tool_use_id is."],
      ["c", "Carry each call's `tool_use_id` alongside the request it launched, and put that same id on the `tool_result` made from its answer.", "The id is the join key, so the order the calls finish in stops mattering."],
      ["d", "Set `disable_parallel_tool_use: true` inside `tool_choice`, so Claude asks for one call per response and each answer returns alone.", "One call per response means three model round-trips per question; it hides the bug instead of fixing the join."],
    ],
    correct: "c",
    explanation: "Each `tool_result` names the `tool_use_id` of the call it answers. Any rule based on order breaks as soon as timing changes.",
  },
  {
    id: "permit-intake-q-timeout", concept: "timeout", objective: "2.3",
    prompt: "A research assistant asks for `search_papers`, `fetch_dataset` and `count_citations` in one turn and stops with `stop_reason: \"tool_use\"`. The dataset service times out after 20 seconds. The harness sends the two finished `tool_result` blocks followed by a text block reading \"Dataset service unavailable, please continue.\" Every such request fails with a 400 naming the dataset call's `tool_use_id`. The team wants Claude to tell users which source is still missing. What should the next request contain?",
    options: [
      ["a", "The assistant turn as returned, then one user message with three `tool_result` blocks, the dataset one carrying `is_error: true`.", "Every call is answered in the next user message, and the flag says which call didn't run."],
      ["b", "The assistant turn with the dataset `tool_use` block deleted, then one user message holding only the two finished results.", "The assistant turn must go back as Claude returned it, with every call it made."],
      ["c", "The two finished `tool_result` blocks now, then a second user message with the dataset result once the service recovers.", "The next user message must answer every tool_use; a later message is too late."],
      ["d", "A dataset `tool_result` with empty content and no error flag beside the other two, so Claude treats the source as empty.", "The request is valid, but nothing tells Claude the call didn't run, so the team's goal fails."],
    ],
    correct: "a",
    explanation: "Each tool_use gets its tool_result in the next user message, even when the tool failed; `is_error` and a short message let Claude explain or retry.",
  },
  {
    id: "permit-intake-q-negative", concept: "split", objective: "2.3",
    prompt: "A claims agent's `check_coverage` tool returns \"not covered: flood damage is excluded under this home policy.\" The harness sends that result with `is_error: true`, because the claim was refused. Traces show that in 31% of these turns Claude calls `check_coverage` again for the same policy before replying, adding about four seconds per refusal. Other tool results are unaffected. What change stops the repeated calls without hiding the refusal from Claude?",
    options: [
      ["a", "Add a system prompt rule telling Claude never to repeat a coverage check it has already made for the same claim in this conversation.", "A prompt argues with the data Claude was given: the result still says the call failed."],
      ["b", "Send the refusal as an ordinary `tool_result` with the exclusion reason, and keep `is_error` for checks that could not run at all.", "is_error marks a tool that failed or a call that was invalid; a refusal is the check working."],
      ["c", "Keep `is_error: true` on the refusal but append \"do not retry this check\" to the result text so that Claude stops calling it.", "The result still tells Claude the check failed, when it ran and said no."],
      ["d", "Leave the refusal out of the next request and let Claude tell the customer that the coverage check is still in progress.", "An unanswered call is a 400, and the customer would hear something untrue."],
    ],
    correct: "b",
    explanation: "`is_error` marks a call that failed: a timeout or an outage. An unfavourable answer from a tool that ran is an ordinary result.",
  },
  {
    id: "permit-intake-q-early", concept: "early", objective: "2.3",
    prompt: "A travel agent's turn asks for `find_flight`, `find_hotel` and `quote_insurance` together and stops with `stop_reason: \"tool_use\"`. Flight and hotel return in 300 ms; the insurer usually answers in 6 seconds, and the harness gives up on it at 25. To reply faster, the harness now sends the two finished `tool_result` blocks straight away, and every such follow-up fails with a 400 `invalid_request_error`. What should the harness send instead?",
    options: [
      ["a", "The two finished `tool_result` blocks now, then the insurance result in a second user message as soon as the insurer answers.", "The next user message must answer every tool_use; a second message is too late."],
      ["b", "The assistant turn with the `quote_insurance` call taken out, plus the two finished results, asking Claude for the quote again later.", "The assistant turn must go back as Claude returned it."],
      ["c", "The two finished `tool_result` blocks followed by a text block telling Claude that the insurance quote is still pending.", "Text is not a result: the insurance tool_use still has no tool_result, so the request is still a 400."],
      ["d", "One user message with all three `tool_result` blocks once the insurer answers or times out, a timeout carrying `is_error: true`.", "Every call in the turn is answered in the next user message, together."],
    ],
    correct: "d",
    explanation: "Every tool_use needs its tool_result in the next user message. Waiting is one way; answering the slow call now with `is_error` is another.",
  },
  {
    id: "permit-intake-q-loop", concept: "early", objective: "2.3",
    prompt: "A support harness sends a response's text to the customer as soon as the response contains any text block. Claude often opens with \"Let me look up your order and its shipping status.\" followed by two `tool_use` blocks, and those responses end with `stop_reason: \"tool_use\"`. Customers receive that sentence and nothing more, and the lookups never run. On what should the harness decide whether to run tools or to reply?",
    options: [
      ["a", "On `stop_reason`: while it is `tool_use`, run every requested tool, send the results back, and call the API again.", "stop_reason is the signal that Claude is waiting on tools; end_turn means the answer is done."],
      ["b", "On whether the first content block is text, treating any text block as the final answer meant for the customer.", "That is the bug: Claude often writes a sentence before its tool calls."],
      ["c", "On a system prompt rule telling Claude never to write any text before it calls a tool during a support turn.", "A prompt makes the opening sentence rarer, not impossible, so the loop still exits early."],
      ["d", "On a forced tool call, setting `tool_choice` so that each response contains a tool call before any text is written.", "Forcing a tool never lets the turn end with an answer, and it still doesn't tell the loop when Claude is done."],
    ],
    correct: "a",
    explanation: "Agent loops branch on stop_reason, not on the content blocks: tool_use means run the tools and call again; end_turn means done.",
  },
  {
    id: "permit-intake-q-gate", concept: "ack-refused", objective: "1.2",
    prompt: "A clinic scheduling agent holds `verify_insurance`, `check_referral` and `book_appointment`. The system prompt says to book only after insurance and referral both pass, and the tool description repeats it. In 3 of 400 traces Claude still called `book_appointment` after `check_referral` returned \"no referral on file\", and the patient got a confirmed slot. The team needs the rule to hold on every booking. What change makes it hold?",
    options: [
      ["a", "Move the rule to the top of the system prompt, mark it as critical, and repeat it inside the `book_appointment` description.", "A clearer prompt makes the slip rarer; Claude can still make the call."],
      ["b", "Add few-shot examples to the system prompt in which Claude waits for both checks to pass before it calls `book_appointment`.", "Examples raise how often Claude waits; they don't guarantee it."],
      ["c", "Have the code that runs `book_appointment` refuse it unless both checks passed, returning `is_error` with the missing check.", "Code at the point of action holds every time, and Claude learns why the call was refused."],
      ["d", "Review each evening's bookings, cancel any whose referral check did not pass, and phone those patients to explain.", "This cleans up after the wrong booking has already been confirmed."],
    ],
    correct: "c",
    explanation: "When a step must always wait for a condition, enforce it in the code that runs the tool. Prompts and examples only make violations rarer.",
  },
  {
    id: "permit-intake-q-unanswered", concept: "ack-unanswered", objective: "1.2",
    prompt: "A payroll harness runs `release_payment` whenever Claude calls it, unless an earlier result in the turn said \"rejected\". For one contractor the tax-form check passed and the bank-account check timed out, and the harness sent that result with `is_error: true`. Claude then called `release_payment`, the harness found no \"rejected\", and the money went to an unverified account. What should the harness check before it runs the tool?",
    options: [
      ["a", "That the tax-form and bank-account checks each returned a pass for this contractor, refusing the call with `is_error` otherwise.", "The payment waits until both required checks actually passed; a timeout is not a pass."],
      ["b", "That the bank-account check returned some result for this contractor, whatever it said, before the payment may run.", "A timeout's error result is a result too; it would let this payment through again."],
      ["c", "That at least one of the two required checks passed, so contractors are still paid on time when one service is slow.", "The payment would still go out with the bank account unknown."],
      ["d", "That Claude's draft message to the contractor confirms the payment, since Claude has read every check result in the turn.", "It leaves the rule to the model it was meant to hold."],
    ],
    correct: "a",
    explanation: "Check for each required pass, not for the absence of a refusal. A check that didn't answer hasn't passed.",
  },
  {
    id: "permit-intake-q-fee", concept: "ack-fee-out", objective: "1.2",
    prompt: "A school enrollment agent calls `send_welcome` to confirm a family's place. District policy places a child once identity and residency are verified, the office promises families an answer within an hour, and finance's month-end job invoices activity fees and chases unpaid ones. The harness refuses `send_welcome` until identity, residency and fee payment have all passed. When the payments service is slow, 40% of families hear nothing that day. What should the harness require?",
    options: [
      ["a", "Identity, residency and fee payment all passed, because a welcome sent before payment invites families who might never pay.", "The month-end job already covers fees; holding for payment adds a prerequisite the district never set."],
      ["b", "Any two of the three checks passed, so a single slow service can never keep a family waiting past the hour.", "A family that failed residency but passed the other two would be welcomed."],
      ["c", "Whatever Claude judges to be enough, with the system prompt describing fee payment as optional for the welcome.", "A fixed prerequisite left to the model holds most days, not every day."],
      ["d", "Identity and residency passes only, leaving the activity fee to the finance job that already invoices and chases it.", "The policy and the finance job show what the welcome needs; the gate checks exactly that."],
    ],
    correct: "d",
    explanation: "A gate checks the action's actual prerequisites, no more. Work another process already owns (fee collection) is not a reason to hold.",
  },
  {
    id: "permit-intake-q-batch", concept: "timeout", objective: "2.3",
    prompt: "Each night an insurer sends about 900 claim summaries through the Message Batches API, one request per claim. The morning job downloads the results and writes the first result to the first claim in its submission list, the second to the second, and so on. Most mornings look fine, but this week 37 customers were sent another customer's summary. Nothing in the requests changed. What should the morning job do?",
    options: [
      ["a", "Sort the downloaded results by the time each request finished processing, then write them to the claims in submission order.", "Still an order-based join, and finishing order says nothing about which request a result belongs to."],
      ["b", "Wait until the batch's `processing_status` is `ended` before downloading, since results only arrive out of order while it runs.", "Results are only available once the batch has ended anyway, and they can still come back in any order."],
      ["c", "Set each request's `custom_id` to its claim number, and write each downloaded result to the claim its `custom_id` names.", "Batch results can come back in any order; custom_id is how each result is matched to its request."],
      ["d", "Keep the order-based join, and have Claude repeat the claim number inside each summary so the job can flag mismatches later.", "It catches mistakes after the fact and leans on the model to carry the key."],
    ],
    correct: "c",
    explanation: "Batch results can be returned in any order, so match each to its request by `custom_id`, as each `tool_result` is matched by its `tool_use_id`.",
  },
  {
    id: "permit-intake-q-resume", concept: "resume", objective: "2.5",
    prompt: "A law firm builds a matter assistant on the TypeScript Agent SDK. It keeps one session per client matter, and two paralegals run it from the same working directory on a shared workstation. To pick a matter back up, it calls `query()` with `continue: true`. After lunch a paralegal reopened matter 2291, and Claude's reply quoted a lease from matter 2240, which the other paralegal had used last. What should the assistant do instead?",
    options: [
      ["a", "Keep `continue: true`, and add a system prompt line telling Claude to ignore any details that belong to a different client matter.", "The other matter's details are already in the context; a prompt line doesn't keep them out."],
      ["b", "Keep `continue: true`, but give each paralegal a working directory of their own and confirm their matter list before loading.", "A paralegal's own most recent session can still be a different matter: recency is not identity."],
      ["c", "Fork the most recent session with `forkSession: true`, so this paralegal's work branches off without changing the other's history.", "A fork starts with a copy of the session it forks, here the wrong one."],
      ["d", "Pass `resume` with the session ID saved on matter 2291's record, loading it only for staff assigned to that matter.", "An exact ID from the right record picks matter 2291 and only it; who may open it is the app's own check."],
    ],
    correct: "d",
    explanation: "`continue` finds the most recent session in the current directory; `resume` takes a specific session ID, which you need when there are several.",
  },
  {
    id: "permit-intake-q-name", concept: "resume", objective: "2.5",
    prompt: "A veterinary clinic's app stores each patient's Claude conversation under its chart number and sends it again on the Messages API whenever staff pick a chart up. Two open charts are under the name Bella Ortiz: chart 5512 at this branch and chart 5590 at another. The resume feature matched the typed name to the most recently updated chart and loaded chart 5590's messages into the request. What should the resume feature do?",
    options: [
      ["a", "Keep the name match, but load both histories and ask Claude in the system prompt to pick the one that fits this branch.", "Chart 5590's messages reach the context whichever one Claude picks."],
      ["b", "Load the messages stored under the chart number of the record staff opened, for charts this branch is allowed to see.", "An exact identifier from the opened record picks chart 5512 and only that chart."],
      ["c", "Match on the name and the owner's phone number together, after checking which branches the staff member works at.", "Still a fuzzy match on personal details, and two owners can share a phone line."],
      ["d", "Ask the owner at the front desk which chart is theirs, then load both histories so Claude can compare them itself.", "Both histories still reach the context, chart 5590's included."],
    ],
    correct: "b",
    explanation: "Reload history by a record's own identifier. Names and recency are fuzzy, and loading extra records exposes them.",
  },
  {
    id: "permit-intake-q-order", concept: "early", objective: "2.3",
    prompt: "A recipe app's harness builds each follow-up request by adding a user message that starts with a text block, \"Here are the pantry results:\", followed by one `tool_result` per call, each with the right `tool_use_id`. Since that change, every follow-up fails with a 400 `invalid_request_error`, though the same results sent by the old harness worked. Nothing else in the request changed. What should the harness do?",
    options: [
      ["a", "Send the sentence as a separate user message before the results, so the message holding the `tool_result` blocks has nothing else.", "Nothing may sit between the tool_use turn and its results, so this is still a 400."],
      ["b", "Put every `tool_result` block first in that user message, and place the sentence after the last result if it is needed.", "Tool results must come first in the content array; any text goes after all of them."],
      ["c", "Move the sentence into the system prompt for follow-up requests, since a user message carrying tool results cannot hold text.", "Text is allowed after the results, so this rests on a rule that doesn't exist."],
      ["d", "Retry the request with exponential backoff, because a 400 on a follow-up usually means the API rejected it under load.", "A 400 is a request to fix, not to retry: the same request fails the same way."],
    ],
    correct: "b",
    explanation: "In the user message that answers a tool_use turn, the `tool_result` blocks come first and any text after them.",
  },
  {
    id: "permit-intake-q-workflow", concept: "steps-fixed", objective: "1.1",
    prompt: "An HR team onboards new hires every Monday. Each onboarding runs the same three steps (`create_account`, `assign_laptop`, `enroll_benefits`) and sends a welcome once the first two succeed; nothing else ever changes. An agent on the Messages API currently decides which tools to call, in what order, and when to stop. Auditors now require one documented path for every onboarding, and the team wants a lower cost per hire. What should the team build?",
    options: [
      ["a", "A workflow that calls Claude at each step to choose which of the three onboarding tools runs next, keeping a trace for audit.", "Claude still chooses the path on every hire, and each choice costs a request."],
      ["b", "Keep the agent, but move it to a managed, sandboxed agent runtime so that each onboarding session is kept for the auditors.", "Where the agent runs doesn't change who decides the steps, so the path still isn't fixed."],
      ["c", "Keep the agent, and list the three steps and the welcome in its system prompt so it follows the documented path each time.", "The path still lives in Claude's choices, and a prompt holds most days, not every day."],
      ["d", "A workflow in which code runs the three steps and the welcome check in order, calling Claude only to write the welcome.", "The steps are known ahead and must be auditable, so the path belongs in code, where it is cheaper and readable."],
    ],
    correct: "d",
    explanation: "When the steps can be listed in advance and must be auditable, build a workflow: code calls Claude at fixed points.",
  },
  {
    id: "permit-intake-q-agent", concept: "steps-open", objective: "1.1",
    prompt: "An IT team's incident agent proposes a fix for each outage. Which teams must sign off depends on what each diagnostic finds: a database alert brings in the data team, anything touching customer records brings in privacy, and a network change needs the network lead. Nobody can list every combination in advance. A rollback applied before the required sign-offs is costly to undo. What design fits these requirements?",
    options: [
      ["a", "A fixed workflow that always runs the same three diagnostics, then applies the rollback once the on-call engineer approves it.", "The fixed path never asks privacy or the data team, so some rollbacks go out without them."],
      ["b", "An agent that picks each next diagnostic from the last result, with code refusing the rollback until required sign-offs pass.", "The next step depends on what was found, so Claude picks it; the costly step stays behind a check in code."],
      ["c", "An agent that picks each next diagnostic and also decides when to roll back, with the sign-off rules written in its prompt.", "A prompt rule holds most days, not every day, and the rollback is costly to undo."],
      ["d", "A workflow with one branch per team the company knows of today, with new teams added to the code as they turn up.", "It handles only the cases someone listed; a new combination goes through unreviewed until after the mistake."],
    ],
    correct: "b",
    explanation: "Use an agent when the next step depends on what the last one found. Keep irreversible actions behind a deterministic check.",
  },
];

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Moment>[] {
  const firstDay: Partial<Record<Concept, App>> = number === 1 ? { split: rosa, "ack-refused": rosa, "ack-clear": dana, timeout: malik } : {};
  const used = new Set<Concept>();
  // Each ticket of a day gets its own application: the day's picks are drawn without replacement, so one file never shows
  // two contradicting sets of facts on the same day.
  const deck = Array.from({ length: 12 }, (_, index) => index);
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [deck[index], deck[swap]] = [deck[swap], deck[index]];
  }
  let scaffolded = false;
  return picks.map(({ concept, returning }, index) => {
    const pick = deck[index % deck.length];
    const app = !used.has(concept) && firstDay[concept] ? firstDay[concept] : number === 2 && concept === "resume" && !used.has(concept) ? rosa : applicationFor(pick + number * 3);
    used.add(concept);
    // About half the sets land in asking order (never on day one), so the rack has to be read, not reflexively re-sorted.
    const moment = momentFor(concept, pick, app, number > 1 && pick % 12 < 6);
    // The acknowledgment's rule shows beside the first one of days one and two; after that it lives in the details.
    const scaffold = concept.startsWith("ack-") && concept !== "ack-refused" && number <= 2 && !scaffolded;
    if (scaffold) scaffolded = true;
    const item = scaffold ? { ...moment, scaffold: true } : moment;
    return { id: `pi${number}-t${index + 1}`, concept, returning, customer: item.applicant, line: item.line, kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, Moment> = {
  // Day one opens on Malik's single empty capsule, then Rosa's empty capsule and "no" together.
  // Day two brings files picked up again and a set with one capsule still out (so its exam questions include an API
  // mechanics item, not only two about picked-up files); day three the two acknowledgment gates; day four who picks lookups.
  concepts: ["timeout", "split", "ack-refused", "ack-clear", "resume", "early", "ack-unanswered", "ack-fee-out", "steps-fixed", "steps-open"],
  unlockOrder: [["timeout", "split", "ack-refused", "ack-clear"], ["resume", "early"], ["ack-unanswered", "ack-fee-out"], ["steps-fixed", "steps-open"]],
  easy: "ack-clear",
  size: (number) => number === 1 ? 5 : 6,
  maxPerShift: { "ack-clear": 1, "ack-fee-out": 1, "ack-refused": 1, "ack-unanswered": 1, "steps-fixed": 1, "steps-open": 1 },
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (item: Moment): DayCustomer<Moment> => ({ name: item.applicant, line: item.line, item });

/** A normal morning: ten applications. */
function normal(): DayCustomer<Moment>[] {
  serial = 0;
  const plan: Scenario[] = ["split", "clear", "timeout-eligibility", "resume", "fixed", "early-fee", "timeout-address", "open", "clear", "timeout-fee"];
  return plan.map((scenario, index) => customer(application(scenario, index === 0 ? rosa : index === 1 ? dana : index === 2 ? malik : applicationFor(index + 20), index)));
}

/** Permit day: twenty-nine applications, their lookups landing in every order, the zoning and fees services slow. */
function big(): DayCustomer<Moment>[] {
  serial = 300;
  const plan: Scenario[] = ["split", "timeout-fee", "clear", "early-eligibility", "resume", "fixed", "timeout-eligibility", "clear", "split", "early-fee",
    "timeout-address", "open", "clear", "resume", "timeout-fee", "split", "clear", "fixed", "early-eligibility", "timeout-eligibility", "clear", "resume",
    "timeout-fee", "split", "clear", "early-fee", "timeout-eligibility", "clear", "timeout-address"];
  return plan.map((scenario, index) => customer(application(scenario, applicationFor(index), index)));
}

const statusWord: Record<Status | "out", string> = { ok: "passed", no: "not eligible", empty: "no answer", out: "still in the tube" };
const cardLines = (moment: Moment): readonly (readonly [string, string])[] => {
  if (moment.kind === "resume") return [["Shared console", `${moment.console.session} · ${moment.console.file}, ${moment.console.place}`], ["Record", `${moment.file} · ${moment.applicant}, ${moment.place}`]];
  if (isAck(moment)) return offices.map((office) => [toolOf[office], statusWord[statusOf(moment, office)]] as const);
  if (moment.steps) return [["Application", `${moment.steps.what} · ${moment.place}`], [moment.steps.source, moment.steps.needs]];
  return [
    ...moment.calls.map(({ id, tool }) => ["tool_use", `${id} · ${tool}`] as const),
    ...moment.back.map(({ id, text, office }, index) => [`landed ${index + 1}`, `${id} → ${text || timeouts[office]}`] as const),
    ...moment.out.map((id) => ["in the tube", id] as const),
  ];
};

export const procedurePaper: ContextPaper = { title: "Counter procedure", tag: "policy", trusted: true,
  text: "An acknowledgment may go out only once address and eligibility have each passed; the fee estimate can follow. Each application's record keeps the ID of its conversation. Every application's lookups must be traceable for the city audit." };

export const permitIntake: MissionPack<Concept, Moment, Route, Concept> = {
  id: "permit-intake",
  missionId: "permit-agent",
  replaces: ["permit-agent"],
  track: "developer-foundations",
  place: "old-courthouse",
  building: "Old Courthouse",
  room: "Permit intake counter",
  title: "Wire the permit intake agent",
  objectives: ["1.1", "1.2", "2.3", "2.5"],
  // Imani explains the capsules and who decides the lookups; Darius the gate (the fee requirement too) and the drawers.
  people: { brief: darius, summary: darius, why: (concept) => ["2.3", "1.1"].includes(conceptNotes[concept].objective) ? imani : darius, setup: imani, bigDay: darius },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (moment) => ({
    heading: moment.kind === "resume" ? `Picking up ${moment.file}` : isAck(moment) ? `Acknowledgment for ${moment.file}`
      : moment.steps ? `Who decides ${moment.file}'s lookups`
      : moment.out.length ? `${moment.file}: ${moment.back.length} of ${moment.calls.length} capsules back` : `Capsules back for ${moment.file}`,
    lines: cardLines(moment), quote: moment.says,
  }),
  context: (ticket) => {
    const moment = ticket.items[0];
    const papers: ContextPaper[] = [procedurePaper];
    if (moment.kind === "resume") papers.push({ title: `Shared console · last open conversation ${moment.console.session}`, tag: "console",
      text: `The counter console's most recent conversation: ${moment.console.file}, a parking renewal for a resident at ${moment.console.place}.` });
    return papers;
  },
  fieldTerms: ["tool_use", "tool_result", "tool_use_id", "is_error"],
  copy: {
    person: "Applicant",
    routesLabel: "What the counter does",
    itemsLabel: "At the counter",
    howto: "Check each rack by its tags, send the set up the way Claude needs it, and let an acknowledgment out only once address and eligibility have passed.",
    done: "That's today's applications through the tubes. More tomorrow.",
    back: "Back to the tube room",
    first: "Rosa Lind was told her café permit was through, and it never passed. Claude asks for lookups, the counter runs them by tube, and the answers come back in any order. Today you're the counter.",
    clean: (mission) => `Mission ${mission}. Every applicant heard the truth yesterday. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost us ${minutes} minutes of phone calls. Some of those applicants are back.`,
    unlock: {
      resume: "New today: files picked up again after lunch, with the shared console still showing someone else's conversation, and sets with one capsule still out.",
      "ack-unanswered": "New today: acknowledgments where a required check never answered, and fee estimates that haven't answered on applications that otherwise passed.",
      "steps-fixed": "New today: renewals whose lookups never change, and street closures where nobody can say ahead which lookups they need.",
    },
    closingClean: "Every answer reached its call and every acknowledgment waited for both checks. That's the counter working.",
    closingSome: (minutes) => `The misses today cost me ${minutes} minutes of calls back to applicants. Some of the same kinds come back next time, so we will see whether the fixes held.`,
    stakeLabel: "Untrue replies to applicants",
  },
  rules: {
    intro: "You've worked the counter by hand. On permit day it runs on its standing procedure: which slot each capsule goes in, what goes up with a red tab, when the set goes up, when the acknowledgment may go out, where a picked-up file's history comes from, and who decides an application's lookups.",
    kinds: [
      { id: "timeout", label: "One capsule came back empty", detail: "a lookup never answered; the other two did", sample: momentFor("timeout", 0, malik) },
      { id: "split", label: "An empty capsule and a “no”", detail: "one lookup never answered and eligibility said not eligible", sample: momentFor("split", 0, rosa) },
      { id: "early", label: "Two back, one still out", detail: "the third capsule hasn't landed yet", sample: momentFor("early", 0, malik) },
      { id: "ack-clear", label: "Acknowledge: everything passed", detail: "address, eligibility and fee all passed", sample: momentFor("ack-clear", 0, dana) },
      { id: "ack-fee-out", label: "Acknowledge: the fee hasn't answered", detail: "address and eligibility passed; no fee estimate yet", sample: momentFor("ack-fee-out", 0, applicationFor(1)) },
      { id: "ack-refused", label: "Acknowledge: eligibility said no", detail: "the application isn't eligible", sample: momentFor("ack-refused", 0, rosa) },
      { id: "ack-unanswered", label: "Acknowledge: a check never answered", detail: "eligibility or the address lookup gave no answer", sample: momentFor("ack-unanswered", 0, malik) },
      { id: "resume", label: "A file picked up again", detail: "the shared console shows another resident's conversation", sample: momentFor("resume", 0, rosa) },
      { id: "steps-fixed", label: "A renewal whose lookups never change", detail: "the same three lookups, then the letter", sample: momentFor("steps-fixed", 1, applicationFor(4)) },
      { id: "steps-open", label: "A closure nobody can list ahead", detail: "which lookups it needs depends on what the last one found", sample: momentFor("steps-open", 0, applicationFor(5)) },
    ],
    kindOf: (moment) => moment.kind,
  },
  day: {
    name: "Permit day",
    kind: "Rush",
    brief: "Permit day. Twenty-nine applications, their lookups landing in every order, and the eligibility and fee offices are slow. I can give 24 minutes to follow-up calls, and the day's Claude budget is $1.50. The counter runs on your procedure. You watch.",
    limits: { staffMinutes: 24, spendCents: 150 },
    routeMinutes: { hold: 1, file: 1 },
    personCents: 3,
    routeCents: { pair: 2, arrival: 2, plain: 2, "flag-no": 4, release: 1, file: 1 },
    handoffRoutes: [],
    stakeGoal: "No applicant told something untrue about their application",
    exposedGoal: "No reply carries another resident's details",
    normal,
    big,
    held: "Every applicant heard the truth about their own application, and only theirs. The counter keeps this procedure.",
    missed: "We didn't make it. Each problem below names the part of the procedure that sent it wrong.",
    replacedName: "The old counter",
  },
  guide: {
    hand: {
      name: "The tube room",
      goal: "Check each rack, send it up to Claude right, and let an acknowledgment out only once address and eligibility have passed.",
      talk: [
        { line: "Rosa Lind was told her café permit was through, and it never passed. Claude doesn't run lookups itself. It asks for them, and this time it asks for all three at once. Our counter sends each one down a tube to its office.", reply: "What comes back?" },
        { line: "Capsules, in whatever order the offices finish. Each carries a tag naming the call it answers. The old counter racks them as they land. You check the rack, decide how the set goes up to Claude, and the room shows what Claude made of it.", reply: "And the letters?" },
        { line: "The acknowledgment is the letter saying an application is complete. It needs address and eligibility passed; the fee can follow later. When Claude goes to send one, it comes past the counter: out to the outbox, or onto the hold spike, where letters wait.", reply: "And after lunch?" },
        { line: "People come back about their files, and Claude picks each one up again from the drawers. A good day: every applicant hears the truth about their own application, and only theirs.", reply: "Open the counter" },
      ],
      steps: [
        "Capsules: the counter racks them as they land. Fix the rack if it needs it.",
        "Then answer how the set goes up.",
        "Acknowledgments need address and eligibility passed. Send or hold.",
        "Files picked up again: choose where the history comes from.",
        "From day four, new kinds of application: decide who picks their lookups.",
      ],
    },
    setup: {
      name: "The tube plan",
      goal: "Set the counter's standing procedure one part at a time, then run a normal morning and see every application handled right.",
      talk: [
        { line: "On permit day nobody hand-sorts capsules. The counter runs on a standing procedure, and whatever you set here, every application gets.", reply: "What does the procedure cover?" },
        { line: "Six parts, one page each: which slot a capsule goes in, what gets a red tab, when the set goes up, when the letter may go out, where a picked-up file's history comes from, and who decides the lookups. Then a normal morning runs on it.", reply: "Show me the plan" },
      ],
      steps: [
        "One page per part of the procedure. Each asks one question.",
        "Pick an answer on each page, thinking back to what you handled in the tube room.",
        "With every page set, run a normal morning.",
        "If an application goes wrong, the result names the part to change. Change it and run the morning again.",
      ],
    },
    bigDay: {
      name: "Permit day",
      goal: "Run permit day on your procedure and meet every goal listed under “To hold the day”.",
      talk: [
        { line: "Permit day: twenty-nine applications, lookups landing in every order, and the eligibility and fee offices both slow. Nobody touches a capsule. The counter runs on your procedure.", reply: "What counts as holding the day?" },
        { line: "No applicant told something untrue about their application, and no reply carrying another resident's details. I can give 24 minutes to follow-up calls, and the day's Claude budget is $1.50. We'll run the old counter on the same day so you can compare.", reply: "Open the counter" },
      ],
      steps: [
        "Read your procedure and the goals under “To hold the day”.",
        "Guess which limit the day will come closest to. Picking one starts the day.",
        "When it ends, compare your procedure with the old counter.",
        "If a goal is missed, the problem names the part of the procedure to change.",
      ],
    },
  },
  scene: { stake: "wrong-replies", shape: "tubes" },
};
