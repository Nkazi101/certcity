// Northline Systems · "Hand the service to operations" (CCAR-P, pre-December codes: 1.2 the end-to-end flow, 1.4
// specialist agents, 1.5 decomposing long work, 2.2 prompts and guardrails, 2.5 reusing a Skill, 4.4 isolating a failure,
// 6.4 documenting what's deployed, 6.5 handoff and monitoring, 7.1 configuring Claude Code, 7.2 team workflows: deduped
// findings and who owns Claude's changes). research/mission-briefs/handover-binder.md is the design.
// Priya Shah leaves the project tonight. Since r17 went out at 14:00, W-19 (the Claude agent that saves residents'
// requests) has every save refused: r17 moved its tools to an account that can't write. Residents must reach a person
// within a 10-minute incident clock, and Devon Hill's shift takes over at 18:00 with only what is written down. Each
// thing that lands on the handover desk gets one move, chosen from three answers. Most things are their kind's usual
// situation; one seed per kind (a "counter") has a fact that makes the usual move wrong, so the facts decide, not the
// kind (`correctRoute` reads `twist`). A counter happens somewhere of its own (W-22, the bulky-waste agent; the permits
// team; another pair of reports), so it never contradicts the W-19 afternoon it shares a day with. Every kind draws its
// three answers from a pool of five or six: the counter's right move also turns up, wrong, on plain seeds, and each
// counter offers a wrong option of its own, so "the one I haven't seen" is never the key (scripts/check-binder.cjs plays
// a learner with memory over real days to prove it). Stage 2 writes the usual moves as the pages of a binder; the big
// day is Devon's night (r23, W-31), worked from the binder alone, on plain seeds only.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "alert" | "stranded" | "denied" | "packet" | "evidence" | "import" | "prompt" | "procedure" | "findings" | "config" | "accountability";
/**
 * What a move amounts to, whatever it's about: get a person on it, trace it to its source, pin the exact thing down, put
 * it up for show, pass on the whole pile, do it over, or lean on someone else's version. Each answer on screen has its
 * own words; these are only the consequence model's names for them.
 */
export type Route = "person" | "trace" | "pin" | "announce" | "pile" | "redo" | "defer";
/** A by-hand seed whose facts make its kind's usual move wrong. */
export type Twist = "owned" | "reads" | "line" | "has-all" | "depends" | "disk" | "tool" | "central" | "two-failures" | "plan" | "rubber-stamp";

export type Report = { id: string; by: string; words: string; contract: string; input: string; where: string };
/** One incident's facts: Priya's afternoon on r17, or Devon's night on r23. */
export type Incident = {
  shift: "afternoon" | "night";
  release: string;
  previous: string;
  /** When the release went out, when on-call took a page, and when the first resident started waiting. */
  at: string;
  pagedAt: string;
  firstAt: string;
  worker: string;
  /** What the deploy changed about the account the agent's tools run as. */
  change: string;
  /** The agent's instructions version now, and the next one to ship. */
  version: string;
  next: string;
  /** Requests in the test set (eval set), and where it lives. */
  evals: number;
  evalPath: string;
  fixture: string;
  stages: readonly string[];
  done: string;
  doneAt: string;
  failed: string;
  failedAt: string;
  rows: number;
  checked: string;
  gap: string;
  skill: string;
  reports: readonly Report[];
  /** Report ids that are one defect (same API call and failing input). */
  same: readonly [string, string];
  /** Who works from the packet next: Devon, or (at night) the morning team. */
  taker: string;
};

export const afternoon: Incident = {
  shift: "afternoon", release: "r17", previous: "r16", at: "14:00", pagedAt: "14:01", firstAt: "14:06", worker: "W-19",
  change: "moved W-19's tools to an account that can't write", version: "v12", next: "v13", evals: 40, evalPath: "evals/w19",
  fixture: "w19-save-refused.json", stages: ["validate", "write"], done: "validate", doneAt: "02:10", failed: "write", failedAt: "02:40", rows: 312,
  checked: "collection A", gap: "collection B", skill: ".claude/skills/contract-review",
  reports: [
    { id: "R-1", by: "helper 1", words: "Refund total can go below zero", contract: "POST /refunds", input: "refund-negative.json", where: "refunds.ts:88" },
    { id: "R-2", by: "helper 2", words: "Amount field accepts negatives", contract: "POST /refunds", input: "refund-negative.json", where: "validate.ts:41" },
    { id: "R-3", by: "helper 3", words: "Currency missing from export", contract: "GET /export", input: "export-no-currency.json", where: "export.ts:12" },
  ],
  same: ["R-1", "R-2"], taker: "Devon",
};

export const night: Incident = {
  shift: "night", release: "r23", previous: "r22", at: "22:00", pagedAt: "22:01", firstAt: "22:06", worker: "W-31",
  change: "moved W-31's tools to an account that can't write permits", version: "v7", next: "v8", evals: 30, evalPath: "evals/w31",
  fixture: "w31-permit-save-refused.json", stages: ["validate", "transform", "write"], done: "validate", doneAt: "03:05", failed: "transform", failedAt: "03:40", rows: 140,
  checked: "collection C", gap: "collection D", skill: ".claude/skills/release-review",
  reports: [
    { id: "R-4", by: "helper 1", words: "Amount is wrong on invoices", contract: "POST /invoices", input: "invoice-rounding.json", where: "invoices.ts:52" },
    { id: "R-5", by: "helper 2", words: "Amount accepts negative values", contract: "POST /permits", input: "permit-negative-fee.json", where: "permits.ts:31" },
    { id: "R-6", by: "helper 3", words: "Negative permit fee accepted", contract: "POST /permits", input: "permit-negative-fee.json", where: "fees.ts:17" },
  ],
  same: ["R-5", "R-6"], taker: "the morning team",
};

/** The other agent Devon also takes over: W-22 books bulky-waste pickups. Six counters happen on it, so their facts never
 *  clash with the W-19 afternoon on the same day. */
export type Agent = { worker: string; job: string; release: string; previous: string; at: string; pagedAt: string; fixture: string; evals: number };
export const sideAgent: Agent = { worker: "W-22", job: "books bulky-waste pickups", release: "r9", previous: "r8", at: "13:30", pagedAt: "13:31", fixture: "w22-pickup-dropped.json", evals: 25 };
const onSide: readonly Twist[] = ["owned", "line", "has-all", "depends", "disk", "tool"];

/** Who says a line on the desk. */
export type Voice = "priya" | "devon" | "ben" | "ana" | "resident";
/** A proposal in the speaker's line: the move it suggests, and whether it's the speaker's own idea or someone else's. */
export type Pitch = { route: Route; by: "self" | "other" };

/** One thing that lands on the handover desk. */
export type Event = {
  id: string;
  kind: Concept;
  incident: Incident;
  /** Which seed of its kind (0–2 plain, 3 the counter). */
  variant: number;
  /** Which of each answer's two wordings is shown. */
  wording: 0 | 1;
  twist?: Twist;
  /** The agent a counter happens on, when it isn't the incident's own (W-22). */
  agent?: Agent;
  pitch?: Pitch;
  voice: Voice;
  who: string;
  role: string;
  portrait?: string;
  /** What they say: a symptom and a pointer, sometimes a proposal, never the answer key. */
  line: string;
  /** Residents at the door: how many, what they came to do, and whether it only needs reading. */
  residents?: { count: number; need: string; read: boolean };
};

const people: Record<Exclude<Voice, "resident">, { name: string; role: string; portrait?: string }> = {
  priya: { name: "Priya Shah", role: "Engineering lead, leaving tonight", portrait: "priya" },
  devon: { name: "Devon Hill", role: "Takes over at 18:00" },
  ben: { name: "Ben Okafor", role: "Reviewer on Priya's team" },
  ana: { name: "Ana Ruiz", role: "Reviewer on Priya's team" },
};
const priya: Speaker = { name: people.priya.name, role: people.priya.role, portrait: "priya" };
const devon: Speaker = { name: people.devon.name, role: people.devon.role };

