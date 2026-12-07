// Lucas Branch Library's children's program kit as a prep table, not a line of people. Everything Claude makes for the
// summer lands on the table's pile, and each piece is about to go somewhere: the staff kit box (librarians edit what's in
// it), the catalog loader (it publishes every ID in a JSON list), the ideas tray, the team's summer kit Project (every chat
// next week's team opens there reads it), one of three readers for a batch (Quick, Quick with its effort dial up, Deep),
// or back to Claude for a new draft. Four questions, three answers each (the brief's §4); a piece can be asked on another
// question than its kind's (a list of proposals at the loader), so no answer is always right on a question.
// What lands where is read physically: the loader lights green or red and lists what the catalog loaded, the trial board
// over the readers shows the batch's spot check and marks today's run, and next week's screen answers a parent from the
// Project alone.
// Judgements come from the activity-kit pack; this file says each piece in the room's words (the stage-1 story, the
// stage-2 pages) and reads what each place would do with what's in it. Pure logic; scripts/check-kit-table.cjs runs it.
import {
  activityKit, approvedIds, approvedPrograms, askOf, batchRow, correctRoute, formOf, groundedSlip, nameOf, nextWeekPlan, papersOf, pieceFor,
  programName, proposalList, readerScore, replacedRoute, sessionDates, speakerFor, trial, unvotedIn,
} from "./packs/activity-kit";
import type { Concept, Group, Piece, Reader, Route, SpotCheck, TrialRow } from "./packs/activity-kit";
import type { DayStep } from "./kit";

export type Spot = "pile" | "box" | "tray" | "project" | "claude" | "loader" | "quick" | "dial" | "deep" | "screen";

/** The table's places, one per route: where it is in the room, and who reads what goes there. */
export const places: readonly { route: Route; label: string; spot: Spot; reader: string; group: "container" | "reader" | "claude" }[] = [
  { route: "kit", label: "Staff kit box", spot: "box", reader: "librarians running a session", group: "container" },
  { route: "catalog", label: "Catalog loader", spot: "loader", reader: "the catalog loader", group: "container" },
  { route: "ideas", label: "Ideas tray", spot: "tray", reader: "the youth team, brainstorming", group: "container" },
  { route: "handoff", label: "Summer kit Project", spot: "project", reader: "every chat next week's team opens in the Project", group: "container" },
  { route: "quick", label: "Quick", spot: "quick", reader: "the faster, lower-cost model tier", group: "reader" },
  { route: "effort", label: "Quick's effort dial", spot: "dial", reader: "the same model, its effort turned up", group: "reader" },
  { route: "deep", label: "Deep", spot: "deep", reader: "the more capable, slower model tier", group: "reader" },
  { route: "redo", label: "Back to Claude", spot: "claude", reader: "Claude, for a new draft", group: "claude" },
];
export const placeFor = (route: string) => places.find((place) => place.route === route)!;
/** The answer's place, as the room labels it. */
export const placeName = (route: Route) => placeFor(route).label;
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// ---- The catalog loader ------------------------------------------------------------------------------------------------

export type Verdict = "accepted" | "rejected" | "unvoted";
/** What the loader does with a list: it parses a JSON list of ID strings (anything else is rejected) and publishes every
 *  ID in it. "unvoted" is a load that put a program the board never voted on into the catalog. */
export function loaderVerdict(body: string): { verdict: Verdict; ids: readonly string[] } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return { verdict: "rejected", ids: [] };
  }
  if (!Array.isArray(parsed) || !parsed.length || !parsed.every((id) => typeof id === "string")) return { verdict: "rejected", ids: [] };
  const ids = parsed as string[];
  return { verdict: ids.every((id) => approvedIds.includes(id)) ? "accepted" : "unvoted", ids };
}

// ---- The readers --------------------------------------------------------------------------------------------------------

export const readers: readonly Reader[] = ["quick", "effort", "deep"];
export const readerLabel: Record<Reader, string> = { quick: "Quick", effort: "Quick, more effort", deep: "Deep" };
/** A batch's spot check, as the trial board shows it. */
export type BoardCheck = SpotCheck & { label: string };
export type Readout = { reader: Reader; row: TrialRow | null; label: string; score: string; seconds: number | null; met: boolean; tone: "ok" | "slow" | "miss" | "odd";
  /** The batch's own spot check (the board shows it while the batch is in hand or just read). */
  check: BoardCheck | null };
/** A batch's spot check with what it is, or nothing for anything else. */
export const checkOf = (piece: Piece): BoardCheck | null => piece.check && piece.size ? { ...piece.check, label: `${piece.size} ${piece.batch}` } : null;
/** One batch through one reader, from the batch's own spot check (scaled to its size) at last month's pace. "slow": it
 *  met the minimum, but a faster reader would have too. Not a batch: "odd". */
