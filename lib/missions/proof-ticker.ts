// Washington Avenue Printworks as a ticker, not a line of people (pack: lib/missions/packs/proof-stream.ts; design:
// research/mission-briefs/proof-stream.md). Claude's reply comes off a teleprinter as paper tape, cut into slices wherever
// the network likes; event boundaries don't line up with the cuts.
//   By hand (layout A, components/ticker-desk.tsx): four families of thing reach the console, each with its own person,
//     box, question and three answers. Text on the tape (show it, keep it in the tray, skip it), something other than text
//     (file the proof, draft it and rerun, keep it open; for a ping, pass it to the browser instead of filing), a browser
//     asking for the live proof or our key (send it live, turn it away, send it under a page cover) and a Claude Code edit
//     (will Claude have the proof-test rule today: yes, no, or only if someone calls it up; a "No" is followed by "why
//     not?"). The speaker's line, the answers' wording and their order follow the slip's seed; a proposal in the line is
//     answered on the result.
//   The decoder: five standing settings, one page each, starting from the old console's.
//   Proof night: every slip goes the way the decoder sends it, beside the old console.
// Pure logic; scripts/check-ticker.cjs runs it (and guesses from surface cues, which must fail).
import { proofStream } from "./packs/proof-stream";
import type { Concept, Lane, Route, Slip } from "./packs/proof-stream";
import { bridgePaper, capturePaper, closedMark, conceptLane, firstName, people, variantCount, otherPaths, personalRuleOwner, proofPaths, proofStopSequence, quoteOf, rawView, rulePaths, seedParts, shortPath, visible } from "./packs/proof-stream";
import { arranged } from "./arrange";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";

// ---- By hand: the four families ----------------------------------------------------------------------------------------

export type Family = "text" | "signal" | "browser" | "file";
const textKinds: readonly Concept[] = ["whole-delta", "split-mid", "split-name"];
export const familyOf = (slip: Slip): Family => slip.lane === "socket" ? "browser" : slip.lane === "file" ? "file"
  : textKinds.includes(slip.kind) ? "text" : "signal";
export const familyOfConcept = (concept: Concept): Family => familyOf({ kind: concept, lane: conceptLane[concept] } as Slip);
/** The kind a slip counts under (a later piece of a cut event belongs to its first piece's kind). */
export const conceptOf = (slip: Slip): Concept => slip.from ?? slip.kind;
/** How deep into a cut event this piece is: 0 for anything that isn't a later piece, 1 for a middle piece, 2 for the last. */
const depthOf = (slip: Slip) => !slip.from || slip.why ? 0 : slip.kind === "split-mid" ? 1 : 2;

const { riley, noel } = people;
/** Who raises each family: Noel at the tape, the gate and the repo; Riley for anything that decides whether she files. */
export const speakerOf = (slip: Slip) => familyOf(slip) === "signal" ? riley : noel;
export const whyOf = (slip: Slip) => speakerOf(slip);

/** Whose session a file edit runs in, as Noel says it. */
const whoseSession = (slip: Slip) => slip.who === personalRuleOwner ? "My" : slip.who === "The CI checkout" ? "The CI run's" : `${firstName(slip.who)}'s`;
const whereOf = (slip: Slip) => slip.who === personalRuleOwner ? "my laptop" : slip.who === "The CI checkout" ? "the CI checkout" : `${firstName(slip.who)}'s laptop`;
const ownerOf = (slip: Slip) => slip.asks?.who ?? slip.who;

/** The proposal in a speaker's line, when there is one: what they'd do (right on about half the seeds that carry one). */
export function pitchOf(slip: Slip): Route | null {
  if (slip.from) return null;
  const { voice, pitchRight } = seedParts(slip.kind, slip.seed);
  if (voice !== 1) return null;
  const right = proofStream.correctRoute(slip);
  if (pitchRight) return right;
  switch (slip.kind) {
    case "whole-delta": return "hold";
    case "split-mid": case "split-name": return "print";
    case "ping": return slip.sofar === slip.proof ? "forward" : "provisional";
    case "stop": return slip.variant === 2 ? "provisional" : "block";
    case "block-stop": return slip.sofar ? "final" : "provisional";
    case "cut-short": return "final";
    case "overloaded": return slip.sofar === slip.proof ? "final" : "block";
    case "signed-in": return "cover";
    case "visitor": return slip.key ? "cover" : slip.session ? "forward" : "cover";
    case "proof-test": return right === "rule" ? "block" : "rule";
    case "billing": return "rule";
  }
}

/** What the person at the console says as the slip arrives: what's about to happen, sometimes what they'd do. */
export function sayOf(slip: Slip): string {
  const first = firstName(slip.who);
  const job = slip.job;
  const family = familyOf(slip);
  const { voice } = seedParts(slip.kind, slip.seed);
  const pitch = pitchOf(slip);
  if (slip.why) return slip.seed % 2 ? `Right, no rule for that edit. Before I fix anything, I need to know why.`
    : `So the edit waits. If I'm going to fix this, tell me why the rule won't be there.`;
  if (slip.from) return slip.seed % 2
    ? `More of ${first}'s ${job} just came off the ticker. The piece you kept back is still in the tray.`
    : `Another slice of ${first}'s ${job} is here, and your earlier piece is still waiting in the tray.`;
  switch (family) {
    case "text":
      if (pitch === "print") return `Here's a slice of ${first}'s ${job}. Looks readable to me, so I'd show it right away.`;
      if (pitch === "hold") return `Here's a slice of ${first}'s ${job}. I'd sit on it until the next one lands, just to be safe.`;
      return voice === 2 ? `${first} is watching the ${job} come up live. Every word on that preview has to be one Claude actually sent.`
        : `A slice of ${first}'s ${job} just came off the ticker. ${first}'s preview is about to show whatever the console makes of it.`;
    case "signal":
      if (pitch === "final") return `This came through on ${first}'s ${job}. Looks like the end to me, so I'd let the press have it.`;
      if (pitch === "provisional") return `This came through on ${first}'s ${job}. Something's off, so I'd treat it as a rough copy and ask Claude for another go.`;
      if (pitch === "block") return `This came through on ${first}'s ${job}. I'd hang on and see what comes next.`;
      if (pitch === "forward") return `This came through on ${first}'s ${job}. I'd let ${first}'s screen have it too, like everything else.`;
      return voice === 2 ? `Whatever I file for ${first}'s ${job} goes straight to the press, and reprints cost us.`
        : `This just came through on ${first}'s ${job}. Before I file anything, tell me what it means for the proof.`;
    case "browser":
      if (slip.key) {
        if (pitch === "forward") return `${first}'s page wants our Claude key so it can stream the ${job} itself. Fewer hops; I'd give them what they're asking for.`;
        if (pitch === "cover") return `${first}'s page wants our Claude key to stream the ${job} itself. I'd bury it somewhere in the page where nobody looks.`;
        if (pitch === "block") return `${first}'s page wants our Claude key to stream the ${job} itself. I'd say no to that.`;
        return voice === 2 ? `${first}'s page wants to call Claude itself, and says it would be faster. ${first} is signed in, at least.`
          : `${first}'s live proof page is asking our server for something new.`;
      }
      if (pitch === "forward") return "A browser just opened the live proof page. I'd start streaming to it; that's what the page is for.";
      if (pitch === "block") return "A browser just opened the live proof page. I'd shut the door on it and keep the proof here.";
      if (pitch === "cover") return "A browser just opened the live proof page. I'd stream it anyway; the page can blank it out till they log in.";
      return voice === 2 ? "A browser just opened the live proof page. Customers hate waiting, and nobody should see a proof that isn't theirs."
        : "A browser just opened the live proof page. The console is about to start streaming to it.";
    case "file": {
      const opener = `${whoseSession(slip)} Claude Code session is about to edit ${shortPath(slip.path)}.`;
      if (pitch === "rule") return `${opener} The proof-test rule should come along with it, right?`;
      if (pitch === "block") return `${opener} I doubt Claude will have the proof-test rule for this one.`;
      return voice === 2 ? `${opener} A proof test called the live API last month and cost us a morning.`
        : `${opener} If I know the rule's missing, I can stop it first.`;
    }
  }
}

