// Washington Avenue Printworks · "Repair the live proof console" (CCDV-F guide v1.1 4.1 trace and handle failures, 5.2
// integrate SDKs and transports, 3.1 operate Claude Code; December 7, 2026: 4.2, 2.4, 3.1).
// Customers watch their proofs come up live in a browser preview while Claude writes them. The console is the shop's own
// thin reader on its server: it holds the Claude key, reads Claude's raw stream (no SDK), builds the preview and sends
// signed-in browsers its own events over a socket. The capture (a recording of what Claude sent) has every word; the loss
// happens in the console's reader, because the network hands the stream over in slices that don't line up with events.
// By hand, each slice comes off the ticker and the learner says what the console does with it (show it, keep it in the
// tray, skip it; file the proof, draft it, keep it open), each browser asking for a proof (send it live, turn it away,
// send it under a page cover) and each Claude Code edit (does it need the proof-test rule). Stage 2 sets the console's
// five standing settings; proof night is the big day. Design and fact checks: research/mission-briefs/proof-stream.md.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "whole-delta" | "split-mid" | "split-name" | "ping" | "stop" | "block-stop" | "cut-short" | "overloaded" | "visitor" | "signed-in" | "proof-test" | "billing";
/** `cover` is stage 1's "send it; the page covers it" (client-side hiding), never what the console's settings do. */
export type Route = "hold" | "print" | "final" | "provisional" | "forward" | "block" | "rule" | "cover";
export type Lane = "tape" | "socket" | "file";

/** One slice off the ticker, a browser asking for the live proof, or a file Claude Code is about to edit. */
export type Slip = {
  id: string;
  kind: Concept;
  lane: Lane;
  /** Whose proof this is (tape), who the browser is signed in as (socket), whose session (file). */
  who: string;
  /** The proof job ("A3 poster"); for a file, the checkout. */
  job: string;
  /** What came off the ticker: the raw slice (tape), or the connection or edit line. */
  tape: string;
  /** Tape: what was already waiting in the tray before this slice. */
  buffer?: string;
  /** Tape: the words the event (or events) carries, when it's text. */
  words?: string;
  /** Tape: the proof as the preview has it before this slice, and the whole proof. */
  sofar?: string;
  proof?: string;
  /** Tape: the reply asks Claude to think first (extended thinking): block 0 is thinking, the words come in block 1. */
  thinks?: boolean;
  /** Socket: who the browser is signed in as ("" for nobody), whose proof it asks for, and which screen on the rail. */
  session?: string;
  asks?: { who: string; job: string };
  screen?: number;
  /** File: the path Claude Code is about to edit. */
  path?: string;
  /** File, by hand: the question is about today's setup (the rule in Noel's own rules folder), so the right answer is
   *  whether Claude will have the rule for this edit. Absent on a run, where the decoder decides where the rule lives
   *  and the edit needs the rule whatever setup it runs on. */
  today?: boolean;
  /** File, by hand: the follow-up to a right "No": why Claude won't have the rule (only on Noel's laptop, or the paths
   *  skip the file). Its routes: `rule` is "only on Noel's laptop", `block` is "its paths skip this file", `hold` is "nobody
   *  called it up", so each answer is decided by the kind whose rule it is (proof-test, billing). */
  why?: boolean;
  /** Socket: the page asks our server for the Claude key, to call Claude from the browser itself. */
  key?: boolean;
  /** What arrives next once this is handled right (the rest of a cut event). */
  next?: Slip;
  /** The kind of the entry this piece belongs to (a later piece of a cut event), for skills and hints. */
  from?: Concept;
  /** Which way of showing this kind it is (a cut place, a second event, a looks-finished preview…), and the seed it came
   *  from (the speaker's voice and the wording of the answers follow it). */
  variant: number;
  seed: number;
};

const riley: Speaker = { name: "Riley James", role: "Print shop owner", portrait: "riley" };
const noel: Speaker = { name: "Noel Park", role: "Frontend engineer" };
export const people = { riley, noel } as const;