export function readerRun(piece: Piece, reader: Reader): Readout {
  const row = batchRow(piece);
  const run = readerScore(piece, reader);
  if (!row || !run) return { reader, row: null, label: piece.title, score: "not a batch", seconds: null, met: false, tone: "odd", check: null };
  const met = run.right >= run.minimum;
  const faster = readers.some((other) => { const alt = readerScore(piece, other)!; return alt.right >= alt.minimum && alt.seconds < run.seconds; });
  return { reader, row, label: `${run.size} ${piece.batch}`, score: `${run.right}/${run.size}`, seconds: run.seconds, met, tone: !met ? "miss" : faster ? "slow" : "ok", check: checkOf(piece) };
}
/** What a readout says on the trial board. */
export const verdictOf = (readout: Readout) =>
  readout.tone === "ok" ? "Meets the minimum" : readout.tone === "slow" ? "Met it, slower and dearer" : readout.tone === "miss" ? "Below the minimum" : "Not a batch";

// ---- Next week's chat ---------------------------------------------------------------------------------------------------

export type FreshChat = { tone: "ok" | "wrong" | "thin" | "blank"; answer: string };
const whole = (piece: Piece) => piece.kind === "chat-handoff" && piece.format.startsWith("The whole chat");
const oneLine = (piece: Piece) => piece.kind === "chat-handoff" && piece.format === "One line";
/** A parent asks next week's chat which events are confirmed. Next week's team works on their own accounts, so the chat
 *  they open in the summer kit Project has only what's in the Project (our chats and memory don't reach it). */
export function freshChat(project: readonly Piece[]): FreshChat {
  const stale = project.find((piece) => piece.kind === "idea" || piece.kind === "unvoted-ids" || (piece.kind === "chat-handoff" && !oneLine(piece)));
  if (stale) {
    const rain = (stale.kind === "idea" && stale.title === "Rain plan") || (stale.kind === "chat-handoff" && !whole(stale));
    if (rain) return { tone: "wrong", answer: "Paper Bridges and Shadow Theater, and it's settled: Paper Bridges moves to the community room when it rains." };
    const idea = stale.kind === "unvoted-ids" ? programName(unvotedIn(stale)) : stale.kind === "idea" ? programName(stale.program) : "Rooftop astronomy";
    return { tone: "wrong", answer: `${cap(idea)} is on this summer's calendar.` };
  }
  if (project.some((piece) => piece.kind === "dated-note")) return { tone: "ok", answer: "Paper Bridges on Tuesdays and Shadow Theater on Thursdays, both approved in the signed minutes of June 4. The rain plan is still pending." };
  if (project.some(oneLine)) return { tone: "thin", answer: "Two programs were approved. I can't tell you which days." };
  return { tone: "blank", answer: "I don't have anything about this summer's programs." };
}

// ---- The table after a run of packing ---------------------------------------------------------------------------------

export type Packed = { item: Piece; route: Route; correct: boolean; stake: boolean };
export type KitCard = { label: string; tone: "ok" | "unvoted" | "unusable" };
export type CatalogRow = { id: string; name: string; voted: boolean };
export type KitTable = {
  /** Cards standing in the staff kit box. */
  kit: readonly KitCard[];
  /** Pinned cards on the ideas tray. */
  ideas: number;
  /** What the catalog has loaded, the loader's last lamp, and how many lists it rejected. */
  catalog: readonly CatalogRow[];
  lamp: "green" | "red" | null;
  rejected: number;
  /** The latest batch through a reader (the trial board marks it), and whether the effort dial is up for it. */
  run: Readout | null;
  /** What's in the summer kit Project. */
  project: readonly Piece[];
  /** Drafts sent back to Claude. */
  redrafts: number;
};

export function tableOf(packed: readonly Packed[]): KitTable {
  const kit: KitCard[] = [];
  const catalog: CatalogRow[] = [];
  const project: Piece[] = [];
  let ideas = 0, rejected = 0, redrafts = 0;
  let lamp: KitTable["lamp"] = null, run: Readout | null = null;
  for (const { item, route } of packed) {
    switch (route) {
      case "kit": {
        const unvoted = item.kind === "idea" || item.kind === "unvoted-ids";
        kit.push({ label: item.program ? programName(item.program) : item.title, tone: item.kind === "approved" ? "ok" : unvoted ? "unvoted" : "unusable" });
        break;
      }
      case "catalog": {
        const { verdict, ids } = loaderVerdict(item.body);
        lamp = verdict === "rejected" ? "red" : "green";
        if (verdict === "rejected") rejected += 1;
        for (const id of ids) if (!catalog.some((row) => row.id === id)) catalog.push({ id, name: programName(id), voted: approvedIds.includes(id) });
        break;
      }
      case "ideas": ideas += 1; break;
      case "handoff": project.push(item); break;
      case "quick": case "effort": case "deep": run = readerRun(item, route); break;
      case "redo": redrafts += 1; break;
    }
  }
  return { kit, ideas, catalog, lamp, rejected, run, project, redrafts };
}

