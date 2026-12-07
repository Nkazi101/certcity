// Jefferson Market Hall's archive import as a freight dock (the night-freight pack; the design is
// research/mission-briefs/night-freight.md). By hand, one thing at a time: at night someone at the counter or a crate for
// the night truck ("What happens to this before the truck leaves at ten?"), in the morning an answer back in any order
// ("Where does this answer go?") or a crate that came back without one ("What happens to this order tonight?"). Each
// question has three direct answers, each a pack route and a place in the room. Stage 2 writes the standing manifest, one
// setting a page, starting from the old import's; stage 3 runs the 40-record night on it beside the old import. The room
// reads a FreightScene (lib/scene/freight-room.ts). Pure logic, no React or three.js; scripts/check-freight.cjs runs it.
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayLimits, DayResult, DayStep } from "./kit";
import { content, correctRoute, first, kindOf, labelOf, nightFreight, ordinal, poss, room, rowOf, stallFirstCents } from "./packs/night-freight";
import type { Concept, Freight, Kind, Look, Route } from "./packs/night-freight";

const pack = nightFreight as unknown as AnyPack;

// ---- Stage 1: who speaks, what they say, the box, the question and the answers ------------------------------------------

export type Family = "night" | "answer" | "failed";
export const familyOf = (item: Freight): Family => item.phase === "night" ? "night" : item.look === "answer" ? "answer" : "failed";

const inez = nightFreight.people.summary;
const dev = nightFreight.people.brief;
/** Inez keeps the counter; Dev runs the dock. */
export const speakerOf = (item: Freight) => item.look === "counter" ? inez : dev;
/** Who explains a result: whoever raised it, except a smudged ID, which is Inez's staff's business. */
export const whyOf = (item: Freight) => item.concept === "vendor-id" ? inez : speakerOf(item);

const nameOf = (item: Freight) => item.vendor ? first(item.vendor) : item.stall;

/** A small stable hash of a string, for choosing wordings and places without a random source. */
function hash(text: string) {
  let value = 7;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) % 100_003;
  return value;
}

/**
 * What the speaker says: what's about to happen, and on some items a proposal. Per look there are four voices: two say
 * what's happening (the symptom), two propose a move, which is right on some kinds and wrong on others.
 */
const voices: Record<Look, readonly ((item: Freight) => { line: string; pitch?: Route | "third" })[]> = {
  counter: [
    (item) => ({ line: `${item.vendor} is at the counter. Claude is about to write the confirmation of today's order.` }),
    (item) => ({ line: `${nameOf(item)} wants today's order confirmed. Can it wait for the overnight run with everyone else's?`, pitch: "truck" }),
    (item) => ({ line: `${nameOf(item)} is at the counter about an order. Shall we get them a reply while they wait?`, pitch: "counter" }),
    (item) => ({ line: `${item.vendor} just came up to the counter with a question about an order.` }),
  ],
  crate: [
    (item) => ({ line: `${poss(item.stall)} crate is on the dock. Overnight, Claude would read its scan and write row ${rowOf(item)}.` }),
    (item) => ({ line: `${poss(item.stall)} crate looks ready to me. Straight onto the truck?`, pitch: "truck" }),
    (item) => ({ line: `Before ${poss(item.stall)} crate goes out, should the bench take a look at it?`, pitch: "repack" }),
    (item) => ({ line: `${poss(item.stall)} crate is next. Its answer belongs on row ${rowOf(item)}.` }),
  ],
  answer: [
    (item) => ({ line: `${poss(item.stall)} answer came back ${ordinal(item.arrival ?? 1)}. The importer is about to file it on row ${item.target}.` }),
    (item) => ({ line: `${poss(item.stall)} answer came back ${ordinal(item.arrival ?? 1)} in the pile. Row ${item.target} for it, then?`, pitch: "next" }),
    (item) => ({ line: `${poss(item.stall)} answer is back. I'd say it's ready to file.`, pitch: "post" }),
    (item) => ({ line: `${poss(item.stall)} answer is back, but I'm not sure it's ready to file.`, pitch: "third" }),
  ],
  failed: [
    (item) => ({ line: `${poss(item.stall)} crate came back without an answer. The truck leaves again at ten.` }),
    (item) => ({ line: `${poss(item.stall)} crate came back empty. Can we just reload it for the next run?`, pitch: "truck" }),
    (item) => ({ line: `${poss(item.stall)} crate came back without an answer. Should someone take a look at it first?`, pitch: "hold" }),
    (item) => ({ line: `No answer for ${item.stall} this morning. Nothing was charged, so can it just go again as it was?`, pitch: "truck" }),
  ],
};
/** Someone at the counter whose live reply came back with an error. */
const liveVoices: readonly ((item: Freight) => { line: string; pitch?: Route })[] = [
  (item) => ({ line: `${item.vendor} is still at the counter. The live confirmation came back with an error.` }),
  (item) => ({ line: `The live reply failed for ${nameOf(item)}. Let it wait for the overnight run instead?`, pitch: "truck" }),
  (item) => ({ line: `${poss(nameOf(item))} live reply errored, but nothing about the order has changed. Send the same request again in a second?`, pitch: "counter" }),
  (item) => ({ line: `${poss(nameOf(item))} reply came back with an error, and the screen still has a few seconds. Try live again?`, pitch: "counter" }),
];
/** A morning answer that offers "resend it as it is" instead of the importer's row: its importer lines say otherwise. */
const resendVoices: Partial<Record<number, (item: Freight) => { line: string; pitch?: Route }>> = {
  0: (item) => ({ line: `${poss(item.stall)} answer came back ${ordinal(item.arrival ?? 1)} in the pile.` }),
  1: (item) => ({ line: `${poss(item.stall)} answer is back. Run it through once more, just to be safe?`, pitch: "truck" }),
};
const voiceOf = (item: Freight) => {
  const at = ((item.voice % 4) + 4) % 4;
  if (item.liveError) return liveVoices[at](item);
  if (item.look === "answer" && item.resend && resendVoices[at]) return resendVoices[at]!(item);
  return voices[item.look][at](item);
};
/** The speaker's line. `after` marks a follow-up (the same order back after a fix); `firstMorning` the day's first answer. */
export function sayOf(item: Freight, firstMorning = false): string {
  if (item.after && item.phase === "night") return `The bench is done: ${item.after}. ${poss(item.stall)} crate is back on the dock.`;
  if (item.after) return item.resend ? `${poss(item.stall)} answer is back again, after ${item.after}.`
    : `${poss(item.stall)} answer is back again, after ${item.after}. The importer is about to file it on row ${item.target}.`;
  const line = voiceOf(item).line;
  return firstMorning ? `The truck's back with the whole market's answers. ${line}` : line;
}
/** The route the speaker proposes, if any. */
export function pitchOf(item: Freight): Route | null {
  if (item.after) return null;
  const pitch = voiceOf(item).pitch;
  return pitch === "third" ? thirdOf(item) : pitch ?? null;
}

