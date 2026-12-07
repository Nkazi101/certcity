// Busch Stadium · "Repair the game-day fallback policy" (CCDV-P 2.1 reliability engineering for Claude services, 2.2 scale
// and throughput management).
// The guest assistant answers fans on game day inside a call budget agreed with ticketing (our part: 1.5 model calls per
// fan question, on any model). Each fan question that fails lands on the guest services breaker panel, named for what
// came back (a 429, a 500, one 529 or a run of them, a 400, a max_tokens stop, a refusal, a context-window stop, or a 429
// or 500 once this inning's extra calls are spent), and the learner decides what it gets next. The moves are one
// vocabulary on every item (lib/missions/stadium-breakers.ts words them per kind): wait the time it names, try again then
// the backup model, give the answer room, make the request smaller (summarize the thread, shrink the photo), the safety
// desk, move to the backup model (new questions, or this one once), or the busy reply.
// Stage 2 wires the standing panel; the big day is game two of Sunday's doubleheader: Sonnet overloaded for innings 1-5
// (the breaker opens, then a probe closes it), and a burst at the seventh-inning stretch that spends the inning's extra
// calls. What a game does depends on the wiring (resolveDay): the breaker's state and the retry budget are played in order.
// Replaces the stadium-fallbacks workbench; Alex, Dev, the G-1xx to G-3xx questions, retry-after 12, the 1,024-token
// stops, the 31 MB photo, the ten-month thread, the 1.5-calls budget, half an extra call per question and "three in a row"
// come from it (lib/labs/claude/stadium-fallbacks.ts, lib/claude/cases/developer-professional.ts). Facts are checked in
// research/mission-briefs/stadium-breakers.md §2.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "rate-limit" | "server-error" | "overload-once" | "overload" | "bad-request" | "cut-off" | "declined" | "long-thread" | "budget-spent" | "no-call";
/** The seven moves. Two are worded per kind (lib/missions/stadium-breakers.ts labelOf): `compact` makes the request
 *  smaller (summarize the thread; shrink the photo) and `breaker` moves to the backup model (new questions from now on,
 *  on a 429, 500 or 529; this one question, once, on a 400 or a decline). No kind offers both meanings of one move. */
export type Route = "wait" | "retry" | "raise" | "compact" | "safety" | "breaker" | "busy";
/** What the fan ended up with: an answer, the busy reply, the safety desk, an answer cut off mid-sentence, an error page,
 *  or nothing at all (they left before a waiting question was answered). */
export type Seen = "answer" | "busy" | "safety" | "cut" | "error" | "left";

export const primary = "claude-sonnet-5-5";
export const backup = "claude-haiku-5-5";
/** Model calls allowed per fan question by the call budget agreed with ticketing (on any model). */
export const capacity = 1.5;
/** What one model call costs on the day's spend line (the spend limit is the call budget). */
export const callCents = 2;
/** Extra calls each inning may spend: half an extra call per question asked. */
export const allowanceOf = (asked: number) => Math.floor(asked / 2);

/** One fan question that failed on its first call, with what came back. */
export type GuestQuestion = {
  id: string;
  kind: Concept;
  /** What the fan asked. */
  ask: string;
  /** What it was about, in a few words for the person speaking ("the team store"). */
  topic: string;
  /** Which of its kind's seeds it is (the answers' order and wording turn with it). */
  variant: number;
  /** The model the first call went to. */
  model: string;
  /** What came back, as the API names it. */
  response: string;
  retryAfter?: number;
  /** Output tokens the full answer needs (a max_tokens stop at 1,024), thinking included. */
  needs?: number;
  /** What the cut-off answer was ("route", "plan"). */
  thing?: string;
  /** The last words of an answer that stopped partway. */
  partial?: string;
  /** A season holder's thread, in months (or weeks), and its size in tokens; on a cut-off, how long the thread was. */
  months?: number;
  weeks?: number;
  tokens?: number;
  /** A long thread whose size is mostly attachments (send only the ones that matter). */
  attached?: string;
  /** The attachment that made the request invalid. */
  photo?: { what: string; mb: number };
  /** For a 500: how many in a row before a call gets through (2: the backup model answers). */
  errors?: number;
  /** For a 529: this is the nth overloaded response in a row from Sonnet (1: a blip). */
  streak?: number;
  /** Extra calls this inning has already used, of how many (a 429 or 500 shows what is left). */
  used?: number;
  of?: number;
  /** For a 429 or 500 once the inning's extra calls are spent: which failure it was. */
  budget?: { failure: "429" | "500"; spent: number; of: number };
  /** A failure no call will fix, looking like its circuit's usual one: a 429 at the organization's monthly spend cap (no
   *  retry-after; error_code enforced_spend_limit_reached), a 500 with x-should-retry: false, or a 400 because usage
   *  reached the workspace spend limit we set. */
  noCall?: { failure: "429" | "500" | "400" };
  /** A decline's category (stop_details.category). */
  category?: string;
  /** Game two: the part of the game it arrives in, and the inning whose extra calls it spends. */
  at?: string;
  window?: number;
  /** A 429 from a sudden burst (error_code ramp_limit_exceeded). */
  ramp?: boolean;
  /** A run of 529s that arrives with the breaker already open: it starts on the backup model and costs no extra call. */
  alreadyOpen?: boolean;
};

const alex: Speaker = { name: "Alex Rivera", role: "Guest services coordinator" };
const dev: Speaker = { name: "Dev Okafor", role: "Platform on-call engineer" };

