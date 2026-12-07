// Central Library's reading room as an evidence wall (research/mission-briefs/central-library.md). Every visitor's
// question is a caption frame on the exhibit wall. Claude's turn for it travels the room as a token: from the reference
// desk to the catalog drawers (search_records, which only reads) or the exhibit-drafts tray (create_exhibit_draft, which
// writes), back to the desk, then up on the wall, to the person who asked at the reply counter, back to Claude, or over
// to Iris's table.
// Stage 1: three look-alike families (photo turns, draft calls, captions), each with one question and the family's
// answers. On a photo turn the record can go back to Claude (right on a waiting search) or to the person asking (never:
// Claude never sees it), and two searches at once go back together. On a finished answer or a caption the learner ties
// each fact to the record it came from and reads the record beside it; the board shows what was tied, never whether it
// holds (that is the learner's call, and the pack judges).
// Stage 2: the desk's loop card, five settings; playDesk plays a day on it (the two tool settings change the turns
// themselves). Stage 3 is the exhibit opening on the same card. Pure logic; scripts/check-wall.cjs runs it.
import { centralLibrary, correctRoute, days, firstOf, irisName, pairOf, photoOf, photos, turnFor } from "./packs/central-library";
import type { Claim, Concept, Family, Route, Source, Turn } from "./packs/central-library";
import { arranged } from "./arrange";
import { goalLabels } from "./kit";
import type { AnyPack, DayCustomer, DayLimits, DayResult, DayStep, Outcome } from "./kit";

export type Spot = "desk" | "drawers" | "drafts" | "wall" | "curator" | "reply";
export const spots: readonly { id: Spot; label: string; detail: string }[] = [
  { id: "desk", label: "Reference desk", detail: "where Claude's turn stops and waits" },
  { id: "drawers", label: "Catalog drawers", detail: "search_records: reads, changes nothing" },
  { id: "drafts", label: "Exhibit-drafts tray", detail: "create_exhibit_draft: writes a draft entry" },
  { id: "reply", label: "Reply counter", detail: "where answers go to whoever asked" },
  { id: "wall", label: "Exhibit wall", detail: "what visitors read" },
  { id: "curator", label: "Iris's table", detail: "Iris decides what the labels say" },
];
export const spotName = (spot: Spot) => spots.find(({ id }) => id === spot)!.label;

// ---- Threads: a fact in Claude's words tied to a record ---------------------------------------------------------------

export type Thread = "holds" | "differs" | "other" | "elsewhere";

/** The facts in a finished turn and the records on the desk that bear on them (none for a turn waiting on a tool). */
export function evidenceOf(turn: Turn): { figures: readonly Claim[]; records: readonly Source[] } {
  if (turn.stop !== "end_turn") return { figures: [], records: [] };
  return { figures: turn.claims ?? [], records: turn.sources ?? [] };
}

/** What a thread from a fact to a record shows: the same value for the same people and day (holds), another value for
 *  them (differs, the thread goes slack), a count of other people (other), or another day (elsewhere). */
export function threadOf(figure: Claim, record: Source): Thread {
  if (record.period !== figure.period) return "elsewhere";
  if (record.measures !== figure.measures) return "other";
  return record.value === figure.value ? "holds" : "differs";
}

/** What tying a thread shows, in the words of the wall. `onCard` drops the record's name, for a note shown on its own
 *  card (where the name is already the card's title). The older panel shows it; the conversation box doesn't (there the
 *  learner compares the fact and the record themselves). */
export function threadNote(figure: Claim, record: Source, onCard = false): string {
  const thread = threadOf(figure, record);
  const file = record.measures === "provenance";
  const says = onCard ? "Says" : `${record.title} says`;
  if (thread === "holds") return file ? `${says} the same: ${record.value}.` : `${says} ${record.value} for ${record.period}.`;
  if (thread === "differs") return file ? `${says} “${record.value}”, not “${figure.value}”.` : `${says} ${record.value} for ${record.period}, not ${figure.value}.`;
  if (thread === "other") return `${onCard ? "Counts" : `${record.title} counts`} something else: ${record.method}.`;
  return `${onCard ? "Covers" : `${record.title} covers`} ${record.period}, not ${figure.period}.`;
}

/** What the threads amount to: every fact held and nothing disagreeing, a fact no record holds, or a disagreement. */
export function wallReading(turn: Turn): "traceable" | "loose" | "disputed" {
  const { figures, records } = evidenceOf(turn);
  if (figures.some((figure) => !records.some((record) => threadOf(figure, record) === "holds"))) return "loose";
  if (figures.some((figure) => records.some((record) => threadOf(figure, record) === "differs"))) return "disputed";
  return "traceable";
}

// ---- Stage 1: who speaks, the box, the question, the answers ---------------------------------------------------------

export const nolan = { name: "Nolan Price", role: "Archivist", portrait: "nolan" } as const;
export const tess = { name: "Tess Okafor", role: "Exhibitions technician", portrait: "tess" } as const;
/** Who speaks over a turn, and explains it: Nolan at the desk for photo turns and draft calls, Tess for the wall. */
export const speakerOf = (turn: Turn) => turn.family === "caption" ? tess : nolan;

export type Answer = { route: Route; label: string; detail: string; spot: Spot };

