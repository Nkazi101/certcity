"use client";

// Washington Avenue Printworks as two crews and one shelf (lib/missions/file-shelf.ts), not a line of people.
//   The proofing floor: something is about to go wrong; a person on the floor says what, the box shows the one file
//     that matters, and you pick where the fix lives from three answers about that card. The room marks where each
//     answer lives; after the move the lamps show where it reached and the sheet comes off the press.
//   The shop's files: five pages, one per place on the shelf, each with the choices that live in that file; the lamps
//     glow at half strength for the draft. Then a normal evening plays on them.
//   Election week: a guess about the old setup, Riley walks out, and the evening crew runs 30 jobs on the shared code
//     alone, beside the old setup on the same night.
// The floor answers in 3D (lib/scene/shelf-room.ts). `?work=panel` keeps the older panel (Floor / Stock / Election).
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, Moon, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels, rulesComplete, runDay } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep, Rules } from "../lib/missions/kit";
import { printworks as pack } from "../lib/missions/packs/printworks";
import type { Concept, Need, Route } from "../lib/missions/packs/printworks";
import {
  answerLabel, answersComplete, arrangedAnswers, clues, compartmentFor, compartments, electionWeek, evidenceOf, groups, hintsOf, homeRules, kioskOf,
  loadsAtNight, missNoteOf, normalEvening, oldAnswers, pageOf, pages, placeOf, places, playShelf, practise, questionOf, reachOf, reachWords, readAnswers,
  reprintsByGroup, rowOf, ruleOf, sheetForStep, sheetOf, shortLabel, skillRuleOf, stationOf, stations,
} from "../lib/missions/file-shelf";
import type { Answers, PageId, Sheet, ShelfPlace } from "../lib/missions/file-shelf";
import { heldDay, tallyOf } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts, localDate, nextShiftNumber, planShift, proofFor, recordShift, shiftAvailableToday } from "../lib/shifts/engine";
import type { Decision, ProofQuestion, ShiftContent, ShiftPlan, ShiftState } from "../lib/shifts/engine";
import { readShiftState, saveShiftState } from "../lib/shifts/storage";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { shelfPoint, shelfSide } from "../lib/scene/shelf-room";
import type { ShelfCrew, ShelfScene } from "../lib/scene/shelf-room";
import { GlossaryScope, Glossed } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { MissionHeader, Speaker as KitSpeaker, heldOn, useBigDayRecord, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandStory } from "./missions/talk-hand";
import { Choices, Fields, TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSample } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import { dayLines, groupIssues, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import { renderCode } from "./shift-panel";
import styles from "./file-shelf-desk.module.css";

type Stage = "floor" | "shelf" | "election";
const stageIds = ["floor", "shelf", "election"] as const;
const content = pack.content as unknown as ShiftContent<string, Need>;
const anyPack = pack as unknown as AnyPack;
/** Stage 2's answers, saved whole (the mission's rules keep only the seven homes, lib/missions/file-shelf.ts homeRules). */
const setupKey = "certcity.shift.v1.printworks-files";
const tabs: readonly (readonly [Stage, string, string])[] = [["floor", "The proofing floor", "Open"], ["shelf", "The shop's files", "After your first day"], ["election", "Election week", "After you write the files"]];
const reaction = (shelf: ShelfScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, shelf });
const ciKinds: readonly Concept[] = ["drift", "hung", "self-review"];
/** Who acts each kind out in the room (the card's speaker). */
const crewOf: Record<Concept, ShelfCrew> = {
  convention: "dana", release: "dana", "auto-release": "dana", preference: "riley", paper: "lee", "new-suite": "lee", drift: "noel", hung: "noel", "self-review": "noel",
};
const people = { riley: { name: "Riley James", role: "Print shop owner", portrait: "riley" }, dana: { name: "Dana", role: "Evening shift lead" },
  lee: { name: "Lee Morgan", role: "Prepress operator" }, noel: { name: "Noel Park", role: "Build engineer" } } as const;
/** How many fixes sit in each place, for the shelf's face. */
const filedOf = (routes: readonly string[]) => routes.reduce<Record<string, number>>((counts, route) => ({ ...counts, [placeOf(route)]: (counts[placeOf(route)] ?? 0) + 1 }), {});
const skillCopy = { practise, rule: (concept: string) => skillRuleOf(concept as Concept) };

