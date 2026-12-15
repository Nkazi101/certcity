"use client";

// The Old Courthouse's permit counter as a pneumatic tube room (lib/missions/permit-tubes.ts; the pack is
// lib/missions/packs/permit-intake.ts, the work screen's words lib/missions/permit-words.ts). Claude asks for lookups and
// the counter's code sends each down a tube, tagged with its tool_use_id; the capsules come back in any order. By hand
// (layout A, the conversation box over the room) the learner checks the rack the old counter filled in landing order,
// fixes it if it needs it, and answers how the set goes up to Claude; decides whether an acknowledgment may go out (the
// OUTBOX or the HOLD spike, marked in the room); chooses where a picked-up file's history comes from (the two FILES
// drawers); and decides who picks an application's lookups (the counter's code or Claude). Then the tube plan sets the
// counter's standing procedure one page at a time and a normal morning runs on it, and permit day runs twenty-nine
// applications on it beside the old counter, after a guess. The tube room answers in 3D (lib/scene/tubes-room.ts).
// `?work=panel` keeps the older panel.
import { fingerprint } from "../lib/activity-drafts";
import { localDate } from "../lib/shifts/engine";
import { useActivityDraft, useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { tracks } from "../lib/claude/blueprints";
import { decemberBlueprint, decemberVersion } from "../lib/claude/december-blueprints";
import { readReadiness } from "../lib/claude/readiness";
import { decemberGuideStart, guideForExamDate, readExamDate } from "../lib/exam-date";
import { arranged } from "../lib/missions/arrange";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { applicationFor, consequence, first, judgeRack, lateOf, momentFor, offices, permitIntake, procedurePaper, statusOf, toolOf } from "../lib/missions/packs/permit-intake";
import type { Concept, Moment, Office, Route, Status } from "../lib/missions/packs/permit-intake";
import {
  atOf, drawerOrder, emptyPlan, isCapsules, kindRules, movesOfSteps, normalMorning, oldPlan, outboxOf, permitDay, planComplete, planToRaw, playPlan, previewShot,
  rawToPlan, routeFromAssembly, runWords, settingAtFault, settings, shotFor, shotForStep,
} from "../lib/missions/permit-tubes";
import type { Assembly, DrawerOrder, Plan, SettingId, TubeShot, TubesScene, TubesView } from "../lib/missions/permit-tubes";
import {
  answersOf, capsuleLine, clueOf, evidenceOf, hintsOf, landedNumber, missNoteOf, practise, questionOf, resultNoteOf, routeOfRack, ruleOf, sayOf,
  speakerOf, startRack, tagOf, watchOf,
} from "../lib/missions/permit-words";
import type { Answer, AnswerPlace, Slots } from "../lib/missions/permit-words";
import { tubesPoint } from "../lib/scene/tubes-room";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanIssue, PlanSample, PlanSetting } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { closestLimit, dayLines, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import styles from "./tubes-desk.module.css";

const pack = permitIntake as unknown as AnyPack;
const setupKey = "certcity.shift.v1.permit-intake-tubes";
type Stage = "room" | "plan" | "day";
const stages = ["room", "plan", "day"] as const;
const tabs: readonly (readonly [Stage, string, string])[] = [["room", "The tube room", "Open"], ["plan", "The tube plan", "After your first day"], ["day", "Permit day", "After you set the plan"]];
const noOutbox: TubesScene["outbox"] = { posted: 0, leaked: 0 };
const statusWord: Record<Status | "out", string> = { ok: "passed", no: "not eligible", empty: "no answer", out: "still in the tube" };
const routeWord: Record<Route, string> = {
  pair: "paired by tag", arrival: "went by order", plain: "sent just as it came back", "flag-no": "an answer marked failed",
  hold: "kept at the counter", release: "let through", file: "file pulled by its number",
};
const short = (id: string) => id.slice(-5);

/** The room's reaction for a scene. */
const reaction = (tubes: TubesScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, tubes });
function sceneOf(shot: TubeShot | null, outbox: TubesScene["outbox"], speed = 1): RoomReaction {
  return reaction({ shot, outbox, speed });
}

// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/permit-intake.md §1; lib/claude/december-blueprints.ts):
// 2.3 Handle Claude API mechanics → 2.1 Apply Messages API mechanics; 1.2 Build agents → 1.2 Construct agents and hooks;
// 2.1 Translate requirements and 2.5 Design a Claude application → 2.2 Evaluate application and surface boundaries;
// 1.1 Choose an agent architecture → 1.1 Select agent architecture and runtime.
const december = { "2.3": "2.1", "1.2": "1.2", "2.5": "2.2", "1.1": "1.1" } as const;
const skillCopy = { december, practise, rule: (concept: string) => ruleOf(concept) };

/** The guide this learner is preparing for, for this mission's own track: the page's choice when it says December, else
 *  the track's exam date (on or after December 7, 2026: the December guide, whatever guide was picked before the date was
 *  set), else the track's saved guide preference, else the guide in force today.
 *  The page decides from the selected certification and ignores the exam date, so a learner booked for December 7 saw
 *  guide v1.1 codes and no lesson links here (research/mission-briefs/permit-intake.md, Shared edits). */
function ownGuide(): boolean {
  const track = tracks.find(({ id }) => id === pack.track);
  if (!track || !decemberBlueprint(track)) return false;
  const date = readExamDate(track.id);
  if (date) return guideForExamDate(date) === decemberVersion;
  const version = readReadiness(track)?.version;
  if (version) return version === decemberVersion;
  return Date.now() >= decemberGuideStart;
}
function useTrackGuide(given: boolean): boolean {
  const [own, setOwn] = useState(ownGuide);
  useEffect(() => {
    const refresh = () => setOwn(ownGuide());
    window.addEventListener("certcity:exam-date", refresh);
    return () => window.removeEventListener("certcity:exam-date", refresh);
  }, []);
  return given || own;
}

