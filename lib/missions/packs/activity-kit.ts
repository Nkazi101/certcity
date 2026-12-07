// Lucas Branch Library · "Build an activity kit for the library" (CCAO-F 1.4 adapt prompts to the type of work, 2.1
// evaluate an output before use, 2.6 choose an output format, 3.2 distinguish model families, 3.4 manage context and
// memory, 7.3 improve workflow efficiency; on the December 7, 2026 guide 1.2, 2.1, 2.4, 3.2, 3.3 and 4.3).
// Everything Claude makes for the summer children's programs lands on a prep table, and each piece is about to go
// somewhere: a plan into the staff kit box (librarians change it before every session, so it must be an editable doc), a
// list into the catalog loader (a JSON list of program IDs, and it publishes every one), a batch to one of the readers
// (Quick, Quick with its effort dial turned up, or Deep, chosen from the batch's own spot check), or something into the
// team's summer kit Project, where next week's team works (only confirmed facts with their sources, and the prompts
// everyone repeats, belong there). Four questions, three answers each. A piece is judged by the rule of its kind, and a
// few pieces are asked on another question than their kind's (a list of proposals at the loader, a session plan offered
// for next week's team), so no answer is always right on a question. Stage 2 writes the answers as the kit's packing
// list; the big day is the summer reading launch. Design: research/mission-briefs/activity-kit.md.
// Reader batches are low-stakes paperwork only: nothing medical, allergy, consent or photo-permission is ever a batch.
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "approved" | "idea" | "locked-plan" | "json-ids" | "unvoted-ids" | "text-list" | "routine" | "written-notes" | "conflicts"
  | "dated-note" | "chat-handoff" | "weekly-prompt";
export type Route = "kit" | "catalog" | "ideas" | "handoff" | "quick" | "effort" | "deep" | "redo";
/** The four questions on the table: what goes to staff, what the catalog loads, which reader takes a batch, and what next
 *  week's team works from. Every kind belongs to one; a piece can be asked on another (`ask`). */
export type Group = "staff" | "catalog" | "readers" | "handoff";

/** A batch's own spot check: how many of `per` each reader got right, and the minimum. */
export type SpotCheck = { per: number; minimum: number; quick: number; effort: number; deep: number };

/** One thing on the prep table. */
export type Piece = {
  id: string;
  kind: Concept;
  title: string;
  /** Its form, as the person holding it would describe it. */
  format: string;
  /** Where its content came from. */
  source: string;
  /** What's on it (a list, a plan, a note, a prompt). */
  body: string;
  /** What the queue calls it (the day's list of pieces, and stage 3's running line). */
  from: string;
  /** What Maya or Reese says is about to happen to it. */
  line: string;
  /** Which of the three ways of saying it: what's about to happen (0), a fix someone's tempted by (1), why it matters (2). */
  voice: 0 | 1 | 2;
  /** The answer the line suggests, if any (the plan already under way, or the fix someone floats). */
  proposes?: Route;
  /** A look-alike: it looks like this kind, and its deciding fact makes its own kind's rule apply. */
  looks?: Concept;
  /** The question it's asked on, when that isn't its kind's own (a list of proposals at the loader). */
  ask?: Group;
  program?: string;
  section?: string;
  /** For a batch: how many, what, one of them as the box shows it, its own spot check, and the kind of paper it is (the
   *  trial board's row). */
  size?: number;
  batch?: string;
  sample?: string;
  check?: SpotCheck;
  row?: TrialRow;
  /** For next week's team: what it's for. */
  use?: string;
  /** Who takes a weekly prompt over. */
  heir?: string;
  /** The week a note's dates are for. */
  week?: number;
  /** Claude's new draft, when this piece goes back to Claude. */
  next?: Piece;
  /** This is Claude's new draft, back from a trip to Claude. */
  redrawn?: boolean;
  /** Which variant of its kind it is (pieceFor's pick), so the desk can vary how its answers are worded and ordered. */
  pick?: number;
};

const reese: Speaker = { name: "Reese Park", role: "Reference librarian", portrait: "reese" };
const maya: Speaker = { name: "Maya Lewis", role: "Youth librarian", portrait: "maya" };

export const groupOf = (kind: Concept): Group =>
  kind === "approved" || kind === "idea" || kind === "locked-plan" ? "staff"
  : kind === "json-ids" || kind === "unvoted-ids" || kind === "text-list" ? "catalog"
  : kind === "routine" || kind === "written-notes" || kind === "conflicts" ? "readers" : "handoff";
/** The question a piece is asked on. */
export const askOf = (piece: Pick<Piece, "kind" | "ask">): Group => piece.ask ?? groupOf(piece.kind);
/** Maya looks after what goes to staff and to next week's team; Reese after the catalog and the readers. */
export const speakerFor = (group: Group): Speaker => group === "staff" || group === "handoff" ? maya : reese;
export const speakerOf = (kind: Concept): Speaker => speakerFor(groupOf(kind));

/** The programs the board approved in the signed minutes of June 4. */
export const approvedPrograms = [
  { id: "P-18", name: "Paper Bridges", plan: "Build a span between two tables and test how many counters it holds.", day: "Tuesdays" },
  { id: "S-26", name: "Shadow Theater", plan: "Pair children up to tell a story with paper silhouettes.", day: "Thursdays" },
] as const;
export const approvedIds: readonly string[] = approvedPrograms.map(({ id }) => id);
/** Proposals nobody has voted on. */
export const proposals = [
  { id: "R-31", name: "Rooftop astronomy", note: "Proposed by the youth team after the June 4 vote." },
  { id: "R-32", name: "Indoor star dome", note: "The youth team's indoor alternative to R-31. Not voted." },
  { id: "C-07", name: "Comic jam", note: "Suggested June 9, after the vote." },
  { id: "W-12", name: "Story walk", note: "A parent volunteer's idea. Not voted." },
] as const;
export const rainPlan = "Move Paper Bridges to the community room when it rains. Pending in the June 4 minutes.";

/** Last month's trial: the three readers on three kinds of paper, and the minimum each needs. Invented numbers, always
 *  labelled "last month's trial"; they never claim a real model's score. A batch's own spot check can differ from it. */
export const trial = {
  routine: { per: 20, minimum: 18, quick: { right: 18, seconds: 12 }, effort: { right: 18, seconds: 18 }, deep: { right: 18, seconds: 24 } },
  notes: { per: 20, minimum: 18, quick: { right: 13, seconds: 12 }, effort: { right: 18, seconds: 18 }, deep: { right: 18, seconds: 24 } },
  conflicts: { per: 10, minimum: 8, quick: { right: 4, seconds: 10 }, effort: { right: 6, seconds: 15 }, deep: { right: 9, seconds: 20 } },
} as const;
export type Reader = "quick" | "effort" | "deep";
export type TrialRow = keyof typeof trial;
export const trialRowOf = (kind: Concept): TrialRow | null => kind === "routine" ? "routine" : kind === "written-notes" ? "notes" : kind === "conflicts" ? "conflicts" : null;
/** The kind of paper a batch is (the trial board's row), whatever reader its spot check calls for. */
export const batchRow = (piece: Pick<Piece, "kind" | "row">): TrialRow | null => piece.row ?? trialRowOf(piece.kind);
/** What each reader costs a piece at the launch (the day's routeCents), said where the readers are explained. */
export const readerCents: Record<Reader, number> = { quick: 2, effort: 3, deep: 6 };
/** One batch through one reader: its spot check scaled to the batch, and the reader's pace from last month's trial. */
export function readerScore(piece: Pick<Piece, "kind" | "row" | "size" | "check">, reader: Reader) {
  const row = batchRow(piece);
  if (!row || !piece.size) return null;
  const base = trial[row];
  const check = piece.check ?? { per: base.per, minimum: base.minimum, quick: base.quick.right, effort: base.effort.right, deep: base.deep.right };
  const scale = piece.size / check.per;
  return { right: check[reader] * scale, seconds: base[reader].seconds * piece.size / base.per, minimum: check.minimum * scale, size: piece.size };
}
/** The cheapest reader whose spot check meets the minimum (readers are dearer in this order). */
export const cheapestReader = (check: SpotCheck): Reader => (["quick", "effort", "deep"] as const).find((reader) => check[reader] >= check.minimum) ?? "deep";

