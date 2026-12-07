// Olive Street Central Library as scissors and a card catalog. Everything that reaches the archive search crosses a
// cutting table first. By hand the learner decides what the search does with each thing: cut a manual into cards (at each
// procedure with its header, in even strips, or whole), take a retired revision out of the search, send each query slip
// to keyword search, search by meaning, both merged or both with a rerank, and time a slow reading or walk back a wrong answer stage by
// stage. Then the learner writes the index plan once: whether to index at all, where to cut, what each card carries,
// how a query finds its cards, when the rerank runs, which revisions can answer, and what the stopwatch records. Every
// thing on a research day goes the way the plan sends it, judged by the archive-index pack. Pure logic;
// scripts/check-catalog.cjs runs it.
import { archiveIndex, procedures, timing } from "./packs/archive-index";
import type { Cause, Concept, Piece, Route } from "./packs/archive-index";
import { arranged } from "./arrange";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayLimits, DayResult, DayStep } from "./kit";

// ---- By hand: what the learner can do with each thing on the table ---------------------------------------------------

/** Where a thing sits in the room: on the cutting table, as a query slip, or on the stopwatch board. */
export type Group = "table" | "slip" | "reading";
export const groupOf = (kind: Concept): Group =>
  kind === "manual" || kind === "notice" ? "table" : kind === "latency" || kind === "wrong-result" ? "reading" : "slip";

export type HandAction = { id: string; label: string; detail: string; route: Route; verb: "cut" | "index" | "query" | "trace" };
/** Every move on the table, each a pack route. The talk layout asks three of them per kind (the desk's answer sets); the
 *  world layout (`?work=world`) still offers the ones that fit, in a stable per-thing order. Each says honestly what it
 *  does, including its cost, and none echoes a slip's wording, so the right one has to be reasoned out. */
export const handActions: readonly HandAction[] = [
  { id: "section", verb: "cut", route: "section", label: "Cut at each procedure", detail: "one card per procedure, from its first line, with its number, revision and collection on it" },
  { id: "strip", verb: "cut", route: "bare", label: "Cut every 300 words", detail: "even-sized cards, a common default" },
  { id: "page", verb: "cut", route: "bare", label: "Cut at every page", detail: "one card per printed page, as the search does today" },
  { id: "whole", verb: "cut", route: "bare", label: "Keep it as one card", detail: "nothing is split, so nothing loses its context" },
  { id: "context", verb: "cut", route: "section", label: "Add a note to each card naming its procedure", detail: "written from the whole manual before indexing" },
  { id: "retire", verb: "index", route: "retire", label: "Take it out of the search", detail: "the archive still holds it; it can't answer" },
  { id: "delete", verb: "index", route: "bare", label: "Delete it from the archive", detail: "gone for good, so it can never answer" },
  { id: "downrank", verb: "index", route: "rerank", label: "Rank the newer one above it", detail: "the newer revision comes first in every list" },
  { id: "lexical", verb: "query", route: "lexical", label: "Keyword search", detail: "finds cards with exactly these words or codes" },
  { id: "semantic", verb: "query", route: "semantic", label: "Search by meaning", detail: "understands what you mean, not just the letters" },
  { id: "hybrid", verb: "query", route: "hybrid", label: "Both, merged", detail: "each search's best cards, in one list" },
  { id: "rerank", verb: "query", route: "rerank", label: "Both, then a rerank", detail: "a second pass reorders what both find. Slower" },
  { id: "linked", verb: "trace", route: "section", label: "Time each stage under one ID", detail: "find, rerank and pack, each with its time" },
  { id: "total", verb: "trace", route: "bare", label: "Read the total time", detail: "the stopwatch's one number for the whole search" },
  { id: "p95alert", verb: "trace", route: "bare", label: "Alert when over 5 in 100 searches pass 160", detail: "watches the slow end, not the average" },
  { id: "modelspan", verb: "trace", route: "bare", label: "Time Claude's answer under its own ID", detail: "a timer on the model call, with its status" },
  { id: "payloads", verb: "trace", route: "bare", label: "Log everything, word for word", detail: "the question, the pages found, the answer" },
  { id: "stage-import", verb: "trace", route: "bare", label: "The import that loaded the revisions", detail: "the script that brings a collection in" },
  { id: "stage-filter", verb: "trace", route: "bare", label: "The revision filter", detail: "the step that holds retired cards back" },
  { id: "stage-prompt", verb: "trace", route: "bare", label: "The prompt Claude was given", detail: "the instructions and cards Claude answered from" },
];

