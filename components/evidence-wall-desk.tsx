"use client";

// Central Library's reading room as an evidence wall (lib/missions/evidence-wall.ts), not a line of people. Each visitor's
// question is a caption frame on the exhibit wall; Claude's turn for it travels the room as a gold token (the reference
// desk, the catalog drawers or the exhibit-drafts tray, back to the desk, then the wall or Iris's table).
//   The reading room: Claude has stopped. Nolan or Tess says one sentence, the box shows Claude's turn (on a finished
//     answer or caption, a thread board: each fact tied to the record it came from), and you pick one of three answers;
//     the room marks the place each one acts, and after the move the token goes there and the frame on the wall shows how
//     it ended up.
//   The desk's loop card: five pages, one setting each, after a look at the old desk on a normal afternoon. Then a normal
//     afternoon plays on the card.
//   The exhibit opening: a guess about which limit the card comes closest to, then 26 visitors and caption requests before
//     noon with a crowd at the wall, against the old desk on the same morning.
// The room answers in 3D (lib/scene/wall-room.ts). `?work=panel` keeps the older panel (Room / LoopCard / Opening).
import { useCaseControls } from "./missions/case-controls";
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, BookOpen, Check, FastForward, RotateCcw, Users, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels, replacedRules, rulesComplete, runDay } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep, Rules } from "../lib/missions/kit";
import { centralLibrary as pack } from "../lib/missions/packs/central-library";
import type { Route, Turn } from "../lib/missions/packs/central-library";
import {
  answersFor, arrangedAnswers, blameOf, boxOf, cardComplete, cardSettings, cardToRules, clues, evidenceOf, goalWords, hintsOf, lineOf, missNoteOf, normalDay, oldCard,
  oldCounts, openingDay, pathFor, pathForStep, playDesk, practise, questionOf, readCard, rulesToCard, ruleOf, settingOf, settingOrder, skillRuleOf, speakerOf,
  spotName, spots, tess, threadNote, threadOf, tileForStep, tileLabel, tileOf, watchOf, nolan,
} from "../lib/missions/evidence-wall";
import type { Concept, DeskCard, SettingId, Spot, Thread, Tile } from "../lib/missions/evidence-wall";
import { heldDay, tallyOf } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { arranged } from "../lib/missions/arrange";
import { completedShifts, localDate, nextShiftNumber, planShift, proofFor, recordShift, shiftAvailableToday } from "../lib/shifts/engine";
import type { Decision, ProofQuestion, ShiftContent, ShiftPlan, ShiftState, ShiftTicket } from "../lib/shifts/engine";
import { readShiftState, saveShiftState } from "../lib/shifts/storage";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { wallPoint } from "../lib/scene/wall-room";
import type { WallScene } from "../lib/scene/wall-room";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { MissionHeader, Speaker as KitSpeaker, heldOn, useBigDayRecord, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSample } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import { closestLimit, dayLines, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import { renderCode } from "./shift-panel";
import styles from "./evidence-wall-desk.module.css";

type Stage = "room" | "loop" | "opening";
const stageIds = ["room", "loop", "opening"] as const;
type Token = WallScene["token"];
const content = pack.content as unknown as ShiftContent<string, Turn>;
const anyPack = pack as unknown as AnyPack;
/** Stage 2's card, saved whole (the mission's rules keep the seven per-kind routes it amounts to, cardToRules). */
const setupKey = "certcity.shift.v1.central-library-card";
const tabs: readonly (readonly [Stage, string, string])[] = [["room", "The reading room", "Open"], ["loop", "The desk's loop card", "After your first day"], ["opening", "Exhibit opening", "After you write the card"]];
const routeLabel = (route: string) => pack.routes.find(({ id }) => id === route)?.label ?? route;
const reaction = (wall: WallScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, wall: { ...wall, tiles: wall.tiles.slice(-28) } });
const skillCopy = { practise, rule: (concept: string) => skillRuleOf(concept as Concept) };
const stakeWords = "couldn't stand up to checking";