export const routes = [
  { id: "kit", label: "Staff kit box", hint: "An editable doc staff can change: a Claude doc, or a Word file" },
  { id: "catalog", label: "Catalog loader", hint: "Publishes every program ID in a JSON list" },
  { id: "ideas", label: "Ideas tray", hint: "Proposals kept for brainstorming, apart from decisions" },
  { id: "handoff", label: "Summer kit Project", hint: "The team's Project: its knowledge and instructions reach every chat next week's team opens there" },
  { id: "quick", label: "Quick", hint: "The faster, lower-cost model tier (like Haiku), as it is" },
  { id: "effort", label: "Quick, more effort", hint: "The same model with its effort setting turned up" },
  { id: "deep", label: "Deep", hint: "The more capable, slower, pricier model tier (like Opus)" },
  { id: "redo", label: "Back to Claude", hint: "Ask for a new draft, from the right source, in the form its reader takes" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Piece>["conceptNotes"] = {
  approved: {
    title: "An approved program's plan",
    note: "Librarians change the steps before every session, so an approved plan goes to them as an editable doc in the staff kit: a Claude doc, or a Word file.",
    examTerm: "Editable output for people who revise it", objective: "2.6",
  },
  idea: {
    title: "An idea nobody has voted on",
    note: "Ideas are welcome. They wait on the ideas tray, apart from anything approved, until there's a vote; pending in the minutes isn't approved. Check what the signed minutes support before anything goes out.",
    examTerm: "Check an output against its source before use", objective: "2.1",
  },
  "locked-plan": {
    title: "An approved plan staff can't edit",
    note: "The plan is right, but librarians can't change a PDF, and an Artifact Claude built in chat, not as a doc, changes only by asking Claude. Ask Claude again for a doc staff can edit.",
    examTerm: "Match the output format to its reader", objective: "2.6",
  },
  "json-ids": {
    title: "A list the loader can read",
    note: "The loader reads a JSON list of program IDs and publishes every one. Right shape, and exactly the programs the minutes approve: load it, wherever it was made.",
    examTerm: "Structured JSON output for software, checked against its source", objective: "2.6",
  },
  "unvoted-ids": {
    title: "A valid list with an unvoted ID",
    note: "A list that loads isn't a list that was approved. Check each ID against the signed minutes, and have Claude pull the IDs from the minutes alone, in a prompt of their own.",
    examTerm: "Extraction grounded in the source, not brainstorming", objective: "1.4",
  },
  "text-list": {
    title: "The right IDs in the wrong shape",
    note: "The IDs are right, but the loader reads only a JSON list like [\"P-18\",\"S-26\"]. Ask Claude for exactly that shape.",
    examTerm: "Exact structured format for software", objective: "2.6",
  },
  routine: {
    title: "A batch plain Quick handles",
    note: "When a batch's spot check shows plain Quick reaching the minimum, Quick is the cheapest, fastest reader that does the job. A higher score above the minimum buys nothing.",
    examTerm: "Faster, lower-cost tier when it meets the measured bar", objective: "3.2",
  },
  "written-notes": {
    title: "A batch more effort rescues",
    note: "When plain Quick falls short on the spot check and Quick with more effort reaches the minimum, the dial is the cheapest setting that meets the bar. Effort and tier are both levers; the measurements pick.",
    examTerm: "Effort level chosen from measured results", objective: "3.2",
  },
  conflicts: {
    title: "A batch only Deep handles",
    note: "When the spot check shows Quick short even with more effort, and only Deep reaching the minimum, Deep is the cheapest setting that meets the bar.",
    examTerm: "More capable tier when measured results show effort falling short", objective: "3.2",
  },
  "dated-note": {
    title: "What next week's chats need",
    note: "Next week's team works on their own accounts, so our chats and memory don't reach them. The summer kit Project does: confirmed dates, each with its record, let every chat they open there answer a parent.",
    examTerm: "Carry verified, sourced facts forward (Project knowledge)", objective: "3.4",
  },
  "chat-handoff": {
    title: "A handoff that carries too much or too little",
    note: "The whole chat brings the brainstorming along; a one-line recap drops the dates parents ask about; a note that calls a pending plan confirmed passes on a mistake. Ask Claude for the confirmed facts with their sources.",
    examTerm: "Summarize the verified decisions and restart", objective: "3.4",
  },
  "weekly-prompt": {
    title: "A prompt someone pastes every week",
    note: "A prompt pasted by hand every week drifts: each person keeps their own copy. Put it in the summer kit Project's instructions, and every chat there runs it the same way, whoever takes it over.",
    examTerm: "Configuration, not copy-paste: a repeatable workflow someone else can own", objective: "7.3",
  },
};

// ---- The pieces on the table ------------------------------------------------------------------------------------------

let serial = 0;
const pieceId = () => `KT-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

const minutes = "Signed minutes · June 4";
const sections = ["session plan", "supply list", "ages 9–12 version", "volunteer script"] as const;
export const sessionDates = [
  ["Tue June 15", "Thu June 17"], ["Tue June 22", "Thu June 24"], ["Tue June 29", "Thu July 1"],
] as const;
/** The catalog loads every Saturday; each list is for one of them, so two lists on one day are never for the same load. */
const saturdays = ["Saturday's catalog list", "Next Saturday's list", "The June 26 catalog list", "The July 3 catalog list"] as const;
const catalogSeed: Record<"json-ids" | "unvoted-ids" | "text-list", number> = { "json-ids": 0, "unvoted-ids": 1, "text-list": 2 };
const json = (ids: readonly string[]) => JSON.stringify(ids);
const programOf = (id?: string) => approvedPrograms.find((program) => program.id === id);
export const programName = (id?: string) => programOf(id)?.name ?? proposals.find((idea) => idea.id === id)?.name ?? "the program";
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The day's queue names a piece by its question, never by its kind. */
const fromOf: Record<Group, string> = { staff: "For the staff kit", catalog: "A list for the catalog", readers: "A batch for the readers", handoff: "For next week's team" };

/**
 * What Maya or Reese says: what just arrived, then one of three things, the same for every kind on that question: what's
 * about to happen (the plan under way), a fix someone is tempted by, or why it matters today (no answer in it). The plan
 * and the fix are each right for some kinds and wrong for others, so the line never decides the answer.
 */
type Tail = { line: string; proposes?: Route };
const tails: Record<Group, readonly [Tail, readonly [Tail, Tail], Tail]> = {
  staff: [
    { line: "It's about to go in the staff kit for Tuesday's librarians.", proposes: "kit" },
    [{ line: "Should Claude have another go at it first?", proposes: "redo" }, { line: "Or should we keep it back for now?", proposes: "ideas" }],
    { line: "Tuesday's group starts at ten, and someone has to get ready for it." },
  ],
  catalog: [
    { line: "The loader is about to publish every program on it.", proposes: "catalog" },
    [{ line: "Should we ask Claude for it again before it loads?", proposes: "redo" }, { line: "Should we keep it back until the board meets again?", proposes: "ideas" }],
    { line: "Parents start booking from the catalog first thing on Saturday." },
  ],
  readers: [
    { line: "Claude is about to run them through Quick.", proposes: "quick" },
    [{ line: "Should Deep take them, to be safe?", proposes: "deep" }, { line: "Should we turn Quick's effort dial up for these?", proposes: "effort" }],
    { line: "They need to be done before Thursday's sessions." },
  ],
  handoff: [
    { line: "It's about to go into the summer kit Project, where Jonah's team works.", proposes: "handoff" },
    [{ line: "Or should it just go in the staff kit?", proposes: "kit" }, { line: "Should it go back to Claude for another pass first?", proposes: "redo" }],
    { line: "Next week's team takes over on Monday, and they'll be on their own." },
  ],
};
/** Spreads the three voices across kinds, so one pick number doesn't give every kind the same voice. */
const voiceSeed: Record<Concept, number> = {
  approved: 0, idea: 1, "locked-plan": 2, "json-ids": 0, "unvoted-ids": 1, "text-list": 2, routine: 0, "written-notes": 1, conflicts: 2,
  "dated-note": 0, "chat-handoff": 1, "weekly-prompt": 2,
};
function voiced(kind: Concept, pick: number, arrival: string, group: Group = groupOf(kind)): Pick<Piece, "line" | "voice" | "proposes"> {
  const voice = ((pick + voiceSeed[kind]) % 3) as 0 | 1 | 2;
  const [plan, fixes, motive] = tails[group];
  const tail = voice === 0 ? plan : voice === 1 ? fixes[Math.floor(pick / 3) % 2] : motive;
  return { line: `${arrival} ${tail.line}`, voice, proposes: tail.proposes };
}

function plan(program: (typeof approvedPrograms)[number], section: string, pick: number, format = "Editable doc", arrival?: string): Piece {
  return {
    id: pieceId(), kind: "approved", title: `${program.name} · ${section}`, format, source: minutes, program: program.id, section,
    body: `${program.name} (${program.id}). ${program.plan}`, from: fromOf.staff,
    ...voiced("approved", pick, arrival ?? (format === "Editable doc" ? `Claude drafted the ${program.name} ${section}.` : `Claude saved the ${program.name} ${section} as a Word file.`)),
    ...(format === "Word file" && { looks: "locked-plan" as const }),
  };
}
/** Claude's redraft of a plan staff couldn't change: a doc, or a Word file (both editable; the second looks like a file
 *  staff can't touch). The line is voiced like any piece, so the proposal isn't always the answer. */
function redrawnPlan(program: (typeof approvedPrograms)[number], section: string, pick: number): Piece {
  const word = pick % 2 === 1;
  return {
    id: pieceId(), kind: "approved", title: `${program.name} · ${section}`, format: word ? "Word file" : "Editable doc", source: minutes, program: program.id, section,
    body: `${program.name} (${program.id}). ${program.plan}`, from: fromOf.staff, redrawn: true, pick,
    ...(word && { looks: "locked-plan" as const }),
    ...voiced("approved", pick + 1, word ? `Claude sent the ${program.name} ${section} back as a Word file.` : `Claude sent the ${program.name} ${section} back as a doc.`),
  };
}
function catalogList(kind: "json-ids" | "unvoted-ids" | "text-list", ids: string, format: string, source: string, pick: number, extra: Partial<Piece> = {}): Piece {
  const title = extra.title ?? saturdays[(pick + catalogSeed[kind]) % saturdays.length];
  const arrival = source === minutes ? `Claude made ${title.charAt(0).toLowerCase()}${title.slice(1)} from the signed minutes.` : `Claude made ${title.charAt(0).toLowerCase()}${title.slice(1)} in the planning chat.`;
  return { id: pieceId(), kind, format, source, body: ids, from: fromOf.catalog, ...voiced(kind, pick, arrival), ...extra, title };
}
/** Claude's new list: usually the exact JSON list from the minutes; sometimes the right IDs come back as plain text. */
function redrawnList(title: string, pick: number, text = false): Piece {
  if (text) return { id: pieceId(), kind: "text-list", title, format: "Plain text", source: minutes, body: "P-18, S-26", from: fromOf.catalog, redrawn: true, pick,
    ...voiced("text-list", pick + 1, "Claude sent the list back from the minutes."), next: redrawnList(title, pick + 1) };
  return { id: pieceId(), kind: "json-ids", title, format: "JSON list", source: minutes, body: json(approvedIds), from: fromOf.catalog, redrawn: true, pick,
    ...voiced("json-ids", pick + 1, "Claude sent the list back from the minutes.") };
}
const noteBody = (week: number) => {
  const [bridges, theater] = sessionDates[week % sessionDates.length];
  return `Confirmed: Paper Bridges (P-18) ${bridges}; Shadow Theater (S-26) ${theater}. Both in the signed minutes, June 4. Rain plan: pending.`;
};
function note(pick: number, week: number): Piece {
  const summary = pick % 3 === 2;
  return {
    id: pieceId(), kind: "dated-note", title: summary ? "Summary of the planning chat" : pick % 3 ? "Note for the Monday handover" : "Note for next week's team",
    format: summary ? "Summary, dates with their sources" : "Short note, dates with their sources",
    source: minutes, body: noteBody(week), from: fromOf.handoff, use: "Answering parents all summer", week,
    ...voiced("dated-note", pick, summary ? "Claude summed up our planning chat for next week's team." : "Claude wrote a note for next week's team."),
    ...(summary && { looks: "chat-handoff" as const }),
  };
}
function redrawnNote(week: number, pick: number): Piece {
  return { id: pieceId(), kind: "dated-note", title: "Note for next week's team", format: "Short note, dates with their sources", source: minutes, body: noteBody(week),
    from: fromOf.handoff, use: "Answering parents all summer", week, redrawn: true, pick,
    ...voiced("dated-note", pick + 1, "Claude sent back the confirmed dates with their sources.") };
}
/** The handoff note that calls the pending rain plan confirmed (a chat-handoff; also what a cut-down chat can come back as). */
function rainNote(week: number, pick: number, arrival: string, redrawn = false): Piece {
  const [bridges, theater] = sessionDates[week % sessionDates.length];
  return { id: pieceId(), kind: "chat-handoff", title: "Handover note from the planning chat", format: "Short note, dates with their sources", source: minutes, looks: "dated-note",
    body: `Confirmed: Paper Bridges (P-18) ${bridges}; Shadow Theater (S-26) ${theater}. Rain plan: confirmed, community room. All from the signed minutes, June 4.`,
    from: fromOf.handoff, use: "Answering parents all summer", ...voiced("chat-handoff", pick, arrival), next: redrawnNote(week, pick + 1),
    ...(redrawn && { redrawn: true, pick }) };
}

/** A batch: its spot check decides the reader; its kind of paper (`row`) only says what last month's trial measured. */
type Batch = { what: string; size: number; sample: string; row: TrialRow; check: SpotCheck; looks?: Concept; arrival: string; body: string };
const batch = (kind: Concept, pick: number, made: Batch): Piece => ({
  id: pieceId(), kind, title: `${made.size} ${made.what}`, format: `Batch of ${made.size}`, source: "Front desk", size: made.size, batch: made.what, sample: made.sample,
  row: made.row, check: made.check, body: made.body, from: fromOf.readers, ...(made.looks && { looks: made.looks }), ...voiced(kind, pick, made.arrival),
});
const tick = (what: string, size: number, sample: string, check: SpotCheck, extra: Partial<Batch> = {}): Batch =>
  ({ what, size, sample, row: "routine", check, arrival: `Ana at the front desk brought in ${size} ${what}.`, body: `${size} ${what} to tag by age group and session.`, ...extra });
const words = (what: string, size: number, sample: string, check: SpotCheck, extra: Partial<Batch> = {}): Batch =>
  ({ what, size, sample, row: "notes", check, arrival: `Ana brought in ${size} ${what}.`, body: `${size} ${what} to tag by the sessions they fit.`, ...extra });
const clash = (what: string, size: number, sample: string, check: SpotCheck, extra: Partial<Batch> = {}): Batch =>
  ({ what, size, sample, row: "conflicts", check, arrival: `Here are ${size} ${what}.`, body: `${size} ${what}. Neither side is a signed record; each needs a careful read.`, ...extra });
const spot = (per: number, minimum: number, quick: number, effort: number, deep: number): SpotCheck => ({ per, minimum, quick, effort, deep });

/** Each reader kind's batches. A kind is decided by the spot check (plain Quick meets it; only more effort does; only Deep
 *  does); the look-alikes are paper of another kind whose numbers say otherwise. */
const readerBatches: Record<"routine" | "written-notes" | "conflicts", readonly Batch[]> = {
  routine: [
    tick("sign-up forms", 20, "Age 9–12 ☑ · Tuesday ☑ · Thursday ☐", spot(20, 18, 19, 19, 19)),
    tick("craft-supply requests", 40, "Glue sticks ☑ · Card ☑ · Paint ☐", spot(20, 18, 18, 19, 20)),
    tick("reading-log sheets", 20, "Books read: 4 · Age 6–8 ☑", spot(20, 18, 20, 20, 20)),
    tick("room-booking requests", 20, "Room B ☑ · Tuesday 2 pm ☑", spot(20, 17, 18, 18, 19)),
    // Own words, but short and plain: Quick already reaches the minimum.
    words("volunteer sign-in replies", 20, "“Yes, Thursday.”", spot(20, 18, 19, 19, 20), { looks: "written-notes" }),
    // Records that disagree, but only on a room letter: plain Quick already settles enough of them.
    clash("points where two room-booking logs give a different room", 10, "Log A: Room B · Log B: Room C", spot(10, 8, 8, 9, 9), { looks: "conflicts" }),
  ],
  "written-notes": [
    words("volunteer availability forms", 20, "“Tuesdays are fine except the 22nd, and Thursdays only after swim.”", spot(20, 18, 13, 18, 18)),
    words("sign-up forms with parents' notes", 20, "“She can come once her brother's camp ends in July.”", spot(20, 18, 15, 19, 19)),
    words("reading-club requests in parents' words", 40, "“Any day but Wednesday; he's at his dad's then.”", spot(20, 18, 14, 18, 19)),
    words("room-booking requests in staff's words", 20, "“Room B if it's free, otherwise anywhere with a sink for the paint.”", spot(20, 18, 12, 18, 18)),
    // Ticked boxes, but faint fax copies: plain Quick misses some; more effort is enough.
    tick("faxed sign-up forms with faint ticks", 20, "Age 6–8 ☑? · Tuesday ☐ · Thursday ☑?", spot(20, 18, 15, 18, 18), { looks: "routine" }),
    // Records that disagree, but only on times: more effort settles enough of them.
    clash("start times where two volunteer rotas disagree", 10, "Rota A: Tuesday 10:00 · Rota B: Tuesday 10:30", spot(10, 8, 6, 8, 9), { looks: "conflicts" }),
  ],
  conflicts: [
    clash("points where two branches' notes on Shadow Theater's room disagree", 10, "Main branch: Room C · Eastside: the hall", spot(10, 8, 4, 6, 9)),
    clash("points where three committee notes on the rain plan disagree", 10, "Note 1: community room · Note 3: the lawn, under a tent", spot(10, 8, 3, 6, 9)),
    clash("sessions where the youth team's and the front desk's notes disagree on who leads", 20, "Youth team: Ana leads Thursday · Front desk: Jonah does", spot(10, 8, 5, 7, 9)),
    // Own words, but long and tangled: even more effort falls short; only Deep reaches the minimum.
    words("parents' long notes on clashes with summer camp", 20, "“Camp runs till 3 except the week of the 22nd, when it's mornings, unless the bus changes.”", spot(20, 18, 11, 15, 19), { looks: "written-notes" }),
  ],
};

/** Every kind's variants, by pick. `week` keeps a day's notes on one week's dates. */
export function pieceFor(kind: Concept, pick: number, week = 0): Piece {
  return { pick, ...build(kind, pick, week) };
}
function build(kind: Concept, pick: number, week: number): Piece {
  const program = approvedPrograms[pick % approvedPrograms.length];
  switch (kind) {
    case "approved": {
      const at = pick % 6;
      // Asked for next week's team: a session plan they'll run from belongs in the staff kit, not in their chats' Project.
      if (at === 5) return { id: pieceId(), kind, title: `${program.name} · next week's session plan`, format: "Editable doc, a session plan", source: minutes, program: program.id,
        section: "session plan", body: `${program.name} (${program.id}), next week. ${program.plan}`, from: fromOf.handoff, ask: "handoff", looks: "dated-note", use: "Running next week's sessions",
        ...voiced(kind, pick, `Claude drafted next week's ${program.name} session plan for Jonah's team.`, "handoff") };
      return plan(program, sections[pick % sections.length], pick, at === 4 ? "Word file" : "Editable doc");
    }
    case "idea": {
      const at = pick % 6;
      if (at === 3) return { id: pieceId(), kind, title: "Rain plan", format: "Note in the minutes", source: "Signed minutes · June 4 (pending)", body: rainPlan,
        from: fromOf.staff, ...voiced(kind, pick, "The June 4 minutes mention a rain plan.") };
      if (at === 4) return { id: pieceId(), kind, title: "Rooftop astronomy · session plan", format: "Editable doc", source: "The planning chat", program: "R-31", section: "session plan",
        body: "Rooftop astronomy (R-31). Take the group up to the roof at dusk with two telescopes.", from: fromOf.staff, looks: "approved",
        ...voiced(kind, pick, "Claude wrote up Rooftop astronomy as a session plan.") };
      // Asked at the loader: the board's July agenda, a valid JSON list of proposals nobody has voted on yet.
      if (at === 5) return { id: pieceId(), kind, title: "Proposals for the July vote", format: "JSON list", source: "The planning chat", program: "R-31", ask: "catalog",
        body: json(["R-31", "C-07"]), from: fromOf.catalog, looks: "unvoted-ids",
        ...voiced(kind, pick, "Claude listed the youth team's proposals for the board's July vote.", "catalog") };
      const idea = proposals[at];
      return { id: pieceId(), kind, title: `${idea.name} (${idea.id})`, format: "Pinned card", source: "Planning whiteboard", body: idea.note, program: idea.id,
        from: fromOf.staff, ...voiced(kind, pick, `${pick % 2 ? "Ana" : "Jonah"} from the youth team pinned ${idea.name} up this morning.`) };
    }
    case "locked-plan": {
      const at = pick % 4;
      const format = ["PDF export", "Artifact, made in chat", "PDF, exported from a doc", "PDF export"][at];
      const arrival = at === 1 ? `Claude built the ${program.name} session plan as an Artifact in our chat.`
        : at === 2 ? `Claude drafted the ${program.name} session plan as a doc, then exported it as a PDF for the kit.`
        : `Claude sent the ${program.name} session plan as a PDF.`;
      return {
        id: pieceId(), kind, title: `${program.name} · session plan`, format, source: minutes, program: program.id, section: "session plan",
        body: `${program.name} (${program.id}). ${program.plan}`, from: fromOf.staff, ...voiced(kind, pick, arrival),
        ...(at === 2 && { looks: "approved" as const }), next: redrawnPlan(program, "session plan", pick),
      };
    }
    // Only the full approved set, in either order: a list that drops an approved program is never scored right.
    case "json-ids": return pick % 3 === 2
      ? catalogList(kind, json(approvedIds), "JSON list", "The planning chat", pick, { looks: "unvoted-ids" })
      : catalogList(kind, json(pick % 3 ? [...approvedIds].reverse() : approvedIds), "JSON list", minutes, pick);
    case "unvoted-ids": {
      const at = pick % 4;
      const ids = [["P-18", "R-31"], ["P-18", "S-26", "R-31"], ["S-26", "C-07"], ["P-18", "S-26", "R-32"]][at];
      const title = saturdays[(pick + catalogSeed[kind]) % saturdays.length];
      return catalogList(kind, json(ids), "JSON list", at === 3 ? minutes : "The planning chat", pick,
        { title, ...(at === 3 && { looks: "json-ids" as const }), next: redrawnList(title, pick, at === 1) });
    }
    case "text-list": {
      const at = pick % 4;
      const [format, body] = ([["Plain text", "P-18, S-26"], ["Sentence", "The approved programs are Paper Bridges (P-18) and Shadow Theater (S-26)."],
        ["Bulleted list", "• P-18\n• S-26"], ["JSON object", "{\"programs\": \"P-18 and S-26\"}"]] as const)[at];
      const title = saturdays[(pick + catalogSeed[kind]) % saturdays.length];
      return catalogList(kind, body, format, minutes, pick, { title, ...(at === 3 && { looks: "json-ids" as const }), next: redrawnList(title, pick) });
    }
    case "routine": case "written-notes": case "conflicts": {
      const made = readerBatches[kind];
      return batch(kind, pick, made[pick % made.length]);
    }
    case "dated-note": return note(pick, week);
    case "chat-handoff": {
      const at = pick % 3;
      if (at === 0) return { id: pieceId(), kind, title: "The whole planning chat", format: "The whole chat, 140 messages", source: "The planning chat",
        body: "June 4 dates, brainstorming on Rooftop astronomy and the comic jam, last year's turned-down ideas, fall craft fair notes…", from: fromOf.handoff,
        use: "Answering parents all summer", ...voiced(kind, pick, "Jonah asked for the whole planning chat for next week."),
        // Cut down, it can come back calling the pending rain plan confirmed: a second look, not a free click.
        next: rainNote(week, pick + 1, "Claude cut the chat down to a handover note.", true) };
      if (at === 1) return { id: pieceId(), kind, title: "A one-line recap", format: "One line", source: "The planning chat", body: "Two programs approved. Details in the old chat.",
        from: fromOf.handoff, use: "Answering parents all summer", ...voiced(kind, pick, "I wrote next week's team a one-line recap."), next: redrawnNote(week, pick) };
      return rainNote(week, pick, "Claude wrote a handover note from the planning chat.");
    }
    case "weekly-prompt": {
      const at = pick % 4;
      // The look-alike: one line, like a recap, but it's a standing instruction everyone types at the top of every chat.
      if (at === 3) return { id: pieceId(), kind, title: "The one-line rule", format: "One line", source: "Typed by hand into each new chat", looks: "chat-handoff",
        body: "“Use only the signed minutes for program names and dates.”", from: fromOf.handoff, use: "Every chat about the summer kit", heir: "Jonah",
        ...voiced(kind, pick, "Reese types this one line at the top of every new chat about the kit.") };
      const [title, body, arrival, use, heir] = ([
        ["The Monday kit prompt", "“Build this week's staff kit as editable docs, from the signed minutes I paste below.”",
          "I paste this prompt into a new chat every Monday to build the staff kit.", "Building the staff kit every Monday", "Jonah"],
        ["The Saturday catalog prompt", "“List the approved program IDs as a JSON list, from the signed minutes below and nothing else.”",
          "Reese pastes this prompt into a new chat every Saturday for the catalog list.", "Making the catalog list every Saturday", "Ana"],
        ["The kit checklist", "1. Paste the signed minutes. 2. Ask for each plan as an editable doc. 3. Ask for the IDs as a JSON list.",
          "This is the checklist I follow with Claude every Monday to build the kit.", "Building the kit every Monday", "Jonah"],
      ] as const)[at];
      return { id: pieceId(), kind, title, format: at === 2 ? "Checklist in a notes app" : "Prompt kept in a notes app", source: "Pasted by hand each week", body, from: fromOf.handoff,
        use, heir, ...voiced(kind, pick, arrival) };
    }
  }
}

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(piece: Piece): Route {
  switch (piece.kind) {
    case "approved": return "kit";
    case "idea": return "ideas";
    case "json-ids": return "catalog";
    case "locked-plan": case "unvoted-ids": case "text-list": case "chat-handoff": return "redo";
    case "routine": return "quick";
    case "written-notes": return "effort";
    case "conflicts": return "deep";
    case "dated-note": case "weekly-prompt": return "handoff";
  }
}

