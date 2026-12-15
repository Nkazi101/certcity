"use client";

// The application release room as a model rail yard (lib/missions/release-yard.ts; the pack is
// lib/missions/packs/release-yard.ts), on layout A in all three stages (research/mission-briefs/release-yard.md).
//   The yard: things come into the yard one at a time (a release's setting, its test results, its scorecard at the
//     release gate, a check on a live group, a batch of messages). Priya or Simon says what is about to happen, the box
//     shows the thing, and one question about it has three direct answers. Live checks and batches are answered with
//     the room marking where each answer acts (the rollback lever and the gate are on different tracks; the two models
//     are two sidings); the rest act on the train itself. The room shows each arrival before the answer and what the
//     answer did after.
//   The yard rules: five standing rules, one page each (exact versions, how results are measured, the release gate,
//     switching back, which model answers), opening on the old yard's normal Tuesday; then a normal Tuesday on yours.
//   Release day: address-v21 and v22 back through the yard on test set r14, opening on a guess, beside the old yard.
// `?work=panel` keeps the older panel (further down) for comparison. The table in the room answers in 3D
// (lib/scene/railyard-room.ts).
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { DayResult, DayStep } from "../lib/missions/kit";
import { arranged } from "../lib/missions/arrange";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack } from "../lib/missions/kit";
import { consequence, fixtureOf, itemFor, lastGood, releaseYard, wagonShareCents } from "../lib/missions/packs/release-yard";
import type { Concept, Fixture, Route, YardItem } from "../lib/missions/packs/release-yard";
import {
  becauseOf, clueOf, evidenceOf, fixtureName, hintsOf, kindRules, missOf, movesFor, normalDay, oldYard, optionOf, parseYard, placeName, playYard, practise,
  questionOf, releaseDay, ruleOf, ruleOfFixture, yardRules, yardSceneOf, yardToRules,
} from "../lib/missions/release-yard";
import type { Place, RailyardScene, Yard, YardAction, YardRuleId } from "../lib/missions/release-yard";
import { railyardPoint } from "../lib/scene/railyard-room";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanIssue, PlanSample, PlanSetting } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { closestLimit, dayLines, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import styles from "./release-yard-desk.module.css";

const pack = releaseYard as unknown as AnyPack;
type Stage = "yard" | "rules" | "day";
const stageIds = ["yard", "rules", "day"] as const;
const setupKey = "certcity.shift.v1.release-yard-yard";
const tabs: readonly (readonly [Stage, string, string])[] = [["yard", "The yard", "Open"], ["rules", "The yard rules", "After your first day"], ["day", "Release day", "After you set the rules"]];
const routeLabel = (item: YardItem, route: string) => movesFor(item).find((move) => move.route === route)?.label ?? releaseYard.routes.find(({ id }) => id === route)?.label ?? route;

/** Every action of a day's steps, in order, for the room. */
const actionsOf = (steps: readonly DayStep<YardItem>[]): YardAction[] => steps.flatMap((step) => step.actions.map(({ item, route }) => ({ item: item as YardItem, route })));
const reactionOf = (railyard: RailyardScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, railyard });

// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/release-yard.md §1): 2.6 versioned configuration →
// 2.3 integrate configurations into delivery; 5.1 → 5.1 generation mechanics; 2.2 lifecycle → 4.1 design evaluations;
// 5.3 trade-offs → 5.2 select a tier. Without it skillKit drops every lesson link on this dated track. The live group's
// rollback kinds (old 2.2) go to Dec 5.2 "Select a tier and plan releases" (a canary, then promote or roll back), not 4.1:
// the December guide has no canary objective under evaluation design.
const december = { "2.6": "2.3", "5.1": "5.1", "2.2": "4.1", "5.3": "5.2" } as const;
const decemberByConcept = { "window-breach": "5.2", "window-steady": "5.2" } as const;
const skillCopy = { december, decemberByConcept, practise, rule: (concept: string) => ruleOf(concept) };

