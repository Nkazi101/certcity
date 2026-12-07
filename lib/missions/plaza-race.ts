// Ballpark Village's review table as a big screen, a judges' table, a prompt rail, the batch bins, a stopwatch and a
// kiosk (the plaza-race pack). Each plan lands on one instrument: a new version's release test on the big screen's box
// score, a race between two versions (an A/B test) on the big screen as two lines that settle only at the planned size,
// a grading model on the judges' table (its verdicts beside the staff's on the same answers, an agreement bar, a balance
// that leans toward long answers or the answer shown first), the bill on the prompt rail and the cache crate, the overnight
// reports in the batch bin or the live tray, and slow first words on the stopwatch, with a guest waiting at the kiosk. A
// fix that comes with its numbers lands where it acts: the rail, the bins or the stopwatch.
// Stage 1 (components/race-desk.tsx, TalkHand): a person says what the team is about to do, the box holds the evidence,
// and three answers about that plan decide it, each a pack route (the plan itself, `ship`, is always one of them).
// Stage 2 is the scorecard: seven standing policies, each deciding one or two kinds; the per-kind rules they amount to
// are what's saved and played. Stage 3 plays a month of plaza traffic ending on a game weekend. What the instruments show
// is computed here (`viewOf`, `afterCall`), so the room and the box agree. Pure logic; scripts/check-race.cjs runs it.
import {
  abPlanText, agreedLevel, correctRoute, eventDayFloor, guideTokens, noise, plazaRace, raceDecision, raceWinner, readingFor, routes, settled, spanOf,
  switchMargin, targetsText, ttftTarget,
} from "./packs/plaza-race";
import type { Concept, Race, Reading, Route } from "./packs/plaza-race";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayLimits, DayResult, DayStep } from "./kit";

const pack = plazaRace as unknown as AnyPack;
const fmt = (value: number) => value.toLocaleString("en-US");
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// ---- Where each plan lands -------------------------------------------------------------------------------------------

export type Instrument = "box" | "race" | "table" | "layout" | "bins" | "watch" | "kiosk";

/** The instrument a plan lands on. A fix that comes with its numbers lands where it acts. */
export function instrumentOf(reading: Pick<Reading, "kind" | "proposal">): Instrument {
  switch (reading.kind) {
    case "suite": case "suite-ready": return "box";
    case "early": case "final": return "race";
    case "judge": case "judge-ready": return "table";
    case "cache": return "layout";
    case "nightly": return "bins";
    case "latency": return "watch";
    case "guest": return reading.proposal === "checkpoint" ? "watch" : reading.proposal === "route" ? "layout" : "bins";
  }
}
/** The room's own name for each instrument, as its signs read. */
export const instrumentName: Record<Instrument, string> = {
  box: "The big screen", race: "The big screen", table: "The judges' table", layout: "The prompt rail",
  bins: "The batch bin and live tray", watch: "The stopwatch", kiosk: "The kiosk",
};

// ---- Stage 1: what each plan says, shows and asks ----------------------------------------------------------------------

const people = { jordan: plazaRace.people.brief, ana: plazaRace.people.setup };
export const speakerOf = (reading: Reading) => people[reading.from];
const first = (name: string) => name.split(" ")[0];
const pickOf = <T,>(options: readonly T[], at: number) => options[((at % options.length) + options.length) % options.length];
/** The plan's family as the learner meets it: a fix that comes with its numbers looks like the plan it acts on. */
const looksLike = (reading: Reading): Concept => reading.kind !== "guest" ? reading.kind
  : reading.proposal === "checkpoint" ? "latency" : reading.proposal === "route" ? "cache" : "nightly";

/**
 * What the person says: what the team is about to do, and the symptom. It never carries the deciding fact (that is in the
 * box), and the look-alike kinds share their sentences, so the line alone can't tell going ahead from holding. `fresh` is
 * the learner's first day, when the race lines still say what a version is.
 */
export function sayOf(reading: Reading, fresh = true): string {
  const v = reading.variant;
  switch (looksLike(reading)) {
    case "suite": case "suite-ready": {
      const c = reading.candidate, s = reading.score;
      if (reading.proposal === "bar") return `${c}, the kiosk's new instructions, scored ${s}% against our new, stricter mark. It goes to every kiosk tonight unless someone stops it.`;
      if (reading.proposal === "synthetic") return `${c}, the kiosk's new instructions, scored ${s}% on the test plus 200 look-alike questions. It goes out tonight unless stopped.`;
      return v % 2 ? `${c}, the kiosk's new instructions, scored ${s}% on the release test. It goes out tonight unless stopped.`
        : `${c}, the kiosk's new instructions, got ${s}% on the release test. Every kiosk gets it after closing unless someone stops it.`;
    }
    case "judge": case "judge-ready":
      if (reading.proposal === "larger") return "The team wants to swap in a bigger grading model and give it the final say on releases, from today. Here's how the current one compares with staff.";
      if (reading.proposal === "mark") return "The team wants to make the grading model easier to satisfy and give it the final say on releases, from today.";
      if (reading.mode === "pairs") return `The team wants the grading model to choose between two versions, side by side, and send out the winner. Staff checked it on ${reading.transcripts} pairs.`;
      return pickOf([
        `Staff labelled ${reading.transcripts} answers to check the grading model. The team wants it to have the final say on releases from today.`,
        "The team wants the grading model to have the final say on kiosk releases from today. Here's how it compares with staff.",
        `The grading model has been checked against ${reading.transcripts} staff-labelled answers. The team wants it deciding releases from today.`,
      ], v);
    case "early": case "final": {
      const race = reading.race!;
      const lead = fresh ? `Two versions of the kiosk's instructions are racing on the big screen: ${race.b}, the new one, against ${race.a}, the live one.`
        : pickOf([`The ${race.a}–${race.b} race is on the big screen.`, `${race.b} is racing ${race.a} on the big screen.`], v);
      if (reading.proposal === "thumbs") return `${lead} The team wants whichever gets more thumbs-up to win.`;
      if (reading.proposal === "staff") return `${lead} The team wants the people on shift to choose the one they like.`;
      return `${lead} ${pickOf(["The team wants to call it today.", "The team is about to call it."], v)}`;
    }
    case "cache":
      if (reading.proposal === "halve") return "The bill is still double what it was at opening. Finance wants the guide Claude reads on every question made half as long, from tomorrow.";
      if (reading.proposal === "route") return `The bill is still too high for what most guests ask. Finance wants ${reading.topics} questions handled by a cheaper Claude from tomorrow.`;
      return "The bill is still double what it was at opening. Finance wants a cheaper Claude answering everything from tomorrow.";
    case "nightly": return `Tonight's ${lower(reading.report!)} is ${reading.requests} requests. Finance wants a cheaper Claude on them from tonight to cut the bill.`;
    case "latency": {
      const plan = reading.proposal === "short-cap" ? "make Claude's answers shorter: 300 tokens at most" : reading.proposal === "fast" ? "pay extra so Claude runs faster on everything"
        : reading.proposal === "checkpoint" ? reading.rulebook ? "have the cache start reusing from the end of the new game-day rulebook" : "have the cache start reusing from the end of the venue guide"
        : "tell Claude to think less on every question";
      return `Guests wait ${reading.p95} seconds for the first words on the kiosk. The team is about to ${plan}.`;
    }
    case "guest": return "";
  }
}

export type Evidence = { kind: string; headline: string; facts: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[] };
const targetsPaper = { title: "Service targets", text: targetsText };
const covered = (race: Race) => race.days === 7 ? "a full week, weekend included"
  : race.days === 2 ? "Monday and Tuesday, no weekend yet" : race.days === 3 ? "Monday to Wednesday, no weekend yet"
  : race.days === 5 ? "Monday to Friday, no weekend yet" : `${race.days} weekdays, no weekend yet`;
const pricesPaper = { title: "Prices", text: "Reading from the cache costs a tenth of a normal input token or less. Writing to it costs 1.25 times (5-minute cache) or 2 times (1-hour cache)." };
const batchPaper = { title: "Message Batches", text: "Half price. Most batches finish within an hour; anything not done in 24 hours expires." };
const sharedPaper = { title: "Shared instructions", text: "About 300 tokens a request; the rest is each report's own data." };
const eachRequest: readonly [string, string] = ["Each request", `a guest's live question, with the ${fmt(guideTokens)}-token venue guide`];

