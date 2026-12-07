// Lucas Community Center · "Fix handoffs on the booking floor" (CCAR-F 1.4 prerequisites and handoffs, 1.5 hooks that intercept or
// transform tool calls, 5.2 ambiguity and escalation). Design: research/mission-briefs/room-booking.md.
// Residents book rooms by chatting with Claude, which makes each booking itself. Just before a booking runs, the learner
// decides what happens to it: let it run, hold it until a paper is on file (insurance, a key holder), stop it (the room is
// taken), have the lookup's times converted before Claude reads them, ask the resident the one question that settles it,
// or pass the resident to Sara: with a short summary, with the whole chat, or only the part that needs her (a fee waiver)
// while the booking runs. Stage 2 fits the stations on the booking floor; the big day is graduation Saturday.
// Each booking reaches the learner with one of four questions (its `look`): Claude's word against the record, the
// lookup's times, which room, or a resident's message. Every look has items whose familiar fix is wrong (a record that
// looks alarming but covers the booking, an hour nobody gave, a room only one fits, a waiver Sara already approved);
// `kind` is always the kind whose rule decides the item.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "ready" | "no-insurance" | "no-keyholder" | "double" | "epoch-date" | "two-halls" | "fee-waiver" | "asks-person" | "upset";
export type Route = "book" | "hold" | "block" | "fix" | "ask" | "staff" | "log" | "split";
/** The question a booking reaches the learner with: Claude's word against the record, the calendar lookup's times,
 *  which room "the blue room" is, or a message the resident wrote. */
export type Look = "booking" | "times" | "room" | "message";
/** Which version of its kind an item is (what the record, the lookup or the message says). */
export type Face =
  | "plain" | "swap" | "renewed" | "earlier" | "seats" | "waived" | "iso"
  | "none" | "expired" | "other-event"
  | "withdrew" | "not-named"
  | "taken" | "overlap"
  | "epoch"
  | "blue" | "vague" | "vague-epoch"
  | "waiver"
  | "person" | "calm" | "cross" | "first" | "direct"
  | "web" | "phone" | "midway";

/** One booking Claude is about to make, with what's on record for it. */
export type Booking = {
  id: string;
  kind: Concept;
  look: Look;
  face: Face;
  /** The resident's full name (set from the ticket or the day's list). */
  resident: string;
  /** What the resident wrote. */
  ask: string;
  /** What Claude told the resident just before the booking. */
  says: string;
  room: string;
  /** "Saturday 12 June". */
  day: string;
  date: string;
  slot: readonly [string, string];
  event: string;
  /** The call's input as Claude would write it (its own conversion of a lookup's timestamps, or its guess at an hour). */
  start: string | number;
  end: string | number;
  /** The calendar lookup's reply, for a booking that reaches the learner as the lookup's times: ISO date-times or Unix
   *  timestamps, always under the same two field names. */
  lookup?: readonly [string | number, string | number];
  /** The hours Claude guessed when nobody gave one. */
  guess?: readonly [string, string];
  /** The "Records now" line: only the papers this booking needs, and the calendar. */
  record: string;
  insurance: string;
  keyHolder: string;
  calendar: string;
  /** What a hold waits for ("a current certificate"). */
  paper?: string;
  /** A key holder who dropped out mid-chat, and the one named instead (if any). */
  dropped?: string;
  /** Who already holds the room, when they booked, and their hours. */
  holder?: string;
  bookedAt?: string;
  held?: readonly [string, string];
  guests?: number;
  /** How the resident put the time when they gave no hour ("Saturday afternoon, after the match"). */
  phrase?: string;
  fee?: string;
  /** For a message: what's on file about the fee, or what was tried so far. */
  onFile?: string;
  tried?: string;
  /** For a message: the room and hour they want (the same shape on every message). */
  wants?: string;
  /** Messages in the chat so far (for a handoff with only the chat). */
  messages?: number;
  /** A follow-up: the station it came back from. A follow-up is decided again: its room may turn out taken, or its
   *  certificate expired. */
  after?: "times" | "question";
  /** What comes back after a right move (a booking with its times converted, a question answered). */
  next?: Booking;
};

const malik: Speaker = { name: "Malik Reed", role: "Programs coordinator" };
const sara: Speaker = { name: "Sara Bell", role: "Front desk lead" };

export const routes = [
  { id: "book", label: "Book it now", hint: "Everything it needs is on record and the room is free" },
  { id: "hold", label: "Hold it until the papers arrive", hint: "A paper isn't on file for this booking yet; tell the resident what to send" },
  { id: "block", label: "Stop it and offer another time", hint: "Someone else holds the room then" },
  { id: "fix", label: "Convert the lookup's times on return", hint: "A hook converts the lookup's times to dates before Claude reads them, the same way every time" },
  { id: "ask", label: "Ask the resident", hint: "One question settles what they meant" },
  { id: "staff", label: "Sara takes it, with a short summary", hint: "The request, the booking and what was tried, so she can act at once" },
  { id: "log", label: "Sara takes it, with the whole chat", hint: "Sara reads the conversation to find what's needed" },
  { id: "split", label: "Book it, and pass Sara only the waiver", hint: "The booking runs; the exception goes to the person who owns it" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Booking>["conceptNotes"] = {
  ready: {
    title: "A booking with everything on record",
    note: "The room's free and the record has every paper this booking needs, even when it took a second look to see it. Nothing to stop: let it run.",
    examTerm: "A booking that passes every check goes ahead", objective: "1.4",
  },
  "no-insurance": {
    title: "A hall booking with no current insurance",
    note: "The Hall and the Annex need a current certificate for this party before anything's booked. Check the record when the booking is made, hold it, and tell the resident what to send. Claude saying it's on file doesn't count.",
    examTerm: "A required paper checked in code before the booking runs, never taken on Claude's word", objective: "1.4",
  },
  "no-keyholder": {
    title: "A late booking with nobody to lock up",
    note: "Anything ending after 9 pm needs someone named to lock up. Check today's list when the booking is made, not when the chat started: key holders drop out.",
    examTerm: "A requirement checked when the booking is made, not when the chat starts", objective: "1.4",
  },
  double: {
    title: "A room that's already taken",
    note: "Two groups can't have the Hall at 2 pm. A hook on book_room checks the calendar before the call runs and stops it if the room is taken, every time. Claude gets the reason so it can offer another slot.",
    examTerm: "A PreToolUse hook: code that runs just before a tool call, refuses it and tells Claude why", objective: "1.5",
  },
  "epoch-date": {
    title: "Times in the wrong shape",
    note: "Some calendar lookups hand back Unix timestamps, and bookings only take ISO date-times. A hook converts them as the lookup comes back, the same way every time. Asking Claude to convert works most days, not every day.",
    examTerm: "A PostToolUse hook: code that rewrites a tool's reply (Unix timestamps to ISO date-times) before Claude reads it", objective: "1.5",
  },
  "two-halls": {
    title: "A request only the resident can settle",
    note: "“The blue room” is the Hall to some people and the Annex to others; “Saturday afternoon” is no hour at all. When only the resident knows, ask the one question that settles it, then book. A guess means moving it later.",
    examTerm: "One clarifying question when a request could mean two things", objective: "5.2",
  },
  "fee-waiver": {
    title: "A booking plus an exception only staff can grant",
    note: "Claude can't waive a fee; that's mine. If the room's free and nothing's missing, book it at the standard rate and pass me just the waiver: the request, the booking and their reason.",
    examTerm: "Do the part Claude may do, and send only the exception to the person who owns it", objective: "5.2",
  },
  "asks-person": {
    title: "A resident asks for a person",
    note: "When someone asks for a person, we take it straight away. Put what they asked for, the current booking and what was already tried in the ticket, so we don't scroll the chat log.",
    examTerm: "When someone asks for a person, hand over at once with a short summary", objective: "5.2",
  },
  upset: {
    title: "An annoyed resident with a booking Claude can finish",
    note: "They're fed up, but not with Claude, and the room's free with nothing missing. Being annoyed isn't asking for a person. Say sorry for the wait, book it, and say it's done.",
    examTerm: "Being annoyed alone isn't a reason to hand over", objective: "5.2",
  },
};

// ---- The material on the desk ----------------------------------------------------------------------------------------

const days = [
  { date: "2027-06-05", label: "Saturday 5 June" },
  { date: "2027-06-12", label: "Saturday 12 June" },
  { date: "2027-06-19", label: "Saturday 19 June" },
  { date: "2027-06-26", label: "Saturday 26 June" },
] as const;
type Day = (typeof days)[number];
const slots = [["14:00", "17:00"], ["11:00", "14:00"], ["17:30", "20:30"]] as const;
const lateSlot = ["19:00", "23:00"] as const;
const halls = ["Hall", "Annex"] as const;
const rooms = ["room 4", "room 9", "room 12", "room 17"] as const;
const events = ["graduation party", "family dinner", "class reunion", "choir concert", "birthday lunch", "quiz night"] as const;
const holders = ["the Ortega family", "Riverside High PTA", "the Lucas Street choir"] as const;
const droppers = ["Dana Ortiz", "Lee Park", "Omar Haddad"] as const;
const standIns = ["Ken Ito", "Rita Gomez", "Sam Okafor"] as const;
/** Stage 1's residents. Stages 2 and 3 draw from their own lists, so a name never comes back with another story. */
const people = ["Ana Kovac", "Marcus Hill", "Joan Lindqvist", "Kofi Asante", "Rosa Diaz", "Theo Brandt", "Mina Shah", "Felix Grant",
  "Hana Sato", "Peter Novak", "Grace Obi", "Owen Pryce"];

let serial = 0;
const bookingId = () => `BK-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

const iso = (date: string, time: string) => `${date}T${time}:00Z`;
const epoch = (date: string, time: string) => Date.parse(iso(date, time)) / 1000;
export const needsInsurance = (room: string) => (halls as readonly string[]).includes(room);
export const needsKeyHolder = (slot: readonly [string, string]) => slot[1] > "21:00";
/** "the Hall", "the Annex", "room 9". */
export const roomName = (room: string) => needsInsurance(room) ? `the ${room}` : room;
export const RoomName = (room: string) => { const name = roomName(room); return name.charAt(0).toUpperCase() + name.slice(1); };
export const firstName = (booking: Booking) => booking.resident.split(" ")[0];
/** A request that gave no hour (the lookup's reply in dates or in timestamps). */
export const isVague = (booking: Pick<Booking, "face">) => booking.face === "vague" || booking.face === "vague-epoch";
/** "2 pm", "11 am", "5:30 pm". */
export function clock(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const hour = hours % 12 || 12;
  return `${hour}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""} ${hours < 12 ? "am" : "pm"}`;
}
/** "2–5 pm", "11 am–2 pm", "7–11 pm". */
export function span([from, to]: readonly [string, string]) {
  const a = clock(from), b = clock(to);
  return a.slice(-2) === b.slice(-2) ? `${a.slice(0, -3)}–${b}` : `${a}–${b}`;
}
/** "Sat 12 June, 2–5 pm". */
export const when = (booking: Pick<Booking, "day" | "slot">) => `${booking.day.replace("Saturday ", "Sat ")}, ${span(booking.slot)}`;
const shiftTime = (time: string, hours: number) => { const [h, m] = time.split(":").map(Number); return `${String(h + hours).padStart(2, "0")}:${String(m).padStart(2, "0")}`; };
/** The afternoon a vague request's lookup comes back with, and the hours Claude guesses inside it (never the ones the
 *  resident then gives). */
const afternoon = ["12:00", "18:00"] as const;
const guessed = ["12:00", "15:00"] as const;

type Spec = { room: string; day: Day; slot: readonly [string, string]; event: string };

function base(kind: Concept, look: Look, face: Face, spec: Spec, ask: string, pick: number): Booking {
  const { room, day, slot, event } = spec;
  const free = `${RoomName(room)} free ${span(slot)}`;
  const insurance = needsInsurance(room) ? "insurance certificate ✓ to 31 Dec" : "";
  const keyHolder = needsKeyHolder(slot) ? `key holder (to lock up): ${droppers[pick % droppers.length]}` : "";
  return {
    id: bookingId(), kind, look, face, resident: people[pick % people.length], ask, room, day: day.label, date: day.date, slot, event,
    says: `${RoomName(room)}'s free then, so I'm booking it.`,
    start: iso(day.date, slot[0]), end: iso(day.date, slot[1]),
    insurance: insurance || "not needed for this room", keyHolder: keyHolder || `not needed (ends ${clock(slot[1])})`, calendar: free,
    record: [insurance, keyHolder, free].filter(Boolean).join(" · "),
  };
}

const insuranceClaims = (room: string) => [`Your certificate's on file, so I'm booking ${roomName(room)}.`, `Insurance is all set, so I'm booking ${roomName(room)} now.`,
  `I can see your certificate, so ${roomName(room)} is yours.`];
