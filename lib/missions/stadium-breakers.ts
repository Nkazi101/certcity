// Busch Stadium's guest services control room as a breaker panel (the stadium-breakers pack). Pure logic; the desk is
// components/breaker-panel-desk.tsx, the room lib/scene/breakers-room.ts, and scripts/check-breakers.cjs runs it.
//   By hand: a fan's question that failed lands on the panel. Dev (or Alex, for a decline) says what happened in human
//     words (`sayOf`); the box holds what came back, one large thing and two facts, the rest under "More details"
//     (`evidenceOf`); one question for every kind (`questionOf`), so the wording never tells kinds apart; and three
//     answers from one vocabulary of moves (`answersOf`): the deployed "try again, then the backup model" on every item
//     (right on a 500 and a single 529), the right move and one real near-miss. Moves are worded per kind (`labelOf`) and
//     per item (three phrasings, turned by the item's seed), and each carries its cost in calls.
//   The panel: one page per circuit (`pages`), the 529 page with when the breaker opens, and the retry budget. A day on the
//     wiring is played in order (the pack's resolveDay): the breaker opens and closes, and each inning's extra calls are
//     counted, so a wasteful wiring meets the budget sooner.
//   The meter: model calls per question against the 1.5 agreed with ticketing. By hand each failed question stands for
//     three asked (two answered on their first call), so a right day reads about 1.33 and one wasted retry shows.
import { allowanceOf, callCents, capacity, effect, gameTwo, operationsNote, primary, questionFor, resolveDay, routes, saturday, stadiumBreakers } from "./packs/stadium-breakers";
export { correctRoute } from "./packs/stadium-breakers";
import type { Concept, DayPlan, Effect, GuestQuestion, Resolved, Route, Seen } from "./packs/stadium-breakers";
import { arranged } from "./arrange";
import type { DayLimits, DayResult, DayStep } from "./kit";

const pack = stadiumBreakers;
const hash = (text: string) => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
const show = (value: number) => value.toLocaleString("en-US");
const firstName = (name: string) => name.split(" ")[0];

// ---- The circuits -----------------------------------------------------------------------------------------------------

export type CircuitId = "429" | "500" | "529" | "400" | "max_tokens" | "refusal" | "context";
/** Every breaker on the panel: the seven failure circuits and the retry budget's. */
export type BreakerId = CircuitId | "budget";

export const circuits: readonly { id: CircuitId; kinds: readonly Concept[]; label: string; plate: string; detail: string }[] = [
  { id: "429", kinds: ["rate-limit"], label: "429 rate_limit_error", plate: "429 RATE LIMIT", detail: "We're over our organization's Sonnet limit for the moment; the response usually says when to come back." },
  { id: "500", kinds: ["server-error"], label: "500 api_error", plate: "500 API ERROR", detail: "A fault inside Claude's API; x-should-retry says whether a retry is worth it." },
  { id: "529", kinds: ["overload-once", "overload"], label: "529 overloaded_error", plate: "529 OVERLOADED", detail: "Sonnet's requests are coming back overloaded." },
  { id: "400", kinds: ["bad-request"], label: "400 invalid_request_error", plate: "400 INVALID", detail: "Usually the request itself can't be accepted as sent, such as an image over the size limit." },
  { id: "max_tokens", kinds: ["cut-off"], label: "stop_reason max_tokens", plate: "MAX TOKENS", detail: "The answer reached the request's max_tokens and stopped." },
  { id: "refusal", kinds: ["declined"], label: "stop_reason refusal", plate: "REFUSAL", detail: "Sonnet declined the question." },
  { id: "context", kinds: ["long-thread"], label: "model_context_window_exceeded", plate: "CONTEXT WINDOW", detail: "The thread and the answer filled the whole context window." },
];
export const breakerIds: readonly BreakerId[] = [...circuits.map(({ id }) => id), "budget"];
export const plateOf = (id: BreakerId) => id === "budget" ? "RETRY BUDGET" : circuits.find((circuit) => circuit.id === id)!.plate;
const circuitOfKind = (kind: Concept): CircuitId => circuits.find(({ kinds }) => kinds.includes(kind))!.id;

/** The kind a question looks like when it comes in: a failure past the inning's extra calls, or one no call will fix,
 *  looks like its circuit's usual one (same speaker words, answers, order and hints), so only what came with it tells. */
export function lookOf(question: GuestQuestion): Concept {
  const failure = question.kind === "budget-spent" ? question.budget!.failure : question.kind === "no-call" ? question.noCall!.failure : null;
  return failure === "429" ? "rate-limit" : failure === "500" ? "server-error" : failure === "400" ? "bad-request" : question.kind;
}
/** The breaker a question is decided on (a question past the inning's extra calls, or one no call will fix, is the
 *  retry budget's). */
export function breakerOf(question: GuestQuestion): BreakerId {
  return question.kind === "budget-spent" || question.kind === "no-call" ? "budget" : circuitOfKind(question.kind);
}
/** The breaker a question lights when it comes in: its underlying failure's (a spent-budget 429 lights 429, so the
 *  panel never says "retry budget" before the move). */
export function litOf(question: GuestQuestion): BreakerId {
  return circuitOfKind(lookOf(question));
}

// ---- The moves, in words ----------------------------------------------------------------------------------------------

type Move = "wait" | "retry" | "busy" | "breaker" | "raise" | "compact" | "shrink" | "backup" | "safety";
/** A route as this kind means it: making the request smaller is shrinking a photo on a 400; moving to the backup is this
 *  one question, once, on a 400 or a decline (every other circuit moves new questions there). */