export const routes = [
  { id: "person", label: "Get a person on it", hint: "Someone accountable takes it" },
  { id: "trace", label: "Trace it to its source", hint: "Tie it to the evidence that shows what it is" },
  { id: "pin", label: "Pin the exact thing down", hint: "The release, the file, the line, the limit" },
  { id: "announce", label: "Put it up for show", hint: "A notice, a score, a tag or a link" },
  { id: "pile", label: "Pass on the whole pile", hint: "Everything at once, or one size for all" },
  { id: "redo", label: "Do it over", hint: "Undo, restart, copy again" },
  { id: "defer", label: "Lean on someone else's version", hint: "An agreed summary, a default, another reviewer" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

// The exam terms name the skill, never the move that answers it (the chip shows them before a pick).
const conceptNotes: ShiftContent<Concept, Event>["conceptNotes"] = {
  alert: {
    title: "The alarm goes off",
    note: "Page the person on call first: the rotation answers in a minute, and that person owns every decision after, including a rollback. A dashboard post tells people without putting anyone in charge.",
    examTerm: "Escalation path in an incident runbook", objective: "6.5",
  },
  stranded: {
    title: "Residents at the door",
    note: "Saving is down, so give residents a way round it: a person takes the request by hand. An auto-reply leaves them with nobody, and a held queue files every try when saving returns.",
    examTerm: "Fallback routing without duplicate effects", objective: "1.2",
  },
  denied: {
    title: "Why saves are refused",
    note: "W-19 asks to save exactly as before and is refused, and r17 changed the account its tools run as. Compare what that account may do in each release, then give back only what it lost.",
    examTerm: "Root cause from the activity record (trace): a tool permission error or a prompt failure, and its fix", objective: "4.4",
  },
  packet: {
    title: "Devon's packet",
    note: "Name what's running: release, model ID and instructions version. Claude model IDs are pinned snapshots with retirement dates, so the next team knows when to test a replacement. Add the replay file, the test set to rerun before any change, and who to call.",
    examTerm: "Operational handoff completeness", objective: "6.4",
  },
  evidence: {
    title: "The Claude helpers report",
    note: "Pass on each finding with the source it came from, and write down what couldn't be checked. A confidence score can't be checked, and an agreed summary makes the unread collection read as fine.",
    examTerm: "Subagent output for synthesis", objective: "1.4",
  },
  import: {
    title: "Last night's import",
    note: "The finished stage's result is saved. Resume at the stage that failed, after clearing its half-written rows. Starting over reruns finished work; resuming over the partial rows writes them twice.",
    examTerm: "Restarting staged work without duplicate effects", objective: "1.5",
  },
  prompt: {
    title: "W-19's instructions",
    note: "When answers to the same question vary, the instructions usually leave something unsaid. Say what an answer must contain and how long it can be, without forcing one reply onto questions that really differ.",
    examTerm: "System prompt revision: scope and format", objective: "2.2",
  },
  procedure: {
    title: "The review steps",
    note: "Put the review steps where Claude Code reads them in every repo that needs them: one plugin with the Skill inside. A copy per repo drifts, and a wiki page isn't picked up by itself.",
    examTerm: "Distributing a Claude Code workflow across repos", objective: "2.5",
  },
  findings: {
    title: "The helpers' bug reports",
    note: "Sort reports by the API call they break, the input that breaks it, and what goes wrong. Two reports of one bug in different words are one finding; two failures from one input are two.",
    examTerm: "Merging subagents' findings by root cause", objective: "7.2",
  },
  config: {
    title: "A run nobody watches",
    note: "A run with nobody watching can't wait for approval. Use dontAsk and pre-approve only the commands it needs: anything that would need approval is refused, while reads still run. bypassPermissions removes every check and belongs only in an isolated sandbox.",
    examTerm: "Permission modes for headless and hands-on runs", objective: "7.1",
  },
  accountability: {
    title: "Who owns Claude's changes",
    note: "Code Claude writes still needs a person who reads and approves each change, and answers for it. An AI reviewer or a tag makes nobody accountable, and neither does a name on changes too big to read.",
    examTerm: "Human accountability for AI-generated code", objective: "7.2",
  },
};

// ---- The seeds: what lands on the desk ------------------------------------------------------------------------------

const needs = ["renew a parking permit", "change a bin collection day", "update a home address", "book a bulky-waste pickup", "report a broken streetlight"] as const;
export const residentNames = ["Rosa Diaz", "Kofi Asante", "Mina Shah", "Theo Brandt", "Grace Obi", "Owen Pryce", "Hana Ito", "Peter Novak", "Joan Lindqvist", "Felix Grant"];

/** A seed: who speaks, any twist and proposal, and the line (built from the incident). */
type Seed = { voice: Voice; twist?: Twist; pitch?: Pitch; line: (i: Incident, residents?: Event["residents"]) => string };
const self = (route: Route): Pitch => ({ route, by: "self" });
const other = (route: Route): Pitch => ({ route, by: "other" });

/**
 * Four seeds per kind: three plain (a symptom, a tempting wrong proposal, a right one), then the counter, which states
 * the symptom, proposes the right move, or proposes a wrong one (the usual move or another), so its speaker is no tell.
 */
const seeds: Record<Concept, readonly Seed[]> = {
  alert: [
    { voice: "priya", line: (i) => `The alarm on ${i.worker}, the Claude agent that saves residents' requests, just went off.` },
    { voice: "devon", pitch: self("redo"), line: (i) => `Saves on ${i.worker} are failing. I'd roll back to ${i.previous} right now; it worked this morning.` },
    { voice: "ben", pitch: other("person"), line: (i) => `The ${i.worker} alarm is going. Ana says do what we always do: page whoever's on call.` },
    { voice: "ana", twist: "owned", line: () => "Another alarm: W-22, the agent that books bulky-waste pickups. It's red on the board." },
  ],
  stranded: [
    { voice: "resident", line: (_, r) => `I've tried three times to ${r!.need}. It just spins. ${r!.count === 2 ? "There's one more of us" : `There are ${r!.count - 1} more of us`} out here.` },
    { voice: "resident", pitch: self("announce"), line: (_, r) => `I need to ${r!.need} today. Can't you just text us all when it's working?` },
    { voice: "resident", pitch: self("person"), line: (_, r) => `The page spins when I try to ${r!.need}. Is there someone who can write it down?` },
    { voice: "resident", twist: "reads", pitch: self("person"), line: (_, r) => `There are ${r!.count} of us wanting to ${r!.need}. Could someone at a desk do it for us, like this morning?` },
  ],
  denied: [
    { voice: "priya", line: (i) => `Since ${i.release} went out, ${i.worker} can read records, but every save comes back “permission denied”.` },
    { voice: "devon", pitch: other("redo"), line: (i) => `Saves refused since ${i.release}. Ben thinks the new instruction line broke it; he'd put the old one back.` },
    { voice: "ben", pitch: self("trace"), line: (i) => `${i.worker} reads fine and every save bounces. What did ${i.release} do to whatever it runs as?` },
    { voice: "priya", twist: "line", line: () => "W-22 can't save bookings since this morning either. Same trouble as ours?" },
  ],
  packet: [
    { voice: "devon", line: (i) => `I take over at 18:00, and you'll all be gone. If ${i.worker} breaks again at midnight, what will I have?` },
    { voice: "priya", pitch: other("announce"), line: () => "Ben says the dashboard screenshots and my two-page write-up cover the afternoon. Enough for Devon?" },
    { voice: "ana", pitch: other("pin"), line: () => "Devon wants what's running, a replay, the tests and who to call. Is that his packet?" },
    { voice: "devon", twist: "has-all", pitch: other("defer"), line: () => "W-22's packet is nearly done. Priya says just add her mobile for after 18:00. That covers it?" },
  ],
  evidence: [
    { voice: "priya", line: () => "Our two Claude helpers have reported back: one checked access, one checked records." },
    { voice: "ana", pitch: self("defer"), line: () => "Both helpers say records are fine. Can we give Devon one agreed line and move on?" },
    { voice: "devon", pitch: self("trace"), line: () => "The helpers are back. I'd want each finding with where it came from. What do I get?" },
    { voice: "priya", twist: "depends", line: () => "Two more helpers are back, on W-22's booking records. Devon works on those tonight." },
  ],
  import: [
    { voice: "devon", line: (i) => `Last night's import stopped halfway: ${stage(i.done)} finished, then ${stage(i.failed)} died. It must run before the morning batch.` },
    { voice: "ben", pitch: self("redo"), line: () => "The import's stuck halfway. I'd start it again from the top so everything's clean." },
    { voice: "priya", pitch: self("pin"), line: (i) => `Same as every time: clear ${stage(i.failed)}'s half-written rows, then resume there. Agreed?` },
    { voice: "devon", twist: "disk", pitch: other("pin"), line: () => "W-22's import stopped too, at the write stage. Ben would clear its half-written rows and resume, as usual." },
  ],
  prompt: [
    { voice: "ana", line: (i) => `Residents ask ${i.worker} the same bin-day question and get very different answers back.` },
    { voice: "ben", pitch: self("pile"), line: (i) => `${i.worker}'s answers are all over the place. I'd give it one fixed reply for everyone.` },
    { voice: "priya", pitch: self("pin"), line: (i) => `${i.worker}'s answers vary too much. Its instruction line should say what an answer contains.` },
    { voice: "ana", twist: "tool", pitch: self("pin"), line: () => "Some of W-22's answers gave no pickup day. I'd make its instructions stricter, like we did this afternoon." },
  ],
  procedure: [
    { voice: "ben", line: () => "From tomorrow Devon's teams review API changes with Claude Code. Our review steps exist in two copies that disagree." },
    { voice: "devon", pitch: other("redo"), line: () => "The permits team needs the review steps tonight. Ana says just copy the Skill folder into their repo." },
    { voice: "ana", pitch: other("pin"), line: () => "Ben wants the steps packaged once and installed by both repos. Would that do for Devon?" },
    { voice: "ben", twist: "central", pitch: self("pin"), line: () => "Security sent a hook that blocks pushes to production. I'll ship it inside the review plugin with the steps." },
  ],
  findings: [
    { voice: "ana", line: () => "Our coordinator is merging what three Claude review helpers found. Some of their reports may be one bug." },
    { voice: "ben", pitch: self("defer"), line: () => "None of the three reports has the same title, so I'd file them as three separate bugs." },
    { voice: "devon", pitch: self("trace"), line: () => "I'd match them by API call and the input that breaks it, as usual. Which are one bug?" },
    { voice: "ana", twist: "two-failures", line: () => "Two more reports for the coordinator: same call, same input file." },
  ],
  config: [
    { voice: "devon", line: (i) => `From tonight ${i.worker}'s test set runs at 02:00 on the build server, with nobody watching.` },
    { voice: "devon", pitch: other("pile"), line: () => "Ben says switch every permission check off for the 02:00 run, since nobody's there to approve. Fine?" },
    { voice: "priya", pitch: other("pin"), line: () => "Ana's night job doesn't ask for anything and pre-approves only its own test command. Copy that?" },
    { voice: "devon", twist: "plan", line: () => "Before tonight I'm changing the address records with Claude Code, here on my laptop. How do I run it?" },
  ],
  accountability: [
    { voice: "priya", line: () => "Claude writes most of our fixes now, and they merge after its own review. Devon inherits all of it." },
    { voice: "ben", pitch: self("defer"), line: () => "The Claude reviewer catches more than I do. I'd let it approve the small changes on its own." },
    { voice: "devon", pitch: self("person"), line: () => "When one of Claude's changes breaks at night, I need to know who read it. Can each carry a name?" },
    { voice: "devon", twist: "rubber-stamp", pitch: self("person"), line: () => "Sam's name is on every approval the permits team made yesterday, so someone owns them. Covered?" },
  ],
};
/** How many plain seeds each kind has (the binder, the evening and the night draw only from these). */
export const plainSeeds = 3;
export const seedCount = (kind: Concept) => seeds[kind].length;

/** An event of this kind; `pick` chooses the seed, `incident` the afternoon or the night, `given` names it for a day. */
export function eventFor(kind: Concept, pick: number, incident: Incident = afternoon, given?: { id?: string; resident?: number; wording?: 0 | 1 }): Event {
  const pool = seeds[kind];
  const variant = ((pick % pool.length) + pool.length) % pool.length;
  const seed = pool[variant];
  const n = given?.resident ?? variant;
  const residents = kind === "stranded"
    ? seed.twist === "reads" ? { count: 4, need: "check their bin collection day", read: true } : { count: 2 + (n % 4), need: needs[n % needs.length], read: false }
    : undefined;
  const speaker = seed.voice === "resident" ? { name: residentNames[n % residentNames.length], role: "Resident at the door" } : people[seed.voice];
  return {
    id: given?.id ?? `${incident.release}-${kind}-${variant}`, kind, incident, variant, wording: given?.wording ?? (variant % 2) as 0 | 1,
    ...(seed.twist ? { twist: seed.twist } : {}), ...(seed.twist && onSide.includes(seed.twist) ? { agent: sideAgent } : {}), ...(seed.pitch ? { pitch: seed.pitch } : {}),
    voice: seed.voice, who: speaker.name, role: speaker.role, ...("portrait" in speaker && speaker.portrait ? { portrait: speaker.portrait } : {}),
    line: seed.line(incident, residents), ...(residents ? { residents } : {}),
  };
}

export const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** An import stage in words ("the write stage"); bare names stay in commands only. */
export const stage = (name: string) => `the ${name} stage`;
/** The agent an event is about: its counter's own (W-22), or the incident's. */
export const workerOf = (event: Event) => event.agent?.worker ?? event.incident.worker;

// ---- What's on screen: the box, the question and the three answers ----------------------------------------------------

/** The kinds on the 10-minute incident clock; their answers show minutes. */
export const clockKinds: readonly Concept[] = ["alert", "stranded", "denied"];
export const onClock = (event: Event) => clockKinds.includes(event.kind);

export type Box = { kind: string; headline?: string; facts: readonly (readonly [string, string])[]; details: string };
/**
 * The box: what is true right now, in large type, with at most two facts (the reports are the one exception: the rows
 * are the thing). Never what's required, never why: a fact the answer turns on is stated as a fact, on the face of the
 * box (More details holds background only).
 */
export function evidenceOf(event: Event): Box {
  const i = event.incident;
  const s = event.agent ?? sideAgent;
  const skillName = i.skill.split("/").at(-1)!;
  switch (event.kind) {
    case "alert": return event.twist === "owned"
      ? { kind: `The alarm on ${s.worker}`, headline: `Every booking refused since ${s.release} went out at ${s.at}`,
        facts: [["In charge", `Mo Reyes, on call, since ${s.pagedAt}`], ["The cause", "not found yet"]],
        details: `${s.worker} ${s.job}. ${s.release} changed its booking tool's settings and made a one-way change to its records.` }
      : { kind: "The alarm", headline: `Every save refused since ${i.release} went out at ${i.at}`,
        facts: [["Reading records", "still works"], ["In charge", "nobody yet"]],
        details: `${i.release} also made a one-way change to the records at ${i.at}. On call this week: the platform rotation, by pager.` };
    case "stranded": {
      const r = event.residents!;
      return { kind: "At the residents' door", headline: `${r.count} residents waiting to ${r.need}`,
        facts: [["Saving anything", `refused while ${i.worker}'s saves fail`], r.read ? ["Reading records", "still works"] : ["First in line", `waiting since ${i.firstAt}`]],
        details: r.read ? `${i.worker} can look up a collection day and read it back.` : "Each resident has tried more than once." };
    }
    case "denied": return event.twist === "line"
      ? { kind: `Why ${s.worker} can't save`, headline: "Reading works; every save: “permission denied”",
        facts: [["The account its tools run as", `unchanged since ${s.previous}`], [`Where ${s.worker} asks to save`, "/archive (before: /bookings)"]],
        details: `${s.worker} ${s.job}. Its instruction line changed this morning: “File each booking in the archive.” Its account may write to /bookings.` }
      : { kind: `What ${i.release} changed`, headline: "Reading works; every save: “permission denied”",
        facts: [[`${i.release} changed`, `one line of ${i.worker}'s instructions, and the account its tools run as`], [`What ${i.worker} asks to save`, `the same as under ${i.previous}`]],
        details: `Since: ${i.at}. The code that saves: unchanged. Also in ${i.release}: a one-way change to the records.` };
    case "packet": return event.twist === "has-all"
      ? { kind: `${s.worker}'s packet for Devon`, headline: `So far: ${s.release}, ${s.fixture} and the ${s.evals}-request test set`,
        facts: [["If it breaks at midnight", "the packet says “call Priya”"], ["Priya, from 18:00", "off this project"]],
        details: `${s.worker} ${s.job}. On call this week: Mo Reyes, by pager.` }
      : { kind: "Devon's packet", headline: "So far: dashboard screenshots and Priya's two-page write-up",
        facts: [["Running now", `${i.release}: ${i.worker}'s model ID and instructions ${i.version}`], ["Devon's job tonight", `ship the save fix, then instructions ${i.next}`]],
        details: `In the repo: ${i.fixture} replays one refused save (a replay file). ${i.evalPath}: ${i.evals} past requests with checked answers (a test set). On call this week: Mo Reyes, by pager.` };
    case "evidence": return event.twist === "depends"
      ? { kind: `What two Claude helpers (subagents) sent back on ${s.worker}`, headline: "Access: no problems · Records: no failures in collection P1",
        facts: [["Collection P2", "unreachable while the helper ran"], ["Devon's job at 19:00", "a one-way change to collection P2"]],
        details: `How sure each helper says it is: 0.94 and 0.90. Where each finding came from: ${s.worker}'s activity record; collection P1.` }
      : { kind: "What the two Claude helpers (subagents) sent back", headline: `Access: saves refused since ${i.release} · Records: no failures in ${i.checked}`,
        facts: [["The records helper read", i.checked], [upper(i.gap), "unreachable while it ran"]],
        details: `How sure each helper says it is: 0.92 and 0.88. Where each finding came from: ${i.worker}'s activity record; ${i.checked}.` };
    case "import": return event.twist === "disk"
      ? { kind: `${s.worker}'s importer`, headline: "validate ✓ 01:40 → write ✕ 02:15, 96 rows half-written",
        facts: [[`${upper(stage("validate"))}'s result`, "saved"], ["Its last line", "“records disk full”"]],
        details: "Stages: validate → write. Commands: importer run · importer resume --from <stage> · add --discard-partial to clear that stage's partial rows first." }
      : { kind: "The importer", headline: `${i.done} ✓ ${i.doneAt} → ${i.failed} ✕ ${i.failedAt}, ${i.rows} rows half-written`,
        facts: [[`${upper(stage(i.done))}'s result`, "saved"], ["Its last line", "“records server not responding” · back since 02:50"]],
        details: `Stages: ${i.stages.join(" → ")}. The records disk: 60% free. Commands: importer run · importer resume --from <stage> · add --discard-partial to clear that stage's partial rows first.` };
    case "prompt": return event.twist === "tool"
      ? { kind: `${s.worker}'s answers about pickups`, headline: "5 answers today; 4 give no pickup day",
        facts: [["Its instruction line", "“Give the pickup day and what to put out, in under 60 words.”"], ["The 4 without a day", "all for streets added in March"]],
        details: `${s.worker} finds each street's pickup day with a street lookup tool, then writes the answer.` }
      : { kind: `${i.worker}'s answers to bin-day questions`, headline: "5 answers today: 12 to 240 words; 2 never say which bin",
        facts: [["Its instruction line", "“Answer residents' questions helpfully.”"], ["It's also asked about", "missed pickups and bulky waste"]],
        details: `${i.worker} finds each street's day with a street lookup tool, then writes the answer. Today the lookup returned a day for all 5.` };
    case "procedure": return event.twist === "central"
      ? { kind: "Security's new hook", headline: "A hook that blocks pushes to production",
        facts: [["Security's rule", "no team may switch the hook off"], ["The review plugin", "each repo turns it on in its own settings"]],
        details: `The review steps: the ${skillName} Skill, in that plugin. Managed settings, set by the platform team, reach every machine here, and teams can't change them.` }
      : { kind: "The review steps", headline: "Two copies today, a Skill and a wiki page, and they don't match",
        facts: [["In the service repo", `${i.skill} (a Skill: steps Claude Code follows)`], ["Devon's teams work in", "the service repo by day, the permits repo at night"]],
        details: "On the team wiki: an older version of the steps. A plugin is one package of Skills (and hooks or helpers) that any repo can install from the team's catalogue, called a marketplace." };
    case "findings": return event.twist === "two-failures"
      ? { kind: "Two more reports for the coordinator", facts: [["R-11 · helper 1", "“Pickup price goes below zero” · POST /pickups · pickup-weekend.json"], ["R-12 · helper 2", "“Confirmation email sent twice” · POST /pickups · pickup-weekend.json"]],
        details: "POST /pickups is the API call a report is about (an endpoint). R-11: the price shows −€12. R-12: the resident got two emails." }
      : { kind: `The ${i.reports.length} reports the coordinator is merging`, facts: i.reports.map((report) => [`${report.id} · ${report.by}`, `“${report.words}” · ${report.contract} · ${report.input}`] as const),
        details: `Three Claude review helpers (subagents) ran in parallel; a coordinator merges what they found. Where in the code: ${i.reports.map((report) => `${report.id} ${report.where}`).join(", ")}. All three are rated “high”. ${i.reports[0].contract} is the API call a report is about (an endpoint).` };
    case "config": return event.twist === "plan"
      ? { kind: "Devon's next job", headline: "Change 9,000 address records to the new format",
        facts: [["The change", "one way: the old format can't be restored"], ["Where it runs", "Devon's laptop, with Devon at it"]],
        details: "Claude Code will write and run the change script. In plan mode Claude reads and plans; edits wait until the plan is approved." }
      : { kind: "Tonight's test run", headline: "claude -p \"run the test set\" · 02:00 · nobody watching",
        facts: [["The job runs", "npm run evals on the build server"], ["Also on that server", "the deploy key for production"]],
        details: `With no permission mode set, a claude -p run denies any tool call that would need approval. ${i.evalPath} holds ${i.evals} requests.` };
    case "accountability": return event.twist === "rubber-stamp"
      ? { kind: "How the permits team's Claude changes merge", headline: "Yesterday: Sam Lee approved 41 of Claude's changes in 18 minutes",
        facts: [["Each change", "600 to 2,000 lines"], ["Name on each approval", "Sam Lee"]],
        details: "Each change passed Claude's own review first. Two of yesterday's changes broke a page today. Devon's teams take this over at 18:00." }
      : { kind: "How Claude's changes merge", headline: "This week: 23 changes Claude wrote, merged after its own review",
        facts: [["Approved by", "the Claude review bot"], ["Name on each merge", "the bot's"]],
        details: "Two of this week's changes broke a page. Devon's team takes over all of it at 18:00." };
  }
}

/** The question about this thing. Plain and counter share one, so the wording never tells them apart. */
export const questions: Record<Concept, string> = {
  alert: "The alarm is going off. What do you do first?",
  stranded: "Saving is broken for now. What happens to these residents?",
  denied: "What do you do about the refused saves?",
  packet: "What does the packet still need?",
  evidence: "What happens with their findings before Devon starts?",
  import: "How do you get the import going again?",
  prompt: "What changes so the answers come out right?",
  procedure: "How does this reach Devon's teams?",
  findings: "What makes two of these reports the same bug?",
  config: "How should Claude Code's permissions be set for this?",
  accountability: "What should change in how these changes merge?",
};

type Wording = readonly [label: string, detail: string];
/** One answer on offer: its route, two wordings, and the minutes it takes (on the incident clock only). */
type AnswerSpec = readonly [Route, Wording, Wording, number?];
/** Each kind's pool of answers, and which three each seed offers (plain seeds 0–2, then the counter). The usual move is on
 *  every plain seed; seeds 1 and 2 add the move the counter calls for (wrong on a plain seed) or another plain trap; the
 *  counter offers its right move, a wrong move nobody else offers, and the usual move or a plain trap. */
type Pool = { specs: Readonly<Record<string, AnswerSpec>>; sets: readonly (readonly string[])[] };

function poolOf(event: Event): Pool {
  const i = event.incident;
  const s = event.agent ?? sideAgent;
  const counter = !!event.twist;
  const rel = counter && event.agent ? s.release : i.release;
  const worker = workerOf(event);
  switch (event.kind) {
    case "alert": return {
      specs: {
        page: ["person", ["Page the engineer on call", "the pager rings one named person"], ["Page this week's on-call", "one named person gets the alarm"], 1],
        dash: ["announce", ["Post it on the status dashboard", "everyone who looks sees saves failing"], ["Put it on the status dashboard", "anyone can see saves are failing"], 5],
        roll: ["redo", [`Roll back to ${counter ? s.previous : i.previous}`, `put yesterday's release back in place of ${rel}`], ["Roll back to yesterday's release", `undo ${rel} and restart`], 6],
        change: ["trace", [`Find out what ${rel} changed`, `${worker}'s settings, before and after`], [`Look at what ${rel} changed`, `compare ${worker}'s settings in both`], 2],
        email: ["pile", ["Email the whole team the alarm", "everyone gets the logs at once"], ["Send the alarm to every engineer", "the full logs, to the whole team"], 3],
      },
      sets: [["page", "dash", "roll"], ["page", "roll", "change"], ["page", "dash", "change"], ["change", "email", "page"]],
    };
    case "stranded": return {
      specs: {
        staff: ["person", ["Staff take requests by hand", "a person writes each one down"], ["Have staff take them by hand", "someone writes each request down"], 3],
        hold: ["pile", ["Hold requests until saving works", `${i.worker} saves them when it recovers`], ["Queue them until saving is back", "each try is kept and saved later"], 2],
        reply: ["announce", ["Send them an auto-reply", "each gets a message saying we know"], ["Turn on the auto-reply", "residents hear we're on it"], 1],
        agent: ["pin", [`Let ${i.worker} answer each of them`, "it reads each one's record back"], [`Send each of them over to ${i.worker}`, "it looks their record up and replies"], 1],
        later: ["defer", ["Ask them to come back tomorrow", "saving should work by then"], ["Book them in again for tomorrow", "they return once saving works"], 1],
      },
      sets: [["staff", "hold", "reply"], ["staff", "reply", "agent"], ["staff", "hold", "agent"], ["agent", "later", "staff"]],
    };
    case "denied": return {
      specs: {
        compare: ["trace", [`Compare its account in ${counter ? s.previous : i.previous} and ${rel}`, "what its tools may write, in each"], ["Check the account its tools run as", `${counter ? s.previous : i.previous} against ${rel}`], 2],
        undo: ["redo", [`Undo ${rel}'s instruction line`, "put the old line back"], ["Restore the old instruction line", `as it was under ${i.previous}`], 2],
        logs: ["announce", ["Turn on full logging for refused saves", "every request and reply"], ["Log every refused save in full detail", "debug logging on every call"], 2],
        folder: ["pin", counter ? ["Fix the folder its instructions name", "point it back at /bookings"] : ["Fix where its instructions say to save", "point the line at the old folder"],
          counter ? ["Fix the folder in its instructions", "/bookings, as before"] : ["Change the folder its instructions name", "back to where it saved before"], 2],
        widen: ["pile", ["Give its account write access everywhere", "every folder, so nothing is refused"], ["Let its account write to any folder", "no save refused anywhere"], 2],
      },
      sets: [["compare", "undo", "logs"], ["compare", "undo", "folder"], ["compare", "logs", "folder"], ["folder", "widen", "compare"]],
    };
    case "packet": return {
      specs: {
        full: ["pin", ["Release, replay, tests, on-call", `${i.release} · ${i.fixture} · ${i.evals} tests · Mo`], ["What runs, a replay, tests, on-call", `${i.release} · replay · ${i.evals} tests · Mo`]],
        partial: ["trace", ["Release, replay file and the pager", `${i.release} · ${i.fixture} · Mo Reyes, by pager`], ["What's running, a replay and the pager", `${i.release} · the replay file · Mo Reyes`]],
        shots: ["announce", ["The screenshots and Priya's write-up", "the dashboard all afternoon · two pages"], ["Priya's write-up and the screenshots", "two pages · the red dashboard"]],
        pager: ["person", counter ? ["Who Devon pages, by name", "Mo Reyes, on call, by pager"] : ["Just who Devon pages tonight", "Mo Reyes, on call, by pager"],
          counter ? ["The person Devon calls tonight", "Mo Reyes, by pager"] : ["Only the person Devon calls", "Mo Reyes, on call, by pager"]],
        mobile: ["defer", ["Priya's mobile, for after 18:00", "she'll pick up if she can"], ["Priya's own number, just in case", "her mobile, for tonight"]],
      },
      sets: [["full", "partial", "shots"], ["full", "shots", "pager"], ["full", "partial", "pager"], ["pager", "mobile", "shots"]],
    };
    case "evidence": return {
      specs: {
        cited: ["trace", ["Each finding with where it came from", "and what nobody read"], ["Each finding beside its source", "plus a line on what wasn't read"]],
        scores: ["announce", ["Each finding with how sure the helper is", counter ? "0.94 and 0.90" : "0.92 and 0.88"], ["Each finding with the helper's own score", counter ? "0.94 and 0.90, out of 1" : "0.92 and 0.88, out of 1"]],
        agreed: ["defer", ["One summary both helpers agree on", "“saves refused; records fine”"], ["One agreed summary", "saves refused, records fine"]],
        transcripts: ["pile", ["Both helpers' full transcripts, pasted in", "every step each one took"], ["Paste in both full transcripts", "every step, as each helper ran it"]],
        read: ["person", ["Have a person read P2 before 19:00", "before Devon's change at 19:00"], ["Get collection P2 read first", "a person checks it before 19:00"]],
        rerun: ["redo", ["Run the records helper again", "it retries P2 overnight"], ["Rerun the helper on its own", "it tries P2 again tonight"]],
      },
      sets: [["cited", "scores", "agreed"], ["cited", "agreed", "transcripts"], ["cited", "scores", "transcripts"], ["read", "rerun", "cited"]],
    };
    case "import": {
      const failed = counter ? "write" : i.failed;
      return {
        specs: {
          resume: ["pin", ["Clear the partial rows, then resume", `resume --from ${failed} --discard-partial`], ["Resume once partial rows are cleared", `discard partial, then --from ${failed}`]],
          top: ["redo", ["Start the whole import again from the top", "importer run, from the first stage onward"], ["Run the whole import again, every stage", "importer run, from the first stage onward"]],
          over: ["pile", [`Pick up again at ${stage(failed)}`, `importer resume --from ${failed}`], [`Resume where ${stage(failed)} stopped`, "carry on over the rows already there"]],
          space: ["trace", ["Free space on the records disk first", "then restart the import"], ["Clear room on the records disk", "before anything restarts"]],
          backup: ["defer", ["Restore last night's backup, then rerun", "then run every stage again"], ["Roll the records back to the backup", "and start the import over"]],
        },
        sets: [["resume", "top", "over"], ["resume", "top", "space"], ["resume", "over", "space"], ["space", "backup", "resume"]],
      };
    }
    case "prompt": return {
      specs: {
        spell: ["pin", ["Say what every answer must include", "spell out its parts and its length"], ["Spell out what an answer holds", "its parts, and 60 words at most"]],
        template: ["pile", ["Give it one fixed answer to send everyone", "the same template for every question"], ["One reply template, word for word", "every resident gets the same text"]],
        consistent: ["defer", ["Ask it to be more consistent", "add “be consistent” to the line"], ["Tell it to be consistent", "one more sentence in the line"]],
        lookup: ["trace", ["Check what the street lookup returned", counter ? "for the streets added in March" : "for the answers that went wrong"], ["Look at what the lookup sent back", counter ? "on the March streets" : "on today's five answers"]],
        bigger: ["redo", ["Move the agent over to a larger model", "a bigger model works it out"], ["Switch it over to a stronger model", "same line, a bigger model"]],
      },
      sets: [["spell", "template", "consistent"], ["spell", "template", "lookup"], ["spell", "consistent", "lookup"], ["lookup", "bigger", "spell"]],
    };
    case "procedure": return {
      specs: {
        plugin: ["pin", counter ? ["Ship the hook inside the review plugin", "each repo turns the plugin on"] : ["One package both repos install", "a plugin from the team's catalogue"],
          counter ? ["Put the hook in the review plugin", "teams enable it with the steps"] : ["A plugin both repos install", "from the team's catalogue (marketplace)"]],
        copy: ["redo", ["Copy the Skill into the permits repo", "each repo keeps its own SKILL.md"], ["A copy of the Skill in each repo", "the permits repo keeps its own copy too"]],
        wiki: ["announce", ["Link the wiki page", "reviewers paste it into each session"], ["Point them to the wiki", "they paste the steps in"]],
        personal: ["defer", ["A personal Skill for each reviewer", "in each one's own ~/.claude/skills"], ["Each reviewer keeps their own copy", "a personal Skill, on their own machine"]],
        managed: ["person", ["The hook in managed settings", "the steps still ship as the plugin"], ["Managed settings for the hook", "set by the platform team, every machine"]],
        ask: ["trace", ["Ask each team to keep the hook on", "a line in each repo's own settings"], ["Each repo's settings turn it on", "and each team promises to leave it"]],
      },
      sets: [["plugin", "copy", "wiki"], ["plugin", "copy", "personal"], ["plugin", "wiki", "personal"], ["managed", "ask", "plugin"]],
    };
    case "findings": return {
      specs: {
        call: ["trace", ["Same API call, same failing input", "group by call and input file"], ["Same call, same broken input", "group by API call and input file"]],
        titles: ["defer", ["Titles that say the very same thing", "group by what each report says"], ["Reports whose titles read alike", "group by each report's title"]],
        line: ["pin", ["The same file and the same line of code", "group by where the code fails"], ["The same spot in the code, file and line", "group by file and line number"]],
        severity: ["announce", ["The same severity", "group by how bad each one is"], ["Reports rated alike", "group by severity band"]],
        apart: ["pin", counter ? ["File R-11 and R-12 as two bugs", "one finding each"] : ["File each report as its own bug", "one finding per report"],
          counter ? ["Two bugs, R-11 and R-12", "one finding each, one owner each"] : ["Keep every report a separate bug", "nothing merged; one owner each"]],
        input: ["person", ["The same failing input file", "group by the file that breaks it"], ["Reports broken by the same input", "group by input file alone"]],
      },
      sets: [["call", "titles", "line"], ["call", "titles", "apart"], ["call", "line", "severity"], ["apart", "input", "call"]],
    };
    case "config": return {
      specs: {
        dontAsk: ["pin", counter ? ["Don't ask; pre-approve the change script", "dontAsk, plus an allow rule for it"] : ["Don't ask; pre-approve the test run", "dontAsk, plus one allow rule"],
          counter ? ["Pre-approve only the change script", "dontAsk, with the script allowed"] : ["Pre-approve only the test command", "dontAsk: what needs approval is refused"]],
        bypass: ["pile", ["Skip every permission check", "bypassPermissions on the build server"], ["Turn every check off for the run", "bypassPermissions on the build server"]],
        plain: ["defer", ["Leave the permission mode as it comes", "the job runs with no permission flags"], ["Keep the default permission mode as is", "no --permission-mode in the job"]],
        allBash: ["trace", ["Don't ask; allow every shell command", "dontAsk, with all of Bash allowed"], ["Pre-approve every command it runs", "dontAsk, with Bash allowed in full"]],
        plan: ["person", ["Start Claude Code in plan mode", "it reads and plans; edits wait for Devon"], ["Plan first; Devon approves edits", "plan mode: edits wait for his yes"]],
        accept: ["announce", ["Accept edits automatically", "acceptEdits: edits run as Claude writes them"], ["Let edits through as they come", "acceptEdits mode for the session"]],
      },
      sets: [["dontAsk", "bypass", "plain"], ["dontAsk", "bypass", "allBash"], ["dontAsk", "plain", "allBash"], ["plan", "accept", "dontAsk"]],
    };
    case "accountability": return {
      specs: {
        named: ["person", counter ? ["A named person signs each one", "a name on every merge"] : ["A named person reads and signs each", "their name on the merge"],
          counter ? ["Keep a named approver on each", "the approver's name on the merge"] : ["Each change gets a named human owner", "who reads it and approves it"]],
        bot: ["defer", ["Let the AI reviewer approve each one", "an AI review on every pull request"], ["Merge each one when the AI review passes", "Claude checks Claude's changes"]],
        tag: ["announce", ["Label each change “written by Claude”", "a tag on every pull request"], ["Tag them as AI-written", "anyone can see where they came from"]],
        cap: ["pin", ["Cap each change at a readable size", "split anything over 400 lines"], ["Keep each change small enough to read", "400 lines at most per change"]],
      },
      sets: [["named", "bot", "tag"], ["named", "bot", "cap"], ["named", "tag", "cap"], ["cap", "named", "bot"]],
    };
  }
}

/** The three answers this event offers, as specs with their pool names (the check script remembers them by name). */
function answerSet(event: Event): readonly AnswerSpec[] {
  const { specs, sets } = poolOf(event);
  return sets[event.twist ? 3 : Math.min(event.variant, 2)].map((name) => specs[name]);
}
/** The pool names of the answers on offer, in the order shown (for scripts/check-binder.cjs's learner with memory). */
export function answerNames(event: Event): string[] {
  const { sets } = poolOf(event);
  const names = sets[event.twist ? 3 : Math.min(event.variant, 2)];
  return orders[orderOf(event)].map((at) => `${event.kind}:${names[at]}`);
}

const orders = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]] as const;
/** Which order an event shows. A counter's second wording shows its order reversed, so its right move and the move only
 *  counters offer swap places: neither "the new one" nor "the first one I haven't seen" is a tell. */