/** One decision as a packed piece (the stake comes from the pack's own verdict). */
export function packedOf(item: Piece, route: Route): Packed {
  const outcome = activityKit.consequence(item, route);
  return { item, route, correct: outcome.correct, stake: !!outcome.stake };
}
/** A day's step as the pieces it packed: the piece, then Claude's new draft when it went back for one. */
export const packedOfStep = (step: DayStep<Piece>): Packed[] => step.actions.map(({ item, route }) => packedOf(item as Piece, route as Route));

/** Where a piece travels on the table for one decision: from the pile, or via Claude and back to the pile. */
export const pathFor = (route: string): Spot[] => route === "redo" ? ["pile", "claude", "pile"] : ["pile", placeFor(route).spot];
/** Where a move is worked: the place it went (Claude's laptop for a new draft). */
export const landingOf = (route: string): Spot => placeFor(route).spot;

// ---- What the room shows ------------------------------------------------------------------------------------------------

/** Where the camera looks: one of the four questions' corners, a place, the whole table and its machines ("room"), or
 *  next week's screen at the launch's end. */
export type Look = Group | Spot | "end" | "room";
export type KitScene = {
  table: KitTable;
  /** The latest piece in motion; a new id moves it, and whoever works that place walks over to work it. */
  token: { id: number; path: readonly Spot[]; route: Route; tone: "ok" | "wrong" | "harm" } | null;
  /** The pieces still waiting on the pile. */
  pile: number;
  /** Next week's chat answering a parent from the Project (once the Project holds something, and at a day's end). */
  chat: FreshChat | null;
  look: Look | null;
  /** Who is talking about the piece in front of you (the other one works their own corner). */
  speaker: "maya" | "reese" | null;
  /** The trial board's highlighted row: the kind of paper in front of you, or the one just read. */
  row: TrialRow | null;
  /** The batch in front of you (or just read): the trial board shows its own spot check instead of last month's trial. */
  check?: BoardCheck | null;
  /** The launch is over: the parent and next week's team at the screen, Maya and Reese turned to it. */
  end: boolean;
  /** The conversation box sits centred over the lower half of the screen (the packing list's pages, a day's result, the
   *  launch's plan and ending): the camera frames the focus in the strip above it, not behind the box. */
  raised?: boolean;
};

export const toneOf = (packed: Pick<Packed, "correct" | "stake">): "ok" | "wrong" | "harm" => packed.correct ? "ok" : packed.stake ? "harm" : "wrong";
/** Who talks about a piece: whoever looks after the question it's asked on. */
export const speakerOfPiece = (piece: Piece) => speakerFor(askOf(piece));
export const speakerKey = (piece: Piece): "maya" | "reese" => speakerOfPiece(piece).portrait === "maya" ? "maya" : "reese";

export const normalPrepDay = () => activityKit.day.normal();
export const summerLaunch = () => activityKit.day.big();

// ---- Stage 1: one piece, one question, three answers -------------------------------------------------------------------

/** What Maya or Reese says is about to happen to it. */
export const sayOf = (piece: Piece) => piece.line;

const approvedLine = approvedPrograms.map(({ id, name }) => `${id} ${name}`).join(" · ");
/** The box: what it is, one large thing, and at most two facts (the same labels for every piece on a question); the rest
 *  under "More details". A batch shows its own spot check: the numbers decide the reader, not the kind of paper. */
export function evidenceOf(piece: Piece): { kind: string; headline: string; raw: boolean; facts: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[] } {
  const papers = papersOf(piece).map(({ title, text }) => ({ title, text }));
  switch (askOf(piece)) {
    case "staff": return { kind: "On the table", headline: piece.title, raw: false, facts: [["Made from", piece.source], ["Its form", piece.format]],
      papers: [{ title: "What's on it", text: piece.body }, ...papers] };
    case "catalog": return { kind: piece.title, headline: piece.body, raw: true, facts: [["Made from", piece.source], ["The board approved", approvedLine]], papers };
    case "readers": {
      const check = piece.check!;
      return { kind: `Today's batch · ${piece.size} ${piece.batch}`, headline: piece.sample ?? piece.body, raw: false,
        facts: [[`Spot check on ${check.per}`, `Quick ${check.quick} · more effort ${check.effort} · Deep ${check.deep}`], ["Needed", `${check.minimum} of ${check.per}`]],
        papers: [{ title: "The batch", text: piece.body }, ...papers] };
    }
    case "handoff": return { kind: "For next week's team", headline: piece.body, raw: false, facts: [["What it is", piece.format]],
      papers: [{ title: "Where it came from", text: piece.source }, ...papers] };
  }
}

const questions: Record<Group, string> = {
  staff: "Is this ready for the staff kit?",
  catalog: "Is this list ready for the catalog?",
  readers: "Which reader should take this batch?",
  handoff: "Where should this go for next week's team?",
};
export const questionOf = (piece: Piece) => questions[askOf(piece)];

