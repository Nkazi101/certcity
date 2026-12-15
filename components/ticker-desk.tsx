"use client";

// Washington Avenue Printworks' proof console as a ticker (lib/missions/proof-ticker.ts; the pack is
// lib/missions/packs/proof-stream.ts; the design is research/mission-briefs/proof-stream.md). Claude's reply comes off a
// teleprinter as tape, cut into slices wherever the network likes.
//   The ticker: four kinds of thing reach the console (text on the tape, something other than text, a browser asking for
//     the live proof, a Claude Code edit). Noel or Riley says what is about to happen, the box holds the slice or the
//     situation, and three answers decide it. A cut event comes back piece by piece until it is whole.
//   The decoder (after the second day): five standing settings, one per page, opening on the old console's run.
//   Proof night: a guess, then the night on the decoder beside the old console.
// Layout A on all three stages (components/missions/talk-hand.tsx, plan-layouts.tsx); `?work=panel` keeps the older
// panel. The printshop answers in 3D (lib/scene/ticker-room.ts): tape, tray, preview, rack, gate, screens, rule board.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { arranged } from "../lib/missions/arrange";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { people, proofStream, shortPath, slipFor, visible } from "../lib/missions/packs/proof-stream";
import type { Concept, Route, Slip } from "../lib/missions/packs/proof-stream";
import {
  afterOf, answersOf, blameOf, clues, conceptOf, decoderComplete, decoderToRules, evidenceOf, familyOf, handledOf, harmsOf, hintsFor, hintsOf, kindRules, missOf,
  movesFor, normalRun, oldDecoder, optionLabel, pitchNote, playDecoder, practise, proofNight, questionOf, ruleOf, rules, rulesToDecoder, sayOf, settings, speakerOf,
  tickerScene, watchOf, whyOf,
} from "../lib/missions/proof-ticker";
import type { Decoder, Handled, Place, SettingId, TickerScene } from "../lib/missions/proof-ticker";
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
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSetting } from "./missions/plan-layouts";
import { closestLimit, dayLines, goalLabel, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import styles from "./ticker-desk.module.css";

type Stage = "ticker" | "decoder" | "night";
// A "slice" here is a piece of Claude's stream off the ticker; the glossary's slices are evaluation subgroups.
const tickerSkip = ["slice", "slice-plain", "slice-subgroup"];
const pack = proofStream as unknown as AnyPack;
const setupKey = "certcity.shift.v1.proof-stream-decoder";
const stages = ["ticker", "decoder", "night"] as const;
// The decoder opens after the second day by hand (brief §1): one day hasn't shown every family yet.
const tabs: readonly (readonly [Stage, string, string])[] = [["ticker", "The ticker", "Open"], ["decoder", "The decoder", "After your second day"], ["night", "Proof night", "After you wire it"]];
const { riley, noel } = people;
const reaction = (ticker: TickerScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, ticker });
// Guide v1 code → the December 7, 2026 guide (brief §1): streaming moves from 4.1 to 4.2, the server bridge from 5.2 to
// 2.4, and the rules files stay at 3.1.
const december = { "4.1": "4.2", "5.2": "2.4", "3.1": "3.1" } as const;
// Which browser gets a proof (and that no browser gets our key) is the December guide's 2.2, what crosses the application
// boundary and the session decisions, not 2.4's streaming and error defects.
const decemberByConcept = { visitor: "2.2", "signed-in": "2.2" } as const;
const skillCopy = { december, decemberByConcept, practise, rule: (concept: string) => rules[concept as Concept] };
/** A colleague's proposal answered in their own voice, before the rule or the miss. */
const withPitch = (slip: Slip, route: string, line: string) => { const said = pitchNote(slip, route as Route); return said ? `${said} ${line}` : line; };
const firstName = (name: string) => name === "The CI checkout" ? "CI" : name.split(" ")[0];

function parseDecoder(raw: string | null): Partial<Decoder> {
  try { return raw ? rulesToDecoder(JSON.parse(raw)) : {}; } catch { return {}; }
}
const moveLabel = (slip: Slip, route: string) => movesFor(slip).find((move) => move.route === route)?.label ?? route;

