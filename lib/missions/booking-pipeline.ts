// Lucas Community Center's booking floor as a pipeline, not a line of people. A booking travels from the resident's
// request to the room calendar past five stations, in the order it meets them: the unclear-request arch (does the request
// say which room and hour?), the time check by the calendar lookup (are the times dates?), the papers gate (insurance, a
// key holder), the clash check just before book_room runs, and Sara's desk (a person, a waiver). By hand, just before a
// booking runs, you answer one question about it (stage 1's story logic lives here so the checks can read it). For
// graduation season you fit each station once (a check in code, a line in Claude's instructions, or nothing), and every
// booking goes the way the build sends it. Judgements come from the room-booking pack. Design:
// research/mission-briefs/room-booking.md. Pure logic; scripts/check-pipeline.cjs runs it.
import { roomBooking } from "./packs/room-booking";
import { callOf, clock, firstName, isVague, needsInsurance, roomName, RoomName, span } from "./packs/room-booking";
import { arranged } from "./arrange";
import type { Booking, Concept, Face, Look, Route } from "./packs/room-booking";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";

export type StationId = "unclear" | "times" | "papers" | "calendar" | "exceptions";
export const stations: readonly { id: StationId; label: string; catches: Route; detail: string }[] = [
  { id: "unclear", label: "Unclear request", catches: "ask", detail: "does the request say which room and which hour?" },
  { id: "times", label: "Time check", catches: "fix", detail: "beside the calendar lookup: are its times dates?" },
  { id: "papers", label: "Papers gate", catches: "hold", detail: "insurance for the Hall and Annex; a key holder after 9 pm" },
  { id: "calendar", label: "Clash check", catches: "block", detail: "just before book_room runs: is the room already taken?" },
  { id: "exceptions", label: "Sara's desk", catches: "staff", detail: "a resident asking for a person, or a fee waiver" },
];
export const stationIds = stations.map(({ id }) => id);
export const stationFor = (id: StationId) => stations.find((station) => station.id === id)!;
/** By hand: catching a booking at a station is that station's route; letting it run is booking it. */
export const catchRoute = (station: StationId | "run"): Route => station === "run" ? "book" : stationFor(station).catches;
/** Where a route acts on the floor (the three ways to Sara all end at her desk). */
export function stationOfRoute(route: string): StationId | "run" {
  if (route === "log" || route === "split") return "exceptions";
  return stations.find(({ catches }) => catches === route)?.id ?? "run";
}

/** What can be fitted at each station for graduation season. "none" is how the old desk runs at every station. */
export const pieces: Record<StationId, readonly { id: string; label: string; detail: string; code?: string }[]> = {
  unclear: [
    // Labels stay within about 20 characters and details within a line, so each page's choices sit in one row.
    { id: "ask", label: "Claude asks once", detail: "then books their answer" },
    { id: "bigger", label: "Book the bigger room", detail: "no question asked" },
    { id: "sara", label: "Sara works it out", detail: "it goes to the front desk" },
    { id: "none", label: "Nothing here", detail: "Claude books its best guess" },
  ],
  times: [
    { id: "post-hook", label: "A hook converts them", detail: "as each reply comes back", code: "PostToolUse" },
    { id: "prompt", label: "Ask Claude to convert", detail: "a line in its instructions" },
    { id: "pre-reject", label: "Refuse timestamps", detail: "a hook denies the booking", code: "PreToolUse" },
    { id: "none", label: "Nothing here", detail: "Claude converts them itself" },
  ],
  papers: [
    { id: "gate-live", label: "Before each booking", detail: "a hook reads today's records", code: "PreToolUse" },
    // A PreToolUse hook too, but it checks a copy of the records made when the chat began (a SessionStart hook can only add
    // context; it can't stop a later call), so a key holder who withdraws mid-chat slips past it.
    { id: "gate-session", label: "Once, at chat start", detail: "a hook checks a copy made then", code: "PreToolUse" },
    { id: "prompt", label: "Ask Claude to check", detail: "a line in its instructions" },
    { id: "none", label: "Nothing here", detail: "Claude books on its word" },
  ],
  calendar: [
    { id: "pre-hook", label: "Check the calendar", detail: "a hook denies a taken room", code: "PreToolUse" },
    { id: "block-hall", label: "Stop all Hall bookings", detail: "a hook denies every one", code: "PreToolUse" },
    { id: "prompt", label: "Ask Claude to check", detail: "a line in its instructions" },
    { id: "none", label: "Nothing here", detail: "Claude trusts its first look" },
  ],
  exceptions: [
    { id: "handoff", label: "Person requests and waivers", detail: "a summary each; a waiver's booking still runs" },
    { id: "upset-too", label: "Those, and annoyed people", detail: "a summary for each" },
    { id: "chat-log", label: "Those two, with the chat", detail: "the whole chat; bookings wait" },
    // "Nothing here" is also the "Claude does the rest" answer (it waives fees itself), so the page keeps four choices in
    // one row at 1440×900. A build saved with the retired "claude" piece reopens with this page blank.
    { id: "none", label: "Nothing here", detail: "Claude waives fees; a person gets the chat" },
  ],
};

export type Build = Record<StationId, string | null>;

/** A page's choices as the learner sees them: shuffled per page so the sound piece never sits in one place, "Nothing here"
 *  always last. */