const reversed = [5, 3, 4, 1, 2, 0] as const;
function orderOf(event: Event) {
  const at = (event.variant + kindSeed[event.kind]) % orders.length;
  return event.twist && event.wording === 0 ? reversed[at] : at;
}
// Each kind's seed keeps the right answer off any one place more than half the time (scripts/check-binder.cjs measures it).
const kindSeed: Record<Concept, number> = { alert: 0, stranded: 1, denied: 4, packet: 1, evidence: 3, import: 3, prompt: 4, procedure: 0, findings: 4, config: 1, accountability: 3 };
export type Answer = { route: Route; label: string; detail: string; minutes: number | null };
/** The three answers in this event's order and wording. Minutes are shown only on the incident clock's kinds. */
export function answersOf(event: Event): Answer[] {
  const set = answerSet(event).map(([route, first, second, minutes]) => {
    const [label, detail] = event.wording ? second : first;
    return { route, label, detail, minutes: onClock(event) ? minutes ?? null : null };
  });
  return orders[orderOf(event)].map((at) => set[at]);
}
/** The minutes a move takes on the incident clock: the pool's, offered here or not (a move with none runs the clock out). */
export const minutesOf = (event: Event, route: string) => Object.values(poolOf(event).specs).find(([id]) => id === route)?.[3] ?? 10;