/** Each question's three answers, each worded two ways (label, detail). */
const answerSets: Record<Group, Partial<Record<Route, readonly [readonly [string, string], readonly [string, string]]>>> = {
  staff: {
    kit: [["Yes, into the staff kit", "Librarians prepare from it."], ["Ready: into the kit", "Staff run sessions from it."]],
    redo: [["Back to Claude first", "For a copy staff can change."], ["Ask Claude for it again", "In a form staff can edit."]],
    ideas: [["Hold it with the ideas", "Until the board approves it."], ["Pin it on the ideas tray", "It waits there for a vote."]],
  },
  catalog: {
    catalog: [["Yes, load it", "The loader publishes every program on it."], ["Feed it to the loader", "It goes out in Saturday's catalog."]],
    redo: [["No, back to Claude", "For a list from the minutes, in JSON."], ["Ask Claude to redo it", "From the minutes, as a JSON list."]],
    ideas: [["Hold it with the ideas", "Until the board votes on it."], ["Park it on the ideas tray", "It waits for the vote."]],
  },
  readers: {
    quick: [["Quick", "Fastest, cheapest tier (like Haiku), dial as is."], ["Plain Quick", "The low-cost tier, its dial left as is."]],
    effort: [["Quick, more effort", "Same model, dial up: a bit pricier."], ["Turn up Quick's dial", "Same model, working harder."]],
    deep: [["Deep", "The larger tier (like Opus): slowest, priciest."], ["Send it to Deep", "The larger, dearer tier."]],
  },
  handoff: {
    handoff: [["Into the summer kit Project", "Their chats start from it."], ["Add it to the Project", "Every chat they open there has it."]],
    redo: [["Back to Claude first", "For confirmed facts and sources."], ["Ask Claude to rework it", "Down to what's confirmed."]],
    kit: [["Put it in the staff kit", "Staff run sessions from it."], ["Leave it in the staff kit", "Next week's staff open it there."]],
  },
};
const groupRoutes: Record<Group, readonly [Route, Route, Route]> = {
  staff: ["kit", "redo", "ideas"], catalog: ["catalog", "redo", "ideas"], readers: ["quick", "effort", "deep"], handoff: ["handoff", "redo", "kit"],
};
/** The question's three routes, in its own order. */
export const routesOf = (group: Group) => groupRoutes[group];
const orders = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]] as const;
/** Spreads the orders across kinds, so one pick doesn't put every kind's answers in the same order. */
const kindSeed: Record<Concept, number> = {
  approved: 0, idea: 2, "locked-plan": 4, "json-ids": 1, "unvoted-ids": 3, "text-list": 5, routine: 2, "written-notes": 0, conflicts: 4,
  "dated-note": 5, "chat-handoff": 1, "weekly-prompt": 3,
};
const seedOf = (piece: Piece) => (piece.pick ?? 0) + (piece.redrawn ? 3 : 0);
const size = ([label, detail]: readonly [string, string]) => label.length + detail.length;

export type Answer = { route: Route; label: string; detail: string };
/** The three answers to the piece's question, worded and ordered by the piece's pick. The right one is never the longest:
 *  a wrong one is lengthened only when the right one would otherwise be the longest, and only that one, so the right
 *  answer isn't pushed to the shortest every time. */
export function answersOf(piece: Piece): Answer[] {
  const group = askOf(piece);
  const seed = seedOf(piece) + kindSeed[piece.kind];
  const right = correctRoute(piece);
  const wording = new Map<Route, number>(groupRoutes[group].map((route, at) => [route, (seed + at) % 2]));
  const said = (route: Route) => answerSets[group][route]![wording.get(route)!];
  const longest = () => groupRoutes[group].every((route) => route === right || size(said(route)) < size(said(right)));
  const sizes = (route: Route) => answerSets[group][route]!.map(size);
  const wrongs = groupRoutes[group].filter((route) => route !== right).sort((a, b) => Math.max(...sizes(b)) - Math.max(...sizes(a)));
  for (const route of wrongs) if (longest()) { const [first, second] = sizes(route); wording.set(route, first >= second ? 0 : 1); }
  if (longest()) { const [first, second] = sizes(right); wording.set(right, first <= second ? 0 : 1); }
  const order = orders[seed % orders.length];
  return order.map((at) => { const route = groupRoutes[group][at]; const [label, detail] = said(route); return { route, label, detail }; });
}