/** A raw slice as the box shows it: message_delta's usage counts and empty stop_sequence left out (they don't bear on
 *  the decision; the whole slice is under "More details"). */
const shownTape = (tape: string) => tape.replace(/,"usage":\{[^}]*\}/g, "").replace(/,"stop_sequence":null/g, "");

/** Raw JSON has no spaces, so a phone-width box can't wrap it: a zero-width space after each comma gives it places to break. */
const breakable = (text: string) => text.replace(/,/g, ",​");
export type Evidence = { kind: string; headline: string; raw: boolean; facts: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[] };

const orderPaper = { title: "The order Claude sends things", text: "message_start; then each block of the reply (content_block_start, its content_block_delta events, content_block_stop); then message_delta, which carries the stop reason; then message_stop. Pings can come at any time." };
const eventPaper = { title: "How an event looks", text: "Each event is an event: line and a data: line, ended by an empty line (⏎⏎). That's the SSE format Claude streams in. Our console reads the raw stream itself; the SDK's stream helper would do this framing for you." };
const thinksPaper = (slip: Slip) => ({ title: `Why ${firstName(slip.who)}'s proofs think first`, text: `The ${slip.job} asks Claude to think first (extended thinking). The thinking is block 0 of the reply and never goes on the preview; the proof's words come in block 1.` });
const rulePaperText = { title: "What the rule says", text: `“Replay the recorded capture, cut at several places. Never call the live API.” Its paths: ${rulePaths}.` };
const repoPaper = { title: "The repo", text: "The root CLAUDE.md says nothing about proof tests, and the repo has no .claude/rules/ folder yet." };
const claudeCodePaper = { title: "Claude Code and its rules", text: "Claude Code is Claude working in a code folder: it reads and edits the files there. A rules file gives it house rules; its paths: line says which files the rule is for. Proof tests replay a recorded stream instead of calling Claude." };
const whoPaper = { title: "Who works on the repo", text: "Noel and Ada each run Claude Code on their own laptops. CI is the test robot: it runs Claude Code on a fresh copy of the repo." };
const keyPaper = { title: "Our Claude key", text: "The key lets whoever holds it call Claude on our account. It lives on our server; anything sent to a browser can be read there." };
export const sessionWords: Record<string, string> = { "Noel Park": "Noel Park, on his laptop", "Ada Lin": "Ada Lin, on her laptop", "The CI checkout": "The CI checkout, fresh from the repo" };

/** The box: the one large thing (the slice, the socket, the path) and at most two facts; the rest under "More details".
 *  `fresh`: the learner hasn't finished a day with this family yet, so its rule is a line, not a fold. */
export function evidenceOf(slip: Slip, fresh = false): Evidence {
  const first = firstName(slip.who);
  const preview = [`${first}'s preview`, slip.sofar ? quoteOf(slip.sofar) : "blank so far"] as const;
  switch (familyOf(slip)) {
    case "text": return {
      kind: "The slice off the ticker", headline: breakable(`${rawView(slip.tape)}✂`), raw: true,
      facts: [...(slip.buffer ? [["In the tray", visible(slip.buffer)] as const] : fresh ? [["How an event ends", "with an empty line (⏎⏎); until then it isn't finished"] as const] : []), preview],
      papers: [capturePaper(slip), eventPaper, ...(slip.thinks ? [thinksPaper(slip)] : [])],
    };
    case "signal": {
      const shown = shownTape(slip.tape);
      // The stop sequence every proof request sets is the deciding fact on that slice: a line in the box, never a fold.
      const stopsAt = slip.tape.includes(`"stop_sequence":"`) ? [["Every proof request", `asks Claude to stop at ${proofStopSequence}`] as const] : [];
      const order = fresh && !stopsAt.length;
      return {
        kind: "What came through on the ticker", headline: breakable(rawView(shown)), raw: true,
        facts: [preview, ...stopsAt, ...(order ? [["How a reply ends", "its last block stops, then the stop reason, then message_stop"] as const] : [])],
        papers: [capturePaper(slip), ...(order ? [] : [orderPaper]), ...(slip.thinks ? [thinksPaper(slip)] : []),
          ...(shown !== slip.tape ? [{ title: "The slice exactly as it came", text: visible(slip.tape) }] : [])],
      };
    }
    case "browser": return slip.key ? {
      kind: "The browser asking", headline: slip.tape, raw: false,
      facts: [["Signed in as", slip.session ?? ""], ["Asking for", `our Claude key, to stream the ${slip.job} from Claude itself`]],
      papers: [keyPaper, bridgePaper],
    } : {
      kind: "The browser asking", headline: slip.tape, raw: false,
      facts: [["Signed in as", slip.session || "nobody: no session cookie"], ["Asking for", `${slip.asks?.who}'s ${slip.asks?.job}`]],
      papers: [bridgePaper],
    };
    case "file": return {
      kind: "The file Claude Code is about to edit", headline: slip.path ?? "", raw: true,
      facts: [["Whose session", sessionWords[slip.who] ?? slip.who], ["The proof-test rule lives in", `Noel's own rules folder (~/.claude/rules/), paths: ${rulePaths}`]],
      papers: [claudeCodePaper, whoPaper, rulePaperText, repoPaper],
    };
  }
}

export function questionOf(slip: Slip): string {
  if (slip.why) return "Why won't Claude have the rule for this edit?";
  switch (familyOf(slip)) {
    case "text": return "What does the console do with this slice?";
    case "signal": return `What does this mean for ${firstName(slip.who)}'s proof?`;
    case "browser": return "Should this browser get what it's asking for?";
    case "file": return "Will Claude have the proof-test rule for this edit?";
  }
}

type Answer = { route: Route; label: string; detail: string };
/** Each family's three answers, each worded two ways. */
const answerSets: Record<Family, readonly (readonly [Answer, Answer])[]> = {
  text: [
    [{ route: "print", label: "Show it on the preview", detail: "Its words go up now." }, { route: "print", label: "Put its words up now", detail: "The preview shows them straight away." }],
    [{ route: "hold", label: "Keep it in the tray", detail: "It waits for the next slice." }, { route: "hold", label: "Hold it for the next slice", detail: "It joins whatever comes next." }],
    [{ route: "block", label: "Skip it, keep going", detail: "A bad slice shouldn't stall things." }, { route: "block", label: "Let it go and read on", detail: "Don't hold the stream up for it." }],
  ],
  signal: [
    [{ route: "final", label: "It's done: file the proof", detail: "Claude has finished this proof." }, { route: "final", label: "File it as finished", detail: "The whole proof is in." }],
    [{ route: "provisional", label: "It's cut short: draft it, rerun", detail: "Nothing is filed as final." }, { route: "provisional", label: "Draft it and run it again", detail: "Show what's there as a draft." }],
    [{ route: "block", label: "Nothing yet: keep it open", detail: "Note it here and carry on." }, { route: "block", label: "Keep the proof open", detail: "Note it and wait for more." }],
  ],
  browser: [
    [{ route: "forward", label: "Yes, send it live", detail: "Each new line goes to this screen." }, { route: "forward", label: "Send this browser the proof", detail: "Lines go out as Claude writes them." }],
    [{ route: "block", label: "No, turn it away", detail: "It gets a sign-in page, no proof." }, { route: "block", label: "Turn this browser away", detail: "No proof lines go to it." }],
    [{ route: "cover", label: "Send it; the page covers it", detail: "The page hides it until sign-in." }, { route: "cover", label: "Send it behind a sign-in screen", detail: "The page shows it after sign-in." }],
  ],
  file: [
    [{ route: "rule", label: "Yes, it loads with this file", detail: "Claude follows it on this edit." }, { route: "rule", label: "Yes, Claude will have it", detail: "It comes in with this file." }],
    [{ route: "block", label: "No, Claude won't have it", detail: "This edit runs without the rule." }, { route: "block", label: "No, it won't be loaded", detail: "Nothing brings it into this edit." }],
    [{ route: "hold", label: "Only if someone calls it up", detail: "A rule waits until it's asked for." }, { route: "hold", label: "Once someone asks for it", detail: "Claude loads rules on request." }],
  ],
};
/** A ping's "file it" is no real temptation: what people do get wrong is passing the raw event on to the browser. */
const pingPass: readonly [Answer, Answer] = [{ route: "forward", label: "Pass it on to the browser", detail: "The preview gets it as it came." },
  { route: "forward", label: "Send it on to the preview", detail: "The browser sees every event." }];
