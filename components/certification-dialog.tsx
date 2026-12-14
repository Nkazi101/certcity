import { skillNote } from "../lib/claude/skill-notes";
import { ArrowLeft, ArrowRight, BookOpen, Check, ClipboardCheck, GraduationCap, X } from "lucide-react";
import { useAnswerDraft } from "./use-activity-draft";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { FormEvent, RefObject } from "react";
import { progressScope, readProgressItem, subscribeToProgress } from "../lib/progress-storage";
import { dispatchStudyRequest } from "../lib/supabase/study";
import type { DispatchStudy } from "../lib/supabase/study";
import { useAccount } from "./account";
import { architectFoundations, lookupResults, otherErrors } from "../lib/certification";
import { routes } from "../lib/shifts/dispatch";
import { ruleKinds, rulesComplete, soundRules } from "../lib/shifts/dispatch-rules";
import { passedPeak, readRulesState } from "../lib/shifts/dispatch-rules-storage";
import { packForMission } from "../lib/missions/packs";
import { rulesComplete as packRulesComplete, soundRules as packSoundRules } from "../lib/missions/kit";
import type { AnyPack } from "../lib/missions/kit";
import { heldDay, readMissionState } from "../lib/missions/storage";
import { optionOf, rawToBrief, sections as hearingSections } from "../lib/missions/permit-hearing";
import type { MissionRulesState } from "../lib/missions/storage";
import type { DispatchRulesState } from "../lib/shifts/dispatch-rules-storage";
import type { CheckStage } from "../lib/certification";
import { checkForAttempt, skillChecks } from "../lib/exam-practice";
import type { SkillCheck } from "../lib/exam-practice";
import {
  certificationKey, debriefStepIndex, dispatchPreparationSteps, emptyProgress, followupAt, followupDays, gradeAttempt, isCorrect, isDoingStep,
  nextPreparationStep, preparationProgress, readCertification, updateCertification,
} from "../lib/certification-progress";
import type { CertificationProgress, SkillAttempt } from "../lib/certification-progress";
import { missionFollowupAt, missionPreparationSteps, missionQuestions, missionFollowupQuestions, saveMissionDebrief } from "../lib/claude/pathway";
import type { MissionRecord } from "../lib/claude/pathway";
import { lensForMission } from "../lib/claude/assignment-lens";
import { assignmentOutcome, hasAssignmentWork, proofPaths } from "../lib/claude/assignment-work";
import { labFor } from "../lib/labs";
import { replayMission } from "../lib/claude/missions";
import type { Mission } from "../lib/claude/missions";
import { tracks, trackHref, trackTitle } from "../lib/claude/blueprints";
import { decemberVersion, examGuideLabel, rehearsalBlueprint } from "../lib/claude/december-blueprints";
import { missionGuideCases } from "../lib/claude/curriculum/city-guide";
import { missionExperiences } from "../lib/claude/mission-experiences";
import { places } from "../lib/world";
import { objectiveTitle } from "../lib/claude/practice";
import { sources } from "../lib/claude/items";
import { MissionFollowup, MissionTransfer } from "./academy/mission-workbench";
import { caseworkFor } from "../lib/claude/cases";
import { assignmentDebriefs } from "../lib/claude/cases/debriefs";
import { replayCasework } from "../lib/claude/casework";
import { evidenceFingerprint } from "../lib/claude/evidence-snapshot";
import { QuestionReport } from "./academy/question-report";

import { ModuleProgressButton, useCertificationProgress } from "./certification-progress-hook";
export { ModuleProgressButton, useCertificationProgress };

export type MissionCertificationPage = "mission-debrief" | "mission-check" | "mission-followup";
export type CertificationPage = "pathway" | "debrief" | CheckStage | "previous-first" | "previous-followup" |
  "browser-first" | "browser-followup" | MissionCertificationPage;
type BrowserStudy = Pick<CertificationProgress, "first" | "followup">;

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
const dispatchPages = ["debrief", "first", "followup"] as const;
const missionPages = ["mission-debrief", "mission-check", "mission-followup"] as const;

function checkResult(stage: CheckStage, attempt: SkillAttempt) {
  const check = checkForAttempt(stage, attempt.checkId);
  return `${gradeAttempt(check, attempt)} of ${check.questions.length} correct`;
}

type ModuleStep = { title: string; description: string; action: string; open: () => void; scheduled?: boolean };