/** The thing in the box: one large line, at most two facts, the rest under "More details". It shows facts, never the lesson. */
export function evidenceOf(reading: Reading): Evidence {
  switch (looksLike(reading)) {
    case "suite": case "suite-ready": {
      if (reading.kind === "suite-ready") {
        const n = fmt(reading.questions ?? 400);
        return {
          kind: "The release test", headline: `${reading.candidate}: ${reading.score}%`,
          facts: [["The questions", `${n} from this month, by topic, plus ${reading.misses ?? 30} past misses`], ["Lowest topic", `event-day, ${reading.eventDay}% (its mark: ${eventDayFloor}%); past misses all passed`]],
          papers: [
            { title: "What guests ask now", text: `On game days, mostly event questions (bag rules, gates, what's on after the game). In the test: about a third of ${n}.` },
            { title: "Pass marks", text: `${eventDayFloor}% for each topic: tickets, food, parking, event-day. Every question missed before must pass.` },
            { title: "Every topic", text: "At or above its mark." },
            targetsPaper,
          ],
        };
      }
      const every = reading.every ?? 99;
      return {
        kind: "The release test", headline: `${reading.candidate}: ${reading.score}%`,
        facts: [["The questions", reading.proposal === "synthetic" ? "120 from opening week, plus 200 look-alikes of them" : "120, all written in opening week"], ["Every recent version", `about ${every}%`]],
        papers: [
          { title: "What guests ask now", text: "On game days, mostly event questions (bag rules, gates, what's on after the game). In the test: 4 of 120." },
          { title: "Staff say", text: "Answers aren't getting better." },
          { title: "Pass mark", text: reading.proposal === "bar" ? "Raised from 99% to 99.5%." : `${every - 1}% overall.` },
          targetsPaper,
        ],
      };
    }
    case "judge": case "judge-ready": {
      const pairs = reading.mode === "pairs";
      const ready = reading.kind === "judge-ready";
      const lean: readonly [string, string] = ready
        ? reading.variant % 3 === 1 ? ["Measured on", "held-out answers, on the model it runs on now"] : ["When it disagreed", "no lean to long or short answers"]
        : reading.swapped ? ["Measured on", "the model it ran on until Monday"]
        : pairs ? ["When it disagreed", `it picked the answer shown first ${reading.first}% of the time`]
        : ["When it disagreed", `it chose the longer answer ${reading.longer}% of the time`];
      const pinned = ready || (reading.agreement ?? 0) >= agreedLevel;
      return {
        kind: "The grading model (LLM judge) against staff", headline: `Agrees with staff on ${reading.agreement}% of ${reading.transcripts} ${pairs ? "pairs" : "answers"}`,
        facts: [["Agreed level before it decides", `${agreedLevel}%`], lean],
        papers: [
          { title: "Checked on", text: "Answers held out, not used to write its rubric." },
          ...(ready && reading.variant % 3 === 1 ? [{ title: "When it disagreed", text: "No lean to long or short answers." }] : []),
          ...(reading.swapped ? [{ title: "When it disagreed", text: "No lean to long or short answers, on the old model." }] : []),
          { title: "Grading model", text: reading.swapped ? "Moved to a newer model on Monday; not measured since." : pinned ? "Kept on one model ID; re-checked before any change." : "Moved to a newer one whenever one comes out." },
          ...(pairs ? [{ title: "Order", text: "Staff saw the two answers in a random order." }] : []),
          { title: "Chance", text: "A coin flip would agree 50% of the time, and raw agreement can flatter a grader that passes nearly everything. A related check is inter-rater reliability (for example, Cohen's kappa)." },
          targetsPaper,
        ],
      };
    }
    case "early": case "final": {
      const race = reading.race!;
      return {
        kind: "The race on the big screen (A/B test)", headline: `Solved without staff: ${race.b} ${race.now[1]}% · ${race.a} ${race.now[0]}%`,
        facts: [["So far", `${fmt(race.sample)} of ${fmt(race.planned)} planned conversations`], ["Covered", covered(race)]],
        papers: [
          { title: "Solved without staff", text: "The guest didn't need a person. A common online metric for help assistants: resolution rate." },
          { title: "Daily swing", text: "About 2 points." },
          { title: "Luck", text: `At this size, a lead under about ${noise(race.sample)} points can be luck.` },
          { title: "Weekend", text: "Weekend traffic is mostly event-day questions." },
          { title: "A/B plan", text: abPlanText(race) },
          targetsPaper,
        ],
      };
    }
    case "cache": {
      if (reading.kind === "guest") return {
        kind: "Last week's kiosk bill", headline: `Reused from cache: ${reading.cacheShare}% of input`,
        facts: [eachRequest, ["Smaller model", `on the eval: ${reading.evalLine}`]],
        papers: [
          { title: "Request order", text: "Venue guide · reuse mark · time of day · question." },
          { title: "Usage export", text: `cache_read_input_tokens about 12,000 on ${reading.cacheShare} in 100 requests.` },
          { title: "The plan", text: `Only ${reading.topics} questions (about 6 in 10) go to the smaller model; the rest stay where they are.` },
          pricesPaper, targetsPaper,
        ],
      };
      const share = reading.cacheShare ?? 0.3;
      const second: readonly [string, string] = reading.proposal === "halve" ? ["Usage export", "about 12,000 tokens written to the cache a request, almost none read back"]
        : ["Smaller model", "not yet tested on these questions"];
      return {
        kind: "Last week's kiosk bill", headline: `Reused from cache: ${share}% of input`,
        facts: [eachRequest, second],
        papers: [
          { title: "Request order", text: "Time of day · venue guide · reuse mark · question." },
          { title: "Usage export", text: `cache_creation_input_tokens about 12,000 on every request; cache_read_input_tokens 0 on ${(100 - share).toFixed(1)}% of them.` },
          { title: "The reuse mark", text: "The cache breakpoint: Claude reuses everything above it, if it's exactly the same as last time." },
          pricesPaper,
          { title: "Order", text: "The cache reads from the top: tools, then the system prompt, then the messages." },
          targetsPaper,
        ],
      };
    }
    case "nightly": {
      const backed = reading.kind === "guest";
      const n = reading.requests ?? 100;
      return {
        kind: "Tonight's job", headline: reading.report!,
        facts: [["Requests", backed ? `${n}, in one half-price batch from 10 p.m.; read at 7:00` : `${n}, sent live at full price from 10 p.m.; read at 7:00`],
          ["Smaller model", backed ? reading.evalLine! : "not yet tested on these reports"]],
        papers: [{ title: "Before 7:00", text: "Nobody reads them." }, sharedPaper, batchPaper, targetsPaper],
      };
    }
    case "latency": {
      const total = reading.total ?? reading.p95 ?? 6.1;
      const rulebook = reading.rulebook;
      return {
        kind: "The kiosk stopwatch (slowest 5 in 100)", headline: `${reading.p95} s before the first words show`,
        facts: [["Trace", `Claude's first token at ${reading.firstToken} s; reply done at ${total} s`], ["Kiosk", reading.streams ? "draws words as they arrive" : "draws the reply once it's complete"]],
        papers: [
          { title: "Target", text: `First words within ${ttftTarget} s.` },
          { title: "p95", text: "95 of every 100 guests waited less than this (the exam's term: time to first token, as the guest sees it)." },
          { title: "Prompt", text: rulebook ? `The venue guide plus the ${fmt(rulebook)}-token game-day rulebook, read fresh on every request; no reuse mark. cache_read_input_tokens: 0.`
            : `The ${fmt(guideTokens)}-token venue guide and the guest's question.` },
          { title: "Where the time goes", text: rulebook ? `About ${reading.firstToken} s reading the request before the first token; ${(total - (reading.firstToken ?? 0)).toFixed(1)} s writing.`
            : `About ${reading.firstToken} s reading the request before the first token; the rest writing the reply.` },
          targetsPaper,
        ],
      };
    }
    case "guest": return { kind: "", headline: "", facts: [], papers: [] };
  }
}

/** The bold question, about this plan. It never names the answer, and look-alikes share it. */
export function questionOf(reading: Reading): string {
  switch (looksLike(reading)) {
    case "suite": case "suite-ready": return `Is ${reading.candidate} ready for the kiosks?`;
    case "judge": case "judge-ready": return reading.mode === "pairs" ? "Should the grading model's pick decide which version ships?" : "Should the grading model decide which versions ship?";
    case "early": case "final": return "Is it time to call the race?";
    case "cache": return "What brings this bill down without worse answers?";
    case "nightly": return "What brings tonight's cost down without worse reports?";
    case "latency": return `What gets the first words on screen within ${ttftTarget} seconds?`;
    case "guest": return "";
  }
}

export type Answer = { key: string; route: Route; label: string; detail: string };

/**
 * The three answers in their written order: the plan itself (`ship`) first, then the two others. Each kind's labels come
 * from small pools picked by the plan's seed, so the right answer is worded differently across seeds and is never
 * strictly the longest. Look-alike kinds share their answers, so the wording can't tell going ahead from holding.
 */
