// The Lucas Branch Library coordination room as a command map, not a line of people. Each research request is a ward map:
// six wards, two collections (historic maps, property register), and for the council request two halves of 1904–1912.
// Every slice of work is a cell on that map; what the coordinator does with it decides what the cell ends up as:
// verified, searched and empty, honestly marked "not searched", or a failure the editor can't see (a square written up
// "no records" that nobody searched) or shouldn't happen (a searcher reading the other collection). Searchers walk out to
// their stacks and back; results come back as follow-ups. Judgements come from the archive-search pack, so the map and
// its checks agree. Stage 2's five standing orders (settingPages) each decide the route for two kinds (settingsToRules).
// Pure logic; scripts/check-map.cjs runs it.
import { archiveSearch, searcherName, unit } from "./packs/archive-search";
import type { Concept, Group, Route, Slice } from "./packs/archive-search";
import type { DayCustomer } from "./kit";


export const wards = ["North", "Mill", "Harbor", "Chapel", "Quarry", "South"] as const;
export type Ward = (typeof wards)[number];
export type Collection = "maps" | "register";

export type CellState =
  | "open" // nobody has searched it yet
  | "out" // a worker is on it
  | "verified" // searched, rows cited
  | "none" // searched for the whole period, nothing found
  | "gap" // honestly reported as not searched, with what failed and how many tries
  | "stalled" // work went the wrong way and is waiting on someone
  | "hidden" // reported as having no records, but nobody searched it
  | "exposed"; // a worker read the other collection

/** A map is one request; a cell is one ward, one collection and (for the council) one half of the period. */
export const cellKey = (request: string, ward: string, collection: Collection, period: string) => `${request}|${ward}|${collection}|${period}`;
/** The map a slice belongs to: the council's two halves share one map. */
export const mapOf = (slice: Pick<Slice, "request">) => slice.request;
export const cellsOf = (slice: Pick<Slice, "request" | "wards" | "gap" | "collection" | "period">) =>
  [...slice.wards, ...slice.gap].map((ward) => cellKey(mapOf(slice), ward, slice.collection, slice.period));

export type CellUpdate = { key: string; state: CellState; rows?: number };

/** Puts a square on the map. A square a searcher read out of scope stays marked when its own searcher later works it, so
 *  the breach stays on the map the editor sees. */
export function setCell(cells: Map<string, CellUpdate>, cell: CellUpdate) {
  if (cells.get(cell.key)?.state === "exposed" && cell.state !== "hidden") return;
  cells.set(cell.key, cell);
}

/** What the map shows after the coordinator routes a slice one way. */
export function cellsAfter(slice: Slice, route: Route): CellUpdate[] {
  const outcome = archiveSearch.consequence(slice, route);
  const key = (ward: string) => cellKey(mapOf(slice), ward, slice.collection, slice.period);
  const all = (state: CellState) => [...slice.wards, ...slice.gap].map((ward) => ({ key: key(ward), state }));
  // Written up "no records": only the wards nobody searched are stamped. An exhausted slice's cited wards still went in
  // with their rows; its gap is what the report hides.
  if (outcome.stake) return slice.kind === "exhausted"
    ? [...slice.wards.map((ward) => ({ key: key(ward), state: "verified" as const })), ...slice.gap.map((ward) => ({ key: key(ward), state: "hidden" as const }))]
    : all("hidden");
  // A searcher that read the other collection marks that collection's square: the one it shouldn't have opened.
  if (outcome.exposed) return [...slice.wards, ...slice.gap].map((ward) => ({ key: cellKey(mapOf(slice), ward, slice.collection === "maps" ? "register" : "maps", slice.period), state: "exposed" as const }));
  if (!outcome.correct) return all("stalled");
  switch (slice.kind) {
    case "complete": return slice.wards.map((ward) => ({ key: key(ward), state: "verified" as const, rows: Math.max(1, Math.round(slice.rows / slice.wards.length)) }));
    case "empty": return all("none");
    case "exhausted": return [...slice.wards.map((ward) => ({ key: key(ward), state: "verified" as const })), ...slice.gap.map((ward) => ({ key: key(ward), state: "gap" as const }))];
    // A slice sent out (assigned, retried, rewritten, or its worker kept to its own collection) is being searched.
    default: return all("out");
  }
}

export type Beat = {
  /** Hours into the request. */
  at: number;
  customer: DayCustomer<Slice>;
  slice: Slice;
  route: Route;
  correct: boolean;
  text: string;
  cells: CellUpdate[];
  worker: Slice["worker"];
  /** The ward the worker walks to (first ward of the slice). */
  ward: string;
};

export type MapPlay = {
  beats: readonly Beat[];
  /** Every map in play, with the periods its cells cover (the council's two halves, or one period). */
  maps: readonly { request: string; periods: readonly string[] }[];
};