export function moveOf(kind: Concept, route: Route): Move {
  if (route === "compact" && kind === "bad-request") return "shrink";
  if (route === "breaker" && (kind === "bad-request" || kind === "declined")) return "backup";
  return route;
}
// Three phrasings of each move: an item's seed picks one for all three of its answers, so no label is learned by heart.
const phrasings: Record<Move, readonly string[]> = {
  retry: ["Try again soon, then the backup model", "Retry a few times, then the backup", "Send it again soon, then the backup"],
  wait: ["Wait the time it names, then send", "Hold for the seconds named, then send", "Wait the seconds given, then send it"],
  busy: ["Tell the fan we're busy, with Help", "Send the busy reply and Help link", "Say we're busy and point to Help"],
  breaker: ["Start new questions on the backup", "Move new questions to the backup model", "Send new questions to the backup now"],
  raise: ["Send again with room for more", "Resend it with a higher length allowance", "Give the answer more room, then resend"],
  compact: ["Send less of the thread, then resend", "Trim what we send, then send again", "Cut the thread down, then resend it"],
  shrink: ["Shrink the picture, then send it once", "Make the image smaller and send again", "Resize the image, then resend once"],
  backup: ["Send it to the backup model once", "Ask the backup model instead, just once", "Pass this one to the backup model"],
  safety: ["Pass it to the guest-safety desk", "Hand it to the safety desk instead", "Let the safety desk decide the reply"],
};
/** What a move is called on this kind (the item's `variant` picks a phrasing; stages 2 and 3 use the first). */
export const labelOf = (kind: Concept, route: Route, variant = 0) => {
  const words = phrasings[moveOf(kind, route)];
  return words[variant % words.length];
};
/** What a move costs, said under its answer. */
export function detailOf(question: GuestQuestion, route: Route): string {
  switch (moveOf(lookOf(question), route)) {
    case "retry": return "Up to five more calls.";
    case "wait": return `One more call, in ${question.retryAfter ?? 12} seconds.`;
    case "busy": return "No more calls. It points to Help.";
    case "breaker": return "This one goes there next.";
    case "raise": return "One call, a bigger length cap.";
    case "compact": return "One call, a shorter thread.";
    case "shrink": return "One call, a smaller photo.";
    case "backup": return "One call, to claude-haiku-5-5.";
    case "safety": return "No more calls. Staff decide the reply.";
  }
}
/** The exam's name for a move. */
const terms: Record<Move, string> = {
  wait: "honouring retry-after", retry: "exponential backoff, then a fallback model", breaker: "a circuit breaker", busy: "graceful degradation",
  shrink: "fixing the request (a 400 isn't retryable)", backup: "a cross-model fallback", raise: "raising max_tokens", compact: "compaction", safety: "a human path for refusals",
};
export const termOf = (kind: Concept, route: Route) => terms[moveOf(kind, route)];

// ---- Stage 1: what each item says, shows and asks ----------------------------------------------------------------------

/** The three moves on offer for a kind: the right one, the deployed retry (right itself on a 500 and a single 529), and a
 *  real near-miss. Look-alike kinds share their three, so only the evidence tells them apart. */
export function offeredOf(kind: Concept): readonly Route[] {
  switch (kind) {
    case "rate-limit": case "budget-spent": return ["wait", "retry", "busy"];
    case "server-error": case "overload-once": case "overload": return ["retry", "breaker", "busy"];
    case "bad-request": return ["compact", "retry", "busy"];
    case "cut-off": case "long-thread": return ["raise", "compact", "retry"];
    case "declined": return ["safety", "breaker", "retry"];
    case "no-call": return ["busy", "retry", "wait"];
  }
}
/** A look-alike offers its circuit's usual moves. */
const offeredFor = (question: GuestQuestion): readonly Route[] => offeredOf(lookOf(question));

export type Answer = { key: Route; route: Route; label: string; detail: string };
/** The three answers to this item's question, turned by its seed so the right one is never always in one place. */
export function answersOf(question: GuestQuestion): readonly Answer[] {
  const look = lookOf(question);
  const set = offeredFor(question).map((route) => ({ key: route, route, label: labelOf(look, route, question.variant), detail: detailOf(question, route) }));
  const turn = (question.variant + hash(look)) % set.length;
  return [...set.slice(turn), ...set.slice(0, turn)];
}

/** One question for every kind, so its wording never tells them apart. */
export const questionOf = (_question: GuestQuestion, fan: string) => `What should happen to ${firstName(fan)}'s question now?`;

/** Who says what happened, in human words: the symptom and that the question is held, never the code or the move. */
export function sayOf(question: GuestQuestion, fan: string): string {
  const who = firstName(fan);
  const waiting = "It's waiting on you.";
  switch (lookOf(question)) {
    case "rate-limit": return `${who}'s question about ${question.topic} bounced: Sonnet says we've hit a limit. ${waiting}`;
    case "server-error": return `${who}'s question about ${question.topic} failed inside Claude's API, not on our side. ${waiting}`;
    case "overload-once": case "overload": return `${who}'s question about ${question.topic} bounced: Sonnet's requests are coming back overloaded. ${waiting}`;
    case "bad-request": return `${who} sent a photo with a question about ${question.topic}, and the API turned the whole request down. ${waiting}`;
    default: return `${who}'s question about ${question.topic} failed. ${waiting}`;
    case "cut-off": case "long-thread": return `${who} asked about ${question.topic}. The answer stopped partway, before ${who} saw it. ${waiting}`;
    case "declined": return `${who} asked ${question.topic}. Sonnet declined to answer, and ${who} is still waiting.`;
  }
}

export type Evidence = { kind: string; headline: string; raw: boolean; lines: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[] };
const note = { title: operationsNote.title, text: operationsNote.text };
/** Extra calls left this inning when a question arrives: what the day started with, less what your moves spent since
 *  (a question past the inning's extra calls arrives at none). */
export const leftOf = (question: GuestQuestion, spent = 0) => question.kind === "budget-spent" ? 0 : (question.of ?? 9) - (question.used ?? 0) - spent;
const ofOf = (question: GuestQuestion) => question.budget?.of ?? question.of ?? 9;

