"use client";

// The Enterprise Center's guest agent as an engine room (lib/missions/arena-engine.ts; the pack is
// lib/missions/packs/arena-engine.ts; the design is research/mission-briefs/arena-engine.md).
//   The engine room: something is about to reach the engine (a worker's empty reply, a deploy mid-refund, a batch of
//     will-call pickups, a conversation filling up, new instructions, a policy that changed this morning). Priyanka or
//     Morgan says what; the box holds the evidence; three answers about that arrival decide it. The room flags the part it
//     reaches, the gauge there shows what the move did, and Priyanka walks over to work the part.
//   The engine settings: six pages, each opening on the old runtime's setting; a normal event plays on them.
//   Event day: a guess, then four hours on the settings with nobody at the controls, beside the old runtime.
// Layout A on all three stages (components/missions/talk-hand.tsx, plan-layouts.tsx); `?work=panel` keeps the older
// valve panel. The room answers in 3D (lib/scene/engine-room.ts).
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, Cog, FastForward, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { arenaEngine as pack, itemFor } from "../lib/missions/packs/arena-engine";
import {
  answersOf, blameOf, clues, evidenceOf, eventDay, flagPoint, gaugesOf, handledOf, hintsOf, kindRules, missOf, normalEvent, oldSettings, optionOf,
  pageIds, pageShort, pageValue, parseSettings, partName, partOf, pickedOf, playSettings, practise, questionOf, readingOf, readingPoint, rightLine, ruleOf, rules,
  sayOf, settingLabel, settingPages, speakerOf, startingSettings, todayOf, valveFor, valves, watchOf,
} from "../lib/missions/arena-engine";
import type { Concept, EngineItem, Gauges, Handled, Route, Settings } from "../lib/missions/arena-engine";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import type { EngineScene } from "../lib/scene/engine-room";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { Choices, Fields, TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSetting } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import { closestLimit, dayLines, goalLabel, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import roomCss from "./missions/work-layouts.module.css";
import styles from "./engine-desk.module.css";

type Stage = "room" | "settings" | "event";
const stageNames = ["room", "settings", "event"] as const;
const anyPack = pack as unknown as AnyPack;
const setupKey = "certcity.shift.v1.arena-engine-settings";
const morgan = pack.people.brief;
const priyanka = pack.people.setup;
const tabs: readonly (readonly [Stage, string, string])[] = [["room", "The engine room", "Open"], ["settings", "The engine settings", "After your first day"], ["event", "Event day", "After the settings"]];

const sceneOf = (engine: EngineScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, engine });
const firstGoal = goalLabels(anyPack)[0];
const goalText = (label: string) => label === firstGoal ? "Every arrival went the right way" : label;
const firstName = (concept: Concept) => pack.people.why(concept).name.split(" ")[0];
// CCDV-P has one guide (v1.0) and no December revision, so its codes need no crosswalk (brief §1).
const plain = (rule: string | undefined) => rule?.replace(/\s*\(Exam terms?:[^)]*\)$/, "");
const skillCopy = { practise, rule: (concept: string) => plain(rules[concept as Concept]) };
const staffLabel = "Morgan's desk";
const dayWords: DayWords = { who: "Morgan", period: "for the day", budget: "The model bill", spend: "model bill" };

/** The latest arrival as the room plays it: its part, whether it went right, and whether it doubled the transfers (Morgan
 *  takes the desk phone). */
function latestOf(handled: readonly Handled[], id: number): EngineScene["latest"] {
  const last = handled.at(-1);
  if (!last) return null;
  const { item, route, correct } = last;
  return { id, part: partOf(item.kind), route, harm: !correct, correct, kind: item.kind, worker: item.worker,
    doubled: item.kind === "release" && !correct && (item.twist === "switchback" || !item.good) };
}

/** A label held over a part of the engine while a move's result is read: what its gauge reads now. */
function RoomTag({ label, at }: { label: string; at: readonly [number, number, number] }) {
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  useEffect(() => { setLayer(document.querySelector<HTMLElement>('.world-scene[data-scene="mission"] .world-markers')); }, []);
  return layer ? createPortal(<div className={roomCss.place} data-world-at={at.join(",")} data-flag style={{ "--lift": "28px" } as CSSProperties}>
    <span className={roomCss.flagMarker}>{label}</span></div>, layer) : null;
}