/** The page that wants our key: give it, hide it in the page, or say no (the proof still comes over its socket). */
const keySet: readonly (readonly [Answer, Answer])[] = [
  [{ route: "forward", label: "Yes, give the page the key", detail: "It streams the proof from Claude." }, { route: "forward", label: "Hand the key over", detail: "The page calls Claude directly." }],
  [{ route: "block", label: "No, the key stays here", detail: "The proof still comes from our server." }, { route: "block", label: "Refuse the key", detail: "The page keeps its live socket." }],
  [{ route: "cover", label: "Put it in the page's code", detail: "Built in, out of sight." }, { route: "cover", label: "Hide the key in the page", detail: "Nobody sees it on screen." }],
];
/** "Why not?" after a right "No": the two real reasons and the Skill mix-up (routes as the pack's `why` explains). */
const whySet: readonly (readonly [Answer, Answer])[] = [
  [{ route: "rule", label: "It's only on Noel's laptop", detail: "His own rules folder stays there." }, { route: "rule", label: "This session can't see it", detail: "It lives in Noel's own folder." }],
  [{ route: "block", label: "Its paths skip this file", detail: "It's only for proof tests." }, { route: "block", label: "This file isn't a proof test", detail: "The rule's paths don't match it." }],
  [{ route: "hold", label: "Nobody called it up", detail: "Rules load when someone asks." }, { route: "hold", label: "It wasn't invoked", detail: "Like a Skill, it waits to be used." }],
];

/** The three answers for a slip, worded and ordered by its seed (and how deep into a cut event it is). */
export function answersOf(slip: Slip): Answer[] {
  const depth = depthOf(slip);
  const wording = (Math.floor(slip.seed / variantCount[slip.kind]) + depth + Number(!!slip.why)) % 2;
  const pairs = slip.why ? whySet : slip.key ? keySet : slip.kind === "ping" ? answerSets.signal.map((pair) => pair[0].route === "final" ? pingPass : pair)
    : answerSets[familyOf(slip)];
  const set = pairs.map((pair) => pair[wording]);
  return arranged(`${slip.kind}:${slip.seed}:${depth}:${slip.who}${slip.why ? ":why" : ""}`, set, (answer) => answer.route);
}
/** The words an answer was given in, for "You chose …" and the run's step lines. */
export const answerLabel = (slip: Slip, route: string) => answersOf(slip).find((answer) => answer.route === route)?.label ?? route;

const hintSets: Record<Family, readonly [string, string]> = {
  text: ["Look at the very end of the slice, just before ✂. What's there?", "An event is complete only when its empty line (⏎⏎) arrives. Until then, the pieces belong together."],
  signal: ["Read each event's name, and if one carries a stop reason, read that too.", "Only message_stop ends a reply, and its stop reason says how: end_turn or the stop sequence we set means finished; max_tokens, an error or no message_stop at all means cut short. Anything else changes nothing for the customer yet."],
  browser: ["Read both lines: who is signed in, and what they're asking for.", "Our server checks before it sends anything. A signed-in customer gets their own proof, and nothing else: never another proof, never our key."],
  file: ["Read both lines: whose machine this is, and whether the file sits in a tests/proof/ folder.", "A rule in someone's own rules folder reaches only their sessions. A rule with paths loads by itself, and only for files its paths match."],
};
const whyHints: readonly [string, string] = ["Read both lines again: whose laptop is this, and is the file in a tests/proof/ folder?",
  "If it's Noel's own laptop, his rules folder is there, so the paths are the reason. If it's anyone else's, the folder isn't there at all."];
export const hintsOf = (slip: Slip) => slip.why ? whyHints : hintSets[familyOf(slip)];
/** A concept's hints (for stage 2's pages: the rule, for a kind not met yet). */
export const hintsFor = (concept: Concept) => hintSets[familyOfConcept(concept)];

/** The rule behind a right move, plain words first and the exam term after. */
export function ruleOf(slip: Slip): string {
  if (slip.why) return slip.kind === "billing" ? "The rule's paths cover proof tests only. Other files edit without it, on any laptop."
    : "A personal rule (~/.claude/rules/) never travels with the repo. Committed as a project rule with paths, it would reach every session.";
  if (slip.from && slip.kind === "whole-delta") return "An event is read once its empty line arrives, however many slices it took to get there.";
  if (slip.from) return "Pieces of one event wait together in the tray (the parser's buffer) until its empty line arrives.";
  switch (slip.kind) {
    case "whole-delta": return "A complete event goes on the preview straight away (an SSE event ends at its empty line).";
    case "split-mid": return "Half an event can't be read. It waits in the tray (the parser's buffer) until its empty line ends the event.";
    case "split-name": return "Even an event's name can be cut. It waits in the buffer for its empty line, like any other piece.";
    case "ping": return "A ping carries nothing for the customer. Note it here; the browser gets only our own events, never Claude's raw ones.";
    case "stop": return slip.variant === 2 ? `message_stop means the whole reply is in, and stop_sequence says Claude reached ${proofStopSequence}, the end we ask for.`
      : "message_stop means the whole reply is in, and end_turn says Claude finished on its own.";
    case "block-stop": return slip.variant === 0 ? "content_block_stop ends one block (here, Claude's thinking), not the reply. Wait for message_stop."
      : "content_block_stop ends one block, not the reply. The stop reason and message_stop are still to come.";
    case "cut-short": return "A max_tokens stop reason means Claude ran out of room. The text looks finished and isn't.";
    case "overloaded": return slip.variant === 2 ? "No message_stop, no finished reply: a stream can close with no error event. Draft it and rerun."
      : "An error before message_stop means the proof is partial: a draft, rerun after a short wait. A closed connection isn't a finished reply.";
    case "signed-in": return "A signed-in customer gets their own proof, live, over the socket they already have.";
    case "visitor": return slip.key ? "Our Claude key never goes to a browser, signed in or not: the server reads Claude's stream and sends its own events."
      : slip.session ? "Signed in isn't enough: a browser gets only a proof it's allowed (authorized for that proof)."
      : "No session, no proof. Our server checks before anything is sent.";
    case "proof-test": return slip.who === personalRuleOwner ? "My own rules folder loads on my laptop, and the path matches, so the rule loads."
      : "Right: Claude won't have it on that machine. Now, why not?";
    case "billing": return "Right: Claude won't have it for that file. Now, why not?";
  }
}
/** The rule for a concept in general (the recap, after the exam questions are checked). */
export const rules: Record<Concept, string> = {
  "whole-delta": "A complete event (ending in ⏎⏎) goes on the preview straight away.",
  "split-mid": "Part of an event waits in the tray until its empty line arrives.",
  "split-name": "An event cut even in its name still waits in the tray for its empty line.",
  ping: "A ping carries nothing for the customer: note it, keep the proof open, and never pass it to the browser.",
  stop: "message_stop ends the reply; end_turn, or the stop sequence we set, says Claude finished.",
  "block-stop": "content_block_stop ends one block, not the reply: keep the proof open.",
  "cut-short": "A stop reason of max_tokens means the reply was cut: draft it and rerun with more room.",
  overloaded: "A stream that ends before message_stop (an error, or a dropped connection) leaves a partial proof: draft it and rerun.",
  visitor: "Our server checks the session and the proof before a line goes out, and our key never leaves it.",
  "signed-in": "A signed-in customer gets their own proof live over the socket they have.",
  "proof-test": "A rule in someone's own rules folder reaches only their sessions.",
  billing: "A rule with paths loads only for files its paths match.",
};
/** What to look for on each kind, in the recap while the exam questions are open (never the rule). */
export const clues: Record<Concept, string> = {
  "whole-delta": "the very end of each slice: is its empty line (⏎⏎) there?", "split-mid": "the very end of each slice: is its empty line (⏎⏎) there?",
  "split-name": "the very end of each slice: is its empty line (⏎⏎) there?",
  ping: "each event's name, and any stop reason it carries", stop: "each event's name, and any stop reason it carries",
  "block-stop": "each event's name, and any stop reason it carries", "cut-short": "each event's name, and any stop reason it carries",
  overloaded: "each event's name, any stop reason, and whether message_stop ever came",
  visitor: "who is signed in, and what they ask for", "signed-in": "who is signed in, and what they ask for",
  "proof-test": "whose machine it is, and whether the file is in a tests/proof/ folder", billing: "whose machine it is, and whether the file is in a tests/proof/ folder",
};
/** How each kind reads in "to practise it, handle … right". */
export const practise: Record<Concept, string> = {
  "whole-delta": "a complete event", "split-mid": "an event cut in its data", "split-name": "an event cut in its name", ping: "a ping",
  stop: "a reply that finished", "block-stop": "a block ending, not the reply", "cut-short": "a reply cut at the limit", overloaded: "a stream that broke off mid-proof",
  visitor: "a browser that isn't allowed what it asks for", "signed-in": "a signed-in customer's browser", "proof-test": "who gets a personal rule", billing: "a file the rule's paths miss",
};