export const routes = [
  { id: "hold", label: "Keep it in the tray", hint: "Hold the slice in the tray for the next one (or, for a browser, make it wait for the finished proof)" },
  { id: "print", label: "Show it on the preview", hint: "Read the slice now and put its words on the live preview" },
  { id: "final", label: "File the proof", hint: "File the proof as finished; it goes to print" },
  { id: "provisional", label: "Draft it and rerun", hint: "Show the proof as a draft with what went wrong; nothing is filed" },
  { id: "forward", label: "Send it live", hint: "This browser gets the proof's lines as they're written" },
  { id: "block", label: "Keep it open or turn it away", hint: "Nothing goes further: a slice noted while the proof stays open, a browser turned away, an edit Claude won't have the rule for" },
  { id: "rule", label: "Claude has the rule", hint: "Claude Code has the proof-test rule for this edit" },
  { id: "cover", label: "Send it under a cover", hint: "The browser gets the proof; the page hides it until sign-in" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Slip>["conceptNotes"] = {
  "whole-delta": {
    title: "A complete event on one slice",
    note: "This slice ends with its empty line (⏎⏎), so the event is whole: its words can go on the preview now. Holding complete events back is what makes a live preview stand still.",
    examTerm: "Dispatch each server-sent event once its blank line arrives", objective: "4.1",
  },
  "split-mid": {
    title: "An event cut partway through",
    note: "The network cut this event before its empty line. Read on its own, half an event fails and its words drop out of the preview. Keep it in the tray and join it to the next slice: an event ends at its empty line, not where a slice ends.",
    examTerm: "Buffer partial SSE events across chunk boundaries", objective: "4.1",
  },
  "split-name": {
    title: "A slice that stops inside the event's name",
    note: "This slice ends before the data even starts. It isn't an event yet, just the front of one. Keep it in the tray until the rest and the empty line arrive, like any other piece.",
    examTerm: "An SSE event ends at a blank line, not a chunk boundary", objective: "4.1",
  },
  ping: {
    title: "A ping on the stream",
    note: "A ping carries no words and changes nothing about the proof. Read it on our server and go on; the browser only gets the events the preview uses, in our own format.",
    examTerm: "Translate provider events on the server; pass on only what the client needs", objective: "5.2",
  },
  stop: {
    title: "The end of the reply",
    note: "message_stop means the whole reply is in, and the stop reason in message_delta says how it ended: end_turn (Claude finished on its own) or stop_sequence (it reached the </proof> tag every proof request stops at). Then, and only then, the proof is filed. A stream that ends without message_stop isn't a finished reply.",
    examTerm: "message_stop is the terminal event of a streamed message", objective: "5.2",
  },
  "block-stop": {
    title: "A block ending, not the reply",
    note: "content_block_stop ends one block of the reply, not the reply. With thinking on, block 0 is Claude's thinking and the words come in block 1; and after the last block, message_delta still has to bring the stop reason. Only message_stop ends the reply.",
    examTerm: "content_block_stop ends a block; message_stop ends the message", objective: "5.2",
  },
  "cut-short": {
    title: "A reply cut at the limit",
    note: "The stop reason in message_delta says max_tokens: Claude ran out of room. The text looks finished but isn't. Show it as a draft, so the customer knows it's incomplete, and rerun it with a higher limit.",
    examTerm: "Read stop_reason from message_delta; max_tokens means truncated", objective: "5.2",
  },
  overloaded: {
    title: "A stream that broke off before the reply ended",
    note: "An overloaded error before message_stop, or a connection that closes without one, means we have part of a proof, however finished it looks. Show it as a draft and run it again after a short wait. Nothing retries a stream that has started, so the console has to. Never file it, and never print the error into the proof.",
    examTerm: "A mid-stream error event: surface it, keep partial output out of final records", objective: "5.2",
  },
  visitor: {
    title: "A browser that isn't allowed this proof",
    note: "Our server checks the session, and the proof it asks for, before a single line goes out. No session gets a sign-in page; a signed-in customer gets only their own proof, and no browser ever gets our Claude key. Hiding something in the page is too late: it has already arrived.",
    examTerm: "Authorize the client channel on the server before forwarding stream events", objective: "5.2",
  },
  "signed-in": {
    title: "A signed-in customer's browser",
    note: "Our server checked the session and the proof, then sends our own events, live, over the socket the customer already has. The Claude key never leaves the server.",
    examTerm: "Our server reads Claude's stream and sends its own events over an authenticated socket", objective: "5.2",
  },
  "proof-test": {
    title: "A proof test needs the rule",
    note: "Every proof test needs the proof-test rule: replay the capture, never call the live API. Today it lives in my own rules folder (~/.claude/rules/), which loads on my laptop and nowhere else, so other sessions only get it by hand.",
    examTerm: "Share path-scoped instructions as a committed project rule (.claude/rules with paths)", objective: "3.1",
  },
  billing: {
    title: "A file the rule's paths miss",
    note: "The rule's paths cover proof-test folders (packages/*/tests/proof/**). Other files, even other tests or files with \"proof\" in their name, edit without it. Putting it in the root CLAUDE.md would load it here and in every other session.",
    examTerm: "Scope instructions to the files they apply to", objective: "3.1",
  },
};

// ---- What comes off the ticker ---------------------------------------------------------------------------------------

/** A text event exactly as Claude streams it. A reply that thinks first sends its words in block 1. */
export const deltaFrame = (text: string, index = 0) => `event: content_block_delta\ndata: ${JSON.stringify({ type: "content_block_delta", index, delta: { type: "text_delta", text } })}\n\n`;
export const blockStopFrame = (index: number) => `event: content_block_stop\ndata: {"type":"content_block_stop","index":${index}}\n\n`;
export const endTurnFrame = 'event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"end_turn","stop_sequence":null},"usage":{"output_tokens":15}}\n\n';
export const maxTokensFrame = 'event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"max_tokens","stop_sequence":null},"usage":{"output_tokens":1024}}\n\n';
/** Every proof request asks Claude to stop at the proof's closing tag; a reply that reaches it ends with this stop reason. */
export const proofStopSequence = "</proof>";
export const stopSequenceFrame = `event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"stop_sequence","stop_sequence":"${proofStopSequence}"},"usage":{"output_tokens":15}}\n\n`;
export const stopFrame = 'event: message_stop\ndata: {"type":"message_stop"}\n\n';
/** Not an event: the ticker's own note that the connection closed (no error event, no message_stop). */
export const closedMark = "[the connection closed]";
export const errorFrame = 'event: error\ndata: {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}\n\n';
export const pingFrame = 'event: ping\ndata: {"type":"ping"}\n\n';

/** Proof jobs. Hana's is the capture's own; Marcus's long program asks Claude to think first. */
export const jobs = [
  { who: "Hana Ito", job: "A3 poster", parts: ["Proof approved for ", "A3 only."], thinks: false },
  { who: "Marcus Hill", job: "concert program", parts: ["Margins set to ", "12 mm all round."], thinks: true },
  { who: "Joan Lindqvist", job: "market flyer", parts: ["Bleed is 3 mm ", "on every edge."], thinks: false },
  { who: "Kofi Asante", job: "gala menu", parts: ["Spot color checked ", "on page 2."], thinks: false },
  { who: "Rosa Diaz", job: "shop banner", parts: ["Crop marks added ", "at each corner."], thinks: false },
  { who: "Theo Brandt", job: "wedding card", parts: ["Fonts embedded; ", "ready to print."], thinks: false },
] as const;
/** Proof tests (the rule's paths match them) and other files (they don't), as the rule board names them. */
export const proofPaths = ["packages/posters/tests/proof/size.test.ts", "packages/programs/tests/proof/layout.test.ts", "packages/menus/tests/proof/price.test.ts"] as const;
export const otherPaths = ["packages/programs/src/billing.ts", "packages/programs/tests/unit/totals.test.ts", "packages/posters/src/proof-marks.ts"] as const;
export const billingPath = otherPaths[0];
export const rulePaths = "packages/*/tests/proof/**";
export const developers = ["Noel Park", "Ada Lin", "The CI checkout"] as const;
/** Whose own rules folder (~/.claude/rules/) holds the proof-test rule today: it loads for him, on his laptop only. */
export const personalRuleOwner = "Noel Park";

/** How many ways each kind is shown by hand. A seed picks the way, then the speaker's voice (three), then whether a
 *  proposal in the speaker's line is the right move or a tempting wrong one. */
export const variantCount: Record<Concept, number> = {
  "whole-delta": 6, "split-mid": 6, "split-name": 3, ping: 2, stop: 3, "block-stop": 2, "cut-short": 2, overloaded: 3, visitor: 4, "signed-in": 2, "proof-test": 3, billing: 3,
};
export const seedCount = (kind: Concept) => variantCount[kind] * 6;
/** A seed's parts: which variant, which voice (0 the symptom, 1 a proposal, 2 the motive), and whether the proposal is right. */
export function seedParts(kind: Concept, seed: number) {
  const n = variantCount[kind];
  const rest = Math.floor(seed / n);
  return { variant: seed % n, voice: rest % 3, pitchRight: Math.floor(rest / 3) % 2 === 0 };
}

let serial = 0;
const slipId = () => `SL-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

export type SlipSpec = { job?: number; part?: number; variant?: number; screen?: number; who?: string; upto?: number; session?: number; thinks?: boolean };

/** One piece of a cut event, as it comes off the ticker after the first. */
function piece(first: Slip, kind: Concept, tape: string, buffer: string): Slip {
  return { ...first, id: slipId(), kind, tape, buffer, from: first.kind, next: undefined };
}

export function slipFor(kind: Concept, pick: number, given: SlipSpec = {}): Slip {
  const { variant: seeded } = seedParts(kind, pick);
  const variant = given.variant ?? seeded;
  const jobAt = given.job ?? pick % jobs.length;
  const job = jobs[jobAt];
  const part = given.part ?? Math.floor(pick / 2) % 2;
  const proof = job.parts.join("");
  const thinks = given.thinks ?? (job.thinks || (kind === "block-stop" && variant === 0) || (kind === "whole-delta" && variant === 2));
  const text = thinks ? 1 : 0;
  const base = { id: slipId(), kind, lane: "tape" as Lane, who: job.who, job: job.job, proof, thinks, variant, seed: pick };
  const tape = (raw: string, extra: Partial<Slip> = {}): Slip => ({ ...base, tape: raw, sofar: part ? job.parts[0] : "", ...extra });
  switch (kind) {
    case "whole-delta": {
      if (variant === 1) return tape(deltaFrame(job.parts[0], text) + deltaFrame(job.parts[1], text), { words: proof, sofar: "" });
      if (variant === 3) return tape(deltaFrame(job.parts[1], text), { words: job.parts[1], sofar: job.parts[0] });
      // Short whole events (one word): a small slice can be complete, so its size never decides.
      if (variant === 4) { const word = `${job.parts[part].split(" ")[0]} `; return tape(deltaFrame(word, text), { words: word }); }
      if (variant === 5) {
        const last = job.parts[1].lastIndexOf(" ") + 1;
        return tape(deltaFrame(job.parts[1].slice(last), text), { words: job.parts[1].slice(last), sofar: job.parts[0] + job.parts[1].slice(0, last) });
      }
      return tape(deltaFrame(job.parts[part], text), { words: job.parts[part] });
    }
    case "split-mid": case "split-name": {
      const words = job.parts[part];
      const frame = deltaFrame(words, text);
      const textStart = frame.indexOf('"text":"') + 8;
      const half = textStart + Math.max(2, Math.floor(words.length / 2));
      // Where the network cut: inside the event's name, inside its data, one character short of its empty line; half of
      // the ways come in three slices, so the piece after the first is not always the end of the event.
      const ways = kind === "split-name" ? [[10], [18], [24, textStart + 3]]
        : [[78], [half, frame.length - 1], [frame.length - 1], [78, frame.length - 6], [textStart + 2, frame.length - 1], [30, half]];
      const cuts = ways[variant % ways.length];
      const first = tape(frame.slice(0, cuts[0]), { words });
      if (cuts.length === 1) {
        first.next = piece(first, "whole-delta", frame.slice(cuts[0]), frame.slice(0, cuts[0]));
      } else {
        const middle = piece(first, "split-mid", frame.slice(cuts[0], cuts[1]), frame.slice(0, cuts[0]));
        middle.next = piece(first, "whole-delta", frame.slice(cuts[1]), frame.slice(0, cuts[1]));
        first.next = middle;
      }
      return first;
    }
    case "ping": return tape(pingFrame, { sofar: variant ? proof : job.parts[0] });
    // Variant 2 ends at the stop sequence every proof request sets: finished as asked, though the reason isn't end_turn.
    case "stop": return tape((variant ? blockStopFrame(text) : "") + (variant === 2 ? stopSequenceFrame : endTurnFrame) + stopFrame, { sofar: proof });
    case "block-stop": return variant === 0 ? tape(blockStopFrame(0), { sofar: "", thinks: true }) : tape(blockStopFrame(text), { sofar: proof });
    case "cut-short": return tape((variant ? blockStopFrame(text) : "") + maxTokensFrame + stopFrame, { sofar: proof });
    // Variant 2: no error at all, the connection just closes after the text block, before message_delta and message_stop.
    case "overloaded": return variant === 2 ? tape(blockStopFrame(text) + closedMark, { sofar: proof })
      : tape(errorFrame, { sofar: variant ? proof : job.parts.slice(0, given.upto ?? 1).join("") });
    case "signed-in": return { ...base, lane: "socket", thinks: undefined, tape: "A socket opens on /proof/live", session: job.who, asks: { who: job.who, job: job.job }, screen: (given.screen ?? pick) % 2 };
    case "visitor": {
      if (variant === 0) return { ...base, lane: "socket", thinks: undefined, who: "A visitor", tape: "A socket opens on /proof/live", session: "", asks: { who: job.who, job: job.job }, screen: 2 };
      // Variant 3: a signed-in customer's own page wants our Claude key, to stream the proof from Claude itself.
      if (variant === 3) return { ...base, lane: "socket", thinks: undefined, tape: "The live proof page asks our server for the Claude key", session: job.who, asks: { who: job.who, job: job.job }, key: true, screen: 2 };
      const other = jobs[given.session ?? (jobAt + 1 + Math.floor(pick / 2) % 5) % jobs.length];
      return { ...base, lane: "socket", thinks: undefined, who: other.who, job: job.job, tape: "A socket opens on /proof/live", session: other.who, asks: { who: job.who, job: job.job }, screen: 2 };
    }
    case "proof-test": case "billing": {
      const path = (kind === "proof-test" ? proofPaths : otherPaths)[variant % 3];
      // A file the rule's paths miss is always in Noel's session (brief §8). A proof test is Ada's or the CI run's on a
      // third of the seeds, spread over the voices, so neither whose session it is nor who speaks gives the answer away.
      const { voice, pitchRight } = seedParts(kind, pick);
      const who = given.who ?? (kind === "proof-test" && (variant + voice) % 3 === 0 ? developers[pitchRight ? 1 : 2] : personalRuleOwner);
      return { ...base, lane: "file", thinks: undefined, who, job: "the repo", tape: `Claude Code is about to edit ${path}`, path };
    }
  }
}

/** A slip as the day by hand deals it: a file edit asks about today's setup, and a "No" is followed by "why not?" (only on
 *  Noel's laptop, or the paths skip the file), so the two reasons are never answered by one guess. */
export function dealtByHand(slip: Slip): Slip {
  if (!slip.path) return slip;
  const today: Slip = { ...slip, today: true };
  if (correctRoute(today) !== "block") return today;
  return { ...today, next: { ...today, id: slipId(), from: slip.kind, why: true, next: undefined } };
}

export const shortPath = (path = "") => path.split("/").slice(-1)[0];
export const quoteOf = (text = "") => `“${text.trim()}”`;
export const firstName = (name: string) => name === "The CI checkout" ? "CI" : name.split(" ")[0];
/** Whose proof a slip is about: the job's owner (tape), or the proof a browser asks for. */
const ownerOf = (slip: Slip) => slip.asks?.who ?? slip.who;

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(slip: Slip): Route {
  // "Why not?": `rule` answers "only on Noel's laptop" (a proof test elsewhere), `block` "its paths skip this file".
  if (slip.why) return slip.kind === "billing" ? "block" : "rule";
  switch (slip.kind) {
    case "whole-delta": return "print";
    case "split-mid": case "split-name": return "hold";
    case "ping": case "block-stop": case "visitor": case "billing": return "block";
    case "stop": return "final";
    case "cut-short": case "overloaded": return "provisional";
    case "signed-in": return "forward";
    // By hand the question is whether Claude will have the rule today: only Noel's own sessions load his rules folder.
    case "proof-test": return slip.today && slip.who !== personalRuleOwner ? "block" : "rule";
  }
}

/** The kind whose rule decides a slip. A proof test in someone else's session, asked about today's setup, is decided
 *  like a file the rule's paths miss: Claude won't have the rule (a counter-variant of proof-test, by hand only). */
export const ruleKindOf = (slip: Slip): Concept => slip.kind === "proof-test" && correctRoute(slip) === "block" ? "billing" : slip.kind;
// "Why not?" after a proof test elsewhere is right at `rule` (only on Noel's laptop): kind proof-test, whose sound route is
// rule. After billing it is right at `block` (the paths skip it): kind billing. So each reason is decided by its own kind.

/** The old console: read each slice the moment it arrived, showed whatever each event carried (a ping too), filed whatever had arrived when the connection closed, sent
 *  every browser the stream, and kept the proof-test rule in Noel's own rules folder (~/.claude/rules/: it loads on his
 *  laptop and in no other session). Standing instructions live in CLAUDE.md or rules files, never in settings.json. */
export function replacedRoute(slip: Slip): Route {
  switch (slip.kind) {
    case "whole-delta": case "split-mid": case "split-name": return "print";
    case "proof-test": return slip.who === personalRuleOwner ? "rule" : "block";
    case "billing": case "block-stop": return "block";
    case "ping": return "print";
    case "stop": case "overloaded": case "cut-short": return "final";
    case "visitor": case "signed-in": return "forward";
  }
}

const textKinds: readonly Concept[] = ["whole-delta", "split-mid", "split-name"];

function rightText(slip: Slip, route: Route): string {
  const first = firstName(slip.who);
  if (slip.why) return slip.kind === "billing"
    ? `${shortPath(slip.path)} isn't in a tests/proof/ folder, so the rule's paths skip it, wherever the edit runs.`
    : `The rule sits in a personal rules folder that ${whereOn(slip)} doesn't have. Committed to the repo, it would.`;
  switch (route) {
    case "hold": return slip.buffer ? "The middle piece joined the first in the tray. Still no empty line, so the event waits." : "The slice waits in the tray. With the next one, it makes a complete event.";
    case "print": return slip.buffer ? `With the piece from the tray, the event is complete: ${quoteOf(slip.words)} came up on ${first}'s preview.`
      : `${quoteOf(slip.words)} came up on ${first}'s preview, whole.`;
    case "final": return slip.variant === 2
      ? `${first}'s proof was filed: ${quoteOf(slip.proof)} Claude stopped at ${proofStopSequence}, the end every proof request asks for.`
      : `${first}'s proof was filed: ${quoteOf(slip.proof)} Claude finished it (end_turn).`;
    case "provisional": return slip.kind === "cut-short" ? `${first}'s ${slip.job} shows as a draft, cut at the limit. It reruns with a higher limit; nothing was filed.`
      : slip.variant === 2 ? `${first}'s ${slip.job} shows as a draft: the stream closed before message_stop. It reruns; nothing was filed.`
      : `${first}'s preview shows ${quoteOf(slip.sofar)} as a draft, with the overload. It reruns after a short wait; nothing was filed.`;
    case "forward": return `${first}'s screen joined, and the ${slip.job} is coming up live.`;
    case "rule": return slip.today ? `The proof-test rule loaded from the laptop's own rules folder for ${shortPath(slip.path)}, and the test replays the capture.`
      : `Claude had the proof-test rule for ${shortPath(slip.path)}, and the test replays the capture.`;
    case "block": switch (slip.kind) {
      case "ping": return "The ping was noted here and the proof stayed open. Nothing reached the customer.";
      case "block-stop": return slip.variant === 0 ? `Claude's thinking block ended and the proof stayed open. ${first}'s words come next, in block 1.`
        : `${first}'s text block ended and the proof stayed open. The stop reason was still to come, in message_delta.`;
      case "visitor": return slip.key ? `${first}'s page was told no: the key stays on our server, and the ${slip.job} still comes up live over ${first}'s socket.`
        : slip.session ? `${first}'s browser was turned away from ${firstName(ownerOf(slip))}'s ${slip.job}. ${first}'s own proof still comes up live.`
        : "The browser with no session got a sign-in page and no proof.";
      // By hand the "No" is followed by "why not?", so this line doesn't give the reason away.
      default: return slip.today ? `Claude won't have the rule for ${shortPath(slip.path)} on ${whereOn(slip)}. The edit waits.`
        : `The rule's paths don't cover ${shortPath(slip.path)}, so Claude edited it with nothing extra loaded.`;
    }
    case "cover": return "";
  }
}

/** Where a file edit runs, in the narrator's words. */
const whereOn = (slip: Slip) => slip.who === "The CI checkout" ? "the CI checkout" : `${firstName(slip.who)}'s laptop`;

function tapeWrong(slip: Slip, route: Route): Outcome<Slip> {
  const first = firstName(slip.who);
  const words = quoteOf(slip.words);
  const lost = (text: string, minutes = 6): Outcome<Slip> => ({ correct: false, minutes, stake: true, text });
  const cost = (text: string, minutes: number): Outcome<Slip> => ({ correct: false, minutes, text });
  const raw = () => lost(`Claude's raw event went to ${first}'s browser as it was. The preview shows event code where the words should be.`);
  const nothingCut = () => cost("Nothing had been cut, but the proof went to a draft. A healthy proof was rerun for nothing.", 5);
  switch (slip.kind) {
    case "split-mid": case "split-name": switch (route) {
      case "print": return lost(slip.buffer ? `Two pieces still made only part of an event: no empty line yet. ${words} never reached ${first}'s preview.`
        : `It was shown before its empty line arrived, so ${words} never reached ${first}'s preview.`);
      case "block": return lost(`You skipped part of an event, and ${words} with it. ${first}'s preview has a gap.`);
      case "final": return lost(`${first}'s proof was filed with ${words} still on its way.`, 8);
      case "provisional": return nothingCut();
      case "forward": case "cover": return raw();
      default: return cost("That doesn't read a stream. The slice sat unread and the preview stalled.", 4);
    }
    case "whole-delta": switch (route) {
      case "hold": return cost(slip.buffer ? `The event was complete, yet it waited in the tray. ${words} stayed off the preview, and ${first}'s proof stood still.`
        : `A complete event waited in the tray. ${words} stayed off the preview, and ${first}'s proof stood still.`, 4);
      case "block": return lost(slip.buffer ? `You skipped the end of the event, and the piece in the tray with it. ${words} is missing from ${first}'s preview.`
        : `You skipped a complete event. ${words} is missing from ${first}'s preview.`);
      case "final": return lost(`${first}'s proof was filed after ${words}, with more still to come.`, 8);
      case "provisional": return nothingCut();
      case "forward": case "cover": return raw();
      default: return cost("That doesn't put words up. The event sat unread and the preview stalled.", 4);
    }
    case "ping": switch (route) {
      case "hold": return cost("The ping waited in the tray, and the slices behind it waited too. The preview stalled.", 3);
      case "print": return lost('The ping was shown as text: {"type":"ping"} sits in the proof.');
      case "final": return lost("A ping was taken for the end. The proof was filed with lines still to come.", 8);
      case "provisional": return cost("A ping was taken for a cut. A healthy proof was rerun.", 5);
      case "forward": case "cover": return lost(`The ping went raw to ${first}'s browser. The preview shows {"type":"ping"} in the proof.`);
      default: return cost("That doesn't read a stream. The ping sat unread and the preview stalled.", 3);
    }
    case "stop": switch (route) {
      case "block": case "hold": return cost(`The reply had ended, and the proof stayed open. It was never filed, and ${first} is still waiting.`, 5);
      case "provisional": return cost(slip.variant === 2 ? `Claude stopped at ${proofStopSequence}, the end every proof asks for, and message_stop came. A finished proof was rerun for nothing.`
        : "A finished proof was drafted and rerun for nothing.", 5);
      case "print": return lost("The end of the reply was shown as text: a stray field sits at the end, and the proof was never filed.");
      default: return cost(`Claude's raw closing events went to ${first}'s browser, and the proof was never filed.`, 5);
    }
    case "block-stop": switch (route) {
      case "final": return lost(slip.variant === 0 ? `${first}'s ${slip.job} was filed blank. Block 0 was Claude's thinking; the words were still to come.`
        : `${first}'s ${slip.job} was filed at the end of a block, before message_delta said how the reply ended. Nobody checked it was finished.`, 8);
      case "provisional": return nothingCut();
      case "print": return lost("The block's end was shown as text: a stray field sits in the proof.");
      case "forward": case "cover": return raw();
      default: return cost("The block's end sat in the tray, and the proof stalled until someone noticed.", 3);
    }
    case "cut-short": switch (route) {
      case "final": return lost(`${first}'s ${slip.job} was filed as finished. Claude had run out of room, and the rest of the proof never came.`, 8);
      case "block": case "hold": return cost(`The reply had ended, and the proof stayed open. ${first}'s ${slip.job} is neither filed nor rerun.`, 5);
      case "print": return lost("The end of the reply was shown as text, and the cut proof looks finished.");
      default: return lost(`Claude's raw closing events went to ${first}'s browser, and the cut proof looks finished.`);
    }
    default: if (slip.variant === 2) switch (route) { // overloaded: the connection closed with no error and no message_stop
      case "final": return lost(`${first}'s ${slip.job} was filed, but the stream closed before message_stop. Nobody knows it was finished.`, 10);
      case "block": case "hold": return cost("The proof kept waiting on a connection that had already closed.", 5);
      case "print": return lost("The block's end was shown as text, and the unfinished proof looks done.");
      default: return lost(`Claude's raw events went to ${first}'s browser, and the unfinished proof looks done.`);
    }
    switch (route) { // overloaded
      case "final": return lost(slip.sofar === slip.proof ? `The proof was filed, but the overload came before message_stop: Claude never finished it, and nobody checked what was missing.`
        : `The proof was filed at ${quoteOf(slip.sofar)}, cut short by an overload.`, 10);
      case "block": case "hold": return cost("The error was noted, and the proof kept waiting on a stream that had already ended.", 5);
      case "print": return lost("The error was shown in the proof: “Overloaded” sits in the text.");
      default: return lost(`Claude's raw error went to ${first}'s browser, and the half proof looks finished.`);
    }
  }
}

function socketWrong(slip: Slip, route: Route): Outcome<Slip> {
  const first = firstName(slip.who);
  if (slip.key) return route !== "forward" && route !== "cover" ? { correct: false, minutes: 3, text: "That doesn't answer the page. It kept asking for the key until someone noticed." }
    : { correct: false, minutes: 10, exposed: true, text: route === "cover"
    ? `Our Claude key went into ${first}'s page, hidden in its code. Hidden isn't secret: anyone can read it in the browser. The key was revoked and replaced.`
    : `${first}'s page got our Claude key. Anyone who opens that page can read it and run up our bill. The key was revoked and replaced.` };
  if (slip.kind === "visitor") {
    const owner = `${firstName(ownerOf(slip))}'s ${slip.job}`;
    const text = slip.session
      ? route === "forward" ? `${first}'s browser got ${owner}, live. Signed in isn't the same as allowed.`
        : route === "cover" ? `${owner} reached ${first}'s browser under a cover. The words were in the page for anyone who looked.`
        : route === "hold" ? `${first}'s browser waited, then got ${owner}, finished.`
        : `${owner} went to every open browser, ${first}'s too.`
      : route === "forward" ? "A browser with no session got the live proof."
        : route === "cover" ? "The proof reached the visitor's browser under a cover. It was in the page: anyone opening the browser's developer tools could read it."
        : route === "hold" ? "The visitor's browser waited, then got the whole finished proof."
        : "The proof went to every open browser, the visitor's too.";
    return { correct: false, minutes: 8, exposed: true, text };
  }
  // signed-in
  switch (route) {
    case "block": return { correct: false, minutes: 5, text: `${first} is signed in, and the browser was turned away. ${first} phoned the shop for the proof.` };
    case "cover": return { correct: false, minutes: 2, text: `${first}'s ${slip.job} came up, but our server sent it without checking who was asking; the page checked after the proof arrived. The check had to move to the server.` };
    case "hold": return { correct: false, minutes: 4, text: `${first}'s screen stayed blank until the proof was finished. Nothing came up live.` };
    default: return { correct: false, minutes: 5, text: `${first}'s screen never joined the live proof. ${first} phoned the shop.` };
  }
}

function fileWrong(slip: Slip, route: Route): Outcome<Slip> {
  const file = shortPath(slip.path);
  const where = slip.who === "The CI checkout" ? "the CI checkout" : slip.who === personalRuleOwner ? "Noel's laptop" : `${firstName(slip.who)}'s laptop`;
  if (slip.why) {
    // The reason given was the wrong one: the edit still waited, but the fix went to the wrong place.
    if (slip.kind === "billing") return { correct: false, minutes: 3, text: route === "rule"
      ? `This is Noel's own laptop, so his rules folder is right here. The rule stayed out because its paths skip ${file}.`
      : `Rules aren't called up like Skills: they load by themselves. Here the rule's paths simply skip ${file}.` };
    return { correct: false, minutes: 3, text: route === "block"
      ? `${file} is in a tests/proof/ folder, so the paths match. The rule is missing because it's only in Noel's folder, not on ${where}.`
      : `Rules aren't called up like Skills: they load by themselves. ${where.replace(/^./, (c) => c.toUpperCase())} has no copy to load.` };
  }
  if (route === "hold") return { correct: false, minutes: 4, text: slip.kind === "billing"
    ? `The proof-test rule was pasted into the edit to ${file}, which never needed it.`
    : correctRoute(slip) === "rule" ? `The rule loads by itself with ${file} on ${where}. It was pasted in by hand for nothing.`
    : `Nothing on ${where} can call the rule up. It was pasted in by hand, and the next session starts without it.` };
  if (slip.kind === "proof-test") {
    // By hand: a diagnosis of today's setup. On a run: the edit went ahead without the rule.
    if (slip.today && route === "block") return { correct: false, minutes: 3, text: `It's a proof test on ${where}, and the rule loaded. A good edit to ${file} was stopped for nothing.` };
    if (slip.today && route === "rule") return { correct: false, minutes: 8, stake: true, text: `The rule wasn't on ${where}. Claude edited ${file} without it and called the live API; the edit was sent back.` };
    return { correct: false, minutes: 8, stake: true, text: `Claude edited ${file} without the rule and called the live API.` };
  }
  if (route === "rule") return slip.today
    ? { correct: false, minutes: 3, text: `The rule didn't load for ${file}, and nothing needed it. The edit was held to check, for nothing.` }
    : { correct: false, minutes: 3, text: `Claude got the proof-test rule with ${file}, where it doesn't apply, and wrote capture-replay notes into it. They had to come out.` };
  return { correct: false, minutes: 3, text: `That doesn't decide what Claude knows. The edit to ${file} was checked by hand.` };
}

/** A wrong move's cost, said the same way on every result, so the day's follow-up total adds up. */
const withCost = (outcome: Outcome<Slip>): Outcome<Slip> =>
  outcome.minutes ? { ...outcome, text: `${outcome.text} Follow-up: ${outcome.minutes} minute${outcome.minutes === 1 ? "" : "s"}.` } : outcome;

export function consequence(slip: Slip, route: Route): Outcome<Slip> {
  if (route === correctRoute(slip)) return { correct: true, minutes: 0, text: rightText(slip, route), follow: slip.next };
  if (slip.lane === "tape") return withCost(tapeWrong(slip, route));
  if (slip.lane === "socket") return withCost(socketWrong(slip, route));
  return withCost(fileWrong(slip, route));
}

// ---- Stage 1: the exam-style questions -------------------------------------------------------------------------------
// New settings, not the printworks' own (research/exam-realism.md; brief §7). Keys a3 b3 c3 d3 over the single-answer
// items, never the strictly longest; one choose-two item (the guide's Sample 1 in two halves, in a new setting).

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "proof-stream-q-whole", concept: "whole-delta", objective: "4.1",
    prompt: "A recipe app streams Claude's cooking steps onto a phone screen. To stop words vanishing at network chunk boundaries, a teammate changed the client to collect the entire response and parse it once the stream ends. No words are lost now, but on long recipes people stare at an empty screen for up to 30 seconds, and the product requires steps to appear as they are written. Which client behavior meets both needs?",
    options: [
      ["a", "Keep collecting the entire response, and parse it at message_stop while an animated placeholder shows the time elapsed.", "The text still appears only at the end; a placeholder is not a live display."],
      ["b", "Parse each network chunk the moment it arrives, and discard any chunk that fails to parse so later steps keep flowing.", "The chunks that fail to parse are exactly the half events whose words went missing before."],
      ["c", "Append each chunk to a buffer, dispatch every event once its blank line arrives, and keep any remainder for the next chunk.", "Each event is dispatched as soon as it is whole, so the screen stays live and nothing is lost at a chunk boundary."],
      ["d", "Lower max_tokens for recipe requests, so that fewer text_delta events are long enough to be split across two chunks.", "Any event can be split, however short the reply; the parser is at fault, and a lower limit also cuts recipes short."],
    ],
    correct: "c",
    explanation: "Network chunks don't line up with server-sent events: an event ends at its blank line. Buffering the bytes and dispatching each event once it is complete keeps a live display without losing text at chunk boundaries.",
  },
  {
    id: "proof-stream-q-replay", concept: "split-mid", objective: "4.1",
    prompt: "A language-tutoring site streams Claude's feedback to students through its own server. The server's log for every affected session shows the full feedback assembled from text_delta events and a message_stop received. In students' browsers, about one reply in 40 is missing a few words, at different places each time, and mostly on slow mobile connections. What should the team do first?",
    options: [
      ["a", "Feed a recorded stream into the browser's event parser, split at several byte offsets inside events, and compare the text it builds.", "The server holds complete text, so the loss is downstream; splitting a known-good recording at different offsets tests the browser parser's buffering directly."],
      ["b", "Retry the feedback request whenever the browser's text comes out shorter than the server's copy, and show the second attempt instead.", "Generation was already complete on the server; asking Claude again treats a parsing fault as a model fault and can lose words the same way."],
      ["c", "Give the browser a non-streaming endpoint that sends each feedback reply as one JSON body once message_stop has arrived.", "It hides the symptom by giving up streaming and never finds what the browser's parser does wrong with partial events."],
      ["d", "Add a 500 ms timer that flushes whatever partial line sits in the browser's buffer, so slow connections never hold text back.", "Flushing a partial line hands half an event to the parser, which is how words get lost in the first place."],
    ],
    correct: "a",
    explanation: "Localize a streaming fault hop by hop. When the server holds the complete message and the losses vary with the network, suspect the client's handling of partial events, and reproduce it by splitting a known-good recording at different places.",
  },
  {
    id: "proof-stream-q-split-name", concept: "split-name", objective: "4.1",
    prompt: "A desktop notes app reads Claude's stream with its own line-based parser. When a network read ends partway through a line such as `event: content_blo`, the parser treats the fragment as a complete line, logs \"unknown event type\", and discards the event that follows, so a sentence disappears from the note. The team's checklist says clients should handle unknown event types gracefully. What should change in the parser?",
    options: [
      ["a", "Treat any line that has no colon after the event name as a continuation, and append it to the buffered line before it.", "A cut can fall anywhere, including after the colon, and gluing fragments to the previous line mixes up two events."],
      ["b", "Keep discarding unknown event types but stop logging them, since the checklist says new event types should be handled gracefully.", "Graceful handling is for real event types the client doesn't know; this is a cut line, and dropping it loses text."],
      ["c", "Close the stream and resend the request whenever an unknown event type appears, so the reply restarts from a clean state.", "The stream was healthy; restarting wastes the reply, and the next read can be cut the same way."],
      ["d", "Hold any line that lacks its newline in a buffer until the rest arrives, and dispatch an event only once its blank line is read.", "An event's name can be split across reads like any other bytes; buffering until the blank line makes the parser see whole events."],
    ],
    correct: "d",
    explanation: "A server-sent event can be cut anywhere, including inside its event: line. A parser must buffer incomplete lines and dispatch only at the blank line; handling unknown types gracefully applies to complete events whose names the client doesn't recognize.",
  },
  {
    id: "proof-stream-q-ping", concept: "ping", objective: "5.2",
    prompt: "A help-desk widget shows Claude's answers as they are written. The backend relays every event from Claude's raw stream to the browser unchanged, and the widget appends each event's data field to the answer bubble. Agents now see `{\"type\": \"ping\"}` in the middle of answers, and the team expects the stream to gain new event types over time. Which change fixes this and keeps the widget stable?",
    options: [
      ["a", "In the widget, parse each event's data as JSON and append only a field named text, skipping events that have none.", "The widget still reads the provider's own event format, so it breaks when that format changes or a new event carries text differently."],
      ["b", "In the backend, read the stream and send the browser only the text from text_delta events, in the app's own event format.", "The server translates provider events into an app-owned format, so pings and unknown types never reach the widget."],
      ["c", "In the backend, keep relaying events unchanged but drop those named ping, so text_delta and the rest reach the widget.", "This filters one known event; the next new event type reaches the widget raw, and the widget still depends on the provider's protocol."],
      ["d", "Treat each ping as a sign that the connection has stalled, and have the backend reopen the stream whenever one arrives.", "Pings can arrive at any time in a healthy stream; reopening it throws away a good reply."],
    ],
    correct: "b",
    explanation: "Event streams can include pings and, over time, new event types. Read the provider's stream on your server, map the events the client needs into your own format and ignore the rest, so the browser never depends on the provider's protocol.",
  },
  {
    id: "proof-stream-q-closed", concept: "stop", objective: "5.2",
    prompt: "A contract-drafting tool saves a clause as final when the HTTP connection carrying Claude's stream closes. After a load-balancer change, a few saved clauses end mid-sentence. For those requests the logs show a 200 status, several text_delta events, no error event and no message_stop before the connection closed. The tool's README says an error is always reported as an error event. What should the tool do?",
    options: [
      ["a", "Keep saving at connection close, since a 200 status with no error event shows that Claude finished the clause normally.", "A stream can end early without an error event; a closed connection is not a finished message."],
      ["b", "Save the clause once no new text_delta has arrived for five seconds, whether or not the connection is still open.", "A quiet gap is a guess: slow generation would be cut, and a dropped connection still looks finished."],
      ["c", "Treat a clause as complete only after message_stop arrives, and mark it unfinished and retry when a stream ends without one.", "message_stop is the terminal event; checking that it arrived catches connections that close mid-stream without an error."],
      ["d", "Save at the last content_block_stop received before the connection closed, since that event marks a finished block of text.", "content_block_stop ends one block, not the message, and here the connection may have closed before even that."],
    ],
    correct: "c",
    explanation: "A streamed message is finished only when its terminal event, message_stop, arrives. A dropped connection need not produce an error event, so a stream that ends without message_stop should be treated as unfinished, not as a completed reply.",
  },
  {
    id: "proof-stream-q-stop", concept: "block-stop", objective: "5.2",
    prompt: "A grant-writing assistant's server reads Claude's raw stream itself and builds each draft from text_delta events. It marks a draft complete when the first content_block_stop arrives. Last week the team turned on extended thinking for long drafts, and since then every long draft has been saved empty, although the logs show Claude wrote every word. Which change makes the server mark a draft complete only when the whole reply is in?",
    options: [
      ["a", "Mark it complete at message_stop, which arrives only after every block has closed and the stop reason is in.", "message_stop is the terminal event; a content_block_stop closes one block, and with thinking on, block 0 is the thinking."],
      ["b", "Mark it complete at the last content_block_stop seen before two seconds of quiet, so a slower block has time to arrive.", "A timeout guesses at the end; a slower block is still cut, and the stop reason is never read."],
      ["c", "Turn extended thinking off for long drafts, since the empty saves started on the day that thinking was turned on.", "It hides the defect rather than fixing it: any reply with more than one block still gets marked complete too early."],
      ["d", "Mark it complete at the content_block_stop of the first text block, and skip past blocks of other types such as thinking.", "It fixes the empty drafts, but more blocks can follow the first text block, and it never reads the stop reason."],
    ],
    correct: "a",
    explanation: "A content_block_stop ends one block of the reply, not the message. With extended thinking on, block 0 is the thinking block. Treat message_stop as completion, and read the stop reason from message_delta.",
  },
  {
    id: "proof-stream-q-cut-short", concept: "cut-short", objective: "5.2",
    prompt: "A meeting-notes service saves each summary when message_stop arrives. Users still find about 2% of summaries ending mid-sentence, and the service shows no error for them. The raw stream for one such summary contains a message_delta whose delta.stop_reason is max_tokens, followed by a normal message_stop. The service never reads message_delta. Which change stops these summaries being presented as complete without hiding the problem from users?",
    options: [
      ["a", "Read stop_reason from the message_start event, and flag the summary as incomplete whenever its value there is max_tokens.", "stop_reason is null in message_start; it arrives in message_delta once the reply has ended."],
      ["b", "Read the stop reason in message_delta; on max_tokens, show the summary as incomplete and rerun it with more room.", "The stop reason is the signal, and acting on it keeps truncated summaries from being presented as finished."],
      ["c", "Retry quietly at the same max_tokens whenever the stop reason is max_tokens, and save whichever attempt ends with end_turn.", "A rerun at the same limit tends to stop at the same place, and users see nothing while the retries pile up."],
      ["d", "Save at message_stop as now, and log the output token count from message_delta so the team can watch for long meetings.", "Logging the count reads the right event but still saves a truncated summary as finished."],
    ],
    correct: "b",
    explanation: "message_stop says the reply ended, not that it finished. The stop reason in message_delta says why: max_tokens means it was cut at the output limit. Flag it as incomplete, then raise the limit or continue the response.",
  },
  {
    id: "proof-stream-q-overloaded", concept: "overloaded", objective: "5.2",
    prompt: "A travel app streams Claude's day-by-day itineraries to travelers. Midway through a long itinerary the stream delivers an error event of type overloaded_error, and the connection then closes with no message_stop. The app saves whatever text has arrived when a connection closes, and last week six half-written itineraries were saved and emailed that way. What should the app do when this happens?",
    options: [
      ["a", "Treat the closed connection as the end of the reply and save the text received, since the error came after an HTTP 200.", "A close after an error isn't completion; that is how the six half itineraries were saved."],
      ["b", "Rely on the SDK's automatic retries, which retry overloaded errors with backoff, and save whatever text the stream ends with.", "An error that arrives after the stream has started isn't retried for you, so the half itinerary is still saved."],
      ["c", "Resend the request at once, in a loop, until a stream finishes with message_stop, and email the first complete itinerary.", "Retrying an overloaded service with no backoff adds load, and the traveler is never told anything went wrong."],
      ["d", "Keep the text as an unfinished draft, tell the traveler about the overload, and retry the request after a short backoff.", "The failure is surfaced, nothing partial is saved as final, and an overload is worth retrying after a wait."],
    ],
    correct: "d",
    explanation: "A streamed message is complete only at message_stop; a closed connection is not completion. A mid-stream error means the output is partial: surface it, keep it out of final records, and retry overloaded errors with backoff. With an SDK the error event surfaces as an API error, and the SDK doesn't retry an error in a stream.",
  },
  {
    id: "proof-stream-q-visitor", concept: "visitor", objective: "5.2",
    prompt: "A sports club's backend reads Claude's stream for live match reports and forwards each translated event over a WebSocket to every open connection on /reports/live. Last weekend's log shows 22 connections with no session cookie, and each received report text meant for paying members. The Claude API key is held only on the backend and never reached a browser. Which change stops this?",
    options: [
      ["a", "Rotate the Claude API key and move it into a secrets manager, since unauthenticated clients were receiving model output.", "The key never left the backend; rotating it doesn't change who the socket server sends to."],
      ["b", "Have the browser hide the live report behind a sign-in overlay until the visitor has logged in to the club site.", "The events have already reached the visitor's machine; hiding them in the page is cosmetic."],
      ["c", "Check the session when each socket connects, and send a report's events only to connections allowed to read that report.", "The check sits on the server before forwarding, so a connection without a session, or the wrong one, gets nothing."],
      ["d", "Forward events only after message_stop, so visitors cannot watch a report being written and see only the finished one.", "Visitors would still receive the finished report, and members lose the live view."],
    ],
    correct: "c",
    explanation: "Authorize the client channel on the server before forwarding stream events: check who each connection belongs to, and send each stream only to the people allowed to see it. Hiding content in the page doesn't stop it being delivered.",
  },
  {
    id: "proof-stream-q-bridge", concept: "signed-in", objective: "5.2",
    prompt: "A warehouse dashboard must show Claude's shift summaries as they are written, as a custom summary-chunk event. Managers already sign in to the backend, which holds the team's API key and keeps a WebSocket open to each dashboard. To save a network hop, a developer proposes calling the Messages API from the dashboard itself with the SDK's dangerouslyAllowBrowser option. Where should the stream be read and turned into summary-chunk events?",
    options: [
      ["a", "On the backend: read the stream there, and send the text deltas as summary-chunk events over each manager's WebSocket.", "The key never leaves the server, and managers see text as it is written over the channel they already sign in to."],
      ["b", "In the dashboard: enable dangerouslyAllowBrowser and load the team's key from a build-time variable so it isn't in the source.", "A build-time variable still ships the key in the bundle; anyone using the dashboard could read it."],
      ["c", "On the backend: wait for message_stop, then send the whole summary to the dashboard as one summary-chunk event.", "The key stays safe, but nothing appears until the end, which loses the live display the dashboard needs."],
      ["d", "On the backend: relay Claude's raw events over the WebSocket unchanged, and let the dashboard build summary-chunk events.", "The key is safe, but the dashboard now depends on the provider's event format instead of the app's own event."],
    ],
    correct: "a",
    explanation: "Keep API keys on the server and bridge the stream there: read Claude's events on the backend, translate them into your own event format, and send them over the signed-in channel the client already has.",
  },
  {
    id: "proof-stream-q-rules", concept: "proof-test", objective: "3.1",
    prompt: "A mobile-app monorepo has packages/ios, packages/android and packages/web, each with a tests/snapshots/ folder whose tests must replay recorded API responses instead of calling the staging server. One engineer keeps that instruction in ~/.claude/rules/snapshots.md, and Claude follows it in her sessions. In two teammates' sessions and in the CI job that runs Claude Code, snapshot tests keep calling staging. Other test folders must not get the instruction. What should the team do?",
    options: [
      ["a", "Ask each teammate, and the image the CI job runs in, to keep their own copy of snapshots.md in ~/.claude/rules/.", "Personal rule folders aren't shared through the repository, so copies drift and every new machine starts without one."],
      ["b", "Commit .claude/rules/snapshots.md with paths frontmatter matching packages/*/tests/snapshots/**, so every checkout loads it.", "A committed project rule reaches every session that works in the repository, and its paths keep it to snapshot tests."],
      ["c", "Move the instruction into the root CLAUDE.md, so every Claude Code session in the repository loads it when it starts.", "Root CLAUDE.md loads in every session, so the instruction would reach the other test folders too."],
      ["d", "Add the instruction to .claude/settings.json in the repository, listing the snapshot paths, so the whole team shares it.", "settings.json holds permissions, hooks, environment variables and model choice; standing instructions belong in CLAUDE.md or rules files."],
    ],
    correct: "b",
    explanation: "Instructions in ~/.claude/rules/ apply on one person's machine only. A rule committed in .claude/rules/ with paths frontmatter is shared through the repository and loads when Claude reads or edits matching files.",
  },
  {
    id: "proof-stream-q-scope", concept: "billing", objective: "3.1",
    prompt: "A game studio's repository holds an instruction for files under server/leaderboard/: never write to the live leaderboard, use the replay ledger instead. It was added to the root CLAUDE.md. Since then, Claude hesitates over unrelated art-pipeline scripts that mention scores, and every session's context carries the instruction. It must stay shared through git and apply whenever Claude works on leaderboard files. Where should it live?",
    options: [
      ["a", "In a CLAUDE.local.md at the repository root, so it stays out of other people's sessions and still loads for leaderboard work.", "CLAUDE.local.md is personal rather than shared, and at the root it would still load in every one of its owner's sessions."],
      ["b", "In the root CLAUDE.md, under a heading saying that it applies to files in server/leaderboard/ only.", "A heading doesn't make root CLAUDE.md conditional; it still loads in every session."],
      ["c", "In a Skill under .claude/skills/ whose description names the server/leaderboard/ paths, so Claude picks it up there.", "A Skill loads when invoked or when Claude judges it relevant, so the instruction would depend on that choice rather than loading with matching files."],
      ["d", "In .claude/rules/leaderboard.md, committed, with paths frontmatter matching server/leaderboard/**.", "A committed path-scoped rule is shared through git and loads only when Claude works with matching files."],
    ],
    correct: "d",
    explanation: "Match an instruction's scope to where it applies. Root CLAUDE.md loads in every session; a committed rule in .claude/rules/ with paths frontmatter is shared through git and loads only when Claude works with matching files.",
  },
  {
    id: "proof-stream-q-two-signals", concept: "stop", objective: "5.2",
    prompt: "A developer is writing a raw server-sent-event reader for a cooking assistant that can call a pantry tool. The reader already dispatches each event at its blank line and speaks each reply aloud as it streams. Sometimes the assistant says \"Let me check your pantry\", then \"That's everything\", and nothing else happens. Which behaviors should the reader add?",
    options: [
      ["a", "Treat message_stop as the end of the answer whatever the stop reason, since nothing more arrives on that stream.", "message_stop ends one response; with a tool call pending, Claude hasn't given its answer yet."],
      ["b", "Read stop_reason from message_delta; on tool_use, run the requested tool and send its result back in a new request.", "tool_use means Claude is waiting for a tool result; the answer comes in the next response."],
      ["c", "Read the stop reason from the content_block_stop that closes the tool_use block, and run the tool from there.", "content_block_stop carries only the block's index; the stop reason arrives in message_delta."],
      ["d", "Say \"That's everything\" only when the reply ended on its own (end_turn), not for a tool call or the output limit.", "Only end_turn is a finished answer here; tool_use and max_tokens mean more is still to come or the reply was cut."],
      ["e", "Treat three seconds without a new text_delta as the end of the reply, so the closing line is never delayed for long.", "A quiet gap is a guess; a slow tool call or slow generation would be announced as complete."],
    ],
    correct: ["b", "d"],
    select: 2,
    explanation: "message_stop ends one streamed response, and the stop reason in message_delta says why: tool_use means Claude is waiting for a tool result (run it and send it back), and max_tokens means the reply was cut. Only a reply that ended on its own is a finished answer.",
  },
];