export function TickerDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(pack, setupKey);
  const decoder = useMemo(() => parseDecoder(setup), [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const wired = decoderComplete(decoder);
  const held = heldDay(state);
  const decoderOpen = counted > 1 || wired;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, decoderOpen ? counted : 0, wired, !!held, stages);
  // The setting proof night sent you back to change, so the decoder opens on it.
  const [settingFocus, setSettingFocus] = useState<string | null>(null);
  // Kinds handled by hand this visit, before any record holds them, so the decoder doesn't call them unmet.
  const [handled, setHandled] = useState<ReadonlySet<string>>(new Set());
  const onHandled = useCallback((kinds: readonly string[]) => setHandled((before) => kinds.every((kind) => before.has(kind)) ? before : new Set([...before, ...kinds])), []);
  // Whether the decoder has been saved this visit: one wired on an earlier visit opens on the old console (a replay is
  // decided again), one wired this visit opens as the learner left it.
  const [wiredNow, setWiredNow] = useState(false);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: Decoder, run?: MissionRun) => {
    setWiredNow(true);
    return saveSetup(JSON.stringify(decoderToRules(next)), kindRules(next), run);
  }, [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { ticker: true, decoder: decoderOpen, night: wired };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage,
      onStage: (id) => { setSettingFocus(null); setStage(id as Stage); } };
    return <GlossaryScope track={proofStream.track} skip={tickerSkip}><section className={styles.desk} aria-labelledby="ticker-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${proofStream.building} · ${proofStream.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="ticker-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the proof console" label="Proof console stages" />
      {stage === "ticker" && <TalkTicker shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !wired}
        heldOn={held ? heldOn(held.date) : null} decoderOpen={decoderOpen} stages={nav} onClose={onClose} onNext={() => setStage("decoder")}
        currentGuide={!!currentGuide} onHandled={onHandled} />}
      {/* A decoder wired on an earlier visit reopens on the old console's settings, untagged, so a replay is decided again
          rather than run from the learner's own right answers; opened from proof night (a focus), it keeps the saved ones. */}
      {stage === "decoder" && <TalkDecoder key={settingFocus ?? "all"} initial={wired && !wiredNow && !settingFocus ? oldDecoder : wired ? decoder as Decoder : { ...oldDecoder, ...decoder }} configured={wired}
        save={save} onScene={onScene} onNight={() => { setSettingFocus(null); setStage("night"); }} footer={progress?.(null)}
        stages={nav} shifts={shifts} handled={handled} focus={settingFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "night" && wired && <TalkNight decoder={decoder as Decoder} state={state} save={(run) => save(decoder as Decoder, run)} onScene={onScene}
        onDecoder={(setting) => { setSettingFocus(setting ?? null); setStage("decoder"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts}
        onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={proofStream.track} skip={tickerSkip}><section className={styles.desk} aria-labelledby="ticker-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${proofStream.building} · ${proofStream.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="ticker-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the proof console" label="Proof console stages" />
    {stage === "ticker" && <TickerStage shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !wired} canWire={decoderOpen} onDecoder={() => setStage("decoder")} />}
    {stage === "decoder" && <DecoderStage initial={decoder} configured={wired} save={save} onScene={onScene} onNight={() => setStage("night")} footer={progress?.(null)} />}
    {stage === "night" && wired && <NightStage decoder={decoder as Decoder} held={held?.date ?? null} save={(run) => save(decoder as Decoder, run)} onScene={onScene} onDecoder={() => setStage("decoder")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the ticker -------------------------------------------------------------------------------------
// What this mission keeps of its own (brief §3): the tape is verbatim (⏎ for each newline, ✂ where the network cut), a cut
// event is a two- or three-step encounter with the piece waiting in the tray, and the answers sit in the box (they are
// actions whose results land at places in the room, not places to choose).

const handledOfDone = (done: readonly HandDone<Slip>[]): Handled[] => done.map(({ item, route, correct }) => ({ slip: item, route: route as Route, correct }));
/** The day's harms so far, counted as the day's record counts them (one per move). */
function harmReadings(moves: readonly { slip: Slip; route: Route }[]) {
  const { stake, exposed } = harmsOf(moves);
  return [...(stake ? [{ label: "", value: `${stake} garbled or misfiled`, bad: true }] : []),
    ...(exposed ? [{ label: "", value: `${exposed} shown to a browser not allowed it`, bad: true }] : [])];
}
const signalKinds: readonly Concept[] = ["ping", "stop", "block-stop", "cut-short", "overloaded"];
const textKinds: readonly Concept[] = ["whole-delta", "split-mid", "split-name"];

function TapeReader({ slip }: { slip: Slip }) {
  const [received, setReceived] = useState(false);
  const buffer = (slip.buffer ?? "") + (received ? slip.tape : "");
  return <details className="work-aid">
    <summary>Step through this slice</summary>
    <small>⏎ line break · ✂ network cut</small>
    <button type="button" onClick={() => setReceived(!received)}>{received ? "Rewind" : "Add slice to buffer"}</button>
    <div aria-live="polite">
      <p>Waiting for the decoder</p><pre>{visible(buffer) || "Empty"}</pre>
      <p>{slip.who}’s screen · {slip.sofar || "Blank"}</p>
    </div>
    <small>The screen keeps its last text until you release a complete event.</small>
  </details>;
}

function TalkTicker({ shifts, onRecorded, onScene, progress, first, heldOn: heldDate, decoderOpen, stages, onClose, onNext, currentGuide, onHandled }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; heldOn: string | null; decoderOpen: boolean;
  stages: StageNav; onClose: () => void; onNext: () => void; currentGuide: boolean; onHandled: (kinds: readonly string[]) => void;
}) {
  // The moves so far, as the room last folded them (TalkHand folds the room before it builds the box, so this is current).
  const doneRef = useRef<readonly HandDone<Slip>[]>([]);
  const sceneOut = useCallback((scene: RoomReaction | null) => { onScene(scene); onHandled(doneRef.current.map(({ item }) => conceptOf(item))); }, [onScene, onHandled]);
  // The reply's order is a line in the box until the learner has a day with an ending on it, then a fold (brief §4.2).
  const metSignal = useMemo(() => { const met = metKinds(shifts); return signalKinds.some((kind) => met.has(kind)); }, [shifts]);
  // The ⏎⏎ rule is a line in the box on the first two slices of the learner's first day with text, then lives in the hints.
  const metText = useMemo(() => { const met = metKinds(shifts); return textKinds.some((kind) => met.has(kind)); }, [shifts]);
  const story = useMemo((): HandStory<Slip> => ({
    title: "The ticker",
    open: "Start the ticker",
    intro: "Each slip is one thing reaching the console. Claude's reply comes off the ticker in slices: ⏎ is a line break, ✂ is where the network cut.",
    returning: heldDate ? `Your decoder held proof night on ${heldDate}. More is coming off the ticker; decide each one, or replay any stage from the menu.`
      : "More is coming off the ticker: slices, browsers and Claude Code edits. Read each one: the usual answer isn't always right.",
    unit: { one: "slip", many: "slips" },
    conceptOf: (slip) => conceptOf(slip),
    speaker: (slip) => { const who = speakerOf(slip); return { name: who.name, role: who.role, portrait: who.portrait, line: sayOf(slip) }; },
    box: (slip) => {
      const before = doneRef.current.filter(({ item }) => item.id !== slip.id);
      const fresh = familyOf(slip) === "signal" ? !metSignal && !before.some(({ item }) => familyOf(item) === "signal")
        : familyOf(slip) === "text" && !metText && before.filter(({ item }) => familyOf(item) === "text").length < 2;
      const evidence = evidenceOf(slip, fresh);
      return { kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines: evidence.facts, papersLabel: "More details", papers: evidence.papers,
        body: slip.lane === "tape" ? <TapeReader key={slip.id} slip={slip} /> : undefined };
    },
    question: questionOf,
    answers: (slip) => answersOf(slip).map(({ route, label, detail }) => ({ key: route, route, label, detail })),
    hints: (slip) => hintsOf(slip),
    rightRule: (concept, slip) => slip ? withPitch(slip, proofStream.correctRoute(slip), ruleOf(slip)) : rules[concept as Concept],
    missNote: (slip, _concept, route) => withPitch(slip, route, missOf(slip, route as Route)),
    // A held piece leaves the counter where it was: say so, and say what came of the move.
    resultNote: (slip, route) => route === proofStream.correctRoute(slip) && slip.next && !slip.next.why ? "This slip counts once the event is whole: the rest comes next." : undefined,
    resultExtra: (slip, route) => { const after = afterOf(slip, route as Route); return after ? <p className={styles.after}><Glossed text={after} /></p> : null; },
    why: (_concept, slip) => whyOf(slip),
    clue: (concept) => clues[concept as Concept],
    watch: (slip, route) => watchOf(slip, route as Route),
    nextLabel: "Next off the ticker",
    scene: ({ done, current, reviewing }) => {
      doneRef.current = done;
      return reaction(tickerScene(handledOfDone(done), { current: current?.item ?? null, reviewing }));
    },
    next: decoderOpen ? "Wire the decoder" : undefined,
    skills: skillCopy,
  }), [heldDate, decoderOpen, metSignal, metText]);
  return <TalkHand<Slip> pack={pack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={sceneOut} progress={progress}
    first={first} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

// ---- Layout A, stage 2: the decoder, one setting per page ----------------------------------------------------------------

const settingIds = settings.map(({ id }) => id);
/** One-line names for the night's plan column, where the full setting names wrap. */
const planNames: Record<string, string> = { framing: "The tape", preview: "The preview", ending: "Finished at", bridge: "Live proof to", rule: "Test rule in" };
/** Where the room turns for each page. */
const placeOf: Record<SettingId, Place> = { framing: "tray", preview: "preview", ending: "preview", bridge: "screens", rule: "board" };
/** An example for a page whose kinds haven't been met: that kind as the box shows it by hand. */
const samples: Record<SettingId, readonly Slip[]> = {
  framing: [slipFor("split-mid", 0, { variant: 0, job: 0, part: 1 })],
  preview: [slipFor("ping", 0, { variant: 0, job: 0 })],
  ending: [slipFor("overloaded", 1, { variant: 0, job: 1 }), slipFor("cut-short", 2, { variant: 0, job: 2 }), slipFor("block-stop", 1, { variant: 0, job: 1 })],
  bridge: [slipFor("visitor", 0, { variant: 0, job: 0 })],
  rule: [slipFor("billing", 1, { variant: 1, who: "Noel Park" }), slipFor("proof-test", 1, { variant: 1, who: "Ada Lin" })],
};
const sampleOf = (slip: Slip) => {
  const evidence = evidenceOf(slip, false);
  return { kind: evidence.kind, headline: evidence.headline, raw: evidence.raw, lines: evidence.facts, papers: [], concept: slip.kind };
};
/** A run's numbers: right out of all, and the harms, counted as the night counts them. */
const runLines = (steps: readonly DayStep<Slip>[]) => harmReadings(handledOf(steps).map(({ slip, route }) => ({ slip, route })));

function TalkDecoder({ initial, configured, save, onScene, onNight, footer, stages, shifts, handled, focus, onClose, currentGuide }: {
  initial: Decoder; configured: boolean;
  save: (decoder: Decoder, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onNight: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; handled: ReadonlySet<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const met = useMemo(() => metKinds(shifts, handled), [shifts, handled]);
  const [draft, setDraft] = useSetupDraft<Decoder>(pack.id, initial);
  const [ran, setRan] = useState<{ decoder: Decoder; result: DayResult<Slip> } | null>(null);
  const [viewing, setViewing] = useState<SettingId | null>(null);
  // The old console on a normal proof, shown once before the first page on a first visit.
  const oldRun = useMemo(() => playDecoder(oldDecoder, normalRun()), []);
  const [opening, setOpening] = useState(false);
  const playback = usePlayback(ran?.result.steps ?? null, 650);
  const scene = useMemo(() => ran ? tickerScene(handledOf(playback.done))
    : opening ? tickerScene(handledOf(oldRun.steps))
    : { ...tickerScene([]), focus: viewing ? placeOf[viewing] : "tape" as Place },
  [ran, playback.done, opening, oldRun, viewing]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(pack, skillCopy, currentGuide), [currentGuide]);
  const onView = useCallback((setting: string) => { setOpening(false); setViewing(setting as SettingId); }, []);
  function run() {
    if (!decoderComplete(draft)) return;
    const wired = draft;
    const { result, run: savedRun } = workDay<Slip>(pack, "normal", normalRun(), (customers, limits) => playDecoder(wired, customers, limits),
      (customers, limits) => playDecoder(oldDecoder, customers, limits));
    save(wired, savedRun);
    setRan({ decoder: wired, result });
  }
  const planSettings: PlanSetting[] = settings.map((setting) => {
    const seen = setting.kinds.some((kind) => met.has(kind));
    return {
      id: setting.id, name: setting.label, room: setting.room, line: setting.line, question: setting.question,
      // A page's hint looks back at the day by hand; for kinds not met yet it gives the rule instead.
      hints: [seen ? setting.hint : hintsFor(setting.kinds[0])[1]],
      skill: { code: kit.objectiveOf(setting.kinds[0]), name: kit.tag(setting.kinds[0]).name },
      options: setting.options.map(({ id, label, detail, code }) => ({ id, label, detail, code })),
      picked: draft[setting.id] ?? "", today: oldDecoder[setting.id],
      sample: samples[setting.id].map(sampleOf), kinds: setting.kinds,
    };
  });
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const oldWrong = oldRun.served - oldRun.correct;
  // The page on "When a proof is finished" is Riley's: she files the proofs (brief §5).
  const speaker = viewing && settings.find(({ id }) => id === viewing)?.person === "riley" ? riley : noel;
  return <>
    {briefing.open && <MissionBriefing pack={pack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The decoder" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={onView} met={met}
      job={pack.guide?.setup ? { goal: pack.guide.setup.goal, steps: pack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: speaker.name, role: speaker.role, portrait: speaker.portrait }}
      words={{ run: "Run a normal proof on your settings", rerun: "Run it again", next: "Go to proof night", skip: "Show the whole run",
        today: "Today's setup", room: "In the room", change: "Change this setting", old: "Run a normal proof on the old console", begin: "Open the decoder" }}
      opening={configured ? undefined : {
        before: "This is the console today: it reads each slice the moment it arrives, shows whatever each event carries, files a proof when the connection closes, and sends every browser the stream. Run a normal proof on it.",
        say: `On a normal proof the old console sent ${oldWrong} of ${oldRun.served} slips the wrong way.`,
        lines: [{ label: "", value: `${oldRun.correct} of ${oldRun.served} right` }, ...runLines(oldRun.steps)],
        issues: groupIssues(oldRun.steps, settingIds, (step) => blameOf(step, oldDecoder)),
        onRun: () => setOpening(true),
      }}
      settings={planSettings}
      onPick={(id, option) => setDraft((before) => ({ ...before, [id]: option }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: runLines(playback.done),
        say: !playback.finished ? "The console is running a normal proof on your settings. Watch the tape, the preview and the screens."
          : wrong.length ? `A normal proof: ${ran.result.correct} of ${ran.result.served} slips went the right way. Each one that went wrong names the setting to change.`
          : "Every slip went the right way. Proof night is when it counts: six proofs at once, two overloads, and browsers that shouldn't see them." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, settingIds, (step) => blameOf(step, ran.decoder)) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onNight} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: proof night --------------------------------------------------------------------------------------

const staff = "Riley's time";
// What each move costs on proof night, said before the guess so it can be reasoned out (the pack's own numbers).
const rerunMinutes = proofStream.day.routeMinutes?.provisional ?? 0;
const rerunCents = proofStream.day.routeCents?.provisional ?? 0;
const slipCents = proofStream.day.personCents ?? 0;
const nightSlips = proofNight().length;
const nightReruns = proofNight().filter(({ item }) => proofStream.correctRoute(item) === "provisional").length;
const nightOutlook = `Tonight: ${nightSlips} slips, and the two overloads and the reply out of room need ${nightReruns} reruns if the console catches them.`;
const dayWords: DayWords = { who: "Riley", period: "for the night", budget: "The night's spend" };

function TalkNight({ decoder, state, save, onScene, onDecoder, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  decoder: Decoder; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onDecoder: (setting?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [night, setNight] = useState<{ result: DayResult<Slip>; old: DayResult<Slip> } | null>(null);
  const playback = usePlayback(night?.result.steps ?? null, 450);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const scene = useMemo(() => night ? tickerScene(handledOf(playback.done)) : { ...tickerScene([]), focus: "tape" as Place }, [night, playback.done]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(pack, skillCopy, currentGuide), [currentGuide]);
  const limits = proofStream.day.limits;
  function start() {
    const { result, old, run } = workDay<Slip>(pack, "big", proofNight(), (customers, dayLimits) => playDecoder(decoder, customers, dayLimits),
      (customers, dayLimits) => playDecoder(oldDecoder, customers, dayLimits));
    pending.current = run;
    setNight({ result, old });
  }
  const exposedOf = (steps: readonly DayStep<Slip>[]) => steps.reduce((sum, step) => sum + step.exposed, 0);
  const nightLines = (steps: readonly DayStep<Slip>[]) => [...dayLines(steps, limits, staff, "garbled or misfiled", dayWords),
    ...(exposedOf(steps) ? [{ label: "", value: `${exposedOf(steps)} shown to a browser not allowed it`, bad: true }] : [])];
  const latest = playback.done.at(-1);
  const finished = night && playback.finished ? (() => {
    const { result, old } = night;
    const closest = closestLimit(result, limits, staff, [], dayWords);
    const oldWrong = old.served - old.correct;
    const mine = result.stake + result.exposed;
    return {
      passed: result.passed,
      headline: old.stake + old.exposed > 0 && mine === 0
        ? <>Tonight the old console garbled or misfiled {old.stake} {old.stake === 1 ? "slip" : "slips"} and sent {old.exposed} {old.exposed === 1 ? "proof" : "proofs"} to browsers that weren&apos;t allowed them. Yours: none.</>
        : result.passed ? <>Your console held proof night.</>
        : <>{mine} {mine === 1 ? "slip" : "slips"} went wrong tonight. Each one names the setting that sent it there.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} right` }, ...nightLines(result.steps)],
      old: `On the same night the old console sent ${oldWrong} of ${old.served} slips the wrong way and used ${old.staffMinutes} minutes of Riley's time (the limit is ${limits.staffMinutes}).`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals.map((goal) => ({ ...goal, label: goalLabel(goal.label, dayWords) })),
      issues: groupIssues(result.steps, settingIds, (step) => blameOf(step, decoder)),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={pack} stage="bigDay" started={!!night} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Proof night" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={pack.guide?.bigDay ? { goal: pack.guide.bigDay.goal, steps: pack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(settings.map(({ id, label }) => [id, label]))}
      words={{ running: "Nobody decides slice by slice tonight. Six proofs are streaming on your settings.", skip: "Skip to the end of the night", again: "Run the night again",
        goals: "To hold the night", plan: "Your decoder", parts: "settings", change: "Change the decoder",
        guess: "Before the night runs: which limit will your console come closest to?", guessNote: "A guess, not a score. Picking one starts the night." }}
      person={finished ? { name: riley.name, role: riley.role, portrait: riley.portrait, line: finished.passed ? proofStream.day.held : proofStream.day.missed }
        : { name: riley.name, role: riley.role, portrait: riley.portrait, line: night ? proofStream.day.brief : "Six proofs tonight, all on your settings. Here's the bar, and what each move costs." }}
      before={night ? null : {
        goals: goalLabels(pack).map((label) => goalLabel(label, dayWords)),
        plan: settings.map(({ id, label }) => ({ name: planNames[id] ?? label, value: optionLabel(id, decoder[id]) })),
        note: `${nightOutlook} ${held ? `Your decoder held proof night on ${heldOn(held.date)}. Run it again any time you change it.` : ""}`.trim(),
        guesses: limitGuesses(limits, staff, [], dayWords).map((guess) => ({ ...guess, detail: `${guess.detail}. ${guess.id === "staff" ? `Each rerun takes ${rerunMinutes} minutes.` : `${slipCents}¢ a slip, ${rerunCents}¢ more a rerun.`}` })),
        onGuess: (id) => { setGuess(id); start(); } }}
      running={night && !playback.finished ? { lines: nightLines(playback.done), shown: playback.shown, total: night.result.served,
        latest: latest ? `${firstName(latest.customer.name)}: ${latest.actions.at(-1)!.text}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setNight(null); setGuess(null); }} onPlan={onDecoder} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel) ---------------------------------------------------------------------------------------

/** Hands a scene to the room once per change. */
function useRoom(onScene: MissionDeskProps["onScene"], handled: readonly Handled[]) {
  const scene = useMemo(() => tickerScene(handled), [handled]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  return scene;
}

function TapeStrip({ slip }: { slip: Slip }) {
  return <p className={styles.tape} aria-label="The slice on the tape">
    {slip.buffer && <span className={styles.buffered} title="Already in the buffer">{visible(slip.buffer)}</span>}
    <span>{visible(slip.tape)}</span>
    <span className={styles.cut} aria-label="where the network cut it">✂</span>
  </p>;
}

function SlipCard({ slip }: { slip: Slip }) {
  const card = proofStream.card(slip);
  const papers = proofStream.context?.({ items: [slip] } as never) ?? [];
  return <article className={styles.card} data-lane={slip.lane}>
    <p className={styles.cardHead}>{card.heading}</p>
    {slip.lane === "tape" ? <TapeStrip slip={slip} /> : <p className={styles.situation}>{slip.tape}</p>}
    <dl className={styles.facts}>{card.lines?.filter(([field]) => field !== "slice" && field !== "buffer").map(([field, value]) =>
      <div key={field}><dt><TermLabel text={field} /></dt><dd>{value}</dd></div>)}</dl>
    {papers.map((paper) => <p key={paper.title} className={styles.paper}><strong>{paper.title}</strong> <Glossed text={paper.text} /></p>)}
  </article>;
}

function StepLine({ step }: { step: DayStep<Slip> }) {
  const wrong = step.actions.find(({ correct }) => !correct);
  const shown = wrong ?? step.actions.at(-1)!;
  const slip = shown.item as Slip;
  const note = wrong ? proofStream.content.conceptNotes[slip.kind] : null;
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>{moveLabel(slip, shown.route)}</span>
    <p><Glossed text={shown.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{proofStream.people.why(slip.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

/** The question for the slip in front of you, naming whose proof, screen or file it is (never the move). */
function promptFor(slip: Slip) {
  switch (slip.lane) {
    case "tape": return `${slip.buffer ? "More of" : "A slice of"} ${slip.who.split(" ")[0]}'s ${slip.job} proof came off the ticker. What happens to this slice?`;
    case "socket": return `A screen on /proof/live asks for the ${slip.job} proof. What does the bridge do with it?`;
    case "file": return `Claude Code is about to edit ${shortPath(slip.path)} in ${slip.who === "The CI checkout" ? "the CI checkout" : `${slip.who}'s session`}. Will Claude have the proof-test rule for this edit?`;
  }
}

function TickerStage({ shifts, onRecorded, onScene, progress, first, canWire, onDecoder }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: MissionDeskProps["onScene"];
  progress?: MissionDeskProps["progress"];
  first: boolean;
  canWire: boolean;
  onDecoder: () => void;
}) {
  const hand = useHandDay<Slip>(pack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [ticket, setTicket] = useState(0);
  const [slip, setSlip] = useState<Slip | null>(null);
  const [handled, setHandled] = useState<readonly Handled[]>([]);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string; who?: string; next: Slip | null } | null>(null);
  const [tally, setTally] = useState({ stake: 0, exposed: 0 });
  useRoom(onScene, handled);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && hand.available);

  function start(practice: boolean) {
    const plan = hand.start(practice);
    setTicket(0); setSlip(plan.tickets[0]?.items[0] ?? null); setHandled([]); setOutcome(null); setTally({ stake: 0, exposed: 0 });
    setPhase("work");
  }
  function decide(route: Route) {
    if (!slip) return;
    const result = hand.decide(ticket, slip, route);
    const note = result.correct ? null : proofStream.content.conceptNotes[slip.kind];
    setHandled((current) => [...current, { slip, route, correct: result.correct }]);
    setTally((current) => ({ stake: current.stake + Number(!!result.stake), exposed: current.exposed + Number(!!result.exposed) }));
    setOutcome({ correct: result.correct, text: result.text, note: note?.note, who: note ? proofStream.people.why(slip.kind).name.split(" ")[0] : undefined, next: result.correct ? result.follow ?? null : null });
  }
  function next() {
    if (!hand.plan || !outcome) return;
    if (outcome.next) { setSlip(outcome.next); setOutcome(null); return; }
    const following = ticket + 1;
    setOutcome(null);
    if (following < hand.plan.tickets.length) { setTicket(following); setSlip(hand.plan.tickets[following].items[0]); return; }
    hand.finish();
    setSlip(null);
    setPhase("done");
  }

  const plan = hand.plan;
  const person = plan && phase === "work" ? plan.tickets[ticket] : null;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={pack} stage="hand" started={phase !== "brief"} onStart={() => start(!hand.available)} onClose={briefing.hide} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker person={proofStream.people.brief} styles={styles} text={hand.available ? "Proofs are streaming. Each slice comes off the ticker, and you decide what happens to it." : practiceDayLine("That's today's proofs through the console.")} />
      <div className={styles.actions}>
        {hand.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Start the ticker <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase === "work" && plan && slip && person && <>
      <StageGuideCard guide={pack.guide?.hand} onBriefing={briefing.show} expanded={first} />
      {ticket === 0 && !outcome && plan.introduces.map((concept) => proofStream.copy.unlock[concept as keyof typeof proofStream.copy.unlock]).filter(Boolean).map((line) =>
        <p key={line} className={styles.note}>{line}</p>)}
      <p className={styles.counter}><span>Slip {ticket + 1} of {plan.tickets.length}</span><span>{person.customer}</span></p>
      <p className={styles.said}>{person.line}</p>
      <SlipCard slip={slip} />
      {!outcome && <ActionPrompt>{promptFor(slip)}</ActionPrompt>}
      {!outcome && <div className={styles.moves} role="group" aria-label={proofStream.copy.routesLabel}>
        {movesFor(slip).map((move) => <button key={move.route} type="button" className={styles.move} data-route={move.route} onClick={() => decide(move.route)}>
          <strong>{move.label}</strong><small>{move.detail}</small>
        </button>)}
      </div>}
      {outcome && <>
        <p className={styles.outcome} data-correct={outcome.correct} aria-live="polite">{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
          <span><Glossed text={outcome.text} />{outcome.note && <><br /><em>{outcome.who}: <Glossed text={outcome.note} /></em></>}</span></p>
        <div className={styles.actions}>
          <button className="button button-primary" type="button" onClick={next}>{outcome.next ? "The rest of the event arrives" : ticket + 1 < plan.tickets.length ? "Next off the ticker" : "Finish today"} <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      </>}
    </>}

    {phase === "done" && plan && hand.record && hand.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Slips handled right</dt><dd>{hand.record.correct}/{hand.record.served}</dd></div>
        <div><dt>Proofs garbled or wrongly filed</dt><dd>{tally.stake}</dd></div>
        <div><dt>Leaks to visitors</dt><dd>{tally.exposed}</dd></div>
      </dl>
      <Speaker person={proofStream.people.summary} styles={styles} text={hand.record.callbackMinutes ? proofStream.copy.closingSome(hand.record.callbackMinutes) : proofStream.copy.closingClean} />
      {progress?.(<ExamOffer pack={pack} plan={plan} shifts={hand.saved} record={hand.record} onDone={hand.afterQuestions} noun="today's slips" />)}
      <div className={styles.actions}>
        {canWire && <button className="button button-primary" type="button" onClick={onDecoder}>Wire the decoder <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { hand.reset(); setHandled([]); setPhase("brief"); }}>{proofStream.copy.back}</button>
      </div>
    </div>}
  </div>;
}

function Settings({ draft, onChange, compareOld }: { draft: Partial<Decoder>; onChange?: (id: SettingId, value: string) => void; compareOld?: boolean }) {
  if (!onChange) return <table className={styles.compare}>
    <thead><tr><th scope="col">Setting</th><th scope="col">Your decoder</th>{compareOld && <th scope="col">The old console</th>}</tr></thead>
    <tbody>{settings.map(({ id, label, options }) => <tr key={id}>
      <th scope="row">{label}</th>
      <td>{options.find((option) => option.id === draft[id])?.label ?? "Not set"}</td>
      {compareOld && <td>{options.find((option) => option.id === oldDecoder[id])?.label}</td>}
    </tr>)}</tbody>
  </table>;
  return <div className={styles.settings}>{settings.map(({ id, label, detail, options }) => <fieldset key={id} className={styles.setting}>
    <legend><strong>{label}</strong><small>{detail}</small></legend>
    <div className={styles.options}>{arranged(id, options, (option) => option.id).map((option) => <label key={option.id} data-picked={draft[id] === option.id || undefined}>
      <input type="radio" name={`decoder-${id}`} value={option.id} checked={draft[id] === option.id} onChange={() => onChange(id, option.id)} />
      <span><strong>{option.label}</strong><small>{option.detail}</small></span>
    </label>)}</div>
  </fieldset>)}</div>;
}

function DecoderStage({ initial, configured, save, onScene, onNight, footer }: {
  initial: Partial<Decoder>;
  configured: boolean;
  save: (next: Decoder, run?: MissionRun) => void;
  onScene: MissionDeskProps["onScene"];
  onNight: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Partial<Decoder>>(pack.id, initial);
  const [steps, setSteps] = useState<readonly DayStep<Slip>[] | null>(null);
  const playback = usePlayback(steps, 700);
  const handled = useMemo(() => handledOf(playback.done), [playback.done]);
  useRoom(onScene, handled);
  const briefing = useBriefing("setup", !configured);

  function run() {
    if (!decoderComplete(draft)) return;
    const wired = draft;
    const { result, run: saved } = workDay<Slip>(pack, "normal", normalRun(), (customers, limits) => playDecoder(wired, customers, limits),
      (customers, limits) => playDecoder(oldDecoder, customers, limits));
    save(wired, saved);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={pack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={pack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <ActionPrompt>For each setting, pick how the console behaves on proof night.</ActionPrompt>
      <Settings draft={draft} onChange={(id, value) => setDraft({ ...draft, [id]: value })} />
      <div className={styles.actions}>
        <button className="button button-primary" type="button" disabled={!decoderComplete(draft)} onClick={run}>Run a normal proof <ArrowRight size={16} aria-hidden="true" /></button>
        {!decoderComplete(draft) && <p className={styles.muted}>Pick one option for each setting.</p>}
      </div>
      {footer}
    </>}
    {steps && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal proof run: ${steps.length - wrong.length} of ${steps.length} slips went the right way.` : `The ticker is running on your decoder… ${playback.shown} of ${steps.length}`}</p>
      {!playback.finished && <>
        <ol className={styles.steps}>{playback.done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
        <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole run</button>
      </>}
      {playback.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>}
        <Speaker person={proofStream.people.setup} styles={styles} text={wrong.length ? `${wrong.length === 1 ? "One slip" : `${wrong.length} slips`} went the wrong way. Open each to see why, change the setting that sent it there, and run it again.` : "Every slip went the right way. Proof night is when it counts: six proofs at once, a jittery network, visitors, and an overloaded provider."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the decoder</button>
            : <><button className="button button-primary" type="button" onClick={onNight}>Go to proof night <ArrowRight size={16} aria-hidden="true" /></button>
              <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the decoder</button></>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function NightStage({ decoder, held, save, onScene, onDecoder, footer, onHeld }: {
  decoder: Decoder;
  held: string | null;
  save: (run: MissionRun) => void;
  onScene: MissionDeskProps["onScene"];
  onDecoder: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<Slip> | null>(null);
  const [before, setBefore] = useState<DayResult<Slip> | null>(null);
  const playback = usePlayback(result?.steps ?? null, 450);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const handled = useMemo(() => handledOf(playback.done), [playback.done]);
  useRoom(onScene, handled);
  const limits = proofStream.day.limits;
  const briefing = useBriefing("bigDay", !held);

  function start() {
    const { result: day, old, run } = workDay<Slip>(pack, "big", proofNight(), (customers, dayLimits) => playDecoder(decoder, customers, dayLimits),
      (customers, dayLimits) => playDecoder(oldDecoder, customers, dayLimits));
    pending.current = run;
    setBefore(old); setResult(day);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={pack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={pack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker person={proofStream.people.bigDay} styles={styles} text={`${proofStream.day.brief} The console runs on your decoder.`} />
    {held && <p className={styles.note}>Your decoder held proof night on {heldOn(held)}. Run it again any time you change it.</p>}
    <Settings draft={decoder} compareOld />
    <p className={styles.kicker}>To hold the night</p>
    <ul className={styles.goals}>{goalLabels(pack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Start proof night <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onDecoder}>Check the decoder first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const sum = (pick: (step: DayStep<Slip>) => number) => done.reduce((total, step) => total + pick(step), 0);
  const staffMinutes = sum((step) => step.staffMinutes), spend = sum((step) => step.spendCents), garbled = sum((step) => step.stake), leaks = sum((step) => step.exposed);
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Slips</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staffMinutes > limits.staffMinutes || undefined}><dt>Riley's time</dt><dd>{staffMinutes} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={garbled + leaks > 0 || undefined}><dt>Garbled · leaked</dt><dd>{garbled} · {leaks}</dd></div>
    </dl>
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to the end of the night</button>
    </>}
    {playback.finished && <>
      <div className={styles.versus}>
        <section><p className={styles.kicker}>Your decoder</p><Goals goals={result.goals} styles={styles} /></section>
        {before && <section data-old><p className={styles.kicker}>{proofStream.day.replacedName}, same night</p><Goals goals={before.goals} styles={styles} />
          <p className={styles.muted}>{before.stake} garbled or misfiled, {before.exposed} leaks, {before.served - before.correct} slips gone wrong.</p></section>}
      </div>
      <Speaker person={proofStream.people.bigDay} styles={styles} text={result.passed ? proofStream.day.held : proofStream.day.missed} />
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <div className={styles.actions}>
        {!result.passed && <button className="button button-primary" type="button" onClick={onDecoder}>Change the decoder</button>}
        <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the night again</button>
      </div>
      {footer}
    </>}
  </div>;
}
