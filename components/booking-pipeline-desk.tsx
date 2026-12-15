"use client";

// Lucas Community Center's booking floor as a pipeline (lib/missions/booking-pipeline.ts; the pack is
// lib/missions/packs/room-booking.ts). Residents book rooms by chatting with Claude, which makes each booking itself.
// By hand, each booking pauses just before it runs: Malik or Sara says who wants what, the box shows the one thing to
// read (Claude's word against the record, the calendar lookup's reply, a resident's own words), and you answer one
// question; the room marks where each answer acts on the floor, and the booking travels there. Then you fit each
// station once, one page per station (a check in code, a line in Claude's instructions, or nothing), and a normal
// Saturday runs through it; then graduation Saturday, beside the old desk. The floor is 3D (lib/scene/pipeline-room.ts):
// Malik keeps the request point, the kiosk and the papers tray, Sara her desk, the calendar and the doors.
// Design: research/mission-briefs/room-booking.md. `?work=panel` keeps the older panel.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowDown, ArrowRight, Check, FastForward, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { arranged } from "../lib/missions/arrange";
import { goalLabels, replacedRules, runDay } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { roomBooking as pack } from "../lib/missions/packs/room-booking";
import type { Booking } from "../lib/missions/packs/room-booking";
import {
  arrangedAnswers, blameOf, buildComplete, buildSaved, buildToRules, calendarEntry, catchRoute, clues, dayLineOf, emptyBuild, evidenceOf, fittedOf, graduationSaturday,
  groupOf, hintsOf, kindRules, missNoteOf, normalSaturday, oldBuild, pageNames, pageOptions, pages, pathForStep, pieces, planRows, playPipeline, practise, questionOf, ruleOf,
  rulesToBuild, sayOf, speakerOf, stationIds, stationOfRoute, stations, watchOf,
} from "../lib/missions/booking-pipeline";
import type { Build, CalendarEntry, Concept, Door, Route, StationId } from "../lib/missions/booking-pipeline";
import { heldDay, tallyOf } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts, localDate, nextShiftNumber, planShift, proofFor, recordShift, shiftAvailableToday } from "../lib/shifts/engine";
import type { Decision, ProofQuestion, ShiftContent, ShiftPlan, ShiftState } from "../lib/shifts/engine";
import { readShiftState, saveShiftState } from "../lib/shifts/storage";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { pipelinePoint } from "../lib/scene/pipeline-room";
import type { PipelineScene } from "../lib/scene/pipeline-room";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { heldOn, MissionHeader, Speaker as KitSpeaker, useBigDayRecord, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSample, PlanSetting, RunLine } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { closestLimit, dayLines, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import { renderCode } from "./shift-panel";
import styles from "./booking-pipeline-desk.module.css";

type Stage = "desk" | "build" | "graduation";
const stageIds = ["desk", "build", "graduation"] as const;
const content = pack.content as unknown as ShiftContent<string, Booking>;
const anyPack = pack as unknown as AnyPack;
/** The saved build (unchanged since the first version of this desk, so earlier builds still open). */
const buildKey = "certcity.shift.v1.room-booking-pipeline";
const tabs: readonly (readonly [Stage, string, string])[] = [["desk", "The booking floor", "Open"], ["build", "Build the pipeline", "After your first day"], ["graduation", "Graduation Saturday", "After you build it"]];
const allEnforced = Object.fromEntries(stations.map(({ id }) => [id, "enforced"])) as PipelineScene["fitted"];
const malik = pack.people.setup;
const sara = pack.people.bigDay;
const skillCopy = { practise, rule: (concept: string) => ruleOf(concept) };

function readBuild(raw: string | null): Build | null {
  if (!raw) return null;
  try {
    const rules = JSON.parse(raw);
    return buildSaved(rules) ? rulesToBuild(rules) : null;
  } catch {
    return null;
  }
}

// ---- The room's scene ----------------------------------------------------------------------------------------------------

function doorsOf(entries: readonly CalendarEntry[]): PipelineScene["doors"] {
  const doors = { Hall: { parties: 0, alarm: null }, Annex: { parties: 0, alarm: null }, Rooms: { parties: 0, alarm: null } } as Record<Door, { parties: number; alarm: "double" | "no-papers" | "no-keys" | null }>;
  for (const entry of entries) {
    const door = doors[entry.door];
    if (entry.state === "booked" || entry.state === "off") door.parties = Math.max(door.parties, 1);
    if (entry.state === "no-papers" || entry.state === "no-keys") { door.parties = Math.max(door.parties, 1); door.alarm = door.alarm ?? entry.state; }
    if (entry.state === "double") { door.parties = 2; door.alarm = "double"; }
  }
  return doors;
}
const reaction = (pipeline: PipelineScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, pipeline });
const saraHas = (route: string | undefined): PipelineScene["sara"] => route === "staff" ? "summary" : route === "log" ? "chat" : route === "split" ? "waiver" : null;

/** A day (or part of one) on the floor: the build's arches, the calendar, the doors, the tray and the latest booking. */
function dayScene(build: Build, steps: readonly DayStep<Booking>[], day: boolean): PipelineScene {
  const entries = steps.map((step) => calendarEntry(step));
  const last = steps.at(-1);
  const first = last?.actions[0];
  const final = last?.actions.at(-1);
  return {
    fitted: fittedOf(build), calendar: entries.slice(-7), doors: doorsOf(entries), day,
    held: steps.filter((step) => step.actions.at(-1)!.route === "hold").length,
    token: last ? { id: steps.length, path: pathForStep(last, build), harm: !last.correct, epoch: (first!.item as Booking).kind === "epoch-date", fixed: first!.route === "fix", route: final!.route } : null,
    asking: first?.route === "ask", sara: saraHas(final?.route),
  };
}