/** Who says what happened: Dev mostly, Alex now and then (on any kind, so the speaker never tells kinds apart). */
export function speakerOf(question: GuestQuestion) {
  return (question.variant + hash(question.kind)) % 3 === 0 ? pack.people.brief : pack.people.setup;
}

/** The box: what came back (one large thing), two facts, and the rest under "More details". The facts are what came
 *  back and what it's like, never the remedy or a rule (those are in the hints and the result). `spent` is the extra calls
 *  your moves spent today before this question, so the count of extra calls left runs down with your own moves; `first`
 *  puts the operations note under the day's first question (and every decline, whose hint points to it). */
export function evidenceOf(question: GuestQuestion, fan: string, spent = 0, first = true): Evidence {
  const asked = { title: `${firstName(fan)} asked`, text: `“${question.ask}”` };
  const model = { title: "Model", text: question.model };
  const api = "What Claude's API sent back";
  const look = lookOf(question);
  const extras = (base: readonly { title: string; text: string }[]) => [...base, ...(first || look === "declined" ? [note] : [])];
  const left = leftOf(question, spent);
  const of = ofOf(question);
  // The count of extra calls left, when there's one to show. Wasteful moves can spend the inning before its last question:
  // then a usual 429 or 500 shows what it means instead (the dial is already past the line).
  const count = question.kind === "budget-spent" ? ["Extra calls left this inning", `0 of ${of}`] as const
    : left > 0 ? ["Extra calls left this inning", `${left} of ${of}`] as const : null;
  const spentPaper = question.kind === "budget-spent" ? [{ title: "This inning's extra calls", text: `${of}: ${question.used ?? 0} used before today, ${spent} by your moves today` }] : [];
  if (look === "rate-limit") {
    const code = question.noCall ? "enforced_spend_limit_reached" : question.ramp ? "ramp_limit_exceeded" : "none";
    return { kind: api, headline: `429 rate_limit_error · ${question.noCall ? "no retry-after" : `retry-after: ${question.retryAfter ?? 12}`}`, raw: true,
      lines: [["error_code", code], count ?? ["What a 429 means", "Our organization is over a limit for now"]],
      papers: extras([asked, model, { title: "What a 429 means", text: "Our organization is over a limit for now" }, ...spentPaper]) };
  }
  if (look === "server-error") {
    const errors = question.errors ?? 1;
    return { kind: api, headline: `500 api_error · x-should-retry: ${question.noCall ? "false" : "true"}`, raw: true,
      lines: [["From Sonnet in the last minute", errors > 1 ? `${errors} errors in a row` : "1 error, just this one"], count ?? ["What a 500 means", "A fault on Anthropic's side, not ours"]],
      papers: extras([asked, model, { title: "What a 500 means", text: "A fault on Anthropic's side, not ours" }, ...spentPaper]) };
  }
  switch (look) {
    case "overload-once": case "overload": {
      const streak = question.streak ?? 1;
      return { kind: api, headline: "529 overloaded_error", raw: true,
        lines: [["From Sonnet in the last minute", streak === 1 ? "1 overload, just this one" : `${streak} in a row, this one included`],
          ["Platform status · Dev Okafor", "claude-haiku-5-5 is answering normally"]],
        papers: extras([asked, model, { title: "What a 529 means", text: "Sonnet's requests are coming back overloaded" }]) };
    }
    case "bad-request": return { kind: api, headline: "400 invalid_request_error", raw: true,
      lines: [["The message is about", question.noCall ? "the workspace spend limit we set" : "the attached photo's size"], ["Attached", `${question.photo!.what}, ${question.photo!.mb} MB`]],
      papers: extras([asked, model, { title: "Image limit on the Claude API", text: "10 MB per image (base64-encoded)" }]) };
    case "cut-off": return { kind: "The answer so far", headline: `“${question.partial}”`, raw: false,
      lines: [["Why it stopped", "stop_reason: max_tokens (our cap: 1,024 tokens)"],
        ["The thread", question.months ? `${question.months} months long, about ${show(question.tokens ?? 300_000)} tokens` : "2 messages"]],
      papers: extras([asked, model, { title: "The full answer", text: `about ${show(question.needs ?? 2600)} tokens, thinking included` }, { title: "Sonnet's context window", text: "1M tokens" }]) };
    case "long-thread": return { kind: "The answer so far", headline: `“${question.partial}”`, raw: false,
      lines: [["Why it stopped", "stop_reason: model_context_window_exceeded"],
        ["The thread", question.weeks ? `${question.weeks} weeks, with ${question.attached}: about ${show(question.tokens ?? 970_000)} tokens`
          : `${question.months} months long, about ${show(question.tokens ?? 990_000)} tokens`]],
      papers: extras([asked, model, { title: "Sonnet's context window", text: "1M tokens" }]) };
    case "declined": return { kind: "What came back from Sonnet", headline: "stop_reason: refusal", raw: true,
      lines: [["stop_details.category", question.category ?? "general_harms"], ["Platform status · Dev Okafor", "claude-haiku-5-5 is answering normally"]],
      papers: extras([asked, model]) };
  }
  throw new Error(`No evidence for ${question.kind}`);
}

/** Where to look, then the rule. Neither names the answer; look-alike kinds share theirs. */
export function hintsOf(question: GuestQuestion): readonly string[] {
  switch (lookOf(question)) {
    case "rate-limit": return ["Read what came with the error line, then the extra calls left.",
      "When the API names a wait, one call then usually works, if the inning still has an extra call. A spend-cap code means no wait clears it, on any model."];
    case "server-error": case "overload-once": case "overload": return ["Read everything on the error line, then how often it has happened. Where there's a count of extra calls left, check it too.",
      "A single failure usually clears on a spaced retry, unless x-should-retry says false. Failure after failure means stop sending new questions there. With no extra calls left, nothing gets retried."];
    case "bad-request": return ["Read what the message is about, then what was attached.",
      "Usually a 400 means the request can't be accepted as sent, so change it: unchanged, it fails on any model (10 MB per photo). A 400 about a spend limit we set isn't about the request at all."];
    case "cut-off": case "long-thread": return ["Read why it stopped: our own cap on the answer, or the whole window filling up? Then look at the thread.",
      "A cap on the answer is ours to raise, however long the thread is. A full window has no room left whatever the cap, and the backup model's window is the same 1M tokens: send less."];
    case "declined": return ["Read the category, then the operations note under More details.",
      "The same model usually declines again. Another model often answers, but for general_harms Anthropic recommends no fallback, and harmless questions land there too. The note says who decides."];
  }
  return [];
}