/** The three answers the talk layout asks for each kind (components/catalog-desk.tsx words them): each a move above, one
 *  of them right. The right one changes with the evidence where a kind has a variant that turns the usual move wrong. */
export const answerIds: Readonly<Record<Concept, readonly string[]>> = {
  "exact-id": ["lexical", "semantic", "rerank"], plain: ["lexical", "semantic", "rerank"], flagged: ["semantic", "hybrid", "rerank"],
  mixed: ["lexical", "semantic", "hybrid"],
  manual: ["section", "strip", "whole"],
  notice: ["retire", "keep", "delete"],
  latency: ["linked", "p95alert", "payloads"],
  "wrong-result": ["stage-import", "stage-filter", "stage-prompt"],
};
/** "keep" is filing the notice with both revisions in, each card saying what it covers (the "section" route). */
const keep: HandAction = { id: "keep", verb: "index", route: "section", label: "Keep both, each marked with what it covers", detail: "each card says where its revision applies" };
/** The answers for this thing, in its own order, each with the route it takes. */
export const answersOf = (piece: Piece): HandAction[] => {
  const pool = [...handActions.map((action) => ({ ...action, route: routeOfMove(piece, action) })), keep];
  return arranged(`${piece.id}:answers`, answerSet(piece), (id) => id).map((id) => pool.find((action) => action.id === id)!);
};
/** The other answer set some things offer, so no option's mere presence gives the answer away: a flagged question may
 *  offer keyword search in place of "Both, merged" (wrong there: keyword search finds nothing to merge), a mixed slip the rerank (it finds both cards,
 *  but adds time a routine slip doesn't need), a manual a page cut, a notice a down-rank, a reading a model-call timer. */
const variantSets: Partial<Record<Concept, readonly string[]>> = {
  flagged: ["lexical", "semantic", "rerank"], mixed: ["lexical", "hybrid", "rerank"], manual: ["section", "page", "whole"],
  notice: ["retire", "keep", "downrank"], latency: ["linked", "p95alert", "modelspan"],
};
export const answerSet = (piece: Piece): readonly string[] =>
  piece.manual?.headerless ? ["context", "section", "strip"]
  : piece.variant === 1 && variantSets[piece.kind] ? variantSets[piece.kind]! : answerIds[piece.kind];
/** Which moves make sense on this thing at all. "Both, merged" only where it can't be right under another name (on a
 *  routine slip it would find the card as well as the half that does the work); a context
 *  note only on a manual with no headers; a down-rank only on a notice; the stages a wrong answer can come through only
 *  on a wrong answer, where walking back is the method and the question is which stage it finds. */
export const offered = (piece: Piece, action: HandAction) => {
  switch (action.id) {
    case "hybrid": return piece.kind === "mixed" || piece.kind === "flagged";
    case "context": return !!piece.manual?.headerless;
    case "downrank": return piece.kind === "notice";
    case "stage-import": case "stage-filter": case "stage-prompt": return piece.kind === "wrong-result";
    case "linked": return piece.kind !== "wrong-result";
    default: return true;
  }
};

/** The trace move that's right on this thing: the per-stage trace on a reading with one total, the p95 alert on one
 *  that's already traced, and on a wrong answer the stage its trace shows it got in through. */
const traceRight = (piece: Piece): string | null => piece.kind === "latency" ? (piece.traced ? "p95alert" : "linked")
  : piece.kind === "wrong-result" ? `stage-${piece.cause ?? "import"}` : null;

/** The route a move takes on this thing. "section" is a thing handled with its labels on (a manual cut at each
 *  procedure, or noted card by card where it has no headers; a search watched the way it needs), so it's only taken where
 *  it means that: cutting a slip leaves it on the table (the pack's "section" outcome for a slip); cutting a reading does
 *  nothing useful ("bare", worded by moveText); a trace move is "section" only where it's the right one. */
