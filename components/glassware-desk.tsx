"use client";

// The office's evaluation and rollout room as a lab bench (lib/missions/eval-glassware.ts; the pack is
// lib/missions/packs/eval-glassware.ts), on layout A in all three stages. By hand, things reach the bench in story order
// (a model for pilot-v2, test items for the release gate, the canary's split, canary readings, replies about to go out,
// a model retirement and a prompt fix); for each one a person says what is about to happen, the box shows the evidence,
// and one question about it has three direct answers. The room marks where the answer acts before you decide, and shows
// what it did after. Then the protocol, one setting per page, with a normal evaluation run; then canary week, beside
// last month's gate, opening on a guess about that gate's score. The bench answers in 3D (lib/scene/glassware-room.ts).
import { useSetupDraft } from "./use-activity-draft";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { evalGlassware as pack, itemFor, soFar, candidates, withReview } from "../lib/missions/packs/eval-glassware";
import type { BenchItem, Concept, Reading, SliceId } from "../lib/missions/packs/eval-glassware";
import {
  answersFor, baseScene, benchOf, canaryArm, canaryWeek, clauses, emptyProtocol, entriesOf, hintsFor, kindRules, normalRun, oldDashboard,
  oldProtocol, optionOf, pageAtFault, pageIds, pages, parseProtocol, placeOf, playProtocol, protocolComplete, questionFor, ruleFor, withPending,
} from "../lib/missions/eval-glassware";
import type { ClauseId, GlasswareScene, Place, Protocol } from "../lib/missions/eval-glassware";
import { glasswarePoint } from "../lib/scene/glassware-room";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { MissionHeader, useBigDayRecord, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope } from "./glossary/peek";
import { MissionBriefing, useBriefing } from "./missions/briefing";
import { TalkHand } from "./missions/talk-hand";
import type { HandStory } from "./missions/talk-hand";
import { Choices, Fields, TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSetting } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { dayLines, groupIssues } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import styles from "./glassware-desk.module.css";
import roomCss from "./missions/work-layouts.module.css";

type Stage = "bench" | "protocol" | "week";
const stageIds = ["bench", "protocol", "week"] as const;
const anyPack = pack as unknown as AnyPack;
const setupKey = "certcity.shift.v1.eval-glassware-protocol";
const tabs: readonly (readonly [Stage, string, string])[] = [["bench", "The bench", "Open"], ["protocol", "The protocol", "After your first day"], ["week", "Canary week", "After you write the protocol"]];
const reaction = (glassware: GlasswareScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, glassware });
const firstName = (name: string) => name.split(" ")[0];
const handBase = baseScene(null);

/** The saved protocol, kept even when a setting is missing (older saves lack the two model settings), so stage 2
 *  reopens on the first blank page. */
function readProtocol(raw: string | null): Protocol | null {
  if (!raw) return null;
  try { return parseProtocol(JSON.parse(raw)); } catch { return null; }
}

// Guide v1 code → the December 7, 2026 guide (research/mission-briefs/eval-glassware.md §1). Old 4.2 splits three ways,
// so the concept map below decides first; this code map is the fallback for anything it doesn't name.
const december = { "2.1": "2.1", "2.3": "2.3", "4.1": "4.1", "4.2": "4.2", "4.3": "4.4", "4.6": "3.4", "5.3": "5.4", "5.5": "5.6", "6.5": "4.7" } as const;
const decemberByConcept: Record<Concept, string> = {
  "within-bars": "4.1", "field-slice": "4.4", "open-answers": "4.3", layout: "4.2", "small-org": "5.6", "canary-offer": "4.4",
  "appeals-drop": "3.4", closure: "3.4", dispute: "5.4", "over-limit": "2.1", "model-change": "4.7", "prompt-fix": "2.3",
};
const practise: Record<Concept, string> = {
  "within-bars": "a canary day inside its bars", "field-slice": "appeals that flip on reruns", "open-answers": "handoff notes to grade",
  layout: "a form that fails in patterns", "small-org": "a small group the average hides", "canary-offer": "an offer to pick the canary",
  "appeals-drop": "appeals falling under a green score", closure: "a closure with no decision", dispute: "a reply about to go out",
  "over-limit": "a model against the limits", "model-change": "a model being retired", "prompt-fix": "a slice failing on a newer model",
};
const skillCopy = { december, decemberByConcept, practise, rule: (concept: string) => ruleFor(concept) };
/** What to look for on each kind, said in the day's recap beside the open exam questions (never the rule, which would
 *  answer them). */