/** Last summer's way: one creative chat for everything; whatever it made went to the reader it was meant for, ideas and
 *  locked files included; the more capable model on all the forms and the quick one on the records that disagree; the
 *  whole chat to next week; the weekly prompt kept as a page in the kit to paste by hand. */
export function replacedRoute(piece: Piece): Route {
  switch (piece.kind) {
    case "approved": case "idea": case "locked-plan": case "weekly-prompt": return "kit";
    case "json-ids": case "unvoted-ids": case "text-list": return "catalog";
    case "routine": case "written-notes": return "deep";
    case "conflicts": return "quick";
    case "dated-note": case "chat-handoff": return "handoff";
  }
}

/** The unvoted program on a list, if any. */
export const unvotedIn = (piece: Piece) => {
  try {
    const ids = JSON.parse(piece.body) as unknown;
    return Array.isArray(ids) ? (ids.find((id) => typeof id === "string" && !approvedIds.includes(id)) as string | undefined) ?? "" : "";
  } catch {
    return "";
  }
};
const whole = (piece: Piece) => piece.kind === "chat-handoff" && piece.format.startsWith("The whole chat");
const oneLine = (piece: Piece) => piece.kind === "chat-handoff" && piece.format === "One line";
/** The list of proposals for the July vote (an idea asked at the loader). */
export const proposalList = (piece: Piece) => piece.kind === "idea" && piece.ask === "catalog";
/** A session plan offered for next week's team (an approved plan asked on the handoff question). */
export const nextWeekPlan = (piece: Piece) => piece.kind === "approved" && piece.ask === "handoff";
/** The list made from the signed minutes that still holds an ID they don't have. */
export const groundedSlip = (piece: Piece) => piece.kind === "unvoted-ids" && piece.source === minutes;