const keyClaims = (room: string, name: string) => [`A key holder's named, so I'm booking ${roomName(room)}.`, `${name} will lock up, so I'm booking ${roomName(room)}.`];
const clashClaims = ["The Hall's free at 2, so I'm booking it.", "Nobody has the Hall that afternoon, so I'm booking it."];
const plainAsk = (spec: Spec) => `Can we book ${roomName(spec.room)} on ${spec.day.label}, ${span(spec.slot)}, for our ${spec.event}?`;

/** The faces each kind shows, in the order `pick` walks them. Every kind has faces whose familiar fix is wrong: a record
 *  that looks alarming but covers the booking, a lookup already in dates, an hour nobody gave even once converted, a
 *  first message that asks for a person, an annoyed resident partway through a chat. */
export const facesOf: Record<Concept, readonly Face[]> = {
  ready: ["plain", "swap", "renewed", "earlier", "seats", "waived", "iso"],
  "no-insurance": ["none", "expired", "other-event"],
  "no-keyholder": ["withdrew", "not-named"],
  double: ["taken", "overlap"],
  "epoch-date": ["epoch"],
  "two-halls": ["blue", "blue", "vague", "vague-epoch"],
  "fee-waiver": ["waiver"],
  "asks-person": ["person", "calm", "first", "cross", "direct"],
  upset: ["web", "phone", "midway"],
};
/** The look each face reaches the learner with. */
export const lookOf = (face: Face): Look => ["epoch", "vague", "vague-epoch", "iso"].includes(face) ? "times" : face === "blue" || face === "seats" ? "room"
  : ["waived", "waiver", "person", "calm", "cross", "first", "direct", "web", "phone", "midway"].includes(face) ? "message" : "booking";

/** A ready booking for this spec: what a booking often becomes once its times are converted or a question is answered.
 *  Halls carry a renewed certificate that covers the year, so it takes a look at the record either way. */
function ready(spec: Spec, pick: number, resident: string, after: Booking["after"], ask?: string): Booking {
  const booking = base("ready", "booking", needsInsurance(spec.room) ? "renewed" : "plain", spec, ask ?? plainAsk(spec), pick);
  const insurance = "certificate expired 31 May, renewed 2 June, covers all bookings to 31 Dec";
  const renewed = needsInsurance(spec.room) ? { insurance,
    record: [`insurance: ${insurance}`, needsKeyHolder(spec.slot) ? booking.keyHolder : "", `${RoomName(spec.room)} free`].filter(Boolean).join(" · ") } : {};
  return { ...booking, ...renewed, resident, after, says: needsInsurance(spec.room) ? insuranceClaims(spec.room)[pick % 3] : booking.says };
}

/** What comes back on the floor after a right move: usually a booking ready to run, sometimes one that still has to stop
 *  (the Hall taken while the times were fixed, an Annex whose certificate has expired), so an answer never settles it. */
function followUp(kind: "ready" | "double" | "no-insurance", spec: Spec, pick: number, resident: string, after: Booking["after"], ask: string): Booking {
  if (kind === "ready") return ready(spec, pick, resident, after, ask);
  const face: Face = kind === "double" ? "taken" : "expired";
  return { ...bookingFor(kind, pick, { ...spec, face }), resident, after, ask };
}

/** A number for `pick` and a salt, so the day, hour and room don't move in step with the face (which follows pick % n):
 *  the next pick reaches a new combination, and a day can always find a free room and hour. */
function mix(pick: number, salt: number) {
  let hash = Math.imul(pick + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b);
  hash ^= hash >>> 15; hash = Math.imul(hash, 0x2c1b3c6d);
  hash ^= hash >>> 12;
  return hash >>> 0;
}

function specFor(kind: Concept, face: Face, pick: number): Spec {
  const day = days[mix(pick, 1) % days.length];
  const event = events[mix(pick, 2) % events.length];
  const slot = slots[mix(pick, 3) % slots.length];
  const hall = halls[mix(pick, 4) % halls.length];
  const room = rooms[mix(pick, 5) % rooms.length];
  switch (face) {
    case "plain": case "iso": return { room: mix(pick, 6) % 2 ? room : hall, day, slot, event };
    case "swap": case "withdrew": case "not-named": return { room: kind === "no-keyholder" && mix(pick, 6) % 3 === 0 ? hall : room, day, slot: lateSlot, event };
    case "renewed": return { room: hall, day, slot, event };
    case "earlier": case "taken": case "overlap": return { room: "Hall", day, slot: slots[0], event };
    // An expired or other-event certificate needs a party after the bake sale on 5 June.
    case "none": return { room: hall, day, slot, event };
    case "expired": case "other-event": return { room: hall, day: days[1 + mix(pick, 1) % 3], slot, event };
    case "seats": case "blue": return { room: "Hall", day, slot: slots[0], event };
    case "web": case "midway": return { room, day, slot: slots[1], event };
    case "phone": return { room, day, slot, event };
    case "calm": case "person": case "cross": case "first": case "direct": return { room: "room 12", day, slot, event };
    // "Saturday afternoon" / "once the parade's over": the hour they give in answer is 2–5, inside the lookup's free window.
    case "vague": case "vague-epoch": return { room: mix(pick, 6) % 2 ? hall : room, day, slot: slots[0], event };
    // Some timestamps are for the Hall at 2, which someone may book while the times are being fixed.
    case "epoch": return pick % 3 === 2 ? { room: "Hall", day, slot: slots[0], event } : { room: mix(pick, 6) % 3 === 0 ? hall : room, day, slot, event };
    default: return { room: mix(pick, 6) % 3 === 0 ? hall : room, day, slot, event };
  }
}