function ModulePathway({ title, intro, location, steps, completed, practice, practiceAction = "Try an exam question on this", guide, href, pathwayName, onLens, history }: {
  title: string;
  intro: React.ReactNode;
  location: React.ReactNode;
  steps: ModuleStep[];
  completed: readonly boolean[];
  practice: string;
  /** The optional practice button's label (default: the exam lens). */
  practiceAction?: string;
  guide: string;
  href: string;
  pathwayName: string;
  onLens: () => void;
  history?: React.ReactNode;
}) {
  // Experience first: the steps are the doing ones, and the next is the first not done that can be done now. The
  // debrief (index-matched in `steps` and `completed`) is reading, so it's a plain link under the list, never the next step.
  const [count, total] = preparationProgress(completed);
  const next = nextPreparationStep(completed, (index) => !!steps[index].scheduled);
  const debrief = steps[debriefStepIndex];
  return <>
    <div className="certification-intro">
      <h3>{title}</h3><p>{intro}</p>
      <p className="certification-muted">{location}</p>
    </div>
    <div className="preparation-progress">
      <label htmlFor="module-progress">This mission’s steps</label><strong>{count} of {total} steps</strong>
      <progress id="module-progress" max={total} value={count} />
    </div>
    {/* A task list (GOV.UK pattern): each whole row opens its step, status is words, and only the next step is emphasised. */}
    <ol className="pathway-list">
      {steps.map(({ title, description, action, open }, index) => isDoingStep(index) && (
        <li key={title} className="pathway-row" aria-current={index === next ? "step" : undefined} data-done={completed[index] || undefined}>
          <button className="pathway-button" type="button" onClick={open}>
            <span className="pathway-icon" aria-hidden="true">{completed[index] ? <Check size={16} /> : steps.slice(0, index + 1).filter((_, at) => isDoingStep(at)).length}</span>
            <span className="pathway-copy"><strong>{title}</strong><small>{description}</small></span>
            <span className={index === next ? "pathway-action pathway-action-next" : "pathway-action"}>
              {completed[index] ? "Done" : action}{!completed[index] && <ArrowRight size={15} aria-hidden="true" />}
            </span>
          </button>
        </li>
      ))}
    </ol>
    {debrief && <p className="preparation-debrief">
      <button className="button button-text" type="button" onClick={debrief.open}>{debrief.title}</button>
      {" · "}{debrief.description}{completed[debriefStepIndex] && " Read."}
    </p>}
    <div className="preparation-extra">
      <p><strong>Optional practice</strong> · {practice}</p>
      <button className="button button-outline" type="button" onClick={onLens}>{practiceAction}</button>
    </div>
    {history}
    <div className="certification-sources">
      <a href={guide} target="_blank" rel="noreferrer">Exam guide (PDF)</a>
      <Link href={href}>Full {pathwayName} pathway</Link>
    </div>
  </>;
}

function Pathway({ progress, browserStudy, completed, unlocked, onNavigate, onDispatch, onLens }: {
  progress: CertificationProgress;
  browserStudy?: BrowserStudy;
  completed: ReturnType<typeof dispatchPreparationSteps>;
  unlocked: boolean;
  onNavigate: (page: CertificationPage) => void;
  onDispatch: () => void;
  onLens: () => void;
}) {
  const [shiftComplete] = completed;
  const { first, followup } = progress;
  const steps: ModuleStep[] = [
    { title: "Run the City Dispatch counter", description: shiftComplete ? "Claude's rules held the peak day. Daily counter missions keep coming back as review." : "Route lookups by hand, set the rules Claude follows, then hold them through the Monday peak.", action: shiftComplete ? "Back to the counter" : "Go to the counter", open: onDispatch },
    { title: "What changed, in exam terms", description: "How your rules did, and what each parcel label means in MCP terms.", action: "See what changed", open: () => onNavigate("debrief") },
    { title: "Answer the practice questions", description: first ? checkResult("first", first) : "Your scored check: the counter's skills in a new place, a bike-share support desk.", action: first ? "Review results" : "Start practice questions", open: () => onNavigate("first") },
    { title: "Come back for the 7-day review", description: followup ? checkResult("followup", followup) : unlocked ? "The same skills a week later, at an arts center's equipment desk."
      : first ? `Available ${dateFormat.format(followupAt(first))}.` : `Available ${followupDays} days after the first check.`,
      action: followup ? "See 7-day review results" : unlocked ? "Start 7-day review" : "View 7-day review", open: () => onNavigate("followup"), scheduled: !unlocked },
  ];
  return <ModulePathway title={architectFoundations.title}
    intro={<><strong>Task {architectFoundations.task}</strong> · {architectFoundations.objective} · also 1.1 (matching parallel tool results) and 5.2 (escalation and clarifying questions)</>}
    location={`City Dispatch counter · Tasks ${architectFoundations.task}, 1.1 and 5.2`}
    steps={steps} completed={completed}
    // City Dispatch's optional practice is the counter itself: each shift ends with two unscored exam-style questions.
    practice="Two unscored exam-style questions after each counter mission, on the customers you just served."
    practiceAction="Go to the counter"
    guide={architectFoundations.guide} href="/certifications/architect-foundations" pathwayName="Architect Foundations" onLens={onDispatch}
    history={(progress.previousFirst || progress.previousFollowup || browserStudy?.first || browserStudy?.followup) && <details className="preparation-history">
      <summary>Earlier practice results</summary>
      {progress.previousFirst && <button type="button" className="button button-text" onClick={() => onNavigate("previous-first")}>Original practice questions: {checkResult("first", progress.previousFirst)}</button>}
      {progress.previousFollowup && <button type="button" className="button button-text" onClick={() => onNavigate("previous-followup")}>Original 7-day review: {checkResult("followup", progress.previousFollowup)}</button>}
      {browserStudy?.first && <button type="button" className="button button-text" onClick={() => onNavigate("browser-first")}>Earlier practice questions: {checkResult("first", browserStudy.first)}</button>}
      {browserStudy?.followup && <button type="button" className="button button-text" onClick={() => onNavigate("browser-followup")}>Earlier 7-day review: {checkResult("followup", browserStudy.followup)}</button>}
    </details>} />;
}

