"use client";

// Jefferson Market Hall's archive import as a freight dock (lib/missions/night-freight.ts). Stage 1, by hand: at night
// each piece of work reaches Claude live or on the night truck (or goes to the packing bench first); in the morning each
// answer comes back in any order and goes on a row, back on the truck, to staff or to the bench. Stage 2 writes the
// standing manifest one line a page, from the old import's; stage 3 runs the 40-record night on it beside the old import.
// The dock answers in 3D (lib/scene/freight-room.ts) through RoomReaction.freight. Brief: research/mission-briefs/night-freight.md.
import { useSetupDraft } from "./use-activity-draft";
import { Truck } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { arranged } from "../lib/missions/arrange";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayCustomer, DayLimits, DayResult, DayStep } from "../lib/missions/kit";
import { nightFreight as pack, rowOf, stallFirstCents } from "../lib/missions/packs/night-freight";
import type { Freight, Route } from "../lib/missions/packs/night-freight";
import {
  answersOf, blockOf, bigNight, blameOf, clues, eventsOf, evidenceOf, finishedOf, freightScene, hintsOf, lineKeys,
  lineLabel, manifestComplete, manifestRules, manifestToStored, missOf, normalNight, oldManifest, oldNightLine, pageIds, pages, placeOf, playNight,
  playOld, practise, questionOf, ruleOf, rules, sayOf, slotOf, speakerOf, storedToManifest, tallyMoves, tallyOf, watchOf, whyOf,
} from "../lib/missions/night-freight";
import type { DockEvent, FreightScene, Manifest, SettingId, Spot } from "../lib/missions/night-freight";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { freightPoint, slotPoint } from "../lib/scene/freight-room";
import { GlossaryScope } from "./glossary/peek";
import { MissionBriefing, useBriefing } from "./missions/briefing";
import { MissionHeader, heldOn, useBigDayRecord, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { Choices, Fields, TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSample, PlanSetting, RunLine } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { closestLimit, dayLines, groupIssues, limitGuesses } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import styles from "./freight-desk.module.css";

type Stage = "dock" | "manifest" | "night";
const stageIds = ["dock", "manifest", "night"] as const;
/** The manifest, saved as `setting:<line>` keys (the per-kind rules it amounts to are saved beside it for the shared kit). */
const manifestKey = "certcity.shift.v1.night-freight-manifest";
const tabs: readonly (readonly [Stage, string, string])[] = [
  ["dock", "The loading dock", "Open"], ["manifest", "The manifest", "After your first night"], ["night", "The 40-record night", "After the manifest"],
];
const anyPack = pack as unknown as AnyPack;
const reaction = (freight: FreightScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, freight });

/** A saved manifest (old saves included), every line not set taken from the old import, so the pages never open blank. */
function readManifest(raw: string | null): Manifest | null {
  if (!raw) return null;
  try { return storedToManifest(JSON.parse(raw)); } catch { return null; }
}
const filled = (manifest: Manifest | null): Manifest => {
  const out = { ...oldManifest };
  if (manifest) for (const key of lineKeys) if (manifest[key]) (out as Record<string, string | null>)[key] = manifest[key];
  return out;
};

// The exam bridge: the pack's objectives (guide v1.1) and where each sits in the December 7, 2026 guide (brief §1).
const december = { "2.3": "2.1", "2.4": "2.4", "5.4": "5.3", "6.2": "6.2" } as const;
const skillCopy = { december, practise, rule: (concept: string) => rules[concept as keyof typeof rules] };

