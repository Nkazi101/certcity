// Focused bench: a lab played one exam objective at a time, over the lab's real files (lib/labs/focus.ts).
// It opens already run, so the first thing on screen is what broke. Each step shows its own checks, the facts it needs
// and only the part of a file it is about; the learner fixes that, runs, sees what changed, and moves on. Drafts, hints,
// the transfer scenario and the saved outcome use the lab's own record, so city credit is unchanged.
import { ArrowRight, BookOpen, Check, CircleAlert, Lightbulb, Play, RotateCcw, Sparkles, Wrench } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { TrackId } from "../../lib/claude/blueprints";
import { lessonHref, lessonObjectiveFor } from "../../lib/claude/lessons/paths";
import type { Mission } from "../../lib/claude/missions";
import { emptyMastery, saveLabDraft, saveLabMastery, saveLabOutcome, startLabCycle } from "../../lib/claude/pathway";
import type { CaseMastery, HintRung, LabFileSet, MissionRecord } from "../../lib/claude/pathway";
import { currentStep, inSlices, lineInSlice, sliceLabel, sliceText, splice, stepChecks, stepEvidence, stepFacts, stepTrace, transferFiles } from "../../lib/labs/focus";
import { orientationFor } from "../../lib/claude/orientations";
import type { FocusPlan, FocusSlice } from "../../lib/labs/focus";
import { failedChecks, pickVariant, runLab, starterFiles } from "../../lib/labs/run";
import type { AnyLabMission, Check as LabCheck, FixtureSet, LabRun, TraceEvent, TraceSource } from "../../lib/labs/types";
import { progressScope } from "../../lib/progress-storage";
import { Glossed, GlossaryScope, LessonPeekLink } from "../glossary/peek";
import { MissionOrientation } from "./mission-orientation";
import { CodeEditor } from "./lab-bench";
import styles from "./focused-bench.module.css";

const who: Record<TraceEvent["actor"], string> = {
  "learner-artifact": "Your files", model: "Claude", tool: "Tool", hook: "Hook", service: "Service", person: "Person",
};
const sliceKey = (slice: FocusSlice) => slice.artifact + (slice.pointer ?? "");

type Stage = FixtureSet | "done";
type Shown = { run: LabRun; set: FixtureSet; mine: boolean };

/** The last thing the run produced that a person sees: Claude's reply, the posted output, the routed ticket. */
function outcomeOf(trace: readonly TraceEvent[]) {
  return [...trace].reverse().find(({ actor, kind, tone }) => tone !== "bad" && (kind === "response" || kind === "output") && actor !== "learner-artifact");
}

function Trace({ events, files, slices, onJump }: { events: readonly TraceEvent[]; files: LabFileSet; slices: readonly FocusSlice[]; onJump: (slice: FocusSlice, line: number) => void }) {
  return <ol className={styles.trace}>
    {events.map((event) => {
      const slice = event.tone && event.source ? slices.find((entry) => inSlices(event.source, [entry])) : undefined;
      const line = slice && event.source ? lineInSlice(files, slice, event.source as TraceSource) : undefined;
      return <li key={event.step} data-tone={event.tone} data-actor={event.actor}>
        <span className={styles.who}>{who[event.actor]}</span>
        <div>
          <p><Glossed text={event.label} /></p>
          {event.detail && <p className={styles.detail}><Glossed text={event.detail} /></p>}
          {slice && line && event.tone !== "ok" && <button type="button" className={styles.jump} onClick={() => onJump(slice, line)}>Show me · line {line}</button>}
        </div>
      </li>;
    })}
  </ol>;
}