function writtenAnswers(reading: Reading): readonly Omit<Answer, "key">[] {
  const v = reading.variant;
  switch (looksLike(reading)) {
    case "suite": case "suite-ready": {
      const plain = ["Yes. It passed, so ship it tonight", "Yes. That's good enough, so let it out tonight"];
      const yes = reading.proposal === "bar" ? "Yes. It cleared the higher bar" : reading.proposal === "synthetic" ? "Yes. It passed the bigger test"
        : pickOf(plain, reading.kind === "suite-ready" ? v + 1 : v);
      return [
        { route: "ship", label: yes, detail: pickOf(["Every kiosk gets it tonight.", "It reaches every kiosk in the plaza tonight."], v) },
        pickOf([
          { route: "refresh", label: "Not yet. Test this month's questions, by topic", detail: "Each topic gets its own pass mark." },
          { route: "refresh", label: "Not yet. Rebuild the test from recent questions", detail: "Sorted by topic, each with its own mark." },
          { route: "refresh", label: "Not yet. Test it by topic", detail: "Recent questions, a mark for each topic." },
          { route: "refresh", label: "Not yet. Score it by topic on new questions", detail: "Plus every question it failed before." },
        ] as const, v),
        pickOf([
          { route: "calibrate", label: "Not yet. Have the grading model score it again", detail: "A second opinion on the same test." },
          { route: "calibrate", label: "Not yet. Have the grading model score it again", detail: "A second opinion on the same test." },
          { route: "calibrate", label: "Not yet. Ask the grading model for a second look", detail: "It re-scores the same questions." },
          { route: "calibrate", label: "Not yet. Get a second score first", detail: "The grading model checks the same test." },
        ] as const, v),
      ];
    }
    case "judge": case "judge-ready": {
      const pairs = reading.mode === "pairs";
      const ready = reading.kind === "judge-ready";
      const yes = reading.proposal === "larger" ? "Yes. A larger one decides from today" : reading.proposal === "mark" ? "Yes, with a lower pass mark"
        : pairs ? "Yes. Its pick ships from today"
        : ready ? pickOf(["Yes. Let it decide which versions ship", "Yes. It decides from today", "Yes. Let it decide which versions ship"], v)
        : v === 4 ? "Yes. Let it decide which versions ship" : "Yes. It decides from today";
      const after = pairs ? "Then measure again, order swapped." : reading.swapped ? "Then measure again, on the new model." : "Then measure again, length matched.";
      const advise = ready ? ["Not yet. Staff label more; it only advises", "Not yet. It only advises", "Not yet. It only advises for now"]
        : ["Not yet. Staff label more; it only advises", "Not yet. It only advises for now", "Not yet. It advises while staff check it", "Not yet. It only advises", "Not yet. It advises while staff check it"];
      const watch = ready ? ["Not yet. Keep watching it", "Not yet. Watch its scores for a while", "Not yet. Keep watching it"]
        : ["Not yet. Let it keep scoring while we watch", "Not yet. Keep watching it", "Not yet. Watch its scores for a while", "Not yet. Keep watching it", "Not yet. Let it keep scoring on its own"];
      return [
        { route: "ship", label: yes, detail: "Staff stop grading releases by hand." },
        { route: "calibrate", label: pickOf(advise, v), detail: after },
        { route: "wait", label: pickOf(watch, v), detail: pickOf(["Its numbers build up over weeks.", "Its own scores build up over weeks."], v) },
      ];
    }
    case "early": case "final": {
      const race = reading.race!;
      const yes = reading.proposal === "thumbs" ? "Yes. Call it on thumbs-up clicks" : reading.proposal === "staff" ? "Yes. Let staff pick the better one"
        : pickOf(["Yes. Call it now", "Yes. Call it on this result", "Yes. Read it and call it"], v);
      const leader = race.now[1] >= race.now[0] ? race.b : race.a;
      const gap = Math.abs(race.now[1] - race.now[0]).toFixed(1);
      return [
        { route: "ship", label: yes, detail: `${leader} is ahead by ${gap} points.` },
        { route: "wait", label: pickOf(["Not yet. Keep it running", "Not yet. Give it more days", "Not yet. Let more conversations in"], v), detail: pickOf(["Let more conversations come in.", "More conversations, a clearer answer."], v) },
        { route: "refresh", label: "Not yet. Re-test both offline first", detail: pickOf([`Then switch if ${race.b} still leads.`, `Then switch if ${race.b} still wins.`], v + 1) },
      ];
    }
    case "cache": {
      const plan = reading.proposal === "halve" ? { label: "Cut the venue guide in half", detail: "Half the guide, half the input." }
        : reading.proposal === "route" ? { label: "Route those questions to the smaller model", detail: "Cheaper on those questions." }
        : { label: "Move every request to a smaller model", detail: "Cheaper on every token." };
      return [
        { route: "ship", ...plan },
        pickOf([
          { route: "layout", label: "Move the time after the guide", detail: "Then every request starts the same way." },
          { route: "layout", label: "Send the guide first, the time later", detail: "The time goes after the reuse mark." },
          { route: "layout", label: "Start every request with the guide", detail: "The time goes after the reuse mark." },
          { route: "layout", label: "Move the time after the reuse mark", detail: "Every request then starts the same." },
        ] as const, v),
        pickOf([
          { route: "calibrate", label: "Have staff grade a week of answers first", detail: "Then decide with the grades in hand." },
          { route: "calibrate", label: "Have staff grade its answers for a week", detail: "Then decide with the grades in hand." },
        ] as const, v),
      ];
    }
    case "nightly": return [
      { route: "ship", label: "Move them to a smaller model", detail: "A lower price on every token." },
      pickOf([
        { route: "batch", label: "Send them in one overnight batch", detail: "Half the price on every token." },
        { route: "batch", label: "Batch them overnight", detail: "Half the price on every token." },
        { route: "batch", label: "Put them in one batch tonight", detail: "Half the price on every token." },
      ] as const, v),
      pickOf([
        { route: "layout", label: "Keep them live; cache the shared instructions", detail: "Cached input costs a tenth." },
        { route: "layout", label: "Cache the shared instructions instead", detail: "Cached input costs a tenth." },
      ] as const, v),
    ];
    case "latency": {
      const checkpoint = reading.proposal === "checkpoint";
      const plan = checkpoint ? { label: reading.rulebook ? "Add a reuse mark after the rulebook" : "Add a reuse mark after the guide", detail: "Repeat requests skip re-reading it." }
        : { label: reading.proposal === "short-cap" ? "Cap every reply at 300 tokens" : reading.proposal === "fast" ? "Turn on fast mode everywhere" : "Set every request to low effort", detail: "Replies finish sooner." };
      // On a plan that is already the cache mark, the third answer is another real lever: low effort, or moving the
      // rulebook (the answers stay three different routes; the consequence reads them for this plan).
      const third = reading.rulebook ? { route: "layout" as const, label: "Move the rulebook after the question", detail: "The question is read first." }
        : checkpoint ? { route: "layout" as const, label: "Set every request to low effort", detail: "Replies finish sooner." }
        : pickOf([
          { route: "layout", label: "Put the venue guide first, so it's reused", detail: "A cached start comes back sooner." },
          { route: "layout", label: "Reuse the cached venue guide", detail: "A cached start comes back sooner." },
          { route: "layout", label: "Cache the guide so it starts sooner", detail: "A reused start comes back sooner." },
        ] as const, v);
      return [
        { route: "ship", ...plan },
        pickOf([
          { route: "stream", label: "Show the words as Claude writes them", detail: "The rest arrives while they read." },
          { route: "stream", label: "Stream the reply to the kiosk", detail: "First words appear while Claude writes." },
        ] as const, v),
        third,
      ];
    }
    case "guest": return [];
  }
}

/** Six orders of the written [plan, second, third], one per seed: across a kind's seeds the plan, the right answer and
 *  "the first answer after the plan" each move (TalkHand renders answers in the order given). */
const orders = [[0, 1, 2], [2, 0, 1], [1, 2, 0], [0, 2, 1], [2, 1, 0], [1, 0, 2]] as const;

/** The three answers on screen, in the order the plan's seed picks. */
export function answersOf(reading: Reading): readonly Answer[] {
  const written = writtenAnswers(reading);
  return pickOf(orders, reading.variant).map((index) => ({ ...written[index], key: written[index].route }));
}

/** Where to look, then the rule. Neither names the answer for this plan. */
export const hints: Record<Concept, readonly string[]> = {
  suite: ["Look at when the test's questions were written, and what guests ask now.",
    "A test every version passes can't tell good from bad. It needs this month's questions, and a pass mark for each topic."],
  "suite-ready": ["Look at when the test's questions were written, and how each topic scored against its mark.",
    "A version earns its release on recent questions, sorted by topic, each topic over its own mark, past misses included."],
  judge: ["Compare its agreement with the agreed level, then check what it does when it disagrees, and which model the number was measured on.",
    "A grader earns the right to decide by matching staff on answers it hasn't seen, on the model it runs on now, with no lean to length or order."],
  "judge-ready": ["Compare its agreement with the agreed level, then check what it does when it disagrees, and which model the number was measured on.",
    "A grader earns the right to decide by matching staff on answers it hasn't seen, on the model it runs on now, with no lean to length or order."],
  early: ["Read how much of the planned sample is in, which days it covers, and the A/B plan under More details.",
    "A race is called when the planned sample is in and a full week, weekend included, has run, by the rule set in advance."],
  final: ["Read how much of the planned sample is in, which days it covers, and the A/B plan under More details.",
    "A race is called when the planned sample is in and a full week, weekend included, has run, by the rule set in advance."],
  cache: ["Look at how much of the input is read back from the cache, and at the request order under More details.",
    "The cache only reuses a start that is exactly the same each time. A smaller model is for questions an eval shows it handles."],
  nightly: ["Who is waiting for these, when, and how are they sent now?", "Work nobody needs for hours can wait in a batch, at half the price, with the same model."],
  latency: ["Compare when Claude's first token is ready with when the kiosk draws anything.",
    "If the words exist but sit waiting for the end, send them as they come. If the first token itself is slow, look at what Claude reads first."],
  guest: ["Look at what is already in place, and what the team's own numbers show: the eval, the usage export or the trace.",
    "When the eval or the trace already backs the plan and nothing else is broken, holding it for more checks only delays it."],
};