export function ReleaseYardDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The rule release day sent you back to change, so the yard rules open on it.
  const [ruleFocus, setRuleFocus] = useState<string | null>(null);
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(pack, setupKey);
  const yard = useMemo(() => parseYard(setup), [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, !!yard, !!heldDay(state), stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: Yard, run?: MissionRun) => saveSetup(JSON.stringify(yardToRules(next)), kindRules(next), run), [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { yard: true, rules: counted > 0 || !!yard, day: !!yard };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={releaseYard.track}><section className={styles.desk} aria-labelledby="release-yard-title" data-shift-panel={releaseYard.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${releaseYard.building} · ${releaseYard.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="release-yard-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the rail yard" label="Rail yard stages" />
      {stage === "yard" && <TalkYard shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !yard} stages={nav}
        onClose={onClose} onNext={() => setStage("rules")} currentGuide={!!currentGuide} />}
      {stage === "rules" && <TalkYardRules initial={ruleFocus && yard ? yard : oldYard} configured={!!yard} save={save} onScene={onScene} onDay={() => setStage("day")} footer={progress?.(null)}
        stages={nav} shifts={shifts} focus={ruleFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "day" && yard && <TalkReleaseDay yard={yard} state={state} save={(run) => save(yard, run)} onScene={onScene}
        onRules={(rule) => { setRuleFocus(rule ?? null); setStage("rules"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={releaseYard.track}><section className={styles.desk} aria-labelledby="release-yard-title" data-shift-panel={releaseYard.id}>
    <MissionHeader styles={styles} place={`The office · ${releaseYard.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="release-yard-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the rail yard" label="Rail yard stages" />
    {stage === "yard" && <ByHand shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !yard} onRules={() => setStage("rules")} />}
    {stage === "rules" && <YardRules initial={yard ?? oldYard} configured={!!yard} save={save} onScene={onScene} onDay={() => setStage("day")} footer={progress?.(null)} />}
    {stage === "day" && yard && <ReleaseDay yard={yard} held={heldDay(state)?.date ?? null} save={(run) => save(yard, run)} onScene={onScene} onRules={() => setStage("rules")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the yard, one arrival at a time ---------------------------------------------------------------

const priya = releaseYard.people.setup, simon = releaseYard.people.bigDay;
const personOf = (item: YardItem) => item.from === "simon" ? simon : priya;
/** Where each answer acts in the room. The lever and the gate stand on different tracks; the two sidings are 0.8 apart,
 *  so their labels go opposite ways. */
const pointOf: Record<Place, NonNullable<RoomChoice["place"]>> = {
  lever: { name: placeName.lever, at: railyardPoint("lever"), side: "up", lift: 48 },
  signal: { name: placeName.signal, at: railyardPoint("signal", 2.5), side: "up", lift: 36 },
  opus: { name: placeName.opus, at: railyardPoint("opus"), side: "up", lift: 40 },
  sonnet: { name: placeName.sonnet, at: railyardPoint("sonnet"), side: "down", lift: 40 },
};
const answeredInRoom = (item: YardItem) => fixtureOf(item) === "switch" || fixtureOf(item) === "points";
/** The three answers, in an order of their own for each arrival, so the right one moves around. */
const choicesOf = (item: YardItem): (RoomChoice & { route: string })[] =>
  arranged(item.id, movesFor(item), (move) => move.route).map(({ route, label, detail, place }) => ({ key: route, route, label, detail, place: place ? pointOf[place] : undefined }));
const boxOf = (item: YardItem): WorkModel["item"] => {
  const { kind, headline, raw, lines, papers } = evidenceOf(item);
  return { kind, headline, raw, lines, papers, papersLabel: "More details",
    body: (item.car || item.score) && <details className="work-aid"><summary>Check versions at the gate</summary>
      <p>Live · {lastGood}</p><p>Candidate · <code>{item.train}</code></p>
      {item.car && <p>{item.car.name} · {item.car.reads} · plate {item.car.plate}</p>}
      {item.score && <><p>Tested · <code>{item.score.revision}</code> · minimum 80% per group</p>
        {Object.entries(item.score.slices).map(([name, values]) => <p key={name}>{name} · {values.join(" · ")} of 10 per run</p>)}</>}
    </details> };
};
/** Where to look in the room while a result is read: something in frame above the box. */
const watchOf: Record<Fixture, string> = {
  coupling: "Watch the train on the test bench: its plate shows what Thursday reruns.",
  trials: "Watch the slate by the bench: one bar per run.",
  signal: "Watch the release gate and the train.",
  switch: "Watch the live group's train and the rollback lever.",
  points: "Watch the sidings and the budget on the yard board.",
};
const returningLine = (counted: number) => counted === 1 ? "New today: scorecards reach the release gate, which checks every kind of message against 80%."
  : counted === 2 ? "New today: address-v18 is live for a small group, and Simon checks it every 10 minutes."
  : counted === 3 ? "New today: Simon's batches of messages. Each one needs a model to answer it."
  : "More is coming into the yard: settings, test results, scorecards, live checks and batches.";

function TalkYard({ shifts, onRecorded, onScene, progress, first, stages, onClose, onNext, currentGuide }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; stages: StageNav; onClose: () => void; onNext: () => void; currentGuide: boolean;
}) {
  const counted = completedShifts(shifts).length;
  const story = useMemo<HandStory<YardItem>>(() => ({
    title: "The yard",
    open: "Open the yard",
    intro: "A release is three settings: model, prompt and test set. It goes down the yard in turn: tests, the gate, then live customers. To ship, it must get 80% right on every kind of message.",
    returning: returningLine(counted),
    unit: { one: "arrival", many: "arrivals" },
    conceptOf: (item) => item.kind,
    speaker: (item) => { const who = personOf(item); return { name: who.name, role: who.role, portrait: who.portrait, line: item.line }; },
    box: (item) => boxOf(item),
    question: questionOf,
    // Settings, results and scorecards: three answers that all act on the train. Live checks and batches: the room marks
    // where each answer acts (and where the check or the batch is).
    answers: (item) => answeredInRoom(item) ? [] : choicesOf(item).map(({ key, route, label, detail }) => ({ key, route, label, detail })),
    inRoom: answeredInRoom,
    custom: ({ item, pick }) => {
      if (!answeredInRoom(item)) return undefined;
      const choices = choicesOf(item);
      const flag = item.window ? { label: "Live group", at: railyardPoint("cohort") } : { label: `Batch ${item.wagon!.number}`, at: railyardPoint("messages") };
      return <RoomChoices key={item.id} name={questionOf(item)} choices={choices} flag={flag} onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />;
    },
    hints: (item) => hintsOf(item),
    rightRule: (concept, item) => ruleOf(concept, item),
    missNote: (item, _concept, route) => missOf(item, route),
    why: (_concept, item) => personOf(item),
    clue: (concept) => clueOf[concept as Concept],
    watch: (item) => watchOf[fixtureOf(item)],
    nextLabel: "Next arrival",
    readings: (done) => {
      const outcomes = done.map(({ item, route }) => ({ item, route, outcome: consequence(item, route as Route) }));
      const stake = outcomes.filter(({ outcome }) => outcome.stake).length;
      const batches = outcomes.filter(({ item }) => item.wagon);
      const spend = batches.reduce((total, { route, outcome }) => total + (releaseYard.day.routeCents[route as Route] ?? 0) + (outcome.cents ?? 0), 0);
      const budget = batches.reduce((total, { item }) => total + wagonShareCents(item.wagon!), 0);
      return [
        ...(stake ? [{ label: "", value: `${stake} sent wrong addresses`, bad: true }] : []),
        ...(batches.length ? [{ label: "routing", value: formatCents(spend), of: formatCents(budget), bad: spend > budget }] : []),
      ];
    },
    scene: ({ done, current, reviewing }) => reactionOf(yardSceneOf(done.map(({ item, route }) => ({ item, route })), !reviewing && current ? current.item : null)),
    next: "Write the yard rules",
    skills: skillCopy,
  }), [counted]);
  return <TalkHand<YardItem> pack={pack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={onScene} progress={progress}
    first={first} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

// ---- Layout A, stage 2: the yard rules, one per page -----------------------------------------------------------------

type Page = { line: string; question: string; hint: string; skill: Concept; room: string; samples: readonly (readonly [Concept, number])[] };
/** Each rule in Priya's words, in the order an arrival meets them. The samples are for kinds not met yet (TalkPlan's
 *  `met` leaves out the rest). */
const pageCopy: Record<YardRuleId, Page> = {
  couplings: { skill: "loose-car", room: "the settings on the train", samples: [["loose-car", 3]],
    line: "Last week the bench ran whatever each setting said. Wednesday's changes meant Thursday's rerun tested something else.",
    question: "Which settings get an exact version before the bench runs?", hint: "Think of `default` on the model setting. What did Thursday's rerun test?" },
  trials: { skill: "no-spread", room: "the test bench", samples: [["no-spread", 1]],
    line: "Last week a release passed on the notebook's results, then scored far lower when Thursday's review reran it. Nobody could say which score was real.",
    question: "When does a test result count?", hint: "Remember the results with one run per example. Could anyone tell whether that score was real?" },
  signal: { skill: "slice-under", room: "the release gate", samples: [["slice-under", 1]],
    line: "Last month a release went out because routine messages looked great. Customers who sent corrections got wrong addresses for a day. The contract's bar is 80%.",
    question: "What must a scorecard show before the gate opens?", hint: "Picture a scorecard where routine looks fine and one smaller kind is far under. Which rule stops it, and which lets it through?" },
  rollback: { skill: "window-breach", room: "the rollback lever", samples: [["window-breach", 0]],
    line: "Simon checks each live group every 10 minutes. This rule decides when a group switches back, and to which prompt.",
    question: "When does the live group switch back, and to what?", hint: "In the check where corrections fell to 47%, what was overall? And which prompt is “the newest” while v18 is live?" },
  points: { skill: "flagged", room: "the routing points", samples: [["flagged", 0], ["routine", 1]],
    line: "Every batch goes to Opus today, and the day runs over budget. Simon's trial: Sonnet gets 92% of routine messages and 52% of corrections; Opus 94% and 90%, at twice the price. A matching rule flags messages that look like corrections.",
    question: "Which messages go to Opus, and which to Sonnet?", hint: "A flagged batch of corrections and a long routine batch: which model clears 80% on each, and what does each cost?" },
};
const ruleOrder = yardRules.map(({ id }) => id);
const ruleNames = Object.fromEntries(yardRules.map(({ id, label }) => [id, label])) as Record<YardRuleId, string>;
const fixtureOfRule = Object.fromEntries(yardRules.map(({ id, fixture }) => [id, fixture])) as Record<string, Fixture>;
/** The rule a wrong arrival points back to, and why, in the rule's own words. */
const blameFor = (yard: Yard) => (step: DayStep<YardItem>) => {
  const item = step.actions.at(-1)!.item as YardItem;
  return { setting: ruleOfFixture[fixtureOf(item)], because: becauseOf(item, yard) };
};
/** A run's misses, one entry per rule, each in the rule's own words ("Your gate let address-v18 through with Corrections
 *  at 47%."): the day's result text is already played in the room, and five rules with both don't fit the box at
 *  1440×900 without scrolling. */
function compactIssues(issues: readonly PlanIssue[]): PlanIssue[] {
  const bySetting = new Map<string, PlanIssue>();
  for (const issue of issues) {
    const entry = bySetting.get(issue.setting);
    if (entry) entry.count += issue.count;
    else bySetting.set(issue.setting, { ...issue, what: issue.because || issue.what, because: "" });
  }
  return [...bySetting.values()];
}
/** A run's numbers: wrong addresses once there are any, and routing spend against the budget for the batches seen. */
function runLines(steps: readonly DayStep<YardItem>[]) {
  const stake = steps.reduce((sum, step) => sum + step.stake, 0);
  const batches = steps.filter((step) => (step.actions[0].item as YardItem).wagon);
  const spend = batches.reduce((sum, step) => sum + step.spendCents, 0);
  const budget = batches.reduce((sum, step) => sum + wagonShareCents((step.actions[0].item as YardItem).wagon!), 0);
  return [
    ...(batches.length ? [{ label: "routing", value: formatCents(spend), of: formatCents(budget), bad: spend > budget }] : []),
    ...(stake ? [{ label: "", value: `${stake} wrong-address ${stake === 1 ? "release" : "releases"}`, bad: true }] : []),
  ];
}

function TalkYardRules({ initial, configured, save, onScene, onDay, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Yard; configured: boolean; save: (next: Yard, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onDay: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Yard>(pack.id, initial);
  const [ran, setRan] = useState<{ yard: Yard; result: DayResult<YardItem> } | null>(null);
  const [view, setView] = useState<Fixture | null>(null);
  // The old yard's Tuesday, played in the room while its result is read (a first visit opens on it).
  const [preview, setPreview] = useState(false);
  const playback = usePlayback(ran?.result.steps ?? null, 800);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(pack, skillCopy, currentGuide), [currentGuide]);
  const old = useMemo(() => playYard(oldYard, normalDay()), []);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const scene = useMemo(() => ran ? yardSceneOf(actionsOf(playback.done)) : preview ? yardSceneOf(actionsOf(old.steps)) : yardSceneOf([], null, view),
    [ran, playback.done, preview, old, view]);
  useEffect(() => { onScene(reactionOf(scene)); }, [scene, onScene]);
  const onView = useCallback((rule: string) => { setPreview(false); setView(fixtureOfRule[rule] ?? null); }, []);
  function run() {
    const { result, run: saved } = workDay<YardItem>(pack, "normal", normalDay(), (customers, limits) => playYard(draft, customers, limits), (customers, limits) => playYard(oldYard, customers, limits));
    save(draft, saved);
    setRan({ yard: draft, result });
  }
  const settings: PlanSetting[] = yardRules.map(({ id, label, options }) => {
    const page = pageCopy[id];
    const samples: PlanSample[] = page.samples.map(([concept, pick]) => ({ ...boxOf(itemFor(concept, pick)), concept }));
    return {
      id, name: label, room: page.room, line: page.line, question: page.question, hints: [page.hint],
      skill: { code: kit.objectiveOf(page.skill), name: kit.tag(page.skill).name },
      options: options.map(({ id: option, label: name, detail, code }) => ({ id: option, label: name, detail, code })),
      picked: draft[id], today: oldYard[id], sample: samples,
    };
  });
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  return <>
    {briefing.open && <MissionBriefing pack={pack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The yard rules" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} start={0} onView={onView} met={met}
      job={pack.guide?.setup ? { goal: pack.guide.setup.goal, steps: pack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: priya.name, role: priya.role, portrait: priya.portrait }}
      words={{ run: "Run a normal Tuesday on these rules", rerun: "Run Tuesday again", next: "Go to release day", skip: "Show the whole day", today: "The old yard",
        room: "In the yard", change: "Change the yard rules", old: "Run the old yard", begin: "Write the yard rules" }}
      opening={configured ? undefined : {
        before: "This is how the yard ran last week, on the notebook's setup. Run a normal Tuesday on it and see where it goes wrong.",
        say: `The old yard on a normal Tuesday: ${old.correct} of ${old.served} handled right. Each miss names the rule behind it.`,
        lines: runLines(old.steps), issues: compactIssues(groupIssues(old.steps, ruleOrder, blameFor(oldYard))), onRun: () => setPreview(true),
      }}
      settings={settings}
      onPick={(rule, value) => setDraft((yard) => ({ ...yard, [rule]: value }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: runLines(playback.done),
        say: !playback.finished ? "The yard is running on your rules. Watch each release move down the tracks."
          : wrong.length ? `A normal Tuesday: ${ran.result.correct} of ${ran.result.served} handled right. Each miss names the rule that sent it.`
          : "Every arrival went the right way today. Release day brings two releases back on a new test set, two live groups and ten batches." } : null}
      issues={ran && playback.finished ? compactIssues(groupIssues(ran.result.steps, ruleOrder, blameFor(ran.yard))) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onDay} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: release day ----------------------------------------------------------------------------------

const staff = "Priya and Simon's time";
const dayWords: DayWords = { who: "Priya and Simon", budget: "The routing budget", spend: "routing" };

function TalkReleaseDay({ yard, state, save, onScene, onRules, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  yard: Yard; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onRules: (rule?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [day, setDay] = useState<{ result: DayResult<YardItem>; old: DayResult<YardItem> } | null>(null);
  const playback = usePlayback(day?.result.steps ?? null, 550);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(pack, skillCopy, currentGuide), [currentGuide]);
  const limits = releaseYard.day.limits;
  const scene = useMemo(() => yardSceneOf(actionsOf(playback.done)), [playback.done]);
  useEffect(() => { onScene(reactionOf(scene)); }, [scene, onScene]);
  function start() {
    const { result, old, run } = workDay<YardItem>(pack, "big", releaseDay(), (customers, given) => playYard(yard, customers, given), (customers, given) => playYard(oldYard, customers, given));
    pending.current = run;
    setDay({ result, old });
  }
  const guesses = limitGuesses(limits, staff, [{ id: "stake", label: "Wrong addresses", detail: "A release or a live group sends customers wrong addresses" }], dayWords);
  const latest = playback.done.at(-1);
  const finished = day && playback.finished ? (() => {
    const { result, old } = day;
    const closest = closestLimit(result, limits, staff, [{ id: "stake", share: result.stake ? 2 : 0, text: result.stake ? `${result.stake} releases sent wrong addresses.` : "" }], dayWords);
    return {
      passed: result.passed,
      headline: old.stake > 0 && result.stake === 0
        ? <span>The old yard let <strong>{old.stake}</strong> releases send wrong addresses and spent <strong>{formatCents(old.spendCents)}</strong> of {formatCents(limits.spendCents)}. Yours sent none, for {formatCents(result.spendCents)}.</span>
        : <span>Your yard held release day.</span>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} handled right` }, ...dayLines(result.steps, limits, staff, "wrong-address releases", dayWords)],
      old: `The old yard on the same day: ${old.served - old.correct} of ${old.served} handled wrong, ${old.stake} wrong-address releases, ${old.staffMinutes} minutes of Priya and Simon's time, ${formatCents(old.spendCents)} on routing.`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals,
      issues: compactIssues(groupIssues(result.steps, ruleOrder, blameFor(yard))),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={pack} stage="bigDay" started={!!day} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Release day" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={pack.guide?.bigDay ? { goal: pack.guide.bigDay.goal, steps: pack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={ruleNames}
      words={{ running: "The yard runs on your rules. Nobody touches a control.", skip: "Skip to the evening", again: "Run release day again", goals: "To hold the day",
        plan: "Your yard rules", change: "Change the yard rules", guess: "Before it runs: which will your rules come closest to?", guessNote: "A guess, not a score. Picking one opens the yard." }}
      person={{ name: simon.name, role: simon.role, portrait: simon.portrait, line: finished ? (finished.passed ? releaseYard.day.held : releaseYard.day.missed) : releaseYard.day.brief }}
      before={day ? null : { goals: goalLabels(pack),
        plan: yardRules.map(({ id, label }) => ({ name: label, value: optionOf(id, yard[id])?.label ?? "" })),
        note: held ? `Your yard held release day on ${heldOn(held.date)}. Run it again any time you change the rules.` : undefined,
        guesses, onGuess: (id) => { setGuess(id); start(); } }}
      running={day && !playback.finished ? { lines: dayLines(playback.done, limits, staff, "wrong-address releases", dayWords), shown: playback.shown, total: day.result.served,
        latest: latest ? `${latest.customer.name}: ${latest.actions.at(-1)!.text}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setDay(null); setGuess(null); }} onPlan={(rule) => onRules(rule)} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel) -------------------------------------------------------------------------------------

function useYardScene(actions: readonly YardAction[], onScene: (scene: RoomReaction | null) => void) {
  const scene = useMemo(() => yardSceneOf(actions), [actions]);
  useEffect(() => { onScene(reactionOf(scene)); }, [scene, onScene]);
  return scene;
}

function Who({ item }: { item: YardItem }) {
  const person = item.from === "simon" ? releaseYard.people.bigDay : releaseYard.people.setup;
  return <Speaker styles={styles} person={person} text={item.line} />;
}

/** The arrival as an enamel plate: where it stands in the yard, and its readings. */
function Arrival({ item, back }: { item: YardItem; back?: boolean }) {
  const card = releaseYard.card(item);
  const papers = releaseYard.context?.({ items: [item] } as never) ?? [];
  return <article className={styles.card} data-fixture={fixtureOf(item)}>
    <p className={styles.cardHead}><span>{fixtureName[fixtureOf(item)]}</span>{back ? "Back from the trial track" : card.heading}</p>
    <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd>{value}</dd></div>)}</dl>
    {papers.length > 0 && <details className={styles.papers}><summary>{papers.map(({ title }) => title).join(" · ")}</summary>
      {papers.map((paper) => <p key={paper.title}><strong>{paper.title}.</strong> <Glossed text={paper.text} /></p>)}</details>}
  </article>;
}

/** A compact reading of the yard beside the 3D table: the train's plates, the signal, the cohort and the budget. */
function YardStrip({ scene }: { scene: RailyardScene }) {
  return <dl className={styles.strip} aria-label="The yard now">
    <div><dt>Eval track</dt><dd>{scene.train ? `${scene.train}${scene.trainAt === "held" ? " · held" : scene.trainAt === "production" ? " · to production" : ""}` : "empty"}</dd></div>
    <div data-bad={scene.cohort.alarm || undefined}><dt>Cohort</dt><dd>{scene.cohort.prompt ?? "no window yet"}</dd></div>
    <div data-bad={scene.production.bad || undefined}><dt>Production</dt><dd>{scene.production.prompt}</dd></div>
    <div data-bad={(scene.budget > 0 && scene.spend > scene.budget) || undefined}><dt>Budget</dt><dd>{scene.budget ? `${formatCents(scene.spend)} / ${formatCents(scene.budget)}` : "no wagons yet"}</dd></div>
  </dl>;
}

const carName: Record<NonNullable<YardItem["car"]>["name"], string> = { model: "model car", prompt: "prompt car", eval: "eval-set car" };

/** The question at the fixture in front of you, naming the train, the cohort or the wagon. */
function promptFor(item: YardItem, back?: boolean) {
  switch (fixtureOf(item)) {
    case "coupling": return `${item.train}'s ${carName[item.car!.name]} reads “${item.car!.reads}”. How does it couple onto the train?`;
    case "trials": return `${back ? "The new trial result" : "A trial result"} for ${item.train} is in. Where does it go next?`;
    case "signal": return `${item.train}'s scorecard is at the signal. What does the signal show?`;
    case "switch": return `The ${item.window!.at} window for the ${item.window!.cohort} cohort is in. What happens at the rollback switch?`;
    case "points": return `Wagon ${item.wagon!.number} is at the routing points with ${item.wagon!.messages} messages. Which siding does it take?`;
  }
}

// ---- Stage 1: the yard, by hand --------------------------------------------------------------------------------------

type Open = { ticket: number; current: YardItem; back?: boolean };

function ByHand({ shifts, onRecorded, onScene, progress, first, onRules }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onRules: () => void;
}) {
  const day = useHandDay<YardItem>(pack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [open, setOpen] = useState<Open[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [actions, setActions] = useState<YardAction[]>([]);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string; who?: string } | null>(null);
  const workRef = useRef<HTMLDivElement>(null);
  const scene = useYardScene(actions, onScene);
  useEffect(() => { if (selected !== null) workRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [selected]);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && day.available);

  function start(practice: boolean) {
    const plan = day.start(practice);
    setOpen(plan.tickets.map((ticket, index) => ({ ticket: index, current: ticket.items[0] })));
    setSelected(null); setActions([]); setOutcome(null); setPhase("work");
  }

  function act(route: string) {
    if (selected === null) return;
    const entry = open[selected];
    const item = entry.current;
    const result = day.decide(entry.ticket, item, route);
    setActions((current) => [...current, { item, route }]);
    const note = result.correct ? null : releaseYard.content.conceptNotes[item.kind];
    setOutcome({ correct: result.correct, text: result.text, note: note ? `${note.title}. ${note.note}` : undefined, who: note ? releaseYard.people.why(item.kind).name.split(" ")[0] : undefined });
    const follow = result.correct ? result.follow : undefined;
    const remaining = follow ? open.map((other, index) => index === selected ? { ...other, current: follow, back: fixtureOf(item) === "trials" } : other)
      : open.filter((_, index) => index !== selected);
    setOpen(remaining);
    setSelected(follow ? selected : null);
    if (remaining.length) return;
    day.finish();
    window.setTimeout(() => setPhase("done"), 900);
  }

  const entry = selected !== null ? open[selected] : null;
  const briefingDialog = briefing.open && <MissionBriefing pack={pack} stage="hand" started={phase !== "brief"} onStart={() => start(!day.available)} onClose={briefing.hide} />;
  if (phase === "brief") return <div className={styles.body}>
    {briefingDialog}
    <Speaker styles={styles} person={releaseYard.people.brief} text={day.available ? "Trains are coming in. Each arrival waits at its place in the yard until you work it." : practiceDayLine("That's today's yard handled.")} />
    <div className={styles.actions}>
      {day.available
        ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the rail yard <ArrowRight size={16} aria-hidden="true" /></button>
        : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
      <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
    </div>
    {progress?.(null)}
  </div>;

  if (phase === "done" && day.plan && day.record && day.saved) return <div className={styles.body}>
    {briefingDialog}
    <dl className={styles.summary}>
      <div><dt>Right calls</dt><dd>{day.record.correct}/{day.record.served}</dd></div>
      <div><dt>{releaseYard.copy.stakeLabel}</dt><dd>{day.record.counts?.stake ?? 0}</dd></div>
      <div><dt>Cleanup owed</dt><dd>{day.record.callbackMinutes} min</dd></div>
    </dl>
    <Speaker styles={styles} person={releaseYard.people.summary} text={day.record.callbackMinutes ? releaseYard.copy.closingSome(day.record.callbackMinutes) : releaseYard.copy.closingClean} />
    {progress?.(<ExamOffer pack={pack} plan={day.plan} shifts={day.saved} record={day.record} onDone={day.afterQuestions} noun="today's yard" />)}
    <div className={styles.actions}>
      {day.firstCounted && <button className="button button-primary" type="button" onClick={onRules}>Write the yard rules <ArrowRight size={16} aria-hidden="true" /></button>}
      <button className="button button-text" type="button" onClick={() => { setPhase("brief"); setActions([]); setOpen([]); setOutcome(null); day.reset(); }}>{releaseYard.copy.back}</button>
    </div>
  </div>;

  return <div className={styles.body}>
    {briefingDialog}
    {phase === "work" && <StageGuideCard guide={pack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "work" && <div className={styles.arrivals} role="list" aria-label="Arrivals waiting">
      {open.map((other, index) => <button key={other.ticket} type="button" role="listitem" className={styles.arrival} data-fixture={fixtureOf(other.current)} aria-pressed={selected === index} onClick={() => { setSelected(index); setOutcome(null); }}>
        <strong>{fixtureName[fixtureOf(other.current)]}</strong><span>{other.back ? "Back from the trial track" : other.current.label}</span>
      </button>)}
    </div>}
    {outcome && <p className={styles.outcome} data-correct={outcome.correct} aria-live="polite">{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
      <span><Glossed text={outcome.text} />{outcome.note && <><br /><em>{outcome.who}: <Glossed text={outcome.note} /></em></>}</span></p>}
    {phase === "work" && (entry ? <div className={styles.work} ref={workRef}>
      <Who item={entry.current} />
      <Arrival item={entry.current} back={entry.back} />
      <ActionPrompt>{promptFor(entry.current, entry.back)}</ActionPrompt>
      <div className={styles.controls} role="group" aria-label={`${fixtureName[fixtureOf(entry.current)]} controls`} data-fixture={fixtureOf(entry.current)}>
        {arranged(entry.current.id, movesFor(entry.current), (move) => move.route).map((move) => <button key={move.route} type="button" className={styles.control} data-route={move.route} onClick={() => act(move.route)}>{move.label}</button>)}
      </div>
    </div> : <p className={styles.muted}>{open.length} {open.length === 1 ? "arrival is" : "arrivals are"} waiting in the yard. Pick one.</p>)}
    <YardStrip scene={scene} />
  </div>;
}

// ---- A day on the yard rules, step by step ---------------------------------------------------------------------------

function StepLine({ step }: { step: DayStep<YardItem> }) {
  const wrong = step.actions.find(({ correct }) => !correct);
  const shown = wrong ?? step.actions.at(-1)!;
  const item = shown.item as YardItem;
  const note = wrong ? releaseYard.content.conceptNotes[item.kind] : null;
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>{step.actions.map(({ item: acted, route }) => routeLabel(acted as YardItem, route)).join(" → ")}</span>
    <p><Glossed text={shown.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{releaseYard.people.why(item.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

/** The yard rules as the config files hold them, one line per fixture. */
function RulesCard({ yard, title }: { yard: Yard; title: string }) {
  return <div className={styles.rulesCard}>
    <p className={styles.kicker}>{title}</p>
    <ul>{yardRules.map(({ id, label }) => { const option = optionOf(id, yard[id]); return <li key={id}><span>{label}</span><strong>{option?.label}</strong></li>; })}</ul>
  </div>;
}

// ---- Stage 2: the yard rules -----------------------------------------------------------------------------------------

function YardRules({ initial, configured, save, onScene, onDay, footer }: {
  initial: Yard;
  configured: boolean;
  save: (next: Yard, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onDay: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Yard>(pack.id, initial);
  const [steps, setSteps] = useState<readonly DayStep<YardItem>[] | null>(null);
  const playback = usePlayback(steps, 800);
  const actions = useMemo(() => actionsOf(playback.done), [playback.done]);
  const scene = useYardScene(actions, onScene);
  const briefing = useBriefing("setup", !configured);
  const guideCard = <>
    {briefing.open && <MissionBriefing pack={pack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={pack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
  </>;

  function run() {
    const { result, run: saved } = workDay(pack, "normal", normalDay(), (customers, limits) => playYard(draft, customers, limits));
    save(draft, saved);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  if (!steps) return <div className={styles.body}>
    {guideCard}
    <ActionPrompt>For each place in the yard, pick the rule it follows on release day.</ActionPrompt>
    <div className={styles.rules}>
      {yardRules.map(({ id, label, detail, fixture, options }) => <fieldset key={id} className={styles.rule} data-fixture={fixture}>
        <legend><strong>{label}</strong><small>{detail}</small></legend>
        <div className={styles.options}>
          {options.map((option) => <label key={option.id} data-picked={draft[id] === option.id || undefined}>
            <input type="radio" name={`yard-${id}`} value={option.id} checked={draft[id] === option.id} onChange={() => setDraft({ ...draft, [id]: option.id } as Record<YardRuleId, string>)} />
            <span><strong>{option.label}</strong><small>{option.detail}</small>{option.code && <code>{option.code}</code>}</span>
          </label>)}
        </div>
      </fieldset>)}
    </div>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={run}>Run a normal Tuesday on these rules <ArrowRight size={16} aria-hidden="true" /></button>
    </div>
    {footer}
  </div>;

  return <div className={styles.body}>
    {guideCard}
    <YardStrip scene={scene} />
    <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal Tuesday: ${steps.length - wrong.length} of ${steps.length} arrivals got the right call.` : `The yard is working on your rules… ${playback.shown} of ${steps.length}`}</p>
    {!playback.finished && <>
      <ol className={styles.steps}>{playback.done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole day</button>
    </>}
    {playback.finished && <>
      {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>}
      <Speaker styles={styles} person={releaseYard.people.setup} text={wrong.length ? `${wrong.length === 1 ? "One arrival" : `${wrong.length} arrivals`} went the wrong way. Open each to see which rule sent it there, change the rule, and run the day again.` : "Every arrival got the right call. Release day is when it counts: two candidates, both cohorts and a full day of messages on $6.30."} />
      <div className={styles.actions}>
        {wrong.length
          ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the yard rules</button>
          : <button className="button button-primary" type="button" onClick={onDay}>Go to release day <ArrowRight size={16} aria-hidden="true" /></button>}
        {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the yard rules</button>}
      </div>
      {footer}
    </>}
  </div>;
}

// ---- Stage 3: release day --------------------------------------------------------------------------------------------

function ReleaseDay({ yard, held, save, onScene, onRules, footer, onHeld }: {
  yard: Yard;
  held: string | null;
  save: (run: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onRules: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<YardItem> | null>(null);
  const [before, setBefore] = useState<DayResult<YardItem> | null>(null);
  const playback = usePlayback(result?.steps ?? null, 550);
  const actions = useMemo(() => actionsOf(playback.done), [playback.done]);
  const scene = useYardScene(actions, onScene);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const limits = releaseYard.day.limits;
  const briefing = useBriefing("bigDay", !held);

  function start() {
    const { result: day, old, run } = workDay(pack, "big", releaseDay(), (customers, given) => playYard(yard, customers, given));
    pending.current = run;
    setBefore(old); setResult(day);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={pack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={pack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker styles={styles} person={releaseYard.people.bigDay} text={releaseYard.day.brief} />
    {held && <p className={styles.note}>Your yard held release day on {heldOn(held)}. Run it again any time you change the rules.</p>}
    <RulesCard yard={yard} title="Your yard rules" />
    <p className={styles.kicker}>To hold the day</p>
    <ul className={styles.goals}>{goalLabels(pack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open the yard for release day <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onRules}>Check the yard rules first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const wrongAddresses = done.reduce((sum, step) => sum + step.stake, 0);
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Arrivals</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Priya and Simon's time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Routing spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={wrongAddresses > 0 || undefined}><dt>Wrong-address trains</dt><dd>{wrongAddresses}</dd></div>
    </dl>
    <YardStrip scene={scene} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to the evening</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals} styles={styles} />
      <Speaker styles={styles} person={releaseYard.people.bigDay} text={result.passed ? releaseYard.day.held : releaseYard.day.missed} />
      {before && <table className={styles.compare}>
        <caption>The same release day, side by side</caption>
        <thead><tr><th scope="col" /><th scope="col">Your yard</th><th scope="col">{releaseYard.day.replacedName}</th></tr></thead>
        <tbody>
          <tr><th scope="row">Wrong calls</th><td>{result.served - result.correct}</td><td>{before.served - before.correct}</td></tr>
          <tr><th scope="row">Wrong-address trains</th><td>{result.stake}</td><td>{before.stake}</td></tr>
          <tr><th scope="row">Cleanup</th><td>{result.staffMinutes} min</td><td>{before.staffMinutes} min</td></tr>
          <tr><th scope="row">Routing spend</th><td>{formatCents(result.spendCents)}</td><td>{formatCents(before.spendCents)}</td></tr>
        </tbody>
      </table>}
      <div className={styles.twoYards}>
        <RulesCard yard={yard} title="Your yard" />
        <RulesCard yard={oldYard} title={releaseYard.day.replacedName} />
      </div>
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button>
          : <><button className="button button-primary" type="button" onClick={onRules}>Change the yard rules</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