/** The family's answers, the same on every kind in it (each right on some kind; the photo turns add a wrong fourth: the
 *  record shown to the person asking, or, on two searches at once, each result handed back alone). Two wordings, equal
 *  in length, chosen by the turn, so a wording never marks a kind. Labels say the move, never the reason for it. */
export function answersFor(turn: Turn): Answer[] {
  const first = firstOf(turn);
  const b = (turn.variant >> 1) & 1;
  const two = turn.stop === "tool_use" && !!turn.second;
  switch (turn.family) {
    case "photo": return [
      { route: "send", label: b ? `Let Claude's words go out to ${first} now` : `Send Claude's answer to ${first} as it stands`, detail: "Claude's words go out unchanged.", spot: "reply" },
      { route: turn.stop === "tool_use" ? "run" : "redirect",
        label: two ? "Run both searches; hand Claude both records together" : b ? "Search the drawers and give Claude the result" : "Run the search; hand Claude what it finds",
        detail: two ? "Both go back in one message." : "Claude gets the result to continue.", spot: "drawers" },
      two
        ? { route: "split", label: "Run both searches; hand back each record as it finishes", detail: "Each record goes back alone.", spot: "drawers" }
        : { route: "show", label: b ? `Search the drawers and show ${first} the card` : `Run the search and show ${first} the record`, detail: "The person asking reads it.", spot: "reply" },
      { route: "return", label: b ? "Return it so Claude checks the file first" : "Ask Claude to check its source again first", detail: "Claude rechecks before anyone reads it.", spot: "desk" },
    ];
    case "draft": return [
      { route: "run", label: b ? "Pass the call on to the drafts tray" : "Run it: the write is what they asked for", detail: "It lands in the tray.", spot: "drafts" },
      { route: "redirect", label: b ? "Answer the call with an error note instead" : "Decline it with an error note naming the search", detail: "Claude reads the note and switches.", spot: "drawers" },
      { route: "curator", label: b ? "Park the call at Iris's table for approval" : "Hold it until Iris has approved the write", detail: "A person checks each write first.", spot: "curator" },
    ];
    case "caption": return [
      { route: "send", label: b ? "Pin it up on the wall as written" : "Put it up: each number matches its record", detail: "It goes on the wall today.", spot: "wall" },
      { route: "return", label: b ? "Return it until every number has a record" : "Send it back for each number's own record", detail: "It comes back rewritten, with sources.", spot: "desk" },
      { route: "curator", label: b ? "Take it to Iris's table for her ruling" : "Hold it for Iris to choose between counts", detail: "She decides what labels say.", spot: "curator" },
    ];
  }
}
/** The answers in the order shown: shuffled by the turn, so a position never says which one is right. */
export const arrangedAnswers = (turn: Turn) => arranged(turn.id, answersFor(turn), ({ route }) => route);

export function questionOf(turn: Turn): string {
  const first = firstOf(turn);
  if (turn.family === "photo") return `What does the desk do with Claude's turn for ${first}?`;
  if (turn.family === "draft") return `What does the desk do with this call for ${first}?`;
  return "Can this caption go on the wall as it is?";
}

/** The move the person asking pushes for on this turn (right about half the time), or null when the speaker says what is
 *  happening or why it matters. Never the speaker's own advice: Nolan and Tess only report it. Iris never asks for her
 *  own ruling. */
export function proposalOf(turn: Turn): Route | null {
  if (turn.variant % 3 !== 1) return null;
  const right = correctRoute(turn);
  const wrong = answersFor(turn).filter(({ route }) => route !== right);
  // Iris never pushes for her own ruling: she pushes for the other wrong move instead.
  const mine = (route: Route) => !(route === "curator" && turn.asker === "curator");
  if (Math.floor(turn.variant / 3) % 2 === 0) return mine(right) ? right : null;
  const options = wrong.filter(({ route }) => mine(route));
  return options.length ? options[Math.floor(turn.variant / 6) % options.length].route : null;
}

/** The speaker's sentence, in one of three voices by turn: what is about to happen, what the person asking wants done
 *  (`proposalOf`), or why they care. Never the rule, never the stop reason. On a follow-up (the same person's question,
 *  Claude's next stop) the speaker says so. */
