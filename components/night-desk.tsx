"use client";

// Northline's war-room wall: the migration as a night on a timeline (lib/missions/night.ts). The room answers the wall
// (lib/scene/night-room.ts): the wall screen draws every task as a bar in its lane, racks light per lane, the order shelf
// empties as orders are lost, and Priya and Omar work each move (an approval at the wall, a walk to a rack, the notes
// board, the 2:04 crash). Brief: research/mission-briefs/migration-review.md.
//   Tonight (by hand): someone says what Claude is about to do; you pick how it goes on from three answers, each with its
//     minutes on the wall. A wrong one adds red rework that pushes the rest of that lane later.
//   The runbook (Claude's rules): one page per kind of task; then a normal night plays on the wall.
//   Migration weekend (the big day): guess what the 2:04 crash costs, then watch the cutover against the 6 a.m. window.
// Layout A (the conversation box over the room) on all three stages; `?work=panel` keeps the older bottom panel.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, Clock3, Coins, FastForward, Moon, PackageX, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { rulesComplete, replacedRules } from "../lib/missions/kit";
import type { AnyPack, Rules } from "../lib/missions/kit";
import { answerFor, answerSet, answersOf, beatOf, migrationReview as pack } from "../lib/missions/packs/migration-review";
import type { Concept, Route, Task } from "../lib/missions/packs/migration-review";
import {
  clock, crashAt, cutover, cutoverSlots, handSlot, laneFor, laneIndex, lanes, nightGoals, nightLength, nightSoFar, normalNight, normalSlots, ordersOnShelf,
  playNight, playRunbook, reworkOf,
} from "../lib/missions/night";
import type { Bar, HandMove, LaneId, NightResult, Slot } from "../lib/missions/night";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun, MissionTally } from "../lib/missions/storage";
import { completedShifts, localDate, nextShiftNumber, planShift, proofFor, recordShift, shiftAvailableToday } from "../lib/shifts/engine";
import type { Decision, ProofQuestion, ShiftContent, ShiftPlan, ShiftState } from "../lib/shifts/engine";
import { readShiftState, saveShiftState } from "../lib/shifts/storage";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import type { NightBar, NightScene } from "../lib/scene/night-room";
import { GlossaryScope, Glossed } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { MissionHeader, Speaker as KitSpeaker, heldOn, useBigDayRecord, useMissionData, useStage } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanIssue, RunLine } from "./missions/plan-layouts";
import { talkLayout } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import { arranged } from "../lib/missions/arrange";
import { renderCode } from "./shift-panel";
import styles from "./night-desk.module.css";

type Stage = "tonight" | "runbook" | "cutover";
const stageIds = ["tonight", "runbook", "cutover"] as const;
/** The pack's daily content, typed for the shared engine (concepts are plain strings there). */
const content = pack.content as unknown as ShiftContent<string, Task>;
const anyPack = pack as unknown as AnyPack;
const reaction = (night: NightScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, night });
const tally = (result: NightResult): MissionTally => ({ served: result.served, correct: result.correct, staffMinutes: result.reviewMinutes, spendCents: result.spendCents, stake: result.ordersLost });
/** What an answer is called on this kind of task (the old panel and the runbook use the same words as the night by hand). */
const labelOf = (kind: Concept, route: string) => answerFor(kind, route)?.label ?? pack.routes.find(({ id }) => id === route)?.label ?? route;
const priced = (detail: string, minutes: number) => `${detail} · ${minutes} min`;
const kindOrder = pack.content.unlockOrder.flat() as readonly Concept[];
const tabs: readonly (readonly [Stage, string, string])[] = [["tonight", "Tonight", "Open"], ["runbook", "The runbook", "After your first night"], ["cutover", "Migration weekend", "After you write the runbook"]];

// ---- The wall as the room draws it ------------------------------------------------------------------------------------

function barsOf(result: NightResult | null): NightBar[] {
  return (result?.bars ?? []).map((bar) => {
    const deciding = bar.actions.find(({ correct }) => !correct) ?? bar.actions[0];
    return { lane: laneIndex[bar.lane], start: bar.start, end: bar.end, work: bar.work, correct: bar.correct && !bar.missingNeed, lost: bar.ordersLost,
      beat: deciding?.beat, kind: bar.customer.item.kind };
  });
}
/** The wall's span: whole hours, enough for the night so far (a by-hand evening is shorter than the cutover). */
const spanOf = (result: NightResult | null, least = 240) => Math.max(least, Math.ceil(((result?.finish ?? 0) + 25) / 60) * 60);
const notesOf = (bars: readonly Bar[]) => bars.some((bar) => bar.customer.item.kind === "context-full" && bar.correct) ? "filled" as const : "nearly" as const;
/** While a night plays, the latest bar that has started gives the room its beat (who walks where). */
function lastStarted(result: NightResult | null, now: number, run: number): NightScene["last"] {
  const started = (result?.bars ?? []).filter((bar) => bar.start <= now);
  const bar = started.at(-1);
  if (!bar) return null;
  const deciding = bar.actions.find(({ correct }) => !correct) ?? bar.actions[0];
  return { id: run * 1000 + bar.index, beat: deciding?.beat ?? "direct", lane: laneIndex[bar.lane], correct: bar.correct, lost: bar.ordersLost > 0 };
}

/** A night playing on the wall: the needle runs from 8 p.m. to the last bar's end, pausing on the 2:04 crash. */
function useNightPlayback(result: NightResult | null, withCrash: boolean) {
  const [now, setNow] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [crashing, setCrashing] = useState(false);
  const crashed = useRef(false);
  const finish = result ? Math.max(result.finish, 30) : 0;
  useEffect(() => {
    setNow(0); crashed.current = false; setCrashing(false);
    if (!result) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { crashed.current = true; setNow(finish); }
  }, [result, finish]);
  useEffect(() => {
    if (!result || now >= finish || crashing) return;
    const timer = window.setTimeout(() => {
      const next = Math.min(finish, now + 4 * speed);
      if (withCrash && !crashed.current && now < crashAt && next >= crashAt) {
        crashed.current = true;
        setNow(crashAt);
        setCrashing(true);
        window.setTimeout(() => setCrashing(false), speed > 4 ? 700 : 2600);
        return;
      }
      setNow(next);
    }, 40);
    return () => window.clearTimeout(timer);
  }, [result, now, finish, speed, crashing, withCrash]);
  return { now, finished: !!result && now >= finish && !crashing, crashing, speed, setSpeed, skip: () => { crashed.current = true; setCrashing(false); setNow(finish); } };
}

/** The room for a night on the wall at a moment of it. */
function sceneOf(result: NightResult | null, now: number, { rows, span, crash = false, run = 0, highlight = null }: {
  rows: readonly number[]; span: number; crash?: boolean; run?: number; highlight?: string | null;
}): RoomReaction {
  const shown = (result?.bars ?? []).filter((bar) => bar.start <= now);
  return reaction({ now, span, rows, bars: barsOf(result), crash, due: null, last: lastStarted(result, now, run), notes: notesOf(shown.filter((bar) => bar.end <= now)), highlight, night: run });
}

// ---- The desk ----------------------------------------------------------------------------------------------------------