function MissionPathway({ mission, record, completed, unlocked, onNavigate, onStart, onLens }: {
  mission: Mission;
  record?: MissionRecord;
  completed: ReturnType<typeof missionPreparationSteps>;
  unlocked: boolean;
  onNavigate: (page: MissionCertificationPage) => void;
  onStart: () => void;
  onLens: () => void;
}) {
  const track = tracks.find(({ id }) => id === mission.track)!;
  const questions = missionQuestions(mission);
  const [complete] = completed;
  const first = record?.check;
  const followup = record?.followup;
  const dueAt = missionFollowupAt(first);
  const followupQuestions = missionFollowupQuestions(mission, followup?.answers);
  const checkScore = first ? `${questions.filter((question) => isCorrect(question, first.answers[question.id])).length} of ${questions.length} correct` : null;
  const followupScore = followup ? `${followupQuestions.filter((question) => isCorrect(question, followup.answers[question.id])).length} of ${followupQuestions.length} correct` : null;
  const room = missionExperiences[mission.id]?.room ?? "Mission building";
  const place = places.find(({ id }) => id === mission.place)?.name ?? "Mission building";
  const steps: ModuleStep[] = [
    { title: mission.title, description: complete ? "A mission outcome is saved." : `Meet the team and complete the work in ${place}.`, action: complete ? "Revisit mission" : "Start mission", open: onStart },
    { title: "What changed, in exam terms", description: "How your mission went, and the exam ideas it trained.", action: "See what changed", open: () => onNavigate("mission-debrief") },
    { title: "Answer the practice questions", description: checkScore ?? `${questions.length} original ${questions.length === 1 ? "question" : "questions"} mapped to this mission.`, action: first ? "Review results" : "Start practice questions", open: () => onNavigate("mission-check") },
    { title: "Come back for the 7-day review", description: followupScore ?? (unlocked ? `Apply the same skills to ${followupQuestions.length} held-out ${followupQuestions.length === 1 ? "question" : "questions"}.` : dueAt ? `Available ${dateFormat.format(dueAt)}.` : first ? "Retake the practice questions to schedule the 7-day review." : `Available ${followupDays} days after the first check.`),
      action: followup ? "See 7-day review results" : unlocked ? "Start 7-day review" : "View 7-day review", open: () => onNavigate("mission-followup"), scheduled: !unlocked },
  ];
  const architectModule = track.id === "architect-foundations";
  return <ModulePathway title={architectModule ? architectFoundations.title : trackTitle(track)}
    intro={questions.map((question) => <span className="module-objective" key={question.objective}>
      <strong>{architectModule ? "Task" : "Objective"} {question.objective}</strong> · {objectiveTitle(track, question)}
    </span>)}
    location={<><strong>{mission.title}</strong>, {room} at {place}</>} steps={steps} completed={completed}
    practice={record?.practiced ? "Practice scenario attempted." : `Try the ${lensForMission(mission).scenario.toLowerCase()} scenario with feedback.`}
    guide={track.guide} href={trackHref(track)} pathwayName={`${track.role} ${track.level}`} onLens={onLens} />;
}

function WorkDebrief({ missionId, work }: { missionId: string; work?: MissionRecord["work"] }) {
  switch (missionId) {
    case "kitchen-extract":
      return <div className="mission-debrief-results">
        <h4>How the ledger catches invoice 303</h4>
        <p>The extractor can return <code>11000</code> as a valid integer. Comparing it with the trusted line sum of <code>10000</code> gives the ledger a reason to hold it for review.</p>
        <div className="result-examples">
          <section className="result-example"><h4>Valid output shape</h4><pre><code>{'{ "total_cents": 11000, "source_status": "readable" }'}</code></pre></section>
          <section className="result-example"><h4>Business validation</h4><pre><code>{"11,000¢ − 10,000¢ = 1,000¢ discrepancy"}</code></pre></section>
        </div>
        <p>Two null totals can mean different things. Use examples that preserve whether the supplier left a blank or made an unreadable mark. A known date can be reformatted after validator feedback. Conflicting source totals need a person to determine which is authoritative.</p>
      </div>;
    case "printworks-rules":
      return <div className="mission-debrief-results">
        <h4>What the evening shift inherits</h4>
        <p>Project instructions travel with the checkout. Riley’s user instructions stay local. A named Skill makes the release checklist callable and can link to its supporting example.</p>
        {work?.kind === "printworks-rules" && <pre><code>{`---\npaths:\n${proofPaths.filter(({ id }) => work.paths.includes(id)).map(({ glob }) => `  - "${glob}"`).join("\n")}\n---`}</code></pre>}
        <p>Paths are relative to the project. Scope the rule to the proof tests so it loads for their files and stays out of billing work.</p>
      </div>;
    case "library-desk":
      return <div className="mission-debrief-results">
        <h4>Verify the Project with a fresh chat</h4>
        <p>The approved FAQ and current access glossary live in project knowledge. Shared instructions define how to cite a claim and when to refer an exception. In the replay, rev 5 and rev 6 disagree on the cancellation window. Retire rev 5 from active knowledge and verify the 24-hour rule from rev 6.</p>
        <p>Connector scope is a separate control. The workspace can retrieve restricted material when the source account grants it, even if the Project never explicitly adds the circulation file.</p>
      </div>;
    case "printworks-stream":
      return <div className="mission-debrief-results">
        <h4>Trace data from the provider to the browser</h4>
        <p>The end of a network chunk can fall inside a data field or between event separators. Keep partial data until the next complete SSE frame arrives. A text delta updates the preview. The terminal event completes it, and a stream error leaves it provisional.</p>
        <p>Authenticate before forwarding the stream. Reproduce a split event and an upstream error with captured fixtures. A clean checkout should also load the proof rule for both proof-test trees and leave billing files alone.</p>
      </div>;
    case "library-retrieval-architecture":
      return <div className="mission-debrief-results">
        <h4>Check what reached the model before changing the model</h4>
        <p>When an answer is wrong, look first at which passage the search handed over. Q-318 failed because search by meaning confused it with Q-381. “Reserve a seat” failed because a retired revision could still answer. Neither was the model's fault.</p>
        <p>Reranking fixed the hard question. Switched on for every query, it pushed p95 past the 160 ms limit. Measure quality and latency for each kind of query, and use each stage's timing and status to find the slow one without logging what researchers asked.</p>
      </div>;
    case "archive-coordination":
      return <div className="mission-debrief-results">
        <h4>What the editor can verify</h4>
        <p>Keep the completed property register and assign the missing south ward to the worker with map access. Give each independent worker its own scope, dates, accession and citation requirements.</p>
        <div className="result-examples">
          <section className="result-example"><h4>Verified</h4><p>Register findings and map results from three wards, with their source references.</p></section>
          <section className="result-example"><h4>Unverified</h4><p>Two wards remained unchecked after the permitted retry. The editor could see where to resume.</p></section>
        </div>
        <p>A source that returned no matching record after completing a search supports a different claim from a source the worker could not check.</p>
      </div>;
  }
}

