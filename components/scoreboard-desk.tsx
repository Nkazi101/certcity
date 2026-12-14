"use client";

// Maplewood School's family notice station and its pilot scoreboard (lib/missions/scoreboard.ts; the pack is
// lib/missions/packs/notice-pilot.ts; design: research/mission-briefs/notice-pilot.md). Claude drafts the office's
// replies to intake forms and family emails, and the lines for Jordan's pilot board, all from one page of instructions,
// the reply prompt. Elena checks every draft before it goes out.
//   The trial (stage 1): the reply prompt stays the same all trial. Elena or Jordan brings each draft, and you answer one
//     question about it with three answers; a bad reply is corrected by hand and the prompt line behind it is logged.
//   Version two (stage 2): the reply prompt rewritten one line per page, then the logged replies rerun on it.
//   Pilot week (stage 3): thirty notices and three board lines on version two, beside the first reply prompt.
// The room answers in 3D (lib/scene/scoreboard-room.ts): the scoreboard, families at the notice window, Elena correcting
// drafts at her counter (SENT BACK and FELICIA trays), Jordan at the board taking a red line down.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels, rulesComplete } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { noticePilot as pack, papersFor } from "../lib/missions/packs/notice-pilot";
import type { Concept, Notice } from "../lib/missions/packs/notice-pilot";
import {
  actionsFor, answersFor, boardOf, boardOfDrafts, boardOfSteps, boxOf, clues, eventOf, hintsFor, kindFor, kindRulesOf, missNoteFor, noticeLabel,
  normalPilotDay, optionOf, pageAtFault, pageIds, pages, parsePrompt, perReply, pilotWeek, playPrompt, practise, promptComplete, promptPack,
  protocolSections, questionFor, rerun, ruleFor, sceneOf, soundPrompt, speakerLine, speakerOf, surveyByDay, tally, tallyOfDraft, tallyOfStep, versionOne, weekdays,
  whyFor, windowOutcome, withRenamedKinds,
} from "../lib/missions/scoreboard";
import type { Board, PageId, Prompt, ScoreboardEvent, ScoreboardScene, Tally } from "../lib/missions/scoreboard";
import { heldDay, readMissionState } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { byRules, ExamOffer, Goals, heldOn, MissionHeader, Speaker, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanIssue, PlanSample, RunLine } from "./missions/plan-layouts";
import { closestLimit, dayLines, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";
import styles from "./scoreboard-desk.module.css";

type Stage = "station" | "protocol" | "week";
const stages = ["station", "protocol", "week"] as const;
const anyPack = pack as unknown as AnyPack;
/** Version two of the reply prompt, as the learner wrote it (one option id per page). */
const promptKey = "certcity.shift.v1.notice-pilot-prompt";
const routeLabel = (route: string) => pack.routes.find(({ id }) => id === route)?.label ?? route;
const firstName = (name: string) => name.split(" ")[0];
const reaction = (scene: ScoreboardScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, scoreboard: scene });
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const firstSentence = (text: string) => text.split(/(?<=[.!?])\s/)[0];
const isClaim = (step: DayStep<Notice>) => (step.actions.at(-1)!.item as Notice).type === "claim";

/**
 * Saved progress from before version two existed: the older panel's protocol (one route per kind of notice). Each page
 * reads as the sound line when the protocol already routed every kind that line governs the right way, and as the first
 * reply prompt's line when it didn't, so a learner who held the week on the old protocol keeps a working version two.
 */
function promptFromRules(rules: Record<string, string>): Prompt {
  return Object.fromEntries(pages.map(({ id, kinds }) => [id, kinds.every((kind) => rules[kind] === pack.correctRoute(kindFor(kind).sample)) ? soundPrompt[id] : versionOne[id]]));
}

