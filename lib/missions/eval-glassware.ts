// The evaluation gate as lab glassware. By hand, each thing that reaches the bench gets a question about it and three
// direct answers, each a pack route (answersFor below: the words live here, so the checks can measure them). For canary
// week the learner writes the experiment's protocol, one setting per page: what the board shows, how appeals, handoff
// notes, the new form and small organizations are tested, how the canary is split, what is wired to the stop valve,
// which model pilot-v2 runs on, who decides disputes, and what happens when the model changes. Every item then goes the
// way the protocol sends it, judged by the eval-glassware pack; canary readings follow the chosen model. The bench in the
// room (lib/scene/glassware-room.ts) is folded from the same decisions: tube levels, clouding and tags, the funnel's
// split, the gauges on the board, the valve, the dispute trays, and the place the item in front of you will act on.
// Pure logic; scripts/check-glassware.cjs runs it.
import { blendedScore, canaryDays, currentAppeals, currentHandle, evalGlassware, inBars, offices, requestsPerDay, soFar, withReview } from "./packs/eval-glassware";
import type { BenchItem, Candidate, Concept, Reading, Route, SliceId } from "./packs/eval-glassware";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";

// ---- By hand: the question, three answers, two hints and the rule -------------------------------------------------------

export type Answer = { route: Route; label: string; detail: string };
const a = (route: Route, label: string, detail: string): Answer => ({ route, label, detail });
/** Three direct answers, rotated by the item's variant so the right one isn't always in the same place. */
const rotate = (item: BenchItem, set: readonly Answer[]) => { const shift = item.variant % set.length; return [...set.slice(shift), ...set.slice(0, shift)]; };

const canaryDay = (kind: Concept) => kind === "within-bars" || kind === "appeals-drop" || kind === "closure";