function DebriefLesson({ missionId }: { missionId: string }) {
  const lesson = assignmentDebriefs[missionId];
  if (!lesson) return null;
  return <section className="mission-debrief-lesson" aria-label="Mission and technical lesson">
    <section><h4>What happened on the mission</h4><p>{lesson.observation}</p></section>
    <section><h4>How the real system works</h4><p>{lesson.implementation}</p></section>
    <section><h4>What to look for on the exam</h4><p>{lesson.transfer}</p></section>
    <p className="mission-debrief-citation">References · <cite>{lesson.references.map((key) => sources[key][0]).join(" · ")}</cite></p>
  </section>;
}

function MissionDebrief({ mission, record, complete, currentGuide, onComplete, onChange }: {
  mission: Mission;
  record?: MissionRecord;
  complete: boolean;
  currentGuide: boolean;
  onComplete: () => void;
  onChange: () => void;
}) {
  const track = tracks.find(({ id }) => id === mission.track)!;
  const questions = missionQuestions(mission);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  // A lab's own files and checks are its result. Older station decisions (saved alongside a lab outcome for compatibility)
  // describe a different version of the mission, so they are not replayed here.
  const lab = labFor(mission.id);
  const labSaved = !!lab && !!record?.lab?.outcome;
  const replay = !lab && mission.kind === "workbench" && record?.choices ? replayMission(mission, record.choices) : [];
  const exercise = caseworkFor(mission.id);
  const savedExercise = exercise && record?.casework ? replayCasework(exercise, record.casework, true) : null;
  const companionCases = currentGuide ? missionGuideCases(track.id, mission.id) : [];
  const currentBlueprint = rehearsalBlueprint(track, decemberVersion);

  return <>
    <div className="certification-intro">
      <p className="small-label">Technical debrief · {mission.title}</p>
      <h3>What the mission teaches</h3>
      {record?.work && <p>{assignmentOutcome(record.work)}</p>}
    </div>
    {!complete && !packForMission(mission.id) && <p>Your replay results will appear here once you save an outcome.</p>}
    <DebriefLesson missionId={mission.id} />
    {packForMission(mission.id) && <BuildingRules pack={packForMission(mission.id)!} />}
    {!packForMission(mission.id) && savedExercise && <div className="mission-debrief-results">
      {savedExercise.checks.map(({ name, evidence, effect }) => <section key={name}>
        <h4>{name}</h4><p>{evidence}</p><p><strong>What your setup did</strong> · {effect}</p>
      </section>)}
    </div>}
    {lab && labSaved && <div className="mission-debrief-results">
      <h4>What your files now do</h4>
      <ul className="mission-debrief-checks">{lab.checks.map((check) => <li key={check.id}><Check size={15} aria-hidden="true" /> {check.title}</li>)}</ul>
      <p>{lab.debrief}</p>
    </div>}
    {hasAssignmentWork(mission.id) && <WorkDebrief missionId={mission.id} work={record?.work} />}
    {!savedExercise && !record?.work && mission.kind === "workbench" && replay.length > 0 && <div className="mission-debrief-results">
      <h4>Your saved system decisions</h4>
      {replay.map(({ station, passed, traces }, index) => {
        const decision = mission.decisions[index];
        const labels = (record?.choices?.[decision.objective] ?? []).map((choice) => decision.options[choice]?.label).filter(Boolean);
        return <section key={decision.objective}>
          <h4>{station} · {passed ? "Target met" : "Needs review"}</h4>
          <p><strong>Evidence:</strong> {decision.evidence}</p><p><strong>Your configuration:</strong> {labels.join(" + ")}</p>
          {traces.map((trace) => <p key={trace}>{trace}</p>)}
        </section>;
      })}
    </div>}
    {!lab && !exercise && !hasAssignmentWork(mission.id) && mission.kind === "workbench" && !replay.length && <div className="mission-debrief-results">
      <h4>What to look for in the replay</h4>
      {mission.decisions.map(({ objective, station, evidence, options }) => <section key={objective}>
        <h4>{station}</h4>
        <p>{evidence}</p>
        {options.filter(({ passed }) => passed).map(({ trace }) => <p key={trace}>{trace}</p>)}
      </section>)}
    </div>}
    <section className="mission-exam-map">
      <h4>Objectives in this mission’s practice questions</h4>
      <p>{examGuideLabel(track)} · The check asks you to apply these decisions to new scenarios.</p>
      <ul className="mission-mapping">{questions.map((question) => <li key={question.id}>
        <strong>{question.objective} · {objectiveTitle(track, question)}</strong>
        {exercise && <small>{exercise.objectives.includes(question.objective) ? "Practised in this mission" : "Related exam skill"}</small>}
        {!lab && hasAssignmentWork(mission.id) && mission.kind === "workbench" && <p>{mission.decisions.find(({ objective }) => objective === question.objective)?.station} → {question.scenario}</p>}
        <p>{skillNote(track.id, question.objective)}</p>
        <cite>{sources[question.source][0]}</cite>
      </li>)}</ul>
      {companionCases.length > 0 && <section className="mission-guide-companions" aria-label="December objectives at this station">
        <h4>December practice in this room</h4>
        <p>The current guide scenarios at this station apply these objectives.</p>
        <ul>{companionCases.map(([id]) => {
          const [domain, position] = id.split(".").map(Number);
          return <li key={id}>{id} · {currentBlueprint.domains.find(({ id: value }) => value === domain)?.objectives[position - 1]}</li>;
        })}</ul>
      </section>}
    </section>
    {!record?.debriefSeen ? <button className="button button-primary" type="button" disabled={saving} onClick={async () => {
      setSaving(true);
      const response = await saveMissionDebrief(mission);
      setSaving(false);
      setError(!response.saved);
      if (response.saved) { onChange(); onComplete(); }
    }}>{saving ? "Saving…" : "Mark debrief complete"} <ArrowRight size={16} aria-hidden="true" /></button>
      : <button className="button button-primary" type="button" onClick={onComplete}>Return to certification practice <ArrowRight size={16} aria-hidden="true" /></button>}
    {error && <p role="alert">This browser could not save the debrief confirmation.</p>}
  </>;
}

