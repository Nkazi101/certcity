"use client";

// Central Library's catalog research and connector lab as a drafting table of forms (lib/missions/catalog-forms.ts; the
// pack is lib/missions/packs/catalog-forms.ts), on layout A in all three stages (research/mission-briefs/catalog-forms.md).
//   The drafting table: one piece at a time. Reese (helpers' reports, desks starting a review) or Ben (requests of his
//     catalog server) says what is about to happen, the box shows the evidence (a helper's last word and its calls, who
//     uses something and what changes, what a librarian typed), and one question has three direct answers. Requests of
//     the catalog server are answered at the cabinet's windows in the room; the rest in the box. The room shows each
//     arrival before the answer (a helper's lamp, a reader, a district on the form, the binder) and acts out the answer.
//   The spec: nine settings, one per page, opening on last quarter's setup (a replay opens on it again, the learner's
//     last choice marked); then a normal morning on the learner's spec, each miss naming the page that caused it.
//   Three desks: the whole research day on the spec, opening on a guess, beside last quarter's setup.
// `?work=panel` keeps the older panel (further down) for comparison. The room answers in 3D (lib/scene/forms-room.ts).
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, FastForward, MapPin, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { CSSProperties, ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { catalogForms as pack, consequence, correctRoute, isCatalog, isReport, itemFor, lessonKind, packetBudget } from "../lib/missions/packs/catalog-forms";
import type { Concept, FormItem, Route } from "../lib/missions/packs/catalog-forms";
import { arranged } from "../lib/missions/arrange";
import {
  answersOf, clueOf, evidenceOf, formsScene, hintsOf, kindRules, missOf, movesFor, normalMorning, oldSpec, optionOf, pageOrder, partOptions, playSpec, practise,
  questionOf, ruleOf, rulesToSpec, sayOf, shapedOfSteps, specCause, specComplete, specFiles, specPages, specParts, specToRules, speakerOf, threeDesks, watchOf,
} from "../lib/missions/catalog-forms";
import type { FormsScene, PageId, Shaped, Spec } from "../lib/missions/catalog-forms";
import { formsPoint } from "../lib/scene/forms-room";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import { rulesComplete } from "../lib/missions/kit";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { ExamOffer, Goals, heldOn, MissionHeader, Speaker, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandStory } from "./missions/talk-hand";
import { Choices, Fields, TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanIssue, PlanSample, PlanSetting } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import roomCss from "./missions/work-layouts.module.css";
import type { RoomChoice } from "./missions/room-answers";
import { closestLimit, dayLines, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import styles from "./forms-desk.module.css";

type Stage = "table" | "spec" | "day";
const anyPack = pack as unknown as AnyPack;
const specKey = "certcity.shift.v1.catalog-forms-spec";
const tabs = [["table", "The drafting table", "Open"], ["spec", "The spec", "After your first day"], ["day", "Three desks", "After you write the spec"]] as const;
const reese = pack.people.brief;
const ben = pack.people.setup;
const tokens = (value: number) => value.toLocaleString("en-US");

function parseSpec(raw: string | null): Partial<Spec> | null {
  if (!raw) return null;
  try {
    return rulesToSpec(JSON.parse(raw));
  } catch {
    return null;
  }
}
const sceneOf = (forms: FormsScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, forms });
/** How a piece was shaped, in the words of the move that shapes it that way. */
const shapeOf = (item: FormItem, route: string) => movesFor(item).find((move) => move.route === route)?.label ?? pack.routes.find(({ id }) => id === route)?.label ?? route;

// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/catalog-forms.md §1). The four objectives keep their
// numbers; a claim no record backs is the December guide's 6.4 (grounding and citations), and keeping a Skill's changing
// steps in its supporting files is 3.2 ("Customize and distribute extensions", Claude Code).
const december = { "1.3": "1.3", "6.1": "6.1", "8.2": "8.2", "8.3": "8.3" } as const;
const decemberByConcept = { uncited: "6.4", update: "3.2", standing: "3.2" } as const;
const skillCopy = { december, decemberByConcept, practise, rule: (concept: string) => ruleOf(concept) };

export function FormsDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, specKey);
  const spec = useMemo(() => parseSpec(setup), [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const written = !!spec && specComplete(spec);
  const held = heldDay(state);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, written, !!held, ["table", "spec", "day"]);
  // The page the three desks sent you back to change, so the spec opens on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  // Whether the spec was saved this visit: one written on an earlier visit opens on last quarter's (a replay is decided
  // again), one written this visit opens as the learner left it.
  const [savedNow, setSavedNow] = useState(false);
  useEffect(() => () => onScene(null), [onScene]);
  // A spec saved before the routes were split (one "text" route for a log, a template and a Skill's own text) left rules
  // the kit no longer reads; the spec itself is intact, so its rules are written again from it, once.
  useEffect(() => {
    if (!state || !setup || !spec || !specComplete(spec)) return;
    const rules = kindRules(spec as Spec);
    if (!rulesComplete(anyPack, state.rules) || Object.entries(rules).some(([kind, route]) => state.rules[kind] !== route)) saveSetup(setup, rules);
  }, [state, setup, spec, saveSetup]);
  const save = useCallback((next: Spec, run?: MissionRun) => {
    setSavedNow(true);
    return saveSetup(JSON.stringify(specToRules(next)), kindRules(next), run);
  }, [saveSetup]);
  if (!stage || !state || !shifts) return null;
  if (talkLayout()) {
    const open: Record<Stage, boolean> = { table: true, spec: counted > 0 || written, day: written };
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage,
      onStage: (id) => { setPageFocus(null); setStage(id as Stage); } };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="forms-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="forms-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the drafting table" label="Catalog lab stages" />
      {stage === "table" && <TalkTable shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !written} stages={nav}
        onClose={onClose} onNext={() => setStage("spec")} currentGuide={!!currentGuide} />}
      {stage === "spec" && <TalkSpec key={pageFocus ?? "all"} initial={written && spec ? spec as Spec : oldSpec} configured={written} replay={written && !savedNow && !pageFocus}
        save={save} onScene={onScene} onDay={() => { setPageFocus(null); setStage("day"); }} footer={progress?.(null)} stages={nav} shifts={shifts} focus={pageFocus}
        onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "day" && written && spec && <TalkThreeDesks spec={spec as Spec} state={state} save={(run) => save(spec as Spec, run)} onScene={onScene}
        onSpec={(page) => { setPageFocus(page ?? null); setStage("spec"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose}
        currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  const open: Record<Stage, boolean> = { table: true, spec: counted > 0, day: written };
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="forms-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="forms-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the drafting table" label="Catalog lab stages" />
    {stage === "table" && <Table shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !written} onSpec={() => setStage("spec")} />}
    {stage === "spec" && <SpecStage initial={spec ?? {}} configured={written} save={save} onScene={onScene} onDay={() => setStage("day")} footer={progress?.(null)} />}
    {stage === "day" && spec && written && <ThreeDesks spec={spec as Spec} heldDate={held?.date ?? null} save={save} onScene={onScene} onSpec={() => setStage("spec")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the drafting table, one piece at a time --------------------------------------------------------

/** Answers wait a moment after they appear, so a double click on Continue can't answer the next piece. */
function SteadyChoices({ onPick, ...rest }: Parameters<typeof RoomChoices>[0]) {
  const [ready, setReady] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setReady(true), 450); return () => window.clearTimeout(timer); }, []);
  return <RoomChoices {...rest} onPick={(key) => { if (ready) onPick(key); }} />;
}

/** Where each answer to a request of the catalog server acts: the cabinet's three windows. They are 0.9 apart, so the
 *  middle label goes the other way. */
const windowPlace: Partial<Record<Route, NonNullable<RoomChoice["place"]>>> = {
  resource: { name: "Glass case", at: formsPoint("resource", 1.85), side: "up", lift: 40 },
  tool: { name: "Service window", at: formsPoint("tool", .95), side: "down", lift: 30 },
  prompt: { name: "Template rack", at: formsPoint("prompt", 1.85), side: "up", lift: 40 },
};
/** While a result about a request of the catalog server is read, the window the answer used (and, after a miss, the
 *  right one) stay labelled over the cabinet, so "the window your answer used" can be found. */
function WindowLabels({ item, route }: { item: FormItem; route: string }) {
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  useEffect(() => { setLayer(document.querySelector<HTMLElement>('.world-scene[data-scene="mission"] .world-markers')); }, []);
  const right = correctRoute(item);
  const shown = [...new Set([route, right])].flatMap((id) => windowPlace[id as Route] ? [[id, windowPlace[id as Route]!] as const] : []);
  if (!layer) return null;
  // Room labels show only while the panel holds a [data-room-answers] element (work-layouts.module.css), so the result
  // carries an empty one.
  return <><span hidden data-room-answers />{createPortal(<>{shown.map(([id, place]) => <div key={id} className={roomCss.place} data-world-at={place.at.join(",")} data-label data-room-label data-open
    data-side={place.side ?? "up"} style={{ "--lift": `${place.lift ?? 34}px` } as CSSProperties}>
    <span className={roomCss.placeName}><MapPin size={13} aria-hidden="true" />{place.name}{id === route ? " · your answer" : " · the right one"}</span>
  </div>)}</>, layer)}</>;
}
const choicesOf = (item: FormItem): (RoomChoice & { route: string })[] =>
  answersOf(item).map(({ route, label, detail }) => ({ key: route, route, label, detail, place: isCatalog(item) ? windowPlace[route] : undefined }));
const boxOf = (item: FormItem) => {
  const { kind, headline, raw, lines, papers } = evidenceOf(item);
  return { kind, headline, raw, lines, papers, papersLabel: "More details" };
};
const returningLine = (counted: number) => counted === 1 ? "New today: Ben's catalog server. Readers and desks ask it for the lending policy, holdings searches and the quarterly review."
  : counted === 2 ? "New today: the archive started failing, and Reese changed the review checklist at 11:00."
  : counted === 3 ? "New today: helpers that sound sure without naming a record, and letters staff start themselves."
  : "More on the table: helpers' reports, requests of the catalog server, and desks starting their review.";

function TalkTable({ shifts, onRecorded, onScene, progress, first, stages, onClose, onNext, currentGuide }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; stages: StageNav; onClose: () => void; onNext: () => void; currentGuide: boolean;
}) {
  const counted = completedShifts(shifts).length;
  const story = useMemo<HandStory<FormItem>>(() => ({
    title: "The drafting table",
    open: "Open the drafting table",
    // On the first piece only, above the speaker: 15 words, so the longest first-day screen (a finding, 94) stays near 110.
    intro: "Helpers each search one collection; the editor writes the report from what they hand it.",
    returning: returningLine(counted),
    unit: { one: "piece", many: "pieces" },
    // The skill tag, counters, lesson link and clue follow the kind whose rule decides the piece, not the kind it looks like.
    conceptOf: (item) => lessonKind(item),
    speaker: (item) => { const who = speakerOf(item); return { name: who.name, role: who.role, line: sayOf(item) }; },
    box: (item) => boxOf(item),
    question: questionOf,
    // Every answer goes through the steady picker; requests of the catalog server are answered at the cabinet's windows.
    custom: ({ item, pick }) => {
      const choices = choicesOf(item);
      const flag = item.kind === "policy" ? { label: `${item.reader ?? "A reader"} is here`, at: formsPoint("reader", 2.15) } : undefined;
      return <SteadyChoices key={item.id} name={questionOf(item)} choices={choices} flag={flag} onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />;
    },
    inRoom: (item) => isCatalog(item),
    hints: (item) => hintsOf(item),
    rightRule: (concept, item) => ruleOf(concept, item),
    missNote: (item, _concept, route) => missOf(item, route),
    // Whoever raised the piece explains the result; when it was their own first thought that missed, the note says so.
    why: (_concept, item) => speakerOf(item),
    clue: (concept) => clueOf[concept as Concept],
    watch: (item) => watchOf(item),
    resultExtra: (item, route) => isCatalog(item) ? <WindowLabels item={item} route={route} /> : null,
    nextLabel: "Next piece",
    readings: (done) => {
      const shaped: Shaped[] = done.map(({ item, route, correct }) => ({ item, route, correct }));
      const packet = formsScene(shaped).tokens;
      const lost = done.filter(({ item, route }) => consequence(item, route as Route).stake).length;
      // The packet gauge only while a helper's report is the latest piece: it means nothing beside a catalog request.
      return [
        ...(done.length && isReport(done[done.length - 1].item) ? [{ label: "editor's packet", value: tokens(packet), of: `${tokens(packetBudget)} tokens`, bad: packet > packetBudget }] : []),
        ...(lost ? [{ label: "", value: `${lost} lost or unchecked in the draft`, bad: true }] : []),
      ];
    },
    scene: ({ done, current, reviewing }) => sceneOf(formsScene(done.map(({ item, route, correct }) => ({ item, route, correct })), null,
      { current: current?.item ?? null, reviewing })),
    next: "Write the spec",
    skills: skillCopy,
  }), [counted]);
  return <TalkHand<FormItem> pack={anyPack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={onScene} progress={progress}
    first={first} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

// ---- Layout A, stage 2: the spec, one setting per page -----------------------------------------------------------------

const pageNames = Object.fromEntries(specPages.map(({ id, name }) => [id, name])) as Record<PageId, string>;
/** The setting a wrong piece points back to, and why, in the setting's own words. */
const blameFor = (spec: Spec) => (step: DayStep<FormItem>) => {
  const item = step.actions.at(-1)!.item as FormItem;
  const cause = specCause(item, spec);
  return { setting: cause?.setting ?? "packet", because: cause?.because ?? "" };
};
/** One entry per page, in the page's own words: nine pages with every piece's result text don't fit the box at 1440×900. */
function compactIssues(issues: readonly PlanIssue[]): PlanIssue[] {
  const byPage = new Map<string, PlanIssue>();
  for (const issue of issues) {
    const entry = byPage.get(issue.setting);
    if (entry) entry.count += issue.count;
    else byPage.set(issue.setting, { ...issue, what: issue.because || issue.what, because: "" });
  }
  return [...byPage.values()];
}
/** A run's numbers: the editor's packet against its budget, and claims lost or left unchecked once there are any. */
function runLines(steps: readonly DayStep<FormItem>[]) {
  const packet = formsScene(shapedOfSteps(steps)).tokens;
  const lost = steps.reduce((sum, step) => sum + step.stake, 0);
  const minutes = steps.reduce((sum, step) => sum + step.staffMinutes, 0);
  return [
    { label: "editor's packet", value: tokens(packet), of: `${tokens(packetBudget)} tokens`, bad: packet > packetBudget },
    ...(minutes ? [{ label: "Reese's re-runs", value: `${minutes} min` }] : []),
    ...(lost ? [{ label: "", value: `${lost} lost or unchecked in the draft`, bad: true }] : []),
  ];
}
/** An example for a page whose kinds haven't been met yet (TalkPlan's `met` leaves out the rest). The search form's
 *  example is a reader asking about a district other than Eastside. */
const samplesOf = (kinds: readonly Concept[]): PlanSample[] => kinds.map((kind) => ({ ...boxOf(itemFor(kind, 0)), concept: kind }));
const valueOf = (spec: Partial<Spec>, page: (typeof specPages)[number]) => page.parts.map((part) => optionOf(part, spec[part])?.label ?? "").filter(Boolean).join(" · ");

function TalkSpec({ initial, configured, replay, save, onScene, onDay, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Spec; configured: boolean;
  /** A spec written on an earlier visit: the pages open on last quarter's setup, the learner's last choice marked. */
  replay: boolean;
  save: (next: Spec, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onDay: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Spec>(pack.id, initial);
  const [ran, setRan] = useState<{ spec: Spec; result: DayResult<FormItem> } | null>(null);
  const [view, setView] = useState<PageId | null>(null);
  // Last quarter's setup on a normal morning, played in the room while its result is read (a first visit opens on it).
  const [preview, setPreview] = useState(false);
  const playback = usePlayback(ran?.result.steps ?? null, 800);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const old = useMemo(() => playSpec(oldSpec)(normalMorning()), []);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const scene = useMemo(() => ran ? formsScene(shapedOfSteps(playback.done), ran.spec)
    : preview ? formsScene(shapedOfSteps(old.steps), oldSpec) : formsScene([], draft, { view }), [ran, playback.done, preview, old, draft, view]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  const onView = useCallback((page: string) => { setPreview(false); setView(page as PageId); }, []);
  function run() {
    if (!specComplete(draft)) return;
    const { result, run: saved } = workDay<FormItem>(anyPack, "normal", normalMorning(), playSpec(draft), playSpec(oldSpec));
    save(draft, saved);
    setRan({ spec: draft, result });
  }
  const settings: PlanSetting[] = specPages.map((page) => {
    const skill = { code: kit.objectiveOf(page.kinds[0]), name: kit.tag(page.kinds[0]).name };
    const common = { id: page.id, name: page.name, room: page.room, line: page.line, question: page.question, hints: [page.id === "form" && met.has("search")
      ? "Which districts did readers ask about at the table? Would this form take each of them?" : page.hint], skill,
      // The packet page asks about a helper that found something; a claim no record backs is decided at the table, so
      // its example would only blur the question.
      sample: samplesOf(page.id === "packet" ? ["finding"] : page.kinds), kinds: page.id === "packet" ? ["finding"] : page.kinds };
    if (page.id === "form") {
      // Two rows on one page: what the search asks Claude to fill in, and which districts it takes.
      const picked = draft.fields && draft.district ? `${draft.fields}/${draft.district}` : "";
      return { ...common, options: [], picked, today: `${oldSpec.fields}/${oldSpec.district}`,
        custom: <Fields>
          <Choices label="The search asks for" value={draft.fields} options={partOptions.fields.map(({ id, label, detail }) => ({ id: id as Spec["fields"], label, detail }))}
            today={oldSpec.fields} onChange={(fields) => setDraft((before) => ({ ...before, fields }))} />
          <Choices label="Districts it takes" value={draft.district} options={partOptions.district.map(({ id, label, detail }) => ({ id: id as Spec["district"], label, detail }))}
            today={oldSpec.district} onChange={(district) => setDraft((before) => ({ ...before, district }))} />
        </Fields> };
    }
    const part = page.parts[0];
    return { ...common, options: partOptions[part].map(({ id, label, detail, code }) => ({ id, label, detail, code })), picked: draft[part], today: oldSpec[part] };
  });
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The spec" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} start={replay ? "old" : 0} onView={onView} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: ben.name, role: ben.role }}
      words={{ run: "Run a normal morning on this spec", rerun: "Run the morning again", next: "Go to the three desks", skip: "Show the whole morning",
        today: "Last quarter's", room: "In the room", change: "Change the spec", old: "Run last quarter's setup", begin: "Write the spec" }}
      opening={configured ? undefined : {
        before: "This is last quarter's setup: helpers hand over their whole log with a found-or-nothing status, and the policy is a template staff pick. Run a normal morning on it and see where it goes wrong.",
        say: `Last quarter's setup on a normal morning: ${old.correct} of ${old.served} pieces in the right shape. Each miss names the page behind it.`,
        lines: runLines(old.steps), issues: compactIssues(groupIssues(old.steps, pageOrder, blameFor(oldSpec))), onRun: () => setPreview(true),
      }}
      settings={settings}
      onPick={(page, value) => {
        const part = specPages.find(({ id }) => id === page)?.parts[0];
        if (part && page !== "form") setDraft((before) => ({ ...before, [part]: value }));
      }}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: runLines(playback.done),
        say: !playback.finished ? "Nobody shapes anything by hand now. Watch the rail, the cabinet and the binder."
          : wrong.length ? `A normal morning: ${ran.result.correct} of ${ran.result.served} pieces in the right shape. Each miss names the page that sent it.`
          : "Every piece took the right shape. The three desks are when it counts: sixteen helpers, four districts, and Reese's checklist changes at 11:00." } : null}
      issues={ran && playback.finished ? compactIssues(groupIssues(ran.result.steps, pageOrder, blameFor(ran.spec))) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onDay} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: three desks ------------------------------------------------------------------------------------

const staffName = "Reese's re-runs";
const dayWords: DayWords = { who: "Reese", budget: "The day's budget", spend: "spend" };

function TalkThreeDesks({ spec, state, save, onScene, onSpec, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  spec: Spec; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onSpec: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [day, setDay] = useState<{ result: DayResult<FormItem>; old: DayResult<FormItem> } | null>(null);
  const playback = usePlayback(day?.result.steps ?? null, 550);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const scene = useMemo(() => formsScene(shapedOfSteps(playback.done), spec), [playback.done, spec]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  function start() {
    const { result, old, run } = workDay<FormItem>(anyPack, "big", threeDesks(), playSpec(spec), playSpec(oldSpec));
    pending.current = run;
    setDay({ result, old });
  }
  const packetOf = (result: DayResult<FormItem>) => formsScene(shapedOfSteps(result.steps)).tokens;
  const guesses = limitGuesses(limits, staffName, [
    { id: "packet", label: "The editor's packet", detail: `${tokens(packetBudget)} tokens for the day's report` },
    { id: "stake", label: "Lost or unchecked claims", detail: "None allowed in the draft" },
  ], dayWords);
  const latest = playback.done.at(-1);
  const packetLine = (packet: number) => ({ label: "editor's packet", value: tokens(packet), of: `${tokens(packetBudget)} tokens`, bad: packet > packetBudget });
  const finished = day && playback.finished ? (() => {
    const { result, old } = day;
    const packet = packetOf(result), oldPacket = packetOf(old);
    const closest = closestLimit(result, limits, staffName, [
      { id: "packet", share: packet / packetBudget, text: `The editor's packet came closest to its limit: ${tokens(packet)} of ${tokens(packetBudget)} tokens.` },
      { id: "stake", share: result.stake ? 2 : 0, text: result.stake ? `${result.stake} claims were lost or left unchecked, where none is allowed.` : "" },
    ], dayWords);
    return {
      passed: result.passed,
      headline: <span>Last quarter&rsquo;s setup lost or left unchecked <strong>{old.stake}</strong> claims and sent the editor <strong>{tokens(oldPacket)}</strong> tokens. Yours: <strong>{result.stake}</strong>, in {tokens(packet)} tokens.</span>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} pieces in the right shape` }, packetLine(packet), ...dayLines(result.steps, limits, staffName, "lost or unchecked claims", dayWords)],
      old: `Last quarter's setup on the same day: ${old.served - old.correct} of ${old.served} pieces in the wrong shape, ${old.stake} lost or unchecked claims, ${old.staffMinutes} minutes of re-runs, ${formatCents(old.spendCents)}.`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals,
      issues: compactIssues(groupIssues(result.steps, pageOrder, blameFor(spec))),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!day} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Three desks" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={pageNames}
      words={{ running: "The three desks run on your spec. Nobody shapes a piece by hand.", skip: "Skip to the evening", again: "Run the three desks again", goals: "To hold the day",
        plan: "Your spec", change: "Change the spec", guess: "Before it runs: which limit will your spec come closest to?", guessNote: "A guess, not a score. Picking one opens the desks." }}
      person={{ name: reese.name, role: reese.role, line: finished ? (finished.passed ? pack.day.held : pack.day.missed) : pack.day.brief }}
      before={day ? null : { goals: goalLabels(anyPack),
        plan: specPages.map((page) => ({ name: page.name, value: valueOf(spec, page) })),
        note: held ? `Your spec held the three desks on ${heldOn(held.date)}. Run it again any time you change it.` : undefined,
        guesses, onGuess: (id) => { setGuess(id); start(); } }}
      running={day && !playback.finished ? { lines: [packetLine(formsScene(shapedOfSteps(playback.done)).tokens), ...dayLines(playback.done, limits, staffName, "lost or unchecked claims", dayWords)],
        shown: playback.shown, total: day.result.served, latest: latest ? `${latest.customer.name}: ${latest.actions.at(-1)!.text}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setDay(null); setGuess(null); }} onPlan={(page) => onSpec(page)} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel) -------------------------------------------------------------------------------------

// ---- What every stage shows -------------------------------------------------------------------------------------------

function PieceCard({ item }: { item: FormItem }) {
  const card = pack.card(item);
  const papers = pack.context?.({ items: [item] } as never) ?? [];
  return <article className={styles.card}>
    <p className={styles.cardHead}>{card.heading}</p>
    {card.quote && <p className={styles.quote}>“{card.quote}”</p>}
    <dl className={styles.fields}>{card.lines?.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd>{value}</dd></div>)}</dl>
    {papers.length > 0 && <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>}
  </article>;
}

/** The editor's packet: its tokens against the budget, and the lines the draft has so far. */
function Packet({ scene }: { scene: FormsScene }) {
  if (!scene.draft.length && !scene.tokens) return null;
  const over = scene.tokens > scene.budget;
  return <div className={styles.packet}>
    <p className={styles.packetHead}><span>Editor’s packet</span><strong data-over={over || undefined}>{tokens(scene.tokens)} / {tokens(scene.budget)} tokens</strong></p>
    <span className={styles.meter} aria-hidden="true"><span style={{ width: `${Math.min(100, scene.tokens / scene.budget * 100)}%` }} data-over={over || undefined} /></span>
    {scene.draft.length > 0 && <ol className={styles.draft} aria-label="The editor’s draft">{scene.draft.map((line, index) => <li key={index} data-state={line.state}>{line.text}</li>)}</ol>}
  </div>;
}

function StepLine({ step }: { step: DayStep<FormItem> }) {
  const action = step.actions[0];
  const item = action.item as FormItem;
  const note = step.correct ? null : pack.content.conceptNotes[item.kind];
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>· {shapeOf(item, action.route)}</span>
    <p><Glossed text={action.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{pack.people.why(item.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

/** The question for the piece in front of you, naming who or what it's from. */
function promptFor(item: FormItem) {
  if (isReport(item)) return `${item.worker} reports back on ${item.collection}. What goes into the editor's packet for it?`;
  if (item.kind === "policy") return `The reader app asks for the lending policy at policy://lending. What shape does it take?`;
  if (item.kind === "search") return `Claude needs to search ${item.district} holdings for ${item.reader ?? "a reader"}. What shape does that search take?`;
  return `The ${item.desk} desk starts its quarterly review. What shape does the review take?`;
}

// ---- Stage 1: the drafting table, by hand -----------------------------------------------------------------------------

function Table({ shifts, onRecorded, onScene, progress, first, onSpec }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onSpec: () => void;
}) {
  const day = useHandDay<FormItem>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [left, setLeft] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [shaped, setShaped] = useState<Shaped[]>([]);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string; who?: string } | null>(null);
  const scene = useMemo(() => formsScene(shaped), [shaped]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && day.available);

  function start(practice: boolean) {
    const plan = day.start(practice);
    setLeft(plan.tickets.map((_, index) => index)); setSelected(0); setShaped([]); setOutcome(null); setPhase("work");
  }
  function shape(route: string) {
    if (!day.plan || selected === null) return;
    const item = day.plan.tickets[selected].items[0];
    const result = day.decide(selected, item, route);
    const note = result.correct ? undefined : pack.content.conceptNotes[item.kind];
    setShaped((current) => [...current, { item, route, correct: result.correct }]);
    setOutcome({ correct: result.correct, text: result.text, note: note?.note, who: note ? pack.people.why(item.kind).name.split(" ")[0] : undefined });
    const remaining = left.filter((index) => index !== selected);
    setLeft(remaining); setSelected(null);
    if (remaining.length) return;
    day.finish();
    window.setTimeout(() => setPhase("done"), 900);
  }
  function reset() { day.reset(); setPhase("brief"); setLeft([]); setShaped([]); setOutcome(null); setSelected(null); }

  const plan = day.plan;
  const item = plan && selected !== null ? plan.tickets[selected].items[0] : null;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!day.available)} onClose={briefing.hide} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker styles={styles} person={reese} text={day.available ? "Reports and requests are coming in. Nothing leaves this table without a shape." : practiceDayLine("That's today's table cleared.")} />
      <div className={styles.actions}>
        {day.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Clear today’s table <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && plan && <>
      {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
      {phase === "work" && <div className={styles.pile} role="list" aria-label={pack.copy.itemsLabel}>
        {left.map((index) => <button key={plan.tickets[index].id} type="button" role="listitem" className={styles.tab} aria-pressed={selected === index} onClick={() => { setSelected(index); setOutcome(null); }}>
          <strong>{plan.tickets[index].customer}</strong><span>{plan.tickets[index].items[0].kind === "policy" ? "reader app" : plan.tickets[index].items[0].kind === "search" ? `search · ${plan.tickets[index].items[0].district}` : plan.tickets[index].items[0].worker ? "worker report" : "quarterly review"}</span>
        </button>)}
      </div>}
      {outcome && <p className={styles.outcome} data-correct={outcome.correct} aria-live="polite"><span><Glossed text={outcome.text} />{outcome.note && <><br /><em><strong>{outcome.who}:</strong> <Glossed text={outcome.note} /></em></>}</span></p>}
      {phase === "work" && (item ? <div className={styles.work}>
        <PieceCard item={item} />
        <ActionPrompt>{promptFor(item)}</ActionPrompt>
        <div className={styles.moves} role="group" aria-label={pack.copy.routesLabel}>
          {movesFor(item).map((move) => <button key={move.route} type="button" className={styles.move} data-route={move.route} onClick={() => shape(move.route)}>
            <strong>{move.label}</strong><small>{move.detail}</small>
          </button>)}
        </div>
      </div> : left.length > 0 && <p className={styles.muted}>{left.length} {left.length === 1 ? "piece is" : "pieces are"} on the table. Pick one up.</p>)}
      <Packet scene={scene} />
    </>}

    {phase === "done" && plan && day.record && day.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Shaped right</dt><dd>{day.record.correct}/{day.record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{day.record.counts?.stake ?? 0}</dd></div>
        <div><dt>Re-runs and corrections</dt><dd>{day.record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker styles={styles} person={reese} text={day.record.callbackMinutes ? pack.copy.closingSome(day.record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={plan} shifts={day.saved} record={day.record} onDone={day.afterQuestions} noun="today’s table" />)}
      <div className={styles.actions}>
        {day.firstCounted && <button className="button button-primary" type="button" onClick={onSpec}>Write the server spec <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={reset}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

// ---- Stage 2: the server spec -----------------------------------------------------------------------------------------

function SpecForm({ draft, onPick }: { draft: Partial<Spec>; onPick: (part: keyof Spec, option: string) => void }) {
  return <div className={styles.files}>
    {specFiles.map(({ file, title, parts }) => <section key={file} className={styles.file} aria-label={title}>
      <p className={styles.fileHead}><code>{file}</code><span>{title}</span></p>
      {parts.map(({ id, label, options }) => <fieldset key={id} className={styles.part}>
        <legend>{label}</legend>
        <div className={styles.options}>
          {arranged(id, options, (option) => option.id).map((option) => <label key={option.id} data-picked={draft[id] === option.id || undefined}>
            <input type="radio" name={`spec-${id}`} value={option.id} checked={draft[id] === option.id} onChange={() => onPick(id, option.id)} />
            <span><strong>{option.label}</strong><code>{option.code}</code></span>
          </label>)}
        </div>
      </fieldset>)}
    </section>)}
  </div>;
}

function SpecStage({ initial, configured, save, onScene, onDay, footer }: {
  initial: Partial<Spec>;
  configured: boolean;
  save: (next: Spec, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onDay: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Partial<Spec>>(pack.id, initial);
  const [steps, setSteps] = useState<readonly DayStep<FormItem>[] | null>(null);
  const playback = usePlayback(steps, 800);
  const shaped = useMemo(() => shapedOfSteps(playback.done), [playback.done]);
  const scene = useMemo(() => formsScene(shaped, draft), [shaped, draft]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  const chosen = specParts.filter(({ id }) => draft[id]).length;
  const briefing = useBriefing("setup", !configured);

  function run() {
    if (!specComplete(draft)) return;
    const { result, run: saved } = workDay<FormItem>(anyPack, "normal", normalMorning(), playSpec(draft));
    save(draft, saved);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <ActionPrompt>For each part of the three files, pick what it says.</ActionPrompt>
      <SpecForm draft={draft} onPick={(part, option) => setDraft({ ...draft, [part]: option })} />
      <div className={styles.actions}>
        <button className="button button-primary" type="button" disabled={!specComplete(draft)} onClick={run}>Run a normal morning on this spec <ArrowRight size={16} aria-hidden="true" /></button>
        {!specComplete(draft) && <p className={styles.muted}>{chosen} of {specParts.length} parts chosen.</p>}
      </div>
      {footer}
    </>}
    {steps && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal morning: ${steps.length - wrong.length} of ${steps.length} pieces took the right shape.` : `The morning is running on your spec… ${playback.shown} of ${steps.length}`}</p>
      <Packet scene={scene} />
      {!playback.finished && <>
        <ol className={styles.steps}>{playback.done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
        <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole morning</button>
      </>}
      {playback.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>}
        <Speaker styles={styles} person={wrong.length ? ben : reese} text={wrong.length ? `${wrong.length === 1 ? "One piece" : `${wrong.length} pieces`} took the wrong shape. Open each to see which part of the spec did it, change it, and run the morning again.` : "Every piece took the right shape. The three-desk day is when it counts: thirteen workers, four districts, and my checklist changes at 11:00."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the spec</button>
            : <button className="button button-primary" type="button" onClick={onDay}>Go to the three desks <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the spec</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

// ---- Stage 3: three desks ---------------------------------------------------------------------------------------------

function ThreeDesks({ spec, heldDate, save, onScene, onSpec, footer, onHeld }: {
  spec: Spec;
  heldDate: string | null;
  save: (next: Spec, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onSpec: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [days, setDays] = useState<{ result: DayResult<FormItem>; old: DayResult<FormItem> } | null>(null);
  const playback = usePlayback(days?.result.steps ?? null, 550);
  const record = useCallback((run: MissionRun) => save(spec, run), [save, spec]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const shaped = useMemo(() => shapedOfSteps(playback.done), [playback.done]);
  const scene = useMemo(() => formsScene(shaped, spec), [shaped, spec]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  const oldTokens = useMemo(() => days ? formsScene(shapedOfSteps(days.old.steps)).tokens : 0, [days]);
  const limits = pack.day.limits;
  const briefing = useBriefing("bigDay", !heldDate);

  function start() {
    const { result, old, run } = workDay<FormItem>(anyPack, "big", threeDesks(), playSpec(spec));
    pending.current = run;
    setDays({ result, old });
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!days} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!heldDate} />
  </>;
  if (!days) return <div className={styles.body}>
    {guideCard}
    <Speaker styles={styles} person={reese} text={pack.day.brief} />
    {heldDate && <p className={styles.note}>Your spec held the three desks on {heldOn(heldDate)}. Run it again any time you change it.</p>}
    <dl className={styles.specList} aria-label="Your spec">
      {specParts.filter(({ id }) => spec.search === "tool" || !["toolName", "schemaType", "fields", "district"].includes(id)).map(({ id, label, options }) =>
        <div key={id}><dt>{label}</dt><dd>{options.find((option) => option.id === spec[id])?.label}</dd></div>)}
    </dl>
    <p className={styles.kicker}>To hold the day</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open the three desks <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onSpec}>Check the spec first</button>
    </div>
    {footer}
  </div>;

  const { result, old } = days;
  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const trouble = done.reduce((sum, step) => sum + step.stake, 0);
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Pieces</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Reese’s re-runs</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={trouble > 0 || undefined}><dt>Lost or unchecked</dt><dd>{trouble}</dd></div>
    </dl>
    <Packet scene={scene} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to the end of the day</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals} styles={styles} />
      <Speaker styles={styles} person={reese} text={result.passed ? pack.day.held : pack.day.missed} />
      <table className={styles.compare}>
        <caption>The same day, side by side</caption>
        <thead><tr><th scope="col" /><th scope="col">Your spec</th><th scope="col">{pack.day.replacedName}</th></tr></thead>
        <tbody>
          <tr><th scope="row">Pieces shaped wrong</th><td>{result.served - result.correct}</td><td>{old.served - old.correct}</td></tr>
          <tr><th scope="row">Lost or unchecked claims</th><td>{result.stake}</td><td>{old.stake}</td></tr>
          <tr><th scope="row">Editor’s packet</th><td>{tokens(scene.tokens)} tokens</td><td data-bad={oldTokens > packetBudget || undefined}>{tokens(oldTokens)} tokens</td></tr>
          <tr><th scope="row">Re-runs and corrections</th><td>{result.staffMinutes} min</td><td>{old.staffMinutes} min</td></tr>
          <tr><th scope="row">Spend</th><td>{formatCents(result.spendCents)}</td><td>{formatCents(old.spendCents)}</td></tr>
        </tbody>
      </table>
      <p className={styles.muted}>Last quarter’s setup: workers handed back their transcripts with a yes-or-no status, the policy was a prompt, the search a fixed resource, and the review steps sat in a skill nothing loaded.</p>
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <div className={styles.actions}>
        {!result.passed && <button className="button button-primary" type="button" onClick={onSpec}>Change the spec</button>}
        <button className="button button-text" type="button" onClick={() => setDays(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button>
      </div>
      {footer}
    </>}
  </div>;
}
