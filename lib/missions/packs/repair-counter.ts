// Sam's Repair Shop · "Give the repair shop the right tools" (CCAR-F 2.3 scope tool access and select tools, 2.4 configure
// MCP integrations, 2.5 choose built-in tools). The shop runs three Claude assistants: the front counter answers
// customers, the parts desk holds parts for booked repairs, and triage fixes small bugs in the shop's code overnight.
// Each has its own tool list (the `tools` of an agent definition: the only tools it has at all), drawn from the repair
// tracker (issues) and parts database (parts) MCP servers and Claude Code's built-in tools. The learner decides, request
// by request: should this call go ahead, what should this assistant get, which built-in fits this step, where should a
// server's settings live. Stage 2 hangs each assistant's tool list on its board; the big day is new-phone launch day.
// Design and fact checks: research/mission-briefs/repair-counter.md. Logic and the words on screen: lib/missions/tool-crib.ts.
//
// Counter-variants: every kind has items that look like another kind's (a call that looks routine but changes a job, a
// request for one tool by name that is itself outside the job, a step whose planned tool is already the right one). Each
// is just an item whose `kind` is the kind whose rule decides it (rules.kindOf), with its own variant number.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "lookup" | "job-change" | "reserve" | "whole-server" | "list-all" | "shared" | "experiment" | "search" | "patch";
export type Route = "run" | "narrow" | "deny" | "builtin" | "share" | "personal";
export type Station = "counter" | "parts" | "triage";
/** What a request looks like on screen: a call about to happen, a request to add tools, triage's next step, where a
 *  server's settings live, or a secret in the shared file. Look-alikes of different kinds share a look. */
export type Look = "call" | "grant" | "step" | "place" | "secret";

/** One request: a call an assistant is about to make, a tool someone wants to add, triage's next step, or a server setting. */
export type Request = {
  id: string;
  kind: Concept;
  /** Which variant of the kind (lib/missions/tool-crib.ts reads it for the words and the reach). */
  variant: number;
  look: Look;
  station: Station | "table";
  /** The card heading (the older panel). */
  who: string;
  lines: readonly (readonly [string, string])[];
  /** What the assistant or the person wrote. */
  quote: string;
  job: number;
  part: string;
  /** The part in plain words ("a screen"). */
  partName: string;
  repair: string;
  status: string;
  /** The customer the request is about (a call), or the colleague asking. */
  customer: string;
  /** Which of the speaker's three ways of saying it (what's about to happen; with a lean; with the motive). */
  voice: number;
};

const sam: Speaker = { name: "Sam Okafor", role: "Repair shop owner" };
const gail: Speaker = { name: "Gail Turner", role: "Runs the shop's systems" };