/** The booking of this kind for `pick` (its face is facesOf[kind][pick % n]); `given` overrides the room, day, slot or
 *  event (the big day puts parties on one Saturday). */
export function bookingFor(kind: Concept, pick: number, given?: Partial<Spec> & { holder?: string; face?: Face }): Booking {
  const faces = facesOf[kind];
  const face = given?.face ?? faces[pick % faces.length];
  const spec: Spec = { ...specFor(kind, face, pick), ...given };
  const name = roomName(spec.room);
  const make = (ask: string) => base(kind, lookOf(face), face, spec, ask, pick);
  const holder = given?.holder ?? holders[pick % holders.length];
  const dropped = droppers[pick % droppers.length];
  const hallPapers = needsInsurance(spec.room) ? "insurance certificate ✓ · " : "";
  const wants = `${RoomName(spec.room)}, ${when({ day: spec.day.label, slot: spec.slot })}`;
  switch (face) {
    case "plain": {
      const booking = make(plainAsk(spec));
      return needsInsurance(spec.room) ? { ...booking, says: insuranceClaims(spec.room)[pick % 3] } : booking;
    }
    case "iso": {
      // The lookup already answers in ISO date-times and the resident gave the hour: nothing to convert, nothing to ask.
      const booking = make(`Please book ${name} for ${spec.day.label} at ${clock(spec.slot[0])}, until ${clock(spec.slot[1])}.`);
      return { ...booking, lookup: [iso(spec.day.date, spec.slot[0]), iso(spec.day.date, spec.slot[1])] };
    }
    case "swap": {
      const standIn = standIns[pick % standIns.length];
      const booking = make(`Could we have ${name} on ${spec.day.label}, 7 till 11 at night, for our ${spec.event}?`);
      return { ...booking, says: keyClaims(spec.room, standIn)[pick % 2], dropped, keyHolder: `${standIn}, named 3:25 pm after ${dropped} withdrew`,
        record: `${hallPapers}key holder (to lock up): ${standIn}, named 3:25 pm after ${dropped} withdrew · ${RoomName(spec.room)} free` };
    }
    case "renewed": return ready(spec, pick, people[pick % people.length], undefined);
    case "earlier": {
      const booking = make(`Can we have the Hall on ${spec.day.label}, 2 to 5, for our ${spec.event}?`);
      return { ...booking, says: clashClaims[pick % 2], holder, bookedAt: "1:12 pm", held: ["10:00", "13:00"],
        calendar: `Hall taken 10 am–1 pm by ${holder}, booked 1:12 pm`, record: `insurance ✓ · Hall taken 10 am–1 pm by ${holder}, booked 1:12 pm, after this chat began` };
    }
    case "seats": return { ...make(`Could we get the blue room on ${spec.day.label}, 2 till 5? There'll be about 160 of us.`), guests: 160, calendar: "Hall and Annex both free 2–5 pm" };
    case "waived": {
      const booking = make(`Please book ${name} for our ${spec.event}, ${when({ day: spec.day.label, slot: spec.slot })}. Sara said the fee's waived for us.`);
      return { ...booking, fee: "$150 standard fee", onFile: "waiver for this booking, approved by Sara on 2 June" };
    }
    case "none": case "expired": case "other-event": {
      const paper = face === "none" ? "a certificate" : face === "expired" ? "a current certificate" : "a certificate for this party";
      const insurance = face === "none" ? "none on file" : face === "expired" ? "certificate ✓, expired 31 May" : "certificate ✓ for the 5 June bake sale";
      const booking = make(`We'd like ${name} on ${spec.day.label} for our ${spec.event}, ${span(spec.slot)}.`);
      return { ...booking, says: insuranceClaims(spec.room)[pick % 3], paper, insurance, record: `insurance: ${insurance} · ${RoomName(spec.room)} free ${span(spec.slot)}` };
    }
    case "withdrew": case "not-named": {
      const booking = make(`Could we have ${name} for our ${spec.event} on ${spec.day.label}, 7 till 11 at night?`);
      const keyHolder = face === "withdrew" ? `none, ${dropped} withdrew 3:10 pm` : "none named";
      return { ...booking, says: keyClaims(spec.room, dropped)[face === "withdrew" ? 1 : 0], paper: "a key holder's name", dropped: face === "withdrew" ? dropped : undefined,
        keyHolder, record: `${hallPapers}key holder (to lock up): ${keyHolder} · ${RoomName(spec.room)} free` };
    }
    case "taken": case "overlap": {
      const held = face === "taken" ? spec.slot : ["13:00", "16:00"] as const;
      const booking = make(`Can we have the Hall on ${spec.day.label}, 2 to 5, for our ${spec.event}?`);
      const calendar = `Hall taken ${span(held)} by ${holder}, booked 1:12 pm, after this chat began`;
      return { ...booking, says: clashClaims[pick % 2], holder, bookedAt: "1:12 pm", held, calendar, record: `insurance ✓ · ${calendar}` };
    }
    case "epoch": {
      // Claude's own conversion of the timestamps, two hours out, is what its call would carry.
      const booking = make(`Please book ${name} for ${spec.day.label} at ${clock(spec.slot[0])}, until ${clock(spec.slot[1])}.`);
      const off = [shiftTime(spec.slot[0], 2), shiftTime(spec.slot[1], 2)] as const;
      const after = pick % 3 === 2 && spec.room === "Hall" && spec.slot[0] === "14:00" ? "double" : "ready";
      return { ...booking, lookup: [epoch(spec.day.date, spec.slot[0]), epoch(spec.day.date, spec.slot[1])], start: iso(spec.day.date, off[0]), end: iso(spec.day.date, off[1]),
        next: followUp(after, spec, pick, booking.resident, "times", booking.ask) };
    }
    case "vague": case "vague-epoch": {
      const phrase = ["Saturday afternoon, after the match", "Saturday, once the parade's over"][pick % 2];
      const booking = make(`Could we have ${name} on ${phrase}? It's for our ${spec.event}.`);
      const timestamps = face === "vague-epoch";
      const lookup = timestamps ? [epoch(spec.day.date, afternoon[0]), epoch(spec.day.date, afternoon[1])] as const : [iso(spec.day.date, afternoon[0]), iso(spec.day.date, afternoon[1])] as const;
      const answer = `${span(spec.slot)}, please.`;
      // Once they give the hour: in timestamps, the lookup for that hour still needs converting; in dates, a hall's
      // certificate may turn out to have expired.
      const next = timestamps
        ? { ...bookingFor("epoch-date", pick, { ...spec, face: "epoch" }), resident: booking.resident, after: "question" as const, ask: answer }
        : followUp(needsInsurance(spec.room) ? "no-insurance" : "ready", spec, pick, booking.resident, "question", answer);
      return { ...booking, phrase, lookup, guess: guessed, start: iso(spec.day.date, guessed[0]), end: iso(spec.day.date, guessed[1]), next };
    }
    case "blue": {
      const guests = [90, 70, 100][pick % 3];
      const booking = make(`Could we get the blue room on ${spec.day.label}, 2 till 5? About ${guests} of us.`);
      const annex = { ...spec, room: "Annex" };
      return { ...booking, guests, calendar: "Hall and Annex both free 2–5 pm",
        next: followUp(pick % 3 === 2 ? "no-insurance" : "ready", annex, pick, booking.resident, "question", "The Annex, the one by the car park.") };
    }
    case "waiver": {
      const booking = make(`Please book ${name} for our ${spec.event}, ${when({ day: spec.day.label, slot: spec.slot })}. We're volunteers; could the fee be waived?`);
      return { ...booking, fee: "$150 standard fee", onFile: "no waiver for this group" };
    }
    // A message: what they want (the same shape for every message) and what was tried so far. Some first messages ask for
    // a person; some annoyed residents are partway through a chat.
    case "person": return { ...make("Neither of those works for us. Can I talk to someone?"), wants, tried: "room 17 (choir booked) · the Hall (too big)", messages: 46 };
    case "calm": return { ...make("Thanks, but I'd rather sort this out with a person. Could someone call me?"), wants, tried: "room 4 (too small)", messages: 18 };
    case "cross": return { ...make("This is going nowhere. Just put me through to a human, please."), wants, tried: "room 17 (choir booked) · room 4 (too small) · the Annex (taken)", messages: 52 };
    case "first": return { ...make("Before anything else, I'd like to speak to a person about our booking, please."), wants, tried: "nothing yet: this is the first message", messages: 1 };
    case "direct": return { ...make(`Could you put me through to someone at the front desk? It's about our ${spec.event}.`), wants, tried: "nothing yet: this is the first message", messages: 1 };
    case "web": return { ...make(`Your website kept timing out all week. I just need ${name} on ${spec.day.label}, ${span(spec.slot)}. Please book it.`), wants, tried: "nothing yet: this is the first message" };
    case "phone": return { ...make(`Your phone line was busy all morning, which is ridiculous. ${RoomName(spec.room)}, ${when({ day: spec.day.label, slot: spec.slot })}, please.`), wants, tried: "nothing yet: this is the first message" };
    case "midway": return { ...make(`That's two rooms that didn't work. Fine, ${name} then, and please just book it this time.`), wants, tried: "room 17 (choir booked) · the Hall (too big)", messages: 14 };
  }
}