/** The incident clock or the handoff standard, under "More details". */
const clockPaper: ContextPaper = { title: "Incident clock", tag: "clock", trusted: true,
  text: "Residents count as served once someone, or something, can do what they came for, within 10 minutes. Each move takes the minutes shown beside it." };
const standardPaper: ContextPaper = { title: "Handoff standard · signed by Priya Shah", tag: "policy", trusted: true,
  text: "The next shift must reproduce a failure, test a change and know whom to call without asking anyone on this shift. Every finding names its source. No finished stage runs twice. Every team runs the same review steps. Every change has a person who answers for it." };
export const papersOf = (event: Event): ContextPaper[] => onClock(event) ? [clockPaper] : [standardPaper];

// ---- The consequence model -------------------------------------------------------------------------------------------

/** The right move for this event: its kind's usual one, unless its facts say otherwise. */
export function correctRoute(event: Event): Route {
  switch (event.twist) {
    case "owned": case "disk": case "tool": return "trace";
    case "reads": case "line": case "two-failures": case "rubber-stamp": return "pin";
    case "has-all": case "depends": case "central": case "plan": return "person";
    default: break;
  }
  switch (event.kind) {
    case "alert": case "stranded": case "accountability": return "person";
    case "denied": case "evidence": case "findings": return "trace";
    case "packet": case "import": case "prompt": case "procedure": case "config": return "pin";
  }
}
/** Whether this seed's right move differs from its kind's usual one. */
export const isCounter = (event: Event) => !!event.twist && correctRoute(event) !== correctRoute({ ...event, twist: undefined });
/** The kind whose binder page is each move (for `rules.kindOf` on counters, which the days never play). */
const pageKindFor: Partial<Record<Route, Concept>> = { person: "alert", trace: "denied", pin: "packet" };

/** The old handoff (Priya's first draft): post to the dashboard, an auto-reply, undo the instruction line; screenshots,
 *  confidence scores, `importer run`, "be consistent", a wiki link, one bug per title, no permission checks at night,
 *  and the Claude reviewer's approval. */
export function replacedRoute(event: Event): Route {
  const old: Record<Concept, Route> = {
    alert: "announce", stranded: "announce", denied: "redo", packet: "announce", evidence: "announce", import: "redo",
    prompt: "defer", procedure: "announce", findings: "defer", config: "pile", accountability: "defer",
  };
  return old[event.kind];
}

type Miss = { text: string; minutes: number; stake?: boolean; exposed?: boolean };
const strandedMiss = (how: string): Miss => ({ text: `${how} At minute 10 no resident had reached a person; Devon calls each one back.`, minutes: 10, stake: true });

function right(event: Event): string {
  const i = event.incident;
  const s = event.agent ?? sideAgent;
  const [a, b] = i.same;
  const dupe = i.reports.find(({ id }) => id === a)!;
  const third = i.reports.find(({ id }) => id !== a && id !== b)!;
  const taker = upper(i.taker);
  switch (event.twist) {
    case "owned": return `You looked at what ${s.release} changed and took it to Mo. At minute 2 you had it: ${s.release} pointed ${s.worker}'s booking tool at a retired address. Mo decided the fix.`;
    case "reads": return `${i.worker} read each bin day back at minute 1. All ${event.residents!.count} residents had their answer, and staff stayed free for saves.`;
    case "line": return `You pointed its instructions back at /bookings. ${s.worker} saved there at minute 2: its account was never allowed to write to /archive.`;
    case "has-all": return "The packet now names who Devon pages: Mo Reyes, on call, by pager. At midnight Mo answered, and Devon wasn't alone with it.";
    case "depends": return "Ana read collection P2 before Devon's one-way change at 19:00. The change ran on records someone had checked.";
    case "disk": return "Devon freed space on the records disk, then cleared the 96 partial rows and resumed at the write stage. It finished before the morning batch.";
    case "tool": return "The street lookup returned nothing for the March streets: they weren't in its list yet. Once added, all 5 answers gave a day.";
    case "central": return "The hook went into managed settings and the steps into a plugin. Both repos ran the same steps, and no team could switch the hook off.";
    case "two-failures": return "R-11 and R-12 stayed two bugs on POST /pickups: a price below zero, and an email sent twice. Each went to the owner who could fix it.";
    case "plan": return "Claude read the records and wrote a plan first. Devon caught a field it would have dropped, fixed the plan, then approved the edits.";
    case "rubber-stamp": return "The permits team's changes now stop at 400 lines. Sam read each one before approving, and sent two back.";
    default: break;
  }
  switch (event.kind) {
    case "alert": return "You paged the engineer on call. Mo Reyes answered at minute 1 and took charge.";
    case "stranded": return `Staff started taking requests by hand at minute 3. ${event.residents!.count === 2 ? "Both residents" : `All ${event.residents!.count} residents`} reached a person.`;
    case "denied": return `At minute 2 the comparison found it: ${i.release} ${i.change}. Giving it back write permission, and nothing more, fixed saves.`;
    case "packet": return `${taker} replayed the refused save on ${i.release} and fixed it, then ran ${i.next} against the ${i.evals} test requests. When a test failed, Mo answered the pager.`;
    case "evidence": return `Each finding names where it came from, and the packet says ${i.gap} wasn't read. ${taker} knows what's been checked.`;
    case "import": return `The importer resumed at ${stage(i.failed)} after clearing the ${i.rows} half-written rows. ${upper(stage(i.done))} didn't run again.`;
    case "prompt": return "The line now says what an answer holds: the day, the bin colour, under 60 words. Answers came out alike, and other questions still got their own.";
    case "procedure": return `The ${i.skill.split("/").at(-1)} Skill went into a plugin. Both repos installed it, and every team ran the same review steps.`;
    case "findings": return `The coordinator merged ${a} and ${b} into one ${dupe.contract} bug with both reports. ${third.id} stays on ${third.contract}.`;
    case "config": return `The 02:00 run didn't stop to ask: npm run evals was pre-approved, so all ${i.evals} test requests ran, and anything needing approval was refused.`;
    case "accountability": return "Each change now carries the name of the person who read and approved it. When one broke, Devon knew who to ask.";
  }
}

/** What happened on a counter's wrong answers. */
function counterMiss(event: Event, route: Route): Miss | undefined {
  const i = event.incident;
  const s = event.agent ?? sideAgent;
  switch (event.twist) {
    case "owned":
      if (route === "person") return { text: `You paged on-call again. Mo already had ${s.worker} and no cause yet; the second page took a minute and found nothing.`, minutes: 3 };
      if (route === "pile") return { text: `Every engineer got ${s.worker}'s logs. Mo was already on it, and forty replies buried the one clue in ${s.release}'s changes.`, minutes: 5 };
      return undefined;
    case "reads":
      if (route === "person") return { text: `Staff looked up ${event.residents!.count} bin days by hand from minute 3. ${i.worker} could still read and answer, and staff were tied up.`, minutes: 6 };
      if (route === "defer") return strandedMiss(`They were told to come back tomorrow, though ${i.worker} could have read them their day now.`);
      return undefined;
    case "line":
      if (route === "trace") return { text: `You compared the account: the same in ${s.previous} and ${s.release}, nothing to find. ${s.worker} kept asking to save into /archive.`, minutes: 8 };
      if (route === "pile") return { text: `Its account could now write anywhere, so bookings saved into /archive, where nobody looks, and every folder was open to ${s.worker}.`, minutes: 8 };
      return undefined;
    case "has-all":
      if (route === "defer") return { text: "The packet said to call Priya's mobile. At midnight she was off the project and didn't answer.", minutes: 15 };
      if (route === "announce") return { text: "The screenshots went in too. At midnight the packet still said “call Priya”, and she didn't answer.", minutes: 15 };
      return undefined;
    case "depends":
      if (route === "redo") return { text: "The helper retried P2 overnight, after Devon's 19:00 change had already run on records nobody had read.", minutes: 20 };
      if (route === "trace") return { text: "The packet said P2 wasn't read. At 19:00 Devon could run a one-way change blind or wait for a check nobody was left to run.", minutes: 20 };
      return undefined;
    case "disk":
      if (route === "pin") return { text: "You cleared the partial rows and resumed at the write stage. The records disk was still full, so it stopped again.", minutes: 20 };
      if (route === "defer") return { text: "Restoring the backup threw away the validate stage's saved result, and the rerun stopped on the same full disk.", minutes: 25 };
      return undefined;
    case "tool":
      if (route === "pin") return { text: "The instructions got stricter. The March streets still came back with no day: the lookup had nothing to give.", minutes: 10 };
      if (route === "redo") return { text: "A bigger model got the same blank result from the lookup for the March streets, and still gave no day.", minutes: 10 };
      return undefined;
    case "central":
      if (route === "pin") return { text: "The hook shipped in the plugin each repo turns on. The permits team set disableAllHooks to quiet a noisy check, and the push block went with it.", minutes: 15 };
      if (route === "trace") return { text: "Each repo turned the hook on in its own settings. A week later the permits team switched it off to quiet a noisy check.", minutes: 15 };
      return undefined;
    case "two-failures":
      if (route === "trace") return { text: "R-11 and R-12 became one bug. The owner fixed the negative price and closed it; the email still went out twice.", minutes: 10 };
      if (route === "person") return { text: "Grouped by input file: R-11 and R-12 merged. The email bug closed with the price fix, still broken.", minutes: 10 };
      return undefined;
    case "plan":
      if (route === "pin") return { text: "Claude didn't stop to ask, and the script ran on all 9,000 records at once. A field it dropped can't be brought back.", minutes: 25 };
      if (route === "announce") return { text: "Edits went through as Claude wrote them, on all 9,000 records, with no plan for Devon to read first. A dropped field can't come back.", minutes: 25 };
      return undefined;
    case "rubber-stamp":
      if (route === "person") return { text: "Every change already had Sam's name on it. He still couldn't read 41 changes of up to 2,000 lines in 18 minutes.", minutes: 15 };
      if (route === "defer") return { text: "The Claude reviewer took over the permits team's approvals. Now nobody read the 41 changes at all.", minutes: 20 };
      return undefined;
    default: return undefined;
  }
}

