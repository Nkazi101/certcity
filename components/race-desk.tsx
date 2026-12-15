"use client";

// Ballpark Village's plaza assistant review table (lib/missions/plaza-race.ts; the pack is
// lib/missions/packs/plaza-race.ts; the design is research/mission-briefs/plaza-race.md).
//   The review table: every plan to change the plaza's kiosks stops here first (a new version that passed its release
//     test, a grading model about to decide releases, a race between two versions on the big screen, the bill, slow
//     first words, the overnight reports, a guest at the kiosk). Jordan or Ana says what the team is about to do; the box
//     holds the evidence; three answers about that plan decide it, one of them always the plan itself. Going ahead is
//     right on three kinds, so "never say yes" fails too.
//   The scorecard: seven standing policies, one page each, starting blank on every visit (unless game weekend sent you
//     back to one); a normal week plays on them.
//   Game weekend: a guess at what saying yes to everything would cost, then a month of plaza traffic beside it.
// Layout A on all three stages (components/missions/talk-hand.tsx, plan-layouts.tsx); `?work=panel` keeps the older
// panel with its seven calls on every plan. The room answers in 3D (lib/scene/race-room.ts), where Jordan and Ana work
// each plan's instrument and guests come and go at the kiosk.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { headingOf, plazaRace as pack, proposalOf, readingFor } from "../lib/missions/packs/plaza-race";
import type { Concept, Reading, Route } from "../lib/missions/packs/plaza-race";
import {
  afterCall, answersOf, bandOf, callGroups, clues, emptyScorecard, evidenceOf, gameMonth, guessBands, hints, instrumentName, instrumentOf,
  instrumentsAfter, instrumentsAfterMoves, missOf, normalWeek, oldScorecard, optionOf, planLine, playScorecard, practise, questionOf,
  readSettings, routeHint, routeLabel, ruleOf, rules, rulesScorecard, sayOf, sceneOf, scorecardComplete, scorecardRules, scorecardSections,
  settingIds, settingOf, settingPages, settingScene, settingsComplete, settingsToScorecard, blankSettings, speakerOf, startingInstruments, watchOf,
} from "../lib/missions/plaza-race";
import type { Instruments, RaceScene, Scorecard, SettingId, Settings } from "../lib/missions/plaza-race";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState, ShiftTicket } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { raceFlagPoint } from "../lib/scene/race-room";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanIssue, PlanSample } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import { dayLines, groupIssues, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import styles from "./race-desk.module.css";

type Stage = "table" | "scorecard" | "weekend";
const stageNames = ["table", "scorecard", "weekend"] as const;
const anyPack = pack as unknown as AnyPack;
const jordan = pack.people.brief;
const ana = pack.people.setup;
/** The seven policies as the learner wrote them, saved beside the per-kind rules they amount to. */
const setupKey = "certcity.shift.v1.plaza-race-scorecard";

/** Short names for the calls, for the older panel's scorecard chips. */
const shortName: Record<Route, string> = {
  ship: "Go ahead", refresh: "Rebuild test", calibrate: "Advise; check", wait: "Keep running",
  layout: "Guide first", stream: "Stream", batch: "Batch",
};
const goalText = (label: string) => label;
const toScene = (race: RaceScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, race });
// CCDV-P has one guide (v1.0) and no December revision, so its codes need no crosswalk (brief §1).
const skillCopy = { practise, rule: (concept: string) => rules[concept as Concept] };
const tabs: readonly (readonly [Stage, string, string])[] = [["table", "The review table", "Open"], ["scorecard", "The scorecard", "After your first day"], ["weekend", "Game weekend", "After the scorecard"]];