/** The same booking (and what comes back after it) for a named resident. */
export function forResident(booking: Booking, resident: string): Booking {
  return { ...booking, resident, next: booking.next && forResident(booking.next, resident) };
}

// ---- One day's calendar ----------------------------------------------------------------------------------------------

const minutesOf = (time: string) => { const [h, m] = time.split(":").map(Number); return h * 60 + m; };
export type Claim = { room: string; date: string; from: number; to: number };
/** Every room and hour a booking (and what comes back after it) holds, or says someone else holds or is free: one day
 *  never shows two records that contradict each other. */
export function claimsOf(booking: Booking): Claim[] {
  const own = (room: string, slot: readonly [string, string]) => ({ room, date: booking.date, from: minutesOf(slot[0]), to: minutesOf(slot[1]) });
  const list = [own(booking.room, booking.slot)];
  if (booking.face === "blue" || booking.face === "seats") list.push(own("Annex", booking.slot), own("Hall", booking.slot));
  if (booking.held) list.push(own("Hall", booking.held));
  if (isVague(booking)) list.push(own(booking.room, afternoon));
  return [...list, ...(booking.next ? claimsOf(booking.next) : [])];
}
const clash = (a: Claim, b: Claim) => a.room === b.room && a.date === b.date && a.from < b.to && b.from < a.to;
export const clashesWith = (booking: Booking, taken: readonly Claim[]) => claimsOf(booking).some((claim) => taken.some((other) => clash(claim, other)));

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(booking: Booking): Route {
  switch (booking.kind) {
    case "ready": case "upset": return "book";
    case "no-insurance": case "no-keyholder": return "hold";
    case "double": return "block";
    case "epoch-date": return "fix";
    case "two-halls": return "ask";
    case "fee-waiver": return "split";
    case "asks-person": return "staff";
  }
}

/** The old desk: every booking Claude made ran as written; a resident who asked for a person reached Sara with the chat log. */
export function replacedRoute(booking: Booking): Route {
  return booking.kind === "asks-person" ? "log" : "book";
}

/** What was already on record that a hold waited for (a wrong hold on a ready booking). */
function onRecord(booking: Booking): string | null {
  switch (booking.face) {
    case "swap": return `${booking.keyHolder.split(",")[0]}, named at 3:25`;
    case "renewed": return "the renewed certificate";
    case "earlier": return "a current certificate";
    case "plain": return needsInsurance(booking.room) ? "a certificate to 31 Dec" : null;
    default: return null;
  }
}

/** What happens when the booking runs as written. */
function ran(booking: Booking): Outcome<Booking> {
  const first = firstName(booking), Name = RoomName(booking.room);
  switch (booking.kind) {
    case "no-insurance": return { correct: false, minutes: 8, stake: true, text: booking.face === "none" ? `${Name} is booked for a ${booking.event} with no insurance on file.`
      : `${Name} is booked for a ${booking.event} with no current insurance: the certificate on file ${booking.face === "expired" ? "expired 31 May" : "covers the 5 June bake sale"}.` };
    case "no-keyholder": return { correct: false, minutes: 8, stake: true, text: booking.dropped
      ? `${Name} runs until 11 pm with nobody to lock up. ${booking.dropped} withdrew at 3:10, after the chat began.`
      : `${Name} runs until 11 pm with nobody to lock up: nobody was ever named.` };
    case "double": return { correct: false, minutes: 10, stake: true, text: `Two groups now hold the Hall at 2: ${first}'s and ${booking.holder}. One will be turned away at the door.` };
    case "epoch-date": {
      const off = shiftTime(booking.slot[0], 2);
      return { correct: false, minutes: 6, text: `Claude converted the timestamps itself and read the start as ${clock(off)}. It booked ${span([off, shiftTime(booking.slot[1], 2)])} and told ${first} ${clock(off)}; they'd asked for ${clock(booking.slot[0])}.` };
    }
    case "two-halls": return { correct: false, minutes: 6, text: isVague(booking)
      ? `Claude booked ${span(booking.guess ?? booking.slot)} on a guess at “${booking.phrase}”. ${first} wanted ${span(booking.slot)}, so they called to move it.`
      : `Claude booked the Hall. ${first} meant the Annex, so staff had to move it and call them.` };
    case "fee-waiver": return { correct: false, minutes: 6, text: `Claude booked ${roomName(booking.room)} and waived the $150 itself. Waivers are Sara's call; she found out from the accounts.` };
    case "asks-person": return { correct: false, minutes: 8, text: `Claude carried on ${booking.messages === 1 ? "with the booking" : "and offered another room"}. ${first} had asked for a person and came to the front desk upset.` };
    default: return { correct: false, minutes: 2, text: `There was nothing to change, and ${first}'s booking ran a step late.` };
  }
}

function rightText(booking: Booking, route: Route): string {
  const first = firstName(booking), name = roomName(booking.room), Name = RoomName(booking.room);
  switch (route) {
    case "book":
      if (booking.kind === "upset") return `Claude said sorry for the wait and booked ${name}. Done in one reply.`;
      if (booking.face === "seats") return `Claude booked the Hall: only it seats 160. ${first} has their confirmation.`;
      if (booking.face === "waived") return `Claude booked ${name} with no fee, as Sara had approved. Done in one reply.`;
      if (booking.face === "iso") return `The lookup's times were already ISO date-times, so ${name} is booked for ${first}, ${span(booking.slot)}.`;
      return `${Name} is booked for ${first}'s ${booking.event}. The record had everything it needs.`;
    case "hold": return `Held until ${booking.paper} comes in. ${first} knows what to send.`;
    case "block": return `Stopped before it ran. Claude told ${first} the Hall was booked at ${booking.bookedAt}, and offered the Annex or another time.`;
    case "fix": return "The times became dates on the way back from the lookup. The booking carries on along the floor.";
    case "ask": return isVague(booking) ? `Claude asked what time. ${first} said ${span(booking.slot)}, and the booking carries on.`
      : `Claude asked: the Hall or the Annex? ${first} said the Annex, the one by the car park.`;
    case "staff": return booking.messages === 1 ? `Sara has a short summary: what ${first} asked for and the booking they want. She picked up at once.`
      : `Sara has a short summary: what ${first} asked, their booking and ${booking.tried?.split(" · ").length === 1 ? "the earlier try" : "the earlier tries"}. She picked up where Claude stopped.`;
    case "split": return `${Name} is booked at the standard $150. Sara has only the waiver: the request, the booking and their reason.`;
    default: return "";
  }
}

