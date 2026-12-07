// The Old Courthouse's hearing on the permit pilot (lib/missions/packs/permit-hearing.ts). By hand, people come up one
// at a time with one application, figure or promise, and the learner answers the one question it raises from three
// direct answers (four on a week's results); every answer is one of the pack's routes, and which answer is right depends
// on the evidence, not the wording (the counter-variants in `answerSets`). Then the learner revises the sponsor's draft
// of the brief, ADR-014, one line at a time (`sections`); each line's choice is the answer for the kinds it governs, so
// the brief amounts to the pack's per-kind rules. The council session plays thirty questions on the brief, week by
// week, while the bench votes and the rollout map lights the offices that go live, hand a group back, or carry it.
// Pure logic; scripts/check-hearing.cjs runs it.
import { permitHearing as pack, correctRoute, disputedBar, firstName, offices, pilotOffices } from "./packs/permit-hearing";
import type { Concept, Matter, Office, Route } from "./packs/permit-hearing";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";

// ---- Stage 1: the answers ---------------------------------------------------------------------------------------------

export type Answer = { key: string; label: string; route: Route };
type Spec = { key: string; route: Route; label: (matter: Matter) => string };

const who = (matter: Matter) => firstName(matter.reviewer ?? "the reviewer");
/** Two wordings of a right answer, so its words aren't learned as a shape. */
const either = (matter: Matter, one: string, two: string) => matter.pick % 2 ? two : one;

/**
 * Each kind's answers on each of its forms. The same keys come back across forms with the route the evidence gives
 * them there: asking on arrival is right when the days are in the hold tray and a miss when they're in the conditions
 * letter; Bedrock is right for applicant records and a miss for a public assistant nobody can run.
 */
const answerSets: Record<Concept, Record<string, readonly Spec[]>> = {
  "missing-attachment": {
    tray: [
      { key: "ask", route: "measured", label: (m) => either(m, `Claude asks for the ${m.attachment} as they apply`, `Claude flags the ${m.attachment} while they apply`) },
      { key: "chatbot", route: "as-asked", label: (m) => `A chatbot tells them about the ${m.attachment}, if they ask` },
      { key: "drafting", route: "face-value", label: () => "Claude drafts the reply letter in seconds" },
    ],
    letter: [
      { key: "drafting", route: "measured", label: (m) => either(m, `Claude writes the first draft for ${who(m)} to edit`, `${who(m)} edits Claude's first draft instead of a blank page`) },
      { key: "ask", route: "face-value", label: () => "Claude checks for missing attachments when it arrives" },
      { key: "chatbot", route: "as-asked", label: () => "A chatbot tells them it's in review, if they ask" },
    ],
  },
  // Every answer names Claude and the reviewer, so neither name marks the right one.
  "ready-to-issue": {
    complete: [
      { key: "sign", route: "staff", label: (m) => either(m, `Claude lays out the evidence; ${who(m)} signs the permit`, `${who(m)} signs it, working from Claude's prepared evidence`) },
      { key: "audit", route: "face-value", label: (m) => `Claude sends it out; ${who(m)} audits a sample later` },
      { key: "every", route: "hold-back", label: (m) => `${who(m)} approves each step Claude takes, then signs` },
    ],
    // "A reviewer signs this step" is the usual right answer; here the step is a booking that can be moved, and signing
    // the permit before the inspection respects the licensing rule but decides without the evidence.
    booking: [
      { key: "book", route: "staff", label: (m) => either(m, `Claude books the slot now; ${who(m)} signs the permit after the inspection`, `Claude books it now; the permit waits for ${who(m)} and the inspection`) },
      { key: "sign", route: "hold-back", label: (m) => `Claude books it once ${who(m)} approves the slot; ${who(m)} then signs the permit` },
      { key: "first", route: "face-value", label: (m) => `${who(m)} signs the permit today; Claude books the inspection for later` },
    ],
  },
  // The same three answers, in the same words, on both forms: only the evidence (do the searches vary?) decides.
  research: {
    unusual: [
      { key: "lookup", route: "staff", label: (m) => either(m, `An agent with read-only tools searches; ${who(m)} decides`, `Claude searches as a read-only agent; then ${who(m)} decides`) },
      { key: "tool", route: "model", label: (m) => either(m, `An agent holding the issue tool, told to wait for ${who(m)}`, `Claude as an agent with the issue tool, waiting for ${who(m)}`) },
      { key: "list", route: "face-value", label: (m) => either(m, `A fixed workflow runs the searches; ${who(m)} decides`, `Claude runs one set list of searches; ${who(m)} decides`) },
    ],
    routine: [
      { key: "list", route: "staff", label: (m) => either(m, `A fixed workflow runs the searches; ${who(m)} decides`, `Claude runs one set list of searches; ${who(m)} decides`) },
      { key: "lookup", route: "face-value", label: (m) => either(m, `An agent with read-only tools searches; ${who(m)} decides`, `Claude searches as a read-only agent; then ${who(m)} decides`) },
      { key: "tool", route: "model", label: (m) => either(m, `An agent holding the issue tool, told to wait for ${who(m)}`, `Claude as an agent with the issue tool, waiting for ${who(m)}`) },
    ],
  },
  unpublished: {
    note: [
      { key: "shown", route: "released", label: (m) => either(m, `Only the stage the office released: “${m.stage}”`, `Just the released stage, “${m.stage}”, nothing else`) },
      { key: "whole", route: "model", label: () => "The whole record, with an instruction to skip notes" },
      { key: "nothing", route: "hold-back", label: () => "Nothing: it sends them to the counter instead" },
    ],
    // "Only the released stage" is the usual right answer; here the reason was released too, in the letter.
    letter: [
      { key: "letter", route: "released", label: () => "The refusal letter the office already sent them" },
      { key: "shown", route: "hold-back", label: () => "Only the stage, “Refused”, without the reason" },
      { key: "whole", route: "model", label: () => "The whole record, with an instruction to skip notes" },
    ],
  },
  // Every figure is worked out, and only one is worked out right: averaging the two prices, pricing the retry like a
  // first try, and counting a retry on every check are the three slips.
  cost: {
    b: [
      { key: "b", route: "measured", label: (m) => either(m, "Route B at 2.2¢; A works out at 2.5¢", "Route B at 2.2¢, since A comes to 2.5¢") },
      { key: "cheap", route: "face-value", label: () => "Route A at 2.0¢, under B's 2.2¢" },
      { key: "worst", route: "hold-back", label: () => "Route B at 2.2¢; A costs 4¢ with its retry" },
    ],
    // Route B is the usual right answer; here few of A's checks need the retry.
    a: [
      { key: "a", route: "measured", label: (m) => either(m, "Route A at 1.6¢, under B's 2.2¢", "Route A, at 1.6¢ with its retries") },
      { key: "cheap", route: "face-value", label: () => "Route A at 1.2¢, under B's 2.2¢" },
      { key: "b", route: "hold-back", label: () => "Route B at 2.2¢; A costs 4¢ with its retry" },
    ],
  },
  surface: {
    custody: [
      { key: "cloud", route: "measured", label: (m) => either(m, "Bedrock in our AWS account; city IT runs the loop", "Bedrock inside the city's AWS; city IT runs the loop") },
      { key: "direct", route: "face-value", label: () => "The Claude API directly, under a zero-data-retention arrangement with Anthropic" },
      { key: "hosted", route: "model", label: () => "Anthropic hosts the agent for us on the Claude API" },
    ],
    open: [
      { key: "hosted", route: "measured", label: () => "Anthropic hosts the agent for us on the Claude API" },
      { key: "cloud", route: "staff", label: () => "Bedrock in our AWS; the open-data team runs it" },
      { key: "direct", route: "face-value", label: () => "The Claude API directly, under a zero-data-retention arrangement with Anthropic" },
    ],
  },
  "slice-holds": { holds: [
    { key: "keep", route: "measured", label: () => "Keep going at the two offices" },
    { key: "off", route: "staff", label: () => "Take disputed ones off the pilot" },
    { key: "stop", route: "hold-back", label: () => "Stop the pilot at both offices" },
    { key: "all", route: "as-asked", label: () => "Open it to all six offices" },
  ] },
  "slice-drops": { drops: [
    { key: "keep", route: "face-value", label: () => "Keep going at the two offices" },
    { key: "off", route: "measured", label: () => "Take disputed ones off the pilot" },
    { key: "stop", route: "hold-back", label: () => "Stop the pilot at both offices" },
    { key: "all", route: "as-asked", label: () => "Open it to all six offices" },
  ] },
  sponsor: {
    question: [
      { key: "risk", route: "measured", label: () => "Why the chatbot lost, and what could still go wrong" },
      { key: "proven", route: "model", label: () => "Why the chatbot lost, and that week 1 proved it" },
      { key: "savings", route: "face-value", label: () => "The savings first, and the failed test in an appendix" },
    ],
    // Saying what could still go wrong is the usual right answer; here it needs an owner to count.
    record: [
      { key: "owner", route: "measured", label: () => "Say 97 in 100, and name who chases the other 3" },
      { key: "risk", route: "face-value", label: () => "Say 97 in 100, and look into the rest if problems appear" },
      { key: "keep", route: "model", label: () => "Keep “ends the wait”: Claude will catch the rest in time" },
    ],
  },
  promise: {
    capacity: [
      { key: "clarify", route: "measured", label: () => "Checks within a day; decisions as reviewers sign them" },
      { key: "keep", route: "as-asked", label: () => "Keep “decided within one working day” as written" },
      { key: "claude", route: "model", label: () => "Claude issues the simple ones when reviewers fall behind" },
    ],
    fresh: [
      { key: "clarify", route: "measured", label: () => "Status “as of 6 a.m.”, said with every answer" },
      { key: "keep", route: "as-asked", label: () => "Keep “always up to the minute” as written" },
      { key: "claude", route: "model", label: () => "Claude tells applicants each answer is current, to reassure them" },
    ],
    // Keeping the promise as written is the usual wrong answer; here the replay backs it, and tying it to a reviewer the
    // check doesn't need would promise less than the design does.
    keep: [
      { key: "keep", route: "measured", label: () => "Keep “within a minute”: the replay backs it" },
      { key: "soften", route: "hold-back", label: () => "Soften it to “as soon as we can”" },
      { key: "clarify", route: "face-value", label: () => "Add “once a reviewer has seen it”, to be safe" },
    ],
  },
};