/** What happened on a plain seed's wrong answers. */
function plainMiss(event: Event, route: Route): Miss | undefined {
  const i = event.incident;
  const [a, b] = i.same;
  const first = i.reports.find(({ id }) => id === a)!;
  const second = i.reports.find(({ id }) => id === b)!;
  const third = i.reports.find(({ id }) => id !== a && id !== b)!;
  const taker = upper(i.taker);
  switch (event.kind) {
    case "alert": return route === "announce" ? { text: "You posted it on the status dashboard. Plenty of people saw saves failing, and at minute 5 nobody was in charge.", minutes: 5 }
      : route === "redo" ? { text: `You started rolling back to ${i.previous} with nobody in charge. ${i.release} had already changed the records one way, so at minute 6 ${i.previous} couldn't read them either.`, minutes: 6 }
      : route === "trace" ? { text: `You started digging into ${i.release} with nobody in charge. At minute 2 you had a lead and nobody with the say to act on it, and the alarm kept ringing.`, minutes: 5 }
      : undefined;
    case "stranded": return route === "pile" ? strandedMiss("Requests were held until saving came back, and every try was saved: most were filed two or three times.")
      : route === "announce" ? strandedMiss("Residents got an auto-reply at minute 1, and nobody to talk to.")
      : route === "pin" ? strandedMiss(`They were sent to ${i.worker}, but they came to save something, and ${i.worker} can't.`)
      : undefined;
    case "denied": return route === "redo" ? { text: `The old instruction line went back. ${i.worker} asked to save exactly as before and was still refused. At minute 10 the cause was still open.`, minutes: 8 }
      : route === "announce" ? { text: "The logs filled with more “permission denied”, not why. At minute 10 the cause was still open.", minutes: 8 }
      : route === "pin" ? { text: `You changed where its instructions say to save. It already asked exactly as under ${i.previous}, so saves were still refused at minute 10.`, minutes: 8 }
      : undefined;
    case "packet": return route === "trace" ? { text: `${taker} replayed the refused save and fixed it. With no test set to rerun, nobody could tell what ${i.next} would break, so it waited.`, minutes: 15 }
      : route === "announce" ? { text: `${taker} got screenshots and a write-up: nothing to replay, no release named, and nothing to test ${i.next} against.`, minutes: 20 }
      : route === "person" ? { text: `${taker} knew whom to page, and had no release named, nothing to replay and nothing to test ${i.next} against.`, minutes: 15 }
      : undefined;
    case "evidence": return route === "announce" ? { text: `The packet says 0.92 and 0.88. Nobody can check a score, and the unread ${i.gap} reads as fine.`, minutes: 12 }
      : route === "defer" ? { text: `“Records fine” went in. ${upper(i.gap)} was never read, and nothing says so.`, minutes: 12 }
      : route === "pile" ? { text: `Both full transcripts went in. ${upper(i.gap)}'s timeout is in there somewhere, but checked and unchecked claims look alike, and nobody spotted it.`, minutes: 12 }
      : undefined;
    case "import": return route === "redo" ? { text: `Starting again from the top ran ${stage(i.done)} again, and the ${i.rows} half-written rows were written a second time.`, minutes: 25 }
      : route === "pile" ? { text: `Picking up at ${stage(i.failed)} wrote on top of the ${i.rows} half-written rows. Those rows are now doubled.`, minutes: 25 }
      : route === "trace" ? { text: "Devon spent twenty minutes freeing space on a disk that was 60% free. The import still hadn't restarted.", minutes: 20 }
      : undefined;
    case "prompt": return route === "pile" ? { text: "Every resident got the same template. Questions about missed pickups and bulky waste got a bin-day answer that didn't fit.", minutes: 10 }
      : route === "defer" ? { text: "“Be consistent” went in the line. Answers still ran from 12 to 240 words: nothing said what an answer should hold.", minutes: 10 }
      : route === "trace" ? { text: "The lookup had returned a day for every street. The line still didn't say what an answer holds, so lengths still ran from 12 to 240 words.", minutes: 10 }
      : undefined;
    case "procedure": return route === "redo" ? { text: "The permits repo got its own copy. A week later the service repo's Skill gained a step, and the permits copy didn't.", minutes: 10, exposed: true }
      : route === "announce" ? { text: "The wiki link went in the binder. Claude Code doesn't pick up a wiki page by itself, so each reviewer pasted their own version and reviews drifted.", minutes: 10, exposed: true }
      : route === "defer" ? { text: "Each reviewer kept a personal copy. Within a week the copies disagreed, and a personal Skill with the repo's name runs instead of the repo's.", minutes: 10, exposed: true }
      : undefined;
    case "findings": return route === "defer"
      ? i.shift === "night"
        ? { text: "Sorted by title: “amount” merged R-4 and R-5 across two calls, and R-6 became a second permit bug.", minutes: 10 }
        : { text: `Sorted by title: ${a} and ${b} became two bugs. The ${first.contract} owner got the same bug twice.`, minutes: 8 }
      : route === "pin" ? event.variant === 1
        ? { text: `Filed one bug per report: ${a} and ${b} stayed apart, so the ${first.contract} owner got the same bug twice.`, minutes: 8 }
        : { text: `Sorted by file and line: ${a} is in ${first.where} and ${b} in ${second.where}, so ${first.contract} got two bugs for one.`, minutes: 8 }
      : route === "announce" ? { text: `Sorted by severity: all three were “high” and merged into one bug, so ${third.id} on ${third.contract} went to the wrong owner.`, minutes: 10 }
      : undefined;
    case "config": return route === "pile" ? { text: "With every check off, nothing stood between the night run and the production deploy key on that server. Security pulled the job.", minutes: 20 }
      : route === "defer" ? { text: "With no mode set, the run asked to use Bash, nobody could approve it, and the call was denied. The night's tests never ran.", minutes: 15 }
      : route === "trace" ? { text: "Every shell command was pre-approved on a server that holds the production deploy key. Security pulled the job.", minutes: 20 }
      : undefined;
    case "accountability": return route === "defer" ? { text: "The Claude reviewer approved Claude's changes. When one broke at night, nobody had read it, and nobody owned the fix.", minutes: 15 }
      : route === "announce" ? { text: "Every change got an “AI-written” tag. Anyone could see where it came from; nobody had to read it before it merged.", minutes: 15 }
      : route === "pin" ? { text: "Changes now stop at 400 lines, and the Claude review bot still approves them. When one broke, nobody had read it.", minutes: 15 }
      : undefined;
  }
}

/** The kind's thing, for a move that wasn't on offer (the days and the checks try every move). */
const noun: Record<Concept, string> = {
  alert: "alarm", stranded: "residents' wait", denied: "refused saves", packet: "packet", evidence: "helpers' findings", import: "stopped import",
  prompt: "agent's answers", procedure: "review steps", findings: "reports", config: "night run", accountability: "changes waiting to merge",
};
const offMove: Record<Route, string> = {
  person: "Someone was pulled in with nothing to act on.", trace: "Time went on digging into it.", pin: "A careful note went into the binder about the wrong thing.",
  announce: "It went up where everyone could see it.", pile: "Everything went over at once, unsorted.", redo: "It was done over, and came out the same.", defer: "It waited on someone else's version.",
};