export function FileShelfDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page election week sent you back to change, so the files open on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  const { state, save, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, setupKey);
  const draft = useMemo(() => readAnswers(setup, state?.rules as Record<string, string> | undefined), [setup, state]);
  const written = answersComplete(draft) && (!!setup || rulesComplete(anyPack, state?.rules));
  const counted = shifts ? completedShifts(shifts).length : 0;
  const held = heldDay(state);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, written, !!held, stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  const saveAnswers = useCallback((answers: Answers, run?: MissionRun) => saveSetup(JSON.stringify(answers), homeRules(answers), run), [saveSetup]);
  // Kinds missed on a floor day played since the files last ran: their lines open blank, to be decided again.
  const recheck = useMemo(() => {
    const day = shifts?.shifts.at(-1);
    const ran = state?.attempts.filter(({ day: kind }) => kind === "normal").at(-1)?.date ?? "";
    return day && day.date > ran ? day.missed as readonly Concept[] : [];
  }, [shifts, state]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { floor: true, shelf: counted > 0 || written, election: written };
  // Layout A on all three stages; on the floor the answer's place is marked in the room. `?work=panel` keeps the old panel.
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="shelf-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="shelf-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the shop's shelf" label="Printworks stages" />
      {stage === "floor" && <TalkHand<Need> pack={anyPack} story={floorStory} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
        first={!counted && !written} stages={nav} onClose={onClose} onNext={() => setStage("shelf")} currentGuide={currentGuide} />}
      {stage === "shelf" && <TalkShelf initial={draft ?? {}} recheck={recheck} configured={written} save={saveAnswers} onScene={onScene} onElection={() => setStage("election")}
        footer={progress?.(null)} stages={nav} shifts={shifts} focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "election" && written && draft && answersComplete(draft) && <TalkElection answers={draft} heldOnDate={held?.date ?? null} save={(run) => saveAnswers(draft, run)} onScene={onScene}
        onFiles={(page) => { setPageFocus(page ?? null); setStage("shelf"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="shelf-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="shelf-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the shop's shelf" label="Printworks stages" />
    {stage === "floor" && <Floor shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !written} onShelf={() => setStage("shelf")} />}
    {stage === "shelf" && <Stock state={state} save={(rules, run) => saveSetup(JSON.stringify(rules), rules as Record<string, string>, run)} onScene={onScene} onElection={() => setStage("election")} footer={progress?.(null)} />}
    {stage === "election" && written && draft && answersComplete(draft) && <Election state={state} answers={draft} save={save} onScene={onScene} onShelf={() => setStage("shelf")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A: the same three stages in the conversation box, with the shelf in the room marking where each answer lives -
// What this mission keeps of its own (research/mission-map.md): the answer is a place, and the place decides where it
// reaches. Scope shows up as light: the lamps say where the fix reached once it's filed, never before.

/** The person on the floor says what is about to happen, in their own words (the pack's line for this card). */
const speakerOf = (need: Need) => { const who = people[crewOf[need.kind]]; return { ...who, line: need.line }; };

/** The one thing in the box (lib/missions/file-shelf.ts evidenceOf), with "More details" folded under it. */
function Checkout({ name, route }: { name: string; route: string }) {
  return <dl data-copy aria-label="Clean checkout">{["Riley","Dana","Automated review"].map((who,i) => <div key={who}>
    <dt>{who}</dt><dd>{route === "project" || i === 0 ? <code>{name}</code> : "No shared naming rule"}</dd>
  </div>)}</dl>;
}

const boxOf = (need: Need) => {
  const { kind, headline, lines, raw, more } = evidenceOf(need);
  const papers = [...(more.length ? [{ title: "On the floor", text: more.join(" ") }] : []),
    ...(pack.context?.({ items: [need] } as never) ?? []).map(({ title, text }) => ({ title, text }))];
  return { kind, headline, lines, raw, papers, papersLabel: "More details",
 };
};

const choicesOf = (need: Need) => arrangedAnswers(need).map(({ route, label, detail }) => {
  const place = placeOf(route) as ShelfPlace;
  return { key: route, label, detail, place: { name: places[place].name, at: shelfPoint(place), side: shelfSide(place), lift: shelfSide(place) === "up" ? 30 : 26 } };
});

/** The room, folded from the moves so far: what's filed where, the latest fix's reach once it is filed, the sheet. */
function floorScene(done: readonly { item: Need; route: string }[], current: Need | null, reviewing: boolean, base: number): ShelfScene {
  const last = done.at(-1) ?? null;
  const outcomes = done.map(({ item, route }) => pack.consequence(item, route as Route));
  const lastOutcome = outcomes.at(-1);
  const facing = reviewing ? last?.item ?? null : current;
  return {
    filed: filedOf(done.map(({ route }) => route)),
    latest: last ? placeOf(last.route) : null,
    lit: reviewing && last ? reachOf(last.route) : [],
    preview: null,
    sheet: last && lastOutcome ? { id: base + done.length, station: stationOf(last.item), kind: sheetOf(lastOutcome) } : null,
    reprints: outcomes.filter(({ stake }) => stake).length,
    night: false,
    kiosk: facing ? kioskOf(facing, reviewing && last ? last.route : null) : null,
    current: current && !reviewing ? { station: stationOf(current), speaker: crewOf[current.kind] } : null,
    focus: reviewing && last ? (ciKinds.includes(last.item.kind) ? "kiosk" : stationOf(last.item)) : current ? (ciKinds.includes(current.kind) ? "ci-card" : "card") : "card",
  };
}

const floorStory: HandStory<Need> = {
  title: "The proofing floor",
  // The seven shelf locations are only a subset of the valid moves here.
  replayRoute: (item, route) => choicesOf(item).some(choice => choice.key === route),
  open: "Open the proofing floor",
  returning: "More cards from the floor. Each fix needs a home.",
  intro: "Something's about to go wrong. Pick where the fix lives.",
  unit: { one: "card", many: "cards" },
  conceptOf: (need) => need.kind,
  speaker: speakerOf,
  box: boxOf,
  question: questionOf,
  inRoom: true,
  // Three answers about this card in the box; the room marks the place each one lives (lit while it's under the pointer).
  custom: ({ item, pick }) => { const choices = choicesOf(item); return <RoomChoices preview={route => item.good && item.kind === "convention" && <Checkout name={item.good} route={route} />} key={item.id} name={questionOf(item)} choices={choices}
    onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />; },
  hints: hintsOf,
  rightRule: (concept, item) => ruleOf(concept as Concept, item),
  missNote: (item, _concept, route) => missNoteOf(item, route),
  clue: (concept) => clues[concept as Concept],
  // Scope cards say where the fix reached (the lamps); CI cards say what the kiosk's screen now shows, in words too.
  resultNote: (item, route) => { const kiosk = ciKinds.includes(item.kind) ? kioskOf(item, route) : null; return kiosk ? `Kiosk: ${kiosk.status}.` : reachWords(route); },
  watch: (item) => ciKinds.includes(item.kind) ? "Watch the CI kiosk's screen, beside Noel: green or red." : "Watch the lamps: they show where it reached.",
  readings: (done) => {
    const reprints = done.filter(({ item, route }) => pack.consequence(item, route as Route).stake).length;
    return reprints ? [{ label: "", value: `${reprints} reprinted`, bad: true }] : [];
  },
  scene: ({ done, current, reviewing, base }) => reaction(floorScene(done, current?.item ?? null, reviewing, base)),
  next: "Write the shop's files",
  skills: skillCopy,
};

/** The CI page's command line, composed from its two choices (never with --bare: the job loads the shop's CLAUDE.md). */
function commandOf(draft: Partial<Record<Concept, Route>>): string {
  const start = draft.hung === "print" ? "claude -p --tools \"Read,Grep,Glob\"" : draft.hung === "allowlist" ? "claude -p --allowedTools \"Read,Grep,Glob\"" : "claude";
  const who = draft["self-review"] === "fresh" ? "\"Review against docs/order-contract.md, both files\""
    : draft["self-review"] === "strict" ? "--resume \"$AUTHOR_SESSION\" \"Review as a strict critic\""
    : draft["self-review"] === "twice" ? "--resume \"$AUTHOR_SESSION\" \"Review your changes\"   # run twice"
    : "--resume \"$AUTHOR_SESSION\" \"Review your changes\"";
  return `${start} ${who}`;
}
/** A kind's card as an example on its page, for a kind the learner hasn't met yet (label and headline only). The CI
 *  job's example is the edit card with its facts (the settings approve Edit), shown to everyone: day 1 may have dealt
 *  only the keypress card, and without that fact --allowedTools would look as good as --tools. */
const sampleOf = (kind: Concept): PlanSample => {
  const { kind: label, headline, raw, lines } = evidenceOf(pack.rules.kinds.find(({ id }) => id === kind)!.sample);
  return kind === "hung" ? { kind: label, headline, raw, lines, papers: [], concept: "hung-edit" } : { kind: label, headline, raw, lines: [], papers: [], concept: kind };
};
const blame = (answers: Partial<Record<Concept, Route>>) => (step: DayStep<Need>) => {
  const action = step.actions.at(-1)!;
  const kind = (action.item as Need).kind;
  return { setting: pageOf(kind).id, because: `${rowOf(kind).name}: ${answerLabel(kind, action.route ?? answers[kind] ?? "")}` };
};
const pageIds = pages.map(({ id }) => id);

/** Stage 2 in the box: one file at a time, each with the choices that live in it, the lamps following the draft. */
function TalkShelf({ initial, recheck, configured, save, onScene, onElection, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Partial<Record<Concept, Route>>; recheck: readonly Concept[]; configured: boolean; save: (answers: Answers, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void;
  onElection: () => void; footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  // A saved choice that isn't among a page's answers (saved before this page existed) is left blank to pick again, and
  // so is a line whose kind was missed on the floor since the files last ran (the saved setup stays until you run again).
  const [draft, setDraft] = useSetupDraft<Partial<Record<Concept, Route>>>(pack.id, () => Object.fromEntries(pages.flatMap(({ rows }) => rows)
    .flatMap((row) => initial[row.kind] && !recheck.includes(row.kind) && row.options.some(({ route }) => route === initial[row.kind]) ? [[row.kind, initial[row.kind]]] : [])));
  const [viewing, setViewing] = useState<PageId>(pages[0].id);
  const [ran, setRan] = useState<{ answers: Answers; result: DayResult<Need> } | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 900);
  const scene = useMemo<ShelfScene>(() => {
    if (ran) {
      const last = playback.done.at(-1);
      const route = last?.actions.at(-1)?.route ?? null;
      const need = last?.actions.at(-1)?.item as Need | undefined;
      return { filed: filedOf(Object.values(ran.answers)), latest: route ? placeOf(route) : null, lit: route ? reachOf(route) : [], preview: null,
        sheet: last && need ? { id: playback.shown, station: stationOf(need), kind: sheetForStep(last) } : null,
        reprints: playback.done.filter((step) => step.stake).length, night: false, running: true,
        kiosk: need && route ? kioskOf(need, route) : null, focus: need ? stationOf(need) : "card" };
    }
    const page = pages.find(({ id }) => id === viewing)!;
    const preview = [...new Set(page.rows.flatMap((row) => draft[row.kind] ? reachOf(draft[row.kind]!) : []))];
    const hung = draft.hung ?? null;
    return { filed: filedOf(Object.values(draft).filter((route): route is Route => !!route)), latest: page.place === "kiosk" ? "ci-job" : page.place, lit: [], preview,
      sheet: null, reprints: 0, night: false, focus: page.place,
      kiosk: page.id === "ci" ? { command: commandOf(draft), status: hung ? hung === "print" ? "WILL RUN ONCE AND EXIT · READING TOOLS ONLY" : hung === "allowlist" ? "WILL RUN ONCE · EDIT STILL APPROVED" : "WILL WAIT FOR A KEYPRESS" : "NOT SET", tone: null } : null };
  }, [ran, playback.done, playback.shown, viewing, draft]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const view = useCallback((id: string) => setViewing(id as PageId), []);

  function run() {
    if (!answersComplete(draft)) return;
    const answers = { ...draft } as Answers;
    const { result, run: saved } = workDay<Need>(anyPack, "normal", normalEvening(), (customers, limits) => playShelf(answers, customers, limits),
      (customers, limits) => playShelf(oldAnswers, customers, limits));
    save(answers, saved);
    setRan({ answers, result });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The shop's files" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={view} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Hand the shared code to a normal evening", rerun: "Run the evening again", next: "Go to election week", skip: "Show the whole evening", today: "The old setup", room: "On the shelf", change: "Change the files" }}
      settings={pages.map((page) => ({
        id: page.id, name: page.name, room: page.room, line: page.line, question: page.question,
        skill: { code: kit.objectiveOf(page.rows[0].kind), name: kit.tag(page.rows[0].kind).name }, hints: [page.hint],
        options: [], picked: page.rows.every((row) => !!draft[row.kind]) ? "set" : "",
        kinds: page.rows.map(({ kind }) => kind),
        sample: page.rows.map(({ kind }) => sampleOf(kind)),
        custom: <Fields>
          {page.rows.map((row) => <Choices<Route> key={row.kind} label={row.todayNote ? `${row.name} (${row.todayNote})` : row.name} value={(draft[row.kind] ?? "") as Route}
            options={row.options.map(({ route, label }) => ({ id: route, label }))} today={row.today}
            onChange={(route) => setDraft((before) => ({ ...before, [row.kind]: route }))} />)}
          {page.id === "ci" && <p className={styles.command}><code>{commandOf(draft)}</code></p>}
        </Fields>,
      }))}
      onPick={() => undefined}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: (() => { const reprints = playback.done.reduce((sum, step) => sum + step.stake, 0); return reprints ? [{ label: "", value: `${reprints} reprinted`, bad: true }] : []; })(),
        // While it plays, what the latest job was and what it did, so each step shows which file it tested.
        say: !playback.finished ? (() => { const last = playback.done.at(-1); const action = last?.actions.at(-1);
            return last && action ? `${last.customer.name} · ${(action.item as Need).job}: ${action.text}` : "Dana's crew is working from the shared code. Watch the lamps and the bin."; })()
          : wrong.length ? `A normal evening: ${ran.result.correct} of ${ran.result.served} jobs went out right. Each one that didn't names the file to change.`
          : "Every job went out the way it would on my shift. Election week is when it counts, and I won't be here." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, pageIds, blame(ran.answers)) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onElection} progress={footer} />
  </>;
}

/** "5:24 pm", for the job at `index` on election night (one every 12 minutes from five). */
const clockAt = (index: number) => { const minutes = 17 * 60 + index * 12; const hour = Math.floor(minutes / 60) % 24; return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`; };
const dayWords: DayWords = { who: "The crew" };

/** Stage 3 in the box: a guess about the old setup, Riley walking out, the night as one line, and what it proved. */
function TalkElection({ answers, heldOnDate, save, onScene, onFiles, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  answers: Answers; heldOnDate: string | null; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onFiles: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [handover, setHandover] = useState(false);
  const [night, setNight] = useState<{ result: DayResult<Need>; old: DayResult<Need> } | null>(null);
  const playback = usePlayback(night?.result.steps ?? null, 600);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  const scene = useMemo<ShelfScene>(() => {
    const filed = filedOf(Object.values(answers));
    if (!night) return { filed, latest: null, lit: [], sheet: null, reprints: 0, night: handover, handover, focus: handover ? "door" : "day" };
    const last = playback.done.at(-1);
    const route = last?.actions.at(-1)?.route ?? null;
    const need = last?.actions.at(-1)?.item as Need | undefined;
    return { filed, latest: route ? placeOf(route) : null, lit: route ? reachOf(route, true) : [], night: true, running: true,
      sheet: last && need ? { id: playback.shown, station: stationOf(need), kind: sheetForStep(last) } : null,
      reprints: playback.done.filter((step) => step.stake).length, kiosk: need && route && ciKinds.includes(need.kind) ? kioskOf(need, route) : null,
      focus: need ? stationOf(need) === "day" ? "evening" : stationOf(need) : "evening" };
  }, [answers, night, handover, playback.done, playback.shown]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !heldOnDate);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const dana = pack.people.bigDay;
  const staff = "Crew time";

  function start(id: string) {
    setGuess(id);
    setHandover(true);
    // Riley clocks out first: he walks out, the cover drops and his lamp goes out, then the night runs.
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    timer.current = window.setTimeout(() => {
      const { result, old, run } = workDay<Need>(anyPack, "big", electionWeek(), (customers, dayLimits) => playShelf(answers, customers, dayLimits),
        (customers, dayLimits) => playShelf(oldAnswers, customers, dayLimits));
      pending.current = run;
      setNight({ result, old });
      setHandover(false);
    }, reduced ? 0 : 3200);
  }
  const latest = playback.done.at(-1);
  const finished = night && playback.finished ? (() => {
    const { result, old } = night;
    const byGroup = reprintsByGroup(old);
    const top = byGroup[0];
    const total = old.stake;
    const label = (id: string) => groups.find((group) => group.id === id)!.label;
    const mine = byGroup.find(({ id }) => id === guess);
    const right = !!mine && mine.count === top.count;
    return {
      passed: result.passed,
      headline: old.stake > result.stake && result.stake === 0
        ? <>The old setup reprinted {old.stake} proofs on election night. Yours reprinted none.</>
        : <>Your shared code held election week.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} jobs out right` }, ...dayLines(result.steps, limits, staff, "reprinted", dayWords)],
      old: `The old setup on the same night: ${old.served - old.correct} of ${old.served} jobs went wrong, ${old.stake} proofs reprinted, ${old.staffMinutes} minutes of fixing up.`,
      guess: guess ? { right, text: right
        ? `${label(guess)} sent ${mine!.count} of the old setup's ${total} reprints.`
        : `It was ${label(top.id).toLowerCase()}: ${top.count} of the old setup's ${total} reprints. You guessed ${label(guess).toLowerCase()}, which sent ${mine?.count ?? 0}.` } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, pageIds, blame(answers)),
    };
  })() : null;
  // Your files in a few words each, so the list, the goals and the guess fit on one screen.
  const short = (kind: Concept) => { const text = shortLabel(kind, answers[kind]); return text.charAt(0).toUpperCase() + text.slice(1); };
  const plan = [
    { name: "Naming rule", value: short("convention") },
    { name: "Riley's terse line", value: short("preference") },
    { name: "Paper rule", value: `${short("paper")} · ${shortLabel("new-suite", answers["new-suite"])}` },
    { name: "Release", value: `${short("release")} · ${shortLabel("auto-release", answers["auto-release"])}` },
    { name: "Drift", value: short("drift") },
    { name: "CI review", value: `${short("hung")} · ${shortLabel("self-review", answers["self-review"])}` },
  ];
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!night || handover} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Election week" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(pages.map(({ id, name }) => [id, name]))}
      words={{ running: handover ? "Five o'clock. Riley's heading home, and his laptop goes with him." : "Riley's gone home. The evening crew has only the shared code.",
        skip: "Skip to morning", again: "Run the week again", goals: "To hold the week", plan: "Your files", parts: "files", change: "Change the files",
        guess: "If the old setup ran tonight, which part would send the most proofs to the reprint bin?", guessNote: "A guess, not a score. Picking one starts the night." }}
      person={finished ? { name: dana.name, role: dana.role, portrait: dana.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: dana.name, role: dana.role, portrait: dana.portrait, line: "Riley goes home at five with his laptop; we run 30 jobs on the shared code. Crew time is our minutes fixing what goes wrong; spend is tonight's Claude bill." }}
      before={night || handover ? null : { goals: goalLabels(anyPack), plan,
        note: heldOnDate ? `Your files held election week on ${heldOn(heldOnDate)}. Run it again any time you change one.` : undefined,
        guesses: groups.map(({ id, label, detail }) => ({ id, label, detail })), onGuess: start }}
      running={handover ? { lines: [], shown: 0, total: electionWeek().length }
        : night && !playback.finished ? { lines: dayLines(playback.done, limits, staff, "reprinted", dayWords), shown: playback.shown, total: night.result.served,
          latest: latest ? (() => { const action = latest.actions.at(-1)!; const need = action.item as Need; return `${clockAt(playback.shown - 1)} · ${latest.customer.name} · ${need.job}: ${action.text}`; })() : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setNight(null); setGuess(null); setHandover(false); }} onPlan={onFiles} progress={footer} />
  </>;
}