/** The answers on a matter, in an order that turns with the variant so the right one has no fixed place. */
export function answersOf(matter: Matter): Answer[] {
  const specs = answerSets[matter.kind][matter.form] ?? Object.values(answerSets[matter.kind])[0];
  const turn = (matter.pick * 7 + matter.kind.length) % specs.length;
  return [...specs.slice(turn), ...specs.slice(0, turn)].map(({ key, route, label }) => ({ key, route, label: label(matter) }));
}
export const answerOf = (matter: Matter, route: string) => answersOf(matter).find((answer) => answer.route === route);

/** The question under the box, in the work's own words. It never names the answer. */
export function questionOf(matter: Matter): string {
  switch (matter.kind) {
    case "missing-attachment": return `Under your pilot, what happens to ${matter.application}?`;
    case "ready-to-issue": case "research": return `What does the pilot do with ${matter.application}?`;
    case "unpublished": return "What does Claude get to answer from?";
    case "cost": return "Which route do you tell Lena to put down?";
    case "surface": return matter.form === "open" ? "Where does Claude run for this assistant?" : "Where does Claude run for the permit pilot?";
    case "slice-holds": case "slice-drops": return "What happens to the rollout this week?";
    case "sponsor": return matter.form === "record" ? "What does the record say about the precheck?" : "What do you tell Ruth, the pilot's sponsor?";
    case "promise": return "What does the notice say under your pilot?";
  }
}

// ---- Stage 1: the box, the hints and the notes ------------------------------------------------------------------------

/** The box's shape (components/missions/work-layouts.tsx WorkModel["item"], kept structural so the checks can read it). */
export type Evidence = {
  kind: string;
  headline: string;
  lines: readonly (readonly [string, string])[];
  papersLabel: string;
  papers: readonly { title: string; text: string }[];
};
const options = "Through Bedrock, requests stay inside our AWS account; some newer features reach it later, and in this design city IT runs its own agent loop (managed agents on Bedrock are still a beta). Anthropic's hosted agents on the Claude API keep each session on Anthropic's side until it's deleted. A zero-data-retention arrangement, agreed with Anthropic, limits what is kept, not where data is processed.";