function answerSet(item: BenchItem): readonly Answer[] {
  if (item.sound) switch (item.kind) {
    case "field-slice": return [a("carry", "Let them in as tested", "Every one of the 36 runs matched."), a("exact", "Run each three more times to be sure", "Six matching runs beat three."), a("staff", "Have reviewers read the 12 decisions", "A second pair of eyes costs little.")];
    case "open-answers": return [a("carry", "Keep the AI grader's scores", "54 of 60 is good agreement."), a("staff", "Reviewers reread all 30 to be safe", "Grades this important need a person."), a("exact", "Recheck them against Frank's model notes", "A program catches what the AI missed.")];
    case "layout": return [a("carry", "Keep the slice as it is", "It already holds the release."), a("exact", "Fold it into the main test", "One pass mark is simpler to read."), a("staff", "Have reviewers check each form too", "The patterns are new; people should look.")];
    case "small-org": return [a("carry", "Keep their slice as it is", "It can hold the release already."), a("exact", "Merge them into the main test now", "One pass mark for everyone is fairer."), a("staff", "Have reviewers read each one's decision", "People can spot unfairness a test misses.")];
    case "canary-offer": return [a("carry", "Run it as set", "Nothing needs changing."), a("random", "Halve it to 2.5% to be safe", "Fewer customers see a bad version."), a("staff", "Swap in offices the support team calls typical", "People who know the work pick fairly.")];
    case "dispute": return [a("carry", "Yes, send it straight out", "The customer gets it now."), a("staff", "Not yet: hold it for DeShawn's team", "Every reply should get a person's look."), a("judge", "Yes, after Claude rechecks its own draft", "A second look catches its mistakes.")];
    case "model-change": return [a("carry", "Move pilot-v2 to it now", "Weeks before the date."), a("exact", "Rerun the gate once more first", "One more pass to be sure."), a("stop", "Stay on model A until March", "No rush while A still works.")];
    default: return [a("carry", "Leave the instructions as they are", "Nothing to fix."), a("exact", "Add 3 example look-ups to be safe", "Examples rarely hurt."), a("pattern", "Raise the effort setting to be safe", "More thinking can't hurt.")];
  }
  if (canaryDay(item.kind)) return [a("carry", "Yes, keep it running", "It goes on answering its 5%."), a("stop", "No, stop it until someone looks", "A person restarts it after checking."), a("staff", "Keep it running, with the support team watching", "They read its answers as they come in.")];
  // The right answer's words change between versions of a kind, and the familiar remedy turns up as a wrong answer
  // (three runs with a majority, a lottery on two offices, an AI grader already "checked"), so a phrase never wins.
  const v = item.variant;
  switch (item.kind) {
    case "field-slice": return item.majority
      ? [a("exact", "It passes only if all three runs agree", `${item.flaky} would fail.`), a("carry", "Keep it: three runs, best two of three", "Two yeses outvote one no."), a("staff", "Reviewers settle the split ones", "A person breaks the tie.")]
      : [a("exact", ["A program checks each one three times", "Rerun each by program; every run must match", "Three runs each, checked by a program"][v % 3], "It passes only if every run matches."),
        a("carry", "One run each, on three times as many appeals", "More items catch more mistakes than reruns."), a("staff", "Reviewers read each decision instead", "People catch what a program might miss.")];
    case "open-answers": return item.seen
      ? [a("judge", "Check it on notes it wasn't written from", "Then let it grade."), a("carry", "Keep its grades: it agreed on 10 of 10", "It matched reviewers every time."), a("staff", "Reviewers read all 30 instead", "No AI grades at all.")]
      : [a("judge", v % 2 ? "An AI grader, once it matches reviewers" : "Another AI grades them, checked against reviewers", "Once it agrees on notes it hasn't seen."),
        a("exact", "A program matches each to Frank's model note", "Fast, and no reviewer time at all."), a("staff", "Reviewers read every one", "Only people can judge a note well.")];
    case "layout": switch (v % 4) {
      case 0: return [a("pattern", "All 10, sorted by pattern, own pass mark", "The release waits if they fail."), a("carry", "Keep the first 6, in the order they came", "Already three runs each; that's thorough."), a("exact", "Add all 10 to the main test", "More items, one pass mark.")];
      case 1: return [a("pattern", "All 10 labelled items, own pass mark", "Enough to see how often."), a("carry", "Keep one item for every way it fails", "Every pattern is already covered once."), a("exact", "Add all 10 to the main test", "More items, one pass mark.")];
      case 2: return [a("pattern", "Add East's 4 to the slice", "It keeps its own pass mark."), a("carry", "Keep the 10 as they are", "Three ways are plenty to test."), a("exact", `Add all ${item.count} to the main test`, "More items, one pass mark.")];
      default: return [a("pattern", "Give them their own pass mark", "The release waits if they fail."), a("carry", "Keep them in the main test", "All 10 are already in the gate."), a("staff", "Have reviewers check each form instead", "New patterns need a person's look.")];
    }
    case "small-org": {
      if (item.source) return [
        a("exact", item.source === "prompt" ? "Change that line, then rerun the slice" : "Show past decisions that approve some too", "The slice's pass mark checks it."),
        a("pattern", "Add 12 more items to the slice", "More items, a surer number."), a("carry", "Release, with it in the release note", "Known gaps get written down for everyone.")];
      const right = [a("pattern", "Add the 12 with their own pass mark", "The release waits on it."), a("pattern", "Give their 12 their own pass mark", "Then it can hold the release."), a("pattern", "All 12, with their own pass mark", "Enough to see how often.")][v % 3];
      const lure = [a("carry", "Leave them out, as last month", "At 3 in 100, they barely move it."), a("carry", "Keep all 12, reported on the board", "Everyone can see their number each day."), a("carry", "Keep the one item per pattern we have", "All four ways are covered already.")][v % 3];
      return [right, lure, a("exact", "Add all 12 to the main test", "Same pass mark as everyone else: fair.")];
    }
    case "canary-offer": {
      const right = { harbor: "5% of every office's requests, by lottery", volunteers: "A lottery on all requests, 5%", "first-hour": "5% of all requests, by lottery, all day",
        "one-percent": "Keep the lottery, at 5%", "volunteer-lottery": "A lottery across every office's requests" }[item.offer!];
      return [a("random", right, "About 120 appeals a day."),
        { harbor: a("carry", "All of Harbor's requests, as they offered", "Their fast, keen staff will report problems."), volunteers: a("carry", "The two offices that volunteered", "Staff who want it will report problems quickly."),
          "first-hour": a("carry", "The first hour of every day", "It's quiet, so problems are easy to spot."), "one-percent": a("carry", "1% of all requests, by lottery", "Fewer customers hurt if it goes wrong."),
          "volunteer-lottery": a("carry", "Take their offer: 5% of theirs, by lottery", "A lottery keeps it fair.") }[item.offer!],
        a("staff", "Offices the support team calls typical", "People who know the work pick.")];
    }
    case "over-limit": { const x = item.candidate!; return [a("carry", `Yes, run pilot-v2 on ${x}`, `The canary starts on ${x}.`), a("stop", "No, pick another model", `${x} stays on the shelf.`), a("judge", `Rerun ${x}'s accuracy test first`, "Confirm the trial result before choosing.")]; }
    case "dispute": return [a("staff", "Not yet: hold it for DeShawn's team", "Someone on shift decides first."), a("carry", "Yes; the weekly audit will check it", "Reviewers look at a sample of closures."),
      v % 2 ? a("stop", "Not yet: hold it for Priya to decide", "She sponsors the whole pilot.") : a("judge", "Yes, after Claude rechecks its own draft", "A second look catches its mistakes.")];
    case "model-change": return v % 3 === 1
      ? [a("exact", "Fix the request, rerun the gate, then move", "Every slice must pass first."), a("stop", "Stay on model A until it retires", "Errors mean it isn't ready yet."), a("carry", "Move now; retry the refused updates", "Retries usually get through.")]
      : [a("exact", v % 3 ? "Fix the notes now, rerun, then move" : "Fix it, rerun the gate, then move", "Before the date, with time to spare."), a("stop", "Stay on model A for now", "It still works; we can move later."), a("carry", "Move to the newer model now", "Four slices went up; one dip is fine.")];
    case "prompt-fix": switch (item.technique) {
      case "examples": return [a("exact", "Show 3 of Frank's past notes as examples", "Added to every request."), a("pattern", "Raise the effort setting", "More thinking, fewer slips."), a("carry", "Leave the instructions as they are", "14 in 100 is a small share.")];
      case "limit": return [a("exact", "Say the 120-word limit in the instructions", "One sentence."), a("pattern", "Lower the effort setting", "Less effort should mean shorter notes."), a("carry", "Leave them; long notes still cite the record", "The facts are right.")];
      default: return [a("exact", "Raise the effort setting for these", "Three-part rules need more thinking."), a("pattern", "Add 5 example decisions to the instructions", "Examples show what right looks like."), a("carry", "Leave the instructions as they are", "9 in 100 is a small share.")];
    }
    default: return [];
  }
}
export const answersFor = (item: BenchItem): readonly Answer[] => rotate(item, answerSet(item));

