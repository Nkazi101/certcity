import { ArrowRight, Check, ChevronDown, Clock3, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { RefObject } from "react";
import { places } from "../../lib/world";
import { previewConversations } from "../../lib/city-dialogue";
import { IllustratedPortrait } from "../illustrated-portrait";
import { trackPracticeHref, tracks, trackTitle } from "../../lib/claude/blueprints";
import { availableProviders } from "../../lib/certifications/providers";
import { decemberVersion, examGuideLabel } from "../../lib/claude/december-blueprints";
import { readReadiness, readinessKey } from "../../lib/claude/readiness";
import { objectiveCoverage } from "../../lib/claude/curriculum";
import { guideCityHref } from "../../lib/claude/curriculum/city-guide";
import { subscribeToProgress } from "../../lib/progress-storage";
import type { Track } from "../../lib/claude/blueprints";
import { missionMappings } from "../../lib/claude/missions";
import type { Mission } from "../../lib/claude/missions";
import { missingExpertise, missionCompleted, missionFollowupAt, portfolioEvidence, unmetMissions } from "../../lib/claude/pathway";
import type { PortfolioRecords } from "../../lib/claude/pathway";

export function CityCertificationDialog({ dialog, selected, onSelect }: {
  dialog: RefObject<HTMLDialogElement | null>;
  selected: Track | null;
  onSelect: (track: Track) => void;
}) {
  return (
    <dialog ref={dialog} className="game-dialog city-certifications" aria-labelledby="city-certifications-title">
      <header className="dialog-header">
        <h2 id="city-certifications-title">Choose your exam</h2>
        <button className="icon-button" type="button" aria-label="Close exam list" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
      </header>
      <div className="dialog-body">
        {availableProviders.map((provider) => <section key={provider.id} aria-labelledby={`provider-${provider.id}`}>
          <h3 className="city-provider-heading" id={`provider-${provider.id}`}>{provider.name}</h3>
          <ul className="city-certification-list city-exam-list">
            {tracks.filter((track) => track.provider === provider.id).map((track) => (
              <li key={track.id}>
                <button type="button" onClick={() => onSelect(track)} aria-current={selected?.id === track.id ? "true" : undefined}>
                  <span>
                    <span className="city-exam-name"><strong>{track.role} {track.level}</strong> <span className="city-exam-code">{track.code}</span></span>
                    <span className="city-track-description">{track.description}</span>
                  </span>
                  {selected?.id === track.id ? <span className="city-exam-current"><Check size={16} aria-hidden="true" /> Yours</span> : <ArrowRight size={18} aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ul>
        </section>)}
        <ExamFit onSelect={onSelect} />
        <Link className="button button-text city-study-link" href="/certifications">Browse the catalog</Link>
      </div>
    </dialog>
  );
}

const fitQuestions = [
  { id: "code", text: "Do you write code that calls an AI model, or configure tools like Claude Code?" },
  { id: "design", text: "Do you design how agents, tools and data fit together for a team or product?" },
  { id: "lead", text: "Do you decide how AI rolls out across an organization: budgets, governance, vendors?" },
] as const;

/**
 * Three yes/no questions that point to an exam, for people who don't know the codes. Provider-neutral: it recommends by
 * each track's audience, so other providers' exams can join the list without new logic.
 */
function ExamFit({ onSelect }: { onSelect: (track: Track) => void }) {
  const [answers, setAnswers] = useState<Partial<Record<(typeof fitQuestions)[number]["id"], boolean>>>({});
  const answered = fitQuestions.every(({ id }) => answers[id] !== undefined);
  const audience = answers.lead ? "lead" : answers.design ? "design" : answers.code ? "code" : "use";
  // When two exams share an audience (CCDV-F and CCDV-P both serve people who write code), recommend the Foundations one.
  const pick = availableProviders.flatMap((provider) => tracks.filter((track) => track.provider === provider.id && track.audience === audience))
    .sort((left, right) => Number(left.level !== "Foundations") - Number(right.level !== "Foundations"))[0];
  return <details className="conversation-file city-exam-fit">
    <summary>Not sure which one fits you?</summary>
    <form onSubmit={(event) => event.preventDefault()}>
      {fitQuestions.map(({ id, text }) => <fieldset key={id}>
        <legend>{text}</legend>
        <label><input type="radio" name={`fit-${id}`} checked={answers[id] === true} onChange={() => setAnswers({ ...answers, [id]: true })} /> Yes</label>
        <label><input type="radio" name={`fit-${id}`} checked={answers[id] === false} onChange={() => setAnswers({ ...answers, [id]: false })} /> No</label>
      </fieldset>)}
    </form>
    {answered && pick && <p role="status" className="city-exam-fit-result">
      Start with <strong>{pick.code} · {pick.role} {pick.level}</strong>. {audience === "use" ? "It needs no coding, and it’s the usual first exam for students and people new to Claude." : "You can still begin with Associate if you’re new to Claude."}{" "}
      <button type="button" className="button button-outline" onClick={() => onSelect(pick)}>Choose {pick.code}</button>
    </p>}
  </details>;
}

export function MissionJournal({ dialog, track, records, legacy, progress, currentGuide = false, requestedMission, dispatchDueAt, onMission, onStudy, onChangeTrack, onToggleProgress }: {
  dialog: RefObject<HTMLDialogElement | null>;
  track: Track;
  records: PortfolioRecords;
  legacy: ReadonlySet<string>;
  progress: boolean;
  currentGuide?: boolean;
  requestedMission?: string | null;
  onMission: (mission: Mission) => void;
  onStudy: (mission: Mission, page: "check" | "followup") => void;
  dispatchDueAt?: number | null;
  onChangeTrack: () => void;
  onToggleProgress?: () => void;
}) {
  const [now, setNow] = useState(0);
  const [guidePracticed, setGuidePracticed] = useState<string[]>([]);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    const journal = dialog.current;
    journal?.addEventListener("toggle", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      journal?.removeEventListener("toggle", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [dialog]);
  useEffect(() => {
    if (!currentGuide) return;
    const refresh = () => setGuidePracticed(readReadiness(track)?.guide ?? []);
    refresh();
    return subscribeToProgress((key) => { if (key === readinessKey(track) || key === null) refresh(); });
  }, [currentGuide, track]);
  useEffect(() => {
    const journal = dialog.current;
    if (!requestedMission || !journal) return;
    if (!journal.open) journal.showModal();
    const frame = requestAnimationFrame(() => {
      const row = document.getElementById(`journal-${requestedMission}`);
      row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [dialog, requestedMission]);
  const evidence = portfolioEvidence(track, records, legacy);
  const schedule = evidence.missions.flatMap((mission) => {
    const record = records[mission.id];
    const due = mission.kind === "dispatch" ? dispatchDueAt : record?.followup ? null : missionFollowupAt(record?.check);
    return due ? [{ mission, due }] : [];
  }).sort((left, right) => left.due - right.due);
  const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
  const total = track.domains.reduce((sum, domain) => sum + domain.objectives.length, 0);
  const available = evidence.missions.filter((mission) => !unmetMissions(mission, records, legacy).length && !missingExpertise(mission, records).length && !missionCompleted(mission, records, legacy));
  const completed = evidence.completed;
  const locked = evidence.missions.filter((mission) => !missionCompleted(mission, records, legacy) && (unmetMissions(mission, records, legacy).length || missingExpertise(mission, records).length));
  const heading = progress ? "Progress" : "Missions";
  const next = available[0];
  const portraitOf = (placeId: string) => previewConversations[placeId as keyof typeof previewConversations]?.portrait;

  /** One mission: the person who needs you, what they need, and where. The row is the button (GOV.UK task list). */
  function rows(items: readonly Mission[], showLocked = false) {
    return <ul className="journal-list">
      {items.map((mission) => {
        const place = places.find(({ id }) => id === mission.place)!;
        const unmet = unmetMissions(mission, records, legacy);
        const done = missionCompleted(mission, records, legacy);
        const missing = missingExpertise(mission, records);
        const reviewMissions = completed.filter((candidate) => candidate.id !== mission.id &&
          missionMappings(candidate).some(({ objective }) => missing.includes(objective)));
        const blockers = unmet.length ? `Easier after ${unmet.map(({ title }) => title).join(" and ")}` :
          `Easier after the practice questions for ${missing.join(", ")}`;
        const draft = !showLocked && (records[mission.id]?.caseDraft || records[mission.id]?.workDraft || (!records[mission.id]?.casework && records[mission.id]?.draft));
        return <li key={mission.id} id={`journal-${mission.id}`} tabIndex={requestedMission === mission.id ? -1 : undefined} data-done={done || undefined}>
          <button type="button" className="journal-row" onClick={() => onMission(mission)}>
            <IllustratedPortrait className="journal-portrait" id={portraitOf(place.id)} name={place.person} />
            <span className="journal-copy">
              <strong>{mission.title}</strong>
              <small>{place.person} · {place.shortName}{draft && " · In progress"}</small>
              {showLocked && <small className="journal-hint">{blockers}</small>}
            </span>
            <span className="journal-status">{done ? <><Check size={16} aria-hidden="true" /> Done</> : <ArrowRight size={18} aria-hidden="true" />}</span>
          </button>
          {showLocked && !unmet.length && !!reviewMissions.length && <div className="mission-blocker-links">
            {reviewMissions.map((entry) => <button className="button button-outline" type="button" key={entry.id}
              onClick={() => onMission(entry)}>Revisit {entry.title}</button>)}
          </div>}
        </li>;
      })}
    </ul>;
  }

  /** Two measures kept apart (coverage and accuracy), never blended into one score. */
  const meter = (practiced: number, right: number, of: number, label: string) => <span className="journal-meter" role="img"
    aria-label={`${label}: ${practiced} of ${of} practiced in the city, ${right} right first time`}>
    <span style={{ width: `${of ? (practiced / of) * 100 : 0}%` }} />
    <span style={{ width: `${of ? (right / of) * 100 : 0}%` }} />
  </span>;

  return (
    <dialog ref={dialog} className="game-dialog mission-journal" aria-labelledby="mission-journal-title">
      <header className="dialog-header journal-header">
        <div className="journal-heading">
          <p className="small-label">{trackTitle(track)}</p>
          <h2 id="mission-journal-title">{heading}</h2>
        </div>
        {onToggleProgress && <div className="segmented" role="group" aria-label="Show">
          <button type="button" aria-pressed={!progress} onClick={() => progress && onToggleProgress()}>Missions</button>
          <button type="button" aria-pressed={progress} onClick={() => !progress && onToggleProgress()}>Progress</button>
        </div>}
        <button className="icon-button" type="button" aria-label={`Close ${heading.toLowerCase()}`} onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
      </header>
      <div className="dialog-body mission-journal-body">
        {/* The numbers that matter, as a sentence, with one meter: not a row of stat tiles. */}
        <div className="journal-summary">
          <p><strong>{completed.length} of {evidence.missions.length}</strong> missions done. <strong>{evidence.applied.size} of {total}</strong> exam objectives
            {currentGuide ? " from the July guide" : ""} practiced in the city, <strong>{evidence.demonstrated.size}</strong> right first time.</p>
          {meter(evidence.applied.size, evidence.demonstrated.size, total, "All objectives")}
          <p className="journal-guide">{examGuideLabel(track, currentGuide ? decemberVersion : undefined)}</p>
        </div>
        {!!schedule.length && <details className="journal-section" open={schedule[0].due <= now}>
          <summary><span><strong>7-day reviews</strong><small>
            {schedule.filter(({ due }) => due <= now).length} ready, {schedule.filter(({ due }) => due > now).length} coming up
          </small></span><ChevronDown size={18} aria-hidden="true" /></summary>
          <ul className="journal-plain">
            {schedule.map(({ mission, due }) => <li key={mission.id}><span>{mission.title}</span>
              <button type="button" className="button button-outline" onClick={() => onStudy(mission, "followup")} disabled={due > now}>
                {due <= now ? "Start review" : timeFormat.format(due)}
              </button></li>)}
          </ul>
        </details>}
        {progress ? <>
          {currentGuide && <section className="city-guide-progress" aria-labelledby="city-guide-progress-title">
            <h3 id="city-guide-progress-title">Current exam guide practice</h3>
            {objectiveCoverage(track, decemberVersion).map(({ id, title, skills }) => <details className="journal-section" key={id}>
              <summary><span><strong>{title}</strong><small>{skills.filter(({ id }) => guidePracticed.includes(id)).length} of {skills.length} practiced</small></span><ChevronDown size={18} aria-hidden="true" /></summary>
              <ul className="journal-plain">{skills.map(({ id, title, missions }) => <li key={id}>
                <span>{title}</span>{missions[0] && <a href={guideCityHref(track.id, missions[0].id, id)}>Practice in the city</a>}
              </li>)}</ul>
            </details>)}
            <h3>July city records</h3>
          </section>}
          <p className="journal-legend"><span data-key="practiced" /> Practiced in the city <span data-key="right" /> Right first time</p>
          {evidence.domains.map((domain) => {
            const codes = domain.objectives.map((_, i) => `${domain.id}.${i + 1}` as const);
            const practiced = codes.filter((code) => evidence.applied.has(code)).length;
            const right = codes.filter((code) => evidence.demonstrated.has(code)).length;
            const recalled = codes.filter((code) => evidence.retained.has(code)).length;
            return <details className="journal-section journal-domain" key={domain.id}>
              <summary>
                <span>
                  <strong>{domain.title}</strong>
                  <small>{domain.weight}% of the exam · {practiced} of {codes.length} practiced, {right} right first time{recalled ? `, ${recalled} recalled a week later` : ""}</small>
                  {meter(practiced, right, codes.length, domain.title)}
                </span>
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <ul className="journal-plain">
                {domain.objectives.map((name, index) => {
                  const code = `${domain.id}.${index + 1}` as const;
                  const review = completed.find((mission) => missionMappings(mission).some(({ objective }) => objective === code) &&
                    (records[mission.id]?.check || mission.kind === "dispatch" && evidence.assessed.has(code)));
                  return <li key={code}><span><span className="journal-code">{code}</span> {name}</span>{review && evidence.assessed.has(code) && !evidence.demonstrated.has(code)
                    ? <button type="button" className="button button-outline" onClick={() => onStudy(review, "check")}>Review questions</button>
                    : <span className="journal-state" data-state={evidence.demonstrated.has(code) ? "right" : evidence.applied.has(code) ? "practiced" : undefined}>
                      {evidence.demonstrated.has(code) ? "Right first time" : evidence.applied.has(code) ? "Practiced" : "Not yet"}</span>}</li>;
                })}
              </ul>
            </details>;
          })}
        </> : <>
          {next ? <section className="journal-next" aria-labelledby="journal-next-title">
            <h3 id="journal-next-title">Up next</h3>
            {(() => {
              const place = places.find(({ id }) => id === next.place)!;
              return <div className="journal-feature">
                <IllustratedPortrait className="journal-feature-portrait" id={portraitOf(place.id)} name={place.person} />
                <div>
                  <p className="journal-feature-who">{place.person} · {place.shortName}</p>
                  <p className="journal-feature-title">{next.title}</p>
                  <button type="button" className="button button-primary" onClick={() => onMission(next)}>Start mission <ArrowRight size={16} aria-hidden="true" /></button>
                </div>
              </div>;
            })()}
            {available.length > 1 && rows(available.slice(1))}
          </section> : <p className="journal-empty">Every mission open to you is done. Later missions are below, and the practice exam is ready when you are.</p>}
          {!!locked.length && <details className="journal-section" open={locked.some(({ id }) => requestedMission === id) || undefined}>
            <summary><span><strong>Later missions</strong><small>{locked.length} more · open any time</small></span><ChevronDown size={18} aria-hidden="true" /></summary>
            {rows(locked, true)}
          </details>}
          {!!completed.length && <details className="journal-section">
            <summary><span><strong>Done</strong><small>{completed.length} {completed.length === 1 ? "mission" : "missions"}</small></span><ChevronDown size={18} aria-hidden="true" /></summary>
            {rows(completed)}
          </details>}
        </>}
        <footer className="journal-footer">
          <Link className="button button-text" href={trackPracticeHref(track)} prefetch={false}>Practice exams and lessons</Link>
          <button type="button" className="button button-text" onClick={onChangeTrack}>Switch exam</button>
        </footer>
      </div>
    </dialog>
  );
}