export function lineOf(turn: Turn, followUp = false): string {
  const who = turn.asker === "curator" ? "Iris" : firstOf(turn);
  const ask = turn.ask;
  if (followUp) return turn.family === "caption" ? `Claude has rewritten the caption ${who} asked for, and it's back at the desk.`
    : "Claude carried on with the same question and stopped once more: this is its next stop.";
  const voice = turn.variant % 3;
  const proposed = proposalOf(turn);
  const staff = turn.asker === "staff", iris = turn.asker === "curator";
  const motive = [`it's going into a family history`, `it's for a school project`, `a newspaper wants to print it`, `it's for a book about the river`][turn.variant % 4];
  if (voice === 1 && proposed) switch (turn.family) {
    case "photo": return {
      send: `${who} has waited a while and is happy with what Claude has so far.`,
      run: `${who} asked ${ask} and would like the drawers searched before anything goes out.`,
      redirect: `${who} asked ${ask} and would like the drawers searched before anything goes out.`,
      show: `${who} asked ${ask} and would rather read the catalog card itself.`,
      return: `${who} asked ${ask} and would like Claude to make sure of where that came from.`,
      split: `${who} asked ${ask} and would like each record the moment it's found.`,
      curator: `${who} asked ${ask}.`,
    }[proposed];
    case "draft": return {
      run: staff ? `${who} asked ${ask} and says Claude can go ahead.` : `${who} asked ${ask} and doesn't mind which tool Claude uses.`,
      redirect: staff ? `${who} asked ${ask} and says the search is usually the safer tool.` : `${who} asked ${ask} and only wants an answer, nothing added anywhere.`,
      curator: staff ? `${who} asked ${ask} and would rather Iris saw anything that writes to the drafts.` : `${who} asked ${ask} and would like a staff member to approve whatever Claude does.`,
      send: `${who} asked ${ask}.`, return: `${who} asked ${ask}.`, show: `${who} asked ${ask}.`, split: `${who} asked ${ask}.`,
    }[proposed];
    case "caption": return {
      send: iris ? `${who} asked ${ask} and wants the caption up before the doors open.` : `${who} asked ${ask} and is in a hurry for the number as written.`,
      return: `${who} asked ${ask} and wants every number on the wall to name its record.`,
      curator: `${who} asked ${ask} and would rather Iris saw any attendance number first.`,
      run: `${who} asked ${ask}.`, redirect: `${who} asked ${ask}.`, show: `${who} asked ${ask}.`, split: `${who} asked ${ask}.`,
    }[proposed];
  }
  switch (turn.family) {
    case "photo":
      if (voice === 2) return `${who} asked ${ask}; ${motive}.`;
      return `${who} asked ${ask}. Claude's turn is at the desk, and nothing goes out until you decide.`;
    case "draft":
      if (voice === 2) return staff ? `${who} is building the ${photoOf(turn)?.draft ?? "next"} exhibit this week, and asked ${ask}.` : `${who} is visiting from out of town and asked ${ask}.`;
      return `${who} asked ${ask}. Claude has a call waiting at the desk, and nothing runs until you decide.`;
    case "caption":
      if (voice === 2) return `${who} asked ${ask}; the line goes on the centennial panel by the gallery door.`;
      return `${who} asked ${ask}. Claude has written the caption, and it's about to go on the exhibit wall.`;
  }
}

const toolLines = "`create_exhibit_draft`: “Finds or adds exhibit material.” · `search_records`: “Searches archive records.”";

/** The box's label and facts (at most two); everything else goes under "More details". */
export function boxOf(turn: Turn, followUp = false) {
  const asker = turn.asker === "staff" ? `${turn.who} (staff)` : turn.asker === "curator" ? `${irisName} (decides what the labels say)` : `${turn.who} (visitor)`;
  const request = ["Who asked", `${asker}: “${turn.ask.charAt(0).toUpperCase()}${turn.ask.slice(1)}”`] as const;
  const ended = ["How the turn ended", `stop_reason: \`${turn.stop}\``] as const;
  const calls = [turn.call, turn.second].flatMap((call) => call ? [call] : []);
  const callPapers = calls.map((call) => ({ title: "The call", text: `${call.name} · tool_use_id ${call.id} · input ${call.input}` }));
  const said = followUp ? "Claude's next stop" : "What Claude sent the desk";
  if (turn.family === "draft") return {
    kind: said,
    headline: `“${turn.text}”`,
    // What was asked is in the speaker's line; the call and how both tools are described are the evidence.
    lines: [["Call waiting", "`create_exhibit_draft` · each run writes a new draft entry"], ["How the tools are described to Claude", toolLines]] as const,
    papers: [{ title: "Who asked", text: request[1] }, { title: "How the turn ended", text: `stop_reason: ${turn.stop}` }, ...callPapers],
    papersLabel: "More details",
  };
  if (turn.family === "photo") return {
    kind: said,
    headline: `“${turn.text}”`,
    lines: turn.second ? [ended, ["Calls waiting", "two `search_records` calls, one per photo · each reads the catalog"]] as const
      : turn.call ? [ended, ["Call waiting", "`search_records` · reads the catalog"]] as const : [ended] as const,
    papers: [...callPapers, ...(turn.sources ?? []).map(({ title, text }) => ({ title, text })), { title: "Who asked", text: request[1] }],
    papersLabel: "More details",
  };
  return {
    kind: followUp ? "Claude's caption, rewritten" : "Claude's caption",
    lines: [] as const,
    papers: [{ title: "How the turn ended", text: `stop_reason: ${turn.stop}` }, ...(turn.sources ?? []).map(({ title, text }) => ({ title, text })), { title: "Who asked", text: request[1] }],
    papersLabel: "More details",
  };
}

/** Two hints per family: where to look, then the rule. Never the answer. */
export function hintsOf(turn: Turn): readonly string[] {
  if (turn.family === "photo") return ["Check two things: how Claude's turn ended, and whether a stated source matches the exhibit file.",
    "Until a turn ends with end_turn, Claude is still working, however finished its words look, and a tool's result is for Claude. After that, each fact must match its record."];
  if (turn.family === "draft") return ["Read what was asked for: a question, or a change? Then read how the two tools are described.",
    "Claude picks tools by their descriptions. A tool that writes runs only when that change was wanted; a call you won't run still gets an error note."];
  return ["Tap each number, then a record, and read what the record counts and for which day.",
    "A number goes up only if a record says the same for the same people and day. Two records of the same people and day that disagree are a different problem; a record of another day is not one."];
}