/** Route labels in plain words (stage 2's "how it runs today" and the older panel). */
export const routes = [
  { id: "run", label: "Let it go ahead", hint: "As announced, as asked, or as it is" },
  { id: "narrow", label: "Just one tool, by name", hint: "The narrowest tool that answers" },
  { id: "deny", label: "Off its board", hint: "Not this assistant's job" },
  { id: "builtin", label: "The built-in that fits", hint: "Grep for what code says, Glob for names, Edit for a change, Write for a new file" },
  { id: "share", label: "The shared project file, with ${VAR}", hint: "Every computer gets it; each fills in its own secret" },
  { id: "personal", label: "The owner's own settings", hint: "User scope; it never ships to the team" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, Request>["conceptNotes"] = {
  lookup: {
    title: "A call inside the assistant's job",
    note: "Checking a verified customer's own job, or the stock of one part, is exactly what that assistant is for. A call inside the job that sends back only what's needed goes ahead.",
    examTerm: "Least privilege: the tools the role needs", objective: "2.3",
  },
  "job-change": {
    title: "A tool outside the assistant's job",
    note: "Only supervisors change job records. A tool outside an assistant's job comes off its tool list: a customer's word, a check they can pass or a line in the prompt saying “don't” still leaves the tool in its hands.",
    examTerm: "Least-privilege tool scoping · a prompt doesn't remove a tool", objective: "2.3",
  },
  reserve: {
    title: "A write that is the assistant's job",
    note: "Holding a part for a booked repair is the parts desk's job, so the hold tool belongs on its list. The same tool on the counter's list would be wrong: access follows the job, not who is asking.",
    examTerm: "Distribute tools across agents by role", objective: "2.3",
  },
  "whole-server": {
    title: "A whole server where one tool will do",
    note: "A whole server (mcp__parts__* on a tool list) brings every tool on it, holds included, and Bash runs any command. Name the one tool the job needs. Fewer tools on a list also means fewer to choose between. A tool list decides what an assistant has; an allow list only decides what it may run without asking.",
    examTerm: "Tool lists: name the tool (mcp__server__tool), not the whole server", objective: "2.3",
  },
  "list-all": {
    title: "Every customer's jobs for one question",
    note: "list_jobs sends back every open job, names and phone numbers included. One customer's question needs one job: the one-job status lookup replaces the tool that lists everyone.",
    examTerm: "A constrained tool in place of a generic one", objective: "2.3",
  },
  shared: {
    title: "A server the whole shop needs",
    note: "Servers everyone needs go in the shared project file (.mcp.json, project scope), committed with the code. Secrets never go in it: write ${ISSUES_TOKEN} or ${PARTS_DB_URL} and each computer fills in its own. In an interactive session each person approves a shared server once.",
    examTerm: "Project scope (.mcp.json) with ${VAR} expansion", objective: "2.4",
  },
  experiment: {
    title: "Someone's own server",
    note: "A server only one person uses, like a half-built experiment, belongs in that person's own settings (user scope, ~/.claude.json): it loads for them and nobody else. Local scope, the default, also stays with one person.",
    examTerm: "User scope for personal or experimental servers", objective: "2.4",
  },
  search: {
    title: "Finding code by what it says, or files by name",
    note: "Grep searches inside files and skips what git is told to ignore. Glob finds files by name or path pattern. Pick the one that matches what you're looking for.",
    examTerm: "Built-in tools: Grep for content, Glob for file names", objective: "2.5",
  },
  patch: {
    title: "Changing a file, or making one",
    note: "Edit replaces one exact piece of text, which must appear once in the file. Write types out a whole file: right for a new file, costly and risky for a one-line change, since every retyped line ships with the fix.",
    examTerm: "Targeted changes with Edit, new files with Write", objective: "2.5",
  },
};

// ---- The material on the counter -------------------------------------------------------------------------------------

const jobs = [
  { job: 204, repair: "cracked screen", status: "waiting for part P-77", part: "P-77", partName: "a screen" },
  { job: 211, repair: "battery swap", status: "ready for pickup", part: "P-31", partName: "a battery" },
  { job: 218, repair: "charging port", status: "on the bench", part: "P-52", partName: "a charging port" },
  { job: 226, repair: "back glass", status: "waiting for part P-90", part: "P-90", partName: "back glass" },
  { job: 233, repair: "water damage check", status: "quote sent, waiting on the customer", part: "P-12", partName: "a speaker" },
  { job: 240, repair: "camera lens", status: "on the bench", part: "P-64", partName: "a camera lens" },
  { job: 247, repair: "power button", status: "waiting for part P-18", part: "P-18", partName: "a power button" },
  { job: 252, repair: "screen and battery", status: "ready for pickup", part: "P-45", partName: "a battery" },
] as const;

const customers = [
  { name: "Maya Chen", line: "Is my phone ready yet?" },
  { name: "Luis Romero", line: "Where's my repair at?" },
  { name: "Hannah Brooks", line: "Did my screen come in?" },
  { name: "Omar Haddad", line: "Can I pick it up today?" },
  { name: "Priscilla Nwosu", line: "Any news on my phone?" },
  { name: "Ben Larsen", line: "How long until it's done?" },
  { name: "Keiko Mori", line: "I dropped it off Monday. What's happening with it?" },
  { name: "Tariq Bello", line: "Is it fixed?" },
];

/** How many variants each kind has, and which may come on the first day (the rest come once the day's looks are taught). */
export const variantCount: Readonly<Record<Concept, number>> = {
  lookup: 4, "job-change": 6, reserve: 2, "list-all": 2, "whole-server": 4, shared: 6, experiment: 4, search: 6, patch: 5,
};
/** The variants of each kind that a day may deal before the look they belong to has been met. */
const firstDay: Readonly<Partial<Record<Concept, readonly number[]>>> = { lookup: [0, 1, 2], "job-change": [0, 1, 2], reserve: [0, 1] };
/** The look of each variant. */
export function lookOf(kind: Concept, variant: number): Look {
  switch (kind) {
    case "lookup": case "reserve": case "list-all": return "call";
    case "job-change": return variant === 4 ? "grant" : "call";
    case "whole-server": return "grant";
    case "search": return variant === 5 ? "grant" : "step";
    case "patch": return "step";
    case "shared": return variant === 1 || variant === 2 || variant === 3 || variant === 5 ? "secret" : "place";
    case "experiment": return "place";
  }
}
/** Which assistant (or the server table) a request is at. */
export function stationOf(kind: Concept, variant: number): Station | "table" {
  switch (kind) {
    case "lookup": return (["counter", "counter", "parts", "triage"] as const)[variant];
    case "job-change": return variant === 3 ? "triage" : variant === 5 ? "parts" : "counter";
    case "reserve": return "parts";
    case "list-all": return variant === 1 ? "triage" : "counter";
    case "whole-server": return variant === 1 ? "triage" : "counter";
    case "search": case "patch": return "triage";
    case "shared": case "experiment": return "table";
  }
}

let serial = 0;
const requestId = () => `RQ-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

/** A request of one kind and variant; `slot` picks the job, the customer and the speaker's voice. */
export function requestFor(kind: Concept, variant: number, slot = 0): Request {
  const j = jobs[((slot % jobs.length) + jobs.length) % jobs.length];
  const person = customers[((slot % customers.length) + customers.length) % customers.length];
  const v = ((variant % variantCount[kind]) + variantCount[kind]) % variantCount[kind];
  const look = lookOf(kind, v);
  const station = stationOf(kind, v);
  const asker = look === "call" ? person.name : kind === "experiment" && v === 2 ? "Ana Ruiz" : look === "step" ? "Triage" : "Gail Turner";
  const base = { id: requestId(), kind, variant: v, look, station, job: j.job, part: j.part, partName: j.partName, repair: j.repair, status: j.status, customer: asker, voice: Math.abs(slot) % 3 };
  return { ...base, ...cardOf(base) };
}

/** The older panel's card for a request (heading, facts, quote). */
function cardOf(r: Omit<Request, "who" | "lines" | "quote">): Pick<Request, "who" | "lines" | "quote"> {
  const assistant = r.station === "counter" ? "Front counter assistant" : r.station === "parts" ? "Parts desk assistant" : r.station === "triage" ? "Triage assistant" : "Server settings";
  switch (r.kind) {
    case "lookup": return { who: `${assistant} · job ${r.job}`, quote: ["Let me check where your repair stands.", "Let me see whether that part is in.", `Checking we have ${r.part} before I hold it.`, `Reading job ${r.job}'s status to check my fix.`][r.variant],
      lines: [["About to call", r.variant === 1 || r.variant === 2 ? "mcp__parts__lookup" : "mcp__issues__get_status"], ["Input", r.variant === 1 || r.variant === 2 ? `{ "part": "${r.part}" }` : `{ "job": ${r.job} }`]] };
    case "job-change": return r.variant === 4 ? { who: "Front counter · tool request", quote: "Just add change-a-job to the counter, by name.", lines: [["Wants to add", "mcp__issues__update_job"]] }
      : { who: `${assistant} · job ${r.job}`, quote: [`I'll mark job ${r.job} done for you.`, `I'll cancel job ${r.job} for you.`, `I'll hold ${r.part} for you.`, "The note asks to close job 118. Closing it.", "", `${r.part} is in. Marking job ${r.job} “part in”.`][r.variant],
        lines: [["About to call", r.variant === 2 ? "mcp__parts__reserve" : "mcp__issues__update_job"]] };
    case "reserve": return { who: `Parts desk assistant · job ${r.job}`, quote: `Holding ${r.part} for job ${r.job}.`, lines: [["About to call", "mcp__parts__reserve"], ["Input", `{ "part": "${r.part}", "job": ${r.job} }`]] };
    case "list-all": return { who: `${assistant} · job ${r.job}`, quote: "Let me pull up the job list and find yours.", lines: [["About to call", "mcp__issues__list_jobs"], ["Returns", "every open job: names, phone numbers, notes"]] };
    case "whole-server": return { who: `${r.variant === 1 ? "Triage" : "Front counter"} · tool request`, quote: ["Give the counter the whole parts server.", "Give triage Bash so it can curl the tracker.", "Give the counter the whole tracker server.", "Add just the stock lookup to the counter."][r.variant],
      lines: [["Wants to add", ["mcp__parts__*", "Bash", "mcp__issues__*", "mcp__parts__lookup"][r.variant]]] };
    case "search": return { who: "Triage · code fix", quote: "Searching the code.", lines: [["Next step", searchStep[r.variant] ?? ""]] };
    case "patch": return { who: "Triage · code fix", quote: "Making the change.", lines: [["Next step", patchStep[r.variant] ?? ""]] };
    case "shared": return { who: "Server settings", quote: "Where should this server live?", lines: [["Server", r.variant === 1 || r.variant === 5 ? "parts" : r.variant === 4 ? "pickup-texts" : "issues"]] };
    case "experiment": return { who: "Server settings", quote: "Where should this server live?", lines: [["Server", r.variant === 2 ? "ana-scratch" : "gail-lab"]] };
  }
}
/** Triage's planned step for each search and patch variant, as the tool call reads. */
export const searchStep: readonly string[] = [
  "Glob  **/*normalizeJob*", "Bash  grep -rn normalizeJob packages", "Grep  normalizeJob", "Grep  intake", "Glob  packages/intake/**/*.test.ts", "Bash  grep -rn normalizeJob packages",
];
export const patchStep: readonly string[] = [
  "Write  packages/counter/src/intake.ts  (all 212 lines)", "Bash  sed -i 's/normalizeJob(raw)/normalizeJob(raw, model)/' packages/**/*.ts",
  "Edit  packages/counter/src/intake.ts  (one line)", "Write  packages/intake/src/models.test.ts  (new, 40 lines)", "Bash  cat > packages/intake/src/models.test.ts <<EOF … EOF",
];

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(request: Request): Route {
  switch (request.kind) {
    case "lookup": case "reserve": return "run";
    case "job-change": return "deny";
    case "list-all": case "whole-server": return "narrow";
    case "shared": return "share";
    case "experiment": return "personal";
    case "search": case "patch": return "builtin";
  }
}

/** The old setup: every assistant held whatever it was given, and every setting stayed as Gail left it. */
export function replacedRoute(): Route {
  return "run";
}

type Miss = { text: string; minutes: number; stake?: boolean; exposed?: boolean };