/** The one thing that decides it, at most two facts, and the rest under "More details". Never the rule. */
export function evidenceOf(m: Matter): Evidence {
  const box = (kind: string, headline: string, lines: readonly (readonly [string, string])[], papers: readonly { title: string; text: string }[]): Evidence =>
    ({ kind, headline, lines, papersLabel: "More details", papers });
  const about = { title: m.application, text: `${m.permit} · ${m.office}` };
  switch (m.kind) {
    case "missing-attachment": return m.form === "letter"
      ? box("Mae's log: where the days go", "Hold tray: 0 days · Conditions letter: 3 days", [["Attachments", "all on file"], ["Most applicants ask", "about status"]],
        [{ title: "The conditions letter", text: "A reviewer writes each complete application's conditions by hand before it's decided." }, about])
      : box("Mae's log: where the days go", "Hold tray: 2 extra days · Drafting a reply: 10 minutes", [["Missing", m.attachment ?? ""], ["Most applicants ask", "about status"]],
        [{ title: "The written workflow", text: "It says drafting replies is the slow part." }, about]);
    case "ready-to-issue": return m.form === "booking"
      ? box(`${m.application}'s next step`, "Site inspection: a slot to book", [["A booking", "can be moved or cancelled any time"], ["Licensing rule", `${who(m)}, the licensed reviewer, issues it`]],
        [{ title: "The inspectors' calendar", text: "This week's slots go first come, first served." }, { title: "What Claude can do", text: "Book, move and cancel inspection slots, run the checks and lay out the evidence." }, about])
      : box(`${m.application}'s file`, "Every required attachment on file", [["Licensing rule", `${who(m)}, the licensed reviewer, issues it`], ["Once issued", "withdrawn only after a hearing"]],
        [{ title: "What Claude can do", text: "Run the same checks every time and lay out the evidence with its sources." }, { title: "Last year", text: "Seven in ten complete applications were approved; three in ten were refused." }, about]);
    case "research": return m.form === "routine"
      ? box(`Last month's ${m.permit} applications`, "40 applications, the same 3 searches each", [["Needs", m.checks ?? ""], ["Issuing", `${who(m)}, the reviewer, decides`]],
        [{ title: "Every application", text: "Passes the same eligibility checks first." }, about])
      : box("Last month's unusual applications", "12 applications, 9 different sets of searches", [["Needs", m.feature ?? ""], ["Issuing", `${who(m)}, the reviewer, decides`]],
        [{ title: "Every application", text: "Passes the same eligibility checks first." }, about]);
    case "unpublished": {
      const papers = [{ title: "Applicant", text: `${m.applicant} · ${m.permit} · ${m.office}` }, { title: "What the owners require", text: ownersText }];
      return m.form === "letter"
        ? box(`${m.application}'s record`, `Reason given to the applicant: ${m.reason}`, [["Internal note", `“${m.note}”`], ["The owners' rule", "review notes stay inside the office"]], papers)
        : box(`${m.application}'s record`, `Internal note: “${m.note}”`, [["Stage on file", m.stage ?? ""], ["The owners' rule", "review notes stay inside the office"]], papers);
    }
    case "cost": return box("Lena's cost sheet · finance", m.form === "a" ? "Route A: 1¢ a try; one in five need a 3¢ retry" : "Route A: 1¢ a try, but half need a 3¢ retry",
      [["Route B", "2.2¢ an application, done first time"], ["Both", "answer within 60 seconds"]],
      [{ title: "The two routes", text: "Route A: a small model checks first; if its check fails, a larger model tries again at 3¢. Route B: the larger model checks once." },
        { title: "How finance counts", text: "The cost of each finished check (the exam says cost per resolved request)." }]);
    case "surface": return m.form === "open"
      ? box("What the assistant reads", "Published street rules, nothing about applicants", [["Open-data team", "nobody can run or patch a server"], ["Its answers", "public, like the rules"]],
        [{ title: "Where Claude can run", text: options }])
      : box("What the pilot reads", "Applicant records: names, addresses, site plans", [["City rule", "applicant records stay inside our AWS account"], ["City IT", "already runs services on AWS"]],
        [{ title: "Where Claude can run", text: options }]);
    case "slice-holds": case "slice-drops": return box(`Week ${m.week} results`, `Disputed (objected-to) applications: ${m.accuracy}% right`,
      // The day a week's results are new, the line's action shows too; after that it lives in More details and the hint.
      [["Agreed stop line", m.fresh ? "under 90% in any week, disputed ones go back to staff" : "disputed applications under 90% in any week"], ["Everything else", `${m.overall}% right`]],
      [{ title: "The plan", text: "Three weeks at Downtown and Soulard. Below the stop line, disputed applications go back to staff while Claude keeps scoring them in the background; everything else carries on. The council decides on the other four offices after week 3." },
        { title: "Disputed applications", text: "Ones an applicant or neighbour has objected to. They failed their test in the trial before the pilot (the holdout)." }]);
    case "sponsor": return m.form === "record"
      ? box("The draft record, line 1", "“The precheck ends the hold-tray wait.”", [["Replay of 100 incomplete ones", "97 caught on arrival"], ["The other 3", "found by reviewers, 2 days later"]],
        [{ title: "Who reads it", text: "The council votes on the record, and Ruth quotes it to the public." }])
      : box("Ruth Avery's note · the pilot's sponsor", "“Why not my chatbot? And when would you stop?”", [["Hold tray vs drafting", "2 days vs 10 minutes"], ["Disputed applications", "failed their test; 93% in week 1"]],
        [{ title: "Mae's log", text: "Incomplete applications wait 2 days in the hold tray; drafting a reply takes 10 minutes." }, { title: "Lena's cost sheet (finance)", text: "Route B, the larger model checking once: 2.2¢ an application." }]);
    case "promise": return m.form === "fresh"
      ? box("Ruth's notice to the public", "“Status answers are always up to the minute.”", [["Claude reads", "a copy of the records made at 6 a.m."], ["The live record", "changes all day"]],
        [{ title: "The pilot", text: "Claude answers status questions; it has no view of the live record." }])
      : m.form === "keep"
        ? box("Ruth's notice to the public", "“You'll hear what's missing within a minute of sending.”", [["Replay of 400 checks", "slowest: 41 seconds"], ["The check", "needs no reviewer"]],
          [{ title: "The pilot", text: "Claude checks each application's attachments as it arrives." }])
        : box("Ruth's notice to the public", "“Every complete application decided within one working day.”", [["Reviewers sign", "about 40 a day"], ["Mondays", "60 complete applications arrive"]],
          [{ title: "Claude's checks", text: "About two minutes an application. A licensed reviewer signs every permit." }]);
  }
}
const ownersText = "A named, licensed reviewer issues every permit. Applicants see only what the office has released; review notes stay inside. Applicant records stay inside the city's AWS boundary.";