export function pageOptions(id: StationId) {
  const fitted = pieces[id].filter((piece) => piece.id !== "none");
  return [...arranged(`floor:${id}`, fitted, (piece) => piece.id), ...pieces[id].filter((piece) => piece.id === "none")];
}

/** What a fitted piece physically is: a check that can stop a booking, a line that only advises, or nothing in the way. */
export function pieceKind(piece: string | null): "enforced" | "soft" | "none" {
  if (!piece || piece === "none" || piece === "bigger") return "none";
  return piece === "prompt" ? "soft" : "enforced";
}
export const fittedOf = (build: Build) => Object.fromEntries(stations.map(({ id }) => [id, pieceKind(build[id])])) as Record<StationId, ReturnType<typeof pieceKind>>;
/** Nothing picked yet (a first visit's blank pages). */
export const emptyBuild = (): Build => ({ unclear: null, times: null, papers: null, calendar: null, exceptions: null });
/** The build a careful coordinator fits (used by the checks; never shown as an answer). */
export const soundBuild: Build = { unclear: "ask", times: "post-hook", papers: "gate-live", calendar: "pre-hook", exceptions: "handoff" };
/** The old desk: nothing at any station. Every booking ran as Claude wrote it; a resident who asked for a person reached
 *  Sara with the chat log. The same as the pack's replacedRoute. */
export const oldBuild: Build = { unclear: "none", times: "none", papers: "none", calendar: "none", exceptions: "none" };

/** Where a booking stops in a build: the first station (in the floor's order) whose piece catches it, or the calendar. */
export function stopIn(booking: Booking, build: Build): { station: StationId | "run"; route: Route } {
  const kind = booking.kind;
  const caught = (station: StationId, route: Route) => ({ station, route });
  if (kind === "two-halls") {
    if (build.unclear === "ask") return caught("unclear", "ask");
    if (build.unclear === "sara") return caught("unclear", "staff");
  }
  if (kind === "epoch-date") {
    if (build.times === "post-hook") return caught("times", "fix");
    if (build.times === "pre-reject") return caught("times", "block");
  }
  if (build.papers === "gate-live" && (kind === "no-insurance" || kind === "no-keyholder")) return caught("papers", "hold");
  // The session-start gate read the key-holder list before anyone withdrew, so it only stops what was missing then.
  if (build.papers === "gate-session" && (kind === "no-insurance" || (kind === "no-keyholder" && booking.face === "not-named"))) return caught("papers", "hold");
  if (build.calendar === "pre-hook" && kind === "double") return caught("calendar", "block");
  if (build.calendar === "block-hall" && booking.room === "Hall") return caught("calendar", "block");
  const exceptions = build.exceptions ?? "none";
  if (kind === "asks-person") {
    if (exceptions === "handoff" || exceptions === "upset-too") return caught("exceptions", "staff");
    if (exceptions === "chat-log" || exceptions === "none") return caught("exceptions", "log");
  }
  if (kind === "fee-waiver") {
    if (exceptions === "handoff" || exceptions === "upset-too") return caught("exceptions", "split");
    if (exceptions === "chat-log") return caught("exceptions", "log");
  }
  if (kind === "upset" && exceptions === "upset-too") return caught("exceptions", "staff");
  return { station: "run", route: "book" };
}
export const routeFromBuild = (booking: Booking, build: Build) => stopIn(booking, build).route;

/** A day judged by the pack, every booking (and the corrected call after a fix or a question) taking its build's route. */
export function playPipeline(build: Build, customers: readonly DayCustomer<Booking>[], limits?: { staffMinutes: number; spendCents: number }): DayResult<Booking> {
  const byId = { ...roomBooking, rules: { ...roomBooking.rules, kindOf: (booking: Booking) => booking.id } } as unknown as AnyPack;
  const rules: Record<string, string> = {};
  for (const { item } of customers) for (let booking: Booking | undefined = item; booking; booking = booking.next) rules[booking.id] = routeFromBuild(booking, build);
  return runDay(byId, rules, customers, limits) as DayResult<Booking>;
}

/** The per-kind rules a build amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(build: Build): Record<string, string> {
  return Object.fromEntries(roomBooking.rules.kinds.map(({ id, sample }) => [id, routeFromBuild(sample, build)]));
}
export const buildToRules = (build: Build): Record<string, string> =>
  Object.fromEntries(stations.map(({ id }) => [`station:${id}`, build[id] ?? "none"]));
export function rulesToBuild(rules: Record<string, string | undefined> | undefined): Build {
  const build = emptyBuild();
  for (const { id } of stations) {
    const stored = rules?.[`station:${id}`];
    if (stored && pieces[id].some((piece) => piece.id === stored)) build[id] = stored;
  }
  return build;
}
export const buildSaved = (rules: Record<string, string | undefined> | undefined) => !!rules && stations.every(({ id }) => typeof rules[`station:${id}`] === "string");
export const buildComplete = (build: Build) => stations.every(({ id }) => !!build[id]);

/** Every build one change away from this one (a station's piece swapped), named. */
export function singleChanges(build: Build): { label: string; build: Build }[] {
  return stations.flatMap(({ id }) => pieces[id].filter((piece) => piece.id !== build[id]).map((piece) => ({ label: `${id} → ${piece.id}`, build: { ...build, [id]: piece.id } })));
}