export function RaceDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  const talk = talkLayout();
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, setupKey);
  const card = useMemo(() => rulesScorecard(state?.rules as Record<string, string> | undefined), [state]);
  const settings = useMemo(() => readSettings(setup, card), [setup, card]);
  // Layout A plays the seven policies; a card saved on the older nine-row form that no set of policies gives opens blank.
  const configured = talk ? !!settings : scorecardComplete(card);
  const remade = talk && scorecardComplete(card) && !settings;
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, configured, !!heldDay(state), stageNames);
  // The setting game weekend sent you back to change, so the scorecard opens on it.
  const [settingFocus, setSettingFocus] = useState<string | null>(null);
  // Kinds handled by hand this visit, before any record holds them, so the scorecard doesn't call them unmet.
  const [handled, setHandled] = useState<ReadonlySet<Concept>>(new Set());
  const onHandled = useCallback((kinds: readonly Concept[]) => setHandled((before) => kinds.every((kind) => before.has(kind)) ? before : new Set([...before, ...kinds])), []);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: Scorecard, run?: MissionRun) => saveSetup("", scorecardRules(next), run), [saveSetup]);
  const saveSettings = useCallback((next: Settings, run?: MissionRun) => saveSetup(JSON.stringify(next), scorecardRules(settingsToScorecard(next)), run), [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { table: true, scorecard: counted > 0 || configured, weekend: configured };
  if (talk) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="race-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="race-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the review table" label="Review table stages" />
      {stage === "table" && <TalkTable shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured}
        stages={nav} onClose={onClose} onNext={() => setStage("scorecard")} currentGuide={!!currentGuide} onHandled={onHandled} />}
      {stage === "scorecard" && <TalkScorecard initial={settings && settingFocus ? settings : blankSettings()} configured={configured} remade={remade} save={saveSettings} onScene={onScene}
        onWeekend={() => setStage("weekend")} footer={progress?.(null)} stages={nav} shifts={shifts} handled={handled} focus={settingFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "weekend" && settings && <TalkWeekend settings={settings} state={state} save={(run) => saveSettings(settings, run)} onScene={onScene}
        onScorecard={(setting) => { setSettingFocus(setting ?? null); setStage("scorecard"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts}
        onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="race-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="race-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the review table" label="Review table stages" />
    {stage === "table" && <Table shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} onScorecard={() => setStage("scorecard")} />}
    {stage === "scorecard" && <ScorecardStage initial={configured ? card : emptyScorecard()} configured={configured} save={save} onScene={onScene} onWeekend={() => setStage("weekend")} footer={progress?.(null)} />}
    {stage === "weekend" && configured && <Weekend card={card} state={state} save={save} onScene={onScene} onScorecard={() => setStage("scorecard")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the review table ---------------------------------------------------------------------------------
// What this mission keeps of its own (research/mission-briefs/plaza-race.md §3): every plan arrives with what the team is
// about to do, and that plan is always one of the three answers, so the learner learns when the evidence is in (a race at
// its planned size, a checked grading model) and when it isn't. Each plan lands on its own instrument in the room.

const dayOf = (ticket: ShiftTicket<string, Reading>) => Number(/^pr(\d+)-/.exec(ticket.id)?.[1] ?? 1);
const worse = (done: readonly HandDone<Reading>[]) => done.filter(({ item, route }) => !!pack.consequence(item, route as Route).stake).length;

function KioskTimeline({ reading, route }: { reading: Reading; route: string }) {
  const stream = route === "stream" || !!reading.streams;
  const total = reading.total ?? reading.p95;
  if (!total || !reading.firstToken) return null;
  const first = stream ? (reading.streams ? reading.p95 : reading.firstToken) : total;
  return <div data-copy>
    <div aria-live="polite">{stream !== !!reading.streams && <small>Estimate with the same generation time</small>}
      {([["First token", reading.firstToken], ["First visible words", first], ["Complete answer", total]] as const).map(([label, seconds]) =>
        <div key={label}>{label} · {seconds} s<progress aria-label={label} max={total} value={seconds} style={{display:"block",width:"100%",accentColor:"var(--green-10)"}} /></div>)}
    </div>
  </div>;
}

function TalkTable({ shifts, onRecorded, onScene, progress, first, stages, onClose, onNext, currentGuide, onHandled }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; stages: StageNav; onClose: () => void; onNext: () => void;
  currentGuide: boolean; onHandled: (kinds: readonly Concept[]) => void;
}) {
  // The moves so far, as the room last folded them; passed up once the room has them (an effect in TalkHand).
  const doneRef = useRef<readonly HandDone<Reading>[]>([]);
  const sceneOut = useCallback((scene: RoomReaction | null) => { onScene(scene); onHandled(doneRef.current.map(({ item }) => item.kind)); }, [onScene, onHandled]);
  const story = useMemo((): HandStory<Reading> => ({
    title: "The review table",
    open: "Start today's plans",
    intro: "Plaza kiosks answer guests' questions with Claude. Every plan to change them stops at this table first. Let it go ahead, or choose better.",
    returning: "More plans on the table. Same job: let each one go ahead, or choose better.",
    unit: { one: "plan", many: "plans" },
    conceptOf: (reading) => reading.kind,
    speaker: (reading, ticket) => { const who = speakerOf(reading); return { name: who.name, role: who.role, portrait: who.portrait, line: sayOf(reading, dayOf(ticket) === 1) }; },
    box: (reading) => {
      const evidence = evidenceOf(reading);
      return { kind: evidence.kind, headline: evidence.headline, lines: evidence.facts, papersLabel: "More details", papers: evidence.papers,
         };
    },
    question: questionOf,
    // The answers are in the box; the room names the instrument the plan lands on.
    custom: ({ item, pick }) => {
      const choices = answersOf(item).map(({ key, label, detail }) => ({ key, label, detail }));
      const at = instrumentOf(item);
      return <RoomChoices preview={route => <KioskTimeline reading={item} route={route} />} key={item.id} name={questionOf(item)} choices={choices} flag={{ label: instrumentName[at], at: raceFlagPoint(at) }}
        onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />;
    },
    hints: (reading) => hints[reading.kind],
    rightRule: (_concept, reading) => reading ? ruleOf(reading) : undefined,
    missNote: (reading, _concept, route) => missOf(reading, route as Route),
    clue: (concept) => clues[concept as Concept],
    watch: (reading, route) => watchOf(reading, route as Route),
    nextLabel: "Next plan",
    readings: (done) => {
      const count = worse(done);
      const minutes = done.reduce((sum, { item, route }) => sum + pack.consequence(item, route as Route).minutes, 0);
      return [
        ...(count ? [{ label: "", value: `${count} worse ${count === 1 ? "change" : "changes"} reached guests`, bad: true }] : []),
        ...(minutes ? [{ label: "", value: `${minutes} min of staff follow-up`, bad: true }] : []),
      ];
    },
    scene: ({ done, current, reviewing, base }) => {
      doneRef.current = done;
      const last = done.at(-1);
      const latest = last ? { id: base + done.length, correct: last.correct, harm: !!pack.consequence(last.item, last.route as Route).stake, at: instrumentOf(last.item) } : null;
      // While a result is read the instruments show what the move did, not the plan as it arrived.
      return toScene(sceneOf(instrumentsAfterMoves(done), reviewing ? null : current?.item ?? null, null, latest,
        { reviewing, at: current ? instrumentOf(current.item) : null }));
    },
    next: "Write the scorecard",
    skills: skillCopy,
  }), []);
  return <TalkHand<Reading> pack={anyPack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={sceneOut} progress={progress}
    first={first} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

// ---- A day played on the scorecard, onto the instruments ------------------------------------------------------------------

function useDayScene(steps: readonly DayStep<Reading>[] | null, pace: number, onScene: (scene: RoomReaction | null) => void, idle?: RaceScene) {
  const playback = usePlayback(steps, pace);
  const view = useMemo(() => instrumentsAfter(playback.done), [playback.done]);
  const last = playback.done.at(-1);
  const latest = useMemo<RaceScene["latest"]>(() => last ? { id: playback.shown, correct: last.correct, harm: last.stake > 0, at: instrumentOf(last.actions[0].item as Reading) } : null, [last, playback.shown]);
  const when = last ? (last.actions[0].item as Reading).when ?? null : null;
  const scene = useMemo(() => steps ? sceneOf(view, null, when, latest, { running: !playback.finished }) : idle ?? null, [steps, view, when, latest, playback.finished, idle]);
  useEffect(() => { if (scene) onScene(toScene(scene)); }, [scene, onScene]);
  return { ...playback, view };
}

// ---- Layout A, stage 2: the scorecard, one policy per page -----------------------------------------------------------------

/** An example of a kind for a learner who hasn't met it: its plan as the box shows it by hand (the headline and one fact). */
const sampleOf = (kind: Concept, pick: number): PlanSample => {
  const evidence = evidenceOf(readingFor(kind, pick));
  return { kind: evidence.kind, headline: evidence.headline, lines: evidence.facts.slice(0, 1), papers: [], concept: kind };
};
/** What went the wrong way, grouped by the policy that sent it, each in the words of the option picked. */
function issuesOf(steps: readonly DayStep<Reading>[], settings: Settings): PlanIssue[] {
  const kindOf = (step: DayStep<Reading>) => (step.actions[0].item as Reading).kind;
  return groupIssues(steps, settingIds, (step) => {
    const setting = settingOf[kindOf(step)];
    const option = optionOf(setting, settings[setting]);
    return { setting, because: setting === "order" || !option ? "" : `Your policy: “${option.label}”.` };
  }).map((issue) => {
    const step = steps.find((entry) => !entry.correct && settingOf[kindOf(entry)] === issue.setting)!;
    const action = step.actions.at(-1)!;
    return { ...issue, what: planLine(action.item as Reading, settings, action.route as Route) };
  });
}
const settingNames = Object.fromEntries(settingPages.map(({ id, name }) => [id, name]));

function TalkScorecard({ initial, configured, remade, save, onScene, onWeekend, footer, stages, shifts, handled, focus, onClose, currentGuide }: {
  initial: Settings; configured: boolean; remade: boolean; save: (settings: Settings, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void;
  onWeekend: () => void; footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; handled: ReadonlySet<Concept>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const met = useMemo(() => metKinds(shifts, handled), [shifts, handled]);
  const [draft, setDraft] = useSetupDraft<Settings>(pack.id, initial);
  const [ran, setRan] = useState<{ settings: Settings; result: DayResult<Reading> } | null>(null);
  const [viewing, setViewing] = useState<SettingId>("gate");
  // While a page is open its instrument shows its example (the rail in the order picked); while the week plays the
  // instruments fill.
  const idle = useMemo(() => settingScene(viewing, draft), [viewing, draft]);
  const playback = useDayScene(ran?.result.steps ?? null, 650, onScene, idle);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const onView = useCallback((setting: string) => setViewing(setting as SettingId), []);
  function run() {
    if (!settingsComplete(draft)) return;
    const { result, run: savedRun } = workDay<Reading>(anyPack, "normal", normalWeek(), (customers, limits) => playScorecard(settingsToScorecard(draft), customers, limits));
    save(draft, savedRun);
    setRan({ settings: draft, result });
  }
  const wrong = ran ? ran.result.served - ran.result.correct : 0;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The scorecard" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={onView} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: ana.name, role: ana.role, portrait: ana.portrait }}
      words={{ run: "Play a normal week on the scorecard", rerun: "Play the week again", next: "Go to game weekend", skip: "Show the whole week",
        room: "On the plaza", change: "Change the scorecard" }}
      settings={settingPages.map((page, index) => ({
        id: page.id, name: page.name, room: page.room, question: page.question,
        line: index === 0 && remade ? `The scorecard has a new layout: seven policies. ${page.line}`
          : index === 0 && configured && !focus ? `Every page starts blank: set each policy again from what you've seen. ${page.line}` : page.line,
        skill: { code: kit.objectiveOf(page.kinds[0]), name: kit.tag(page.kinds[0]).name },
        hints: [page.kinds.some((kind) => met.has(kind)) ? page.hint.met : page.hint.unmet],
        options: page.options.map(({ id, label, detail }) => ({ id, label, detail })),
        picked: draft[page.id], kinds: page.kinds,
        // One example at most (the first kind not met yet): two stacked examples ran the box past the screen at 1440×900.
        sample: page.samples.filter(([kind]) => !met.has(kind)).slice(0, 1).map(([kind, pick]) => sampleOf(kind, pick)),
      }))}
      onPick={(setting, option) => setDraft((before) => ({ ...before, [setting]: option }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: dayLines(playback.done, pack.day.limits, "Staff follow-up", "worse changes", { spend: false }).filter(({ label }) => label !== "Staff follow-up"),
        say: !playback.finished ? "Nobody's at the table now. Watch each plan land on the plaza."
          : wrong ? `A normal week: ${ran.result.correct} of ${ran.result.served} plans went the right way. Each one that didn't names the setting to change.`
          : "Every plan went the right way. Game weekend is a month of this, with event-day questions all weekend." } : null}
      issues={ran && playback.finished ? issuesOf(ran.result.steps, ran.settings) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onWeekend} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: game weekend ----------------------------------------------------------------------------------------

const staff = "Staff follow-up";
/** The seven policies' short names for the month's opener, one line each, so the guess stays in view at 1440×900. */
const planNames: Record<SettingId, string> = {
  gate: "Release test", judge: "Grading model", race: "Races", order: "Request order", kiosk: "Kiosk", nightly: "Night reports", backed: "Backed fixes",
};
/** Each option in a few words for the month's opener (the full labels made it the longest screen of the mission). */
const shortOption: Record<string, string> = {
  "gate:today": "This month's questions, by topic", "gate:same": "The 120 opening-week questions", "gate:again": "The 120, scored again",
  "judge:now": "From today", "judge:every": "After fresh labels, every time", "judge:agreed": "At the agreed level",
  "race:lead": "As soon as one leads", "race:planned": "At the planned sample", "race:retest": "After an offline re-test",
  "order:time-first": "Time · Guide · Mark · Question", "order:guide-time": "Guide · Time · Mark · Question", "order:guide-mark": "Guide · Mark · Time · Question",
  "kiosk:words": "Word by word", "kiosk:whole": "All at once", "kiosk:cached": "All at once, cached guide",
  "nightly:smaller": "Live, smaller model", "nightly:batch": "One batch at 10 p.m.", "nightly:stream": "Live, shared part cached",
  "backed:race": "Race it first", "backed:staff": "Staff grade first", "backed:goes": "Goes ahead",
};
/** The kit writes the spend goal as "$1600.00"; the rest of the mission writes money as "$1,600". */
const moneyGoal = (goal: string) => goal.replace(/\$(\d{4,})\.00\b/, (_, dollars: string) => `$${Number(dollars).toLocaleString("en-US")}`);
const dayWords: DayWords = { period: "for the month", budget: "The month's bill" };
/** The run's numbers, then the first words on the kiosk against 2 s. */
const monthLines = (steps: readonly DayStep<Reading>[], view: Instruments) => [
  ...dayLines(steps, pack.day.limits, staff, "worse changes", dayWords),
  { label: "first words", value: `${view.watch.seconds.toFixed(1)} s`, of: "2 s", bad: view.watch.seconds > 2 },
];

function TalkWeekend({ settings, state, save, onScene, onScorecard, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  settings: Settings; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onScorecard: (setting?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [month, setMonth] = useState<{ result: DayResult<Reading>; old: DayResult<Reading> } | null>(null);
  const idle = useMemo(() => sceneOf(startingInstruments(), null, null, null), []);
  const playback = useDayScene(month?.result.steps ?? null, 450, onScene, idle);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const card = useMemo(() => settingsToScorecard(settings), [settings]);
  function start() {
    const { result, old, run } = workDay<Reading>(anyPack, "big", gameMonth(), (customers, dayLimits) => playScorecard(card, customers, dayLimits),
      (customers, dayLimits) => playScorecard(oldScorecard, customers, dayLimits));
    pending.current = run;
    setMonth({ result, old });
  }
  const latest = playback.done.at(-1);
  const finished = month && playback.finished ? (() => {
    const { result, old } = month;
    const oldView = instrumentsAfter(old.steps);
    const band = bandOf(old.stake);
    return {
      passed: result.passed,
      headline: result.stake === 0
        ? <>Saying yes to every plan would have let {old.stake} worse changes reach guests this month. Yours let none through, and first words reached the slowest 5 in 100 guests in {playback.view.watch.seconds.toFixed(1)} s, not {oldView.watch.seconds.toFixed(1)}.</>
        : <>Saying yes to every plan: {old.stake} worse changes reached guests. Yours: {result.stake}.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} plans right` }, ...monthLines(result.steps, playback.view)],
      old: `The same month, saying yes to every plan: ${old.served - old.correct} of ${old.served} calls wrong, ${old.staffMinutes} minutes of staff follow-up, ${formatCents(old.spendCents)} spent.`,
      // The headline already says what saying yes cost; the guess line only scores the guess.
      guess: guess ? { right: guess === band.id, text: guess === band.id ? `About that: ${old.stake}, about one every other day.`
        : `It was ${old.stake}, about one every other day.` } : undefined,
      goals: result.goals,
      issues: issuesOf(result.steps, settings),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!month} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Game weekend" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={settingNames}
      words={{ running: "The table runs on your scorecard. Watch the plaza.", skip: "Skip to Sunday night", again: "Play the month again",
        guess: "The table used to say yes to every plan. Over this same month, how many worse changes would that let reach guests?",
        guessNote: "A guess, not a score. Picking one starts the month.", goals: "To hold the weekend", plan: "Your scorecard", parts: "policies", change: "Change the scorecard" }}
      person={finished ? { ...(finished.passed ? ana : jordan), line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: jordan.name, role: jordan.role, portrait: jordan.portrait, line: pack.day.brief }}
      before={month ? null : { goals: goalLabels(anyPack).map(moneyGoal),
        plan: settingPages.map(({ id }) => ({ name: planNames[id], value: shortOption[`${id}:${settings[id]}`] ?? optionOf(id, settings[id])?.label ?? "blank" })),
        note: held ? `Your scorecard held game weekend on ${heldOn(held.date)}. Play it again any time you change it.` : undefined,
        // The question already says "over this same month", so each band is its number alone.
        guesses: guessBands.map(({ id, label }) => ({ id, label, detail: "" })), onGuess: (id) => { setGuess(id); start(); } }}
      running={month && !playback.finished ? { lines: monthLines(playback.done, playback.view), shown: playback.shown, total: month.result.served,
        latest: latest ? (() => { const action = latest.actions.at(-1)!; const reading = action.item as Reading;
          return `${reading.when} · ${headingOf(reading)}: ${planLine(reading, settings, action.route as Route)}`; })() : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setMonth(null); setGuess(null); }} onPlan={onScorecard} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel): pieces shared by its stages -------------------------------------------------------------

function ReadingCard({ reading }: { reading: Reading }) {
  const card = pack.card(reading);
  const papers = pack.context?.({ items: [reading] } as never) ?? [];
  const facts = card.lines?.filter(([field]) => field !== "On the table") ?? [];
  return <article className={styles.card} data-instrument={instrumentOf(reading)}>
    <p className={styles.source}>{card.heading}</p>
    {card.quote && <p className={styles.quote}>“{card.quote}”</p>}
    <dl className={styles.facts}>{facts.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd><Glossed text={value} /></dd></div>)}</dl>
    <p className={styles.proposal}><small>The team is about to</small>{proposalOf(reading)}</p>
    {papers.length > 0 && <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title} data-trusted={paper.trusted || undefined}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>}
  </article>;
}

function Scoreline({ view }: { view: Instruments }) {
  return <dl className={styles.scoreline} aria-label="The plaza screen's line score">
    <div><dt>Calls</dt><dd>{view.right}/{view.handled}</dd></div>
    <div data-bad={view.bad > 0 || undefined}><dt>Worse changes shipped</dt><dd>{view.bad}</dd></div>
    <div data-good={view.layout.reuse > .5 || undefined}><dt>Cache reused</dt><dd>{Math.round(view.layout.reuse * 100)}%</dd></div>
    <div data-bad={view.watch.offDial || view.watch.seconds > 2 || undefined} data-good={view.watch.streaming || undefined}><dt>First words</dt><dd>{view.watch.offDial ? "60+ s" : `${view.watch.seconds.toFixed(1)} s`}</dd></div>
  </dl>;
}

function StepLine({ step, card }: { step: DayStep<Reading>; card?: Scorecard }) {
  const action = step.actions[0];
  const reading = action.item as Reading;
  const note = step.correct ? null : pack.content.conceptNotes[reading.kind];
  const row = scorecardSections.flatMap(({ rows }) => rows).find(({ kind }) => kind === reading.kind)!;
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{reading.when ? `${reading.when} · ` : ""}{pack.card(reading).heading}</strong> <span className={styles.muted}>→ {routeLabel(action.route as Route)}</span>
    <p><Glossed text={action.text} /></p>
    {note && <details><summary>Why</summary>
      <p><strong>{pack.people.why(reading.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p>
      {card && <p className={styles.cardLine}>Your scorecard, {row.label.toLowerCase()}: “{routeLabel(card[reading.kind] ?? "ship")}”</p>}
    </details>}
  </li>;
}

// ---- The older panel, stage 1: the review table by hand ---------------------------------------------------------------------

type Made = { ticket: number; correct: boolean };

function Table({ shifts, onRecorded, onScene, progress, first, onScorecard }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onScorecard: () => void;
}) {
  const hand = useHandDay<Reading>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [made, setMade] = useState<Made[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [view, setView] = useState<Instruments>(startingInstruments);
  const [latest, setLatest] = useState<RaceScene["latest"]>(null);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string; who?: string } | null>(null);
  const plan = hand.plan;
  const reading = plan && selected !== null && phase === "work" ? plan.tickets[selected].items[0] : null;
  const scene = useMemo(() => sceneOf(view, reading, null, latest), [view, reading, latest]);
  useEffect(() => { onScene(toScene(scene)); }, [scene, onScene]);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && hand.available);

  function start(practice: boolean) {
    hand.start(practice);
    setMade([]); setOutcome(null); setLatest(null); setView(startingInstruments()); setSelected(0); setPhase("work");
  }

  function call(route: Route) {
    if (!plan || selected === null || !reading) return;
    const result = hand.decide(selected, reading, route);
    const next = [...made, { ticket: selected, correct: result.correct }];
    setMade(next);
    setView((current) => afterCall(current, reading, route, result.correct, !!result.stake));
    setLatest({ id: Date.now(), correct: result.correct, harm: !!result.stake, at: instrumentOf(reading) });
    setOutcome({ correct: result.correct, text: result.text, ...(!result.correct && { note: pack.content.conceptNotes[reading.kind].note, who: pack.people.why(reading.kind).name.split(" ")[0] }) });
    const done = new Set(next.map(({ ticket }) => ticket));
    const remaining = plan.tickets.map((_, index) => index).filter((index) => !done.has(index));
    setSelected(remaining[0] ?? null);
    if (remaining.length) return;
    hand.finish();
    window.setTimeout(() => setPhase("done"), 900);
  }

  const handledTickets = new Set(made.map(({ ticket }) => ticket));
  const record = hand.record;
  const ticket = plan && selected !== null ? plan.tickets[selected] : null;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!hand.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker person={jordan} styles={styles} text={hand.available ? (first ? pack.copy.first : "Plans are on the table again.") : practiceDayLine("Today’s plans are done.")} />
      <div className={styles.actions}>
        {hand.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Start today’s plans <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && plan && <>
      {phase === "work" && <div className={styles.queue} role="list" aria-label={pack.copy.itemsLabel}>
        {plan.tickets.map((entry, index) => handledTickets.has(index) ? null
          : <button key={entry.id} type="button" role="listitem" className={styles.chip} aria-pressed={selected === index} onClick={() => setSelected(index)}>
            <strong>{entry.customer}</strong><small>{pack.card(entry.items[0]).heading}</small>
          </button>)}
      </div>}
      {outcome && <p className={styles.outcome} data-correct={outcome.correct}>{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
        <span><Glossed text={outcome.text} />{outcome.note && <><br /><em>{outcome.who}: <Glossed text={outcome.note} /></em></>}</span></p>}
      {reading && <div className={styles.work}>
        <ReadingCard reading={reading} />
        <ActionPrompt>{`${headingOf(reading)}${reading.kind === "guest" || !ticket ? "" : `, brought by ${ticket.customer}`}. Let the plan go ahead, or make another call?`}</ActionPrompt>
        <div className={styles.calls} role="group" aria-label={pack.copy.routesLabel}>
          {callGroups.map((group) => <div key={group.label} className={styles.callGroup}>
            <p>{group.label}</p>
            {group.routes.map((route) => <button key={route} type="button" className={styles.call} data-route={route} onClick={() => call(route)}>
              <strong>{routeLabel(route)}</strong><small>{route === "ship" ? proposalOf(reading) : routeHint(route)}</small>
            </button>)}
          </div>)}
        </div>
      </div>}
      <Scoreline view={view} />
    </>}

    {phase === "done" && plan && record && hand.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Right calls</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{record.counts?.stake ?? 0}</dd></div>
        <div><dt>Follow-up owed</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker person={jordan} styles={styles} text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={plan} shifts={hand.saved} record={record} onDone={hand.afterQuestions} noun="today’s plans" />)}
      <div className={styles.actions}>
        {hand.firstCounted && <button className="button button-primary" type="button" onClick={onScorecard}>Fill in the scorecard <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { hand.reset(); setPhase("brief"); setMade([]); setLatest(null); setOutcome(null); setView(startingInstruments()); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

// ---- The older panel, stage 2: the nine-row scorecard ---------------------------------------------------------------------

function ScorecardStage({ initial, configured, save, onScene, onWeekend, footer }: {
  initial: Scorecard;
  /** Whether a complete scorecard is saved yet. */
  configured: boolean;
  save: (next: Scorecard, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onWeekend: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Scorecard>(pack.id, initial);
  const [ran, setRan] = useState<Scorecard | null>(null);
  const [steps, setSteps] = useState<readonly DayStep<Reading>[] | null>(null);
  const idle = useMemo(() => sceneOf(startingInstruments(), null, null, null), []);
  const playback = useDayScene(steps, 650, onScene, idle);
  const complete = scorecardComplete(draft);
  const briefing = useBriefing("setup", !configured);

  function run() {
    if (!complete) return;
    const { result, run: saved } = workDay<Reading>(anyPack, "normal", normalWeek(), (customers, limits) => playScorecard(draft, customers, limits));
    save(draft, saved);
    setRan(draft);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <ActionPrompt>For each kind of plan, pick the standing call the table makes.</ActionPrompt>
      <form className={styles.scorecard} onSubmit={(event) => { event.preventDefault(); run(); }}>
        <p className={styles.cardTitle}>Plaza scorecard<small>The standing call for each kind of plan</small></p>
        {scorecardSections.map((section) => <div key={section.label} className={styles.inning}>
          <p className={styles.inningLabel}>{section.label}</p>
          {section.rows.map((row) => <fieldset key={row.kind} className={styles.row}>
            <legend><strong>{row.label}</strong><small>{row.detail}</small></legend>
            <div className={styles.chips}>
              {pack.routes.map(({ id }) => <label key={id} data-picked={draft[row.kind] === id || undefined} title={routeLabel(id)}>
                <input type="radio" name={`card-${row.kind}`} value={id} checked={draft[row.kind] === id} onChange={() => setDraft({ ...draft, [row.kind]: id })} />
                <span>{shortName[id]}</span>
              </label>)}
            </div>
          </fieldset>)}
        </div>)}
        <div className={styles.actions}>
          <button className="button button-primary" type="submit" disabled={!complete}>Play a normal week <ArrowRight size={16} aria-hidden="true" /></button>
          {!complete && <p className={styles.muted}>Every line needs a call.</p>}
        </div>
      </form>
      {footer}
    </>}
    {steps && ran && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal week: ${steps.length - wrong.length} of ${steps.length} plans went the right way.` : `The table is running on your scorecard… ${playback.shown} of ${steps.length}`}</p>
      <Scoreline view={playback.view} />
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole week</button>}
      {playback.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={(step.actions[0].item as Reading).id} step={step} card={ran} />)}</ol>}
        <Speaker person={ana} styles={styles} text={wrong.length ? `${wrong.length === 1 ? "One plan" : `${wrong.length} plans`} went the wrong way. Open each to see the line that sent it, change the scorecard, and play the week again.` : "Every plan went the right way. Game weekend is when it counts: a month of plaza traffic and event-day questions all weekend."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the scorecard</button>
            : <button className="button button-primary" type="button" onClick={onWeekend}>Go to game weekend <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the scorecard</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

// ---- The older panel, stage 3: game weekend ---------------------------------------------------------------------------------

function Weekend({ card, state, save, onScene, onScorecard, footer, onHeld }: {
  card: Scorecard;
  state: MissionRulesState;
  save: (next: Scorecard, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onScorecard: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<Reading> | null>(null);
  const [before, setBefore] = useState<DayResult<Reading> | null>(null);
  const idle = useMemo(() => sceneOf(startingInstruments(), null, null, null), []);
  const playback = useDayScene(result?.steps ?? null, 450, onScene, idle);
  const record = useCallback((run: MissionRun) => save(card, run), [save, card]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const held = heldDay(state);
  const limits = pack.day.limits;
  const oldView = useMemo(() => before ? instrumentsAfter(before.steps) : null, [before]);
  const briefing = useBriefing("bigDay", !held);

  function start() {
    const { result: day, old, run } = workDay<Reading>(anyPack, "big", gameMonth(), (customers, dayLimits) => playScorecard(card, customers, dayLimits));
    pending.current = run;
    setBefore(old); setResult(day);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker person={jordan} styles={styles} text={pack.day.brief} />
    {held && <p className={styles.note}>Your scorecard held game weekend on {heldOn(held.date)}. Run it again any time you change it.</p>}
    <ul className={styles.cardSummary} aria-label="Your scorecard">{scorecardSections.flatMap(({ rows }) => rows).map((row) => <li key={row.kind}><small>{row.label}</small>{routeLabel(card[row.kind] ?? "ship")}</li>)}</ul>
    <p className={styles.kicker}>To hold the weekend</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goalText(goal)}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Play the month <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onScorecard}>Check the scorecard first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const staffMinutes = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const stake = done.reduce((sum, step) => sum + step.stake, 0);
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Plans</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staffMinutes > limits.staffMinutes || undefined}><dt>Staff time</dt><dd>{staffMinutes} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Month’s bill</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={stake > 0 || undefined}><dt>Worse changes</dt><dd>{stake}</dd></div>
    </dl>
    <Scoreline view={playback.view} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={(step.actions[0].item as Reading).id} step={step} card={card} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to Sunday night</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals.map((goal) => ({ ...goal, label: goalText(goal.label) }))} styles={styles} />
      <Speaker person={result.passed ? ana : jordan} styles={styles} text={result.passed ? pack.day.held : pack.day.missed} />
      {before && oldView && <table className={styles.compare}>
        <caption>The same month, side by side</caption>
        <thead><tr><th scope="col" /><th scope="col">Your scorecard</th><th scope="col">Yes to every plan</th></tr></thead>
        <tbody>
          <tr><th scope="row">Right calls</th><td>{result.correct}/{result.served}</td><td>{before.correct}/{before.served}</td></tr>
          <tr><th scope="row">Worse changes shipped</th><td>{result.stake}</td><td data-bad={before.stake > 0 || undefined}>{before.stake}</td></tr>
          <tr><th scope="row">Staff follow-up</th><td>{result.staffMinutes} min</td><td>{before.staffMinutes} min</td></tr>
          <tr><th scope="row">Month’s bill</th><td>{formatCents(result.spendCents)}</td><td>{formatCents(before.spendCents)}</td></tr>
          <tr><th scope="row">First words, p95</th><td>{playback.view.watch.seconds.toFixed(1)} s</td><td>{oldView.watch.seconds.toFixed(1)} s</td></tr>
        </tbody>
      </table>}
      <p className={styles.muted}>{pack.day.replacedName}.</p>
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={(step.actions[0].item as Reading).id} step={step} card={card} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Play the month again</button>
          : <><button className="button button-primary" type="button" onClick={onScorecard}>Change the scorecard</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Play the month again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