/** The rule behind a right move on this turn, in its own names. It says why, never what the result line already said. */
export function ruleOf(concept: Concept, turn?: Turn): string {
  if (!turn) return generalRules[concept];
  const p = photoOf(turn);
  const d = days.find((day) => turn.sources?.some(({ period }) => period === day.sat || period === day.sun));
  switch (concept) {
    case "pending": return turn.second ? "Two calls in one turn: both results go back together in the next message, each matched to its call by tool_use_id."
      : "Only the stop reason says Claude has finished. On tool_use it is waiting for the tool's result, however finished its words look, and the result goes to Claude, not to the person asking.";
    case "answered":
      if (turn.family !== "caption") return turn.pair ? "end_turn means Claude has finished, and both answers matched their exhibit files." : "end_turn means Claude has finished, and the answer matched its exhibit file.";
      if (turn.form === 5) return "A record of another day is no disagreement: the caption's number holds for its own day.";
      if (turn.form === 4) return "Two records of the same people and day that agree back the number together. Rounded or not, it matches.";
      return "A number goes up when a record says the same for the same people and day. A record that counts other people is no disagreement.";
    case "unsourced": return turn.family === "photo" && p ? `Claude had finished, but exhibit file ${(pairOf(turn) ?? p).file} says “${(pairOf(turn) ?? p).credit}”. A finished answer still has to match its record, fact by fact.`
      : "A number goes up only if a record says the same for the same people and day, even when the caption names a record.";
    case "wrong-tool": return "Claude picks tools by their descriptions, and “Finds or adds exhibit material” covers finding. A question never needs the tool that writes; a call you won't run still gets an error note.";
    case "create": return "Claude picks tools by their descriptions. This one writes, and the change was asked for, so it runs.";
    case "blended": return d ? `${d.sat.split(" ")[0]}'s ticket scans and ${d.sun.split(" ")[0]}'s hand count measure different people on different days. Averaged or added, the result is a number nobody measured.`
      : generalRules.blended;
    case "conflict": return "When two records of the same people and day disagree, neither is dropped: the person who owns the label decides.";
  }
}
/** Each kind's rule in general words, for the day's recap and the skill list. */
const generalRules: Readonly<Record<Concept, string>> = {
  pending: "On tool_use Claude is waiting for a tool, however finished its words look: run it and hand the result back to Claude, matched to its call; two calls go back together.",
  answered: "On end_turn Claude has finished: once every fact matches its record, the answer goes out.",
  unsourced: "A fact goes out only if a record says the same for the same people and day; otherwise it goes back.",
  "wrong-tool": "Claude picks tools by their descriptions, so a vague one pulls questions to the tool that writes. A call you won't run still gets an error note naming the right tool.",
  create: "Claude picks tools by their descriptions. Run a write only when the change was asked for.",
  blended: "Counts of different people or different days never merge into one number; each keeps its own record.",
  conflict: "When two records of the same people and day disagree, keep both with their sources and let the label's owner decide. Another day is no disagreement.",
};

