"use client";

// Jefferson Market Hall as lanes against a clock (lib/missions/market-lanes.ts), not a line of people. Every vendor's
// slip comes in at the intake and goes down a lane: the counter (post it now), the batch cart, back to Claude with the
// check's message, Paul's review table, the docket cabinet or the example board. Paul's clock runs on every minute the
// desk costs him, and at close the ledger reconciles or it doesn't. Then you set the closing plan (seven settings, one a
// page) and Saturday close runs on it: thirty vendors, the clock, the budget, the ledger. The hall answers in 3D
// (lib/scene/lanes-room.ts). Brief: research/mission-briefs/market-close.md.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { MissionHeader, Speaker as KitSpeaker } from "./missions/mission-frame";
import { ArrowRight, Check, Clock, FastForward, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels, replacedRules, rulesComplete, runDay } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep, Rules } from "../lib/missions/kit";
import { kindOf, lineFor, marketClose as pack, money, owns, segmentOf, slipFor } from "../lib/missions/packs/market-close";
import type { Concept, Route, Slip } from "../lib/missions/packs/market-close";
import {
  blameOf, clockCost, clockLabel, handSlots, laneFor, lanes, ledgerForStep, ledgerRow, normalEvening, oldDesk, oldPlan, paintedBefore, pathFor,
  pathForStep, planLine, planPages, planToRules, playLanes, readPlan, reviewMinutes, rulesToPlan, saturdayClose, saturdaySlots,
  sceneOfSteps, settingOrder,
} from "../lib/missions/market-lanes";
import type { LanePlan, LedgerRow, Setting } from "../lib/missions/market-lanes";
import { heldDay, tallyOf } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts, localDate, nextShiftNumber, planShift, proofFor, recordShift, shiftAvailableToday } from "../lib/shifts/engine";
import type { Decision, ProofQuestion, ShiftContent, ShiftPlan, ShiftState } from "../lib/shifts/engine";
import { readShiftState, saveShiftState } from "../lib/shifts/storage";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import type { LanesScene } from "../lib/scene/lanes-room";
import { lanesPoint } from "../lib/scene/lanes-room";
import { GlossaryScope, Glossed, TermLabel } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { heldOn, useBigDayRecord, useMissionData, usePlayback as useKitPlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSample } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { closestLimit, dayLines, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import { arranged } from "../lib/missions/arrange";
import { renderCode } from "./shift-panel";
import styles from "./market-lanes-desk.module.css";

type Stage = "closing" | "plan" | "saturday";
const stageIds = ["closing", "plan", "saturday"] as const;
const content = pack.content as unknown as ShiftContent<string, Slip>;
const anyPack = pack as unknown as AnyPack;
/** The closing plan, saved as itself (the per-kind rules it amounts to are saved beside it for the shared kit). */
const setupKey = "certcity.shift.v1.market-close-plan";
const stateWord: Record<LedgerRow["state"], string> = { matches: "Matches", held: "With Paul", batch: "In batch", off: "Off", late: "Follow-up" };
const reaction = (scene: LanesScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, lanes: { ...scene, ledger: { ...scene.ledger, rows: scene.ledger.rows.slice(-12) } } });
const sceneOf = reaction;
const ledgerLines = (rows: readonly LedgerRow[]) => rows.map(({ vendor, state }) => ({ label: vendor, state }));
const tabs: readonly (readonly [Stage, string, string])[] = [["closing", "Closing time", "Open"], ["plan", "The closing plan", "After your first close"], ["saturday", "Saturday close", "After you set the plan"]];