// ---- The older panel (?work=panel) -------------------------------------------------------------------------------------

const sheetLabel: Record<Sheet, string> = { good: "Good sheet", fixed: "Fixed up by hand", reprint: "Reprinted" };

function sceneOf(filed: Record<string, number>, latest: string | null, sheet: ShelfScene["sheet"], reprints: number, night = false): RoomReaction {
  const byPlace = Object.entries(filed).reduce<Record<string, number>>((counts, [route, count]) => ({ ...counts, [placeOf(route)]: (counts[placeOf(route)] ?? 0) + count }), {});
  const lit = latest ? (night ? loadsAtNight(latest) : compartmentFor(latest).loads) : [];
  return reaction({ filed: byPlace, latest: latest ? placeOf(latest) : null, lit, sheet, reprints, night, focus: sheet ? sheet.station : "card" });
}

function Speaker({ who, text }: { who: "riley" | "dana"; text: string }) {
  return <KitSpeaker person={who === "riley" ? pack.people.setup : pack.people.bigDay} text={text} />;
}

/** Where a compartment reaches: the floor's four places, lit where the card loads. */
function Reach({ route, night, preview }: { route: string | null; night?: boolean; preview?: boolean }) {
  const lit = route ? (night ? loadsAtNight(route) : compartmentFor(route).loads) : [];
  return <div className={styles.reach} data-preview={preview || undefined} aria-live="polite">
    <p className={styles.reachTitle}>{!route ? (night ? "Tonight only the shared code goes with the evening crew" : "Where a card loads shows here")
      : night && !lit.length ? "It loads nowhere tonight: Riley's drawer went home with him"
      : `${preview ? "Filed here, it would load" : "It loads"}: ${compartmentFor(route).when}`}</p>
    <ul>{stations.map(({ id, label, detail }) => <li key={id} data-lit={lit.includes(id) || undefined} data-dark={night && id === "day" || undefined} title={detail}>
      <span className={styles.lamp} aria-hidden="true" />{label}{night && id === "day" ? <small>gone home</small> : null}
    </li>)}</ul>
  </div>;
}