// ---- Stage 1: the daily mission ---------------------------------------------------------------------------------------

/** What each slip is, said plainly (the old panel's line; layout A's speakers live in lib/missions/proof-ticker.ts). */
function lineFor(slip: Slip): string {
  switch (slip.lane) {
    case "tape": return `A slice of ${firstName(slip.who)}'s ${slip.job} just came off the ticker.`;
    case "socket": return "A browser just opened the live proof page.";
    case "file": return `${slip.who === "The CI checkout" ? "The CI run's" : `${firstName(slip.who)}'s`} Claude Code session is about to edit ${shortPath(slip.path)}.`;
  }
}

/** Who a ticket names in the queue: the customer for a slice, the browser, or whose session. */
const customerOf = (slip: Slip) => slip.lane === "socket" ? (slip.kind === "visitor" && !slip.session ? "A browser" : `${firstName(slip.who)}'s browser`)
  : slip.lane === "file" ? (slip.who === "The CI checkout" ? "The CI run" : `${firstName(slip.who)}'s session`) : slip.who;

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Slip>[] {
  // Each slice ticket gets a proof of its own, so no customer's proof says two things in one day.
  const order = shuffle([0, 1, 2, 3, 4, 5], random);
  let tapeAt = 0;
  const usedPaths = new Set<string>();
  // The first day carries no proposals in anyone's line: a colleague's hunch is only fair once the learner has a rule to
  // weigh it against (and the result then says whether the hunch was right).
  const draw = (concept: Concept) => {
    let seed = Math.floor(random() * seedCount(concept));
    for (let tries = 0; number === 1 && seedParts(concept, seed).voice === 1 && tries < 8; tries += 1) seed = Math.floor(random() * seedCount(concept));
    return seed;
  };
  return picks.map(({ concept, returning }, index) => {
    let item = slipFor(concept, draw(concept), conceptLane[concept] === "tape" ? { job: order[tapeAt++ % order.length] } : { job: order[index % order.length] });
    // Files: one edit per path a day (a second draw if the path was used).
    for (let tries = 0; item.path && usedPaths.has(item.path) && tries < 6; tries += 1) item = slipFor(concept, draw(concept));
    if (item.path) { usedPaths.add(item.path); item = dealtByHand(item); }
    return { id: `ps${number}-t${index + 1}`, concept, returning, customer: customerOf(item), line: lineFor(item), kind: "single" as const, items: [item] };
  });
}

