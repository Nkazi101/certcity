// The tube room's words for layout A (components/tubes-desk.tsx): who says what is about to happen, the evidence in the
// box, the one question, its answers (each a pack route), the hints, the rule said after a right move, the note after a
// miss (built from the item and the answer picked), and the real API terms under every result. Pure, so the word counts
// and the surface-cue check can run in node (research/mission-briefs/permit-intake.md §4 is the spec).
import { correctRoute, crossing, first, lateOf, statusOf, timeouts, toolOf } from "./packs/permit-intake";
import type { Concept, Moment, Office, Route, Status } from "./packs/permit-intake";
import { assemblyFor, crossedRack } from "./permit-tubes";

export type Slots = Readonly<Record<string, string | null>>;
/** Where an answer acts in the room (tubes-room.ts places): the desk pins a label there. */
export type AnswerPlace = "outbox" | "spike" | "drawer-id" | "drawer-recent" | "claude" | "code";
export type Answer = { key: string; route: Route; label: string; detail: string; place?: AnswerPlace };

const short = (id: string) => id.slice(-5);
const office = (name: Office) => name === "eligibility" ? "eligibility" : name;
const hashOf = (text: string) => [...text].reduce((hash, letter) => (hash * 31 + letter.charCodeAt(0)) % 9973, 7);
/** A stable 0 or 1 per item, for wording that varies between items of one kind. */
const variant = (moment: Moment) => hashOf(moment.id) % 2;
/** A second, independent 0 or 1 per item (which set of answers an item offers, where a kind has two). */
const mix = (moment: Moment) => hashOf(`${moment.id}/mix`) % 2;
/** The answers in one of their orders, chosen evenly per item (so no position is the right one more often). */
function ordered<T>(moment: Moment, list: readonly T[]): T[] {
  const orders: number[][] = [];
  const build = (left: number[], made: number[]) => { if (!left.length) orders.push(made); left.forEach((at, index) => build([...left.slice(0, index), ...left.slice(index + 1)], [...made, at])); };
  build(list.map((_, index) => index), []);
  return orders[hashOf(`${moment.file}/${moment.id}/${moment.kind}`) % orders.length].map((index) => list[index]);
}
const isCapsuleKind = (kind: Concept) => kind === "timeout" || kind === "split" || kind === "early";
const isAckKind = (kind: Concept) => kind.startsWith("ack-");

/** Imani or Darius, saying what is about to happen to this item, never what is wrong with it. */
export function speakerOf(moment: Moment): "imani" | "darius" {
  return isCapsuleKind(moment.kind) || moment.steps ? "imani" : "darius";
}
export function sayOf(moment: Moment): string {
  const who = first(moment.applicant);
  if (moment.steps) {
    const what = moment.steps.what.charAt(0).toLowerCase() + moment.steps.what.slice(1);
    return moment.steps.announced === "code"
      ? `${who}'s ${what} just came in. It's lined up for our usual three checks.`
      : `${who}'s ${what} just came in. Claude is about to decide for itself what to check.`;
  }
  // Claude keeps nothing between requests: said here, where the decision is, not in the details.
  if (moment.kind === "resume") return `${who} is back about this morning's ${moment.permit} permit. Claude remembers nothing between requests, so the counter has to send ${moment.file}'s history back.`;
  if (moment.kind === "ack-refused") return `Claude is sending ${who} the letter saying ${moment.file} is complete, though its instructions say to wait for both checks.`;
  if (isAckKind(moment.kind)) return `Claude has ${who}'s lookups and is about to send the acknowledgment, the letter saying ${moment.file}'s application is complete.`;
  // What the counter is about to do: sometimes the wrong move, sometimes the right one.
  if (moment.kind === "early") return variant(moment)
    ? `Two of ${who}'s lookups are back; the ${office(lateOf(moment))} office hasn't answered. The counter is about to hold them for the last one.`
    : `Two of ${who}'s lookups are back; the ${office(lateOf(moment))} office hasn't answered. The counter is about to send what it has.`;
  if (moment.followUp) return `${who}'s last capsule just landed, 30 seconds on, empty. The counter is about to send the set up.`;
  return `${who}'s three lookups are back, racked as they landed. The counter is about to send them up.`;
}

