"use client";

// Maplewood School's front office as a light table (lib/missions/light-table.ts), not a line at the counter. Claude drafts
// each reply to a family from the papers in the office's Claude Project and names the paper behind every line; the reply
// is a translucent sheet that arrives laid on the paper it cited (this year's bulletin, last year's bulletin, the
// newsletter draft, Claude's old drafts, the contractor's letter, the facilities email, the Late request policy,
// Felicia's decision notes). The learner slides it onto other papers and reads what each shows beneath each claim (the
// words line up and glow, a doubled ghost, the paper's own "not set" line, or nothing), then decides what the family
// hears. Stage 2 writes the send checklist the office's two aides follow, one page per thing the table can show, and runs
// a normal morning on it; stage 3 is enrollment week beside the old office, which sent every draft as written. The front
// office answers in 3D (lib/scene/light-table-room.ts). Layout A (the conversation box over the room) is the default;
// `?work=panel` keeps the older panel.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, RotateCcw, X } from "lucide-react";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { enrollmentTable as pack, deskPapers, matchingPaper, paperOf } from "../lib/missions/packs/enrollment-table";
import type { Concept, PaperId, ReplySheet, Route } from "../lib/missions/packs/enrollment-table";
import {
  answerLabel, answerOf, answersFor, arrivalShows, arrivesOn, checkedOn, citedOf, checklistComplete, checklistPages, checklistRows, decidedOf, enrollmentWeek,
  fatesFor, groupOf, lay, normalMorning, onPages, pageOf, pageOfKind, routeLabel, sceneOf, sheetScene, sourcesOf, sourceText,
} from "../lib/missions/light-table";
import type { Decided, LightTableScene, View } from "../lib/missions/light-table";
import { heldDay } from "../lib/missions/storage";
import type { MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { lightTablePoint } from "../lib/scene/light-table-room";
import { GlossaryScope, Glossed } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { byRules, ExamOffer, Goals, heldOn, MissionHeader, Speaker, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandStory } from "./missions/talk-hand";
import { Choices, Fields, metKinds, TalkDay, TalkPlan } from "./missions/plan-layouts";
import { useCaseControls } from "./missions/case-controls";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { dayLines, groupIssues, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import styles from "./light-table-desk.module.css";

const anyPack = pack as unknown as AnyPack;
type Stage = "table" | "checklist" | "week";
const stageIds = ["table", "checklist", "week"] as const;
const tabs: readonly (readonly [Stage, string, string])[] = [
  ["table", "The light table", "Open"], ["checklist", "The send checklist", "After your first day"], ["week", "Enrollment week", "After you write the checklist"],
];
const reaction = (lighttable: LightTableScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, lighttable });
const quoteOf = (sheet: ReplySheet) => sheet.claims.map(({ text }) => text).join(" ");

export function LightTableDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page enrollment week sent you back to change, so the checklist opens on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  const { state, shifts, setShifts, saveSetup } = useMissionData(anyPack);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const configured = checklistComplete(state?.rules);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, configured, !!heldDay(state), stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { table: true, checklist: counted > 0 || configured, week: configured };
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="lighttable-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="lighttable-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the light table" label="Light table stages" />
      {stage === "table" && <TalkTable shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured}
        stages={nav} onClose={onClose} onNext={() => setStage("checklist")} currentGuide={!!currentGuide} />}
      {stage === "checklist" && <TalkChecklist initial={state.rules} configured={configured} save={saveSetup} onScene={onScene} onWeek={() => setStage("week")}
        footer={progress?.(null)} stages={nav} shifts={shifts} focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "week" && configured && <TalkWeek rules={state.rules as Record<string, string>} held={heldDay(state)} save={saveSetup} onScene={onScene}
        onChecklist={(page) => { setPageFocus(page ?? null); setStage("checklist"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="lighttable-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="lighttable-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the light table" label="Light table stages" />
    {stage === "table" && <Table shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} onChecklist={() => setStage("checklist")} />}
    {stage === "checklist" && <Checklist initial={state.rules} configured={configured} save={saveSetup} onScene={onScene} onWeek={() => setStage("week")} footer={progress?.(null)} />}
    {stage === "week" && configured && <Week rules={state.rules as Record<string, string>} held={heldDay(state)} save={saveSetup} onScene={onScene} onChecklist={() => setStage("checklist")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A: the same three stages in the conversation box, with the light table in the room -------------------------
// What this mission keeps of its own (research/mission-map.md): laying the sheet is free exploration before the answer,
// on as many papers as the learner wants; the stamp is the only marker of authority; the wrong value shows doubled over
// the right one; and the families' fates are the result, by place, with the date they were told printed where they stand.

const jordan = pack.people.brief;
/** Where to look first, shared by the replies that look alike before laying, so the hint never tells them apart. */
const lookFirst = {
  fact: "Claude’s source is where it looked, not proof. Read its stamp, and check the line on this year’s bulletin.",
  exception: "The policy says who decides. Slide the reply onto Felicia’s notes: has she decided this one?",
  list: "Where did each line come from? Do they all trace to one paper, and is it still current?",
} as const;
/** The rule, per kind. Never the answer's label. */
const theRule: Record<Concept, string> = {
  supported: "When this year’s bulletin says the same, the line is supported. Taking it out or holding it costs the family a confirmed fact.",
  "signed-other": "This year’s bulletin isn’t the only paper that counts. A current letter signed by whoever owns the fact supports it too.",
  incorrect: "Claude’s citation doesn’t make a line right. When this year’s bulletin says something else, the family hears the bulletin’s version.",
  outdated: "A match counts only on a current paper: issued by whoever owns the fact, and not replaced since. Last year’s, or a draft, confirms nothing now.",
  unsupported: "If no current paper gives the date, it isn’t confirmed, however exact it sounds. No paper saying otherwise doesn’t make it true.",
  "draft-only": "A hope or a proposal isn’t the office’s word. The date waits until whoever owns it sets it.",
  decision: "Approving or refusing an exception is a decision. Only the person the policy names makes it, with the family’s reason.",
  decided: "Once the person who decides has signed a decision, it’s on paper like any other fact.",
  "copied-reply": "When every line traces to one old paper, fixing lines by hand leaves that paper in Claude’s Project, and a plain redraft can draw on it again. The old paper has to come out.",
};
/** The rule behind a right move, said after it. */
const rightRules: Record<Concept, string> = {
  supported: "It lines up on this year’s signed bulletin: supported, so it goes as written.",
  "signed-other": "The contractor signed it and owns the repair: a current signed source supports it, even with the bulletin silent.",
  incorrect: "Claude cited the bulletin, but the bulletin says otherwise, so the family hears the bulletin’s version.",
  outdated: "It lined up on a paper that isn’t current: a draft, or one that’s been replaced. Only the current paper counts.",
  unsupported: "No current paper gives it, so it stays out until it’s announced. Exact isn’t the same as sourced.",
  "draft-only": "A hope isn’t the office’s word, so the date waits until someone sets it.",
  decision: "Only Felicia decides exceptions. The family hears it’s with her, and she gets their reason.",
  decided: "Felicia already signed it, so the family hears her answer now.",
  "copied-reply": "Every date came from Claude’s old drafts. With them out of the Project, a redraft from this year’s bulletin fixes this reply and the next.",
};
/** The same, as the person who explains it says it after a move (Felicia explains exceptions, so she says "I"). */
const saidRules: Record<Concept, string> = {
  ...rightRules,
  decision: "Only I decide exceptions. The family hears it’s with me, and I get their reason.",
  decided: "I’d already signed it, so the family hears my answer now.",
};
/** Why a miss went wrong, short enough that the result stays on one screen (the pack's longer notes feed the debrief). */
const missNotes: Record<Concept, string> = {
  supported: "It lines up on this year’s signed bulletin, so it’s supported. Changing, holding or redrafting it only delays a confirmed fact.",
  "signed-other": "The bulletin is silent, but the contractor signed a current letter, and the repair is theirs. That supports it.",
  incorrect: "Claude cited the bulletin, and laid on it the date doubles. A citation is a pointer to check, not proof.",
  outdated: "It lines up on a paper that isn’t current, a draft or one that’s been replaced. On this year’s bulletin it doubles. Only the current paper counts, and asking Claude to double-check against the same files can pass it again.",
  unsupported: "No current paper gives this date. An exact date nobody gave is still unsupported: it stays out until it’s announced.",
  "draft-only": "Only a hope or a draft gives this date. Until whoever owns it sets it, it isn’t announced.",
  decision: "Approving or refusing an exception is mine to decide, with the family’s reason. The reply says it’s with me.",
  decided: "I’d already signed this one. The reply can give my answer; sending it back makes the family wait.",
  "copied-reply": "When every line traces to one old paper, fix the source: the old drafts come out of the Project, then Claude redrafts from this year’s bulletin.",
};
/** What to look for on each kind, said in the day's recap beside the open exam questions (never the rule, which would
 *  answer them). */
const clueOf: Record<Concept, string> = {
  supported: "Whether the paper a line glows on is current and signed.",
  "signed-other": "Who signed the paper, and whether the fact is theirs to set.",
  incorrect: "What this year’s bulletin shows under Claude’s date.",
  outdated: "Whether the paper a line glows on has been replaced.",
  unsupported: "Whether any current paper gives the date at all.",
  "draft-only": "Whether the paper is someone’s decision or only a hope.",
  decision: "Who the policy says decides, and whether they have.",
  decided: "Whether Felicia’s signed notes already hold the answer.",
  "copied-reply": "Whether every line traces back to one old paper.",
};
const practise: Record<Concept, string> = {
  supported: "a line the bulletin states", "signed-other": "a date a signed letter gives", decided: "an exception Felicia already signed",
  incorrect: "a date its own citation contradicts", outdated: "a date a replaced paper agrees with", unsupported: "a date no paper gives",
  "draft-only": "a date only a hope or a draft gives", decision: "an exception request", "copied-reply": "a reply copied from an old paper",
};
// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/enrollment-table.md §1; december-alignment.ts agrees).
const december = { "2.3": "2.2", "2.4": "2.3" } as const;
const skillCopy = { december, practise, rule: (concept: string) => rightRules[concept as Concept] };
// No spend on this day: the office works in a claude.ai Project (per-seat plans), so nothing is priced per reply.
const week: DayWords = { period: "for the week", spend: false };

/** Where an answer acts in the room, when it acts at a place (the answers in the box; the room only marks where). */
const placeOfRoute = (route: Route): RoomChoice["place"] => route === "felicia" ? { name: "Felicia’s desk", at: lightTablePoint("felicia") }
  : route === "claude" || route === "recheck" ? { name: "Claude’s tray", at: lightTablePoint("tray"), side: "down" } : undefined;
const keyOf = (sheet: ReplySheet) => `${sheet.id}·${sheet.family}`;
const papersBox = (sheet: ReplySheet) => [{ title: "What the family wrote", text: `“${sheet.asks}”` },
  ...deskPapers.map((paper) => ({ title: `${paper.title} · ${paper.stamp}`, text: paper.rule ?? paper.lines.map(({ text }) => text).join(" ") }))];
/** Stage 1 shows the cited passage without grading it. Stage 2 shows the reference outcome. */
function boxOf(sheet: ReplySheet, laid: readonly PaperId[], arrived = false): WorkModel["item"] {
  return {
    id: keyOf(sheet), kind: "Claude’s draft for " + sheet.to, headline: "“" + quoteOf(sheet) + "”", papersLabel: "Read all papers", papers: papersBox(sheet),
    lines: arrived ? [[sourcesOf(sheet).length > 1 ? "Claude’s sources" : "Claude’s source", sourceText(sheet) + ". " + arrivalShows(sheet)]]
      : sheet.claims.map((claim, i) => {
        const paper = paperOf(laid.at(-1) ?? citedOf(claim));
        const stamp = (sheet.claims.length > 1 ? (i + 1) + " · " : "") + paper.short + " · " + paper.stamp;
        return [stamp, lay(claim, paper.id).beneath ?? "No line on this subject."] as const;
      }),
  };
}

/** After an outdated line is fixed: the paper it came from is still in the Project. The learner chooses the step that
 *  stops the repeat (the exam's key for a stale file in knowledge); the table keeps the paper until whoever runs the
 *  Project takes it out, so the answer says to keep checking. */
function StaleFollowUp({ sheet }: { sheet: ReplySheet }) {
  const [picked, setPicked] = useState<"out" | "leave" | null>(null);
  const paper = sheet.claims.map((claim) => matchingPaper(claim, false)).find(Boolean);
  if (!paper) return null;
  return <div className={styles.followUp}>
    <p className={styles.followAsk}>The {paper.named} {paper.id === "last-term" ? "are" : "is"} still in the Project, so Claude can quote {paper.id === "last-term" ? "them" : "it"} again. What now?</p>
    {!picked ? <div className={styles.followChoices}>
      <button type="button" onClick={() => setPicked("out")}>Ask for {paper.id === "last-term" ? "them" : "it"} to come out of the Project</button>
      <button type="button" onClick={() => setPicked("leave")}>Leave {paper.id === "last-term" ? "them" : "it"}: this reply is fixed</button>
    </div> : <p className={styles.followResult} data-correct={picked === "out"}>{picked === "out"
      ? `Right. Jordan asks whoever runs the Project to take ${paper.id === "last-term" ? "them" : "it"} out. Until then, keep checking each reply on this year’s bulletin.`
      : `Not quite. The ${paper.named} would stay where Claude drafts from, so the next reply can repeat ${paper.id === "last-term" ? "them" : "it"}, and a double-check against the same files can pass ${paper.id === "last-term" ? "them" : "it"}. Taking the old paper out stops the repeat.`}</p>}
  </div>;
}

/** The doing (slide the reply onto any paper), then the answers to the question about this reply. */
function TableWork({ sheet, pick, question }: { sheet: ReplySheet; pick: (route: string, label: string) => void; question: string }) {
  const work = useCaseControls()!;
  const laid = work.edits.included.map(i => deskPapers[i].id);
  const on = laid.at(-1) ?? null;
  const { shown, folded } = answersFor(sheet);
  const choices = [...shown, ...folded];
  const short: Record<string, string> = { felicia: "Refer to Felicia", recheck: "Ask Claude to verify", claude: "Request a rewrite",
    keep: "Use this wording", correct: "Correct from bulletin", strike: "Say it’s unconfirmed" };
  const picker = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const selected = deskPapers.find(p => p.id === on);
  return <>
    <div className={styles.sources}>
      <button type="button" ref={picker} data-source-picker className={styles.sourceToggle} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Close sources" : selected ? "Compare another source" : "Check a source"}
        <span>{selected?.short ?? `${deskPapers.length} papers`}</span>
      </button>
    {open && <><div className={styles.slide} role="group" aria-label="Compare the reply with a source">
      {deskPapers.map((paper) => <button key={paper.id} type="button" className={styles.slidePaper} aria-pressed={on === paper.id}
        data-tried={(laid.includes(paper.id) && on !== paper.id) || undefined} title={paper.stamp} onClick={event => {
          event.currentTarget.closest("div")?.parentElement?.querySelector("button")?.focus({ preventScroll: true });
          const index = deskPapers.indexOf(paper);
          work.save({ ...work.edits, included: [...work.edits.included.filter(i => i !== index),index] });
          setOpen(false);
        }}>{paper.short}</button>)}
    </div>
      <details className="work-aid"><summary>Read the full papers</summary>
        {papersBox(sheet).map(({title,text}) => <p key={title}><strong>{title}</strong><br/>{text}</p>)}
      </details></>}
    </div>
    <RoomChoices preview={() => work.edits.included.length > 0 && <small data-copy>Evidence for this reply · {work.edits.included.map(i => deskPapers[i].short).join(", ")}</small>} key={sheet.id} name={question} original={shown} flag={{ label: "Compare sources", at: lightTablePoint("table") }}
      inspect={() => { setOpen(true); picker.current?.focus(); }}
      submit={route => ({ keep: `Send to ${sheet.to}`, correct: "Send correction", strike: "Leave out claim",
        felicia: "Refer to Felicia", recheck: "Ask for a check", claude: "Request new draft" })[route] ?? "Route reply"}
      choices={choices.map((entry) => ({ key: entry.key, label: groupOf(sheet) === "fact" ? short[entry.route] : entry.label, place: placeOfRoute(entry.route) }))}
      onPick={(key) => { const chosen = choices.find((entry) => entry.key === key)!; pick(chosen.route, chosen.label); }} />
  </>;
}

/** Stage 1 in the box: each reply on the table, the papers to slide it onto, and what the family hears. */
function TalkTable({ shifts, onRecorded, onScene, progress, first, stages, onClose, onNext, currentGuide }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; stages: StageNav; onClose: () => void; onNext: () => void; currentGuide: boolean;
}) {
  const story = useMemo<HandStory<ReplySheet>>(() => {
    const question = (sheet: ReplySheet) => groupOf(sheet) === "list" ? "What happens to this reply?" : `What should Claude’s reply tell ${sheet.to}?`;
    return {
      title: "The light table",
      open: "Open the light table",
      // Answers on show are labels only (each answers the question on its own); their details are on stage 2's pages.
      intro: "Check the source, then choose what to tell the family.",
      returning: "More replies are on the light table. Check where each one came from, then decide what the family hears.",
      conceptOf: (sheet) => sheet.kind,
      // The same person speaks for every reply, so the speaker never gives a kind away.
      speaker: (sheet) => ({ name: jordan.name, role: jordan.role, portrait: jordan.portrait, line: `${sheet.family} asks “${sheet.asks}” Reply due at noon.` }),
      box: (sheet, _ticket, edits) => boxOf(sheet, edits?.included.map(i => deskPapers[i].id) ?? []),
      question: sheet => sheet.claims.length === 1 && sheet.claims[0].subject === "proof" ? `What should ${sheet.to} bring?` : question(sheet),
      custom: ({ item, pick }) => <TableWork key={keyOf(item)} sheet={item} pick={pick} question={question(item)} />,
      hints: (sheet) => [lookFirst[groupOf(sheet)], theRule[sheet.kind]],
      rightRule: (concept) => saidRules[concept as Concept],
      clue: (concept) => clueOf[concept as Concept],
      missNote: (_sheet, concept) => missNotes[concept as Concept],
      watch: "Watch the room: it shows where the family went.",
      // A fixed outdated line still leaves its paper in the Project: the learner takes the step that stops the repeat.
      resultExtra: (sheet, _route, correct) => correct && sheet.kind === "outdated" ? <StaleFollowUp key={sheet.id} sheet={sheet} /> : undefined,
      readings: (done) => {
        const harmed = done.filter(({ item, route }) => pack.consequence(item, route as Route).stake).length;
        return harmed ? [{ label: "", value: `${harmed} told something wrong`, bad: true }] : [];
      },
      scene: ({ done, current, reviewing, base, edits }) => reaction(sceneOf(done.map(({ item, route }) => ({ sheet: item, route })),
        current && !reviewing ? (() => { const papers = edits.included.map(i => deskPapers[i].id); return sheetScene(current.item, papers.at(-1) ?? null, papers); })() : null,
        base + done.length, { mode: "hand", reviewing })),
      next: "Write the send checklist",
      // The recap gives clues while the exam questions are open, then the rules of the kinds played today (TalkHand).
      skills: skillCopy,
    };
  }, []);
  return <TalkHand<ReplySheet> pack={anyPack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={onScene} progress={progress}
    first={first} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

/** Each checklist page: Jordan's line, the question, the room's name for it, and a pointer back to the table. */
const pageWords: Record<string, { line: string; question: string; room: string; hint: string }> = {
  same: { line: "Most replies just repeat this year’s bulletin: the words line up and glow.",
    question: "A line glows on this year’s bulletin. What does the family hear?", room: "this year’s bulletin",
    hint: "Think of a line that glowed on this year’s bulletin. What would the family lose if it came out or waited?" },
  letter: { line: "Some facts aren’t in the bulletin at all. The gym’s reopening is the contractor’s to set.",
    question: "The bulletin is silent, but a current signed letter gives the date. What does the family hear?", room: "the contractor’s letter",
    hint: "Is this year’s bulletin the only current paper someone signed?" },
  otherwise: { line: "When a date doubles on this year’s bulletin, it doesn’t matter what Claude cited.",
    question: "This year’s bulletin shows a different date. What does the family hear?", room: "the two bulletins",
    hint: "Laid on this year’s bulletin, which value showed through underneath?" },
  nowhere: { line: "Families plan childcare around these dates. A guess leaves them waiting for a day nobody set.",
    question: "No current paper gives the date. What does the family hear?", room: "the inner doorway",
    hint: "Think of the families waiting at the inner doorway. What were they told, and had anyone set that day?" },
  exceptions: { line: "Late applications, boundary requests and fee waivers are Felicia’s. Once she’s signed one, it’s settled.",
    question: "A family asks for an exception. What do they hear?", room: "Felicia’s desk",
    hint: "Read the Late request policy’s rule, then Felicia’s notes. Which one says it’s settled?" },
  copied: { line: "Sometimes every date in a reply comes from one old paper. Forty more replies go out this week.",
    question: "Every date lines up on Claude’s old drafts. What happens to the reply?", room: "Claude’s tray",
    hint: "If Jordan fixes these by hand, which paper does Claude draft the next reply from?" },
};
/** An example under a row whose kind the day by hand hasn't shown yet. */
const rowExample: Partial<Record<Concept, string>> = {
  incorrect: "For example, “Bus sign-up closes August 18.” The bulletin says August 15.",
  outdated: "For example, “New applications close May 29.” It lines up only on last year’s bulletin.",
  unsupported: "For example, “The east wing reopens on June 2.” The bulletin says no day is set.",
  "draft-only": "For example, “The music room reopens on November 1.” Only the facilities email says so.",
  decision: "For example, “Your late application has been approved.” Felicia hasn’t decided it.",
  decided: "For example, “Your late application was approved on Tuesday.” Felicia’s signed note says so.",
};
const kindLabel = (kind: Concept) => pack.rules.kinds.find(({ id }) => id === kind)!.label;
const optionsOf = (page: (typeof checklistPages)[number]) => page.options.map((route) => {
  const entry = answerOf(page.group, route)!;
  return { id: route, label: entry.label, detail: entry.detail };
});
/** Which page a failure points back to, and what that page said. */
const blameOf = (rules: Partial<Record<string, string>>) => (step: DayStep<ReplySheet>) => {
  const kind = (step.actions[0].item as ReplySheet).kind;
  const page = pageOf(pageOfKind[kind]);
  return { setting: page.id, because: `Your checklist said: “${kindLabel(kind)}” → ${answerLabel(page.group, rules[kind] ?? "")}.` };
};
/** The room while a day runs on the checklist: the latest reply laid on the paper its page is about. */
function sceneOfRun(done: readonly DayStep<ReplySheet>[], shown: number, mode: "checklist" | "week", view: View | null): LightTableScene {
  const decided = decidedOf(done);
  const latest = decided.at(-1)?.sheet;
  return sceneOf(decided, latest ? sheetScene(latest, checkedOn(latest)) : null, shown, { mode, view });
}

/** Stage 2 in the box: the send checklist, one page per thing the table can show. */
function TalkChecklist({ initial, configured, save, onScene, onWeek, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Partial<Record<string, string>>; configured: boolean; save: (raw: string, rules: Record<string, string>, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void; onWeek: () => void; footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>;
  focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  // Opens on what you saved before, narrowed to what each page offers (a choice a page no longer offers opens blank).
  const [draft, setDraft] = useSetupDraft<Partial<Record<Concept, Route>>>(pack.id, () => onPages(initial));
  const changed = useMemo(() => new Set(checklistPages.filter((page) => page.kinds.some((kind) => initial[kind] && !page.options.includes(initial[kind] as Route))).map(({ id }) => id)), [initial]);
  const [viewing, setViewing] = useState<View | null>(checklistPages[0].view);
  const [ran, setRan] = useState<{ rules: Record<string, string>; result: DayResult<ReplySheet> } | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 650);
  const scene = useMemo(() => ran ? sceneOfRun(playback.done, playback.shown, "checklist", null) : sceneOf([], null, 0, { mode: "checklist", view: viewing }),
    [ran, playback.done, playback.shown, viewing]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const view = useCallback((id: string) => setViewing(pageOf(id).view), []);
  // Kinds met on any day, practice days included: their examples are left out.
  const metSet = useMemo(() => metKinds(shifts), [shifts]);
  const met = (kind: Concept) => metSet.has(kind);
  const set = (kind: Concept, route: Route) => setDraft((before) => ({ ...before, [kind]: route }));

  function run() {
    if (!checklistComplete(draft)) return;
    const rules = draft as Record<string, string>;
    const { result, run: saved } = workDay<ReplySheet>(anyPack, "normal", normalMorning(), byRules<ReplySheet>(anyPack, rules));
    save("", rules, saved);
    setRan({ rules, result });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const harmed = playback.done.reduce((sum, step) => sum + step.stake, 0);
  const job = anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The send checklist" stages={stages} job={job} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={view}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Run a normal morning", rerun: "Run the morning again", next: "Go to enrollment week", skip: "Show the whole morning", today: "The old office", room: "In the room", change: "Change the checklist" }}
      settings={checklistPages.map((page) => {
        const words = pageWords[page.id];
        const single = page.kinds.length === 1;
        const kind = page.kinds[0];
        const sample = pack.rules.kinds.find(({ id }) => id === kind)?.sample;
        return {
          id: page.id, name: page.name, kinds: page.kinds, room: words.room, question: words.question, hints: [words.hint],
          line: changed.has(page.id) ? `${words.line} Your old checklist had another choice here.` : words.line,
          skill: { code: kit.objectiveOf(kind), name: kit.tag(kind).name },
          options: single ? optionsOf(page) : [],
          picked: single ? draft[kind] ?? "" : page.kinds.every((entry) => draft[entry]) ? "set" : "",
          today: single ? "keep" : undefined,
          // The example is the reply and its source only; the papers stay on the table.
          sample: single && !met(kind) && sample ? { ...boxOf(sample, [arrivesOn(sample)], true), papers: [] } : undefined,
          custom: single ? undefined : <Fields>{page.kinds.map((entry) => <Fragment key={entry}>
            <Choices label={kindLabel(entry)} value={(draft[entry] ?? "") as Route} options={optionsOf(page).map(({ id, label }) => ({ id, label }))} today="keep" onChange={(route) => set(entry, route)} />
            {!met(entry) && rowExample[entry] && <p className={styles.rowExample}>{rowExample[entry]}</p>}
          </Fragment>)}</Fields>,
        };
      })}
      onPick={(id, route) => set(pageOf(id).kinds[0], route as Route)}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: [...(harmed ? [{ label: "", value: `${harmed} told something wrong`, bad: true }] : []),
          { label: "Felicia’s stack", value: `${scene.heldMinutes} min` }],
        say: !playback.finished ? "The office aides are checking a normal morning on your checklist. Watch where each family goes."
          : wrong.length ? `A normal morning: ${ran.result.correct} of ${ran.result.served} families heard the right thing. Each page that sent one the wrong way is below.`
          : "Every family heard what the current papers say, and Felicia only got what’s hers. Enrollment week is when it counts." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, checklistPages.map(({ id }) => id), blameOf(ran.rules)) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onWeek} progress={footer} />
  </>;
}

/** Stage 3 in the box: a guess, enrollment week as one line while the families walk, and what it proved. */
function TalkWeek({ rules, held, save, onScene, onChecklist, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  rules: Record<string, string>; held: MissionRun | null; save: (raw: string, rules: Record<string, string>, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void; onChecklist: (page?: string) => void; footer?: ReactNode; onHeld?: () => void;
  stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [days, setDays] = useState<{ result: DayResult<ReplySheet>; old: DayResult<ReplySheet> } | null>(null);
  const playback = usePlayback(days?.result.steps ?? null, 450);
  const record = useCallback((saved: MissionRun) => save("", rules, saved), [save, rules]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const scene = useMemo(() => sceneOfRun(playback.done, playback.shown, "week", null), [playback.done, playback.shown]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const felicia = pack.people.bigDay;
  const staff = "Felicia’s time";
  function start() {
    const day = workDay<ReplySheet>(anyPack, "big", enrollmentWeek(), byRules<ReplySheet>(anyPack, rules));
    pending.current = day.run;
    setDays({ result: day.result, old: day.old });
  }
  const latest = playback.done.at(-1);
  // There is one limit this week (no spend), so the guess is whether Felicia's time holds, not which limit comes closest.
  const guesses = [
    { id: "holds", label: "Her time holds", detail: `Under ${limits.staffMinutes} minutes for the week` },
    { id: "over", label: "Her time runs out", detail: "Calls back and her stack go over" },
  ];
  const finished = days && playback.finished ? (() => {
    const { result, old } = days;
    const holds = result.staffMinutes <= limits.staffMinutes;
    return {
      passed: result.passed,
      headline: old.stake > 0 && result.stake === 0
        ? <>The old office sent {old.stake} families a wrong date, an unset date or a decision Felicia never made. Your checklist sent none.</>
        : <>Your checklist held enrollment week.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} heard the right thing` }, ...dayLines(result.steps, limits, staff, "told something wrong", week)],
      old: `The old office on the same week: ${old.correct} of ${old.served} replies right and ${old.staffMinutes} minutes of calls back, against Felicia’s ${limits.staffMinutes}.`,
      guess: guess ? { right: (guess === "holds") === holds, text: `Felicia used ${result.staffMinutes} of her ${limits.staffMinutes} minutes.` } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, checklistPages.map(({ id }) => id), blameOf(rules)),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!days} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Enrollment week" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={week}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(checklistPages.map(({ id, name }) => [id, name]))}
      words={{ running: "Enrollment week. The office aides are working through every reply on your checklist.", skip: "Skip to Friday", again: "Run the week again",
        goals: "To hold the week", plan: "Your send checklist", change: "Change the checklist",
        guess: `Before the week runs: will Felicia’s ${limits.staffMinutes} minutes be enough?`, guessNote: "A guess, not a score. Picking one starts the week." }}
      person={{ name: felicia.name, role: felicia.role, portrait: felicia.portrait, line: finished ? (finished.passed ? pack.day.held : pack.day.missed) : pack.day.brief }}
      before={days ? null : { goals: goalLabels(anyPack),
        // One line per row of the checklist (nine), so each answer sits beside what it answers and the list folds.
        plan: checklistPages.flatMap((page) => page.kinds.map((kind) => ({ name: page.kinds.length > 1 ? kindLabel(kind) : page.name, value: answerLabel(page.group, rules[kind]) }))),
        note: held ? `Your checklist held enrollment week on ${heldOn(held.date)}. Run it again any time you change it.` : undefined,
        guesses, onGuess: (id) => { setGuess(id); start(); } }}
      running={days && !playback.finished ? { lines: dayLines(playback.done, limits, staff, "told something wrong", week), shown: playback.shown, total: days.result.served,
        latest: latest ? `${latest.customer.name}: ${latest.actions[0].text}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setDays(null); setGuess(null); }} onPlan={onChecklist} progress={footer} />
  </>;
}

// ---- The older panel (`?work=panel`) ----------------------------------------------------------------------------------

/** A claim's sentence with its value marked, as it reads on the sheet (and laid over a paper, how it shows there). */
function ClaimText({ text, value, overlay, ghost }: { text: string; value: string; overlay?: string | null; ghost?: string | null }) {
  const at = text.indexOf(value);
  const mark = <span className={styles.value} data-overlay={overlay ?? undefined}>
    {at < 0 ? text : value}
    {overlay === "different" && ghost && <span className={styles.ghost} aria-hidden="true">{ghost}</span>}
  </span>;
  return at < 0 ? mark : <>{text.slice(0, at)}{mark}{text.slice(at + value.length)}</>;
}

/** The family's message and Claude's reply, the translucent sheet. */
function SheetCard({ sheet }: { sheet: ReplySheet }) {
  return <article className={styles.sheetCard}>
    <p className={styles.kicker}>{sheet.family} wrote</p>
    <p className={styles.asks}>“{sheet.asks}”</p>
    <div className={styles.acetate} aria-label={`Claude’s reply to ${sheet.to}`}>
      <p className={styles.acetateHead}>Claude → {sheet.to}</p>
      {sheet.claims.map((claim) => <p key={claim.text} className={styles.claim}><ClaimText text={claim.text} value={claim.value} /></p>)}
    </div>
  </article>;
}

/** The light table: the sheet laid on one paper, and what that paper shows beneath each claim. */
function TableView({ sheet, paper }: { sheet: ReplySheet; paper: PaperId | null }) {
  if (!paper) return <div className={styles.table} data-empty><p className={styles.tableEmpty}>The sheet is hovering over the table. Lay it on a paper to see what lies beneath.</p></div>;
  const under = paperOf(paper);
  return <div className={styles.table} aria-live="polite">
    <p className={styles.tableHead}><strong>{under.title}</strong><span className={styles.stamp}>{under.stamp}</span></p>
    {sheet.claims.map((claim) => {
      const laid = lay(claim, paper);
      const caption = laid.overlay === "same" ? "Lines up: this paper says the same."
        : laid.overlay === "different" ? `Doubled: this paper says “${laid.ghost}”.`
          : laid.overlay === "rule" ? "Only Felicia decides this. The policy’s rule:"
            : laid.overlay === "unset" ? "Says no day is set. The paper’s line:"
            : laid.beneath ? "Nothing lines up beneath it. The paper’s line:" : "Nothing beneath it: this paper doesn’t mention it.";
      return <div key={claim.text} className={styles.overlay} data-overlay={laid.overlay}>
        <p className={styles.claim}><ClaimText text={claim.text} value={claim.value} overlay={laid.overlay} ghost={laid.ghost} /></p>
        <p className={styles.caption}>{caption}{laid.beneath && laid.overlay !== "same" && laid.overlay !== "different" && <> <q>{laid.beneath}</q></>}</p>
      </div>;
    })}
  </div>;
}

/** Where the families are, as the room shows them, in one line under the work. */
function Tally({ scene }: { scene: LightTableScene }) {
  return <dl className={styles.tally} aria-label="Where the families are">
    <div><dt>Through the door</dt><dd>{scene.through}</dd></div>
    <div data-bad={scene.shut.length > 0 || undefined}><dt>At the shut door</dt><dd>{scene.shut.length}</dd></div>
    <div data-bad={scene.waiting.length > 0 || undefined}><dt>Waiting at repairs</dt><dd>{scene.waiting.length}</dd></div>
    <div data-bad={scene.unwound > 0 || undefined}><dt>At Felicia’s desk</dt><dd>{scene.unwound}</dd></div>
    <div><dt>Felicia’s stack</dt><dd>{scene.held} · {scene.heldMinutes} min</dd></div>
    <div><dt>Callback bench</dt><dd>{scene.callback}</dd></div>
    <div><dt>Back to Claude</dt><dd>{scene.redraft}</dd></div>
  </dl>;
}

function StepLine({ step, rules }: { step: DayStep<ReplySheet>; rules?: Record<string, string> }) {
  const action = step.actions[0];
  const sheet = action.item as ReplySheet;
  const note = step.correct ? null : pack.content.conceptNotes[sheet.kind];
  const kind = pack.rules.kinds.find(({ id }) => id === sheet.kind);
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{sheet.family}</strong> <span className={styles.muted}>· {routeLabel(action.route)}</span>
    <p><Glossed text={action.text} /></p>
    {note && <details><summary>Why</summary>
      <p><strong>{pack.people.why(sheet.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p>
      {rules && kind && <p className={styles.muted}>Your checklist, “{kind.label}”: {routeLabel(rules[kind.id])}.</p>}
    </details>}
  </li>;
}

// ---- Stage 1: the light table, by hand ----------------------------------------------------------------------------------

function Table({ shifts, onRecorded, onScene, progress, first, onChecklist }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onChecklist: () => void;
}) {
  const day = useHandDay<ReplySheet>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && day.available);
  const [open, setOpen] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [tried, setTried] = useState<Record<number, PaperId[]>>({});
  const [decided, setDecided] = useState<Decided[]>([]);
  const [run, setRun] = useState(0);
  const [last, setLast] = useState<{ correct: boolean; text: string; fate: string; note?: { who: string; title: string; text: string } } | null>(null);
  const sheet = day.plan && selected !== null ? day.plan.tickets[selected].items[0] : null;
  const laidOn = selected !== null ? tried[selected] ?? [] : [];
  const paper = laidOn.at(-1) ?? null;
  const scene = useMemo(() => sceneOf(decided, sheet ? sheetScene(sheet, paper) : null, run), [decided, sheet, paper, run]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);

  function start(practice: boolean) {
    const plan = day.start(practice);
    setOpen(plan.tickets.map((_, index) => index));
    setSelected(0); setTried({}); setDecided([]); setLast(null);
    setPhase("work");
  }

  function layOn(id: PaperId) {
    if (selected === null) return;
    setTried((current) => ({ ...current, [selected]: [...(current[selected] ?? []).filter((paperId) => paperId !== id), id] }));
  }

  function decide(route: string) {
    if (selected === null || !sheet) return;
    const outcome = day.decide(selected, sheet, route);
    const note = outcome.correct ? undefined : { who: pack.people.why(sheet.kind).name.split(" ")[0], title: pack.content.conceptNotes[sheet.kind].title, text: pack.content.conceptNotes[sheet.kind].note };
    setDecided((done) => [...done, { sheet, route }]);
    setRun((count) => count + 1);
    setLast({ correct: outcome.correct, text: outcome.text, fate: routeLabel(route), note });
    const remaining = open.filter((index) => index !== selected);
    setOpen(remaining);
    setSelected(remaining[0] ?? null);
    if (remaining.length) return;
    day.finish();
    setPhase("done");
  }

  const ticket = day.plan && selected !== null ? day.plan.tickets[selected] : null;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!day.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker styles={styles} person={pack.people.brief} text={day.available ? (first ? pack.copy.first : "More replies are waiting on the light table.") : practiceDayLine("Today’s replies are checked.")} />
      <div className={styles.actions}>
        {day.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the light table <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase === "work" && day.plan && <>
      <div className={styles.chips} role="group" aria-label={pack.copy.itemsLabel}>
        {open.map((index) => <button key={index} type="button" className={styles.chip} aria-pressed={selected === index} onClick={() => setSelected(index)}>{day.plan!.tickets[index].customer}</button>)}
      </div>
      {last && <div className={styles.outcome} data-correct={last.correct} aria-live="polite">
        <p className={styles.outcomeHead}>{last.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />} {last.fate}</p>
        <p><Glossed text={last.text} /></p>
        {last.note && <p className={styles.note}><strong>{last.note.who}: {last.note.title}.</strong> <Glossed text={last.note.text} /></p>}
      </div>}
      {sheet && ticket && <div className={styles.work}>
        <SheetCard sheet={sheet} />
        <TableView sheet={sheet} paper={paper} />
        <ActionPrompt>Which paper do you lay Claude’s reply to {sheet.to} on?</ActionPrompt>
        <div className={styles.papers} role="group" aria-label="Papers on the light table">
          {deskPapers.map((entry) => <button key={entry.id} type="button" className={styles.paper} aria-pressed={paper === entry.id} data-tried={laidOn.includes(entry.id) || undefined} onClick={() => layOn(entry.id)}>
            <strong>{entry.title}</strong><small>{entry.stamp}</small>
          </button>)}
        </div>
        <ActionPrompt>{sheet.family} will act on this reply. What happens to it?</ActionPrompt>
        <div className={styles.fates} role="group" aria-label={pack.copy.routesLabel}>
          {fatesFor(sheet).map(({ id, label, hint }) => <button key={id} type="button" className={styles.fate} data-route={id} disabled={!laidOn.length} onClick={() => decide(id)}>
            <strong>{label}</strong><small>{hint}</small>
          </button>)}
        </div>
        {!laidOn.length && <p className={styles.muted}>Lay the sheet on at least one paper first.</p>}
      </div>}
      {decided.length > 0 && <Tally scene={scene} />}
    </>}

    {phase === "done" && day.plan && day.record && day.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Replies handled right</dt><dd>{day.record.correct}/{day.record.served}</dd></div>
        <div><dt>{pack.copy.stakeLabel}</dt><dd>{day.record.counts?.stake ?? 0}</dd></div>
        <div><dt>Calls back owed</dt><dd>{day.record.callbackMinutes} min</dd></div>
      </dl>
      <Tally scene={scene} />
      <Speaker styles={styles} person={pack.people.summary} text={day.record.callbackMinutes ? pack.copy.closingSome(day.record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={day.plan} shifts={day.saved} record={day.record} onDone={day.afterQuestions} noun="today’s replies" />)}
      <div className={styles.actions}>
        {day.firstCounted && <button className="button button-primary" type="button" onClick={onChecklist}>Write the send checklist <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { day.reset(); setPhase("brief"); setDecided([]); setSelected(null); setLast(null); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

/** Plays a day's replies into the room, one family at a time. */
function useDayInRoom(steps: readonly DayStep<ReplySheet>[] | null, pace: number, onScene: (scene: RoomReaction | null) => void) {
  const playback = usePlayback(steps, pace);
  const decided = useMemo(() => decidedOf(playback.done), [playback.done]);
  const scene = useMemo(() => sceneOf(decided, null, playback.shown), [decided, playback.shown]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  return { ...playback, scene };
}

// ---- Stage 2: the send checklist ------------------------------------------------------------------------------------------

function Checklist({ initial, configured, save, onScene, onWeek, footer }: {
  initial: Partial<Record<string, string>>;
  configured: boolean;
  save: (raw: string, rules: Record<string, string>, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onWeek: () => void;
  footer?: ReactNode;
}) {
  // Opens on what you saved before, or blank: never on a filled-in answer.
  const [draft, setDraft] = useSetupDraft<Partial<Record<string, string>>>(pack.id, () => Object.fromEntries(checklistRows.flatMap(({ id, options }) =>
    options.some((option) => option.id === initial[id]) ? [[id, initial[id] as string]] : [])));
  const [steps, setSteps] = useState<readonly DayStep<ReplySheet>[] | null>(null);
  const [ran, setRan] = useState<Record<string, string> | null>(null);
  const playback = useDayInRoom(steps, 650, onScene);
  const complete = checklistComplete(draft);
  const briefing = useBriefing("setup", !configured);

  function play() {
    if (!checklistComplete(draft)) return;
    const rules = draft as Record<string, string>;
    const { result, run } = workDay<ReplySheet>(anyPack, "normal", normalMorning(), byRules<ReplySheet>(anyPack, rules));
    save("", rules, run);
    setRan(rules);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  const written = checklistRows.filter(({ id }) => draft[id]).length;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <ActionPrompt>For each kind of claim, pick what happens before a reply goes out.</ActionPrompt>
      <div className={styles.checklist}>
        <p className={styles.checklistTitle}>Send checklist<small>The office aides check every reply against it before it leaves the front office</small></p>
        {checklistRows.map((row) => <fieldset key={row.id} className={styles.row}>
          <legend><strong>{row.label}</strong><small>{row.detail}</small></legend>
          <p className={styles.example}>For example, to {row.sample.to}: “{quoteOf(row.sample)}”</p>
          <div className={styles.options} role="radiogroup" aria-label={row.label}>
            {row.options.map((option) => <button key={option.id} type="button" role="radio" aria-checked={draft[row.id] === option.id} onClick={() => setDraft((current) => ({ ...current, [row.id]: option.id }))}>
              {option.label}
            </button>)}
          </div>
        </fieldset>)}
      </div>
      <div className={styles.actions}>
        <button className="button button-primary" type="button" disabled={!complete} onClick={play}>Run a normal morning <ArrowRight size={16} aria-hidden="true" /></button>
        <p className={styles.muted}>{complete ? "The office aides follow this checklist from now on." : `${written} of ${checklistRows.length} lines written.`}</p>
      </div>
      {footer}
    </>}
    {steps && ran && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal morning: ${steps.length - wrong.length} of ${steps.length} families heard the right thing.` : `The office aides are checking replies on your checklist… ${playback.shown} of ${steps.length}`}</p>
      <Tally scene={playback.scene} />
      <ol className={styles.steps}>{playback.done.slice().reverse().map((step) => <StepLine key={(step.actions[0].item as ReplySheet).id} step={step} rules={ran} />)}</ol>
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole morning</button>}
      {playback.finished && <>
        <Speaker styles={styles} person={pack.people.setup} text={wrong.length ? `${wrong.length === 1 ? "One family" : `${wrong.length} families`} went the wrong way. Open each to see the line that sent them there, change it, and run the morning again.` : "Every family heard what the papers in force say, and Felicia only got what’s hers. Enrollment week is when it counts."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the checklist</button>
            : <button className="button button-primary" type="button" onClick={onWeek}>Go to enrollment week <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the checklist</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

// ---- Stage 3: enrollment week ---------------------------------------------------------------------------------------------

function Week({ rules, held, save, onScene, onChecklist, footer, onHeld }: {
  rules: Record<string, string>;
  held: MissionRun | null;
  save: (raw: string, rules: Record<string, string>, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onChecklist: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<ReplySheet> | null>(null);
  const [old, setOld] = useState<DayResult<ReplySheet> | null>(null);
  const playback = useDayInRoom(result?.steps ?? null, 450, onScene);
  const record = useCallback((saved: MissionRun) => save("", rules, saved), [save, rules]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const briefing = useBriefing("bigDay", !held);

  function start() {
    const day = workDay<ReplySheet>(anyPack, "big", enrollmentWeek(), byRules<ReplySheet>(anyPack, rules));
    pending.current = day.run;
    setOld(day.old); setResult(day.result);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker styles={styles} person={pack.people.bigDay} text={pack.day.brief} />
    {held && <p className={styles.note}>Your checklist held enrollment week on {heldOn(held.date)}. Run it again any time you change it.</p>}
    <ul className={styles.ruleSummary} aria-label="Your send checklist">{checklistRows.map((row) => <li key={row.id}><small>{row.label}</small>{routeLabel(rules[row.id])}</li>)}</ul>
    <p className={styles.kicker}>To hold the week</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Run enrollment week <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onChecklist}>Check the send checklist first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const stake = done.reduce((sum, step) => sum + step.stake, 0);
  const limits = pack.day.limits;
  const rows: readonly [string, (day: DayResult<ReplySheet>) => string][] = [
    ["Families who heard the right thing", (day) => `${day.correct}/${day.served}`],
    ["Wrong or unset dates, unmade decisions", (day) => String(day.stake)],
    ["Felicia’s minutes", (day) => `${day.staffMinutes} min`],
    ["Claude spend", (day) => formatCents(day.spendCents)],
  ];
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Families</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Felicia’s time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={stake > 0 || undefined}><dt>Wrong or unmade</dt><dd>{stake}</dd></div>
    </dl>
    <Tally scene={playback.scene} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={(step.actions[0].item as ReplySheet).id} step={step} rules={rules} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to Friday</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals} styles={styles} />
      {old && <table className={styles.compare}>
        <caption>The same week, side by side</caption>
        <thead><tr><th scope="col"></th><th scope="col">Your checklist</th><th scope="col">{pack.day.replacedName}</th></tr></thead>
        <tbody>{rows.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value(result)}</td><td>{value(old)}</td></tr>)}</tbody>
      </table>}
      <Speaker styles={styles} person={pack.people.bigDay} text={result.passed ? pack.day.held : pack.day.missed} />
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 8).map((step) => <StepLine key={(step.actions[0].item as ReplySheet).id} step={step} rules={rules} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the week again</button>
          : <><button className="button button-primary" type="button" onClick={onChecklist}>Change the checklist</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the week again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