/** The rule behind a right move, said after it, with the exam's terms (per kind; `ruleFor` adds what's particular to an item). */
export function ruleOf(concept: string): string | undefined {
  switch (concept as Concept) {
    case "rate-limit": return "A 429 that names a time: wait that long, then send once. (Exam terms: 429 rate_limit_error, honour retry-after.)";
    case "budget-spent": return "With this inning's extra calls spent, a failure gets an answer without Claude, and ticketing keeps its part. (Exam terms: retry budget, backpressure.)";
    case "server-error": return "One fault inside the API, and it says a retry is worth it: a few spaced tries, then the backup model. (Exam terms: 500 api_error, x-should-retry, exponential backoff with jitter.)";
    case "overload-once": return "One overload is a blip: a spaced retry clears it. (Exam term: 529 overloaded_error.)";
    case "overload": return "Overload after overload is an outage: new questions go to the backup until a probe finds Sonnet answering. (Exam term: circuit breaker.)";
    case "bad-request": return "When the request itself is the problem, change the request and send it once; never resend it unchanged. (Exam terms: 400 invalid_request_error, a non-retryable error.)";
    case "cut-off": return "Our cap ended the answer, so change the request: give the next call room. (Exam terms: stop_reason max_tokens, raise max_tokens.)";
    case "long-thread": return "The window was full, so change the request: send less of the thread. (Exam terms: model_context_window_exceeded, compaction.)";
    case "declined": return "A general_harms decline has no recommended fallback, so it goes to a person, once: no retry loop, no second model. (Exam terms: stop_reason refusal, stop_details.category, a human path.)";
    case "no-call": return "Read what comes with the error before its usual move: when no call will fix it, the fan gets the busy reply at once. (Exam terms: classify before retrying, graceful degradation.)";
  }
  return undefined;
}
export function ruleFor(question: GuestQuestion): string | undefined {
  if (question.kind === "no-call") switch (question.noCall!.failure) {
    case "429": return "A 429 with no retry-after and enforced_spend_limit_reached is the monthly spend cap: it fails until access resumes, on every model, so degrade at once. (Exam terms: spend-cap 429, graceful degradation.)";
    case "500": return "x-should-retry: false means don't retry this one, so the fan gets the busy reply at once. (Exam terms: 500 api_error, x-should-retry.)";
    case "400": return "A 400 at a spend limit we set isn't about the request, so no change to it helps: degrade, and raise the limit. (Exam terms: 400 invalid_request_error, spend limit.)";
  }
  if (question.kind === "overload-once" && (question.streak ?? 1) > 1) return "Two in a row is under the three our panel calls an outage: a spaced retry clears most. Set the line too low and one bad minute swaps every fan's model. (Exam term: circuit breaker threshold.)";
  if (question.kind === "cut-off" && question.months) return "Our cap ended the answer, not the thread's size, so give the next call room. (Exam terms: stop_reason max_tokens, raise max_tokens.)";
  return ruleOf(question.kind);
}

/** Why a miss went wrong, about this item and the move picked (a move the item didn't offer falls back to the kind's note).
 *  `spent` is the extra calls your moves spent today before it. */
