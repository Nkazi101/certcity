"use client";

// Stifel Theatre's box-office incident room (lib/missions/theatre-seats.ts; the pack is lib/missions/packs/theatre-seats).
//   The incident room: the sold-out night again, item by item. Marcus or Taylor says what is about to happen, the box
//     holds the evidence, and three answers about that item decide it; the room shows what followed (the house lights
//     when someone pages, red seats stop when v8 comes back, the groups light when compared, the replay runs on the
//     projector, cards pile up in the trace service, v10 is held or shipped at the release check).
//   The runbook: one page per kind of item, starting from the old setup; a normal show plays on it.
//   Opening night: a guess, then the same release on the runbook beside the old setup.
// Layout A on all three stages (components/missions/talk-hand.tsx, plan-layouts.tsx); `?work=panel` keeps the older
// seating-chart panel. The room answers in 3D (lib/scene/seats-room.ts).
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { itemFor, speakerOf, theatreSeats as pack } from "../lib/missions/packs/theatre-seats";
import {
  answersOf, blameOf, boardOf, clockText, cohorts, decidedOf, evidenceOf, filledRunbook, hintsOf, house, houseLooks, kinds, moveLabel, moves,
  missOf, nightLine, nightReport, normalShow, oldRunbook, openingNight, pageOf, parseRunbook, playRunbook, practise, questionOf, rate, clueOf, ruleLabel,
  ruleOf, ruleOptions, runbookComplete, runbookPages, sayOf, traceSpans, watchOf,
} from "../lib/missions/theatre-seats";
import type { Concept, Decided, Dimension, HouseView, IncidentItem, Route, Runbook, Slice } from "../lib/missions/theatre-seats";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import type { SeatsScene } from "../lib/scene/seats-room";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import { dayLines, groupIssues, talkLayout } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import styles from "./seats-desk.module.css";

type Stage = "house" | "runbook" | "night";
const stageNames = ["house", "runbook", "night"] as const;
const anyPack = pack as unknown as AnyPack;
const taylor = pack.people.brief;
const marcus = pack.people.setup;
const tabs: readonly (readonly [Stage, string, string])[] = [["house", "The incident room", "Open"], ["runbook", "The runbook", "After your first night"], ["night", "Opening night", "After you write the runbook"]];

const sceneOf = (seats: SeatsScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, seats });
/** A night playing through: the camera stays on the house instead of following each move. */
const playing = (view: HouseView): SeatsScene => ({ ...view, follow: "house" });
/** The view with a slice on top (exploring the house never changes what was decided). */
const withSlice = (view: HouseView, slice: Slice | null): HouseView => slice
  ? { ...view, slice, screen: { mode: "cohort", slice, end: Math.max(10, Math.min(view.clock, view.rollback ?? 185, 185)), rollback: view.rollback } }
  : view;
// CCDV-P has one guide (v1.0) and no December revision, so the codes need no crosswalk (brief §1). The day's recap says
// what to look for while its exam questions are open (`clue`), then each kind's rule once they are checked.
const skillCopy = { practise, rule: (concept: string) => ruleOf(concept) };
/** Said before the first item of a day, so the learner knows they are replaying a night that already happened. */
const replaying = "The sold-out night again, item by item.";
const staff = "Marcus's time";