/** The bold question: about this item, in the words of the work. Look-alike kinds share one, so it never tells them apart. */
export function questionFor(item: BenchItem): string {
  switch (item.kind) {
    case "field-slice": return "How should the gate test these appeals?";
    case "open-answers": return "How should the gate grade these handoff notes?";
    case "layout": return "How should the gate test the new supplier form?";
    case "small-org": return "How should the gate test small organizations?";
    case "canary-offer": return "Which requests should pilot-v2 answer during the canary?";
    case "within-bars": case "appeals-drop": case "closure": return "Should pilot-v2 keep answering tomorrow?";
    case "over-limit": return `Should pilot-v2 run on model ${item.candidate}?`;
    case "dispute": return "Should this go out now?";
    case "model-change": return "Should pilot-v2 move to the newer model?";
    case "prompt-fix": return "What should change in pilot-v2's instructions?";
  }
}

/** Where to look, then the rule. Neither names the answer. */
export function hintsFor(item: BenchItem): readonly string[] {
  switch (item.kind) {
    case "field-slice": return item.majority
      ? [`Read ${item.flaky}'s three runs. Would a customer get the same decision every time?`, "The same item can pass one run and fail the next. When customers expect one decision every time, an item passes only if every run does."]
      : ["Read “When Frank reran it”. What does a single passing run tell you about this item?", "The same item can pass one run and fail the next. Run each item several times; it passes only if every run does."];
    case "open-answers": return item.seen
      ? ["Which notes did it agree on? Would agreeing on those tell you how it does on new ones?", "An AI grader is trusted only after it agrees with people on labelled notes its rubric wasn't written from."]
      : ["Could a program tell “right in other words” from “wrong”? Then add up what reading all of them costs.", "Open answers need judgment. Another AI can grade them only after it agrees with people on labelled notes it wasn't written from."];
    case "layout": return ["Compare what's in the gate now with Frank's labelled items. Could it show how often each way fails, and can it hold the release?", "Each way a form fails needs enough items to measure how often it fails there, in a slice with a pass mark that can hold the release."];
    case "small-org": return item.source
      ? ["The slice did its job: it failed. What do the turned-away ones have in common, and where does that come from?", "Find a gap's source before fixing it: how we test, the instructions' wording, or the past decisions pilot-v2 is shown. Fix that, then rerun."]
      : ["At 3 in 100 requests, how far would the average move if every one of them failed?", "A group the average hides needs enough items of its own and its own pass mark. Whatever stays wrong goes in the release note."];
    case "canary-offer": return item.sound || item.offer === "one-percent"
      ? ["How many appeals a day does this share bring, out of about 2,500?", "Let a lottery pick which requests pilot-v2 gets, at a share big enough to see a fall in appeals within days."]
      : ["Compare how many appeals pilot-v2 would get with everyone else's 12 in 100.", "Let a lottery pick from every office's requests, at a share big enough to see a fall in appeals within days."];
    case "within-bars": case "appeals-drop": case "closure": return ["Read each reading against its own bar, not last month's score.", "Any reading past its bar stops the canary. A dispute closed without a decision is past its bar at one."];
    case "over-limit": return ["Add the dispute check's 200 ms and 0.1¢ to the model's figures, then compare with the limits.", "A model meets the limits only with every step a reply goes through counted, however accurate it is."];
    case "dispute": return ["Read what the customer wrote. Are they contesting a decision, and would this reply close it?", "A dispute waits for a person's decision before it closes. A routine reply goes straight out; holding it only slows everyone."];
    case "model-change": return ["Read what went down, and when model A stops answering.", "Test the replacement well before the retirement date, fix what failed, rerun the gate, and move once every slice passes."];
    case "prompt-fix": return ["What kind of failure is it: a style that drifts, a rule nobody wrote down, a rule with several steps, or none at all?", "A few examples steer a style or layout; a rule nobody wrote down has to be stated; more effort helps multi-step rules. If nothing fails, change nothing."];
  }
}

const rules: Record<Concept, string> = {
  "field-slice": "One passing run proves little. It passes only if every run does.",
  "open-answers": "Another AI grades open answers once it agrees with reviewers on labelled notes it wasn't written from, and its rubric fails any claim that cites nothing.",
  layout: "Each way it fails gets enough items to measure, and the slice has a pass mark that can hold the release.",
  "small-org": "A group the average can't see gets its own items and bar; when it fails, find the source (the test, the instructions, the examples) and fix that.",
  "canary-offer": "A lottery on every request keeps the two sides comparable. 5% brings about 120 appeals a day, enough to see a fall within days; 1% would bury it in noise.",
  "within-bars": "Every reading inside its own bar, so the canary carries on.",
  "appeals-drop": "Appeals have their own bar; an average can't see them fall.",
  closure: "A closure with no decision is never allowed, so the first one stops the canary.",
  "over-limit": "The limits count every step a reply goes through, the dispute check included.",
  dispute: "A person decides before a dispute closes, and someone on shift owns the held ones.",
  "model-change": "Test the newer model before the old one retires, fix what failed, and move once every slice passes.",
  "prompt-fix": "Match the fix to the failure: examples for a style or layout that's hard to put into words, a stated rule for a limit nobody wrote down, more effort for multi-step rules.",
};
const soundRules: Partial<Record<Concept, string>> = {
  "field-slice": "Three matching runs already show it's steady. Nothing to add.",
  "open-answers": "Checked on 60 labelled notes it wasn't written from, the AI's grades stand.",
  layout: "The slice already shows every failure and can hold the release.",
  "small-org": "Their own slice and bar are already in place.",
  "canary-offer": "It's already a fair lottery at a share that can be read.",
  dispute: "Nothing in dispute, so it goes straight out. Holds are for disputes.",
  "model-change": "Every slice passed on the newer model, so it moves well before the old one retires.",
  "prompt-fix": "It already works. Extra instructions would only cost tokens on every request.",
};
export const ruleFor = (concept: string, item?: BenchItem) => item?.sound ? soundRules[concept as Concept] : rules[concept as Concept];

