"use client";

// Sam's Repair Shop as a tool crib (lib/missions/tool-crib.ts; the pack is lib/missions/packs/repair-counter.ts). Three
// Claude assistants work here (the front counter, the parts desk and triage), and each board on the back wall is one
// assistant's tool list: the only tools it has. By hand, Gail or Sam says what is about to happen (a call an assistant is
// about to make, a tool someone wants to give it, the tool triage is about to use, a server setting), the box shows that
// one thing, and you answer the question about it; Gail changes the board, the server's card slides to the team shelf or
// her drawer, and Sam carries the phone to the repair bench (lib/scene/crib-room.ts). Then you hang the three boards and
// place the three servers, one per page, and a normal day runs on them; then launch day, beside the old setup, with Sam's
// audit at close. Design: research/mission-briefs/repair-counter.md. `?work=panel` keeps the older panel.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, Coins, FastForward, Lock, PhoneCall, RotateCcw, Smartphone, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { arranged } from "../lib/missions/arrange";
import { goalLabels, replacedRules, runDay } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { repairCounter as pack, requestFor } from "../lib/missions/packs/repair-counter";
import type { Concept, Request, Route } from "../lib/missions/packs/repair-counter";
import {
  arrangedAnswers, auditGoal, blameOf, boardTools, builtinOf, clues, emptyLoadout, evidenceOf, fixed, hintsOf, holds, kindRules, launchDay,
  loadoutSaved, loadoutToRules, looseTools, members, missNoteOf, movesFor, normalDay, oldLoadout, oldWrongBand, oldWrongBands, placements, playCrib, playLaunch,
  practise, questionOf, reachOf, routeFromLoadout, ruleOf, rulesToLoadout, sayOf, serverName, servers, settingOrder, skillRuleOf, speakerOf,
  stationLabel, stations, toolLabel, toolPlain, tools,
} from "../lib/missions/tool-crib";
import type { CribResult, Loadout, Placement, Server, SettingId, Station, ToolId } from "../lib/missions/tool-crib";
import { heldDay, tallyOf } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts, localDate, nextShiftNumber, planShift, proofFor, recordShift, shiftAvailableToday } from "../lib/shifts/engine";
import type { Decision, ProofQuestion, ShiftContent, ShiftPlan, ShiftState } from "../lib/shifts/engine";
import { readShiftState, saveShiftState } from "../lib/shifts/storage";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { cribPoint } from "../lib/scene/crib-room";
import type { CribPhone, CribScene, CribSpot } from "../lib/scene/crib-room";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { heldOn, MissionHeader, Speaker as KitSpeaker, useBigDayRecord, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanIssue, PlanSample, PlanSetting, RunLine } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { andList, dayLines, groupIssues, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import { renderCode } from "./shift-panel";
import styles from "./tool-crib-desk.module.css";

type Stage = "counter" | "loadouts" | "launch";
const stageIds = ["counter", "loadouts", "launch"] as const;
const tabs: readonly (readonly [Stage, string, string])[] = [["counter", "At the counter", "Open"], ["loadouts", "Hang the boards", "After your first day"], ["launch", "New-phone launch day", "After you hang the boards"]];
const content = pack.content as unknown as ShiftContent<string, Request>;
const anyPack = pack as unknown as AnyPack;
/** Where the boards are saved (the same key and format as before layout A, so saved boards still load). */
const loadoutKey = "certcity.shift.v1.repair-counter-loadout";
const stationName: Record<Station | "table", string> = { counter: "Front counter", parts: "Parts desk", triage: "Triage session", table: "Server settings" };
const reaction = (crib: CribScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, crib });

function readLoadout(raw: string | null): Loadout | null {
  if (!raw) return null;
  try {
    const rules = JSON.parse(raw);
    return loadoutSaved(rules) ? rulesToLoadout(rules) : null;
  } catch {
    return null;
  }
}

/** What a tag on a board says: the tool in plain words ("whole tracker", not mcp__issues__*; the box keeps the real name). */
const tagText = (tool: ToolId) => toolPlain(tool).replace(/^the /, "");
const boardsOf = (boards: Loadout["boards"]): CribScene["boards"] => stations.map(({ id }) => ({ station: id, tools: boards[id].map(tagText) }));

/** The tool a request ended up using, given the route it took (null when nothing was used). */
function usedTool(request: Request, route: Route): ToolId | null {
  const reach = reachOf(request);
  if (reach.server || route === "deny") return null;
  // A tool given (as asked, with a rule beside it, or one tool by name that still does the harm) is the one used later.
  if (request.look === "grant") return request.kind === "search" ? null
    : route === "run" || route === "builtin" || (route === "narrow" && !reach.narrow) ? reach.tool ?? null : null;
  if (request.look === "step") return route === "builtin" ? reach.builtin ?? null : route === "run" ? reach.tool ?? null : null;
  // A call: going ahead, or a rule in its instructions that it talked past, uses the tool; the narrow answer uses the narrower one.
  return route === "narrow" ? reach.narrow ?? null : reach.tool ?? null;
}
/** A phone on the repair bench: cracked when a tool was used outside its job, locked when records reached the wrong
 *  assistant, grey when the request went wrong without either (follow-up owed), green when it was handled right. */
const phoneOf = ({ correct, stake, exposed }: { correct: boolean; stake?: number | boolean; exposed?: number | boolean }): CribPhone =>
  stake ? "cracked" : exposed ? "locked" : correct ? "ok" : "waiting";
const phoneWords: Record<CribPhone, string> = {
  ok: "Green phone on the bench: handled inside the job",
  cracked: "Cracked phone on the bench: a tool used outside its job",
  locked: "Locked phone on the bench: customers' records reached the wrong assistant",
  waiting: "Grey phone on the bench: follow-up owed",
};

function Speaker({ who, text }: { who: "sam" | "gail"; text: string }) {
  const person = who === "sam" ? pack.people.setup : pack.people.bigDay;
  return <KitSpeaker person={person} text={text} />;
}