/**
 * Desks whose rules are set as a written setup rather than one answer per kind: their pack routes are kinds of answer
 * ("What the evidence supports"), so the debrief prints the line the learner chose instead. Each returns the chosen line
 * for a kind, or nothing (the route's label is shown then).
 */
const setupLines: Partial<Record<string, () => (kind: string) => string | undefined>> = {
  // The Old Courthouse's brief, ADR-014 (saved by components/hearing-desk.tsx under this key).
  "permit-hearing": () => {
    const brief = rawToBrief(readProgressItem("certcity.shift.v1.permit-hearing-brief"));
    return (kind) => {
      const section = hearingSections.find(({ kinds }) => (kinds as readonly string[]).includes(kind));
      return brief && section ? optionOf(section, brief[section.id])?.label : undefined;
    };
  },
};

/** A building mission's rules as the learner set them, each marked sound or not (without printing the right one). */
function BuildingRules({ pack }: { pack: AnyPack }) {
  const [state, setState] = useState<MissionRulesState | null>(null);
  const [lineFor, setLineFor] = useState<(kind: string) => string | undefined>(() => () => undefined);
  useEffect(() => {
    setState(readMissionState(pack));
    const lines = setupLines[pack.id];
    if (lines) setLineFor(() => lines());
  }, [pack]);
  if (!state || !packRulesComplete(pack, state.rules)) return <p>Once you save Claude&apos;s rules at the {pack.building}, they appear here beside what each one did.</p>;
  const sound = packSoundRules(pack);
  return <section className="mission-debrief-results" aria-label="Your rules">
    <h4>Your rules{heldDay(state) ? `, which held the ${pack.day.name.toLowerCase()}` : ""}</h4>
    <ul className="mission-debrief-checks">{pack.rules.kinds.map(({ id, label }) => {
      const held = state.rules[id] === sound[id];
      return <li key={id}>{held ? <Check size={15} aria-label="Sound" /> : <X size={15} aria-label="Sends people the wrong way" />} {label} → {lineFor(id) ?? pack.routes.find((route) => route.id === state.rules[id])?.label}{!held && " (sends people the wrong way; change it in the building)"}</li>;
    })}</ul>
  </section>;
}