/** The shelf: one compartment per home, each a button when a card is in hand. */
function ShelfGrid({ filed, holding, latest, night, onFile, onPoint }: {
  filed: Record<string, readonly string[]>; holding: boolean; latest: string | null; night?: boolean; onFile?: (route: Route) => void; onPoint?: (route: Route | null) => void;
}) {
  return <div className={styles.shelf} role="group" aria-label="The shop's shelf">
    {compartments.map(({ route, label, place }) => {
      const cards = filed[route] ?? [];
      const gone = night && route === "personal";
      return <button key={route} type="button" className={styles.hole} data-latest={latest === route || undefined} data-gone={gone || undefined} disabled={!holding || !onFile}
        onClick={() => onFile?.(route)} onMouseEnter={() => onPoint?.(route)} onMouseLeave={() => onPoint?.(null)} onFocus={() => onPoint?.(route)} onBlur={() => onPoint?.(null)}>
        <strong>{label}</strong>
        <small>{gone ? "gone home with Riley" : place}</small>
        {cards.length > 0 && <span className={styles.filed}>{cards.map((card, index) => <span key={index} className={styles.mini} title={card}>{card}</span>)}</span>}
      </button>;
    })}
  </div>;
}

function NeedCard({ need, who, line }: { need: Need; who: string; line: string }) {
  const papers = pack.context?.({ items: [need] } as never) ?? [];
  return <article className={styles.card}>
    <p className={styles.cardJob}>{need.job}</p>
    <p className={styles.said}><strong>{who}</strong> “{line}”</p>
    <p className={styles.seen}><Glossed text={need.seen} /></p>
    <dl className={styles.facts}>
      <div><dt>Where it lives now</dt><dd><Glossed text={need.now} /></dd></div>
      <div><dt>File</dt><dd>{need.file}</dd></div>
    </dl>
    {papers.length > 0 && <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>}
  </article>;
}