export function NightDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The runbook line the cutover sent you back to fix, so the runbook opens on it.
  const [settingFocus, setSettingFocus] = useState<string | null>(null);
  const { state, save, shifts, setShifts } = useMissionData(anyPack);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const configured = rulesComplete(anyPack, state?.rules);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, configured, !!heldDay(state), stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { tonight: true, runbook: counted > 0 || configured, cutover: configured };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.wall} aria-labelledby="night-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="night-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the war-room wall" label="Northline stages" />
      {stage === "tonight" && <TalkTonight shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} stages={nav}
        onClose={onClose} onNext={() => setStage("runbook")} currentGuide={!!currentGuide} />}
      {stage === "runbook" && <TalkRunbook state={state} save={save} onScene={onScene} onNext={() => setStage("cutover")} footer={progress?.(null)}
        stages={nav} shifts={shifts} focus={settingFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "cutover" && configured && <TalkCutover state={state} save={save} onScene={onScene} onRunbook={(line) => { setSettingFocus(line ?? null); setStage("runbook"); }}
        footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  const panelTabs: readonly [Stage, string, string, typeof Moon][] = tabs.map(([id, name, locked]) => [id, name, locked, Moon]);
  return <GlossaryScope track={pack.track}><section className={styles.wall} aria-labelledby="night-title" data-shift-panel={pack.id} data-dock="bottom">
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="night-title"
      tabs={panelTabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the war-room wall" label="Northline stages" />
    {stage === "tonight" && <Tonight shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} onRunbook={() => setStage("runbook")} />}
    {stage === "runbook" && <Runbook state={state} save={save} onScene={onScene} onCutover={() => setStage("cutover")} footer={progress?.(null)} />}
    {stage === "cutover" && <Cutover state={state} save={save} onScene={onScene} onRunbook={() => setStage("runbook")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: tonight, by hand ------------------------------------------------------------------------------
// What this mission keeps of its own (research/mission-map.md): every answer carries its minutes on the wall, the wall's
// bars are the result, and lateness carries forward in a lane.

const people: Record<string, { role: string; portrait?: string }> = {
  [pack.people.brief.name]: { role: pack.people.brief.role, portrait: pack.people.brief.portrait },
  [pack.people.bigDay.name]: { role: pack.people.bigDay.role, portrait: pack.people.bigDay.portrait },
};
const roleOf = (name: string) => people[name]?.role ?? "Engineer";

/** The box: the change, the session or the comment as the one large thing, two facts, the rest under "More details". */
function ChangePlan({ task, selected }: { task: Task; selected: string }) {
  const route = answersOf(task).find(a => a.route === selected);
  if (!route) return null;
  return <div data-copy>
    <code>{task.where ?? task.session ?? task.id}</code>
    {task.known && <p>Verified so far · {task.known}</p>}
    {route.beat === "split" && task.next && <p>First stage · {task.next.title} · {task.next.where}</p>}
    <p>{route.minutes} min · {route.detail}</p>
  </div>;
}

function boxOf(task: Task): WorkModel["item"] {
  const kind = task.kind === "vague-feedback" ? "Review comment" : task.session ? `Session · ${task.session}` : "The change";
  const headline = task.kind === "vague-feedback" ? `“${task.comment}”` : task.headline ?? task.title;
  return { kind, headline, lines: task.facts, papersLabel: "More details",

    papers: [...task.papers.map(({ title, text }) => ({ title, text })), { title: "The task", text: `${task.id} · ${task.title}${task.session ? ` · session ${task.session}` : ""}${task.comment && task.where ? ` · ${task.where}` : ""}` }] };
}

/** The question, in the words of the real work. Kinds whose boxes look alike share one, so the wording never tells them apart. */
const questions: Record<Concept, string> = {
  "one-liner": "How should Claude take this change on?", sweeping: "How should Claude take this change on?", "too-broad": "How should Claude take this change on?",
  "dead-session": "Where should Claude carry on from?", "stale-session": "Where should Claude carry on from?",
  alternative: "Where should the new idea run?", "context-full": "What should Claude do now?", "wide-search": "What should Claude do now?",
  "vague-feedback": "What should go back to Claude?",
};
/** Where to look, then the rule. Kinds that share their answers share their hints, so a hint never says which it is. */
const changeHints = ["Read “What we know”. Does anything use this that nobody has looked at yet?",
  "Small and known: make it straight away. Shared code with users nobody has found yet: look first and propose before any edit."];
const sessionHints = ["Read “Since it stopped”. Are the files it read still the files in the code today?",
  "Picking a session up brings its old reads back, and Claude works from them. Still true: pick it up. Mostly rewritten: start new from a summary of what still holds."];
// The long-trace and big-reading tasks share their answers, so they share their hints too.
const findingsHints = ["Read “In the chat” and “Next”. Is the risk losing what's already found, or burying the chat under reading?",
  "What must outlast summaries and a new person goes in a file. Reading far bigger than its answer goes to a helper with its own context."];
const hints: Record<Concept, readonly string[]> = {
  "one-liner": changeHints, sweeping: changeHints,
  "too-broad": ["Read “What we know”. Is anything still unknown, or is the problem the size?", "Planning is right for big work. But one pass over many different files misses things mid-way: what did the last single pass do?"],
  "dead-session": sessionHints, "stale-session": sessionHints,
  alternative: ["Read “Running now” and “The new idea”. Will both change the same files?", "A copy of the conversation keeps the two histories apart. Ask what keeps the two sets of edits apart."],
  "context-full": findingsHints, "wide-search": findingsHints,
  "vague-feedback": ["Read the comment. Could Claude tell from it which input fails?", "Feedback Claude can act on names an input and the result expected, ideally as a test that fails now."],
};
/** The rule behind a right move, said after it: the plain words first, then the exam's term. */
const rules: Record<Concept, string> = {
  "one-liner": "Small and known, so it's made straight away. The exam calls this direct execution.",
  sweeping: "Nobody knew every place that uses it, so Claude mapped them and proposed before any edit. That's plan mode.",
  "too-broad": "Known but huge, and the parts differ: plan it in stages, the shared piece first, each part in its own pass, then a check they fit. That's task decomposition.",
  "dead-session": "Nothing it read has changed, so it carries on from its saved history (its latest summary, if it was compacted). That's `claude --resume <name>`.",
  "stale-session": "Most of what it read was rewritten, so a new session starts from a summary of what still holds. If only a file or two changed, pick it up and say which.",
  alternative: "A copy of the session (a fork: `--fork-session` or `/branch`) with its own files (a git worktree). A fork copies the chat, not the files.",
  "context-full": "Checked, ruled out and still open, written in a file: it outlasts every summary and the handover. That's a scratchpad file.",
  "wide-search": "A helper Claude (a subagent) starts without this chat's history, so Claude's hand-off names the exact scope; only the answer comes back. Claude Code's Explore subagent does this, with no edit tools.",
  "vague-feedback": "Concrete inputs and expected results, as failing tests Claude reruns. That's test-driven refinement.",
};
function ruleOf(concept: string, task?: Task) {
  // A counter-variant or a staged change's first stage has its own rule (the kind's would be about other facts).
  if (task?.rule) return task.rule;
  if (concept === "dead-session" && task?.session) {
    const base = `Nothing it read has changed, so it carries on from its saved history (its latest summary, if it was compacted): \`claude --resume ${task.session}\``;
    return task.done ? `${base}, told what changed.` : `${base}.`;
  }
  return rules[concept as Concept];
}
/** Why a miss went wrong, built from this task's own facts and the answer picked. */
function missOf(task: Task, route: string): string {
  // The result line above it already says what happened with this task's facts; this says why, in about twenty words.
  const own = task.why?.[route as Route];
  if (own) return own;
  switch (task.kind) {
    case "one-liner": return `A change that small and that well known is made straight away; ${route === "plan" ? "looking first" : "stages"} only added a wait.`;
    case "sweeping": return `Nobody had found every place that uses it, so ${route === "direct" ? "nothing should be edited yet" : "there was nothing to cut into stages"}. Look first, propose, and edit once it's approved.`;
    case "too-broad": return route === "direct"
      ? "Made in one go, that's one pass over every file, and one pass that size misses things mid-way. Plan it in stages, the shared piece first."
      : "Everything it touches was found, so planning was right. But one pass over that many different files misses breaks mid-way: plan it in stages.";
    case "dead-session": return route === "fork"
      ? "Nothing needed keeping apart, so a copy with its own files was set up for nothing. Pick the session back up."
      : `What it found still holds, so a new session only re-checks it. Pick the session back up${task.session ? ` with \`claude --resume ${task.session}\`` : ""}.`;
    case "stale-session": return route === "fork"
      ? "A copy carries the same out-of-date reads and works from them. Start a new session from a summary of what still holds."
      : "Picking it up brings back reads of files that were rewritten since. Start a new session from a summary of what still holds.";
    case "alternative": return route === "resume"
      ? "In the saved session, the new idea joined that history and edited the same file. A copy with its own files keeps both apart."
      : "A copy keeps the histories apart, not the files: in one folder, both edited the same file. Give the copy its own files too.";
    case "context-full": return route === "direct"
      ? "A focused compact keeps what you name, once. Over more hours and a handover, anything only in the chat drifts out; a file outlasts both."
      : "A helper reports back into this same chat, so nothing is written down for whoever's next. What must survive goes in a file.";
    case "wide-search": return route === "direct"
      ? "Compacting only makes room: the reading still happens in this chat. Reading this big for a short answer goes to a helper Claude with its own context."
      : "Nothing is found yet, so a notes file has nothing to hold, and the reading still happens in this chat. Give reading this big to a helper Claude.";
    case "vague-feedback": return `“${task.comment}” doesn't say which input fails or what should come out.${route === "plan" ? " A plan doesn't either." : ""} Send failing inputs and expected results, as tests.`;
  }
}
/** What to look for on each kind, in the day's recap while its exam questions are open (never the rule). */
const clues: Record<Concept, string> = {
  "one-liner": "Whether anything could depend on the change that isn't on the screen.", sweeping: "Whether anyone knows everything that uses it.",
  "too-broad": "Whether the shape is known, and whether the parts differ.", "dead-session": "Whether what the session found is still true.",
  "stale-session": "Whether the files it read are still the files in the code.", alternative: "Whether both ideas will change the same files.",
  "context-full": "How long the work runs, and who carries on.", "wide-search": "The size of the reading against the size of what's wanted.",
  "vague-feedback": "Whether the comment already says which input fails.",
};
const practise: Record<Concept, string> = {
  "one-liner": "a small, known change", sweeping: "a change where nobody knows everything that uses it", "too-broad": "a change too big for one pass",
  "dead-session": "a session that stopped", alternative: "a second idea from a trusted session", "stale-session": "a session whose files have changed",
  "context-full": "findings about to be lost", "wide-search": "a search that would bury the session", "vague-feedback": "a vague review comment",
};
// CCAR-F has guide v1.1 only (no December guide), so no crosswalk: each code is its own (brief §1).
// The day's recap shows rules as plain text, so the code marks come off there.
const skillCopy = { practise, rule: (concept: string) => rules[concept as Concept].replace(/`/g, "") };
/** The lane (and rack) a task by hand runs in: its session's own lane, else import and billing in turn (lib/missions/night.ts). */
const rackOf = (task: Task, entry: number): LaneId => laneFor(task, entry);
/** The racks by where they stand as the camera sees them, and by name (the briefing introduces them the same way). */
const rackName: Record<LaneId, string> = { import: "the left rack, import", reconcile: "the middle rack, reconcile", billing: "the right rack, billing" };
const laneWord: Record<LaneId, string> = { import: "Import", reconcile: "Reconcile", billing: "Billing" };
/** Where to look in the room while the result is read: the move's own beat when it went right, the red otherwise. */
function watchOf(task: Task, route: string, lane: LaneId): string {
  // The room frames the same place (lib/scene/night-room.ts focus): the shelf, the flashing rack, or the wall.
  if (route !== pack.correctRoute(task)) return pack.consequence(task, route as Route).stake
    ? "Watch the order shelf: a box goes for every five orders lost."
    : beatOf(task, route) === "fork-shared" ? `Watch ${rackName[lane]}: its COPY panel and lights flash red together.`
    : `Watch the ${laneWord[lane]} row on the wall: red is rework, and it pushes the rest of that lane later.`;
  switch (beatOf(task, route)) {
    case "plan": return "Watch Priya at the wall: the grey start of the bar is the wait for her approval.";
    case "split": return "Watch the wall: the bar runs in stages, with a green check at the end.";
    case "resume": return `Watch Omar at ${rackName[lane]}: its lights come back on.`;
    case "fork": return `Watch ${rackName[lane]}: its COPY panel lights up, with a crate of its own files beside it.`;
    case "fork-shared": return `Watch ${rackName[lane]}: its COPY panel lights up, and no crate: the same files.`;
    case "fresh": return `Watch ${rackName[lane]}: its lights go dark, then come back white.`;
    case "notes": return "Watch Priya at the notes board, left of the racks.";
    case "subagent": return "Watch the blue HELPER strip on top of the right rack.";
    case "refine": return "Watch the wall: the dots on the bar turn green as the tests pass.";
    default: return "Watch the wall: the bar starts at once, with no wait.";
  }
}
const entryOf = (ticketId: string) => Number(ticketId.split("-t").at(-1)) - 1;
const moves = (done: readonly HandDone<Task>[]): HandMove[] => done.map(({ item, route, correct, entry }) => ({ item, route, correct, entry }));

function TalkTonight({ shifts, onRecorded, onScene, progress, first, stages, onClose, onNext, currentGuide }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; stages: StageNav; onClose: () => void; onNext: () => void; currentGuide: boolean;
}) {
  // The moves and the night folded from them, as of the latest render (the result line and the numbers read them).
  const doneRef = useRef<readonly HandDone<Task>[]>([]);
  const foldRef = useRef<ReturnType<typeof nightSoFar> | null>(null);
  const story = useMemo<HandStory<Task>>(() => ({
    title: "Tonight",
    open: "Start tonight's migration",
    icon: <Moon size={16} aria-hidden="true" />,
    intro: "As each task reaches the wall, you choose how Claude goes on.",
    unit: { one: "task", many: "tasks" },
    returning: "Another evening of the migration. Tasks reach the wall as the clock runs; you decide how Claude takes each one on.",
    conceptOf: (task) => task.kind,
    speaker: (task, ticket) => ({ name: ticket.customer, role: roleOf(ticket.customer), portrait: people[ticket.customer]?.portrait, line: task.say }),
    box: (task) => boxOf(task),
    question: (task) => questions[task.kind],
    // Every answer keeps its minutes on the wall; the order is shuffled per task, so a place never gives it away.
    preview: (task, route) => <ChangePlan task={task} selected={route} />,
    answers: (task) => arranged(task.id, answersOf(task), ({ route }) => route)
      .map(({ route, label, detail, minutes }) => ({ key: route, route, label, detail: priced(detail, minutes) })),
    hints: (task) => task.hints ?? hints[task.kind],
    rightRule: (concept, task) => ruleOf(concept, task),
    missNote: (task, _concept, route) => missOf(task, route),
    // Whoever explains it is never the person the task names (Omar can't tell you Omar takes over at six).
    why: (concept, task) => {
      const usual = pack.people.why(concept as Concept);
      const other = usual.name === pack.people.brief.name ? pack.people.bigDay : pack.people.brief;
      const named = [task.say, ...task.facts.flat()].join(" ").includes(usual.name.split(" ")[0]);
      return named ? other : usual;
    },
    clue: (concept) => clues[concept as Concept],
    // The one real dependency of the night: a session picked up after its handover leans on what was written down.
    resultNote: (task, route) => {
      if (task.kind !== "dead-session" || route !== pack.correctRoute(task)) return undefined;
      const handover = doneRef.current.filter(({ item }) => item.kind === "context-full" && item.session === task.session).at(-1);
      const at = handover && foldRef.current?.result.bars.find(({ index }) => index === handover.entry)?.start;
      if (!handover || at === undefined) return undefined;
      return handover.correct ? `The notes written at ${clock(at)} told it what was already ruled out.`
        : `But nothing was written down at ${clock(at)}, and its latest summary had dropped the ruled-out theory, so it spent half an hour re-checking it.`;
    },
    watch: (task, route) => {
      const entry = doneRef.current.at(-1)?.entry ?? 0;
      return watchOf(task, route, rackOf(task, entry));
    },
    readings: () => {
      const fold = foldRef.current;
      if (!fold) return [];
      const rework = reworkOf(fold.result);
      // Lanes run side by side, so a task can start before the one just read finished: the reading names its lane (as the
      // wall clock does), so a time earlier than the last one reads as another lane, not the clock running back.
      const lane = fold.due?.lane ?? (doneRef.current.length ? fold.latest?.lane : undefined);
      return [lane ? { label: `${laneWord[lane]} lane`, value: `${fold.due ? "starts" : "done at"} ${clock(fold.now)}` } : { label: "Night", value: clock(fold.now) },
        ...(rework ? [{ label: "Rework", value: `${rework} min`, bad: true }] : []),
        ...(fold.result.ordersLost ? [{ label: "", value: `${fold.result.ordersLost} orders lost`, bad: true }] : [])];
    },
    scene: ({ done, current, reviewing, base }) => {
      doneRef.current = done;
      const fold = nightSoFar(moves(done), current ? { item: current.item, entry: entryOf(current.ticket.id) } : null, reviewing);
      foldRef.current = fold;
      const lastMove = done.at(-1);
      const lastLane = lastMove ? laneIndex[rackOf(lastMove.item, lastMove.entry)] : 0;
      const clockLane = fold.due ? laneIndex[fold.due.lane] : reviewing && fold.latest ? laneIndex[fold.latest.lane] : null;
      return reaction({
        now: fold.now, span: spanOf(fold.result), rows: [0, 1, 2], bars: barsOf(fold.result), crash: false, clockLane,
        due: fold.due ? { lane: laneIndex[fold.due.lane], at: fold.due.at } : null,
        last: lastMove ? { id: base + done.length, beat: beatOf(lastMove.item, lastMove.route), lane: lastLane, correct: lastMove.correct,
          lost: !!pack.consequence(lastMove.item, lastMove.route as Route).stake } : null,
        notes: done.some(({ item, correct }) => item.kind === "context-full" && correct) ? "filled" : "nearly",
        night: base, reviewing,
      });
    },
    next: "Write the runbook",
    skills: skillCopy,
  }), []);
  return <TalkHand<Task> pack={anyPack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={onScene} progress={progress}
    first={first} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

// ---- Layout A, stage 2: the runbook, one kind of task a page --------------------------------------------------------------

type Page = { name: string; line: string; question: string; hint: string };
const pages: Record<Concept, Page> = {
  "one-liner": { name: "Small changes", line: "Label fixes, typos, one setting. They come up all night.",
    question: "How should Claude take on a small change nothing depends on?", hint: "Think of the label fix: did anything depend on it?" },
  sweeping: { name: "Changes nobody has mapped", line: "Shared code where nobody knows every place that uses it yet.",
    question: "How should Claude take on a change whose users aren't all known?", hint: "Remember the change to the shared reference cleaner. What did nobody know yet?" },
  "too-broad": { name: "Huge changes", line: "Whole-system tickets: every file found, the parts differ, far too much for one pass.",
    question: "How should Claude take on a change that's known but huge?", hint: "The last try was one pass over 60 files. What did it miss?" },
  "dead-session": { name: "Stopped sessions", line: "Sessions die at night: restarts, sleep, dropped VPNs. Usually the code doesn't move.",
    question: "A session stopped and nothing changed since. Where does Claude carry on from?", hint: "Think of a session that died mid-trace: was what it found still true?" },
  alternative: { name: "Second ideas", line: "Tonight's second ideas come from a session we trust, while the first is still changing code.",
    question: "Where should Claude try a second idea while the first is still running?", hint: "Last shift tried both ideas in one folder. Could anyone tell which broke the run?" },
  "stale-session": { name: "Out-of-date sessions", line: "Some saved sessions are days old, and the code has moved under them.",
    question: "Most of what a saved session read has been rewritten. Where does Claude carry on from?", hint: "Would you trust a session's reads of a file that's been rewritten since?" },
  "context-full": { name: "Findings to keep", line: "Long traces that run for hours, and that someone else will pick up.",
    question: "A session will run for hours yet, then change hands. What should Claude do now?", hint: "When the next person took over, what could they still find?" },
  "wide-search": { name: "Big searches", line: "Searches across hundreds of files, for a short answer.",
    question: "Claude has hundreds of files to read for a short answer. What should it do?", hint: "How long was the answer, and how much reading did it take?" },
  "vague-feedback": { name: "Vague comments", line: "Review comments like “make it more robust”.",
    question: "What goes back to Claude after a comment like that?", hint: "“Make it robust”: could Claude tell which input fails?" },
};
const pageNames = Object.fromEntries(kindOrder.map((kind) => [kind, pages[kind].name]));

/** What went the wrong way on a run, grouped by the runbook line that sent it (a pickup with nothing written down is the notes line's). */
function issuesOf(result: NightResult | null, withNeeds: boolean): PlanIssue[] {
  const grouped = new Map<string, PlanIssue>();
  for (const bar of result?.bars ?? []) {
    const wrongMove = bar.actions.find(({ correct }) => !correct);
    const blame = wrongMove ? { setting: wrongMove.task.kind as string, what: wrongMove.text, because: "" }
      : withNeeds && bar.missingNeed ? { setting: "context-full", what: bar.missingNeed, because: "The 2:04 pickup had no notes to lean on." } : null;
    if (!blame) continue;
    const key = blame.setting + blame.because;
    const entry = grouped.get(key);
    if (entry) entry.count += 1; else grouped.set(key, { setting: blame.setting, count: 1, what: blame.what, because: blame.because });
  }
  return [...grouped.values()].sort((left, right) => kindOrder.indexOf(left.setting as Concept) - kindOrder.indexOf(right.setting as Concept));
}
/** At most this many runbook lines are blamed at once: fix those, run again, and the next ones show (one decision at a time). */
const issuesShown = 3;
const runSay = (result: NightResult, lines: number) => result.correct === result.served
  ? "Every task went the right way. The cutover is when it counts: twenty-four tasks, and a session that won't make it to morning."
  : lines > issuesShown
    ? `A normal night: ${result.correct} of ${result.served} tasks went the right way. ${lines} runbook lines sent red bars; here are the first ${issuesShown}.`
    : `A normal night: ${result.correct} of ${result.served} tasks went the right way. Each red bar names the runbook line that sent it.`;
/** The run's numbers in one line. */
function runLines(result: NightResult, now: number, finished: boolean): RunLine[] {
  const shown = result.bars.filter((bar) => bar.start <= now);
  const rework = shown.reduce((sum, bar) => sum + Math.max(0, Math.min(now, bar.end) - (bar.start + bar.work)), 0);
  const lost = Math.min(ordersOnShelf, shown.filter((bar) => bar.start + bar.work <= now).reduce((sum, bar) => sum + bar.ordersLost, 0));
  return [finished ? { label: "Night finished", value: clock(result.finish) } : { label: "Night", value: clock(now) },
    ...(rework ? [{ label: "Rework", value: `${Math.round(rework)} min`, bad: true }] : []),
    ...(lost ? [{ label: "", value: `${lost} orders lost`, bad: true }] : [])];
}

function TalkRunbook({ state, save, onScene, onNext, footer, stages, shifts, focus, onClose, currentGuide }: {
  state: MissionRulesState; save: (next: MissionRulesState) => void; onScene: (scene: RoomReaction | null) => void; onNext: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Rules>(pack.id, state.rules);
  const [viewing, setViewing] = useState<string | null>(null);
  const [run, setRun] = useState<{ id: number; result: NightResult } | null>(null);
  const [lastRun, setLastRun] = useState<NightResult | null>(null);
  const playback = useNightPlayback(run?.result ?? null, false);
  // Before a run, the wall shows the last run (if any) with the open page's bars outlined.
  const scene = useMemo(() => run ? sceneOf(run.result, playback.now, { rows: [0, 2], span: spanOf(run.result, 300), run: run.id })
    : sceneOf(lastRun, lastRun?.finish ?? 0, { rows: [0, 2], span: spanOf(lastRun, 300), run: 0, highlight: viewing }), [run, playback.now, lastRun, viewing]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  const configured = rulesComplete(anyPack, state.rules);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const view = useCallback((id: string) => setViewing(id), []);
  // A learner who wrote the runbook before the stale-session line existed: everything else is kept, and that page says so.
  const newLine = !configured && kindOrder.filter((kind) => !state.rules[kind]).length === 1 && !state.rules["stale-session"];

  function start() {
    if (!rulesComplete(anyPack, draft)) return;
    const night = playRunbook(draft, normalNight(), normalSlots, false);
    const before = playRunbook(replacedRules(anyPack), normalNight(), normalSlots, false);
    const attempt: MissionRun = { id: `normal-${Date.now()}`, day: "normal", date: localDate(), passed: night.correct === night.served && night.ordersLost === 0, ...tally(night), baseline: tally(before) };
    save({ ...state, rules: draft, attempts: [...state.attempts, attempt] });
    setRun({ id: Date.now() % 100_000, result: night });
    setLastRun(night);
  }
  const shown = run ? run.result.bars.filter((bar) => bar.end <= playback.now).length : 0;
  const job = anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The runbook" stages={stages} job={job} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={view} met={met}
      start={newLine ? kindOrder.indexOf("stale-session") : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Pin it up and run a normal night", rerun: "Run the night again", next: "Go to migration weekend", skip: "Skip to the end", today: "Last shift's way", room: "Where it shows", change: "Change the runbook" }}
      settings={kindOrder.map((kind) => {
        const sample = pack.rules.kinds.find(({ id }) => id === kind)!.sample;
        return {
          id: kind, name: pages[kind].name, room: "the wall", question: pages[kind].question,
          line: kind === "stale-session" && newLine ? "One new line tonight: sessions whose files changed. The rest of your runbook is as you left it." : pages[kind].line,
          skill: { code: kit.objectiveOf(kind), name: kit.tag(kind).name },
          hints: [pages[kind].hint],
          options: arranged(`runbook-${kind}`, answerSet[kind], ({ route }) => route).map(({ route, label, detail, minutes }) => ({ id: route, label, detail: priced(detail, minutes) })),
          // No "last shift's way" tag on the answers: it marked one wrong answer on eight pages of nine, so it told the key.
          picked: draft[kind] ?? "",
          sample: { ...boxOf(sample), concept: kind },
        };
      })}
      onPick={(kind, route) => setDraft((rules) => ({ ...rules, [kind]: route }))}
      run={run ? { finished: playback.finished, shown, total: run.result.served, right: run.result.correct,
        lines: runLines(run.result, playback.now, playback.finished),
        say: playback.finished ? runSay(run.result, issuesOf(run.result, false).length) : "Claude is working the wall on your runbook. Watch the lanes." } : null}
      issues={run && playback.finished ? issuesOf(run.result, false).slice(0, issuesShown) : []}
      onRun={start} onSkip={playback.skip} onEdit={() => setRun(null)} onNext={onNext} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: migration weekend ------------------------------------------------------------------------------

const guesses = [
  { id: "pickup", label: "It picks up where it stopped", detail: "In minutes, with what it found" },
  { id: "recheck", label: "It re-checks what it already ruled out", detail: "About half an hour lost" },
  { id: "restart", label: "It starts the trace again from nothing", detail: "The lane runs late" },
];
function crashGuess(result: NightResult) {
  const bar = result.bars.find(({ crash }) => crash);
  const id = bar && bar.correct && !bar.missingNeed ? "pickup" : bar && bar.correct ? "recheck" : "restart";
  const text = id === "pickup" ? "It picked up where it stopped: your notes line had written down what it knew at 1:20."
    : id === "recheck" ? "It re-checked for half an hour: the 1:25 summary had dropped the ruled-out theory, and nothing was written down at 1:20."
    : "It started again: your runbook didn't pick the saved session back up.";
  return { id, text };
}
function liveLines(result: NightResult, now: number): RunLine[] {
  const finished = result.bars.filter((bar) => bar.end <= now);
  const lost = Math.min(ordersOnShelf, result.bars.filter((bar) => bar.start + bar.work <= now).reduce((sum, bar) => sum + bar.ordersLost, 0));
  const review = finished.reduce((sum, bar) => sum + bar.actions.reduce((inner, { route, correct, task }) => inner + (pack.day.routeMinutes[route] ?? 0) + (correct ? 0 : pack.consequence(task, route).minutes), 0), 0);
  const spend = finished.reduce((sum, bar) => sum + pack.day.personCents + bar.actions.reduce((inner, { route, task }) => inner + (pack.day.routeCents[route] ?? 0) + (pack.consequence(task, route).cents ?? 0), 0), 0);
  const { staffMinutes, spendCents } = pack.day.limits;
  return [{ label: "Night", value: clock(now), bad: now > nightLength },
    { label: "Orders on the shelf", value: `${ordersOnShelf - lost}`, of: `${ordersOnShelf}`, bad: lost > 0 },
    { label: "Priya's review", value: `${review}`, of: `${staffMinutes} min`, bad: review > staffMinutes },
    { label: "Spend", value: formatCents(spend), of: formatCents(spendCents), bad: spend > spendCents }];
}

function TalkCutover({ state, save, onScene, onRunbook, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  state: MissionRulesState; save: (next: MissionRulesState) => void; onScene: (scene: RoomReaction | null) => void; onRunbook: (line?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [night, setNight] = useState<{ id: number; result: NightResult; old: NightResult } | null>(null);
  const playback = useNightPlayback(night?.result ?? null, true);
  const record = useCallback((run: MissionRun) => save({ ...state, attempts: [...state.attempts, run] }), [save, state]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const held = heldDay(state);
  const scene = useMemo(() => sceneOf(night?.result ?? null, playback.now, { rows: [0, 1, 2], span: nightLength + 60, crash: playback.crashing, run: night?.id ?? 0 }),
    [night, playback.now, playback.crashing]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const omar = pack.people.bigDay;
  const rulesNow = state.rules as Record<string, string>;

  function start() {
    const result = playRunbook(rulesNow, cutover(), cutoverSlots);
    const old = playRunbook(replacedRules(anyPack), cutover(), cutoverSlots);
    pending.current = { id: `big-${Date.now()}`, day: "big", date: localDate(), passed: result.passed, ...tally(result), baseline: tally(old) };
    setNight({ id: Date.now() % 100_000, result, old });
  }
  const latestBar = night?.result.bars.filter((bar) => bar.end <= playback.now).at(-1);
  const latest = playback.crashing ? "2:04 a.m. The build machine just restarted and took the reconcile session with it. It was summarized at 1:25."
    : latestBar ? latestBar.missingNeed ?? latestBar.actions.at(-1)?.text : undefined;
  const finished = night && playback.finished ? (() => {
    const { result, old } = night;
    const checked = crashGuess(result);
    const rework = reworkOf(old);
    return {
      passed: result.passed,
      headline: !result.passed ? <>The cutover didn&apos;t hold. Each red bar names the runbook line that sent it.</>
        : old.finish > nightLength
        ? <>Last shift&apos;s way finished at {clock(old.finish)} with {old.ordersLost} of {ordersOnShelf} orders lost. Yours was done by {clock(result.finish)} with every order on the shelf.</>
        : <>Your runbook held the cutover.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} right` }, { label: "Night finished", value: clock(result.finish), bad: result.finish > nightLength },
        ...liveLines(result, result.finish).slice(1)],
      old: `Last shift's way, same night: ${old.served - old.correct} tasks the wrong way, ${rework >= 120 ? `about ${Math.round(rework / 60)} hours` : `${rework} minutes`} of rework, ${old.reviewMinutes} minutes of Priya's review.`,
      guess: guess ? { right: guess === checked.id, text: checked.text } : undefined,
      goals: result.goals,
      issues: issuesOf(result, true).slice(0, issuesShown),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!night} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Migration weekend" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={pageNames}
      words={{ running: "Claude works the wall on your runbook.", skip: "Skip to morning", guess: "Before the night starts: when the reconcile session dies at 2:04, what happens?",
        guessNote: "Not scored. Picking one starts the night.", again: "Run the night again", goals: "To hold the night", plan: "Your runbook", parts: "lines", change: "Fix the runbook" }}
      person={finished ? { name: omar.name, role: omar.role, portrait: omar.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: omar.name, role: omar.role, portrait: omar.portrait, line: "The order system cuts over tonight. Claude works all twenty-four tasks on your runbook." }}
      before={night ? null : { goals: nightGoals, plan: kindOrder.map((kind) => ({ name: pages[kind].name, value: labelOf(kind, rulesNow[kind]) })),
        // The crash note is what makes the guess answerable, so it shows on every run, held or not.
        note: `${held ? `Your runbook held on ${heldOn(held.date)}. ` : ""}Just after 1:20 a.m. the reconcile session is squeezed into a summary. At 2:04 the build machine restarts and it dies mid-trace.`,
        guesses, onGuess: (id) => { setGuess(id); start(); } }}
      running={night && !playback.finished ? { lines: liveLines(night.result, playback.now), shown: night.result.bars.filter((bar) => bar.end <= playback.now).length,
        total: night.result.served, latest } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setNight(null); setGuess(null); }} onPlan={onRunbook} progress={footer} />
  </>;
}

