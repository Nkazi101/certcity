"use client";

// Juniper Kitchen's invoice check as an adding machine and a ledger (lib/missions/till.ts; the pack is
// lib/missions/packs/supplier-ledger.ts). Suppliers email a scan of every invoice, Claude reads it, and the importer is
// about to post the reading. By hand, the learner stands where the importer stands: the paper copies are filed in the
// back, so each reading is judged by what it shows. Arturo says what is about to happen; the box holds Claude's total,
// how the reply ended and the form check; the learner rings Claude's lines on the adding machine (the importer does it
// from the third reading on), compares the tape with Claude's total, and answers one question with three answers whose
// places are marked in the room. Then they fill in the posting card one page at a time (the form Claude fills in, how
// the check adds, and where each kind of reading goes), and month-end close runs on it beside the old importer. The
// bookkeeping counter answers in 3D (lib/scene/till-room.ts) through RoomReaction.till; `?work=panel` keeps the older panel.
import { fingerprint } from "../lib/activity-drafts";
import { localDate } from "../lib/shifts/engine";
import { useActivityDraft, useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { arranged } from "../lib/missions/arrange";
import { goalLabels, rulesComplete } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { arrivalLine, consequence, jsonOf, money, observeKind, papers, readingFor, supplierLedger as pack } from "../lib/missions/packs/supplier-ledger";
import type { Concept, Kind, Reading, Route } from "../lib/missions/packs/supplier-ledger";
import {
  actionLabel, actionsFor, answersFor, blameOf, canTotal, cardComplete, cardFromRules, chainEnds, eventsOf, kindRules, monthEnd, normalDay, oldCard,
  oldRunnable, paperOf, placeNames, playCard, promptFor, readCard, rightByHand, ringKeys, settingOptions, settingOrder, startCard, tallyEvents, tapeFigure, tillScene,
} from "../lib/missions/till";
import type { AnswerPlace, Card, FullCard, Handled, Setting, TillEvent, TillScene } from "../lib/missions/till";
import { tillPoint } from "../lib/scene/till-room";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { GlossaryScope, Glossed } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { DayPlay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSetting } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import { closestLimit, dayLines, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import type { Reading as WorkReading } from "./missions/work";
import styles from "./till-desk.module.css";

type Stage = "machine" | "card" | "close";
const stageIds = ["machine", "card", "close"] as const;
const tabs: readonly (readonly [Stage, string, string])[] = [
  ["machine", "The adding machine", "Open"], ["card", "The posting card", "After your first day"], ["close", "Month-end close", "After the card"],
];
/** The learner's posting card (form, adding and routes), saved beside the per-kind rules the kit keeps. */
const setupKey = "certcity.shift.v1.supplier-ledger-card";

const sceneOf = (till: TillScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, till });
const emptyScene = sceneOf(tillScene([]));
/** The pack as the shared kit takes it. */
const kitPack = pack as unknown as AnyPack;
/** The old importer's own play (its form writes a number always, and nothing checks the total), for every day's baseline:
 *  it never worked by kind, so the pack's replaced rules would misstate it. */
const oldImporter: DayPlay<Reading> = (customers, dayLimits) => playCard(oldRunnable(), customers, dayLimits);
const first = (name: string) => name.split(" ")[0];

/** The saved card, or one the older panel saved as per-kind rules. */
function savedCard(setup: string | null, state: MissionRulesState | null): FullCard | null {
  const card = readCard(setup);
  if (card) return card;
  if (!rulesComplete(kitPack, state?.rules)) return null;
  const fromRules = cardFromRules(state!.rules as Partial<Record<Kind, Route>>);
  return cardComplete(fromRules) ? fromRules : null;
}

/** What the learner met, and first got right, at the till while the desk is open: practice days included, which the
 *  shift record doesn't count. Stage 2 reads it so a page never says "you haven't met this" about a kind just handled. */
type TillMemory = { seen: Map<Concept, Reading>; right: Map<Concept, Reading> };

export function TillDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(kitPack, setupKey);
  const card = useMemo(() => savedCard(setup, state), [setup, state]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const configured = !!card;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, configured, !!heldDay(state), stageIds);
  const [focus, setFocus] = useState<string | null>(null);
  const memory = useRef<TillMemory>({ seen: new Map(), right: new Map() });
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: FullCard, run?: MissionRun) => saveSetup(JSON.stringify(next), kindRules(next), run), [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { machine: true, card: counted > 0 || configured, close: configured };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    // A learner who ran a card before it gained the form and the adding pages (their runs are saved, their card isn't).
    const migrated = !card && state.attempts.length > 0;
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="till-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="till-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the adding machine" label="Adding machine stages" />
      {stage === "machine" && <TalkTill shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured}
        stages={nav} onClose={onClose} onNext={() => setStage("card")} currentGuide={!!currentGuide} memory={memory.current} />}
      {stage === "card" && <TalkCard initial={card ?? startCard(handRight(shifts, memory.current))} configured={configured} migrated={migrated} save={save} onScene={onScene}
        onClosing={() => setStage("close")} footer={progress?.(null)} stages={nav} shifts={shifts} focus={focus} onClose={onClose} currentGuide={!!currentGuide} memory={memory.current} />}
      {stage === "close" && card && <TalkClose card={card} state={state} save={(run) => save(card, run)} onScene={onScene}
        onCard={(setting) => { setFocus(setting ?? null); setStage("card"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="till-title" data-shift-panel={pack.id}>
    <MissionHeader place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="till-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the adding machine" label="Adding machine stages" />
    {stage === "machine" && <Machine shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted} onCard={() => setStage("card")} />}
    {stage === "card" && <CardBuilder initial={card ?? oldRunnable()} configured={configured} save={save} onScene={onScene}
      onClose={() => setStage("close")} footer={progress?.(null)} />}
    {stage === "close" && card && <Close card={card} held={heldDay(state)?.date ?? null} record={(run) => save(card, run)}
      onScene={onScene} onCard={() => setStage("card")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the adding machine in the conversation box ------------------------------------------------------
// What this mission keeps of its own (research/mission-map.md): the check runs before the question, the paper copy is
// revealed only after the move, a send-back brings the same reading back as a follow-up, and the room shows where each
// reading went (ledger inks, the spike, the tray, the printer, the phone, the back door).

/** Where to look, then the rule. Neither names the answer. */
function hintsOf(item: Reading): readonly string[] {
  const k = item.concept;
  if (item.retried && (k === "over" || k === "under")) return ["Open “The reading you sent back”. Did anything change?",
    "Same figures back means the supplier printed them. A person settles it."];
  switch (k) {
    case "agree": return ["Compare the tape with Claude's total, to the cent.",
      "Finished, and the lines add to the total: it passed. Holding it costs Arturo."];
    case "adjust": return ["A credit comes off the bill. Did the tape take it off?",
      "Every line counts as printed, credits as minus. Equal to the total? It passed."];
    case "over": case "under": case "misread": return ["Do the tape and Claude's total agree? Whose mistake could it be?",
      "Claude's slip and a supplier's look alike here. A 2¢ send-back tells which."];
    case "smudged": return ["Read Claude's total. What did Claude say about the print?",
      "An empty total with a reason is honest. Get the figure from whoever printed it."];
    case "cutoff": return ["Before adding anything up, read how Claude's reply ended.",
      "max_tokens means unfinished, and the same limit stops in the same place."];
  }
}
/** The rule behind a right move, said after it. */
const rules: Record<Concept, string> = {
  agree: "It adds up and the reply finished, so it posts without a hold.",
  adjust: "Every line as printed, the credit as minus, and it matches. It posts.",
  over: "Passing the form check didn't make it right. One 2¢ send-back shows whose mistake it is.",
  under: "A lower total is still wrong: the books won't match the goods. One 2¢ send-back shows whose it is.",
  misread: "Told exactly what didn't add up, Claude found its own slip.",
  smudged: "Claude left the total empty and said why. The supplier gives the real figure; nobody invents one.",
  cutoff: "Check how a reply ended before anything else. max_tokens means unfinished: ask again with a higher limit.",
};
/** What to look for on each kind, for the day's recap beside open exam questions: where the evidence is, never the move. */
const clues: Record<Concept, string> = {
  agree: "The tape against Claude's total, to the cent, in a reply that finished.",
  adjust: "Lines that come off the bill: does the tape take them off?",
  over: "A total that passed the form check but not the tape. Whose figure is it?",
  under: "A total lower than the tape. Who comes up short if it posts?",
  misread: "One line Claude read differently from the rest. What would show it?",
  smudged: "An empty total and the reason Claude gave beside it.",
  cutoff: "How the reply ended, before any figure in it.",
};
const ruleFor = (concept: string, item?: Reading) => item?.retried && (concept === "over" || concept === "under")
  ? "The same figures came back, so they're the supplier's to settle, not Claude's."
  : rules[concept as Concept];
/** Why a miss went wrong, short (the pack's concept notes are the long form, for the older panel). Said by the pack's
 *  `why` person: Lina for over, under and smudged, Arturo for the rest. */
const misses: Record<Concept, string> = {
  agree: "The tape matched and the reply finished: that's the check passing. It posts without a hold.",
  adjust: "Every line counts as printed, credits as minus. Rung that way, it matched.",
  over: "A schema can't say a total equals its lines. One 2¢ send-back shows whose mistake it is.",
  under: "Lower isn't luckier: the books still don't match the goods. One 2¢ send-back shows whose mistake it is.",
  misread: "Told exactly what didn't add up, Claude rereads the scan and fixes its own line.",
  smudged: "An empty total with a reason is Claude being honest. The supplier gives the real figure; nobody invents one.",
  cutoff: "It stopped at max_tokens, so it's unfinished. The same limit stops in the same place; ask with a higher one.",
};
const missFor = (item: Reading, concept: string) => item.retried && (concept === "over" || concept === "under")
  ? "The same figures came back, so they're the supplier's. Both totals go to Arturo; theirs stays as printed."
  : misses[concept as Concept];
const practise: Record<Concept, string> = {
  agree: "a reading that adds up", adjust: "a reading with a credit", over: "a supplier total that's too high", under: "a supplier total that's too low",
  misread: "a reading with a wrong line", smudged: "a total nobody can read", cutoff: "a reply that ran out of room",
};
// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/supplier-ledger.md §1; lib/claude/blueprints.ts and
// december-blueprints.ts agree): 6.3 Handle model outputs → 6.3 Structured output and defensive parsing; 2.3 Handle
// Claude API mechanics → 2.1 Apply Messages API mechanics (stop reasons).
const december = { "6.3": "6.3", "2.3": "2.1" } as const;
const skillCopy = { december, practise, rule: (concept: string) => rules[concept as Concept] };
/** The rows the learner has got right by hand: the shift record's, and this visit's (practice days included). */
const handRight = (shifts: ShiftState<string>, memory: TillMemory) => {
  const saved = rightByHand(shifts.concepts);
  const right = (concept: Concept) => memory.right.has(concept);
  return { matches: saved.matches || right("agree") || right("adjust"), blank: saved.blank || right("smudged"), cutoff: saved.cutoff || right("cutoff") };
};
const markerAt: Record<AnswerPlace, { side: "up" | "down"; lift: number }> = {
  ledger: { side: "up", lift: 40 }, spike: { side: "up", lift: 56 }, tray: { side: "down", lift: 40 }, printer: { side: "up", lift: 48 }, phone: { side: "up", lift: 34 },
};
const placeOf = (place: AnswerPlace) => ({ name: placeNames[place], at: tillPoint(place), ...markerAt[place] });
const questionOf = (item: Reading) => `Should Claude's reading of invoice ${item.invoice.id} go in the ledger?`;
const linesText = (lines: readonly (readonly [string, number])[]) => lines.map(([label, cents]) => `${label} ${tapeFigure(cents)}`).join(" · ");

const linaRule = "The tape equals Claude's total → post. It doesn't → back to Claude once, then to Arturo with both totals.";

/** The box: Claude's total large, how the reply ended and the form check under it, the rest under "More details".
 *  Never the paper copy: it's filed in the back until a move pulls it. `rule` puts Lina's rule in the box (a scaffold
 *  for the first readings and after a miss on the kind); otherwise it waits under the fold with the procedure. */
function boxOf(item: Reading, rule = false): WorkModel["item"] {
  const { id, supplier } = item.invoice;
  const cut = item.stop === "max_tokens";
  // Only where there is a total to compare: an empty or never-reached total already shows in the headline.
  const comparable = !cut && item.total !== null;
  return {
    kind: `Claude's reading · invoice ${id}, ${supplier}${item.retried ? " · sent back once" : ""}`,
    headline: cut ? "Claude's total: never reached" : item.total === null ? "Claude's total: empty, marked “unreadable”" : `Claude's total: ${money(item.total)}`,
    lines: [["How the reply ended", cut ? "max_tokens · stopped before the end" : "end_turn · finished"],
      ["Form check", cut ? "failed · the JSON stops mid-line" : "passed ✓ fits the schema"]],
    // One line in the box; the paper under the fold says it in full.
    body: comparable && rule ? <p className={styles.boxRule}><strong>Lina&apos;s rule:</strong> tape matches the total → post. If not, back to Claude once, then to Arturo.</p> : undefined,
    papersLabel: "The rules and Claude's JSON",
    papers: [
      ...(comparable && !rule ? [{ title: "Lina's rule", text: linaRule }] : []),
      { title: papers.ledgerProcedure.title, text: papers.ledgerProcedure.text },
      { title: "The JSON Claude returned", text: `\`${jsonOf(item)}\`` },
      ...(item.before ? [{ title: "The reading you sent back", text: `${linesText(item.before.read)} · total ${item.before.total === null ? "empty" : tapeFigure(item.before.total)}` }] : []),
      { title: papers.importerNotes.title, text: papers.importerNotes.text },
    ],
  };
}

/**
 * The check, then the answers. The first two readings of the first day are rung by hand, one key per line, then Total;
 * from then on the importer rings them on one key. The tape line prints the two numbers with no verdict (the comparing is
 * the learner's), and only then do the three answers appear, their places marked in the room.
 */
function TillWork({ item, byHand, autoNote, onRing, onTotal, pick }: {
  item: Reading; byHand: boolean; autoNote: boolean;
  onRing: (lines: number) => void; onTotal: (figure: string, byHand: boolean) => void; pick: (route: string, label: string) => void;
}) {
  const [hand] = useState(byHand);
  type Tape = { rung: number[]; totalled: boolean; action: string | null };
  const [tape, save, discard] = useActivityDraft<Tape>("work-supplier-ledger", { rung: [], totalled: false, action: null },
    value => Array.isArray(value.rung) && value.rung.every(i => Number.isInteger(i) && i >= 0 && i < item.read.length)
      && new Set(value.rung).size === value.rung.length && typeof value.totalled === "boolean"
      && (!value.totalled || canTotal(item, new Set(value.rung)))
      && (value.action === null || (value.totalled && answersFor(item).some(a => a.route === value.action))),
    fingerprint([localDate(), item.invoice, item.read, item.total, item.after, item.stop]));
  const { rung, totalled } = tape;
  const [running, setRunning] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current !== null) window.clearInterval(timer.current); }, []);
  const keys = ringKeys(item);
  const sum = item.read.reduce((total, [, cents]) => total + cents, 0);
  const cut = item.stop === "max_tokens";
  useEffect(() => {
    onRing(rung.length);
    if (totalled) onTotal(tapeFigure(sum), hand);
  }, [onRing, onTotal, rung.length, totalled, sum, hand]);
  const total = () => save(before => ({ ...before, totalled: true }));
  function ring(index: number) {
    if (rung.includes(index)) return;
    // Functional, so two quick presses in one render both count.
    save(before => before.rung.includes(index) ? before : { ...before, rung: [...before.rung, index] });
  }
  function run() {
    if (running) return;
    setRunning(true);
    let next = rung.length;
    timer.current = window.setInterval(() => {
      if (next < keys.length) { const at = next; save(before => ({ ...before, rung: [...before.rung, at] })); next += 1; return; }
      window.clearInterval(timer.current!); timer.current = null;
      total();
    }, Math.max(60, 600 / Math.max(1, keys.length)));
  }
  if (!totalled) return <div className={styles.check}>
    {hand ? <p className={styles.checkLabel}>Check each line</p> : null}
    {(hand || running) && <div className={styles.ringRow} role="group" aria-label="Claude's lines on the adding machine">
      {keys.map(({ index, label, cents }) => <button key={index} type="button" className={styles.ringKey} aria-pressed={rung.includes(index)}
        disabled={!hand || rung.includes(index)} onClick={() => ring(index)} aria-label={`Ring ${label}, ${tapeFigure(cents)}`}>
        <span>{label}</span><strong>{tapeFigure(cents)}</strong>{rung.includes(index) && <small>rung</small>}
      </button>)}
      {cut && <span className={styles.chip}>…the reply ends mid-line</span>}
    </div>}
    <p className={styles.tapeLine} role="status">{rung.length} of {keys.length} lines · {rung.length ? money(rung.reduce((n, i) => n + item.read[i][1], 0)) + " so far" : "Total pending"}</p>
    {hand && rung.length > 0 && <button className="button button-text" type="button" onClick={() => save({ rung: rung.slice(0, -1), totalled: false, action: null })}>Undo last line</button>}
    <div className={styles.checkKeys}>
      {hand
        ? <button type="button" className={styles.totalKey} disabled={!canTotal(item, new Set(rung))} onClick={total}>Total</button>
        : <button type="button" className={styles.totalKey} disabled={running} onClick={run}>Run the check</button>}
      {hand && !canTotal(item, new Set(rung)) && <p className={styles.checkNote}>Ring each line, then press Total.</p>}
      {!hand && autoNote && !running && <p className={styles.checkNote}>The importer rings the lines now, the way you did.</p>}
    </div>
  </div>;
  const choices = arranged(item.id, answersFor(item), ({ route }) => route).map(({ route, label, detail, place }) => ({ key: route, label, detail, place: placeOf(place) }));
  return <>
    <p className={styles.tapeLine} aria-live="polite">
      <span>Tape <strong>{tapeFigure(sum)}</strong></span>
      <span>Claude&apos;s total {cut ? <strong>never reached</strong> : item.total === null ? <strong>empty</strong> : <strong>{tapeFigure(item.total)}</strong>}</span>
    </p>
    {hand && <button type="button" className="button button-text" onClick={() => save({ ...tape, action: null, totalled: false })}>Recheck lines</button>}
    <RoomChoices key={item.id} name={questionOf(item)} choices={choices}
      submit={key => key === "post" && item.total !== null ? `Post $${tapeFigure(item.total)}` : key === "flag" ? "Send to Arturo" : "Route invoice"}
      selection={{ value: tape.action, change: action => save({ ...tape, action }) }}
      flag={cut ? undefined : { label: "Readings come out here", at: tillPoint("printer") }}
      onPick={key => { pick(key, choices.find(choice => choice.key === key)!.label); discard(); }} />
  </>;
}

/** What the paper copy showed, said once the chain ends (never before the move). */
function revealOf(item: Reading, route: string): string | undefined {
  const concept = item.origin ?? item.concept;
  if (!chainEnds(item, route as Route)) return undefined;
  // Holding a reading that came back unchanged already names both totals in the result.
  if (route === "flag" && item.retried) return undefined;
  // A call gets the figure from the supplier; any other end pulls the paper, smudged there too.
  if (concept === "smudged") return route === "call" ? undefined : "The paper copy, from the file: the total is smudged there too.";
  if (concept === "over" || concept === "under" || concept === "misread")
    return `The paper copy, from the file: lines add to ${money(item.invoice.lines.reduce((total, [, cents]) => total + cents, 0))}, printed total ${money(item.invoice.printed ?? 0)}.`;
  return undefined;
}

function TalkTill({ shifts, onRecorded, onScene, progress, first: firstDay, stages, onClose, onNext, currentGuide, memory }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; stages: StageNav; onClose: () => void; onNext: () => void; currentGuide: boolean;
  memory: TillMemory;
}) {
  const [tape, setTape] = useState<{ lines: number; last: string | null }>({ lines: 0, last: null });
  // Whether the importer has rung a reading on its own yet this visit (its first time gets a note).
  const [autoSeen, setAutoSeen] = useState(false);
  // Whether a check has printed this visit: the intro says to ring and compare, so it steps aside once the tape prints
  // and the answers need the room.
  const [checked, setChecked] = useState(false);
  // Today's moves so far. TalkHand builds the scene before the box, the picker and the skills in each render, so the
  // scene callback keeps this current for them (and notes what this visit met, for stage 2).
  const today = useRef<readonly HandDone<Reading>[]>([]);
  const onRing = useCallback((lines: number) => setTape({ lines, last: null }), []);
  const onTotal = useCallback((figure: string, hand: boolean) => {
    setTape((before) => ({ ...before, last: figure }));
    setChecked(true);
    if (!hand) setAutoSeen(true);
  }, []);
  const story = useMemo<HandStory<Reading>>(() => ({
    title: "The adding machine",
    open: "Open the adding machine",
    // The first day's first reading, until its check prints: later days open on Arturo's returning line, and the answers
    // need the room.
    intro: firstDay && !checked ? "The importer writes Claude's readings of invoice scans into Lina's books. Before it posts this one, ring its lines and compare the tape with Claude's total." : undefined,
    returning: "More readings are in. Run the check on each before the importer posts it (writes it into the books).",
    conceptOf: (item) => item.concept,
    // Arturo says what is about to happen to this reading, never what is wrong with it.
    speaker: (item) => ({ name: pack.people.brief.name, role: pack.people.brief.role, portrait: pack.people.brief.portrait, line: arrivalLine(item) }),
    unit: { one: "invoice", many: "invoices" },
    // Lina's rule in the box on the first two readings of the first day, and on a kind missed earlier today (the kind the
    // learner can see: the tape matches, doesn't, still doesn't after a send-back); then it waits under the fold, so the
    // comparing stays the learner's. (The scene callback has already set `today`.)
    box: (item) => {
      const done = today.current;
      const before = new Set(done.map(({ entry }) => entry)).size - (item.after ? 1 : 0);
      const seen = observeKind(item);
      return boxOf(item, (firstDay && before < 2) || done.some(({ item: earlier, correct }) => !correct && observeKind(earlier) === seen));
    },
    question: questionOf,
    inRoom: true,
    custom: ({ item, pick }) => {
      // By hand: the first reading of every day (the first two on the first day), and the first one with a credit line,
      // so "every line, credits included" is rung, not watched. Follow-ups and cut-off replies run on one key.
      const done = today.current;
      const credit = (reading: Reading) => reading.read.some(([, cents]) => cents < 0);
      const rungToday = new Set(done.map(({ ticket }) => ticket)).size;
      const hand = !item.after && item.stop !== "max_tokens" && (rungToday < (firstDay ? 2 : 1) || (credit(item) && !done.some((entry) => credit(entry.item))));
      return <TillWork key={item.id} item={item} byHand={hand} autoNote={!autoSeen} onRing={onRing} onTotal={onTotal} pick={pick} />;
    },
    hints: (item) => hintsOf(item),
    rightRule: ruleFor,
    missNote: missFor,
    resultNote: revealOf,
    watch: "Watch the counter: the room shows where it went.",
    nextLabel: "Next invoice",
    readings: (done) => {
      // Three costs, kept apart: Claude's cents (send-backs, fresh requests), Arturo's minutes on holds and calls, and the
      // minutes it takes him to fix a wrong move.
      const wrongTotals = done.filter(({ item, route, correct }) => !correct && consequence(item, route as Route).stake).length;
      const held = done.reduce((total, { route }) => total + (pack.day.routeMinutes[route as Route] ?? 0), 0);
      const fixing = done.reduce((total, { item, route, correct }) => total + (correct ? 0 : consequence(item, route as Route).minutes), 0);
      const cents = done.reduce((total, { route }) => total + (pack.day.routeCents[route as Route] ?? 0), 0);
      const lines: WorkReading[] = [];
      if (wrongTotals) lines.push({ label: "", value: `${wrongTotals} wrong ${wrongTotals === 1 ? "total" : "totals"}`, bad: true });
      if (cents) lines.push({ label: "Claude", value: `${cents}¢` });
      if (held) lines.push({ label: "Arturo", value: `${held} min on holds` });
      if (fixing) lines.push({ label: "Fixing misses", value: `${fixing} min`, bad: true });
      return lines;
    },
    scene: ({ done, current, reviewing }) => {
      today.current = done;
      for (const { item, concept, correct } of done) {
        const kind = concept as Concept;
        if (!memory.seen.has(kind)) memory.seen.set(kind, item);
        if (correct && !memory.right.has(kind)) memory.right.set(kind, item);
      }
      const handled: Handled[] = done.map(({ item, route, correct }) => ({ item, route: route as Route, correct }));
      const last = done.at(-1);
      const tickets = new Set(done.map(({ ticket }) => ticket)).size;
      return sceneOf(tillScene(handled, {
        tape: tape.lines, lastTape: tape.last, inHand: current && !reviewing ? current.item.invoice.id : null,
        waiting: Math.max(0, (firstDay ? 5 : 6) - tickets - (current ? 1 : 0)),
        paper: reviewing && last && revealOf(last.item, last.route) ? paperOf(last.item) : null, followMoves: true,
      }));
    },
    next: "Fill in the posting card",
    // The recap names only the kinds played today: what to look for while the exam questions are open, the rule after.
    clue: (concept) => clues[concept as Concept],
    skills: skillCopy,
  }), [firstDay, checked, autoSeen, tape, onRing, onTotal, memory]);
  return <TalkHand<Reading> pack={kitPack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={onScene} progress={progress}
    first={firstDay} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}
// ---- Layout A, stage 2: the posting card, one page at a time ------------------------------------------------------------

type Page = { name: string; short: string; room: string; line: string; question: string; hint: string; concept: Concept;
  /** Said when the learner got this row right by hand: with the invoice when this visit saw it, else in general. */
  prefilled?: (id?: string) => string;
  /** Added to the line when the learner met this kind at the till (right or not), naming the invoice. */
  met?: (item: Reading) => string };
/** Each page in Arturo's words, in the order a reading goes through the importer. */
const pages: Record<Setting, Page> = {
  form: { name: "The form Claude fills in", short: "Form", room: "the Form row", concept: "smudged",
    line: "Claude's reading must fit this form, set in output_config.format. Smudged totals still turn up most weeks.",
    question: "When a total can't be read, what may Claude write in it?", hint: "Think back to the smudged total at the till. What did Claude need to be allowed to say?" },
  ended: { name: "When the reply stops early", short: "Stops early", room: "the Stops early row", concept: "cutoff",
    line: "Some replies run out of room: Claude hits the 120-token limit (tokens are the pieces it writes in) and stops.",
    prefilled: (id) => id ? `From your day at the till: on ${id} you asked again with a higher limit. Same here?` : "At the till you asked again with a higher limit. Same here?",
    met: (item) => `At the till, ${item.invoice.id} stopped early like this.`,
    question: "Claude's reply ended at max_tokens. What happens to it?", hint: "The same request at the same limit: where would it stop?" },
  blank: { name: "When Claude leaves the total empty", short: "Empty total", room: "the Empty total row", concept: "smudged",
    line: "If the form allows it, Claude leaves an unreadable total empty and says why.",
    prefilled: (id) => id ? `From your day at the till: on ${id} you phoned the supplier for an empty total. Same here?` : "At the till you phoned the supplier for an empty total. Same here?",
    met: (item) => `At the till, ${item.invoice.id} came back like this.`,
    question: "Claude's total is empty, marked unreadable. What happens?", hint: "Who knows what was printed on a smudged invoice?" },
  adds: { name: "How the check adds up the lines", short: "Check", room: "the Check row", concept: "adjust",
    line: "The importer rings Claude's lines like you did. How it adds them decides what matches.",
    met: (item) => `At the till, ${item.invoice.id} had ${item.read.some(([, cents]) => cents < 0) ? "a credit line" : "a one-cent line"}.`,
    question: "How should the check add up a reading's lines?", hint: "Remember the lines that came off the bill, or cost a cent. What did the tape need to include?" },
  matches: { name: "When the tape matches", short: "Matches", room: "the Matches row", concept: "agree",
    line: "Most invoices add up. This is where those go.",
    prefilled: (id) => id ? `From your day at the till: on ${id} you posted a reading that added up. Same here?` : "At the till you posted the ones that added up. Same here?",
    question: "The tape equals Claude's total. What happens?", hint: "What did Arturo say about holding the good ones?" },
  mismatch: { name: "When the tape doesn't match", short: "Doesn't match", room: "the Doesn't match row", concept: "over",
    line: "It passed the form check, but the tape disagrees. Whose mistake is it?",
    question: "The tape and Claude's total disagree. What happens first?", hint: "What came back when you sent a reading that didn't add up back to Claude?" },
  stillOff: { name: "When it's still off after one send-back", short: "Still off", room: "the Still off row", concept: "under",
    line: "Claude read it again with your note, and the same figures came back.",
    question: "It's been sent back once and still doesn't match. What happens?", hint: "When the same figures come back, whose figures are they?" },
};
const valueName = (setting: Setting, value: string) => (settingOptions[setting] as readonly { id: string; label: string }[]).find(({ id }) => id === value)?.label ?? "not set";
const cardRows = (card: Card) => settingOrder.map((setting) => `${pages[setting].short}: ${card[setting] ? valueName(setting, card[setting]) : "—"}`);
/** An example reading for a page, and the kinds whose meeting at the till (any day, practice too, or this visit) makes
 *  it unneeded: TalkPlan's `met` leaves it out then. */
const samples: Partial<Record<Setting, { sample: () => WorkModel["item"]; kinds: readonly Concept[] }>> = {
  ended: { sample: () => boxOf(readingFor("cutoff", 2)), kinds: ["cutoff"] },
  adds: { sample: () => boxOf(readingFor("adjust", 0)), kinds: ["adjust"] },
  mismatch: { sample: () => boxOf(readingFor("misread", 0)), kinds: ["misread", "over", "under"] },
  stillOff: { sample: () => boxOf({ ...readingFor("over", 0), retried: true }), kinds: ["over", "under"] },
};
/** The card rows a page's "From your day at the till" stands on (the rows startCard pre-fills). */
const settledBy: Partial<Record<Setting, readonly Concept[]>> = { matches: ["agree", "adjust"], blank: ["smudged"], ended: ["cutoff"] };

function TalkCard({ initial, configured, migrated, save, onScene, onClosing, footer, stages, shifts, focus, onClose, currentGuide, memory }: {
  initial: Card; configured: boolean; migrated: boolean; save: (card: FullCard, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void;
  onClosing: () => void; footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
  memory: TillMemory;
}) {
  const [draft, setDraft] = useSetupDraft<Card>(pack.id, initial);
  const [ran, setRan] = useState<{ card: FullCard; result: DayResult<Reading> } | null>(null);
  const [viewing, setViewing] = useState<string>("form");
  const playback = usePlayback(ran?.result.steps ?? null, 700);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(kitPack, skillCopy, currentGuide), [currentGuide]);
  // Pages the learner settled at the till open on what they chose there, and say so.
  const prefilled = useMemo(() => configured ? { matches: false, blank: false, cutoff: false } : handRight(shifts, memory), [configured, shifts, memory]);
  const scene = useMemo(() => {
    if (!ran) return tillScene([], { card: { rows: cardRows(draft), open: settingOrder.indexOf(viewing as Setting) } });
    const handled: Handled[] = playback.done.flatMap((step) => step.actions.map((action) => ({ item: action.item as Reading, route: action.route as Route, correct: action.correct })));
    return tillScene(handled, { waiting: Math.max(0, ran.result.served - playback.shown), closed: playback.finished });
  }, [ran, playback.done, playback.shown, playback.finished, draft, viewing]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  const onView = useCallback((setting: string) => setViewing(setting), []);
  function run() {
    if (!cardComplete(draft)) return;
    const full = draft;
    const { result, run: saved } = workDay<Reading>(kitPack, "normal", normalDay(), (customers, limits) => playCard(full, customers, limits), oldImporter);
    save(full, saved);
    setRan({ card: full, result });
  }
  const lineOf = (setting: Setting, page: Page) => {
    if (setting === "form" && migrated) return "The card changed: it now has a row for each thing the importer can actually see, and this page sets the form Claude fills in.";
    const settled = setting === "matches" ? prefilled.matches : setting === "blank" ? prefilled.blank : setting === "ended" ? prefilled.cutoff : false;
    if (settled && page.prefilled) {
      const seen = settledBy[setting]?.map((concept) => memory.right.get(concept)).find(Boolean);
      return page.prefilled(seen?.invoice.id);
    }
    const seen = memory.seen.get(page.concept);
    return seen && page.met ? `${page.line} ${page.met(seen)}` : page.line;
  };
  const settings: PlanSetting[] = settingOrder.map((setting) => {
    const page = pages[setting];
    const today = oldCard()[setting];
    return {
      id: setting, name: page.name, room: page.room, question: page.question,
      line: lineOf(setting, page),
      skill: { code: kit.objectiveOf(page.concept), name: kit.tag(page.concept).name }, hints: [page.hint],
      options: settingOptions[setting].map(({ id, label, detail, code }) => ({ id, label, detail, code })),
      picked: draft[setting], today: today || undefined, sample: samples[setting]?.sample(), kinds: samples[setting]?.kinds,
    };
  });
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const stake = playback.done.reduce((total, step) => total + step.stake, 0);
  return <>
    {briefing.open && <MissionBriefing pack={kitPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The posting card" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} start={0} onView={onView}
      job={kitPack.guide?.setup ? { goal: kitPack.guide.setup.goal, steps: kitPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Run a normal day on the card", rerun: "Run the day again", next: "Go to month-end close", skip: "Show the whole day", today: "Set now", room: "On the posting card", change: "Change the card" }}
      settings={settings} met={metKinds(shifts, memory.seen.keys())}
      onPick={(setting, value) => setDraft((card) => ({ ...card, [setting]: value }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: stake ? [{ label: "", value: `${stake} wrong ${stake === 1 ? "total" : "totals"}`, bad: true }] : [],
        say: !playback.finished ? "The importer is working your card. Watch Lina's ledger fill in, and the spike where Arturo's held invoices pile up."
          : wrong.length ? `A normal day: ${ran.result.correct} of ${ran.result.served} invoices went the right way. Each one that went wrong names the part of the card to change.`
          : "Every invoice went the right way. Month-end is the test: 32 invoices, 45 minutes of my time." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, settingOrder, (step) => ({ setting: blameOf(step, ran.card), because: "" })) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onClosing} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: month-end close -------------------------------------------------------------------------------

const dayWords: DayWords = { period: "for the close" };

function TalkClose({ card, state, save, onScene, onCard, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  card: FullCard; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onCard: (setting?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [close, setClose] = useState<{ result: DayResult<Reading>; old: DayResult<Reading> } | null>(null);
  const playback = usePlayback(close?.result.steps ?? null, 320);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(kitPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const lina = pack.people.bigDay;
  const staff = "Arturo's time";
  const scene = useMemo(() => {
    const handled: Handled[] = playback.done.flatMap((step) => step.actions.map((action) => ({ item: action.item as Reading, route: action.route as Route, correct: action.correct })));
    return tillScene(handled, { waiting: close ? Math.max(0, close.result.served - playback.shown) : 0, closed: playback.finished });
  }, [playback.done, playback.shown, playback.finished, close]);
  useEffect(() => { onScene(close ? sceneOf(scene) : emptyScene); }, [scene, onScene, close]);
  function start() {
    // The old importer on the same month, with its own form (a number always) and no check: the run's baseline too.
    const { result, run, old } = workDay<Reading>(kitPack, "big", monthEnd(), (customers, dayLimits) => playCard(card, customers, dayLimits), oldImporter);
    pending.current = run;
    setClose({ result, old });
  }
  const names = Object.fromEntries(settingOrder.map((setting) => [setting, pages[setting].name]));
  const latest = playback.done.at(-1);
  const finished = close && playback.finished ? (() => {
    const { result, old } = close;
    const mine = tallyEvents(eventsOf(result.steps)), before = tallyEvents(eventsOf(old.steps));
    const closest = closestLimit(result, limits, staff, [], dayWords);
    return {
      passed: result.passed,
      headline: before.wrongTotals > 0 && mine.wrongTotals === 0
        // One span, so the headline's flex row keeps it one sentence.
        ? <span>The old importer put <strong>{before.wrongTotals}</strong> wrong totals in Lina&apos;s ledger and left it <strong>{formatCents(before.offCents)}</strong> off. Your card put in none.</span>
        : <span>Your card closed the month.</span>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} went the right way` }, ...dayLines(result.steps, limits, "Arturo", "wrong totals", dayWords)],
      // The headline already gives the old importer's totals when it shows them; then only its minutes are new.
      old: before.wrongTotals > 0 && mine.wrongTotals === 0
        ? `The old importer also cost Arturo ${before.minutes} minutes of fixing.`
        : `The old importer on the same month: ${before.wrongTotals} wrong totals, ${formatCents(before.offCents)} off the suppliers' papers, and ${before.minutes} minutes of Arturo fixing them.`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, settingOrder, (step) => ({ setting: blameOf(step, card), because: "" })),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={kitPack} stage="bigDay" started={!!close} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Month-end close" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={{ ...dayWords, who: "Arturo" }}
      job={kitPack.guide?.bigDay ? { goal: kitPack.guide.bigDay.goal, steps: kitPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={names}
      words={{ running: "The importer is on its own with your card.", skip: "Skip to the close", again: "Run the close again", goals: "To close the month", plan: "Your card", change: "Change the card",
        guess: "Before the close runs: which limit will your card come closest to?", guessNote: "A guess, not a score. Picking one starts the close." }}
      person={{ name: lina.name, role: lina.role, portrait: lina.portrait, line: finished ? (finished.passed ? pack.day.held : pack.day.missed) : pack.day.brief }}
      before={close ? null : { goals: goalLabels(kitPack),
        plan: settingOrder.map((setting) => ({ name: pages[setting].short, value: valueName(setting, card[setting]) })),
        note: held ? `Your card closed the month on ${heldOn(held.date)}. Run it again any time you change it.` : undefined,
        guesses: limitGuesses(limits, staff, [], dayWords), onGuess: (id) => { setGuess(id); start(); } }}
      running={close && !playback.finished ? { lines: dayLines(playback.done, limits, "Arturo", "wrong totals", dayWords), shown: playback.shown, total: close.result.served,
        latest: latest ? `${(latest.actions.at(-1)!.item as Reading).invoice.id} · ${latest.customer.name}: ${latest.actions.at(-1)!.text}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setClose(null); setGuess(null); }} onPlan={(setting) => onCard(setting)} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel): Claude's receipt and the adding machine -------------------------------------------

/** Claude's reading as the printer gives it: its JSON, each complete line a key to ring on the adding machine. */
function ReadingReceipt({ item, rung, onRing }: { item: Reading; rung: readonly number[]; onRing?: (index: number) => void }) {
  return <article className={styles.receipt} aria-label={`Claude's reading of invoice ${item.invoice.id}`}>
    <p className={styles.paperHead}>Claude&apos;s reading{item.after ? ` · ${item.after}` : ""}</p>
    <p className={styles.stop}>stop_reason: &quot;{item.stop}&quot;</p>
    <div className={styles.json}>
      <span>{"{"} &quot;lines&quot;: [</span>
      {ringKeys(item).map(({ index, label, cents }) => <button key={index} type="button" className={styles.ringLine} aria-pressed={rung.includes(index)}
        disabled={!onRing || rung.includes(index)} onClick={() => onRing?.(index)} aria-label={`Ring ${label}, ${tapeFigure(cents)}`}>
        <span>&quot;{label}&quot;</span><span className={styles.cents}>{cents}</span><small>{rung.includes(index) ? "rung" : "ring"}</small>
      </button>)}
      {item.cut ? <span className={styles.cut}>&nbsp;&nbsp;&nbsp;&nbsp;…{item.cut}</span> : <>
        <span>&nbsp;&nbsp;],</span>
        <span>&nbsp;&nbsp;&quot;total_cents&quot;: <strong>{item.total === null ? "null" : item.total}</strong>{item.total !== null && <small className={styles.aside}> = {money(item.total)}</small>},</span>
        <span>&nbsp;&nbsp;&quot;total_status&quot;: &quot;{item.status}&quot; {"}"}</span>
      </>}
    </div>
  </article>;
}

/** The adding machine's tape: each line as it was rung, then the total. */
function Tape({ item, rung, totalled, onTotal }: { item: Reading; rung: readonly number[]; totalled: boolean; onTotal: () => void }) {
  const sum = rung.reduce((total, index) => total + item.read[index][1], 0);
  const ready = canTotal(item, new Set(rung));
  return <div className={styles.machine}>
    <div className={styles.tape} aria-live="polite" aria-label="The adding machine's tape">
      {!rung.length && <span className={styles.blank}>Ring each line of Claude&apos;s reading.</span>}
      {rung.map((index) => <span key={index}>{tapeFigure(item.read[index][1])} +</span>)}
      {totalled && <strong>{tapeFigure(sum)} ∗</strong>}
    </div>
    <div className={styles.keys}>
      <small>{rung.length} of {item.read.length} line{item.read.length === 1 ? "" : "s"} rung</small>
      <button type="button" className={styles.totalKey} disabled={!ready || totalled} onClick={onTotal}>Total ∗</button>
    </div>
  </div>;
}

function Outcome({ correct, text, item }: { correct: boolean; text: string; item?: Reading }) {
  const note = !correct && item ? pack.content.conceptNotes[item.concept] : null;
  return <p className={styles.outcome} data-correct={correct}>
    {correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
    <span><Glossed text={text} />{note && item && <><br /><em>{first(pack.people.why(item.concept).name)}: <Glossed text={note.note} /></em></>}</span>
  </p>;
}

type Open = { ticket: number; item: Reading };

function Machine({ shifts, onRecorded, onScene, progress, first: firstDay, onCard }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onCard: () => void;
}) {
  const day = useHandDay<Reading>(kitPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [tray, setTray] = useState<Open[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [rung, setRung] = useState<number[]>([]);
  const [totalled, setTotalled] = useState(false);
  const [handled, setHandled] = useState<Handled[]>([]);
  const [tape, setTape] = useState({ lines: 0, last: null as string | null });
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; item: Reading } | null>(null);
  const workRef = useRef<HTMLDivElement>(null);
  const briefing = useBriefing("hand", firstDay && day.available);

  const entry = selected !== null ? tray[selected] ?? null : null;
  const scene = useMemo(() => tillScene(handled, { tape: tape.lines, lastTape: tape.last, inHand: entry?.item.invoice.id ?? null,
    waiting: tray.length - (entry ? 1 : 0), closed: phase === "done" }), [handled, tape, entry, tray.length, phase]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  useEffect(() => { if (selected !== null) workRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [selected]);

  function begin(practice: boolean) {
    const plan = day.start(practice);
    setTray(plan.tickets.map((ticket, index) => ({ ticket: index, item: ticket.items[0] })));
    setHandled([]); setOutcome(null); setSelected(null); setRung([]); setTotalled(false); setTape({ lines: 0, last: null });
    setPhase("work");
  }
  function pick(index: number) { setSelected(index); setRung([]); setTotalled(false); }
  function ring(index: number) {
    setRung((current) => current.includes(index) ? current : [...current, index]);
    setTape((current) => ({ ...current, lines: current.lines + 1 }));
  }
  function total() {
    if (!entry) return;
    setTotalled(true);
    setTape((current) => ({ ...current, last: tapeFigure(rung.reduce((sum, index) => sum + entry.item.read[index][1], 0)) }));
  }
  function act(route: Route) {
    if (!entry || selected === null) return;
    const result = day.decide(entry.ticket, entry.item, route);
    setHandled((current) => [...current, { item: entry.item, route, correct: result.correct }]);
    setOutcome({ correct: result.correct, text: result.text, item: entry.item });
    setRung([]); setTotalled(false);
    const follow = result.correct ? result.follow : undefined;
    const rest = follow ? tray.map((open, index) => index === selected ? { ...open, item: follow } : open) : tray.filter((_, index) => index !== selected);
    setTray(rest);
    setSelected(follow ? selected : null);
    if (rest.length) return;
    day.finish();
    window.setTimeout(() => setPhase("done"), 900);
  }

  const ticket = entry && day.plan ? day.plan.tickets[entry.ticket] : null;
  const choices = useMemo(() => entry ? arranged(entry.item.id, actionsFor(entry.item), (route) => route) : [], [entry]);
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={kitPack} stage="hand" started={phase !== "brief"} onStart={() => begin(!day.available)} onClose={briefing.hide} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker person={pack.people.brief} text={day.available ? "Today's readings are in. Nothing goes in Lina's ledger until it's been through the adding machine." : practiceDayLine("That's today's readings done.")} />
      <div className={styles.actions}>
        {day.available
          ? <button className="button button-primary" type="button" onClick={() => begin(false)}>Open the adding machine <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => begin(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase === "work" && <>
      <StageGuideCard guide={kitPack.guide?.hand} onBriefing={briefing.show} expanded={firstDay} />
      <div className={styles.tray} role="list" aria-label="Readings today">
        {tray.map((open, index) => <button key={open.item.id} type="button" role="listitem" className={styles.slip} aria-pressed={selected === index} onClick={() => pick(index)}>
          <strong>{open.item.invoice.id}</strong>
          <span>{open.item.invoice.supplier}{open.item.after ? " · back" : ""}</span>
        </button>)}
      </div>
      {outcome && <Outcome {...outcome} />}
      {entry && ticket ? <div className={styles.work} ref={workRef}>
        <p className={styles.said}><strong>{first(pack.people.brief.name)}</strong> “{ticket.line}”</p>
        <ReadingReceipt item={entry.item} rung={rung} onRing={totalled ? undefined : ring} />
        <Tape item={entry.item} rung={rung} totalled={totalled} onTotal={total} />
        {totalled && <>
          <ActionPrompt>{promptFor(entry.item)}</ActionPrompt>
          <div className={styles.choices} role="group" aria-label={pack.copy.routesLabel}>
            {choices.map((route) => {
              const { label, hint } = actionLabel(route);
              return <button key={route} type="button" className={styles.choice} onClick={() => act(route)}><strong>{label}</strong><small>{hint}</small></button>;
            })}
          </div>
        </>}
      </div> : <p className={styles.muted}>{tray.length} {tray.length === 1 ? "reading" : "readings"} waiting. Pick one.</p>}
    </>}

    {phase === "done" && day.plan && day.record && day.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Handled right</dt><dd>{day.record.correct}/{day.record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{day.record.counts?.stake ?? 0}</dd></div>
        <div><dt>Fixing owed</dt><dd>{day.record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker person={pack.people.summary} text={day.record.callbackMinutes ? pack.copy.closingSome(day.record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={kitPack} plan={day.plan} shifts={day.saved} record={day.record} onDone={day.afterQuestions} noun="today's invoices" />)}
      <div className={styles.actions}>
        {day.firstCounted && <button className="button button-primary" type="button" onClick={onCard}>Fill in the posting card <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { day.reset(); setPhase("brief"); setHandled([]); setTray([]); setOutcome(null); setTape({ lines: 0, last: null }); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

function useTillDay(result: DayResult<Reading> | null, pace: number, onScene: (scene: RoomReaction | null) => void) {
  const events = useMemo(() => result ? eventsOf(result.steps) : null, [result]);
  const playback = usePlayback<Reading>(events as unknown as DayStep<Reading>[] | null, pace);
  const shown = useMemo(() => events?.slice(0, playback.shown) ?? [], [events, playback.shown]);
  const scene = useMemo(() => {
    const last = shown.at(-1);
    const done = last ? last.step + 1 : 0;
    return tillScene(shown.map(({ item, route, correct }) => ({ item, route, correct })), {
      waiting: Math.max(0, (result?.steps.length ?? 0) - done), inHand: playback.finished ? null : last?.item.invoice.id ?? null, closed: playback.finished,
    });
  }, [shown, result, playback.finished]);
  useEffect(() => { if (events) onScene(sceneOf(scene)); }, [scene, onScene, events]);
  return { events, shown, finished: playback.finished, skip: playback.skip };
}

function EventLine({ event }: { event: TillEvent }) {
  const note = event.correct ? null : pack.content.conceptNotes[event.item.concept];
  return <li className={styles.step} data-correct={event.correct}>
    <strong>{event.item.invoice.id} · {event.supplier}</strong> <span className={styles.muted}>{actionLabel(event.route).label}</span>
    <p><Glossed text={event.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{first(pack.people.why(event.item.concept).name)}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

/** The older panel's card: one row per kind of reading (the form and the adding stay as the sound card has them). */
function CardBuilder({ initial, configured, save, onScene, onClose, footer }: {
  initial: FullCard;
  configured: boolean;
  save: (next: FullCard, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onClose: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Partial<Record<Kind, Route>>>(pack.id, kindRules(initial));
  const [result, setResult] = useState<DayResult<Reading> | null>(null);
  const played = useTillDay(result, 700, onScene);
  const briefing = useBriefing("setup", !configured);
  const rows = pack.rules.kinds;
  const options = useMemo(() => Object.fromEntries(rows.map(({ id }) => [id, arranged(id, pack.routes, (route) => route.id)])), [rows]);
  useEffect(() => { if (!result) onScene(emptyScene); }, [result, onScene]);
  const card = cardFromRules(draft);
  function run() {
    if (!cardComplete(card)) return;
    const full = { ...card, form: initial.form, adds: initial.adds } as FullCard;
    const { result: day, run: saved } = workDay<Reading>(kitPack, "normal", normalDay(), (customers, limits) => playCard(full, customers, limits), oldImporter);
    save(full, saved);
    setResult(day);
  }
  const wrong = played.events?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={kitPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={kitPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!result && <>
      <ActionPrompt>For each row of the card, pick what happens to Claude&apos;s reading.</ActionPrompt>
      <div className={styles.card}>
        {rows.map(({ id, label, detail }) => <fieldset key={id} className={styles.row}>
          <legend><strong>{label}</strong><small><Glossed text={detail} /></small></legend>
          <div className={styles.options}>
            {options[id].map((route) => <label key={route.id} data-picked={draft[id] === route.id || undefined}>
              <input type="radio" name={`till-${id}`} value={route.id} checked={draft[id] === route.id} onChange={() => setDraft({ ...draft, [id]: route.id })} />
              <span><strong>{route.label}</strong><small>{route.hint}</small></span>
            </label>)}
          </div>
        </fieldset>)}
      </div>
      <div className={styles.actions}>
        <button className="button button-primary" type="button" disabled={!cardComplete(card)} onClick={run}>Run a normal day on the card <ArrowRight size={16} aria-hidden="true" /></button>
      </div>
      {footer}
    </>}
    {result && played.events && <>
      <p className={styles.muted} aria-live="polite">{played.finished ? `A normal day: ${result.correct} of ${result.served} invoices went the right way.` : `The importer is working your card… ${played.shown.length} of ${played.events.length}`}</p>
      {!played.finished && <>
        <ol className={styles.steps}>{played.shown.slice(-3).reverse().map((event, index) => <EventLine key={`${event.item.id}-${index}`} event={event} />)}</ol>
        <button className="button button-text" type="button" onClick={played.skip}><FastForward size={15} aria-hidden="true" /> Show the whole day</button>
      </>}
      {played.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((event, index) => <EventLine key={`${event.item.id}-${index}`} event={event} />)}</ol>}
        <Speaker person={pack.people.setup} text={wrong.length ? `${wrong.length === 1 ? "One reading" : `${wrong.length} readings`} went the wrong way. Open each Why, change that row of the card and run the day again.` : "Every reading went the right way. Month-end is the test: 32 invoices, 45 minutes of my time."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setResult(null)}>Change the card</button>
            : <button className="button button-primary" type="button" onClick={onClose}>Go to month-end close <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setResult(null)}>Change the card</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function Close({ card, held, record, onScene, onCard, footer, onHeld }: {
  card: FullCard;
  held: string | null;
  record: (run: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onCard: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<Reading> | null>(null);
  const [before, setBefore] = useState<DayResult<Reading> | null>(null);
  const played = useTillDay(result, 260, onScene);
  const pending = useBigDayRecord(played.finished, record, onHeld);
  const limits = pack.day.limits;
  useEffect(() => { if (!result) onScene(emptyScene); }, [result, onScene]);
  const tally = useMemo(() => tallyEvents(played.shown), [played.shown]);
  const old = useMemo(() => before ? tallyEvents(eventsOf(before.steps)) : null, [before]);
  const briefing = useBriefing("bigDay", !held);
  const total = result?.steps.length ?? 0;

  function start() {
    const { result: day, run, old } = workDay<Reading>(kitPack, "big", monthEnd(), (customers, dayLimits) => playCard(card, customers, dayLimits), oldImporter);
    pending.current = run;
    setBefore(old); setResult(day);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={kitPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={kitPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker person={pack.people.bigDay} text={pack.day.brief} />
    {held && <p className={styles.note}>Your card closed the month on {heldOn(held)}. Run it again any time you change it.</p>}
    <p className={styles.kicker}>To close the month</p>
    <ul className={styles.goals}>{goalLabels(kitPack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Start the close <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onCard}>Check the card first</button>
    </div>
    {footer}
  </div>;

  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Invoices</dt><dd>{tally.invoices} / {total}</dd></div>
      <div data-bad={tally.wrongTotals > 0 || undefined}><dt>Wrong totals</dt><dd>{tally.wrongTotals}</dd></div>
      <div data-bad={tally.offCents > 0 || undefined}><dt>Drawer off</dt><dd>{formatCents(tally.offCents)}</dd></div>
      <div data-bad={tally.minutes > limits.staffMinutes || undefined}><dt>Arturo&apos;s time</dt><dd>{tally.minutes} / {limits.staffMinutes} min</dd></div>
      <div data-bad={tally.cents > limits.spendCents || undefined}><dt>Claude&apos;s spend</dt><dd>{formatCents(tally.cents)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={tally.disputes > 0 || undefined}><dt>At the back door</dt><dd>{tally.disputes}</dd></div>
    </dl>
    {!played.finished && <>
      <ol className={styles.steps}>{played.shown.slice(-3).reverse().map((event, index) => <EventLine key={`${event.item.id}-${index}`} event={event} />)}</ol>
      <button className="button button-text" type="button" onClick={played.skip}><FastForward size={15} aria-hidden="true" /> Skip to the close</button>
    </>}
    {played.finished && <>
      <Goals goals={result.goals} styles={styles} />
      <Speaker person={pack.people.bigDay} text={result.passed ? pack.day.held : pack.day.missed} />
      {old && <div className={styles.compare}>
        <p className={styles.kicker}>Same month-end, side by side</p>
        <table>
          <thead><tr><th scope="col" /><th scope="col">Your card</th><th scope="col">{pack.day.replacedName}</th></tr></thead>
          <tbody>
            <tr><th scope="row">Wrong totals in the ledger</th><td>{tally.wrongTotals}</td><td>{old.wrongTotals}</td></tr>
            <tr><th scope="row">Drawer off at close</th><td>{formatCents(tally.offCents)}</td><td>{formatCents(old.offCents)}</td></tr>
            <tr><th scope="row">Suppliers at the back door</th><td>{tally.disputes}</td><td>{old.disputes}</td></tr>
            <tr><th scope="row">Held with both totals</th><td>{tally.flagged}</td><td>{old.flagged}</td></tr>
            <tr><th scope="row">Suppliers called</th><td>{tally.calls}</td><td>{old.calls}</td></tr>
            <tr><th scope="row">Sent back to Claude</th><td>{tally.backToClaude}</td><td>{old.backToClaude}</td></tr>
            <tr><th scope="row">Arturo&apos;s minutes</th><td>{tally.minutes}</td><td>{old.minutes}</td></tr>
            <tr><th scope="row">Claude&apos;s spend</th><td>{formatCents(tally.cents)}</td><td>{formatCents(old.cents)}</td></tr>
          </tbody>
        </table>
      </div>}
      <ol className={styles.steps}>{(played.events ?? []).filter(({ correct }) => !correct).slice(0, 6).map((event, index) => <EventLine key={`${event.item.id}-${index}`} event={event} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the close again</button>
          : <><button className="button button-primary" type="button" onClick={onCard}>Change the card</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the close again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