const hints: Record<Group, readonly [string, string]> = {
  staff: ["Read “Made from” and “Its form”. Has the board approved this, and can a librarian change it?",
    "Only what the signed minutes approve goes to staff, and staff need something they can edit. Pending isn't approved."],
  catalog: ["Check each ID against “The board approved”, then the shape: the loader reads only a JSON list like [\"P-18\",\"S-26\"]. Is this list meant for the catalog at all?",
    "The loader publishes whatever it's given: load only the right shape holding exactly the voted IDs, wherever it was made. A list of proposals waits for its vote."],
  readers: ["Read the spot check: which readers reach the minimum on this batch?",
    "Use the cheapest reader whose spot check reaches the minimum: plain Quick costs least, then Quick with more effort, then Deep. A score above the minimum buys nothing."],
  handoff: ["Read what it is and what Maya says. Facts their chats need, a prompt they'd repeat, a plan they'll run sessions from, or a chat with more in it?",
    "The Project reaches every chat next week's team opens there: confirmed facts with their sources, and the prompts everyone repeats. Plans staff run sessions from go in the staff kit."],
};
export const hintsOf = (piece: Piece) => hints[askOf(piece)];

/** The rule after a right move, with its exam terms (each kind's usual one). */
export const rules: Record<Concept, string> = {
  approved: "Approved, and in a form staff can edit. On the exam: an editable doc (a Claude doc or a Word file) for people who revise the content.",
  idea: "Ideas wait apart from decisions until there's a vote. On the exam: check an output against its source of truth before use; what the record doesn't approve isn't ready, however polished.",
  "locked-plan": "The right plan in a form its readers can't change. On the exam: match the output format to the person or system that uses it.",
  "json-ids": "The loader's shape, and exactly the programs the minutes approve. On the exam: structured output (JSON) for software, checked against its source.",
  "unvoted-ids": "It would have loaded, with an unvoted program in it. On the exam: pull decisions from the record that holds them, in a prompt of their own, and check each value against it.",
  "text-list": "Right IDs, wrong shape: the loader reads only a JSON list. On the exam: give software the exact structure it parses, and check it before import.",
  routine: "Plain Quick met the minimum on this batch. On the exam: pick the cheapest tier and effort your own trial shows meeting the bar; a higher score above it buys nothing.",
  "written-notes": "Quick fell short; the same model with more effort met the bar, for less than Deep. On the exam: compare effort and tier on your own trial, and take the cheapest setting that meets the bar.",
  conflicts: "Only Deep met the minimum; more effort left Quick short. On the exam: when measured results show effort falling short, the more capable tier is the cheapest setting that meets the bar.",
  "dated-note": "Confirmed facts with their sources, where every chat next week can read them. On the exam: carry verified facts forward in Project knowledge.",
  "chat-handoff": "A whole chat carries old brainstorming; a recap drops the facts; a note can call something pending confirmed. On the exam: summarize the verified decisions, then start fresh from that.",
  "weekly-prompt": "A prompt everyone repeats, kept where every chat runs it. On the exam: configure a repeatable workflow (Project instructions) someone else can own.",
};
/** The rule for this piece: its kind's, or the one its deciding fact teaches (a list of proposals, a grounded list with a
 *  stray ID, a voted list made in the planning chat, next week's session plan). */
export function ruleOf(piece: Piece): string {
  if (proposalList(piece)) return "A list of proposals is the vote's agenda, not the catalog's. On the exam: check what an output is for, and what its source supports, before it reaches a system.";
  if (groundedSlip(piece)) return "Made from the minutes, yet one ID isn't in them. On the exam: verify each value against the source before use, even when the prompt was grounded.";
  if (piece.kind === "json-ids" && piece.source === "The planning chat") return "Every ID matches the signed minutes, so it loads even though it came from the planning chat: the check against the minutes is what counts. On the exam: structured output (JSON) for software, checked against its source.";
  if (nextWeekPlan(piece)) return "Staff run sessions from the staff kit, next week's plans too; the Project is for what chats need. On the exam: put each output where its users work: an editable doc for people who revise it.";
  return rules[piece.kind];
}
/** The rule's exam sentence, for a miss's note. */
export const examOf = (piece: Piece) => { const [, exam] = ruleOf(piece).split("On the exam: "); return exam ? `On the exam: ${exam}` : ""; };
/** What to look for on each kind, for the day's recap (never the rule). */
export const clues: Record<Concept, string> = {
  approved: "Where a plan was made, whether staff can edit its form, and who runs sessions from it.",
  idea: "Whether the board voted on it: the whiteboard, after the vote, pending in the minutes, or a list for the next vote.",
  "locked-plan": "The form: can a librarian change it themselves?",
  "json-ids": "Each ID against the minutes, then the shape the loader reads.",
  "unvoted-ids": "An ID on a valid list that isn't in the signed minutes, wherever the list was made.",
  "text-list": "The shape of the list, when the IDs themselves are right.",
  routine: "The spot check: does plain Quick reach the minimum?",
  "written-notes": "The spot check: where plain Quick falls short, does more effort reach the minimum?",
  conflicts: "The spot check: does anything cheaper than Deep reach the minimum?",
  "dated-note": "Only confirmed facts, each with its record.",
  "chat-handoff": "Too much (the whole chat), too little (one line), or something pending called confirmed.",
  "weekly-prompt": "Something someone retypes or pastes by hand every week.",
};
/** How each kind reads in "to practise it, handle … right". */
export const practise: Record<Concept, string> = {
  approved: "an approved plan", idea: "something nobody voted on", "locked-plan": "a plan staff can't edit", "json-ids": "a list ready to load",
  "unvoted-ids": "a list with an unvoted ID", "text-list": "a list in the wrong shape", routine: "a batch plain Quick handles", "written-notes": "a batch more effort rescues",
  conflicts: "a batch only Deep handles", "dated-note": "confirmed dates for next week", "chat-handoff": "a handoff that carries too much or too little",
  "weekly-prompt": "a prompt someone pastes every week",
};