function routeOfMove(piece: Piece, action: HandAction): Route {
  const group = groupOf(piece.kind);
  if (action.verb === "cut") {
    if (group === "slip") return "section";
    if (group === "reading") return "bare";
    if (piece.kind === "manual" && (action.id === "section" || action.id === "context")) return (action.id === "context") === !!piece.manual?.headerless ? "section" : "bare";
    return action.route;
  }
  if (action.verb === "trace") return traceRight(piece) === action.id ? "section" : "bare";
  return action.route;
}
/** Every move that fits this thing, in a stable per-thing order, each with the route it takes on this thing. */
export const actionsFor = (piece: Piece): HandAction[] =>
  arranged(piece.id, handActions.filter((action) => offered(piece, action)), (action) => action.id).map((action) => ({ ...action, route: routeOfMove(piece, action) }));
export const actionById = (piece: Piece, id: string) => actionsFor(piece).find((action) => action.id === id)!;

/** What checking the wrong stage found, for each stage picked and the stage the trace really shows. */
const wrongStage: Record<Cause, Record<Cause, string>> = {
  import: {
    import: "",
    filter: "Mei checked last week's import: R1's card came in with its revision and status on it. The trace shows the filter passing a card marked retired, and R1 answered the next researcher too.",
    prompt: "Mei checked last week's import, and it's fine: R1 never reached Claude, because the filter held it back. The old rule came from after retrieval, and the next researcher heard it too.",
  },
  filter: {
    import: "Mei checked the filter, and its settings are right: R1's card had no revision for it to read. The field went missing before the filter, and R1 answered again.",
    filter: "",
    prompt: "Mei checked the filter, and it held R1 back as it should: only R2's card reached Claude. The old rule came from somewhere else, and the next researcher heard it too.",
  },
  prompt: {
    import: "Mei rewrote the system prompt's worked examples, but Claude was still handed R1's card with a blank revision and answered from it: “Book in person.”",
    filter: "Mei rewrote the system prompt's worked examples, but Claude was still handed R1's card, marked retired, and answered from it: “Book in person.”",
    prompt: "",
  },
};

/** What a move did, in place of the pack's line where that line is about another move with the same route (the route
 *  and its judgement are the pack's). Null: the pack's own line fits the move. */
export function moveText(piece: Piece, action: HandAction): string | null {
  const manual = piece.manual;
  const old = `${piece.accession} ${piece.retired?.revision ?? "R1"}`;
  // Cutting and filing moves that share the "bare" route each say what they really did.
  if (piece.kind === "manual" && manual) {
    if (action.id === "whole") return `Kept as one card, every answer was all ${manual.pages} pages of the ${manual.name}, and the researcher had to dig for the procedure.`;
    if (action.id === "strip") return manual.headerless
      ? `Cut every 300 words, the ${manual.name}'s cards started and stopped mid-procedure, and none said which procedure or revision it was. The researcher couldn't tell what they were reading.`
      : `Cut every 300 words, a card from the ${manual.name} answered with no revision on it: the cut left its header on the card before it. The researcher couldn't tell which version it was.`;
    if (action.id === "page") return `Cut at every page, a card from the ${manual.name} held the end of one procedure and the start of the next, and named neither's revision. The researcher couldn't tell which version it was.`;
    if (action.id === "section" && manual.headerless) return `There were no headers to cut at: the ${manual.name} runs one procedure into the next. The cuts fell at guesses, and no card said which procedure or revision it was.`;
  }
  if (piece.kind === "notice" && action.id === "delete") return piece.retired?.scope
    ? `${old} is gone from the search and from the record collections must keep, and it's still the rule ${piece.retired.scope}. Researchers there were handed the other revision.`
    : `${old} is gone from the search, and gone from the record collections must keep. An auditor asked for it that afternoon, and it had to come back from a backup.`;
  if (action.verb === "cut" && groupOf(piece.kind) === "reading")
    return `${piece.kind === "latency" ? "The reading" : "The complaint"} isn't a source to cut. It sat on the table, and nobody looked at where the time or the old rule came from.`;
  if (action.verb !== "trace" || traceRight(piece) === action.id) return null;
  const id = action.id;
  switch (piece.kind) {
    case "manual": return `${id === "payloads" ? "Nothing had been searched, so there was nothing to log" : "Nothing had been searched, so there was nothing to trace"}. The ${manual?.name} waited on the table, and its procedures stayed out of the search.`;
    case "notice": return `${id === "payloads" ? "The log filled with questions and pages, word for word" : "Nothing about that touched the revisions"}. ${old} stayed in the search${piece.retired?.scope ? " with nothing saying where it applies" : ` and answered “${piece.retired?.body}” again an hour later`}.`;
    case "latency":
      if (id === "linked") return `Each search already has one trace ID with its stages on it, and the board showed the rerank on routine questions. What was missing was an alert that rings: the one on the daily average (98 ms) stayed quiet while the p95 sat at ${piece.total} ms.`;
      if (id === "p95alert") return `The alert now rings on the p95, but all it can say is “over ${timing.limit}”: one total per search, no stage on it. Nobody can say which stage was slow.`;
      if (id === "payloads") return "Every question and page went into the log word for word, against the logging policy, and still nothing ties the stages together. Nobody can say which stage was slow.";
      if (id === "modelspan") return piece.traced
        ? "Claude's answer has its own timer now, but the search's 160 ms ends before Claude starts, and the alert still watches the average. It stayed quiet."
        : "Claude's answer has its own timer now, but the search's 160 ms ends before Claude starts. Finding, the rerank and packing are still one total.";
      if (id.startsWith("stage-")) return "That's a stage a wrong answer can get in through; this reading is about time. Nobody can say which stage was slow.";
      return null;
    case "wrong-result": {
      if (id.startsWith("stage-")) return wrongStage[id.slice(6) as Cause][piece.cause ?? "import"];
      if (id === "payloads") return "The log filled with questions and pages word for word, against the logging policy, and nobody read which stage the old rule came through. It told the next researcher to book in person.";
      return "The timing looked normal. Nothing about it showed which stage let the old rule in, and it told the next researcher to book in person.";
    }
    default:
      if (id === "payloads") return "The question went into the log word for word, and no search ran. The researcher came back to the desk.";
      if (id.startsWith("stage-")) return "There was no wrong answer to walk back. No search ran, and the researcher came back to the desk.";
      return "No search ran, so the stopwatch had nothing to time. The researcher came back to the desk.";
  }
}

