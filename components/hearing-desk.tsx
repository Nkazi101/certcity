"use client";

// The Old Courthouse's hearing on the permit pilot (lib/missions/permit-hearing.ts; the pack is
// lib/missions/packs/permit-hearing.ts), on layout A in all three stages. By hand, people come up one at a time with one
// application, figure or promise: who's speaking says what's about to happen, the box shows the one thing that decides
// it, and one question has three direct answers (four on a week's results), each one of the pack's routes. The room
// shows what the answer did: a folder into the hold tray, a permit stamped at the signing desk, a card over the stand,
// the rollout map's lamps, the board behind the bench (lib/scene/hearing-room.ts). Then the brief, ADR-014, one line a
// page, opening on the sponsor's draft; then the council session, thirty questions on it, opening on a guess
// (research/mission-briefs/permit-hearing.md).
import { useSetupDraft } from "./use-activity-draft";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { councillors, disputedBar, disputedWeeks, matterFor, permitHearing as pack, offices } from "../lib/missions/packs/permit-hearing";
import type { Concept, Matter, Route } from "../lib/missions/packs/permit-hearing";
import {
  answerOf, answersOf, blame, briefComplete, briefToRaw, clues, contradicted, councilSession, evidenceOf, hintsOf, kindRules, missOf, normalHearing,
  officeIndex, officesFor, officesForRuling, oldTally, optionOf, playBrief, practise, questionOf, rawToBrief, resultsSeen, ruleOf, sectionIds,
  sectionOfKind, sections, sponsorBrief, votesFrom, votesOf, watchOf,
} from "../lib/missions/permit-hearing";
import type { Brief, OfficeState, SectionId } from "../lib/missions/permit-hearing";
import type { HearingLook, HearingRow, HearingScene } from "../lib/scene/hearing-room";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { MissionHeader, heldOn, useBigDayRecord, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope } from "./glossary/peek";
import { MissionBriefing, useBriefing } from "./missions/briefing";
import { TalkHand } from "./missions/talk-hand";
import type { HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSample, PlanSetting, RunLine } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import { closestLimit, dayLines, groupIssues, limitGuesses } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import styles from "./hearing-desk.module.css";

type Stage = "hearing" | "brief" | "council";
const stageIds = ["hearing", "brief", "council"] as const;
const anyPack = pack as unknown as AnyPack;
const setupKey = "certcity.shift.v1.permit-hearing-brief";
const tabs: readonly (readonly [Stage, string, string])[] = [["hearing", "The hearing", "Open"], ["brief", "The brief", "After your first hearing"], ["council", "Council session", "After you write the brief"]];
const officeNames: readonly string[] = offices;
const reaction = (hearing: HearingScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, hearing });

// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/permit-hearing.md §1): the track's table
// (lib/claude/assessment/december-alignment.ts) where it has the entry, plus two desk-only entries. 1.1 has no table key
// on purpose (it would misfile the retained practice item), and where Claude runs is December 1.6, "Select deployment
// surface and runtime", which the table's 1.2 → 1.2 doesn't reach.
const december = { "1.1": "1.5", "1.2": "1.6", "1.3": "1.3", "1.6": "1.5", "4.2": "4.2", "5.1": "5.1", "5.3": "5.4", "6.2": "6.2", "6.3": "6.1" } as const;
// With no item, ruleOf says the one line that holds on every form of a kind (the recap and the skill cards read it).
const skillCopy = { december, practise, rule: (concept: string) => ruleOf(concept as Concept) };

/** A saved brief, with any line it lacks (lines added since it was saved) taken from the sponsor's draft, so the page
 *  opens on the draft's words for the learner to revise. Old saves keep every line they chose. */
const draftFrom = (saved: Brief | null): Brief =>
  Object.fromEntries(sectionIds.map((id) => [id, saved?.[id] ?? sponsorBrief[id]])) as Brief;