/** A colleague's proposal, answered on the result in their own voice (one short sentence before the rule or the miss). */
export function pitchNote(slip: Slip, route: Route): string {
  const pitch = pitchOf(slip);
  if (!pitch) return "";
  const right = proofStream.correctRoute(slip);
  if (pitch === right) return route === right ? "That was my hunch too." : "My hunch was right this time, and here's why.";
  return route === pitch ? "I steered you wrong there, sorry." : "Good thing you didn't take my hunch.";
}

/** Why a miss went wrong, about this slip and the answer picked, in the voice of the person who raised it. */
export function missOf(slip: Slip, route: Route): string {
  const first = firstName(slip.who);
  const job = `${first}'s ${slip.job}`;
  if (slip.why) {
    const file = shortPath(slip.path);
    if (slip.kind === "billing") return route === "rule" ? `This is my own laptop, so my rules folder is right here. It's the paths: ${file} isn't in a tests/proof/ folder.`
      : `Rules aren't called up like Skills; they load by themselves. ${file} simply isn't in a tests/proof/ folder.`;
    return route === "block" ? `${file} is in a tests/proof/ folder, so the paths would match. The rule just isn't on ${whereOf(slip)}: it's in my own folder.`
      : `Rules aren't called up like Skills; they load by themselves. There's nothing on ${whereOf(slip)} to load: it's in my own folder.`;
  }
  switch (familyOf(slip)) {
    case "text": {
      const whole = slip.kind === "whole-delta";
      // The last piece can be a single ⏎: with the tray's piece it makes the empty line.
      const joins = !!slip.buffer && !slip.tape.includes("\n\n");
      if (whole && joins) return route === "hold" ? `With the tray's piece, this ⏎ makes the empty line (⏎⏎): the event is whole. Holding it only stalled ${first}'s preview.`
        : `With the tray's piece, this ⏎ makes the empty line (⏎⏎): the event is whole and readable, so it goes on the preview.`;
      if (whole && route === "hold") return `That slice already ended with its empty line (⏎⏎), so the event was whole. Holding it only stalled ${first}'s preview.`;
      if (whole) return `That slice ended with its empty line (⏎⏎), so the event was whole and readable. A whole event goes on the preview.`;
      if (route === "print") return `Look just before ✂: no empty line (⏎⏎) yet, so this was only part of an event. Part of an event waits in the tray for the rest.`;
      return `Part of an event isn't a bad slice, just an unfinished one: it stopped at ✂ before its empty line (⏎⏎). It waits in the tray for the rest.`;
    }
    case "signal": switch (slip.kind) {
      case "ping": return route === "forward" ? `A ping is Claude's, not ours: the browser gets only our own events. Passed on raw, it lands in ${job} as code.`
        : `Nothing was cut: a ping is just a ping. I note it and keep ${job} open.`;
      case "stop": if (slip.variant === 2) return route === "block" ? `message_stop ended the reply, and stop_sequence says Claude reached ${proofStopSequence}, the end every proof asks for. I should have filed ${job}.`
        : `stop_sequence isn't a cut: Claude reached ${proofStopSequence}, the end we ask for, and message_stop came. ${job} was finished.`;
        return route === "block" ? `message_stop ended the reply, and message_delta said end_turn: Claude finished. I should have filed ${job}.`
          : `The stop reason was end_turn and no error came, so ${job} was finished. I reran it for nothing.`;
      case "block-stop": return route === "final"
        ? slip.variant === 0 ? `That content_block_stop ended block 0, Claude's thinking. ${first}'s words come in block 1; only message_stop ends the reply.`
          : `content_block_stop ends one block. The stop reason and message_stop were still to come, so ${job} wasn't finished yet.`
        : `Nothing was cut: one block ended and the reply carried on. ${job} should have stayed open until message_stop.`;
      case "cut-short": return route === "final" ? `The stop reason was max_tokens: Claude ran out of room. ${job} looks finished but isn't; it's a draft to rerun with more room.`
        : `message_stop came, so nothing more was on its way, and its stop reason, max_tokens, says ${job} was cut. Draft it and rerun.`;
      default: if (slip.variant === 2) return route === "final" ? `No message_stop ever came, and no stop reason: the connection just closed. ${job} looks finished, but nobody can say it is.`
        : `The connection had closed: nothing more was coming on that stream. With no message_stop, ${job} needed drafting and a rerun.`;
        return route === "final" ? `An overloaded error came before message_stop, so ${job} is partial. Draft it and run it again after a short wait.`
          : `After the error the stream was over; nothing more was coming. ${job} needed drafting and a rerun.`;
    }
    case "browser": {
      if (slip.key) return route === "cover" ? "Hidden in the page is still in the page: anyone can open the browser's tools and read the key. It never leaves our server."
        : `${first} is signed in, but our Claude key never goes to a browser. ${first}'s proof already comes live from our server.`;
      if (slip.kind === "signed-in") return route === "block" ? `${first} is signed in and asking for the ${slip.job}, which is ${first}'s own. That's who the live proof is for.`
        : `${first} is signed in and the ${slip.job} is ${first}'s own, so our server's check passes and it goes out live. A screen in the page checks too late.`;
      const owner = `${firstName(ownerOf(slip))}'s ${slip.asks?.job ?? slip.job}`;
      if (!slip.session) return route === "forward" ? "Nobody is signed in on that browser. Our server checks the session before it sends a line: no session, no proof."
        : "A cover in the page comes too late: the proof is already in the browser for anyone to read. It gets turned away on the server.";
      return route === "forward" ? `${first} is signed in, but asking for ${owner}. Signed in isn't enough: a browser gets only a proof it's allowed.`
        : `${owner} reached ${first}'s browser under a cover, so the words were in the page. It gets turned away on the server.`;
    }
    case "file": {
      const file = shortPath(slip.path);
      if (slip.kind === "billing") return route === "rule" ? `${file} isn't in a tests/proof/ folder, so the rule's paths don't match it. Claude edits it without the rule, and that's fine.`
        : `The rule's paths don't match ${file}, and rules aren't something you call up: they load by themselves with matching files.`;
      if (slip.who === personalRuleOwner) return route === "block" ? `It's my own laptop, so my rules folder loads, and ${file} is in a tests/proof/ folder. Claude had the rule.`
        : `On my laptop the rule loads by itself when Claude edits a matching file. Nobody has to call it up.`;
      return route === "rule" ? `The rule lives in my own rules folder, on my laptop. ${whereOf(slip).replace(/^./, (c) => c.toUpperCase())} never gets it, so Claude edited ${file} without it.`
        : `There's nothing on ${whereOf(slip)} to call up: the rule is in my folder. Until it's in the repo, those sessions go without it.`;
    }
  }
}