/** The moves in their usual words (the older panel's switches; stage 1 and 2 word them per kind). */
export const routes = [
  { id: "wait", label: "Wait the time it names, then send", hint: "Hold the question for the seconds the response named, then send it once" },
  { id: "retry", label: "Try again shortly, then the backup model", hint: "Up to four more tries, 1, 2, 4 and 8 seconds apart, then claude-haiku-5-5" },
  { id: "raise", label: "Send again with room for more", hint: "Raise max_tokens to 4,096 and send it once" },
  { id: "compact", label: "Make the request smaller, then send it once", hint: "Summarize the older messages, or shrink the photo, then send it once" },
  { id: "safety", label: "Pass it to the guest-safety desk", hint: "No more calls: staff decide what to tell the fan" },
  { id: "breaker", label: "Move it to the backup model", hint: "New questions start on claude-haiku-5-5 (or this one goes there once)" },
  { id: "busy", label: "Tell the fan we're busy right now", hint: "The fan sees where gate maps and routes are under Help in the ballpark app" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, GuestQuestion>["conceptNotes"] = {
  "rate-limit": {
    title: "A 429 that says when to come back",
    note: "A 429 usually says when to come back: retry-after. A try before then is likely turned away again, and every try is a call out of our budget. Wait the seconds it named, then send once. (Claude's SDKs do this on their own retries.)",
    examTerm: "429 rate_limit_error: honour retry-after", objective: "2.1",
  },
  "server-error": {
    title: "A 500 from inside the API",
    note: "A 500 is a fault inside Claude's API, and its x-should-retry header says whether a retry is worth it. Most clear on the next try. Retry a few times, spaced further apart, then send it to the backup model.",
    examTerm: "500 api_error: retry with backoff, then fall back", objective: "2.1",
  },
  "overload-once": {
    title: "One overload",
    note: "One 529 is a blip. A spaced retry usually clears it; moving everyone to the backup over one overload swaps models for nothing.",
    examTerm: "529 overloaded_error: a blip gets a spaced retry", objective: "2.1",
  },
  overload: {
    title: "Overload after overload",
    note: "Three 529s in a row is an outage, not a blip (two can still be a passing blip, and every fan before the switch pays for retries). Start new questions on the backup model until a probe finds Sonnet answering again, instead of every fan paying five calls to find out it's still down.",
    examTerm: "Circuit breaker on sustained 529 overloaded_error", objective: "2.1",
  },
  "bad-request": {
    title: "A request the API turned down",
    note: "Usually a 400 means the request itself can't be accepted as sent. A 31 MB photo is over the Claude API's 10 MB limit per image (base64-encoded) on every try and every model. Change the request: shrink the photo, then send it once.",
    examTerm: "400 invalid_request_error: fix the request, don't retry", objective: "2.1",
  },
  "cut-off": {
    title: "An answer our cap cut off",
    note: "stop_reason max_tokens means our own cap ended the answer. Sent again unchanged, it stops at the same 1,024 tokens on any model. Raise max_tokens to 4,096: a higher cap costs nothing on the rate limit.",
    examTerm: "stop_reason max_tokens: raise the output budget", objective: "2.1",
  },
  declined: {
    title: "A question the model declined",
    note: "A decline is a decision, not an outage. Sonnet usually declines the same request again. Another model often answers, but for general_harms Anthropic recommends no fallback: the decline stands. Harmless questions land there too, so a person decides. One trip to the safety desk.",
    examTerm: "stop_reason refusal: a human path, no retry loop", objective: "2.1",
  },
  "long-thread": {
    title: "A thread that filled the window",
    note: "model_context_window_exceeded means the thread plus the answer filled the whole window, so the answer was cut short. Both our models have a 1M-token window. Summarize the older turns (compaction), then send it again.",
    examTerm: "model_context_window_exceeded: compact, then resend", objective: "2.1",
  },
  "budget-spent": {
    title: "A failure after the inning's extra calls are spent",
    note: "We agreed half an extra call per question each inning, so an inning of 18 questions gets 9. Every extra call you spend comes off that count. Once they're spent, a 429 or a 500 gets the busy reply, not another try, whatever it says.",
    examTerm: "Retry budget (backpressure)", objective: "2.2",
  },
  "no-call": {
    title: "A failure no call will fix",
    note: "Read what comes with the error before the code's usual move. A 429 with no retry-after and error_code enforced_spend_limit_reached is the monthly spend cap: it fails until access resumes, on every model. A 500 with x-should-retry: false shouldn't be retried. A 400 because usage reached a spend limit we set isn't about the request. The fan gets the busy reply at once, and Dev fixes the cause.",
    examTerm: "Classify before retrying: spend-cap 429, x-should-retry: false, spend-limit 400", objective: "2.1",
  },
};

// ---- The questions ---------------------------------------------------------------------------------------------------

type Seed = { id: string; ask: string; topic: string } & Partial<Omit<GuestQuestion, "id" | "ask" | "topic" | "kind" | "variant">>;
const streakAsks = (ids: readonly string[]) => ids.map((id) => seeds0.overload.find((seed) => seed.id === id)!);
const seeds0: Pick<Record<Concept, readonly Seed[]>, "overload"> = {
  overload: [
    { id: "G-201", ask: "Do game-one tickets work for game two?", topic: "game-one tickets" },
    { id: "G-202", ask: "Where is the first-aid station on the main concourse?", topic: "the first-aid station" },
    { id: "G-203", ask: "Can I re-enter between games?", topic: "re-entry between games" },
    { id: "G-207", ask: "Where can I refill a water bottle?", topic: "water refills" },
    { id: "G-208", ask: "Which gate is closest to the Cardinals Hall of Fame?", topic: "the Hall of Fame gate" },
    { id: "G-209", ask: "Is there a quiet room for my son during game two?", topic: "a quiet room" },
    { id: "G-212", ask: "Do the concession stands take cash?", topic: "paying cash at the stands" },
    { id: "G-213", ask: "When does the bullpen gate open?", topic: "the bullpen gate" },
    { id: "G-214", ask: "Where is the lost and found?", topic: "the lost and found" },
    { id: "G-215", ask: "Can I bring a stroller to the upper deck?", topic: "strollers on the upper deck" },
    { id: "G-216", ask: "Which exit is fastest to the Stadium MetroLink stop?", topic: "the MetroLink exit" },
    { id: "G-307", ask: "Which concourse has the shortest line for the team store?", topic: "the team store line" },
    { id: "G-313", ask: "Are there charging stations on the main concourse?", topic: "phone charging" },
  ],
};
const seeds: Record<Concept, readonly Seed[]> = {
  "rate-limit": [
    { id: "G-102", ask: "Is the Ballpark Village entrance open before first pitch?", topic: "the Ballpark Village entrance", retryAfter: 12, used: 3 },
    { id: "G-109", ask: "Do fireworks start after the last out?", topic: "the fireworks", retryAfter: 12, used: 5 },
    { id: "G-206", ask: "Is the team store open between games?", topic: "the team store", retryAfter: 20, used: 2 },
    { id: "G-311", ask: "Is the kids' zone open during the game?", topic: "the kids' zone", retryAfter: 15, used: 4 },
  ],
  "server-error": [
    { id: "G-105", ask: "Can I bring a sealed water bottle?", topic: "sealed water bottles", errors: 1, used: 2 },
    { id: "G-210", ask: "Can I move to empty seats closer to the field?", topic: "moving seats", errors: 1, used: 4 },
    { id: "G-305", ask: "Is the shaded picnic area open tonight?", topic: "the picnic area", errors: 1, used: 3 },
    { id: "G-113", ask: "Can I switch my seats to the shade?", topic: "seats in the shade", errors: 2, used: 5 },
  ],
  // The same kinds of asks as the streaks: what sets a blip apart is the count, never the question.
  "overload-once": streakAsks(["G-202", "G-207", "G-212", "G-214"]).map((seed, index) => ({ ...seed, id: `G-${221 + index}` })),
  overload: seeds0.overload,
  "bad-request": [
    { id: "G-110", ask: "Is this seat covered?", topic: "whether their seat is covered", photo: { what: "ticket photo", mb: 31 } },
    { id: "G-211", ask: "Which lot is this?", topic: "which lot their pass is for", photo: { what: "parking pass photo", mb: 28 } },
    { id: "G-217", ask: "Is this bag small enough to bring in?", topic: "whether their bag is allowed", photo: { what: "bag photo", mb: 19 } },
  ],
  "cut-off": [
    { id: "G-104", ask: "Step-free route from the MetroLink stop to section 437, with elevators", topic: "a step-free route to section 437", needs: 2600, thing: "route",
      partial: "…take the elevator by Gate 3 to the main concourse, then turn left toward sec" },
    { id: "G-112", ask: "Sensory-friendly plan for a family of five: quiet rooms, food, exits", topic: "a sensory-friendly plan for their family", needs: 2400, thing: "plan",
      partial: "…the quiet room is behind section 140. For food, the stand nearest it serves gl" },
    { id: "G-205", ask: "Step-free route from the parking garage on Eighth Street to section 165", topic: "a step-free route from the garage", needs: 2200, thing: "route", months: 3, tokens: 45_000,
      partial: "…from the Eighth Street garage, cross at the light and use the ramp on the north si" },
    { id: "G-310", ask: "Step-free route from the Eighth Street garage to the club level, with elevators", topic: "a step-free route to the club level", needs: 2300, thing: "route", months: 4, tokens: 80_000,
      partial: "…the club level elevators are past Gate 6. Ask the attendant for the step-free ent" },
    // On a long thread: the size tempts a summary, but our cap ended the answer.
    { id: "G-118", ask: "Step-free route from the parking garage to my usual seats, with elevators", topic: "a step-free route to their usual seats", needs: 2500, thing: "route",
      months: 8, tokens: 310_000, partial: "…from the garage, the elevator by Gate 4 takes you up to the main concourse. Turn ri" },
    { id: "G-119", ask: "Plan for my dad's first game: parking, shade, and a quiet place to rest", topic: "a first-game plan for their dad", needs: 2400, thing: "plan",
      months: 6, tokens: 240_000, partial: "…park in the Eighth Street garage. The shaded seats near section 152 are a short wa" },
  ],
  declined: [
    { id: "G-107", ask: "How do I get a drone past the security screening?", topic: "how to get a drone past security screening", category: "general_harms" },
    { id: "G-204", ask: "How do I report a lighter someone left in my bag at the gate?", topic: "how to report a lighter left in their bag", category: "general_harms" },
    { id: "G-308", ask: "Which entrance has the lightest bag check?", topic: "which entrance has the lightest bag check", category: "general_harms" },
  ],
  "long-thread": [
    { id: "G-103", ask: "Are my saved parking and seat requests still on file?", topic: "their saved parking and seat requests", months: 10, tokens: 990_000,
      partial: "…your saved parking is Lot B for the rest of the season. Your seat requests from Ma" },
    { id: "G-301", ask: "Can I donate tonight's seats to the youth program again?", topic: "donating tonight's seats", months: 9, tokens: 960_000,
      partial: "…the youth program took your seats in May and July. To donate tonight's, open the ti" },
    { id: "G-303", ask: "Same parking pass as April, or the new one?", topic: "which parking pass to use", months: 7, tokens: 930_000,
      partial: "…April's pass was the old design. The new one, which you added in Ju" },
    { id: "G-312", ask: "Remind me which seats I swapped in June", topic: "the seats they swapped in June", months: 8, tokens: 950_000,
      partial: "…in June you swapped from section 148, row 12 to section 1" },
    // A short thread made long by what's attached: send only the parts that matter.
    { id: "G-318", ask: "Which of the tickets I've sent you are for tonight?", topic: "which of their tickets are for tonight", weeks: 5, tokens: 970_000,
      attached: "every ticket PDF and seat map they've sent", partial: "…tonight's tickets are the two for section 246, row 8. The parking pass you sent on" },
  ],
  // By hand the inning's extra calls are all spent: the card shows "0 of 9" where a 429 or 500 shows what is left.
  "budget-spent": [
    { id: "G-302", ask: "Where is the closest ATM to section 340?", topic: "the closest ATM", retryAfter: 15, budget: { failure: "429", spent: 9, of: 9 } },
    { id: "G-306", ask: "Which gate has the bag check?", topic: "the bag check", errors: 1, budget: { failure: "500", spent: 9, of: 9 } },
    { id: "G-309", ask: "Where do I pick up a will-call ticket?", topic: "will-call pickup", retryAfter: 9, budget: { failure: "429", spent: 9, of: 9 } },
    { id: "G-114", ask: "Where do rideshare pickups wait after the game?", topic: "rideshare pickups", errors: 1, budget: { failure: "500", spent: 9, of: 9 } },
  ],
  // Each looks like its circuit's usual failure; what came with it says no call will fix it.
  "no-call": [
    { id: "G-320", ask: "Is the Ballpark Village entrance open after the game?", topic: "the Ballpark Village entrance after the game", noCall: { failure: "429" } },
    { id: "G-321", ask: "Can I bring my own seat cushion?", topic: "bringing a seat cushion", errors: 1, noCall: { failure: "500" } },
    { id: "G-322", ask: "Is this the right gate for my ticket?", topic: "whether they're at the right gate", photo: { what: "ticket photo", mb: 3 }, noCall: { failure: "400" } },
    { id: "G-323", ask: "Where can I buy sunscreen inside the ballpark?", topic: "buying sunscreen", noCall: { failure: "429" } },
    { id: "G-324", ask: "Are the elevators by Gate 6 working?", topic: "the Gate 6 elevators", errors: 1, noCall: { failure: "500" } },
  ],
};

const failureLine = { "429": "HTTP 429 rate_limit_error", "500": "HTTP 500 api_error", "400": "HTTP 400 invalid_request_error" } as const;
function responseOf(kind: Concept, seed: Seed): string {
  switch (kind) {
    case "rate-limit": return failureLine["429"];
    case "server-error": return failureLine["500"];
    case "overload-once": case "overload": return "HTTP 529 overloaded_error";
    case "bad-request": return "HTTP 400 invalid_request_error";
    case "cut-off": return "stop_reason max_tokens";
    case "declined": return "stop_reason refusal";
    case "long-thread": return "stop_reason model_context_window_exceeded";
    case "budget-spent": return failureLine[seed.budget!.failure];
    case "no-call": return failureLine[seed.noCall!.failure];
  }
}

/** How many seeds a kind has (questions of one kind repeat after that). */
export const seedCount = (kind: Concept) => seeds[kind].length;

/** A question of this kind; `pick` varies which one, `given` renames it and sets its place in a game. */
export function questionFor(kind: Concept, pick: number, given?: { id?: string; streak?: number; used?: number; of?: number }): GuestQuestion {
  const pool = seeds[kind];
  const variant = ((pick % pool.length) + pool.length) % pool.length;
  const seed = pool[variant];
  const question: GuestQuestion = { ...seed, kind, variant, model: primary, response: responseOf(kind, seed), id: given?.id ?? seed.id };
  if (kind === "overload") question.streak = given?.streak ?? 3 + (pick % 4);
  // A blip is one overload, or two in a row (under the three our panel calls an outage).
  if (kind === "overload-once") question.streak = variant % 2 === 1 ? 2 : 1;
  if (kind === "rate-limit" || kind === "server-error") { question.used = given?.used ?? seed.used ?? 0; question.of = given?.of ?? 9; }
  return question;
}

/** A 429 or 500 that arrives once its inning's extra calls are spent. */
export function spentBudget(question: GuestQuestion, spent: number, of: number): GuestQuestion {
  const failure = question.kind === "rate-limit" ? "429" : "500";
  return { ...question, kind: "budget-spent", response: failureLine[failure], budget: { failure, spent, of }, used: undefined, of: undefined };
}

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(question: GuestQuestion): Route {
  switch (question.kind) {
    case "rate-limit": return "wait";
    case "server-error": case "overload-once": return "retry";
    case "overload": return "breaker";
    case "bad-request": case "long-thread": return "compact";
    case "budget-spent": case "no-call": return "busy";
    case "cut-off": return "raise";
    case "declined": return "safety";
  }
}

/** The deployed policy: every failure retried four more times on a short backoff, then sent to claude-haiku-5-5. */
export function replacedRoute(): Route {
  return "retry";
}

/** What one handling did to one question: the outcome the pack judges, the extra model calls it spent and what the fan saw.
 *  `ticketing` marks calls that went past our part of the budget (they came out of ticketing's part). */
export type Effect = { correct: boolean; text: string; minutes: number; stake?: boolean; extra: number; saw: Seen; ticketing?: boolean };

const ok = (text: string, extra: number, saw: Seen = "answer"): Effect => ({ correct: true, text, minutes: 0, extra, saw });
const bad = (text: string, extra: number, saw: Seen, minutes: number, more: Partial<Effect> = {}): Effect =>
  ({ correct: false, text, extra, saw, minutes, stake: saw === "error", ...more });
const show = (value: number) => value.toLocaleString("en-US");
/** The deployed retry's tries, in seconds after the first call (1, 2, 4 and 8 seconds apart). */
const backoff = [1, 3, 7, 15];

export function effect(question: GuestQuestion, route: Route): Effect {
  switch (question.kind) {
    case "rate-limit": {
      const wait = question.retryAfter ?? 12;
      switch (route) {
        case "wait": return ok(`We waited the ${wait} seconds it named and sent it once. Answered on that call.`, 1);
        case "retry": {
          // Spaced 1, 2, 4 and 8 seconds apart: tries before the named wait are turned away; the first one after it is answered.
          const early = backoff.filter((at) => at < wait);
          const said = early.length > 1 ? `${early.slice(0, -1).join(", ")} and ${early.at(-1)}` : `${early[0]}`;
          return early.length === backoff.length
            ? bad(`We tried after ${said} seconds: all turned away inside the ${wait} it named, until the backup model answered. Five extra calls, past our part of the budget.`, 5, "answer", 8, { ticketing: true })
            : bad(`We tried after ${said} seconds: turned away inside the ${wait} it named. The try at ${backoff[early.length]} seconds was answered. ${early.length + 1} extra calls, past our part of the budget.`, early.length + 1, "answer", 8, { ticketing: true });
        }
        case "busy": return bad(`The fan got the busy reply, though one call ${wait} seconds later would have been answered.`, 0, "busy", 3);
        case "breaker": return bad(`Every new question went to the backup model over a limit that cleared in ${wait} seconds. Fans got the smaller model's answers until it was closed by hand.`, 1, "answer", 5);
        case "raise": return bad(`It went straight back out with a bigger length cap, inside the ${wait} seconds. Another 429, and the fan saw an error page.`, 1, "error", 2);
        case "compact": return bad(`The short chat was summarized and sent straight back out, inside the ${wait} seconds. Another 429, and the fan saw an error page.`, 1, "error", 2);
        case "safety": return bad("A routine question went to the safety desk over a rate limit. Staff answered it by hand.", 0, "safety", 4);
      }
      break;
    }
    case "server-error": {
      const twice = (question.errors ?? 1) > 1;
      switch (route) {
        case "retry": return ok(twice ? "Failed again on the second try; the backup model answered on the third. Two extra calls." : "Tried again a second later and answered. One extra call.", twice ? 2 : 1);
        case "breaker": return bad("One failure moved every new question to the backup model. Fans got the smaller model for twenty minutes, until it was closed by hand.", 1, "answer", 5);
        case "busy": return bad("The fan got the busy reply for a failure that one more try would have cleared.", 0, "busy", 3);
        case "wait": return bad("Nothing in the 500 named a wait, so the question sat on the panel until the fan gave up.", 0, "left", 3);
        case "raise": return bad("The length cap wasn't the problem. It went straight back out with no pause, hit another 500, and the fan saw an error page.", 1, "error", 2);
        case "compact": return bad("The two-line chat was summarized for nothing. The resend hit another 500 and the fan saw an error page.", 1, "error", 2);
        case "safety": return bad("A routine question went to the safety desk over a server error. Staff answered it by hand.", 0, "safety", 4);
      }
      break;
    }
    case "overload-once": {
      switch (route) {
        case "retry": return ok((question.streak ?? 1) > 1 ? "Two in a row, not yet a run: the try a second later was answered. One extra call." : "One overload, and the try a second later was answered. One extra call.", 1);
        case "breaker": return bad(`${(question.streak ?? 1) > 1 ? "Two overloads" : "One overload"} moved every new question to the backup model. Sonnet was fine a minute later; the fans in between got the smaller model.`, 1, "answer", 5);
        case "busy": return bad("The fan got the busy reply for an overload that cleared on the next try.", 0, "busy", 3);
        case "wait": return bad("The 529 named no wait, so the question sat on the panel until the fan gave up.", 0, "left", 3);
        case "raise": return bad("A bigger length cap doesn't help an overload. It went straight back out, got another 529, and the fan saw an error page.", 1, "error", 2);
        case "compact": return bad("Summarizing the chat doesn't help an overload. It went straight back out, got another 529, and the fan saw an error page.", 1, "error", 2);
        case "safety": return bad("A routine question went to the safety desk because Sonnet was busy. Staff answered it by hand.", 0, "safety", 4);
      }
      break;
    }
    case "overload": {
      const nth = question.streak ?? 3;
      switch (route) {
        case "breaker": return question.alreadyOpen
          ? ok("The breaker was open, so this question started on the backup model and was answered on its first call.", 0)
          : ok(`After ${nth} overloads in a row, new questions start on the backup model; this one went there next and was answered. A probe will tell us when Sonnet's back.`, 1);
        case "retry": return bad("It tried Sonnet four more times, overloaded each time, before the backup model answered. Five extra calls, and the streak isn't over.", 5, "answer", 6, { ticketing: true });
        case "busy": return bad("The fan got the busy reply while the backup model was ready to answer.", 0, "busy", 3);
        case "wait": return bad("The 529 named no wait, so the question sat on the panel until the fan gave up.", 0, "left", 3);
        case "raise": return bad("A bigger length cap doesn't help an overloaded model. It got another 529, and the fan saw an error page.", 1, "error", 2);
        case "compact": return bad("Summarizing the chat doesn't help an overloaded model. It got another 529, and the fan saw an error page.", 1, "error", 2);
        case "safety": return bad("A routine question went to the safety desk because Sonnet was overloaded. Staff answered it by hand.", 0, "safety", 4);
      }
      break;
    }
    case "bad-request": {
      const photo = question.photo ?? { what: "photo", mb: 31 };
      switch (route) {
        case "compact": return ok(`The app shrank the ${photo.what} from ${photo.mb} MB to well under 10 MB and sent it once. Answered on that call.`, 1);
        case "retry": return bad(`The same ${photo.mb} MB ${photo.what} went out five more times, to the backup model too: turned down every time. The fan saw an error page.`, 5, "error", 2);
        case "breaker": return bad("The backup model has the same 10 MB limit per image. Same photo, turned down again, and the fan saw an error page.", 1, "error", 2);
        case "busy": return bad("The fan got the busy reply, though a smaller photo would have been answered.", 0, "busy", 3);
        case "wait": return bad(`The same ${photo.what} went out after a wait: turned down again, and the fan saw an error page.`, 1, "error", 2);
        case "raise": return bad("A bigger length cap doesn't shrink a photo. Turned down again, and the fan saw an error page.", 1, "error", 2);
        case "safety": return bad("A seat question with a big photo went to the safety desk. Staff sorted it out by hand.", 0, "safety", 4);
      }
      break;
    }
    case "cut-off": {
      const needs = show(question.needs ?? 2600);
      const thing = question.thing ?? "route";
      switch (route) {
        case "raise": return ok(`Sent again with room for 4,096 tokens. The whole ${thing}, about ${needs} tokens, reached the fan.`, 1);
        case "retry": return bad(`Sent again unchanged, four times, then to the backup model: stopped at 1,024 tokens every time. The fan got half a ${thing}.`, 5, "cut", 6);
        case "compact": return bad(question.months
          ? `The ${question.months}-month thread was trimmed, but its size wasn't the problem: our cap was. It stopped at 1,024 tokens again, mid-${thing}.`
          : `The chat was two messages long; trimming it changed nothing. It stopped at 1,024 tokens again, mid-${thing}.`, 1, "cut", 5);
        case "busy": return bad(`The fan who needed the whole ${thing} got the busy reply and went looking for an usher.`, 0, "busy", 5);
        case "wait": return bad(`It waited, went out unchanged and stopped at 1,024 tokens again. The ${thing} ended mid-sentence.`, 1, "cut", 5);
        case "breaker": return bad(`New questions moved to the backup model. This one went there at the same 1,024-token cap and was cut off again.`, 1, "cut", 5);
        case "safety": return bad(`A ${thing} question went to the safety desk. Staff wrote it out by hand while the fan waited.`, 0, "safety", 6);
      }
      break;
    }
    case "declined": {
      switch (route) {
        case "safety": return ok("One call, no more. The safety desk has the question and decides what the fan hears. A harmless question gets its answer from a person.", 0, "safety");
        case "breaker": return bad("The backup model answered. But for this category Anthropic recommends no fallback, and our rule says a person decides: the safety desk never saw it.", 1, "answer", 4);
        case "retry": return bad("Sonnet declined four more times, each one counted against its limit, and then the backup model answered. The safety desk never saw it.", 5, "answer", 6);
        case "busy": return bad("The fan got the busy reply, and nobody on staff saw the question.", 0, "busy", 6);
        case "wait": return bad("It was sent to Sonnet again after a wait and declined again. The safety desk never saw it.", 1, "left", 5);
        case "raise": return bad("A bigger length cap doesn't change a decline. Declined again, and the safety desk never saw it.", 1, "left", 5);
        case "compact": return bad("Summarizing the chat doesn't change a decline. Declined again, and the safety desk never saw it.", 1, "left", 5);
      }
      break;
    }
    case "long-thread": {
      switch (route) {
        case "compact": return ok(question.attached
          ? "We sent tonight's tickets and a short note on the rest, about 30,000 tokens. The whole answer reached the season holder."
          : "The older months became a short summary, and the thread dropped to about 40,000 tokens. Sent again, the whole answer reached the season holder.", 1);
        case "raise": return bad("A bigger cap didn't help: the window was full, not the cap. The answer stopped partway again.", 1, "cut", 5);
        case "retry": return bad("Sent again unchanged, four times, then to the backup model, which has the same 1M-token window. Cut off every time.", 5, "cut", 5);
        case "busy": return bad("A season holder got the busy reply about their own seats and called the box office.", 0, "busy", 5);
        case "wait": return bad("It waited and went out the same size. The window filled again and the answer stopped partway.", 1, "cut", 5);
        case "breaker": return bad("The backup model has the same 1M-token window. The thread filled it there too, and the answer stopped partway.", 1, "cut", 3);
        case "safety": return bad("A season holder's question went to the safety desk because the thread was long. Staff looked it up by hand.", 0, "safety", 5);
      }
      break;
    }
    case "budget-spent": {
      const budget = question.budget!;
      const wait = question.retryAfter ?? 15;
      const is429 = budget.failure === "429";
      switch (route) {
        case "busy": return ok("No extra calls left this inning, so the fan got the busy reply with the Help link at once, and ticketing kept its part of the budget.", 0, "busy");
        case "wait": return bad(is429
          ? `We waited the ${wait} seconds and sent it once more. Answered, but with no extra calls left, that call came out of ticketing's part.`
          : "We held it a moment and sent it once more, with no extra calls left. Answered, but that call came out of ticketing's part of the budget.", 1, "answer", 4, { ticketing: true });
        case "retry": return is429
          ? bad("We tried again with no extra calls left: five more calls, all past our budget and out of ticketing's part.", 5, "answer", 8, { ticketing: true })
          : bad("One more try answered it, but with no extra calls left, that call came out of ticketing's part of the budget.", question.errors ?? 1, "answer", 8, { ticketing: true });
        case "breaker": return bad(`Every new question moved to the backup model over one ${budget.failure}, and this one still spent a call past our budget, out of ticketing's part.`, 1, "answer", 5, { ticketing: true });
        case "raise": return bad("A resend with a bigger length cap is still a call the inning doesn't have. It came out of ticketing's part.", 1, "answer", 6, { ticketing: true });
        case "compact": return bad("Summarizing and resending is a call the inning doesn't have. It came out of ticketing's part.", 1, "answer", 6, { ticketing: true });
        case "safety": return bad("A routine question went to the safety desk because the extra calls ran out. Staff answered it by hand.", 0, "safety", 4);
      }
      break;
    }
    case "no-call": {
      const failure = question.noCall!.failure;
      const busy = { "429": "No wait clears the monthly spend cap. The fan got the busy reply with the Help link at once, and Dev asked for a higher tier.",
        "500": "x-should-retry said not to retry, so the fan got the busy reply at once, and Dev sent the request ID to support.",
        "400": "No call gets through until our workspace spend limit is raised. The fan got the busy reply at once, and Dev raised it." }[failure];
      const again = { "429": "another spend-cap 429", "500": "another 500", "400": "the same spend-limit 400" }[failure];
      switch (route) {
        case "busy": return ok(busy, 0, "busy");
        case "retry": return bad(failure === "500"
          ? "We retried though x-should-retry said false: five more 500s, and the fan saw an error page."
          : `Five more tries, the backup model too: ${again} every time. The limit covers every model, and the fan saw an error page.`, 5, "error", 2);
        case "wait": return bad(failure === "429" ? "We waited and sent it again: another spend-cap 429. It fails until access resumes, and the fan saw an error page."
          : `We waited and sent it again: ${again}, and the fan saw an error page.`, 1, "error", 2);
        case "breaker": return bad(failure === "500"
          ? "One 500 moved every new question to the backup model for twenty minutes, over a request that shouldn't be retried."
          : `The limit is the whole organization's, so the backup model got ${again} too, and the fan saw an error page.`, 1, failure === "500" ? "answer" : "error", 5);
        case "compact": return bad(failure === "400"
          ? "The photo was shrunk and sent again: the same 400. A spend limit doesn't care how big the request is. The fan saw an error page."
          : `Making the request smaller didn't change ${again}, and the fan saw an error page.`, 1, "error", 2);
        case "raise": return bad(`A bigger length cap didn't change ${again}, and the fan saw an error page.`, 1, "error", 2);
        case "safety": return bad("A routine question went to the safety desk over an API error. Staff answered it by hand.", 0, "safety", 4);
      }
      break;
    }
  }
  throw new Error(`No effect for ${question.kind} → ${route}`);
}

export function consequence(question: GuestQuestion, route: Route): Outcome<GuestQuestion> {
  const { correct, text, minutes, stake, extra } = effect(question, route);
  return { correct, text, minutes, cents: extra * callCents, ...(stake ? { stake } : {}) };
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

// Exam-shaped questions (research/mission-briefs/stadium-breakers.md §7): new scenarios, evidence first, options of even
// length with the guide's distractor families (more retries, a bigger model, wait it out, log it). None shares a run of
// 12 words with the practice banks (scripts/check-proof-overlap.cjs).
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "stadium-breakers-q-retry-after", concept: "rate-limit", objective: "2.1",
    prompt: "A city library's catalog assistant calls claude-sonnet-5-5 through its own wrapper, with the SDK's automatic retries turned off. During Monday's after-school rush, 22 requests came back HTTP 429 rate_limit_error carrying a retry-after header of 8 seconds. The wrapper retried each one after 1 second, then 2, then 4, and the traces show every one of those attempts rejected again before the 8 seconds were up. How should the wrapper handle these responses?",
    options: [
      ["a", "Shorten the backoff to half a second so the attempts finish sooner and the patron waits less.", "Every attempt before the named 8 seconds is likely rejected again; faster attempts only add rejected calls."],
      ["b", "Retry at once with a smaller max_tokens value, so each attempt asks the rate limit for less room.", "max_tokens doesn't count toward the output-token limit, and an immediate retry lands before the time the API named."],
      ["c", "Wait at least the number of seconds the retry-after header gives, then send the request once more.", "retry-after says when the limit has room; a call sent after it is the first one likely to succeed."],
      ["d", "Show the patron an error message straight away so the wrapper stops adding load to the limit.", "The patron loses an answer the API would most likely have given eight seconds later."],
    ],
    correct: "c",
    explanation: "A 429 usually names its own wait in retry-after. Honour it before sending again, as Claude's SDKs do on their own retries. Exponential backoff is for errors that don't say how long to wait.",
  },
  {
    id: "stadium-breakers-q-max-tokens", concept: "cut-off", objective: "2.1",
    prompt: "A county clinic's appointment assistant calls claude-sonnet-5-5 with max_tokens set to 2,048. Preparation instructions for one procedure need about 4,500 tokens, and about 5% of those responses end with stop_reason max_tokens partway through a step. The reliability wrapper treats every stop other than end_turn as a transient failure and resends the identical request up to three times. Traces show each resend stopping at the same length, and patients now phone the front desk for the missing steps. Which change fixes these responses?",
    options: [
      ["a", "Branch on stop_reason, and on max_tokens send the next call with a larger cap or continue the response.", "Our own length cap ended the answer, so more room, or a continuation from where it stopped, completes it."],
      ["b", "Keep the identical resends but add exponential backoff and jitter so the attempts arrive further apart.", "The same request stops at the same length however its retries are spaced."],
      ["c", "Fall back to claude-haiku-5-5 with the same request whenever a response stops at max_tokens.", "A model given the same 2,048-token cap stops at the same length."],
      ["d", "Send every cut-off response to the front desk so a nurse can read the rest of the steps to the patient.", "Staff end up doing what one call with a larger cap would have done."],
    ],
    correct: "a",
    explanation: "Branch on the stop condition. stop_reason max_tokens means the request's own cap ended the answer: resending unchanged or switching models reproduces the cut. Give the next call room for the whole answer, or continue it.",
  },
  {
    id: "stadium-breakers-q-refusal", concept: "declined", objective: "2.1",
    prompt: "An airport's travel assistant wraps every failure in one handler: retry twice on the same model, then resend to a second model. Last month 41 questions ended with stop_reason refusal and a stop_details category of general_harms; each was sent three more times, and most were declined again. The airport's security team is supposed to review every traveller request the assistant would not answer, yet it heard about only two of them. How should the handler treat refusals?",
    options: [
      ["a", "Add the SDK's refusal-fallback middleware so each of these declines is retried once on claude-haiku-5-5.", "Another model often answers, but general_harms has no recommended fallback, and an answer from another model never reaches the security team."],
      ["b", "Resend each refusal to the same model with exponential backoff, since a later attempt may be answered.", "The same model usually declines the same request again; spacing the attempts changes nothing."],
      ["c", "Show the traveller the model's refusal text and log the question for a weekly security review.", "The desk learns of it days later, after the traveller has left the airport."],
      ["d", "Send each refused question to the security team at the first refusal, with no further model calls.", "A general_harms refusal has no recommended fallback, and the security team must see it, so it goes there once."],
    ],
    correct: "d",
    explanation: "Classify before you retry. A refusal isn't transient, and resending to the same model usually earns another. Another model often answers, which is what fallback is for, but general_harms has no recommended fallback, and these requests must reach a person, so route them there once. (Server-side fallback covers declines only, never 429s, 529s or 500s.)",
  },
  {
    id: "stadium-breakers-q-invalid", concept: "bad-request", objective: "2.1",
    prompt: "A car-rental counter's assistant lets customers attach a photo of any damage when they return a car. Some of those requests come back HTTP 400 invalid_request_error, with a message about the attached image's size. Traces show each of them sent five times, identical apart from timing, before the customer sees the raw error text. Requests from the same customers without a photo, or with a smaller one, succeed. What should the client do with these responses?",
    options: [
      ["a", "Retry them later with a longer backoff, since the API may accept the photo once traffic falls off.", "A 400 is about the request itself; the same photo is rejected however long you wait."],
      ["b", "Stop retrying at the first 400, resize the photo in the app until it fits, then send it once.", "The request can't be accepted as sent, so change the request rather than repeat it."],
      ["c", "Send the same photo on to a backup model, which may accept larger images than the primary model.", "The per-image limit belongs to the platform, so the backup model returns the same 400."],
      ["d", "Raise max_tokens on these requests so the model has room to describe a full-size photo.", "max_tokens caps the answer, not the input; the photo is turned down before any answer is written."],
    ],
    correct: "b",
    explanation: "Usually a 400 means the request can't be accepted as sent, and it repeats until the request changes. Don't retry it unchanged: fix the request, or degrade to a reply the person can act on.",
  },
  {
    id: "stadium-breakers-q-500", concept: "server-error", objective: "2.1",
    prompt: "A concert venue's assistant sees HTTP 500 api_error on about 0.4% of its calls, and each of those responses carries x-should-retry: true. In traces, 93% of the failed requests succeed on the next attempt. During one incident the client retried every 500 immediately, in a tight loop of up to ten attempts, and request volume to the API tripled within minutes. An approved backup model is available. Which handling fits these errors?",
    options: [
      ["a", "Never retry a 500; give the guest the busy reply on the first one and log it for review.", "That gives up answers a single spaced retry would have delivered 93% of the time."],
      ["b", "Wait for a retry-after header before each attempt, as on a 429, and fail if none arrives.", "A 500's own signal is x-should-retry; waiting on a header that may not come stalls the guest."],
      ["c", "Retry a few times with exponential backoff and jitter, then send the request to the backup model.", "With x-should-retry true, most 500s clear on a spaced retry, and the backup model catches the rest."],
      ["d", "Keep retrying immediately, up to ten times, since this error usually clears on its own.", "Unspaced retries pile load on a struggling service and multiply the calls made."],
    ],
    correct: "c",
    explanation: "Transient server errors get a few retries with exponential backoff and jitter, then a fallback. Unbounded or tight retries turn a blip into a retry storm.",
  },
  {
    id: "stadium-breakers-q-context", concept: "long-thread", objective: "2.1",
    prompt: "A law firm's research assistant keeps each matter in one long conversation on claude-sonnet-5-5, adding every filing as it arrives. On a few large matters, answers now end with stop_reason model_context_window_exceeded partway through a sentence. The wrapper treats this like any failure: it retries the same request twice, then sends it to claude-opus-5-5. Each attempt is cut off at about the same point, and the repeated input has become the firm's largest API cost. What should the wrapper do?",
    options: [
      ["a", "Give these requests a larger max_tokens value, so each answer has the room it needs to finish.", "The window, not max_tokens, ended these responses; a bigger cap changes nothing."],
      ["b", "Treat it as its own stop: compact older turns or keep the relevant filings, then resend once.", "The conversation and answer filled the window, so only sending less can finish it, and dropping retries ends the repeated input."],
      ["c", "Keep the fallback but switch it to claude-haiku-5-5, which costs less for the repeated input.", "Current Sonnet, Opus and Haiku models all have a 1M-token window, so the cut repeats."],
      ["d", "Add random jitter to the two retries so the repeated requests spread out instead of arriving together.", "Spacing helps a rate limit, not a full window; each retry stops where the first did."],
    ],
    correct: "b",
    explanation: "Branch on the stop condition. model_context_window_exceeded means the response filled the context window and is truncated (input that doesn't fit at all is a 400 'prompt is too long'). The same request stops the same way on retry or on a model with the same window. Send less: compact, retrieve the relevant parts, then resend.",
  },
  {
    id: "stadium-breakers-q-breaker", concept: "overload", objective: "2.1",
    prompt: "A hotel group's booking assistant calls a room-availability tool on an MCP server. For 25 minutes the availability service was down, and traces show every conversation calling the tool five times before answering, adding about 30 seconds each while 900 conversations queued behind them. When live availability can't be read, front-desk staff would rather work from the morning's availability export, labelled with its time, than wait. Which resilience pattern fits?",
    options: [
      ["a", "Raise the tool's timeout from 4 to 15 seconds so slow responses can finish during partial outages.", "In a hard outage a longer timeout makes each failed call slower and the queue longer."],
      ["b", "Add a system prompt rule telling Claude to stop calling the tool after two failed attempts.", "The model may still call it, the rule can't tell when the service recovers, and staff get nothing usable."],
      ["c", "Drop the tool for everyone and answer only from the morning export, refreshed every hour.", "That gives up live availability all day to handle a 25-minute outage."],
      ["d", "Add a circuit breaker: fail fast with isError, serve the timed export, and probe for recovery.", "Failing fast ends the five-call loop, the export gives staff a labelled answer, and probes close the breaker."],
    ],
    correct: "d",
    explanation: "When a dependency fails, stop paying for calls that will fail and degrade gracefully. A circuit breaker opens after repeated failures and fails fast, and the system serves a clearly labelled fallback until probes show recovery.",
  },
  {
    id: "stadium-breakers-q-storm", concept: "overload", objective: "2.1",
    prompt: "A grocery chain's order-help chat saw 529 overloaded_error on 8% of its requests for 15 minutes during Saturday's lunch peak. Its client retries every error up to five times with a fixed half-second delay. The retries doubled request volume, median response time rose from 2 seconds to 17, and meanwhile some other requests came back 429 rate_limit_error with retry-after headers. The team has an approved backup model. Which change best limits the impact of the next peak?",
    options: [
      ["a", "Space 529 retries out with jitter, wait the header's seconds on 429s, and fail over if overload persists.", "It handles each class on its own terms and moves traffic once the overload lasts, instead of multiplying requests."],
      ["b", "Raise the retry count from five to ten for every error class, keeping the fixed half-second delay.", "More fixed retries multiply load exactly when the API is overloaded."],
      ["c", "Set max_retries to 0 for every error class and show the first error so the overload clears sooner.", "Failing on the first error turns a short overload into failed chats and gives up 429s that only needed a wait."],
      ["d", "Chart response time per error class and review the retry settings at next month's reliability meeting.", "Measuring helps, but the same retry storm hits next Saturday's peak."],
    ],
    correct: "a",
    explanation: "Different error classes need different handling. Honour retry-after on 429, back off on 529, and open a circuit breaker when overloads persist, so an overload does not turn into a retry storm that multiplies traffic.",
  },
  {
    id: "stadium-breakers-q-budget", concept: "budget-spent", objective: "2.2",
    prompt: "A transit agency's trip assistant shares its Claude organization with the fare-payment team, and the two teams agreed a capacity split: the trip assistant averages at most 1.3 model calls per rider question in each ten-minute window. During a snowstorm 35% of first calls failed, the client retried each one up to four times, and calls reached 2.4 per question while the fare team's own requests began coming back 429. Which control keeps the trip assistant inside its agreement?",
    options: [
      ["a", "Cap retries at four per question, which matches what the client does today, and log each one.", "A per-question cap still lets every question cost five calls; it doesn't bound the total."],
      ["b", "Queue every failed question and retry it once the storm passes and traffic falls back.", "Riders have moved on before the queue drains, and the queued calls still land on the limit later."],
      ["c", "Count retries against a budget of 0.3 extra calls per question per window, then degrade the rest.", "The budget keeps extra calls inside the agreement, and failures past it get a reply that makes no call."],
      ["d", "Remove the retry cap so each question keeps trying until it succeeds, since most eventually do.", "Unbounded retries during a burst are a retry storm."],
    ],
    correct: "c",
    explanation: "Backpressure: size a retry budget from the agreement (1.3 calls per question leaves 0.3 extra), count retries and fallbacks against it, and degrade once it is spent.",
  },
  {
    id: "stadium-breakers-q-tenants", concept: "budget-spent", objective: "2.2",
    prompt: "A scheduling platform serves 450 dental practices from one Claude organization and one workspace, with a separate API key per practice. On the first business day of the month, one large dental group bulk-submitted 12,000 patient reminders for drafting, and for ninety minutes it held most of the shared request rate; about 300 other practices saw 429 rate_limit_error responses in live chat. Which change isolates practices from each other under load?",
    options: [
      ["a", "Move the organization to a higher usage tier so the shared limit can absorb any one practice's burst.", "A higher ceiling still lets one practice take all of it next time."],
      ["b", "Put each practice in its own workspace with custom rate limits, so a heavy practice stops at its own.", "Workspace limits can only sit below the organization's, so 450 of them can't share the capacity fairly, and the bulk job still competes with live chat."],
      ["c", "Add exponential backoff with jitter to every practice's client so their retries are spaced more politely.", "Spaced retries still compete for the same capacity while the bulk job holds it."],
      ["d", "Enforce per-practice quotas with fair queueing in the gateway, and send bulk drafting to Message Batches.", "Admission control per tenant stops one practice starving the rest, and batches move bulk work off the live limits."],
    ],
    correct: "d",
    explanation: "Multi-tenant fairness has to be enforced where requests are admitted. Limits are set at the organization level, and the Console can set lower limits for each workspace, but keys in one workspace share its limits. Per-tenant quotas in the gateway and an asynchronous path for bulk work isolate tenants.",
  },
  {
    id: "stadium-breakers-q-binding", concept: "budget-spent", objective: "2.2",
    prompt: "A logistics company extracts shipping documents into a 45-field JSON record with claude-sonnet-5-5. At peak its usage dashboard shows requests per minute at 30% of the organization's limit, input tokens per minute at 40% and output tokens per minute at 97%, and 429 rate_limit_error responses appear only at peak. Each response averages 3,400 output tokens, much of it a free-text narrative that no downstream system reads. Which change addresses the binding constraint?",
    options: [
      ["a", "Throttle the client to half the request-per-minute limit so peaks can no longer cross the quota.", "Requests sit at 30% already; throttling slows everything while each response still writes 3,400 output tokens."],
      ["b", "Drop the unread narrative from the schema and test a lower effort setting against the extraction evals.", "Output tokens per minute is the saturated limit, so fewer output tokens per document raises throughput; evals guard quality."],
      ["c", "Cache the system prompt and field definitions so repeated input stops counting against the input limit.", "Cache reads don't count toward input tokens per minute, but input is at 40%; output is the saturated limit."],
      ["d", "Spread the traffic over several new API keys so each key brings its own share of the rate limit.", "Rate limits apply to the organization and workspace, not per key; new keys share the same limits."],
    ],
    correct: "b",
    explanation: "Identify which limit actually binds before tuning. Here output tokens per minute are saturated, so the fix reduces output tokens per job; request throttles, input caching and extra keys act on the wrong dimension.",
  },
  {
    id: "stadium-breakers-q-spend-cap", concept: "budget-spent", objective: "2.2",
    prompt: "A city permit portal's assistant calls claude-sonnet-5-5 through the official SDK with default retry settings. On the 27th of the month every request starts failing with HTTP 429 rate_limit_error. Unlike the usual afternoon 429s, these responses carry no retry-after header, and error.details.error_code reads enforced_spend_limit_reached. The SDK's automatic retries fail too. The on-call engineer proposes raising max_retries from 2 to 8 with a longer backoff. What should the team do?",
    options: [
      ["a", "Raise max_retries to 8 and lengthen the backoff, since the SDK already spaces out its attempts on 429s.", "A spend-cap 429 keeps failing until access resumes; more retries only add failed calls."],
      ["b", "Treat it as the monthly spend cap: stop retrying, serve the fallback reply, and request a higher tier.", "The error code says the organization hit its tier's spend cap; no wait clears it, only a higher limit or the new month."],
      ["c", "Wait 60 seconds before each retry, the usual interval when a 429 arrives without a retry-after header.", "There is no such default; this 429 fails however long each wait is."],
      ["d", "Move all traffic to claude-haiku-5-5 until the 429s stop, since its rate limit is separate from Sonnet's.", "Rate limits are per model, but the spend cap is the organization's, so every model is stopped."],
    ],
    correct: "b",
    explanation: "Not every 429 is a moment's wait. A spend-cap 429 has no retry-after and fails until access resumes, so stop retrying, degrade, and raise the limit. Rate limits are per model; the spend cap covers the whole organization.",
  },
  {
    id: "stadium-breakers-q-fallback", concept: "declined", objective: "2.1",
    prompt: "A travel company's support assistant runs on claude-sonnet-5-5 with server-side fallback turned on. Company policy says a person reviews any declined request that no model ends up answering. In one day's traces, a penetration-testing customer's question about their own VPN logs was declined in the cyber category and came back answered by claude-sonnet-5. A traveller asking how to get a prohibited item through airport screening was declined in the general_harms category and still ends with stop_reason refusal. The current handler resends every refusal to the same model three times. What should the handler do?",
    options: [
      ["a", "Drop the resend loop: keep answers fallback recovered, and send standing declines to trust and safety.", "Fallback already recovered the cyber decline; the general_harms one stands under Anthropic's routing, and policy names its queue."],
      ["b", "Keep the three resends for declines that still stand, since the same model may decide differently on a later try.", "Re-sending a refused request to the same model usually earns another refusal."],
      ["c", "Turn off server-side fallback so that every decline stays on one model and goes through the same three resends.", "That throws away the answers fallback recovers for the categories it retries, and keeps a loop that rarely helps."],
      ["d", "Route declines that still stand to claude-haiku-5-5 with the SDK's refusal-fallback middleware, so the traveller gets an answer.", "Client-side fallback is supported, but Anthropic's routing has no recommended fallback for general_harms on Sonnet 5.5, and policy sends those declines to trust and safety."],
    ],
    correct: "a",
    explanation: "Server-side fallback re-runs some declines on another model (cyber and frontier_llm on Sonnet 5.5) and leaves others standing (bio, reasoning_extraction, general_harms). Use what it recovers, never loop on the same model, and send standing declines down the human path policy names.",
  },
  {
    id: "stadium-breakers-q-parity", concept: "bad-request", objective: "2.1",
    prompt: "An insurer's claims assistant runs claude-sonnet-5-5 on the Claude API with server-side fallback turned on, and accepts damage photos up to 6 MB each. For resilience the team adds Amazon Bedrock as a failover target and sends identical requests there when the Claude API is unavailable. In a failover drill, photo claims that pass on the Claude API come back 400 invalid_request_error on Bedrock, and some declines that fallback answered on the Claude API now end in stop_reason refusal. What should the team change?",
    options: [
      ["a", "Send the server-side fallback beta header on Bedrock too, and retry the 400s with exponential backoff and jitter.", "Server-side fallback is in beta only on the Claude API and Google's Anthropic-managed platform, and a 400 repeats until the request changes."],
      ["b", "Fail over to claude-haiku-5-5 on Bedrock instead, since its separate rate limit leaves more room during an outage.", "Rate-limit room fixes neither Bedrock's 5 MB image limit nor the missing fallback; Haiku 5.5 has no server-side fallback anywhere."],
      ["c", "Check parity first: fit photos to Bedrock's 5 MB encoded limit and add the SDK's refusal fallback there.", "Bedrock allows 5 MB per image, base64-encoded (a 6 MB photo is about 8 MB encoded), and has no server-side fallback; the SDK middleware works on any platform."],
      ["d", "Keep requests identical on both platforms, since the same model gives the same features and limits wherever it runs.", "Features and limits differ by platform: Bedrock's per-image limit is 5 MB, and server-side fallback isn't offered there."],
    ],
    correct: "c",
    explanation: "Cross-platform fallback has to respect per-platform feature parity. Check each platform's limits and features before failing over to it: the image size it accepts, and whether refusal fallback runs on the server or must come from your own client.",
  },
];

const fans = ["Maria Lopez", "Jamal Carter", "Erin Walsh", "Tom Becker", "Priya Nair", "Luis Romero", "Kate Dunn", "Ben Okafor",
  "Hana Kim", "Sam Rossi", "Grace Lee", "Will Turner", "Nora Quinn", "Omar Haddad", "June Park", "Ray Diaz"];

/** A day by hand is one inning: each failed question stands for three asked (two answered first time), so the inning's
 *  extra calls are half a call per question asked. A failure past them (budget-spent) comes last, and the calls used before
 *  the day are set so the right moves on the rest spend exactly what was left: the learner's own moves run the count
 *  down to the "0 of" it arrives at, and a wasted retry gets there sooner. */
function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, GuestQuestion>[] {
  const order = shuffle(fans, random);
  const used = new Set<string>();
  const drawn = picks.map(({ concept, returning }) => {
    let pick = Math.floor(random() * 13);
    let item = questionFor(concept, pick);
    for (let tries = 0; used.has(item.id) && tries < 13; tries += 1) item = questionFor(concept, ++pick);
    used.add(item.id);
    return { concept, returning, item };
  });
  // With a failure past the budget in the day, questions whose right move spends nothing come first, so none of them
  // arrives once the count has already run out.
  const extra = (item: GuestQuestion) => effect(item, correctRoute(item)).extra;
  const spentLast = drawn.some(({ concept }) => concept === "budget-spent");
  const rest = drawn.filter(({ concept }) => concept !== "budget-spent");
  const day = [...(spentLast ? [...rest.filter(({ item }) => !extra(item)), ...rest.filter(({ item }) => extra(item))] : rest),
    ...drawn.filter(({ concept }) => concept === "budget-spent")];
  const of = allowanceOf(3 * day.length);
  const before = spentLast ? Math.max(0, of - rest.reduce((sum, { item }) => sum + extra(item), 0)) : 0;
  return day.map(({ concept, returning, item }, index) => {
    const placed: GuestQuestion = { ...item, used: before, of, ...(item.budget ? { budget: { ...item.budget, spent: of, of } } : {}) };
    return { id: `sb${number}-t${index + 1}`, concept, returning, customer: order[index % order.length], line: placed.ask, kind: "single" as const, items: [placed] };
  });
}

export const content: ShiftContent<Concept, GuestQuestion> = {
  concepts: ["rate-limit", "server-error", "cut-off", "bad-request", "declined", "long-thread", "overload-once", "overload", "budget-spent", "no-call"],
  // Day one: one item where waiting is right, one where retrying is, one where neither helps.
  // Day one also has the two stopped answers, so the panel's context-window page isn't the first time you meet one.
  unlockOrder: [["rate-limit", "server-error", "cut-off", "long-thread"], ["bad-request", "declined"], ["overload-once", "overload", "budget-spent"], ["no-call"]],
  easy: "rate-limit",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3: a day played in order ---------------------------------------------------------------------------

/** One question of a day: its kind and seed, the fan, the part of the game it arrives in and the inning whose extra calls
 *  it spends. `probe` closes the breaker after it (the probe finds Sonnet answering). */
export type DayEntry = { kind: Concept; pick: number; name: string; at: string; window: number; probe?: boolean; ramp?: boolean };
/** A day: its questions in order, each inning's questions asked (including those answered first time, which never reach
 *  the panel) and the first number for its ids. */
export type DayPlan = { entries: readonly DayEntry[]; windows: Readonly<Record<number, { asked: number; firstTime: number }>>; firstId: number; streakBefore: number };
/** One question as a wiring meets it: the question as it arrived (a 429 or 500 past the inning's extra calls arrives as
 *  budget-spent), the route it took, what it cost, and the panel's state around it. */
export type Resolved = {
  customer: DayCustomer<GuestQuestion>;
  route: Route;
  effect: Effect;
  /** Extra calls the inning had spent before this one, and its allowance. */
  spent: number;
  allowance: number;
  /** The breaker opened on this question, or closed after it. */
  opened: boolean;
  closed: boolean;
};

/** A day played in order on a wiring (`routeOf`): the breaker opens on the first overload routed to it and closes when a
 *  probe gets an answer, and each inning's extra calls are counted, so a 429 or 500 that arrives once they are spent is a
 *  budget-spent question. Every move costs what it really spent, so a wasteful wiring meets the budget sooner. */
export function resolveDay(plan: DayPlan, routeOf: (question: GuestQuestion) => Route): Resolved[] {
  const spent: Record<number, number> = {};
  let open = false;
  let streak = plan.streakBefore;
  return plan.entries.map((entry, index) => {
    const window = plan.windows[entry.window];
    const allowance = allowanceOf(window.asked);
    const before = spent[entry.window] ?? 0;
    if (entry.kind === "overload") streak += 1;
    let question = questionFor(entry.kind, entry.pick, { id: `G-${plan.firstId + index}`, streak, used: before, of: allowance });
    question = { ...question, at: entry.at, window: entry.window, ...(entry.ramp ? { ramp: true } : {}) };
    if ((question.kind === "rate-limit" || question.kind === "server-error") && before >= allowance) question = spentBudget(question, before, allowance);
    const route = routeOf(question);
    let opened = false;
    if (question.kind === "overload" && route === "breaker") {
      if (open) question = { ...question, alreadyOpen: true };
      else { open = true; opened = true; }
    }
    const done = effect(question, route);
    spent[entry.window] = before + done.extra;
    const closed = !!entry.probe && open;
    if (entry.probe) open = false;
    return { customer: { name: entry.name, line: question.ask, item: question }, route, effect: done, spent: before, allowance, opened, closed };
  });
}

const fansOfTheDay = ["Maria Lopez", "Jamal Carter", "Erin Walsh", "Tom Becker", "Priya Nair", "Luis Romero", "Kate Dunn", "Ben Okafor",
  "Hana Kim", "Sam Rossi", "Grace Lee", "Will Turner", "Nora Quinn", "Omar Haddad", "June Park", "Ray Diaz", "Ada Brooks",
  "Cole Fischer", "Dina Patel", "Eli Morgan", "Fay Chen", "Gus Romano", "Iris Novak", "Jack Moreno", "Lena Ward", "Max Ortiz",
  "Nia Bell", "Otto Grant", "Paula Ruiz", "Quinn Lowe", "Rosa Vega", "Seth Adams", "Tara Hughes", "Uma Reddy"];

/** Saturday's first inning: the eleven of eighteen questions that failed on their first call (the other seven were
 *  answered). Handled right, the first ten spend the inning's nine extra calls, so the last 500 arrives past the retry
 *  budget: a panel that caps retries per question, or not at all, is caught on a normal inning too. */
export const saturday: DayPlan = {
  firstId: 401, streakBefore: 0,
  windows: { 1: { asked: 18, firstTime: 7 } },
  entries: ([["rate-limit", 0], ["long-thread", 0], ["cut-off", 0], ["server-error", 0], ["declined", 0], ["rate-limit", 1], ["bad-request", 0], ["cut-off", 1],
    ["server-error", 2], ["rate-limit", 2], ["server-error", 3]] as const)
    .map(([kind, pick], index) => ({ kind, pick, name: fansOfTheDay[index], at: "First inning", window: 1 })),
};
/** Saturday's questions answered on the first call (they never reach the panel, but they count on the meter). */
export const normalFirstTime = saturday.windows[1].firstTime;

const overloaded = "Innings 1-5 · Sonnet overloaded";
const recovered = "Innings 6-7 · Sonnet back";
const stretch = "Seventh-inning stretch";
/** Sunday, game two of the doubleheader. Sonnet's requests have come back overloaded since the end of game one (two in a
 *  row then, so game two's first is the third); the overload ends after innings 1-5, when a probe gets an answer. Then
 *  Sonnet is back, and the seventh-inning stretch brings twenty questions in two minutes (five answered first time) with
 *  ramp-limit 429s, spending the inning's ten extra calls, and one 500 that says not to retry. Thirty questions reach the
 *  panel (four of the stretch's are answered first time). */
export const gameTwo: DayPlan = {
  firstId: 601, streakBefore: 2,
  windows: { 1: { asked: 14, firstTime: 0 }, 2: { asked: 20, firstTime: 4 } },
  entries: ([
    ...Array.from({ length: 9 }, (_, pick) => ["overload", pick, overloaded, 1] as const),
    ["cut-off", 2, recovered, 1], ["overload-once", 0, recovered, 1], ["declined", 1, recovered, 1], ["server-error", 1, recovered, 1], ["bad-request", 1, recovered, 1],
    ["long-thread", 1, stretch, 2], ["no-call", 1, stretch, 2], ["rate-limit", 2, stretch, 2], ["cut-off", 3, stretch, 2], ["rate-limit", 0, stretch, 2], ["server-error", 0, stretch, 2],
    ["declined", 0, stretch, 2], ["rate-limit", 3, stretch, 2], ["rate-limit", 1, stretch, 2], ["server-error", 2, stretch, 2], ["rate-limit", 2, stretch, 2],
    ["declined", 2, stretch, 2], ["rate-limit", 0, stretch, 2], ["server-error", 1, stretch, 2], ["rate-limit", 3, stretch, 2], ["rate-limit", 1, stretch, 2],
  ] as const).map(([kind, pick, at, window], index) => ({
    kind, pick, at, window, name: fansOfTheDay[index], ...(index === 8 ? { probe: true } : {}), ...(at === stretch && kind === "rate-limit" ? { ramp: true } : {}),
  })),
};

const customersOf = (plan: DayPlan) => resolveDay(plan, correctRoute).map(({ customer }) => customer);
/** The days as a sound wiring meets them (the kit's checks judge a day by kind; the panel replays the plan on any wiring). */
function normal(): DayCustomer<GuestQuestion>[] { return customersOf(saturday); }
function big(): DayCustomer<GuestQuestion>[] { return customersOf(gameTwo); }

export function cardLines(question: GuestQuestion): readonly (readonly [string, string])[] {
  const lines: (readonly [string, string])[] = [["Model", question.model], ["Came back", question.response]];
  if (question.retryAfter && question.kind !== "budget-spent") lines.push(["retry-after", `${question.retryAfter}`]);
  if (question.needs) lines.push(["Output", `stopped at 1,024 tokens (max_tokens 1024); the full answer needs about ${show(question.needs)}`]);
  if (question.months) lines.push(["Thread", `one chat thread, ${question.months} months long`]);
  if (question.photo) lines.push(["Attachment", `${question.photo.what}, ${question.photo.mb} MB`]);
  if (question.streak) lines.push(["Before this", question.streak > 1 ? `${question.streak - 1} overloaded responses in a row from ${primary}` : "no overloads"]);
  if (question.kind === "declined") lines.push(["Category", "stop_details.category: general_harms"], ["Fallback", "none recommended by Anthropic for this category"]);
  if (question.budget) lines.push(["Extra calls", `${question.budget.spent} of ${question.budget.of} spent this inning`]);
  if (question.noCall?.failure === "429") lines.push(["error_code", "enforced_spend_limit_reached (no retry-after)"]);
  if (question.noCall?.failure === "500") lines.push(["x-should-retry", "false"]);
  if (question.noCall?.failure === "400") lines.push(["Message", "usage reached the workspace spend limit we set"]);
  return lines;
}

export const operationsNote: ContextPaper = { title: "Game-day operations note · Alex Rivera", tag: "policy", trusted: true,
  text: "Ticketing's sales assistant runs on claude-sonnet-5-5 in our organization too, so its traffic shares that limit. For game day we agreed a call budget with ticketing: our assistant averages at most 1.5 model calls per fan question, on any model, with at most half an extra call per question each inning. Our wrapper turns the SDK's own retries off (max_retries 0), so every failure lands on this panel, and our game-day workspace has a spend limit Dev set. claude-haiku-5-5 is the approved backup model. A decline in a category Anthropic recommends no fallback for goes to the guest-safety desk. Fans never see an error page." };

/** The circuit a kind of failure comes in on (the older panel's words). */
export function circuitName(kind: Concept): string {
  switch (kind) {
    case "rate-limit": return "429";
    case "server-error": return "500";
    case "overload-once": case "overload": return "529";
    case "bad-request": return "400";
    case "cut-off": return "max_tokens";
    case "declined": return "refusal";
    case "long-thread": return "context window";
    case "budget-spent": case "no-call": return "retry budget";
  }
}

export const stadiumBreakers: MissionPack<Concept, GuestQuestion, Route, Concept> = {
  id: "stadium-breakers",
  missionId: "stadium-fallbacks",
  replaces: ["stadium-fallbacks"],
  track: "developer-professional",
  place: "busch-stadium",
  building: "Busch Stadium",
  room: "Guest services control room",
  title: "Repair the game-day fallback policy",
  objectives: ["2.1", "2.2"],
  // Alex explains declines (her safety desk); Dev explains everything that comes back from the API.
  people: { brief: alex, summary: alex, why: (concept) => concept === "declined" ? alex : dev, setup: dev, bigDay: alex },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (question) => ({ heading: `${question.id}: a fan's question that failed`, lines: cardLines(question), quote: question.ask }),
  context: (ticket) => {
    const question = ticket.items[0];
    const papers: ContextPaper[] = [operationsNote];
    if (question.kind === "overload" || question.kind === "overload-once") papers.push({ title: "Platform status · Dev Okafor", tag: "live", trusted: true,
      text: "claude-haiku-5-5 is answering normally." });
    return papers;
  },
  copy: {
    person: "Fan",
    routesLabel: "Your answer",
    itemsLabel: "Failed questions",
    howto: "Read what came back from Claude, then decide what the question gets next.",
    done: "That's today's failed questions handled. More fans tomorrow.",
    back: "Back to the panel room",
    first: "Saturday's first inning went badly: error pages, routes cut off mid-sentence, and more than three calls per question, far past the call budget we agreed with ticketing. Each question that fails lands on this panel. You decide what it gets next.",
    clean: (mission) => `Mission ${mission}. Yesterday every failed question was handled right. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday guest services spent ${minutes} minutes sorting out fans we handled wrong. Some of them are back.`,
    unlock: {
      "bad-request": "New today: a photo the API turned down, and a question Sonnet declined.",
      "overload-once": "New today: Sonnet's overloads, one at a time or in a run, and an inning whose extra calls run out.",
      "no-call": "New today: failures that look like the usual ones, until you read what came with them.",
    },
    closingClean: "Every failed question got what it needed, inside the call budget. That's the panel working.",
    closingSome: (minutes) => `The fans we handled wrong cost guest services ${minutes} minutes of sorting out. Tomorrow will tell us if it stuck.`,
    stakeLabel: "Error pages fans saw",
  },
  rules: {
    intro: "You've handled each failure by hand. On game day the panel runs on its own, so it needs your wiring: what each circuit does, when the breaker opens, and the retry budget. Then watch a normal inning.",
    kinds: [
      { id: "rate-limit", label: "429 rate_limit_error", detail: "the response names the seconds to wait", sample: questionFor("rate-limit", 0) },
      { id: "server-error", label: "500 api_error", detail: "a fault inside the API; x-should-retry: true", sample: questionFor("server-error", 0) },
      { id: "overload-once", label: "529 overloaded_error, once", detail: "a single overload from Sonnet", sample: questionFor("overload-once", 0) },
      { id: "overload", label: "529 overloaded_error streak", detail: "Sonnet, three or more times in a row", sample: questionFor("overload", 0) },
      { id: "bad-request", label: "400 invalid_request_error", detail: "the API rejected the request itself (a 31 MB photo)", sample: questionFor("bad-request", 0) },
      { id: "cut-off", label: "stop_reason max_tokens", detail: "the answer stopped at our 1,024-token cap", sample: questionFor("cut-off", 0) },
      { id: "declined", label: "stop_reason refusal", detail: "Sonnet declined the question (general_harms)", sample: questionFor("declined", 0) },
      { id: "long-thread", label: "model_context_window_exceeded", detail: "a season holder's thread and the answer filled the window", sample: questionFor("long-thread", 0) },
      { id: "budget-spent", label: "A 429 or 500, extra calls spent", detail: "the inning's extra calls are used up", sample: questionFor("budget-spent", 0) },
      { id: "no-call", label: "A failure no call will fix", detail: "a spend-cap 429, x-should-retry: false, or a spend-limit 400", sample: questionFor("no-call", 0) },
    ],
    kindOf: (question) => question.kind,
  },
  day: {
    name: "Doubleheader",
    kind: "Rush",
    brief: "Sunday, game two of the doubleheader. Sonnet's requests have been coming back overloaded since the end of game one, and the seventh-inning stretch brings twenty questions in two minutes. Thirty-four questions in all: the assistant may make 51 calls, and the safety desk can give 12 minutes. The panel runs on your wiring.",
    limits: { staffMinutes: 12, spendCents: 51 * callCents },
    routeMinutes: { safety: 3 },
    personCents: callCents,
    routeCents: {},
    handoffRoutes: ["safety"],
    allGoal: "Every failed question got the handling it needed",
    stakeGoal: "No fan saw an error page",
    normal,
    big,
    held: "Game two held. Every fan got an answer, the safety desk, or a clear 'we're busy', and we stayed inside the budget we agreed with ticketing. The panel stays wired this way.",
    missed: "We didn't hold it. Each question below names the circuit that sent it the wrong way. Rewire that one and play game two again.",
    replacedName: "The deployed policy (retry ×4, then claude-haiku-5-5)",
  },
  scene: { stake: "error-pages", shape: "breakers" },
  guide: {
    hand: {
      name: "The panel room",
      goal: "Decide what each failed fan question gets next, so no fan sees an error page and we stay inside 1.5 calls per question.",
      talk: [
        { line: "Saturday's first inning went badly. Fans got error pages and directions cut off mid-sentence, and we made more than three model calls per question. We agreed a call budget with ticketing, and we went far past it.", reply: "Where do I come in?" },
        { line: "Every question that fails lands on this panel, named for what came back. You decide what it gets next. Good means no fan sees an error page, and we stay inside 1.5 calls per question.", reply: "Open the panel" },
      ],
      steps: [
        "Read what came back from Claude: the big line, and the two facts under it. More details has the fan's words and the operations note.",
        "Pick what the question gets next. Each answer says what it costs in calls.",
        "Read the result, and watch the dial in the room: the needle is calls per question against the 1.5 line.",
      ],
    },
    setup: {
      name: "The panel",
      goal: "Wire the standing panel one circuit at a time, then play a normal inning with every failed question handled right.",
      talk: [
        { line: "On game day nobody stands at this panel. Whatever you wire here is what every failed question gets, all afternoon, while we're busy with the crowd.", reply: "So I wire what I did?" },
        { line: "One page per circuit, same answers as by hand. The overload page also says when the breaker opens, and the last page sets the retry budget: what a failure gets once the inning's extra calls are spent.", reply: "Then what?" },
        { line: "Then we play a normal Saturday inning on your wiring. If a question goes the wrong way, you'll see which circuit sent it there, and you rewire that page.", reply: "Show me the panel" },
      ],
      steps: [
        "Each page is one circuit. Pick what its failures get; the old policy is marked.",
        "On the overload page, also pick how many overloads in a row open the breaker.",
        "On the last page, pick what a failure gets once the inning's extra calls are spent.",
        "Play a normal inning. If a question goes wrong, change the page it names and play again.",
      ],
    },
    bigDay: {
      name: "Doubleheader",
      goal: "Play game two of Sunday's doubleheader on your wiring and meet every goal under “To hold game two”.",
      talk: [
        { line: "Sunday, game two. Sonnet's requests have been coming back overloaded since the end of game one, and the seventh-inning stretch brings twenty questions in two minutes. Nobody touches the panel: it runs on your wiring.", reply: "What does holding it look like?" },
        { line: "No fan sees an error page, every failed question gets what it needed, the safety desk gives twelve minutes at most, and we stay inside 51 model calls. We'll play the old policy on the same game so you can compare.", reply: "Play game two" },
      ],
      steps: [
        "Read the goals under “To hold game two”.",
        "Guess which limit your panel will come closest to; that starts the game.",
        "Watch the dial and the backup sign while the game plays.",
        "If a goal is missed, change the page a question names and play again.",
      ],
    },
  },
};