export const questionOf = (item: Freight) => ({
  night: "What happens to this before the truck leaves at ten?",
  answer: "Where does this answer go?",
  failed: "What happens to this order tonight?",
})[familyOf(item)];

/** How a crate is packed, in words: the same packing can be said two ways. */
function packingWords(item: Freight) {
  if (item.packing === "stall-first") return item.wording ? "the stall's name and scan, then the handbook" : "the stall's sheet first, then the handbook";
  return item.wording ? "the stall's scan last, after the handbook" : "the handbook first, then the stall's scan";
}

/** One plain line on the day a kind is new (the scaffold fades once the kind has been met). */
export const freshLines: Record<Concept, string> = {
  counter: "New: some people at the counter are waiting for their answer.",
  archive: "New: a crate's label (custom_id) is the name its answer comes back with.",
  returned: "New: answers come back in any order, each under its label.",
  retry: "New: crates back with no answer. api_error is a fault on Anthropic's side; expired means the batch hit its 24-hour limit first.",
  invalid: "New: crates back with no answer. invalid_request_error means something in the request itself is wrong.",
  label: "New: the night truck has rules about what a label may contain.",
  prefix: "New: Claude can reuse the handbook it just read, if the next crate starts exactly the same way.",
  "vendor-id": "New: a smudged ID and an empty box mean different things to staff. Claude reads each by the handbook's examples.",
  cutoff: "New: each request gives Claude 32 tokens of room (max_tokens). stop_reason says end_turn when it finished, max_tokens when the room ran out.",
};

export type Evidence = { kind: string; headline: string; raw?: boolean; facts: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[]; fresh?: string };

const handbookPaper = { title: "What's in a crate", text: "A crate holds the market's handbook (Claude's instructions and worked examples, the same on every crate) and one stall's scan. Claude can reuse a start only if it matches exactly; the cache mark (cache_control) ends the shared part." };
const labelPaper = { title: "Dock rules", text: "A label (custom_id) is letters, digits, - and _ only, 1 to 64 long, one per crate. Crates can't ask for a streamed answer: the truck brings back whole answers." };
const twoWays = { title: "Two ways to Claude", text: "Live: a Messages request, answered in seconds at full price. The night truck: the Message Batches API, half price; most batches finish within an hour, some take up to a day." };
const importerPaper = { title: "The importer's rule", text: "Last night's rule, still running: the first answer back goes on the first row, the second on the second." };
const scanPaper = { title: "Reading the scans", text: "▒ marks ink nobody can read: the vendor wrote an ID. An empty box means they didn't. Staff check the stall register for the first and phone the stall about the second." };
const roomPaper = { title: "Room for the answer", text: `Each request sets max_tokens, the most Claude may write: ${room} tokens here (a token is a small piece of a word, about four characters). stop_reason says why Claude stopped: end_turn when it finished, max_tokens when it hit that limit.` };
const resultPaper = { title: "What can come back", text: "succeeded: Claude made an answer. errored: no answer, and error.type says why (api_error: a fault on Anthropic's side; invalid_request_error: something in the request is wrong). expired: the batch hit its 24-hour limit before this request ran. Neither of the last two is charged." };
const livePaper = { title: "Live errors", text: "400 invalid_request_error: something in the request is wrong. 429 rate_limit_error: too many requests this minute; retry-after says how many seconds to wait. 529 overloaded_error: Anthropic's servers are busy for a moment." };
/** The raw fields, as the result file has them (the meaning is in the day's "New:" line, the hint and More details). */
const resultFields = (result: Freight["result"]) => result === "expired" ? `result.type: "expired"`
  : `result.type: "errored" · error.type: "${result === "invalid_request_error" ? "invalid_request_error" : "api_error"}"`;
/** The ID box as the scan shows it: an ID, ink nobody can read, or nothing. */
const idBox = (id: string | null | undefined) => id == null ? "empty: nothing written" : id.includes("▒") ? `${id} (ink, can't be read)` : id;

/** The box: one large thing (the words, the label, the answer or what came back) and at most two facts; the rest under "More details". */
export function evidenceOf(item: Freight): Evidence {
  const fresh = item.fresh && !item.after ? freshLines[item.concept] : undefined;
  if (item.liveError) return {
    kind: `Error back · ${item.vendor}`, raw: true, fresh,
    headline: item.liveError === "rate" ? `HTTP 429 · error.type: "rate_limit_error"\nretry-after: 2` : `HTTP 529 · error.type: "overloaded_error"`,
    facts: [["Counter screen", "gives up on a reply after 6 seconds"], ["Waited so far", "1 second"]],
    papers: [livePaper, twoWays],
  };
  if (item.look === "counter") return {
    kind: `At the counter · ${item.vendor}`, headline: item.words ?? "", facts: [["Counter screen", "gives up on a reply after 6 seconds"]], fresh,
    papers: [twoWays, { title: "Service clock", text: "A reply at the counter has to arrive while the person is still there." }],
  };
  if (item.look === "crate") return {
    kind: `Crate · ${item.stall}`, headline: `label (custom_id): ${labelOf(item)}`, raw: true, fresh,
    facts: [["Packed", packingWords(item)], ["Needed by", item.waiting ? `now: ${item.stall} is on the phone` : "tomorrow's archive check"]],
    papers: [labelPaper, handbookPaper, twoWays],
  };
  if (item.look === "answer") return {
    // "succeeded" stays in sight: every answer says it, and the cut-off one shows why that isn't enough.
    kind: `Claude's answer · ${item.stall}`, headline: `custom_id: ${labelOf(item)} · result.type: "succeeded"\n${item.answer}`, raw: true, fresh,
    facts: [["stop_reason", `"${item.stop}" · ${item.used ?? 0} of ${item.room ?? room} tokens used`], ["ID box on the scan", idBox(item.scanId)]],
    papers: [roomPaper, scanPaper, importerPaper],
  };
  return {
    kind: `What came back · ${item.stall}`, raw: true, fresh,
    headline: `custom_id: ${labelOf(item)}\n${resultFields(item.result)}`,
    facts: [["Photo attached", `${item.photo} MB`], ["Charged", "nothing"]],
    papers: [resultPaper, { title: "Image limit", text: "Each photo can be up to 10 MB on the Claude API." }, importerPaper],
  };
}

/** The third answer on a morning answer: fix the request (a new example in the handbook, or more room for the answer). */
function thirdOf(item: Freight): Route {
  if (familyOf(item) === "failed") return "hold";
  if (familyOf(item) === "night") return "repack";
  return item.concept === "cutoff" || item.twist === "cutoff" ? "repack" : "example";
}

type Wording = readonly [label: string, detail: string];
/** Each answer worded three ways (short, middle, long), as an answer to its question. Neither filing answer says which
 *  rule it follows, and "fix the request" is the same words whichever fix it turns out to be. */