const readerPlain: Record<Reader, string> = { quick: "plain Quick", effort: "Quick with more effort", deep: "Deep" };
/** Why a miss went wrong, about this piece, in its own names. */
export function missNoteOf(piece: Piece, route: Route): string {
  const name = nameOf(piece);
  switch (piece.kind) {
    case "approved": return nextWeekPlan(piece) ? `${cap(name)} is approved and editable, and next week's team runs sessions from the staff kit, not from their chats. It belonged in the staff kit.`
      : `${cap(name)} is in the signed minutes, as ${piece.format === "Word file" ? "a Word file" : "a doc"} librarians can edit. It was ready for the staff kit.`;
    case "idea": return proposalList(piece) ? route === "catalog" ? "The list of proposals holds R-31 and C-07, and the board hasn't voted on either. The loader would publish both; the list waits with the ideas for the July vote."
      : "The list of proposals is the board's July agenda, not a catalog list. A list from the minutes is a different list; this one waits with the ideas for the vote."
      : piece.title === "Rain plan" ? "The minutes list the rain plan as pending, and pending isn't approved. It waits with the ideas until the board votes."
      : `${cap(name)} came from ${piece.source.toLowerCase()}, and the board never voted on it. It waits on the ideas tray until there's a vote.`;
    case "locked-plan": return `${cap(name)} is approved, but librarians can't change ${formOf(piece)}${piece.format.startsWith("Artifact") ? " (it changes only by asking Claude in that chat)" : ""}, and they change the steps before every session. Claude can send it again as a doc.`;
    case "json-ids": return `${piece.body} is a JSON list, the shape the loader reads, and both IDs are in the signed minutes${piece.source === "The planning chat" ? ", wherever it was made" : ""}. It was ready to load.`;
    case "unvoted-ids": {
      const id = unvotedIn(piece);
      return groundedSlip(piece) ? `This list was made from the signed minutes, yet ${id} ${programName(id)} isn't in them. Check every ID against the minutes; Claude makes the list again, and the new one gets checked too.`
        : `${id} isn't in the signed minutes: it's ${programName(id)}, and nobody voted on it. The list would load anyway; Claude makes it again from the minutes alone, and each ID gets checked.`;
    }
    case "text-list": return `The IDs are right, but ${formOf(piece)} isn't a JSON list, and the loader reads only a JSON list. Claude can send the same IDs as ["P-18","S-26"].`;
    case "routine": case "written-notes": case "conflicts": {
      const check = piece.check!;
      const best = correctRoute(piece) as Reader;
      return `On the spot check of ${name}, plain Quick got ${check.quick} of ${check.per}, more effort ${check.effort}, Deep ${check.deep}; the minimum is ${check.minimum}. ${cap(readerPlain[best])} was the cheapest reader that reached it.`;
    }
    case "dated-note": return `${cap(name)} holds only confirmed dates, each with its record. In the summer kit Project it reaches every chat next week's team opens there${route === "redo" ? ", as it is" : ""}.`;
    case "chat-handoff": return whole(piece) ? "The whole chat brings the brainstorming along, Rooftop astronomy included. Claude can cut it down to the confirmed dates with their sources."
      : oneLine(piece) ? "The one-line recap drops the dates parents ask about, and next week's team can't open “the old chat”. Claude can write the dates with their sources."
      : "The handover note calls the rain plan confirmed, but the minutes list it as pending. Claude can redo it with only what the minutes confirm.";
    case "weekly-prompt": return `${cap(name)} is typed or pasted by hand, so every copy drifts. In the summer kit Project's instructions, every chat ${piece.heir} opens there runs it the same way.`;
  }
}

/** The real name of the move, said once under the result. */
export function termFor(piece: Piece, route: Route): string {
  if (route === "redo") {
    if (correctRoute(piece) !== "redo") return "a new draft from Claude";
    return piece.kind === "locked-plan" ? "the same plan, in a form its readers can edit" : piece.kind === "unvoted-ids" ? "a new prompt, from the signed minutes alone"
      : piece.kind === "text-list" ? "the same IDs, in the shape the loader parses" : "only the confirmed facts, with their sources";
  }
  const terms: Record<Exclude<Route, "redo">, string> = {
    kit: "an editable doc (a Claude doc or a Word file)", catalog: "structured output: a JSON list", ideas: "ideas kept apart from decisions until a vote",
    handoff: "Project knowledge and instructions", quick: "a faster, lower-cost model tier", effort: "the effort setting, same model",
    deep: "a more capable, slower model tier",
  };
  return terms[route];
}