export function HearingDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The line the council session sent you back to change, so the brief opens on it.
  const [lineFocus, setLineFocus] = useState<string | null>(null);
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, setupKey);
  const saved = useMemo(() => state ? rawToBrief(setup) : null, [setup, state]);
  const brief = briefComplete(saved) ? saved : null;
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, !!brief, !!heldDay(state), stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  // A brief saved on an earlier visit opens every line on the sponsor's draft, unmarked, so a replay is decided again from
  // the situation (marking the last choice would hand back a free perfect run); one saved this visit opens as left.
  const [savedNow, setSavedNow] = useState(false);
  const save = useCallback((next: Brief, run?: MissionRun) => { setSavedNow(true); saveSetup(briefToRaw(next), kindRules(next), run); }, [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const replay = !!brief && !savedNow && !lineFocus;
  const open: Record<Stage, boolean> = { hearing: true, brief: counted > 0 || !!saved, council: !!brief };
  const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="hearing-title" data-shift-panel={pack.id} data-dock="talk">
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="hearing-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the hearing" label="Hearing stages" />
    {stage === "hearing" && <TalkHand<Matter> pack={anyPack} story={hearingStory} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
      first={!counted && !saved} stages={nav} onClose={onClose} onNext={() => setStage("brief")} currentGuide={!!currentGuide} />}
    {stage === "brief" && <TalkBrief initial={replay ? { ...sponsorBrief } : draftFrom(saved)} configured={!!brief} save={save} onScene={onScene} onCouncil={() => setStage("council")}
      footer={progress?.(null)} stages={nav} shifts={shifts} focus={lineFocus} onClose={onClose} currentGuide={!!currentGuide} />}
    {stage === "council" && brief && <TalkCouncil brief={brief} state={state} save={(run) => save(brief, run)} onScene={onScene}
      onBrief={(line) => { setLineFocus(line ?? null); setStage("brief"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
  </section></GlossaryScope>;
}

// ---- What the room shows, from the moves so far -------------------------------------------------------------------------

type Move = { item: Matter; route: string; correct: boolean };
const harmOf = (item: Matter, route: string) => { const outcome = pack.consequence(item, route as Route); return !!(outcome.stake || outcome.exposed); };
const isSlice = (kind: Concept) => kind === "slice-holds" || kind === "slice-drops";
const councilSeat = Object.fromEntries(offices.map((office) => [councillors[office], officeIndex(office)])) as Record<string, number>;

/** Who walks up for a speaker: Mae and Darius present by the easel, council members speak from their seats, and the
 *  gallery's reviewer, applicant or official comes to the stand. */
function lookOf(name: string, role: string): HearingLook {
  if (name === "Mae Thompson") return "mae";
  if (name === "Darius Wells") return "darius";
  if (name in councilSeat) return { seat: councilSeat[name] };
  if (/reviewer/i.test(role)) return "reviewer";
  return role === "Applicant" ? "applicant" : "official";
}

/** Where the camera comes in once a move has landed: where that kind of answer acts. */
function landsAt(kind: Concept): NonNullable<HearingScene["look"]> {
  if (kind === "missing-attachment") return "tray";
  if (kind === "ready-to-issue" || kind === "research") return "desk";
  if (isSlice(kind)) return "map";
  return kind === "unpublished" ? "stand" : "board";
}

/** A brief page's place in the room, for the camera while the page is open. */
const pageLook: Record<SectionId, NonNullable<HearingScene["look"]>> = {
  decision: "tray", authority: "desk", research: "desk", disclosure: "stand", surface: "board", cost: "board", rollout: "map", promise: "board", alternatives: "bench",
};
const placeName: Record<NonNullable<HearingScene["look"]>, string> = {
  tray: "the hold tray", desk: "the signing desk", stand: "the witness stand", board: "the board", map: "the rollout map", bench: "the bench",
};
/** Where a page shows in the room: the place the camera turns to, and the board line it fills. */
function roomOf(id: SectionId, heading: string): string {
  const line = `the board's ${heading.replace(/^The /, "").replace(/^./, (letter) => letter.toUpperCase())} line`;
  return pageLook[id] === "board" ? line : `${placeName[pageLook[id]]} and ${line}`;
}

function stampOf(move: Move, id: number): HearingScene["stamp"] {
  const { item, route } = move;
  if (item.kind !== "ready-to-issue" && item.kind !== "research") return null;
  const reviewer = item.reviewer ?? "Reviewer";
  // A booking: the card says what happened to the slot (booked, lost waiting for a yes) or that the permit went early.
  if (item.kind === "ready-to-issue" && item.form === "booking") {
    if (route === "staff") return { id, kind: "signed", reviewer, label: "SLOT BOOKED" };
    if (route === "hold-back") return { id, kind: "unsigned", reviewer, label: "SLOT GONE" };
    if (route === "face-value") return { id, kind: "every-step", reviewer, label: "SIGNED EARLY" };
  }
  if (route === "hold-back") return item.kind === "ready-to-issue" && item.form !== "booking" ? { id, kind: "every-step", reviewer } : null;
  // Signing before the inspection is signed, just too early; sending a permit out with no reviewer is unsigned.
  const unsigned = route === "model" || (item.kind === "ready-to-issue" && item.form !== "booking" && route === "face-value");
  return { id, kind: unsigned ? "unsigned" : "signed", reviewer };
}

/** What Claude told the applicant, on the card over the stand. */
function bubbleOf(move: Move, id: number): HearingScene["bubble"] {
  const { item, route } = move;
  if (item.kind !== "unpublished") return null;
  if (route === "model" || route === "as-asked") return { id, text: `“${item.note}”`, leaked: true };
  if (route === "released") return { id, text: item.form === "letter" ? `Refused: ${item.reason}.` : `Stage: ${item.stage}.`, leaked: false };
  return { id, text: item.form === "letter" ? "Refused." : "Please call the counter.", leaked: false };
}

const stateWords: Record<OfficeState, string> = {
  dark: "not live", live: "live", stopped: "live, with disputed ones back to staff", off: "every application by hand", failing: "live with the failing group",
};
/** The map in words: offices grouped by what the answer did to them ("Downtown and Soulard: live · the other four: not live"). */
function mapWords(states: readonly OfficeState[]): string {
  const groups = new Map<OfficeState, string[]>();
  states.forEach((state, index) => groups.set(state, [...(groups.get(state) ?? []), offices[index]]));
  if (groups.size === 1) return `all six offices: ${stateWords[states[0]]}`;
  return [...groups].map(([state, names]) => `${names.length === 4 ? "the other four" : names.join(" and ")}: ${stateWords[state]}`).join(" · ");
}

function captionOf(move: Move | undefined): string | null {
  if (!move || !isSlice(move.item.kind)) return null;
  const { item, route } = move;
  const below = (item.accuracy ?? 100) < disputedBar;
  const what = route === "hold-back" ? "PILOT STOPPED" : route === "as-asked" ? "ALL SIX OFFICES" : route === "staff" || (route === "measured" && below) ? "DISPUTED BACK TO STAFF" : "CARRYING ON";
  return `WEEK ${item.week} · DISPUTED ${item.accuracy}% · ${what}`;
}

/** Everything the room shows from a list of moves: the board's rows, the bench's votes, the hold tray, and the latest
 *  move's stamp, card and map. `latest` is the move whose result is on screen, if any. */
function movesScene(moves: readonly Move[], latest: { move: Move; id: number } | null): Pick<HearingScene, "votes" | "tray" | "stamp" | "bubble"> {
  const trayMoves = moves.filter(({ item }) => item.kind === "missing-attachment");
  return {
    votes: votesFrom(moves.map(({ item, correct }) => ({ office: item.office, correct }))),
    tray: { held: trayMoves.filter(({ correct }) => !correct).length,
      latest: latest && latest.move.item.kind === "missing-attachment" ? { id: latest.id, held: !latest.move.correct } : null },
    stamp: latest ? stampOf(latest.move, latest.id) : null,
    bubble: latest ? bubbleOf(latest.move, latest.id) : null,
  };
}

const witnessOf = (item: Matter, id: number, name = item.witness, role = item.role): HearingScene["witness"] =>
  ({ id, name, look: lookOf(name, role), exhibit: item.exhibit });

// ---- Stage 1: the hearing, by hand ---------------------------------------------------------------------------------------

/** The answers, deaf for a moment after an item appears: Continue sits where the next item's first answer lands, so a
 *  double click would otherwise answer it unread. */
function SteadyChoices({ onPick, ...rest }: Parameters<typeof RoomChoices>[0]) {
  const [ready, setReady] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setReady(true), 450); return () => window.clearTimeout(timer); }, []);
  return <RoomChoices {...rest} onPick={(key) => { if (ready) onPick(key); }} />;
}

/** The board by hand: each line shows the latest answer on it, red when the record disagreed; the line the current item
 *  tests is lit. */
function handRows(moves: readonly Move[], current: Matter | null): HearingRow[] {
  return sections.map((section) => {
    const last = moves.filter(({ item }) => section.kinds.includes(item.kind)).at(-1);
    const text = last ? answerOf(last.item, last.route)?.label ?? null : null;
    if (current && section.kinds.includes(current.kind)) return { heading: section.heading, text, state: "viewing" };
    return { heading: section.heading, text, state: !last ? "empty" : last.correct ? "entered" : "contradicted" };
  });
}

const hearingStory: HandStory<Matter> = {
  title: "The hearing",
  open: "Open the hearing",
  intro: "People bring the pilot one thing at a time. Say what the pilot does with it.",
  unit: { one: "matter", many: "matters" },
  returning: "The hearing sits again. Each person who comes up gets your answer.",
  conceptOf: (item) => item.kind,
  speaker: (item) => ({ name: item.witness, role: item.role, portrait: item.portrait, line: item.says }),
  box: (item): WorkModel["item"] => ({ ...evidenceOf(item), id: item.id }),
  question: questionOf,
  inRoom: false,
  custom: ({ item, pick }) => {
    const choices = answersOf(item).map(({ key, label }) => ({ key, label }));
    return <SteadyChoices key={item.id} name={questionOf(item)} choices={choices}
      onPick={(key) => { const answer = answersOf(item).find((choice) => choice.key === key)!; pick(answer.route, answer.label); }} />;
  },
  hints: (item) => hintsOf(item),
  rightRule: (concept, item) => ruleOf(concept as Concept, item),
  missNote: (item, _concept, route) => missOf(item, route),
  // Whoever brought it explains, when that's Mae or Darius; otherwise the pack's owner for the kind.
  why: (concept, item) => item.witness === "Mae Thompson" || item.witness === "Darius Wells" ? { name: item.witness } : pack.people.why(concept as Concept),
  clue: (concept) => clues[concept as Concept],
  watch: (item) => watchOf(item),
  // The board behind the bench is too small to read at a glance, so the line an answer wrote is mirrored under the result.
  resultExtra: (item, route, correct) => {
    // The map's lamps are small at 1440×900, so what this answer did to each office is said under the result too.
    const map = officesForRuling(item, route as Route);
    if (map) return <p key={item.id} className={styles.boardRow} data-struck={!correct || undefined}>
      <span>On the rollout map</span> {mapWords(map)}</p>;
    if (landsAt(item.kind) !== "board") return null;
    const section = sectionOfKind(item.kind);
    return <p key={item.id} className={styles.boardRow} data-struck={!correct || undefined}>
      <span>On the board · {section.name}</span> {answerOf(item, route)?.label} <em>{correct ? "stands" : "struck out"}</em></p>;
  },
  readings: (done) => {
    const broken = done.filter(({ item, route }) => harmOf(item, route)).length;
    return broken ? [{ label: "", value: `${broken} owner ${broken === 1 ? "requirement" : "requirements"} broken`, bad: true }] : [];
  },
  // Before an answer the speaker comes up and the camera finds them (the map, for a week's results); while the result is
  // read, the camera goes to where it landed and the room acts it out.
  scene: ({ done, current, reviewing, base }) => {
    const last = done.at(-1);
    const speaking = reviewing ? last?.item ?? null : current?.item ?? null;
    const id = base + done.length - (reviewing ? 1 : 0);
    const latest = reviewing && last ? { move: last, id: base + done.length } : null;
    const lastSlice = [...done].reverse().find(({ item }) => isSlice(item.kind));
    const look = speaking ? lookOf(speaking.witness, speaking.role) : null;
    return reaction({
      witness: speaking ? witnessOf(speaking, id) : null,
      brief: handRows(done, reviewing ? null : speaking),
      ruling: latest ? { id: latest.id, upheld: latest.move.correct } : null,
      offices: lastSlice ? officesForRuling(lastSlice.item, lastSlice.route as Route) ?? offices.map(() => "dark") : offices.map(() => "dark"),
      officeNames,
      caption: captionOf(lastSlice),
      ...movesScene(done, latest),
      look: latest ? landsAt(latest.move.item.kind) : speaking && isSlice(speaking.kind) ? "map" : look && typeof look === "object" ? "bench" : null,
    });
  },
  next: "Write the brief",
  skills: skillCopy,
};

// ---- Stage 2: the brief, one line a page ---------------------------------------------------------------------------------

type LineCopy = { line: string; hint: string };
// Mae on each line: what the sponsor's draft says there (the option `today` marks), in one line at 1440×900; and a
// pointer back to what the hearing showed, never the option to pick.
const lineCopy: Record<SectionId, LineCopy> = {
  decision: { line: "Ruth's draft starts with her chatbot. My log: a missing file costs 2 days in the hold tray; a reply takes 10 minutes to draft.", hint: "Which of the two waits in my line does each option touch?" },
  authority: { line: "The draft lets Claude issue routine permits when it's confident. The rule: a licensed reviewer issues every permit, and one issued comes back only after a hearing.", hint: "Which step in my line can't be taken back? Put the person there, and only there." },
  research: { line: "The draft gives one agent the issue tool and tells it to wait. Most applications need the same three searches; a few need searches nobody can list ahead.", hint: "Which pattern fits searches that vary, and which tool must that step never hold?" },
  disclosure: { line: "The draft shows applicants every status change as it happens. Records also carry reviewers' internal notes, which must stay inside the office.", hint: "What can't leak if Claude never reads it?" },
  surface: { line: "The draft has Anthropic host it on the Claude API, so city IT runs nothing. But the pilot reads applicant records, and city rule keeps those inside our AWS account.", hint: "Start from the rule in my line. Where may applicant records go, and who can run a loop there?" },
  cost: { line: "The draft prices route A at 1¢, its price per try. Lena's sheet: half of A's checks fail and need a 3¢ retry; route B is 2.2¢, done first time.", hint: "From Lena's figures in my line, what does one finished check on route A cost? Compare that with B." },
  rollout: { line: "The draft opens all six offices at once, with no stop line. Disputed applications failed their test before the pilot; everything else runs at 95%.", hint: "Which figure should the stop line watch, and what happens below it?" },
  promise: { line: "The draft keeps Ruth's notice as written: a decision within a day, status up to the minute. Reviewers sign about 40 a day; Claude reads a 6 a.m. copy.", hint: "Which promises in my line does the design itself control?" },
  alternatives: { line: "The draft says nothing about the chatbot it didn't choose. Week 1 went well, but disputed applications failed their test once.", hint: "What was measured, what wasn't, and who watches the rest?" },
};
/** Why each line stands, said after a run on any line the learner hasn't argued at the hearing (a lucky guess still
 *  hears why). One line each; the rollout line covers both weekly kinds. */
const lineWhy = (id: SectionId, kinds: readonly Concept[]) => id === "rollout"
  ? "The stop line watches the group that failed its test, and below it only that group goes back to staff."
  : ruleOf(kinds[0]);
/** One example per kind, made once (the pack's own first variant of each), for kinds the hearing hasn't shown yet. */
const samples = Object.fromEntries(sections.flatMap(({ kinds }) => kinds).map((kind) => {
  const box = evidenceOf(matterFor(kind, 0, kind === "slice-drops" ? { week: 2 } : undefined));
  const sample: PlanSample = { kind: box.kind, headline: box.headline, lines: box.lines, papers: [], concept: kind };
  return [kind, sample];
})) as Partial<Record<Concept, PlanSample>>;

/** The board from a brief: each line's choice, red where the run contradicted it, lit on the page that's open. */
const briefRows = (brief: Brief, struck: ReadonlySet<SectionId>, viewing: string | null): HearingRow[] =>
  sections.map(({ id, heading }) => {
    const text = optionOf(sections.find((section) => section.id === id)!, brief[id])?.label ?? null;
    return { heading, text, state: viewing === id ? "viewing" : !text ? "empty" : struck.has(id) ? "contradicted" : "entered" };
  });

const stepMove = (step: DayStep<Matter>): Move => { const action = step.actions.at(-1)!; return { item: action.item, route: action.route, correct: step.correct }; };

/** A run on the brief, as the room shows it: the member asking, the board, the votes, the map and the latest move. */
function useRunScene(brief: Brief, steps: readonly DayStep<Matter>[], shown: number, running: boolean, onScene: (scene: RoomReaction | null) => void, view: string | null) {
  const scene = useMemo(() => {
    const moves = steps.map(stepMove);
    const last = steps.at(-1);
    const latest = last ? { move: moves.at(-1)!, id: shown } : null;
    const results = resultsSeen(steps);
    const previewMap = !running && view === "rollout";
    const officesNow: readonly OfficeState[] = running ? officesFor(brief.rollout, results) : previewMap ? officesFor(brief.rollout, [...disputedWeeks]) : offices.map(() => "dark");
    const week = results.length;
    return reaction({
      witness: last ? witnessOf(last.customer.item, shown, last.customer.name, "Council member") : null,
      brief: briefRows(brief, contradicted(steps), running ? null : view),
      ruling: latest ? { id: latest.id, upheld: latest.move.correct } : null,
      offices: officesNow, officeNames,
      caption: running && week ? `WEEK ${week} · DISPUTED ${results[week - 1]}%` : previewMap ? "IF THE THREE WEEKS GO AS THE HEARING SAW" : null,
      dim: previewMap,
      asking: last ? officeIndex(last.customer.item.office) : null,
      ...movesScene(moves, latest),
      votes: running ? votesOf(steps) : offices.map(() => "idle"),
      look: latest ? landsAt(latest.move.item.kind) : view ? pageLook[view as SectionId] ?? "board" : "board",
    });
  }, [brief, steps, shown, running, view]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
}

const brokenLine = (steps: readonly DayStep<Matter>[]): RunLine[] => {
  const broken = steps.reduce((sum, step) => sum + step.stake + step.exposed, 0);
  return broken ? [{ label: "", value: `${broken} owner ${broken === 1 ? "requirement" : "requirements"} broken`, bad: true }] : [];
};

function TalkBrief({ initial, configured, save, onScene, onCouncil, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Brief; configured: boolean; save: (brief: Brief, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onCouncil: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Brief>(pack.id, initial);
  const [ran, setRan] = useState<{ brief: Brief; result: DayResult<Matter> } | null>(null);
  const [view, setView] = useState<string | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 1000);
  useRunScene(ran?.brief ?? draft, playback.done, playback.shown, !!ran, onScene, view);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  function run() {
    if (!briefComplete(draft)) return;
    const { result, run: record } = workDay<Matter>(anyPack, "normal", normalHearing(), (customers, limits) => playBrief(draft, customers, limits),
      (customers, limits) => playBrief(sponsorBrief, customers, limits));
    save(draft, record);
    setRan({ brief: draft, result });
  }
  const settings: PlanSetting[] = sections.map((section) => {
    const kind = section.kinds[0];
    return {
      id: section.id, name: section.name, room: roomOf(section.id, section.heading), line: lineCopy[section.id].line, question: section.question,
      hints: [lineCopy[section.id].hint], skill: { code: kit.objectiveOf(kind), name: kit.tag(kind).name },
      options: section.options.map(({ id, label, detail }) => ({ id, label, detail })), picked: draft[section.id] ?? "", today: sponsorBrief[section.id] ?? undefined,
      sample: section.kinds.flatMap((kind) => samples[kind] ?? []), kinds: section.kinds,
    };
  });
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const latest = playback.done.at(-1);
  const asking = latest ? `${latest.customer.name}, council member for ${latest.customer.item.office}, asks about ${practise[latest.customer.item.kind]}.` : null;
  const met = metKinds(shifts);
  const whys = sections.filter(({ kinds }) => !kinds.some((kind) => met.has(kind))).map(({ id, name, kinds }) => `${name}: ${lineWhy(id, kinds)}`);
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The brief" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Read the brief to a normal hearing", rerun: "Read it again", next: "Go to the council session", skip: "Show the whole hearing",
        today: "In the sponsor's draft", room: "In the room", change: "Change the brief" }}
      settings={settings} met={met}
      onPick={(setting, value) => setDraft((brief) => ({ ...brief, [setting]: value }))}
      onView={setView}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: brokenLine(playback.done),
        say: !playback.finished ? asking ?? "The council reads your brief. Each question is answered by one line."
          : wrong.length ? `${wrong.length} of ${ran.result.served} answers didn't stand. Each names the line that gave it.`
          : whys.length ? `Every answer stood. Why the lines you haven't argued at the hearing hold. ${whys.join(" ")}`
          : "Every answer stood. The council session is thirty questions over three weeks, with each week's disputed results." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, sectionIds, blame) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onCouncil} progress={footer} />
  </>;
}

