"use client";

// Busch Stadium's guest services control room as a breaker panel (lib/missions/stadium-breakers.ts; the pack is
// lib/missions/packs/stadium-breakers.ts; the design is research/mission-briefs/stadium-breakers.md).
//   The panel room: a fan's question that failed is parked on the panel. Dev (or Alex, for a decline) says what happened;
//     the box holds what came back (one large line, two facts, the rest under "More details"); one question for every
//     kind, and three answers from one vocabulary of moves, the deployed "try again, then the backup model" always among
//     them. The room marks where an answer acts (the backup sign, the fans' screen, the safety desk), the dial shows what
//     the move cost against the 1.5 calls per question agreed with ticketing, and Dev works the lever.
//   The panel: one page per circuit, starting from the deployed policy, the 529 page with when the breaker opens, the last
//     page the retry budget; a normal Saturday inning plays on the wiring.
//   Doubleheader: a guess, then game two on the wiring with nobody at the panel, beside the deployed policy.
// Layout A on all three stages (components/missions/talk-hand.tsx, plan-layouts.tsx); `?work=panel` keeps the older
// seven-switch panel. The room answers in 3D (lib/scene/breakers-room.ts).
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, RotateCcw, X, Zap } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { AnyPack, DayResult } from "../lib/missions/kit";
import { heldDay } from "../lib/missions/storage";
import type { MissionRun } from "../lib/missions/storage";
import { capacity, circuitName, effect, normalFirstTime, stadiumBreakers as pack } from "../lib/missions/packs/stadium-breakers";
import type { Concept, GuestQuestion, Route, Seen } from "../lib/missions/packs/stadium-breakers";
import {
  answersOf, bigDay, blameOf, breakerIds, breakerOf, budgets, callsFor, circuits, clueOf, deployedPanel, emptyPanel, evidenceOf, leftOf, gameTwo, goalText,
  handTally, hintsOf, kindRules, labelOf, litOf, lookOf, missOf, moveOf, movesFor, normalDay, overloadMoves, pageOrder, pages, panelComplete,
  panelToRules, plateOf, playDoubleheader, playInning, practise, questionFor, questionOf, readSteps as readRun, ruleFor, ruleOf,
  rulesToPanel, saturday, sayOf, settingLabel, speakerOf, switchLabel, termOf, thresholds, viewOf, watchOf,
} from "../lib/missions/stadium-breakers";
import type { BreakerId, BudgetSetting, Panel, PanelResult, PanelStep, ThresholdSetting, View } from "../lib/missions/stadium-breakers";
import { breakerPoint, safetyPoint, screenPoint, signPoint } from "../lib/scene/breakers-room";
import type { BreakersScene } from "../lib/scene/breakers-room";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { Choices, Fields, TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSetting } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import { closestLimit, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import { GlossaryScope, Glossed } from "./glossary/peek";
import styles from "./breaker-panel-desk.module.css";

type Stage = "room" | "panel" | "doubleheader";
const anyPack = pack as unknown as AnyPack;
const panelKey = "certcity.shift.v1.stadium-breakers-panel";
const tabs: readonly (readonly [Stage, string, string])[] = [
  ["room", "The panel room", "Open"], ["panel", "The panel", "After your first day"], ["doubleheader", "Doubleheader", "After you wire the panel"],
];
const alex = pack.people.brief;
const dev = pack.people.setup;
const firstName = (name: string) => name.split(" ")[0];
// CCDV-P has one guide (v1.0) and no December revision, so its codes need no crosswalk (brief §1).
const plain = (rule: string | undefined) => rule?.replace(/\s*\(Exam terms?:[^)]*\)$/, "");
const plainRule = (concept: string) => plain(ruleOf(concept));
const skillCopy = { practise, rule: plainRule };

// ---- What the room shows --------------------------------------------------------------------------------------------

/** A move as its breaker's plate says it (short, so it fits two lines on a 256-pixel plate). */
const movePlate: Record<ReturnType<typeof moveOf>, string> = {
  wait: "WAIT THE TIME IT NAMES", retry: "TRY AGAIN, THEN BACKUP", breaker: "NEW QUESTIONS TO BACKUP", busy: "BUSY REPLY",
  shrink: "SHRINK THE PHOTO", backup: "BACKUP ONCE", raise: "ROOM FOR MORE", compact: "SUMMARIZE, THEN SEND", safety: "SAFETY DESK",
};
const budgetPlate: Record<BudgetSetting, string> = { ratio: "HALF A CALL, THEN BUSY", "per-question": "4 RETRIES EACH", none: "NO CAP", wait: "HOLD, THEN SEND ONCE" };
const sawLabel: Record<Seen, string> = { answer: "answered", busy: "busy reply", safety: "safety desk", cut: "cut off", error: "error page", left: "left without an answer" };
const kindOfBreaker = (id: BreakerId): Concept => id === "budget" ? "budget-spent" : circuits.find((circuit) => circuit.id === id)!.kinds.at(-1)!;

/** What a breaker's plate reads on a wiring. */
function wiredPlate(panel: Panel, id: BreakerId): string | null {
  if (id === "budget") return panel.budget ? budgetPlate[panel.budget] : null;
  const route = panel.switches[id];
  if (!route) return null;
  if (id === "529" && route === "breaker") return panel.breaker ? `BACKUP AFTER ${panel.breaker} IN A ROW` : movePlate.breaker;
  return movePlate[moveOf(kindOfBreaker(id), route)];
}
const thrownPlateOf = (question: GuestQuestion, route: Route) => movePlate[moveOf(lookOf(question), route)];

type Lamps = Partial<Record<BreakerId, "ok" | "bad">>;
type DayStepOf = DayResult<GuestQuestion>["steps"][number];
type Extras = Pick<BreakersScene, "backup" | "safety" | "reviewing" | "view" | "handsOff">;
function roomOf(panel: Panel, thrown: Partial<Record<BreakerId, string>>, lamps: Lamps, tally: { calls: number; questions: number; seen: Record<Seen, number>; ticketing: boolean },
  last: BreakersScene["last"], title: string, lit: BreakerId | null, extras: Extras): RoomReaction {
  const breakers: BreakersScene = {
    breakers: breakerIds.map((id) => ({ id, plate: plateOf(id), handling: thrown[id] ?? wiredPlate(panel, id), lamp: lamps[id] ?? "off" })),
    calls: tally.calls, questions: tally.questions, seen: tally.seen, last, ticketing: tally.ticketing, title, lit, ...extras,
  };
  return { waiting: 0, callbacks: 0, event: null, frame: true, breakers };
}
const noneSeen = (): Record<Seen, number> => ({ answer: 0, busy: 0, safety: 0, cut: 0, error: 0, left: 0 });