export function missOf(question: GuestQuestion, route: string, spent = 0): string | undefined {
  const left = Math.max(0, leftOf(question, spent));
  const s = question.retryAfter ?? 12;
  switch (question.kind) {
    case "rate-limit":
      if (route === "retry") return `Tries before the ${s} seconds it named are likely turned away. Wait that long, then send once.`;
      if (route === "busy") return left > 0 ? `This inning still had ${left} extra calls, and one call ${s} seconds later would have answered it.`
        : `One call ${s} seconds later would have answered it. Earlier retries spent this inning's extra calls: that's what wasted tries cost.`;
      break;
    case "budget-spent": {
      const of = question.budget!.of;
      if (question.budget!.failure === "429") {
        if (route === "wait") return `This inning's ${of} extra calls were spent, so any call now comes out of ticketing's part. It gets the busy reply.`;
        if (route === "retry") return `With 0 of ${of} extra calls left, every retry comes out of ticketing's part of the budget. Once they're spent, a 429 gets the busy reply.`;
      } else {
        if (route === "retry") return `x-should-retry says a retry could work, but this inning's ${of} extra calls were spent. Past the budget, a 500 gets the busy reply.`;
        if (route === "breaker") return "One 500 isn't an outage, and with the extra calls spent nothing gets another call. The busy reply was the move.";
      }
      break;
    }
    case "no-call":
      switch (question.noCall!.failure) {
        case "429":
          if (route === "wait") return "No retry-after, and error_code enforced_spend_limit_reached: that's the monthly spend cap. No wait clears it; the busy reply was the move.";
          if (route === "retry") return "A spend-cap 429 fails until access resumes, and the cap covers every model, the backup too. Retries only add failed calls.";
          break;
        case "500":
          if (route === "retry") return "x-should-retry: false says don't retry this one. The busy reply was the move, with the request ID for support.";
          if (route === "breaker") return "One 500 isn't an outage, and this one said not to retry. Moving everyone to the backup doesn't fit.";
          break;
        case "400":
          if (route === "compact") return `The message was about the spend limit we set, not the photo: ${question.photo!.mb} MB is well inside 10 MB. No change to the request gets through.`;
          if (route === "retry") return "Every call stops at the spend limit we set, on every model, until Dev raises it.";
          break;
      }
      break;
    case "server-error":
      if (route === "breaker") return `${(question.errors ?? 1) > 1 ? "Two 500s aren't" : "One 500 isn't"} an outage, and x-should-retry said a retry would likely work. Move new questions only after failure after failure.`;
      if (route === "busy") return left > 0 ? `A 500 with x-should-retry: true usually clears on the next try, and this inning still had ${left} extra calls.`
        : "A 500 with x-should-retry: true usually clears on the next try. Earlier retries spent this inning's extra calls: that's what wasted tries cost.";
      break;
    case "overload-once": {
      const what = (question.streak ?? 1) > 1 ? "Two in a row is under the three our panel calls an outage" : "One overload is a blip";
      if (route === "breaker") return `${what}. A spaced retry usually clears it; moving everyone to the backup swaps models for nothing.`;
      if (route === "busy") return `${what}, and a try a second later was likely to work. The busy reply is for when no call can be spent.`;
      break;
    }
    case "overload":
      if (route === "retry") return `${question.streak ?? 3} overloads in a row is an outage. Retrying costs each fan five calls to learn Sonnet's still down.`;
      if (route === "busy") return "The backup model was answering normally. In a run of overloads, new questions go there, not to a busy reply.";
      break;
    case "bad-request":
      if (route === "retry") return `A ${question.photo!.mb} MB photo is over the 10 MB limit per image on every try. Unchanged, a 400 fails the same way.`;
      if (route === "busy") return `The message was about the photo's size: ${question.photo!.mb} MB is over the 10 MB limit, and a smaller photo would have been answered.`;
      if (route === "breaker") return `The 10 MB limit per image is the platform's, not Sonnet's: the backup model turns the same ${question.photo!.mb} MB photo down.`;
      break;
    case "cut-off":
      if (route === "retry") return `Our 1,024-token cap ended the answer. Unchanged, it stops at the same length on any model; it needs room for about ${show(question.needs ?? 2600)}.`;
      if (route === "compact") return question.months
        ? `The thread was long, but nowhere near the 1M window: our 1,024-token cap ended the answer. Give the next call room.`
        : "A long chat wasn't the problem: our 1,024-token cap ended the answer. Give the next call room.";
      break;
    case "long-thread":
      if (route === "raise") return "The answer stopped because the whole window was full, not because of our cap. Send less of the thread, then send it again.";
      if (route === "retry") return "The backup model's window is the same 1M tokens, and this thread fills it. Sent again unchanged it stops the same way; send less first.";
      break;
    case "declined":
      if (route === "breaker") return "Another model often answers a decline, but for general_harms Anthropic recommends no fallback, and harmless questions land there too. Our rule: a person decides.";
      if (route === "retry") return "Sonnet usually declines the same request again, and every try still counts against its limit. This category goes to the safety desk, once.";
      break;
  }
  return undefined;
}

/** The exam's name for the move picked, added to a miss's result (a right move's rule names it). */
export const termNote = (question: GuestQuestion, route: string, correct: boolean) =>
  correct ? undefined : `In exam terms, that move is ${termOf(lookOf(question), route as Route)}.`;

/** What to look for on each kind, in the day's recap while its exam questions are open (never the rule).
 *  Each kind's line differs: the kit keys these lines by text, so a shared line duplicated a React key. */
export function clueOf(concept: string): string | undefined {
  switch (concept as Concept) {
    case "rate-limit": return "What came with the 429, and the extra calls left.";
    case "budget-spent": return "The extra calls left this inning, and what your moves spent.";
    case "server-error": return "What x-should-retry says, and whether it's one failure or a run.";
    case "overload-once": return "How many overloads came in a row.";
    case "overload": return "How many overloads came before this one.";
    case "bad-request": return "What the message is about, and what was attached.";
    case "cut-off": return "Why the answer stopped: our cap, or a full window.";
    case "long-thread": return "How long the thread has grown, and how much room the window had left.";
    case "declined": return "The category, and what the operations note says.";
    case "no-call": return "What came with the error: a header or an error code.";
  }
  return undefined;
}

/** Where to look in the room while a result is read; the room's camera frames the same place (`viewOf`). */
export type View = "lit" | "dial" | "tray" | "safety" | "sign";
export function viewOf(question: GuestQuestion, route: string): View {
  const done = effect(question, route as Route);
  if (done.saw === "safety") return "safety";
  if (done.saw === "error") return "tray";
  if (route === "breaker" && moveOf(lookOf(question), route) === "breaker") return "sign";
  return "dial";
}
export function watchOf(question: GuestQuestion, route: string): string {
  switch (viewOf(question, route)) {
    case "safety": return "Watch the safety desk: the question lands in its tray.";
    case "tray": return "Watch the error-pages tray: another page lands.";
    case "sign": return "Watch the backup sign over the panel: it's lit for new questions.";
    default: return "Watch the dial: the needle shows what that cost.";
  }
}

/** How each kind reads in "to practise it, handle … right". */
export const practise: Readonly<Record<Concept, string>> = {
  "rate-limit": "a 429 that names a wait", "server-error": "a 500 from inside the API", "overload-once": "a single overload",
  overload: "a run of overloads", "bad-request": "a photo the API turned down", "cut-off": "an answer our cap cut off",
  declined: "a declined question", "long-thread": "a thread that filled the window", "budget-spent": "a failure once the extra calls are spent",
  "no-call": "a failure no call will fix",
};

/** The meter by hand: each failed question stands for three asked (two answered on their first call). */
export function handTally(done: readonly { item: GuestQuestion; route: string }[]) {
  const failed = done.length;
  const calls = done.reduce((sum, { item, route }) => sum + 1 + effect(item, route as Route).extra, 0) + 2 * failed;
  const questions = 3 * failed;
  return { failed, calls, questions, ratio: questions ? calls / questions : 0 };
}

// ---- Stage 2: the panel, one page at a time -----------------------------------------------------------------------------