function wordings(item: Freight, route: Route): readonly Wording[] {
  const own = rowOf(item), target = item.target ?? "";
  switch (`${familyOf(item)}:${route}`) {
    case "night:counter": return [["Answer it live", "a Messages request, back at once"], ["Send it live, straight away", "answered at once, at full price"],
      ["Send it straight to Claude as a live request", "answered at once, full price"]];
    case "night:truck": return [["On tonight's truck", "half price, back within a day"], ["Load it on the truck", "a batch: half price, back by morning"],
      ["Load it with the rest on the night truck", "half price, done within a day"]];
    case "night:repack": return [["Fix it at the bench", "change the request, then it rides"], ["Send it to the bench to fix", "then it rides tonight's truck"],
      ["Take it to the packing bench to fix", "change the request, then it rides"]];
    case "answer:next": return [[`On row ${target}`, "as the importer planned"], [`Let it go on row ${target}`, "the importer's pick"],
      [`Let the importer file it on ${target}`, "as planned, nothing changed"]];
    case "answer:post": return item.resend
      ? [[`Row ${own}`, "filed as it came back"], [`File it on row ${own}`, "written this morning"], [`Put it on row ${own} now`, "filed as it came back"]]
      : [[`Row ${own} instead`, "moved before it's written"], [`Move it over to row ${own}`, "changed before it's filed"],
        [`File it on row ${own} instead`, "moved before it's written"]];
    case "answer:example": case "answer:repack": return [["Not yet: fix the request", "it goes again on tonight's truck"], ["Don't file it yet; fix the request", "it goes again tonight"],
      ["Hold it back and fix the request first", "then it rides again tonight"]];
    case "answer:truck": case "failed:truck": return [["Resend it as it is", "same request, same label"], ["Back on tonight's truck unchanged", "under the label it left with"],
      ["Send it again tonight, as it was", "same request, same label"]];
    case "failed:hold": return [["Staff fix it first", "the request changes before it goes"], ["Fix it before it goes again", "staff change the request first"],
      ["Set it aside until someone fixes it", "then it goes again"]];
    case "failed:post": return [["Leave its row empty", "it failed, so it's finished"], ["Give up on this row", "nothing goes again"],
      ["Mark the row failed and move on", "it stays empty for good"]];
  }
  throw new Error(`${item.id}: no answer ${route}`);
}

export const routesOf = (item: Freight): readonly Route[] => ({
  night: ["counter", "truck", "repack"] as const,
  answer: [item.resend ? "truck" : "next", "post", thirdOf(item)] as const,
  failed: ["truck", "hold", "post"] as const,
})[familyOf(item)];

export type Answer = { route: Route; label: string; detail: string };
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const size = ([label, detail]: Wording) => label.length + detail.length;

/**
 * Three answers, each a route worded as an answer to the question. The right one is never the longest (in words or in
 * letters); whether it is the shortest, in the middle or level with another changes from item to item, and so does where
 * it sits (first, second or third), so neither length nor place says which is right.
 */
export function answersOf(item: Freight): readonly Answer[] {
  const key = correctRoute(item);
  const others = routesOf(item).filter((route) => route !== key);
  const seed = hash(`${item.id}:${item.voice}:${item.phrasing}:${item.stall}`);
  const sets = [key, ...others].map((route) => wordings(item, route));
  // The shape wanted for this item: the key in the middle, level with another, or the shortest.
  const want = (["middle", "middle", "level", "shortest"] as const)[seed % 4];
  let best: { score: number; pick: readonly Wording[] } | null = null;
  for (let k = 0; k < sets[0].length; k += 1) for (let a = 0; a < sets[1].length; a += 1) for (let b = 0; b < sets[2].length; b += 1) {
    const pick = [sets[0][k], sets[1][a], sets[2][b]];
    const lengths = pick.map(([label]) => words(label));
    const [own, ...rest] = lengths;
    // Never the longest: in label words, and in letters with the detail.
    if (own > Math.max(...rest) || size(pick[0]) > Math.max(size(pick[1]), size(pick[2]))) continue;
    const shape = own < Math.min(...rest) ? "shortest" : rest.includes(own) ? "level" : "middle";
    const score = (shape === want ? 100 : 0) + ((k + a + b + seed) % 7);
    if (!best || score > best.score) best = { score, pick };
  }
  const pick = best?.pick ?? sets.map((set) => set[0]);
  const answers: Answer[] = [key, ...others].map((route, at) => ({ route, label: pick[at][0], detail: pick[at][1] }));
  // Where the right one sits turns with the item; the other two keep a stable order of their own.
  const slot = Math.floor(seed / 7) % 3;
  const rest = answers.slice(1);
  if (Math.floor(seed / 21) % 2) rest.reverse();
  rest.splice(slot, 0, answers[0]);
  return rest;
}

/** Where an answer acts in the room, named as the room labels it. */
export type PlaceName = { name: string; spot: Spot; row?: string };
export function placeOf(item: Freight, route: Route): PlaceName {
  switch (route) {
    case "counter": return { name: "Counter window", spot: "counter" };
    case "truck": return item.phase === "night" ? { name: "Night truck", spot: "truck" } : { name: "Resend pallet", spot: "resend" };
    case "repack": case "example": return { name: "Packing bench", spot: "bench" };
    case "hold": return { name: "Held for staff", spot: "held" };
    case "next": return { name: `Row ${item.target}`, spot: "shelf", row: item.target };
    case "post": return { name: `Row ${rowOf(item)}`, spot: "shelf", row: rowOf(item) };
  }
}

/** Where to look first: the same for every item that looks alike. */
const lookHints: Record<Look, string> = {
  counter: "Who is waiting for this answer, and for how long?",
  crate: "Read the label, the packing and when it's needed. Is anything off?",
  answer: "Check two things: the label against the row the importer picked, and the scan against Claude's answer.",
  failed: "Read what came back. Was the problem in our request, or on Anthropic's side?",
};
/** The rule, second: by what decides the item (a look-alike gets the rule that tells it apart). */
const ruleHints: Record<Concept, string> = {
  counter: "Most batches finish within an hour, some take up to a day. Nobody stands at a counter that long.",
  archive: "Nobody reads the archive before morning, and the truck costs half as much.",
  label: "A label may use letters, digits, dashes and underscores only.",
  prefix: "Claude can only reuse a start that's the same on every crate.",
  returned: "Answers come back in any order. Which row does its label name?",
  retry: "If the very same request went again, could it end differently?",
  invalid: "Look at the photo's size. Would it pass tomorrow night?",
  "vendor-id": "▒ means ink nobody can read: the vendor wrote an ID. An empty box means they didn't.",
  cutoff: "“Succeeded” only says an answer was made. Does this one look finished?",
};
/** A look-alike whose own kind's rule would point at the wrong answer gets the rule that tells the two apart: a crate
 *  someone is holding on the phone for (it looks like an archive crate), someone at the counter in no rush (it looks like
 *  someone waiting). */