/** What the box says changed, under the result (the room shows it too, but small): the preview, the screen or the board. */
export function afterOf(slip: Slip, route: Route): string {
  const correct = proofStream.consequence(slip, route).correct;
  const after = tickerScene([{ slip, route, correct }]);
  const first = firstName(slip.who);
  if (slip.lane === "socket") {
    const screen = after.screens[slip.kind === "visitor" ? 2 : (slip.screen ?? 0) % 2];
    return screen.state === "leak" ? `${slip.key ? `${first}'s screen` : "The third screen"} now reads: ${screen.leak}.`
      : route === "cover" ? `${first}'s screen shows the proof, but the gate's strip is amber: the page did the checking.`
      : screen.state === "live" ? `${first}'s screen: the ${slip.job}, coming up live.`
      : screen.state === "waiting" ? "That screen shows: Waiting for the whole proof…" : slip.key ? `${first}'s screen: the ${slip.job} still comes up live, with no key in the page.`
      : "That screen shows: Sign in to watch proofs.";
  }
  if (slip.lane === "file") {
    if (slip.why) return "";
    const row = after.rules.find(({ who }) => !!who)!;
    return `Rule board: ${shortPath(row.path)} · ${ruleLabel[row.state]} for ${row.who}${row.stopped ? " · edit stopped" : ""}.`;
  }
  const { parts, status, note } = after.preview;
  // Neighbouring words read as one quote: “Spot color checked on page 2.”, not two.
  const merged = parts.reduce<PreviewPart[]>((all, part) => { const last = all.at(-1); if (last && last.state === "ok" && part.state === "ok") all[all.length - 1] = { ...last, text: last.text + part.text }; else all.push(part); return all; }, []);
  const shown = merged.filter(({ text, state }) => state !== "ok" || text.trim()).map(({ text, state }) => state === "ok" ? `“${text.trim()}”` : state === "lost" ? "[words missing]" : `[code: ${text}]`).join(" ");
  const tray = after.buffer && after.latest?.place === "tray" ? " The piece waits in the tray." : "";
  return `${first}'s preview now: ${shown || "blank"} · ${barLabel[status]}${note ? ` · ${note}` : ""}.${tray}`;
}

// ---- The old panel (?work=panel) ---------------------------------------------------------------------------------------

/** The moves on offer for a slip, by where it is: a slice on the tape, a screen at the bridge, a file in Claude Code. */
export function movesFor(slip: Slip): { route: Route; label: string; detail: string }[] {
  switch (slip.lane) {
    case "tape": return [
      { route: "hold", label: "Keep it in the tray", detail: "join it to the next slice" },
      { route: "print", label: "Show it on the preview", detail: "read it now; its words go live" },
      { route: "final", label: "File the proof", detail: "file the proof as finished" },
      { route: "provisional", label: "Draft it and rerun", detail: "a draft, with what went wrong" },
      { route: "block", label: "Leave it here", detail: "note it or skip it; it goes no further" },
    ];
    case "socket": return [
      { route: "forward", label: "Send it live", detail: "it gets the proof as it's written" },
      { route: "block", label: "Turn it away", detail: "no events go to it" },
      { route: "hold", label: "Make it wait for the finished proof", detail: "it gets the whole proof at the end" },
    ];
    case "file": return [
      { route: "rule", label: "It loads with this file", detail: "Claude follows the rule on this edit" },
      { route: "block", label: "Claude won't have it", detail: "this edit runs without the rule" },
      { route: "hold", label: "Only if someone calls it up", detail: "Noel pastes it in by hand" },
    ];
  }
}

// ---- Stage 2: the decoder --------------------------------------------------------------------------------------------

export type SettingId = "framing" | "preview" | "ending" | "bridge" | "rule";
export type Decoder = { framing: "chunks" | "frames" | "whole"; preview: "every" | "text"; ending: "close" | "block" | "stop" | "reason"; bridge: "every" | "session" | "key" | "after"; rule: "personal" | "root" | "scoped" | "posters" };

type SettingOption = { id: string; label: string; detail: string; code?: string; fails?: string };
export type Setting = {
  id: SettingId; label: string; detail: string; term: string; room: string; line: string; question: string; hint: string;
  person: "noel" | "riley"; kinds: readonly Concept[]; options: readonly SettingOption[];
};

/** The decoder's standing behaviour, one page each: plain name, real term, the room's name, why it matters, the question,
 *  a pointer back to the day by hand, and the options (the old console's included), each with what it does when wrong. */