// ---- The index plan --------------------------------------------------------------------------------------------------

export type Plan = {
  approach: "index" | "prompt";
  cut: "section" | "strip" | "page" | "manual";
  card: "full" | "title";
  match: "dense" | "lexical" | "hybrid";
  rerank: "all" | "flagged" | "off";
  revisions: "active" | "all";
  trace: "total" | "payloads" | "linked";
};
export type SettingId = keyof Plan;

/** The archive's size against the largest prompt Claude takes (about 400 tokens a page, Anthropic's contextual-retrieval
 *  ratio: 200,000 tokens is about 500 pages; every current model's context window is 1 million tokens). */
export const archiveSize = { manuals: 310, pages: 12_000, tokens: 4_800_000, window: 1_000_000 } as const;

/**
 * The plan's seven settings, named as what they are in a real retrieval system (retrieval architecture, chunking,
 * metadata, retrieval, reranking, the version filter, tracing), each with the room's own name for it and the exam
 * objective it trains. The table (stage 1) is the concrete version; the plan is where it fades to the real terms the exam
 * uses (concreteness fading, Fyfe et al. 2014: research/cutting-table-evaluation.md).
 */
export const settings: readonly { id: SettingId; label: string; question: string; room: string; objective: string; options: readonly { id: string; label: string; detail: string }[] }[] = [
  { id: "approach", label: "Approach", question: "Does this archive need a search index at all?", room: "the cabinet", objective: "3.5", options: [
    { id: "index", label: "Build the index", detail: "Cut, file and search the manuals" },
    { id: "prompt", label: "Send the whole archive in a cached prompt", detail: "No index: Claude reads everything, every time" },
  ] },
  { id: "cut", label: "Chunking", question: "How should a manual be split into chunks?", room: "the cutting rule", objective: "3.5", options: [
    { id: "section", label: "At each procedure", detail: "One chunk per procedure, header first" },
    { id: "strip", label: "Every 300 words", detail: "Fixed-length, wherever the words stop" },
    { id: "page", label: "Every page", detail: "One chunk per printed page" },
    { id: "manual", label: "The whole manual", detail: "One chunk holds every procedure" },
  ] },
  { id: "card", label: "Metadata", question: "What should each chunk carry besides its text?", room: "the card header", objective: "3.5", options: [
    { id: "full", label: "Accession number, revision and collection", detail: "The procedure's own header, as fields the search can read" },
    { id: "title", label: "The title only", detail: "The procedure's name, as it is printed" },
  ] },
  { id: "match", label: "Retrieval", question: "How should a query find its chunks?", room: "the drawers", objective: "3.6", options: [
    { id: "dense", label: "Semantic search only", detail: "Matches by meaning (dense retrieval)" },
    { id: "lexical", label: "Keyword search only", detail: "Matches exact words and codes (lexical retrieval)" },
    { id: "hybrid", label: "Hybrid: both, merged", detail: "Both searches, one merged list (rank fusion)" },
  ] },
  { id: "rerank", label: "Reranking", question: "When should the reranker run?", room: "the reranker", objective: "3.3", options: [
    { id: "all", label: "On every query", detail: "Reorders every list; adds 112 ms to each" },
    { id: "flagged", label: "On hard questions only", detail: "Where the difficulty check finds a close call" },
    { id: "off", label: "Never", detail: "The first order stands, no added time" },
  ] },
  { id: "revisions", label: "Version filter", question: "Which revisions may answer?", room: "the revisions rule", objective: "3.5", options: [
    { id: "active", label: "Active revisions only", detail: "Retired ones stay in the archive but can't answer" },
    { id: "all", label: "Every indexed revision", detail: "Retired ones stay searchable and can answer too" },
  ] },
  { id: "trace", label: "Tracing", question: "What should be recorded for each search?", room: "the stopwatch", objective: "3.4", options: [
    { id: "total", label: "The total time", detail: "One number per search, end to end" },
    { id: "payloads", label: "Everything, word for word", detail: "The query, the passages found and the answer" },
    { id: "linked", label: "Each stage under one trace ID", detail: "Find, rerank and pack, each timed, with its status" },
  ] },
];