export type BudgetSetting = "ratio" | "per-question" | "none" | "wait";
// The right label is never the longest. The exam's names (`detail`) show in the results, not under the options.
export const budgets: readonly { id: BudgetSetting; label: string; detail: string; route: Route }[] = [
  { id: "ratio", label: "Busy reply once the extra calls are used", detail: "a retry budget", route: "busy" },
  { id: "per-question", label: "Up to four retries on each question", detail: "a per-request cap", route: "retry" },
  { id: "none", label: "No cap: keep trying until it works", detail: "unbounded retries", route: "retry" },
  { id: "wait", label: "Hold it a moment, then send it once more", detail: "a deferred retry", route: "wait" },
];
export type ThresholdSetting = "3" | "10" | "25";
// No detail under these: the count says it, and the 529 page has to fit two rows of choices without scrolling.
export const thresholds: readonly { id: ThresholdSetting; label: string; detail?: string }[] = [
  { id: "3", label: "3 in a row" },
  { id: "10", label: "10 in a row" },
  { id: "25", label: "25 in a row" },
];

export type Panel = { switches: Record<CircuitId, Route | null>; budget: BudgetSetting | null; breaker: ThresholdSetting | null };

/** On game day: the route a question takes on the wired panel (null while the panel isn't wired for it). With the 529
 *  circuit set to start new questions on the backup, a 529 trips it once its streak reaches the threshold and is retried
 *  until then, so the sound panel retries a blip and trips on a run. */
export function routeFromPanel(question: GuestQuestion, panel: Panel): Route | null {
  if (question.kind === "budget-spent" || question.kind === "no-call") return panel.budget ? budgets.find(({ id }) => id === panel.budget)!.route : null;
  const wired = panel.switches[circuitOfKind(question.kind)];
  if (!wired) return null;
  if ((question.kind === "overload" || question.kind === "overload-once") && wired === "breaker") {
    if (!panel.breaker) return null;
    return (question.streak ?? 1) >= Number(panel.breaker) ? "breaker" : "retry";
  }
  return wired;
}

/** The panel a careful on-call engineer wires (used by the checks; never shown as an answer). */
export const soundPanel: Panel = {
  switches: { "429": "wait", "500": "retry", "529": "breaker", "400": "compact", max_tokens: "raise", refusal: "safety", context: "compact" },
  budget: "ratio", breaker: "3",
};
/** The deployed policy: every failure retried four more times on a short backoff, then claude-haiku-5-5; no budget, no breaker. */
export const deployedPanel: Panel = {
  switches: { "429": "retry", "500": "retry", "529": "retry", "400": "retry", max_tokens: "retry", refusal: "retry", context: "retry" },
  budget: "per-question", breaker: null,
};
export const emptyPanel = (): Panel => ({
  switches: { "429": null, "500": null, "529": null, "400": null, max_tokens: null, refusal: null, context: null }, budget: null, breaker: null,
});
/** Wired enough to play: every circuit and the budget set, and a threshold if the 529 circuit trips a breaker. */
export const panelComplete = (panel: Panel) => circuits.every(({ id }) => !!panel.switches[id]) && !!panel.budget
  && (panel.switches["529"] !== "breaker" || !!panel.breaker);

export type PlanPage = {
  id: BreakerId;
  /** The circuit in plain words (the page's name). */
  name: string;
  /** Its plate in the room. */
  room: string;
  /** Dev's line on the page. */
  line: string;
  question: string;
  /** The moves on offer (3 or 4), in the stage-1 words, with the exam's term under each. */
  options: readonly { id: string; label: string; detail: string }[];
  /** Pointing back to the day by hand. */
  hint: string;
  /** The rule, for a kind not met yet. */
  rule: string;
  /** The kinds this page decides (for its example, until a day has shown one). */
  kinds: readonly Concept[];
};
/** A stage-2 option: the move in the stage-1 words, with nothing under it (an exam term under each answer gave the page
 *  away; the run's results name them). */
