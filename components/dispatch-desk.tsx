"use client";

// City Dispatch in three stages, all at the same depot counter:
// 1. Counter shifts: route each lookup result by hand (the daily shift, which keeps coming back as review).
// 2. The assistant's rules: write what Claude does with each kind of result, then watch it work a normal day.
// 3. Peak day: a supplier outage at rush hour. Claude runs on your rules against staff-time and spend limits.
import { readDraft } from "../lib/activity-drafts";
import { useSetupDraft } from "./use-activity-draft";
import { ArrowRight, Check, Coins, Lock, PhoneCall, RotateCcw, Users, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { conceptNotes, depotWorkload, routes } from "../lib/shifts/dispatch";
import type { Concept, Route } from "../lib/shifts/dispatch";
import { normalDay, peakDay, peakLimits, replacedDay, ruleKind, ruleKinds, rulesComplete, runDay } from "../lib/shifts/dispatch-rules";
import type { DayResult, DayStep, DispatchRules, PairRule, RuleKind } from "../lib/shifts/dispatch-rules";
import { dispatchRulesKey, passedPeak, readRulesState, saveRulesState } from "../lib/shifts/dispatch-rules-storage";
import type { DayRun, DayTally, DispatchRulesState } from "../lib/shifts/dispatch-rules-storage";
import { completedShifts, localDate } from "../lib/shifts/engine";
import { readShiftState, shiftStorageKey } from "../lib/shifts/storage";
import { subscribeToProgress } from "../lib/progress-storage";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { DispatchShift } from "./dispatch-shift";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { SpeakerLine } from "./shift-panel";
import { MissionOrientation } from "./academy/mission-orientation";
import styles from "./shift-panel.module.css";

type Stage = "shifts" | "rules" | "peak";

const nia = { name: "Nia Brooks", role: "Support lead", portrait: "nia" };
const jo = { name: "Jo Rivera", role: "Operations lead", portrait: "jo" };
const arun = { name: "Arun Mehta", role: "Integration engineer", portrait: "arun" };

const ruleConcept: Record<RuleKind | "pairing", Concept> = {
  found: "found", empty: "empty", "timeout-first": "retry", "timeout-retried": "handoff", invalid: "validation",
  denied: "permission", ambiguous: "ambiguous", person: "person", pairing: "pairing",
};
const pairings: readonly { id: PairRule; label: string }[] = [
  { id: "by-id", label: "Match each to its call by tool_use_id" },
  { id: "by-arrival", label: "Match them in the order they arrive" },
];
const routeLabel = (id: Route) => routes.find((route) => route.id === id)?.label ?? id;
const tallyOf = (result: DayResult): DayTally => ({
  served: result.served, correct: result.correct, staffMinutes: result.staffMinutes, spendCents: result.spendCents, falseNotFound: result.falseNotFound,
});

function useDispatchState() {
  const [rulesState, setRulesState] = useState<DispatchRulesState | null>(null);
  const [counted, setCounted] = useState(0);
  useEffect(() => {
    const read = () => {
      setRulesState(readRulesState());
      setCounted(completedShifts(readShiftState("dispatch")).length);
    };
    read();
    return subscribeToProgress((key) => { if (key === null || key === dispatchRulesKey || key === shiftStorageKey("dispatch")) read(); });
  }, []);
  return { rulesState, setRulesState, counted, setCounted };
}

export function DispatchDesk({ onClose, onWorkload, onScene, note, progress, onPeakHeld }: {
  onClose: () => void;
  onWorkload: (hours: number | null) => void;
  onScene: (scene: RoomReaction | null) => void;
  note?: string | null;
  /** The module's progress card, shown at the end of each stage; after a shift it carries the exam-question offer. */
  progress?: (bridge: ReactNode | null) => ReactNode;
  /** After the rules hold the peak day: e.g. record it on the learner's account. Resolves to a problem to show, or null. */
  onPeakHeld?: (rules: Required<DispatchRules>) => Promise<string | null>;
}) {
  const { rulesState, setRulesState, counted, setCounted } = useDispatchState();
  const [stage, setStage] = useState<Stage | null>(null);
  const rulesSaved = rulesComplete(rulesState?.rules);
  const open: Record<Stage, boolean> = { shifts: true, rules: counted > 0, peak: rulesSaved };

  // Open where the work is: the counter first, then the rules, then the peak day; once that's held, the daily counter.
  useEffect(() => {
    if (stage || !rulesState) return;
    if (!counted || readDraft("counter-dispatch", () => true) || readDraft("proof-dispatch", () => true)) setStage("shifts");
    else if (!rulesSaved || readDraft("setup-dispatch", () => true, null)) setStage("rules");
    else setStage(passedPeak(rulesState) ? "shifts" : "peak");
  }, [stage, rulesState, counted, rulesSaved]);

  const save = useCallback((next: DispatchRulesState) => {
    saveRulesState(next);
    setRulesState(next);
  }, [setRulesState]);

  const tabs = <nav className={styles.stages} aria-label="City Dispatch stages">
    {([
      ["shifts", "By hand", "Open"],
      ["rules", "Claude's rules", "After your first mission"],
      ["peak", "Peak day", "After you save rules"],
    ] as const).map(([id, label, locked], index) => <button key={id} type="button" className={styles.stage} aria-current={stage === id ? "step" : undefined}
      disabled={!open[id]} onClick={() => setStage(id)}>
      <span className={styles.stageNumber}>{open[id] ? index + 1 : <Lock size={12} aria-label="Locked" />}</span>
      <span><strong>{label}</strong>{!open[id] && <small>{locked}</small>}</span>
    </button>)}
  </nav>;

  if (!stage || !rulesState) return null;
  // First visit: what this place is, Claude's job here and the learner's, before any task.
  const intro = !counted && !rulesSaved ? <MissionOrientation missionId="dispatch-lookup" /> : null;
  if (stage === "shifts") return <DispatchShift onClose={onClose} onWorkload={onWorkload} onScene={onScene} note={note} tabs={tabs} intro={intro} footer={progress}
    onRecorded={(state) => setCounted(completedShifts(state).length)} />;

  return <GlossaryScope track="architect-foundations"><aside className={styles.shift} aria-labelledby="dispatch-stage-title" data-shift-panel="dispatch">
    <header className={styles.header}>
      <div>
        <p className={styles.kicker}>City Dispatch · {stage === "rules" ? "Stage 2" : "Stage 3"}</p>
        <h2 id="dispatch-stage-title" tabIndex={-1}>{stage === "rules" ? "Claude's rules" : "Peak day"}</h2>
      </div>
      <button className={styles.close} type="button" onClick={onClose} aria-label="Close City Dispatch"><X size={18} aria-hidden="true" /></button>
    </header>
    {tabs}
    {stage === "rules"
      ? <RulesStage key="rules" state={rulesState} save={save} onScene={onScene} onWorkload={onWorkload} onPeak={() => setStage("peak")} footer={progress?.(null)} />
      : <PeakStage key="peak" state={rulesState} save={save} onScene={onScene} onWorkload={onWorkload} onRules={() => setStage("rules")} footer={progress?.(null)} onPeakHeld={onPeakHeld} />}
  </aside></GlossaryScope>;
}

/** Plays a day's customers into the depot one by one; `shown` is how many have been served so far. */
function useDayPlayback(result: DayResult | null, pace: number, onScene: (scene: RoomReaction | null) => void, onWorkload: (hours: number | null) => void) {
  const [shown, setShown] = useState(0);
  const token = useRef(0);
  useEffect(() => {
    setShown(0);
    if (!result) return;
    token.current += 1000;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return setShown(result.steps.length);
    const timer = window.setInterval(() => setShown((count) => {
      if (count + 1 >= result.steps.length) window.clearInterval(timer);
      return Math.min(result.steps.length, count + 1);
    }), pace);
    return () => window.clearInterval(timer);
  }, [result, pace]);

  useEffect(() => {
    if (!result) {
      onScene({ waiting: 0, callbacks: 0, event: null, frame: true });
      onWorkload(null);
      return;
    }
    const done = result.steps.slice(0, shown);
    const wrong = done.filter(({ correct }) => !correct);
    const last = done.at(-1);
    const retried = last && last.actions.some(({ route }) => route === "retry");
    onScene({
      waiting: result.steps.length - shown, callbacks: wrong.length, benchKinds: wrong.map(({ scene }) => scene),
      stranded: done.reduce((sum, { falseNotFound }) => sum + falseNotFound, 0),
      event: last ? { token: token.current + shown, correct: last.correct, kind: last.scene } : null,
      flash: retried ? { token: token.current + shown, station: "lookup", mark: "retry" } : null, frame: true,
    });
    onWorkload(depotWorkload(Math.min(4, result.steps.length - shown), wrong.length));
  }, [result, shown, onScene, onWorkload]);
  useEffect(() => () => { onScene(null); onWorkload(null); }, [onScene, onWorkload]);
  return [shown, setShown] as const;
}

function StepLine({ step, rules }: { step: DayStep; rules: Required<DispatchRules> }) {
  const kind: RuleKind | "pairing" = step.customer.lookups.length > 1 ? "pairing" : ruleKindOf(step);
  const note = conceptNotes[ruleConcept[kind]];
  const used = kind === "pairing" ? pairings.find(({ id }) => id === rules.pairing)?.label : routeLabel(rules[kind]);
  const label = kind === "pairing" ? "Two results for one customer" : ruleKinds.find(({ id }) => id === kind)?.label;
  return <li className={styles.dayStep} data-correct={step.correct}>
    <span className={styles.dayMark} aria-label={step.correct ? "Right" : "Wrong"}>{step.correct ? <Check size={15} aria-hidden="true" /> : <PhoneCall size={15} aria-hidden="true" />}</span>
    <div>
      <strong>{step.customer.name}</strong> <span className={styles.dayLine}>“{step.customer.line}”</span>
      <p><Glossed text={step.actions.at(-1)!.text} /></p>
      {!step.correct && <details className={styles.dayWhy}>
        <summary>Your rule: {label} → {used}</summary>
        <p><strong>{arun.name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p>
      </details>}
    </div>
  </li>;
}

/** The rule that decided a customer: the first one that went wrong, otherwise the last one applied. */
function ruleKindOf(step: DayStep): RuleKind {
  return ruleKind((step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!).lookup);
}

function RulesStage({ state, save, onScene, onWorkload, onPeak, footer }: {
  state: DispatchRulesState;
  save: (next: DispatchRulesState) => void;
  onScene: (scene: RoomReaction | null) => void;
  onWorkload: (hours: number | null) => void;
  onPeak: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<DispatchRules>("dispatch", state.rules);
  const [result, setResult] = useState<DayResult | null>(null);
  const [shown, setShown] = useDayPlayback(result, 1100, onScene, onWorkload);
  const set = ruleKinds.filter(({ id }) => draft[id]).length + Number(!!draft.pairing);
  const complete = rulesComplete(draft);
  const finished = !!result && shown >= result.steps.length;

  function watch() {
    if (!rulesComplete(draft)) return;
    const day = runDay(draft, normalDay());
    const run: DayRun = { id: `normal-${Date.now()}`, day: "normal", date: localDate(), passed: day.correct === day.served, ...tallyOf(day), baseline: tallyOf(replacedDay(normalDay())) };
    save({ ...state, rules: draft, attempts: [...state.attempts, run] });
    setResult(day);
  }

  if (result && rulesComplete(draft)) {
    return <div className={styles.body}>
      <p className={styles.howto} aria-live="polite">{finished ? `A normal day: ${result.correct} of ${result.served} customers got the right reply.` : `Claude is working the counter on your rules… ${shown} of ${result.served}`}</p>
      <ol className={styles.day}>{result.steps.slice(0, shown).map((step) => <StepLine key={step.customer.name} step={step} rules={draft} />)}</ol>
      {!finished && <button className="button button-text" type="button" onClick={() => setShown(result.steps.length)}>Show the whole day</button>}
      {finished && <>
        <SpeakerLine speaker={nia} text={result.correct === result.served
          ? "Every customer got the right reply. Monday is when it counts, though: the supplier's system struggles at rush hour."
          : result.served - result.correct === 1
            ? "One customer got the wrong reply. Open it to see which rule sent it there, change that rule, and watch again."
            : `${result.served - result.correct} customers got the wrong reply. Open each one to see which rule sent it there, change those rules, and watch again.`} />
        <div className={styles.actions}>
          {result.correct === result.served
            ? <button className="button button-primary" type="button" onClick={onPeak}>Go to the peak day <ArrowRight size={16} aria-hidden="true" /></button>
            : <button className="button button-primary" type="button" onClick={() => setResult(null)}>Change the rules</button>}
          {result.correct === result.served && <button className="button button-text" type="button" onClick={() => setResult(null)}>Change the rules</button>}
        </div>
      </>}
      {finished && footer}
    </div>;
  }

  return <div className={styles.body}>
    <SpeakerLine speaker={nia} text="You've routed lookups by hand. From now on Claude answers the counter by itself, using the rules you set here. Pick what it does with each kind of lookup result, then watch it work a normal day." />
    <p className={styles.fieldGuide}><span>What the fields mean:</span>{["isError", "errorCategory", "isRetryable", "tool_use_id"].map((field) => <span key={field}><TermLabel text={field} /></span>)}</p>
    <form className={styles.rules} onSubmit={(event) => { event.preventDefault(); watch(); }}>
      {ruleKinds.map(({ id, label, detail }) => <label key={id} className={styles.rule}>
        <span><strong>{label}</strong><small>{detail}</small></span>
        <select value={draft[id] ?? ""} onChange={(event) => setDraft({ ...draft, [id]: event.target.value as Route || undefined })}>
          <option value="">Choose…</option>
          {routes.map((route) => <option key={route.id} value={route.id}>{route.label}</option>)}
        </select>
      </label>)}
      <label className={styles.rule}>
        <span><strong>Two results come back for one customer</strong><small>each carries the tool_use_id of the call it answers</small></span>
        <select value={draft.pairing ?? ""} onChange={(event) => setDraft({ ...draft, pairing: event.target.value as PairRule || undefined })}>
          <option value="">Choose…</option>
          {pairings.map((pairing) => <option key={pairing.id} value={pairing.id}>{pairing.label}</option>)}
        </select>
      </label>
      <div className={styles.actions}>
        <button className="button button-primary" type="submit" disabled={!complete}>Save and watch a normal day <ArrowRight size={16} aria-hidden="true" /></button>
        <p className={styles.howto}>{complete ? "Claude will use these rules from now on." : `${set} of ${ruleKinds.length + 1} rules set.`}</p>
      </div>
    </form>
    {footer}
  </div>;
}

function PeakStage({ state, save, onScene, onWorkload, onRules, footer, onPeakHeld }: {
  onPeakHeld?: (rules: Required<DispatchRules>) => Promise<string | null>;
  state: DispatchRulesState;
  save: (next: DispatchRulesState) => void;
  onScene: (scene: RoomReaction | null) => void;
  onWorkload: (hours: number | null) => void;
  onRules: () => void;
  footer?: ReactNode;
}) {
  const rules = state.rules as Required<DispatchRules>;
  const [result, setResult] = useState<DayResult | null>(null);
  const [baseline, setBaseline] = useState<DayResult | null>(null);
  const [shown, setShown] = useDayPlayback(result, 650, onScene, onWorkload);
  const finished = !!result && shown >= result.steps.length;
  const goals = useMemo(() => runDay(rules, [], peakLimits).goals.map(({ label }) => label), [rules]);
  const held = passedPeak(state);

  // The day is recorded when it ends, so the city's impact counters change with the verdict, not before it.
  const pending = useRef<DayRun | null>(null);
  const [syncProblem, setSyncProblem] = useState<string | null>(null);
  useEffect(() => {
    if (!finished || !pending.current) return;
    const run = pending.current;
    save({ ...state, attempts: [...state.attempts, run] });
    pending.current = null;
    if (run.passed && onPeakHeld) void onPeakHeld(rules).then(setSyncProblem);
  }, [finished, save, state, onPeakHeld, rules]);

  function run() {
    const day = runDay(rules, peakDay(), peakLimits);
    const before = replacedDay(peakDay(), peakLimits);
    pending.current = { id: `peak-${Date.now()}`, day: "peak", date: localDate(), passed: day.passed, ...tallyOf(day), baseline: tallyOf(before) };
    setBaseline(before);
    setResult(day);
  }

  if (!result) return <div className={styles.body}>
    <SpeakerLine speaker={jo} text={`Monday, 8 a.m. The supplier's system is struggling and thirty customers will reach the counter in the next hour. Support can spare ${peakLimits.staffMinutes} minutes for follow-ups, and each lookup costs 4¢ against a ${formatCents(peakLimits.spendCents)} budget. Claude runs on your rules. You watch.`} />
    {held && <p className={styles.note}>Your rules held a peak day on {new Date(`${held.date}T12:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" })}. Run it again any time you change them.</p>}
    <div>
      <p className={styles.kicker}>To hold the day</p>
      <ul className={styles.goals}>{goals.map((label) => <li key={label}>{label}</li>)}</ul>
    </div>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={run}>Open the doors <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onRules}>Check the rules first</button>
    </div>
    {footer}
  </div>;

  const done = result.steps.slice(0, shown);
  const staff = done.reduce((sum, { staffMinutes }) => sum + staffMinutes, 0);
  const spend = done.reduce((sum, { spendCents }) => sum + spendCents, 0);
  const wrong = done.filter(({ correct }) => !correct);
  const meters = [
    { icon: Users, label: "Customers", value: `${shown} / ${result.served}`, share: shown / result.served, over: false },
    { icon: PhoneCall, label: "Staff time", value: `${staff} / ${peakLimits.staffMinutes} min`, share: staff / peakLimits.staffMinutes, over: staff > peakLimits.staffMinutes },
    { icon: Coins, label: "Lookup spend", value: `${formatCents(spend)} / ${formatCents(peakLimits.spendCents)}`, share: spend / peakLimits.spendCents, over: spend > peakLimits.spendCents },
  ];
  return <div className={styles.body}>
    <div className={styles.meters} aria-live="polite">
      {meters.map(({ icon: Icon, label, value, share, over }) => <div key={label} className={styles.gauge} data-over={over || undefined}>
        <span><Icon size={14} aria-hidden="true" /> {label}</span><strong>{value}</strong>
        <span className={styles.gaugeTrack}><span style={{ width: `${Math.min(100, share * 100)}%` }} /></span>
      </div>)}
      <p className={styles.howto}>{wrong.length ? `${wrong.length} wrong ${wrong.length === 1 ? "reply" : "replies"} so far` : "No wrong replies so far"}</p>
    </div>
    {!finished && <>
      <ol className={styles.day}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.name} step={step} rules={rules} />)}</ol>
      <button className="button button-text" type="button" onClick={() => setShown(result.steps.length)}>Skip to the end of the day</button>
    </>}
    {finished && <>
      <ul className={styles.goals} data-judged>
        {result.goals.map(({ label, passed }) => <li key={label} data-passed={passed}>{passed ? <Check size={15} aria-label="Met" /> : <X size={15} aria-label="Missed" />} {label}</li>)}
      </ul>
      <SpeakerLine speaker={jo} text={result.passed
        ? "That's the rush handled inside the limits, and nobody was told their order doesn't exist. Claude keeps these rules."
        : "We didn't hold it. Open the customers below to see which rule sent each one the wrong way."} />
      {syncProblem && <p className={styles.note} role="alert">{syncProblem}</p>}
      {baseline && <p className={styles.note}>The old lookup on the same thirty customers: {baseline.staffMinutes} min of staff follow-up, {baseline.falseNotFound} told “no order found”, {baseline.served - baseline.correct} wrong replies in all.{result.spendCents > baseline.spendCents ? ` Your retries spent ${formatCents(result.spendCents - baseline.spendCents)} more on lookups.` : ""}</p>}
      {!result.passed && <ol className={styles.day}>{wrong.slice(0, 5).map((step) => <StepLine key={step.customer.name} step={step} rules={rules} />)}</ol>}
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button>
          : <>
              <button className="button button-primary" type="button" onClick={onRules}>Change the rules</button>
              <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button>
            </>}
      </div>
      {footer}
    </>}
  </div>;
}
