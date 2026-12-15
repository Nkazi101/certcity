"use client";

// Jefferson Market Hall's cost-control room as a merchant's counter with a balance scale (lib/missions/market-scales.ts;
// the pack is lib/missions/packs/market-scales.ts; brief research/mission-briefs/market-scales.md), on layout A in all
// three stages. By hand, Cal or Inez brings one thing to the counter and says what is about to happen; the box shows the
// thing, one question has three answers, and each answer acts somewhere in the room: sealed in the sack, on the pan, on
// the shelf, a candidate file into the test tray, the grade plate, CI's gauge or the price board. Then the weights card,
// one line per page, weighs a normal morning beside build 53; then March volume (45,000 reviews), opening on a guess
// about which limit the card comes closest to. The scale, the tray, the gauge and the price board answer in 3D
// (lib/scene/scales-room.ts). `?work=panel` keeps the older panel.
import { useSetupDraft } from "./use-activity-draft";
import { ArrowRight, Check, FastForward, RotateCcw, Scale, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { lanes, marketScales as pack, money, parts, soundRequest, weigh } from "../lib/missions/packs/market-scales";
import type { Concept, Route, Weight } from "../lib/missions/packs/market-scales";
import {
  answersFor, boardRow, build53Recipe, clues, emptyRecipe, evidenceOf, hintsOf, kindRules, marchVolume, missOf, normalMorning, optionOf, parseRecipe,
  placeOf, playRecipe, practise, questionOf, readingFor, readingOfRecipe, recipeBill, recipeComplete, recipeToRaw, ruleOf, settingAtFault, slotIds, slots,
  stepRow, watchOf,
} from "../lib/missions/market-scales";
import type { BoardRow, Place, Reading as ScaleReadingData, Recipe, ScalesScene, Slot } from "../lib/missions/market-scales";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { scalesPoint } from "../lib/scene/scales-room";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSample, PlanSetting, RunLine } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { dayLines, groupIssues, talkLayout } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import type { Reading } from "./missions/work";
import styles from "./scales-desk.module.css";

type Stage = "scales" | "card" | "march";
const stageNames = ["scales", "card", "march"] as const;
const anyPack = pack as unknown as AnyPack;
const cardKey = "certcity.shift.v1.market-scales-card";
const inez = pack.people.brief;
const cal = pack.people.setup;
const people = { inez, cal };
const personOf = (from: Weight["from"]) => people[from];
const tabs: readonly (readonly [Stage, string, string])[] = [["scales", "The scales", "Open"], ["card", "The weights card", "After your first day"], ["march", "March volume", "After a normal morning balances"]];

// Guide v1.1 code → the December 7, 2026 guide (brief §1). Old 4.2 (evaluation) is December 4.1, old 4.5 (cost and
// latency) is 4.6. The month-end audit's context lifecycle is December 2.6, whatever its old code.
// v1.1 → December 2026 guide. v1.1 4.5 (metric coverage) is December 4.1; 4.2 (test files) stays 4.2. The CI item is a
// missing metric dimension (4.1), the audit is context lifecycle (2.6), and the test files derive evaluations (4.2).
const december = { "2.1": "2.1", "2.4": "2.4", "2.5": "2.5", "4.2": "4.2", "4.5": "4.1" } as const;
const skillCopy = { december, decemberByConcept: { lifecycle: "2.6", "cache-field": "4.1", signed: "4.2", draft: "4.2" }, practise, rule: (concept: string) => ruleOf(concept) };

/** What the stake counts: reviews that cost more than they should, or broke one of Inez's limits. */
const overWords = "overspent or past a limit";
const sceneOf = (scales: ScalesScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, scales });
const isFile = (item: Weight) => item.kind === "signed" || item.kind === "draft";
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** The three candidate files in the order the answers show them. */
const shownCandidates = (item: Weight) => answersFor(item).map(({ route }) => item.candidates!.find((entry) => entry.route === route)!.entry).map(({ id, stamp }) => ({ id, stamp }));

/** Short words for each line of the card (the plan summary and the price board). */
const short: Record<Slot, Record<string, string>> = {
  sack: { "policy-rubric": "Policy, then rubric", "vendor-first": "Vendor ID first", automatic: "Automatic caching", "context-inside": "Records inside the start" },
  pan: { records: "Verified records", transcript: "Full transcript", summary: "Last week's summary", folder: "Whole folder" },
  model: { "claude-opus-5-5": "Opus", "claude-sonnet-5-5": "Sonnet", "claude-haiku-5-5": "Haiku" },
  tray: { pairs: "15, 16, 19 and 12", clean: "11, 12, 14 and 17", "no-draft": "15, 20, 16 and 12", "draft-approved": "15, 19 approved, 16, 12" },
  gauge: { "cache-read": "Cache reads", input: "Fresh input", bill: "Cost per call", latency: "Latency" },
  long: { clear: "Clear old results", compact: "Compaction", memory: "Memory folder", keep: "Keep everything" },
};
const shortOf = (recipe: Recipe, id: Slot) => recipe[id] ? short[id][recipe[id]!] ?? optionOf(id, recipe[id])?.label ?? "—" : "Not written";
const cardRows = (recipe: Recipe): BoardRow[] => slots.map(({ id, label }) => ({ label, value: shortOf(recipe, id), bad: false }));
const pageNames: Record<string, string> = Object.fromEntries(slots.map(({ id, label }) => [id, label]));

