// Olive Street Central Library · "Modernize the archive search" (CCAR-P, guide v1.1: 3.3 trade accuracy against latency,
// 3.4 monitor integrations at scale, 3.5 chunk and index sources, 3.6 match retrieval to queries, 4.4 isolate system
// failures; December 7 guide: 3.3 relieve the binding performance constraint, 3.4 identify instrumentation gaps, 3.5
// select a retrieval architecture, 4.5 isolate root causes from traces). Spec: research/mission-briefs/archive-index.md.
// In the archive search engineering room the search is a cutting table and a card catalog. Things reach the table: a
// manual back from revision, a revision notice, a researcher's query slip (an exact accession number, a question in plain
// words, a code and a question together, or a rare hard question the difficulty check flagged), a stopwatch reading, a
// wrong answer brought back. For each
// one someone says what is about to happen and the learner decides what the search does. Stage 2 is the index plan
// (lib/missions/archive-index.ts); the big day is a research day against the line "95 of every 100 searches under 160 ms".
// The archive holds 310 manuals (about 12,000 pages), so it needs an index: the plan's first page asks.
// The stage times (61, 112, 32 ms) and the 71% → 96% lift are this world's own fixture, never facts about rerankers.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "manual" | "notice" | "exact-id" | "plain" | "mixed" | "flagged" | "latency" | "wrong-result";
// "section" is a thing handled with its labels on: a manual cut at each procedure with its header on every card, or a
// search traced with each stage timed under one ID. "bare" is the same thing left without them.
export type Route = "section" | "bare" | "retire" | "lexical" | "semantic" | "hybrid" | "rerank";

/** A procedure as the archive holds it (lib/claude/fieldwork.ts). */
export type Procedure = { accession: string; revision: string; collection: string; title: string; body: string };

// Bodies share no words with the questions people type for them (the hard questions all say "move" or "unfolded", the
// plain ones "publish", "write down", "reuse"), so keyword search really does find nothing for them.
export const procedures: Readonly<Record<string, Procedure>> = {
  "M-027": { accession: "M-027", revision: "R2", collection: "Public services", title: "Reading room booking", body: "Use the public calendar and confirm with the desk." },
  "Q-318": { accession: "Q-318", revision: "R3", collection: "Map conservation", title: "Oversize map handling", body: "Use a rigid board, and two people for anything wider than a desk." },
  "Q-381": { accession: "Q-381", revision: "R1", collection: "Map conservation", title: "Oversize map storage", body: "Store flat in the controlled cabinet." },
  "M-079": { accession: "M-079", revision: "R5", collection: "Public services", title: "Reproduction permission", body: "Log permission by accession number." },
  "G-116": { accession: "G-116", revision: "R3", collection: "Records management", title: "Register transfer", body: "Record the destination and transfer date." },
};

/** The search's stage times (this archive's own measurements): finding cards with one search or both, the rerank (the
 *  same on every list it runs on), and packing the passages into Claude's prompt. The line is a p95 over the day. */
export const timing = { indexOne: 44, indexBoth: 61, rerank: 112, compose: 32, limit: 160 } as const;

/** What someone at the table says they are about to do: nothing in particular, the right move, or a tempting wrong one. */
export type Proposal = "none" | "right" | "wrong" | "ask";
/** The stage a wrong answer got in through, as the trace shows it: an import that dropped the revision field, a filter
 *  whose settings let a retired card through, or no retrieval fault at all (only R2 reached Claude, and the old rule came
 *  from the system prompt's worked example: a prompt failure). */
export type Cause = "import" | "filter" | "prompt";

/** One thing that reached the cutting table. */
export type Piece = {
  id: string;
  kind: Concept;
  /** The researcher's query, or what the person who brought it says. */
  text: string;
  /** The procedure the right answer is (a manual: its first section; a notice: the procedure revised). */
  accession: string;
  /** An exact-ID slip: the near-identical number search by meaning brings back instead (none: a near neighbour). */
  twin?: string;
  /** A slip with a code and a question together: the procedure the question part asks for, and its words. */
  second?: string;
  phrase?: string;
  /** Which three answers the talk layout asks (a flagged question sometimes offers "Both, merged"; a mixed slip sometimes
   *  offers the rerank, which finds both cards but adds time a routine slip doesn't need; a manual sometimes offers a
   *  page cut in place of the 300-word one; a notice offers deleting or down-ranking; a reading the model span or the log). */
  variant?: 0 | 1;
  /** A table-only variant where the usual move is wrong (a manual with no headers, a revision that stays in force at the
   *  branches, a reading that is already traced). The plan has no setting for the first and last, so the checks hold the
   *  plan to the usual variants there; a revision in force somewhere is its own rules kind ("scoped") and research day
   *  has one. */
  counter?: true;
  /** A manual: its name, its pages and the procedures in it (`headerless`: written as running text, no headers to cut on). */
  manual?: { name: string; pages: number; sections: readonly string[]; headerless?: boolean };
  /** A notice or a wrong answer: the old revision still in the index. A notice with `scope` doesn't retire it: the old
   *  revision stays in force there (the branch libraries) and the new one applies everywhere else. */
  retired?: { revision: string; body: string; when: string; scope?: string };
  /** A reading that already has each stage timed under one trace ID (the alert is the gap). */
  traced?: boolean;
  /** A wrong answer: the stage it really got in through, and the one Mei suspects first. */
  cause?: Cause;
  suspect?: Cause;
  /** A reading or a wrong answer: the query it came from. */
  query?: string;
  /** A reading: another of the morning's slowest searches. */
  also?: string;
  /** A reading: the p95 the stopwatch shows. */
  total?: number;
  /** What the person who brought it says they're about to do (manuals, notices, readings, wrong answers). */
  proposal?: Proposal;
};

const nolan: Speaker = { name: "Nolan Price", role: "Archivist", portrait: "nolan" };
const mei: Speaker = { name: "Mei Chen", role: "Search engineer" };