// ---- The old panel (`?work=panel`), kept for comparison -----------------------------------------------------------------

/** The older panel's room: a night at a moment of it, on the wall. */
const panelScene = (result: NightResult | null, now: number, crashing: boolean, threeLanes: boolean) =>
  sceneOf(result, now, { rows: threeLanes ? [0, 1, 2] : [0, 2], span: threeLanes ? nightLength + 60 : spanOf(result, 240), crash: crashing });

function Timeline({ result, now, laneIds, span, selected, onSelect, showCrash, ghost }: {
  result: NightResult | null; now: number; laneIds: readonly LaneId[]; span: number; selected?: number | null; onSelect?: (bar: Bar) => void; showCrash?: boolean;
  ghost?: readonly { index: number; lane: LaneId; at: number; label: string; active?: boolean }[];
}) {
  const x = (minute: number) => `${Math.max(0, Math.min(100, minute / span * 100))}%`;
  const hours = Array.from({ length: Math.floor(span / 60) + 1 }, (_, index) => index * 60);
  return <div className={styles.timeline} role="group" aria-label="The night on the wall">
    <div className={styles.hours} aria-hidden="true">
      {hours.map((minute) => <span key={minute} style={{ left: x(minute) }}>{clock(minute).replace(":00", "").replace(" a.m.", "a").replace(" p.m.", "p")}</span>)}
    </div>
    {laneIds.map((laneId) => {
      const lane = lanes.find(({ id }) => id === laneId)!;
      return <div key={laneId} className={styles.lane}>
        <span className={styles.laneName}>{lane.label}</span>
        <div className={styles.track}>
          {hours.map((minute) => <span key={minute} className={styles.tick} style={{ left: x(minute) }} />)}
          {ghost?.filter((entry) => entry.lane === laneId).map((entry) => <span key={`g${entry.index}`} className={styles.ghost} data-active={entry.active || undefined}
            style={{ left: x(entry.at), width: x(28) }} title={entry.label} />)}
          {result?.bars.filter((bar) => bar.lane === laneId && bar.start <= now).map((bar) => {
            const workEnd = Math.min(now, bar.start + bar.work);
            const end = Math.min(now, bar.end);
            const late = bar.start > bar.scheduled;
            return <button key={bar.index} type="button" className={styles.bar} data-correct={bar.correct && !bar.missingNeed} data-selected={selected === bar.index || undefined}
              style={{ left: x(bar.start), width: x(end - bar.start) }} onClick={() => onSelect?.(bar)} disabled={!onSelect}
              aria-label={`${bar.customer.item.title}: ${bar.actions.map(({ task, route }) => labelOf(task.kind, route)).join(", then ")}${bar.correct ? "" : ", with rework"}${late ? `, started ${bar.start - bar.scheduled} min late` : ""}`}>
              <span className={styles.barWork} style={{ width: `${(workEnd - bar.start) / Math.max(1, end - bar.start) * 100}%` }} />
              {late && <span className={styles.late} style={{ width: `${(bar.start - bar.scheduled) / Math.max(1, end - bar.start) * 100}%` }} />}
              {bar.ordersLost > 0 && bar.start + bar.work <= now && <span className={styles.lostMark} aria-hidden="true">−{bar.ordersLost}</span>}
            </button>;
          })}
        </div>
      </div>;
    })}
    {showCrash && <span className={styles.crashLine} style={{ left: `calc(var(--lane-label) + (100% - var(--lane-label)) * ${crashAt / span})` }} aria-hidden="true"><span>2:04</span></span>}
    {span >= nightLength && <span className={styles.deadline} aria-hidden="true"><span>6:00 cutover window</span></span>}
    <span className={styles.needle} style={{ left: `calc(var(--lane-label) + (100% - var(--lane-label)) * ${Math.min(1, now / span)})` }} aria-hidden="true" />
  </div>;
}