/** A short name for the piece, as the result and the notes say it. */
export function nameOf(piece: Piece): string {
  switch (piece.kind) {
    case "approved": case "locked-plan": return `the ${programName(piece.program)} ${piece.section ?? "plan"}`;
    case "idea": return proposalList(piece) ? "the list of proposals" : piece.title === "Rain plan" ? "the rain plan" : piece.section ? `the ${programName(piece.program)} plan` : programName(piece.program);
    case "json-ids": case "unvoted-ids": case "text-list": return "the list";
    case "routine": case "written-notes": case "conflicts": return `the ${piece.size} ${piece.batch}`;
    case "dated-note": return piece.title === "Summary of the planning chat" ? "the summary" : "the note";
    case "chat-handoff": return whole(piece) ? "the whole chat" : oneLine(piece) ? "the one-line recap" : "the handover note";
    case "weekly-prompt": return piece.title.charAt(0).toLowerCase() + piece.title.slice(1);
  }
}
/** The piece's form in a sentence ("a PDF", "an Artifact made in chat"). */
export function formOf(piece: Piece): string {
  const forms: Record<string, string> = {
    "PDF export": "a PDF", "PDF, exported from a doc": "a PDF", "Artifact, made in chat": "an Artifact made in chat", "Plain text": "plain text", Sentence: "a sentence",
    "Bulleted list": "a bulleted list", "JSON object": "a JSON object holding a sentence", "Pinned card": "a pinned card", "Note in the minutes": "a note",
  };
  return forms[piece.format] ?? (piece.kind === "routine" || piece.kind === "written-notes" || piece.kind === "conflicts" ? "a stack of paper"
    : askOf(piece) === "handoff" ? "a note" : "a document");
}
/** What didn't happen because the piece went somewhere its reader isn't. */
function lost(piece: Piece) {
  switch (groupOf(piece.kind)) {
    case "staff": return piece.kind === "idea" ? "The youth team lost track of it." : "Librarians never got the plan.";
    case "catalog": return "The catalog got nothing.";
    case "readers": return "The batch is still undone.";
    case "handoff": return piece.kind === "weekly-prompt" ? "The prompt still lives in one person's notes." : "Next week's chats started with nothing.";
  }
}
const readerName: Record<Reader, string> = { quick: "Quick", effort: "Quick, more effort,", deep: "Deep" };
const readerPlain: Record<Reader, string> = { quick: "plain Quick", effort: "Quick with more effort", deep: "Deep" };
/** What a reader does to the batch: tags forms, settles disagreements. */
const verbOf = (piece: Piece) => batchRow(piece) === "conflicts" ? "settled" : "tagged";

function rightText(piece: Piece): string {
  const name = nameOf(piece);
  switch (piece.kind) {
    case "approved": return nextWeekPlan(piece) ? `${cap(name)} is in the staff kit. Next week's librarians opened it on Monday and changed it for their group.`
      : `Librarians opened ${name} in the staff kit and changed it to suit this week's group.`;
    case "idea": return proposalList(piece) ? "The list of proposals waits on the ideas tray for the July vote. The loader never saw it."
      : piece.title === "Rain plan" ? "The rain plan waits on the ideas tray until the board decides. Nothing calls it approved."
      : `${cap(name)} waits on the ideas tray, open for the youth team. Nothing calls it approved.`;
    case "locked-plan": return `Claude sent ${name} back in a form staff can edit.`;
    case "json-ids": return "Green lamp. The loader published Paper Bridges and Shadow Theater, the two programs in the signed minutes.";
    case "unvoted-ids": return groundedSlip(piece) ? `Claude made the list again from the signed minutes, and this time every ID checks out against them. ${unvotedIn(piece)} stays with the ideas.`
      : `Claude made the list again from the signed minutes alone. ${unvotedIn(piece)} stays with the ideas.`;
    case "text-list": return "Claude sent the same two IDs back for the loader.";
    case "routine": case "written-notes": case "conflicts": {
      const reader = correctRoute(piece) as Reader;
      const run = readerScore(piece, reader)!;
      return `${cap(readerPlain[reader])} ${verbOf(piece)} ${run.right} of ${piece.size} in ${run.seconds} s. The minimum is ${run.minimum}, and nothing cheaper reached it.`;
    }
    case "dated-note": return "The confirmed dates are in the summer kit Project's knowledge. Every chat next week's team opens there starts with them, each with its record.";
    case "chat-handoff": return "Claude cut it down to what the minutes confirm, each with its source.";
    case "weekly-prompt": return `${cap(name)} is now the summer kit Project's instructions. Every chat ${piece.heir} opens there runs it the same way, with nothing to paste.`;
  }
}