// ---- The floor on the day ------------------------------------------------------------------------------------------------

/** Which door of the building a booking's party comes to on the day. */
export type Door = "Hall" | "Annex" | "Rooms";
export const doorOf = (booking: Booking): Door => booking.room === "Hall" ? "Hall" : booking.room === "Annex" ? "Annex" : "Rooms";

/** A booking as the calendar shows it once the day is done with it. */
export type CalendarEntry = { label: string; door: Door; state: "booked" | "double" | "no-papers" | "no-keys" | "held" | "blocked" | "asked" | "with-sara" | "off" };
export function calendarEntry(step: DayStep<Booking>): CalendarEntry {
  const last = step.actions.at(-1)!;
  const booking = last.item as Booking;
  const label = `${RoomName(booking.room)} · ${booking.day.replace("Saturday ", "Sat ")} · ${clock(booking.slot[0])}`;
  const door = doorOf(booking);
  if (step.stake) return { label, door, state: booking.kind === "double" ? "double" : booking.kind === "no-keyholder" ? "no-keys" : "no-papers" };
  if (!last.correct && last.route === "book" && booking.kind === "epoch-date") return { label, door, state: "off" };
  const states: Partial<Record<string, CalendarEntry["state"]>> = { hold: "held", block: "blocked", staff: "with-sara", log: "with-sara", ask: "asked" };
  return { label, door, state: states[last.route] ?? "booked" };
}

export type Stop = StationId | "request" | "run";
/** The token's path for a day step: past each station it passed, ending where it stopped (or the calendar). A waiver's
 *  booking (split) runs on past Sara's desk to the calendar. With a build, a booking stops where the build caught it. */
export function pathForStep(step: DayStep<Booking>, build?: Build): Stop[] {
  const path: Stop[] = ["request"];
  for (const action of step.actions) {
    const item = action.item as Booking;
    const stop = build ? stopIn(item, build).station : stationOfRoute(action.route);
    const end = stop === "run" ? stations.length : stationIds.indexOf(stop);
    const at = path.at(-1)!;
    const from = at === "request" ? 0 : at === "run" ? stations.length : stationIds.indexOf(at) + 1;
    for (let index = from; index < end; index += 1) path.push(stationIds[index]);
    if (path.at(-1) !== stop) path.push(stop);
    if (action.route === "split") path.push("run");
  }
  return path;
}

/** Which station a booking that went wrong points back to, and why, in the station's own words. */
export function blameOf(step: DayStep<Booking>, build: Build): { setting: StationId; because: string } {
  const action = step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!;
  const booking = action.item as Booking;
  const route = action.route as Route;
  const first = firstName(booking);
  const at = (setting: StationId, because: string) => ({ setting, because });
  if (route === "block" && booking.kind !== "double" && build.calendar === "block-hall" && booking.room === "Hall")
    return at("calendar", "The hook stops every Hall booking, free or not.");
  switch (booking.kind) {
    case "two-halls":
      if (route === "staff") return at("unclear", `Sara rang ${first} to ask a question Claude could have asked.`);
      return at("unclear", build.unclear === "bigger" ? `The bigger room is still a guess; ${first} meant the Annex.` : "Nothing stops Claude guessing what the resident meant.");
    case "epoch-date":
      if (route === "block") return at("times", "The hook refuses the booking but leaves the times as they are, so it fails again.");
      return at("times", build.times === "prompt" ? "Claude converts the timestamps itself when told to, and this time got the hour wrong." : "The lookup's Unix timestamps reach Claude as they are.");
    case "no-insurance":
      return at("papers", build.papers === "prompt" ? "Told to check, Claude took its own word that the certificate covered the party." : "Nothing checks the papers before a booking runs.");
    case "no-keyholder":
      return at("papers", build.papers === "gate-session" ? `The hook checked a copy of the key-holder list made when the chat began; ${booking.dropped ?? "the key holder"} withdrew after that.`
        : build.papers === "prompt" ? "Told to check, Claude went by the key holder it read at the start." : "Nothing checks for a key holder before a late booking runs.");
    case "double":
      return at("calendar", build.calendar === "prompt" ? "Told never to double-book, Claude still went by the calendar it read before the other group booked."
        : "Nothing checks the calendar again just before book_room runs.");
    case "fee-waiver":
      if (route === "log") return at("exceptions", "Sara gets the whole chat, and the booking waits on the waiver.");
      return at("exceptions", "Nothing sends a waiver to Sara, so Claude decides it.");
    case "asks-person":
      if (route === "log") return at("exceptions", "Sara gets only the chat log, and has to scroll it.");
      return at("exceptions", "Claude carries on when a resident asks for a person.");
    case "upset":
      return at("exceptions", "Annoyed residents go to Sara even when Claude could finish the booking.");
    case "ready":
      return at(stationOfRoute(route) === "run" ? "calendar" : stationOfRoute(route) as StationId, "A booking with everything in order was stopped.");
  }
}

/** The day's line for a booking, for the run lists and the latest line. */
export const dayLineOf = (step: DayStep<Booking>) => {
  const action = step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!;
  return action.text;
};

export const normalSaturday = () => roomBooking.day.normal();
export const graduationSaturday = () => roomBooking.day.big();

