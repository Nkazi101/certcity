// Northline Systems · "Review the order-system migration" (CCAR-F 1.6 decompose complex work, 1.7 resume or branch a
// session, 3.4 decide when to plan, 3.5 refine changes through feedback, 5.4 manage long codebase investigations).
// Northline's engineers migrate the order system with Claude Code. Each task that reaches the wall is one item: someone
// says what Claude is about to do, and the learner decides how it goes on, from three answers that fit that kind of task
// (answerSet). Stage 2 writes those decisions as a runbook; the big day is the overnight cutover.
// Brief: research/mission-briefs/migration-review.md. Facts checked against code.claude.com (sessions, worktrees,
// sub-agents, context-window, permission-modes, cli-reference) on 2026-11-29.
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "one-liner" | "sweeping" | "too-broad" | "dead-session" | "alternative" | "stale-session" | "context-full" | "wide-search" | "vague-feedback";
/**
 * The pack's routes. Seven ids (the kit allows at most seven); each kind offers three of them, labelled for that kind
 * (answerSet). Where a kind's answer is a different mechanism from the id's usual one, `Answer.beat` names it: on
 * sessions `direct` is "start a new session from a summary", on a second idea `split` is "a copy in the same folder", and
 * the long-trace and big-reading kinds share one set (findingsSet): `direct` is "compact now", and `offload` (the key on
 * both) is the notes file for findings and a helper Claude (a subagent) for a big search.
 */
export type Route = "direct" | "plan" | "split" | "resume" | "fork" | "offload" | "refine";
/** What a move actually is, for the room's beat, the wall's bar and the results. */
export type Beat = "direct" | "plan" | "split" | "resume" | "fork" | "fork-shared" | "fresh" | "compact" | "rename" | "notes" | "subagent" | "refine";

/** One task or moment from the migration, as it reaches the wall. */
export type Task = {
  id: string;
  kind: Concept;
  title: string;
  /** What the person at the wall says: who is about to do what (Claude is about to…). Never the answer. */
  say: string;
  /** The old panel's line (and the stage-3 customer line). */
  line: string;
  /** The one large thing in the box (default: the title). */
  headline?: string;
  /** At most two facts under it. */
  facts: readonly (readonly [string, string])[];
  /** The files or area the task touches. */
  where?: string;
  /** The saved Claude Code session the task belongs to. */
  session?: string;
  /** What's known about it, on the old panel's card. */
  known: string;
  /** A reviewer's comment, when the task is one. */
  comment?: string;
  papers: readonly ContextPaper[];
  /** People who must not be the one saying it (the line or facts name them). */
  avoid?: readonly string[];
  /** This variant's own result for the right move, and for misses, where the kind's default wouldn't fit it. */
  done?: string;
  misses?: Partial<Record<Route, string>>;
  /** This variant's own wording of its kind's answers (label, detail), so a right answer is never one memorised string. */
  answers?: Partial<Record<Route, readonly [string, string]>>;
  /**
   * A counter-variant: the facts make a different answer of the same three right (a huge change that is one repeated
   * pattern, a second idea that edits nothing, a comment that already names the failing input). The kind's usual key is
   * then a miss, so the answer set alone never decides it.
   */
  key?: Route;
  /** The runbook line a counter-variant falls under (the line whose answer is its key). Counter-variants only come by hand. */
  ruleKind?: Concept;
  /** This variant's own hints, rule and miss notes, where the kind's would talk about facts it doesn't have. */
  hints?: readonly string[];
  rule?: string;
  why?: Partial<Record<Route, string>>;
  /** What reaches the wall once this is worked right (the next piece, if any). */
  next?: Task;
};

const priya: Speaker = { name: "Priya Shah", role: "Engineering lead" };
const omar: Speaker = { name: "Omar Wells", role: "Release engineer" };