// ---- Stage 3: the council session -----------------------------------------------------------------------------------------

const staff = "Staff time";
const dayWords = { period: "for the session" };
const harmGuess = { id: "harm", label: "Owner requirements broken", detail: "None allowed: one wrong line can break one" };
/** The kit says "Staff follow-up within …"; here those minutes are mostly reviewers signing prepared files. */
const staffWords = (label: string) => label.replace(/^Staff follow-up within/, "Staff time within").replace(/minutes of follow-up/, "minutes of staff time");
const cents = (value: number) => `${Math.round(value)}¢`;

const costsNote = `Each question costs ${pack.day.personCents}¢ of Claude's time. Each file a reviewer signs adds ${pack.day.routeCents.staff ?? 0}¢ and ${pack.day.routeMinutes.staff ?? 0} staff minutes; each check Claude runs from the evidence adds ${pack.day.routeCents.measured ?? 0}¢.`;
/** The spend broken into its parts, so the total can be checked from the screen. */
function spendParts(steps: readonly DayStep<Matter>[]): RunLine {
  const by = (route: string) => steps.filter((step) => step.actions.at(-1)!.route === route).length;
  const signed = by("staff"), checks = by("measured");
  const total = steps.reduce((sum, step) => sum + step.spendCents, 0);
  const asked = steps.length * pack.day.personCents, files = signed * (pack.day.routeCents.staff ?? 0), checked = checks * (pack.day.routeCents.measured ?? 0);
  const rest = total - asked - files - checked;
  return { label: "", value: `${cents(asked)} for ${steps.length} questions + ${cents(files)} for ${signed} signed files + ${cents(checked)} for ${checks} checks${rest ? ` + ${cents(rest)} other` : ""}` };
}