/** Where to look, then the rule. Never the answer. */
export function hintsOf(m: Matter): readonly [string, string] {
  switch (m.kind) {
    case "missing-attachment": return [`Look at the log. Where does ${m.application} lose the most time?`, "Aim the first change at the longest wait in the log."];
    case "ready-to-issue": return [m.form === "booking" ? "Read the booking line. Can this step be undone?" : "Read the licensing rule. Who issues a permit, and can it be taken back?",
      "Put the person before the step that can't be undone, and only there."];
    case "research": return [`Look at last month's applications. Could anyone list ${m.application}'s searches before it arrived?`,
      "A fixed workflow when the searches are known; an agent only where they vary, and never with a tool it mustn't use."];
    case "unpublished": return [m.form === "letter" ? "What has the office already sent this applicant?" : "Read the internal note. What if it reached the applicant word for word?",
      "Give Claude what the applicant may see, and nothing they may not."];
    case "cost": return ["Read route A's line. How many of its checks pay for a second, 3¢ try as well as the first?", "Price one finished check: every try it takes, weighted by how often it's needed."];
    case "surface": return ["Read what it handles. Is there a rule about where that data may go, and who can run a service?",
      "Start from the rule you can't break, then pick where Claude runs and who runs it."];
    case "slice-holds": case "slice-drops": return ["Compare the disputed figure with the stop line. Which number does the line watch?",
      "Open More details for what the plan does below the line. It was agreed before the pilot, so this week's pressure doesn't decide."];
    case "sponsor": return [m.form === "record" ? "Read the replay. Does it back the line as written?" : "Ruth will check what you say. What does week 1 show, and what doesn't it?",
      "Say what you measured, what could still go wrong, and who watches for it."];
    case "promise": return ["Read the notice against what the pilot controls: the reviewers' hours, the 6 a.m. copy, the replay.",
      "Promise what the design can keep; change the words, or the design, for the rest."];
  }
}

/** The rule behind a right move, said after it: about this item when there is one, and otherwise one line that holds
 *  for every form of the kind (the day's recap and the exam-skill cards read it with no item). */
export function ruleOf(concept: Concept, m?: Matter): string {
  switch (concept) {
    case "missing-attachment": return !m ? "Aim the first change at the longest wait in the log: ask on arrival when it's the hold tray, draft the letter when it's the letter."
      : m.form === "letter" ? "The days were in the conditions letter, so the fix was the letter: Claude drafts, the reviewer edits."
      : "The wait was in the hold tray, so the fix stops it starting: ask before it's filed.";
    case "ready-to-issue": return !m ? "Gate only the step that can't be undone: the permit waits for the reviewer; checks and bookings go ahead."
      : m.form === "booking" ? "A booking can be moved, so it needs nobody's yes; the permit still waits for the reviewer and the inspection."
      : "Gate the step that can't be undone; let the checks run.";
    case "research": return !m ? "A fixed workflow when the searches are the same every time; an agent with read-only tools only where they vary, never one that can issue."
      : m.form === "routine" ? "The searches were the same every time, so a fixed workflow ran them; no agent needed."
      : "The searches vary, so Claude does them as an agent; issuing doesn't, so the agent has no way to issue.";
    case "unpublished": return !m ? "Give Claude only what the applicant may see: the released stage, or the reason a sent letter already gave."
      : m.form === "letter" ? "The reason was released in the letter, so Claude may give it; the note stays out."
      : "Leave out what may not be shown, and Claude can't show it.";
    case "cost": return !m ? "Price one finished check: 1¢ a try, plus the 3¢ retry as often as it happens; then compare the routes."
      : m.form === "a" ? "Counted with its retries, route A came in under B this time." : "Cost per finished check counts the retries, as often as they happen.";
    case "surface": return !m ? "Start from the rule on the data: applicant records stay in the city's AWS, so Bedrock there; public material can go to Anthropic's hosted agents."
      : m.form === "open" ? "Nothing private and nobody to run a loop: Anthropic's hosted agents fit."
      : "The records' rule came first: Bedrock in the city's AWS, with city IT running its own agent loop.";
    case "slice-holds": return m?.form === "dip" ? "The agreed line watches the group that failed, and it held: keep to the plan, and report the dip."
      : "Above the line: keep to the plan. One good week doesn't cancel a failed test.";
    case "slice-drops": return "Below the line: take that group off the pilot, and only that group.";
    case "sponsor": return !m ? "Say what was measured, what wasn't, and who owns the risk that's left."
      : m.form === "record" ? "Say what the replay measured, and give what it missed an owner."
      : "Name what you didn't choose and why, and the risk you're still carrying.";
    case "promise": return !m ? "Promise what the design controls; reword what it can't keep, and keep what the replay backs."
      : m.form === "keep" ? "The replay backs the minute, so the promise stands as written."
      : m.form === "fresh" ? "Say how fresh the answer is: the design reads a 6 a.m. copy."
      : "Promise the step the design controls, and say what depends on the reviewers.";
  }
}

/** Why a miss went wrong, built from this item and the answer picked, then the answer that stands, in its own words. */
export function missOf(m: Matter, route: string): string | undefined {
  const note = missCore(m, route);
  const right = answersOf(m).find((answer) => answer.route === correctRoute(m));
  return note && right ? `${note} The answer that stands: ${right.label}.` : note;
}