export const routes = [
  { id: "direct", label: "Make the change now", hint: "Claude edits it straight away, no plan" },
  { id: "plan", label: "Look first, then decide", hint: "Claude reads and proposes; nothing changes until you approve" },
  { id: "split", label: "Do it in stages", hint: "The shared piece first, then each stage, then a check they fit" },
  { id: "resume", label: "Pick the session back up", hint: "Carry on in the same session, with its history" },
  { id: "fork", label: "Work in a copy of the session", hint: "Start from its history; the original stays as it was" },
  { id: "offload", label: "Move it out of the conversation", hint: "Findings into a file, or the reading to a helper Claude" },
  { id: "refine", label: "Send back something to test", hint: "The failing input and the result expected, as a test" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

export type Answer = { route: Route; label: string; detail: string; minutes: number; beat: Beat };
const answer = (route: Route, beat: Beat, label: string, detail: string, minutes: number): Answer => ({ route, beat, label, detail, minutes });

/** The change family: a small known change, or one whose users aren't all known. */
const changeSet = [
  answer("direct", "direct", "Make the change now", "Claude edits it straight away", 5),
  answer("plan", "plan", "Look first, then decide", "Reads and proposes, no edits", 20),
  answer("split", "split", "Do it in stages", "Shared piece first, checked together", 15),
] as const;
/** Picking a saved session up: it stopped, or the code moved under it. The copy with its own files is the second idea's
 *  right answer too, so "own files" never marks the key across the session tasks. */
const sessionSet = [
  answer("resume", "resume", "Pick the saved session back up", "Same chat and findings", 5),
  answer("fork", "fork", "A copy of the session, own files", "History and files copied", 10),
  answer("direct", "fresh", "Start a new session", "From a written summary", 10),
] as const;
/** Long traces and big reading (5.4) share one set, so the answers never say which of the two a task is: findings that
 *  must outlast the session go in a file, reading too big for it goes to a helper Claude, and a focused compact is the
 *  real practice that fits neither here. The route ids differ by kind (offload is always the key, as saved runbooks have it). */
const findingsSet = (helper: Route, file: Route) => [
  answer("direct", "compact", "Compact now, naming what to keep", "Keeps what you name, once", 5),
  answer(file, "notes", "Write the findings to a file", "Under headings, saved on disk", 10),
  answer(helper, "subagent", "Give it to a helper Claude", "Own context, returns the answer", 10),
] as const;

/** The three answers each kind offers, by hand and on the runbook (one source for the desk, stage 2 and check-night). */
export const answerSet: Record<Concept, readonly Answer[]> = {
  "one-liner": changeSet,
  sweeping: changeSet,
  "too-broad": [
    answer("direct", "direct", "Make the change now", "Claude edits it all now", 5),
    answer("plan", "plan", "Plan it as one change", "One plan, one big change", 20),
    answer("split", "split", "Plan it in stages", "Shared piece first, then a fit check", 15),
  ],
  "dead-session": sessionSet,
  "stale-session": sessionSet,
  alternative: [
    answer("resume", "resume", "Carry on in the saved session", "The new idea joins it", 5),
    answer("split", "fork-shared", "A copy of the session, same files", "History copied, same folder", 10),
    answer("fork", "fork", "A copy of the session, own files", "History and files copied", 10),
  ],
  "context-full": findingsSet("fork", "offload"),
  "wide-search": findingsSet("offload", "split"),
  "vague-feedback": [
    answer("direct", "direct", "The reviewer's comment, as written", "Claude works out what it means", 5),
    answer("plan", "plan", "A rewrite plan, first", "Each change seen before it's made", 20),
    answer("refine", "refine", "Failing inputs, expected results", "Tests Claude reruns until they pass", 15),
  ],
};
/** The answer a kind offers for a route (undefined for a route that kind doesn't offer). */
export const answerFor = (kind: Concept, route: string) => answerSet[kind].find((entry) => entry.route === route);
/** The three answers as this task words them (its variant's own wording where it has one; the minutes never change). */
export const answersOf = (task: Task): readonly Answer[] => answerSet[task.kind].map((entry) => {
  const own = task.answers?.[entry.route];
  return own ? { ...entry, label: own[0], detail: own[1] } : entry;
});
/** What a move on this task is. */
export const beatOf = (task: Task, route: string): Beat => answerFor(task.kind, route)?.beat ?? (route === "offload" ? "notes" : route as Beat);

const conceptNotes: ShiftContent<Concept, Task>["conceptNotes"] = {
  "one-liner": {
    title: "A small, known change",
    note: "The label fix touches no code and everyone knows what it should say. Make it straight away, as its own small commit; planning it only adds a wait. The exam calls this direct execution.",
    examTerm: "Direct execution for a well-scoped change", objective: "3.4",
  },
  sweeping: {
    title: "A change nobody has fully mapped",
    note: "The shared reference cleaner has at least one user we didn't know about last week. In plan mode Claude reads, searches and proposes without editing until you approve, so the map gets drawn before anything changes. That's plan mode: Shift+Tab, `/plan`, or `claude --permission-mode plan`.",
    examTerm: "Plan mode for large or ambiguous changes", objective: "3.4",
  },
  "too-broad": {
    title: "A change that's known but huge",
    note: "Everything that uses the reference cleaner is already found, so the problem is size, not the unknown. One pass over 60 different files thins Claude's attention: it gets the early files right, misses breaks mid-way, and can contradict itself between files. Plan it in stages along what depends on what: the shared cleaner first, tested through every place that uses it, then each part, then a pass that checks they fit. Two situations differ: if every file gets the same small change, agree the pattern once and apply it; if nobody knows how the parts depend yet, map them first and let the plan change as you learn. The exam calls this task decomposition.",
    examTerm: "Task decomposition by dependency", objective: "1.6",
  },
  "dead-session": {
    title: "A session that stopped",
    note: "The session died, but its saved history is fine and the code hasn't moved. Pick it back up by name and it carries on with everything it checked, as long as that's still true. Tell it if a file changed. A new session starts from nothing.",
    examTerm: "Resume a named session (--resume)", objective: "1.7",
  },
  alternative: {
    title: "A second idea from a trusted session",
    note: "Picking a session up adds to it. A copy (a fork: `claude --resume <name> --fork-session`, or `/branch` inside a session) starts a new session from the same history and leaves the original as it was. Two terminals that pick up the same session both write to one transcript, and messages from one can go missing. But a fork copies the conversation, not the files: two copies in one folder edit the same file. When both ideas will edit code, give each its own git worktree at the same commit. When they are compared on paper and nothing edits a file, the copy of the session is enough.",
    examTerm: "Fork a session to explore alternatives from a shared baseline", objective: "1.7",
  },
  "stale-session": {
    title: "A session whose files have changed",
    note: "The session's history is still there, but most of the files it read have been rewritten since, and picking it up brings those old reads back. Start a new session from a written summary of what's still true, and list the changed files to check again. If only a file or two changed, pick it up and tell it which ones.",
    examTerm: "Start fresh with a summary when earlier results are stale", objective: "1.7",
  },
  "context-full": {
    title: "Findings that must outlast the session",
    note: "A long session gets squeezed into a summary when it fills up (compaction), and details can drop out of it each time. A focused `/compact` keeps more, once. Picking the session up later brings back the latest summary, not everything before it. What must survive hours of work and a handover goes in a file: checked, ruled out, still open. The exam calls this a scratchpad file.",
    examTerm: "Scratchpad file that survives /compact", objective: "5.4",
  },
  "wide-search": {
    title: "A search that would bury the session",
    note: "Reading hundreds of files in the main session buries the plan it's following. A helper Claude (a subagent) reads in its own context and brings back only what's wanted. It starts without this conversation's history: Claude's hand-off message is all it knows of the task, so put the exact scope there. A copy of the session (`--fork-session`) is not a subagent: it starts just as full.",
    examTerm: "Hand verbose searches to a subagent", objective: "5.4",
  },
  "vague-feedback": {
    title: "Review feedback with nothing to test",
    note: "“Make it more robust” gives Claude nothing to aim at. Send back the input that fails and the result you expect, or a failing test, and iterate until it passes. A comment that already names the failing input and the result expected is that test: send it on as written.",
    examTerm: "Test-driven iterative refinement", objective: "3.5",
  },
};

// ---- The work on the wall --------------------------------------------------------------------------------------------

const contract: ContextPaper = { title: "Contract · normalizeRef (the shared reference cleaner)", tag: "contract", trusted: true,
  text: "null: the supplier sent no reference → absent. \"\": the field arrived blank, which the ledger forbids → invalid. Any other string → trimmed and upper-cased (\" nl-0042 \" → NL-0042). Same for every place that uses it." };
const trace: ContextPaper = { title: "Where it's used", tag: "traced", trusted: true,
  text: "Found so far: importOrders and nightReconcile (which writes to a second ledger). Not yet opened: reconcile/ledgerSync.ts, billing/exportRefs.ts, api/orderLookup.ts." };
const bugs: ContextPaper = { title: "Bug reports", tag: "bugs",
  text: "1. The nightly import crashed on an order with no reference (null).\n2. A blank reference (\"\") was written to the ledger as if it were real." };
const saved = (session: string, text: string): ContextPaper => ({ title: `The saved session · ${session}`, tag: "session", trusted: true, text });
const notesFile = (file: string, text: string): ContextPaper => ({ title: `Notes file · ${file}`, tag: "notes", text });

/** The first stage of a staged change: a well-scoped piece of a plan everyone agreed, so it is made straight away (3.4). */
type Stage = Omit<Task, "id" | "kind" | "next" | "key" | "ruleKind" | "hints" | "rule">;
type Variant = Omit<Task, "id" | "kind" | "next"> & { stage?: Stage };

const variants: Record<Concept, readonly Variant[]> = {
  "one-liner": [
    { title: "Change the order label from “Ref” to “Order ref”", where: "src/labels.ts, one line", known: "Text only. No code reads it.",
      say: "Claude's about to change the order label from “Ref” to “Order ref”. Support asked for it.",
      line: "Small one: the label text. Support asked for it.", facts: [["Touches", "src/labels.ts, one line"], ["What we know", "Text only. No code reads it."]], papers: [] },
    { title: "Fix the typo in the cutover checklist", where: "docs/cutover.md, line 12", known: "“recieved” → “received”. Only people read it.",
      say: "Claude's about to fix a typo in the cutover checklist everyone's reading tonight.",
      line: "There's a typo in the checklist everyone's reading tonight.", facts: [["Touches", "docs/cutover.md, line 12"], ["What we know", "“recieved” → “received”. Only people read it."]], papers: [],
      answers: { direct: ["Just fix it", "One edit, straight away"] } },
    { title: "Turn the import log up to info for the night", where: "config/import.yaml, one value", known: "One setting, agreed with the release engineer. Easy to flip back.",
      say: "Claude's about to turn the import's logging up for tonight. It's one value.",
      line: "More logging from the import tonight. It's one value.", facts: [["Touches", "config/import.yaml, one value"], ["What we know", "Agreed with the release engineer. Easy to flip back."]], papers: [],
      answers: { direct: ["Change that setting right away", "Claude edits it straight away"] } },
    { title: "Rename the “Lookup” button to “Find order”", where: "web/OrderSearch.tsx, one string", known: "Display text only. No test or code depends on it.",
      say: "Claude's about to plan the rename of the “Lookup” button to “Find order”.",
      line: "Support asked for a clearer button name. Just the words.", facts: [["Touches", "web/OrderSearch.tsx, one string"], ["What we know", "Display text only. No test or code depends on it."]], papers: [] },
  ],
  sweeping: [
    { title: "Change what normalizeRef gives back for blank references", where: "src/ref/normalize.ts, shared code", known: "Two places that use it are found. Three files nobody has opened.",
      say: "Claude's about to change what the shared reference cleaner (normalizeRef) gives back for blank references.",
      line: "This one touches normalizeRef. I'm not sure who all uses it.", facts: [["Touches", "src/ref/normalize.ts, shared code"], ["What we know", "Two places that use it are found. Three files nobody has opened."]], papers: [trace, contract] },
    { title: "Switch order references to the new NL2- prefix", where: "Every service that reads a reference", known: "Fourteen readers listed. Last month's list missed one.",
      say: "Claude's about to switch every order reference to the new NL2- prefix.",
      line: "The prefix changes tonight. Last time we missed a reader.", facts: [["Touches", "Every service that reads a reference"], ["What we know", "Fourteen readers listed. Last month's list missed one."]],
      papers: [{ title: "The readers list", tag: "list", text: "Fourteen services listed as reading the order reference. Last month's prefix change used the same list and missed the overnight export; it was found two days later." }],
      answers: { plan: ["Find all its uses first", "Claude proposes; no edits yet"] } },
    { title: "Move reference parsing out of the import job", where: "jobs/import and src/ref", known: "Two places that read it are known. Two files never opened.",
      say: "Claude's about to look through the import job before parsing moves out of it.",
      line: "Parsing has to move out of the import. No idea what else leans on it.", facts: [["Touches", "jobs/import and src/ref"], ["What we know", "Two places that read it are known. Two files never opened."]],
      papers: [{ title: "Where parsing is used", tag: "traced", text: "Known: importOrders and the nightly retry job. Never opened: jobs/import/legacy.ts and src/ref/compat.ts." }] },
  ],
  "too-broad": [
    { title: "Migrate the order system to the new reference", where: "Import, reconcile, billing, lookup: about 60 files", known: "Every file is found. The last single pass over all 60 missed breaks mid-way.",
      say: "The ticket says “migrate the order system”. Claude's about to start.",
      line: "The ticket just says “migrate the order system”. Where do I even start?",
      facts: [["Touches", "Import, reconcile, billing, lookup: about 60 files"], ["What we know", "Every file is found. The last single pass over all 60 missed breaks mid-way."]],
      papers: [{ title: "Where it's used", tag: "traced", text: "All traced: importOrders, nightReconcile, reconcile/ledgerSync.ts, billing/exportRefs.ts, api/orderLookup.ts and the 11 order screens. Nothing left unopened." },
        { title: "Last try", tag: "history", text: "One pass, 60 files, one change. The first files were right; breaks in files 31 and 47 slipped through, and it called the same helper safe in one file and unsafe in another. The nightly import broke two days later." }],
      misses: { plan: "One plan covered all 60 files as one change. The pass got the early files right, then missed two breaks mid-way, and the import broke." },
      stage: { title: "First stage: the shared normalizeRef change", where: "src/ref/normalize.ts and its tests", known: "Stage 1 of the agreed plan. Every place that uses it is listed, each with a test.",
        say: "The stages are agreed. Claude's about to make the first one: the shared cleaner.", line: "The stages are agreed. The shared piece goes first.",
        facts: [["Touches", "src/ref/normalize.ts and its tests"], ["What we know", "Stage 1 of the agreed plan. Every place that uses it has a test."]], papers: [contract],
        done: "Made straight away, as the plan said, and tested through every place that uses it. Stage 2 can start on a cleaner everyone trusts." } },
    { title: "Move every order screen to the new reference", where: "11 screens, 34 files", known: "All 11 are listed, and every one reads through order lookup.",
      say: "Claude's about to plan all eleven order screens as one change.",
      line: "All the order screens, tonight. That's the whole ticket.", facts: [["Touches", "11 screens, 34 files, all reading through order lookup"], ["What we know", "All 11 are listed. Last month one pass over 20 screens contradicted itself."]],
      papers: [{ title: "Last month", tag: "history", text: "One pass over 20 screens changed the date format one way in screen 6 and called that same change wrong in screen 14. Nobody caught it until customers did." }],
      answers: { direct: ["Do it all tonight", "Claude edits all of it now"], plan: ["Plan it, then do it all at once", "One plan, one big change"], split: ["Plan it stage by stage", "Lookup first, then screens, fit check"] },
      misses: { direct: "Made straight away as one 34-file change. Screens 6 and 9 came out different from the rest, and two showed the wrong orders mid-run.",
        plan: "One plan covered all 34 files as one change. The pass changed screen 6 one way and screen 9 another, and two screens showed the wrong orders." },
      done: "Planned in stages: order lookup first, tested through every screen, then the screens in groups, then a check that they fit.",
      stage: { title: "First stage: order lookup, which every screen reads", where: "api/orderLookup.ts and its tests", known: "Stage 1 of the agreed plan. All 11 screens that read it are listed.",
        say: "Stage one is order lookup. Claude's about to look through it again first.", line: "Stage one is order lookup. Everyone signed off on the plan.",
        facts: [["Touches", "api/orderLookup.ts and its tests"], ["What we know", "Stage 1 of the agreed plan. All 11 screens that read it are listed."]], papers: [],
        answers: { direct: ["Make this stage now", "Claude edits it straight away"] },
        misses: { plan: "Claude re-read the lookup code and proposed the plan everyone had just agreed. Stage one waited forty minutes for a second approval." },
        why: { plan: "The plan was agreed and every screen that reads lookup is listed: nothing is left to map. Make the stage." } } },
    { title: "Remove the old reference code", where: "31 files in four folders", known: "All 31 are listed. Last spring one pass over 25 files left a broken import behind.",
      say: "Claude's about to plan the removal in stages, a folder at a time.",
      line: "Someone wants the old reference code gone. All of it.", facts: [["Touches", "31 files in four folders"], ["What we know", "All 31 are listed. Last spring one pass over 25 files left a broken import."]],
      papers: [{ title: "Last spring", tag: "history", text: "One pass removed old code from 25 files at once. In file 19 it left an import pointing at a deleted file; nobody saw it until a night job failed." }],
      answers: { direct: ["Remove it all now", "Claude edits all of it now"], plan: ["Plan it as one removal", "One plan, one big change"], split: ["Plan it folder by folder", "Each folder checked, then a full build"] },
      misses: { direct: "Made straight away as one 31-file change. A leftover import in a night-job folder pointed at a deleted file, and that job lost orders.",
        plan: "One plan covered all 31 files as one change. The pass left an import pointing at a deleted file, and a night job failed on it." },
      done: "Planned folder by folder, each folder checked, then a full build. Nothing was left pointing at a deleted file.",
      stage: { title: "First stage: the folder nothing else imports", where: "legacy/ref-v1, 6 files", known: "Stage 1 of the agreed plan. Nothing outside it imports these files.",
        say: "Stage one is agreed. Claude's about to remove the first folder.", line: "Stage one: the folder nothing else imports.",
        facts: [["Touches", "legacy/ref-v1, 6 files"], ["What we know", "Stage 1 of the agreed plan. Nothing outside it imports these files."]], papers: [],
        answers: { direct: ["Remove that folder now", "Claude edits it straight away"], split: ["Split it into smaller stages", "File by file, checked each time"] },
        done: "Removed straight away, as the plan said, and the build passed. The next folder can start." } },
    // Counter-variant: a huge change that is one repeated pattern. Agree the pattern once, then apply it (3.4: plan, then execute).
    { title: "Switch 42 order files to the new date library", where: "42 files in the order service", known: "Every file is listed. Each gets the same three-line change. The pattern isn't agreed yet.",
      say: "Claude's about to split the date-library switch into five stages.",
      line: "The date library switch. Same three lines in every file.",
      facts: [["Touches", "42 files, the same three-line change in each"], ["What we know", "Every file is listed. Nobody has agreed the exact pattern yet."]], papers: [],
      key: "plan", ruleKind: "sweeping",
      answers: { direct: ["Make the change now", "Claude edits all 42 now"], plan: ["Agree the pattern, then apply it everywhere", "One plan, applied the same way"], split: ["Plan it in stages", "Folder by folder, checked each time"] },
      done: "Claude proposed one pattern for the switch; Priya approved it once, and Claude applied it the same way in all 42 files.",
      misses: { split: "Five stages of the same three-line change: five reviews and five waits, and no stage taught the next one anything.",
        direct: "Made straight away with no agreed pattern. Claude wrote the switch three different ways across the 42 files, and review sent half back." },
      hints: ["Read “What we know”. Is each file a different job, or the same small change again?",
        "Stages pay off when the parts differ and depend on each other. One repeated pattern needs agreeing once, then applying."],
      rule: "One repeated pattern, every file known: agree the pattern once in plan mode, then apply it everywhere. Stages only add reviews. That's plan, then execute.",
      why: { split: "Every file gets the same three lines, so there's nothing for stages to separate. Agree the pattern once, then apply it.",
        direct: "Nobody had agreed the pattern, so each file got its own version. Agree it once in a plan, then apply it everywhere." } },
    // Counter-variant: big work whose shape nobody knows. Map first and let the plan change (adaptive decomposition).
    { title: "Add tests to the legacy refund code", where: "refund/: 12 modules, no tests", known: "Nobody knows how the twelve modules depend on each other.",
      say: "Claude's about to map the refund modules before it plans anything.",
      line: "Tests for the refund code before the format change reaches it. Nobody knows how it fits together.",
      facts: [["Touches", "refund/: 12 modules, no tests yet"], ["What we know", "Nobody knows how the modules depend on each other."]], papers: [],
      key: "plan", ruleKind: "sweeping",
      answers: { direct: ["Write the tests now", "Claude starts at the first module"], plan: ["Map it first, then plan", "Riskiest first; the plan can change"], split: ["Write all twelve stages up front", "A fixed list, one stage per module"] },
      done: "Claude mapped the twelve modules first, ranked them by risk and planned tests for the riskiest. The plan changed twice as it learned.",
      misses: { split: "Twelve stages, written before anyone knew how the modules depend. Stage 3 needed a fake clock from stage 9, and the list broke.",
        direct: "Claude started writing tests at the first module it found. The riskiest code, refunds over $500, was still untested at midnight." },
      hints: ["Read “What we know”. Could anyone write the stages down yet?",
        "A fixed list of stages fits work whose shape is known. When nobody knows it, map first and let the plan grow."],
      rule: "Nobody knew the structure, so Claude mapped it first, ranked by risk, and let the plan change as it learned. That's adaptive decomposition.",
      why: { split: "Stages written before anyone knew how the modules depend can't follow risk or what's learned. Map first, then plan.",
        direct: "With the structure unknown, writing straight away puts tests wherever Claude lands first. Map it, rank by risk, then plan." } },
  ],
  "dead-session": [
    // The headline says only what the saved session surely holds: whether it still holds the ruled-out theory depends on
    // the handover earlier in the night (the desk's resultNote says which).
    { title: "Pick up the reconcile trace", session: "reconcile-trace", known: "Stopped when the build machine restarted. The code hasn't changed since.",
      say: "The reconcile session died when the build machine restarted. Claude's about to carry on.",
      line: "The reconcile session just died. It was halfway down the trace.",
      headline: "Tracing the reconcile job. Stopped on ledgerSync.ts.",
      facts: [["Since it stopped", "No code has changed."], ["Next", "Finish ledgerSync.ts."]],
      papers: [saved("reconcile-trace", "Tracing the reconcile job through the shared reference cleaner since 9 p.m., summarized along the way. Working on reconcile/ledgerSync.ts when it stopped.")],
      answers: { fork: ["Copy it with its own files", "History and files copied"] } },
    { title: "Finish checking the billing exports", session: "billing-refs", known: "Laptop went to sleep mid-trace. Nothing merged since.",
      say: "My laptop slept and the billing session closed. Claude's about to finish the exports.",
      line: "My laptop slept and took the session with it. It was nearly through billing.",
      headline: "Nine of twelve export files checked, each with its finding.",
      facts: [["Since it stopped", "Nothing merged."], ["Next", "The last three files."]],
      papers: [saved("billing-refs", "Nine of twelve export files checked, each with its finding. Three to go.")],
      answers: { resume: ["Reopen that same session", "Same chat and findings"] } },
    { title: "Carry on with the lookup trace", session: "lookup-trace", known: "Session closed when the VPN dropped. Code unchanged since.",
      say: "The VPN dropped and took the lookup session. Claude's about to start a new one.",
      line: "The VPN dropped and so did my session. Everything up to then was good.",
      headline: "orderLookup.ts traced to the reference cleaner. Caching checked.",
      facts: [["Since it stopped", "Code unchanged."], ["Next", "The error paths."]],
      papers: [saved("lookup-trace", "api/orderLookup.ts traced to the shared reference cleaner. Caching layer checked. Error paths still open.")],
      answers: { fork: ["A copy, with its own files", "History and files copied"] } },
    { title: "Pick up the ledger check", session: "ledger-trace", known: "Stopped at ten. One file changed since: a one-line fix in ledgerSync.ts.",
      say: "The reconcile session stopped at ten. Claude's about to carry on from there.",
      line: "The ledger check stopped at ten. One small fix went in since.",
      headline: "Both places that use it traced. Ledger mapping checked.",
      facts: [["Since it stopped", "One file changed: a one-line fix in ledgerSync.ts."], ["Next", "The reconcile check."]],
      papers: [saved("ledger-trace", "importOrders and nightReconcile traced. Ledger mapping checked against last night's run.")],
      done: "It picked up where it stopped, and was told the one file that changed, so it re-read just that." },
  ],
  "stale-session": [
    { title: "Finish the billing exports from Friday", session: "billing-refs", known: "Stopped on Friday. A refactor has since rewritten seven of the nine files it checked.",
      say: "The billing session stopped on Friday. Claude's about to pick it up.",
      line: "The billing session's from Friday. A lot happened since.",
      headline: "Nine of twelve export files checked.",
      facts: [["Since it stopped", "A refactor has since rewritten seven of those nine."], ["Next", "The last three files."]],
      papers: [saved("billing-refs", "Friday: nine of twelve export files checked, each with its finding. Three to go."),
        { title: "Since Friday", tag: "history", text: "A refactor merged into billing/ over the weekend. Seven of the nine checked files were rewritten." }],
      answers: { direct: ["Start a new session from a summary", "What still holds, in writing"] },
      done: "A new session started from a summary of the two findings that still hold, and re-checked the seven rewritten files.",
      misses: { resume: "It picked up working from its Friday reads. Seven of those files were rewritten since; its fix aimed at code that's gone, and exports dropped orders." } },
    { title: "Finish last week's lookup trace", session: "lookup-trace", known: "From last week. A refactor rewrote 11 of the 14 files it read and moved the cache.",
      say: "The lookup trace is from last week. Claude's about to finish it.",
      line: "The lookup trace is a week old. The code moved under it.",
      headline: "14 files read: lookup traced to the reference cleaner, caching checked.",
      facts: [["Since it stopped", "A refactor rewrote 11 of those 14 and moved the cache."], ["Next", "The error paths."]],
      papers: [saved("lookup-trace", "Last week: 14 files read. api/orderLookup.ts traced to the shared reference cleaner. Caching layer checked. Error paths still open.")],
      answers: { direct: ["Start over from a short summary", "A new session, briefed in writing"] },
      done: "A new session started from a summary of the three findings that still hold, and re-read the rewritten files where they live now.",
      misses: { resume: "It picked up working from last week's reads. 11 of those files were rewritten and the cache moved; its fix aimed at code that's gone, and lookups dropped orders." } },
  ],
  alternative: [
    { title: "Try repair idea B for normalizeRef", session: "reconcile-trace", known: "Idea A is being tried in a copy. Idea B rewrites the same file.",
      say: "Idea A runs in a copy of the reconcile trace. Claude's about to start idea B.",
      line: "Idea A is running from the reconcile trace. I've got another one I want to compare.",
      headline: "Tests green. Both places using the cleaner traced.",
      facts: [["Running now", "Idea A, editing normalize.ts."], ["The new idea", "Idea B rewrites normalize.ts too."]],
      answers: { split: ["Copy the session, same folder", "History copied, same folder"] },
      papers: [saved("reconcile-trace", "Code: commit 54a, all tests green. Both places that use the reference cleaner traced. Timezone theory ruled out."),
        { title: "Repair ideas", tag: "ideas", text: "Idea A: normalizeRef gives back a { status, ref } object. Idea B: it keeps giving back a string, with ABSENT and INVALID markers." }] },
    { title: "Try a second take on the ledger mapping", session: "ledger-map-3", known: "The first take is editing ledgerSync.ts. The second changes it too.",
      say: "Priya wants a second take on the ledger mapping. Claude's about to try one.",
      line: "A second take on the ledger mapping. The first one's solid.", avoid: ["Priya Shah"],
      headline: "Mapping traced end to end, checked against last night.",
      facts: [["Running now", "The first take, editing ledgerSync.ts."], ["The new idea", "A second take that changes ledgerSync.ts."]],
      papers: [saved("ledger-map-3", "Mapping from order reference to ledger key traced end to end and checked against last night's run.")],
      done: "The second take started from a copy of the session's findings, with its own copy of the files. The first take's edits never met it.",
      misses: { split: "Both copies edited ledgerSync.ts in the same folder. The nightly run broke, and nobody could tell which take did it.",
        resume: "The second take went into the trusted session itself. It now holds both takes, and their edits landed on the same ledgerSync.ts." } },
    { title: "Test a rollback idea before the cutover", session: "cutover-prep", known: "The cutover runs from these scripts at 1 a.m. The rollback idea rewrites them.",
      say: "Claude's about to try a rollback idea from the prep session we trust.",
      line: "I want to try a rollback idea. The prep session is the one we trust.",
      headline: "Cutover steps checked in order. Dry run passed at 6 p.m.",
      facts: [["Running now", "The cutover runs from these scripts at 1 a.m."], ["The new idea", "A rollback that rewrites the cutover scripts."]],
      papers: [saved("cutover-prep", "Cutover steps checked in order. Dry run passed at 6 p.m. Code: the cutover scripts at commit 7c1.")],
      answers: { fork: ["Copy the session and its files", "History and files copied"], split: ["Copy the session, keep this folder", "History copied, same folder"] },
      done: "The rollback idea started from a copy of the prep session, with its own copy of the files. The 1 a.m. scripts stayed as they were.",
      misses: { split: "The copy rewrote the cutover scripts in the folder the 1 a.m. cutover runs from. The cutover started on half-edited scripts.",
        resume: "The rollback idea went into the prep session itself, and its edits landed on the scripts the cutover runs at 1 a.m." },
      // Nothing else edits these scripts here: what reads them is the 1 a.m. cutover, so the hints and notes say that.
      hints: ["Read “Running now”. What reads these scripts at 1 a.m.?",
        "A copy of the conversation keeps the histories apart, not the files. Ask what keeps the scripts the cutover runs from untouched."],
      why: { split: "A copy keeps the histories apart, not the files: the copy rewrote the very scripts the 1 a.m. cutover runs from. Give it its own files.",
        resume: "In the prep session itself, the rollback idea edited the scripts the cutover runs at 1 a.m. A copy with its own files keeps them safe." } },
    // Counter-variant: two designs compared on paper. Nothing edits a file, so the plain copy of the session is right and
    // its own copy of the files is setup for nothing (the lesson's "compare approaches on paper in forks").
    { title: "Write up a second design for the retry queue", session: "retry-design", known: "Design A is written up as notes. Design B will be too. Nobody edits code this week.",
      say: "Design B goes beside design A. Claude's about to add it to the saved session.",
      line: "I want design B written up next to design A. Paper only.",
      headline: "Retry queue analysed. Design A written up as notes.",
      facts: [["Running now", "Design A, as notes. No code edits."], ["The new idea", "Design B, on paper too. No code changes this week."]],
      papers: [saved("retry-design", "Retry queue analysed end to end: where retries pile up, and the two limits that matter. Design A written up as notes; no files changed.")],
      key: "split", ruleKind: "too-broad",
      answers: { resume: ["Carry on in the saved session", "Design B joins its history"], split: ["Copy the session, same folder", "History copied, nothing to set up"], fork: ["Copy the session and its files", "History and files copied"] },
      done: "Design B started from a copy of the session's analysis, in the same folder. Neither design touched a file, so there was nothing to keep apart.",
      misses: { fork: "A separate copy of the files was set up for a design that never touched one: ten minutes of setup, and a folder to clean up afterwards.",
        resume: "Design B went into the saved session itself. Its history now mixes both designs, and design A's clean analysis can't be reopened on its own." },
      hints: ["Read “Running now” and “The new idea”. Will either of them change a file?",
        "A copy of the session keeps the histories apart. Its own copy of the files only matters when both will edit code."],
      rule: "Two designs on paper from one analysis: copy the session (`--fork-session` or `/branch`). Neither edits a file, so no separate copy of the files is needed.",
      why: { fork: "Neither design edits a file, so a separate copy of the files keeps nothing apart. A copy of the session is enough.",
        resume: "In the saved session, design B joins design A's history. A copy of the session keeps the analysis clean for both." } },
  ],
  "context-full": [
    { title: "Hand the reconcile trace over", session: "reconcile-trace", known: "Open three hours, nearly full. Omar takes over at six and keeps tracing.",
      say: "Claude's about to keep tracing in a chat that's nearly full.", avoid: ["Omar Wells"],
      line: "I've had this session open for hours, and I'm off at six.",
      headline: "Open 3 hours, nearly full",
      facts: [["In the chat", "Two paths checked, one theory ruled out, three still to open."], ["Next", "Hours more tracing. Omar takes over at six."]],
      papers: [notesFile("notes/migration-handoff.md", "“Working on the normalizeRef migration. Nearly there.”")],
      answers: { offload: ["Write what it found to a notes file", "Under headings, saved on disk"] },
      misses: { direct: "It compacted with the findings named. Two summaries later the ruled-out theory had dropped out, and Omar tested it again.",
        fork: "A helper Claude read the three open files, and its answer came back into the same nearly full chat. At six Omar found nothing written down." } },
    { title: "Keep the billing trace going past midnight", session: "billing-refs", known: "Open four hours, nearly full. Sofia takes over at two.",
      say: "Claude's about to write up the billing trace before it fills again.", avoid: ["Sofia Marin"],
      line: "This trace is long and still going. It's all in the chat.",
      headline: "Open 4 hours, nearly full",
      facts: [["In the chat", "Everything it has learned since nine."], ["Next", "Full again twice by 2 a.m. Then Sofia takes over."]],
      papers: [notesFile("notes/billing-refs.md", "Empty.")],
      answers: { offload: ["Write down what it knows", "Under headings, saved on disk"] },
      misses: { direct: "It compacted with the findings named. Two summaries later, three of the checked files had dropped out, and Sofia checked them again.",
        fork: "A helper Claude went off to read more billing files. Its answer came back into the same nearly full chat, and at two Sofia found nothing written down." } },
    { title: "Shift change on the lookup trace", session: "lookup-trace", known: "Two-thirds full. Ken takes it at the shift change and works it all night.",
      say: "Shift change in twenty minutes. Claude's about to compact the lookup trace first.", avoid: ["Ken Adeyemi"],
      line: "Shift change in twenty minutes. The next person only reads the notes.",
      headline: "Open 2 hours, two-thirds full",
      facts: [["In the chat", "What's checked and what's still open."], ["Next", "Ken takes it at the shift change and works it all night."]],
      papers: [notesFile("notes/lookup-trace.md", "“Lookup stuff. See session.”")],
      misses: { direct: "It compacted with the findings named. By 3 a.m. it had been summarized again, the open list had thinned, and Ken re-opened files already checked.",
        fork: "A helper Claude checked two of the open files and reported back into the chat. Ken started from the notes, which still said “See session”." } },
  ],
  "wide-search": [
    { title: "Find every file that really reads the order reference", session: "cutover-main", where: "420 files across 6 packages", known: "The main session holds tonight's cutover plan and is already long.",
      say: "Claude's about to read all 420 of these.",
      line: "I need every file that reads the reference. My session's already long.",
      headline: "420 files in 6 packages mention the order reference",
      facts: [["In the chat", "The cutover plan and hours of decisions."], ["Next", "Find the 30 or so that really use it."]], papers: [] },
    { title: "Find the real users of the old parseRef", session: "cutover-main", where: "The whole repository", known: "A plain text search returns 900 lines. The main session is mid-plan.",
      say: "Claude's about to go through 900 search hits for parseRef.",
      line: "parseRef is everywhere. I need the real users, not 900 lines.",
      headline: "900 matching lines for parseRef",
      facts: [["In the chat", "The cutover plan, mid-way."], ["Next", "The dozen places that really call it."]], papers: [],
      answers: { offload: ["Hand the reading to a helper", "Own context, returns the answer"] },
      misses: { direct: "It compacted to make room, then read 900 search hits in the session. Hours of decisions went into one summary, and the hits buried the rest." } },
    { title: "Check which jobs run between 1 and 3 a.m.", session: "cutover-main", where: "jobs/, schedule files, 3 services", known: "The answer is a short list. Getting it means reading a lot.",
      say: "Claude's about to send a helper through every schedule file.",
      line: "What runs overnight? It's a short answer at the end of a lot of reading.",
      headline: "jobs/, schedule files, 3 services",
      facts: [["In the chat", "The cutover plan."], ["Next", "Which jobs run between 1 and 3 a.m."]], papers: [],
      answers: { offload: ["Send a helper Claude through all of it", "Its own context, just the answer"] },
      misses: { direct: "It compacted to make room, then read every schedule file in the session. The reading buried the plan, and it lost track of which services it had checked." } },
  ],
  "vague-feedback": [
    { title: "Review comment on the normalizeRef change", where: "src/ref/normalize.ts", comment: "This feels fragile. Make it more robust.",
      known: "Two bugs open: a null crashed the import; a blank went into the ledger as real.",
      say: "My normalizeRef change got one line of review. Claude's about to act on it.",
      line: "The reviewer left a comment on my change. Not sure what to do with it.",
      facts: [["Open bugs", "A null crashed the import. A blank reached the ledger."], ["Contract", "Missing → absent. Blank → invalid. Others trimmed, upper-case."]], papers: [bugs, contract] },
    { title: "Review comment on the ledger mapping", where: "reconcile/ledgerMap.ts", comment: "Not sure what happens with the odd inputs here.",
      known: "The contract says what null, blank and a real reference should give.",
      say: "One-line review on the ledger mapping. Claude's about to turn it into tests from the contract.",
      line: "Got a review back. It's one line.",
      facts: [["Open bugs", "Two blank references reached the ledger this week."], ["Contract", "Missing → absent. Blank → invalid. Others trimmed, upper-case."]], papers: [contract],
      answers: { refine: ["Examples, each with its answer", "Tests Claude reruns until they pass"] } },
    { title: "Review comment on the export change", where: "billing/exportRefs.ts", comment: "Looks off for some orders. Can you tighten it?",
      known: "Order NL-0042 exported as “nl-0042 ” with a trailing space.",
      say: "Review on the export change just says “tighten it”. Claude's about to.",
      line: "Review says “tighten it”. That's all it says.",
      facts: [["Seen in the export", "NL-0042 went out as “nl-0042 ” with a trailing space."], ["Contract", "Missing → absent. Blank → invalid. Others trimmed, upper-case."]], papers: [contract],
      answers: { refine: ["That one reference, as a failing test", "Claude reruns it until it passes"] },
      misses: { direct: "Claude added general checks to “tighten it”. The padded reference still went out, and those orders were lost." } },
    // Counter-variant: the comment already names the failing input and the result expected, so it goes on as written.
    { title: "Review comment on the lookup fix", where: "api/orderLookup.ts", comment: "Looking up ' nl-0042' (leading space) finds nothing. It should return NL-0042.",
      known: "The comment names the input and the result expected.",
      say: "The review on the lookup fix is back. Claude's about to work from it as written.",
      line: "The reviewer was specific this time.",
      facts: [["Seen in lookup", "' nl-0042' returns no order."], ["Contract", "Missing → absent. Blank → invalid. Others trimmed, upper-case."]], papers: [contract],
      key: "direct", ruleKind: "one-liner",
      answers: { direct: ["Pass the comment on as written", "Claude works from the reviewer's words"], plan: ["A rewrite plan, first", "Each change seen before it's made"],
        refine: ["Rewrite it as failing tests", "Someone turns it into tests first"] },
      done: "Claude worked straight from the comment: it added ' nl-0042' → NL-0042 as a test, saw it fail, and fixed the lookup until it passed.",
      misses: { refine: "Someone spent twenty minutes rewriting a comment that already named the input and the result into the same test. The fix waited.",
        plan: "Claude wrote a rewrite plan for a one-input fix. Review time went on the plan, and the lookup still failed on ' nl-0042'." },
      hints: ["Read the comment. Does it already say which input fails and what should come out?",
        "Feedback Claude can act on names an input and the result expected. If the comment already does, there's nothing to rewrite."],
      rule: "The comment already names the failing input and the result expected, so it goes to Claude as written. Refinement needs a testable target, not a rewrite of one.",
      why: { refine: "The comment already named the input and the result expected; rewriting it as tests only delayed the fix. Send it as written.",
        plan: "The comment says exactly what fails and what should come out; a plan adds nothing to it. Send it as written." } },
    // Counter-variant: the reviewer already wrote the failing test; the proposal (a rewrite plan) is the miss.
    { title: "Review comment with a failing test attached", where: "billing/exportRefs.ts", comment: "Added a failing test: exportRef(' NL-7 ') should give 'NL-7'. Please make it pass.",
      known: "The reviewer added the test to the branch. It fails today.",
      say: "Hugo's review came with a test. Claude's about to plan a rewrite of the export.", avoid: ["Hugo Lind"],
      line: "The reviewer wrote the test for us. Nice change.",
      facts: [["On the branch", "The reviewer's test, failing on ' NL-7 '."], ["Contract", "Missing → absent. Blank → invalid. Others trimmed, upper-case."]], papers: [contract],
      key: "direct", ruleKind: "one-liner",
      answers: { direct: ["The comment and its test, as they are", "Claude reruns it until it passes"], plan: ["A rewrite plan for the export, first", "Each change seen before it's made"],
        refine: ["New failing tests, written up", "Someone writes tests for it first"] },
      done: "Claude ran the reviewer's test, saw it fail on ' NL-7 ', and fixed the export until it passed.",
      misses: { refine: "Someone rewrote the reviewer's test as three new ones that checked the same thing. The fix waited half an hour.",
        plan: "Claude planned a rewrite of the whole export for one padded reference. Review time went on the plan, and the test still failed." },
      hints: ["Read the comment. Is the failing input and its expected result already there?",
        "Feedback Claude can act on names an input and the result expected, ideally as a failing test. This one comes with the test."],
      rule: "The reviewer already wrote the failing test, so it goes to Claude as it is: Claude reruns it until it passes. That's test-driven refinement, with nothing to rewrite.",
      why: { refine: "The comment already came with a failing test; writing new ones only delayed the fix. Hand Claude the test as it is.",
        plan: "One failing input with its expected result needs a fix that passes the test, not a rewrite plan. Send it as it is." } },
  ],
};

/** How many variants a kind has (the checks walk every one). */
export const variantCount = (kind: Concept) => variants[kind].length;

let serial = 0;
const taskId = () => `NL-T${(++serial).toString().padStart(3, "0")}`;

/** A staged change's first stage: a well-scoped piece of an agreed plan, every place it touches known, so it is made
 *  straight away (the change family's answers; its rule says why, so it never reads as "a small label fix"). */
function firstStage(stage: Stage): Task {
  return { ...stage, id: taskId(), kind: "one-liner",
    misses: { plan: "Claude re-read what the plan had already mapped and proposed it again. The stage waited forty minutes for a second approval.",
      split: "The stage was cut into smaller stages of its own. Three reviews later it still hadn't shipped.", ...stage.misses },
    why: { plan: "The plan was agreed and everything this stage touches is known: nothing is left to map. Make the stage.",
      split: "This is already one stage of the agreed plan, small enough to check on its own. Make it and test it.", ...stage.why },
    hints: ["Read “What we know”. Is anything about this stage still unknown?", "Once a plan is agreed and every place it touches is known, each stage is made and tested, not re-planned."],
    rule: "The plan is agreed and every place this stage touches is known, so it's made straight away and tested. Plan first, then execute." };
}

export function taskFor(kind: Concept, pick: number): Task {
  const list = variants[kind];
  const { stage, ...variant } = list[pick % list.length];
  const task: Task = { ...variant, id: taskId(), kind };
  return stage ? { ...task, next: firstStage(stage) } : task;
}

// ---- The consequence model -------------------------------------------------------------------------------------------

export function correctRoute(task: Task): Route {
  if (task.key) return task.key;
  switch (task.kind) {
    case "one-liner": return "direct";
    case "sweeping": return "plan";
    case "too-broad": return "split";
    case "dead-session": return "resume";
    case "stale-session": return "direct";
    case "alternative": return "fork";
    case "context-full": case "wide-search": return "offload";
    case "vague-feedback": return "refine";
  }
}

/** Last shift: every change made straight away in the one session, sessions picked up as they were, the second idea tried on top of the first. */
export function replacedRoute(task: Task): Route {
  return task.kind === "alternative" || task.kind === "stale-session" ? "resume" : "direct";
}

type Wrong = { text: string; minutes: number; stake?: boolean };
/** Every route on every kind: the routes a kind doesn't offer are never shown, but the kit's checks and old saved runbooks still play them. */
const wrong: Record<Concept, Partial<Record<Route, Wrong>>> = {
  "one-liner": {
    plan: { minutes: 4, text: "Claude looked first at a one-line change. It waited forty minutes for a plan and an approval." },
    split: { minutes: 4, text: "A one-line change became three stages. Nobody could tell which one shipped it." },
    resume: { minutes: 5, text: "The fix went into the migration's long session and was committed with the migration's work. It can't ship tonight without it." },
    fork: { minutes: 5, text: "A copy of the migration's session made the fix, still reading the migration's plan as if it applied." },
    offload: { minutes: 3, text: "A helper Claude searched the repository for a file everyone already knew. The change still isn't made." },
    refine: { minutes: 3, text: "The change went back for tests nobody needed. It sat unshipped all evening." },
  },
  sweeping: {
    direct: { minutes: 10, stake: true, text: "Made straight away, before anyone found every place that uses it. The nightly reconcile dropped orders it couldn't match." },
    split: { minutes: 8, stake: true, text: "Cut into stages before anyone knew what used it. A place nobody found dropped orders." },
    resume: { minutes: 8, stake: true, text: "The old session picked up its half-finished edits and kept going. A place nobody had traced dropped orders." },
    fork: { minutes: 6, text: "A copy of the session started editing straight away. Review found a place nobody had traced in its change." },
    offload: { minutes: 6, text: "A helper Claude found some of the places that use it, and the edit went ahead without anyone approving an approach." },
    refine: { minutes: 6, stake: true, text: "A test was written for the place we knew. The one nobody knew about dropped orders." },
  },
  "too-broad": {
    direct: { minutes: 12, stake: true, text: "Made straight away as one 60-file change. The pass missed two breaks mid-way, and the import lost orders mid-run." },
    plan: { minutes: 6, text: "One plan covered every file as one change. The pass got the early files right, then missed breaks mid-way." },
    resume: { minutes: 8, text: "The whole migration went into one long session. It filled up and lost track of which stage was done." },
    fork: { minutes: 8, text: "Copies of the session each started on the whole migration in one folder. Their edits overlap." },
    offload: { minutes: 5, text: "A helper Claude was asked to do the whole migration and came back with a summary, not a change." },
    refine: { minutes: 6, text: "The reviewer got the whole migration as one change and could only say “too big”." },
  },
  "dead-session": {
    direct: { minutes: 5, text: "A new session started from a summary and re-checked what the old one had already checked. Nothing had changed." },
    plan: { minutes: 7, text: "A fresh session started planning from nothing and re-planned work that was already done." },
    split: { minutes: 6, text: "The half-finished trace was cut into new tasks. Nobody picked up where it stopped." },
    fork: { minutes: 5, text: "The work went on in a copy with its own files, set up for nothing: nothing needed keeping apart. The saved session still looks unfinished, and the next shift opened that one." },
    offload: { minutes: 6, text: "A helper Claude was sent to redo the search the session had already finished." },
    refine: { minutes: 4, text: "A half-done edit went to review before the trace behind it was finished." },
  },
  "stale-session": {
    resume: { minutes: 8, stake: true, text: "It picked up working from its old reads. Most of those files were rewritten since; its fix aimed at code that's gone, and orders dropped." },
    fork: { minutes: 7, text: "The copy, with its own files, carried the same out-of-date reads and worked from them just the same." },
    plan: { minutes: 6, text: "It planned from its old reads of files that have since been rewritten." },
    split: { minutes: 6, text: "The old trace was cut into tasks, each still trusting reads of files that changed." },
    offload: { minutes: 5, text: "A helper Claude was handed the old findings as if they still held." },
    refine: { minutes: 4, text: "A test went to review before anyone knew which old findings still hold." },
  },
  alternative: {
    split: { minutes: 8, text: "Both copies edited normalize.ts in the same folder. The nightly run broke, and nobody could tell which idea did it." },
    resume: { minutes: 8, text: "Idea B went into the trusted session itself. It now holds B's turns too, and B's edits landed on the file idea A was changing." },
    direct: { minutes: 7, text: "The second idea started in a new session with none of the checked findings. It re-checked everything first." },
    plan: { minutes: 6, text: "The second idea was planned in a fresh session that knew nothing the trusted one knew." },
    offload: { minutes: 5, text: "A helper Claude tried the idea with a one-line summary of what the session had checked." },
    refine: { minutes: 5, text: "The first idea's change went back for edits. The second idea never got its own try." },
  },
  "context-full": {
    direct: { minutes: 6, text: "It compacted with the findings named. Two summaries later something it had ruled out had dropped out, and it was tested again." },
    resume: { minutes: 6, text: "The session was picked up by name later. By then it had been summarized twice, and a ruled-out theory was gone from it." },
    plan: { minutes: 6, text: "Claude planned the rest of the work. The findings so far still lived only in the conversation." },
    split: { minutes: 6, text: "The rest of the work was cut into tasks. The findings stayed in a conversation about to compact." },
    fork: { minutes: 6, text: "A helper Claude was sent to read the files still open. Its answer came back into the same nearly full chat, and nothing was written down for whoever takes over." },
    refine: { minutes: 5, text: "The current change went to review. What the investigation had found was never written down." },
  },
  "wide-search": {
    direct: { minutes: 9, text: "It compacted to make room, then read 420 files in the session. Hours of decisions went into one summary, and the reading buried the rest." },
    fork: { minutes: 7, text: "The copy started with the same long history, then did all the reading on top. The plan got buried there too, and the answer came back muddled." },
    plan: { minutes: 7, text: "The search ran in the main session to build a plan. The plan it was following got buried before the new one was written." },
    split: { minutes: 7, text: "Claude opened a notes file, then did all the reading in the session to fill it. The reading still buried the cutover plan." },
    resume: { minutes: 7, text: "The search went on in the long session. Early findings got buried under hundreds of reads." },
    refine: { minutes: 4, text: "The search went to review as if it were a change. Nobody searched." },
  },
  "vague-feedback": {
    direct: { minutes: 8, stake: true, text: "Claude added general checks to answer the comment. Blank references still went to the ledger, and those orders were lost." },
    plan: { minutes: 6, text: "Claude wrote a rewrite plan. Review time went on a plan nobody asked for, and blanks still got through." },
    split: { minutes: 6, text: "The comment became five vague tasks. None says which input fails or what should come out." },
    resume: { minutes: 6, text: "The comment went into the old session as written. Claude guessed what the reviewer meant." },
    fork: { minutes: 6, text: "Two copies each guessed what the reviewer meant. Neither handles a blank reference." },
    offload: { minutes: 5, text: "A helper Claude searched for anything that looked fragile. The reviewer's worry stayed untested." },
  },
};

const rightText: Record<Concept, string> = {
  "one-liner": "Made straight away. It shipped on its own in minutes.",
  sweeping: "Claude looked first: it found every place that uses it and proposed an approach. Priya approved it, then the edits began.",
  "too-broad": "Planned in stages: the shared reference cleaner first, then each part in its own pass, then a check that they fit.",
  "dead-session": "It picked up where it stopped, from its saved history.",
  "stale-session": "A new session started from a summary of what still holds, and re-checked the rewritten files.",
  alternative: "Idea B started from a copy of the session's findings, with its own copy of the files. Its edits never met idea A's.",
  "context-full": "The notes file now lists what's checked, what's ruled out and what's still open. Nothing was redone.",
  "wide-search": "A helper Claude did the reading in its own context and brought back the files that matter, plus what it couldn't check. The main session stayed clear.",
  "vague-feedback": "Claude got the failing inputs and the results expected, and iterated until the tests passed.",
};

/** Spend a move adds beyond its route's own cost, where one route id stands for a dearer mechanism on this kind: a helper
 *  Claude sends its own requests, and a new session reads its summary in. */
const extraCents: Partial<Record<Beat, number>> = { subagent: 6, fresh: 4, "fork-shared": 0 };

export function consequence(task: Task, route: Route): Outcome<Task> {
  const cents = extraCents[beatOf(task, route)] ?? 0;
  const priced = cents ? { cents } : {};
  if (route === correctRoute(task)) return { correct: true, text: task.done ?? rightText[task.kind], minutes: 0, follow: task.next, ...priced };
  // A counter-variant's miss on its kind's usual key is its own (the kind has no default for it).
  const miss = wrong[task.kind][route] ?? { minutes: 6, text: "" };
  return { correct: false, text: task.misses?.[route] ?? miss.text, minutes: miss.minutes, ...(miss.stake ? { stake: true } : {}), ...priced };
}

// ---- Exam-style questions (new scenarios, so they test the skill, not the mission's facts) -----------------------------

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "migration-review-q-direct", concept: "one-liner", objective: "3.4",
    prompt: "A logistics team uses Claude Code on its shipment tracker. Two tasks arrive together. One changes the button text in `ui/strings.ts` from “Track” to “Track parcel”; no code reads the string and no test covers it. The other changes what the shared `parseWeight` helper returns for empty input; two callers are known, and four modules that may call it have never been opened. How should the engineer start each task?",
    options: [
      ["a", "Run both in plan mode, so every change in this week's release gets the same exploration and an approved plan first.", "Plan mode on a string that no code reads only adds a wait; the execution mode should fit each change, not the whole release."],
      ["b", "Edit the button text directly, and start the parseWeight change in plan mode so its callers are mapped before any edit.", "The string change is small and fully known, so it runs directly; the shared helper has unopened callers, so Claude explores and proposes first."],
      ["c", "Make both edits directly in one session, then rely on the existing test suite to catch any caller of parseWeight that breaks.", "The suite only covers callers someone already knew about, so the four unopened modules are exactly where it can't see a break."],
      ["d", "Edit parseWeight directly because it is one small function, and plan the button change because every customer will see it.", "This inverts the rule: risk comes from unknown dependencies, not from how visible a change is or how short the code looks."],
    ],
    correct: "b",
    explanation: "Choose the execution mode per change. A well-scoped change with no unknown dependencies runs directly; a change whose callers aren't all known starts in plan mode, where Claude reads and proposes before anything is edited and the plan is approved first.",
  },
  {
    id: "migration-review-q-plan", concept: "sweeping", objective: "3.4",
    prompt: "A clinic's booking platform is changing its appointment ID format from APT- to BK-. An inventory lists nine services that read appointment IDs, but last quarter a similar list missed a nightly export job that feeds the insurance system. The change ships this weekend, and any reader that is missed silently drops bookings. Which approach should the engineer take in Claude Code?",
    options: [
      ["a", "Start in plan mode, so Claude traces every reader and proposes an approach that is approved first.", "The inventory has missed a reader before, so Claude maps every reader and proposes first; nothing is edited until the plan is approved."],
      ["b", "Edit all nine listed services directly, then run the full test suite and fix each reader that fails.", "Tests catch breaks in the readers someone listed; the reader the list missed is exactly the one nobody wrote a test for."],
      ["c", "Edit directly, with a line in CLAUDE.md telling Claude to take extra care with any service that reads IDs.", "An instruction to be careful doesn't draw the map of who reads the IDs, so an unlisted export job still gets missed."],
      ["d", "Split the change into nine per-service edits and merge each one as soon as that service's own tests pass.", "Per-service passes cover only the listed services and never check the breaks between them or the job nobody listed."],
    ],
    correct: "a",
    explanation: "Large or ambiguous changes with unknown dependencies start in plan mode: Claude explores and proposes first, a person approves the approach, and only then are files edited. A list that has already missed a reader is exactly that kind of change.",
  },
  {
    id: "migration-review-q-split", concept: "too-broad", objective: "1.6",
    prompt: "A ticket at an online bookshop reads “Move the catalogue to the new ISBN format.” Search, pricing, the warehouse feed and the storefront all call the shared `formatIsbn` function, and every caller has now been traced. The last attempt ran as one pass that produced a 70-file diff; review stopped at file 25, and the warehouse feed broke a week later. How should the work be broken down?",
    options: [
      ["a", "Run one pass again, but with a longer prompt that lists every file to change and the expected result for each one.", "A longer prompt still produces one 70-file diff that nobody can review, with no check that the parts work together."],
      ["b", "Give each of the four areas its own session, and merge each one as soon as its own local tests pass on their own.", "Each area passes locally while the shared function and the joins between areas go untested: there's no integration pass."],
      ["c", "Run the same single pass with a larger-context model, so that all 70 files fit into one review at once.", "More room doesn't stop attention thinning across 70 different files, and there's still no check that the parts fit."],
      ["d", "Change formatIsbn first, tested through every caller; then each area; then a cross-area integration pass.", "It splits along what depends on what: the shared piece first, tested through each caller, then the areas, then a pass that checks they fit."],
    ],
    correct: "d",
    explanation: "Decompose by dependency. The shared boundary is its own piece, tested through every consumer; each area is then reviewable on its own; and a separate integration pass checks that the pieces work together before the whole change ships.",
  },
  {
    id: "migration-review-q-callers", concept: "too-broad", objective: "1.6",
    prompt: "A team keeps eight expected-result rows for a shared `cleanPostcode` function: null, blank, padded, lowercase, valid, too long, too short and mixed case. A patch passed all eight rows in the signup form's unit test and shipped. That night the dispatch log showed `deliveryRouter: no route for \" sw1a 1aa\"` forty times, and forty parcels were misrouted. What did the test plan miss?",
    options: [
      ["a", "It needed more rows in the signup test, such as postcodes with unicode characters, tabs and mixed separators.", "More rows through the same caller still never reach deliveryRouter, which is where the parcels went wrong."],
      ["b", "A CLAUDE.md rule telling Claude to check every caller of a shared function before it ships any patch.", "A standing instruction runs nothing; the eight rows still never went through the router's path."],
      ["c", "The rows test a shared function, so they must run through every caller, including deliveryRouter's dispatch path.", "A shared function's contract is only checked when each consumer path runs the rows, so the router's path needed them too."],
      ["d", "A larger-context model reviewing the patch, so the whole repository fits into a single review pass.", "Reading more code doesn't execute the rows through deliveryRouter; only a test along that path would."],
    ],
    correct: "c",
    explanation: "A change to a shared function is a cross-component change. Its test belongs at the shared boundary and has to be driven through every caller, because each caller can use the result differently; one handy caller proves nothing about the others.",
  },
  {
    id: "migration-review-q-resume", concept: "dead-session", objective: "1.7",
    prompt: "At 11:40 p.m. the Claude Code session named `payroll-audit` stopped when the engineer's laptop restarted for an update. It had verified three tax-rule paths, ruled out a rounding theory and was partway through `payroll/overtime.py`. `git log` shows no commits since it stopped, and nobody has edited the working tree. What should the engineer run to continue the investigation?",
    options: [
      ["a", "`claude --resume payroll-audit`, which reopens the named session with its history, then ask it to finish overtime.py.", "Its findings still hold and nothing changed, so resuming by name carries on with everything it verified and the file it was in."],
      ["b", "`claude --continue` run from the engineer's home folder, which reopens the most recent conversation on the machine.", "`--continue` reopens the most recent conversation in the current directory, so run from the home folder it won't find this project's session."],
      ["c", "`claude --resume payroll-audit --fork-session`, so the work goes on in a copy and the original stays clean.", "Nothing needs protecting here; a copy just leaves the saved session looking unfinished for whoever opens it next."],
      ["d", "A brand-new `claude` session given the notes file, since resumed sessions' earlier tool results can't be trusted.", "That's the rule for stale results; here nothing changed, so a new session only re-checks work that still holds."],
    ],
    correct: "a",
    explanation: "Resume a named session when its earlier results are still valid: `--resume <name>` reopens it with its history. Fork only to try a second direction from the same point, and start fresh with a summary only when most of what it read has changed.",
  },
  {
    id: "migration-review-q-fork", concept: "alternative", objective: "1.7",
    prompt: "Session `pricing-baseline` holds a verified analysis of a shop's discount engine at commit 9f3, with all tests green. The lead wants to compare idea A (apply discounts per line) with idea B (apply them once per basket). Last sprint the team tried both inside one session, in one checkout, and couldn't tell which edit broke the checkout totals. How should the comparison be set up?",
    options: [
      ["a", "Resume pricing-baseline for idea A, then keep going in the same session for idea B once A's tests have run.", "Both ideas pile into one history and one set of files, which is exactly how last sprint couldn't tell the edits apart."],
      ["b", "Start two fresh sessions with no history, one for each idea, each re-analyzing the discount engine from the start.", "Each idea repeats the verified analysis before its first edit, and nothing keeps the two sets of edits apart either."],
      ["c", "Fork pricing-baseline once per idea with `--fork-session`, each fork in its own git worktree at 9f3.", "Each fork starts from the baseline's history; each worktree is its own copy of the files at 9f3, so the edits never meet."],
      ["d", "Fork idea B from idea A's session after A finishes, so that B can build on what A's attempt learned along the way.", "B then starts with A's turns and A's edits in its history, so the two ideas don't start from the same baseline."],
    ],
    correct: "c",
    explanation: "Resuming appends to a session; forking (`--fork-session`, or `fork_session` / `forkSession` in the Agent SDK) copies its history into a new one. Forks branch the conversation, not the files, so two ideas that edit code each need their own checkout, such as a git worktree made at the baseline commit.",
  },
  {
    id: "migration-review-q-compare", concept: "alternative", objective: "1.7",
    prompt: "A Claude Code session named `search-baseline` holds a verified analysis of a store's product search. Before anyone writes code, the lead wants two written proposals to compare: one for a keyword index and one for vector search. Both must start from the same analysis, and the baseline must stay as it is for later work. Nobody will change code this week. How should the engineer set this up?",
    options: [
      ["a", "Resume search-baseline and ask for both proposals, one after the other, in that same conversation.", "The second proposal is written with the first in its history, and the baseline no longer stays as it was."],
      ["b", "Create two git worktrees, then start a fresh session in each that re-analyzes the search code first.", "Fresh sessions repeat the verified analysis, and the worktrees guard files that nobody is going to edit."],
      ["c", "Fork search-baseline twice with `--fork-session`, one fork per proposal, in the current checkout.", "Each fork starts from the same analysis and the baseline is untouched; nothing edits files, so one checkout is enough."],
      ["d", "Run `/compact` on search-baseline, then paste its summary into two new sessions, one per proposal.", "A summary drops detail the analysis holds, and compacting changes the baseline that had to stay as it was."],
    ],
    correct: "c",
    explanation: "Forking copies a session's history into a new session and leaves the original untouched, so two proposals can grow from one baseline. Forks branch the conversation, not the files; separate worktrees only matter once the branches will edit code.",
  },
  {
    id: "migration-review-q-notes", concept: "context-full", objective: "5.4",
    prompt: "Three hours into tracing a memory leak in an image service, the session holds two confirmed allocation paths, one rejected caching theory and four files not yet inspected. Auto-compaction is close. At 7 a.m. a colleague takes over in a new session and will read only `notes/leak-handoff.md`, which currently says “Almost found it.” What best preserves the investigation for her?",
    options: [
      ["a", "Run `/compact` now with focus instructions to keep the paths and unchecked files, so the summary carries them.", "A focused summary keeps more, once, but it stays inside this session; her new session reads only the notes file."],
      ["b", "Export the whole transcript with `/export` into the notes file, so that nothing the session saw is left out.", "Hours of transcript bury the few facts that matter, with nothing marking what's confirmed, rejected or still open."],
      ["c", "Name the session with `/rename leak-trace` so she can resume it by name and read the history herself.", "She will read only the notes, and by then the session will have compacted, so its history may no longer hold the details."],
      ["d", "Rewrite the notes file: the confirmed paths, the rejected theory and the four open files, under headings.", "A file on disk outlasts every summary and the handover, and the headings tell her what to skip and where to start."],
    ],
    correct: "d",
    explanation: "Long investigations outlive a context window. A scratchpad file outside the conversation, with confirmed, rejected and open items kept apart, survives compaction and handoffs; details that live only in the chat can drop out of each summary.",
  },
  {
    id: "migration-review-q-subagent", concept: "wide-search", objective: "5.4",
    prompt: "An engineer needs every file that calls a deprecated `sendLegacyEmail` function across a 600-file, eight-package repository. His main Claude Code session already holds a release plan and several hours of decisions. A plain grep returns 1,100 matching lines, most of them comments and tests. What should he do to get an accurate list without crowding out the plan?",
    options: [
      ["a", "Have the main session open and read all 600 files itself, so that every finding sits right next to the release plan.", "The reads bury the release plan under hundreds of files, and the session starts mixing up which ones it has checked."],
      ["b", "Ask Claude to use the Explore subagent with the exact scope, returning the files and any it couldn't check.", "The reading happens in the subagent's own context; only the list and its gaps come back, so the main session keeps its plan."],
      ["c", "Fork the main session with `--fork-session`, run the full search inside the fork, then copy the list back by hand.", "A fork is a session, not a subagent: it starts with the same long history and then piles the reading on top of it."],
      ["d", "Run `/clear` to empty the context, run the full search in the same terminal, then paste the release plan back in.", "Clearing throws away hours of decisions that the plan depends on, and the search still fills the session it runs in."],
    ],
    correct: "b",
    explanation: "A subagent starts without the main conversation's history: Claude's hand-off message is all it knows of the task, so the exact scope must be in it. Explore has no edit tools and returns a summary, so the verbose reading never enters the main session.",
  },
  {
    id: "migration-review-q-feedback", concept: "vague-feedback", objective: "3.5",
    prompt: "A reviewer comments on Claude's `parseDate` change for a travel app: “This feels brittle. Make it more robust.” Two bugs are open: an empty string crashed the booking import, and `\"31/02\"` was saved as a real date. The spec says empty means missing, impossible dates are invalid, and any other date is normalised to ISO format. What should go back to Claude?",
    options: [
      ["a", "The reviewer's comment as written, plus a new line in CLAUDE.md telling Claude to prefer defensive, robust code.", "A standing instruction to be robust still gives Claude no failing input or expected result to aim each attempt at."],
      ["b", "A request for a full rewrite plan in plan mode, so the reviewer can approve every change before any edit.", "A plan shows what Claude intends, but it doesn't say which inputs fail or what should come out of them."],
      ["c", "Failing tests from the spec (`\"\"` → missing, `\"31/02\"` → invalid, `\"2026-4-3\"` → `2026-04-03`), rerun to green.", "Concrete inputs with expected results tell each iteration exactly what's wrong, and the tests say when it's fixed."],
      ["d", "A request to wrap every caller of parseDate in try/catch error handling, so that no caller in the app can crash again.", "Catching errors hides the crash but still saves impossible dates, and each caller ends up handling it differently."],
    ],
    correct: "c",
    explanation: "Iterative refinement works best with specific, testable feedback: the input that fails and the result expected, taken from the spec, ideally as tests that fail now. Claude then iterates until they pass, instead of guessing what “robust” means.",
  },
  {
    id: "migration-review-q-red", concept: "vague-feedback", objective: "3.5",
    prompt: "A test table for a shared `parseAmount` function has three rows: one expects `null` to throw, because that is what the code does today; one expects `\"\"` to come back as `\"\"`; one checks a normal amount. The deployed code passes all three rows, yet two bug reports about null and blank amounts are still open. What is wrong with the table?",
    options: [
      ["a", "Its rows copy today's behaviour; taken from the spec, the table would fail now and give Claude a target.", "Rows written from what the code does today pass on the bug; rows from the spec fail until a fix gives the right answers."],
      ["b", "It needs more rows with valid amounts in different formats, so the normal path is covered more thoroughly.", "Neither open bug is on the normal path, so more normal rows still pass on the code that has both bugs."],
      ["c", "It should run only against the new patch, since the deployed code is already known to behave wrongly.", "Running against the deployed code is how you see the table catch the bugs; a table that passes there tests nothing."],
      ["d", "Its expected values should be left empty, so that Claude can infer the right behaviour for each input itself.", "Without expected values nothing tells Claude that null and blank are different states with different right answers."],
    ],
    correct: "a",
    explanation: "Write the failing rows first, with expected outputs from the spec, and confirm they fail on the current code. Then refine until a patch passes them. A table that copies today's behaviour can't tell a fix from the bug.",
  },
  {
    id: "migration-review-q-stale", concept: "stale-session", objective: "1.7",
    prompt: "On Friday the session `inventory-sync` checked eight of eleven warehouse adapter files and recorded a finding for each. Over the weekend a refactor merged 35 commits into `adapters/`, rewriting six of the eight files it had checked and moving three of them to new paths. On Monday the engineer wants the last three files checked and only findings that still hold carried forward. What should she do?",
    options: [
      ["a", "Resume `inventory-sync` and tell it which files changed, so it rechecks those before finishing the last three.", "That's right for one or two changed files; here six of eight were rewritten and three moved, so most of what it carries back is out of date."],
      ["b", "Start a new session from a written summary of what still holds, flagging the six rewritten files to recheck.", "Most of its earlier reads are stale, so a clean session with a reliable summary beats one full of outdated file contents."],
      ["c", "Resume it with `--fork-session`, so the original analysis stays intact while the copy finishes the remaining files.", "A fork copies the same stale reads into a new session; protecting the original doesn't make its findings current."],
      ["d", "Resume it and run `/compact` first, so a fresh summary replaces the old file reads before it carries on.", "A summary of stale reads is still stale, and compaction can drop which findings were tied to which old file."],
    ],
    correct: "b",
    explanation: "Resume when the earlier results mostly hold, and say which files changed. When most of them are stale, after a big merge or days of commits, start a new session and give it a structured summary of what still holds and what must be re-verified.",
  },
  {
    id: "migration-review-q-adaptive", concept: "too-broad", objective: "1.6",
    prompt: "Northwind's billing service has no tests, and nobody on the team can say how its twelve modules depend on each other. A new engineer asks Claude Code to add test coverage to the legacy billing code before a format change reaches it next month. The team wants the riskiest code covered first and expects to learn the structure as the work goes. How should the work be broken down?",
    options: [
      ["a", "Write a fixed chain now: a test pass per module, then an integration pass, and follow it without changes.", "That chain suits work whose structure is known; here nobody knows how the modules depend, so the order can't follow risk."],
      ["b", "Ask for one pass that writes tests for every module at once, then review the whole result as a single change.", "One pass over twelve unknown modules gives a change nobody can review and no way to put the riskiest code first."],
      ["c", "Run a separate pass per file with no overall plan, merging each file's tests as soon as they pass on their own.", "Per-file passes with no map miss the dependencies between modules and leave the risk order to chance."],
      ["d", "Map the modules and how they depend first, rank them by risk, plan the first tests, then adjust the plan as you learn.", "With the structure unknown, the work is decomposed adaptively: map, rank by risk, plan, and change the plan as you learn."],
    ],
    correct: "d",
    explanation: "Decomposition can be a fixed chain when the structure is known, or adaptive when it isn't. Open-ended work on unfamiliar code starts by mapping the structure, then ranks the pieces by risk and adjusts the plan as each step teaches something new.",
  },
];

