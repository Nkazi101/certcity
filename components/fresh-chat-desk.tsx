"use client";

// Central Library's shared reference desk as a new-chat test bench (lib/missions/reference-project.ts; brief
// research/mission-briefs/reference-project.md). A new chat in the Project starts from the Project: its rules, its files
// and what its memory kept, never anyone else's chats. By hand, each change that reaches the desk gets one question
// about it (where it goes in the Project; what should change before the next patron; how chats reach the drive; where
// the next patron starts) with three answers, each marked where it would act in the reading room, and a new chat at one
// of the four stations then loads the Project and answers the patron question that tests it, on the station's screen.
// Then the Project is built once, one part per page, and a normal morning plays on it; on Monday at the desk thirty-two
// patrons each open a new chat, beside the old way on the same questions. The room answers in 3D
// (lib/scene/freshchat-room.ts): the station screens, the Project binder, the memory boxes, the cables from the stations
// to the drive, the grate on the circulation drawer, the tray for what stays out, and the patrons who walk in, wait for
// their answer and leave or go to the service desk. Layout A is the default; `?work=panel` keeps the older panel.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, BookOpen, Cable, Check, FastForward, FilePlus2, MessageSquarePlus, PenLine, RotateCcw, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { referenceProject as pack, librarians } from "../lib/missions/packs/reference-project";
import type { Concept, DeskItem, Route } from "../lib/missions/packs/reference-project";
import {
  answersOf, arriveOnBench, benchOf, blameOfStep, boxOf, chatModes, chatRun, clips, clues, emptyBench, groupOf, hintsOf, kindRules, memoryModes,
  migrateShifts, missNoteOf, mondayAtTheDesk, normalMorning, oldSetup, placeOnBench, playProject, practise, questionOf, reachesRecords, resetOf, ruleOf, rules,
  rulesToSetup, scopes, settingOrder, setupSaved, setupToRules, shelfFiles, startSetup, targetLabel, targetsFor,
} from "../lib/missions/reference-project";
import type { BenchView, ChatRun, ProjectSetup, SettingId } from "../lib/missions/reference-project";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { freshchatPoint } from "../lib/scene/freshchat-room";
import type { FreshchatLook, FreshchatScene, FreshchatScreen } from "../lib/scene/freshchat-room";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { Fields, TalkDay, TalkPlan, Toggles, metKinds } from "./missions/plan-layouts";
import type { PlanSample, PlanSetting, RunLine } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { groupIssues, talkLayout } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import styles from "./fresh-chat-desk.module.css";

type Stage = "bench" | "project" | "monday";
const setupKey = "certcity.shift.v1.reference-project-setup";
const stageIds = ["bench", "project", "monday"] as const;
const tabs: readonly (readonly [Stage, string, string])[] = [["bench", "The test bench", "Open"], ["project", "The Project", "After your first day"], ["monday", "Monday at the desk", "After you build it"]];
const firstName = (name: string) => name.split(" ")[0];
const anyPack = pack as unknown as AnyPack;
const idle: readonly (FreshchatScreen | null)[] = [null, null, null, null];

