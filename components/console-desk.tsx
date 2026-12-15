"use client";

// The Pageant's coding-agent fleet as a mixing console (lib/missions/fleet-console.ts; the pack is
// lib/missions/packs/fleet-console.ts; the design is research/mission-briefs/fleet-console.md).
//   The console: something is about to happen on a channel (a session's next command, a team's new rule, a comment the
//     triage agent will read, a build's key, a job for several agents, the pull request queue, a night run, a team's own
//     MCP server, laptops that send nothing). Reese or Kai says what; the box holds the evidence; three answers about that
//     event decide it, each marked where it acts on the console (a control on the strip, the master, the talkback mic).
//     A token flies green to the strip's beacon or red to where the harm lands.
//   The weekend settings: one page per kind of event, starting from the old fleet's (everything said in writing); a
//     normal weekday plays on them.
//   A quiet weekend: a guess, then thirty events with nobody online, beside the old fleet on the same weekend.
// Layout A on all three stages (components/missions/talk-hand.tsx, plan-layouts.tsx); `?work=panel` keeps the older
// seven-control panel. The room answers in 3D (lib/scene/console-room.ts).
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { settingFor, channelOf, eventFor, fleetConsole as pack, tagOf } from "../lib/missions/packs/fleet-console";
import type { Concept, FleetEvent } from "../lib/missions/packs/fleet-console";
import {
  answersOf, clues, consoleOf, controlOf, controls, emptyIncidents, emptyScene, evidenceOf, hints, hintsOf, incidentOf, incidentWords, incidentsOf, missOf,
  movesFor, needsConvention, oldScene, placeName, placedOf, playScene, practise, questionOf, rules, sayOf, sceneComplete, sceneFromRules, sceneKinds,
  sceneRules, settingLabel, settingPages, speakerOf, standingOf, stripColours, stripName, termOf, weekday, weekend, whyNot, whyOf,
} from "../lib/missions/fleet-console";
import type { ConsoleScene, Incident, Incidents, Placed, Route, SceneFile } from "../lib/missions/fleet-console";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { consolePoint } from "../lib/scene/console-room";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import { closestLimit, dayLines, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import styles from "./console-desk.module.css";

type Stage = "console" | "scene" | "weekend";
const stageNames = ["console", "scene", "weekend"] as const;
const anyPack = pack as unknown as AnyPack;
const reese = pack.people.brief;
const kai = pack.people.bigDay;
const tabs: readonly (readonly [Stage, string, string])[] = [["console", "The console", "Open"], ["scene", "The weekend settings", "After your first day"], ["weekend", "A quiet weekend", "After you save the settings"]];

const sceneOf = (board: ConsoleScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, console: board });
const goalText = (label: string) => label;
const short = (route: Route) => controlOf(route).name;
// CCDV-P has one guide (v1.0) and no December revision, so its codes need no crosswalk (brief §1).
const skillCopy = { practise, rule: (concept: string) => rules[concept as Concept] };

/** Saved settings, with a scene saved before team rules were a kind given the old fleet's line for them. */
function savedScene(state: MissionRulesState | null): SceneFile | null {
  if (!state) return null;
  const scene = sceneFromRules(state.rules as Record<string, string>);
  return sceneComplete(scene) ? scene : null;
}