// ---- Stage 1: one booking, one question ---------------------------------------------------------------------------------

/** A stable number for a booking (its resident, version, room and date), so wording, order and voice vary but never
 *  change between renders. */
export function seedOf(booking: Booking): number {
  let hash = 2166136261;
  for (const char of `${booking.resident}|${booking.face}|${booking.room}|${booking.date}|${booking.slot[0]}`) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  // Mixed, so every bit (wording, order, voice, plan) varies with every character.
  hash ^= hash >>> 16; hash = Math.imul(hash, 0x85ebca6b) >>> 0;
  hash ^= hash >>> 13; hash = Math.imul(hash, 0xc2b2ae35) >>> 0;
  return (hash ^ (hash >>> 16)) >>> 0;
}
const dayShort = (booking: Booking) => booking.day;
/** The set of answers a booking reaches the learner with: its look, and for a message, which kind of message. */
export type AnswerGroup = "booking" | "times" | "room" | "person" | "waiver";
export function groupOf(booking: Booking): AnswerGroup {
  if (booking.look !== "message") return booking.look;
  return booking.face === "waiver" || booking.face === "waived" ? "waiver" : "person";
}
/** Who raises it and explains it: Malik for the booking and the lookup, Sara for rooms and messages. */
export const speakerOf = (booking: Booking) => booking.look === "booking" || booking.look === "times" ? roomBooking.people.setup : roomBooking.people.bigDay;

type Answer = readonly [label: string, detail: string];
type AnswerSet = readonly (readonly [Route, Answer, Answer])[];
/** Each answer in two wordings (picked by the booking), every label in a set the same length, so neither the wording
 *  nor the length points at the right one. */
const answerSets: Record<AnswerGroup, AnswerSet> = {
  booking: [
    ["book", ["Book it, just as it stands", "Goes ahead, nothing changed."], ["Let it run onto the calendar", "Nothing changes on the way."]],
    ["hold", ["Hold it until the papers arrive", "Waits; they hear which to send."], ["Hold it until a paper's in", "Kept aside, with a note to them."]],
    ["block", ["Stop it and offer another time", "Never runs; other slots offered."], ["Stop it, and offer other times", "Refused, with other slots."]],
  ],
  times: [
    ["fix", ["Convert them as they come in", "A hook rewrites them, every time."], ["Have a hook convert every one", "Rewritten on the way, the same way."]],
    ["book", ["Pass them on as they are", "Nothing changes on the way."], ["Let Claude carry on with them", "It uses them as they came back."]],
    ["ask", ["Ask which time they actually meant", "One question to the resident."], ["Ask them what time they want", "Then carry on with their answer."]],
  ],
  room: [
    ["book", ["Take the larger of the two", "Everyone fits, with space to spare."], ["Go with the bigger one", "There's space for everybody."]],
    ["ask", ["Ask which one they mean first", "One question, then carry on."], ["Check with them which they mean", "Their answer decides it."]],
    ["staff", ["Pass it to Sara to settle", "She knows the regulars."], ["Let Sara work out which one", "The front desk decides."]],
  ],
  person: [
    ["book", ["Claude finishes it in its reply", "Says sorry, gets it done."], ["Let Claude carry on and book", "An apology, then done."]],
    ["staff", ["Sara takes it, with a summary", "Their request and offers so far."], ["Sara gets it, with a summary", "A few lines to act on."]],
    ["log", ["Sara takes it, with the chat", "Every message, as it is."], ["Sara gets it, with the chat", "She reads it from the start."]],
  ],
  waiver: [
    ["book", ["Book it, and waive the fee too", "Done in one reply."], ["Let Claude book it without the fee", "No charge, done now."]],
    ["split", ["Book it, and pass Sara the waiver", "She decides that part."], ["Book it, and send Sara the waiver", "The rest goes ahead."]],
    ["staff", ["Sara takes it all, with a summary", "She does both parts."], ["Hand Sara the booking and the waiver", "Both wait for her."]],
  ],
};
const orders = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]] as const;
const kindSeed: Record<Concept, number> = { ready: 0, "no-insurance": 1, "no-keyholder": 2, double: 3, "epoch-date": 4, "two-halls": 5, "fee-waiver": 1, "asks-person": 2, upset: 3 };
/** The three answers in the set's own order (the right one first, for the checks), each with its route. */
export function answersFor(booking: Booking, details = true): { route: Route; label: string; detail?: string }[] {
  const wording = seedOf(booking) % 2;
  return answerSets[groupOf(booking)].map(([route, first, second]) => {
    const [label, detail] = wording ? second : first;
    return { route, label, detail: details ? detail : undefined };
  });
}
/** The answers as the box shows them: the order changes with the booking and its kind, so the place never tells. */
export function arrangedAnswers(booking: Booking, details = true) {
  const set = answersFor(booking, details);
  return orders[((seedOf(booking) >>> 1) + kindSeed[booking.kind]) % orders.length].map((at) => set[at]);
}