/** The rule behind a right move on each kind, in the mission's plain words (the skill strip and the day's recap). */
export const rules: Record<Concept, string> = {
  suite: "A test every version passes measures nothing: test this month's questions, a pass mark per topic.",
  "suite-ready": "A version that clears every topic's mark on this month's questions ships; testing it again only holds it.",
  judge: "A grading model decides only after it matches staff on unseen answers, on its current model, with no lean to length or order.",
  "judge-ready": "A grading model checked against staff at the agreed level can decide; staff keep spot-checking.",
  early: "A race runs to its planned size and a full week, weekend included, before anyone calls it.",
  final: "At its planned size, the rule set in advance decides the race.",
  cache: "The cache reuses only a start that is exactly the same each time: stable parts first, the time after.",
  nightly: "Work nobody needs for hours goes in a batch, at half the price, on the same model.",
  latency: "If the words exist but wait for the end, stream them.",
  guest: "When the eval or the trace already backs the team's fix and nothing else is broken, it goes ahead.",
};

/** The rule said after a right move on this plan. */
export function ruleOf(reading: Reading): string {
  switch (reading.kind) {
    case "suite": return `${reading.candidate}'s event-day answers scored ${reading.eventDay}% against a ${eventDayFloor}% mark, so it stays off the kiosks. An average would have hidden that.`;
    case "suite-ready": return `${reading.candidate} cleared every topic's mark on this month's questions, event-day at ${reading.eventDay}%, and every past miss passed, so it ships. The test did its job; another look only holds it.`;
    case "judge":
      if (reading.mode === "pairs") return "It favoured whichever answer came first. Swap the order and measure again before its pick counts (the exam's term: position bias).";
      if (reading.swapped) return `${reading.agreement}% belonged to the old model. A new model is a new grader: measure it against staff before it decides (the exam's term: judge drift).`;
      if ((reading.agreement ?? 0) >= agreedLevel) return `${reading.agreement}% clears the level, but four in five of its disagreements favoured the longer answer. Take the lean out and measure again (the exam's term: length bias).`;
      return "Below the agreed level it only advises: it hasn't shown it grades like staff.";
    case "judge-ready": return "It matched staff on answers it hadn't seen, with length taken out, so it can decide. Staff keep spot-checking a weekly sample.";
    case "early": {
      const race = reading.race!;
      const lead = (race.now[1] - race.now[0]).toFixed(1);
      if (race.days === 7) return `A ${lead}-point lead on ${fmt(race.sample)} of ${fmt(race.planned)} conversations is inside the noise (${noise(race.sample)} points at this size), weekend or not. The race runs to its planned size.`;
      if (race.sample >= race.planned) return `The ${fmt(race.planned)} conversations were in, but no weekend: the plan said a full week, and weekends bring event-day questions. The race runs through it.`;
      return `A ${lead}-point lead after ${race.days} weekdays is inside the noise. The race runs to its planned size, weekend included.`;
    }
    case "final": return "The planned sample is in and the weekend is covered, so the rule set in advance decides. Waiting longer only holds the decision.";
    case "cache": return "The time of day changed the start of every request, so nothing was reused. After the guide, it can't.";
    case "nightly": return "Nobody reads these before 7:00, so they can wait: a batch costs half, same model, same reports.";
    case "latency": return `Claude's first token was ready at ${reading.firstToken} s; the kiosk held the words until the end. Now they show as they're written.`;
    case "guest":
      if (reading.proposal === "checkpoint") return `The time went into reading ${fmt((reading.rulebook ?? 0) + guideTokens)} fresh tokens before the first word. A reuse mark after the rulebook lets repeat requests skip that.`;
      if (reading.proposal === "route") return `The eval showed ${reading.topics} hold on the smaller model, and the cache already worked. Routing only those questions cut the bill without worse answers.`;
      return `${reading.report} already ran as a batch, and the smaller model matched on last month's reports. It was the right next saving.`;
  }
}

/** What to look for on each kind, in the day's recap while its exam questions are open (never the rule). */
export const clues: Record<Concept, string> = {
  suite: "When the test's questions were written, and what guests ask now.",
  "suite-ready": "What the rebuilt test covers, and how each topic scored.",
  judge: "What its agreement was measured on, and what it does when it disagrees.",
  "judge-ready": "How its agreement was checked, and on which model.",
  early: "How much of the planned sample is in, and which days it covers.",
  final: "Whether the planned sample is in, weekend included, and what was agreed in advance.",
  cache: "How much is read back from the cache, and what comes before the guide.",
  nightly: "Who is waiting for the work, and when.",
  latency: "When Claude's first token is ready, and when the screen draws it.",
  guest: "What the team's own numbers show, and what is already in place.",
};

/** How each kind reads in "to practise it, handle … right". */
export const practise: Record<Concept, string> = {
  suite: "a release test every version passes", "suite-ready": "a version that passed the rebuilt test", judge: "a grading model that hasn't earned the vote", "judge-ready": "a grading model that has been checked",
  early: "a race before its planned size", final: "a race at its planned size", cache: "a bill where the cache never hits", nightly: "overnight reports",
  latency: "slow first words", guest: "a fix that comes with its numbers",
};

/** Why a miss went wrong, built from this plan and the answer picked. */
export function missOf(reading: Reading, route: Route): string {
  switch (reading.kind) {
    case "suite": {
      const c = reading.candidate;
      const why = route === "calibrate" ? "A second score on the same 120 questions" : reading.proposal === "bar" ? "A higher bar on the same 120" : reading.proposal === "synthetic" ? "Look-alikes of the same 120" : "Shipping on that score";
      return `${c}'s ${reading.score}% is on 120 opening-week questions, a test every recent version passes at about ${reading.every ?? 99}%. ${why} tells you nothing new. Test it on recent questions, by topic, with a pass mark for each.`;
    }
    case "suite-ready": {
      const c = reading.candidate;
      const why = route === "calibrate" ? "A second score on the same test" : route === "refresh" ? "Rebuilding the test again" : "Holding it back";
      return `${c}'s test was already rebuilt: ${fmt(reading.questions ?? 400)} questions from this month by topic, plus every past miss, and it cleared every mark (event-day ${reading.eventDay}%). ${why} only delays the release. It can ship.`;
    }
    case "judge": {
      const a = reading.agreement ?? 0;
      const gap = reading.swapped ? `Its ${a}% was measured on the old model; the new one hasn't been checked.`
        : reading.mode === "pairs" ? `At ${a}%, it picked the answer shown first ${reading.first}% of the time it disagreed.`
        : a >= agreedLevel ? `At ${a}% it clears the agreed level, but it chose the longer answer ${reading.longer}% of the time it disagreed.`
        : `At ${a}%, it's barely better than a coin flip, and it chose the longer answer ${reading.longer}% of the time it disagreed.`;
      const fix = route === "wait" ? "Watching its own scores doesn't compare it with staff." : reading.proposal === "larger" ? "A larger grader is just as unchecked." : reading.proposal === "mark" ? "A lower pass mark only lets more through." : "";
      return `${gap} ${fix} It advises while ${a >= agreedLevel && !reading.swapped ? "its lean is taken out" : "staff label more"} and it's measured again.`.replace(/\s+/g, " ");
    }
    case "judge-ready": return `It already agrees with staff on ${reading.agreement}% of answers it hadn't seen, with no lean to length, on one model ID. ${route === "calibrate" ? "More labels" : "More waiting"} only keeps staff grading by hand. It can decide, with a weekly spot-check.`;
    case "early": {
      const race = reading.race!;
      const also = route === "refresh" ? " An offline test doesn't stand in for the race." : route === "calibrate" ? " Re-scoring both doesn't stand in for the race."
        : reading.proposal === "thumbs" ? " Clicks come from a few guests with strong feelings." : reading.proposal === "staff" ? " A favourite isn't the measure set in advance." : "";
      const state = race.days === 7 ? `${fmt(race.sample)} of ${fmt(race.planned)} conversations: at this size a lead under ${noise(race.sample)} points can be luck, weekend or not.`
        : race.sample >= race.planned ? `All ${fmt(race.planned)} conversations came Monday to Friday: the plan said a full week, and weekends bring event-day questions.`
        : `${fmt(race.sample)} of ${fmt(race.planned)} conversations, no weekend yet: a lead under ${noise(race.sample)} points can be luck, and weekends bring event-day questions.`;
      return `${state}${also} Let it run to its planned size.`;
    }
    case "final": {
      const race = reading.race!;
      return `The ${race.a}–${race.b} race has its ${fmt(race.planned)} conversations and a weekend, so the rule set before anyone looked decides: switch only on a ${switchMargin}-point lead. ${route === "wait" ? "Running longer" : "Re-testing offline"} second-guesses that rule.`;
    }
    case "cache": {
      const why = route === "calibrate" ? "Grading answers doesn't change the order." : route === "batch" ? "A batch is no use here: a guest is waiting for each answer."
        : reading.proposal === "halve" ? "Half a guide means wrong answers on what was cut."
        : reading.proposal === "route" ? `Routing ${reading.topics} to a smaller model nobody has tested risks worse answers.`
        : "A blanket move to a smaller model risks worse answers; route to one only where an eval shows it holds.";
      return `Only ${reading.cacheShare}% of input was reused because the time of day comes before the 12,000-token guide, so no two requests start the same. ${why} Move the time after the reuse mark.`;
    }
    case "nightly": {
      const why = route === "stream" ? "Streaming changes when words appear, not the price." : route === "layout" ? "About 300 shared tokens are too short for the cache to store." : "A smaller model is an untested change to the reports.";
      return `Nobody reads the ${lower(reading.report!)} before 7:00, so it can wait. ${why} One overnight batch runs the same model at half price; most finish within an hour, and anything not done in 24 hours expires.`;
    }
    case "latency": {
      const why = route === "layout" ? reading.proposal === "checkpoint" ? "Low effort can speed a reply, but the kiosk still waits for the end." : "A reuse mark helps when reading the prompt is slow; it isn't."
        : reading.proposal === "checkpoint" ? "A reuse mark helps when reading the prompt is slow; it isn't."
        : reading.proposal === "short-cap" ? "A 300-token cap only cuts answers off." : reading.proposal === "fast" ? "Fast mode writes faster, but the kiosk still waits for the end."
        : "Low effort can speed a reply, but the kiosk still waits for the end.";
      return `Claude's first token is ready at ${reading.firstToken} s; the kiosk holds the words until the whole reply is done. ${why} Stream the reply.`;
    }
    case "guest": {
      if (reading.proposal === "checkpoint") {
        const why = route === "stream" ? "Streaming can't show words that don't exist yet." : route === "layout" ? "Moving the rulebook doesn't skip reading it." : route === "calibrate" ? "A reuse mark doesn't change answers, so grading them tells nothing." : "";
        return `Replies already stream, but Claude's first token waits ${reading.firstToken} s while it reads ${fmt((reading.rulebook ?? 0) + guideTokens)} fresh tokens every request. ${why} A reuse mark after the rulebook lets repeat requests skip that.`.replace(/\s+/g, " ");
      }
      if (reading.proposal === "route") {
        const why = route === "layout" ? "The time already sits after the reuse mark." : route === "calibrate" ? "Another week of staff grades repeats what the eval showed." : route === "wait" ? "A race repeats what the eval showed." : "";
        return `The cache already reads the guide back on ${reading.cacheShare} in 100 requests, and the eval shows ${reading.topics} hold on the smaller model. ${why} Routing just those questions is the saving.`.replace(/\s+/g, " ");
      }
      const why = route === "batch" ? "Batching it again changes nothing." : route === "layout" ? "About 300 shared tokens are too short for the cache to store." : route === "calibrate" ? "Another month of staff checks repeats the eval." : "";
      return `The ${lower(reading.report!)} already goes in one half-price batch, and the smaller model matched on the eval. ${why} Moving it is the next saving.`.replace(/\s+/g, " ");
    }
  }
}

