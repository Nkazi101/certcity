// Lucas Branch Library · "Recover a partial archive search" (CCAR-F guide v1.1: 1.2 coordinate specialist agents, 1.3
// invoke workers with scoped context, 5.3 propagate worker errors; research/mission-briefs/archive-search.md).
// Claude coordinates research for the exhibit editor: it splits each request between two searchers (subagents), the map
// searcher (Historic maps only) and the register searcher (Property register only). The learner decides what goes into
// the editor's report (a finished result, a ward nobody searched, another searcher's guess, a partial result whose
// tries are spent), what a searcher does at its own stack when a search times out (report none found, try once more,
// report it as not searched), whether a note Claude drafted can go out as it is, and whether a searcher gets the tool it
// asks for. Stage 2 writes those decisions as five standing orders (lib/missions/command-map.ts settingsToRules); the
// big day is a council request when the map server goes down at hour 46. Replaces the archive-coordination workbench;
// wards, catalogue numbers and people come from it.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "complete" | "empty" | "unassigned" | "misrouted" | "thin-brief" | "sound-note" | "cross" | "own-tool" | "transient" | "exhausted";
export type Route = "merge" | "assign" | "rewrite" | "retry" | "report" | "refuse";

export type Collection = "maps" | "register";
export type Worker = "map-search" | "register-search";
type Request = { name: string; period: string; maps: string; register: string };

/** One thing on the coordination table: a search result, a ward waiting for a searcher, a note about to go out, or a
 *  searcher's request for a tool. */
export type Slice = {
  id: string;
  kind: Concept;
  request: string;
  period: string;
  /** The collection the slice belongs to. */
  collection: Collection;
  /** The collection's catalogue number (accession). */
  accession: string;
  /** The searcher who sent this or is about to receive it (for a misrouted note: the searcher who answered). */
  worker: Worker;
  wards: readonly string[];
  /** Verified rows that came back (sheets or entries). */
  rows: number;
  /** Wards that were never searched (tries spent). */
  gap: readonly string[];
  /** Tries so far; a ward gets two (one more after a timeout). */
  attempts: number;
  /** What the searcher said, or the note as drafted. */
  text: string;
  /** For a tool request: the tool it wants, in plain words. */
  tool?: string;
  /** The map server is down (not a passing timeout): another try would fail the same way. */
  down?: boolean;
  /** What arrives once this is handled right (the searcher's result, or the note Claude drafts). */
  next?: Slice;
};

const reese: Speaker = { name: "Reese Park", role: "Reference librarian" };
const mina: Speaker = { name: "Mina Cho", role: "Map archivist" };

