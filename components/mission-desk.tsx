"use client";

// Any building's mission in three stages, inside its 3D room (the shape City Dispatch set, components/dispatch-desk.tsx):
// 1. By hand: today's mission at the station (the shared daily panel, which keeps coming back as review).
// 2. Claude's rules: one choice per kind of situation, then Claude works a normal day on them.
// 3. The big day: a hard day with limits on staff time and spend. Holding it completes the mission.
// Everything building-specific comes from the pack (lib/missions/packs/*.ts).
import { readDraft } from "../lib/activity-drafts";
import { useSetupDraft } from "./use-activity-draft";
import { ArrowRight, Check, Coins, Lock, PhoneCall, RotateCcw, Users, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels, rulesComplete, replacedRules, runDay } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep, Rules } from "../lib/missions/kit";
import { heldDay, missionRulesKey, readMissionState, saveMissionState, tallyOf } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts, localDate } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { readShiftState, shiftStorageKey } from "../lib/shifts/storage";
import { subscribeToProgress } from "../lib/progress-storage";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ShiftPanel, SpeakerLine } from "./shift-panel";
import type { ShiftDesk } from "./shift-panel";
import { MissionOrientation } from "./academy/mission-orientation";
import styles from "./shift-panel.module.css";

type Stage = "hand" | "rules" | "day";

/** The daily panel's view of a pack. */
export function deskFor(pack: AnyPack): ShiftDesk<string, unknown, string> {
  return {
    id: pack.id,
    track: pack.track,
    content: pack.content,
    building: pack.building,
    routes: pack.routes,
    routesLabel: pack.copy.routesLabel,
    itemsLabel: pack.copy.itemsLabel,
    people: { brief: pack.people.brief, summary: pack.people.summary, why: pack.people.why },
    itemKey: (item) => JSON.stringify(item).slice(0, 200),
    itemLabel: (item) => { const card = pack.card(item); return [card.heading, card.quote].filter(Boolean).join(": "); },
    renderItem: (item) => {
      const card = pack.card(item);
      return <>
        <span className={styles.parcelId}>{card.heading}</span>
        {card.quote && <p className={styles.draftText}>“{card.quote}”</p>}
        {card.lines && card.lines.length > 0 && <dl>{card.lines.map(([field, value]) => <div key={field}><dt>{field}</dt><dd>{value}</dd></div>)}</dl>}
      </>;
    },
    fieldTerms: () => [...(pack.fieldTerms ?? [])],
    renderTicket: (ticket) => {
      const papers = pack.context?.(ticket) ?? [];
      return papers.length ? <ul className={styles.papers} aria-label="On the desk">
        {papers.map((paper) => <li key={paper.title + paper.text} className={styles.paper} data-signed={paper.trusted}>
          <span className={styles.paperHead}><span>{paper.title}</span>{paper.tag && <span className={styles.signed}>{paper.tag}</span>}</span>
          <span><Glossed text={paper.text} /></span>
        </li>)}
      </ul> : null;
    },
    reveal: pack.reveal ? { label: () => pack.reveal!.label, busy: pack.reveal.busy } : undefined,
    consequence(item, route) {
      const result = pack.consequence(item, route);
      const scene = result.correct ? (pack.day.handoffRoutes.includes(route) ? "handed-off" as const : "served" as const)
        : result.stake ? "told-not-found" as const : result.exposed ? "exposed" as const : "callback" as const;
      return { correct: result.correct, text: result.text, cost: result.minutes, follow: result.follow, scene,
        counts: { stake: Number(!!result.stake), exposed: Number(!!result.exposed) } };
    },
    baseline(item) {
      const result = pack.consequence(item, pack.replacedRoute(item));
      return { correct: result.correct, text: result.text, cost: result.minutes, counts: { stake: Number(!!result.stake) } };
    },
    reactions: {
      happy: ["“That's exactly what I needed.”", "“Thank you, that's clear.”", "“Great, I can work with that.”", "“Perfect.”"],
      unhappy: ["“That doesn't seem right…”", "“Wait, what?”", "“I'll have to come back.”", "“That doesn't help me.”"],
    },
    copy: {
      opening(state, number, introduces) {
        const last = completedShifts(state).at(-1);
        if (!last) return pack.copy.first;
        const base = last.callbackMinutes ? pack.copy.callbacks(number, last.callbackMinutes) : pack.copy.clean(number);
        return [base, ...introduces.map((concept) => pack.copy.unlock[concept])].filter(Boolean).join(" ");
      },
      done: pack.copy.done,
      howto: pack.copy.howto,
      person: pack.copy.person,
      meter: (minutes) => minutes ? `${minutes} min of follow-up` : "No follow-up",
      cost: (outcome) => `${outcome.cost} min of follow-up added${outcome.counts?.stake ? ` · ${pack.copy.stakeLabel.toLowerCase()}` : ""}`,
      summary: (record) => [
        [`${pack.copy.person}s sent the right way`, `${record.correct}/${record.served}`],
        [pack.copy.stakeLabel, String(record.counts?.stake ?? 0)],
        ["Follow-up owed", `${record.callbackMinutes} min`],
        ...(record.baseline ? [[`${pack.day.replacedName}, same ${pack.copy.person.toLowerCase()}s`, `${record.baseline.minutes} min of follow-up · ${record.baseline.counts.stake ?? 0} ${pack.copy.stakeLabel.toLowerCase()}`] as const] : []),
      ],
      closing: (record) => record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean,
      back: pack.copy.back,
    },
  };
}