export function EngineDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, setupKey);
  // Settings saved before the not-yet-indexed policy was a kind get the old runtime's line for it (parseSettings).
  const settings = useMemo(() => {
    try { return setup ? parseSettings(JSON.parse(setup)) : null; } catch { return null; }
  }, [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const held = heldDay(state);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, !!settings, !!held, stageNames);
  // The page event day sent you back to change, so the settings open on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  // Kinds handled by hand this visit, before any record holds them, so the settings don't call them unmet.
  const [handled, setHandled] = useState<ReadonlySet<string>>(new Set());
  const onHandled = useCallback((kinds: readonly string[]) => setHandled((before) => kinds.every((kind) => before.has(kind)) ? before : new Set([...before, ...kinds])), []);
  // Settings saved on an earlier visit open on the old runtime, with nothing marking the learner's last picks (a replay is
  // decided again, from recall); saved this visit, or opened from event day to change one setting, as left.
  const [savedNow, setSavedNow] = useState(false);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: Settings, run?: MissionRun) => {
    setSavedNow(true);
    return saveSetup(JSON.stringify(next), kindRules(next), run);
  }, [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { room: true, settings: counted > 0 || !!settings, event: !!settings };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage,
      onStage: (id) => { setPageFocus(null); setStage(id as Stage); } };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="engine-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="engine-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the engine room" label="Engine room stages" />
      {stage === "room" && <TalkEngine shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !settings}
        heldOn={held ? heldOn(held.date) : null} stages={nav} onClose={onClose} onNext={() => setStage("settings")} currentGuide={!!currentGuide} onHandled={onHandled} />}
      {stage === "settings" && <TalkSettings key={pageFocus ?? "all"} initial={settings && (savedNow || pageFocus) ? settings : startingSettings()} configured={!!settings}
        save={save} onScene={onScene} onEvent={() => { setPageFocus(null); setStage("event"); }} footer={progress?.(null)} stages={nav} shifts={shifts} handled={handled}
        focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "event" && settings && <TalkEventDay settings={settings} state={state} save={(run) => save(settings, run)} onScene={onScene}
        onPage={(page) => { setPageFocus(page ?? null); setStage("settings"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts}
        onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="engine-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="engine-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the engine room" label="Engine room stages" />
    {stage === "room" && <ByHand shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !settings} onSettings={() => setStage("settings")} />}
    {stage === "settings" && <EngineSettings initial={settings ?? startingSettings()} configured={!!settings} save={save} onScene={onScene} onEvent={() => setStage("event")} footer={progress?.(null)} />}
    {stage === "event" && settings && <EventDay settings={settings} state={state} save={save} onScene={onScene} onSettings={() => setStage("settings")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the engine room ------------------------------------------------------------------------------
// What this mission keeps of its own (brief §3): the answer is not a place here (for most kinds only the right answer
// sits on a part of its own), so the room flags where the arrival reaches the engine, by the part's plain name, and only
// the will-call pair marks its two places (the workflow pipe, the agent tank), where every answer acts.

/** The last pick's time, across remounts: a double click (or one carried onto the next arrival's answers) counts once. */
let lastPickAt = 0;

/** The answers, deaf for a moment after they appear: "Next" sits where an answer lands on the next screen. */
function EngineChoices({ item, pick }: { item: EngineItem; pick: (route: string, label: string) => void }) {
  const since = useRef<number | null>(null);
  useEffect(() => { since.current = performance.now(); }, []);
  const part = partOf(item.kind);
  const choices = answersOf(item).map(({ route, label, place }) => ({ key: route, label, place }));
  return <RoomChoices name={questionOf(item)} choices={choices} flag={{ label: partName(part), at: flagPoint[part] }}
    onPick={(key) => {
      const now = performance.now();
      if (since.current === null || now - since.current < 400 || now - lastPickAt < 400) return;
      lastPickAt = now;
      pick(key, choices.find((choice) => choice.key === key)!.label);
    }} />;
}

const handledOfDone = (done: readonly HandDone<EngineItem>[]): Handled[] => done.map(({ item, route, correct }) => ({ item, route: route as Route, correct }));
const letDown = (done: readonly HandDone<EngineItem>[]) => done.filter(({ item, route }) => pack.consequence(item, route as Route).stake).length;

function TalkEngine({ shifts, onRecorded, onScene, progress, first, heldOn: heldDate, stages, onClose, onNext, currentGuide, onHandled }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; heldOn: string | null; stages: StageNav; onClose: () => void;
  onNext: () => void; currentGuide: boolean; onHandled: (kinds: readonly string[]) => void;
}) {
  // The moves so far, as the room last folded them (TalkHand folds the room before it builds the result).
  const doneRef = useRef<readonly HandDone<EngineItem>[]>([]);
  const sceneOut = useCallback((scene: RoomReaction | null) => { onScene(scene); onHandled(doneRef.current.map(({ item }) => item.kind)); }, [onScene, onHandled]);
  const story = useMemo((): HandStory<EngineItem> => ({
    title: "The engine room",
    open: "Start the engine",
    icon: <Cog size={16} aria-hidden="true" />,
    intro: "Things reach the event agent through the day. For each one, you decide what the agent does. The engine behind shows what happens.",
    returning: heldDate ? `Your settings held event day on ${heldDate}. Things are reaching the engine again; decide what the agent does with each, or replay any stage from the menu.`
      : "Things are reaching the engine again. Same job: decide what the agent does with each.",
    unit: { one: "decision", many: "decisions" },
    conceptOf: (item) => item.kind,
    speaker: (item) => { const who = speakerOf(item); return { name: who.name, role: who.role, portrait: who.portrait, line: sayOf(item) }; },
    box: (item) => {
      const evidence = evidenceOf(item);
      return { kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines: evidence.facts, papersLabel: "More details", papers: evidence.papers };
    },
    question: (item) => questionOf(item),
    inRoom: true,
    custom: ({ item, pick }) => <EngineChoices key={item.id} item={item} pick={pick} />,
    hints: (item) => hintsOf(item),
    // On the day a kind is new, the rule (its exam terms are said on the skill line under the result); after that, one
    // line about this arrival.
    rightRule: (concept, item) => item ? (item.fresh ? plain(ruleOf(item)) : rightLine(item)) : plain(rules[concept as Concept]),
    missNote: (item, concept, route) => missOf(item, route as Route) ?? pack.content.conceptNotes[concept as Concept]?.note,
    why: (_concept, item) => speakerOf(item),
    clue: (concept) => clues[concept as Concept],
    watch: (item) => watchOf(item),
    // What the part's gauge reads after the move, held over it while the result is read.
    resultExtra: (item, route, correct) => {
      const done = doneRef.current;
      const at = done.findIndex((entry) => entry.item.id === item.id);
      const gauges = gaugesOf(handledOfDone(at < 0 ? done : done.slice(0, at + 1)));
      const minutes = correct ? 0 : pack.consequence(item, route as Route).minutes;
      return <>
        <RoomTag key={item.id} label={readingOf(gauges, item)} at={readingPoint[partOf(item.kind)]} />
        {minutes > 0 && <p className={styles.cost}>Morgan&apos;s desk: {minutes} minutes of follow-up</p>}
      </>;
    },
    nextLabel: "Next arrival",
    readings: (done) => { const count = letDown(done); return count ? [{ label: "", value: `${count} let guests down`, bad: true }] : []; },
    scene: ({ done, current, reviewing, base }) => {
      doneRef.current = done;
      const handled = handledOfDone(done);
      return sceneOf({ day: "Today", gauges: gaugesOf(handled), latest: latestOf(handled, base + done.length),
        current: current ? partOf(current.item.kind) : null, reviewing });
    },
    next: "Set the engine",
    skills: skillCopy,
  }), [heldDate]);
  return <TalkHand<EngineItem> pack={anyPack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={sceneOut} progress={progress}
    first={first} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

// ---- Layout A, stage 2: the engine settings, one setting per page ---------------------------------------------------

/** The facts that tell each kind apart, for its example on a settings page (few lines keep the page's choices in view):
 *  will-call's traces are the headline itself, and a policy needs both times (saved, and the index run). */
const telling: Partial<Record<Concept, readonly number[]>> = { restart: [1], "long-session": [1], release: [1], "fixed-willcall": [], "varied-willcall": [], "policy-change": [0, 1], "policy-unindexed": [0, 1] };
/** An example of a kind for a learner who hasn't met it: its arrival as the box shows it by hand, with its telling facts. */
const sampleOf = (kind: Concept) => {
  const evidence = evidenceOf(itemFor(kind, 0));
  const facts = (telling[kind] ?? [0]).map((at) => evidence.facts[at]).filter(Boolean);
  return { kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines: facts, papers: [], concept: kind };
};
const pageNames = Object.fromEntries(settingPages.map(({ id, name }) => [id, name]));
const pageOfId = (id: string) => settingPages.find((page) => page.id === id)!;
/** A run's readings: Morgan's desk and the model bill against event day's limits, guests let down, payments made twice. */
function runLines(steps: readonly DayStep<EngineItem>[]) {
  const doubled = gaugesOf(handledOf(steps)).journal.doubled;
  return [...dayLines(steps, pack.day.limits, staffLabel, "guests let down", dayWords).map((line) => line.value === "1 guests let down" ? { ...line, value: "1 guest let down" } : line),
    ...(doubled ? [{ label: "", value: `${doubled} ${doubled === 1 ? "refund" : "refunds"} paid twice`, bad: true }] : [])];
}
const blame = (settings: Settings) => (step: DayStep<EngineItem>) => blameOf(step, settings);
/** Each miss in its first sentence or so, so a run's list of misses fits the box beside its numbers. */
const shortIssues = <T extends { what: string }>(issues: readonly T[]) => issues.map((issue) => ({ ...issue, what: firstSentence(issue.what) }));

function TalkSettings({ initial, configured, save, onScene, onEvent, footer, stages, shifts, handled, focus, onClose, currentGuide }: {
  initial: Settings; configured: boolean;
  save: (next: Settings, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onEvent: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; handled: ReadonlySet<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const met = useMemo(() => metKinds(shifts, handled), [shifts, handled]);
  const [draft, setDraft] = useSetupDraft<Settings>(pack.id, initial);
  const [ran, setRan] = useState<{ settings: Settings; result: DayResult<EngineItem> } | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  // The old runtime on a normal event, shown once before the first page on a first visit.
  const [opening, setOpening] = useState<DayResult<EngineItem> | null>(null);
  const oldRun = useMemo(() => playSettings(oldSettings, normalEvent()), []);
  const playback = usePlayback(ran?.result.steps ?? null, 650);
  const playedHandled = useMemo(() => handledOf(playback.done), [playback.done]);
  const openingHandled = useMemo(() => opening ? handledOf(opening.steps) : [], [opening]);
  const engine = useMemo((): EngineScene => ran ? { day: "A normal event", gauges: gaugesOf(playedHandled), latest: latestOf(playedHandled, playback.shown), overview: true }
    : opening ? { day: "The old runtime", gauges: gaugesOf(openingHandled), latest: latestOf(openingHandled, 1000 + openingHandled.length), overview: true }
    : { day: "The settings", gauges: gaugesOf([]), latest: null, view: viewing ? pageOfId(viewing).part : null },
  [ran, playedHandled, playback.shown, opening, openingHandled, viewing]);
  useEffect(() => { onScene(sceneOf(engine)); }, [engine, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const onView = useCallback((setting: string) => { setOpening(null); setViewing(setting); }, []);

  function run() {
    const { result, run: savedRun } = workDay<EngineItem>(anyPack, "normal", normalEvent(), (customers, limits) => playSettings(draft, customers, limits),
      (customers, limits) => playSettings(oldSettings, customers, limits));
    save(draft, savedRun);
    setRan({ settings: draft, result });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];

  const pages: PlanSetting[] = settingPages.map((page) => {
    const kinds = page.kinds;
    const common = {
      id: page.id, name: page.name, room: page.room, line: page.line, question: page.question, kinds,
      skill: { code: kit.objectiveOf(kinds[0]), name: kit.tag(kinds[0]).name },
      // A page's hint looks back at the day by hand; for kinds not met yet it gives the rule instead.
      hints: [kinds.some((kind) => met.has(kind)) ? page.hint : page.rule],
      sample: kinds.map(sampleOf),
      today: todayOf(page),
    };
    if (page.fields) return { ...common, options: [], picked: pickedOf(page, draft),
      custom: <Fields>{page.fields.map((field) => <Choices<Route> key={field.kind} label={field.label} value={draft[field.kind]}
        options={field.options.map(({ route, label }) => ({ id: route, label }))} today={oldSettings[field.kind]}
        onChange={(route) => setDraft((before) => ({ ...before, [field.kind]: route }))} />)}</Fields> };
    const current = optionOf(page, draft);
    // A mix saved earlier that no option on the page matches stays visible, so the learner sees what is saved.
    const extra = current ? [] : [{ id: "earlier", label: pageValue(page, draft), detail: "Your earlier setting doesn't match these. Pick one." }];
    return { ...common, options: [...page.options!.map(({ id, label }) => ({ id, label, detail: "" })), ...extra], picked: current?.id ?? "earlier" };
  });

  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The engine settings" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={onView} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: priyanka.name, role: priyanka.role, portrait: priyanka.portrait }}
      words={{ run: "Run a normal event on these settings", rerun: "Run the event again", next: "Go to event day", skip: "Show the whole event",
        today: "The old runtime", room: "In the engine room", change: "Change the settings", old: "Run a normal event on the old runtime", begin: "Set the engine" }}
      opening={configured ? undefined : {
        before: "This is how the old runtime ran last event: every arrival through the agent, as it was. Run a normal event on it and see where it goes wrong.",
        say: `On the old runtime, ${oldRun.correct} of ${oldRun.served} arrivals went the right way. Here's where it went wrong.`,
        lines: runLines(oldRun.steps),
        // One line per page; Priyanka has just named the old runtime, so no line repeats its setting.
        issues: shortIssues(groupIssues(oldRun.steps, pageIds, (step) => ({ ...blameOf(step, oldSettings), because: "" }))),
        onRun: () => setOpening(oldRun),
      }}
      settings={pages}
      onPick={(id, option) => {
        const chosen = pageOfId(id).options?.find((entry) => entry.id === option);
        if (chosen) setDraft((before) => ({ ...before, ...chosen.set }));
      }}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: runLines(playback.done),
        say: !playback.finished ? "The engine runs on your settings. Watch the gauges."
          : wrong.length ? `A normal event: ${ran.result.correct} of ${ran.result.served} went the right way. Each miss below names the setting that sent it.`
          : "Every arrival went the right way. Event day is when it counts: four hours, 500 pickups, a deploy, v13 and two policy changes." } : null}
      issues={ran && playback.finished ? shortIssues(groupIssues(ran.result.steps, pageIds, blame(ran.settings))) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onEvent} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: event day -------------------------------------------------------------------------------------

/** The first sentence of a consequence, for the running line. */
function firstSentence(text: string) {
  // A sentence may end inside a closing quote; a quoted reply alone ("The agent sent “…”") says too little, so a sentence
  // under twelve words takes the next one with it.
  const sentences = text.match(/.*?[.!?][”"’]?(?=\s|$)/g)?.map((sentence) => sentence.trim()) ?? [text];
  let said = "";
  for (const sentence of sentences) {
    said = said ? `${said} ${sentence}` : sentence;
    if (said.split(/\s+/).length >= 12) break;
  }
  return said || text;
}
const budgetNote = "Most of it is the agent doing work only it can do: the pickups that vary and the honest “none left” answers.";

function TalkEventDay({ settings, state, save, onScene, onPage, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  settings: Settings; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onPage: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [day, setDay] = useState<{ result: DayResult<EngineItem>; old: DayResult<EngineItem> } | null>(null);
  const playback = usePlayback(day?.result.steps ?? null, 450);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const handled = useMemo(() => handledOf(playback.done), [playback.done]);
  const gauges = useMemo(() => gaugesOf(handled), [handled]);
  const engine = useMemo((): EngineScene => ({ day: "Event day", gauges, latest: latestOf(handled, playback.shown), overview: true }), [gauges, handled, playback.shown]);
  useEffect(() => { onScene(sceneOf(engine)); }, [engine, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  function start() {
    const { result, old, run } = workDay<EngineItem>(anyPack, "big", eventDay(), (customers, dayLimits) => playSettings(settings, customers, dayLimits),
      (customers, dayLimits) => playSettings(oldSettings, customers, dayLimits));
    pending.current = run;
    setDay({ result, old });
  }
  const latest = playback.done.at(-1);
  const finished = day && playback.finished ? (() => {
    const { result, old } = day;
    const before = gaugesOf(handledOf(old.steps));
    const nearest = closestLimit(result, limits, staffLabel, [], dayWords);
    const closest = nearest.id === "spend" && nearest.share <= 1 ? { ...nearest, text: `${nearest.text} ${budgetNote}` } : nearest;
    return {
      passed: result.passed,
      headline: result.passed && (before.misled || before.journal.doubled)
        ? <>The old runtime told {before.misled} guests there was nothing when there was and paid {before.journal.doubled} refunds twice. Your engine did neither.</>
        : <>Your engine let guests down {result.stake} {result.stake === 1 ? "time" : "times"}; the old runtime, {old.stake}.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} went the right way` }, ...runLines(result.steps)],
      old: `The old runtime on the same day: ${old.served - old.correct} of ${old.served} arrivals wrong, the will-call bill at ×${before.diverter.bill.toFixed(1)}, and ${old.staffMinutes} minutes at Morgan's desk.`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals.map((goal) => ({ ...goal, label: goalText(goal.label) })),
      issues: shortIssues(groupIssues(result.steps, pageIds, blame(settings))),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!day} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Event day" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={pageNames}
      words={{ running: "The doors are open. The engine runs on your settings; nobody is deciding by hand.", skip: "Skip to 16:00", again: "Run event day again",
        goals: "To hold the day", plan: "Your settings", parts: "settings", change: "Change the settings",
        guess: "Before the doors open: which limit will your engine come closest to?", guessNote: "A guess, not a score. Picking one opens the doors." }}
      person={finished ? { ...(finished.passed ? morgan : priyanka), line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: morgan.name, role: morgan.role, portrait: morgan.portrait, line: pack.day.brief }}
      before={day ? null : {
        goals: goalLabels(anyPack).map((goal) => goalLabel(goalText(goal), dayWords)),
        plan: settingPages.map((page) => ({ name: page.name, value: pageShort(page, settings) })),
        note: held ? `Your settings held event day on ${heldOn(held.date)}. Run it again any time you change them.` : undefined,
        guesses: limitGuesses(limits, staffLabel, [], dayWords),
        onGuess: (id) => { setGuess(id); start(); } }}
      running={day && !playback.finished ? { lines: [{ label: "", value: `Hour ${gauges.hour} of 4` }, ...runLines(playback.done)], shown: playback.shown, total: day.result.served,
        latest: latest ? (() => { const item = latest.actions[0].item as EngineItem; return `${item.clock} · ${item.source}: ${firstSentence(latest.actions.at(-1)!.text)}`; })() : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setDay(null); setGuess(null); }} onPlan={onPage} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel): pieces shared by its stages -------------------------------------------------------

/** The room's scene for a list of handled arrivals; memoised so the room only redraws when something changed. */
function useEngineScene(handled: readonly Handled[], day: string, latestId: number, onScene: (scene: RoomReaction | null) => void) {
  const gauges = useMemo(() => gaugesOf(handled), [handled]);
  const latest = useMemo(() => latestOf(handled, latestId), [handled, latestId]);
  const scene = useMemo<EngineScene>(() => ({ day, gauges, latest }), [day, gauges, latest]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  return gauges;
}

function ItemCard({ item }: { item: EngineItem }) {
  const card = pack.card(item);
  const papers = pack.context?.({ items: [item] } as never) ?? [];
  return <article className={styles.card}>
    <p className={styles.source}><span>Arrival</span>{card.heading}</p>
    <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd><Glossed text={value} /></dd></div>)}</dl>
    {card.quote && <p className={styles.quote}><Glossed text={card.quote} /></p>}
    {papers.length > 0 && <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title} data-trusted={paper.trusted || undefined}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>}
  </article>;
}

function Readouts({ gauges }: { gauges: Gauges }) {
  const workers = Object.entries(gauges.workers);
  const { journal, diverter, context, rollout, feed } = gauges;
  const wrongAnswer = feed.answer === "old" || feed.answer === "none";
  return <dl className={styles.readouts} aria-label="The engine's gauges">
    <div data-bad={workers.some(([, reading]) => reading.harm) || undefined}><dt>Worker gauges</dt>
      <dd>{workers.map(([worker, reading]) => <span key={worker} data-bad={reading.harm || undefined}>{worker === "accessibility" ? "access" : worker} {reading.text.toLowerCase()}</span>)}</dd></div>
    <div data-bad={journal.doubled > 0 || undefined}><dt>Journal</dt><dd>{journal.keyed} paid once · {journal.doubled} paid twice</dd></div>
    <div data-bad={diverter.bill > 1.5 || diverter.stuck > 0 || undefined}><dt>Will-call bill</dt><dd>×{diverter.bill.toFixed(1)}{diverter.stuck ? ` · ${diverter.stuck} stuck` : ""}</dd></div>
    <div data-bad={context.overflow || context.saturday === "lost" || undefined}><dt>Context tank</dt><dd>{context.overflow ? "overflowed · wishes lost" : `${Math.round(context.level * 100)}%${context.flask === "held" ? " · wishes in memory" : ""}${context.saturday === "lost" ? " · Saturday's wishes lost" : ""}`}</dd></div>
    <div data-bad={rollout.peak >= 2 || undefined}><dt>Transfers</dt><dd>×{Math.max(rollout.transfers, rollout.peak).toFixed(1)}{rollout.version ? ` · ${rollout.version} ${rollout.flag === "back" ? "switched back" : `${rollout.percent}%`}` : ""}</dd></div>
    <div data-bad={wrongAnswer || undefined}><dt>Policy answer</dt><dd>{feed.doc ? `${feed.answer === "current" ? "current" : feed.answer === "none" ? "no answer on the" : "old"} ${feed.doc}` : "nothing changed yet"}</dd></div>
  </dl>;
}

function StepLine({ step, settings }: { step: DayStep<EngineItem>; settings?: Settings }) {
  const action = step.actions[0];
  const item = action.item as EngineItem;
  const note = step.correct ? null : pack.content.conceptNotes[item.kind];
  const kind = pack.rules.kinds.find(({ id }) => id === item.kind)!;
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{item.clock} · {item.source}</strong> <span className={styles.muted}>→ {valveFor(action.route as Route).label}</span>
    <p><Glossed text={action.text} /></p>
    {note && <details><summary>Why</summary>
      <p><strong>{firstName(item.kind)}: {note.title}.</strong> <Glossed text={note.note} /></p>
      {settings && <p className={styles.settingLine}>Your setting for “{kind.label}”: {settingLabel(item.kind, settings)}</p>}
    </details>}
  </li>;
}

// ---- Older panel, stage 1: by hand ------------------------------------------------------------------------------------

type Placed = Handled & { ticket: number };

function ByHand({ shifts, onRecorded, onScene, progress, first, onSettings }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onSettings: () => void;
}) {
  const hand = useHandDay<EngineItem>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string; who?: string } | null>(null);
  const gauges = useEngineScene(placed, "Today", placed.length, onScene);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && hand.available);

  function start(practice: boolean) {
    hand.start(practice);
    setPlaced([]); setOutcome(null); setSelected(0); setPhase("work");
  }

  function setValve(route: Route) {
    const plan = hand.plan;
    if (!plan || selected === null) return;
    const item = plan.tickets[selected].items[0];
    const result = hand.decide(selected, item, route);
    const next = [...placed, { item, route, correct: result.correct, ticket: selected }];
    setPlaced(next);
    setOutcome({ correct: result.correct, text: result.text, ...(!result.correct && { note: missOf(item, route) ?? pack.content.conceptNotes[item.kind].note, who: firstName(item.kind) }) });
    const done = new Set(next.map(({ ticket }) => ticket));
    const remaining = plan.tickets.map((_, index) => index).filter((index) => !done.has(index));
    setSelected(remaining[0] ?? null);
    if (remaining.length) return;
    hand.finish();
    window.setTimeout(() => setPhase("done"), 900);
  }

  const plan = hand.plan;
  const placedTickets = new Set(placed.map(({ ticket }) => ticket));
  const item = plan && selected !== null ? plan.tickets[selected].items[0] : null;
  const record = hand.record;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!hand.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker person={morgan} styles={styles} text={hand.available ? (first ? "Last event day the agent told 31 guests there was no parking and refunded someone twice. Let's not have another." : "Things are reaching the engine again.") : practiceDayLine("Today’s arrivals are handled.")} />
      <div className={styles.actions}>
        {hand.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Start the engine <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && plan && <>
      {phase === "work" && <div className={styles.arrivals} role="list" aria-label={pack.copy.itemsLabel}>
        {plan.tickets.map((ticket, index) => placedTickets.has(index) ? null
          : <button key={ticket.id} type="button" role="listitem" className={styles.chip} aria-pressed={selected === index} onClick={() => setSelected(index)}>
            <b>{ticket.items[0].clock}</b>{ticket.customer}</button>)}
      </div>}
      {outcome && <p className={styles.outcome} data-correct={outcome.correct}>{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
        <span><Glossed text={outcome.text} />{outcome.note && <><br /><em>{outcome.who}: <Glossed text={outcome.note} /></em></>}</span></p>}
      {phase === "work" && item && <div className={styles.work}>
        <ItemCard item={item} />
        <ActionPrompt>{`${item.clock} · ${item.heading}. What does the agent do?`}</ActionPrompt>
        <div className={styles.valves} role="group" aria-label={pack.copy.routesLabel}>
          {valves.map(({ route, part, label, detail }) => <button key={route} type="button" className={styles.valve} data-part={part} onClick={() => setValve(route)}>
            <small>{partName(part)}</small><strong>{label}</strong><span>{detail}</span>
          </button>)}
        </div>
      </div>}
      <Readouts gauges={gauges} />
    </>}

    {phase === "done" && plan && record && hand.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Went the right way</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{record.counts?.stake ?? 0}</dd></div>
        <div><dt>Morgan’s desk follow-up</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker person={morgan} styles={styles} text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={plan} shifts={hand.saved} record={record} onDone={hand.afterQuestions} noun="today’s arrivals" />)}
      <div className={styles.actions}>
        {hand.firstCounted && <button className="button button-primary" type="button" onClick={onSettings}>Set the engine <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { hand.reset(); setPhase("brief"); setPlaced([]); setOutcome(null); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

// ---- Older panel: a day run on the settings, played onto the gauges ---------------------------------------------------

function useDayScene(steps: readonly DayStep<EngineItem>[] | null, pace: number, day: string, onScene: (scene: RoomReaction | null) => void) {
  const playback = usePlayback(steps, pace);
  const handled = useMemo(() => handledOf(playback.done), [playback.done]);
  const gauges = useEngineScene(handled, day, playback.shown, onScene);
  return { ...playback, gauges };
}

function SettingsSummary({ settings }: { settings: Settings }) {
  return <ul className={styles.settingsSummary} aria-label="Your engine settings">
    {settingPages.map((page) => <li key={page.id}><small>{page.name}</small>{pageValue(page, settings)}</li>)}
  </ul>;
}

// ---- Older panel, stage 2: the engine settings ------------------------------------------------------------------------

function EngineSettings({ initial, configured, save, onScene, onEvent, footer }: {
  initial: Settings;
  /** Whether settings are saved yet. */
  configured: boolean;
  save: (next: Settings, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onEvent: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Settings>(pack.id, initial);
  const [ran, setRan] = useState<Settings | null>(null);
  const [steps, setSteps] = useState<readonly DayStep<EngineItem>[] | null>(null);
  const playback = useDayScene(steps, 650, "A normal event", onScene);
  const briefing = useBriefing("setup", !configured);

  function run() {
    const { result, run: saved } = workDay<EngineItem>(anyPack, "normal", normalEvent(), (customers, limits) => playSettings(draft, customers, limits),
      (customers, limits) => playSettings(oldSettings, customers, limits));
    save(draft, saved);
    setRan(draft);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <ActionPrompt>For each kind of arrival, pick what the engine does on event day.</ActionPrompt>
      <form className={styles.settings} onSubmit={(event) => { event.preventDefault(); run(); }}>
        <p className={styles.settingsTitle}>Engine settings<small>Opens as the old runtime ran. Every valve is on every line.</small></p>
        {/* One unlabelled list rather than grouped under where each arrival enters the engine: those headings would name the
            matching valve's part for most kinds and give the setting away. */}
        <fieldset className={styles.part}>
          <legend>What arrives</legend>
          {pack.rules.kinds.map(({ id, label: kindLabel, detail }) => <label key={id} className={styles.setting}>
            <span><strong>{kindLabel}</strong><small>{detail}</small></span>
            <select value={draft[id]} onChange={(event) => { const route = event.target.value as Route; setDraft((before) => ({ ...before, [id]: route })); }}>
              {valves.map(({ route, part: valvePart, label: valveLabel }) => <option key={route} value={route}>{partName(valvePart)}: {valveLabel}</option>)}
            </select>
          </label>)}
        </fieldset>
        <div className={styles.actions}>
          <button className="button button-primary" type="submit">Run a normal event <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      </form>
      {footer}
    </>}
    {steps && ran && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal event: ${steps.length - wrong.length} of ${steps.length} arrivals went the right way.` : `The engine runs on your settings… ${playback.shown} of ${steps.length}`}</p>
      <Readouts gauges={playback.gauges} />
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole event</button>}
      {playback.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={(step.actions[0].item as EngineItem).id} step={step} settings={ran} />)}</ol>}
        <Speaker person={priyanka} styles={styles} text={wrong.length ? `${wrong.length === 1 ? "One arrival" : `${wrong.length} arrivals`} went the wrong way. Open each to see which setting sent it, change the settings, and run again.` : "Every arrival went the right way. Event day is when it counts: four hours, 500 pickups, a deploy, v13 and two policy changes."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the settings</button>
            : <button className="button button-primary" type="button" onClick={onEvent}>Go to event day <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the settings</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

// ---- Older panel, stage 3: event day ----------------------------------------------------------------------------------

function Compare({ mine, old }: { mine: DayResult<EngineItem>; old: DayResult<EngineItem> }) {
  const rows: [string, (day: DayResult<EngineItem>) => string][] = [
    ["Went the right way", (day) => `${day.correct} of ${day.served}`],
    [pack.copy.stakeLabel, (day) => String(day.stake)],
    ["Morgan’s desk", (day) => `${day.staffMinutes} min`],
    ["Model bill", (day) => formatCents(day.spendCents)],
  ];
  return <table className={styles.compare}>
    <thead><tr><th scope="col">Event day</th><th scope="col">Your engine</th><th scope="col">{pack.day.replacedName}</th></tr></thead>
    <tbody>{rows.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value(mine)}</td><td>{value(old)}</td></tr>)}</tbody>
  </table>;
}

function EventDay({ settings, state, save, onScene, onSettings, footer, onHeld }: {
  settings: Settings;
  state: MissionRulesState;
  save: (next: Settings, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onSettings: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<EngineItem> | null>(null);
  const [before, setBefore] = useState<DayResult<EngineItem> | null>(null);
  const playback = useDayScene(result?.steps ?? null, 450, "Event day", onScene);
  const record = useCallback((run: MissionRun) => save(settings, run), [save, settings]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const held = heldDay(state);
  const limits = pack.day.limits;
  const briefing = useBriefing("bigDay", !held);

  function start() {
    const { result: day, old, run } = workDay<EngineItem>(anyPack, "big", eventDay(), (customers, dayLimits) => playSettings(settings, customers, dayLimits),
      (customers, dayLimits) => playSettings(oldSettings, customers, dayLimits));
    pending.current = run;
    setBefore(old); setResult(day);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker person={morgan} styles={styles} text={pack.day.brief} />
    {held && <p className={styles.note}>Your settings held event day on {heldOn(held.date)}. Run it again any time you change them.</p>}
    <SettingsSummary settings={settings} />
    <p className={styles.kicker}>To hold the day</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goalText(goal)}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open the doors <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onSettings}>Check the settings first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const stake = done.reduce((sum, step) => sum + step.stake, 0);
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Clock</dt><dd>{playback.gauges.clock}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Morgan’s desk</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Model bill</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={stake > 0 || undefined}><dt>Guests let down</dt><dd>{stake}</dd></div>
    </dl>
    <p className={styles.muted}>Arrivals {playback.shown} of {result.served}, hour {playback.gauges.hour} of 4</p>
    <Readouts gauges={playback.gauges} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={(step.actions[0].item as EngineItem).id} step={step} settings={settings} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to 16:00</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals.map((goal) => ({ ...goal, label: goalText(goal.label) }))} styles={styles} />
      {before && <Compare mine={result} old={before} />}
      <Speaker person={result.passed ? morgan : priyanka} styles={styles} text={result.passed ? pack.day.held : pack.day.missed} />
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={(step.actions[0].item as EngineItem).id} step={step} settings={settings} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button>
          : <><button className="button button-primary" type="button" onClick={onSettings}>Change the settings</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