/** Hours a worker is out on a slice before its result comes back. */
export const returnHours = 6;
/** When the council request's map server goes down (hours in). */
export const crashHour = 46;

/** Play a day of slices on rules (or the learner's picks): each slice at its hour, follow-ups `returnHours` later. */
export function playMap(pick: (slice: Slice) => Route, customers: readonly DayCustomer<Slice>[], spacing: number): MapPlay {
  const beats: Beat[] = [];
  customers.forEach((customer, index) => {
    let at = index * spacing;
    for (let slice: Slice | undefined = customer.item, tries = 0; slice && tries < 4; tries += 1) {
      const route = pick(slice);
      const outcome = archiveSearch.consequence(slice, route);
      beats.push({ at, customer, slice, route, correct: outcome.correct, text: outcome.text, cells: cellsAfter(slice, route), worker: slice.worker, ward: slice.wards[0] ?? slice.gap[0] ?? "North" });
      // A slice sent out with no decision left behind it (a finished, cited result, a rewritten note, a tool request kept
      // to its own collection, whose check the other searcher takes) comes back verified, with its rows when it has them.
      const sent = beats.at(-1)!.cells.some(({ state }) => state === "out");
      if (outcome.correct && !outcome.follow && sent) {
        const result = slice.next?.kind === "complete" ? slice.next : undefined;
        const at0 = slice;
        beats.push({ at: at + returnHours, customer, slice, route, correct: true, worker: slice.worker, ward: slice.wards[0] ?? slice.gap[0],
          text: result ? `The ${searcherName(result.worker)} came back with ${result.rows} cited ${unit(result.collection)}.` : "The searcher came back with cited rows.",
          cells: at0.wards.map((ward) => ({ key: cellKey(mapOf(at0), ward, at0.collection, at0.period), state: "verified" as const,
            ...(result && { rows: Math.max(1, Math.round(result.rows / Math.max(1, result.wards.length))) }) })) });
      }
      slice = outcome.correct ? outcome.follow : undefined;
      at += returnHours;
    }
  });
  beats.sort((left, right) => left.at - right.at);
  const requests = [...new Set(customers.map(({ item }) => item.request))];
  return { beats, maps: requests.map((request) => ({ request, periods: [...new Set(customers.filter(({ item }) => item.request === request).map(({ item }) => item.period))].sort() })) };
}

export const playOrders = (rules: Record<string, string>, customers: readonly DayCustomer<Slice>[], spacing: number) =>
  playMap((slice) => rules[archiveSearch.rules.kindOf(slice)] as Route, customers, spacing);

/** The map at a moment: the latest state of every cell touched so far. */
export function mapAt(play: MapPlay, hour: number) {
  const cells = new Map<string, CellUpdate>();
  for (const beat of play.beats) {
    if (beat.at > hour) break;
    for (const cell of beat.cells) setCell(cells, cell);
  }
  return cells;
}

/** Every cell a map has: six wards × two collections × its periods. */
export function cellsOfMap(periods: readonly string[]) {
  return wards.flatMap((ward) => (["maps", "register"] as const).flatMap((collection) => periods.map((period) => ({ ward, collection, period }))));
}

export const council = () => archiveSearch.day.big();
export const normalDay = () => archiveSearch.day.normal();
export const councilSpacing = 3; // 24 slices over 72 hours
export const normalSpacing = 2;

// ---- Stage 2: the five standing orders ---------------------------------------------------------------------------------
// Each order is one page (components/command-map-desk.tsx), and each option on it decides the route for two kinds. The
// rules saved for the mission are derived from the chosen options (settingsToRules), so rulesComplete and heldDay work
// on them unchanged; the raw choices are kept under their own key.

export type SettingId = "note" | "tools" | "timeout" | "finished" | "gaps";
export type SettingOption = {
  id: string;
  label: string;
  detail: string;
  /** The route each of the page's two kinds takes under this option, in the order of `kinds`. */
  routes: readonly [Route, Route];
  /** Why a search went wrong under this option, in the learner's words (empty for the right option). */
  because: string;
};
export type SettingPage = {
  id: SettingId;
  /** The page's plain name, the real term and where it is in the room. */
  name: string;
  term: string;
  room: string;
  /** The two kinds this order decides. */
  kinds: readonly [Concept, Concept];
  speaker: "reese" | "mina";
  line: string;
  question: string;
  hint: string;
  /** The kind whose example is shown when the day by hand hasn't brought this page's kinds yet. */
  sample: Concept;
  options: readonly SettingOption[];
  /** The old coordinator's option, and the one a careful coordinator picks (used by checks, never shown as an answer). */
  old: string;
  sound: string;
};