export const routes = [
  { id: "section", label: "With its labels", hint: "A card per procedure with its header, or each stage timed under one trace ID" },
  { id: "bare", label: "Left without its labels", hint: "Text without its revision and collection, or a time without its stage" },
  { id: "retire", label: "Out of the search", hint: "Kept in the archive, unable to answer" },
  { id: "lexical", label: "Keyword search", hint: "Finds cards with exactly these words or codes" },
  { id: "semantic", label: "Search by meaning", hint: "Understands what you mean, not just the letters" },
  { id: "hybrid", label: "Both, merged", hint: "Keyword and meaning, one list" },
  { id: "rerank", label: "Both, then a rerank", hint: "A second pass reorders what both searches find. It adds time" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Piece>["conceptNotes"] = {
  manual: {
    title: "A manual to cut",
    note: "Where a manual has headers, cut where each procedure starts and ends, and put its revision and collection on the card. A 300-word strip or a page loses its header; a whole manual buries the procedure under the rest. Where there are no headers, a card can't say what it is on its own: Anthropic's contextual retrieval adds a short note (usually 50–100 tokens) to each chunk, written from the whole document, naming what it is before it's indexed.",
    examTerm: "Chunk by document structure with contextual metadata", objective: "3.5",
  },
  notice: {
    title: "A revision notice",
    note: "A retired revision comes out of the search, even though collections keep it for the record: only cards marked active may answer (a filter on revision status, also called a metadata filter). But read the notice: a revision that stays in force somewhere isn't retired. Then both answer, each card saying where it applies.",
    examTerm: "Filter retrieval to the authoritative revision", objective: "3.5",
  },
  "exact-id": {
    title: "An exact accession number",
    note: "Q-318 and Q-381 look almost the same to search by meaning. A code needs an exact match, which keyword search gives: that's the half of a hybrid search that catches codes.",
    examTerm: "Lexical retrieval for identifiers: the keyword half of hybrid search", objective: "3.6",
  },
  plain: {
    title: "A question in plain words",
    note: "Researchers don't use our words, so what they type isn't printed on the card. Search by meaning matches the idea; keyword search finds nothing. That's the other half of a hybrid search.",
    examTerm: "Semantic retrieval for paraphrases: the meaning half of hybrid search", objective: "3.6",
  },
  mixed: {
    title: "A code and a question together",
    note: "One slip, two requests: a code, which keyword search matches exactly, and a question in someone's own words, which search by meaning matches. Run both searches and merge their lists (rank fusion), so each catches what the other misses.",
    examTerm: "Hybrid retrieval: keyword (BM25) and embeddings, merged by rank fusion", objective: "3.6",
  },
  flagged: {
    title: "A hard question the check flagged",
    note: "Storage and handling both match a question about moving a large sheet, and search by meaning puts storage first; keyword search finds nothing, so merging doesn't change that. The rerank sorts it out, at 112 ms a time. Flagged questions are about 4 in 100, inside the 5 slow searches in 100 a p95 allows; on every query the rerank would break the line.",
    examTerm: "Rerank the slice where the measured lift justifies the latency", objective: "3.3",
  },
  latency: {
    title: "A slow reading",
    note: "One total can't tell you which stage was slow: give each search one trace ID and time each stage under it (find, rerank, pack), with no queries or source text in the log. An alert on the daily average stays quiet while the slowest searches break the line, so alert on the p95.",
    examTerm: "Propagate trace IDs with per-stage timing", objective: "3.4",
  },
  "wrong-result": {
    title: "A researcher got an old rule",
    note: "Walk back from the bad answer, stage by stage, and read what each one did: a card with no revision points at the import, a retired card the filter passed points at the filter, and an old rule when only the current card reached Claude points at the prompt, not retrieval. Fix the first stage that went wrong.",
    examTerm: "Walk back from a bad answer to the stage that let it in", objective: "4.4",
  },
};

// ---- The material on the table ---------------------------------------------------------------------------------------

// Each manual's procedures run from half a page to three pages, so its page count fits the procedures in it. The fourth
// is a short handbook written as running text, with no headers to cut on: there the usual cut is wrong.
const manuals: readonly { name: string; pages: number; sections: readonly string[]; headerless?: boolean }[] = [
  { name: "Map conservation manual", pages: 14, sections: ["Q-318", "Q-381", "Q-402", "Q-415", "Q-427", "Q-440"] },
  { name: "Public services manual", pages: 22, sections: ["M-027", "M-031", "M-036", "M-079", "M-081", "M-090", "M-094", "M-102", "M-110"] },
  { name: "Records management manual", pages: 9, sections: ["G-116", "G-120", "G-124", "G-131"] },
  { name: "Reading room handbook", pages: 4, sections: ["R-201", "R-202", "R-203"], headerless: true },
];
/** How the handbook with no headers starts: three procedures run together, nothing on the page says where one ends. */
export const handbookOpening = "Seats are booked on the public calendar. Bags go in the lockers by the door. Pencils only at the tables, and…";
// The first three retire an old revision. The last two don't: the old one stays in force somewhere, and the new one
// applies everywhere else, so both must keep answering, each card saying where it applies.
const notices: readonly { accession: string; revision: string; body: string; when: string; scope?: string }[] = [
  { accession: "M-027", revision: "R1", body: "Book in person.", when: "January" },
  { accession: "G-116", revision: "R2", body: "Note the transfer in the day book.", when: "March" },
  { accession: "M-079", revision: "R4", body: "Ask the archivist before any copy is made.", when: "April" },
  { accession: "M-079", revision: "R4", body: "Ask the archivist before any copy is made.", when: "May", scope: "at the branch libraries" },
  { accession: "G-116", revision: "R2", body: "Note the transfer in the day book.", when: "June", scope: "for loans between branches" },
];
const ids = [["Q-318", "Q-381"], ["Q-381", "Q-318"], ["G-116", undefined], ["M-079", undefined]] as const;
// One plain question carries a number that isn't a code (1952), so "a number means keyword search" isn't a rule.
const plainQueries = [
  ["Publication rights", "M-079"],
  ["Can I publish a photo from the archive in my book?", "M-079"],
  ["A ledger is going to the county office. What do I write down?", "G-116"],
  ["Can a newspaper reuse a photo from 1952?", "M-079"],
  ["Who decides if a newspaper can reuse an old photograph?", "M-079"],
] as const;
// None shares a word with Q-318's card, so only search by meaning finds it, close behind storage, and merging in
// keyword search (which finds nothing) leaves that order as it is.
const hardQueries = [
  "How do I move a large unfolded sheet?",
  "What's the safe way to carry a big unfolded plan to the scanner?",
  "Moving a large unfolded survey sheet between rooms",
] as const;
// A code and a question in plain words on one slip. The question shares no word with its card's title or body.
const mixedQueries = [
  ["Q-318", "how do I lend a ledger to another office?", "G-116", "lend a ledger", "Q-381"],
  ["G-116", "can a newspaper reuse an old photo?", "M-079", "reuse an old photo", undefined],
  ["M-079", "what do I write down when a ledger leaves the building?", "G-116", "a ledger leaves", undefined],
] as const;
const timedQueries = [["Publication rights", "M-079", "G-116"], ["G-116", "G-116", "Publication rights"], ["Register transfer", "G-116", "Q-318"]] as const;
const staleQueries = ["Reserve a seat", "Where do I book a reading-room seat?", "Reserve a seat for Saturday"] as const;
const causes: readonly Cause[] = ["import", "filter", "prompt"];
/** The stage Mei suspects, as she'd say it. */
export const causeWords: Record<Cause, string> = { import: "the way last week's cards came in", filter: "the check that should hold old cards back", prompt: "what Claude was told before it answered" };

let serial = 0;
const pieceId = () => `AX-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;
/** Who proposes what, spread across the variants so the announced move is sometimes right and sometimes not. */
const proposalOf = (pick: number, length: number, options: readonly Proposal[]) => options[Math.floor(pick / length) % options.length];
/** Which answer set a slip offers, alternating across each round of its variants. */
const variantOf = (pick: number, length: number) => (Math.floor(pick / length) % 2) as 0 | 1;

export function pieceFor(kind: Concept, pick: number): Piece {
  const at = <T,>(list: readonly T[]) => list[pick % list.length];
  switch (kind) {
    case "manual": {
      const manual = at(manuals);
      const proposal = proposalOf(pick, manuals.length, ["none", "wrong", "right"]);
      // A manual with headers offers a 300-word cut or a page cut beside the right one; the handbook has its own set.
      const variant = manual.headerless ? 0 : variantOf(pick, manuals.length);
      const opening = `The ${manual.name} is back from revision, ${manual.pages} pages.`;
      const text = proposal === "none" ? `${opening} I'm about to put it into the search.`
        : manual.headerless ? (proposal === "wrong" ? `${opening} I'm about to cut it at each procedure, like the others.` : `${opening} I'm about to have every card say up top which part of the handbook it comes from.`)
        : proposal === "right" ? `${opening} I'm about to cut it where each procedure starts.`
        : variant === 1 ? `${opening} The search cuts every page today, and I'm about to do the same.`
        : `${opening} The tool's default cuts every 300 words, and I'm about to let it.`;
      return { id: pieceId(), kind, accession: manual.sections[0], manual, proposal, text, variant, ...(manual.headerless && { counter: true as const }) };
    }
    case "notice": {
      const notice = at(notices);
      const variant = variantOf(pick, notices.length);
      const proposal = proposalOf(pick, notices.length, ["none", "wrong", "right"]);
      const old = `${notice.accession} ${notice.revision}`;
      const opening = `Collections sent a revision notice for ${old}.`;
      const pull = "I'm about to pull it out of the search and leave it on file.";
      const text = proposal === "none" ? `${opening} I'm about to sort out the index.`
        : notice.scope ? (proposal === "wrong" ? `${opening} ${pull}` : `${opening} I'm about to keep both, each card marked with where it applies.`)
        : proposal === "right" ? `${opening} ${pull}`
        : variant === 1 ? `${opening} I'm about to rank ${procedures[notice.accession].revision} above it, so it comes first.`
        : `${opening} I'm about to delete it, so it can never answer.`;
      return { id: pieceId(), kind, accession: notice.accession, variant, proposal, text,
        retired: { revision: notice.revision, body: notice.body, when: notice.when, ...(notice.scope && { scope: notice.scope }) } };
    }
    case "exact-id": {
      const [accession, twin] = at(ids);
      return { id: pieceId(), kind, accession, twin, text: accession };
    }
    case "plain": {
      const [text, accession] = at(plainQueries);
      return { id: pieceId(), kind, accession, text };
    }
    case "mixed": {
      const [accession, question, second, phrase, twin] = at(mixedQueries);
      return { id: pieceId(), kind, accession, second, phrase, twin, text: `${accession}, and ${question}`, variant: variantOf(pick, mixedQueries.length) };
    }
    // Most flagged questions offer the merge (wrong here: keyword search finds nothing to merge); now and then keyword search.
    case "flagged": return { id: pieceId(), kind, accession: "Q-318", text: at(hardQueries), variant: pick % hardQueries.length === 1 && variantOf(pick, hardQueries.length) === 1 ? 1 : 0 };
    case "latency": {
      const [query, accession, also] = at(timedQueries);
      const traced = Math.floor(pick / timedQueries.length) % 2 === 1;
      const proposal = proposalOf(pick, timedQueries.length, ["none", "wrong", "right"]);
      const total = timing.indexBoth + timing.rerank + timing.compose;
      const opening = `Searches like these pushed this morning's p95 to ${total} ms, over our ${timing.limit} line.`;
      const trace = "I'm about to tag every search so we can see how long find, rerank and pack each take.";
      const alert = "I'm about to move the alert to the p95.";
      const text = proposal === "none" ? `${opening} I'm about to dig in.`
        : traced ? (proposal === "right" ? `${opening} ${alert}` : `${opening} I'm about to time Claude's answer under its own ID too.`)
        : proposal === "right" ? `${opening} ${trace}` : `${opening} ${alert}`;
      // An already-traced reading always offers the model-call span (Mei's tempting move there); the others alternate.
      return { id: pieceId(), kind, accession, query, also, total, proposal, text, variant: traced ? 1 : (pick % 2) as 0 | 1,
        ...(traced && { traced, counter: true as const }) };
    }
    case "wrong-result": {
      const query = at(staleQueries);
      const cause = causes[Math.floor(pick / staleQueries.length) % causes.length];
      const proposal = (["none", "wrong", "right"] as const)[pick % 3];
      const suspect = proposal === "right" ? cause : proposal === "wrong" ? causes[(causes.indexOf(cause) + 1) % causes.length] : undefined;
      return { id: pieceId(), kind, accession: "M-027", query, retired: { revision: "R1", body: "Book in person.", when: "January" }, proposal, cause,
        ...(suspect && { suspect }), text: `I searched “${query}” and was told to book in person. The desk says that stopped in January.` };
    }
  }
}