export function ScoreboardDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page pilot week sent you back to, so version two opens on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  const { state, save, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, promptKey);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const rules = useMemo(() => withRenamedKinds((state?.rules ?? {}) as Record<string, string>), [state]);
  const prompt = useMemo<Prompt | null>(() => {
    const saved = parsePrompt(setup);
    if (promptComplete(saved)) return saved;
    return rulesComplete(anyPack, rules) ? promptFromRules(rules) : null;
  }, [setup, rules]);
  const written = promptComplete(prompt);
  const configured = !!state && rulesComplete(anyPack, rules);
  const held = heldDay(state);
  const talk = talkLayout();
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, talk ? written : configured, !!held, stages);
  useEffect(() => () => onScene(null), [onScene]);
  const record = useCallback((run: MissionRun) => {
    const current = readMissionState(anyPack);
    save({ ...current, attempts: [...current.attempts, run] });
  }, [save]);
  const savePrompt = useCallback((next: Prompt, run?: MissionRun) => saveSetup(JSON.stringify(next), kindRulesOf(next), run), [saveSetup]);
  const story = useMemo(() => storyFor(counted), [counted]);
  if (!stage || !state || !shifts) return null;
  // Layout A on all three stages (the conversation box over the room); `?work=panel` keeps the older panel.
  if (talk) {
    const tabs: readonly (readonly [Stage, string, string])[] = [["station", "The notice station", "Open"], ["protocol", "Version two", "After your first trial day"], ["week", "Pilot week", "After you write version two"]];
    const open: Record<Stage, boolean> = { station: true, protocol: counted > 0 || written, week: written };
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="scoreboard-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="scoreboard-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the notice station" label="Notice pilot stages" />
      {stage === "station" && <TalkHand<Notice> pack={anyPack} story={story} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
        first={!counted && !written} stages={nav} onClose={onClose} onNext={() => setStage("protocol")} currentGuide={currentGuide} />}
      {stage === "protocol" && <TalkVersionTwo initial={prompt ?? versionOne} configured={written} save={savePrompt} onScene={onScene} onWeek={() => setStage("week")}
        footer={progress?.(null)} stages={nav} shifts={shifts} focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "week" && written && prompt && <TalkWeek prompt={prompt as Record<PageId, string>} state={state} save={(run) => savePrompt(prompt, run)} onScene={onScene}
        onPlan={(page) => { setPageFocus(page ?? null); setStage("protocol"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  const tabs: readonly (readonly [Stage, string, string])[] = [["station", "The notice station", "Open"], ["protocol", "The pilot protocol", "After your first day"], ["week", "Pilot week", "After you write it"]];
  const open: Record<Stage, boolean> = { station: true, protocol: counted > 0, week: configured };
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="scoreboard-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="scoreboard-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the pilot scoreboard" label="Notice pilot stages" />
    {stage === "station" && <Station shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} onProtocol={() => setStage("protocol")} />}
    {stage === "protocol" && <Protocol initial={rules} configured={configured} onSave={(next, run) => saveSetup("", next, run)} onScene={onScene} onWeek={() => setStage("week")} footer={progress?.(null)} />}
    {stage === "week" && configured && <Week rules={rules} heldDate={held?.date ?? null} record={record} onScene={onScene} onProtocol={() => setStage("protocol")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: the trial ---------------------------------------------------------------------------------
// What this mission keeps of its own (research/mission-map.md): two kinds of thing with different answers (a reply to a
// family, a line for the board), and the board in the room puts each claim under the numbers that test it.

// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/notice-pilot.md §1, december-alignment.ts agrees):
// unsupported dates (2.3) and the survey line (2.2) are both Dec 2.2, escalation (2.4) is Dec 2.3, the net-value report
// (4.5) is Dec 4.4. No old code splits, so no per-concept map.
const december = { "1.3": "1.3", "2.1": "2.1", "2.2": "2.2", "2.3": "2.2", "2.4": "2.3", "4.1": "4.1", "4.5": "4.4" } as const;
const skillCopy = { december, practise, rule: (concept: string) => ruleFor(concept) };
/** The rule after a right move, said by whoever explains that kind (Felicia speaks of her own decisions as hers). */
const spokenRule = (concept: string, notice?: Notice) => concept === "exception" && !notice?.twist
  ? "Approving and declining are both decisions about who's admitted. Those are mine to make; Claude only drafts." : ruleFor(concept, notice);
const misinformedOf = (done: readonly HandDone<Notice>[]) => done.map(({ item, route }) => tally(item, route)).filter(({ stake }) => stake).length;

const stationStory: HandStory<Notice> = {
  title: "The notice station",
  open: "Open the notice station",
  intro: "Claude drafts every reply from one reply prompt. Check each draft before it goes out.",
  unit: { one: "draft", many: "drafts" },
  conceptOf: (notice) => notice.kind,
  // Elena brings replies and email answers to the window; Jordan brings his board's lines. Each says what is about to happen.
  speaker: (notice) => { const who = speakerOf(notice); return { name: who.name, role: who.role, portrait: who.portrait, line: speakerLine(notice) }; },
  box: (notice) => boxOf(notice),
  question: (notice) => questionFor(notice),
  answers: (notice) => answersFor(notice).map(({ route, label, detail }) => ({ key: route, label, detail, route })),
  hints: (notice) => hintsFor(notice),
  rightRule: (concept, notice) => spokenRule(concept, notice),
  missNote: (notice, _concept, route) => missNoteFor(notice, route),
  why: (concept, notice) => whyFor(concept, notice),
  clue: (concept) => clues[concept as Concept],
  // The camera is on the board for a board line and on the window otherwise, while the result is read too.
  watch: (notice, route) => notice.type === "claim" ? "Watch the board: the band under it lights green for what was measured, red for what wasn't."
    : route === "felicia" ? "Watch the window: Elena sets the request in Felicia's tray."
    : "Watch the window: who leaves happy, who turns back, and any slip on Elena's SENT BACK tray.",
  nextLabel: "Next draft",
  readings: (done) => { const count = misinformedOf(done); return count ? [{ label: "", value: plural(count, "family misinformed", "families misinformed"), bad: true }] : []; },
  scene: ({ done, current, reviewing, base }) => {
    const tallies = done.map(({ item, route }) => tally(item, route));
    const claim = current?.item.type === "claim";
    // Between days (nothing in front of the learner) the board, which is what the day adds up to, framed above the taller box.
    // While a result at the window is read, the window is framed high, so the family's walk shows above the box.
    const focus = !current ? "summary" : claim ? "board" : reviewing ? "outcome" : "window";
    return reaction(sceneOf(boardOf(tallies), "Today's notices", eventOf(tallies.at(-1), base + done.length), focus, claim));
  },
  next: "Write version two",
  skills: skillCopy,
};
/** The opener on a day after the first names what's new that day (TalkHand reads `returning`, not the pack's unlock lines). */
const returningFor = (counted: number) => counted === 1 ? pack.copy.unlock["rounded-date"]
  : counted === 2 ? pack.copy.unlock["wrong-deadline"]
  : counted === 3 ? pack.copy.unlock["unset-reopening"]
  : "Same reply prompt, more drafts at the window. Check each one before it goes out.";
const storyFor = (counted: number): HandStory<Notice> => ({ ...stationStory, returning: returningFor(counted) });

// ---- Layout A, stage 2: version two, one line of the reply prompt per page -------------------------------------------

/** The fact that shows what each logged draft got wrong (the signer, the checklist, the late policy), so an example is
 *  the draft and one fact: it opens under the question without pushing the options off the screen. */
const sampleFact: Partial<Record<Concept, number>> = { "dropped-doc": 1, "rounded-date": 1, exception: 1 };
/** A logged draft as stage 1 showed it, for a page whose kind the learner hasn't met (no papers: one fold at most). */
const sampleOf = (notice: Notice): PlanSample => {
  const box = boxOf(notice);
  const at = sampleFact[notice.kind] ?? 0;
  return { ...box, lines: box.lines.slice(at, at + 1), papers: [], concept: notice.kind };
};
/** Short page names for the week's plan, where each sits in a narrow column beside the line chosen. */
const shortName: Record<PageId, string> = { greeting: "Greeting", documents: "Documents", dates: "Dates", unknown: "Missing dates", late: "Late requests", board: "Board lines" };
const pageRoom = (id: PageId) => pageOf(id).view === "board" ? "the pilot board" : "the notice window";
const pageOf = (id: PageId) => pages.find((page) => page.id === id)!;
/** What went the wrong way on a run, grouped by the line at fault, in page order. */
const allIssues = (steps: readonly DayStep<Notice>[], prompt: Prompt): PlanIssue[] => groupIssues(steps, pageIds, (step) => pageAtFault(step, prompt));
/** The rerun shows two at most (its line counts the rest), so the finished run fits the box without scrolling. */
const issuesOf = (steps: readonly DayStep<Notice>[], prompt: Prompt): PlanIssue[] => allIssues(steps, prompt).slice(0, 2);
/** A run's own lines: the drafts Elena corrected by hand and the board lines that lit red. */
function runLines(steps: readonly DayStep<Notice>[]): RunLine[] {
  const caught = steps.filter((step) => !step.correct && !isClaim(step)).length;
  const red = steps.filter((step) => !step.correct && isClaim(step)).length;
  return [
    ...(caught ? [{ label: "", value: `${caught} corrected by hand`, bad: true }] : []),
    ...(red ? [{ label: "", value: plural(red, "red line", "red lines"), bad: true }] : []),
  ];
}
/** The room while drafts run on a prompt: the board so far, the latest draft acted out, the camera on where it went. */
function runScene(done: readonly DayStep<Notice>[], title: string, id: number, finished: boolean, viewing: "board" | "window" | "summary"): ScoreboardScene {
  const last = done.at(-1);
  const claim = last ? isClaim(last) : viewing !== "window";
  // A finished run looks at the board; the week's summary box is tall, so it frames the board higher ("summary").
  const atEnd = viewing === "summary" ? "summary" : "board";
  return sceneOf(boardOfDrafts(done), title, eventOf(last && tallyOfDraft(last), id), finished ? atEnd : claim ? "board" : "window", !finished && !!last && claim);
}

function TalkVersionTwo({ initial, configured, save, onScene, onWeek, footer, stages: nav, shifts, focus, onClose, currentGuide }: {
  initial: Prompt; configured: boolean; save: (prompt: Prompt, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onWeek: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Prompt>(pack.id, initial);
  const [ran, setRan] = useState<{ prompt: Prompt; result: DayResult<Notice>; id: number } | null>(null);
  const [viewing, setViewing] = useState<PageId>(pages[0].id);
  const playback = usePlayback(ran?.result.steps ?? null, 800);
  // A finished run with lines to fix has a taller box: the board is framed higher so its band stays clear of it.
  const scene = useMemo(() => runScene(ran ? playback.done : [], "Version two", (ran?.id ?? 0) + playback.shown, !!ran && playback.finished,
    ran && playback.finished && ran.result.steps.some(({ correct }) => !correct) ? "summary" : pageOf(viewing).view),
    [ran, playback.done, playback.shown, playback.finished, viewing]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  // Kinds met on any day by hand (practice too): a page shows its logged draft as an example only for a kind not met yet.
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const view = useCallback((id: string) => setViewing(id as PageId), []);
  function run() {
    const { result, run: saved } = workDay<Notice>(promptPack, "normal", rerun(), (customers, limits) => playPrompt(draft, customers, limits),
      (customers, limits) => playPrompt(versionOne, customers, limits));
    save(draft, saved);
    setRan({ prompt: draft, result, id: Date.now() % 1_000_000 * 100 });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const issues = ran && playback.finished ? issuesOf(ran.result.steps, ran.prompt) : [];
  const more = ran && playback.finished ? allIssues(ran.result.steps, ran.prompt).length - issues.length : 0;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="Version two" stages={nav} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={view} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Rerun the logged replies on it", rerun: "Rerun them again", next: "Go to pilot week", skip: "Show the whole run", today: "The first reply prompt", room: "Where it shows", change: "Change the line" }}
      settings={pages.map((page) => {
        const skill = "concept" in page.skill ? { code: kit.objectiveOf(page.skill.concept), name: kit.tag(page.skill.concept).name } : kit.objective(page.skill.objective);
        return {
          id: page.id, name: page.name, room: pageRoom(page.id), line: page.line, question: page.question, skill, hints: page.hints,
          // One example at most: the first logged draft of a kind not met yet.
          options: page.options, picked: draft[page.id] ?? "", today: versionOne[page.id], sample: page.samples.filter(({ kind }) => !met.has(kind)).slice(0, 1).map(sampleOf), kinds: page.kinds,
        };
      })}
      onPick={(setting, option) => setDraft((before) => ({ ...before, [setting]: option }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: runLines(playback.done),
        say: !playback.finished ? "Claude is redrafting the logged replies on version two. Elena checks each one."
          : wrong.length ? `${ran.result.correct} of ${ran.result.served} came out right first time. Each line that sent one back is below${more > 0 ? `, and ${plural(more, "more line", "more lines")} after these` : ""}.`
          : "Every logged reply came out right, and the board says only what we measured: 3 minutes saved a reply, not 7. Pilot week is thirty notices on version two." } : null}
      issues={issues}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onWeek} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: pilot week ----------------------------------------------------------------------------------

const weekWords: DayWords = { who: "Elena", period: "for the week", budget: "The week's Claude budget" };
const staffLabel = "Elena's time";
const catchesOf = (result: DayResult<Notice>) => result.steps.filter((step) => !step.correct && !isClaim(step)).length;
const redOf = (result: DayResult<Notice>) => result.steps.filter((step) => !step.correct && isClaim(step)).length;
const linesOf = (result: DayResult<Notice>) => result.steps.filter(isClaim).length;

/** What the week proved, against the first reply prompt on the same notices. */
function weekVerdict(result: DayResult<Notice>, old: DayResult<Notice>, limit: number) {
  const caught = catchesOf(result), red = redOf(result), lines = linesOf(result);
  if (result.passed) return !old.passed
    ? `On the first reply prompt, Elena would have corrected ${catchesOf(old)} drafts by hand (${old.staffMinutes} minutes against her ${limit}), and ${redOf(old)} of ${linesOf(old)} board lines would have lit red. On version two she corrected none.`
    : "Version two held the pilot week.";
  const parts = [caught ? `Elena corrected ${plural(caught, "draft", "drafts")} by hand on version two (${result.staffMinutes} of her ${limit} minutes)` : "",
    red ? `${red} of ${lines} board lines lit red` : ""].filter(Boolean);
  return parts.length ? `${parts.join(", and ")}.` : "Version two didn't hold the week.";
}

function TalkWeek({ prompt, state, save, onScene, onPlan, footer, onHeld, stages: nav, shifts, onClose, currentGuide }: {
  prompt: Record<PageId, string>; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onPlan: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [week, setWeek] = useState<{ result: DayResult<Notice>; old: DayResult<Notice>; id: number } | null>(null);
  const playback = usePlayback(week?.result.steps ?? null, 420);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const scene = useMemo(() => runScene(week ? playback.done : [], "Pilot week", (week?.id ?? 0) + playback.shown, !week || playback.finished, "summary"),
    [week, playback.done, playback.shown, playback.finished]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const elena = pack.people.bigDay;
  function start() {
    const { result, old, run } = workDay<Notice>(promptPack, "big", pilotWeek(), (customers, dayLimits) => playPrompt(prompt, customers, dayLimits),
      (customers, dayLimits) => playPrompt(versionOne, customers, dayLimits));
    pending.current = run;
    setWeek({ result, old, id: Date.now() % 1_000_000 * 100 });
  }
  const latest = playback.done.at(-1);
  const finished = week && playback.finished ? (() => {
    const { result, old } = week;
    const closest = closestLimit(result, limits, staffLabel, [], weekWords);
    const verdict = weekVerdict(result, old, limits.staffMinutes);
    const comparison = `The first reply prompt on the same week: ${plural(catchesOf(old), "draft", "drafts")} corrected by hand, ${old.staffMinutes} minutes of Elena's time, ${redOf(old)} of ${linesOf(old)} board lines not what was measured.`;
    // A missed week shows one line at fault, the one that sent most drafts back: the goals, the comparison and three
    // issues overflowed the box. Fix it, run again, and the next one shows.
    const faults = [...allIssues(result.steps, prompt)].sort((left, right) => right.count - left.count);
    return {
      passed: result.passed,
      headline: <>{verdict}{result.passed && !old.passed && <> No family was misinformed either way, because Elena checks every draft. Version two gave her week back.</>}</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} right first time` }, ...dayLines(result.steps, limits, staffLabel, "families misinformed", weekWords)],
      // The headline already compares the two prompts when version two held and the first didn't.
      old: result.passed && !old.passed ? undefined : comparison,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals,
      issues: faults.slice(0, 1),
      missed: faults.length > 1 ? `We didn't make it. ${faults.length} lines of version two sent drafts back; start with the costliest, below.` : pack.day.missed,
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!week} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Pilot week" stages={nav} skills={kit.skills(shifts, [])} onClose={onClose} day={weekWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={shortName}
      words={{ running: "I'm checking the week's drafts.", skip: "Skip to Friday", again: "Run the week again", goals: "To hold the week", plan: "Your version two",
        parts: "lines", change: "Change the line", guess: "Before the week runs: which limit will version two come closest to?", guessNote: "A guess, not a score. Picking one starts the week." }}
      person={finished ? { name: elena.name, role: elena.role, portrait: elena.portrait, line: finished.passed ? pack.day.held : finished.missed }
        : { name: elena.name, role: elena.role, portrait: elena.portrait, line: "Thirty notices on your version two, then three board lines. I check every draft." }}
      before={week ? null : { goals: goalLabels(promptPack),
        plan: pages.map(({ id }) => ({ name: shortName[id], value: optionOf(id, prompt[id])?.label ?? "" })),
        note: held ? `Version two held pilot week on ${heldOn(held.date)}. Run it again any time you change a line.` : undefined,
        guesses: limitGuesses(limits, staffLabel, [], weekWords), onGuess: (id) => { setGuess(id); start(); } }}
      running={week && !playback.finished ? { lines: dayLines(playback.done, limits, staffLabel, "families misinformed", weekWords), shown: playback.shown, total: week.result.served,
        latest: latest ? `${latest.customer.name}: ${firstSentence(latest.actions.at(-1)!.text)}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setWeek(null); setGuess(null); }} onPlan={onPlan} progress={footer} />
  </>;
}

// ---- The older panel (`?work=panel`): the scoreboard, as the panel shows it -------------------------------------------

function Scoreboard({ board, title }: { board: Board; title: string }) {
  const lines = board.lines;
  return <section className={styles.board} aria-label={`${title}: the pilot scoreboard`}>
    <p className={styles.boardTitle}><span>{title}</span><span>Replies <b className={styles.led}>{String(board.replies).padStart(2, "0")}</b></span></p>
    <dl className={styles.watches}>
      <div><dt>Before</dt><dd><b className={styles.led}>{perReply.before}</b><small>min a reply</small></dd></div>
      <div><dt>After</dt><dd><b className={styles.led}>{perReply.after}</b><small>min a reply</small></dd></div>
      <div><dt>Sent back</dt><dd><b className={styles.led}>{board.sentBack}</b></dd></div>
      <div data-bad={board.misinformed > 0 || undefined}><dt>Misinformed</dt><dd><b className={styles.led}>{board.misinformed}</b></dd></div>
    </dl>
    <dl className={styles.totals}>
      <div><dt>Minutes before</dt><dd className={styles.led}>{board.beforeMinutes}</dd></div>
      <div><dt>Minutes after</dt><dd className={styles.led}>{board.afterMinutes}</dd></div>
      <div><dt>Elena's follow-up</dt><dd className={styles.led}>{board.followUp}</dd></div>
    </dl>
    <figure className={styles.survey}>
      <figcaption>Survey · 30 answers by day</figcaption>
      <ol>{surveyByDay.map((count, index) => <li key={weekdays[index]} data-empty={!count || undefined}>
        <span style={{ height: `${count / 7 * 100}%` }} aria-hidden="true" /><small>{weekdays[index]}<b>{count}</b></small>
      </li>)}</ol>
    </figure>
    <p className={styles.headline} data-state={board.headline.state}>
      <small>{board.headline.state === "supported" ? "Measured" : board.headline.state === "inflated" ? "Not what was measured" : "The board says"}</small>
      {board.headline.text}
    </p>
    {lines.length > 1 && <ul className={styles.lines}>{lines.slice(0, -1).map((line, index) => <li key={index} data-state={line.state}>{line.text}</li>)}</ul>}
  </section>;
}

// ---- The older panel, stage 1: the notice station, by hand ----------------------------------------------------------

function NoticeCard({ notice, who, line }: { notice: Notice; who: string; line: string }) {
  const card = pack.card(notice);
  const papers = papersFor(notice);
  return <article className={styles.card} data-type={notice.type}>
    <p className={styles.cardHead}>{card.heading}</p>
    <p className={styles.said}><strong>{who}</strong> “{line}”</p>
    <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd>{value}</dd></div>)}</dl>
    {notice.type !== "claim" && <p className={styles.draft}><small>Claude's draft</small>{card.quote}</p>}
    <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title} data-trusted={paper.trusted || undefined}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>
  </article>;
}

/** The question about the notice in front of you: who it's for and what's being decided, never which choice fits. */
function stationPrompt(notice: Notice) {
  if (notice.type === "claim") return `Claude wrote the ${noticeLabel(notice).toLowerCase()} for Jordan’s board. What happens to it?`;
  if (notice.type === "message") return `Claude drafted an answer to the ${notice.from} family’s email ${notice.id}. What happens to it?`;
  return `Claude drafted a reply to ${notice.from}’s intake form ${notice.id}. What happens to it?`;
}

function Station({ shifts, onRecorded, onScene, progress, first, onProtocol }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onProtocol: () => void;
}) {
  const hand = useHandDay<Notice>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && hand.available);
  const [open, setOpen] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [tallies, setTallies] = useState<Tally[]>([]);
  const [event, setEvent] = useState<ScoreboardEvent | null>(null);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string; who?: string } | null>(null);
  const workRef = useRef<HTMLDivElement>(null);
  const board = useMemo(() => boardOf(tallies), [tallies]);
  const scene = useMemo(() => sceneOf(board, "Today's notices", event), [board, event]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  useEffect(() => { if (selected !== null) workRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [selected]);

  function start(asPractice: boolean) {
    const plan = hand.start(asPractice);
    setOpen(plan.tickets.map((_, index) => index));
    setSelected(null); setTallies([]); setEvent(null); setOutcome(null);
    setPhase("work");
  }

  function act(route: string) {
    if (!hand.plan || selected === null) return;
    const notice = hand.plan.tickets[selected].items[0];
    const result = hand.decide(selected, notice, route);
    const entry = tally(notice, route);
    setTallies((current) => [...current, entry]);
    setEvent(eventOf(entry, Date.now()));
    const note = result.correct ? undefined : pack.content.conceptNotes[notice.kind as Concept];
    setOutcome({ correct: result.correct, text: result.text, note: note?.note, who: note ? `${firstName(pack.people.why(notice.kind as Concept).name)}: ${note.title}.` : undefined });
    const remaining = open.filter((index) => index !== selected);
    setOpen(remaining);
    setSelected(null);
    if (remaining.length) return;
    hand.finish();
    window.setTimeout(() => setPhase("done"), 900);
  }

  const ticket = selected !== null && hand.plan ? hand.plan.tickets[selected] : null;
  const notice = ticket?.items[0];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!hand.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker person={pack.people.brief} styles={styles} text={hand.available ? (first ? pack.copy.first : "Forms, emails and board lines are waiting. Everything you send goes on the scoreboard.") : practiceDayLine("That's today's notices handled.")} />
      <div className={styles.actions}>
        {hand.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the notice station <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && hand.plan && <>
      <Scoreboard board={board} title="Today's notices" />
      {outcome && <p className={styles.outcome} data-correct={outcome.correct} aria-live="polite">{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
        <span><Glossed text={outcome.text} />{outcome.note && <><br /><em><strong>{outcome.who}</strong> <Glossed text={outcome.note} /></em></>}</span></p>}
      {phase === "work" && <>
        <div className={styles.queue} role="list" aria-label="Notices waiting">
          {open.map((index) => {
            const item = hand.plan!.tickets[index].items[0];
            return <button key={index} type="button" role="listitem" className={styles.queued} data-type={item.type} aria-pressed={selected === index} onClick={() => setSelected(index)}>
              <small>{item.type === "claim" ? "Board line" : item.type === "message" ? "Email" : "Form"}</small><strong>{noticeLabel(item)}</strong>
            </button>;
          })}
        </div>
        {ticket && notice ? <div className={styles.work} ref={workRef}>
          <NoticeCard notice={notice} who={ticket.customer} line={ticket.line} />
          <ActionPrompt>{stationPrompt(notice)}</ActionPrompt>
          <div className={styles.choices}>{actionsFor(notice).map(({ route, label, detail }) =>
            <button key={route} type="button" className={styles.choice} data-route={route} onClick={() => act(route)}><strong>{label}</strong><small>{detail}</small></button>)}
          </div>
        </div> : <p className={styles.muted}>{open.length} {open.length === 1 ? "notice is" : "notices are"} waiting. Pick one.</p>}
      </>}
    </>}

    {phase === "done" && hand.plan && hand.record && hand.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Handled right</dt><dd>{hand.record.correct}/{hand.record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{hand.record.counts?.stake ?? 0}</dd></div>
        <div><dt>Elena's follow-up</dt><dd>{hand.record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker person={pack.people.summary} styles={styles} text={hand.record.callbackMinutes ? pack.copy.closingSome(hand.record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={hand.plan} shifts={hand.saved} record={hand.record} onDone={hand.afterQuestions} noun="today's notices" />)}
      <div className={styles.actions}>
        {hand.firstCounted && <button className="button button-primary" type="button" onClick={onProtocol}>Write the pilot protocol <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { hand.reset(); setPhase("brief"); setOpen([]); setTallies([]); setEvent(null); setOutcome(null); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

// ---- The older panel: a day on the protocol, played onto the board ------------------------------------------------------

function useDayBoard(steps: readonly DayStep<Notice>[] | null, pace: number, title: string, onScene: (scene: RoomReaction | null) => void) {
  const playback = usePlayback(steps, pace);
  const board = useMemo(() => boardOfSteps(playback.done), [playback.done]);
  const event = useMemo(() => { const last = playback.done.at(-1); return eventOf(last && tallyOfStep(last), playback.shown); }, [playback.done, playback.shown]);
  const scene = useMemo(() => sceneOf(board, title, event, playback.finished ? "board" : "window"), [board, title, event, playback.finished]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  return { ...playback, board };
}

function StepLine({ step }: { step: DayStep<Notice> }) {
  const action = step.actions[0];
  const notice = action.item as Notice;
  const note = action.correct ? null : pack.content.conceptNotes[notice.kind];
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{noticeLabel(notice)}</strong> <span className={styles.muted}>{routeLabel(action.route)}</span>
    <p><Glossed text={action.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{firstName(pack.people.why(notice.kind).name)}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

// ---- The older panel, stage 2: the pilot protocol -----------------------------------------------------------------------

function Protocol({ initial, configured, onSave, onScene, onWeek, footer }: {
  initial: Record<string, string>;
  configured: boolean;
  onSave: (rules: Record<string, string>, run: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onWeek: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Record<string, string>>(pack.id, initial);
  const [steps, setSteps] = useState<readonly DayStep<Notice>[] | null>(null);
  const day = useDayBoard(steps, 800, "A normal pilot day", onScene);
  const complete = rulesComplete(anyPack, draft);
  const briefing = useBriefing("setup", !configured);
  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
  </>;

  function run() {
    const { result, run } = workDay<Notice>(anyPack, "normal", normalPilotDay(), byRules<Notice>(anyPack, draft));
    onSave(draft, run);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  if (!steps) return <div className={styles.body}>
    {guideCard}
    <ActionPrompt>For each kind of notice, choose what happens to it.</ActionPrompt>
    <article className={styles.protocol} aria-label="The pilot protocol">
      <p className={styles.protocolTitle}>Notice pilot · written protocol</p>
      {protocolSections.map(({ id, title, detail, kinds }) => <section key={id} className={styles.section}>
        <h3>{title}</h3>
        <p className={styles.muted}>{detail}</p>
        {kinds.map((kind) => {
          const { label, detail: when } = kindFor(kind);
          return <label key={kind} className={styles.rule} data-set={!!draft[kind] || undefined}>
            <span><strong>{label}</strong><small>{when}</small></span>
            <select value={draft[kind] ?? ""} onChange={(event) => setDraft({ ...draft, [kind]: event.target.value })}>
              <option value="" disabled>Choose what happens…</option>
              {pack.routes.map(({ id: route, label: name }) => <option key={route} value={route}>{name}</option>)}
            </select>
          </label>;
        })}
      </section>)}
    </article>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" disabled={!complete} onClick={run}>Run a normal pilot day on it <ArrowRight size={16} aria-hidden="true" /></button>
      {!complete && <p className={styles.muted}>Every line of the protocol needs a choice.</p>}
    </div>
    {footer}
  </div>;

  return <div className={styles.body}>
    {guideCard}
    <Scoreboard board={day.board} title="A normal pilot day" />
    <p className={styles.muted} aria-live="polite">{day.finished ? `A normal pilot day: ${steps.length - wrong.length} of ${steps.length} notices went the right way.` : `Claude is working through the day on your protocol… ${day.shown} of ${steps.length}`}</p>
    {!day.finished && <button className="button button-text" type="button" onClick={day.skip}><FastForward size={15} aria-hidden="true" /> Show the whole day</button>}
    {day.finished && <>
      {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step, index) => <StepLine key={index} step={step} />)}</ol>}
      <Speaker person={pack.people.setup} styles={styles} text={wrong.length
        ? `${wrong.length === 1 ? "One notice" : `${wrong.length} notices`} went the wrong way. Open each to see which line of the protocol sent it there, change it, and run the day again.`
        : "Every notice went the right way, and every line on the board is one we measured. The pilot week is when it counts: thirty notices, then the board goes to me."} />
      <div className={styles.actions}>
        {wrong.length
          ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the protocol</button>
          : <button className="button button-primary" type="button" onClick={onWeek}>Go to the pilot week <ArrowRight size={16} aria-hidden="true" /></button>}
        {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the protocol</button>}
      </div>
      {footer}
    </>}
  </div>;
}

// ---- The older panel, stage 3: the pilot week ---------------------------------------------------------------------------

function Week({ rules, heldDate, record, onScene, onProtocol, footer, onHeld }: {
  rules: Record<string, string>;
  heldDate: string | null;
  record: (run: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onProtocol: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [days, setDays] = useState<{ result: DayResult<Notice>; old: DayResult<Notice> } | null>(null);
  const day = useDayBoard(days?.result.steps ?? null, 420, "Pilot week", onScene);
  const pending = useBigDayRecord(day.finished, record, onHeld);
  const oldBoard = useMemo(() => days ? boardOfSteps(days.old.steps) : null, [days]);
  const limits = pack.day.limits;
  const briefing = useBriefing("bigDay", !heldDate);

  function start() {
    const { result, old, run } = workDay<Notice>(anyPack, "big", pilotWeek(), byRules<Notice>(anyPack, rules));
    pending.current = run;
    setDays({ result, old });
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!days} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!heldDate} />
  </>;
  if (!days) return <div className={styles.body}>
    {guideCard}
    <Speaker person={pack.people.bigDay} styles={styles} text={pack.day.brief} />
    {heldDate && <p className={styles.note}>Your protocol held the pilot week on {heldOn(heldDate)}. Run it again any time you change it.</p>}
    <ul className={styles.protocolSummary}>{pack.rules.kinds.map(({ id, label }) => <li key={id}><span>{label}</span><strong>{routeLabel(rules[id])}</strong></li>)}</ul>
    <p className={styles.kicker}>To hold the week</p>
    <ul className={styles.goalList}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Start the pilot week <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onProtocol}>Check the protocol first</button>
    </div>
    {footer}
  </div>;

  const { result } = days;
  const staff = day.done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = day.done.reduce((sum, step) => sum + step.spendCents, 0);
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Notices</dt><dd>{day.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Elena's time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
    </dl>
    <Scoreboard board={day.board} title="Pilot week" />
    {!day.finished && <>
      <ol className={styles.steps}>{day.done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={day.skip}><FastForward size={15} aria-hidden="true" /> Skip to Friday's review</button>
    </>}
    {day.finished && oldBoard && <>
      <p className={styles.kicker}>The week's board goes to Jordan</p>
      <Goals goals={result.goals} styles={styles} />
      <Speaker person={pack.people.brief} styles={styles} text={result.passed ? pack.day.held : pack.day.missed} />
      <table className={styles.compare}>
        <caption>The same thirty notices and three board lines</caption>
        <thead><tr><th scope="col" /><th scope="col">Your protocol</th><th scope="col">{pack.day.replacedName}</th></tr></thead>
        <tbody>
          <tr><th scope="row">Families misinformed</th><td>{day.board.misinformed}</td><td data-bad={oldBoard.misinformed > 0 || undefined}>{oldBoard.misinformed}</td></tr>
          <tr><th scope="row">Replies sent back</th><td>{day.board.sentBack}</td><td>{oldBoard.sentBack}</td></tr>
          <tr><th scope="row">Board lines measured</th><td>{day.board.lines.filter(({ state }) => state === "supported").length} of {day.board.lines.length}</td><td data-bad>{oldBoard.lines.filter(({ state }) => state === "supported").length} of {oldBoard.lines.length}</td></tr>
          <tr><th scope="row">The headline</th><td data-state={day.board.headline.state}>{day.board.headline.text}</td><td data-state={oldBoard.headline.state}>{oldBoard.headline.text}</td></tr>
          <tr><th scope="row">Elena's follow-up</th><td>{result.staffMinutes} min</td><td>{days.old.staffMinutes} min</td></tr>
        </tbody>
      </table>
      {!result.passed && <ol className={styles.steps}>{day.done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>}
      <div className={styles.actions}>
        {!result.passed && <button className="button button-primary" type="button" onClick={onProtocol}>Change the protocol</button>}
        <button className="button button-text" type="button" onClick={() => setDays(null)}><RotateCcw size={16} aria-hidden="true" /> Run the week again</button>
      </div>
      {footer}
    </>}
  </div>;
}
