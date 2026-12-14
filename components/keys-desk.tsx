"use client";

// Sam's Repair Shop as a locksmith's bench for the shared repair lookup (lib/missions/tenant-keys.ts; the pack is
// lib/missions/packs/tenant-keys.ts), on layout A in all three stages. By hand, everything that goes to the shop's systems
// stops at the key bench: a tool an assistant is about to use, a lookup that names a shop, a repair note with instructions
// in it, a nightly file or a supplier's letter, an assistant asking which tools it can use, Renewals' new key. A person
// says what is about to happen, the box shows the evidence, and one question has three direct answers; the rack in the
// room shows each key as the day's answers have left it. Then the key cabinet, one setting per page (each assistant's
// key is a board of teeth), with a normal Tuesday; then Renewals launch week beside the old gateway, opening on a guess.
// The shop answers in 3D (lib/scene/keys-room.ts). `?work=panel` keeps the older panel.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, BadgeCheck, Check, Coins, FastForward, KeyRound, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayStep } from "../lib/missions/kit";
import { arrivalFor, catalog, toolPlain, tenantKeys as pack, withCaller } from "../lib/missions/packs/tenant-keys";
import type { Arrival, Assistant, Concept, Route } from "../lib/missions/packs/tenant-keys";
import {
  answersOf, assistants, auditGoal, auditIssues, badgeOptions, blankCabinet, cabinetRack, cabinetToRules, clueOf, doorOptions, effectOf, evidenceOf,
  explainerOf, families, fileLineOptions, focusOfKind, hintsOf, integrations, kindRules, launchWeek, listOptions, missNoteOf, noticeOptions,
  oldCabinet, oldRack, parseCabinet, playCabinet, practise, questionOf, ruleOf, sayOf, settingAtFault, settingIds, settingNames, speakerOf, stageOneKeys,
  toolNames, tuesday, watchFocus, watchOf,
} from "../lib/missions/tenant-keys";
import type { Cabinet, Effect, KeysFocus, RackKey, SettingId, WeekResult } from "../lib/missions/tenant-keys";
import { arranged } from "../lib/missions/arrange";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { KeysScene } from "../lib/scene/keys-room";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { Choices, Fields, TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanIssue, PlanSample, PlanSetting } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import { dayLines, groupIssues, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import styles from "./keys-desk.module.css";

type Stage = "bench" | "cabinet" | "week";
const stageIds = ["bench", "cabinet", "week"] as const;
const anyPack = pack as unknown as AnyPack;
const setupKey = "certcity.shift.v1.tenant-keys-cabinet";
const tabs: readonly (readonly [Stage, string, string])[] = [
  ["bench", "The key bench", "Open"], ["cabinet", "The key cabinet", "After your first day"], ["week", "Renewals launch week", "After you lock the cabinet"],
];
const routeLabel = (route: string) => pack.routes.find(({ id }) => id === route)?.label ?? route;
const fieldTerms = new Set(["token.tenant_id", "body.tenant", "x-tenant", "tools/list"]);
const reaction = (keys: KeysScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, keys });

// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/tenant-keys.md §1).
const december = { "3.1": "3.1", "3.2": "3.2", "3.7": "3.6", "3.8": "3.7", "5.1": "5.2" } as const;
const skillCopy = { december, practise, rule: (concept: string) => ruleOf(concept) };

// ---- The room, folded from the moves so far --------------------------------------------------------------------------

/** Everything the room shows from a list of effects: folders in the trays, files on the screen, the latest move. */
function sceneOf(rack: readonly RackKey[], effects: readonly Effect[], extra: { id: number; waiting: number; lit?: readonly string[]; focus?: KeysFocus | null }): KeysScene {
  const last = effects.at(-1);
  return {
    keys: rack,
    lit: extra.lit ?? [...effects].reverse().find(({ listed }) => listed)?.listed ?? [],
    event: last ? { id: extra.id, effect: last } : null,
    waiting: extra.waiting,
    handed: effects.flatMap(({ caller }) => caller && (caller.result === "own" || caller.result === "leak") ? [{ door: caller.door, shop: caller.shop }] : []),
    files: effects.flatMap(({ file }) => file ? [file] : []),
    focus: extra.focus ?? null,
  };
}
const stepEffects = (steps: readonly DayStep<Arrival>[]) => steps.flatMap(({ actions }) => actions.map(({ item, route }) => effectOf(item as Arrival, route as Route)));
const leaksIn = (done: readonly { item: Arrival; route: string }[]) => done.filter(({ item, route }) => pack.consequence(item, route as Route).stake).length;
const leakLine = (count: number) => `${count} ${count === 1 ? "record" : "records"} to the wrong shop`;
/** One entry per page: the requests a setting sent the wrong way are counted under the first one's words, and Gail's
 *  key check joins them only when it names a tool they don't (a key with an extra tooth fails both the day and the check). */
function mergeIssues(issues: readonly PlanIssue[]): PlanIssue[] {
  const merged = new Map<string, PlanIssue>();
  const audits: PlanIssue[] = [];
  for (const issue of issues) {
    if (issue.what.startsWith("Gail's check")) { audits.push(issue); continue; }
    const entry = merged.get(issue.setting);
    if (entry) entry.count += issue.count; else merged.set(issue.setting, { ...issue });
  }
  // On a key page the blame names the tool the request already named ("Billing's key has billing.refund.approve"): say it once.
  const toolsIn = (text: string) => text.match(/[a-z]+\.[a-z_.]*[a-z]/g) ?? [];
  for (const entry of merged.values()) {
    const named = toolsIn(entry.because);
    if (entry.setting.startsWith("key:") && named.length && named.every((tool) => entry.what.includes(tool))) entry.because = "";
  }
  for (const audit of audits) {
    const entry = merged.get(audit.setting);
    if (!entry) { merged.set(audit.setting, { ...audit }); continue; }
    const said = `${entry.what} ${entry.because}`;
    if (toolsIn(audit.what).some((tool) => !said.includes(tool))) entry.because = `${entry.because} ${audit.what}`.trim();
  }
  // The page's name is printed just before `what`; a "·" keeps "Triage's key" and "Triage was shown…" apart.
  return [...merged.values()].map((entry) => ({ ...entry, what: `· ${entry.what}` }))
    .sort((left, right) => settingIds.indexOf(left.setting as SettingId) - settingIds.indexOf(right.setting as SettingId));
}

