"use client";

// Lucas Branch Library's children's program kit as a prep table (lib/missions/kit-table.ts; the pack is
// lib/missions/packs/activity-kit.ts; the design is research/mission-briefs/activity-kit.md).
//   The prep table: a piece Claude made is about to go somewhere (Maya or Reese says where). Four questions, one per kind
//     of piece (ready for the staff kit? ready for the catalog? which reader? where for next week's team?), three answers
//     each, every answer a place on the table marked in the room. The token flies there and whoever works it goes over.
//   The packing list: one page per question, starting from last summer's list; a normal prep day plays on it.
//   The summer reading launch: a guess (which way spends less), then thirty pieces beside last summer's way, ending on
//     what next week's chat tells a parent.
// Layout A on all three stages (components/missions/talk-hand.tsx, plan-layouts.tsx); `?work=panel` keeps the older
// seven-place panel. The room answers in 3D (lib/scene/kit-room.ts).
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, Package, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels, replacedRules, rulesComplete } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep, Rules } from "../lib/missions/kit";
import { activityKit as pack, askOf, batchRow, pieceFor, readerCents } from "../lib/missions/packs/activity-kit";
import type { Concept, Group, Piece, Route } from "../lib/missions/packs/activity-kit";
import {
  answersOf, checkOf, clues, evidenceOf, examOf, freshChat, hintsOf, landingOf, lookOf, migrateRules, migrateShifts, missNoteOf, normalPrepDay, packedOf,
  packedOfStep, pageBlame, pageSummary, pathFor, placeFor, placeName, places, practise, questionOf, ruleOf, rules, sayOf, settingPages, speakerKey, speakerOfPiece,
  summerLaunch, tableOf, termFor, toneOf,
} from "../lib/missions/kit-table";
import type { FreshChat, KitScene, KitTable, Look, Packed, Spot } from "../lib/missions/kit-table";
import { heldDay, missionRulesKey } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { readProgressItem } from "../lib/progress-storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { kitPoint } from "../lib/scene/kit-room";
import { ExamOffer, Goals, MissionHeader, Speaker, byRules, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { Choices, Fields, TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSample, RunLine } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import { dayLines, groupIssues, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import styles from "./kit-table-desk.module.css";

type Stage = "table" | "list" | "launch";
const stageIds = ["table", "list", "launch"] as const;
const anyPack = pack as unknown as AnyPack;
const tabs: readonly (readonly [Stage, string, string])[] = [
  ["table", "The prep table", "Open"], ["list", "The packing list", "After your first day"], ["launch", "Summer reading launch", "After your packing list"],
];
const short: Record<Route, string> = { kit: "Kit box", catalog: "Catalog", ideas: "Ideas tray", handoff: "Project", quick: "Quick", effort: "Quick + effort", deep: "Deep", redo: "Back to Claude" };
const hint = (route: Route) => pack.routes.find(({ id }) => id === route)!.hint;
const pageIds = settingPages.map(({ group }) => group);

const emptyTable = tableOf([]);
const blank: KitScene = { table: emptyTable, token: null, pile: 0, chat: null, look: "room", speaker: null, row: null, end: false };
const sceneOf = (kit: KitScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, kit });
/** Next week's chat answers once the Project holds something (or when a day ends). */
const chatFor = (table: KitTable, show: boolean) => show || table.project.length ? freshChat(table.project) : null;
const stepPath = (step: DayStep<Piece>): Spot[] => step.actions.flatMap(({ route }, index) => pathFor(route).slice(index ? 1 : 0));
/** A day played onto the table: everything packed so far, the latest piece in flight, what's left on the pile. */
function runScene(steps: readonly DayStep<Piece>[], left: number, finished: boolean, base: number, look: Look, end = false): KitScene {
  const table = tableOf(steps.flatMap(packedOfStep));
  const last = steps.at(-1);
  const token: KitScene["token"] = last ? { id: base + steps.length, path: stepPath(last), route: last.actions.at(-1)!.route as Route, tone: toneOf({ correct: last.correct, stake: last.stake > 0 }) } : null;
  return { table, token, pile: left, chat: chatFor(table, finished), look, speaker: null, row: table.run?.row ?? null, end };
}

// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/activity-kit.md §1). The weekly prompt is homed at
// Dec 4.3 (repeatable workflows someone else can own), whatever its old code.
const december = { "1.4": "1.2", "2.1": "2.1", "2.6": "2.4", "3.2": "3.2", "3.4": "3.3", "7.3": "4.3" } as const;
const skillCopy = { december, decemberByConcept: { "weekly-prompt": "4.3" }, practise, rule: (concept: string) => rules[concept as Concept] };
/** How many times an unvoted program got out, as the run lines say it (one program can get out more than once). */
const unvotedReading = (count: number) => ({ label: "Unvoted got out", value: `${count} ${count === 1 ? "time" : "times"}`, bad: true });
/** The kinds a run packed right, so the exam-skill chips count stage 2 and 3 work as practice. */
const rightKinds = (steps: readonly DayStep<Piece>[]) => [...new Set(steps.filter(({ correct }) => correct).flatMap(({ actions }) => actions.map(({ item }) => (item as Piece).kind)))];

/** The raw saved list (with kinds the pack no longer has, such as `wrong-format`), for carrying an old save forward. */
function rawSavedRules(): Record<string, unknown> | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = readProgressItem(missionRulesKey(anyPack));
    const parsed = stored ? JSON.parse(stored) as { rules?: unknown } : null;
    return parsed?.rules && typeof parsed.rules === "object" && !Array.isArray(parsed.rules) ? parsed.rules as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

export function KitTableDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  const { state, shifts: savedShifts, setShifts, saveSetup } = useMissionData(anyPack);
  // Day records from before `wrong-format` split count for both halves; a list saved then carries into both lines.
  const shifts = useMemo(() => savedShifts ? migrateShifts(savedShifts) : savedShifts, [savedShifts]);
  const list = useMemo(() => state ? migrateRules(state.rules as Record<string, string>, rawSavedRules()) : {}, [state]);
  const configured = rulesComplete(anyPack, list);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const held = heldDay(state);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, configured, !!held, stageIds);
  // The page the launch sent you back to change, so the packing list opens on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  // Whether the list was saved this visit: one saved on an earlier visit opens on last summer's lines (a replay is decided
  // again); one saved this visit opens as the learner left it.
  const [setUpNow, setSetUpNow] = useState(false);
  const save = useCallback((next: Record<string, string>, run?: MissionRun) => { setSetUpNow(true); saveSetup("", next, run); }, [saveSetup]);
  // An old save whose list the split made incomplete is saved once more, complete.
  useEffect(() => {
    if (state && configured && !rulesComplete(anyPack, state.rules)) saveSetup("", list as Record<string, string>);
  }, [state, configured, list, saveSetup]);
  useEffect(() => () => onScene(null), [onScene]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { table: true, list: counted > 0 || configured, launch: configured };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    const replay = configured && !setUpNow && !pageFocus;
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="kit-table-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="kit-table-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the prep table" label="Activity kit stages" />
      {stage === "table" && <TalkTable shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured}
        heldOn={held ? heldOn(held.date) : null} stages={nav} onClose={onClose} onNext={() => setStage("list")} currentGuide={!!currentGuide} />}
      {stage === "list" && <TalkPacking initial={configured && !replay ? list as Record<string, string> : replacedRules(anyPack)} configured={configured} replay={replay}
        save={save} onScene={onScene} onLaunch={() => setStage("launch")} footer={progress?.(null)} stages={nav} shifts={shifts} focus={pageFocus}
        onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "launch" && configured && <TalkLaunch list={list as Record<string, string>} state={state} save={(run) => save(list as Record<string, string>, run)} onScene={onScene}
        onList={(page) => { setPageFocus(page ?? null); setStage("list"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts}
        onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="kit-table-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="kit-table-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the prep table" label="Activity kit stages" />
    {stage === "table" && <TableDay shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} onList={() => setStage("list")} />}
    {stage === "list" && <PackingList initial={list} configured={configured} save={(rules, run) => save(rules, run)} onScene={onScene} onLaunch={() => setStage("launch")} footer={progress?.(null)} />}
    {stage === "launch" && configured && <Launch rules={list as Record<string, string>} heldDate={held?.date} record={(run) => save(list as Record<string, string>, run)}
      onScene={onScene} onList={() => setStage("list")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the prep table -----------------------------------------------------------------------------------
// What this mission keeps of its own (research/mission-briefs/activity-kit.md §3): every answer is a place on the table; the
// loader stays green on a valid list with an unvoted ID; the trial board over the readers carries the evidence for the
// reader question; a right "Back to Claude" brings Claude's new draft back to the same person.

/** The answer labels stand off their places in different directions: the dial sits just under Quick, Claude's laptop just
 *  right of the binder, and the Project's label rides above the staff kit's (the two places sit side by side). */
const markerAt: Record<Route, { side: "up" | "down"; lift: number }> = {
  kit: { side: "up", lift: 44 }, ideas: { side: "up", lift: 40 }, handoff: { side: "up", lift: 82 }, redo: { side: "down", lift: 40 },
  catalog: { side: "up", lift: 52 }, quick: { side: "up", lift: 76 }, effort: { side: "down", lift: 34 }, deep: { side: "up", lift: 60 },
};
/** Where to look while the result is read. */
const watchAt: Record<Route, string> = {
  kit: "Watch the Staff kit box, in the middle of the prep table.",
  catalog: "Watch the Catalog loader's lamp, and the catalog screen above it.",
  ideas: "Watch the Ideas tray, on the prep table left of the Staff kit box.",
  handoff: "Watch the Summer kit Project binder, and next week's screen beside the prep table.",
  quick: "Watch the board over the readers: today's run is boxed in its spot check.",
  effort: "Watch Quick's effort dial, then the board over the readers.",
  deep: "Watch the board over the readers: today's run is boxed in its spot check.",
  redo: "Watch the Back to Claude laptop, at the prep table's right end.",
};
function SteadyChoices(props: Parameters<typeof RoomChoices>[0]) {
  const picked = useRef(false);
  const { onPick } = props;
  return <RoomChoices {...props} onPick={(key) => {
    if (picked.current) return;
    picked.current = true;
    onPick(key);
  }} />;
}

const placedOf = (done: readonly HandDone<Piece>[]): Packed[] => done.map(({ item, route, correct }) => ({ ...packedOf(item, route as Route), correct }));
function handScene({ done, current, reviewing, base }: { done: readonly HandDone<Piece>[]; current: { item: Piece } | null; reviewing: boolean; base: number }): RoomReaction {
  const packed = placedOf(done);
  const table = tableOf(packed);
  const last = done.at(-1);
  const token: KitScene["token"] = last ? { id: base + done.length, path: pathFor(last.route), route: last.route as Route, tone: toneOf(packed.at(-1)!) } : null;
  const item = current?.item ?? null;
  const shown = reviewing ? last?.item : item;
  const look: Look = reviewing && last ? landingOf(last.route) : item ? lookOf(item) : "room";
  // Before the pile is laid out and at the day's end the box sits centred over the room: frame above it.
  return sceneOf({ table, token, pile: item ? Math.max(1, 6 - done.length) : 0, chat: chatFor(table, false), look,
    speaker: !reviewing && item ? speakerKey(item) : null, row: shown ? batchRow(shown) : null, check: shown ? checkOf(shown) : null, end: false, raised: !reviewing && !item });
}

function TalkTable({ shifts, onRecorded, onScene, progress, first, heldOn: heldDate, stages, onClose, onNext, currentGuide }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; heldOn: string | null; stages: StageNav; onClose: () => void; onNext: () => void;
  currentGuide: boolean;
}) {
  const story = useMemo((): HandStory<Piece> => ({
    title: "The prep table",
    open: "Lay out today's pile",
    icon: <Package size={16} aria-hidden="true" />,
    intro: "Everything Claude made today is about to go somewhere. You decide whether it's ready, and for whom.",
    returning: heldDate ? `Your packing list held the summer reading launch on ${heldDate}. More of Claude's work is on the table; each piece goes where its reader can use it, or replay any stage from the menu.`
      : "More of Claude's work is on the table. Each piece goes where its reader can use it, or back to Claude.",
    unit: { one: "piece", many: "pieces" },
    conceptOf: (piece) => piece.kind,
    speaker: (piece) => { const who = speakerOfPiece(piece); return { name: who.name, role: who.role, portrait: who.portrait, line: sayOf(piece) }; },
    // Whoever raised the piece explains its result (a list at the loader is Reese's, whatever its kind).
    why: (_concept, piece) => speakerOfPiece(piece),
    box: (piece) => {
      const evidence = evidenceOf(piece);
      return { kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines: evidence.facts, papersLabel: "More details", papers: evidence.papers };
    },
    question: questionOf,
    // The answers are in the box; the room marks where each one would land on the table, and the pile it comes from.
    inRoom: true,
    custom: ({ item, pick }) => {
      const choices = answersOf(item).map(({ route, label, detail }) => ({ key: route, label, detail,
        place: { name: placeName(route), at: kitPoint(placeFor(route).spot), ...(askOf(item) === "handoff" && route === "redo" ? { side: "down" as const, lift: 52 } : markerAt[route]) } }));
      return <SteadyChoices key={item.id} preview={route =>
        ["kit","catalog","handoff","ideas"].includes(route) && <div data-copy>
          {item.title} · {item.format}<br/>{route === "catalog" ? "Importer expects a JSON list with program IDs." : route === "kit" ? "Staff need an editable document." :
            route === "handoff" ? "Available to new project chats." : "Held for brainstorming."}
        </div>} name={questionOf(item)} choices={choices} flag={{ label: "On the pile", at: kitPoint("pile", .15) }}
        onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />;
    },
    hints: (piece) => hintsOf(piece),
    rightRule: (concept, piece) => piece ? ruleOf(piece) : rules[concept as Concept],
    // A miss says why, about this piece, then the same exam sentence a right move gets.
    missNote: (piece, _concept, route) => `${missNoteOf(piece, route as Route)} ${examOf(piece)}`.trim(),
    clue: (concept) => clues[concept as Concept],
    watch: (_piece, route) => watchAt[route as Route],
    resultExtra: (piece, route, correct) => {
      const minutes = correct ? 0 : pack.consequence(piece, route as Route).minutes;
      return <p className={styles.term}>{placeName(route as Route)} · {termFor(piece, route as Route)}{minutes ? <> · Fixing: {minutes} {minutes === 1 ? "minute" : "minutes"} of staff time</> : null}</p>;
    },
    nextLabel: "Next piece",
    readings: (done) => {
      const out = placedOf(done).filter(({ stake }) => stake).length;
      return out ? [unvotedReading(out)] : [];
    },
    scene: ({ done, current, reviewing, base }) => handScene({ done, current, reviewing, base }),
    next: "Write the packing list",
    skills: skillCopy,
  }), [heldDate]);
  return <TalkHand<Piece> pack={anyPack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={onScene} progress={progress}
    first={first} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

// ---- Layout A, stage 2: the packing list, one page per question --------------------------------------------------------------

/** An example of a kind for a learner who hasn't met it: its piece as the box shows it by hand. */
const sampleOf = (kind: Concept): PlanSample => {
  const evidence = evidenceOf(pieceFor(kind, 0));
  // Its papers stay one tap away (for a batch, last month's trial in words as well as on the board over the readers).
  return { kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines: evidence.facts, papersLabel: "More details", papers: evidence.papers, concept: kind };
};
/** Unvoted programs that got out so far, once there are any. */
const unvotedLines = (steps: readonly DayStep<Piece>[]): RunLine[] => {
  const out = steps.reduce((sum, step) => sum + step.stake, 0);
  return out ? [unvotedReading(out)] : [];
};
const oldList = replacedRules(anyPack);

function TalkPacking({ initial, configured, replay, save, onScene, onLaunch, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Record<string, string>; configured: boolean;
  /** A list saved on an earlier visit: the pages open on last summer's lines, the learner's last choice marked. */
  replay: boolean;
  save: (list: Record<string, string>, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onLaunch: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Record<string, string>>(pack.id, initial);
  const [viewing, setViewing] = useState<Group | null>(null);
  const [oldRan, setOldRan] = useState(false);
  const [ran, setRan] = useState<{ list: Record<string, string>; result: DayResult<Piece> } | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 700);
  // Last summer's list on the same normal day, for the opening (nothing is saved).
  const oldDay = useMemo(() => byRules<Piece>(anyPack, oldList)(normalPrepDay()), []);
  const scene = useMemo((): KitScene => {
    // The pages and a day's result fill the centre of the screen; the room frames its corner in the strip above them.
    if (ran) return { ...runScene(playback.done, ran.result.steps.length - playback.shown, playback.finished, 1000, "room"), raised: playback.finished };
    if (viewing) return { ...blank, look: viewing, speaker: "reese", raised: true };
    if (oldRan) return { ...runScene(oldDay.steps, 0, true, 900, "room"), raised: true };
    return blank;
  }, [ran, playback.done, playback.shown, playback.finished, viewing, oldRan, oldDay]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const onView = useCallback((page: string) => setViewing(page as Group), []);
  function run() {
    if (!rulesComplete(anyPack, draft)) return;
    const { result, run: saved } = workDay<Piece>(anyPack, "normal", normalPrepDay(), byRules<Piece>(anyPack, draft));
    save(draft, saved);
    setRan({ list: draft, result });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The packing list" stages={stages} skills={kit.skills(shifts, ran && playback.finished ? rightKinds(ran.result.steps) : [])} onClose={onClose} focus={focus} onView={onView} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      // First visit or a replay: last summer's list runs first, and the pages open on it with nothing marked, so each line is
      // decided again from what went wrong (a "last choice" tag would hand back the answers).
      opening={configured && !replay ? undefined : {
        before: replay ? "This is last summer's list again, not yours. Run a normal prep day on it, then change any line that sends pieces the wrong way."
          : "On launch day Claude packs on its own, from a packing list. This is the one we used last summer. Run a normal prep day on it and see which lines send pieces the wrong way.",
        say: `Last summer's list on a normal prep day: ${oldDay.correct} of ${oldDay.served} reached someone who could use them. Each line that sent one the wrong way is below.`,
        lines: unvotedLines(oldDay.steps), issues: groupIssues(oldDay.steps, pageIds, pageBlame(oldDay.steps, oldList, "Last summer's list")), onRun: () => setOldRan(true),
      }}
      words={{ run: "Run a normal prep day", rerun: "Run the day again", next: "Go to the summer reading launch", skip: "Show the whole day", today: "Last summer's way",
        room: "On the table", change: "Change the packing list", old: "Run last summer's list", begin: "Start the packing list" }}
      settings={settingPages.map((page) => {
        const kinds = page.rows.map(({ kind }) => kind);
        return {
          id: page.group, name: page.name, room: page.room, line: page.line, question: page.question,
          // A page's hint looks back at the day by hand; for kinds not met yet it gives the rule instead. The readers' hint
          // carries the trial board's numbers in words, met or not.
          hints: [page.group === "readers" || kinds.some((kind) => met.has(kind)) ? page.hint : hintsOf(pieceFor(kinds[0], 0))[1]],
          // Every skill the page's rows practise (the handoff page is both context and repeatable workflows).
          skill: (() => { const codes = [...new Set(kinds.map((kind) => kit.objectiveOf(kind)))];
            return { code: codes.join(" and "), name: codes.map((code) => kit.tag(kinds.find((kind) => kit.objectiveOf(kind) === code)!).name).join(" and ") }; })(),
          options: [], picked: kinds.every((kind) => draft[kind]) ? "set" : "", kinds,
          sample: kinds.filter((kind) => !met.has(kind)).slice(0, 1).map(sampleOf),
          custom: <Fields>{page.rows.map((row) => <Choices<Route> key={row.kind} label={row.label} value={draft[row.kind] as Route}
            options={page.options.map(({ route, label }) => ({ id: route, label }))}
            onChange={(route) => setDraft((before) => ({ ...before, [row.kind]: route }))} />)}</Fields>,
        };
      })}
      onPick={() => undefined}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: unvotedLines(playback.done),
        say: !playback.finished ? "Claude is packing on your list. Watch the Catalog loader's lamp, the board over the readers, and the Summer kit Project binder."
          : wrong.length ? `A normal prep day: ${ran.result.correct} of ${ran.result.served} went where their reader could use them. Each line that sent one the wrong way is below.`
          : "Every piece reached someone who could use it. Saturday is thirty pieces, and nobody's at the table." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, pageIds, pageBlame(ran.result.steps, ran.list)) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => { if (ran) setDraft(ran.list); setRan(null); }} onNext={onLaunch} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: the summer reading launch --------------------------------------------------------------------------

const dayWords: DayWords = { who: "Maya and Reese", period: "for the launch", budget: "The Claude budget", spend: "Claude spend" };
const checking = "Follow-up time";
const harm = "times an unvoted program got out";
/** What a list does with the launch's pile, in the moves that cost Claude spend: something to reason from before the guess. */
function movesOn(list: Readonly<Record<string, string>>) {
  const routes = summerLaunch().map(({ item }) => list[item.kind]);
  const count = (route: Route) => routes.filter((at) => at === route).length;
  const parts = [[count("redo"), "back to Claude"], [count("deep"), "to Deep"], [count("effort"), "with more effort"]] as const;
  return `Sends ${parts.map(([n, where]) => `${n || "none"} ${where}`).join(", ")}`;
}
const costNote = `Per piece: ${formatCents(pack.day.personCents)}, plus Quick ${readerCents.quick}¢, more effort ${readerCents.effort}¢, Deep ${readerCents.deep}¢, or ${pack.day.routeCents.redo}¢ for a trip back to Claude (the new draft is packed too). A guess, not a score: picking one starts the launch.`;

function TalkLaunch({ list, state, save, onScene, onList, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  list: Record<string, string>; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onList: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [days, setDays] = useState<{ result: DayResult<Piece>; old: DayResult<Piece> } | null>(null);
  const playback = usePlayback(days?.result.steps ?? null, 550);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const limits = pack.day.limits;
  // While it runs the camera takes in the whole table; at the end it turns to next week's screen, where the parent waits.
  // Before the run and at its end the box fills the centre of the screen: the room frames above it.
  const scene = useMemo(() => days ? { ...runScene(playback.done, days.result.served - playback.shown, playback.finished, 5000, playback.finished ? "end" : "room", playback.finished), raised: playback.finished }
    : { ...blank, raised: true },
    [days, playback.done, playback.shown, playback.finished]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const maya = pack.people.bigDay;
  function start() {
    const { result, old, run } = workDay<Piece>(anyPack, "big", summerLaunch(), byRules<Piece>(anyPack, list));
    pending.current = run;
    setDays({ result, old });
  }
  const latest = playback.done.at(-1);
  const finished = days && playback.finished ? (() => {
    const { result, old } = days;
    const mine = tableOf(result.steps.flatMap(packedOfStep)), theirs = tableOf(old.steps.flatMap(packedOfStep));
    const yourChat = freshChat(mine.project), oldChat = freshChat(theirs.project);
    const cheaper = old.spendCents < result.spendCents ? "old" : result.spendCents < old.spendCents ? "mine" : null;
    const unvoted = theirs.catalog.filter(({ voted }) => !voted).map(({ name }) => name);
    const times = (count: number) => `${count} ${count === 1 ? "time" : "times"}`;
    const lever = kit.objective("3.2");
    return {
      passed: result.passed,
      headline: old.stake > 0 && result.stake === 0
        ? <>Last summer&apos;s way {unvoted.length ? <>published {unvoted.join(" and ")} and </> : null}let unvoted programs out {times(old.stake)}. Yours let none out, and next week&apos;s chat told the parent: “{yourChat.answer}”</>
        : <>Your packing list held the summer reading launch. Next week&apos;s chat told the parent: “{yourChat.answer}”</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} reached someone who can use them` }, ...dayLines(result.steps, limits, checking, harm, dayWords)],
      old: `Last summer's way: ${old.served - old.correct} pieces went the wrong way and ${old.staffMinutes} minutes of fixing. Its chat told the parent: “${oldChat.answer}”${result.passed ? "" : ` Yours said: “${yourChat.answer}”`}`,
      guess: guess ? { right: guess === cheaper, text: cheaper === "old"
        ? `Last summer's way spent less on Claude: ${formatCents(old.spendCents)} against your ${formatCents(result.spendCents)}, because your list paid for trips back to Claude. It wasn't cheaper overall: ${old.staffMinutes} minutes of fixing against your ${result.staffMinutes}, and unvoted programs got out ${times(old.stake)}. On the exam (${lever.code} ${lever.name}): the cheapest setup that meets the bar, counting people's time and rework.`
        : cheaper === "mine" ? `Your packing list spent less: ${formatCents(result.spendCents)} against last summer's ${formatCents(old.spendCents)}.`
        : `Both spent ${formatCents(result.spendCents)}.` } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, pageIds, pageBlame(result.steps, list)),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!days} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Summer reading launch" stages={stages} skills={kit.skills(shifts, days && playback.finished ? rightKinds(days.result.steps) : [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(settingPages.map(({ group, name }) => [group, name]))}
      words={{ running: "Claude is packing on its own. Watch the Catalog loader's lamp and the board over the readers.", skip: "Skip to Saturday", again: "Run the launch again",
        goals: "To hold the launch", plan: "Your packing list", parts: "pages", change: "Change the packing list",
        guess: `Before the launch runs: which way will spend less of the ${formatCents(limits.spendCents)} budget?`, guessNote: costNote }}
      person={finished ? { name: maya.name, role: maya.role, portrait: maya.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: maya.name, role: maya.role, portrait: maya.portrait, line: pack.day.brief }}
      before={days ? null : { goals: goalLabels(anyPack),
        plan: settingPages.map((page) => ({ name: page.name, value: pageSummary(page, list) })),
        // No "held on" note here: the before screen is at the box's full height already (stage 1's returning line says it).
        guesses: [{ id: "mine", label: "Your packing list", detail: movesOn(list) }, { id: "old", label: "Last summer's way", detail: movesOn(oldList) }],
        onGuess: (id) => { setGuess(id); start(); } }}
      running={days && !playback.finished ? { lines: dayLines(playback.done, limits, checking, harm, dayWords), shown: playback.shown, total: days.result.served,
        latest: latest ? `${latest.customer.name}: ${latest.actions.at(-1)!.text}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setDays(null); setGuess(null); }} onPlan={onList} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel) ------------------------------------------------------------------------------------------

function PieceCard({ piece, who, line, after }: { piece: Piece; who: string; line: string; after: boolean }) {
  const card = pack.card(piece);
  const papers = pack.context?.({ items: [piece] } as never) ?? [];
  return <article className={styles.card}>
    <p className={styles.cardHead}>{after ? "Claude's new draft" : card.heading}</p>
    <p className={styles.said}><strong>{who}</strong> “{line}”</p>
    <pre className={styles.body}>{piece.body}</pre>
    <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd>{value}</dd></div>)}</dl>
    {papers.length > 0 && <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title} data-trusted={paper.trusted || undefined}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>}
  </article>;
}

/** The table's containers and readers, as buttons. Every one is on offer for every piece. */
function Places({ onPack }: { onPack: (route: Route) => void }) {
  const groups = [["container", "Containers"], ["reader", "Readers"], ["claude", "Or"]] as const;
  return <div className={styles.places} aria-label={pack.copy.routesLabel}>
    {groups.map(([group, label]) => <div key={group} className={styles.placeGroup} role="group" aria-label={label}>
      <p className={styles.kicker}>{label}</p>
      <div className={styles.placeRow}>{places.filter((place) => place.group === group).map((place) =>
        <button key={place.route} type="button" className={styles.place} data-route={place.route} onClick={() => onPack(place.route)}>
          <span className={styles.swatch} aria-hidden="true" /><span><strong>{place.label}</strong><small>{hint(place.route)}</small></span>
        </button>)}</div>
    </div>)}
  </div>;
}

function StepLine({ step }: { step: DayStep<Piece> }) {
  const wrong = step.actions.find(({ correct }) => !correct);
  const shown = wrong ?? step.actions.at(-1)!;
  const piece = shown.item as Piece;
  const note = wrong ? pack.content.conceptNotes[piece.kind] : null;
  const where = step.actions.map(({ route }) => placeFor(route).label).join(" → ");
  return <li className={styles.step} data-correct={step.correct} data-stake={step.stake > 0 || undefined}>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>{(step.customer.item as Piece).title} · {where}</span>
    <p><Glossed text={shown.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{pack.people.why(piece.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

function ChatCard({ chat, label }: { chat: FreshChat; label: string }) {
  return <div className={styles.chat} data-tone={chat.tone}>
    <p className={styles.kicker}>{label}</p>
    <p className={styles.ask}>Parent: “Which events are confirmed?”</p>
    <p className={styles.answer}>{chat.answer}</p>
  </div>;
}

function CatalogCard({ table, label }: { table: KitTable; label: string }) {
  return <div className={styles.catalog}>
    <p className={styles.kicker}>{label}</p>
    {table.catalog.length ? <ul>{table.catalog.map((row) => <li key={row.id} data-voted={row.voted}>{row.voted ? "✓" : "✕"} {row.id} {row.name}{!row.voted && " · not voted"}</li>)}</ul>
      : <p className={styles.muted}>Nothing loaded.</p>}
    {table.rejected > 0 && <p className={styles.rejected}>Rejected {table.rejected} {table.rejected === 1 ? "list" : "lists"}: not a JSON list</p>}
  </div>;
}

type Open = { ticket: number; current: Piece; after: boolean };

function TableDay({ shifts, onRecorded, onScene, progress, first, onList }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onList: () => void;
}) {
  const hand = useHandDay<Piece>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && hand.available);
  const [open, setOpen] = useState<Open[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [packed, setPacked] = useState<Packed[]>([]);
  const [token, setToken] = useState<KitScene["token"]>(null);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string; who?: string } | null>(null);
  const workRef = useRef<HTMLDivElement>(null);
  const table = useMemo(() => tableOf(packed), [packed]);
  const current = selected !== null ? open[selected]?.current : undefined;
  const scene = useMemo(() => sceneOf({ table, token, pile: open.length, chat: chatFor(table, false), look: current ? lookOf(current) : "room",
    speaker: current ? speakerKey(current) : null, row: current ? batchRow(current) : table.run?.row ?? null, check: current ? checkOf(current) : null, end: false }), [table, token, open.length, current]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  useEffect(() => { if (selected !== null) workRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [selected]);

  function start(practice: boolean) {
    const plan = hand.start(practice);
    setOpen(plan.tickets.map((ticket, index) => ({ ticket: index, current: ticket.items[0], after: false })));
    setSelected(0); setPacked([]); setToken(null); setOutcome(null); setPhase("work");
  }

  function packInto(route: Route) {
    if (selected === null || !hand.plan) return;
    const entry = open[selected];
    const piece = entry.current;
    const result = hand.decide(entry.ticket, piece, route);
    const done: Packed = { ...packedOf(piece, route), correct: result.correct, stake: !!result.stake };
    setPacked((before) => [...before, done]);
    setToken({ id: Date.now(), path: pathFor(route), route, tone: toneOf(done) });
    const note = result.correct ? undefined : pack.content.conceptNotes[piece.kind];
    setOutcome({ correct: result.correct, text: result.text, note: note?.note, who: note ? pack.people.why(piece.kind).name.split(" ")[0] : undefined });
    const follow = result.correct ? result.follow : undefined;
    const remaining = follow ? open.map((item, index) => index === selected ? { ...item, current: follow, after: true } : item) : open.filter((_, index) => index !== selected);
    setOpen(remaining);
    setSelected(follow ? selected : remaining.length ? 0 : null);
    if (remaining.length) return;
    hand.finish();
    window.setTimeout(() => setPhase("done"), 900);
  }

  const entry = selected !== null ? open[selected] : null;
  const ticket = entry && hand.plan ? hand.plan.tickets[entry.ticket] : null;
  const record = hand.record;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!hand.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker styles={styles} person={pack.people.brief} text={hand.available ? (first ? pack.copy.first : "Today's pile is on the table.") : practiceDayLine("Today's pile is packed.")} />
      <div className={styles.actions}>
        {hand.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Lay out today's pile <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && hand.plan && <>
      {outcome && <p className={styles.outcome} data-correct={outcome.correct} aria-live="polite">{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
        <span><Glossed text={outcome.text} />{outcome.note && <><br /><em>{outcome.who}: <Glossed text={outcome.note} /></em></>}</span></p>}
      {phase === "work" && open.length > 1 && <div className={styles.pile} role="list" aria-label="The pile">
        {open.map((item, index) => <button key={item.ticket} type="button" role="listitem" className={styles.pileItem} aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <strong>{item.after ? "Claude's new draft" : item.current.title}</strong><span>{item.current.format}</span>
        </button>)}
      </div>}
      {phase === "work" && entry && ticket && <div className={styles.work} ref={workRef}>
        <PieceCard piece={entry.current} who={entry.after ? "Claude" : ticket.customer} line={entry.after ? entry.current.line : ticket.line} after={entry.after} />
        <ActionPrompt>{entry.after ? `Claude sent a new draft of ${entry.current.title} (${entry.current.format}). Where does it go now?` : `${ticket.customer}: ${entry.current.title} (${entry.current.format}). Where does it go?`}</ActionPrompt>
        <Places onPack={packInto} />
      </div>}
    </>}

    {phase === "done" && hand.plan && record && hand.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Pieces packed right</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>Unvoted got out</dt><dd>{record.counts?.stake ?? 0} times</dd></div>
        <div><dt>Fixing owed</dt><dd>about {record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker styles={styles} person={pack.people.summary} text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={hand.plan} shifts={hand.saved} record={record} onDone={hand.afterQuestions} noun="today's pile" />)}
      <div className={styles.actions}>
        {hand.firstCounted && <button className="button button-primary" type="button" onClick={onList}>Write the packing list <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { hand.reset(); setPhase("brief"); setOpen([]); setPacked([]); setToken(null); setOutcome(null); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

function useTablePlayback(steps: readonly DayStep<Piece>[] | null, pace: number, onScene: (scene: RoomReaction | null) => void, end = false) {
  const playback = usePlayback(steps, pace);
  const table = useMemo(() => tableOf(playback.done.flatMap(packedOfStep)), [playback.done]);
  const scene = useMemo(() => runScene(playback.done, steps ? steps.length - playback.shown : 0, playback.finished, 3000, end && playback.finished ? "end" : "room", end && playback.finished),
    [playback.done, playback.shown, playback.finished, steps, end]);
  useEffect(() => { if (steps) onScene(sceneOf(scene)); }, [steps, scene, onScene]);
  return { ...playback, table };
}

function PackingList({ initial, configured, save, onScene, onLaunch, footer }: {
  initial: Rules;
  configured: boolean;
  save: (rules: Record<string, string>, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onLaunch: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Rules>(pack.id, initial);
  const [steps, setSteps] = useState<readonly DayStep<Piece>[] | null>(null);
  const playback = useTablePlayback(steps, 900, onScene);
  const complete = rulesComplete(anyPack, draft);
  const briefing = useBriefing("setup", !configured);
  useEffect(() => { if (!steps) onScene(sceneOf(blank)); }, [steps, onScene]);

  function run() {
    if (!rulesComplete(anyPack, draft)) return;
    const { result, run: saved } = workDay<Piece>(anyPack, "normal", normalPrepDay(), byRules<Piece>(anyPack, draft));
    save(draft, saved);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <ActionPrompt>For each kind of piece, pick the container or reader that takes it.</ActionPrompt>
      <div className={styles.list}>
        {pack.rules.kinds.map(({ id, label, detail, sample }) => <fieldset key={id} className={styles.line}>
          <legend><strong>{label}</strong><small>{detail}{sample.body.length <= 32 && <> · e.g. <code>{sample.body}</code></>}</small></legend>
          <div className={styles.chips}>
            {places.map(({ route }) => <label key={route} data-route={route} data-picked={draft[id] === route || undefined}>
              <input type="radio" name={`kit-line-${id}`} value={route} checked={draft[id] === route} onChange={() => setDraft({ ...draft, [id]: route })} />
              <span>{short[route]}</span>
            </label>)}
          </div>
        </fieldset>)}
      </div>
      <div className={styles.actions}>
        <button className="button button-primary" type="button" disabled={!complete} onClick={run}>Run a normal prep day <ArrowRight size={16} aria-hidden="true" /></button>
        {!complete && <p className={styles.muted}>Pick a place for every kind of piece first.</p>}
      </div>
      {footer}
    </>}
    {steps && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal prep day: ${steps.length - wrong.length} of ${steps.length} pieces went where their reader could use them.` : `Claude is packing on your list… ${playback.shown} of ${steps.length}`}</p>
      {!playback.finished && <>
        <ol className={styles.steps}>{playback.done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
        <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole day</button>
      </>}
      {playback.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>}
        <Speaker styles={styles} person={pack.people.setup} text={wrong.length ? `${wrong.length === 1 ? "One piece" : `${wrong.length} pieces`} went the wrong way. Open each to see which line sent it there, change that line, and run the day again.` : "Every piece went where its reader could use it. The launch is when it counts: thirty pieces, then a parent asks next week's chat."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the packing list</button>
            : <button className="button button-primary" type="button" onClick={onLaunch}>Go to the summer reading launch <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the packing list</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function Launch({ rules: list, heldDate, record, onScene, onList, footer, onHeld }: {
  rules: Record<string, string>;
  heldDate?: string;
  record: (run: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onList: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [day, setDay] = useState<{ result: DayResult<Piece>; old: DayResult<Piece> } | null>(null);
  const playback = useTablePlayback(day?.result.steps ?? null, 600, onScene, true);
  const save = useCallback((run: MissionRun) => record(run), [record]);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  useEffect(() => { if (!day) onScene(sceneOf(blank)); }, [day, onScene]);
  const oldTable = useMemo(() => day ? tableOf(day.old.steps.flatMap(packedOfStep)) : null, [day]);
  const limits = pack.day.limits;
  const briefing = useBriefing("bigDay", !heldDate);

  function start() {
    const worked = workDay<Piece>(anyPack, "big", summerLaunch(), byRules<Piece>(anyPack, list));
    pending.current = worked.run;
    setDay({ result: worked.result, old: worked.old });
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!day} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!heldDate} />
  </>;
  if (!day) return <div className={styles.body}>
    {guideCard}
    <Speaker styles={styles} person={pack.people.bigDay} text={pack.day.brief} />
    {heldDate && <p className={styles.note}>Your packing list held the launch on {heldOn(heldDate)}. Run it again any time you change it.</p>}
    <div className={styles.listCard}>
      <p className={styles.kicker}>Your packing list</p>
      <ul>{pack.rules.kinds.map(({ id, label }) => <li key={id}><span>{label}</span><strong data-route={list[id]}>{short[list[id] as Route]}</strong></li>)}</ul>
    </div>
    <p className={styles.kicker}>To hold the launch</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Start the launch <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onList}>Check the packing list first</button>
    </div>
    {footer}
  </div>;

  const { result, old } = day;
  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const out = done.reduce((sum, step) => sum + step.stake, 0);
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Pieces</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Follow-up time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={out > 0 || undefined}><dt>Unvoted got out</dt><dd>{out} {out === 1 ? "time" : "times"}</dd></div>
    </dl>
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to Saturday</button>
    </>}
    {playback.finished && oldTable && <>
      <p className={styles.kicker}>A parent asks next week's chat in the summer kit Project, and the catalog loads</p>
      <div className={styles.compare}>
        <div data-side="yours">
          <p className={styles.side2}>Your packing list</p>
          <ChatCard chat={freshChat(playback.table.project)} label="Next week's chat" />
          <CatalogCard table={playback.table} label="The catalog" />
          <Goals goals={result.goals} styles={styles} />
        </div>
        <div data-side="old">
          <p className={styles.side2}>{pack.day.replacedName}</p>
          <ChatCard chat={freshChat(oldTable.project)} label="Next week's chat" />
          <CatalogCard table={oldTable} label="The catalog" />
          <Goals goals={old.goals} styles={styles} />
        </div>
      </div>
      <Speaker styles={styles} person={pack.people.bigDay} text={result.passed ? pack.day.held : pack.day.missed} />
      {result.correct < result.served && <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>}
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setDay(null)}><RotateCcw size={16} aria-hidden="true" /> Run the launch again</button>
          : <><button className="button button-primary" type="button" onClick={onList}>Change the packing list</button>
            <button className="button button-text" type="button" onClick={() => setDay(null)}><RotateCcw size={16} aria-hidden="true" /> Run the launch again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
