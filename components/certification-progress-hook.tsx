"use client";

import { ArrowRight, Check, GraduationCap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { progressScope, subscribeToProgress } from "../lib/progress-storage";
import { dispatchStudyRequest } from "../lib/supabase/study";
import type { DispatchStudy } from "../lib/supabase/study";
import { useAccount } from "./account";
import type { CheckStage } from "../lib/certification";
import { checkForAttempt, skillChecks } from "../lib/exam-practice";
import type { SkillCheck } from "../lib/exam-practice";
import {
  certificationKey, debriefStepIndex, dispatchPreparationSteps, emptyProgress, followupAt, followupDays, gradeAttempt, isCorrect, isDoingStep,
  nextPreparationStep, preparationProgress, readCertification, updateCertification,
} from "../lib/certification-progress";
import type { CertificationProgress, SkillAttempt } from "../lib/certification-progress";

// The City Dispatch study progress hook and the Progress button, apart from the certification dialog so the city can
// show progress on first paint and load the dialog (with its question content) later.

export function useCertificationProgress(shiftComplete: boolean) {
  const { ready, user } = useAccount();
  const userId = user?.id;
  const [progress, setProgress] = useState(emptyProgress);
  const [sessionOnly, setSessionOnly] = useState(false);
  const [study, setStudy] = useState<DispatchStudy | null>(null);
  const [studyError, setStudyError] = useState<string | null>(null);
  const [reloadStudy, setReloadStudy] = useState(0);
  const latest = useRef(emptyProgress);

  useEffect(() => {
    if (!ready) return;
    function restore() {
      const stored = readCertification() ?? emptyProgress;
      latest.current = stored;
      setProgress(stored);
      setSessionOnly(false);
    }
    restore();
    return subscribeToProgress((key, local) => {
      if (!local && (key === certificationKey || key === null)) restore();
    });
  }, [ready]);

  useEffect(() => {
    if (!ready || !userId || !shiftComplete) return;
    const controller = new AbortController();
    const restore = async () => {
      const response = await dispatchStudyRequest<DispatchStudy>("status", undefined, undefined, controller.signal);
      if (controller.signal.aborted) return;
      setStudyError(response.error);
      if (response.data) {
        const incoming = response.data;
        setStudy((current) => ({
          ...incoming,
          first: incoming.first ?? current?.first ?? null,
          followup: incoming.followup ?? current?.followup ?? null,
          dueAt: incoming.dueAt ?? current?.dueAt ?? null,
        }));
      }
    };
    void restore();
    window.addEventListener("focus", restore);
    return () => {
      controller.abort();
      window.removeEventListener("focus", restore);
    };
  }, [ready, userId, shiftComplete, reloadStudy]);

  const recordResult = useCallback((stage: CheckStage, result: SkillAttempt) => {
    setStudy((current) => current && {
      ...current,
      [stage]: result,
      dueAt: stage === "first" ? followupAt(result) : current.dueAt,
    });
  }, []);

  const startStudy = useCallback(async (stage: CheckStage, signal: AbortSignal) => {
    const response = await dispatchStudyRequest<{ result?: SkillAttempt }>("start", stage, undefined, signal);
    if (!signal.aborted && response.data?.result) recordResult(stage, response.data.result);
    return response.error;
  }, [recordResult]);

  async function update(action: Parameters<typeof updateCertification>[1]) {
    if (action.kind === "submit" && study?.eligible) {
      const scope = progressScope();
      const response = await dispatchStudyRequest<{ result: SkillAttempt }>("submit", action.stage, action.answers);
      if (progressScope() !== scope) return "Your account changed. Try again.";
      if (response.data?.result) recordResult(action.stage, response.data.result);
      return response.error;
    }
    const { progress: updated, saved, error } = await updateCertification(latest.current, action);
    if (!error) {
      latest.current = updated;
      setProgress(updated);
      setSessionOnly(!saved);
    }
    return error;
  }

  const displayProgress = study?.eligible ? {
    ...progress, first: study.first, followup: study.followup,
  } : progress;
  return {
    progress: displayProgress, sessionOnly, update,
    startStudy: study?.eligible ? startStudy : undefined,
    studyPending: !!userId && shiftComplete && !study,
    /** Whether the server accepts this learner's Dispatch outcome (null until asked). */
    eligible: study ? study.eligible : null,
    studyError,
    retryStudy: () => setReloadStudy((current) => current + 1),
    dueAt: study?.eligible ? study.dueAt : null,
    committedDispatchCheck: study?.eligible ? study.first : undefined,
    browserStudy: study?.eligible ? { first: progress.first, followup: progress.followup } : undefined,
  };
}


/**
 * Progress where the work happens (a building's shift panel): the steps done, the next step on the way to the exam with a
 * button straight to it, and room for an offer tied to the work just done (e.g. exam-style questions after a shift).
 * `page: null` marks a step done in this place itself, so there is nowhere else to open. `steps` is index-matched to
 * `completed` (modulePreparationSteps); the debrief entry is not a step here, only a plain link once the mission is held.
 */
export function ModuleProgressCard<P extends string>({ completed, steps, onOpen, pathway, stages, skills, children }: {
  completed: readonly boolean[];
  steps: readonly { label: string; page: P | null }[];
  onOpen: (page: P) => void;
  /** The page with every step. */
  pathway: P;
  /** A building mission's own stages, which together make the first step: shown while that step is under way, so a day
   *  by hand or a finished setup visibly moves you on. */
  stages?: readonly { name: string; done: boolean }[];
  /** The exam skills this mission trains and where you stand on each: shown first, with the steps as the route below. */
  skills?: ReactNode;
  children?: ReactNode;
}) {
  // The next step is always something to do; the debrief is reading, so it's a plain link below, never the next step.
  const [count, total] = preparationProgress(completed);
  const nextIndex = nextPreparationStep(completed);
  const next = nextIndex < 0 ? null : steps[nextIndex];
  const debrief = steps[debriefStepIndex];
  const staging = nextIndex === 0 && stages?.length ? stages : null;
  const nextStage = staging ? staging.findIndex(({ done }) => !done) : -1;
  return <section className="module-progress-card" aria-label="Your progress toward the exam">
    {skills && <header><strong>Your exam skills</strong></header>}
    {skills}
    <header data-steps={skills ? "" : undefined}>
      <GraduationCap size={17} aria-hidden="true" />
      <strong>{skills ? "Your path to exam-ready" : "Progress"}</strong>
      {/* In words, with the unit: "0/4" beside two ticked stages read as a contradiction (the stages together are step 1),
          and a bare "1 of 3 done" left open what the 3 were (the steps to exam-ready below, not the mission's stages). */}
      <span className="module-progress-count">{staging ? `Step 1 of ${total}${skills ? "" : " to exam-ready"}`
        : `${count} of ${total} steps ${skills ? "done" : "to exam-ready"}`}</span>
      <button className="button button-text" type="button" aria-haspopup="dialog" onClick={() => onOpen(pathway)}>See every step</button>
    </header>
    <ol className="module-progress-meter" aria-label={`${count} of ${total} steps done`}>
      {completed.map((done, index) => isDoingStep(index) && <li key={index} data-done={done || undefined}
        style={staging && index === 0 ? { "--part": `${staging.filter(({ done: stage }) => stage).length / staging.length * 100}%` } as CSSProperties : undefined} />)}
    </ol>
    {staging && <ol className="module-progress-stages" aria-label="This mission's stages">
      {staging.map(({ name, done }, index) => <li key={name} data-done={done || undefined} data-next={index === nextStage || undefined}>
        {done ? <Check size={13} aria-label="Done" /> : <span aria-hidden="true">{index + 1}</span>}{name}
      </li>)}
    </ol>}
    <div className="module-progress-next">
      <span><small>{next ? "Next on your way to the exam" : "Every step done"}</small><strong>{next ? staging && nextStage >= 0 ? `Stage ${nextStage + 1} of ${staging.length}: ${staging[nextStage].name}` : next.label : "Keep doing missions: skills you've shown come back on a slower schedule."}</strong></span>
      {next?.page && <button className="button button-outline" type="button" aria-haspopup="dialog" onClick={() => onOpen(next.page!)}>Open <ArrowRight size={15} aria-hidden="true" /></button>}
    </div>
    {/* Once the mission is held, what it trained in exam terms, for whoever wants to read it: offered, never the next step. */}
    {completed[0] && debrief?.page && <button className="button button-text" type="button" aria-haspopup="dialog" onClick={() => onOpen(debrief.page!)}>
      {debrief.label}{completed[debriefStepIndex] && <Check size={14} aria-label="Read" />}
    </button>}
    {children}
  </section>;
}

export function ModuleProgressButton({ completed, onOpen }: { completed: readonly boolean[]; onOpen: () => void }) {
  const [count, total] = preparationProgress(completed);
  return <button className="button button-outline module-progress-button" type="button" aria-haspopup="dialog"
    aria-label={`Progress, ${count} of ${total} steps`} onClick={onOpen}>
    <GraduationCap size={17} aria-hidden="true" />
    <span>Progress</span>
    <span className="module-progress-count" aria-hidden="true">{count}/{total}</span>
  </button>;
}