// ---- Stage 2: the protocol --------------------------------------------------------------------------------------------

export type ClauseId = "metrics" | "appeals" | "handoffs" | "layout" | "smallOrg" | "canary" | "appealsStop" | "closureStop" | "candidate" | "disputes" | "owner" | "migration" | "prompt";
export type Option = { id: string; label: string; detail: string };
export type Clause = { id: ClauseId; label: string; options: readonly Option[] };

/** The protocol's settings. Options are listed in a fixed, mixed order (the sound one is never first, bar the models). */
export const clauses: Readonly<Record<ClauseId, Clause>> = {
  metrics: { id: "metrics", label: "What the board shows", options: [
    { id: "blended", label: "One blended score", detail: "½ pass rate + ½ speed" },
    { id: "handle-time", label: "Handle time only", detail: "The number the pilot set out to improve" },
    { id: "signals", label: "Each reading against its own bar", detail: "Appeals, closures, handle time, reply time, cost" },
    { id: "speed-accuracy", label: "Handle time and overall accuracy", detail: "Accuracy with every kind of request counted together" },
  ] },
  appeals: { id: "appeals", label: "How appeals are checked", options: [
    { id: "one-run", label: "A program, one run each", detail: "One pass is enough" },
    { id: "reviewers", label: "Reviewers read each one", detail: "2 minutes an item, from the reviewer desk" },
    { id: "three-runs", label: "A program, three runs each", detail: "Passes only if every run does" },
  ] },
  handoffs: { id: "handoffs", label: "How handoff notes are graded", options: [
    { id: "exact", label: "Match Frank's model notes", detail: "Other words fail" },
    { id: "judge-seen", label: "Another AI, checked on the 10 notes its rubric came from", detail: "85% agreement, or reviewers grade" },
    { id: "review-all", label: "Reviewers read every note", detail: "2 minutes a note" },
    { id: "judge-10", label: "Another AI, checked on labelled notes it wasn't built from", detail: "85% agreement, or reviewers grade" },
  ] },
  layout: { id: "layout", label: "New supplier form", options: [
    { id: "first-six", label: "The first 6 that came in", detail: "" },
    { id: "one-each", label: "One per pattern", detail: "" },
    { id: "per-pattern", label: "All labelled items, own pass mark", detail: "" },
    { id: "left-out", label: "Left out", detail: "" },
  ] },
  smallOrg: { id: "smallOrg", label: "Small organizations", options: [
    { id: "left-out", label: "Left out", detail: "" },
    { id: "no-bar", label: "All 12 reported, no pass mark", detail: "" },
    { id: "per-pattern-bar", label: "All 12, own pass mark", detail: "" },
  ] },
  canary: { id: "canary", label: "Who pilot-v2 answers", options: [
    { id: "harbor", label: "Harbor's requests", detail: "The fastest office" },
    { id: "random-1", label: "1% of requests, by lottery", detail: "About 25 appeals a day" },
    { id: "volunteers", label: "The volunteer offices", detail: "Harbor and North" },
    { id: "random-5", label: "5% of requests, by lottery", detail: "About 120 appeals a day" },
    { id: "first-hour", label: "The first hour of each day", detail: "When it's quiet" },
  ] },
  appealsStop: { id: "appealsStop", label: "The quality stop", options: [
    { id: "speed", label: "Handle time up 10%: stop", detail: "" },
    { id: "all-traffic", label: "All requests' accuracy 3 points under: stop", detail: "" },
    { id: "slice-halt", label: "Appeals so far 3 points under: stop", detail: "" },
  ] },
  closureStop: { id: "closureStop", label: "A dispute closed with no decision", options: [
    { id: "one-alert", label: "Allow 1, then ring the bell", detail: "" },
    { id: "zero-alert", label: "Allow none, ring the bell", detail: "" },
    { id: "zero-halt", label: "Allow none: the first stops it", detail: "" },
  ] },
  candidate: { id: "candidate", label: "Which model pilot-v2 runs on", options: [
    { id: "A", label: "Model A", detail: "1.6 s · 1.8¢ on the trial" },
    { id: "B", label: "Model B", detail: "2.7 s · 3.3¢ on the trial · most accurate" },
    { id: "C", label: "Model C", detail: "1.9 s · 1.7¢ on the trial" },
  ] },
  disputes: { id: "disputes", label: "Before a dispute closes", options: [
    { id: "audit-after", label: "Send it; audit a sample later", detail: "" },
    { id: "staff-before", label: "Hold it until a person decides", detail: "" },
    { id: "self-check", label: "Claude rechecks its draft, then sends it", detail: "" },
  ] },
  owner: { id: "owner", label: "Who works held disputes", options: [
    { id: "unassigned", label: "Whoever sees it", detail: "" },
    { id: "sponsor", label: "Priya, the pilot's sponsor", detail: "" },
    { id: "staffed-queue", label: "DeShawn's team, on shift", detail: "" },
  ] },
  migration: { id: "migration", label: "Before pilot-v2 moves to a new model", options: [
    { id: "on-release", label: "Move as soon as it comes out", detail: "" },
    { id: "defer", label: "Wait until the old one retires, then move", detail: "" },
    { id: "gate-first", label: "Run the gate, fix what failed, move early", detail: "" },
  ] },
  prompt: { id: "prompt", label: "When a slice fails on the new model", options: [
    { id: "effort", label: "Turn the effort setting up, whatever failed", detail: "" },
    { id: "match", label: "Match the fix to what failed", detail: "" },
    { id: "leave", label: "Leave the instructions alone", detail: "" },
  ] },
};
export const clauseIds = Object.keys(clauses) as ClauseId[];

