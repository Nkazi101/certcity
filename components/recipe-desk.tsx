"use client";

// Juniper Kitchen's pass and its shared card (lib/missions/recipe-card.ts; the pack is lib/missions/packs/billing-audit.ts;
// the brief is research/mission-briefs/billing-audit.md), on layout A in all three stages. By hand, things reach the pass
// one at a time: an order about to go in the books, an order that came out wrong (or Arturo's test run of a fix), an
// instruction someone wants Claude to follow, a batch about to run. A person says what is about to happen, the box shows
// the evidence, and one question has three direct answers; the room marks where each would act. Then card Version 4,
// one setting per page, opening on Version 3's normal week; then month-end, four weeks from Version 4 beside Version 3,
// opening on a guess about which limit it comes closest to. The pass answers in 3D (lib/scene/recipe-room.ts).
import { useSetupDraft } from "./use-activity-draft";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { billingAudit as pack, contextFor, people as cast } from "../lib/missions/packs/billing-audit";
import type { Concept, Plate } from "../lib/missions/packs/billing-audit";
import {
  arrangedAnswers, billOf, billText, blameOf, cardLines, cardToRules, clueOf, costOf, evidenceOf, groupOf, hintsOf, kindRules, lineFor, lineOfKind,
  markedFor, missNoteOf, monthEnd, normalWeek, optionOf, pageIds, passState, placeOfMove, playCard, questionOf, readCard, ruleOf, sampleBoxOf, stepOff,
  version3, weekOff,
} from "../lib/missions/recipe-card";
import type { Card, LineId, RecipePlace, Route } from "../lib/missions/recipe-card";
import { recipePoint } from "../lib/scene/recipe-room";
import type { RecipeScene } from "../lib/scene/recipe-room";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { formatCents } from "../lib/city-impact";
import { MissionHeader, heldOn, useBigDayRecord, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope } from "./glossary/peek";
import { MissionBriefing, useBriefing } from "./missions/briefing";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSample, PlanSetting, RunLine } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import { closestLimit, dayLines, goalLabel, groupIssues, limitGuesses } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import styles from "./recipe-desk.module.css";
import roomCss from "./missions/work-layouts.module.css";

type Stage = "pass" | "card" | "month";
const stageIds = ["pass", "card", "month"] as const;
const anyPack = pack as unknown as AnyPack;
// The same key as before the conversion: a card saved then still opens (settings no longer offered fall back to Version 3).
const cardKey = "certcity.shift.v1.billing-audit-card";
const tabs: readonly (readonly [Stage, string, string])[] = [["pass", "The pass", "Open"], ["card", "Card Version 4", "After your first day"], ["month", "Month-end", "After you write Version 4"]];
const reaction = (recipe: RecipeScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, recipe });