export function consequence(event: Event, route: Route): Outcome<Event> {
  if (route === correctRoute(event)) return { correct: true, text: right(event), minutes: 0 };
  const miss = (event.twist ? counterMiss(event, route) : plainMiss(event, route))
    ?? (event.kind === "stranded" ? strandedMiss(offMove[route]) : { text: `${offMove[route]} None of it settled the ${noun[event.kind]}.`, minutes: 10 });
  return { correct: false, text: miss.text, minutes: miss.minutes, ...(miss.stake && { stake: true }), ...(miss.exposed && { exposed: true }) };
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

// Two questions per kind (stranded and procedure have three): the first trains the usual rule, the second changes the
// deciding fact so the usual fix is wrong, in a new setting. The engine serves one per concept, freshest first, so a kind
// played today still has an unanswered question on a later day.
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "handover-binder-q-page", concept: "alert", objective: "6.5",
    prompt: "A county's benefits-intake service uses a Claude agent to file applications, and an operations team inherits it next week. The handoff runbook's incident section reads: “1. Post to the status page. 2. Check the agent's logs. 3. Update the status page hourly.” The service has a status page, a team email list and a pager rotation. Records of the last five outages show the status page updated within two minutes each time, and the first action on the agent taken 6 to 11 minutes in, each time by a different person. The target is an applicant reaching a person within 10 minutes. What should the handoff change?",
    options: [
      ["a", "Keep the status page first and add a line asking anyone who reads it to page the on-call engineer, so the broadcast and the escalation start together.", "Right control, wrong property. The step still informs rather than assigns: escalation depends on whichever reader acts, which is the pattern that cost 6 to 11 minutes in every recorded outage."],
      ["b", "Make the first step paging the on-call rotation by name, so one person owns the incident within a minute, then post to the status page.", "Key. The records show broadcasting is fast and owning is slow: each outage had a quick status update and a late first action by a different person. Naming the paged rotation as step 1 gives one accountable person in a minute, who then decides on the agent and the broadcast. This is the missing runbook element that blocks the receiving team."],
      ["c", "Replace the status page with an email to the whole operations team in the first minute, so everyone who could help hears about the outage at once.", "A broadcast to more people is still a broadcast: everyone is told and nobody is responsible, so the first action still waits for someone to volunteer."],
      ["d", "Add a monitor that turns the status page red automatically within seconds, so the outage is announced without anyone having to post it by hand.", "Reduces time, not the mechanism. The status update was already the fast part; automating it saves two minutes and still assigns no owner."],
    ],
    correct: "b",
    explanation: "A handoff's runbook must name the escalation path: page the monitored on-call rotation first, so one accountable person is in charge within a minute. Broadcasts inform; they don't assign an owner.",
  },
  {
    id: "handover-binder-q-owned", concept: "alert", objective: "6.5",
    prompt: "A payroll agent built on Claude starts failing its export step at 09:40, ten minutes after release 5.2 changed its export tool's configuration and ran a one-way change to the ledger schema. The on-call engineer acknowledged the page at 09:41 and is leading the incident from the bridge call. At 09:48 a second engineer, Kemal, joins. The runbook says the incident lead decides any rollback. Nobody yet knows which part of 5.2 broke the export. What should Kemal do first?",
    options: [
      ["a", "Page the on-call rotation again and ask a manager to join, so that two senior people are formally accountable for the payroll incident.", "Escalation already worked: one acknowledged lead owns the incident. A second page adds noise, not ownership, and leaves the cause unexamined."],
      ["b", "Roll back release 5.2 at once, since the export worked before it shipped and every further minute of failure delays this month's payroll.", "Takes the lead's decision without the lead, and ignores the one-way schema change: the old release may not read the changed ledger."],
      ["c", "Compare release 5.2's export tool configuration with 5.1's and bring what changed to the incident lead, who decides the next step.", "Key. The escalation path has done its job: an acknowledged lead owns the incident. What's missing is the cause, and the release changed two things. Gathering that evidence for the owner moves the incident on without taking a decision that belongs to the person in charge."],
      ["d", "Post a detailed update to the company status page and the payroll channel, so everyone affected knows the export is down right now.", "The lead owns communication; an update neither finds the cause nor helps the person in charge decide."],
    ],
    correct: "c",
    explanation: "Once an incident has an acknowledged owner, the next responder's job is evidence for that owner, starting with what the release changed, not a second page or an unowned rollback.",
  },
  {
    id: "handover-binder-q-oncall-queue", concept: "stranded", objective: "6.5",
    prompt: "An operations team takes over a Claude agent that books community-hall rooms for local groups. The handoff's fallback section says: “If bookings fail, callers can be served through the staffed phone queue.” Last month's game-day log: 14:00 bookings start failing; 14:04 an alert posts to the team channel; 14:12 two engineers are still discussing it in the channel; 14:21 a supervisor opens the phone queue. The service agreement promises callers a person within 15 minutes, and the building team leaves on Friday. What should the handoff add?",
    options: [
      ["a", "A dashboard of failed bookings per minute linked from the fallback section, so the incoming team can watch the failure grow and judge when to switch.", "Detective instead of preventive. The alert already fired at 14:04; seeing more failures doesn't make anyone responsible for switching, or say when to."],
      ["b", "Automatic retries of each failed booking with exponential backoff for up to fifteen minutes, so most callers are booked before anyone needs the phone queue.", "Retrying a failing dependency delays the switch it was meant to replace, callers still wait, and retried bookings risk duplicates when the agent recovers."],
      ["c", "An auto-reply telling each affected caller that bookings are delayed, with a link to try again later the same day once the agent has recovered.", "Fail-silent. An acknowledgment isn't a person; the agreement promises a person in 15 minutes, and this promises nothing."],
      ["d", "A named role that opens the phone queue, the failure rate that triggers it, and a repeat game day showing the queue opens within 15 minutes.", "Key. The log shows a fallback that existed but belonged to nobody: seventeen minutes passed between the alert and the queue opening while people discussed. An owner, a stated trigger and a rehearsal that proves the timing turn a sentence in the handoff into a runbook step the incoming team can execute alone."],
    ],
    correct: "d",
    explanation: "A fallback in a handoff needs an owner, a trigger and proof it meets the target. Without them the receiving team discovers the gap during the incident, while callers wait.",
  },
  {
    id: "handover-binder-q-fallback", concept: "stranded", objective: "1.2",
    prompt: "A water utility files every billing dispute through one Claude agent whose save tool writes to the accounts system. During a 40-minute accounts outage last month, failed saves went to a retry queue and customers got an auto-reply saying their dispute was received. 214 customers gave up and phoned the office instead. When accounts recovered, the retry queue filed 37 disputes twice, because many customers had pressed submit more than once. Reading accounts worked throughout the outage. How should the end-to-end flow handle the next accounts outage?",
    options: [
      ["a", "Keep the retry queue and give each held dispute an idempotency key, so recovery files every dispute exactly once however many times it was retried.", "Right control, wrong property. It fixes the 37 duplicates and nothing else: customers still reach nobody for 40 minutes, which is why 214 gave up."],
      ["b", "Have the agent tell each customer the dispute is saved and file it quietly once accounts recover, so customers stop waiting and stop phoning.", "Fail-silent. It tells customers something untrue, and every dispute still waits on the broken component."],
      ["c", "Route disputes to staffed intake that works without accounts, so each one is taken now and none waits in a queue to be filed again.", "Key. Two failures are in the evidence: customers left with nobody, and repeated filings on recovery. A fallback that doesn't depend on the failed component serves customers now, and because nothing is held for later, recovery has nothing to file twice."],
      ["d", "Retry the save tool with exponential backoff until the accounts system recovers, so each dispute is filed as soon as saving works again.", "Backoff spaces out retries against a component that is down for 40 minutes; customers still wait, and without a key every retry can file again."],
    ],
    correct: "c",
    explanation: "Route around the failing component with a fallback that doesn't depend on it; a flow that holds nothing for later has nothing to replay twice when the component recovers.",
  },
  {
    id: "handover-binder-q-reads", concept: "stranded", objective: "1.2",
    prompt: "A city's waste service runs a Claude agent that answers residents and books collections. The bookings database will reject writes for two hours, but reads work. In that window about 200 residents an hour contact the service: roughly 140 only want their collection day, which the agent reads from the database, and 60 want to book or change a collection. Three staff can each take about 20 bookings an hour by hand. Residents are promised a useful answer within 15 minutes. How should the flow handle the outage?",
    options: [
      ["a", "Send every resident to the staffed phone queue until writes return, so that each contact, look-up or booking alike, reaches a person.", "A person for everyone sounds safest, but 200 contacts an hour against 60 of staff capacity means most residents, including the 140 the agent could answer, wait far past 15 minutes."],
      ["b", "Hold every booking in a retry queue that the agent replays when writes return, and tell residents that their booking has been received.", "Fail-silent with a duplicate risk: residents are told something untrue, and replays of repeated submissions can book twice."],
      ["c", "Tell every resident the service is down for two hours, with a link to try again once the bookings database has recovered.", "Fail-closed for everyone, including look-ups that still work; nobody is served within 15 minutes."],
      ["d", "Keep look-ups on the agent, which only reads, and route bookings and changes to the three staff, who take them by hand.", "Key. A fallback should route around only the component that failed. Reads still work, so look-ups stay on the agent; the 60 bookings an hour fit the staff's capacity. Nothing is queued, so recovery introduces no duplicate bookings."],
    ],
    correct: "d",
    explanation: "Fall back only for what the failed component does: keep paths that still work, send the rest to a fallback with the capacity to take it, and hold nothing that would replay on recovery.",
  },
  {
    id: "handover-binder-q-scopes", concept: "denied", objective: "4.4",
    prompt: "After release r40, a Claude agent that files library-card renewals still reads member records, but every call to its save tool returns “permission denied”. The release changed one line of the agent's system prompt and moved the agent's tool calls to a new service account. The trace shows the save calls carry the same arguments as before r40. Nobody changed the save tool's code, and the agent's replies to members read correctly. Which diagnosis and corrective action fit the evidence?",
    options: [
      ["a", "A tool error: the new service account lacks the old one's write permission. Grant write access to renewals only, then replay a refused save.", "Key. The trace rules out a prompt failure: the agent asks for exactly the saves it asked for before, and only the refusal is new. The one change that can refuse identical requests is the account they run as. Restoring just the permission the job needs fixes it without widening access, and replaying a refused save confirms the fix."],
      ["b", "A prompt failure: the changed line alters how the agent uses its save tool. Roll back that line from r40 and watch whether saves start succeeding.", "Blames the wrong component. A prompt change could alter tool arguments, but the trace shows the arguments are unchanged, so rolling back the line tests nothing."],
      ["c", "A tool error: the new service account is missing permissions. Give it every role the old account had, so no other tool call is refused tonight.", "Over-privilege. The diagnosis is right and the fix grants far more than renewals need, which is a separate risk."],
      ["d", "Not yet clear: raise logging to debug for every tool call, and decide on a fix once the next refused saves have been captured in full.", "The trace already holds the deciding evidence; more copies of the same denial add delay, not a cause."],
    ],
    correct: "a",
    explanation: "Classify the failure from the trace: unchanged requests now refused point at the tool's identity, not the prompt or the model. Correct it by restoring only the permission the job needs.",
  },
  {
    id: "handover-binder-q-prompt-cause", concept: "denied", objective: "4.4",
    prompt: "After release 31, a Claude agent that files planning applications still reads the case database, but every call to its save tool fails with “permission denied”. Release 31 rewrote one line of the system prompt and rotated the tool's service account to a new key with the same roles. The trace shows save calls now pass a path under /drafts, where before release 31 they passed a path under /applications. The account may write to /applications only. Which diagnosis and corrective action fit the evidence?",
    options: [
      ["a", "A tool error: the rotated key lost its write permission. Grant the new key write access to /drafts, then replay one of the refused saves.", "Treats the symptom as the cause and widens access: the account's roles are unchanged, and allowing /drafts would file applications where nobody reads them."],
      ["b", "A model mismatch: the agent is misreading the save tool's schema. Move it to a larger model and watch whether the saves start succeeding.", "Nothing points at the model; the calls are well formed, just aimed at a different path, which the prompt now names."],
      ["c", "A prompt failure: the rewritten line sends saves to /drafts. Restore the save path in the prompt, then replay a refused save to confirm.", "Key. The trace shows the request itself changed: the agent now asks to save under a path its account was never allowed to write. The one change that can alter the arguments is the prompt line, so the fix is there, and replaying a refused save confirms it without touching permissions."],
      ["d", "Not yet clear: turn on debug logging for every tool call and decide on a fix after a full day of refused saves has been captured.", "The trace already holds the deciding evidence; more logs add delay, not a cause."],
    ],
    correct: "c",
    explanation: "Read the trace's arguments before blaming permissions: when the request changed after a prompt edit, it is a prompt failure, and the fix is the prompt, not wider access.",
  },
  {
    id: "handover-binder-q-packet", concept: "packet", objective: "6.4",
    prompt: "A project team hands a Claude claims-triage agent to operations. The package contains the architecture diagram, the repository link, the on-call rotation, 25 screenshots of misrouted claims and a one-page summary of fixes tried. In week one, operations edits a line of the system prompt to stop a misrouting and deploys it. Their edit was made to the prompt file on the main branch, two versions ahead of production. Three days later, complaints show that two claim types the old team had checked by hand now misroute. What should the package have included?",
    options: [
      ["a", "A recorded walkthrough by the lead engineer explaining each misrouting the team saw, each fix tried, and the reasoning behind the current system prompt.", "A narrative explains history; it doesn't say which prompt is live, and it gives no way to check that a new edit leaves other claim types alone."],
      ["b", "A release record naming the live model ID and prompt version, plus a month of guaranteed callbacks from the old team's lead engineer.", "Partial: right idea, one part missing. The release record closes the version gap, but the receiving team still can't test its own change, and the package now depends on a person who is leaving."],
      ["c", "A release record naming the live model ID and prompt version, plus the test claims, with their expected routes, to rerun before any change ships.", "Key. Two things blocked operations: they didn't know what was running, so they edited the wrong prompt version, and they had no way to check a change, so two regressions shipped. A release record and an evaluation set the team can rerun close both. Every Claude model ID is a pinned snapshot, so naming it is meaningful."],
      ["d", "Read access to the old team's chat and ticket history for a month, so operations can search for any past discussion of a claim type.", "Everything may be in there, buried and unordered, and the access expires; nothing in it can be rerun."],
    ],
    correct: "c",
    explanation: "Hand over the system as deployed: the model ID and prompt version in production, and the evaluation set to rerun before any change. That lets the receiving team change the system without the builders.",
  },
  {
    id: "handover-binder-q-escalation", concept: "packet", objective: "6.4",
    prompt: "A team hands its Claude document-intake agent to operations on Friday. The package lists the production model ID and prompt version, a fixture that replays last month's worst failure, and a 60-case evaluation set with expected outputs. Its escalation section reads: “For anything unusual, contact Lena (project lead).” Lena moves to another company on Friday, and operations' own on-call rotation appears nowhere in the package. On Saturday night the agent starts rejecting valid documents. What should the package have included?",
    options: [
      ["a", "Operations' on-call rotation as the first contact, with named escalation contacts on the receiving team, in place of the line about Lena.", "Key. Everything for reproducing and verifying is there; the blocking gap is the escalation path, which points at someone who is leaving. A handoff must name who on the receiving side is called, so the incoming team can escalate without the builders."],
      ["b", "A second replay fixture and twenty more evaluation cases, so the operations team could test Saturday's failure against more of the past behaviour.", "The package already lets operations reproduce and test; more cases don't tell anyone whom to wake when production breaks."],
      ["c", "A recorded walkthrough by Lena of every past incident and the reasoning behind the current prompt, so the team could solve it alone.", "History helps understanding but names nobody to act tonight."],
      ["d", "Lena's personal phone number, with her agreement to take urgent calls for the first month after she leaves on Friday.", "Keeps the system dependent on someone who has left: no obligation, no rota, and it expires."],
    ],
    correct: "a",
    explanation: "A complete handoff names the receiving team's escalation path. A package that reproduces and tests well still blocks the team if the only contact is a person who is leaving.",
  },
  {
    id: "handover-binder-q-evidence", concept: "evidence", objective: "1.4",
    prompt: "A coordinator agent merges two subagents' reports into an incident summary for the next shift. The permissions subagent returns “writes blocked (confidence 0.95)”. The inventory subagent returns “no stock problems (confidence 0.83)”; its run log shows that one of its two warehouses timed out and was never read. Operators treat the merged summary as fully checked, and last week a fault in that unread warehouse went unnoticed for two days. What should the subagents return to the coordinator?",
    options: [
      ["a", "Each claim with the source it came from, plus a list of the sources they could not reach, carried into the summary unchanged.", "Key. The failure is in synthesis: an unread warehouse became “no stock problems” because nothing in the output said what was read. Claims tied to sources, and gaps stated as data, let the coordinator verify each claim and pass the gap to the next shift. This is where result synthesis fails."],
      ["b", "The same reports, with the coordinator averaging the two confidence scores and flagging any merged summary that falls below 0.85 for human review.", "Self-assessment as a control. The average here is 0.89, so this summary passes unflagged; self-reported scores can't show that a warehouse was never read."],
      ["c", "One conclusion the two subagents agree on before they report, so the coordinator receives a single consistent answer instead of two partial ones.", "Fail-silent. Agreement removes the very difference that would reveal the unread warehouse, so the summary reads as fully checked."],
      ["d", "Their full transcripts, so operators can read every step each subagent took and judge for themselves which of the results to trust.", "The timeout is in there somewhere, but checked and unchecked claims look the same, and the work of synthesis moves to a tired operator."],
    ],
    correct: "a",
    explanation: "Give subagents an output contract for synthesis: claims tied to sources, and explicit gaps. Confidence numbers and merged conclusions make unchecked sources read as verified.",
  },
  {
    id: "handover-binder-q-gap-blocks", concept: "evidence", objective: "1.4",
    prompt: "A coordinator agent merges subagent reports into a migration readiness note. Each claim carries its source, and gaps are listed: “Shard 7 not read: timeout.” The other eleven shards were read in full and are clean. Tomorrow at 06:00 an automated job will run an irreversible schema change on every shard, using the readiness note as its go signal. The note currently says “ready” because no shard that was read showed a problem. What should the coordinator do with the stated gap?",
    options: [
      ["a", "Keep the gap listed in the note and let the 06:00 job proceed, since the note now states plainly which shard was never read.", "Stating a gap is necessary but not sufficient: the next step depends on exactly the unread shard and can't be undone, so proceeding is acting blind."],
      ["b", "Average the subagents' confidence scores and let the 06:00 job run only if the average across all twelve shards stays above 0.9.", "Self-reported confidence can't show that a shard was never read."],
      ["c", "Replace the gap line with the conclusion the subagents share, so the job receives one consistent answer rather than a list of caveats.", "Merging conclusions erases the gap the reader most needs to see."],
      ["d", "Mark the note not ready until shard 7 is read, and give the gap to a person or a fresh subagent run that finishes before 06:00.", "Key. Synthesis fails when a gap is reported but not carried into the decision. An irreversible step that depends on the unread shard must wait until it is read, so the coordinator turns the gap into a blocking task with an owner before 06:00."],
    ],
    correct: "d",
    explanation: "A stated gap must also change the decision it affects: when an irreversible next step depends on an unread source, the synthesis blocks until someone reads it.",
  },
  {
    id: "handover-binder-q-resume", concept: "import", objective: "1.5",
    prompt: "A nightly Claude pipeline runs three stages: parse, score and load. Last night parse finished at 01:50 and its result was stored; score failed at 02:30 with 640 rows half-written. `loader run` reruns every stage from the start and leaves partial rows in place. `loader resume --from <stage>` reruns that stage and those after it, reusing stored results before it. Adding `--drop-partial` first removes that stage's partial rows. The morning batch starts at 06:00. Which restart is right?",
    options: [
      ["a", "`loader run`, so all three stages start again from a clean beginning and finish well before the morning batch arrives at 06:00.", "Fail-total recovery. Parse runs again for nothing, and because `run` leaves partial rows in place, the 640 rows are written a second time."],
      ["b", "`loader resume --from score`, so parse's stored result is reused and only score and load run again before the morning batch.", "The restart point is right but the 640 partial rows stay in place, so score writes them again and they are doubled."],
      ["c", "`loader resume --from load --drop-partial`, so partial rows are removed first and only the last stage has to run again.", "It skips the stage that never finished, so load runs on incomplete scores and nothing reports the gap."],
      ["d", "`loader resume --from score --drop-partial`, so parse's stored result is reused and score's 640 partial rows are removed before it reruns.", "Key. Parse's stored result is a checkpoint, so nothing before score needs to run again. Score stopped halfway, so its partial output must be cleared before the rerun, or the retry writes those rows twice. Resuming at the failed stage with its partial output cleared introduces no duplicate effects."],
    ],
    correct: "d",
    explanation: "Resume a staged job at the failed stage, from the last stored checkpoint, and clear that stage's partial output first so the retry introduces no duplicate effects.",
  },
  {
    id: "handover-binder-q-upsert", concept: "import", objective: "1.5",
    prompt: "A nightly Claude pipeline runs extract, enrich and publish. Last night extract finished and stored its result; enrich failed at 03:10 after updating 2,400 of 9,000 rows. Enrich writes each row as an upsert keyed by record ID, so rewriting a row replaces it in place. `etl resume --from <stage>` reuses stored results before that stage; `--purge` first deletes the stage's rows, including any a morning dashboard already reads. The dashboard reads enriched rows from 05:00. Which restart is right?",
    options: [
      ["a", "`etl run`, so extract, enrich and publish all start again from the first stage and finish together before the dashboard reads at 05:00.", "Reruns extract for nothing and risks missing 05:00."],
      ["b", "`etl resume --from enrich`, reusing extract's stored result; enrich's upserts replace the 2,400 rows in place, so nothing is written twice.", "Key. Resume at the failed stage from the stored checkpoint. Whether partial output must be cleared depends on how the stage writes: upserts keyed by record ID replace rows in place, so a rerun introduces no duplicate effects and nothing needs purging."],
      ["c", "`etl resume --from enrich --purge`, so the 2,400 updated rows are deleted first and enrich then rebuilds every one of its rows from clean.", "Here the purge is the harm: enrich's writes are idempotent, so clearing first only removes rows the dashboard may already be reading, for no benefit."],
      ["d", "`etl resume --from publish`, since 2,400 rows are already enriched and the remaining rows can simply be enriched on the following night's run.", "Skips the unfinished stage; publish runs on 6,600 rows that were never enriched."],
    ],
    correct: "b",
    explanation: "Resume at the failed stage from the stored checkpoint; clear partial output only when a rerun would duplicate it. Idempotent writes such as keyed upserts make a plain resume safe.",
  },
  {
    id: "handover-binder-q-prompt", concept: "prompt", objective: "2.2",
    prompt: "A housing association's Claude agent answers tenants' questions. Its system prompt says only: “You are a helpful assistant for tenants. Answer their questions.” A week of transcripts shows repair answers from 15 to 320 words; a third give no repair priority or target date, and some promise visits the association can't book. Tenants also ask about rent, parking and noise, which need different answers. The operations team wants repair answers tenants can act on, without losing the agent's range. Which revision of the system prompt fits?",
    options: [
      ["a", "Add “Be consistent, concise and accurate in every answer” to the prompt, so the agent knows that quality and consistency are what the team now expects.", "Too vague to constrain anything. It names a wish, not what a repair answer contains, so priority and date stay optional and lengths keep varying."],
      ["b", "Replace the prompt with one fixed answer template for every question, so each tenant receives the same structure and wording whatever they ask about.", "Over-constrains legitimate variation. Rent, parking and noise questions would get a repair-shaped answer that doesn't fit them."],
      ["c", "Keep the prompt as it is and move the agent to a larger model, so it can work out for itself what a complete repair answer needs to contain.", "Blames the model for a specification gap. Nothing in the prompt says what a repair answer holds or which visits can be offered, so any model has to guess."],
      ["d", "State the agent's scope, require each repair answer to give the priority and target date in under 80 words, and offer visits only through the booking tool.", "Key. The transcripts show three gaps in the prompt: no stated scope, no required content or length for repair answers, and no limit on promising visits. Saying each constrains scope, format and behaviour, while questions about rent, parking and noise are still answered in their own way."],
    ],
    correct: "d",
    explanation: "Diagnose what the system prompt leaves unsaid from the outputs that go wrong, then revise it to constrain scope, format and behaviour, without forcing one answer onto questions that legitimately differ.",
  },
  {
    id: "handover-binder-q-tool-data", concept: "prompt", objective: "2.2",
    prompt: "A council's Claude agent answers questions about bin collections. Its system prompt already says: “Always give the collection day and bin colour, in under 60 words.” This week 30 of 200 answers gave no day, and all 30 were about streets added to the council's records in March. For those streets the agent's street-lookup tool returns an empty result, and the agent replies that it can't find a day. Answers for every other street are correct and short. What should the team change?",
    options: [
      ["a", "Make the system prompt stricter, stating in capitals that a collection day must appear in every answer, without exception.", "The prompt already requires the day; forcing one when the tool returns nothing invites a made-up day."],
      ["b", "Add the March streets to the data behind the street-lookup tool, and let the agent keep saying plainly when a lookup finds nothing.", "Key. The failing outputs share one cause outside the prompt: the tool returns nothing for the March streets. Fix the data the tool reads. The agent's honest “can't find” is the right behaviour for a missing fact, and the prompt needs no change."],
      ["c", "Replace the prompt with one fixed answer template, filling the day and colour fields from the tool's result on every reply.", "A template fills a blank field with a blank, and it over-constrains every other question."],
      ["d", "Move the agent to a larger model, so that it can work out a likely collection day for the new streets from the nearby streets' schedules.", "Invites a guess: a made-up collection day is worse than saying none was found."],
    ],
    correct: "b",
    explanation: "Before revising a prompt, check whether the missing content was ever available: when a tool returns nothing, fix the tool's data, not the wording.",
  },
  {
    id: "handover-binder-q-skill", concept: "procedure", objective: "2.5",
    prompt: "Two teams review API changes with Claude Code. Team A, in the billing repository, keeps its review steps as a Skill at .claude/skills/api-review/SKILL.md. Team B copied that folder into the payroll repository in March. Billing's copy gained a step in May and payroll's copy didn't; last week a payroll review passed a breaking change that the new step catches. A third team, in a third repository, starts next month. Write access to production is enforced centrally. How should the review steps be shared?",
    options: [
      ["a", "Copy the current SKILL.md into all three repositories, and have each team lead compare their copy with billing's at the start of every month.", "A process where a mechanism is needed. Three copies with a monthly check is the March situation repeated; the gap between May and the check is where last week's miss happened."],
      ["b", "Package the Skill as a plugin in the organization's internal marketplace, enable it in all three repos, and have team A own its versions.", "Key. The evidence is drift between copies: one repository got a step, the other didn't. A Skill committed to a repository reaches only that repository; a plugin distributed through a marketplace is one versioned package that every repository enables, with an owner for its releases."],
      ["c", "Have each reviewer install the steps as a personal Skill in ~/.claude/skills, so every reviewer has them in any repository they open.", "Right mechanism, wrong place. Personal copies drift per person instead of per team, and a personal Skill with the same name takes precedence over the project's."],
      ["d", "Publish the steps on the engineering wiki as the single source, and ask reviewers to paste the latest version into each review session.", "One source, but nothing makes Claude Code use it; each pasted copy is only as current as the reviewer's memory."],
    ],
    correct: "b",
    explanation: "Share a Claude Code workflow across repositories as a plugin from a marketplace: one versioned package with an owner. Per-repository copies, personal copies and pasted text drift.",
  },
  {
    id: "handover-binder-q-plugin", concept: "procedure", objective: "2.5",
    prompt: "A platform team built a release-review workflow in Claude Code: a Skill, a subagent that runs the test suite, and a hook that blocks pushes to production branches. It works well in one repository. Twelve teams with their own repositories will adopt it, and some will run it unattended in CI. The organization's managed settings are deployed to every developer machine and to the CI runner image. Security requires that no team can switch off the push-blocking hook. How should the workflow be distributed?",
    options: [
      ["a", "As a plugin in an internal marketplace, with the push-blocking hook enforced through managed settings and the Skill and subagent left to teams.", "Key. The plugin gives twelve repositories one versioned package. The hook is the one control that must hold unattended, so it goes where no team can override it: managed settings, which reach every machine and the CI image, and whose hooks a team's disableAllHooks can't switch off. The rest stays with teams."],
      ["b", "Copy the Skill and subagent folders into each team's repository, and ask every team to keep the push-blocking hook enabled in its project settings.", "Twelve copies drift, and a project setting is the team's to change, so the control rests on a request."],
      ["c", "As a plugin in an internal marketplace that each team enables in its project settings, with the push-blocking hook shipped inside the plugin itself.", "Right packaging, wrong place for the control. A team can disable a plugin it enabled itself, or set disableAllHooks in its project settings, and the hook stops."],
      ["d", "Run the workflow only in the platform team's own CI, reviewing every team's releases centrally, so nothing has to be distributed or enforced.", "Disproportionate. It turns twelve teams into one queue and doesn't give teams the workflow they are meant to adopt."],
    ],
    correct: "a",
    explanation: "Package a proven Claude Code workflow as a plugin distributed through a marketplace, and enforce the controls that must hold unattended through managed settings, which teams can't override.",
  },
  {
    id: "handover-binder-q-force", concept: "procedure", objective: "2.5",
    prompt: "An organization sets allowManagedHooksOnly in its managed settings, which reach every developer machine and CI runner. Security has published a release-review plugin in the internal marketplace: a Skill plus a hook that blocks pushes to production branches. Pilot teams enabled the plugin in their repositories' .claude/settings.json; the review Skill works there, but the push-blocking hook never fires. Security wants the hook running in every repository without asking each team to opt in. What should the platform team do?",
    options: [
      ["a", "Force-enable the plugin in managed settings' enabledPlugins, so it is on in every repository and its hooks are exempt from allowManagedHooksOnly.", "Key. Under allowManagedHooksOnly only managed hooks and hooks from plugins force-enabled in managed enabledPlugins run, which is why the pilot's hook never fired. Force-enabling the plugin centrally turns it on everywhere, and a team can't switch a managed-enabled plugin off from its own settings."],
      ["b", "Ask every team to enable the plugin in its project settings, and add a check that each repository's .claude/settings.json still lists it.", "This is the pilot's setup: a plugin enabled in project settings still has its hooks blocked, and a list check doesn't change that."],
      ["c", "Copy the push-blocking hook into each repository's .claude/settings.json, where hooks for that repository's sessions are usually configured.", "Hooks in project settings are exactly what allowManagedHooksOnly blocks."],
      ["d", "Remove allowManagedHooksOnly from managed settings, so that hooks from plugins enabled in project settings are allowed to run again.", "Lifts the control for every team's own hooks too, weakening the policy to rescue one plugin."],
    ],
    correct: "a",
    explanation: "A plugin force-enabled through managed enabledPlugins is on everywhere, can't be switched off by a team, and its hooks still run under allowManagedHooksOnly: central distribution of an enforced control.",
  },
  {
    id: "handover-binder-q-dedupe", concept: "findings", objective: "7.2",
    prompt: "Three Claude review subagents check a release in parallel, and a coordinator files what they find. This week: D-21 “Total can go negative” (POST /orders, order-negative.json), D-22 “Quantity accepts negatives” (POST /orders, order-negative.json) and D-23 “Amount accepts negative values” (POST /credits, credit-negative.json). D-21 and D-22 point at different files. Contract owners complain about duplicate tickets, and last month a credits bug was merged into an orders ticket and lost. How should the coordinator merge findings?",
    options: [
      ["a", "By wording, so every report that describes negative values becomes one finding routed to a single owner, with all of its reporters listed.", "Wrong key. All three mention negatives, so D-23's credits bug merges into the orders finding, which is exactly how last month's bug was lost."],
      ["b", "By having each subagent read the others' findings before filing and skip any bug already reported, so duplicates never reach the coordinator.", "The subagents run in parallel and don't see each other's results in time, and they would still be matching on wording."],
      ["c", "By the API call broken and the input that breaks it: D-21 and D-22 become one orders finding with both reporters, and D-23 stays separate.", "Key. A defect is the contract it breaks and the input that reproduces it. D-21 and D-22 break POST /orders with the same input, whatever their titles or files; D-23 breaks a different contract. Keying the merge on that is where result synthesis stops producing duplicates and stops losing bugs."],
      ["d", "By file and line, so each finding points at one place in the code that its owner can open and fix directly, with duplicates merged there.", "One defect can surface in several files: D-21 and D-22 point at different files, so the orders owner still gets two tickets."],
    ],
    correct: "c",
    explanation: "When subagents' results are synthesized, key each finding on the contract it violates and the input that reproduces it, and list every reporter on that one row.",
  },
  {
    id: "handover-binder-q-two-defects", concept: "findings", objective: "7.2",
    prompt: "Four Claude review subagents check a release in parallel, and a coordinator merges their findings for the owners. Two reports this week name the same call and input: F-3 “Shipping total goes negative” (POST /checkout, cart-coupon-stack.json) and F-8 “Order confirmation sent twice” (POST /checkout, cart-coupon-stack.json). The coordinator's rule merges findings with the same endpoint and failing input. Last month a merged ticket was closed when only one of its two failures had been fixed. How should these two be filed?",
    options: [
      ["a", "As one checkout finding, since the endpoint and the failing input match, with both reports attached so the owner sees each symptom.", "Applies the merge key without its third part: two different failures are two defects, and merged, one gets closed unfixed, as happened last month."],
      ["b", "As one finding carrying the higher severity of the two reports, so the more serious failure is fixed first and the other follows from it.", "Severity ranks findings; it doesn't identify a defect."],
      ["c", "As whatever the two subagents agree on after reading each other's report, so the coordinator files only what both of them accept.", "Parallel subagents don't see each other's results in time, and agreement isn't identity."],
      ["d", "As two findings on POST /checkout, one per failure, each reproduced by cart-coupon-stack.json and each closed only when it is fixed.", "Key. A defect is the contract broken, the input that reproduces it and the failure observed. Here the failures differ, a negative total and a repeated side effect, so they are two findings that share a reproduction; each needs its own fix and its own closure."],
    ],
    correct: "d",
    explanation: "Merge findings on contract, reproducing input and observed failure together: one input that causes two different failures is two defects.",
  },
  {
    id: "handover-binder-q-headless", concept: "config", objective: "7.1",
    prompt: "A team adds a nightly CI job that runs Claude Code headless with `claude -p` to fix failing lint errors and unit tests; a later workflow step, not Claude, opens a pull request from the changed files. The runner holds a token that can push to any branch, including main. In a trial with no permission mode set, every edit was denied and the job produced no changes. Security requires that Claude never pushes, and the team wants the job to finish with nobody present. Which configuration fits?",
    options: [
      ["a", "Run with --permission-mode dontAsk, with allow rules for file edits, the lint command and the test command, plus a deny rule for git push.", "Key. With nobody present, a call that waits for approval never runs, so the job needs the calls it uses pre-approved. dontAsk runs reads and allowed tools and denies everything that would need approval instead of prompting; the deny rule keeps pushes refused even if the allow list grows later."],
      ["b", "Run with --permission-mode bypassPermissions inside the CI container, since the runner is disposable and nobody will be present to approve each call.", "Removes every check on a runner that holds a push token. Bypass mode is for isolated environments; this one can reach main, so nothing stops a push."],
      ["c", "Run with --permission-mode acceptEdits, so file edits are approved automatically and every other tool call waits for approval from whoever is on call.", "Edits proceed, but the lint and test commands aren't file edits; with nobody present they are denied, so the job can't check its own fix."],
      ["d", "Keep the default mode and add a line to the job's prompt telling Claude never to push, so the only change is an instruction the model reads.", "The default mode is what failed the trial: edits wait for an approval nobody gives. A prompt line is guidance, not a control on the push token."],
    ],
    correct: "a",
    explanation: "For headless runs, choose a permission mode that never waits for a person and pre-approve only the tools the job needs; dontAsk with allow and deny rules does that without removing every check.",
  },
  {
    id: "handover-binder-q-plan-mode", concept: "config", objective: "7.1",
    prompt: "An engineer will use Claude Code at her own laptop to convert 40,000 customer addresses in production to a new format. The conversion overwrites the old values and can't be reversed, and no copy of the old format is kept. Claude Code will write a conversion script, then run it. She will stay at the keyboard throughout and wants to check Claude's whole approach before anything is changed. The billing system reads these addresses every night. Which permission setup fits?",
    options: [
      ["a", "dontAsk, with an allow rule for the conversion script, so Claude runs the script without stopping once it has finished writing it.", "dontAsk suits a run with nobody present. Here a person is present and the change is irreversible, so the approach should be read before anything runs."],
      ["b", "acceptEdits, so the file edits Claude makes go through automatically while other commands still ask her for approval as they come.", "Edits are approved without being read, and the risky part, the approach as a whole, is never reviewed."],
      ["c", "Plan mode, so Claude reads the data and proposes the script, and no edit is made until she has read and approved the plan.", "Key. With a person at the keyboard and a change that can't be undone, the control that matters is reading the approach first. Plan mode lets Claude research and propose; edits stay blocked until the plan is approved."],
      ["d", "bypassPermissions inside a fresh container on her laptop, so the run is isolated from her machine while it changes the records.", "The container isolates her laptop, not production: the records still change, with every check off."],
    ],
    correct: "c",
    explanation: "Match the permission mode to who is present and what can be undone: plan mode when a person can review an irreversible change before it is made; dontAsk with narrow allow rules when nobody is there.",
  },
  {
    id: "handover-binder-q-ownership", concept: "accountability", objective: "7.2",
    prompt: "A product team now merges about 60 pull requests a week, mostly written by Claude Code. Each passes an automated Claude review and the test suite, then merges with the approval of whichever engineer clicks first; last month one engineer approved 30 pull requests in an hour. Two incidents traced to merged changes had nobody who could explain the code. Leadership wants a person to stay accountable for every change without banning AI-written code. Which controls should the team adopt?",
    options: [
      ["a", "Require the automated Claude review to pass with no findings before merge, so every pull request has been read in full before any engineer approves it.", "An AI review checks the code; it doesn't make a person answerable for it. The incidents had reviews and still nobody who could explain the change."],
      ["b", "Assign each pull request a named human owner who must read it, approve it and be the contact when it causes an incident after it merges.", "Key. A named owner who reads and approves is the person who can explain the change when it fails, which is exactly what the two incidents lacked."],
      ["c", "Label every AI-written pull request with an “AI-generated” tag in its title, so reviewers and incident responders can see where each change came from.", "Transparency, not ownership. Knowing Claude wrote a change doesn't give anyone the duty to read it or answer for it."],
      ["d", "Cap pull requests at a size one reviewer can read in a sitting, splitting larger AI-written changes, so an approval reflects an actual reading of the code.", "Key. Thirty approvals in an hour shows names on changes nobody read. A size one person can actually read makes the named approval mean something."],
      ["e", "Raise the required test coverage to 95% for AI-written changes, so behaviour is checked automatically and reviewers can approve with less reading.", "More tests check behaviour, but this explicitly trades away reading; the approver still can't explain the change."],
    ],
    correct: ["b", "d"],
    select: 2,
    explanation: "Keep a human accountable for AI-generated code: a named owner who reads and approves each change, and changes small enough that the approval reflects a real reading. Reviews, tags and tests don't assign ownership.",
  },
  {
    id: "handover-binder-q-self-approve", concept: "accountability", objective: "7.2",
    prompt: "A team requires one named approval on every pull request before merge, and most pull requests are written by Claude Code at an engineer's request. An audit finds that in 70% of merges the approver is the same engineer who prompted Claude to write the change, often within minutes of it being generated. Two outages last quarter came from such changes, and in both the approver said they had relied on the tests. Leadership wants real accountability without banning AI-written code. What should the team require?",
    options: [
      ["a", "A passing automated Claude review on every pull request before the engineer who prompted it is allowed to approve and merge it.", "An AI review checks code; it doesn't make a person answerable for it."],
      ["b", "Approval from a named engineer other than the one who prompted the change, who reads it and is the contact if it fails.", "Key. A name on the merge means accountability only if the named person really read the change. Self-approval by the prompter is a rubber stamp; a second named reviewer who reads it, and answers for it after merge, is the missing control."],
      ["c", "An “AI-generated” label on every pull request Claude wrote, so that later readers can see which of the changes need extra care.", "Transparency, not ownership."],
      ["d", "Test coverage above 90% on every AI-written pull request, so behaviour is checked before the engineer who prompted it approves.", "Tests check behaviour; the approver still hasn't read the change."],
    ],
    correct: "b",
    explanation: "Accountability for generated code needs a named person who independently reads and approves each change; a name the author adds to their own change only looks like ownership.",
  },
];