function useMissionState(pack: AnyPack) {
  const [state, setState] = useState<MissionRulesState | null>(null);
  const [counted, setCounted] = useState(0);
  useEffect(() => {
    const read = () => {
      setState(readMissionState(pack));
      setCounted(completedShifts(readShiftState(pack.id)).length);
    };
    read();
    return subscribeToProgress((key) => { if (key === null || key === missionRulesKey(pack) || key === shiftStorageKey(pack.id)) read(); });
  }, [pack]);
  return { state, setState, counted, setCounted };
}

export function MissionDesk({ pack, onClose, onScene, progress, onHeld }: {
  pack: AnyPack;
  onClose: () => void;
  /** Drives the room: the line at the station, the follow-up bench and each outcome. */
  onScene: (scene: RoomReaction | null) => void;
  /** The mission's progress card; after a daily mission it carries the exam-question offer. */
  progress?: (bridge: ReactNode | null) => ReactNode;
  /** After the rules hold the big day. */
  onHeld?: () => void;
}) {
  const desk = useMemo(() => deskFor(pack), [pack]);
  const { state, setState, counted, setCounted } = useMissionState(pack);
  const [stage, setStage] = useState<Stage | null>(null);
  const rulesSaved = rulesComplete(pack, state?.rules);
  const open: Record<Stage, boolean> = { hand: true, rules: counted > 0, day: rulesSaved };

  useEffect(() => {
    if (stage || !state) return;
    if (!counted || readDraft("counter-" + pack.id, () => true)) setStage("hand");
    else if (!rulesSaved || readDraft("setup-" + pack.id, () => true, null)) setStage("rules");
    else setStage(heldDay(state) ? "hand" : "day");
  }, [stage, state, counted, rulesSaved]);

  const save = useCallback((next: MissionRulesState) => {
    saveMissionState(pack, next);
    setState(next);
  }, [pack, setState]);

  const tabs = <nav className={styles.stages} aria-label={`${pack.building} stages`}>
    {([
      ["hand", "By hand", "Open"],
      ["rules", "Claude's rules", "After your first mission"],
      ["day", pack.day.name, "After you save rules"],
    ] as const).map(([id, label, locked], index) => <button key={id} type="button" className={styles.stage} aria-current={stage === id ? "step" : undefined}
      disabled={!open[id]} onClick={() => setStage(id)}>
      <span className={styles.stageNumber}>{open[id] ? index + 1 : <Lock size={12} aria-label="Locked" />}</span>
      <span><strong>{label}</strong>{!open[id] && <small>{locked}</small>}</span>
    </button>)}
  </nav>;

  if (!stage || !state) return null;
  const intro = !counted && !rulesSaved ? <MissionOrientation missionId={pack.missionId} /> : null;
  if (stage === "hand") return <ShiftPanel desk={desk} onClose={onClose} onScene={onScene} tabs={tabs} intro={intro} footer={progress}
    onRecorded={(next: ShiftState<string>) => setCounted(completedShifts(next).length)} />;

  return <GlossaryScope track={pack.track}><aside className={styles.shift} aria-labelledby={`mission-stage-${pack.id}`} data-shift-panel={pack.id}>
    <header className={styles.header}>
      <div>
        <p className={styles.kicker}>{pack.building} · {stage === "rules" ? "Stage 2" : "Stage 3"}</p>
        <h2 id={`mission-stage-${pack.id}`} tabIndex={-1}>{stage === "rules" ? "Claude's rules" : pack.day.name}</h2>
      </div>
      <button className={styles.close} type="button" onClick={onClose} aria-label={`Close ${pack.building}`}><X size={18} aria-hidden="true" /></button>
    </header>
    {tabs}
    {stage === "rules"
      ? <RulesStage key="rules" pack={pack} state={state} save={save} onScene={onScene} onDay={() => setStage("day")} footer={progress?.(null)} />
      : <DayStage key="day" pack={pack} state={state} save={save} onScene={onScene} onRules={() => setStage("rules")} footer={progress?.(null)} onHeld={onHeld} />}
  </aside></GlossaryScope>;
}

