"use client";

// Jefferson Market Hall's bulletin as two editions (lib/missions/bulletin-request.ts; the pack is
// lib/missions/packs/market-bulletin.ts; brief research/mission-briefs/market-bulletin.md), on layout A in all three
// stages. By hand, strips reach the composing bench (a time Claude found, a vendor form, a section Claude drafted,
// something about the drafts); for each one Inez or Marta says what is about to happen, the box shows the strip, and one
// question in its family's words has three answers, each a place in the room (a board, Inez's tray, the CUT basket, the
// request card, back to Claude). Then the request card Claude composes from, one part per page, with a normal Friday on
// it; then Holiday Monday, opening on a guess about Inez's tray time, with the outbox at 6 p.m. and vendors arriving
// where their edition told them. The room answers in 3D (lib/scene/editions-room.ts). `?work=panel` keeps the old panel.
import { useSetupDraft } from "./use-activity-draft";
import { ArrowRight, Check, FastForward, Newspaper, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { marketBulletin as pack } from "../lib/missions/packs/market-bulletin";
import type { Concept, Route, Strip } from "../lib/missions/packs/market-bulletin";
import {
  answersFor, arrangedAnswers, arrivalsOf, blameOf, clues, editionsOf, emptyCard, evidenceOf, explainerOf, familyOf, hintsOf, holidayMonday, kindRules, lineOf,
  missNoteOf, normalFriday, oldCard, pages, parseCard, placeName, placedCounts, placedOf, places, playCard, practise, questionOf, rightNoteOf, rules, slotFor,
  slotOf, slotOrder, slots, speakerOf,
} from "../lib/missions/bulletin-request";
import type { Arrivals, Card, Editions, SlotId } from "../lib/missions/bulletin-request";
import { editionsPoint, landingOf } from "../lib/scene/editions-room";
import type { EditionsLook, EditionsMove, EditionsScene } from "../lib/scene/editions-room";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ExamOffer, Goals, MissionHeader, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSample, PlanSetting, RunLine } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { groupIssues, talkLayout } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import type { Reading } from "./missions/work";
import styles from "./editions-desk.module.css";
import roomCss from "./missions/work-layouts.module.css";

type Stage = "bench" | "card" | "holiday";
const stageNames = ["bench", "card", "holiday"] as const;
const anyPack = pack as unknown as AnyPack;
const setupKey = "certcity.shift.v1.market-bulletin-card";
const inez = pack.people.setup;
const marta = pack.people.bigDay;
const tabs: readonly (readonly [Stage, string, string])[] = [["bench", "The composing bench", "Open"], ["card", "The request card", "After your first day"], ["holiday", "Holiday Monday", "After you write the card"]];

const sceneOf = (editions: EditionsScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, editions });
const outboxOf = (finished: boolean, arrivals: Arrivals | null): EditionsScene["outbox"] => !finished ? "waiting" : arrivals?.unsigned ? "unsigned" : "held";
/** The kit's goals in this room's words: Inez's minutes are her tray time, and there is no spend on this desk. */
const goalWords = (label: string) => label.replace(/^Staff follow-up within/, "Inez’s tray time within");
const blank: Editions = { vendor: [], staff: [], tray: 0, cut: 0, sentBack: 0, redone: 0 };

// Guide v1.1 code → the December 7, 2026 guide (research/mission-briefs/market-bulletin.md §1). Old 4.4 is December 4.2
// (December 4.4 is a different skill), old 2.3 is 2.2 and old 2.5 is 2.4.
const december = { "1.1": "1.1", "1.2": "1.2", "1.3": "1.3", "2.1": "2.1", "2.3": "2.2", "2.5": "2.4", "4.4": "4.2", "5.4": "5.4" } as const;
const skillCopy = { december, practise, rule: (concept: string) => rules[concept as Concept] };