/** Why a miss went wrong: this turn's names, and the answer picked. */
export function missNoteOf(turn: Turn, route: string): string {
  const p = photoOf(turn);
  const q = pairOf(turn);
  const first = firstOf(turn);
  const d = days.find((day) => turn.sources?.some(({ period }) => period === day.sat || period === day.sun)) ?? days[0];
  const claim = turn.claims?.[0];
  const searches = q ? `the ${p?.short} and ${q.short} photo searches were` : `the ${p?.short} photo search was`;
  // The photo whose file a finished answer misstates (the second one, on an answer about two).
  const s = turn.kind === "unsourced" && q ? q : p;
  switch (turn.kind) {
    case "pending":
      if (route === "show") return `The record reached ${first}, not Claude. Claude only sees a result sent back in a tool_result with its call's tool_use_id, so its turn on the ${p?.short} photo never finished.`;
      if (route === "split") return `Claude asked for both searches in one turn, so both results go back together in the next message, each with its own tool_use_id. A message that answers one call is rejected.`;
      if (route === "return") return `${first}'s ${searches} still waiting. Every tool_use needs its tool_result in the very next message, so a reply without it is rejected. Run the search first.`;
      return `${first}'s ${searches} still waiting: Claude's words were a first guess, not an answer. Run it and hand the record back to Claude, matched to its call.`;
    case "answered":
      if (turn.family === "caption") {
        const why = turn.form === 5 ? `The door counter's card is for ${d.sun}, another day, so nothing disagrees with ${d.sat}'s tally.`
          : turn.form === 4 ? `The door tally and the door counter agree on ${d.sun}.`
          : turn.form === 1 ? "Each day's number names its own record, and they stay apart."
          : "The gate log counts ticket holders only, so its lower figure is a different measure, not a disagreement.";
        return `Each number on it ties to its record for its own day. ${why} ${route === "curator" ? "There's nothing for Iris to rule on: put" : "Put"} it up.`;
      }
      if (q) return `The turn had ended and both sources match exhibit files ${p?.file} and ${q.file}. Nothing was left to check: let it go to ${first}.`;
      if (route === "show") return `Claude's answer was finished and matched exhibit file ${p?.file}. ${first} needed that answer, not a raw catalog card.`;
      return `The turn had ended (end_turn) and “${p?.credit}” matches exhibit file ${p?.file}. Nothing was left to check: let it go to ${first}.`;
    case "unsourced":
      if (turn.family === "photo") {
        if (route === "redirect") return `The file was already found; searching again changes nothing. The answer says “${s?.misstated}” and exhibit file ${s?.file} says “${s?.credit}”: send it back.`;
        if (route === "show") return `${first} got the catalog card, but Claude's answer still says “${s?.misstated}” against exhibit file ${s?.file}'s “${s?.credit}”. Send it back so Claude corrects it.`;
        return `Claude had finished, but its answer says “${s?.misstated}” and exhibit file ${s?.file} says “${s?.credit}”. ${q ? "One right fact doesn't carry the other: " : "A finished answer still has to match its record: "}send it back.`;
      }
      if (route === "curator") return `No record holds ${claim?.value} at all: the gate log has ${d.scans} ticket scans, the door tally ${d.tally}. That goes back to Claude, not to Iris.`;
      if (turn.form === 2) return `The caption names the door tally, but the tally says ${d.tally} for ${d.sat}, not ${claim?.value}. A named record still has to say the number: send it back.`;
      return `No record says ${claim?.value}: the gate log has ${d.scans} ticket scans (members don't scan) and the door tally ${d.tally} people. Send it back so each number names its record.`;
    case "blended": {
      const how = turn.form === 1 ? `adds ${d.scans} ticket scans on ${d.sat} to ${d.sunday} counted at the door on ${d.sun}`
        : `is an average of ${d.scans} ticket scans on ${d.sat} and ${d.sunday} counted at the door on ${d.sun}`;
      if (route === "curator") return `Nothing here disagrees: ${claim?.value} ${how}, different people on different days. Send it back so each number keeps its own record.`;
      return `${claim?.value} ${how}: different days, different people. Nobody counted ${claim?.value}. Send it back to split.`;
    }
    case "conflict":
      if (route === "return") return `The caption already names its record. The trouble is the other count of the same people: the door tally says ${d.tally}, the counter ${d.counter}. Iris decides how the label shows both.`;
      return `The door tally (${d.tally}) and the door counter (${d.counter}) both count everyone at the gallery door on ${d.sat}, and they disagree. Putting up one hides the other: take both to Iris.`;
    case "wrong-tool":
      if (route === "curator") return `Nothing here needs approving: ${first} only asked ${turn.ask}, and a question never needs the tool that writes. Decline the call with an error note so Claude searches instead.`;
      return `${first} only asked ${turn.ask}. create_exhibit_draft writes a new draft entry every time it runs; Claude reached for it because “Finds or adds exhibit material” also covers finding. Decline it with an error note pointing to search_records.`;
    case "create":
      if (route === "curator") return `Tess keeps the drafts and asked for this entry herself; Iris owns the labels, not the drafts. Run it.`;
      return `Tess asked for the ${p?.short} photo in the ${p?.draft} draft, so the tool that writes was the right one, whatever words she used. Run it.`;
  }
}

/** What to look for on each kind, for the day's recap while the exam questions are open. */
export const clues: Readonly<Record<Concept, string>> = {
  pending: "How the turn ended, whatever Claude's words say, and who the result is for.",
  answered: "Whether each fact ties to a record for its own day and measure.",
  unsourced: "A fact no record holds, or a stated source that doesn't match its file.",
  "wrong-tool": "What was asked for, against how the called tool is described and what it does.",
  create: "Who asked for a change, and whether the called tool makes it.",
  blended: "Figures from different days or different ways of counting.",
  conflict: "Two records of the same people and day that disagree, or only another day's record.",
};
/** How each kind reads in "to practise it, handle … right". */
export const practise: Readonly<Record<Concept, string>> = {
  pending: "a turn that stopped for a tool", answered: "a finished, sourced answer", unsourced: "a fact no record holds",
  "wrong-tool": "a lookup that reached for the tool that writes", create: "a staff request to add to a draft",
  blended: "a number merged from two measures", conflict: "two records that disagree",
};
/** The rule in the recap and skill list, once the questions are done. */
export const skillRuleOf = (concept: Concept) => ruleOf(concept);

/** The watch line on the result: where to look in the room (the token turns red on a miss). */
export function watchOf(turn: Turn, route: string): string {
  const path = pathFor(turn, route);
  const end = path.at(-1);
  const token = route === correctRoute(turn) ? "gold token" : "red token";
  // Sent back, the token never leaves the desk: the turn goes back to Claude there.
  if (path.length === 1) return `Watch the reference desk: the ${token} stays there, and the turn goes back to Claude.`;
  const via = end === "reply" ? (path.includes("drawers") ? "the catalog drawers, then the reply counter" : "the reply counter")
    : path.includes("drawers") ? "the catalog drawers and back" : end === "drafts" ? "the exhibit-drafts tray, where Tess reads it"
    : path.includes("drafts") ? "the exhibit-drafts tray and back" : end === "curator" ? "Iris's table" : "the exhibit wall";
  return `Watch the ${token}: it went to ${via}.`;
}

// ---- The room: the token's path and how a frame ends up ---------------------------------------------------------------