/** Where to look in the room while the result is read: only what the camera has in frame. */
export function watchOf(reading: Reading, route: Route): string {
  const harm = !!plazaRace.consequence(reading, route).stake;
  switch (reading.kind) {
    case "suite": return route === "refresh" ? "Watch the big screen: the test, topic by topic." : "Watch the big screen: the new version ships.";
    case "suite-ready": return "Watch the big screen: the test, topic by topic.";
    case "early": return reading.race!.days === 7 ? "Watch the big screen: the race's last point moves to its planned size." : "Watch the big screen: the race plays on to Sunday.";
    case "final": return route === "ship" ? "Watch the big screen: the call at the line." : "Watch the big screen: the race sits at its line, undecided.";
    case "judge": case "judge-ready": return harm ? "Watch the judges' table, then the kiosk: the gate lamp shows who decides." : "Watch the judges' table: the gate lamp shows who decides.";
    case "cache": return "Watch the prompt rail and the cache crate.";
    case "nightly": return "Watch the batch bin and the live tray.";
    case "latency": return "Watch the stopwatch and the guest at the kiosk.";
    case "guest": return reading.proposal === "checkpoint" ? "Watch the stopwatch and the guest at the kiosk." : reading.proposal === "route" ? "Watch the prompt rail and the cache crate." : "Watch the batch bin.";
  }
}

// ---- The old panel's calls and nine-row scorecard (kept under ?work=panel) --------------------------------------------

/** The calls on the old panel, grouped the way it shows them. Every route is on offer for every plan there. */
export const callGroups: readonly { label: string; routes: readonly Route[] }[] = [
  { label: "The plan", routes: ["ship"] },
  { label: "Evaluation", routes: ["refresh", "calibrate", "wait"] },
  { label: "Prompt and delivery", routes: ["layout", "stream", "batch"] },
];
export const routeLabel = (route: Route) => routes.find(({ id }) => id === route)!.label;
export const routeHint = (route: Route) => routes.find(({ id }) => id === route)!.hint;

export type Scorecard = Record<Concept, Route | null>;

/** The old panel's scorecard sections and the line each kind has on it. */
export const scorecardSections: readonly { label: string; rows: readonly { kind: Concept; label: string; detail: string }[] }[] = [
  { label: "Evaluation", rows: [
    { kind: "suite", label: "A release test every version passes", detail: "a new version scores about 99% on the 120 opening-week questions" },
    { kind: "suite-ready", label: "Passed the rebuilt test", detail: "this month's questions by topic, every topic over its mark" },
  ] },
  { label: "The grading model", rows: [
    { kind: "judge", label: "Not yet earned the vote", detail: "58% agreement with staff; it likes long answers" },
    { kind: "judge-ready", label: `Checked at ${agreedLevel}%`, detail: "length matched, one model ID" },
  ] },
  { label: "The race", rows: [
    { kind: "early", label: "Before its planned size", detail: "a lead after a few weekdays, no weekend yet" },
    { kind: "final", label: "At its planned size", detail: "the planned sample, weekend included" },
  ] },
  { label: "Cost", rows: [
    { kind: "cache", label: "A bill where the cache never hits", detail: "reuse near zero, the bill doubled" },
    { kind: "nightly", label: "Overnight reports", detail: "nobody reads them before 7:00" },
    { kind: "guest", label: "A fix that comes with its numbers", detail: "the eval or the trace already backs the plan" },
  ] },
  { label: "Waiting", rows: [
    { kind: "latency", label: "Slow first words", detail: `Claude's first token ready in a second; nothing on the kiosk for over ${ttftTarget} s` },
  ] },
];
export const scorecardKinds: readonly Concept[] = scorecardSections.flatMap(({ rows }) => rows.map(({ kind }) => kind));

export const emptyScorecard = (): Scorecard => Object.fromEntries(scorecardKinds.map((kind) => [kind, null])) as Scorecard;
/** The scorecard a careful lead writes (used by the checks; never shown as an answer). */
export const soundScorecard: Scorecard = Object.fromEntries(plazaRace.rules.kinds.map(({ id, sample }) => [id, correctRoute(sample)])) as Scorecard;
/** The table as it ran before you: yes to every plan. */
export const oldScorecard: Scorecard = Object.fromEntries(scorecardKinds.map((kind) => [kind, "ship"])) as Scorecard;
export const scorecardComplete = (card: Scorecard): card is Record<Concept, Route> => scorecardKinds.every((kind) => !!card[kind]);

/** The scorecard is the per-kind rules. */
export function scorecardRules(card: Scorecard): Record<string, string> {
  return Object.fromEntries(scorecardKinds.flatMap((kind) => card[kind] ? [[kind, card[kind]!]] : []));
}
export function rulesScorecard(rules: Record<string, string | undefined> | undefined): Scorecard {
  const card = emptyScorecard();
  const known = new Set<string>(routes.map(({ id }) => id));
  for (const kind of scorecardKinds) if (rules?.[kind] && known.has(rules[kind]!)) card[kind] = rules[kind] as Route;
  // Scorecards saved before "a version that passed the rebuilt test" existed: the release-test policy that gave their
  // suite line decides it too (a second score holds it; either test ships it), so a finished scorecard stays finished.
  if (!card["suite-ready"] && card.suite) card["suite-ready"] = card.suite === "calibrate" ? "calibrate" : "ship";
  return card;
}

/** A day worked on the scorecard, judged by the pack. */
export function playScorecard(card: Scorecard, customers: readonly DayCustomer<Reading>[], limits?: DayLimits): DayResult<Reading> {
  const rules = scorecardRules(card);
  for (const kind of scorecardKinds) if (!rules[kind]) rules[kind] = "ship";
  return runDay(pack, rules, customers, limits) as DayResult<Reading>;
}
export const normalWeek = () => plazaRace.day.normal();
export const gameMonth = () => plazaRace.day.big();

// ---- Stage 2: the scorecard as seven standing policies -----------------------------------------------------------------