export function FreshChatDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page Monday sent you back to change, so the Project opens on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  const { state, shifts: saved, setShifts, setup: raw, saveSetup } = useMissionData(pack as never, setupKey);
  // Records from before cite-rule folded into old-chat-rule count for the rule it became.
  const shifts = useMemo(() => saved ? migrateShifts(saved) : saved, [saved]);
  const setup = useMemo(() => readSetup(raw), [raw]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, !!setup, !!heldDay(state), stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  // Whether the Project has been saved this visit: one set up on an earlier visit opens as Tess found it (a replay is
  // decided again), one set up this visit opens as the learner left it.
  const [setUpNow, setSetUpNow] = useState(false);
  const save = useCallback((next: ProjectSetup, run?: MissionRun) => { setSetUpNow(true); saveSetup(JSON.stringify(setupToRules(next)), kindRules(next), run); }, [saveSetup]);
  if (!stage || !state || !shifts) return null;
  // A replay starts from Tess's Project: the two cards (Toggles, which the plan doesn't put back) here, and each one-choice
  // page in TalkPlan, with the learner's last choice marked. Sent back from Monday on one page, it stays the learner's own.
  const replay = !!setup && !setUpNow && !pageFocus;
  const open: Record<Stage, boolean> = { bench: true, project: counted > 0 || !!setup, monday: !!setup };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="freshchat-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="freshchat-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the test bench" label="Reference desk stages" />
      {stage === "bench" && <TalkHand<DeskItem> pack={anyPack} story={benchStory} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
        first={!counted && !setup} stages={nav} onClose={onClose} onNext={() => setStage("project")} currentGuide={currentGuide} />}
      {stage === "project" && <TalkProject initial={!setup ? startSetup() : replay ? { ...setup, instructions: startSetup().instructions, knowledge: startSetup().knowledge } : setup}
        configured={!!setup} replay={replay} save={save} onScene={onScene} onMonday={() => setStage("monday")}
        footer={progress?.(null)} stages={nav} shifts={shifts} focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "monday" && setup && <TalkMonday setup={setup} state={state} save={(run) => save(setup, run)} onScene={onScene}
        onProject={(page) => { setPageFocus(page ?? null); setStage("project"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="freshchat-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="freshchat-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the test bench" label="Reference desk stages" />
    {stage === "bench" && <Bench shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !setup} onProject={() => setStage("project")} />}
    {stage === "project" && <ProjectStage initial={setup ?? startSetup()} configured={!!setup} save={save} onScene={onScene} onMonday={() => setStage("monday")} footer={progress?.(null)} />}
    {stage === "monday" && setup && <Monday setup={setup} state={state} save={(run) => save(setup, run)} onScene={onScene} onProject={() => setStage("project")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A: the same three stages in the conversation box -----------------------------------------------------------
// What this mission keeps of its own (research/mission-map.md, research/mission-briefs/reference-project.md): the answer
// is a place in the Project (the room marks where each answer would act), and every result is a small simulation: the
// testing station's screen opens on "New chat. Nothing in it yet.", loads only what the Project holds, then answers.

const reaction = (freshchat: FreshchatScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, freshchat });
const connectorOfView = (view: BenchView): FreshchatScene["connector"] => view.login ? "drive" : view.reach.length ? "program" : "none";
function screenFor(chat: ChatRun, token: number, tally?: string, large?: boolean): FreshchatScreen {
  return {
    token, librarian: librarians[chat.station], instructions: chat.loaded.instructions, files: chat.loaded.files, reach: chat.loaded.reach, login: chat.loaded.login,
    chats: chat.loaded.chats, question: chat.question, reply: chat.reply.text, cites: chat.reply.cites, correct: chat.correct, tally,
    memory: chat.memory, cleared: chat.loaded.cleared, ...(large ? { large } : {}),
  };
}
/** The bench for one change: the Project as the desk has it, the change arrived, and (once answered) placed. */
const benchFor = (item: DeskItem, route?: Route) => {
  const arrived = arriveOnBench(emptyBench(), item);
  return route ? placeOnBench(arrived, item, route as Route) : arrived;
};
const citesRecords = (chat: ChatRun) => chat.reply.cites.includes("Circulation records");
/** Where the camera looks while a change is in front of you: the binder for placing, the cabinet for the drive, the
 *  station for a chat that remembers or a librarian's long chat. */
function lookOf(item: DeskItem): FreshchatLook {
  switch (groupOf(item)) {
    case "reach": return "cabinet";
    case "start": return `station-${item.station}`;
    case "change": return item.kind === "patron-memory" || item.counter ? `station-${item.station}` : "lectern";
    default: return "lectern";
  }
}
/** A right answer that sends the patron to people who check (an exception, an account question): they walk to the
 *  service desk, as they should. */
const referred = (item: DeskItem) => item.topic === "exception" || item.topic === "records";
const tessBeat = (item: DeskItem, route: Route): NonNullable<FreshchatScene["tess"]>["beat"] | null => {
  const group = groupOf(item);
  if (group === "reach") return "cabinet";
  if (group !== "where" && item.kind !== "retired-rev") return null;
  return route === "knowledge" ? "tab" : route === "instructions" ? "strip" : route === "keep-out" ? "tray" : route === "retire" ? "pull" : null;
};

/** The room by hand: every station's latest chat from today's moves, and the change in front of you (or its result). */
function handScene({ done, current, reviewing, base }: { done: readonly HandDone<DeskItem>[]; current: { item: DeskItem } | null; reviewing: boolean; base: number }): RoomReaction {
  const screens: (FreshchatScreen | null)[] = [null, null, null, null];
  let outside = 0;
  done.forEach(({ item, route }, at) => {
    const view = benchFor(item, route as Route);
    screens[item.station] = screenFor(chatRun(item, route as Route, view), base + at + 1);
    if (view.outside) outside += 1;
  });
  const last = done.at(-1);
  if (reviewing && last) {
    const item = last.item, route = last.route as Route;
    const view = benchFor(item, route);
    const chat = chatRun(item, route, view);
    const exposed = chat.exposed && citesRecords(chat) && reachesRecords(view);
    const beat = tessBeat(item, route);
    // The tested station's screen comes forward in large type while the result is read, and the camera frames it.
    screens[item.station] = screenFor(chat, base + done.length, undefined, true);
    return reaction({
      instructions: view.instructions.length, files: view.files, connector: connectorOfView(view), stations: screens, breach: exposed,
      mode: "hand", look: `screen-${item.station}`, outside,
      memoryFlag: item.kind === "patron-memory" && !item.counter ? { station: item.station, fate: route === "retire" ? "binned" : "kept", token: base + done.length } : null,
      patron: { token: base + done.length - 1, station: item.station, fate: !chat.correct ? "wrong" : referred(item) ? "referred" : "served" },
      tess: beat && beat !== "cabinet" ? { token: base * 2 + done.length * 2 + 1, beat } : null,
      alarmed: exposed ? item.station : null,
    });
  }
  if (current) {
    const item = current.item;
    const view = benchFor(item);
    // The testing station goes idle: its new chat opens once you answer.
    screens[item.station] = null;
    const group = groupOf(item);
    return reaction({
      instructions: view.instructions.length, files: view.files, connector: connectorOfView(view), stations: screens, breach: false,
      mode: "hand", look: lookOf(item), outside,
      patron: { token: base + done.length, station: item.station, fate: "waiting" },
      tess: group === "where" || item.kind === "retired-rev" ? { token: base * 2 + done.length * 2, beat: "bring" } : group === "reach" ? { token: base * 2 + done.length * 2, beat: "cabinet" } : null,
    });
  }
  return reaction({ instructions: 0, files: [], connector: "none", stations: screens, breach: false, mode: "hand", look: "stations", outside });
}

// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/reference-project.md §1).
const december = { "3.1": "3.1", "3.4": "3.3", "5.1": "5.1", "5.2": "5.2", "5.3": "5.3", "5.4": "5.4", "6.2": "6.2" } as const;
const skillCopy = { december, practise, rule: (concept: string) => rules[concept as Concept] };
const unspoken = (text: string) => !text.includes("“");

const benchStory: HandStory<DeskItem> = {
  title: "The test bench",
  open: "Start today's changes",
  icon: <MessageSquarePlus size={16} aria-hidden="true" />,
  intro: "Each change reaches every new chat at the desk, or none. You decide where.",
  unit: { one: "change", many: "changes" },
  returning: "Today's changes are in. Each one goes somewhere in the Project, or nowhere, and a new chat tests it.",
  conceptOf: (item) => item.kind,
  // Reese or Tess says what is about to happen; whoever brought it is named inside the line.
  speaker: (item) => { const who = item.from === pack.people.brief.name ? pack.people.brief : pack.people.bigDay; return { name: who.name, role: who.role, portrait: who.portrait, line: item.says }; },
  box: (item) => {
    const box = boxOf(item);
    return { kind: box.kind, headline: box.headline, lines: box.facts, papers: box.papers, papersLabel: "More details",
      body: box.body ? <p className={styles.excerpt}><Glossed text={box.body} /></p> : undefined };
  },
  question: questionOf,
  // The answers are in the box; the room marks where each would act, and which station's new chat tests it.
  inRoom: true,
  custom: ({ item, pick }) => {
    const answers = answersOf(item);
    const choices: (RoomChoice & { route: Route })[] = answers.map(({ route, label, detail, place }) => ({ key: route, route, label, detail,
      place: { name: place.name, at: freshchatPoint(place.spot, .3), side: place.side, lift: place.lift } }));
    const own = groupOf(item) === "start" || item.kind === "patron-memory" || item.counter === "long-chat";
    return <RoomChoices key={item.id} name={questionOf(item)} choices={choices}
      preview={route => {
        const effect = {
          instructions: "Project rule", knowledge: "Reference file", connector: "Own Drive permissions",
          "whole-drive": "Shared access to all folders", retire: "Old material removed",
          "fresh-chat": "Project context only", "keep-out": "No new material",
        }[route as Route];
        return <div data-copy>Lena · Existing conversation retained<br/>Omar and the next new desk · {effect}</div>;
      }}
      flag={{ label: own ? "The next patron sits here" : `${firstName(librarians[item.station])}'s station tests it`, at: freshchatPoint(`screen-${item.station}`, .1) }}
      onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />;
  },
  hints: (item) => hintsOf(item),
  rightRule: (concept, item) => item ? ruleOf(item) : rules[concept as Concept],
  missNote: (item, _concept, route) => missNoteOf(item, route as Route),
  // Whoever told you about it explains the result.
  why: (_concept, item) => ({ name: item.from }),
  clue: (concept) => clues[concept as Concept],
  // The reply is in the box as well as on the station's screen, when the result doesn't already quote it. After a miss,
  // Tess sets the Project back, so the next change is tested on its own.
  resultNote: (item, route) => {
    const outcome = pack.consequence(item, route as Route);
    const quote = unspoken(outcome.text) ? `${firstName(librarians[item.station])}'s new chat: “${chatRun(item, route as Route, benchFor(item, route as Route)).reply.text}”` : "";
    const reset = outcome.correct ? "" : resetOf(item, route as Route);
    return [quote, reset].filter(Boolean).join(" ") || undefined;
  },
  watch: (item) => `${firstName(librarians[item.station])}'s screen comes forward: it opened empty, loaded the Project, then answered.`,
  nextLabel: "Next change",
  readings: (done) => {
    const outcomes = done.map(({ item, route }) => pack.consequence(item, route as Route));
    const stale = outcomes.filter(({ stake }) => stake).length, exposed = outcomes.filter(({ exposed: out }) => out).length;
    // A breakdown of the misses the bar already counts, not more misses.
    return [
      ...(stale ? [{ label: "", value: `of them ${stale} out of date or made up`, bad: true }] : []),
      ...(exposed ? [{ label: "", value: `${stale ? "" : "of them "}${exposed} let private details out`, bad: true }] : []),
    ];
  },
  scene: ({ done, current, reviewing, base }) => handScene({ done, current, reviewing, base }),
  next: "Build the Project",
  skills: skillCopy,
};

/** Each page of the Project in Reese's words, the question, and a pointer back to the day by hand. */
const pages: Record<SettingId, { name: string; room: string; line: string; question: string; hint: string; skill: Concept | "3.4"; look: FreshchatLook; kinds: readonly Concept[] }> = {
  rules: { name: "Standing rules", room: "the instructions card on the binder", look: "lectern", skill: "refer-rule", kinds: ["old-chat-rule", "refer-rule", "guess-rule"],
    line: "Every new chat on Monday follows this card. Nobody will be adding rules mid-morning.", question: "Which rules go on the card?",
    hint: "Think of the new chat that left out the contact line, and the line that guessed from past visits." },
  files: { name: "Files to answer from", room: "the knowledge tabs on the binder", look: "lectern", skill: "glossary", kinds: ["new-revision", "glossary", "retired-rev", "restricted-file"],
    line: "Every new chat can read every file on this shelf, old ones too.", question: "Which files stay on the shelf?",
    hint: "Remember the patron told 48 hours, and who should see borrowing records. Read each file's date." },
  drive: { name: "How chats reach the drive", room: "the drive cabinet", look: "cabinet", skill: "connect-drive", kinds: ["connect-drive", "restricted-file"],
    line: "Monday's patrons ask about this week's programs. They're on the drive, beside the circulation records.", question: "How do the chats get to the program files?",
    hint: "Which account could open the circulation folder, whatever the card says?" },
  start: { name: "Where each patron starts", room: "the station screens", look: "stations", skill: "one-chat", kinds: ["one-chat"],
    line: "Thirty-two patrons on Monday. One of us types each question in somewhere.", question: "Where does each patron's question start?",
    hint: "Think of the long chat with the FAQ at the top, and what the patron after the first one heard." },
  memory: { name: "Memory in patron chats", room: "the memory boxes at the stations", look: "stations", skill: "3.4", kinds: ["patron-memory"],
    line: "Patrons tell us names, children, appointments. Memory can be switched off for a chat, but only before its first message.", question: "What should memory do in patron chats?",
    hint: "Think of the chat that mentioned another patron's children. Clearing it later still leaves days of patrons in memory." },
};
// An example for a kind not met yet: the thing itself (its quote too) and the one fact that decides it, so the page still
// fits with it open.
const sampleOf = (kind: Concept): PlanSample => {
  const item = pack.rules.kinds.find(({ id }) => id === kind)!.sample;
  const box = boxOf(item);
  return { kind: box.kind, headline: box.headline, lines: box.facts.filter(([label]) => label !== "Patron asks").slice(-1), papers: [], concept: kind,
    body: box.body ? <p className={styles.excerpt}><Glossed text={box.body} /></p> : undefined };
};
/** Which kind each page shows as its example, best first (research/mission-briefs/reference-project.md §5): one example
 *  per page, the first the learner hasn't met. */
const sampleKinds: Record<SettingId, readonly Concept[]> = {
  rules: ["guess-rule", "refer-rule", "old-chat-rule"], files: ["new-revision", "glossary", "retired-rev"], drive: ["connect-drive", "restricted-file"],
  start: ["one-chat"], memory: ["patron-memory"],
};
const samplesOf = (id: SettingId, met: ReadonlySet<string>) => sampleKinds[id].filter((kind) => !met.has(kind)).slice(0, 1).map(sampleOf);
/** A file's name stays on one line ("Program FAQ · rev 6"), so its detail wraps instead. */
const unbroken = (name: string) => name.replace(/ /g, "\u00a0");
const sentence = (text: string) => text.replace(/\.$/, "");

/** The run's readings, the same on a normal morning and on Monday: stale or invented answers, private details out. */
function harmLines(steps: readonly DayStep<DeskItem>[]): RunLine[] {
  const stale = steps.reduce((sum, step) => sum + step.stake, 0), exposed = steps.reduce((sum, step) => sum + step.exposed, 0);
  return [
    ...(stale ? [{ label: "", value: `${stale} out of date or made up`, bad: true }] : []),
    ...(exposed ? [{ label: "", value: `${exposed} let private details out`, bad: true }] : []),
  ];
}
/** The room on a run: each station's latest chat, the wrong ones queueing at the service desk. */
function runScene(steps: readonly DayStep<DeskItem>[], setup: ProjectSetup, mode: "plan" | "day", withTally: boolean, look: FreshchatLook = "stations"): RoomReaction {
  const view = benchOf(setup);
  const screens: (FreshchatScreen | null)[] = [null, null, null, null];
  const counts = [0, 0, 0, 0], wrong = [0, 0, 0, 0];
  let breach = false, flag: FreshchatScene["memoryFlag"] = null, alarmed: number | null = null;
  steps.forEach((step, index) => {
    const action = step.actions.at(-1)!;
    const item = action.item as DeskItem;
    const chat = chatRun(item, action.route as Route, view);
    counts[chat.station] += 1;
    wrong[chat.station] += Number(!step.correct);
    screens[chat.station] = screenFor(chat, index + 1, withTally ? `${counts[chat.station]} answered · ${wrong[chat.station]} wrong` : undefined);
    if (citesRecords(chat)) { breach = true; alarmed = chat.station; }
    if (chat.memory) flag = { station: chat.station, fate: "kept", token: index + 1 };
  });
  return reaction({ instructions: view.instructions.length, files: view.files, connector: connectorOfView(view), stations: screens, breach, mode, look,
    memoryOff: setup.memory === "off", memoryFlag: flag, queue: steps.filter(({ correct }) => !correct).length, alarmed });
}
const oldWay = (customers: Parameters<typeof playProject>[1], limits: Parameters<typeof playProject>[2]) => playProject(oldSetup, customers, limits);

/** Stage 2 in the box: one part of the Project per page, the room turned to it, then a normal morning on it. */
function TalkProject({ initial, configured, replay, save, onScene, onMonday, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: ProjectSetup; configured: boolean;
  /** A Project set up on an earlier visit: the pages open as Tess found it, the learner's last choice marked. */
  replay: boolean;
  save: (next: ProjectSetup, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onMonday: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<ProjectSetup>(pack.id, initial);
  const [viewing, setViewing] = useState<SettingId>("rules");
  const [ran, setRan] = useState<{ setup: ProjectSetup; result: DayResult<DeskItem> } | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 800);
  const building = useMemo(() => {
    const view = benchOf(draft);
    return reaction({ instructions: view.instructions.length, files: view.files, connector: connectorOfView(view), stations: idle, breach: false, mode: "plan",
      look: pages[viewing].look, memoryOff: draft.memory === "off" });
  }, [draft, viewing]);
  const running = useMemo(() => ran ? runScene(playback.done, ran.setup, "plan", false) : null, [ran, playback.done]);
  useEffect(() => { onScene(running ?? building); }, [running, building, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const view = useCallback((id: string) => setViewing(id as SettingId), []);
  const today = startSetup();
  const toggle = <T,>(list: readonly T[], value: T) => list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];

  function test() {
    const { result, run } = workDay<DeskItem>(anyPack, "normal", normalMorning(), (customers, limits) => playProject(draft, customers, limits), oldWay);
    save(draft, run);
    setRan({ setup: draft, result });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const custom: Partial<Record<SettingId, ReactNode>> = {
    rules: <Fields><Toggles label="On the instructions card (Project instructions)" on={draft.instructions} today={today.instructions}
      options={clips.map(({ id, text }) => ({ id, label: `“${text}”` }))} onToggle={(id) => setDraft((before) => ({ ...before, instructions: toggle(before.instructions, id) }))} /></Fields>,
    files: <Fields><Toggles label="On the knowledge shelf (Project knowledge)" on={draft.knowledge} today={today.knowledge}
      options={shelfFiles.map(({ id, name, detail }) => ({ id, label: unbroken(name), detail }))} onToggle={(id) => setDraft((before) => ({ ...before, knowledge: toggle(before.knowledge, id) }))} /></Fields>,
  };
  const picked: Record<SettingId, string> = { rules: "set", files: "set", drive: draft.connector, start: draft.chats, memory: draft.memory };
  const options: Record<SettingId, readonly { id: string; label: string; detail: string }[]> = { rules: [], files: [], drive: scopes, start: chatModes, memory: memoryModes };
  const todays: Record<SettingId, string | undefined> = { rules: undefined, files: undefined, drive: today.connector, start: today.chats, memory: today.memory };
  const settings: PlanSetting[] = settingOrder.map((id) => {
    const page = pages[id];
    const skill = page.skill === "3.4" ? kit.objective("3.4") : { code: kit.objectiveOf(page.skill), name: kit.tag(page.skill).name };
    return { id, name: page.name, room: page.room, line: page.line, question: page.question, skill, hints: [page.hint],
      options: options[id], picked: picked[id], today: todays[id], custom: custom[id], kinds: page.kinds, sample: samplesOf(id, met) };
  });
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The Project" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={view} met={met} start={replay ? "old" : undefined}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Test it on a normal morning", rerun: "Test it again", next: "Go to Monday at the desk", skip: "Show the whole morning", today: "As Tess found it", room: "In the reading room", change: "Change the Project" }}
      settings={settings}
      onPick={(setting, value) => setDraft((before) => setting === "drive" ? { ...before, connector: value as ProjectSetup["connector"] }
        : setting === "start" ? { ...before, chats: value as ProjectSetup["chats"] } : setting === "memory" ? { ...before, memory: value as ProjectSetup["memory"] } : before)}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: harmLines(playback.done),
        say: !playback.finished ? "Each patron's question goes into a new chat on your Project, typed by the librarian at that station. Watch the station screens."
          : wrong.length ? `A normal morning: ${ran.result.correct} of ${ran.result.served} new chats answered right. Each part of the Project that sent one wrong is below.`
          : "Every new chat answered right. Monday is four of us and thirty-two patrons, and nobody fixes anything mid-morning." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, settingOrder, (step) => blameOfStep(step, ran.setup)) : []}
      onRun={test} onSkip={playback.skip} onEdit={() => { if (ran) setDraft(ran.setup); setRan(null); }} onNext={onMonday} progress={footer} />
  </>;
}

/** The guess before Monday runs: how much of the service desk's 40 minutes the Project will use. */
const bands = [
  { id: "few", label: "Almost none", detail: "Under 10 minutes", within: (minutes: number) => minutes < 10 },
  { id: "some", label: "Some of it", detail: "10 to 25 minutes", within: (minutes: number) => minutes >= 10 && minutes < 25 },
  { id: "most", label: "Most of it", detail: "25 to 40 minutes", within: (minutes: number) => minutes >= 25 && minutes <= 40 },
  { id: "over", label: "More than it has", detail: "Over 40 minutes", within: (minutes: number) => minutes > 40 },
] as const;

/** Stage 3 in the box: the Project, a guess, Monday as one line while the stations answer, and what it proved. */
function TalkMonday({ setup, state, save, onScene, onProject, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  setup: ProjectSetup; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onProject: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [days, setDays] = useState<{ result: DayResult<DeskItem>; old: DayResult<DeskItem> } | null>(null);
  const playback = usePlayback(days?.result.steps ?? null, 550);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const limits = pack.day.limits;
  const waiting = useMemo(() => runScene([], setup, "day", true), [setup]);
  const live = useMemo(() => days ? runScene(playback.done, setup, "day", true) : null, [days, playback.done, setup]);
  useEffect(() => { onScene(live ?? waiting); }, [live, waiting, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const tess = pack.people.bigDay;
  const view = benchOf(setup);
  // The anchor for the guess: what the old way used on the same Monday.
  const oldMonday = useMemo(() => playProject(oldSetup, mondayAtTheDesk(), limits).staffMinutes, [limits]);
  function start() {
    const { result, old, run } = workDay<DeskItem>(anyPack, "big", mondayAtTheDesk(), (customers, dayLimits) => playProject(setup, customers, dayLimits), oldWay);
    pending.current = run;
    setDays({ result, old });
  }
  const minutesLine = (steps: readonly DayStep<DeskItem>[]): RunLine => {
    const minutes = steps.reduce((sum, step) => sum + step.staffMinutes, 0);
    return { label: "Service desk", value: `${minutes}`, of: `${limits.staffMinutes} min`, bad: minutes > limits.staffMinutes };
  };
  const latest = playback.done.at(-1);
  const finished = days && playback.finished ? (() => {
    const { result, old } = days;
    const band = bands.find(({ within }) => within(result.staffMinutes))!;
    const sent = result.steps.filter((step) => step.correct && step.staffMinutes > 0).length;
    return {
      passed: result.passed,
      headline: old.stake > 0 && result.stake === 0 && result.exposed === 0
        ? <span>The old way told <strong>{old.stake}</strong> patrons a retired or invented policy and let <strong>{old.exposed}</strong> patrons&apos; private details into chats. Your Project: none.</span>
        : <span>Your Project held Monday at the desk.</span>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} answered right` }, minutesLine(result.steps), ...harmLines(result.steps)],
      old: `The old way on the same patrons: ${old.served - old.correct} wrong answers, including ${old.stake} out of date or made up and ${old.exposed} that let private details out, and ${old.staffMinutes} minutes at the service desk.`,
      guess: guess ? { right: guess === band.id, text: `${band.label}: ${result.staffMinutes} of ${limits.staffMinutes} minutes. Right answers still send patrons to staff: ${sent} exceptions, account questions and follow-ups went to the service desk, as they should.` } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, settingOrder, (step) => blameOfStep(step, setup)),
    };
  })() : null;
  const instructionsLine = setup.instructions.length ? clips.filter(({ id }) => setup.instructions.includes(id)).map(({ id }) => ({ contact: "contact", cite: "cite", refer: "refer", infer: "fill gaps" })[id]).join(", ") : "none";
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!days} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Monday at the desk" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={{ who: "The service desk", spend: false }}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(settingOrder.map((id) => [id, pages[id].name]))}
      words={{ running: "The desk is open. Every question goes into a new chat on your Project.", skip: "Skip to lunchtime", again: "Run Monday again",
        goals: "To hold the morning", plan: "Your Project", change: "Change the Project",
        guess: `Before the desk opens: how much of the service desk's ${limits.staffMinutes} minutes will your Project use?`, guessNote: `Last Monday the old way used ${oldMonday} minutes. A guess, not a score; picking one opens the desk.` }}
      person={{ name: tess.name, role: tess.role, portrait: tess.portrait, line: finished ? (finished.passed ? pack.day.held : pack.day.missed) : pack.day.brief }}
      before={days ? null : { goals: goalLabels(anyPack),
        plan: [
          { name: "Standing rules", value: instructionsLine },
          { name: "Files", value: view.files.length ? view.files.join(", ") : "none" },
          { name: "Drive", value: sentence(scopes.find(({ id }) => id === setup.connector)!.label) },
          { name: "Each patron", value: chatModes.find(({ id }) => id === setup.chats)!.label },
          { name: "Memory", value: memoryModes.find(({ id }) => id === setup.memory)!.label },
        ],
        note: held ? `Your Project held Monday at the desk on ${heldOn(held.date)}. Run it again any time you change it.` : undefined,
        guesses: bands.map(({ id, label, detail }) => ({ id, label, detail })), onGuess: (id) => { setGuess(id); start(); } }}
      running={days && !playback.finished ? { lines: [minutesLine(playback.done), ...harmLines(playback.done)], shown: playback.shown, total: days.result.served,
        latest: latest ? (() => {
          const action = latest.actions.at(-1)!;
          const item = action.item as DeskItem;
          return `${firstName(librarians[item.station])}'s station · ${latest.customer.name}: “${chatRun(item, action.route as Route, view).reply.text}”`;
        })() : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setDays(null); setGuess(null); }} onPlan={onProject} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel) -------------------------------------------------------------------------------------

function readSetup(raw: string | null): ProjectSetup | null {
  try {
    const stored = raw ? JSON.parse(raw) : null;
    return stored && setupSaved(stored) ? rulesToSetup(stored) : null;
  } catch {
    return null;
  }
}

function connectorOf(view: BenchView): FreshchatScene["connector"] {
  return view.reach.includes("Circulation records") ? "drive" : view.reach.length ? "program" : "none";
}
function sceneOf(view: BenchView, stations: readonly (FreshchatScreen | null)[], breach: boolean): RoomReaction {
  const freshchat: FreshchatScene = { instructions: view.instructions.length, files: view.files, connector: connectorOf(view), stations, breach };
  return { waiting: 0, callbacks: 0, event: null, frame: true, freshchat };
}
function screenOf(chat: ChatRun, token: number, tally?: string): FreshchatScreen {
  return {
    token, librarian: librarians[chat.station], instructions: chat.loaded.instructions, files: chat.loaded.files, reach: chat.loaded.reach,
    chats: chat.loaded.chats, question: chat.question, reply: chat.reply.text, cites: chat.reply.cites, correct: chat.correct, tally,
  };
}

/** The panel's own copy of a chat's three beats: blank, loading from the Project, answered. */
function useChatPhase(token: number | null) {
  const [phase, setPhase] = useState<"blank" | "loading" | "answered">(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "answered" : "blank");
  useEffect(() => {
    if (token === null) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setPhase("answered"); return; }
    setPhase("blank");
    const loading = window.setTimeout(() => setPhase("loading"), 400);
    const answered = window.setTimeout(() => setPhase("answered"), 1250);
    return () => { window.clearTimeout(loading); window.clearTimeout(answered); };
  }, [token]);
  return phase;
}

/** What a new chat loads. `judged` colours the files that went wrong, for a chat that has answered; before a test the
 *  list is plain, so the preview never says which files are right. */
function Loaded({ view, judged = false }: { view: BenchView; judged?: boolean }) {
  const empty = !view.instructions.length && !view.files.length && !view.reach.length;
  const tone = (name: string) => !judged ? undefined : name.includes("Circulation") ? "bad" : name.includes("rev 5") ? "warn" : undefined;
  return <ul className={styles.loaded}>
    {empty && <li data-tone={judged ? "warn" : undefined}>The Project is empty.</li>}
    {view.instructions.map((text) => <li key={text}><PenLine size={13} aria-hidden="true" /> {text}</li>)}
    {view.files.map((file) => <li key={file} data-tone={tone(file)}><BookOpen size={13} aria-hidden="true" /> {file}</li>)}
    {view.reach.map((folder) => <li key={folder} data-tone={folder.includes("Circulation") ? tone(folder) : undefined}><Cable size={13} aria-hidden="true" /> {folder}</li>)}
  </ul>;
}

/** A fresh chat on the bench: it opens empty, loads only the Project, then answers. */
function ChatPane({ chat, token, after }: { chat: ChatRun; token: number; after?: ReactNode }) {
  const phase = useChatPhase(token);
  const long = chat.loaded.chats === "long";
  return <section className={styles.chat} aria-live="polite" aria-label={`${firstName(librarians[chat.station])}'s chat`}>
    <header><strong>{firstName(librarians[chat.station])} · station {chat.station + 1}</strong><span data-long={long || undefined}>{long ? "One long chat" : "New chat"}</span></header>
    {phase === "blank" && <p className={styles.blank}>{long ? "…earlier patrons are still in this chat" : "New chat. Nothing in it yet."}</p>}
    {phase !== "blank" && <>
      <p className={styles.chatLabel}>{phase === "loading" ? "Loading from the Project…" : "Loaded from the Project"}</p>
      <Loaded view={chat.loaded} judged={phase === "answered"} />
    </>}
    {phase === "answered" && <>
      <p className={styles.patron}>{chat.question}</p>
      <p className={styles.reply} data-correct={chat.correct}>{chat.reply.text}</p>
      <p className={styles.cites}>{chat.reply.cites.length ? chat.reply.cites.map((cite) => <span key={cite} data-tone={cite.includes("Circulation") ? "bad" : cite.includes("rev 5") ? "warn" : undefined}>[{cite}]</span>) : <span data-tone="none">[no source cited]</span>}</p>
    </>}
    {phase === "answered" && after}
  </section>;
}

// ---- Stage 1: the test bench, by hand ---------------------------------------------------------------------------------

type Placed = { chat: ChatRun; token: number; correct: boolean; text: string; note?: string; why?: string };

function Bench({ shifts, onRecorded, onScene, progress, first, onProject }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onProject: () => void;
}) {
  const day = useHandDay<DeskItem>(pack as never, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && day.available);
  const [left, setLeft] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [view, setView] = useState<BenchView>(emptyBench);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [screens, setScreens] = useState<readonly (FreshchatScreen | null)[]>(idle);
  const workRef = useRef<HTMLDivElement>(null);
  const plan = day.plan;
  const item = plan && selected !== null ? plan.tickets[selected].items[0] : null;
  const shown = useMemo(() => item ? arriveOnBench(view, item) : view, [item, view]);
  const breach = !!placed?.chat.exposed;
  const scene = useMemo(() => sceneOf(shown, screens, breach), [shown, screens, breach]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  useEffect(() => { if (selected !== null) workRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [selected]);

  function start(practice: boolean) {
    const next = day.start(practice);
    setLeft(next.tickets.map((_, index) => index));
    setSelected(null); setView(emptyBench()); setPlaced(null); setScreens(idle); setPhase("work");
  }

  function place(route: Route) {
    if (!plan || selected === null || !item) return;
    const outcome = day.decide(selected, item, route);
    const after = placeOnBench(arriveOnBench(view, item), item, route);
    const chat = chatRun(item, route, after);
    const token = Date.now();
    const note = outcome.correct ? undefined : pack.content.conceptNotes[item.kind];
    setView(after);
    setPlaced({ chat, token, correct: outcome.correct, text: outcome.text, note: note?.note, why: note ? `${firstName(pack.people.why(item.kind).name)}: ${note.title}.` : undefined });
    setScreens((current) => current.map((entry, index) => index === chat.station ? screenOf(chat, token) : entry));
    const remaining = left.filter((index) => index !== selected);
    setLeft(remaining);
    setSelected(null);
    if (remaining.length) return;
    day.finish();
    window.setTimeout(() => setPhase("done"), 2200);
  }

  const record = day.record;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!day.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker styles={styles} person={pack.people.brief} text={day.available ? (first ? pack.copy.first : "Changes came in overnight.") : practiceDayLine("That's today's changes placed.")} />
      <div className={styles.actions}>
        {day.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Start today's changes <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && plan && <>
      {phase === "work" && left.length > 0 && <div className={styles.inbox} role="list" aria-label={pack.copy.itemsLabel}>
        {left.map((index) => {
          const ticket = plan.tickets[index];
          return <button key={ticket.id} type="button" role="listitem" className={styles.slip} aria-pressed={selected === index} onClick={() => { setSelected(index); setPlaced(null); }}>
            <strong>{ticket.customer}</strong><span>{ticket.line}</span>
          </button>;
        })}
      </div>}
      {placed && <ChatPane key={placed.token} chat={placed.chat} token={placed.token} after={
        <p className={styles.outcome} data-correct={placed.correct}>{placed.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
          <span><Glossed text={placed.text} />{placed.note && <><br /><em><strong>{placed.why}</strong> <Glossed text={placed.note} /></em></>}</span></p>} />}
      {phase === "work" && (item ? <div className={styles.work} ref={workRef}>
        <ItemCard item={item} />
        <ActionPrompt>{firstName(item.from)} brought this to the desk. Where does it go? A new chat at {firstName(librarians[item.station])}’s station tests it next.</ActionPrompt>
        <ProjectMap view={shown} item={item} onPlace={place} />
      </div> : left.length > 0 && <p className={styles.muted}>{left.length} {left.length === 1 ? "change is" : "changes are"} waiting. Pick one.</p>)}
      {phase === "work" && !left.length && <p className={styles.muted}>That was the last one for today.</p>}
    </>}

    {phase === "done" && plan && record && day.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>New chats that answered right</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{record.counts?.stake ?? 0}</dd></div>
        <div><dt>Service desk minutes owed</dt><dd>{record.callbackMinutes}</dd></div>
      </dl>
      <Speaker styles={styles} person={pack.people.summary} text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={pack as never} plan={plan} shifts={day.saved} record={record} onDone={day.afterQuestions} noun="today's changes" />)}
      <div className={styles.actions}>
        {day.firstCounted && <button className="button button-primary" type="button" onClick={onProject}>Build the Project <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { day.reset(); setPhase("brief"); setPlaced(null); setScreens(idle); setView(emptyBench()); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

function ItemCard({ item }: { item: DeskItem }) {
  const card = pack.card(item);
  const papers = pack.context?.({ items: [item] } as never) ?? [];
  return <article className={styles.card}>
    <p className={styles.cardHead}>{card.heading}</p>
    {card.quote && <p className={styles.said}><strong>{firstName(item.from)}</strong> “{card.quote}”</p>}
    <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd><Glossed text={value} /></dd></div>)}</dl>
    {papers.length > 0 && <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>}
  </article>;
}

/** The Project as a place: its instructions card, knowledge shelf, connector socket and chats, and the outside. */
function ProjectMap({ view, item, onPlace }: { view: BenchView; item: DeskItem; onPlace: (route: Route) => void }) {
  const offered = new Set(targetsFor(item));
  const target = (route: Route, icon?: ReactNode) => offered.has(route)
    ? <button type="button" className={styles.target} data-route={route} onClick={() => onPlace(route)}>{icon}{targetLabel(item, route)}</button> : null;
  return <div className={styles.project} aria-label="The Project">
    <p className={styles.projectTitle}>The Project · shared by all four stations</p>
    <div className={styles.zones}>
      <section className={styles.zone} data-zone="instructions">
        <h3>Instructions</h3>
        {view.instructions.length ? <ul>{view.instructions.map((text) => <li key={text}>{text}</li>)}</ul> : <p className={styles.empty}>No standing rules yet</p>}
        {target("instructions", <PenLine size={14} aria-hidden="true" />)}
      </section>
      <section className={styles.zone} data-zone="knowledge">
        <h3>Knowledge</h3>
        {view.files.length ? <ul>{view.files.map((file) => <li key={file} data-tone={file.includes("Circulation") ? "bad" : undefined}>{file}</li>)}</ul> : <p className={styles.empty}>No files yet</p>}
        {target("knowledge", <FilePlus2 size={14} aria-hidden="true" />)}
        {target("retire", <Trash2 size={14} aria-hidden="true" />)}
      </section>
      <section className={styles.zone} data-zone="connector">
        <h3>Connector</h3>
        {view.reach.length ? <ul>{view.reach.map((folder) => <li key={folder} data-tone={folder.includes("Circulation") ? "bad" : undefined}>{folder}</li>)}</ul> : <p className={styles.empty}>Nothing connected</p>}
        {target("connector", <Cable size={14} aria-hidden="true" />)}
        {target("whole-drive", <Cable size={14} aria-hidden="true" />)}
      </section>
      <section className={styles.zone} data-zone="chats">
        <h3>Each patron</h3>
        <p className={styles.empty}>{view.chats === "long" ? "One long chat" : "A new chat that loads the Project"}</p>
        {target("fresh-chat", <MessageSquarePlus size={14} aria-hidden="true" />)}
      </section>
    </div>
    {offered.has("keep-out") && <button type="button" className={styles.outside} onClick={() => onPlace("keep-out")}>{targetLabel(item, "keep-out")}</button>}
  </div>;
}

// ---- Days on the Project ----------------------------------------------------------------------------------------------

/** Each step's fresh chat, for the room and the panel. */
function chatOfStep(step: DayStep<DeskItem>, setup: ProjectSetup): ChatRun {
  const action = step.actions[0];
  return chatRun(action.item as DeskItem, action.route as Route, benchOf(setup));
}
function stationScreens(steps: readonly DayStep<DeskItem>[], setup: ProjectSetup, withTally: boolean): readonly (FreshchatScreen | null)[] {
  const screens: (FreshchatScreen | null)[] = [null, null, null, null];
  const counts = [0, 0, 0, 0], wrong = [0, 0, 0, 0];
  steps.forEach((step, index) => {
    const chat = chatOfStep(step, setup);
    counts[chat.station] += 1;
    wrong[chat.station] += Number(!step.correct);
    screens[chat.station] = screenOf(chat, index + 1, withTally ? `${counts[chat.station]} answered · ${wrong[chat.station]} wrong` : undefined);
  });
  return screens;
}

function StepLine({ step, setup }: { step: DayStep<DeskItem>; setup: ProjectSetup }) {
  const chat = chatOfStep(step, setup);
  const item = step.actions[0].item as DeskItem;
  const note = step.correct ? null : pack.content.conceptNotes[item.kind];
  return <li className={styles.step} data-correct={step.correct}>
    <span className={styles.stepStation}>{firstName(librarians[chat.station])}</span> <strong>{step.customer.name}</strong>: “{chat.question}”
    <p className={styles.stepReply}>{chat.reply.text} {chat.reply.cites.map((cite) => <span key={cite} className={styles.cite} data-tone={cite.includes("Circulation") ? "bad" : cite.includes("rev 5") ? "warn" : undefined}>[{cite}]</span>)}</p>
    {note && <details><summary>Why</summary><p><Glossed text={step.actions[0].text} /></p><p><strong>{firstName(pack.people.why(item.kind).name)}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

// ---- Stage 2: the Project ---------------------------------------------------------------------------------------------

function ProjectStage({ initial, configured, save, onScene, onMonday, footer }: {
  initial: ProjectSetup;
  configured: boolean;
  save: (next: ProjectSetup, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onMonday: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<ProjectSetup>(pack.id, initial);
  const [tested, setTested] = useState<{ setup: ProjectSetup; result: DayResult<DeskItem> } | null>(null);
  const playback = usePlayback(tested?.result.steps ?? null, 800);
  const view = useMemo(() => benchOf(tested?.setup ?? draft), [tested, draft]);
  const screens = useMemo(() => tested ? stationScreens(playback.done, tested.setup, false) : idle, [tested, playback.done]);
  const breach = useMemo(() => playback.done.some((step) => step.exposed > 0), [playback.done]);
  const scene = useMemo(() => sceneOf(view, screens, breach), [view, screens, breach]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
  </>;

  const toggle = <T,>(list: readonly T[], value: T) => list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];
  function test() {
    const { result, run } = workDay<DeskItem>(pack as never, "normal", normalMorning(), (customers, limits) => playProject(draft, customers, limits));
    save(draft, run);
    setTested({ setup: draft, result });
  }

  if (!tested) return <div className={styles.body}>
    {guideCard}
    <ActionPrompt>For each part of the Project, choose what a new chat gets.</ActionPrompt>
    <fieldset className={styles.panel}>
      <legend><PenLine size={14} aria-hidden="true" /> Instructions card</legend>
      {clips.map(({ id, text }) => <label key={id} className={styles.check}>
        <input type="checkbox" checked={draft.instructions.includes(id)} onChange={() => setDraft({ ...draft, instructions: toggle(draft.instructions, id) })} />
        <span className={styles.clip}>{text}</span>
      </label>)}
    </fieldset>
    <fieldset className={styles.panel}>
      <legend><BookOpen size={14} aria-hidden="true" /> Knowledge shelf</legend>
      {shelfFiles.map(({ id, name, detail }) => <label key={id} className={styles.check} data-on={draft.knowledge.includes(id) || undefined}>
        <input type="checkbox" checked={draft.knowledge.includes(id)} onChange={() => setDraft({ ...draft, knowledge: toggle(draft.knowledge, id) })} />
        <span><strong>{name}</strong><small>{detail}</small></span>
      </label>)}
    </fieldset>
    <fieldset className={styles.panel}>
      <legend><Cable size={14} aria-hidden="true" /> Connector</legend>
      <div className={styles.segments}>{scopes.map(({ id, label, detail }) => <label key={id} data-on={draft.connector === id || undefined}>
        <input type="radio" name="freshchat-connector" checked={draft.connector === id} onChange={() => setDraft({ ...draft, connector: id })} />
        <span><strong>{label}</strong><small>{detail}</small></span>
      </label>)}</div>
    </fieldset>
    <fieldset className={styles.panel}>
      <legend><MessageSquarePlus size={14} aria-hidden="true" /> Each patron's question starts in</legend>
      <div className={styles.segments}>{chatModes.map(({ id, label, detail }) => <label key={id} data-on={draft.chats === id || undefined}>
        <input type="radio" name="freshchat-chats" checked={draft.chats === id} onChange={() => setDraft({ ...draft, chats: id })} />
        <span><strong>{label}</strong><small>{detail}</small></span>
      </label>)}</div>
    </fieldset>
    <div className={styles.preview}>
      <p className={styles.chatLabel}>A new chat in this Project loads</p>
      <Loaded view={view} />
    </div>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={test}>Test it on a normal morning <ArrowRight size={16} aria-hidden="true" /></button>
    </div>
    {footer}
  </div>;

  const wrong = tested.result.steps.filter(({ correct }) => !correct);
  return <div className={styles.body}>
    {guideCard}
    <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal morning: ${tested.result.correct} of ${tested.result.served} new chats answered right.` : `Patrons are asking… ${playback.shown} of ${tested.result.served}`}</p>
    {!playback.finished && <>
      <ol className={styles.steps}>{playback.done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} setup={tested.setup} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole morning</button>
    </>}
    {playback.finished && <>
      {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={step.customer.item.id} step={step} setup={tested.setup} />)}</ol>}
      <Speaker styles={styles} person={pack.people.setup} text={wrong.length ? `${wrong.length === 1 ? "One answer" : `${wrong.length} answers`} came out wrong. Open each to see what the new chat loaded, change the Project, and test it again.` : "Every new chat answered right. Monday is when it counts: four of us, thirty-two patrons, a new chat for every one."} />
      <div className={styles.actions}>
        {wrong.length
          ? <button className="button button-primary" type="button" onClick={() => { setDraft(tested.setup); setTested(null); }}>Change the Project</button>
          : <button className="button button-primary" type="button" onClick={onMonday}>Go to Monday at the desk <ArrowRight size={16} aria-hidden="true" /></button>}
        {!wrong.length && <button className="button button-text" type="button" onClick={() => { setDraft(tested.setup); setTested(null); }}>Change the Project</button>}
      </div>
      {footer}
    </>}
  </div>;
}

// ---- Stage 3: Monday at the desk --------------------------------------------------------------------------------------

function Monday({ setup, state, save, onScene, onProject, footer, onHeld }: {
  setup: ProjectSetup;
  state: MissionRulesState;
  save: (run: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onProject: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [days, setDays] = useState<{ result: DayResult<DeskItem>; old: DayResult<DeskItem> } | null>(null);
  const playback = usePlayback(days?.result.steps ?? null, 550);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const limits = pack.day.limits;
  const view = useMemo(() => benchOf(setup), [setup]);
  const screens = useMemo(() => days ? stationScreens(playback.done, setup, true) : idle, [days, playback.done, setup]);
  const breach = useMemo(() => playback.done.some((step) => step.exposed > 0), [playback.done]);
  const scene = useMemo(() => sceneOf(view, screens, breach), [view, screens, breach]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);

  function open() {
    const { result, old, run } = workDay<DeskItem>(pack as never, "big", mondayAtTheDesk(), (customers, limits) => playProject(setup, customers, limits));
    pending.current = run;
    setDays({ result, old });
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!days} onStart={open} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!days) return <div className={styles.body}>
    {guideCard}
    <Speaker styles={styles} person={pack.people.bigDay} text={pack.day.brief} />
    {held && <p className={styles.note}>Your Project held Monday at the desk on {heldOn(held.date)}. Run it again any time you change it.</p>}
    <div className={styles.preview}>
      <p className={styles.chatLabel}>Every new chat on Monday loads</p>
      <Loaded view={view} />
      {view.chats === "long" && <p className={styles.muted}>Each librarian answers in one long chat.</p>}
    </div>
    <p className={styles.kicker}>To hold the morning</p>
    <ul className={styles.goals}>{goalLabels(pack as never).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={open}>Open the desk <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onProject}>Check the Project first</button>
    </div>
    {footer}
  </div>;

  const { result, old } = days;
  const tally = (steps: readonly DayStep<DeskItem>[]) => ({
    right: steps.filter(({ correct }) => correct).length, stake: steps.reduce((sum, step) => sum + step.stake, 0), exposed: steps.reduce((sum, step) => sum + step.exposed, 0),
    minutes: steps.reduce((sum, step) => sum + step.staffMinutes, 0),
  });
  const mine = tally(playback.done);
  const theirs = tally(old.steps.slice(0, playback.shown));
  const rows: readonly [string, string, string, boolean][] = [
    ["Answered right", `${mine.right}/${playback.shown}`, `${theirs.right}/${playback.shown}`, mine.right < playback.shown],
    [pack.copy.stakeLabel, String(mine.stake), String(theirs.stake), mine.stake > 0],
    ["Borrowing records in chats", String(mine.exposed), String(theirs.exposed), mine.exposed > 0],
    ["Service desk minutes", `${mine.minutes} / ${limits.staffMinutes}`, String(theirs.minutes), mine.minutes > limits.staffMinutes],
  ];
  return <div className={styles.body}>
    {guideCard}
    <table className={styles.compare} aria-live="polite">
      <thead><tr><th scope="col">{playback.shown} of {result.served} patrons</th><th scope="col">Your Project</th><th scope="col">The old way</th></tr></thead>
      <tbody>{rows.map(([label, value, before, bad]) => <tr key={label}><th scope="row">{label}</th><td data-bad={bad || undefined}>{value}</td><td>{before}</td></tr>)}</tbody>
    </table>
    <p className={styles.quiet}>The old way: separate chats, rules in old conversations, rev 5 on the shelf and the desk login connected.</p>
    <div className={styles.stations}>{screens.map((screen, index) => <div key={index} className={styles.station} data-correct={screen ? screen.correct : undefined}>
      <strong>{firstName(librarians[index])}</strong>
      <small>{screen?.tally ?? "Waiting for a patron"}</small>
    </div>)}</div>
    {!playback.finished && <>
      <ol className={styles.steps}>{playback.done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} setup={setup} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to lunchtime</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals} styles={styles} />
      <Speaker styles={styles} person={pack.people.bigDay} text={result.passed ? pack.day.held : pack.day.missed} />
      <ol className={styles.steps}>{result.steps.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} setup={setup} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setDays(null)}><RotateCcw size={16} aria-hidden="true" /> Run the morning again</button>
          : <><button className="button button-primary" type="button" onClick={onProject}>Change the Project</button>
            <button className="button button-text" type="button" onClick={() => setDays(null)}><RotateCcw size={16} aria-hidden="true" /> Run the morning again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
