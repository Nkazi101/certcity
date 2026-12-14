// Jefferson Market Hall · "Repair the overnight archive import" (CCDV-F guide v1.1: 2.3 Claude API mechanics, 2.4 software
// engineering fundamentals, 5.4 cost and tokens, 6.2 engineer prompts; December 7 guide: 2.1, 2.4, 5.3, 6.2).
// Every night the market's archive goes to Claude: each stall's scan becomes one row on the archive shelves. One crate is
// one request; its label is that request's custom_id; each label names exactly one row. At night the learner decides how
// each piece of work reaches Claude: live (a Messages request) for someone waiting, on the night truck (the Message
// Batches API, half price, back within a day) for work nobody is waiting on, or fixed at the packing bench first (a label
// the truck won't take, a crate whose front doesn't match the others). In the morning the answers come back in any order
// and the importer still runs last night's rule: the third answer back goes on the third row. Each answer is filed on the
// row its label names, or held back because it isn't fit to file (a smudged vendor ID read as missing, an answer that
// says "succeeded" but stopped at max_tokens). A crate that came back with no answer goes again as it was (a server
// error, an expired request) or waits for a fix (an invalid request). Stage 2 writes the standing manifest
// (lib/missions/night-freight.ts); stage 3 is the 40-record night. Brief: research/mission-briefs/night-freight.md.
// Facts checked against platform.claude.com/docs (batch-processing, batches/create, prompt-caching, vision, errors,
// handling-stop-reasons, structured-outputs, effort) on 2026-11-29 and again for this conversion.
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import { shuffle } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "counter" | "archive" | "label" | "prefix" | "returned" | "retry" | "invalid" | "vendor-id" | "cutoff";
/** The kinds of situation the manifest decides: an item's kind is the one whose rule decides it (its concept). */
export type Kind = Concept;
export type Route = "counter" | "truck" | "repack" | "post" | "next" | "hold" | "example";
/** What an item looks like, whatever decides it: someone at the counter, a crate for tonight, an answer that came back,
 *  or a crate that came back without one. Items that look alike share a question, answers and hints. */
export type Look = "counter" | "crate" | "answer" | "failed";

/** One thing on the dock: someone at the counter or a crate going out tonight, or an answer back in the morning. */
export type Freight = {
  id: string;
  concept: Concept;
  phase: "night" | "morning";
  look: Look;
  /** The stall the order belongs to (for someone at the counter, their stall). */
  stall: string;
  /** The row this crate's answer belongs on (A-104): one per crate. Empty for someone at the counter. */
  orders: readonly string[];
  /** Someone standing at the counter, and what they say. */
  vendor?: string;
  words?: string;
  /** Someone is waiting for this answer right now: at the counter, or holding on the phone. */
  waiting?: boolean;
  /** The vendor ID box on the stall's scan: "V-17", smudged "V-▒4", or null for an empty box. */
  scanId?: string | null;
  goods?: string;
  /** The crate's label (its custom_id) as written. */
  label?: string;
  /** A label the truck won't take. */
  defect?: "slash" | "space" | "hash";
  /** How the crate is packed: the handbook in front (every crate starts the same) or the stall's sheet in front.
   *  "mark-last" is the whole crate marked for the cache (stage 2's distractor), "binder-first" the sound packing. */
  packing?: "binder-first" | "stall-first" | "mark-last";
  /** Morning: what came back. */
  result?: "succeeded" | "api_error" | "expired" | "invalid_request_error";
  stop?: "end_turn" | "max_tokens";
  /** Claude's answer as it came back (JSON, possibly cut off). */
  answer?: string;
  /** The scan photo's size in MB. */
  photo?: number;
  /** Morning: its place in the pile of answers, and the row the importer's positional rule is about to use. */
  arrival?: number;
  target?: string;
  /** What changed it, for an item that comes back after a fix. */
  after?: string;
  /** The next thing to handle once this is handled right (a fixed crate, its answer, a second night's answer). */
  next?: Freight;
  /** Which of the speaker's lines this item gets (several per look, some with a proposal). */
  voice: number;
  /** Which wording of the answers (two per look). */
  phrasing: number;
  /** Which wording of the packing fact (the same packing, said two ways). */
  wording?: number;
  /** The kind is new today: one plain line in the box says what's new. */
  fresh?: boolean;
  /** A look-alike: the kind this item resembles (its usual answer is on offer, and wrong here). By hand only. */
  twist?: Concept;
  /** The skill a look-alike practises when it isn't its deciding kind's (its ticket's concept, so a miss gets that
   *  skill's exam question): an underscore label practises the custom_id pattern though the archive rule decides it. */
  skill?: Concept;
  /** max_tokens on the request, and the tokens Claude's answer used (output_tokens), for an answer back in the morning. */
  room?: number;
  used?: number;
  /** A morning answer whose third answer is "resend it as it is" in place of the importer's row (from day 2). */
  resend?: boolean;
  /** Someone at the counter whose live request came back with an error: 529 overloaded or 429 rate limited. */
  liveError?: "overloaded" | "rate";
};

const dev: Speaker = { name: "Dev Shah", role: "Integration engineer" };
const inez: Speaker = { name: "Inez Vega", role: "Market manager" };