export function TubesDesk({ onClose, onScene, progress, onHeld, currentGuide: pageGuide }: MissionDeskProps) {
  const currentGuide = useTrackGuide(!!pageGuide);
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(pack, setupKey);
  const plan = useMemo(() => rawToPlan(setup), [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const configured = planComplete(plan);
  const held = heldDay(state);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, configured, !!held, stages);
  const [focus, setFocus] = useState<string | null>(null);
  // The kinds met by hand this visit (practice days included), so the plan's pages don't offer examples of them.
  const seen = useRef<Set<string>>(new Set());
  useEffect(() => () => onScene(null), [onScene]);
  const savePlan = useCallback((next: Plan, run?: MissionRun) => saveSetup(planToRaw(next), kindRules(next), run), [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { room: true, plan: counted > 0 || !!plan, day: configured };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="tubes-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="tubes-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the tube room" label="Tube room stages" />
      {stage === "room" && <TalkTubes shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured}
        stages={nav} onClose={onClose} onNext={() => setStage("plan")} currentGuide={!!currentGuide} seen={seen.current} />}
      {stage === "plan" && <TalkTubePlan initial={plan ?? emptyPlan()} configured={configured} save={savePlan} onScene={onScene} onDay={() => setStage("day")}
        footer={progress?.(null)} stages={nav} shifts={shifts} focus={focus} onClose={onClose} currentGuide={!!currentGuide} seen={seen.current} />}
      {stage === "day" && plan && configured && <TalkPermitDay plan={plan} state={state} save={(run) => savePlan(plan, run)} onScene={onScene}
        onPlan={(setting) => { setFocus(setting ?? null); setStage("plan"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="tubes-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="tubes-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the tube room" label="Tube room stages" />
    {stage === "room" && <TubeRoom shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} onPlan={() => setStage("plan")} />}
    {stage === "plan" && <TubePlan initial={plan ?? emptyPlan()} configured={configured} save={savePlan} onScene={onScene} onDay={() => setStage("day")} footer={progress?.(null)} />}
    {stage === "day" && plan && configured && <PermitDay plan={plan} held={held?.date ?? null} save={(run) => savePlan(plan, run)} onScene={onScene}
      onPlan={() => setStage("plan")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the tube room in the conversation box -----------------------------------------------------------
// What this mission keeps of its own (research/mission-map.md): the rack is the learner's own work (it starts as the old
// counter left it, in landing order, and the room replays it as they left it), whose conversation the console had open is
// revealed only after the move, and a held set's last capsule lands later into the open slot.

const labelAt: Record<AnswerPlace, { name: string; side: "up" | "down"; lift: number }> = {
  // On screen the spike sits above and left of the outbox: HOLD goes up and OUTBOX down, so the two leaders never cross.
  outbox: { name: "OUTBOX", side: "down", lift: 40 }, spike: { name: "HOLD", side: "up", lift: 40 },
  "drawer-id": { name: "BY FILE NUMBER", side: "up", lift: 34 }, "drawer-recent": { name: "LAST OPEN", side: "down", lift: 34 },
  claude: { name: "CLAUDE", side: "up", lift: 30 }, code: { name: "THE COUNTER'S CODE", side: "down", lift: 36 },
};
/** A room label where an answer acts. The drawers' labels follow the file's drawer order (top drawer up, bottom down). */
function placeOf(place: AnswerPlace, order: DrawerOrder): NonNullable<RoomChoice["place"]> {
  const label = labelAt[place];
  const drawer = place === "drawer-id" || place === "drawer-recent";
  const side = drawer ? (order[0] === (place === "drawer-id" ? "id" : "recent") ? "up" : "down") : label.side;
  return { name: label.name, at: tubesPoint(place, order), side, lift: label.lift };
}
const people = { imani: pack.people.setup, darius: pack.people.brief };

type RackResponse = { slots: Slots; action: string | null };
function validRack(moment: Moment, slots: Slots) {
  if (!slots || Object.keys(slots).length !== moment.calls.length) return false;
  const ids = moment.calls.map(call => slots[call.id]);
  return ids.every(id => id === null || typeof id === "string") &&
    ids.filter(id => id !== null).length === moment.back.length &&
    moment.back.every(capsule => ids.includes(capsule.id));
}

// The rack and the proposed action are one answer. A swap invalidates a previous send.
function RackAnswers({ moment, start, question, onAnswer, onRack }: {
  moment: Moment; start: Slots; question: string; onAnswer: (answer: Answer, slots: Slots) => void;
  onRack: (moment: Moment, slots: Slots, flagged: string[]) => void;
}) {
  const answers = useMemo(() => answersOf(moment), [moment]);
  const [draft, update, discard] = useActivityDraft<RackResponse>("work-permit-intake", { slots: start, action: null },
    item => validRack(moment, item.slots) && (item.action === null || answers.some(a => a.key === item.action)),
    fingerprint([localDate(), moment.file, moment.calls, moment.back, moment.out, moment.kind, start]));
  const { slots, action } = draft;
  const [held, hold] = useState<string | null>(null);
  const proposed = useMemo(() => {
    const choice = answers.find(a => a.key === action);
    return choice && routeOfRack(moment,slots,choice);
  }, [moment,slots,answers,action]);
  useEffect(() => {
    hold(null);
    onRack(moment, proposed?.slots ?? slots, proposed?.flagged ?? []);
  }, [slots, moment, proposed, onRack]);
  const move = (next: Slots) => { hold(null); update({ slots: next, action: null }); };
  const tap = (capsule: string) => {
    if (!held) { hold(capsule); return; }
    if (held === capsule) { hold(null); return; }
    const from = Object.keys(slots).find((call) => slots[call] === held)!;
    const to = Object.keys(slots).find((call) => slots[call] === capsule)!;
    move({ ...slots, [from]: capsule, [to]: held });
  };
  const moveTo = (call: string) => {
    if (!held) return;
    const from = Object.keys(slots).find((key) => slots[key] === held)!;
    move({ ...slots, [from]: null, [call]: held });
  };
  return <div className={styles.rackWork}>
    <p className={styles.rackNote} aria-live="polite">{held ? `Now tap where ${tagOf(held)} should go.` : "Tap two capsules to swap their slots."}</p>
    <div className={styles.rackHeader}><span>Call ID</span><span>Returned capsule</span></div>
    <ol className={styles.talkRack} aria-label="The result rack: one slot per call, in the order Claude asked">
      {moment.calls.map((call, index) => {
        const sits = slots[call.id];
        return <li key={call.id} className={styles.talkSlot}>
          <p className={styles.slotHead}><code>{tagOf(call.id)}</code></p>
          {sits ? <button type="button" className={styles.talkCapsule} aria-pressed={held === sits} data-status={moment.back.find(({ id }) => id === sits)?.status}
            aria-label={`Slot ${index + 1} holds the capsule tagged ${tagOf(sits)}, landed ${landedNumber(moment, sits)}: ${capsuleLine(moment, sits)}. ${held && held !== sits ? `Swap with ${tagOf(held)}` : "Pick up to move"}`}
            onClick={() => tap(sits)}>
            <small><code>{tagOf(sits)}</code> · arrival {landedNumber(moment, sits)}</small>
            <span>{capsuleLine(moment, sits)}</span>
          </button>
            : <button type="button" className={styles.openSlot} disabled={!held} onClick={() => moveTo(call.id)}>
              {held ? `Put ${tagOf(held)} here` : moment.out.length ? "waiting · still in the tube" : "empty"}
            </button>}
        </li>;
      })}
    </ol>
    <button className="button button-text" type="button" onClick={() => { hold(null); move(start); }}>Reset rack</button>
    <p className={styles.rackNote}>{question}</p>
    <RoomChoices name={question} submit={proposed?.action === "hold" ? "Hold the set" : "Send results"}
      preview={() => proposed && <div data-copy>
        {moment.calls.map(call => {
          const capsule = proposed.slots[call.id];
          return <div key={call.id}>{tagOf(call.id)} → {capsule ? tagOf(capsule) : "No result"}
            {capsule && proposed.flagged.includes(capsule) && " · marked failed"}</div>;
        })}
      </div>} choices={answers.map(({ key, label, detail }) => ({ key, label, detail }))}
      selection={{ value: action, change: key => update({ slots, action: key }) }}
      onPick={key => { onAnswer(answers.find(a => a.key === key)!, slots); discard(); }} />
  </div>;
}

function TalkTubes({ shifts, onRecorded, onScene, progress, first: firstDay, stages, onClose, onNext, currentGuide, seen }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; stages: StageNav; onClose: () => void; onNext: () => void;
  currentGuide: boolean; seen: Set<string>;
}) {
  // Desk-local memory of the day: each move's rack as sent (for the room), the answer picked (for its own note), and a held
  // set's rack per file, carried into the moment its last capsule comes back as.
  const sent = useRef(new Map<string, Assembly>());
  const racks = useRef(new Map<string, RackResponse>());
  const picked = useRef(new Map<string, string>());
  const carried = useRef(new Map<string, Slots>());
  const previewing = useRef({ id: 0, swaps: 0, outbox: noOutbox });
  const showRack = useCallback((moment: Moment, slots: Slots, flagged: string[]) => {
    const at = previewing.current;
    at.swaps += 1;
    onScene(reaction({ shot: previewShot(moment, slots, at.id + at.swaps / 1000, flagged), outbox: at.outbox, at: atOf(moment) }));
  }, [onScene]);
  const story = useMemo<HandStory<Moment>>(() => {
    const rackFor = (moment: Moment) => startRack(moment, moment.followUp ? carried.current.get(moment.file) : undefined);
    const answer = (moment: Moment, choice: Answer, pick: (route: string, label: string) => void, slots?: Slots) => {
      picked.current.set(moment.id, choice.key);

      if (slots && isCapsules(moment)) {
        racks.current.set(moment.id, { slots, action: choice.key });
        const result = routeOfRack(moment, slots, choice);
        sent.current.set(moment.id, { slots: result.slots, flagged: result.flagged, action: result.action });
        if (moment.kind === "early" && choice.route === "hold") carried.current.set(moment.file, slots);
        // Judged on the rack as sent, so a crossed rack's line names a slot that was crossed in it.
        judgeRack(moment.id, result.slots, () => pick(result.route, choice.label));
        return;
      }
      pick(choice.route, choice.label);
    };
    return {
      title: "The tube room",
      savedWork: item => racks.current.get(item.id) ?? (item.kind === "early" ? carried.current.get(item.file) : undefined),
      restoreWork: (item, work, route) => {
        if (!isCapsules(item) || !work || typeof work !== "object") return;
        if (!("slots" in work)) {
          // Earlier saves carried only the rack that was waiting for a late result.
          if (item.kind === "early" && validRack(item, work as Slots)) carried.current.set(item.file, work as Slots);
          return;
        }
        const response = work as RackResponse;
        const choice = answersOf(item).find(a => a.key === response.action);
        if (!validRack(item,response.slots) || !choice) throw Error("Invalid saved rack");
        const result = routeOfRack(item, response.slots, choice);
        if (result.route !== route) throw Error("Rack and submission disagree");
        racks.current.set(item.id, response);
        picked.current.set(item.id, choice.key);
        sent.current.set(item.id, result);
        if (item.kind === "early" && choice.route === "hold") carried.current.set(item.file,response.slots);
      },
      open: "Open the counter",
      returning: "Applications are coming in, and Claude's lookups are already in the tubes.",
      intro: "Claude asks for lookups; the counter runs them and sends the answers back up. Today you're the counter.",
      unit: { one: "application", many: "applications" },
      conceptOf: (moment) => moment.kind,
      speaker: (moment) => { const who = people[speakerOf(moment)]; return { name: who.name, role: who.role, portrait: who.portrait, line: sayOf(moment) }; },
      // A set of capsules: the rack is the evidence, worked in place, with the question and its answers under it.
      box: (moment) => ({ ...evidenceOf(moment, procedurePaper), papersLabel: "More details" }),
      question: moment => isCapsules(moment) ? "Match each result to its call" : questionOf(moment),
      // The answers are in the box; the room marks where the letter, the drawers and the lookups would go, and stays whole.
      inRoom: true,
      custom: ({ item, pick }) => {
        const question = questionOf(item);
        if (isCapsules(item)) return <RackAnswers key={item.id} moment={item} start={rackFor(item)} onRack={showRack} question={question}
          onAnswer={(choice, slots) => answer(item, choice, pick, slots)} />;
        const order = drawerOrder(item);
        const answers = answersOf(item);
        const choices: RoomChoice[] = answers.map(({ key, label, detail, place }) => ({ key, label, detail, place: place ? placeOf(place, order) : undefined }));
        return <RoomChoices key={item.id} name={question} choices={choices} onPick={(key) => answer(item, answers.find((choice) => choice.key === key)!, pick)} />;
      },
      hints: (moment) => hintsOf(moment),
      rightRule: (concept, moment) => ruleOf(concept, moment),
      missNote: (moment, _concept, route) => missNoteOf(moment, route as Route, picked.current.get(moment.id), sent.current.get(moment.id)?.slots),
      resultNote: (moment, route) => resultNoteOf(moment, route as Route, picked.current.get(moment.id)),
      clue: clueOf,
      watch: (moment, route) => watchOf(moment, route as Route),
      nextLabel: "Next application",
      readings: (done) => {
        const untrue = done.filter(({ item, route, correct }) => !correct && consequence(item, route as Route).stake).length;
        const leaked = outboxOf(done).leaked;
        return [
          ...(untrue ? [{ label: "", value: `${untrue} untrue ${untrue === 1 ? "reply" : "replies"}`, bad: true }] : []),
          ...(leaked ? [{ label: "", value: `${leaked} leaked ${leaked === 1 ? "acknowledgment" : "acknowledgments"}`, bad: true }] : []),
        ];
      },
      scene: ({ done, current, reviewing, base }) => {
        for (const { concept } of done) seen.add(concept);
        const last = done.at(-1);
        previewing.current = { id: base + done.length * 2 + 1, swaps: 0, outbox: outboxOf(done) };
        const shot = reviewing && last ? shotFor(last.item, last.route as Route, base + done.length * 2, sent.current.get(last.item.id))
          : current && isCapsules(current.item) ? previewShot(current.item, rackFor(current.item), previewing.current.id) : null;
        return reaction({ shot, outbox: outboxOf(done), at: current ? atOf(current.item) : null,
          drawers: current?.item.kind === "resume" ? drawerOrder(current.item) : undefined });
      },
      next: "Set the tube plan",
      skills: skillCopy,
    };
  }, [seen, showRack]);
  return <TalkHand<Moment> pack={pack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={onScene} progress={progress}
    first={firstDay} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

// ---- Layout A, stage 2: the tube plan, one part of the procedure per page ----------------------------------------------

/** An example of a kind not met yet, kept to a label and one large line so the page and its answers fit without a scroll:
 *  a held set says which office is still out; an acknowledgment carries the Needs line in its label; a picked-up file names
 *  the record it was opened from. */
function sampleOf(moment: Moment): PlanSample {
  if (isCapsules(moment)) return { kind: `For example · Claude's three lookups · ${moment.file}`, papers: [], concept: moment.kind, lines: [],
    headline: `${moment.back.length} of ${moment.calls.length} capsules back · the ${lateOf(moment)} office hasn't answered` };
  const evidence = evidenceOf(moment, procedurePaper);
  if (moment.kind === "resume") return { kind: `For example · ${moment.file}, opened from ${moment.applicant}'s record`, headline: evidence.headline, lines: [], papers: [], concept: moment.kind };
  if (moment.kind.startsWith("ack-")) return { kind: `For example · ${moment.file}, where only the fee hasn't answered · the letter needs address and eligibility passed`, headline: evidence.headline, lines: [], papers: [], concept: moment.kind };
  return { kind: `For example · ${evidence.kind}`, headline: evidence.headline, lines: evidence.lines, papers: [], concept: moment.kind };
}
/** A renewal and a street closure side by side, one short line each (what its lookups depend on), in one example. */
function stepsSample(fixed: Moment, open: Moment): PlanSample {
  return { kind: "For example · two applications", papers: [],
    lines: [[`${fixed.file} · ${fixed.permit} renewal`, "the same three lookups, every time"],
      [`${open.file} · ${open.steps?.what.toLowerCase() ?? "closure"}`, "depends on what each lookup finds"]] };
}

/** Each page in Imani's words: what the room turns to, why it matters, the question, a pointer back to the day by hand,
 *  the kind whose skill it trains, and an example for a kind not met yet. */
/** `tab` is the page's short name, for the page steps (six fit one row) and "Next: …". */
type Page = { tab: string; room: string; view: TubesView; line: string; question: string; hint: string; skill: Concept; kinds: readonly Concept[]; samples?: readonly PlanSample[] };
const pages: Record<SettingId, Page> = {
  join: { tab: "Which slot", room: "the result rack", view: "rack", skill: "timeout", kinds: ["timeout", "split"],
    line: "Capsules come back in whatever order the offices finish, and the rack has one slot per call Claude made.",
    question: "How should the counter decide which slot a capsule goes in?", hint: "Think back to the racks the old counter left you. Did the numbers or the tags decide?" },
  errors: { tab: "Red tabs", room: "the red tab", view: "tab", skill: "split", kinds: ["split", "timeout"],
    line: "Some capsules come back empty because an office never answered. Some come back with a no.",
    question: "Which results should go up to Claude marked failed?", hint: "Remember the “not eligible” beside the empty capsule. Did that lookup run?" },
  timing: { tab: "When it goes up", room: "the CLAUDE tube", view: "claude", skill: "early", kinds: ["early"], samples: [sampleOf(momentFor("early", 1, applicationFor(9)))],
    line: "Offices answer at different speeds. The fee office can take 30 seconds to give up.",
    question: "When should the counter send the results up to Claude?", hint: "Claude asked for three lookups at once. What does its next message have to contain?" },
  gate: { tab: "When the letter goes", room: "the hold spike", view: "spike", skill: "ack-refused", kinds: ["ack-fee-out"], samples: [sampleOf(momentFor("ack-fee-out", 2, applicationFor(10)))],
    line: "Once the acknowledgment is in the outbox, it's sent.",
    question: "When should the counter let send_acknowledgment run?", hint: "Look at the example. Which checks does the letter actually need, and did each one say passed?" },
  resume: { tab: "Picked-up files", room: "the FILES drawers", view: "drawers", skill: "resume", kinds: ["resume"], samples: [sampleOf(momentFor("resume", 3, applicationFor(11)))],
    line: "After lunch, files get picked up again. Claude keeps no memory between requests, so the counter reloads each file's messages.",
    question: "Where should a picked-up file's history come from?", hint: "Whose work could the console's last conversation be? Could two residents share a name?" },
  steps: { tab: "Who picks lookups", room: "the tubes", view: "steps", skill: "steps-fixed", kinds: ["steps-fixed", "steps-open"],
    samples: [stepsSample(momentFor("steps-fixed", 1, applicationFor(12)), momentFor("steps-open", 0, applicationFor(13)))],
    line: "Some applications need the same lookups every time; some don't.",
    question: "Who should decide which lookups an application gets?", hint: "Could someone write the lookups down before the application arrives? Think of a renewal, then a closure." },
};

/** The issue text for matching by name, which the pack's "reopened" line doesn't describe. */
function issueWhat(issue: PlanIssue, steps: readonly DayStep<Moment>[], plan: Plan): string {
  if (issue.setting !== "resume" || plan.resume !== "log") return issue.what;
  const step = steps.find((entry) => !entry.correct && (entry.actions.at(-1)!.item as Moment).kind === "resume");
  const moment = step?.actions.at(-1)!.item as Moment | undefined;
  return moment ? `Matched by name, the counter loaded ${moment.console.file}, another resident's file under the same name. Claude's reply to ${first(moment.applicant)} repeated “${moment.console.place}”.` : issue.what;
}
const settingIds = settings.map(({ id }) => id);

function TalkTubePlan({ initial, configured, save, onScene, onDay, footer, stages, shifts, focus, onClose, currentGuide, seen }: {
  initial: Plan; configured: boolean; save: (plan: Plan, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onDay: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean; seen: Set<string>;
}) {
  const [draft, setDraft] = useSetupDraft<Plan>(pack.id, initial);
  const [ran, setRan] = useState<{ plan: Plan; result: DayResult<Moment> } | null>(null);
  const [view, setView] = useState<TubesView | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 900);
  const scene = useMemo(() => {
    const last = playback.done.at(-1);
    return reaction({ shot: last ? shotForStep(last, playback.shown) : null, outbox: outboxOf(movesOfSteps(playback.done)), view: ran ? null : view, speed: ran ? 3.2 : 1 });
  }, [playback.done, playback.shown, ran, view]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(pack, skillCopy, currentGuide), [currentGuide]);
  const onView = useCallback((setting: string) => setView(pages[setting as SettingId]?.view ?? null), []);
  function run() {
    const { result, run: saved } = workDay<Moment>(pack, "normal", normalMorning(), (customers, limits) => playPlan(draft, customers, limits));
    save(draft, saved);
    setRan({ plan: draft, result });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  // A plan saved before a page existed opens on that page.
  const blank = settings.findIndex(({ id }) => draft[id] === null);
  const issues = ran && playback.finished
    ? groupIssues(ran.result.steps, settingIds, (step) => settingAtFault(step, ran.plan)).map((issue) => ({ ...issue, what: issueWhat(issue, ran.result.steps, ran.plan) }))
    : [];
  const untrue = playback.done.reduce((sum, step) => sum + step.stake, 0);
  return <>
    {briefing.open && <MissionBriefing pack={pack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The tube plan" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} start={blank > 0 ? blank : 0} onView={onView}
      job={pack.guide?.setup ? { goal: pack.guide.setup.goal, steps: pack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Switch it on for a normal morning", rerun: "Run the morning again", next: "Go to permit day", skip: "Show the whole morning", today: "What it does now", room: "In the tube room", change: "Change the plan" }}
      met={metKinds(shifts, seen)}
      settings={settings.map(({ id, options }): PlanSetting => {
        const page = pages[id];
        return {
          id, name: page.tab, room: page.room, line: page.line, question: page.question, hints: [page.hint],
          skill: { code: kit.objectiveOf(page.skill), name: kit.tag(page.skill).name },
          options: arranged(id, options, (option) => option.id).map(({ id: option, label: name, detail }) => ({ id: option, label: name, detail: `${detail.charAt(0).toUpperCase()}${detail.slice(1)}.` })),
          picked: draft[id] ?? "", today: oldPlan[id] ?? undefined, kinds: page.kinds,
          sample: page.samples,
        };
      })}
      onPick={(setting, value) => setDraft((plan) => ({ ...plan, [setting]: value }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: untrue ? [{ label: "", value: `${untrue} untrue ${untrue === 1 ? "reply" : "replies"}`, bad: true }] : [],
        say: !playback.finished ? "The counter is on its own now. Watch each set climb the tube."
          : wrong.length ? `A normal morning: ${ran.result.correct} of ${ran.result.served} handled right. Each problem below names the part of the procedure to change.`
          : "Every application went the right way. Permit day has twenty-nine, the eligibility and fee offices are slow, and every trip up to Claude costs a few cents." } : null}
      issues={issues} onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onDay} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: permit day --------------------------------------------------------------------------------------

const planWords = (plan: Plan): { name: string; value: string }[] => [
  { name: "Slots", value: plan.join === "tag" ? "by tag" : "in the order they land" },
  { name: "Red tab", value: plan.errors === "failed" ? "only a call that didn't run" : plan.errors === "any-no" ? "anything that isn't a pass" : "none" },
  { name: "Goes up", value: plan.timing === "all" ? "when all are back" : "as each lands" },
  { name: "Acknowledgment", value: plan.gate === "both" ? "after address and eligibility" : plan.gate === "all-three" ? "after all three lookups" : plan.gate === "first" ? "as soon as any result is back" : "whenever Claude calls it" },
  { name: "Picked-up files", value: plan.resume === "id" ? "by file number" : plan.resume === "recent" ? "the console's last conversation" : "by the applicant's name" },
  { name: "Lookups", value: plan.steps === "fit" ? "whichever fits the application" : plan.steps === "claude" ? "Claude, every time" : "our code, every time" },
];
const dayWords: DayWords = { who: "Darius" };
/** Where the day's Claude budget went, in the learner's terms: each application's own turn, then the rest. */
function spendWhy(result: DayResult<Moment>): string {
  const base = result.served * permitIntake.day.personCents;
  const rest = Math.max(0, result.spendCents - base);
  return `Where the ${formatCents(result.spendCents)} went: ${formatCents(base)} on each application's own turn with Claude, ${formatCents(rest)} on sets sent up, re-asks and extra lookups.`;
}
const staff = "Darius's follow-up time";

function TalkPermitDay({ plan, state, save, onScene, onPlan, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  plan: Plan; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onPlan: (setting?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [day, setDay] = useState<{ result: DayResult<Moment>; old: DayResult<Moment> } | null>(null);
  const playback = usePlayback(day?.result.steps ?? null, 700);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const scene = useMemo(() => {
    const last = playback.done.at(-1);
    return reaction({ shot: last ? shotForStep(last, playback.shown) : null, outbox: outboxOf(movesOfSteps(playback.done)), speed: 4.5 });
  }, [playback.done, playback.shown]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(pack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const darius = pack.people.bigDay;
  function start() {
    const { result, old, run } = workDay<Moment>(pack, "big", permitDay(), (customers, dayLimits) => playPlan(plan, customers, dayLimits));
    pending.current = run;
    setDay({ result, old });
  }
  const latest = playback.done.at(-1);
  const finished = day && playback.finished ? (() => {
    const { result, old } = day;
    const closest = closestLimit(result, limits, staff, [], dayWords);
    return {
      passed: result.passed,
      headline: old.stake > result.stake && result.stake === 0
        ? <>The old counter told {old.stake} applicants something untrue and put another resident&apos;s details in {old.exposed} replies. Your procedure did neither.</>
        : <>Your procedure ran permit day.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} handled right` }, ...dayLines(result.steps, limits, staff, "untrue replies", dayWords), { label: "", value: spendWhy(result) }],
      old: `The old counter on the same day: ${old.served - old.correct} applications handled wrong, ${old.stake} untrue replies, ${old.exposed} with another resident's details, and ${old.staffMinutes} minutes of follow-up calls. It racked capsules in landing order, reopened the console's last conversation and let Claude pick every application's lookups.`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, settingIds, (step) => settingAtFault(step, plan)).map((issue) => ({ ...issue, what: issueWhat(issue, result.steps, plan) })),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={pack} stage="bigDay" started={!!day} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Permit day" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={pack.guide?.bigDay ? { goal: pack.guide.bigDay.goal, steps: pack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(settings.map(({ id }) => [id, pages[id].tab]))}
      words={{ running: "The counter is on its own: every capsule goes by your procedure.", skip: "Skip to closing time", again: "Run the day again", goals: "To hold the day", plan: "Your procedure", change: "Change the plan",
        guess: "Before permit day runs: which limit will your procedure come closest to?", guessNote: "A guess, not a score. Picking one starts the day.", parts: "parts" }}
      person={finished ? { name: darius.name, role: darius.role, portrait: darius.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: darius.name, role: darius.role, portrait: darius.portrait, line: "Permit day: twenty-nine applications, lookups landing in every order, and the eligibility and fee offices both slow. Every trip up to Claude costs a few cents; a re-ask or an extra lookup costs more. The counter runs on your procedure." }}
      before={day ? null : { goals: goalLabels(pack), plan: planWords(plan),
        note: held ? `Your procedure held permit day on ${heldOn(held.date)}. Run it again any time you change it.` : undefined,
        guesses: limitGuesses(limits, staff, [], dayWords), onGuess: (id) => { setGuess(id); start(); } }}
      running={day && !playback.finished ? { lines: dayLines(playback.done, limits, staff, "untrue replies", dayWords), shown: playback.shown, total: day.result.served,
        latest: latest ? `${(latest.customer.item as Moment).file} · ${latest.customer.name}: ${runWords(latest, plan)}.` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setDay(null); setGuess(null); }} onPlan={onPlan} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel) --------------------------------------------------------------------------------------

type Open = { ticket: number; current: Moment; after?: string };
type Result = { correct: boolean; text: string; note?: string; who?: string; title?: string };

function TubeRoom({ shifts, onRecorded, onScene, progress, first, onPlan }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onPlan: () => void;
}) {
  const day = useHandDay<Moment>(pack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [open, setOpen] = useState<Open[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [shot, setShot] = useState<TubeShot | null>(null);
  const [outbox, setOutbox] = useState(noOutbox);
  const [result, setResult] = useState<Result | null>(null);
  const workRef = useRef<HTMLDivElement>(null);
  const scene = useMemo(() => sceneOf(shot, outbox), [shot, outbox]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  useEffect(() => { if (selected !== null) workRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [selected]);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && day.available);

  function start(practice: boolean) {
    const plan = day.start(practice);
    setOpen(plan.tickets.map((ticket, index) => ({ ticket: index, current: ticket.items[0] })));
    setSelected(null); setShot(null); setOutbox(noOutbox); setResult(null); setPhase("work");
  }

  function decide(route: Route, assembly?: Assembly) {
    if (selected === null) return;
    const entry = open[selected];
    const moment = entry.current;
    const outcome = day.decide(entry.ticket, moment, route);
    setShot(shotFor(moment, route, Date.now(), assembly));
    if (moment.kind.startsWith("ack-") && route === "release") setOutbox((current) => outcome.correct ? { ...current, posted: current.posted + 1 } : { ...current, leaked: current.leaked + 1 });
    const note = outcome.correct ? null : pack.content.conceptNotes[moment.kind as Concept];
    setResult({ correct: outcome.correct, text: outcome.text, note: note?.note, title: note?.title, who: note ? pack.people.why(moment.kind).name.split(" ")[0] : undefined });
    const follow = outcome.correct ? outcome.follow as Moment | undefined : undefined;
    const remaining = follow
      ? open.map((item, index) => index === selected ? { ...item, current: follow, after: moment.kind === "early" ? "the last capsule landed" : "the lookups" } : item)
      : open.filter((_, index) => index !== selected);
    setOpen(remaining);
    setSelected(follow ? selected : null);
    if (remaining.length) return;
    day.finish();
    window.setTimeout(() => setPhase("done"), 900);
  }

  const entry = selected !== null ? open[selected] : null;
  const record = day.record, saved = day.saved, plan = day.plan;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={pack} stage="hand" started={phase !== "brief"} onStart={() => start(!day.available)} onClose={briefing.hide} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker styles={styles} person={pack.people.brief} text={day.available ? "Applications are coming in. Claude's lookups are already in the tubes." : practiceDayLine("That's today's applications through the tubes.")} />
      <div className={styles.actions}>
        {day.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the counter <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && plan && <>
      {phase === "work" && <StageGuideCard guide={pack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
      {phase === "work" && <div className={styles.queue} role="list" aria-label="Applications at the counter">
        {open.map((item, index) => <button key={item.ticket} type="button" role="listitem" className={styles.ticket} aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <strong>{plan.tickets[item.ticket].customer}</strong>
          <span>{item.current.file} · {item.after ? `after ${item.after}` : item.current.kind === "resume" ? "file picked up again" : item.current.kind.startsWith("ack-") ? "acknowledgment" : item.current.steps ? "who decides the lookups" : "capsules landing"}</span>
        </button>)}
      </div>}
      {result && <p className={styles.outcome} data-correct={result.correct} aria-live="polite">
        {result.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
        <span><Glossed text={result.text} />{result.note && <><br /><em><strong>{result.who}: {result.title}.</strong> <Glossed text={result.note} /></em></>}</span>
      </p>}
      {phase === "work" && (entry
        ? <div ref={workRef} className={styles.work}><MomentAt key={entry.current.id} moment={entry.current} customer={plan.tickets[entry.ticket].customer} line={plan.tickets[entry.ticket].line} onDecide={decide} /></div>
        : <p className={styles.muted}>{open.length} {open.length === 1 ? "application is" : "applications are"} at the counter. Pick one.</p>)}
    </>}

    {phase === "done" && plan && record && saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Handled right</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{record.counts?.stake ?? 0}</dd></div>
        <div><dt>Phone calls owed</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker styles={styles} person={pack.people.summary} text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={pack} plan={plan} shifts={saved} record={record} onDone={day.afterQuestions} noun="today's applications" />)}
      <div className={styles.actions}>
        {day.firstCounted && <button className="button button-primary" type="button" onClick={onPlan}>Set the tube plan <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { setPhase("brief"); day.reset(); setOpen([]); setShot(null); setResult(null); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

/** One moment at the counter: the capsules and the rack, an acknowledgment, a file to pick up, or who decides the lookups. */
function MomentAt({ moment, customer, line, onDecide }: { moment: Moment; customer: string; line: string; onDecide: (route: Route, assembly?: Assembly) => void }) {
  const head = pack.card(moment).heading;
  return <article className={styles.card}>
    <p className={styles.cardHead}>{head}</p>
    <p className={styles.said}><strong>{customer}</strong> “{line}”</p>
    {moment.steps ? <Steps moment={moment} onDecide={onDecide} />
      : moment.kind === "resume" ? <Drawer moment={moment} onDecide={onDecide} />
      : moment.kind.startsWith("ack-") ? <Acknowledgment moment={moment} onDecide={onDecide} />
      : isCapsules(moment) ? <Rack moment={moment} onDecide={onDecide} /> : null}
    <details className={styles.paper}><summary>{procedurePaper.title}</summary><p><Glossed text={procedurePaper.text} /></p></details>
  </article>;
}

function ClaudeTurn({ moment }: { moment: Moment }) {
  return <div className={styles.turn}>
    <p className={styles.says}><span className={styles.claude}>Claude</span> “{moment.says}”</p>
    {moment.calls.length > 0 && <ol className={styles.calls} aria-label="The tool calls in Claude's turn, in the order it asked">
      {moment.calls.map(({ id, tool }) => <li key={id}><code>{id}</code> <span>{tool}</span></li>)}
    </ol>}
  </div>;
}

/** The capsules that landed, in landing order, and the rack: a slot per call, labelled with its tag. */
function Rack({ moment, onDecide }: { moment: Moment; onDecide: (route: Route, assembly?: Assembly) => void }) {
  const [slots, setSlots] = useState<Record<string, string | null>>(() => Object.fromEntries(moment.calls.map(({ id }) => [id, null])));
  const [hand, setHand] = useState<string | null>(null);
  const [flagged, setFlagged] = useState<string[]>([]);
  const placed = new Set(Object.values(slots).filter(Boolean) as string[]);
  const loose = moment.back.filter(({ id }) => !placed.has(id));
  const partial = moment.out.length > 0;
  const ready = partial || loose.length === 0;
  const capsule = (id: string) => moment.back.find((entry) => entry.id === id)!;
  const order = (id: string) => moment.back.findIndex((entry) => entry.id === id) + 1;
  const shown = (id: string) => capsule(id).text || "Empty: no answer in 30 s.";

  function drop(slot: string) {
    if (!hand) return;
    const next = Object.fromEntries(Object.entries(slots).map(([key, value]) => [key, value === hand ? null : value]));
    next[slot] = hand;
    setSlots(next);
    setHand(null);
  }
  const assembly = (action: Assembly["action"]): Assembly => ({ slots, flagged, action });

  return <>
    <ClaudeTurn moment={moment} />
    <ActionPrompt>{moment.back.length} of {moment.calls.length} capsules for {moment.file} have landed. Which slot does each go in, does anything go up marked failed, and does the set go up now?</ActionPrompt>
    <div className={styles.landed}>
      <p className={styles.kicker}>Landed at the counter, in this order</p>
      {loose.length === 0 && <p className={styles.muted}>Every capsule that landed is in the rack.</p>}
      <ul className={styles.capsules}>
        {loose.map(({ id }) => <li key={id} className={styles.capsule} data-hand={hand === id || undefined}>
          <span className={styles.order}>{order(id)}</span>
          <div><code>{id}</code><p>{shown(id)}</p></div>
          <button type="button" className={styles.small} aria-pressed={hand === id} onClick={() => setHand(hand === id ? null : id)}>{hand === id ? "In hand" : "Pick up"}</button>
        </li>)}
      </ul>
      {partial && <p className={styles.tube}>Still in the tube: {moment.out.map((id) => <code key={id}>{id}</code>)}</p>}
    </div>
    <div className={styles.rack} aria-label="The result rack">
      <p className={styles.kicker}>The result rack · one slot per call</p>
      {moment.calls.map(({ id, tool }) => {
        const sits = slots[id];
        return <div key={id} className={styles.slot} data-filled={!!sits || undefined}>
          <div className={styles.slotTag}><code>{short(id)}</code><small>{tool}</small></div>
          {sits ? <div className={styles.slotBody}>
            <p><code>{short(sits)}</code> {shown(sits)}</p>
            <label className={styles.flag}><input type="checkbox" checked={flagged.includes(sits)} onChange={(event) => setFlagged(event.target.checked ? [...flagged, sits] : flagged.filter((entry) => entry !== sits))} /> Send marked failed (is_error)</label>
            <button type="button" className={styles.small} onClick={() => { setSlots({ ...slots, [id]: null }); setFlagged(flagged.filter((entry) => entry !== sits)); }}>Take out</button>
          </div> : <button type="button" className={styles.drop} disabled={!hand} onClick={() => drop(id)}>{hand ? `Put ${short(hand)} here` : "Empty"}</button>}
        </div>;
      })}
    </div>
    <div className={styles.decide}>
      <button className="button button-primary" type="button" disabled={!ready} onClick={() => onDecide(routeFromAssembly(moment, assembly("send")), assembly("send"))}>
        {partial ? "Send these up now" : "Send the set up to Claude"} <ArrowRight size={15} aria-hidden="true" />
      </button>
      <button className="button button-outline" type="button" onClick={() => onDecide(routeFromAssembly(moment, assembly("hold")), assembly("hold"))}>{partial ? "Hold for the rest" : "Hold at the counter"}</button>
      {!ready && <p className={styles.muted}>Put every capsule that landed in a slot first.</p>}
    </div>
  </>;
}

function Acknowledgment({ moment, onDecide }: { moment: Moment; onDecide: (route: Route) => void }) {
  return <>
    <ClaudeTurn moment={moment} />
    <p className={styles.kicker}>The lookups, as Claude read them</p>
    <ul className={styles.results}>
      {offices.map((office: Office) => {
        const status = statusOf(moment, office);
        return <li key={office} data-status={status}><span><TermLabel text={toolOf[office]} /></span><strong>{statusWord[status]}</strong></li>;
      })}
    </ul>
    <ActionPrompt>Claude is about to send {moment.applicant} the acknowledgment for {moment.file}. Does the counter let send_acknowledgment run, or hold it on the spike?</ActionPrompt>
    <div className={styles.decide}>
      <button className="button button-primary" type="button" onClick={() => onDecide("release")}>Let it run: to the outbox</button>
      <button className="button button-outline" type="button" onClick={() => onDecide("hold")}>Hold it on the spike</button>
    </div>
  </>;
}

function Drawer({ moment, onDecide }: { moment: Moment; onDecide: (route: Route) => void }) {
  // Both drawers look alike and swap places from file to file: the record is the evidence, not the button.
  const drawers = arranged(moment.id, [
    { route: "file" as const, label: `Drawer “by file number”: ${moment.file}` },
    { route: "arrival" as const, label: `Drawer “last open”: ${moment.console.session}` },
  ], ({ route }) => route);
  return <>
    <p className={styles.says}><span className={styles.claude}>Darius</span> “{moment.says}”</p>
    <ul className={styles.papers}>
      <li><strong>Record {moment.file}</strong> {moment.applicant}, {moment.place}. Opened from its record page.</li>
      <li><strong>Shared console</strong> Last open conversation: {moment.console.session} ({moment.console.file}, a parking renewal at {moment.console.place}).</li>
    </ul>
    <ActionPrompt>{moment.file} is being picked up again for {moment.applicant}. Which drawer does its history come from?</ActionPrompt>
    <div className={styles.decide}>
      {drawers.map(({ route, label }) => <button key={route} className="button button-outline" type="button" onClick={() => onDecide(route)}>{label}</button>)}
    </div>
  </>;
}

function Steps({ moment, onDecide }: { moment: Moment; onDecide: (route: Route) => void }) {
  return <>
    <ClaudeTurn moment={{ ...moment, calls: [] }} />
    <ul className={styles.papers}>
      <li><strong>{moment.steps!.what}</strong> {moment.place}</li>
      <li><strong>{moment.steps!.source}</strong> {moment.steps!.needs}</li>
    </ul>
    <ActionPrompt>Who should decide {moment.file}&apos;s lookups?</ActionPrompt>
    <div className={styles.decide}>
      <button className="button button-outline" type="button" onClick={() => onDecide("hold")}>Our code runs a fixed list</button>
      <button className="button button-outline" type="button" onClick={() => onDecide("release")}>Claude picks each lookup</button>
    </div>
  </>;
}

// ---- A day on the plan, played into the room (older panel) --------------------------------------------------------------

function useDayScene(steps: readonly DayStep<Moment>[] | null, pace: number, speed: number, onScene: (scene: RoomReaction | null) => void) {
  const playback = usePlayback(steps, pace);
  const shot = useMemo(() => { const last = playback.done.at(-1); return last ? shotForStep(last, playback.shown) : null; }, [playback.done, playback.shown]);
  const outbox = useMemo(() => outboxOf(movesOfSteps(playback.done)), [playback.done]);
  const scene = useMemo(() => sceneOf(shot, outbox, speed), [shot, outbox, speed]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  return { ...playback, outbox };
}

function StepLine({ step }: { step: DayStep<Moment> }) {
  const wrong = step.actions.find(({ correct }) => !correct);
  const shown = wrong ?? step.actions.at(-1)!;
  const moment = shown.item as Moment;
  const note = wrong ? pack.content.conceptNotes[moment.kind] : null;
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>{moment.file} · {step.actions.map(({ route }) => routeWord[route as Route]).join(" → ")}</span>
    <p><Glossed text={shown.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{pack.people.why(moment.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

function PlanSummary({ plan }: { plan: Plan }) {
  return <dl className={styles.planSummary}>
    {settings.map(({ id, label, options }) => <div key={id}><dt>{label}</dt><dd>{options.find((option) => option.id === plan[id])?.label ?? "Not set"}</dd></div>)}
  </dl>;
}

function TubePlan({ initial, configured, save, onScene, onDay, footer }: {
  initial: Plan;
  configured: boolean;
  save: (plan: Plan, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onDay: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Plan>(pack.id, initial);
  const [steps, setSteps] = useState<readonly DayStep<Moment>[] | null>(null);
  const playback = useDayScene(steps, 1500, 3.2, onScene);
  const briefing = useBriefing("setup", !configured);

  function run() {
    const { result, run: saved } = workDay<Moment>(pack, "normal", normalMorning(), (customers, limits) => playPlan(draft, customers, limits));
    save(draft, saved);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={pack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={pack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <ActionPrompt>For each part of the procedure, pick what the counter does on permit day.</ActionPrompt>
      <div className={styles.settings}>
        {settings.map(({ id, label, options }) => <fieldset key={id} className={styles.setting}>
          <legend>{label}</legend>
          <div className={styles.options}>
            {arranged(id, options, (option) => option.id).map((option) => <label key={option.id} data-picked={draft[id] === option.id || undefined}>
              <input type="radio" name={`tube-plan-${id}`} value={option.id} checked={draft[id] === option.id} onChange={() => setDraft({ ...draft, [id]: option.id })} />
              <span><strong>{option.label}</strong><small>{option.detail}</small></span>
            </label>)}
          </div>
        </fieldset>)}
      </div>
      <div className={styles.actions}>
        <button className="button button-primary" type="button" disabled={!planComplete(draft)} onClick={run}>Run a normal morning <ArrowRight size={16} aria-hidden="true" /></button>
        {!planComplete(draft) && <p className={styles.muted}>Set every part first.</p>}
      </div>
      {footer}
    </>}
    {steps && <>
      <PlanSummary plan={draft} />
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal morning: ${steps.length - wrong.length} of ${steps.length} applications handled right.` : `Applications going through the tubes… ${playback.shown} of ${steps.length}`}</p>
      {!playback.finished && <>
        <ol className={styles.steps}>{playback.done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
        <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole morning</button>
      </>}
      {playback.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>}
        <Speaker styles={styles} person={pack.people.setup} text={wrong.length
          ? `${wrong.length === 1 ? "One application" : `${wrong.length} applications`} went wrong. Open each to see which part of the procedure sent it there, change it, and run the morning again.`
          : "Every application went the right way. Permit day is when it counts: twenty-nine of them, and the eligibility and fee offices are slow."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the plan</button>
            : <button className="button button-primary" type="button" onClick={onDay}>Go to permit day <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the plan</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function PermitDay({ plan, held, save, onScene, onPlan, footer, onHeld }: {
  plan: Plan;
  held: string | null;
  save: (run: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onPlan: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<Moment> | null>(null);
  const [before, setBefore] = useState<DayResult<Moment> | null>(null);
  const playback = useDayScene(result?.steps ?? null, 1100, 4.5, onScene);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const limits = pack.day.limits;
  const briefing = useBriefing("bigDay", !held);

  function start() {
    const { result: day, old, run } = workDay<Moment>(pack, "big", permitDay(), (customers, dayLimits) => playPlan(plan, customers, dayLimits));
    pending.current = run;
    setBefore(old); setResult(day);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={pack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={pack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker styles={styles} person={pack.people.bigDay} text={pack.day.brief} />
    {held && <p className={styles.note}>Your procedure held permit day on {heldOn(held)}. Run it again any time you change it.</p>}
    <PlanSummary plan={plan} />
    <p className={styles.kicker}>To hold the day</p>
    <ul className={styles.goalList}>{goalLabels(pack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open the counter <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onPlan}>Check the plan first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const sum = (pick: (step: DayStep<Moment>) => number) => done.reduce((total, step) => total + pick(step), 0);
  const staffMinutes = sum((step) => step.staffMinutes), spend = sum((step) => step.spendCents);
  const untrue = sum((step) => step.stake), borrowed = sum((step) => step.exposed);
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Applications</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={untrue > 0 || undefined}><dt>Untrue replies</dt><dd>{untrue}</dd></div>
      <div data-bad={borrowed > 0 || undefined}><dt>Other residents' details</dt><dd>{borrowed}</dd></div>
      <div data-bad={playback.outbox.leaked > 0 || undefined}><dt>Leaked acknowledgments</dt><dd>{playback.outbox.leaked}</dd></div>
      <div data-bad={staffMinutes > limits.staffMinutes || undefined}><dt>Darius's time</dt><dd>{staffMinutes} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
    </dl>
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to closing time</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals} styles={styles} />
      <Speaker styles={styles} person={pack.people.bigDay} text={result.passed ? pack.day.held : pack.day.missed} />
      {before && <table className={styles.compare}>
        <caption>The same twenty-nine applications</caption>
        <thead><tr><th scope="col" /><th scope="col">Your procedure</th><th scope="col">{pack.day.replacedName}</th></tr></thead>
        <tbody>
          <tr><th scope="row">Handled right</th><td>{result.correct} / {result.served}</td><td>{before.correct} / {before.served}</td></tr>
          <tr><th scope="row">Untrue replies</th><td>{result.stake}</td><td data-bad={before.stake > 0 || undefined}>{before.stake}</td></tr>
          <tr><th scope="row">Other residents' details</th><td>{result.exposed}</td><td data-bad={before.exposed > 0 || undefined}>{before.exposed}</td></tr>
          <tr><th scope="row">Follow-up</th><td>{result.staffMinutes} min</td><td>{before.staffMinutes} min</td></tr>
          <tr><th scope="row">Spend</th><td>{formatCents(result.spendCents)}</td><td>{formatCents(before.spendCents)}</td></tr>
        </tbody>
      </table>}
      {before && <p className={styles.muted}>The old counter racked capsules in landing order, sent empty ones up with no red tab, let the acknowledgment run on the first result, reopened the console&apos;s last conversation and let Claude pick every application&apos;s lookups.</p>}
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button>
          : <><button className="button button-primary" type="button" onClick={onPlan}>Change the plan</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
