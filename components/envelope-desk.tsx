"use client";

// The support pilot's review table and service envelope (lib/missions/service-envelope.ts). By hand, stakeholders bring
// loose asks to the table one at a time, and the learner decides what each becomes in the service agreement: a measurable
// target, a feedback loop with an owner, a stop condition, a pushback with the trial data, or the ask as stated. The
// envelope chart in the room (lib/scene/envelope-room.ts) draws what each choice is, and the dispute desk, the customers
// and the review table show what it did. Then the learner writes the service agreement, one line per situation, and runs
// a normal week on it. The pilot month plays four weeks on the agreement beside upstairs' draft plan.
import { checkpoint, readCheckpoint, samePlan } from "./missions/hand-checkpoint";
import { useRef } from "react";
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowLeft, ArrowRight, Check, FastForward, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { arranged } from "../lib/missions/arrange";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts, nextShiftNumber } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import { serviceEnvelope as pack } from "../lib/missions/packs/service-envelope";
import type { Ask, Concept, Route } from "../lib/missions/packs/service-envelope";
import { agreementComplete, agreementLines, agreementScene, clauseOf, clauses, disputeTally, draftPlan, handScene, normalWeek, optionFor, optionsFor, parseAgreement, pilotMonth, playAgreement, weekReading } from "../lib/missions/service-envelope";
import type { Agreement, EnvelopeScene, Pick as ChartPick } from "../lib/missions/service-envelope";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import styles from "./envelope-desk.module.css";

type Stage = "table" | "agreement" | "month";
const stageNames = ["table", "agreement", "month"] as const;
const tabs: readonly (readonly [Stage, string, string])[] = [["table", "The review table", "Open"], ["agreement", "The service agreement", "After your first day"], ["month", "Pilot month", "After you write the agreement"]];
const anyPack = pack as unknown as AnyPack;
const sceneOf = (envelope: EnvelopeScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, envelope });
const firstName = (name: string) => name.split(" ")[0];
const goalText = (label: string) => label === goalLabels(anyPack)[0] ? "Every moment answered the way the agreement should" : label;
const play = (agreement: Agreement) => (customers: Parameters<typeof playAgreement>[1], limits?: { staffMinutes: number; spendCents: number }) => playAgreement(agreement, customers, limits);

/** What each ask wants, in a few words, for the question above the options (it never says what the ask should become). */
const wants: Record<Concept, readonly string[]> = {
  "base-pick": ["B on the pilot", "C on the pilot", "C on the pilot"],
  "reply-time": ["replies as fast as possible", "an average reply under 2 seconds", "only Claude's own replies timed"],
  spend: ["a monthly cost report", "just the monthly bill", "cost counted per ticket Claude touches"],
  "dispute-rule": ["no dispute closed without his team's decision", "his team to decide the forty disputes", "DeShawn's rule kept"],
  "dispute-pile": ["the held disputes closed automatically", "the held disputes closed now and audited later", "to know whose desk the held disputes land on"],
  "wrong-answers": ["to know who looks at what Claude got wrong", "reopened tickets to go somewhere", "the vendor's monthly report to be enough"],
  "bad-closure": ["three bad closures allowed before stopping", "to talk it over if a dispute slips through", "to know what happens if a dispute closes undecided"],
  "slow-week": ["the pilot kept running through busy weeks", "to watch the chart, as last time", "to know what happens if replies slow past 2 seconds"],
};
const promptFor = (ask: Ask) => `${firstName(ask.from)} wants ${wants[ask.kind][ask.variant] ?? wants[ask.kind][0]}. What does that become in the agreement?`;