export function FreightDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, manifestKey);
  const manifest = useMemo(() => readManifest(setup), [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const configured = !!manifest && manifestComplete(manifest);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, configured, !!heldDay(state), stageIds);
  // The line the 40-record night sent you back to change, so the manifest opens on it.
  const [focus, setFocus] = useState<string | null>(null);
  // A manifest saved on an earlier visit opens on the old import's lines with nothing of the learner's marked, so a replay
  // is decided again (and the old import can be run first); one saved this visit, or a line sent back from stage 3, as left.
  const [savedNow, setSavedNow] = useState(false);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: Manifest, run?: MissionRun) => {
    setSavedNow(true);
    saveSetup(JSON.stringify(manifestToStored(next)), manifestRules(next), run);
  }, [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { dock: true, manifest: counted > 0 || configured, night: configured };
  const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage,
    onStage: (id) => { setFocus(null); setStage(id as Stage); } };
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="freight-title" data-shift-panel={pack.id} data-dock="talk">
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="freight-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the loading dock" label="Loading dock stages" />
    {stage === "dock" && <TalkDock shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} stages={nav}
      onClose={onClose} onNext={() => setStage("manifest")} currentGuide={!!currentGuide} />}
    {stage === "manifest" && <TalkManifest key={focus ?? "all"} initial={configured && !savedNow && !focus ? { ...oldManifest } : filled(manifest)} configured={configured}
      fresh={configured && !savedNow && !focus} save={save}
      onScene={onScene} onNight={() => { setFocus(null); setStage("night"); }} footer={progress?.(null)} stages={nav} shifts={shifts} focus={focus}
      onClose={onClose} currentGuide={!!currentGuide} />}
    {stage === "night" && manifest && configured && <TalkBigNight manifest={manifest} state={state} record={(run) => save(manifest, run)} onScene={onScene}
      onPlan={(line) => { setFocus(line ?? null); setStage("manifest"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts}
      onClose={onClose} currentGuide={!!currentGuide} />}
  </section></GlossaryScope>;
}

// ---- Stage 1: the loading dock, by hand -----------------------------------------------------------------------------------

/** The box: the one large thing (the words, the label, the answer, what came back), at most two facts, the rest folded.
 *  `fresh` adds the day's one line about a new kind (left off the day's first item, which has the stage's intro). */
function MorningManifest({ item }: { item: Freight }) {
  // A row button below selects and saves the destination. A second, independent
  // match here would allow a learner to confirm a different row by mistake.
  const rows = [...new Set([...item.orders, item.target].filter((row): row is string => !!row))].sort();
  return <p>Arrival {item.arrival ?? "unknown"} · manifest <code>{rows.join(" / ")}</code></p>;
}

function boxOf(item: Freight, fresh = true): WorkModel["item"] {
  const evidence = evidenceOf(item);
  return { kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines: evidence.facts, papers: evidence.papers, papersLabel: "More details",
    body: <>{fresh && evidence.fresh && <p className={styles.fresh}>{evidence.fresh}</p>}
      {item.phase === "morning" ? <MorningManifest key={item.id} item={item} /> :
        <dl className="compare-grid"><div><dt>Waiting people</dt><dd>{item.waiting || item.look === "counter" ? item.vendor ?? item.stall : "None"}</dd></div>
          <div><dt>Unattended crates</dt><dd>{item.waiting || item.look === "counter" ? "None" : item.orders.join(", ") || item.stall}</dd></div></dl>}</> };
}

/** Where an answer acts: a place on the dock, or a row's slot on the archive shelves (labels stand off in turn). */
function choicesOf(item: Freight): RoomChoice[] {
  const answers = answersOf(item);
  const first = blockOf(item);
  const slots = answers.map(({ route }) => { const place = placeOf(item, route); return place.row ? slotOf(place.row, first) : null; });
  const shelf = slots.filter((slot): slot is number => slot !== null);
  return answers.map(({ route, label, detail }, at) => {
    const place = placeOf(item, route);
    const slot = slots[at];
    const at3 = slot !== null ? slotPoint(slot) : freightPoint(place.spot);
    // Two answers on the shelves: the higher slot's label stands up, the lower one's down, so they never meet.
    const side = slot !== null && shelf.length > 1 && slot === Math.max(...shelf) ? "down" as const : "up" as const;
    return { key: route, label, detail, place: { name: place.name, at: at3, side, lift: slot !== null ? 26 : 34 } };
  });
}

const nightFlag = { label: "Comes in here", at: [3.3, 1.2, 2.95] as const };
const morningFlag = { label: "Comes back here", at: [4.3, 1.05, -3.15] as const };

/** Rows to fix: an answer on the wrong row, on a row twice, half an answer or a wrong status (the day's stake). */
const stakeOf = (moves: readonly HandDone<Freight>[]) => moves.filter(({ item, route }) => !!pack.consequence(item, route as Route).stake).length;

function TalkDock({ shifts, onRecorded, onScene, progress, first, stages, onClose, onNext, currentGuide }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; stages: StageNav; onClose: () => void; onNext: () => void; currentGuide: boolean;
}) {
  // The day's first answer back (its line opens "The truck's back."), and whether the dock is at night or in the morning.
  const firstMorning = useRef<string | null>(null);
  const phase = useRef<"night" | "morning">("night");
  // Items answered before the one on the desk (the first has the intro above it, so no "New:" line too).
  const before = useRef(0);
  const story = useMemo<HandStory<Freight>>(() => ({
    title: "The loading dock",
    open: "Open the loading dock",
    icon: <Truck size={16} aria-hidden="true" />,
    intro: "At night you decide how each piece of work reaches Claude. In the morning, where each answer goes.",
    unit: { one: "order", many: "orders" },
    returning: "The truck leaves at ten. At night, live or the truck for each piece of work; in the morning, a row for each answer.",
    speaker: (item) => {
      const person = speakerOf(item);
      return { name: person.name, role: person.role, portrait: person.portrait, line: sayOf(item, firstMorning.current === item.id) };
    },
    box: (item) => boxOf(item, before.current > 0),
    question: (item) => questionOf(item),
    inRoom: true,
    custom: ({ item, pick }) => {
      const choices = choicesOf(item);
      // Someone at the counter is standing at the counter window already; only crates and answers get a "comes in" flag.
      const flag = item.look === "counter" ? undefined : item.phase === "night" ? nightFlag : morningFlag;
      return <RoomChoices key={item.id} name={questionOf(item)} choices={choices} flag={flag}
        onPick={(key) => {
          pick(key, choices.find((choice) => choice.key === key)!.label);
        }} />;
    },
    hints: (item) => hintsOf(item),
    rightRule: (concept, item) => ruleOf(concept as Freight["concept"], item),
    missNote: (item, _concept, route) => missOf(item, route as Route),
    why: (_concept, item) => whyOf(item),
    clue: (concept) => clues[concept as Freight["concept"]],
    watch: (item, route) => watchOf(item, route as Route),
    resultNote: (item, route) => {
      const outcome = pack.consequence(item, route as Route);
      const minutes = outcome.minutes + (pack.day.routeMinutes[route as Route] ?? 0);
      return outcome.correct || !minutes ? undefined : `Cost: ${minutes} minutes of staff time.`;
    },
    nextLabel: "Next on the dock",
    readings: (done) => {
      const wrong = stakeOf(done);
      return [{ label: "", value: phase.current === "night" ? "Night · loading the truck" : "Morning · answers coming back" },
        ...(wrong ? [{ label: "Rows to fix", value: `${wrong}`, bad: true }] : [])];
    },
    scene: ({ done, current, reviewing, base }) => {
      before.current = done.length - (reviewing ? 1 : 0);
      if (current) {
        phase.current = current.item.phase;
        const earlier = done.some(({ item }) => item.phase === "morning" && item.id !== current.item.id);
        firstMorning.current = current.item.phase === "morning" && !earlier ? current.item.id : null;
      }
      const anchor = current?.item ?? done.at(-1)?.item;
      const answered = new Set(done.map(({ item }) => item.id));
      return reaction(freightScene(done.map(({ item, route, correct }) => ({ item, route: route as Route, correct })), {
        title: "The loading dock", first: anchor ? blockOf(anchor) : 101, current: current?.item ?? null, reviewing,
        pending: current && !answered.has(current.item.id) ? [current.item] : [], id: base + done.length,
        phase: current?.item.phase,
      }));
    },
    next: "Write the manifest",
    skills: skillCopy,
  }), []);
  return <TalkHand<Freight> pack={anyPack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={onScene} progress={progress}
    first={first} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

// ---- A night played back, as the dock sees it -----------------------------------------------------------------------------

/** The night's first row (the rows run in windows of twelve from it). */
const firstRow = (customers: readonly DayCustomer<Freight>[]) => {
  const rows = customers.map(({ item }) => Number(rowOf(item).replace(/\D/g, ""))).filter((row) => row > 0);
  return rows.length ? Math.min(...rows) : 101;
};

/** The playback of a night: every move in the order the dock sees it, and the customers finished so far. */
function useNight(result: DayResult<Freight> | null, pace: number) {
  const events = useMemo(() => result ? eventsOf(result.steps) : null, [result]);
  const playback = usePlayback(events as unknown as DayStep<Freight>[] | null, pace);
  const done = playback.done as unknown as DockEvent[];
  return { events, done, shown: events ? finishedOf(events, playback.shown) : 0, finished: playback.finished, skip: playback.skip };
}

/** The room after these moves, with the answers still to come waiting on the conveyor. While a night plays, the camera
 *  follows the front of the dock; once answers come back it turns to the archive rows, where they're filed, and stays
 *  there when the night is done (unless `look` names a place: a stage-2 page, or the line a run blamed). */
function nightScene(title: string, events: readonly DockEvent[] | null, done: readonly DockEvent[], first: number, look: Spot | null = null): FreightScene {
  const pending = events ? events.slice(done.length).filter(({ item }) => item.phase === "morning").map(({ item }) => item) : [];
  const last = done.at(-1);
  const morning = !!last && last.round % 2 === 1;
  const finished = !!events && events.length > 0 && done.length === events.length;
  return freightScene(done, { title, first, look: look ?? (morning || finished ? "shelf" : null), pending, id: done.length,
    phase: last ? (morning ? "morning" : "night") : "night" });
}

/** The run's readings, counted from the moves shown, so they add up to the night's own numbers. */
function eventLines(events: readonly DockEvent[], limits?: DayLimits): RunLine[] {
  const { minutes, cents, wrongRows } = tallyMoves(events);
  return [
    { label: staff, value: limits ? `${minutes}` : `${minutes} min`, of: limits ? `${limits.staffMinutes} min` : undefined, bad: !!limits && minutes > limits.staffMinutes },
    { label: "spend", value: formatCents(cents), of: limits ? formatCents(limits.spendCents) : undefined, bad: !!limits && cents > limits.spendCents },
    ...(wrongRows ? [{ label: "", value: `${wrongRows} ${wrongRows === 1 ? "row to fix" : "rows to fix"}`, bad: true }] : []),
  ];
}
/** The latest move in words, led by whose it was (unless the words already name them: "Grace waved and left."). */
const latestOf = (steps: readonly DayStep<Freight>[], done: readonly DockEvent[]) => {
  const last = done.at(-1);
  if (!last) return undefined;
  const name = steps[last.step].customer.name;
  return last.text.includes(name.split(" ")[0]) ? last.text : `${name}: ${last.text}`;
};
const staff = "Staff time";

// ---- Stage 2: the manifest, one line a page --------------------------------------------------------------------------------

/** An example for a page whose kind hasn't been met: that kind's stage-1 box, kept to what decides the page (the label,
 *  the packing, the ID box, why Claude stopped, what came back and the photo's size), so the page still fits when it's open. */
function sampleOf(kind: string): PlanSample {
  const sample = pack.rules.kinds.find(({ id }) => id === kind)!.sample as Freight;
  const evidence = evidenceOf(sample);
  // What came back, in one line with the photo's size beside the limit (the stage-1 box keeps the limit under "More details").
  if (sample.look === "failed") return { kind: evidence.kind, headline: `${evidence.headline.split("\n").at(-1)} · photo ${sample.photo} MB (limit 10 MB)`,
    lines: [], papers: [], concept: kind };
  const keep = kind === "prefix" ? "Packed" : kind === "vendor-id" ? "ID box" : kind === "cutoff" ? "stop_reason" : null;
  const lines = keep ? evidence.facts.filter(([name]) => name.startsWith(keep)) : [];
  return { kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines, papers: [], concept: kind };
}
/** A run shows at most three lines to change, so the result fits without scrolling; the rest show on the next run. */
const shownIssues = 3;
const linesToChange = (count: number) => count > shownIssues ? `${count} lines of the manifest sent something the wrong way; start with these ${shownIssues}.`
  : "Each one that went wrong names the line to change.";
const rowNames = { counter: "Someone waiting at the counter", archive: "Nobody waiting (archive crates, “no rush”)" };

function TalkManifest({ initial, configured, fresh, save, onScene, onNight, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Manifest; configured: boolean;
  /** A manifest saved on an earlier visit: the pages open on the old import's lines (nothing of the learner's marked, so
   *  the replay is decided again, not matched to a badge), and the old import can be run first. */
  fresh: boolean;
  save: (manifest: Manifest, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onNight: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Manifest>(pack.id, initial);
  const [viewing, setViewing] = useState<SettingId>("transport");
  const [ran, setRan] = useState<{ manifest: Manifest; result: DayResult<Freight> } | null>(null);
  // The old import's normal night, played on the dock when the learner runs it from the opening.
  const [opening, setOpening] = useState<DayResult<Freight> | null>(null);
  const customers = useMemo(() => normalNight(), []);
  const old = useMemo(() => playOld(customers), [customers]);
  const night = useNight(ran?.result ?? opening, 700);
  const first = useMemo(() => firstRow(customers), [customers]);
  // A page looks at its own place; a finished run looks where the first line it blamed acts (else the archive rows).
  const issues = useMemo(() => ran && night.finished ? groupIssues(ran.result.steps, pageIds, (step) => blameOf(step, ran.manifest)) : [], [ran, night.finished]);
  const oldIssues = useMemo(() => groupIssues(old.steps, pageIds, (step) => blameOf(step)), [old]);
  const look = ran || opening ? (issues[0] ? pages.find(({ id }) => id === issues[0].setting)!.spot : null) : pages.find(({ id }) => id === viewing)!.spot;
  const scene = useMemo(() => nightScene("The manifest", night.events, night.done, first, look), [night.events, night.done, first, look]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const onView = useCallback((id: string) => { setViewing(id as SettingId); setOpening(null); }, []);

  function run() {
    if (!manifestComplete(draft)) return;
    const { result, run: saved } = workDay<Freight>(anyPack, "normal", normalNight(), (people, limits) => playNight(draft, people, limits), playOld);
    save(draft, saved);
    setOpening(null);
    setRan({ manifest: draft, result });
  }
  const wrong = ran ? ran.result.served - ran.result.correct : 0;
  const settings: PlanSetting[] = pages.map((page) => {
    const base = {
      id: page.id, name: page.name, room: page.room, line: page.line, question: page.question,
      hints: [page.hint, `The exam's name for getting this right: ${page.term}.`],
      sample: page.kinds.map(sampleOf), kinds: page.kinds,
    };
    if (page.id === "transport") return { ...base, options: [], picked: draft.counter && draft.archive ? "set" : "",
      custom: <Fields>
        {(["counter", "archive"] as const).map((row) => <Choices key={row} label={rowNames[row]} value={draft[row] ?? "truck"} today={oldManifest[row] ?? undefined}
          options={page.options as readonly { id: "live" | "truck"; label: string; detail: string }[]}
          onChange={(value) => setDraft((before) => ({ ...before, [row]: value }))} />)}
      </Fields> };
    const line = page.id as Exclude<SettingId, "transport">;
    return { ...base, options: arranged(`manifest-${page.id}`, page.options, ({ id }) => id), picked: draft[line] ?? "", today: oldManifest[line] ?? undefined };
  });
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The manifest" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={onView} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Run a normal night on the manifest", rerun: "Run the night again", next: "Go to the 40-record night", skip: "Show the whole night",
        today: "The old import", room: "On the dock", change: "Change the manifest", old: "Run the old import", begin: "Write the first line" }}
      opening={configured && !fresh ? undefined : {
        before: "Here's last night's import on a normal night: everything on the truck as packed, answers filed in the order they came back. Watch where it goes wrong.",
        say: `The old import on a normal night: ${old.correct} of ${old.served} went the right way. ${linesToChange(oldIssues.length)}`,
        lines: eventLines(eventsOf(old.steps)),
        issues: oldIssues.slice(0, shownIssues),
        onRun: () => setOpening(old),
      }}
      settings={settings}
      onPick={(setting, option) => { if (setting !== "transport") setDraft((before) => ({ ...before, [setting]: option })); }}
      run={ran ? { finished: night.finished, shown: night.shown, total: ran.result.served, right: ran.result.correct, lines: eventLines(night.done),
        say: !night.finished ? latestOf(ran.result.steps, night.done) ?? "The dock is working on your manifest. Watch each crate go."
          : wrong ? `A normal night: ${ran.result.correct} of ${ran.result.served} went the right way. ${linesToChange(issues.length)}`
          : "Every crate and every answer went the right way. The 40-record night is the test." } : null}
      issues={issues.slice(0, shownIssues)}
      onRun={run} onSkip={night.skip} onEdit={() => setRan(null)} onNext={onNight} progress={footer} />
  </>;
}

// ---- Stage 3: the 40-record night ---------------------------------------------------------------------------------------

const dayWords: DayWords = { period: "for the night" };
/** People who need their reply while they wait (the counter's "no rush" visitor isn't one). */
const waitingAt = (customers: readonly DayCustomer<Freight>[]) => customers.filter(({ item }) => pack.rules.kindOf(item) === "counter").length;
const costLine = `What things cost: a live reply 4¢; a crate 2¢, or ${2 + stallFirstCents}¢ if it can't reuse the handbook. A crate held for staff takes 4 of their minutes, a new example 2.`;

function TalkBigNight({ manifest, state, record, onScene, onPlan, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  manifest: Manifest; state: MissionRulesState; record: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onPlan: (line?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [day, setDay] = useState<{ result: DayResult<Freight>; old: DayResult<Freight> } | null>(null);
  const customers = useMemo(() => bigNight(), []);
  const people = useMemo(() => waitingAt(customers), [customers]);
  const atCounter = customers.filter(({ item }) => item.look === "counter").length;
  // Last normal night on this manifest, so the guess is reasoned from figures.
  const usual = useMemo(() => tallyOf(playNight(manifest, normalNight()).steps), [manifest]);
  const night = useNight(day?.result ?? null, 380);
  const pending = useBigDayRecord(night.finished, record, onHeld);
  const held = heldDay(state);
  const limits = pack.day.limits;
  const first = useMemo(() => firstRow(customers), [customers]);
  const scene = useMemo(() => nightScene("The 40-record night", night.events, night.done, first), [night.events, night.done, first]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const inez = pack.people.bigDay;
  function start() {
    const { result, old, run } = workDay<Freight>(anyPack, "big", bigNight(), (list, dayLimits) => playNight(manifest, list, dayLimits), playOld);
    pending.current = run;
    setDay({ result, old });
  }
  const counter = { id: "counter", label: "The counter", detail: `${people} of the ${atCounter} at the counter need a reply in seconds (${atCounter - people} said no rush)` };
  const finished = day && night.finished ? (() => {
    const { result, old } = day;
    const mine = tallyOf(result.steps), before = tallyOf(old.steps);
    const closest = closestLimit(result, limits, staff, [{ id: "counter", share: mine.late / Math.max(1, people),
      text: mine.late ? `The counter came closest: ${mine.late} of ${people} people left waiting.` : "The counter: nobody left waiting." }], dayWords);
    const spend = ` Spend: ${formatCents(mine.cents)} on yours, ${formatCents(before.cents)} on the old import's.`;
    const headline = before.misfiled > 0 && mine.wrongRows === 0 && mine.late === 0
      ? `The old import filed ${before.misfiled} answers on the wrong row and left ${before.late} people waiting at the counter. Your manifest: none, and none.${spend}`
      : result.passed ? `Your manifest held the 40-record night.${spend}`
      : `On your manifest: ${mine.wrongRows} ${mine.wrongRows === 1 ? "row" : "rows"} to fix and ${mine.late} left waiting. The old import: ${before.wrongRows} and ${before.late}.${spend}`;
    return {
      passed: result.passed,
      headline: <>{headline}</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} right` }, ...dayLines(result.steps, limits, staff, mine.wrongRows === 1 ? "row to fix" : "rows to fix", dayWords)],
      old: oldNightLine(before, formatCents),
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, pageIds, (step) => blameOf(step, manifest)),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!day} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="The 40-record night" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(pages.map(({ id, name }) => [id, name]))}
      words={{ running: "The dock is running on your manifest.", skip: "Skip to the morning's end", again: "Run the night again", goals: "To hold the night",
        plan: "Your manifest", parts: "lines", change: "Change the manifest",
        guess: "Before the truck leaves: which limit will your manifest come closest to?", guessNote: "A guess, not a score. Picking one sends the truck." }}
      person={{ name: inez.name, role: inez.role, portrait: inez.portrait, line: finished ? (finished.passed ? pack.day.held : pack.day.missed) : pack.day.brief }}
      before={day ? null : { goals: goalLabels(anyPack), plan: pages.map(({ id, name }) => ({ name, value: lineLabel(id, manifest) })),
        note: `${held ? `Your manifest held the 40-record night on ${heldOn(held.date)}. ` : ""}${costLine} A normal night of 10 records on your manifest: ${usual.minutes} min of staff time, ${formatCents(usual.cents)}. Tonight has four times the records.`,
        guesses: limitGuesses(limits, staff, [counter], dayWords), onGuess: (id) => { setGuess(id); start(); } }}
      running={day && !night.finished ? { lines: eventLines(night.done, limits), shown: night.shown, total: day.result.served,
        latest: latestOf(day.result.steps, night.done) } : null}
      done={finished} onSkip={night.skip} onAgain={() => { setDay(null); setGuess(null); }} onPlan={onPlan} progress={footer} />
  </>;
}