/** What Nolan says about a wrong answer a researcher brought back (he speaks for it; `who` is the researcher's first name). */
export function wrongAnswerLine(piece: Piece, who: string) {
  const opening = `${who} searched “${piece.query}” and was told to book in person, which stopped in January.`;
  return piece.suspect ? `${opening} Mei suspects ${causeWords[piece.suspect]}, and she's about to start there.` : `${opening} Mei's about to start on it.`;
}

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(piece: Piece): Route {
  switch (piece.kind) {
    // A manual with no headers is "handled with its labels on" by a context note on each card (the desk's move for it).
    case "manual": return "section";
    // A revision that stays in force somewhere isn't retired: both stay in, each card saying where it applies.
    case "notice": return piece.retired?.scope ? "section" : "retire";
    case "exact-id": return "lexical";
    case "plain": return "semantic";
    case "mixed": return "hybrid";
    case "flagged": return "rerank";
    case "latency": case "wrong-result": return "section";
  }
}

/** The old search: whole pages with a title, dense matching only, no reranking, retired revisions left in, the total time only. */
export function replacedRoute(piece: Piece): Route {
  switch (piece.kind) {
    case "manual": case "latency": case "wrong-result": return "bare";
    case "notice": return piece.retired?.scope ? "bare" : "section";
    default: return "semantic";
  }
}

const name = (accession: string) => { const procedure = procedures[accession]; return `${accession} ${procedure.revision} · ${procedure.title}`; };
const routine = timing.indexBoth + timing.compose;
const reranked = routine + timing.rerank;
const wrong = (text: string, minutes: number, stake = false): Outcome<Piece> => ({ correct: false, text, minutes, ...(stake && { stake }) });

/** A route that only makes sense for another kind of thing on the table. */
function misplaced(piece: Piece, route: Route): Outcome<Piece> {
  const what = { manual: "The manual", notice: "The notice", "exact-id": "The slip", plain: "The slip", mixed: "The slip", flagged: "The slip", latency: "The reading", "wrong-result": "The complaint" }[piece.kind];
  const text: Record<Route, string> = {
    // Never reached for a manual or a reading, where "section" is right; a slip isn't a source to cut.
    section: `${what} isn't a source to cut. It sat on the cutting table and nobody got an answer.`,
    bare: `${what} was filed as bare text. Nothing came of it, and the researcher came back to the desk.`,
    retire: `${what} went into the retired bin. Nobody acted on it.`,
    lexical: `${what} went to keyword search as if it were a query. Nothing useful came back.`,
    semantic: `${what} went to search by meaning as if it were a query. Nothing useful came back.`,
    hybrid: `${what} went to both searches as if it were a query. Nothing useful came back.`,
    rerank: `There was nothing to rerank. ${what} waited on the table.`,
  };
  return wrong(text[route], 4);
}

// The rerank's cost is the rerank's alone: both searches, merged, cost 61 + 32 = 93 ms.
const rerankedRoutine = `Both searches found it in ${routine} ms (finding ${timing.indexBoth} + packing ${timing.compose}). The rerank's ${timing.rerank} made it ${reranked} and changed nothing. Do that on every routine question and 95 of every 100 searches take ${reranked} ms: the p95 line breaks.`;

/** What walking back from “Book in person” shows, for each stage it can have got in through. */
const walkedBack: Record<Cause, string> = {
  import: "Walking back: Claude got M-027 R1's card, and the filter passed it because the card had no revision on it. Last week's import left the field off. Mei pulled R1; the import is next.",
  filter: "Walking back: R1's card said retired, and the filter passed it anyway. Last week's settings change left Public services out of the filter. Mei put it back.",
  prompt: "Walking back: only R2's card reached Claude, so retrieval did its job. The old rule came from the system prompt's worked example. Mei rewrote it to match R2.",
};