const people = ["Priya Shah", "Omar Wells", "Leah Brandt", "Tomás Rivera", "Ken Adeyemi", "Sofia Marin", "Jalen Brooks", "Mei Tanaka", "Ravi Patel", "Hugo Lind"];

type Pick = { concept: Concept; returning: boolean };
/**
 * The night the findings kinds unlock (night 3) shows the one real dependency of the mission once by hand: the reconcile
 * trace's handover (context-full) comes second, and later in the same lane its session dies and is picked up
 * (dead-session). The count holds: a dead-session already planned moves, or it takes the place of a pick that isn't new.
 */
function withDependency(picks: readonly Pick[], number: number): readonly Pick[] {
  const at = picks.findIndex(({ concept }) => concept === "context-full");
  if (number !== 3 || at < 0 || picks.length < 4) return picks;
  const rest = picks.filter((_, index) => index !== at);
  const fresh = new Set<string>(content.unlockOrder[2]);
  let deadAt = rest.findIndex(({ concept }) => concept === "dead-session");
  if (deadAt < 0) {
    const replace = [...rest.keys()].reverse().find((index) => !fresh.has(rest[index].concept)) ?? rest.length - 1;
    deadAt = replace;
  }
  const dead: Pick = { concept: "dead-session", returning: rest[deadAt].returning };
  const others = rest.filter((_, index) => index !== deadAt);
  return [others[0], picks[at], others[1], dead, ...others.slice(2)];
}