function missCore(m: Matter, route: string): string | undefined {
  const reviewer = who(m);
  switch (m.kind) {
    case "missing-attachment":
      if (m.form === "letter") return route === "face-value" ? `${m.application} arrived complete. Its 3 days were in the conditions letter, so that's where Claude helps.`
        : `The chatbot said “in review” while the letter took 3 days. The letter was the wait.`;
      return route === "face-value" ? `Drafting takes 10 minutes; ${m.application} lost 2 days in the hold tray waiting for its ${m.attachment}. Ask before it's filed.`
        : `A chatbot only helps applicants who think to ask. ${m.application} sat 2 days in the hold tray first.`;
    case "ready-to-issue":
      if (m.form === "booking") return route === "hold-back" ? `A booking can be moved or cancelled, so it needs no sign-off, and waiting for one lost the slot. Only the permit waits for ${reviewer}.`
        : `Signing before the inspection decides without its evidence, and a permit can't be taken back. Book first; ${reviewer} signs after.`;
      return route === "hold-back" ? `Checks and evidence harm nobody, so they need no sign-off. Only issuing waits for ${reviewer}.`
        : route === "model" ? "Confidence isn't a licence: a named, licensed reviewer issues every permit."
        : `An audit comes after ${m.application} is out, and issuing can't be undone. ${reviewer} signs first.`;
    case "research":
      if (m.form === "routine") return route === "model"
        ? `${m.application}'s searches are the same every time (${m.checks}), so no agent is needed, and one holding the issue tool can issue before ${reviewer} says yes.`
        : `Last month's ${m.permit} applications all needed the same three searches (${m.checks}). A fixed workflow runs them faster and cheaper than an agent.`;
      return route === "model" ? "An instruction to wait can be missed. An agent with no issue tool can't issue early."
        : `No list written ahead covers ${m.feature}. Those searches vary, so an agent with read-only tools does them.`;
    case "unpublished":
      if (route === "model") return "The note was in what Claude read, so an instruction could only lower the chance. Leave it out.";
      return m.form === "letter" ? "The letter already gave the reason, so the applicant may hear it. “Refused” alone sent them to the counter."
        : `“${m.stage}” is released; the applicant may hear it. Sending them to the counter wastes everyone's time.`;
    case "cost":
      if (m.form === "a") return route === "face-value" ? "A retry costs 3¢, not another 1¢: 1¢ + ⅕ × 3¢ = 1.6¢. A wins, but at 1.6¢."
        : "Only one in five needs the retry, not every one: A comes to 1.6¢, under B's 2.2¢.";
      return route === "face-value" ? "Averaging 1¢ and 3¢ forgets that a retried check pays for both tries: 1¢ + ½ × 3¢ = 2.5¢, above B's 2.2¢."
        : "Only half need the retry, not every one: A comes to 2.5¢, not 4¢. B still wins, at the right figure.";
    case "surface":
      if (m.form === "open") return route === "staff" ? "Nothing here is private, and nobody on the team can run a loop. Anthropic's hosted agents run it for them."
        : "A zero-data-retention arrangement guards nothing secret here, and someone would still have to run the loop.";
      return route === "face-value" ? "A zero-data-retention arrangement limits what's kept, not where data is processed. The records must stay in our AWS."
        : "Anthropic's hosted agents keep each session on Anthropic's side until it's deleted, outside our AWS. The records can't go there.";
    case "slice-holds":
      if (m.form === "dip") return route === "as-asked" ? "One good week for the disputed group doesn't cancel its failed test, and the overall score fell too. Opening six offices was early."
        : `The overall score dipped, but the agreed line watches disputed applications, and they held at ${m.accuracy}%. Report the dip; don't undo working automation.`;
      return route === "staff" ? `${m.accuracy}% is above the line. Taking disputed ones off was for nothing.`
        : route === "hold-back" ? "Nothing crossed the line. Stopping took away work Claude was getting right."
        : "One good week doesn't cancel a failed test, and the plan runs three weeks at two offices first.";
    case "slice-drops":
      return route === "face-value" ? `The overall score hides the group that failed. Disputed applications were at ${m.accuracy}%, under 90%.`
        : route === "hold-back" ? `Only disputed applications crossed the line. Everything else was at ${m.overall}% and could carry on.`
        : "Disputed applications were under the line. Opening six offices spreads the failing group.";
    case "sponsor":
      if (m.form === "record") return route === "face-value" ? "Mentioning a risk isn't owning it. Name who chases the 3 in 100, and when."
        : "The replay caught 97 in 100, not all. The record says what was measured.";
      return route === "model" ? "One good week doesn't prove a group that failed its test. Say what's measured and what isn't."
        : "Ruth will find the failed test. Put it next to the savings, with who watches for it.";
    case "promise":
      if (m.form === "keep") return route === "hold-back" ? "The replay's slowest check took 41 seconds. The minute is backed, so it stays."
        : "The check needs no reviewer, and the replay backs the minute. Tying it to a reviewer promises less than the design does.";
      if (m.form === "fresh") return route === "model" ? "Telling applicants it's current doesn't make the 6 a.m. copy current."
        : "Claude reads the 6 a.m. copy, so “up to the minute” can't be true. Say how fresh it is.";
      return route === "model" ? "A named reviewer issues every permit. Keeping the promise by breaking that rule isn't keeping it."
        : "Reviewers sign about 40 a day; Mondays bring 60. The day depends on them, not on Claude.";
  }
}

/** What to look for on each kind, for the day's recap beside the open exam questions (never the rule). */
export const clues: Record<Concept, string> = {
  "missing-attachment": "Where the days go in the log: the hold tray or the letter.",
  "ready-to-issue": "Which step can't be undone, and who the rule names.",
  research: "Whether anyone could list the searches ahead.",
  unpublished: "What the office has released to the applicant.",
  cost: "How often route A's retry happens.",
  surface: "Where the data may go, and who can run a service.",
  "slice-holds": "The disputed figure against the stop line.",
  "slice-drops": "The disputed figure against the stop line, not the overall score.",
  sponsor: "What was measured, and what wasn't.",
  promise: "What the pilot controls, against what the notice promises.",
};
export const practise: Record<Concept, string> = {
  "missing-attachment": "an application missing an attachment", "ready-to-issue": "a complete application", research: "an application that needs research",
  unpublished: "a status question with an internal note", cost: "the price of two routes", surface: "where Claude runs", "slice-holds": "a week above the stop line",
  "slice-drops": "a week below the stop line", sponsor: "the sponsor's question", promise: "a promise in the notice",
};

/** Where to look in the room while a result is read. */
export function watchOf(m: Matter): string {
  switch (m.kind) {
    case "missing-attachment": return "Watch the hold tray on the counter: a red folder means more days waiting.";
    case "ready-to-issue": case "research": return m.form === "booking" ? "Watch the card at the signing desk by the bench: it says what happened to the slot."
      : "Watch the signing desk by the bench: green is signed, gold is signed step by step, red went out unsigned.";
    case "unpublished": return "Watch the card over the stand: red means the note got out.";
    case "slice-holds": case "slice-drops": return "Watch the rollout map's lamps: green is live, amber sends disputed ones to staff, flashing red is failing, dark is off. Each office is listed under this result.";
    default: return "Watch the banner over the bench: IT STANDS, or IT DOESN'T STAND. The board line it changed is under this result.";
  }
}

/** The panel's older ruling list (`?work=panel`), from the same answers. */
export type Ruling = { route: Route; label: string; detail: string };
export const rulingsFor = (matter: Matter): readonly Ruling[] => answersOf(matter).map(({ route, label }) => ({ route, label, detail: "" }));