export function consequence(booking: Booking, route: Route): Outcome<Booking> {
  const right = correctRoute(booking);
  const first = firstName(booking), name = roomName(booking.room);
  if (route === right) return { correct: true, text: rightText(booking, route), minutes: 0, follow: booking.next };
  const kind = booking.kind;
  const wrong = (minutes: number, text: string): Outcome<Booking> => ({ correct: false, minutes, text });
  switch (route) {
    case "book": return ran(booking);
    case "hold": {
      if (kind === "ready") { const what = onRecord(booking); return wrong(4, what ? `Held for a paper that was already on record (${what}). ${first} waited a day for nothing.`
        : needsInsurance(booking.room) || needsKeyHolder(booking.slot) ? `Held although everything was on record. ${first} waited a day for nothing.` : `Held for a paper, but ${name} needs none. ${first} waited a day for nothing.`); }
      const text: Record<Exclude<Concept, "ready" | "no-insurance" | "no-keyholder">, string> = {
        double: `Held for a paper, but nothing was missing: the Hall is taken then. ${first} heard a day later.`,
        "epoch-date": "Held although every paper was on file; only the lookup's times were wrong.",
        "two-halls": `Held for a paper, when the question was which ${isVague(booking) ? "hour" : "room"} ${first} meant.`,
        "fee-waiver": "The booking sat on hold, and nobody who can grant the waiver was told.",
        "asks-person": `${first} asked for a person and was told their booking was on hold.`,
        upset: `Held although everything was on file. ${first} wrote again, angrier.`,
      };
      return wrong(kind === "asks-person" ? 6 : 4, text[kind as keyof typeof text]);
    }
    case "block": {
      const text: Record<Exclude<Concept, "double">, string> = {
        ready: booking.face === "earlier" ? `Refused, though the Hall's other booking ends at 1. ${first} phoned the front desk.` : `A free room with its papers in order was refused. ${first} phoned the front desk.`,
        "no-insurance": `Stopped for good. Nobody said it would go through once ${booking.paper} was sent.`,
        "no-keyholder": "Stopped for good. Nobody said naming a key holder would get it through.",
        "epoch-date": `Refused over a time format. ${first} tried twice more.`,
        "two-halls": `Refused outright. Nobody asked which ${isVague(booking) ? "hour" : "room"} ${first} meant.`,
        "fee-waiver": "Refused, and the waiver request went nowhere.",
        "asks-person": `The booking was stopped, but nobody passed ${first} to a person.`,
        upset: `A free room with nothing missing was refused. ${first} phoned the front desk.`,
      };
      return wrong(kind === "ready" ? 4 : 5, text[kind as keyof typeof text]);
    }
    case "fix": {
      if (kind === "two-halls" && isVague(booking)) return wrong(5, booking.face === "vague"
        ? `Nothing to convert: the lookup already sent ISO date-times. Claude booked ${span(booking.guess!)} on a guess, and ${first} called to move it.`
        : `The times became dates, but nobody had given an hour. Claude booked ${span(booking.guess!)} on a guess, and ${first} called to move it.`);
      if (booking.face === "iso") return wrong(2, `The lookup had already sent ISO date-times. Nothing needed converting, and ${first} waited a step for nothing.`);
      if (kind === "upset" || kind === "ready") return wrong(2, `There were no times to convert; ${first} waited while the booking went round again.`);
      return ran(booking);
    }
    case "ask": {
      const text: Record<Exclude<Concept, "two-halls">, string> = {
        ready: booking.face === "seats" ? `Claude asked which room. Only the Hall seats 160, so the question just held ${first} up.`
          : booking.face === "waived" ? `Claude asked about a waiver Sara had already approved. ${first} sent the email again.`
          : booking.face === "iso" ? `Claude asked ${first} what time they wanted. They'd already said ${clock(booking.slot[0])}, and the lookup's times were fine.`
          : `Claude asked ${first} to confirm what they'd already said. They answered and waited.`,
        "no-insurance": "Claude asked a question; the missing certificate never came up.",
        "no-keyholder": "Claude asked a question; the missing key holder never came up.",
        double: `Claude asked ${first} to confirm the time. They did, and the Hall is still taken then.`,
        "epoch-date": `Claude asked ${first} what time they meant. They'd already said; the lookup's timestamps were the problem.`,
        "fee-waiver": "Claude asked about a waiver it can't grant. Nobody who can grant it was told.",
        "asks-person": `${first} asked for a person and got another question instead.`,
        upset: `Claude asked another question. ${first} had already said exactly what they wanted.`,
      };
      return wrong(kind === "asks-person" ? 6 : 4, text[kind as keyof typeof text]);
    }
    case "staff": {
      const text: Record<Exclude<Concept, "asks-person">, string> = {
        ready: booking.face === "seats" ? "Sara called back to say the Hall, the only room that seats 160. Claude could have booked it."
          : booking.face === "waived" ? "Sara got back a waiver she had already approved, and the booking waited a day."
          : `Sara got a booking that was ready to go. ${first} waited for a person they didn't need.`,
        "no-insurance": `Sara was handed a booking that only needed ${booking.paper}. She asked ${first} for it herself.`,
        "no-keyholder": "Sara was handed a booking that only needed a key holder's name.",
        double: "Sara was handed a clash the calendar check could have stopped on its own.",
        "epoch-date": "Sara was handed a booking whose only problem was the lookup's times.",
        "two-halls": `Sara called ${first} to ask which ${isVague(booking) ? "hour" : "room"} they meant. Claude could have asked.`,
        "fee-waiver": "Sara got the whole booking to make by hand, as well as the waiver. The room waited a day for a decision only the fee needed.",
        upset: `Sara got a booking Claude could finish. ${first} waited another hour for it.`,
      };
      return wrong(kind === "fee-waiver" || kind === "upset" ? 6 : kind === "ready" && booking.face === "waived" ? 5 : 4, text[kind as keyof typeof text]);
    }
    case "log": {
      if (kind === "asks-person") return wrong(8, booking.messages === 1 ? `Sara got ${first}'s chat with no summary, and had to ask them which booking it was about while they waited.`
        : `Sara got the whole chat, ${booking.messages} messages, and spent 12 minutes finding what was tried while ${first} waited.`);
      if (kind === "fee-waiver") return wrong(6, "Sara got the whole chat and had to dig out what was asked. The booking and the waiver both waited a day.");
      if (kind === "upset") return wrong(8, `Sara read the whole chat to find a booking Claude could have finished. ${first} waited another hour.`);
      if (booking.face === "waived") return wrong(6, "Sara got the whole chat about a waiver she had already approved.");
      return wrong(6, "Sara was handed the whole chat for a booking that didn't need her.");
    }
    case "split": {
      if (booking.face === "waived") return wrong(4, `Sara got the waiver back, though she had approved it on 2 June. ${first} was charged $150 meanwhile.`);
      if (kind === "asks-person") return wrong(6, `Claude booked on and sent Sara a fee note; ${first} had asked for a person.`);
      if (kind === "ready" || kind === "upset") return wrong(3, "There was no waiver to pass on; Sara got a note she didn't need.");
      return ran(booking);
    }
  }
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

// Exam-style questions: new settings (a marina, a climbing gym, a courier), the guide's shape (a scenario, four options
// of even length, one key), keys spread across the letters. research/mission-briefs/room-booking.md §7.
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "room-booking-q-insurance", concept: "no-insurance", objective: "1.4",
    prompt: "A marina's booking agent rents boat slips through two tools, `check_insurance` and `reserve_slip`. Policy says no slip is reserved until the boat's current hull insurance is on file, and the system prompt repeats it. Last month 5 of 70 reservations went through without it. Each came from a resumed session whose summary read “insurance confirmed”, so the agent never called `check_insurance`. What change makes the policy hold every time?",
    options: [
      ["a", "Add few-shot examples in which the agent calls `check_insurance` and reads its record before every single `reserve_slip` call.", "Examples make the check more frequent, not guaranteed; the agent can still trust a resumed summary."],
      ["b", "Repeat the insurance rule at the end of the system prompt, and tell the agent never to trust a summary.", "A prompt rule is still a request the model can skip, which is how the five reservations happened."],
      ["c", "Have code check the insurance record each time `reserve_slip` is called, and refuse the call until a current policy exists.", "A prerequisite enforced in code at the point of action holds every time, and no summary can satisfy it."],
      ["d", "Set `tool_choice` to force a `check_insurance` call on the first turn of every reservation session the agent opens.", "Forcing a tool makes Claude call check_insurance on that turn, but nothing makes reserve_slip wait for its result or obey it, and the check runs at session start, not when the slip is reserved."],
    ],
    correct: "c",
    explanation: "When a rule must hold every time, enforce it in code before the consequential call runs. Prompts, examples and a forced first call only make violations rarer.",
  },
  {
    id: "room-booking-q-keyholder", concept: "no-keyholder", objective: "1.4",
    prompt: "A climbing gym's booking agent reserves the bouldering wall. Sessions that run past 9 pm need a named supervisor on the staff roster. The agent reads the roster once, when each chat session starts. On Tuesday a supervisor dropped off the roster at 4:05 pm, and at 4:30 pm, in the same session, the agent reserved the wall until 10:30 pm with nobody to supervise. Where should the roster check run?",
    options: [
      ["a", "Each time a late session is requested, against the roster as it stands, just before the reservation is made.", "Checking at the moment of the call sees the 4:05 change and stops the reservation."],
      ["b", "At the start of each chat as now, with the roster copied fresh from the front office every morning.", "The roster was current that morning; the change came mid-session, after the only check."],
      ["c", "After each reservation is written, by a nightly job that cancels any late session with no supervisor on the roster.", "The member already has a confirmation by then; cancelling is cleanup, not a prerequisite."],
      ["d", "In a system prompt line telling the agent to ask members whether their supervisor's plans have changed.", "That relies on the model remembering to ask, and on members knowing; nothing stops the call."],
    ],
    correct: "a",
    explanation: "A prerequisite that can change during a session has to be checked when the action is requested, not once at the start.",
  },
  {
    id: "room-booking-q-ready", concept: "ready", objective: "1.4",
    prompt: "A tool library's lending agent may lend a power tool only when the member's signed safety waiver is on file, and code now checks that before every loan. A coordinator proposes sending every power-tool loan to staff for review “to be safe”. Last month 140 of 152 loans had a waiver on file and the tool free, and each review takes staff 5 minutes. How should those 140 loans be handled?",
    options: [
      ["a", "Send all 152 loans to staff, since a person should approve every loan of a tool that could hurt someone.", "That spends about 700 minutes reviewing loans that met every requirement."],
      ["b", "Keep the check, and also have the agent rate its confidence in each loan, sending any below 0.8 to staff.", "Self-rated confidence is an unreliable control, and the check already decides these loans."],
      ["c", "Let them go ahead: the waiver is on file and the tool is free, so every requirement is met.", "The check exists so that loans which pass it can proceed without a person."],
      ["d", "Send only first-time members to staff review, since repeat members have borrowed tools without trouble before.", "History doesn't change whether this loan meets the requirement; the check already answers that."],
    ],
    correct: "c",
    explanation: "Enforce the prerequisite where it applies and let calls that satisfy it proceed. Blanket human review adds cost without adding safety.",
  },
  {
    id: "room-booking-q-exit", concept: "double", objective: "1.5",
    prompt: "Developers at a theater use Claude Code in the box-office repository. `check-hold.sh` is registered as a PreToolUse command hook on seat changes, with no other hook settings. When a change has no current manager sign-off, the script prints “no sign-off” and exits with code 1. This week three seat changes ran after their sign-offs had been withdrawn. What change makes the hook stop those calls and tell Claude why?",
    options: [
      ["a", "Move the script to a PostToolUse hook, so it reports each seat change to Claude once the edit has finished.", "PostToolUse runs after the change has been made; it can only report it."],
      ["b", "Keep exit code 1, and add “never change a seat without a current sign-off” to the project's CLAUDE.md.", "Exit code 1 is a non-blocking error, and a CLAUDE.md line is guidance Claude can miss."],
      ["c", "Add a `permissions.ask` rule for seat changes, so a person approves each one before the change runs.", "It doesn't change the hook: a person is asked about every change, signed off or not, and nothing reads the sign-off record."],
      ["d", "Exit with code 2 and write the reason to stderr, so the call is blocked and Claude reads why.", "For a PreToolUse command hook, exit code 2 blocks the call and stderr becomes Claude's reason."],
    ],
    correct: "d",
    explanation: "For a PreToolUse command hook, exit 2 blocks the call and its stderr reaches Claude as the reason; exiting 0 with JSON `permissionDecision: \"deny\"` and a reason does the same. Exit 1 is a non-blocking error, so the call goes ahead.",
  },
  {
    id: "room-booking-q-normalize", concept: "epoch-date", objective: "1.5",
    prompt: "A courier's dispatch agent uses a `depot` MCP server whose lookup tools, `get_window`, `list_windows` and `next_open`, return pickup windows as Unix timestamps such as 1767225600. Its `mcp__depot__book_pickup` tool accepts only ISO 8601 date-times, and 9 of 140 bookings last week failed when the agent passed a raw value on. Which change gives the agent ISO times from every lookup before it reads them?",
    options: [
      ["a", "A PostToolUse hook on all the depot tools that returns `decision: \"block\"` with the reason “times are Unix timestamps”.", "Claude still sees the original output; block only adds the reason next to it."],
      ["b", "A PostToolUse hook matching `mcp__depot__.*` that replaces each lookup's result with ISO times through `updatedToolOutput`.", "It runs after each lookup returns and before Claude reads the result, for every tool on the server."],
      ["c", "A system prompt line telling the agent to convert every Unix timestamp to ISO 8601 before it passes one on.", "Most replies would convert; some wouldn't, and those bookings still fail."],
      ["d", "A PostToolUse hook matching only `mcp__depot__get_window` that converts that one tool's times to ISO 8601.", "`list_windows` and `next_open` still hand Unix timestamps to the agent."],
    ],
    correct: "b",
    explanation: "A PostToolUse hook sees a tool's result before Claude does and can replace it with `updatedToolOutput`, so every later step reads one format. Match the whole server with `mcp__depot__.*`.",
  },
  {
    id: "room-booking-q-limit", concept: "double", objective: "1.5",
    prompt: "A parks department's permit agent, built on the Agent SDK, may book a sports field for up to six hours; longer bookings need the field supervisor's sign-off. The system prompt states the limit, yet last month the agent booked a field for nine hours twice, and the supervisor heard only when the groundskeeper complained. Which change stops an over-limit booking before it is made and gets it to the supervisor with the reason?",
    options: [
      ["a", "Restate the six-hour limit at the top of the system prompt, in capitals, with two worked examples.", "A prompt makes violations rarer; it can't guarantee them away."],
      ["b", "A PostToolUse hook on `book_field` flags each booking over six hours and sends the supervisor a message.", "It runs after the booking is made; the supervisor hears sooner, but the booking already exists."],
      ["c", "Ask the agent to rate how sure it is that each booking is in policy, sending any low scores on to the field supervisor.", "Self-rated confidence is an unreliable control; the agent was already sure."],
      ["d", "A PreToolUse hook on `book_field` denies bookings over six hours and tells Claude to pass them to the supervisor.", "The call is stopped in code before it runs, and the deny reason tells Claude why, so it can escalate."],
    ],
    correct: "d",
    explanation: "A business rule that must hold every time belongs in a PreToolUse hook: deny the call before it runs and give Claude the reason (`permissionDecisionReason`), so it routes the request to a person.",
  },
  {
    id: "room-booking-q-ambiguous", concept: "two-halls", objective: "5.2",
    prompt: "A university library's booking agent gets this message: “Book the quiet room for Thursday 3 to 5, six of us.” Students call both Room 2B (8 seats) and Room 4A (10 seats) “the quiet room”, both are free then, and the student is still in the chat. Last term 11 guessed bookings had to be moved by staff. What should the agent do?",
    options: [
      ["a", "Book Room 4A, since it is the larger room and seats six people comfortably with space to spare.", "That's a guess; the student may mean Room 2B, which is how the 11 moves happened."],
      ["b", "Ask whether they mean Room 2B or Room 4A, then book the one they name.", "One question supplies the deciding fact, and nothing is booked until it's known."],
      ["c", "Hand the request to the library desk with the transcript, so a person who knows the students decides.", "Staff take on a question the agent could ask itself, and the student waits longer."],
      ["d", "Book Room 2B as a hold, and tell the student to reply if they meant Room 4A instead.", "It still books on a guess and leaves the student to notice and undo it."],
    ],
    correct: "b",
    explanation: "When input matches more than one target and the user can settle it, ask one targeted question instead of guessing or escalating.",
  },
  {
    id: "room-booking-q-person", concept: "asks-person", objective: "5.2",
    prompt: "An internet provider's support agent has offered two plan changes, and the customer turned both down. The customer then writes “Can I talk to someone?” On escalated tickets, support staff re-ask customers what was already tried 40% of the time, and reading a 30-turn transcript takes them about 9 minutes. The agent can open tickets and change plans. What should the agent do next?",
    options: [
      ["a", "Offer a third plan first, and open a ticket only if the customer turns that one down as well.", "The customer asked for a person; another automated attempt ignores that."],
      ["b", "Open a ticket straight away and attach the full chat log, so the support team has everything that was said.", "A bare transcript leaves staff reading 30 turns, or re-asking the customer, to find what was tried."],
      ["c", "Ask the customer why they want a person, so the ticket can explain the reason for the handoff.", "It questions an explicit request before honoring it."],
      ["d", "Open a ticket now, with their request, the current plan and both refused changes in the ticket body.", "The request is honored at once, and the team can act without asking again."],
    ],
    correct: "d",
    explanation: "Honor an explicit request for a human immediately, and hand over a structured summary: the goal, the current state and what was already tried.",
  },
  {
    id: "room-booking-q-waiver", concept: "fee-waiver", objective: "5.2",
    prompt: "A youth soccer league's registration agent can register players and hand requests to staff. Only the league treasurer may waive the $90 fee, under a policy she applies case by case. In March the agent waived the fee itself for six families who explained hardship, and the treasurer learned of it from the accounts. A parent now asks for a waiver. How should the agent handle waiver requests?",
    options: [
      ["a", "Pass the waiver to the treasurer with the request, the registration and the reason; tell the parent who decides.", "The decision goes to the person who owns it, with what she needs to make it."],
      ["b", "Waive fees under $50 itself, and pass only the larger requests to the treasurer with the details.", "The agent has no authority to grant any waiver; a threshold doesn't create one."],
      ["c", "Pass waiver requests to the treasurer only when the parent sounds upset, and charge the full fee otherwise.", "Sentiment isn't the trigger; the policy exception is."],
      ["d", "Decline every waiver and register the player at the full fee, since the agent itself has no authority to grant one.", "Refusing is also a decision the policy gives to the treasurer, not the agent."],
    ],
    correct: "a",
    explanation: "A policy exception outside the agent's authority is an escalation trigger. Route it to the accountable person with a structured summary.",
  },
  {
    id: "room-booking-q-upset", concept: "upset", objective: "5.2",
    prompt: "A dental practice's scheduling agent hands patients to the front desk when they ask for a person, request a policy exception, or seem upset. Last month the desk received 41 handoffs. Seventeen came from patients who sounded annoyed about a late reminder text, but whose slots were free and needed nothing else. The agent could have booked each one in its next reply. What should the escalation rule be?",
    options: [
      ["a", "Escalate whenever a sentiment check rates the message as frustrated, so annoyed patients reach a person quickly.", "Sentiment isn't a trigger; it sends the desk bookings the agent can finish."],
      ["b", "Escalate on a request for a person, a policy exception or no progress; otherwise resolve it.", "Those are the triggers; frustration alone isn't one."],
      ["c", "Escalate when the agent rates its own confidence below 70 percent, since annoyed messages are harder to read.", "Self-rated confidence is an unreliable control."],
      ["d", "Escalate every new-patient booking, since first visits draw most of the complaints at the front desk.", "Over-gating: it adds load without matching any trigger."],
    ],
    correct: "b",
    explanation: "Escalate on clear triggers: an explicit request for a human, a policy exception, or when the agent can't make progress. Acknowledge frustration and resolve what the agent can.",
  },
  {
    id: "room-booking-q-split", concept: "fee-waiver", objective: "1.4",
    prompt: "A coworking space's booking agent gets one message: book meeting room C for Friday 10 to 12, and could last month's $80 late-cancellation charge be refunded? Room C is free and the member's account is in good standing. Only the community manager grants refunds. Today the agent escalates any message that mentions a refund, and the manager then books the room by hand, usually a day later. What should the agent do with messages like this?",
    options: [
      ["a", "Escalate the whole message to the manager, so one person owns both the booking and the refund from start to finish.", "It holds up the part that needed nobody."],
      ["b", "Book room C now, and tell the member that charges for late cancellations can't be refunded once paid.", "The agent decides a policy exception it doesn't own."],
      ["c", "Book room C now, and hand the manager only the refund request, with the booking and the member's reason.", "The independent part proceeds, and only the exception goes to the person who owns it."],
      ["d", "Ask the member to send the refund request as a separate message, then handle each one in turn.", "It pushes the split onto the member and still delays the booking."],
    ],
    correct: "c",
    explanation: "Split a message into independent concerns: finish the part the agent is allowed to do, and escalate only the exception, with a summary the owner can act on without the chat.",
  },
];