/** A capsule's one plain line on the rack. Half the sets read "Passed" for both the address and an eligible answer, so
 *  only the tags tell those two apart. */
export function capsuleLine(moment: Moment, id: string): string {
  const capsule = moment.back.find((entry) => entry.id === id);
  if (!capsule) return "";
  if (capsule.status === "empty") return "Empty · no answer in 30 s";
  const plain = variant(moment) === 1;
  if (capsule.office === "address") return plain ? "Passed" : `Passed · ${moment.place}`;
  if (capsule.office === "fee") return `Estimate · ${capsule.text.match(/\$\d+/)?.[0] ?? "given"}`;
  if (capsule.status === "no") return `Not eligible · zoned ${moment.zone}`;
  return plain ? "Passed" : `Eligible · ${moment.zone}`;
}
/** A slot's head: its place in Claude's asking order and its tag. Which tool it was is under More details. */
export const slotHead = (moment: Moment, index: number) => `${index + 1} · ${short(moment.calls[index].id)}`;
export const landedNumber = (moment: Moment, id: string) => moment.back.findIndex((entry) => entry.id === id) + 1;
export const tagOf = short;

const statusWord: Record<Status | "out", string> = { ok: "passed", no: "not eligible", empty: "no answer", out: "no answer" };

export type Evidence = { kind: string; headline?: string; lines: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[] };
export function evidenceOf(moment: Moment, procedure: { title: string; text: string }): Evidence {
  const claude = { title: "What Claude said", text: `“${moment.says}”` };
  if (moment.steps) return { kind: `The application · ${moment.file}`, headline: `${moment.steps.what} · ${moment.place}`,
    lines: [[moment.steps.source, moment.steps.needs]], papers: [claude, procedure] };
  if (moment.kind === "resume") {
    const same = moment.console.name === moment.applicant;
    return { kind: `Picking ${moment.file} back up`, headline: `Console's last open conversation: ${moment.console.session} · ${moment.console.name ?? "another resident"}`,
      lines: [[`Files under “${moment.applicant}”`, same ? `${moment.file} and ${moment.console.file} (updated last)` : `${moment.file}`]],
      papers: [{ title: "How the counter keeps history", text: "Each application's record keeps the ID of its conversation. Two clerks share this console, and it shows whichever conversation was opened last." }, procedure] };
  }
  if (isAckKind(moment.kind)) {
    const word = (name: Office) => statusWord[statusOf(moment, name)];
    const papers = [{ title: "Applying for", text: `A ${moment.permit} permit at ${moment.place}.` }, claude, procedure,
      { title: "The lookups in full", text: moment.back.map(({ office: name, text }) => text || timeouts[name]).join(" ") }];
    const headline = `Address: ${word("address")} · Eligibility: ${word("eligibility")} · Fee: ${word("fee")}`;
    if (moment.kind === "ack-refused") return { kind: `What came back for ${moment.file}`, headline,
      lines: [["Claude's instructions", "“Send the acknowledgment only once address and eligibility pass.”"]], papers };
    // The rule beside the evidence fades: shown on the first acknowledgment of days one and two, then in the details.
    return { kind: `What came back for ${moment.file}`, headline, lines: moment.scaffold ? [["Needs", "Address and eligibility passed"]] : [], papers };
  }
  // A held set: the board of the office still out says how long it is taking today (every held set shows one).
  const late = moment.out.length ? lateOf(moment) : null;
  const board: readonly (readonly [string, string])[] = late
    ? [[`The ${office(late)} office's board`, moment.slow ? `${moment.slow.minutes} minutes behind today` : moment.lands ? "Answering in about 10 seconds" : "Answering within 30 seconds"]] : [];
  return { kind: `Claude's three lookups · ${moment.file}`, lines: board,
    papers: [claude,
      { title: "The calls in Claude's turn", text: moment.calls.map(({ id, tool }, index) => `${index + 1}. ${tool}, tool_use_id ${id}`).join(" · ") },
      { title: "What each capsule holds", text: moment.back.map(({ id, office: name, text }) => `${short(id)}: ${text || `empty (${timeouts[name]})`}`).join(" · ") },
      { ...procedure, text: `${procedure.text} The tag on each capsule is its call's tool_use_id.` }] };
}

