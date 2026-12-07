// Northline's handover as a binder, not a line of people. Stage 1 is Priya's last afternoon: the incident is live, a red
// ten-minute clock hangs in the room, and each thing that lands on the handover desk takes one move. The three incident
// kinds (the alarm, residents at the door, refused saves) cost minutes on that clock; the other eight (Devon's packet,
// the Claude helpers' reports, the stopped import, W-19's instructions, the review steps, the reviewers' reports, the
// unattended test run, who owns Claude's changes) are judged by what Devon is left to work out alone. Stage 2 is the
// binder itself: one page per kind, each page one of three moves written down for the next shift. The binder amounts to
// the per-kind rules. Stage 3 is Devon's night: he works r23 from the binder alone, turning to the page for each event.
// Judgements and the words on screen come from the handover-binder pack; this file maps pages to its routes, reads the
// clock, and works out what the room shows. Pure logic; scripts/check-binder.cjs runs it.
import { handoverBinder as pack, eventFor, minutesOf, onClock } from "./packs/handover-binder";
import type { Concept, Event, Incident, Route, Voice } from "./packs/handover-binder";
import { rulesComplete, runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";

const anyPack = pack as unknown as AnyPack;

/** The incident clock: residents must reach a person, and the cause must be found, inside this many minutes. */
export const clockLimit = 10;

/** One line a page can say, in the binder's own words: what it tells Devon to do, what that does, and (on the incident
 *  clock's pages only) the minutes it takes. */
export type PageMove = { route: Route; page: string; detail: string; minutes: number | null };
export type Page = {
  kind: Concept;
  title: string;
  /** The index tab's colour in the room. */
  tab: string;
  /** When Devon turns to it, as Priya says it ("Devon opens this page when …"). */
  when: string;
  /** What it is called in the room and in the exam's words. */
  room: string;
  /** Pointer back to the afternoon (never the move to write). */
  hint: string;
  moves: readonly PageMove[];
};

/** The binder's pages, in the pack's order. Each page offers the three moves its kind's afternoon items offer, in plain
 *  words without the afternoon's names; the order on screen is shuffled by the desk. */
export const pages: readonly Page[] = [
  { kind: "alert", title: "First contact", tab: "#d33b2c", when: "an alarm goes off and nobody is in charge", room: "the escalation path",
    hint: "Think back to the alarm: who was in charge one minute after each of these?", moves: [
      { route: "person", page: "Page the engineer on call", detail: "The pager rings one named person", minutes: 1 },
      { route: "announce", page: "Post it on the status dashboard", detail: "Everyone who looks sees it", minutes: 5 },
      { route: "redo", page: "Roll back to the last release", detail: "The old release goes back in", minutes: 6 },
    ] },
  { kind: "stranded", title: "Residents' path", tab: "#ef8a1f", when: "residents can't save anything and are waiting at the door", room: "the fallback route",
    hint: "Remember the door at minute 10: who had reached a person?", moves: [
      { route: "person", page: "Staff take requests by hand", detail: "A person writes each one down", minutes: 3 },
      { route: "pile", page: "Hold requests until saving works", detail: "Each try is kept and saved later", minutes: 2 },
      { route: "announce", page: "Send an auto-reply", detail: "Each resident hears we know", minutes: 1 },
    ] },
  { kind: "denied", title: "Finding the cause", tab: "#d9a512", when: "reading works but every save is refused after an update", room: "root cause, from the activity record",
    hint: "Remember the refused saves: did the agent ask for anything different?", moves: [
      { route: "trace", page: "Compare the agent's account before and after", detail: "What its tools may write, in each release", minutes: 2 },
      { route: "redo", page: "Undo the update's instruction line", detail: "Put the old line back and watch", minutes: 2 },
      { route: "announce", page: "Turn the logs up to full detail", detail: "Record every refused save in full", minutes: 2 },
    ] },
  { kind: "packet", title: "The packet", tab: "#3d9a50", when: "the next shift needs something to work from", room: "the operational handoff",
    hint: "Could the next shift check a change before it ships, with nobody to ask?", moves: [
      { route: "pin", page: "Release, replay, tests and on-call", detail: "What's running, one failure to replay, the checked requests, who to call", minutes: null },
      { route: "trace", page: "Release, replay file and the pager", detail: "What's running, one failure to replay, who's on call", minutes: null },
      { route: "announce", page: "The screenshots and a write-up", detail: "What the afternoon looked like", minutes: null },
    ] },
  { kind: "evidence", title: "Helpers' reports", tab: "#1d9a95", when: "the Claude helpers report back and a source was down", room: "subagent output",
    hint: "Would the reader still see what nobody read?", moves: [
      { route: "trace", page: "Each finding with where it came from", detail: "Plus a line for anything not read", minutes: null },
      { route: "announce", page: "Each finding with how sure the helper is", detail: "The helper's own score beside it", minutes: null },
      { route: "defer", page: "One summary the helpers agree on", detail: "A single line for the packet", minutes: null },
    ] },
  { kind: "import", title: "Restarting the import", tab: "#2f6fd0", when: "one stage of the import finished and the next stopped half-written", room: "checkpoint and resume",
    hint: "What happened to the half-written rows under each of these?", moves: [
      { route: "pin", page: "Clear the failed stage's partial rows, then resume", detail: "That stage runs again from clean", minutes: null },
      { route: "redo", page: "Start the import again from the top", detail: "Every stage runs again", minutes: null },
      { route: "pile", page: "Pick up again at the failed stage", detail: "Carry on over the rows already there", minutes: null },
    ] },
  { kind: "prompt", title: "The agent's instructions", tab: "#8a6d1f", when: "the agent's answers to one question come out all over the place", room: "revising the system prompt",
    hint: "Remember the bin-day answers: what did the instruction line never say?", moves: [
      { route: "pin", page: "Say what every answer must include", detail: "What it holds, and how long it can be", minutes: null },
      { route: "defer", page: "Ask the agent to be more consistent", detail: "One more sentence in the line", minutes: null },
      { route: "pile", page: "One fixed answer for every question", detail: "The same template, word for word", minutes: null },
    ] },
  { kind: "procedure", title: "Where procedures live", tab: "#7a4cc2", when: "a team in another repo needs the review steps", room: "a plugin from a marketplace",
    hint: "How many copies of the steps does each of these leave to keep in step?", moves: [
      { route: "pin", page: "One package every repo installs", detail: "A Claude Code plugin from the team's catalogue", minutes: null },
      { route: "redo", page: "A copy of the Skill in each repo", detail: "Each repo keeps its own SKILL.md", minutes: null },
      { route: "announce", page: "A link to the wiki page", detail: "Reviewers paste the steps in", minutes: null },
    ] },
  { kind: "findings", title: "Sorting findings", tab: "#cf4a8e", when: "several reports come in and some may be the same bug", room: "one finding per defect",
    hint: "Remember two reports in different words, pointing at different lines. One bug or two?", moves: [
      { route: "trace", page: "Same API call, same input that breaks it", detail: "Group by call and input file", minutes: null },
      { route: "defer", page: "Titles that say the same thing", detail: "Group by what each report says", minutes: null },
      { route: "pin", page: "The same file and line of code", detail: "Group by where the code fails", minutes: null },
    ] },
  { kind: "config", title: "Unattended runs", tab: "#3c6e71", when: "Claude Code runs a job at night with nobody watching", room: "headless permission modes",
    hint: "Remember the 02:00 run: who was there to approve anything, and what else sat on that server?", moves: [
      { route: "pin", page: "Don't ask; allow only the job's own command", detail: "dontAsk, plus one allow rule", minutes: null },
      { route: "pile", page: "Skip every permission check", detail: "bypassPermissions for the run", minutes: null },
      { route: "defer", page: "Leave the permission mode as it comes", detail: "No permission flags in the job", minutes: null },
    ] },
  { kind: "accountability", title: "Who owns Claude's changes", tab: "#5b6b8c", when: "changes Claude wrote are ready to merge", room: "a human owner for AI code",
    hint: "When a change broke at night, who could say what it did?", moves: [
      { route: "person", page: "A named person reads and approves each one", detail: "Their name on the merge", minutes: null },
      { route: "defer", page: "Let the Claude reviewer approve them", detail: "An AI review on every change", minutes: null },
      { route: "announce", page: "Tag each change as written by Claude", detail: "A label anyone can see", minutes: null },
    ] },
];

export const pageIndex = (kind: Concept) => pages.findIndex((page) => page.kind === kind);
export const pageOf = (kind: Concept) => pages[pageIndex(kind)];

/** What one move does to the incident clock: the minutes it takes, and whether the matter is settled when they're up.
 *  Only the incident kinds are on the clock; for any other kind there is no reading. */
export function clockOf(event: Event, route: string): { minutes: number; settled: boolean } | null {
  if (!onClock(event)) return null;
  return { minutes: Math.min(clockLimit, minutesOf(event, route)), settled: pack.consequence(event, route as Route).correct };
}

// ---- The binder: one page per kind, which is the per-kind rules ------------------------------------------------------

export type Binder = Partial<Record<Concept, Route>>;
export const emptyBinder = (): Binder => ({});
/** The binder as the mission's saved rules (it already is one: page → move). */
export const binderRules = (binder: Binder): Record<string, string> => Object.fromEntries(pages.flatMap(({ kind }) => binder[kind] ? [[kind, binder[kind]!]] : []));
/** Saved rules back into a binder. A page whose saved move it no longer offers (an older binder's "email the team",
 *  "restart the workers" …) loads blank, so it is written again; a page added since loads blank too. */
export function rulesToBinder(rules: Record<string, string | undefined> | undefined): Binder {
  const binder: Binder = {};
  for (const page of pages) {
    const stored = rules?.[page.kind];
    if (stored && page.moves.some(({ route }) => route === stored)) binder[page.kind] = stored as Route;
  }
  return binder;
}
export const binderWritten = (binder: Binder) => pages.every(({ kind }) => !!binder[kind]);
export const binderComplete = (rules: Record<string, string> | undefined) => rulesComplete(anyPack, rules) && binderWritten(rulesToBinder(rules));
/** The line a page says, in the binder's words. */
export const pageLine = (kind: Concept, route: Route | undefined) => route ? pageOf(kind).moves.find((move) => move.route === route)?.page ?? null : null;

/** The old handoff written as a binder (the dashboard, an auto-reply, undo the instruction line; screenshots, scores,
 *  start from the top, "be consistent", a wiki link, one bug per title, no permission checks at night, the Claude
 *  reviewer's approval). */
export const oldBinder = (): Binder => Object.fromEntries(pages.map(({ kind }) => [kind, pack.replacedRoute(eventFor(kind, 0))])) as Binder;

/** Devon works a day from the binder: every event goes the way its page says. */
export const playBinder = (binder: Binder, customers: readonly DayCustomer<Event>[], limits?: { staffMinutes: number; spendCents: number }) =>
  runDay(anyPack, binderRules(binder), customers, limits) as DayResult<Event>;
export const normalEvening = () => pack.day.normal();
export const devonsNight = () => pack.day.big();

/** The first ten minutes as the binder would run them: page, residents' route, the cause. Each is the minute it landed,
 *  or null when the page's move never settles it inside ten. The sound binder gives 1, 4 and 6. */
export function firstTenMinutes(binder: Binder, incident: Incident) {
  let clock = 0;
  const at = (kind: Concept) => {
    const route = binder[kind];
    if (!route) return null;
    const reading = clockOf(eventFor(kind, 0, incident), route)!;
    clock += reading.minutes;
    return reading.settled && clock <= clockLimit ? clock : null;
  };
  const owner = at("alert");
  const person = at("stranded");
  const cause = at("denied");
  return { owner, person, cause, total: clock };
}

// ---- What the room shows ---------------------------------------------------------------------------------------------

export type TabState = "blank" | "written" | "good" | "bad";
export type ResidentsState = "waiting" | "served" | "stranded";
/** The physical state of the handover room that moves leave behind. */
export type DeskState = {
  /** The beacon on the clock flashes while nobody is in charge of the incident. */
  alarm: boolean;
  /** The pager buzzed for the latest move. */
  paged: boolean;
  /** The STAFFED QUEUE sign over the residents' door is lit. */
  queueOpen: boolean;
  residents: { count: number; state: ResidentsState };
  /** The Claude agent cabinet's lamp: saves still refused, the cause found, someone chasing the wrong one, or a rollback
   *  under way (amber, then red again once the old release can't read the changed records). */
  cause: "open" | "found" | "chasing" | "rollback";
  /** The agent's five answer lamps: as they came, all giving what they should, or still wrong. */
  answers: "mixed" | "good" | "bad";
  /** The import tray: half-written rows, a clean resume, rows written twice. */
  rows: "half" | "clean" | "doubled";
  /** Tickets on the findings spike, and whether one too many (or one merged) went up. */
  findings: { tickets: number; extra: boolean };
  /** The build server's lamp for the unattended run: idle, the run went through, it stopped (refused), or it ran with
   *  every check off beside the deploy key. */
  server: "idle" | "ran" | "refused" | "open";
  /** The sign-off tray of Claude's changes: waiting, each with a named reader, or merged with nobody's. */
  merges: "waiting" | "owned" | "unowned";
};
export type BinderScene = DeskState & {
  /** A new token replays the latest moment: the clock sweeps, the binder flips, people move. */
  token: number;
  mode: "afternoon" | "writing" | "evening" | "night";
  worker: string;
  /** The incident clock for the latest move (incident kinds only). */
  clock: { minutes: number; settled: boolean } | null;
  tabs: readonly TabState[];
  /** The kind being worked: the item on the desk, or the one whose result is being read. Where people go. */
  kind: Concept | null;
  /** Who raised it (Priya and Devon walk to it when it's theirs). */
  voice: Voice | null;
  /** A result is being read (or, on a run, the step was played): whether the move was right. */
  right: boolean | null;
  /** The page turned to, and what it says. */
  open: number | null;
  line: string | null;
  /** Devon is working from the binder (from 18:00); Priya has gone. */
  devon: boolean;
};

export const startingDesk = (): DeskState => ({
  alarm: true, paged: false, queueOpen: false, residents: { count: 0, state: "waiting" }, cause: "open", answers: "mixed", rows: "half",
  findings: { tickets: 0, extra: false }, server: "idle", merges: "waiting",
});

/** An event arrives: residents gather at the door. */
export function arrive(state: DeskState, event: Event): DeskState {
  return event.kind === "stranded" ? { ...state, paged: false, residents: { count: event.residents?.count ?? 3, state: "waiting" }, queueOpen: false } : { ...state, paged: false };
}

/** What one move leaves in the room. */
export function afterMove(state: DeskState, event: Event, route: string): DeskState {
  const outcome = pack.consequence(event, route as Route);
  const correct = outcome.correct;
  const next = { ...state, paged: false };
  switch (event.kind) {
    case "alert":
      if (correct && route === "person") return { ...next, alarm: false, paged: true };
      if (correct) return { ...next, alarm: false, cause: "found" };
      // Someone was already in charge on a counter (the alarm is off), so a wrong move there only loses time.
      return { ...next, alarm: event.twist === "owned" ? false : route !== "person", paged: route === "person", cause: route === "redo" ? "rollback" : next.cause };
    // Staff at the door light the queue even when the agent could have answered; only a move that leaves residents with
    // nobody (the pack's stake) leaves them at the door.
    case "stranded": return { ...next, queueOpen: route === "person", residents: { count: event.residents?.count ?? 3, state: outcome.stake ? "stranded" : "served" } };
    case "denied": return { ...next, cause: correct ? "found" : "chasing" };
    case "import": return { ...next, rows: correct ? "clean" : route === "redo" || route === "pile" ? "doubled" : "half" };
    case "prompt": return { ...next, answers: correct ? "good" : "bad" };
    case "findings": {
      const reports = event.twist === "two-failures" ? 2 : event.incident.reports.length;
      const defects = event.twist === "two-failures" ? 2 : new Set(event.incident.reports.map(({ contract }) => contract)).size;
      // A wrong sort puts up one ticket too many, or (where two failures were merged) one too few; the last is red.
      return { ...next, findings: correct ? { tickets: defects, extra: false } : { tickets: event.twist === "two-failures" ? 1 : reports, extra: true } };
    }
    case "config": return { ...next, server: correct ? "ran" : route === "pile" ? "open" : "refused" };
    case "accountability": return { ...next, merges: correct ? "owned" : "unowned" };
    default: return next;
  }
}

/** The tabs after some moves: a page is good while every move it covered was right, bad once one wasn't. */
export function tabsAfter(moves: readonly { kind: Concept; correct: boolean }[], written?: Binder): TabState[] {
  return pages.map(({ kind }) => {
    const mine = moves.filter((move) => move.kind === kind);
    if (mine.some(({ correct }) => !correct)) return "bad";
    if (mine.length) return "good";
    return written?.[kind] ? "written" : "blank";
  });
}

/** A day Devon works, played to `steps`, as the room's scene. */
export function sceneOfDay(steps: readonly DayStep<Event>[], binder: Binder, mode: "evening" | "night", incident: Incident): BinderScene {
  let desk: DeskState = startingDesk();
  for (const step of steps) {
    const action = step.actions[0];
    desk = afterMove(arrive(desk, action.item as Event), action.item as Event, action.route);
  }
  const last = steps.at(-1);
  const event = last?.actions[0].item as Event | undefined;
  const moves = steps.map((step) => ({ kind: (step.actions[0].item as Event).kind, correct: step.correct }));
  return {
    ...desk, token: steps.length, mode, worker: incident.worker, devon: true,
    clock: event && last ? clockOf(event, last.actions[0].route) : null,
    tabs: tabsAfter(moves, binder),
    kind: event?.kind ?? null, voice: null, right: last ? last.correct : null,
    open: event ? pageIndex(event.kind) : null,
    line: event ? pageLine(event.kind, binder[event.kind]) : null,
  };
}

export type { Concept, Event, Incident, Route, Voice };