/** The plan a careful search engineer writes (used by the checks; never shown as an answer). */
export const soundPlan: Plan = { approach: "index", cut: "section", card: "full", match: "hybrid", rerank: "flagged", revisions: "active", trace: "linked" };
/** The search as it is: an index, dense only, whole pages with a title, no reranking, retired revisions left in, the total time. */
export const oldPlan: Plan = { approach: "index", cut: "page", card: "title", match: "dense", rerank: "off", revisions: "all", trace: "total" };

/** Where the plan sends one thing. */
export function routeFromPlan(piece: Piece, plan: Plan): Route {
  // The whole archive in one prompt doesn't fit (4.8 million tokens against 1 million): nothing gets an answer.
  if (plan.approach === "prompt") return "bare";
  switch (piece.kind) {
    // The plan has no setting for a manual with no headers (a table-only variant): its cut finds nothing to cut at.
    case "manual": return plan.cut === "section" && plan.card === "full" && !piece.manual?.headerless ? "section" : "bare";
    // A revision still in force somewhere stays in, and only a full card header says where it applies.
    case "notice": if (piece.retired?.scope) return plan.card === "full" ? "section" : "bare";
      // The active-only filter reads the revision on the card; without one it has nothing to read.
      return plan.revisions === "active" && plan.card === "full" ? "retire" : "section";
    case "exact-id": return plan.match === "dense" ? "semantic" : plan.rerank === "all" ? "rerank" : "lexical";
    case "plain": return plan.match === "lexical" ? "lexical" : plan.rerank === "all" ? "rerank" : "semantic";
    case "mixed": return plan.match === "dense" ? "semantic" : plan.match === "lexical" ? "lexical" : plan.rerank === "all" ? "rerank" : "hybrid";
    case "flagged": return plan.match === "lexical" ? "lexical" : plan.rerank === "off" ? (plan.match === "hybrid" ? "hybrid" : "semantic") : "rerank";
    case "latency": case "wrong-result": return plan.trace === "linked" ? "section" : "bare";
  }
}

const promptText = `The archive doesn't fit in one prompt: ${archiveSize.tokens / 1_000_000} million tokens against ${archiveSize.window / 1_000_000} million. No researcher got an answer.`;
/** What happened to one thing on a played day, in words: the pack's line, except where the plan never let it reach the
 *  search at all (the whole archive in one prompt). */