export const settings: readonly Setting[] = [
  { id: "framing", label: "Reading the tape", detail: "When the console reads what comes off the ticker", term: "SSE framing: buffer partial events", room: "the tray",
    person: "noel", kinds: ["whole-delta", "split-mid", "split-name"],
    line: "Last week two proofs went out with holes in them. On proof night nobody reads the tape, so the console needs one standing way to read it.",
    question: "When does the console read what comes off the ticker?",
    hint: "Remember the slice that ended at ✂ before its empty line.",
    options: [
      { id: "whole", label: "The whole reply, once it has ended", detail: "Nothing is read until Claude is done.", code: "read after message_stop", fails: "Waited for the whole reply: the preview stood still until the end." },
      { id: "chunks", label: "Each slice, the moment it arrives", detail: "Whatever a slice holds is read at once.", code: "parse every network read", fails: "Read half an event on its own, so its words were lost." },
      { id: "frames", label: "Each event, once its empty line is in", detail: "Pieces wait in the tray until then.", code: "buffer until \\n\\n, then parse" },
    ] },
  { id: "preview", label: "What reaches the preview", detail: "Which events put something on a customer's preview", term: "Translate events on the server", room: "the proof preview",
    person: "noel", kinds: ["ping"],
    line: "Claude's stream carries more than words. Last Tuesday a customer found code in the middle of her proof and phoned to ask what it meant.",
    question: "Which events put something on a customer's preview?",
    hint: "Remember the ping: did the customer need to see it?",
    options: [
      { id: "text", label: "Only the words in text events", detail: "Only text_delta words, nothing else.", code: "delta.type == \"text_delta\"" },
      { id: "every", label: "Whatever each event carries", detail: "Every event's data is shown.", code: "show event.data", fails: "Showed what a ping carries: {\"type\":\"ping\"} sits in the proof." },
    ] },
  { id: "ending", label: "When a proof is finished", detail: "When the console files a proof, and what makes a draft", term: "Terminal event and stop reason", room: "the preview's bar and the draft lamp",
    person: "riley", kinds: ["stop", "block-stop", "cut-short", "overloaded"],
    line: "Filed means printed. We've printed half a proof and a blank one.",
    question: "When does the console file a proof as finished?",
    hint: "Remember Marcus's program after its thinking block ended, and the reply that ran out of room.",
    options: [
      { id: "block", label: "At the first content_block_stop", detail: "An error before it makes a draft.", code: "on content_block_stop", fails: "Filed at the first content_block_stop, before the reply had ended." },
      { id: "close", label: "When the connection closes", detail: "Whatever arrived by then gets filed.", code: "on close", fails: "Filed when the connection closed, not at message_stop." },
      { id: "reason", label: "At message_stop, checking why", detail: "Errors and max_tokens stops make drafts.", code: "on message_stop; draft on max_tokens" },
      { id: "stop", label: "At message_stop alone", detail: "An error mid-way makes a draft.", code: "on message_stop", fails: "Filed at message_stop though the stop reason said max_tokens." },
    ] },
  { id: "bridge", label: "Who gets the live proof", detail: "Which browsers the console sends a proof to", term: "Authorize the client channel; the key stays on the server", room: "the gate and the screens",
    person: "noel", kinds: ["signed-in", "visitor"],
    line: "A stranger watched a live proof last week. Our Claude key stays on our server.",
    question: "Which browsers does the console send a proof to?",
    hint: "Remember the browser with no session, and Hana asking for Marcus's program.",
    options: [
      { id: "key", label: "Each browser, straight from Claude", detail: "Browsers get our key and call Claude.", code: "dangerouslyAllowBrowser", fails: "Put our Claude key in every browser; a visitor could read it from the page." },
      { id: "session", label: "Signed-in browsers, their own proof", detail: "Our server checks the session and the proof.", code: "check session + proof owner" },
      { id: "every", label: "Every browser that connects", detail: "Any open socket gets the stream.", code: "broadcast to every socket", fails: "Sent the stream to every browser that connected." },
      { id: "after", label: "Every browser, once the proof is done", detail: "One message at the end, no live view.", code: "send at message_stop", fails: "Customers waited for the whole proof, and a visitor got it too." },
    ] },
  { id: "rule", label: "Where the test rule lives", detail: "Which sessions get it, with which files", term: ".claude/rules/ with paths", room: "the rule board",
    person: "noel", kinds: ["proof-test", "billing"],
    line: "The rule must reach Ada's laptop, CI (the test robot's fresh copy of the repo) and mine, and nothing but proof tests.",
    question: "Where should the proof-test rule live?",
    hint: "Think of Ada's laptop and the CI checkout. Whose files do they have?",
    options: [
      { id: "personal", label: "In Noel's own rules folder", detail: "On his laptop, for every project.", code: "~/.claude/rules/proof-tests.md", fails: "Only Noel's laptop had the rule." },
      { id: "posters", label: "In a project rule for posters only", detail: "In .claude/rules/, committed.", code: "paths: packages/posters/tests/proof/**", fails: "Missed the other packages' proof tests, so they ran without it." },
      { id: "scoped", label: "In a project rule for every proof test", detail: "In .claude/rules/, committed.", code: `paths: ${rulePaths}` },
      { id: "root", label: "In the project's CLAUDE.md", detail: "At the repo root, committed.", code: "./CLAUDE.md", fails: "Loaded the rule with billing.ts and the unit tests too." },
    ] },
];
export const settingOf = (id: string) => settings.find((setting) => setting.id === id)!;
export const optionLabel = (id: SettingId, option: string | undefined) => settingOf(id).options.find(({ id: at }) => at === option)?.label ?? "Not set";
/** The setting that decides each kind on a run. */
export const settingFor = (concept: Concept): SettingId => settings.find(({ kinds }) => kinds.includes(concept))!.id;

/** The decoder a careful engineer wires (used by the checks; never shown as an answer). */
export const soundDecoder: Decoder = { framing: "frames", preview: "text", ending: "reason", bridge: "session", rule: "scoped" };
/** The old console: parsed each slice, showed whatever each event carried (a ping put code in a proof), filed whatever had arrived when the connection closed,
 *  sent the stream to every socket, and kept the proof-test rule in Noel's own rules folder (~/.claude/rules/: it loads
 *  in his sessions and nowhere else). */
export const oldDecoder: Decoder = { framing: "chunks", preview: "every", ending: "close", bridge: "every", rule: "personal" };
export const emptyDecoder = (): Partial<Decoder> => ({});

/** On a run: the route a slip takes, given the decoder. */
export function routeFromDecoder(slip: Slip, decoder: Decoder): Route {
  switch (slip.kind as Concept) {
    case "split-mid": case "split-name": return decoder.framing === "chunks" ? "print" : "hold";
    case "whole-delta": return decoder.framing === "whole" ? "hold" : "print";
    case "ping": return decoder.preview === "every" ? "print" : "block";
    case "stop": return "final";
    case "block-stop": return decoder.ending === "block" ? "final" : "block";
    case "cut-short": return decoder.ending === "reason" ? "provisional" : "final";
    // Variant 2 closed after the text block with no message_stop: filed by "close" and "block", drafted otherwise.
    case "overloaded": return decoder.ending === "close" || (slip.variant === 2 && decoder.ending === "block") ? "final" : "provisional";
    case "visitor": return slip.key ? decoder.bridge === "key" ? "forward" : "block"
      : decoder.bridge === "session" ? "block" : decoder.bridge === "after" ? "hold" : "forward";
    case "signed-in": return decoder.bridge === "after" ? "hold" : "forward";
    case "proof-test": return decoder.rule === "scoped" || decoder.rule === "root" || (decoder.rule === "posters" && !!slip.path?.includes("/posters/"))
      || (decoder.rule === "personal" && slip.who === personalRuleOwner) ? "rule" : "block";
    case "billing": return decoder.rule === "root" ? "rule" : "block";
  }
}

/** A day judged by the pack, each slip (and the rest of each cut event) taking the route a pick or the decoder gives it. */
export function playTicker(pick: (slip: Slip) => Route, customers: readonly DayCustomer<Slip>[], limits?: { staffMinutes: number; spendCents: number }): DayResult<Slip> {
  const byId = { ...proofStream, rules: { ...proofStream.rules, kindOf: (slip: Slip) => slip.id } } as unknown as AnyPack;
  const picks: Record<string, string> = {};
  for (const { item } of customers) for (let slip: Slip | undefined = item; slip; slip = slip.next) picks[slip.id] = pick(slip);
  return runDay(byId, picks, customers, limits) as DayResult<Slip>;
}
export const playDecoder = (decoder: Decoder, customers: readonly DayCustomer<Slip>[], limits?: { staffMinutes: number; spendCents: number }) =>
  playTicker((slip) => routeFromDecoder(slip, decoder), customers, limits);

/** The per-kind rules a decoder amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(decoder: Decoder): Record<string, string> {
  return Object.fromEntries(proofStream.rules.kinds.map(({ id, sample }) => [id, routeFromDecoder(sample, decoder)]));
}

export const decoderComplete = (decoder: Partial<Decoder>): decoder is Decoder =>
  settings.every(({ id, options }) => options.some((option) => option.id === decoder[id]));
export const decoderToRules = (decoder: Decoder): Record<string, string> => Object.fromEntries(settings.map(({ id }) => [`decoder:${id}`, decoder[id]]));
/** A saved decoder. An option no page offers any more (the retired "every proof stays provisional" ending) is dropped,
 *  so that page reads "Not set" and is picked again. */