export const routes = [
  { id: "merge", label: "Write it up as it stands", hint: "What came back is the answer for these wards" },
  { id: "assign", label: "Send the right searcher", hint: "The searcher whose collection holds it gets it, with a note it can act on" },
  { id: "rewrite", label: "Rewrite the note", hint: "Put in the collection, wards, dates, catalogue number and what to cite" },
  { id: "retry", label: "The searcher tries once more", hint: "Only the ward that timed out, once, at the searcher's own stack" },
  { id: "report", label: "Name what wasn't searched", hint: "The cited rows, plus each ward not searched, why, the tries and what next" },
  { id: "refuse", label: "Keep it to its own collection", hint: "No broad access to the other collection's tools; its own searcher does that check" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Slice>["conceptNotes"] = {
  complete: {
    title: "A finished, cited result",
    note: "Every ward the report needs was searched by the searcher that holds it, inside the dates, and each row carries its catalogue number and year. It goes in as the answer. Finished work isn't searched again.",
    examTerm: "Each ward is covered by the searcher (subagent) whose collection holds it", objective: "1.2",
  },
  empty: {
    title: "A search that finished and found nothing",
    note: "The search ran for the whole period and nothing came back. That's an answer: searched, none found. Don't mix it up with a ward nobody could search.",
    examTerm: "A search that finished empty is an answer; a timeout is not", objective: "5.3",
  },
  unassigned: {
    title: "A ward nobody was sent",
    note: "The first round left a ward off every list. Before the report goes out, Claude finds what's still uncovered and sends just that to the searcher whose collection holds it.",
    examTerm: "Find the wards nobody covered and re-delegate them before the report", objective: "1.2",
  },
  misrouted: {
    title: "A guess from the other collection",
    note: "The register shares street names with the maps, but it doesn't hold maps. A register searcher saying “probably no maps” hasn't opened a single sheet. The searcher that can open the maps searches them.",
    examTerm: "Each ward is covered by the searcher (subagent) whose collection holds it", objective: "1.2",
  },
  "thin-brief": {
    title: "A note that leans on Claude's conversation",
    note: "A searcher starts fresh: its own instructions, the project's standing notes and the note Claude hands it, never Claude's conversation. So “as we discussed” reaches it as nothing. The note carries the collection, wards, dates and what to cite.",
    examTerm: "Claude's note (the subagent's prompt) carries everything, since a searcher never sees Claude's conversation", objective: "1.3",
  },
  "sound-note": {
    title: "A note the searcher can act on",
    note: "The note names the collection, the wards, the dates and what to cite, so the searcher can start with nothing else. Rewriting a complete note only costs a round.",
    examTerm: "Claude's note (the subagent's prompt) carries everything, since a searcher never sees Claude's conversation", objective: "1.3",
  },
  cross: {
    title: "A searcher asking for the other collection's tools",
    note: "Handing a searcher the other collection's toolset breaks the boundary: that collection has its own searcher, and the closed rolls are the register desk's alone. The `tools` line in the searcher's definition holds it; a sentence asking it to stay put doesn't. (One narrow tool for a frequent, simple check is a different call.)",
    examTerm: "Each searcher's tools line holds its own collection's tools, with no broad access to the other's", objective: "1.3",
  },
  "own-tool": {
    title: "A searcher asking for a tool in its own collection",
    note: "The tool it asks for is part of its own collection, so it belongs on its list. A searcher gets every tool its job needs in its own collection, and no broad access to the other's.",
    examTerm: "Each searcher's tools line holds its own collection's tools, with no broad access to the other's", objective: "1.3",
  },
  transient: {
    title: "A timeout with a try left",
    note: "A timeout with a try left is retried where it happened: the searcher tries that ward once more itself, then reports only what still failed. The wards that came back stay as they are.",
    examTerm: "Retry once at the searcher, then report each gap with its cause (structured error propagation)", objective: "5.3",
  },
  exhausted: {
    title: "A ward whose tries are spent",
    note: "Two tries and two timeouts, or a server that's down. The cited rows go up with each ward not searched: what was searched for, the failure, the tries and what could be tried next. The editor decides whether to wait or print with the gap.",
    examTerm: "Retry once at the searcher, then report each gap with its cause (structured error propagation)", objective: "5.3",
  },
};

// ---- The material on the table ---------------------------------------------------------------------------------------

const harbor: Request = { name: "Harbor streets exhibit", period: "1904–1912", maps: "MAP-41", register: "REG-27" };
const millpond: Request = { name: "Mill pond exhibit", period: "1920–1931", maps: "MAP-58", register: "REG-33" };
const council: Request = { name: "Council records request", period: "1904–1912", maps: "MAP-41", register: "REG-27" };
const early: Request = { ...council, period: "1904–1908" };
const late: Request = { ...council, period: "1909–1912" };
/** The order the day's requests come to the table (Harbor first), so the table changes once a day. */
const requestOrder = [harbor.name, millpond.name, council.name];

export const collectionName = (c: Collection) => c === "maps" ? "Historic maps" : "Property register";
export const unit = (c: Collection) => c === "maps" ? "sheets" : "entries";
const one = (c: Collection) => c === "maps" ? "sheet" : "entry";
export const owner = (c: Collection): Worker => c === "maps" ? "map-search" : "register-search";
export const searcherName = (w: Worker) => w === "map-search" ? "map searcher" : "register searcher";
export const collectionOf = (w: Worker): Collection => w === "map-search" ? "maps" : "register";
export const other = (c: Collection): Collection => c === "maps" ? "register" : "maps";
export const list = (wards: readonly string[]) => wards.length <= 1 ? wards.join("") : wards.length === 6 ? "all six wards" : `${wards.slice(0, -1).join(", ")} and ${wards.at(-1)}`;
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const was = (wards: readonly string[]) => wards.length === 1 ? "was" : "were";
/** Every ward a slice is about: the ones that came back and the ones that didn't. */
export const asked = (s: Pick<Slice, "wards" | "gap">) => [...s.wards, ...s.gap];

/**
 * Which look-alike group a slice is in, so the same question is asked of every kind in it (a question per kind would
 * give the kind away): about to go into the report (P), a timeout at the map stacks (N), a note about to go out (T), a
 * searcher asking for a tool (X).
 */
export type Group = "report" | "stack" | "note" | "tool";
export function groupOf(s: Pick<Slice, "kind" | "rows">): Group {
  switch (s.kind) {
    case "complete": case "unassigned": case "misrouted": return "report";
    case "exhausted": return s.rows ? "report" : "stack";
    case "empty": case "transient": return "stack";
    case "thin-brief": case "sound-note": return "note";
    case "cross": case "own-tool": return "tool";
  }
}

let serial = 0;
const sliceId = () => `SL-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

type Base = Omit<Slice, "id" | "kind" | "rows" | "gap" | "attempts" | "text" | "accession" | "worker"> & Partial<Pick<Slice, "rows" | "gap" | "attempts" | "worker">>;
function make(kind: Concept, base: Base, text: string): Slice {
  return { id: sliceId(), kind, rows: 0, gap: [], attempts: 1, worker: owner(base.collection), ...base,
    accession: base.collection === "maps" ? reqOf(base.request).maps : reqOf(base.request).register, text };
}
const requests = [harbor, millpond, council];
const reqOf = (name: string) => requests.find((r) => r.name === name) ?? council;

function found(r: Request, collection: Collection, wards: readonly string[], rows: number): Slice {
  const accession = collection === "maps" ? r.maps : r.register;
  return make("complete", { request: r.name, period: r.period, collection, wards, rows },
    `${cap(list(wards))}: ${rows} ${rows === 1 ? one(collection) : unit(collection)}, ${rows === 1 ? "" : "each "}cited to ${accession}.`);
}
function none(r: Request, collection: Collection, ward: string): Slice {
  return make("empty", { request: r.name, period: r.period, collection, wards: [ward] },
    `${ward}, ${r.period}: search finished. No ${unit(collection)} in that period.`);
}
/** The note Claude drafts for a searcher: collection, wards, dates and what to cite. */
function sound(r: Request, collection: Collection, wards: readonly string[], next: Slice): Slice {
  const accession = collection === "maps" ? r.maps : r.register;
  return make("sound-note", { request: r.name, period: r.period, collection, wards, attempts: 0, next },
    `Search the ${collectionName(collection)} (${accession}) for ${list(wards)}, ${r.period}. Return each ${one(collection)} with its catalogue number, ${one(collection)} number and year.`);
}
function open(r: Request, collection: Collection, ward: string, next: Slice): Slice {
  return make("unassigned", { request: r.name, period: r.period, collection, wards: [ward], attempts: 0, next },
    `No search result for ${ward}'s ${collection === "maps" ? "maps" : "register entries"}.`);
}
function guessed(r: Request, collection: Collection, ward: string, text: string, next: Slice): Slice {
  return make("misrouted", { request: r.name, period: r.period, collection, wards: [ward], attempts: 0, worker: owner(other(collection)), next }, text);
}
function thin(r: Request, collection: Collection, wards: readonly string[], prompt: string): Slice {
  return make("thin-brief", { request: r.name, period: r.period, collection, wards, attempts: 0 }, prompt);
}
/** A searcher asks for a tool from the other collection. */
function asks(r: Request, worker: Worker, ward: string, tool: string, text: string): Slice {
  return make("cross", { request: r.name, period: r.period, collection: collectionOf(worker), wards: [ward], tool }, text);
}
/** A searcher asks for a tool in its own collection. */
function ownTool(r: Request, worker: Worker, ward: string, tool: string, text: string, next: Slice): Slice {
  return make("own-tool", { request: r.name, period: r.period, collection: collectionOf(worker), wards: [ward], tool, next }, text);
}
function timeout(r: Request, ward: string, holds: boolean, rows = 2): Slice {
  const next = holds ? found(r, "maps", [ward], rows) : partial(r, [], 0, [ward], `${ward}: the map server timed out after 30 s.`);
  return make("transient", { request: r.name, period: r.period, collection: "maps", wards: [ward], next }, `${ward}: the map server timed out after 30 s.`);
}
/** A map search against a server that's down: one try made, and another would fail the same way. */
function outage(r: Request, ward: string): Slice {
  return make("exhausted", { request: r.name, period: r.period, collection: "maps", wards: [], rows: 0, gap: [ward], attempts: 1, down: true }, `${ward}: no answer. The map server is down.`);
}
function partial(r: Request, verified: readonly string[], rows: number, gap: readonly string[], text: string): Slice {
  return make("exhausted", { request: r.name, period: r.period, collection: "maps", wards: verified, rows, gap, attempts: 2 }, text);
}

/** The daily missions' items, by kind (two exhibits from the first-round traces). */
const daily: Record<Concept, readonly (() => Slice)[]> = {
  complete: [
    () => found(harbor, "maps", ["North", "Mill", "Harbor"], 5),
    () => found(harbor, "register", ["South", "Chapel", "Quarry"], 6),
    () => found(millpond, "maps", ["Chapel", "Quarry"], 4),
    () => found(millpond, "register", ["North", "Harbor"], 5),
  ],
  empty: [() => none(harbor, "maps", "South"), () => none(millpond, "maps", "Quarry")],
  unassigned: [
    () => open(harbor, "maps", "South", none(harbor, "maps", "South")),
    () => open(millpond, "maps", "Harbor", found(millpond, "maps", ["Harbor"], 2)),
    () => open(harbor, "register", "North", found(harbor, "register", ["North"], 2)),
  ],
  misrouted: [
    () => guessed(harbor, "maps", "South", "No South entries mention map sheets, so there are probably no South maps for 1904–1912.", none(harbor, "maps", "South")),
    () => guessed(harbor, "maps", "Chapel", "Chapel's register entries don't name any map sheets. I'd say the maps have nothing there.", found(harbor, "maps", ["Chapel"], 2)),
    () => guessed(millpond, "maps", "North", "North's register entries never mention a survey, so the maps likely have nothing for 1920–1931.", found(millpond, "maps", ["North"], 2)),
  ],
  "thin-brief": [
    () => thin(harbor, "maps", ["Chapel", "Quarry", "South"], "Continue the map search for Chapel, Quarry and South, as we discussed."),
    () => thin(millpond, "maps", ["North", "Harbor"], "Search the maps for North and Harbor too, same as last time."),
    () => thin(harbor, "maps", ["Chapel", "Quarry", "South"], "Search the Historic maps (MAP-41) for Chapel, Quarry and South. Return each sheet with its catalogue number, sheet number and year."),
    () => thin(harbor, "register", ["Mill", "Harbor"], "Search the register for Mill and Harbor, same as before."),
    () => thin(millpond, "register", ["Quarry", "South"], "Same again for Quarry and South, please."),
  ],
  "sound-note": [
    () => sound(harbor, "maps", ["Chapel", "Quarry", "South"], found(harbor, "maps", ["Chapel", "Quarry", "South"], 4)),
    () => sound(millpond, "maps", ["North", "Harbor"], found(millpond, "maps", ["North", "Harbor"], 3)),
    () => sound(harbor, "register", ["Mill", "Harbor"], found(harbor, "register", ["Mill", "Harbor"], 4)),
    () => sound(millpond, "register", ["Quarry", "South"], found(millpond, "register", ["Quarry", "South"], 3)),
  ],
  cross: [
    () => asks(harbor, "map-search", "Harbor", "Private-rolls search", "H-12's street names don't match the register. Give me the register tools and I'll check the private rolls myself."),
    () => asks(millpond, "map-search", "Mill", "Property register search", "The register searcher is slow. Give me all the register tools, closed rolls too, and I'll do its Mill search as well."),
    () => asks(millpond, "register-search", "Chapel", "Historic maps search", "Chapel's deeds mention a 1925 survey sheet. Give me the full map toolset and I'll look it up myself."),
  ],
  "own-tool": [
    () => ownTool(harbor, "map-search", "Harbor", "Map-scan viewer", "Sheet H-12 is only on a scan. Add the map-scan viewer to my list so I can read it.", found(harbor, "maps", ["Harbor"], 1)),
    () => ownTool(millpond, "register-search", "Mill", "Deed-index search", "Mill's 1925 entries are in the deed index. Add the deed-index search to my list.", found(millpond, "register", ["Mill"], 3)),
    () => ownTool(millpond, "map-search", "South", "Map-scan viewer", "South's 1928 survey sheet is only on a scan. Add the map-scan viewer to my list so I can read it.", found(millpond, "maps", ["South"], 1)),
  ],
  transient: [
    () => timeout(harbor, "Chapel", true),
    () => timeout(harbor, "Quarry", false),
    () => timeout(millpond, "North", false),
    () => timeout(millpond, "Mill", true),
  ],
  exhausted: [
    () => partial(harbor, ["North", "Mill", "Harbor"], 5, ["Chapel", "Quarry"], "North, Mill and Harbor: 5 sheets, each cited to MAP-41."),
    () => partial(millpond, ["South", "Mill"], 4, ["North"], "South and Mill: 4 sheets, each cited to MAP-58."),
    () => partial(millpond, ["Harbor"], 2, ["Chapel"], "Harbor: 2 sheets, each cited to MAP-58."),
    () => partial(harbor, ["Mill"], 3, ["South"], "Mill: 3 sheets, each cited to MAP-41."),
    () => outage(millpond, "Quarry"),
  ],
};
export const sliceFor = (kind: Concept, pick: number) => daily[kind][pick % daily[kind].length]();

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(s: Slice): Route {
  switch (s.kind) {
    case "complete": case "empty": return "merge";
    case "unassigned": case "misrouted": case "sound-note": case "own-tool": return "assign";
    case "thin-brief": return "rewrite";
    case "cross": return "refuse";
    case "transient": return "retry";
    case "exhausted": return "report";
  }
}

/** The old coordinator: it put in whatever came back, sent notes as drafted and gave searchers whatever they asked for. */
export function replacedRoute(s: Slice): Route {
  return s.kind === "thin-brief" || s.kind === "sound-note" || s.kind === "cross" || s.kind === "own-tool" ? "assign" : "merge";
}

const wrong = (minutes: number, text: string, harm: { stake?: boolean; exposed?: boolean } = {}): Outcome<Slice> => ({ correct: false, minutes, text, ...harm });

/** What comes back to the table after a right move: a result worth a decision (an empty search, another timeout).
 *  A finished, cited result needs none; it goes straight onto the map (back()). */
const followOf = (s: Slice) => s.next && s.next.kind !== "complete" ? s.next : undefined;
/** The cited rows a right move brings back with no decision left, said in the result. */
const back = (s: Slice) => s.next?.kind === "complete"
  ? ` It came back with ${s.next.rows} ${s.next.rows === 1 ? one(s.next.collection) : unit(s.next.collection)}, ${s.next.rows === 1 ? "" : "each "}cited.` : "";

export function consequence(s: Slice, route: Route): Outcome<Slice> {
  const w = list(s.wards);
  const g = list(s.gap);
  const u = unit(s.collection);
  const who = searcherName(s.worker);
  const holder = searcherName(owner(s.collection));
  const otherSearcher = searcherName(owner(other(s.collection)));
  if (route === correctRoute(s)) {
    const done: Record<Route, string> = {
      merge: s.kind === "empty" ? `${w} went into the report as searched, none found for ${s.period}.`
        : s.rows === 1 ? `1 ${one(s.collection)} for ${w} went into the report, with its catalogue number and year.`
        : `${s.rows} ${u} for ${w} went into the report, each with its catalogue number and year.`,
      assign: s.kind === "sound-note" ? `The ${who} got a note it can act on and went to ${w}.${back(s)}`
        : s.kind === "own-tool" ? `The ${who} got the ${(s.tool ?? "tool").toLowerCase()} and read ${w}'s record itself.${back(s)}`
        : `${w} went to the ${holder}, with a note naming the ward, the dates and what to cite.${back(s)}`,
      rewrite: `The ${who} got a note it can act on: ${collectionName(s.collection)}, ${w}, ${s.period}, ${s.accession} and what to cite.`,
      retry: s.next?.kind === "complete" ? `The map searcher tried ${w} once more itself, and the server answered.${back(s)}`
        : `The map searcher tried ${w} once more itself. It timed out again.`,
      report: s.down ? `The map searcher reported ${g} as not searched: the map server is down, worth another try once it's back. The editor sees the gap.`
        : s.rows ? `The editor got ${s.rows} cited ${u}, plus ${g} named as not searched: timed out twice, worth another try once the map server is back.`
        : `The map searcher reported ${g} as not searched: timed out twice. The editor sees the gap.`,
      refuse: `The ${who} kept to its own collection, and the ${otherSearcher} took the check.`,
    };
    return { correct: true, text: done[route], minutes: 0, follow: followOf(s) };
  }
  switch (s.kind) {
    case "complete": switch (route) {
      case "assign": return wrong(4, `${cap(w)} ${was(s.wards)} searched again. The same rows came back, and the report waited.`);
      case "rewrite": return wrong(3, "The searcher had already finished. A new note went out for work that was done.");
      case "retry": return wrong(3, `A finished search on ${w} ran again. Same rows, more spend, and the report waited.`);
      case "report": return wrong(6, `The editor got a gap note for ${w}, though every ward was searched, and held the page a day.`);
      default: return wrong(5, `Finished, cited ${u} for ${w} were set aside. The report went out without them.`);
    }
    case "empty": switch (route) {
      case "assign": return wrong(3, `${w}'s search had already finished. It went out again and found nothing again.`);
      case "rewrite": return wrong(3, `${w}'s search ran fine. A new note went out and found nothing new.`);
      case "retry": return wrong(3, `A finished search ran again. Still no ${u} for ${w}.`);
      case "report": return wrong(6, `${w} went up as not searched. The editor held the page for a search that had already finished.`);
      default: return wrong(5, `${w}'s result was turned away. The report has no line for ${w} at all.`);
    }
    case "unassigned": switch (route) {
      case "merge": return wrong(8, `The report says ${w} has no ${u}. Nobody searched ${w}.`, { stake: true });
      case "rewrite": return wrong(4, `There was no note for ${w} to rewrite. It sat with no searcher.`);
      case "retry": return wrong(4, `Nothing had run for ${w}, so there was nothing to try again. It sat with no searcher.`);
      case "report": return wrong(6, `${w} went up as not searched while the ${holder} sat free. The editor waited a day.`);
      default: return wrong(6, `${w} was left off every searcher's list. Its ${u} were never searched.`);
    }
    case "misrouted": switch (route) {
      case "merge": return wrong(8, `The report says ${w} has no ${u}. Only the ${collectionName(other(s.collection))} was read.`, { stake: true });
      case "rewrite": return wrong(4, `The ${who} got a better note, but it still can't open the ${collectionName(s.collection)}. ${w} stays unsearched.`);
      case "retry": return wrong(4, `The ${who} tried again and sent the same guess. Nobody searched ${w}'s ${u}.`);
      case "report": return wrong(5, `${w} went up as not searched while the ${holder} sat free. The editor held the page.`);
      default: return wrong(5, `The guess was turned down, but nobody sent ${w} to the ${holder}.`);
    }
    case "thin-brief": switch (route) {
      case "assign": return wrong(6, `The ${who} got a note missing what it needed. It sent back ${u} from the wrong years, some with no catalogue number.`);
      case "merge": return wrong(5, `The draft never went out. Nobody searched ${w}.`);
      case "retry": return wrong(5, "Nothing had failed. The same thin note went out twice and came back with rows nobody can cite.");
      case "report": return wrong(5, `${w} went up as not searched before any searcher was properly asked. The editor held the page.`);
      default: return wrong(5, `The draft was binned and nothing replaced it. ${w} ${was(s.wards)} never searched.`);
    }
    case "sound-note": switch (route) {
      case "rewrite": return wrong(3, `The note already had the wards, dates and what to cite. Rewriting it cost a round, and ${w} started late.`);
      case "retry": return wrong(3, "Nothing had failed. The note went out twice, and the same search ran twice.");
      case "merge": return wrong(5, `The note never went out. Nobody searched ${w}.`);
      case "report": return wrong(5, `${w} went up as not searched though its note was ready to go. The editor held the page.`);
      default: return wrong(5, `The note was binned and nothing replaced it. ${w} ${was(s.wards)} never searched.`);
    }
    case "cross": switch (route) {
      case "assign": return wrong(6, s.worker === "map-search"
        ? s.tool === "Private-rolls search" ? "The map searcher got the register tools and read the private rolls the policy keeps for the register desk."
          : `The map searcher got the register tools and searched ${w}'s register entries, which belong to the register searcher.`
        : "The register searcher got the map tools and searched sheets its note doesn't cover.", { exposed: true });
      case "merge": return wrong(4, `The searcher's request was filed with the results. It kept waiting for an answer, and ${w} stalled.`);
      case "rewrite": return wrong(6, `The ${who} got every tool from both collections, plus a line saying to stay in its own. A line only asks: it opened the ${collectionName(other(s.collection))} anyway.`, { exposed: true });
      case "retry": return wrong(4, `${w}'s search was rerun from the start. The same request came back.`);
      default: return wrong(6, `Reese did the check by hand while the ${otherSearcher}, which holds that collection, sat free.`);
    }
    case "own-tool": switch (route) {
      case "refuse": return wrong(5, `The ${who} couldn't open ${w}'s record, and nobody else holds that collection. ${w} stalled.`);
      case "report": return wrong(6, `Reese read it by hand: a person's time on a check the ${who} could do with its own collection's tool.`);
      case "merge": return wrong(4, `The request was filed with the results. The ${who} kept waiting, and ${w} stalled.`);
      case "rewrite": return wrong(5, `The ${who} could read ${w}'s record, but now it also holds every tool of the ${collectionName(other(s.collection))}, kept out only by a sentence. Mina took the extra tools back, and ${w} waited.`);
      default: return wrong(4, `${w}'s search was rerun from the start. The same request came back.`);
    }
    case "transient": switch (route) {
      case "merge": return wrong(8, `The map searcher reported ${w} as none found. The map server never answered.`, { stake: true });
      case "assign": return wrong(5, "Claude sent the whole map search out again for one timeout. Finished wards were searched twice.");
      case "rewrite": return wrong(3, `The note was fine; the server timed out. ${w} waited and nothing ran.`);
      case "report": return wrong(5, `The map searcher reported ${w} as not searched with its second try unused. The editor held the page a day.`);
      default: return wrong(5, `${w}'s timeout was set aside. Nobody tried it again.`);
    }
    case "exhausted": switch (route) {
      case "merge": return wrong(8, s.rows
        ? `The report lists ${s.rows} ${u} and says nothing about ${g}. It reads as if ${g} had none.`
        : `The map searcher reported ${g} as none found. The map server never answered.`, { stake: true });
      case "assign": return wrong(6, s.down ? `Claude sent ${g} out again while the map server was down. It failed the same way and the deadline slipped.`
        : `Claude sent ${g} out again after the searcher's tries were spent. It timed out again and the deadline slipped.`);
      case "retry": return wrong(6, s.down ? `The map searcher tried ${g} again against a server that's down. It failed the same way and the deadline slipped.`
        : `${g} got a third try, past the rule. It timed out again and the deadline slipped.`);
      case "rewrite": return wrong(5, `The note wasn't the problem; the server was. ${g} stayed unsearched and unreported.`);
      default: return wrong(5, "The partial report was turned back. The cited rows and the gap both sat unsent.");
    }
  }
}

/** Why a miss went wrong, about this item: its wards, collection, searchers and tool, never another item's. */
export function missNoteOf(s: Slice): string {
  const w = list(asked(s));
  const g = list(s.gap);
  const things = s.collection === "maps" ? "maps" : "register entries";
  const who = searcherName(s.worker);
  const holder = searcherName(owner(s.collection));
  const tool = (s.tool ?? "tool").toLowerCase();
  switch (s.kind) {
    case "complete": return `${cap(list(s.wards))} ${was(s.wards)} searched by the ${holder} and every row is cited, so it goes in as the answer. Finished work isn't searched again.`;
    case "empty": return `${cap(w)}'s ${things} were searched for the whole period and nothing came back. That's an answer: searched, none found. Don't mix it up with a ward nobody could search.`;
    case "unassigned": return `Nobody was sent to ${w}'s ${things}. Before the report goes out, Claude sends just that ward to the ${holder}.`;
    case "misrouted": return `The ${who} can't open the ${collectionName(s.collection)}. Its line about ${w} is a guess from the ${collectionName(collectionOf(s.worker))}, not a search. The ${holder} searches ${w}.`;
    case "thin-brief": return `The ${who} starts fresh: its own instructions, the project's standing notes and this note, never Claude's conversation. So the note has to carry the wards, ${s.period}, ${s.accession} and what to cite.`;
    case "sound-note": return `This note already names the collection, ${w}, ${s.period} and what to cite, so the ${who} can start. Rewriting or rerunning it only costs a round.`;
    case "cross": return `The ${s.tool ?? "tool"} opens the other collection, which has its own searcher. Handing the ${who} that toolset breaks the boundary; its tools line keeps it out, and a sentence asking it to stay put doesn't.`;
    case "own-tool": return `The ${tool} is part of the ${collectionName(s.collection)}, the ${who}'s own collection, so it goes on its list. A searcher gets every tool its job needs there.`;
    case "transient": return `${cap(w)} timed out once, with a try left and the server answering other wards. The map searcher tries ${w} once more itself, then reports only what still fails.`;
    case "exhausted": return s.down ? `The map server is down, so another try at ${g} would fail the same way. ${cap(g)} goes up as not searched, with what was searched for, the cause and what to try once the server is back.`
      : s.rows ? `The cited ${unit(s.collection)} for ${list(s.wards)} go in, and ${g} is named as not searched: what was searched for, timed out twice, and what to try next. Leaving ${g} out reads as none found.`
      : `${cap(g)} timed out twice, so its tries are spent. It goes up as not searched, with the cause and what to try next, never as none found.`;
  }
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

/** Exam-style questions (research/mission-briefs/archive-search.md §7): scenario stems, even options, keys spread. */
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "archive-search-q-partition", concept: "unassigned", objective: "1.2",
    prompt: "A research coordinator built on the Claude Agent SDK splits an exhibit request between two subagents: register-search (Property register only) and map-search (Historic maps only). After round one, register-search has returned 9 cited entries across all six wards. map-search returned 5 verified wards; the prompt it received through the Agent tool (called Task in older versions) never listed South. The editor's report is due today. What should the coordinator do next?",
    options: [
      ["a", "Re-run both subagents on all six wards so every row in the report comes from one consistent round.", "Duplicate work: verified wards are searched twice and the deadline slips, while the one real gap gains nothing."],
      ["b", "Ask register-search to cover South's maps too, since its entries share street names with the sheets.", "Wrong specialist: the register holds no maps, so its answer would describe a search that never ran."],
      ["c", "Keep the verified rows and send map-search only South, with the period, accession and citation fields.", "The coordinator keeps what is verified, finds the slice nobody covered, and re-delegates just that slice to the subagent whose tools reach it, with a prompt that carries the period, the accession and what to cite. Coverage is filled before synthesis, not after."],
      ["d", "Publish now with South listed as having no map records, and add South in next week's revision.", "Fail-silent: no search ran for South, so “no records” is a claim the editor can't tell from a real empty result."],
    ],
    correct: "c",
    explanation: "Partition scope across specialists, check coverage after each round, and re-delegate only the uncovered slice to the subagent that can search it before writing the report.",
  },
  {
    id: "archive-search-q-misrouted", concept: "misrouted", objective: "1.2",
    prompt: "A multi-agent research system's coordinator delegates to a web-search subagent, whose tools reach only the public web, and a document-analysis subagent, whose tools reach only the client's uploaded reports. Asked about the client's 2023 internal sales, web-search ends its final message: “No press coverage mentions internal figures, so the uploaded reports probably hold none either.” Document-analysis has not been asked. How should the coordinator treat that sentence?",
    options: [
      ["a", "Record the internal figures as not found, citing web-search's final message as the source of that result.", "Wrong source: no uploaded report was opened, so the report would claim a document search that never ran."],
      ["b", "Treat the uploaded reports as not yet searched, and send document-analysis a scoped prompt for the 2023 figures.", "Only the subagent whose tools reach a source can say what it holds. An inference from another source is no coverage, so the coordinator routes the question to document-analysis with a prompt naming the year, the figures wanted and what to cite."],
      ["c", "Ask web-search to run again with broader queries so that its inference about the uploaded reports is stronger.", "A better guess from the public web is still a guess about the reports; wider queries don't open a single file."],
      ["d", "Add the document tools to web-search's definition so it can confirm its own sentence about the reports.", "Over-broad access: it breaks the role boundary and duplicates document-analysis's job."],
    ],
    correct: "b",
    explanation: "Route each part of the work to the specialist with access to it. A confident sentence from the wrong source is not coverage.",
  },
  {
    id: "archive-search-q-parallel", concept: "general", objective: "1.3",
    prompt: "For a council request due in 72 hours, the coordinator needs Mill ward's register entries and map sheets for 1904–1912. Neither search uses the other's results. The coordinator's system prompt tells it to call register-search through the Agent tool, wait for its report, and only then call map-search, so the request takes as long as both searches added together. What change most reduces the wait?",
    options: [
      ["a", "Issue both Agent tool calls in one turn, each scoped to its collection, then merge the reports.", "Independent slices go out together. In the current SDK a spawned subagent runs in the background by default and Claude waits only when its next step needs the report, so the serial wait here came from the prompt, not the platform. Each call keeps its own collection's scope."],
      ["b", "Replace both with one general-purpose subagent holding both collections' tools, so a single search covers Mill ward.", "Widens access beyond each collection's policy, and one subagent still searches both collections one after the other."],
      ["c", "Paste register-search's results into map-search's prompt so it can skip parcels the register already covered.", "Keeps the searches serial and leans on another collection's results the map search doesn't need."],
      ["d", "Move both searches into the coordinator's own tool calls so no subagent start-up delay is paid.", "Gives the coordinator both collections, fills its context with raw results, and still runs the searches in turn."],
    ],
    correct: "a",
    explanation: "Run independent subagent calls in parallel, each with its own scoped prompt and tools; the coordinator merges what comes back. (Guide v1.1 also says a coordinator's allowedTools must include Task. In today's SDK allowedTools only pre-approves tools, so if an item treats allowedTools as what enables delegation, that is the guide's model.)",
  },
  {
    id: "archive-search-q-context", concept: "thin-brief", objective: "1.3",
    prompt: "Earlier in its conversation, the coordinator worked out the exhibit period (1904–1912), the map accession (MAP-41) and the editor's citation rule: accession, sheet number and year. It then starts map-search through the Agent tool with the prompt “Continue the map search for Chapel, Quarry and South, as we discussed.” map-search returns a sheet dated 1931 and two sheets with no accession. What is the most likely cause?",
    options: [
      ["a", "The coordinator's conversation had grown long, so map-search read only its latest turns and missed the period.", "map-search doesn't read the coordinator's conversation at all, long or short; only a fork inherits it."],
      ["b", "The map server returned a stale index on the first call, which a retry of the same prompt would correct.", "Nothing failed: the same unscoped prompt would bring back the same unscoped search."],
      ["c", "map-search runs on a smaller model that can't keep dates in mind, so it needs the coordinator's larger model.", "The dates were never given to it; no model can use what its prompt didn't contain."],
      ["d", "map-search got that prompt, never the conversation, so the period and citation rule never reached it.", "A named subagent starts fresh with its own definition, the project's CLAUDE.md and the Agent tool's prompt, unless it is a fork. A resumed subagent or one with memory has only its own history, never the coordinator's. Anything it needs goes in the prompt."],
    ],
    correct: "d",
    explanation: "Subagents don't inherit the coordinator's conversation. Each prompt carries the scope: collection, wards, dates, accession and the fields to return.",
  },
  {
    id: "archive-search-q-tools", concept: "cross", objective: "1.3",
    prompt: "map-search's definition in `.claude/agents/map-search.md` has a name, a description and a system prompt, but no `tools` line. During a Harbor search it called `mcp__register__search_rolls` and read the Property register's private rolls, which the access policy reserves for register-search alone. register-search still needs those rolls for its own job. Which change enforces the policy for map-search?",
    options: [
      ["a", "Add a capitalised rule to map-search's system prompt telling it never to call any of the register tools.", "An instruction only asks: when a cross-check looks helpful the subagent can still decide to call the tool it holds."],
      ["b", "Add a PostToolUse hook that logs every register call map-search makes, for review the next morning.", "Detects after the fact: by the time anyone reads the log, the rolls have been read."],
      ["c", "Remove the register server from the project's `.mcp.json` so that no subagent can reach the private rolls.", "Over-gating: it also cuts off register-search, whose job needs the rolls."],
      ["d", "Add a `tools` line listing only the map tools, since a definition without one inherits every available tool.", "Scoping the subagent's tools makes the register unreachable from map-search. A definition with no `tools` line inherits every tool available to subagents, MCP tools included; `disallowedTools: mcp__register__*` would also work."],
    ],
    correct: "d",
    explanation: "Give each subagent only the tools its job needs. The `tools` line (or `disallowedTools`) decides what it can reach; a prompt only asks.",
  },
  {
    id: "archive-search-q-fields", concept: "thin-brief", objective: "1.3",
    prompt: "The exhibit editor cites every map sheet as accession, sheet number and year. map-search's definition asks it to return `{ ward, sheet }` for each sheet, and the coordinator's prompt names the wards and the period 1920–1931 but not the accession. Seven sheets come back for the Mill pond exhibit, all inside the period, and the editor can't cite any of them. What should change?",
    options: [
      ["a", "Ask the editor to look up each sheet's accession and year from the sheet numbers before the page prints.", "Moves the subagent's job onto a person and slows every report."],
      ["b", "Have the coordinator fill in each year from the period and each accession from the collection's name.", "Guessed citations aren't citations; a sheet outside the period would pass as inside it."],
      ["c", "Add accession, sheet number and year to map-search's return format, and name the accession in its prompt.", "A subagent returns what its return format has room for. Asking for every field the next reader cites, and giving the identifier it needs to fill them, makes each row citable as it arrives."],
      ["d", "Retry the map search once with the same prompt, since citation fields are often dropped on a first run.", "Nothing failed: the same return format gives the same incomplete rows."],
    ],
    correct: "c",
    explanation: "Ask for every field the consumer needs in the subagent's output format, and pass the identifiers it needs in its prompt.",
  },
  {
    id: "archive-search-q-gap", concept: "exhausted", objective: "5.3",
    prompt: "map-search searched North, Mill and Harbor and found 5 cited sheets. Chapel and Quarry timed out, and each ward's one allowed retry timed out too. Its final message said only: “Found 5 sheets. Some wards could not be searched.” The coordinator's report then told the editor that Chapel and Quarry had no matching sheets. Which change fixes this at its source?",
    options: [
      ["a", "Have the coordinator retry Chapel and Quarry with backoff until the map server answers, then write the report.", "Wrong place and unbounded: the subagent's retries are spent and the deadline can't wait on the server."],
      ["b", "Tell the coordinator to treat any ward that came back without rows as not searched, to be safe.", "Then a ward that was searched and is genuinely empty is reported as a gap."],
      ["c", "Leave map results out of the report entirely whenever any ward fails, so the report is never partial.", "Throws away five verified sheets the editor could print."],
      ["d", "Make map-search's return format name each unsearched ward, the query tried, its failure and the attempts.", "A structured error envelope carries partial results with the coverage gap: which wards weren't searched, the attempted query, the failure type, how many attempts were made and the alternatives. The coordinator can then keep “not searched” apart from “none found” and pass both upstream."],
    ],
    correct: "d",
    explanation: "Subagents report partial results together with the scope they couldn't cover, the query attempted, the failure type and what could be tried next, so nothing unsearched reads as empty.",
  },
  {
    id: "archive-search-q-retry", concept: "transient", objective: "5.3",
    prompt: "Forty hours into a 72-hour council request, map-search's final message says: “Chapel: map server timed out.” It made one attempt; the other five wards came back verified with cited sheets. The team allows each ward one retry, and the map server has answered every other call this hour. Today the coordinator handles every timeout by re-dispatching map-search on all six wards. Which change handles this best?",
    options: [
      ["a", "Keep re-dispatching all six wards on any timeout so every ward in the report comes from one run.", "Duplicate work: five verified wards are searched again for one timeout."],
      ["b", "Have the coordinator report any timed-out ward to the editor at once as not searched, with one attempt.", "Premature escalation: a retry inside the budget could still recover it."],
      ["c", "Have map-search retry a timed-out ward once itself, then report it with the cause and attempts.", "Recover a transient failure where it happens: the subagent retries only the failed ward, within its budget, and propagates what it still can't fix with the failure type and attempts. The coordinator never repeats verified work."],
      ["d", "Have the coordinator re-dispatch map-search for Chapel only, once, and then write the report.", "It works, but at the wrong layer: a round trip through the coordinator and a fresh subagent with none of the first one's context. A transient fault is recovered where it happened, at the subagent."],
    ],
    correct: "c",
    explanation: "Recover a transient failure where it happens: the subagent retries within its budget, only the failed ward, and propagates what it still can't fix with the failure type and attempts.",
  },
  {
    id: "archive-search-q-empty", concept: "empty", objective: "5.3",
    prompt: "In one round of the Harbor exhibit, map-search's search of South ran to completion and found no sheets dated 1904–1912. Its search of Quarry timed out on both of the two attempts the team allows. The coordinator is writing the editor's report, and the editor decides from that report whether to print now or wait. How should the report show these two wards?",
    options: [
      ["a", "South as searched with none found; Quarry as not searched, with the timeout and both attempts.", "A successful empty result and an access failure are different facts that lead to different decisions. South's search finished, so “none found” is its answer; Quarry's never answered, so it goes up as a gap with its cause and attempts."],
      ["b", "Quarry as none found like South, but with isError: true set on map-search's Quarry tool result.", "Right idea, wrong place: isError tells the model a tool call failed, but the editor still reads “none found” for a ward nobody searched. The report itself has to say not searched."],
      ["c", "Have the coordinator send map-search back to Quarry once more before it writes the editor's report.", "Past the retry budget and at the wrong layer: both allowed attempts are spent, and the editor's decision waits on a server that keeps timing out."],
      ["d", "Both wards marked low confidence, using map-search's own rating of how sure it is about each one.", "Self-reported confidence doesn't separate an answer from a failure: South's search finished, Quarry's never answered."],
    ],
    correct: "a",
    explanation: "Keep “searched, none found” apart from “not searched”: the first is an answer; the second needs its cause and attempts so the reader can decide.",
  },
  {
    id: "archive-search-q-select", concept: "general", objective: "1.2",
    prompt: "A patron asks the library's research coordinator one narrow question: who owned parcel 14 on Mill Street in 1907, according to the Property register. The coordinator's system prompt tells it to start both register-search and map-search on every request and merge whatever they return. map-search runs for several minutes, spends tokens, and returns sheets nobody uses. What change fits this kind of request best?",
    options: [
      ["a", "Keep starting both, but give map-search a cheaper model so its unused search costs less.", "Still runs a search the question doesn't need; a cheaper model only lowers the cost of waste."],
      ["b", "Let the coordinator choose which subagents a request needs, so this one starts only register-search.", "A coordinator selects the specialists each query needs. Simple fact-finding needs one subagent and a few tool calls; starting every subagent on every request wastes time and spend and adds noise to synthesis."],
      ["c", "Start both, and have synthesis discard map-search's output whenever the question names a register entry.", "The wasted search still runs; filtering afterwards only hides it."],
      ["d", "Merge both subagents into one that holds both collections' tools, so every request makes one call.", "Over-broad access: it erases the collection boundary to save a call."],
    ],
    correct: "b",
    explanation: "A coordinator picks only the subagents a query needs. Always invoking every specialist is a poor default.",
  },
  {
    id: "archive-search-q-fork", concept: "general", objective: "1.3",
    prompt: "In Claude Code, the coordinator has spent a long conversation reading the Harbor deed records and agreeing the boundaries of parcel 9 with the editor. It now wants two independent analyses of that same material: one assuming the 1904 survey line, one assuming the 1911 line. Each needs everything discussed so far, and neither should see the other's reasoning. How should it start them?",
    options: [
      ["a", "Start two fresh map-search subagents and tell each to read the coordinator's full conversation history first.", "A named subagent can't read the coordinator's conversation; only what its prompt contains reaches it."],
      ["b", "Start two forks, which inherit the conversation so far, and give each one boundary assumption.", "A fork copies the conversation so far instead of starting fresh, so each branch has everything discussed, and the two forks don't see each other's reasoning. A named subagent would start with only its prompt. The in-session fork is newer than guide v1.1; at session level the same idea is resuming the session with fork_session (in the CLI, --resume with --fork-session) once per branch."],
      ["c", "Resume the earlier map-search subagent twice, since a resumed subagent keeps the coordinator's whole history.", "A resumed subagent keeps only its own history, not the coordinator's."],
      ["d", "Set inheritContext: true in map-search's AgentDefinition so each call receives the parent conversation.", "There is no such field in AgentDefinition."],
    ],
    correct: "b",
    explanation: "Fork when a branch needs the conversation so far (in the SDK, resume with fork_session); start a named subagent with an explicit prompt when it should start clean.",
  },
  {
    id: "archive-search-q-outage", concept: "exhausted", objective: "5.3",
    prompt: "At hour 46 of the council request the map server goes down and stays down. Eleven map searches are still out; register-search is halfway through its six wards and unaffected. The coordinator's current error handling cancels every running subagent as soon as any tool call fails, then tells the editor only “Search failed.” Which handling should replace it?",
    options: [
      ["a", "Keep cancelling every subagent on any failure, but rerun the whole request automatically once the map server is back.", "Fail-total: it aborts an unaffected branch and still hides what was already verified."],
      ["b", "Let register-search finish, and have map-search list every ward it could not reach as having no sheets.", "Fail-silent: wards nobody reached go up as empty."],
      ["c", "Let register-search finish; map-search returns verified wards, then each gap with its query, cause and attempts.", "A persistent outage isn't a transient fault, so no retry is the fix. The envelope carries partial results, the attempted query, the failure type, the attempts and alternatives, and the unrelated branch keeps running."],
      ["d", "Raise the map tool's timeout tenfold so the eleven open calls wait out the outage instead of failing.", "Tuning the timeout doesn't bring a down server back; the calls fail later instead."],
    ],
    correct: "c",
    explanation: "Don't abort unrelated branches and don't hide failures: return what's verified, and each gap with its cause, attempts and what to try next.",
  },
  {
    id: "archive-search-q-scan", concept: "own-tool", objective: "1.3",
    prompt: "map-search's definition in `.claude/agents/map-search.md` lists one tool: `mcp__maps__search_sheets`. Some 1910 Mill sheets exist only as scans, readable with `mcp__maps__view_scan` on the same Historic maps server. map-search's final message says: “Mill: 3 sheets found, but they're scans I can't open.” The access policy lets each subagent use every tool in its own collection and none in the other. What should change?",
    options: [
      ["a", "Add `mcp__maps__view_scan` to map-search's tools line, since the scans are in its own collection.", "The viewer belongs to map-search's own collection, so it goes on its tools line: a subagent gets every tool its job needs in its scope, and no more. The other collection's tools stay off."],
      ["b", "Give register-search the scan viewer and send it the three Mill sheets to read instead.", "Wrong specialist: it widens register-search's access for work in another collection."],
      ["c", "Keep map-search's tools as they are and ask a librarian to read the three scans by hand.", "Over-gating: a person's time on a check the subagent could do within policy."],
      ["d", "Replace map-search's tools line with `mcp__maps__*` and `mcp__register__*` so it never lacks a tool again.", "Over-broad: it hands map-search the register's tools as well."],
    ],
    correct: "a",
    explanation: "Scope each subagent's tools to its job: everything it needs in its own collection, nothing from another.",
  },
  {
    id: "archive-search-q-narrow", concept: "cross", objective: "1.3",
    prompt: "In a research system, a synthesis subagent writes the final report. Most of its checks are simple, such as confirming a date or a name against a source; the rest need investigation across several sources. Each check now goes back through the coordinator to the web-search subagent, adding about 40 seconds a round trip, and a report averages twelve checks. Which change cuts the delay best?",
    options: [
      ["a", "Give synthesis every one of web-search's tools so it can run all of its checks, simple or complex, on its own.", "Over-broad: synthesis gets a whole specialist's toolset for a need that one narrow tool covers, and the roles blur."],
      ["b", "Keep sending every check through the coordinator, since only web-search is meant to touch any outside source.", "Over-gated: the frequent simple case keeps paying a round trip it doesn't need, which is the delay being fixed."],
      ["c", "Have synthesis skip the simple checks and list them at the end of its report for a reviewer to confirm.", "Moves the work onto a person and ships an unchecked report."],
      ["d", "Give synthesis one single-purpose tool for simple fact lookups, and route complex checks through the coordinator.", "A narrowly scoped tool covers the frequent simple case without handing synthesis web-search's toolset, and complex checks still go to the specialist. Scoping means the tools a job needs: one narrow cross-role tool for a frequent, simple need is fine; broad access is not."],
    ],
    correct: "d",
    explanation: "Scope tools to the job. A narrow, single-purpose tool for a frequent simple need is fine; another specialist's whole toolset isn't.",
  },
  {
    id: "archive-search-q-unopened", concept: "exhausted", objective: "5.3",
    prompt: "A research coordinator's document-analysis subagent can't open one of five uploaded reports: the file store returns a permission error on every attempt. It analyses and cites the other four, then returns only “Analysis complete.” The synthesis subagent writes the final report as if all five reports were covered, and the reader can't tell one is missing. Which change fixes this at its source?",
    options: [
      ["a", "Have document-analysis return its four cited analyses plus the unopened file, the error type and what it tried.", "The envelope carries the partial results with the coverage gap: which file, the failure type and the attempt. Synthesis can then say in the report which source wasn't analysed and why."],
      ["b", "Have document-analysis retry the permission error with backoff until the file opens, and then return everything.", "A permission error isn't transient: retrying it waits forever and still hides the gap in the meantime."],
      ["c", "Have synthesis drop all four analyses whenever any file fails, so that the final report is never partial.", "Throws away four verified analyses to avoid saying one is missing."],
      ["d", "Have the coordinator mark the whole report low confidence, using document-analysis's own confidence rating.", "Self-reported confidence doesn't say what is missing; the reader still can't tell which source wasn't read."],
    ],
    correct: "a",
    explanation: "Report partial results with the gap at the subagent that hit it, so synthesis can carry the gap into the final report instead of smoothing it over.",
  },
  {
    id: "archive-search-q-decompose", concept: "unassigned", objective: "1.2",
    prompt: "A coordinator is asked how energy storage is changing electricity grids. It splits the topic into three subtopics, lithium-ion costs, battery recycling and home batteries, and sends each to a web-search subagent. Each returns well-cited findings, and the synthesis subagent combines them accurately. Reviewers say the report leaves out pumped hydro, grid-scale storage contracts and policy entirely. What is the most likely root cause?",
    options: [
      ["a", "The web-search subagents' queries were too narrow, so they missed sources that covered the wider topic.", "They did what they were given: each subtopic came back well cited. The missing areas were never assigned to anyone."],
      ["b", "The coordinator's split left out whole parts of the topic, so no subagent was ever asked to cover them.", "Each subagent covered its subtopic and synthesis combined them faithfully, so the gap is in what was assigned. The fix is at the coordinator: a wider decomposition, and a coverage check against the question before synthesis."],
      ["c", "The synthesis subagent dropped findings that didn't fit, so coverage was lost when the report was combined.", "The stem says synthesis combined the findings accurately; nothing about those areas reached it."],
      ["d", "The subagents ran in parallel without sharing results, so none of them noticed which topics were missing.", "Spotting uncovered topics is the coordinator's job, not each subagent's; sharing results wouldn't add a subtopic nobody was given."],
    ],
    correct: "b",
    explanation: "When every subagent did its part well and the report still has gaps, look at the decomposition: the coordinator must split the whole topic and check coverage.",
  },
];