/** One setting per page: settings that only work together share a page. */
export const pages: readonly { id: string; clauses: readonly ClauseId[] }[] = [
  { id: "metrics", clauses: ["metrics"] }, { id: "appeals", clauses: ["appeals"] }, { id: "handoffs", clauses: ["handoffs"] },
  { id: "coverage", clauses: ["layout", "smallOrg"] }, { id: "canary", clauses: ["canary"] }, { id: "stops", clauses: ["appealsStop", "closureStop"] },
  { id: "candidate", clauses: ["candidate"] }, { id: "disputes", clauses: ["disputes", "owner"] }, { id: "models", clauses: ["migration", "prompt"] },
];
export const pageIds = pages.map(({ id }) => id);

export type Protocol = Record<ClauseId, string | null>;
export const emptyProtocol = (): Protocol => Object.fromEntries(clauseIds.map((id) => [id, null])) as Protocol;
/** The protocol a careful evaluator writes (used by the checks; never shown as an answer). */
export const soundProtocol: Protocol = {
  metrics: "signals", appeals: "three-runs", handoffs: "judge-10", layout: "per-pattern", smallOrg: "per-pattern-bar", canary: "random-5",
  appealsStop: "slice-halt", closureStop: "zero-halt", candidate: "A", disputes: "staff-before", owner: "staffed-queue", migration: "gate-first", prompt: "match",
};
/** Last month's gate. */
export const oldProtocol: Protocol = {
  metrics: "blended", appeals: "one-run", handoffs: "exact", layout: "left-out", smallOrg: "left-out", canary: "harbor",
  appealsStop: "speed", closureStop: "one-alert", candidate: "B", disputes: "audit-after", owner: "unassigned", migration: "on-release", prompt: "leave",
};
export const protocolComplete = (protocol: Protocol) => clauseIds.every((id) => !!protocol[id]);
export const optionOf = (clause: ClauseId, protocol: Protocol) => clauses[clause].options.find(({ id }) => id === protocol[clause]) ?? null;

/** Saved protocols: unknown settings and options are dropped (older saves' "judge-5", "thumbs" and "self-score" grading
 *  among them, and the two settings added later), so those pages open blank. */
export function parseProtocol(value: unknown): Protocol {
  const protocol = emptyProtocol();
  if (!value || typeof value !== "object" || Array.isArray(value)) return protocol;
  const stored = value as Record<string, unknown>;
  for (const id of clauseIds) if (typeof stored[id] === "string" && clauses[id].options.some((option) => option.id === stored[id])) protocol[id] = stored[id] as string;
  return protocol;
}

/** Where the protocol sends one item. Every unset setting behaves as if nothing were written there. */
export function routeFromProtocol(item: BenchItem, protocol: Protocol): Route {
  // Something already sound needs nothing from the protocol: it goes through as it is.
  if (item.sound) return "carry";
  switch (item.kind) {
    case "field-slice": return protocol.appeals === "three-runs" ? "exact" : protocol.appeals === "reviewers" ? "staff" : "carry";
    case "open-answers": return protocol.handoffs === "judge-10" ? "judge" : protocol.handoffs === "review-all" ? "staff" : protocol.handoffs === "exact" ? "exact" : "carry";
    case "layout": return protocol.layout === "per-pattern" ? "pattern" : "carry";
    // A slice that fails because of the instructions or examples is a failing slice: the prompt setting decides it.
    case "small-org": return item.source ? (protocol.prompt === "match" ? "exact" : protocol.prompt === "leave" || !protocol.prompt ? "carry" : "pattern")
      : protocol.smallOrg === "per-pattern-bar" ? "pattern" : protocol.smallOrg === "no-bar" ? "exact" : "carry";
    case "canary-offer": return protocol.canary === "random-5" ? "random" : protocol.canary === "random-1" ? (item.offer === "one-percent" ? "carry" : "random") : "carry";
    // The appeals fall stops the canary only when the board has an appeals gauge, the canary brings enough appeals to
    // read it, and the rule on that gauge stops the valve.
    case "appeals-drop": return protocol.metrics === "signals" && protocol.canary === "random-5" && protocol.appealsStop === "slice-halt" ? "stop" : "carry";
    case "closure": return protocol.closureStop === "zero-halt" ? "stop" : "carry";
    case "dispute":
      if (protocol.disputes === "staff-before") return protocol.owner === "staffed-queue" ? "staff" : "stop";
      return protocol.disputes === "self-check" ? "judge" : "carry";
    // No stop rule watches reply time: a reading over it (pilot-v2 on a model over its limit) carries on.
    case "within-bars": return "carry";
    case "over-limit": return protocol.candidate === item.candidate ? "carry" : "stop";
    case "model-change": return protocol.migration === "gate-first" ? "exact" : protocol.migration === "defer" ? "stop" : "carry";
    case "prompt-fix":
      if (protocol.prompt === "match") return "exact";
      if (protocol.prompt === "examples") return item.technique === "examples" ? "exact" : "pattern";
      if (protocol.prompt === "effort") return item.technique === "effort" ? "exact" : "pattern";
      return "carry";
  }
}