export const stepText = (step: DayStep<Piece>, plan: Plan) => plan.approach === "prompt" ? promptText : step.actions[0].text;

/** What the plan did to this thing, in its own words, when the plan sent it the wrong way (shown beside the pack's line). */
export function planNote(piece: Piece, plan: Plan): string | null {
  if (routeFromPlan(piece, plan) === archiveIndex.correctRoute(piece)) return null;
  if (plan.approach === "prompt") return "Your plan sends the whole archive in the prompt.";
  switch (piece.kind) {
    case "manual":
      if (plan.cut === "strip") return "Your plan cuts every 300 words: the strip that answered began mid-procedure, its header on the strip before.";
      if (plan.cut === "page") return "Your plan cuts by page: the page held the end of one procedure and the start of the next, and the card named neither's revision.";
      if (plan.cut === "manual") return "Your plan files whole manuals: the card held every procedure and every revision in it.";
      return "Your cards carry only a title: nothing on the card says which revision or collection it is.";
    case "notice":
      if (piece.retired?.scope) return "Your cards carry only a title, so nothing says where each revision applies.";
      return plan.card === "title" ? "Your cards carry only a title, so the revision filter has nothing to read: the retired card still answers."
        : "Your plan lets every indexed revision answer, retired ones included.";
    case "exact-id": return plan.match === "dense" ? "Your plan uses semantic search only (the semantic drawer)." : "Your plan reranks every query, routine ones included.";
    case "plain": return plan.match === "lexical" ? "Your plan uses keyword search only (the lexical drawer)." : "Your plan reranks every query, routine ones included.";
    case "mixed": return plan.match === "dense" ? "Your plan uses semantic search only (the semantic drawer)." : plan.match === "lexical" ? "Your plan uses keyword search only (the lexical drawer)." : "Your plan reranks every query, routine ones included.";
    case "flagged": return plan.match === "lexical" ? "Your plan uses keyword search only (the lexical drawer)." : "Your plan never runs the reranker.";
    case "latency": case "wrong-result":
      return plan.trace === "payloads" ? "Your plan logs every question and page word for word, against the logging policy, and still nothing ties the stages together."
        : piece.kind === "wrong-result" ? "Your plan records the total time only, so nothing showed which stage let R1 in." : "Your plan records the total time only.";
  }
}

/** The setting that sent a thing the wrong way (the same reasoning as the plan's own note on it). */
export function settingOf(piece: Piece, plan: Plan): SettingId {
  if (plan.approach === "prompt") return "approach";
  switch (piece.kind) {
    case "manual": return plan.cut !== "section" ? "cut" : "card";
    case "notice": return plan.card === "title" ? "card" : "revisions";
    case "exact-id": return plan.match === "dense" ? "match" : "rerank";
    case "plain": case "flagged": return plan.match === "lexical" ? "match" : "rerank";
    case "mixed": return plan.match === "hybrid" ? "rerank" : "match";
    case "latency": case "wrong-result": return "trace";
  }
}

export const kindRules = (plan: Plan): Record<string, string> =>
  Object.fromEntries(archiveIndex.rules.kinds.map(({ id, sample }) => [id, routeFromPlan(sample, plan)]));

/** A day judged by the pack, every thing taking the route the plan sends it. */
export function playPlan(plan: Plan, customers: readonly DayCustomer<Piece>[], limits?: DayLimits): DayResult<Piece> {
  const byId = { ...archiveIndex, rules: { ...archiveIndex.rules, kindOf: (piece: Piece) => piece.id } } as unknown as AnyPack;
  const rules = Object.fromEntries(customers.map(({ item }) => [item.id, routeFromPlan(item, plan)]));
  return runDay(byId, rules, customers, limits) as DayResult<Piece>;
}

/** A saved plan, read back. Plans saved before the Approach page have no `approach`: they indexed, so they read as "index". */
export function parsePlan(value: unknown): Plan | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const stored: Record<string, unknown> = { approach: "index", ...(value as Record<string, unknown>) };
  const plan = {} as Record<string, string>;
  for (const { id, options } of settings) {
    const picked = stored[id];
    if (typeof picked !== "string" || !options.some((option) => option.id === picked)) return null;
    plan[id] = picked;
  }
  return plan as Plan;
}

export const normalMorning = () => archiveIndex.day.normal();
export const researchDay = () => archiveIndex.day.big();