export function ScalesDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page March sent you back to change, so the card opens on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, cardKey);
  const saved = useMemo(() => parseRecipe(setup), [setup]);
  const recipe = saved && recipeComplete(saved) ? saved : null;
  const counted = shifts ? completedShifts(shifts).length : 0;
  const held = heldDay(state);
  // March opens once the saved card's latest normal morning balanced (or March already held on it).
  const lastMorning = state?.attempts.filter(({ day }) => day === "normal").at(-1);
  const marchOpen = !!recipe && (!!lastMorning?.passed || !!held);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, marchOpen, !!held, stageNames);
  useEffect(() => () => onScene(null), [onScene]);
  // Whether the card was saved this visit: a card from an earlier visit opens on build 53's lines (a replay is decided
  // again, the learner's last choice marked); one saved this visit opens as the learner left it.
  const [savedNow, setSavedNow] = useState(false);
  const save = useCallback((next: Recipe, run?: MissionRun) => { setSavedNow(true); saveSetup(recipeToRaw(next), kindRules(next), run); }, [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { scales: true, card: counted > 0 || !!saved, march: marchOpen };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    const replay = !!saved && !savedNow && !pageFocus;
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="scales-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · Merchant's scales`} title={tabs.find(([id]) => id === stage)![1]} titleId="scales-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the scales" label="Market Hall stages" />
      {stage === "scales" && <TalkHand<Weight> pack={anyPack} story={scalesStory} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
        first={!counted && !saved} stages={nav} onClose={onClose} onNext={() => setStage("card")} currentGuide={!!currentGuide} />}
      {stage === "card" && <TalkCard initial={saved ?? emptyRecipe()} configured={!!recipe} replay={replay} save={save} onScene={onScene} onMarch={() => setStage("march")}
        footer={progress?.(null)} stages={nav} shifts={shifts} focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "march" && recipe && <TalkMarch recipe={recipe} state={state} save={(run) => save(recipe, run)} onScene={onScene}
        onCard={(page) => { setPageFocus(page ?? null); setStage("card"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="scales-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · Merchant's scales`} title={tabs.find(([id]) => id === stage)![1]} titleId="scales-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the scales" label="Market Hall stages" />
    {stage === "scales" && <TheScales shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !saved} onCard={() => setStage("card")} />}
    {stage === "card" && <WeightsCard initial={saved ?? emptyRecipe()} configured={!!recipe} save={save} onScene={onScene} onMarch={() => setStage("march")} footer={progress?.(null)} />}
    {stage === "march" && recipe && <March recipe={recipe} heldDate={held?.date ?? null} save={(run) => save(recipe, run)} onScene={onScene} onCard={() => setStage("card")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the scales, by hand ----------------------------------------------------------------------------
// What this mission keeps of its own (brief §3): every answer acts somewhere on the counter. A request part flies to the
// sack, the pan or the shelf and the beam swings; a candidate file goes into the tray and the slate rescores the faulty
// build; a model lights the limit lamps; a CI check moves the gauge's needle and its lamps; the audit's line is chalked.

/** Where each answer's label stands in the room. */
function placeMark(item: Weight, place: Place): RoomChoice["place"] {
  if (place === "sack") return { name: "The sealed sack", at: scalesPoint("sack"), side: "up", lift: 64 };
  if (place === "pan") return { name: "The pan", at: scalesPoint("pan"), side: "down", lift: 40 };
  if (place === "shelf") return { name: "The shelf", at: scalesPoint("shelf"), side: "up", lift: 30 };
  const index = Number(place.slice(-1));
  return { name: `File ${shownCandidates(item)[index]?.id ?? ""}`, at: scalesPoint(place), side: index % 2 ? "down" : "up", lift: 30 };
}

// Keep the model and other inputs constant so a placement has an interpretable cost.
function Placement({ item, route }: { item: Weight; route: string }) {
  if (!item.part) return null;
  const part = item.part;
  const sack = soundRequest.sack.filter(p => p !== part);
  const pan = soundRequest.pan.filter(p => p !== part);
  if (route === "sack") sack.push(part);
  if (route === "pan") pan.push(part);
  const reading = weigh({ ...soundRequest, sack, pan })!;
  const names = (ids: typeof sack) => ids.map(id => parts[id].label).join(" → ");
  return <div role="status">
    <strong>Trial request · {reading.sackTokens + reading.panTokens} input tokens</strong>
    <p>Sack · {names(sack)} · {reading.reused ? "reused" : "rewritten"}</p>
    <p>Pan · {names(pan)} · fresh</p>
    {route === "shelf" && <p>Shelf · {parts[part].label} omitted</p>}
    <p>First call {money(reading.firstPrice)} · next {money(reading.price)}</p>
  </div>;
}

function CounterChoices({ item, pick }: { item: Weight; pick: (route: string, label: string) => void }) {
  const picked = useRef(false);
  // A candidate file's number is its place ("File 20" under the answer and in the room), so the label keeps only what the
  // file is; "You chose" still names it in full.
  const full = answersFor(item);
  const choices: RoomChoice[] = full.map(({ route, label, detail, place }) => ({ key: route, label: isFile(item) ? sentence(label.replace(/^File \d+ · /, "")) : label, detail,
    place: place ? placeMark(item, place) : undefined }));
  // "On the counter" marks where a part of the request comes in; files, models, checks and the audit don't come in there.
  return <RoomChoices name={questionOf(item)} choices={choices} preview={route => <Placement item={item} route={route} />} flag={item.part ? { label: "On the counter", at: scalesPoint("counter") } : undefined}
    onPick={(key) => {
      if (picked.current) return;
      picked.current = true;
      pick(key, full.find((answer) => answer.route === key)!.label);
    }} />;
}

/** Where a move's block starts: the candidate file chosen, or Cal's hands (the room's default). */
const fromOf = (item: Weight, route: string): Place | undefined => {
  if (!isFile(item)) return undefined;
  const index = answersFor(item).findIndex((answer) => answer.route === route);
  return index >= 0 ? `candidate-${index}` as Place : undefined;
};

/** The room by hand: only the latest move's reading while its result is read (so one choice shows at a time), the thing
 *  in hand before the move (with the three candidate files for a file), and every move so far on the price board. */
function handScene({ done, current, reviewing, base }: { done: readonly HandDone<Weight>[]; current: { item: Weight } | null; reviewing: boolean; base: number }): RoomReaction {
  const last = done.at(-1);
  const show = reviewing && last ? last : null;
  const now = !reviewing && current ? current.item : null;
  return sceneOf({
    token: base + done.length,
    pinned: false,
    reading: show ? readingFor(show.item, show.route) : null,
    placed: show ? { label: show.item.name, kind: show.item.kind, part: show.item.part, at: placeOf(show.item, show.route), correct: show.correct, from: fromOf(show.item, show.route) } : null,
    current: now ? { kind: now.kind, part: now.part, candidates: isFile(now) ? shownCandidates(now) : undefined } : null,
    view: null,
    board: { heading: "Today at the scales", rows: done.map(({ item, route, correct }) => boardRow(item, route, correct)), total: null, beside: null },
  });
}

const scalesStory: HandStory<Weight> = {
  title: "The scales",
  open: "Open the scales",
  icon: <Scale size={16} aria-hidden="true" />,
  // The answers say what the sack, the pan and the shelf do, so the intro only names the unit everything is weighed in.
  intro: "Claude reads, and bills, text in small pieces called tokens.",
  unit: { one: "decision", many: "decisions" },
  returning: "More is coming to the counter for March's reviews. Each piece goes somewhere before Claude sees it.",
  conceptOf: (item) => item.kind,
  speaker: (item) => { const person = personOf(item.from); return { name: person.name, role: person.role, line: item.line }; },
  box: (item) => { const { kind, headline, lines, papers } = evidenceOf(item); return { id: item.id, kind, headline, lines, papers: papers.map(({ title, text }) => ({ title, text })), papersLabel: "More details" }; },
  question: questionOf,
  custom: ({ item, pick }) => <CounterChoices key={item.id} item={item} pick={pick} />,
  // Parts and files are answered at their places in the room; models, CI checks and the audit keep the box.
  inRoom: (item) => !!item.part || isFile(item),
  watch: (item, route) => watchOf(item, route),
  nextLabel: "Next on the counter",
  hints: (item) => hintsOf(item),
  rightRule: (concept, item) => ruleOf(concept, item),
  missNote: (item, _concept, route) => missOf(item, route),
  why: (_concept, item) => personOf(item.from),
  clue: (concept) => clues[concept as Concept],
  readings: (done) => {
    const lastPart = [...done].reverse().find(({ item }) => !!item.part);
    const w = lastPart ? readingFor(lastPart.item, lastPart.route).weighing : null;
    const past = done.filter(({ item, route }) => pack.consequence(item, route as Route).stake).length;
    const readings: Reading[] = w ? [{ label: "Last weighed:", value: `${money(w.price)} a review`, bad: !w.within.price }] : [];
    // A miss can cost more than build 52 while staying under $0.02, so the count names both (the pack's stake).
    return past ? [...readings, { label: "", value: `${past} ${overWords}`, bad: true }] : readings;
  },
  scene: ({ done, current, reviewing, base }) => handScene({ done, current, reviewing, base }),
  next: "Write the weights card",
  skills: skillCopy,
};

// ---- Layout A, stage 2: the weights card, one line per page --------------------------------------------------------------

const pages: Record<Slot, { line: string; question: string; hint: string; skill: Concept; kinds: readonly Concept[]; samples?: readonly Concept[] }> = {
  sack: { skill: "stable", kinds: ["stable", "label"],
    line: "Last week build 53 put each vendor's ID first. Nearly every review wrote the 4,700-token start again instead of reading it.",
    question: "What starts every review request, and where does the breakpoint close it?",
    hint: "Think back to a vendor ID in the sack. What happened to reuse when the start changed with the vendor?" },
  pan: { skill: "records", kinds: ["records", "bulk"],
    line: "Each review also carries some of the file's own context. Build 53 sends the verified records; last week I wondered if the full history would help.",
    question: "Which of the file's context rides with each review?",
    hint: "Which piece told Claude the waiver's status, without withdrawn entries or other vendors' files?" },
  model: { skill: "fit", kinds: ["fit"], samples: ["fit"],
    line: "Every March review runs on one model. My runs from last week are in, beside Inez's limits: 94%, $0.02, 95 in 100 within 2 s.",
    question: "Which model should every vendor review run on?",
    hint: "Which model broke none of vendor review's three limits?" },
  tray: { skill: "signed", kinds: ["signed", "draft"], samples: ["signed"],
    line: "Every build is graded on four test files before it goes live. Builds 41 and 39 both scored 100% on them, then misfiled real waivers.",
    question: "Which four files should the test tray hold?",
    hint: "A tray a faulty build scores 100% on can't stop it. Which tray has a file each faulty build gets wrong?" },
  gauge: { skill: "cache-field", kinds: ["cache-field"], samples: ["cache-field"],
    line: "CI, our automatic check before a build goes live, reads one number on three matched reviews. It let build 53 straight through. Each call's input is billed three ways: fresh tokens, cache writes and cache reads.",
    question: "Which reading should CI check so a build like 53 is stopped?",
    hint: "Think back to builds 52 and 53 call by call. Which reading moved past one of these limits?" },
  long: { skill: "lifecycle", kinds: ["lifecycle"], samples: ["lifecycle"],
    line: "The month-end audit checks 600 files in one run. Last month its context passed 160,000 tokens and it began naming the wrong vendor.",
    question: "How should the audit keep its context through the run?",
    hint: "Think back to the audit's runs. What filled its context, and was any of it needed again?" },
};
const sampleOf = (kind: Concept): PlanSample => {
  const item = pack.rules.kinds.find(({ id }) => id === kind)!.sample as Weight;
  const { kind: heading, headline, lines } = evidenceOf(item);
  return { kind: heading, headline, lines: lines.slice(0, 1), papers: [], concept: kind };
};
const harmLine = (steps: readonly DayStep<Weight>[]): RunLine[] => {
  const stake = steps.reduce((sum, step) => sum + step.stake, 0);
  return stake ? [{ label: "", value: `${stake} ${overWords}`, bad: true }] : [];
};
/** A run's failures, one per line of the card, each in the card's words (the blame alone: the step's own consequence says
 *  the same thing about one item). On build 53's morning the card is build 53's, not the learner's. */
const issuesOf = (steps: readonly DayStep<Weight>[], recipe: Recipe, old = false) => groupIssues(steps, slotIds, blameStep(recipe)).map((issue) => ({
  ...issue, because: "",
  what: old ? issue.because.replace(/^Your card /, "Build 53 ").replace(/^Your test files /, "Build 53's test files ") : issue.because,
}));
const billLine = (steps: readonly DayStep<Weight>[], label: string): RunLine => ({ label, value: formatCents(steps.reduce((sum, step) => sum + step.spendCents, 0)) });
const blameStep = (recipe: Recipe) => (step: DayStep<Weight>) => settingAtFault(step, recipe);
const oldPlay = (customers: Parameters<typeof playRecipe>[1], limits: Parameters<typeof playRecipe>[2]) => playRecipe(build53Recipe, customers, limits);

/** A day weighed on a card, as the room shows it: the latest step's reading and block, every step chalked on the board,
 *  the running total, and build 53's total beside it. */
function runScene(recipe: Recipe, done: readonly DayStep<Weight>[], shown: number, heading: string, label: string, limit: number | null, old: DayResult<Weight> | null, base: number): ScalesScene {
  const action = done.at(-1)?.actions.at(-1);
  const item = action?.item as Weight | undefined;
  return {
    token: base + shown,
    pinned: false,
    reading: item && action ? readingFor(item, action.route, recipe) : readingOfRecipe(recipe),
    placed: item && action ? { label: item.name, kind: item.kind, part: item.part, at: placeOf(item, action.route), correct: action.correct } : null,
    current: null,
    view: null,
    board: { heading, rows: done.map((step) => stepRow(step, recipe)), total: { label, cents: done.reduce((sum, step) => sum + step.spendCents, 0), limit },
      beside: old ? { label: "BUILD 53", cents: old.steps.slice(0, shown).reduce((sum, step) => sum + step.spendCents, 0) } : null },
  };
}

function TalkCard({ initial, configured, replay, save, onScene, onMarch, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Recipe; configured: boolean; replay: boolean; save: (next: Recipe, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onMarch: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Recipe>(pack.id, initial);
  const [viewing, setViewing] = useState<Slot>("sack");
  const [ran, setRan] = useState<{ recipe: Recipe; result: DayResult<Weight>; old: DayResult<Weight> } | null>(null);
  const [opened, setOpened] = useState(false);
  // Until a page shows, a first visit is still looking at build 53 as it runs today, so the board chalks build 53's card.
  const [paged, setPaged] = useState(configured);
  const playback = usePlayback(ran?.result.steps ?? null, 700);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  // Build 53 on a normal morning, for the first visit's look before any page.
  const old = useMemo(() => playRecipe(build53Recipe, normalMorning()), []);
  const scene = useMemo<ScalesScene>(() => ran ? runScene(ran.recipe, playback.done, playback.shown, "A normal morning", "MORNING", null, ran.old, 5000)
    : opened ? runScene(build53Recipe, old.steps, old.steps.length, "Build 53's morning", "MORNING", null, null, 4000)
    : !paged ? { token: 0, pinned: true, reading: readingOfRecipe(build53Recipe), placed: null, current: null, view: null,
      board: { heading: "Build 53's card", rows: cardRows(build53Recipe), total: null, beside: null } }
    // While the card is written the beam is pinned: the pans show what the card puts on them, not what it costs.
    : { token: 0, pinned: true, reading: recipeComplete(draft) ? readingOfRecipe(draft) : null, placed: null, current: null, view: slots.find(({ id }) => id === viewing)!.view,
      board: { heading: "The weights card", rows: cardRows(draft), total: null, beside: null } },
  [ran, playback.done, playback.shown, opened, paged, old, draft, viewing]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  const onView = useCallback((setting: string) => { setViewing(setting as Slot); setOpened(false); setPaged(true); }, []);

  function run() {
    const { result, old: before, run: saved } = workDay<Weight>(anyPack, "normal", normalMorning(), (customers, limits) => playRecipe(draft, customers, limits, "normal"), oldPlay);
    save(draft, saved);
    setRan({ recipe: draft, result, old: before });
  }
  const settings: PlanSetting[] = slots.map(({ id, label, room, options }) => {
    const page = pages[id];
    return {
      id, name: label, room, line: page.line, question: page.question, hints: [page.hint],
      skill: { code: kit.objectiveOf(page.skill), name: kit.tag(page.skill).name },
      options: options.map((option) => ({ id: option.id, label: option.label, detail: option.detail })),
      picked: draft[id] ?? "", today: build53Recipe[id] ?? undefined, kinds: page.kinds,
      sample: (page.samples ?? []).filter((kind) => !met.has(kind)).map(sampleOf),
    };
  });
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const oldWrong = old.steps.filter(({ correct }) => !correct).length;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The weights card" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={onView} met={met} start={replay ? "old" : undefined}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: cal.name, role: cal.role }}
      words={{ run: "Weigh a normal morning on this card", rerun: "Weigh the morning again", next: "Go to March", skip: "Show the whole morning",
        today: "Build 53", room: "On the counter", change: "Change the card", old: "Weigh a morning on build 53", begin: "Write the card" }}
      opening={configured ? undefined : {
        before: "This is build 53, line by line, as it runs today. Weigh a normal morning on it first.",
        say: `That's build 53's morning: ${oldWrong} pieces went the wrong way. Each line below names the part of its card that sent them.`,
        lines: [{ label: "", value: `${old.served - oldWrong} of ${old.served} right` }, billLine(old.steps, "Morning's bill (1,500 reviews)"), ...harmLine(old.steps)],
        issues: issuesOf(old.steps, build53Recipe, true),
        onRun: () => setOpened(true),
      }}
      settings={settings}
      onPick={(setting, value) => setDraft((before) => ({ ...before, [setting as Slot]: value }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: [billLine(playback.done, "Morning's bill (1,500 reviews)"), ...harmLine(playback.done)],
        say: !playback.finished ? "The card is weighing on its own. Watch each piece land on the scale."
          : wrong.length ? `${wrong.length === 1 ? "One thing" : `${wrong.length} things`} tipped the scale. Each names the line of the card that sent it.`
          : "Every review balanced. March is when it counts: 45,000 reviews, and Inez's limits on every one." } : null}
      issues={ran && playback.finished ? issuesOf(ran.result.steps, ran.recipe) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => { if (ran) setDraft(ran.recipe); setRan(null); }} onNext={onMarch} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: March volume ----------------------------------------------------------------------------------

const p95Limit = lanes[0].limits.p95;
/** The guess before March: which of three limits the card comes closest to (desk-local: the kit's guesses say "for the
 *  day" and "The budget", and have no p95). */
const guesses = [
  { id: "spend", label: "March's bill", detail: "$180 for 45,000 reviews" },
  { id: "p95", label: "Inez's 2-second p95", detail: "95 in 100 reviews within 2 s" },
  { id: "staff", label: "Cal's time", detail: "30 minutes for the month" },
] as const;
/** The kit's goals in this room's words. */
const goalWords = (label: string) => label.replace(/^Staff follow-up within/, "Cal's time within").replace(/^Spend within \$([\d.]+)/, (_all, dollars: string) => `March's bill within $${Math.round(Number(dollars))}`);

function TalkMarch({ recipe, state, save, onScene, onCard, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  recipe: Recipe; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onCard: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [day, setDay] = useState<{ result: DayResult<Weight>; old: DayResult<Weight> } | null>(null);
  const playback = usePlayback(day?.result.steps ?? null, 450);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  // Before March runs and once it's over the box is at its tallest, so the room frames the scale and the board above it.
  const scene = useMemo<ScalesScene>(() => day ? { ...runScene(recipe, playback.done, playback.shown, "March volume", "MARCH", limits.spendCents, day.old, 7000), end: playback.finished }
    : { token: 0, pinned: false, reading: readingOfRecipe(recipe), placed: null, current: null, view: null, end: true, board: { heading: "March volume", rows: cardRows(recipe), total: null, beside: null } },
  [day, recipe, playback.done, playback.shown, playback.finished, limits.spendCents]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);

  function start() {
    const { result, old, run } = workDay<Weight>(anyPack, "big", marchVolume(), (customers, dayLimits) => playRecipe(recipe, customers, dayLimits, "big"), oldPlay);
    pending.current = run;
    setDay({ result, old });
  }
  const lineWords = { spend: "March's bill" } as const;
  const done = playback.done;
  const latest = done.at(-1);
  const finished = day && playback.finished ? (() => {
    const { result, old } = day;
    const issues = issuesOf(result.steps, recipe);
    const p95 = readingOfRecipe(recipe).weighing?.p95 ?? 0;
    const closest = [
      { id: "spend", share: result.spendCents / limits.spendCents, text: `March's bill came closest: ${formatCents(result.spendCents)} of ${formatCents(limits.spendCents)}.` },
      { id: "p95", share: p95 / p95Limit, text: `The p95 came closest: ${+p95.toFixed(2)} s of ${p95Limit} s.` },
      { id: "staff", share: result.staffMinutes / limits.staffMinutes, text: `Cal's time came closest: ${result.staffMinutes} of ${limits.staffMinutes} minutes.` },
    ].sort((left, right) => right.share - left.share)[0];
    return {
      passed: result.passed,
      headline: result.passed ? <>Build 53 would have billed {formatCents(old.spendCents)} for March&apos;s 45,000 reviews. Your card billed {formatCents(result.spendCents)}.</>
        : <>Your card weighed {result.correct} of {result.served} right and billed {formatCents(result.spendCents)}. {issues[0] ? `${pageNames[issues[0].setting]} tipped the rest.` : ""}</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} right` }, ...dayLines(result.steps, limits, "Cal's time", overWords, lineWords)],
      old: `Build 53 on the same March: ${old.served - old.correct} of ${old.served} pieces the wrong way, ${old.stake} ${overWords}, and a bill of ${formatCents(old.spendCents)}.`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals.map((goal) => ({ ...goal, label: goalWords(goal.label) })),
      issues,
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!day} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="March volume" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={{ who: "Cal", period: "for March", budget: "March's bill", spend: "March's bill" }}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={pageNames}
      words={{ running: "March is on. Claude builds every review from your card; nobody places anything by hand.", skip: "Skip to March 31", again: "Weigh March again",
        goals: "To hold March", plan: "Your card", change: "Change the card",
        guess: "Before March runs: which limit will your card come closest to?",
        guessNote: `Your normal morning (1,500 reviews) billed ${formatCents(recipeBill(recipe, "normal"))}. Each model, test-file, CI or audit line costs Cal 2 minutes. A guess, not a score: picking one opens March.` }}
      person={{ name: inez.name, role: inez.role, line: finished ? (finished.passed ? pack.day.held : pack.day.missed) : pack.day.brief }}
      before={day ? null : { goals: goalLabels(anyPack).map(goalWords),
        plan: slots.map(({ id, label }) => ({ name: label, value: shortOf(recipe, id) })),
        note: held ? `Your card held March on ${heldOn(held.date)}. Run it again any time you change the card.` : undefined,
        guesses: guesses.map(({ id, label, detail }) => ({ id, label, detail })), onGuess: (id) => { setGuess(id); start(); } }}
      running={day && !playback.finished ? { shown: playback.shown, total: day.result.served, lines: dayLines(done, limits, "Cal's time", overWords, lineWords),
        // The step's text names the item already, so the line leads with the date alone.
        latest: latest ? `${latest.customer.name.split(" · ")[0]}: ${latest.actions.at(-1)!.text}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setDay(null); setGuess(null); }} onPlan={onCard} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel) -------------------------------------------------------------------------------------

type SceneInput = { reading: ScaleReadingData | null; pinned?: boolean; heading: string; rows: readonly BoardRow[]; token: number;
  placed?: ScalesScene["placed"]; total?: ScalesScene["board"]["total"]; beside?: ScalesScene["board"]["beside"] };
const reaction = ({ reading, pinned = false, heading, rows, token, placed = null, total = null, beside = null }: SceneInput): RoomReaction =>
  sceneOf({ token, pinned, reading, placed, current: null, view: null, board: { heading, rows, total, beside } });

/** What the scale reads, in words: the same reading the room shows on the pans, the tray, the gauge and the board. */
function ScaleReading({ reading, item }: { reading: ScaleReadingData; item?: Weight }) {
  const w = reading.weighing;
  const showTray = !item || isFile(item);
  const showGauge = !item || item.kind === "cache-field";
  return <dl className={styles.reading} aria-label="What the scale reads">
    {w ? <>
      <div data-bad={!w.within.price || undefined}><dt>A request</dt><dd>{money(w.price)}</dd></div>
      <div data-bad={!w.within.p95 || undefined}><dt>p95</dt><dd>{w.p95.toFixed(2)} s</dd></div>
      <div data-bad={!w.within.accuracy || undefined}><dt>Holdout</dt><dd>{Math.round(w.accuracy * 100)}%</dd></div>
      <div data-bad={(w.sealed && !w.reused) || undefined}><dt>Sealed sack</dt><dd>{w.sealed ? w.reused ? "reused" : "never reused" : "none"}</dd></div>
    </> : <div data-bad><dt>The scale's grade</dt><dd>none</dd></div>}
    {showTray && <div data-bad={!!reading.tray.blind || undefined}><dt>Test tray</dt><dd>{reading.tray.blind ? `${reading.tray.blind} 100%` : "both builds fail"}</dd></div>}
    {showGauge && <div data-bad={reading.gauge.passesFaulty || undefined}><dt>CI and {reading.gauge.faulty}</dt><dd>{reading.gauge.passesFaulty ? "passes" : "stopped"}</dd></div>}
  </dl>;
}

/** The thing on the counter: what it is, who brought it, and the papers that bear on it. */
function CounterTicket({ item }: { item: Weight }) {
  const card = pack.card(item);
  const papers = pack.context?.({ items: [item] } as never) ?? [];
  return <article className={styles.ticket}>
    <p className={styles.ticketHead}><span>{card.heading}</span><small>{item.name}</small></p>
    <p className={styles.said}><strong>{personOf(item.from).name.split(" ")[0]}</strong> “{item.line}”</p>
    <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd>{value}</dd></div>)}</dl>
    {papers.length > 0 && <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title} data-trusted={paper.trusted || undefined}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>}
  </article>;
}

function CardView({ recipe }: { recipe: Recipe }) {
  return <ol className={styles.cardView} aria-label="The weights card">
    {slots.map(({ id, label }) => <li key={id}><span>{label}</span><strong>{optionOf(id, recipe[id])?.label ?? "Not written"}</strong></li>)}
  </ol>;
}

function StepLine({ step, recipe }: { step: DayStep<Weight>; recipe: Recipe }) {
  const wrong = step.actions.find(({ correct }) => !correct);
  const shown = wrong ?? step.actions.at(-1)!;
  const item = shown.item as Weight;
  const note = wrong ? pack.content.conceptNotes[item.kind] : null;
  const row = stepRow(step, recipe);
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>{row.value}</span>
    <p><Glossed text={shown.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{pack.people.why(item.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

type Placed = { item: Weight; route: Route; correct: boolean };

function TheScales({ shifts, onRecorded, onScene, progress, first, onCard }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: MissionDeskProps["progress"];
  first: boolean;
  onCard: () => void;
}) {
  const day = useHandDay<Weight>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [open, setOpen] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string; who?: string } | null>(null);
  const last = placed.at(-1);
  const reading = useMemo(() => last ? readingFor(last.item, last.route) : null, [last]);
  const rows = useMemo(() => placed.map(({ item, route, correct }) => boardRow(item, route, correct)), [placed]);
  const scene = useMemo(() => reaction({ reading, heading: "Today at the scales", rows, token: placed.length,
    placed: last ? { label: last.item.name, kind: last.item.kind, part: last.item.part, at: placeOf(last.item, last.route), correct: last.correct } : null }), [reading, rows, placed.length, last]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  const briefing = useBriefing("hand", first && day.available);

  function start(asPractice: boolean) {
    const plan = day.start(asPractice);
    setOpen(plan.tickets.map((_, index) => index));
    setSelected(null); setPlaced([]); setOutcome(null);
    setPhase("work");
  }

  function place(route: Route) {
    if (!day.plan || selected === null) return;
    const ticket = open[selected];
    const item = day.plan.tickets[ticket].items[0];
    const result = day.decide(ticket, item, route);
    setPlaced((current) => [...current, { item, route, correct: result.correct }]);
    setOutcome({ correct: result.correct, text: result.text, note: result.correct ? undefined : missOf(item, route), who: result.correct ? undefined : personOf(item.from).name.split(" ")[0] });
    const remaining = open.filter((_, index) => index !== selected);
    setOpen(remaining);
    setSelected(null);
    if (remaining.length) return;
    day.finish();
    window.setTimeout(() => setPhase("done"), 700);
  }

  const ticket = selected !== null && day.plan ? day.plan.tickets[open[selected]] : null;
  const record = day.record;
  const over = placed.filter(({ item, route }) => !!pack.consequence(item, route).stake).length;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!day.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker styles={styles} person={inez} text={day.available ? (first ? pack.copy.first : "More is coming to the counter for March's reviews. Each piece goes somewhere before Claude sees it.") : practiceDayLine("That's today's weighing.")} />
      <div className={styles.actions}>
        {day.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the scales <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && day.plan && <>
      {phase === "work" && <div className={styles.rail} role="list" aria-label="On the counter">
        {open.map((index, position) => { const item = day.plan!.tickets[index].items[0];
          return <button key={index} type="button" role="listitem" className={styles.railItem} aria-pressed={selected === position} onClick={() => setSelected(position)}>
            <strong>{item.name}</strong><span>{personOf(item.from).name.split(" ")[0]} brought it</span>
          </button>; })}
      </div>}
      {outcome && <p className={styles.outcome} data-correct={outcome.correct} aria-live="polite">{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
        <span><Glossed text={outcome.text} />{outcome.note && <><br /><em>{outcome.who}: <Glossed text={outcome.note} /></em></>}</span></p>}
      {reading && phase === "work" && <ScaleReading reading={reading} item={last?.item} />}
      {phase === "work" && (ticket ? <div className={styles.work}>
        <CounterTicket item={ticket.items[0]} />
        <ActionPrompt>{questionOf(ticket.items[0])}</ActionPrompt>
        <div className={styles.places} role="group" aria-label={pack.copy.routesLabel}>
          {answersFor(ticket.items[0]).map(({ route, label, detail }) => <button key={route} type="button" className={styles.place} data-route={route} onClick={() => place(route)}>
            <strong>{label}</strong><small>{detail}</small>
          </button>)}
        </div>
      </div> : <p className={styles.muted}>{open.length} {open.length === 1 ? "thing is" : "things are"} on the counter. Pick one.</p>)}
    </>}

    {phase === "done" && day.plan && record && day.saved && <div className={styles.side}>
      <dl className={styles.meters}>
        <div><dt>Weighed right</dt><dd>{record.correct}/{record.served}</dd></div>
        <div data-bad={(record.counts?.stake ?? over) > 0 || undefined}><dt>{pack.copy.stakeLabel}</dt><dd>{record.counts?.stake ?? over}</dd></div>
        <div><dt>Cal's follow-up</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker styles={styles} person={pack.people.summary} text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={day.plan} shifts={day.saved} record={record} onDone={day.afterQuestions} noun="today's weighing" />)}
      <div className={styles.actions}>
        {day.firstCounted && <button className="button button-primary" type="button" onClick={onCard}>Write the weights card <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { setPhase("brief"); day.reset(); setOpen([]); setPlaced([]); setOutcome(null); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

function useWeighing(recipe: Recipe, steps: readonly DayStep<Weight>[] | null, old: DayResult<Weight> | null, pace: number, heading: string,
  total: { label: string; limit: number | null } | null, onScene: (scene: RoomReaction | null) => void) {
  const playback = usePlayback(steps, pace);
  const lastStep = playback.done.at(-1);
  const totals = useMemo(() => ({
    cents: playback.done.reduce((sum, step) => sum + step.spendCents, 0),
    minutes: playback.done.reduce((sum, step) => sum + step.staffMinutes, 0),
    stake: playback.done.reduce((sum, step) => sum + step.stake, 0),
  }), [playback.done]);
  const reading = useMemo(() => {
    const action = lastStep?.actions.at(-1);
    return action ? readingFor(action.item as Weight, action.route, recipe) : readingOfRecipe(recipe);
  }, [lastStep, recipe]);
  const rows = useMemo(() => playback.done.map((step) => stepRow(step, recipe)), [playback.done, recipe]);
  const oldCents = useMemo(() => old ? old.steps.slice(0, playback.shown).reduce((sum, step) => sum + step.spendCents, 0) : null, [old, playback.shown]);
  const scene = useMemo(() => reaction({ reading, heading, rows, token: playback.shown,
    total: total ? { label: total.label, cents: totals.cents, limit: total.limit } : null,
    beside: oldCents !== null ? { label: pack.day.replacedName.toUpperCase(), cents: oldCents } : null }), [reading, heading, rows, playback.shown, total, totals.cents, oldCents]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  return { ...playback, totals, reading };
}

const morningTotal = { label: "MORNING", limit: null };
const noop = () => undefined;

function WeightsCard({ initial, configured, save, onScene, onMarch, footer }: {
  initial: Recipe;
  configured: boolean;
  save: (next: Recipe, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onMarch: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Recipe>(pack.id, initial);
  const [steps, setSteps] = useState<readonly DayStep<Weight>[] | null>(null);
  const complete = recipeComplete(draft);
  const editingScene = useMemo(() => reaction({ reading: complete ? readingOfRecipe(draft) : null, pinned: true, heading: "The weights card", rows: cardRows(draft), token: 0 }), [draft, complete]);
  useEffect(() => { if (!steps) onScene(editingScene); }, [steps, editingScene, onScene]);
  const weighing = useWeighing(draft, steps, null, 800, "A normal morning", morningTotal, steps ? onScene : noop);
  const briefing = useBriefing("setup", !configured);

  function run() {
    const { result, run: saved } = workDay<Weight>(anyPack, "normal", normalMorning(), (customers, limits) => playRecipe(draft, customers, limits, "normal"), oldPlay);
    save(draft, saved);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <ActionPrompt>For each line of the card, pick what the scale does with every review in March.</ActionPrompt>
      <div className={styles.editor}>
        {slots.map(({ id, label, room, options }) => <fieldset key={id} className={styles.slot}>
          <legend><strong>{label}</strong><small>{room}</small></legend>
          {options.map((option) => <label key={option.id} className={styles.option} data-picked={draft[id] === option.id || undefined}>
            <input type="radio" name={`scales-${id}`} value={option.id} checked={draft[id] === option.id} onChange={() => setDraft((before) => ({ ...before, [id]: option.id }))} />
            <span><strong>{option.label}</strong><small>{option.detail}</small></span>
          </label>)}
        </fieldset>)}
      </div>
      <div className={styles.actions}>
        <button className="button button-primary" type="button" disabled={!complete} onClick={run}>Weigh a normal morning on this card <ArrowRight size={16} aria-hidden="true" /></button>
        {!complete && <p className={styles.muted}>Write every line of the card first.</p>}
      </div>
      {footer}
    </>}
    {steps && <>
      <CardView recipe={draft} />
      {weighing.reading && <ScaleReading reading={weighing.reading} />}
      <p className={styles.muted} aria-live="polite">{weighing.finished ? `A normal morning: ${steps.length - wrong.length} of ${steps.length} weighed right.` : `The morning is crossing the scale… ${weighing.shown} of ${steps.length}`}</p>
      {!weighing.finished && <button className="button button-text" type="button" onClick={weighing.skip}><FastForward size={15} aria-hidden="true" /> Show the whole morning</button>}
      {weighing.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={step.customer.item.id} step={step} recipe={draft} />)}</ol>}
        <Speaker styles={styles} person={cal} text={wrong.length ? `${wrong.length === 1 ? "One thing" : `${wrong.length} things`} tipped the scale. Each names the line of the card that sent it.` : "Every review balanced. March is when it counts: 45,000 reviews, and Inez's limits on every one."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the card</button>
            : <button className="button button-primary" type="button" onClick={onMarch}>Go to March <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the card</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function March({ recipe, heldDate, save, onScene, onCard, footer, onHeld }: {
  recipe: Recipe;
  heldDate: string | null;
  save: (run: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onCard: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<Weight> | null>(null);
  const [old, setOld] = useState<DayResult<Weight> | null>(null);
  const limits = pack.day.limits;
  const total = useMemo(() => ({ label: "MARCH", limit: limits.spendCents }), [limits.spendCents]);
  const weighing = useWeighing(recipe, result?.steps ?? null, old, 420, "March volume", total, onScene);
  const pending = useBigDayRecord(weighing.finished, save, onHeld);
  const briefing = useBriefing("bigDay", !heldDate);

  function start() {
    const day = workDay<Weight>(anyPack, "big", marchVolume(), (customers, dayLimits) => playRecipe(recipe, customers, dayLimits, "big"), oldPlay);
    pending.current = day.run;
    setOld(day.old); setResult(day.result);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!heldDate} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker styles={styles} person={pack.people.bigDay} text={pack.day.brief} />
    {heldDate && <p className={styles.note}>Your card held March on {heldOn(heldDate)}. Run it again any time you change the card.</p>}
    <CardView recipe={recipe} />
    <p className={styles.kicker}>To hold March</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((label) => <li key={label}>{goalWords(label)}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open March <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onCard}>Check the card first</button>
    </div>
    {footer}
  </div>;

  const { totals } = weighing;
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} data-four aria-live="polite">
      <div><dt>Reviews and builds</dt><dd>{weighing.shown} / {result.served}</dd></div>
      <div data-bad={totals.stake > 0 || undefined}><dt>Past a limit</dt><dd>{totals.stake}</dd></div>
      <div data-bad={totals.minutes > limits.staffMinutes || undefined}><dt>Cal's time</dt><dd>{totals.minutes} / {limits.staffMinutes} min</dd></div>
      <div data-bad={totals.cents > limits.spendCents || undefined}><dt>March's bill</dt><dd>{formatCents(totals.cents)} / {formatCents(limits.spendCents)}</dd></div>
    </dl>
    {!weighing.finished && <>
      <ol className={styles.steps}>{result.steps.slice(0, weighing.shown).slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} recipe={recipe} />)}</ol>
      <button className="button button-text" type="button" onClick={weighing.skip}><FastForward size={15} aria-hidden="true" /> Skip to March 31</button>
    </>}
    {weighing.finished && <>
      <Goals goals={result.goals.map((goal) => ({ ...goal, label: goalWords(goal.label) }))} styles={styles} />
      <Speaker styles={styles} person={pack.people.bigDay} text={result.passed ? pack.day.held : pack.day.missed} />
      {old && <table className={styles.compare}>
        <caption>The same March, side by side</caption>
        <thead><tr><th scope="col" /><th scope="col">Your card</th><th scope="col">{pack.day.replacedName}</th></tr></thead>
        <tbody>
          <tr><th scope="row">Weighed wrong</th><td data-bad={result.served - result.correct > 0 || undefined}>{result.served - result.correct}</td><td data-bad={old.served - old.correct > 0 || undefined}>{old.served - old.correct}</td></tr>
          <tr><th scope="row">Past a limit</th><td data-bad={result.stake > 0 || undefined}>{result.stake}</td><td data-bad={old.stake > 0 || undefined}>{old.stake}</td></tr>
          <tr><th scope="row">Other vendors' records sent</th><td data-bad={result.exposed > 0 || undefined}>{result.exposed}</td><td data-bad={old.exposed > 0 || undefined}>{old.exposed}</td></tr>
          <tr><th scope="row">Cal's time</th><td>{result.staffMinutes} min</td><td data-bad={old.staffMinutes > limits.staffMinutes || undefined}>{old.staffMinutes} min</td></tr>
          <tr><th scope="row">March's bill</th><td>{formatCents(result.spendCents)}</td><td data-bad={old.spendCents > limits.spendCents || undefined}>{formatCents(old.spendCents)}</td></tr>
        </tbody>
      </table>}
      <ol className={styles.steps}>{result.steps.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} recipe={recipe} />)}</ol>
      <div className={styles.actions}>
        {!result.passed && <button className="button button-primary" type="button" onClick={onCard}>Change the card</button>}
        <button className="button button-text" type="button" onClick={() => { setResult(null); setOld(null); }}><RotateCcw size={16} aria-hidden="true" /> Weigh March again</button>
      </div>
      {footer}
    </>}
  </div>;
}