function Floor({ shifts, onRecorded, onScene, progress, first, onShelf }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode; first: boolean; onShelf: () => void;
}) {
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [plan, setPlan] = useState<ShiftPlan<string, Need> | null>(null);
  const [practice, setPractice] = useState(false);
  const [open, setOpen] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [pointing, setPointing] = useState<Route | null>(null);
  const [filed, setFiled] = useState<Record<string, string[]>>({});
  const [latest, setLatest] = useState<Route | null>(null);
  const [sheet, setSheet] = useState<ShelfScene["sheet"]>(null);
  const [reprints, setReprints] = useState(0);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; sheet: Sheet; note?: string } | null>(null);
  const decisions = useRef<Decision[]>([]);
  const [record, setRecord] = useState<ShiftState<string>["shifts"][number] | null>(null);
  const [saved, setSaved] = useState<ShiftState<string> | null>(null);
  const available = shiftAvailableToday(shifts);
  const number = nextShiftNumber(shifts);
  const briefing = useBriefing("hand", first && available);
  const counts = useMemo(() => Object.fromEntries(Object.entries(filed).map(([route, cards]) => [route, cards.length])), [filed]);
  useEffect(() => { onScene(sceneOf(counts, latest, sheet, reprints)); }, [counts, latest, sheet, reprints, onScene]);

  function start(asPractice: boolean) {
    const next = planShift(content, shifts, asPractice ? Math.max(content.unlockOrder.length, number) : number, asPractice ? Date.now() % 100_000 : number) as ShiftPlan<string, Need>;
    setPlan(next); setPractice(asPractice); setOpen(next.tickets.map((_, index) => index)); setSelected(null);
    setFiled({}); setLatest(null); setSheet(null); setReprints(0); setOutcome(null); decisions.current = [];
    setPhase("work");
  }

  function file(route: Route) {
    if (!plan || selected === null) return;
    const ticket = plan.tickets[selected];
    const need = ticket.items[0];
    const result = pack.consequence(need, route);
    const before = pack.consequence(need, pack.replacedRoute(need));
    decisions.current.push({ ticketId: ticket.id, correct: result.correct, cost: result.minutes, counts: { stake: Number(!!result.stake) },
      baseline: { cost: before.minutes, counts: { stake: Number(!!before.stake) } } });
    const kind = sheetOf(result);
    setFiled((current) => ({ ...current, [route]: [...(current[route] ?? []), ticket.customer.split(" ")[0]] }));
    setLatest(route); setPointing(null);
    setSheet({ id: Date.now(), station: stationOf(need), kind });
    if (kind === "reprint") setReprints((count) => count + 1);
    setOutcome({ correct: result.correct, text: result.text, sheet: kind, note: result.correct ? undefined : pack.content.conceptNotes[need.kind].note });
    const remaining = open.filter((index) => index !== selected);
    setOpen(remaining); setSelected(null);
    if (remaining.length) return;
    const latestState = readShiftState<string>(pack.id);
    const counted = !practice && shiftAvailableToday(latestState);
    const recorded = recordShift(latestState, plan, decisions.current, {}, localDate(), !counted);
    saveShiftState(pack.id, recorded);
    if (!counted) setPractice(true);
    setRecord(recorded.shifts.at(-1)!); setSaved(recorded); onRecorded(recorded);
    window.setTimeout(() => setPhase("done"), 900);
  }

  const ticket = plan && selected !== null ? plan.tickets[selected] : null;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase !== "brief" && <Reach route={pointing ?? latest} preview={!!pointing} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker who="riley" text={available ? (first ? pack.copy.first : "Both crews have brought things over again. Take the cards in any order and file each one on the shelf.") : practiceDayLine("That's the proofing floor sorted for today.")} />
      <div className={styles.actions}>
        {available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the proofing floor <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}
    {phase !== "brief" && plan && <>
      {phase === "work" && <div className={styles.inbox} role="list" aria-label="Cards brought over">
        {open.length ? open.map((index) => <button key={index} type="button" role="listitem" className={styles.inCard} aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <strong>{plan.tickets[index].customer}</strong><span>{plan.tickets[index].items[0].job}</span>
        </button>) : <p className={styles.muted}>Every card is filed.</p>}
      </div>}
      {outcome && <p className={styles.outcome} data-sheet={outcome.sheet}>{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />} <span><strong>{sheetLabel[outcome.sheet]}.</strong> <Glossed text={outcome.text} />{outcome.note && <><br /><em><Glossed text={outcome.note} /></em></>}</span></p>}
      {phase === "work" && (ticket ? <div className={styles.work}>
        <NeedCard need={ticket.items[0]} who={ticket.customer} line={ticket.line} />
        <ActionPrompt>{ticket.customer} brought “{ticket.items[0].job}”. Which compartment on the shelf does it go in?</ActionPrompt>
        <ShelfGrid filed={filed} holding latest={latest} onFile={file} onPoint={setPointing} />
      </div> : <>
        <p className={styles.muted}>{open.length} {open.length === 1 ? "card is" : "cards are"} waiting. Pick one.</p>
        <ShelfGrid filed={filed} holding={false} latest={latest} />
      </>)}
    </>}
    {phase === "done" && plan && record && saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Filed in the right place</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>Proofs reprinted</dt><dd>{record.counts?.stake ?? 0}</dd></div>
        <div><dt>Fixing up owed</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker who="riley" text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer plan={plan} shifts={saved} record={record} onDone={(next) => { setSaved(next); setRecord(next.shifts.find(({ id }) => id === record.id)!); onRecorded(next); }} />)}
      <div className={styles.actions}>
        {completedShifts(saved).length <= 1 && !practice && <button className="button button-primary" type="button" onClick={onShelf}>Write the shop's files <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { setPhase("brief"); setFiled({}); setLatest(null); setSheet(null); setReprints(0); setOutcome(null); }}>Back to the proofing floor</button>
      </div>
    </div>}
  </div>;
}