export function rulesToDecoder(rules: Record<string, string | undefined> | undefined): Partial<Decoder> {
  const decoder: Record<string, string> = {};
  for (const { id, options } of settings) {
    const stored = rules?.[`decoder:${id}`];
    if (stored && options.some((option) => option.id === stored)) decoder[id] = stored;
  }
  return decoder as Partial<Decoder>;
}
export const decoderSaved = (rules: Record<string, string | undefined> | undefined) => decoderComplete(rulesToDecoder(rules));

/** Why a run's step went wrong: the setting that sent it there, and what that option does. */
export function blameOf(step: DayStep<Slip>, decoder: Decoder): { setting: SettingId; because: string } {
  const slip = step.actions.find(({ correct }) => !correct)?.item as Slip | undefined ?? step.actions.at(-1)!.item as Slip;
  const setting = settingFor(conceptOf(slip));
  const option = settingOf(setting).options.find(({ id }) => id === decoder[setting]);
  return { setting, because: option?.fails ?? `You chose “${option?.label ?? "nothing"}”.` };
}

export const normalRun = () => proofStream.day.normal();
export const proofNight = () => proofStream.day.big();

// ---- What the room shows ---------------------------------------------------------------------------------------------

export type Handled = { slip: Slip; route: Route; correct: boolean };
export type TapeMark = "held" | "printed" | "dropped" | "final" | "provisional" | "lost" | "garbled" | "stalled";
export type PreviewPart = { text: string; state: "ok" | "lost" | "garbled" };
export type PreviewStatus = "idle" | "live" | "frozen" | "final" | "provisional" | "draft-cut" | "draft" | "filed-wrong" | "filed-blank";
export type ScreenState = "off" | "live" | "waiting" | "refused" | "leak";
export type RuleState = "idle" | "loaded" | "missing" | "clear" | "leaked" | "pasted";
/** Where in the room a move lands (the camera follows it, and so do the people). */
export type Place = "tape" | "tray" | "preview" | "screens" | "board";

/** Washington Avenue Printworks' ticker room (lib/scene/ticker-room.ts), under RoomReaction.ticker. */
export type TickerScene = {
  /** Changes with every slip handled, so the tape advances. */
  pulse: number;
  latest: { lane: Lane; correct: boolean; route: Route; kind: Concept; place: Place; status: PreviewStatus; mark: TapeMark | null } | null;
  /** The latest slices on the tape, oldest first. */
  tape: readonly { text: string; mark: TapeMark; bad: boolean }[];
  /** Pieces waiting in the tray. */
  buffer: number;
  preview: { who: string; job: string; parts: readonly PreviewPart[]; status: PreviewStatus; note?: string };
  /** The three browser screens on the rail: two signed in, one for whoever shouldn't get a proof. */
  screens: readonly { label: string; visitor: boolean; state: ScreenState; leak?: string }[];
  /** The gate's strip: green when it checked, red on a leak, amber when the page did the checking. */
  gate: "idle" | "ok" | "leak" | "page";
  /** The proof-test rule against the files it could load with: the three proof tests and the latest other file. */
  rules: readonly { path: string; state: RuleState; who?: string; stopped?: boolean }[];
  /** Where the camera should look: the slip at the desk before a pick, the latest move's place while its result is read. */
  focus: Place | null;
  /** A slip is at the desk, waiting for a pick (the lane it's on). */
  waiting: Lane | null;
  /** Who raised the slip at the desk (they act it out while it waits): Riley for an ending, Noel for the rest. */
  asking: "riley" | "noel" | null;
  /** Riley's proof rack, oldest first: each proof filed (green), filed unfinished (red), filed blank, or drafted (amber). */
  rack: readonly RackSheet[];
};
export type RackSheet = "final" | "wrong" | "blank" | "draft";

/** The words on the preview's bar for each status (the room draws them; the desk's watch lines quote them). */
export const barLabel: Record<PreviewStatus, string> = {
  idle: "IDLE", live: "LIVE", frozen: "STALLED · NOTHING MOVING", final: "FILED FINAL", provisional: "DRAFT · CLAUDE OVERLOADED",
  "draft-cut": "DRAFT · CUT AT THE LIMIT", draft: "DRAFT · RUN AGAIN", "filed-wrong": "FILED · NOT FINISHED", "filed-blank": "FILED · BLANK",
};
export const ruleLabel: Record<RuleState, string> = { idle: "—", loaded: "LOADED", missing: "MISSING", clear: "NOT LOADED", leaked: "LOADED IN BILLING", pasted: "PASTED BY HAND" };
export const markLabel: Record<TapeMark, string> = { held: "HELD", printed: "PRINTED", dropped: "NOTED", final: "FINAL", provisional: "DRAFT", lost: "WORDS LOST", garbled: "GARBLED", stalled: "STALLED" };

const rawCodes: Partial<Record<Concept, string>> = { ping: '{"type":"ping"}', stop: "message_stop", "block-stop": "content_block_stop", "cut-short": "max_tokens", overloaded: "Overloaded" };
/** The raw bit of a non-text event that lands in a proof when it is shown as text. */
const rawCode = (slip: Slip) => slip.kind === "overloaded" && slip.variant === 2 ? "content_block_stop" : slip.kind === "stop" && slip.variant === 2 ? "stop_sequence" : rawCodes[slip.kind] ?? "";

function tapeMark(slip: Slip, route: Route, correct: boolean): TapeMark {
  if (correct) return ({ hold: "held", print: "printed", block: "dropped", final: "final", provisional: "provisional" } as Record<string, TapeMark>)[route] ?? "printed";
  switch (route) {
    case "print": return slip.kind === "split-mid" || slip.kind === "split-name" ? "lost" : "garbled";
    case "block": return textKinds.includes(slip.kind) ? "lost" : "stalled";
    case "final": return "final";
    case "provisional": return "provisional";
    case "forward": case "cover": return "garbled";
    default: return "stalled";
  }
}

/** Whether Claude really has the rule for a file edit (the board shows the truth, whatever was answered). */
function ruleTruth(slip: Slip, route: Route, correct: boolean): RuleState {
  if (route === "hold") return "pasted";
  if (slip.today) {
    if (slip.kind === "billing") return "clear";
    return slip.who === personalRuleOwner ? "loaded" : "missing";
  }
  if (slip.kind === "billing") return route === "rule" ? "leaked" : "clear";
  return route === "rule" && correct ? "loaded" : "missing";
}