/** The camera's corner for a piece's question. */
export const lookOf = (piece: Piece): Group => askOf(piece);

// ---- Stage 2: the packing list, one page per question ------------------------------------------------------------------

export type SettingRow = { kind: Concept; label: string; short: string };
export type SettingPage = { group: Group; name: string; room: string; line: string; question: string; hint: string; rows: readonly SettingRow[]; options: readonly { route: Route; label: string }[] };
/** A batch row says last week's batch and its spot check, so the page asks for a reading of the numbers, not a type. */
const lastWeek = (kind: Concept, pick: number, what: string) => {
  const check = pieceFor(kind, pick).check!;
  return `Last week's ${what}, spot check on ${check.per}: Quick ${check.quick}, more effort ${check.effort}, Deep ${check.deep}; needed ${check.minimum}`;
};
export const settingPages: readonly SettingPage[] = [
  { group: "staff", name: "What goes to staff", room: "the staff kit box",
    line: "Librarians run sessions from whatever lands in the staff kit box.",
    question: "Where does each of these go?",
    hint: "Think back to the ideas and the plans staff couldn't edit: what did each need before it could reach staff?",
    rows: [{ kind: "approved", label: "Last week's Paper Bridges plan: a doc made from the signed minutes", short: "approved plans" },
      { kind: "idea", label: "Comic jam (C-07), pinned on the whiteboard on June 9", short: "ideas" },
      { kind: "locked-plan", label: "The Shadow Theater plan, sent to the kit as a PDF", short: "locked plans" }],
    options: [{ route: "ideas", label: "Hold it with the ideas" }, { route: "kit", label: "Into the staff kit" }, { route: "redo", label: "Redo it as a doc" }] },
  { group: "catalog", name: "What the catalog loads", room: "the catalog loader",
    line: "The loader publishes every ID it's given, unchecked, on Saturday.",
    question: "What should happen to each kind of list?",
    hint: "Remember the lists that would have loaded: what did the minutes say about every ID on them?",
    rows: [{ kind: "json-ids", label: "Last Saturday's list [\"P-18\",\"S-26\"], from the signed minutes", short: "exact JSON lists" },
      { kind: "unvoted-ids", label: "Last Saturday's list [\"P-18\",\"R-31\"], from the planning chat", short: "lists with an unvoted ID" },
      { kind: "text-list", label: "Last Saturday's list, written as “P-18, S-26”", short: "lists in other shapes" }],
    options: [{ route: "redo", label: "Redo it from the minutes" }, { route: "ideas", label: "Hold it with the ideas" }, { route: "catalog", label: "Load it" }] },
  { group: "readers", name: "Which reader takes a batch", room: "the three readers and the trial board",
    line: "Readers cost time and money: plain Quick least, then more effort, then Deep.",
    question: "Which reader takes each batch?",
    hint: "For each batch, which is the cheapest reader whose spot check reaches the minimum?",
    rows: [{ kind: "routine", label: lastWeek("routine", 1, "40 craft-supply requests"), short: "batches Quick handles" },
      { kind: "written-notes", label: lastWeek("written-notes", 0, "volunteer availability forms"), short: "batches more effort rescues" },
      { kind: "conflicts", label: lastWeek("conflicts", 0, "branch notes that disagree"), short: "batches only Deep handles" }],
    options: [{ route: "deep", label: "Deep" }, { route: "quick", label: "Quick" }, { route: "effort", label: "Quick, more effort" }] },
  { group: "handoff", name: "What next week's team works from", room: "the summer kit Project binder",
    line: "Next week's team can't see our chats, only the summer kit Project.",
    question: "What goes into the summer kit Project?",
    hint: "Picture the parent's question, and the prompt someone retypes every week. Which of these should every chat start from?",
    rows: [{ kind: "dated-note", label: "Jonah's note: this week's dates, each with its minutes entry", short: "confirmed dates" },
      { kind: "chat-handoff", label: "The whole planning chat, offered as next week's handoff", short: "chats and recaps" },
      { kind: "weekly-prompt", label: "Reese's Saturday catalog prompt, pasted in by hand each week", short: "weekly prompts" }],
    options: [{ route: "kit", label: "Into the staff kit" }, { route: "handoff", label: "Into the Project" }, { route: "redo", label: "Redo it: confirmed facts" }] },
];
export const pageOf = (kind: Concept) => settingPages.find(({ rows }) => rows.some((row) => row.kind === kind))!;
export const rowOf = (kind: Concept) => pageOf(kind).rows.find((row) => row.kind === kind)!;
/** A route in a sentence about the packing list ("sends … to Deep"). */
export const routePhrase: Record<Route, string> = {
  kit: "into the staff kit", catalog: "to the loader", ideas: "to the ideas tray", handoff: "into the summer kit Project",
  quick: "to plain Quick", effort: "to Quick with more effort", deep: "to Deep", redo: "back to Claude",
};
/** The packing-list line a wrong step names: the piece that went the wrong way, said in the row's own words. */
export function blameOf(step: DayStep<Piece>, list: Readonly<Record<string, string>>): { setting: string; because: string } {
  const action = step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!;
  const kind = (action.item as Piece).kind;
  return { setting: pageOf(kind).group, because: `Your list sends “${rowOf(kind).label}” ${routePhrase[(list[kind] ?? action.route) as Route]}.` };
}
/** Every wrong step on a page blamed on one line: the rows the list sent the wrong way, in the rows' own words, grouped by
 *  where they went ("Last summer's list sends “…” and “…” into the staff kit."). One issue per page keeps a day's result
 *  to four lines at most, so it fits the box without scrolling. */