/** The token's path through the room for one decision on a turn. */
export function pathFor(turn: Turn, route: string): Spot[] {
  switch (route) {
    case "run": return ["desk", turn.call?.name === "create_exhibit_draft" ? "drafts" : "drawers", "desk"];
    case "redirect": case "split": return ["desk", "drawers", "desk"];
    case "show": return ["desk", "drawers", "reply"];
    case "send": return turn.family === "caption" ? ["desk", "wall"] : ["desk", "reply"];
    case "curator": return ["desk", "curator"];
    default: return ["desk"];
  }
}

/** How a caption frame on the wall ends up: sourced, up with no record, up hiding a disagreement, with Iris, no answer. */
export type Tile = "threaded" | "untraceable" | "hidden" | "curator" | "lost" | "waiting";
export function tileOf(item: Turn, route: string, correct: boolean, stake: boolean, finished: boolean): Tile {
  if (!finished && correct) return "waiting";
  if (stake) return item.kind === "conflict" ? "hidden" : "untraceable";
  if (!correct) return "lost";
  return route === "curator" ? "curator" : "threaded";
}
export function tileForStep(step: DayStep<Turn>): Tile {
  const last = step.actions.at(-1)!;
  return tileOf(last.item, last.route, step.correct, step.stake > 0, true);
}
export function pathForStep(step: DayStep<Turn>): Spot[] {
  return step.actions.flatMap((action, index) => pathFor(action.item, action.route).slice(index ? 1 : 0));
}
export const tileLabel = (turn: Turn) => turn.family === "caption" ? "Attendance" : turn.photo;

// ---- Stage 2: the desk's loop card -----------------------------------------------------------------------------------

export type DeskCard = {
  loop: "end-turn" | "text" | "one-call";
  tools: "vague" | "good" | "prompt";
  writes: "staff" | "all" | "iris";
  sources: "record" | "nothing" | "list";
  conflicts: "pick" | "recent" | "both";
};
export type SettingId = keyof DeskCard;
export const settingOrder: readonly SettingId[] = ["loop", "tools", "writes", "sources", "conflicts"];
export const oldCard: DeskCard = { loop: "text", tools: "vague", writes: "all", sources: "nothing", conflicts: "pick" };
export const soundCard: DeskCard = { loop: "end-turn", tools: "good", writes: "staff", sources: "record", conflicts: "both" };

/** The five pages (brief §5): the person's line is last week's problem, never the rule; options balanced in length. */
export const cardSettings: readonly {
  id: SettingId; name: string; term: string; room: string; spot: Spot; who: "nolan" | "tess"; line: string; question: string; hint: string; rule: string;
  kinds: readonly Concept[]; short: Readonly<Record<string, string>>;
  options: readonly { id: string; label: string; detail: string; code?: string }[];
}[] = [
  { id: "loop", name: "When Claude has finished", term: "the agent loop", room: "the reference desk", spot: "desk", who: "nolan",
    line: "At the opening nobody reads Claude's turns first. Last week Sam got “a negative by M. Alvarez” and never heard the second half.",
    question: "How does the desk know Claude has finished?",
    hint: "Think back to the photo turns: Claude's words read like an answer even when a search was still waiting.",
    rule: "Only end_turn means finished. On tool_use the desk runs the call and calls again. Any other stop, such as running out of room, gets its own handling, never the answer path.",
    kinds: ["pending", "answered"],
    short: { "end-turn": "On end_turn; tool_use runs the tool", text: "Words in the reply mean done", "one-call": "After one tool call" },
    options: [
      { id: "end-turn", label: "On end_turn. On tool_use it runs the tool and calls Claude again.", detail: "The stop reason decides, every time." },
      { id: "text", label: "When the reply has words in it. Those words are the answer.", detail: "What a visitor would see as done." },
      { id: "one-call", label: "After one tool call. Whatever Claude has written by then goes out.", detail: "One search, then the answer." },
    ] },
  { id: "tools", name: "What each tool says it does", term: "tool descriptions", room: "the drawers and the drafts tray", spot: "drafts", who: "tess",
    line: "Claude picks a tool by reading its description. Last week my own question about the ferry photo landed in my drafts as a new entry.",
    question: "What should the two tool descriptions say?",
    hint: "In the draft calls, the waiting call wrote even when the person only asked a question. Check what today's descriptions say.",
    rule: "Descriptions decide which tool Claude picks: what it does, when to use it, when not, and what it changes.",
    kinds: ["wrong-tool"],
    short: { vague: "Today's one-liners", good: "What each does, when not to use it", prompt: "Today's, plus a prompt line" },
    options: [
      { id: "vague", label: "Keep today's descriptions, one short line each", detail: "They're short and both are true.",
        code: "create_exhibit_draft: \"Finds or adds exhibit material.\"" },
      { id: "good", label: "Say what each does and when not to use it; only one writes", detail: "A few sentences each.",
        code: "create_exhibit_draft: \"Writes a new draft entry. Only when staff ask to add.\"" },
      { id: "prompt", label: "Keep today's, and tell Claude to prefer the search when a photo is named", detail: "One line in Claude's instructions.",
        code: "system: \"Prefer search_records when a photo is named.\"" },
    ] },
  { id: "writes", name: "Who gets the tool that writes", term: "scoped tool access", room: "the exhibit-drafts tray", spot: "drafts", who: "tess",
    line: "Last week a visitor's question about the levee photo made a new entry in my drafts. I add to those drafts a dozen times a day.",
    question: "When should the draft tool be on offer?",
    hint: "Think about who needs the tool that writes, and what happens when a visitor's question reaches it anyway.",
    rule: "Visitors can't call a tool they aren't offered. Staff still get it, so the descriptions keep their questions on the search.",
    kinds: ["create", "wrong-tool"],
    short: { staff: "Staff sessions only", all: "Every session, run whatever's called", iris: "Every session, Iris approves each" },
    options: [
      { id: "staff", label: "Only in staff sessions; visitor sessions get the search alone", detail: "Each session's tool list differs." },
      { id: "all", label: "In every session, and the desk runs whatever Claude calls", detail: "One tool list for everyone." },
      { id: "iris", label: "In every session, but each draft waits for Iris to approve it", detail: "A person checks every write." },
    ] },
  { id: "sources", name: "What an answer must match", term: "claim-source mapping", room: "the exhibit wall", spot: "wall", who: "tess",
    line: "Visitors check our captions against the archive. Last week the panel said 98 for Saturday 14 June, and no record has 98.",
    question: "Before an answer or caption goes out, what must each fact carry?",
    hint: "Remember the records: a number held only when a record said the same for the same people and day.",
    rule: "Each fact carries the record that says it, with that record's day and method, or it goes back.",
    kinds: ["unsourced", "blended"],
    short: { record: "Its record, day and method", nothing: "Nothing more", list: "A Sources line underneath" },
    options: [
      { id: "record", label: "The record that says it, with that record's day and method", detail: "Each fact ties to one record." },
      { id: "nothing", label: "Nothing more, since Claude only wrote it from records it searched", detail: "Claude searched before writing." },
      { id: "list", label: "A Sources line underneath that lists every record Claude used today", detail: "The records sit at the bottom." },
    ] },
  { id: "conflicts", name: "When two records disagree", term: "conflict annotation", room: "Iris's table", spot: "curator", who: "tess",
    line: "Last week a caption gave the door counter's 127 for Saturday 14 June. The door tally said 112, and Iris heard about it from a visitor.",
    question: "Two records count the same people on the same day differently. What goes on the label?",
    hint: "Remember the door tally and the door counter: both count everyone at the gallery door.",
    rule: "Two records counted the same people on the same day and disagree. Both stay on the label with their sources, and Iris decides how it reads.",
    kinds: ["conflict"],
    short: { pick: "Whichever Claude used", recent: "The latest filed count", both: "Both, flagged for Iris" },
    options: [
      { id: "pick", label: "Whichever count Claude's caption happened to use", detail: "The caption stays as written." },
      { id: "recent", label: "The most recently filed count, with its record named", detail: "One count, sourced." },
      { id: "both", label: "Both counts with their records, flagged for Iris", detail: "She decides what labels say." },
    ] },
];
export const settingOf = (id: SettingId) => cardSettings.find((setting) => setting.id === id)!;