// ---- What the room shows --------------------------------------------------------------------------------------------

/** What came back, as the room shows it: the right card, its near-twin, a retired revision, a card with no header, a
 *  whole manual, nothing, the right card too slowly, a card in the retired bin, a reading with no stages, or nothing done. */
export type Fate = "right" | "twin" | "retired" | "headless" | "whole" | "nothing" | "slow" | "binned" | "untimed" | "stalled";
/** Where the thing went in the room. */
export type Spot = "lexical" | "semantic" | "both" | "bin" | "watch" | "table";
/** The stopwatch on one search: each stage's time, whether the stages are tied by one trace ID, and whether it was a
 *  flagged hard question reranked (slow, and allowed: one of the few a p95 leaves room for). */
export type Watch = { index: number; rerank: number; compose: number; linked: boolean; hard?: boolean };

export function fateOf(piece: Piece, route: Route, how?: { action?: string; plan?: Plan }): Fate {
  const right = archiveIndex.correctRoute(piece);
  if (how?.plan?.approach === "prompt") return piece.kind === "latency" ? "untimed" : piece.kind === "notice" || piece.kind === "wrong-result" ? "retired" : "nothing";
  if (route === right) return route === "retire" ? "binned" : "right";
  switch (piece.kind) {
    case "manual":
      if (route === "bare") return how?.action === "whole" || how?.plan?.cut === "manual" ? "whole" : "headless";
      if (route === "lexical" || route === "semantic") return "whole";
      return route === "retire" ? "nothing" : "stalled";
    // A revision still in force somewhere: pulled or deleted, it's missing there; down-ranked, the other one answers for it.
    case "notice": if (piece.retired?.scope) return route === "retire" || how?.action === "delete" ? "nothing" : route === "rerank" ? "twin" : "headless";
      return how?.action === "delete" ? "nothing" : "retired";
    case "exact-id": return route === "semantic" ? (piece.twin ? "twin" : "nothing") : route === "rerank" ? "slow" : "stalled";
    case "plain": return route === "lexical" ? "nothing" : route === "rerank" ? "slow" : "stalled";
    case "mixed": return route === "lexical" ? "nothing" : route === "semantic" ? "twin" : route === "rerank" ? "slow" : "stalled";
    case "flagged": return route === "semantic" || route === "hybrid" ? "twin" : route === "lexical" ? "nothing" : "stalled";
    case "latency": return route === "bare" ? "untimed" : route === "rerank" ? "slow" : "stalled";
    case "wrong-result": return route === "bare" || route === "retire" || route === "lexical" || route === "semantic" || route === "hybrid" ? "retired" : "stalled";
  }
}

export function spotOf(piece: Piece, route: Route, plan?: Plan): Spot {
  if (plan?.approach === "prompt") return "table";
  const drawers: Spot = !plan ? "both" : plan.match === "hybrid" ? "both" : plan.match === "dense" ? "semantic" : "lexical";
  switch (route) {
    case "retire": return "bin";
    case "lexical": case "semantic": return groupOf(piece.kind) === "reading" ? "watch" : plan && groupOf(piece.kind) === "slip" ? drawers : route;
    case "rerank": case "hybrid": return groupOf(piece.kind) === "slip" ? "both" : "watch";
    case "section": return piece.kind === "manual" || piece.kind === "notice" ? drawers : groupOf(piece.kind) === "reading" ? "watch" : "table";
    case "bare": return piece.kind === "manual" || piece.kind === "notice" ? drawers : "watch";
  }
}