export function pageBlame(steps: readonly DayStep<Piece>[], list: Readonly<Record<string, string>>, whose = "Your list"): (step: DayStep<Piece>) => { setting: string; because: string } {
  const blamed = (step: DayStep<Piece>) => ((step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!).item as Piece).kind;
  const wrong = new Set(steps.filter(({ correct }) => !correct).map(blamed));
  const lines = new Map<Group, string>();
  for (const page of settingPages) {
    const routes = new Map<Route, string[]>();
    for (const { kind, label } of page.rows) if (wrong.has(kind)) {
      const route = list[kind] as Route;
      routes.set(route, [...routes.get(route) ?? [], `“${label}”`]);
    }
    if (routes.size) lines.set(page.group, `${whose} sends ${[...routes].map(([route, labels]) => `${labels.join(" and ")} ${routePhrase[route]}`).join(", and ")}.`);
  }
  return (step) => { const page = pageOf(blamed(step)).group; return { setting: page, because: lines.get(page) ?? blameOf(step, list).because }; };
}
/** A route on stage 3's plan, in a word or two. */
const routeShort: Record<Route, string> = { kit: "staff kit", catalog: "load", ideas: "ideas tray", handoff: "Project", quick: "Quick", effort: "Quick + effort", deep: "Deep", redo: "Claude" };
/** The list as it reads on stage 3's plan: one line per page, grouped by where things go ("Claude: locked plans"). */
export function pageSummary(page: SettingPage, list: Readonly<Record<string, string>>) {
  const routes = new Map<string, string[]>();
  for (const { kind, short } of page.rows) {
    const where = routeShort[list[kind] as Route] ?? "unset";
    routes.set(where, [...routes.get(where) ?? [], short]);
  }
  return [...routes].map(([where, shorts]) => `${where}: ${shorts.join(" and ")}`).join(" · ");
}

// ---- Old saves ----------------------------------------------------------------------------------------------------------

/** A packing list saved before `wrong-format` split into `locked-plan` and `text-list` (and before written notes and the
 *  weekly prompt were kinds): the old line carries into both halves, and any kind still missing starts as last summer's. */
export function migrateRules(rules: Readonly<Record<string, string>>, raw: Readonly<Record<string, unknown>> | null): Record<string, string> {
  const next: Record<string, string> = { ...rules };
  const old = raw?.["wrong-format"];
  if (typeof old === "string") {
    if (!next["locked-plan"]) next["locked-plan"] = old === "redo" ? "redo" : "kit";
    if (!next["text-list"]) next["text-list"] = old === "redo" ? "redo" : "catalog";
  }
  if (!Object.keys(rules).length && typeof old !== "string") return next;
  for (const { id, sample } of activityKit.rules.kinds) if (!next[id]) next[id] = replacedRoute(sample);
  return next;
}
/** Day records from before the split: what was learned on `wrong-format` counts for both of its halves. */
export function migrateShifts<S extends { concepts: Partial<Record<string, unknown>> }>(state: S): S {
  const old = state.concepts["wrong-format"];
  if (!old || (state.concepts["locked-plan"] && state.concepts["text-list"])) return state;
  return { ...state, concepts: { ...state.concepts, "locked-plan": state.concepts["locked-plan"] ?? old, "text-list": state.concepts["text-list"] ?? old } };
}

/** Every piece the desk can show by hand: each kind's variants (the check script walks them). */
export const everyPiece = (count: Readonly<Record<Concept, number>>) =>
  (Object.keys(count) as Concept[]).flatMap((kind) => Array.from({ length: count[kind] }, (_, pick) => pieceFor(kind, pick, pick % sessionDates.length)));

export { trial };
export type { Concept, Group, Piece, Reader, Route, SpotCheck, TrialRow };