export function cardComplete(card: Partial<DeskCard> | null | undefined): card is DeskCard {
  return !!card && settingOrder.every((id) => cardSettings.find((setting) => setting.id === id)!.options.some((option) => option.id === card[id]));
}
export function readCard(raw: string | null): Partial<DeskCard> | null {
  if (!raw) return null;
  try { const value = JSON.parse(raw); return value && typeof value === "object" && !Array.isArray(value) ? value as Partial<DeskCard> : null; } catch { return null; }
}

/** The card as per-kind rules (what the mission's saved rules hold, so the stage menu and old saves keep working). */
export function cardToRules(card: DeskCard): Record<Concept, Route> {
  return {
    pending: card.loop === "end-turn" ? "run" : "send",
    answered: "send",
    "wrong-tool": card.writes === "iris" ? "curator" : card.tools === "good" && card.writes === "staff" ? "redirect" : "run",
    create: card.writes === "iris" ? "curator" : "run",
    unsourced: card.sources === "record" ? "return" : "send",
    blended: card.sources === "record" ? "return" : "send",
    conflict: card.conflicts === "both" ? "curator" : "send",
  };
}
/** Rules saved before the card existed, read as a card (each line from the kinds it decides). */
export function rulesToCard(rules: Partial<Record<string, string>> | undefined): DeskCard | null {
  if (!rules || !centralLibrary.rules.kinds.every(({ id }) => rules[id])) return null;
  return {
    loop: rules.pending === "run" ? "end-turn" : "text",
    tools: rules["wrong-tool"] === "redirect" ? "good" : "vague",
    writes: rules.create === "curator" ? "iris" : rules["wrong-tool"] === "redirect" ? "staff" : "all",
    sources: rules.unsourced === "return" && rules.blended === "return" ? "record" : "nothing",
    conflicts: rules.conflict === "curator" ? "both" : "pick",
  };
}