/** The learner's own counter rules, each marked by whether it held on the peak day (without printing the right reply). */
function YourRules() {
  const [state, setState] = useState<DispatchRulesState | null>(null);
  useEffect(() => setState(readRulesState()), []);
  const rules = state?.rules;
  if (!rules || !rulesComplete(rules)) return <p>Once you save Claude&apos;s rules at the counter, they appear here beside what each one did.</p>;
  const sound = soundRules();
  const label = (id: string) => routes.find((route) => route.id === id)?.label ?? id;
  const rows = [
    ...ruleKinds.map(({ id, label: kind }) => ({ kind, chosen: label(rules[id]), held: rules[id] === sound[id] })),
    { kind: "Two results come back for one customer", chosen: rules.pairing === "by-id" ? "Match by tool_use_id" : "Match in arrival order", held: rules.pairing === sound.pairing },
  ];
  return <section className="mission-debrief-results" aria-label="Your rules">
    <h4>Your rules{passedPeak(state) ? ", which held the peak day" : ""}</h4>
    <ul className="mission-debrief-checks">{rows.map(({ kind, chosen, held }) => <li key={kind}>
      {held ? <Check size={15} aria-label="Sound" /> : <X size={15} aria-label="Sends customers the wrong way" />} {kind} → {chosen}{!held && " (sends customers the wrong way; change it at the counter)"}
    </li>)}</ul>
  </section>;
}

function Debrief({ onContinue, seen, saving, error }: { onContinue: () => void; seen: boolean; saving: boolean; error: boolean }) {
  return (
    <>
      <h3>City Dispatch technical debrief</h3>
      <p><strong>CCAR-F task 2.2</strong> · Structured errors for MCP tools · also 1.1 (tool_use_id pairing) and 5.2 (escalation and clarifying questions)</p>
      <DebriefLesson missionId="dispatch-lookup" />
      <YourRules />
      <p>Three parcel labels from the counter, written out as the MCP tool results they stand for.</p>
      <div className="result-examples">
        {lookupResults.map(({ title, action, result }) => (
          <section className="result-example" key={title}>
            <h4>{title}</h4>
            <pre><code>{JSON.stringify(result, null, 2)}</code></pre>
            <p>{action}</p>
          </section>
        ))}
      </div>
      <p>Each result repeats its JSON in a text block for clients that only read text. Separately, a JSON-RPC protocol error (not a tool result) comes back when the requested tool doesn't exist.</p>
      <dl className="error-reference">
        {otherErrors.map(({ title, example, action }) => (
          <div key={title}><dt>{title}</dt><dd>{example} {action}</dd></div>
        ))}
      </dl>
      <button className="button button-primary" type="button" onClick={onContinue} disabled={saving}>
        {saving ? "Saving…" : seen ? "Return to certification practice" : "Mark debrief complete"} <ArrowRight size={16} aria-hidden="true" />
      </button>
      {error && <p role="alert">This browser could not save the debrief confirmation.</p>}
    </>
  );
}