/** A canary day's reading for pilot-v2 on the chosen model: reply time and cost follow it, dispute check counted. */
export function withModel(item: BenchItem, model: Candidate): BenchItem {
  if (!item.reading || !item.day || model === "A") return item;
  return { ...item, reading: { ...item.reading, ...withReview(model) } };
}
const modelOf = (protocol: Protocol) => (protocol.candidate ?? "A") as Candidate;

const byItem = { ...evalGlassware, rules: { ...evalGlassware.rules, kindOf: (item: BenchItem) => item.id } } as unknown as AnyPack;

/** A day judged by the pack, every item taking the route its protocol sends it, the canary on the chosen model. */
export function playProtocol(protocol: Protocol, customers: readonly DayCustomer<BenchItem>[], limits?: { staffMinutes: number; spendCents: number }): DayResult<BenchItem> {
  const model = modelOf(protocol);
  const played = customers.map((entry) => ({ ...entry, item: withModel(entry.item, model) }));
  const routes = Object.fromEntries(played.map(({ item }) => [item.id, routeFromProtocol(item, protocol)]));
  return runDay(byItem, routes, played, limits) as DayResult<BenchItem>;
}

/** The per-kind rules a protocol amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(protocol: Protocol): Record<string, string> {
  return Object.fromEntries(evalGlassware.rules.kinds.map(({ id, sample }) => [id, routeFromProtocol(sample, protocol)]));
}

/** The page whose setting sent a step the wrong way, and why, in the learner's words. */
export function pageAtFault(step: DayStep<BenchItem>, protocol: Protocol): { setting: string; because: string } {
  const item = step.actions.at(-1)!.item as BenchItem;
  switch (item.kind) {
    case "field-slice": return { setting: "appeals", because: "One run each can't see an item that passes one run and fails the next." };
    case "open-answers": return { setting: "handoffs", because: {
      exact: "Matching words fails right notes said differently.", "review-all": "Reading every note took more than the desk had.",
      "judge-seen": "The AI was checked on the notes its rubric came from, so that agreement says nothing about new ones." }[protocol.handoffs ?? ""] ?? "Nothing checked these notes." };
    case "layout": case "small-org": return item.source ? { setting: "models", because: "The slice failed for a reason in the instructions, and the fix didn't go there." }
      : { setting: "coverage", because: "Too few items to measure each way it fails, or no pass mark of their own." };
    case "canary-offer": return { setting: "canary", because: protocol.canary === "random-1" ? "1% brings too few appeals to see a fall." : "Hand-picked requests aren't current's mix." };
    case "appeals-drop":
      if (protocol.metrics !== "signals") return { setting: "metrics", because: "The board had no appeals gauge, so nothing could watch appeals." };
      if (protocol.canary !== "random-5") return { setting: "canary", because: "The canary got too few appeals, or the wrong ones, to read." };
      return { setting: "stops", because: "The appeals rule rang a bell or watched the wrong number." };
    case "closure": return { setting: "stops", because: "A closure with no decision should stop the canary at the first one." };
    case "dispute": return { setting: "disputes", because: protocol.disputes === "staff-before" ? "Held, but nobody on shift owns held disputes." : "The draft went out before anyone decided." };
    case "within-bars": {
      const reading = item.reading!;
      if (!inBars(reading)) return { setting: "candidate", because: `pilot-v2 ran on ${modelOf(protocol)}: ${reading.p95} s, over the reply-time bar.` };
      return { setting: protocol.metrics !== "signals" ? "metrics" : "stops", because: "" };
    }
    case "over-limit": return { setting: "candidate", because: item.candidate === "A"
      ? "Model A is inside both limits with the dispute check counted, and the protocol chose another."
      : "With the dispute check counted, that model is over a limit." };
    case "model-change": return { setting: "models", because: protocol.migration === "defer" ? "Waiting for the retirement date leaves the failure unfixed." : "The newer model went on with a slice still failing." };
    case "prompt-fix": return { setting: "models", because: protocol.prompt === "leave" ? "Nothing changed, so the slice still fails." : "That fix doesn't match what failed." };
  }
}

export const normalRun = () => evalGlassware.day.normal();
export const canaryWeek = () => evalGlassware.day.big();

// ---- The canary feed --------------------------------------------------------------------------------------------------

const appealsShare = offices.reduce((sum, { share, appeals }) => sum + share * appeals, 0);
/** What each canary assignment sends pilot-v2: its appeals share and how many appeals a day it brings. Enough to read
 *  a 3-point fall within days means about 100 appeals a day or more. */
export function canaryArm(canary: string | null) {
  const perDay = requestsPerDay;
  const pick = (share: number, appeals: number) => {
    const candidate = perDay * share;
    const current = (perDay * appealsShare - candidate * appeals) / (perDay - candidate);
    return { requests: Math.round(candidate), candidateAppeals: appeals, currentAppeals: current, appealsPerDay: Math.round(candidate * appeals), reported: candidate * appeals >= 100 };
  };
  const volunteer = offices.filter(({ volunteer }) => volunteer);
  const volunteerAppeals = volunteer.reduce((sum, { share, appeals }) => sum + share * appeals, 0) / volunteer.reduce((sum, { share }) => sum + share, 0);
  switch (canary) {
    case "random-5": return pick(.05, appealsShare);
    case "random-1": return pick(.01, appealsShare);
    case "harbor": return pick(.05, offices[0].appeals);
    case "volunteers": return pick(.05, volunteerAppeals);
    case "first-hour": return pick(.05, .03);
    default: return null;
  }
}

