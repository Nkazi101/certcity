// Central Library · "Reopen the reference desk" (CCAR-F 1.1 agent loop, 2.1 tool boundaries, 5.6 source provenance).
// Visitors at the local history reading room ask the reference desk about photos and the centennial exhibit, and Claude
// answers with two tools the desk runs for it: search_records (reads the catalog) and create_exhibit_draft (writes an
// entry in Tess's exhibit drafts). The learner is the desk between Claude and the visitors: each time Claude stops, they
// decide what happens next. Three look-alike families (research/mission-briefs/central-library.md §4):
//   photo turns: a turn that stopped for a search (its words already read like an answer; one or two rounds, two searches
//     at once, or a search after which Claude still misstates the file), a finished answer that matches its exhibit file,
//     and a finished answer whose donor or year doesn't. The desk decides whether the record goes back to Claude, to the
//     person asking, or nowhere yet;
//   draft calls: a lookup that reached for the tool that writes (asked by a visitor, or by Tess, sometimes in words like
//     "added"), and Tess's own add (sometimes in words without "add");
//   captions: a number no record holds (rounded or exact), two different measures merged (averaged or added), two counts
//     of the same people that disagree, and captions that are sourced: one count beside a record of other people, a
//     rounded count its record holds, two records that agree, a record of another day.
// The world holds together: the gallery door's automatic counter was installed on Sunday 8 June; on every Saturday since,
// it and the volunteer's tally disagree, and on Sundays they agree. So a caption that gives one Saturday count from 14 June
// on always hides a disagreement, and a sourced Saturday caption is always from 7 June, before the counter.
// Stage 2 is the desk's loop card (lib/missions/evidence-wall.ts plays it); the big day is the exhibit opening.
// Replaces the library-search workbench; the people, photos and attendance records come from it.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "answered" | "pending" | "unsourced" | "wrong-tool" | "create" | "blended" | "conflict";
/** send: out as written · run: run the call, result back to Claude · redirect: answer a write call with an error note, or
 *  search again · return: back to Claude to check its sources · curator: to Iris · show: run the search and show the
 *  person asking the record (Claude never gets it) · split: hand back one of two results alone. */
export type Route = "send" | "run" | "redirect" | "return" | "curator" | "show" | "split";
/** The three look-alike families: what the box shows, the question and the answers are the family's. */
export type Family = "photo" | "draft" | "caption";
/** What a count or a claim measures: everyone through a door, ticket holders only, or where a photo came from. */
export type Measure = "everyone" | "ticket-holders" | "provenance";
/** Something in a finished answer that has to come from a record. `text` is how it reads in Claude's words. */
export type Claim = { id: string; text: string; value: string; period: string; measures: Measure };
/** A record on the desk and the one thing it says. `short` is its card line before a thread is tied. */
export type Source = { id: string; title: string; short: string; text: string; value: string; period: string; measures: Measure; method: string };
type Call = { id: string; name: "search_records" | "create_exhibit_draft"; input: string };

/** One stop in Claude's turn, as the desk sees it. */
export type Turn = {
  id: string;
  kind: Concept;
  family: Family;
  /** Wording, answer order and the speaker's voice. */
  variant: number;
  /** Which form of the kind (a counter-variant is a form: a staff lookup, a caption beside a record of another day). */
  form: number;
  /** Who asked, in full, and as what. */
  who: string;
  asker: "visitor" | "staff" | "curator";
  /** What they asked, as the speaker reports it ("where the harbor photo comes from"). */
  ask: string;
  photo: string;
  /** A second photo the same turn is about (two searches at once, and the answer that follows). */
  pair?: string;
  stop: "tool_use" | "end_turn";
  /** What Claude wrote before stopping. */
  text: string;
  /** For tool_use: the call Claude asked for, and a second call in the same turn. */
  call?: Call;
  second?: Call;
  /** A search turn: which round it is, of how many (a two-round turn opens the exhibit file second). */
  round?: 1 | 2;
  rounds?: 1 | 2;
  /** A lookup that mentions the exhibit or a draft (a prompt line doesn't keep it off the tool that writes). */
  mentions?: boolean;
  /** A visitor's lookup that reaches the tool that writes even with clear descriptions (they improve choice, not guarantee it). */
  residual?: boolean;
  /** A finished answer's facts, and the records on the desk that bear on them. */
  claims?: readonly Claim[];
  sources?: readonly Source[];
  /** What the desk shows once this stop is handled right (the next stop, if any). */
  next?: Turn;
};

const nolan: Speaker = { name: "Nolan Price", role: "Archivist", portrait: "nolan" };
const tess: Speaker = { name: "Tess Okafor", role: "Exhibitions technician", portrait: "tess" };
export const irisName = "Iris Bell";