function tickets(picks: readonly Pick[], number: number, random: () => number): ShiftTicket<Concept, Task>[] {
  const order = shuffle(people, random);
  const planned = withDependency(picks, number);
  const linked = planned !== picks;
  const used = new Set<string>();
  return planned.map(({ concept, returning }, index) => {
    const pick = Math.floor(random() * 12);
    // The dependency night's pair share the reconcile session (reconcile-trace), so the pickup leans on that handover.
    const task = taskFor(concept, linked && (concept === "context-full" || index === 3) ? 0 : pick);
    const customer = order.find((name) => !used.has(name) && !(task.avoid ?? []).includes(name)) ?? order[index % order.length];
    used.add(customer);
    return { id: `mr${number}-t${index + 1}`, concept, returning, customer, line: task.line, kind: "single" as const, items: [task] };
  });
}

export const content: ShiftContent<Concept, Task> = {
  concepts: ["one-liner", "sweeping", "too-broad", "dead-session", "alternative", "stale-session", "context-full", "wide-search", "vague-feedback"],
  unlockOrder: [["one-liner", "sweeping", "too-broad"], ["dead-session", "alternative", "stale-session"], ["context-full", "wide-search", "vague-feedback"]],
  easy: "one-liner",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (name: string, item: Task): DayCustomer<Task> => ({ name, line: item.line, item });

function normal(): DayCustomer<Task>[] {
  serial = 0;
  return [
    customer("Leah Brandt", taskFor("one-liner", 0)),
    customer("Priya Shah", taskFor("sweeping", 2)),
    customer("Tomás Rivera", taskFor("too-broad", 1)),
    customer("Ken Adeyemi", taskFor("dead-session", 1)),
    customer("Mei Tanaka", taskFor("alternative", 1)),
    customer("Ravi Patel", taskFor("context-full", 1)),
    customer("Omar Wells", taskFor("wide-search", 2)),
    customer("Jalen Brooks", taskFor("vague-feedback", 1)),
    customer("Hugo Lind", taskFor("stale-session", 1)),
  ];
}

/** The overnight cutover: two dozen tasks between 8 p.m. and 6 a.m., and the reconcile session dies at 2 a.m. */
function big(): DayCustomer<Task>[] {
  serial = 100;
  const plan: readonly (readonly [Concept, number, string])[] = [
    ["one-liner", 0, "Leah Brandt"], ["too-broad", 0, "Priya Shah"], ["sweeping", 1, "Tomás Rivera"], ["alternative", 0, "Priya Shah"],
    ["wide-search", 0, "Omar Wells"], ["one-liner", 1, "Mei Tanaka"], ["vague-feedback", 0, "Ken Adeyemi"], ["context-full", 1, "Mei Tanaka"],
    ["sweeping", 2, "Ravi Patel"], ["alternative", 1, "Hugo Lind"], ["too-broad", 1, "Jalen Brooks"], ["dead-session", 0, "Omar Wells"],
    ["dead-session", 1, "Sofia Marin"], ["wide-search", 1, "Ravi Patel"], ["vague-feedback", 1, "Leah Brandt"], ["one-liner", 2, "Omar Wells"],
    ["context-full", 0, "Priya Shah"], ["sweeping", 0, "Ken Adeyemi"], ["alternative", 2, "Tomás Rivera"], ["wide-search", 2, "Mei Tanaka"],
    ["vague-feedback", 2, "Hugo Lind"], ["stale-session", 0, "Jalen Brooks"], ["one-liner", 3, "Leah Brandt"], ["context-full", 2, "Omar Wells"],
  ];
  return plan.map(([kind, pick, name]) => customer(name, taskFor(kind, pick)));
}

const cardLines = (task: Task): readonly (readonly [string, string])[] => [
  ["Task", task.id],
  ...(task.where ? [["Touches", task.where] as const] : []),
  ...(task.session ? [["Session", task.session] as const] : []),
  ["Known", task.known],
];

export const migrationReview: MissionPack<Concept, Task, Route, Concept> = {
  id: "migration-review",
  missionId: "release-review",
  replaces: ["release-review"],
  track: "architect-foundations",
  place: "office",
  building: "Northline Systems",
  room: "Migration review room",
  title: "Review the order-system migration",
  objectives: ["1.6", "1.7", "3.4", "3.5", "5.4"],
  people: { brief: priya, summary: priya, why: (concept) => ["1.7", "5.4"].includes(conceptNotes[concept].objective) ? omar : priya, setup: priya, bigDay: omar },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (task) => ({ heading: task.title, lines: cardLines(task), ...(task.comment ? { quote: task.comment } : {}) }),
  context: (ticket) => ticket.items[0].papers,
  copy: {
    person: "Engineer",
    routesLabel: "How Claude goes on",
    itemsLabel: "Tonight's tasks",
    howto: "Read what Claude is about to do and the facts under it, then pick how it goes on.",
    done: "That's the wall clear for tonight. More of the migration tomorrow.",
    back: "Back to the migration review room",
    first: "Last shift ran the whole migration in one session: the label fix folded in, two repair ideas tried on top of each other, and notes that said “Nearly there”. Tonight, you decide how Claude takes on each task.",
    clean: (mission) => `Mission ${mission}. Yesterday every task went the right way and nothing was redone. Let's keep it that way.`,
    // The wall counts rework in minutes of night (lib/missions/night.ts reworkFactor: each minute the pack charges is seven).
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost us ${minutes * 7} minutes of rework on the wall. Some of those tasks are back.`,
    unlock: {
      "dead-session": "New today: sessions run overnight now. Some don't make it to morning, some are days old, and some ideas need trying side by side.",
      "context-full": "New today: the traces are getting long, the reading is getting big, and reviewers have started commenting.",
    },
    closingClean: "Every task went the right way, and nothing anyone learned had to be learned twice. That's the migration working.",
    // No number here: the wall's rework (in the readings beside it) also counts re-checks the pack doesn't charge.
    closingSome: () => "Every red bar on the wall is rework we still owe. Tomorrow will tell us if the right ways stuck.",
    stakeLabel: "Orders lost",
  },
  rules: {
    intro: "You've worked each task by hand. For the cutover Claude works the wall through the night, so it needs your runbook: for each kind of task, how it goes on. Then watch a normal night.",
    kinds: [
      { id: "one-liner", label: "A small, known change", detail: "one file, a line or two, nothing depends on it", sample: taskFor("one-liner", 0) },
      { id: "sweeping", label: "A change nobody has fully mapped", detail: "shared code, and not every place that uses it is known", sample: taskFor("sweeping", 0) },
      { id: "too-broad", label: "A change that's known but huge", detail: "every file found, the parts differ, far too much for one pass", sample: taskFor("too-broad", 0) },
      { id: "dead-session", label: "A session that stopped", detail: "saved history intact, code unchanged since", sample: taskFor("dead-session", 0) },
      { id: "alternative", label: "A second idea from a trusted session", detail: "another idea already editing the same file", sample: taskFor("alternative", 0) },
      { id: "stale-session", label: "A session whose files have changed", detail: "saved history, code rewritten since", sample: taskFor("stale-session", 0) },
      { id: "context-full", label: "Findings that must outlast the session", detail: "hours more work, then someone else takes over", sample: taskFor("context-full", 0) },
      { id: "wide-search", label: "A search that would bury the session", detail: "hundreds of files to read for a short answer", sample: taskFor("wide-search", 0) },
      { id: "vague-feedback", label: "A vague review comment", detail: "no input that fails, no result expected", sample: taskFor("vague-feedback", 0) },
    ],
    // A counter-variant falls under the line whose answer is its key (they only come by hand; check-night asserts it).
    kindOf: (task) => task.ruleKind ?? task.kind,
  },
  day: {
    name: "Migration weekend",
    kind: "Cutover",
    brief: "The order system cuts over tonight. Twenty-four tasks reach the wall between 8 p.m. and 6 a.m., and at 2 a.m. the reconcile session will die mid-trace. Priya has 80 minutes for reviews, and the night's Claude budget is $6.00. Claude works the wall on your runbook. You watch.",
    limits: { staffMinutes: 80, spendCents: 600 },
    routeMinutes: { plan: 5, split: 4, refine: 4, offload: 2, fork: 2 },
    personCents: 15,
    routeCents: { plan: 8, offload: 4, fork: 6, split: 4, refine: 6, resume: 2 },
    handoffRoutes: ["offload"],
    allGoal: "Every task worked the right way",
    stakeGoal: "No orders lost in the cutover",
    normal,
    big,
    held: "Done before six, every order where it should be, and nothing learned twice. Claude keeps this runbook.",
    missed: "We didn't make it. Pick a red bar on the wall to see which runbook line sent it there.",
    replacedName: "Last shift's way",
  },
  scene: { stake: "order-shelf", shape: "night" },
  guide: {
    hand: {
      name: "Tonight",
      goal: "As the clock reaches each task, decide how Claude Code takes it on, so nothing is redone and no orders are lost.",
      talk: [
        { line: "Last shift ran the whole migration in one session. The label fix got folded in, two repair ideas were tried on top of each other, and the notes just said “Nearly there”. The rework pushed everything late, and late costs us orders.", reply: "What comes to me tonight?" },
        { line: "When the clock reaches a task, someone tells you what Claude is about to do, and you choose how it goes on. Each way takes time on the wall. Each lane is one session, with its rack under the clock: import on the left, reconcile in the middle, billing on the right.", reply: "How will I know it went well?" },
        { line: "The wrong way adds rework that pushes everything after it later. A good night is every task worked the right way, nothing redone, and the orders still on the shelf.", reply: "Start tonight's mission" },
      ],
      steps: [
        "Someone tells you what Claude is about to do.",
        "Read the box: the change, the session or the comment, and the facts under it.",
        "Pick how Claude goes on. Every way costs time on the wall; a wrong one costs more later.",
        "Watch the wall: red is rework, and it pushes the rest of that lane later.",
      ],
    },
    setup: {
      name: "The runbook",
      goal: "Write one runbook line for each kind of task, then play a normal night on the wall with every task worked the right way.",
      talk: [
        { line: "For the cutover, Claude works the wall through the night on its own. Nobody will be up to choose for each task, so it needs a runbook: for each kind of task, how it goes on.", reply: "So I write down what I did?" },
        { line: "That's it. One line per kind of task, from what you saw tonight. Then we play a normal night on the wall and see whether anything gets redone.", reply: "Show me the runbook" },
      ],
      steps: [
        "Each page of the runbook is one kind of task.",
        "Choose how that kind goes on, from what you saw on your nights.",
        "With every page chosen, pin it up and run a normal night.",
        "Each red bar names the runbook line that sent it. Change that line and run it again.",
      ],
    },
    bigDay: {
      name: "Migration weekend",
      goal: "Run the overnight cutover on your runbook and meet every goal under “To hold the night”.",
      talk: [
        { line: "The order system cuts over tonight. Twenty-four tasks reach the wall between 8 p.m. and 6 a.m., and Claude works every one on your runbook. Nobody picks for it.", reply: "Anything I should know going in?" },
        { line: "At 2 a.m. the build machine restarts and the reconcile session dies mid-trace. Whatever your runbook says is how it gets picked up.", reply: "What counts as holding the night?" },
        { line: "Done by 6, no orders lost, nothing worked the wrong way, Priya's reviews inside 80 minutes and Claude's spend inside $6. We'll play last shift's way on the same night so you can compare.", reply: "Start the cutover" },
      ],
      steps: [
        "Read the goals under “To hold the night”.",
        "Guess what happens when the reconcile session dies at 2:04. Picking a guess starts the night.",
        "If a goal is missed, each red bar names the runbook line that sent it. Fix that line and run it again.",
      ],
    },
  },
};
