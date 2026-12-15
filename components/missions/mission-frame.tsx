"use client";

// What every building mission's desk shares, so each desk only builds what makes its mechanic its own: the mission's
// saved state, the stage tabs, the by-hand day's record (planShift → decisions → recordShift), the optional exam-style
// questions, a day's playback, and the normal and big days Claude works on the learner's setup. The CCAR-F desks
// written before this kit (tool crib, evidence wall, file shelf, lanes, pipeline) keep their own copies of these.
import { scoreWork, type assess } from "../../lib/missions/case-work";
import { readProof, saveProof } from "../../lib/shifts/proof-draft";
import { useDeskId } from "../use-activity-draft";
import { clearDraft, readDraft } from "../../lib/activity-drafts";
import { readCheckpoint } from "./hand-checkpoint";
import { Check, Lock, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { replacedRules, runDay } from "../../lib/missions/kit";
import type { AnyPack, DayCustomer, DayResult, DayStep, Outcome, Speaker as Person } from "../../lib/missions/kit";
import { missionRulesKey, readMissionState, saveMissionState, tallyOf } from "../../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../../lib/missions/storage";
import { chooseLine, completedShifts, isMultiResponse, localDate, nextShiftNumber, planShift, proofFor, proofKeys, proofReady, proofRight, recordShift, shiftAvailableToday } from "../../lib/shifts/engine";
import type { Decision, ProofQuestion, ShiftContent, ShiftPlan, ShiftState } from "../../lib/shifts/engine";
import { readShiftState, saveShiftState, shiftStorageKey } from "../../lib/shifts/storage";
import { readProgressItem, subscribeToProgress, writeProgressItem } from "../../lib/progress-storage";
import { IllustratedPortrait } from "../illustrated-portrait";
import { ProofChoices, renderCode } from "../shift-panel";
import kit from "./mission-frame.module.css";

export type ShiftRecord = ShiftState<string>["shifts"][number];

/** The mission's saved rules and runs, its shift record, and (optionally) its own saved setup under `setupKey`. */
export function useMissionData(pack: AnyPack, setupKey?: string) {
  const [state, setState] = useState<MissionRulesState | null>(null);
  const [shifts, setShifts] = useState<ShiftState<string> | null>(null);
  const [setup, setSetup] = useState<string | null>(null);
  useEffect(() => {
    const read = () => {
      setState(readMissionState(pack));
      setShifts(readShiftState(pack.id));
      if (setupKey) setSetup(readProgressItem(setupKey));
    };
    read();
    return subscribeToProgress((key) => { if (key === null || key === missionRulesKey(pack) || key === shiftStorageKey(pack.id) || key === setupKey) read(); });
  }, [pack, setupKey]);
  const save = useCallback((next: MissionRulesState) => { saveMissionState(pack, next); setState(next); }, [pack]);
  /** Save the learner's own setup (when the mechanic has one) and the per-kind rules it amounts to, with a run. */
  const saveSetup = useCallback((raw: string, rules: Record<string, string>, run?: MissionRun) => {
    if (setupKey) { writeProgressItem(setupKey, raw); setSetup(raw); }
    const current = readMissionState(pack);
    const updated = { ...current, rules, attempts: run ? [...current.attempts, run] : current.attempts };
    saveMissionState(pack, updated);
    setState(updated);
  }, [pack, setupKey]);
  return { state, setState, save, shifts, setShifts, setup, saveSetup };
}

/** Which stage opens first: today's work until a day counts, then the setup until it's saved, then the big day until it holds. */
export function useStage<S extends string>(ready: boolean, counted: number, configured: boolean, held: boolean, [first, second, third]: readonly [S, S, S]) {
  const desk = useDeskId();
  const [stage, setStage] = useState<S | null>(null);
  useEffect(() => {
    if (stage || !ready) return;
    const setup = desk && readDraft("setup-" + desk, () => true, null);
    if (desk && readCheckpoint(desk)) setStage(first);
    else if (setup && (counted || configured)) setStage(second);
    else setStage(!counted ? first : !configured ? second : !held ? third : first);
  }, [stage, ready, counted, configured, held, first, second, third, desk]);
  return [stage, setStage] as const;
}

type Styles = Readonly<Record<string, string>>;

/**
 * The desk's header: where you are, the three stages (locked until earned) and the close button. It is the same on every
 * desk (the kit's own styles, not the desk's theme), so where you are and how to leave always look the same. `styles`
 * stays in the signature for the desks that pass it.
 */
export function MissionHeader<S extends string>({ place, title, titleId, tabs, stage, open, onStage, onClose, closeLabel, label }: {
  styles?: Styles;
  place: string;
  title: string;
  titleId: string;
  tabs: readonly (readonly [S, string, string, ...unknown[]])[];
  stage: S;
  open: Readonly<Record<S, boolean>>;
  onStage: (stage: S) => void;
  onClose: () => void;
  closeLabel: string;
  label: string;
}) {
  return <header className={kit.head}>
    <div className={kit.title}><p>{place}</p><h2 id={titleId} tabIndex={-1}>{title}</h2></div>
    <button type="button" className={kit.close} onClick={onClose} aria-label={closeLabel}><X size={20} aria-hidden="true" /></button>
    <nav className={kit.stages} aria-label={label}>
      {tabs.map(([id, name, locked], index) => <button key={id} type="button" aria-current={stage === id ? "step" : undefined} disabled={!open[id]} onClick={() => onStage(id)}>
        <span className={kit.stageMark}>{open[id] ? index + 1 : <Lock size={11} aria-label="Locked" />}</span><span>{name}{!open[id] && <small>{locked}</small>}</span>
      </button>)}
    </nav>
  </header>;
}

/** Someone in the room talking: the same bubble on every desk. */
export function Speaker({ person, text }: { person: Person; text: string; styles?: Styles }) {
  return <div className={kit.speaker}>
    <IllustratedPortrait id={person.portrait} name={person.name} className={kit.portrait} />
    <p><strong>{person.name}</strong> <small>{person.role}</small><br />{text}</p>
  </div>;
}

/**
 * Today's work by hand. `start` plans the day; `decide` judges one decision on one ticket (the first decision on a ticket
 * also records what the replaced system would have done, for city impact); `finish` records the day once every ticket is
 * done. A day that can't count (already done today, or a practice day) is recorded as practice.
 */
export function useHandDay<I>(pack: AnyPack, shifts: ShiftState<string>, onRecorded: (state: ShiftState<string>) => void) {
  const content = pack.content as unknown as ShiftContent<string, I>;
  const [plan, setPlan] = useState<ShiftPlan<string, I> | null>(null);
  const [practice, setPractice] = useState(false);
  const [record, setRecord] = useState<ShiftRecord | null>(null);
  const [saved, setSaved] = useState<ShiftState<string> | null>(null);
  const decisions = useRef<Decision[]>([]);
  const decided = useRef(new Set<string>());
  const available = shiftAvailableToday(shifts);
  const number = nextShiftNumber(shifts);

  const practiceSeed = useRef<number | undefined>(undefined);
  const start = useCallback((asPractice: boolean, seed = Date.now() % 100_000) => {
    practiceSeed.current = asPractice ? seed : undefined;
    const next = planShift(content, shifts, asPractice ? Math.max(content.unlockOrder.length, number) : number, asPractice ? seed : number) as ShiftPlan<string, I>;
    decisions.current = []; decided.current = new Set();
    setPlan(next); setPractice(asPractice); setRecord(null); setSaved(null);
    return next;
  }, [content, shifts, number]);

  const decide = useCallback((ticketIndex: number, item: I, route: string, active = plan, work?: ReturnType<typeof assess>): Outcome<I> => {
    if (!active) throw new Error("No day planned");
    const ticket = active.tickets[ticketIndex];
    const result = scoreWork(pack.consequence(item, route) as Outcome<I>, work);
    const first = !decided.current.has(ticket.id);
    decided.current.add(ticket.id);
    const firstItem = ticket.items[0];
    const before = first ? pack.consequence(firstItem, pack.replacedRoute(firstItem)) as Outcome<I> : null;
    decisions.current.push({ ticketId: ticket.id, correct: result.correct, cost: result.minutes, counts: { stake: Number(!!result.stake), exposed: Number(!!result.exposed) },
      ...(before && { baseline: { cost: before.minutes, counts: { stake: Number(!!before.stake), exposed: Number(!!before.exposed) } } }) });
    return result;
  }, [pack, plan]);

  const finish = useCallback(() => {
    if (!plan) return null;
    const latest = readShiftState<string>(pack.id);
    const counted = !practice && shiftAvailableToday(latest);
    const next = recordShift(latest, plan, decisions.current, {}, localDate(), !counted);
    if (saveShiftState(pack.id, next)) {
      clearDraft("hand-" + pack.id);
      clearDraft("pending-" + pack.id);
      clearDraft("papers-" + pack.id);
    }
    if (!counted) setPractice(true);
    const made = next.shifts.at(-1)!;
    setRecord(made); setSaved(next); onRecorded(next);
    return made;
  }, [pack, plan, practice, onRecorded]);

  const afterQuestions = useCallback((next: ShiftState<string>) => {
    setSaved(next);
    setRecord((current) => current ? next.shifts.find(({ id }) => id === current.id) ?? current : current);
    onRecorded(next);
  }, [onRecorded]);

  /** The first counted day, the one that unlocks the setup stage. */
  const firstCounted = !!saved && !practice && completedShifts(saved).length <= 1;
  return { plan, practice, practiceSeed, record, saved, available, start, decide, finish, afterQuestions, firstCounted, reset: () => { setPlan(null); setRecord(null); setSaved(null); } };
}

/** Whether the day still has exam-style questions to answer (none answered yet, and some to ask). */
export function examQuestionsOpen<I>(pack: AnyPack, plan: ShiftPlan<string, I>, shifts: ShiftState<string>, record: ShiftRecord) {
  if (Object.keys(record.proof).length) return false;
  return proofFor(pack.content as unknown as ShiftContent<string, I>, shifts, plan, record.missed).length > 0;
}

/** The optional exam-style questions on today's work. It sits inside the progress card, so it has its own light styles. */
// Reopen the questions even if finishing the shift unlocked a different stage.
export function ResumeQuestions({ pack, children }: { pack: AnyPack; children: ReactNode }) {
  const [shifts] = useState(() => readShiftState<string>(pack.id));
  const [resume, setResume] = useState(() => readProof(pack.id, shifts, pack.content.proofQuestions));
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (resume) dialog.current?.showModal(); }, [resume]);
  if (!resume) return children;
  return <dialog ref={dialog} className="game-dialog" aria-label="Resume exam-style questions" onClose={() => setResume(undefined)}>
    <div className="dialog-body">
      <h2>Continue your questions</h2>
      <ExamOffer pack={pack} shifts={shifts} record={resume.record} noun="today’s work" autoOpen onDone={() => dialog.current?.close()} />
      <button className="button button-text" onClick={() => dialog.current?.close()}>Back to the desk</button>
    </div>
  </dialog>;
}