function BarDetail({ bar, onClose }: { bar: Bar; onClose: () => void }) {
  const wrong = bar.actions.find(({ correct }) => !correct);
  return <div className={styles.detail} role="status">
    <header><strong>{bar.customer.item.title}</strong><button type="button" className={styles.iconButton} onClick={onClose} aria-label="Close the task"><X size={16} aria-hidden="true" /></button></header>
    <p className={styles.muted}>{lanes.find(({ id }) => id === bar.lane)!.label} · {clock(bar.start)}–{clock(bar.end)}{bar.start > bar.scheduled ? ` · started ${bar.start - bar.scheduled} min late` : ""}</p>
    <ol className={styles.steps}>{bar.actions.map(({ task, route, correct, text }) => <li key={task.id} data-correct={correct}>
      <strong>{labelOf(task.kind, route)}</strong> <span><Glossed text={text} /></span>
    </li>)}</ol>
    {bar.missingNeed && <p className={styles.warn}>{bar.missingNeed}</p>}
    {wrong && <p className={styles.why}><strong>{pack.people.why(wrong.task.kind).name.split(" ")[0]}: {pack.content.conceptNotes[wrong.task.kind].title}.</strong> <Glossed text={missOf(wrong.task, wrong.route)} /></p>}
  </div>;
}