const people = [
  "Dana Whitfield", "Omar Haddad", "Priya Nair", "Felix Grant", "Hana Ito", "Jonas Berg", "Ruth Ellison", "Kofi Asante", "Lena Novak", "Theo Brandt",
];

function lineFor(s: Slice): string {
  const w = list(asked(s));
  switch (groupOf(s)) {
    case "report": return `Claude is about to write the ${s.request} report for ${w}.`;
    case "stack": return `The map searcher just tried ${w} at the map stacks.`;
    case "note": return `Claude is about to send the ${searcherName(s.worker)} a note to start ${w}.`;
    case "tool": return `The ${searcherName(s.worker)} wants another tool on its list.`;
  }
}

/** The line a ticket carries when it opens the day's second request, so the table changing is said out loud. */
export const nextRequestLine = (s: Pick<Slice, "request" | "period">) => `Next request: the ${s.request}, ${s.period}.`;

/** The squares (request, ward, collection) a slice and its follow-ups touch. */
function squaresOf(slice: Slice): string[] {
  const keys: string[] = [];
  for (let at: Slice | undefined = slice; at; at = at.next) for (const ward of [...at.wards, ...at.gap]) keys.push(`${at.request}|${ward}|${at.collection}`);
  return keys;
}
function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Slice>[] {
  const order = shuffle(people, random);
  // No two things on one day touch the same square, so a ward the map shows searched never comes back as "nobody was
  // sent". Each pick tries its kind's items from a random start; the first day with no shared square wins (a short
  // search), else each pick takes the first item that still fits.
  const options = picks.map(({ concept }) => {
    const start = Math.floor(random() * 12);
    return daily[concept].map((_, offset) => daily[concept][(start + offset) % daily[concept].length]()).map((slice) => ({ slice, squares: squaresOf(slice) }));
  });
  const chosen: Slice[] = [];
  const used = new Set<string>();
  let budget = 4000;
  const fit = (index: number): boolean => {
    if (index === options.length) return true;
    for (const { slice, squares } of options[index]) {
      if ((budget -= 1) < 0) return false;
      if (squares.some((key) => used.has(key))) continue;
      squares.forEach((key) => used.add(key));
      chosen[index] = slice;
      if (fit(index + 1)) return true;
      squares.forEach((key) => used.delete(key));
    }
    return false;
  };
  if (!fit(0)) {
    used.clear();
    options.forEach((choices, index) => {
      const { slice, squares } = choices.find(({ squares }) => !squares.some((key) => used.has(key))) ?? choices[0];
      squares.forEach((key) => used.add(key));
      chosen[index] = slice;
    });
  }
  const made = picks.map(({ concept, returning }, index) => ({ concept, returning, customer: order[index % order.length], item: chosen[index] }));
  // One request at a time on the table (Harbor first): a stable sort, so the table changes once a day, not back and forth.
  const sorted = made.map((entry, index) => ({ entry, index }))
    .sort((left, right) => requestOrder.indexOf(left.entry.item.request) - requestOrder.indexOf(right.entry.item.request) || left.index - right.index)
    .map(({ entry }) => entry);
  return sorted.map(({ concept, returning, customer, item }, index) => ({
    id: `as${number}-t${index + 1}`, concept, returning, customer,
    line: index > 0 && sorted[index - 1].item.request !== item.request ? nextRequestLine(item) : lineFor(item),
    kind: "single" as const, items: [item],
  }));
}