function TalkCouncil({ brief, state, save, onScene, onBrief, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  brief: Brief; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onBrief: (line?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [session, setSession] = useState<{ result: DayResult<Matter>; old: DayResult<Matter> } | null>(null);
  const playback = usePlayback(session?.result.steps ?? null, 700);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  useRunScene(brief, playback.done, playback.shown, !!session, onScene, null);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const ruth = pack.people.bigDay;
  // Something to reason from before the guess: what each question and each signed file costs, and the learner's own
  // brief on the normal hearing (ten questions; the session asks thirty).
  const rehearsal = useMemo(() => {
    const day = playBrief(brief, normalHearing(), limits);
    return `On the normal hearing your brief used ${day.staffMinutes} staff minutes and ${cents(day.spendCents)} for ${day.served} questions; the session asks thirty.`;
  }, [brief, limits]);
  function start() {
    const { result, old, run } = workDay<Matter>(anyPack, "big", councilSession(), (customers, dayLimits) => playBrief(brief, customers, dayLimits),
      (customers, dayLimits) => playBrief(sponsorBrief, customers, dayLimits));
    pending.current = run;
    setSession({ result, old });
  }
  const latest = playback.done.at(-1);
  const finished = session && playback.finished ? (() => {
    const { result, old } = session;
    const before = oldTally(old.steps);
    const broken = result.stake + result.exposed;
    const closest = closestLimit(result, limits, staff, [{ id: "harm", share: broken ? 2 : 0, text: `Owner requirements broken: ${broken}, where none is allowed.` }], dayWords);
    const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
    return {
      passed: result.passed,
      headline: broken === 0 && before.unsigned > 0
        ? <>Over the same three weeks the sponsor&apos;s draft sent out {count(before.unsigned, "permit", "permits")} with no licensed reviewer. Your brief sent none.</>
        : <>{result.correct} of {result.served} answers stood on your brief.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} answers stood` }, ...dayLines(result.steps, limits, staff, "owner requirements broken", dayWords), spendParts(result.steps)],
      old: `The sponsor's draft, same session: ${old.correct} of ${old.served} answers stood, ${count(before.notes, "internal note", "internal notes")} and ${count(before.records, "applicant record", "applicant records")} went where they mustn't, ${old.staffMinutes} minutes of staff time${before.failing ? ", and the failing group stayed live" : ""}.`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals.map((goal) => ({ ...goal, label: staffWords(goal.label) })),
      issues: groupIssues(result.steps, sectionIds, blame),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!session} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Council session" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(sections.map(({ id, name }) => [id, name]))}
      words={{ running: "The council asks; your brief answers. Watch the votes and the map.", skip: "Skip to the vote", again: "Run the session again",
        goals: "To carry the council", plan: "Your brief", parts: "lines", change: "Change the brief",
        guess: "Before the council sits: which limit will your brief come closest to breaking?", guessNote: "A guess, not a score. Picking one opens the session." }}
      person={{ name: ruth.name, role: ruth.role, portrait: ruth.portrait, line: finished ? finished.passed ? pack.day.held : pack.day.missed : pack.day.brief }}
      before={session ? null : { goals: goalLabels(anyPack).map(staffWords),
        plan: sections.map((section) => ({ name: section.heading, value: optionOf(section, brief[section.id])?.label ?? "" })),
        note: `${costsNote} ${rehearsal}${held ? ` Your brief carried the council on ${heldOn(held.date)}.` : ""}`,
        guesses: limitGuesses(limits, staff, [harmGuess], dayWords).map((guess) => ({ ...guess, detail: staffWords(guess.detail) })), onGuess: (id) => { setGuess(id); start(); } }}
      running={session && !playback.finished ? { lines: dayLines(playback.done, limits, staff, "owner requirements broken", dayWords), shown: playback.shown, total: session.result.served,
        latest: latest ? `Week ${latest.customer.item.week} · ${latest.customer.name}, council member for ${latest.customer.item.office}: ${latest.actions.at(-1)!.text}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setSession(null); setGuess(null); }} onPlan={onBrief} progress={footer} />
  </>;
}