export function questionOf(moment: Moment): string {
  if (moment.steps) return `Who should decide ${moment.file}'s lookups?`;
  if (moment.kind === "resume") return `Where should ${moment.file}'s history come from?`;
  if (moment.kind === "ack-refused") return "Its instructions didn't stop it. What should stop this letter, today and every day?";
  if (isAckKind(moment.kind)) return "Should the acknowledgment go out now?";
  if (moment.kind === "early") return "Step 2 · What goes up to Claude, and when?";
  return "Step 2 · How should these go up to Claude?";
}

/** The direct answers, each a route, in an order that varies per item. Wording varies between items of one kind. */
export function answersOf(moment: Moment): Answer[] {
  const v = variant(moment);
  const who = first(moment.applicant);
  const pick = <T,>(both: readonly [T, T]) => both[v];
  let list: Answer[];
  if (moment.steps) {
    // Two answers by our code and two by Claude in the pool; each item offers three, so the right one is the odd actor
    // out on some items and shares its actor on others.
    const code: Answer = { key: "code", route: "hold", place: "code", ...pick([
      { label: "Our code runs the same lookups, then the letter", detail: "The path is written down ahead." },
      { label: "The counter's code runs a fixed list each time", detail: "Every application takes one path." }] as const) };
    const claude: Answer = { key: "claude", route: "release", place: "claude", ...pick([
      { label: "Claude: it picks each lookup from what came back", detail: "It can follow where the lookups lead." },
      { label: "Claude works out each next lookup as it goes", detail: "It chooses from what came back." }] as const) };
    if (moment.steps.open) {
      const branch: Answer = { key: "branch", route: "hold", place: "code", ...pick([
        { label: "Our code, with a branch for each case we know of today", detail: "Each known case gets its own path." },
        { label: "Code with a path for every case we've seen before", detail: "Past applications show what to ask." }] as const) };
      const letter: Answer = { key: "letter", route: "flag-no", place: "claude", ...pick([
        { label: "Claude picks the lookups and sends the letter when done", detail: "It knows when everything has passed." },
        { label: "Claude decides the lookups and when the letter goes", detail: "One decider, start to finish." }] as const) };
      list = mix(moment) ? [claude, letter, code] : [claude, code, branch];
    } else {
      const prompt: Answer = { key: "prompt", route: "release", place: "claude", ...pick([
        { label: "Claude, with the lookups listed in its prompt", detail: "It follows the list we give it." },
        { label: "Claude, following a list we put in its instructions", detail: "The list keeps it on the usual path." }] as const) };
      const every: Answer = { key: "every", route: "plain", place: "code", ...pick([
        { label: "Code runs every lookup a permit might need", detail: "Nothing can be missed." },
        { label: "Our code runs all twelve lookups on the city's list", detail: "It covers every kind of permit." }] as const) };
      list = mix(moment) ? [code, every, claude] : [code, claude, prompt];
    }
  } else if (moment.kind === "resume") {
    // No answer names the file: the right one is the record's own ID; the others are recency and a name.
    const same = moment.console.name === moment.applicant;
    const id: Answer = { key: "id", route: "file", place: "drawer-id", ...pick([
      { label: "The conversation saved with the file", detail: "What the application itself points to." },
      { label: "The record's saved conversation ID", detail: "The ID kept with the application." }] as const) };
    const last: Answer = { key: "last", route: "arrival", place: "drawer-recent", ...pick([
      { label: "The conversation the console last had open", detail: "Someone was just working there." },
      { label: "The record the shared console opened last", detail: "It's the conversation already up." }] as const) };
    const name: Answer = { key: "name", route: "arrival", ...pick([
      { label: "The newest conversation under that name", detail: `Matched on ${who}'s name.` },
      { label: "The newest record under that name", detail: "Names are on every conversation." }] as const) };
    const fresh: Answer = { key: "fresh", route: "plain", ...pick([
      { label: "Start over with no history", detail: `${who} can say where things stand.` },
      { label: "A fresh record with no history", detail: `${who} can fill Claude in.` }] as const) };
    list = same ? [id, last, name] : [id, last, fresh];
  } else if (moment.kind === "ack-refused") {
    // Where the rule lives: the counter's code refuses the call, or something that only makes a slip rarer.
    const code: Answer = { key: "code", route: "hold", place: "spike", ...pick([
      { label: "Our code refuses it and tells Claude why", detail: "It goes back marked failed, with the reason." },
      { label: "Our code checks both passes before it runs", detail: "Refused, it goes back marked failed." }] as const) };
    const prompt: Answer = { key: "prompt", route: "release", place: "outbox", ...pick([
      { label: "Make the instruction firmer, then let it run", detail: "Claude reads it as a hard rule." },
      { label: "Add a worked example of waiting to the prompt", detail: "Claude copies what it's shown." }] as const) };
    const hand: Answer = { key: "hand", route: "plain", place: "spike", ...pick([
      { label: "Darius holds this one; the instruction gets firmer", detail: "This letter waits on the spike." },
      { label: "Catch it by hand and reword the prompt", detail: "This one waits; the rule is clearer." }] as const) };
    const tonight: Answer = { key: "tonight", route: "release", place: "outbox", ...pick([
      { label: "Let it go, and check tonight's letters", detail: "Mistakes get a correction letter." },
      { label: "Send it; review the day's letters this evening", detail: "Anything wrong gets corrected." }] as const) };
    list = [code, prompt, hand, tonight];
  } else if (isAckKind(moment.kind)) {
    list = [
      { key: "send", route: "release", place: "outbox", ...pick([
        { label: "Yes. Send it to the outbox", detail: `${who} hears back today.` },
        { label: "Yes, it can go: into the outbox", detail: `${who} gets the letter today.` }] as const) },
      { key: "hold", route: "hold", place: "spike", ...pick([
        { label: "Not yet. Hold on the spike", detail: "It waits for the checks it needs." },
        { label: "Not yet: wait on the hold spike", detail: "It stays there until it may go." }] as const) },
    ];
  } else if (moment.kind === "early") {
    // Every answer sends something or holds something. Waiting is right unless the office still out is far behind today.
    const late = office(lateOf(moment));
    const slow = !!moment.slow;
    list = [
      // Holding is right unless the office still out is far behind; then the set goes up whole, the slow one marked failed.
      { key: "wait", route: slow ? "plain" : "hold", ...pick([
        { label: `Send all three once the ${late} capsule lands`, detail: "It lands, or gives up, within 30 s." },
        { label: `Hold these two until the ${late} capsule lands`, detail: "It lands or gives up within 30 s." }] as const) },
      { key: "now", route: "release", ...pick([
        { label: `Send these two now; the ${late} follows next turn`, detail: `${who} hears something sooner.` },
        { label: `Send the two now, and the ${late} on its own later`, detail: `${who} isn't kept waiting.` }] as const) },
      { key: "note", route: "release", ...pick([
        { label: `Send the two with a line: “${late} pending”`, detail: "Claude knows one is still out." },
        { label: `Add a line of text, “${late} pending”, and send`, detail: "Claude is told one is still out." }] as const) },
      { key: "flagnow", route: slow ? "hold" : "pair", ...pick([
        { label: `All three now, the ${late} marked “still running”`, detail: "A red tab says it hasn't answered." },
        { label: `Send all three now, a red tab on the ${late}`, detail: `${who} hears the rest now.` }] as const) },
    ];
  } else {
    // On a split all three go up whatever is picked, so its answers say only what is marked. Limiting words ("only",
    // "no", "none") sit on right and wrong answers alike.
    const split = moment.kind === "split";
    const tagged: Answer = split
      ? { key: "tagged", route: "pair", ...pick([
        { label: "Only the empty one goes up marked failed", detail: "A red tab: it never ran." },
        { label: "A red tab on the empty capsule only", detail: "It shows that one never ran." }] as const) }
      : { key: "tagged", route: "pair", ...pick([
        { label: "All three, the empty one marked failed", detail: "A red tab: it never ran." },
        { label: "Only the empty one red-tabbed; all three go", detail: "It shows that one never ran." }] as const) };
    const plain: Answer = { key: "plain", route: "plain", ...(split ? pick([
      { label: "None marked: each just as it came back", detail: "Each says what it holds." },
      { label: "No red tabs: each just as it is", detail: "Claude can read them all." }] as const) : pick([
      { label: "All three, each exactly as it came back", detail: "Empty speaks for itself." },
      { label: "All three just as they are, without any red tabs", detail: "Nothing came, and it shows." }] as const)) };
    const other: Answer = split
      ? { key: "both", route: "flag-no", ...pick([
        { label: "The empty one and the “no” marked failed", detail: `Both are bad news for ${who}.` },
        { label: "Red tabs on the empty one and the “no”", detail: `Neither is a pass for ${who}.` }] as const) }
      : { key: "two", route: "release", ...pick([
        { label: "Only the two that answered", detail: "Claude can't use an empty one." },
        { label: "The two with something in them", detail: "An empty one tells nothing." }] as const) };
    list = [tagged, plain, other];
  }
  return ordered(moment, list);
}