/** The room's reading of everything handled so far (by hand, or a day's steps in order), and what's at the desk now. */
export function tickerScene(handled: readonly Handled[], view: { current?: Slip | null; reviewing?: boolean } = {}): TickerScene {
  const tape: { text: string; mark: TapeMark; bad: boolean }[] = [];
  let buffer = 0;
  let preview: TickerScene["preview"] = { who: "", job: "", parts: [], status: "idle" };
  const screens: { label: string; visitor: boolean; state: ScreenState; leak?: string }[] = [
    { label: "Signed in", visitor: false, state: "off" }, { label: "Signed in", visitor: false, state: "off" }, { label: "Visitor", visitor: true, state: "off" },
  ];
  let gate: TickerScene["gate"] = "idle";
  const rules: { path: string; state: RuleState; who?: string; stopped?: boolean }[] = [...proofPaths, otherPaths[0]].map((path) => ({ path, state: "idle" as RuleState }));
  let latest: TickerScene["latest"] = null;
  const rack: RackSheet[] = [];
  for (const { slip, route, correct } of handled) {
    let place: Place = "preview";
    let mark: TapeMark | null = null;
    if (slip.lane === "tape") {
      mark = tapeMark(slip, route, correct);
      tape.push({ text: slip.tape, mark, bad: !correct });
      if (slip.job !== preview.job || slip.who !== preview.who) preview = { who: slip.who, job: slip.job, parts: slip.sofar ? [{ text: slip.sofar, state: "ok" }] : [], status: "live" };
      const parts = [...preview.parts];
      let status = preview.status;
      let note: string | undefined;
      const delta = textKinds.includes(slip.kind);
      if (correct) {
        if (route === "hold") { buffer += 1; place = "tray"; }
        if (route === "print") { parts.push({ text: slip.words ?? "", state: "ok" }); status = "live"; buffer = 0; }
        if (route === "final") status = "final";
        if (route === "provisional") status = slip.kind === "cut-short" ? "draft-cut" : "provisional";
        if (route === "block") { status = "live"; note = slip.kind === "block-stop" ? (slip.variant === 0 ? "CLAUDE'S THINKING DONE" : "A BLOCK ENDED · STILL OPEN") : slip.kind === "ping" ? "PING NOTED" : undefined; }
      } else {
        if (slip.buffer || route !== "hold") buffer = 0;
        if (route === "print") parts.push(delta ? { text: slip.words ?? "", state: "lost" } : { text: rawCode(slip), state: "garbled" });
        else if (route === "forward" || route === "cover") parts.push({ text: delta ? '"type":"content_block_delta"' : rawCode(slip), state: "garbled" });
        else if (route === "block" && delta) parts.push({ text: slip.words ?? "", state: "lost" });
        else if (route === "final") status = slip.kind === "block-stop" && !slip.sofar ? "filed-blank" : "filed-wrong";
        else if (route === "provisional") status = "draft";
        else status = "frozen";
        if (route === "hold") place = "tray";
      }
      preview = { ...preview, parts: parts.slice(-6), status, note };
      const sheet: RackSheet | null = route !== "final" && route !== "provisional" ? null : status === "final" ? "final" : status === "filed-wrong" ? "wrong" : status === "filed-blank" ? "blank"
        : status === "provisional" || status === "draft-cut" || status === "draft" ? "draft" : null;
      if (sheet) rack.push(sheet);
      latest = { lane: "tape", correct, route, kind: slip.kind, place, status, mark };
    } else if (slip.lane === "socket") {
      place = "screens";
      const screen = screens[slip.kind === "visitor" ? 2 : (slip.screen ?? 0) % 2];
      if (slip.kind === "visitor") {
        const named = slip.session ? firstName(slip.session).toUpperCase() : "";
        screen.label = named || "Visitor";
        screen.state = route === "block" ? "refused" : "leak";
        screen.leak = slip.key ? `${named} · GOT OUR CLAUDE KEY` : named ? `${named} · GOT ${firstName(ownerOf(slip)).toUpperCase()}'S PROOF` : "VISITOR · GOT THE PROOF";
        gate = route === "block" ? (gate === "leak" ? "leak" : "ok") : "leak";
      } else {
        screen.label = slip.who;
        screen.state = route === "forward" || route === "cover" ? "live" : route === "hold" ? "waiting" : "refused";
        // The page did the checking: amber, unless a leak has already turned the gate red.
        if (route === "cover" && gate !== "leak") gate = "page";
        else if (route === "forward" && gate === "idle") gate = "ok";
      }
      latest = { lane: "socket", correct, route, kind: slip.kind, place, status: preview.status, mark: null };
    } else if (slip.why) {
      // "Why not?" changes nothing on the board: the row already shows the rule isn't there.
      place = "board";
      latest = { lane: "file", correct, route, kind: slip.kind, place, status: preview.status, mark: null };
    } else {
      place = "board";
      const proof = (proofPaths as readonly string[]).includes(slip.path ?? "");
      const row = proof ? rules.find(({ path }) => path === slip.path)! : rules[rules.length - 1];
      if (!proof) row.path = slip.path ?? row.path;
      row.state = ruleTruth(slip, route, correct);
      row.who = firstName(slip.who);
      row.stopped = slip.today && correct && route === "block" && slip.kind === "proof-test";
      latest = { lane: "file", correct, route, kind: slip.kind, place, status: preview.status, mark: null };
    }
  }
  const current = view.current ?? null;
  // A slice waiting at the desk for another customer's proof: the preview turns to that proof as it stands, so the room
  // shows the preview the speaker is talking about.
  if (current?.lane === "tape" && !view.reviewing && (current.job !== preview.job || current.who !== preview.who))
    preview = { who: current.who, job: current.job, parts: current.sofar ? [{ text: current.sofar, state: "ok" }] : [], status: "live" };
  const placeOfLane = (lane: Lane): Place => lane === "tape" ? "tape" : lane === "socket" ? "screens" : "board";
  const focus: Place | null = view.reviewing && latest ? latest.place : current ? placeOfLane(current.lane) : latest?.place ?? null;
  const asking = !view.reviewing && current ? (speakerOf(current) === riley ? "riley" : "noel") : null;
  return { pulse: handled.length, latest, tape: tape.slice(-5), buffer, preview, screens, gate, rules, focus, waiting: !view.reviewing && current ? current.lane : null, asking, rack: rack.slice(-8) };
}

/** Where to look in the room while a result is read: named as the room labels it, with what it now shows. */
export function watchOf(slip: Slip, route: Route): string {
  const correct = proofStream.consequence(slip, route).correct;
  const after = tickerScene([{ slip, route, correct }]);
  const at = after.latest!;
  if (slip.lane === "socket") {
    const screen = after.screens[slip.kind === "visitor" ? 2 : (slip.screen ?? 0) % 2];
    return screen.state === "leak" ? `Watch the screens on the rail past the gate: one now reads ${screen.leak}.`
      : at.route === "cover" ? "Watch the gate's strip: amber, CHECKED IN THE PAGE."
      : screen.state === "live" ? "Watch the screens on the rail past the gate: the proof is coming up live."
      : "Watch the screens on the rail past the gate: that one shows the sign-in page.";
  }
  if (slip.lane === "file") {
    if (slip.why) return slip.kind === "billing" ? `Watch the rule board on the back wall: ${shortPath(slip.path)} stays NOT LOADED, as it should.`
      : correct ? "Watch the rule board on the back wall: that row is the one to fix." : "Watch the rule board on the back wall: the row still has no rule.";
    const row = after.rules.find(({ who }) => !!who)!;
    return `Watch the rule board on the back wall: ${shortPath(row.path)} reads ${ruleLabel[row.state]}${row.stopped ? ", stopped" : ""} for ${row.who}.`;
  }
  if (at.place === "tray") return correct ? "Watch the buffer tray under the tape: the piece waits there." : "Watch the buffer tray: a complete event is sitting in it.";
  if (at.mark === "printed") return `Watch the proof preview: ${quoteOf(slip.words)} is up, and the tape marks the slice PRINTED.`;
  if (at.mark === "lost") return "Watch the proof preview: a dashed red gap where the words should be.";
  if (at.mark === "garbled") return "Watch the proof preview: a red field of code sits in the proof.";
  return `Watch the proof preview's bar: it reads ${barLabel[after.preview.status]}${after.preview.note ? ` · ${after.preview.note}` : ""}.`;
}

/** A day's steps as the handled slips, in order (each step's actions include the rest of a cut event). */
export const handledOf = (steps: readonly DayStep<Slip>[]): Handled[] =>
  steps.flatMap(({ actions }) => actions.map(({ item, route, correct }) => ({ slip: item as Slip, route: route as Route, correct })));

/** The harms in a list of moves, counted the way the day's record counts them (one per move whose outcome has it). */
export function harmsOf(moves: readonly { slip: Slip; route: Route }[]) {
  let stake = 0, exposed = 0;
  for (const { slip, route } of moves) { const outcome = proofStream.consequence(slip, route); stake += Number(!!outcome.stake); exposed += Number(!!outcome.exposed); }
  return { stake, exposed };
}

export type { Concept, Lane, Route, Slip };