function Speaker({ who, text }: { who: "priya" | "omar"; text: string }) {
  return <KitSpeaker person={who === "priya" ? pack.people.setup : pack.people.bigDay} text={text} />;
}

function Meters({ result, now, limits = true }: { result: NightResult | null; now: number; limits?: boolean }) {
  const bars = result?.bars.filter((bar) => bar.start <= now) ?? [];
  const lost = Math.min(ordersOnShelf, bars.filter((bar) => bar.start + bar.work <= now).reduce((sum, bar) => sum + bar.ordersLost, 0));
  const lines = result ? liveLines(result, now) : [];
  return <dl className={styles.meters} aria-live="polite">
    <div><dt><Clock3 size={14} aria-hidden="true" /> Night</dt><dd className={styles.clock}>{clock(now)}</dd></div>
    <div data-bad={lost > 0 || undefined}><dt><PackageX size={14} aria-hidden="true" /> Orders on the shelf</dt><dd>{ordersOnShelf - lost} / {ordersOnShelf}</dd></div>
    {limits && lines[2] && <div data-bad={lines[2].bad || undefined}><dt>Priya&apos;s review</dt><dd>{lines[2].value} / {lines[2].of}</dd></div>}
    {limits && lines[3] && <div data-bad={lines[3].bad || undefined}><dt><Coins size={14} aria-hidden="true" /> Spend</dt><dd>{lines[3].value} / {lines[3].of}</dd></div>}
  </dl>;
}