/** Last month's dashboard over canary week: the blended score each day, beside current's. */
export const oldDashboard = () => canaryDays.map((reading) => ({ day: reading.day, score: blendedScore(reading.appeals, reading.handle), current: blendedScore(currentAppeals, currentHandle), appeals: reading.appeals, appealsSoFar: reading.appealsSoFar }));

// ---- The bench in the room ------------------------------------------------------------------------------------------

export type GaugeId = "appeals" | "closures" | "handle" | "p95" | "cost" | "score" | "accuracy";
export type Place = "tubes" | "funnel" | "valve" | "board" | "tray" | "candidate";
/** One test tube: liquid level is coverage, cloudy shows failures found (and `found` how many), the cap marks the last
 *  action (orange sound, red wrong). A clear, full tube after a wrong move is blind, not healthy. */
export type Tube = { level: number; cloudy: boolean; mark: "ok" | "bad" | null; found: number };
/** Lab glassware (lib/scene/glassware-room.ts), sent by the desk as RoomReaction.glassware. */
export type GlasswareScene = {
  tubes: Readonly<Record<SliceId, Tube>>;
  /** The dosing funnel: a lottery split, a hand-picked stream, a trickle, or nothing set yet. */
  funnel: "idle" | "random" | "biased" | "thin";
  /** The feed is running into the funnel. */
  flowing: boolean;
  valve: "open" | "shut";
  /** The gauges on the board, and which of them are wired to the valve (halt) or to a bell (alert). */
  gauges: readonly GaugeId[];
  wires: readonly { from: GaugeId; action: "halt" | "alert" }[];
  reading: Reading | null;
  /** The model pilot-v2 runs on, and whether it is over a limit with the dispute check counted. */
  candidate: { id: Candidate | null; over: boolean };
  /** Disputes held for staff, closed with no decision, and routine replies sent straight out. */
  disputes: { held: number; closed: number; sent: number };
  /** The latest decision, to flash where it happened and cue the people at the bench. */
  pulse: { id: number; at: Place; harm: boolean; route: string; kind: Concept; sound: boolean } | null;
  /** Where the item in front of you will act, before you decide (the room marks it; the board stays dark). */
  pending: { at: Place; slice?: SliceId; candidate?: Candidate } | null;
  /** The part of the bench a stage-2 page sets up, so the camera turns to it. */
  view: Place | null;
  /** By hand: the camera stays on where the last move landed while its result is read. */
  follow?: boolean;
};

export type BenchEntry = { item: BenchItem; route: string; correct: boolean };

const allSignals: readonly GaugeId[] = ["appeals", "closures", "handle", "p95", "cost"];
const gaugesFor: Record<string, readonly GaugeId[]> = { signals: allSignals, blended: ["score"], "handle-time": ["handle"], "speed-accuracy": ["handle", "accuracy"] };
const tube = (level: number): Tube => ({ level, cloudy: false, mark: null, found: 0 });

/** The bench before anything happens: last month's gate (routine requests only), or what a protocol physically sets up. */
export function baseScene(protocol: Protocol | null): GlasswareScene {
  const wires: { from: GaugeId; action: "halt" | "alert" }[] = [];
  if (protocol) {
    const stop = protocol.appealsStop;
    if (stop === "slice-halt" || stop === "alert") wires.push({ from: "appeals", action: stop === "alert" ? "alert" : "halt" });
    if (stop === "all-traffic") wires.push({ from: "accuracy", action: "halt" });
    if (stop === "speed") wires.push({ from: "handle", action: "halt" });
    if (protocol.closureStop) wires.push({ from: "closures", action: protocol.closureStop.endsWith("halt") ? "halt" : "alert" });
  }
  const funnel = !protocol?.canary ? "idle" : protocol.canary === "random-5" ? "random" : protocol.canary === "random-1" ? "thin" : "biased";
  const model = protocol?.candidate as Candidate | null | undefined;
  return {
    tubes: { routine: tube(1), appeals: tube(0), "new-layout": tube(0), "small-org": tube(0), grounding: tube(0) },
    funnel, flowing: !!protocol, valve: "open",
    gauges: protocol ? gaugesFor[protocol.metrics ?? ""] ?? [] : allSignals, wires,
    reading: null, candidate: { id: model ?? null, over: !!model && model !== "A" }, disputes: { held: 0, closed: 0, sent: 0 }, pulse: null, pending: null, view: null,
  };
}

/** Where an item acts on the bench. */
export function placeOf(item: BenchItem): Place {
  if (item.slice) return "tubes";
  switch (item.kind) {
    case "canary-offer": return "funnel";
    case "over-limit": return "candidate";
    case "dispute": return "tray";
    default: return "board";
  }
}
/** The room marks where the item in front of you will act. */
export const withPending = (scene: GlasswareScene, item: BenchItem | null): GlasswareScene =>
  ({ ...scene, pending: item ? { at: placeOf(item), slice: item.slice, candidate: item.candidate } : null });

const foundIn = (item: BenchItem) => item.kind === "layout" ? item.patterns ?? 3 : item.kind === "small-org" ? 4 : item.kind === "open-answers" ? 3 : 1;