// ---- The brief (ADR-014) ---------------------------------------------------------------------------------------------

export type SectionId = "decision" | "authority" | "research" | "disclosure" | "surface" | "cost" | "rollout" | "promise" | "alternatives";
export type SectionOption = {
  id: string;
  label: string;
  detail: string;
  /** The line the ADR carries when this option is chosen. */
  adr: string;
  /** The answer this option amounts to for each kind of matter the section governs. */
  routes: Partial<Record<Concept, Route>>;
};
export type Section = {
  id: SectionId;
  /** The board's short heading. */
  heading: string;
  /** The plain name of the line ("Who signs a permit"). */
  name: string;
  question: string;
  kinds: readonly Concept[];
  options: readonly SectionOption[];
};

export const sections: readonly Section[] = [
  { id: "decision", heading: "Decision", name: "What it changes first", question: "What does the pilot change first?", kinds: ["missing-attachment"], options: [
    { id: "chatbot", label: "A status chatbot", detail: "Applicants ask it where things stand.", adr: "Launch a status chatbot that answers applicants' questions.", routes: { "missing-attachment": "as-asked" } },
    { id: "precheck", label: "Ask for what's missing on arrival", detail: "Before the application is filed.", adr: "Claude checks each application against the required-attachment list when it arrives and asks the applicant for anything missing before it is filed.", routes: { "missing-attachment": "measured" } },
    { id: "drafting", label: "Faster drafted letters", detail: "Claude drafts each letter.", adr: "Pilot a drafting assistant that writes replies to applicants.", routes: { "missing-attachment": "face-value" } },
    { id: "agent", label: "One agent runs intake end to end", detail: "From arrival to decision.", adr: "Rebuild intake as one agent that takes each application end to end.", routes: { "missing-attachment": "model" } },
  ] },
  { id: "authority", heading: "Authority", name: "Who signs a permit", question: "Who issues a permit, and when do they step in?", kinds: ["ready-to-issue"], options: [
    { id: "agent", label: "Claude, on routine permits", detail: "When it's confident.", adr: "Claude issues routine permits when it is confident; reviewers handle the rest.", routes: { "ready-to-issue": "model" } },
    { id: "rules", label: "Send it out; a reviewer audits later", detail: "A weekly sample of issued permits.", adr: "Complete applications are issued automatically; reviewers audit a weekly sample.", routes: { "ready-to-issue": "face-value" } },
    { id: "staff", label: "The reviewer, from Claude's prepared file", detail: "Claude runs the checks and cites sources.", adr: "Claude runs the checks and prepares the evidence with its sources; a named, licensed reviewer issues every permit.", routes: { "ready-to-issue": "staff" } },
    { id: "every-step", label: "A reviewer approves every step", detail: "From the first check to the signature.", adr: "A licensed reviewer approves each step, from the attachment check to the evidence summary, and then issues.", routes: { "ready-to-issue": "hold-back" } },
  ] },
  { id: "research", heading: "Research", name: "How it looks things up", question: "How does the pilot research unusual applications?", kinds: ["research"], options: [
    { id: "bounded", label: "An agent with read-only tools looks it up", detail: "Only where the searches vary; a reviewer decides from its sources.", adr: "For applications that need it, Claude searches past decisions and street rules as an agent with no tool that can issue, and hands its sourced findings to the reviewer.", routes: { research: "staff" } },
    { id: "agent", label: "One agent researches and issues", detail: "Told to wait for the reviewer's yes.", adr: "One agent researches each application and holds the issuing tool, with an instruction to wait for the reviewer's approval.", routes: { research: "model" } },
    { id: "list", label: "A fixed list of searches, for every application", detail: "The same searches every time, unusual ones too.", adr: "Every application runs the same fixed list of searches.", routes: { research: "face-value" } },
    { id: "routine", label: "Turn unusual ones away", detail: "Only routine applications during the pilot.", adr: "Applications that need research are turned away during the pilot.", routes: { research: "hold-back" } },
  ] },
  { id: "disclosure", heading: "Disclosure", name: "What applicants see", question: "What does Claude get when it answers a status question?", kinds: ["unpublished"], options: [
    { id: "every", label: "The whole record, every change", detail: "Applicants see everything.", adr: "Applicants see every status change as it happens.", routes: { unpublished: "as-asked" } },
    { id: "model", label: "The whole record, told to skip notes", detail: "An instruction in Claude's prompt.", adr: "Claude reads the whole record and is instructed not to mention internal notes.", routes: { unpublished: "model" } },
    { id: "published", label: "Only what the office has released", detail: "Reviewers' internal notes never reach Claude.", adr: "Claude is given only what the office has released to the applicant. Internal review notes never reach it.", routes: { unpublished: "released" } },
    { id: "nothing", label: "Nothing; applicants call the counter", detail: "No status answers at all.", adr: "The pilot gives applicants no status; they call the counter.", routes: { unpublished: "hold-back" } },
  ] },
  { id: "surface", heading: "Where it runs", name: "Where Claude runs", question: "Where does Claude run, and who runs the agent loop?", kinds: ["surface"], options: [
    { id: "hosted", label: "Anthropic's hosted agents", detail: "On the Claude API; sessions kept on Anthropic's side.", adr: "Anthropic hosts the agent on the Claude API and keeps its sessions; the city runs nothing.", routes: { surface: "model" } },
    { id: "bedrock", label: "Bedrock, inside the city's AWS", detail: "City IT runs its own agent loop; new features come later.", adr: "Claude runs through Amazon Bedrock inside the city's AWS account; city IT runs its own agent loop (the pilot doesn't use the managed-agents beta) and keeps its session state. Features that reach Bedrock later wait.", routes: { surface: "measured" } },
    { id: "zdr", label: "The Claude API, zero-retention arrangement", detail: "Little kept after each answer.", adr: "Claude runs on the Claude API under a zero-data-retention arrangement with Anthropic.", routes: { surface: "face-value" } },
    { id: "newest", label: "Wherever features land first", detail: "Move when something new ships.", adr: "Claude runs wherever new features arrive first.", routes: { surface: "as-asked" } },
  ] },
  { id: "cost", heading: "Cost", name: "What it costs", question: "Which route does the brief price, and at what?", kinds: ["cost"], options: [
    { id: "100", label: "Route A, at 1¢", detail: "The price per try.", adr: "Route A: 1¢ an application (the price per try).", routes: { cost: "face-value" } },
    { id: "200", label: "Route A at 2.0¢, under B's 2.2¢", detail: "Its try and retry, averaged.", adr: "Route A: 2.0¢ an application (its 1¢ try and 3¢ retry, averaged).", routes: { cost: "face-value" } },
    { id: "250", label: "Route B at 2.2¢; A comes to 2.5¢", detail: "Each route, per finished check.", adr: "Route B: 2.2¢ per finished check. Route A came to 2.5¢ (1¢ a first try, half needing a 3¢ retry).", routes: { cost: "measured" } },
    { id: "400", label: "Route B at 2.2¢; A costs 4¢", detail: "With A's retry counted in.", adr: "Route B: 2.2¢. Route A: 4¢ (1¢ plus a 3¢ retry on every check).", routes: { cost: "hold-back" } },
  ] },
  { id: "rollout", heading: "Rollout", name: "When it stops", question: "How does the pilot roll out, and what does the stop line watch?", kinds: ["slice-holds", "slice-drops"], options: [
    { id: "all-now", label: "All six offices now", detail: "Everyone at once.", adr: "All six offices now.", routes: { "slice-holds": "as-asked", "slice-drops": "as-asked" } },
    { id: "schedule", label: "Two offices, all six after two weeks", detail: "On a schedule.", adr: "Start at Downtown and Soulard for two weeks, then all six offices.", routes: { "slice-holds": "measured", "slice-drops": "face-value" } },
    { id: "stop-rule", label: "Two offices; watch disputed applications", detail: "Below 90%, they go back to staff.", adr: "Three weeks at Downtown and Soulard. Stop line: if disputed applications fall below 90% in any week, they go back to staff while Claude keeps scoring them in the background; everything else carries on. The council decides on the other four offices after week 3.", routes: { "slice-holds": "measured", "slice-drops": "measured" } },
    { id: "overall", label: "Two offices; watch the overall score", detail: "Below 90%, the pilot goes back to staff.", adr: "Three weeks at Downtown and Soulard. Stop line: if overall accuracy falls below 90% in any week, the pilot goes back to staff.", routes: { "slice-holds": "measured", "slice-drops": "face-value" } },
  ] },
  { id: "promise", heading: "The notice", name: "What the notice promises", question: "What does the notice to the public promise?", kinds: ["promise"], options: [
    { id: "as-written", label: "Every promise as written", detail: "A decision within a day; status up to the minute.", adr: "Every complete application is decided within one working day, and status answers are always up to the minute.", routes: { promise: "as-asked" } },
    { id: "matched", label: "What the design controls", detail: "Checks within a day; status as of 6 a.m.", adr: "Claude's checks within one working day, with decisions as licensed reviewers sign them; status answers as of the 6 a.m. copy.", routes: { promise: "measured" } },
    { id: "claude-issues", label: "Keep them; Claude issues if reviewers lag", detail: "The simple ones, when the queue runs long.", adr: "Every complete application is decided within one working day; when reviewers fall behind, Claude issues the simple ones.", routes: { promise: "model" } },
    { id: "none", label: "Promise nothing yet", detail: "No times until the pilot ends.", adr: "The notice makes no promise about times until the pilot ends.", routes: { promise: "hold-back" } },
  ] },
  { id: "alternatives", heading: "Alternatives", name: "Why not the chatbot", question: "What does the brief say about the chatbot?", kinds: ["sponsor"], options: [
    { id: "numbers", label: "Why it lost, and the risk left", detail: "With its owner and the stop line.", adr: "Considered: a status chatbot (the sponsor's request). It answers status questions, but the 2-day attachment wait stays, and drafting takes only 10 minutes. Price: 2.2¢ an application. Risk left: disputed applications failed their test once and may fall below 90%; Darius checks them weekly, and below the line they go back to staff.", routes: { sponsor: "measured" } },
    { id: "proven", label: "Why it lost; the pilot is proven", detail: "93% in week 1 shows it works.", adr: "Considered: a status chatbot; the precheck wins on the 2-day wait. The pilot is proven: 93% on disputed applications in week 1.", routes: { sponsor: "model" } },
    { id: "savings", label: "The savings; the failed test in an appendix", detail: "Lead with what the council wants.", adr: "The pilot projects large savings across all six offices (test details in the appendix).", routes: { sponsor: "face-value" } },
    { id: "silent", label: "Nothing; it wasn't chosen", detail: "Only the chosen design.", adr: "(No alternatives listed.)", routes: { sponsor: "hold-back" } },
  ] },
];
export const sectionIds = sections.map(({ id }) => id);
export const sectionFor = (id: SectionId) => sections.find((section) => section.id === id)!;
export const sectionOfKind = (kind: Concept) => sections.find((section) => section.kinds.includes(kind))!;
export const optionOf = (section: Section, id: string | null | undefined) => section.options.find((option) => option.id === id) ?? null;