function CheckForm({ check, onSubmit, onStart, stage, active = true }: {
  check: SkillCheck;
  onSubmit: (answers: Record<string, string[]>) => Promise<string | null>;
  onStart?: (stage: CheckStage, signal: AbortSignal) => Promise<string | null>;
  stage: CheckStage;
  active?: boolean;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers, clear] = useAnswerDraft("dispatch-check-" + stage, check.questions);
  const [position, setPosition] = useState(() => {
    const next = check.questions.findIndex(q => answers[q.id]?.length !== q.correct.length);
    return next < 0 ? check.questions.length - 1 : next;
  });
  const [opened, setOpened] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [retryStart, setRetryStart] = useState(0);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const question = check.questions[position];
  const picks = answers[question.id] ?? [];
  const count = question.correct.length;
  const last = position === check.questions.length - 1;

  useEffect(() => {
    if (!active || !onStart || opened) return;
    const controller = new AbortController();
    setStartError(null);
    void onStart(stage, controller.signal).then((failure) => {
      if (controller.signal.aborted) return;
      if (failure) setStartError(failure);
      else setOpened(true);
    });
    return () => controller.abort();
  }, [active, onStart, opened, retryStart, stage]);

  function navigate(index: number) {
    setError(null);
    setPosition(index);
    requestAnimationFrame(() => questionHeading.current?.focus());
  }

  function select(value: string) {
    const selected = count === 1 ? [value] : picks.includes(value) ? picks.filter((pick) => pick !== value) : [...picks, value];
    setAnswers((current) => ({ ...current, [question.id]: selected }));
    setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (picks.length !== count) {
      setError(`Select exactly ${count} ${count === 1 ? "response" : "responses"} to continue.`);
      return;
    }
    if (!last) {
      navigate(position + 1);
      return;
    }
    setSubmitting(true);
    setError(null);
    const failure = await onSubmit(answers);
    if (!failure) clear();
    if (failure) {
      setSubmitting(false);
      setError(failure);
    }
  }

  if (onStart && !opened) return startError
    ? <><p role="alert">{startError}</p><button className="button button-outline" type="button"
      onClick={() => setRetryStart((current) => current + 1)}>Try again</button></>
    : <p role="status">Opening your study check…</p>;

  return (
    <form className="certification-form" onSubmit={submit}>
      <div className="question-position">
        <h4 ref={questionHeading} tabIndex={-1}>Question {position + 1} of {check.questions.length}</h4>
        <span id="response-count">{count === 1 ? "Select one response" : "Select two responses"}</span>
      </div>
      <fieldset key={question.id} aria-describedby="response-count">
        <legend>{question.prompt}</legend>
        {question.options.map(([value, label], index) => (
          <label className="answer-option" key={value}>
            <input type={count === 1 ? "radio" : "checkbox"} name={question.id} value={value}
              checked={picks.includes(value)} onChange={() => select(value)} />
            <span className="option-letter" aria-hidden="true">{String.fromCharCode(65 + index)}.</span><span>{label}</span>
          </label>
        ))}
      </fieldset>
      <div className="question-navigation">
        {position > 0 && <button className="button button-outline" type="button" onClick={() => navigate(position - 1)}><ArrowLeft size={16} aria-hidden="true" /> Previous</button>}
        <button className="button button-primary" type="submit" disabled={submitting}>
          {last ? (submitting ? "Submitting…" : "Submit answers") : "Next question"} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

function CheckReview({ check, attempt }: { check: SkillCheck; attempt: SkillAttempt }) {
  return (
    <>
      <p className="check-score"><strong>{gradeAttempt(check, attempt)} of {check.questions.length} correct</strong>
        <span>{dateFormat.format(attempt.submittedAt)}</span></p>
      <ul className="check-review">
        {check.questions.map((question) => {
          const { id, skill, options, correct, explanation } = question;
          const response = attempt.answers[id];
          const correctResponse = isCorrect(question, response);
          return (
            <li key={id}>
              <h4>{skill}</h4>
              <p className="decision-mark" data-correct={correctResponse}>{correctResponse ? "Correct" : "Needs review"}</p>
              <p className="submitted-answer"><strong>Your {response.length === 1 ? "response" : "responses"}</strong> · {options.filter(([value]) => response.includes(value)).map(([, label]) => label).join(" ")}</p>
              {!correctResponse && <p><strong>Correct {correct.length === 1 ? "response" : "responses"}</strong> · {options.filter(([value]) => correct.includes(value)).map(([, label]) => label).join(" ")}</p>}
              <p>{explanation}</p>
              <QuestionReport trackId="architect-foundations" version="july-2026" itemId={`${check.id}.${id}`} revision={evidenceFingerprint(question)} />
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function CertificationDialog({ dialog, page: requestedPage, progress, shiftComplete, sessionOnly, mission, missionRecord, missionComplete, currentGuide, onNavigate, onClose, onDispatch, onMissionStart, onMissionChange, onLens, onSubmit, onDispatchDebrief, startStudy, studyPending, studyError, retryStudy, studyDueAt, browserStudy }: {
  dialog: RefObject<HTMLDialogElement | null>;
  page: CertificationPage | null;
  progress: CertificationProgress;
  shiftComplete: boolean;
  sessionOnly: boolean;
  mission?: Mission | null;
  missionRecord?: MissionRecord;
  missionComplete?: boolean;
  currentGuide: boolean;
  onNavigate: (page: CertificationPage) => void;
  onClose: () => void;
  onDispatch: () => void;
  onMissionStart?: () => void;
  onMissionChange?: () => void;
  onLens: () => void;
  onSubmit: (stage: CheckStage, answers: Record<string, string[]>) => Promise<string | null>;
  onDispatchDebrief: () => Promise<string | null>;
  startStudy?: (stage: CheckStage, signal: AbortSignal) => Promise<string | null>;
  studyPending: boolean;
  studyError: string | null;
  retryStudy: () => void;
  studyDueAt: number | null;
  browserStudy?: BrowserStudy;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [now, setNow] = useState(() => Date.now());
  const [savingDebrief, setSavingDebrief] = useState(false);
  const [debriefError, setDebriefError] = useState(false);
  const completed = mission ? missionPreparationSteps(!!missionComplete, missionRecord) : dispatchPreparationSteps(progress, shiftComplete);
  const due = mission ? missionFollowupAt(missionRecord?.check) : studyDueAt ?? (progress.first ? followupAt(progress.first) : null);
  const unlocked = completed[3] || (due !== null && now >= due);
  const [debriefPage, checkPage, followupPage] = mission ? missionPages : dispatchPages;
  const available: CertificationPage[] = ["pathway", debriefPage, checkPage, followupPage];
  if (!mission) {
    if (progress.previousFirst) available.push("previous-first");
    if (progress.previousFollowup) available.push("previous-followup");
    if (browserStudy?.first) available.push("browser-first");
    if (browserStudy?.followup) available.push("browser-followup");
  }
  const page = requestedPage && (available.includes(requestedPage) ? requestedPage : "pathway");
  const stage = page === "first" || page === "followup" ? page : null;
  const previous = {
    "previous-first": progress.previousFirst, "previous-followup": progress.previousFollowup,
    "browser-first": browserStudy?.first, "browser-followup": browserStudy?.followup,
  };
  const earlier = page && Object.hasOwn(previous, page) ? page as keyof typeof previous : null;
  const earlierStage = earlier ? earlier.endsWith("-first") ? "first" : "followup" : null;
  const attempt = stage ? progress[stage] : earlier ? previous[earlier] : null;

  useEffect(() => {
    const element = dialog.current;
    if (!element || !page) return;
    if (!element.open) element.showModal();
    element.scrollTop = 0;
    heading.current?.focus({ preventScroll: true });
  }, [dialog, page, attempt]);

  useEffect(() => {
    if (!page) return;
    const refresh = () => setNow(Date.now());
    refresh();
    window.addEventListener("focus", refresh);
    const timer = due !== null && due > Date.now() ? window.setTimeout(refresh, due - Date.now()) : undefined;
    return () => {
      window.removeEventListener("focus", refresh);
      window.clearTimeout(timer);
    };
  }, [page, due]);

  const firstCheck = skillChecks.first;
  const followupCheck = skillChecks.followup;
  const reviewStage = stage ?? earlierStage;

  return (
    <dialog className="game-dialog certification-dialog" ref={dialog} aria-labelledby="certification-title"
      onClose={(event) => { if (!event.currentTarget.open) onClose(); }}>
      <header className="dialog-header">
        <GraduationCap size={23} aria-hidden="true" />
        <h2 id="certification-title" tabIndex={-1} ref={heading}>
          {attempt ? (earlierStage ? "Earlier practice results" : "Skill check results") : page === "mission-debrief" ? "Technical debrief"
            : page === "mission-check" ? "Practice questions" : page === "mission-followup" ? "7-day review"
              : stage ? (stage === "first" ? "Practice questions" : "7-day review") : "Steps toward the exam"}
        </h2>
        <button className="icon-button" type="button" onClick={() => dialog.current?.close()} aria-label="Close certification practice">
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className="dialog-body certification-body">
        {page && page !== "pathway" && <button className="certification-back" type="button" onClick={() => onNavigate("pathway")}>
          <ArrowLeft size={16} aria-hidden="true" /> Back to pathway
        </button>}
        {page === "pathway" && mission && <MissionPathway mission={mission} record={missionRecord} completed={completed} unlocked={unlocked}
          onNavigate={onNavigate} onStart={onMissionStart ?? onDispatch} onLens={onLens} />}
        {page === "pathway" && !mission && <Pathway progress={progress} browserStudy={browserStudy} completed={completed} unlocked={unlocked}
          onNavigate={onNavigate} onDispatch={onDispatch} onLens={onLens} />}
        {page === "debrief" && <Debrief seen={progress.debriefSeen} saving={savingDebrief} error={debriefError} onContinue={async () => {
          if (!progress.debriefSeen) {
            setSavingDebrief(true);
            const error = await onDispatchDebrief();
            setSavingDebrief(false);
            setDebriefError(!!error);
            if (error) return;
          }
          onNavigate("pathway");
        }} />}
        {attempt && reviewStage && <CheckReview check={checkForAttempt(reviewStage, attempt.checkId)} attempt={attempt} />}
        {!mission && stage && studyPending && <div>
          <p role={studyError ? "alert" : "status"}>{studyError ?? "Loading your study progress…"}</p>
          {studyError && <button className="button button-outline" type="button" onClick={retryStudy}>Try again</button>}
        </div>}
        {!mission && !studyPending && !progress.first && <div className="module-check-page" hidden={page !== "first"}>
          <div className="exam-scenario">
            <span className="small-label">Shared scenario</span>
            <h3>{firstCheck.title}</h3>
            <p>{firstCheck.context}</p>
          </div>
          <CheckForm check={firstCheck} stage="first" active={page === "first"} onStart={startStudy}
            onSubmit={(answers) => onSubmit("first", answers)} />
        </div>}
        {stage === "followup" && !studyPending && unlocked && !attempt && <>
          <div className="exam-scenario">
            <span className="small-label">Shared scenario</span>
            <h3>{followupCheck.title}</h3>
            <p>{followupCheck.context}</p>
          </div>
          <CheckForm check={followupCheck} stage="followup" onStart={startStudy}
            onSubmit={(answers) => onSubmit("followup", answers)} />
        </>}
        {page === "mission-debrief" && mission && <MissionDebrief mission={mission} record={missionRecord} complete={!!missionComplete} currentGuide={currentGuide}
          onComplete={() => onNavigate("pathway")} onChange={onMissionChange ?? (() => {})} />}
        {mission && <div key={mission.id} hidden={page !== "mission-check"}>
          <MissionTransfer mission={mission} record={missionRecord} onChange={onMissionChange ?? (() => {})} />
        </div>}
        {page === "mission-followup" && mission && unlocked && <MissionFollowup mission={mission} record={missionRecord} onChange={onMissionChange ?? (() => {})} />}
        {page === followupPage && !unlocked && <>
          <p>{due !== null ? `Your 7-day review opens ${dateFormat.format(due)}.` : `The 7-day review opens ${followupDays} days after you submit the practice questions.`}</p>
          {due === null && <button className="button button-outline" type="button" onClick={() => onNavigate(checkPage)}>
            {missionRecord?.check ? "Review practice questions" : "Open practice questions"} <ArrowRight size={16} aria-hidden="true" />
          </button>}
        </>}
        {page && <p className="certification-muted certification-storage" role="status">
          {mission ? "Practice progress is stored in this browser."
            : sessionOnly ? "This browser could not save your progress. Your responses are available until you leave or reload."
              : "Practice progress is stored in this browser."}
        </p>}
      </div>
    </dialog>
  );
}