const twistHints: Partial<Record<Concept, string>> = {
  archive: "Most crates wait for the morning. Is anyone waiting on this one right now?",
  counter: "Standing at the counter isn't the same as waiting. When did they say they'd read it?",
};
/** Where to look, then the rule. Never the answer. */
export const hintsOf = (item: Freight): readonly [string, string] =>
  [lookHints[item.look], (item.twist && twistHints[item.twist]) || ruleHints[item.twist ?? item.concept]];

/** The rule behind a right move, in the dock's plain words. */
export const rules: Record<Concept, string> = {
  counter: "Someone's waiting, so it goes live. A batch answers when it's done, not while they stand there.",
  archive: "Nobody's waiting, so it rides the batch at half price, under its label (custom_id).",
  label: "A label (custom_id) is letters, digits, - and _ only, 1 to 64 long.",
  prefix: "Claude reuses only an identical start. Handbook first, the cache mark after it, the stall's scan last.",
  returned: "Answers come back in any order. File each by its label (custom_id), never by its place in the pile.",
  retry: "A server error or an expired request made no answer and cost nothing. It can usually go again as it was, same label. Live, a 429 or 529 passes too: wait, then send it again.",
  invalid: "An invalid request fails the same way every time. Fix it before it goes again.",
  "vendor-id": "A smudged ID and an empty box need different follow-ups. Claude needs an example of each.",
  cutoff: "In a batch, “succeeded” only means an answer was made. Check why Claude stopped (stop_reason) before filing.",
};

/** Why the look-alike's usual answer was wrong here, said before the rule after a right pick. */
function whyNot(item: Freight): string | null {
  switch (item.twist) {
    case "label": return `${labelOf(item)} has an underscore, and labels may use them.`;
    case "prefix": return "Said the other way round, it's still the handbook first.";
    case "counter": return `${nameOf(item)} was at the counter, but said there's no rush.`;
    case "archive": return `It's a crate, but ${item.stall} is holding on the phone for it.`;
    case "vendor-id": return `The box on ${poss(item.stall)} scan really is empty, so missing is right.`;
    case "cutoff": return `It used ${item.used} of ${item.room} tokens, but it stopped at end_turn: it finished.`;
    case "retry": return item.liveError === "rate" ? "A 429 means wait: retry-after said 2 seconds, well inside the counter's 6."
      : "A 529 means Anthropic's servers were busy for a moment, not that the request was wrong.";
    case "invalid": return `The photo is big, but ${item.photo} MB is under the 10 MB limit.`;
  }
  return null;
}
export function ruleOf(concept: Concept, item?: Freight): string {
  const twist = item ? whyNot(item) : null;
  if (item?.liveError) return `${twist} Someone's waiting, so it goes live again after the wait. A 400 would fail again; a 429 or 529 passes.`;
  if (item && item.look === "counter" && concept === "archive") return `${twist ?? ""} Nobody's waiting, even at the counter. It rides the truck at half price.`.trim();
  return twist ? `${twist} ${rules[concept]}` : rules[concept];
}

/** What to look for, for the day's recap (never the rule). */
export const clues: Record<Concept, string> = {
  counter: "Who is waiting for the answer, and how long they'll wait.",
  archive: "Whether anyone is waiting at all.",
  label: "Every character in the label.",
  prefix: "What comes first in the crate.",
  returned: "The label on the answer, not its place in the pile.",
  retry: "What kind of failure came back.",
  invalid: "What kind of failure came back, and the photo's size.",
  "vendor-id": "The ID box on the scan beside what Claude said.",
  cutoff: "Why Claude stopped, not only that it succeeded.",
};
export const practise: Record<Concept, string> = {
  counter: "someone waiting at the counter", archive: "a crate nobody waits on", label: "a crate with a bad label", prefix: "a crate packed stall first",
  returned: "an answer back out of order", retry: "a crate back with a server error", invalid: "a crate back with an invalid request",
  "vendor-id": "a smudged ID read as missing", cutoff: "an answer cut off at max_tokens",
};

const defectWord = (item: Freight) => item.defect === "slash" ? "a slash" : item.defect === "space" ? "a space" : "a #";
const resultName = (item: Freight) => item.result === "expired" ? "An expired request" : "A server error";

/** Why a miss went wrong, about this item and the answer picked (plain first, under 30 words). */
export function missOf(item: Freight, route: Route): string {
  const own = rowOf(item), label = labelOf(item), name = nameOf(item);
  switch (kindOf(item)) {
    case "counter":
      if (item.liveError) return item.liveError === "rate"
        ? `A 429 asks you to wait: retry-after said 2 seconds, and ${name} was still there. Nothing in the request was wrong, so it goes live again.`
        : `A 529 means Anthropic's servers were busy for a moment, and ${name} was still there. Nothing in the request was wrong: wait briefly, then try live again.`;
      return item.look === "counter" ? `${name} was standing right there. The night truck can take hours; someone waiting needs a live request.`
        : `${item.stall} is holding on the phone for this one. Someone waiting needs a live request, not the truck.`;
    case "archive":
      if (item.look === "counter") return `${name} said there was no rush. Standing at the counter doesn't make it urgent; waiting does.`;
      if (item.twist === "label" && route === "repack") return `Underscores are allowed in a custom_id, so ${label} was fine as it was. It only needed loading.`;
      if (item.twist === "prefix" && route === "repack") return `Read the packing again: the handbook still comes first, the scan last. ${poss(item.stall)} crate was packed right.`;
      return route === "counter" ? `Nobody reads row ${own} before morning. On the truck it costs half as much and comes back under ${label}.`
        : `${poss(item.stall)} crate was ready to ride. On the truck it costs half as much and comes back under ${label}.`;
    case "label": return route === "truck" ? `The truck only takes labels of letters, digits, - and _. ${label} has ${defectWord(item)}, so it wouldn't take it.`
      : `Nobody's waiting on row ${own}, and ${label} still has ${defectWord(item)}. Fixed at the bench, it rides at half price.`;
    case "prefix": return route === "truck" ? `With ${poss(item.stall)} sheet in front, no two crates start the same, so none can reuse the handbook. The handbook goes first.`
      : `Nobody's waiting on row ${own}. Repacked with the handbook first, it rides at half price and shares the handbook.`;
    case "returned":
      if (route === "truck") return `${label} already came back finished. Sent again, it comes back a second time and row ${own} holds it twice.`;
      if (route === "next") return `It came back ${ordinal(item.arrival ?? 1)}, but its label says ${own}. The order answers come back in says nothing about whose they are.`;
      if (item.twist === "vendor-id") return `The box on ${poss(item.stall)} scan really is empty, so missing is right. It only needed filing on row ${own}.`;
      if (item.twist === "cutoff") return `It used ${item.used} of ${item.room} tokens, but stop_reason says end_turn: Claude finished. It only needed filing on row ${own}.`;
      return `${poss(item.stall)} answer was finished and matched the scan. It only needed filing on row ${own}.`;
    case "vendor-id": return route === "next" ? `Row ${item.target} is the wrong row, and the answer says missing for an ID that's there, just smudged.`
      : `${poss(item.stall)} ID is there, just smudged (${item.scanId}). Filed as missing, someone phones about an empty box. Claude needs an example of a smudged one.`;
    case "cutoff": return route === "next" ? `Row ${item.target} is the wrong row, and the answer stops mid-word anyway.`
      : route === "truck" ? `stop_reason said max_tokens: ${poss(item.stall)} record needs more than ${item.room} tokens. A resend only helps once the request allows more.`
      : `It says succeeded, but Claude stopped at max_tokens and the record ends mid-word. Give it more room and send it again.`;
    case "retry":
      if (item.twist === "invalid" && route === "hold") return `${item.photo} MB is under the 10 MB limit, and api_error is on Anthropic's side. It can go again as it was.`;
      return route === "hold" ? `Nothing in ${poss(item.stall)} request was wrong; the problem was on Anthropic's side. It can go again as it was, under ${label}.`
        : `${resultName(item)} made no answer and cost nothing. The same request can usually go again tonight, under ${label}.`;
    case "invalid": return route === "truck" ? `${poss(item.stall)} photo is ${item.photo} MB, over the 10 MB limit. Sent again unchanged, it's refused again; someone has to shrink it first.`
      : `Left empty, nobody hears that ${poss(item.stall)} photo is too big. Staff can shrink it, and then it rides again.`;
  }
}