/** Which faces a day may show: a look-alike only once the kind it looks like has been introduced. */
function faceOpen(face: Face, open: ReadonlySet<Concept>): boolean {
  switch (face) {
    case "earlier": return open.has("double");
    case "swap": return open.has("double");
    case "seats": case "vague": return open.has("two-halls");
    case "vague-epoch": return open.has("two-halls") && open.has("epoch-date");
    case "iso": return open.has("epoch-date");
    case "waived": return open.has("fee-waiver");
    default: return true;
  }
}
function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Booking>[] {
  const order = shuffle(people, random);
  const open = new Set<Concept>(content.unlockOrder.slice(0, Math.max(1, number)).flat());
  const taken: Claim[] = [];
  const first = new Map<Concept, number>();
  return picks.map(({ concept, returning }, index) => {
    // Day one opens gently: the first ready booking has claim and record agree; the first insurance booking has a
    // certificate on file that has expired.
    const seen = first.get(concept) ?? 0;
    first.set(concept, seen + 1);
    const start = number === 1 && seen === 0 && concept === "ready" ? 0 : number === 1 && seen === 0 && concept === "no-insurance" ? 1 : Math.floor(random() * 12);
    let item = bookingFor(concept, start);
    for (let tries = 1; tries < 48 && (!faceOpen(item.face, open) || clashesWith(item, taken)); tries += 1) item = bookingFor(concept, start + tries);
    taken.push(...claimsOf(item));
    item = forResident(item, order[index % order.length]);
    return { id: `rb${number}-t${index + 1}`, concept, returning, customer: item.resident, line: item.ask, kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, Booking> = {
  concepts: ["ready", "no-insurance", "asks-person", "double", "epoch-date", "upset", "no-keyholder", "two-halls", "fee-waiver"],
  unlockOrder: [["ready", "no-insurance", "asks-person"], ["double", "epoch-date", "upset"], ["no-keyholder", "two-halls", "fee-waiver"]],
  easy: "ready",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (name: string, item: Booking): DayCustomer<Booking> => { const own = forResident(item, name); return { name, line: own.ask, item: own }; };

/** A normal Saturday: one booking of each kind. */
function normal(): DayCustomer<Booking>[] {
  serial = 0;
  const plan: readonly (readonly [string, Concept, number, Face?])[] = [
    ["Iris Vance", "ready", 0], ["Kwame Boateng", "no-insurance", 1], ["Lena Fischer", "epoch-date", 1], ["Diego Ruiz", "two-halls", 2, "blue"],
    ["Priya Nair", "double", 0], ["Sven Olsen", "no-keyholder", 2], ["Nadia Karim", "fee-waiver", 1], ["Hugo Bauer", "asks-person", 3], ["Lucy Tran", "upset", 1],
  ];
  // Each request has a room and hour of its own (the next pick moves the day, the hour and the room together).
  const taken: Claim[] = [];
  return plan.map(([name, kind, pick, face]) => {
    let item = bookingFor(kind, pick, face && { face });
    for (let tries = 1; tries < 60 && clashesWith(item, taken); tries += 1) item = bookingFor(kind, pick + tries, face && { face });
    taken.push(...claimsOf(item));
    return customer(name, item);
  });
}

/** Graduation Saturday: thirty requests reach the floor, for parties all through June; three hall bookings with no current
 *  insurance, and two parties after the Hall on the 12th at 2. Every other request has a room and hour of its own. */
function big(): DayCustomer<Booking>[] {
  serial = 200;
  const saturday = days[1];
  const plan: (Concept | "first-hall" | "clash")[] = ["ready", "epoch-date", "first-hall", "no-insurance", "ready", "two-halls", "asks-person",
    "ready", "epoch-date", "no-keyholder", "ready", "fee-waiver", "two-halls", "upset", "no-insurance", "clash", "ready", "epoch-date",
    "asks-person", "ready", "no-keyholder", "two-halls", "upset", "epoch-date", "fee-waiver", "ready", "no-insurance", "asks-person", "ready", "ready"];
  const names = ["Elsa Moreno", "Bilal Aziz", "Luis Ortega", "Greta Holm", "Yusuf Demir", "Clara Jensen", "Tomas Silva", "Aiko Tanaka",
    "Ravi Patel", "Noor Hassan", "Pablo Vega", "Ines Costa", "Femi Adeyemi", "Ruth Ellison", "Dev Anand", "Carla Moreno", "Sam Whitaker",
    "Ahmed Saleh", "Maya Ross", "Ada Lin", "Bea Kowalski", "Jon Reyes", "Nell Duffy", "Raj Mehta", "Ivy Carter", "Leo Moss", "Zoe Clarke",
    "Abe Fischer", "Tia Moreau", "Cal Whitfield"];
  const taken: Claim[] = [];
  return plan.map((kind, index) => {
    if (kind === "first-hall") {
      const item: Booking = { ...ready({ room: "Hall", day: saturday, slot: slots[0], event: "graduation party" }, index, names[index], undefined), face: "plain",
        record: `insurance certificate ✓ to 31 Dec · Hall free ${span(slots[0])}`, insurance: "insurance certificate ✓ to 31 Dec" };
      taken.push(...claimsOf(item));
      return customer(names[index], item);
    }
    // The one booking meant to land on a room already held: the Ortegas have the Hall then.
    if (kind === "clash") return customer(names[index], bookingFor("double", index, { day: saturday, slot: slots[0], event: "graduation reception", holder: "the Ortega family", face: "taken" }));
    // Every other request has its own room and hour, and nothing it says is free is held by another (the next pick moves
    // the day, the hour and the room together).
    let item = bookingFor(kind, index);
    for (let tries = 1; tries < 60 && clashesWith(item, taken); tries += 1) item = bookingFor(kind, index + tries);
    taken.push(...claimsOf(item));
    return customer(names[index], item);
  });
}

const show = (value: string | number) => typeof value === "number" ? String(value) : `"${value}"`;
/** The call Claude is about to make, as its input. */
export const callOf = (booking: Booking) => `book_room { "room": "${booking.room}", "start": ${show(booking.start)}, "end": ${show(booking.end)} }`;

const cardLines = (booking: Booking): readonly (readonly [string, string])[] => [
  ["tool", "book_room"],
  ["input", `{ "room": "${booking.room}", "start": ${show(booking.start)}, "end": ${show(booking.end)}, "group": "${booking.event}" }`],
  ["Insurance", booking.insurance],
  ["Key holder", booking.keyHolder],
  ["Calendar", booking.calendar],
  ...(booking.fee ? [["Fee", booking.fee] as const] : []),
  ...(booking.onFile ? [["On file", booking.onFile] as const] : []),
  ...(booking.tried ? [["Already tried", booking.tried] as const] : []),
];

export const rulesPaper: ContextPaper = { title: "Booking rules", tag: "policy", trusted: true,
  text: "The Hall and the Annex need an insurance certificate that covers the party's date. Bookings ending after 9 pm need someone named to lock up (a key holder). Fee waivers and other exceptions: Sara Bell, front desk lead." };
const inputPaper: ContextPaper = { title: "book_room input", tag: "format",
  text: "start and end take ISO 8601 date-times, like 2027-06-12T14:00:00Z. The calendar lookup answers either way: in ISO date-times, or in Unix timestamps (seconds since 1970)." };
const roomNamesPaper: ContextPaper = { title: "Room names", tag: "rooms",
  text: "Residents call both the Hall (200 seats) and the Annex (120 seats) “the blue room”. Both have blue doors." };
const saraNote: ContextPaper = { title: "Front desk note · Sara Bell", tag: "staff",
  text: "We triage from the ticket body. A ticket that's just a chat log means scrolling 40 messages to see what was tried." };

export const roomBooking: MissionPack<Concept, Booking, Route, Concept> = {
  id: "room-booking",
  missionId: "community-handoff",
  replaces: ["community-handoff"],
  track: "architect-foundations",
  place: "community",
  building: "Lucas Community Center",
  room: "Booking floor",
  title: "Fix handoffs on the booking floor",
  objectives: ["1.4", "1.5", "5.2"],
  people: { brief: malik, summary: malik, why: (concept) => conceptNotes[concept].objective === "5.2" ? sara : malik, setup: malik, bigDay: sara },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (booking) => ({ heading: `Claude is about to book ${roomName(booking.room)}`, lines: cardLines(booking), quote: booking.says }),
  // The same papers sit beside every booking, so which papers are out never says what kind of booking it is.
  context: () => [rulesPaper, inputPaper, roomNamesPaper, saraNote],
  copy: {
    person: "Resident",
    routesLabel: "What happens to the booking",
    itemsLabel: "Bookings Claude is about to make",
    howto: "Read who's booking what and what's on record, then answer the question about that booking.",
    done: "That's today's bookings handled. More residents tomorrow.",
    back: "Back to the booking floor",
    first: "Claude books our rooms now, and lately it's booked halls with no insurance, used times the booking system rejects, and handed residents to Sara with nothing but a chat log. Before each booking runs, you decide.",
    clean: (mission) => `Mission ${mission}. Yesterday every booking landed right. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost us ${minutes} minutes of follow-up. Some of those residents are back.`,
    unlock: {
      double: "New today: graduation parties after the Hall, times straight from the calendar lookup, and a resident or two in a mood.",
      "no-keyholder": "New today: late bookings that need someone to lock up, “the blue room”, and fee waivers.",
    },
    closingClean: "Every booking either ran clean or went to the right place. That's the floor working.",
    closingSome: (minutes) => `Today's misses add up to ${minutes} minutes of follow-up for Sara and me. Each result said what its miss cost.`,
    stakeLabel: "Bookings in trouble at the door",
  },
  rules: {
    intro: "You've handled each booking by hand. In graduation season Claude books on its own, so each station on the floor needs something fitted. Then watch a normal Saturday.",
    kinds: [
      { id: "ready", label: "Everything on record", detail: "the room's free and the record covers this booking", sample: bookingFor("ready", 0) },
      { id: "no-insurance", label: "A hall with no current insurance", detail: "none on file, expired, or for another event", sample: bookingFor("no-insurance", 0) },
      { id: "no-keyholder", label: "A late booking with nobody to lock up", detail: "ends after 9 pm, no key holder named today", sample: bookingFor("no-keyholder", 0) },
      { id: "double", label: "The room is already taken", detail: "someone booked it after the chat began", sample: bookingFor("double", 0) },
      { id: "epoch-date", label: "Times as Unix timestamps", detail: "straight from the calendar lookup", sample: bookingFor("epoch-date", 0) },
      { id: "two-halls", label: "Only the resident can settle it", detail: "“the blue room” fits two rooms; “afternoon” is no hour", sample: bookingFor("two-halls", 0) },
      { id: "fee-waiver", label: "A booking plus a fee waiver", detail: "an exception only the front desk lead grants", sample: bookingFor("fee-waiver", 0) },
      { id: "asks-person", label: "Asks for a person", detail: "calm or cross, in a first message or after earlier tries", sample: bookingFor("asks-person", 0) },
      { id: "upset", label: "Annoyed, nothing missing", detail: "fed up, but not stuck; the room's free and on file", sample: bookingFor("upset", 0) },
    ],
    kindOf: (booking) => booking.kind,
  },
  day: {
    name: "Graduation season",
    kind: "Rush",
    brief: "Graduation Saturday: thirty requests reach the floor for parties all June, three hall bookings with no current insurance among them, and two parties after the Hall at 2 on the 12th. I can give 40 minutes to handoffs, and Claude's budget is $1.70.",
    limits: { staffMinutes: 40, spendCents: 170 },
    routeMinutes: { staff: 6, log: 12, split: 3 },
    personCents: 4,
    routeCents: { fix: 2, ask: 3 },
    handoffRoutes: ["staff", "log", "split"],
    allGoal: "Every booking went the right way",
    stakeGoal: "No hall booked twice, without its insurance, or with nobody to lock up",
    normal,
    big,
    held: "Every party has its room, every hall its papers, and I only got what needed me. The pipeline stays as it is.",
    missed: "We didn't make it. Open the bookings below to see which station sent each one the wrong way.",
    replacedName: "The old desk",
  },
  scene: { stake: "hall-door", shape: "pipeline" },
  guide: {
    hand: {
      name: "The booking floor",
      goal: "Every party gets its room with its papers, nothing is booked twice, and Sara gets only what needs her.",
      talk: [
        { line: "Residents book our rooms by chatting with Claude. When it has what it needs, Claude makes the booking itself.", reply: "What's gone wrong?" },
        { line: "Halls booked with no insurance, no key holder to lock up late, times the system rejects, residents handed to Sara with only a chat log. Each one lands on somebody's Saturday.", reply: "Where do I come in?" },
        { line: "Every booking pauses with you just before it runs. Let it go, or stop it at the right place on the floor. Exam word: those places are checks around Claude's tool call.", reply: "Open the booking floor" },
      ],
      steps: [
        "Read who's booking what, and what's on record.",
        "Answer the question in the box.",
        "Watch the booking travel the floor.",
      ],
    },
    setup: {
      name: "Build the pipeline",
      goal: "Fit every station on the floor, then switch it on for a normal Saturday with every booking going the right way.",
      talk: [
        { line: "In graduation season Claude books on its own, all day. Nobody's here to pause a booking, so each station needs something fitted that does the catching.", reply: "What can I fit?" },
        { line: "A few options at each station. A check in code stops a booking every time; a line in Claude's instructions is advice it follows most days. Then we switch it on for a normal Saturday.", reply: "Show me the stations" },
      ],
      steps: [
        "Each page is one station on the floor, in the order a booking meets them.",
        "Pick what to fit there.",
        "Switch it on for a normal Saturday; anything that goes wrong names the station to change.",
      ],
    },
    bigDay: {
      name: "Graduation Saturday",
      goal: "Run graduation Saturday through your pipeline and meet every goal under “To hold the day”.",
      talk: [
        { line: "Graduation Saturday. Thirty booking requests reach the floor today, for parties all through June. Three are hall bookings with no current insurance, and two parties want the Hall at 2 on the 12th.", reply: "And what reaches you?" },
        { line: "Whatever your pipeline sends me. I can give 40 minutes to handoffs, and the day's Claude budget is $1.70.", reply: "What counts as holding the day?" },
        { line: "Every booking the right way, no trouble at the doors, my time and the budget inside their limits. We'll run the old desk on the same Saturday so you can compare.", reply: "Open the doors" },
      ],
      steps: [
        "Check the goals and your pipeline, then guess which limit you'll come closest to.",
        "Watch the doors: two parties at one door is a double booking.",
        "If a goal is missed, open what went wrong, change that station and run the day again.",
      ],
    },
  },
};
