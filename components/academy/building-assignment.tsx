import { useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { BookOpen } from "lucide-react";
import type { ReplayCase } from "../../lib/claude/assignments";
import type { Mission } from "../../lib/claude/missions";
import type { MissionExperience } from "../../lib/claude/mission-experiences";
import type { AssignmentWork, AssignmentWorkId } from "../../lib/claude/assignment-work";
import { saveAssignmentWork, saveCaseBriefSeen, saveMissionBriefed, saveMissionInterview } from "../../lib/claude/pathway";
import type { MissionRecord } from "../../lib/claude/pathway";
import type { MissionRoomReplay } from "../../lib/scene/renderer";
import { ConversationAction, ConversationFrame } from "../city-conversation";
import { AssignmentWorkArea } from "./assignment-work";
import { caseworkFor } from "../../lib/claude/cases";
import { sourcesForSection, stationPlace, workstationBrief } from "../../lib/claude/cases/presentation";
import { CaseWorkbench, WorkstationDirections } from "./case-workbench";
import { labFor } from "../../lib/labs";
import { LabBench } from "./lab-bench";
import { focusPlanFor } from "../../lib/labs/focus-plans";
import { FocusedBench } from "./focused-bench";
import { CityGuidePractice } from "./city-guide-practice";
import { MissionOrientation } from "./mission-orientation";
import { Glossed, GlossaryScope } from "../glossary/peek";
import type { TrackId } from "../../lib/claude/blueprints";

/** "briefing" is the arrival scene: the lead person greets the learner, hands over to the second, then sends them to the station. */
export type BuildingStation = "briefing" | "stakeholder-0" | "stakeholder-1" | "work" | "evidence" | "guide";

const firstName = (name: string) => name.split(" ")[0];

export function BuildingAssignmentDialog({ mission, id, experience, station, dialog, record, caseFiles, onClose, onChange, onSaved, onWork, onLegacyReplay, moduleProgress, objective, onRoomReplay, onLabResult }: {
  onLabResult?: (passed: boolean | null) => void;
  mission: Mission;
  id?: AssignmentWorkId;
  caseFiles?: readonly ReplayCase[];
  experience: MissionExperience;
  station: BuildingStation;
  dialog: RefObject<HTMLDialogElement | null>;
  record?: MissionRecord;
  onClose: () => void;
  onChange: () => void;
  onSaved: () => void;
  onWork: () => void;
  onLegacyReplay?: () => void;
  moduleProgress: ReactNode;
  objective?: string;
  onRoomReplay: (replay: MissionRoomReplay, preview: HTMLCanvasElement) => void;
}) {
  const [draft, setDraft] = useState(record?.workDraft);
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const pending = useRef<Promise<unknown>>(Promise.resolve());
  const person = experience.interviews[station === "stakeholder-1" ? 1 : 0];
  const answered = asked || !!record?.interviewed?.includes(person.id);
  // A learn-by-doing lab replaces the casework station for its mission; casework stays the fallback.
  const lab = labFor(mission.id);
  // A lab with a focus plan opens as the focused bench (one objective at a time). ?bench=full shows the full bench, with a
  // switch between the two for comparison; both read and write the same lab record.
  const plan = lab ? focusPlanFor(lab.id) : undefined;
  const [benchMode, setBenchMode] = useState<"focused" | "full">(() =>
    plan && !(typeof window !== "undefined" && new URLSearchParams(window.location.search).get("bench") === "full") ? "focused" : "full");
  const [compare] = useState(() => !!plan && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("bench") === "full");
  const exercise = caseworkFor(mission.id);
  const brief = workstationBrief(mission.id);
  const place = stationPlace(mission.id);
  // The briefing starts with whoever speaks for the station (the lab's speaker), then turns to the other person.
  const leadIndex = Math.max(0, experience.interviews.findIndex(({ name }) => name === lab?.speaker));
  const lead = experience.interviews[leadIndex];
  const second = experience.interviews[1 - leadIndex];
  // A first briefing interrupted by a reload picks up after the last answer heard; a replay starts from the top.
  const [beat, setBeat] = useState(() => record?.briefed ? 0
    : record?.interviewed?.includes(second.id) ? 3 : record?.interviewed?.includes(lead.id) ? 1 : 0);
  const briefingLines = [lead.opening, lead.reply, second.opening, second.reply] as const;
  const speaker = station === "briefing" ? (beat < 2 ? lead : second) : person;
  const heard = experience.interviews.filter(({ id: who }) => record?.interviewed?.includes(who));
  const notes = heard.length > 0 && <details className="conversation-file" open>
    <summary>What {heard.map(({ name }) => firstName(name)).join(" and ")} told you</summary>
    {heard.map(({ id: who, name, reply }) => <p key={who}><strong>{name}</strong> · {reply}</p>)}
  </details>;
  const [labBriefSeen] = useState(() => !!record?.briefSeen);
  const labOpen = station === "work" && !exercise && !!id;

  // Lab directions stay open on the first visit and collapse to a chip on small screens after that.
  useEffect(() => {
    if (labOpen && !labBriefSeen) void saveCaseBriefSeen(mission);
  }, [labOpen, labBriefSeen, mission]);

  function change(work: AssignmentWork) {
    if (mission.kind !== "workbench") return;
    setDraft(work);
    setError(false);
    pending.current = pending.current.then(async () => {
      const response = await saveAssignmentWork(mission, work);
      setError(!response?.saved);
    });
  }

  async function save(work: AssignmentWork) {
    if (busy || mission.kind !== "workbench") return;
    setBusy(true);
    await pending.current;
    const response = await saveAssignmentWork(mission, work, true);
    setBusy(false);
    setError(!response?.saved);
    if (response?.saved) {
      onChange();
      onSaved();
    }
  }

  async function ask() {
    if (busy) return;
    setAsked(true);
    setBusy(true);
    const response = await saveMissionInterview(mission, person.id);
    setBusy(false);
    setError(!response?.saved);
    onChange();
  }

  function hear(who: typeof lead, next: number) {
    setBeat(next);
    pending.current = pending.current.then(() => saveMissionInterview(mission, who.id)).then((response) => setError(!response?.saved));
  }

  function finishBriefing() {
    pending.current = pending.current.then(() => saveMissionBriefed(mission));
    void pending.current.then(() => { onChange(); onWork(); });
  }

  const evidence = mission.kind === "workbench"
    ? mission.decisions.map(({ objective, station: name, evidence }) => ({ id: objective, name, evidence }))
    : caseFiles ?? [];
  const firstSource = exercise && sourcesForSection(mission.id, exercise, 0)[0]?.[0];

  const stationWork = station === "work" || station === "evidence" || station === "guide";
  return <ConversationFrame dialog={dialog} title={station === "work" ? mission.title : station === "evidence" ? "Mission file" : station === "guide" ? "Exam guide practice" : experience.room}
    name={speaker.name} role={speaker.role} portrait={speaker.portrait}
    speaking={station === "briefing" ? briefingLines[beat] : answered ? person.reply : person.opening}
    moduleProgress={moduleProgress}
    step={stationWork ? station : station === "briefing" ? `briefing-${beat}` : answered ? "answer" : "opening"}
    variant={stationWork ? "workbench" : "conversation"}
    room={stationWork ? experience.room : undefined}
    onClose={() => {
      // Closing the briefing early still counts as having had it: the room then opens on the station.
      if (station === "briefing") pending.current = pending.current.then(() => saveMissionBriefed(mission));
      onClose();
      void pending.current.then(onChange);
    }}>
    <GlossaryScope track={mission.track as TrackId}>
    {station === "briefing" ? <>
      {/* Before anyone talks shop: where you are, what Claude does here, what you're here for. */}
      <MissionOrientation missionId={mission.id} fallback={mission.brief} compact={beat > 0} />
      <div className="conversation-line" aria-live="polite" tabIndex={-1}>
        <p><Glossed text={briefingLines[beat]} /></p>
        {beat === 1 && <p className="conversation-handoff">{firstName(second.name)} has the rest of it.</p>}
        {beat === 3 && <p className="conversation-handoff"><strong>{firstName(lead.name)}:</strong> Everything we pulled is at {place}, with notes from both of us.</p>}
      </div>
      <div className="conversation-actions">
        {beat === 0 && <ConversationAction onClick={() => hear(lead, 1)}>{lead.question}</ConversationAction>}
        {beat === 1 && <ConversationAction primary onClick={() => setBeat(2)}>Hear from {firstName(second.name)}</ConversationAction>}
        {beat === 2 && <ConversationAction onClick={() => hear(second, 3)}>{second.question}</ConversationAction>}
        {beat === 3 && <ConversationAction primary onClick={finishBriefing}>Go to {place}</ConversationAction>}
        {beat < 3 && <button type="button" className="button button-text conversation-skip" onClick={finishBriefing}>Skip to {place}</button>}
      </div>
    </>
    : station === "guide" ? <CityGuidePractice mission={mission} objective={objective} />
    : station === "work" && lab && plan && benchMode === "focused" ? <>{compare && <BenchSwitch mode={benchMode} onChange={setBenchMode} />}
      <FocusedBench key={record?.lab?.mastery.cycle ?? 0} mission={mission} lab={lab} plan={plan} record={record} onRunResult={onLabResult}
        onChange={onChange} onSaved={onSaved} beforeClose={(write) => { pending.current = write; }}
        legacyReplay={onLegacyReplay && <button type="button" className="button button-text" onClick={onLegacyReplay}>Open work from the earlier version</button>} /></>
    : station === "work" && lab ? <>{compare && <BenchSwitch mode={benchMode} onChange={setBenchMode} />}<LabBench mission={mission} lab={lab} record={record} onRunResult={onLabResult}
      onChange={onChange} onSaved={onSaved} beforeClose={(write) => { pending.current = write; }} notes={notes}
      legacyReplay={onLegacyReplay && <button type="button" className="button button-text" onClick={onLegacyReplay}>Open work from the earlier version</button>} /></>
    : station === "work" && exercise ? <CaseWorkbench mission={mission} exercise={exercise} record={record}
      speaker={lead.name} notes={notes}
      onChange={onChange} onSaved={onSaved} onRoomReplay={onRoomReplay} beforeClose={(write) => { pending.current = write; }}
      legacyReplay={onLegacyReplay && <button type="button" className="button button-text" onClick={onLegacyReplay}>Open work from the earlier version</button>} />
    : station === "work" && id ? <>
      <MissionOrientation missionId={mission.id} fallback={brief?.problem ?? mission.brief} />
      {brief && <WorkstationDirections brief={brief} showProblem collapsed />}
      <AssignmentWorkArea id={id} draft={draft} savedWork={record?.work} busy={busy} change={change} save={(work) => void save(work)} />
      <details className="conversation-file assignment-work-notes">
        <summary><BookOpen size={16} aria-hidden="true" /> Mission notes</summary>
        <p>{mission.brief}</p>
        {experience.interviews.map((interview) => <section key={interview.id}>
          <h4>{interview.name}</h4>
          {record?.interviewed?.includes(interview.id) ? <p><Glossed text={interview.reply} /></p> : <p><Glossed text={interview.opening} /> <small>Talk to {interview.name.split(" ")[0]} in the room for their notes.</small></p>}
        </section>)}
      </details>
    </> : station === "evidence" ? <section className="building-case-file" aria-label={mission.title}>
      <header><BookOpen size={22} aria-hidden="true" /><div><h3>{mission.title}</h3></div></header>
      <MissionOrientation missionId={mission.id} fallback={experience.arrival} />
      {lab ? lab.documents.map(({ id: doc, title, text, format }, index) => <details className="conversation-file" key={doc} open={index === 0}>
        <summary>{title}</summary>{format ? <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: ".78rem" }}><Glossed text={text} /></pre> : <p><Glossed text={text} /></p>}
      </details>) : exercise ? exercise.references.map(([name, facts]) => <details className="conversation-file" key={name} open={name === firstSource}>
        <summary>{name}</summary><p><Glossed text={facts} /></p>
      </details>) : evidence.map(({ id, name, evidence: facts }) => <details className="conversation-file" key={id}>
        <summary>{name}</summary><p><Glossed text={facts} /></p>
      </details>)}
      {notes}
      <ConversationAction primary onClick={onWork}>Go to {place}</ConversationAction>
    </section> : <>
      <MissionOrientation missionId={mission.id} fallback={mission.brief} compact />
      <div className="conversation-line" aria-live="polite" tabIndex={-1}>
        <p><Glossed text={answered ? person.reply : person.opening} /></p>
      </div>
      <div className="conversation-actions">
        {!answered && <ConversationAction onClick={() => void ask()}>{person.question}</ConversationAction>}
        <ConversationAction primary disabled={busy} onClick={onWork}>Go to {place}</ConversationAction>
      </div>
    </>}
    </GlossaryScope>
    {error && <p className="academy-error" role="alert">This browser could not save your changes.</p>}
  </ConversationFrame>;
}

/** Comparison only (?bench=full): flip between the focused bench and the full one. Both use the same lab record. */
function BenchSwitch({ mode, onChange }: { mode: "focused" | "full"; onChange: (mode: "focused" | "full") => void }) {
  return <div className="bench-switch" role="group" aria-label="Bench version">
    <button type="button" aria-pressed={mode === "focused"} onClick={() => onChange("focused")}>Focused</button>
    <button type="button" aria-pressed={mode === "full"} onClick={() => onChange("full")}>Full bench</button>
  </div>;
}