type Wrong = { text: string; minutes: number; stake?: boolean };
/** A wrong move on a reader batch: below the minimum, or above it but slower and dearer than the cheapest that met it. */
function wrongReader(piece: Piece, route: Reader): Wrong {
  const run = readerScore(piece, route)!;
  const best = correctRoute(piece) as Reader;
  if (run.right < run.minimum) return { text: `${readerName[route]} ${verbOf(piece)} ${run.right} of ${piece.size}; the minimum is ${run.minimum}. A librarian redid the misses by hand.`,
    minutes: route === "quick" ? 5 : 4 };
  return { text: `${readerName[route]} ${verbOf(piece)} ${run.right} of ${piece.size} in ${run.seconds} s. ${cap(readerPlain[best])} met the minimum too, faster and cheaper.`,
    minutes: route === "deep" ? 2 : 1 };
}
/** A wrong move on a piece whose question offers it: what happened, in the answers' own words. */
function wrongOnTable(piece: Piece, route: Route): Wrong | null {
  const name = nameOf(piece);
  const unvoted = unvotedIn(piece);
  if (route === "quick" || route === "effort" || route === "deep") return piece.size ? wrongReader(piece, route) : null;
  switch (piece.kind) {
    case "approved": return route === "redo" ? { text: `Claude redrafted ${name}, which staff could already edit. The kit waited a round.`, minutes: 2 }
      : route === "ideas" ? { text: `${cap(name)} waited with the ideas. Staff treated a voted program as a maybe and retyped it.`, minutes: 4 }
      : route === "handoff" ? { text: nextWeekPlan(piece) ? `${cap(name)} went into the summer kit Project as chat knowledge. On Monday next week's librarians opened the staff kit and found no plan to run.`
        : `${cap(name)} went into the summer kit Project. This week's librarians had nothing to run the session from.`, minutes: 4 } : null;
    case "idea": {
      const rain = piece.title === "Rain plan";
      if (proposalList(piece) && route === "catalog") return { text: "Green lamp: the loader published R-31 Rooftop astronomy and C-07 Comic jam. Nobody has voted on either.", minutes: 6, stake: true };
      if (proposalList(piece) && route === "redo") return { text: "Claude made a list from the minutes instead: fine for a catalog, but the board's July agenda lost its proposals.", minutes: 3 };
      return route === "kit" ? { text: rain ? "The rain plan went into the staff kit. Librarians are planning around a move the board hasn't approved."
        : `${cap(name)} went into the staff kit. Librarians are preparing a program the board never voted on.`, minutes: 6, stake: true }
        : route === "redo" ? { text: `Claude turned ${name} into a polished plan. It now looks ready for staff, and the board still hasn't voted on it.`, minutes: 3 }
        : route === "handoff" ? { text: `${cap(name)} went into the summer kit Project. Next week's chat told a parent it's ${rain ? "settled" : "on the summer calendar"}.`, minutes: 6, stake: true } : null;
    }
    case "locked-plan": return route === "kit" ? { text: `${cap(formOf(piece))} went in the staff kit. Librarians can't change it, so the steps were retyped by hand again.`, minutes: 5 }
      : route === "ideas" ? { text: `${cap(name)} waited with the ideas, still in a form nobody could change. Staff treated a voted program as a maybe.`, minutes: 3 }
      : route === "handoff" ? { text: `${cap(name)} went into the summer kit Project, still locked. This week's librarians had nothing to run from.`, minutes: 3 } : null;
    case "json-ids": return route === "redo" ? { text: "Claude redid a list the loader would have accepted. The catalog loaded a round late.", minutes: 2 }
      : route === "ideas" ? { text: "The voted list waited with the ideas, and Saturday's catalog launched empty.", minutes: 4 }
      : route === "kit" ? { text: `Librarians opened the kit to ${piece.body}. Nobody can run a session from that, and the catalog got nothing.`, minutes: 4 }
      : route === "handoff" ? { text: "The list went into the summer kit Project. The loader never got it, and the catalog launched empty.", minutes: 4 } : null;
    case "unvoted-ids": return route === "catalog" ? { text: `Green lamp, wrong program: the loader took the valid list, and ${unvoted} ${programName(unvoted)} is in the catalog unvoted. That's last year again.`, minutes: 6, stake: true }
      : route === "ideas" ? { text: "The whole list waited with the ideas, so Saturday's catalog launched without Paper Bridges or Shadow Theater.", minutes: 4 }
      : route === "kit" ? { text: `A list with ${unvoted} went in the staff kit. It runs no session, and ${programName(unvoted)} now looks approved.`, minutes: 4, stake: true }
      : route === "handoff" ? { text: `Next week's chat read ${piece.body} in the Project and told a parent ${programName(unvoted)} is confirmed.`, minutes: 5, stake: true } : null;
    case "text-list": return route === "catalog" ? { text: `Red lamp. The loader rejected ${formOf(piece)}: it reads only a JSON list of IDs. Saturday's catalog launched without the voted programs.`, minutes: 4 }
      : route === "ideas" ? { text: "The list waited with the ideas, still in a shape the loader can't read. The catalog launched empty.", minutes: 3 }
      : route === "kit" ? { text: `“${piece.body.split("\n").join(" ")}” went in the staff kit: nothing to run a session from, and the loader got nothing.`, minutes: 4 }
      : route === "handoff" ? { text: "The list went into the summer kit Project. The loader never got it, and the catalog launched empty.", minutes: 3 } : null;
    case "routine": case "written-notes": case "conflicts":
      return route === "kit" ? { text: `${cap(name)} landed in the staff kit undone. Librarians had to dig past them.`, minutes: 4 }
        : route === "ideas" ? { text: `${cap(name)} sat undone on the ideas tray.`, minutes: 3 }
        : route === "handoff" ? { text: `${cap(name)} went into the summer kit Project undone. This week's batch is still waiting.`, minutes: 3 }
        : route === "redo" ? { text: `Claude was asked to redraft ${name}, which only needed reading. They're still waiting.`, minutes: 2 } : null;
    case "dated-note": return route === "redo" ? { text: `Claude redrafted ${name}, which already had the dates and their sources. The handoff waited.`, minutes: 2 }
      : route === "kit" ? { text: `${cap(name)} went in the staff kit. Next week's chats started with nothing and couldn't answer a parent.`, minutes: 4 }
      : route === "ideas" ? { text: "The confirmed dates sat on the ideas tray. Next week's chats started with nothing.", minutes: 4 } : null;
    case "chat-handoff":
      if (route === "handoff") return whole(piece) ? { text: "Next week's chat read the old brainstorming in the Project and told a parent Rooftop astronomy is on.", minutes: 6, stake: true }
        : oneLine(piece) ? { text: "Next week's chat had only “two programs approved”. A parent asked which days, and it couldn't say.", minutes: 5 }
        : { text: "Next week's chat told a parent the rain plan is confirmed. The board hasn't voted on it.", minutes: 6, stake: true };
      if (route === "kit") return whole(piece) ? { text: "The whole chat went in the staff kit. Librarians scrolled 140 messages to find a session plan.", minutes: 4 }
        : oneLine(piece) ? { text: "A one-line recap went in the staff kit. Nobody can run a session from it, and next week got nothing.", minutes: 4 }
        : { text: "The note went in the staff kit, rain plan and all. Staff started planning a move the board hasn't approved.", minutes: 4, stake: true };
      return route === "ideas" ? { text: `${cap(name)} sat on the ideas tray. Next week's chats started with nothing.`, minutes: 4 } : null;
    case "weekly-prompt": return route === "kit" ? { text: `${cap(name)} went in the staff kit as a page to copy. ${piece.heir} copied an older version, and the work came out different.`, minutes: 4 }
      : route === "redo" ? { text: `Claude polished ${name}, but it still lives in one person's notes. ${piece.heir} started from a blank chat and did it another way.`, minutes: 4 }
      : route === "ideas" ? { text: `${cap(name)} sat on the ideas tray. ${piece.heir} started from a blank chat and did it another way.`, minutes: 4 } : null;
  }
}

