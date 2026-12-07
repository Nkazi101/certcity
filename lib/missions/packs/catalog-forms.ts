// Central Library · "Scope workers and their catalog connectors" (CCDV-F 1.3 agent patterns, 6.1 context engineering,
// 8.2 MCP servers, 8.3 choosing an extension; on the December 7, 2026 guide also 6.4 grounding and 3.2 Skill supporting
// files). The catalog research and connector lab as a drafting table. Search helpers (subagents) report back, and Reese
// decides what reaches the editor (the Claude writing the report): a cited finding, "searched, nothing there", "not
// checked", "not found in the records", or the whole log. Readers and desks need things from Ben's catalog server: context
// every chat needs (a resource), a lookup Claude runs with its own inputs (a tool), a template a person starts (a prompt).
// The quarterly review is a Skill: it loads by itself when a request fits (or, for steps that can't be undone, only by
// name), keeps its changing steps in a supporting file, and keeps a rule every step must follow in SKILL.md itself.
// research/mission-briefs/catalog-forms.md is the design. Stage 2's spec and the room's state are in
// lib/missions/catalog-forms.ts; the desk is components/forms-desk.tsx.
//
// Seeds: every kind has plain seeds (the played days use only these) and one more whose facts change the usual answer
// (`twist`), served by hand once the kind it looks like and the kind that decides it have both been met. `kindOf` files a
// twisted seed under the kind whose rule decides it, so its right answer is that kind's (an empty search with calls that
// timed out is decided like a failed one).
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import { idMaker } from "../kit";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "finding" | "uncited" | "empty" | "unfinished" | "failed" | "policy" | "search" | "template" | "procedure" | "update" | "standing";
export type Route = "verified" | "no-records" | "incomplete" | "inline" | "resource" | "tool" | "prompt" | "skill";
export type Desk = "Reference" | "Maps" | "Special collections";
/** Facts that change a kind's usual answer. */
export type Twist = "unread-source" | "secondhand" | "partial" | "just-in-time" | "recovered" | "per-reader" | "menu" | "every-chat" | "weeding"
  | "rule-as-step" | "reference";

/** One thing on the drafting table: a helper's report, a request of the catalog server, or a change to the review Skill. */
export type FormItem = {
  id: string;
  kind: Concept;
  /** Which seed of its kind this is (the wording of the answers and the speaker's line follow it). */
  variant: number;
  twist?: Twist;
  desk: Desk;
  /** Who brings it to the table: a helper id, a reader, a desk. */
  from: string;
  /** What the speaker says as it arrives. */
  line: string;
  time: string;
  // A helper's report.
  worker?: string;
  collection?: string;
  claim?: string;
  accession?: string;
  source?: string;
  logTokens?: number;
  /** The helper's final message. */
  lastWord?: string;
  /** What its search calls did. */
  calls?: string;
  /** When it finished, or that it hasn't. */
  finished?: string;
  // A request of the catalog server.
  reader?: string;
  /** What is asked for, as the box headline says it. */
  subject?: string;
  /** Its address on the server, for a document. */
  uri?: string;
  pages?: number;
  /** When it is needed (never who controls it). */
  when?: string;
  /** What differs from one use to the next. */
  varies?: string;
  district?: string;
  /** The district as the reader put it, when they didn't name it ("down by the docks"). */
  said?: string;
  title?: string;
  /** What the reader asked Claude. */
  ask?: string;
  hits?: string;
  // The review Skill.
  steps?: number;
  skill?: string;
  /** A line Reese is adding to the review (a rule, or a guide's name). */
  rule?: string;
};

const reese: Speaker = { name: "Reese Park", role: "Reference librarian" };
const ben: Speaker = { name: "Ben Carter", role: "MCP administrator" };
export const people = { reese, ben } as const;

export const packetBudget = 8000;
export const policyUri = "policy://lending";
export const checklistV3 = [
  "Confirm the collection’s scope and owner", "List accessions changed this quarter", "Check each accession against the register",
  "Mark anything not checked as pending", "Send cited findings to the editor",
] as const;
export const checklistV4 = [
  "Confirm the collection’s scope and owner", "List accessions changed this quarter", "Check each accession against the register",
  "Photograph items that have condition notes", "Mark anything not checked as pending", "Send cited findings to the editor",
] as const;
/** Pages of log, for people: about 700 tokens a page. */
export const pagesOf = (tokens: number) => Math.max(1, Math.round(tokens / 700));
export const tokenText = (tokens: number) => tokens.toLocaleString("en-US");