export const routes = [
  { id: "counter", label: "Send it live, right now", hint: "A Messages request: answered in seconds, at full price" },
  { id: "truck", label: "On tonight's truck", hint: "The Message Batches API: half price, back within a day, under its label" },
  { id: "repack", label: "Fix it at the packing bench", hint: "Change the request first: its label, its packing, or the room its answer gets" },
  { id: "post", label: "File it on the row its label names", hint: "Matched by custom_id" },
  { id: "next", label: "Let the importer file it", hint: "Rows fill in the order answers come back" },
  { id: "hold", label: "Set it aside for staff", hint: "Someone fixes the request by hand first" },
  { id: "example", label: "Add an example to the handbook", hint: "Then the request goes again" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Freight>["conceptNotes"] = {
  counter: {
    title: "Someone is waiting for this answer",
    note: "A person at the counter needs the confirmation in seconds. That's a live Messages request. Most batches finish within an hour and some take up to a day: nobody stands at a counter that long.",
    examTerm: "Live Messages API requests for latency-bound work", objective: "2.3",
  },
  archive: {
    title: "Nobody is waiting for this answer",
    note: "Nobody reads the archive before morning, so the crate rides the night truck: the Message Batches API, half the price, each answer back under the custom_id it left with. Standing at the counter doesn't make work urgent; someone waiting does.",
    examTerm: "Batch requests (Message Batches API) for independent, latency-tolerant work", objective: "2.3",
  },
  label: {
    title: "A label the truck won't take",
    note: "A custom_id is letters, digits, - and _ only, 1 to 64 long, and unique within the batch. A slash, a space or a # doesn't fit, so the crate is fixed at the bench before it rides.",
    examTerm: "custom_id pattern: letters, digits, - and _, 1–64", objective: "2.3",
  },
  prefix: {
    title: "A crate that starts differently",
    note: "Prompt caching reuses only an identical start, up to the cache mark (cache_control). The handbook goes first, the mark after it, the stall's scan last. With the stall first, no two crates start the same, none reuses the handbook, and every crate pays extra to store it again. A batch can run past the default five-minute cache, so a one-hour mark (ttl \"1h\") keeps the handbook through the night.",
    examTerm: "Prompt caching: a stable prefix before the breakpoint", objective: "5.4",
  },
  returned: {
    title: "An answer back out of order",
    note: "Batch answers come back in any order, each carrying the custom_id its request left with. File each on the row its label names, never on the row its place in the pile points to.",
    examTerm: "Match batch results by custom_id", objective: "2.3",
  },
  retry: {
    title: "A crate that came back with no answer, through no fault of its own",
    note: "A server error (api_error) or an expired request made no answer and cost nothing. The same request can usually go again as it was, under the same label. Only these ride again: an answer sent twice fills its row twice. Live, the same goes for a 529 (overloaded) or a 429 (rate limit): wait a moment, or as long as retry-after says, and try again.",
    examTerm: "Resubmit server errors and expired requests unchanged, under the same custom_id", objective: "2.4",
  },
  invalid: {
    title: "A request that fails the same way every time",
    note: "invalid_request_error means the request itself is wrong: here the photo is over the 10 MB per-image limit. Sent again unchanged it fails again, so it waits for someone to shrink the photo.",
    examTerm: "Don't resubmit invalid requests unchanged; fix the input", objective: "2.4",
  },
  "vendor-id": {
    title: "A smudged ID filed like an empty box",
    note: "Staff check the stall register for a smudged ID and phone the stall about an empty box. Claude's only example was an empty box, so it read both as missing. One example of each, side by side, shows where the line falls.",
    examTerm: "Paired few-shot examples at the decision boundary", objective: "6.2",
  },
  cutoff: {
    title: "Succeeded, but not finished",
    note: "In a batch, succeeded only means Claude made an answer. This one stopped at max_tokens: it used all 32 tokens the request allowed, so the record ends mid-word. Check stop_reason before filing, and send it again with more room.",
    examTerm: "In a batch, succeeded isn't complete: check stop_reason", objective: "2.3",
  },
};

// ---- The material on the dock ----------------------------------------------------------------------------------------

/** `full` is the stall's whole delivery list on a busy night: a record too long for the requests' 32 tokens. */
type Stall = { stall: string; id: string | null; goods: string; full?: string };
/** Market stalls and their archive scans. A stall's ID box always reads the same way. */
export const stalls = {
  clear: [
    { stall: "Dock Greens", id: "V-17", goods: "3 crates tomatoes", full: "3 crates tomatoes, 2 crates cucumbers, 4 boxes basil, 1 sack red onions, 6 trays seedlings, 2 boxes dill" },
    { stall: "Bread Lab", id: "V-08", goods: "40 loaves", full: "40 loaves, 12 sourdough rounds, 30 baguettes, 24 croissants, 8 rye tins, 2 trays focaccia, 6 brioche" },
    { stall: "Fen Farms", id: "V-22", goods: "9 trays eggs", full: "9 trays eggs, 4 tubs duck eggs, 12 jars curd, 6 smoked hams, 3 crates apples, 5 sacks feed, 2 cheeses" },
    { stall: "Salt Works", id: "V-12", goods: "20 tins sea salt", full: "20 tins sea salt, 12 jars smoked salt, 8 bags pickling salt, 6 tins pepper, 10 jars herb salt, 4 grinders" },
    { stall: "Becker Bread", id: "V-03", goods: "12 rye loaves, 6 seeded loaves, 2 dozen bagels", full: "12 rye loaves, 6 seeded loaves, 2 dozen bagels, 18 pretzels, 10 spelt loaves, 4 trays rolls, 6 stollen" },
    { stall: "Adeyemi Honey", id: "V-06", goods: "24 jars honey", full: "24 jars honey, 10 combs, 12 tins beeswax polish, 6 jars pollen, 8 bottles mead, 4 crates candles, 3 hives" },
    { stall: "Martin Produce", id: "V-05", goods: "6 crates chard", full: "6 crates chard, 4 crates kale, 10 bunches carrots, 3 sacks beets, 8 heads cabbage, 5 boxes leeks, 2 sacks swede" },
    { stall: "Pier Fish", id: "V-31", goods: "8 kg cod", full: "8 kg cod, 5 kg haddock, 12 dozen oysters, 3 kg smoked salmon, 6 kg mussels, 2 kg prawns, 4 kg hake, 1 kg crab" },
    { stall: "Bee Hive", id: "V-44", goods: "30 beeswax candles", full: "30 beeswax candles, 12 jars honey, 6 tins lip balm, 20 bars soap, 4 crates wax blocks, 9 tins polish, 5 lanterns" },
    { stall: "Lantern Bakery", id: "V-27", goods: "60 rolls", full: "60 rolls, 24 iced buns, 12 fruit loaves, 36 scones, 8 trays shortbread, 6 cakes, 14 tarts, 20 flapjacks, 3 pies" },
  ],
  blank: [
    { stall: "Hill Dairy", id: null, goods: "6 tubs yogurt" },
    { stall: "Mill Flour", id: null, goods: "4 sacks rye" },
    { stall: "Root Cellar", id: null, goods: "5 sacks potatoes" },
    { stall: "North Field Eggs", id: null, goods: "10 trays eggs" },
  ],
  smudged: [
    { stall: "Orchard Row", id: "V-▒4", goods: "2 boxes peaches" },
    { stall: "Kettle & Co", id: "V-▒▒", goods: "12 jars soup" },
    { stall: "Glass House", id: "V-▒9", goods: "8 flats herbs" },
  ],
} satisfies Record<string, readonly Stall[]>;

/** People at the counter (Jefferson Market's stallholders). */
export const counterVendors = [
  "Hana Mori", "Grace Adeyemi", "Tom Becker", "Maya Holm", "Sam Fairley", "Nora Quinn",
  "Kwame Boateng", "Bea Nowak", "Frank Doyle", "Ivy Chen", "Javier Soto", "Mina Desai",
] as const;
/** What someone at the counter says: waiting, or not. */
const waitingWords = ["“Can you confirm today's order? I'm about to leave.”", "“Could I get my order confirmed before I go? The van's outside.”"];
const noRushWords = ["“No rush. I'll read it in the morning.”", "“Whenever it's done is fine. I'll check tomorrow.”"];

export const first = (name: string) => name.split(" ")[0];
export const poss = (name: string) => name.endsWith("s") ? `${name}'` : `${name}'s`;
export const ordinal = (n: number) => ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"][n - 1] ?? `${n}th`;
const pickFrom = <T,>(list: readonly T[], pick: number) => list[((pick % list.length) + list.length) % list.length];

/** The label a crate carries (its custom_id). */
export const labelOf = (item: Freight) => item.label ?? (item.orders[0] ? `order-${item.orders[0]}` : "");
const badLabel = (order: string, defect: NonNullable<Freight["defect"]>) => defect === "slash" ? `order/${order}` : defect === "space" ? `order ${order}` : `order#${order}`;
export const rowOf = (item: Freight) => item.orders[0] ?? "";
/** max_tokens on the night's requests, and the room a cut-off request gets on its second night. */
export const room = 32;
export const moreRoom = 256;
/** Tokens a piece of Claude's text takes, at about four characters a token. */
export const tokensOf = (text: string) => Math.ceil(text.length / 4);
/** Claude's answer, as JSON: whole, or cut off where max_tokens ran out (the whole delivery list, at `room` tokens). */
function answerFor(s: Stall, status: "found" | "missing" | "unreadable", mode: "short" | "full" | "cut" = "short") {
  const id = status === "found" ? `"${s.id}"` : "null";
  const goods = mode === "short" ? s.goods : s.full ?? s.goods;
  const whole = `{"vendor_id": ${id}, "status": "${status}", "goods": "${goods}"}`;
  if (mode !== "cut") return whole;
  // Stopped where the room ran out (about four characters a token), inside a word, never at a word's end.
  let at = room * 4;
  while (at < whole.length - 1 && (/[\s,]/.test(whole[at - 1]) || /[\s,]/.test(whole[at]))) at += 1;
  return whole.slice(0, at);
}

let serial = 0;
const freightId = () => `F-${(++serial).toString().padStart(3, "0")}`;

/** Where an item sits in its day: the row it belongs on, and (morning) where it came back in the pile and the row the
 *  importer's positional rule points at (never its own). */
export type Place = { row: string; arrival?: number; target?: string };
/** A place by hand when no day assigns one: rows at odd offsets from A-101, targets at even ones, so they never meet. */
function placeFor(pick: number): Place {
  const own = 101 + 2 * (((pick % 6) + 6) % 6);
  const arrival = 2 + 2 * (((pick % 3) + 3) % 3);
  return { row: `A-${own}`, arrival, target: `A-${100 + arrival}` };
}

type Base = { voice: number; phrasing: number; fresh?: boolean; resend?: boolean };

/** Someone at the counter: waiting for the confirmation, or (an archive item) happy to read it tomorrow. */
function atCounter(concept: "counter" | "archive", vendor: string, words: number, base: Base): Freight {
  const waiting = concept === "counter";
  const { resend: _resend, ...rest } = base;
  return { id: freightId(), concept, phase: "night", look: "counter", stall: "Counter", orders: [], vendor, waiting,
    words: pickFrom(waiting ? waitingWords : noRushWords, words), ...rest };
}

/** A crate for tonight's truck. `waiting` marks a stall holding on the phone for the answer (a counter item). */
function crate(concept: "counter" | "archive" | "label" | "prefix", s: Stall, place: Place, base: Base,
  extra: Partial<Pick<Freight, "label" | "defect" | "packing" | "wording" | "waiting" | "next" | "after">> = {}): Freight {
  const { resend: _resend, ...rest } = base;
  return { id: freightId(), concept, phase: "night", look: "crate", stall: s.stall, orders: [place.row], scanId: s.id, goods: s.goods,
    packing: "binder-first", wording: 0, ...rest, ...extra };
}

/** An answer (or a failed crate) back in the morning, by what came back. */
function back(concept: Concept, s: Stall, place: Place, base: Base, extra: Partial<Freight> = {}): Freight {
  const common = { id: freightId(), concept, phase: "morning" as const, stall: s.stall, orders: [place.row], scanId: s.id, goods: s.goods,
    arrival: place.arrival ?? 2, target: place.target ?? "A-102", ...base };
  const answer = (text: string, stop: "end_turn" | "max_tokens", limit = room) =>
    ({ look: "answer" as const, result: "succeeded" as const, stop, answer: text, room: limit, used: stop === "max_tokens" ? limit : tokensOf(text) });
  const again = (after: string, status: "found" | "missing" | "unreadable" = s.id === null ? "missing" : "found", mode: "short" | "full" = "short", limit = room): Freight =>
    ({ ...common, id: freightId(), concept: "returned", ...answer(answerFor(s, status, mode), "end_turn", limit), after, voice: base.voice + 1 });
  switch (concept) {
    case "returned": return { ...common, ...answer(answerFor(s, s.id === null ? "missing" : "found"), "end_turn"), ...extra };
    case "vendor-id": return { ...common, ...answer(answerFor(s, "missing"), "end_turn"),
      next: again("a new example in the handbook", "unreadable"), ...extra };
    case "cutoff": return { ...common, ...answer(answerFor(s, "found", "cut"), "max_tokens"),
      next: again(`a second night with max_tokens ${moreRoom}`, "found", "full", moreRoom), ...extra };
    case "retry": return { ...common, look: "failed", result: extra.result ?? "api_error", photo: extra.photo ?? 1.4, next: again("a second night"), ...extra };
    case "invalid": return { ...common, look: "failed", result: "invalid_request_error", photo: extra.photo ?? 14.2, ...extra };
    default: throw new Error(`${concept} doesn't come back in the morning`);
  }
}

/** How many ways each kind comes (the plain one first; the rest are by hand only, from day 2). */
export const variantCount: Record<Concept, number> = { counter: 5, archive: 4, label: 3, prefix: 2, returned: 3, retry: 3, invalid: 2, "vendor-id": 3, cutoff: 2 };
/** The variants a kind's first day uses: its plain ones (a twist comes once the kind has been met). */
export const plainVariants: Record<Concept, readonly number[]> = { counter: [0, 1], archive: [0], label: [0, 1, 2], prefix: [0, 1], returned: [0], retry: [0, 1], invalid: [0, 1], "vendor-id": [0, 1, 2], cutoff: [0, 1] };
/** The kind a variant looks like (its look-alike), so a day holds it back until that kind has been met. */
export const lookAlikeOf = (concept: Concept, variant: number): Concept | null => ({
  counter: { 2: "archive", 3: "retry", 4: "retry" }, archive: { 1: "label", 2: "prefix", 3: "counter" },
  returned: { 1: "vendor-id", 2: "cutoff" }, retry: { 2: "invalid" },
} as Partial<Record<Concept, Record<number, Concept>>>)[concept]?.[variant] ?? null;

/**
 * One item of a kind by hand. `pick` chooses the stall and the person; `variant` which way it comes:
 *   counter: 0, 1 someone waiting at the counter; 2 a crate whose stall is holding on the phone for it (live is right);
 *     3, 4 someone waiting whose live request came back 529 overloaded or 429 rate limited (try live again: practises retry).
 *   archive: 0 a plain crate; 1 a label with an underscore (legal: the familiar fix is wrong; practises the label rule);
 *     2 the same sound packing worded stall-first (practises packing); 3 someone at the counter who says there's no rush.
 *   label: a slash, a space or a #.   prefix: the stall's sheet in front, said two ways.
 *   returned: 0 an ID found; 1 an empty box, read as missing (right: no example needed; practises examples); 2 a long,
 *     complete answer (practises stop_reason).
 *   retry: 0 a server error; 1 expired; 2 a server error on a big (but legal) photo (practises invalid requests).
 *   invalid: two oversized photos.   vendor-id: three smudged IDs read as missing.   cutoff: two answers cut off at max_tokens.
 */
export function freightFor(concept: Concept, pick: number, variant = pick % variantCount[concept], place: Place = placeFor(pick), base?: Partial<Base>): Freight {
  const b: Base = { voice: base?.voice ?? pick, phrasing: base?.phrasing ?? pick, fresh: base?.fresh, ...(base?.resend && { resend: true }) };
  const plain = [...stalls.clear, ...stalls.blank];
  switch (concept) {
    case "counter": return variant < 2 ? atCounter("counter", pickFrom(counterVendors, pick), variant, b)
      : variant === 2 ? { ...crate("counter", pickFrom(stalls.clear, pick), place, b, { waiting: true }), twist: "archive" }
      : { ...atCounter("counter", pickFrom(counterVendors, pick + 3), pick, b), liveError: variant === 3 ? "overloaded" : "rate", twist: "retry", skill: "retry" };
    case "archive": {
      if (variant === 3) return { ...atCounter("archive", pickFrom(counterVendors, pick + 5), pick, b), twist: "counter" };
      const s = pickFrom(plain, pick);
      if (variant === 1) return { ...crate("archive", s, place, b, { label: `order_${place.row}` }), twist: "label", skill: "label" };
      if (variant === 2) return { ...crate("archive", s, place, b, { wording: 1 }), twist: "prefix", skill: "prefix" };
      return crate("archive", s, place, b);
    }
    case "label": {
      const defect = (["slash", "space", "hash"] as const)[variant % 3];
      const s = pickFrom(plain, pick + 2);
      const fixed = crate("archive", s, place, { ...b, voice: b.voice + 1 }, { after: "a new label" });
      return crate("label", s, place, b, { label: badLabel(place.row, defect), defect, next: fixed });
    }
    case "prefix": {
      const s = pickFrom(plain, pick + 4);
      const fixed = crate("archive", s, place, { ...b, voice: b.voice + 1 }, { after: "repacking, handbook in front" });
      return crate("prefix", s, place, b, { packing: "stall-first", wording: variant % 2, next: fixed });
    }
    case "returned": {
      if (variant === 1) return { ...back("returned", pickFrom(stalls.blank, pick), place, b), twist: "vendor-id", skill: "vendor-id" };
      if (variant === 2) return { ...back("returned", stalls.clear[4], place, b), twist: "cutoff", skill: "cutoff" };
      return back("returned", pickFrom(stalls.clear, pick + 1), place, b);
    }
    case "vendor-id": return back("vendor-id", pickFrom(stalls.smudged, pick + variant), place, b);
    case "cutoff": return back("cutoff", pickFrom(stalls.clear, pick + 3 + variant), place, b);
    case "retry": {
      const s = pickFrom(plain, pick + 5);
      if (variant === 1) return back("retry", s, place, b, { result: "expired" });
      if (variant === 2) return { ...back("retry", pickFrom([stalls.clear[7], stalls.clear[8]], pick), place, b, { photo: 5.2 }), twist: "invalid", skill: "invalid" };
      return back("retry", s, place, b);
    }
    // Even if five earlier tickets took photo stalls, the sixth must still have a unique stall.
    case "invalid": return back("invalid", pickFrom([stalls.clear[7], stalls.clear[8], stalls.clear[6], stalls.clear[0], stalls.clear[1], stalls.clear[2]], pick + variant), place, b, { photo: variant % 2 ? 16.8 : 14.2 });
  }
}

// ---- The consequence model -------------------------------------------------------------------------------------------

export const kindOf = (item: Freight): Kind => item.concept;

export function correctRoute(item: Freight): Route {
  switch (kindOf(item)) {
    case "counter": return "counter";
    case "archive": case "retry": return "truck";
    case "label": case "prefix": case "cutoff": return "repack";
    case "returned": return "post";
    case "invalid": return "hold";
    case "vendor-id": return "example";
  }
}

/** The old import: everything (the counter too) rode the night truck as packed, with the stall's sheet in front; answers
 *  were filed by their place in the pile; anything that said succeeded was filed; every failure went again as it was. One
 *  thing it got right: its script sent a crate with a bad label to the bench before loading. */
export function replacedRoute(item: Freight): Route {
  switch (kindOf(item)) {
    case "label": return "repack";
    case "returned": return "next";
    case "cutoff": case "vendor-id": return "post";
    default: return "truck";
  }
}

/** What a crate packed stall-first pays on top of its 2¢: the 9,000-token handbook written to the cache again (1.25x
 *  input) instead of read from it (0.1x), at batch prices. */
export const stallFirstCents = 3;

/** Who is at the heart of a counter item, by name. */
const nameOf = (item: Freight) => item.vendor ? first(item.vendor) : item.stall;

export function consequence(item: Freight, route: Route): Outcome<Freight> {
  const right = correctRoute(item);
  const kind = kindOf(item);
  const label = labelOf(item);
  const own = rowOf(item);
  const name = nameOf(item);
  const atCounterNow = item.look === "counter";
  if (route === right) {
    const ok = (text: string, extra: Partial<Outcome<Freight>> = {}): Outcome<Freight> => ({ correct: true, text, minutes: 0, follow: item.next, ...extra });
    switch (kind) {
      case "counter":
        if (item.liveError) return ok(`Tried live again ${item.liveError === "rate" ? "after the 2 seconds retry-after asked for" : "after a short pause"}: ${name} had the confirmation before the screen gave up.`);
        return ok(atCounterNow ? `${name} had the confirmation in seconds, answered live.`
          : `${item.stall} had the confirmation for row ${own} in seconds, sent live while they held on.`);
      case "archive":
        if (atCounterNow) return ok(`${name} waved and left. The confirmation rode tonight's truck at half price, ready by morning.`);
        if (item.packing !== "binder-first") return ok(`On tonight's truck as \`${label}\`, but with the stall's sheet in front: the handbook was stored again, ${stallFirstCents}¢ more than a crate that shares it.`, { cents: stallFirstCents });
        return ok(`On tonight's truck as \`${label}\` (its custom_id)${item.after ? `, after ${item.after}` : ""}. It rides at half price and comes back under that label.`);
      case "label": return ok(`Fixed at the bench: relabelled \`order-${own}\`, letters, digits and dashes only. The truck will take it.`);
      case "prefix": return ok(`Fixed at the bench: handbook first, the cache mark after it, ${poss(item.stall)} scan last. Every crate now starts the same, and a one-hour mark (ttl "1h") keeps it stored all night.`);
      case "returned": return ok(item.after ? `Filed on row ${own} by its label, after ${item.after}.`
        : item.scanId === null ? `Filed on row ${own} by its label, though it came back ${ordinal(item.arrival ?? 1)}. The ID box really is empty, so staff will phone ${item.stall}.`
        : `Filed on row ${own} by its label, though it came back ${ordinal(item.arrival ?? 1)}.`);
      case "retry": return ok(`Back on tonight's truck as \`${label}\`, the same label. Nothing that already landed rides twice.`);
      case "invalid": return ok(`Set aside for staff: the photo is ${item.photo} MB, over the 10 MB limit. Once it's shrunk, it rides again.`);
      case "vendor-id": return ok(`Not filed yet. The handbook got a new example: a smudged ID, filed as unreadable, beside the empty box. It rides again tonight.`);
      case "cutoff": return ok(`Not filed yet. The request got more room for its answer (max_tokens ${moreRoom}); it rides again tonight under the same label.`, { cents: 2 });
    }
  }
  const wrong = (minutes: number, text: string, stake: boolean | { cents: number } = false): Outcome<Freight> =>
    ({ correct: false, minutes, text, ...(stake === true ? { stake } : stake ? stake : {}) });
  const night = item.phase === "night";
  const unlabelled = `Row ${own} stays empty`;
  switch (route) {
    case "counter":
      if (kind === "archive" && atCounterNow) return wrong(3, "Answered live at full price, for someone who'd said no rush.");
      if (night) return wrong(3, `Sent live at full price for work nobody waits on. The counter queued behind it.`);
      if (kind === "invalid") return wrong(3, `Sent live as it was: the same refusal, the photo is still over 10 MB.`);
      if (kind === "vendor-id") return wrong(3, "Re-read live with the same examples: the smudged ID came back missing again.");
      if (kind === "cutoff") return wrong(3, "Re-run live with the same room: it stopped short again, at full price.");
      if (kind === "retry") return wrong(3, `Re-run live at full price for row ${own}, which nobody needs before morning.`);
      return wrong(3, "Re-run live at full price. The answer had already come back fine.");
    case "truck":
      if (kind === "counter") return wrong(5, atCounterNow ? `${name} left without a confirmation. The truck answers within a day, not in six seconds.`
        : `${item.stall} hung up without a confirmation. The truck answers within a day, not while they hold.`);
      if (kind === "label") return wrong(8, `The truck turned tonight's load away at the gate over \`${label}\`, a label it doesn't take. Everything waited while the bench relabelled it.`);
      if (kind === "prefix") return wrong(4, `It rode with the stall's sheet in front. No two crates started the same, so none reused the handbook and this one paid ${stallFirstCents}¢ more to store it again.`, { cents: stallFirstCents });
      if (kind === "returned") return wrong(3, `Already right, then back on the truck: \`${label}\` came in a second time. Row ${own} holds it twice.`, true);
      if (kind === "invalid") return wrong(4, `Sent again as it was, and refused again: the photo is still ${item.photo} MB, over the 10 MB limit.`);
      if (kind === "vendor-id") return wrong(3, "Sent again with the same examples: the smudged ID came back missing again.");
      return wrong(3, `Sent again as it was: the same ${item.room ?? room} tokens ran out at the same place.`);
    case "repack":
      if (kind === "counter") {
        if (item.liveError) return wrong(3, `Nothing in the request was wrong: ${item.liveError === "rate" ? "too many had gone this minute" : "the servers were busy"}. ${name} left while the bench checked it.`);
        return wrong(3, atCounterNow ? `${name} waited while the bench fixed a request that was fine. No confirmation in time.`
          : `${item.stall} held on while the bench fixed a crate that was fine, then hung up.`);
      }
      if (kind === "archive") return wrong(3, item.label?.includes("_") ? `Fixed for nothing: \`${label}\` sat at the bench and missed tonight's truck.`
        : atCounterNow ? `${name} waited while the bench fixed a request that was fine.` : "The crate was already right. Fixed at the bench for nothing, it missed tonight's truck.");
      if (kind === "retry") return wrong(3, "The request was fine; the server had a problem. Set aside to fix, it missed tonight's truck.");
      if (kind === "invalid") return wrong(3, "Fixed at the bench, but nobody shrank the photo. It's refused again.");
      if (kind === "vendor-id") return wrong(3, "More room for the answer, but the same examples. The smudged ID came back missing again.");
      return wrong(2, `Nothing to fix in an answer that was right. ${unlabelled} till tonight.`);
    case "post":
      if (kind === "counter") return wrong(4, atCounterNow ? `The confirmation went into the archive. ${name} at the counter got nothing.` : `Filed in the archive. ${item.stall} on the phone got nothing.`);
      if (night) return wrong(3, `Nothing has come back to file yet, and the crate never rode. ${unlabelled}.`);
      if (kind === "retry") return wrong(4, `${unlabelled} for good, and nobody knows why. The same request would likely have worked tonight.`);
      if (kind === "invalid") return wrong(4, `${unlabelled}, and nobody hears about the photo.`);
      if (kind === "vendor-id") return wrong(4, `Filed as missing. Staff phoned ${item.stall} about an empty box, but the ID is there, just smudged.`, true);
      return wrong(6, `Filed half an answer: the record stops mid-word, and row ${own} fails the morning check.`, true);
    case "next":
      if (kind === "counter") return wrong(4, atCounterNow ? `The confirmation went onto an archive row. ${name} at the counter got nothing.` : `Filed on an archive row. ${item.stall} on the phone got nothing.`);
      if (night) return wrong(3, `Nothing has come back yet. An empty row was marked for this crate, and it never rode.`);
      if (kind === "returned") return wrong(5, `It came back ${ordinal(item.arrival ?? 1)} and went on row ${item.target}. Row ${item.target} now holds ${poss(item.stall)} answer.`, true);
      if (kind === "retry" || kind === "invalid") return wrong(5, `The error took row ${item.target}'s place, and ${poss(item.stall)} row never fills.`, true);
      return wrong(5, `Filed on row ${item.target}: the wrong row, and the answer wasn't fit to file either.`, true);
    case "hold":
      if (kind === "counter") return wrong(4, atCounterNow ? `${name} waited while staff looked over a request that was fine.` : `${item.stall} held on while staff looked over a crate that was fine, then hung up.`);
      if (kind === "archive") return wrong(3, atCounterNow ? `${name} waited while staff looked over a request that was fine.` : "Staff checked a crate that was ready to ride, and it missed tonight's truck.");
      if (night) return wrong(3, "Staff spotted the problem and sent the crate back to the bench. It missed tonight's truck.");
      if (kind === "retry") return wrong(3, "Staff were handed a server error. All it needed was tonight's truck, under the same label.");
      if (kind === "vendor-id") return wrong(4, `Staff checked ${item.stall} by hand. The next smudged ID comes back missing too.`);
      if (kind === "cutoff") return wrong(4, `Staff typed row ${own} by hand from the scan. The next long record stops short too.`);
      return wrong(4, `Staff checked a clean answer by hand and filed it on row ${own}. Four minutes for nothing.`);
    case "example":
      if (kind === "counter") return wrong(3, atCounterNow ? `${name} waited while the handbook got a new example. No confirmation in time.` : `${item.stall} held on while the handbook got a new example, then hung up.`);
      if (night) return wrong(3, "A new example went into the handbook. The crate itself still isn't loaded.");
      if (kind === "retry") return wrong(3, `An example can't fix a server error. ${unlabelled}.`);
      if (kind === "invalid") return wrong(3, "An example can't shrink an oversized photo. It's refused again.");
      if (kind === "cutoff") return wrong(3, "A new example made the request longer, not the answer's room. It stopped short again.");
      return wrong(2, `The request changed for an answer that was already right. ${unlabelled} till tonight.`);
  }
}

// ---- Exam questions --------------------------------------------------------------------------------------------------
// New settings, not the dock's names or numbers (research/exam-realism.md): stems of 55–85 words, options of even length,
// keys spread across the letters, the key never systematically the longest. CCDV-F December Sample 1 treats raising the
// output limit as a distractor when the defect is not reading the stop reason, so no key here raises a limit without
// checking stop_reason first; Sample 2 treats a longer cache lifetime as a distractor for a prefix that never matches.

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "night-freight-q-two-queues", concept: "counter", objective: "2.3",
    prompt: "A ferry operator's app does two jobs every evening. Passengers at a terminal kiosk ask Claude to confirm a rebooked crossing and walk away if nothing appears within eight seconds. Separately, about 3,000 trip reviews from the day are summarized into a report that managers read the next afternoon. The team wants to cut evening API spend without slowing the kiosks. Which design meets both requirements?",
    options: [
      ["a", "Submit the kiosk confirmations and the review summaries together as one Message Batch, polling it every second for results.", "A batch is processed asynchronously: most finish within an hour and some take up to a day. Polling faster can't make one answer in eight seconds."],
      ["b", "Send every kiosk confirmation and every review summary as a live Messages request with streaming turned on throughout.", "It keeps the kiosks fast but pays full price for 3,000 summaries nobody needs until tomorrow, so it misses the cost goal."],
      ["c", "Batch the kiosk confirmations at the end of the evening, and send each review summary live as soon as it comes in.", "This is inverted: the people waiting get the slow lane, and the work that can wait gets the expensive fast one."],
      ["d", "Send each kiosk confirmation as a live Messages request, and submit the day's review summaries as one Message Batch.", "Right. Choose the transport by who is waiting: live requests for a person at a kiosk, the Message Batches API at half price for independent work due tomorrow."],
    ],
    correct: "d",
    explanation: "Synchronous Messages requests serve someone who is waiting; the Message Batches API serves independent work that can wait up to a day, at half the price.",
  },
  {
    id: "night-freight-q-archive-job", concept: "archive", objective: "2.3",
    prompt: "An online bookshop wants Claude to write back-cover blurbs for 12,000 catalogue titles before a site relaunch in two weeks. Each blurb depends only on its own book's metadata, and nobody reviews them until the relaunch. The shop's chat assistant, which answers customers live, runs on the same API key and must stay fast and within its rate limits. Which approach fits the blurb job best?",
    options: [
      ["a", "Send the blurbs live overnight with prompt caching on the shared style instructions, so each request costs less.", "Caching trims the repeated input, but the blurbs still go live at full output price and draw on the rate limits the chat needs."],
      ["b", "Send every blurb as its own live Messages request in parallel, as fast as rate limits allow, so the job ends tonight.", "Speed isn't needed, the bill is double, and the burst eats the rate limits the live chat depends on."],
      ["c", "Submit the blurbs as Message Batches with each book's ID as its custom_id, then import every result by that ID.", "Right. Independent, deadline-tolerant work fits the batch API at half price, and the custom_id joins each result to its book whatever order it returns in."],
      ["d", "Send the blurbs live on the Priority Tier, so the job gets dependable capacity and never slows the chat assistant.", "Priority capacity costs more, not less, and nothing about this job needs a fast or guaranteed answer."],
    ],
    correct: "c",
    explanation: "Large sets of independent requests with no one waiting belong in the Message Batches API; label each with a custom_id and join the results on it.",
  },
  {
    id: "night-freight-q-batch-body", concept: "label", objective: "2.3",
    prompt: "Before tonight's Message Batch is submitted, a reviewer checks three of its 900 essay-screening requests. One has `custom_id: \"essay_2291\"`, with an underscore. Another sets `stream: true`, copied from the live advising-chat client. A third has `custom_id: \"essay 2292\"`, with a space. Apart from these, each request matches a call that already works on the Messages API. Every result must be usable by morning. Which review comment is correct?",
    options: [
      ["a", "Only the space needs fixing: it breaks the custom_id pattern, and the Batches API simply ignores a stream flag.", "Streaming isn't supported in batch requests; a request that sets it comes back with a validation error."],
      ["b", "The space and the stream flag both need fixing: batch requests can't stream, and a space breaks the pattern.", "Right. custom_id allows letters, digits, hyphens and underscores, 1 to 64 characters; `stream: true` is one of the parameters batches don't support."],
      ["c", "All three need fixing: a custom_id may hold only letters, digits and hyphens, and batch requests can't stream.", "The underscore is allowed: the pattern is ^[a-zA-Z0-9_-]{1,64}$."],
      ["d", "None needs fixing: the Batches API accepts any custom_id up to 64 characters and drops the stream flag.", "Neither is documented behaviour: the pattern restricts the characters, and unsupported parameters return a validation error."],
    ],
    correct: "b",
    explanation: "A batch custom_id must match ^[a-zA-Z0-9_-]{1,64}$ and be unique in the batch, and batch requests can't set stream: true.",
  },
  {
    id: "night-freight-q-async-validation", concept: "label", objective: "2.3",
    prompt: "To match its live chat client, a podcast company adds `stream: true` to the params of every request in tonight's Message Batch of episode summaries. The create call returns a batch ID without an error, and the job logs 'submitted' and exits. Nobody checks the batch again until the morning importer runs, which saves every result it finds. When the batch ends, what should the team expect, and what should change?",
    options: [
      ["a", "Each request comes back errored with a validation error; drop stream, and have the importer check every result's type.", "Right. The API validates each request's params asynchronously and reports errors when the batch ends; stream isn't supported in batches, and an importer must read each result's type."],
      ["b", "Every request succeeds, because the Batches API ignores the stream flag and returns each complete message in the results.", "Unsupported parameters aren't ignored; including one returns a validation error for that request."],
      ["c", "The results arrive as server-sent events, so the importer must be rewritten to assemble each summary from its deltas.", "Batch results are whole messages in a results file; streaming events don't apply to them."],
      ["d", "The batch stays in progress until its 24-hour limit, then every request expires and can be resubmitted unchanged.", "Validation errors come back as errored results, not as expiry, and resubmitting unchanged would fail the same way."],
    ],
    correct: "a",
    explanation: "Batch params are validated asynchronously: a creation call can succeed while each request later comes back errored, so check every result's type and drop unsupported parameters such as stream.",
  },
  {
    id: "night-freight-q-join", concept: "returned", objective: "2.3",
    prompt: "A clinic's overnight job submits 500 intake forms as one Message Batch, with custom_ids `form-0001` through `form-0500`. The importer then reads the results file and writes result 1 to patient record 1, result 2 to record 2, and so on. This morning a nurse found one patient's allergies on another patient's chart, even though every result says `succeeded`. What should the importer change?",
    options: [
      ["a", "Sort the results by the time each request finished processing, so records fill in the order the work completed.", "Completion order is the same unpredictable order the file already has; it still says nothing about whose form it is."],
      ["b", "Split tomorrow's forms into small batches of twenty, so their results are much more likely to come back in order.", "Smaller batches make misfiling rarer at best; results can still come back in any order."],
      ["c", "Write each result to the record named by the custom_id it carries, whatever its position in the results file.", "Right. Results can be returned out of request order; the custom_id each one carries is the join key."],
      ["d", "Match each result to a record by the patient name Claude extracted, falling back to file position on duplicates.", "Names collide and can be misread, and the fallback brings back the positional bug."],
    ],
    correct: "c",
    explanation: "Batch results can come back in any order. Join each one to its record by custom_id, never by position.",
  },
  {
    id: "night-freight-q-resubmit", concept: "retry", objective: "2.4",
    prompt: "A property site batches 200 listing descriptions each night. This morning's results: 197 `succeeded`; L-041 `errored` with `api_error`; L-077 `expired`; and L-120 `errored` with `invalid_request_error`, because its floor-plan image is over the per-image size limit. The site publishes every result it receives as a listing. Rows L-041, L-077 and L-120 are still blank, and tonight's batch goes out at nine. What should it carry, and how?",
    options: [
      ["a", "L-041 and L-077 unchanged under their custom_ids; L-120 only after someone shrinks its image below the limit.", "Right. A server error or an expired request made no message and can usually go again as it was; an invalid request fails the same way until its input is fixed."],
      ["b", "L-041, L-077 and L-120, all unchanged under their original custom_ids, since none of them produced a message.", "L-120 is a deterministic failure: the same oversized image is rejected again."],
      ["c", "All 200 under fresh custom_ids, so every listing refreshes together and any stale descriptions get overwritten.", "The 197 that succeeded come in twice, and the site publishes each one again as a duplicate listing."],
      ["d", "None of them: errored and expired requests are final once a batch has ended, so the three rows stay marked failed.", "Expired and server-error requests can be resubmitted; leaving them blank fails silently."],
    ],
    correct: "a",
    explanation: "Resubmit only what failed for a reason outside the request (server errors, expiry), under the same custom_id; fix invalid requests first; never resend what already succeeded.",
  },
  {
    id: "night-freight-q-live-errors", concept: "retry", objective: "2.4",
    prompt: "A tutoring app's hint button calls the Messages API directly, without an SDK, so the team writes its own error handling. Students give up on a hint after about 30 seconds. During exam week the logs show the five failures below, each on a request that worked earlier in the day. For which of them is sending the same request again, after the wait described, the right handling?",
    options: [
      ["a", "HTTP 429 `rate_limit_error` with a `retry-after: 20` header: wait the twenty seconds it asks for, then send it again.", "Right. A rate limit passes; retry-after says how long to wait, and twenty seconds still fits inside the student's patience."],
      ["b", "HTTP 400 `invalid_request_error` naming an unsupported parameter: back off for a few seconds, then send it again.", "The request itself is wrong; it fails the same way every time until the parameter is fixed."],
      ["c", "HTTP 401 `authentication_error` after a key rotation: retry with backoff, since the old key may start working again.", "A revoked or malformed key won't recover by waiting; the client needs the new key."],
      ["d", "HTTP 529 `overloaded_error`: retry with exponential backoff and a cap on attempts, then show a friendly message.", "Right. Overload is temporary and on the API's side; backoff with a limit is the documented handling."],
      ["e", "HTTP 413 `request_too_large` on a pasted textbook chapter: resend straight away, because size checks can pass on a retry.", "Size limits are fixed; the same oversized request is rejected every time until it is trimmed."],
    ],
    correct: ["a", "d"],
    explanation: "Retry what passes with time (429 after retry-after, 529 and other 5xx with backoff and a cap); fix requests that are wrong (400, 401, 413) before sending them again.",
  },
  {
    id: "night-freight-q-invalid-pair", concept: "invalid", objective: "2.4",
    prompt: "A museum's nightly Message Batch writes catalogue captions for 300 scanned objects. Before tonight's batch is assembled, the import job reads every result, and the archivist wants to resend nothing that would fail again in the same way and nothing that is already finished. Among this morning's results are the five below. Which of them need their request changed before sending them again can succeed?",
    options: [
      ["a", "`errored` with `invalid_request_error`: the attached scan is 15 MB, over the per-image size limit.", "Right. The request itself is invalid; the same image is rejected every time until it is shrunk."],
      ["b", "`expired`: the batch reached its 24-hour limit before this particular request was processed.", "Nothing was wrong with the request; it was never processed and can go again unchanged."],
      ["c", "`errored` with `api_error`: an unexpected error on Anthropic's side, and no message was created.", "A server error isn't caused by the request, so the same request can usually be sent again."],
      ["d", "`errored` with a validation error: the request sets `stream: true`, copied from the museum's live chat client.", "Right. Batch requests can't stream; unchanged, the same parameter fails validation again, so it has to come out."],
      ["e", "`succeeded`, with `stop_reason: \"end_turn\"`, and a caption that passed the archive's own validation.", "This one is finished; sending it again would only duplicate it."],
    ],
    correct: ["a", "d"],
    explanation: "Sort failures by cause: an invalid request (an oversized image, an unsupported parameter) fails the same way until the request changes; server errors and expiry can go again as they were; finished work stays finished.",
  },
  {
    id: "night-freight-q-prefix", concept: "prefix", objective: "5.4",
    prompt: "Every claim-triage request carries the same 6,000-token policy manual and three worked examples as system blocks, with `cache_control: {\"type\": \"ephemeral\"}` on the last block. The first system block begins `Claim {{claim_id}} for {{policyholder}}:`. Since caching was added, the weekly input bill has risen by about a quarter. Usage shows `cache_creation_input_tokens` near 6,000 on every request and `cache_read_input_tokens: 0`. What change restores cache reads?",
    options: [
      ["a", "Add a second cache_control breakpoint right after the claim line, so the manual beneath it is cached as its own entry.", "The cached prefix runs from the start of the request; the claim line still sits in front, so no two prefixes match."],
      ["b", "Move the claim and policyholder line out of the system blocks and into the user message, after the breakpoint.", "Right. With the per-claim line after the breakpoint, every request's prefix is identical, and requests after the first read it from cache."],
      ["c", "Switch the existing breakpoint to the one-hour lifetime, so the cached manual survives between busy periods of claims.", "A longer lifetime can't help an entry that is never matched; the prefix differs on every request."],
      ["d", "Trim the manual below the model's minimum cacheable length, so requests stop paying to write it to the cache.", "That turns caching off rather than fixing it; the manual is then paid in full on every request."],
    ],
    correct: "b",
    explanation: "Prompt caching matches an exact prefix up to the breakpoint. Put stable content first, the breakpoint after it, and anything that varies per request after the breakpoint.",
  },
  {
    id: "night-freight-q-ttl", concept: "prefix", objective: "5.4",
    prompt: "A translation agency's nightly Message Batch sends 400 requests that share an identical 7,000-token style guide, marked with `cache_control: {\"type\": \"ephemeral\"}` and no `ttl`. The batch runs for about 50 minutes. Usage shows cache reads on requests processed close together, but fresh cache writes on many requests processed more than five minutes after any other request that used the guide. Which change most likely raises cache reads while keeping the batch discount?",
    options: [
      ["a", "Move the cache_control marker to the end of each user message, so the whole request is stored as one entry.", "That pulls the varying text into the prefix, so no two requests match at all."],
      ["b", "Send the 400 requests as live Messages calls one at a time, so each reads the entry the previous one wrote.", "It might raise reads, but it gives up the batch discount the team wants to keep."],
      ["c", "Add a second, identical breakpoint ahead of the style guide, so every request gets two chances to find a match.", "Both breakpoints point at entries with the same five-minute lifetime, so they expire the same way."],
      ["d", "Set `ttl: \"1h\"` on the style guide's cache_control, so an entry written early is still live when later requests run.", "Right. The default lifetime is five minutes; batches can take longer, and the batch docs suggest the one-hour cache duration for this."],
    ],
    correct: "d",
    explanation: "Batch cache hits are best effort. When the prefix already matches but entries expire between uses, the one-hour cache lifetime keeps them available across a long batch.",
  },
  {
    id: "night-freight-q-paired-examples", concept: "vendor-id", objective: "6.2",
    prompt: "An expense-report extractor returns `receipt_date: null, status: \"missing\"` both for receipts that never had a date printed and for receipts whose date is torn or faded. Finance handles the two differently: they ask the employee about a faded date but reject a receipt that never had one. The prompt holds one worked example: a receipt with no date, labelled missing. Which revision most directly fixes the confusion?",
    options: [
      ["a", "Add an output schema whose status field allows missing or illegible, and keep the prompt's one example as it is.", "The schema offers the label, but nothing shows Claude which receipts earn it; the only example still says missing."],
      ["b", "Add an instruction asking Claude to read every receipt date carefully, and to say whenever it is unsure.", "An instruction doesn't show where the line falls between faded and absent; the two still look alike to the model."],
      ["c", "Add a worked example of a faded date labelled illegible, beside the existing no-date example labelled missing.", "Right. A contrasting pair, each with its expected output, shows exactly the distinction that is failing."],
      ["d", "Tell Claude to infer a faded date from the expense category, and to return missing only when it cannot do so.", "That invents data finance would then rely on."],
    ],
    correct: "c",
    explanation: "Spend few-shot examples on the decision boundary: pair the confusable inputs, each with its own expected output.",
  },
  {
    id: "night-freight-q-cutoff", concept: "cutoff", objective: "2.3",
    prompt: "A contract importer checks one field in each batch result: when `result.type` is `succeeded`, it saves the message text as that contract's record; anything else goes into tomorrow's batch. This morning four records hold half a JSON object and failed validation. Their results show `type: \"succeeded\"`, `stop_reason: \"max_tokens\"` and `output_tokens: 300`. Each request set `max_tokens: 300`, and a full record runs about 700 tokens. What should change?",
    options: [
      ["a", "Treat these four like errored results and resubmit them unchanged tomorrow, since no usable record came back.", "Unchanged, the same 300-token limit cuts them off again."],
      ["b", "Check stop_reason as well as result.type, and resend max_tokens results with a limit that fits a whole record.", "Right. Succeeded means a message was made, not that it finished; stop_reason says it ran out of room, and the fix is more room."],
      ["c", "Add a JSON schema through structured outputs, so every result marked succeeded is guaranteed to be a complete, valid record.", "At the token limit a structured output can still be incomplete and not match the schema."],
      ["d", "Lower the effort setting for these requests, so Claude writes a shorter record that fits inside 300 tokens.", "Effort is a behavioural signal, not a strict token budget; max_tokens is the hard limit."],
    ],
    correct: "b",
    explanation: "A batch result's type says whether a message was made; its stop_reason says whether it finished. Check both before saving, and give cut-off requests a max_tokens that fits.",
  },
];