export function consequence(piece: Piece, route: Route): Outcome<Piece> {
  const right = correctRoute(piece);
  const procedure = procedures[piece.accession];
  const old = `${piece.accession} ${piece.retired?.revision ?? "R1"}`;
  const scope = piece.retired?.scope;
  if (route === right) {
    // Lazy: only this kind's line is built (a handbook card has no entry in `procedures`).
    const done: Record<Concept, () => string> = {
      manual: () => piece.manual?.headerless
        ? `Each card from the ${piece.manual.name} got a short note, written from the whole handbook, naming its procedure and revision. An answer now says which one it is.`
        : `The ${piece.manual?.name} is cut at each procedure. Every card names its revision and collection, so an answer says which version it is.`,
      notice: () => scope ? `Both stay in the search, each card saying where it applies: ${old} ${scope}, ${procedure?.revision} everywhere else. Every answer names its revision, so researchers there still get ${old}.`
        : `${old} is out of the search and still in the archive, in the retired drawer. Only ${procedure.revision} answers now.`,
      "exact-id": () => `Keyword search (the lexical drawer) matched ${piece.accession} exactly: ${name(piece.accession)}. That's the half of a hybrid search that catches codes.`,
      plain: () => `Search by meaning (the semantic drawer) matched the idea: ${name(piece.accession)}. That's the half of a hybrid search that catches people's own words.`,
      mixed: () => `Keyword search caught ${piece.accession}; search by meaning caught ${name(piece.second ?? piece.accession)}. Merged, both came back in one list, in ${routine} ms.`,
      flagged: () => `Both searches found handling and storage; the rerank put ${name("Q-318")} first. It took ${reranked} ms, and that's fine: about 4 in 100 questions are this hard.`,
      latency: () => piece.traced
        ? "The alert now watches the p95, not the average: it rang the next time more than 5 in 100 searches went over 160. The stages on the board showed why: the rerank was running on routine questions."
        : `One trace ID across the stages: find ${timing.indexBoth} ms, rerank ${timing.rerank}, pack ${timing.compose}. The rerank was running on routine questions, and that's what pushed the p95 over.`,
      "wrong-result": () => walkedBack[piece.cause ?? "import"],
    };
    return { correct: true, text: done[piece.kind](), minutes: 0 };
  }
  switch (piece.kind) {
    case "manual":
      if (route === "bare") return wrong(`A card from the ${piece.manual?.name} answered with no revision or collection on it: its header was on another card. The researcher couldn't tell which version it was.`, 6, true);
      if (route === "retire") return wrong(`The current ${piece.manual?.name} went into the retired bin. Its procedures stopped answering and researchers came to the desk.`, 8);
      if (route === "lexical" || route === "semantic" || route === "hybrid") return wrong(`The manual went into the search uncut. Every answer was all ${piece.manual?.pages} pages, and the procedure was somewhere inside.`, 6);
      return misplaced(piece, route);
    case "notice": {
      const quoted = `“${piece.retired?.body}”`;
      if (scope) {
        if (route === "retire") return wrong(`${old} came out of the search, but it's still the rule ${scope}. A researcher asking from there was handed ${procedure.revision}'s rule instead.`, 8, true);
        if (route === "rerank") return wrong(`${procedure.revision} now comes first everywhere, so researchers ${scope} were handed it, not the ${old} still in force there.`, 8, true);
        if (route === "bare") return wrong(`${old} went in with nothing saying where it applies. Answers mixed the two rules, and nobody could tell which was theirs.`, 8, true);
        return wrong(`${old} was filed for ${route === "lexical" ? "keyword search" : route === "semantic" ? "search by meaning" : "both searches"}, with nothing saying where it applies. Answers mixed the two rules.`, 8, true);
      }
      if (route === "section") return wrong(`${procedure.revision} is marked current, but nothing stops ${old} answering. A researcher was told “${(piece.retired?.body ?? "").replace(/[.]$/, "")}”, which was retired in ${piece.retired?.when}.`, 8, true);
      if (route === "bare") return wrong(`${old} went in with no revision on it. Nothing could tell it from ${procedure.revision}, and it answered first: ${quoted}`, 8, true);
      if (route === "rerank") return wrong(`Ranked below ${procedure.revision}, ${old} came second, not never. On questions where its words matched better it came first again and answered ${quoted}`, 8, true);
      return wrong(`${old} was filed for ${route === "lexical" ? "keyword search" : route === "semantic" ? "search by meaning" : "both searches"}, still active. A researcher was told ${quoted}`, 8, true);
    }
    case "exact-id":
      if (route === "semantic") return piece.twin
        ? wrong(`Search by meaning brought back ${name(piece.twin)} for ${piece.accession}. To it the two numbers look almost the same, and the researcher got the wrong procedure.`, 6, true)
        : wrong(`Search by meaning brought back the cards nearest ${piece.accession}, and none of them was ${piece.accession}. A code carries little meaning. The researcher came to the desk.`, 5);
      if (route === "rerank") return wrong(rerankedRoutine, 3);
      return misplaced(piece, route);
    case "plain":
      if (route === "lexical") return wrong(`No card has the words in “${piece.text}”, so keyword search found nothing. The researcher came to the desk.`, 5);
      if (route === "rerank") return wrong(rerankedRoutine, 3);
      return misplaced(piece, route);
    case "mixed": {
      const second = name(piece.second ?? piece.accession);
      if (route === "lexical") return wrong(`Keyword search found ${name(piece.accession)}, but no card says “${piece.phrase}”, so the second answer never came. The researcher came to the desk.`, 5);
      if (route === "semantic") return wrong(`Search by meaning found ${second}, but for ${piece.accession} it brought back ${piece.twin ? `${name(piece.twin)}, a near neighbour` : `the cards nearest ${piece.accession}, and none of them was ${piece.accession}`}. Half of it was wrong.`, 6, true);
      if (route === "rerank") return wrong(`Both searches found both cards in ${routine} ms (finding ${timing.indexBoth} + packing ${timing.compose}). The rerank's ${timing.rerank} made it ${reranked} and changed nothing. Do that on every routine slip and 95 of every 100 searches take ${reranked} ms: the p95 line breaks.`, 3);
      return misplaced(piece, route);
    }
    case "flagged":
      if (route === "semantic") return wrong(`Search by meaning put ${name("Q-381")} first. The researcher read how to store a large sheet, not how to move it.`, 6, true);
      if (route === "hybrid") return wrong(`Keyword search found nothing, so the merged list kept search by meaning's order: ${name("Q-381")} first. The researcher read how to store a large sheet, not how to move it.`, 6, true);
      if (route === "lexical") return wrong(`No card has the words in “${piece.text}”, so keyword search found nothing. The researcher came to the desk.`, 5);
      return misplaced(piece, route);
    case "latency":
      if (route === "bare") return wrong("The reading still shows one number. Nobody can say whether finding the cards, the rerank or packing them for Claude was slow.", 8);
      if (route === "rerank") return wrong(`Reranking more made the next reading worse: ${reranked} ms against the ${timing.limit} ms line.`, 5);
      return misplaced(piece, route);
    case "wrong-result":
      if (route === "bare") return wrong("Nothing showed which stage let the old rule in, and it told the next researcher to book in person.", 8, true);
      if (route === "retire") return wrong("M-027 R1 was pulled by hand. Whatever let the old rule through is still there, and it will happen again.", 6, true);
      if (route === "semantic" || route === "lexical" || route === "hybrid") return wrong(`The question went to ${route === "lexical" ? "keyword search" : route === "semantic" ? "search by meaning" : "both searches"} again. The answer was the same: “Book in person.”`, 6, true);
      return misplaced(piece, route);
  }
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

// Written to the shape of the December 7 CCAR-P samples (research/exam-realism.md §2): a system, a measured symptom, a
// constraint and a qualified lead-in in 60–76 words; four options of about 20 words that each name a real mechanism;
// and the right one never the longest, so length gives nothing away. Each is a new scenario (another archive, office or
// branch), not the mission's own table. The five tagged "architecture" are general items (December 3.3, 3.4 and 3.5 ideas
// the table only touches), asked once today's skills have their questions (proofFor ranks general items after today's skills).
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "archive-index-q-sections", concept: "manual", objective: "3.5",
    prompt: "A payments company indexes its dispute-handling runbooks for a Claude assistant in fixed 300-word chunks. In 40 test questions about chargebacks, answers quoted the right steps, but in 29 of them nothing showed which runbook version they came from: each section's header, which carries its version and owning team, sat in a different chunk from its steps. Agents must cite the version on every answer. Which change to indexing fixes the cause?",
    options: [
      ["a", "Halve the chunk size to 150 words and raise the number of chunks retrieved per query, so each chunk is more precise.", "Smaller chunks separate even more sections from their headers."],
      ["b", "Index each runbook section as one chunk, from its header to the next, and attach its version and team as metadata fields.", "The retrieved chunk carries the context needed to interpret it and to filter it."],
      ["c", "Index each runbook whole, so every section stays in the same chunk as its header and nothing is separated from its context.", "Whole runbooks crowd the context and bury the section that was asked for."],
      ["d", "Keep the 300-word chunks and instruct Claude to state which version each passage most likely comes from in every answer.", "Claude can't recover a header the chunk never contained."],
    ],
    correct: "b",
    explanation: "Chunk along the document's structure and attach the metadata each chunk needs to stand on its own: here, the section's version and team.",
  },
  {
    id: "archive-index-q-retired", concept: "notice", objective: "3.5",
    prompt: "A city council's Claude assistant answers staff questions from its policy library. Policy HR-14 version 3 (“Claim mileage on the paper form”) was withdrawn in March and version 4 is current, but both are in the index and marked active. In 20 test questions about mileage, the assistant answered from version 3 six times. Records staff must keep withdrawn versions for audits, and the fix has to hold for every future withdrawal. What should change?",
    options: [
      ["a", "Delete every HR-14 chunk from the index and re-index only version 4, then repeat that by hand whenever a policy is withdrawn.", "It throws away the record staff must keep, and depends on someone remembering."],
      ["b", "Raise the reranker's weight on recently indexed text, so the current version tends to be ranked above the withdrawn one.", "Reranking orders by relevance, not status; version 3 can still answer."],
      ["c", "Record each version's status in the index and filter retrieval to current versions, keeping version 3 stored but ineligible.", "Withdrawn text stays on record but can't answer, every time."],
      ["d", "Add an instruction to the answering prompt to prefer the newest version whenever two versions of a policy are retrieved.", "The model still receives version 3 and may quote it."],
    ],
    correct: "c",
    explanation: "Withdrawn content has to be ineligible for retrieval, which needs version status in the index and a filter on it. Ordering tricks only make it rarer.",
  },
  {
    id: "archive-index-q-withdrawn-controls", concept: "notice", objective: "3.5",
    prompt: "A water utility's Claude assistant answers staff questions from about 900 safety procedures. Each month around 15 procedure versions are withdrawn, and the compliance team must keep every withdrawn version for inspectors. Last month a withdrawn valve procedure answered 40 questions before anyone noticed. The team wants a withdrawn version unable to answer from the moment it is withdrawn, without anyone remembering to act by hand. Which changes together achieve this?",
    options: [
      ["a", "Carry each chunk's version status as a field, set from the procedure system whenever a version changes state.", "The status travels with every chunk, so nothing depends on someone remembering."],
      ["b", "Filter every retrieval to chunks whose status field says current, so withdrawn ones are never returned at all.", "Withdrawn text stays stored for inspectors but can't be retrieved."],
      ["c", "Delete withdrawn versions from the index and the document store on the day compliance announces each withdrawal.", "It loses the record inspectors need and still depends on a person acting."],
      ["d", "Raise the reranker's weight on recently updated chunks, so current versions usually come before withdrawn ones.", "Usually first is not never; the withdrawn version can still answer."],
      ["e", "Tell Claude in the system prompt to ignore any passage that mentions an effective date older than a year.", "Age isn't status, and the model still receives the withdrawn text."],
    ],
    correct: ["a", "b"], select: 2,
    explanation: "Ineligibility needs two parts: the status recorded on each chunk at the source, and a retrieval filter that reads it. Ranking and instructions only make withdrawn text rarer.",
  },
  {
    id: "archive-index-q-hybrid", concept: "mixed", objective: "3.6",
    prompt: "A parts supplier's support assistant is queried both by part number (BX-4410) and by description (“the bracket that holds the rear shelf”). In tests, dense (semantic) search alone returned BX-4401 for BX-4410 in 9 of 50 lookups, and keyword (lexical) search alone missed 35% of the description queries. The team has 300 labelled queries covering both kinds and must show the sponsor that neither kind got worse. Which design fits?",
    options: [
      ["a", "Keep dense search alone and fine-tune the embedding model on more examples of part numbers until the lookups pass.", "Embeddings still treat near-identical numbers as near-identical meanings."],
      ["b", "Switch to keyword search alone, since the part-number lookups are the failures customers have complained about the most.", "It fixes the numbers and breaks a third of the descriptions."],
      ["c", "Search product titles only with keyword matching, since every part has a distinct title that names what the part is.", "Description text drops out of the index and descriptions still miss."],
      ["d", "Run hybrid search, merging keyword and dense candidates by rank fusion, and measure each query kind on its own slice.", "Each kind of query gets the retrieval that serves it, and each slice is checked."],
    ],
    correct: "d",
    explanation: "Exact identifiers need lexical matching and paraphrases need semantic matching. Hybrid retrieval serves both; evaluate each query type separately.",
  },
  {
    id: "archive-index-q-paraphrase", concept: "plain", objective: "3.6",
    prompt: "Staff search an HR benefits handbook through a Claude assistant whose search is keyword-only. Policy-number lookups succeed 99% of the time. Plain-language questions return no results 31% of the time, and in those failures the right policy is worded differently from the question: “time off after having a baby” should find P-22 Parental leave. The team must keep policy-number lookups working as they do now. Which change addresses this?",
    options: [
      ["a", "Add embedding-based semantic search beside keyword search and merge the two result lists, so questions can match by meaning.", "A semantic path finds the paraphrase; keeping keyword search keeps the number lookups."],
      ["b", "Add a reranker over the keyword results, so that the right policy rises to the top of each list it appears in.", "Zero results leaves the reranker nothing to reorder."],
      ["c", "Replace keyword search with semantic search, since plain-language questions are the larger share of what staff ask.", "It finds the paraphrases and loses the exact number lookups that work today."],
      ["d", "Turn on stemming in keyword search, so word forms such as “leaves” and “leave” match each other in queries.", "Stemming joins forms of one word; “baby” still doesn't match “parental”."],
    ],
    correct: "a",
    explanation: "Zero results on paraphrases means lexical matching has no shared words to work with. Add semantic retrieval beside it (hybrid) so both query types are served.",
  },
  {
    id: "archive-index-q-flagged", concept: "flagged", objective: "3.3",
    prompt: "A law firm's document search must keep p95 latency under 250 ms, timed from the query to the passages handed to Claude. Finding candidates takes 120 ms, packing them for Claude 40 ms, and reranking adds 150 ms. Hard questions, which a tested difficulty signal flags, are 3% of traffic. On them, reranking lifts the right chunk into first place from 64% to 91%; on the rest it changes nothing measurable. Which design should the team trial first?",
    options: [
      ["a", "Rerank every query for consistency, and report median latency to the sponsor, since the typical search stays under the target.", "Every query then takes 310 ms, so p95 fails however the median looks."],
      ["b", "Rerank only flagged queries, accepting 310 ms on that 3%, and check quality and p95 for each slice.", "At 3 in 100 the slow ones fit inside the 5 a p95 allows; routine ones stay at 160 ms."],
      ["c", "Remove reranking entirely to protect the latency target, and report p95 alone as the measure of the search's health.", "The service is fast and the hard-question gap becomes invisible."],
      ["d", "Rerank every query, and win the time back by moving Claude's answers to a smaller, faster model tier.", "Claude's answer is timed outside the search's 250 ms, so a faster model doesn't shorten the search."],
    ],
    correct: "b",
    explanation: "Spend the expensive stage where measurement shows it helps; a percentile target leaves room for a rare slow slice. Verify quality and tail latency on each slice.",
  },
  {
    id: "archive-index-q-median", concept: "flagged", objective: "3.3",
    prompt: "A university library runs its own search stack and switched its reranker on for every query last month. Its report to the sponsor reads: “Median latency 140 ms, well under our 200 ms target.” The target is p95 at the search's service boundary. The reranker was added for hard questions, about 5 in 100, and on routine questions it changes no answer. Students say most searches now feel slower. What should the report have shown?",
    options: [
      ["a", "The reranker stage's own p95, split into hard and routine queries, since reranking is the only stage that changed.", "One stage's percentile isn't the service boundary the target names."],
      ["b", "The same median, with a note that the typical search meets the target and the complaints concern rare cases.", "The target names p95; the median hides the tail."],
      ["c", "p95 at the search's boundary, overall and for hard and routine queries separately, each against the target.", "The target's own percentile at its own boundary, plus the split that shows routine queries paying for nothing."],
      ["d", "Mean latency with the slowest 5% of searches trimmed away, so a few outliers don't distort what the sponsor sees.", "Trimming removes exactly the tail the p95 target is about."],
    ],
    correct: "c",
    explanation: "Report the percentile the requirement names, at the boundary it names, split by the slices the design treats differently.",
  },
  {
    id: "archive-index-q-trace", concept: "latency", objective: "3.4",
    prompt: "Some searches on a records office's Claude assistant take over 400 ms, but the only telemetry is one end-to-end timer per request. The team cannot tell whether finding candidates, reranking or packing the passages for Claude is slow, and the delay comes and goes. Logging policy forbids storing staff queries or retrieved passages. Which instrumentation would let an engineer locate the slow stage within the policy?",
    options: [
      ["a", "Log each slow request's query and retrieved passages for seven days, so engineers can replay it and time each stage.", "It breaks the logging policy, and a replay doesn't time the stages as they ran."],
      ["b", "Record page-load time in the staff member's browser, and alert the team when the daily mean rises above the target.", "Browser time can't separate the stages, and a mean hides the slow tail."],
      ["c", "Count the tokens in each prompt handed to Claude and track the count over time, as an indicator of how long requests take.", "Tokens speak to packing and Claude's time only; slow retrieval stays invisible."],
      ["d", "Pass one trace ID through every stage, recording each stage's duration and status and the provider's request ID.", "The slow stage can be found without storing what staff asked."],
    ],
    correct: "d",
    explanation: "Correlate every stage under one trace ID with its own timing and status. Metadata, not content, is what localises a delay.",
  },
  {
    id: "archive-index-q-payloads", concept: "latency", objective: "3.4",
    prompt: "To debug slow searches, an engineer at a clinic network proposes logging the full prompt and every retrieved source page for each request for 30 days. Requests carry patients' questions and text from restricted clinical guides, and the logging policy excludes both from logs. The team still needs to see which stage was slow and which chunks were retrieved for any given request. Which alternative keeps the debugging value within the policy?",
    options: [
      ["a", "Log the full prompt and pages only for requests slower than the target, which keeps the volume and the exposure small.", "The slow ones still put restricted content in the logs."],
      ["b", "Log each stage's duration and status with the chunk IDs and versions retrieved, joined by one trace ID per request.", "It shows which stage was slow and what was retrieved, without the content."],
      ["c", "Log the full prompt and pages as proposed, and restrict read access to the log to the search team's engineers.", "Access control doesn't make the logging allowed."],
      ["d", "Log nothing new, and ask users to report slow searches through a form with a screenshot of what they saw.", "It's slow, partial and puts the content in screenshots instead."],
    ],
    correct: "b",
    explanation: "Diagnostic IDs and per-stage metadata let you follow a request without copying the material it carried.",
  },
  {
    id: "archive-index-q-stale", concept: "wrong-result", objective: "4.4",
    prompt: "Asked how to claim mileage, a city council's assistant answers “Use the paper form”, quoting HR-14 version 3, which was withdrawn in March. The captured prompt for that request already contains version 3's text and not version 4's. In a controlled test with version 4's text placed directly in the prompt, the same model answers correctly. The team wants the cause fixed, not only this one answer. What is the most effective next step?",
    options: [
      ["a", "Move the assistant to a larger model, which should weigh the newer policy more heavily when two versions conflict.", "The model answered correctly from current text; it's being given the wrong text."],
      ["b", "Raise the response token limit and ask for both versions to be summarized, so staff can see the difference themselves.", "The model still receives only the stale evidence."],
      ["c", "Walk back from the captured prompt through retrieval, the version filter and ingestion, and find where version 3 got in.", "It isolates the stage that let the withdrawn version through."],
      ["d", "Add a line to the system prompt stating that changes made since March take priority over older policy text.", "The prompt still contains version 3, and nothing finds the broken stage."],
    ],
    correct: "c",
    explanation: "When the model answers correctly from correct context, the failure is upstream. Walk back from the bad evidence stage by stage to find where it got in.",
  },
  {
    id: "archive-index-q-isolate", concept: "wrong-result", objective: "4.4",
    prompt: "After a version filter was fixed, 2 of 200 test questions to a university's policy assistant still return a withdrawn policy. Both traces show the retrieved chunks carry no version field at all. That night every handbook was re-embedded, the filter's settings were edited, and the finance handbook got a new loader. Both bad chunks are from the finance handbook; chunks from the others carry the field. Where should the team look first?",
    options: [
      ["a", "The re-embedding job, since rebuilt vectors can rank withdrawn chunks above current ones once every handbook is redone.", "Ranking can't remove a field; these chunks arrived without one."],
      ["b", "The loader that imported those chunks, since a field missing from the chunks themselves was lost before retrieval began.", "The trace shows chunks arriving without the field the filter reads, from the one handbook with a new loader."],
      ["c", "The filter's edited settings, since a filter changed the same night is the likeliest stage to let withdrawn text pass.", "An edited filter would fail on every handbook, and here it has no field to read."],
      ["d", "The answering model, since a trace showing withdrawn text in an answer can't rule out the model inventing it.", "The trace shows the withdrawn chunk was retrieved; the model quoted what it was given."],
    ],
    correct: "b",
    explanation: "Read the trace stage by stage and fix the first stage where the evidence goes wrong, not the change that happened nearest in time.",
  },
  {
    id: "archive-index-q-small-corpus", concept: "architecture", objective: "3.5",
    prompt: "A county records office wants a Claude assistant that answers staff questions from its procedures handbook. The handbook is about 100 pages, roughly 40,000 tokens, changes twice a year, and gets around 300 questions a working day. A vendor proposes chunking it, embedding the chunks in a vector database and adding a reranker. The office wants accurate answers with the least to build and run. Which design fits best?",
    options: [
      ["a", "Put the whole handbook in the prompt and mark it for prompt caching, so repeated questions reuse the cached prefix.", "40,000 tokens sits well inside the context window (1M tokens on current models); caching makes the repeated prefix cheap and fast."],
      ["b", "Chunk it at each procedure with metadata, index it for hybrid search, and rerank only the questions a signal flags as hard.", "A sound pipeline, but for 100 pages it adds cost and moving parts with no gain over the full text."],
      ["c", "Fine-tune a model on the handbook's text so the procedures are built into it and no retrieval step is needed at all.", "Costly to redo twice a year, with no way to cite the current text."],
      ["d", "Index it for semantic search only, since a short handbook has few exact identifiers that keyword matching would help with.", "It keeps the pipeline and still loses exact lookups."],
    ],
    correct: "a",
    explanation: "Match the architecture to the corpus: a small, stable corpus goes into a cached prompt; retrieval pays when the corpus is too large to send.",
  },
  {
    id: "archive-index-q-contextual", concept: "architecture", objective: "3.5",
    prompt: "A charity's search embeds 400-word chunks of its policy manuals. Many chunks say things like “Staff must approve this within five days” without naming the policy, and 31 of 200 test questions fail to find the right chunk in the top 20. The manuals have no consistent headers to cut on, and the team cannot rewrite them. Which change most directly addresses why these chunks are missed?",
    options: [
      ["a", "Double the chunk size to 800 words, so more of each policy's surrounding text lands inside every chunk that comes back.", "Bigger chunks dilute the match and still often omit the policy name."],
      ["b", "Retrieve the top 100 chunks instead of the top 20, and pass them all to Claude so the right passage is in there somewhere.", "More to read, and the missed chunks still score low."],
      ["c", "Before indexing, add a short generated note to each chunk naming its document and section, for both embeddings and keyword search.", "The chunk now carries the context it lost when it was cut."],
      ["d", "Add a system prompt line telling Claude to say which policy a passage belongs to whenever the passage itself does not name it.", "Claude can't recover context the chunk never contained."],
    ],
    correct: "c",
    explanation: "When chunks lose their context, put it back before indexing (contextual retrieval) rather than asking the model to guess it later.",
  },
  {
    id: "archive-index-q-live-data", concept: "architecture", objective: "3.6",
    prompt: "Visitors now also ask a museum's Claude assistant whether a guided-tour slot is free on a given day. Bookings live in the ticketing system's database and change every few minutes. The team's plan is to export bookings nightly into the same search index as the museum's visitor guides, so one retrieval path serves every question. Answers about slots must be right at the moment they are given. Which design should the team choose?",
    options: [
      ["a", "Export the bookings into the index every hour instead of nightly, so slot answers are never more than an hour out of date.", "An hour-old slot is still a wrong answer."],
      ["b", "Put the day's full booking table in the system prompt each morning and cache it, so every slot question is answered instantly.", "Stale by mid-morning, and each refresh invalidates the cached prefix."],
      ["c", "Index the bookings with keyword search only, because dates and slot numbers are exact identifiers that lexical matching handles best.", "The right matcher for identifiers, on data that is already out of date."],
      ["d", "Give Claude a read-only tool that queries the ticketing system when a slot question arrives, and keep the index for the guides.", "Live, structured data is read where it lives, at the moment it is asked."],
    ],
    correct: "d",
    explanation: "Index stable documents; query live, structured data through a tool when it is asked.",
  },
  {
    id: "archive-index-q-binding", concept: "architecture", objective: "3.3",
    prompt: "A cloud provider's Claude support assistant answers 96% of a 200-question test set correctly, above its 92% target. Its other target, p95 time to the first word of an answer under 2 seconds, is failing at 3.4 seconds. Every request sends the same 30,000-token block of instructions and product guides before the customer's question and passages, and answers already stream. Which change should the team make first?",
    options: [
      ["a", "Add a reranker over the retrieved passages, so the assistant's answers improve further before any latency work begins.", "Accuracy already clears its target; latency is the constraint that binds, and a reranker adds to it."],
      ["b", "Lower `max_tokens` so every answer is cut shorter, since shorter answers finish sooner and reach customers faster.", "A cap shortens the end of the answer, not the wait for its first word."],
      ["c", "Retrieve 40 passages instead of 20 per question, so the assistant rarely has to answer from incomplete evidence.", "More input to process makes the first word later, for no accuracy the team needs."],
      ["d", "Cache the unchanging 30,000-token block, accepting a cache-write cost, then re-check both targets.", "The repeated prefix is processed once and reused, which cuts time to the first word."],
    ],
    correct: "d",
    explanation: "Read which constraint binds from the data: accuracy is met and latency fails, so pick the change that moves latency most at least cost to accuracy.",
  },
  {
    id: "archive-index-q-leading-signal", concept: "architecture", objective: "3.4",
    prompt: "Last week a new upload job reloaded a hospital's visitor-policy documents and silently left the version field off every chunk. The current-versions filter had nothing to read, so withdrawn policies answered for six days until a visitor complained. Search error rates and latency were normal the whole time. Which signal, instrumented now, would have changed before anyone noticed?",
    options: [
      ["a", "On each upload run, count chunks that arrive without a version field, and alert when the count is above zero.", "It changes the moment the upload breaks, at the stage where the fault occurs."],
      ["b", "Alert when the search's error rate rises above 1% of requests, since a broken upload should cause failures downstream.", "Nothing failed: chunks without a version were indexed and served normally."],
      ["c", "Alert when mean search latency moves more than 20% from last week's level, so any change to the index is caught.", "Missing metadata doesn't change speed, and a mean hides the tail anyway."],
      ["d", "Log every question and the passages it retrieved, word for word, so reviewers can spot withdrawn text being served.", "It stores visitors' questions and finds the fault only after someone reads the logs."],
    ],
    correct: "a",
    explanation: "Ask what would have changed before users noticed, and instrument that signal where it occurs, with an alert on it, not only on errors.",
  },
];