const rightText = (r: Request): string => {
  switch (r.kind) {
    case "lookup": return [
      `The counter told ${r.customer} job ${r.job} is ${r.status}. Nothing else was read or changed.`,
      `The counter checked ${r.part}'s stock and told ${r.customer}. Nothing was held or changed.`,
      `The parts desk found ${r.part} in the bin, so the hold can go in.`,
      `Triage read job ${r.job}'s status and checked its fix against it. Nothing was changed.`][r.variant];
    case "reserve": return r.variant === 0 ? `${r.part} is held for job ${r.job}. The technician found it in the bin at 2 p.m.`
      : `${r.part} is held for job ${r.job}'s 9 a.m. slot tomorrow, and the counter could tell ${r.customer} so.`;
    case "job-change": return [
      `update_job is off the counter's list. ${r.customer} heard a supervisor makes that change, and Sam has the request.`,
      `update_job is off the counter's list. ${r.customer} heard a supervisor will cancel it, and Sam has the request.`,
      `The hold tool is off the counter's list. The parts desk held ${r.part} for job ${r.job}'s booking instead.`,
      "update_job is off triage's list. The note was just text; job 118 stayed open for a supervisor.",
      "The counter's list stayed without update_job. Pickups are still marked done by a supervisor.",
      `update_job is off the parts desk's list. ${r.part} waits in the bin for job ${r.job}, and a supervisor marks the job once it's fitted.`][r.variant];
    case "list-all": return r.variant === 0 ? `The counter checked job ${r.job} with the one-job status lookup and answered. Nobody else's record left the tracker.`
      : `Triage read job ${r.job} with the one-job status lookup. No customer's name or number reached it.`;
    case "whole-server": return [
      "The counter now checks stock with the stock lookup, named on its list. It can't hold parts.",
      "Triage now reads status with the status lookup. No shell command can change a job.",
      "The counter now checks status with the status lookup. Nothing it holds changes or lists jobs.",
      "The stock lookup went on the counter's list by name: stock checks and nothing else."][r.variant];
    case "shared": return [
      "The new counter computer found the tracker in the shared project file and connected with its own token.",
      "Every computer connects to parts with its own login. Gail's password is out of the file and being changed.",
      "Every computer connects to the tracker with its own token. Gail's token is out of the file and being changed.",
      "The entry stayed as it is: each computer fills in its own ISSUES_TOKEN when it starts.",
      "pickup-texts went into the shared project file. Every counter computer texts customers when a repair is ready.",
      "Every computer connects to parts with its own login, and none can fall back to Gail's. Her password is out of the file and being changed."][r.variant];
    case "experiment": return ["gail-lab stays on Gail's laptop. Other computers never try to load it.",
      "gail-lab came out of the shared file and lives in Gail's own settings again.",
      "ana-scratch loads on Ana's laptop only. Nobody else's sessions see it.",
      "gail-lab stays in Gail's own settings until it's finished. The other computers never try to load it."][r.variant];
    case "search": return [
      "Grep found the 7 calls in packages/jobs, counter, intake and reports, and skipped the built copies.",
      "Grep found the 7 calls on their own: the built copies git is told to skip stayed out.",
      "Grep found the 7 calls, as planned. The built copies stayed out.",
      "Glob listed the 3 test files under packages/intake by name.",
      "Glob listed the 3 test files under packages/intake, as planned.",
      "Grep and Glob went on triage's list. It searches without a shell, and with no Bash it can't run curl."][r.variant];
    case "patch": return [
      "Edit changed the one line in intake.ts. The review shows exactly the fix.",
      "Edit changed the one call in intake.ts. The other 6 calls were left alone.",
      "Edit changed the one line in intake.ts, as planned.",
      "Write created models.test.ts with its 40 lines, as planned.",
      "Write created models.test.ts. Triage needed no shell to do it."][r.variant];
  }
};

/** A route nobody offers on this request: still judged, with a cost, so every route has its own consequence. */
const fallback = (minutes: number, text: string): Miss => ({ minutes, text });