export function RecipeDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The setting month-end sent you back to change, so the card opens on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, cardKey);
  const card = useMemo(() => readCard(setup), [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, !!card, !!heldDay(state), stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  // Whether the card was saved this visit: one written on an earlier visit opens on Version 3 with nothing marked (a
  // replay is decided again from the situations); one written this visit opens as the learner left it.
  const [savedNow, setSavedNow] = useState(false);
  const save = useCallback((next: Card, run?: MissionRun) => { setSavedNow(true); saveSetup(JSON.stringify(cardToRules(next)), kindRules(next), run); }, [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const replay = !!card && !savedNow && !pageFocus;
  const open: Record<Stage, boolean> = { pass: true, card: counted > 0 || !!card, month: !!card };
  const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="recipe-title" data-shift-panel={pack.id} data-dock="talk">
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="recipe-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the pass" label="Billing summary stages" />
    {stage === "pass" && <TalkHand<Plate> pack={anyPack} story={passStory} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
      first={!counted && !card} stages={nav} onClose={onClose} onNext={() => setStage("card")} currentGuide={!!currentGuide} />}
    {stage === "card" && <TalkCard initial={replay ? version3 : card ?? version3} configured={!!card} save={save} onScene={onScene} onMonth={() => setStage("month")}
      footer={progress?.(null)} stages={nav} shifts={shifts} focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
    {stage === "month" && card && <TalkMonthEnd card={card} state={state} save={(run) => save(card, run)} onScene={onScene}
      onCard={(page) => { setPageFocus(page ?? null); setStage("card"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
  </section></GlossaryScope>;
}

// ---- The room ---------------------------------------------------------------------------------------------------------

const onCard = cardLines.filter((entry) => entry.onCard);
const placeOfLine = (id: LineId): RecipePlace => lineFor(id).place;
type SceneInput = { version: number; card: Card; marks?: Partial<Record<LineId, "changed" | "ok" | "bad">>; v4?: ReadonlySet<LineId>; projectNote: boolean };
/** The card, the model menu placard and the sign-off clipboard as a card has them. */
function boardOf({ version, card, marks = {}, v4 = new Set(), projectNote }: SceneInput) {
  return {
    version, projectNote,
    lines: onCard.map(({ id, label }) => ({ id, label, text: optionOf(id, card[id])?.text ?? "", mark: marks[id], v4: v4.has(id) })),
    menu: { text: optionOf("routes", card.routes)?.text ?? "", mark: marks.routes },
    signoff: { text: optionOf("fixes", card.fixes)?.text ?? "", mark: marks.fixes, v4: v4.has("fixes") },
  };
}
const quiet = { plates: [], current: null, waiting: 0, review: 0, spendCents: 0, limitCents: null, weekOff: 0, speaker: null, landed: null, look: null, token: 0 } as const;

// ---- Stage 1: the pass ------------------------------------------------------------------------------------------------

const byName = Object.fromEntries(Object.values(cast).map((person) => [person.name, person]));
const firstName = (name: string) => name.split(" ")[0];
const speakerOf = (plate: Plate): RecipeScene["speaker"] => plate.who === "lina" ? "lina" : plate.who === "arturo" ? "arturo" : "clerk";
const pin = (at: RecipePlace) => recipePoint(at);

// Guide v1.1 code → the December 7, 2026 guide (research/mission-briefs/billing-audit.md §2).
const december = { "2.4": "2.3", "2.6": "2.4", "3.3": "3.2", "5.3": "5.3", "7.1": "5.4", "7.2": "1.3" } as const;
const practise: Record<Concept, string> = {
  sale: "an order the data already settles", smudged: "something no model can read to the bar", refund: "a refund read as a sale",
  "refund-added": "a refund that still adds to the week", drifted: "a standing format or ask", retyped: "a fix that lived in one chat",
  "one-off": "a one-week ask", personal: "one person's own habit", "routine-batch": "a batch of routine rows", "hard-batch": "a handwritten catering slip",
};
const skillCopy = { december, practise, rule: (concept: string) => ruleOf(concept as Concept) };

/** The box: the one large thing, two facts, the rest under "More details" with the pack's papers. */
function boxOf(plate: Plate): WorkModel["item"] {
  const evidence = evidenceOf(plate);
  return {
    kind: evidence.kind, headline: evidence.headline, lines: evidence.facts, papersLabel: "More details",
    papers: [...(evidence.more.length ? [{ title: "About this", text: evidence.more.join(" ") }] : []),
      ...contextFor(plate).map(({ title, text }) => ({ title, text }))],
  };
}

/** The answers, deaf for a moment after they appear: "Next" sits where an answer lands on the next screen, so a double
 *  click (or tap) would otherwise answer unread. */
function SteadyChoices(props: Parameters<typeof RoomChoices>[0]) {
  const since = useRef<number | null>(null);
  useEffect(() => { since.current = performance.now(); }, []);
  const { onPick } = props;
  return <RoomChoices {...props} onPick={(key) => { if (since.current !== null && performance.now() - since.current >= 400) onPick(key); }} />;
}

/** Where the item in front of you is, said once in the room, when its answers don't already mark it (an order about to
 *  post has "Into the books" on the steel where it waits). */
function flagOf(plate: Plate): { label: string; at: readonly [number, number, number] } | undefined {
  switch (groupOf(plate)) {
    case "post": return undefined;
    case "line": case "where": return { label: "Card Version 3", at: pin("card") };
    case "model": return { label: "The bill", at: pin("jar") };
  }
}

/** What the move did, as a tag held over the place it acted on. */
function outcomeTag(plate: Plate, route: string, correct: boolean): { label: string; at: readonly [number, number, number] } {
  const at = placeOfMove(plate, route);
  const bill = billOf(plate, route);
  const marked = markedFor(plate, route);
  switch (at) {
    case "tray": return { label: "In Arturo's tray", at: pin("tray") };
    case "jar": case "menu": return { label: `Bill +${billText(bill)}`, at: pin(at) };
    case "plate": return { label: correct ? "In the books" : "In the books, unchecked", at: pin("plate") };
    case "signoff": return { label: marked ? "Marked for V4" : "In their own Settings", at: pin("signoff") };
    case "card": return { label: route === "serve" ? "In this week's chat only" : "On the card, for good", at: pin("card") };
    default: return { label: marked ? `${lineFor(lineOfKind[plate.kind]).label}: marked for V4` : `${lineFor(at as LineId).label}: no change`, at: pin(at) };
  }
}

function RoomTag({ label, at }: { label: string; at: readonly [number, number, number] }) {
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  useEffect(() => { setLayer(document.querySelector<HTMLElement>('.world-scene[data-scene="mission"] .world-markers')); }, []);
  return layer ? createPortal(<div className={roomCss.place} data-world-at={at.join(",")} data-flag style={{ "--lift": "28px" } as CSSProperties}>
    <span className={roomCss.flagMarker}>{label}</span></div>, layer) : null;
}

function watchOf(plate: Plate, route: string): string {
  switch (groupOf(plate)) {
    case "post": return route === "review" ? "Watch Arturo's tray: the order waits there for him." : "Watch the pass: where the order went is marked.";
    case "line": return "Watch the card and the model menu: what you picked lights up.";
    case "where": return "Watch the card and Arturo's sign-off.";
    case "model": return route === "review" ? "Watch Arturo's tray: the batch waits there for him." : "Watch the jar: the batch's bill goes in.";
  }
}
const lookOf = (plate: Plate): RecipePlace => ({ post: "plate", line: "card", where: "card", model: "jar" } as const)[groupOf(plate)];

/** The room by hand: the card with the lines marked for Version 4, every item that landed, the one in front of you. */
function handScene({ done, current, reviewing, base }: { done: readonly HandDone<Plate>[]; current: { item: Plate } | null; reviewing: boolean; base: number }): RoomReaction {
  const v4 = new Set<LineId>();
  let projectNote = false;
  for (const { item, route, correct } of done) {
    const marked = markedFor(item, route);
    if (marked) v4.add(marked);
    if (correct && groupOf(item) === "where") projectNote = true;
  }
  const last = done.at(-1);
  const marks: Partial<Record<LineId, "changed" | "ok" | "bad">> = Object.fromEntries([...v4].map((id) => [id, "changed"]));
  let landed: RecipeScene["landed"] = null;
  if (reviewing && last) {
    const at = placeOfMove(last.item, last.route);
    landed = { at, state: last.route === "review" ? "review" : last.correct ? "right" : "back", token: base + done.length };
    const line = (["refund", "posting", "format", "unreadable"] as const).find((id) => id === at) ?? (at === "menu" ? "routes" : at === "signoff" ? "fixes" : null);
    if (line) marks[line] = last.correct ? (v4.has(line) ? "changed" : "ok") : "bad";
  }
  const item = !reviewing && current ? current.item : null;
  return reaction({
    ...quiet, ...boardOf({ version: 3, card: version3, marks, v4, projectNote }),
    plates: done.filter(({ item: plate }) => !plate.note && !plate.batch).map(({ route, correct }) => route === "review" ? "review" : correct ? "right" : "back"),
    current: item && (groupOf(item) === "post" || groupOf(item) === "line") ? (item.status === "back" ? "back" : "out") : null,
    review: done.filter(({ route }) => route === "review").length,
    spendCents: done.reduce((sum, { item: plate, route }) => sum + billOf(plate, route), 0),
    weekOff: done.reduce((sum, { item: plate, route }) => sum + weekOff(plate, route), 0),
    speaker: item ? speakerOf(item) : null, testing: !!item?.test, landed,
    look: landed ? (last!.item.batch && last!.route !== "review" ? "jar" : landed.at) : item ? lookOf(item) : null,
    token: base + done.length, close: true,
  });
}

const passStory: HandStory<Plate> = {
  title: "The pass",
  open: "Open the pass",
  intro: "Each order on the pass is one line of the weekly billing summary, written by a clerk's Claude chat from the shared card on the board. Stop anything wrong before it goes in the books, and find what caused it.",
  unit: { one: "item", many: "items" },
  returning: "The summary's lines are coming to the pass. Each one goes in the books unless you stop it.",
  conceptOf: (item) => item.kind,
  speaker: (item) => { const who = byName[item.from] ?? { name: item.from, role: "Clerk" }; return { name: who.name, role: who.role, portrait: who.portrait, line: item.says }; },
  box: (item) => boxOf(item),
  question: questionOf,
  inRoom: true,
  custom: ({ item, pick }) => {
    const choices = arrangedAnswers(item).map(({ route, label, detail, place }) => ({ key: route, label, detail,
      place: place ? { name: place.name, at: pin(place.at), side: place.side, lift: place.lift } : undefined }));
    return <SteadyChoices key={item.id} name={questionOf(item)} choices={choices} flag={flagOf(item)}
      onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />;
  },
  hints: (item) => hintsOf(item),
  rightRule: (concept, item) => ruleOf(concept as Concept, item),
  missNote: (item, _concept, route) => missNoteOf(item, route as Route),
  // What a miss cost, in the readouts' own units, so "Books off Arturo's ledger" and "Bill" never move unexplained.
  resultNote: (item, route) => costOf(item, route),
  clue: (concept) => clueOf[concept as Concept],
  watch: (item, route) => watchOf(item, route),
  resultExtra: (item, route, correct) => { const tag = outcomeTag(item, route, correct); return <RoomTag key={`${item.id}-${route}`} label={tag.label} at={tag.at} />; },
  nextLabel: "Next",
  readings: (done) => {
    const off = done.reduce((sum, { item, route }) => sum + weekOff(item, route), 0);
    const bill = done.reduce((sum, { item, route }) => sum + billOf(item, route), 0);
    return [...(off ? [{ label: "Books off Arturo's ledger", value: `$${off.toFixed(2)}`, bad: true }] : []),
      ...(bill ? [{ label: "Bill", value: billText(bill) }] : [])];
  },
  scene: ({ done, current, reviewing, base }) => handScene({ done, current, reviewing, base }),
  next: "Write Version 4",
  skills: skillCopy,
};

// ---- Stage 2: card Version 4, one setting per page ----------------------------------------------------------------------

/** One page: last week's problem in Arturo's words (the situation, never the rule), the question, hints, and the skill.
 *  `code` names an objective the page trains directly (the format page is output format, v1.1 2.6). */
type Page = { room: string; line: string; question: string; hints: readonly string[]; skill: Concept; code?: string; kinds: readonly Concept[] };
const pageCopy: Record<LineId, Page> = {
  refund: { room: "the refund rule", skill: "refund", kinds: ["refund"],
    line: "Last week order 19 came through as −9.20. This week order 36 came through as 14.75 · type R, and Version 3 posted it as a sale.",
    question: "What should the card say makes a row a refund?", hints: ["Put the two rows side by side: what did the old export show for a refund, and what does the new one show instead?"] },
  posting: { room: "the posting rule", skill: "refund-added", kinds: ["refund-added"],
    line: "In my test, order 33 said Refund and still added 9.20 to the week. My ledger has it at −9.20.",
    question: "How should a refund be posted?",
    hints: ["Remember the test run: labelled Refund, and the week still went up.",
      "The ledger's correction becomes the rule. (A total that must match to the cent comes from Claude's code-executed analysis, not its written reply.)"] },
  format: { room: "the format line", skill: "drifted", code: "2.6", kinds: ["drifted"],
    line: "Bea's summary came in whole dollars, grouped by day; Theo's in dates with no cents. I couldn't match either to my ledger.",
    question: "What format should every summary use?", hints: ["Whose format was reviewed against the ledger, and whose was typed fresh each shift?"] },
  unreadable: { room: "the no-type line", skill: "smudged", kinds: ["smudged"],
    line: "Order 37 came through with a blank type. Version 3 posted it as a sale; its till receipt said refund.",
    question: "What should the card tell Claude to do with a row that has no type?", hints: ["Remember the order with a blank type. Was there anything in the export to read?"] },
  routes: { room: "the model menu placard", skill: "hard-batch", kinds: ["routine-batch", "hard-batch"],
    line: "Not a card line: in Claude each clerk picks the model in the chat's model menu. Lina's trials, smaller model: routine rows 197/200, handwritten slips 188/200. The bar is 98%.",
    question: "Which model should the clerks pick for each kind of batch?", hints: ["Work out each score as a percentage, for each kind of row."] },
  fixes: { room: "Arturo's sign-off", skill: "retyped", kinds: ["retyped", "one-off", "personal"],
    line: "Not a card line either: it's how a fix gets onto the card. This month Bea's refund fix stayed in her chat, Lina had a Friday-only ask, and Theo typed his own habit into every chat.",
    question: "When someone finds a fix, where should it go?",
    hints: ["What does a brand-new chat in the Project start with? And where should an ask for one week, or one person's habit, live?",
      "In Claude this is a shared Project: clerks with Can view chat in it, and Can edit changes its instructions (Team and Enterprise plans)."] },
};
const pageName = Object.fromEntries(cardLines.map(({ id, label }) => [id, label]));

/** An example for a page whose kind the day by hand hasn't shown yet: the situation itself, never a setting's words. */
function sampleOf(kind: Concept): PlanSample {
  const box = sampleBoxOf(kind);
  return { kind: box.kind, headline: box.headline, lines: box.lines, papers: [], concept: kind };
}

function runLines(steps: readonly DayStep<Plate>[]): RunLine[] {
  const bill = steps.reduce((sum, step) => sum + step.spendCents, 0);
  const stake = steps.reduce((sum, step) => sum + step.stake, 0);
  const off = steps.reduce((sum, step) => sum + stepOff(step), 0);
  return [{ label: "bill", value: formatCents(bill) },
    ...(stake ? [{ label: "", value: `${stake} ${stake === 1 ? "row" : "rows"} posted wrong`, bad: true }] : []),
    ...(off ? [{ label: "books off Arturo's ledger", value: `$${off.toFixed(2)}`, bad: true }] : [])];
}

/** The room on a run: the card as it ran, every item landed, the latest one's place marked. */
function runScene(steps: readonly DayStep<Plate>[], card: Card, version: number, limitCents: number | null, waiting: number): RoomReaction {
  const latest = steps.at(-1);
  const marks: Partial<Record<LineId, "changed" | "ok" | "bad">> = {};
  let landed: RecipeScene["landed"] = null;
  if (latest) {
    const wrong = latest.actions.find(({ correct }) => !correct);
    const action = wrong ?? latest.actions.at(-1)!;
    const plate = action.item as Plate;
    const setting = lineOfKind[plate.kind];
    const at = wrong ? placeOfLine(setting) : placeOfMove(plate, action.route);
    if (wrong) marks[setting] = "bad";
    landed = { at, state: passState(latest), token: steps.length };
  }
  return reaction({
    ...quiet, ...boardOf({ version, card, marks, projectNote: true }),
    plates: steps.map(passState), waiting,
    review: steps.filter((step) => step.actions.some(({ route }) => route === "review")).length,
    spendCents: steps.reduce((sum, step) => sum + step.spendCents, 0), limitCents,
    weekOff: steps.reduce((sum, step) => sum + stepOff(step), 0),
    landed, look: "card", token: steps.length,
  });
}

function TalkCard({ initial, configured, save, onScene, onMonth, footer, stages, shifts, focus, onClose, currentGuide }: {
  /** The card the pages open on: Version 3 on a replay (nothing marked, so each page is decided again), else the saved one. */
  initial: Card; configured: boolean;
  save: (card: Card, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onMonth: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Card>(pack.id, initial);
  const [viewing, setViewing] = useState<LineId>("refund");
  const [ran, setRan] = useState<{ card: Card; result: DayResult<Plate>; version: number } | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 800);
  const old = useMemo(() => playCard(version3, normalWeek()), []);
  const building = useMemo(() => {
    const v4 = new Set(cardLines.filter(({ id }) => draft[id] !== version3[id]).map(({ id }) => id));
    return reaction({ ...quiet, ...boardOf({ version: 4, card: draft, marks: { [viewing]: "changed" }, v4, projectNote: true }), look: placeOfLine(viewing) });
  }, [draft, viewing]);
  const running = useMemo(() => ran ? runScene(playback.done, ran.card, ran.version, null, ran.result.steps.length - playback.done.length) : null, [ran, playback.done]);
  useEffect(() => { onScene(running ?? building); }, [running, building, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  // Every kind the learner has handled at the pass (Arturo's test run is an item of its own, so it counts by itself).
  const met = useMemo(() => metKinds(shifts), [shifts]);
  // Leaving the opening's Version 3 week for the pages puts the room back on the card being written.
  const onView = useCallback((id: string) => { setViewing(id as LineId); setRan((last) => last?.version === 3 ? null : last); }, []);
  function run() {
    const { result, run: saved } = workDay<Plate>(anyPack, "normal", normalWeek(), (customers, limits) => playCard(draft, customers, limits),
      (customers, limits) => playCard(version3, customers, limits));
    save(draft, saved);
    setRan({ card: draft, result, version: 4 });
  }
  const settings: PlanSetting[] = pageIds.map((id) => {
    const page = pageCopy[id];
    // Every kind the page decides that the day by hand hasn't shown: the model page needs both trials to be decided.
    const unmet = page.kinds.filter((kind) => !met.has(kind));
    const skill = page.code ? kit.objective(page.code) : { code: kit.objectiveOf(page.skill), name: kit.tag(page.skill).name };
    return {
      id, name: pageName[id], room: page.room, line: page.line, question: page.question, hints: page.hints, skill,
      options: lineFor(id).options.map(({ id: value, label, detail }) => ({ id: value, label, detail })),
      picked: draft[id] ?? "", today: version3[id], kinds: page.kinds, sample: unmet.length ? unmet.map(sampleOf) : undefined,
    };
  });
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const oldWrong = old.steps.filter(({ correct }) => !correct).length;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="Card Version 4" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={onView} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Save Version 4 and run a normal week", rerun: "Run the week again", next: "Go to month-end", skip: "Show the whole week", today: "Version 3",
        room: "In the room", change: "Change it", old: "Run Version 3 on a normal week", begin: "Write Version 4" }}
      opening={configured ? undefined : {
        before: "This is Version 3, the card Bea and Theo work from now. Run a normal week on it and see where it goes wrong.",
        say: `Version 3 on a normal week: ${old.correct} of ${old.served} went in right, ${oldWrong} came back. Each one names the setting behind it.`,
        lines: runLines(old.steps),
        // One line per setting (what it does wrong): five settings fail on Version 3, and the box has to fit the screen.
        issues: groupIssues(old.steps, pageIds, (step) => blameOf(step, version3)).map((issue) => ({ ...issue, what: issue.because, because: "" })),
        onRun: () => setRan({ card: version3, result: old, version: 3 }),
      }}
      settings={settings}
      onPick={(setting, value) => { if (pageIds.includes(setting as LineId)) setDraft((card) => ({ ...card, [setting]: value })); }}
      run={ran && ran.version === 4 ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: runLines(playback.done),
        say: !playback.finished ? "Bea and Theo are working from Version 4. Watch the card."
          : wrong.length ? `${wrong.length} came back. Each one names the setting to change.`
          : "Everything went in the books right. Month-end is four weeks, both clerks, and Lina's bill." } : null}
      issues={ran && ran.version === 4 && playback.finished ? groupIssues(ran.result.steps, pageIds, (step) => blameOf(step, ran.card)) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => { if (ran?.version === 4) setDraft(ran.card); setRan(null); }} onNext={onMonth} progress={footer} />
  </>;
}

// ---- Stage 3: month-end -------------------------------------------------------------------------------------------------

const staff = "Arturo's review time";
const dayWords: DayWords = { who: "Arturo", period: "for the month", budget: "The bill", spend: "bill" };
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const kindOfStep = (step: DayStep<Plate>) => (step.actions[0].item as Plate).kind;

/** Why the month came closest to the limit it did, from the month's own steps (the slips' bill, or the rows Arturo checked). */
function closestWhy(result: DayResult<Plate>, id: string): string {
  if (id === "spend") {
    const slips = result.steps.filter((step) => kindOfStep(step) === "hard-batch").reduce((sum, step) => sum + step.spendCents, 0);
    return slips ? `The catering slips on the most capable model are ${formatCents(slips)} of it; the routine rows on the smaller model cost little.` : "";
  }
  if (id === "staff") {
    const checked = result.steps.filter((step) => step.actions.some(({ route }) => route === "review")).length;
    return checked ? `Most of it went on the ${plural(checked, "row")} with no type he checked by hand.` : "";
  }
  return "";
}

function TalkMonthEnd({ card, state, save, onScene, onCard, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  card: Card; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onCard: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [month, setMonth] = useState<{ result: DayResult<Plate>; old: DayResult<Plate> } | null>(null);
  const playback = usePlayback(month?.result.steps ?? null, 480);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const limits = pack.day.limits;
  const total = useMemo(() => monthEnd().length, []);
  const live = useMemo(() => runScene(playback.done, card, 4, limits.spendCents, month ? month.result.steps.length - playback.done.length : total),
    [playback.done, card, limits.spendCents, month, total]);
  useEffect(() => { onScene(live); }, [live, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const lina = pack.people.bigDay;
  // Something to reason from before the guess: what Version 3 used on the same month.
  const before = useMemo(() => playCard(version3, monthEnd(), limits), [limits]);
  function start() {
    const weeks = monthEnd();
    const { result, old, run } = workDay<Plate>(anyPack, "big", weeks, (customers, dayLimits) => playCard(card, customers, dayLimits),
      (customers, dayLimits) => playCard(version3, customers, dayLimits));
    pending.current = run;
    setMonth({ result, old: old ?? playCard(version3, weeks, limits) });
  }
  const off = (steps: readonly DayStep<Plate>[]) => steps.reduce((sum, step) => sum + stepOff(step), 0);
  const offLine = (steps: readonly DayStep<Plate>[]): RunLine[] => off(steps) ? [{ label: "books off Arturo's ledger", value: `$${off(steps).toFixed(2)}`, bad: true }] : [];
  const latest = playback.done.at(-1);
  const finished = month && playback.finished ? (() => {
    const { result, old } = month;
    const closest = closestLimit(result, limits, staff, [], dayWords);
    const oldWrong = old.steps.filter(({ correct }) => !correct).length;
    const why = closestWhy(result, closest.id);
    return {
      passed: result.passed,
      headline: old.stake > 0 && result.stake === 0
        ? <>Version 3 posted {plural(old.stake, "row")} wrong this month and ran a {formatCents(old.spendCents)} bill. Version 4 posted none, for {formatCents(result.spendCents)}.</>
        : result.passed ? <>Version 4 held month-end.</>
        : result.stake ? <>Version 4 posted {plural(result.stake, "row")} wrong this month. Each item below names the setting behind it.</>
        : <>Version 4 missed a goal this month. Each item below names the setting behind it.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} right` }, ...dayLines(result.steps, limits, "Arturo's time", "rows posted wrong", dayWords), ...offLine(result.steps)],
      // "Came back" counts every item that went wrong: the rows posted wrong plus the ones that only cost time or money.
      old: `Version 3 on the same month: ${oldWrong} of ${old.served} came back (${old.stake} posted wrong in the books, ${oldWrong - old.stake} more cost Arturo time or ran up the bill), $${off(old.steps).toFixed(2)} off his ledger, and ${old.staffMinutes} minutes of his fixing.`,
      guess: guess ? { right: guess === closest.id, text: why ? `${closest.text} ${why}` : closest.text } : undefined,
      goals: result.goals.map((goal) => ({ ...goal, label: goalLabel(goal.label, dayWords) })),
      issues: groupIssues(result.steps, pageIds, (step) => blameOf(step, card)),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!month} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Month-end" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={pageName}
      words={{ running: "Bea and Theo are working. You're not at the pass.", skip: "Skip to the last shift", again: "Run month-end again", goals: "To close the month",
        plan: "Version 4", change: "Change the card", guess: "Before month-end runs: which limit will Version 4 come closest to?",
        guessNote: `Version 3 on the same month used ${before.staffMinutes} minutes of Arturo's time and ran a ${formatCents(before.spendCents)} bill. A guess, not a score. Picking one starts the month.` }}
      person={{ name: lina.name, role: lina.role, portrait: lina.portrait, line: finished ? (finished.passed ? pack.day.held : pack.day.missed) : pack.day.brief }}
      before={month ? null : {
        goals: goalLabels(anyPack).map((label) => goalLabel(label, dayWords)),
        plan: cardLines.map(({ id, label }) => ({ name: label, value: optionOf(id, card[id])?.label ?? "" })),
        note: held ? `Version 4 closed the month on ${heldOn(held.date)}. Run it again any time you change the card.` : undefined,
        guesses: limitGuesses(limits, staff, [], dayWords), onGuess: (id) => { setGuess(id); start(); } }}
      running={month && !playback.finished ? { shown: playback.shown, total: month.result.served,
        lines: [...dayLines(playback.done, limits, "Arturo's time", "rows posted wrong", dayWords), ...offLine(playback.done)],
        latest: latest ? (() => { const action = latest.actions.at(-1)!; const plate = action.item as Plate; return `${plate.shift} · ${firstName(plate.clerk)}: ${action.text}`; })() : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setMonth(null); setGuess(null); }} onPlan={onCard} progress={footer} />
  </>;
}