export function EvidenceWallDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page the opening sent you back to change, so the card opens on it.
  const [cardFocus, setCardFocus] = useState<string | null>(null);
  const { state, save, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, setupKey);
  const saved = useMemo(() => readCard(setup), [setup]);
  // The card: as saved, or (for progress saved before the card existed) the per-kind rules read as one.
  const card = useMemo<DeskCard | null>(() => cardComplete(saved) ? saved : rulesToCard(state?.rules as Partial<Record<string, string>> | undefined), [saved, state]);
  const written = !!card;
  const counted = shifts ? completedShifts(shifts).length : 0;
  const held = heldDay(state);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, written, !!held, stageIds);
  // A card written on an earlier visit opens its pages on how the old desk works, the learner's last choice marked, so a
  // replay is decided again. Once the card runs this visit, coming back to it keeps what was picked.
  const [replay, setReplay] = useState<boolean | null>(null);
  useEffect(() => { if (replay === null && state && shifts) setReplay(written); }, [replay, state, shifts, written]);
  useEffect(() => () => onScene(null), [onScene]);
  const saveCard = useCallback((next: DeskCard, run?: MissionRun) => saveSetup(JSON.stringify(next), cardToRules(next), run), [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { room: true, loop: counted > 0 || written, opening: written };
  // Layout A on all three stages; on the reading room the answer's place is marked in the room. `?work=panel` keeps the old panel.
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="wall-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="wall-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the exhibit wall" label="Reading room stages" />
      {stage === "room" && <TalkHand<Turn> pack={anyPack} story={roomStory} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
        first={!counted && !written} stages={nav} onClose={onClose} onNext={() => setStage("loop")} currentGuide={!!currentGuide} />}
      {stage === "loop" && <TalkLoopCard initial={card ?? saved ?? {}} configured={written} replay={!!replay && !cardFocus} save={saveCard} onRan={() => setReplay(false)}
        onScene={onScene} onOpening={() => setStage("opening")} footer={progress?.(null)} stages={nav} shifts={shifts} focus={cardFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "opening" && card && <TalkOpening card={card} heldOnDate={held?.date ?? null} save={(run) => saveCard(card, run)} onScene={onScene}
        onCard={(setting) => { setCardFocus(setting ?? null); setStage("loop"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="wall-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="wall-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the exhibit wall" label="Reading room stages" />
    {stage === "room" && <Room shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !written} onLoop={() => setStage("loop")} />}
    {stage === "loop" && <LoopCard state={state} save={save} onScene={onScene} onOpening={() => setStage("opening")} footer={progress?.(null)} />}
    {stage === "opening" && <Opening state={state} save={save} onScene={onScene} onLoop={() => setStage("loop")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the reading room -------------------------------------------------------------------------------
// What this mission keeps of its own (research/mission-briefs/central-library.md): the answer is where Claude's turn goes
// next, so the answers are places in the room; a finished answer is checked by tying each fact to its record.

/** The place a path did its work: the drawers or the drafts tray on a trip there and back, otherwise where it ended. */
const placeOfPath = (path: readonly Spot[]): Spot => path.includes("drawers") ? "drawers" : path.includes("drafts") ? "drafts" : path.at(-1) ?? "desk";

/** Whether a turn is a later stop on the same question (what a right move brought back), not the question's first. */
const isFollowUp = (turn: Turn, ticket: ShiftTicket<string, Turn>) => ticket.items[0] !== turn;

/** The box: Claude's turn, and on a finished answer or caption the thread board in place of the quote. */
function boxFor(turn: Turn, followUp = false) {
  const box = boxOf(turn, followUp);
  const board = evidenceOf(turn).figures.length > 0;
  return { ...box, id: turn.id, kind: board ? "1 · Match the claim" : box.kind,
    headline: board || !("headline" in box) ? undefined : box.headline, body: board ? <ThreadBoard key={turn.id} turn={turn} /> : undefined };
}

/** "Claude's turn waits here", beside the desk's own label rather than under it. */
const deskFlag = (() => { const [x, , z] = wallPoint("desk"); return [x - .95, .95, z + .55] as const; })();

const choicesOf = (turn: Turn) => arrangedAnswers(turn).map(({ route, label, detail, spot }) =>
  ({ key: route, label, detail, place: { name: spotName(spot), at: wallPoint(spot), side: "up" as const, lift: 28 } }));

function WallAnswers({ turn, pick }: { turn: Turn; pick: (route: string, label: string) => void }) {
  const picked = useRef(false);
  const choices = useMemo(() => choicesOf(turn), [turn]);
  return <RoomChoices name={questionOf(turn)} choices={choices} flag={{ label: "Claude's turn waits here", at: deskFlag }}
    onPick={(key) => {
      if (picked.current) return;
      picked.current = true;
      pick(key, choices.find((choice) => choice.key === key)!.label);
    }} />;
}

/** The room, folded from the moves so far: a frame per visitor, the token on the latest move, who is busy. */
function roomScene(done: readonly HandDone<Turn>[], current: Turn | null, reviewing: boolean, base: number): RoomReaction {
  const byEntry = new Map<number, HandDone<Turn>>();
  for (const move of done) byEntry.set(move.entry, move);
  const tiles: { label: string; state: Tile }[] = [...byEntry.values()].map(({ item, route, correct }) => {
    const outcome = pack.consequence(item, route as Route);
    return { label: tileLabel(item), state: tileOf(item, route, correct, !!outcome.stake, !(correct && outcome.follow)) };
  });
  if (current && !reviewing && !tiles.some(({ state }) => state === "waiting")) tiles.push({ label: tileLabel(current), state: "waiting" });
  const last = done.at(-1);
  const path = reviewing && last ? pathFor(last.item, last.route) : null;
  return reaction({
    tiles, crowd: 0,
    token: path && last ? { id: base + done.length, path, harm: !last.correct, hold: true } : null,
    focus: path ? placeOfPath(path) : current ? "room" : null,
    waiting: current && !reviewing ? current.family : null,
  });
}

const roomStory: HandStory<Turn> = {
  title: "The reading room",
  open: "Open the reference desk",
  returning: "Visitors are at the desk again. Each time Claude stops, you decide what happens next.",
  intro: "You're the desk between Claude and the visitors. Each time Claude stops, you decide what happens next; one question can take several stops.",
  unit: { one: "visitor", many: "visitors" },
  // Every stop on a question counts under the question's own skill, as the recap counts it (a follow-up belongs to its
  // visitor). A sourced caption trains source provenance (5.6), not the end of the loop: it is filed with the captions
  // that weren't.
  conceptOf: (_turn, ticket) => { const lead = ticket.items[0]; return lead.kind === "answered" && lead.family === "caption" ? "unsourced" : lead.kind; },
  speaker: (turn, ticket) => ({ ...speakerOf(turn), line: lineOf(turn, isFollowUp(turn, ticket)) }),
  box: (turn, ticket) => boxFor(turn, isFollowUp(turn, ticket)),
  question: questionOf,
  inRoom: true,
  custom: ({ item, pick }) => <WallAnswers key={item.id} turn={item} pick={pick} />,
  hints: hintsOf,
  rightRule: (_concept, item) => item ? ruleOf(item.kind, item) : undefined,
  missNote: (item, _concept, route) => missNoteOf(item, route),
  why: (_concept, item) => speakerOf(item),
  clue: (concept) => clues[concept as Concept],
  watch: (item, route) => watchOf(item, route),
  // What a miss cost, in the minutes the day's closing adds up; on a right move that brings Claude back, why the same
  // name comes up again.
  resultNote: (item, route) => {
    const outcome = pack.consequence(item, route as Route);
    if (!outcome.correct) return `Follow-up owed: ${outcome.minutes} minutes${outcome.stake ? ", and an answer that can't stand up to checking" : ""}.`;
    return outcome.follow ? "Its next stop on the same question comes back to the desk." : undefined;
  },
  readings: (done) => {
    const unbacked = done.filter(({ item, route }) => pack.consequence(item, route as Route).stake).length;
    return unbacked ? [{ label: "", value: `${unbacked} ${stakeWords}`, bad: true }] : [];
  },
  scene: ({ done, current, reviewing, base }) => roomScene(done, current?.item ?? null, reviewing, base),
  next: "Write the desk's loop card",
  skills: skillCopy,
};

// ---- Layout A, stage 2: the desk's loop card ---------------------------------------------------------------------------

const planWords = { run: "Pin up the card and run a normal afternoon", rerun: "Run the afternoon again", next: "Go to the exhibit opening", skip: "Show the whole afternoon",
  today: "The old desk", room: "At the desk", change: "Fix the card", old: "Run the old desk", begin: "Write the card" };

/** A kind's turn as an example on its page, for a kind the learner hasn't met yet. */
const sampleOf = (kind: Concept): PlanSample => {
  const turn = pack.rules.kinds.find(({ id }) => id === kind)!.sample;
  const box = boxOf(turn);
  return { kind: box.kind, headline: `“${turn.text}”`, lines: box.lines, papers: [], concept: kind };
};

/** A day played into the room: a frame per visitor, the token on the latest, the crowd at the wall. */
function stepScene(done: readonly DayStep<Turn>[], shown: number, crowd: number): RoomReaction {
  const last = done.at(-1);
  const path = last ? pathForStep(last) : null;
  return reaction({ tiles: done.map((step) => ({ label: tileLabel(step.actions.at(-1)!.item), state: tileForStep(step) })),
    token: path && last ? { id: shown, path, harm: !last.correct } : null, crowd, focus: "day", waiting: null });
}

/** A day's readings: the two people's minutes, the spend, and what couldn't stand up to checking. */
function runLines(done: readonly DayStep<Turn>[]) {
  const total = (pick: (step: DayStep<Turn>) => number) => done.reduce((sum, step) => sum + pick(step), 0);
  const unbacked = total(({ stake }) => stake);
  return [{ label: "Iris and Tess's time", value: `${total(({ staffMinutes }) => staffMinutes)} min` }, { label: "Claude cost", value: formatCents(total(({ spendCents }) => spendCents)) },
    ...(unbacked ? [{ label: "", value: `${unbacked} ${stakeWords}`, bad: true }] : [])];
}
const latestLine = (done: readonly DayStep<Turn>[]) => {
  const latest = done.at(-1);
  if (!latest) return null;
  const action = latest.actions.at(-1)!;
  return `${latest.customer.name}: ${routeLabel(action.route)}. ${action.text}`;
};

function TalkLoopCard({ initial, configured, replay, save, onRan, onScene, onOpening, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Partial<DeskCard>; configured: boolean; replay: boolean; save: (card: DeskCard, run?: MissionRun) => void; onRan: () => void;
  onScene: (scene: RoomReaction | null) => void; onOpening: () => void; footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null;
  onClose: () => void; currentGuide: boolean;
}) {
  // A card written on an earlier visit is decided again from a blank card: the old desk's picks show only in its own run,
  // and the learner's last picks aren't marked, so a replay is a fresh decision, not recognition.
  const [draft, setDraft] = useSetupDraft<Partial<DeskCard>>(pack.id, replay ? {} : initial);
  const [viewing, setViewing] = useState<SettingId>(settingOrder.includes(focus as SettingId) ? focus as SettingId : "loop");
  const [ran, setRan] = useState<{ card: DeskCard; result: DayResult<Turn> } | null>(null);
  // The old desk's afternoon, played in the room when the learner runs it from the opening page.
  const [opening, setOpening] = useState<readonly DayStep<Turn>[] | null>(null);
  const steps = ran?.result.steps ?? opening;
  const playback = usePlayback(steps ?? null, 900);
  const scene = useMemo(() => steps ? stepScene(playback.done, playback.shown, 0)
    : reaction({ tiles: [], token: null, crowd: 0, focus: settingOf(viewing).spot, waiting: null }), [steps, playback.done, playback.shown, viewing]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  // A first visit opens on the old desk working a normal afternoon, before any page.
  const [old] = useState(() => configured ? null : playDesk(oldCard, normalDay()));
  const view = useCallback((id: string) => { setViewing(id as SettingId); setOpening(null); }, []);

  function run() {
    if (!cardComplete(draft)) return;
    const card: DeskCard = { ...draft };
    const { result, run: saved } = workDay<Turn>(anyPack, "normal", normalDay(), (customers, limits) => playDesk(card, customers, limits),
      (customers, limits) => playDesk(oldCard, customers, limits));
    save(card, saved);
    onRan();
    setOpening(null);
    setRan({ card, result });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  // Each page is said by the person whose problem it was last week; the run, by Nolan at the desk.
  const speaking = ran || opening ? nolan : settingOf(viewing).who === "tess" ? tess : nolan;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The desk's loop card" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={view} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: speaking.name, role: speaking.role, portrait: speaking.portrait }}
      words={planWords}
      opening={old ? {
        before: "At the opening nobody reads Claude's turns first: the desk's code decides every time Claude stops, on a loop card. Here's the old desk on a normal afternoon.",
        say: `The old desk on a normal afternoon: ${old.correct} of ${old.served} visitors sent the right way. Each thing that went wrong names the line of the card behind it.`,
        lines: runLines(old.steps), issues: groupIssues(old.steps, settingOrder, blameOf(oldCard)), onRun: () => setOpening(old.steps),
      } : undefined}
      settings={settingOrder.map((id) => {
        const page = settingOf(id);
        // Only the place is named above the options: the exam's term would answer the page by matching words, so it is the
        // last hint, asked for.
        return {
          id, name: page.name, room: page.room, line: page.line, question: page.question,
          hints: [page.hint, `The exam's name for getting this right: ${page.term}.`],
          options: arranged(`card-${id}`, page.options, ({ id: option }) => option).map(({ id: option, label, detail, code }) => ({ id: option, label, detail, code })),
          picked: draft[id] ?? "", sample: page.kinds.map(sampleOf), kinds: page.kinds,
        };
      })}
      onPick={(setting, option) => setDraft((before) => ({ ...before, [setting]: option }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: runLines(playback.done),
        say: !playback.finished ? latestLine(playback.done) ?? "Claude is working the desk on your card. Watch the wall and the gold token."
          : wrong.length ? `A normal afternoon: ${ran.result.correct} of ${ran.result.served} visitors sent the right way. Each one that wasn't names the line of the card to fix.`
          : "Every visitor got an answer they can check. At the opening, Iris and Tess's time and the Claude cost both have limits." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, settingOrder, blameOf(ran.card)) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onOpening} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: the exhibit opening ----------------------------------------------------------------------------

const staff = "Iris and Tess's time";
const planNames: Readonly<Record<SettingId, string>> = { loop: "Finished when", tools: "Descriptions", writes: "Who can write", sources: "Each fact carries", conflicts: "Disagreements" };
const dayWords: DayWords = { who: "Iris and Tess", period: "before noon" };
/** The guesses, with the staff limit named as the time it is (planned hand-offs to Iris count, not only cleanup). */
const guessesOf = (limits: { staffMinutes: number; spendCents: number }) => limitGuesses(limits, staff, [], dayWords)
  .map((guess) => guess.id === "staff" ? { ...guess, detail: `${limits.staffMinutes} minutes of Iris and Tess's time before noon` } : guess);
const costLine = "Each visitor's turn costs 3¢, each search or note back to Claude 2¢ and each send-back 3¢; every caption at Iris's table takes 4 of her minutes.";
/** "10:24", for the visitor at `index` on opening morning (one every six minutes from nine). */
const clockAt = (index: number) => { const minutes = 9 * 60 + index * 6; return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`; };

function TalkOpening({ card, heldOnDate, save, onScene, onCard, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  card: DeskCard; heldOnDate: string | null; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onCard: (setting?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [morning, setMorning] = useState<{ result: DayResult<Turn>; old: DayResult<Turn> } | null>(null);
  const playback = usePlayback(morning?.result.steps ?? null, 600);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const crowd = morning ? playback.finished ? 10 : Math.min(10, Math.ceil(playback.shown / 2.6)) : 3;
  const scene = useMemo(() => morning ? stepScene(playback.done, playback.shown, crowd)
    : reaction({ tiles: [], token: null, crowd, focus: "wall", waiting: null }), [morning, playback.done, playback.shown, crowd]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !heldOnDate);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  // Something to reason from before the guess: what the card cost on a normal afternoon, and what each move costs.
  const normal = useMemo(() => playDesk(card, normalDay()), [card]);
  const visitors = useMemo(() => openingDay().length, []);

  function start(id: string) {
    setGuess(id);
    const { result, old, run } = workDay<Turn>(anyPack, "big", openingDay(), (customers, dayLimits) => playDesk(card, customers, dayLimits),
      (customers, dayLimits) => playDesk(oldCard, customers, dayLimits));
    pending.current = run;
    setMorning({ result, old });
  }
  const latest = playback.done.at(-1);
  const finished = morning && playback.finished ? (() => {
    const { result, old } = morning;
    const closest = closestLimit(result, limits, staff, [], dayWords);
    const counts = oldCounts(old);
    return {
      passed: result.passed,
      headline: counts.noRecord + counts.hidden > 0 && result.stake === 0
        ? <>The old desk let out answers no record backs and captions that hid a disagreement. Yours let out none.</>
        : <>Your card held the opening.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} sent the right way` }, ...dayLines(result.steps, limits, staff, stakeWords, dayWords)],
      old: `The old desk on the same morning, what went wrong: unchecked first words ${counts.unchecked} · numbers no record backs ${counts.noRecord} · hidden disagreements ${counts.hidden} · stray drafts ${counts.stray} · Iris and Tess's time ${old.staffMinutes} min.`,
      guess: guess ? { right: guess === closest.id, text: `${closest.text} ${costLine}` } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, settingOrder, blameOf(card)),
    };
  })() : null;
  const person = tess;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!morning} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Exhibit opening" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(cardSettings.map(({ id, name }) => [id, name]))}
      words={{ running: "The doors are open and Claude is working the desk on your card.", skip: "Skip to noon", again: "Run the opening again", goals: "To hold the opening",
        plan: "Your loop card", parts: "lines", change: "Fix the card",
        guess: "Before the doors open: which limit will your card come closest to?", guessNote: "A guess, not a score. Picking one opens the doors." }}
      person={finished ? { name: person.name, role: person.role, portrait: person.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: person.name, role: person.role, portrait: person.portrait,
          line: `The centennial exhibit opens at noon, and ${visitors} visitors and caption requests reach the desk first. Iris and I can spare 20 minutes; the Claude budget is $1.50.` }}
      // The card in one line per page (short names, so nothing wraps) and one sentence to reason from; the cost of each
      // move is in the guess's result.
      before={morning ? null : { goals: goalLabels(anyPack).map(goalWords), plan: settingOrder.map((id) => ({ name: planNames[id], value: settingOf(id).short[card[id]] })),
        note: `${heldOnDate ? `Your card held the opening on ${heldOn(heldOnDate)}. ` : ""}On a normal afternoon of ${normal.served} visitors your card took ${normal.staffMinutes} of Iris and Tess's minutes and ${formatCents(normal.spendCents)}.`,
        guesses: guessesOf(limits), onGuess: start }}
      running={morning && !playback.finished ? { lines: dayLines(playback.done, limits, staff, stakeWords, dayWords), shown: playback.shown, total: morning.result.served,
        latest: latest ? `${clockAt(playback.shown - 1)} · ${latestLine(playback.done)}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setMorning(null); setGuess(null); }} onPlan={onCard} progress={footer} />
  </>;
}

// ---- The thread board: facts in Claude's words, records on the desk, threads between them ------------------------------

type Threads = Record<string, readonly string[]>;

function ThreadBoard({ turn }: { turn: Turn }) {
  const { figures, records } = evidenceOf(turn);
  const { edits, save } = useCaseControls()!;
  const threads = edits.links;
  const setThreads = (links: Threads) => save({ ...edits, links });
  const pairs = figures.flatMap(f => threads[f.id]?.includes("none") ? [[f.text, "No matching record"]]
    : records.filter(r => threads[f.id]?.includes(r.id)).map(r => [f.text, r.text]));
  const board = <Caption turn={turn} threads={threads} onThreads={setThreads} compact />;
  return <div className={styles.board} data-case-task="threads">
    {pairs.length && figures.every(f => threads[f.id]?.length) ? <details><summary>{pairs.length} linked · Review or change the evidence</summary>
      {pairs.map(([fact, record], i) => <p key={i}>{fact} — {record}</p>)}{board}</details> : board}
    <strong>2 · Decide the next turn</strong>
  </div>;
}

function Caption({ turn, threads, onThreads, compact = false }: { turn: Turn; threads: Threads; onThreads: (next: Threads) => void; compact?: boolean }) {
  const { figures, records } = useMemo(() => evidenceOf(turn), [turn]);
  const [holding, setHolding] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const chips = useRef(new Map<string, HTMLElement>());
  const cards = useRef(new Map<string, HTMLElement>());
  const [lines, setLines] = useState<{ key: string; d: string; thread: Thread | "tied" }[]>([]);
  useEffect(() => setHolding(null), [turn]);

  const measure = useCallback(() => {
    const frame = box.current?.getBoundingClientRect();
    if (!frame) return;
    const next: { key: string; d: string; thread: Thread | "tied" }[] = [];
    for (const figure of figures) for (const recordId of threads[figure.id] ?? []) {
      const chip = chips.current.get(figure.id)?.getBoundingClientRect();
      const card = cards.current.get(recordId)?.getBoundingClientRect();
      const record = records.find(({ id }) => id === recordId);
      if (!chip || !card || !record) continue;
      // In the box a thread only says "tied": whether it holds is the learner's call.
      const thread: Thread | "tied" = compact ? "tied" : threadOf(figure, record);
      const x1 = chip.left + chip.width / 2 - frame.left, y1 = chip.bottom - frame.top;
      const x2 = card.left + card.width / 2 - frame.left, y2 = card.top - frame.top + 2;
      // The curve stays between the fact and the card's top edge, so it never crosses the card's title; a thread that
      // doesn't hold is drawn dashed or dotted (CSS), not sagging into the card.
      const reach = (y2 - y1) * .7;
      next.push({ key: `${figure.id}-${recordId}`, thread, d: `M ${x1} ${y1} C ${x1} ${y1 + reach}, ${x2} ${y2 - reach}, ${x2} ${y2}` });
    }
    setLines(next);
  }, [figures, records, threads, compact]);
  useLayoutEffect(() => { measure(); }, [measure]);
  useEffect(() => {
    const observer = new ResizeObserver(() => measure());
    if (box.current) observer.observe(box.current);
    return () => observer.disconnect();
  }, [measure]);

  function tie(recordId: string) {
    if (!holding) return;
    const current = threads[holding] ?? [];
    onThreads({ ...threads, [holding]: current.includes(recordId) ? current.filter((id) => id !== recordId) : recordId === "none" ? ["none"] : [...current.filter(id => id !== "none"), recordId] });
    setHolding(null);
  }

  // Claude's words, with each fact as a chip you can pick up a thread from.
  const parts: ReactNode[] = [];
  let rest = turn.text;
  for (const figure of figures) {
    const at = rest.indexOf(figure.text);
    if (at < 0) continue;
    parts.push(rest.slice(0, at));
    const tied = (threads[figure.id] ?? []).map((id) => id === "none" ? "none" : threadOf(figure, records.find((record) => record.id === id)!));
    parts.push(<button key={figure.id} type="button" ref={(node) => { if (node) chips.current.set(figure.id, node); }} className={styles.figure}
      aria-pressed={holding === figure.id} data-held={(compact ? tied.length > 0 : tied.includes("holds")) || undefined} onClick={() => setHolding(holding === figure.id ? null : figure.id)}
      aria-label={`${figure.text}: ${holding === figure.id ? "now pick the record it came from" : "pick up a thread"}`}>{figure.text}</button>);
    rest = rest.slice(at + figure.text.length);
  }
  parts.push(rest);

  return <div className={styles.caption} ref={box}>
    <svg className={styles.threads} aria-hidden="true">
      {lines.map(({ key, d, thread }) => <path key={key} d={d} data-thread={thread} />)}
    </svg>
    {/* In the conversation box the instruction is in the box's label; while a thread is held the records light up. */}
    <p className={styles.hint} aria-live="polite">{holding
      ? `Holding a thread from “${figures.find(({ id }) => id === holding)!.text}”. Tap the record it came from.`
      : compact ? "Link each fact to all records for the same measure and period, even when values differ." : "Pick a figure, then the record it came from. A thread holds only if the record says the same thing for the same period."}</p>
    <p className={styles.claude}>“{parts}”</p>
    {compact && holding && <button type="button" className="button button-text" onClick={() => tie("none")}>No matching record</button>}
    <ul className={styles.records} aria-label="Records on the desk">
      {records.map((record) => {
        const tied = figures.flatMap((figure) => (threads[figure.id] ?? []).includes(record.id) ? [{ figure, thread: threadOf(figure, record) }] : []);
        return <li key={record.id}>
          <button type="button" ref={(node) => { if (node) cards.current.set(record.id, node); }} className={styles.record} disabled={!holding} onClick={() => tie(record.id)}>
            <strong>{record.title}</strong>
            {/* In the box a tied card trades its short line for the record in full (value, day, method) beside the fact it
                was tied to, with no verdict: comparing them is the learner's work. */}
            {compact && tied.length ? <span className={styles.tie} data-thread="tied">
              <span>{record.text}</span><small>Tied to “{tied.map(({ figure }) => figure.text).join("”, “")}”</small>
            </span> : <span>{compact ? record.short : record.text}</span>}
          </button>
          {!compact && tied.map(({ figure, thread }) => <p key={figure.id} className={styles.tie} data-thread={thread}>
            {thread === "holds" ? <Check size={13} aria-hidden="true" /> : <X size={13} aria-hidden="true" />} {threadNote(figure, record)}
          </p>)}
        </li>;
      })}
    </ul>
  </div>;
}

// ---- The older panel (?work=panel) -------------------------------------------------------------------------------------

function sceneOf(tiles: WallScene["tiles"], token: Token, crowd = 0): RoomReaction {
  return reaction({ tiles, token, crowd });
}

function Speaker({ who, text }: { who: "nolan" | "tess"; text: string }) {
  const person = who === "nolan" ? pack.people.setup : pack.people.bigDay;
  return <KitSpeaker person={person} text={text} />;
}

const tileWords: Record<Tile, string> = { threaded: "Sourced and up", untraceable: "Up with no record", hidden: "Up hiding a disagreement", curator: "With Iris", lost: "No answer", waiting: "" };

/** The loop strip: the room's five places, with Claude's token stepping through the path it just took. */
function LoopStrip({ token }: { token: Token }) {
  const [at, setAt] = useState<Spot | null>(null);
  useEffect(() => {
    if (!token) { setAt(null); return; }
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setAt(token.path.at(-1)!); return; }
    const timers = token.path.map((spot, index) => window.setTimeout(() => setAt(spot), index * 260));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [token]);
  return <ol className={styles.loop} aria-label="Where Claude's turn is">
    {spots.map(({ id, label, detail }) => <li key={id} data-at={at === id || undefined} data-harm={at === id && token?.harm || undefined} title={detail}>
      <span className={styles.loopDot} aria-hidden="true" />{label}{at === id && <span className={styles.srOnly}> (Claude&apos;s turn is here)</span>}
    </li>)}
  </ol>;
}

function TurnCard({ turn, who, line, threads, onThreads }: { turn: Turn; who: string; line: string; threads: Threads; onThreads: (next: Threads) => void }) {
  return <article className={styles.turn}>
    <p className={styles.visitor}><strong>{who}</strong> “{line}”</p>
    <dl className={styles.slip}>
      <div><dt><TermLabel text="stop_reason" /></dt><dd>{turn.stop}</dd></div>
      {turn.call && <>
        <div><dt>tool</dt><dd>{turn.call.name}</dd></div>
        <div><dt>input</dt><dd>{turn.call.input}</dd></div>
        <div><dt><TermLabel text="tool_use_id" /></dt><dd>{turn.call.id}</dd></div>
      </>}
    </dl>
    {turn.stop === "tool_use"
      ? <p className={styles.claude}>“{turn.text}”</p>
      : <Caption turn={turn} threads={threads} onThreads={onThreads} />}
  </article>;
}

type Frame = { ticket: number; current: Turn | null; first: Turn; last?: { route: string; correct: boolean; stake?: boolean }; threads: Threads };

function Room({ shifts, onRecorded, onScene, progress, first, onLoop }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onLoop: () => void;
}) {
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [plan, setPlan] = useState<ShiftPlan<string, Turn> | null>(null);
  const [practice, setPractice] = useState(false);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [token, setToken] = useState<Token>(null);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string } | null>(null);
  const decisions = useRef<Decision[]>([]);
  const workRef = useRef<HTMLDivElement>(null);
  const [record, setRecord] = useState<ShiftState<string>["shifts"][number] | null>(null);
  const [saved, setSaved] = useState<ShiftState<string> | null>(null);
  const available = shiftAvailableToday(shifts);
  const number = nextShiftNumber(shifts);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && available);
  const tiles = useMemo(() => frames.map((frame): WallScene["tiles"][number] =>
    ({ label: tileLabel(frame.first), state: frame.last ? tileOf(frame.first, frame.last.route, frame.last.correct, !!frame.last.stake, !frame.current) : "waiting" })), [frames]);
  useEffect(() => { onScene(sceneOf(tiles, token)); }, [tiles, token, onScene]);
  useEffect(() => { if (selected !== null) workRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [selected]);

  function start(asPractice: boolean) {
    const next = planShift(content, shifts, asPractice ? Math.max(content.unlockOrder.length, number) : number, asPractice ? Date.now() % 100_000 : number) as ShiftPlan<string, Turn>;
    setPlan(next); setPractice(asPractice); setSelected(null); setToken(null); setOutcome(null); decisions.current = [];
    setFrames(next.tickets.map((ticket, index) => ({ ticket: index, current: ticket.items[0], first: ticket.items[0], threads: {} })));
    setPhase("work");
  }

  function move(route: Route) {
    if (!plan || selected === null) return;
    const frame = frames[selected];
    const turn = frame.current!;
    const result = pack.consequence(turn, route);
    const firstMove = !frame.last;
    const before = firstMove ? pack.consequence(frame.first, pack.replacedRoute(frame.first)) : null;
    decisions.current.push({ ticketId: plan.tickets[frame.ticket].id, correct: result.correct, cost: result.minutes, counts: { stake: Number(!!result.stake) },
      ...(before && { baseline: { cost: before.minutes, counts: { stake: Number(!!before.stake) } } }) });
    setToken({ id: Date.now(), path: pathFor(turn, route), harm: !result.correct });
    setOutcome({ correct: result.correct, text: result.text, note: result.correct ? undefined : pack.content.conceptNotes[turn.kind].note });
    const next = result.correct ? result.follow ?? null : null;
    const updated = frames.map((entry, index) => index === selected ? { ...entry, current: next, last: { route, correct: result.correct, stake: !!result.stake }, threads: {} } : entry);
    setFrames(updated);
    if (!next) setSelected(null);
    if (updated.some(({ current }) => current)) return;
    const latest = readShiftState<string>(pack.id);
    const counted = !practice && shiftAvailableToday(latest);
    const recorded = recordShift(latest, plan, decisions.current, {}, localDate(), !counted);
    saveShiftState(pack.id, recorded);
    if (!counted) setPractice(true);
    setRecord(recorded.shifts.at(-1)!); setSaved(recorded); onRecorded(recorded);
    window.setTimeout(() => setPhase("done"), 900);
  }

  const frame = selected !== null ? frames[selected] : null;
  const ticket = frame && plan ? plan.tickets[frame.ticket] : null;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase !== "brief" && <LoopStrip token={token} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker who="nolan" text={available ? (first ? pack.copy.first : "Visitors are at the desk again. Each question is a frame on the wall; take them in any order.") : practiceDayLine("That's the reading room's questions answered for today.")} />
      <div className={styles.actions}>
        {available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the reference desk <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && plan && <>
      <div className={styles.frames} role="list" aria-label="Caption frames on the exhibit wall">
        {frames.map((entry, index) => {
          const tile = tiles[index];
          return <button key={index} type="button" role="listitem" className={styles.frame} data-tile={tile.state} aria-pressed={selected === index} disabled={!entry.current}
            onClick={() => setSelected(index)}>
            <strong>{plan.tickets[entry.ticket].customer}</strong>
            <span>{tile.label === "Attendance" ? "Attendance panel" : tile.label}</span>
            <small>{entry.current ? (entry.last ? "Claude carried on" : "Claude stopped") : tileWords[tile.state]}</small>
          </button>;
        })}
      </div>
      {outcome && <p className={styles.outcome} data-correct={outcome.correct}>{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />} <span><Glossed text={outcome.text} />{outcome.note && <><br /><em><Glossed text={outcome.note} /></em></>}</span></p>}
    </>}

    {phase === "work" && plan && (frame?.current && ticket ? <div className={styles.work} ref={workRef}>
      <TurnCard turn={frame.current} who={ticket.customer} line={ticket.line} threads={frame.threads}
        onThreads={(next) => setFrames(frames.map((entry, index) => index === selected ? { ...entry, threads: next } : entry))} />
      <ActionPrompt>{frame.current.stop === "tool_use" ? `Claude stopped to use a tool. Where does ${ticket.customer}'s turn go next?` : `Claude finished. Check the facts above, then decide where ${ticket.customer}'s answer goes.`}</ActionPrompt>
      <div className={styles.moves} role="group" aria-label="Where Claude's turn goes next">
        {answersFor(frame.current).map(({ route, label, detail, spot }) => <button key={route} type="button" className={styles.move} data-spot={spot} onClick={() => move(route)}>
          <strong>{label}</strong><small>{detail}</small>
        </button>)}
      </div>
    </div> : <p className={styles.muted}>{frames.filter(({ current }) => current).length} caption frames are waiting. Pick one on the wall.</p>)}

    {phase === "done" && plan && record && saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Visitors answered right</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>Answers that couldn&apos;t stand up</dt><dd>{record.counts?.stake ?? 0}</dd></div>
        <div><dt>Follow-up owed</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker who="nolan" text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer plan={plan} shifts={saved} record={record} onDone={(next) => { setSaved(next); setRecord(next.shifts.find(({ id }) => id === record.id)!); onRecorded(next); }} />)}
      <div className={styles.actions}>
        {completedShifts(saved).length <= 1 && !practice && <button className="button button-primary" type="button" onClick={onLoop}>Write the desk&apos;s loop card <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { setPhase("brief"); setFrames([]); setToken(null); setOutcome(null); }}>Back to the reading room</button>
      </div>
    </div>}
  </div>;
}

function ExamOffer({ plan, shifts, record, onDone }: { plan: ShiftPlan<string, Turn>; shifts: ShiftState<string>; record: ShiftState<string>["shifts"][number]; onDone: (state: ShiftState<string>) => void }) {
  const questions = useMemo(() => proofFor(content, shifts, plan, record.missed) as ProofQuestion<string>[], [plan, shifts, record]);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const answered = Object.values(record.proof);
  if (answered.length) return <p className={styles.mutedDark}>Exam-style questions: {answered.filter(Boolean).length} of {answered.length} right.</p>;
  if (!open) return <div className={styles.offer}><span><strong>{questions.length} exam-style questions on today&apos;s visitors</strong><small>Optional, not scored. Your scored check is the practice questions in Progress.</small></span>
    <button className="button button-outline" type="button" onClick={() => setOpen(true)}>Try them</button></div>;
  const question = questions[index];
  return <fieldset className={styles.question}>
    <legend>{renderCode(question.prompt)}</legend>
    {question.options.map(([key, text, rationale]) => <label key={key} data-state={checked ? key === question.correct ? "key" : pick === key ? "wrong" : undefined : undefined}>
      <input type="radio" name="wall-question" value={key} checked={pick === key} disabled={checked} onChange={() => setPick(key)} />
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

/** A day on the old panel, played into the room with the frames, the token and (on the opening) the crowd. */
function usePanelPlayback(steps: readonly DayStep<Turn>[] | null, pace: number, crowdOn: boolean, onScene: (scene: RoomReaction | null) => void) {
  const { shown, done, finished, skip } = usePlayback(steps, pace);
  const tiles = useMemo(() => done.map((step) => ({ label: tileLabel(step.customer.item), state: tileForStep(step) })), [done]);
  const token = useMemo<Token>(() => {
    const step = done.at(-1);
    return step ? { id: shown, path: pathForStep(step), harm: step.stake > 0 } : null;
  }, [done, shown]);
  const crowd = crowdOn ? Math.min(10, Math.ceil(shown / 2.6)) : 0;
  useEffect(() => { onScene(sceneOf(tiles, token, crowd)); }, [tiles, token, crowd, onScene]);
  return { shown, done, tiles, token, finished, skip };
}

function WallTiles({ tiles }: { tiles: readonly { label: string; state: Tile }[] }) {
  if (!tiles.length) return null;
  return <div className={styles.miniWall} aria-label="Captions on the wall">
    {tiles.map((tile, index) => <span key={index} className={styles.mini} data-tile={tile.state} title={`${tile.label}: ${tileWords[tile.state] || "in progress"}`}>
      {tile.state === "untraceable" ? "?" : tile.state === "hidden" ? "≠" : tile.state === "curator" ? "I" : tile.state === "threaded" ? <Check size={11} aria-hidden="true" /> : "–"}
    </span>)}
  </div>;
}

function StepLine({ step }: { step: DayStep<Turn> }) {
  const last = step.actions.at(-1)!;
  const wrong = step.actions.find(({ correct }) => !correct);
  const turn = (wrong ?? last).item as Turn;
  const note = wrong ? pack.content.conceptNotes[turn.kind] : null;
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>{step.actions.map(({ route }) => routeLabel(route)).join(" → ")}</span>
    <p><Glossed text={(wrong ?? last).text} /></p>
    {note && <details><summary>Why</summary><p><strong>{pack.people.why(turn.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

function LoopCard({ state, save, onScene, onOpening, footer }: {
  state: MissionRulesState;
  save: (next: MissionRulesState) => void;
  onScene: (scene: RoomReaction | null) => void;
  onOpening: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Rules>(pack.id, state.rules);
  const [steps, setSteps] = useState<readonly DayStep<Turn>[] | null>(null);
  const playback = usePanelPlayback(steps, 900, false, onScene);
  const complete = rulesComplete(anyPack, draft);
  const briefing = useBriefing("setup", !rulesComplete(anyPack, state.rules));

  function run() {
    if (!rulesComplete(anyPack, draft)) return;
    const day = runDay(anyPack, draft as Record<string, string>, normalDay()) as DayResult<Turn>;
    const before = runDay(anyPack, replacedRules(anyPack), normalDay());
    save({ ...state, rules: draft, attempts: [...state.attempts, { id: `normal-${Date.now()}`, day: "normal", date: localDate(), passed: day.correct === day.served, ...tallyOf(day), baseline: tallyOf(before) }] });
    setSteps(day.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!rulesComplete(anyPack, state.rules)} />
    <LoopStrip token={playback.token} />
    {!steps && <>
      <form className={styles.card} onSubmit={(event) => { event.preventDefault(); run(); }}>
        <p className={styles.cardTitle}>Loop card · reference desk</p>
        {pack.rules.kinds.map(({ id, label, detail }) => <fieldset key={id} className={styles.rule}>
          <legend><strong>{label}</strong><small><Glossed text={detail} /></small></legend>
          <div className={styles.routes}>
            {pack.routes.map((route) => <label key={route.id} data-picked={draft[id] === route.id || undefined}>
              <input type="radio" name={`loop-${id}`} value={route.id} checked={draft[id] === route.id} onChange={() => setDraft({ ...draft, [id]: route.id })} />
              {route.label}
            </label>)}
          </div>
        </fieldset>)}
        <div className={styles.actions}>
          <button className="button button-primary" type="submit" disabled={!complete}>Pin up the card and run a normal afternoon <ArrowRight size={16} aria-hidden="true" /></button>
          <p className={styles.muted}>{complete ? "Claude's turns follow this card from now on." : `${pack.rules.kinds.filter(({ id }) => draft[id]).length} of ${pack.rules.kinds.length} lines written.`}</p>
        </div>
      </form>
      {footer}
    </>}
    {steps && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal afternoon: ${steps.length - wrong.length} of ${steps.length} visitors answered the right way.` : `Claude is working the desk on your card… ${playback.shown} of ${steps.length}`}</p>
      <WallTiles tiles={playback.tiles} />
      <ol className={styles.steps}>{playback.done.slice().reverse().map((step, at) => <StepLine key={`${at}-${step.customer.name}`} step={step} />)}</ol>
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole afternoon</button>}
      {playback.finished && <>
        <Speaker who="nolan" text={wrong.length ? `${wrong.length === 1 ? "One visitor" : `${wrong.length} visitors`} went the wrong way. Open each to see the line that sent them there, fix the card, and run it again.` : "Every visitor got an answer they can check. The opening is when it counts: a crowd at the wall, and every caption on it."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Fix the card</button>
            : <button className="button button-primary" type="button" onClick={onOpening}>Go to the exhibit opening <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Edit the card</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function Opening({ state, save, onScene, onLoop, footer, onHeld }: {
  state: MissionRulesState;
  save: (next: MissionRulesState) => void;
  onScene: (scene: RoomReaction | null) => void;
  onLoop: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<Turn> | null>(null);
  const [before, setBefore] = useState<DayResult<Turn> | null>(null);
  const playback = usePanelPlayback(result?.steps ?? null, 700, true, onScene);
  const pending = useRef<MissionRun | null>(null);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  useEffect(() => {
    if (!playback.finished || !pending.current) return;
    const run = pending.current;
    pending.current = null;
    save({ ...state, attempts: [...state.attempts, run] });
    if (run.passed) onHeld?.();
  }, [playback.finished, save, state, onHeld]);

  function start() {
    if (!rulesComplete(anyPack, state.rules)) return;
    const day = runDay(anyPack, state.rules as Record<string, string>, openingDay(), pack.day.limits) as DayResult<Turn>;
    const old = runDay(anyPack, replacedRules(anyPack), openingDay(), pack.day.limits) as DayResult<Turn>;
    pending.current = { id: `big-${Date.now()}`, day: "big", date: localDate(), passed: day.passed, ...tallyOf(day), baseline: tallyOf(old) };
    setBefore(old); setResult(day);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <LoopStrip token={null} />
    <Speaker who="tess" text={pack.day.brief} />
    {held && <p className={styles.note}>Your card held the opening on {heldOn(held.date)}. Run it again any time you change the card.</p>}
    <p className={styles.kicker}>To hold the opening</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open the exhibit <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onLoop}>Check the loop card first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const staffUsed = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const unbacked = playback.tiles.filter(({ state: tile }) => tile === "untraceable" || tile === "hidden").length;
  const limits = pack.day.limits;
  return <div className={styles.body}>
    {guideCard}
    <LoopStrip token={playback.token} />
    <dl className={styles.meters} aria-live="polite">
      <div><dt><Users size={13} aria-hidden="true" /> Visitors</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staffUsed > limits.staffMinutes || undefined}><dt>Iris and Tess</dt><dd>{staffUsed} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={unbacked > 0 || undefined}><dt><BookOpen size={13} aria-hidden="true" /> Unbacked</dt><dd>{unbacked}</dd></div>
    </dl>
    <WallTiles tiles={playback.tiles} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step, at) => <StepLine key={`${at}-${step.customer.name}`} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to noon</button>
    </>}
    {playback.finished && <>
      <ul className={styles.goals} data-judged>{result.goals.map(({ label, passed }) => <li key={label} data-passed={passed}>{passed ? <Check size={15} aria-label="Met" /> : <X size={15} aria-label="Missed" />} {label}</li>)}</ul>
      <Speaker who="tess" text={result.passed ? pack.day.held : pack.day.missed} />
      {before && <p className={styles.note}>{pack.day.replacedName} on the same morning: {before.stake} answers that couldn&apos;t stand up to checking, {before.served - before.correct} visitors sent the wrong way, {before.staffMinutes} min of Iris and Tess&apos;s time.</p>}
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step, at) => <StepLine key={`${at}-${step.customer.name}`} step={step} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the opening again</button>
          : <><button className="button button-primary" type="button" onClick={onLoop}>Fix the loop card</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the opening again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