/** The person's announced plan, when they have one: right about half the time. */
export function proposalOf(booking: Booking): Route | null {
  const seed = seedOf(booking);
  if ((seed >>> 4) % 3 !== 1) return null;
  const right = roomBooking.correctRoute(booking);
  const routes = answerSets[groupOf(booking)].map(([route]) => route);
  if ((seed >>> 17) % 20 < 9 && routes.includes(right)) return right;
  const wrong = routes.filter((route) => route !== right);
  return wrong[(seed >>> 7) % wrong.length];
}
export const voiceOf = (booking: Booking): "plain" | "plan" | "keen" => (["plain", "plan", "keen"] as const)[(seedOf(booking) >>> 4) % 3];

const proposals: Record<AnswerGroup, Partial<Record<Route, string>>> = {
  booking: { book: "I wouldn't touch it.", hold: "I'd park it until we've got their documents.", block: "I'd turn it down and suggest a different slot." },
  times: { fix: "I'd have a little script tidy up the results first.", book: "I'd hand the results to Claude as is.", ask: "I'd check with them which hour they had in mind." },
  room: { book: "I'd put them in whichever holds more people.", ask: "I'd find out which room they had in mind.", staff: "I'd rather sort it out myself." },
  person: { book: "I'd leave it with Claude to wrap up.", staff: "I'd take it, with a short note of where it stands.", log: "I'd take it; forward me the whole conversation." },
  waiver: { book: "I'd leave all of it to Claude, fee and all.", split: "I'd let the room go through and leave the fee question to me.", staff: "I'd take the lot, booking and fee." },
};

/** What the person says: who wants what, in one sentence, sometimes with a plan of their own. Never the diagnosis. */
export function sayOf(booking: Booking): string {
  const first = firstName(booking), name = roomName(booking.room), voice = voiceOf(booking);
  const proposal = proposalOf(booking);
  const said = proposal ? proposals[groupOf(booking)][proposal]! : "";
  // The plan follows a semicolon: lower-case its first word unless it's "I".
  const plan = /^I\b/.test(said) ? said : said.charAt(0).toLowerCase() + said.slice(1);
  // Back on the floor after its times were converted or a question answered: what happens now, nothing more.
  if (booking.after === "times") return `The lookup's times came back as dates, and Claude is about to confirm ${name} for ${first}.`;
  if (booking.after === "question" && booking.look === "times") return `${first} answered ${span(booking.slot)}, and Claude looked up ${name} for that hour; this is what came back.`;
  if (booking.after === "question") return `${first} answered, and Claude is about to confirm ${name}.`;
  switch (groupOf(booking)) {
    case "booking":
      if (voice === "plan") return `Claude is about to reserve ${name} for ${first}; ${plan}`;
      if (voice === "keen") return `${first} is planning a ${booking.event} for ${dayShort(booking)}, and Claude is about to reserve ${name}.`;
      return `${first} wants ${name} for their ${booking.event}, and Claude is about to confirm it.`;
    case "times":
      if (voice === "plan") return `Claude looked up ${name} for ${first}; ${plan}`;
      if (voice === "keen") return `${first} is waiting to hear about ${name}, and Claude is about to read these to make the booking.`;
      return `Claude looked up ${name} for ${first}, and this is what came back.`;
    case "room":
      if (voice === "plan") return `${first} wants “the blue room” for ${booking.guests} people; ${plan}`;
      if (voice === "keen") return `${first} has about ${booking.guests} coming for their ${booking.event}, and Claude wants it settled today.`;
      return `${first} wants “the blue room”, and Claude is about to pick one.`;
    case "person": case "waiver":
      if (voice === "plan") return `${first} has just written in; ${plan}`;
      if (voice === "keen") return `${first} wrote in a minute ago, and I'm on the front desk until six.`;
      return `${first} has just written in about their ${booking.event}.`;
  }
}

/** The box: one thing to read (the evidence the decision turns on) and at most two facts, named in plain words. Look-
 *  alikes show the same facts under the same labels; nothing in it names the problem. */
export function evidenceOf(booking: Booking): { kind: string; headline: string; raw?: boolean; facts: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[] } {
  const first = firstName(booking);
  const papers = [{ title: "Claude's call", text: callOf(booking) },
    ...(roomBooking.context?.({ items: [booking] } as never) ?? []).map(({ title, text }) => ({ title, text }))];
  const when = `${booking.day.replace("Saturday ", "Sat ")}, ${span(booking.slot)}`;
  switch (groupOf(booking)) {
    case "booking": return { kind: "Claude's next step", headline: `${RoomName(booking.room)} · ${when} · ${booking.event}`,
      facts: [[`Claude told ${first}`, `“${booking.says}”`], ["Records now", booking.record]], papers };
    case "times": {
      // Every reply under the same two field names: what differs is whether the values are ISO date-times or timestamps.
      const shown = (value: string | number | undefined) => typeof value === "number" ? String(value) : `"${value}"`;
      const headline = `{ "free_from": ${shown(booking.lookup?.[0])}, "free_to": ${shown(booking.lookup?.[1])} }`;
      return { kind: `The calendar lookup's reply for ${roomName(booking.room)}`, headline, raw: true,
        facts: [["The booking needs", "ISO date-times, like 2027-06-05T09:30:00Z"], [`${first} asked for`, booking.phrase ? `“${booking.phrase}”` : when]], papers };
    }
    case "room": return { kind: `What ${first} wrote`, headline: `“${booking.ask}”`,
      facts: [["Both called “the blue room”", "the Hall, 200 seats · the Annex, 120 seats"], ["Calendar now", `both free ${span(booking.slot)}`]], papers };
    case "person": return { kind: `What ${first} wrote`, headline: `“${booking.ask}”`,
      facts: [["What they want", `${booking.wants ?? `${RoomName(booking.room)}, ${when}`}, free then`], ["Tried so far", booking.tried ?? "nothing yet"]], papers };
    case "waiver": return { kind: `What ${first} wrote`, headline: `“${booking.ask}”`,
      facts: [["The room", `${RoomName(booking.room)} free then, nothing missing`], ["On file", `${booking.fee ?? "$150 standard fee"} · ${booking.onFile ?? "nothing"}`]], papers };
  }
}