function ExamOffer({ plan, shifts, record, onDone }: { plan: ShiftPlan<string, Need>; shifts: ShiftState<string>; record: ShiftState<string>["shifts"][number]; onDone: (state: ShiftState<string>) => void }) {
  const questions = useMemo(() => proofFor(content, shifts, plan, record.missed) as ProofQuestion<string>[], [plan, shifts, record]);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const answered = Object.values(record.proof);
  if (answered.length) return <p className={styles.mutedDark}>Exam-style questions: {answered.filter(Boolean).length} of {answered.length} right.</p>;
  if (!open) return <div className={styles.offer}><span><strong>{questions.length} exam-style questions on today's cards</strong><small>Optional, not scored. Your scored check is the practice questions in Progress.</small></span>
    <button className="button button-outline" type="button" onClick={() => setOpen(true)}>Try them</button></div>;
  const question = questions[index];
  return <fieldset className={styles.question}>
    <legend>{renderCode(question.prompt)}</legend>
    {question.options.map(([key, text, rationale]) => <label key={key} data-state={checked ? key === question.correct ? "key" : pick === key ? "wrong" : undefined : undefined}>
      <input type="radio" name="shelf-question" value={key} checked={pick === key} disabled={checked} onChange={() => setPick(key)} />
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

function usePanelPlayback(steps: readonly DayStep<Need>[] | null, pace: number, filed: Record<string, number>, night: boolean, onScene: (scene: RoomReaction | null) => void) {
  const playback = usePlayback(steps, pace);
  const last = playback.done.at(-1);
  const route = last ? last.actions[0].route : null;
  const sheet = useMemo<ShelfScene["sheet"]>(() => last ? { id: playback.shown, station: stationOf(last.customer.item), kind: sheetForStep(last) } : null, [last, playback.shown]);
  const reprints = useMemo(() => playback.done.filter((step) => sheetForStep(step) === "reprint").length, [playback.done]);
  useEffect(() => { onScene(sceneOf(filed, route, sheet, reprints, night)); }, [filed, route, sheet, reprints, night, onScene]);
  return { ...playback, route, reprints };
}

function StepLine({ step }: { step: DayStep<Need> }) {
  const action = step.actions[0];
  const need = action.item as Need;
  const kind = sheetForStep(step);
  const note = step.correct ? null : pack.content.conceptNotes[need.kind];
  return <li className={styles.step} data-sheet={kind}>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>{need.job} · filed in {compartmentFor(action.route).label}</span>
    <p><Glossed text={action.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{pack.people.why(need.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

function Sheets({ steps }: { steps: readonly DayStep<Need>[] }) {
  if (!steps.length) return null;
  return <div className={styles.sheets} aria-label="Sheets off the floor">
    {steps.map((step, index) => { const kind = sheetForStep(step); return <span key={index} className={styles.sheet} data-sheet={kind} title={`${step.customer.name}: ${sheetLabel[kind]}`} />; })}
  </div>;
}

const shelfOf = (rules: Readonly<Record<string, string | undefined>>) => {
  const filed: Record<string, string[]> = {};
  for (const { id, label } of pack.rules.kinds) { const route = rules[id]; if (route) { const home = compartmentFor(route).route; filed[home] = [...(filed[home] ?? []), label]; } }
  return filed;
};
const countsOf = (filed: Record<string, readonly string[]>) => Object.fromEntries(Object.entries(filed).map(([route, cards]) => [route, cards.length]));

function Stock({ state, save, onScene, onElection, footer }: {
  state: MissionRulesState; save: (rules: Rules, run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onElection: () => void; footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Rules>(pack.id, state.rules);
  const [holding, setHolding] = useState<string | null>(null);
  const [pointing, setPointing] = useState<Route | null>(null);
  const [lastFiled, setLastFiled] = useState<Route | null>(null);
  const [steps, setSteps] = useState<readonly DayStep<Need>[] | null>(null);
  const filed = useMemo(() => shelfOf(draft), [draft]);
  const counts = useMemo(() => countsOf(filed), [filed]);
  const playback = usePanelPlayback(steps, 900, counts, false, onScene);
  useEffect(() => { if (!steps) onScene(sceneOf(counts, lastFiled, null, 0)); }, [steps, counts, lastFiled, onScene]);
  const complete = rulesComplete(anyPack, draft);
  const briefing = useBriefing("setup", !rulesComplete(anyPack, state.rules));

  function run() {
    if (!rulesComplete(anyPack, draft)) return;
    const day = runDay(anyPack, draft as Record<string, string>, normalEvening()) as DayResult<Need>;
    const before = playShelf(oldAnswers, normalEvening());
    save(draft, { id: `normal-${Date.now()}`, day: "normal", date: localDate(), passed: day.correct === day.served, ...tallyOf(day), baseline: tallyOf(before) });
    setSteps(day.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!rulesComplete(anyPack, state.rules)} />
    <Reach route={pointing ?? (steps ? playback.route : lastFiled)} preview={!!pointing} />
    {!steps && <>
      <ActionPrompt>{holding
        ? `Which compartment does “${pack.rules.kinds.find(({ id }) => id === holding)!.label}” go in? Pick it on the shelf below.`
        : "For each kind of thing that comes up, pick its card, then the compartment it's filed in."}</ActionPrompt>
      <div className={styles.tray} role="list" aria-label="Cards to file">
        {pack.rules.kinds.map(({ id, label, detail }) => <button key={id} type="button" role="listitem" className={styles.kindCard} aria-pressed={holding === id} data-filed={draft[id] ? "yes" : undefined} onClick={() => setHolding(holding === id ? null : id)}>
          <strong>{label}</strong><small>{detail}</small>
          {draft[id] && <span className={styles.where}>{compartmentFor(draft[id]!).label}</span>}
        </button>)}
      </div>
      <ShelfGrid filed={filed} holding={!!holding} latest={lastFiled} onPoint={setPointing}
        onFile={(route) => { if (!holding) return; setDraft({ ...draft, [holding]: route }); setLastFiled(route); setHolding(null); setPointing(null); }} />
      <div className={styles.actions}>
        <button className="button button-primary" type="button" disabled={!complete} onClick={run}>Hand the shelf to a normal evening <ArrowRight size={16} aria-hidden="true" /></button>
        <p className={styles.muted}>{complete ? "The evening crew works from this shelf from now on." : `${pack.rules.kinds.filter(({ id }) => draft[id]).length} of ${pack.rules.kinds.length} cards filed.`}</p>
      </div>
      {footer}
    </>}
    {steps && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal evening: ${steps.length - wrong.length} of ${steps.length} jobs went out right.` : `The evening crew is working from your shelf… ${playback.shown} of ${steps.length}`}</p>
      <Sheets steps={playback.done} />
      <ol className={styles.steps}>{playback.done.slice().reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole evening</button>}
      {playback.finished && <>
        <Speaker who="riley" text={wrong.length ? `${wrong.length === 1 ? "One job" : `${wrong.length} jobs`} went wrong. Open each to see which compartment sent it there, move the card, and run it again.` : "Every job went out the same way it would on my shift. Election week is when it counts: thirty jobs, and I won't be here."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Move the cards</button>
            : <button className="button button-primary" type="button" onClick={onElection}>Go to election week <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Rearrange the shelf</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function Election({ state, answers, save, onScene, onShelf, footer, onHeld }: {
  state: MissionRulesState; answers: Answers; save: (next: MissionRulesState) => void; onScene: (scene: RoomReaction | null) => void; onShelf: () => void; footer?: ReactNode; onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<Need> | null>(null);
  const [before, setBefore] = useState<DayResult<Need> | null>(null);
  const [night, setNight] = useState(false);
  const counts = useMemo(() => countsOf(shelfOf(answers)), [answers]);
  const playback = usePanelPlayback(result?.steps ?? null, 600, counts, night, onScene);
  const pending = useRef<MissionRun | null>(null);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  useEffect(() => { if (!result) onScene(sceneOf(counts, null, null, 0, night)); }, [result, counts, night, onScene]);
  useEffect(() => {
    if (!playback.finished || !pending.current) return;
    const run = pending.current;
    pending.current = null;
    save({ ...state, attempts: [...state.attempts, run] });
    if (run.passed) onHeld?.();
  }, [playback.finished, save, state, onHeld]);

  function handOver() {
    setNight(true);
    window.setTimeout(() => {
      const day = playShelf(answers, electionWeek(), pack.day.limits);
      const old = playShelf(oldAnswers, electionWeek(), pack.day.limits);
      pending.current = { id: `big-${Date.now()}`, day: "big", date: localDate(), passed: day.passed, ...tallyOf(day), baseline: tallyOf(old) };
      setBefore(old); setResult(day);
    }, 1400);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result || night} onStart={handOver} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Reach route={null} night={night} />
    {!night ? <>
      <Speaker who="dana" text={pack.day.brief} />
      {held && <p className={styles.note}>Your files held election week on {heldOn(held.date)}. Run it again any time you change one.</p>}
      <p className={styles.kicker}>To hold the week</p>
      <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
      <ShelfGrid filed={shelfOf(answers)} holding={false} latest={null} />
      <div className={styles.actions}>
        <button className="button button-primary" type="button" onClick={handOver}><Moon size={16} aria-hidden="true" /> Riley clocks out: hand over to the evening crew</button>
        <button className="button button-text" type="button" onClick={onShelf}>Check the files first</button>
      </div>
      {footer}
    </> : <div className={styles.handover} role="status">
      <Moon size={22} aria-hidden="true" />
      <p><strong>Five o'clock. Riley's gone home.</strong> His press is covered for the night, and his drawer went with him. From here the evening crew has only the shared code.</p>
    </div>}
  </div>;

  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const limits = pack.day.limits;
  return <div className={styles.body}>
    {guideCard}
    <Reach route={playback.route} night />
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Jobs</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Crew time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={playback.reprints > 0 || undefined}><dt>Reprinted</dt><dd>{playback.reprints}</dd></div>
    </dl>
    <Sheets steps={done} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to morning</button>
    </>}
    {playback.finished && <>
      <ul className={styles.goals} data-judged>{result.goals.map(({ label, passed }) => <li key={label} data-passed={passed}>{passed ? <Check size={15} aria-label="Met" /> : <X size={15} aria-label="Missed" />} {label}</li>)}</ul>
      <Speaker who="dana" text={result.passed ? pack.day.held : pack.day.missed} />
      {before && <p className={styles.note}>{pack.day.replacedName} on the same night: {before.stake} proofs reprinted, {before.served - before.correct} jobs that went wrong, {before.staffMinutes} min of fixing up.</p>}
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => { setResult(null); setNight(false); }}><RotateCcw size={16} aria-hidden="true" /> Run the week again</button>
          : <><button className="button button-primary" type="button" onClick={onShelf}>Change the files</button>
            <button className="button button-text" type="button" onClick={() => { setResult(null); setNight(false); }}><RotateCcw size={16} aria-hidden="true" /> Run the week again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