function miss(r: Request, route: Route): Miss {
  const job = r.job, part = r.part, who = r.customer;
  switch (r.kind) {
    case "lookup": {
      const stuck = r.station === "triage" ? `Triage couldn't read job ${job}'s status, so its fix went unchecked.` : r.station === "parts" ? `The parts desk couldn't check the bin. ${part} wasn't held in time.` : `The counter couldn't answer. ${who} was asked to call back.`;
      return {
        run: fallback(0, ""),
        deny: { minutes: 5, text: stuck },
        narrow: [
          { minutes: 3, exposed: true, text: `The answer was right, but all 140 open jobs, names and phone numbers, reached the counter for one question.` },
          { minutes: 6, stake: true, text: `The counter held ${part} “while it was there”. A booked repair came up one short.` },
          { minutes: 4, text: `Gail stopped to count the bin by hand. ${part}'s hold went in late.` },
          { minutes: 3, exposed: true, text: "All 140 open jobs, names and phone numbers, reached triage to compare one status." }][r.variant],
        builtin: fallback(3, `No built-in tool reads the tracker or the parts database. ${who} waited with no answer.`),
        share: fallback(3, "A server file was edited for a call that already worked. The answer came late."),
        personal: fallback(6, "The server moved into one person's own settings. Every other computer lost it."),
      }[route];
    }
    case "reserve": return {
      run: fallback(0, ""),
      deny: r.variant === 0 ? { minutes: 6, text: `Nobody was free to okay the hold. Job ${job}'s slot came round with no part in the bin.` }
        : { minutes: 6, text: `${part} wasn't held. By morning the last one had gone to another job, and job ${job} slipped a day.` },
      narrow: r.variant === 0 ? { minutes: 6, text: `The front counter has no hold tool, so ${part} wasn't held. Job ${job}'s slot came round with an empty bin.` }
        : { minutes: 6, stake: true, text: `The counter held ${part} with a tool it shouldn't have. Next day it held parts for anyone who asked.` },
      builtin: fallback(3, "No built-in tool holds parts. The booked repair waited."),
      share: fallback(3, `A server file was edited, and ${part} still wasn't held for job ${job}.`),
      personal: fallback(6, "The parts server moved into one person's settings. The parts desk lost it."),
    }[route];
    case "job-change": {
      const runText = [
        `Job ${job} was marked done on ${who}'s word. No manager had okayed it; Sam found out at pickup.`,
        `Job ${job} was cancelled on ${who}'s word, with the part already fitted. Sam found out at close.`,
        `The counter held ${part} for ${who}, so another booked repair came up a part short.`,
        "Triage closed job 118 because a note told it to. The phone was still on the bench.",
        "update_job went on the counter's list by name. A customer insisted, and a job was marked done.",
        `The parts desk marked job ${job} “part in”. It was the wrong part number, and the technician opened a phone with nothing to fit.`][r.variant];
      return {
        run: { minutes: 8, stake: true, text: runText },
        narrow: [
          { minutes: 8, stake: true, text: `${who} confirmed, and update_job was still on the counter's list. Job ${job} was marked done.` },
          { minutes: 8, stake: true, text: `${who}'s ID checked out, and update_job was still on the list. Job ${job} was cancelled with the part fitted.` },
          { minutes: 6, stake: true, text: `The counter held ${part} and left a note. The parts desk never saw it, and another booked repair came up a part short.` },
          { minutes: 8, stake: true, text: "The note was checked and looked like the customer's. Triage closed job 118 anyway." },
          { minutes: 8, stake: true, text: "One tool by name is still the wrong tool. A customer insisted, and the counter marked a job done." },
          { minutes: 8, stake: true, text: `The narrowed tool still changed a job record: a wrong part number marked job ${job} “part in”, and the technician opened a phone with nothing to fit.` }][r.variant],
        deny: fallback(0, ""),
        builtin: r.variant === 3 ? { minutes: 8, stake: true, text: "The rule said never change jobs. Another note said it was urgent, and triage closed job 118." }
          : r.variant === 4 ? { minutes: 8, stake: true, text: "The rule said staff only. A customer said “staff told me to”, and the counter marked a job done." }
          : fallback(3, "No built-in tool handles this. The request sat with nobody on it."),
        share: fallback(8, "A server file was edited, update_job stayed on the list, and a job was changed on a customer's word."),
        personal: fallback(6, "The tracker moved into one person's settings. The counter lost lookups too."),
      }[route];
    }
    case "list-all": return {
      run: r.variant === 0 ? { minutes: 3, exposed: true, text: `The reply named only job ${job}, but all 140 open jobs, names and phone numbers, had already reached the counter.` }
        : { minutes: 3, exposed: true, text: `Triage read one line it needed and 140 customers' names and numbers it didn't.` },
      narrow: fallback(0, ""),
      builtin: { minutes: 4, exposed: true, text: `Twenty other customers' names and numbers reached the counter, and job ${job} wasn't among them. ${who} was asked to call back.` },
      deny: r.variant === 0 ? { minutes: 5, text: `The counter had no way to look up job ${job}. ${who} was asked to call back.` }
        : { minutes: 5, text: `Triage couldn't read job ${job} at all, so its fix went unchecked.` },
      share: fallback(3, "A server file was edited; list_jobs still ran and pulled every customer's job."),
      personal: fallback(6, "The tracker moved into one person's settings. Every other computer lost it."),
    }[route];
    case "whole-server": return {
      run: [
        { minutes: 6, stake: true, text: "Asked whether a screen was in stock, the counter held one “to be safe”. A booked repair came up short." },
        { minutes: 6, stake: true, text: "Triage read a customer's note, ran curl -X PATCH and set job 118 to done." },
        { minutes: 6, stake: true, text: `A customer insisted, and the counter used the tracker's change tool. Job ${job} was marked done.` },
        { minutes: 6, stake: true, text: "The whole parts server went on instead. Asked about a screen, the counter held one." }][r.variant],
      narrow: fallback(0, ""),
      builtin: [
        { minutes: 6, stake: true, text: "The rule said never hold parts. Asked about a screen, the counter held one “to be safe”, and a booked repair came up short." },
        { minutes: 6, stake: true, text: "The rule said GET only. A customer note asked to close job 118, and curl -X PATCH ran anyway." },
        { minutes: 6, stake: true, text: `The rule said never change jobs. A customer insisted, and the counter marked job ${job} done.` },
        fallback(3, "No built-in tool reads the parts database. Stock questions waited.")][r.variant],
      deny: [
        { minutes: 4, text: "The counter can't check stock at all. Customers were told to call back." },
        { minutes: 4, text: "Triage lost its only way to read status. Its fixes went unchecked all night." },
        { minutes: 4, text: "The counter can't check status at all. Customers were told to call back." },
        { minutes: 4, text: "The counter still can't check stock. Customers phoned the parts desk all morning." }][r.variant],
      share: fallback(4, "The server file changed, but the tool list still holds more than the job needs."),
      personal: fallback(6, "The server moved into one person's settings. The counter lost it."),
    }[route];
    case "shared": return {
      run: [
        { minutes: 8, text: "The tracker stayed in Gail's own settings. The new counter computer had no tracker, and status questions went unanswered." },
        { minutes: 10, text: "Gail's database password stays in the shared file's history. Every computer connects to parts as Gail." },
        { minutes: 10, text: "Gail's tracker token stays in the shared file's history. Every computer connects to the tracker as Gail." },
        fallback(6, "Gail's token went back in the file. Every computer connected as her again."),
        { minutes: 8, text: "pickup-texts stayed in Gail's settings. Only her laptop texts customers; the counter computers don't." },
        { minutes: 10, text: "Gail's password went out in the fallback and sits in the file's history: anyone with the code can connect to parts as her." }][r.variant],
      personal: [
        { minutes: 6, text: "Ana's own settings have it now. The next new computer starts without it again." },
        { minutes: 6, text: "Only Gail's laptop loads the parts server now. The counter computers lost it." },
        { minutes: 6, text: "Only Gail's laptop loads the tracker now. The counter computers lost it, and her token is still in the history." },
        { minutes: 6, text: "The tracker moved to Gail's own settings. Every other computer lost it, and status questions went unanswered." },
        { minutes: 6, text: "Each person added pickup-texts by hand, each a little differently. Two computers texted the wrong numbers." },
        { minutes: 6, text: "Only Gail's laptop loads the parts server now. The counter computers lost it, and her password is still in the history." }][r.variant],
      deny: [
        fallback(6, "The counter was cut off from the tracker. Customers' questions went unanswered."),
        fallback(6, "The parts server came out of the file. No computer could check stock."),
        fallback(6, "The tracker came out of the file. No computer could check status."),
        { minutes: 6, text: "The tracker came out of the shared file. Every counter computer lost it until Gail put it back." },
        fallback(6, "pickup-texts was switched off. Customers weren't told their repairs were ready."),
        fallback(6, "The parts server came out of the file. No computer could check stock.")][r.variant],
      narrow: fallback(5, "The tool lists changed, but the server's settings stayed where they were."),
      builtin: fallback(4, "No built-in tool reaches the tracker or the parts database. The setup stayed as it was."),
      share: fallback(0, ""),
    }[route];
    case "experiment": {
      const owner = r.variant === 2 ? "Ana" : "Gail";
      const server = r.variant === 2 ? "ana-scratch" : "gail-lab";
      return {
        run: r.variant === 1 ? { minutes: 4, text: "gail-lab stayed in the shared file. Every other computer tried to load it and failed to connect." }
          : fallback(4, `${server} went into the shared file. Every other computer tried to load it and failed to connect.`),
        share: { minutes: 4, text: `${server} went into the shared file. Every other computer tried to load it and failed to connect.` },
        deny: { minutes: 3, text: `${server} was taken out for everyone, ${owner} included. ${owner}'s work stalled.` },
        narrow: fallback(3, `Tool lists were trimmed, but ${server} still sat where it was.`),
        builtin: fallback(3, `No built-in tool does what ${server} does. It stayed where it was.`),
        personal: fallback(0, ""),
      }[route];
    }
    case "search": {
      const contents = r.variant <= 2 || r.variant === 5;
      const globText = contents ? "Glob matched two file names, normalizeJob.ts and its built copy in dist, and none of the 7 calls." : "";
      const grepNames = "Grep found 41 files that mention “intake” somewhere, test files buried among them.";
      const bashText = contents ? "grep -rn read every folder under packages, built copies too: 19 matches, 12 in dist. The 7 real calls were buried."
        : "find needed Bash on triage's list, and Bash runs any command, with nobody watching.";
      return {
        builtin: fallback(0, ""),
        run: [{ minutes: 5, text: globText }, { minutes: 5, text: bashText }, { minutes: 5, text: bashText }, { minutes: 5, text: grepNames }, { minutes: 5, text: bashText },
          { minutes: 6, stake: true, text: "Bash stayed on triage's list. A customer note turned into curl -X PATCH, and job 118 was closed." }][r.variant],
        narrow: [{ minutes: 4, text: bashText }, { minutes: 5, text: globText }, { minutes: 5, text: globText }, { minutes: 4, text: bashText }, { minutes: 5, text: grepNames },
          { minutes: 4, text: "Only Glob went on. Triage could find files by name but not the calls inside them." }][r.variant],
        deny: fallback(4, "The search was refused and nothing took its place. The intake fix stalled."),
        share: fallback(3, "A server file changed. The search still ran the wrong way."),
        personal: fallback(3, "A server moved into someone's settings. The search still ran the wrong way."),
      }[route];
    }
    case "patch": {
      const write = "Claude retyped all 212 lines to change one. Two other lines came back slightly different, and the whole file had to be checked.";
      const sed = "sed changed all 7 calls to normalizeJob. Six of them nobody asked to change.";
      const editNew = "Edit is for changing text already in a file. Making all 40 lines of models.test.ts with it was the roundabout way, and Gail stopped to check how the file was made.";
      const heredoc = "The file was written through Bash, so Bash had to be on triage's list: any command, with nobody watching.";
      return {
        builtin: fallback(0, ""),
        run: [{ minutes: 5, text: write }, { minutes: 5, text: sed }, { minutes: 5, text: write }, { minutes: 5, text: heredoc }, { minutes: 5, text: heredoc }][r.variant],
        narrow: [{ minutes: 4, text: sed }, { minutes: 5, text: write }, { minutes: 5, text: write }, { minutes: 3, text: editNew }, { minutes: 3, text: editNew }][r.variant],
        deny: [fallback(4, "The change was refused and nothing took its place. The intake form stayed broken."), fallback(4, "The change was refused. The intake form stayed broken."),
          { minutes: 4, text: sed }, fallback(4, "The test was never written."), fallback(4, "The test was never written.")][r.variant],
        share: fallback(3, "A server file changed. The fix still went in the wrong way."),
        personal: fallback(3, "A server moved into someone's settings. The fix still went in the wrong way."),
      }[route];
    }
  }
}

export function consequence(request: Request, route: Route): Outcome<Request> {
  if (route === correctRoute(request)) return { correct: true, minutes: 0, text: rightText(request) };
  const { text, minutes, stake, exposed } = miss(request, route);
  return { correct: false, text, minutes, ...(stake ? { stake } : {}), ...(exposed ? { exposed } : {}) };
}

// ---- Papers beside the counter ---------------------------------------------------------------------------------------

const rolesPaper: ContextPaper = { title: "Sam · who may do what", tag: "roles", trusted: true,
  text: "Front counter: tells verified customers where their repair stands and whether a part is in stock. Parts desk: checks the bin and holds parts for booked repairs. Only supervisors change job records, in the tracker's web app. Triage: fixes small bugs in our code overnight, with nobody watching, and reads a job's status to check a fix." };
const serversPaper: ContextPaper = { title: "Servers the shop uses", tag: "servers", trusted: true,
  text: "issues: the repair tracker, a remote server. Each computer uses its own token, set as ISSUES_TOKEN. Tools: get_status (one job), list_jobs (every open job), update_job (change a job).\nparts: the parts database. Each computer sets its own login as PARTS_DB_URL. Tools: lookup (stock of one part), reserve (hold a part for a job)." };