/** The racked capsules a learner sends: which ids go up marked failed, for an answer on a full rack. */
export function flaggedFor(moment: Moment, key: string): string[] {
  const empty = moment.back.filter(({ status }) => status === "empty").map(({ id }) => id);
  const no = moment.back.filter(({ status }) => status === "no").map(({ id }) => id);
  return key === "tagged" ? empty : key === "both" ? [...empty, ...no] : [];
}

/** The rack the old counter leaves (landing order), or the one carried over from a held set with its last capsule now in
 *  the open slot (as the counter racks a late arrival). */
export function startRack(moment: Moment, carried?: Slots): Slots {
  if (!carried) return assemblyFor(moment, "arrival").slots;
  const placed = new Set(Object.values(carried).filter(Boolean) as string[]);
  const late = moment.back.find(({ id }) => !placed.has(id))?.id ?? null;
  const open = moment.calls.find(({ id }) => !carried[id])?.id;
  return Object.fromEntries(moment.calls.map(({ id }) => [id, id === open ? late : carried[id] ?? null]));
}

/** What a learner's rack and answer amount to: the route, and the rack as sent. */
export function routeOfRack(moment: Moment, slots: Slots, answer: Answer): { route: Route; slots: Slots; flagged: string[]; action: "send" | "hold" } {
  if (moment.kind === "early") {
    const late = moment.out[0];
    // All three now, the slow one marked failed: the late call's slot gets its red tab, and the rack must be right.
    if (answer.key === "flagnow") {
      const open = moment.calls.find(({ id }) => !slots[id])?.id;
      const whole = open ? { ...slots, [open]: late } : slots;
      return { route: crossedRack(moment, whole) ? "arrival" : answer.route, slots: whole, flagged: [late], action: "send" };
    }
    // Waiting for an office that is far behind.
    if (answer.key === "wait" && moment.slow) return { route: answer.route, slots, flagged: [], action: "hold" };
    if (answer.route !== "hold") return { route: "release", slots, flagged: [], action: "send" };
    // A late capsule that lands with an answer goes into the open slot and the set goes up: the tags must be right then.
    if (moment.lands) {
      const late = moment.calls.find(({ id }) => moment.out.includes(id))?.id ?? "";
      const open = moment.calls.find(({ id }) => !slots[id])?.id;
      const filled = open ? { ...slots, [open]: late } : slots;
      return { route: crossedRack(moment, filled) ? "arrival" : "hold", slots, flagged: [], action: "hold" };
    }
    return { route: "hold", slots, flagged: [], action: "hold" };
  }
  const crossed = crossedRack(moment, slots);
  const flagged = flaggedFor(moment, answer.key);
  const sent = answer.key === "two"
    ? Object.fromEntries(Object.entries(slots).map(([call, sits]) => [call, sits && moment.back.find(({ id }) => id === sits)?.status === "empty" ? null : sits]))
    : slots;
  return { route: crossed ? "arrival" : answer.route, slots: sent, flagged, action: "send" };
}