export function ExamOffer<I>({ pack, plan, shifts, record, onDone, noun, autoOpen = false }: {
  pack: AnyPack;
  plan?: ShiftPlan<string, I>;
  shifts: ShiftState<string>;
  record: ShiftRecord;
  onDone: (state: ShiftState<string>) => void;
  /** What today's work was, for the offer: "today's requests". */
  noun: string;
  /** The questions are the day's last step (they open straight away, and count toward the mission's exam skills). */
  autoOpen?: boolean;
}) {
  const content = pack.content as unknown as ShiftContent<string, I>;
  const [resume] = useState(() => {
    const draft = readProof(pack.id, shifts, content.proofQuestions);
    return draft?.record.id === record.id ? draft : undefined;
  });
  const questions = useMemo(() => resume?.questions ?? (plan ? proofFor(content, shifts, plan, record.missed) : []), [content, plan, shifts, record, resume]);
  const [open, setOpen] = useState(autoOpen);
  const [index, setIndex] = useState(resume?.index ?? 0);
  const [picks, setPicks] = useState<string[]>(resume?.picks ?? []);
  const [checked, setChecked] = useState(resume?.checked ?? false);
  const [results, setResults] = useState<Record<string, boolean>>(resume?.results ?? {});
  // What was asked and picked in this sitting, so the answered questions can be read back afterwards.
  const [asked, setAsked] = useState<readonly { question: ProofQuestion<string>; picks: readonly string[] }[]>(() =>
    resume ? [...resume.prior, ...(resume.checked ? [resume.picks] : [])].map((picks, i) => ({ question: questions[i], picks })) : []);
  const prior = asked.map(a => [...a.picks]);
  const box = useRef<HTMLFieldSetElement>(null);
  // In a box that scrolls, keep the button you need next in view: after a pick (Check) and after checking (Next, Done).
  useEffect(() => {
    if (!picks.length) return;
    const frame = requestAnimationFrame(() => box.current?.querySelector<HTMLElement>(":scope > .button")?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    return () => cancelAnimationFrame(frame);
  }, [picks, checked]);
  // A new question starts at its prompt, not wherever the last one left the box.
  useEffect(() => { if (index) box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [index]);
  const answered = Object.values(record.proof);
  if (answered.length) return <div className={kit.answeredBox}>
    <p className={kit.answered}>Exam questions: <strong>{answered.filter(Boolean).length} of {answered.length} right</strong>. Each one right counts toward its skill.</p>
    {/* Read them back on request (each was explained when checked): your answer, the right one and why. */}
    {asked.map(({ question: item, picks: chosen }, at) => {
      const option = (key: string) => item.options.find(([value]) => value === key);
      const right = proofRight(item, chosen);
      const multi = isMultiResponse(item);
      const keys = proofKeys(item);
      // One answer reads as a line; a "Choose two." item lists each pick with its rationale.
      const answers = (list: readonly string[], why: boolean) => list.length === 1
        ? <>{renderCode(option(list[0])?.[1] ?? "")}{why && <> <span>{renderCode(option(list[0])?.[2] ?? "")}</span></>}</>
        : <ul className={kit.reviewedList}>{list.map((key) => <li key={key}>{renderCode(option(key)?.[1] ?? "")}{why && <> <span>{renderCode(option(key)?.[2] ?? "")}</span></>}</li>)}</ul>;
      return <details key={item.id} className={kit.reviewed} data-right={right}>
        <summary>{right ? <Check size={14} aria-label="Right" /> : <X size={14} aria-label="Missed" />}Question {at + 1}<small>{right ? "right" : "missed"}</small></summary>
        <p>{renderCode(item.prompt)}{multi && <> {chooseLine(item)}</>}</p>
        {!right && <div className={kit.reviewedPart}><strong>{multi ? "You picked:" : "You answered:"}</strong> {answers(chosen, true)}</div>}
        <div className={kit.reviewedPart}><strong>{right ? multi ? "Your answers:" : "Your answer:" : multi ? "The answers:" : "The answer:"}</strong> {answers(keys, false)}</div>
        <p className={kit.muted}>{renderCode(item.explanation)}</p>
      </details>;
    })}
  </div>;
  if (!questions.length) return null;
  if (!open) return <div className={kit.offer}><span><strong>{questions.length} exam-style questions on {noun}</strong><small>Optional, not scored. Your scored check is the practice questions in Progress.</small></span>
    <button className="button button-outline" type="button" onClick={() => setOpen(true)}>Try them</button></div>;
  const question = questions[index];
  return <fieldset ref={box} className={kit.question}>
    <legend>{questions.length > 1 && <span className={kit.questionCount}>Question {index + 1} of {questions.length}</span>}<span>{renderCode(question.prompt)}{chooseLine(question) && <span className={kit.choose}> {chooseLine(question)}</span>}</span></legend>
    <ProofChoices question={question} picks={picks} checked={checked} name={`${pack.id}-question`} onPicks={next => { setPicks(next); saveProof(pack.id, record.id, questions, prior, next, false); }} />
    {checked && <p className={kit.verdict} data-right={proofRight(question, picks) || undefined}>{proofRight(question, picks) ? "Right."
      : isMultiResponse(question) ? "Not quite: the options marked “✓ Answer” are the answers. It counts only with all of them." : "Not quite: the option marked “✓ Answer” is the answer."}</p>}
    {checked && <p className={kit.muted}>{renderCode(question.explanation)}</p>}
    {checked
      ? <button className="button button-primary" type="button" onClick={() => {
          if (index + 1 < questions.length) { saveProof(pack.id, record.id, questions, prior, [], false); setIndex(index + 1); setPicks([]); setChecked(false); return; }
          const latest = readShiftState<string>(pack.id);
          const next = { ...latest, shifts: latest.shifts.map((entry) => entry.id === record.id ? { ...entry, proof: { ...entry.proof, ...results } } : entry) };
          if (saveShiftState(pack.id, next)) clearDraft("proof-" + pack.id);
          // Back to the top of the box, where the day's result and the next step are.
          box.current?.closest("[data-day-end]")?.scrollTo({ top: 0, behavior: "smooth" });
          onDone(next);
        }}>{index + 1 < questions.length ? "Next question" : "Done"}</button>
      : <button className="button button-primary" type="button" disabled={!proofReady(question, picks)} onClick={() => { saveProof(pack.id, record.id, questions, prior, picks, true); setResults({ ...results, [question.id]: proofRight(question, picks) }); setAsked([...asked, { question, picks }]); setChecked(true); }}>Check</button>}
  </fieldset>;
}

/** A day played back one step per `pace` ms (all at once under reduced motion). */
export function usePlayback<I>(steps: readonly DayStep<I>[] | null, pace: number) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
    if (!steps) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setShown(steps.length); return; }
    const timer = window.setInterval(() => setShown((count) => { if (count + 1 >= steps.length) window.clearInterval(timer); return Math.min(steps.length, count + 1); }), pace);
    return () => window.clearInterval(timer);
  }, [steps, pace]);
  const done = useMemo(() => steps?.slice(0, shown) ?? [], [steps, shown]);
  return { shown, done, finished: !!steps && shown >= steps.length, skip: () => { if (steps) setShown(steps.length); } };
}