/** Where to look in the room while the result is read. */
export function watchOf(item: Freight, route: Route): string {
  switch (route) {
    case "counter": return item.look === "counter" ? `Watch the counter: ${nameOf(item)} takes the answer and goes.` : "Watch the counter window: the reply goes out live.";
    case "truck":
      if (item.look === "counter") return kindOf(item) === "counter" ? `Watch the counter: ${nameOf(item)} is still waiting.` : `Watch ${nameOf(item)} wave and leave.`;
      return item.phase === "night" ? (kindOf(item) === "label" ? "Watch the truck: the crate ends up in the red square." : "Watch Dev carry the crate to the night truck.")
      : kindOf(item) === "invalid" ? "Watch the red square by the truck." : "Watch the resend pallet: the crate waits for tonight.";
    case "repack": case "example": return "Watch the packing bench.";
    case "hold": return "Watch the held-for-staff bin.";
    default: return "Watch the archive shelves: the row's slot says what landed there.";
  }
}

/** Where a move lands in the room. */
export type Spot = "counter" | "truck" | "bench" | "shelf" | "resend" | "held" | "refused" | "returns";
export function spotOf(item: Freight, route: Route): { spot: Spot; row?: string } {
  if (route === "truck") {
    if (item.phase === "night") return { spot: kindOf(item) === "label" ? "refused" : "truck" };
    return { spot: kindOf(item) === "invalid" ? "refused" : "resend" };
  }
  if (route === "next" && item.phase === "morning") return { spot: "shelf", row: item.target };
  if (route === "post" && item.phase === "morning") return { spot: "shelf", row: rowOf(item) };
  if (route === "next" || route === "post") return { spot: "returns" };
  return { spot: placeOf(item, route).spot };
}

// ---- Stage 2: the manifest -----------------------------------------------------------------------------------------------

export type SettingId = "transport" | "check" | "packing" | "join" | "stop" | "resubmit" | "examples";
export type Manifest = { counter: "live" | "truck" | null; archive: "live" | "truck" | null; check: string | null; packing: string | null;
  join: string | null; stop: string | null; resubmit: string | null; examples: string | null };
type Option = { id: string; label: string; detail: string };
export type Page = { id: SettingId; name: string; term: string; room: string; spot: Spot; line: string; question: string; hint: string;
  options: readonly Option[]; kinds: readonly Concept[]; who?: "inez" };

export const transportOptions: readonly Option[] = [
  { id: "live", label: "Live, right away", detail: "answered in seconds, full price" },
  { id: "truck", label: "On tonight's truck", detail: "half price, back within a day" },
];

/** One page per line of the manifest, each opening on the old import's line (brief §5). The line says what happened
 *  last week, never the rule. */
export const pages: readonly Page[] = [
  { id: "transport", name: "Who goes live, who rides the truck", term: "Messages API or Message Batches API", room: "the counter window and the night truck", spot: "counter",
    line: "Two kinds of work reach Claude every evening: people waiting at the counter, and work nobody reads till morning.",
    question: "How does each kind of work reach Claude?", hint: "Think of the vendor about to leave. How long would they wait for the truck?",
    options: transportOptions, kinds: ["counter", "archive"] },
  { id: "check", name: "Checking a label before it loads", term: "custom_id rules", room: "the packing bench", spot: "bench",
    line: "Last week the import sent a crate labelled order/A-201 to the bench before loading. It rode as order-A-201, a few minutes late.",
    question: "What happens to a crate whose label breaks the rules?", hint: "What would the truck have done with order/A-201 as it was?", kinds: ["label"],
    options: [
      { id: "load", label: "Load it as it is", detail: "the batch service sorts labels out" },
      { id: "repack", label: "Fix it at the bench first", detail: "letters, digits, - and _" },
      { id: "live", label: "Send it live instead", detail: "a live request needs no label" },
      { id: "staff", label: "Set it aside for staff", detail: "fixed by hand tomorrow morning" },
    ] },
  { id: "packing", name: "How every crate is packed", term: "prompt caching: a shared prefix, then cache_control", room: "the handbook on the packing bench", spot: "bench",
    line: "Every crate carries the handbook, 9,000 tokens long. The cache mark (cache_control) says where the shared start ends. Last week no crate reused it.",
    question: "What goes in front, and where does the cache mark go?", hint: "Which part is the same on every crate? Does it come first?", kinds: ["prefix"],
    options: [
      { id: "stall", label: "Stall sheet first, then handbook and mark", detail: "each crate starts with its stall" },
      { id: "after", label: "Handbook first, mark after the scan", detail: "the whole crate goes in the cache" },
      { id: "binder", label: "Handbook first, mark after it, scan last", detail: "every crate starts the same" },
      { id: "stall1h", label: "Stall sheet first, mark kept an hour", detail: "each copy lives longer" },
    ] },
  { id: "join", name: "Where answers are filed", term: "match results by custom_id", room: "the archive shelves", spot: "shelf",
    line: "Last week Dock Greens' tomatoes landed on another stall's row, though every answer said succeeded.",
    question: "Which row does an answer go on?", hint: "Remember an answer that came back third. Which row was it really for?", kinds: ["returned"],
    options: [
      { id: "arrival", label: "The next row in order", detail: "rows fill as answers come back" },
      { id: "stall", label: "The stall's newest row", detail: "matched by the stall name Claude read" },
      { id: "label", label: "The row its label names", detail: "matched by custom_id" },
    ] },
  { id: "stop", name: "Before an answer is filed", term: "check stop_reason, not only result.type", room: "the archive shelves", spot: "shelf",
    line: "Last week a row was filed with half a record. Its answer said succeeded.",
    question: "What does the dock check before it files an answer?", hint: "If a cut-off answer went again with the same room, how would it end?", kinds: ["cutoff"],
    options: [
      { id: "file", label: "Only that it says succeeded", detail: "every succeeded answer is filed" },
      { id: "check", label: "Why Claude stopped", detail: "cut-off answers go back with more room" },
      { id: "resend", label: "Why Claude stopped", detail: "cut-off answers go back as they were" },
    ] },
  { id: "resubmit", name: "Crates that came back without an answer", term: "retry server errors and expired requests; fix invalid ones", room: "the resend pallet", spot: "resend",
    line: "Some crates come back with an error, or expired. Last week one was refused two nights running.",
    question: "Which crates go back on tonight's truck?", hint: "Would the oversized photo pass if it went again unchanged?", kinds: ["retry", "invalid"],
    options: [
      { id: "failures", label: "Every crate that failed, as it was", detail: "invalid ones go too" },
      { id: "everything", label: "The whole night again", detail: "answers and all, just to be safe" },
      { id: "none", label: "Nothing goes back tonight", detail: "a failed row stays empty for good" },
      { id: "retryable", label: "Server errors and expired ones", detail: "invalid ones wait for a fix" },
    ] },
  { id: "examples", name: "The handbook's examples", term: "few-shot examples", room: "the handbook on the packing bench", spot: "bench", who: "inez",
    line: "Inez's staff check the register for a smudged ID and phone the stall about an empty box. Claude files both as missing.",
    question: "What goes into the handbook's examples?", hint: "Which two scans does Claude mix up? Do its examples tell them apart?", kinds: ["vendor-id"],
    options: [
      { id: "keep", label: "The one example it has", detail: "an empty box, filed as missing" },
      { id: "pair", label: "A smudged ID and an empty box", detail: "smudged is unreadable, empty is missing" },
      { id: "same", label: "A smudged ID beside the empty box", detail: "both filed as missing, to be consistent" },
      { id: "careful", label: "One line: “Be careful with vendor IDs”", detail: "no new examples" },
    ] },
];
export const pageOf = (id: SettingId) => pages.find((page) => page.id === id)!;