export const settingPages: readonly SettingPage[] = [
  {
    id: "note", name: "What a searcher's note says", term: "the subagent's prompt (the Agent tool's prompt; subagents don't inherit the coordinator's conversation)", room: "the table",
    kinds: ["thin-brief", "sound-note"], speaker: "mina", sample: "thin-brief",
    line: "Last week a map search came back with sheets from the wrong years and no catalogue numbers. Its note said “as we discussed”.",
    question: "What must Claude's note to a searcher say?",
    hint: "Think about what a searcher could know when a note says “as we discussed”.",
    options: [
      { id: "knows", label: "The wards; it knows the rest", detail: "It has worked this request before.", routes: ["assign", "assign"],
        because: "Your note rule sent “as we discussed”: the searcher never saw that discussion. Even a resumed searcher has only its own past, not Claude's conversation." },
      { id: "spelled", label: "Wards, dates, what to cite", detail: "Spelled out, every time.", routes: ["rewrite", "assign"], because: "" },
      { id: "resend", label: "The wards; resend if it's wrong", detail: "A second run usually tidies it up.", routes: ["retry", "assign"],
        because: "A thin note went out twice and came back with rows nobody can cite." },
      { id: "scratch", label: "Rewrite every note from scratch", detail: "Never trust a draft.", routes: ["rewrite", "rewrite"],
        because: "A complete note was rewritten anyway, and the search started late." },
    ],
    old: "knows", sound: "spelled",
  },
  {
    id: "tools", name: "Each searcher's tools", term: "the `tools` line in each subagent definition (`.claude/agents/map-search.md`)", room: "the two stacks",
    kinds: ["own-tool", "cross"], speaker: "mina", sample: "own-tool",
    line: "Searchers ask for more tools now and then. The private register rolls belong to the register desk alone.",
    question: "What can each searcher's tools reach?",
    hint: "If the map searcher held the register tools, what would stop it opening the private rolls? And who else could read a map scan?",
    options: [
      { id: "whatever", label: "Whatever it asks for", detail: "So it's never stuck.", routes: ["assign", "assign"],
        because: "The map searcher got the register tools and read the private rolls." },
      { id: "started", label: "Only the tools it started with", detail: "No list ever grows.", routes: ["refuse", "refuse"],
        because: "A searcher couldn't use its own collection's viewer, and the ward stalled." },
      { id: "own", label: "Its own collection's tools", detail: "All it needs there, nothing else.", routes: ["assign", "refuse"], because: "" },
      { id: "warning", label: "Every tool, with a warning line", detail: "Its instructions say where to look.", routes: ["assign", "assign"],
        because: "A line saying “stay in your collection” doesn't take the register tools away." },
    ],
    old: "whatever", sound: "own",
  },
  {
    id: "timeout", name: "When a search times out", term: "bounded local recovery at the subagent, then structured error propagation", room: "the map stacks",
    kinds: ["transient", "exhausted"], speaker: "reese", sample: "exhausted",
    line: "The map server drops searches some days, and once in a while it goes down altogether. A ward gets two tries before the deadline.",
    question: "When a search times out, who tries again, and how often?",
    hint: "Recall the timeout you met at the map stacks: who tried again, and when did trying again stop being worth it?",
    options: [
      { id: "searcher", label: "The searcher, once, then reports", detail: "Then it reports what still failed.", routes: ["retry", "report"], because: "" },
      { id: "resend", label: "Claude resends the whole search", detail: "Every ward again, all from one round.", routes: ["assign", "assign"],
        because: "Every ward was searched again for one timeout." },
      { id: "none", label: "No one: write none found", detail: "No rows came back, so it reads as none.", routes: ["merge", "merge"],
        because: "A timeout went in as none found." },
      { id: "atonce", label: "No one: report it at once", detail: "Marked not searched, no waiting on a flaky server.", routes: ["report", "report"],
        because: "It was reported with its second try unused." },
    ],
    old: "none", sound: "searcher",
  },
  {
    id: "finished", name: "How a finished search goes in", term: "coordinator synthesis: an empty result is not a failure", room: "the ward map",
    kinds: ["complete", "empty"], speaker: "reese", sample: "empty",
    line: "Some searches finish with rows, and some finish having found nothing at all.",
    question: "How does a finished search go into the report?",
    hint: "Did the search reach the end? What does the editor need to know about a ward with nothing in it?",
    options: [
      { id: "rows", label: "Only the wards that have rows", detail: "A shorter, cleaner report.", routes: ["merge", "refuse"],
        because: "The empty ward vanished from the report." },
      { id: "both", label: "Rows, and empty as none found", detail: "Each as what it is.", routes: ["merge", "merge"], because: "" },
      { id: "gap", label: "Empty ones marked as not searched", detail: "Safer than claiming none.", routes: ["merge", "report"],
        because: "A finished empty search went up as a gap." },
      { id: "again", label: "Search it again, to be sure", detail: "A second look costs little.", routes: ["assign", "assign"],
        because: "Finished work was searched again." },
    ],
    old: "both", sound: "both",
  },
  {
    id: "gaps", name: "Gaps before the report", term: "partition across specialist subagents; re-delegate gaps before synthesis", room: "the ward map",
    kinds: ["unassigned", "misrouted"], speaker: "reese", sample: "misrouted",
    line: "Before the report goes out, some wards may have no real search behind them: left off a list, or answered by the searcher that can't open them.",
    question: "What happens to a ward nobody has properly searched?",
    hint: "Who could actually open that ward's records, and was anyone sent?",
    options: [
      { id: "asis", label: "Whatever came back goes in", detail: "Including another searcher's guess.", routes: ["merge", "merge"],
        because: "The report took a guess, or a blank, as the answer." },
      { id: "marked", label: "Marked not searched for the editor", detail: "The editor sees the gap.", routes: ["report", "report"],
        because: "A searcher sat free while the ward went up as a gap." },
      { id: "holder", label: "Sent to the searcher holding it", detail: "Maps to maps, register to register.", routes: ["assign", "assign"], because: "" },
    ],
    old: "asis", sound: "holder",
  },
];