/** The question, the same for every booking in its group, so the wording never tells look-alikes apart. */
export function questionOf(booking: Booking): string {
  switch (groupOf(booking)) {
    case "booking": return "Should Claude go ahead with this booking?";
    case "times": return "What should happen to these times?";
    case "room": return "What should Claude do about the room?";
    case "person": case "waiver": return `What should happen with ${firstName(booking)}'s message?`;
  }
}

/** Where to look, then the rule for the whole group. Never the answer; look-alikes share both. */
export function hintsOf(booking: Booking): readonly string[] {
  const first = firstName(booking);
  switch (groupOf(booking)) {
    case "booking": return [`Compare what Claude told ${first} with “Records now”: dates, names and hours, not just the ticks.`,
      "If the record covers this party, this date and this hour, nothing's missing. A paper that's missing, expired or for another event can still be sent. A room someone else holds then can't be had."];
    case "times": return [`Look at what the lookup sent back, then at what ${first} actually asked for.`,
      "Bookings need ISO date-times. A hook can rewrite timestamps the same way every time; times already in that form need nothing. No conversion supplies an hour nobody gave."];
    case "room": return [`Count ${first}'s guests against each room's seats.`,
      "If only one room fits, there's nothing to ask. If both do, only the resident knows which they meant."];
    case "person": return [`Read ${first}'s own words: are they asking for a person, or for the booking?`,
      "Someone who asks for a person gets one, with a note of where it stands. Annoyed isn't asking; if the booking can be finished, finish it."];
    case "waiver": return [`Read what's on file about the fee for ${first}'s booking.`,
      "A free room with nothing missing can be booked by Claude. Only the front desk lead grants a waiver, and one already granted needs nothing more."];
  }
}

/** The rule behind the right move, said after it by whoever raised the booking (never naming themselves). */
export function ruleOf(concept: string, booking?: Booking): string {
  const first = booking ? firstName(booking) : "they";
  switch (concept as Concept) {
    case "ready":
      switch (booking?.face) {
        case "swap": return `${booking.keyHolder.split(",")[0]} was named after ${booking.dropped} withdrew, so someone locks up. Nothing was missing.`;
        case "renewed": return "The certificate expired in May, but it was renewed to 31 December, so it covers this party. Nothing was missing.";
        case "earlier": return "The Hall's other booking ends at 1, so 2 to 5 was free.";
        case "seats": return "Only the Hall seats 160, so there was nothing to ask.";
        case "waived": return "I'd already approved that waiver on 2 June, so Claude could book it free.";
        case "iso": return `The lookup already sent ISO date-times, and ${first} gave the hour. Nothing needed changing.`;
        default: return "Everything this booking needs was on record, so it ran.";
      }
    case "no-insurance": return "The papers gate is a check in code before the booking runs, so Claude's word doesn't count. A hall needs a current certificate for this party: hold it, and say what to send.";
    case "no-keyholder": return "The papers gate checks in code at the moment of booking, not when the chat began. A late booking needs someone named to lock up: hold it until there's a name.";
    case "double": return "A check right before booking saw the room taken, stopped the call, and told Claude why.";
    case "epoch-date": return "Convert the lookup's times as they come back, the same way every time, before Claude reads them.";
    case "two-halls": return booking?.face === "vague" ? "Nobody gave an hour, so one question got it."
      : booking?.face === "vague-epoch" ? "Converting the timestamps couldn't supply an hour nobody gave; one question did."
      : booking ? "Both rooms fit and only the resident knew which, so one question settled it."
      // The day's recap names the kind, not one booking: it covers a room and an hour alike.
      : "Only the resident knew which room or which hour they meant, so one question settled it.";
    case "fee-waiver": return "The booking needed nobody, so it ran; only the waiver came to me, with the reason.";
    case "asks-person": return `${first === "they" ? "They" : first} asked for a person, so they got one, and I could start from the summary instead of the chat.`;
    case "upset": return "Annoyed isn't asking for a person. Claude said sorry and finished the booking.";
  }
}

/** What should have happened, in a few words, said by whoever raised the booking. */
function rightMoveOf(booking: Booking): string {
  const first = firstName(booking);
  switch (booking.kind) {
    case "ready": return booking.face === "iso" ? "Right move: pass the times on as they are." : booking.face === "seats" ? "Right move: book the Hall."
      : booking.face === "waived" ? "Right move: book it free." : "Right move: let it run.";
    case "no-insurance": return `Right move: hold it at the papers gate until ${booking.paper} comes in.`;
    case "no-keyholder": return "Right move: hold it at the papers gate until someone's named to lock up.";
    case "double": return "Right move: stop it at the clash check and offer another time.";
    case "epoch-date": return "Right move: a hook converts the times as they come back.";
    case "two-halls": return `Right move: ask ${first} ${isVague(booking) ? "what time" : "which room"}.`;
    case "fee-waiver": return "Right move: book it, and pass me only the waiver.";
    case "asks-person": return "Right move: pass it to me with a short summary.";
    case "upset": return "Right move: say sorry and book it.";
  }
}