function Tonight({ shifts, onRecorded, onScene, progress, first, onRunbook }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode; first: boolean; onRunbook: () => void;
}) {
  type Phase = "brief" | "night" | "done";
  const [phase, setPhase] = useState<Phase>("brief");
  const [plan, setPlan] = useState<ShiftPlan<string, Task> | null>(null);
  const [practice, setPractice] = useState(false);
  const [picks, setPicks] = useState<Record<string, Route>>({});
  const [ticket, setTicket] = useState(0);
  const [pending, setPending] = useState<Task | null>(null);
  const [now, setNow] = useState(0);
  const [last, setLast] = useState<{ correct: boolean; text: string; note?: string } | null>(null);
  const [selected, setSelected] = useState<Bar | null>(null);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [saved, setSaved] = useState<ShiftState<string> | null>(null);
  const available = shiftAvailableToday(shifts);
  const number = nextShiftNumber(shifts);
  const briefing = useBriefing("hand", first && available);

  const slots: Slot[] = useMemo(() => plan ? plan.tickets.map((_, index) => handSlot(index)) : [], [plan]);
  const customers = useMemo(() => plan ? plan.tickets.map((entry) => ({ name: entry.customer, line: entry.line, item: entry.items[0] })) : [], [plan]);
  const decidedCount = phase === "night" ? ticket : plan?.tickets.length ?? 0;
  const result = useMemo(() => plan ? playNight((task) => picks[task.id], customers.slice(0, decidedCount), slots.slice(0, decidedCount), false) : null, [plan, picks, customers, slots, decidedCount]);
  const target = !plan ? 0 : phase === "night" ? Math.max(slots[ticket]?.at ?? 0, ...(result?.bars.filter((bar) => bar.lane === slots[ticket]?.lane).map((bar) => bar.end) ?? [0])) : result?.finish ?? 0;
  useEffect(() => {
    if (now >= target) return;
    const timer = window.setTimeout(() => setNow((value) => Math.min(target, value + 3)), 30);
    return () => window.clearTimeout(timer);
  }, [now, target]);
  useEffect(() => { onScene(panelScene(result, now, false, false)); }, [result, now, onScene]);
  const atDesk = phase === "night" && now >= target && !!pending;

  function start(asPractice: boolean) {
    const next = planShift(content, shifts, asPractice ? Math.max(content.unlockOrder.length, number) : number, asPractice ? Date.now() % 100_000 : number);
    setPlan(next as ShiftPlan<string, Task>); setPractice(asPractice); setPicks({}); setTicket(0); setNow(0); setLast(null); setSelected(null);
    setPending(next.tickets[0].items[0]); setPhase("night");
  }
  function choose(route: Route) {
    if (!plan || !pending) return;
    const outcome = pack.consequence(pending, route);
    const nextPicks = { ...picks, [pending.id]: route };
    setPicks(nextPicks);
    setLast({ correct: outcome.correct, text: outcome.text, note: outcome.correct ? undefined : missOf(pending, route) });
    if (outcome.correct && outcome.follow) { setPending(outcome.follow); return; }
    const nextTicket = ticket + 1;
    if (nextTicket < plan.tickets.length) { setTicket(nextTicket); setPending(plan.tickets[nextTicket].items[0]); return; }
    const decisions: Decision[] = plan.tickets.flatMap((entry) => {
      const made: Decision[] = [];
      for (let task: Task | undefined = entry.items[0], tries = 0; task && tries < 3; tries += 1) {
        const outcomeOf = pack.consequence(task, nextPicks[task.id]);
        const before = tries === 0 ? pack.consequence(task, pack.replacedRoute(task)) : null;
        made.push({ ticketId: entry.id, correct: outcomeOf.correct, cost: outcomeOf.minutes, counts: { stake: Number(!!outcomeOf.stake) },
          ...(before && { baseline: { cost: before.minutes, counts: { stake: Number(!!before.stake) } } }) });
        task = outcomeOf.correct ? outcomeOf.follow : undefined;
      }
      return made;
    });
    const latest = readShiftState<string>(pack.id);
    const counts = !practice && shiftAvailableToday(latest);
    const next = recordShift(latest, plan, decisions, {}, localDate(), !counts);
    saveShiftState(pack.id, next);
    if (!counts) setPractice(true);
    setRecordId(next.shifts.at(-1)!.id); setSaved(next); onRecorded(next);
    setTicket(nextTicket); setPending(null); setPhase("done");
  }

  const ghost = plan && phase === "night" ? slots.slice(ticket).map((slot) => ({ index: slot.index, lane: slot.lane, at: slot.at, label: plan.tickets[slot.index].items[0].title, active: slot.index === ticket })) : [];
  const current = plan && phase === "night" ? plan.tickets[ticket] : null;
  const record = saved?.shifts.find(({ id }) => id === recordId);
  return <div className={styles.body} style={phase === "brief" ? { gridTemplateColumns: "minmax(0, 1fr)" } : undefined}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!available)} onClose={briefing.hide} />}
    {phase !== "brief" && <div className={styles.board}>
      <div className={styles.boardHead}>
        <Meters result={result} now={now} limits={false} />
        {phase === "night" && !atDesk && <p className={styles.muted}>The night runs…</p>}
      </div>
      <Timeline result={result} now={now} laneIds={["import", "billing"]} span={spanOf(result, 240)} ghost={ghost} selected={selected?.index} onSelect={phase === "done" ? setSelected : undefined} />
    </div>}
    <div className={styles.side}>
      {phase === "brief" && <>
        <Speaker who="priya" text={available ? (first ? pack.copy.first : "Another evening of the migration. Tasks reach the wall as the clock runs; you decide how Claude takes each one on.") : practiceDayLine("That's tonight's work done.", "evening")} />
        <div className={styles.actions}>
          {available
            ? <button className="button button-primary" type="button" onClick={() => start(false)}>Start tonight&apos;s mission {number} <ArrowRight size={16} aria-hidden="true" /></button>
            : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel("evening")}</button>}
          <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
        </div>
        {progress?.(null)}
      </>}
      {phase === "night" && current && pending && <>
        <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />
        {last && <p className={styles.outcome} data-correct={last.correct}>{last.correct ? <Check size={15} aria-hidden="true" /> : <PackageX size={15} aria-hidden="true" />} <span><Glossed text={last.text} />{last.note && <><br /><em><Glossed text={last.note} /></em></>}</span></p>}
        {atDesk ? <article className={styles.task} aria-live="polite">
          <p className={styles.muted}>{clock(now)} · {lanes.find(({ id }) => id === slots[ticket].lane)!.label} · {current.customer}</p>
          <h3>{pending.title}</h3>
          <p className={styles.line}>“{pending.say}”</p>
          <dl className={styles.facts}>{pending.facts.map(([field, value]) => <div key={field}><dt>{field}</dt><dd>{value}</dd></div>)}</dl>
          {pending.comment && <p className={styles.quote}>Reviewer: “{pending.comment}”</p>}
          {pending.papers.length > 0 && <details className={styles.papers}><summary>More details</summary>
            {pending.papers.map((paper) => <p key={paper.title}><strong>{paper.title}.</strong> <Glossed text={paper.text} /></p>)}</details>}
          <ActionPrompt>{questions[pending.kind]}</ActionPrompt>
          <div className={styles.approaches} role="group" aria-label="How Claude goes on">
            {arranged(pending.id, answersOf(pending), ({ route }) => route).map((answer) => <button key={answer.route} type="button" onClick={() => choose(answer.route)}>
              <strong>{answer.label}</strong><small>{priced(answer.detail, answer.minutes)}</small>
            </button>)}
          </div>
        </article> : <p className={styles.muted}>Next on the wall: {pending.title} at {clock(slots[ticket].at)}.</p>}
      </>}
      {phase === "done" && plan && record && <>
        <dl className={styles.summary}>
          <div><dt>Tasks worked the right way</dt><dd>{record.correct}/{record.served}</dd></div>
          <div><dt>Night finished</dt><dd>{clock(result?.finish ?? 0)}</dd></div>
          <div><dt>Orders lost</dt><dd>{result?.ordersLost ?? 0}</dd></div>
          <div><dt>Rework</dt><dd>{result ? reworkOf(result) : 0} min</dd></div>
        </dl>
        {selected ? <BarDetail bar={selected} onClose={() => setSelected(null)} /> : <p className={styles.muted}>Pick a bar on the wall to see how that task went.</p>}
        <Speaker who="priya" text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
        {progress?.(<PanelExam plan={plan} shifts={shifts} record={record} onDone={(next) => { setSaved(next); onRecorded(next); }} />)}
        <div className={styles.actions}>
          {!practice && completedShifts(shifts).length <= 1 && <button className="button button-primary" type="button" onClick={onRunbook}>Write Claude&apos;s runbook <ArrowRight size={16} aria-hidden="true" /></button>}
          <button className="button button-text" type="button" onClick={() => setPhase("brief")}>Back to the wall</button>
        </div>
      </>}
    </div>
  </div>;
}