/** Plays a day's people into the room one by one; `shown` is how many have been served so far. */
function useDayPlayback(result: DayResult | null, pace: number, onScene: (scene: RoomReaction | null) => void) {
  const [shown, setShown] = useState(0);
  const token = useRef(0);
  useEffect(() => {
    setShown(0);
    if (!result) return;
    token.current += 1000;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return setShown(result.steps.length);
    const timer = window.setInterval(() => setShown((count) => {
      if (count + 1 >= result.steps.length) window.clearInterval(timer);
      return Math.min(result.steps.length, count + 1);
    }), pace);
    return () => window.clearInterval(timer);
  }, [result, pace]);

  useEffect(() => {
    if (!result) return onScene({ waiting: 0, callbacks: 0, event: null, frame: true });
    const done = result.steps.slice(0, shown);
    const wrong = done.filter(({ correct }) => !correct);
    const last = done.at(-1);
    onScene({
      waiting: result.steps.length - shown, callbacks: wrong.length, benchKinds: wrong.map(({ scene }) => scene),
      stranded: done.reduce((sum, { stake }) => sum + stake, 0),
      event: last ? { token: token.current + shown, correct: last.correct, kind: last.scene } : null, frame: true,
    });
  }, [result, shown, onScene]);
  useEffect(() => () => onScene(null), [onScene]);
  return [shown, setShown] as const;
}