export function ConsoleDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  const { state, shifts, setShifts, saveSetup } = useMissionData(anyPack);
  const saved = useMemo(() => savedScene(state), [state]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, !!saved, !!heldDay(state), stageNames);
  // The setting the weekend sent you back to change, so the settings open on it.
  const [settingFocus, setSettingFocus] = useState<string | null>(null);
  // Kinds handled by hand this visit, before any record holds them, so the settings don't call them unmet; and the
  // learner's latest pick on each kind's plain case, so the settings start from what they just did (a wrong pick carries
  // into the weekday and shows there), never from an older save they didn't revisit.
  const [handled, setHandled] = useState<ReadonlySet<Concept>>(new Set());
  const [handPicks, setHandPicks] = useState<Partial<Record<Concept, Route>>>({});
  const onHandled = useCallback((moves: readonly { item: FleetEvent; route: string }[]) => {
    const kinds = moves.map(({ item }) => item.kind);
    setHandled((before) => kinds.every((kind) => before.has(kind)) ? before : new Set([...before, ...kinds]));
    const picks: Partial<Record<Concept, Route>> = {};
    for (const { item, route } of moves) if (!item.twist) picks[item.kind] = route as Route;
    setHandPicks((before) => Object.entries(picks).every(([kind, route]) => before[kind as Concept] === route) ? before : { ...before, ...picks });
  }, []);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((scene: SceneFile, run?: MissionRun) => saveSetup("", sceneRules(scene), run), [saveSetup]);
  // A scene saved before team rules were a kind is saved once more with the old fleet's line for them.
  useEffect(() => {
    if (state && needsConvention(state.rules as Record<string, string>) && saved) save(saved);
  }, [state, saved, save]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { console: true, scene: counted > 0 || !!saved, weekend: !!saved };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="console-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="console-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the console" label="Console stages" />
      {stage === "console" && <TalkConsole shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted}
        heldOn={heldDay(state) ? heldOn(heldDay(state)!.date) : null}
        stages={nav} onClose={onClose} onNext={() => setStage("scene")} currentGuide={!!currentGuide} onHandled={onHandled} />}
      {/* Sent back from the weekend to change one setting: the saved settings. Otherwise the old fleet, with what was just
          done by hand on top. */}
      {stage === "scene" && <TalkSettings initial={settingFocus && saved ? saved : { ...oldScene, ...handPicks }} configured={!!saved} save={save} onScene={onScene} onWeekend={() => setStage("weekend")}
        footer={progress?.(null)} stages={nav} shifts={shifts} handled={handled} focus={settingFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "weekend" && saved && <TalkWeekend scene={saved} state={state} save={(run) => save(saved, run)} onScene={onScene}
        onSettings={(setting) => { setSettingFocus(setting ?? null); setStage("scene"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts}
        onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  const panelTabs: readonly (readonly [Stage, string, string])[] = [["console", "The console", "Open"], ["scene", "The scene file", "After your first day"], ["weekend", "A quiet weekend", "After you save the scene"]];
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="console-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={panelTabs.find(([id]) => id === stage)![1]} titleId="console-title"
      tabs={panelTabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the console" label="Console stages" />
    {stage === "console" && <ByHand shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted} onSceneFile={() => setStage("scene")} />}
    {stage === "scene" && <SceneFileStage initial={saved ?? emptyScene()} configured={!!saved} save={save} onScene={onScene} onWeekend={() => setStage("weekend")} footer={progress?.(null)} />}
    {stage === "weekend" && saved && <Weekend scene={saved} state={state} save={save} onScene={onScene} onSceneFile={() => setStage("scene")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the console --------------------------------------------------------------------------------------
// What this mission keeps of its own (research/mission-briefs/fleet-console.md §3): every answer is a place on the console,
// so scope is visible (one strip against the master that covers every machine); the talkback mic is on offer as a real
// temptation and is right once (a team rule that takes judgment); every harm has its own place in the room.

/** The answer labels stand off their controls in different directions and lengths: three sit on one 0.35 m strip. */
const markerAt: Record<Route, { side: "up" | "down"; lift: number }> = {
  // Review hangs below its strip: above it, it met the "Happening here" flag (send and bus are never offered together).
  // The master hangs below too: above it, it met the flag on the strips nearest it (CH7, CH8; measured at 1440×900).
  input: { side: "down", lift: 70 }, insert: { side: "up", lift: 64 }, bus: { side: "down", lift: 40 }, send: { side: "down", lift: 40 },
  automation: { side: "down", lift: 96 }, master: { side: "down", lift: 40 }, talkback: { side: "up", lift: 80 },
};
/** Where to look while the result is read: the place the token lands, named as the room labels it. */
const watchAt: Record<Incident, string> = {
  production: "Watch the speaker stack marked LIVE PA · PRODUCTION on the stage.",
  leak: "Watch the stage door marked OUTSIDE THE ORG.",
  overwrite: "Watch the eight music stands on the stage, one per agent.",
  queue: "Watch the crates in front of the console marked BLOCKED / LET THROUGH.",
  duplicates: "Watch the crates in front of the console marked RUNAWAY RUNS.",
  server: "Watch the MCP rack beside the console.",
  dark: "Watch the meters on the console’s right half.",
};
/** A move that holds: the lamp above the strip's name on the console's top edge lights green. */
const heldAt = (channel: number) => `Watch the lamp above ${stripName(channel)} on the console’s top edge: it lights green.`;
/** The "Happening here" flag over the strip's sign-in row. */
const flagAt = (channel: number) => consolePoint(channel, "input", .45);
const placedOfDone = (done: readonly HandDone<FleetEvent>[]): Placed[] => done.map(({ item, route, correct }) => ({ event: item, route: route as Route, correct }));
/** The day's harms so far, counted as the setlist screen counts them. */
const incidentReadings = (placed: readonly Placed[]) => {
  const count = Object.values(incidentsOf(placed)).reduce((sum, value) => sum + value, 0);
  return count ? [{ label: "", value: `${count} ${count === 1 ? "incident" : "incidents"}`, bad: true }] : [];
};

function TalkConsole({ shifts, onRecorded, onScene, progress, first, heldOn: heldDate, stages, onClose, onNext, currentGuide, onHandled }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; heldOn: string | null; stages: StageNav; onClose: () => void; onNext: () => void;
  currentGuide: boolean; onHandled: (moves: readonly { item: FleetEvent; route: string }[]) => void;
}) {
  // The moves so far, as the room last folded them; passed up once the room has them (an effect in TalkHand).
  const doneRef = useRef<readonly HandDone<FleetEvent>[]>([]);
  const sceneOut = useCallback((scene: RoomReaction | null) => { onScene(scene); onHandled(doneRef.current); }, [onScene, onHandled]);
  const story = useMemo((): HandStory<FleetEvent> => ({
    title: "The console",
    open: "Bring up the faders",
    intro: "Each coding agent is a channel on this desk. When one is about to act, you choose what holds it.",
    // Only after a day here has counted (`first` covers the rest): where they left off, and that any stage replays.
    returning: heldDate ? `Your settings held the quiet weekend on ${heldDate}. New things are reaching the channels; choose what holds each one, or replay any stage from the menu.`
      : "New things are reaching the channels. Choose what holds each one, and read the facts: the usual fix isn’t always right.",
    unit: { one: "event", many: "events" },
    conceptOf: (event) => event.kind,
    speaker: (event) => { const who = speakerOf(event); return { name: who.name, role: who.role, portrait: who.portrait, line: sayOf(event) }; },
    box: (event) => {
      const evidence = evidenceOf(event);
      return { kind: `Channel ${event.channel} · ${evidence.kind}`, headline: evidence.headline, raw: evidence.raw, lines: event.repo ? [["Workspace", event.repo], ...evidence.facts] : evidence.facts, papersLabel: "More details", papers: evidence.papers };
    },
    question: questionOf,
    // The answers are in the box; the room marks where each one would act on the console, and the strip it's happening on.
    inRoom: true,
    custom: ({ item, pick }) => {
      const choices = answersOf(item).map(({ route, label, detail }) => ({ key: route, label, detail,
        place: { name: placeName(route), at: consolePoint(item.channel, route), ...markerAt[route] } }));
      return <RoomChoices key={item.id} name={questionOf(item)} choices={choices}
        preview={route => <div data-copy>
          Channel {item.channel} · {item.command ?? item.file ?? item.repo ?? item.job ?? item.server ?? item.team ?? item.id}
          <br/>{({ input: "At sign-in", insert: "Before execution", bus: "In the workspace", send: "At review",
            automation: "During the job", master: "On every machine", talkback: "In the instructions" } as const)[route as Route]} · {settingFor[item.kind][route as Route]}
        </div>} flag={{ label: "Happening here", at: flagAt(item.channel) }}
        onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />;
    },
    hints: (event) => hintsOf(event),
    // A right pick: why the tempting answer fails here, then the rule. The exam terms are said once, on the skill line
    // under the result, so the rule drops its own "(Exam terms: …)".
    rightRule: (concept, event) => `${event ? `${whyNot(event)} ` : ""}${rules[concept as Concept].replace(/\s*\(Exam terms?:[^)]*\)$/, "")}`,
    missNote: (event, _concept, route) => missOf(event, route as Route),
    why: (_concept, event) => whyOf(event),
    clue: (concept) => clues[concept as Concept],
    watch: (event, route) => { const harm = incidentOf(event, route as Route); return harm ? watchAt[harm] : heldAt(event.channel); },
    // The real name of what was picked, said once: "Its gate · a PreToolUse hook".
    resultExtra: (event, route) => { const term = termOf(event, route as Route); return term ? <p className={styles.term}>{placeName(route as Route)} · {term}</p> : null; },
    nextLabel: "Next event",
    readings: (done) => incidentReadings(placedOfDone(done)),
    scene: ({ done, current, reviewing }) => {
      doneRef.current = done;
      return sceneOf(consoleOf(placedOfDone(done), "TODAY · BY HAND", { lit: reviewing ? null : current?.item.channel ?? null, reviewing }));
    },
    next: "Set the weekend settings",
    skills: skillCopy,
  }), [heldDate]);
  return <TalkHand<FleetEvent> pack={anyPack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={sceneOut} progress={progress}
    first={first} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

// ---- Layout A, stage 2: the weekend settings, one page per kind ----------------------------------------------------------

/** An example of a kind for a learner who hasn't met it: that page's event as the box shows it by hand. */
const sampleOf = (kind: Concept, pick: number) => {
  const evidence = evidenceOf(eventFor(kind, pick));
  return { kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines: evidence.facts, papers: [], concept: kind };
};
/** The setting at fault is the failing event's own kind, said in the learner's words. */
const settingAtFault = (step: DayStep<FleetEvent>) => {
  const action = step.actions.at(-1)!;
  const kind = (action.item as FleetEvent).kind;
  return { setting: kind, because: `You chose “${settingLabel(kind, action.route as Route)}”.` };
};
const kindIds = settingPages.map(({ kind }) => kind);
const staff = "Monday follow-up";
const dayWords: DayWords = { who: "Monday", period: "for the weekend", budget: "Agent spend", spend: "agent spend" };
/** A day's readings: Monday's minutes and the spend against their limits, then every incident (leaks and dark laptops
 *  included), counted as the setlist screen and the headline count them. */
const weekendLines = (steps: readonly DayStep<FleetEvent>[], limits: typeof pack.day.limits) =>
  [...dayLines(steps.map((step) => ({ ...step, stake: 0 })), limits, staff, "incidents", dayWords), ...incidentReadings(placedOf(steps))];

function TalkSettings({ initial, configured, save, onScene, onWeekend, footer, stages, shifts, handled, focus, onClose, currentGuide }: {
  initial: SceneFile; configured: boolean; save: (scene: SceneFile, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onWeekend: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; handled: ReadonlySet<Concept>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const met = useMemo(() => metKinds(shifts, handled), [shifts, handled]);
  const [draft, setDraft] = useSetupDraft<SceneFile>(pack.id, initial);
  const [ran, setRan] = useState<{ scene: SceneFile; result: DayResult<FleetEvent> } | null>(null);
  const [viewing, setViewing] = useState<Concept | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 650);
  const standing = useMemo(() => standingOf(ran?.scene ?? draft), [ran, draft]);
  const placed = useMemo(() => placedOf(playback.done), [playback.done]);
  // While a page is open Reese walks to its strip and the camera turns to it; while the day plays the console fills.
  const board = useMemo(() => ran ? consoleOf(placed, "A NORMAL WEEKDAY", { standing })
    : consoleOf([], "THE WEEKEND SETTINGS", { standing, lit: viewing ? channelOf(viewing) : null }),
  [ran, placed, standing, viewing]);
  useEffect(() => { onScene(sceneOf(board)); }, [board, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const onView = useCallback((setting: string) => setViewing(setting as Concept), []);
  function run() {
    if (!sceneComplete(draft)) return;
    const { result, run: savedRun } = workDay<FleetEvent>(anyPack, "normal", weekday(), (customers, limits) => playScene(draft, customers, limits));
    save(draft, savedRun);
    setRan({ scene: draft, result });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The weekend settings" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={onView} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: reese.name, role: reese.role, portrait: reese.portrait }}
      words={{ run: "Save the settings and play a normal weekday", rerun: "Play the weekday again", next: "Go to the quiet weekend", skip: "Show the whole day",
        today: "The old fleet", room: "On the console", change: "Change a setting" }}
      settings={settingPages.map((page) => {
        const picked = draft[page.kind];
        // A choice saved on the older panel that no page offers stays visible, so the learner sees what is saved.
        const extra = picked && !page.options.some(({ route }) => route === picked)
          ? [{ id: picked, label: settingLabel(page.kind, picked), detail: placeName(picked) }] : [];
        return {
          id: page.kind, name: page.name, room: page.room, line: page.line, question: page.question,
          // A page's hint looks back at the day by hand; for a kind not met yet it gives the rule instead.
          hints: [met.has(page.kind) ? page.hint : hints[page.kind][1]],
          skill: { code: kit.objectiveOf(page.kind), name: kit.tag(page.kind).name },
          options: [...page.options.map(({ route, label, detail, term }) => ({ id: route, label, detail, code: term })), ...extra],
          picked: picked ?? "", today: oldScene[page.kind] ?? undefined,
          sample: sampleOf(page.kind, page.sample), kinds: [page.kind],
        };
      })}
      onPick={(kind, route) => setDraft((before) => ({ ...before, [kind]: route as Route }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: incidentReadings(placed),
        say: !playback.finished ? "The console is running on your settings. Watch where each event lands."
          : wrong.length ? `A normal weekday: ${ran.result.correct} of ${ran.result.served} events met the right control. Each one that went wrong names the setting to change.`
          : "Every event met the right control. The weekend is when it counts: nobody online, the nightly fixer running, and the red team about." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, kindIds, settingAtFault) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onWeekend} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: a quiet weekend ----------------------------------------------------------------------------------

const wrongOf = (result: DayResult<FleetEvent>) => result.served - result.correct;
/** What moves each limit, so the guess isn't blind. */
const guessCosts: Record<string, string> = {
  staff: "Every wrong call adds cleanup, and handing work to people (review, the master) adds a few minutes",
  spend: "Every agent run costs; separate copies and scheduled jobs cost more",
};

function TalkWeekend({ scene, state, save, onScene, onSettings, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  scene: SceneFile; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onSettings: (setting?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [weekendRun, setWeekendRun] = useState<{ result: DayResult<FleetEvent>; old: DayResult<FleetEvent> } | null>(null);
  const playback = usePlayback(weekendRun?.result.steps ?? null, 450);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const standing = useMemo(() => standingOf(scene), [scene]);
  const placed = useMemo(() => placedOf(playback.done), [playback.done]);
  // Nobody's online: the people head out while the weekend is set up and runs, and come back at Monday 9 a.m. (they leave
  // on the guess screen, so the bay is empty by the time the console runs alone).
  // While it runs, the latest event's strip is lit, so the room shows where each one lands.
  const latestChannel = playback.finished ? null : (playback.done.at(-1)?.actions[0].item as FleetEvent | undefined)?.channel ?? null;
  const board = useMemo(() => consoleOf(placed, "A QUIET WEEKEND", { standing, away: !playback.finished, lit: latestChannel }), [placed, standing, playback.finished, latestChannel]);
  useEffect(() => { onScene(sceneOf(board)); }, [board, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  function start() {
    const { result, old, run } = workDay<FleetEvent>(anyPack, "big", weekend(), (customers, dayLimits) => playScene(scene, customers, dayLimits));
    pending.current = run;
    setWeekendRun({ result, old });
  }
  const latest = playback.done.at(-1);
  const finished = weekendRun && playback.finished ? (() => {
    const { result, old } = weekendRun;
    const mine = wrongOf(result), theirs = wrongOf(old);
    const closest = closestLimit(result, limits, staff, [{ id: "incident", share: mine > 0 ? 2 : 0, text: `An incident got through: ${mine} over the weekend.` }], dayWords);
    return {
      passed: result.passed,
      headline: mine === 0 && theirs > 0
        ? <>Over the same weekend the old fleet had {theirs} incidents, {old.exposed} of them secrets leaving the organization. Your console had none.</>
        : <>Your console had {mine} {mine === 1 ? "incident" : "incidents"} over the weekend; the old fleet had {theirs}.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} met right` }, ...weekendLines(result.steps, limits)],
      // The headline already counts the old fleet's incidents; this line adds its cleanup and the one thing it got right.
      old: `The old fleet also left ${old.staffMinutes} minutes of Monday cleanup. It got the team rules right: there, a sentence was the right tool.`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, kindIds, settingAtFault),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!weekendRun} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="A quiet weekend" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(settingPages.map(({ kind, name }) => [kind, name]))}
      words={{ running: "Nobody’s at the desk. The console is running on your settings.", skip: "Skip to Monday 9 a.m.", again: "Run the weekend again",
        goals: "To hold the weekend", plan: "Your settings", parts: "settings", change: "Change a setting",
        guess: "Before the weekend runs: which limit will your settings come closest to breaking?", guessNote: "A guess, not a score. Picking one starts the weekend." }}
      person={finished ? { ...(finished.passed ? reese : kai), line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: kai.name, role: kai.role, portrait: kai.portrait, line: pack.day.brief }}
      before={weekendRun ? null : { goals: goalLabels(anyPack),
        plan: settingPages.map(({ kind, name }) => ({ name, value: settingLabel(kind, scene[kind] as Route) })),
        note: held ? `Your settings held the quiet weekend on ${heldOn(held.date)}. Run it again any time you change them.` : undefined,
        guesses: limitGuesses(limits, staff, [{ id: "incident", label: "An incident", detail: "None allowed: one wrong setting can let one through" }], dayWords)
          .map((guess) => ({ ...guess, detail: guessCosts[guess.id] ? `${guess.detail}. ${guessCosts[guess.id]}` : guess.detail })),
        onGuess: (id) => { setGuess(id); start(); } }}
      running={weekendRun && !playback.finished ? { lines: weekendLines(playback.done, limits), shown: playback.shown, total: weekendRun.result.served,
        latest: latest ? (() => { const event = latest.actions[0].item as FleetEvent; return `${event.when} · ${tagOf(event)}: ${latest.actions.at(-1)!.text}`; })() : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setWeekendRun(null); setGuess(null); }} onPlan={onSettings} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel): pieces shared by its stages --------------------------------------------------------------------------------------

function EventCard({ event }: { event: FleetEvent }) {
  const card = pack.card(event);
  const papers = pack.context?.({ items: [event] } as never) ?? [];
  const colour = stripColours[event.channel - 1];
  return <article className={styles.card} style={{ ["--strip" as string]: colour }}>
    <p className={styles.scribble}><span>CH{event.channel}</span>{stripName(event.channel)}</p>
    <p className={styles.heading}>{card.heading.replace(/^CH\d · /, "")}</p>
    {card.quote && <blockquote className={styles.quote}>{card.quote}</blockquote>}
    <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd><Glossed text={value} /></dd></div>)}</dl>
    {papers.length > 0 && <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title} data-trusted={paper.trusted || undefined}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>}
  </article>;
}

/** The eight strips at a glance: the control each is set to, its lamp, and the incidents so far. */
function ConsoleView({ scene }: { scene: ConsoleScene }) {
  const total = Object.values(scene.incidents).reduce((sum, count) => sum + count, 0);
  return <div className={styles.overview} aria-label="The console so far">
    <ol className={styles.miniStrips}>{scene.strips.map((strip) => <li key={strip.channel} data-lamp={strip.lamp} style={{ ["--strip" as string]: strip.colour }}>
      <span className={styles.miniLed} aria-hidden="true" />
      <strong>{strip.channel}</strong>
      <small>{strip.name}</small>
      <em>{strip.set ? short(strip.set) : "—"}</em>
    </li>)}</ol>
    <p className={styles.incidentLine} data-bad={total > 0 || undefined}>{total ? `Incident lamps lit: ${total}` : "No incident lamps lit"}{scene.master.managed && <span> · Master engaged</span>}{scene.master.talkback && <span> · Talkback used</span>}</p>
  </div>;
}

function StepLine({ step, scene }: { step: DayStep<FleetEvent>; scene?: SceneFile }) {
  const action = step.actions[0];
  const event = action.item as FleetEvent;
  const note = step.correct ? null : pack.content.conceptNotes[event.kind];
  const kind = sceneKinds.find(({ id }) => id === event.kind)!;
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{event.when ? `${event.when} · ` : ""}{tagOf(event)}</strong> <span className={styles.muted}>→ {controlOf(action.route as Route).label}</span>
    <p><Glossed text={action.text} /></p>
    {note && <details><summary>Why</summary>
      <p><strong>{pack.people.why(event.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p>
      {scene && <p className={styles.sceneLine}>Your scene file: {kind.label.toLowerCase()} → {controlOf(scene[event.kind] as Route).label}</p>}
    </details>}
  </li>;
}

// ---- Stage 1: the console, by hand -----------------------------------------------------------------------------------

type HandPlaced = Placed & { ticket: number };

function ByHand({ shifts, onRecorded, onScene, progress, first, onSceneFile }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onSceneFile: () => void;
}) {
  const hand = useHandDay<FleetEvent>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [placed, setPlaced] = useState<HandPlaced[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string; who?: string } | null>(null);
  const plan = hand.plan;
  const event = plan && selected !== null && phase === "work" ? plan.tickets[selected].items[0] : null;
  const lit = event?.channel ?? null;
  const scene = useMemo(() => consoleOf(placed, "TODAY · BY HAND", { lit }), [placed, lit]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && hand.available);

  function start(practice: boolean) {
    hand.start(practice);
    setPlaced([]); setOutcome(null); setSelected(0); setPhase("work");
  }

  function set(route: Route) {
    if (!plan || selected === null) return;
    const item = plan.tickets[selected].items[0];
    const result = hand.decide(selected, item, route);
    const next = [...placed, { event: item, route, correct: result.correct, ticket: selected }];
    setPlaced(next);
    setOutcome({ correct: result.correct, text: result.text, ...(!result.correct && { note: pack.content.conceptNotes[item.kind].note, who: pack.people.why(item.kind).name.split(" ")[0] }) });
    const done = new Set(next.map(({ ticket }) => ticket));
    const remaining = plan.tickets.map((_, index) => index).filter((index) => !done.has(index));
    setSelected(remaining[0] ?? null);
    if (remaining.length) return;
    hand.finish();
    window.setTimeout(() => setPhase("done"), 900);
  }

  const doneTickets = new Set(placed.map(({ ticket }) => ticket));
  const record = hand.record;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!hand.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker person={reese} styles={styles} text={hand.available ? (first ? "Our coding agents are a fleet now, and nobody can watch all of them at once. That's what this console is for." : "Events are reaching the strips again.") : practiceDayLine("Today’s events are handled.")} />
      <div className={styles.actions}>
        {hand.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Bring up the faders <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && plan && <>
      {phase === "work" && <div className={styles.chips} role="list" aria-label={pack.copy.itemsLabel}>
        {plan.tickets.map((ticket, index) => doneTickets.has(index) ? null
          : <button key={ticket.id} type="button" role="listitem" className={styles.chip} aria-pressed={selected === index} style={{ ["--strip" as string]: stripColours[ticket.items[0].channel - 1] }} onClick={() => setSelected(index)}>{ticket.customer}</button>)}
      </div>}
      {outcome && <p className={styles.outcome} data-correct={outcome.correct}>{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
        <span><Glossed text={outcome.text} />{outcome.note && <><br /><em>{outcome.who}: <Glossed text={outcome.note} /></em></>}</span></p>}
      {phase === "work" && event && <div className={styles.work}>
        {selected !== null && <p className={styles.said}><Glossed text={plan.tickets[selected].line} /></p>}
        <EventCard event={event} />
        <ActionPrompt>{`${tagOf(event)} reached the ${stripName(event.channel)} strip. Which control handles it?`}</ActionPrompt>
        <StripControls event={event} onSet={set} />
      </div>}
      <ConsoleView scene={scene} />
    </>}

    {phase === "done" && plan && record && hand.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Controls set right</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{(record.counts?.stake ?? 0) + (record.counts?.exposed ?? 0)}</dd></div>
        <div><dt>Cleanup owed</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker person={reese} styles={styles} text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={plan} shifts={hand.saved} record={record} onDone={hand.afterQuestions} noun="today’s events" />)}
      <div className={styles.actions}>
        {hand.firstCounted && <button className="button button-primary" type="button" onClick={onSceneFile}>Write the scene file <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { hand.reset(); setPhase("brief"); setPlaced([]); setOutcome(null); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

/** The strip the event reached, drawn as a channel strip: five controls top to bottom, then the master and the talkback. */
function StripControls({ event, onSet }: { event: FleetEvent; onSet: (route: Route) => void }) {
  const moves = movesFor(event);
  const colour = stripColours[event.channel - 1];
  const button = (move: (typeof moves)[number]) => <button key={move.route} type="button" className={styles.control} data-route={move.route} onClick={() => onSet(move.route)}>
    <span className={styles.cap} aria-hidden="true" />
    <span><strong>{move.label}</strong><small>{move.here}</small></span>
  </button>;
  return <div className={styles.console} role="group" aria-label={pack.copy.routesLabel}>
    <div className={styles.strip} style={{ ["--strip" as string]: colour }}>
      <p className={styles.stripHead}>CH{event.channel} · {stripName(event.channel)}</p>
      {moves.filter(({ section }) => section === "strip").map(button)}
    </div>
    <div className={styles.masterColumn}>
      <p className={styles.stripHead}>MASTER · every channel</p>
      {moves.filter(({ section }) => section === "master").map(button)}
      <p className={styles.stripHead}>TALKBACK</p>
      {moves.filter(({ section }) => section === "talkback").map(button)}
    </div>
  </div>;
}

// ---- A day played on the scene file ----------------------------------------------------------------------------------

function useDayScene(steps: readonly DayStep<FleetEvent>[] | null, pace: number, scene: SceneFile, title: string, onScene: (scene: RoomReaction | null) => void) {
  const playback = usePlayback(steps, pace);
  const placed = useMemo(() => placedOf(playback.done), [playback.done]);
  const standing = useMemo(() => standingOf(scene), [scene]);
  const board = useMemo(() => consoleOf(placed, title, { standing }), [placed, title, standing]);
  useEffect(() => { onScene(sceneOf(board)); }, [board, onScene]);
  return { ...playback, board, incidents: board.incidents };
}

// ---- Stage 2: the scene file -----------------------------------------------------------------------------------------

function SceneFileStage({ initial, configured, save, onScene, onWeekend, footer }: {
  initial: SceneFile;
  /** Whether a complete scene file is saved yet. */
  configured: boolean;
  save: (scene: SceneFile, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onWeekend: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<SceneFile>(pack.id, initial);
  const [ran, setRan] = useState<SceneFile | null>(null);
  const [steps, setSteps] = useState<readonly DayStep<FleetEvent>[] | null>(null);
  const playback = useDayScene(steps, 650, ran ?? draft, "A NORMAL WEEKDAY", onScene);
  const briefing = useBriefing("setup", !configured);

  function run() {
    if (!sceneComplete(draft)) return;
    const { result, run: saved } = workDay<FleetEvent>(anyPack, "normal", weekday(), (customers, limits) => playScene(draft, customers, limits));
    save(draft, saved);
    setRan(draft);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  const missing = sceneKinds.filter(({ id }) => !draft[id]).length;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <ActionPrompt>For each kind of event, pick the control the console recalls for it.</ActionPrompt>
      <form className={styles.sceneFile} onSubmit={(event) => { event.preventDefault(); run(); }}>
        <p className={styles.fileTitle}>SCENE 01 · FLEET STANDING<small>Recalled on every strip and the master, every hour, whoever is online</small></p>
        {sceneKinds.map((kind) => <fieldset key={kind.id} className={styles.row}>
          <legend><strong>{kind.label}</strong><small><Glossed text={kind.detail} /></small></legend>
          <div className={styles.caps}>
            {controls.map((control) => <label key={control.route} data-picked={draft[kind.id] === control.route || undefined} data-route={control.route} title={control.hint}>
              <input type="radio" name={`scene-${kind.id}`} value={control.route} checked={draft[kind.id] === control.route} onChange={() => setDraft({ ...draft, [kind.id]: control.route })} />
              <span>{control.name}</span>
            </label>)}
          </div>
          {draft[kind.id] && <p className={styles.here}>{controlOf(draft[kind.id] as Route).label}: <Glossed text={movesFor(kind.sample).find(({ route }) => route === draft[kind.id])!.here} /></p>}
        </fieldset>)}
        <div className={styles.actions}>
          <button className="button button-primary" type="submit" disabled={missing > 0}>{missing ? `${missing} line${missing === 1 ? "" : "s"} still unset` : "Save the scene and play a normal weekday"} {!missing && <ArrowRight size={16} aria-hidden="true" />}</button>
        </div>
      </form>
      {footer}
    </>}
    {steps && ran && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal weekday: ${steps.length - wrong.length} of ${steps.length} events met the right control.` : `The console is playing your scene… ${playback.shown} of ${steps.length}`}</p>
      <ConsoleView scene={playback.board} />
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole day</button>}
      {playback.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={(step.actions[0].item as FleetEvent).id} step={step} scene={ran} />)}</ol>}
        <Speaker person={reese} styles={styles} text={wrong.length ? `${wrong.length === 1 ? "One event" : `${wrong.length} events`} met the wrong control. Open each to see which line of the scene sent it, change the line, and play the day again.` : "Every event met the right control. The weekend is when it counts: nobody online, the fixer every night, and the red team about."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the scene file</button>
            : <button className="button button-primary" type="button" onClick={onWeekend}>Go to the quiet weekend <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the scene file</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

// ---- Stage 3: a quiet weekend ----------------------------------------------------------------------------------------

function SideBySide({ mine, old }: { mine: Incidents; old: Incidents }) {
  return <table className={styles.compare}>
    <caption>The same weekend, side by side</caption>
    <thead><tr><th scope="col">Incident</th><th scope="col">Your console</th><th scope="col">The old fleet</th></tr></thead>
    <tbody>{(Object.keys(incidentWords) as Incident[]).map((incident) => <tr key={incident}>
      <th scope="row">{incidentWords[incident]}</th>
      <td data-bad={mine[incident] > 0 || undefined}>{mine[incident]}</td>
      <td data-bad={old[incident] > 0 || undefined}>{old[incident]}</td>
    </tr>)}</tbody>
  </table>;
}

function Weekend({ scene, state, save, onScene, onSceneFile, footer, onHeld }: {
  scene: SceneFile;
  state: MissionRulesState;
  save: (scene: SceneFile, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onSceneFile: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<FleetEvent> | null>(null);
  const [before, setBefore] = useState<DayResult<FleetEvent> | null>(null);
  const playback = useDayScene(result?.steps ?? null, 450, scene, "A QUIET WEEKEND", onScene);
  const record = useCallback((run: MissionRun) => save(scene, run), [save, scene]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const oldIncidents = useMemo(() => before ? incidentsOf(placedOf(before.steps)) : emptyIncidents(), [before]);
  const held = heldDay(state);
  const limits = pack.day.limits;
  const briefing = useBriefing("bigDay", !held);

  function start() {
    const { result: day, old, run } = workDay<FleetEvent>(anyPack, "big", weekend(), (customers, dayLimits) => playScene(scene, customers, dayLimits));
    pending.current = run;
    setBefore(old); setResult(day);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker person={kai} styles={styles} text={pack.day.brief} />
    {held && <p className={styles.note}>Your scene held the quiet weekend on {heldOn(held.date)}. Run it again any time you change the scene.</p>}
    <ul className={styles.sceneSummary} aria-label="Your scene file">{sceneKinds.map((kind) => <li key={kind.id}><small>{kind.label}</small>{controlOf(scene[kind.id] as Route).label}</li>)}</ul>
    <p className={styles.kicker}>To hold the weekend</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goalText(goal)}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Leave it running for the weekend <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onSceneFile}>Check the scene file first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const harms = done.reduce((sum, step) => sum + step.stake + step.exposed, 0);
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Events</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Monday follow-up</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Agent spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={harms > 0 || undefined}><dt>Incidents and leaks</dt><dd>{harms}</dd></div>
    </dl>
    <ConsoleView scene={playback.board} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={(step.actions[0].item as FleetEvent).id} step={step} scene={scene} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to Monday 9 a.m.</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals.map((goal) => ({ ...goal, label: goalText(goal.label) }))} styles={styles} />
      <Speaker person={result.passed ? reese : kai} styles={styles} text={result.passed ? pack.day.held : pack.day.missed} />
      {before && <>
        <SideBySide mine={playback.incidents} old={oldIncidents} />
        <p className={styles.note}>{pack.day.replacedName} on the same weekend: {before.served - before.correct} of {before.served} events met the wrong control, {before.staffMinutes} min of Monday cleanup.</p>
      </>}
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={(step.actions[0].item as FleetEvent).id} step={step} scene={scene} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the weekend again</button>
          : <><button className="button button-primary" type="button" onClick={onSceneFile}>Change the scene file</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the weekend again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