function Hints({ check, rung, revealed, lesson, onOpen, onReveal }: {
  check: LabCheck; rung: HintRung | 0; revealed: boolean; lesson: { id: string; href: string; track: TrackId } | null;
  onOpen: (rung: HintRung) => void; onReveal: () => void;
}) {
  const next = rung < 3 ? (rung + 1) as HintRung : null;
  const labels: Record<HintRung, [string, string]> = { 1: ["Nudge", "free"], 2: ["The idea", "free"], 3: ["A worked example", "marks this step as guided"] };
  return <div className={styles.hints}>
    {rung >= 1 && <div className={styles.hintRow}><Lightbulb size={15} aria-hidden="true" /><span><Glossed text={check.hints.nudge} /></span></div>}
    {rung >= 2 && <div className={styles.hintRow}><BookOpen size={15} aria-hidden="true" /><span><Glossed text={check.hints.concept} /></span></div>}
    {rung >= 3 && <div className={styles.hintRow}><Sparkles size={15} aria-hidden="true" /><span><Glossed text={check.hints.worked} /></span></div>}
    {revealed && <div className={styles.hintRow}><Check size={15} aria-hidden="true" /><span><strong>Working version</strong> <code className={styles.reveal}>{check.reveal}</code></span></div>}
    <div className={styles.hintActions}>
      {next && <button type="button" className="button button-outline" onClick={() => onOpen(next)}>
        {labels[next][0]}<small>{labels[next][1]}</small></button>}
      {rung >= 3 && !revealed && <button type="button" className="button button-outline" onClick={onReveal}>
        Show the working version<small>marks this step as guided</small></button>}
      {lesson && <LessonPeekLink className="button button-text" track={lesson.track} objective={lesson.id} href={lesson.href}>
        Read lesson {lesson.id}<small>opens in a new tab · free</small></LessonPeekLink>}
    </div>
  </div>;
}