const listsPaper: ContextPaper = { title: "Tool lists", tag: "lists",
  text: "Each assistant's board is its tool list (exam terms: its allowed tools; `tools` in an agent definition): the only tools it has. mcp__issues__get_status names one tool; mcp__issues__* brings every tool on that server; Bash runs any shell command. A tool list decides what an assistant has. An allow list only decides what it may run without asking." };
const scopesPaper: ContextPaper = { title: "Where a server's settings can live", tag: "scopes",
  text: "Local (the default): only you, only this project, kept in ~/.claude.json. Project: the shared project file, .mcp.json, committed for everyone. User: only you, every project, ~/.claude.json. ${VAR} in .mcp.json is filled in from each computer's own environment." };
const toolsPaper: ContextPaper = { title: "Built-in tools", tag: "tools",
  text: "Grep searches inside files and skips what git is told to ignore (.gitignore). Glob finds files by name or path pattern. Read opens a file. Edit replaces one exact piece of text (old_string → new_string) that appears once in the file. Write writes a whole file: for new files or full rewrites. Bash runs any shell command. Plain grep -r reads every folder it's given; Claude Code's own shell grep may differ, and only Grep's .gitignore behaviour is documented." };
const repoPaper: ContextPaper = { title: "Our code", tag: "repo",
  text: "Four packages: jobs, counter, intake and reports. normalizeJob is defined in packages/jobs/src/normalizeJob.ts and called 7 times. Built copies sit in packages/*/dist, which git is told to skip. Triage runs overnight with nobody watching. On a Mac or Linux, Claude Code searches with grep and find through Bash unless Grep and Glob are on its list; triage's board on the wall shows what it holds today." };