/** What each ticket's person says when the panel lists them (the talk layout's speaker lines live in the desk logic). */
const lineFor: Record<Concept, string> = {
  counter: "Can you confirm today's order?",
  archive: "Tonight's archive scan.",
  label: "Another crate for tonight's truck.",
  prefix: "One more for the truck.",
  returned: "Back off the truck this morning.",
  retry: "This one came back without an answer.",
  invalid: "This one came back without an answer.",
  "vendor-id": "Back this morning.",
  cutoff: "Back this morning.",
};

const nightConcepts: readonly Concept[] = ["counter", "archive", "label", "prefix"];
export const isNightConcept = (concept: Concept) => nightConcepts.includes(concept);

/**
 * A day by hand: tonight's work first, then the answers in the order they came back. Every item has its own row in the
 * day's block of twelve; a morning answer came back at an even place in the pile, so the row the importer's positional
 * rule points at is never its own (or anyone else's today). Stalls and people are drawn without replacement, and a kind's
 * twists wait until the kind has been met (its first day uses the plain ones).
 */
function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Freight>[] {
  const start = 101 + ((number - 1) % 8) * 12;
  const ordered = [...picks.filter(({ concept }) => isNightConcept(concept)), ...picks.filter(({ concept }) => !isNightConcept(concept))];
  // The answers come back in the order the queue shows them: a few even places in the pile, smallest first.
  const morningCount = ordered.filter(({ concept }) => !isNightConcept(concept)).length;
  // Random sort comparators consume a different number of draws across browsers, changing the rest of a resumed shift.
  const arrivals = shuffle([2, 4, 6, 8, 10, 12], random).slice(0, morningCount).sort((a, b) => a - b);
  const used = new Set<string>();
  const introduced = new Set(content.unlockOrder[number - 1] ?? []);
  let morning = 0;
  let firstArchive = true;
  // A kind's "New:" line shows once a day, on its first item that isn't the day's first (that one has the stage's intro).
  const announced = new Set<Concept>();
  const made = ordered.map(({ concept, returning }, index) => {
    const row = `A-${start + 2 * index}`;
    const place: Place = isNightConcept(concept) ? { row } : (() => { const arrival = arrivals[morning++]; return { row, arrival, target: `A-${start + arrival - 1}` }; })();
    const fresh = number <= content.unlockOrder.length && introduced.has(concept);
    // A look-alike waits until the kind it looks like was met on an earlier day: its counter-lesson needs the lesson first.
    const metBefore = (kind: Concept) => number > content.unlockOrder.length || content.unlockOrder.findIndex((list) => list.includes(kind)) < number - 1;
    const variants = (fresh ? plainVariants[concept] : Array.from({ length: variantCount[concept] }, (_, at) => at))
      .filter((variant) => { const like = lookAlikeOf(concept, variant); return !like || metBefore(like); });
    // From day 2, half the answers offer "resend it as it is" in place of the importer's row.
    const resend = !isNightConcept(concept) && number >= 2 && random() < .5;
    const announce = fresh && !announced.has(concept);
    if (announce && index > 0) announced.add(concept);
    let item: Freight | null = null;
    for (let tries = 0; tries < 40 && !item; tries += 1) {
      const pick = Math.floor(random() * 60);
      let variant = variants[Math.floor(random() * variants.length)];
      // The first archive item of day 1 is a plain crate, never someone at the counter saying there's no rush.
      if (concept === "archive" && firstArchive && number === 1) variant = 0;
      const candidate = freightFor(concept, pick, variant, place, { voice: Math.floor(random() * 8), phrasing: Math.floor(random() * 2), fresh: announce, resend });
      const who = candidate.vendor ?? candidate.stall;
      if (!used.has(who)) { used.add(who); item = candidate; }
    }
    if (concept === "archive") firstArchive = false;
    // Out of luck: walk every stall and way in order, so nobody comes twice in a day.
    for (let pick = 0; pick < 60 && !item; pick += 1) for (const variant of variants) {
      const candidate = freightFor(concept, pick, variant, place, { fresh: announce, resend });
      if (!used.has(candidate.vendor ?? candidate.stall)) { used.add(candidate.vendor ?? candidate.stall); item = candidate; break; }
    }
    const chosen = item ?? freightFor(concept, index, 0, place, { fresh: announce, resend });
    // The ticket is filed under the skill the item practises (a look-alike's own), so a miss brings that skill's question.
    // Keep pre-shuffle drafts from replaying answers against different crates.
    return { id: `nf-v2-${number}-t${index + 1}`, concept: chosen.skill ?? concept, returning, customer: chosen.vendor ?? chosen.stall, line: lineFor[concept], kind: "single" as const, items: [chosen] };
  });
  return made;
}