function StepLine({ pack, step, rules }: { pack: AnyPack; step: DayStep<unknown>; rules: Rules }) {
  const decided = step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!;
  const kind = pack.rules.kindOf(decided.item);
  const label = pack.rules.kinds.find(({ id }) => id === kind)?.label ?? kind;
  const used = pack.routes.find(({ id }) => id === rules[kind])?.label ?? rules[kind];
  const concept = pack.content.concepts.includes(kind) ? kind : null;
  const note = concept ? pack.content.conceptNotes[concept] : null;
  const speaker = concept ? pack.people.why(concept) : null;
  return <li className={styles.dayStep} data-correct={step.correct}>
    <span className={styles.dayMark} aria-label={step.correct ? "Right" : "Wrong"}>{step.correct ? <Check size={15} aria-hidden="true" /> : <PhoneCall size={15} aria-hidden="true" />}</span>
    <div>
      <strong>{step.customer.name}</strong> <span className={styles.dayLine}>“{step.customer.line}”</span>
      <p><Glossed text={step.actions.at(-1)!.text} /></p>
      {!step.correct && <details className={styles.dayWhy}>
        <summary>Your rule: {label} → {used}</summary>
        {note && speaker && <p><strong>{speaker.name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p>}
      </details>}
    </div>
  </li>;
}

function RulesStage({ pack, state, save, onScene, onDay, footer }: {
  pack: AnyPack;
  state: MissionRulesState;
  save: (next: MissionRulesState) => void;
  onScene: (scene: RoomReaction | null) => void;
  onDay: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Rules>(pack.id, state.rules);
  const [result, setResult] = useState<DayResult | null>(null);
  const [shown, setShown] = useDayPlayback(result, 1100, onScene);
  const set = pack.rules.kinds.filter(({ id }) => draft[id]).length;
  const complete = rulesComplete(pack, draft);
  const finished = !!result && shown >= result.steps.length;
  const person = pack.copy.person.toLowerCase();

  function watch() {
    if (!rulesComplete(pack, draft)) return;
    const day = runDay(pack, draft, pack.day.normal());
    const run: MissionRun = { id: `normal-${Date.now()}`, day: "normal", date: localDate(), passed: day.correct === day.served,
      ...tallyOf(day), baseline: tallyOf(runDay(pack, replacedRules(pack), pack.day.normal())) };
    save({ ...state, rules: draft, attempts: [...state.attempts, run] });
    setResult(day);
  }

  if (result && complete) {
    const missed = result.served - result.correct;
    return <div className={styles.body}>
      <p className={styles.howto} aria-live="polite">{finished ? `A normal day: ${result.correct} of ${result.served} ${person}s got the right reply.` : `Claude is working on your rules… ${shown} of ${result.served}`}</p>
      <ol className={styles.day}>{result.steps.slice(0, shown).map((step) => <StepLine key={step.customer.name} pack={pack} step={step} rules={draft} />)}</ol>
      {!finished && <button className="button button-text" type="button" onClick={() => setShown(result.steps.length)}>Show the whole day</button>}
      {finished && <>
        <SpeakerLine speaker={pack.people.setup} text={!missed
          ? `Every ${person} got the right reply. The ${pack.day.name.toLowerCase()} is when it counts.`
          : missed === 1
            ? `One ${person} got the wrong reply. Open it to see which rule sent it there, change that rule, and watch again.`
            : `${missed} ${person}s got the wrong reply. Open each one to see which rule sent it there, change those rules, and watch again.`} />
        <div className={styles.actions}>
          {!missed
            ? <button className="button button-primary" type="button" onClick={onDay}>Go to the {pack.day.name.toLowerCase()} <ArrowRight size={16} aria-hidden="true" /></button>
            : <button className="button button-primary" type="button" onClick={() => setResult(null)}>Change the rules</button>}
          {!missed && <button className="button button-text" type="button" onClick={() => setResult(null)}>Change the rules</button>}
        </div>
        {footer}
      </>}
    </div>;
  }

  return <div className={styles.body}>
    <SpeakerLine speaker={pack.people.setup} text={pack.rules.intro} />
    {pack.rules.fieldTerms?.length ? <p className={styles.fieldGuide}><span>What the fields mean:</span>{pack.rules.fieldTerms.map((field) => <span key={field}><TermLabel text={field} /></span>)}</p> : null}
    <form className={styles.rules} onSubmit={(event) => { event.preventDefault(); watch(); }}>
      {pack.rules.kinds.map(({ id, label, detail }) => <label key={id} className={styles.rule}>
        <span><strong>{label}</strong><small>{detail}</small></span>
        <select id={`rule-${pack.id}-${id}`} value={draft[id] ?? ""} onChange={(event) => setDraft({ ...draft, [id]: event.target.value || undefined })}>
          <option value="">Choose…</option>
          {pack.routes.map((route) => <option key={route.id} value={route.id}>{route.label}</option>)}
        </select>
      </label>)}
      <div className={styles.actions}>
        <button className="button button-primary" type="submit" disabled={!complete}>Save and watch a normal day <ArrowRight size={16} aria-hidden="true" /></button>
        <p className={styles.howto}>{complete ? "Claude will use these rules from now on." : `${set} of ${pack.rules.kinds.length} rules set.`}</p>
      </div>
    </form>
    {footer}
  </div>;
}

function DayStage({ pack, state, save, onScene, onRules, footer, onHeld }: {
  pack: AnyPack;
  state: MissionRulesState;
  save: (next: MissionRulesState) => void;
  onScene: (scene: RoomReaction | null) => void;
  onRules: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const rules = state.rules;
  const limits = pack.day.limits;
  const [result, setResult] = useState<DayResult | null>(null);
  const [baseline, setBaseline] = useState<DayResult | null>(null);
  const [shown, setShown] = useDayPlayback(result, 650, onScene);
  const finished = !!result && shown >= result.steps.length;
  const held = heldDay(state);
  const person = pack.copy.person.toLowerCase();

  // The day is recorded when it ends, so the city's impact counters change with the verdict, not before it.
  const pending = useRef<MissionRun | null>(null);
  useEffect(() => {
    if (!finished || !pending.current) return;
    const run = pending.current;
    save({ ...state, attempts: [...state.attempts, run] });
    pending.current = null;
    if (run.passed) onHeld?.();
  }, [finished, save, state, onHeld]);

  function run() {
    if (!rulesComplete(pack, rules)) return;
    const day = runDay(pack, rules, pack.day.big(), limits);
    const before = runDay(pack, replacedRules(pack), pack.day.big(), limits);
    pending.current = { id: `big-${Date.now()}`, day: "big", date: localDate(), passed: day.passed, ...tallyOf(day), baseline: tallyOf(before) };
    setBaseline(before);
    setResult(day);
  }

  if (!result) return <div className={styles.body}>
    <SpeakerLine speaker={pack.people.bigDay} text={pack.day.brief} />
    {held && <p className={styles.note}>Your rules held on {new Date(`${held.date}T12:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" })}. Run it again any time you change them.</p>}
    <div>
      <p className={styles.kicker}>To hold the day</p>
      <ul className={styles.goals}>{goalLabels(pack).map((label) => <li key={label}>{label}</li>)}</ul>
    </div>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={run}>Start the day <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onRules}>Check the rules first</button>
    </div>
    {footer}
  </div>;

  const done = result.steps.slice(0, shown);
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const wrong = done.filter(({ correct }) => !correct);
  const meters = [
    { icon: Users, label: `${pack.copy.person}s`, value: `${shown} / ${result.served}`, share: shown / result.served, over: false },
    { icon: PhoneCall, label: "Staff time", value: `${staff} / ${limits.staffMinutes} min`, share: staff / limits.staffMinutes, over: staff > limits.staffMinutes },
    { icon: Coins, label: "Spend", value: `${formatCents(spend)} / ${formatCents(limits.spendCents)}`, share: spend / limits.spendCents, over: spend > limits.spendCents },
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
      <ol className={styles.day}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.name} pack={pack} step={step} rules={rules} />)}</ol>
      <button className="button button-text" type="button" onClick={() => setShown(result.steps.length)}>Skip to the end of the day</button>
    </>}
    {finished && <>
      <ul className={styles.goals} data-judged>
        {result.goals.map(({ label, passed }) => <li key={label} data-passed={passed}>{passed ? <Check size={15} aria-label="Met" /> : <X size={15} aria-label="Missed" />} {label}</li>)}
      </ul>
      <SpeakerLine speaker={pack.people.bigDay} text={result.passed ? pack.day.held : pack.day.missed} />
      {baseline && <p className={styles.note}>{pack.day.replacedName} on the same {result.served} {person}s: {baseline.served - baseline.correct} wrong replies, {baseline.stake} {pack.copy.stakeLabel.toLowerCase()}, {baseline.staffMinutes} min of staff follow-up.{result.spendCents > baseline.spendCents ? ` Your rules spent ${formatCents(result.spendCents - baseline.spendCents)} more.` : ""}</p>}
      {!result.passed && <ol className={styles.day}>{wrong.slice(0, 5).map((step) => <StepLine key={step.customer.name} pack={pack} step={step} rules={rules} />)}</ol>}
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