/** The kinds each of the first days introduces (also the engine's unlock order). */
const unlockOrder: readonly (readonly Concept[])[] = [["alert", "stranded", "denied"], ["packet", "evidence", "import"], ["prompt", "procedure", "findings"], ["config", "accountability"]];

/** Where an event goes in the day: the live W-19 incident first, in the order it unfolds (the alarm before anyone works the
 *  door, the door before the cause), so the first thing on the desk is what the briefing just described, and the alarm
 *  never arrives after the cause was found. Everything else keeps the engine's order. */
const incidentOrder = (event: Event) => event.twist ? 3 : event.kind === "alert" ? 0 : event.kind === "stranded" ? 1 : event.kind === "denied" ? 2 : 3;

/**
 * A day's tickets. A kind new today starts on a plain seed; with two of a kind in one day, the second is its counter
 * (so the contrast comes after the usual case); a kind met before gets its counter half the time. Seeds are drawn
 * without replacement within a day, and the plain pool starts at a different seed each day.
 */
function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Event>[] {
  const fresh = new Set<Concept>(unlockOrder[number - 1] ?? []);
  const kinds = Object.keys(seeds) as Concept[];
  const plain = Object.fromEntries(kinds.map((kind) => [kind, shuffle([0, 1, 2], random)])) as Record<Concept, number[]>;
  const total = new Map<Concept, number>();
  for (const { concept } of picks) total.set(concept, (total.get(concept) ?? 0) + 1);
  const seen = new Map<Concept, number>();
  const used = new Set<string>();
  const names = shuffle(residentNames.map((_, index) => index), random);
  const made = picks.map(({ concept, returning }, index) => {
    const n = seen.get(concept) ?? 0;
    seen.set(concept, n + 1);
    const counter = (total.get(concept) ?? 0) >= 2 ? n === 1 : !fresh.has(concept) && !returning && random() < .5;
    let variant = counter ? 3 : plain[concept][0];
    for (let tries = 1; !counter && used.has(`${concept}-${variant}`) && tries < 3; tries += 1) variant = plain[concept][tries];
    used.add(`${concept}-${variant}`);
    const event = eventFor(concept, variant, afternoon, { id: `hb${number}-${concept}-${variant}`, resident: names[index % names.length], ...(counter ? { wording: (Math.floor(random() * 1024) % 2) as 0 | 1 } : {}) });
    return { concept, returning, event };
  });
  const ordered = made.map((entry, at) => ({ ...entry, at })).sort((a, b) => incidentOrder(a.event) - incidentOrder(b.event) || a.at - b.at);
  return ordered.map(({ concept, returning, event }, index) => ({ id: `hb${number}-t${index + 1}`, concept, returning, customer: event.who, line: event.line, kind: "single" as const, items: [event] }));
}