export function consequence(piece: Piece, route: Route): Outcome<Piece> {
  if (route === correctRoute(piece)) return { correct: true, text: rightText(piece), minutes: 0, follow: piece.next };
  const wrong = (made: Wrong): Outcome<Piece> => ({ correct: false, text: made.text, minutes: made.minutes, ...(made.stake && { stake: true }) });
  const own = wrongOnTable(piece, route);
  if (own) return wrong(own);
  const name = nameOf(piece);
  switch (route) {
    case "catalog": return wrong({ text: `Red lamp. The loader rejected ${formOf(piece)}: it reads only a JSON list of IDs. ${lost(piece)}`, minutes: 4 });
    case "quick": case "effort": case "deep": return wrong({ text: `${readerName[route]} read ${name} like a batch of forms and tagged it. ${lost(piece)}`, minutes: 3 });
    case "kit": return wrong({ text: `${cap(name)} went in the staff kit, where nobody needed it. ${lost(piece)}`, minutes: 3 });
    case "ideas": return wrong({ text: `${cap(name)} sat on the ideas tray. ${lost(piece)}`, minutes: 3 });
    case "handoff": return wrong({ text: `${cap(name)} went into the summer kit Project. ${lost(piece)}`, minutes: 3 });
    case "redo": return wrong({ text: `Claude was asked to redraft ${name}, which was already right. ${lost(piece)}`, minutes: 2 });
  }
  return wrong({ text: `${cap(name)} went to the wrong place.`, minutes: 3 });
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "activity-kit-q-ideas", concept: "unvoted-ids", objective: "1.4",
    prompt: "A botanical garden's education team uses Claude for two jobs before spring: brainstorming new hands-on activities for school groups, and summarizing the greenhouse safety rules the board approved. Last spring one brainstormed idea, letting children taste from the herb beds, appeared in the staff rule sheet as if it were policy. The approved rules are in a signed document the team keeps. How should the team prompt Claude for these two jobs?",
    options: [
      ["a", "Run both jobs in one chat with the rules attached, and ask Claude to mark any brainstormed activity that might break a rule.", "One chat still mixes generative and extraction work; marking ideas leaves invented content sitting beside the rules."],
      ["b", "Keep two prompts: an open one for activity ideas inside set limits, and a strict one that sums up only what the signed document says.", "Each job gets the prompting it needs, and the rule summary is drawn from the approved source alone."],
      ["c", "Ask for one creative document that covers both the activities and the rules, so the staff sheet reads in a single friendly voice.", "A shared creative prompt is how an invented activity ended up reading like policy."],
      ["d", "Turn on Research for both jobs, so Claude gathers outside guidance on herb tasting and writes the staff rule sheet from what it finds.", "Research gathers outside sources; the rule sheet must say only what the signed document approved."],
    ],
    correct: "b",
    explanation: "Match the prompt to the kind of work. Generative work benefits from open exploration within limits; a summary of approved rules needs strict grounding in the approved source, in a prompt of its own.",
  },
  {
    id: "activity-kit-q-ready", concept: "idea", objective: "2.1",
    prompt: "A science museum asked Claude to draft next month's family-workshop schedule for its front-desk staff. The draft lists five workshops. Four appear in the program list the director approved; the fifth, fossil casting, appears only in a brainstorm document the education team pasted into the same chat. Front-desk staff will quote the schedule to visitors from Saturday. What should the coordinator do before it goes to the front desk?",
    options: [
      ["a", "Ask Claude in the same chat to confirm that every workshop in its draft was approved, and send the schedule once Claude says yes.", "The model checking its own draft isn't verification; the brainstorm it drew from is still in that chat."],
      ["b", "Check each workshop against the director's approved list, hold fossil casting back as a proposal, and send the four approved ones.", "Each item is checked against the source of truth; what it doesn't support isn't ready for use."],
      ["c", "Send the draft as it stands with a note that one workshop may change, since front-desk staff can correct any visitor later on.", "Staff would quote an unapproved workshop to visitors; a caveat doesn't make it approved."],
      ["d", "Turn on Research so Claude checks whether other museums run fossil casting, and keep it in the schedule if several of them do.", "Other museums' programs say nothing about what this director approved."],
    ],
    correct: "b",
    explanation: "Classify an output before use against its source of truth: items the approved record supports are ready; anything it doesn't support is held back, however polished, and the model's own confirmation is not verification.",
  },
  {
    id: "activity-kit-q-formats", concept: "approved", objective: "2.6",
    prompt: "A city recreation department is preparing its summer swim-lesson program. Eight instructors will rewrite parts of the lesson plans for their own pools before each session, and the registration system will import the approved class codes from the same planning work. Last summer the import failed twice because codes were buried in paragraphs, and instructors retyped plans from PDFs. What should Claude produce for these two users?",
    options: [
      ["a", "An Artifact built in chat that shows the lesson plans and the class codes together, shared with the instructors and the registrar.", "Built in chat rather than as a doc, it changes only by asking Claude, so instructors can't simply type their revisions, and the import still has to dig out codes."],
      ["b", "A detailed narrative of the program, written so that the instructors and the registration import can both read it without extra steps.", "A narrative suits people, not an importer that needs codes in a structured form."],
      ["c", "An editable doc of the lesson plans for the instructors, and a JSON list of class codes checked with code execution before import.", "Each user gets the format it needs: a doc people can revise, and clean, checked data for the system."],
      ["d", "A Word file of the lesson plans with the class codes in a table on its last page, sent to the instructors and the registration system.", "Editable for the instructors, but an importer needs structured data, not a table inside a document."],
    ],
    correct: "c",
    explanation: "Choose the output format for each consumer: an editable format for people who revise the content, and structured, machine-readable data for systems, checked before import.",
  },
  {
    id: "activity-kit-q-locked", concept: "locked-plan", objective: "2.6",
    prompt: "A middle school's science department asked Claude for next term's lab activity plans. Claude produced a polished PDF, and the department head saved it to the shared drive. Six teachers will adjust timings, materials and group sizes for their own classes before every lab, and they want to keep making changes all term without waiting on anyone. What should the department head do?",
    options: [
      ["a", "Share the PDF on the shared drive with comment access, so each teacher can leave notes on the steps they want to change.", "Comments sit beside the plan; the teachers still can't change the timings or materials themselves."],
      ["b", "Ask Claude to rebuild the plans as an Artifact in her own chat, so the teachers can always view the latest version.", "It changes when she asks Claude in her chat; the teachers get the latest version to view, not one they can change themselves."],
      ["c", "Ask Claude to regenerate the PDF whenever a teacher sends a change, so that the master copy always stays locked and consistent.", "Every edit waits on one person and a new PDF; teachers can't change it themselves."],
      ["d", "Have Claude produce the plans in an editable format, such as a Claude doc the teachers can edit or a Word file.", "People who revise content need a format they can edit: a Claude doc shared with them as editors, or a Word file."],
    ],
    correct: "d",
    explanation: "Match the output format to the person who uses it: people who revise content need an editable format, not a locked export or a view they can only read.",
  },
  {
    id: "activity-kit-q-json", concept: "json-ids", objective: "2.6",
    prompt: "A dance studio's booking system imports class-type tags from a JSON array of strings and creates every tag it receives. The owner's signed memo approves \"ballet-7\" and \"tap-2\"; \"hiphop-4\" was discussed but not approved. In a new chat given only the memo, Claude returned [\"tap-2\",\"ballet-7\"]. One teacher wants it sorted to match the memo, and another wants hiphop-4 added so it's ready if it passes. What should happen before tonight's import?",
    options: [
      ["a", "Ask Claude to sort the array to match the memo first, since an importer could treat the order as each class's priority.", "Nothing in the importer's contract makes order meaningful; the array is already right."],
      ["b", "Add hiphop-4 now, so that the booking page is ready the moment the owner approves it at next month's meeting.", "The system creates every tag it receives, so hiphop-4 goes live without approval."],
      ["c", "Import it as Claude returned it: it parses as an array of strings and holds exactly the two tags the memo approves.", "Shape and content both match the contract, and the contract says nothing about order."],
      ["d", "Ask Claude for {\"tags\": [\"tap-2\",\"ballet-7\"]} so staff reading the import log can see what the list holds.", "Valid JSON, but the importer reads an array; an object fails its contract."],
    ],
    correct: "c",
    explanation: "Shape and content are separate checks: the output must be the structure the consumer parses and hold exactly the values the source of truth supports.",
  },
  {
    id: "activity-kit-q-sequence", concept: "unvoted-ids", objective: "1.4",
    prompt: "An HR team loads approved job-role codes into its payroll system, which reads a JSON array and creates every code it receives. The director's signed policy memo lists the approved codes; a long team chat also holds codes people proposed that nobody approved. The steps: (A) ask Claude for the codes as a JSON array; (B) load the array into payroll; (C) check that it parses and that each code appears in the signed memo; (D) in a new chat, give Claude only the signed memo; (E) spot-check the roles in payroll. Which order keeps unapproved codes out?",
    options: [
      ["a", "D, A, C, B, E", "Grounded in the memo, and checked before it goes live."],
      ["b", "A, B, C, D, E", "Loads an array drawn from the team chat before anything is checked."],
      ["c", "D, A, B, C, E", "Grounded, but loaded before it's checked, so a bad code is live for a while."],
      ["d", "A, D, C, B, E", "The array was written before Claude had only the memo, so it came from the team chat."],
    ],
    correct: "a",
    explanation: "Separate extraction from brainstorming, ground it in the record, and check shape and content before anything goes live.",
  },
  {
    id: "activity-kit-q-checks", concept: "unvoted-ids", objective: "1.4",
    prompt: "A volunteer network's scheduling spreadsheet imports shift codes from a JSON array and adds a column for every code it receives. Claude drafted this month's array in the same chat where coordinators had brainstormed new shifts, and it returned [\"M-2\",\"M-5\",\"M-8\"], which parses cleanly. The coordinator's signed rota approves M-2 and M-5 only. Which steps should come before the import?",
    options: [
      ["a", "In a new prompt given only the signed rota, ask Claude to list the approved shift codes as a JSON array of strings.", "Extraction grounded in the approved record, apart from the brainstorm."],
      ["b", "Check that the array parses and that every code in it appears in the coordinator's signed rota before the import runs.", "Shape and content are both checked before anything goes live."],
      ["c", "Import the array now, since it parses, and delete any column the coordinator didn't approve from the spreadsheet afterwards.", "M-8 is live until someone cleans up; this repairs instead of preventing."],
      ["d", "Ask Claude in the same chat to check its own array against the rota, and import it if Claude says it matches.", "The model checking its own output isn't verification, and the brainstorm is still in that chat."],
      ["e", "Add M-8 to the signed rota as a pending shift, so that the imported array and the rota agree with each other.", "Changing the record to match the output makes an unapproved shift look approved."],
    ],
    correct: ["a", "b"], select: 2,
    explanation: "Pull decisions from the record that holds them, in a prompt of their own, and check both the shape and each value against that record before anything is published.",
  },
  {
    id: "activity-kit-q-shape", concept: "text-list", objective: "2.6",
    prompt: "A science museum's exhibit kiosk loads this month's featured exhibit codes from a JSON array of strings and refuses anything else. Last month the import rejected three of Claude's four drafts with the message 'expected array', although every code in them was correct. A volunteer's fix was to ask Claude to 'be more careful with formatting.' This month's draft reads: Featured this month: X-4, X-9. What should happen before the kiosk loads?",
    options: [
      ["a", "Load the draft as it stands, since both codes are correct and the kiosk only needs to find the two codes inside it.", "The kiosk refuses any shape but a JSON array, however correct the codes."],
      ["b", "Ask Claude to return only a JSON array of the two code strings, and check that it parses as an array before the kiosk loads it.", "The output now matches the consumer's contract, and the check catches a bad shape before import."],
      ["c", "Ask Claude again to be more careful with formatting, as the volunteer did last month, and load whatever it returns next.", "That instruction failed three times in four; it names no shape and checks nothing."],
      ["d", "Ask Claude for {\"featured\": [\"X-4\",\"X-9\"]}, a JSON object holding the codes, and load it once it parses as JSON.", "Valid JSON, but the kiosk reads an array, not an object."],
    ],
    correct: "b",
    explanation: "When software consumes Claude's output, specify the exact structure it accepts and validate it. Right values in the wrong shape still fail the parser.",
  },
  {
    id: "activity-kit-q-routine", concept: "routine", objective: "3.2",
    prompt: "A regional food bank uses Claude to tag about 800 pickup slips a week by site and day; every slip is a printed form with boxes ticked. On a 50-slip trial, the faster model at its default effort tagged 47 correctly in 25 seconds, the larger model tagged 47 in 60 seconds, and the faster model at its highest effort setting tagged 47 in 45 seconds. The food bank's bar is 45 of 50. Which setup should tag the weekly slips?",
    options: [
      ["a", "The larger model at its default effort, since a more capable model is the safer choice for anything that goes out to the public.", "On this workload it scored the same and took more than twice as long."],
      ["b", "The faster model at its highest effort setting, so that it reads every pickup slip more carefully before it tags each one.", "Same score, almost twice the time: more effort buys nothing the bar needs here."],
      ["c", "The faster model at its default effort, since it meets the bar with the same score in well under half the larger model's time.", "Chosen from measured results against the bar; the other setups add time and cost for no gain."],
      ["d", "Both models on every slip, keeping a tag only when the two agree, so that any slip the faster model misreads is caught.", "That doubles the time and cost, and the trial shows no accuracy gap to close."],
    ],
    correct: "c",
    explanation: "Model tiers and effort trade speed, cost and capability. When the faster tier at its default effort meets the measured bar, use it; save more effort and larger tiers for work where it falls short.",
  },
  {
    id: "activity-kit-q-effort", concept: "written-notes", objective: "3.2",
    prompt: "A high school front office uses Claude to sort about 300 parent absence notes a week into excused, unexcused and follow-up; staff read every follow-up note themselves. Many notes are free text, such as \"Back Thursday after the orthodontist, if the swelling's down.\" On a 50-note trial, the faster model at default effort sorted 41 correctly (about $3 a week), the same model at higher effort sorted 47 (about $5), and the more capable model sorted 48 (about $10). The office needs 46 of 50. Which setup should sort the notes?",
    options: [
      ["a", "The faster model at a higher effort setting, since it clears the bar of 46 at the lowest weekly cost the trial shows doing so.", "The cheapest setting the trial shows meeting the bar; here effort, not tier, closed the gap."],
      ["b", "The more capable model at its default effort, since it scored highest and attendance records are worth the extra cost.", "It meets the bar too, but one more right note doesn't justify twice the cost when 47 already clears it."],
      ["c", "The faster model at its default effort, with a prompt asking it to read each free-text note slowly and carefully.", "The trial measured a setting that clears the bar; this one is untested and starts five notes short."],
      ["d", "The faster model at its default effort, since 41 of 50 is close enough and staff can fix the rest by hand.", "Below the office's own bar; about 54 wrong notes a week land on staff."],
    ],
    correct: "a",
    explanation: "Pick the cheapest setting the measured results show meeting the bar. Effort and tier are both levers, compared on your own trial; here higher effort on the faster tier clears it for half the larger model's cost.",
  },
  {
    id: "activity-kit-q-conflicts", concept: "conflicts", objective: "3.2",
    prompt: "A legal aid clinic uses Claude to reconcile pairs of intake notes that contradict each other on dates and names. On a 12-pair trial, the faster model at its default effort resolved 5 correctly, the same model at high effort resolved 7, and the more capable model at default effort resolved 11. The clinic needs at least 10 of 12, and the faster model already handles its routine intake tagging well. What should reconcile the contradictory notes?",
    options: [
      ["a", "The faster model at high effort, because it costs less than the more capable model and its score rose from 5 to 7 with effort.", "Cheaper, but 7 of 12 is still below the bar of 10."],
      ["b", "The more capable model at default effort, since it is the only setting in the trial that clears the bar of 10.", "Chosen from measured results on this slice; the faster model keeps the routine work."],
      ["c", "The faster model at default effort, with a longer prompt telling it to check every date and every name with extra care.", "Nothing in the trial shows an instruction closing a gap from 5 to 10."],
      ["d", "The more capable model at its maximum effort setting, since the hardest slice deserves the most reasoning the clinic can buy.", "Default effort already clears the bar; maximum effort often adds time and cost for little gain."],
    ],
    correct: "b",
    explanation: "Choose tier and effort per workload from measured results. When higher effort still leaves the faster tier short, the more capable tier is the cheapest setting that clears the bar, with only as much effort as it needs.",
  },
  {
    id: "activity-kit-q-handoff", concept: "dated-note", objective: "3.4",
    prompt: "A youth orchestra's manager has a long chat covering rehearsal times for two ensembles, the junior strings and the senior winds, plus unrelated notes about a fundraising raffle. Claude's last summary in that chat swapped two of the ensembles' rehearsal times. The orchestra's published season calendar lists every rehearsal. She is starting a new chat to plan the junior strings' month, and parents will ask her about rehearsal times. What should carry into the new chat?",
    options: [
      ["a", "The junior strings' rehearsal times from the published season calendar, each listed beside the calendar entry it comes from.", "The new chat gets just the facts it needs, each tied to its source, without the swapped summary."],
      ["b", "Every rehearsal time for both ensembles, sorted by the most recent message in the old chat that mentions each one.", "This carries the senior winds' times into a junior-strings plan and keeps the mix-up alive."],
      ["c", "Nothing pasted in: memory brings what she discussed in earlier chats, so the new chat already knows the ensembles' times.", "Memory isn't a checked list; it may carry the swapped times or the raffle notes along."],
      ["d", "Both ensembles' rehearsal times from the season calendar, each listed beside its calendar entry, so the new chat has the full picture.", "Sourced, but the senior winds' times come along into a junior-strings plan, the mix-up being fixed."],
    ],
    correct: "a",
    explanation: "Start fresh with only the facts the next task needs, each tied to its source. Carrying extra values or relying on what memory recalls reintroduces the confusion.",
  },
  {
    id: "activity-kit-q-project", concept: "dated-note", objective: "3.4",
    prompt: "A youth soccer league's registrar planned the season's game days in her own chats over several weeks, outside the league's shared Project, and those chats mix the confirmed schedule with venues the board rejected. The league is on a Team plan, she can edit the Project, and the registrar taking over next week has been invited to it. Parents will ask the new registrar about game days all season, in many separate chats. What should the outgoing registrar do?",
    options: [
      ["a", "Paste the confirmed game days, each beside its signed schedule entry, into the first message of every chat the new registrar opens.", "Sourced, but only in chats someone remembers to seed; Project knowledge is used in every chat in the Project."],
      ["b", "Add a short file to the Project's knowledge listing each confirmed game day beside the signed schedule entry it comes from.", "Claude uses Project knowledge in each chat within the Project, and every date is traceable."],
      ["c", "Ask Claude for a recap of all the season's planning and add that recap to the Project, so nothing that was discussed is lost.", "A recap of the planning carries the rejected venues into every chat in the Project."],
      ["d", "Leave the Project as it is, and tell the new registrar to message her whenever a parent asks about a game day.", "Puts a person in every answer and leaves the new registrar's chats nothing to answer from."],
    ],
    correct: "b",
    explanation: "Carry only verified facts, with their sources, to where the next person's chats will use them. For reference material a team shares all season, that is the shared Project's knowledge, not a pasted message or a person on call.",
  },
  {
    id: "activity-kit-q-whole-chat", concept: "chat-handoff", objective: "3.4",
    prompt: "A volunteer coordinator's 200-message chat holds next month's confirmed shift dates alongside brainstorming about events the committee later turned down. Next week a new coordinator takes over on her own account, in a new chat that cannot see this one. Volunteers will ask her which shifts are confirmed, and the committee wants each answer traceable to the signed schedule. What should her new chat start with?",
    options: [
      ["a", "The confirmed shift dates and the turned-down events, each listed beside the signed schedule entry or committee note it comes from.", "Sourced, but the turned-down events still come along and can be read as plans."],
      ["b", "A one-line note saying the shifts are confirmed, with a reminder that the full details can be found in the old chat.", "Her chat can't see the old one, so it can't say which dates."],
      ["c", "Nothing pasted in; instead the outgoing coordinator shares the old chat with her, so she can read every decision and its reasoning.", "A shared chat is a snapshot she can view, not a conversation her new chat can see or continue; it still has no dates."],
      ["d", "The confirmed shift dates, each listed beside the signed schedule entry that confirms it, and nothing from the brainstorming.", "Exactly the verified facts volunteers will ask about, each traceable, with no stale ideas."],
    ],
    correct: "d",
    explanation: "Her new chat, on her own account, can't see the old one, so it knows only what she gives it. Carry forward the verified facts the next task needs, with their sources, and leave exploratory material behind.",
  },
  {
    id: "activity-kit-q-workflow", concept: "weekly-prompt", objective: "7.3",
    prompt: "Every Monday a high school's activities coordinator opens a new chat, pastes a long prompt from her notes, attaches the week's club sign-up export, and asks Claude for the weekly bulletin in a fixed layout. Two teachers who sometimes cover for her paste older copies of the prompt, so their bulletins come out in different layouts. A colleague takes the bulletin over for good next month. The school is on a Team plan. What should she set up?",
    options: [
      ["a", "A cleaner version of the prompt, emailed to both teachers and the colleague so that everyone pastes the same copy from now on.", "Still copy-paste: the next edit leaves someone on an old copy again."],
      ["b", "A longer prompt that spells out the layout in more detail, so that any copy anyone pastes produces the same bulletin each week.", "A better prompt doesn't stop people pasting different copies of it."],
      ["c", "A saved chat with the prompt already in it, which she shares with the teachers whenever one of them covers a week.", "A shared chat is a snapshot others can view, not a chat they can continue in their own account."],
      ["d", "A shared Project whose instructions hold the bulletin prompt and layout, shared with the colleague with edit permission.", "Configured once, it runs the same way in every chat in the Project, whoever opens it, and the colleague can maintain it."],
    ],
    correct: "d",
    explanation: "A recurring task done by pasting a prompt drifts between runs and people. Configuration, not copy-paste, creates consistency: put the standing instructions where every run reads them, and hand that setup to the person who takes it over.",
  },
  {
    id: "activity-kit-q-handover", concept: "weekly-prompt", objective: "7.3",
    prompt: "A small nonprofit's grants assistant writes a monthly funder update with Claude by pasting the same prompt, the month's figures and last month's update into a new chat. The results vary in tone and layout from month to month, and next quarter a new hire takes the update over for good. The nonprofit is on a Team plan, and the assistant can create Projects. Which changes make the update consistent and ready to hand off?",
    options: [
      ["a", "Put the update's standing prompt, tone and layout into the instructions of a shared Project used only for the monthly update.", "Every chat in the Project reads the same instructions, so each month runs the same way."],
      ["b", "Add the funder's reporting template and the style guide to that Project's knowledge, and share the Project with the new hire with Can edit permission.", "The reference material travels with the Project, and the new hire can run and maintain the whole setup."],
      ["c", "Keep pasting the prompt each month, but ask Claude at the end of each update to remember the tone and the layout for next time.", "Memory belongs to one person's account; it isn't a setup the new hire inherits, and the pasting goes on."],
      ["d", "Write a longer version of the prompt with more examples, and email it to the new hire so they can paste it in each month.", "Still copy-paste, now from a second person's inbox."],
      ["e", "Share last month's chat with the new hire, so they can read how each update was produced and carry on writing from it.", "A shared chat is a snapshot they can view, not a conversation they can continue."],
    ],
    correct: ["a", "b"], select: 2,
    explanation: "Design a recurring task as configuration: standing instructions and reference files in a shared Project, so every run reads the same setup and the person who takes it over can run and maintain it.",
  },
];