/** What a manifest line says, in the plain words of its option. */
export function lineLabel(page: SettingId, manifest: Manifest): string {
  if (page === "transport") {
    const word = (value: string | null) => value === "live" ? "live" : value === "truck" ? "the truck" : "not set";
    return `Waiting: ${word(manifest.counter)} · not waiting: ${word(manifest.archive)}`;
  }
  const value = manifest[page];
  const option = pageOf(page).options.find(({ id }) => id === value);
  if (!option) return "not set";
  return page === "stop" ? `${option.label}: ${option.detail}` : option.label;
}

export const emptyManifest = (): Manifest => ({ counter: null, archive: null, check: null, packing: null, join: null, stop: null, resubmit: null, examples: null });
/** The manifest a careful operator writes (used by the checks; never shown as an answer). */
export const soundManifest: Manifest = { counter: "live", archive: "truck", check: "repack", packing: "binder", join: "label", stop: "check", resubmit: "retryable", examples: "pair" };
/** The old import, as a manifest: everything on the truck as packed, positional rows, anything that says succeeded filed,
 *  every failure sent again as it was. It did check labels at the bench, so its line is right on that page. */
export const oldManifest: Manifest = { counter: "truck", archive: "truck", check: "repack", packing: "stall", join: "arrival", stop: "file", resubmit: "failures", examples: "keep" };

export const lineKeys = ["counter", "archive", "check", "packing", "join", "stop", "resubmit", "examples"] as const;
const optionsOf = (key: typeof lineKeys[number]): readonly Option[] => key === "counter" || key === "archive" ? transportOptions : pageOf(key).options;
export const manifestComplete = (manifest: Manifest) => lineKeys.every((key) => optionsOf(key).some(({ id }) => id === manifest[key]));

/** What the manifest does with each kind of situation: the per-kind rules it amounts to. */
export function manifestRules(manifest: Manifest): Record<Kind, Route> {
  const m = manifest;
  return {
    counter: m.counter === "live" ? "counter" : "truck",
    archive: m.archive === "live" ? "counter" : "truck",
    label: m.check === "repack" ? "repack" : m.check === "live" ? "counter" : m.check === "staff" ? "hold" : "truck",
    prefix: m.packing === "binder" ? "repack" : "truck",
    returned: m.resubmit === "everything" ? "truck" : m.join === "label" ? "post" : "next",
    retry: m.resubmit === "none" ? "post" : "truck",
    invalid: m.resubmit === "retryable" ? "hold" : m.resubmit === "none" ? "post" : "truck",
    "vendor-id": m.examples === "pair" ? "example" : "post",
    cutoff: m.resubmit === "everything" ? "truck" : m.stop === "check" ? "repack" : m.stop === "resend" ? "truck" : "post",
  };
}

/** Saved as `setting:<line>` keys. */
export const manifestToStored = (manifest: Manifest): Record<string, string> =>
  Object.fromEntries(lineKeys.map((key) => [`setting:${key}`, manifest[key] ?? "none"]));

/**
 * A saved manifest, old saves included. Before this mission was rebuilt the manifest had no "before filing" line and a few
 * options that are gone: a crate packed with no cache mark ("nomark") shares nothing, like the stall-first packing; the
 * examples "clean" and "staff" left smudged IDs read as missing, like keeping the one example. An old save that checked
 * every crate's max_tokens ("check: repack") checked why Claude stopped too. The invoice schema and posting rule went.
 */
export function storedToManifest(stored: Record<string, string | undefined> | null | undefined): Manifest {
  const manifest = emptyManifest();
  const renamed: Record<string, Record<string, string>> = { packing: { nomark: "stall" }, examples: { clean: "keep", staff: "keep" } };
  for (const key of lineKeys) {
    const raw = stored?.[`setting:${key}`];
    const value = raw ? renamed[key]?.[raw] ?? raw : undefined;
    if (value && optionsOf(key).some(({ id }) => id === value)) (manifest as Record<string, string | null>)[key] = value;
  }
  if (!manifest.stop && stored && !stored["setting:stop"] && stored["setting:check"]) manifest.stop = stored["setting:check"] === "repack" ? "check" : "file";
  return manifest;
}

/** A crate packed the way the manifest says: anything but the handbook first leaves every crate starting differently. */
function packed(item: Freight, binder: boolean): Freight {
  if (binder) return item;
  if (item.phase === "night" && item.look === "crate" && item.concept === "archive" && item.packing === "binder-first") return { ...item, packing: "stall-first" };
  if (item.concept === "label" && item.next) return { ...item, next: packed(item.next, binder) };
  return item;
}