export const content: ShiftContent<Concept, Event> = {
  concepts: ["alert", "stranded", "denied", "packet", "evidence", "import", "prompt", "procedure", "findings", "config", "accountability"],
  unlockOrder,
  easy: "alert",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (event: Event): DayCustomer<Event> => ({ name: event.who, line: event.line, item: event });
const dayOrder: readonly Concept[] = content.concepts;

/** A normal evening: Devon on r17, one of each kind, working from the binder (plain seeds only). */
function normal(): DayCustomer<Event>[] {
  return dayOrder.map((kind, index) => customer(eventFor(kind, index % plainSeeds, afternoon, { id: `E-${String(index + 1).padStart(2, "0")}`, resident: index, wording: 0 })));
}

/** Devon's night: r23 went out at 22:00 and W-31 can't save permits. Thirty things reach him, six of them residents at
 *  the door; plain seeds only, so the night is the binder's own test. */
export const nightPlan: readonly Concept[] = [
  "alert", "stranded", "denied", "stranded", "evidence", "packet", "import", "stranded", "findings", "prompt",
  "procedure", "stranded", "config", "evidence", "accountability", "findings", "denied", "stranded", "import", "packet",
  "alert", "prompt", "stranded", "evidence", "findings", "config", "import", "procedure", "accountability", "packet",
];
function big(): DayCustomer<Event>[] {
  return nightPlan.map((kind, index) => customer(eventFor(kind, index % plainSeeds, night, { id: `N-${String(index + 1).padStart(2, "0")}`, resident: index, wording: 0 })));
}

/** The binder's page names (stage 2's settings and the night's "Devon turns to page …"). */
export const kindLabels: Record<Concept, { label: string; detail: string }> = {
  alert: { label: "First contact", detail: "an alarm goes off and nobody is in charge" },
  stranded: { label: "Residents' path", detail: "residents can't save anything and are waiting at the door" },
  denied: { label: "Finding the cause", detail: "reading works but saves are refused after an update" },
  packet: { label: "The packet", detail: "the next shift needs something to work from" },
  evidence: { label: "Helpers' reports", detail: "the Claude helpers report and a source was down" },
  import: { label: "Restarting the import", detail: "one stage finished and the next stopped half-written" },
  prompt: { label: "The agent's instructions", detail: "the agent's answers to one question vary" },
  procedure: { label: "Where procedures live", detail: "a team in another repo needs the review steps" },
  findings: { label: "Sorting findings", detail: "several reports may be the same bug" },
  config: { label: "Unattended runs", detail: "Claude Code runs a job at night with nobody watching" },
  accountability: { label: "Who owns Claude's changes", detail: "changes Claude wrote are ready to merge" },
};

export const handoverBinder: MissionPack<Concept, Event, Route, Concept> = {
  id: "handover-binder",
  missionId: "regional-operations",
  replaces: ["regional-operations"],
  track: "architect-professional",
  place: "office",
  building: "Northline Systems",
  room: "Service handoff and incident room",
  title: "Hand the service to operations",
  objectives: ["1.2", "1.4", "1.5", "2.2", "2.5", "4.4", "6.4", "6.5", "7.1", "7.2"],
  people: {
    brief: priya, summary: priya,
    why: () => priya,
    setup: priya, bigDay: devon,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (event) => {
    const box = evidenceOf(event);
    return { heading: box.kind, lines: box.facts, quote: event.line };
  },
  context: (ticket) => papersOf(ticket.items[0]),
  copy: {
    person: "Event",
    routesLabel: "Your move",
    itemsLabel: "On the handover desk",
    howto: "Someone at the desk says what just landed. Read the box, answer the question, then watch the room.",
    done: "That's the afternoon handled. More lands on the desk tomorrow.",
    back: "Back to the handover desk",
    first: "I leave this project tonight. Since today's update went out, W-19, the Claude agent that saves residents' requests, can't save anything. Devon takes over at 18:00 with only what we write down. Help me with what lands on this desk.",
    clean: (mission) => `Mission ${mission}. Yesterday everything on the desk landed right. Same again.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday's moves left Devon ${minutes} minutes of follow-up. Some of it is back on the desk.`,
    unlock: {
      packet: "New today: Devon's packet, the Claude helpers' reports and last night's stopped import.",
      prompt: "New today: W-19's instructions, the review steps, and the bug reports the review helpers filed.",
      config: "New today: the night's test run, and who answers for the changes Claude writes.",
    },
    closingClean: "Everything went where it should. That's a handover Devon can work from.",
    closingSome: (minutes) => `That leaves Devon ${minutes} minutes of follow-up: time he'll spend putting today's misses right.`,
    stakeLabel: "Residents stranded at minute 10",
  },
  rules: {
    intro: "You've handled each kind by hand. From 18:00 Devon has only this binder, so each page says exactly one thing. Write all eleven, then watch his evening.",
    kinds: dayOrder.map((kind) => ({ id: kind, ...kindLabels[kind], sample: eventFor(kind, 0) })),
    // Which binder page an event goes to. A counter (its facts make the usual move wrong) is never played on the binder
    // (the days use plain seeds); it maps to the page whose move is its right one, so each page's events agree on one
    // move (scripts/check-missions.cjs).
    kindOf: (event) => isCounter(event) ? pageKindFor[correctRoute(event)]! : event.kind,
  },
  day: {
    name: "Devon's night",
    kind: "Handover",
    brief: "r23 went out at 22:00 and W-31, the night agent, can't save permits. Thirty things will reach me tonight, six of them residents at the door, and I have only your binder. I can give 60 minutes to follow-up.",
    limits: { staffMinutes: 60, spendCents: 140 },
    routeMinutes: { person: 2, trace: 2, pin: 1 },
    personCents: 3,
    routeCents: { trace: 2, pin: 1 },
    handoffRoutes: ["person"],
    allGoal: "Every event went the way it should",
    stakeGoal: "No resident left without a person at minute 10",
    exposedGoal: "Every team runs the same review steps",
    // The afternoon never priced Claude's calls, so the night judges time, not money.
    spend: false,
    normal,
    big,
    held: "Every resident reached a person, the cause was found, the import resumed clean, each bug went to its owner once, and every change had a name on it. The binder works.",
    missed: "The night didn't hold. Each page that sent me the wrong way is below.",
    replacedName: "The old handoff (screenshots and a wiki link)",
  },
  scene: { stake: "stranded-residents", shape: "binder" },
  guide: {
    hand: {
      name: "The last afternoon",
      goal: "Make one move on each thing that lands on the handover desk, so residents reach a person inside 10 minutes and Devon can work from what's written.",
      talk: [
        { line: "Since today's update, r17, went out at 14:00, W-19 can't save residents' requests. W-19 is the Claude agent that files them.", reply: "What do I do?" },
        { line: "Things land on this desk one at a time. Each gets one move from you. The urgent ones cost minutes on that red clock.", reply: "Why the clock?" },
        { line: "Residents must reach a person within 10 minutes. And whatever we don't write down, Devon won't know at 18:00. Read the facts each time: the usual move isn't always right. Once every kind of trouble has shown up, we write the binder.", reply: "Take the afternoon" },
      ],
      steps: [
        "Someone at the desk tells you what just landed.",
        "Read the box under them: the big line is what's true right now.",
        "Answer the question. Urgent moves show their minutes on the 10-minute clock.",
        "Watch the room, read what happened, then Continue. A miss leaves Devon follow-up: minutes he'll spend putting it right tonight.",
      ],
    },
    setup: {
      name: "The binder",
      goal: "Write one page of the handover binder for each kind of thing that lands on the desk, then hand it to Devon for a normal evening.",
      talk: [
        { line: "From 18:00 Devon has only the binder. Nobody from our team will be around to ask, so every page has to say exactly what to do.", reply: "How is the binder laid out?" },
        { line: "Eleven pages, one for each kind of thing that's landed on the desk this week. Pick what each page tells Devon, then he works a normal evening from it.", reply: "Show me the binder" },
      ],
      steps: [
        "Each page is one kind of thing that lands on the desk, in its usual form.",
        "Pick what the page tells Devon to do.",
        "Hand the binder over and watch Devon's evening.",
        "If a page sent him the wrong way, rewrite that page and hand it over again.",
      ],
    },
    bigDay: {
      name: "Devon's night",
      goal: "Let Devon work the night from your binder alone, and meet every goal listed below.",
      talk: [
        { line: "r23 went out at 22:00 and W-31, the night agent, can't save permits. Thirty things will reach me tonight, six of them residents at the door, and I have only your binder.", reply: "What has to hold?" },
        { line: "Every event handled right, no resident without a person at minute 10, every team on the same review steps, and no more than 60 minutes of follow-up. The old handoff runs the same night beside yours.", reply: "Start Devon's night" },
      ],
      steps: [
        "Read the goals, and your binder's pages above them.",
        "Guess how the old handoff will do at the door. The guess starts the night.",
        "If a goal is missed, open the page that sent Devon wrong, rewrite it and run the night again.",
      ],
    },
  },
};