export type SettingId = "gate" | "judge" | "race" | "order" | "kiosk" | "nightly" | "backed";
export type Settings = Record<SettingId, string>;
export type SettingOption = { id: string; label: string; detail: string; routes: Partial<Record<Concept, Route>> };
export type SettingPage = {
  id: SettingId; name: string; term: string; room: string; line: string; question: string; kinds: readonly Concept[];
  options: readonly SettingOption[]; instrument: Instrument;
  /** A pointer back to the day by hand (when the page's kinds were met), then the rule-free hint for a learner who hasn't. */
  hint: { met: string; unmet: string };
  /** Examples for kinds not met yet: [kind, seed]. */
  samples: readonly (readonly [Concept, number])[];
};

/**
 * The seven pages in screen order. TalkPlan renders options in the order given and doesn't shuffle, so the right option
 * sits at a, c, b, c, a, b, c across the pages; nothing is marked as "today", and every page starts blank (brief §5).
 */
export const settingPages: readonly SettingPage[] = [
  {
    id: "gate", name: "The release test", term: "golden set with per-slice thresholds", room: "the box score on the big screen",
    line: "Every new version of the kiosk's instructions takes this test. Whatever passes reaches the kiosks.",
    question: "What does a new version have to pass?", kinds: ["suite", "suite-ready"], instrument: "box",
    options: [
      { id: "today", label: "This month's questions, a pass mark per topic", detail: "Plus every question it failed before.", routes: { suite: "refresh", "suite-ready": "ship" } },
      { id: "same", label: "The 120 opening-week questions, at 99%", detail: "The test every version has passed.", routes: { suite: "ship", "suite-ready": "ship" } },
      { id: "again", label: "The 120, scored again by the grading model", detail: "A second opinion on the same test.", routes: { suite: "calibrate", "suite-ready": "calibrate" } },
    ],
    hint: { met: "Think back to the new version that passed at 99% and still got event-day answers wrong.", unmet: "A test every version passes can't tell good from bad." },
    samples: [["suite", 0], ["suite-ready", 0]],
  },
  {
    id: "judge", name: "When the grading model decides", term: "LLM-as-judge gating authority", room: "the judges' table",
    line: "The grading model scores a version in seconds. Staff take a week. The question is when its score counts.",
    question: "When may the grading model decide which versions ship?", kinds: ["judge", "judge-ready"], instrument: "table",
    options: [
      { id: "now", label: "From today, whatever it scores", detail: "Staff stop grading releases by hand.", routes: { judge: "ship", "judge-ready": "ship" } },
      { id: "every", label: "After a fresh round of staff labels, each time", detail: "Staff label before every single release.", routes: { judge: "calibrate", "judge-ready": "calibrate" } },
      { id: "agreed", label: "Once it matches staff at the level agreed", detail: "On unseen answers, on its current model.", routes: { judge: "calibrate", "judge-ready": "ship" } },
    ],
    hint: { met: "A grading model at 58% and one checked at 88% shouldn't get the same answer. Nor should 88% measured on an old model.",
      unmet: "A grading model at 58% and one checked at 88% shouldn't get the same answer. Nor should 88% measured on an old model." },
    samples: [["judge", 0], ["judge-ready", 0]],
  },
  {
    id: "race", name: "When a race is called", term: "pre-set sample size, pre-registered metric", room: "the race on the big screen",
    line: "Jordan's team watches the race on the big screen every day. Somebody always wants to call it early.",
    question: "When is a race called?", kinds: ["early", "final"], instrument: "race",
    options: [
      { id: "lead", label: "As soon as the new version leads", detail: "Switch the kiosks the same day.", routes: { early: "ship", final: "ship" } },
      { id: "planned", label: "When the planned sample is in", detail: `A full week; switch only on ${switchMargin} points.`, routes: { early: "wait", final: "ship" } },
      { id: "retest", label: "When the sample is in, after an offline re-test", detail: "Both versions re-tested before any switch.", routes: { early: "wait", final: "refresh" } },
    ],
    hint: { met: "Remember the race that led after two weekdays.", unmet: "A lead before the planned size can be luck." },
    samples: [["early", 0], ["final", 0]],
  },
  {
    id: "order", name: "The order of every request", term: "prompt caching, a stable prefix before the breakpoint", room: "the prompt rail",
    line: "Every guest question goes out with the 12,000-token venue guide. The order decides what Claude's cache can reuse.",
    question: "In what order does each request go out?", kinds: ["cache"], instrument: "layout",
    options: [
      { id: "time-first", label: "Time · Venue guide · Reuse mark · Question", detail: "", routes: { cache: "ship" } },
      { id: "guide-time", label: "Venue guide · Time · Reuse mark · Question", detail: "", routes: { cache: "ship" } },
      { id: "guide-mark", label: "Venue guide · Reuse mark · Time · Question", detail: "", routes: { cache: "layout" } },
    ],
    hint: { met: "Think back to the bill: what sat in front of the guide?", unmet: "The cache reuses everything above the reuse mark, only if it's exactly the same as last time." },
    samples: [["cache", 0]],
  },
  {
    id: "kiosk", name: "How answers reach the kiosk", term: "streaming, time to first token", room: "the kiosk and the stopwatch",
    line: "Guests stand at the kiosk while Claude writes. Its first token is ready in about a second; the whole reply takes six.",
    question: "How does an answer reach the guest?", kinds: ["latency"], instrument: "watch",
    options: [
      { id: "words", label: "Word by word, as Claude writes it", detail: "The rest arrives while they read.", routes: { latency: "stream" } },
      { id: "whole", label: "All at once, when it's finished", detail: "One clean screen of text.", routes: { latency: "ship" } },
      { id: "cached", label: "All at once, from the cached guide", detail: "The reused guide makes it quicker.", routes: { latency: "layout" } },
    ],
    hint: { met: "Think of the guest who watched a blank screen for six seconds.", unmet: "Think of a guest who watches a blank screen for six seconds." },
    samples: [["latency", 0]],
  },
  {
    id: "nightly", name: "The overnight reports", term: "Message Batches API", room: "the batch bin and the live tray",
    line: "Four reports run every night. They're read at the 7:00 briefing.",
    question: "How do the overnight reports go out?", kinds: ["nightly"], instrument: "bins",
    options: [
      { id: "smaller", label: "Live, on a smaller model", detail: "A lower price on every token.", routes: { nightly: "ship" } },
      { id: "batch", label: "In one batch at 10 p.m.", detail: "Half the price on every token.", routes: { nightly: "batch" } },
      { id: "stream", label: "Live, with the shared instructions cached", detail: "Cached input costs a tenth.", routes: { nightly: "layout" } },
    ],
    hint: { met: "Who is waiting for these reports, and when?", unmet: "Who is waiting for these reports, and when?" },
    samples: [["nightly", 0]],
  },
  {
    id: "backed", name: "Fixes that come with their numbers", term: "model routing backed by an eval", room: "the batch bin and the prompt rail",
    line: "Sometimes the team's own fix arrives with an eval or a trace behind it. The question is what it still has to pass.",
    question: "When a fix arrives with numbers that back it, what happens?", kinds: ["guest"], instrument: "bins",
    options: [
      { id: "race", label: "It races the current setup for a week", detail: "Side by side on the big screen.", routes: { guest: "wait" } },
      { id: "staff", label: "Staff grade a week of answers first", detail: "Every time, whatever the eval showed.", routes: { guest: "calibrate" } },
      { id: "goes", label: "It goes ahead on its own numbers", detail: "The eval or the trace is the check.", routes: { guest: "ship" } },
    ],
    hint: { met: "Think back to the reports already in a batch, where the eval showed the smaller model held.", unmet: "A plan whose eval already covers it doesn't need the same check twice." },
    samples: [["guest", 0]],
  },
];
export const settingIds: readonly SettingId[] = settingPages.map(({ id }) => id);
/** Which setting decides each kind (a failure names it). */
export const settingOf: Record<Concept, SettingId> = Object.fromEntries(settingPages.flatMap(({ id, kinds }) => kinds.map((kind) => [kind, id]))) as Record<Concept, SettingId>;
export const blankSettings = (): Settings => Object.fromEntries(settingIds.map((id) => [id, ""])) as Settings;
export const settingsComplete = (settings: Settings) => settingPages.every(({ id, options }) => options.some((option) => option.id === settings[id]));
export const pageOf = (id: SettingId) => settingPages.find((page) => page.id === id)!;
export const optionOf = (id: SettingId, option: string) => pageOf(id).options.find((entry) => entry.id === option);

/** The per-kind scorecard the policies amount to (a blank page leaves its kinds unset). */
export function settingsToScorecard(settings: Settings): Scorecard {
  const card = emptyScorecard();
  for (const page of settingPages) {
    const option = optionOf(page.id, settings[page.id]);
    if (option) for (const kind of page.kinds) card[kind] = option.routes[kind] ?? null;
  }
  return card;
}
/** The policies a saved per-kind scorecard came from (the first option on each page that fits), or null when a page
 *  has no option that does (a card saved on the older nine-row form, such as judge `wait`). */
export function settingsOf(card: Scorecard): Settings | null {
  const settings = blankSettings();
  for (const page of settingPages) {
    const option = page.options.find(({ routes: optionRoutes }) => page.kinds.every((kind) => optionRoutes[kind] === card[kind]));
    if (!option) return null;
    settings[page.id] = option.id;
  }
  return settings;
}
/** Settings saved as their own record (so "Venue guide · Time · …" isn't read back as "Time · Venue guide · …", which
 *  plays the same), checked against the saved per-kind rules; otherwise read back from the rules. */