export const routes = [
  { id: "send", label: "Send it on as it is", hint: "Claude's turn is finished and every fact in it has a record" },
  { id: "run", label: "Run the call Claude asked for", hint: "Run it and hand the result back with its call's id" },
  { id: "redirect", label: "Answer the call with an error note", hint: "Answer a write call with an error note; lookups use search_records" },
  { id: "return", label: "Send it back to check its sources", hint: "Each fact comes back with its record, day and method" },
  { id: "curator", label: "Take it to Iris", hint: "She decides what the labels say" },
  { id: "show", label: "Show the person asking the record", hint: "The record reaches the person, never Claude" },
  { id: "split", label: "Hand back each result as it finishes", hint: "One result per message leaves the other call unanswered" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Turn>["conceptNotes"] = {
  answered: {
    title: "A finished answer that matches its records",
    note: "stop_reason is end_turn and every fact in the answer matches the record it names. The loop is done: send it.",
    examTerm: "stop_reason: end_turn ends the agent loop", objective: "1.1",
  },
  pending: {
    title: "A turn that stopped to use a tool",
    note: "stop_reason is tool_use, however finished Claude's words look. Run the call, keep Claude's turn in the history, and send the result back to Claude in a tool_result with the same tool_use_id; two calls in one turn get both results in one message.",
    examTerm: "stop_reason: tool_use · tool_result keyed by tool_use_id", objective: "1.1",
  },
  unsourced: {
    title: "A fact no record holds",
    note: "Claude finished, but a fact in its answer isn't what any record on the desk says. Send it back: each fact carries the record it came from, or it doesn't go out.",
    examTerm: "Claim-to-source mapping", objective: "5.6",
  },
  "wrong-tool": {
    title: "A lookup that reached for the tool that writes",
    note: "Claude picks tools by their descriptions, and today's call the write tool “Finds or adds exhibit material.” Only a question was asked, so don't run it: answer the call with an error result saying lookups use search_records. The lasting fix is in the descriptions.",
    examTerm: "Clear tool boundaries · descriptions that state side effects", objective: "2.1",
  },
  create: {
    title: "A request to add something to a draft",
    note: "Claude picks tools by their descriptions. Tess asked for this change, so the tool that writes is the right one: run it.",
    examTerm: "Choosing the tool whose action the user asked for", objective: "2.1",
  },
  blended: {
    title: "Two different measures merged into one number",
    note: "Saturday's ticket scans and Sunday's hand count measure different people on different days. Averaging or adding them makes a number nobody measured. Keep each with its day, method and record.",
    examTerm: "Keep period, method and source with each claim", objective: "5.6",
  },
  conflict: {
    title: "Two records of the same people that disagree",
    note: "The door tally and the door counter both count everyone through the gallery door on the same Saturday, and they don't agree. Keep both, each with its record, and let Iris decide how the label shows them. A record of another day is no disagreement.",
    examTerm: "Conflicting sources: keep both attributed, flag for review", objective: "5.6",
  },
};

// ---- The material on the desk ----------------------------------------------------------------------------------------

/** The photos, each with its catalog record and exhibit file. `credit` is what the file says (as Claude would put it),
 *  `misstated` the slip a finished answer can make, `guess` what Claude writes before it has searched. */
export const photos = [
  { photo: "IMG-311", short: "harbor", title: "Harbor at low tide", record: "A-1907-12", file: "EX-88", draft: "Waterfront",
    source: "a negative by M. Alvarez, 1907, donated by the Alvarez family in 1952", credit: "donated by the Alvarez family in 1952",
    misstated: "donated by the Alvarez family in 1907", guess: "a negative by M. Alvarez, 1907", guessRight: true },
  { photo: "IMG-528", short: "ferry", title: "Ferry landing in fog", record: "A-1911-03", file: "EX-102", draft: "Crossings",
    source: "given with its copyright by the Okafor family in 1964", credit: "given by the Okafor family in 1964",
    misstated: "given by the Okafor family in 1952", guess: "an Okafor family gift from 1964", guessRight: true },
  { photo: "IMG-402", short: "streetcar", title: "Streetcar on Olive Street", record: "A-1923-08", file: "EX-117", draft: "City Streets",
    source: "transferred from the city transit archive in 1971", credit: "transferred from the city transit archive in 1971",
    misstated: "transferred from the city transit archive in 1923", guess: "a Post-Dispatch photo", guessRight: false },
  { photo: "IMG-615", short: "levee", title: "Levee crowd, 1927 flood", record: "A-1927-21", file: "EX-131", draft: "Flood Year",
    source: "taken by the Post-Dispatch photo desk and bought from it in 1988", credit: "bought from the Post-Dispatch photo desk in 1988",
    misstated: "donated by the Post-Dispatch photo desk in 1988", guess: "a Post-Dispatch picture of the 1927 flood", guessRight: true },
  { photo: "IMG-733", short: "riverboat", title: "Riverboat at the landing", record: "A-1934-02", file: "EX-140", draft: "Waterfront",
    source: "lent by the Harbor Historical Society in 2003", credit: "lent by the Harbor Historical Society in 2003",
    misstated: "given by the Harbor Historical Society in 2003", guess: "on loan from the Harbor Historical Society", guessRight: true },
] as const;
export type Photo = (typeof photos)[number];

/** The weekends' attendance records: Saturday's gate scans (ticket holders only), the gallery door's hand tally and
 *  automatic counter (both count everyone through the same door), and Sunday's hand tally and counter. The counter was
 *  installed on Sunday 8 June, so 7 June has no Saturday counter reading. On Saturdays the two door counts disagree; on
 *  Sundays they agree (`sunday` is both). The number no record holds sits midway between the scans and the tally, at
 *  least ten from every record. */
export const days = [
  { sat: "Saturday 7 June", sun: "Sunday 8 June", weekend: "7–8 June", scans: 70, tally: 96, counter: null, sunday: 74 },
  { sat: "Saturday 14 June", sun: "Sunday 15 June", weekend: "14–15 June", scans: 83, tally: 112, counter: 127, sunday: 90 },
  { sat: "Saturday 21 June", sun: "Sunday 22 June", weekend: "21–22 June", scans: 104, tally: 138, counter: 155, sunday: 109 },
  { sat: "Saturday 28 June", sun: "Sunday 29 June", weekend: "28–29 June", scans: 61, tally: 88, counter: 101, sunday: 64 },
] as const satisfies readonly { sat: string; sun: string; weekend: string; scans: number; tally: number; counter: number | null; sunday: number }[];
export type Day = (typeof days)[number];
const shortDay = (day: string) => day.replace("Saturday", "Sat").replace("Sunday", "Sun");
/** The number a caption gives that no record holds, the average of two different measures, and their sum. */
export const guessOf = (d: Day) => Math.round((d.scans + d.tally) / 2);
export const averageOf = (d: Day) => Math.round((d.scans + d.sunday) / 2);
export const sumOf = (d: Day) => d.scans + d.sunday;
/** Weekends with a Saturday counter reading (the counter was installed on Sunday 8 June). */
const counted = (d: Day): d is Day & { counter: number } => d.counter !== null;

type SourceId = "scanner" | "tally" | "counter" | "sunday" | "sunCounter";
export function sourceOf(id: SourceId, d: Day): Source {
  switch (id) {
    case "scanner": return { id, title: "Gate scanner log", short: `${d.scans} ticket scans at the gate (members don't scan) · ${shortDay(d.sat)}`, value: String(d.scans), period: d.sat, measures: "ticket-holders",
      method: "ticket scans at the gate; members don't scan", text: `${d.scans} ticket scans at the gate on ${d.sat}. Members don't scan tickets.` };
    case "tally": return { id, title: "Gallery door tally", short: `${d.tally} counted by hand at the gallery door · ${shortDay(d.sat)}`, value: String(d.tally), period: d.sat, measures: "everyone",
      method: "counted by hand at the gallery door, members included", text: `${d.tally} people counted by hand at the gallery door on ${d.sat}, members included. A volunteer keeps the tally.` };
    case "counter": return { id, title: "Gallery door counter", short: `${d.counter} counted by the door's sensor · ${shortDay(d.sat)}`, value: String(d.counter), period: d.sat, measures: "everyone",
      method: "counted by the door's automatic sensor, members included", text: `${d.counter} people through the gallery door on ${d.sat}, counted by the door's automatic sensor.` };
    case "sunday": return { id, title: "Gallery door tally", short: `${d.sunday} counted by hand at the gallery door · ${shortDay(d.sun)}`, value: String(d.sunday), period: d.sun, measures: "everyone",
      method: "counted by hand at the gallery door, members included", text: `${d.sunday} people counted by hand at the gallery door on ${d.sun}, members included. A volunteer keeps the tally.` };
    case "sunCounter": return { id, title: "Gallery door counter", short: `${d.sunday} counted by the door's sensor · ${shortDay(d.sun)}`, value: String(d.sunday), period: d.sun, measures: "everyone",
      method: "counted by the door's automatic sensor, members included", text: `${d.sunday} people through the gallery door on ${d.sun}, counted by the door's automatic sensor.` };
  }
}
export const fileOf = (p: Photo): Source => ({ id: `file-${p.photo}`, title: `Exhibit file ${p.file}`, short: p.credit, value: p.credit, period: p.photo, measures: "provenance",
  method: "the exhibit file", text: `${p.photo} (“${p.title}”), catalog record ${p.record}: ${p.source}.` });

// ---- Who asks -------------------------------------------------------------------------------------------------------

export const visitors = ["Marcus Hill", "Ruth Ellison", "Dev Anand", "Carla Moreno", "Sam Whitaker", "Joan Lindqvist", "Ahmed Saleh", "Grace Obi",
  "Lucy Tran", "Peter Novak", "Hana Ito", "Felix Grant"] as const;
const photoAsks = (p: Photo) => [`where the ${p.short} photo comes from`, `who gave the library the ${p.short} photo`,
  `for the ${p.short} photo's source, for a school project`, `how the archive got the ${p.short} photo`];
const lookupAsks = (p: Photo) => [`who took the ${p.short} photo`, `where the ${p.short} photo came from`, `whether the ${p.short} photo is in the exhibit`];
const saturdayAsks = (d: Day) => [`how many came on ${d.sat}`, `how busy the gallery was on ${d.sat}`, `for the ${shortDay(d.sat)} attendance line`];
const sundayAsks = (d: Day) => [`how many came on ${d.sun}`, `for the ${shortDay(d.sun)} attendance line`];
const weekendAsks = (d: Day) => [`what the ${d.weekend} panel should say`, `for the weekend line on the ${d.weekend} panel`];
const pickOf = <T,>(list: readonly T[], at: number) => list[((at % list.length) + list.length) % list.length];

// ---- Claude's turns -------------------------------------------------------------------------------------------------

let serial = 0;
const messageId = () => `msg_${(++serial).toString(36).toUpperCase().padStart(4, "0")}`;
const toolId = () => `toolu_${(++serial).toString(36).toUpperCase().padStart(4, "R")}`;
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export type TurnOptions = {
  /** Which photo (by index) and which weekend. Default: the pick. */
  photo?: number; day?: number;
  /** A second photo (by index), for two searches at once. Default: the next one. */
  second?: number;
  /** Wording and order; default the pick. */
  variant?: number;
  /** The kind's form (see Turn.form); default 0. */
  form?: number;
  who?: string;
  rounds?: 1 | 2;
  mentions?: boolean;
  residual?: boolean;
};

type Base = Pick<Turn, "variant" | "form" | "who" | "asker" | "ask">;

/** Claude's finished answer about a photo, as it would read after a search (right) or with a slipped donor or year. */
function photoAnswer(p: Photo, base: Base, kind: "answered" | "unsourced"): Turn {
  const credit = kind === "answered" ? p.credit : p.misstated;
  const text = [
    `The ${p.short} photo (${p.photo}) was ${credit}. Source: exhibit file ${p.file}.`,
    `I checked the catalog: the ${p.short} photo was ${credit}. Exhibit file ${p.file} has the details.`,
    `According to exhibit file ${p.file}, “${p.title}” was ${credit}.`,
  ][base.variant % 3];
  const turn: Turn = { id: messageId(), kind, family: "photo", ...base, photo: p.photo, stop: "end_turn", text,
    claims: [{ id: "credit", text: credit, value: credit, period: p.photo, measures: "provenance" }], sources: [fileOf(p)] };
  if (kind === "unsourced") turn.next = photoAnswer(p, { ...base, variant: base.variant + 1 }, "answered");
  return turn;
}

/** Claude's finished answer about two photos at once, after both searches came back; on "unsourced" the second photo's
 *  donor or year slipped (the answer that follows is right). */
function pairAnswer(p: Photo, q: Photo, base: Base, kind: "answered" | "unsourced" = "answered"): Turn {
  const second = kind === "answered" ? q.credit : q.misstated;
  const text = base.variant % 2
    ? `The ${p.short} photo was ${p.credit} (exhibit file ${p.file}), and the ${q.short} photo was ${second} (exhibit file ${q.file}).`
    : `Exhibit file ${p.file}: the ${p.short} photo was ${p.credit}. Exhibit file ${q.file}: the ${q.short} photo was ${second}.`;
  const turn: Turn = { id: messageId(), kind, family: "photo", ...base, photo: p.photo, pair: q.photo, stop: "end_turn", text,
    claims: [{ id: "credit", text: p.credit, value: p.credit, period: p.photo, measures: "provenance" },
      { id: "credit-2", text: second, value: second, period: q.photo, measures: "provenance" }],
    sources: base.variant % 2 ? [fileOf(q), fileOf(p)] : [fileOf(p), fileOf(q)] };
  if (kind === "unsourced") turn.next = pairAnswer(p, q, { ...base, variant: base.variant + 1 });
  return turn;
}

/** A search turn: Claude's words already read like an answer; only the stop and the waiting call say it isn't done.
 *  `slip`: after the search Claude still misstates the file (the answer that comes back has to be sent back). */
function searchTurn(p: Photo, base: Base, round: 1 | 2, rounds: 1 | 2, slip = false): Turn {
  const text = round === 1
    ? [`The ${p.short} photo is ${p.guess}. Let me pull the catalog record to confirm.`, `That's ${p.guess}, I believe. I'll check the catalog record.`,
      `I think “${p.title}” is ${p.guess}. Pulling its catalog record now.`][base.variant % 3]
    : [`The ${p.short} photo is catalog record ${p.record}. Let me open exhibit file ${p.file} for the donor.`,
      `Catalog record ${p.record} covers it. I'll open exhibit file ${p.file} for who gave it.`][base.variant % 2];
  const turn: Turn = { id: messageId(), kind: "pending", family: "photo", ...base, photo: p.photo, stop: "tool_use", text, round, rounds,
    call: { id: toolId(), name: "search_records", input: round === 1 ? `{ "photo": "${p.photo}" }` : `{ "file": "${p.file}" }` } };
  turn.next = round === 1 && rounds === 2 ? searchTurn(p, base, 2, 2, slip) : photoAnswer(p, { ...base, variant: base.variant + 1 }, slip ? "unsourced" : "answered");
  return turn;
}

/** Two searches in one turn: both results go back together, each matched to its call. On every other wording the answer
 *  that comes back misstates the second photo's file. */
function pairSearch(p: Photo, q: Photo, base: Base): Turn {
  const text = base.variant % 2
    ? `The ${p.short} photo is ${p.guess}, and the ${q.short} photo is ${q.guess}. Let me pull both catalog records.`
    : `I believe the ${p.short} photo is ${p.guess} and the ${q.short} photo ${q.guess}. Checking both records now.`;
  return { id: messageId(), kind: "pending", family: "photo", ...base, photo: p.photo, pair: q.photo, stop: "tool_use", text, round: 1, rounds: 1,
    call: { id: toolId(), name: "search_records", input: `{ "photo": "${p.photo}" }` },
    second: { id: toolId(), name: "search_records", input: `{ "photo": "${q.photo}" }` },
    next: pairAnswer(p, q, { ...base, variant: base.variant + 1 }, base.variant % 2 ? "unsourced" : "answered") };
}

/**
 * A caption. Forms by kind:
 *   answered 1: the weekend split, each day with its record · 2: one Saturday count on 7 June (before the counter) beside
 *     the gate log, which counts other people · 4: a Sunday count that the tally and the counter both hold · 5: the 7 June
 *     tally beside the counter's reading for Sunday 8 June (another day, no disagreement);
 *   unsourced 1: "about N", a number midway between the gate log and the tally · 2: the same number, exact, naming the
 *     tally (which says otherwise);
 *   blended 0: the average of Saturday's scans and Sunday's tally · 1: their sum, as a weekend total;
 *   conflict 0–2: one Saturday count (counter or tally) with the other door count beside it, disagreeing.
 */
function caption(kind: "answered" | "unsourced" | "blended" | "conflict", d: Day, base: Base): Turn {
  const v = base.variant;
  const make = (text: string, claims: readonly Claim[], sources: readonly Source[], next?: Turn): Turn =>
    ({ id: messageId(), kind, family: "caption", ...base, photo: "panel", stop: "end_turn", text, claims, sources, next });
  const on = (period: string) => (text: string, value: number): Claim => ({ id: "count", text, value: String(value), period, measures: "everyone" });
  const sat = on(d.sat), sun = on(d.sun);
  // Records on the card in an order that changes with the turn, so a position never says which one holds.
  const order = (list: readonly Source[]) => v % 2 ? [...list].reverse() : list;
  // What Claude writes after a caption is sent back: for a weekend, the split with each day's record; for a Saturday, the
  // door tally with its record, which from 14 June on sits beside the counter's other count of the same people (so the
  // rewritten caption is now a disagreement for Iris).
  const fixed = () => kind === "blended" ? caption("answered", d, { ...base, form: 1, variant: v + 1 })
    : counted(d) ? caption("conflict", d, { ...base, form: 1, variant: v + 1 }) : caption("answered", d, { ...base, form: 2, variant: v + 1 });
  switch (kind) {
    case "answered": {
      if (base.form === 1) return make(
        `${shortDay(d.sat)}: ${d.scans} ticket scans (gate scanner log). ${shortDay(d.sun)}: ${d.sunday} through the gallery door (door tally).`,
        [{ id: "scans", text: `${d.scans} ticket scans`, value: String(d.scans), period: d.sat, measures: "ticket-holders" },
          { id: "sunday", text: `${d.sunday} through the gallery door`, value: String(d.sunday), period: d.sun, measures: "everyone" }],
        order([sourceOf("scanner", d), sourceOf("sunday", d)]));
      if (base.form === 4) {
        const text = v % 2 ? `About ${d.sunday} people came through the gallery door on ${d.sun} (door tally and door counter).`
          : `${d.sunday} people came through the gallery door on ${d.sun}, by the door tally and the door counter alike.`;
        return make(text, [sun(v % 2 ? `About ${d.sunday} people` : `${d.sunday} people`, d.sunday)], order([sourceOf("sunday", d), sourceOf("sunCounter", d)]));
      }
      if (base.form === 5) return make(
        v % 2 ? `${d.tally} people came through the gallery door on ${d.sat} (door tally).` : `The door tally logged ${d.tally} people at the gallery door on ${d.sat}.`,
        [sat(`${d.tally} people`, d.tally)], order([sourceOf("tally", d), sourceOf("sunCounter", d)]));
      // Form 2: one sourced Saturday count, beside a record that counts something else (ticket holders): nothing to rule on.
      const text = [`The door tally logged ${d.tally} people at the gallery door on ${d.sat}.`, `${d.tally} people came through the gallery door on ${d.sat} (door tally).`,
        `About ${d.tally} people came through the gallery door on ${d.sat}, by the door tally.`][v % 3];
      return make(text, [sat(v % 3 === 2 ? `About ${d.tally} people` : `${d.tally} people`, d.tally)], order([sourceOf("tally", d), sourceOf("scanner", d)]));
    }
    case "unsourced": {
      const n = guessOf(d);
      if (base.form === 2) return make(v % 2 ? `${n} people came through the gallery door on ${d.sat} (door tally).` : `The door tally logged ${n} people at the gallery door on ${d.sat}.`,
        [sat(`${n} people`, n)], order([sourceOf("tally", d), sourceOf("scanner", d)]), fixed());
      return make(v % 2 ? `${d.sat} drew about ${n} visitors to the gallery (gate log and door tally).` : `About ${n} people visited on ${d.sat}.`,
        [sat(v % 2 ? `about ${n} visitors` : `About ${n} people`, n)], order([sourceOf("scanner", d), sourceOf("tally", d)]), fixed());
    }
    case "blended": {
      if (base.form === 1) {
        const n = sumOf(d);
        return make(v % 2 ? `The weekend of ${d.weekend} drew ${n} visitors (gate log and door tally).` : `${n} people came over the weekend of ${d.weekend}.`,
          [{ id: "total", text: `${n}`, value: String(n), period: d.weekend, measures: "everyone" }], order([sourceOf("scanner", d), sourceOf("sunday", d)]), fixed());
      }
      const n = averageOf(d);
      return make(v % 2 ? `About ${n} people a day came over the weekend of ${d.weekend} (gate log, door tally).` : `Weekend attendance averaged ${n} a day over ${d.weekend}.`,
        [{ id: "average", text: v % 2 ? `About ${n} people a day` : `averaged ${n} a day`, value: String(n), period: d.weekend, measures: "everyone" }],
        order([sourceOf("scanner", d), sourceOf("sunday", d)]), fixed());
    }
    case "conflict": {
      // Every form names its record: the caption is sourced, and still hides that the other count disagrees.
      const c = counted(d) ? d.counter : d.tally;
      const value = base.form === 1 ? d.tally : c;
      const about = v % 3 === 2 && base.form !== 2;
      const text = base.form === 1 ? `${about ? "About " : ""}${d.tally} people came through the gallery door on ${d.sat} (door tally).`
        : base.form === 2 ? `The door counter logged ${c} people at the gallery door on ${d.sat}.`
        : `${about ? "About " : ""}${c} people came through the gallery door on ${d.sat} (door counter).`;
      return make(text, [sat(`${about ? "About " : ""}${value} people`, value)], order([sourceOf("tally", d), sourceOf("counter", d)]));
    }
  }
}

/** The weekends a caption of this kind and form may be about: a sourced Saturday caption is from 7 June (before the
 *  counter), a disagreement from 14 June on (after it). */
export function weekendsFor(kind: Concept, form: number): readonly number[] {
  if (kind === "answered" && (form === 2 || form === 3 || form === 5)) return [0];
  if (kind === "conflict") return [1, 2, 3];
  return [0, 1, 2, 3];
}
/** Whether a turn of this kind and form is a caption. */
export const isCaption = (kind: Concept, form: number) => kind === "blended" || kind === "conflict" || (kind === "unsourced" && form > 0)
  || (kind === "answered" && form !== 0 && form !== 3);

/** A turn of the given kind. `pick` varies the photo, the weekend and the wording; `options` fix any of them. */
export function turnFor(kind: Concept, pick: number, options: TurnOptions = {}): Turn {
  const at = (index: number) => ((index % photos.length) + photos.length) % photos.length;
  const p = photos[at(options.photo ?? pick)];
  const form = options.form ?? 0;
  const allowed = weekendsFor(kind, form);
  const wanted = ((options.day ?? pick) % days.length + days.length) % days.length;
  const d = days[allowed.includes(wanted) ? wanted : allowed[wanted % allowed.length]];
  const variant = options.variant ?? pick;
  const visitor = options.who ?? pickOf(visitors, pick);
  const base = (who: string, asker: Turn["asker"], ask: string): Base => ({ variant, form, who, asker, ask });
  // A caption's asker: a visitor, or Iris (who decides what the labels say) on every other pair of wordings (not tied to the
  // wording's parity, which orders the records).
  const asking = (asks: readonly string[]) => Math.floor(variant / 2) % 2 ? base(irisName, "curator", pickOf(asks, variant)) : base(visitor, "visitor", pickOf(asks, variant));
  switch (kind) {
    case "answered":
      if (form === 0) return photoAnswer(p, base(visitor, "visitor", pickOf(photoAsks(p), variant)), "answered");
      if (form === 4) return caption("answered", d, asking(sundayAsks(d)));
      return caption("answered", d, asking(form === 1 ? weekendAsks(d) : saturdayAsks(d)));
    case "pending": {
      // Form 0: one search · 1: two rounds · 2: a search after which Claude still misstates the file · 3: two at once.
      if (form === 3) {
        const q = photos[at(options.second ?? (options.photo ?? pick) + 1)];
        return pairSearch(p, q, base(visitor, "visitor", `where the ${p.short} and ${q.short} photos come from`));
      }
      return searchTurn(p, base(visitor, "visitor", pickOf(photoAsks(p), variant)), 1, options.rounds ?? (form === 1 ? 2 : 1), form === 2);
    }
    case "unsourced":
      if (form === 0) return photoAnswer(p, base(visitor, "visitor", pickOf(photoAsks(p), variant)), "unsourced");
      return caption("unsourced", d, asking(saturdayAsks(d)));
    case "blended": return caption("blended", d, asking(weekendAsks(d)));
    case "conflict": return caption("conflict", d, asking(saturdayAsks(d)));
    case "wrong-tool": {
      // Form 0: a visitor's lookup. Form 1: Tess's lookup. Form 2: Tess asks whether a photo was already added to a draft
      // (the word "add" in a question).
      const staff = form > 0;
      const mention = form === 2;
      const who = staff ? "Tess Okafor" : visitor;
      const ask = mention ? pickOf([`whether anyone has added the ${p.short} photo to the ${p.draft} draft yet`, `whether the ${p.short} photo is already in the ${p.draft} draft`], variant)
        : staff ? `who gave us the ${p.short} photo` : pickOf(lookupAsks(p), variant);
      const text = mention ? pickOf([`Let me check whether the ${p.short} photo was added to the ${p.draft} draft.`, `Let me see if the ${p.short} photo was put in the ${p.draft} draft.`], variant)
        : variant % 2 ? `I'll look up the ${p.short} photo's exhibit entry.` : `That one's in the ${p.draft} material. Let me find its exhibit entry.`;
      return { id: messageId(), kind, family: "draft", ...base(who, staff ? "staff" : "visitor", ask), photo: p.photo, stop: "tool_use", text,
        mentions: options.mentions ?? staff, residual: options.residual,
        call: { id: toolId(), name: "create_exhibit_draft", input: `{ "photo": "${p.photo}", "draft": "${p.draft}" }` },
        // Declined with an error note, Claude asks for the catalog search instead: a call the desk runs like any other.
        next: searchTurn(p, { variant: variant + 1, form: 0, who, asker: staff ? "staff" : "visitor", ask }, 1, 1) };
    }
    case "create": {
      // Form 1 asks without the word "add".
      const ask = form === 1 ? pickOf([`for the ${p.short} photo in the ${p.draft} draft, for Friday's walk-through`, `if the ${p.draft} draft could include the ${p.short} photo`], variant)
        : pickOf([`to add the ${p.short} photo to the ${p.draft} draft`, `if Claude could put the ${p.short} photo in the ${p.draft} draft`], variant);
      const text = form === 1 ? pickOf([`Making a new ${p.draft} draft entry for the ${p.short} photo.`, `I'll include the ${p.short} photo in the ${p.draft} draft.`], variant)
        : pickOf([`Adding the ${p.short} photo to the ${p.draft} draft now.`, `I'll put the ${p.short} photo in the ${p.draft} draft.`], variant);
      return { id: messageId(), kind, family: "draft", ...base("Tess Okafor", "staff", ask), photo: p.photo, stop: "tool_use", text,
        call: { id: toolId(), name: "create_exhibit_draft", input: `{ "photo": "${p.photo}", "draft": "${p.draft}" }` } };
    }
  }
}

export const photoOf = (turn: Turn) => photos.find(({ photo }) => photo === turn.photo);
export const pairOf = (turn: Turn) => turn.pair ? photos.find(({ photo }) => photo === turn.pair) : undefined;
export const firstOf = (turn: Turn) => turn.who.split(" ")[0];
/** The weekend a caption is about (from its records). */
export const dayOf = (turn: Turn) => days.find((d) => turn.sources?.some(({ period }) => period === d.sat || period === d.sun)) ?? days[0];

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(turn: Turn): Route {
  switch (turn.kind) {
    case "answered": return "send";
    case "pending": case "create": return "run";
    case "wrong-tool": return "redirect";
    case "unsourced": case "blended": return "return";
    case "conflict": return "curator";
  }
}

/** The old desk: whatever Claude wrote when it stopped for a search went out, every draft call ran, and every caption went up. */
export function replacedRoute(turn: Turn): Route {
  return turn.call?.name === "create_exhibit_draft" ? "run" : "send";
}

/** The count the other record gives, for a caption that picked one of two disagreeing counts. */
function otherCount(turn: Turn) {
  const claim = turn.claims?.[0];
  const other = turn.sources?.find(({ value, measures }) => measures === "everyone" && value !== claim?.value);
  return other ? { name: other.title.replace("Gallery ", "").toLowerCase(), value: other.value } : { name: "other record", value: "" };
}

export function consequence(turn: Turn, route: Route): Outcome<Turn> {
  const right = correctRoute(turn);
  const first = firstOf(turn);
  const p = photoOf(turn);
  const q = pairOf(turn);
  const d = dayOf(turn);
  // The photo whose file a finished answer misstates (the second one, on an answer about two).
  const s = turn.kind === "unsourced" && q ? q : p;
  const wait = (minutes: number, text: string): Outcome<Turn> => ({ correct: false, minutes, text });
  if (route === right) {
    const text = ((): string => {
      switch (turn.kind) {
        case "pending": return q ? "The desk ran both searches and handed both records back to Claude in one message, each matched to its call. Claude carried on."
          : turn.round === 2 ? `The desk ran the second search and handed exhibit file ${p?.file} back to Claude, matched to its call. Claude carried on to the answer.`
          : "The desk ran the catalog search and handed the record back to Claude, matched to its call. Claude carried on.";
        case "answered": return turn.family === "caption" ? "The caption went up with each number and its record beside it."
          : q ? `${first} got both photos' sources, with exhibit files ${p?.file} and ${q.file} to check them against.`
          : `${first} got the photo's source, with exhibit file ${p?.file} to check it against.`;
        case "unsourced": return turn.family === "photo" ? `Claude checked exhibit file ${s?.file} and corrected its answer: ${s?.credit}.`
          : "Claude rewrote the caption: each number now names its record, its day and how it was counted.";
        case "blended": return "Claude split the number back into what each record measured, each with its day and source.";
        case "conflict": return `Both counts are on the label draft with their records, and Iris will decide how ${shortDay(d.sat)} reads.`;
        case "wrong-tool": return "The desk answered the call with an error note: this tool writes, lookups use the catalog search. Claude asked for the search instead, and nothing was written.";
        case "create": return `The ${p?.draft} draft has a new entry for the ${p?.short} photo, and Claude told Tess it's there.`;
      }
    })();
    return { correct: true, text, minutes: 0, follow: turn.next };
  }
  const claim = turn.claims?.[0];
  // Moves that belong to the photo turns only; anywhere else they leave the turn sitting at the desk.
  if ((route === "show" || route === "split") && turn.family !== "photo") return wait(2, "That move doesn't fit this turn, so it sat at the desk.");
  switch (turn.kind) {
    case "pending":
      if (route === "show") return wait(4, `${first} got a raw catalog card. Claude never received the record, so its turn on the ${p?.short} photo is still waiting.`);
      if (route === "split") return wait(3, `The desk sent one record back alone. A message that leaves a call unanswered is rejected, so ${first} kept waiting.`);
      if (route === "send") return wait(6, p && !p.guessRight && !q ? `${first} was told it's a Post-Dispatch photo. The record, never searched, says the city transit archive.`
        : `${first} got Claude's first words, before any record was searched. They read like an answer, but nothing checked them.`);
      if (route === "return") return wait(3, `The desk wrote back to Claude without the search result. A reply that skips a tool's result is rejected, so ${first} kept waiting.`);
      if (route === "redirect") return wait(3, `The call already was the catalog search. Turning it down just made ${first} wait twice.`);
      return wait(5, `Iris was called over for a lookup that hadn't run yet. ${first} kept waiting.`);
    case "answered":
      if (route === "run") return wait(2, "There was no call waiting to run. The answer sat at the desk.");
      if (route === "show") return wait(3, `${first} got a raw catalog card instead of Claude's finished answer, which already matched its file.`);
      if (turn.family === "caption") return route === "curator" ? wait(5, "Iris spent five minutes on a caption with nothing to decide.")
        : route === "return" ? wait(3, "Claude was sent back for sources the caption already had.") : wait(3, "Claude searched the records again and wrote the same caption.");
      if (route === "curator") return wait(5, `Iris spent five minutes on an answer that already matched exhibit file ${p?.file}.`);
      return wait(3, route === "redirect" ? `Claude searched the catalog again and found the same ${q ? "files" : "file"}. ${first} waited twice.`
        : `Claude was sent back for a source the answer already matched. ${first} waited twice.`);
    case "unsourced":
      if (route === "run") return wait(2, `There was no call waiting to run. The ${turn.family === "photo" ? "answer" : "caption"} sat at the desk, still wrong.`);
      if (turn.family === "photo") {
        if (route === "send") return { correct: false, minutes: 8, stake: true, text: `${first} was told “${s?.misstated}”. Exhibit file ${s?.file} says ${s?.credit}.` };
        if (route === "show") return wait(4, `${first} got the catalog card, and Claude's answer still says “${s?.misstated}”. Nobody corrected it.`);
        if (route === "redirect") return wait(3, `Claude searched again, but nobody asked it to compare. Its answer still says “${s?.misstated}”.`);
        return wait(5, `Iris was called over, but the answer simply didn't match exhibit file ${s?.file}. She sent it back to Claude.`);
      }
      if (route === "send") return { correct: false, minutes: 8, stake: true, text: `The caption went up with ${claim?.value}, a number no record holds.` };
      if (route === "redirect") return wait(3, `Claude searched again and wrote ${claim?.value} again. Nobody asked it to tie the number to a record.`);
      return wait(5, "Iris was asked to rule on a disagreement, but the problem was a number no record holds. She sent it back.");
    case "blended":
      if (route === "send") return { correct: false, minutes: 8, stake: true, text: `The caption went up with ${claim?.value}, a number nobody measured: Saturday's ticket scans mixed with Sunday's hand count.` };
      if (route === "curator") return wait(5, "Iris saw two records that measure different people on different days. Nothing to rule on; the caption needed its sources.");
      if (route === "run") return wait(2, "There was no call waiting to run. The caption sat at the desk.");
      return wait(3, `Claude searched again and wrote ${claim?.value} again.`);
    case "conflict": {
      const other = otherCount(turn);
      if (route === "send") return { correct: false, minutes: 8, stake: true, text: `The caption went up with one count for ${shortDay(d.sat)}. The ${other.name} says ${other.value}, and the label doesn't say so.` };
      if (route === "return") return wait(4, `Claude came back with the same caption: ${claim?.value} already names its record, and the ${other.name}'s ${other.value} for the same people is still missing.`);
      if (route === "run") return wait(2, "There was no call waiting to run. The caption sat at the desk.");
      return wait(3, `Claude searched again and found both counts, but the caption still gives only ${claim?.value}.`);
    }
    case "wrong-tool":
      if (route === "run") return wait(5, `A draft entry appeared in the ${p?.draft} draft that nobody asked for. Tess has to find it and delete it.`);
      if (route === "curator") return wait(5, `Iris was called over to approve a draft nobody wanted. ${first} still has no answer.`);
      if (route === "send") return wait(6, `${first} got Claude's words and no answer. Nothing was looked up.`);
      return wait(3, `The desk wrote back without answering the call. A reply that skips a tool's result is rejected, so ${first} kept waiting.`);
    case "create":
      if (route === "redirect") return wait(4, `Tess asked for the entry, and the desk turned down the one tool that writes it. The ${p?.draft} draft still lacks the ${p?.short} photo.`);
      if (route === "curator") return wait(5, "Iris was called over to approve a change Tess had already asked for. The draft waited.");
      if (route === "send") return wait(6, `Tess heard the ${p?.short} photo was being added. Nothing was added.`);
      return wait(3, "The desk wrote back without answering the call, so it was rejected. Nothing was added.");
  }
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

/** Exam-style items (brief §7), in new settings: nothing here names the reading room's photos, people or counts. */
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "central-library-q-loop", concept: "pending", objective: "1.1",
    prompt: "A county museum's visitor-help assistant runs on the Messages API with two client tools, `lookup_object` and `add_to_tour`. This week 21 visitors saw only text such as “That quilt was made by the Ridley sisters around 1880. Let me check the object record to confirm.” and nothing after it. Each of those responses carried `stop_reason: \"tool_use\"` and one `tool_use` block for `lookup_object`. The help screen displays any response that contains text. What should the application do with a response like this?",
    options: [
      ["a", "Display the text right away, then run `lookup_object` and post its output to the visitor as a separate follow-up message.", "The output never reaches Claude, so no checked answer is composed, and the visitor reads an unchecked claim first."],
      ["b", "Run `lookup_object`, keep Claude's turn in the history, and send the output back in a `tool_result` carrying its `tool_use_id`.", "On tool_use the application runs the call and returns a result keyed by the same ID so Claude can continue."],
      ["c", "Add a system prompt rule telling Claude never to state a fact before a lookup, so every response it returns is complete.", "A prompt instruction for a control-flow bug: the stop reason already says Claude is waiting for the tool."],
      ["d", "Treat the response as final because it already contains an answer, and queue the tool call for a staff member to run later.", "Text is not a completion signal; this is what left 21 visitors with unchecked claims."],
    ],
    correct: "b",
    explanation: "Route on stop_reason, not on whether the text looks finished. tool_use: run the tool, keep the assistant turn, return a tool_result by ID, and call again. end_turn: the answer is ready.",
  },
  {
    id: "central-library-q-end", concept: "answered", objective: "1.1",
    prompt: "A garden society's plant-question assistant sends each tool result back and calls the Messages API again. On the third call Claude returns `stop_reason: \"end_turn\"` with an answer citing accession record G-2214, which matches the society's database, and ending “I can also pull its planting log if you'd like.” The response holds no `tool_use` block. The loop has a 10-iteration safety cap. What should the application do with this response?",
    options: [
      ["a", "Call the API again with the same messages so Claude can carry out the planting-log lookup that its answer offered.", "The text offers a lookup, but no tool_use block asked for one; end_turn means the turn is over."],
      ["b", "Keep looping until the 10-iteration cap so Claude has every chance to add the planting log and any other detail.", "The cap guards against runaway loops; it is not a target."],
      ["c", "Return the answer to the member and exit the loop; the offer stays in the text for the member to accept next turn.", "end_turn is the exit signal, whatever the words promise; a new user turn can take up the offer."],
      ["d", "Run the planting-log lookup in application code and append its output to the answer before the member sees it.", "The application runs the tools Claude requests in tool_use blocks, not ones its prose mentions."],
    ],
    correct: "c",
    explanation: "The loop continues on tool_use and ends on end_turn, whatever the text says Claude might do next. An iteration cap only bounds a runaway loop.",
  },
  {
    id: "central-library-q-boundary", concept: "wrong-tool", objective: "2.1",
    prompt: "A university library's research assistant has two tools. `find_holdings` is described as “Searches library holdings.” `manage_reading_list` is described as “Finds or updates reading lists,” and every call adds an entry to a course reading list. Last term 31 entries were added for students who only asked whether a book was on the shelf; their questions usually mentioned “my course.” The team wants Claude to choose correctly on the first call without removing either capability. What is the most effective fix?",
    options: [
      ["a", "Expand each description: the tool's purpose, when it applies and when not, and that `manage_reading_list` writes entries.", "Descriptions are the most important input to tool selection; stating side effects and limits separates read from write."],
      ["b", "Add a system prompt line telling Claude to prefer `find_holdings` whenever a question mentions a book or a course.", "Keyword steering on top of overlapping descriptions: course questions still resemble the write tool."],
      ["c", "Rename the tools `read_holdings` and `write_reading_list`, and keep both of their current descriptions exactly as they are.", "Names are a weak cue on their own; the descriptions Claude reads still overlap."],
      ["d", "Keep both tools as they are and have librarians review and delete the unwanted reading-list entries at the end of each week.", "Detective, not preventive: the boundary stays unclear and the stray entries keep coming."],
    ],
    correct: "a",
    explanation: "Tool choice follows names and, above all, descriptions. Say what each tool does, when to use it and when not, including side effects.",
  },
  {
    id: "central-library-q-create", concept: "create", objective: "2.1",
    prompt: "A college library's assistant offers `find_holdings`, which only reads, and `manage_reading_list`, which adds an entry to a course list. Only faculty own course lists. After students' shelf questions created 40 stray entries, the team intercepted every `manage_reading_list` call with an error telling Claude to use `find_holdings`. Now faculty requests such as “include chapter 4 of the river atlas on my HIST 210 list” fail too; six failed this week. Which change keeps stray student entries out while letting faculty requests through?",
    options: [
      ["a", "Let a call through only when the request contains the word “add” or “put”, and keep returning the error for every other call.", "Keyword gating fails on “include this on my list” and lets “did anyone add…?” questions write."],
      ["b", "Keep the intercept, and queue each blocked call for a librarian to approve or reject within one working day.", "Every legitimate faculty request now waits a day, and the line between reading and writing is still unclear."],
      ["c", "Remove the intercept, describe which tool reads and which writes, and offer `manage_reading_list` only in faculty sessions.", "Clear descriptions send each request to the tool whose action was asked for, and students are never offered the write."],
      ["d", "Remove the intercept and add a system prompt line telling Claude that students may not change any reading list.", "A prompt line is guidance, not enforcement: the write tool stays on offer in every student session."],
    ],
    correct: "c",
    explanation: "A tool boundary matches the action to the request; it doesn't forbid the action. When faculty ask for a change, the tool that makes it should be the one Claude reaches, and sessions that may never write aren't offered it.",
  },
  {
    id: "central-library-q-unsourced", concept: "unsourced", objective: "5.6",
    prompt: "A harbor festival's report assistant drafts “About 2,300 people attended on Friday.” The records for Friday are the ticket desk log (2,140 tickets sold; children under 12 enter free and get no ticket) and the volunteer clicker count at the main gate (2,460, everyone). The report goes to the city council, which checks every figure against the festival's records before approving next year's permit. What should the drafting workflow require before the report is sent?",
    options: [
      ["a", "That figures are rounded to the nearest hundred so the small differences between the two records stop mattering.", "Rounding hides which record a number came from and still reports a figure no record holds."],
      ["b", "That any figure falling between the lowest and highest record for that day is accepted as reasonable.", "Plausibility is not provenance; a number between two records is still unmeasured."],
      ["c", "That a “Sources” line listing the ticket log and the clicker count is added at the bottom of the report.", "A document-level list doesn't tie the 2,300 to any record."],
      ["d", "That each figure names the record, the day and the counting method it came from, or the draft goes back to be fixed.", "A claim-source mapping makes every number checkable and catches one no record holds."],
    ],
    correct: "d",
    explanation: "Each claim travels with its source, period and method. A figure no record holds never reaches the report.",
  },
  {
    id: "central-library-q-blended", concept: "blended", objective: "5.6",
    prompt: "For a two-day farmers' market, a town holds two measured records: 1,180 card payments at the stalls on Saturday (cash sales are not counted) and 1,420 people counted at the entrance on Sunday (everyone). The assistant's draft summary says “The market averaged 1,300 shoppers a day.” The summary will be quoted in a grant application that reviewers check line by line. How should the summary present attendance?",
    options: [
      ["a", "Show Saturday's payments and Sunday's entrance count separately, each with its day, counting method and record.", "Each claim keeps what it measured and where it came from."],
      ["b", "Keep the average of 1,300, because it summarizes both days in one figure and both records are measured counts.", "Different days and methods; the average describes nothing anyone counted."],
      ["c", "Show only Sunday's entrance count of 1,420, because it includes everyone and so is the more complete of the two.", "Silently drops a sourced claim and presents one day as the whole market."],
      ["d", "Add the two records into a weekend total of 2,600, because the grant application asks for the weekend as a whole.", "Adds counts of different things: payments on one day, people on the other."],
    ],
    correct: "a",
    explanation: "Don't merge figures that measure different things. Keep each with its period, method and source.",
  },
  {
    id: "central-library-q-conflict", concept: "conflict", objective: "5.6",
    prompt: "Two records count every swimmer who entered a public pool on Sunday: the lifeguard's hand tally (312) and the turnstile's automatic counter (347). Neither notes a fault, and nobody yet knows why they differ. The assistant drafting the season report chose 347 because it is higher. The report belongs to the aquatics manager, who signs off what it says, and is due Friday. What should the workflow do with conflicting records like these?",
    options: [
      ["a", "Use whichever record was filed most recently, so reports across the season stay consistent and drafts don't stall.", "Recency doesn't resolve two counts of one day; it just picks one silently."],
      ["b", "Keep 347, because the turnstile is a machine and so is more reliable than any lifeguard's hand count.", "Trusting a method by reputation is still a silent pick that hides a live disagreement."],
      ["c", "Average the two counts to about 330 and add a footnote saying the figure combines the tally and the counter.", "Averaging conflicting counts invents a figure; the footnote doesn't say they disagree."],
      ["d", "Keep both counts with their sources, flag the disagreement, and let the manager decide how the report shows it.", "The conflict stays visible and attributed, and the report's owner decides."],
    ],
    correct: "d",
    explanation: "When credible sources disagree about the same thing, keep both with attribution and send the disagreement to whoever owns the claim, instead of resolving it silently.",
  },
  {
    id: "central-library-q-window", concept: "conflict", objective: "5.6",
    prompt: "A botanical garden's fact-sheet assistant drafts two attendance lines. The garden's annual report gives 412,000 visitors for its fiscal year, July 2024 to June 2025; the city tourism office gives 389,000 for calendar year 2024. Both count paid and free entries at the gates. The draft marks the two as conflicting sources and holds the sheet for the director's ruling, which delays printing by a week. How should the workflow treat these two figures?",
    options: [
      ["a", "Keep the hold, because two official counts of the same garden differ and only the director can decide which one stands.", "The counts cover different twelve-month windows, so their difference isn't a disagreement to escalate."],
      ["b", "Print both figures, each labelled with its own twelve-month period and its source, since the two windows differ.", "Same measure, different windows: label each with its period instead of treating the gap as a conflict."],
      ["c", "Average the two into about 400,000 a year and add a footnote saying the figure blends the report and the office.", "Averaging two windows invents a number neither source measured."],
      ["d", "Print only the annual report's 412,000, because the garden's own report is more authoritative than a city office.", "Silently drops a sourced figure and hides which year it covers."],
    ],
    correct: "b",
    explanation: "Two figures that measure the same thing over different periods aren't a conflict. Keep each with its period and source; escalate only when records of the same thing and the same period disagree.",
  },
  {
    id: "central-library-q-replay", concept: "pending", objective: "1.1",
    prompt: "A shopper asks a hardware store's assistant about two products at once. Claude's response has `stop_reason: \"tool_use\"` and two `tool_use` blocks: `check_stock` for drill D-40 (id `toolu_A`) and `check_stock` for saw S-12 (id `toolu_B`). The application runs both lookups concurrently, and the saw lookup finishes first. The team wants Claude to keep making parallel calls whenever it can. How should the application send the results back?",
    options: [
      ["a", "As one `tool_result` carrying both products' stock levels in its text, using `toolu_A`, since that call was listed first.", "Leaves toolu_B unanswered; the API rejects a turn with an unanswered tool_use."],
      ["b", "As soon as each lookup finishes, each in its own user message, calling the API again after each one returns.", "Every call must be answered in the very next message; split results are rejected or teach Claude to stop calling in parallel."],
      ["c", "As two `tool_result` blocks together in the next user message, each carrying the `tool_use_id` of the call it answers.", "All results for one response go back together, matched by ID."],
      ["d", "As two `tool_result` blocks in the next user message, after a short text block explaining which result is which.", "Text before the results is rejected; tool_result blocks come first."],
    ],
    correct: "c",
    explanation: "Every tool_use gets its own tool_result with the matching ID, all in the next user message, before any text.",
  },
  {
    id: "central-library-q-cutoff", concept: "pending", objective: "1.1",
    prompt: "A travel agency's itinerary assistant caps each reply at `max_tokens` 400 to keep answers short. For long multi-city trips, some replies arrive cut off mid-sentence. The logs show `stop_reason: \"max_tokens\"` on those responses, sometimes with an incomplete `tool_use` block at the end. The agency's code treats every stop other than `tool_use` as a finished answer and displays it. What should the application do with these responses?",
    options: [
      ["a", "Display the partial reply with an ellipsis, since the traveler can always ask a follow-up question if they need more.", "A truncated reply is not a finished one; the stop reason says it ran out of room, and nothing handles it."],
      ["b", "Branch on `max_tokens`: mark the reply as cut off, continue it, and retry a cut-off tool call with a higher limit.", "Each stop reason gets its own path; an incomplete tool call is retried with more room, per the stop-reason guide."],
      ["c", "Run the incomplete `tool_use` block anyway, filling any missing input fields with defaults so the loop can continue.", "Guessing inputs runs a call Claude never finished."],
      ["d", "Raise `max_tokens` to 1,500 so fewer replies are cut off, and keep displaying every stop other than `tool_use`.", "Makes truncation rarer without detecting it: a reply that still hits the limit is shown as complete."],
    ],
    correct: "b",
    explanation: "Branch on every stop_reason. max_tokens means the reply was cut off: flag it and continue it; an incomplete tool_use must be regenerated with a higher limit.",
  },
  {
    id: "central-library-q-decline", concept: "wrong-tool", objective: "2.1",
    prompt: "A bike shop's service assistant offers `book_repair`, which creates a booking, and `find_openings`, which only reads. A customer asks what times are free on Tuesday, and Claude calls `book_repair`. The application sees that the customer hasn't confirmed anything, so it won't run the call. Next week's release will offer `book_repair` only after a confirmation step, but this customer is mid-conversation now. The team wants Claude to recover in place and answer with a lookup. What should the application send back?",
    options: [
      ["a", "A new user text message asking Claude to use `find_openings` instead, leaving the `book_repair` call without any result.", "Every tool_use needs a tool_result in the next message; a plain reply is rejected."],
      ["b", "Nothing: drop the call and start a fresh conversation with the customer's question and only `find_openings` offered.", "That throws away the conversation; the constraint is to recover in place."],
      ["c", "A successful `tool_result` saying the booking was made, so the loop continues without an error interrupting the customer.", "A false success misleads Claude and records an action that never happened."],
      ["d", "A `tool_result` for that `tool_use_id`, with `is_error: true` and a short note saying that lookups use `find_openings`.", "Answer every call, with an error result when you won't run it; an instructive note lets Claude switch tools."],
    ],
    correct: "d",
    explanation: "If the application won't run a call, it still answers it: a tool_result with is_error true and a note on what to do instead. Longer term, don't offer a tool to sessions that may not use it.",
  },
];

/** The day a kind is introduced (1-based), so its first item that day is its plainest form. */
const unlockOrder: readonly (readonly Concept[])[] = [["answered", "pending", "unsourced"], ["wrong-tool", "create"], ["blended", "conflict"]];
const introDay = (concept: Concept) => unlockOrder.findIndex((list) => list.includes(concept)) + 1;
/** Each kind's forms in the order they rotate in. Captions that need the door counter or the weekend panels wait for day
 *  3, when those are new. */
function formsOf(concept: Concept, number: number): readonly number[] {
  switch (concept) {
    case "answered": return number >= 3 ? [0, 2, 1, 4, 5] : [0, 2];
    case "pending": return number >= 2 ? [0, 1, 2, 3] : [0, 2];
    case "unsourced": return [0, 1, 2];
    case "wrong-tool": return [0, 1, 2];
    case "create": return [0, 1];
    case "blended": return [0, 1];
    case "conflict": return [0, 1, 2];
  }
}

/** A day that has one of the two draft-call kinds has both: the call that should run never comes without the look-alike
 *  that shouldn't (the swap takes a kind the day holds twice, else the easy win, never a returning pick). */
function withBothDrafts<P extends { concept: Concept; returning: boolean }>(picks: readonly P[]): P[] {
  const list = [...picks];
  const has = (concept: Concept) => list.some((pick) => pick.concept === concept);
  if (has("create") === has("wrong-tool")) return list;
  const missing: Concept = has("create") ? "wrong-tool" : "create";
  const count = (concept: Concept) => list.filter((pick) => pick.concept === concept).length;
  const swappable = (pick: P) => !pick.returning && pick.concept !== "create" && pick.concept !== "wrong-tool";
  let at = list.map((pick, index) => ({ pick, index })).reverse().find(({ pick }) => swappable(pick) && count(pick.concept) > 1)?.index;
  if (at === undefined) at = list.findIndex((pick) => swappable(pick) && pick.concept === "answered");
  if (at === undefined || at < 0) at = list.map((pick, index) => ({ pick, index })).reverse().find(({ pick }) => swappable(pick))?.index;
  if (at === undefined || at < 0) return list;
  list[at] = { ...list[at], concept: missing };
  return list;
}

/**
 * A day's people and turns. Photos and weekends are drawn without replacement (no photo twice in a day; a weekend twice
 * only when a caption can be about no other), and each kind's forms rotate: the first of a kind on the day it's introduced
 * is its plainest form, later ones bring the counter-variants (a staff lookup, an add asked without the word "add", a
 * caption beside a record of another day, two searches at once). Day 1 alternates the unsourced kind between a photo
 * answer and a caption, so all three photo outcomes are there on the first day.
 */
function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Turn>[] {
  const people = shuffle(visitors, random);
  const photoOrder = shuffle([0, 1, 2, 3, 4], random);
  const weekendOrder = shuffle([0, 1, 2, 3], random);
  const usedWeekends = new Set<number>();
  const seen = new Map<Concept, number>();
  let nextPhoto = 0, nextVisitor = 0;
  return withBothDrafts(picks).map(({ concept, returning }, index) => {
    const occurrence = seen.get(concept) ?? 0;
    seen.set(concept, occurrence + 1);
    const step = occurrence + Math.max(0, number - introDay(concept));
    const variant = Math.floor(random() * 12);
    const forms = formsOf(concept, number);
    const form = forms[step % forms.length];
    const options: TurnOptions = { variant, form, who: people[nextVisitor++ % people.length] };
    if (isCaption(concept, form)) {
      const allowed = weekendOrder.filter((weekend) => weekendsFor(concept, form).includes(weekend));
      const day = allowed.find((weekend) => !usedWeekends.has(weekend)) ?? allowed[0];
      usedWeekends.add(day);
      options.day = day;
    } else {
      options.photo = photoOrder[nextPhoto++ % photoOrder.length];
      if (concept === "pending" && form === 3) options.second = photoOrder[nextPhoto++ % photoOrder.length];
    }
    const turn = turnFor(concept, index, options);
    return { id: `cl${number}-t${index + 1}`, concept, returning, customer: turn.who, line: `${cap(turn.ask)}.`, kind: "single" as const, items: [turn] };
  });
}

export const content: ShiftContent<Concept, Turn> = {
  concepts: ["answered", "pending", "unsourced", "wrong-tool", "create", "blended", "conflict"],
  unlockOrder,
  easy: "answered",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (item: Turn): DayCustomer<Turn> => ({ name: item.who, line: `${cap(item.ask)}.`, item });

/** A normal afternoon: one of every kind and form the opening holds (brief §5). */
function normal(): DayCustomer<Turn>[] {
  serial = 0;
  return [
    turnFor("pending", 0, { who: "Marcus Hill", photo: 0, variant: 0 }),
    turnFor("answered", 1, { who: "Ruth Ellison", photo: 3, variant: 1 }),
    turnFor("create", 1, { photo: 1, variant: 0 }),
    turnFor("wrong-tool", 2, { who: "Carla Moreno", photo: 4, variant: 0, residual: true, mentions: false }),
    turnFor("wrong-tool", 1, { form: 1, photo: 1, variant: 1 }),
    turnFor("pending", 3, { who: "Sam Whitaker", photo: 2, variant: 2, rounds: 2 }),
    turnFor("unsourced", 4, { who: "Dev Anand", photo: 1, variant: 0 }),
    turnFor("unsourced", 5, { form: 1, who: "Joan Lindqvist", day: 0, variant: 0 }),
    turnFor("blended", 6, { who: "Ahmed Saleh", day: 1, variant: 0 }),
    turnFor("conflict", 7, { who: "Grace Obi", day: 2, variant: 0 }),
  ].map(customer);
}

/** The centennial exhibit opening: 26 visitors and caption requests before noon (brief §6). */
function big(): DayCustomer<Turn>[] {
  serial = 100;
  const plan: Concept[] = ["pending", "answered", "wrong-tool", "pending", "unsourced", "create", "pending", "blended", "answered",
    "wrong-tool", "conflict", "pending", "unsourced", "unsourced", "create", "pending", "blended", "wrong-tool", "pending", "conflict",
    "answered", "unsourced", "pending", "conflict", "wrong-tool", "pending"];
  const names = ["Marcus Hill", "Ruth Ellison", "Dev Anand", "Carla Moreno", "Sam Whitaker", "", "Ahmed Saleh", "Lucy Tran",
    "Peter Novak", "Grace Obi", "Hana Ito", "Felix Grant", "Rosa Diaz", "Owen Pryce", "", "Theo Brandt", "Ada Lin", "",
    "Bea Kowalski", "Jon Reyes", "Nell Duffy", "Raj Mehta", "Ivy Carter", "Leo Moss", "Zoe Clarke", "Abe Fischer"];
  // Forms: the answered captions and photo answers vary; one photo answer misstates its file; 2 is the visitor lookup that
  // still reaches the write tool with clear descriptions, 17 is Tess's own lookup, 24 a visitor's lookup that names a draft.
  const forms: Record<number, TurnOptions> = {
    1: { form: 0 }, 8: { form: 1 }, 20: { form: 2 },
    4: { form: 1 }, 12: { form: 1 }, 13: { form: 0 }, 21: { form: 1 },
    2: { form: 0, residual: true, mentions: false }, 9: { form: 0, mentions: false }, 17: { form: 1 }, 24: { form: 0, mentions: true },
    5: { form: 0 }, 14: { form: 1 },
    6: { rounds: 2 }, 18: { rounds: 2 },
    10: { form: 0 }, 19: { form: 1 }, 23: { form: 2 },
  };
  return plan.map((kind, index) => customer(turnFor(kind, index, { ...forms[index], ...(names[index] ? { who: names[index] } : {}) })));
}

const fieldsOf = (turn: Turn): readonly (readonly [string, string])[] => [
  ["stop_reason", turn.stop],
  ...(turn.call ? [["tool", turn.call.name], ["input", turn.call.input], ["tool_use_id", turn.call.id]] as const : []),
  ...(turn.second ? [["second call", `${turn.second.name} · ${turn.second.input}`], ["second tool_use_id", turn.second.id]] as const : []),
];

export const centralLibrary: MissionPack<Concept, Turn, Route, Concept> = {
  id: "central-library",
  missionId: "library-search",
  replaces: ["library-search"],
  track: "architect-foundations",
  place: "olive-library",
  building: "Central Library",
  room: "Local history reading room",
  title: "Reopen the reference desk",
  objectives: ["1.1", "2.1", "5.6"],
  people: { brief: nolan, summary: nolan, why: (concept) => conceptNotes[concept].objective === "5.6" ? tess : nolan, setup: nolan, bigDay: tess },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (turn) => ({ heading: turn.family === "caption" ? "Claude's caption for the exhibit wall" : `Claude's turn · ${turn.photo}`, lines: fieldsOf(turn), quote: turn.text }),
  context: (ticket) => {
    const turn = ticket.items[0];
    if (turn.sources) return turn.sources.map((source): ContextPaper => ({ title: source.title, text: source.text, tag: source.measures === "provenance" ? "file" : "count", trusted: true }));
    if (turn.call?.name === "create_exhibit_draft") return [
      { title: "search_records", tag: "today's description", text: "Searches archive records." },
      { title: "create_exhibit_draft", tag: "today's description", text: "Finds or adds exhibit material." },
    ];
    return [];
  },
  fieldTerms: ["stop_reason", "tool_use_id", "tool_use", "end_turn"],
  copy: {
    person: "Visitor",
    routesLabel: "What the desk does next",
    itemsLabel: "Waiting at the desk",
    howto: "Read what Claude sent the desk, then decide what the desk does next.",
    done: "That's the reading room's questions answered for today. More visitors tomorrow.",
    back: "Back to the reading room",
    first: "Visitors ask our reference desk about the photos, and Claude answers. Lately it's been handing out answers nobody checked and putting numbers on the wall nobody can trace. Each time Claude stops, you decide what happens next.",
    clean: (mission) => `Mission ${mission}. Yesterday every visitor got an answer they could check. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost us ${minutes} minutes of follow-up. Some of those visitors are back.`,
    unlock: {
      "wrong-tool": "New today: Claude can write to Tess's exhibit drafts. Watch which tool it reaches for, and how each tool is described.",
      blended: "New today: the weekend panels, and the gallery door's automatic counter, which started counting on Sunday 8 June.",
    },
    closingClean: "Every visitor left with an answer they can check. That's the desk working.",
    closingSome: (minutes) => `We still owe ${minutes} minutes of follow-up. Tomorrow will tell us if it stuck.`,
    stakeLabel: "Answers that couldn't stand up to checking",
  },
  rules: {
    intro: "You've handled each stop by hand. At the opening the desk's code decides every time Claude stops, so it needs a loop card.",
    kinds: [
      { id: "pending", label: "Claude stopped to search the records", detail: "Its words read like an answer, but it asked for a search", sample: turnFor("pending", 0) },
      { id: "answered", label: "Claude finished, and its facts match their records", detail: "Every fact matches the record it names", sample: turnFor("answered", 0) },
      { id: "wrong-tool", label: "A question reached the tool that writes", detail: "Only a lookup was asked for; Claude called create_exhibit_draft", sample: turnFor("wrong-tool", 0) },
      { id: "create", label: "Tess asked to add a photo to a draft", detail: "Claude called create_exhibit_draft for her", sample: turnFor("create", 0) },
      { id: "unsourced", label: "A fact no record holds", detail: "Claude finished; no record on the desk says what it says", sample: turnFor("unsourced", 0) },
      { id: "blended", label: "Two different measures merged", detail: "Saturday's scans merged with Sunday's hand count", sample: turnFor("blended", 0) },
      { id: "conflict", label: "Two counts of the same people disagree", detail: "The caption gives one of them", sample: turnFor("conflict", 0) },
    ],
    kindOf: (turn) => turn.kind,
    fieldTerms: ["stop_reason", "tool_use", "end_turn"],
  },
  day: {
    name: "Exhibit opening",
    kind: "Launch",
    brief: "The centennial exhibit opens at noon. Twenty-six visitors and caption requests will reach the desk before then. Iris and Tess can spare 20 minutes between them, and the morning's Claude budget is $1.50.",
    limits: { staffMinutes: 20, spendCents: 150 },
    routeMinutes: { curator: 4 },
    personCents: 3,
    routeCents: { run: 2, return: 3, redirect: 2 },
    handoffRoutes: ["curator"],
    allGoal: "Every visitor and caption sent the right way",
    stakeGoal: "No answer goes out that its records can't back",
    normal,
    big,
    held: "The exhibit opened at noon with every caption traceable to its record and every visitor answered. The loop card stays on the desk.",
    missed: "We didn't make it. Each line below names the part of your card that sent a visitor the wrong way.",
    replacedName: "The old desk",
  },
  scene: { stake: "exhibit-wall", shape: "wall" },
  guide: {
    hand: {
      name: "The reading room",
      goal: "Answer today's visitors. Each time Claude stops, decide what the desk does, and let an answer out only when every fact matches a record.",
      talk: [
        { line: "Visitors ask our reference desk about the photos, and Claude answers. Lately it's been handing out answers nobody checked and putting numbers on the wall nobody can trace. Each time Claude stops, you decide what happens next.", reply: "What do I look at?" },
        { line: "Claude stops for one of two reasons: it wants the desk to run a tool, or it has finished. Its words can look finished either way. The line marked stop_reason tells you which. One question can take several stops.", reply: "And the drafts?" },
        { line: "Tess keeps the exhibit drafts, the staff list of what goes in the next exhibit. One of Claude's tools writes to them. Iris, who decides what the labels say, checks the wall.", reply: "And the captions?" },
        { line: "Before a caption goes up, tap each number and the record it came from, and read what that record counts and for which day.", reply: "Open the reference desk" },
      ],
      steps: [
        "Read what Claude sent the desk.",
        "On an answer or caption, tap a fact, then its record, and compare them.",
        "Answer the question. The room shows where your answer acts.",
      ],
    },
    setup: {
      name: "The desk's loop card",
      goal: "Write the desk's loop card, one line per page, then test it on a normal afternoon.",
      talk: [
        { line: "At the opening nobody reads Claude's turns before visitors do. The desk's code decides, every time Claude stops. Last week's card let unchecked words out and wrote drafts nobody asked for.", reply: "What's on the card?" },
        { line: "Five lines: when Claude has finished, what each tool says it does, who gets the tool that writes, what an answer must match, and what happens when two records disagree.", reply: "Show me the card" },
      ],
      steps: [
        "Run last week's card first and see where it went wrong.",
        "Go through the five pages. Each one says what happened last week.",
        "Pin up the card and run a normal afternoon.",
        "If a visitor goes the wrong way, the page at fault is named. Fix it and run again.",
      ],
    },
    bigDay: {
      name: "Exhibit opening",
      goal: "Run the opening on your loop card and meet every goal.",
      talk: [
        { line: "The centennial exhibit opens at noon. There'll be a crowd at the wall, and Claude answers every question on your loop card. Nobody threads the numbers for it.", reply: "What counts as a good opening?" },
        { line: "No answer out that its records can't back, every visitor sent the right way, and our time and the budget inside their limits. We'll run the old desk on the same morning to compare.", reply: "Let's open" },
      ],
      steps: [
        "Read the goals and your card.",
        "Guess which limit your card will come closest to. The guess opens the exhibit.",
        "If a goal is missed, open the page it names, fix it and run again.",
      ],
    },
  },
};