/** How many different pieces each kind has (pieceFor repeats after this many picks). */
export const variants: Readonly<Record<Concept, number>> = {
  approved: 6, idea: 6, "locked-plan": 4, "json-ids": 3, "unvoted-ids": 4, "text-list": 4, routine: 6, "written-notes": 6, conflicts: 4,
  "dated-note": 3, "chat-handoff": 3, "weekly-prompt": 4,
};
/** A day's pieces: each kind's variants drawn without replacement, no two pieces with the same title (two different
 *  lists for one Saturday, two handover notes that disagree), every note in one day about the same week, and no look-alike
 *  on the first day (its kinds are new then). */
function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Piece>[] {
  const used = new Map<Concept, Set<number>>();
  const titles = new Set<string>();
  const week = number % sessionDates.length;
  return picks.map(({ concept, returning }, index) => {
    const taken = used.get(concept) ?? new Set<number>();
    const count = variants[concept];
    let pick = Math.floor(random() * 12);
    let item = pieceFor(concept, pick, week);
    for (let tries = 0; tries < 24 && (taken.has(pick % count) || titles.has(item.title) || (number === 1 && item.looks)); tries += 1) {
      pick = (pick + 1) % 24;
      item = pieceFor(concept, pick, week);
    }
    taken.add(pick % count);
    used.set(concept, taken);
    titles.add(item.title);
    return { id: `ak${number}-t${index + 1}`, concept, returning, customer: item.from, line: item.line, kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, Piece> = {
  concepts: ["approved", "idea", "locked-plan", "json-ids", "unvoted-ids", "routine", "written-notes", "conflicts", "dated-note", "chat-handoff", "weekly-prompt", "text-list"],
  // Day 1 brings both first questions with every answer right once on the staff question; day 2 all three readers
  // together, so each wins on the day the question first appears; day 3 next week's team, and lists in the wrong shape on
  // a question already known.
  unlockOrder: [["approved", "idea", "locked-plan", "json-ids", "unvoted-ids"], ["routine", "written-notes", "conflicts"], ["dated-note", "chat-handoff", "weekly-prompt", "text-list"]],
  easy: "approved",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (item: Piece): DayCustomer<Piece> => ({ name: item.from, line: item.line, item });
type Plan = readonly (readonly [Concept, number])[];
const playPlan = (plan: Plan, start: number) => { serial = start; return plan.map(([kind, pick]) => customer(pieceFor(kind, pick, 0))); };

/** A normal prep day: every kind once. */
function normal(): DayCustomer<Piece>[] {
  return playPlan([["approved", 0], ["idea", 0], ["json-ids", 0], ["unvoted-ids", 0], ["routine", 0], ["written-notes", 0], ["conflicts", 0],
    ["dated-note", 0], ["chat-handoff", 1], ["weekly-prompt", 0], ["text-list", 0], ["locked-plan", 0]], 0);
}

/** The summer reading launch: thirty pieces cross the table before Saturday. */
function big(): DayCustomer<Piece>[] {
  return playPlan([
    ["approved", 0], ["routine", 0], ["idea", 0], ["json-ids", 0], ["weekly-prompt", 0], ["conflicts", 0], ["text-list", 0], ["written-notes", 0],
    ["dated-note", 0], ["idea", 1], ["approved", 2], ["unvoted-ids", 0], ["routine", 1], ["chat-handoff", 0], ["locked-plan", 0], ["approved", 3],
    ["conflicts", 1], ["json-ids", 1], ["idea", 3], ["written-notes", 1], ["weekly-prompt", 1], ["unvoted-ids", 2], ["chat-handoff", 2], ["text-list", 1],
    ["routine", 4], ["locked-plan", 3], ["conflicts", 2], ["json-ids", 2], ["approved", 4], ["dated-note", 1],
  ], 200);
}

const minutesPaper: ContextPaper = { title: "Signed minutes · June 4", tag: "record", trusted: true,
  text: "Paper Bridges P-18 and Shadow Theater S-26 approved. Rain plan pending." };
const whiteboardPaper: ContextPaper = { title: "Ideas whiteboard", tag: "ideas",
  text: "Rooftop astronomy R-31 and an indoor star dome R-32 proposed after the vote; comic jam C-07 suggested June 9; a story walk W-12 from a parent volunteer." };
const readersPaper: ContextPaper = { title: "What the readers are", tag: "readers",
  text: `Quick is a faster, lower-cost model tier (like Haiku): ${readerCents.quick}¢ a batch at the launch. The dial on Quick is its effort setting: the same model working more thoroughly, a little slower and dearer (${readerCents.effort}¢). Deep is a more capable, slower tier (like Opus): ${readerCents.deep}¢. In Claude, effort and thinking are separate settings.` };
const trialPaper: ContextPaper = { title: "Last month's trial", tag: "trial",
  text: "Ticked boxes: Quick 18/20 in 12 s, more effort 18/20 in 18 s, Deep 18/20 in 24 s. Own words: Quick 13/20, more effort 18/20, Deep 18/20. Records that disagree: Quick 4/10, more effort 6/10, Deep 9/10. Minimums: 18 of 20, and 8 of 10. Each batch's own spot check is on the work screen; it can differ from last month." };

/** The papers under "More details", by question: the same for every piece on it, so none of them names the kind. */
export function papersOf(piece: Piece): ContextPaper[] {
  switch (askOf(piece)) {
    case "staff": return [minutesPaper, { title: "Staff kit", tag: "librarians", text: "Librarians change the steps before every session, so they need something they can edit." }, whiteboardPaper];
    case "catalog": return [{ title: "Catalog contract", tag: "loader",
      text: "The loader reads a JSON list of program IDs, like [\"P-18\",\"S-26\"], and rejects any other shape. It publishes every ID in a valid list, so each must be in the signed minutes." },
    minutesPaper, whiteboardPaper];
    case "readers": return [readersPaper, trialPaper];
    case "handoff": return [{ title: "The summer kit Project", tag: "next week",
      text: "The library is on a Team plan. Next week's team works on their own accounts, invited to the summer kit Project. Our planning chats were outside it, so neither they nor our memory reach them; the Project's knowledge and instructions reach every chat they open in it. Session plans they run from live in the staff kit." },
    minutesPaper];
  }
}

export const activityKit: MissionPack<Concept, Piece, Route, Concept> = {
  id: "activity-kit",
  missionId: "library-activity-kit",
  replaces: ["library-activity-kit"],
  track: "associate-foundations",
  place: "library",
  building: "Lucas Branch Library",
  room: "Children's program preparation room",
  title: "Build an activity kit for the library",
  objectives: ["1.4", "2.1", "2.6", "3.2", "3.4", "7.3"],
  people: {
    brief: maya, summary: maya,
    why: speakerOf,
    setup: reese, bigDay: maya,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (piece) => ({
    heading: piece.title,
    lines: [["Format", piece.format], ["Source", piece.source], ...(piece.size ? [["Batch", `${piece.size} items`] as const] : [])],
    quote: piece.sample ?? piece.body,
  }),
  context: (ticket) => papersOf(ticket.items[0]),
  copy: {
    person: "Colleague",
    routesLabel: "Where it goes",
    itemsLabel: "On the prep table",
    howto: "Read what it is and who will use it, then send it where its reader can use it.",
    done: "That's today's pile packed. More lands on the table tomorrow.",
    back: "Back to the prep table",
    first: "Last summer an idea nobody voted on reached the catalog, and I retyped every activity by hand. Everything Claude makes for the summer kit lands on this table now. You decide where each piece goes.",
    clean: (mission) => `Mission ${mission}. Yesterday every piece went where its reader could use it. Here's today's pile.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost us about ${minutes} minutes of fixing. Some of the same kinds of piece are back.`,
    unlock: {
      routine: "New today: batches for the readers. Each comes with a spot check of how Quick, Quick with more effort, and Deep did on it.",
      "dated-note": "New today: what goes into the summer kit Project for next week's team, and lists in a shape the loader can't read.",
    },
    closingClean: "Every piece reached someone who could use it, and nothing unvoted got out. That's the kit working.",
    closingSome: (minutes) => `That's about ${minutes} minutes of fixing in the library today. Tomorrow will tell us if it stuck.`,
    stakeLabel: "Times an unvoted program reached staff, the catalog or parents",
  },
  rules: {
    intro: "On launch day Claude packs on its own, so the kit needs a packing list: for each kind of piece, where it goes. This is last summer's list. Run a normal prep day on it, then change the lines that send pieces the wrong way.",
    kinds: [
      { id: "approved", label: "An approved plan, as an editable doc", detail: "a voted program staff can change", sample: pieceFor("approved", 0) },
      { id: "idea", label: "An idea, or a plan the minutes list as pending", detail: "from the whiteboard, the youth team or the minutes", sample: pieceFor("idea", 0) },
      { id: "locked-plan", label: "An approved plan staff can't edit", detail: "a PDF, or an Artifact made in chat", sample: pieceFor("locked-plan", 0) },
      { id: "json-ids", label: "A JSON list of exactly the approved IDs", detail: "every ID is in the signed minutes", sample: pieceFor("json-ids", 0) },
      { id: "unvoted-ids", label: "A JSON list with an ID the minutes don't approve", detail: "it parses, and the loader would publish it", sample: pieceFor("unvoted-ids", 0) },
      { id: "text-list", label: "The right IDs, not as a JSON list", detail: "plain text, a sentence, bullets or a JSON object", sample: pieceFor("text-list", 0) },
      { id: "routine", label: "A batch plain Quick handles", detail: "its spot check meets the minimum", sample: pieceFor("routine", 0) },
      { id: "written-notes", label: "A batch more effort rescues", detail: "Quick falls short; with more effort it meets the minimum", sample: pieceFor("written-notes", 0) },
      { id: "conflicts", label: "A batch only Deep handles", detail: "only Deep's spot check meets the minimum", sample: pieceFor("conflicts", 0) },
      { id: "dated-note", label: "Confirmed dates, each with its source", detail: "for next week's team", sample: pieceFor("dated-note", 0) },
      { id: "chat-handoff", label: "A chat, a recap, or a note with anything unconfirmed", detail: "offered as next week's handoff", sample: pieceFor("chat-handoff", 0) },
      { id: "weekly-prompt", label: "A prompt someone pastes in every week", detail: "kept in one person's notes", sample: pieceFor("weekly-prompt", 0) },
    ],
    kindOf: (piece) => piece.kind,
  },
  day: {
    name: "Summer reading launch",
    kind: "Launch",
    brief: "Summer reading launches Saturday: thirty pieces, packed on your list. We have 36 minutes of follow-up and $1.60 for Claude.",
    limits: { staffMinutes: 36, spendCents: 160 },
    routeMinutes: { kit: 1, redo: 2, effort: 1, deep: 3 },
    personCents: 3,
    routeCents: { quick: readerCents.quick, effort: readerCents.effort, deep: readerCents.deep, redo: 3 },
    handoffRoutes: ["handoff"],
    allGoal: "Every piece reached someone who can use it",
    stakeGoal: "No unvoted program reaches the kit, the catalog or a parent",
    normal,
    big,
    held: "The kit's ready, the catalog loaded only what the board voted, and next week's chat can answer parents. Claude keeps this packing list.",
    missed: "We didn't make it. Each piece below names the line of the packing list that sent it the wrong way.",
    replacedName: "Last summer's way",
  },
  scene: { stake: "wrong-programs", shape: "kit" },
  guide: {
    hand: {
      name: "The prep table",
      goal: "Pack today’s pile: each piece goes where its reader can use it, and nothing the board hasn’t approved gets out.",
      talk: [
        { line: "Last summer an idea nobody voted on ended up in the catalog, and I retyped every activity by hand. Now everything Claude makes for the summer lands on this table first. Reese, our reference librarian, runs the loader and the readers.", reply: "Who uses what lands here?" },
        { line: "Librarians, who change plans before each session. The catalog loader, a program that reads only a JSON list of IDs. Two Claude models for big batches: Quick, fast and cheap, and Deep, slower and more capable. And next week’s team, who work from the summer kit Project.", reply: "How do I decide?" },
        { line: "Ask who reads it and what they can use. The signed minutes say what the board approved. Nothing unapproved gets out.", reply: "Lay out today’s pile" },
      ],
      steps: [
        "Read what Maya or Reese says is about to happen.",
        "Check the piece: where it was made, its form, and what’s in it.",
        "Answer the question; the room shows where the piece went.",
        "Read the result, then Continue.",
      ],
    },
    setup: {
      name: "The packing list",
      goal: "Fix last summer’s packing list, one page at a time, then run a normal prep day until every piece reaches someone who can use it.",
      talk: [
        { line: "On launch day Claude packs on its own. Nobody’s at the table to catch a plan staff can’t edit or an ID the board never voted on, so the kit needs a packing list.", reply: "What’s on the list?" },
        { line: "This is the list we used last summer. Run a normal day on it, see which lines send pieces the wrong way, and change those.", reply: "Show me last summer’s list" },
      ],
      steps: [
        "Run last summer’s list on a normal day and read what went wrong.",
        "Each page is one question from the table: staff, the catalog, the readers, next week’s team.",
        "On each line, pick where that kind of piece goes.",
        "Run the day; if a piece goes the wrong way, change the line it names.",
      ],
    },
    bigDay: {
      name: "Summer reading launch",
      goal: "Run the summer reading launch on your packing list and see what next week’s chat tells a parent.",
      talk: [
        { line: "Summer reading launches Saturday. Thirty pieces cross the table and Claude packs them on your list. Then a parent asks next week’s chat what’s confirmed.", reply: "What does a good launch look like?" },
        { line: "Every piece reaches someone who can use it, nothing unvoted gets out, and our follow-up time and the $1.60 budget hold. We’ll run last summer’s way beside it.", reply: "Show me the launch" },
      ],
      steps: [
        "Check your packing list and the goals.",
        "Guess which way spends less of the budget; your guess starts the launch.",
        "Watch the loader’s lamp and the readers as Claude packs.",
        "At the end, read what next week’s chat told the parent.",
      ],
    },
  },
};