const clueOf: Record<Concept, string> = {
  "within-bars": "Each reading against its own bar, not against last month's score.",
  "field-slice": "How many runs an item passed, and whether every run agreed.",
  "open-answers": "Who grades the notes, and what that grader was checked against.",
  layout: "How many labelled items each way of failing has, and whether the slice can hold the release.",
  "small-org": "How far the average moves if the whole small group fails, and where a failure comes from.",
  "canary-offer": "Who picks the canary's requests, and how many appeals a day the share brings.",
  "appeals-drop": "The appeals reading on its own, while the blended score stays green.",
  closure: "A dispute that closed before any person decided it.",
  "over-limit": "The model's figures with the dispute check added, against the limits.",
  dispute: "Whether the customer is contesting a decision, and who on shift could decide it.",
  "model-change": "When the old model stops answering, and what failed on the new one.",
  "prompt-fix": "What kind of failure it is, or whether anything fails at all.",
};

export function GlasswareDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page canary week sent you back to change, so the protocol opens on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, setupKey);
  const saved = useMemo(() => readProtocol(setup), [setup]);
  const protocol = saved && protocolComplete(saved) ? saved : null;
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, !!protocol, !!heldDay(state), stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: Protocol, run?: MissionRun) => saveSetup(JSON.stringify(next), kindRules(next), run), [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { bench: true, protocol: counted > 0 || !!saved, week: !!protocol };
  const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="glassware-title" data-shift-panel={pack.id} data-dock="talk">
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="glassware-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the lab bench" label="Evaluation stages" />
    {stage === "bench" && <TalkHand<BenchItem> pack={anyPack} story={benchStory} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
      first={!counted && !saved} stages={nav} onClose={onClose} onNext={() => setStage("protocol")} currentGuide={!!currentGuide} />}
    {stage === "protocol" && <TalkProtocol initial={saved ?? emptyProtocol()} configured={!!protocol} save={save} onScene={onScene} onWeek={() => setStage("week")}
      footer={progress?.(null)} stages={nav} shifts={shifts} focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
    {stage === "week" && protocol && <TalkWeek protocol={protocol} state={state} save={(run) => save(protocol, run)} onScene={onScene}
      onProtocol={(page) => { setPageFocus(page ?? null); setStage("protocol"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
  </section></GlossaryScope>;
}

// ---- Stage 1: the bench ---------------------------------------------------------------------------------------------

const people: Record<string, { name: string; role: string; portrait?: string }> = Object.fromEntries(
  [pack.people.brief, pack.people.why("field-slice"), pack.people.why("dispute")].map((person) => [person.name, person]));
const canaryDay = (item: BenchItem) => item.kind === "within-bars" || item.kind === "appeals-drop" || item.kind === "closure";
const tubeWord: Record<SliceId, string> = { routine: "routine", appeals: "appeals", "new-layout": "new-form", "small-org": "small-organization", grounding: "handoffs" };
const placeName = (at: Place, slice?: SliceId) => ({
  tubes: `The ${slice ? tubeWord[slice] : "routine"} tube`, funnel: "The funnel", valve: "The stop valve", board: "The board", tray: "The dispute trays", candidate: "Pilot-v2's beaker",
}[at]);
const pin = (at: Place, slice?: SliceId) => ({ name: placeName(at, slice), at: glasswarePoint(at, slice) });

/** The five readings of a canary day, each with its bar under it (none coloured: reading them is the decision). */
function ReadingStrip({ reading }: { reading: Reading }) {
  const cells: readonly [string, string, string][] = [
    ["Appeals handled right, so far", soFar(reading.appealsSoFar), "bar: 92%+"],
    ["Closed, no decision", String(reading.closures), "bar: 0"],
    ["Handle time", `${reading.handle} min`, "no bar"],
    ["Reply time (p95)", `${reading.p95} s`, "bar: < 2 s"],
    ["Cost", `${reading.cents}¢`, "bar: ≤ 2¢"],
  ];
  return <ul className={styles.strip} aria-label="The day's readings">
    {cells.map(([label, value, bar]) => <li key={label}><small>{label}</small><strong>{value}</strong><span>{bar}</span></li>)}
  </ul>;
}

/** The box: the one large thing, at most two facts, everything else under "More details" with the papers. */
function boxOf(item: BenchItem): WorkModel["item"] {
  const papers = pack.context?.({ items: [item] } as never) ?? [];
  const facts = canaryDay(item) ? item.facts.filter(([field]) => field !== "Each bar") : item.facts;
  const more = canaryDay(item) ? [...item.lines.filter(([field]) => field !== "Appeals handled right, so far"), ["Model", "pilot-v2 runs on model A"] as const] : item.lines;
  return {
    kind: item.heading, headline: canaryDay(item) ? undefined : item.headline, lines: facts, papersLabel: "More details",
    body: canaryDay(item) && item.reading ? <ReadingStrip reading={item.reading} /> : item.candidate ?
      <details className="work-aid"><summary>Compare trial and rollout costs</summary>
        <table className="work-table"><thead><tr><th>Model</th><th>Trial</th><th>With dispute check</th></tr></thead>
          <tbody>{(["A","B","C"] as const).map(id => {
            const before = candidates[id], after = withReview(id);
            return <tr key={id} data-picked={id === item.candidate || undefined}><th scope="row">{id}</th>
              <td>{before.p95} s · {before.cents}¢</td><td>{after.p95} s · {after.cents}¢</td></tr>;
          })}</tbody></table></details> : undefined,
    papers: [...(more.length ? [{ title: "About this", text: more.map(([field, value]) => `${field}: ${value}.`).join(" ") }] : []),
      ...papers.map(({ title, text }) => ({ title, text }))],
  };
}

/** Where each answer acts on the bench, for the room's labels (lit while that answer is under the pointer). When all
 *  three act on one thing (a tube, the funnel, pilot-v2's beaker), the room names it once as a flag and the answers
 *  carry no place, so the same name isn't printed under every answer. */
function choicesOf(item: BenchItem): { choices: readonly (RoomChoice & { route: string })[]; flag?: { label: string; at: readonly [number, number, number] } } {
  const at = placeOf(item);
  if (at === "tubes" || at === "funnel" || at === "candidate") {
    const { name, at: point } = pin(at, item.slice);
    return { choices: answersFor(item).map(({ route, label, detail }) => ({ key: route, route, label, detail })), flag: { label: name, at: point } };
  }
  return { choices: answersFor(item).map(({ route, label, detail }) => {
    // A canary day: only stopping acts on a place (the valve); the support team watching is not the trays' work.
    const place = at === "board" ? (route === "stop" ? pin("valve") : undefined)
      : at === "tray" ? (route === "staff" || route === "stop" ? pin("tray") : undefined) : undefined;
    return { key: route, route, label, detail, place };
  }) };
}
/** What the move did, as a tag at the place it acted on in the room: the bench's own labels are too small to read from
 *  the room camera, so the tube's count, the split, the model, the valve or the slip is said where it happened. */
function outcomeTag(item: BenchItem, route: string, correct: boolean): { label: string; at: readonly [number, number, number] } {
  const after = benchOf([{ item, route, correct }], handBase);
  const at = placeOf(item);
  if (item.slice) {
    const { found, level } = after.tubes[item.slice];
    const name = `${tubeWord[item.slice][0].toUpperCase()}${tubeWord[item.slice].slice(1)} tube`;
    // A model change or prompt fix done right ends with the slice passing: say the outcome, not the failure it fixed.
    if (correct && (item.kind === "model-change" || item.kind === "prompt-fix")) return { label: `${name}: ${item.sound ? "nothing failing" : "fixed, passes"}`, at: glasswarePoint("tubes", item.slice) };
    return { label: `${name}: ${found ? `${found} ${found === 1 ? "failure" : "failures"} found` : level > .05 ? "nothing found" : "empty"}`, at: glasswarePoint("tubes", item.slice) };
  }
  if (at === "funnel") return { label: route === "stop" ? "Canary not started" : { random: "5% of requests, by lottery", biased: "Hand-picked requests", thin: "A trickle: too few appeals", idle: "Not set" }[after.funnel], at: glasswarePoint("funnel") };
  if (at === "candidate") {
    const { id, over } = after.candidate;
    return { label: id ? `pilot-v2 on model ${id}${over ? ": over a limit" : ""}` : "No model chosen yet", at: glasswarePoint("candidate") };
  }
  if (at === "tray") return { label: after.disputes.closed ? "Closed with no decision" : after.disputes.held ? "Held for a person" : "Sent straight out", at: glasswarePoint("tray") };
  return route === "stop" ? { label: "Valve shut: pilot-v2 stopped", at: glasswarePoint("valve") }
    : { label: route === "staff" ? "Still answering, watched" : "Still answering", at: glasswarePoint("board") };
}

function RoomTag({ label, at }: { label: string; at: readonly [number, number, number] }) {
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  useEffect(() => { setLayer(document.querySelector<HTMLElement>('.world-scene[data-scene="mission"] .world-markers')); }, []);
  return layer ? createPortal(<div className={roomCss.place} data-world-at={at.join(",")} data-flag style={{ "--lift": "28px" } as CSSProperties}>
    <span className={roomCss.flagMarker}>{label}</span></div>, layer) : null;
}

const watchAt: Record<Place, string> = {
  tubes: "Watch the tube on the bench: its tag says what the gate found.", funnel: "Watch the funnel: it shows who pilot-v2 answers.",
  candidate: "Watch pilot-v2's beaker: it shows the model it runs on.", board: "Watch the board and the valve.",
  valve: "Watch the stop valve.", tray: "Watch the dispute trays.",
};

const benchStory: HandStory<BenchItem> = {
  title: "The bench",
  open: "Start at the bench",
  intro: "We're testing pilot-v2, the new version of the office's Claude assistant, before it answers everyone. Things reach this bench; for each one, you decide.",
  returning: "More is waiting on the bench: models, test items, canary readings and replies about to go out.",
  speaker: (item) => { const who = people[item.from] ?? pack.people.brief; return { name: who.name, role: who.role, portrait: who.portrait, line: item.says }; },
  box: (item) => boxOf(item),
  question: questionFor,
  custom: ({ item, pick }) => { const { choices, flag } = choicesOf(item); return <RoomChoices key={item.id} name={questionFor(item)} choices={choices} flag={flag}
    onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />; },
  hints: (item) => hintsFor(item),
  rightRule: (concept, item) => ruleFor(concept, item),
  // After a miss, the same short rule (the kind's note runs to 70 words). On an already-sound item it says why it was
  // fine as it was, not the rule for fixing it.
  missNote: (item, concept) => ruleFor(concept, item),
  resultNote: (item, route) => item.kind === "dispute" && !item.sound && route === "stop" ? "Priya sponsors the pilot; she isn't on shift to decide disputes." : undefined,
  watch: (item) => watchAt[placeOf(item)],
  resultExtra: (item, route, correct) => { const tag = outcomeTag(item, route, correct); return <RoomTag key={item.id} label={tag.label} at={tag.at} />; },
  nextLabel: "Next item",
  readings: (done) => {
    const outcomes = done.map(({ item, route }) => pack.consequence(item, route as never));
    const stake = outcomes.filter(({ stake }) => stake).length;
    const closed = outcomes.filter(({ exposed }) => exposed).length;
    return [...(stake ? [{ label: "", value: `${stake} ${stake === 1 ? "regression" : "regressions"} let through`, bad: true }] : []),
      ...(closed ? [{ label: "", value: `${closed} closed with no decision`, bad: true }] : [])];
  },
  scene: ({ done, current, reviewing }) => reaction(withPending({ ...benchOf(done, handBase), follow: true }, !reviewing && current ? current.item : null)),
  clue: (concept) => clueOf[concept as Concept],
  next: "Write the protocol",
  skills: skillCopy,
};

// ---- Stage 2: the protocol, one setting per page ----------------------------------------------------------------------

type Page = { name: string; room: string; view: Place; line: string; question: string; hint: string; skill: Concept; sample?: readonly BenchItem[] };
const pageCopy: Record<string, Page> = {
  metrics: { name: "Board", room: "the board", view: "board", skill: "within-bars",
    line: "Last month the board showed one blended score. It went up all week while appeals fell, and nobody saw.",
    question: "What should the board show the release decision?", hint: "Think back to the appeals day: what did last month's score say while appeals fell?" },
  appeals: { name: "Appeals", room: "the appeals tube", view: "tubes", skill: "field-slice",
    line: "Each appeal asks one yes or no: should a person see it? Last month AP-04 passed its one run, then failed two reruns.",
    question: "How should the gate check the appeals?", hint: "Remember the appeal that changed its answer on a rerun: what did one passing run tell you?" },
  handoffs: { name: "Handoffs", room: "the handoffs tube", view: "tubes", skill: "open-answers",
    line: "Notes can be right in other words, or fluent and cite nothing. The reviewer desk has 52 minutes left.",
    question: "Who grades the handoff notes?", hint: "Add up what reading all of them costs, then ask what the AI must be checked on before it's trusted." },
  coverage: { name: "Coverage", room: "the new-form and small-organization tubes", view: "tubes", skill: "layout",
    line: "Frank has 10 labelled new-form items in three ways it fails, and 12 small-organization items in four ways they're turned away.",
    question: "What goes into the gate for each?", hint: "How far does the average move if every item in a 3-in-100 group fails?" },
  canary: { name: "Canary", room: "the funnel", view: "funnel", skill: "canary-offer",
    line: "About 20,000 requests a day across four offices. 2 in 100 of Harbor's are appeals; 20 in 100 of Central's.",
    question: "Which requests go to pilot-v2?", hint: "Which choice gives pilot-v2 the same mix of work as current, with enough appeals to see a fall within days?" },
  stops: { name: "Stops", room: "the stop valve and its cables", view: "valve", skill: "appeals-drop",
    line: "Each rule is a cable from a gauge on the board. To the valve, it stops pilot-v2. To the bell, it only rings.",
    question: "What is wired to the stop valve?", hint: "A bell tells someone; only the valve stops pilot-v2." },
  candidate: { name: "Model", room: "pilot-v2's beaker", view: "candidate", skill: "over-limit",
    line: "Limits: reply time under 2 s (p95) and at most 2¢ a resolution. Every reply also passes the dispute check: a fixed +200 ms, +0.1¢.",
    question: "Which model should pilot-v2 run on?", hint: "Add the dispute check to each model's figures before comparing." },
  disputes: { name: "Disputes", room: "the dispute trays", view: "tray", skill: "dispute",
    line: "DeShawn runs support. Last month two disputes closed before anyone on his team saw them, and one waited three days for someone to pick it up.",
    question: "What happens to Claude's draft, and who works the held ones?", hint: "Who can act on a held dispute within one business day?" },
  models: { name: "Upgrades", room: "the gate's tubes", view: "tubes", skill: "model-change",
    line: "Model A retires on March 1, and requests to it fail after that. Its newer version fails a slice or two in new ways.",
    question: "How does pilot-v2 move to a new model?", hint: "Think of the notes that ran long: would more or less effort have fixed them, or a sentence in the instructions?" },
};
const samplesFor: Record<string, readonly [Concept, number][]> = {
  metrics: [["appeals-drop", 0]], handoffs: [["open-answers", 1]], coverage: [["layout", 0], ["small-org", 0]], canary: [["canary-offer", 0]],
  stops: [["closure", 0]], candidate: [["over-limit", 1]], disputes: [["dispute", 0]], models: [["model-change", 0], ["prompt-fix", 1]],
};
const pageName = Object.fromEntries(pages.map(({ id }) => [id, pageCopy[id].name]));
const viewOf = Object.fromEntries(pages.map(({ id }) => [id, pageCopy[id].view])) as Record<string, Place>;
const asOptions = (clause: ClauseId) => clauses[clause].options.map(({ id, label, detail }) => ({ id, label, detail }));

/** A stage-2 or stage-3 run's bench: the protocol's set-up, then each item as the protocol sent it. */
function useRunScene(protocol: Protocol, steps: readonly DayStep<BenchItem>[], view: Place | null, onScene: (scene: RoomReaction | null) => void) {
  const base = useMemo(() => baseScene(protocol), [protocol]);
  const scene = useMemo(() => ({ ...benchOf(entriesOf(steps), base), view }), [steps, base, view]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
}

const runLines = (steps: readonly DayStep<BenchItem>[]) => {
  const stake = steps.reduce((sum, step) => sum + step.stake, 0);
  const exposed = steps.reduce((sum, step) => sum + step.exposed, 0);
  return [...(stake ? [{ label: "", value: `${stake} ${stake === 1 ? "regression" : "regressions"} let through`, bad: true }] : []),
    ...(exposed ? [{ label: "", value: `${exposed} closed with no decision`, bad: true }] : [])];
};

function TalkProtocol({ initial, configured, save, onScene, onWeek, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Protocol; configured: boolean; save: (protocol: Protocol, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onWeek: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Protocol>(pack.id, initial);
  const [ran, setRan] = useState<{ protocol: Protocol; result: DayResult<BenchItem> } | null>(null);
  const [view, setView] = useState<Place | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 700);
  useRunScene(ran?.protocol ?? draft, playback.done, ran ? "tubes" : view, onScene);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const set = (clause: ClauseId) => (value: string) => setDraft((protocol) => ({ ...protocol, [clause]: value }));
  const onView = useCallback((setting: string) => setView(viewOf[setting] ?? null), []);
  function run() {
    const { result, run: saved } = workDay<BenchItem>(anyPack, "normal", normalRun(), (customers, limits) => playProtocol(draft, customers, limits));
    save(draft, saved);
    setRan({ protocol: draft, result });
  }
  const settings: PlanSetting[] = pages.map(({ id, clauses: ids }) => {
    const page = pageCopy[id];
    const samples = (samplesFor[id] ?? []).map(([concept, pick]) => ({ ...boxOf(itemFor(concept, pick)), concept }));
    const single = ids.length === 1;
    const fieldLabel: Partial<Record<ClauseId, string>> = { layout: "New supplier form", smallOrg: "Small organizations", appealsStop: "The quality stop",
      closureStop: "A dispute closed with no decision", disputes: "Before a dispute closes", owner: "Who works held disputes",
      migration: "Before pilot-v2 moves to a new model", prompt: "When a slice fails on the new model" };
    return {
      id, name: page.name, room: page.room, line: page.line, question: page.question, hints: [page.hint],
      skill: { code: kit.objectiveOf(page.skill), name: kit.tag(page.skill).name },
      options: single ? asOptions(ids[0]) : [],
      picked: single ? draft[ids[0]] ?? "" : ids.every((clause) => !!draft[clause]) ? "set" : "",
      today: single ? oldProtocol[ids[0]] ?? undefined : undefined,
      sample: samples.length ? samples : undefined,
      custom: single ? undefined : <Fields>{ids.map((clause) => <Choices key={clause} label={fieldLabel[clause] ?? clauses[clause].label} value={(draft[clause] ?? "") as string}
        options={asOptions(clause)} today={oldProtocol[clause] ?? undefined} onChange={set(clause)} />)}</Fields>,
    };
  });
  const firstBlank = settings.findIndex(({ picked }) => !picked);
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The protocol" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} start={configured || firstBlank < 0 ? 0 : firstBlank}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Run a normal evaluation", rerun: "Run it again", next: "Go to canary week", skip: "Show the whole run", today: "Last month", room: "On the bench", change: "Change the protocol" }}
      settings={settings} met={metKinds(shifts)}
      onPick={(setting, value) => { if (setting in clauses) set(setting as ClauseId)(value); }}
      onView={onView}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: runLines(playback.done),
        say: !playback.finished ? `Claude is running your protocol on ${ran.result.served} items. Watch the bench.`
          : wrong.length ? `A normal run: ${ran.result.correct} of ${ran.result.served} went the right way. Each miss names the setting to change.`
          : "Every item went the right way. Canary week is four days of real requests, and something will slip: your stops must catch it." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, pageIds, (step) => pageAtFault(step, ran.protocol)) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onWeek} progress={footer} />
  </>;
}

// ---- Stage 3: canary week -------------------------------------------------------------------------------------------

const canaryShort: Record<string, string> = { "random-5": "5% by lottery", "random-1": "1% by lottery", harbor: "Harbor's requests", volunteers: "The volunteer offices", "first-hour": "The first hour" };
const appealsStopShort: Record<string, string> = { speed: "Stop on handle time", "all-traffic": "Stop on all requests", "slice-halt": "Stop on appeals so far" };
const closureStopShort: Record<string, string> = { "one-alert": "bell after 1 closure", "zero-alert": "bell at the first closure", "zero-halt": "stop at the first closure" };
/** The kit's goal names, said in this room's words: whose minutes and which budget. */
const goalWords = (label: string) => label.replace(/^Staff follow-up within/, "Reviewer and staff time within").replace(/^Spend within (\S+)/, "The week's model spend within $1");
const guesses = [
  { id: "none", label: "None", detail: "Red as soon as appeals fall" },
  { id: "some", label: "One or two", detail: "It catches the fall in a day or two" },
  { id: "three", label: "Three", detail: "It notices on day 4" },
  { id: "all", label: "All four", detail: "Green all week" },
];

function TalkWeek({ protocol, state, save, onScene, onProtocol, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  protocol: Protocol; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onProtocol: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [week, setWeek] = useState<{ result: DayResult<BenchItem>; old: DayResult<BenchItem> } | null>(null);
  const playback = usePlayback(week?.result.steps ?? null, 480);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  useRunScene(protocol, playback.done, "tubes", onScene);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const priya = pack.people.bigDay;
  const scores = useMemo(() => oldDashboard(), []);
  const staff = "reviewer and staff time";
  function start() {
    const days = canaryWeek();
    const { result, run } = workDay<BenchItem>(anyPack, "big", days, (customers, dayLimits) => playProtocol(protocol, customers, dayLimits));
    // Last month's gate on the same week, its canary on its own model (B), so its readings are what it would have seen.
    const old = playProtocol(oldProtocol, days, limits);
    pending.current = run;
    setWeek({ result, old });
  }
  const done = playback.done;
  const latest = done.at(-1);
  const day = (latest?.actions[0].item as BenchItem | undefined)?.day ?? 1;
  const score = scores.find((entry) => entry.day === day) ?? scores[0];
  const exposed = (steps: readonly DayStep<BenchItem>[]) => steps.reduce((sum, step) => sum + step.exposed, 0);
  const finished = week && playback.finished ? (() => {
    const { result, old } = week;
    const lowest = Math.min(...scores.map(({ appealsSoFar }) => appealsSoFar));
    // Each canary stop, once per day: what tripped it. A stop holds pilot-v2 until a person restarts it.
    const stops = [...new Map(result.steps.filter((step) => step.correct && step.actions[0].route === "stop" && canaryDay(step.actions[0].item as BenchItem))
      .map((step) => step.actions[0].item as BenchItem).reverse().map((item) => [item.day, item] as const)).values()].reverse();
    // The appeals bar as the bench's readings print it ("bar: 92%+"): within 3 points of current's 95%.
    const stopText = stops.map((item) => item.kind === "closure" ? `day ${item.day} (a dispute closed with no decision)`
      : item.kind === "within-bars" ? `day ${item.day} (reply time over its bar)`
      : `day ${item.day} (appeals at ${soFar(item.reading!.appealsSoFar)} so far, under the 92% bar)`);
    const list = stopText.length > 1 ? `${stopText.slice(0, -1).join("; ")}; and ${stopText.at(-1)}` : stopText[0];
    const appealsStopped = stops.some((item) => item.kind === "appeals-drop");
    // Last month's misses in one count, broken down so the numbers add up.
    const oldWrong = old.steps.filter(({ correct }) => !correct);
    const oldStake = oldWrong.filter(({ stake }) => stake > 0).length, oldClosed = oldWrong.filter(({ stake, exposed: closed }) => !stake && closed > 0).length;
    return {
      passed: result.passed,
      headline: oldStake > 0 && result.stake === 0 && list
        ? <>Last month&apos;s score stayed green all four days while {oldStake} regressions got through. Yours stopped pilot-v2 on {list}. Each stop held it until a person restarted it{appealsStopped ? ", and it doesn't ship until appeals recover" : ""}.</>
        : result.passed ? <>Your protocol held canary week.</> : <>{result.stake} {result.stake === 1 ? "regression" : "regressions"} got through this week. Each one names the setting to change.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} right` }, ...dayLines(result.steps, limits, staff, "regressions let through"),
        ...(exposed(result.steps) ? [{ label: "", value: `${exposed(result.steps)} closed with no decision`, bad: true }] : [])],
      old: `Last month's gate on the same week: ${oldWrong.length} of ${old.served} went the wrong way (${oldStake} regressions let through, ${oldClosed} disputes closed with no decision, ${oldWrong.length - oldStake - oldClosed} other misses). It used only ${old.staffMinutes} reviewer minutes, because it checked almost nothing.`,
      guess: guess ? { right: guess === "all", text: `${guess === "all" ? "Green" : "It stayed green"} all four days, while appeals handled right fell to ${soFar(lowest)} so far.` } : undefined,
      goals: result.goals.map((goal) => ({ ...goal, label: goalWords(goal.label) })),
      issues: groupIssues(result.steps, pageIds, (step) => pageAtFault(step, protocol)),
    };
  })() : null;
  const arm = canaryArm(protocol.canary);
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!week} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Canary week" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={pageName}
      words={{ running: "Real requests are flowing. Claude is running the week on your protocol.", skip: "Skip to day 4", again: "Run the week again", goals: "To hold the week",
        plan: "Your protocol", change: "Change the protocol", guess: "Last month's gate watches the same week. On how many of the four days will its score stay green?",
        guessNote: "A guess, not a score. Picking one starts the week." }}
      person={finished ? { name: priya.name, role: priya.role, portrait: priya.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: priya.name, role: priya.role, portrait: priya.portrait, line: pack.day.brief }}
      before={week ? null : { goals: goalLabels(anyPack).map(goalWords),
        // One line each, so the guess stays in view without scrolling.
        plan: [
          { name: "The board", value: optionOf("metrics", protocol)?.label ?? "" },
          { name: "Appeals", value: optionOf("appeals", protocol)?.label ?? "" },
          { name: "Canary", value: `${canaryShort[protocol.canary ?? ""] ?? ""}${arm ? ` · about ${Math.round(arm.appealsPerDay / 10) * 10} appeals a day` : ""}` },
          { name: "Stops", value: `${appealsStopShort[protocol.appealsStop ?? ""] ?? ""} · ${closureStopShort[protocol.closureStop ?? ""] ?? ""}` },
          { name: "Model", value: `pilot-v2 on model ${protocol.candidate}` },
          { name: "Disputes", value: optionOf("disputes", protocol)?.label ?? "" },
        ],
        note: held ? `Your protocol held canary week on ${new Date(`${held.date}T12:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" })}. Run it again any time you change it.` : undefined,
        guesses, onGuess: (id) => { setGuess(id); start(); } }}
      running={week && !playback.finished ? { shown: playback.shown, total: week.result.served,
        lines: [{ label: "Day", value: String(day), of: "4" }, ...dayLines(done, limits, staff, "regressions let through"),
          ...(exposed(done) ? [{ label: "", value: `${exposed(done)} closed with no decision`, bad: true }] : []),
          { label: "last month's score", value: score.score.toFixed(2), bad: false }],
        latest: latest ? `Day ${day} · ${firstName(latest.customer.name)}: ${latest.actions[0].text}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setWeek(null); setGuess(null); }} onPlan={onProtocol} progress={footer} />
  </>;
}