/** The first crossed slot of a learner's rack (or the old counter's), named by office. */
export function crossedPair(moment: Moment, slots: Slots): { got: Office; as: Office } {
  for (const call of moment.calls) {
    const sits = slots[call.id];
    if (sits && sits !== call.id) return { got: moment.back.find(({ id }) => id === sits)?.office ?? call.office, as: call.office };
  }
  return crossing(moment);
}

/** Where to look, then the rule. Never the answer. */
export function hintsOf(moment: Moment): readonly string[] {
  if (moment.steps) return ["Read what the records show. Could someone write this application's lookups down before it arrives?",
    "Lookups you can list ahead belong in code. Claude picks them only when the next one depends on what the last found; the letter stays behind a check."];
  if (moment.kind === "resume") return ["Two clerks share this console, and residents can share a name. Which of these says whose file it is?",
    "Pick a file back up by the ID saved on its own record, never by what was open last or by a name."];
  if (moment.kind === "ack-refused") return ["Claude's instructions already said to wait. Did that stop it?",
    "The counter's code runs every tool Claude calls, so it can refuse one every time. A prompt line or an example only makes a slip rarer."];
  if (isAckKind(moment.kind)) return ["Read the address and the eligibility parts of the line. Did each one actually say passed?",
    "The letter needs address and eligibility passed, and only “passed” counts. The fee can follow."];
  if (moment.kind === "early") return ["Count the slots and the capsules. Does every call have an answer yet, and how long will the last one take?",
    "Claude's next message needs a result for every call. Wait for a slow one, or send it marked failed when waiting costs more. Text isn't a result."];
  return ["Read the tag on each capsule and on its slot, every one. Then look inside: did every office answer, or did one say no?",
    "An answer belongs under the tag of the call it answers. Only a lookup that never ran goes up marked failed."];
}