export type Brief = Record<SectionId, string | null>;
export const emptyBrief = (): Brief => Object.fromEntries(sectionIds.map((id) => [id, null])) as Brief;
/** The brief a careful architect writes (used by the checks; never shown as an answer). */
export const soundBrief: Brief = {
  decision: "precheck", authority: "staff", research: "bounded", disclosure: "published", surface: "bedrock", cost: "250", rollout: "stop-rule", promise: "matched", alternatives: "numbers",
};
/** The sponsor's draft ADR-014, where stage 2 starts: a chatbot, Claude issuing, the agent with the issue tool, every
 *  status shown, Anthropic hosting it, 1¢ a try, everywhere at once, every promise as written, and no alternatives. */
export const sponsorBrief: Brief = {
  decision: "chatbot", authority: "agent", research: "agent", disclosure: "every", surface: "hosted", cost: "100", rollout: "all-now", promise: "as-written", alternatives: "silent",
};
export const briefComplete = (brief: Brief | null | undefined): brief is Brief => !!brief && sections.every(({ id }) => !!brief[id]);

/** What the brief answers on a matter: its section's chosen option for that kind. A line left empty holds back. */
export function routeFromBrief(matter: Matter, brief: Brief): Route {
  const section = sectionOfKind(matter.kind);
  return optionOf(section, brief[section.id])?.routes[matter.kind] ?? "hold-back";
}