/** The old panel's exam-style questions on tonight's tasks (single-answer, as this pack's items all are). */
function PanelExam({ plan, shifts, record, onDone }: { plan: ShiftPlan<string, Task>; shifts: ShiftState<string>; record: ShiftState<string>["shifts"][number]; onDone: (state: ShiftState<string>) => void }) {
  const questions = useMemo(() => proofFor(content, shifts, plan, record.missed) as ProofQuestion<string>[], [plan, shifts, record]);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const answered = Object.values(record.proof);
  if (answered.length) return <p className={styles.muted}>Exam-style questions: {answered.filter(Boolean).length} of {answered.length} right.</p>;
  if (!open) return <div className={styles.offer}><span><strong>{questions.length} exam-style questions on tonight&apos;s tasks</strong><small>Optional, not scored. Your scored check is the practice questions in Progress.</small></span>
    <button className="button button-outline" type="button" onClick={() => setOpen(true)}>Try them</button></div>;
  const question = questions[index];
  const key = typeof question.correct === "string" ? question.correct : question.correct[0];
  return <fieldset className={styles.question}>
    <legend>{renderCode(question.prompt)}</legend>
    {question.options.map(([option, text, rationale]) => <label key={option} data-state={checked ? option === key ? "key" : pick === option ? "wrong" : undefined : undefined}>
      <input type="radio" name="night-question" value={option} checked={pick === option} disabled={checked} onChange={() => setPick(option)} />
      <span>{renderCode(text)}{checked && <small>{rationale}</small>}</span>
    </label>)}
    {checked && <p className={styles.muted}>{renderCode(question.explanation)}</p>}
    {checked
      ? <button className="button button-primary" type="button" onClick={() => {
          if (index + 1 < questions.length) { setIndex(index + 1); setPick(null); setChecked(false); return; }
          const latest = readShiftState<string>(pack.id);
          const next = { ...latest, shifts: latest.shifts.map((entry) => entry.id === record.id ? { ...entry, proof: { ...entry.proof, ...results } } : entry) };
          saveShiftState(pack.id, next);
          onDone(next);
        }}>{index + 1 < questions.length ? "Next question" : "Done"}</button>
      : <button className="button button-primary" type="button" disabled={!pick} onClick={() => { setResults({ ...results, [question.id]: pick === key }); setChecked(true); }}>Check</button>}
  </fieldset>;
}