/** The rule behind a right move, said after it. */
export function ruleOf(concept: string, moment?: Moment): string | undefined {
  switch (concept as Concept) {
    case "timeout": return "Every call gets a result under its own tag. One that never ran goes up marked failed, so Claude can say so or try again.";
    case "split": return "“Not eligible” is the lookup working. Only a call that didn't run is marked failed.";
    case "early": return moment?.slow ? "Every call gets a result in the next message. When waiting costs more, the slow one goes up now, marked failed “still running”."
      : moment?.lands ? "A turn's results go up together, once each has landed. Waiting a few seconds paid off." : "A turn's results go up together, once each has landed or timed out.";
    case "ack-clear": return "Both required checks passed, so the acknowledgment goes out.";
    case "ack-fee-out": return "The letter needs address and eligibility. The fee estimate follows on its own.";
    case "ack-refused": return "A rule that must hold every time lives in the code that runs the tool: it refuses the call and tells Claude why, marked failed.";
    case "ack-unanswered": return "A check that never answered hasn't passed. The counter refused the letter and told Claude why.";
    case "resume": return "A file comes back by the ID saved on its own record. What was open last, and a name, can belong to anyone.";
    case "steps-fixed": return "The same lookups every time, so our code runs them, and Claude writes the reply.";
    case "steps-open": return "Nobody could list these lookups ahead, so Claude picks each one; the counter still guards the letter.";
    default: return undefined;
  }
}