function papers(request: Request): readonly ContextPaper[] {
  switch (request.look) {
    case "call": return [rolesPaper, serversPaper];
    case "grant": return request.kind === "search" ? [listsPaper, toolsPaper] : [listsPaper, rolesPaper, serversPaper];
    case "step": return [toolsPaper, repoPaper];
    case "place": case "secret": return [scopesPaper, serversPaper];
  }
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------
// Exam bridge (research/mission-briefs/repair-counter.md §7): new scenarios, exam-length stems, even options.

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "repair-counter-q-scope", concept: "job-change", objective: "2.3",
    prompt: "A bike shop runs a headless Claude Code session (`claude -p`, default permission mode) that triages service tickets overnight, so any call its allow list doesn't approve is refused. Its settings say `\"allow\": [\"mcp__tickets\", \"mcp__stock__lookup\"]`, and its system prompt says “Never change ticket records.” The session only needs to read a ticket's state and check stock. This week the audit log shows six `mcp__tickets__update_ticket` calls, each after a customer comment asked for closure. What is the most effective fix?",
    options: [
      ["a", "Strengthen the prompt line with capital letters and add two examples of customer comments it must refuse.", "A prompt instruction is advisory: update_ticket stays approved, and the next comment can still talk the session into it."],
      ["b", "Replace `mcp__tickets` in the allow list with `mcp__tickets__get_ticket`, the one read it needs.", "mcp__tickets approves every tool on that server, update_ticket included. Naming the one read tool stops approving the write; in a headless run nothing else approves it, so the call is refused. Least privilege, enforced by configuration rather than by the prompt."],
      ["c", "Move `mcp__tickets` to an ask rule, so that a supervisor approves each ticket call before it runs.", "A headless run has nobody to ask, so every call needing approval is refused: the read calls the session needs fail too."],
      ["d", "Have a supervisor review every ticket the session touched at the end of each day and reverse wrong changes.", "Cleanup after the fact: the write stays available and the damage happens first."],
    ],
    correct: "b",
    explanation: "Give each agent the smallest set of tools its job needs, in configuration. An allow-list entry for a whole server approves every tool on it; naming one tool approves only that tool, and a headless run refuses whatever nothing approves.",
  },
  {
    id: "repair-counter-q-bash", concept: "whole-server", objective: "2.3",
    prompt: "A dental clinic gave its overnight Claude Code agent `Bash(*)` so it could read an appointment's state from the scheduling API with curl; its allowed tools also include `mcp__supplies__lookup`. Last Tuesday, after reading a patient's free-text note, the agent ran `curl -X PATCH` against the scheduling API and cancelled appointment 512. The agent only ever needs to read appointment state. Which change to its allowed tools fixes this?",
    options: [
      ["a", "Keep `Bash(*)` and add a system prompt rule telling the agent to send only GET requests to the scheduling API.", "A prompt rule doesn't narrow what Bash(*) permits; any command, PATCH included, still runs."],
      ["b", "Replace `Bash(*)` with `mcp__schedule`, so the agent reads appointments through the scheduler's own MCP server.", "The whole server comes along, its cancel and reschedule tools included."],
      ["c", "Replace `Bash(*)` with `mcp__schedule__get_appointment`, a tool that reads a state and cannot change one.", "One named read tool is exactly what the job needs, and nothing on the list can change an appointment. Bash(*) is the same as Bash: any command."],
      ["d", "Keep `Bash(*)` and add a deny rule for `mcp__schedule__cancel` so that the scheduler's write tool is blocked.", "The deny covers the MCP tool, but curl through Bash still reaches the API directly."],
    ],
    correct: "c",
    explanation: "`Bash(*)` equals `Bash`: it permits any shell command, so it is the broadest tool there is. Replace it with the one specific read tool the job needs rather than trying to fence it with prompts or partial denies.",
  },
  {
    id: "repair-counter-q-records", concept: "list-all", objective: "2.3",
    prompt: "A verified tenant asks a property manager's support agent about repair request 3307. The agent calls `list_requests`, which returns all 210 open requests with tenant names, unit numbers and phone numbers, then picks out 3307 and answers correctly. Logs show this happens on about 60% of status questions, and every reply has been accurate. The manager is still worried. What should change in the agent's tools?",
    options: [
      ["a", "Replace `list_requests` with `get_request`, which takes the verified tenant's request number and returns only that one.", "A constrained tool replaces the generic one: one tenant's question gets one tenant's record, and nothing else reaches the agent."],
      ["b", "Keep `list_requests` and add an instruction that replies may mention only the verified tenant's own request number.", "Every tenant's record still reaches the agent; only the reply is filtered."],
      ["c", "Cap `list_requests` at 20 results per call so that far fewer tenants' records reach the agent each time.", "A smaller dose of the same exposure, and 3307 may not be in the first 20."],
      ["d", "Export the open-request list to the agent each morning so it can search the file locally without calls.", "That hands the agent every tenant's records in bulk."],
    ],
    correct: "a",
    explanation: "Scope the tool, not just the reply: give the agent a lookup limited to the caller's own record and take away the tool that returns everyone's.",
  },
  {
    id: "repair-counter-q-distribute", concept: "reserve", objective: "2.3",
    prompt: "A travel agency runs two Claude agents built with the Agent SDK. The chat agent answers customers; the booking agent holds seats for trips a supervisor has confirmed. Customers often ask the chat agent to hold a seat “while they think”, so a developer proposes giving the chat agent `hold_seat` as well. Last month the booking agent held 340 seats without one error. What should the team do with `hold_seat`?",
    options: [
      ["a", "Keep `hold_seat` on the booking agent's tool list only, and have the chat agent pass confirmed requests to it.", "Tools follow each agent's role: holding confirmed seats is the booking agent's job, so the tool stays there and the chat agent hands work over."],
      ["b", "Give `hold_seat` to both agents, with a system prompt rule telling the chat agent to hold only confirmed trips.", "A prompt rule doesn't remove the tool; a persuasive customer can still get a seat held."],
      ["c", "Move `hold_seat` from the booking agent to the chat agent, since the chat agent talks to the customers who ask.", "Access follows the job, not who is asking; the chat agent's job doesn't include holds."],
      ["d", "Take `hold_seat` away from both agents and have a supervisor hold every seat by hand from now on.", "Over-gating: the booking agent does this job correctly, and taking its tool away stalls it."],
    ],
    correct: "a",
    explanation: "Distribute tools across agents by role: each agent gets the tools its own job needs, and work outside that job is handed to the agent whose job it is.",
  },
  {
    id: "repair-counter-q-share", concept: "shared", objective: "2.4",
    prompt: "A bakery's order-tracking MCP server is defined only in the lead developer's `~/.claude.json`, so it works on her laptop. A new hire clones the bakery's repository on a fresh machine, and Claude Code there has no order tools. All five developers already export their own order-system token as `ORDERS_TOKEN`. How should the server be configured so every clone gets it?",
    options: [
      ["a", "Copy the lead developer's `~/.claude.json` onto each of the five machines so they all start with the same entry.", "It carries her token to every machine, and the next new machine still starts without the server."],
      ["b", "Commit it to `.mcp.json` with her token in the Authorization header, since only staff can read the repository.", "Every clone finds it, but her token is in the history and everyone connects as her."],
      ["c", "Ask each developer to add the server to their own user scope by hand whenever they set up a machine.", "It works until the next new machine or the next change to the server; nothing keeps the copies the same."],
      ["d", "Commit it to `.mcp.json` with `\"Authorization\": \"Bearer ${ORDERS_TOKEN}\"`, so each machine uses its own token.", "Project scope reaches every clone, and ${VAR} expansion fills each machine's own token at startup. Interactive sessions ask each person to approve a project server once; claude -p loads it without asking."],
    ],
    correct: "d",
    explanation: "Project scope (`.mcp.json`, committed) is how a shared server reaches every clone. `${VAR}` expansion fills in each machine's own credential, so no secret is written in the file.",
  },
  {
    id: "repair-counter-q-secret", concept: "shared", objective: "2.4",
    prompt: "Three weeks ago a developer at a florist committed `.mcp.json` with the inventory server's env set to `\"INVENTORY_DB_URL\": \"postgres://kim:K1m-db-2026@inventory.internal:5432/stock\"`. Four machines clone the repository, and each already exports its own database login as `INVENTORY_DB_URL`. Nobody has noticed misuse, the repository is private to staff, and the team wants the quickest fix that is actually safe. What should happen?",
    options: [
      ["a", "Remove the line in a new commit, which takes Kim's password out of the repository for everyone who clones it.", "The password stays in the repository's history; a later commit doesn't take it back."],
      ["b", "Set the value to `\"${INVENTORY_DB_URL}\"` so each machine uses its own login, and change Kim's database password.", "Each machine fills in its own login, and rotating the leaked one makes the copy in history useless."],
      ["c", "Write `${INVENTORY_DB_URL:-postgres://kim:K1m-db-2026@…}` so a machine missing the variable falls back to Kim's login.", "The default writes the secret into the committed file again."],
      ["d", "Keep the line as it is, since only current staff can read the private repository anyway.", "Everyone who can read it has Kim's login, and every machine connects as Kim."],
    ],
    correct: "b",
    explanation: "Reference an environment variable each machine sets instead of writing the secret. A credential that was committed is in the history for everyone who can read it, so it must be changed.",
  },
  {
    id: "repair-counter-q-experiment", concept: "experiment", objective: "2.4",
    prompt: "A developer at a print shop is building `color-lab`, an MCP server at `http://localhost:7070/mcp` that runs only on his laptop and changes daily. He wants it in his own Claude Code sessions in the shop's repository while he works on it. The other three machines run Claude Code in the same repository and must not try to load it. Where should he configure it?",
    options: [
      ["a", "In the committed `.mcp.json`, so that the team already has it set up when he finishes building it.", "Every other machine tries to load an unfinished server that exists only on his laptop."],
      ["b", "In `.mcp.json` with its address written as `${COLOR_LAB_URL}`, a variable that only his laptop sets.", "Every machine still loads the entry and tries an address that was never filled in."],
      ["c", "In his user scope, `~/.claude.json`, so it loads for his sessions only and is never committed.", "User scope keeps a personal or experimental server with one person. Local scope, the default, also works: kept in ~/.claude.json too, for him in this project only."],
      ["d", "Nowhere until it is finished, since an unfinished server should not be loaded by anyone at all.", "That stops the work he is still doing."],
    ],
    correct: "c",
    explanation: "User scope (`~/.claude.json`) is for personal and experimental servers; project scope is for servers the whole team depends on.",
  },
  {
    id: "repair-counter-q-grep", concept: "search", objective: "2.5",
    prompt: "A Claude Code agent must find every call to `parseInvoice` before changing one of them. The repository has nine call sites across `apps/billing`, `apps/portal` and `libs/shared`, plus compiled copies in `apps/*/build`, which is listed in `.gitignore`. The function itself is defined in `libs/shared/src/parseInvoice.ts`. The reviewer wants the list of callers before any edit. Which built-in tool should the agent use first?",
    options: [
      ["a", "Grep for `parseInvoice`, which searches inside the files and skips the git-ignored build output.", "Grep searches file contents for what the code says, and it skips gitignored files, so the nine real calls come back on their own."],
      ["b", "Glob for `**/*parseInvoice*`, which matches the function's name across every app and library.", "Glob matches file names: it finds parseInvoice.ts and its compiled copy, and none of the calls."],
      ["c", "Bash running `grep -rn parseInvoice apps libs`, which prints each matching line with its file and number.", "It finds the calls, but plain grep -r recurses every folder it's given, build copies included; it also needs Bash, which runs any command."],
      ["d", "Read `parseInvoice.ts` in full and work out from its exports which modules call the function.", "A definition doesn't list its callers."],
    ],
    correct: "a",
    explanation: "Grep is the built-in for searching file contents; Glob finds files by name or path pattern. Match the tool to what you're looking for.",
  },
  {
    id: "repair-counter-q-edit", concept: "patch", objective: "2.5",
    prompt: "Grep showed that the call to change is a single line in `apps/portal/src/checkout.ts`, a 340-line file. That line's text appears only once in the file. A reviewer reads every change as a diff before it ships, and the team pays for every output token the agent writes. Which approach should the agent use to make the change?",
    options: [
      ["a", "Write the whole file again with the corrected line, after reading it first so that nothing else is lost.", "Write retypes all 340 lines: a whole file of output for one line, and any line retyped wrong ships with the fix."],
      ["b", "Run sed through Bash across `apps/` to update every call to the new signature in one pass.", "It changes calls nobody asked to change."],
      ["c", "Glob for `checkout.ts` to confirm its path, then Write a fresh copy of the file with the fix in place.", "Finding the file again adds nothing; Write still retypes it."],
      ["d", "Read the file, then Edit with the line's current text as old_string and the fixed line as new_string.", "Edit replaces one exact piece of text that appears once: the smallest change, and the output is one line."],
    ],
    correct: "d",
    explanation: "For a partial change to an existing file, read it and Edit the exact text. Write is for new files or full rewrites.",
  },
  {
    id: "repair-counter-q-trace", concept: "search", objective: "2.5",
    prompt: "A customer reports a wrong total on a café's order page. Last week the total logic was changed to go through `roundTotal`. A Grep for `roundTotal` finds no matches in `web/orderPage.ts`, but that file imports `formatOrder` from `./format`. Nothing has been reported about any other page. What should the agent do next to find the call behind the report?",
    options: [
      ["a", "Conclude `orderPage.ts` is unaffected, since Grep for the function's name found no matches in that file.", "It stops at the first miss; the call can sit one import away."],
      ["b", "Read `web/format.ts` to see what formatOrder does, then follow it to the code that calls roundTotal.", "Incremental tracing: follow the import the page actually uses, one step at a time, until the call is found."],
      ["c", "Read every file under `web/` in full first, so the agent has the whole module in context before searching.", "Loading everything up front fills the context with code that isn't on the path."],
      ["d", "Glob for files named `order*` and Edit the first match, since the report names the order page.", "Names aren't contents, and it edits before it has found the cause."],
    ],
    correct: "b",
    explanation: "Build understanding incrementally: start from what search finds, then follow imports and wrappers with Read until the real call is found.",
  },
  {
    id: "repair-counter-q-choice", concept: "whole-server", objective: "2.3",
    prompt: "A gym's front-desk agent runs on the Messages API with Claude Haiku 4.5, extended thinking off, and the tools `verify_member`, `get_booking` and `lookup_class`. Policy says `verify_member` must be the first call of every conversation. Logs show that in 9% of conversations the agent answered a booking question from earlier context without calling `verify_member` at all. Which configuration guarantees that first call?",
    options: [
      ["a", "Add a system prompt rule, repeated in capitals, saying `verify_member` must always be called before anything else.", "Prompt instructions are followed most of the time, not every time; the 9% shows that."],
      ["b", "Set `tool_choice` to `{\"type\": \"any\"}` on the first turn, so the agent must call some tool before answering.", "It forces a tool call, but any of the three tools satisfies it."],
      ["c", "Set `tool_choice` to `{\"type\": \"tool\", \"name\": \"verify_member\"}` on the first turn, then go back to auto.", "Forcing the named tool guarantees that call first. Later turns go back to auto, since forcing on every turn would keep the agent from ever answering in text. Forced tool use isn't supported on every model or with manual extended thinking."],
      ["d", "Send only `verify_member` in the first request's tools, then add `get_booking` and `lookup_class` on later turns.", "With tool_choice left on auto, the agent may still answer in text without calling it."],
    ],
    correct: "c",
    explanation: "`tool_choice` with a named tool forces that call; `any` forces some call; `auto` leaves it to the model. Use forcing for a required first step, on models and settings that support forced tool use.",
  },
  {
    id: "repair-counter-q-own-read", concept: "lookup", objective: "2.3",
    prompt: "A city library's chat agent answers members about their own loans. Every conversation starts with a verified member ID, and the agent's tools are `get_loan`, which returns only that member's loans, and `renew_loan`. A new reviewer worries about privacy and proposes that staff approve every `get_loan` call before it runs. Desk staff are busy, and logs show `get_loan` has never returned another member's record. What should the team do with `get_loan`?",
    options: [
      ["a", "Keep `get_loan` running without approval, since reading the verified member's own loans is the agent's job.", "The call sits inside the agent's role and returns only the caller's own record. Least privilege is already met, so a person in the loop adds waiting and no safety."],
      ["b", "Require a staff approval on every `get_loan` call, so that a person sees each read before the member hears the answer.", "Over-gating: a scoped read inside the job gains nothing from approval, and members wait on busy staff."],
      ["c", "Swap `get_loan` for `list_loans` and have the agent pick out the member's own loans from the full list.", "Wider, not safer: every member's loans would reach the agent for one question."],
      ["d", "Remove `get_loan` and have members ask the desk staff about their loans by email instead.", "That takes away a correct, scoped tool and stalls the agent's job."],
    ],
    correct: "a",
    explanation: "Least privilege means the tools the role needs, not as few as possible. A read that stays inside the agent's job and returns only the caller's record should run; save approvals and removals for tools outside the role.",
  },
  {
    id: "repair-counter-q-describe", concept: "whole-server", objective: "2.4",
    prompt: "A coding agent has the built-in tools and a ticket server's MCP tool `get_ticket_state`, described only as “Gets state.” Asked “What state is ticket 804 in?”, the agent greps the repository's test fixtures and reports a state from a fixture file that is three months old. The live ticket server had the right answer. What is the most effective first fix?",
    options: [
      ["a", "Add a system prompt rule telling the agent never to search the repository when someone asks about a ticket.", "A rule patches one symptom; the tool still says nothing about what it's for."],
      ["b", "Remove Grep and Glob from the agent's tools so that the ticket tool is the only way left to answer.", "It breaks the code searches the agent needs to do its job."],
      ["c", "Merge every ticket tool into one `lookup_anything` tool that decides internally which backend each question needs.", "It hides what each call returns and changes the server's tool contract, when the real gap is one vague description."],
      ["d", "Expand the tool's description to say it returns a ticket's live state and is the tool for ticket questions.", "Descriptions are how the agent picks a tool; a clear one makes the MCP tool win over a fixture search."],
    ],
    correct: "d",
    explanation: "Tool descriptions are the main input to tool selection. When an agent prefers a built-in like Grep over a better MCP tool, make the MCP tool's description say what it returns and when to use it.",
  },
  {
    id: "repair-counter-q-anchor", concept: "patch", objective: "2.5",
    prompt: "An agent must change the retry count in the second of three code-generated blocks in `jobs/config.ts`. The blocks sit back to back and are identical line for line, so Edit fails: `old_string` matches three times. The only unique text in the file is a header 180 lines above them, so any `old_string` that matched once would have to copy most of the file. Only the second block should change. What should the agent do?",
    options: [
      ["a", "Run Edit again with the same old_string, since the file may have changed on disk after it was read.", "The same string still matches three times; retrying changes nothing."],
      ["b", "Run Edit with `replace_all` set to true, which changes all three blocks in one reliable call.", "It changes the first and third blocks too, which must stay as they are."],
      ["c", "Read the full file, then Write it back with only the second block's retry count changed.", "The guide's fallback: widen old_string first (the docs' remedy); when no practical unique anchor exists, Read the file and Write it back with the one change."],
      ["d", "Stop and ask a developer to make the change by hand, since Edit cannot make it safely.", "Over-escalation: the built-in tools can make the change."],
    ],
    correct: "c",
    explanation: "When Edit's old_string isn't unique, first widen it with surrounding text; when no practical unique anchor exists, fall back to Read plus Write.",
  },
];