/** A night on the manifest, judged by the pack. */
export function playNight(manifest: Manifest, customers: readonly DayCustomer<Freight>[], limits?: DayLimits): DayResult<Freight> {
  const binder = manifest.packing === "binder";
  return runDay(pack, manifestRules(manifest), customers.map((customer) => ({ ...customer, item: packed(customer.item, binder) })), limits) as DayResult<Freight>;
}
/** The old import on the same night (its packing applies to every crate, as it did). */
export const playOld = (customers: readonly DayCustomer<Freight>[], limits?: DayLimits) => playNight(oldManifest, customers, limits);
export const normalNight = () => nightFreight.day.normal();
export const bigNight = () => nightFreight.day.big();

/** The line of the manifest at fault for a step that went wrong, and why, in the learner's words. */
export function blameOf(step: DayStep<Freight>, manifest?: Manifest): { setting: SettingId; because: string } {
  const wrong = step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!;
  const item = wrong.item;
  const route = wrong.route as Route;
  switch (kindOf(item)) {
    case "counter": return { setting: "transport", because: `${item.vendor ?? item.stall} was waiting. The truck can take hours.` };
    case "archive": return { setting: "transport", because: "Nobody was waiting. Live, it cost twice as much." };
    case "label": return { setting: "check", because: "The truck wouldn't take a label with a slash." };
    case "prefix": return { setting: "packing", because: "No two crates started the same, so none could reuse the handbook." };
    case "returned": return route === "truck" ? { setting: "resubmit", because: "A crate that already landed rode again, so its row came in twice." }
      : { setting: "join", because: "Answers come back in any order. The label says whose row it is." };
    case "cutoff":
      if (route === "truck" && manifest?.resubmit === "everything") return { setting: "resubmit", because: "The whole night went again, the cut-off answer with the same room." };
      return route === "truck" ? { setting: "stop", because: "It stopped at max_tokens, and went again with the same room." }
        : { setting: "stop", because: "It said succeeded, but stopped at max_tokens. Half an answer got filed." };
    case "retry": case "invalid": return { setting: "resubmit", because: "A server error can usually go again; an oversized photo fails every time." };
    case "vendor-id": return { setting: "examples", because: "Claude still files a smudged ID as missing. It has never seen one labelled unreadable." };
  }
}
export const pageIds: readonly SettingId[] = pages.map(({ id }) => id);

// ---- A night as the dock sees it ----------------------------------------------------------------------------------------

/** One move on a played night, with what it cost: the moves of a night add up to its steps. */
export type DockEvent = { item: Freight; route: Route; correct: boolean; text: string; minutes: number; cents: number; stake: boolean;
  /** Which customer (step) it belongs to, its place in that step, and the round it happens in (0 the first night, 1 the
   *  first morning, 2 the second night, 3 the second morning). */
  step: number; at: number; round: number };

/**
 * Every move of a night in the order the dock sees them: everything loaded first, in the night's order; then the answers
 * in the order they came back; then anything that went again, the next morning. Each move carries its own minutes and
 * cents, so the live readings add up to the night's.
 */
export function eventsOf(steps: readonly DayStep<Freight>[]): DockEvent[] {
  const day = nightFreight.day;
  const events: DockEvent[] = [];
  steps.forEach((step, index) => {
    let round = 0;
    step.actions.forEach((action, at) => {
      const item = action.item;
      const route = action.route as Route;
      if (at > 0) {
        const before = step.actions[at - 1].item;
        round += before.phase !== item.phase ? 1 : item.phase === "morning" ? 2 : 0;
      }
      const outcome = nightFreight.consequence(item, route);
      events.push({ item, route, correct: action.correct, text: action.text, stake: !!outcome.stake, step: index, at, round,
        minutes: outcome.minutes + (day.routeMinutes[route] ?? 0),
        cents: (at === 0 ? day.personCents : 0) + (day.routeCents[route] ?? 0) + (outcome.cents ?? 0) });
    });
  });
  return events.sort((a, b) => a.round - b.round
    || (a.round % 2 ? (a.item.arrival ?? 0) - (b.item.arrival ?? 0) : 0)
    || a.step - b.step || a.at - b.at);
}

/** How many of a night's customers are finished once these events are shown (every move of theirs has been). */
export function finishedOf(events: readonly DockEvent[], shown: number) {
  const left = new Map<number, number>();
  for (const event of events) left.set(event.step, (left.get(event.step) ?? 0) + 1);
  for (const event of events.slice(0, shown)) left.set(event.step, left.get(event.step)! - 1);
  return [...left.values()].filter((count) => count === 0).length;
}

// ---- What the room shows -------------------------------------------------------------------------------------------------

export type SlotState = "empty" | "filed" | "misfiled" | "twice" | "half" | "wrong-status" | "left" | "tonight" | "staff";
export type Move = { item: Freight; route: Route; correct: boolean };

/** The freight dock in 3D (lib/scene/freight-room.ts reads it from RoomReaction.freight). */
export type FreightScene = {
  title: string;
  phase: "night" | "morning";
  /** Crates on tonight's truck (the latest 12); one that rides wrong is marked. */
  truck: readonly { label: string; bad: boolean }[];
  /** Crates the truck or the batch refused. */
  refused: number;
  /** People still at the counter without an answer, and answers given live. */
  waiting: number;
  live: number;
  /** Answers waiting on the conveyor, in the order they came back. */
  returns: readonly { label: string; tone: "ok" | "error" }[];
  /** Twelve archive rows from `first`. */
  first: number;
  shelf: readonly { label: string; state: SlotState }[];
  resend: number;
  held: number;
  /** Crates at the packing bench, and examples added to the handbook. */
  bench: number;
  examples: number;
  /** Crates that rode with the handbook first, of those that rode. */
  shared: { yes: number; of: number };
  /** The latest move, landing where it went (a row's slot when it landed on the shelves). */
  move: { id: number; spot: Spot; slot: number | null; bad: boolean } | null;
  /** The thing being decided now and where it is: at the counter, on the bench side of the dock, on the conveyor. */
  asking: { spot: Spot; slot: number | null; counter: boolean } | null;
  /** A stage-2 page's place. */
  look: Spot | null;
  /** A result is being read. */
  reviewing: boolean;
};

const rowNumber = (row: string | undefined) => Number((row ?? "").replace(/\D/g, "")) || 0;
/** The first row of the shelf window a row falls in (windows of twelve from `first`). */
export const windowOf = (row: number, first: number) => first + Math.floor((row - first) / 12) * 12;
export const slotOf = (row: string | undefined, first: number) => {
  const number = rowNumber(row);
  return number ? number - windowOf(number, first) : null;
};
/** The first row of a day by hand: every day's rows sit in one block of twelve from A-101. */
export const blockOf = (item: Freight) => {
  const number = rowNumber(rowOf(item)) || rowNumber(item.target) || 101;
  return 101 + Math.floor((number - 101) / 12) * 12;
};