/** The stopwatch on one query or reading: each stage's time, and whether the stages are recorded under one trace ID. */
export function watchOf(piece: Piece, route: Route, plan?: Plan): Watch | null {
  if (plan?.approach === "prompt") return null;
  const group = groupOf(piece.kind);
  if (group === "table") return null;
  // A reading that is already traced shows its stages whatever is done about it; otherwise only the per-stage trace does.
  const linked = plan ? plan.trace === "linked" : !!piece.traced || route === "section";
  // The reading is of a routine question that went through the reranker: the slow stage the trace finds.
  if (piece.kind === "latency") return { index: timing.indexBoth, rerank: timing.rerank, compose: timing.compose, linked };
  if (piece.kind === "wrong-result") return { index: plan?.match === "hybrid" ? timing.indexBoth : timing.indexOne, rerank: 0, compose: timing.compose, linked };
  if (group !== "slip" || (route !== "lexical" && route !== "semantic" && route !== "hybrid" && route !== "rerank")) return null;
  const both = route === "rerank" || route === "hybrid" || plan?.match === "hybrid";
  const rerank = route === "rerank" ? timing.rerank : 0;
  return { index: both ? timing.indexBoth : timing.indexOne, rerank, compose: timing.compose, linked: plan ? plan.trace === "linked" : true,
    ...(rerank && piece.kind === "flagged" && { hard: true }) };
}
export const totalOf = (watch: Watch) => watch.index + watch.rerank + watch.compose;
/** A query's own time (readings and complaints are about earlier searches, so they don't count toward today's p95). */
export const queryWatch = (piece: Piece, route: Route, plan?: Plan) => groupOf(piece.kind) === "slip" ? watchOf(piece, route, plan) : null;

/** p95 of the query times so far, by nearest rank (null before the first query). Over fewer than 20 searches this is just
 *  the slowest one, so only research day (20 queries) shows it; the table and a normal morning count slow routine ones. */
export function p95Of(watches: readonly (Watch | null)[]): number | null {
  const times = watches.flatMap((watch) => watch ? [totalOf(watch)] : []).sort((a, b) => a - b);
  return times.length ? times[Math.ceil(times.length * .95) - 1] : null;
}
/** Routine searches over the line so far (a reranked hard question is allowed to be slow); null before the first query. */
export function slowRoutine(watches: readonly (Watch | null)[]): number | null {
  const searched = watches.filter((watch): watch is Watch => !!watch);
  return searched.length ? searched.filter((watch) => !watch.hard && totalOf(watch) > timing.limit).length : null;
}

/** What the room holds up over the answer tray, as a short label (empty: nothing to show). */
export function cardLabel(piece: Piece, fate: Fate): string {
  const named = (accession: string) => `${accession} ${procedures[accession].revision}`;
  const old = `${piece.accession} ${piece.retired?.revision ?? "R1"}`;
  if (piece.kind === "latency") return fate === "right" ? (piece.traced ? "alert on p95" : "slow: rerank") : fate === "untimed" ? (piece.traced ? "alert quiet" : "total only") : fate === "slow" ? `${timing.indexBoth + timing.rerank + timing.compose} ms` : "";
  if (piece.kind === "wrong-result") {
    const cause = piece.cause ?? "import";
    if (fate === "right") return cause === "import" ? "R1: no revision" : cause === "filter" ? "R1: filter passed it" : "old rule in prompt";
    return fate === "retired" ? (cause === "prompt" ? "old rule again" : `${old} live`) : "";
  }
  if (piece.kind === "notice" && piece.retired?.scope) return fate === "right" ? `${old} + ${named(piece.accession)}`
    : fate === "nothing" ? `${old} missing` : fate === "twin" ? `${named(piece.accession)} for all` : fate === "headless" ? "no scope on card" : "";
  if (piece.kind === "mixed") return fate === "right" || fate === "slow" ? `${named(piece.accession)} + ${named(piece.second ?? piece.accession)}`
    : fate === "twin" ? (piece.twin ? named(piece.twin) : "wrong card") : fate === "nothing" ? "half missing" : "";
  switch (fate) {
    case "right": case "slow": return named(piece.accession);
    case "twin": return piece.kind === "flagged" ? named("Q-381") : named(piece.twin ?? piece.accession);
    case "retired": return `${old} live`;
    case "binned": return piece.retired ? `${old} out` : "";
    case "headless": return "no revision";
    case "whole": return piece.manual ? `all ${piece.manual.pages} pages` : "whole manual";
    case "nothing": return piece.kind === "exact-id" ? "wrong card" : piece.kind === "notice" ? `${old} deleted` : "nothing found";
    case "untimed": return "total only";
    case "stalled": return "";
  }
}

/** One handled thing, as the room replays it. */
export type Handled = { piece: Piece; route: Route; correct: boolean; action?: string };
export function handledOfStep(step: DayStep<Piece>): Handled {
  const action = step.actions[0];
  return { piece: action.item as Piece, route: action.route as Route, correct: action.correct };
}

export type { Concept, Piece, Route };