function Runbook({ state, save, onScene, onCutover, footer }: {
  state: MissionRulesState; save: (next: MissionRulesState) => void; onScene: (scene: RoomReaction | null) => void; onCutover: () => void; footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Rules>(pack.id, state.rules);
  const [result, setResult] = useState<NightResult | null>(null);
  const [selected, setSelected] = useState<Bar | null>(null);
  const playback = useNightPlayback(result, false);
  useEffect(() => { onScene(panelScene(result, playback.now, false, false)); }, [result, playback.now, onScene]);
  const complete = rulesComplete(anyPack, draft);
  const set = pack.rules.kinds.filter(({ id }) => draft[id]).length;
  const briefing = useBriefing("setup", !rulesComplete(anyPack, state.rules));

  function run() {
    if (!rulesComplete(anyPack, draft)) return;
    const night = playRunbook(draft, normalNight(), normalSlots, false);
    const before = playRunbook(replacedRules(anyPack), normalNight(), normalSlots, false);
    const attempt: MissionRun = { id: `normal-${Date.now()}`, day: "normal", date: localDate(), passed: night.correct === night.served && night.ordersLost === 0, ...tally(night), baseline: tally(before) };
    save({ ...state, rules: draft, attempts: [...state.attempts, attempt] });
    setSelected(null);
    setResult(night);
  }
  const wrong = result?.bars.filter((bar) => !bar.correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <div className={styles.board}>
      <div className={styles.boardHead}>
        <Meters result={result} now={playback.now} limits={false} />
        {result && !playback.finished && <button type="button" className={styles.speed} onClick={playback.skip}><FastForward size={14} aria-hidden="true" /> Skip to the end</button>}
      </div>
      <Timeline result={result} now={playback.now} laneIds={["import", "billing"]} span={spanOf(result, 300)} selected={selected?.index} onSelect={playback.finished ? setSelected : undefined} />
    </div>
    <div className={styles.side}>
      <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!rulesComplete(anyPack, state.rules)} />
      {!result && <>
        <ActionPrompt>For each kind of task, choose how Claude goes on.</ActionPrompt>
        <form className={styles.runbook} onSubmit={(event) => { event.preventDefault(); run(); }}>
          <p className={styles.runbookTitle}>Runbook · order-system migration</p>
          {pack.rules.kinds.map(({ id, label, detail }) => <label key={id}>
            <span><strong>{label}</strong><small>{detail}</small></span>
            <select id={`runbook-${id}`} value={draft[id] ?? ""} onChange={(event) => setDraft({ ...draft, [id]: event.target.value || undefined })}>
              <option value="">Choose…</option>
              {arranged(`runbook-${id}`, answerSet[id], ({ route }) => route).map((answer) => <option key={answer.route} value={answer.route}>{answer.label}</option>)}
            </select>
          </label>)}
          <div className={styles.actions}>
            <button className="button button-primary" type="submit" disabled={!complete}>Pin it up and run a normal night <ArrowRight size={16} aria-hidden="true" /></button>
            <p className={styles.muted}>{complete ? "Claude works the wall on this runbook from now on." : `${set} of ${pack.rules.kinds.length} lines written.`}</p>
          </div>
        </form>
        {footer}
      </>}
      {result && playback.finished && <>
        <p className={styles.muted}>A normal night: {result.correct} of {result.served} tasks worked the right way, finished at {clock(result.finish)}</p>
        {selected ? <BarDetail bar={selected} onClose={() => setSelected(null)} /> : wrong.length > 0 && <p className={styles.muted}>Red bars are rework. Pick one to see which runbook line sent it there.</p>}
        <Speaker who="priya" text={runSay(result, issuesOf(result, false).length)} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setResult(null)}>Fix the runbook</button>
            : <button className="button button-primary" type="button" onClick={onCutover}>Go to migration weekend <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setResult(null)}>Edit the runbook</button>}
        </div>
        {footer}
      </>}
    </div>
  </div>;
}

function Cutover({ state, save, onScene, onRunbook, footer, onHeld }: {
  state: MissionRulesState; save: (next: MissionRulesState) => void; onScene: (scene: RoomReaction | null) => void; onRunbook: () => void; footer?: ReactNode; onHeld?: () => void;
}) {
  const [result, setResult] = useState<NightResult | null>(null);
  const [before, setBefore] = useState<NightResult | null>(null);
  const [selected, setSelected] = useState<Bar | null>(null);
  const playback = useNightPlayback(result, true);
  useEffect(() => { onScene(panelScene(result, playback.now, playback.crashing, true)); }, [result, playback.now, playback.crashing, onScene]);
  const held = heldDay(state);
  const record = useCallback((run: MissionRun) => save({ ...state, attempts: [...state.attempts, run] }), [save, state]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const briefing = useBriefing("bigDay", !held);

  function run() {
    if (!rulesComplete(anyPack, state.rules)) return;
    const night = playRunbook(state.rules as Record<string, string>, cutover(), cutoverSlots);
    const old = playRunbook(replacedRules(anyPack), cutover(), cutoverSlots);
    pending.current = { id: `big-${Date.now()}`, day: "big", date: localDate(), passed: night.passed, ...tally(night), baseline: tally(old) };
    setBefore(old); setSelected(null); setResult(night);
  }
  const crashBar = result?.bars.find((bar) => bar.crash);
  return <div className={styles.body} data-crashing={playback.crashing || undefined}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={run} onClose={briefing.hide} />}
    <div className={styles.board}>
      <div className={styles.boardHead}>
        <Meters result={result} now={playback.now} />
        {result && !playback.finished && <div className={styles.speedGroup}>
          <button type="button" className={styles.speed} aria-pressed={playback.speed === 4} onClick={() => playback.setSpeed(playback.speed === 4 ? 1 : 4)}><FastForward size={14} aria-hidden="true" /> {playback.speed === 4 ? "Normal speed" : "Faster"}</button>
          <button type="button" className={styles.speed} onClick={playback.skip}>Skip to morning</button>
        </div>}
      </div>
      <Timeline result={result} now={playback.now} laneIds={lanes.map(({ id }) => id)} span={nightLength + 60} showCrash selected={selected?.index} onSelect={playback.finished ? setSelected : undefined} />
      {playback.crashing && <div className={styles.crashBanner} role="alert"><strong>2:04 a.m. · Session lost</strong> migration-54a stopped when the build machine restarted. The reconcile trace was half done.</div>}
    </div>
    <div className={styles.side}>
      <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
      {!result && <>
        <Speaker who="omar" text={pack.day.brief} />
        {held && <p className={styles.note}>Your runbook held the cutover on {heldOn(held.date)}. Run it again any time you change it.</p>}
        <p className={styles.kicker}>To hold the night</p>
        <ul className={styles.goals}>{nightGoals.map((goal) => <li key={goal}>{goal}</li>)}</ul>
        <div className={styles.actions}>
          <button className="button button-primary" type="button" onClick={run}>Start the cutover <ArrowRight size={16} aria-hidden="true" /></button>
          <button className="button button-text" type="button" onClick={onRunbook}>Check the runbook first</button>
        </div>
        {footer}
      </>}
      {result && !playback.finished && <p className={styles.muted} aria-live="polite">{crashBar && playback.now >= crashAt ? "The reconcile session is down. The runbook decides how it's picked up." : "Claude works the wall on your runbook. Watch the lanes."}</p>}
      {result && playback.finished && <>
        <ul className={styles.goals} data-judged>{result.goals.map(({ label, passed }) => <li key={label} data-passed={passed}>{passed ? <Check size={15} aria-label="Met" /> : <X size={15} aria-label="Missed" />} {label}</li>)}</ul>
        <Speaker who="omar" text={result.passed ? pack.day.held : pack.day.missed} />
        {before && <p className={styles.note}>Last shift&apos;s way on the same night: finished {clock(before.finish)}{before.finish > nightLength ? ", past the cutover window" : ""}, {before.ordersLost} orders lost, {before.served - before.correct} tasks worked the wrong way.</p>}
        {selected ? <BarDetail bar={selected} onClose={() => setSelected(null)} /> : !result.passed && <p className={styles.muted}>Pick a red bar on the wall to see which runbook line sent it there.</p>}
        <div className={styles.actions}>
          {!result.passed && <button className="button button-primary" type="button" onClick={onRunbook}>Fix the runbook</button>}
          <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the night again</button>
        </div>
        {footer}
      </>}
    </div>
  </div>;
}