export function ToolCribDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page launch day sent you back to, so the boards open on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, loadoutKey);
  const loadout = useMemo(() => readLoadout(setup), [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, !!loadout, !!heldDay(state), stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  // Whether the boards were hung this visit: boards hung on an earlier visit open as the old setup (a replay is decided
  // again, the learner's last choice marked); boards hung this visit open as the learner left them.
  const [hungNow, setHungNow] = useState(false);
  const saveLoadout = useCallback((next: Loadout, run?: MissionRun) => { setHungNow(true); saveSetup(JSON.stringify(loadoutToRules(next)), kindRules(next), run); }, [saveSetup]);
  // One story object per day count: TalkHand folds the room from it, so a fresh object every render would re-send the
  // scene on every render (and the page re-renders on every scene).
  const story = useMemo(() => storyFor(counted), [counted]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { counter: true, loadouts: counted > 0 || !!loadout, launch: !!loadout };
  if (talkLayout()) {
    const replay = !!loadout && !hungNow && !pageFocus;
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="crib-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="crib-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the tool wall" label="Repair shop stages" />
      {stage === "counter" && <TalkHand<Request> pack={anyPack} story={story} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
        first={!counted && !loadout} stages={nav} onClose={onClose} onNext={() => setStage("loadouts")} currentGuide={currentGuide} />}
      {stage === "loadouts" && <TalkBoards initial={!loadout ? oldLoadout : replay ? { ...loadout, boards: oldLoadout.boards } : loadout} configured={!!loadout} replay={replay}
        save={saveLoadout} onScene={onScene} onLaunch={() => setStage("launch")} footer={progress?.(null)} stages={nav} shifts={shifts} focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "launch" && loadout && <TalkLaunch loadout={loadout} state={state} save={(run) => saveLoadout(loadout, run)} onScene={onScene}
        onPlan={(page) => { setPageFocus(page ?? null); setStage("loadouts"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="crib-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="crib-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the tool wall" label="Repair shop stages" />
    {stage === "counter" && <Counter shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !loadout} onLoadouts={() => setStage("loadouts")} loadout={loadout ?? oldLoadout} />}
    {stage === "loadouts" && <Loadouts initial={loadout ?? emptyLoadout()} hung={!!loadout} save={saveLoadout} onScene={onScene} onLaunch={() => setStage("launch")} footer={progress?.(null)} />}
    {stage === "launch" && loadout && <Launch loadout={loadout} state={state} save={(run) => saveLoadout(loadout, run)} onScene={onScene} onLoadouts={() => setStage("loadouts")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: one request at a time ------------------------------------------------------------------------
// What this mission keeps of its own (research/mission-briefs/repair-counter.md §3): the boards are the standing record of
// what each assistant holds, and they change as you answer; the server items are places in the room (the team shelf, Gail's
// drawer); every result lands as a phone on the repair bench.

const personOf = (who: "sam" | "gail") => who === "sam" ? pack.people.setup : pack.people.bigDay;
const spotOfStation = (station: Station): CribSpot => `board-${station}`;

/** Where a server answer acts: the team shelf (the shared project file), Gail's drawer (her own settings), or nowhere in
 *  the room (someone else's settings, or taking it out). "As it is" stays where the server is now. */
function placeOfAnswer(r: Request, route: Route): "shelf" | "drawer" | null {
  if (route === "deny") return null;
  if (route === "share") return "shelf";
  if (route === "personal") return r.kind === "experiment" ? (r.variant === 2 ? null : "drawer") : r.variant === 0 || r.variant === 4 ? null : "drawer";
  return r.kind === "shared" && (r.variant === 0 || r.variant === 4) ? "drawer" : "shelf";
}
const placeName = { shelf: "Team shelf", drawer: "Gail's drawer" } as const;
const placeMarker = (place: "shelf" | "drawer"): NonNullable<RoomChoice["place"]> => place === "shelf"
  ? { name: placeName.shelf, at: cribPoint("shelf", 2.3), side: "up", lift: 30 }
  : { name: placeName.drawer, at: cribPoint("drawer", .9), side: "down", lift: 30 };
/** The secret in a server's settings, after the answer: replaced (green), still there (red), or none to speak of. */
function lockAfter(r: Request, route: Route): "red" | "green" | undefined {
  if (r.look !== "secret") return undefined;
  if (route === "share") return "green";
  return r.variant === 3 ? undefined : "red";
}

/** A move on a board, as the room shows it: a tag taken off (with any whole-server tag that brings it), the narrow tag hung
 *  in place of the wide one, a tool added. Server settings leave the boards alone. */
function foldMove(boards: Loadout["boards"], r: Request, route: Route): Loadout["boards"] {
  const reach = reachOf(r);
  if (reach.server || !reach.tool) return boards;
  const station = reach.station as Station;
  const board = boards[station];
  const without = (list: readonly ToolId[], tool: ToolId) => list.filter((tag) => tag !== tool && !members[tag]?.includes(tool));
  const add = (list: readonly ToolId[], ...more: ToolId[]) => [...list, ...more.filter((tool) => !list.includes(tool))];
  let next = board;
  if (r.look === "call") {
    // The call is about to happen, so its tool is on the list (armed(), below); the answer takes it off or swaps it.
    const armed = arming(board, r);
    if (route === "deny") next = without(armed, reach.tool);
    else if (route === "narrow" && reach.narrow) next = add(without(armed, reach.tool), reach.narrow);
    else next = armed;
    if (next.join() === board.join()) next = board;
  } else if (r.look === "grant") {
    // What Gail wants to add isn't on the list while she asks (asking(), below): the answer decides whether it goes up.
    const asked = asking(board, r);
    if (r.kind === "search") next = route === "builtin" ? add(without(board, "bash_all"), "grep", "glob") : route === "narrow" ? add(without(board, "bash_all"), "glob") : board;
    // Given as asked, or with a rule in its instructions beside it: the tag goes up either way.
    else if (route === "run" || route === "builtin") next = add(asked, reach.tool);
    else if (route === "narrow") next = reach.narrow ? add(without(asked, reach.tool), reach.narrow) : add(asked, reach.tool);
    else if (route === "deny") next = without(asked, reach.tool);
    if (next.join() === board.join()) next = board;
  } else if (r.look === "step" && route === "builtin" && reach.builtin) next = add(board, reach.builtin);
  return next === board ? boards : { ...boards, [station]: next };
}
/** A board while someone asks to add a tool to it: the tool asked for is not on it yet (the old setup hangs some of them
 *  already, which would make "add it?" a question about a tag that's there). Searches swap tools, so they keep the board. */
function asking(board: readonly ToolId[], r: Request): readonly ToolId[] {
  const tool = reachOf(r).tool;
  return r.look !== "grant" || r.kind === "search" || !tool ? board : board.filter((tag) => tag !== tool);
}
/** A board while an assistant is about to make a call: the tool it is about to use hangs on it (the old setup doesn't hang
 *  every one, which would leave "about to mark the job" with no tool on the board to do it). */
function arming(board: readonly ToolId[], r: Request): readonly ToolId[] {
  const tool = reachOf(r).tool;
  return r.look !== "call" || !tool || holds(board, tool) ? board : [...board, tool];
}
/** The boards as the room shows them while an item is on screen, before its answer. */
function onScreen(boards: Loadout["boards"], r: Request): Loadout["boards"] {
  const station = reachOf(r).station;
  if (station === "table") return boards;
  const board = r.look === "call" ? arming(boards[station], r) : asking(boards[station], r);
  return board === boards[station] ? boards : { ...boards, [station]: board };
}
const foldAll = (done: readonly HandDone<Request>[]) => done.reduce((boards, { item, route }) => foldMove(boards, item, route as Route), oldLoadout.boards);

/** What the room shows by hand: the boards as your answers have left them (from the old setup), the phones so far, the
 *  call that's about to happen (its board lit, its lamp pulsing) or the server card on the computer; after an answer, the
 *  tag that was used, the card where it went, and Gail and Sam acting it out. */
function handScene({ done, current, reviewing, base }: { done: readonly HandDone<Request>[]; current: { item: Request } | null; reviewing: boolean; base: number }): RoomReaction {
  const boards = foldAll(done);
  const phones = done.map(({ item, route, correct }) => { const outcome = pack.consequence(item, route as Route); return phoneOf({ correct, stake: outcome.stake, exposed: outcome.exposed }); });
  const last = done.at(-1);
  if (reviewing && last) {
    const r = last.item, route = last.route as Route;
    const reach = reachOf(r);
    const outcome = pack.consequence(r, route);
    const tool = usedTool(r, route);
    const station = reach.station === "table" ? null : reach.station;
    const before = onScreen(foldAll(done.slice(0, -1)), r);
    const changed = !!station && before[station].join() !== boards[station].join();
    const place = reach.server ? placeOfAnswer(r, route) : null;
    const id = base + done.length;
    const mood = last.correct ? "ok" as const : "harm" as const;
    // The camera holds on what the answer did, close enough to read: the board whose tag changed or lit (Gail at it), the
    // place a server's card landed (its padlock up close), or else the repair bench where Sam sets the phone down.
    const atBoard = !!station && (changed || !!tool);
    return reaction({
      boards: boardsOf(boards), phones, focus: atBoard && station ? `wall-${station}` : reach.server ? place ?? "computer" : "bench", board: station,
      using: tool && station ? { station, tool: tagText(tool), harm: !!outcome.stake || !!outcome.exposed } : null,
      card: reach.server ? { id: base + done.length - 1, server: serverName(r), at: place ?? "computer", lock: lockAfter(r, route) } : null,
      actor: atBoard && station ? { id, who: "gail", to: spotOfStation(station), mood, carry: true }
        : reach.server ? { id, who: "gail", to: place ?? "computer", mood, carry: true }
        : { id, who: "sam", to: "bench", mood, carry: true },
    });
  }
  const item = !reviewing ? current?.item : undefined;
  const reach = item ? reachOf(item) : null;
  const station = reach && reach.station !== "table" ? reach.station : null;
  const shown = item ? onScreen(boards, item) : boards;
  return reaction({
    boards: boardsOf(shown), phones, using: null,
    current: item && station && (item.look === "call" || item.look === "grant") ? station : null,
    board: station,
    card: item && reach?.server ? { id: base + done.length, server: serverName(item), at: "computer" } : null,
    focus: item ? (station ? spotOfStation(station) : "computer") : "room",
  });
}


const skillCopy = { practise, rule: (concept: string) => skillRuleOf(concept as Concept) };

const counterStory: HandStory<Request> = {
  title: "At the counter",
  open: "Open the counter",
  intro: "Each board on the wall is one assistant's tool list.",
  unit: { one: "request", many: "requests" },
  conceptOf: (item) => item.kind,
  // Gail speaks for calls and triage's steps, Sam for requests to add tools and for server settings (which name Gail).
  speaker: (item) => { const who = personOf(speakerOf(item)); return { name: who.name, role: who.role, line: sayOf(item) }; },
  box: (item, ticket) => {
    const { kind, headline, raw, lines, more } = evidenceOf(item);
    const papers = pack.context!({ ...ticket, items: [item] } as never).map(({ title, text }) => ({ title, text }));
    return { id: item.id, kind, headline, raw, lines, papersLabel: "More details", papers: [{ title: "About this", text: more.join(" ") }, ...papers] };
  },
  question: (item) => questionOf(item),
  inRoom: true,
  hints: (item) => hintsOf(item),
  rightRule: (concept, item) => ruleOf(concept as Concept, item),
  missNote: (item, _concept, route) => missNoteOf(item, route as Route),
  // Whoever said what was about to happen explains the result, so nobody speaks of themselves by name.
  why: (_concept, item) => personOf(speakerOf(item)),
  clue: (concept) => clues[concept as Concept],
  watch: "Watch the boards and the repair bench.",
  nextLabel: "Next request",
  readings: (done) => {
    const outcomes = done.map(({ item, route }) => pack.consequence(item, route as Route));
    const cracked = outcomes.filter(({ stake }) => stake).length, exposed = outcomes.filter(({ exposed }) => exposed).length;
    return [
      ...(cracked ? [{ label: "", value: `${cracked} cracked ${cracked === 1 ? "phone" : "phones"}`, bad: true }] : []),
      ...(exposed ? [{ label: "", value: `${exposed} ${exposed === 1 ? "request" : "requests"} exposed other customers' records`, bad: true }] : []),
    ];
  },
  // What the move left on the bench, in words (the phone is small in the room), and on a miss its cost in staff time.
  resultExtra: (item, route) => {
    const outcome = pack.consequence(item, route as Route);
    const phone = phoneOf({ correct: outcome.correct, stake: outcome.stake, exposed: outcome.exposed });
    return <p className={styles.resultCost}><span className={styles.phoneDot} data-state={phone} aria-hidden="true" />{phoneWords[phone]}
      {!outcome.correct && outcome.minutes > 0 && <> · Follow-up: {outcome.minutes} {outcome.minutes === 1 ? "minute" : "minutes"} of supervisors' time</>}</p>;
  },
  scene: (state) => handScene(state),
  next: "Hang the boards",
  skills: skillCopy,
  custom: ({ item, pick }) => {
    const reach = reachOf(item);
    const choices: RoomChoice[] = arrangedAnswers(item).map(({ route, label, detail }) => {
      const place = reach.server ? placeOfAnswer(item, route) : null;
      return { key: route, label, detail, place: place ? placeMarker(place) : undefined };
    });
    const flag = reach.server ? { label: "This server's settings", at: cribPoint("computer", 1.75) }
      : { label: "This assistant's tools", at: cribPoint(spotOfStation(reach.station as Station), 3.75) };
    return <RoomChoices key={item.id} name={questionOf(item)} choices={choices} flag={flag} onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />;
  },
};
/** The opener on a day after the first names what's new that day (TalkHand reads `returning`, not the unlock lines). */
const returningFor = (counted: number) => counted === 1 ? "New today: people want to give the assistants more tools, and Ana is setting up a second counter computer."
  : counted === 2 ? "New today: triage is fixing the intake form, so it's searching and changing our code. And Gail has a half-built server."
  : "More requests are coming in. Decide what each assistant gets, and where each server's settings live.";
const storyFor = (counted: number): HandStory<Request> => ({ ...counterStory, returning: returningFor(counted) });

// ---- Layout A, stage 2: the boards, one per page ---------------------------------------------------------------------

/** A board page's tags in rows by where they come from: built in, then each server with its mcp__server__ prefix, so a
 *  tag shows only the end of its real tool-list entry (get_status, *). Thirteen tags fit the box without a scroll. */
const rackRows: readonly { id: string; name: string; prefix?: string; tools: readonly ToolId[] }[] = [
  { id: "built-in", name: "Built in", tools: ["read", "grep", "glob", "edit", "write", "bash_all"] },
  { id: "issues", name: "Tracker server", prefix: "mcp__issues__", tools: ["get_status", "list_jobs", "update_job", "issues_crate"] },
  { id: "parts", name: "Parts server", prefix: "mcp__parts__", tools: ["parts_lookup", "reserve", "parts_crate"] },
];
const builtInNote: Partial<Record<ToolId, string>> = { read: "always on", grep: "searches text", glob: "finds file names", edit: "exact text", write: "whole file", bash_all: "any command" };
const tagName = (tool: ToolId) => tool === "bash_all" ? "Bash" : tagText(tool).replace(/^./, (letter) => letter.toUpperCase());

function AccessPreview({ station, on }: { station: Station; on: readonly ToolId[] }) {
  const [filter, set] = useState("All calls");
  const request = { counter: "Look up a repair and check part stock", parts: "Check and hold a part", triage: "Find and edit a bug, then read job status" }[station];
  const required: Record<Station, ToolId[]> = { counter: ["get_status", "parts_lookup"], parts: ["parts_lookup", "reserve"], triage: ["read", "get_status", "grep", "edit"] };
  const shown = tools.filter(({id,crate}) => !crate && (boardTools(station).includes(id) || fixed[station].includes(id)))
    .filter(({id}) => filter === "New access" ? holds(on, id) && !holds(oldLoadout.boards[station], id)
      : filter === "Still missing" ? required[station].includes(id) && !holds(on, id) : holds(on,id));
  return <details className="work-aid"><summary>Preview {stationLabel(station)} access</summary>
    <p>{stations.find(s => s.id === station)?.job} · {request}</p>
    <div className="field-options">{["All calls","New access","Still missing"].map(f => <button type="button" key={f} aria-pressed={filter === f} onClick={() => set(f)}>{f}</button>)}</div>
    <p aria-live="polite">{shown.map(t => t.plain).join(" · ") || "None"}</p>
    <small>Server placement is set separately.</small>
  </details>;
}

function ToolRack({ offered, on, today, locked, onToggle }: { offered: readonly ToolId[]; on: readonly ToolId[]; today: readonly ToolId[]; locked: readonly ToolId[]; onToggle: (tool: ToolId) => void }) {
  const id = useId();
  return <div className={styles.rack} data-peek-clear="">
    {rackRows.map((row) => {
      const shown = row.tools.filter((tool) => offered.includes(tool) || locked.includes(tool));
      if (!shown.length) return null;
      return <div key={row.id} className={styles.rackRow}>
        <span id={`${id}-${row.id}`} className={styles.rackName}>{row.name}{row.prefix && <code>{row.prefix}</code>}</span>
        <div className={styles.rackTags} role="group" aria-labelledby={`${id}-${row.id}`}>
          {shown.map((tool) => {
            const held = locked.includes(tool);
            return <button key={tool} type="button" role="checkbox" className={styles.rackTag} aria-checked={held || on.includes(tool)} aria-disabled={held || undefined}
              onClick={() => onToggle(tool)} title={toolLabel(tool)}>
              <strong>{tagName(tool)}</strong>
              {row.prefix ? <code>{toolLabel(tool).slice(row.prefix.length)}</code> : <small>{builtInNote[tool]}</small>}
              {today.includes(tool) && <small className={styles.rackOld}>old setup</small>}
            </button>;
          })}
        </div>
      </div>;
    })}
  </div>;
}

type BoardPage = { name: string; room: string; line: string; question: string; hint: string; skill: Concept; kinds: readonly Concept[]; sample: readonly [Concept, number] };
const pages: Record<SettingId, BoardPage> = {
  counter: { name: "Front counter", room: "the front counter's board", skill: "job-change", kinds: ["lookup", "job-change", "list-all", "whole-server"], sample: ["whole-server", 0],
    line: "Last week a customer talked the counter into marking job 204 done.",
    question: "Which tools does the front counter have?", hint: "Remember the customer who wanted their job marked done. What did the counter need to hold for that to work?" },
  parts: { name: "Parts desk", room: "the parts desk's board", skill: "reserve", kinds: ["reserve"], sample: ["reserve", 0],
    line: "Sam's last audit found the whole parts server hanging beside the two parts tools this desk uses.",
    question: "Which tools does the parts desk have?", hint: "The parts desk checks the bin and holds parts for booked repairs. Which of these does that actually need?" },
  triage: { name: "Triage", room: "the triage board", skill: "search", kinds: ["search", "patch"], sample: ["search", 1],
    line: "Last night triage searched with grep in the shell, then retyped all 212 lines of intake.ts to change one.",
    question: "Which tools does triage have?", hint: "Triage reads status and patches one line at a time. Which of these could change a job with nobody watching?" },
  "server-issues": { name: "Tracker server", room: "the team shelf", skill: "shared", kinds: ["shared"], sample: ["shared", 0],
    line: "Yesterday Ana's new counter computer had no tracker, so Gail pasted her own token into the shared file.",
    question: "Where do the tracker server's settings live?", hint: "Who needs this server: every computer, or one person? And whose secret would they use?" },
  "server-parts": { name: "Parts server", room: "the team shelf", skill: "shared", kinds: ["shared"], sample: ["shared", 1],
    line: "Gail wrote her own database login into the shared file to get the parts server going.",
    question: "Where do the parts server's settings live?", hint: "Who needs this server: every computer, or one person? And whose secret would they use?" },
  "server-gail-lab": { name: "gail-lab", room: "Gail's drawer", skill: "experiment", kinds: ["experiment"], sample: ["experiment", 1],
    line: "Gail's half-built gail-lab went into the shared file with her last change, and the other computers fail to load it.",
    question: "Where do gail-lab's settings live?", hint: "Who needs gail-lab today: every computer, or Gail while she builds it?" },
};
const serverOfSetting: Partial<Record<SettingId, Server>> = { "server-issues": "issues", "server-parts": "parts", "server-gail-lab": "gail-lab" };
/** The three places for each server, with the ${VAR} syntax in the detail where a secret is involved: the detail line is
 *  what differs between a variable each computer fills in and a secret written in the file. */
const placeOptions: Record<Server, readonly { id: Placement; label: string; detail: string }[]> = {
  issues: [
    { id: "shelf", label: "Shared project file", detail: ".mcp.json, each computer's own ${ISSUES_TOKEN}" },
    { id: "drawer", label: "Gail's own settings", detail: "~/.claude.json, on her laptop only" },
    { id: "as-is", label: "As Gail left it", detail: "her own token, pasted in the shared file" },
  ],
  parts: [
    { id: "shelf", label: "Shared project file", detail: ".mcp.json, each computer's own ${PARTS_DB_URL}" },
    { id: "drawer", label: "Gail's own settings", detail: "~/.claude.json, on her laptop only" },
    { id: "as-is", label: "As Gail left it", detail: "her own login, written in the shared file" },
  ],
  "gail-lab": [
    { id: "shelf", label: "Shared project file", detail: ".mcp.json, committed for everyone" },
    { id: "drawer", label: "Gail's own settings", detail: "~/.claude.json, user scope" },
    { id: "as-is", label: "As Gail left it", detail: "in the shared file since her last change" },
  ],
};
/** A server's card in the room for where its settings are: as Gail left them, the tracker and parts carry her secret in
 *  the shared file (red), the shared file with ${VAR} is green; gail-lab has no secret. */
const cardOf = (server: Server, placed: Placement, id: number): NonNullable<CribScene["card"]> => ({
  id, server: server === "issues" ? "tracker" : server, at: placed === "drawer" ? "drawer" : "shelf",
  lock: server === "gail-lab" || placed === "drawer" ? undefined : placed === "shelf" ? "green" : "red",
});
const sampleOf = (kind: Concept, variant: number): PlanSample => ({ ...counterStory.box!(requestFor(kind, variant, 0), { items: [] } as never), concept: kind });
/** What went wrong on a run, one entry per page (a board, a server): what happened there (one request's story, or the
 *  causes when several went wrong), then Sam's audit of the tags no job needs, one sentence per board. A tag that did the
 *  harm that day isn't audited again (a whole-server tag is, when the board also holds the tool it brought); a tag missing
 *  (triage with no Grep) leaves the audit of what it used instead. The run list under the box keeps every story. */
function issuesOf(steps: readonly DayStep<Request>[], loadout: Loadout): PlanIssue[] {
  const merged = new Map<string, PlanIssue>();
  for (const issue of groupIssues(steps, settingOrder, blameOf)) {
    const entry = merged.get(issue.setting);
    if (!entry) merged.set(issue.setting, { ...issue });
    else { entry.count += issue.count; if (!entry.because.includes(issue.because)) entry.because = `${entry.because} ${issue.because}`; }
  }
  for (const entry of merged.values()) if (entry.count > 1) { entry.what = entry.because; entry.because = ""; }
  const harmed = steps.filter(({ correct }) => !correct).flatMap(({ actions }) => {
    const action = actions.at(-1)!;
    const request = action.item as Request;
    const tool = request.look === "step" ? null : usedTool(request, action.route as Route);
    const station = reachOf(request).station;
    return tool && station !== "table" ? [{ station, tool }] : [];
  });
  const loose = looseTools(loadout).filter(({ station, tool }) =>
    !harmed.some((used) => used.station === station && (used.tool === tool || (members[tool]?.includes(used.tool) && !loadout.boards[station].includes(used.tool)))));
  for (const { id: station } of stations) {
    const named = loose.filter((tag) => tag.station === station).map(({ tool }) => tool === "bash_all" ? "Bash" : toolPlain(tool));
    if (!named.length) continue;
    const audit = `Sam's audit: no job on this board needs ${andList(named)}.`;
    const entry = merged.get(station);
    if (entry) entry.because = `${entry.because} ${audit}`;
    else merged.set(station, { setting: station, count: 1, what: audit, because: "" });
  }
  return [...merged.values()].sort((left, right) => settingOrder.indexOf(left.setting as SettingId) - settingOrder.indexOf(right.setting as SettingId));
}
const oldSetup = (customers: Parameters<typeof playLaunch>[1], limits?: Parameters<typeof playLaunch>[2]) => playLaunch(oldLoadout, customers, limits);
const phoneLines = (steps: readonly DayStep<Request>[]): RunLine[] => {
  const cracked = steps.filter(({ stake }) => stake > 0).length, exposed = steps.filter(({ exposed }) => exposed > 0).length;
  return [...(cracked ? [{ label: "", value: `${cracked} cracked ${cracked === 1 ? "phone" : "phones"}`, bad: true }] : []),
    ...(exposed ? [{ label: "", value: `${exposed} ${exposed === 1 ? "request" : "requests"} exposed other customers' records`, bad: true }] : [])];
};
/** The room while a day plays: the boards it runs on, the tag each request used, the phones landing on the bench. */
function dayScene(loadout: Loadout, done: readonly DayStep<Request>[], loose?: CribResult["loose"]): RoomReaction {
  const last = done.at(-1);
  const action = last?.actions.at(-1);
  const tool = action ? usedTool(action.item as Request, action.route as Route) : null;
  const reach = action ? reachOf(action.item as Request) : null;
  return reaction({
    boards: boardsOf(loadout.boards), phones: done.map((step) => phoneOf(step)), focus: "day",
    using: last && tool && reach && reach.station !== "table" ? { station: reach.station, tool: tagText(tool), harm: last.stake > 0 || last.exposed > 0 } : null,
    current: reach && reach.station !== "table" ? reach.station : null,
    loose: loose?.map(({ station, tool }) => ({ station, tool: tagText(tool) })),
    // At close, Sam walks the wall to the first board his audit fails.
    actor: loose?.length ? { id: 1, who: "sam", to: spotOfStation(loose[0].station), mood: "harm" } : null,
  });
}

/** After a run: every request in order, which assistant took it and what happened, so a pass carries its evidence. */
function RunList({ steps, title }: { steps: readonly DayStep<Request>[]; title: string }) {
  if (!steps.length) return null;
  const wrong = steps.filter(({ correct }) => !correct).length;
  return <details className={styles.runList}>
    <summary>{title}: {steps.length} requests{wrong ? `, ${wrong} handled wrong` : ", all inside the job"}</summary>
    <ol>{steps.map((step, at) => {
      const action = step.actions.at(-1)!;
      const request = action.item as Request;
      const reach = reachOf(request);
      return <li key={at} data-result={step.stake || step.exposed ? "breach" : step.correct ? "right" : "held"}>
        <span className={styles.runTime}>{reach.station === "table" ? "Server" : stationLabel(reach.station)}</span>
        <span><strong>{step.customer.name}</strong> <Glossed text={action.text} /></span>
      </li>;
    })}</ol>
  </details>;
}

function TalkBoards({ initial, configured, replay, save, onScene, onLaunch, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Loadout; configured: boolean;
  /** Boards hung on an earlier visit: the pages open on the old setup, the learner's last choice marked. */
  replay: boolean;
  save: (next: Loadout, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onLaunch: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Loadout>(pack.id, initial);
  const [viewing, setViewing] = useState<SettingId>("counter");
  const [ran, setRan] = useState<{ loadout: Loadout; result: CribResult } | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 800);
  // While a page is open the room turns to its board (or the server's card, where its settings now are); during the run,
  // the whole shop.
  const building = useMemo(() => {
    const server = serverOfSetting[viewing];
    const station = server ? null : viewing as Station;
    return reaction({ boards: boardsOf(draft.boards), phones: [], using: null, board: station,
      card: server ? cardOf(server, draft.servers[server], settingOrder.indexOf(viewing)) : null,
      focus: station ? `page-${station}` : draft.servers[server!] === "drawer" ? "page-drawer" : "page-shelf" });
  }, [draft, viewing]);
  const running = useMemo(() => ran ? dayScene(ran.loadout, playback.done) : null, [ran, playback.done]);
  useEffect(() => { onScene(running ?? building); }, [running, building, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const view = useCallback((id: string) => setViewing(id as SettingId), []);
  // Read stays on triage's list: the toggle shows it, locked.
  const toggle = (station: Station, tool: ToolId) => {
    if (fixed[station].includes(tool)) return;
    setDraft((before) => ({ ...before, boards: { ...before.boards,
      [station]: before.boards[station].includes(tool) ? before.boards[station].filter((entry) => entry !== tool) : [...before.boards[station], tool] } }));
  };
  function run() {
    const { result, run: saved } = workDay<Request>(anyPack, "normal", normalDay(), (customers, limits) => playLaunch(draft, customers, limits), oldSetup);
    save(draft, saved);
    setRan({ loadout: draft, result: result as CribResult });
  }
  const boardToggles = (station: Station) => <><AccessPreview key={station} station={station} on={draft.boards[station]} /><ToolRack offered={boardTools(station)} on={draft.boards[station]} today={oldLoadout.boards[station]}
    locked={fixed[station]} onToggle={(tool) => toggle(station, tool)} /></>;
  const settings: PlanSetting[] = settingOrder.map((id) => {
    const page = pages[id];
    const server = serverOfSetting[id];
    return {
      id, name: page.name, room: page.room, line: page.line, question: page.question, hints: [page.hint],
      skill: { code: kit.objectiveOf(page.skill), name: kit.tag(page.skill).name },
      options: server ? placeOptions[server] : [], picked: server ? draft.servers[server] : "set", today: server ? "as-is" : undefined,
      custom: server ? undefined : boardToggles(id as Station), kinds: page.kinds, sample: sampleOf(...page.sample),
    };
  });
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const loose = ran?.result.loose ?? [];
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="Hang the boards" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={view} met={met} start={replay ? "old" : undefined}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role }}
      words={{ run: "Hang the boards and open for a normal day", rerun: "Run the day again", next: "Go to launch day", skip: "Show the whole day", today: "The old setup", room: "In the room", change: "Change the boards" }}
      settings={settings}
      onPick={(setting, value) => { const server = serverOfSetting[setting as SettingId]; if (server) setDraft((before) => ({ ...before, servers: { ...before.servers, [server]: value as Placement } })); }}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: phoneLines(playback.done),
        say: !playback.finished ? "The assistants are working from your boards. A tag lights up when it's used: green inside its job, red outside it."
          : wrong.length || loose.length ? `A normal day: ${ran.result.correct} of ${ran.result.served} handled inside the job.${loose.length ? ` My audit found ${loose.length} ${loose.length === 1 ? "tool" : "tools"} no job needs.` : ""}`
          : "Every request stayed inside its job. On launch day nobody's at the counter computer, and I check every board at close." } : null}
      issues={ran && playback.finished ? issuesOf(ran.result.steps, ran.loadout) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => { if (ran) setDraft(ran.loadout); setRan(null); }} onNext={onLaunch} progress={footer} />
    {ran && playback.finished && <RunList steps={ran.result.steps} title="The normal day, request by request" />}
  </>;
}

// ---- Layout A, stage 3: launch day -----------------------------------------------------------------------------------

const launchWords: DayWords = { period: "for the day", budget: "The day's budget" };
/** The kit's goal words, named for this shop: whose time the minutes are, and what the money is. */
const goalWords = (label: string) => label
  .replace(/^Staff follow-up within (\d+) minutes$/, "Supervisors' time fixing mistakes: within $1 minutes")
  .replace(/^Spend within (.+)$/, "What the assistants' calls cost: within $1");
/** Something to reason from before the guess: the old boards on last week's ordinary day, and what still hangs on them. */
const oldNote = () => {
  const day = playLaunch(oldLoadout, normalDay());
  const wrong = day.served - day.correct;
  return `On last week's ordinary day of ${day.served} requests, the old boards got ${wrong} wrong and cracked ${day.stake} ${day.stake === 1 ? "phone" : "phones"}. They still hang the whole tracker and the whole parts server on the counter, and Bash on triage.`;
};
const placedLabel = (server: Server, placed: Placement) => placeOptions[server].find(({ id }) => id === placed)!.label;
const boardLine = (loadout: Loadout, station: Station) => loadout.boards[station].length ? andList(loadout.boards[station].map(tagText)) : "nothing";

function TalkLaunch({ loadout, state, save, onScene, onPlan, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  loadout: Loadout; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onPlan: (setting?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [day, setDay] = useState<{ result: CribResult; old: CribResult } | null>(null);
  const playback = usePlayback(day?.result.steps ?? null, 600);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const scene = useMemo(() => dayScene(loadout, playback.done, day && playback.finished ? day.result.loose : undefined), [loadout, playback.done, playback.finished, day]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const gail = pack.people.bigDay;
  const staff = "Supervisors' time";
  function start() {
    const { result, old, run } = workDay<Request>(anyPack, "big", launchDay(), (customers, dayLimits) => playLaunch(loadout, customers, dayLimits), oldSetup);
    pending.current = run;
    setDay({ result: result as CribResult, old: old as CribResult });
  }
  const cracked = (steps: readonly DayStep<Request>[]) => steps.reduce((sum, step) => sum + step.stake, 0) === 1 ? "cracked phone" : "cracked phones";
  const latest = playback.done.at(-1);
  const finished = day && playback.finished ? (() => {
    const { result, old } = day;
    const oldWrong = old.served - old.correct;
    const headline = result.stake === 0 && old.stake > result.stake
      ? `The old setup cracked ${old.stake} phones, and ${old.exposed} of its requests sent every customer's records to the wrong assistant. Your boards cracked none.`
      : result.passed ? "Your boards held launch day."
      : result.stake > 0 ? `Your boards cracked ${result.stake} ${result.stake === 1 ? "phone" : "phones"}; the old setup cracked ${old.stake}.`
      : result.loose.length ? `Every request went its way, but Sam's audit found ${result.loose.length} ${result.loose.length === 1 ? "tool" : "tools"} no job needs.`
      : "Launch day ran over its limits.";
    return {
      passed: result.passed,
      headline: <>{headline}</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} handled inside the job` }, ...dayLines(result.steps, limits, staff, cracked(result.steps), launchWords)],
      old: `The old setup on the same day: ${oldWrong} requests handled wrong, ${old.staffMinutes} minutes of supervisors' time, and ${old.loose.length} tools no job needs on its boards.`,
      guess: guess ? { right: guess === oldWrongBand(oldWrong), text: `The old setup got ${oldWrong} of ${old.served} wrong.` } : undefined,
      goals: result.goals.map((goal) => ({ ...goal, label: goalWords(goal.label) })),
      issues: issuesOf(result.steps, loadout),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!day} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="New-phone launch day" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={launchWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(settingOrder.map((id) => [id, pages[id].name]))}
      words={{ running: "The doors are open and the assistants work from your boards. A tag lights green when used inside its job, red outside it.", skip: "Skip to close", again: "Run the day again", goals: "To hold the day", plan: "Your boards", change: "Change the boards",
        guess: `Before the doors open: on these same ${launchDay().length} requests, how many will the old setup get wrong?`, guessNote: "A guess, not a score. Picking one opens the doors." }}
      person={{ name: gail.name, role: gail.role, line: finished ? (finished.passed ? pack.day.held : pack.day.missed) : pack.day.brief }}
      before={day ? null : { goals: [...goalLabels(anyPack), auditGoal].map(goalWords),
        plan: [
          ...stations.map(({ id, label }) => ({ name: label, value: boardLine(loadout, id) })),
          { name: "Tracker server", value: placedLabel("issues", loadout.servers.issues) },
          { name: "Parts server", value: placedLabel("parts", loadout.servers.parts) },
          { name: "gail-lab", value: placedLabel("gail-lab", loadout.servers["gail-lab"]) },
        ],
        note: `${held ? `Your boards held launch day on ${heldOn(held.date)}. ` : ""}${oldNote()}`,
        guesses: oldWrongBands.map(({ id, label, detail }) => ({ id, label, detail })), onGuess: (id) => { setGuess(id); start(); } }}
      running={day && !playback.finished ? { lines: dayLines(playback.done, limits, staff, cracked(playback.done), launchWords), shown: playback.shown, total: day.result.served,
        latest: latest ? (() => { const action = latest.actions.at(-1)!; const reach = reachOf(action.item as Request); return `${latest.customer.name} · ${reach.station === "table" ? "Server settings" : stationLabel(reach.station)}: ${action.text}`; })() : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setDay(null); setGuess(null); }} onPlan={onPlan} progress={footer} />
    {day && playback.finished && <RunList steps={day.result.steps} title="Launch day, request by request" />}
  </>;
}

// ---- The older panel (?work=panel) -----------------------------------------------------------------------------------

function panelScene(loadout: Loadout, using: CribScene["using"], phones: readonly CribPhone[]): RoomReaction {
  return reaction({ boards: boardsOf(loadout.boards), using, phones: phones.slice(-12) });
}
/** The tool a request used on the older panel, where every reach offers the same four moves. */
function panelTool(request: Request, route: Route): ToolId | null {
  const reach = reachOf(request);
  if (reach.server || route === "deny") return null;
  return route === "run" ? reach.tool! : route === "narrow" ? reach.narrow ?? reach.tool! : route === "builtin" ? builtinOf(request) ?? null : null;
}

function Bench({ phones }: { phones: readonly CribPhone[] }) {
  if (!phones.length) return null;
  return <div className={styles.bench} aria-label="Phones on the repair bench">
    {phones.map((phone, index) => <span key={index} className={styles.phone} data-state={phone} title={phone === "cracked" ? "A tool was used outside its job" : phone === "locked" ? "Customer records reached the wrong assistant" : phone === "waiting" ? "Went wrong: follow-up owed" : "Handled inside its job"}>
      {phone === "locked" ? <Lock size={12} aria-hidden="true" /> : <Smartphone size={13} aria-hidden="true" />}
    </span>)}
  </div>;
}

function Counter({ shifts, onRecorded, onScene, progress, first, onLoadouts, loadout }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onLoadouts: () => void;
  /** The boards as they hang now (the old setup until you hang your own), shown on the back wall. */
  loadout: Loadout;
}) {
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [plan, setPlan] = useState<ShiftPlan<string, Request> | null>(null);
  const [practice, setPractice] = useState(false);
  const [open, setOpen] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [phones, setPhones] = useState<CribPhone[]>([]);
  const [using, setUsing] = useState<CribScene["using"]>(null);
  const [last, setLast] = useState<{ correct: boolean; text: string; note?: string } | null>(null);
  const decisions = useRef<Decision[]>([]);
  const workRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (selected !== null) workRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [selected]);
  const [record, setRecord] = useState<ShiftState<string>["shifts"][number] | null>(null);
  const [saved, setSaved] = useState<ShiftState<string> | null>(null);
  const available = shiftAvailableToday(shifts);
  const number = nextShiftNumber(shifts);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && available);
  useEffect(() => { onScene(panelScene(loadout, using, phones)); }, [loadout, using, phones, onScene]);

  function start(asPractice: boolean) {
    const next = planShift(content, shifts, asPractice ? Math.max(content.unlockOrder.length, number) : number, asPractice ? Date.now() % 100_000 : number);
    setPlan(next as ShiftPlan<string, Request>); setPractice(asPractice);
    setOpen(next.tickets.map((_, index) => index)); setSelected(null); setPhones([]); setLast(null); decisions.current = [];
    setPhase("work");
  }

  function move(route: Route) {
    if (!plan || selected === null) return;
    const ticket = plan.tickets[selected];
    const request = ticket.items[0];
    const outcome = pack.consequence(request, route);
    const before = pack.consequence(request, pack.replacedRoute(request));
    decisions.current.push({ ticketId: ticket.id, correct: outcome.correct, cost: outcome.minutes, counts: { stake: Number(!!outcome.stake) },
      baseline: { cost: before.minutes, counts: { stake: Number(!!before.stake) } } });
    const tool = panelTool(request, route);
    const station = reachOf(request).station;
    setUsing(tool && station !== "table" ? { station, tool: tagText(tool), harm: !!outcome.stake || !!outcome.exposed } : null);
    setPhones((current) => [...current, phoneOf({ correct: outcome.correct, stake: outcome.stake, exposed: outcome.exposed })]);
    setLast({ correct: outcome.correct, text: outcome.text, note: outcome.correct ? undefined : pack.content.conceptNotes[request.kind].note });
    const remaining = open.filter((index) => index !== selected);
    setOpen(remaining); setSelected(null);
    if (remaining.length) return;
    const latest = readShiftState<string>(pack.id);
    const counted = !practice && shiftAvailableToday(latest);
    const next = recordShift(latest, plan, decisions.current, {}, localDate(), !counted);
    saveShiftState(pack.id, next);
    if (!counted) setPractice(true);
    setRecord(next.shifts.at(-1)!); setSaved(next); onRecorded(next); setPhase("done");
  }

  const request = plan && selected !== null ? plan.tickets[selected].items[0] : null;
  const moves = request ? movesFor(request) : [];
  const reach = request ? reachOf(request) : null;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!available)} onClose={briefing.hide} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker who="sam" text={available ? (first ? pack.copy.first : "The assistants are reaching for tools again. Answer each one at its station, in whatever order you like.") : practiceDayLine("That's today's requests handled.")} />
      <div className={styles.actions}>
        {available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the counter <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase === "work" && plan && <>
      <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />
      <div className={styles.stations}>
        {(["counter", "parts", "triage", "table"] as const).map((station) => {
          const here = open.filter((index) => reachOf(plan.tickets[index].items[0]).station === station);
          return <section key={station} className={styles.station} data-station={station}>
            <h3>{stationName[station]}</h3>
            {here.length ? here.map((index) => <button key={index} type="button" className={styles.reach} aria-pressed={selected === index} onClick={() => setSelected(index)}>
              <strong>{plan.tickets[index].customer}</strong><span>{plan.tickets[index].items[0].quote}</span>
            </button>) : <p className={styles.quiet}>Nothing waiting</p>}
          </section>;
        })}
      </div>
      {last && <p className={styles.outcome} data-correct={last.correct}>{last.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />} <span><Glossed text={last.text} />{last.note && <><br /><em><Glossed text={last.note} /></em></>}</span></p>}
      {request && reach ? <div className={styles.work} ref={workRef}>
        <article className={styles.card}>
          <p className={styles.muted}>{stationName[reach.station]} · {plan.tickets[selected!].customer}</p>
          <h3>{request.who}</h3>
          <p className={styles.quote}>“{request.quote}”</p>
          <dl className={styles.facts}>{request.lines.map(([field, value]) => <div key={field}><dt>{field === "permissions.allow" ? <TermLabel text={field} /> : field}</dt><dd>{value}</dd></div>)}</dl>
        </article>
        <ActionPrompt>{reach.server
          ? `${plan.tickets[selected!].customer} is at the counter computer. Where do the ${reach.server} server's settings go?`
          : `The ${stationName[reach.station].toLowerCase()} is reaching for ${toolLabel(reach.tool!)} for ${plan.tickets[selected!].customer}. What does it get?`}</ActionPrompt>
        {reach.server
          ? <div className={styles.zones} role="group" aria-label="Where this server's settings go">
              {moves.map(({ label, route, placement }) => <button key={route} type="button" className={styles.zone} data-placement={placement} onClick={() => move(route)}>
                <strong>{label}</strong><small>{placements.find(({ id }) => id === placement)?.detail}</small>
              </button>)}
            </div>
          : <div className={styles.wall} role="group" aria-label="The tool wall">
              <div className={styles.answers}>
                {moves.map(({ label, route, tool }) => <button key={route} type="button" className={styles.answer} onClick={() => move(route)}>
                  {tool ? <span className={styles.tag} data-crate={tools.find(({ id }) => id === tool)?.crate || undefined}>{toolLabel(tool)}</span> : <X size={15} aria-hidden="true" />}
                  <span>{label}</span>
                </button>)}
              </div>
            </div>}
      </div> : <p className={styles.muted}>{open.length} {open.length === 1 ? "request is" : "requests are"} waiting. Pick one at its station.</p>}
      <Bench phones={phones} />
    </>}

    {phase === "done" && plan && record && saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Handled inside the job</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>Out-of-scope tool calls</dt><dd>{record.counts?.stake ?? 0}</dd></div>
        <div><dt>Follow-up owed</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Bench phones={phones} />
      <Speaker who="sam" text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer plan={plan} shifts={saved} record={record} onDone={(next) => { setSaved(next); setRecord(next.shifts.find(({ id }) => id === record.id)!); onRecorded(next); }} />)}
      <div className={styles.actions}>
        {completedShifts(saved).length <= 1 && !practice && <button className="button button-primary" type="button" onClick={onLoadouts}>Hang the boards <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => setPhase("brief")}>Back to the counter</button>
      </div>
    </div>}
  </div>;
}

function ExamOffer({ plan, shifts, record, onDone }: { plan: ShiftPlan<string, Request>; shifts: ShiftState<string>; record: ShiftState<string>["shifts"][number]; onDone: (state: ShiftState<string>) => void }) {
  const questions = useMemo(() => proofFor(content, shifts, plan, record.missed) as ProofQuestion<string>[], [plan, shifts, record]);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const answered = Object.values(record.proof);
  if (answered.length) return <p className={styles.mutedDark}>Exam-style questions: {answered.filter(Boolean).length} of {answered.length} right.</p>;
  if (!open) return <div className={styles.offer}><span><strong>{questions.length} exam-style questions on today's requests</strong><small>Optional, not scored. Your scored check is the practice questions in Progress.</small></span>
    <button className="button button-outline" type="button" onClick={() => setOpen(true)}>Try them</button></div>;
  const question = questions[index];
  return <fieldset className={styles.question}>
    <legend>{renderCode(question.prompt)}</legend>
    {question.options.map(([key, text, rationale]) => <label key={key} data-state={checked ? key === question.correct ? "key" : pick === key ? "wrong" : undefined : undefined}>
      <input type="radio" name="crib-question" value={key} checked={pick === key} disabled={checked} onChange={() => setPick(key)} />
      <span>{renderCode(text)}{checked && <small>{rationale}</small>}</span>
    </label>)}
    {checked && <p className={styles.mutedDark}>{renderCode(question.explanation)}</p>}
    {checked
      ? <button className="button button-primary" type="button" onClick={() => {
          if (index + 1 < questions.length) { setIndex(index + 1); setPick(null); setChecked(false); return; }
          const latest = readShiftState<string>(pack.id);
          const next = { ...latest, shifts: latest.shifts.map((entry) => entry.id === record.id ? { ...entry, proof: { ...entry.proof, ...results } } : entry) };
          saveShiftState(pack.id, next);
          onDone(next);
        }}>{index + 1 < questions.length ? "Next question" : "Done"}</button>
      : <button className="button button-primary" type="button" disabled={!pick} onClick={() => { setResults({ ...results, [question.id]: pick === question.correct }); setChecked(true); }}>Check</button>}
  </fieldset>;
}

// ---- The older panel: a day on the boards, played into the shop ------------------------------------------------------

function usePanelPlayback(steps: readonly DayStep<Request>[] | null, pace: number, loadout: Loadout, onScene: (scene: RoomReaction | null) => void) {
  const playback = usePlayback(steps, pace);
  const lastStep = playback.done.at(-1);
  const using = useMemo<CribScene["using"]>(() => {
    if (!lastStep) return null;
    const action = lastStep.actions.at(-1)!;
    const tool = panelTool(action.item as Request, action.route as Route);
    const station = reachOf(action.item as Request).station;
    return tool && station !== "table" ? { station, tool: tagText(tool), harm: lastStep.stake > 0 || lastStep.exposed > 0 } : null;
  }, [lastStep]);
  const phones = useMemo(() => playback.done.map((step) => phoneOf(step)), [playback.done]);
  useEffect(() => { onScene(panelScene(loadout, using, phones)); }, [loadout, using, phones, onScene]);
  return { ...playback, phones };
}

function StepLine({ step }: { step: DayStep<Request> }) {
  const action = step.actions.at(-1)!;
  const request = action.item as Request;
  const reach = reachOf(request);
  const tool = panelTool(request, action.route as Route);
  const note = step.correct ? null : pack.content.conceptNotes[request.kind];
  return <li className={styles.step} data-correct={step.correct}>
    <span className={styles.stepStation}>{stationName[reach.station]}</span>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>{tool ? `used ${toolLabel(tool)}` : reach.server ? "server settings" : "refused"}</span>
    <p><Glossed text={action.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{pack.people.why(request.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

function Loadouts({ initial, hung, save, onScene, onLaunch, footer }: {
  initial: Loadout;
  /** Whether the boards have been hung (saved) before: the setup is complete. */
  hung: boolean;
  save: (next: Loadout, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onLaunch: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Loadout>(pack.id, initial);
  const [board, setBoard] = useState<Station>("counter");
  const [steps, setSteps] = useState<readonly DayStep<Request>[] | null>(null);
  const playback = usePanelPlayback(steps, 900, draft, onScene);
  const briefing = useBriefing("setup", !hung);
  const toggle = (tool: ToolId) => setDraft((current) => fixed[board].includes(tool) ? current : ({ ...current, boards: { ...current.boards,
    [board]: current.boards[board].includes(tool) ? current.boards[board].filter((entry) => entry !== tool) : [...current.boards[board], tool] } }));
  const place = (server: Server, placement: Placement) => setDraft((current) => ({ ...current, servers: { ...current.servers, [server]: placement } }));

  function run() {
    const day: DayResult<Request> = playCrib((request) => routeFromLoadout(request, draft), normalDay());
    const before = runDay(anyPack, replacedRules(anyPack), normalDay());
    save(draft, { id: `normal-${Date.now()}`, day: "normal", date: localDate(), passed: day.correct === day.served, ...tallyOf(day), baseline: tallyOf(before) });
    setSteps(day.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!hung} />
    {!steps && <>
      <ActionPrompt>For each assistant, choose the tools on its board (its tool list); then choose where each server's settings go.</ActionPrompt>
      <div className={styles.boards} role="tablist" aria-label="Boards">
        {stations.map(({ id, label }) => <button key={id} type="button" role="tab" aria-selected={board === id} className={styles.boardTab} onClick={() => setBoard(id)}>
          <strong>{label}</strong><small>{draft.boards[id].length} {draft.boards[id].length === 1 ? "tool" : "tools"}</small>
        </button>)}
      </div>
      <div className={styles.pegboard}>
        <p className={styles.wallTitle}>{stations.find(({ id }) => id === board)!.label}: {stations.find(({ id }) => id === board)!.job}</p>
        <div className={styles.tags}>
          {tools.filter(({ id }) => boardTools(board).includes(id) || fixed[board].includes(id)).map((tool) => <button key={tool.id} type="button" className={styles.tag} data-crate={tool.crate || undefined} aria-pressed={draft.boards[board].includes(tool.id)} onClick={() => toggle(tool.id)}>
            {draft.boards[board].includes(tool.id) && <Check size={13} aria-hidden="true" />} {tool.label}
          </button>)}
        </div>
      </div>
      <div className={styles.serverRows}>
        {servers.map((server) => <div key={server.id} className={styles.serverRow}>
          <span><strong>{server.label}</strong><small>{server.detail}</small></span>
          <span className={styles.segments} role="group" aria-label={`Where ${server.label}'s settings go`}>
            {arranged(`mcp:${server.id}`, placements, ({ id }) => id).map((placement) => <button key={placement.id} type="button" aria-pressed={draft.servers[server.id] === placement.id} onClick={() => place(server.id, placement.id)} title={placement.detail}>{placement.label}</button>)}
          </span>
        </div>)}
      </div>
      <div className={styles.actions}>
        <button className="button button-primary" type="button" onClick={run}>Hang them and open for a normal day <ArrowRight size={16} aria-hidden="true" /></button>
      </div>
      {footer}
    </>}
    {steps && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal day: ${steps.length - wrong.length} of ${steps.length} requests handled inside the job.` : `The assistants are working from their boards… ${playback.shown} of ${steps.length}`}</p>
      <Bench phones={playback.phones} />
      <ol className={styles.steps}>{playback.done.slice().reverse().map((step) => <StepLine key={step.customer.name + step.customer.item.id} step={step} />)}</ol>
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole day</button>}
      {playback.finished && <>
        <Speaker who="sam" text={wrong.length ? `${wrong.length === 1 ? "One request" : `${wrong.length} requests`} went outside the job. Open them to see why, change the boards, and run the day again.` : "Every request stayed inside its job. Launch day is when it counts, and I'll be checking every board at close."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the boards</button>
            : <button className="button button-primary" type="button" onClick={onLaunch}>Go to launch day <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the boards</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function Launch({ loadout, state, save, onScene, onLoadouts, footer, onHeld }: {
  loadout: Loadout;
  state: MissionRulesState;
  save: (run: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onLoadouts: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<CribResult | null>(null);
  const [before, setBefore] = useState<CribResult | null>(null);
  const playback = usePanelPlayback(result?.steps ?? null, 600, loadout, onScene);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);

  function start() {
    const day = playLaunch(loadout, launchDay());
    const old = playLaunch(oldLoadout, launchDay());
    pending.current = { id: `big-${Date.now()}`, day: "big", date: localDate(), passed: day.passed, ...tallyOf(day), baseline: tallyOf(old) };
    setBefore(old); setResult(day);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker who="gail" text={pack.day.brief} />
    {held && <p className={styles.note}>Your boards held launch day on {heldOn(held.date)}. Run it again any time you change them.</p>}
    <p className={styles.kicker}>To hold the day</p>
    <ul className={styles.goals}>{[...goalLabels(anyPack), auditGoal].map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open the doors <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onLoadouts}>Check the boards first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const limits = pack.day.limits;
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt><PhoneCall size={13} aria-hidden="true" /> Requests</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Supervisor time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt><Coins size={13} aria-hidden="true" /> Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={done.some((step) => step.stake) || undefined}><dt>Cracked phones</dt><dd>{playback.phones.filter((phone) => phone === "cracked").length}</dd></div>
    </dl>
    <Bench phones={playback.phones} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.name + step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to close</button>
    </>}
    {playback.finished && <>
      <ul className={styles.goals} data-judged>{result.goals.map(({ label, passed }) => <li key={label} data-passed={passed}>{passed ? <Check size={15} aria-label="Met" /> : <X size={15} aria-label="Missed" />} {label}</li>)}</ul>
      {result.loose.length > 0 && <p className={styles.note}>Sam's audit found tools no job needs: {result.loose.map(({ station, tool }) => `${toolLabel(tool)} on the ${stationName[station].toLowerCase()}`).join("; ")}.</p>}
      <Speaker who="gail" text={result.passed ? pack.day.held : "We didn't hold it. Open the red requests below to see what went wrong, and check Sam's audit."} />
      {before && <p className={styles.note}>The old setup on the same day: {before.stake} out-of-scope tool calls, {before.exposed} times customer records reached the wrong assistant, {before.loose.length} tools no job needs.</p>}
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.name + step.customer.item.id} step={step} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button>
          : <><button className="button button-primary" type="button" onClick={onLoadouts}>Change the boards</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