/** A day on the wiring as the room shows it after some of its steps: lamps, the dial, the scoreboard, the backup sign. */
function runRoom(panel: Panel, steps: readonly PanelStep[], plan: typeof saturday, title: string, handsOff: boolean): RoomReaction {
  const read = readRun(steps, plan);
  const last = steps.at(-1);
  return roomOf(panel, {}, read.lamps, read, last ? { token: steps.length, breaker: last.breaker, id: last.customer.item.id, correct: last.correct, saw: last.saw } : null,
    title, null, { backup: read.open, safety: read.seen.safety, handsOff });
}

// ---- The desk -------------------------------------------------------------------------------------------------------

function readPanel(raw: string | null): Panel | null {
  if (!raw) return null;
  try { return rulesToPanel(JSON.parse(raw)); } catch { return null; }
}

export function BreakerPanelDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, panelKey);
  const wired = useMemo(() => readPanel(setup), [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const configured = !!wired && panelComplete(wired);
  const held = heldDay(state);
  const [stage, setStage] = useStage(!!state && !!shifts, counted, configured, !!held, ["room", "panel", "doubleheader"] as const);
  // The page game two sent you back to change, so the panel opens on it (that page alone, with game two one tap away).
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  // The learner's last guess before game two, so "Play game two again" from a rewired page starts the game at once.
  const [lastGuess, setLastGuess] = useState<string | null>(null);
  const [replay, setReplay] = useState(false);
  // Kinds handled by hand this visit, before any record holds them, so the panel doesn't call them unmet.
  const [handled, setHandled] = useState<ReadonlySet<string>>(new Set());
  const onHandled = useCallback((kinds: readonly string[]) => setHandled((before) => kinds.every((kind) => before.has(kind)) ? before : new Set([...before, ...kinds])), []);
  useEffect(() => () => onScene(null), [onScene]);
  // Whether the panel has been saved this visit: a panel wired on an earlier visit opens on the old policy (a replay is
  // wired again), one wired this visit opens as the learner left it.
  const [wiredNow, setWiredNow] = useState(false);
  const save = useCallback((panel: Panel, run?: MissionRun) => {
    setWiredNow(true);
    return saveSetup(JSON.stringify(panelToRules(panel)), kindRules(panel), run);
  }, [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { room: true, panel: counted > 0 || configured, doubleheader: configured };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage,
      onStage: (id) => { setPageFocus(null); setReplay(false); setStage(id as Stage); } };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="breakers-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="breakers-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the breaker panel" label="Breaker panel stages" />
      {stage === "room" && <TalkPanelRoom shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured}
        base={wired ?? deployedPanel} stages={nav} onClose={onClose} onNext={() => setStage("panel")} currentGuide={!!currentGuide} onHandled={onHandled} />}
      {stage === "panel" && <TalkWiring key={pageFocus ?? "all"} initial={wired ?? emptyPanel()} configured={configured} replay={configured && !wiredNow} save={save} onScene={onScene}
        onBigDay={() => { setPageFocus(null); setStage("doubleheader"); }} footer={progress?.(null)} stages={nav} shifts={shifts} handled={handled} focus={pageFocus}
        onReplay={() => { setPageFocus(null); setReplay(!!lastGuess); setStage("doubleheader"); }} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "doubleheader" && wired && <TalkDoubleheader panel={wired} held={held} record={(run) => save(wired, run)} onScene={onScene}
        onPage={(page) => { setPageFocus(page ?? null); setReplay(false); setStage("panel"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts}
        onClose={onClose} currentGuide={!!currentGuide} autoGuess={replay ? lastGuess : null} onGuess={setLastGuess} onStarted={() => setReplay(false)} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="breakers-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="breakers-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the breaker panel" label="Breaker panel stages" />
    {stage === "room" && <PanelRoom shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured}
      base={wired ?? deployedPanel} onWire={() => setStage("panel")} />}
    {stage === "panel" && <Wiring initial={wired ?? deployedPanel} configured={configured} save={save} onScene={onScene} onBigDay={() => setStage("doubleheader")} footer={progress?.(null)} />}
    {stage === "doubleheader" && wired && <Doubleheader panel={wired} held={held} record={(run) => save(wired, run)} onScene={onScene}
      onRewire={() => setStage("panel")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the panel room -------------------------------------------------------------------------------
// What this mission keeps of its own (brief §3): one vocabulary of moves, with the deployed "try again, then the backup
// model" offered on every item (right on a 500 and a single 529), and every move's cost in calls said under it and shown
// on the dial. The answers are not places, so they live in the box; the room marks the three that act somewhere else
// (the backup sign, the fans' screen, the safety desk) and the breaker the question came in on.

/** Where an answer acts in the room, when it's somewhere other than the panel itself. */
function placeOf(question: GuestQuestion, route: Route) {
  switch (moveOf(lookOf(question), route)) {
    case "breaker": case "backup": return { name: "Backup sign", at: signPoint, side: "up" as const, lift: 26 };
    case "busy": return { name: "Fans' screen", at: screenPoint, side: "up" as const, lift: 40 };
    case "safety": return { name: "Safety desk", at: safetyPoint, side: "up" as const, lift: 40 };
    default: return undefined;
  }
}
const breakerIndex = (id: BreakerId) => breakerIds.indexOf(id);

function TalkPanelRoom({ shifts, onRecorded, onScene, progress, first, base, stages, onClose, onNext, currentGuide, onHandled }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean;
  /** The panel as it's wired now (the deployed policy until you wire your own): the plates not thrown today. */
  base: Panel; stages: StageNav; onClose: () => void; onNext: () => void; currentGuide: boolean; onHandled: (kinds: readonly string[]) => void;
}) {
  // The moves so far, as the room last folded them; passed up once the room has them (an effect in TalkHand).
  const doneRef = useRef<readonly HandDone<GuestQuestion>[]>([]);
  const sceneOut = useCallback((scene: RoomReaction | null) => { onScene(scene); onHandled(doneRef.current.map(({ item }) => item.kind)); }, [onScene, onHandled]);
  // The moves made today before this question (TalkHand folds the room before it builds the box, so doneRef is current).
  const before = (question: GuestQuestion) => {
    const done = doneRef.current;
    const at = done.findIndex(({ item }) => item.id === question.id);
    return at < 0 ? done : done.slice(0, at);
  };
  // Extra calls your moves spent today before this question: the count of extra calls left runs down with them.
  const spentBefore = (question: GuestQuestion) => before(question).reduce((sum, { item, route }) => sum + effect(item, route as Route).extra, 0);
  const story = useMemo((): HandStory<GuestQuestion> => ({
    title: "The panel room",
    open: "Open the panel",
    icon: <Zap size={16} aria-hidden="true" />,
    intro: "When a fan's question fails, it lands on this panel, and you decide what happens next. Budget: 1.5 model calls per fan question, on average.",
    returning: "Questions are failing again. Same job: decide what each one gets, inside our budget.",
    unit: { one: "failed question", many: "failed questions" },
    conceptOf: (question) => question.kind,
    speaker: (question, ticket) => { const who = speakerOf(question); return { name: who.name, role: who.role, portrait: who.portrait, line: sayOf(question, ticket.customer) }; },
    box: (question, ticket) => {
      const evidence = evidenceOf(question, ticket.customer, spentBefore(question), before(question).length === 0);
      const left = Math.max(0, leftOf(question, spentBefore(question)));
      return { body: <strong>{left} extra calls left this inning{question.retryAfter ? " · Retry delay " + question.retryAfter + " s" : ""}</strong>, kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines: evidence.lines, papersLabel: "More details", papers: evidence.papers };
    },
    question: (question, ticket) => questionOf(question, ticket.customer),
    inRoom: true,
    custom: ({ item, ticket, pick }) => {
      const choices = answersOf(item).map(({ route, label, detail }) => {
        const calls = effect(item, route as Route).extra;
        return { key: route, label, detail: [detail, calls ? `+${calls} extra call${calls === 1 ? "" : "s"}` : "No extra calls"].filter(Boolean).join(" · "), place: placeOf(item, route) };
      });
      return <RoomChoices key={item.id} name={questionOf(item, ticket.customer)} choices={choices}
        flag={{ label: "Came in here", at: breakerPoint(breakerIndex(litOf(item)), .42) }}
        onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />;
    },
    hints: (question) => hintsOf(question),
    // The skill line under the result names the right move's exam term ("here: …"), so the rule drops its own
    // "(Exam terms: …)", and only a miss adds the exam's name for the move that was picked.
    rightRule: (concept, question) => question ? plain(ruleFor(question)) : plainRule(concept),
    missNote: (question, concept, route) => missOf(question, route, spentBefore(question)) ?? pack.content.conceptNotes[concept as Concept]?.note,
    why: (_concept, question) => speakerOf(question),
    clue: clueOf,
    watch: (question, route) => watchOf(question, route),
    resultExtra: (question, route, correct) => correct ? null
      : <p className={styles.term}><Glossed text={`Your pick, in exam terms: ${termOf(lookOf(question), route as Route)}.`} /></p>,
    nextLabel: "Next question",
    readings: (done) => {
      if (!done.length) return [];
      const tally = handTally(done);
      return [{ label: "questions today", value: `${tally.questions} (${tally.failed} failed)` },
        { label: "calls per question", value: tally.ratio.toFixed(2), of: String(capacity), bad: tally.ratio > capacity + 1e-9 }];
    },
    scene: ({ done, current, reviewing, base: token }) => {
      doneRef.current = done;
      return handRoom(base, done, current?.item ?? null, reviewing, token);
    },
    next: "Wire the panel",
    skills: skillCopy,
  }), [base]);
  return <TalkHand<GuestQuestion> pack={anyPack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={sceneOut} progress={progress}
    first={first} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

/** The room by hand: the plates thrown today over the wiring's, the lamps, the dial (each failed question stands for three
 *  asked, two answered first time), the scoreboard, the backup sign while a breaker move's result is read, the safety desk. */
function handRoom(base: Panel, done: readonly HandDone<GuestQuestion>[], current: GuestQuestion | null, reviewing: boolean, token: number): RoomReaction {
  const thrown: Partial<Record<BreakerId, string>> = {};
  const lamps: Lamps = {};
  const seen = noneSeen();
  let ticketing = false;
  for (const { item, route, correct } of done) {
    const id = breakerOf(item);
    thrown[id] = thrownPlateOf(item, route as Route);
    lamps[id] = correct ? "ok" : "bad";
    const result = effect(item, route as Route);
    seen[result.saw] += 1;
    ticketing ||= !!result.ticketing;
  }
  const tally = handTally(done);
  seen.answer += 2 * tally.failed;
  const latest = done.at(-1);
  const view: View | null = reviewing && latest ? viewOf(latest.item, latest.route) : null;
  // A breaker tripped over one failure stays tripped: fans get the smaller model until it's closed by hand.
  const tripped = done.some(({ item, route, correct }) => !correct && route === "breaker" && moveOf(lookOf(item), "breaker") === "breaker");
  return roomOf(base, thrown, lamps, { calls: tally.calls, questions: tally.questions, seen, ticketing: ticketing || tally.ratio > capacity + 1e-9 },
    latest ? { token: token + done.length, breaker: breakerOf(latest.item), id: latest.item.id, correct: latest.correct, saw: effect(latest.item, latest.route as Route).saw } : null,
    "TODAY · BY HAND", current && !reviewing ? litOf(current) : null,
    { backup: tripped || view === "sign", safety: seen.safety, reviewing, view });
}

// ---- Layout A, stage 2: the panel, one page per circuit ---------------------------------------------------------------

const someFans = ["Maria Lopez", "Jamal Carter", "Erin Walsh"];
/** An example for a page whose kind hasn't been met: that kind's question as the box shows it by hand (one fact). */
function sampleOf(kind: Concept, at: number) {
  const evidence = evidenceOf(questionFor(kind, 0), someFans[at % someFans.length]);
  return { kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines: evidence.lines.slice(0, 2), papers: [], concept: kind };
}
const pageNames = Object.fromEntries(pages.map(({ id, name }) => [id, name]));

const numberWords = ["No", "One", "Two", "Three", "Four", "Five", "Six"];
/** A failed question on the old policy in one line, for the opening's list (the whole story is told by hand). */
function briefStep(step: PanelStep): PanelStep {
  const question = step.customer.item;
  const extra = step.calls - 1;
  const calls = `${numberWords[extra] ?? extra} extra ${extra === 1 ? "call" : "calls"}`;
  const text = question.kind === "budget-spent" ? "Up to four more tries with none left: ticketing's part of the budget paid."
    : question.kind === "declined" && step.saw === "answer" ? `${calls}, then the backup model answered. The safety desk never saw it.`
    : step.saw === "answer" ? `${calls} before it was answered, past our part of the budget.`
    : step.saw === "cut" ? `${calls}, and the fan still got half an answer.`
    : step.saw === "error" ? `${calls}, and the fan saw an error page.`
    : null;
  if (!text) return step;
  const last = step.actions.at(-1)!;
  return { ...step, actions: [...step.actions.slice(0, -1), { ...last, text }] };
}

function TalkWiring({ initial, configured, replay: replaying, save, onScene, onBigDay, onReplay, footer, stages, shifts, handled, focus, onClose, currentGuide }: {
  initial: Panel; configured: boolean;
  /** A panel wired on an earlier visit: the pages open on the old policy, the learner's last wiring marked on each. */
  replay: boolean;
  save: (panel: Panel, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onBigDay: () => void;
  /** Back to game two with this wiring (a page opened from game two's results). */
  onReplay: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; handled: ReadonlySet<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  // Opened from game two on one page: that page alone, and the way on is game two again ("See every page" shows the rest,
  // keeping what was just changed).
  const [whole, setWhole] = useState(false);
  const only = !!focus && configured && !whole;
  const met = useMemo(() => metKinds(shifts, handled), [shifts, handled]);
  const [draft, setDraft] = useSetupDraft<Panel>(pack.id, initial);
  const [ran, setRan] = useState<{ panel: Panel; result: PanelResult } | null>(null);
  const [viewing, setViewing] = useState<BreakerId | null>(null);
  // The deployed policy on a normal inning, shown once before the first page on a first visit.
  const [opening, setOpening] = useState<PanelResult | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 650);
  const done = playback.done as unknown as readonly PanelStep[];
  const room = useMemo(() => ran ? runRoom(ran.panel, done, saturday, "SATURDAY · FIRST INNING", true)
    : opening ? runRoom(deployedPanel, opening.steps, saturday, "THE OLD POLICY · SATURDAY", true)
    : roomOf(draft, {}, {}, { calls: 0, questions: 0, seen: noneSeen(), ticketing: false }, null, "THE PANEL", viewing, {}),
  [ran, done, opening, draft, viewing]);
  useEffect(() => { onScene(room); }, [room, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const onView = useCallback((setting: string) => { setOpening(null); setViewing(setting as BreakerId); }, []);
  const deployedRun = useMemo(() => playInning(deployedPanel), []);

  function run() {
    if (!panelComplete(draft)) return;
    const { result, run: savedRun } = workDay<GuestQuestion>(anyPack, "normal", normalDay(), () => playInning(draft) as unknown as DayResult<GuestQuestion>,
      () => playInning(deployedPanel) as unknown as DayResult<GuestQuestion>);
    save(draft, savedRun);
    setRan({ panel: draft, result: result as unknown as PanelResult });
  }
  const linesOf = (result: PanelResult, steps: readonly PanelStep[]) => {
    const read = readRun(steps, saturday);
    const ratio = read.questions ? read.calls / read.questions : 0;
    return [{ label: "calls per question", value: ratio.toFixed(2), of: String(capacity), bad: ratio > capacity + 1e-9 },
      ...(read.seen.error ? [{ label: "", value: `${read.seen.error} error ${read.seen.error === 1 ? "page" : "pages"}`, bad: true }] : []),
      ...(read.seen.cut ? [{ label: "", value: `${read.seen.cut} cut off`, bad: true }] : [])];
  };
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const blame = (panel: Panel) => (step: DayStepOf) => blameOf(step as PanelStep, panel);

  const settings: PlanSetting[] = pages.map((page, at) => {
    const kinds = page.kinds;
    const skill = { code: kit.objectiveOf(kinds[0]), name: kit.tag(kinds[0]).name };
    const hints = [kinds.some((kind) => met.has(kind)) ? page.hint : page.rule];
    const sample = kinds.map((kind, index) => sampleOf(kind, at + index));
    const common = { id: page.id, name: page.name, room: page.room, line: page.line, question: page.question, skill, hints, sample, kinds };
    if (page.id === "budget") return { ...common, options: page.options, picked: draft.budget ?? "", today: deployedPanel.budget ?? undefined };
    if (page.id === "529") {
      const move = draft.switches["529"];
      // The page's setting as one word, so the page list marks it changed from the old policy's: "retry", "breaker-3".
      const picked = !move ? "" : move !== "breaker" ? move : draft.breaker ? `breaker-${draft.breaker}` : "";
      return { ...common, options: [], picked, today: deployedPanel.switches["529"] ?? undefined,
        custom: <Fields>
          <Choices label="Each 529" value={(move ?? "") as Route} options={overloadMoves.map(({ id, label, detail }) => ({ id: id as Route, label, detail }))}
            today={deployedPanel.switches["529"] ?? undefined} onChange={(route) => setDraft((before) => ({ ...before, switches: { ...before.switches, "529": route } }))} />
          {move === "breaker" && <Choices label="A streak is" value={(draft.breaker ?? "") as ThresholdSetting} options={thresholds}
            onChange={(breaker) => setDraft((before) => ({ ...before, breaker }))} />}
        </Fields> };
    }
    const id = page.id as Exclude<BreakerId, "budget">;
    return { ...common, options: page.options, picked: draft.switches[id] ?? "", today: deployedPanel.switches[id] ?? undefined };
  });
  const shown = only ? settings.filter(({ id }) => id === focus) : settings;
  function replay() {
    if (!panelComplete(draft)) return;
    save(draft);
    onReplay();
  }

  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan key={only ? "only" : "all"} title="The panel" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={onView} met={met}
      start={replaying ? "old" : undefined} onAllPages={only ? () => setWhole(true) : undefined}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: dev.name, role: dev.role, portrait: dev.portrait }}
      words={{ run: only ? "Play game two again" : "Wire the panel and play a normal inning", rerun: "Play the inning again", next: "Go to the doubleheader", skip: "Show the whole inning",
        today: "The old policy", room: "On the panel", change: "Rewire", old: "Play Saturday on the old policy", begin: "Wire the panel" }}
      opening={configured ? undefined : {
        before: "This is how the panel ran on Saturday: every failure tried again, then the backup model. Play the first inning on it and see where it goes wrong.",
        say: `Trying every failure again cost ${deployedRun.calls} calls for ${deployedRun.questions} questions. Here's where it went wrong.`,
        lines: linesOf(deployedRun, deployedRun.steps),
        // One line per circuit; Dev has just named the old policy, so no line repeats it.
        issues: groupIssues(deployedRun.steps.map(briefStep), pageOrder, (step) => ({ ...blameOf(step as PanelStep, deployedPanel), because: "" })),
        onRun: () => setOpening(deployedRun),
      }}
      settings={shown}
      onPick={(id, option) => setDraft((before) => id === "budget" ? { ...before, budget: option as BudgetSetting }
        : { ...before, switches: { ...before.switches, [id]: option as Route } })}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: linesOf(ran.result, done),
        say: !playback.finished ? "Nobody touches the panel now. Watch the needle as each failed question goes through."
          : wrong.length ? `A normal inning: ${ran.result.correct} of ${ran.result.served} failed questions handled right. Each one that went wrong names the circuit to rewire.`
          : "Every failed question got what it needed, and the last 500 got the busy reply once the inning's extra calls were spent. Sunday's doubleheader is when it counts." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, pageOrder, blame(ran.panel)) : []}
      onRun={only ? replay : run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onBigDay} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: the doubleheader ------------------------------------------------------------------------------

const safetyStaff = "Safety desk and follow-up";
const dayWords: DayWords = { period: "for game two", spend: false, harm: "Error pages fans see" };
const callLimit = Math.floor(capacity * 34);
const before = "Sunday, game two. Sonnet's requests have been coming back overloaded since the end of game one, and the seventh-inning stretch brings twenty questions in two minutes. Nobody will touch the panel.";

function TalkDoubleheader({ panel, held, record, onScene, onPage, footer, onHeld, stages, shifts, onClose, currentGuide, autoGuess, onGuess, onStarted }: {
  panel: Panel; held: MissionRun | null; record: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onPage: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
  /** Back from rewiring one page: game two starts at once on the guess made before. */
  autoGuess: string | null; onGuess: (guess: string) => void; onStarted: () => void;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [game, setGame] = useState<{ result: PanelResult; old: PanelResult } | null>(null);
  const playback = usePlayback(game?.result.steps ?? null, 450);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const done = playback.done as unknown as readonly PanelStep[];
  const room = useMemo(() => game ? runRoom(panel, done, gameTwo, "DOUBLEHEADER · GAME TWO", true)
    : roomOf(panel, {}, {}, { calls: 0, questions: 0, seen: noneSeen(), ticketing: false }, null, "DOUBLEHEADER · GAME TWO", null, {}), [game, panel, done]);
  useEffect(() => { onScene(room); }, [room, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const total = gameTwo.entries.length;
  const asked = Object.values(gameTwo.windows).reduce((sum, { asked: count }) => sum + count, 0);
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!autoGuess || autoStarted.current) return;
    autoStarted.current = true;
    setGuess(autoGuess);
    start();
    onStarted();
    // Once, on arrival from a rewired page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function start() {
    const { result, old, run } = workDay<GuestQuestion>(anyPack, "big", bigDay(), () => playDoubleheader(panel) as unknown as DayResult<GuestQuestion>,
      () => playDoubleheader(deployedPanel) as unknown as DayResult<GuestQuestion>);
    pending.current = run;
    setGame({ result: result as unknown as PanelResult, old: old as unknown as PanelResult });
  }
  const read = readRun(done, gameTwo);
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const latest = done.at(-1);
  const runLines = (calls: number, minutes: number, errors: number, extra?: { spent: number; allowance: number }) => [
    { label: "calls", value: String(calls), of: String(callLimit), bad: calls > callLimit },
    ...(extra ? [{ label: "extra calls this inning", value: String(extra.spent), of: String(extra.allowance), bad: extra.spent > extra.allowance }] : []),
    { label: "safety desk and follow-up", value: String(minutes), of: `${limits.staffMinutes} min`, bad: minutes > limits.staffMinutes },
    ...(errors ? [{ label: "", value: `${errors} error ${errors === 1 ? "page" : "pages"}`, bad: true }] : []),
  ];
  const latestLine = (step: PanelStep) => {
    const question = step.customer.item;
    const who = firstName(step.customer.name);
    const what = question.alreadyOpen ? "started on the backup model" : labelOf(question.kind, step.route);
    return `${step.at} · ${who}: ${what} → ${sawLabel[step.saw]}${step.closed ? " · Sonnet answered the probe; breaker closed" : ""}`;
  };
  const finished = game && playback.finished ? (() => {
    const { result, old } = game;
    const nearest = closestLimit(result as unknown as DayResult<GuestQuestion>, limits, safetyStaff,
      [{ id: "calls", share: result.calls / callLimit, text: `Model calls came closest: ${result.calls} of ${callLimit}.` }], dayWords);
    // Past its limit, the nearest one "went furthest over", not "came closest".
    const closest = nearest.share > 1 ? { ...nearest, text: nearest.text.replace(/came closest( to its limit)?/, "went furthest over its limit") } : nearest;
    return {
      passed: result.passed,
      headline: <>The old policy made {old.calls} calls in game two, {(old.calls / result.questions).toFixed(1)} per question, and cut {old.seen.cut} answers off. Yours made {result.calls}, inside the budget.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} handled right` }, ...runLines(result.calls, result.staffMinutes, result.seen.error)],
      old: `The old policy on the same game: ${old.served - old.correct} of ${old.served} failed questions handled wrong, ${old.seen.error} error ${old.seen.error === 1 ? "page" : "pages"}, ${old.staffMinutes} minutes of staff follow-up.`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, pageOrder, (step) => blameOf(step as PanelStep, panel)),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!game} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Doubleheader" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={pageNames}
      words={{ running: "Game two is on. The panel runs on your wiring; Dev's hands are off it.", skip: "Skip to the last out", again: "Play game two again",
        goals: "To hold game two", plan: "Your panel", parts: "circuits", change: "Rewire",
        guess: "Before game two: which limit will your panel come closest to?", guessNote: "A guess, not a score. Picking one starts the game." }}
      person={finished ? { name: alex.name, role: alex.role, portrait: alex.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: alex.name, role: alex.role, portrait: alex.portrait, line: before }}
      before={game ? null : {
        goals: [goalText.right, goalText.stake, goalText.staff(limits.staffMinutes), goalText.calls(34)],
        plan: pages.map(({ id, name }) => ({ name, value: settingLabel(panel, id) ?? "Not wired" })),
        note: held ? `Your panel held game two on ${heldOn(held.date)}. Play it again any time you rewire.` : undefined,
        guesses: limitGuesses(limits, safetyStaff, [{ id: "calls", label: "Model calls", detail: `${callLimit} for 34 questions (1.5 each)` }], dayWords),
        onGuess: (id) => { setGuess(id); onGuess(id); start(); } }}
      running={game && !playback.finished ? { lines: [{ label: "failed questions,", value: `${asked} asked` },
        ...runLines(read.calls, staff, read.seen.error, latest ? { spent: latest.spent + latest.calls - 1, allowance: latest.allowance } : undefined)],
        shown: playback.shown, total, latest: latest ? latestLine(latest) : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setGame(null); setGuess(null); }} onPlan={onPage} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel) ----------------------------------------------------------------------------------

const routePlate: Record<Route, string> = {
  wait: "WAIT FOR RETRY-AFTER", retry: "RETRY, THEN BACKUP MODEL", raise: "RAISE MAX_TOKENS", compact: "MAKE IT SMALLER",
  safety: "SAFETY DESK ONCE", breaker: "TO THE BACKUP MODEL", busy: "BUSY REPLY",
};
const oldBudgetPlate: Record<BudgetSetting, string> = { none: "NO CAP", "per-question": "4 RETRIES EACH", ratio: "HALF, THEN BUSY REPLY", wait: "HOLD, THEN SEND ONCE" };

function handlingOf(panel: Panel, id: BreakerId): string | null {
  if (id === "budget") return panel.budget ? oldBudgetPlate[panel.budget] : null;
  const route = panel.switches[id];
  if (!route) return null;
  if (route === "breaker") return panel.breaker ? `TRIP AFTER ${panel.breaker} IN A ROW` : routePlate.breaker;
  return routePlate[route];
}
/** What a switch thrown by hand reads on its breaker's plate. */
const thrownPlate = (question: GuestQuestion, route: Route) =>
  question.kind === "budget-spent" && route === "retry" ? "RETRY ANYWAY" : question.kind === "budget-spent" && route === "wait" ? "HOLD, THEN SEND" : routePlate[route];

type Tally = { calls: number; questions: number; seen: Record<Seen, number>; ticketing: boolean };
const emptySeen = noneSeen;

function sceneOf(panel: Panel, thrown: Partial<Record<BreakerId, string>>, lamps: Lamps, tally: Tally, last: BreakersScene["last"], title: string, lit: BreakerId | null = null): RoomReaction {
  const breakers: BreakersScene = {
    breakers: breakerIds.map((id) => ({ id, plate: plateOf(id), handling: thrown[id] ?? handlingOf(panel, id), lamp: lamps[id] ?? "off" })),
    calls: tally.calls, questions: tally.questions, seen: tally.seen, last, ticketing: tally.ticketing, title, lit,
  };
  return { waiting: 0, callbacks: 0, event: null, frame: true, breakers };
}

/** The meter, the scoreboard and the lamps after a run of steps on the panel. */
function readSteps(steps: readonly PanelStep[], firstTime: number) {
  const seen = emptySeen();
  seen.answer = firstTime;
  let calls = firstTime;
  let ticketing = false;
  const lamps: Lamps = {};
  for (const step of steps) {
    seen[step.saw] += 1;
    calls += step.calls;
    ticketing ||= callsFor(step.customer.item, step.route).ticketing;
    lamps[step.breaker] = step.correct ? "ok" : "bad";
  }
  const questions = steps.length + firstTime;
  const last = steps.at(-1);
  return {
    tally: { calls, questions, seen, ticketing: ticketing || calls > capacity * questions + 1e-9 },
    lamps,
    last: last ? { token: steps.length, breaker: last.breaker, id: last.customer.item.id, correct: last.correct, saw: last.saw } : null,
  };
}

function Meter({ calls, questions }: { calls: number; questions: number }) {
  const ratio = questions ? calls / questions : 0;
  const over = ratio > capacity + 1e-9;
  return <div className={styles.meter} data-over={over || undefined} aria-label={`${calls} model calls for ${questions} questions; the budget is ${capacity} per question`}>
    <span className={styles.meterLabel}><Zap size={13} aria-hidden="true" /> Calls per question</span>
    <span className={styles.meterTrack}><span className={styles.meterFill} style={{ width: `${Math.min(100, (ratio / 3) * 100)}%` }} /><span className={styles.meterLine} style={{ left: `${(capacity / 3) * 100}%` }} /></span>
    <strong>{questions ? ratio.toFixed(2) : "–"}</strong>
    <small>{calls} calls · {questions} questions · red line {capacity}</small>
  </div>;
}

// ---- Stage 1: the panel room, by hand -------------------------------------------------------------------------------

type HandResult = { question: GuestQuestion; customer: string; route: Route; breaker: BreakerId; correct: boolean; text: string; note?: string; calls: number; saw: Seen; ticketing: boolean };

function PanelRoom({ shifts, onRecorded, onScene, progress, first, base, onWire }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  /** The panel as it's wired now (the deployed policy until you wire your own). */
  base: Panel;
  onWire: () => void;
}) {
  const day = useHandDay<GuestQuestion>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [results, setResults] = useState<HandResult[]>([]);
  const ticket = phase === "work" && day.plan ? day.plan.tickets[results.length] ?? null : null;
  const question = ticket?.items[0] ?? null;
  const lit = question ? breakerOf(question) : null;
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && day.available);

  const scene = useMemo(() => {
    const thrown: Partial<Record<BreakerId, string>> = {};
    const lamps: Lamps = {};
    const seen = emptySeen();
    let calls = 0, ticketing = false;
    for (const result of results) {
      thrown[result.breaker] = thrownPlate(result.question, result.route);
      lamps[result.breaker] = result.correct ? "ok" : "bad";
      seen[result.saw] += 1;
      calls += result.calls;
      ticketing ||= result.ticketing;
    }
    const questions = results.length;
    const last = results.at(-1);
    return sceneOf(base, thrown, lamps, { calls, questions, seen, ticketing: ticketing || calls > capacity * questions + 1e-9 },
      last ? { token: results.length, breaker: last.breaker, id: last.question.id, correct: last.correct, saw: last.saw } : null,
      day.plan ? `MISSION ${day.plan.number}` : "TODAY", lit);
  }, [results, base, day.plan, lit]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);

  function start(asPractice: boolean) {
    day.start(asPractice);
    setResults([]);
    setPhase("work");
  }

  function throwSwitch(route: Route) {
    if (!day.plan || !question || !ticket) return;
    const index = results.length;
    const outcome = day.decide(index, question, route);
    const effect = callsFor(question, route);
    const next = [...results, {
      question, customer: ticket.customer, route, breaker: breakerOf(question), correct: outcome.correct, text: outcome.text,
      note: outcome.correct ? undefined : pack.content.conceptNotes[question.kind].note, calls: effect.calls, saw: effect.saw, ticketing: effect.ticketing,
    }];
    setResults(next);
    if (next.length >= day.plan.tickets.length) { day.finish(); setPhase("done"); }
  }

  const last = results.at(-1);
  const calls = results.reduce((sum, result) => sum + result.calls, 0);
  const card = question ? pack.card(question) : null;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!day.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker styles={styles} person={pack.people.brief} text={day.available ? (first ? "Saturday's first inning went badly, and ticketing felt it too. Let's get the panel right before Sunday." : "Questions are failing again. The panel's lit.") : practiceDayLine("That's today's failed questions handled.")} />
      <div className={styles.actions}>
        {day.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the panel <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase === "work" && day.plan && question && card && ticket && <>
      <ol className={styles.rail} aria-label="Today's failed questions">
        {day.plan.tickets.map((entry, index) => <li key={entry.id} data-state={index < results.length ? (results[index].correct ? "ok" : "bad") : index === results.length ? "now" : undefined}>{entry.items[0].id}</li>)}
      </ol>
      {last && <p className={styles.outcome} data-correct={last.correct}>{last.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />} <span><Glossed text={last.text} />{last.note && <><br /><em><Glossed text={last.note} /></em></>}</span></p>}
      <article className={styles.ticket}>
        <p className={styles.ticketHead}><span>{ticket.customer}</span><span>{question.id}</span></p>
        <p className={styles.quote}>“{question.ask}”</p>
        <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field}><dt>{field}</dt><dd><Glossed text={value} /></dd></div>)}</dl>
        <details className={styles.papers}><summary>Operations note</summary>
          {pack.context?.(ticket as unknown as Parameters<NonNullable<typeof pack.context>>[0]).map((paper) => <p key={paper.title}><strong>{paper.title}.</strong> <Glossed text={paper.text} /></p>)}
        </details>
      </article>
      <div className={styles.circuitBox} role="group" aria-labelledby="lit-circuit">
        <p id="lit-circuit" className={styles.stamp}><span className={styles.lamp} aria-hidden="true" /> {plateOf(breakerOf(question))} circuit</p>
        <ActionPrompt>{`${ticket.customer}'s question ${question.id} failed on the ${circuitName(question.kind)} circuit. Which switch do you throw?`}</ActionPrompt>
        <div className={styles.switches}>
          {movesFor(question).map(({ route, label, hint }) => <button key={route} type="button" className={styles.switch} onClick={() => throwSwitch(route)}>
            <span className={styles.toggle} aria-hidden="true" /><span><strong>{label}</strong><small>{hint}</small></span>
          </button>)}
        </div>
      </div>
      <Meter calls={calls} questions={results.length} />
    </>}

    {phase === "done" && day.plan && day.record && day.saved && <div className={styles.side}>
      {last && <p className={styles.outcome} data-correct={last.correct}>{last.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />} <span><Glossed text={last.text} />{last.note && <><br /><em><Glossed text={last.note} /></em></>}</span></p>}
      <dl className={styles.summary}>
        <div><dt>Handled right</dt><dd>{day.record.correct}/{day.record.served}</dd></div>
        <div><dt>Error pages</dt><dd>{results.filter(({ saw }) => saw === "error").length}</dd></div>
        <div><dt>Follow-up owed</dt><dd>{day.record.callbackMinutes} min</dd></div>
      </dl>
      <Meter calls={calls} questions={results.length} />
      <Speaker styles={styles} person={pack.people.summary} text={day.record.callbackMinutes ? pack.copy.closingSome(day.record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={day.plan} shifts={day.saved} record={day.record} onDone={day.afterQuestions} noun="today's failed questions" />)}
      <div className={styles.actions}>
        {day.firstCounted && <button className="button button-primary" type="button" onClick={onWire}>Wire the panel <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { day.reset(); setResults([]); setPhase("brief"); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

// ---- A day played on the wiring -------------------------------------------------------------------------------------

function StepLine({ step }: { step: PanelStep }) {
  const question = step.customer.item;
  const note = step.correct ? null : pack.content.conceptNotes[question.kind];
  return <li className={styles.step} data-correct={step.correct}>
    <span className={styles.stepPlate}>{plateOf(step.breaker)}</span>
    <strong>{question.id} · {step.customer.name}</strong> <span className={styles.muted}>{switchLabel(step.route)} → {sawLabel[step.saw]}</span>
    <p><Glossed text={step.actions.at(-1)!.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{pack.people.why(question.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

// ---- Stage 2: the panel ---------------------------------------------------------------------------------------------

function Wiring({ initial, configured, save, onScene, onBigDay, footer }: {
  initial: Panel;
  /** Whether a complete panel is saved yet. */
  configured: boolean;
  save: (panel: Panel, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onBigDay: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Panel>(pack.id, initial);
  const [result, setResult] = useState<PanelResult | null>(null);
  const playback = usePlayback(result?.steps ?? null, 700);
  const briefing = useBriefing("setup", !configured);
  const done = playback.done as unknown as readonly PanelStep[];
  const scene = useMemo(() => {
    const read = readSteps(done, result ? normalFirstTime : 0);
    return sceneOf(draft, {}, read.lamps, read.tally, read.last, "SATURDAY · FIRST INNING");
  }, [draft, done, result]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);

  const setSwitch = (id: (typeof circuits)[number]["id"], route: Route) => setDraft((current) => ({ ...current, switches: { ...current.switches, [id]: route } }));
  const setBudget = (budget: BudgetSetting) => setDraft((current) => ({ ...current, budget }));
  const setBreaker = (breaker: ThresholdSetting) => setDraft((current) => ({ ...current, breaker }));

  function run() {
    const { result: inning, run: saved } = workDay<GuestQuestion>(anyPack, "normal", normalDay(), () => playInning(draft));
    save(draft, saved);
    setResult(inning as unknown as PanelResult);
  }

  const wrong = result?.steps.filter(({ correct }) => !correct) ?? [];
  const read = readSteps(done, result ? normalFirstTime : 0);
  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <ActionPrompt>For each circuit, the retry budget and the breaker threshold, pick how the panel handles it on game day.</ActionPrompt>
    <div className={styles.board}>
      {circuits.map((circuit) => <fieldset key={circuit.id} className={styles.circuit}>
        <legend><span className={styles.stamp}>{circuit.plate}</span> <small><Glossed text={circuit.detail} /></small></legend>
        <div className={styles.chips}>
          {pack.routes.map((route) => <button key={route.id} type="button" className={styles.chip} aria-pressed={draft.switches[circuit.id] === route.id} title={route.hint} onClick={() => setSwitch(circuit.id, route.id)}>{route.label}</button>)}
        </div>
      </fieldset>)}
      <fieldset className={styles.circuit} data-budget>
        <legend><span className={styles.stamp}>RETRY BUDGET</span> <small>What a failure gets once the window's extra calls are spent. Capacity: {capacity} calls per question, shared with ticketing.</small></legend>
        <div className={styles.chips}>
          {budgets.map((option) => <button key={option.id} type="button" className={styles.chip} aria-pressed={draft.budget === option.id} title={option.detail} onClick={() => setBudget(option.id)}>{option.label}</button>)}
        </div>
      </fieldset>
      {/* Its own row, always shown and tied to no circuit, so it doesn't point at the circuit that should trip. */}
      <fieldset className={styles.circuit}>
        <legend><span className={styles.stamp}>BREAKER THRESHOLD</span> <small>How many failures in a row open the breaker on any circuit switched to trip it.</small></legend>
        <div className={styles.chips}>{thresholds.map((option) => <button key={option.id} type="button" className={styles.chip} aria-pressed={draft.breaker === option.id} onClick={() => setBreaker(option.id)}>{option.label}</button>)}</div>
      </fieldset>
    </div>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" disabled={!panelComplete(draft)} onClick={run}>Wire it and play a normal inning <ArrowRight size={16} aria-hidden="true" /></button>
      {!panelComplete(draft) && <p className={styles.muted}>Set every circuit, the retry budget and the breaker threshold.</p>}
    </div>
    {footer}
  </div>;

  return <div className={styles.body}>
    {guideCard}
    <p className={styles.muted} aria-live="polite">{playback.finished
      ? `Saturday's first inning: ${result.steps.length - wrong.length} of the ${result.steps.length} failed questions handled right, ${normalFirstTime} more answered on the first call.`
      : `The panel is handling Saturday's first inning… ${playback.shown} of ${result.steps.length}`}</p>
    <Meter calls={read.tally.calls} questions={read.tally.questions} />
    <ol className={styles.steps}>{done.slice().reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
    {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole inning</button>}
    {playback.finished && <>
      <Speaker styles={styles} person={pack.people.setup} text={wrong.length ? `${wrong.length === 1 ? "One question" : `${wrong.length} questions`} went the wrong way. Open them to see why, rewire, and play the inning again.` : "Every failed question got what it needed. Sunday's doubleheader is when it counts."} />
      <div className={styles.actions}>
        {wrong.length
          ? <button className="button button-primary" type="button" onClick={() => setResult(null)}>Rewire the panel</button>
          : <button className="button button-primary" type="button" onClick={onBigDay}>Go to the doubleheader <ArrowRight size={16} aria-hidden="true" /></button>}
        {!wrong.length && <button className="button button-text" type="button" onClick={() => setResult(null)}>Rewire the panel</button>}
      </div>
      {footer}
    </>}
  </div>;
}

// ---- Stage 3: the doubleheader --------------------------------------------------------------------------------------

function Doubleheader({ panel, held, record, onScene, onRewire, footer, onHeld }: {
  panel: Panel;
  held: MissionRun | null;
  record: (run: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onRewire: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<PanelResult | null>(null);
  const [deployed, setDeployed] = useState<PanelResult | null>(null);
  const playback = usePlayback(result?.steps ?? null, 450);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const briefing = useBriefing("bigDay", !held);
  const done = playback.done as unknown as readonly PanelStep[];
  const read = useMemo(() => readSteps(done, 0), [done]);
  const scene = useMemo(() => sceneOf(panel, {}, read.lamps, read.tally, read.last, "DOUBLEHEADER · GAME TWO"), [panel, read]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  const limits = pack.day.limits;
  const total = bigDay().length;
  const goals = [goalText.right, goalText.stake, goalText.staff(limits.staffMinutes), goalText.calls(total)];

  function start() {
    const { result: day, run } = workDay<GuestQuestion>(anyPack, "big", bigDay(), () => playDoubleheader(panel), () => playDoubleheader(deployedPanel));
    pending.current = run;
    setDeployed(playDoubleheader(deployedPanel));
    setResult(day as unknown as PanelResult);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker styles={styles} person={pack.people.bigDay} text={pack.day.brief} />
    {held && <p className={styles.note}>Your panel held the doubleheader on {heldOn(held.date)}. Play it again any time you rewire.</p>}
    <p className={styles.kicker}>To hold game two</p>
    <ul className={styles.goals}>{goals.map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Play game two <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onRewire}>Check the panel first</button>
    </div>
    {footer}
  </div>;

  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const rows: [string, (day: PanelResult) => string][] = [
    ["Answered", (day) => String(day.seen.answer)], ["Busy reply", (day) => String(day.seen.busy)], ["Safety desk", (day) => String(day.seen.safety)],
    ["Cut off mid-sentence", (day) => String(day.seen.cut)], ["Left without an answer", (day) => String(day.seen.left)],
    ["Error pages", (day) => String(day.seen.error)], ["Model calls", (day) => `${day.calls} (${(day.calls / day.questions).toFixed(2)} per question)`],
  ];
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Questions</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={read.tally.calls > Math.floor(capacity * total) || undefined}><dt>Model calls</dt><dd>{read.tally.calls} / {Math.floor(capacity * total)}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Staff time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={read.tally.seen.error > 0 || undefined}><dt>Error pages</dt><dd>{read.tally.seen.error}</dd></div>
    </dl>
    <Meter calls={read.tally.calls} questions={read.tally.questions} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to the last out</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals} styles={styles} />
      <Speaker styles={styles} person={pack.people.bigDay} text={result.passed ? pack.day.held : pack.day.missed} />
      {deployed && <table className={styles.compare}>
        <caption>Game two, side by side</caption>
        <thead><tr><th scope="col"><span className={styles.hidden}>Result</span></th><th scope="col">Your panel</th><th scope="col">Deployed policy<small>retry ×4, then claude-haiku-5-5</small></th></tr></thead>
        <tbody>{rows.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value(result)}</td><td>{value(deployed)}</td></tr>)}</tbody>
      </table>}
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <div className={styles.actions}>
        {!result.passed && <button className="button button-primary" type="button" onClick={onRewire}>Rewire the panel</button>}
        <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Play game two again</button>
      </div>
      {footer}
    </>}
  </div>;
}