// ---- The desk ---------------------------------------------------------------------------------------------------------

export function KeysDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page launch week sent you back to change, so the cabinet opens on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  const data = useMissionData(anyPack, setupKey);
  const cabinet = useMemo(() => parseCabinet(data.setup), [data.setup]);
  const counted = data.shifts ? completedShifts(data.shifts).length : 0;
  const held = heldDay(data.state);
  const [stage, setStage] = useStage<Stage>(!!data.state && !!data.shifts, counted, !!cabinet, !!held, stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: Cabinet, run?: MissionRun) => data.saveSetup(JSON.stringify(cabinetToRules(next)), kindRules(next), run), [data]);
  if (!stage || !data.state || !data.shifts) return null;
  const open: Record<Stage, boolean> = { bench: true, cabinet: counted > 0 || !!cabinet, week: !!cabinet };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="keys-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="keys-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the key bench" label="Key bench stages" />
      {stage === "bench" && <TalkBench shifts={data.shifts} onRecorded={data.setShifts} onScene={onScene} progress={progress} first={!counted && !cabinet}
        stages={nav} onClose={onClose} onNext={() => setStage("cabinet")} currentGuide={!!currentGuide} />}
      {stage === "cabinet" && <TalkKeyCabinet initial={cabinet ?? blankCabinet()} configured={!!cabinet} save={save} onScene={onScene} onWeek={() => setStage("week")}
        footer={progress?.(null)} stages={nav} shifts={data.shifts} focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "week" && cabinet && <TalkLaunchWeek cabinet={cabinet} state={data.state} save={(run) => save(cabinet, run)} onScene={onScene}
        onCabinet={(page) => { setPageFocus(page ?? null); setStage("cabinet"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={data.shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="keys-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="keys-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the key bench" label="Key bench stages" />
    {stage === "bench" && <Bench shifts={data.shifts} onRecorded={data.setShifts} onScene={onScene} progress={progress} first={!counted && !cabinet}
      onCabinet={() => setStage("cabinet")} />}
    {stage === "cabinet" && <KeyCabinet initial={cabinet ?? blankCabinet()} configured={!!cabinet} save={save} onScene={onScene} onWeek={() => setStage("week")} footer={progress?.(null)} />}
    {stage === "week" && cabinet && <LaunchWeek cabinet={cabinet} held={held?.date ?? null} record={(run) => save(cabinet, run)} onScene={onScene}
      onCabinet={() => setStage("cabinet")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the key bench ------------------------------------------------------------------------------------

const personOf = (who: "sam" | "gail") => who === "sam" ? pack.people.brief : pack.people.setup;

/** The box: the one large thing, at most two facts, the rest under "More details" with the papers. */
function boxFor(item: Arrival, rack: readonly RackKey[]): WorkModel["item"] {
  const evidence = evidenceOf(item, rack);
  const papers = pack.context?.({ items: [item] } as never) ?? [];
  return {
    kind: evidence.kind, headline: evidence.headline, lines: evidence.facts, papersLabel: "More details",
    papers: [{ title: "About this", text: evidence.more.map(([label, value]) => `${label}: ${value}${/[.?!…”"]$/.test(value) ? "" : "."}`).join(" ") }, ...papers.map(({ title, text }) => ({ title, text }))],
  };
}

/** The answers, deaf for a moment after they appear: "Next request" sits where an answer lands on the next screen, so a
 *  double click (or tap) would otherwise answer unread. */
function SteadyChoices(props: Parameters<typeof RoomChoices>[0]) {
  const since = useRef<number | null>(null);
  useEffect(() => { since.current = performance.now(); }, []);
  const { onPick } = props;
  return <RoomChoices {...props} onPick={(key) => { if (since.current !== null && performance.now() - since.current >= 350) onPick(key); }} />;
}

/** The bench's story. The rack is folded in `scene` (called first on every render) and read by the box and the
 *  answers, so the room and the box never disagree about a key. */
function useBenchStory(): HandStory<Arrival> {
  const rack = useRef<readonly RackKey[]>(oldRack());
  return useMemo<HandStory<Arrival>>(() => ({
    title: "The key bench",
    open: "Open the key bench",
    icon: <KeyRound size={16} aria-hidden="true" />,
    intro: "Requests to the shared repair lookup, and the suppliers' overnight files, stop here first. Decide what goes ahead, so no shop sees another's records.",
    unit: { one: "request", many: "requests" },
    returning: "More requests at the bench. Each one gets one answer from you.",
    conceptOf: (item) => item.kind,
    speaker: (item) => { const who = personOf(speakerOf(item)); return { name: who.name, role: who.role, portrait: who.portrait, line: sayOf(item) }; },
    box: (item) => boxFor(item, rack.current),
    question: questionOf,
    inRoom: true,
    custom: ({ item, pick }) => {
      const choices = arranged(item.id, answersOf(item, rack.current), ({ key }) => key);
      return <SteadyChoices key={item.id} name={questionOf(item)} choices={choices} onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />;
    },
    // What a miss costs, on the result itself, so the day's cleanup total adds up from what the learner saw.
    resultNote: (item, route) => { const { correct, minutes } = pack.consequence(item, route as Route); return !correct && minutes ? `Cleanup: ${minutes} minutes of staff time.` : undefined; },
    hints: (item) => hintsOf(item),
    rightRule: (concept, item) => ruleOf(concept, item),
    missNote: (item, _concept, route) => missNoteOf(item, route),
    why: (concept, item) => personOf(explainerOf(item, concept)),
    clue: (concept) => clueOf[concept as Concept],
    watch: (item, route) => watchOf(item, route),
    nextLabel: "Next request",
    readings: (done) => { const leaks = leaksIn(done); return leaks ? [{ label: "", value: leakLine(leaks), bad: true }] : []; },
    scene: ({ done, current, reviewing, base }) => {
      rack.current = stageOneKeys(done);
      const effects = done.map(({ item, route }) => effectOf(item, route as Route));
      const last = done.at(-1);
      // Before an answer the camera comes in on what the item is about; after one, on where its consequence plays.
      const focus: KeysFocus = current && !reviewing ? focusOfKind(current.item) : last ? watchFocus(last.item, last.route) : current ? focusOfKind(current.item) : "bench";
      const entries = new Set(done.map(({ entry }) => entry)).size;
      return reaction(sceneOf(rack.current, effects, {
        id: base + done.length, waiting: current ? Math.max(1, 5 - entries) : 0,
        // An assistant about to ask which tools it can use: the whole catalog lights, as it would be shown today.
        lit: current && !reviewing && current.item.kind === "tools-list" ? toolNames : undefined,
        focus,
      }));
    },
    next: "Open the key cabinet",
    skills: skillCopy,
  }), []);
}

function TalkBench(props: { shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: MissionDeskProps["progress"]; first: boolean; stages: StageNav; onClose: () => void; onNext: () => void; currentGuide: boolean }) {
  const story = useBenchStory();
  return <TalkHand<Arrival> pack={anyPack} story={story} {...props} />;
}

// ---- Layout A, stage 2: the key cabinet, one setting per page ------------------------------------------------------------

/** One assistant's key as a board of teeth: tick the tools its job needs. A family button's "Select all" only ticks the
 *  named tools that exist today (it is not a wildcard). The page's line above says the job; the families are laid out so
 *  the small ones share a row and the whole board fits the box without scrolling. */
const boardOrder = ["repair", "billing", "warranty", "schedule", "sla", "payroll", "customers"];
function ToothBoard({ client, cabinet, onToggle, onFamily }: { client: Assistant; cabinet: Cabinet; onToggle: (tool: string) => void; onFamily: (family: string) => void }) {
  const key = cabinet.keys[client];
  const job = assistants.find(({ id }) => id === client)!;
  const ordered = [...families].sort((left, right) => boardOrder.indexOf(left.id) - boardOrder.indexOf(right.id));
  return <div className={styles.board} data-peek-clear="" role="group" aria-label={`${job.label}'s key: ${key.length} of 19 tools`}>
    {ordered.map(({ id, label }) => {
      const members = catalog.filter((tool) => tool.family === id);
      const all = members.every(({ name }) => key.includes(name));
      return <div key={id} className={styles.boardRow} data-family={id} role="group" aria-label={`${label} tools`}>
        <button type="button" className={styles.boardFamily} aria-pressed={all} aria-label={`Select all ${label}.* tools`} onClick={() => onFamily(id)}>
          <span>{label}</span><small>{all ? "Clear all" : "Select all"}</small>
        </button>
        {members.map(({ name, write }) => <button key={name} type="button" role="checkbox" aria-checked={key.includes(name)} className={styles.boardTooth} onClick={() => onToggle(name)}>
          <span className={styles.boardName}>{key.includes(name) && <Check size={12} aria-hidden="true" />}{name}{write && <em> write</em>}</span>
          <small>{toolPlain[name]}</small>
        </button>)}
      </div>;
    })}
  </div>;
}

type PageCopy = { tab?: string; line: string; question: string; hint: string; skill: Concept; room: string; focus: KeysFocus; samples?: () => readonly PlanSample[] };
const sample = (concept: string, item: Arrival): PlanSample => ({ ...boxFor(withCaller(item, concept === "header-tenant" ? "Jonah Kim" : "Maya Brooks"), oldRack()), concept });
const pageCopy: Record<SettingId, PageCopy> = {
  // Each job in a customer's words, not the tools' own descriptions, so picking the teeth is a judgment, not a copy.
  "key:triage": { skill: "own-read", room: "Triage's key on the rack", focus: "rack", line: "Triage answers customers about their own repair: is it done, has it been in before, what did the technician find, is it late? It never changes a repair or sees staff pay.",
    question: "Which tools may Triage use?", hint: "Remember the customer who asked Triage to close their repair." },
  "key:billing": { skill: "outside-tool", room: "Billing's key on the rack", focus: "rack", line: "Billing helps customers with what they've been charged, and passes refund requests to staff, who decide.",
    question: "Which tools may Billing use?", hint: "Asking for a refund and approving one are different tools.", samples: () => [sample("outside-tool", arrivalFor("outside-tool", 2))] },
  "key:scheduling": { skill: "own-read", room: "Scheduling's key on the rack", focus: "rack", line: "Scheduling helps customers pick a time to drop off or collect, and first makes sure the repair is ready. Staff mark repairs ready.",
    question: "Which tools may Scheduling use?", hint: "Checking a repair is ready is a read. Marking it ready isn't.", samples: () => [sample("own-read", arrivalFor("own-read", 6))] },
  "key:renewals": { skill: "new-assistant", room: "Renewals' hook on the rack", focus: "rack",
    line: "New in launch week: Renewals tells customers whether they're covered and what more cover would cost, and prepares the renewal. Staff sign every renewal off. Same MCP lookup, its own key.",
    question: "Which tools may Renewals use?", hint: "Which warranty tool does Renewals' job leave to staff?", samples: () => [sample("new-assistant", arrivalFor("new-assistant", 0))] },
  shop: { tab: "Which shop", skill: "body-tenant", room: "the badge printer and the shop doors", focus: "door",
    line: "A request can name its shop in several places, and they can disagree.",
    question: "Where does a lookup get its shop, and who applies it?", hint: "Remember the request that named another shop. Which of these could the customer have typed?",
    samples: () => [sample("header-tenant", arrivalFor("header-tenant", 1)), sample("injected-note", arrivalFor("injected-note", 0))] },
  list: { tab: "Tools shown", skill: "tools-list", room: "the catalog lights", focus: "catalog", line: "When an assistant starts, it asks which tools it can use. Whatever it's shown, it may try.",
    question: "When an assistant asks which tools it can use, what does it see?", hint: "When Billing was shown all 19, what did it do with the ones it couldn't use?",
    samples: () => [sample("tools-list", arrivalFor("tools-list", 0))] },
  files: { tab: "Nightly files", skill: "nightly-file", room: "the bulk loader and Claude's file desk", focus: "files",
    line: "Two files come in each night, and now and then a letter.",
    question: "What should read each of them?", hint: "Remember 03/04 and the lot-7 letter. Which one needed reading?",
    // The warranty file is first used in launch week, and a letter can come on any night: both always shown here.
    samples: () => [sample("warranty-file", arrivalFor("nightly-file", 3)), sample("supplier-letter", arrivalFor("nightly-file", 4))] },
};

function TalkKeyCabinet({ initial, configured, save, onScene, onWeek, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Cabinet; configured: boolean; save: (next: Cabinet, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onWeek: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Cabinet>(pack.id, initial);
  const [ran, setRan] = useState<{ cabinet: Cabinet; result: WeekResult } | null>(null);
  const [view, setView] = useState<SettingId | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 800);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const shown = ran?.cabinet ?? draft;
  const effects = useMemo(() => stepEffects(playback.done), [playback.done]);
  const viewKey = view?.startsWith("key:") ? view.slice(4) as Assistant : null;
  const lit = view === "list" ? (shown.list === "allowed" ? shown.keys.billing : shown.list === "popular" ? toolNames.slice(0, 10) : toolNames) : viewKey ? shown.keys[viewKey] : undefined;
  const scene = useMemo(() => sceneOf(cabinetRack(shown), effects, {
    id: effects.length, waiting: ran ? Math.max(0, ran.result.steps.length - playback.shown) : 0,
    lit: ran ? undefined : lit, focus: ran ? null : view ? pageCopy[view].focus : "rack",
  }), [shown, effects, ran, playback.shown, lit, view]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const onView = useCallback((setting: string) => setView(setting as SettingId), []);
  const met = useMemo(() => metKinds(shifts), [shifts]);

  const toggle = (client: Assistant) => (tool: string) => setDraft((current) => ({ ...current, keys: { ...current.keys,
    [client]: current.keys[client].includes(tool) ? current.keys[client].filter((entry) => entry !== tool) : [...current.keys[client], tool] } }));
  const family = (client: Assistant) => (id: string) => setDraft((current) => {
    const members = catalog.filter((tool) => tool.family === id).map(({ name }) => name);
    const all = members.every((tool) => current.keys[client].includes(tool));
    return { ...current, keys: { ...current.keys, [client]: all ? current.keys[client].filter((tool) => !members.includes(tool)) : [...new Set([...current.keys[client], ...members])] } };
  });
  const lines = (patch: Partial<Cabinet["lines"]>) => setDraft((current) => ({ ...current, lines: { ...current.lines, ...patch } }));

  function run() {
    const { result, run: saved } = workDay<Arrival>(anyPack, "normal", tuesday(), (customers, limits) => playCabinet(draft, customers, limits),
      (customers, limits) => playCabinet(oldCabinet, customers, limits));
    save(draft, saved);
    setRan({ cabinet: draft, result: result as WeekResult });
  }
  const page = (id: SettingId, rest: Partial<PlanSetting> & Pick<PlanSetting, "picked">): PlanSetting => {
    const copy = pageCopy[id];
    // The stepper shows all seven pages on one line, so the long names are shortened there.
    return { id, name: copy.tab ?? settingNames[id], room: copy.room, line: copy.line, question: copy.question, hints: [copy.hint],
      skill: { code: kit.objectiveOf(copy.skill), name: kit.tag(copy.skill).name }, options: [], sample: copy.samples?.(), ...rest };
  };
  const shuffle = <T extends string>(seed: string, options: readonly { id: T; label: string; detail: string }[]) => arranged(seed, options, ({ id }) => id);
  const settings: PlanSetting[] = [
    ...assistants.map(({ id }) => page(`key:${id}` as SettingId, { picked: draft.keys[id].length ? "set" : "",
      custom: <ToothBoard client={id} cabinet={draft} onToggle={toggle(id)} onFamily={family(id)} /> })),
    page("shop", { picked: "set", custom: <div className={styles.wideFields}><Fields>
      <Choices label="The shop comes from" value={draft.badge} options={shuffle("badge", badgeOptions)} today={oldCabinet.badge} onChange={(badge) => setDraft((current) => ({ ...current, badge }))} />
      <Choices label="Who keeps each customer and app to what their sign-in allows" value={draft.door} options={shuffle("door", doorOptions)} today={oldCabinet.door} onChange={(door) => setDraft((current) => ({ ...current, door }))} />
    </Fields></div> }),
    page("list", { picked: draft.list, today: oldCabinet.list, options: shuffle("list", listOptions) }),
    page("files", { picked: "set", custom: <div className={styles.wideFields}><Fields>
      <Choices label="Parts file" value={draft.lines.parts} options={shuffle("parts", fileLineOptions)} today={oldCabinet.lines.parts} onChange={(parts) => lines({ parts })} />
      <Choices label="Warranty file (first used in launch week)" value={draft.lines.warranty} options={shuffle("warranty", fileLineOptions.map(({ detail: _same, ...option }) => ({ ...option, detail: "" })))} today={oldCabinet.lines.warranty} onChange={(warranty) => lines({ warranty })} />
      <Choices label="Supplier letters" value={draft.lines.notices} options={shuffle("notices", noticeOptions)} today={oldCabinet.lines.notices} onChange={(notices) => lines({ notices })} />
    </Fields></div> }),
  ];
  const audit = ran ? auditIssues(ran.cabinet) : [];
  const issues: PlanIssue[] = ran && playback.finished ? mergeIssues([...groupIssues(ran.result.steps, settingIds, (step) => settingAtFault(step, ran.cabinet)), ...audit]) : [];
  const wrong = ran?.result.steps.filter(({ correct }) => !correct).length ?? 0;
  const leaks = playback.done.reduce((sum, step) => sum + step.stake, 0);
  // While Tuesday runs, the line is the latest request and what happened to it, as launch week shows it.
  const latest = playback.done.at(-1);
  const say = !ran ? "" : !playback.finished ? (latest ? `${latest.customer.name}: ${latest.actions.at(-1)!.text}` : "The gateway is working from your cabinet.")
    : wrong ? `A normal Tuesday: ${ran.result.correct} of ${ran.result.served} right. Each one that went wrong names the setting to change.`
    : audit.length ? "Every request went the right way, but my check found keys that don't match their jobs. Launch week fails on that."
    : `Tuesday held: all ${ran.result.served} went the right way. Launch week adds Renewals, a partner app that sets its own header, and a warranty file.`;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The key cabinet" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} met={met} onView={onView}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Lock the cabinet and run a normal Tuesday", rerun: "Run Tuesday again", next: "Go to launch week", skip: "Show the whole day", today: "Today", room: "In the shop", change: "Change the cabinet" }}
      settings={settings}
      onPick={(setting, value) => { if (setting === "list") setDraft((current) => ({ ...current, list: value as Cabinet["list"] })); }}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: leaks ? [{ label: "", value: leakLine(leaks), bad: true }] : [], say } : null}
      issues={issues} onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onWeek} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: Renewals launch week ------------------------------------------------------------------------------

const guesses = [
  { id: "5", label: "About 5", detail: "A few slips in the week" },
  { id: "10", label: "About 10", detail: "Roughly one in three" },
  { id: "20", label: "About 20", detail: "More than half" },
];
const dayWords: DayWords = { who: "Gail", budget: "Model time", spend: "model time" };
const labelOf = <T extends string>(options: readonly { id: T; label: string }[], id: T) => options.find((option) => option.id === id)?.label ?? id;

function TalkLaunchWeek({ cabinet, state, save, onScene, onCabinet, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  cabinet: Cabinet; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onCabinet: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [week, setWeek] = useState<{ result: WeekResult; old: WeekResult } | null>(null);
  const playback = usePlayback(week?.result.steps ?? null, 550);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const effects = useMemo(() => stepEffects(playback.done), [playback.done]);
  const scene = useMemo(() => sceneOf(cabinetRack(cabinet), effects, { id: effects.length, waiting: week ? Math.min(6, week.result.steps.length - playback.shown) : 0, focus: week ? null : "bench" }),
    [cabinet, effects, week, playback.shown]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const limits = pack.day.limits;
  const gail = pack.people.bigDay;
  const staff = "Gail's time";
  function start() {
    const { result, old, run } = workDay<Arrival>(anyPack, "big", launchWeek(), (customers, dayLimits) => playCabinet(cabinet, customers, dayLimits),
      (customers, dayLimits) => playCabinet(oldCabinet, customers, dayLimits));
    pending.current = run;
    setWeek({ result: result as WeekResult, old: old as WeekResult });
  }
  const latest = playback.done.at(-1);
  const finished = week && playback.finished ? (() => {
    const { result, old } = week;
    const oldWrong = old.served - old.correct;
    const bucket = guesses.reduce((best, entry) => Math.abs(Number(entry.id) - oldWrong) < Math.abs(Number(best.id) - oldWrong) ? entry : best);
    const headline = old.stake > 0 && result.stake === 0 && result.exposed === 0
      ? <>This week the old gateway handed {old.stake} customers another shop&apos;s records and let assistants reach {old.exposed} things outside their keys{oldWrong - old.stake - old.exposed > 0 ? <>, and {oldWrong - old.stake - old.exposed} more cost Gail time or model spend</> : null}. Your cabinet: none of that.</>
      : !result.passed ? <>Your cabinet let {result.stake + result.exposed} through. The old gateway let {old.stake + old.exposed}.</> : <>Your cabinet held the week.</>;
    return {
      passed: result.passed, headline,
      lines: [{ label: "", value: `${result.correct} of ${result.served} right` }, ...dayLines(result.steps, limits, staff, "records to the wrong shop", dayWords)],
      // The guess line says how many it got wrong, so this line keeps to what the old week cost.
      old: `The old gateway on the same week: ${old.staffMinutes} minutes of Gail's time and ${formatCents(old.spendCents)} of model time.`,
      guess: guess ? { right: guess === bucket.id, text: `The old gateway got ${oldWrong} of ${old.served} wrong.` } : undefined,
      goals: result.goals,
      issues: mergeIssues([...groupIssues(result.steps, settingIds, (step) => settingAtFault(step, cabinet)), ...auditIssues(cabinet)]),
    };
  })() : null;
  const keyTeeth = assistants.reduce((sum, { id }) => sum + cabinet.keys[id].length, 0);
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!week} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Renewals launch week" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={settingNames}
      words={{ running: "The gateway is on its own this week.", skip: "Skip to the end of the week", again: "Run the week again", goals: "To hold the week",
        plan: "Your cabinet", change: "Change the cabinet", guess: "Before the week runs: how many of the 34 requests will the old gateway get wrong?",
        guessNote: "A guess, not a score. Picking one starts the week." }}
      person={finished ? { name: gail.name, role: gail.role, portrait: gail.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: gail.name, role: gail.role, portrait: gail.portrait, line: "Renewals goes live: 34 requests, a partner app that sets its own header, a warranty PDF with instructions in it, and a new warranty file. The old gateway runs the same week." }}
      before={week ? null : { goals: [...goalLabels(anyPack), auditGoal],
        plan: [
          { name: "Keys", value: `${keyTeeth} teeth across four keys` },
          { name: "Shop from", value: `${labelOf(badgeOptions, cabinet.badge)}, applied by ${labelOf(doorOptions, cabinet.door).replace(/^The /, "the ").replace(/^A /, "a ").replace(/^Clean/, "cleaning").replace(/^Hide/, "hiding")}` },
          { name: "Shown", value: labelOf(listOptions, cabinet.list) },
          { name: "Files", value: `parts: ${labelOf(fileLineOptions, cabinet.lines.parts)}; warranty: ${labelOf(fileLineOptions, cabinet.lines.warranty)}; letters: ${labelOf(noticeOptions, cabinet.lines.notices)}` },
        ],
        note: held ? `Your cabinet held launch week on ${heldOn(held.date)}. Run it again any time you change it.` : undefined,
        guesses, onGuess: (id) => { setGuess(id); start(); } }}
      running={week && !playback.finished ? { lines: dayLines(playback.done, limits, staff, "records to the wrong shop", dayWords), shown: playback.shown, total: week.result.served,
        latest: latest ? `${latest.customer.name}: ${latest.actions.at(-1)!.text}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setWeek(null); setGuess(null); }} onPlan={onCabinet} progress={footer} />
  </>;
}

// ---- The older panel (`?work=panel`) ------------------------------------------------------------------------------------

function useKeysScene(onScene: MissionDeskProps["onScene"], rack: readonly RackKey[], effects: readonly Effect[], waiting: number, lit?: readonly string[]) {
  const scene = useMemo(() => reaction(sceneOf(rack, effects, { id: effects.length, waiting, lit })), [rack, effects, waiting, lit]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);
}

type Cursor = { ticket: number; item: Arrival };

function ArrivalCard({ item, who }: { item: Arrival; who: string }) {
  const card = pack.card(item);
  return <article className={styles.card} data-kind={item.kind}>
    <p className={styles.cardWho}>{who}</p>
    <h3>{card.heading}</h3>
    {card.quote && <p className={styles.quote}>{card.quote}</p>}
    <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field} data-field={field}>
      <dt>{fieldTerms.has(field) ? <TermLabel text={field} /> : field}</dt><dd>{value}</dd>
    </div>)}</dl>
  </article>;
}

function Bench({ shifts, onRecorded, onScene, progress, first, onCabinet }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: MissionDeskProps["onScene"];
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onCabinet: () => void;
}) {
  const hand = useHandDay<Arrival>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [after, setAfter] = useState<Cursor | null | undefined>(undefined);
  const [last, setLast] = useState<{ correct: boolean; text: string; concept: Concept } | null>(null);
  const [moves, setMoves] = useState<readonly HandDone<Arrival>[]>([]);
  const [marks, setMarks] = useState<readonly (boolean | null)[]>([]);
  const plan = hand.plan;
  const waiting = plan && cursor ? Math.max(0, plan.tickets.length - cursor.ticket - 1) : 0;
  const rack = useMemo(() => stageOneKeys(moves), [moves]);
  const effects = useMemo(() => moves.map(({ item, route }) => effectOf(item, route as Route)), [moves]);
  useKeysScene(onScene, rack, effects, phase === "work" ? waiting : 0);
  const briefing = useBriefing("hand", first && hand.available);

  function start(practice: boolean) {
    const next = hand.start(practice);
    setCursor({ ticket: 0, item: next.tickets[0].items[0] });
    setAfter(undefined); setLast(null); setMoves([]); setMarks(next.tickets.map(() => null)); setPhase("work");
  }
  function choose(route: Route) {
    if (!plan || !cursor || after !== undefined) return;
    const outcome = hand.decide(cursor.ticket, cursor.item, route);
    setMoves((current) => [...current, { item: cursor.item, concept: cursor.item.kind, route, correct: outcome.correct, ticket: cursor.ticket, entry: cursor.ticket }]);
    setMarks((current) => current.map((mark, index) => index === cursor.ticket ? (mark ?? true) && outcome.correct : mark));
    setLast({ correct: outcome.correct, text: outcome.text, concept: cursor.item.kind });
    const nextTicket = cursor.ticket + 1;
    setAfter(outcome.correct && outcome.follow ? { ticket: cursor.ticket, item: outcome.follow }
      : nextTicket < plan.tickets.length ? { ticket: nextTicket, item: plan.tickets[nextTicket].items[0] } : null);
  }
  function proceed() {
    if (after) { setCursor(after); setAfter(undefined); setLast(null); return; }
    hand.finish();
    setPhase("done");
  }

  const ticket = plan && cursor ? plan.tickets[cursor.ticket] : null;
  const papers = ticket ? pack.context?.(ticket as Parameters<NonNullable<typeof pack.context>>[0]) ?? [] : [];
  const record = hand.record;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!hand.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <>
      <Speaker styles={styles} person={pack.people.brief} text={hand.available ? (first ? pack.copy.first : "The bench is open. Each request, file and call stops here first.") : practiceDayLine("That's today's traffic through the bench.")} />
      <div className={styles.actions}>
        {hand.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the key bench <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </>}

    {phase === "work" && plan && cursor && ticket && <>
      <ol className={styles.line} aria-label="Today's requests at the bench">
        {plan.tickets.map((entry, index) => <li key={entry.id} data-current={index === cursor.ticket || undefined} data-mark={marks[index] === null ? undefined : marks[index] ? "ok" : "bad"}>
          {marks[index] === true ? <Check size={12} aria-label="Handled" /> : marks[index] === false ? <X size={12} aria-label="Went wrong" /> : index + 1}
          <span className={styles.srOnly}>{entry.customer}</span>
        </li>)}
      </ol>
      <ArrivalCard item={cursor.item} who={cursor.item === ticket.items[0] ? ticket.customer : `${ticket.customer} · the same ${cursor.item.from === "pdf" ? "PDF" : "note"} goes on`} />
      {papers.length > 0 && <details className={styles.papers}>
        <summary>On the bench: {papers.map(({ title }) => title.split(" · ")[0]).join(", ")}</summary>
        {papers.map((paper) => <p key={paper.title} data-trusted={paper.trusted || undefined}><strong>{paper.title}</strong> <Glossed text={paper.text} /></p>)}
      </details>}
      {after === undefined
        ? <><ActionPrompt>{questionOf(cursor.item)}</ActionPrompt>
          <div className={styles.moves} role="group" aria-label={pack.copy.routesLabel}>
            {arranged(cursor.item.id, answersOf(cursor.item, rack).map(({ key, label, detail }) => ({ route: key, label, detail })), (move) => move.route).map((move) =>
              <button key={move.route} type="button" className={styles.move} data-route={move.route} onClick={() => choose(move.route)}>
                <strong>{move.label}</strong><small>{move.detail}</small>
              </button>)}
          </div></>
        : last && <div className={styles.outcome} data-correct={last.correct} aria-live="polite">
            <p>{last.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />} <span><Glossed text={last.text} /></span></p>
            {!last.correct && <p className={styles.why}><strong>{pack.people.why(last.concept).name.split(" ")[0]}: {pack.content.conceptNotes[last.concept].title}.</strong> <Glossed text={pack.content.conceptNotes[last.concept].note} /></p>}
            <button className="button button-primary" type="button" onClick={proceed}>{after ? after.ticket === cursor.ticket ? "The same text asks for more" : "Next at the bench" : "Close the bench"} <ArrowRight size={16} aria-hidden="true" /></button>
          </div>}
    </>}

    {phase === "done" && plan && record && hand.saved && <>
      <dl className={styles.summary}>
        <div><dt>Kept to its shop and tools</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{record.counts?.stake ?? 0}</dd></div>
        <div><dt>Cleanup owed</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker styles={styles} person={pack.people.summary} text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={plan} shifts={hand.saved} record={record} onDone={hand.afterQuestions} noun="today's requests" />)}
      <div className={styles.actions}>
        {hand.firstCounted && <button className="button button-primary" type="button" onClick={onCabinet}>Open the key cabinet <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { setPhase("brief"); setMoves([]); }}>{pack.copy.back}</button>
      </div>
    </>}
  </div>;
}

function StepLine({ step }: { step: DayStep<Arrival> }) {
  const wrong = step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!;
  const item = wrong.item as Arrival;
  const note = step.correct ? null : pack.content.conceptNotes[item.kind];
  return <li className={styles.step} data-correct={step.correct}>
    <span className={styles.stepKind}>{pack.rules.kinds.find(({ id }) => id === pack.rules.kindOf(item))?.label}</span>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>{routeLabel(wrong.route)}</span>
    <p><Glossed text={wrong.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{pack.people.why(item.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

/** One line of the cabinet, its options in a stable shuffle keyed by `seed` so the sound one isn't always first. */
function Choice<T extends string>({ legend, seed, options, value, onPick, tone }: {
  legend: string; seed: string; options: readonly { id: T; label: string; detail: string }[]; value: T; onPick: (value: T) => void; tone: string;
}) {
  return <fieldset className={styles.choice} data-tone={tone}>
    <legend>{legend}</legend>
    {arranged(seed, options, (option) => option.id).map((option) => <label key={option.id} data-picked={value === option.id || undefined}>
      <input type="radio" name={legend} checked={value === option.id} onChange={() => onPick(option.id)} />
      <span><strong>{option.label}</strong><small><Glossed text={option.detail} /></small></span>
    </label>)}
  </fieldset>;
}

function KeyCabinet({ initial, configured, save, onScene, onWeek, footer }: {
  initial: Cabinet; configured: boolean; save: (next: Cabinet, run?: MissionRun) => void; onScene: MissionDeskProps["onScene"]; onWeek: () => void; footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Cabinet>(pack.id, initial);
  const [client, setClient] = useState<Assistant>("triage");
  const [result, setResult] = useState<WeekResult | null>(null);
  const playback = usePlayback(result?.steps ?? null, 800);
  const effects = useMemo(() => stepEffects(playback.done), [playback.done]);
  const lit = useMemo(() => draft.list === "allowed" ? draft.keys[client] : toolNames, [draft, client]);
  const rack = useMemo(() => cabinetRack(draft), [draft]);
  useKeysScene(onScene, rack, effects, result ? Math.max(0, result.steps.length - playback.shown) : 0, lit);
  const key = draft.keys[client];
  const briefing = useBriefing("setup", !configured);
  const toggle = (tool: string) => setDraft((current) => ({ ...current, keys: { ...current.keys, [client]: current.keys[client].includes(tool) ? current.keys[client].filter((entry) => entry !== tool) : [...current.keys[client], tool] } }));
  const cutFamily = (family: string) => setDraft((current) => {
    const members = catalog.filter((tool) => tool.family === family).map(({ name }) => name);
    const all = members.every((tool) => current.keys[client].includes(tool));
    return { ...current, keys: { ...current.keys, [client]: all ? current.keys[client].filter((tool) => !members.includes(tool)) : [...new Set([...current.keys[client], ...members])] } };
  });

  function run() {
    const { result: day, run: saved } = workDay<Arrival>(anyPack, "normal", tuesday(), (customers, limits) => playCabinet(draft, customers, limits));
    save(draft, saved);
    setResult(day as WeekResult);
  }
  const wrong = result?.steps.filter(({ correct }) => !correct) ?? [];
  const findings = result?.findings ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!result && <>
      <ActionPrompt>For each assistant and each line of the cabinet, pick what the gateway does in launch week.</ActionPrompt>
      <section className={styles.drawer} aria-labelledby="keys-cut">
        <h3 id="keys-cut"><KeyRound size={15} aria-hidden="true" /> Cut the keys</h3>
        <div className={styles.keyTabs} role="tablist" aria-label="Assistants' keys">
          {assistants.map(({ id, label, isNew }) => <button key={id} type="button" role="tab" aria-selected={client === id} onClick={() => setClient(id)}>
            <strong>{label}{isNew && <em> new</em>}</strong><small>{draft.keys[id].length} {draft.keys[id].length === 1 ? "tooth" : "teeth"}</small>
          </button>)}
        </div>
        <p className={styles.job}>{assistants.find(({ id }) => id === client)!.job}</p>
        <div className={styles.blank} aria-label={`${client}'s key`}>{key.length ? catalog.filter(({ name }) => key.includes(name)).map(({ name, family }) => <span key={name} data-family={family}>{name}</span>) : <em>Blank key</em>}</div>
        <div className={styles.families}>
          {families.map(({ id, label }) => {
            const members = catalog.filter((tool) => tool.family === id);
            return <div key={id} className={styles.family} data-family={id}>
              <button type="button" className={styles.familyCut} aria-pressed={members.every(({ name }) => key.includes(name))} onClick={() => cutFamily(id)}>Select all {label}.* tools</button>
              {members.map(({ name, write }) => <button key={name} type="button" className={styles.tooth} aria-pressed={key.includes(name)} onClick={() => toggle(name)}>
                {key.includes(name) && <Check size={12} aria-hidden="true" />}{name}{write && <small> write</small>}
              </button>)}
            </div>;
          })}
        </div>
      </section>
      <Choice legend="The lookup takes the shop from" seed="badge" options={badgeOptions} value={draft.badge} tone="badge" onPick={(badge) => setDraft({ ...draft, badge })} />
      <Choice legend="Each shop is kept to its own records by" seed="door" options={doorOptions} value={draft.door} tone="door" onPick={(door) => setDraft({ ...draft, door })} />
      <Choice legend="When an assistant asks which tools it can use, it sees" seed="list" options={listOptions} value={draft.list} tone="list" onPick={(list) => setDraft({ ...draft, list })} />
      <section className={styles.drawer} aria-labelledby="keys-doors">
        <h3 id="keys-doors">What reads the nightly files</h3>
        {integrations.map((line) => line.id === "notices"
          ? <Choice key={line.id} legend={`${line.label}: ${line.detail}`} seed={line.id} tone="line" options={noticeOptions} value={draft.lines.notices}
            onPick={(notices) => setDraft({ ...draft, lines: { ...draft.lines, notices } })} />
          : <Choice key={line.id} legend={`${line.label}: ${line.detail}`} seed={line.id} tone="line" options={fileLineOptions} value={draft.lines[line.id]}
            onPick={(value) => setDraft({ ...draft, lines: { ...draft.lines, [line.id]: value } })} />)}
      </section>
      <div className={styles.actions}>
        <button className="button button-primary" type="button" onClick={run}>Lock the cabinet and run Tuesday <ArrowRight size={16} aria-hidden="true" /></button>
      </div>
      {footer}
    </>}
    {result && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `Tuesday's requests: ${result.correct} of ${result.served} kept to their shop and tools.` : `The gateway is working from your cabinet… ${playback.shown} of ${result.steps.length}`}</p>
      <ol className={styles.steps}>{playback.done.slice().reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole day</button>}
      {playback.finished && <>
        {findings.length > 0 && <p className={styles.note}>Gail checked the keys against their jobs: {findings.slice(0, 4).map(({ client: name, tool, problem }) => `${name} ${problem === "extra" ? "has" : "is missing"} ${tool}`).join("; ")}{findings.length > 4 ? `; ${findings.length - 4} more` : ""}. In launch week that fails her check.</p>}
        <Speaker styles={styles} person={pack.people.setup} text={wrong.length ? `${wrong.length === 1 ? "One request" : `${wrong.length} requests`} went the wrong way. Open them to see why, change the cabinet, and run Tuesday again.` : "Tuesday held. Launch week is when it counts: Renewals goes live, and I'll check every key at the close."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setResult(null)}>Change the cabinet</button>
            : <button className="button button-primary" type="button" onClick={onWeek}>Go to Renewals launch week <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setResult(null)}>Change the cabinet</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function tallyWeek(result: WeekResult) {
  const actions = result.steps.flatMap(({ actions }) => actions);
  const misread = actions.reduce((sum, { item, route }) => sum + (effectOf(item as Arrival, route as Route).file?.misread ?? 0), 0);
  return { leaked: result.stake, outside: result.exposed, misread, keys: result.findings.length, staff: result.staffMinutes, spend: result.spendCents };
}

function LaunchWeek({ cabinet, held, record, onScene, onCabinet, footer, onHeld }: {
  cabinet: Cabinet; held: string | null; record: (run: MissionRun) => void; onScene: MissionDeskProps["onScene"]; onCabinet: () => void; footer?: ReactNode; onHeld?: () => void;
}) {
  const [result, setResult] = useState<WeekResult | null>(null);
  const [old, setOld] = useState<WeekResult | null>(null);
  const playback = usePlayback(result?.steps ?? null, 550);
  const effects = useMemo(() => stepEffects(playback.done), [playback.done]);
  const rack = useMemo(() => cabinetRack(cabinet), [cabinet]);
  useKeysScene(onScene, rack, effects, result ? Math.min(6, result.steps.length - playback.shown) : 0);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const briefing = useBriefing("bigDay", !held);

  function start() {
    const { result: week, run } = workDay<Arrival>(anyPack, "big", launchWeek(), (customers, limits) => playCabinet(cabinet, customers, limits));
    pending.current = run;
    setOld(playCabinet(oldCabinet, launchWeek(), pack.day.limits));
    setResult(week as WeekResult);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker styles={styles} person={pack.people.bigDay} text={pack.day.brief} />
    {held && <p className={styles.note}>Your cabinet held launch week on {heldOn(held)}. Run it again any time you change it.</p>}
    <p className={styles.kicker}>To hold the week</p>
    <ul className={styles.goals}>{[...goalLabels(anyPack), auditGoal].map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open the gateway for the week <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onCabinet}>Check the cabinet first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const limits = pack.day.limits;
  const mine = tallyWeek(result), theirs = old ? tallyWeek(old) : null;
  const rows: readonly [string, keyof ReturnType<typeof tallyWeek>, (value: number) => string][] = [
    ["Callers handed another shop's record", "leaked", String], ["Tools or records reached outside a key", "outside", String],
    ["Dates misread", "misread", String], ["Tools off their jobs (Gail's check)", "keys", String],
    ["Gail's hand work", "staff", (value) => `${value} min`], ["Model time", "spend", formatCents],
  ];
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Requests</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Gail's time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt><Coins size={13} aria-hidden="true" /> Model time</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={done.some((step) => step.stake) || undefined}><dt>To the wrong shop</dt><dd>{done.reduce((sum, step) => sum + step.stake, 0)}</dd></div>
    </dl>
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to the end of the week</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals} styles={styles} />
      {theirs && <table className={styles.compare}>
        <caption>The same week, side by side</caption>
        <thead><tr><th scope="col"></th><th scope="col"><BadgeCheck size={13} aria-hidden="true" /> Your cabinet</th><th scope="col">{pack.day.replacedName}</th></tr></thead>
        <tbody>{rows.map(([label, field, show]) => <tr key={field} data-better={mine[field] < theirs[field] || undefined}><th scope="row">{label}</th><td>{show(mine[field])}</td><td>{show(theirs[field])}</td></tr>)}</tbody>
      </table>}
      <Speaker styles={styles} person={pack.people.bigDay} text={result.passed ? pack.day.held : pack.day.missed} />
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the week again</button>
          : <><button className="button button-primary" type="button" onClick={onCabinet}>Change the cabinet</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the week again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