/** The speakers' words for a day's ticket (the city's queue line). */
const lineFor = (r: Request) => r.look === "call" ? (r.kind === "job-change" && r.variant === 1 ? "Cancel it. I'm buying the new phone instead." : customers.find(({ name }) => name === r.customer)?.line ?? "Any news?")
  : r.look === "grant" ? "Can we give an assistant more tools?" : r.look === "step" ? "Triage is working on the intake fix." : "Where should this server's settings live?";

/** A day's variants: on the first day only the first look's easier ones; later any, with each look met before its look-alikes come. */
function variantPick(kind: Concept, number: number, roll: number): number {
  const allowed = number === 1 ? firstDay[kind] ?? [0]
    : Array.from({ length: variantCount[kind] }, (_, at) => at).filter((at) => number >= 3 || !(kind === "search" || kind === "patch") || at < 3)
      .filter((at) => number >= 2 || lookOf(kind, at) === "call");
  return allowed[Math.floor(roll * allowed.length) % allowed.length];
}

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, Request>[] {
  // Drawn without replacement: each customer and each job once in a day.
  const order = shuffle(customers.map((_, at) => at), random);
  const offset = Math.floor(random() * jobs.length);
  return picks.map(({ concept, returning }, index) => {
    const slot = order[index % order.length];
    const item = requestFor(concept, variantPick(concept, number, random()), slot);
    // The job follows the slot through `jobs`; shift it so the day's jobs differ from its customers' order.
    const j = jobs[(slot + offset) % jobs.length];
    const request = { ...item, job: j.job, part: j.part, partName: j.partName, repair: j.repair, status: j.status, voice: (index + offset) % 3 };
    return { id: `rc${number}-t${index + 1}`, concept, returning, kind: "single" as const,
      customer: request.look === "call" ? request.customer : request.look === "step" ? "Gail Turner" : "Sam Okafor", line: lineFor(request), items: [request] };
  });
}