export const content: ShiftContent<Concept, Freight> = {
  concepts: ["counter", "archive", "returned", "retry", "invalid", "label", "prefix", "vendor-id", "cutoff"],
  unlockOrder: [["counter", "archive", "returned"], ["retry", "invalid", "label"], ["prefix", "vendor-id", "cutoff"]],
  easy: "archive",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

/** One crate's night on a full night: how it reaches the dock, and what comes back for it. */
type CrateSpec = { night: "archive" | "label" | "prefix"; back: "returned" | "retry" | "invalid" | "vendor-id" | "cutoff"; stall: Stall; expired?: boolean; photo?: number };
type Entry = { counter: string; noRush?: boolean } | CrateSpec;

/**
 * A full night: people at the counter one at a time, and crates, one request, one label and one row each. The morning's
 * answers come back in a shuffle with no crate in its own place ((index × 7 + 3) mod crates has no fixed point for 8 or 30
 * crates), so the importer's positional row is never the right one.
 */
function night(plan: readonly Entry[], start: number, firstRow: number): DayCustomer<Freight>[] {
  serial = start;
  const crates = plan.filter((entry): entry is CrateSpec => !("counter" in entry)).length;
  const rows = Array.from({ length: crates }, (_, index) => `A-${firstRow + index}`);
  let crateIndex = 0;
  let voice = 0;
  return plan.map((entry) => {
    voice += 1;
    const base: Base = { voice, phrasing: voice % 2 };
    if ("counter" in entry) {
      const item = atCounter(entry.noRush ? "archive" : "counter", entry.counter, voice, base);
      return { name: entry.counter, line: lineFor[item.concept], item };
    }
    const index = crateIndex++;
    const arrival = ((index * 7 + 3) % crates) + 1;
    const place: Place = { row: rows[index], arrival, target: rows[arrival - 1] };
    const answer = back(entry.back, entry.stall, place, base, entry.back === "retry" ? { result: entry.expired ? "expired" : "api_error" } : entry.photo ? { photo: entry.photo } : {});
    const clean = crate("archive", entry.stall, place, base, { next: answer });
    const item = entry.night === "archive" ? clean
      : entry.night === "label" ? crate("label", entry.stall, place, base, { label: badLabel(place.row, "slash"), defect: "slash", next: { ...clean, id: freightId(), after: "a new label" } })
      : crate("prefix", entry.stall, place, base, { packing: "stall-first", next: { ...clean, id: freightId(), after: "repacking, handbook in front" } });
    return { name: item.stall, line: lineFor[entry.night], item };
  });
}

const S = stalls;
/** A normal night: two people at the counter (one in no rush) and eight crates, every kind once. */
function normal(): DayCustomer<Freight>[] {
  return night([
    { counter: counterVendors[0] },
    { night: "label", back: "returned", stall: S.clear[0] },
    { night: "prefix", back: "returned", stall: S.blank[0] },
    { night: "archive", back: "retry", stall: S.clear[2] },
    { counter: counterVendors[1], noRush: true },
    { night: "archive", back: "invalid", stall: S.clear[7], photo: 14.2 },
    { night: "archive", back: "vendor-id", stall: S.smudged[0] },
    { night: "archive", back: "cutoff", stall: S.clear[3] },
    { night: "archive", back: "returned", stall: S.clear[5] },
    { night: "archive", back: "returned", stall: S.blank[1] },
  ], 0, 201);
}

/** The 40-record night: ten people at the counter (one in no rush) and thirty crates, one row each. */
function big(): DayCustomer<Freight>[] {
  const c = counterVendors;
  const plain = [...S.clear.slice(0, 7), ...S.blank];
  const crates: CrateSpec[] = [];
  const add = (count: number, spec: (index: number) => CrateSpec) => { for (let index = 0; index < count; index += 1) crates.push(spec(index)); };
  add(2, (index) => ({ night: "label", back: "returned", stall: plain[index * 3] }));
  add(2, (index) => ({ night: "prefix", back: "returned", stall: plain[index * 3 + 1] }));
  add(13, (index) => ({ night: "archive", back: "returned", stall: plain[(index * 5 + 2) % plain.length] }));
  add(4, (index) => ({ night: "archive", back: "vendor-id", stall: S.smudged[index % 3] }));
  add(3, (index) => ({ night: "archive", back: "cutoff", stall: S.clear[(index * 2 + 1) % 7] }));
  add(4, (index) => ({ night: "archive", back: "retry", stall: plain[(index * 4 + 3) % plain.length], expired: index % 2 === 1 }));
  add(2, (index) => ({ night: "archive", back: "invalid", stall: S.clear[7 + index], photo: index ? 16.8 : 14.2 }));
  // Interleave: a mixed order (a fixed stride through the list), with someone at the counter every three crates.
  const mixed = crates.map((_, index) => crates[(index * 11) % crates.length]);
  const plan: Entry[] = [];
  let person = 0;
  mixed.forEach((spec, index) => {
    if (index % 3 === 0 && person < 10) { plan.push({ counter: c[person], noRush: person === 6 }); person += 1; }
    plan.push(spec);
  });
  return night(plan, 100, 301);
}

const dockRules: ContextPaper = { title: "Dock rules", tag: "batch", trusted: true,
  text: "A label (custom_id) is letters, digits, - and _ only, 1 to 64 long. Crates can't ask for a streamed answer. Every crate starts with the same handbook so Claude can reuse its copy." };
const scanGuide: ContextPaper = { title: "Reading the scans", tag: "Inez", trusted: true,
  text: "▒ marks ink nobody can read: the vendor wrote an ID. An empty box means they didn't. Staff check the stall register for the first and phone the stall about the second." };

/** The old panel's card: what the item is, as plain fields. */
const fieldsOf = (item: Freight): readonly (readonly [string, string])[] => {
  if (item.look === "counter") return [["At the counter", item.vendor ?? ""], item.liveError ? ["Live reply", item.liveError === "rate" ? "HTTP 429 rate_limit_error, retry-after 2" : "HTTP 529 overloaded_error"] : ["Says", item.words ?? ""]];
  if (item.phase === "night") return [["Label (custom_id)", labelOf(item)], ["Packed", item.packing === "stall-first" ? "The stall's sheet first, then the handbook" : "Handbook first, then the stall's scan"],
    ["Needed by", item.waiting ? `now: ${item.stall} is on the phone` : "the morning import"]];
  const lines: [string, string][] = [["Label (custom_id)", labelOf(item)], ["Came back", ordinal(item.arrival ?? 1)], ["The importer's row", item.target ?? ""]];
  if (item.result === "succeeded") lines.push(["Claude's answer", item.answer ?? ""], ["stop_reason", `${item.stop ?? ""} (${item.used ?? 0} of ${item.room ?? room} tokens)`]);
  else lines.push(["Result", item.result === "expired" ? "expired" : `errored · ${item.result}`], ["Scan attached", `${item.photo} MB`]);
  return lines;
};

export const nightFreight: MissionPack<Concept, Freight, Route, Kind> = {
  id: "night-freight",
  missionId: "vendor-batch-api",
  replaces: ["vendor-batch-api"],
  track: "developer-foundations",
  place: "market-hall",
  building: "Jefferson Market Hall",
  room: "Loading dock",
  title: "Repair the overnight archive import",
  objectives: ["2.3", "2.4", "5.4", "6.2"],
  people: {
    brief: dev, summary: inez,
    why: (concept) => concept === "counter" || concept === "vendor-id" ? inez : dev,
    setup: dev, bigDay: inez,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (item) => ({
    heading: item.look === "counter" ? `At the counter · ${item.vendor}`
      : item.phase === "night" ? `Crate · ${item.stall}${item.after ? ` · after ${item.after}` : ""}`
      : `Back this morning · ${item.stall}${item.after ? ` · after ${item.after}` : ""}`,
    lines: fieldsOf(item),
  }),
  context: (ticket) => {
    const item = ticket.items[0];
    if (item.look === "counter") return [{ title: "Service clock", tag: "counter", trusted: true, text: "A reply at the counter has to arrive while the person is still there: the screen gives up after 6 seconds." }];
    if (item.phase === "night") return [dockRules];
    return [scanGuide, { title: "The importer's rule", tag: "Dev", text: "Last night's rule, still running: the first answer back goes on the first row, the second on the second." }];
  },
  fieldTerms: ["custom_id", "max_tokens", "stop_reason"],
  copy: {
    person: "Order",
    routesLabel: "What happens to it",
    itemsLabel: "On the dock",
    howto: "At night, decide how each piece of work reaches Claude. In the morning, decide where each answer goes.",
    done: "The dock's clear. The truck goes out again tonight.",
    back: "Back to the market hall",
    first: "Last night's import filed answers on the wrong rows and paid for the handbook on every crate. Tonight you run the dock.",
    clean: (mission) => `Mission ${mission}. Every row last night was right. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Last night's misses cost staff ${minutes} minutes of cleanup. Tonight is a fresh load.`,
    unlock: {
      label: "New tonight: some crates carry a label the truck might not take.",
      retry: "New this morning: crates that came back without an answer.",
      prefix: "New tonight: how a crate is packed. Claude can reuse a start it has just read, at a small fraction of the price (prompt caching); the cache mark (cache_control) says where the shared start ends.",
      cutoff: "New this morning: answers that say succeeded but stopped early. Each request gives Claude a set amount of room for its answer, counted in tokens (small pieces of words): that's max_tokens.",
      "vendor-id": "New this morning: vendor IDs that are smudged, not empty.",
    },
    closingClean: "Every answer is on its own row, once. That's the dock working.",
    closingSome: (minutes) => `Today's misses cost staff ${minutes} minutes of cleanup; each result above says where.`,
    stakeLabel: "Rows to fix",
  },
  rules: {
    intro: "You've worked the dock by hand. Now write the standing manifest the dock runs on every night, then a normal night runs on it.",
    kinds: [
      { id: "counter", label: "Someone waiting for the answer", detail: "at the counter, or holding on the phone", sample: freightFor("counter", 0, 0) },
      { id: "archive", label: "Work nobody is waiting on", detail: "archive crates, and anyone in no rush", sample: freightFor("archive", 1, 0) },
      { id: "label", label: "A label the truck won't take", detail: "a slash, a space or a #", sample: freightFor("label", 2, 0) },
      { id: "prefix", label: "A crate that starts with the stall", detail: "the handbook sits behind the stall's sheet", sample: freightFor("prefix", 3, 0) },
      { id: "returned", label: "An answer back out of order", detail: "succeeded and finished", sample: freightFor("returned", 4, 0) },
      { id: "retry", label: "No answer: server error or expired", detail: "api_error, or the batch ran out of time", sample: freightFor("retry", 5, 0) },
      { id: "invalid", label: "No answer: invalid request", detail: "a photo over the 10 MB limit", sample: freightFor("invalid", 6, 0) },
      { id: "vendor-id", label: "A smudged ID read as missing", detail: "the handbook only shows an empty box", sample: freightFor("vendor-id", 7, 0) },
      { id: "cutoff", label: "Succeeded, but cut off", detail: "stop_reason max_tokens", sample: freightFor("cutoff", 8, 0) },
    ],
    kindOf,
    fieldTerms: ["custom_id", "stop_reason"],
  },
  day: {
    name: "40-record night",
    kind: "Rush",
    brief: "Tonight: 10 people at the counter and 30 archive crates, one row each. The answers come back through the morning in any order. Nobody touches a crate.",
    limits: { staffMinutes: 17, spendCents: 135 },
    routeMinutes: { hold: 4, example: 2 },
    personCents: 0,
    routeCents: { counter: 4, truck: 2, example: 2 },
    handoffRoutes: ["hold"],
    allGoal: "Every order went the right way",
    stakeGoal: "No row to fix in the morning",
    normal,
    big,
    held: "Every answer on its own row, once, and the handbook shared on every crate. The manifest stays as it is.",
    missed: "We didn't make it. Each record that went wrong names the line of the manifest that sent it.",
    replacedName: "The old import",
  },
  guide: {
    hand: {
      name: "The loading dock",
      goal: "Get every answer onto its own row, once, without paying more than you need to.",
      talk: [
        { line: "Every night the market's archive goes to Claude: each stall's scan becomes one row on the shelves. Last night rows landed on the wrong shelves.", reply: "What do I do?" },
        { line: "At night, decide how each piece of work reaches Claude: live, for someone waiting (a Messages request), or on the night truck (the Message Batches API): half price, back within a day.", reply: "And in the morning?" },
        { line: "In the morning the answers come back in any order: one crate, one answer, one row. You decide where each goes. There's a hint under every question.", reply: "Open the loading dock" },
      ],
      steps: [
        "Hear what's about to happen.",
        "Read the box: the large text and the two facts under it.",
        "Answer the question. The room shows where each answer acts.",
        "Read what happened, then Continue.",
      ],
    },
    setup: {
      name: "The manifest",
      goal: "Write the standing manifest one line at a time, then run a normal night and see every crate and every answer go the right way.",
      talk: [
        { line: "This is the manifest the dock runs on every night, without me standing over it. One line per rule, and whatever you write, every crate gets.", reply: "Where do I start?" },
        { line: "With last night: run the old import on a normal night and watch where it goes wrong. Each thing that goes wrong names the line to change.", reply: "Show me the manifest" },
      ],
      steps: [
        "Run the old import once (or skip it) and see what it gets wrong.",
        "One line a page: read what happened last week, then pick.",
        "Run a normal night on your manifest.",
        "If something goes the wrong way, change the line it names and run again.",
      ],
    },
    bigDay: {
      name: "The 40-record night",
      goal: "Run the 40-record night on your manifest: every order the right way, no wrong rows, within staff time and the budget.",
      talk: [
        { line: "Tonight: 10 people at the counter and 30 archive crates, one row each. The answers come back through the morning in any order. Nobody touches a crate.", reply: "What counts as holding the night?" },
        { line: "No row to fix in the morning, nobody left waiting, staff within 17 minutes and $1.35 spent. The old import runs the same night beside yours.", reply: "Send the truck out" },
      ],
      steps: [
        "Guess which limit your manifest will come closest to.",
        "Watch the night run: the truck at night, the shelves in the morning.",
        "Read the result against the old import's.",
        "If a goal is missed, change the line it names and run again.",
      ],
    },
  },
  scene: { stake: "misfiled-rows", shape: "freight" },
};