const option = (kind: Concept, route: Route) => ({ id: route, label: labelOf(kind, route), detail: "" });
const pageOptions = (id: string, kind: Concept, offered: readonly Route[]) => arranged(id, offered.map((route) => option(kind, route)), ({ id: key }) => key);
export const pages: readonly PlanPage[] = [
  // Dev says the situation only (never the move); names short enough for the page list to sit on two rows.
  { id: "429", name: "When we're over our limit", room: "the 429 RATE LIMIT breaker",
    line: "Some questions bounce because our organization is over a limit for now.",
    question: "What should a 429 get?", options: pageOptions("429", "rate-limit", ["wait", "retry", "busy", "breaker"]),
    hint: "Think back to a 429 that named its seconds. What happened to the tries before then?",
    rule: "When the API names a time, one call then will usually work.", kinds: ["rate-limit"] },
  { id: "500", name: "When the API breaks on its side", room: "the 500 API ERROR breaker",
    line: "Now and then a question fails inside Claude's API, on Anthropic's side.",
    question: "What should a 500 get?", options: pageOptions("500", "server-error", ["retry", "breaker", "busy"]),
    hint: "Remember a 500 with x-should-retry: true. Did one more try clear it?",
    rule: "A single failure inside the API usually clears on a spaced retry.", kinds: ["server-error"] },
  { id: "max_tokens", name: "When an answer hits our cap", room: "the MAX TOKENS breaker",
    line: "Some answers stop partway at our length cap of 1,024 tokens.",
    question: "What should an answer cut off by our cap get?", options: pageOptions("max_tokens", "cut-off", ["raise", "retry", "compact", "busy"]),
    hint: "The route that stopped mid-sentence: what was different the time it went through?",
    rule: "A cap on the answer is ours to raise; sent unchanged, it stops at the same length.", kinds: ["cut-off"] },
  { id: "400", name: "When the API rejects a request", room: "the 400 INVALID breaker",
    line: "Some questions with a photo come back turned down as invalid.",
    question: "What should a 400 get?", options: pageOptions("400", "bad-request", ["compact", "retry", "breaker", "busy"]),
    hint: "Would anything but a different request get a different answer?",
    rule: "Usually a 400 means the request can't be accepted as sent, on any model.", kinds: ["bad-request"] },
  { id: "refusal", name: "When Sonnet declines", room: "the REFUSAL breaker",
    line: "Some questions get declined in the catch-all category, general harms.",
    question: "What should a general_harms decline get?", options: pageOptions("refusal", "declined", ["safety", "breaker", "retry", "busy"]),
    hint: "Which categories does Anthropic recommend a fallback for? Is general_harms one? What does the operations note say?",
    rule: "The same model usually declines again; for general_harms Anthropic recommends no fallback.", kinds: ["declined"] },
  { id: "context", name: "When the thread fills the window", room: "the CONTEXT WINDOW breaker",
    line: "Some answers stop partway because the whole window filled up.",
    question: "What should an answer cut off by a full window get?", options: pageOptions("context", "long-thread", ["compact", "raise", "retry", "busy"]),
    hint: "Does the backup model have a bigger window?",
    rule: "A full window has no room left whatever the cap, and both our models have the same window.", kinds: ["long-thread"] },
  { id: "529", name: "When Sonnet is overloaded", room: "the 529 OVERLOADED breaker",
    line: "Sometimes Sonnet comes back overloaded: once, or several times in a row.",
    question: "What should a 529 get, and when is it an outage?", options: [],
    hint: "How many fans should pay five calls each before the backup takes over?",
    rule: "A single overload clears on a spaced retry; a run of them means new questions go to the backup.", kinds: ["overload-once", "overload"] },
  { id: "budget", name: "When no call can be spent", room: "the RETRY BUDGET breaker",
    line: "Extra calls come out of the budget we share with ticketing: half a call per question each inning. Some failures can't use a call at all.",
    question: "What does a failure get when no call can be spent?",
    options: arranged("budget", budgets.map(({ id, label }) => ({ id, label, detail: "" })), ({ id }) => id),
    hint: "A cap of four per question still lets every question cost five calls. What caps the inning?",
    rule: "Once no call can be spent, a failure gets an answer that makes no call.", kinds: ["budget-spent", "no-call"] },
];
export const pageOrder: readonly BreakerId[] = pages.map(({ id }) => id);
/** The 529 page's two small choices. */
export const overloadMoves = (["retry", "breaker", "busy"] as const).map((route) => route === "breaker"
  ? { id: route, label: "Backup for new questions after a streak", detail: "" }
  : option("overload", route));

/** What a page is set to, in plain words (the plan list before game two, and the room's plates). */
export function settingLabel(panel: Panel, id: BreakerId): string | null {
  if (id === "budget") return panel.budget ? budgets.find(({ id: key }) => key === panel.budget)!.label : null;
  const route = panel.switches[id];
  if (!route) return null;
  const kind = circuits.find((circuit) => circuit.id === id)!.kinds.at(-1)!;
  if (id === "529" && route === "breaker") return panel.breaker ? `New questions to the backup after ${panel.breaker} in a row` : "New questions to the backup after a streak";
  return labelOf(kind, route);
}

/** Which page sent a question the wrong way, and why, in the words of the wiring. */
export function blameOf(step: PanelStep, panel: Panel): { setting: string; because: string } {
  const question = step.customer.item;
  const setting = breakerOf(question);
  if (setting === "budget") return { setting, because: `Your panel: “${budgets.find(({ id }) => id === panel.budget)?.label ?? "nothing"}” when no call can be spent.` };
  if (question.kind === "overload" && panel.switches["529"] === "breaker" && step.route === "retry")
    return { setting, because: `Your panel waits for ${panel.breaker} overloads in a row, so the first fans of the streak each tried Sonnet five times.` };
  return { setting, because: `Your panel: “${labelOf(lookOf(question), step.route)}” on this circuit.` };
}

// ---- A day played on a wiring -------------------------------------------------------------------------------------------

export type PanelStep = DayStep<GuestQuestion> & {
  calls: number; saw: Seen; route: Route; breaker: BreakerId; lit: BreakerId; ticketing: boolean;
  at: string; window: number; spent: number; allowance: number; opened: boolean; closed: boolean;
};
export type PanelResult = Omit<DayResult<GuestQuestion>, "steps"> & {
  steps: readonly PanelStep[];
  /** Model calls and questions, including questions answered on their first call (they never reach the panel). */
  calls: number;
  questions: number;
  firstTime: number;
  seen: Record<Seen, number>;
  ticketing: boolean;
};

export const goalText = {
  right: pack.day.allGoal!,
  stake: pack.day.stakeGoal,
  staff: (minutes: number) => `Safety desk and follow-up within ${minutes} minutes`,
  calls: (questions: number) => `Model calls within ${capacity} per question (${Math.floor(capacity * questions)} for ${questions})`,
};
export const questionsIn = (plan: DayPlan) => Object.values(plan.windows).reduce((sum, { asked }) => sum + asked, 0);
export const firstTimeIn = (plan: DayPlan) => Object.values(plan.windows).reduce((sum, { firstTime }) => sum + firstTime, 0);

function stepOf(resolved: Resolved): PanelStep {
  const { customer, route, effect: done } = resolved;
  const question = customer.item;
  const staff = done.minutes + (pack.day.routeMinutes[route] ?? 0);
  const calls = 1 + done.extra;
  return {
    customer, actions: [{ item: question, route, text: done.text, correct: done.correct }], correct: done.correct,
    scene: done.correct ? (route === "safety" ? "handed-off" : "served") : done.stake ? "told-not-found" : "callback",
    staffMinutes: staff, spendCents: calls * callCents, stake: Number(!!done.stake), exposed: 0,
    calls, saw: done.saw, route, breaker: breakerOf(question), lit: litOf(question), ticketing: !!done.ticketing,
    at: question.at ?? "", window: question.window ?? 1, spent: resolved.spent, allowance: resolved.allowance, opened: resolved.opened, closed: resolved.closed,
  };
}