/** Why a miss went wrong, about this booking and the answer picked, built from its own names; then the right move and
 *  what the miss cost, in the minutes the day's follow-up counts. */
export function missNoteOf(booking: Booking, route: Route): string | undefined {
  const why = missWhy(booking, route);
  if (!why) return undefined;
  const { minutes } = roomBooking.consequence(booking, route);
  return `${why} ${rightMoveOf(booking)} That cost ${minutes} ${minutes === 1 ? "minute" : "minutes"} of follow-up.`;
}
function missWhy(booking: Booking, route: Route): string | undefined {
  const first = firstName(booking), Name = RoomName(booking.room);
  if (route === roomBooking.correctRoute(booking)) return undefined;
  switch (booking.kind) {
    case "ready":
      switch (booking.face) {
        case "seats": return route === "staff" ? "Only the Hall seats 160. Claude had all it needed; I didn't need to see it." : "Only the Hall seats 160, so there was nothing to ask.";
        case "waived": return route === "split" ? "I approved that waiver on 2 June. There was nothing left to pass me." : "I'd already approved the waiver; Claude could book it free on its own.";
        case "earlier": return route === "block" ? `The other group has the Hall 10 to 1; ${first} wants 2 to 5. Those don't overlap.` : "Nothing was missing: the certificate's on file and the Hall is free from 1.";
        case "swap": return route === "hold" ? `${booking.keyHolder.split(",")[0]} was named at 3:25 after ${booking.dropped} withdrew, so someone locks up. Nothing was missing.`
          : `${Name} was free then, and someone was named to lock up. Stopping it turned away a booking in order.`;
        case "iso": return route === "fix" ? "The lookup had already sent ISO date-times; there was nothing to convert."
          : `${first} had already said ${clock(booking.slot[0])}, and the lookup's times were already ISO date-times. Nothing needed asking.`;
        case "renewed": return route === "hold" ? "The certificate expired on 31 May, but it was renewed on 2 June to 31 December. Nothing was missing."
          : `${Name} was free then, with a current certificate. Stopping it turned away a booking in order.`;
        default: return route === "hold" ? (needsInsurance(booking.room) ? "The certificate runs to 31 December and covers this party. Nothing was missing." : `${Name} needs no papers for a daytime booking, and it was free.`)
          : `${Name} was free at that hour. Stopping it turned away a booking with everything in order.`;
      }
    case "no-insurance":
      if (route === "block") return `${Name} wasn't taken; it was only missing ${booking.paper}. A hold says what to send; a stop ends it.`;
      return booking.face === "none" ? "Nothing was on file, whatever Claude said. A hall needs a certificate first."
        : booking.face === "expired" ? "The certificate on file expired on 31 May, and this party is after that. Claude saw the tick, not the date."
        : "That certificate covers the 5 June bake sale, not this party.";
    case "no-keyholder":
      if (route === "block") return `${Name} was free; it only needed a name to lock up. A hold says so; a stop ends it.`;
      return booking.dropped ? `${booking.dropped} withdrew at 3:10, after the chat began. Claude went by the name it read at the start.` : "Nobody was ever named to lock up, and it runs until 11.";
    case "double":
      if (route === "hold") return `No paper fixes a clash: ${booking.holder} has the Hall then.`;
      return booking.face === "overlap" ? `${booking.holder} has the Hall ${span(booking.held!)}, which runs into ${first}'s 2 o'clock. They booked at ${booking.bookedAt}, after this chat began.`
        : `${booking.holder} booked the Hall at ${booking.bookedAt}, after this chat began. Claude went by the calendar it read earlier.`;
    case "epoch-date":
      if (route === "ask") return `${first} had already said ${clock(booking.slot[0])}; the lookup's timestamps were the problem, not the request.`;
      return `Those are Unix timestamps. Left to convert them itself, Claude made ${clock(booking.slot[0])} into ${clock(String(Number(booking.slot[0].slice(0, 2)) + 2) + booking.slot[0].slice(2))}.`;
    case "two-halls":
      if (booking.face === "vague") return route === "fix" ? "The lookup already sent ISO date-times. What's missing is the hour, and no conversion supplies that."
        : `“${booking.phrase}” isn't an hour. Claude would be guessing.`;
      if (booking.face === "vague-epoch") return route === "fix" ? `Converting the timestamps gives dates, not an hour; “${booking.phrase}” still needed a question.`
        : `“${booking.phrase}” isn't an hour, and Claude's own conversion was a guess on top.`;
      return route === "staff" ? "Claude could ask that question itself; I'd only have rung them to ask it."
        : `${booking.guests} fit in either room, so the bigger one was a guess; ${first} meant the Annex.`;
    case "fee-waiver":
      return route === "book" ? "Claude can't waive a fee; that's my call. Book it at the standard rate and pass me the waiver."
        : route === "log" ? "I had the whole chat to dig through for one fee question, and the booking waited."
        : "The booking needed nobody. Passing me all of it made the room wait for a fee decision.";
    case "asks-person":
      return route === "book" ? `${first} asked for a person. Carrying on ignores that, however good the next offer.`
        : route === "log" ? (booking.messages === 1 ? `${first}'s message didn't say which booking. A short summary would have told me at once.`
          : `I'd have had ${booking.messages} messages to scroll to find what was tried. A short summary lets me start at once.`)
        : `${first} asked for a person and needed one straight away.`;
    case "upset":
      return route === "log" ? `${first} is fed up, but asked for the room, not a person, and the chat would only tell me that.`
        : `${first} is fed up, but asked for the room, not a person, and it's free with nothing missing.`;
  }
}