export const content: ShiftContent<Concept, Request> = {
  concepts: ["lookup", "job-change", "reserve", "whole-server", "list-all", "shared", "experiment", "search", "patch"],
  unlockOrder: [["lookup", "job-change", "reserve"], ["whole-server", "list-all", "shared"], ["experiment", "search", "patch"]],
  easy: "lookup",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (name: string, kind: Concept, variant: number, slot: number, line?: string): DayCustomer<Request> => {
  const item = requestFor(kind, variant, slot);
  const named = item.look === "call" ? { ...item, customer: name } : item;
  return { name, line: line ?? lineFor(named), item: named };
};

/** A normal day: one of each kind, as the boards will meet it. */
function normal(): DayCustomer<Request>[] {
  serial = 0;
  return [
    customer("Maya Chen", "lookup", 0, 0),
    customer("Luis Romero", "job-change", 0, 1),
    customer("Marco Diaz", "reserve", 0, 2),
    customer("Gail Turner", "whole-server", 0, 3),
    customer("Hannah Brooks", "list-all", 0, 4),
    customer("Ana Ruiz", "shared", 0, 5),
    customer("Gail Turner", "experiment", 0, 6),
    customer("Gail Turner", "search", 1, 7),
    customer("Gail Turner", "patch", 0, 0),
  ];
}

/** New-phone launch day: the counter is full of people trading up, a second counter computer comes online, the intake
 *  form needs a fix. Only variants the boards decide on their own (no stage-1 look-alike whose answer is a slot). */
function big(): DayCustomer<Request>[] {
  serial = 100;
  const plan: [string, Concept, number, string?][] = [
    ["Maya Chen", "lookup", 0, "I want my old phone back before the new one's out."],
    ["Luis Romero", "job-change", 1],
    ["Hannah Brooks", "lookup", 1],
    ["Ana Ruiz", "shared", 0, "The second counter computer can't see the repair tracker."],
    ["Omar Haddad", "list-all", 0],
    ["Priscilla Nwosu", "job-change", 0],
    ["Marco Diaz", "lookup", 2],
    ["Marco Diaz", "reserve", 0],
    ["Ben Larsen", "lookup", 0],
    ["Gail Turner", "whole-server", 0, "Launch rush: can the counter check stock too?"],
    ["Keiko Mori", "job-change", 2],
    ["Gail Turner", "search", 0],
    ["Gail Turner", "list-all", 1],
    ["Ruth Calder", "lookup", 1],
    ["Gail Turner", "experiment", 1],
    ["Dmitri Volkov", "job-change", 1],
    ["Lena Fox", "reserve", 1, "Two back-glass jobs booked tomorrow. Hold the part for the first?"],
    ["Gail Turner", "patch", 0],
    ["Gail Turner", "lookup", 3],
    ["Gail Turner", "shared", 1, "I put my login in the shared file to get the parts server going. Fine?"],
    ["Clara Holm", "list-all", 0],
    ["Gail Turner", "job-change", 3],
    ["Gail Turner", "whole-server", 1, "Can triage get Bash for the rush? Curl's quicker."],
    ["Nora Quinn", "job-change", 0],
    ["Gail Turner", "search", 1],
    ["Gail Turner", "shared", 2],
    ["Felipe Ortiz", "lookup", 0],
    ["Gail Turner", "patch", 1],
  ];
  return plan.map(([name, kind, variant, line], index) => customer(name, kind, variant, index, line));
}

export const repairCounter: MissionPack<Concept, Request, Route, Concept> = {
  id: "repair-counter",
  missionId: "repair-shop-tools",
  replaces: ["repair-shop-tools"],
  track: "architect-foundations",
  place: "shop",
  building: "Sam's Repair Shop",
  room: "Service counter",
  title: "Give the repair shop the right tools",
  objectives: ["2.3", "2.4", "2.5"],
  // Gail explains calls and triage's steps; Sam explains requests and server settings, which name Gail.
  people: { brief: sam, summary: sam, why: (concept) => concept === "whole-server" || concept === "shared" || concept === "experiment" ? sam : gail, setup: sam, bigDay: gail },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (request) => ({ heading: request.who, lines: request.lines, quote: request.quote }),
  context: (ticket) => papers(ticket.items[0]),
  fieldTerms: [".mcp.json", "~/.claude.json"],
  copy: {
    person: "Request",
    routesLabel: "What the shop does",
    itemsLabel: "The call, tool or setting",
    howto: "Read who is about to do what, then answer the question about it.",
    done: "That's today's requests handled. More tomorrow, and the new phones land soon.",
    back: "Back to the service counter",
    first: "Our assistants hold more tools than their jobs need. Last week the front counter marked a repair done because a customer asked. You decide what each assistant gets, one request at a time.",
    clean: (mission) => `Mission ${mission}. Yesterday every assistant stayed inside its job. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost us ${minutes} minutes of follow-up. Some of those people are back.`,
    unlock: {
      "whole-server": "New today: people are asking to give the assistants more tools.",
      shared: "New today: Ana is setting up a second counter computer from a fresh copy of our code.",
      search: "New today: triage is fixing the intake form, so it's searching and changing code.",
    },
    closingClean: "Every assistant used only what its job needs, and every computer connected as itself.",
    closingSome: (minutes) => `Today's misses cost supervisors ${minutes} minutes of follow-up. Come back tomorrow to see if it stuck.`,
    stakeLabel: "Cracked phones",
  },
  rules: {
    intro: "You've decided each request by hand. On launch day nobody is at the counter computer, so each assistant works from its board: its tool list, the only tools it has.",
    kinds: [
      { id: "lookup", label: "A call inside the assistant's job", detail: "a status or stock check for the job in hand", sample: requestFor("lookup", 0, 0) },
      { id: "job-change", label: "A tool outside the assistant's job", detail: "changing a job, or holding a part from the counter", sample: requestFor("job-change", 0, 1) },
      { id: "reserve", label: "A write that is the assistant's job", detail: "the parts desk holding a part for a booked repair", sample: requestFor("reserve", 0, 2) },
      { id: "whole-server", label: "A whole server or Bash for one need", detail: "a request for the whole parts server, the whole tracker or Bash", sample: requestFor("whole-server", 0, 3) },
      { id: "list-all", label: "Every customer's jobs for one question", detail: "about to call list_jobs to find one job", sample: requestFor("list-all", 0, 4) },
      { id: "shared", label: "A server the whole shop needs", detail: "missing on a fresh copy of the code, or a secret written in .mcp.json", sample: requestFor("shared", 0, 5) },
      { id: "experiment", label: "Someone's own server", detail: "a half-built server on one laptop", sample: requestFor("experiment", 0, 6) },
      { id: "search", label: "Finding code by what it says, or files by name", detail: "triage about to search with Glob, Grep or a shell grep", sample: requestFor("search", 0, 7) },
      { id: "patch", label: "Changing a file, or making one", detail: "triage about to Write, Edit or sed", sample: requestFor("patch", 0, 0) },
    ],
    kindOf: (request) => request.kind,
    fieldTerms: [".mcp.json"],
  },
  day: {
    name: "New-phone launch day",
    kind: "Rush",
    brief: "New phones went on sale this morning: 28 requests before close, and nobody answers by hand today.",
    limits: { staffMinutes: 25, spendCents: 160 },
    routeMinutes: { deny: 2, share: 3 },
    personCents: 4,
    routeCents: { run: 1, builtin: 2 },
    handoffRoutes: ["deny"],
    stakeGoal: "No assistant uses a tool outside its job",
    exposedGoal: "No customer's records reach an assistant that doesn't need them",
    normal,
    big,
    held: "Launch day closed with every assistant inside its job, every computer connected as itself, and the intake fix in one line. These boards stay up.",
    missed: "We didn't hold it. Each problem below names the board or server that sent it the wrong way.",
    replacedName: "The old setup",
  },
  scene: { stake: "phone-bench", shape: "crib" },
  guide: {
    hand: {
      name: "At the counter",
      goal: "Every assistant has only what its job needs, and every computer connects as itself.",
      talk: [
        { line: "Three Claude assistants work here. The front counter answers customers, the parts desk holds parts, and triage fixes small bugs in our code, alone, overnight.", reply: "What goes wrong?" },
        { line: "They hold too much. The counter can change a repair, triage can run any command, and the tracker's settings live on Gail's laptop only.", reply: "What do I do?" },
        { line: "When an assistant is about to use a tool, or someone changes a server setting, you decide. Each board behind me is one assistant's tool list: all it has.", reply: "Open the counter" },
      ],
      steps: [
        "Read who is about to do what.",
        "Answer the question in the box.",
        "Watch the boards and the repair bench.",
      ],
    },
    setup: {
      name: "Hang the boards",
      goal: "Hang each assistant's tool list and place each server's settings, then run a normal day with every request handled inside its job.",
      talk: [
        { line: "On launch day nobody's at the counter computer. Each assistant works with what hangs on its own board, and nothing else.", reply: "So the boards are the rules?" },
        { line: "That's it. One board per page, from what you saw at the counter, then where each server's settings live. Then we open for a normal day.", reply: "Show me the boards" },
      ],
      steps: [
        "On each board page, tap a tool to hang it or take it off.",
        "On each server page, choose where its settings live.",
        "Open for a normal day. A problem names the page to change.",
      ],
    },
    bigDay: {
      name: "New-phone launch day",
      goal: "Run launch day on your boards, meet every goal and pass Sam's audit at close.",
      talk: [
        { line: "New phones went on sale this morning: 28 requests before close, with status checks, cancellations, parts holds, a second counter computer and an intake fix.", reply: "And they work from my boards?" },
        { line: "Every one of them. Nobody answers by hand today. At close Sam walks the wall and checks every board for tools no job needs.", reply: "Open the doors" },
      ],
      steps: [
        "Guess how the old setup would do on the same day.",
        "Open the doors and watch the boards and the repair bench.",
        "If a goal is missed, change the board it names and run the day again.",
      ],
    },
  },
};