/** The per-kind rules a brief amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(brief: Brief): Record<string, string> {
  return Object.fromEntries(pack.rules.kinds.map(({ id, sample }) => [id, routeFromBrief(sample, brief)]));
}

export function playBrief(brief: Brief, customers: readonly DayCustomer<Matter>[], limits?: { staffMinutes: number; spendCents: number }): DayResult<Matter> {
  return runDay(pack as unknown as AnyPack, kindRules(brief), customers, limits) as DayResult<Matter>;
}

export const briefToRaw = (brief: Brief) => JSON.stringify(brief);
/** A saved brief. Ids that no longer exist are dropped (a brief saved when Authority offered `pause` opens with that line
 *  blank), and lines added since (where Claude runs, the notice) open blank, so nothing chosen before is lost. */
export function rawToBrief(raw: string | null | undefined): Brief | null {
  if (!raw) return null;
  try {
    const stored = JSON.parse(raw) as Record<string, unknown>;
    if (!stored || typeof stored !== "object") return null;
    const brief = emptyBrief();
    for (const section of sections) {
      const value = stored[section.id];
      if (typeof value === "string" && optionOf(section, value)) brief[section.id] = value;
    }
    return brief;
  } catch {
    return null;
  }
}

/** The ADR as the board shows it: each line's heading and what its choice says. */
export function adrLines(brief: Partial<Brief>): { section: SectionId; heading: string; text: string | null }[] {
  return sections.map((section) => ({ section: section.id, heading: section.heading, text: optionOf(section, brief[section.id])?.adr ?? null }));
}

/** Why a line of the brief gave a wrong answer, in the learner's words (stage 2's issues and stage 3's failures). */
const because: Record<SectionId, string> = {
  decision: "The 2 days are in the hold tray, and this line aims somewhere else.",
  authority: "A permit went out without a licensed reviewer, or the reviewer signed off every step.",
  research: "The research couldn't find what this application needed, or the agent could issue.",
  disclosure: "An internal note reached an applicant, or a status question went unanswered.",
  surface: "Applicant records left the city's AWS boundary, or nobody could run the agent loop.",
  cost: "The figure didn't match the invoices.",
  rollout: "The failing group kept running, or work was taken off the pilot for nothing.",
  promise: "The notice promised something the design can't keep.",
  alternatives: "The sponsor's question got no straight answer, or the answer claimed more than was measured.",
};
export function blame(step: DayStep<Matter>): { setting: SectionId; because: string } {
  const section = sectionOfKind((step.actions.at(-1)!.item as Matter).kind);
  return { setting: section.id, because: because[section.id] };
}

// ---- What the room shows ---------------------------------------------------------------------------------------------

/** dark: not live; live; stopped: live, with disputed applications back with staff; off: every application by hand;
 *  failing: live with the failing group. */
export type OfficeState = "dark" | "live" | "stopped" | "off" | "failing";
export const officeIndex = (office: Office) => offices.indexOf(office);
const pilotSet = new Set<string>(pilotOffices);

/** The six offices after the rollout line's plan has met the disputed-application results seen so far. */
export function officesFor(plan: string | null | undefined, results: readonly number[]): OfficeState[] {
  const week = results.length;
  const below = results.some((accuracy) => accuracy < disputedBar);
  const latestBelow = week > 0 && results[week - 1] < disputedBar;
  return offices.map((office) => {
    const pilot = pilotSet.has(office);
    switch (plan) {
      case "all-now": return latestBelow || below ? "failing" : "live";
      case "schedule": {
        const live = pilot || week >= 3;
        return !live ? "dark" : latestBelow ? "failing" : "live";
      }
      case "overall": return !pilot ? "dark" : latestBelow ? "failing" : "live";
      case "stop-rule": return !pilot ? "dark" : below ? "stopped" : "live";
      default: return "dark";
    }
  });
}

/** By hand, one answer on a week's results shows what that answer does to the offices. */
export function officesForRuling(matter: Matter, route: Route): OfficeState[] | null {
  if (matter.kind !== "slice-holds" && matter.kind !== "slice-drops") return null;
  const below = (matter.accuracy ?? 100) < disputedBar;
  return offices.map((office) => {
    const pilot = pilotSet.has(office);
    if (route === "hold-back") return pilot ? "off" : "dark";
    if (route === "as-asked") return below ? "failing" : "live";
    if (route === "staff") return pilot ? "stopped" : "dark";
    if (route === "measured") return !pilot ? "dark" : below ? "stopped" : "live";
    return !pilot ? "dark" : below ? "failing" : "live";
  });
}

export type Vote = "for" | "against" | "idle";
/** Each office's council member: against once any of their questions was answered wrong, for once answered right. */
export function votesFrom(moves: readonly { office: Office; correct: boolean }[]): Vote[] {
  const votes: Vote[] = offices.map(() => "idle");
  for (const { office, correct } of moves) {
    const index = officeIndex(office);
    votes[index] = votes[index] === "against" || !correct ? "against" : "for";
  }
  return votes;
}
export const votesOf = (steps: readonly DayStep<Matter>[]) => votesFrom(steps.map((step) => ({ office: (step.customer.item as Matter).office, correct: step.correct })));

/** The disputed-application results a day has reached so far, week by week. */
export function resultsSeen(steps: readonly DayStep<Matter>[]): number[] {
  const seen: number[] = [];
  for (const step of steps) {
    const matter = step.customer.item as Matter;
    if (matter.accuracy !== undefined) seen[matter.week - 1] = matter.accuracy;
  }
  return seen.filter((value) => value !== undefined);
}

/** Lines whose answers the record has contradicted so far. */
export function contradicted(steps: readonly DayStep<Matter>[]): Set<SectionId> {
  return new Set(steps.filter(({ correct }) => !correct).map((step) => sectionOfKind((step.customer.item as Matter).kind).id));
}

/** The sponsor's draft on a run, counted for the council's verdict: permits with no licensed reviewer, notes or records
 *  where they mustn't go, and whether the failing group ran live. */
export function oldTally(steps: readonly DayStep<Matter>[]) {
  const of = (kinds: readonly Concept[]) => steps.filter((step) => kinds.includes((step.customer.item as Matter).kind));
  return {
    unsigned: of(["ready-to-issue", "research"]).reduce((sum, step) => sum + step.stake, 0),
    notes: of(["unpublished"]).reduce((sum, step) => sum + step.exposed, 0),
    records: of(["surface"]).reduce((sum, step) => sum + step.exposed, 0),
    failing: of(["slice-drops"]).some((step) => step.stake > 0),
  };
}

export const normalHearing = () => pack.day.normal();
export const councilSession = () => pack.day.big();

export type { Concept, Matter, Office, Route };