export function FocusedBench({ mission, lab, plan, record, onChange, onSaved, beforeClose, onRunResult, legacyReplay }: {
  mission: Mission;
  lab: AnyLabMission;
  plan: FocusPlan;
  record?: MissionRecord;
  onChange: () => void;
  onSaved: () => void;
  beforeClose: (pending: Promise<unknown>) => void;
  onRunResult?: (passed: boolean | null) => void;
  legacyReplay?: ReactNode;
}) {
  const id = useId();
  const track = mission.track as TrackId;
  const saved = record?.lab?.outcome;
  const drafts = record?.lab?.drafts;
  const [mastery, setMastery] = useState<CaseMastery>(() => record?.lab?.mastery ?? emptyMastery);
  const [stage, setStage] = useState<Stage>(() => saved && !drafts?.sample && !drafts?.transfer ? "done"
    : lab.transferMode === "revise" && drafts?.transfer ? "transfer" : "sample");
  const variant = useMemo(() => saved && stage === "done" ? saved.variant : pickVariant(lab, mastery.cycle, progressScope()),
    [lab, mastery.cycle, saved, stage]);
  const [files, setFiles] = useState<Partial<Record<FixtureSet, LabFileSet>>>(() => ({
    sample: { ...starterFiles(lab), ...(saved?.sample ?? {}), ...(drafts?.sample ?? {}) },
    ...((drafts?.transfer || (saved && lab.transferMode === "revise")) && { transfer: { ...starterFiles(lab), ...(saved?.transfer ?? {}), ...(drafts?.transfer ?? {}) } }),
  }));
  const set: FixtureSet = stage === "transfer" ? "transfer" : "sample";
  const working = (set === "transfer" && lab.transferMode === "revise" ? files.transfer : files.sample) ?? files.sample!;
  // Opens already run on the current files: the learner's first sight is the failure, not a stack of documents.
  const [shown, setShown] = useState<Shown>(() => {
    const at: FixtureSet = stage === "done" ? "transfer" : set;
    return { run: runLab(lab, at === "transfer" && lab.transferMode === "revise" ? files.transfer ?? files.sample! : files.sample!, at, variant), set: at, mine: false };
  });
  const [view, setView] = useState(() => currentStep(lab, plan, shown.run));
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef<Promise<unknown>>(Promise.resolve());
  const draftTimer = useRef<number | undefined>(undefined);
  const queued = useRef<(() => void) | null>(null);
  const editor = useRef<HTMLTextAreaElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const reached = currentStep(lab, plan, shown.run);
  const finished = reached >= plan.steps.length;
  const step = plan.steps[Math.min(view, plan.steps.length - 1)];
  // A run that fixed the step on screen, or files that already hold everywhere (a restored draft, a new scenario they fit).
  const celebrate = !shown.run.parseError && (reached > view || finished);
  const slices = step.slices;
  const slice = slices[Math.min(active, slices.length - 1)];
  const documents = set === "transfer" ? lab.transferDocuments?.[variant] ?? lab.documents : lab.documents;
  const facts = stepFacts(step, lab.documents, documents);
  const ids = new Set(stepChecks(lab, step).map(({ id: check }) => check));
  const failing = stepChecks(lab, step).find(({ id: check }) => shown.run.checks[check] === false) ?? stepChecks(lab, step)[0];
  const symptom = shown.run.results.find(({ check, passed }) => check === failing.id && !passed)?.symptom;
  const events = stepTrace(shown.run.fixtures[0]?.run?.trace ?? [], step);
  const evidence = stepEvidence(shown.run.fixtures[0]?.run?.trace ?? [], step, shown.run.results, [...ids]);
  const outcome = outcomeOf(shown.run.fixtures[0]?.run?.trace ?? []);
  const textOf = (entry: FocusSlice) => edits[sliceKey(entry)] ?? sliceText(working, entry) ?? "";
  const changed = slices.some((entry) => edits[sliceKey(entry)] !== undefined && edits[sliceKey(entry)] !== sliceText(working, entry));
  const lessonId = lessonObjectiveFor({ id: track as Parameters<typeof lessonObjectiveFor>[0]["id"] }, undefined, step.objective);
  const lesson = lessonId ? { id: lessonId, track, href: lessonHref({ id: track as Parameters<typeof lessonHref>[0]["id"] }, lessonId) } : null;

  useEffect(() => { onRunResult?.(shown.mine && !shown.run.parseError ? shown.run.passed : null); }, [shown, onRunResult]);
  useEffect(() => () => { window.clearTimeout(draftTimer.current); queued.current?.(); }, []);

  function persist(write: () => Promise<unknown> | null) {
    const next = pending.current.then(async () => {
      const response = await write() as { saved?: boolean } | null;
      if (response && response.saved === false) setMessage("Your work is open here. This browser could not save the latest change.");
    });
    pending.current = next;
    beforeClose(next);
  }

  function changeMastery(update: (current: CaseMastery) => CaseMastery) {
    setMastery(update);
    persist(() => saveLabMastery(mission, update));
  }

  function writeFiles(target: FixtureSet, next: LabFileSet) {
    setFiles((current) => ({ ...current, [target]: next }));
    window.clearTimeout(draftTimer.current);
    queued.current = () => persist(() => saveLabDraft(mission, target, next));
    draftTimer.current = window.setTimeout(() => { const write = queued.current; queued.current = null; write?.(); }, 500);
  }

  function edit(entry: FocusSlice, text: string) {
    setEdits((current) => ({ ...current, [sliceKey(entry)]: text }));
    setMessage("");
    const target: FixtureSet = set === "transfer" && lab.transferMode === "revise" ? "transfer" : "sample";
    const next = splice(working, entry, text, sliceLabel(lab, entry));
    if (next.files) writeFiles(target, next.files);
  }

  function reset() {
    setEdits(Object.fromEntries(slices.map((entry) => [sliceKey(entry), sliceText(set === "transfer" && lab.transferMode === "revise"
      ? transferFiles(lab, plan, files.sample!, variant) : starterFiles(lab), entry) ?? ""])));
    for (const entry of slices) {
      const original = sliceText(set === "transfer" && lab.transferMode === "revise" ? transferFiles(lab, plan, files.sample!, variant) : starterFiles(lab), entry) ?? "";
      const next = splice(working, entry, original, sliceLabel(lab, entry));
      if (next.files) writeFiles(set === "transfer" && lab.transferMode === "revise" ? "transfer" : "sample", next.files);
    }
  }

  function recordRun(run: LabRun, at: FixtureSet) {
    const failed = failedChecks(run);
    changeMastery((current) => ({
      ...current, runs: current.runs + 1,
      firstRunPassed: current.runs === 0 && at === "sample" ? run.passed : current.firstRunPassed,
      failures: { ...current.failures, ...Object.fromEntries(failed.map((check) => [check, (current.failures[check] ?? 0) + 1])) },
    }));
  }

  async function saveOutcome(sample: LabFileSet, transfer: LabFileSet) {
    setBusy(true);
    window.clearTimeout(draftTimer.current);
    queued.current = null;
    await pending.current;
    const response = await saveLabOutcome(mission, sample, transfer, variant);
    setBusy(false);
    if (!response?.saved) {
      setMessage("This browser could not save the work. Keep the bench open and run it again to retry.");
      return;
    }
    setStage("done");
    onChange();
    onSaved();
  }

  function run() {
    const broken = slices.map((entry) => edits[sliceKey(entry)] !== undefined ? splice(working, entry, edits[sliceKey(entry)], sliceLabel(lab, entry)).error : undefined).find(Boolean);
    if (broken) {
      setMessage(broken);
      return;
    }
    setMessage("");
    const next = runLab(lab, working, set, set === "transfer" ? variant : undefined);
    recordRun(next, set);
    // A rerun-mode fix on the new scenario must still pass the original one.
    if (set === "transfer" && lab.transferMode === "rerun" && next.passed && !runLab(lab, working, "sample").passed) {
      const back = runLab(lab, working, "sample");
      setStage("sample");
      setShown({ run: back, set: "sample", mine: true });
      setView(currentStep(lab, plan, back));
      return;
    }
    setShown({ run: next, set, mine: true });
    const reachedNow = currentStep(lab, plan, next);
    if (!next.parseError && reachedNow < view) setView(reachedNow);
    window.requestAnimationFrame(() => heading.current?.focus());
  }

  function advance() {
    setEdits({});
    setActive(0);
    if (!finished) {
      // The new step opens on the same run, read as "what happened" for that step rather than as a verdict.
      setView(reached);
      setShown((current) => ({ ...current, mine: false }));
      return;
    }
    // Every step holds on the original scenario: the new one arrives, with the learner's work carried over.
    const target = lab.transferMode === "revise" ? files.transfer && drafts?.transfer ? files.transfer : transferFiles(lab, plan, files.sample!, variant) : files.sample!;
    if (lab.transferMode === "revise") writeFiles("transfer", target);
    const first = runLab(lab, target, "transfer", variant);
    setStage("transfer");
    setShown({ run: first, set: "transfer", mine: false });
    setView(Math.min(currentStep(lab, plan, first), plan.steps.length - 1));
  }

  function startOver() {
    setFiles({ sample: starterFiles(lab) });
    setEdits({});
    setMastery((current) => ({ ...emptyMastery, cycle: current.cycle + 1, ...(current.credit && { credit: current.credit }) }));
    persist(() => startLabCycle(mission));
    const first = runLab(lab, starterFiles(lab), "sample");
    setStage("sample");
    setShown({ run: first, set: "sample", mine: false });
    setView(currentStep(lab, plan, first));
  }

  function jump(entry: FocusSlice, line: number) {
    setActive(Math.max(0, slices.indexOf(entry)));
    window.requestAnimationFrame(() => {
      const element = editor.current;
      if (!element) return;
      const lines = element.value.split("\n");
      const at = Math.min(Math.max(line, 1), lines.length);
      const start = lines.slice(0, at - 1).reduce((total, text) => total + text.length + 1, 0);
      element.focus();
      element.setSelectionRange(start, start + lines[at - 1].length);
    });
  }

  // The orientation says where you are and why; the step's problem (or, after a run, what the run showed) says what broke.
  const orientation = orientationFor(mission.id)?.text ?? lab.opening;
  const lead = shown.mine ? symptom ?? step.problem
    : stage === "transfer" ? `A new scenario arrives with different facts. Your work carries over. ${step.problem}` : step.problem;
  const title = stage === "done" ? "Done" : celebrate ? finished ? stage === "transfer" ? "Holds on the new scenario" : "Every step holds" : "Fixed" : shown.mine ? "Not yet" : "What went wrong";

  if (stage === "done") {
    return <GlossaryScope track={track}><section className={`casework ${styles.bench}`} aria-labelledby={id + "-title"}>
      <header className={styles.header}>
        <span className={styles.icon}><Check size={20} aria-hidden="true" /></span>
        <div><h3 id={id + "-title"}>{lab.station}</h3><p>Every step holds, on the original scenario and a new one. Your work is saved.</p></div>
      </header>
      {outcome && <p className={styles.reply}><strong>What happened on the new scenario</strong>{outcome.detail ?? outcome.label}</p>}
      <details className={styles.why} open>
        <summary><BookOpen size={15} aria-hidden="true" />Why this works · exam terms</summary>
        <p><Glossed text={lab.debrief} /></p>
        <dl className={styles.terms}>{lab.prebrief.terms.map(([plain, exam]) => <div key={plain}><dt>{plain}</dt><dd><code>{exam}</code></dd></div>)}</dl>
      </details>
      <div className={styles.actions}><button type="button" className="button button-text" onClick={startOver}><RotateCcw size={15} aria-hidden="true" />Start a fresh attempt</button></div>
      {legacyReplay}
    </section></GlossaryScope>;
  }

  return <GlossaryScope track={track}><section className={`casework ${styles.bench}`} aria-labelledby={id + "-title"}>
    <header className={styles.header}>
      <span className={styles.icon}><Wrench size={20} aria-hidden="true" /></span>
      <div>
        <h3 id={id + "-title"}>{lab.station}</h3>
      </div>
    </header>
    <MissionOrientation missionId={mission.id} fallback={orientation} />

    <ol className={styles.steps} aria-label="Steps">
      {/* Only the current step is named; the others are numbered dots (their titles on hover), so the roadmap costs no reading. */}
      {plan.steps.map((entry, index) => <li key={entry.objective} data-state={index < reached ? "done" : index === view ? "current" : "next"}
        aria-current={index === view ? "step" : undefined} title={entry.title} aria-label={`Step ${index + 1}: ${entry.title}`}>
        <span>{index < reached ? <Check size={13} aria-hidden="true" /> : index + 1}</span>{index === view && entry.title}
      </li>)}
      {lab.fixtures.some(({ set: entry }) => entry === "transfer") && <li data-state={stage === "transfer" ? "current" : "next"}><span>✦</span>New scenario</li>}
    </ol>

    <div className={styles.layout}>
      <section className={styles.happened} aria-labelledby={id + "-run"} data-state={celebrate ? "passed" : shown.run.passed ? "ok" : "failed"}>
        <h4 id={id + "-run"} ref={heading} tabIndex={-1}>
          {celebrate ? <Check size={17} aria-hidden="true" /> : <CircleAlert size={17} aria-hidden="true" />}{title}
        </h4>
        {shown.run.parseError ? <p className={styles.problem}><CircleAlert size={16} aria-hidden="true" /><span>{shown.run.parseError.error}</span></p>
          : !celebrate && <>
            <p className={styles.lead}><Glossed text={lead} /></p>
            {evidence && <div className={styles.evidence}><p className={styles.evidenceLabel}>The evidence</p>
              <Trace events={[evidence]} files={working} slices={slices} onJump={jump} /></div>}
          </>}
        {!shown.run.parseError && events.length > 0 && <details className={styles.log}>
          <summary>See every step of the run ({events.length})</summary>
          <Trace events={events} files={working} slices={slices} onJump={jump} />
        </details>}
        {celebrate ? <>
          {finished && outcome && <p className={styles.reply}><strong>What happens now</strong>{outcome.detail ?? outcome.label}</p>}
          <ul className={styles.passed}>{stepChecks(lab, step).filter(({ id: check }) => ids.has(check)).map((check) =>
            <li key={check.id}><Check size={14} aria-hidden="true" /><span>{check.title}</span></li>)}</ul>
          {finished && stage === "transfer"
            ? <button type="button" className="button button-primary" disabled={busy}
              onClick={() => void saveOutcome(files.sample!, lab.transferMode === "revise" ? working : files.sample!)}>
              <Check size={16} aria-hidden="true" />{busy ? "Saving…" : "Save and finish"}</button>
            : <button type="button" className="button button-primary" onClick={advance} disabled={busy}>
              {finished ? "Try it on a new scenario" : `Next: ${plan.steps[reached].title}`}<ArrowRight size={16} aria-hidden="true" /></button>}
        </> : <div className={styles.goal}>
          <p className={styles.stuck}>Stuck? Hints are free; the last two mark this step as guided.</p>
          <Hints check={failing} rung={mastery.hints[failing.id] ?? 0} revealed={mastery.revealed.includes(failing.id)} lesson={lesson}
            onOpen={(rung) => changeMastery((current) => ({ ...current, hints: { ...current.hints, [failing.id]: Math.max(current.hints[failing.id] ?? 0, rung) as HintRung } }))}
            onReveal={() => changeMastery((current) => ({ ...current, revealed: [...new Set([...current.revealed, failing.id])] }))} />
        </div>}
      </section>

      <section className={styles.fix} aria-label="Your fix">
        {facts.added.length + facts.open.length > 0 && <dl className={styles.facts}>
          {[...facts.added, ...facts.open].map(({ id: doc, title: name, text, format }) => <div key={doc} data-added={facts.added.some(({ id: added }) => added === doc) || undefined}>
            <dt>{facts.added.some(({ id: added }) => added === doc) ? `New in this scenario · ${name}` : name}</dt>
            <dd>{format ? <pre tabIndex={0}><Glossed text={text} /></pre> : <p><Glossed text={text} /></p>}</dd></div>)}
        </dl>}
        {facts.more.map(({ id: doc, title: name, text, format }) => <details key={doc} className={styles.more}>
          <summary>{name}</summary>{format ? <pre tabIndex={0}><Glossed text={text} /></pre> : <p><Glossed text={text} /></p>}</details>)}
        {(step.context ?? []).map((entry) => <details key={sliceKey(entry)} className={styles.context}>
          <summary>{sliceLabel(lab, entry)} · read-only</summary><pre tabIndex={0}>{sliceText(working, entry)}</pre></details>)}
        {slices.length > 1 && <div className={styles.tabs} role="tablist" aria-label="Parts to edit">
          {slices.map((entry, index) => <button key={sliceKey(entry)} type="button" role="tab" aria-selected={index === active} onClick={() => setActive(index)}>{sliceLabel(lab, entry)}</button>)}
        </div>}
        <label htmlFor={id + "-file"} className={styles.fileName}>{sliceLabel(lab, slice)}</label>
        <small className={styles.instruction}><Glossed text={step.instruction} /></small>
        <CodeEditor id={id + "-file"} key={sliceKey(slice) + set + view} value={textOf(slice)} language={slice.pointer !== undefined ? "json" : lab.artifacts.find(({ id: artifact }) => artifact === slice.artifact)?.editor ?? "text"}
          limit={8000} onChange={(text) => edit(slice, text)} onBlur={() => { const write = queued.current; queued.current = null; window.clearTimeout(draftTimer.current); write?.(); }}
          editorRef={(element) => { editor.current = element; }} />
        {message && <p className={styles.problem} role="alert"><CircleAlert size={16} aria-hidden="true" /><span>{message}</span></p>}
        <div className={styles.actions}>
          <button type="button" className="button button-primary" onClick={run} disabled={busy}><Play size={16} aria-hidden="true" />{shown.mine ? "Run again" : "Run"}</button>
          {changed && <button type="button" className="button button-text" onClick={reset}><RotateCcw size={14} aria-hidden="true" />Reset this part</button>}
        </div>
      </section>
    </div>

    {(finished || stage === "transfer") && <details className={styles.why}>
      <summary><BookOpen size={15} aria-hidden="true" />Why this works · exam terms</summary>
      <p><Glossed text={lab.debrief} /></p>
      <dl className={styles.terms}>{lab.prebrief.terms.map(([plain, exam]) => <div key={plain}><dt>{plain}</dt><dd><code>{exam}</code></dd></div>)}</dl>
    </details>}
    {legacyReplay}
  </section></GlossaryScope>;
}