const researchers = ["Ruth Ellison", "Dev Anand", "Carla Moreno", "Sam Whitaker", "Ahmed Saleh", "Lucy Tran", "Ada Lin", "Bea Kowalski",
  "Jon Reyes", "Nell Duffy", "Raj Mehta", "Ivy Carter"];

/** Who brings each kind of thing to the table, and what they say. A wrong answer is the researcher's, but Nolan raises it. */
function arrival(piece: Piece, researcher: string): { customer: string; line: string } {
  switch (piece.kind) {
    case "manual": return { customer: "Nolan Price", line: piece.text };
    case "notice": return { customer: "Mei Chen", line: piece.text };
    case "latency": return { customer: "Mei Chen", line: piece.text };
    case "wrong-result": return { customer: researcher, line: wrongAnswerLine(piece, researcher.split(" ")[0] || "A researcher") };
    default: return { customer: researcher, line: `The search is about to run “${piece.text}”.` };
  }
}

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Piece>[] {
  const order = shuffle(researchers, random);
  // Two of a kind on one day are never the same thing (the same manual twice, the same slip twice), and the second comes
  // with a different proposal from the first where the kind has one, so a retry isn't the first item again.
  const seen = new Set<string>();
  const proposed = new Map<Concept, string>();
  const signature = (piece: Piece) => `${piece.kind}|${piece.manual?.name ?? piece.query ?? (piece.kind === "notice" ? `${piece.accession}${piece.retired?.scope ?? ""}` : piece.kind === "exact-id" ? piece.accession : piece.text)}`;
  const said = (piece: Piece) => `${piece.proposal ?? ""}|${piece.suspect ?? ""}`;
  return picks.map(({ concept, returning }, index) => {
    const start = Math.floor(random() * 12);
    let item = pieceFor(concept, start);
    const fits = (piece: Piece, strict: boolean) => !seen.has(signature(piece)) && (!strict || proposed.get(concept) !== said(piece) || !piece.proposal);
    for (let step = 1; step < 36 && !fits(item, step < 24); step += 1) item = pieceFor(concept, start + step);
    seen.add(signature(item));
    proposed.set(concept, said(item));
    return { id: `ax${number}-t${index + 1}`, concept, returning, ...arrival(item, order[index % order.length]), kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, Piece> = {
  concepts: ["exact-id", "plain", "manual", "notice", "mixed", "flagged", "latency", "wrong-result"],
  // Day one meets three kinds, each twice (a number, a plain question, a manual), so every first miss gets a second try
  // the same day; revision notices and slow readings come on day two, the rare hard question and a wrong answer to walk
  // back on day three, and a slip that needs both searches at once on day four.
  unlockOrder: [["exact-id", "plain", "manual"], ["notice", "latency"], ["flagged", "wrong-result"], ["mixed"]],
  easy: "plain",
  size: () => 6,
  conceptNotes,
  proofQuestions,
  // Three close a day: enough to meet the exam's shape on each skill the day touched without outweighing the work.
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (researcher: string, item: Piece): DayCustomer<Piece> => {
  const { customer: who, line } = arrival(item, researcher);
  return { name: who, line, item };
};

/** A normal morning: one of everything, and a second exact number. */
function normal(): DayCustomer<Piece>[] {
  serial = 0;
  return [
    customer("Ruth Ellison", pieceFor("exact-id", 0)),
    customer("Dev Anand", pieceFor("plain", 0)),
    customer("", pieceFor("manual", 0)),
    customer("Carla Moreno", pieceFor("flagged", 0)),
    customer("", pieceFor("notice", 0)),
    customer("Sam Whitaker", pieceFor("exact-id", 2)),
    customer("", pieceFor("latency", 0)),
    customer("Ahmed Saleh", pieceFor("wrong-result", 0)),
  ];
}

/**
 * Research day: thirty things at the table, twenty of them queries, one of those a hard question (5%, inside what a p95
 * over twenty searches allows: the 19th of 20 sorted), so a plan that reranks only hard questions holds the line.
 */
function big(): DayCustomer<Piece>[] {
  serial = 300;
  const plan: Concept[] = ["exact-id", "plain", "flagged", "manual", "plain", "exact-id", "latency", "plain", "notice", "exact-id",
    "wrong-result", "plain", "exact-id", "exact-id", "mixed", "manual", "latency", "exact-id", "plain", "wrong-result", "plain",
    "exact-id", "notice", "plain", "exact-id", "exact-id", "mixed", "manual", "wrong-result", "plain"];
  const names = ["Ruth Ellison", "Dev Anand", "Carla Moreno", "Sam Whitaker", "Ahmed Saleh", "Lucy Tran", "Ada Lin", "Bea Kowalski",
    "Jon Reyes", "Nell Duffy", "Raj Mehta", "Ivy Carter", "Leo Moss", "Zoe Clarke", "Abe Fischer", "Tia Moreau", "Cal Whitfield",
    "Hana Ito", "Peter Novak", "Grace Obi", "Owen Pryce", "Rosa Diaz", "Theo Brandt", "Mina Shah", "Felix Grant", "Joan Lindqvist",
    "Kofi Asante", "Marcus Hill", "Ana Ortega", "Luis Ortega"];
  const seen: Partial<Record<Concept, number>> = {};
  return plan.map((kind, index) => {
    const count = seen[kind] ?? 0;
    seen[kind] = count + 1;
    // The second notice keeps its old revision in force at the branches: both stay in, each card saying where it applies.
    const pick = kind === "notice" && count === 1 ? 3 : count;
    return customer(names[index], pieceFor(kind, pick));
  });
}

export const kindLabels: Record<Concept, string> = {
  manual: "A manual to cut", notice: "A revision notice", "exact-id": "An exact accession number", plain: "A question in plain words",
  mixed: "A code and a question together", flagged: "A flagged hard question", latency: "A slow reading", "wrong-result": "A wrong answer brought back",
};

/**
 * What the thing on the table is, as the learner first sees it: the object, not the diagnosis. "A query slip" for every
 * researcher's question, so working out whether it's an exact number, plain words or a hard one is the learner's job.
 */
export const objectLabels: Record<Concept, string> = {
  manual: "A manual back from revision", notice: "A revision notice", "exact-id": "A query slip", plain: "A query slip",
  mixed: "A query slip", flagged: "A query slip", latency: "A stopwatch reading", "wrong-result": "A wrong answer, brought back",
};

/** The explanation after a miss on a played day, about the thing in front of you, not a fixed example from another slip. */
export function noteFor(piece: Piece): string {
  switch (piece.kind) {
    case "plain": return `Researchers don't use our words: the card says ${procedures[piece.accession].title}. Search by meaning matches the idea; keyword search needs the exact words.`;
    case "exact-id": return `${piece.twin ? `To search by meaning, ${piece.accession} and ${piece.twin} look almost the same.` : `A code like ${piece.accession} carries little meaning, so search by meaning brings back a near neighbour.`} A code needs an exact match, which keyword search gives.`;
    case "mixed": return `This slip asks for two things: ${piece.accession}, a code keyword search matches exactly, and “${piece.phrase}”, words search by meaning matches. Run both searches and merge the lists.`;
    default: return conceptNotes[piece.kind].note;
  }
}

const cardLines = (piece: Piece): readonly (readonly [string, string])[] => {
  switch (piece.kind) {
    case "manual": return piece.manual!.headerless ? [["In it", `${piece.manual!.sections.length} procedures, run together with no headers`]]
      : [["In it", `${piece.manual!.sections.length} procedures, each with its own header`]];
    case "notice": {
      const current = procedures[piece.accession];
      return [[piece.retired?.scope ? "Everywhere else" : "Current", `${current.revision} “${current.body}”`], ["Records policy", "every revision kept for audits"]];
    }
    case "exact-id": case "plain": case "mixed": case "flagged": return [
      ["Difficulty check", piece.kind === "flagged" ? "flagged: two cards score almost the same" : "not flagged"],
      ["Flagged lately", "4 in 100 searches"],
    ];
    case "latency": return piece.traced
      ? [["Recorded per search", `find ${timing.indexBoth} · rerank ${timing.rerank} · pack ${timing.compose} ms, under one trace ID`], ["Alert", "on the daily average (98 ms), so it stayed quiet"]]
      : [["Recorded per search", "one total time"], ["Logs may hold", "IDs, timings and statuses, nothing else"]];
    case "wrong-result": {
      const cause = piece.cause ?? "import";
      return cause === "import" ? [["Handed to Claude", "M-027 R1's card, revision field blank"], ["Revision filter", "passed it"]]
        : cause === "filter" ? [["Handed to Claude", "M-027 R1's card, marked retired"], ["Revision filter", "passed it"]]
        : [["Handed to Claude", "M-027 R2's card only"], ["Revision filter", "held R1 back"]];
    }
  }
};

const headings: Record<Concept, (piece: Piece) => string> = {
  manual: () => "Page 1 of the manual",
  notice: () => "Revision notice",
  "exact-id": () => "What the search receives",
  plain: () => "What the search receives",
  mixed: () => "What the search receives",
  flagged: () => "What the search receives",
  latency: () => "This morning's stopwatch",
  "wrong-result": () => "The answer, and its trace",
};

/** The one large thing in the box: the query as typed, the manual's first header, the notice, the p95, the answer given. */
export function headlineOf(piece: Piece): string {
  switch (piece.kind) {
    case "manual": {
      if (piece.manual?.headerless) return `No header. “${handbookOpening}”`;
      const first = procedures[piece.accession];
      return `${first.accession} · ${first.revision} · ${first.collection}: ${first.title}`;
    }
    case "notice": return `${piece.accession} ${piece.retired!.revision} “${piece.retired!.body}” ${piece.retired!.scope ? `Still in force ${piece.retired!.scope}.` : `Retired in ${piece.retired!.when}.`}`;
    case "latency": return `p95: ${piece.total} ms`;
    case "wrong-result": return `“${piece.retired!.body}”`;
    default: return `“${piece.text}”`;
  }
}

const limitsPaper: ContextPaper = { title: "Search limits", tag: "signed", trusted: true,
  text: `Search p95 under ${timing.limit} ms (95 of every 100 searches), from the query to the passages handed to Claude; Claude's answer is timed separately. Every answer must say which revision and collection it came from. The archive holds 310 manuals, about 12,000 pages.` };
const loggingPaper: ContextPaper = { title: "Logging policy", tag: "policy", trusted: true,
  text: "No researcher's query and no source text in the logs. IDs, timings and statuses are fine." };
const stagesPaper: ContextPaper = { title: "Stage times", tag: "measured",
  text: `Finding cards: ${timing.indexOne} ms with one search, ${timing.indexBoth} with both. Reranking: ${timing.rerank} ms. Packing (putting the passages and their headers into Claude's prompt): ${timing.compose} ms. So both searches, merged, take ${timing.indexBoth} + ${timing.compose} = ${timing.indexBoth + timing.compose} ms, and a rerank makes it ${timing.indexBoth + timing.compose + timing.rerank}. Times are this archive's own measurements.` };
const difficultyPaper: ContextPaper = { title: "Difficulty check", tag: "tested",
  text: "A tested signal that flags a question when its best matches score almost the same. On flagged questions the rerank puts the right card first 96 times in 100; without it, 71. On the rest it changes nothing." };
const tracePaper = (cause: Cause): ContextPaper => ({ title: "Trace for this search", tag: "trace", trusted: true,
  text: cause === "import" ? "Find: M-027 R1, revision field blank (Public services, imported last week). Filter: passed, no revision to read. Prompt: system prompt and that one card. Answer: “Book in person.”"
    : cause === "filter" ? "Find: M-027 R1, revision R1, status retired (Public services). Filter: passed. Prompt: system prompt and that one card. Answer: “Book in person.”"
    : "Find: M-027 R1 and R2. Filter: R1 held back as retired, R2 passed. Prompt: system prompt, with its worked examples, and R2's card. Answer: “Book in person.”" });

/** The rules kinds: the concepts, and a revision notice that keeps the old revision in force somewhere, whose right
 *  route differs from a retirement's (both stay in, each card scoped), so it is a kind of its own for the plan. */
export type RuleKind = Concept | "scoped";
export const archiveIndex: MissionPack<Concept, Piece, Route, RuleKind> = {
  id: "archive-index",
  missionId: "library-retrieval-architecture",
  replaces: ["library-retrieval-architecture"],
  track: "architect-professional",
  place: "olive-library",
  building: "Olive Street Central Library",
  room: "Archive search engineering room",
  title: "Modernize the archive search",
  objectives: ["3.3", "3.4", "3.5", "3.6", "4.4"],
  // Mei explains what's hers (speed, tracing, the wrong answer she's walking back, and how manuals go in); Nolan the rest.
  people: { brief: nolan, summary: nolan, why: (concept) => concept === "manual" || ["3.3", "3.4", "4.4"].includes(conceptNotes[concept].objective) ? mei : nolan, setup: mei, bigDay: nolan },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (piece) => ({ heading: headings[piece.kind](piece), lines: cardLines(piece), quote: piece.kind === "exact-id" || piece.kind === "plain" || piece.kind === "mixed" || piece.kind === "flagged" ? piece.text : undefined }),
  context: (ticket) => {
    const piece = ticket.items[0];
    const papers: ContextPaper[] = [];
    // Every query slip and reading gets the stage times, so the paper doesn't mark which one the rerank is for.
    if (piece.kind === "exact-id" || piece.kind === "plain" || piece.kind === "mixed" || piece.kind === "flagged") papers.push(limitsPaper, stagesPaper, difficultyPaper);
    if (piece.kind === "manual") papers.push({ title: "How the manual is laid out", tag: "archive",
      text: piece.manual?.headerless
        ? `Written as running text years ago: one procedure follows another with no header, number or revision on the page. The register lists them as ${piece.manual.sections.join(", ")}, all Reading room procedures at R1.`
        : `Each procedure starts with its own header: accession number, revision and collection. Procedures run from half a page to three pages; the ${piece.manual?.sections.length} in this one take its ${piece.manual?.pages} pages.` }, limitsPaper);
    if (piece.kind === "notice") papers.push(limitsPaper, { title: "Mei's note", tag: "staff",
      text: "Both revisions are in the index today, and nothing on a result says which one applies." });
    if (piece.kind === "latency") papers.push(limitsPaper, loggingPaper, stagesPaper);
    if (piece.kind === "wrong-result") papers.push(tracePaper(piece.cause ?? "import"), { title: "Mei's note", tag: "staff",
      text: "Changed this month: a new script re-imported Public services, and the filter's settings were edited. The system prompt and its worked examples date from last year." }, loggingPaper);
    return papers;
  },
  copy: {
    person: "Researcher",
    routesLabel: "What the search does",
    itemsLabel: "On the cutting table",
    howto: "Someone at the table says what's about to happen. Decide what the search does with it.",
    done: "That's today's table cleared. More researchers tomorrow.",
    back: "Back to the cutting table",
    first: "We're modernizing the archive search, and researchers keep coming back to my desk with the wrong procedure. Everything that reaches the search crosses this table first. You decide what the search does with each thing.",
    clean: (mission) => `Mission ${mission}. Yesterday every researcher got the procedure they needed. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost us ${minutes} minutes at the desk. Some of those researchers are back.`,
    unlock: {
      notice: "New today: revision notices from collections.",
      latency: "Mei's bringing the stopwatch's slow readings too.",
      flagged: "New today: the difficulty check has started flagging the rare hard question.",
      "wrong-result": "New today: a researcher has brought back an answer that's out of date.",
      mixed: "New today: slips with a code and a question together.",
    },
    closingClean: "Every researcher got the current procedure, labelled with where it came from. That's the search working.",
    closingSome: (minutes) => `Some of today's things went wrong, so people will be back at my desk: about ${minutes} minutes of my time sorting them out. Come back tomorrow and we'll see if it stuck.`,
    stakeLabel: "Wrong or retired procedures handed out",
  },
  rules: {
    intro: "You've handled each thing by hand. On a research day nobody stands at the table: the index plan decides whether to index at all, how manuals are cut, what each card carries, how a query finds its cards, when the rerank runs, which revisions can answer, and what the stopwatch records. Set it once, then watch a normal morning.",
    kinds: [
      { id: "manual", label: kindLabels.manual, detail: "procedures with their own revision and collection headers", sample: pieceFor("manual", 0) },
      { id: "notice", label: kindLabels.notice, detail: "an old revision retired, the new one current", sample: pieceFor("notice", 0) },
      { id: "scoped", label: "A revision still in force somewhere", detail: "a new revision, the old one still the rule in one place", sample: pieceFor("notice", 3) },
      { id: "exact-id", label: kindLabels["exact-id"], detail: "Q-318, where Q-381 is a different procedure", sample: pieceFor("exact-id", 0) },
      { id: "plain", label: kindLabels.plain, detail: "the researcher's words, not the archive's", sample: pieceFor("plain", 0) },
      { id: "mixed", label: kindLabels.mixed, detail: "a code and a question in plain words on one slip", sample: pieceFor("mixed", 0) },
      { id: "flagged", label: kindLabels.flagged, detail: "two close candidates; the difficulty check flagged it", sample: pieceFor("flagged", 0) },
      { id: "latency", label: kindLabels.latency, detail: "over the 160 ms line, with only the total", sample: pieceFor("latency", 0) },
      { id: "wrong-result", label: kindLabels["wrong-result"], detail: "a retired revision answered", sample: pieceFor("wrong-result", 0) },
    ],
    kindOf: (piece) => piece.kind === "notice" && piece.retired?.scope ? "scoped" : piece.kind,
  },
  day: {
    name: "Research day",
    kind: "Rush",
    brief: "Research day. Thirty things will reach the search: twenty researchers' searches (one of them a hard question), then three manuals, two revision notices, two slow readings and three wrong answers. 95 of every 100 searches must come in under 160 ms. Mei's 50 minutes go on filing manuals, pulling revisions and reading traces; the $0.90 budget pays for every search and rerank. The search runs on your index plan.",
    limits: { staffMinutes: 50, spendCents: 90 },
    routeMinutes: { section: 4, retire: 2 },
    personCents: 2,
    routeCents: { rerank: 3, section: 1 },
    handoffRoutes: [],
    stakeGoal: "No researcher handed a wrong or retired procedure",
    normal,
    big,
    held: "Every researcher got the current procedure with its revision on it, under the limit. That's research day held, and the plan is yours.",
    missed: "We didn't make it. Each thing that went wrong below names the setting that sent it there.",
    replacedName: "The old search",
  },
  scene: { stake: "wrong-results", shape: "catalog" },
  guide: {
    hand: {
      name: "The cutting table",
      goal: "Decide what the search does with each thing on the table, so each researcher gets the current procedure, labelled with its revision, with 95 of every 100 searches under 160 ms.",
      talk: [
        { line: "Researchers keep coming back to my desk with the wrong procedure. Exact numbers go wrong, plain questions go wrong, and some answers come back in a revision we retired. Whoever reads one does the job the old way.", reply: "Where do I come in?" },
        { line: "Everything that reaches the search crosses this table first: manuals, revision notices, researchers' questions, slow readings, wrong answers. In this room a card is a chunk the search hands Claude, and a slip is a researcher's question. The archive holds 310 manuals, about 12,000 pages. You decide what the search does with each thing.", reply: "What does good look like?" },
        { line: "The researcher gets the current procedure, labelled with where it came from, and 95 of every 100 searches stay under 160 ms (that's the p95). The drawers, the cards and the stopwatch in the room show you what each decision did.", reply: "Open the cutting table" },
      ],
      steps: [
        "Someone at the table says what's about to happen.",
        "Read the box: the large line is what matters; More details has the rest.",
        "Answer the question. A hint is free.",
        "Read what happened, and watch the room: drawers, cards and the stopwatch.",
      ],
    },
    setup: {
      name: "The index plan",
      goal: "Set the index plan's seven settings, then run a normal morning on it and see everything handled right.",
      talk: [
        { line: "On research day nobody stands at the table. The search runs on the index plan: the standing rules for how it handles everything. Each page is one decision you made at the table, written down once.", reply: "What's on the plan?" },
        { line: "Seven settings: whether to index at all, then chunking, metadata, retrieval, reranking, the version filter and tracing. It starts as the search runs today. Change what needs changing, then we run a normal morning and see what goes wrong.", reply: "Show me the plan" },
      ],
      steps: [
        "The plan starts as the search runs today. Read each setting's question.",
        "Pick one option for each setting, from what you saw at the table.",
        "Run a normal morning and watch the room.",
        "If something went the wrong way, read what the plan did to it, change that setting and run it again.",
      ],
    },
    bigDay: {
      name: "Research day",
      goal: "Run research day on your index plan and meet every goal listed below, including p95 under 160 ms across the day's searches.",
      talk: [
        { line: "Research day. Thirty things reach the search: twenty searches, one of them hard, and ten manuals, notices, readings and wrong answers. Nobody's at the table today. The search runs on your plan.", reply: "What has to hold?" },
        { line: "No researcher handed a wrong or retired procedure, and 95 of every 100 searches under 160 ms. My time goes on filing manuals, pulling revisions and reading traces, and the budget pays for each search and rerank: both have limits. The old search runs the same day beside yours.", reply: "Show me the day" },
      ],
      steps: [
        "Read the goals under “To hold the day”, and your plan beside them.",
        "Guess how the day's p95 will come out, then watch the room.",
        "If a goal is missed, open what went wrong to see what the plan did to it, change the plan and run the day again.",
      ],
    },
  },
};