/** One move on a booking as a day step, so by hand and on the day share the calendar's reading. */
const stepOf = (moves: readonly { item: Booking; route: string; correct: boolean }[], stake: boolean) =>
  ({ actions: moves.map(({ item, route, correct }) => ({ item, route, text: "", correct })), stake: Number(stake), correct: moves.every(({ correct }) => correct) }) as unknown as DayStep<Booking>;

/** The floor by hand: every booking finished today on the calendar and at the doors, the tray's held bookings, and the
 *  latest move travelling the floor while its result is read (a new booking opens with the token gone). */
function handScene({ done, current, reviewing, base }: { done: readonly HandDone<Booking>[]; current: { item: Booking } | null; reviewing: boolean; base: number }): PipelineScene {
  const byEntry = new Map<number, HandDone<Booking>[]>();
  for (const move of done) byEntry.set(move.entry, [...byEntry.get(move.entry) ?? [], move]);
  const entries: CalendarEntry[] = [];
  let held = 0;
  for (const moves of byEntry.values()) {
    const last = moves.at(-1)!;
    const outcome = pack.consequence(last.item, last.route as Route);
    if (last.route === "hold") held += 1;
    // Still on its way (its times converted or a question answered): not on the calendar yet.
    if (outcome.correct && outcome.follow) continue;
    entries.push(calendarEntry(stepOf(moves, !!outcome.stake)));
  }
  const latest = done.at(-1);
  const scene: PipelineScene = { fitted: allEnforced, calendar: entries.slice(-7), doors: doorsOf(entries), held, token: null };
  if (!latest || (!reviewing && current)) return scene;
  const moves = byEntry.get(latest.entry)!;
  const path = pathForStep(stepOf(moves, false));
  const before = moves.length > 1 ? pathForStep(stepOf(moves.slice(0, -1), false)) : null;
  const outcome = pack.consequence(latest.item, latest.route as Route);
  return {
    ...scene,
    token: { id: base + done.length, path: before ? [before.at(-1)!, ...path.slice(before.length)] : path, harm: !latest.correct,
      epoch: latest.item.kind === "epoch-date", fixed: latest.route === "fix", route: latest.route },
    asking: reviewing && latest.route === "ask", sara: reviewing ? saraHas(latest.route) : null,
    actor: reviewing ? { id: base + done.length, route: latest.route, harm: !latest.correct, stake: !!outcome.stake } : null,
  };
}

// ---- Layout A, stage 1: the booking floor ----------------------------------------------------------------------------------
// What this mission keeps of its own (research/mission-briefs/room-booking.md §3): the answer is a place on the floor (a
// booking stopped at the wrong arch is stopped for the wrong reason), every booking reaches you with one of four
// questions, and each question has bookings whose familiar fix is wrong.

type Place = NonNullable<RoomChoice["place"]>;
function placeOf(route: Route): Place {
  switch (route) {
    case "book": return { name: "Room calendar", at: pipelinePoint("calendar-board"), side: "up", lift: 26 };
    case "hold": return { name: "Papers gate", at: pipelinePoint("papers", 2.35), side: "up", lift: 44 };
    case "block": return { name: "Clash check", at: pipelinePoint("calendar", 2.35), side: "down", lift: 30 };
    case "fix": return { name: "Time check", at: pipelinePoint("times", 2.35), side: "up", lift: 60 };
    case "ask": return { name: "Unclear request", at: pipelinePoint("unclear", 2.35), side: "up", lift: 44 };
    default: return { name: "Sara's desk", at: pipelinePoint("sara", 1.5), side: "up", lift: 34 };
  }
}
function GuardedChoices({ booking, details, pick }: { booking: Booking; details: boolean; pick: (route: string, label: string) => void }) {
  const choices = arrangedAnswers(booking, details).map(({ route, label, detail }) => ({ key: route, label, detail, place: placeOf(route) }));
  const flag = groupOf(booking) === "times" ? { label: "Comes in here", at: pipelinePoint("lookup", 1.75) } : { label: "Comes in here", at: pipelinePoint("request", 1.05) };
  return <RoomChoices name={questionOf(booking)} choices={choices} flag={flag} onPick={(key) => {
    pick(key, choices.find((choice) => choice.key === key)!.label);
  }} />;
}

const troubleLine = (stake: number) => stake ? [{ label: "", value: `${stake} ${stake === 1 ? "booking" : "bookings"} in trouble at the door`, bad: true }] : [];
const floorStory: HandStory<Booking> = {
  title: "The booking floor",
  open: "Open the booking floor",
  intro: "Each booking pauses here before Claude makes it. Answer, then watch where it goes.",
  unit: { one: "booking", many: "bookings" },
  conceptOf: (booking) => booking.kind,
  speaker: (booking) => { const who = speakerOf(booking); return { name: who.name, role: who.role, portrait: who.portrait, line: sayOf(booking) }; },
  box: (booking) => { const evidence = evidenceOf(booking); return { id: booking.id, body: <details className="work-aid">
      <summary>Booking receipt · no confirmed write yet</summary>
      <ol><li>Requested · {booking.ask}</li><li>Insurance · {booking.insurance || "No record"}</li>
        <li>Key holder · {booking.keyHolder || "Unconfirmed"}</li><li>Calendar check · {booking.calendar || "Pending"}</li>
        <li>Reservation · awaiting a successful write</li></ol>
    </details>, kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines: evidence.facts, papersLabel: "More details", papers: evidence.papers }; },
  question: questionOf,
  inRoom: true,
  hints: hintsOf,
  rightRule: (concept, booking) => ruleOf(concept, booking),
  missNote: (booking, _concept, route) => missNoteOf(booking, route as Route),
  why: (_concept, booking) => speakerOf(booking),
  clue: (concept) => clues[concept as Concept],
  watch: (booking, route) => watchOf(booking, route),
  nextLabel: "Next booking",
  readings: (done) => troubleLine(done.filter(({ item, route }) => pack.consequence(item, route as Route).stake).length),
  scene: (state) => reaction(handScene(state)),
  next: "Build the pipeline",
  skills: skillCopy,
};
/** The opener on a day after the first names what's new that day. */
const returningFor = (counted: number) => counted === 1 ? pack.copy.unlock.double! : counted === 2 ? pack.copy.unlock["no-keyholder"]!
  : "More bookings are about to run. Answer the question about each one before Claude makes it.";