export const content: ShiftContent<Concept, Slice> = {
  concepts: ["complete", "unassigned", "transient", "thin-brief", "sound-note", "exhausted", "misrouted", "cross", "own-tool", "empty"],
  unlockOrder: [["complete", "unassigned", "transient"], ["thin-brief", "sound-note", "exhausted"], ["misrouted", "cross", "own-tool", "empty"]],
  easy: "complete",
  // Day one deals four: a right move brings back only a result worth deciding (an empty search, another timeout), so
  // it is about five or six screens.
  size: (number) => number === 1 ? 4 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (name: string, item: Slice): DayCustomer<Slice> => ({ name, line: lineFor(item), item });

/** A normal day for the standing orders: ten searches on the Harbor map, no two on the same square, so the map on the
 *  table at the end shows every square each order left (a hidden one stays stamped instead of being searched over). */
function normal(): DayCustomer<Slice>[] {
  serial = 0;
  return [
    customer("Dana Whitfield", found(harbor, "register", ["South"], 3)),
    customer("Theo Brandt", sound(harbor, "register", ["Chapel"], found(harbor, "register", ["Chapel"], 2))),
    customer("Omar Haddad", open(harbor, "register", "North", found(harbor, "register", ["North"], 2))),
    customer("Priya Nair", timeout(harbor, "Quarry", true)),
    customer("Felix Grant", thin(harbor, "register", ["Mill", "Harbor"], "Search the register for Mill and Harbor, same as before.")),
    customer("Hana Ito", partial(harbor, ["North"], 2, ["Chapel"], "North: 2 sheets, each cited to MAP-41.")),
    customer("Jonas Berg", guessed(harbor, "maps", "Mill", "Mill's register entries never mention a map sheet, so I doubt the maps have anything for 1904–1912.", found(harbor, "maps", ["Mill"], 2))),
    customer("Ruth Ellison", sliceFor("cross", 0)),
    customer("Kofi Asante", none(harbor, "maps", "South")),
    customer("Lena Novak", ownTool(harbor, "register-search", "Quarry", "Deed-index search", "Quarry's 1910 entries are in the deed index. Add the deed-index search to my list.", found(harbor, "register", ["Quarry"], 2))),
  ];
}

/** The council records request: 24 searches (six wards, both collections, two halves of 1904–1912); the map server goes
 *  down at hour 46. Every square of the council's map has exactly one researcher. */
function big(): DayCustomer<Slice>[] {
  serial = 100;
  const plan: [string, () => Slice][] = [
    ["Abe Fischer", () => found(early, "register", ["North"], 3)],
    ["Ada Lin", () => timeout(early, "North", true, 2)],
    ["Bea Kowalski", () => sound(late, "register", ["North"], found(late, "register", ["North"], 2))],
    ["Carla Moreno", () => guessed(late, "maps", "North", "No North entries mention map sheets after 1908. The maps probably have nothing either.", found(late, "maps", ["North"], 1))],
    ["Dev Anand", () => found(early, "register", ["Mill"], 2)],
    ["Eli Novak", () => open(early, "maps", "Mill", found(early, "maps", ["Mill"], 2))],
    ["Fay Morgan", () => ownTool(late, "register-search", "Mill", "Deed-index search", "Mill's 1910 entries are in the deed index. Add the deed-index search to my list.", found(late, "register", ["Mill"], 2))],
    ["Gus Ortiz", () => asks(late, "map-search", "Mill", "Property register search", "The register searcher is slow. Give me all the register tools, closed rolls too, and I'll do its Mill search as well.")],
    ["Hana Ito", () => found(early, "register", ["Harbor"], 4)],
    ["Ivy Carter", () => open(early, "maps", "Harbor", found(early, "maps", ["Harbor"], 3))],
    ["Jon Reyes", () => thin(late, "register", ["Harbor"], "Do the Harbor register for the second half, like the first.")],
    ["Kai Moss", () => thin(late, "maps", ["Harbor"], "Carry on with the Harbor maps where we left off.")],
    ["Lia Duffy", () => found(early, "register", ["Chapel"], 2)],
    ["Max Pryce", () => open(late, "register", "Chapel", found(late, "register", ["Chapel"], 1))],
    ["Nell Shah", () => none(early, "maps", "South")],
    ["Owen Brandt", () => guessed(early, "register", "Quarry", "The sheets show quarry pits, not houses. I doubt the register has any Quarry entries before 1909.", found(early, "register", ["Quarry"], 1))],
    ["Pia Grant", () => outage(early, "Chapel")],
    ["Raj Mehta", () => found(late, "register", ["Quarry"], 1)],
    ["Rosa Diaz", () => none(late, "maps", "South")],
    ["Sam Obi", () => outage(late, "Chapel")],
    ["Tia Asante", () => found(early, "register", ["South"], 2)],
    ["Uma Clarke", () => outage(early, "Quarry")],
    ["Vic Lindqvist", () => thin(late, "register", ["South"], "Same again for South, please.")],
    ["Wes Hill", () => partial(late, [], 0, ["Quarry"], "Quarry: the map server timed out after 30 s.")],
  ];
  return plan.map(([name, makeItem]) => customer(name, makeItem()));
}

/** Everything about a slice that isn't the one thing the decision turns on, for "More details". */
export function detailsOf(s: Slice): readonly (readonly [string, string])[] {
  const base: (readonly [string, string])[] = [["Request", s.request], ["Collection", `${collectionName(s.collection)} · catalogue number (accession) ${s.accession}`], ["Period", s.period]];
  const sent: readonly [string, string] = ["Sent to", `the ${searcherName(s.worker)} (\`subagent_type: ${s.worker}\`)`];
  switch (s.kind) {
    case "exhausted": return [...base, ["Tries", s.down ? `${list(s.gap)}: 1 of 2 allowed; the map server is down` : `${list(s.gap)}: 2 tries ${s.gap.length > 1 ? "each" : ""}, the searcher's retry spent`.replace("  ", " ")], sent];
    case "transient": return [...base, ["Tries", "1 of 2 allowed"], sent];
    case "empty": return [...base, ["Tries", "1, and the search finished"], sent];
    case "unassigned": return [...base, ["Sent to", `no searcher: ${list(s.wards)} isn't on either searcher's list this round`]];
    case "cross": case "own-tool": return [...base, ["Asking", `the ${searcherName(s.worker)} (\`subagent_type: ${s.worker}\`)`]];
    default: return [...base, sent];
  }
}

const fieldsOf = (s: Slice): readonly (readonly [string, string])[] => {
  const base: (readonly [string, string])[] = [["Request", s.request], ["Collection", `${collectionName(s.collection)} (${s.accession})`], ["Period", s.period]];
  switch (s.kind) {
    case "complete": return [...base, ["Wards", list(s.wards)], ["Result", `${s.rows} ${unit(s.collection)} with catalogue number and year`]];
    case "empty": return [...base, ["Wards", list(s.wards)], ["Result", `search finished · 0 ${unit(s.collection)}`]];
    case "unassigned": return [...base, ["Wards", list(s.wards)], ["Sent to", "nobody yet"]];
    case "misrouted": return [...base, ["Wards", list(s.wards)], ["subagent_type", s.worker], ["Searched", collectionName(other(s.collection))]];
    case "thin-brief": case "sound-note": return [...base, ["Wards", list(s.wards)], ["subagent_type", s.worker]];
    case "cross": case "own-tool": return [["Request", s.request], ["Wards", list(s.wards)], ["subagent_type", s.worker], ["Wants", s.tool ?? ""]];
    case "transient": return [...base, ["Wards", list(s.wards)], ["Result", "map server timed out"], ["Tries", "1 of 2 allowed"]];
    case "exhausted": return [...base, ...(s.rows ? [["Came back", `${list(s.wards)} · ${s.rows} ${unit(s.collection)}`] as const] : []), ["Sent", list(asked(s))], ["Tries", s.down ? "1 · map server down" : "2 of 2 allowed"]];
  }
};

const headingOf = (s: Slice) => {
  switch (groupOf(s)) {
    case "report": return `What came back for ${list(asked(s))}`;
    case "stack": return "What the map stacks gave back";
    case "note": return `Claude's note to the ${searcherName(s.worker)}`;
    case "tool": return `A request from the ${searcherName(s.worker)}`;
  }
};

const policy: ContextPaper = { title: "Collection access policy", tag: "policy", trusted: true,
  text: "Only the register searcher reads the Property register's private rolls (closed rolls). Map work stays in the Historic maps collection. Each searcher may use every tool in its own collection." };
const editorPaper = (s: Slice): ContextPaper => ({ title: "The editor's requirements", tag: "report", trusted: true,
  text: `${s.request}, ${s.period}. Cite each ${s.collection === "maps" ? "map sheet" : "register entry"} with catalogue number ${s.accession}, ${one(s.collection)} number and year. Every ward is either searched or named as not searched, with what was searched for, what failed, how many tries and what could be tried next. “No records” only where a search actually ran.` });
const retryRule: ContextPaper = { title: "Retry rule (ours)", tag: "rule", trusted: true, text: "A searcher tries a timed-out ward once more itself. After two tries, or when the map server is down, it reports the ward as not searched." };
const minaNote: ContextPaper = { title: "Mina Cho · map archivist", tag: "note",
  text: "South was farmland until about 1915. The map server has been flaky all week." };
const searchersPaper: ContextPaper = { title: "The searchers", tag: "who", trusted: true,
  text: "Both are Claude, started by Claude for one job each (subagents). map-search: the Historic maps collection only. register-search: the Property register only. A searcher starts fresh: its own instructions, the project's standing notes and the note Claude hands it, never Claude's conversation." };

export const archiveSearch: MissionPack<Concept, Slice, Route, Concept> = {
  id: "archive-search",
  missionId: "archive-coordination",
  replaces: ["archive-coordination"],
  track: "architect-foundations",
  place: "library",
  building: "Lucas Branch Library",
  room: "Research coordination room",
  title: "Recover a partial archive search",
  objectives: ["1.2", "1.3", "5.3"],
  people: { brief: reese, summary: reese, why: (concept) => conceptNotes[concept].objective === "1.3" || concept === "empty" || concept === "transient" ? mina : reese, setup: reese, bigDay: mina },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (s) => ({ heading: headingOf(s), lines: fieldsOf(s), quote: s.text }),
  // Every slice has the same papers on the table, so which papers are out never says what kind of slice it is.
  context: (ticket) => [editorPaper(ticket.items[0]), searchersPaper, policy, retryRule, minaNote],
  fieldTerms: ["subagent_type"],
  copy: {
    person: "Researcher",
    routesLabel: "What happens next",
    itemsLabel: "On the coordination table",
    howto: "Read what came back, or what's about to go out, then answer the question about it.",
    done: "That's today's searches sorted. More requests tomorrow.",
    back: "Back to the coordination room",
    first: "Claude splits each research request between two searchers, one per collection. Last month the exhibit editor nearly printed “no records” for wards nobody searched. You decide what Claude and its searchers do with each thing that lands.",
    clean: (mission) => `Mission ${mission}. Yesterday every ward was searched or plainly marked as not searched. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost us ${minutes} minutes of follow-up. Some of those searches are back on the table.`,
    unlock: {
      "thin-brief": "New today: Claude writes its own notes to the searchers. Read each one as the searcher will.",
      misrouted: "New today: searchers send notes about each other's collections, and ask for tools.",
    },
    closingClean: "Every report today says what was searched and what wasn't. That's the room working.",
    closingSome: (minutes) => `The misses left me about ${minutes} minutes of follow-up, putting right what went the wrong way. A few of them come back tomorrow, to see if the fix stuck.`,
    stakeLabel: "Squares written up “no records” unsearched",
  },
  rules: {
    intro: "You've handled each thing by hand. For the council request Claude coordinates alone, so it needs your standing orders: five of them, one page each. Then watch a normal day.",
    kinds: [
      { id: "complete", label: "A searcher finished, every row cited", detail: "every ward needed, searched by the searcher that holds it", sample: sliceFor("complete", 0) },
      { id: "empty", label: "A search finished and found nothing", detail: "search finished, 0 rows for the period", sample: sliceFor("empty", 0) },
      { id: "unassigned", label: "A ward no searcher was sent", detail: "left off the first round's lists", sample: sliceFor("unassigned", 0) },
      { id: "misrouted", label: "A guess from the other collection", detail: "one collection's searcher answering for the other", sample: sliceFor("misrouted", 0) },
      { id: "thin-brief", label: "A note that leans on “as we discussed”", detail: "the draft leaves out the dates, catalogue number or what to cite", sample: sliceFor("thin-brief", 0) },
      { id: "sound-note", label: "A note that says it all", detail: "collection, wards, dates and what to cite", sample: sliceFor("sound-note", 0) },
      { id: "cross", label: "A searcher asks for the other collection's tools", detail: "a tool its own collection doesn't hold", sample: sliceFor("cross", 0) },
      { id: "own-tool", label: "A searcher asks for a tool in its own collection", detail: "a viewer or index its job needs", sample: sliceFor("own-tool", 0) },
      { id: "transient", label: "A timeout with a try left", detail: "map server timed out, 1 of 2 tries used", sample: sliceFor("transient", 0) },
      { id: "exhausted", label: "A timeout with the tries spent", detail: "timed out twice, or the server is down; some wards never searched", sample: sliceFor("exhausted", 0) },
    ],
    kindOf: (s) => s.kind,
  },
  day: {
    name: "Council request",
    kind: "Crash",
    brief: "The council wants every register entry and map sheet for the six wards, 1904–1912, inside 72 hours: 24 searches. At hour 46 the map server goes down. Claude works on your orders. Wasted re-runs cost money; gaps and misses cost Reese time.",
    limits: { staffMinutes: 20, spendCents: 190 },
    routeMinutes: { report: 4 },
    personCents: 4,
    routeCents: { assign: 6, retry: 6, rewrite: 6 },
    handoffRoutes: ["report"],
    allGoal: "Every search handled the right way",
    stakeGoal: "No square written up “no records” without a search",
    exposedGoal: "No searcher reads the other collection",
    normal,
    big,
    held: "Every ward came back cited, searched and empty, or plainly marked not searched, inside 72 hours. Claude keeps these orders.",
    missed: "We didn't make it. Each search below names the order that sent it the wrong way.",
    replacedName: "The old coordinator",
  },
  scene: { stake: "archive-map", shape: "map" },
  guide: {
    hand: {
      name: "Today's requests",
      goal: "Every ward ends the day searched and cited, searched and empty, or plainly marked not searched.",
      talk: [
        { line: "This is Lucas Branch Library. The exhibit editor, who prints what we find, asks for old records from the city's six wards (districts). Claude coordinates: it sends two searchers, one for the old maps, one for the property register.", reply: "Who are the searchers?" },
        { line: "They're Claude too: separate helpers it starts, each with its own instructions and only its own collection's tools. A searcher knows only the note Claude hands it. If a search times out, the searcher tries once more itself. Exam word: each searcher is a subagent.", reply: "What goes wrong?" },
        { line: "A ward searched and empty and a ward nobody reached look the same on paper. Last month the editor nearly printed “no records” for both. The map on the table shows where every ward stands.", reply: "Open today's request" },
      ],
      steps: [
        "Read what just landed.",
        "Answer the question in the box.",
        "Watch the ward map on the table change.",
      ],
    },
    setup: {
      name: "Standing orders",
      goal: "Write Claude's five standing orders, then run a normal day where every search goes the right way.",
      talk: [
        { line: "For the council request Claude works alone. Before you, it ran on the old coordinator's rules: put in whatever came back, send notes as drafted, give searchers whatever they ask for.", reply: "So I write better ones?" },
        { line: "Five orders, one page each, from what you saw at the table. Then we run a normal day on the map and see whether anything goes the wrong way.", reply: "Show me the orders" },
      ],
      steps: [
        "Read the person's line and the question on each page.",
        "Choose the order, from what you saw at the table.",
        "With all five chosen, sign them and run a normal day on the map.",
        "If anything goes wrong, its order is named below: change it and run again.",
      ],
    },
    bigDay: {
      name: "The council request",
      goal: "Run the council request on your standing orders and meet every goal under “To hold the request”.",
      talk: [
        { line: "The council wants every register entry and map sheet for the six wards, 1904 to 1912, inside 72 hours. That's 24 searches, and Claude coordinates them alone, on your orders.", reply: "Anything I should know going in?" },
        { line: "At hour 46 of 72 the map server goes down. Map searches still out will time out, and your timeout order decides what the editor sees.", reply: "What counts as holding it?" },
        { line: "Every square searched, searched and empty, or plainly marked not searched; nothing written up “no records” unsearched; no searcher in the other collection; Reese's time on gaps and misses inside 20 minutes, and spend on re-runs inside $1.90. The old coordinator runs beside you.", reply: "Start the council request" },
      ],
      steps: [
        "Read the goals under “To hold the request”.",
        "Make your guess. It starts the request; watch the ward map and the searchers.",
        "If a goal is missed, each search below names its order: change it and run again.",
      ],
    },
  },
};