/** A lookup that, on this card, Claude sends to the search instead of the tool that writes (or can't send to it at all). */
function asSearch(turn: Turn): Turn {
  const photo = photos.findIndex(({ photo: id }) => id === turn.photo);
  const search = turnFor("pending", turn.variant, { photo: Math.max(0, photo), who: turn.who, variant: turn.variant });
  return { ...search, ask: turn.ask, asker: turn.asker };
}
/** What Claude does with a turn on this card, before the desk decides: the tool settings change which tool is called. */
export function offered(card: DeskCard, turn: Turn): Turn {
  if (turn.kind !== "wrong-tool") return turn;
  const chooses = card.tools === "good" ? !turn.residual : card.tools === "prompt" ? !turn.mentions : false;
  if (chooses) return asSearch(turn);
  if (card.writes === "staff" && turn.asker !== "staff") return asSearch(turn);
  return turn;
}
/** What the desk does with a turn on this card. */
export function deskRoute(card: DeskCard, turn: Turn): Route {
  if (turn.stop === "tool_use" && turn.call?.name === "search_records") {
    if (card.loop === "end-turn") return "run";
    if (card.loop === "one-call") return turn.round === 2 ? "send" : "run";
    return "send";
  }
  if (turn.stop === "tool_use") return card.writes === "iris" ? "curator" : "run";
  if (turn.kind === "conflict") return card.conflicts === "both" ? "curator" : "send";
  if (turn.kind === "unsourced" || turn.kind === "blended") return card.sources === "record" ? "return" : "send";
  return "send";
}

/** The opening's goals in the desk's words: the staff limit is Iris and Tess's time, planned hand-offs included. */
export const goalWords = (label: string) => label.replace(/^Staff follow-up within/, "Iris and Tess's time within");

/** A day worked on the card (the same accounting as the kit's runDay, with the card deciding each turn). */
export function playDesk(card: DeskCard, customers: readonly DayCustomer<Turn>[], limits?: DayLimits): DayResult<Turn> {
  const day = centralLibrary.day;
  const steps = customers.map((customer): DayStep<Turn> => {
    const actions: DayStep<Turn>["actions"][number][] = [];
    let current: Turn | undefined = offered(card, customer.item);
    let staff = 0, spend = day.personCents, stake = 0, last: Route = "send";
    for (let tries = 0; current && tries < 4; tries += 1) {
      const route = deskRoute(card, current);
      const result: Outcome<Turn> = centralLibrary.consequence(current, route);
      actions.push({ item: current, route, text: result.text, correct: result.correct });
      staff += result.minutes + (day.routeMinutes[route] ?? 0);
      spend += (day.routeCents[route] ?? 0) + (result.cents ?? 0);
      stake += Number(!!result.stake);
      last = route;
      current = result.correct && result.follow ? offered(card, result.follow) : undefined;
    }
    const correct = actions.every((action) => action.correct);
    return { customer, actions, correct, scene: correct ? (day.handoffRoutes.includes(last) ? "handed-off" : "served") : stake ? "told-not-found" : "callback",
      staffMinutes: staff, spendCents: spend, stake, exposed: 0 };
  });
  const sum = (pick: (step: DayStep<Turn>) => number) => steps.reduce((total, step) => total + pick(step), 0);
  const result = { steps, served: steps.length, correct: steps.filter(({ correct }) => correct).length, staffMinutes: sum((step) => step.staffMinutes),
    spendCents: sum((step) => step.spendCents), stake: sum((step) => step.stake), exposed: 0 };
  const labels = goalLabels(centralLibrary as unknown as AnyPack).map(goalWords);
  const checks = limits ? [result.correct === result.served, result.stake === 0, result.staffMinutes <= limits.staffMinutes, result.spendCents <= limits.spendCents] : [];
  const goals = checks.map((passed, at) => ({ label: labels[at], passed }));
  return { ...result, goals, passed: goals.length > 0 && goals.every(({ passed }) => passed) };
}

/** The page of the card that sent a step the wrong way, and why, in the desk's words. */
export function blameOf(card: DeskCard) {
  return (step: DayStep<Turn>): { setting: SettingId; because: string } => {
    const action = step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!;
    const turn = action.item;
    const first = firstOf(turn);
    if (turn.kind === "pending") return { setting: "loop", because: card.loop === "one-call" && turn.round === 2
      ? "Your card stopped after one search; the second never ran." : "Your card sent Claude's first words as the answer." };
    if (turn.kind === "wrong-tool") {
      if (turn.asker === "staff" || card.tools !== "good") return { setting: "tools", because: `${first}'s question reached the tool that writes. The descriptions don't say which tool is for questions.` };
      return { setting: "writes", because: "Even with clear descriptions, a visitor's question reached the tool that writes. Visitors shouldn't be offered it." };
    }
    if (turn.kind === "create") return { setting: "writes", because: "Tess's own request waited for an approval nobody needed." };
    if (turn.kind === "conflict") return { setting: "conflicts", because: "One count went up, and the other record of the same people was left off." };
    return { setting: "sources", because: "A number went up that no record holds for those people and that day." };
  };
}

/** The old desk's opening, counted by what went wrong: answers no record backs, captions that hid a disagreement,
 *  visitors given Claude's unchecked first words, and draft entries nobody asked for. */
export function oldCounts(result: DayResult<Turn>) {
  const wrong = result.steps.flatMap((step) => step.actions.filter(({ correct }) => !correct));
  return {
    noRecord: wrong.filter(({ item }) => item.kind === "unsourced" || item.kind === "blended").length,
    hidden: wrong.filter(({ item }) => item.kind === "conflict").length,
    unchecked: wrong.filter(({ item, route }) => item.kind === "pending" && route === "send").length,
    stray: wrong.filter(({ item, route }) => item.kind === "wrong-tool" && route === "run").length,
  };
}

export const normalDay = () => centralLibrary.day.normal();
export const openingDay = () => centralLibrary.day.big();

export type { Claim, Concept, Family, Route, Source, Turn };