/** The dock after these moves. `first` is the first row of the night (rows go in windows of twelve). */
export function freightScene(moves: readonly Move[], options: { title: string; first: number; current?: Freight | null; reviewing?: boolean;
  look?: Spot | null; pending?: readonly Freight[]; id?: number; phase?: "night" | "morning" }): FreightScene {
  const truck: { label: string; bad: boolean }[] = [];
  const rows = new Map<number, SlotState>();
  let refused = 0, waiting = 0, live = 0, resend = 0, held = 0, bench = 0, examples = 0, rode = 0, shared = 0;
  for (const { item, route, correct } of moves) {
    const kind = kindOf(item);
    const own = rowNumber(rowOf(item));
    if (item.look === "counter") {
      if (route === "counter") live += 1;
      else if (kind === "counter") waiting += 1;
      if (route === "truck") truck.push({ label: item.vendor ? first(item.vendor) : "counter", bad: !correct });
      continue;
    }
    if (item.phase === "night") {
      if (route === "truck") {
        if (kind === "label") refused += 1;
        else {
          truck.push({ label: labelOf(item).replace(/^order-/, ""), bad: !correct });
          rode += 1;
          if (item.packing === "binder-first") shared += 1;
        }
      }
      if (route === "counter" && item.waiting) live += 1;
      else if (kind === "counter") waiting += 1;
      if (route === "repack") bench += 1;
      if (route === "hold") held += 1;
      continue;
    }
    // Morning: an answer (or a crate with none) lands somewhere.
    if (route === "post") rows.set(own, correct ? "filed" : kind === "vendor-id" ? "wrong-status" : kind === "cutoff" ? "half" : "left");
    if (route === "next") rows.set(rowNumber(item.target), "misfiled");
    if (route === "truck") {
      if (kind === "invalid") refused += 1; else resend += 1;
      if (kind === "returned") rows.set(own, "twice");
      else if (kind !== "invalid" && !rows.has(own)) rows.set(own, "tonight");
    }
    if (route === "hold") { held += 1; if (!rows.has(own)) rows.set(own, "staff"); }
    if (route === "example") { examples += 1; if (!rows.has(own)) rows.set(own, "tonight"); }
    if (route === "repack") { bench += 1; if (!rows.has(own)) rows.set(own, "tonight"); }
  }
  const last = moves.at(-1);
  const current = options.current ?? null;
  const phase = options.phase ?? (current ?? last?.item)?.phase ?? "night";
  // The window: the row being decided, else the latest row touched, else the night's first.
  const focusRow = current && current.phase === "morning" ? rowNumber(rowOf(current))
    : last && last.item.phase === "morning" ? rowNumber(last.route === "next" ? last.item.target : rowOf(last.item)) : options.first;
  const start = windowOf(focusRow || options.first, options.first);
  const shelf = Array.from({ length: 12 }, (_, index) => ({ label: `A-${start + index}`, state: rows.get(start + index) ?? "empty" as SlotState }));
  const landed = last ? spotOf(last.item, last.route) : null;
  const slotIn = (row: string | undefined) => { const number = rowNumber(row); return number && windowOf(number, options.first) === start ? number - start : null; };
  return {
    title: options.title, phase,
    truck: truck.slice(-12), refused, waiting, live,
    returns: (options.pending ?? []).filter((item) => item.phase === "morning").slice(0, 8)
      .map((item) => ({ label: labelOf(item).replace(/^order-/, ""), tone: item.result === "succeeded" ? "ok" : "error" })),
    first: start, shelf, resend, held, bench, examples,
    shared: { yes: shared, of: rode },
    move: last && landed ? { id: options.id ?? moves.length, spot: landed.spot, slot: landed.row ? slotIn(landed.row) : null, bad: !last.correct } : null,
    asking: current ? { spot: current.look === "counter" ? "counter" : current.phase === "night" ? "bench" : "returns",
      slot: current.phase === "morning" ? slotIn(rowOf(current)) : null, counter: current.look === "counter" } : null,
    look: options.look ?? null,
    reviewing: !!options.reviewing,
  };
}

/** Every move a night made, in the order the dock sees them. */
export const movesOf = (steps: readonly DayStep<Freight>[]): DockEvent[] => eventsOf(steps);

/** Harms and costs of these moves, counted the way the room, the live bar, the result and the headline count them. */
export function tallyMoves(moves: readonly DockEvent[]) {
  const count = (test: (move: DockEvent) => boolean) => moves.filter(test).length;
  const misfiled = count(({ item, route }) => item.phase === "morning" && route === "next");
  const twice = count(({ item, route }) => item.phase === "morning" && route === "truck" && kindOf(item) === "returned");
  const half = count(({ item, route }) => route === "post" && kindOf(item) === "cutoff");
  const wrongStatus = count(({ item, route }) => route === "post" && kindOf(item) === "vendor-id");
  const scene = freightScene(moves, { title: "", first: 0 });
  return {
    late: count(({ item, route }) => kindOf(item) === "counter" && route !== "counter"),
    misfiled, twice, half, wrongStatus,
    /** Rows to fix: answers on the wrong row or on a row twice, half answers filed, smudged IDs filed as missing (the stake). */
    wrongRows: misfiled + twice + half + wrongStatus,
    refused: scene.refused,
    shared: scene.shared,
    minutes: moves.reduce((sum, move) => sum + move.minutes, 0),
    cents: moves.reduce((sum, move) => sum + move.cents, 0),
  };
}
/** A whole night's tally. */
export const tallyOf = (steps: readonly DayStep<Freight>[]) => ({ ...tallyMoves(eventsOf(steps)), crates: steps.filter(({ actions }) => actions[0].item.look === "crate").length });

/** The rows to fix on a night, part by part: the parts always add up to the stake ("wrong row" counts only misfiles). */
export function rowsToFix(tally: ReturnType<typeof tallyMoves>) {
  const parts = [
    { count: tally.misfiled, one: "on the wrong row", many: "on the wrong row" },
    { count: tally.half, one: "half answer filed", many: "half answers filed" },
    { count: tally.wrongStatus, one: "smudged ID filed as missing", many: "smudged IDs filed as missing" },
    { count: tally.twice, one: "row filed twice", many: "rows filed twice" },
  ];
  return { total: parts.reduce((sum, { count }) => sum + count, 0), parts: parts.filter(({ count }) => count > 0).map(({ count, one, many }) => `${count} ${count === 1 ? one : many}`) };
}
/** The old import's night in one line, every number counted the way the room and the bar count it. */
export function oldNightLine(tally: ReturnType<typeof tallyOf>, money: (cents: number) => string) {
  const rows = rowsToFix(tally);
  const unshared = tally.shared.of - tally.shared.yes;
  return `The old import on the same night: ${tally.late} left waiting; ${rows.total} ${rows.total === 1 ? "row" : "rows"} to fix${rows.parts.length ? ` (${rows.parts.join(", ")})` : ""}; ${tally.refused} crates refused; the handbook stored again on ${unshared} crates at ${stallFirstCents}¢ each; ${tally.minutes} minutes of cleanup and ${money(tally.cents)} spent.`;
}

export type { Concept, Freight, Kind, Route };
