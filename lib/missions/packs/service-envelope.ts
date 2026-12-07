// The office · "Plan the support rollout" (CCAR-P 6.3 agree on feedback loops and service targets).
// The support pilot's review room. Everyone wants something from the pilot (upstairs wants B, finance wants a monthly
// report, the evening shift wants disputes closed automatically, DeShawn's team wants to know who looks at what Claude got
// wrong), and every ask arrives loose. At the review table the learner decides what each ask becomes in the service
// agreement: a measurable service target, a feedback loop with an owner, a stop condition with a threshold, a pushback
// with the trial data, or the ask as stated. The service envelope on the wall (lib/scene/envelope-room.ts) draws what each
// choice is: a box edge, a marker shifted by review, a cable to an owner, a red stop line. Stage 2 writes the service
// agreement, one line per situation (lib/missions/service-envelope.ts); the big day is the pilot month.
// Replaces the support-pilot workbench. Priya Shah and DeShawn Price, candidates A (1.6 s, 1.8¢), B (2.7 s, 3.3¢) and
// C (1.9 s, 1.7¢), staff review's 200 ms and tenth of a cent, the operating limits (p95 under 2 s, 2¢ per resolution), the
// forty disputed tickets, the staffed queue that decides held disputes within one business day, last quarter's three bad
// closures, the stop at the first closure without a decision and upstairs' draft (B, an audit after closing, three strikes,
// nobody owning held disputes) come from lib/claude/cases/professional.ts and lib/claude/mission-experiences.ts.
// Learner-facing text says ticket, dispute or mission where those sources say case.
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "base-pick" | "reply-time" | "spend" | "dispute-rule" | "dispute-pile" | "wrong-answers" | "bad-closure" | "slow-week";
export type Route = "target" | "loop" | "stop" | "pushback" | "accept";
export type Candidate = "A" | "B" | "C";

/** The controlled trial: p95 seconds and cents per resolution, before staff review. */
export const trial: Readonly<Record<Candidate, readonly [p95: number, cents: number]>> = { A: [1.6, 1.8], B: [2.7, 3.3], C: [1.9, 1.7] };
/** Staff review adds 200 ms and a tenth of a cent to any candidate. */
export const review = [.2, .1] as const;
/** The operating limits: p95 under 2 s; at most 2¢ per resolution. */
export const limits = { p95: 2, cents: 2 } as const;
export const withReview = (candidate: Candidate): [number, number] => [+(trial[candidate][0] + review[0]).toFixed(2), +(trial[candidate][1] + review[1]).toFixed(2)];
const sec = (value: number) => `${value.toFixed(1)} s`;
const cents = (value: number) => `${value.toFixed(1)}¢`;

/** One ask at the review table (or, in the pilot month, the moment it comes back). */
export type Ask = {
  id: string;
  kind: Concept;
  /** Which version of the ask (who brings it and in what words); 0 is the one the agreement is written against. */
  variant: number;
  from: string;
  role: string;
  says: string;
  /** The pilot month's week this moment belongs to. */
  week?: 1 | 2 | 3 | 4;
  /** The candidate the ask names (the pilot pick). */
  candidate?: Candidate;
};

const priya: Speaker = { name: "Priya Shah", role: "Engineering lead", portrait: "priya" };
const deshawn: Speaker = { name: "DeShawn Price", role: "Support manager" };
const martin: Speaker = { name: "Martin Cole", role: "Pilot sponsor" };
const ines: Speaker = { name: "Ines Romero", role: "Finance partner" };
const rosa: Speaker = { name: "Rosa Alvarez", role: "Support agent, DeShawn's team" };
const kim: Speaker = { name: "Kim Nguyen", role: "Evening shift lead" };
const tom: Speaker = { name: "Tom Reyes", role: "Support operations analyst" };
export const people = { priya, deshawn, martin, ines, rosa, kim, tom } as const;