export function readSettings(raw: string | null, card: Scorecard): Settings | null {
  try {
    const parsed = raw ? JSON.parse(raw) as Partial<Settings> : null;
    if (parsed && typeof parsed === "object") {
      const settings = { ...blankSettings(), ...Object.fromEntries(settingIds.map((id) => [id, typeof parsed[id] === "string" ? parsed[id] : ""])) } as Settings;
      const played = settingsToScorecard(settings);
      if (settingsComplete(settings) && scorecardKinds.every((kind) => played[kind] === card[kind])) return settings;
    }
  } catch { /* an unreadable record falls back to the rules */ }
  return scorecardComplete(card) ? settingsOf(card) : null;
}
/** The sound policies (used by the checks; never shown as an answer). */
export const soundSettings: Settings = { gate: "today", judge: "agreed", race: "planned", order: "guide-mark", kiosk: "words", nightly: "batch", backed: "goes" };
/** Yes to every plan, as policies. */
export const oldSettings: Settings = { gate: "same", judge: "now", race: "lead", order: "time-first", kiosk: "whole", nightly: "smaller", backed: "goes" };

/** What a plan did under the policies, in the words of the option that sent it (the run's latest line and each issue). */
export function planLine(reading: Reading, settings: Settings, route: Route): string {
  const text = plazaRace.consequence(reading, route).text;
  if (reading.kind !== "cache") return text;
  if (settings.order === "time-first") return "Your order: Time · Venue guide · Reuse mark · Question. The time changed every request's start, so the guide was never reused. The bill stayed doubled.";
  if (settings.order === "guide-time") return "Your order: Venue guide · Time · Reuse mark · Question. The time still sat above the reuse mark, so every request's start was new. The bill stayed doubled.";
  return text;
}

/** The prompt rail as an order puts it. */
export const orderBlocks: Record<string, readonly Block[]> = {
  "time-first": ["timestamp", "guide", "breakpoint", "question"],
  "guide-time": ["guide", "timestamp", "breakpoint", "question"],
  "guide-mark": ["guide", "breakpoint", "timestamp", "question"],
};

// ---- Stage 3: the guess ------------------------------------------------------------------------------------------------

/** The bands for "how many worse changes would yes-to-everything let through this month". */
export const guessBands: readonly { id: string; label: string; detail: string; low: number; high: number }[] = [
  { id: "under-5", label: "Under 5", detail: "of the month's 30 plans", low: 0, high: 4 },
  { id: "5-9", label: "5 to 9", detail: "of the month's 30 plans", low: 5, high: 9 },
  { id: "10-14", label: "10 to 14", detail: "of the month's 30 plans", low: 10, high: 14 },
  { id: "15-plus", label: "15 or more", detail: "of the month's 30 plans", low: 15, high: Infinity },
];
export const bandOf = (count: number) => guessBands.find(({ low, high }) => count >= low && count <= high)!;

// ---- What the instruments show ---------------------------------------------------------------------------------------