/** A day's story: the answers' one-line reasons show only for the kinds that day introduces. */
const storyFor = (counted: number): HandStory<Booking> => {
  const fresh = new Set<string>(pack.content.unlockOrder[counted] ?? []);
  return { ...floorStory, returning: returningFor(counted),
    custom: ({ item, pick }) => <GuardedChoices key={item.id} booking={item} details={fresh.has(item.kind)} pick={pick} /> };
};

// ---- The shell ---------------------------------------------------------------------------------------------------------------

export function BookingPipelineDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, buildKey);
  const build = useMemo(() => readBuild(setup), [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const configured = !!build && buildComplete(build);
  const held = heldDay(state);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, configured, !!held, stageIds);
  // The station graduation Saturday sent you back to change, so the build opens on it.
  const [focus, setFocus] = useState<string | null>(null);
  // A build saved on an earlier visit opens on the old desk (a replay is decided again); one saved this visit as left.
  const [builtNow, setBuiltNow] = useState(false);
  const save = useCallback((next: Build, run?: MissionRun) => {
    setBuiltNow(true);
    saveSetup(JSON.stringify(buildToRules(next)), kindRules(next), run);
  }, [saveSetup]);
  useEffect(() => () => onScene(null), [onScene]);
  const story = useMemo(() => storyFor(counted), [counted]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { desk: true, build: counted > 0 || configured, graduation: configured };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage,
      onStage: (id) => { setFocus(null); setStage(id as Stage); } };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="pipeline-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="pipeline-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the booking floor" label="Booking floor stages" />
      {stage === "desk" && <TalkHand<Booking> pack={anyPack} story={story} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
        first={!counted && !configured} stages={nav} onClose={onClose} onNext={() => setStage("build")} currentGuide={!!currentGuide} />}
      {stage === "build" && <TalkBuild key={focus ?? "all"} initial={configured && !builtNow && !focus ? oldBuild : build ?? emptyBuild()} configured={configured} save={save} onScene={onScene}
        onGraduation={() => { setFocus(null); setStage("graduation"); }} footer={progress?.(null)} stages={nav} shifts={shifts} focus={focus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "graduation" && build && configured && <TalkGraduation build={build} state={state} record={(run) => save(build, run)} onScene={onScene}
        onPlan={(station) => { setFocus(station ?? null); setStage("build"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="pipeline-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="pipeline-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the booking pipeline" label="Community center stages" />
    {stage === "desk" && <Desk shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} onBuild={() => setStage("build")} />}
    {stage === "build" && <Builder initial={build ?? emptyBuild()} built={configured} save={save} onScene={onScene} onGraduation={() => setStage("graduation")} footer={progress?.(null)} />}
    {stage === "graduation" && build && configured && <Graduation build={build} state={state} save={(run) => save(build, run)} onScene={onScene} onBuild={() => setStage("build")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 2: the pipeline, one page per station -------------------------------------------------------------------

const someResidents = ["Maria Lopez", "Jamal Carter", "Erin Walsh", "Tom Becker"];
/** An example for a page whose kind hasn't been met: that kind's booking as stage 1 shows it, cut to the one fact it
 *  turns on (the record for a booking, the first fact otherwise), so an open example never pushes the choices off screen. */
function sampleOf(kind: Concept, at: number): PlanSample {
  const booking = { ...pack.rules.kinds.find(({ id }) => id === kind)!.sample, resident: someResidents[at % someResidents.length] };
  const evidence = evidenceOf(booking);
  const lines = groupOf(booking) === "booking" ? evidence.facts.slice(-1) : evidence.facts.slice(0, 1);
  return { kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines, papers: [], concept: kind };
}
/** The run's readings: Sara's time (beside the old desk's on the same Saturday, so the number means something) and the
 *  bookings in trouble at the door. */
const runLines = (steps: readonly DayStep<Booking>[], old?: number): RunLine[] => {
  const minutes = steps.reduce((sum, step) => sum + step.staffMinutes, 0);
  return [
    { label: "Sara's time", value: old === undefined ? `${minutes} min` : `${minutes} min (the old desk: ${old} min)` },
    ...troubleLine(steps.reduce((sum, step) => sum + step.stake, 0)),
  ];
};

/** After a run: every booking in order, where it went and what happened. */
function RunList({ steps, title }: { steps: readonly DayStep<Booking>[]; title: string }) {
  if (!steps.length) return null;
  const wrong = steps.filter(({ correct }) => !correct).length;
  return <details className={styles.runList}>
    <summary>{title}: {steps.length} bookings{wrong ? `, ${wrong} went the wrong way` : ", all the right way"}</summary>
    <ol>{steps.map((step, at) => {
      const where = stationOfRoute(step.actions.at(-1)!.route);
      return <li key={at} data-result={step.stake ? "trouble" : step.correct ? "right" : "wrong"}>
        <strong>{step.customer.name} · {where === "run" ? "ran to the calendar" : `stopped at ${pageNames[where].replace(/^Sara's desk$/, "Sara's desk")}`}</strong>
        <span><Glossed text={dayLineOf(step)} /></span>
      </li>;
    })}</ol>
  </details>;
}

function TalkBuild({ initial, configured, save, onScene, onGraduation, footer, stages, shifts, focus, onClose, currentGuide }: {
  /** The pages' first picks. A build saved on an earlier visit opens on the old desk ("Nothing here" everywhere) with no
   *  mark on the learner's last pick, so a replay is decided again rather than read off a tag. */
  initial: Build; configured: boolean;
  save: (build: Build, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onGraduation: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Build>(pack.id, initial);
  const [ran, setRan] = useState<{ build: Build; result: DayResult<Booking> } | null>(null);
  const [viewing, setViewing] = useState<StationId | null>(null);
  // The old desk on a normal Saturday, shown once before the first page on a first visit.
  const [opening, setOpening] = useState<DayResult<Booking> | null>(null);
  const oldRun = useMemo(() => playPipeline(oldBuild, normalSaturday()), []);
  const playback = usePlayback(ran?.result.steps ?? null, 800);
  const scene = useMemo(() => ran ? dayScene(ran.build, playback.done, false)
    : opening ? dayScene(oldBuild, opening.steps, false)
    : { ...dayScene(draft, [], false), focusStation: viewing }, [ran, playback.done, opening, draft, viewing]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const onView = useCallback((id: string) => { setOpening(null); setViewing(id as StationId); }, []);

  function run() {
    if (!buildComplete(draft)) return;
    const { result, run: saved } = workDay<Booking>(anyPack, "normal", normalSaturday(), (customers, limits) => playPipeline(draft, customers, limits),
      (customers, limits) => playPipeline(oldBuild, customers, limits));
    save(draft, saved);
    setRan({ build: draft, result });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const settings: PlanSetting[] = pages.map((page, at) => ({
    id: page.id, name: page.name, room: page.room, line: page.line, question: page.question,
    skill: { code: kit.objectiveOf(page.kinds[0]), name: kit.tag(page.kinds[0]).name }, hints: [page.hint],
    options: pageOptions(page.id), picked: draft[page.id] ?? "", today: oldBuild[page.id] ?? undefined,
    // One example at most (the first kind not met yet), so an open example leaves the choices in view.
    sample: page.kinds.filter((kind) => !met.has(kind)).slice(0, 1).map((kind) => sampleOf(kind, at)), kinds: page.kinds,
  }));
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="Build the pipeline" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={onView} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: malik.name, role: malik.role, portrait: malik.portrait }}
      words={{ run: "Switch it on for a normal Saturday", rerun: "Run the Saturday again", next: "Go to graduation Saturday", skip: "Show the whole day",
        today: "The old desk", room: "On the floor", change: "Change the pipeline", old: "Run a Saturday on the old desk", begin: "Fit the first station" }}
      opening={configured ? undefined : {
        before: "Last month nothing was fitted anywhere on the floor: every booking ran as Claude wrote it. Run a normal Saturday through it and see where it goes wrong.",
        say: `The old desk on a normal Saturday: ${oldRun.correct} of ${oldRun.served} went the right way. Each one that didn't names the station that should have caught it.`,
        lines: runLines(oldRun.steps),
        issues: groupIssues(oldRun.steps, stationIds, (step) => blameOf(step, oldBuild)),
        onRun: () => setOpening(oldRun),
      }}
      settings={settings}
      onPick={(id, option) => setDraft((before) => ({ ...before, [id]: option }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: runLines(playback.done, playback.finished ? oldRun.staffMinutes : undefined),
        say: !playback.finished ? "Nobody pauses the bookings now. Watch each one cross the floor."
          : wrong.length ? `A normal Saturday: ${ran.result.correct} of ${ran.result.served} went the right way. Each one that didn't names the station to change.`
          : "Every booking went the right way: open the list below to see each one. Graduation Saturday is when it counts." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, stationIds, (step) => blameOf(step, ran.build)) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onGraduation} progress={footer} />
    {ran && playback.finished && <RunList steps={ran.result.steps} title="The normal Saturday, booking by booking" />}
  </>;
}

// ---- Layout A, stage 3: graduation Saturday ----------------------------------------------------------------------------------

const staffLabel = "Sara's handoff time";
const dayWords: DayWords = { who: "Sara", period: "for graduation Saturday", budget: "Claude's budget", harm: "Bookings in trouble at the door" };
const troubleWord = (stake: number) => stake === 1 ? "booking in trouble" : "bookings in trouble";
/** What drives each limit, from the pack's routeMinutes, personCents and routeCents. */
const guessBasis: Record<string, string> = {
  staff: "40 min. A summary costs her 6, a whole chat 12, a waiver alone 3.",
  spend: "$1.70. Each request 4¢; converting times +2¢, a question +3¢.",
};

function TalkGraduation({ build, state, record, onScene, onPlan, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  build: Build; state: MissionRulesState; record: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onPlan: (station?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [day, setDay] = useState<{ result: DayResult<Booking>; old: DayResult<Booking> } | null>(null);
  const playback = usePlayback(day?.result.steps ?? null, 550);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const held = heldDay(state);
  const scene = useMemo(() => dayScene(build, playback.done, true), [build, playback.done]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  function start() {
    const { result, old, run } = workDay<Booking>(anyPack, "big", graduationSaturday(), (customers, dayLimits) => playPipeline(build, customers, dayLimits),
      (customers, dayLimits) => playPipeline(oldBuild, customers, dayLimits));
    pending.current = run;
    setDay({ result, old });
  }
  const latest = playback.done.at(-1);
  const finished = day && playback.finished ? (() => {
    const { result, old } = day;
    const closest = closestLimit(result, limits, staffLabel, [], dayWords);
    const wrongNow = result.served - result.correct, wrongOld = old.served - old.correct;
    const over = result.staffMinutes > limits.staffMinutes ? "Sara's time" : result.spendCents > limits.spendCents ? "Claude's budget" : null;
    // What the day proved, against the old desk on the same thirty requests.
    const verdict = result.passed
      ? `On the old desk ${old.stake} ${troubleWord(old.stake)} reached the doors today. Through your pipeline, none did.`
      : result.stake > 0 ? `${result.stake} ${troubleWord(result.stake)} reached the doors through your pipeline; the old desk let ${old.stake} through.`
      : over ? `No trouble at the doors, but ${over} ran over.`
      : `No trouble at the doors, but ${wrongNow} of ${result.served} bookings went the wrong way; the old desk sent ${wrongOld}.`;
    return {
      passed: result.passed,
      headline: <>{verdict}</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} went the right way` }, ...dayLines(result.steps, limits, staffLabel, troubleWord(result.stake), dayWords)],
      old: `The old desk on the same Saturday: ${wrongOld} of ${old.served} went the wrong way, ${old.stake} ${troubleWord(old.stake)} at the doors, ${old.staffMinutes} minutes of Sara's time and ${formatCents(old.spendCents)} of Claude's budget.`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, stationIds, (step) => blameOf(step, build)),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!day} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Graduation Saturday" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={pageNames}
      words={{ running: "The doors are open. Claude books on its own today; nobody pauses a booking.", skip: "Skip to the evening", again: "Run the day again", goals: "To hold the day",
        plan: "Your pipeline", parts: "stations", change: "Change the pipeline",
        guess: "Before the doors open: which limit will your pipeline come closest to?", guessNote: "A guess, not a score. Picking one opens the doors." }}
      person={{ name: sara.name, role: sara.role, portrait: sara.portrait, line: finished ? (finished.passed ? pack.day.held : pack.day.missed) : pack.day.brief }}
      before={day ? null : { goals: goalLabels(anyPack), plan: planRows(build),
        note: held ? `Your pipeline held graduation Saturday on ${heldOn(held.date)}. Run it again any time you change it.` : undefined,
        guesses: limitGuesses(limits, staffLabel, [], dayWords).map((option) => guessBasis[option.id] ? { ...option, detail: guessBasis[option.id] } : option),
        onGuess: (id) => { setGuess(id); start(); } }}
      running={day && !playback.finished ? { lines: dayLines(playback.done, limits, staffLabel, troubleWord(playback.done.reduce((sum, step) => sum + step.stake, 0)), dayWords),
        shown: playback.shown, total: day.result.served, latest: latest ? `${latest.customer.name}: ${dayLineOf(latest)}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setDay(null); setGuess(null); }} onPlan={onPlan} progress={footer} />
    {day && playback.finished && <RunList steps={day.result.steps} title="Graduation Saturday, booking by booking" />}
  </>;
}

// ---- The older panel (?work=panel) -------------------------------------------------------------------------------------------

type PanelStop = StationId | "request" | "run";
const entryWord: Record<CalendarEntry["state"], string> = { booked: "Booked", double: "Two parties", "no-papers": "No insurance", "no-keys": "No key holder", held: "Held", blocked: "Stopped", asked: "Asked", "with-sara": "With Sara", off: "Wrong hour" };
const panelScene = (token: PipelineScene["token"], fitted: PipelineScene["fitted"], entries: readonly CalendarEntry[]): RoomReaction =>
  reaction({ token, fitted, calendar: entries.slice(-7), doors: doorsOf(entries) });

function Speaker({ who, text }: { who: "malik" | "sara"; text: string }) {
  return <KitSpeaker person={who === "malik" ? malik : sara} text={text} />;
}

function Calendar({ entries }: { entries: readonly CalendarEntry[] }) {
  if (!entries.length) return null;
  return <div className={styles.calendar}>
    <p className={styles.calendarTitle}>Room calendar</p>
    <ol>{entries.map((entry, index) => <li key={index} data-state={entry.state}><span>{entry.label}</span><strong>{entryWord[entry.state]}</strong></li>)}</ol>
  </div>;
}

/** The pipeline, top to bottom. By hand each station is a button; on the build each shows what's fitted. */
function Pipe({ at, passed, onCatch, fitted, build }: { at: PanelStop | null; passed?: number; onCatch?: (stop: StationId | "run") => void; fitted?: PipelineScene["fitted"]; build?: Build }) {
  return <ol className={styles.pipe} aria-label="The booking pipeline">
    <li className={styles.node} data-at={at === "request" || undefined}><span className={styles.dot} aria-hidden="true" /><span><strong>Resident's request</strong><small>Claude is about to call book_room</small></span></li>
    {stations.map(({ id, label, detail }, index) => {
      const gone = passed !== undefined && index <= passed;
      const piece = build?.[id] ? pieces[id].find((entry) => entry.id === build[id]) : null;
      return <li key={id} className={styles.node} data-station={id} data-at={at === id || undefined} data-fitted={fitted?.[id]}>
        <span className={styles.dot} aria-hidden="true" />
        <span><strong>{label}</strong><small>{build ? (piece ? `${piece.label}: ${piece.detail}` : "Nothing fitted") : detail}</small></span>
        {onCatch && <button type="button" className={styles.catch} disabled={gone} onClick={() => onCatch(id)}>Catch it here</button>}
      </li>;
    })}
    <li className={styles.node} data-station="run" data-at={at === "run" || undefined}><span className={styles.dot} aria-hidden="true" /><span><strong>Room calendar</strong><small>book_room runs and the room is booked</small></span>
      {onCatch && <button type="button" className={styles.catch} data-run onClick={() => onCatch("run")}>Let it run <ArrowDown size={13} aria-hidden="true" /></button>}
    </li>
  </ol>;
}

function BookingCard({ booking, who, after }: { booking: Booking; who: string; after?: string }) {
  const card = pack.card(booking);
  const papers = pack.context?.({ items: [booking] } as never) ?? [];
  return <article className={styles.card}>
    <p className={styles.cardHead}>{after ? `After ${after}` : card.heading}</p>
    <p className={styles.said}><strong>{who}</strong> “{booking.ask}”</p>
    {card.quote && <p className={styles.says}>Claude: “{card.quote}”</p>}
    <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd>{value}</dd></div>)}</dl>
    {papers.length > 0 && <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>}
  </article>;
}

type Open = { ticket: number; current: Booking; first: Booking; passed: number; after?: string };

function Desk({ shifts, onRecorded, onScene, progress, first, onBuild }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode; first: boolean; onBuild: () => void;
}) {
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [plan, setPlan] = useState<ShiftPlan<string, Booking> | null>(null);
  const [practice, setPractice] = useState(false);
  const [open, setOpen] = useState<Open[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [token, setToken] = useState<PipelineScene["token"]>(null);
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string } | null>(null);
  const decisions = useRef<Decision[]>([]);
  const workRef = useRef<HTMLDivElement>(null);
  const [record, setRecord] = useState<ShiftState<string>["shifts"][number] | null>(null);
  const [saved, setSaved] = useState<ShiftState<string> | null>(null);
  const available = shiftAvailableToday(shifts);
  const number = nextShiftNumber(shifts);
  const briefing = useBriefing("hand", first && available);
  useEffect(() => { onScene(panelScene(token, allEnforced, entries)); }, [token, entries, onScene]);
  useEffect(() => { if (selected !== null) workRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [selected]);

  function start(asPractice: boolean) {
    const next = planShift(content, shifts, asPractice ? Math.max(content.unlockOrder.length, number) : number, asPractice ? Date.now() % 100_000 : number) as ShiftPlan<string, Booking>;
    setPlan(next); setPractice(asPractice); setSelected(null); setToken(null); setEntries([]); setOutcome(null); decisions.current = [];
    setOpen(next.tickets.map((ticket, index) => ({ ticket: index, current: ticket.items[0], first: ticket.items[0], passed: -1 })));
    setPhase("work");
  }

  function stopAt(stop: StationId | "run") {
    if (!plan || selected === null) return;
    const entry = open[selected];
    const booking = entry.current;
    const route = catchRoute(stop);
    const result = pack.consequence(booking, route);
    const before = entry.passed >= 0 ? null : pack.consequence(entry.first, pack.replacedRoute(entry.first));
    decisions.current.push({ ticketId: plan.tickets[entry.ticket].id, correct: result.correct, cost: result.minutes, counts: { stake: Number(!!result.stake) },
      ...(before && { baseline: { cost: before.minutes, counts: { stake: Number(!!before.stake) } } }) });
    const end = stop === "run" ? stations.length : stationIds.indexOf(stop);
    const path: PanelStop[] = [entry.passed < 0 ? "request" : stations[entry.passed].id, ...stations.slice(entry.passed + 1, end).map(({ id }) => id), stop];
    setToken({ id: Date.now(), path, harm: !result.correct });
    setOutcome({ correct: result.correct, text: result.text, note: result.correct ? undefined : pack.content.conceptNotes[booking.kind].note });
    const follow = result.correct ? result.follow : undefined;
    const remaining = follow
      ? open.map((item, index) => index === selected ? { ...item, current: follow, passed: end, after: stop === "times" ? "the time check" : "the question" } : item)
      : open.filter((_, index) => index !== selected);
    if (!follow) setEntries((current) => [...current, calendarEntry(stepOf([{ item: booking, route, correct: result.correct }], !!result.stake))]);
    setOpen(remaining);
    setSelected(follow ? selected : null);
    if (remaining.length) return;
    const latest = readShiftState<string>(pack.id);
    const counts = !practice && shiftAvailableToday(latest);
    const recorded = recordShift(latest, plan, decisions.current, {}, localDate(), !counts);
    saveShiftState(pack.id, recorded);
    if (!counts) setPractice(true);
    setRecord(recorded.shifts.at(-1)!); setSaved(recorded); onRecorded(recorded);
    window.setTimeout(() => setPhase("done"), 900);
  }

  const entry = selected !== null ? open[selected] : null;
  const ticket = entry && plan ? plan.tickets[entry.ticket] : null;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!available)} onClose={briefing.hide} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker who="malik" text={available ? (first ? pack.copy.first : "Booking requests are coming in. Each one runs down the floor unless something catches it.") : practiceDayLine("That's today's bookings handled.")} />
      <div className={styles.actions}>
        {available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the booking floor <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}
    {phase !== "brief" && plan && <>
      {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
      {phase === "work" && <div className={styles.requests} role="list" aria-label="Booking requests">
        {open.map((item, index) => <button key={item.ticket} type="button" role="listitem" className={styles.request} aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <strong>{plan.tickets[item.ticket].customer}</strong><span>{item.after ? `Back on the floor after ${item.after}` : item.current.room} · {item.current.day.replace("Saturday ", "Sat ")}</span>
        </button>)}
      </div>}
      {outcome && <p className={styles.outcome} data-correct={outcome.correct}>{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />} <span><Glossed text={outcome.text} />{outcome.note && <><br /><em><Glossed text={outcome.note} /></em></>}</span></p>}
      {phase === "work" && (entry && ticket ? <div className={styles.work} ref={workRef}>
        <BookingCard booking={entry.current} who={ticket.customer} after={entry.after} />
        <ActionPrompt>{entry.after
          ? `${ticket.customer}'s booking is back on the floor after ${entry.after}. Which station catches it now, or does it run to the calendar?`
          : `Claude is about to call book_room for ${ticket.customer}. Which station catches it, or does it run to the calendar?`}</ActionPrompt>
        <Pipe at={entry.passed < 0 ? "request" : stations[entry.passed].id} passed={entry.passed} onCatch={stopAt} />
      </div> : <p className={styles.muted}>{open.length} {open.length === 1 ? "request is" : "requests are"} waiting. Pick one.</p>)}
      <Calendar entries={entries} />
    </>}
    {phase === "done" && plan && record && saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Bookings handled right</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>Bookings in trouble at the door</dt><dd>{record.counts?.stake ?? 0}</dd></div>
        <div><dt>Follow-up owed</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker who="malik" text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<PanelExam plan={plan} shifts={saved} record={record} onDone={(next) => { setSaved(next); setRecord(next.shifts.find(({ id }) => id === record.id)!); onRecorded(next); }} />)}
      <div className={styles.actions}>
        {completedShifts(saved).length <= 1 && !practice && <button className="button button-primary" type="button" onClick={onBuild}>Build the pipeline <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { setPhase("brief"); setPlan(null); setOpen([]); setEntries([]); setToken(null); setOutcome(null); }}>Back to the booking floor</button>
      </div>
    </div>}
  </div>;
}

function PanelExam({ plan, shifts, record, onDone }: { plan: ShiftPlan<string, Booking>; shifts: ShiftState<string>; record: ShiftState<string>["shifts"][number]; onDone: (state: ShiftState<string>) => void }) {
  const questions = useMemo(() => proofFor(content, shifts, plan, record.missed) as ProofQuestion<string>[], [plan, shifts, record]);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const answered = Object.values(record.proof);
  if (answered.length) return <p className={styles.mutedDark}>Exam-style questions: {answered.filter(Boolean).length} of {answered.length} right.</p>;
  if (!open) return <div className={styles.offer}><span><strong>{questions.length} exam-style questions on today's bookings</strong><small>Optional, not scored. Your scored check is the practice questions in Progress.</small></span>
    <button className="button button-outline" type="button" onClick={() => setOpen(true)}>Try them</button></div>;
  const question = questions[index];
  return <fieldset className={styles.question}>
    <legend>{renderCode(question.prompt)}</legend>
    {question.options.map(([key, text, rationale]) => <label key={key} data-state={checked ? key === question.correct ? "key" : pick === key ? "wrong" : undefined : undefined}>
      <input type="radio" name="pipeline-question" value={key} checked={pick === key} disabled={checked} onChange={() => setPick(key)} />
      <span>{renderCode(text)}{checked && <small>{rationale}</small>}</span>
    </label>)}
    {checked && <p className={styles.mutedDark}>{renderCode(question.explanation)}</p>}
    {checked
      ? <button className="button button-primary" type="button" onClick={() => {
          if (index + 1 < questions.length) { setIndex(index + 1); setPick(null); setChecked(false); return; }
          const latest = readShiftState<string>(pack.id);
          const next = { ...latest, shifts: latest.shifts.map((entry) => entry.id === record.id ? { ...entry, proof: { ...entry.proof, ...results } } : entry) };
          saveShiftState(pack.id, next);
          onDone(next);
        }}>{index + 1 < questions.length ? "Next question" : "Done"}</button>
      : <button className="button button-primary" type="button" disabled={!pick} onClick={() => { setResults({ ...results, [question.id]: pick === question.correct }); setChecked(true); }}>Check</button>}
  </fieldset>;
}

function usePanelPlayback(steps: readonly DayStep<Booking>[] | null, pace: number, build: Build, onScene: (scene: RoomReaction | null) => void) {
  const playback = usePlayback(steps, pace);
  const entries = useMemo(() => playback.done.map((step) => calendarEntry(step)), [playback.done]);
  const fitted = useMemo(() => fittedOf(build), [build]);
  const token = useMemo<PipelineScene["token"]>(() => { const last = playback.done.at(-1); return last ? { id: playback.shown, path: pathForStep(last, build), harm: !last.correct } : null; }, [playback.done, playback.shown, build]);
  useEffect(() => { onScene(panelScene(token, fitted, entries)); }, [token, fitted, entries, onScene]);
  return { ...playback, entries, fitted };
}

function StepLine({ step }: { step: DayStep<Booking> }) {
  const wrong = step.actions.find(({ correct }) => !correct);
  const shown = wrong ?? step.actions.at(-1)!;
  const booking = shown.item as Booking;
  const note = wrong ? pack.content.conceptNotes[booking.kind] : null;
  const where = step.actions.map(({ route }) => { const stop = stationOfRoute(route); return stop === "run" ? "the calendar" : stations.find(({ id }) => id === stop)!.label; }).join(" → ");
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>stopped at {where}</span>
    <p><Glossed text={shown.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{speakerOf(booking).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

function Builder({ initial, built, save, onScene, onGraduation, footer }: {
  initial: Build; built: boolean; save: (next: Build, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onGraduation: () => void; footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Build>(pack.id, initial);
  const [steps, setSteps] = useState<readonly DayStep<Booking>[] | null>(null);
  const playback = usePanelPlayback(steps, 900, draft, onScene);
  const briefing = useBriefing("setup", !built);
  function run() {
    if (!buildComplete(draft)) return;
    const day = playPipeline(draft, normalSaturday());
    const before = playPipeline(oldBuild, normalSaturday());
    save(draft, { id: `normal-${Date.now()}`, day: "normal", date: localDate(), passed: day.correct === day.served, ...tallyOf(day), baseline: tallyOf(before) });
    setSteps(day.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!built} />
    {!steps && <>
      <ActionPrompt>For each station on the floor, choose what's fitted there.</ActionPrompt>
      <div className={styles.stations}>
        {stations.map(({ id, label, detail }) => <fieldset key={id} className={styles.station} data-station={id}>
          <legend><strong>{label}</strong><small>{detail}</small></legend>
          <div className={styles.options}>
            {arranged(id, pieces[id], (piece) => piece.id).map((piece) => <label key={piece.id} data-picked={draft[id] === piece.id || undefined}>
              <input type="radio" name={`station-${id}`} value={piece.id} checked={draft[id] === piece.id} onChange={() => setDraft((before) => ({ ...before, [id]: piece.id }))} />
              <span><strong>{piece.label}</strong><small>{piece.detail}</small></span>
            </label>)}
          </div>
        </fieldset>)}
      </div>
      <div className={styles.actions}>
        <button className="button button-primary" type="button" disabled={!buildComplete(draft)} onClick={run}>Switch it on for a normal Saturday <ArrowRight size={16} aria-hidden="true" /></button>
      </div>
      {footer}
    </>}
    {steps && <>
      <Pipe at={null} fitted={playback.fitted} build={draft} />
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal Saturday: ${steps.length - wrong.length} of ${steps.length} bookings went the right way.` : `Bookings are running through your pipeline… ${playback.shown} of ${steps.length}`}</p>
      <Calendar entries={playback.entries} />
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole day</button>}
      {playback.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>}
        <Speaker who="malik" text={wrong.length ? `${wrong.length === 1 ? "One booking" : `${wrong.length} bookings`} went the wrong way. Open each to see which station let it through, change what's fitted, and run it again.` : "Every booking went the right way. Graduation Saturday is when it counts: thirty requests, and two parties after the Hall at the same time."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the pipeline</button>
            : <button className="button button-primary" type="button" onClick={onGraduation}>Go to graduation Saturday <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the pipeline</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function Graduation({ build, state, save, onScene, onBuild, footer, onHeld }: {
  build: Build; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onBuild: () => void; footer?: ReactNode; onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<Booking> | null>(null);
  const [before, setBefore] = useState<DayResult<Booking> | null>(null);
  const playback = usePanelPlayback(result?.steps ?? null, 600, build, onScene);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const limits = pack.day.limits;
  const briefing = useBriefing("bigDay", !held);
  function start() {
    const day = playPipeline(build, graduationSaturday(), limits);
    const old = runDay(anyPack, replacedRules(anyPack), graduationSaturday(), limits) as DayResult<Booking>;
    pending.current = { id: `big-${Date.now()}`, day: "big", date: localDate(), passed: day.passed, ...tallyOf(day), baseline: tallyOf(old) };
    setBefore(old); setResult(day);
  }
  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker who="sara" text={pack.day.brief} />
    {held && <p className={styles.note}>Your pipeline held graduation Saturday on {heldOn(held.date)}. Run it again any time you change it.</p>}
    <Pipe at={null} fitted={fittedOf(build)} build={build} />
    <p className={styles.kicker}>To hold the day</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open the doors <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onBuild}>Check the pipeline first</button>
    </div>
    {footer}
  </div>;
  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const doors = doorsOf(playback.entries);
  const trouble = done.reduce((sum, step) => sum + step.stake, 0);
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Requests</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Sara's time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={trouble > 0 || undefined}><dt>Trouble at the doors</dt><dd>{trouble}</dd></div>
    </dl>
    <div className={styles.doors} aria-label="The doors on the day">
      {(Object.keys(doors) as Door[]).map((door) => <span key={door} data-alarm={doors[door].alarm ?? undefined}>
        <strong>{door === "Rooms" ? "Rooms 4–17" : door}</strong>
        <small>{doors[door].alarm === "double" ? "Two parties at one door" : doors[door].alarm === "no-papers" ? "A booking without its insurance" : doors[door].alarm === "no-keys" ? "Nobody to lock up" : doors[door].parties ? "Party arriving" : "Quiet"}</small>
      </span>)}
    </div>
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to the evening</button>
    </>}
    {playback.finished && <>
      <ul className={styles.goals} data-judged>{result.goals.map(({ label, passed }) => <li key={label} data-passed={passed}>{passed ? <Check size={15} aria-label="Met" /> : <X size={15} aria-label="Missed" />} {label}</li>)}</ul>
      <Speaker who="sara" text={result.passed ? pack.day.held : pack.day.missed} />
      {before && <p className={styles.note}>{pack.day.replacedName} on the same Saturday: {before.stake} {troubleWord(before.stake)} at the doors, {before.served - before.correct} bookings that went the wrong way, {before.staffMinutes} min of Sara's time.</p>}
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button>
          : <><button className="button button-primary" type="button" onClick={onBuild}>Change the pipeline</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button></>}
      </div>
      {footer}
    </>}
    <Calendar entries={playback.entries} />
  </div>;
}