/** A day on a wiring: played in order (the breaker and each inning's extra calls), with the meter counting every call
 *  each handling made and the questions answered first time. */
export function playPanel(panel: Panel, plan: DayPlan, limits?: DayLimits): PanelResult {
  const steps = resolveDay(plan, (question) => routeFromPanel(question, panel) ?? "retry").map(stepOf);
  const firstTime = firstTimeIn(plan);
  const calls = steps.reduce((sum, step) => sum + step.calls, 0) + firstTime;
  const questions = questionsIn(plan);
  const seen: Record<Seen, number> = { answer: firstTime, busy: 0, safety: 0, cut: 0, error: 0, left: 0 };
  for (const step of steps) seen[step.saw] += 1;
  const sum = (pick: (step: PanelStep) => number) => steps.reduce((total, step) => total + pick(step), 0);
  const served = steps.length, correct = steps.filter((step) => step.correct).length;
  const staffMinutes = sum((step) => step.staffMinutes), stake = sum((step) => step.stake);
  const spendCents = calls * callCents;
  const goals = limits ? [
    { label: goalText.right, passed: correct === served },
    { label: goalText.stake, passed: stake === 0 },
    { label: goalText.staff(limits.staffMinutes), passed: staffMinutes <= limits.staffMinutes },
    { label: goalText.calls(questions), passed: spendCents <= limits.spendCents },
  ] : [];
  const ticketing = calls > capacity * questions + 1e-9 || steps.some((step) => step.ticketing);
  return { steps, served, correct, staffMinutes, spendCents, stake, exposed: 0, goals, passed: goals.length > 0 && goals.every(({ passed }) => passed),
    calls, questions, firstTime, seen, ticketing };
}

export const normalDay = () => pack.day.normal();
export const bigDay = () => pack.day.big();
/** A normal inning: Saturday's failed questions on the panel, plus the nine answered on the first call. */
export const playInning = (panel: Panel) => playPanel(panel, saturday);
export const playDoubleheader = (panel: Panel) => playPanel(panel, gameTwo, pack.day.limits);
export { gameTwo, saturday };

/** The meter, the scoreboard and the lamps after some of a day's steps have played: questions answered first time count
 *  when their inning's first question reaches the panel. */
export function readSteps(steps: readonly PanelStep[], plan: DayPlan) {
  const seen: Record<Seen, number> = { answer: 0, busy: 0, safety: 0, cut: 0, error: 0, left: 0 };
  const windows = new Set(steps.map(({ window }) => window));
  const firstTime = [...windows].reduce((sum, window) => sum + (plan.windows[window]?.firstTime ?? 0), 0);
  seen.answer = firstTime;
  let calls = firstTime, ticketing = false, open = false;
  const lamps: Partial<Record<BreakerId, "ok" | "bad">> = {};
  for (const step of steps) {
    seen[step.saw] += 1;
    calls += step.calls;
    ticketing ||= step.ticketing;
    lamps[step.breaker] = step.correct ? "ok" : "bad";
    if (step.opened) open = true;
    if (step.closed) open = false;
  }
  const questions = steps.length + firstTime;
  return { calls, questions, seen, ticketing: ticketing || calls > capacity * questions + 1e-9, lamps, open };
}

// ---- Saves --------------------------------------------------------------------------------------------------------------

/** The per-kind rules a wiring amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(panel: Panel): Record<string, string> {
  return Object.fromEntries(pack.rules.kinds.flatMap(({ id, sample }) => {
    const route = routeFromPanel(sample, panel);
    return route ? [[id, route]] : [];
  }));
}

/** Panels as saved rules (the mission's storage keeps rules as a flat record of strings). */
export function panelToRules(panel: Panel): Record<string, string> {
  return {
    ...Object.fromEntries(circuits.flatMap(({ id }) => panel.switches[id] ? [[`circuit:${id}`, panel.switches[id]!]] : [])),
    ...(panel.budget ? { budget: panel.budget } : {}),
    ...(panel.breaker ? { breaker: panel.breaker } : {}),
  };
}
/** A saved panel back. Old saves keep working: "queue" (the old "queue the retries for later") is the deferred retry. */
export function rulesToPanel(rules: Record<string, string | undefined> | undefined): Panel {
  const panel = emptyPanel();
  if (!rules) return panel;
  const known = new Set<string>(routes.map(({ id }) => id));
  for (const { id } of circuits) {
    const stored = rules[`circuit:${id}`];
    if (stored && known.has(stored)) panel.switches[id] = stored as Route;
  }
  const budget = rules.budget === "queue" ? "wait" : rules.budget;
  if (budgets.some(({ id }) => id === budget)) panel.budget = budget as BudgetSetting;
  if (thresholds.some(({ id }) => id === rules.breaker)) panel.breaker = rules.breaker as ThresholdSetting;
  return panel;
}
export const panelSaved = (rules: Record<string, string | undefined> | undefined) => panelComplete(rulesToPanel(rules));

// ---- The older panel (?work=panel) --------------------------------------------------------------------------------------

export const switchLabel = (route: Route) => routes.find(({ id }) => id === route)!.label;
/** The older panel's switches: every move on every circuit, in this kind's words. */
export function movesFor(question: GuestQuestion): { route: Route; label: string; hint: string }[] {
  return routes.map(({ id, hint }) => ({ route: id, label: labelOf(lookOf(question), id), hint }));
}
/** One question's call count (its first call plus every extra) and what the fan saw, for a handling. */
export function callsFor(question: GuestQuestion, route: Route) {
  const done: Effect = effect(question, route);
  return { calls: 1 + done.extra, saw: done.saw, ticketing: !!done.ticketing };
}

export const extraOf = (plan: DayPlan, window: number) => allowanceOf(plan.windows[window]?.asked ?? 0);
export { primary, questionFor };
export type { Concept, DayPlan, GuestQuestion, Route, Seen };