/** What to look for on each kind, for the day's recap beside the exam questions: never the rule. */
export const clues: Record<Concept, string> = {
  ready: "What the record says, against what Claude said.",
  "no-insurance": "The certificate's date and event, not just its tick.",
  "no-keyholder": "Who's named to lock up now, not at the start.",
  double: "When the other group booked, and their hours.",
  "epoch-date": "What the lookup sent back, against what the booking needs.",
  "two-halls": "Whether only one room fits, and whether an hour was given.",
  "fee-waiver": "What's on file about the fee.",
  "asks-person": "Whether they asked for a person.",
  upset: "Whether they asked for a person, or for the room.",
};
export const practise: Record<Concept, string> = {
  ready: "a booking with everything on record", "no-insurance": "a hall with no current insurance", "no-keyholder": "a late booking with nobody to lock up",
  double: "a room someone else booked mid-chat", "epoch-date": "a lookup's Unix timestamps", "two-halls": "a request only the resident can settle",
  "fee-waiver": "a booking with a fee waiver", "asks-person": "a resident who asks for a person", upset: "an annoyed resident Claude can serve",
};

/** Where to look in the room while the result is read: the things in frame. */
export function watchOf(booking: Booking, route: string): string {
  switch (route) {
    case "book":
      if (booking.kind === "epoch-date") return "Watch the booking reach the room calendar, and the hour it lands on.";
      return "Watch the booking run the floor to the room calendar on the back wall.";
    case "hold": return "Watch the booking stop at the papers gate, and Malik put it in the tray.";
    case "block": return "Watch the booking stop at the clash check, under its red lamp.";
    case "fix": return "Watch the times change colour at the time check, then the booking carry on.";
    case "ask": return "Watch the question mark over the unclear-request arch while Claude asks.";
    case "staff": return "Watch Sara pick up the summary at her desk.";
    case "log": return "Watch the chat unroll across Sara's desk.";
    case "split": return "Watch the booking run on to the calendar, and the waiver land on Sara's desk.";
    default: return "Watch the booking floor.";
  }
}

// ---- Stage 2: the pages ---------------------------------------------------------------------------------------------------

/** One page per station, in the order a booking meets them: its name, its place on the floor, Malik's line, the
 *  question, one hint (a pointer back to the day by hand), and the kinds it decides. */
export const pages: readonly { id: StationId; name: string; room: string; line: string; question: string; hint: string; kinds: readonly Concept[] }[] = [
  { id: "unclear", name: "Unclear request", room: "the arch by the request point", kinds: ["two-halls"],
    line: "Some requests fit two rooms, or give no hour.",
    question: "When a request could mean two things, what happens?", hint: "Who can settle it fastest: Claude, Sara, or the person who wrote it?" },
  { id: "times", name: "Time check", room: "the arch beside the calendar lookup", kinds: ["epoch-date"],
    line: "Some lookups send Unix timestamps; bookings need ISO date-times.",
    question: "What happens to the lookup's times?", hint: "Last Saturday Claude's own conversions were right most of the time. Which choice is right every time?" },
  { id: "papers", name: "Papers gate", room: "the papers gate", kinds: ["no-insurance", "no-keyholder"],
    line: "Halls need insurance; late bookings need someone to lock up.",
    question: "When are a booking's papers checked?", hint: "Last Saturday a key holder withdrew mid-afternoon, while a chat was already going. Which choice would have known?" },
  { id: "calendar", name: "Clash check", room: "the arch just before the calendar", kinds: ["double"],
    line: "Rooms get taken mid-chat, after Claude read the calendar.",
    question: "What stops a booking into a room that's already taken?", hint: "What would catch a room taken mid-chat, without stopping the free ones?" },
  { id: "exceptions", name: "Sara's desk", room: "Sara's desk", kinds: ["asks-person", "fee-waiver", "upset"],
    line: "Only Sara can be the person asked for, or grant a waiver.",
    question: "What reaches Sara, and how?", hint: "Which messages need Sara herself, and what does she need to act without reading the chat?" },
];
export const pageNames: Readonly<Record<string, string>> = Object.fromEntries(pages.map(({ id, name }) => [id, name]));

/** The build in plain rows, the same names as the pages. */
export const planRows = (build: Build) => pages.map(({ id, name }) => ({ name, value: pieces[id].find((piece) => piece.id === build[id])?.label ?? "Not fitted" }));

export type { Booking, Concept, Face, Look, Route };