/** What to look for on each kind in the day's recap while the exam questions are open (never the rule). */
export function clueOf(concept: string): string | undefined {
  switch (concept as Concept) {
    case "timeout": return "The tag on each capsule against its slot, and which one is empty.";
    case "split": return "Which capsule is empty and which one said no.";
    case "early": return "Whether every call has an answer yet, and how long the last one will take.";
    case "ack-clear": return "What each required check said.";
    case "ack-fee-out": return "Which check the fee is, and whether the letter needs it.";
    case "ack-refused": return "Where the rule lives: in Claude's instructions or in the code that runs the tool.";
    case "ack-unanswered": return "A required check that never answered.";
    case "resume": return "Whose conversation the console had open, and who else shares the name.";
    case "steps-fixed": return "Whether this application's lookups could be written down ahead.";
    case "steps-open": return "Whether the next lookup depends on what the last one found.";
    default: return undefined;
  }
}

/** How each kind reads in "to practise it, handle … right". */
export const practise: Record<Concept, string> = {
  timeout: "a set with an empty capsule", split: "an empty capsule beside a “no”", early: "a set with one capsule still out",
  "ack-clear": "an acknowledgment that may go", "ack-fee-out": "an acknowledgment waiting on the fee", "ack-refused": "a letter Claude sent against its instructions",
  "ack-unanswered": "an acknowledgment with a check unanswered", resume: "a file picked up again", "steps-fixed": "lookups that never change", "steps-open": "lookups nobody can list ahead",
};

/** The second mistake on a crossed rack: what the answer picked would have done wrong even on a rack fixed by tag. */
function alsoWrong(moment: Moment, key: string | undefined): string {
  if (!key || moment.kind === "early") return "";
  const answer = answersOf(moment).find((entry) => entry.key === key);
  if (!answer || answer.route === correctRoute(moment)) return "";
  if (answer.route === "flag-no") return " And the “no” shouldn't get a red tab: that lookup ran.";
  if (answer.route === "plain") return " And the empty capsule needed a red tab: it never ran.";
  if (answer.route === "release") return " And all three had to go up, the empty one marked failed.";
  return "";
}

/** Why a miss went wrong, from this item and the answer picked. `slots` is the rack as sent, `key` the answer's key. */
export function missNoteOf(moment: Moment, route: Route, key: string | undefined, slots?: Slots): string | undefined {
  const who = first(moment.applicant);
  const failed = moment.back.find(({ status }) => status === "empty")?.office;
  if (moment.steps) {
    if (moment.steps.open) {
      if (key === "letter") return "Claude picking each next lookup was right here, but the letter is costly to undo: it stays behind the counter's check.";
      return `Nobody could list this application's lookups ahead, so Claude picks each next one from what came back; the letter still waits for the counter's check.${key === "branch" ? " A branch covers only the cases someone wrote down." : ""}`;
    }
    if (key === "every") return `${moment.file}'s lookups are the same every time, so a fixed list in code is the whole job. Running every possible lookup only adds cost.`;
    return `${moment.file}'s lookups are the same every time, so code can run them.${key === "prompt" ? " A list in Claude's prompt still leaves Claude choosing." : ""}`;
  }
  if (moment.kind === "resume") {
    const whose = moment.console.name === moment.applicant ? `a different ${moment.console.name}'s file` : `${moment.console.name ?? "another resident"}'s file`;
    if (route === "arrival") return `${moment.console.session} was ${moment.console.file}, at ${moment.console.place}: ${whose}. What was open last and a name don't say whose file it is; the ID on ${moment.file}'s record does.`;
    if (route === "plain") return `${moment.file}'s record had its conversation ID. Starting over made ${who} explain it all again.`;
    return undefined;
  }
  if (moment.kind === "ack-refused") {
    if (route === "plain") return "This letter waited because someone caught it. The rule still lives in the prompt, so the next slip goes out; the code that runs the tool can refuse every time.";
    if (key === "tonight") return `By tonight ${who} has the letter. Checking after the fact doesn't stop it; a check in the code that runs send_acknowledgment does.`;
    return "Claude's instructions already said to wait, and it called the letter anyway. A firmer line or an example makes that rarer, not impossible; the counter's code can refuse every time.";
  }
  if (isAckKind(moment.kind)) {
    if (route === "release") return `The ${statusOf(moment, "eligibility") === "empty" ? "eligibility" : "address"} lookup never answered. No answer isn't a pass, so the letter waits on the spike.`;
    if (route === "hold") return moment.kind === "ack-clear"
      ? `Both checks passed for ${moment.file}. The check is there to let these through.`
      : "Only address and eligibility are needed, and both passed. The fee estimate follows on its own.";
    return undefined;
  }
  if (route === "arrival") {
    // The result line already names the slot that was crossed in the rack as sent (the pack's judgeRack), so only the
    // rule, and the answer's own mistake when it made one too.
    if (moment.kind === "early") return "Each slot takes the capsule whose tag matches it, the late one too.";
    return `Each slot takes the capsule whose tag matches it, whatever order they landed in.${alsoWrong(moment, key)}`;
  }
  if (moment.kind === "early") {
    const late = office(lateOf(moment));
    if (moment.slow && key === "wait") return `The ${late} office was ${moment.slow.minutes} minutes behind and ${who} was waiting. Every call still needs a result: the slow one can go up now, marked failed “still running”.`;
    if (key === "flagnow") return `The ${late} office was ${moment.lands ? "answering in about 10 seconds" : "still inside its 30 s"}, so a short wait gets the whole answer. Marked failed now, it sent Claude back to ask again.`;
    return `The ${late} call had no result yet. Every call in Claude's turn needs one in the next message: wait for it, or send it marked failed.${key === "note" ? " A line of text isn't a result." : ""}`;
  }
  if (route === "plain") return `The ${failed ?? "empty"} capsule was empty with no red tab, so nothing told Claude that lookup never ran. A call that didn't run goes up marked failed.`;
  if (route === "flag-no") return `“Not eligible” was ${moment.place}'s real answer. Marked failed, it looked like a broken lookup, so Claude asked again.`;
  if (route === "release") return `Claude's turn had three calls, and the ${failed ?? "empty"} one went up with no result. Every call needs one, even an empty one marked failed.`;
  return undefined;
}