export function EnvelopeDesk({ onClose, onScene, progress, onHeld }: MissionDeskProps) {
  const { state, shifts, setShifts, saveSetup } = useMissionData(anyPack);
  const agreement = useMemo(() => parseAgreement(state?.rules), [state]);
  const configured = agreementComplete(agreement);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, configured, !!heldDay(state), stageNames);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: Agreement, run?: MissionRun) => saveSetup("", next as Record<string, string>, run), [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { table: true, agreement: counted > 0, month: configured };
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="envelope-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="envelope-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the review table" label="Support pilot stages" />
    {stage === "table" && <ReviewTable shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} onAgreement={() => setStage("agreement")} />}
    {stage === "agreement" && <AgreementWriter initial={agreement} configured={configured} save={save} onScene={onScene} onMonth={() => setStage("month")} footer={progress?.(null)} />}
    {stage === "month" && configured && <PilotMonth agreement={agreement} state={state} save={save} onScene={onScene} onAgreement={() => setStage("agreement")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Shared pieces ----------------------------------------------------------------------------------------------------

function AskCard({ ask }: { ask: Ask }) {
  const card = pack.card(ask);
  const papers = pack.context?.({ items: [ask] } as never) ?? [];
  return <article className={styles.card}>
    <p className={styles.kicker}>At the table</p>
    <p className={styles.who}><strong>{ask.from}</strong> <small>{ask.role}</small></p>
    <blockquote className={styles.quote}>“{ask.says}”</blockquote>
    {ask.week && <dl className={styles.facts}>{card.lines?.filter(([field]) => field !== "Raised by").map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd>{value}</dd></div>)}</dl>}
    <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>
  </article>;
}

/** The chart at a glance, as the room draws it: plain facts about what's agreed, never a verdict. */
function ChartStrip({ scene }: { scene: EnvelopeScene }) {
  const pinned = scene.markers.find(({ pinned }) => pinned);
  const laneWord = { unset: "Nothing agreed", held: "Held for staff", share: "Some held, some close", open: "Claude closes them" }[scene.lane];
  const rows: [string, string][] = [
    ["Pilot pin", pinned ? `${pinned.id} at ${pinned.at[0].toFixed(1)} s, ${pinned.at[1].toFixed(2)}¢` : "None yet"],
    ["Box edges", scene.edges.length ? scene.edges.map(({ label }) => label.toLowerCase()).join(" · ") : "None drawn"],
    ["Stop lines", scene.stops.length ? scene.stops.map(({ label }) => label.toLowerCase()).join(" · ") : "None drawn"],
    ["Notes", scene.tags.length ? scene.tags.map((tag) => tag.toLowerCase()).join(" · ") : "None"],
    ["Cables to", scene.loops.length ? scene.loops.map(({ to, label }) => `${ownerName[to]} (${label.toLowerCase()})`).join(" · ") : "Nobody"],
    ["Dispute lane", `${laneWord}${scene.owned ? "; DeShawn's team works the desk" : ""}`],
  ];
  return <dl className={styles.chart} aria-label="The envelope chart">
    {rows.map(([field, value]) => <div key={field}><dt>{field}</dt><dd>{value}</dd></div>)}
    {(scene.disputes.pile + scene.disputes.decided + scene.disputes.closed + scene.waiting > 0 || scene.lamp) && <div className={styles.room}>
      <dt>In the room</dt>
      <dd>{[scene.disputes.pile && `${scene.disputes.pile} disputes piled on the desk`, scene.disputes.decided && `${scene.disputes.decided} decided by staff`,
        scene.disputes.closed && `${scene.disputes.closed} closed with no decision`, scene.waiting && `${scene.waiting} customers waiting`, scene.lamp && "the stop lamp is lit"].filter(Boolean).join(" · ")}</dd>
    </div>}
  </dl>;
}
const ownerName: Record<string, string> = { deshawn: "DeShawn", priya: "Priya", sponsor: "Martin", finance: "Ines", vendor: "the vendor", desk: "the dispute desk" };

function Outcome({ correct, text, kind }: { correct: boolean; text: string; kind: Concept }) {
  const teaching = pack.content.conceptNotes[kind];
  return <div className={styles.outcome} data-correct={correct} role="status">
    <p>{correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />} <span><Glossed text={text} /></span></p>
    {!correct && <p className={styles.why}><strong>{firstName(pack.people.why(kind).name)}: {teaching.title}.</strong> <Glossed text={teaching.note} /></p>}
  </div>;
}

function StepLine({ step }: { step: DayStep<Ask> }) {
  const action = step.actions[0];
  const ask = action.item as Ask;
  const note = step.correct ? null : pack.content.conceptNotes[ask.kind];
  const clause = clauseOf(ask.kind);
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{ask.week ? `Week ${ask.week} · ` : ""}{ask.from}</strong> <span className={styles.muted}>· {clause.heading}: {optionFor(clause.sample, action.route)?.label}</span>
    <p className={styles.asked}>“{step.customer.line}”</p>
    <p><Glossed text={action.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{firstName(pack.people.why(ask.kind).name)}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

function AgreementDoc({ agreement }: { agreement: Agreement }) {
  return <div className={styles.doc} aria-label="The service agreement as written so far">
    <p className={styles.docTitle}>Service agreement · Support pilot</p>
    {agreementLines(agreement).map(({ kind, heading, text }) => <div key={kind} data-empty={!text || undefined}>
      <p className={styles.docHeading}>{heading}</p>
      <p>{text ?? "…"}</p>
    </div>)}
  </div>;
}

// ---- Stage 1: the review table, by hand -------------------------------------------------------------------------------

type Chosen = { route: Route; correct: boolean; text: string };
type Settled = ChartPick & { correct: boolean; stake: boolean };

function ReviewTable({ shifts, onRecorded, onScene, progress, first, onAgreement }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onAgreement: () => void;
}) {
  const day = useHandDay<Ask>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [settled, setSettled] = useState<readonly Settled[]>([]);
  const ask = phase === "work" && day.plan ? day.plan.tickets[index]?.items[0] as Ask | undefined : undefined;
  const scene = useMemo(() => handScene(settled, ask ?? null), [settled, ask]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  const options = useMemo(() => ask ? arranged(`${ask.kind}:${ask.variant}:${ask.id}`, optionsFor(ask), (option) => option.route) : [], [ask]);
  const number = nextShiftNumber(shifts);
  const unlock = (pack.content.unlockOrder[number - 1] ?? []).map((concept) => pack.copy.unlock[concept]).find(Boolean);
  const last = completedShifts(shifts).at(-1);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && day.available);

  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const draft = readCheckpoint(pack.id);
    if (!draft || (!day.available && draft.seed === undefined)) return;
    const plan = day.start(draft.seed !== undefined, draft.seed);
    if (!samePlan(draft, plan)) return day.reset();
    const past: Settled[] = [];
    for (const [index, move] of draft.moves.entries()) {
      const ask = plan.tickets[index]?.items[0];
      const option = ask && optionsFor(ask).find(o => o.route === move.route);
      if (!option) return day.reset();
      const result = day.decide(index, ask, option.route, plan);
      past.push({ ask, route: option.route, correct: result.correct, stake: !!result.stake });
      if (index === plan.tickets.length - 1) setChosen({ route: option.route, correct: result.correct, text: result.text });
    }
    setSettled(past);
    setIndex(Math.min(past.length, plan.tickets.length - 1));
    setPhase("work");
  }, [day]);

  function start(practice: boolean) {
    day.start(practice);
    setIndex(0); setChosen(null); setSettled([]); setPhase("work");
  }

  function choose(route: Route) {
    if (!ask || chosen) return;
    const result = day.decide(index, ask, route);
    setChosen({ route, correct: result.correct, text: result.text });
    if (day.plan) checkpoint(pack.id, day.plan, [...settled, { route }].map(m => ({ route: m.route, hinted: false })), day.practiceSeed.current);
    setSettled((current) => [...current, { ask, route, correct: result.correct, stake: !!result.stake }]);
  }

  function next() {
    if (!day.plan) return;
    if (index + 1 < day.plan.tickets.length) { setIndex(index + 1); setChosen(null); return; }
    day.finish();
    setPhase("done");
  }

  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => { if (!day.plan) start(!day.available); }} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker styles={styles} person={pack.people.brief} text={!day.available ? practiceDayLine("That's today's asks heard.")
        : first ? pack.copy.first : unlock ?? (last?.callbackMinutes ? pack.copy.callbacks(number, last.callbackMinutes) : pack.copy.clean(number))} />
      <div className={styles.actions}>
        {day.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the review table <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase === "work" && day.plan && ask && <div className={styles.work}>
      <ol className={styles.docket} aria-label="Today's asks">
        {day.plan.tickets.map((ticket, position) => <li key={ticket.id} data-at={position === index || undefined} data-done={position < index || (position === index && !!chosen) || undefined}>
          <span>{position + 1}</span>{firstName(ticket.customer)}
        </li>)}
      </ol>
      <AskCard ask={ask} />
      <ActionPrompt>{promptFor(ask)}</ActionPrompt>
      <fieldset className={styles.options} disabled={!!chosen} aria-label={pack.copy.routesLabel}>
        {options.map((option) => <button key={option.route} type="button" className={styles.option} aria-pressed={chosen?.route === option.route}
          data-result={chosen?.route === option.route ? String(chosen.correct) : undefined} onClick={() => choose(option.route)}>
          <strong>{option.label}</strong><small>{option.detail}</small>
        </button>)}
      </fieldset>
      {chosen && <Outcome correct={chosen.correct} text={chosen.text} kind={ask.kind} />}
      {chosen && <div className={styles.actions}>
        <button className="button button-primary" type="button" onClick={next}>{index + 1 < day.plan.tickets.length ? <>Bring the next ask <ArrowRight size={16} aria-hidden="true" /></> : <>Close the review table <Check size={16} aria-hidden="true" /></>}</button>
      </div>}
      {settled.length > 0 && <ChartStrip scene={scene} />}
    </div>}

    {phase === "done" && day.plan && day.record && day.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Asks that held</dt><dd>{day.record.correct}/{day.record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{day.record.counts?.stake ?? 0}</dd></div>
        <div><dt>Follow-up owed</dt><dd>{day.record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker styles={styles} person={pack.people.summary} text={day.record.callbackMinutes || day.record.counts?.stake ? pack.copy.closingSome(day.record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={day.plan} shifts={day.saved} record={day.record} onDone={day.afterQuestions} noun="today's asks" />)}
      <div className={styles.actions}>
        {day.firstCounted && <button className="button button-primary" type="button" onClick={onAgreement}>Write the service agreement <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { day.reset(); setPhase("brief"); setSettled([]); setChosen(null); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

// ---- Stage 2: the service agreement -----------------------------------------------------------------------------------

function AgreementWriter({ initial, configured, save, onScene, onMonth, footer }: {
  initial: Agreement;
  configured: boolean;
  save: (next: Agreement, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onMonth: () => void;
  footer?: ReactNode;
}) {
  // Opens on what you've written before, or blank: never on a finished agreement you didn't write.
  const [draft, setDraft] = useSetupDraft<Agreement>(pack.id, initial);
  const [at, setAt] = useState(() => Math.max(0, clauses.findIndex(({ kind }) => !initial[kind])));
  const [steps, setSteps] = useState<readonly DayStep<Ask>[] | null>(null);
  const playback = usePlayback(steps, 1000);
  const scene = useMemo(() => agreementScene(draft, steps ? playback.done : null, false), [draft, steps, playback.done]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  const clause = clauses[Math.min(at, clauses.length - 1)];
  const options = useMemo(() => arranged(`clause:${clause.kind}`, optionsFor(clause.sample), (option) => option.route), [clause]);
  const complete = agreementComplete(draft);
  const briefing = useBriefing("setup", !configured);
  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
  </>;
  function run() {
    const { result, run: saved } = workDay<Ask>(anyPack, "normal", normalWeek(), play(draft));
    save(draft, saved);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];

  if (steps) return <div className={styles.body}>
    {guideCard}
    <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal week: ${steps.length - wrong.length} of ${steps.length} situations handled the way the agreement should.` : `A normal week runs on the agreement… ${playback.shown} of ${steps.length}`}</p>
    <ol className={styles.steps}>{(playback.finished ? wrong : playback.done.slice(-3).reverse()).map((step) => <StepLine key={(step.customer.item as Ask).id} step={step} />)}</ol>
    {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole week</button>}
    {playback.finished && <>
      <ChartStrip scene={scene} />
      <Speaker styles={styles} person={pack.people.setup} text={wrong.length
        ? `${wrong.length === 1 ? "One situation" : `${wrong.length} situations`} went wrong. Each names its line in the agreement. Change those lines and run the week again.`
        : "Every situation was handled. The pilot month is when it counts: four weeks, forty disputes, and every ask coming back."} />
      <div className={styles.actions}>
        {wrong.length
          ? <button className="button button-primary" type="button" onClick={() => { const firstWrong = clauses.findIndex(({ kind }) => wrong.some((step) => (step.customer.item as Ask).kind === kind)); setSteps(null); setAt(Math.max(0, firstWrong)); }}>Change the agreement</button>
          : <button className="button button-primary" type="button" onClick={onMonth}>Go to the pilot month <ArrowRight size={16} aria-hidden="true" /></button>}
        {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the agreement</button>}
      </div>
      {footer}
    </>}
  </div>;

  return <div className={styles.body}>
    {guideCard}
    <ol className={styles.clauseTabs} aria-label="Situations in the agreement">
      {clauses.map(({ kind, heading }, position) => <li key={kind}>
        <button type="button" aria-current={position === at ? "step" : undefined} data-written={!!draft[kind] || undefined} onClick={() => setAt(position)}>{heading}</button>
      </li>)}
    </ol>
    <ActionPrompt>For each situation, pick what the agreement says. Situation {at + 1} of {clauses.length}, {clause.heading}: {clause.question.charAt(0).toLowerCase() + clause.question.slice(1)}</ActionPrompt>
    <fieldset className={styles.clause}>
      <legend><span className={styles.kicker}>{clause.heading}</span></legend>
      {options.map((option) => <label key={option.route} data-picked={draft[clause.kind] === option.route || undefined}>
        <input type="radio" name={`clause-${clause.kind}`} value={option.route} checked={draft[clause.kind] === option.route} onChange={() => setDraft({ ...draft, [clause.kind]: option.route })} />
        <span><strong>{option.label}</strong><small>{option.detail}</small></span>
      </label>)}
    </fieldset>
    <div className={styles.pager}>
      <button className="button button-text" type="button" disabled={at === 0} onClick={() => setAt(at - 1)}><ArrowLeft size={15} aria-hidden="true" /> Previous situation</button>
      {at < clauses.length - 1 && <button className="button button-outline" type="button" disabled={!draft[clause.kind]} onClick={() => setAt(at + 1)}>Next situation <ArrowRight size={15} aria-hidden="true" /></button>}
    </div>
    <AgreementDoc agreement={draft} />
    <div className={styles.actions}>
      <button className="button button-primary" type="button" disabled={!complete} onClick={run}>Run a normal week <ArrowRight size={16} aria-hidden="true" /></button>
      {!complete && <p className={styles.muted}>{clauses.filter(({ kind }) => !draft[kind]).length} situations still to write.</p>}
    </div>
    {footer}
  </div>;
}

// ---- Stage 3: the pilot month -----------------------------------------------------------------------------------------

function PilotMonth({ agreement, state, save, onScene, onAgreement, footer, onHeld }: {
  agreement: Agreement;
  state: MissionRulesState;
  save: (next: Agreement, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onAgreement: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<Ask> | null>(null);
  const [before, setBefore] = useState<DayResult<Ask> | null>(null);
  const playback = usePlayback(result?.steps ?? null, 650);
  const pending = useBigDayRecord(playback.finished, useCallback((run: MissionRun) => save(agreement, run), [save, agreement]), onHeld);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const limits = pack.day.limits;
  const done = playback.done;
  const scene = useMemo(() => agreementScene(agreement, result ? done : null, !!result), [agreement, result, done]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);

  function start() {
    const day = workDay<Ask>(anyPack, "big", pilotMonth(), play(agreement));
    pending.current = day.run;
    setBefore(day.old); setResult(day.result);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker styles={styles} person={pack.people.bigDay} text={pack.day.brief} />
    {held && <p className={styles.note}>Your agreement held the pilot month on {heldOn(held.date)}. Run it again any time you change the agreement.</p>}
    <AgreementDoc agreement={agreement} />
    <p className={styles.kicker}>To hold the month</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goalText(goal)}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open the pilot month <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onAgreement}>Check the agreement first</button>
    </div>
    {footer}
  </div>;

  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const closed = done.reduce((sum, step) => sum + step.stake, 0);
  const week = (done.at(-1)?.customer.item as Ask | undefined)?.week ?? 1;
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Moments · week {week}</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Staff time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={closed > 0 || undefined}><dt>{pack.copy.stakeLabel}</dt><dd>{closed}</dd></div>
    </dl>
    <Weeks agreement={agreement} reached={week} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={(step.customer.item as Ask).id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to month end</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals.map((goal) => ({ ...goal, label: goalText(goal.label) }))} styles={styles} />
      <Speaker styles={styles} person={pack.people.bigDay} text={result.passed ? pack.day.held : pack.day.missed} />
      {before && <Compare result={result} before={before} agreement={agreement} />}
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={(step.customer.item as Ask).id} step={step} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the month again</button>
          : <><button className="button button-primary" type="button" onClick={onAgreement}>Change the agreement</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the month again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}

/** The pinned candidate's reading each week as the month reaches it. */
function Weeks({ agreement, reached }: { agreement: Agreement; reached: number }) {
  return <ol className={styles.weeks} aria-label="The pilot's weeks">
    {[1, 2, 3, 4].map((week) => {
      const reading = week <= reached ? weekReading(agreement, week) : null;
      return <li key={week} data-reached={week <= reached || undefined} data-breach={reading?.breach || undefined}>
        <strong>Week {week}</strong>
        <small>{reading ? `${reading.id} · ${reading.at[0].toFixed(1)} s · ${reading.at[1].toFixed(2)}¢` : week <= reached ? "No pilot pinned" : "—"}</small>
      </li>;
    })}
  </ol>;
}

function Compare({ result, before, agreement }: { result: DayResult<Ask>; before: DayResult<Ask>; agreement: Agreement }) {
  const settled = (day: DayResult<Ask>) => disputeTally(day.steps.map((step) => ({ kind: (step.customer.item as Ask).kind, correct: step.correct, stake: step.stake > 0 })));
  const end = (rules: Agreement) => { const reading = weekReading(rules, 4); return reading ? `${reading.id} at ${reading.at[0].toFixed(1)} s, ${reading.at[1].toFixed(2)}¢` : "No candidate pinned"; };
  const mine = settled(result), theirs = settled(before);
  return <table className={styles.compare}>
    <caption>The same month, side by side</caption>
    <thead><tr><th scope="col" /><th scope="col">Your agreement</th><th scope="col">{pack.day.replacedName}</th></tr></thead>
    <tbody>
      <tr><th scope="row">Moments handled right</th><td>{result.correct} / {result.served}</td><td>{before.correct} / {before.served}</td></tr>
      <tr><th scope="row">{pack.copy.stakeLabel}</th><td>{result.stake}</td><td>{before.stake}</td></tr>
      <tr><th scope="row">Customers left waiting</th><td>{mine.waiting}</td><td>{theirs.waiting}</td></tr>
      <tr><th scope="row">Follow-up minutes</th><td>{result.staffMinutes}</td><td>{before.staffMinutes}</td></tr>
      <tr><th scope="row">Pilot in week 4</th><td>{end(agreement)}</td><td>{end(draftPlan)}</td></tr>
    </tbody>
  </table>;
}