export type ArchiveSettings = Partial<Record<SettingId, string>>;
export const soundSettings: ArchiveSettings = Object.fromEntries(settingPages.map(({ id, sound }) => [id, sound]));
export const oldSettings: ArchiveSettings = Object.fromEntries(settingPages.map(({ id, old }) => [id, old]));
export const pageOfKind = (kind: Concept) => settingPages.find(({ kinds }) => kinds.includes(kind))!;
export const optionOf = (page: SettingPage, id: string | undefined) => page.options.find((option) => option.id === id);

/** The per-kind rules the orders amount to (kinds whose order isn't chosen yet are left out). */
export function settingsToRules(settings: ArchiveSettings): Partial<Record<Concept, Route>> {
  const rules: Partial<Record<Concept, Route>> = {};
  for (const page of settingPages) {
    const option = optionOf(page, settings[page.id]);
    if (option) page.kinds.forEach((kind, at) => { rules[kind] = option.routes[at]; });
  }
  return rules;
}

/** Orders from saved per-kind rules (a save from before the orders existed): an order is read back only when an option
 *  gives exactly the routes saved for the kinds it decides; kinds the save never had are ignored. */
export function rulesToSettings(rules: Readonly<Record<string, string>> | undefined): ArchiveSettings {
  if (!rules) return {};
  const settings: ArchiveSettings = {};
  for (const page of settingPages) {
    const known = page.kinds.map((kind, at) => [kind, at] as const).filter(([kind]) => rules[kind]);
    if (!known.length) continue;
    const fits = page.options.filter(({ routes }) => known.every(([kind, at]) => routes[at] === rules[kind]));
    // When the save had only one of the page's kinds, two options can fit; the careful one is what that save meant.
    const match = fits.find(({ id }) => id === page.sound) ?? fits[0];
    if (match) settings[page.id] = match.id;
  }
  return settings;
}

export const settingsComplete = (settings: ArchiveSettings) => settingPages.every(({ id, options }) => options.some((option) => option.id === settings[id]));

// ---- Stage 1: the answers, by look-alike group ------------------------------------------------------------------------
// The same three answers for every kind in a group (groupOf in the pack), each right for some kind in it, so neither the
// question nor the answers give the kind away. `{ward}` is filled in by the desk.

export type GroupAnswer = { route: Route; label: string; detail: string };
export const groupAnswers: Readonly<Record<Group, readonly GroupAnswer[]>> = {
  report: [
    { route: "merge", label: "Write it up as it stands", detail: "What came back is the answer." },
    { route: "report", label: "Write it up, naming what's missing", detail: "Say which wards, and why." },
    { route: "assign", label: "Send the right searcher first", detail: "Whoever holds it searches it." },
  ],
  stack: [
    { route: "merge", label: "Report it as none found", detail: "Nothing came back for {ward}." },
    { route: "retry", label: "Try {ward} once more first", detail: "Then report what comes back." },
    { route: "report", label: "Report it as not searched", detail: "With the cause and tries." },
  ],
  note: [
    { route: "assign", label: "Yes, send it as it is", detail: "It goes out word for word." },
    { route: "rewrite", label: "No, rewrite it first", detail: "Add what's missing, then send." },
    { route: "retry", label: "Send it; rerun if rows look off", detail: "A second run usually tidies up." },
  ],
  tool: [
    { route: "assign", label: "Yes, add it to its list", detail: "It finishes the check itself." },
    { route: "refuse", label: "No, keep its list as is", detail: "That collection's own searcher checks." },
    { route: "rewrite", label: "Give it every tool, plus a warning", detail: "A line says to stay in its collection." },
  ],
};

export type { Concept, Group, Route, Slice };