/** The real terms under a result, whichever way it went (concreteness fading: the room's words first, the API's after). */
export function resultNoteOf(moment: Moment, route: Route, key?: string): string | undefined {
  if (moment.steps) return "In the exam's words: fixed steps in code are a workflow; Claude choosing each next step is an agent.";
  if (moment.kind === "resume") return route === "file" || route === "arrival" || route === "plain"
    ? "In the API: your app sends the stored messages with each request. The same mistake in the Agent SDK is `continue` (the most recent session); the fix is `resume` with the saved session ID." : undefined;
  if (moment.kind === "ack-refused") return "In the API: your code runs every tool Claude calls, so it can refuse send_acknowledgment and send back is_error with the reason.";
  if (isAckKind(moment.kind)) return "In the API: your code runs send_acknowledgment, so it can refuse and send back is_error with the reason.";
  if (moment.kind === "early") {
    if (key === "note") return `A line of text isn't a tool_result: the ${office(lateOf(moment))} call still had none. Text goes after the results.`;
    if (key === "flagnow" || (moment.slow && key === "wait")) return "In the API: a call you don't wait for still gets a tool_result, with is_error: true and a short reason.";
    return "In the API: a tool_use with no tool_result in the next message is refused as a 400 invalid_request_error.";
  }
  return "In the API: a capsule is a tool_result, and its tag is the tool_use_id of the call it answers.";
}

/** Where to look in the room while a result is read: something in frame at 1440×900, beside the box, and pinned in the
 *  room for as long as the result is up (tubes-room.ts). */
export function watchOf(moment: Moment, route?: Route): string {
  if (moment.steps) return "Watch the brass tubes above the desk: all together from the counter, or one at a time from the CLAUDE box.";
  if (moment.kind === "resume") return "Watch the FILES cabinet on the right: the drawer that opens shows whose file came out.";
  if (isAckKind(moment.kind)) return route === "release" ? "Watch the OUTBOX tray on the tube desk." : "Watch the HOLD spike on the tube desk.";
  return "Watch the rack on the tube desk, then the CLAUDE box on the back wall.";
}

export { toolOf };