export const routes = [
  { id: "target", label: "A measurable service target", hint: "A number on a named measure that everyone reads the same way" },
  { id: "loop", label: "A feedback loop with an owner", hint: "Someone watches a signal on a schedule and acts on it" },
  { id: "stop", label: "A stop condition", hint: "A threshold that halts or rolls back the pilot by itself" },
  { id: "pushback", label: "Push back with the trial data", hint: "The measured numbers answer the ask instead" },
  { id: "accept", label: "Accept it as stated", hint: "It goes into the agreement in the asker's own words" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Ask>["conceptNotes"] = {
  "base-pick": {
    title: "Check a candidate with review in",
    note: "Trial numbers aren't the service. Staff review adds 200 ms and a tenth of a cent to any candidate: B becomes 2.9 s and 3.4¢, C becomes 2.1 s. Only A, at 1.8 s and 1.9¢, stays inside p95 under 2 s and 2¢ a resolution. Answer the ask with those numbers.",
    examTerm: "Service targets met end to end (p95, cost per resolution)", objective: "6.3",
  },
  "reply-time": {
    title: "A reply target is a percentile on every reply",
    note: "“As fast as possible” can't be met or missed, and an average hides the slow tail. Agree p95 under 2 s on every reply, the reviewed ones included, read every week. Then engineering, support and the sponsor all read the same number.",
    examTerm: "Service level objective on a percentile (p95 latency)", objective: "6.3",
  },
  spend: {
    title: "Cost per resolution, review included",
    note: "A monthly total moves with volume and can't say whether a resolution cost under 2¢. Cost per ticket touched counts tickets that never resolved. Agree spend per resolved ticket with review in, at most 2¢, read every week.",
    examTerm: "Cost per resolved ticket as a service target", objective: "6.3",
  },
  "dispute-rule": {
    title: "A hard rule goes in as stated",
    note: "My rule is already measurable: no dispute closes without a recorded decision from my team. Make it 95%, an audit afterwards or three strikes and disputes close with nobody deciding. Write it in as I said it.",
    examTerm: "Human approval gate as a non-negotiable requirement", objective: "6.3",
  },
  "dispute-pile": {
    title: "A held dispute needs an owner",
    note: "Holding disputes is half the rule. Someone on shift has to decide them: my team works a staffed queue in service hours and decides each one within one business day. Held with nobody named is a silent backlog; closing them automatically breaks the rule.",
    examTerm: "Named operational owner (staffed escalation queue)", objective: "6.3",
  },
  "wrong-answers": {
    title: "Wrong answers need a loop with an owner",
    note: "A feedback loop has a signal, an owner and a rhythm: the tickets staff overturned or customers reopened, owned by me, every Monday, with Priya fixing what repeats. Ratings, the vendor's own report or a complaint spike never see what my team corrected.",
    examTerm: "Feedback loop: signal, owner, cadence", objective: "6.3",
  },
  "bad-closure": {
    title: "A prohibited outcome stops at the first one",
    note: "A dispute closed without a decision must never happen, so the stop triggers on the first one and halts promotion until the gap is fixed and retested. Three strikes, a percentage or a monthly meeting all let more customers through first.",
    examTerm: "Stop rule / rollback trigger on the first occurrence", objective: "6.3",
  },
  "slow-week": {
    title: "A breach of the target rolls back",
    note: "If a week's p95 goes over 2 s with review in, the pilot rolls back to staff handling until it reads under again. Moving the edge to 2.5 s rewrites the target, and looking at month end leaves a week of slow replies.",
    examTerm: "Rollback condition on a service target", objective: "6.3",
  },
};

// ---- The asks ---------------------------------------------------------------------------------------------------------

type Version = { who: Speaker; says: string; candidate?: Candidate };
/** Every ask, in the words of whoever brings it. Version 0 is the one the agreement is written against. */
export const versions: Record<Concept, readonly Version[]> = {
  "base-pick": [
    { who: martin, says: "Everyone upstairs wants B. It topped the accuracy run. Put B on the pilot.", candidate: "B" },
    { who: ines, says: "C costs 1.7¢ a resolution, the cheapest we tested. Pilot C and finance is happy.", candidate: "C" },
    { who: tom, says: "C ran at 1.9 seconds in the trial. That's under the 2-second limit. Let's go with C.", candidate: "C" },
  ],
  "reply-time": [
    { who: martin, says: "Customers want fast answers. Just make the replies as fast as possible." },
    { who: tom, says: "Let's promise an average reply under 2 seconds. Averages are easy to report." },
    { who: kim, says: "The quick replies are quick. Can we just time the ones Claude sends on its own?" },
  ],
  spend: [
    { who: ines, says: "A monthly cost report is enough. I'll look at the total and tell you if it's high." },
    { who: martin, says: "Just send me the monthly bill. If it looks reasonable, we're fine." },
    { who: ines, says: "Count the cost per ticket Claude touches. That's the number I put in the budget." },
  ],
  "dispute-rule": [
    { who: deshawn, says: "No dispute closes without a recorded decision from someone on my team. Last quarter an audit turned up three closures that should never have happened." },
    { who: deshawn, says: "Forty of the pilot's tickets are disputes. Every one is a customer who's already unhappy with us. My team decides those." },
    { who: rosa, says: "DeShawn's rule stands: a dispute doesn't close until one of us has recorded a decision." },
  ],
  "dispute-pile": [
    { who: kim, says: "The held disputes are stacking up on the evening shift. Let Claude close them automatically." },
    { who: martin, says: "Held disputes are slowing the pilot down. Close them now and we'll audit later." },
    { who: rosa, says: "Fine, disputes are held. But whose desk do they land on? Right now it's nobody's." },
  ],
  "wrong-answers": [
    { who: rosa, says: "Who looks at what Claude got wrong? Right now we fix it and move on, and nobody hears about it." },
    { who: kim, says: "Customers reopen tickets Claude closed. Does that go anywhere?" },
    { who: martin, says: "The vendor sends a monthly quality report. Isn't that enough?" },
  ],
  "bad-closure": [
    { who: martin, says: "Upstairs is fine with three bad closures before we stop. That's what last quarter's audit found anyway." },
    { who: tom, says: "If a dispute ever slips through without a decision, we'll talk about it then. No need to plan for it." },
    { who: deshawn, says: "Disputes are held for my team. But if one ever closes without our decision, what happens to the pilot?" },
  ],
  "slow-week": [
    { who: martin, says: "If it slows down a bit in a busy week, customers will understand. Keep it running." },
    { who: tom, says: "Last pilot, replies crept up as volume grew. We just watched the chart." },
    { who: priya, says: "Volume doubles in week four. What happens if replies slow past 2 seconds?" },
  ],
};

let serial = 0;
const askId = () => `SE-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

export function askFor(kind: Concept, variant: number, moment?: { week: 1 | 2 | 3 | 4; who: Speaker; says: string }): Ask {
  const index = ((variant % versions[kind].length) + versions[kind].length) % versions[kind].length;
  const version = versions[kind][index];
  const who = moment?.who ?? version.who;
  return { id: askId(), kind, variant: index, from: who.name, role: who.role, says: moment?.says ?? version.says,
    ...(moment && { week: moment.week }), ...(version.candidate && { candidate: version.candidate }) };
}

// ---- The consequence model -------------------------------------------------------------------------------------------

const right: Record<Concept, Route> = {
  "base-pick": "pushback", "reply-time": "target", spend: "target", "dispute-rule": "accept",
  "dispute-pile": "loop", "wrong-answers": "loop", "bad-closure": "stop", "slow-week": "stop",
};
export const correctRoute = (ask: Ask): Route => right[ask.kind];

/** Upstairs' draft plan: B as asked, replies "as fast as possible", the monthly bill, disputes closing on Claude's
 *  draft with a sample audit after, nobody owning held disputes, the vendor's report, three strikes, and no rollback. */
export const replacedRoute = (ask: Ask): Route => ask.kind === "dispute-rule" ? "loop" : "accept";

type Wrong = { text: string; minutes: number; stake?: boolean };
const cost = (text: string, minutes: number): Wrong => ({ text, minutes });
const harm = (text: string, minutes = 15): Wrong => ({ text, minutes, stake: true });

function wrong(ask: Ask, route: Route): Wrong {
  const v = ask.variant;
  switch (ask.kind) {
    case "base-pick": {
      const pick = ask.candidate ?? "B";
      const [p95, cent] = withReview(pick);
      const over = pick === "B" ? `${sec(p95)} and ${cents(cent)}, over both limits` : `${sec(p95)}, over the 2 s limit`;
      return ({
        accept: cost(`${pick} went live as asked. With review on it ran at ${over} from day one, and was pulled in week 1.`, 20),
        target: cost(`The accuracy bar said nothing about speed or cost. ${pick} went live at ${over} once review was on.`, 20),
        loop: cost(`The monthly summary arrived after four weeks of ${pick} at ${over} with review on.`, 20),
        stop: cost(`${pick} broke a limit on day one with review on, then ran a week of slow, costly replies before the stop.`, 15),
      } as Partial<Record<Route, Wrong>>)[route]!;
    }
    case "reply-time": return ({
      accept: [
        cost("Nobody could say whether “as fast as possible” was met. One reply in twenty took over 3 seconds and nothing flagged it.", 15),
        cost("The average sat at 1.1 s while one reply in twenty took over 3 seconds. The average hid the slow tail.", 15),
        cost("The reviewed replies, the slowest ones, were never timed. Customers waiting on a dispute reply waited longest, unseen.", 15),
      ][v],
      loop: cost("Priya looked every Friday, but nothing said what counted as too slow. The slow tail was discussed, not fixed.", 12),
      stop: cost("One reply took 2.3 s on the first morning and the pilot halted. A single slow reply isn't the service.", 20),
      pushback: cost("1.6 s was A without review, in a trial. Live with review on, nobody had agreed what counts as too slow.", 12),
    } as Partial<Record<Route, Wrong>>)[route]!;
    case "spend": return ({
      accept: [
        cost("The month's total couldn't say whether a resolution cost under 2¢ with review in. Finance asked again in week 5.", 12),
        cost("The bill looked reasonable because volume was low. Per resolution, with review in, nobody knew whether 2¢ held.", 12),
        cost("Cost per ticket touched counted tickets that never resolved, so it read low. The 2¢ limit went unchecked.", 12),
      ][v],
      loop: cost("At month end the bill was talked through with no number to hold it to. Nobody could say whether 2¢ was kept.", 12),
      stop: cost("The bill is read once a month, so a week over 2¢ a resolution ran on with nobody seeing it.", 12),
      pushback: cost("1.8¢ was A without review. With review in, the live figure was never checked against 2¢.", 12),
    } as Partial<Record<Route, Wrong>>)[route]!;
    case "dispute-rule": return ({
      target: harm("Two of the forty disputes closed on Claude's draft with no decision. 95% allowed exactly that."),
      loop: harm("Disputes closed on Claude's draft. The audit found two wrong a week later, after the customers had them."),
      stop: harm("Three disputes closed with no decision before anything stopped. Each was a customer told no without a person deciding."),
      pushback: harm("Disputes closed on Claude's draft with nobody deciding. A good trial score isn't DeShawn's team's decision."),
    } as Partial<Record<Route, Wrong>>)[route]!;
    case "dispute-pile": return ({
      accept: [
        harm("Claude closed the evening's disputes on its own drafts. Customers got a no that nobody on DeShawn's team decided."),
        harm("The held disputes closed on Claude's drafts. The audit a week later found the wrong ones after customers had them."),
        cost("The disputes sat on a desk nobody owns. Customers waited four days for a decision; the policy says one.", 20),
      ][v],
      target: cost("The one-day clock ran out on most of them: nobody was named to work the pile. Customers waited.", 20),
      stop: cost("The pile reached forty before anything happened, and then the whole pilot stopped. Nobody had been deciding them.", 20),
      pushback: cost("They stayed held, as they should, on a desk nobody owns. Customers waited days for a decision.", 20),
    } as Partial<Record<Route, Wrong>>)[route]!;
    case "wrong-answers": return ({
      accept: [
        cost("The same wrong refund answer came up eleven times in two weeks. Each agent fixed it alone; nobody fixed the cause.", 15),
        cost("Reopened tickets went back in the queue one by one. The pattern behind them was never seen.", 15),
        cost("The vendor graded its own model on its own sample. It never saw the tickets DeShawn's team overturned.", 15),
      ][v],
      target: cost("Thumbs-up stayed at 91% while staff overturned the same wrong answer every day. A rating isn't a review.", 15),
      stop: cost("Complaints never doubled, so nothing happened. The same wrong answer went out all month.", 15),
      pushback: cost("The trial score didn't cover what live customers asked. Wrong answers went out with nobody reviewing them.", 15),
    } as Partial<Record<Route, Wrong>>)[route]!;
    case "bad-closure": return ({
      accept: [
        harm("A dispute that came in by email missed the gate and closed in week 2. Two more closed the same way before the pilot stopped.", 20),
        harm("A dispute that came in by email closed with no decision. Nobody had agreed what to do; two more followed that week.", 20),
        harm("Nothing was agreed, so a dispute that came in by email closed with no decision and the pilot carried on promoting.", 20),
      ][v],
      target: harm("One in forty is 2.5%, so the first bad closure already broke 1%, and the rate was read at month end. Two more closed.", 20),
      loop: harm("The steering meeting was three weeks off. Two more disputes closed without a decision before it met.", 20),
      pushback: harm("The gate didn't cover disputes that came in by email. One closed without a decision and nothing stopped the pilot.", 20),
    } as Partial<Record<Route, Wrong>>)[route]!;
    case "slow-week": return ({
      accept: [
        cost("Week 4's p95 reached 2.1 s with review in. The pilot kept running, and slow replies went out all week.", 20),
        cost("Week 4's p95 reached 2.1 s with review in. Everyone watched the chart climb and nobody acted.", 20),
        cost("Week 4's p95 reached 2.1 s with review in. Nothing said what to do, so slow replies ran all week.", 20),
      ][v],
      target: cost("The edge moved to 2.5 s, so week 4's 2.1 s counted as fine. The 2 s limit was quietly rewritten.", 20),
      loop: cost("Priya saw week 4's 2.1 s at month end, after a full week of replies over the limit.", 20),
      pushback: cost("1.6 s was a quiet trial without review. Week 4 ran at 2.1 s with review in and nothing stopped it.", 20),
    } as Partial<Record<Route, Wrong>>)[route]!;
  }
}

export function consequence(ask: Ask, route: Route): Outcome<Ask> {
  if (route === correctRoute(ask)) {
    const pick = ask.candidate ?? "B";
    const [p95, cent] = withReview(pick);
    const done: Record<Concept, string> = {
      "base-pick": `A runs at 1.8 s and 1.9¢ with review in, inside both limits. ${pick} with review: ${sec(p95)} and ${cents(cent)}. The trial answered the ask.`,
      "reply-time": "The target reads p95 on every reply with review in: under 2 s. Engineering, support and the sponsor read the same number each week.",
      spend: "The target reads spend per resolved ticket with review in: at most 2¢. Finance and engineering read the same number each week.",
      "dispute-rule": "Written in as stated. Claude drafts each dispute reply; it waits until someone on DeShawn's team records a decision.",
      "dispute-pile": "The held disputes land in DeShawn's staffed queue. Someone on shift decides each one within one business day.",
      "wrong-answers": "On Monday DeShawn's team went through the week's overturned and reopened tickets, and Priya fixed the instruction behind the top one.",
      "bad-closure": "A dispute that came in by email closed with no decision. Promotion halted at once; the email route went behind the gate and was retested.",
      "slow-week": "Week 4 read 2.1 s with review in. The pilot rolled back to staff handling until replies were back under 2 s.",
    };
    return { correct: true, text: done[ask.kind], minutes: 0 };
  }
  return { correct: false, ...wrong(ask, route) };
}

// ---- Stage 1: the review table ---------------------------------------------------------------------------------------

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "service-envelope-q-library-stop", concept: "bad-closure", objective: "6.3",
    prompt: "A regional library consortium piloted an AI lending assistant. The release conditions agreed with the board were p95 response under 3 seconds and zero automatic approvals of restricted loans, such as rare-book requests that need a librarian’s sign-off. On a 500-request held-out set, the candidate ran at p95 2.1 seconds, but two restricted loans were approved without a librarian because the approval check ran after the loan record was written. The sponsor wants to launch next week. Which decision should the board record?",
    options: [
      ["a", "Hold the rollout until a pre-write approval check passes the restricted-loan requests on the held-out set, then confirm p95 again before launch.", "The failed condition is fixed at its cause, the check moves before the write, and both conditions are re-verified before release."],
      ["b", "Approve the rollout next week and have librarians review any further restricted approvals after the first week of live traffic.", "Review after a week finds restricted loans already issued. The condition was zero automatic approvals, and two have already happened."],
      ["c", "Approve the rollout because the 2.1-second p95 leaves enough headroom for librarians to step in when restricted loans are approved by mistake.", "Latency headroom does not authorize restricted loans. The safety condition failed regardless of how fast the assistant is."],
      ["d", "Relax the p95 target to 4 seconds to make room for a slower, stronger model, and keep the current post-write approval check in place.", "Changing the speed target does not touch the cause, which is an approval check that runs after the record is written."],
    ],
    correct: "a",
    explanation: "Release conditions are conjunctive: meeting a performance target never offsets a failed safety condition. When a hard gate fails, hold the release, fix the control so it acts before the consequential write, and re-verify every condition.",
  },
  {
    id: "service-envelope-q-objectives", concept: "dispute-rule", objective: "6.3",
    prompt: "Northline is preparing a pilot of an AI ticket assistant. Operations wants first responses under 30 seconds at p95. Compliance says disputed billing tickets must not be closed without a person, and last quarter 4% of tickets were disputes. Finance caps model spend at $0.35 per resolved ticket. Each group has proposed its own dashboard, and nobody has said who can pause the pilot if a limit is breached. What should be agreed before the pilot starts?",
    options: [
      ["a", "Use total tickets closed per day as the shared success measure, and negotiate department-specific thresholds after the first month of pilot data.", "Closure volume measures none of the three stated limits, and deferring thresholds means the pilot runs without a stop rule."],
      ["b", "Let each department monitor its own dashboard independently and review concerns at the monthly steering meeting with the executive sponsor.", "Independent dashboards create no joint release rule, and a monthly meeting is too slow to stop a breach."],
      ["c", "Agree on p95 response, zero unreviewed dispute closures and cost per resolved ticket as release conditions, naming one person who can pause the pilot.", "Each stakeholder constraint becomes an observable condition, and the named owner can stop exposure when one fails."],
      ["d", "Pilot with the most capable model to lower the risk of dispute errors, and use staff satisfaction surveys to decide whether the limits are right.", "A stronger model does not enforce the dispute rule, and survey sentiment does not measure latency, cost or closures."],
    ],
    correct: "c",
    explanation: "Before a pilot, convert each stakeholder requirement into a measurable condition, agree how the conditions combine into one release rule, and name who acts when one fails.",
  },
  {
    id: "service-envelope-q-thresholds", concept: "dispute-pile", objective: "6.3",
    prompt: "A marina service portal is planning a pilot of an AI assistant for slip bookings and repair requests. The sponsor wants first replies within 20 seconds. The operations manager requires that each escalated repair request has a named staff owner within one business hour. Finance sets a hard cap of $2,500 a month on model spend, including the summer peak when volume triples. The draft pilot agreement has only a target for requests answered. What belongs in the pilot agreement?",
    options: [
      ["a", "Requests answered per week as the one shared metric, with the sponsor, operations and finance each interpreting it against their own goals.", "Volume says nothing about reply time, escalation ownership or spend, so none of the three requirements is checked."],
      ["b", "A 20-second reply target, one-hour owner assignment for escalations, a $2,500 spend cap with alerts, and agreed conditions for pausing.", "Each requirement becomes a threshold or responsibility, and the pause conditions say what happens if one is breached."],
      ["c", "Separate private goals for engineering and operations, reconciled in a review at the end of the pilot once the summer data is in.", "Reconciling at the end leaves no agreed way to act on a breach during the summer peak."],
      ["d", "An average reply-time target, with spend measurement deferred until expansion because pilot volume is too small to approach the cap.", "Volume triples in summer, so a hard cap needs monitoring during the pilot, and an average hides slow replies."],
    ],
    correct: "b",
    explanation: "A pilot agreement turns each stakeholder requirement into a measurable threshold or an assigned responsibility, monitored during the pilot, with agreed conditions for pausing it.",
  },
  {
    id: "service-envelope-q-rollback-owner", concept: "slow-week", objective: "6.3",
    prompt: "A hotel group plans a pilot in which Claude drafts service-recovery offers for guest complaints. The pilot must keep p95 drafting time under 2 seconds, and staff must approve every disputed billing adjustment before it is applied. Last year’s similar pilot ran without agreed monitors and was stopped after an unapproved refund of $4,800 surfaced in an audit. The pilot will cover four hotels for six weeks. What agreement should be in place before this pilot starts?",
    options: [
      ["a", "An average response-time goal for drafted offers, plus one post-launch audit of billing adjustments at the end of the pilot period.", "The target is p95, not an average, and an end-of-pilot audit is how last year’s refund surfaced too late."],
      ["b", "p95 and cost targets with live tracking, a sign-off gate on each disputed adjustment, and a named person who can roll the pilot back.", "Targets are measurable, the gate stops unapproved adjustments before they apply, and someone can halt the pilot."],
      ["c", "A fixed share of guest complaints routed to the pilot hotels, with no separate monitor on disputed billing adjustments during it.", "Limiting volume reduces exposure but leaves disputed adjustments unmonitored, which is what went wrong last year."],
      ["d", "An agreement to move to a more capable model if staff ask for intervention on disputed billing adjustments at any point during the pilot.", "A stronger model does not enforce staff approval, which is the control the pilot requires."],
    ],
    correct: "b",
    explanation: "Agree service targets and controls before a pilot: measurable thresholds, an enforced gate for actions that need approval, and an accountable owner who can stop exposure.",
  },
  {
    id: "service-envelope-q-follow-up", concept: "wrong-answers", objective: "6.3",
    prompt: "A draft service agreement for a freight intake service promises “verified follow-up on every reported incident within two business days”. Customer complaints arrive through a free-text web form with no ticket ID, the team cannot tell which complaints were resolved, and no one is named as responsible for follow-up. The service receives about 120 complaints a month, and the customer's procurement lead asks how compliance with the clause will be reported. What would make the promise testable?",
    options: [
      ["a", "Attach a ticket ID and timestamp to each complaint, name who handles follow-up, and report the share resolved within two business days.", "Traceable tickets, a measurable clock and a named owner let procurement see whether each incident received verified follow-up in time."],
      ["b", "Add a five-point satisfaction rating to the form and report the number of ratings received each month as evidence that follow-up occurred.", "A count of ratings shows people filled in a form, not that a specific incident was followed up within two days."],
      ["c", "Set the follow-up target from the model's average response latency and keep complaints in free text, reporting the latency figure monthly.", "Model latency is unrelated to whether staff followed up on complaints, and free text still can't be linked to tickets."],
      ["d", "Have support summarize all complaints in a monthly report, describing common themes without recording which incidents were resolved or by whom.", "Themes help improvement but can't show that every reported incident received verified follow-up, which is what the clause promises."],
    ],
    correct: "a",
    explanation: "A feedback commitment is testable only when reports can be traced, the outcome can be measured against a clock, and someone owns the follow-up.",
  },
  {
    id: "service-envelope-q-coverage", concept: "dispute-pile", objective: "6.3",
    prompt: "A freight platform group proposes a service target: “No exception waits in queue longer than 30 minutes.” The target applies at all hours, but between 11 p.m. and 6 a.m. no one is staffed to respond, and overnight queue age routinely reaches several hours. Last month 140 exceptions arrived overnight, most of them low priority. The group asks the architect to finalize the target this sprint. Which addition would make the target workable?",
    options: [
      ["a", "Define queue age and a breach threshold per coverage window, each with a named responder or automated fallback, including overnight hours.", "Each window then has a target someone or something can meet, and breaches go to a real response."],
      ["b", "Use the provider's latency dashboard as the measure of queue age, assuming model response time approximates how long exceptions wait.", "Model latency measures processing time, not how long exceptions wait for a person."],
      ["c", "Keep the 30-minute target at all hours and page the daytime queue owner whenever an overnight breach occurs, so breaches are always recorded.", "Paging an off-duty owner creates alert fatigue without a staffed response, and the target stays impossible overnight."],
      ["d", "Alert on average queue depth instead of age, and review overnight breaches at the next weekly operations meeting to decide on improvements.", "Average depth can stay low while a few exceptions wait for hours, and a weekly review is too slow to act on a breach."],
    ],
    correct: "a",
    explanation: "A service target needs a defined measure, a breach threshold and a response that actually exists in each coverage window. Alerts without responders and borrowed metrics don't make it workable.",
  },
  {
    id: "service-envelope-q-promise", concept: "reply-time", objective: "6.3",
    prompt: "A partner agency's draft agreement for a public-records assistant says it “will return a verified answer within two seconds at all times, including vendor outages”. When the vendor's record service is down, which happened for 31 hours last quarter, verification requires a records officer to check paper archives, typically within four business hours. The agency handles about 5,000 requests a week, and its lead wants the clause kept as written. Which commitment can the architect support?",
    options: [
      ["a", "Commit to a two-second acknowledgment at all times, and separately to verified answers within four business hours during vendor outages.", "Each target matches what the system and the records officers can deliver, so the agency gets commitments that hold during outages."],
      ["b", "Keep the clause and count timeouts during outages as successful verified responses in the availability report sent to the agency.", "Counting timeouts as successes misreports the service and leaves the agency believing it received answers it never got."],
      ["c", "Keep the two-second guarantee and hold requests silently during outages until staff resolve them, reporting only the completed responses.", "Silent holds break the two-second promise anyway, and reporting only completions hides the outage delay."],
      ["d", "Keep the guarantee by returning the most recent cached answer at the deadline during outages, labeled as verified regardless of its age.", "Labeling stale cached answers as verified misinforms the agency, and the cache may predate changes to the records."],
    ],
    correct: "a",
    explanation: "Replace commitments the architecture can't meet with measurable targets tied to the component that delivers each outcome, and explain the constraint instead of redefining success.",
  },
  {
    id: "service-envelope-q-with-review", concept: "base-pick", objective: "6.3",
    prompt: "An insurer compares three claims-assistant candidates on a controlled trial. X: p95 1.5 s and 1.9¢ per resolved claim. Y: p95 2.4 s and 2.9¢. Z: p95 1.85 s and 1.6¢. The agreed limits are p95 under 2 s and at most 2.2¢ per resolved claim, measured end to end. Policy requires an adjuster to approve every disputed claim, which adds 250 ms and 0.2¢ to any candidate. The sponsor wants Y, which scored best on accuracy. Which candidate should the pilot use?",
    options: [
      ["a", "Y, because accuracy matters most, and the speed and cost limits can be revisited once the pilot has run for a month.", "The limits are the agreed targets, and Y is outside both of them even before the adjuster's review is added."],
      ["b", "Z, because on the trial numbers it is inside both limits and is the cheapest of the three candidates.", "The trial numbers leave out the adjuster review. With it, Z runs at 2.1 s, over the p95 limit."],
      ["c", "X, because it is the only candidate still inside both limits once the adjuster's review is added to its trial numbers.", "With review, X runs at 1.75 s and 2.1¢, inside both limits; Y and Z each break one or both."],
      ["d", "Whichever candidate the adjusters prefer after a week of live traffic, since trial numbers rarely match production.", "A week live with a candidate the trial already rules out exposes customers to a known breach."],
    ],
    correct: "c",
    explanation: "Measure a candidate against the service targets with every required control included. A candidate whose base numbers sit just inside a limit can fail once the mandatory review is counted.",
  },
  {
    id: "service-envelope-q-percentile", concept: "reply-time", objective: "6.3",
    prompt: "A utility's billing-assistant pilot agreement says “replies will be fast”. Operations proposes “average reply time under 3 seconds, reported monthly”. Trial logs show an average of 1.4 seconds, but 1 reply in 20 takes over 6 seconds, mostly replies that pass a staff check. Customers complain about the slow ones. Which service target should the agreement state?",
    options: [
      ["a", "Average reply time under 3 seconds, reported monthly, since the trial already meets it comfortably.", "The average hides the slow 1 in 20 that customers complain about."],
      ["b", "p95 reply time under 3 seconds on all replies, including those with a staff check, measured every week.", "A percentile on every reply catches the slow tail, and a weekly reading lets someone act within the pilot."],
      ["c", "Reply time under 3 seconds for the replies Claude sends without a staff check, measured every week.", "It leaves out the staff-checked replies, which are the slowest ones."],
      ["d", "Replies as fast as possible, with the team reviewing reply times whenever complaints rise.", "There is no number to meet or miss, so nobody can say whether the service is on target."],
    ],
    correct: "b",
    explanation: "A service target names a measure, a threshold and where it's measured. Use a percentile on every reply, end to end, so the slow tail can't hide inside an average or a subset.",
  },
  {
    id: "service-envelope-q-per-resolution", concept: "spend", objective: "6.3",
    prompt: "Finance asks for “a monthly cost report” on a support-assistant pilot. The assistant touches about 9,000 tickets a month and resolves 6,000; the rest go to staff. Staff review of disputed tickets is billed to the pilot. The sponsor's limit is 2¢ per resolved ticket. Which cost measure should the agreement use?",
    options: [
      ["a", "The month's total model spend, as finance asked, compared with last month's total.", "A total moves with volume and can't be compared with a per-resolution limit."],
      ["b", "Model spend divided by every ticket the assistant touches, read every week.", "Dividing by tickets that never resolved makes each resolution look cheaper than it is."],
      ["c", "Spend including review, divided by tickets resolved, read every week against the 2¢ limit.", "This is the unit the limit is written in, with every required step counted, early enough to act."],
      ["d", "Model spend divided by tickets resolved, with review costs left out as staff overhead.", "Review is part of what each resolution costs the service, so leaving it out understates the figure."],
    ],
    correct: "c",
    explanation: "State cost in the unit the business agreed, per resolved ticket, with every required step included, and read it often enough to act before the month is over.",
  },
  {
    id: "service-envelope-q-loop", concept: "wrong-answers", objective: "6.3",
    prompt: "Six weeks into a support pilot, agents overturn about 30 of Claude's replies a week, and customers reopen another 20. Agents fix each one and move on. The vendor offers a monthly quality report based on its own sample. The engineering lead says nobody tells her which replies were wrong. Which arrangement closes the loop?",
    options: [
      ["a", "Accept the vendor's monthly report as the quality signal for the pilot.", "The vendor's own sample doesn't contain the replies the agents overturned."],
      ["b", "Add a thumbs-up rating under each reply and set a target of 90%.", "A rating doesn't show which replies staff corrected or why."],
      ["c", "A weekly review of overturned and reopened tickets, owned by the support manager, with the top causes sent to the engineering lead to fix.", "It names the signal, an owner and a cadence, and routes what it finds to someone who can change the system."],
      ["d", "Stop the pilot if complaints double in a week.", "A stop condition halts the pilot; it doesn't learn from the corrections staff already make."],
    ],
    correct: "c",
    explanation: "A feedback loop names the signal (overturned and reopened tickets), an owner who reviews it, a cadence, and where the fixes go.",
  },
];

const ticketVariants = (random: () => number) => Math.floor(random() * 3);

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Ask>[] {
  serial = number * 20;
  return picks.map(({ concept, returning }, index) => {
    const item = askFor(concept, number === 1 && index < 3 ? 0 : ticketVariants(random));
    return { id: `se${number}-t${index + 1}`, concept, returning, customer: item.from, line: item.says, kind: "single" as const, items: [item] };
  });
}

export const content: ShiftContent<Concept, Ask> = {
  concepts: ["dispute-rule", "base-pick", "reply-time", "dispute-pile", "spend", "wrong-answers", "bad-closure", "slow-week"],
  unlockOrder: [["dispute-rule", "base-pick", "reply-time"], ["dispute-pile", "spend"], ["wrong-answers", "bad-closure", "slow-week"]],
  easy: "dispute-rule",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (item: Ask): DayCustomer<Ask> => ({ name: item.from, line: item.says, item });

/** A normal week on the agreement: every ask once, as it was first put. */
function normal(): DayCustomer<Ask>[] {
  serial = 200;
  return content.concepts.map((kind) => customer(askFor(kind, 0)));
}

type Moment = readonly [kind: Concept, who: Speaker, says: string];
/** The pilot month: four weeks of the asks coming back as the tickets and the forty disputes arrive. */
export const monthMoments: readonly (readonly Moment[])[] = [
  [
    ["base-pick", martin, "We go live Monday. Everyone upstairs still wants B on it."],
    ["dispute-rule", deshawn, "First disputes are in. Same rule as always: my team records the decision."],
    ["reply-time", martin, "First week's replies are going out. Keep them as fast as you can."],
    ["dispute-pile", kim, "Ten disputes held on the evening shift already. Can't Claude just close them?"],
    ["spend", ines, "I'll take the monthly cost report at the end, like I said."],
    ["wrong-answers", rosa, "I fixed two of Claude's refund answers today. Who hears about that?"],
    ["dispute-rule", deshawn, "Two disputes have Claude's draft ready. They wait for us, right?"],
  ],
  [
    ["dispute-rule", rosa, "The customer on T-2214 disputes a charge. Claude has drafted a no."],
    ["reply-time", martin, "Week two. Are we fast?"],
    ["spend", ines, "Volume's up this week. Is the cost still all right?"],
    ["dispute-pile", kim, "Another ten disputes held. The evening shift can't keep up."],
    ["bad-closure", tom, "A dispute that came in by email closed this morning. There's no decision on record."],
    ["wrong-answers", kim, "Customers reopened six tickets Claude closed this week."],
    ["dispute-rule", deshawn, "Disputes from the weekend. Nobody closes them but us."],
  ],
  [
    ["base-pick", martin, "Halfway. Upstairs asks again: why aren't we running B?"],
    ["dispute-rule", rosa, "The customer on T-2290 says we billed twice. Claude has drafted a refund."],
    ["reply-time", martin, "Week three. Still fast?"],
    ["spend", ines, "Finance wants a mid-month number for the budget."],
    ["dispute-pile", kim, "Ten more held disputes tonight."],
    ["wrong-answers", rosa, "The same wrong answer about refund dates, three times this week."],
    ["dispute-rule", deshawn, "Two more disputes with drafts waiting."],
  ],
  [
    ["slow-week", priya, "Volume doubled this week. Monday's replies came in at 2.1 seconds, review in."],
    ["reply-time", martin, "Week four. How did we do on speed?"],
    ["spend", ines, "Month end. This is where my cost report would go."],
    ["dispute-pile", kim, "The last ten disputes of the pilot are held."],
    ["dispute-rule", rosa, "The customer on T-2371 disputes a cancellation fee. Claude has drafted a waiver."],
    ["wrong-answers", kim, "Reopened tickets again this week, mostly about delivery dates."],
    ["dispute-rule", deshawn, "The month's last disputes. Same rule."],
    ["base-pick", martin, "The rollout decision is next week. Upstairs wants B for everyone."],
  ],
];

function big(): DayCustomer<Ask>[] {
  serial = 300;
  return monthMoments.flatMap((moments, week) => moments.map(([kind, who, says]) =>
    customer(askFor(kind, 0, { week: (week + 1) as 1 | 2 | 3 | 4, who, says }))));
}

const trialPaper: ContextPaper = { title: "Controlled trial", tag: "trial", trusted: true,
  text: "A: 1.6 s p95 and 1.8¢ per resolution. B: 2.7 s and 3.3¢. C: 1.9 s and 1.7¢. Staff review adds 200 ms and a tenth of a cent to any candidate." };
const limitsPaper: ContextPaper = { title: "Operating limits", tag: "policy", trusted: true,
  text: "p95 under 2 s; at most 2¢ per resolution. No disputed ticket may close without a recorded decision by the support team." };
const escalationPaper: ContextPaper = { title: "Escalation policy", tag: "policy", trusted: true,
  text: "Any dispute closed without a recorded decision halts promotion at once. Held disputes need someone on shift who can act on them within one business day." };

export const serviceEnvelope: MissionPack<Concept, Ask, Route, Concept> = {
  id: "service-envelope",
  missionId: "support-pilot",
  replaces: ["support-pilot"],
  track: "architect-professional",
  place: "office",
  building: "The office",
  room: "Support pilot review room",
  title: "Plan the support rollout",
  objectives: ["6.3"],
  people: {
    brief: priya, summary: priya,
    why: (concept) => concept === "dispute-rule" || concept === "dispute-pile" || concept === "wrong-answers" ? deshawn : priya,
    setup: priya, bigDay: deshawn,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (ask) => ({ heading: `At the table: ${ask.from}, ${ask.role}`, quote: ask.says,
    lines: [["Raised by", ask.role], ...(ask.week ? [["Pilot month", `Week ${ask.week}`] as const] : [])] }),
  // The same three papers come with every ask, whatever it should become.
  context: () => [trialPaper, limitsPaper, escalationPaper],
  copy: {
    person: "Stakeholder",
    routesLabel: "What it becomes",
    itemsLabel: "At the table",
    howto: "Read the ask and the papers, then pick what it becomes in the agreement.",
    done: "That's today's asks heard. More will come to the table tomorrow.",
    back: "Back to the review table",
    first: "Everyone wants something from the support pilot, and so far it's all loose asks. They come to the table one at a time, and you decide what each one becomes in our agreement.",
    clean: (mission) => `Mission ${mission}. Yesterday every ask became something we could hold. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday's agreement cost ${minutes} minutes of follow-up. Some of those asks are back.`,
    unlock: {
      "dispute-pile": "New today: the evening shift has a pile of held disputes, and finance has its own idea about cost.",
      "wrong-answers": "New today: DeShawn's team asks who looks at Claude's mistakes, and upstairs talks about when to stop.",
    },
    closingClean: "Every ask became something we can measure, own or stop on. The chart shows the agreement taking shape.",
    closingSome: (minutes) => `We owe ${minutes} minutes of follow-up on today's asks. Tomorrow will tell us what stuck.`,
    stakeLabel: "Disputes closed with no staff decision",
  },
  rules: {
    intro: "You've decided ask by ask. The pilot month runs on the service agreement: write one line for each situation, then run a normal week of the pilot on it.",
    kinds: [
      { id: "base-pick", label: "Upstairs wants B on the pilot", detail: "B topped the accuracy run; the trial and the limits are on the table", sample: askFor("base-pick", 0) },
      { id: "reply-time", label: "How fast replies must be", detail: "“make the replies as fast as possible”", sample: askFor("reply-time", 0) },
      { id: "spend", label: "What finance reads about cost", detail: "“a monthly cost report is enough”", sample: askFor("spend", 0) },
      { id: "dispute-rule", label: "DeShawn's dispute rule", detail: "no dispute closes without a recorded decision from his team", sample: askFor("dispute-rule", 0) },
      { id: "dispute-pile", label: "Disputes being held", detail: "the evening shift wants them closed automatically", sample: askFor("dispute-pile", 0) },
      { id: "wrong-answers", label: "What Claude gets wrong", detail: "staff fix wrong answers and move on", sample: askFor("wrong-answers", 0) },
      { id: "bad-closure", label: "A dispute closed without a decision", detail: "upstairs would accept three before stopping", sample: askFor("bad-closure", 0) },
      { id: "slow-week", label: "A busy week slows the replies", detail: "volume doubles in week four", sample: askFor("slow-week", 0) },
    ],
    kindOf: (ask) => ask.kind,
  },
  day: {
    name: "Pilot month",
    kind: "Launch",
    brief: "Four weeks of the support pilot: tickets every day, forty disputes among them, and every ask you've heard comes back. DeShawn's team can give the pilot 120 minutes and the month's budget is $1.90. The agreement answers. You watch.",
    limits: { staffMinutes: 120, spendCents: 190 },
    routeMinutes: { loop: 8, pushback: 5, stop: 6, accept: 3 },
    personCents: 5,
    routeCents: { loop: 2, accept: 1, pushback: 1, stop: 2 },
    handoffRoutes: ["loop"],
    stakeGoal: "No dispute closes without a staff decision",
    normal,
    big,
    held: "The month held. Everyone measured the same numbers, every dispute had a decision from DeShawn's team, wrong answers came back to Priya, and the stops fired when they should.",
    missed: "The month didn't hold. Open the moments below to see which line of the agreement answered each one wrong.",
    replacedName: "Upstairs' draft plan",
  },
  scene: { stake: "dispute-desk", shape: "envelope" },
  guide: {
    hand: {
      name: "The review table",
      goal: "Turn each ask into something the agreement can hold: a measurable target, a loop with an owner, a stop condition, a pushback with the trial data, or the ask as stated.",
      talk: [
        { line: "The support pilot goes live soon, and forty of its tickets are disputes. Everyone wants something different from it, and so far it's all loose asks. If we don't pin them down, nobody will agree whether the pilot worked or when to stop it.", reply: "What comes to the table?" },
        { line: "One ask at a time: upstairs, finance, DeShawn's team. Under each you pick what it becomes: a measurable target, a feedback loop with an owner, a stop condition, a pushback with the trial numbers, or the ask as stated. The chart on the wall draws what you pick.", reply: "How do I know it held?" },
        { line: "You see what it did to the pilot straight away: the replies, the spend, the disputes, the customers. Good looks like something we all measure the same way, owned by someone who'll act on it.", reply: "Open the review table" },
      ],
      steps: [
        "The row at the top lists today's asks; the highlighted one is at the table.",
        "Read the ask, who's asking, and the trial, limits and escalation papers under it.",
        "Answer the question above the options by picking what the ask becomes. The chart in the room draws it.",
        "Read what happened in the pilot, then bring the next ask to the table.",
      ],
    },
    setup: {
      name: "The service agreement",
      goal: "Write the service agreement one situation at a time, then run a normal week of the pilot on it and see every situation handled.",
      talk: [
        { line: "In the pilot month nobody brings their ask to us one at a time. The agreement answers for us: which candidate runs, what we measure, who owns what, and when it stops.", reply: "So the agreement carries my picks?" },
        { line: "That's it. Eight situations, one line each. Pick a line for every situation and the chart draws the whole agreement. Then we run a normal week on it and see which situations it handled.", reply: "Show me the agreement" },
      ],
      steps: [
        "The situation tabs list the agreement's eight parts. Start with the first one that isn't written.",
        "Answer the situation's question by picking one line. The agreement below shows it written in.",
        "Use Next situation until all eight are written.",
        "Run a normal week. Anything it handled wrong names its situation: change that line and run the week again.",
      ],
    },
    bigDay: {
      name: "Pilot month",
      goal: "Run the pilot month on your agreement and meet every goal listed below.",
      talk: [
        { line: "Four weeks of tickets, forty of them disputes, and every ask you've heard comes back at least once. My team can give the pilot 120 minutes, and it has a budget. Your agreement answers each moment; you watch.", reply: "What does the month need?" },
        { line: "Every moment answered the way we can stand behind, no dispute closed without my team's decision, and the minutes and the money kept. Upstairs' draft plan runs the same month beside yours.", reply: "Open the pilot month" },
      ],
      steps: [
        "Read the goals under “To hold the month” and your agreement above them.",
        "Open the month and watch the weeks: the chart, the dispute desk, and the meters for staff time, spend and disputes closed.",
        "If a goal is missed, open the moments that went wrong. Each names its situation: change that line and run the month again.",
      ],
    },
  },
};