export function EditionsDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page Holiday Monday sent you back to change, so the card opens on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, setupKey);
  const card = useMemo(() => {
    try { return setup ? parseCard(JSON.parse(setup)) : null; } catch { return null; }
  }, [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, !!card, !!heldDay(state), stageNames);
  useEffect(() => () => onScene(null), [onScene]);
  // Whether the card was saved this visit: a card from an earlier visit opens on the old request (a replay is decided
  // again, the learner's last choice marked); one saved this visit opens as the learner left it.
  const [savedNow, setSavedNow] = useState(false);
  const save = useCallback((next: Card, run?: MissionRun) => { setSavedNow(true); saveSetup(JSON.stringify(next), kindRules(next), run); }, [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { bench: true, card: counted > 0 || !!card, holiday: !!card };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    // A card saved on an earlier visit opens on the old request with nothing marking the learner's past picks, so a
    // replay is decided again rather than clicked through (a failed Holiday Monday's "Change …" opens their own card).
    const replay = !!card && !savedNow && !pageFocus;
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="editions-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="editions-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the composing bench" label="Bulletin stages" />
      {stage === "bench" && <TalkHand<Strip> pack={anyPack} story={benchStory} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
        first={!counted && !card} stages={nav} onClose={onClose} onNext={() => setStage("card")} currentGuide={!!currentGuide} />}
      {stage === "card" && <TalkCard initial={replay ? emptyCard() : card ?? emptyCard()} configured={!!card} save={save} onScene={onScene} onHoliday={() => setStage("holiday")}
        footer={progress?.(null)} stages={nav} shifts={shifts} focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "holiday" && card && <TalkHoliday card={card} state={state} save={(run) => save(card, run)} onScene={onScene}
        onCard={(page) => { setPageFocus(page ?? null); setStage("card"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="editions-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="editions-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the composing bench" label="Bulletin stages" />
    {stage === "bench" && <Bench shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !card} onCard={() => setStage("card")} />}
    {stage === "card" && <RequestCard initial={card ?? emptyCard()} configured={!!card} save={save} onScene={onScene} onHoliday={() => setStage("holiday")} footer={progress?.(null)} />}
    {stage === "holiday" && card && <Holiday card={card} state={state} save={save} onScene={onScene} onCard={() => setStage("card")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the composing bench ----------------------------------------------------------------------------
// What this mission keeps of its own (research/mission-briefs/market-bulletin.md §3): every answer is a place, and the
// two boards are the two audiences. A strip lands where you sent it (with a red stamp where it does harm), Marta pins it
// or cuts it, Inez takes what comes to her tray or the request card, and a redo prints the same words again.

const personOf = (who: "Inez" | "Marta") => who === "Inez" ? inez : marta;
const where: Record<Route, { side: "up" | "down"; lift: number }> = {
  vendor: { side: "up", lift: 44 }, staff: { side: "up", lift: 30 }, both: { side: "down", lift: 36 }, inez: { side: "down", lift: 26 },
  cut: { side: "up", lift: 30 }, request: { side: "up", lift: 30 }, redo: { side: "up", lift: 72 },
};
// Inez's tray label hangs below the tray and "Back to Claude" stands tall over the bench's left end, so neither sits on
// the "Talk to Inez" label over her head while she works between the two.
const pointOf = (route: Route) => editionsPoint[landingOf[route as EditionsMove]];

/** The box: the strip itself as the one large thing, at most two facts, and the papers under "More details". */
function boxOf(strip: Strip) {
  const { kind, headline, lines, papers } = evidenceOf(strip);
  return { kind, headline, lines, papers: papers.map(({ title, text }) => ({ title, text })), papersLabel: "More details" };
}

function Drafts({ done, final = false, incoming }: { done: readonly HandDone<Strip>[]; final?: boolean; incoming?: { item: Strip; route: string } }) {
  const [tab, select] = useState(incoming?.route === "staff" ? "staff" : "vendor");
  const rows = incoming ? [...done, incoming] : done;
  const forReader = (id: string) => rows.filter(row => row.route === id || row.route === "both");
  return <details className="work-aid" open={final || !!incoming || undefined}>
    <summary>{final ? "Sent to Inez for review" : incoming ? "Proposed issue" : "Preview both drafts"} · {forReader("vendor").length} vendor / {forReader("staff").length} staff</summary>
    <div className="draft-tabs">{["vendor","staff"].map(id => <button type="button" key={id} aria-pressed={tab === id} onClick={() => select(id)}>{id} · {forReader(id).length}</button>)}</div>
    <div className="draft-pages">{["vendor","staff"].map(id => <section key={id} data-current={id === tab}>
      <b>{id === "vendor" ? "Vendors" : "Staff"}</b>
      {forReader(id).map(({ item }) => <p key={item.id}>{item.text}<br/><small>{item.source}</small></p>)}
      {!forReader(id).length && <p>No lines yet</p>}
    </section>)}</div>
    {incoming && !["vendor","staff","both"].includes(incoming.route) && <p>Off the boards · {placeName[incoming.route as Route]}</p>}
  </details>;
}

function BenchChoices({ strip, pick, done }: { strip: Strip; done: readonly HandDone<Strip>[]; pick: (route: string, label: string) => void }) {
  const picked = useRef(false);
  // On a phone the camera sits further back and, where the CUT basket is an answer, the tray's label would land on the
  // basket's, so there it stands up instead.
  const narrow = typeof window !== "undefined" && window.innerWidth < 768 && familyOf(strip) !== "fix";
  const choices: (RoomChoice & { route: Route })[] = arrangedAnswers(strip).map(({ route, label, detail }) => ({ key: route, route, label, detail,
    place: { name: placeName[route], at: pointOf(route), ...(narrow && route === "inez" ? { side: "up" as const, lift: 30 } : where[route]) } }));
  return <RoomChoices preview={route => <Drafts key={route} done={done} incoming={{ item: strip, route }} />} name={questionOf(strip)} choices={choices} flag={{ label: "On the bench", at: editionsPoint.bench }}
    onPick={(key) => {
      if (picked.current) return;
      picked.current = true;
      pick(key, choices.find((choice) => choice.key === key)!.label);
    }} />;
}

/** A label held over where the strip landed while the result is read. */
function RoomTag({ label, at }: { label: string; at: readonly [number, number, number] }) {
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  useEffect(() => { setLayer(document.querySelector<HTMLElement>('.world-scene[data-scene="mission"] .world-markers')); }, []);
  return layer ? createPortal(<div className={roomCss.place} data-world-at={at.join(",")} data-flag style={{ "--lift": "28px" } as CSSProperties}>
    <span className={roomCss.flagMarker}>{label}</span></div>, layer) : null;
}
/** Fix-family answers that go to Inez are her correcting the draft at her tray, not a strip waiting for her. */
const corrects = (strip: Strip, route: Route) => route === "inez" && familyOf(strip) === "fix";
const landedLabel: Record<Route, string> = {
  vendor: "Pinned on the VENDORS board", staff: "Pinned on the STAFF board", both: "Pinned on both boards", inez: "Waiting in Inez’s tray",
  cut: "In the CUT basket", request: "Request card rewritten", redo: "Claude redid it from the same request",
};
const watchOf: Record<Route, string> = {
  vendor: "Watch Marta pin it on the VENDORS board.", staff: "Watch Marta pin it on the STAFF board.", both: "Watch Marta pin it on both boards.",
  inez: "Watch Inez’s tray: it waits there for her.", cut: "Watch Marta drop it in the CUT basket.", request: "Watch Inez rewrite the request card.",
  redo: "Watch Claude’s end of the bench: a fresh copy prints out.",
};

/** The room by hand: both editions from today's moves, the latest strip's flight, and the camera on the bench, on where
 *  the strip landed while the result is read, and on the outbox once the day is done. */
function handScene({ done, current, reviewing, base }: { done: readonly HandDone<Strip>[]; current: { item: Strip } | null; reviewing: boolean; base: number }): RoomReaction {
  const editions = editionsOf(done.map(({ item, route, correct }) => ({ strip: item, route, correct })));
  const last = done.at(-1);
  const sent = !!last?.edits?.signature && last.edits.signature === last.route;
  const finished = sent || (!current && !reviewing && done.length > 0);
  const unsigned = done.some(({ item, route, correct }) => item.kind === "no-destination" && !correct && route !== "inez");
  // A fix (request card, Inez's tray, back to Claude) acts at the bench's left end, so the camera turns there; on a phone
  // the request card would otherwise fall off the left edge.
  const look: EditionsLook = sent ? "outbox" : reviewing && last ? landingOf[last.route as EditionsMove] : finished ? "outbox"
    : current && familyOf(current.item) === "fix" ? "redo" : current && familyOf(current.item) === "reader" ? "readers" : "bench";
  return sceneOf({ day: "Friday", ...editions, arrivals: null, look, outbox: sent ? "held" : finished ? (unsigned ? "unsigned" : "held") : "waiting",
    latest: last ? { id: base + done.length, to: last.route as EditionsMove, harm: !last.correct, writes: last.item.kind === "late-signed" && last.route === "inez" } : null });
}

const benchStory: HandStory<Strip> = {
  title: "The composing bench",
  open: "Start composing",
  icon: <Newspaper size={16} aria-hidden="true" />,
  intro: "You’re composing Friday’s bulletin by hand. Decide what happens to each strip Claude found or drafted.",
  unit: { one: "strip", many: "strips" },
  returning: "More strips on the bench. Friday’s editions go out at 6 tonight.",
  conceptOf: (strip) => strip.kind,
  speaker: (strip) => { const { who, line } = speakerOf(strip); const person = personOf(who); return { name: person.name, role: person.role, portrait: person.portrait, line }; },
  box: (strip) => boxOf(strip),
  question: questionOf,
  custom: ({ item, pick, done }) => <><Drafts done={done} /><BenchChoices key={item.id} strip={item} done={done} pick={pick} /></>,
  hints: (strip) => hintsOf(strip),
  rightRule: (concept, strip) => strip ? rightNoteOf(strip) : rules[concept as Concept],
  missNote: (strip, _concept, route) => missNoteOf(strip, route as Route),
  // Whoever spoke at the bench answers for it, so a proposal is owned by the person who made it.
  why: (_concept, strip) => personOf(explainerOf(strip)),
  clue: (concept) => clues[concept as Concept],
  watch: (strip, route) => corrects(strip, route as Route) ? (strip.kind === "no-destination" ? "Watch Inez take the drafts to her tray." : "Watch Inez correct it at her tray.") : watchOf[route as Route],
  nextLabel: "Next strip",
  resultExtra: (strip, route, correct, done, final) => <>{final && <Drafts done={done} final />}<RoomTag key={strip.id} label={corrects(strip, route as Route) ? (strip.kind === "no-destination" ? "Inez collects the drafts" : "Inez corrects it at her tray")
    : route === "redo" && correct ? "Claude drafts again from this week’s tray" : landedLabel[route as Route]} at={pointOf(route as Route)} /></>,
  readings: (done) => {
    const counts = placedCounts(done.map(({ route }) => route));
    const wrong = done.filter(({ item, route }) => pack.consequence(item, route as Route).stake).length;
    const parts = [
      counts.boards ? `${counts.boards} drafted` : "", counts.tray ? `${counts.tray} to Inez` : "", counts.cut ? `${counts.cut} cut` : "",
      counts.request ? `${counts.request} to the request` : "", counts.redo ? `${counts.redo} redone` : "",
    ].filter(Boolean);
    const readings: Reading[] = parts.length ? [{ label: "", value: parts.join(" · ") }] : [];
    // Some of the kit's "N missed" did harm: said as a share of the misses, so the two red numbers never read as rival
    // counts, in the day's-end words (pack.copy.stakeLabel).
    return wrong ? [...readings, { label: "", value: `${wrong} of the misses sent people wrong or out unsigned`, bad: true }] : readings;
  },
  scene: ({ done, current, reviewing, base }) => handScene({ done, current, reviewing, base }),
  next: "Write the request card",
  skills: skillCopy,
};

// ---- Layout A, stage 2: the request card, one part per page ------------------------------------------------------------

/** Where the room turns for each page of the card. */
const pageLook: Record<SlotId, EditionsLook> = { vendors: "vendor", staff: "staff", source: "tray", unsigned: "tray", steps: "tray", destination: "outbox" };
/** Examples for kinds not met yet, per page (brief §5): the strip's own box, the fact that decides it. */
const sampleKinds: Partial<Record<SlotId, readonly Concept[]>> = { staff: ["vendor-draft"], unsigned: ["signed-form"], steps: ["one-pass", "stale-draft"], destination: ["no-destination", "late-signed"] };
const sampleOf = (kind: Concept): PlanSample => {
  const strip = pack.rules.kinds.find(({ id }) => id === kind)!.sample;
  const { kind: heading, headline, lines } = evidenceOf(strip);
  return { kind: heading, headline, lines: lines.slice(0, 1), papers: [], concept: kind };
};
const samplesOf = (id: SlotId, met: ReadonlySet<string>) => (sampleKinds[id] ?? []).filter((kind) => !met.has(kind)).map(sampleOf);
const harmLine = (steps: readonly DayStep<Strip>[]): RunLine[] => {
  const stake = steps.reduce((sum, step) => sum + step.stake, 0);
  return stake ? [{ label: "", value: `${stake} wrong ${stake === 1 ? "arrival or unsigned strip" : "arrivals or unsigned strips"}`, bad: true }] : [];
};
const trayLine = (steps: readonly DayStep<Strip>[], limit: number): RunLine => {
  const minutes = steps.reduce((sum, step) => sum + step.staffMinutes, 0);
  return { label: "Inez’s tray time", value: `${minutes}`, of: `${limit} min`, bad: minutes > limit };
};
/** Why each sound line held a Friday (and why typed times only seem to), said under the request once a run is clean. */
const heldBecause: Partial<Record<SlotId, Record<string, string>>> = {
  vendors: { fields: "Vendors got both times they act on, and nothing about the dock." },
  staff: { procedure: "Staff got the same times, plus the dock procedure only they use." },
  source: { sheet: "Every time came from the one approved paper.", typed: "Held only because these are Friday’s times. Monday’s sheet has others." },
  unsigned: { tray: "Undecided forms waited where Inez could see them." },
  steps: { chain: "Inez checked a short list before anything was drafted." },
  destination: { "inez-with-sources": "Nothing left before she signed, and she had the sources beside her." },
};
/** The card as the request Claude reads: its six lines in order, and (on a clean run) why each held. In Claude, a request
 *  sent every week would live in a Project's instructions. */
function RequestText({ card, clean }: { card: Card; clean: boolean }) {
  return <details className={styles.requestText}>
    <summary>Read your card as the request Claude gets</summary>
    <p className={styles.requestNote}>In Claude itself, a request you send every week would live in a Project’s instructions, so every chat starts from it.</p>
    <ol>{slotOrder.map((id) => <li key={id}><span>{lineOf(card, id)}</span>
      {clean && heldBecause[id]?.[card[id]] && <small>{heldBecause[id]![card[id]]}</small>}</li>)}</ol>
  </details>;
}

const blameStep = (card: Card) => (step: DayStep<Strip>) => blameOf(step.actions.at(-1)!.item as Strip, card);
const oldPlay = (customers: Parameters<typeof playCard>[1], limits: Parameters<typeof playCard>[2]) => playCard(oldCard, customers, limits);

/** A day composed on a card, as the room shows it: each strip's flight and both editions, the outbox at the end. */
function runScene(steps: readonly DayStep<Strip>[], day: string, shown: number, extra: Partial<EditionsScene>, via?: "outbox"): EditionsScene {
  const editions = editionsOf(placedOf(steps));
  const last = steps.at(-1);
  return { day, ...editions, arrivals: null, outbox: "waiting", look: "both",
    latest: last ? { id: 5000 + shown, to: last.actions[0].route as EditionsMove, harm: !last.correct, via } : null, ...extra };
}

function TalkCard({ initial, configured, save, onScene, onHoliday, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Card; configured: boolean; save: (next: Card, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onHoliday: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Card>(pack.id, initial);
  const [viewing, setViewing] = useState<SlotId>("vendors");
  const [ran, setRan] = useState<{ card: Card; result: DayResult<Strip> } | null>(null);
  const [opened, setOpened] = useState(false);
  const playback = usePlayback(ran?.result.steps ?? null, 650);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const limit = pack.day.limits.staffMinutes;
  // The old request on a normal Friday, for the first visit's look before any page.
  const old = useMemo(() => playCard(oldCard, normalFriday()), []);
  const scene = useMemo<EditionsScene>(() => ran ? runScene(playback.done, "Friday", playback.shown, playback.finished ? { outbox: "held" } : {})
    : opened ? { day: "Friday", ...editionsOf(placedOf(old.steps)), arrivals: null, outbox: "waiting", latest: null, look: "both" }
    : { day: "Friday", ...blank, arrivals: null, outbox: "waiting", latest: null, look: pageLook[viewing] }, [ran, playback.done, playback.shown, playback.finished, opened, old, viewing]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  const onView = useCallback((setting: string) => { setViewing(setting as SlotId); setOpened(false); }, []);

  function run() {
    const { result, run: saved } = workDay<Strip>(anyPack, "normal", normalFriday(), (customers, limits) => playCard(draft, customers, limits), oldPlay);
    save(draft, saved);
    setRan({ card: draft, result });
  }
  const settings: PlanSetting[] = slotOrder.map((id) => {
    const page = pages[id];
    const slot = slotFor(id);
    return {
      id, name: page.name, room: page.room, line: page.line, question: page.question, hints: [page.hint],
      skill: { code: kit.objectiveOf(page.skill), name: kit.tag(page.skill).name },
      options: slot.options.map(({ id: option, line }) => ({ id: option, label: line, detail: "" })),
      picked: draft[id], today: oldCard[id], kinds: page.kinds, sample: samplesOf(id, met),
    };
  });
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const oldWrong = old.steps.filter(({ correct }) => !correct).length;
  // While a run plays, the latest strip's words and where it landed, held over its place in the room.
  const landing = ran && !playback.finished ? playback.done.at(-1)?.actions[0] : undefined;
  const landed = landing ? (() => {
    const strip = landing.item as Strip;
    const words = strip.text.length > 34 ? `${strip.text.slice(0, 32)}…` : strip.text;
    return { id: strip.id, label: `${words} → ${placeName[landing.route as Route]}`, at: pointOf(landing.route as Route) };
  })() : null;
  // While a page is read, its place in the room (the outbox, Inez's tray) carries a label like the bench's answers.
  const pagePlace = !ran && !opened && (pageLook[viewing] === "outbox" || pageLook[viewing] === "tray") ? { label: pages[viewing].room.replace(/^the /, "The "), at: editionsPoint[pageLook[viewing]] } : null;
  return <>
    {landed && <RoomTag key={landed.id} label={landed.label} at={landed.at} />}
    {pagePlace && <RoomTag key={viewing} label={pagePlace.label} at={pagePlace.at} />}
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The request card" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={onView} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: inez.name, role: inez.role, portrait: inez.portrait }}
      words={{ run: "Compose a normal Friday from the card", rerun: "Compose Friday again", next: "Go to Holiday Monday", skip: "Show the whole Friday",
        today: "The old request", room: "In the room", change: "Change the card", old: "Compose Friday from the old request", begin: "Write the card" }}
      opening={configured ? undefined : {
        before: "This is the request Claude composed from last week, part by part. See where it sends a normal Friday’s strips first.",
        say: `The old request: ${old.served - oldWrong} of ${old.served} strips went where they belong. Each line names the part of the card that sent the rest the wrong way.`,
        lines: [{ label: "", value: `${old.served - oldWrong} of ${old.served} right` }, trayLine(old.steps, limit), ...harmLine(old.steps)],
        issues: groupIssues(old.steps, slotOrder, blameStep(oldCard)),
        onRun: () => setOpened(true),
      }}
      settings={settings}
      onPick={(setting, value) => setDraft((before) => ({ ...before, [setting as SlotId]: value }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: [trayLine(playback.done, limit), ...harmLine(playback.done)],
        say: !playback.finished ? "Claude is composing Friday from your card. Watch where each strip lands."
          : wrong.length ? `A normal Friday: ${ran.result.correct} of ${ran.result.served} strips went where they belong. Each line below names the part of the card that sent one the wrong way.`
          : "Every strip went where it belongs. On Holiday Monday nobody checks the strips before 6 p.m." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, slotOrder, blameStep(ran.card)) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => { if (ran) setDraft(ran.card); setRan(null); }} onNext={onHoliday} progress={footer} />
    {ran && playback.finished && <RequestText card={ran.card} clean={!wrong.length} />}
  </>;
}

// ---- Layout A, stage 3: Holiday Monday ---------------------------------------------------------------------------------

/** The guess before the day: how much of Inez's 24 minutes the card will use (review depth is what a card costs). */
const bands = [
  { id: "spare", label: "Time to spare", detail: "Under 18 minutes", within: (minutes: number) => minutes < 18 },
  { id: "most", label: "Most of it", detail: "18 to 24 minutes", within: (minutes: number) => minutes >= 18 && minutes <= 24 },
  { id: "over", label: "More than she has", detail: "Over 24 minutes", within: (minutes: number) => minutes > 24 },
] as const;
/** Each part of the card, short, for the plan summary. */
const short: Record<SlotId, Record<string, string>> = {
  vendors: { friendly: "Friendly and short, with the dock time", opening: "Opening time only", fields: "Opening + cutoff, no dock", dock: "Opening, cutoff and the dock time" },
  staff: { none: "No staff edition", procedure: "Same times + the Dock B procedure", "dock-only": "The Dock B procedure only" },
  source: { tray: "Any paper in the tray", sheet: "The signed sheet only", typed: "Times typed into the card" },
  unsigned: { announce: "Summarize every form", "leave-out": "Leave them out", tray: "To Inez’s tray, not announced", staff: "Tell staff about them" },
  steps: { "one-pass": "Everything in one go", chain: "List, Inez checks, then draft", "draft-first": "Draft first, find forms after" },
  destination: { publish: "Publish when finished", none: "No last line (the outbox)", "inez-only": "The drafts to Inez", "inez-with-sources": "Drafts and sources to Inez" },
};
const planName: Record<SlotId, string> = { vendors: "Vendors", staff: "Staff", source: "Source", unsigned: "Unsigned", steps: "Steps", destination: "Drafts go" };
const pageNames = Object.fromEntries(slotOrder.map((id) => [id, pages[id].name]));
/** The family's own words for a move, falling back to the place's name (a card can send a strip outside its family's three). */
const moveWords = (strip: Strip, route: Route) => answersFor(strip).find((answer) => answer.route === route)?.label ?? placeName[route];
/** Monday morning in one short line (only the places people actually stood, so it fits the box's width). */
const arrivalsLine = (arrivals: Arrivals): RunLine => {
  const wrongTime = arrivals.early + arrivals.late;
  const parts = [`${arrivals.onTime} at the gate on time`, wrongTime ? `${wrongTime} at the shut bay` : "", arrivals.dock ? `${arrivals.dock} on Dock B` : "",
    arrivals.crew ? "" : "no staff at the dock", arrivals.unsigned ? "sent unsigned" : "held for Inez"].filter(Boolean);
  return { label: "Monday", bad: wrongTime + arrivals.dock > 0 || arrivals.unsigned || !arrivals.crew, value: parts.join(" · ") };
};

function TalkHoliday({ card, state, save, onScene, onCard, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  card: Card; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onCard: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [day, setDay] = useState<{ result: DayResult<Strip>; old: DayResult<Strip> } | null>(null);
  // After the last strip: the outbox at 6 p.m. first, then Monday morning at the gate.
  const [morning, setMorning] = useState(false);
  const playback = usePlayback(day?.result.steps ?? null, 450);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  // The figure to reason from before the guess: what the old request cost Inez on the same Monday.
  const oldMonday = useMemo(() => playCard(oldCard, holidayMonday(), limits), [limits]);
  const arrivals = useMemo(() => day && playback.finished ? arrivalsOf(day.result.steps, card) : null, [day, playback.finished, card]);
  useEffect(() => {
    if (!playback.finished) { setMorning(false); return; }
    const timer = window.setTimeout(() => setMorning(true), 2400);
    return () => window.clearTimeout(timer);
  }, [playback.finished]);
  const scene = useMemo<EditionsScene>(() => !day ? { day: "Holiday Monday", ...blank, arrivals: null, outbox: "waiting", latest: null, look: "bench" }
    : runScene(playback.done, "Holiday Monday", playback.shown, playback.finished ? { outbox: outboxOf(true, arrivals), look: "outbox", arrivals: morning ? arrivals : null } : {}, "outbox"),
  [day, playback.done, playback.shown, playback.finished, arrivals, morning]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);

  function start() {
    const { result, old, run } = workDay<Strip>(anyPack, "big", holidayMonday(), (customers, dayLimits) => playCard(card, customers, dayLimits), oldPlay);
    pending.current = run;
    setDay({ result, old });
  }
  const done = playback.done;
  const latest = done.at(-1);
  const finished = day && playback.finished && arrivals ? (() => {
    const { result, old } = day;
    const band = bands.find(({ within }) => within(result.staffMinutes))!;
    const before = arrivalsOf(old.steps, oldCard);
    const issues = groupIssues(result.steps, slotOrder, blameStep(card));
    const oldWrongTimes = before.early + before.late;
    const oldHarms = [
      oldWrongTimes ? `posted ${oldWrongTimes} wrong ${oldWrongTimes === 1 ? "time" : "times"}` : "",
      before.dock ? `sent vendors to Dock B ${before.dock === 1 ? "once" : `${before.dock} times`}` : "",
      before.unsigned ? "let the outbox send it all unsigned" : "",
    ].filter(Boolean);
    const oldList = oldHarms.length > 1 ? `${oldHarms.slice(0, -1).join(", ")}, and ${oldHarms.at(-1)}` : oldHarms[0];
    return {
      passed: result.passed,
      headline: result.passed && result.stake === 0 && oldList
        ? <>The old request {oldList}. Yours got every vendor to the gate on time.</>
        : result.passed ? <>Your card held Holiday Monday.</>
        : <>Your card held {result.correct} of {result.served} strips. {issues[0] ? `${pages[issues[0].setting as SlotId].name} sent the rest the wrong way.` : ""}</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} strips right` }, trayLine(result.steps, limits.staffMinutes), ...harmLine(result.steps), arrivalsLine(arrivals)],
      // When the headline already lists what the old request did wrong, the old line adds only its cost in Inez's time.
      old: result.passed && result.stake === 0 && oldList ? `The old request also took ${old.staffMinutes} minutes of Inez’s time.`
        : `The old request on the same Monday: ${old.served - old.correct} strips the wrong way, ${old.stake} wrong arrivals or unsigned news, and ${old.staffMinutes} minutes of Inez’s time.`,
      guess: guess ? { right: guess === band.id, text: `${band.label}: your card used ${result.staffMinutes} of Inez’s ${limits.staffMinutes} minutes.` } : undefined,
      goals: result.goals.map((goal) => ({ ...goal, label: goalWords(goal.label) })),
      issues,
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!day} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Holiday Monday" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={{ spend: false }}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={pageNames}
      words={{ running: "Claude is composing from your card. Nobody checks a strip before 6 p.m.", skip: "Skip to 6 p.m.", again: "Run Holiday Monday again",
        goals: "To hold Holiday Monday", plan: "Your request card", change: "Change the card",
        guess: `Before 6 p.m.: how much of Inez’s ${limits.staffMinutes} minutes will your card use?`,
        guessNote: `The old request took ${oldMonday.staffMinutes} of her minutes. A guess, not a score: picking one starts the day.` }}
      person={{ name: (finished?.passed ? inez : marta).name, role: (finished?.passed ? inez : marta).role, portrait: (finished?.passed ? inez : marta).portrait,
        line: finished ? (finished.passed ? pack.day.held : pack.day.missed) : pack.day.brief }}
      before={day ? null : { goals: goalLabels(anyPack).map(goalWords),
        plan: slotOrder.map((id) => ({ name: planName[id], value: short[id][card[id]] ?? lineOf(card, id) })),
        note: held ? `Your card held Holiday Monday on ${heldOn(held.date)}. Run it again any time you change the card.` : undefined,
        guesses: bands.map(({ id, label, detail }) => ({ id, label, detail })), onGuess: (id) => { setGuess(id); start(); } }}
      running={day && !(playback.finished && arrivals) ? { shown: playback.shown, total: day.result.served, lines: [trayLine(done, limits.staffMinutes), ...harmLine(done)],
        latest: latest ? (() => {
          const action = latest.actions[0];
          const strip = action.item as Strip;
          return `${strip.source} → ${moveWords(strip, action.route as Route)}: ${action.text}`;
        })() : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setDay(null); setGuess(null); }} onPlan={onCard} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel) -------------------------------------------------------------------------------------

function StripCard({ strip }: { strip: Strip }) {
  const card = pack.card(strip);
  const papers = pack.context?.({ items: [strip] } as never) ?? [];
  return <article className={styles.card}>
    <p className={styles.source}>{card.heading}</p>
    <p className={styles.strip}>{strip.text}</p>
    <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd>{value}</dd></div>)}</dl>
    {papers.length > 0 && <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title} data-trusted={paper.trusted || undefined}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>}
  </article>;
}

/** The two editions as the boards show them, with the tray, the cut pile and the request card counted underneath. */
function EditionsView({ editions, day }: { editions: Editions; day: string }) {
  const column = (title: string, strips: Editions["vendor"]) => <div className={styles.edition}>
    <p className={styles.masthead}>{title}<small>{day}</small></p>
    {strips.length ? <ol>{strips.slice(-6).map((strip, index) => <li key={index} data-mark={strip.mark ?? undefined}>{strip.text}{strip.mark && <b>{strip.mark === "unsigned" ? "Unsigned" : strip.mark === "dock" ? "Dock B" : "Wrong"}</b>}</li>)}</ol>
      : <p className={styles.empty}>Nothing posted yet</p>}
  </div>;
  return <div className={styles.editions} aria-label="The editions so far">
    {column("Vendor edition", editions.vendor)}
    {column("Staff edition", editions.staff)}
    <p className={styles.tally}><span data-lit={editions.tray > 0 || undefined}>Inez’s tray · {editions.tray}</span><span>Cut · {editions.cut}</span><span>Back to the request card · {editions.sentBack}</span><span>Redone · {editions.redone}</span></p>
  </div>;
}

function StepLine({ step, card }: { step: DayStep<Strip>; card: Card }) {
  const action = step.actions[0];
  const strip = action.item as Strip;
  const note = step.correct ? null : pack.content.conceptNotes[strip.kind];
  const place = places.find(({ route }) => route === action.route)!;
  const slot = slotOf(strip, card);
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{strip.source}</strong> <span className={styles.muted}>→ {place.label}</span>
    <p><Glossed text={action.text} /></p>
    {note && <details><summary>Why</summary>
      <p><strong>{pack.people.why(strip.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p>
      <p className={styles.cardLine}>Your card, {slotFor(slot).label.toLowerCase()}: “{lineOf(card, slot)}”</p>
    </details>}
  </li>;
}

type Placed = { strip: Strip; route: string; correct: boolean; ticket: number };

function Bench({ shifts, onRecorded, onScene, progress, first, onCard }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onCard: () => void;
}) {
  const hand = useHandDay<Strip>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const briefing = useBriefing("hand", first && hand.available);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string; who?: string } | null>(null);
  const [latest, setLatest] = useState<EditionsScene["latest"]>(null);
  const editions = useMemo(() => editionsOf(placed), [placed]);
  const unsigned = placed.some(({ strip, route, correct }) => strip.kind === "no-destination" && !correct && route !== "inez");
  const outbox: EditionsScene["outbox"] = phase === "done" ? (unsigned ? "unsigned" : "held") : "waiting";
  const scene = useMemo<EditionsScene>(() => ({ day: "Friday", ...editions, latest, outbox, arrivals: null }), [editions, latest, outbox]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);

  function start(practice: boolean) {
    hand.start(practice);
    setPlaced([]); setOutcome(null); setLatest(null); setSelected(0); setPhase("work");
  }

  function place(route: string) {
    const plan = hand.plan;
    if (!plan || selected === null) return;
    const strip = plan.tickets[selected].items[0];
    const result = hand.decide(selected, strip, route);
    const next = [...placed, { strip, route, correct: result.correct, ticket: selected }];
    setPlaced(next);
    setLatest({ id: Date.now(), to: route as EditionsMove, harm: !result.correct, writes: strip.kind === "late-signed" && route === "inez" });
    setOutcome({ correct: result.correct, text: result.text, ...(!result.correct && { note: missNoteOf(strip, route as Route), who: pack.people.why(strip.kind).name.split(" ")[0] }) });
    const done = new Set(next.map(({ ticket }) => ticket));
    const remaining = plan.tickets.map((_, index) => index).filter((index) => !done.has(index));
    setSelected(remaining[0] ?? null);
    if (remaining.length) return;
    hand.finish();
    window.setTimeout(() => setPhase("done"), 900);
  }

  const plan = hand.plan;
  const placedTickets = new Set(placed.map(({ ticket }) => ticket));
  const strip = plan && selected !== null ? plan.tickets[selected].items[0] : null;
  const record = hand.record;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!hand.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker person={inez} styles={styles} text={hand.available ? (first ? pack.copy.first : "Strips are on the bench again. Friday’s editions are waiting on them.") : practiceDayLine("Today’s bulletin is composed.")} />
      <div className={styles.actions}>
        {hand.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Start composing <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && plan && <>
      {phase === "work" && <div className={styles.strips} role="list" aria-label={pack.copy.itemsLabel}>
        {plan.tickets.map((ticket, index) => placedTickets.has(index) ? null
          : <button key={ticket.id} type="button" role="listitem" className={styles.chip} aria-pressed={selected === index} onClick={() => setSelected(index)}>{ticket.customer}</button>)}
      </div>}
      {outcome && <p className={styles.outcome} data-correct={outcome.correct}>{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
        <span><Glossed text={outcome.text} />{outcome.note && <><br /><em>{outcome.who}: <Glossed text={outcome.note} /></em></>}</span></p>}
      {phase === "work" && strip && <div className={styles.work}>
        <StripCard strip={strip} />
        <ActionPrompt>{questionOf(strip)}</ActionPrompt>
        <div className={styles.places} role="group" aria-label={pack.copy.routesLabel}>
          {places.map(({ route, label, detail }) => <button key={route} type="button" className={styles.place} data-route={route} onClick={() => place(route)}>
            <strong>{label}</strong><small>{detail}</small>
          </button>)}
        </div>
      </div>}
      <EditionsView editions={editions} day="Friday" />
    </>}

    {phase === "done" && plan && record && hand.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Strips placed right</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{record.counts?.stake ?? 0}</dd></div>
        <div><dt>Calls and corrections owed</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker person={inez} styles={styles} text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={plan} shifts={hand.saved} record={record} onDone={hand.afterQuestions} noun="today’s strips" />)}
      <div className={styles.actions}>
        {hand.firstCounted && <button className="button button-primary" type="button" onClick={onCard}>Write the request card <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { hand.reset(); setPhase("brief"); setPlaced([]); setLatest(null); setOutcome(null); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

function useDayScene(steps: readonly DayStep<Strip>[] | null, pace: number, card: Card, day: string, onScene: (scene: RoomReaction | null) => void) {
  const playback = usePlayback(steps, pace);
  const editions = useMemo(() => editionsOf(placedOf(playback.done)), [playback.done]);
  const last = playback.done.at(-1);
  const latest = useMemo<EditionsScene["latest"]>(() => last ? { id: playback.shown, to: last.actions[0].route as EditionsMove, harm: !last.correct } : null, [last, playback.shown]);
  const arrivals = useMemo(() => playback.finished && steps ? arrivalsOf(steps, card) : null, [playback.finished, steps, card]);
  const scene = useMemo<EditionsScene>(() => ({ day, ...editions, latest, outbox: outboxOf(playback.finished, arrivals), arrivals }), [day, editions, latest, playback.finished, arrivals]);
  useEffect(() => { onScene(sceneOf(scene)); }, [scene, onScene]);
  return { ...playback, editions, arrivals };
}

function ArrivalsView({ arrivals }: { arrivals: Arrivals }) {
  const wrongTime = arrivals.early + arrivals.late;
  return <div className={styles.arrivals} aria-label="Where people arrived">
    <span data-ok><strong>Market gate, on time</strong><small>{arrivals.onTime ? "Vendors setting up" : "Nobody yet"}</small></span>
    <span data-bad={wrongTime > 0 || undefined}><strong>Market gate, shut bay</strong><small>{wrongTime ? `${arrivals.early ? "Early" : ""}${arrivals.early && arrivals.late ? " and late" : arrivals.late ? "Late" : ""}: told another time` : "Nobody waiting"}</small></span>
    <span data-bad={arrivals.dock > 0 || !arrivals.crew || undefined}><strong>Dock B</strong><small>{arrivals.dock ? "Vendors among the employees" : arrivals.crew ? "Staff unloading" : "No staff: stock outside"}</small></span>
    <span data-bad={arrivals.unsigned || undefined}><strong>Outbox at 6 p.m.</strong><small>{arrivals.unsigned ? "Sent with no signature" : "Held for Inez, then signed"}</small></span>
  </div>;
}

function RequestCard({ initial, configured, save, onScene, onHoliday, footer }: {
  initial: Card;
  configured: boolean;
  save: (next: Card, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onHoliday: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Card>(pack.id, initial);
  const [ran, setRan] = useState<Card | null>(null);
  const [steps, setSteps] = useState<readonly DayStep<Strip>[] | null>(null);
  const playback = useDayScene(steps, 650, ran ?? draft, "Friday", onScene);
  const briefing = useBriefing("setup", !configured);

  function run() {
    const { result, run: saved } = workDay<Strip>(anyPack, "normal", normalFriday(), (customers, limits) => playCard(draft, customers, limits), oldPlay);
    save(draft, saved);
    setRan(draft);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <ActionPrompt>For each part of the request, pick the line Claude composes from.</ActionPrompt>
      <form className={styles.requestCard} onSubmit={(event) => { event.preventDefault(); run(); }}>
        <p className={styles.cardTitle}>Bulletin request<small>Sent to Claude with the tray each week</small></p>
        {slots.map((slot) => <fieldset key={slot.id} className={styles.slot}>
          <legend><strong>{slot.label}</strong><small>{slot.prompt}</small></legend>
          <div className={styles.options}>
            {slot.options.map((option) => <label key={option.id} data-picked={draft[slot.id] === option.id || undefined}>
              <input type="radio" name={`slot-${slot.id}`} value={option.id} checked={draft[slot.id] === option.id} onChange={() => setDraft((before) => ({ ...before, [slot.id]: option.id }))} />
              <span>{option.line}</span>
            </label>)}
          </div>
        </fieldset>)}
        <div className={styles.actions}>
          <button className="button button-primary" type="submit">Compose a normal Friday <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      </form>
      {footer}
    </>}
    {steps && ran && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal Friday: ${steps.length - wrong.length} of ${steps.length} strips went where they belong.` : `Claude is composing from your card… ${playback.shown} of ${steps.length}`}</p>
      <EditionsView editions={playback.editions} day="Friday" />
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole day</button>}
      {playback.finished && <>
        {playback.arrivals && <ArrivalsView arrivals={playback.arrivals} />}
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={(step.actions[0].item as Strip).id} step={step} card={ran} />)}</ol>}
        <Speaker person={inez} styles={styles} text={wrong.length ? `${wrong.length === 1 ? "One strip" : `${wrong.length} strips`} went the wrong way. Open each to see which line of the card sent it, change the card, and compose again.` : "Every strip went where it belongs. Holiday Monday is when it counts: a new sheet, new forms, an earlier dock, and the outbox at 6 p.m."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the card</button>
            : <button className="button button-primary" type="button" onClick={onHoliday}>Go to Holiday Monday <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the card</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function Holiday({ card, state, save, onScene, onCard, footer, onHeld }: {
  card: Card;
  state: MissionRulesState;
  save: (next: Card, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onCard: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<Strip> | null>(null);
  const [before, setBefore] = useState<DayResult<Strip> | null>(null);
  const playback = useDayScene(result?.steps ?? null, 450, card, "Holiday Monday", onScene);
  const record = useCallback((run: MissionRun) => save(card, run), [save, card]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const held = heldDay(state);
  const limits = pack.day.limits;
  const briefing = useBriefing("bigDay", !held);

  function start() {
    const { result: day, old, run } = workDay<Strip>(anyPack, "big", holidayMonday(), (customers, dayLimits) => playCard(card, customers, dayLimits), oldPlay);
    pending.current = run;
    setBefore(old); setResult(day);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker person={marta} styles={styles} text={pack.day.brief} />
    {held && <p className={styles.note}>Your card held Holiday Monday on {heldOn(held.date)}. Run it again any time you change the card.</p>}
    <ul className={styles.cardSummary} aria-label="Your request card">{slots.map((slot) => <li key={slot.id}><small>{slot.label}</small>{lineOf(card, slot.id)}</li>)}</ul>
    <p className={styles.kicker}>To hold the day</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goalWords(goal)}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Compose and send at 6 p.m. <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onCard}>Check the card first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const stake = done.reduce((sum, step) => sum + step.stake, 0);
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Strips</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Inez’s tray time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={stake > 0 || undefined}><dt>Wrong arrivals or unsigned</dt><dd>{stake}</dd></div>
    </dl>
    <EditionsView editions={playback.editions} day="Holiday Monday" />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={(step.actions[0].item as Strip).id} step={step} card={card} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to 6 p.m.</button>
    </>}
    {playback.finished && <>
      {playback.arrivals && <ArrivalsView arrivals={playback.arrivals} />}
      <Goals goals={result.goals.map((goal) => ({ ...goal, label: goalWords(goal.label) }))} styles={styles} />
      <Speaker person={result.passed ? inez : marta} styles={styles} text={result.passed ? pack.day.held : pack.day.missed} />
      {before && <p className={styles.note}>The old request on the same Monday: {before.stake} wrong arrivals or unsigned news, {before.served - before.correct} strips placed wrong, {before.staffMinutes} min of Inez’s time.</p>}
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={(step.actions[0].item as Strip).id} step={step} card={card} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button>
          : <><button className="button button-primary" type="button" onClick={onCard}>Change the card</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