/** How a setup (or the replaced system) works a day: the people in order, under the big day's limits when given. */
export type DayPlay<I> = (customers: readonly DayCustomer<I>[], limits?: { staffMinutes: number; spendCents: number }) => DayResult<I>;

/**
 * A day Claude works on the learner's setup, beside the replaced system on the same people, as a run to save. The replaced
 * system plays by the pack's replaced rules (one route per kind) unless the desk passes `oldPlay`: its own play of the old
 * system, for one that didn't work by kind (supplier-ledger's old importer always writes a number, whatever the invoice
 * says). The saved run's baseline, and so the city's impact, comes from the same play.
 */
export function workDay<I>(pack: AnyPack, day: "normal" | "big", customers: readonly DayCustomer<I>[], play: DayPlay<I>, oldPlay?: DayPlay<I>) {
  const limits = day === "big" ? pack.day.limits : undefined;
  const result = play(customers, limits);
  const old = oldPlay ? oldPlay(customers, limits) : runDay(pack, replacedRules(pack), customers, limits) as DayResult<I>;
  const passed = day === "big" ? result.passed : result.correct === result.served;
  const run: MissionRun = { id: `${day}-${Date.now()}`, day, date: localDate(), passed, ...tallyOf(result), baseline: tallyOf(old) };
  return { result, old, run };
}
/** The usual way a pack's rules work a day (for mechanics whose setup is the per-kind rules themselves). */
export const byRules = <I,>(pack: AnyPack, rules: Record<string, string>): DayPlay<I> =>
  (customers, limits) => runDay(pack, rules, customers, limits) as DayResult<I>;

/** Save a big day's run once its playback finishes, and tell the city when it held. */
export function useBigDayRecord(finished: boolean, record: (run: MissionRun) => void, onHeld?: () => void) {
  const pending = useRef<MissionRun | null>(null);
  useEffect(() => {
    if (!finished || !pending.current) return;
    const run = pending.current;
    pending.current = null;
    record(run);
    if (run.passed) onHeld?.();
  }, [finished, record, onHeld]);
  return pending;
}

export const heldOn = (date: string) => new Date(`${date}T12:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" });

/** The goal lines after a big day, met or missed. */
export function Goals({ goals, styles }: { goals: readonly { label: string; passed: boolean }[]; styles: Styles }) {
  return <ul className={styles.goals} data-judged>{goals.map(({ label, passed }) => <li key={label} data-passed={passed}>{passed ? "✓" : "✕"} {label}</li>)}</ul>;
}

export type { ReactNode };