export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** A race's cumulative resolution rates for each day of the week, for the big screen. Weekdays wobble around the weekday
 *  rates (the readout's own day exactly on them); Saturday and Sunday carry them to the end of the week. */
export function raceSeries(race: Race, end: readonly [number, number] = race.line): { a: number[]; b: number[] } {
  const start = race.start ?? race.now;
  const wobbleB = [.7, 0, 0, .4, -.3];
  const wobbleA = [-.4, 0, 0, -.2, .2];
  const round = (value: number) => Math.round(value * 10) / 10;
  const readout = race.days < 7 ? race.days - 1 : -1;
  const a = wobbleA.map((off, day) => round(day === readout ? race.now[0] : start[0] + off));
  const b = wobbleB.map((off, day) => round(day === readout ? race.now[1] : start[1] + off));
  a.push(round((a[4] + end[0]) / 2), end[0]);
  b.push(round((b[4] + end[1]) / 2), end[1]);
  return { a, b };
}

export type BoxRow = { name: string; score: number; floor: number | null };
export type Board =
  | { mode: "idle" }
  | { mode: "box"; candidate: string; rows: readonly BoxRow[]; stamp: "pending" | "stopped" | "shipped" | "cleared" | "held" }
  | { mode: "race"; a: string; b: string; series: { a: readonly number[]; b: readonly number[] }; shown: number; shippedAt: number | null;
      stamp: "running" | "line" | "decided" | "reversed" | "shipped"; winner: string | null;
      /** The two lines under the checkered flag: "PLANNED / SIZE", or how far a short week got ("3,800 / OF 6,000"). */
      sizeNote?: readonly [string, string] };

export type Paddle = { judge: boolean; staff: boolean; long: boolean };
export type Table = {
  paddles: readonly Paddle[]; agreement: number; target: number; tilt: number;
  status: "idle" | "proposed" | "advisory" | "gating" | "gating-blind";
  /** Side by side: the balance reads FIRST / SECOND instead of SHORT / LONG. */
  mode: "single" | "pairs";
  /** Measured on the old model: a tag on the bar and an empty bar for the new one. */
  drift: boolean;
};
export type Block = "timestamp" | "guide" | "breakpoint" | "question";
export type Layout = { blocks: readonly Block[]; reuse: number; guide: "whole" | "half"; model: "same" | "smaller"; batched: number; live: number; late: number };
export type Watch = { seconds: number; streaming: boolean; offDial: boolean };
/** slow: from the cached guide, still all at once (blank a little less long). `seconds`: how long the screen stays blank. */
export type Kiosk = { guest: string | null; state: "idle" | "waiting" | "streaming" | "blank" | "slow" | "left" | "queued"; seconds?: number };

export type Instruments = { board: Board; table: Table; layout: Layout; watch: Watch; kiosk: Kiosk; bad: number; right: number; handled: number };

/** Eight answers on the judges' table: the grading model's verdict beside the staff's. Clashes are long answers it passed
 *  and staff failed, as often as its length preference says. */
export function paddlesFor(agreement: number, longer: number): Paddle[] {
  const matches = Math.round(agreement / 100 * 8);
  return Array.from({ length: 8 }, (_, index) => {
    const clash = index >= matches;
    const staff = index % 3 !== 2;
    if (!clash) return { judge: staff, staff, long: index % 2 === 0 };
    const long = longer > 60 || index % 2 === 0;
    return { judge: true, staff: false, long };
  });
}

const tiltOf = (lean: number) => Math.max(-1, Math.min(1, (lean - 50) / 35));

export const startingInstruments = (): Instruments => ({
  board: { mode: "idle" },
  table: { paddles: paddlesFor(58, 81), agreement: 58, target: agreedLevel, tilt: tiltOf(81), status: "idle", mode: "single", drift: false },
  layout: { blocks: ["timestamp", "guide", "breakpoint", "question"], reuse: .003, guide: "whole", model: "same", batched: 0, live: 0, late: 0 },
  watch: { seconds: 6.1, streaming: false, offDial: false },
  kiosk: { guest: null, state: "idle" },
  bad: 0, right: 0, handled: 0,
});

/** The new version's test by topic (the event-day questions are where it fails; one that passed the rebuilt test clears
 *  every mark). */
export function slicesFor(reading: Reading): BoxRow[] {
  if (reading.kind === "suite-ready") return [
    { name: "Tickets and entry", score: Math.max(96, reading.lowest ?? 94), floor: eventDayFloor },
    { name: "Food and drink", score: Math.max(95, reading.lowest ?? 94), floor: eventDayFloor },
    { name: "Parking", score: reading.lowest ?? 94, floor: eventDayFloor },
    { name: "Event-day", score: reading.eventDay ?? 92, floor: eventDayFloor },
    { name: "Failed before", score: 100, floor: 100 },
  ];
  return [
    { name: "Tickets and entry", score: 96, floor: eventDayFloor },
    { name: "Food and drink", score: 94, floor: eventDayFloor },
    { name: "Parking", score: 95, floor: eventDayFloor },
    { name: "Event-day", score: reading.eventDay ?? 74, floor: eventDayFloor },
    { name: "Failed before", score: 100, floor: 100 },
  ];
}
const openingRow = (reading: Reading): BoxRow =>
  ({ name: reading.proposal === "synthetic" ? "Opening week + look-alikes · 320" : "Opening week · 120 questions", score: reading.score ?? 99, floor: reading.proposal === "bar" ? 99.5 : null });

/** What the instrument a plan lands on shows before the call. */
export function viewOf(state: Instruments, reading: Reading): Instruments {
  switch (reading.kind) {
    case "suite": return { ...state, board: { mode: "box", candidate: reading.candidate!, rows: [openingRow(reading)], stamp: "pending" } };
    case "suite-ready": return { ...state, board: { mode: "box", candidate: reading.candidate!, rows: slicesFor(reading), stamp: "pending" } };
    case "early": case "final": {
      const race = reading.race!;
      return { ...state, board: { mode: "race", a: race.a, b: race.b, series: raceSeries(race), shown: race.days, shippedAt: null,
        // A full week short of its planned size is still running: "at the line" is the planned size, not Sunday.
        stamp: race.days === 7 && !race.after ? "line" : "running", winner: null,
        ...(race.after ? { sizeNote: [fmt(race.sample), `OF ${fmt(race.planned)}`] as const } : {}) } };
    }
    case "judge": case "judge-ready": {
      const pairs = reading.mode === "pairs";
      return { ...state, table: { paddles: paddlesFor(reading.agreement!, pairs ? reading.first! : reading.longer!), agreement: reading.agreement!, target: agreedLevel,
        tilt: tiltOf(pairs ? reading.first! : reading.longer!), status: "proposed", mode: pairs ? "pairs" : "single", drift: !!reading.swapped } };
    }
    case "latency": return { ...state, watch: { seconds: reading.p95 ?? 6.1, streaming: false, offDial: false }, kiosk: { guest: reading.guest ?? null, state: "waiting" } };
    case "guest":
      if (reading.proposal === "checkpoint") return { ...state, watch: { seconds: reading.p95 ?? 3.5, streaming: true, offDial: false }, kiosk: { guest: reading.guest ?? null, state: "waiting" } };
      if (reading.proposal === "route") return { ...state, layout: { ...state.layout, blocks: orderBlocks["guide-mark"], reuse: (reading.cacheShare ?? 94) / 100 } };
      return state;
    default: return state;
  }
}

/** The instruments after a call on a plan. Fixes to the prompt and delivery stay fixed for the rest of the day. */
export function afterCall(state: Instruments, reading: Reading, route: Route, correct: boolean, harm: boolean): Instruments {
  const seen = viewOf(state, reading);
  const next: Instruments = { ...seen, bad: seen.bad + Number(harm), right: seen.right + Number(correct), handled: seen.handled + 1 };
  switch (reading.kind) {
    case "suite": {
      next.board = route === "refresh"
        ? { mode: "box", candidate: reading.candidate!, rows: slicesFor(reading), stamp: "stopped" }
        : { mode: "box", candidate: reading.candidate!, rows: [openingRow(reading), { name: "Event-day, after release", score: reading.eventDay ?? 74, floor: eventDayFloor }], stamp: "shipped" };
      break;
    }
    case "suite-ready": next.board = { mode: "box", candidate: reading.candidate!, rows: slicesFor(reading), stamp: route === "ship" ? "cleared" : "held" }; break;
    case "early": case "final": {
      const board = seen.board as Extract<Board, { mode: "race" }>;
      const race = reading.race!;
      const winner = raceWinner(race);
      if (reading.kind === "early") {
        // A week that ended short of its planned size: its last point moves to where the race settled.
        const series = race.after ? raceSeries(race, settled(race)) : board.series;
        const base = { ...board, series, sizeNote: undefined, shown: 7 };
        next.board = route === "wait"
          ? { ...base, stamp: "line", winner: winner.name }
          : { ...base, shippedAt: race.after ? 5.5 : race.days - 1, stamp: winner.newer ? "shipped" : "reversed", winner: winner.name };
      } else {
        next.board = route === "ship" ? { ...board, shown: 7, stamp: "decided", winner: raceDecision(race).keeps } : { ...board, shown: 7, stamp: "line", winner: null };
      }
      break;
    }
    case "judge": {
      next.table = { ...seen.table, status: route === "calibrate" ? "advisory" : route === "ship" || route === "refresh" ? "gating-blind" : "idle" };
      if (route === "ship" && reading.proposal === "mark") next.table = { ...next.table, paddles: next.table.paddles.map((paddle) => ({ ...paddle, judge: true })) };
      break;
    }
    case "judge-ready": next.table = { ...seen.table, status: route === "ship" ? "gating" : "advisory" }; break;
    case "cache": {
      const layout = { ...seen.layout };
      if (route === "layout") { layout.blocks = orderBlocks["guide-mark"]; layout.reuse = .97; }
      if (route === "ship" && reading.proposal === "halve") layout.guide = "half";
      if (route === "ship" && reading.proposal !== "halve") layout.model = "smaller";
      next.layout = layout;
      break;
    }
    case "nightly": {
      const layout = { ...seen.layout };
      if (route === "batch") layout.batched += 1;
      else if (route === "ship" || route === "stream" || route === "layout") layout.live += 1;
      else layout.late += 1;
      next.layout = layout;
      break;
    }
    case "latency": {
      const p95 = reading.p95 ?? 6.1;
      const blank = (seconds: number): Kiosk => ({ guest: reading.guest ?? null, state: "blank", seconds: Math.round(seconds * 10) / 10 });
      if (route === "stream") { next.watch = { seconds: 1.4, streaming: true, offDial: false }; next.kiosk = { guest: reading.guest ?? null, state: "streaming" }; }
      else if (route === "batch") { next.watch = { ...seen.watch, offDial: true, streaming: false }; next.kiosk = { guest: reading.guest ?? null, state: "queued" }; }
      else {
        const seconds = route === "layout" ? Math.max(ttftTarget + .4, p95 - .6)
          : route === "ship" ? Math.max(ttftTarget + .4, p95 - (reading.proposal === "fast" ? 1.6 : reading.proposal === "short-cap" ? 2.2 : reading.proposal === "checkpoint" ? .2 : .8))
          : p95;
        next.watch = { seconds, streaming: false, offDial: false };
        next.kiosk = blank(seconds);
      }
      break;
    }
    case "guest": {
      if (reading.proposal === "checkpoint") {
        if (route === "ship") { next.watch = { seconds: 1.5, streaming: true, offDial: false }; next.kiosk = { guest: reading.guest ?? null, state: "streaming" }; }
        else next.kiosk = { guest: reading.guest ?? null, state: "blank", seconds: reading.p95 ?? 3.5 };
      } else if (reading.proposal === "route") {
        if (route === "ship") next.layout = { ...seen.layout, model: "smaller" };
      } else {
        const layout = { ...seen.layout };
        if (route === "layout") layout.live += 1; else layout.batched += 1;
        if (route === "ship") layout.model = "smaller";
        next.layout = layout;
      }
      break;
    }
  }
  return next;
}

/** The instruments after a day worked on the scorecard, step by step. */
export function instrumentsAfter(steps: readonly DayStep<Reading>[]): Instruments {
  return steps.reduce((state, step) => {
    const action = step.actions[0];
    return afterCall(state, action.item as Reading, action.route as Route, action.correct, step.stake > 0);
  }, startingInstruments());
}

/** The instruments after the moves made by hand so far. */
export function instrumentsAfterMoves(moves: readonly { item: Reading; route: string; correct: boolean }[]): Instruments {
  return moves.reduce((state, { item, route, correct }) =>
    afterCall(state, item, route as Route, correct, !!plazaRace.consequence(item, route as Route).stake), startingInstruments());
}

/** What the desk sends the room under RoomReaction.race. */
export type RaceScene = Instruments & {
  /** The instrument the plan in front of you lands on (the camera and the bringer go there). */
  focus: Instrument | null;
  /** "Week 2 · Tue", or null by hand. */
  when: string | null;
  /** The last call; `id` changes with each one. */
  latest: { id: number; correct: boolean; harm: boolean; at: Instrument } | null;
  /** A plan is in front of the learner (by hand), so its bringer stands at its instrument. */
  current: boolean;
  /** A result is on screen (by hand). */
  reviewing: boolean;
  /** A day is playing on the scorecard (stage 2's week or stage 3's month): nobody sits at the table. */
  running: boolean;
};

export function sceneOf(state: Instruments, focus: Reading | null, when: string | null, latest: RaceScene["latest"],
  extra: { at?: Instrument | null; reviewing?: boolean; running?: boolean } = {}): RaceScene {
  const shown = focus ? viewOf(state, focus) : state;
  return { ...shown, focus: focus ? instrumentOf(focus) : extra.at ?? latest?.at ?? null, when, latest,
    current: !!focus || !!extra.reviewing, reviewing: !!extra.reviewing, running: !!extra.running };
}

/** What a setting's page shows in the room while it is open: its example on its instrument (the prompt rail in the order
 *  picked, when one is). */
export function settingScene(id: SettingId, settings: Settings): RaceScene {
  const page = pageOf(id);
  const [kind, pick] = page.samples[0];
  let view = viewOf(startingInstruments(), readingFor(kind, pick));
  // The rail takes the order picked; the reuse gauge moves only when a week is played on it, so picking doesn't score itself.
  if (id === "order" && orderBlocks[settings.order]) view = { ...view, layout: { ...view.layout, blocks: orderBlocks[settings.order] } };
  return sceneOf(view, null, null, null, { at: page.instrument });
}

/** Words on a plan's first work screen (person's line, the box, the question and the answers), for the checks. */
export function screenWords(reading: Reading, fresh = true): number {
  const evidence = evidenceOf(reading);
  return words(sayOf(reading, fresh)) + words(evidence.kind) + words(evidence.headline)
    + evidence.facts.reduce((sum, [field, value]) => sum + words(field) + words(value), 0) + 2
    + words(questionOf(reading)) + answersOf(reading).reduce((sum, { label, detail }) => sum + words(label) + words(detail), 0);
}

export { upper };
export type { Concept, Race, Reading, Route };