export function SeatsDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The runbook line the opening night sent you back to change, so the runbook opens on it.
  const [lineFocus, setLineFocus] = useState<string | null>(null);
  // Kinds answered on the board this visit, before any record holds them (a day left part-way), so the runbook doesn't
  // say "You haven't met this yet" about a kind just handled.
  const [handled, setHandled] = useState<ReadonlySet<Concept>>(new Set());
  const onHandled = useCallback((kinds: readonly Concept[]) => setHandled((before) => kinds.every((kind) => before.has(kind)) ? before : new Set([...before, ...kinds])), []);
  const { state, shifts, setShifts, saveSetup } = useMissionData(anyPack);
  const saved = useMemo(() => parseRunbook(state?.rules), [state]);
  const configured = runbookComplete(saved);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, configured, !!heldDay(state), stageNames);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: Record<Concept, Route>, run?: MissionRun) => saveSetup("", next, run), [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { house: true, runbook: counted > 0 || Object.keys(saved).length > 0, night: configured };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    // A runbook saved before "When the alarm rings" existed opens on that page, with the rest as it was.
    const missing = runbookPages.findIndex(({ kind }) => !saved[kind]);
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="seats-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="seats-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the incident room" label="Incident room stages" />
      {stage === "house" && <TalkHouse shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured}
        stages={nav} onClose={onClose} onNext={() => setStage("runbook")} currentGuide={!!currentGuide} onHandled={onHandled} />}
      {stage === "runbook" && <TalkRunbook initial={filledRunbook(saved)} start={!configured && Object.keys(saved).length > 0 && missing >= 0 ? missing : undefined}
        configured={configured} save={save} onScene={onScene} onNight={() => setStage("night")} footer={progress?.(null)}
        stages={nav} shifts={shifts} handled={handled} focus={lineFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "night" && runbookComplete(saved) && <TalkOpeningNight runbook={saved} state={state} save={(run) => save(saved, run)} onScene={onScene}
        onRunbook={(line) => { setLineFocus(line ?? null); setStage("runbook"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="seats-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="seats-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the seating chart" label="Incident room stages" />
    {stage === "house" && <House shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} onRunbook={() => setStage("runbook")} />}
    {stage === "runbook" && <RunbookStage initial={saved} configured={configured} save={save} onScene={onScene} onNight={() => setStage("night")} footer={progress?.(null)} />}
    {stage === "night" && runbookComplete(saved) && <Night runbook={saved} state={state} save={save} onScene={onScene} onRunbook={() => setStage("runbook")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the incident room ------------------------------------------------------------------------------

/** "Try another slice" under a comparison's result: the room and the projector follow; the answer stays as given. */
const tries: readonly { label: string; slice: Slice }[] = [
  { label: "Tool version", slice: { by: "tool", value: "v4" } }, { label: "Venue", slice: { by: "venue", value: "stifel" } },
  { label: "Language", slice: { by: "language", value: "es" } }, { label: "Time", slice: { by: "time", value: "after" } },
];
function SliceTry({ current, onSlice }: { current: Slice | null; onSlice: (slice: Slice) => void }) {
  return <div className={styles.sliceTry} role="group" aria-label="Try another slice">
    <span>Try another slice:</span>
    {tries.map(({ label, slice }) => <button key={label} type="button" aria-pressed={current?.by === slice.by} onClick={() => onSlice(slice)}>{label}</button>)}
  </div>;
}

/** The night so far, before the item in front of the learner (its evidence and its person's line depend on it). */
const beforeOf = (done: readonly HandDone<IncidentItem>[], item: IncidentItem) =>
  boardOf(done.filter((entry) => entry.item.id !== item.id).map(({ item: at, route, correct }) => ({ item: at, route, correct })));

function TalkHouse({ shifts, onRecorded, onScene, progress, first, stages, onClose, onNext, currentGuide, onHandled }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; stages: StageNav; onClose: () => void; onNext: () => void; currentGuide: boolean;
  onHandled: (kinds: readonly Concept[]) => void;
}) {
  // A slice tried on a comparison's result, kept only while that result is on screen (`at` is how many were done).
  const [explore, setExplore] = useState<{ slice: Slice; at: number } | null>(null);
  // The moves so far, as the room last folded them; the speaker and the box read the night before their item from it.
  const nightRef = useRef<{ done: readonly HandDone<IncidentItem>[] }>({ done: [] });
  // The room hears every move after it is folded (an effect in TalkHand), which is when the kinds handled are passed up.
  const sceneOut = useCallback((scene: RoomReaction | null) => { onScene(scene); onHandled(nightRef.current.done.map(({ item }) => item.kind)); }, [onScene, onHandled]);
  const story = useMemo((): HandStory<IncidentItem> => {
    const night = nightRef.current;
    return {
      title: "The incident room",
      open: "Open tonight's board",
      returning: "The sold-out night again. Each item is about to happen; you decide.",
      conceptOf: (item) => item.kind,
      speaker: (item) => {
        const who = speakerOf(item.from);
        const firstOfDay = night.done.every((entry) => entry.item.id === item.id);
        return { name: who.name, role: who.role, portrait: who.portrait, line: `${firstOfDay ? `${replaying} ` : ""}${sayOf(item, beforeOf(night.done, item))}` };
      },
      box: (item) => {
        const evidence = evidenceOf(item, beforeOf(night.done, item));
        return { kind: evidence.kind, headline: evidence.headline, lines: evidence.lines, papersLabel: "More details", papers: evidence.papers };
      },
      question: questionOf,
      answers: (item) => answersOf(item),
      hints: hintsOf,
      rightRule: (concept, item) => ruleOf(concept, item),
      missNote: (item) => missOf(item),
      watch: (item, route) => watchOf(item, route),
      nextLabel: "Next item",
      resultExtra: (item) => item.kind === "cohort"
        ? <SliceTry current={explore && explore.at === night.done.length ? explore.slice : null} onSlice={(slice) => setExplore({ slice, at: night.done.length })} />
        : null,
      readings: (done) => {
        const outcomes = done.map(({ item, route }) => pack.consequence(item, route as Route));
        const wrong = outcomes.filter(({ stake }) => stake).length, leaks = outcomes.filter(({ exposed }) => exposed).length;
        return [
          ...(wrong ? [{ label: "", value: `${wrong} sent guests to wrong seats`, bad: true }] : []),
          ...(leaks ? [{ label: "", value: `${leaks} sent card numbers or names out`, bad: true }] : []),
        ];
      },
      scene: ({ done, reviewing }) => {
        night.done = done;
        const board = boardOf(done.map(({ item, route, correct }): Decided => ({ item, route, correct })));
        // While a result is read the camera stays on where the move acted; the next item brings it back to the house.
        return sceneOf({ ...withSlice(board, reviewing && explore && explore.at === done.length ? explore.slice : null), hold: reviewing });
      },
      clue: clueOf,
      next: "Write the runbook",
      skills: skillCopy,
    };
  }, [explore]);
  return <TalkHand<IncidentItem> pack={anyPack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={sceneOut} progress={progress}
    first={first} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

// ---- Layout A, stage 2: the runbook, one page per kind -------------------------------------------------------------------

/** One example of a kind for a learner who hasn't met it yet: its first item's evidence, kind, headline and first fact
 *  (both facts pushed the page's answers too far down the box). */
function sampleOf(kind: Concept) {
  const item = itemFor(kind, 0);
  const evidence = evidenceOf(item);
  return { kind: evidence.kind, headline: evidence.headline, lines: evidence.lines.slice(0, 1), papers: [] };
}
const lineAtFault = (step: DayStep<IncidentItem>) => {
  const action = step.actions.at(-1)!;
  const kind = (action.item as IncidentItem).kind;
  return { setting: kind, because: blameOf(kind, action.route) };
};
const harmLines = (steps: readonly DayStep<IncidentItem>[]) => {
  const leaks = steps.reduce((sum, step) => sum + step.exposed, 0);
  return leaks ? [{ label: "", value: `${leaks} sent card numbers or names out`, bad: true }] : [];
};

function TalkRunbook({ initial, start, configured, save, onScene, onNight, footer, stages, shifts, handled, focus, onClose, currentGuide }: {
  initial: Record<Concept, Route>; start?: number; configured: boolean; save: (next: Record<Concept, Route>, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void; onNight: () => void; footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>;
  handled: ReadonlySet<Concept>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  // Met: on a counted day, on a practice day, or handled earlier this visit (no record holds those yet).
  const met = useMemo(() => metKinds(shifts, handled), [shifts, handled]);
  const [draft, setDraft] = useSetupDraft<Record<Concept, Route>>(pack.id, initial);
  const [ran, setRan] = useState<{ runbook: Record<Concept, Route>; steps: readonly DayStep<IncidentItem>[]; served: number; correct: number } | null>(null);
  const [viewing, setViewing] = useState<Concept | null>(null);
  const playback = usePlayback(ran?.steps ?? null, 650);
  const scene = useMemo((): SeatsScene => ran ? playing(boardOf(decidedOf(playback.done)))
    // While a page is open, Marcus walks to where that line acts and the camera stays there.
    : viewing ? { ...boardOf([]), latest: { id: 1000 + runbookPages.findIndex(({ kind }) => kind === viewing), harm: false, kind: viewing }, hold: true } : boardOf([]),
  [ran, playback.done, viewing]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const today = useMemo(() => oldRunbook(), []);
  const onView = useCallback((setting: string) => setViewing(setting as Concept), []);
  function run() {
    const { result, run: savedRun } = workDay<IncidentItem>(anyPack, "normal", normalShow(), (customers, limits) => playRunbook(draft, customers, limits));
    save(draft, savedRun);
    setRan({ runbook: draft, steps: result.steps, served: result.served, correct: result.correct });
  }
  const wrong = ran?.steps.filter(({ correct }) => !correct) ?? [];
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The runbook" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} start={start} onView={onView} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: marcus.name, role: marcus.role, portrait: marcus.portrait }}
      words={{ run: "Play a normal show on the runbook", rerun: "Play the show again", next: "Go to opening night", skip: "Show the whole show", today: "The old setup", room: "In the room", change: "Change the runbook" }}
      settings={runbookPages.map((page) => ({
        // A page's hint looks back at the day; for a kind not met yet it gives the rule instead.
        id: page.kind, name: page.name, question: page.question, room: page.room, line: page.line, hints: [met.has(page.kind) ? page.hint : hintsOf(itemFor(page.kind, 0))[1]],
        skill: { code: kit.objectiveOf(page.kind), name: kit.tag(page.kind).name },
        options: page.options.map(({ route, label, detail }) => ({ id: route, label, detail })),
        picked: draft[page.kind] ?? "", today: today[page.kind],
        sample: sampleOf(page.kind), kinds: [page.kind],
      }))}
      onPick={(kind, route) => setDraft((before) => ({ ...before, [kind]: route as Route }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.served, right: ran.correct,
        lines: [...(() => { const wrongSeats = playback.done.reduce((sum, step) => sum + step.stake, 0); return wrongSeats ? [{ label: "", value: `${wrongSeats} sent guests to wrong seats`, bad: true }] : []; })(), ...harmLines(playback.done)],
        say: !playback.finished ? "The board runs on your runbook. Watch the house: each seat is a conversation, red where a guest got a wrong seat."
          : wrong.length ? `A normal show: ${ran.correct} of ${ran.served} right. Each one that went wrong names the runbook line to change.`
          : `Every item got the right answer. The red seats are guests sent to a wrong seat before v8 came back at ${clockText(boardOf(decidedOf(ran.steps)).rollback ?? 185)}. Opening night is the real test: the same release, twenty items, and v10 a month later.` } : null}
      issues={ran && playback.finished ? groupIssues(ran.steps, runbookPages.map(({ kind }) => kind), lineAtFault) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onNight} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: opening night ------------------------------------------------------------------------------------

/** The guess before the curtain: when the runbook's alarm pages, which is what its two windows decide. */
const pageGuesses = [
  { id: "early", label: "By 19:50", detail: "Within forty minutes of v9 going out" },
  { id: "later", label: "Between 19:50 and 21:40", detail: "Once it has run a good while" },
  { id: "never", label: "Not before the 21:40 complaint", detail: "Nothing pages; a guest does" },
] as const;
const pageBucket = (paged: number | null) => paged === null ? "never" : paged <= 50 ? "early" : "later";
const pageText = (paged: number | null) => paged === null
  ? "Nothing paged: the alarm never watched wrong seats over a short enough window, so the house stayed dark until a guest complained at 21:40."
  : `Your runbook paged Marcus at ${clockText(paged)}. The last hour's wrong-seat rate passed 1.5% about 39 minutes after v9 went out (that window says it's real), and the last 5 minutes were above it too (still happening).`;

/** "paged at 19:49", "was dark until the 21:40 complaint", "never paged". */
const noticed = (paged: string) => paged.startsWith("Paged") ? paged.replace("Paged", "paged") : paged.startsWith("Dark") ? "was dark until the 21:40 complaint" : "never paged";
const wentBack = (back: string) => back === "Still on v9" ? "never went back to v8" : `was back on v8 at ${back}`;

function TalkOpeningNight({ runbook, state, save, onScene, onRunbook, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  runbook: Record<Concept, Route>; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void;
  onRunbook: (line?: string) => void; footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [night, setNight] = useState<{ result: DayResult<IncidentItem>; old: DayResult<IncidentItem> } | null>(null);
  const playback = usePlayback(night?.result.steps ?? null, 480);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const board = useMemo(() => boardOf(decidedOf(playback.done)), [playback.done]);
  useEffect(() => { onScene(sceneOf(night ? playing(board) : board)); }, [board, night, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const person = pack.people.bigDay;
  function start() {
    const { result, old, run } = workDay<IncidentItem>(anyPack, "big", openingNight(), (customers, dayLimits) => playRunbook(runbook, customers, dayLimits));
    pending.current = run;
    setNight({ result, old });
  }
  const latest = playback.done.at(-1);
  const finished = night && playback.finished ? (() => {
    const { result, old } = night;
    const mine = nightReport(boardOf(decidedOf(result.steps)));
    const theirs = nightReport(boardOf(decidedOf(old.steps)));
    const paged = boardOf(decidedOf(result.steps)).paged;
    const mineWrong = Number(mine.wrong.replace(/\D/g, "")), oldWrong = Number(theirs.wrong.replace(/\D/g, ""));
    return {
      passed: result.passed,
      headline: oldWrong > mineWrong
        ? <>The old setup {noticed(theirs.paged)} and {wentBack(theirs.back)}: {theirs.wrong} wrong seats. Yours {noticed(mine.paged)} and {wentBack(mine.back)}: {mine.wrong}.{mine.v10.includes("held") ? " It also held v10 at the release check." : ""}</>
        : <>Your runbook held opening night.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} right` }, ...dayLines(result.steps, limits, staff, "wrong-seat items"), ...harmLines(result.steps)],
      old: `The old setup on the same night: ${old.stake} items sent guests to wrong seats, ${old.exposed} sent card numbers or names out, ${old.staffMinutes} minutes of Marcus's time.`,
      guess: guess ? { right: guess === pageBucket(paged), text: pageText(paged) } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, runbookPages.map(({ kind }) => kind), lineAtFault),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!night} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Opening night" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(runbookPages.map(({ kind, name }) => [kind, name]))}
      words={{ running: "The curtain's up. The incident room runs on your runbook. Each seat is a conversation; red is a wrong seat sent.", skip: "Skip to the curtain call", again: "Run the night again", goals: "To hold the night", plan: "Your runbook", change: "Change the runbook",
        guess: "Before the curtain: when will your runbook page Marcus?", guessNote: "A guess, not a score. Picking one raises the curtain." }}
      person={finished ? { ...(finished.passed ? taylor : marcus), line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: person.name, role: person.role, portrait: person.portrait, line: "Opening night is the sold-out night again, on your runbook. Prompt v9 goes out at 19:10, as it did. Twenty items reach the board, and nobody improvises." }}
      before={night ? null : { goals: goalLabels(anyPack),
        plan: runbookPages.map(({ kind, name }) => ({ name, value: ruleLabel(kind, runbook[kind]) })),
        note: held ? `Your runbook held opening night on ${heldOn(held.date)}. Run it again any time you change the runbook.` : undefined,
        guesses: pageGuesses, onGuess: (id) => { setGuess(id); start(); } }}
      running={night && !playback.finished ? { lines: [...dayLines(playback.done, limits, staff, "wrong-seat items"), ...harmLines(playback.done)], shown: playback.shown, total: night.result.served,
        latest: latest ? `${(latest.actions[0].item as IncidentItem).at} · ${latest.customer.name}: ${nightLine(latest.actions.at(-1)!.text)}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setNight(null); setGuess(null); }} onPlan={onRunbook} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel) ---------------------------------------------------------------------------------------

/** The replayed trace as the projector shows it. */
function Waterfall({ row }: { row: string }) {
  return <ol className={styles.waterfall} aria-label="The trace, span by span">
    {traceSpans(row).map((span) => <li key={span.label} data-tone={span.tone}>
      <span className={styles.spanName}>{span.source} · {span.label}<small>{span.detail}</small></span>
      <span className={styles.spanTrack}><i style={{ marginLeft: `${span.start}%`, width: `${span.end - span.start}%` }} /></span>
    </li>)}
  </ol>;
}

function ItemCard({ item }: { item: IncidentItem }) {
  const card = pack.card(item);
  const papers = pack.context?.({ items: [item] } as never) ?? [];
  const who = speakerOf(item.from);
  return <article className={styles.card}>
    <p className={styles.programme}>{item.at} · {who.name}</p>
    <h3 className={styles.cardTitle}>{card.heading}</h3>
    <p className={styles.quote}>“<Glossed text={item.line} />”</p>
    <dl className={styles.facts}>{item.facts.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd>{value}</dd></div>)}</dl>
    {papers.length > 0 && <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title} data-trusted={paper.trusted || undefined}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>}
  </article>;
}

const lookName = { ".": "dark", o: "ok", x: "wrong", "-": "dim" } as const;

/** The seating chart: the house as a seat map, and the slicer. */
function SeatChart({ view, slice, onSlice }: { view: HouseView; slice: Slice | null; onSlice: (slice: Slice | null) => void }) {
  const shown = useMemo(() => withSlice(view, slice), [view, slice]);
  const looks = useMemo(() => houseLooks(shown), [shown]);
  const [by, setBy] = useState<Dimension | null>(slice && slice.by !== "random" ? slice.by : null);
  const counts = useMemo(() => ({ wrong: [...looks].filter((look) => look === "x").length, dark: [...looks].filter((look) => look === ".").length }), [looks]);
  const cohort = by ? cohorts.find((entry) => entry.by === by)! : null;
  const status = shown.slice ? (shown.slice.by === "random" ? `${shown.slice.count} random traces lit` : "The slice is lit; the rest of the house is dimmed")
    : counts.dark === house.length ? "The house is dark: nobody is looking yet" : `${counts.wrong} seats red`;
  return <div className={styles.chart}>
    <p className={styles.chartHead}><strong>The house</strong><span>{clockText(shown.clock)}</span></p>
    <div className={styles.stageEdge} aria-hidden="true">Stage</div>
    <div className={styles.seats} role="img" aria-label={`Seat map: ${status}.`}>
      {house.map((seat) => <span key={seat.index} className={styles.seat} data-look={lookName[looks[seat.index] as keyof typeof lookName]} data-aisle={seat.col === 12 || undefined} />)}
    </div>
    <p className={styles.legend}><span className={styles.key} data-look="dark" />unlit <span className={styles.key} data-look="ok" />right <span className={styles.key} data-look="wrong" />wrong seat <span className={styles.key} data-look="dim" />outside the slice</p>
    <p className={styles.status} aria-live="polite">{status}</p>
    <div className={styles.slicer} role="group" aria-label="Slice the house by">
      <span className={styles.slicerLabel}>Slice by</span>
      {cohorts.map((entry) => <button key={entry.by} type="button" className={styles.sliceChip} aria-pressed={by === entry.by} onClick={() => { setBy(by === entry.by ? null : entry.by); if (by === entry.by) onSlice(null); }}>{entry.label}</button>)}
      {slice && <button type="button" className={styles.sliceChip} onClick={() => { setBy(null); onSlice(null); }}>Clear</button>}
    </div>
    {cohort && <table className={styles.cohorts}>
      <caption>Failure rate by {cohort.label.toLowerCase()}, the whole night</caption>
      <tbody>{cohort.rows.map((row) => <tr key={row.value} data-picked={slice?.by === cohort.by && slice.value === row.value || undefined}>
        <th scope="row"><button type="button" className={styles.rowButton} onClick={() => onSlice({ by: cohort.by, value: row.value })}>{row.label}</button></th>
        <td>{row.conversations.toLocaleString("en-US")}</td>
        <td>{rate(row.failed, row.conversations)}</td>
      </tr>)}</tbody>
    </table>}
  </div>;
}

function StepLine({ step, runbook }: { step: DayStep<IncidentItem>; runbook?: Runbook }) {
  const action = step.actions[0];
  const item = action.item as IncidentItem;
  const note = step.correct ? null : pack.content.conceptNotes[item.kind];
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{item.at} · {item.title}</strong> <span className={styles.muted}>→ {moveLabel(item, action.route)}</span>
    <p><Glossed text={action.text} /></p>
    {note && <details><summary>Why</summary>
      <p><strong>{pack.people.why(item.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p>
      {runbook && <p className={styles.ruleLine}>Your runbook, {pageOf(item.kind).name.toLowerCase()}: “{ruleLabel(item.kind, runbook[item.kind] ?? "")}”</p>}
    </details>}
  </li>;
}

function House({ shifts, onRecorded, onScene, progress, first, onRunbook }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onRunbook: () => void;
}) {
  const hand = useHandDay<IncidentItem>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [decided, setDecided] = useState<(Decided & { ticket: number })[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string; who?: string; replay?: string } | null>(null);
  const [slice, setSlice] = useState<Slice | null>(null);
  const board = useMemo(() => boardOf(decided), [decided]);
  const view = useMemo(() => withSlice(board, slice), [board, slice]);
  useEffect(() => { onScene(sceneOf(view)); }, [view, onScene]);
  const briefing = useBriefing("hand", first && hand.available);

  function start(practice: boolean) {
    hand.start(practice);
    setDecided([]); setOutcome(null); setSlice(null); setSelected(0); setPhase("work");
  }

  function act(route: Route) {
    const plan = hand.plan;
    if (!plan || selected === null) return;
    const item = plan.tickets[selected].items[0];
    const result = hand.decide(selected, item, route);
    const next = [...decided, { item, route, correct: result.correct, ticket: selected }];
    setDecided(next);
    setSlice(null);
    setOutcome({ correct: result.correct, text: result.text, ...(item.kind === "trace" && { replay: item.row ?? "K" }),
      ...(!result.correct && { note: pack.content.conceptNotes[item.kind].note, who: pack.people.why(item.kind).name.split(" ")[0] }) });
    const done = new Set(next.map(({ ticket }) => ticket));
    const remaining = plan.tickets.map((_, index) => index).filter((index) => !done.has(index));
    setSelected(remaining[0] ?? null);
    if (remaining.length) return;
    hand.finish();
    window.setTimeout(() => setPhase("done"), 900);
  }

  const plan = hand.plan;
  const doneTickets = new Set(decided.map(({ ticket }) => ticket));
  const item = plan && selected !== null ? plan.tickets[selected].items[0] : null;
  const record = hand.record;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!hand.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker person={taylor} styles={styles} text={hand.available ? (first ? pack.copy.first : "The board has tonight's items.") : practiceDayLine("Tonight's board is done.", "night")} />
      <div className={styles.actions}>
        {hand.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the board <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel("night")}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && plan && <>
      {phase === "work" && <div className={styles.board} role="list" aria-label={pack.copy.itemsLabel}>
        {plan.tickets.map((ticket, index) => doneTickets.has(index) ? null
          : <button key={ticket.id} type="button" role="listitem" className={styles.chip} aria-pressed={selected === index} onClick={() => setSelected(index)}>
            <small>{ticket.items[0].at}</small>{ticket.customer}
          </button>)}
      </div>}
      {outcome && <p className={styles.outcome} data-correct={outcome.correct}>{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
        <span><Glossed text={outcome.text} />{outcome.note && <><br /><em>{outcome.who}: <Glossed text={outcome.note} /></em></>}</span></p>}
      {outcome?.replay && <Waterfall row={outcome.replay} />}
      {phase === "work" && item && <div className={styles.work}>
        <ItemCard item={item} />
        <ActionPrompt>{`${item.at} · ${speakerOf(item.from).name}: ${questionOf(item)}`}</ActionPrompt>
        <div className={styles.moves} role="group" aria-label={pack.copy.routesLabel}>
          {moves(item).map(({ route, label, hint }) => <button key={route} type="button" className={styles.move} onClick={() => act(route)}>
            <strong>{label}</strong><small>{hint}</small>
          </button>)}
        </div>
      </div>}
      <SeatChart view={board} slice={slice} onSlice={setSlice} />
    </>}

    {phase === "done" && plan && record && hand.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Items answered right</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{record.counts?.stake ?? 0}</dd></div>
        <div><dt>Marcus’s follow-up</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker person={taylor} styles={styles} text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={plan} shifts={hand.saved} record={record} onDone={hand.afterQuestions} noun="tonight’s board" />)}
      <div className={styles.actions}>
        {hand.firstCounted && <button className="button button-primary" type="button" onClick={onRunbook}>Write the runbook <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { hand.reset(); setPhase("brief"); setDecided([]); setSlice(null); setOutcome(null); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

function useNightScene(steps: readonly DayStep<IncidentItem>[] | null, pace: number, slice: Slice | null, onScene: (scene: RoomReaction | null) => void) {
  const playback = usePlayback(steps, pace);
  const board = useMemo(() => boardOf(decidedOf(playback.done)), [playback.done]);
  const view = useMemo(() => withSlice(board, slice), [board, slice]);
  useEffect(() => { onScene(sceneOf(view)); }, [view, onScene]);
  return { ...playback, board };
}

function RunbookStage({ initial, configured, save, onScene, onNight, footer }: {
  initial: Runbook;
  configured: boolean;
  save: (next: Record<Concept, Route>, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onNight: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Runbook>(pack.id, initial);
  const [ran, setRan] = useState<Record<Concept, Route> | null>(null);
  const [steps, setSteps] = useState<readonly DayStep<IncidentItem>[] | null>(null);
  const [slice, setSlice] = useState<Slice | null>(null);
  const playback = useNightScene(steps, 650, slice, onScene);
  useEffect(() => { if (!steps) onScene(sceneOf(boardOf([]))); }, [steps, onScene]);
  const complete = runbookComplete(draft);
  const briefing = useBriefing("setup", !configured);

  function run() {
    if (!runbookComplete(draft)) return;
    const { result, run: saved } = workDay<IncidentItem>(anyPack, "normal", normalShow(), (customers, limits) => playRunbook(draft, customers, limits));
    save(draft, saved);
    setRan(draft); setSlice(null);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <ActionPrompt>For each kind of item, pick the answer it gets on opening night.</ActionPrompt>
      <form className={styles.runbook} onSubmit={(event) => { event.preventDefault(); run(); }}>
        <p className={styles.runbookTitle}>Incident runbook<small>Box-office agent · one standing answer per kind of item</small></p>
        {kinds.map((kind) => <fieldset key={kind.id} className={styles.rule}>
          <legend><strong>{kind.label}</strong><small>{kind.detail}</small></legend>
          <div className={styles.options}>
            {ruleOptions(kind.id).map((option) => <label key={option.route} data-picked={draft[kind.id] === option.route || undefined}>
              <input type="radio" name={`rule-${kind.id}`} value={option.route} checked={draft[kind.id] === option.route} onChange={() => setDraft({ ...draft, [kind.id]: option.route })} />
              <span>{option.label}</span>
            </label>)}
          </div>
        </fieldset>)}
        <div className={styles.actions}>
          <button className="button button-primary" type="submit" disabled={!complete}>Play a normal show <ArrowRight size={16} aria-hidden="true" /></button>
          {!complete && <p className={styles.muted}>Pick an answer for every kind of item.</p>}
        </div>
      </form>
      {footer}
    </>}
    {steps && ran && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal show: ${steps.length - wrong.length} of ${steps.length} items got the right answer.` : `The board runs on your runbook… ${playback.shown} of ${steps.length}`}</p>
      <SeatChart view={playback.board} slice={slice} onSlice={setSlice} />
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole night</button>}
      {playback.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={(step.actions[0].item as IncidentItem).id} step={step} runbook={ran} />)}</ol>}
        <Speaker person={marcus} styles={styles} text={wrong.length ? `${wrong.length === 1 ? "One item" : `${wrong.length} items`} went the wrong way. Open each to see which line sent it, change the runbook, and play the show again.` : "Every item got the right answer. Opening night is when it counts: the same release, twenty items, and a month later, v10."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the runbook</button>
            : <button className="button button-primary" type="button" onClick={onNight}>Go to opening night <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the runbook</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function Night({ runbook, state, save, onScene, onRunbook, footer, onHeld }: {
  runbook: Record<Concept, Route>;
  state: MissionRulesState;
  save: (next: Record<Concept, Route>, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onRunbook: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<IncidentItem> | null>(null);
  const [before, setBefore] = useState<DayResult<IncidentItem> | null>(null);
  const [slice, setSlice] = useState<Slice | null>(null);
  const playback = useNightScene(result?.steps ?? null, 480, slice, onScene);
  useEffect(() => { if (!result) onScene(sceneOf(boardOf([]))); }, [result, onScene]);
  const record = useCallback((run: MissionRun) => save(runbook, run), [save, runbook]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const held = heldDay(state);
  const limits = pack.day.limits;
  const briefing = useBriefing("bigDay", !held);
  const reports = useMemo(() => result && before ? { mine: nightReport(boardOf(decidedOf(result.steps))), old: nightReport(boardOf(decidedOf(before.steps))) } : null, [result, before]);

  function start() {
    const { result: night, old, run } = workDay<IncidentItem>(anyPack, "big", openingNight(), (customers, nightLimits) => playRunbook(runbook, customers, nightLimits));
    pending.current = run;
    setSlice(null); setBefore(old); setResult(night);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker person={taylor} styles={styles} text={pack.day.brief} />
    {held && <p className={styles.note}>Your runbook held opening night on {heldOn(held.date)}. Run it again any time you change the runbook.</p>}
    <ul className={styles.ruleSummary} aria-label="Your runbook">{runbookPages.map((page) => <li key={page.kind}><small>{page.name}</small>{ruleLabel(page.kind, runbook[page.kind])}</li>)}</ul>
    <p className={styles.kicker}>To hold the night</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Raise the curtain <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onRunbook}>Check the runbook first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const minutes = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const stake = done.reduce((sum, step) => sum + step.stake, 0);
  const exposed = done.reduce((sum, step) => sum + step.exposed, 0);
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Items</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={minutes > limits.staffMinutes || undefined}><dt>Marcus’s time</dt><dd>{minutes} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={stake + exposed > 0 || undefined}><dt>Wrong seats · card leaks</dt><dd>{stake} · {exposed}</dd></div>
    </dl>
    <SeatChart view={playback.board} slice={slice} onSlice={setSlice} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={(step.actions[0].item as IncidentItem).id} step={step} runbook={runbook} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to the curtain call</button>
    </>}
    {playback.finished && <>
      {before && reports && <table className={styles.compare}>
        <caption>Opening night, side by side</caption>
        <thead><tr><th scope="col" /><th scope="col">Your runbook</th><th scope="col">The old setup</th></tr></thead>
        <tbody>
          {result.goals.map((goal, index) => <tr key={goal.label}><th scope="row">{goal.label}</th>
            <td data-passed={goal.passed}>{goal.passed ? "✓ Held" : "✕ Missed"}</td>
            <td data-passed={before.goals[index]?.passed}>{before.goals[index]?.passed ? "✓ Held" : "✕ Missed"}</td></tr>)}
          {(["paged", "back", "wrong", "slice", "replay", "v10", "cards"] as const).map((key) => <tr key={key}><th scope="row">{({ paged: "Who noticed", back: "Back on v8", wrong: "Wrong seats", slice: "The slice", replay: "The replay", v10: "Prompt v10", cards: "Trace service" })[key]}</th>
            <td>{reports.mine[key]}</td><td>{reports.old[key]}</td></tr>)}
        </tbody>
      </table>}
      <Goals goals={result.goals} styles={styles} />
      <Speaker person={result.passed ? taylor : marcus} styles={styles} text={result.passed ? pack.day.held : pack.day.missed} />
      {before && <p className={styles.note}>{pack.day.replacedName} on the same night: {before.stake} items sent guests to wrong seats, {before.exposed} sent card numbers out, {before.staffMinutes} min of Marcus’s time.</p>}
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={(step.actions[0].item as IncidentItem).id} step={step} runbook={runbook} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the night again</button>
          : <><button className="button button-primary" type="button" onClick={onRunbook}>Change the runbook</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the night again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