export function MarketLanesDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The setting Saturday sent you back to change, so the plan opens on it.
  const [settingFocus, setSettingFocus] = useState<string | null>(null);
  const { state, save, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, setupKey);
  // A plan saved on this desk, or (for a learner who painted the lanes before the closing plan existed) the nearest plan
  // to that painting, so nobody's Saturday locks or unlocks unexpectedly.
  const plan = useMemo(() => readPlan(setup) ?? (state && paintedBefore(state.rules) ? rulesToPlan(state.rules) : null), [setup, state]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const talk = talkLayout();
  const configured = talk ? !!plan : rulesComplete(anyPack, state?.rules);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, configured, !!heldDay(state), stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  const savePlan = useCallback((next: LanePlan, run?: MissionRun) => saveSetup(JSON.stringify(next), planToRules(next), run), [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { closing: true, plan: counted > 0 || configured, saturday: configured };
  // Layout A on all three stages; by hand, the answers' places are marked on the hall floor. `?work=panel` keeps the old panel.
  if (talk) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="lanes-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`Jefferson Market Hall · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="lanes-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the closing desk" label="Market hall stages" />
      {stage === "closing" && <TalkClosing shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !plan} stages={nav}
        onClose={onClose} onNext={() => setStage("plan")} currentGuide={!!currentGuide} />}
      {stage === "plan" && <TalkClosingPlan initial={plan ?? oldPlan} configured={!!plan} save={savePlan} onScene={onScene} onSaturday={() => setStage("saturday")}
        footer={progress?.(null)} stages={nav} shifts={shifts} focus={settingFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "saturday" && plan && <TalkSaturday plan={plan} state={state} save={(run) => savePlan(plan, run)} onScene={onScene}
        onPlan={(setting) => { setSettingFocus(setting ?? null); setStage("plan"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="lanes-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`Jefferson Market Hall · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="lanes-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the lanes" label="Market hall stages" />
    {stage === "closing" && <Closing shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} onPlan={() => setStage("plan")} />}
    {stage === "plan" && <Plan state={state} save={save} onScene={onScene} onSaturday={() => setStage("saturday")} footer={progress?.(null)} />}
    {stage === "saturday" && <Saturday state={state} save={save} onScene={onScene} onPlan={() => setStage("plan")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A, stage 1: closing time ------------------------------------------------------------------------------------
// What this mission keeps of its own (research/mission-map.md): the answers are places on the hall floor (a lane each),
// Paul's minutes and slots are the day's numbers, and the ledger over the counter ends the day.

const inez = pack.people.brief;
const first = (name: string) => name.split(" ")[0];
const add = (lines: readonly number[] = []) => lines.reduce((total, line) => total + line, 0);

/**
 * Slips that look alike share a box, a question, answers and hints, so none of them says which is which; inside a group
 * the right move differs by what the evidence says (brief §12). "numbers": the three numbers (a slip that checks out, a
 * misread, one that disagrees with itself, one back after a re-read). "sure": Claude's sure-score against last month's
 * table (typed, boxed, freehand). "stain": a coffee stain, over the total or on a corner. "delivery": a delivery day, from
 * the chat summary or from the docket. "refund": Juniper Kitchen, read as a charge or as the refund it says it is.
 */
type Group = "summary" | "delivery" | "refund" | "sure" | "stain" | "numbers";
function groupOf(slip: Slip): Group {
  if (slip.kind === "summary") return "summary";
  if (slip.order) return "delivery";
  if (slip.credit) return "refund";
  if (slip.confidence !== undefined) return "sure";
  if (slip.stain || slip.corner) return "stain";
  return "numbers";
}
/** A sure-score's kind of slip, as the table names it. */
const segmentWord = (slip: Slip) => ({ typed: "typed", boxed: "boxed handwritten", freehand: "freehand" })[segmentOf(slip).name as "typed" | "boxed" | "freehand"];

/**
 * Inez says what Claude is about to do with the slip, in her own words: who acts (Claude), on whose slip, and that it is
 * about to happen. Never the verdict, and the same words for every slip that looks alike (V13 in the brief: a speaker per
 * kind gave the answer away).
 */
function sayOf(slip: Slip): string {
  const name = first(slip.vendor);
  if (slip.after) return `${name}'s record is back after ${slip.after}. Claude is about to post ${money(slip.total ?? 0)}.`;
  if (slip.order) return `Claude is about to confirm ${name}'s delivery for ${slip.delivery?.day} on order ${slip.order.id}. ${name} is at the counter waiting.`;
  if (slip.kind === "summary") return `Claude is about to write ${owns(slip.stall)} season summary for the market committee.`;
  return `Claude read ${name}'s slip and is about to post ${money(slip.total ?? 0)} to ${owns(slip.stall)} books. ${name} ${slip.waiting ? "is waiting at the counter" : "has gone home"}.`;
}

/** The box: one headline, at most two facts, the rest under "More details". */
function boxOf(slip: Slip): WorkModel["item"] {
  const name = first(slip.vendor);
  const said = { title: `What ${name} said`, text: `“${lineFor(slip)}”` };
  const lines = (slip.lines ?? []).map(money).join(", ");
  const total = money(slip.total ?? 0), sum = money(add(slip.lines)), printed = money(slip.printed ?? 0);
  const flagged = (slip.total ?? 0) !== add(slip.lines);
  const base = { papersLabel: "More details" };
  // "Shape check" is glossed (lib/glossary/claude.ts): every field there, totals are numbers; it never sees the paper.
  const record = slip.after ? `Claude's record · back after ${slip.after}` : "Claude's record · shape check passed";
  switch (groupOf(slip)) {
    case "summary": return { ...base, kind: "The job · season sales summary", headline: `${slip.stall}, this season`,
      lines: [["Who's waiting", "Nobody at the counter"], ["Wanted by", slip.due === "tonight" ? "Tonight, 9 p.m. (3 hours from now)" : "Monday morning"]],
      papers: [{ title: "Its label (custom_id)", text: slip.customId ?? "" }, { title: "The job", text: "Each summary stands alone. None depends on another." }, said] };
    case "delivery": return { ...base, kind: "Claude's record · delivery day", headline: `Delivery: ${slip.delivery?.day}`,
      lines: [["Where Claude got it", slip.kind === "date" ? "the 5 p.m. chat summary" : `docket ${slip.order?.docket}, when the order was booked`],
        ["Docket on file", `${slip.order?.docket} for order ${slip.order?.id}`]],
      papers: [{ title: "The order chat", text: "Inez takes delivery orders by chat with Claude all evening. At 5 p.m. the chat was compacted: its early turns were replaced by a summary." },
        { title: "The summary", text: "“Ortega orders deliver Tuesday, and one on Thursday.” No order numbers." }, said] };
    case "refund": return { ...base, kind: record,
      headline: `Claude read a ${money(Math.abs(slip.total ?? 0))} ${(slip.total ?? 0) < 0 ? "refund to" : "charge to"} Juniper Kitchen`,
      lines: [["Written on the slip", `“${slip.credit?.note}” ${printed}`], ["This week", "2 refunds posted as charges; Paul fixed both"]],
      papers: [{ title: "Claude's examples", text: "Three sample slips show Claude what to return. All three are ordinary charges." },
        { title: "Claude's instructions", text: "Since Tuesday: “Refunds are negative.”" },
        { title: "The automatic check", text: `Claude's lines and total agree: ${total}. Nothing to flag.` }, said] };
    case "sure": return { ...base, kind: record, headline: `Claude read the ${segmentWord(slip)} total as ${total}`,
      lines: [["Claude says it's sure", `${slip.confidence}%`], ["Last month at 95%+ sure", "typed 99 · boxed handwriting 98 · freehand 80, in 100"]],
      papers: [{ title: "The slip", text: `${slip.form === "handwritten" ? "Freehand" : slip.form === "boxed" ? "Handwritten, one digit to each printed box" : "Typed and clear"}. Claude read the lines as ${lines}; they add to ${sum}, the same as its total.` },
        { title: "Where the table comes from", text: "Paul checked 2,000 of last month's slips against the paper, kind by kind." }, said] };
    case "stain": return { ...base, kind: record, headline: `Claude read the total as ${total}`,
      lines: [["Printed on the paper", slip.stain ? "Under a coffee stain" : `${printed} · a coffee ring on the corner`], ["Claude's record format", "the total must be a number"]],
      papers: [{ title: "The slip", text: slip.stain ? "One line, stained through. Neither the line nor the total can be read." : "Typed. A coffee ring on the top corner; the lines and the total are clear." },
        { title: "The automatic check", text: `Claude's lines add to ${sum}, the same as its total. Nothing to flag.` }, said] };
    default: return { ...base, kind: record, headline: `Claude read the total as ${total}`,
      lines: [["Claude's lines add to", sum], ["Printed on the paper", printed]],
      papers: [{ title: "The slip", text: "Typed and clear." },
        { title: "The check's message", text: flagged ? `“The total, ${total}, doesn't match the lines, which add to ${sum}.” A re-read sends this with the slip.` : "Every field is there, and the total matches the lines. Nothing to flag." },
        ...(slip.after ? [{ title: "The re-read", text: "Sent back once with the slip, Claude's record and the check's message." }] : []), said] };
  }
}

/** The question is about this slip. Slips that look alike share one, so the wording never tells them apart. */
function questionOf(slip: Slip): string {
  const name = first(slip.vendor);
  if (slip.kind === "summary") return `When should Claude write ${name}'s summary?`;
  if (slip.order) return `What day should ${name}'s delivery say?`;
  return `What happens to ${name}'s record?`;
}

// Where each answer acts on the hall floor. Labels stand off their places in different directions so neighbours don't meet.
const markerAt: Record<Route, { side: "up" | "down"; lift: number; height: number }> = {
  post: { side: "up", lift: 40, height: 1.1 }, repair: { side: "up", lift: 46, height: 1.4 }, review: { side: "up", lift: 40, height: 1.0 },
  docket: { side: "up", lift: 30, height: 2.0 }, example: { side: "down", lift: 24, height: 1.0 }, batch: { side: "down", lift: 36, height: .9 },
};
const placeOf = (route: Route) => ({ name: laneFor(route).label, at: lanesPoint(laneFor(route).spot, markerAt[route].height), side: markerAt[route].side, lift: markerAt[route].lift });

type Answer = RoomChoice & { key: Route };
/**
 * Three direct answers (two for a summary), each a pack route with its own consequence and a place on the floor. Every
 * slip in a group gets the same three, of about the same length, and each says what it does, never whether it's wise; the
 * order is shuffled per slip.
 */
function answersOf(slip: Slip, free: number): readonly Answer[] {
  const name = first(slip.vendor);
  const answer = (key: Route, label: string, detail: string): Answer => ({ key, label, detail, place: placeOf(key) });
  const paulDetail = `4 min · ${free > 0 ? `${free} ${free === 1 ? "slot" : "slots"} free` : "no slots free"}`;
  const post = answer("post", "Post it as Claude read it", slip.waiting ? `${name} gets a confirmation` : `On ${owns(slip.stall)} books tonight`);
  const paul = answer("review", "Paul checks it with the vendor", paulDetail);
  const set = (choices: readonly Answer[]) => arranged(slip.id, choices, ({ key }) => key);
  switch (groupOf(slip)) {
    case "summary": return set([
      answer("post", "Right now, as a live request", "Back in seconds · 4¢"),
      answer("batch", "Put it in tonight's batch", "Usually within the hour, up to 24 h · 2¢"),
    ]);
    case "delivery": return set([
      answer("post", `Confirm ${slip.delivery?.day} as the delivery day`, slip.waiting ? `${name} gets a confirmation now` : "On the order tonight"),
      answer("repair", "Have Claude look back through the chat", "Claude rereads the order chat"),
      answer("docket", `Copy docket ${slip.order?.docket}'s day into the record`, "From the cabinet, by order number"),
    ]);
    case "refund": return set([post, paul, answer("example", "Show Claude more refund examples", "Pinned on the example board")]);
    default: return set([post, answer("repair", "Back to Claude for a re-read", "With the check's message"), paul]);
  }
}

/** Where to look, then the rule. Never the answer: every slip in a group shares its two. */
function hintsOf(slip: Slip): readonly string[] {
  switch (groupOf(slip)) {
    case "numbers": return ["Compare three numbers: the total Claude read, what Claude's lines add to, and what's printed on the paper. Do they agree?",
      "The check sees only Claude's numbers, so it can't tell a misread from a slip that's wrong. One re-read with its message comes first; if that doesn't fix it, a person decides."];
    case "sure": return ["Find this kind of slip in last month's numbers. When Claude was this sure, how often was it right?",
      "A sure-score counts only where it was checked against real results. Where it held up, the total can post; where it didn't, a person checks."];
    case "stain": return ["Can anyone read the printed total? Compare it with the total Claude read.",
      "Claude's record must have a number in the total, so when it can't read one it still writes something. Only the vendor knows a total nobody can read."];
    case "delivery": return ["Where did Claude get this day? Check the record's source.",
      "A summary can mix up look-alike details, like three Ortega orders. A day from this order's own docket is the record; a day from the summary isn't."];
    case "refund": return ["Read what's written on the slip. Is Juniper Kitchen paying, or being paid back? Does Claude's record say the same?",
      "A hand fix changes one slip; examples change how Claude reads every slip after them. A record that's already right can post."];
    case "summary": return ["Who is waiting for this, and when is it wanted?",
      "A batch costs half, and most finish within an hour, but one can take up to 24 hours. Does the deadline leave room for that?"];
  }
}

/** The rule behind a right move, said after it: the plain words first, then the exam's term. */
function ruleOf(_concept: string, slip?: Slip): string | undefined {
  if (!slip) return undefined;
  switch (kindOf(slip)) {
    case "summary": return "It's wanted Monday, so a batch's 24 hours fit: half price, labelled with its custom_id so it lands on the right file.";
    case "tonight": return "It's needed in 3 hours, and a batch can take up to 24. A deadline that close runs live, even with nobody at the counter.";
    case "typed":
      if (slip.corner) return "The ring missed every number, and all three agree, so it posts. Only a total nobody can read needs the vendor.";
      if (slip.confidence !== undefined) return `${segmentWord(slip).replace(/^./, (letter) => letter.toUpperCase())} totals at 95%+ held up last month, ${segmentOf(slip).right} in 100, so it posts. Paul's random checks keep testing that score.`;
      if (slip.credit) return "The slip says “REFUND” outright and Claude read it as one, so it posts. The trouble is refunds that never say so.";
      if (slip.order) return `The day already came from docket ${slip.order.docket}, so it posts. A fact kept in the order's own record survives the chat's compaction.`;
      if (slip.after) return "The re-read fixed it and all three numbers agree, so it posts. That's retry with validation feedback.";
      return "All three numbers agree, so it posts. The shape check proves the fields are there; the sum check proves they add up. Neither sees the paper.";
    case "mismatch": return "Claude's numbers disagreed, so the slip went back once with the check's message. That's retry with validation feedback; what comes back decides the next move.";
    case "disputed": return slip.twice
      ? "Two reads, two wrong totals: the retry is used up, so a person reads the paper. That's a bounded retry, then review."
      : "The same numbers came back, so the paper itself disagrees. Another re-read won't change it; Paul asks the vendor. That's a bounded retry, then review.";
    case "handwritten": return "Freehand totals at 95%+ were right only 80 times in 100, so that whole segment goes to Paul. Claude's own numbers agreeing doesn't mean it read the paper right.";
    case "stained": return "The total couldn't be read, so Claude's figure was a guess. If the total may be empty (a nullable field), Claude can say so instead.";
    case "date": return `Docket ${slip.order?.docket}'s day went into order ${slip.order?.id}'s record, which Claude reads with every request. Critical facts live in their own record, by ID.`;
    case "credit": return "A hand fix changes one slip; examples change how Claude reads every slip after them. That's few-shot examples at the boundary.";
  }
}
/** Each kind's rule in the day's recap, once its exam questions are done. */
const ruleCopy: Record<Concept, string> = {
  typed: "All three numbers agree: it posts. The shape check proves the fields are there, the sum check that they add up.",
  mismatch: "Claude's numbers disagree: one re-read with the check's message. Fixed, it posts; not fixed, Paul.",
  disputed: "The same numbers after one re-read: the paper disagrees with itself, so Paul asks the vendor.",
  handwritten: "Read the segment's record: freehand totals go to Paul; typed and boxed totals, which held up, post.",
  stained: "A total nobody can read goes to Paul, and a nullable total would say so. A stain that misses the numbers changes nothing.",
  date: "A delivery day comes from the order's docket, kept in its own record by order number, not from a chat summary.",
  credit: "A refund read as a charge needs refund examples; one Claude read right posts.",
  summary: "Wanted Monday: a batch fits, at half price. Needed in 3 hours: it runs live, because a batch can take up to 24.",
};

/** Why a miss went wrong, about this slip and the answer picked. */
function missOf(slip: Slip, _concept: string, route: string): string | undefined {
  const name = first(slip.vendor);
  const total = money(slip.total ?? 0), printed = money(slip.printed ?? 0), sum = money(add(slip.lines));
  switch (kindOf(slip)) {
    case "typed":
      if (slip.corner) return route === "review" ? "The ring missed the numbers: the printed total is readable and all three agree. Paul's minutes are for totals nobody can read."
        : `The printed total is readable and all three numbers agree at ${total}, so there was nothing to fix.`;
      if (slip.confidence !== undefined) return `Last month ${segmentWord(slip)} totals at 95%+ were right ${segmentOf(slip).right} times in 100. That score held up, so it can post; Paul's random checks cover the rest.`;
      if (slip.credit) return `The slip says “REFUND”, and Claude read ${total}: a refund. It was already right, so it can post.`;
      if (slip.order) return `The day already came from docket ${slip.order.docket}, the order's own record, so it can post.`;
      if (slip.after) return `After the re-read all three numbers agree, so it can post${slip.waiting ? ` while ${name} is still here` : ""}.`;
      return route === "review" ? `All three numbers agree at ${total}. Paul's minutes are for slips that don't.` : `All three numbers agree at ${total}, so there was nothing to fix.`;
    case "mismatch": return route === "review"
      ? "The check knows only that Claude's numbers disagree; it can't tell a misread from a slip that's wrong. One re-read with its message comes first, and Paul gets it if that doesn't settle it."
      : `Claude's total, ${total}, and its lines, ${sum}, disagree, so something is off. One re-read with the check's message comes first.`;
    case "disputed":
      if (slip.twice) return route === "repair" ? "Claude has misread it twice. A third read is another guess; a person should read the paper." : `After two reads the total still doesn't match its lines. Paul reads the paper.`;
      return route === "repair"
        ? `The same ${printed} over lines adding to ${sum} came back: the paper itself disagrees. Another re-read brings the same two numbers; only ${name} knows which was meant.`
        : `The paper prints ${printed} over lines that add to ${sum}. Nobody knows which ${name} meant until someone asks.`;
    case "handwritten": return slip.misread
      ? `Claude said ${slip.confidence}% sure, but at 95%+ freehand totals were right only 80 times in 100. That score never held up for freehand.`
      : "It happened to be right, but nobody could know that: at 95%+ freehand totals were right only 80 times in 100.";
    case "stained": return route === "repair" ? `The stain is still there, so a re-read can only guess again. Someone has to ask ${name}.`
      : `Nobody can read the total under the stain, so Claude's ${total} is a guess: the record had to have a number in it.`;
    case "date": return route === "repair"
      ? `Since 5 p.m. the chat's early turns are a summary, so rechecking it finds the same mix-up. The day lives on docket ${slip.order?.docket}.`
      : `${slip.carried} came from the 5 p.m. summary, which mixed up three Ortega orders. Docket ${slip.order?.docket} is the record for order ${slip.order?.id}.`;
    case "credit": return route === "review"
      ? "Paul's fix changes this one slip. Claude still reads refunds like this as charges, so the next one posts wrong too."
      : `“${slip.credit?.note}” means Juniper Kitchen is paid back, but Claude read a charge. The instruction didn't help; examples of refunds would.`;
    case "tonight": return "The committee needs it at 9 p.m., 3 hours away. A batch usually takes under an hour but can take up to 24, so it runs live.";
    case "summary": return `${owns(slip.stall)} summary isn't wanted until Monday, so a batch's 24 hours fit, at half the price.`;
  }
}

/** What to look for on each kind, in the day's recap while its exam questions are open (never the rule). */
const clues: Record<Concept, string> = {
  typed: "Whether all three numbers agree.", mismatch: "What the re-read brought back.", disputed: "Whether the re-read changed anything.",
  handwritten: "How often Claude's sure-score held up for that kind of slip.", stained: "Whether anyone can read the printed total.",
  date: "Where the delivery day came from.", credit: "What the slip's own words say, and whether Claude's record agrees.", summary: "Who's waiting, and when it's wanted.",
};
const practise: Record<Concept, string> = {
  typed: "a slip that checks out", summary: "a job and its deadline", mismatch: "a record whose numbers disagree",
  disputed: "a re-read that didn't fix it", handwritten: "a confident handwritten total", stained: "a stained slip",
  date: "a delivery day", credit: "a refund slip",
};
// CCAR-F has guide v1.1 only (no December guide), so no crosswalk: each code is its own (brief §1).
const skillCopy = { practise, rule: (concept: string) => ruleCopy[concept as Concept] };

/** Where to look in the room while the result is read. */
function watchOf(slip: Slip, route: string): string {
  switch (route) {
    case "post": return slip.waiting ? `Watch the counter: ${first(slip.vendor)} takes the confirmation and heads home.` : "Watch the ledger over the counter: the line fills in.";
    case "batch": return "Watch the batch cart: the stack grows.";
    case "repair": return "Watch Claude's kiosk: the slip goes there and comes back.";
    case "review": return "Watch Paul: he walks to his table and checks it.";
    case "docket": return "Watch the docket cabinet: the drawer opens.";
    default: return "Watch Inez walk to the example board and pin them up.";
  }
}

/** By hand, Paul's slots follow the size of the day (three on the first five-slip close, four on a six-slip one). */
const slotsOfTicket = (ticketId: string) => /^mc1-/.test(ticketId) ? 3 : 4;
const sizeOfTicket = (ticketId: string) => /^mc1-/.test(ticketId) ? 5 : 6;

/** The moves so far, folded into what the room and the numbers line show. */
function foldClosing(done: readonly HandDone<Slip>[]) {
  const sent: Record<string, number> = {};
  let minutes = 0;
  const entries = new Map<number, HandDone<Slip>[]>();
  for (const move of done) {
    sent[move.route] = (sent[move.route] ?? 0) + 1;
    minutes += clockCost(move.route, pack.consequence(move.item, move.route as Route).minutes);
    entries.set(move.entry, [...entries.get(move.entry) ?? [], move]);
  }
  const rows: LedgerRow[] = [];
  let finished = 0;
  for (const moves of entries.values()) {
    const last = moves.at(-1)!;
    if (pack.consequence(last.item, last.route as Route).follow) continue;
    finished += 1;
    const stake = moves.some(({ item, route }) => !!pack.consequence(item, route as Route).stake);
    rows.push(ledgerRow(moves[0].item, { item: last.item, route: last.route, correct: last.correct }, stake));
  }
  return { sent, minutes, rows, finished, used: sent.review ?? 0 };
}

function TalkClosing({ shifts, onRecorded, onScene, progress, first: firstDay, stages, onClose, onNext, currentGuide }: {
  shifts: ShiftState<string>; onRecorded: (state: ShiftState<string>) => void; onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode; first: boolean; stages: StageNav; onClose: () => void; onNext: () => void; currentGuide: boolean;
}) {
  // Which day is on the desk (its first ticket's id), so the slots and the size of the day follow it.
  const day = useRef(nextShiftNumber(shifts) === 1 && shiftAvailableToday(shifts) ? "mc1-t1" : "mc9-t1");
  // Paul's slots used so far, from the room's fold of the moves (the answers' detail says how many are left).
  const usedRef = useRef(0);
  // True only while a pick is being recorded. The exam skill a slip trains is named with the result, never above the
  // answers (it named the kind before any evidence was read), so the kit asks for a slip's concept and gets the ticket's
  // only while a move is made; before it, the concept is blank and the question carries no skill line.
  const picking = useRef(false);
  const story = useMemo<HandStory<Slip>>(() => ({
    title: "Closing time",
    open: "Start closing",
    icon: <Clock size={16} aria-hidden="true" />,
    intro: "Claude reads each vendor's slip into a record. You decide what happens to it before it reaches their books.",
    unit: { one: "slip", many: "slips" },
    returning: "Slips are coming in for closing. Each one: post it, send it back, or have Paul check it. Each check takes Paul four minutes.",
    // A follow-up belongs to its ticket's concept: a re-read that came back is still the mismatch (or disputed) slip.
    // A typed slip that shows Claude's sure-score is a reading of the calibration table (5.5), whatever ticket brought it.
    conceptOf: (slip, ticket) => !picking.current ? "" : slip.confidence !== undefined ? "handwritten" : ticket.concept,
    // Inez speaks every line: she stands at the intake where the slips come in (people.why stays for the note after).
    speaker: (slip, ticket) => { day.current = ticket.id; return { name: inez.name, role: inez.role, portrait: inez.portrait, line: sayOf(slip) }; },
    box: (slip) => boxOf(slip),
    question: (slip) => questionOf(slip),
    inRoom: true,
    custom: ({ item, pick }) => {
      const choices = answersOf(item, slotsOfTicket(day.current) - usedRef.current);
      return <RoomChoices key={item.id} name={questionOf(item)} choices={choices} flag={{ label: "Slips come in here", at: lanesPoint("intake", .9) }}
        onPick={(key) => { picking.current = true; try { pick(key, choices.find((choice) => choice.key === key)!.label); } finally { picking.current = false; } }} />;
    },
    hints: (slip) => hintsOf(slip),
    rightRule: (concept, slip) => ruleOf(concept, slip),
    missNote: (slip, concept, route) => missOf(slip, concept, route),
    // Inez explains every result: the notes speak of Paul and his table, so he never says them of himself.
    why: () => inez,
    clue: (concept) => clues[concept as Concept],
    watch: (slip, route) => watchOf(slip, route),
    nextLabel: "Continue",
    readings: (done) => {
      const { used, minutes } = foldClosing(done);
      const total = slotsOfTicket(day.current);
      const limit = total * reviewMinutes;
      return [{ label: "Paul's table", value: `${used}`, of: `${total} slots`, bad: used > total },
        { label: "Paul's clock", value: clockLabel(minutes), of: clockLabel(limit), bad: minutes > limit }];
    },
    scene: ({ done, current, reviewing, base }) => {
      if (current) day.current = current.ticket.id;
      const folded = foldClosing(done);
      usedRef.current = folded.used;
      const total = slotsOfTicket(day.current);
      const last = done.at(-1);
      const lastOutcome = last ? pack.consequence(last.item, last.route as Route) : null;
      // The line at the counter: the vendor whose slip is on the desk (until it's answered), and some of the rest of the day.
      const answered = !!last && reviewing && !lastOutcome?.follow;
      const front = current && current.item.waiting && !answered ? 1 : 0;
      const rest = Math.max(0, sizeOfTicket(day.current) - folded.finished - (current && !answered ? 1 : 0));
      const closed = !current && done.length > 0;
      return reaction({
        sent: folded.sent, slots: { used: folded.used, total }, waiting: front + Math.ceil(rest / 2),
        clock: { minutes: folded.minutes, limit: total * reviewMinutes },
        ledger: { rows: ledgerLines(folded.rows), closed },
        token: last ? { id: base + done.length, path: pathFor(last.route), harm: !last.correct } : null,
        move: last ? { id: base + done.length, route: last.route, waiting: last.item.waiting, leaves: last.item.waiting && !lastOutcome?.follow, harm: !last.correct } : null,
      });
    },
    next: "Write the closing plan",
    skills: skillCopy,
  }), []);
  return <TalkHand<Slip> pack={anyPack} story={story} shifts={shifts} onRecorded={onRecorded} onScene={onScene} progress={progress}
    first={firstDay} stages={stages} onClose={onClose} onNext={onNext} currentGuide={currentGuide} />;
}

// ---- Layout A, stage 2: the closing plan, one setting a page ------------------------------------------------------------

/** An example slip for a page, for a kind the learner hasn't met at the desk yet. */
const sampleOf = (slip: Slip, concept: string): PlanSample => ({ ...boxOf(slip), concept });
const samples: Partial<Record<Setting, readonly PlanSample[]>> = {
  // The deadline that changes the answer: the first day by hand always has one summary wanted Monday and one needed tonight.
  mode: [sampleOf(slipFor("summary", 2, undefined, "tonight"), "summary")],
  check: [sampleOf(slipFor("mismatch", 0), "mismatch")],
  total: [sampleOf(slipFor("stained", 0), "stained")],
  // What the page decides: a slip that came back the same after one re-read.
  sums: [sampleOf(slipFor("disputed", 0).next!, "disputed")],
  paul: [sampleOf(slipFor("handwritten", 0), "handwritten")],
  day: [sampleOf(slipFor("date", 0), "date")],
  examples: [sampleOf(slipFor("credit", 0), "credit")],
};
/** The run's latest move, said as it happens, so the floor's movement has a name ("6:24 p.m. · Luis Ortega: Counter lane. …"). */
function latestLine(done: readonly DayStep<Slip>[]) {
  const latest = done.at(-1);
  if (!latest) return undefined;
  const action = latest.actions.at(-1)!;
  const minutes = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  return `${clockLabel(minutes)} · ${latest.customer.name}: ${laneFor(action.route).label}. ${action.text}`;
}
const planWords = { run: "Run a normal evening on the plan", rerun: "Run the evening again", next: "Go to Saturday close", skip: "Show the whole evening",
  today: "The old closing desk", room: "On the hall floor", change: "Change the plan", old: "Run the old closing desk", begin: "Set the closing plan" };
const normalSlots = handSlots(normalEvening().map(({ item }) => item));

function TalkClosingPlan({ initial, configured, save, onScene, onSaturday, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: LanePlan; configured: boolean; save: (plan: LanePlan, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onSaturday: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<LanePlan>(pack.id, initial);
  const [viewing, setViewing] = useState<Setting>("mode");
  const [ran, setRan] = useState<{ plan: LanePlan; result: DayResult<Slip> } | null>(null);
  // The old desk's evening, played on the floor when the learner runs it from the opening page.
  const [opening, setOpening] = useState<readonly DayStep<Slip>[] | null>(null);
  const playback = useKitPlayback(ran?.result.steps ?? opening ?? null, 900);
  const steps = ran?.result.steps ?? opening;
  const limit = pack.day.limits.staffMinutes;
  const scene = useMemo<LanesScene>(() => {
    if (!steps) return { ...sceneOfSteps([], 0, normalSlots, limit, false), view: planPages[viewing].spot };
    const left = steps.slice(playback.shown).filter(({ customer }) => customer.item.waiting).length;
    return sceneOfSteps(playback.done, Math.min(8, left), normalSlots, limit, playback.finished, ran ? 5000 : 9000);
  }, [steps, playback.done, playback.shown, playback.finished, viewing, limit, ran]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const old = useMemo(() => oldDesk(normalEvening()), []);
  const view = useCallback((id: string) => { setViewing(id as Setting); setOpening(null); }, []);

  function run() {
    const { result, run: saved } = workDay<Slip>(anyPack, "normal", normalEvening(), (customers, limits) => playLanes(draft, customers, limits), oldDesk);
    save(draft, saved);
    setOpening(null);
    setRan({ plan: draft, result });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const total = (done: readonly DayStep<Slip>[], pick: (step: DayStep<Slip>) => number) => done.reduce((sum, step) => sum + pick(step), 0);
  const lineOf = (done: readonly DayStep<Slip>[]) => {
    const stake = total(done, ({ stake: count }) => count);
    return [{ label: "Paul's table", value: `${total(done, ({ staffMinutes }) => staffMinutes)} min` }, { label: "spend", value: formatCents(total(done, ({ spendCents }) => spendCents)) },
      ...(stake ? [{ label: "", value: `${stake} wrong ${stake === 1 ? "total" : "totals"} posted`, bad: true }] : [])];
  };
  const job = anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The closing plan" stages={stages} job={job} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={view} met={met}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={planWords}
      opening={configured ? undefined : {
        before: "Here's how the old closing desk runs a normal evening: every slip posted live once it passed the shape check, every summary in the batch. Run it and see where it goes wrong.",
        say: `The old desk on a normal evening: ${old.correct} of ${old.served} right. Each thing that went wrong names the setting behind it.`,
        lines: lineOf(old.steps), issues: groupIssues(old.steps, settingOrder, (step) => blameOf(step, oldPlan)), onRun: () => setOpening(old.steps),
      }}
      settings={settingOrder.map((id) => {
        const page = planPages[id];
        // Only the place is named above the options: the exam's term for the right setting (and the skill's name) would
        // answer the page by matching words. The term is the last hint, asked for, and the run names the setting it blames.
        return {
          id, name: page.name, room: page.room, line: page.line, question: page.question,
          hints: [page.hint, `The exam's name for getting this right: ${page.term}.`],
          options: arranged(`plan-${id}`, page.options, ({ id: option }) => option).map(({ id: option, label, detail }) => ({ id: option, label, detail })),
          picked: draft[id], today: oldPlan[id], sample: samples[id], kinds: page.kinds,
        };
      })}
      onPick={(setting, option) => setDraft((plan) => ({ ...plan, [setting]: option }))}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: lineOf(playback.done),
        say: !playback.finished ? latestLine(playback.done) ?? "Claude is working the desk on your plan. Watch the floor."
          : wrong.length ? `A normal evening: ${ran.result.correct} of ${ran.result.served} right. Each one that went wrong names the setting that sent it.`
          : "Every slip went the right way and the ledger reconciles. Saturday is thirty vendors at once." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, settingOrder, (step) => blameOf(step, ran.plan)) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onSaturday} progress={footer} />
  </>;
}

// ---- Layout A, stage 3: Saturday close ----------------------------------------------------------------------------------

const staff = "Paul's table";
const costLine = "Every slip's first read is a live call at 4¢ (a batched summary 2¢), each re-read adds 4¢, and every visit to Paul's table takes 4 of his minutes.";
const dayWords: DayWords = { who: "Paul", period: "tonight" };

function TalkSaturday({ plan, state, save, onScene, onPlan, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  plan: LanePlan; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onPlan: (setting?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [night, setNight] = useState<{ result: DayResult<Slip>; old: DayResult<Slip> } | null>(null);
  const playback = useKitPlayback(night?.result.steps ?? null, 550);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const limits = pack.day.limits;
  const scene = useMemo<LanesScene>(() => {
    const steps = night?.result.steps ?? [];
    const left = steps.length ? steps.slice(playback.shown).filter(({ customer }) => customer.item.waiting).length : 8;
    return sceneOfSteps(playback.done, Math.min(8, left), saturdaySlots, limits.staffMinutes, playback.finished, 20_000);
  }, [night, playback.done, playback.shown, playback.finished, limits.staffMinutes]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const paul = pack.people.bigDay;
  function start() {
    const { result, old, run } = workDay<Slip>(anyPack, "big", saturdayClose(), (customers, dayLimits) => playLanes(plan, customers, dayLimits), oldDesk);
    pending.current = run;
    setNight({ result, old });
  }
  const latest = playback.done.at(-1);
  const minutesSoFar = playback.done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const finished = night && playback.finished ? (() => {
    const { result, old } = night;
    const closest = closestLimit(result, limits, staff, [], dayWords);
    const oldWrongDays = old.steps.filter(({ customer, correct }) => customer.item.kind === "date" && !correct).length;
    return {
      passed: result.passed,
      headline: old.stake > result.stake && result.stake === 0
        ? <>The old closing desk got the typed slips and the Monday summaries right, and still posted {old.stake} wrong totals: the shape check wasn&apos;t enough. Yours posted none.</>
        : <>Saturday closed clean on your plan.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} right` }, ...dayLines(result.steps, limits, staff, "wrong totals", dayWords)],
      old: `The old closing desk on the same Saturday: ${old.correct} of ${old.served} right, ${old.stake} wrong totals, ${oldWrongDays} deliveries on the wrong day, ${old.staffMinutes} minutes of Paul's calls.`,
      // Why the closest limit was close: what the night's money and Paul's minutes went on.
      guess: guess ? { right: guess === closest.id, text: `${closest.text} ${costLine}` } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, settingOrder, (step) => blameOf(step, plan)),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!night} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Saturday close" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(settingOrder.map((id) => [id, planPages[id].name]))}
      words={{ running: "The doors are open and Claude is working your plan.", skip: "Skip to close", again: "Run Saturday again", goals: "To close Saturday", plan: "Your closing plan", parts: "settings",
        change: "Change the plan", guess: "Before Saturday runs: which limit will your plan come closest to?", guessNote: "A guess, not a score. Picking one opens the doors." }}
      person={finished ? { name: paul.name, role: paul.role, portrait: paul.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: paul.name, role: paul.role, portrait: paul.portrait, line: "Saturday close: thirty slips at once and a line at the counter, too many to call one by one, so Claude works your plan. I have 48 minutes at my table." }}
      before={night ? null : { goals: goalLabels(anyPack), plan: settingOrder.map((id) => ({ name: planPages[id].name, value: planLine(plan, id) })),
        note: held ? `Your plan closed Saturday on ${heldOn(held.date)}. Run it again any time you change it.` : undefined,
        guesses: limitGuesses(limits, staff, [], dayWords), onGuess: (id) => { setGuess(id); start(); } }}
      running={night && !playback.finished ? { lines: dayLines(playback.done, limits, staff, "wrong totals", dayWords), shown: playback.shown, total: night.result.served,
        latest: latest ? (() => { const action = latest.actions.at(-1)!; return `${clockLabel(minutesSoFar)} · ${latest.customer.name}: ${laneFor(action.route).label}. ${action.text}`; })() : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setNight(null); setGuess(null); }} onPlan={onPlan} progress={footer} />
  </>;
}

// ---- The old panel (`?work=panel`), kept for comparison -----------------------------------------------------------------

function Speaker({ who, text }: { who: "inez" | "paul"; text: string }) {
  const person = who === "inez" ? pack.people.setup : pack.people.bigDay;
  return <KitSpeaker person={person} text={text} />;
}

/** Paul's clock and his review slots. */
function ClockBar({ minutes, limit, used, total, spend, budget }: { minutes: number; limit: number; used: number; total: number; spend?: number; budget?: number }) {
  return <div className={styles.clock} aria-live="polite">
    <span className={styles.time} data-over={minutes > limit || undefined}><Clock size={15} aria-hidden="true" /> {clockLabel(minutes)} <small>close by {clockLabel(limit)}</small></span>
    <span className={styles.slots} aria-label={`Paul's review slots: ${used} of ${total} used`}>{Array.from({ length: total }, (_, index) => <i key={index} data-used={index < used || undefined} />)}<small>Paul's slots</small></span>
    {spend !== undefined && budget !== undefined && <span className={styles.spend} data-over={spend > budget || undefined}>{formatCents(spend)} <small>of {formatCents(budget)}</small></span>}
  </div>;
}

function Ledger({ rows, closed }: { rows: readonly LedgerRow[]; closed: boolean }) {
  if (!rows.length) return null;
  const off = rows.filter(({ state }) => state === "off");
  const known = off.reduce((sum, { offBy }) => sum + (offBy ?? 0), 0);
  return <div className={styles.ledger}>
    <p className={styles.ledgerTitle}>Ledger</p>
    <ol>{rows.map((row, index) => <li key={index} data-state={row.state}>
      <span><strong>{row.vendor}</strong> <small>{row.stall}</small></span>
      <span className={styles.ledgerState}>{stateWord[row.state]}{row.offBy ? ` · ${formatCents(row.offBy)}` : ""}</span>
    </li>)}</ol>
    {closed && <p className={styles.reconcile} data-ok={!off.length || undefined}>{off.length
      ? `Doesn't reconcile: ${off.length} ${off.length === 1 ? "line is" : "lines are"} off${known ? `, by ${formatCents(known)} or more` : ""}.`
      : "Reconciles: every posted total matches its slip."}</p>}
  </div>;
}

/** The six lanes: pick one to send the slip in hand down it. */
function LaneFloor({ onSend, slotsFull, assigned, holding, latest }: {
  onSend?: (route: Route) => void;
  slotsFull?: boolean;
  assigned?: Record<string, readonly string[]>;
  holding: boolean;
  latest?: string | null;
}) {
  return <div className={styles.floor} role="group" aria-label="The lanes on the hall floor">
    {lanes.map(({ route, label, when, cost }) => {
      const full = route === "review" && slotsFull;
      return <button key={route} type="button" className={styles.lane} data-route={route} data-latest={latest === route || undefined} disabled={!holding || !onSend || full} onClick={() => onSend?.(route)}>
        <span className={styles.laneName}><strong>{label}</strong><small>{full ? "Paul's table is full" : when}</small></span>
        <span className={styles.cost}>{cost}</span>
        {assigned?.[route]?.length ? <span className={styles.tags}>{assigned[route].map((tag) => <span key={tag}>{tag}</span>)}</span> : null}
      </button>;
    })}
  </div>;
}

function SlipCard({ slip, line }: { slip: Slip; line: string }) {
  const card = pack.card(slip);
  const papers = pack.context?.({ items: [slip] } as never) ?? [];
  return <article className={styles.slip} data-form={slip.form}>
    <p className={styles.slipHead}>{card.heading}</p>
    <p className={styles.said}><strong>{slip.vendor}</strong> “{line}”</p>
    <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd>{value}</dd></div>)}</dl>
    {card.quote && <p className={styles.quote}><Glossed text={card.quote} /></p>}
    {papers.length > 0 && <ul className={styles.papers}>{papers.map((paper) => <li key={paper.title}><strong>{paper.title}</strong> <Glossed text={paper.text} /></li>)}</ul>}
  </article>;
}

type Open = { ticket: number; current: Slip; first: Slip; after: boolean };

function Closing({ shifts, onRecorded, onScene, progress, first: firstClose, onPlan }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onPlan: () => void;
}) {
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [plan, setPlan] = useState<ShiftPlan<string, Slip> | null>(null);
  const [practice, setPractice] = useState(false);
  const [open, setOpen] = useState<Open[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [sent, setSent] = useState<Record<string, number>>({});
  const [latest, setLatest] = useState<string | null>(null);
  const [token, setToken] = useState<LanesScene["token"]>(null);
  const [minutes, setMinutes] = useState(0);
  const [rows, setRows] = useState<LedgerRow[]>([]);
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string } | null>(null);
  const decisions = useRef<Decision[]>([]);
  const workRef = useRef<HTMLDivElement>(null);
  const [record, setRecord] = useState<ShiftState<string>["shifts"][number] | null>(null);
  const [saved, setSaved] = useState<ShiftState<string> | null>(null);
  const available = shiftAvailableToday(shifts);
  const number = nextShiftNumber(shifts);
  const briefing = useBriefing("hand", firstClose && available);
  const total = plan ? handSlots(plan.tickets.map(({ items }) => items[0])) : 3;
  const limit = total * reviewMinutes;
  const used = sent.review ?? 0;
  const waiting = open.filter(({ current }) => current.waiting).length;
  const done = phase !== "work" || open.length === 0;
  const lines = useMemo(() => ledgerLines(rows), [rows]);
  useEffect(() => { onScene(sceneOf({ sent, token, slots: { used, total }, waiting, clock: { minutes, limit }, ledger: { rows: lines, closed: !!plan && done } })); },
    [sent, token, used, total, waiting, minutes, limit, lines, plan, done, onScene]);
  useEffect(() => { if (selected !== null) workRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [selected]);

  function start(asPractice: boolean) {
    const next = planShift(content, shifts, asPractice ? Math.max(content.unlockOrder.length, number) : number, asPractice ? Date.now() % 100_000 : number) as ShiftPlan<string, Slip>;
    setPlan(next); setPractice(asPractice); setSelected(null); setSent({}); setLatest(null); setToken(null); setMinutes(0); setRows([]); setOutcome(null); decisions.current = [];
    setOpen(next.tickets.map((ticket, index) => ({ ticket: index, current: ticket.items[0], first: ticket.items[0], after: false })));
    setPhase("work");
  }

  function send(route: Route) {
    if (!plan || selected === null) return;
    const entry = open[selected];
    const slip = entry.current;
    const result = pack.consequence(slip, route);
    const before = entry.after ? null : pack.consequence(entry.first, pack.replacedRoute(entry.first));
    decisions.current.push({ ticketId: plan.tickets[entry.ticket].id, correct: result.correct, cost: result.minutes, counts: { stake: Number(!!result.stake) },
      ...(before && { baseline: { cost: before.minutes, counts: { stake: Number(!!before.stake) } } }) });
    setSent((current) => ({ ...current, [route]: (current[route] ?? 0) + 1 }));
    setLatest(route);
    setToken({ id: Date.now(), path: pathFor(route), harm: !result.correct });
    setMinutes((current) => current + clockCost(route, result.minutes));
    setOutcome({ correct: result.correct, text: result.text, note: result.correct ? undefined : pack.content.conceptNotes[slip.kind].note });
    const follow = result.correct ? result.follow : undefined;
    const remaining = follow
      ? open.map((item, index) => index === selected ? { ...item, current: follow, after: true } : item)
      : open.filter((_, index) => index !== selected);
    if (!follow) setRows((current) => [...current, ledgerRow(entry.first, { item: slip, route, correct: result.correct }, !!result.stake)]);
    setOpen(remaining);
    setSelected(follow ? selected : null);
    if (remaining.length) return;
    const latestState = readShiftState<string>(pack.id);
    const counted = !practice && shiftAvailableToday(latestState);
    const recorded = recordShift(latestState, plan, decisions.current, {}, localDate(), !counted);
    saveShiftState(pack.id, recorded);
    if (!counted) setPractice(true);
    setRecord(recorded.shifts.at(-1)!); setSaved(recorded); onRecorded(recorded);
    window.setTimeout(() => setPhase("done"), 900);
  }

  const entry = selected !== null ? open[selected] : null;
  const ticket = entry && plan ? plan.tickets[entry.ticket] : null;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!available)} onClose={briefing.hide} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker who="inez" text={available ? (firstClose ? pack.copy.first : "Slips are coming in for closing. Send each one down a lane; Paul's clock is running.") : practiceDayLine("That's the books closed for tonight.", "close")} />
      <div className={styles.actions}>
        {available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Start closing <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel("close")}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase !== "brief" && plan && <>
      {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={firstClose} />}
      <ClockBar minutes={minutes} limit={limit} used={used} total={total} />
      {phase === "work" && <div className={styles.intake} role="list" aria-label="Slips at the intake">
        {open.map((item, index) => <button key={item.ticket} type="button" role="listitem" className={styles.inSlip} aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <strong>{plan.tickets[item.ticket].customer}</strong>
          <span>{item.current.stall}</span>
          {item.after && <small>Back after the fix</small>}
        </button>)}
      </div>}
      {outcome && <p className={styles.outcome} data-correct={outcome.correct}>{outcome.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />} <span><Glossed text={outcome.text} />{outcome.note && <><br /><em><Glossed text={outcome.note} /></em></>}</span></p>}
      {phase === "work" && (entry && ticket ? <div className={styles.work} ref={workRef}>
        <SlipCard slip={entry.current} line={ticket.line} />
        <ActionPrompt>{pack.card(entry.current).heading}, from {ticket.customer}. Which lane does it go down?</ActionPrompt>
        <LaneFloor holding onSend={send} slotsFull={used >= total} latest={latest} />
      </div> : <p className={styles.muted}>{open.length} {open.length === 1 ? "slip is" : "slips are"} at the intake. Pick one.</p>)}
      <Ledger rows={rows} closed={phase === "done"} />
    </>}

    {phase === "done" && plan && record && saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Handled right</dt><dd>{record.correct}/{record.served}</dd></div>
        <div><dt>Wrong totals posted</dt><dd>{record.counts?.stake ?? 0}</dd></div>
        <div><dt>Paul's calls owed</dt><dd>{record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker who="inez" text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer plan={plan} shifts={saved} record={record} onDone={(next) => { setSaved(next); setRecord(next.shifts.find(({ id }) => id === record.id)!); onRecorded(next); }} />)}
      <div className={styles.actions}>
        {completedShifts(saved).length <= 1 && !practice && <button className="button button-primary" type="button" onClick={onPlan}>Paint the lane plan <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { setPhase("brief"); setPlan(null); setOpen([]); setRows([]); setSent({}); setToken(null); setOutcome(null); setMinutes(0); }}>Back to the market hall</button>
      </div>
    </div>}
  </div>;
}

function ExamOffer({ plan, shifts, record, onDone }: { plan: ShiftPlan<string, Slip>; shifts: ShiftState<string>; record: ShiftState<string>["shifts"][number]; onDone: (state: ShiftState<string>) => void }) {
  const questions = useMemo(() => proofFor(content, shifts, plan, record.missed) as ProofQuestion<string>[], [plan, shifts, record]);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const answered = Object.values(record.proof);
  if (answered.length) return <p className={styles.mutedDark}>Exam-style questions: {answered.filter(Boolean).length} of {answered.length} right.</p>;
  if (!open) return <div className={styles.offer}><span><strong>{questions.length} exam-style questions on tonight's slips</strong><small>Optional, not scored. Your scored check is the practice questions in Progress.</small></span>
    <button className="button button-outline" type="button" onClick={() => setOpen(true)}>Try them</button></div>;
  const question = questions[index];
  return <fieldset className={styles.question}>
    <legend>{renderCode(question.prompt)}</legend>
    {question.options.map(([key, text, rationale]) => <label key={key} data-state={checked ? key === question.correct ? "key" : pick === key ? "wrong" : undefined : undefined}>
      <input type="radio" name="lanes-question" value={key} checked={pick === key} disabled={checked} onChange={() => setPick(key)} />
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

function usePlayback(steps: readonly DayStep<Slip>[] | null, pace: number, slots: number, limit: number, onScene: (scene: RoomReaction | null) => void) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
    if (!steps) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return setShown(steps.length);
    const timer = window.setInterval(() => setShown((count) => { if (count + 1 >= steps.length) window.clearInterval(timer); return Math.min(steps.length, count + 1); }), pace);
    return () => window.clearInterval(timer);
  }, [steps, pace]);
  const done = useMemo(() => steps?.slice(0, shown) ?? [], [steps, shown]);
  const rows = useMemo(() => done.map(ledgerForStep), [done]);
  const sent = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const step of done) for (const { route } of step.actions) counts[route] = (counts[route] ?? 0) + 1;
    return counts;
  }, [done]);
  const minutes = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const token = useMemo<LanesScene["token"]>(() => { const last = done.at(-1); return last ? { id: shown, path: pathForStep(last), harm: !last.correct } : null; }, [done, shown]);
  const finished = !!steps && shown >= steps.length;
  const waiting = steps ? Math.min(8, steps.slice(shown).filter(({ customer }) => customer.item.waiting).length) : 0;
  const lines = useMemo(() => ledgerLines(rows), [rows]);
  useEffect(() => { onScene(sceneOf({ sent, token, slots: { used: sent.review ?? 0, total: slots }, waiting, clock: { minutes, limit }, ledger: { rows: lines, closed: finished } })); },
    [sent, token, slots, waiting, minutes, limit, lines, finished, onScene]);
  return { shown, done, rows, sent, minutes, spend, finished, skip: () => steps && setShown(steps.length) };
}

function StepLine({ step }: { step: DayStep<Slip> }) {
  const wrong = step.actions.find(({ correct }) => !correct);
  const shown = wrong ?? step.actions.at(-1)!;
  const slip = shown.item as Slip;
  const note = wrong ? pack.content.conceptNotes[slip.kind] : null;
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>{step.actions.map(({ route }) => laneFor(route).label).join(" → ")}</span>
    <p><Glossed text={shown.text} /></p>
    {note && <details><summary>Why</summary><p><strong>{pack.people.why(slip.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

const lanePlan = (rules: Rules) => {
  const assigned: Record<string, string[]> = {};
  for (const { id, label } of pack.rules.kinds) { const route = rules[id]; if (route) assigned[route] = [...(assigned[route] ?? []), label]; }
  return assigned;
};

function Plan({ state, save, onScene, onSaturday, footer }: {
  state: MissionRulesState;
  save: (next: MissionRulesState) => void;
  onScene: (scene: RoomReaction | null) => void;
  onSaturday: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Rules>(pack.id, state.rules);
  const [holding, setHolding] = useState<string | null>(null);
  const [latest, setLatest] = useState<string | null>(null);
  const [steps, setSteps] = useState<readonly DayStep<Slip>[] | null>(null);
  const evening = pack.day.limits.staffMinutes;
  const playback = usePlayback(steps, 900, saturdaySlots, evening, onScene);
  const complete = rulesComplete(anyPack, draft);
  const assigned = useMemo(() => lanePlan(draft), [draft]);
  const briefing = useBriefing("setup", !rulesComplete(anyPack, state.rules));

  function run() {
    if (!rulesComplete(anyPack, draft)) return;
    const day = runDay(anyPack, draft as Record<string, string>, normalEvening()) as DayResult<Slip>;
    const before = runDay(anyPack, replacedRules(anyPack), normalEvening());
    save({ ...state, rules: draft, attempts: [...state.attempts, { id: `normal-${Date.now()}`, day: "normal", date: localDate(), passed: day.correct === day.served, ...tallyOf(day), baseline: tallyOf(before) }] });
    setSteps(day.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!rulesComplete(anyPack, state.rules)} />
    {!steps && <>
      <ActionPrompt>{holding
        ? `Which lane does “${pack.rules.kinds.find(({ id }) => id === holding)!.label}” go down? Pick it on the hall floor below.`
        : "For each kind of slip, pick it, then the lane it goes down."}</ActionPrompt>
      <div className={styles.tray} role="list" aria-label="Kinds of slip">
        {pack.rules.kinds.map(({ id, label, detail }) => <button key={id} type="button" role="listitem" className={styles.kindCard} aria-pressed={holding === id} data-placed={draft[id] ? "yes" : undefined} onClick={() => setHolding(holding === id ? null : id)}>
          <strong>{label}</strong><small>{detail}</small>
          {draft[id] && <span className={styles.where} data-route={draft[id]}>{laneFor(draft[id]!).label}</span>}
        </button>)}
      </div>
      <LaneFloor holding={!!holding} assigned={assigned} latest={latest} onSend={(route) => { if (!holding) return; setDraft({ ...draft, [holding]: route }); setLatest(route); setHolding(null); }} />
      <div className={styles.actions}>
        <button className="button button-primary" type="button" disabled={!complete} onClick={run}>Run a normal evening on the plan <ArrowRight size={16} aria-hidden="true" /></button>
        <p className={styles.muted}>{complete ? "Claude sends every slip down these lanes from now on." : `${pack.rules.kinds.filter(({ id }) => draft[id]).length} of ${pack.rules.kinds.length} kinds painted.`}</p>
      </div>
      {footer}
    </>}
    {steps && <>
      <ClockBar minutes={playback.minutes} limit={evening} used={playback.sent.review ?? 0} total={saturdaySlots} />
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal evening: ${steps.length - wrong.length} of ${steps.length} slips handled right.` : `Claude is working the desk on your plan… ${playback.shown} of ${steps.length}`}</p>
      <Ledger rows={playback.rows} closed={playback.finished} />
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole evening</button>}
      {playback.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>}
        <Speaker who="inez" text={wrong.length ? `${wrong.length === 1 ? "One slip" : `${wrong.length} slips`} went down the wrong lane. Open each to see why, repaint the plan, and run it again.` : "Every slip went down the right lane and the ledger reconciles. Saturday is when it counts: thirty vendors at once."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Repaint the plan</button>
            : <button className="button button-primary" type="button" onClick={onSaturday}>Go to Saturday close <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Edit the plan</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function Saturday({ state, save, onScene, onPlan, footer, onHeld }: {
  state: MissionRulesState;
  save: (next: MissionRulesState) => void;
  onScene: (scene: RoomReaction | null) => void;
  onPlan: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<Slip> | null>(null);
  const [before, setBefore] = useState<DayResult<Slip> | null>(null);
  const limits = pack.day.limits;
  const playback = usePlayback(result?.steps ?? null, 600, saturdaySlots, limits.staffMinutes, onScene);
  const pending = useRef<MissionRun | null>(null);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  useEffect(() => {
    if (!playback.finished || !pending.current) return;
    const run = pending.current;
    pending.current = null;
    save({ ...state, attempts: [...state.attempts, run] });
    if (run.passed) onHeld?.();
  }, [playback.finished, save, state, onHeld]);

  function start() {
    if (!rulesComplete(anyPack, state.rules)) return;
    const day = runDay(anyPack, state.rules as Record<string, string>, saturdayClose(), limits) as DayResult<Slip>;
    const old = runDay(anyPack, replacedRules(anyPack), saturdayClose(), limits) as DayResult<Slip>;
    pending.current = { id: `big-${Date.now()}`, day: "big", date: localDate(), passed: day.passed, ...tallyOf(day), baseline: tallyOf(old) };
    setBefore(old); setResult(day);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker who="paul" text={pack.day.brief} />
    {held && <p className={styles.note}>Your plan closed Saturday on {heldOn(held.date)}. Run it again any time you repaint it.</p>}
    <p className={styles.kicker}>To close Saturday</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <p className={styles.muted}>Paul has {saturdaySlots} review slots: {limits.staffMinutes} minutes, {reviewMinutes} a slip.</p>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open the doors at closing <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onPlan}>Check the lane plan first</button>
    </div>
    {footer}
  </div>;

  const wrongTotals = playback.rows.filter(({ state: line }) => line === "off").length;
  return <div className={styles.body}>
    {guideCard}
    <ClockBar minutes={playback.minutes} limit={limits.staffMinutes} used={playback.sent.review ?? 0} total={saturdaySlots} spend={playback.spend} budget={limits.spendCents} />
    <dl className={styles.meters}>
      <div><dt>Vendors</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={wrongTotals > 0 || undefined}><dt>Wrong totals posted</dt><dd>{wrongTotals}</dd></div>
    </dl>
    {!playback.finished && <>
      <ol className={styles.steps}>{playback.done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to close</button>
    </>}
    {playback.finished && <>
      <ul className={styles.goals} data-judged>{result.goals.map(({ label, passed }) => <li key={label} data-passed={passed}>{passed ? <Check size={15} aria-label="Met" /> : <X size={15} aria-label="Missed" />} {label}</li>)}</ul>
      <Speaker who="paul" text={result.passed ? pack.day.held : pack.day.missed} />
      {before && <p className={styles.note}>{pack.day.replacedName} on the same Saturday: {before.stake} wrong totals posted, {before.served - before.correct} slips handled wrong, {before.staffMinutes} min of Paul's time.</p>}
      <ol className={styles.steps}>{playback.done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run Saturday again</button>
          : <><button className="button button-primary" type="button" onClick={onPlan}>Repaint the plan</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run Saturday again</button></>}
      </div>
      {footer}
      <Ledger rows={playback.rows} closed={playback.finished} />
    </>}
  </div>;
}