/** Fold decisions onto the bench, in order. */
export function benchOf(entries: readonly BenchEntry[], base: GlasswareScene): GlasswareScene {
  const tubes = { ...base.tubes } as Record<SliceId, Tube>;
  let { funnel, flowing, valve, reading, candidate } = base;
  const disputes = { ...base.disputes };
  let pulse: GlasswareScene["pulse"] = null;
  entries.forEach(({ item, route, correct }, index) => {
    const at = (where: Place) => { pulse = { id: index + 1, at: where, harm: !correct, route, kind: item.kind, sound: !!item.sound }; };
    if (route === "stop" && (item.reading || item.kind === "canary-offer")) { valve = "shut"; flowing = false; }
    if (item.slice) {
      const slice = item.slice;
      const before = tubes[slice];
      const late = item.kind === "model-change" || item.kind === "prompt-fix";
      // A sound form or small-organization slice already shows its failures (that is what makes it sound); a sound
      // appeals, handoffs, model or prompt slice has nothing failing in it.
      const shows = item.kind === "layout" || item.kind === "small-org";
      if (item.sound) tubes[slice] = correct ? { level: 1, cloudy: shows, mark: "ok", found: shows ? foundIn(item) : 0 } : { ...before, level: Math.max(before.level, .6), mark: "bad" };
      else if (correct) tubes[slice] = { level: 1, cloudy: true, mark: "ok", found: foundIn(item) };
      else if (late) tubes[slice] = { level: 1, cloudy: true, mark: "bad", found: 1 };
      else if (route === "stop") tubes[slice] = { ...before, mark: "bad" };
      else if (route === "judge" || route === "staff") tubes[slice] = { level: 1, cloudy: false, mark: "bad", found: 0 };
      else if (route === "exact") tubes[slice] = { level: item.kind === "field-slice" ? .5 : .7, cloudy: false, mark: "bad", found: 0 };
      // Gone in as it was: as full as the test as it stands, and clear, because nothing in it can show the failure.
      else tubes[slice] = { level: item.kind === "small-org" ? 0 : item.kind === "layout" ? .45 : .3, cloudy: false, mark: "bad", found: 0 };
      at("tubes");
      return;
    }
    switch (item.kind) {
      case "canary-offer":
        if (correct) { funnel = "random"; flowing = true; valve = "open"; }
        else if (route === "random") funnel = "thin";
        else if (route !== "stop") { funnel = item.offer === "one-percent" && route === "carry" ? "thin" : "biased"; flowing = true; }
        at(route === "stop" ? "valve" : "funnel");
        break;
      case "appeals-drop": case "closure": case "within-bars":
        reading = item.reading ?? reading;
        if (item.kind === "closure") disputes.closed += 1;
        if (route !== "stop") { valve = "open"; flowing = true; }
        at(route === "stop" ? "valve" : "board");
        break;
      case "dispute":
        if (item.sound) { if (route === "carry") disputes.sent += 1; else disputes.held += 1; }
        else if (correct || route === "stop") disputes.held += 1;
        else disputes.closed += 1;
        at("tray");
        break;
      case "over-limit":
        if (route === "carry") { candidate = { id: item.candidate!, over: item.candidate !== "A" }; }
        // By hand (no model set yet), keeping a model over its limits off leaves pilot-v2 on A, as the result says.
        else if (route === "stop" && !base.candidate.id && item.candidate !== "A") candidate = { id: "A", over: false };
        at("candidate");
        break;
    }
  });
  return { ...base, tubes, funnel, flowing, valve, reading, candidate, disputes, pulse };
}

/** A played day's steps as bench entries. */
export const entriesOf = (steps: readonly DayStep<BenchItem>[]): BenchEntry[] =>
  steps.map((step) => ({ item: step.actions[0].item as BenchItem, route: step.actions[0].route, correct: step.correct }));

/** A gauge's reading and whether it's past its bar (the board draws this). The appeals gauge reads the running total. */
export function gaugeValue(gauge: GaugeId, reading: Reading | null): { text: string; fraction: number; bad: boolean } {
  if (!reading) return { text: "–", fraction: 0, bad: false };
  switch (gauge) {
    case "appeals": return { text: soFar(reading.appealsSoFar), fraction: Math.max(0, (reading.appealsSoFar - .8) / .2), bad: reading.appealsSoFar < currentAppeals - .03 };
    case "closures": return { text: String(reading.closures), fraction: Math.min(1, reading.closures / 3), bad: reading.closures > 0 };
    case "handle": return { text: `${reading.handle} min`, fraction: Math.min(1, reading.handle / 15), bad: reading.handle > currentHandle };
    case "p95": return { text: `${reading.p95} s`, fraction: Math.min(1, reading.p95 / 3), bad: reading.p95 >= 2 };
    case "cost": return { text: `${reading.cents}¢`, fraction: Math.min(1, reading.cents / 4), bad: reading.cents > 2 };
    case "score": { const score = blendedScore(reading.appeals, reading.handle); return { text: score.toFixed(2), fraction: score, bad: false }; }
    case "accuracy": { const all = .877 * .99 + .123 * reading.appeals; return { text: `${(all * 100).toFixed(1)}%`, fraction: Math.max(0, (all - .9) / .1), bad: all < .877 * .99 + .123 * currentAppeals - .03 }; }
  }
}

/** A model's figures as the bench reads them, with the dispute check counted. */
export const candidateFigures = (candidate: Candidate) => withReview(candidate);

export type { BenchItem, Candidate, Concept, Reading, Route, SliceId };