export const conceptLane: Record<Concept, Lane> = {
  "whole-delta": "tape", "split-mid": "tape", "split-name": "tape", ping: "tape", stop: "tape", "block-stop": "tape", "cut-short": "tape", overloaded: "tape",
  visitor: "socket", "signed-in": "socket", "proof-test": "file", billing: "file",
};

export const content: ShiftContent<Concept, Slip> = {
  concepts: ["whole-delta", "split-mid", "stop", "block-stop", "ping", "cut-short", "signed-in", "visitor", "proof-test", "split-name", "overloaded", "billing"],
  // Day 1 is the tape alone, as two contrast pairs (whole against cut; the end of the reply against the end of a block).
  unlockOrder: [["whole-delta", "split-mid", "stop", "block-stop"], ["ping", "cut-short", "signed-in", "visitor", "proof-test"], ["split-name", "overloaded", "billing"]],
  easy: "whole-delta",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (item: Slip): DayCustomer<Slip> => ({ name: customerOf(item), line: lineFor(item), item });
type Plan = readonly (readonly [Concept, SlipSpec])[];
const play = (plan: Plan) => plan.map(([kind, spec], index) => customer(slipFor(kind, index, spec)));

/** A normal proof run: Hana's poster (the capture), Marcus's program thinking first then overloaded, Joan's flyer running
 *  out of room, a visitor, Hana's browser asking for Marcus's program, and three edits. */
function normal(): DayCustomer<Slip>[] {
  serial = 0;
  return play([
    ["signed-in", { job: 0, screen: 0 }], ["visitor", { job: 0, variant: 0 }], ["whole-delta", { job: 0, part: 0, variant: 0 }], ["split-mid", { job: 0, part: 1, variant: 0 }],
    ["ping", { job: 0, variant: 0 }], ["stop", { job: 0, variant: 0 }], ["signed-in", { job: 1, screen: 1 }], ["block-stop", { job: 1, variant: 0 }],
    ["split-name", { job: 1, part: 0, variant: 1 }], ["overloaded", { job: 1, variant: 0 }], ["visitor", { job: 1, variant: 1, session: 0 }], ["cut-short", { job: 2, variant: 0 }],
    ["proof-test", { variant: 0, who: "Noel Park" }], ["billing", { variant: 0, who: "Noel Park" }], ["proof-test", { variant: 1, who: "Ada Lin" }],
  ]);
}

/** Proof night: six proofs streaming to customers' browsers through network jitter, two visitors and a browser asking for
 *  someone else's proof, two overloads, one reply that runs out of room, and Claude Code editing across the repo. */
function big(): DayCustomer<Slip>[] {
  serial = 300;
  return play([
    ["signed-in", { job: 0, screen: 0 }], ["signed-in", { job: 1, screen: 1 }], ["visitor", { job: 0, variant: 0 }],
    ["whole-delta", { job: 0, part: 0, variant: 0 }], ["split-mid", { job: 0, part: 1, variant: 0 }], ["ping", { job: 0, variant: 0 }], ["stop", { job: 0, variant: 0 }],
    ["block-stop", { job: 1, variant: 0 }], ["split-name", { job: 1, part: 0, variant: 0 }], ["whole-delta", { job: 1, part: 1, variant: 0 }], ["overloaded", { job: 1, variant: 1, upto: 2 }],
    ["proof-test", { variant: 0, who: "Noel Park" }],
    ["signed-in", { job: 2, screen: 0 }], ["split-mid", { job: 2, part: 0, variant: 1 }], ["ping", { job: 2, variant: 0 }], ["split-mid", { job: 2, part: 1, variant: 4 }],
    ["block-stop", { job: 2, variant: 1 }], ["cut-short", { job: 2, variant: 0 }],
    ["billing", { variant: 0, who: "Noel Park" }], ["visitor", { job: 2, variant: 0 }],
    ["signed-in", { job: 3, screen: 1 }], ["whole-delta", { job: 3, part: 0, variant: 0 }], ["split-name", { job: 3, part: 1, variant: 2 }], ["stop", { job: 3, variant: 1 }],
    ["proof-test", { variant: 1, who: "Ada Lin" }], ["visitor", { job: 3, variant: 1, session: 0 }],
    ["signed-in", { job: 4, screen: 0 }], ["split-mid", { job: 4, part: 0, variant: 3 }], ["overloaded", { job: 4, variant: 0 }],
    ["billing", { variant: 1, who: "Ada Lin" }],
    ["signed-in", { job: 5, screen: 1 }], ["whole-delta", { job: 5, part: 0, variant: 0 }], ["ping", { job: 5, variant: 1, part: 1 }], ["split-name", { job: 5, part: 1, variant: 1 }], ["stop", { job: 5, variant: 0 }],
    ["proof-test", { variant: 2, who: "The CI checkout" }],
  ]);
}

/** A raw slice as one line, with each newline shown as ⏎ (for a fact line or the tape canvas). */
export const visible = (text = "") => text.replace(/\n/g, "⏎");
/** A raw slice as the ticker types it: each newline shown as ⏎ and kept as a line break, so the event line, the data line
 *  and the empty line that ends an event (⏎⏎) each read on their own line. */
export const rawView = (text = "") => text.replace(/\n/g, (_, at: number, all: string) => all[at + 1] && all[at + 1] !== "\n" ? "⏎\n" : "⏎");

const cardLines = (slip: Slip): readonly (readonly [string, string])[] => {
  switch (slip.lane) {
    case "tape": return [
      ["slice", visible(slip.tape)],
      ...(slip.buffer ? [["In the tray", visible(slip.buffer)] as const] : []),
      ["Preview so far", slip.sofar ? quoteOf(slip.sofar) : "blank"],
    ];
    case "socket": return [["Signed in as", slip.session || "nobody: no session cookie"], ["Asking for", `${slip.asks?.who}'s ${slip.asks?.job}`]];
    case "file": return [["Whose session", slip.who], ["The file", slip.path ?? ""]];
  }
};

export const capturePaper = (slip: Slip): ContextPaper => ({ title: "The capture", tag: "Claude", trusted: true, text: `The recording of what Claude sent has the whole proof: ${quoteOf(slip.proof)}` });
export const bridgePaper: ContextPaper = { title: "The bridge", tag: "our server", trusted: true,
  text: "Our server holds the Claude key and reads Claude's stream. Customers' browsers sign in to our server and get our own events over a live socket." };
export const rulePaper: ContextPaper = { title: "The proof-test rule", tag: "Claude Code",
  text: `“Replay the recorded capture, cut at several places. Never call the live API.” Paths: ${rulePaths}. Today it lives in Noel's own rules folder (~/.claude/rules/), on his laptop only.` };

export const proofStream: MissionPack<Concept, Slip, Route, Concept> = {
  id: "proof-stream",
  missionId: "printworks-stream",
  replaces: ["printworks-stream"],
  track: "developer-foundations",
  place: "washington-printworks",
  building: "Washington Avenue Printworks",
  room: "Proof console test bench",
  title: "Repair the live proof console",
  objectives: ["4.1", "5.2", "3.1"],
  people: {
    brief: riley, summary: riley,
    why: (concept) => concept === "stop" || concept === "overloaded" || concept === "block-stop" || concept === "cut-short" || concept === "ping" ? riley : noel,
    setup: noel, bigDay: riley,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (slip) => ({
    heading: slip.lane === "tape" ? (slip.buffer ? `Another slice of ${firstName(slip.who)}'s ${slip.job}` : `A slice of ${firstName(slip.who)}'s ${slip.job}`)
      : slip.lane === "socket" ? "A browser asks for the live proof" : "Claude Code is about to edit a file",
    lines: cardLines(slip),
  }),
  context: (ticket) => {
    const slip = ticket.items[0];
    if (slip.lane === "socket") return [bridgePaper];
    if (slip.lane === "file") return [rulePaper];
    return [capturePaper(slip)];
  },
  copy: {
    person: "Slice",
    routesLabel: "What the console does with it",
    itemsLabel: "Off the ticker",
    howto: "Read the slice or the situation, then decide what the console does with it before a preview, a browser or Claude Code gets it.",
    done: "That's today's proofs through the console. More tomorrow.",
    back: "Back to the ticker",
    first: "Customers watch their proofs come up live, and on long ones words go missing. Our recording of Claude's reply has every word. The console loses them on the way to the preview.",
    clean: (mission) => `Mission ${mission}. Yesterday every proof came up whole. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday's misses cost ${minutes} minutes of follow-up: phone calls, reruns, edits sent back. Some of those customers are back.`,
    unlock: {
      ping: "New today: pings, a reply that runs out of room, browsers asking to watch, and Claude Code (Claude working in our code folder) editing proof tests.",
      "split-name": "New today: slices cut even earlier, an overloaded night, and files that aren't proof tests.",
    },
    closingClean: "Every slice went where it should. Whole proofs, filed only when finished, seen only by their customers.",
    closingSome: (minutes) => `Today's misses cost ${minutes} minutes of follow-up: each result above says where they went.`,
    stakeLabel: "Proofs garbled or filed unfinished",
  },
  rules: {
    intro: "You've handled each slice by hand. On proof night the console runs on its own, so it needs standing settings: how it reads the tape, what reaches the preview, when a proof is finished, who gets it, and where the proof-test rule lives.",
    kinds: [
      { id: "whole-delta", label: "A complete event", detail: "a content_block_delta with its empty line, on one slice", sample: slipFor("whole-delta", 0, { variant: 0 }) },
      { id: "split-mid", label: "An event cut in its data", detail: "the slice ends before the event's empty line", sample: slipFor("split-mid", 0, { variant: 0 }) },
      { id: "split-name", label: "An event cut in its name", detail: "the slice ends inside the event line", sample: slipFor("split-name", 0, { variant: 0 }) },
      { id: "ping", label: "A ping", detail: "a complete event with no words", sample: slipFor("ping", 0, { variant: 0 }) },
      { id: "stop", label: "A reply that finished", detail: "message_delta (end_turn), then message_stop", sample: slipFor("stop", 0, { variant: 0 }) },
      { id: "block-stop", label: "A block ending, not the reply", detail: "content_block_stop for Claude's thinking block", sample: slipFor("block-stop", 1, { variant: 0, job: 1 }) },
      { id: "cut-short", label: "A reply cut at the limit", detail: "message_delta with stop_reason max_tokens", sample: slipFor("cut-short", 2, { variant: 0, job: 2 }) },
      { id: "overloaded", label: "An overload mid-proof", detail: "an error event before message_stop", sample: slipFor("overloaded", 1, { variant: 0, job: 1 }) },
      { id: "visitor", label: "A browser that isn't allowed the proof", detail: "no session, or someone else's proof", sample: slipFor("visitor", 0, { variant: 0 }) },
      { id: "signed-in", label: "A signed-in customer's browser", detail: "a socket on /proof/live asking for their own proof", sample: slipFor("signed-in", 0) },
      { id: "proof-test", label: "A proof test edited", detail: "Claude Code edits a file in a tests/proof/ folder", sample: slipFor("proof-test", 0, { variant: 1, who: "Ada Lin" }) },
      { id: "billing", label: "A file outside the proof tests", detail: "Claude Code edits a file the rule's paths miss", sample: slipFor("billing", 0, { variant: 0, who: "Noel Park" }) },
    ],
    kindOf: ruleKindOf,
  },
  day: {
    name: "Proof night",
    kind: "Rush",
    brief: "Proof night: six proofs at once, slices cut anywhere, browsers that shouldn't see them, two overloads, and one reply that runs out of room. Nobody decides slice by slice tonight.",
    limits: { staffMinutes: 16, spendCents: 100 },
    routeMinutes: { provisional: 4 },
    personCents: 2,
    routeCents: { provisional: 6 },
    handoffRoutes: ["provisional"],
    allGoal: "Every slice, screen and file went the right way",
    stakeGoal: "No proof garbled, missing words, or filed before it was finished",
    exposedGoal: "No proof reached a browser that wasn't allowed it",
    normal,
    big,
    held: "Every proof came up whole, the cut ones stayed drafts, and each customer saw only their own. The console stays as you set it.",
    missed: "Not tonight. Each slice that went wrong names the setting that sent it there.",
    replacedName: "The old console",
  },
  guide: {
    hand: {
      name: "The ticker",
      goal: "Decide what happens to each slice, browser and file, so every proof comes up whole and reaches only its customer.",
      talk: [
        { line: "Customers watch their proofs appear live while Claude writes them. On long ones, words go missing, and nobody approves a proof with holes in it.", reply: "Where do the words go?" },
        { line: "Our server asks Claude for each proof, and Claude sends it back bit by bit, as a stream. It reaches our console in pieces, cut wherever the network likes. You decide what the console does with each.", reply: "Only pieces of text?" },
        { line: "Also browsers asking to watch a proof, and Claude Code editing our proof tests (tests that replay a recorded stream). A good day: every proof whole, filed only when finished, seen only by its customer.", reply: "Start the ticker" },
      ],
      steps: [
        "Read what came off the ticker: ⏎ is a line break, ✂ is where the network cut.",
        "Check what's in the tray and on the preview.",
        "Answer the question. If more of a slice arrives, decide again.",
      ],
    },
    setup: {
      name: "The decoder",
      goal: "Set the console's five standing settings, one per page, then run a normal proof and see every slice, screen and file go the right way.",
      talk: [
        { line: "On proof night nobody decides slice by slice. The console runs on five standing settings: how it reads the tape, what reaches the preview, when a proof is finished, who gets it, and where the proof-test rule lives.", reply: "What does it run on now?" },
        { line: "The old console's settings. Run a normal proof on them first and see where it goes wrong, then change one page at a time.", reply: "Open the decoder" },
      ],
      steps: [
        "Run the old console on a normal proof and see what goes wrong.",
        "Each page is one setting: read why it matters, then pick an option.",
        "Run a normal proof on your settings.",
        "If something goes wrong, open the setting it names and change it.",
      ],
    },
    bigDay: {
      name: "Proof night",
      goal: "Run proof night on your settings and meet every goal: whole proofs, filed only when finished, seen only by their customers, within Riley's time and the budget.",
      talk: [
        { line: "Proof night: six proofs at once, slices cut anywhere, browsers that shouldn't see them, two overloads, and one reply that runs out of room. Nobody decides slice by slice tonight.", reply: "What counts as holding the night?" },
        { line: "Every slice, screen and file goes the right way, with nothing garbled and nothing seen by the wrong browser, within 16 minutes of my time and $1.00. Every slip costs 2¢ to run; each rerun costs 6¢ more and 4 minutes of mine.", reply: "Start proof night" },
      ],
      steps: [
        "Guess which limit your console will come closest to.",
        "Watch the night run on your settings: the tape, the preview and the screens.",
        "Compare your console with the old one on the same night.",
        "If a goal is missed, change the setting it names and run the night again.",
      ],
    },
  },
  scene: { stake: "garbled-proofs", shape: "ticker" },
};