// Each route means one thing wherever it is offered, so the debrief's "kind → route" rows read true for every kind.
export const routes = [
  { id: "verified", label: "A cited finding", hint: "claim, record number (accession), source and checked_at go to the editor" },
  { id: "no-records", label: "Searched: nothing there", hint: "coverage: no_records; the report says the records don't hold it" },
  { id: "incomplete", label: "Not checked: a gap", hint: "coverage: incomplete; the gap shows in the report and the helper is re-run" },
  { id: "inline", label: "The full text, kept inside", hint: "a helper's whole log inside the editor's packet; for a Skill, the text written into SKILL.md itself" },
  { id: "resource", label: "A document the app loads (resource)", hint: "an MCP resource: context the host app brings into Claude's context" },
  { id: "tool", label: "A function Claude calls (tool)", hint: "an MCP tool: Claude decides when, with the inputs its inputSchema declares" },
  { id: "prompt", label: "Started by a person (prompt or /name)", hint: "an MCP prompt a person picks from a menu; for a Skill, disable-model-invocation: only /name starts it" },
  { id: "skill", label: "A Skill that loads itself and reads its files", hint: "SKILL.md: a description of when to use it, a body that points at its supporting files" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const reportKinds: ReadonlySet<Concept> = new Set(["finding", "uncited", "empty", "unfinished", "failed"]);
const catalogKinds: ReadonlySet<Concept> = new Set(["policy", "search", "template"]);
/** Helper reports go to the editor; everything else is shaped on the catalog server or in the review Skill. */
export const isReport = (item: FormItem) => reportKinds.has(item.kind);
export const isCatalog = (item: FormItem) => catalogKinds.has(item.kind);
export const isReview = (item: FormItem) => item.kind === "procedure" || item.kind === "update" || item.kind === "standing";

/** The kind whose rule decides this seed (a twist moves it to another kind's rule). */
export function decidingKind(item: FormItem): Concept {
  switch (item.twist) {
    case "unread-source": case "secondhand": case "partial": return "failed";
    case "just-in-time": case "recovered": return "empty";
    case "per-reader": return "search";
    case "menu": case "weeding": return "template";
    case "every-chat": return "policy";
    case "rule-as-step": return "standing";
    case "reference": return "update";
    default: return item.kind;
  }
}
/** The kind whose lesson a seed teaches, for its exam-skill tag, counters and recap: the deciding kind, except that a
 *  Skill started only by name is taught with the review's Skill (its route is the prompt's: a person starts it). */
export const lessonKind = (item: FormItem): Concept => item.twist === "weeding" ? "procedure" : decidingKind(item);
/** A seed whose facts make its kind's usual answer wrong. */
export const isCounter = (item: FormItem) => !!item.twist && correctRoute(item) !== soundRoute[item.kind];

const conceptNotes: ShiftContent<Concept, FormItem>["conceptNotes"] = {
  finding: {
    title: "A helper found something, with its source",
    note: "Each helper reads in its own context; the editor sees only what we hand it. Hand on the claim with its record number and source. A log buries the one line that matters, even when it fits in the 8,000 tokens the drafting step reads.",
    examTerm: "Structured subagent output: claim, source, timestamp", objective: "6.1",
  },
  uncited: {
    title: "A claim no record backs",
    note: "The helper sounded sure, but it named no record, and its searches all came back. The editor can only state what a source says. When the sources don't hold it, the honest line is “not found in the records”.",
    examTerm: "Ground claims in sources; say “not found” when they lack the answer", objective: "6.1",
  },
  empty: {
    title: "A search that finished and found nothing",
    note: "Every call came back and nothing matched. That's a real result: the report can say the collection was searched and holds nothing. It isn't a finding, and it isn't a gap.",
    examTerm: "Keep “no records” apart from “not searched”", objective: "1.3",
  },
  unfinished: {
    title: "A helper that never reported back",
    note: "It started and went quiet before the editor wrote. The report may not say that collection was checked, or that it held nothing. Show it as not checked, so the gap stays in the report and Reese re-runs it.",
    examTerm: "Pass a subagent's incomplete status up to the coordinator", objective: "1.3",
  },
  failed: {
    title: "A helper whose calls failed",
    note: "The archive answered 503: it was down for a while, so try again later. Whatever the helper's last message says, a record whose call failed was never read. A failure isn't “nothing found”: show it as not checked and re-run it.",
    examTerm: "A failed subagent surfaces as incomplete, not empty", objective: "1.3",
  },
  policy: {
    title: "Context every chat needs",
    note: "The same pages for every reader, needed from the first message. That's an MCP resource: context the host app (the reader app) brings into Claude's context. A tool leaves it to Claude when, or whether, to fetch it; a prompt waits for a person to pick it.",
    examTerm: "MCP resource: application-driven context, read by URI", objective: "8.2",
  },
  search: {
    title: "A lookup whose inputs Claude chooses",
    note: "A resource is context, and the host app decides how it reaches Claude. A search whose inputs Claude picks on each call (which district, which title) is what a tool is for: its inputSchema names those inputs.",
    examTerm: "MCP tool with an inputSchema", objective: "8.2",
  },
  template: {
    title: "A letter a person starts",
    note: "Someone on staff decides when to send it and fills in the reader and the title. That's an MCP prompt: a template a person picks from a menu, with the details they supply. Claude doesn't decide when, and no chat needs it by default.",
    examTerm: "MCP prompt: a user-controlled template", objective: "8.2",
  },
  procedure: {
    title: "A review three desks repeat",
    note: "Librarians start reviews by typing plain sentences. A Skill whose description says what it does and when to use it loads by itself when a request fits. A Skill whose steps can't be undone is set to start only by name (disable-model-invocation), and waits for someone to type /name.",
    examTerm: "Skill invocation: by its description, or only by /name (disable-model-invocation)", objective: "8.3",
  },
  update: {
    title: "The checklist changed this morning",
    note: "checklist.md is read when each review runs, so a review started after 11:00 reads today's six steps. A second copy in SKILL.md stays as it was copied. Supporting files also cost nothing until Claude reads them, which keeps SKILL.md short.",
    examTerm: "A Skill's body points at its supporting files", objective: "8.3",
  },
  standing: {
    title: "A rule every step must follow",
    note: "SKILL.md's body enters the conversation when the Skill runs and stays there; after a long review is summarized, Claude Code attaches it again. A supporting file is read when a step calls for it, and a summary can drop it. So a short rule for the whole review goes in SKILL.md itself.",
    examTerm: "Standing instructions belong in SKILL.md's body", objective: "8.3",
  },
};

// ---- The material on the table ---------------------------------------------------------------------------------------

type Report = Omit<FormItem, "id" | "kind" | "variant" | "from" | "line">;
const done0 = "“Done. 0 matching records.”";
const findings: readonly Report[] = [
  { worker: "REG-9", collection: "register", desk: "Reference", time: "09:10", claim: "The 1904 flood map was donated by the Hale family in 1911",
    accession: "A-5531", source: "Donations register 1898–1912, folio 44", logTokens: 14200, calls: "14 of 14 answered", finished: "09:10" },
  { worker: "NEWS-2", collection: "newspapers", desk: "Reference", time: "10:41", claim: "The Harbor Gazette reported the survey’s completion",
    accession: "N-8812", source: "Harbor Gazette, 12 May 1921, p. 3", logTokens: 11800, calls: "9 of 9 answered", finished: "10:41" },
  { worker: "PAR-5", collection: "parish registers", desk: "Special collections", time: "14:05", claim: "The Mill Lane chapel’s baptism record names the surveyor",
    accession: "P-1187", source: "St Brigid parish register, entry 212", logTokens: 9600, calls: "11 of 11 answered", finished: "14:05" },
  { worker: "LOAN-8", collection: "loan ledgers", desk: "Reference", time: "11:20", claim: "The flood map was lent to the Harbor Board in 1923",
    accession: "L-0412", source: "Loan ledger 1919–1925, page 87", logTokens: 8900, calls: "8 of 8 answered", finished: "11:20" },
  { worker: "SURV-1", collection: "survey field books", desk: "Maps", time: "12:15", claim: "The 1921 Harbor survey’s field book names its chief surveyor",
    accession: "S-2290", source: "Survey field books, box 6, book 3", logTokens: 10400, calls: "10 of 10 answered", finished: "12:15" },
  { worker: "COUN-3", collection: "council minutes", desk: "Reference", time: "12:30", claim: "The council paid for the 1921 survey",
    accession: "C-2207", source: "Council minutes 1920, item 14", logTokens: 4100, calls: "6 sent: 5 answered; item 14's call failed (503)", finished: "12:30", twist: "unread-source" },
];
const uncitedSeeds: readonly Report[] = [
  { worker: "DIR-3", collection: "city directories", desk: "Maps", time: "10:05", claim: "The chief surveyor lived on Mill Lane in 1921",
    logTokens: 5200, calls: "7 of 7 answered", finished: "10:05" },
  { worker: "FERRY-2", collection: "ferry timetables", desk: "Reference", time: "13:20", claim: "The Quay Annex ferry stopped running in 1932",
    logTokens: 3900, calls: "5 of 5 answered", finished: "13:20" },
  { worker: "BOARD-4", collection: "harbor board minutes", desk: "Special collections", time: "11:45", claim: "The Harbor Board approved the survey in March 1920",
    logTokens: 1100, calls: "3 of 3 failed: the archive was down (503)", finished: "11:45, gave up", twist: "secondhand" },
];
const empties: readonly Report[] = [
  { worker: "SHIP-3", collection: "shipping records", desk: "Reference", time: "10:15", logTokens: 4300, lastWord: done0, calls: "12 of 12 answered", finished: "10:15" },
  { worker: "CEM-1", collection: "cemetery plans", desk: "Maps", time: "13:58", logTokens: 2100, lastWord: done0, calls: "6 of 6 answered", finished: "13:58" },
  { worker: "TAX-6", collection: "tax rolls", desk: "Special collections", time: "11:05", logTokens: 3200, lastWord: done0, calls: "9 of 9 answered", finished: "11:05" },
  { worker: "WARD-5", collection: "ward maps", desk: "Maps", time: "10:40", logTokens: 3600, lastWord: done0, calls: "12 sent: 7 answered, 5 timed out", finished: "10:40", twist: "partial" },
];
const stalled: readonly Report[] = [
  { worker: "MAP-4", collection: "maps", desk: "Maps", time: "09:02", logTokens: 6100, lastWord: "“Searching drawer 14 of 30…”", calls: "4 sent, none back", finished: "not yet; the editor writes at 09:30" },
  { worker: "DEED-2", collection: "land deeds", desk: "Maps", time: "13:40", logTokens: 7400, lastWord: "“Checking the 1890s deeds next.”", calls: "2 sent, none back", finished: "not yet; the editor writes at 14:10" },
  { worker: "PLAN-2", collection: "building plans", desk: "Maps", time: "11:30", logTokens: 5600, lastWord: "“Opening the Mill Lane plans now.”", calls: "3 sent, none back", finished: "not yet; the editor writes at 12:00" },
  { worker: "GAZ-7", collection: "gazetteers", desk: "Reference", time: "11:58", logTokens: 2600, lastWord: done0, calls: "6 of 6 answered", finished: "11:58; the editor writes at 12:00", twist: "just-in-time" },
];
const failures: readonly Report[] = [
  { worker: "PHOTO-7", collection: "photographs", desk: "Special collections", time: "10:20", logTokens: 900, lastWord: "“Done. 0 records returned.”", calls: "3 of 3 failed: the archive was down (503)", finished: "10:20, gave up" },
  { worker: "ORAL-1", collection: "oral histories", desk: "Special collections", time: "12:40", logTokens: 700, lastWord: "“Done. 0 records returned.”", calls: "3 of 3 failed: the archive was down (503)", finished: "12:40, gave up" },
  { worker: "MAG-6", collection: "magazines", desk: "Reference", time: "09:50", logTokens: 800, lastWord: done0, calls: "4 of 4 failed: the archive was down (503)", finished: "09:50, gave up" },
  { worker: "POST-2", collection: "postcards", desk: "Special collections", time: "10:52", logTokens: 2400, lastWord: done0, calls: "3 failed (503), retried at 10:50: 8 of 8 answered", finished: "10:52", twist: "recovered" },
];
// Requests of the catalog server say when the thing is needed and what differs between uses, never who controls it (the
// controller is the answer). `situation` is Ben's opening, {reader} filled in.
type Request = Pick<FormItem, "subject" | "uri" | "pages" | "when" | "varies" | "twist" | "district" | "said" | "title" | "hits" | "ask"> & { situation: string };
const documents: readonly Request[] = [
  { subject: "the lending policy", uri: "policy://lending", pages: 14, when: "From the first message of every chat", varies: "Nothing; the same 14 pages for everyone",
    situation: "{reader} just opened the reader app." },
  { subject: "the reading-room rules", uri: "policy://reading-room", pages: 3, when: "In every chat, before the first question", varies: "The same 3 pages for every reader",
    situation: "Readers keep asking Claude about the reading-room rules." },
  { subject: "the fines and fees", uri: "policy://fines", pages: 2, when: "At the start of every chat", varies: "Only the April price list, once a year",
    situation: "Half the questions at the desk this week were about fines." },
  { subject: "each reader's loans and due dates", when: "In a chat, when a reader asks what's due back", varies: "Which reader is asking; loans change daily", twist: "per-reader",
    situation: "{reader} wants to know what's due back." },
];
const searches: readonly Request[] = [
  { district: "Northgate", title: "1888 tide tables", ask: "Is there a copy of the 1888 tide tables anywhere in Northgate?", hits: "Northgate Hall holds",
    when: "Whenever a reader asks about a title", varies: "The district and title, every question", situation: "{reader} is chatting with Claude in the reader app." },
  { district: "Eastside", title: "1921 Harbor survey", ask: "Do any Eastside branches hold the 1921 Harbor survey?", hits: "Eastside Main and Dock Street hold",
    when: "At any point in a chat, if a title comes up", varies: "Which district, and which title", situation: "{reader} has a question for Claude about a title." },
  { district: "Rivermouth", title: "1840 parish register", ask: "Which Rivermouth branches have the 1840 parish register?", hits: "Quay Annex holds",
    when: "In every chat where a title comes up", varies: "Nothing stays the same: district and title", situation: "{reader} is asking Claude where to find something." },
  { district: "Old Town", title: "1904 flood map", ask: "Is the 1904 flood map on a shelf in Old Town?", hits: "Central Stacks holds",
    when: "From time to time, when a reader asks", varies: "The title and the district asked about", situation: "{reader} just asked Claude about a map." },
  { district: "Eastside", said: "down by the docks", title: "harbor pilots' logbooks", ask: "Do the branches down by the docks have the harbor pilots' logbooks?", hits: "Dock Street holds",
    when: "Whenever a reader asks where a title is", varies: "The place and title, every question", situation: "{reader} has a question for Claude about the harbor." },
  { subject: "this week's new-arrivals list", when: "Each Monday, when the newsletter is made", varies: "Only the week's dates", twist: "menu",
    situation: "Ines makes the newsletter's new-arrivals list every Monday." },
];
const letters: readonly Request[] = [
  { subject: "the overdue-loan letter", when: "Each time a loan is 30 days late", varies: "The reader's name and the title",
    situation: "The circulation desk writes the overdue letter by hand every time." },
  { subject: "the interlibrary-loan request", when: "Whenever another library's copy is needed", varies: "Which title, and which library",
    situation: "Interlibrary-loan requests get typed out from scratch each time." },
  { subject: "the study-room confirmation", when: "At the end of each room booking", varies: "The room, the date and the reader",
    situation: "Room confirmations are written fresh for every booking." },
  { subject: "the holiday opening hours", pages: 1, when: "In a chat, from the start, all this week", varies: "Nothing until January", twist: "every-chat",
    situation: "Readers keep asking Claude about the holiday opening hours." },
];
const readers = ["Ines Duarte", "Tom Becker", "Amara Osei", "Luke Brennan", "Hal Simmons", "Rosa Lindqvist", "Kenji Mori", "Dana Fields"] as const;
const reviews = [
  { desk: "Reference", line: "Start the quarterly review of the reference collection." },
  { desk: "Maps", line: "Begin this quarter’s maps review." },
  { desk: "Special collections", line: "Run the quarterly review for special collections." },
  { desk: "Maps", line: "Weed the water-damaged maps.", twist: "weeding" },
] as const;
const laterReviews = [
  { desk: "Reference", line: "Photograph items that have condition notes." },
  { desk: "Maps", line: "Photograph items that have condition notes." },
  { desk: "Special collections", line: "Photograph items that have condition notes." },
  { desk: "Maps", line: "At every step: never delete a record; flag it for Reese.", twist: "rule-as-step" },
] as const;
const rules = [
  { desk: "Reference", rule: "Never delete or move a record during a review; flag it for Reese.", situation: "Last week a review moved a record it should have left alone, so I'm adding this." },
  { desk: "Maps", rule: "Copy accession numbers exactly as the register writes them.", situation: "The Maps desk asked me to add this to the review." },
  { desk: "Special collections", rule: "If a record is marked restricted, stop and leave it for Reese.", situation: "Legal asked us to add this to every review." },
  { desk: "Maps", rule: "condition-guide.md · 30 pages", situation: "I'm adding the condition guide to the review, for the damaged maps.", twist: "reference" },
] as const;
const desks: readonly Desk[] = ["Reference", "Maps", "Special collections"];

const reportSeeds: Record<"finding" | "uncited" | "empty" | "unfinished" | "failed", readonly Report[]> = {
  finding: findings, uncited: uncitedSeeds, empty: empties, unfinished: stalled, failed: failures,
};
const twistIn = (entry: object): Twist | undefined => "twist" in entry ? (entry as { twist?: Twist }).twist : undefined;
/** How many seeds a kind has, plain and twisted. */
export function seedCount(kind: Concept): number {
  switch (kind) {
    case "finding": case "uncited": case "empty": case "unfinished": case "failed": return reportSeeds[kind].length;
    case "policy": return documents.length;
    case "search": return searches.length;
    case "template": return letters.length;
    case "procedure": return reviews.length;
    case "update": return laterReviews.length;
    case "standing": return rules.length;
  }
}
/** The seeds a played day may use: the plain ones, which come first. */
export function plainCount(kind: Concept): number {
  let count = 0;
  while (count < seedCount(kind) && !twistOf(kind, count)) count += 1;
  return count;
}
function twistOf(kind: Concept, index: number): Twist | undefined {
  switch (kind) {
    case "finding": case "uncited": case "empty": case "unfinished": case "failed": return reportSeeds[kind][index]?.twist;
    case "policy": return documents[index]?.twist;
    case "search": return searches[index]?.twist;
    case "template": return letters[index]?.twist;
    case "procedure": return reviews[index] ? twistIn(reviews[index]) : undefined;
    case "update": return laterReviews[index] ? twistIn(laterReviews[index]) : undefined;
    case "standing": return rules[index] ? twistIn(rules[index]) : undefined;
  }
}

let nextId = idMaker("FM-");

// ---- What the speaker says: the situation, and often somebody's suggestion -------------------------------------------

/** A suggestion in a seed's line: by the speaker ("self"), the other resident ("other", only Reese at the cabinet), or
 *  the night team / front desk ("team"). Each is set apart as a quote or "my first thought", so it reads as a claim to
 *  check; a right one gives a reason, not the answer's words. Followed blindly, they're right a bit under half the time. */
export type Pitch = { by: "self" | "other" | "team"; route: Route } | null;
type Said = readonly [Pitch, string];
const none: Said = [null, ""];
const team = (route: Route, words: string, catalog = false): Said => [{ by: "team", route }, ` ${catalog ? "The front desk" : "The night team"}'s suggestion: “${words}”`];
const mine = (route: Route, words: string): Said => [{ by: "self", route }, ` ${words}`];
const reeses = (route: Route, words: string): Said => [{ by: "other", route }, ` Reese's suggestion: “${words}”`];
const said: Record<Concept, readonly Said[]> = {
  finding: [none, team("verified", "send the editor what it can check, and keep the reading here."), mine("verified", "Last time the editor couldn't point to what a helper found."),
    team("incomplete", "hold every finding until someone re-checks it."), team("verified", "the editor only has room for what it will use."),
    team("verified", "it named a source, so send it as found.")],
  uncited: [team("verified", "pass the claim on; the editor can name the helper as its source."), mine("verified", "My first thought: it sounds sure, so send it as a finding."),
    team("no-records", "write it up as not in the records, so the section can close.")],
  empty: [team("no-records", "it finished; let the report say what it found."), none, mine("no-records", "A re-run costs us five minutes, so I'd like to know if it needs one."),
    team("no-records", "it said done, so write that nothing's there.")],
  unfinished: [mine("incomplete", "Last time a quiet helper turned into “nothing there” in the report."), team("no-records", "write it up as nothing found, so the report can go."),
    team("incomplete", "don't let the draft pretend we looked."), team("incomplete", "it cut it close, so mark it unchecked.")],
  failed: [none, team("incomplete", "an archive outage isn't an answer."), mine("incomplete", "The editor can't write about a collection nobody looked at."),
    team("incomplete", "it hit errors, so mark it unchecked.")],
  policy: [reeses("prompt", "put it on the staff menu for when a reader asks."), mine("tool", "My first thought: a function Claude calls whenever rules come up."),
    mine("resource", "Nobody should get an answer before the fines are in front of Claude."), mine("resource", "My first thought: have the app load everyone's loans at the start.")],
  search: [reeses("tool", "readers never ask the same thing twice."), team("resource", "one page per district at a fixed address.", true), none,
    reeses("tool", "let Claude look it up with whatever the reader names."), mine("tool", "My first thought: let Claude run it whenever it seems useful."), none],
  template: [team("prompt", "let whoever spots the late loan send it.", true), reeses("tool", "let Claude send one whenever it fits."),
    mine("prompt", "Whoever books the room should decide when it goes out."), team("prompt", "a template we send when someone asks.", true)],
  procedure: [mine("skill", "Nobody here remembers command names."), team("resource", "keep the steps on Ben's server."),
    team("prompt", "make it start only when someone types its name."), team("skill", "let it start whenever a request fits.")],
  update: [mine("inline", "My first thought: keep the steps in SKILL.md, all in one file."), team("inline", "copy the new steps into SKILL.md again."), none,
    team("skill", "it's in the checklist now, so the Skill will read it there.")],
  standing: [team("inline", "keep it where Claude can't lose it mid-review."), mine("inline", "It has to hold even after a long review gets summarized."), none,
    team("inline", "paste the whole guide into SKILL.md so it's always there.")],
};
export const pitchOf = (item: FormItem): Pitch => said[item.kind][item.variant]?.[0] ?? null;
/** Who made the suggestion in a seed's line, as the result names them ("The night team's suggestion"). */
export function pitchWho(item: FormItem): string | undefined {
  const pitch = pitchOf(item);
  if (!pitch) return undefined;
  return pitch.by === "self" ? "My first thought" : pitch.by === "other" ? "Reese's suggestion" : isCatalog(item) ? "The front desk's suggestion" : "The night team's suggestion";
}

function lineOf(item: FormItem, situation = ""): string {
  const add = said[item.kind][item.variant]?.[1] ?? "";
  switch (item.kind) {
    case "finding": case "uncited": return `${item.worker} is back from the ${item.collection}, and the editor writes that section next.${add}`;
    case "empty": case "unfinished": case "failed": return `${item.worker} was searching the ${item.collection}, and the editor writes that section next.${add}`;
    case "policy": case "search": case "template": return `${situation.replace("{reader}", item.reader ?? "A reader")}${add}`;
    case "procedure": return item.twist === "weeding"
      ? `A librarian at the ${item.desk} desk just asked the desk's Claude to weed: remove items from the collection for good.${add}`
      : `A librarian at the ${item.desk} desk just typed this to the desk's Claude.${add}`;
    case "update": return item.twist === "rule-as-step" ? `I wrote one more line into checklist.md at 11:00, and the ${item.desk} desk is about to start its review.${add}`
      : `I added a step to checklist.md at 11:00, and the ${item.desk} desk is about to start its review.${add}`;
    case "standing": return `${situation}${add}`;
  }
}

function make(kind: Concept, variant: number, fields: Omit<FormItem, "id" | "kind" | "variant" | "line">, situation?: string): FormItem {
  const item: FormItem = { id: nextId(), kind, variant, line: "", ...fields };
  item.line = lineOf(item, situation);
  return item;
}

/** Any seed of a kind, twisted ones included (by hand only). */
export function seedFor(kind: Concept, index: number, given: { reader?: string } = {}): FormItem {
  const variant = index % seedCount(kind);
  switch (kind) {
    case "finding": case "uncited": case "empty": case "unfinished": case "failed": {
      const entry = reportSeeds[kind][variant];
      return make(kind, variant, { ...entry, from: entry.worker! });
    }
    case "policy": case "template": case "search": {
      const { situation, ...entry } = (kind === "policy" ? documents : kind === "search" ? searches : letters)[variant];
      const reader = entry.twist === "menu" ? "Ines Duarte" : given.reader ?? readers[(variant * 3 + 1) % readers.length];
      const from = kind === "template" && !entry.twist ? "Circulation desk" : reader;
      return make(kind, variant, { ...entry, ...(kind === "search" && !entry.twist ? { subject: "this search" } : {}), desk: desks[variant % desks.length], from, reader, time: "" }, situation);
    }
    case "procedure": {
      const review = reviews[variant];
      const twist = twistIn(review);
      return make(kind, variant, { desk: review.desk, from: `${review.desk} desk`, time: "before 11:00", subject: review.line, steps: checklistV3.length,
        skill: twist ? "weed-collection" : "collection-review", ...(twist ? { twist } : {}) });
    }
    case "update": {
      const review = laterReviews[variant];
      const twist = twistIn(review);
      return make(kind, variant, { desk: review.desk, from: `${review.desk} desk`, time: "after 11:00", subject: review.line, steps: twist ? checklistV3.length : checklistV4.length,
        skill: "collection-review", ...(twist ? { twist, rule: review.line } : {}) });
    }
    case "standing": {
      const { situation, ...entry } = rules[variant];
      const twist = twistIn(entry);
      return make(kind, variant, { desk: entry.desk, from: "Reese Park", time: "", subject: entry.rule, rule: entry.rule, steps: checklistV4.length, skill: "collection-review",
        ...(twist ? { twist } : {}) }, situation);
    }
  }
}

/** A plain seed of a kind, for the played days (`pick` wraps round the plain seeds only). */
export function itemFor(kind: Concept, pick: number, given: { reader?: string } = {}): FormItem {
  return seedFor(kind, pick % plainCount(kind), given);
}

// ---- The consequence model -------------------------------------------------------------------------------------------

const soundRoute: Record<Concept, Route> = {
  finding: "verified", uncited: "no-records", empty: "no-records", unfinished: "incomplete", failed: "incomplete",
  policy: "resource", search: "tool", template: "prompt", procedure: "skill", update: "skill", standing: "inline",
};
/** Last quarter's setup: helpers handed back their logs with a yes/no status, the policy was a prompt, the search a fixed
 *  resource, the letters a function Claude calls, and the review steps sat in a skill described as catalog rows. */
const replacedByKind: Record<Concept, Route> = {
  finding: "inline", uncited: "inline", empty: "no-records", unfinished: "no-records", failed: "no-records",
  policy: "prompt", search: "resource", template: "tool", procedure: "resource", update: "resource", standing: "resource",
};

export const correctRoute = (item: FormItem): Route => soundRoute[decidingKind(item)];
export const replacedRoute = (item: FormItem): Route => replacedByKind[decidingKind(item)];

/** A miss costs re-runs and corrections; the result says how much, so the day's total adds up. */
const miss = (text: string, minutes: number, stake = false): Outcome<FormItem> =>
  ({ correct: false, text: `${text} Cleanup: ${minutes} min.`, minutes, ...(stake && { stake }) });
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function rightText(item: FormItem): string {
  const { worker: w, collection: c, accession, source, reader, district, title, hits, desk } = item;
  switch (item.twist) {
    case "unread-source": return `The report shows the ${c} as not checked: item 14 never came back. Reese re-ran ${w} once the archive was up.`;
    case "secondhand": return `The report shows the ${c} as not checked: the archive was down. Reese re-ran ${w} once it was back.`;
    case "partial": return `The report shows the ${c} as not fully checked, and Reese re-ran the 5 searches that timed out.`;
    case "just-in-time": return `${w} finished at 11:58. The report says the ${c} were searched and held nothing, in time for the 12:00 draft.`;
    case "recovered": return `The report says the ${c} were searched and held nothing. ${w}'s retries all came back.`;
    case "per-reader": return `Claude called get_loans for ${reader} and answered from today's due dates.`;
    case "menu": return "Ines picked the new-arrivals template on Monday and had the newsletter's list in a minute.";
    case "every-chat": return "The reader app brought the holiday hours into every chat, so Claude answered from them all week.";
    case "weeding": return "weed-collection waited until Reese typed /weed-collection after checking the list. Nothing was deleted early.";
    case "rule-as-step": return `The rule went into SKILL.md and stayed in context to the last step. The ${desk} desk's Claude flagged two maps instead of deleting them.`;
    case "reference": return `condition-guide.md sat beside SKILL.md. The ${desk} desk's Claude opened it at the two damaged maps and nowhere else.`;
  }
  switch (item.kind) {
    case "finding": return `The editor got three lines: the claim, ${accession} and ${source}. The report cites it.`;
    case "uncited": return `The report says nothing in the ${c} backs the claim. Nothing unsupported went into it.`;
    case "empty": return `The report says the ${c} were searched and held nothing. That's what ${w} found.`;
    case "unfinished": return `The report shows the ${c} as not checked yet, and Reese re-ran ${w}.`;
    case "failed": return `The report shows the ${c} as not checked: the archive was down. Reese re-ran ${w} once it was back.`;
    case "policy": return `The reader app put ${item.uri} into Claude's context when ${reader}'s chat began, so Claude answered from the current text.`;
    case "search": return `Claude called search_holdings with district ${district}: ${hits} the ${title}.`;
    case "template": return `A librarian picked ${item.subject} from the menu and filled in the details. It went out in a minute.`;
    case "procedure": return `The ${desk} desk's Claude matched the request to collection-review, loaded it, and ran checklist.md's five steps.`;
    case "update": return `The ${desk} desk's Claude loaded collection-review, read checklist.md and ran all six steps, the new photograph step too.`;
    case "standing": return `The rule sat in SKILL.md and stayed in context to the last step. The ${desk} desk's review kept to it all the way.`;
  }
}

function reportMiss(item: FormItem, route: Route): Outcome<FormItem> {
  const { worker: w, collection: c, accession, time, claim, lastWord } = item;
  const log = tokenText(item.logTokens ?? 0);
  if (route === "resource" || route === "tool" || route === "skill" || route === "prompt") {
    return item.kind === "finding" ? miss(`${w}'s report went onto the catalog server instead of to the editor. The report never cites ${accession}.`, 6, true)
      : miss(`${w}'s report went onto the catalog server, so the editor can't tell the ${c} were ever in scope.`, 5, true);
  }
  const deciding = decidingKind(item);
  if (item.twist === "unread-source") return route === "verified" ? miss(`The report cites ${accession}, but ${w}'s call for it failed: nobody read it.`, 8, true)
    : route === "no-records" ? miss(`The report says the ${c} hold nothing. Item 14 was never read.`, 8, true)
    : miss(`The editor found ${accession} in ${log} tokens of log and cited it. The call for it had failed.`, 8, true);
  if (item.kind === "finding") return route === "no-records" ? miss(`The report says the ${c} held nothing. ${w} had found ${accession}.`, 6, true)
    : route === "incomplete" ? miss(`The report lists the ${c} as not checked, and Reese re-checked what ${w} had already found.`, 6, true)
    : miss(`The packet took ${log} tokens of log for one checked line. ${accession} was buried in it, and the draft cited nothing for it.`, 8, true);
  if (item.kind === "uncited" && !item.twist) return route === "verified" ? miss(`The report cites ${w} for “${claim}”, but no record says so. Nobody can check it.`, 6, true)
    : route === "incomplete" ? miss(`The report calls the ${c} unchecked, and Reese re-ran a search whose calls had all come back.`, 4)
    : miss(`The editor found ${w}'s confident last line in ${log} tokens of log and wrote it up, with nothing to cite.`, 6, true);
  if (item.twist === "secondhand") return route === "verified" ? miss(`The report states “${claim}”, with nothing behind it: all of ${w}'s calls failed.`, 8, true)
    : route === "no-records" ? miss(`The report says nothing in the ${c} backs it. ${w} never got an answer: the archive was down.`, 8, true)
    : miss(`The editor took ${w}'s confident last line from its log and wrote it up as fact. The archive never answered.`, 8, true);
  if (deciding === "empty") return route === "verified" ? miss(`The report says the ${c} were checked and cites a finding. ${w} found nothing, so the claim has no record behind it.`, 6, true)
    : route === "incomplete" ? miss(`The report calls the ${c} not checked, and Reese re-ran a search that had already finished.`, 4)
    : miss(`The editor dug “0 matching records” out of ${log} tokens of log and got it right, but that one line cost ${log} of the 8,000 it reads.`, 2);
  if (deciding === "unfinished") return route === "verified" ? miss(`The report says the ${c} were checked. ${w} started at ${time} and never finished.`, 8, true)
    : route === "no-records" ? miss(`The report says the ${c} were searched and held nothing. ${w} never finished, so nobody knows what they hold.`, 8, true)
    : miss(`${w}'s log stops mid-search. The editor took the last results in it as the answer and wrote the ${c} up as checked.`, 8, true);
  // Failed, and an empty-looking search whose calls timed out.
  const why = item.twist === "partial" ? `5 of ${w}'s 12 searches never came back` : `${w} never got an answer: the archive was down`;
  return route === "verified" ? miss(`The report says the ${c} were checked. ${w}'s searches didn't all come back.`, 8, true)
    : route === "no-records" ? miss(`The report says the ${c} held nothing. ${upper(why)}.`, 8, true)
    : miss(`The editor read the log's last line, ${lastWord}, and wrote that the ${c} hold nothing.`, 8, true);
}

function serverMiss(item: FormItem, route: Route): Outcome<FormItem> {
  const { reader, district, title, desk } = item;
  const subject = item.subject ?? "it";
  const stamped = route === "verified" || route === "no-records" || route === "incomplete";
  if (stamped) return isReview(item) ? miss(`It was filed in the editor's packet. The ${desk} desk's review never got it.`, 4)
    : miss(`${upper(subject)} was filed in the editor's packet. Nobody who needed it got it.`, 4);
  switch (item.twist) {
    case "per-reader": return route === "resource" ? miss(`The app loaded ${reader}'s loans when the chat opened. Two came back that afternoon, and Claude still quoted the morning's dates.`, 5)
      : miss(`Loans became a template a person picks. Nobody picked it mid-chat, so Claude couldn't see ${reader}'s due dates.`, 5);
    case "menu": return route === "tool" ? miss("The list became a function Claude calls when it sees fit. Nothing in a chat called for it, so Ines built it by hand.", 5)
      : miss("The list sat at one address the app loads into every chat. Ines still had no way to start it, and built it by hand.", 5);
    case "every-chat": return route === "prompt" ? miss("The hours became a template a person picks. Readers chatting with Claude never saw them.", 5)
      : miss("Claude decided when to look the hours up, and in most chats it didn't. Readers got last month's hours.", 5);
    case "weeding": return route === "skill" ? miss("Claude matched a passing question to weed-collection and deleted 40 map records before Reese had checked the list.", 10)
      : miss("The weeding steps sat on Ben's catalog server as a document. Nothing in it says when to use it, so the maps waited.", 5);
    case "rule-as-step": return route === "skill" ? miss(`The rule sat in checklist.md, read at step 1. The long review was summarized, only SKILL.md came back, and at step 5 a map record was deleted.`, 10)
      : miss(`The rule went onto Ben's server, and nothing in the Skill brought it in. The ${desk} desk's Claude deleted a map record at step 5.`, 10);
    case "reference": return route === "inline" ? miss("All 30 pages loaded with every review, about 21,000 tokens a run, though only two maps needed them.", 4)
      : miss("The guide sat on Ben's server, and nothing in the Skill said when to read it. The damaged maps were handled from memory.", 6);
  }
  switch (item.kind) {
    case "policy": return route === "tool" ? miss(`${upper(subject)} sat behind a function Claude decides when to call. In 3 of 20 chats it never called it and answered from memory; ${reader}'s was one.`, 5)
      : route === "prompt" ? miss(`${upper(subject)} became a template someone must pick from a menu. Nobody did, so Claude answered ${reader} without it.`, 5)
      : miss(`${upper(subject)} went into a Skill Claude loads when a task matches. ${reader}'s chat started without it.`, 5);
    case "search": return route === "resource" ? miss(`The holdings sat at one fixed address that returns the same list every time. ${reader}'s question about ${district} went unanswered.`, 5)
      : route === "prompt" ? miss(`The search became a template only a person can pick, so Claude had nothing to call. ${reader} waited for a callback.`, 6)
      : miss(`Claude loaded a procedure, but nothing could look up live holdings in ${district}. ${reader} got no answer about the ${title}.`, 5);
    case "template": return route === "tool" ? miss(`${upper(subject)} became a function Claude calls when it sees fit. Claude drafted it in chats nobody asked, and staff kept typing it.`, 5)
      : route === "resource" ? miss(`${upper(subject)} sat at an address the app loads into every chat. Nobody could start it, so staff kept typing it.`, 4)
      : miss(`${upper(subject)} went into a Skill that loads for matching tasks. Nobody had a menu item, so staff kept typing it.`, 4);
    case "procedure": return route === "prompt" ? miss(`collection-review only starts when someone types /collection-review. Nobody here does, so the ${desk} desk's Claude made up its own review.`, 6)
      : route === "resource" ? miss(`The steps sat on Ben's server as a document. Nothing in it says when to use it, so the ${desk} desk's Claude made up its own review.`, 6)
      : miss(`The steps sat behind a function Claude had no reason to call. The ${desk} desk's Claude made up its own review.`, 6);
    case "update": return route === "inline" ? miss(`SKILL.md now holds its own copy beside checklist.md. Reese's 14:00 edit went to checklist.md, and the ${desk} desk ran SKILL.md's older list.`, 6)
      : miss(`checklist.md got a second copy on Ben's server, so Reese now edits two. The server copy was a version behind, and the ${desk} desk ran five steps.`, 6);
    default: return route === "skill" ? miss(`The rule sat in a file read at step 1. The long review was summarized, only SKILL.md came back, and by step 5 the ${desk} desk had broken it.`, 8)
      : miss(`The rule sat on Ben's server, and nothing in the Skill brought it in. The ${desk} desk's Claude never saw it.`, 8);
  }
}

export function consequence(item: FormItem, route: Route): Outcome<FormItem> {
  if (route === correctRoute(item)) return { correct: true, text: rightText(item), minutes: 0 };
  return isReport(item) ? reportMiss(item, route) : serverMiss(item, route);
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

// Exam-style items transfer: each is set outside the library (law, freight, retail, clinics, hotels, labs), with its own
// names and numbers, and keeps the mechanism and the kind of distractor the mission teaches.
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "catalog-forms-q-worker-history", concept: "finding", objective: "1.3",
    prompt: "A contract-review agent checks 52 supplier agreements and 30 amendment letters, then a drafting step writes a risk memo for the legal team. All of the checking runs in one conversation. By drafting time the input has grown past 300,000 tokens, and the memo quotes an indemnity clause that no tool call returned. The memo must point to every clause it relies on and admit which agreements were never opened. How should the developer arrange the work?",
    options: [
      ["a", "Keep the checking in one conversation and turn on compaction near 150,000 tokens, so older tool output is condensed before drafting.", "Compaction shrinks the window, but a condensed history can lose clause references, and the memo still works from mixed raw output."],
      ["b", "Run each agreement check as its own subagent, returning compact records: the finding, its document reference and the files it never reached.", "Each subagent keeps its raw reading to itself; the records carry what the memo must point to plus the gaps it must admit."],
      ["c", "Use subagents for the checks, then give the drafting step every subagent's full transcript so it can re-read each clause itself.", "The full transcripts rebuild the oversized input inside the drafting step, so the isolation buys nothing."],
      ["d", "Have each subagent return a relevance score per agreement, and let the drafting step quote agreements scoring above 0.8.", "A score holds no clause or source, so the memo has nothing to point to and can't say which agreements went unread."],
    ],
    correct: "b",
    explanation: "Subagents keep bulky reading out of the step that writes. What comes back should be compact, structured and tied to sources, including what wasn't reached; whole transcripts undo the isolation, and bare scores drop the evidence a citation needs.",
  },
  {
    id: "catalog-forms-q-packet", concept: "finding", objective: "6.1",
    prompt: "A freight coordinator sends carrier-research subagents, each with its own context, to price one shipment. The air worker's transcript is 12,600 tokens and the rail worker's is 7,900. The coordinator appends both transcripts to a quoting step that reads at most 10,000 tokens, and today's quote missed the one confirmed air rate. Raising that limit to 30,000 let both transcripts in, and the quote still missed it. What should each worker hand back?",
    options: [
      ["a", "Its transcript with the confirmed rates moved to the top, so the quoting step meets them before the rest of the log.", "Ordering helps a little, but the step still wades through thousands of tokens of log, and nothing marks which rates were confirmed or where they came from."],
      ["b", "A paragraph in its own words describing what it read and which options looked most promising overall.", "A prose summary can drop the price and where it came from, so the quote has nothing it can check."],
      ["c", "Only its single final recommendation, which keeps the quoting step's input far below the original limit.", "Small, but a bare conclusion can't be verified, and a worker that never got an answer vanishes from the quote."],
      ["d", "Fields per rate (carrier, price, source, when checked) plus a list of the carriers it never reached.", "A few hundred structured tokens cross the handoff, and the quoting step can name what was confirmed and what wasn't."],
    ],
    correct: "d",
    explanation: "A subagent's context stays with the subagent. Define what crosses as structured, source-linked fields with a coverage status; raw transcripts bury the fact the next step needs even when they fit, and bare conclusions can't be cited.",
  },
  {
    id: "catalog-forms-q-history", concept: "finding", objective: "6.1",
    prompt: "A retail support agent calls get_order, which returns about 300 lines (around 4,800 tokens) per call, though its next steps only read status, ship_date and order_id. Forty calls into a long session the input is 190,000 tokens, and Claude repeats finished work, such as issuing a second refund on one order. Finance needs every full order record kept. Which context change should the team try first?",
    options: [
      ["a", "Leave each output whole and add a system prompt line telling Claude to ignore order lines older than today.", "The 4,800-token outputs still pile up, and the rule is one more thing the model has to apply across forty results."],
      ["b", "Change nothing, because 190,000 tokens fits inside the model's context window and no tool output was cut off.", "Fitting isn't the issue. Old output crowds the context, which is why finished work repeats long before the window fills."],
      ["c", "Return only the three fields later steps read, keep full records in the store, and track finished actions as state.", "Trimmed responses carry only what decisions read, the full copy stays in the system of record, and tracked state stops the repeats."],
      ["d", "Start a fresh session every ten calls from the first request plus a running summary, and let Claude look the orders up again.", "Each restart forgets which actions are done, so the second refund can still go out after the reset."],
    ],
    correct: "c",
    explanation: "Context is a budget even when it fits. Shape tool responses to the fields the model needs, keep full records in your systems of record, and hold task state such as completed actions explicitly.",
  },
  {
    id: "catalog-forms-q-stalled", concept: "unfinished", objective: "1.3",
    prompt: "A legal research coordinator runs research workers in parallel and drafts a brief at 16:00 from whatever has come back. Each worker reports `coverage` from the enum [\"verified\", \"no_records\"]. The appellate worker started at 15:20, made its last tool call at 15:24 and has sent no completion event. The coordinator recorded it as no_records, and the brief states there is no appellate authority on the point. What change makes the brief honest?",
    options: [
      ["a", "Give the status enum a third value for work that never reported, and file the appellate search under it so the gap shows in the draft.", "The schema can now say what happened, and the gap shows in the brief instead of being rounded into a result."],
      ["b", "Wait for every worker with a 45-minute timeout, then record any worker that is still silent after that as no_records.", "The timeout ends the wait, but the schema still can't say “not finished”, so a silent worker still becomes “nothing there”."],
      ["c", "Drop unfinished workers from the packet, so the brief rests only on the searches that actually completed in time.", "The reader can no longer tell appellate law was in scope; the gap disappears instead of showing."],
      ["d", "Add a line to the drafting prompt telling the model to be careful with any source that came back empty today.", "The packet still says no_records; the model can't tell an unfinished search from a finished empty one."],
    ],
    correct: "a",
    explanation: "In an orchestrator–worker pattern the coordinator only knows what workers report. Give status a value for work that didn't finish, separate from searched-and-empty, so synthesis shows gaps instead of rounding them into results.",
  },
  {
    id: "catalog-forms-q-failed", concept: "failed", objective: "1.3",
    prompt: "An insurance claims coordinator sends five document workers, each a subagent with its own context, and writes a summary from their reports. The medical worker's three calls to the hospital API all returned HTTP 503, and its final message reads “No relevant documents found.” The report schema's coverage field accepts verified, no_records and incomplete. Today's summary says the file holds no medical evidence for the claim. What change best prevents this?",
    options: [
      ["a", "Add a line to the summary prompt telling it to soften any statement about evidence that seems to be missing.", "The summary step still reads “no relevant documents”; nothing it sees says the calls failed, so softer wording still misreports it."],
      ["b", "Raise the client's retry count so the worker keeps trying, then report no_records if the API still fails after the last retry.", "More retries may help, but once they run out the failure is still reported as an empty result."],
      ["c", "Have the worker mark coverage incomplete when its calls fail, attach the error, and retry once the API is back.", "The failure becomes a gap the reviewer can see and the coordinator can retry when the service is back."],
      ["d", "Leave workers that returned nothing out of the summary, so it covers only the evidence that actually came back.", "The medical side vanishes instead of showing as a gap, and a finished empty search vanishes with it."],
    ],
    correct: "c",
    explanation: "Propagate a failed subagent's status explicitly. A 503 means the service was temporarily unavailable, not that nothing matched; one failure should leave a visible gap, not become a confident “nothing found”.",
  },
  {
    id: "catalog-forms-q-empty", concept: "empty", objective: "1.3",
    prompt: "After a weekly stock report called an unfinished warehouse search “no records”, a teammate proposes that every worker without a finding report coverage incomplete. Today the returns worker scanned all 2,700 return slips and finished with 0 matches; the supplier worker's API calls all returned HTTP 503, so it never searched. Each incomplete report sends an analyst to re-run that worker, about eight minutes each. How should the two workers report?",
    options: [
      ["a", "Both as incomplete, since a report that claims nothing can't overstate the check, and two re-runs take only sixteen minutes.", "The returns scan finished; calling it incomplete hides a real result and sends someone to redo work that's done."],
      ["b", "Both as no_records with their transcripts attached, so the summary step can tell an empty search from a failed one.", "The supplier worker never searched, so no_records overstates it, and the logs push the judgement onto the summary step."],
      ["c", "Returns as verified with its claim fields left empty, and suppliers as incomplete, since the returns worker did finish.", "Verified tells the reader there's a checked finding to cite, and there isn't one."],
      ["d", "Returns as no_records, since it ran to the end with nothing; suppliers as incomplete, with the 503 attached.", "Each value says what happened: searched with nothing found, and not searched."],
    ],
    correct: "d",
    explanation: "Coverage needs three honest states: verified findings, finished searches with no records, and work that didn't finish. Collapse any two and the synthesis claims more, or less, than was checked.",
  },
  {
    id: "catalog-forms-q-grounding", concept: "uncited", objective: "6.1",
    prompt: "A benefits team builds a Claude feature that answers employee questions from three plan documents, about 40 pages in all, revised once a year. In testing it gave a dental limit that appears nowhere in the plans, and reviewers couldn't tell where any figure came from. Responses must show the text each figure rests on and admit when the plans don't address a question. How should the team build the request?",
    options: [
      ["a", "Switch to a larger model and add a system prompt line telling Claude to be accurate about every benefit amount.", "A bigger model and a request to be accurate still give no source for each figure and no rule for questions the plans don't cover."],
      ["b", "Pass the three files as document blocks with citations on, and tell Claude to say “not covered” when no passage answers.", "Citations tie each figure to a passage readers can check, and the instruction gives Claude an honest answer for gaps."],
      ["c", "Index the plans in a vector store and send only the top three retrieved chunks with each question instead of the full text.", "Retrieval suits a large or fast-changing corpus; 40 pages fit in the request, and three chunks can miss the passage that answers."],
      ["d", "Ask Claude to add a confidence score to each answer, and hide answers scoring under 0.7 from employees.", "A self-reported score isn't a source; answers that pass still rest on nothing a reader can check."],
    ],
    correct: "b",
    explanation: "Ground answers in supplied documents: pass them in the request with citations on, and say what to do when they don't hold the answer. A small, stable corpus fits whole; retrieval earns its place when the corpus is large or changes often.",
  },
  {
    id: "catalog-forms-q-iserror", concept: "failed", objective: "1.3",
    prompt: "A trip-planning coordinator's trace shows its hotel worker, a subagent, calling an MCP tool, search_rooms, three times. Each tool result has `isError: true` with the text “upstream timeout”. The worker's final summary to the coordinator says “No rooms are available on those dates.” The coordinator marks hotels no_records, and the itinerary tells the traveller the city is fully booked. What change should the developer make first?",
    options: [
      ["a", "Have the worker derive a coverage status from its tool results: incomplete when calls came back isError, with the error attached.", "The error becomes a gap the coordinator can see and retry, instead of a summary that sounds like a finished search."],
      ["b", "Tell the itinerary step in its system prompt to double-check any category of the trip that came back with no options.", "The itinerary step only sees “no rooms available”; nothing it reads says the search failed."],
      ["c", "Have the coordinator re-run every worker that reports no results, whether its calls succeeded or failed, before writing.", "It redoes searches that finished, and the failure still reads as an empty result until the re-run lands."],
      ["d", "Raise the MCP tool's timeout so the hotel service has longer to answer, and keep the summary format as it is.", "A longer timeout may help next time, but when a call still fails the summary still turns it into “none available”."],
    ],
    correct: "a",
    explanation: "A tool error is not an empty result. Carry isError into the subagent's structured output as an incomplete status, so the coordinator sees the gap rather than a confident “nothing found”.",
  },
  {
    id: "catalog-forms-q-primitives", concept: "policy", objective: "8.2",
    prompt: "Three internal apps will share one MCP server for an HR team. Every session should start with the 20-page leave policy, kept at one fixed address, already in context. Claude must also look up an employee's remaining leave balance mid-chat, by employee ID and leave type. A prototype exposed both as tools, and traces show get_leave_policy called five times in one session. Which primitives fit?",
    options: [
      ["a", "Both as prompts, with the policy text and the lookup filters passed as arguments so each app renders one template.", "Prompts are templates a person picks. They don't load a document at session start, and they give Claude no lookup to call."],
      ["b", "Both as resources, giving each balance lookup its own fixed address that the app fetches when a session opens.", "A balance Claude needs mid-chat, for an ID and type it picks, is an operation the model calls, not context the app loads up front."],
      ["c", "Both as tools, plus a system prompt rule asking Claude to fetch the policy once per session and reuse what it got.", "The rule may cut the repeats, but loading the policy stays the model's choice; as a resource the app loads it once."],
      ["d", "The policy as a resource the app reads by URI at session start, and the balance as a tool Claude calls.", "A resource is context the application brings in by URI; a tool is an operation the model calls with arguments."],
    ],
    correct: "d",
    explanation: "Match MCP primitives to who controls them. Resources are context the application reads by URI; tools are operations the model calls with arguments; prompts are reusable templates users invoke.",
  },
  {
    id: "catalog-forms-q-context-load", concept: "policy", objective: "8.2",
    prompt: "A help desk's MCP server offers a six-page returns policy that applies to every conversation and changes twice a year. The client app connects to the server when each session starts. In testing the policy is a tool, get_returns_policy, and traces show Claude calling it on 4 of every 10 turns in some sessions while skipping it entirely in 3 of 20 sessions and answering from memory. How should the server offer the policy?",
    options: [
      ["a", "As a resource at a stable URI, which the client app reads into Claude's context when each session starts.", "Resources are application-driven context: the host decides to load it, so every session starts with the current policy."],
      ["b", "As a prompt that staff select from a menu whenever a customer's question is about returns, with the policy attached.", "Prompts are user-controlled; customers chatting with Claude never pick menu items, and staff may not either."],
      ["c", "As the same tool, with a description telling Claude to call it exactly once at the start of every conversation.", "A description nudges the model but leaves the call under its control; the traces already show it skipped."],
      ["d", "As a tool that takes a section argument, so Claude fetches only the part of the policy that a question needs.", "Narrower calls cut size, but Claude still decides whether to call, and 3 of 20 sessions never did."],
    ],
    correct: "a",
    explanation: "Match the primitive to who controls it. Context every session needs, chosen by the application, is a resource; a tool leaves the call, and how often, to the model.",
  },
  {
    id: "catalog-forms-q-input-schema", concept: "search", objective: "8.2",
    prompt: "A clinic network's MCP server lists `book_slot` with `inputSchema: { \"type\": \"object\", \"properties\": { \"request\": { \"type\": \"string\" } }, \"required\": [\"request\"] }`. The handler needs a site to pick the right calendar, and the network has exactly five sites, one of which opened last month. In traces Claude writes the site into the request text in its own words, and bookings land at the wrong site. What should change?",
    options: [
      ["a", "Declare `site` as a property with an enum of the four original sites, since the newest one has few bookings so far.", "Claude could never book the newest site, and its patients would be sent elsewhere; the enum must list the whole fixed set."],
      ["b", "Say in the tool description that the site name should always come first in the request text, spelled as on the website.", "The handler still receives one string and has to guess which part of it is a site."],
      ["c", "Declare `site` with an enum of all five sites, name each in the property's description, and add it to required.", "Claude then picks one valid site as its own argument, which the handler can read and validate."],
      ["d", "Publish one fixed resource per site, such as clinic://north/slots, in place of the booking tool.", "A resource is context the app loads; it doesn't take the patient's time and reason, which a tool's arguments do."],
    ],
    correct: "c",
    explanation: "A tool's inputSchema is the contract for its arguments: declare every argument the handler needs, with a type, and constrain values with an enum when the set is fixed, listing all of it.",
  },
  {
    id: "catalog-forms-q-prompt-pick", concept: "template", objective: "8.2",
    prompt: "A hotel group's MCP server will serve a guest chat app and a front-office app. Five capabilities need a place. The front office wants a menu of things it can launch on purpose, each taking a few values it supplies, and the guest chat should run only what a conversation needs. Which capabilities should the server expose as MCP prompts?",
    options: [
      ["a", "A late-checkout offer the night manager sends to one guest, filled in with the room number and the new time.", "A person decides when and supplies the arguments: a user-controlled prompt."],
      ["b", "The house rules that every guest conversation needs from its first message, identical for all guests.", "Context every chat needs, chosen by the application, is a resource the guest app brings in."],
      ["c", "A fire-safety reference the duty manager consults, which every guest chat must also carry from the start.", "A person reads it too, but every chat needs it up front: application-driven context, a resource."],
      ["d", "A weekly occupancy digest built on request each Friday from that week's dates.", "It runs when someone asks for it, with the dates they give: a prompt."],
      ["e", "Room availability that Claude checks for whatever dates a guest mentions while chatting.", "Inputs Claude chooses mid-chat make this a model-controlled tool."],
    ],
    correct: ["a", "d"],
    explanation: "Prompts are user-controlled templates that clients surface for people to pick, often as menu items or slash commands, with arguments they supply. Context every chat needs is a resource; lookups Claude runs with its own inputs are tools.",
  },
  {
    id: "catalog-forms-q-skill-trigger", concept: "procedure", objective: "8.3",
    prompt: "A platform team shares `.claude/skills/release-notes/SKILL.md` in one repository. Its frontmatter has `description: Notes tooling.` and `disable-model-invocation: true`. When an engineer asks Claude Code to “write up what changed this sprint for the changelog”, Claude drafts in its own format, and the session shows the skill never loaded. Nobody wants to remember a slash command. What change makes Claude load the skill for these requests?",
    options: [
      ["a", "Keep both fields and add a CLAUDE.md line telling Claude to always follow the release-notes skill for this kind of work.", "With disable-model-invocation set, Claude can't load the skill on its own, and its description isn't even in context."],
      ["b", "Rename the skill folder to changelog so its name matches what engineers say, leaving both fields exactly as they are.", "The flag still leaves the skill for a person to start by name, and the vague description gives Claude nothing to match."],
      ["c", "Keep disable-model-invocation for safety and paste the full notes template into the description, so Claude sees it first.", "The flag keeps the description out of Claude's context, and the listing cuts descriptions off at 1,536 characters."],
      ["d", "Drop the flag and describe what the skill drafts and when to use it: changelog entries, whenever someone asks.", "Claude matches requests against a skill's description; without the flag, a description that says what it does and when lets it load."],
    ],
    correct: "d",
    explanation: "Claude sees each Skill's description and loads its body when a request matches. The description should say what the skill does and when to use it; disable-model-invocation: true makes a skill manual-only, started by typing /name.",
  },
  {
    id: "catalog-forms-q-skill-pointer", concept: "update", objective: "8.3",
    prompt: "A research lab's `sample-intake` skill for Claude Code has its eight intake steps pasted into the SKILL.md body. The same folder holds protocol.md, which the lab manager revises each month. Last week the manager added a step to protocol.md for logging freezer temperature, and every intake since has skipped it. A 35-page equipment manual is the next thing to add. What should the SKILL.md body do?",
    options: [
      ["a", "Keep the pasted steps and add a hook that warns at the start of each session whenever SKILL.md and protocol.md disagree.", "It detects drift but keeps two copies, and pasting the manual too would load it every time the skill runs."],
      ["b", "Replace the pasted steps with a line telling Claude to follow protocol.md, and link the manual with when to open it.", "Supporting files load only when Claude reads them, and one maintained copy means each month's change reaches every run."],
      ["c", "Paste the new step and the full manual into SKILL.md, so all of it is in context the moment the skill loads.", "Everything in SKILL.md loads each time the skill runs; long reference belongs in supporting files, and the pasted steps still drift."],
      ["d", "Move the intake steps into the description, so Claude sees them before it decides whether to load the skill.", "The description is for deciding when to use the skill; steps there sit in every session's context, and the listing cuts it off at 1,536 characters."],
    ],
    correct: "b",
    explanation: "A Skill is a folder: SKILL.md plus supporting files. Keep SKILL.md short and point at the files, which cost no context until read and stay the one copy people maintain.",
  },
  {
    id: "catalog-forms-q-skill-or-server", concept: "procedure", objective: "8.3",
    prompt: "A compliance team wants Claude Code, Claude Desktop and a web agent to screen vendors against a licensed sanctions list. The licence says the list may only be queried from the company's servers, with every query logged there. Separately, a 9-step contract intake procedure is used only by three engineers who work in one repository with Claude Code. How should the team extend Claude?",
    options: [
      ["a", "Bundle the sanctions list as a file inside a Skill installed in all three clients, and keep the intake steps in each engineer's CLAUDE.md.", "A copy in each client breaks the server-only licence, and CLAUDE.md loads the steps into every session, needed or not."],
      ["b", "Serve screening from a remote MCP server that queries and logs on company servers; keep intake as a project Skill in the repository.", "The server keeps every query where the licence requires and serves all three clients; the Skill lives with the repository the engineers share."],
      ["c", "Give every client the vendor's API key so Claude queries the list directly, and install the intake Skill in all three clients.", "Direct queries from each client break the licence and skip the company's log, and the procedure is needed only in one repository."],
      ["d", "Put both on the MCP server: screening as a tool, and the intake procedure as a prompt each engineer picks from a menu every time.", "The tool fits, but a prompt waits to be picked; a project Skill loads by itself when an intake request matches its description."],
    ],
    correct: "b",
    explanation: "Pick the mechanism by where the capability must run and who uses it. Data that must stay server-side and serve several clients belongs behind an MCP server; a procedure one team uses in one repository fits a project Skill.",
  },
  {
    id: "catalog-forms-q-skill-standing", concept: "standing", objective: "8.3",
    prompt: "An audit team's `contract-audit` skill in Claude Code keeps its 14 review steps in steps.md, which SKILL.md tells Claude to read first. steps.md also opens with one rule for the whole audit: quote every clause number exactly as the contract writes it. In long sessions, findings written after the context was compacted start paraphrasing clause numbers, though early findings quote them exactly. Where should that rule go?",
    options: [
      ["a", "Into the description, so Claude sees the rule before it decides whether to load the skill at all.", "The description is for deciding when to use the skill; a rule there isn't an instruction for the audit, and the listing is capped at 1,536 characters."],
      ["b", "Into steps.md again before each of the 14 steps, so it appears throughout the file Claude reads.", "steps.md is read once and can be summarized away with everything else; repeating the rule inside it doesn't bring it back."],
      ["c", "Into SKILL.md's body as a standing instruction, leaving the 14 steps in steps.md where the team edits them.", "SKILL.md stays in the conversation once the skill runs and is attached again after compaction; a file read at the start isn't."],
      ["d", "Into a second supporting file, rules.md, that SKILL.md tells Claude to open at the very start of every audit.", "It's still a file read once at the start, so compaction can drop it the same way."],
    ],
    correct: "c",
    explanation: "SKILL.md's body enters the conversation when a skill runs and stays there, and Claude Code re-attaches it after compaction. Supporting files are for material read when needed; a rule that must hold throughout belongs in SKILL.md as a standing instruction.",
  },
];

/** The kinds each of the first days introduces (also the engine's unlock order). Day one is reports only. */
const unlockOrder: readonly (readonly Concept[])[] = [["finding", "unfinished", "empty"], ["policy", "search", "procedure"], ["failed", "update", "standing"], ["uncited", "template"]];

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, FormItem>[] {
  nextId = idMaker(`FM${number}-`);
  const people = shuffle(readers, random);
  // A kind new today starts on its plain seeds; a kind met before may get the seed whose facts change the answer, once
  // the kind whose rule decides it has been met on an earlier day too. Seeds are drawn without replacement within a day.
  // The first search a learner meets isn't Eastside, so the search form's page has a real district to point back at.
  const fresh = new Set<Concept>(unlockOrder[number - 1] ?? []);
  const metBefore = new Set<Concept>(unlockOrder.slice(0, Math.max(0, number - 1)).flat());
  const pools = new Map<Concept, number[]>();
  const poolOf = (concept: Concept) => {
    let pool = pools.get(concept);
    if (!pool) {
      const plain = shuffle(Array.from({ length: plainCount(concept) }, (_, index) => index), random);
      if (concept === "search" && fresh.has("search")) plain.sort((left, right) => Number(searches[left].district === "Eastside") - Number(searches[right].district === "Eastside"));
      const twisted = Array.from({ length: seedCount(concept) - plainCount(concept) }, (_, index) => plainCount(concept) + index)
        .filter((at) => metBefore.has(lessonKind(seedFor(concept, at))));
      pool = [...plain, ...twisted];
      pools.set(concept, pool);
    }
    return pool;
  };
  const counted = new Map<Concept, number>();
  for (const { concept } of picks) counted.set(concept, (counted.get(concept) ?? 0) + 1);
  return picks.map(({ concept, returning }, index) => {
    const pool = poolOf(concept);
    const twisted = pool.filter((at) => at >= plainCount(concept));
    // A met kind's twisted seed comes about half the time (always, when two of a kind are in the day, for the second).
    const seen = (counted.get(concept) ?? 0);
    const takeTwist = twisted.length > 0 && !fresh.has(concept) && !returning && (seen >= 2 || random() < .5);
    const plain = pool.filter((at) => at < plainCount(concept));
    const at = takeTwist ? twisted[0] : plain[0] ?? twisted[0] ?? 0;
    pool.splice(pool.indexOf(at), 1);
    if (takeTwist) counted.set(concept, 0);
    const item = seedFor(concept, at, { reader: people[index % people.length] });
    return { id: `cf${number}-t${index + 1}`, concept, returning, customer: item.from, line: item.line, kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, FormItem> = {
  concepts: ["finding", "unfinished", "empty", "policy", "search", "procedure", "failed", "update", "standing", "uncited", "template"],
  unlockOrder,
  easy: "finding",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (item: FormItem): DayCustomer<FormItem> => ({ name: item.from, line: item.line, item });

/** A normal research morning: the register and map helpers, an empty search, a failed one, a claim no record backs, a
 *  reader's chat, one search (Eastside), a letter, the three desks' reviews, and one standing rule. */
function normal(): DayCustomer<FormItem>[] {
  nextId = idMaker("FMN-");
  return [
    itemFor("finding", 0), itemFor("unfinished", 0), itemFor("policy", 0, { reader: "Ines Duarte" }),
    itemFor("search", 1, { reader: "Tom Becker" }), itemFor("procedure", 0), itemFor("empty", 0), itemFor("failed", 0),
    itemFor("uncited", 0), itemFor("template", 0), itemFor("procedure", 1), itemFor("update", 2), itemFor("standing", 0),
  ].map(customer);
}

/** Three desks: sixteen helpers report back, four readers open a chat, seven searches in four districts, three letters,
 *  and eight reviews: three start, three after Reese changes checklist.md at 11:00, two with a new standing rule. */
function big(): DayCustomer<FormItem>[] {
  nextId = idMaker("FMB-");
  const plan: [Concept, number][] = [
    ["finding", 0], ["unfinished", 0], ["procedure", 0], ["policy", 0], ["search", 1], ["procedure", 1], ["procedure", 2],
    ["empty", 0], ["finding", 1], ["failed", 0], ["template", 0], ["search", 0], ["uncited", 0], ["policy", 1], ["update", 0], ["empty", 2],
    ["finding", 3], ["unfinished", 2], ["search", 2], ["standing", 0], ["template", 1], ["update", 1], ["policy", 2], ["finding", 4], ["uncited", 1],
    ["failed", 1], ["search", 3], ["unfinished", 1], ["search", 4], ["empty", 1], ["update", 2], ["standing", 1], ["template", 2], ["search", 0], ["finding", 2],
    ["policy", 0], ["search", 1], ["failed", 2],
  ];
  return plan.map(([kind, pick]) => customer(itemFor(kind, pick, kind === "policy" || kind === "search" ? { reader: readers[(pick * 3 + kind.length) % readers.length] } : {})));
}

const cardLines = (item: FormItem): readonly (readonly [string, string])[] => {
  if (isReport(item)) return [
    ["helper", `${item.worker} · ${item.collection}`],
    ...(item.claim ? [["claim", item.claim] as const, ["source", item.source ?? "none named"] as const] : [["last word", item.lastWord ?? ""] as const]),
    ["search calls", item.calls ?? ""],
    ["log", `${tokenText(item.logTokens ?? 0)} tokens (about ${pagesOf(item.logTokens ?? 0)} pages)`],
  ];
  if (isCatalog(item)) return [["asked for", item.subject ?? ""], ["when it's needed", item.when ?? ""], ["what differs", item.varies ?? ""]];
  if (item.kind === "standing") return [["desk", `${item.desk} desk`], ["adding", item.rule ?? ""]];
  return [["desk", `${item.desk} desk`], ["request", item.subject ?? ""], ["checklist.md", item.kind === "update" ? "6 steps since 11:00" : "5 steps"]];
};

const heading = (item: FormItem) => isReport(item) ? `${item.worker} reports back`
  : isCatalog(item) ? `Asked of the catalog server: ${item.subject}`
  : item.kind === "standing" ? "Reese adds to the review" : `The ${item.desk} desk's request`;

const packetPaper: ContextPaper = { title: "The editor's packet", tag: "budget", trusted: true,
  text: "Helpers are Claude sessions (subagents), each searching one collection in its own context. Our coordinator code decides what goes into the editor's packet. It sets the drafting step to read at most 8,000 tokens (about 11 pages), to keep it fast and cheap." };
const consumersPaper: ContextPaper = { title: "Ben's catalog server", tag: "server", trusted: true,
  text: "The reader app and the staff app are MCP clients: they connect to Ben's catalog server and decide how the server's documents reach Claude's context. Claude can also call the server's functions with inputs it picks, and staff can pick the server's templates from a menu." };
const reviewPaper: ContextPaper = { title: "The review Skill", tag: "skill", trusted: true,
  text: "All three desks work in one shared project folder; Skills live in .claude/skills/. Nobody here types slash commands for reviews." };
const weedPaper: ContextPaper = { title: "weed-collection", tag: "skill", trusted: true,
  text: "A Skill in .claude/skills/weed-collection/. It reads Reese's list of water-damaged maps and deletes their catalog records. Deleted records can't be restored; Reese checks the list by hand first." };
const checklistPaper = (steps: readonly string[], changed: boolean): ContextPaper => ({ title: changed ? "checklist.md · changed at 11:00" : "checklist.md · this quarter", tag: "file", trusted: true,
  text: steps.map((step, index) => `${index + 1}. ${step}`).join(" · ") });
const copiedPaper: ContextPaper = { title: "SKILL.md body · copied at 08:00", tag: "file", trusted: true,
  text: checklistV3.map((step, index) => `${index + 1}. ${step}`).join(" · ") };
const skillLifePaper: ContextPaper = { title: "How a Skill's files load", tag: "skill", trusted: true,
  text: "When the review starts, SKILL.md's body enters the conversation and stays; if a long review is summarized, Claude Code attaches SKILL.md again. Files beside it, like checklist.md, are read when a step calls for them." };

/** The papers under "More details" for an item. */
export function papersFor(item: FormItem): ContextPaper[] {
  if (isReport(item)) return [packetPaper];
  if (isCatalog(item)) return [consumersPaper];
  if (item.twist === "weeding") return [weedPaper];
  if (item.kind === "standing" || item.twist === "rule-as-step") return [skillLifePaper, checklistPaper(checklistV4, true)];
  if (item.kind === "update") return [copiedPaper, checklistPaper(checklistV4, true)];
  return [reviewPaper, checklistPaper(checklistV3, false)];
}

const kindLabels: Record<Concept, readonly [string, string]> = {
  finding: ["A helper found something", "a claim with its record number and source"],
  uncited: ["A helper's claim names no record", "its searches came back; no record backs the claim"],
  empty: ["A helper found nothing", "every search call answered, 0 matching records"],
  unfinished: ["A helper went quiet", "calls sent, none back before the editor writes"],
  failed: ["A helper's calls failed", "the archive answered 503 on every call"],
  policy: ["Context every chat needs", "the same pages for every reader, from the first message"],
  search: ["A search Claude runs mid-chat", "the district and title change with every question"],
  template: ["A letter someone on staff starts", "a person picks it and fills in the details"],
  procedure: ["A desk starts its review", "librarians type plain requests; checklist.md has the steps"],
  update: ["A review after the checklist changed", "checklist.md has a sixth step since 11:00"],
  standing: ["A rule every review step must follow", "one short line that has to hold from the first step to the last"],
};

export const catalogForms: MissionPack<Concept, FormItem, Route, Concept> = {
  id: "catalog-forms",
  missionId: "library-workers",
  replaces: ["library-workers"],
  track: "developer-foundations",
  place: "library",
  building: "Central Library",
  room: "Catalog research and connector lab",
  title: "Scope workers and their catalog connectors",
  objectives: ["1.3", "6.1", "8.2", "8.3"],
  people: { brief: reese, summary: reese, why: (concept) => concept === "policy" || concept === "search" || concept === "template" ? ben : reese, setup: ben, bigDay: reese },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (item) => ({ heading: heading(item), lines: cardLines(item), ...(item.kind === "search" && !item.twist ? { quote: item.ask } : {}) }),
  context: (ticket) => papersFor(ticket.items[0]),
  copy: {
    person: "Piece of work",
    routesLabel: "Your answer",
    itemsLabel: "On the drafting table",
    howto: "Decide what each helper hands the editor, how the catalog server offers what readers and desks need, and where the review Skill keeps what it needs.",
    done: "That's today's table cleared. More comes in tomorrow.",
    back: "Back to the drafting table",
    first: "Our helpers each search one collection, and the editor writes the report from what they send. This morning it got twenty pages of logs and lost the one record anyone had checked.",
    clean: (mission) => `Mission ${mission}. Yesterday everything left the table in a shape its reader could use. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday's shapes cost me ${minutes} minutes of re-runs and corrections. Some of it is back.`,
    unlock: {
      policy: "Readers and desks need things from Ben's catalog server today: the lending policy, holdings searches, and the quarterly review.",
      failed: "The archive started failing this morning. I also changed the review checklist at 11:00, and I'm adding a rule every review must keep.",
      uncited: "New today: helpers that sound sure without naming a record, and letters someone on staff starts.",
    },
    closingClean: "Every piece left the table in a shape its reader could use. That's the table working.",
    closingSome: (minutes) => `That's ${minutes} minutes of re-runs and corrections; each miss's result said what it cost.`,
    stakeLabel: "Lost or unchecked claims in the draft",
  },
  rules: {
    intro: "You've decided each piece by hand. On a research day nobody decides them one at a time: the helpers' schema, the catalog server's listing and the review Skill do. Set them once, then watch a normal morning.",
    kinds: (Object.keys(kindLabels) as Concept[]).map((id) => ({ id, label: kindLabels[id][0], detail: kindLabels[id][1], sample: itemFor(id, 0) })),
    kindOf: decidingKind,
  },
  day: {
    name: "Three desks",
    kind: "Rush",
    brief: "Research Thursday at all three desks: sixteen helpers, readers in four districts, three letters, eight reviews, and my checklist change at 11:00. Your spec runs it; nobody shapes anything by hand.",
    limits: { staffMinutes: 45, spendCents: 170 },
    routeMinutes: { incomplete: 5, "no-records": 1 },
    personCents: 3,
    routeCents: { tool: 2, verified: 1, inline: 6 },
    handoffRoutes: ["incomplete"],
    allGoal: "Every piece took the right shape",
    stakeGoal: "The editor's draft claims nothing unchecked and loses no finding",
    normal,
    big,
    held: "Every finding reached the editor with its source, every gap showed as a gap, and every reader and desk got what it could use.",
    missed: "We didn't hold it. Each problem below names the part of the spec that caused it.",
    replacedName: "Last quarter's setup",
  },
  guide: {
    hand: {
      name: "The drafting table",
      goal: "Decide what each helper hands the editor, how the catalog server offers what readers and desks need, and where the review Skill keeps things.",
      talk: [
        { line: "Each helper is a Claude session that searches one collection on its own: a subagent. The editor is the Claude writing the report. It knows only what helpers send it.", reply: "What went wrong?" },
        { line: "This morning the editor got twenty pages of helper logs and lost the one record anyone had checked. The report also said the maps were covered. They weren't.", reply: "And Ben's part?" },
        { line: "Ben runs the catalog server. The reader app, the staff and each desk's Claude ask it for things, and each needs a different kind of answer.", reply: "What's a good day?" },
        { line: "Every finding reaches the editor with its source, every gap shows as a gap, and every reader and desk gets something it can use.", reply: "Open today's table" },
      ],
      steps: [
        "Read what's about to happen. A suggestion in someone's line is a claim to check, not the answer.",
        "Look at the evidence: a helper's last word and its calls, or when something is needed and what differs.",
        "Answer the question. The room shows where it lands.",
      ],
    },
    setup: {
      name: "The spec",
      goal: "Set what helpers hand over, how the catalog server lists each thing, and how the review Skill starts and keeps its steps and rules. Then run a normal morning.",
      talk: [
        { line: "On a research day nobody decides pieces one at a time. The helpers' schema, my server's listing and the review Skill decide. Each page is one setting, starting from last quarter's.", reply: "What did last quarter get wrong?" },
        { line: "Run last quarter's setup on a normal morning first and watch where it goes wrong. Then change what needs changing, page by page, and run the morning on yours.", reply: "Show me the spec" },
      ],
      steps: [
        "Each page is one setting. It opens on last quarter's.",
        "Think back to the pieces you decided at the table, and pick the option that fits them.",
        "Run a normal morning. If a piece goes wrong, its problem names the page to change.",
      ],
    },
    bigDay: {
      name: "Three desks",
      goal: "Run the three-desk day on your spec and meet every goal listed under “To hold the day”.",
      talk: [
        { line: "Research Thursday at all three desks: sixteen helpers, readers in four districts, three letters, eight reviews, and my checklist change at 11:00. Your spec runs it; nobody shapes anything by hand.", reply: "What counts as holding the day?" },
        { line: "The editor's draft claims nothing unchecked and loses no finding. I can give 45 minutes to re-runs, and the day's Claude budget, what every call costs, is $1.70. Last quarter's setup runs beside yours.", reply: "Open the three desks" },
      ],
      steps: [
        "Read your spec and the goals under “To hold the day”.",
        "Guess which limit your spec will come closest to. The day starts.",
        "If a goal is missed, open the problem's page, change it, and run the day again.",
      ],
    },
  },
  scene: { stake: "lost-findings", shape: "forms" },
};
