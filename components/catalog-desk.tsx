"use client";

// Olive Street Central Library's archive search as scissors and a card catalog (lib/missions/archive-index.ts). By hand,
// things reach the cutting table (a manual, a revision notice, a researcher's query slip, a stopwatch reading, a wrong
// answer brought back); for each, someone says what's about to happen and the learner decides what the search does.
// Then the learner writes the index plan once (approach, cutting rule, card header, drawers, reranker, revisions,
// stopwatch), a normal morning plays on it, and research day runs thirty things against "95 of every 100 searches under
// 160 ms" beside the old search. The room answers in 3D (lib/scene/catalog-room.ts): drawers open, cards come back red or
// green, the stopwatch bars cross the line, Mei walks to the bin. Spec: research/mission-briefs/archive-index.md.
import { CaseContext, useCaseWork } from "./missions/case-controls";
import { useDeskWork } from "./use-desk-work";
import { checkpoint, readCheckpoint, samePlan } from "./missions/hand-checkpoint";
import { useRef } from "react";
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, FastForward, RotateCcw, Scissors } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { archiveIndex as pack, headlineOf, kindLabels, noteFor, objectLabels, procedures, timing, wrongAnswerLine } from "../lib/missions/packs/archive-index";
import type { Piece } from "../lib/missions/packs/archive-index";
import { actionsFor, answersOf, archiveSize, cardLabel, fateOf, groupOf, handledOfStep, kindRules, moveText, normalMorning, oldPlan, p95Of, parsePlan, planNote, playPlan, queryWatch, researchDay, settingOf, settings, slowRoutine, spotOf, stepText, watchOf } from "../lib/missions/archive-index";
import type { Handled, HandAction, Plan, Spot } from "../lib/missions/archive-index";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts, nextShiftNumber } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { catalogPlaces } from "../lib/scene/catalog-room";
import { orientationFor } from "../lib/claude/orientations";
import type { CatalogScene } from "../lib/scene/catalog-room";
import { ExamOffer, Goals, MissionHeader, examQuestionsOpen, Speaker, heldOn, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope, Glossed } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { WorkCard, WorkChoices, WorkOutcome, WorkQueue, WorkReadout, WorkSpeaker, WorkSurface } from "./missions/work";
import type { ChoiceGroup } from "./missions/work";
import { BenchWork, DeskWork, TalkDone, TalkIntro, TalkWork, WorldWork } from "./missions/work-layouts";
import type { StageNav } from "./missions/work-layouts";
import { rememberCase } from "../lib/missions/field-notes";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanIssue } from "./missions/plan-layouts";
import { DayRecap, ExamPrimer, ExamSkillList } from "./missions/exam-skills";
import type { ExamSkill } from "./missions/exam-skills";
import { skillKit } from "./missions/pack-skills";
import type { WorkModel } from "./missions/work-layouts";
import styles from "./catalog-desk.module.css";

type Stage = "table" | "plan" | "day";
type Kind = Piece["kind"];
const stageNames = ["table", "plan", "day"] as const;
const anyPack = pack as unknown as AnyPack;
const setupKey = "certcity.shift.v1.archive-index-plan";
const nolan = pack.people.brief;
const mei = pack.people.setup;
const routeLabel = (route: string) => pack.routes.find(({ id }) => id === route)?.label ?? route;
const reranked = timing.indexBoth + timing.rerank + timing.compose;
/** The line, said the same way everywhere: a percentile over the day's searches, never a promise about one search. */
const lineGoal = `p95 under ${timing.limit} ms across the day's searches`;
// The kit's goal words, in this room's: the first goal names the table, and staff follow-up is Mei's time (as the guesses
// and the day's numbers call it).
const goalText = (label: string) => label === goalLabels(anyPack)[0] ? "Everything on the table handled right"
  : label.replace(/^Staff follow-up within (\d+) minutes$/, "Mei's follow-up time within $1 minutes");
const verbs: Record<HandAction["verb"], string> = { cut: "Cut", index: "File", query: "Query", trace: "Trace" };
type Harm = CatalogScene["tray"][number];
const harmOf = (item: Handled, plan: Plan | null): Harm => {
  const fate = fateOf(item.piece, item.route, { action: item.action, plan: plan ?? undefined });
  return fate === "right" || fate === "binned" ? "right" : fate === "slow" ? "slow" : "wrong";
};

/** The room's reading of everything handled so far (by hand, or on the plan during a played day). The board's corner
 *  shows the p95 only on research day (twenty searches); before that, the routine searches over the line. */
function catalogOf(items: readonly Handled[], plan: Plan | null, base: number, current: CatalogScene["current"] = null,
  { research = false, view = null }: { research?: boolean; view?: CatalogScene["view"] } = {}): CatalogScene {
  const on = plan ?? undefined;
  const last = items.at(-1);
  const cut = [...items].reverse().find(({ piece, route }) => piece.kind === "manual" && (route === "section" || route === "bare"));
  const mat = !cut ? null : cut.route === "section" ? "sections" : cut.action === "whole" || plan?.cut === "manual" ? "whole" : "strips";
  const watched = [...items].reverse().find(({ piece, route }) => watchOf(piece, route, on));
  const latest = last ? (() => {
    const fate = fateOf(last.piece, last.route, { action: last.action, plan: on });
    // A slip with a code and a question that both searches answered brings two cards back to the tray.
    const pair = last.piece.kind === "mixed" && (fate === "right" || fate === "slow");
    return { id: base + items.length, group: groupOf(last.piece.kind), spot: spotOf(last.piece, last.route, on), fate, label: cardLabel(last.piece, fate), ...(pair && { pair }) };
  })() : null;
  const watches = items.map(({ piece, route }) => queryWatch(piece, route, on));
  return {
    mat, latest,
    binned: items.filter(({ route }) => route === "retire").length,
    // A deleted revision can't answer either (deleting it is wrong for the record, not for the search), so no red tab.
    // Nor does one still in force somewhere (both answer there by design), and a prompt failure never let R1's card in.
    stale: items.some(({ piece, route, action }) => (piece.kind === "notice" && !piece.retired?.scope && route !== "retire" && action !== "delete")
      || (piece.kind === "wrong-result" && piece.cause !== "prompt" && route !== "section")),
    banks: !plan || plan.match === "hybrid" ? "both" : plan.match === "dense" ? "semantic" : "lexical",
    watch: watched ? watchOf(watched.piece, watched.route, on) : null,
    p95: research ? p95Of(watches) : null,
    slowRoutine: research ? null : slowRoutine(watches),
    limit: timing.limit,
    tray: items.filter(({ piece }) => groupOf(piece.kind) === "slip").map((item) => harmOf(item, plan)).slice(-8),
    current, view,
  };
}
// In D the camera holds the whole room (every place stays on screen) instead of following each move.
const reactionOf = (catalog: CatalogScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: workLayout() !== "world", catalog });

export function CatalogDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  guide.december = !!currentGuide;
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, setupKey);
  const plan = useMemo(() => {
    try { return setup ? parsePlan(JSON.parse(setup)) : null; } catch { return null; }
  }, [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, !!plan, !!heldDay(state), stageNames);
  useEffect(() => () => onScene(null), [onScene]);
  // The setting research day sent you back to change, so the plan opens on it.
  const [planFocus, setPlanFocus] = useState<string | null>(null);
  // Whether the plan has been saved this visit: a plan written on an earlier visit opens on the search as it runs today (a
  // replay is decided again), one written this visit opens as the learner left it.
  const [plannedNow, setPlannedNow] = useState(false);
  const save = useCallback((next: Plan, run?: MissionRun) => { setPlannedNow(true); saveSetup(JSON.stringify(next), kindRules(next), run); }, [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { table: true, plan: counted > 0, day: !!plan };
  const tabs: readonly (readonly [Stage, string, string])[] = [["table", "The cutting table", "Open"], ["plan", "The index plan", "After your first day"], ["day", "Research day", "After you write the plan"]];
  const layout = workLayout();
  // A's box carries all three stages; the first-person desk prototype (C) only ever covered the table.
  const dock = boxLayout(layout) === "talk" ? "talk" : stage === "table" && layout === "desk" ? "desk" : undefined;
  const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="catalog-title" data-shift-panel={pack.id} data-dock={dock}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="catalog-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the cutting table" label="Archive search stages" />
    {stage === "table" && <Table shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !plan} planned={!!plan} onPlan={() => setStage("plan")} onClose={onClose}
      stages={nav} />}
    {stage === "plan" && <IndexPlan initial={plan ?? oldPlan} configured={!!plan} replay={!!plan && !plannedNow} save={save} onScene={onScene} onDay={() => setStage("day")} footer={progress?.(null)}
      stages={nav} shifts={shifts} focus={planFocus} onClose={onClose} />}
    {stage === "day" && plan && <ResearchDay plan={plan} state={state} save={save} onScene={onScene} onPlan={(setting) => { setPlanFocus(setting ?? null); setStage("plan"); }} footer={progress?.(null)} onHeld={onHeld}
      stages={nav} shifts={shifts} onClose={onClose} />}
  </section></GlossaryScope>;
}

// ---- Pieces shared by the stages --------------------------------------------------------------------------------------

/** "Routine searches over 160 ms: N", the meter for a handful of searches (a p95 over fewer than 20 is just the slowest). */
const slowLine = (count: number | null) => count === null
  ? { label: "Search limit", value: `${timing.limit} ms`, of: undefined, hint: "p95" }
  : { label: `Routine searches over ${timing.limit} ms`, value: String(count), bad: count > 0 };

/** Today's tally the way the stopwatch and the tray read it (the older panels). */
function Readout({ items, plan }: { items: readonly Handled[]; plan: Plan | null }) {
  const slow = slowRoutine(items.map(({ piece, route }) => queryWatch(piece, route, plan ?? undefined)));
  // Everything not handled right, slow ones included, so the tile agrees with "5 of 8 handled right" beside it.
  const wrong = items.filter(({ correct }) => !correct).length;
  return <dl className={styles.readout}>
    <div data-bad={!!slow || undefined}><dt>Routine over {timing.limit} ms</dt><dd>{slow ?? "—"}</dd></div>
    <div><dt>Handled</dt><dd>{items.length}</dd></div>
    <div data-bad={wrong > 0 || undefined}><dt>Went wrong</dt><dd>{wrong}</dd></div>
  </dl>;
}

/** The question in front of you about the thing on the table, for the older plain panel. */
function promptFor(piece: Piece, who: string) {
  switch (piece.kind) {
    case "manual": return `The ${piece.manual?.name ?? "manual"} is on the table, ${piece.manual?.pages ?? 0} pages. What do you do with it?`;
    case "notice": return `A revision notice for ${piece.accession} is on the table. What do you do with it?`;
    case "latency": return `This morning's p95 was ${piece.total ?? "—"} ms. What do you do with the reading?`;
    case "wrong-result": return `${who} brought back an answer that was wrong. What do you do with it?`;
    default: return `${who}'s query slip is on the table. Where does it go?`;
  }
}

function StepLine({ step, plan }: { step: DayStep<Piece>; plan: Plan }) {
  const action = step.actions[0];
  const piece = action.item as Piece;
  const note = step.correct ? null : { ...pack.content.conceptNotes[piece.kind], note: noteFor(piece) };
  const said = planNote(piece, plan);
  return <li className={styles.step} data-correct={step.correct}>
    <strong>{step.customer.name}</strong> <span className={styles.muted}>{kindLabels[piece.kind]} → {routeLabel(action.route)}</span>
    <p><Glossed text={stepText(step, plan)} /></p>
    {said && <p className={styles.planLine}>{said}</p>}
    {note && <details><summary>Why</summary><p><strong>{pack.people.why(piece.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

const hashOf = (text: string) => [...text].reduce((total, letter) => (total * 31 + letter.charCodeAt(0)) % 9973, 7);
const first = (name: string) => name.split(" ")[0] || name;

/**
 * What a researcher says about their slip: what is about to happen, in their own words, and nothing about which search
 * it needs. The same few lines for every kind of slip (spread by the slip), so telling a code from plain words, or a
 * flagged question from a routine one, comes from the box, not from who is talking.
 */
const slipLines = [
  "The search is about to run what I wrote on this slip. I need the procedure today.",
  "The search is about to look this up for me. Last time it sent me to the wrong card.",
  "The search is about to run my slip. I've got the reading room at two.",
  "The search is about to run this. I need the current procedure, not an old one.",
] as const;

/**
 * What the person says: what is about to happen and, sometimes, what they're about to do about it (sometimes the right
 * move, sometimes not). The symptom and a pointer, never the answer (characters speak human).
 */
function lineFor(piece: Piece, customer: string) {
  switch (piece.kind) {
    case "manual": case "notice": case "latency": return piece.text;
    case "wrong-result": return wrongAnswerLine(piece, first(customer));
    default: return slipLines[hashOf(piece.id + piece.text) % slipLines.length];
  }
}

/** Who says it: the researcher at the counter for a slip; the archive's own staff for what's theirs (Nolan raises a wrong
 *  answer a researcher brought back, and Mei brings her notices and readings). */
function speakerOf(customer: string, piece: Piece) {
  const staff = piece.kind === "wrong-result" || piece.kind === "manual" ? nolan : piece.kind === "notice" || piece.kind === "latency" ? mei : undefined;
  return { name: staff?.name ?? customer, role: staff?.role ?? "Researcher", portrait: staff?.portrait, line: lineFor(piece, customer) };
}
/** The queue chip and the "Next:" name: whoever speaks for the thing ("Nolan · a wrong answer Ahmed brought back"). */
const chipOf = (customer: string, piece: Piece) => piece.kind === "wrong-result"
  ? { name: nolan.name, kind: `a wrong answer ${first(customer)} brought back` }
  : { name: speakerOf(customer, piece).name, kind: objectLabels[piece.kind] };

/**
 * The box: what the thing is (labelled as what it is), the one large thing, at most one or two facts under it, and the
 * rest under "More details". A query is shown as typed, in quotes: exactly what the search receives.
 */
function SearchTrial({ piece }: { piece: Piece }) {
  const cards = [...new Set([piece.accession, piece.twin, piece.second])].sort();
  return <details className="work-aid">
    <summary>Inspect the index</summary>
    {cards.map(id => {
      const card = id && procedures[id];
      return card && <p key={id}><code>{id} · {card.revision}</code> {card.title} · {card.collection}</p>;
    })}
    <p>Choose a search below to see its timings. The p95 limit is {timing.limit} ms.</p>
  </details>;
}

function evidenceOf(piece: Piece): WorkModel["item"] {
  const card = pack.card(piece);
  return { kind: card.heading, headline: headlineOf(piece), lines: card.lines ?? [], papersLabel: "More details",
    body: ["exact-id","mixed","plain","flagged"].includes(piece.kind) ? <SearchTrial key={piece.id} piece={piece} /> : undefined,
    papers: (pack.context?.({ items: [piece] } as never) ?? []).map(({ title, text }) => ({ title, text })) };
}

/**
 * Hints for each kind of thing: first where to look (the evidence on screen), then the rule. Neither names the move, and
 * neither changes with the variant, so opening one doesn't say which variant this is.
 */
const hintsFor: Record<Kind, readonly string[]> = {
  "exact-id": ["What did the search send this researcher last time? Look at the codes in the archive: which ones look alike?",
    "Search by meaning can treat look-alike codes as near neighbours. Keyword search matches the exact characters."],
  plain: ["Compare the person's words with how a procedure would be titled. Would those same words be printed on the card?",
    "Keyword search only finds cards that contain the words typed. Search by meaning doesn't need the wording to line up."],
  mixed: ["There are two requests in this slip. Which part could each search catch?",
    "Keyword search catches codes; search by meaning catches people's own words. This slip has both, and a rerank only adds time to a routine slip."],
  flagged: ["Read the difficulty check and how often it flags, then the Difficulty check under More details. Are any of these words printed on a card?",
    `When keyword search finds nothing, the merged list is just search by meaning's order, close call and all. A rerank costs ${timing.rerank} ms a time, and a p95 has room for 5 slow searches in 100.`],
  manual: ["Look at the headline and More details: does each procedure start with its own header? What would a card lose if a cut fell in the middle of one?",
    "An answer has to say which revision it came from (see Search limits). Where there are headers, a cut at each keeps one on every card; where there are none, each card needs that written onto it."],
  notice: ["Read the notice: is the old revision retired, or still in force somewhere? And what does the records policy keep?",
    "A retired revision must be unable to answer, and stay on record. One still in force somewhere keeps answering, each card saying where it applies."],
  latency: ["Look at what's recorded for each search, and what the alert watches. Which one leaves Mei blind?",
    "To find a slow stage, each stage needs its own time under one ID. To notice a slow tail, the alert has to watch the p95, not the average. The logging policy rules out copying the query."],
  "wrong-result": ["Read the trace from the answer backwards: what was Claude handed, and what did the filter do?",
    "A card with no revision points at whatever loaded it; a retired card the filter passed points at the filter; an old rule when only the current card arrived points at the prompt."],
};
/** For each setting, a pointer back to what the day by hand showed. */
const settingHints: Record<string, readonly string[]> = {
  approach: [`Add it up: ${archiveSize.pages.toLocaleString("en-US")} pages at about 400 tokens a page, against the largest prompt Claude takes. A small, stable handbook can go whole into a cached prompt. Is this one small?`],
  cut: ["Think back to the manual at the table: which cut let an answer say which procedure and revision it came from?"],
  card: ["The version filter and the label on an answer both read what a chunk carries. What do they need to find there?"],
  match: ["At the table, the exact number and the plain question needed different searches. Researchers send both kinds, every day."],
  rerank: [`Add it up: finding ${timing.indexBoth} ms, packing ${timing.compose}, reranking ${timing.rerank}, against ${timing.limit}. Hard questions are about 4 in 100. How many slow searches does a p95 leave room for?`],
  revisions: ["Remember the revision notice: what was a researcher told while the old revision could still answer?"],
  trace: ["Two things have to hold: you can tell which stage was slow, and no query or source text ends up in the logs."],
};

/** After a right move: the rule behind it, ending on the December guide's own words where they exist ("Exam term:"). */
function rightNote(piece: Piece) {
  switch (piece.kind) {
    case "exact-id": return "A code is on the card or it isn't, so keyword search catches it. Exam term: lexical retrieval (BM25), one half of hybrid search.";
    case "plain": return "People ask in their own words, so match the meaning. Exam term: semantic (dense) retrieval, the other half of hybrid search.";
    case "mixed": return "Run both searches and merge them: each catches what the other misses. Exam term: hybrid search, merged by rank fusion.";
    case "flagged": return "A p95 leaves room for 5 slow searches in 100. Spend them on hard questions, where the rerank changes the answer. Exam term: relieve the binding performance constraint.";
    case "manual": return piece.manual?.headerless
      ? "With no headers, put each card's context back: a short note written from the whole document. Exam term: contextual retrieval."
      : "Cut where each procedure starts, header on every card. Also called: chunking by document structure, with metadata on each chunk.";
    case "notice": return piece.retired?.scope
      ? "A revision still in force somewhere isn't retired: keep both, each card saying where it applies. Also called: scoping with metadata."
      : "A retired revision must be unable to answer, not just ranked lower, and it stays on record. Also called: a metadata filter on revision status.";
    case "latency": return piece.traced
      ? "Timed stages show where; an alert on the p95 says when. An average stays quiet while the tail breaks. Exam term: an instrumentation gap."
      : "With one ID through every stage, the slow stage shows itself. Exam term: an instrumentation gap.";
    case "wrong-result": return piece.cause === "prompt"
      ? "Only the current card reached Claude, so retrieval did its job and the old rule came from the prompt. Exam term: isolate root causes from traces."
      : "Walk back from the bad answer to the first stage that went wrong; an old card that arrived points at retrieval, not the model. Exam term: isolate root causes from traces.";
  }
}
/** After a miss: why, about this thing and the answer picked (its own codes, words and manual). */
function missNote(piece: Piece, route: string, action: string) {
  const procedure = procedures[piece.accession];
  const old = `${piece.accession} ${piece.retired?.revision ?? "R1"}`;
  const scope = piece.retired?.scope;
  const query = piece.text.replace(/[?.]$/, "");
  switch (piece.kind) {
    case "exact-id":
      if (route === "rerank") return `Keyword search finds ${piece.accession} with no rerank; the rerank only added time. Save it for the rare hard question.`;
      break;
    case "plain":
      if (route === "rerank") return `Search by meaning finds ${procedure.accession} ${procedure.title} with no rerank; the rerank only added time. Save it for the rare hard question.`;
      break;
    case "mixed":
      if (route === "lexical") return `Keyword search matches ${piece.accession}, but no card uses the words “${piece.phrase}”. Search by meaning catches that half; run both and merge the lists.`;
      if (route === "semantic") return `Search by meaning finds “${piece.phrase}”, but to it ${piece.accession} looks like ${piece.twin ?? "its near neighbours"}. Keyword search catches the code; run both and merge the lists.`;
      if (route === "rerank") return `Both searches, merged, already find ${piece.accession} and ${piece.second}. Save the rerank's time for the rare hard question.`;
      break;
    case "flagged":
      if (route === "hybrid") return "Keyword search finds nothing for these words, so the merged list is just search by meaning's order: storage first, handling a close second. A rerank sorts out a close call like that.";
      if (route === "semantic") return `“${query}” matches handling and storage almost equally, and storage came first. That closeness is what the difficulty check flags, and what a rerank sorts out.`;
      if (route === "lexical") return `No card shares the words in “${query}”, so keyword search finds nothing. Its meaning matches two cards closely, and a rerank picks between them.`;
      break;
    case "manual":
      if (piece.manual?.headerless) return `The ${piece.manual.name} has no headers, so no cut can keep one on a card. Have a short note written for each card, from the whole handbook, naming its procedure and revision.`;
      if (action === "strip") return `A 300-word cut fell mid-procedure in the ${piece.manual?.name}, so a card lost its header. Cut where each procedure starts, header on the card.`;
      if (action === "page") return `A page cut falls wherever the page ends, so a card holds the end of one procedure and the start of the next. Cut where each procedure starts, header on the card.`;
      if (action === "whole") return `One card for all ${piece.manual?.pages} pages answers with everything at once. Cut where each procedure starts, so a card is one procedure with its header.`;
      break;
    case "notice":
      if (scope) {
        if (action === "retire" || action === "delete") return `${old} is still the rule ${scope}, so taking it away leaves researchers there with the wrong one${action === "delete" ? ", and collections must keep it anyway" : ""}. Keep both, each card saying where it applies.`;
        if (action === "downrank") return `Ranking ${procedure.revision} first everywhere hands it to researchers ${scope}, where ${old} still applies. Keep both, each card saying where it applies.`;
        break;
      }
      if (action === "keep") return `Marking ${procedure.revision} current makes ${old} rarer, not unable to answer. Take ${old} out of the search and keep it in the archive.`;
      if (action === "downrank") return `Ranked lower, ${old} answers less often, not never. Take it out of the search and keep it in the archive.`;
      if (action === "delete") return `The records policy keeps every revision for audits, so ${old} has to stay on record: out of the search, not out of the archive.`;
      break;
    case "latency":
      if (piece.traced) {
        if (action === "linked") return "The stages are already timed under one ID. What's missing is an alert that rings when the tail breaks: on the p95, not the daily average.";
        if (action === "modelspan") return `Claude's answer is timed outside the search's ${timing.limit} ms. The stages are already traced; the gap is the alert on the average, which stays quiet while the tail breaks.`;
        break;
      }
      if (action === "p95alert") return "An alert on the p95 says the line broke, not which stage broke it. Time each stage under one trace ID first.";
      if (action === "modelspan") return `Claude's answer is timed outside the search's ${timing.limit} ms, so its timer can't show find, rerank or pack. Time each stage of the search under one ID.`;
      if (action === "payloads") return "The logging policy forbids queries and source text in the logs, and words alone don't time the stages. One trace ID with each stage's time does both.";
      break;
    case "wrong-result": {
      const cause = piece.cause ?? "import";
      return cause === "import" ? "The trace shows R1's card with a blank revision field, so the filter had nothing to read. The field was lost where the card was loaded: last week's import."
        : cause === "filter" ? "The trace shows R1's card marked retired, and the filter passed it anyway. The filter's settings are what let it in."
        : "The trace shows only R2's card reached Claude, so retrieval did its job. The old rule came from the prompt: the system prompt's worked example.";
    }
  }
  return noteFor(piece);
}
// One line each (about 60 characters): the same words fill the end-of-day recap's column once the questions are checked.
function rightRule(kind: Kind) {
  switch (kind) {
    case "exact-id": return "A code is on the card or it isn't, so keyword search catches it.";
    case "plain": return "People ask in their own words, so search by meaning.";
    case "mixed": return "Run both searches and merge them: each catches what the other misses.";
    case "flagged": return "Hard questions are rare; spend the rerank's time on them.";
    case "manual": return "Cut at each procedure's header; with no headers, note each card.";
    case "notice": return "Retired can't answer and stays on record; in force somewhere, keep both.";
    case "latency": return "Time each stage under one ID; alert on the p95.";
    case "wrong-result": return "Walk back the trace to the first stage that went wrong.";
  }
}
/** A miss in a few words, for the end of the day ("reranked a routine slip"). */
function missWords(piece: Piece, action: string) {
  const old = `${piece.accession} ${piece.retired?.revision ?? "R1"}`;
  switch (piece.kind) {
    case "exact-id": case "plain": case "mixed": return action === "rerank" ? "reranked a routine slip" : piece.kind === "mixed" ? "ran one search on a two-part slip"
      : piece.kind === "plain" ? "sent plain words to keyword search" : `searched ${piece.accession} by meaning`;
    case "flagged": return "skipped the rerank on a hard question";
    case "manual": return piece.manual?.headerless ? "cut a manual with no headers" : `cut the ${piece.manual?.name} without its headers`;
    case "notice": return piece.retired?.scope ? `took away ${old}, still in force ${piece.retired.scope}` : action === "delete" ? `deleted ${old} from the record` : `left ${old} able to answer`;
    case "latency": return "watched a slow search the wrong way";
    case "wrong-result": return "blamed the wrong stage for an old rule";
  }
}

/** The moves under the four things you can do at the table (the world layout's places), in the same order every time. */
const moveGroups: readonly { verb: HandAction["verb"]; name: string; term: string; meaning: string }[] = [
  { verb: "cut", name: "Cut", term: "Chunking", meaning: "Split a new document into cards the search can find" },
  { verb: "index", name: "File", term: "Index upkeep", meaning: "Take an out-of-date version out of the search" },
  { verb: "query", name: "Look it up", term: "Retrieval", meaning: "Search the drawers to answer a question" },
  { verb: "trace", name: "Trace", term: "Observability", meaning: "Time or record a search to see what went wrong" },
];
const groupsFor = (piece: Piece): ChoiceGroup[] => moveGroups.map(({ verb, name, term, meaning }) => ({
  name, term, meaning, choices: actionsFor(piece).filter((action) => action.verb === verb).map((action) => ({ key: action.id, label: action.label, detail: action.detail })),
}));

/** The one bold question about this item. It never names the answer; every slip gets the same one, so the question
 *  doesn't say whether it holds a code, plain words, both, or a hard question. It asks which part of the search catches
 *  the slip, never which one search to send it to: the standing answer is both, and each slip shows which half works. */
const decisionOf = (piece: Piece) => {
  switch (piece.kind) {
    case "manual": return "How should this manual go into the search?";
    case "notice": return `What should happen to ${piece.accession} ${piece.retired?.revision}?`;
    case "latency": return "What's missing from how these searches are watched?";
    case "wrong-result": return "Which stage let the old rule into the answer?";
    default: return "Which part of the search catches what this slip asks for?";
  }
};

/**
 * The three answers per kind (lib/missions/archive-index.ts `answerSet`), each worded as an answer to the question, in
 * each item's own order. Where a move has two wordings they alternate by item, so no phrase is memorised as "the
 * answer". Labels in one set either all carry a glossary term or none do, so an underline never marks the right one.
 */
const answerWords: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  lexical: [["Keyword search", "Finds cards with exactly these words or codes."], ["Keyword search", "Matches the exact characters typed."]],
  semantic: [["Search by meaning", "Understands what you mean, not the letters."], ["Search by meaning", "Finds the idea, even in other words."]],
  hybrid: [["Both, merged", "Each search's best cards, in one list."], ["Both searches, merged", "Keyword and meaning results, one list."]],
  rerank: [["Both, then a rerank", "A second pass reorders both lists. Slower."], ["Both, then a rerank", "Reorders what both find; adds time."]],
  section: [["Cut where each one starts", "One card per procedure, from its first line."]],
  strip: [["Cut every 300 words", "Even cards, a common default."]],
  page: [["Cut at every page", "One card per printed page."]],
  whole: [["Keep it whole, as one card", "Nothing is split, so nothing loses its context."]],
  context: [["Add a note to each card saying what it is", "Written from the whole manual, before indexing."]],
  retire: [["Take it out of the search", "The archive keeps it, but it can't answer."], ["Pull it from the search, keep it on file", "Stays on record; it can't answer."]],
  keep: [["Keep both, each marked with what it covers", "Each card says where its revision applies."]],
  delete: [["Delete it from the archive", "Gone for good, so it can never answer again."]],
  downrank: [["Rank the newer one above it", "The newer revision comes first in every list."]],
  linked: [["Time each stage under one ID", "Find, rerank and pack, each with its time."]],
  p95alert: [["Alert when over 5 in 100 searches pass 160", "Watches the slow end, not the average."]],
  modelspan: [["Time Claude's answer under its own ID", "A timer on the model call, with its status."]],
  payloads: [["Log everything, word for word", "The question, the pages found, the answer."]],
  "stage-import": [["The import that loaded the revisions", "The script that brings a collection in."]],
  "stage-filter": [["The revision filter", "The step that holds retired cards back."]],
  "stage-prompt": [["The prompt Claude was given", "The instructions and cards it answered from."]],
};
const wordsOf = (piece: Piece, id: string) => {
  const options = answerWords[id];
  return options[hashOf(`${piece.id}:${id}`) % options.length];
};
const answersFor = (piece: Piece) => answersOf(piece).map(({ id, route }) => { const [label, detail] = wordsOf(piece, id); return { key: id, label, detail, route }; });
/** Where in the room the question is answered (its card opens there in the world layout). */
const answerPlace: Record<Kind, string> = {
  "exact-id": "Look it up", plain: "Look it up", mixed: "Look it up", flagged: "Look it up", manual: "Cut", notice: "File", latency: "Trace", "wrong-result": "Trace",
};
/** Where to look in the room while the result is read: the place the move landed, which the camera frames clear of the
 *  box, and the label the room holds up there (over the drawers for a slip, a manual or a notice). */
const watchLine = (piece: Piece, spot: Spot, action: string, correct: boolean, pair = false) => spot === "bin" ? "Watch the retired bin beside the table, and Mei walking over to it."
  : spot === "watch" ? (piece.kind === "wrong-result" && correct ? "Watch the stopwatch board on the right: that search's stages, under one trace ID." : "Watch the stopwatch board on the right.")
  : spot === "table" ? "Watch the cutting table."
  : piece.kind === "manual" ? "Watch the cards fly from the mat into the drawers, and the label over the drawers."
  : piece.kind === "notice" ? (correct || action === "delete" || piece.retired?.scope ? "Watch the drawers at the back, and the label over them." : "Watch the drawers at the back: the red tab marks the old revision, still answering.")
  : piece.kind === "wrong-result" ? (piece.cause === "prompt" ? "Watch the label over the drawers." : "Watch the drawers at the back: the red tab marks R1, still answering.")
  : pair ? "Watch both banks of drawers open, and the label over them: a card from each."
  : "Watch the drawers open at the back, and the label over them: the card that came back.";

/**
 * Prototype layouts for the work step, compared on this desk: `?work=talk` (A, conversation over the room, the default),
 * `?work=bench` (B), `?work=desk` (C), `?work=plain` and `?work=encounter` (the older panels), `?work=world` (D).
 */
type Layout = "encounter" | "plain" | "talk" | "bench" | "desk" | "world";
const workLayout = (): Layout => {
  if (typeof window === "undefined") return "talk";
  const value = new URLSearchParams(window.location.search).get("work");
  // D (`?work=world`): the room is the controls; on a phone the room is too small to work in, so it falls back to A.
  if (value === "world") return window.innerWidth > 700 ? "world" : "talk";
  return value === "plain" || value === "encounter" || value === "bench" || value === "desk" ? value : "talk";
};
/** In D, the arrival and the end of the day are A's (the same box); only the work itself moves into the room. */
const boxLayout = (layout: Layout) => layout === "world" ? "talk" : layout;
/** Each place says what it does in the search first; the room's name for it comes second. */
const places = [
  // Each label stands off its object on a thin line, in empty floor, so it never covers the object or the people at it.
  { group: "Cut", name: "Cutting table", does: "Split documents", at: catalogPlaces.table, side: "up", lift: 72 },
  { group: "File", name: "Retired bin", does: "Remove old versions", at: catalogPlaces.bin, side: "down", lift: 64 },
  { group: "Look it up", name: "The drawers", does: "Run a search", at: catalogPlaces.cabinet, side: "up", lift: 36 },
  { group: "Trace", name: "Stopwatch board", does: "Trace a search", at: catalogPlaces.board, side: "up", lift: 36 },
] as const;
const plainWork = () => workLayout() === "plain";

/**
 * The exam skills the table trains, from the shared kit (components/missions/pack-skills.ts), so codes, names and lesson
 * links follow the learner's guide. The pack is numbered by the guide before December 7, 2026; under the December guide
 * the same skills are 3.3, 3.4, 3.5 (chunking and retrieval become one objective, select a retrieval architecture) and
 * 4.5 (research/mission-briefs/archive-index.md §1). Set by the desk from the app's own choice of guide.
 */
const guide = { december: false };
const decemberCode: Record<string, string> = { "3.3": "3.3", "3.4": "3.4", "3.5": "3.5", "3.6": "3.5", "4.4": "4.5" };
/** How each kind of thing reads in "to practise it, handle … right at the table". */
const practiseLabels: Record<Kind, string> = {
  manual: "a manual back from revision", notice: "a revision notice", "exact-id": "a query for an exact number",
  plain: "a question in someone's own words", mixed: "a slip with a code and a question together", flagged: "a question flagged as hard", latency: "a stopwatch reading",
  "wrong-result": "a wrong answer brought back",
};
const skillCopy = { december: decemberCode, practise: practiseLabels, rule: (kind: string) => rightRule(kind as Kind) };
const kits = { december: skillKit(anyPack, skillCopy, true), older: skillKit(anyPack, skillCopy, false) };
const kit = () => guide.december ? kits.december : kits.older;
const objectiveOfKind = (kind: Kind) => kit().objectiveOf(kind);
const skillOf = (kind: Kind) => kit().tag(kind);
const firstDaySkills = () => kit().firstDay();
const examSkills = (saved: ShiftState<string>, handledNow: readonly Handled[]): ExamSkill[] =>
  kit().skills(saved, handledNow.filter(({ correct }) => correct).map(({ piece }) => piece.kind));
/** What to look for in each kind of thing, said beside the day's open exam questions in place of the rule. */
const clueOf: Record<Kind, string> = {
  "exact-id": "Whether it's a code or words with a meaning.",
  plain: "Whether those words would be printed on the card.",
  mixed: "Whether the slip asks for more than one thing.",
  flagged: "What the difficulty check says, and how rare that is.",
  manual: "Whether each procedure has a header to cut at.",
  notice: "Whether the old revision is retired, or in force somewhere.",
  latency: "Whether the time splits by stage, and what the alert watches.",
  "wrong-result": "What the trace shows reached Claude.",
};
/** What a day introduces, said on the way in ("New today: …"). */
const unlockLine = (shifts: ShiftState<string>) => {
  const introduces = (pack.content.unlockOrder[nextShiftNumber(shifts) - 1] ?? []).filter((concept) => !shifts.concepts[concept]);
  return introduces.flatMap((concept) => pack.copy.unlock[concept as Kind] ?? []).join(" ");
};

/**
 * Nolan's closing line. The pack's line for a day with misses ends "Come back tomorrow", which contradicts the next step
 * whenever the plan is offered beside it; there it points at the plan instead.
 */
function closing(minutes: number, plan: "write" | "check" | null) {
  if (!minutes) return pack.copy.closingClean;
  const line = pack.copy.closingSome(minutes);
  if (!plan) return line;
  return line.replace(/ Come back tomorrow[^.]*\./, plan === "write" ? " Next, the index plan: the standing rules the search follows when nobody's at the table. Each page is one of today's decisions."
    : " Check that your index plan, the search's standing rules, handles those the right way.");
}
/** Today's misses in a few words each, once each ("reranked a routine slip; left M-027 R1 able to answer"). */
const missedToday = (handled: readonly Handled[]) => [...new Set(handled.filter(({ correct }) => !correct).map(({ piece, action }) => missWords(piece, action ?? "")))].join("; ");

// ---- Stage 1: the cutting table, by hand ------------------------------------------------------------------------------

function Table({ shifts, onRecorded, onScene, progress, first: firstDay, planned, onPlan, onClose, stages }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode;
  first: boolean;
  /** An index plan is saved already: the end of the day offers to check it rather than write it. */
  planned: boolean;
  onPlan: () => void;
  onClose: () => void;
  stages: StageNav;
}) {
  const hand = useHandDay<Piece>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [handled, setHandled] = useState<(Handled & { ticket: number })[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [base, setBase] = useState(0);
  // After a move in A: the result has the box to itself until you continue (answer, feedback in place, continue).
  const [review, setReview] = useState<{ choice: string; next: number | null; watch: string } | null>(null);
  // The tickets a hint was opened on, so the recap can say "with a hint".
  const [hinted, setHinted] = useState<ReadonlySet<number>>(new Set());
  const [outcome, setOutcome] = useState<{ correct: boolean; text: string; note?: string; who?: string; extra?: string; skill?: ReturnType<typeof skillOf> } | null>(null);
  // Who is at the counter with what: the room walks them in and has Nolan and Mei work it (lib/scene/catalog-room.ts).
  const atCounter = phase === "work" && hand.plan && selected !== null ? hand.plan.tickets[selected] : null;
  const counterId = atCounter?.id ?? "", counterName = atCounter?.customer ?? "", counterGroup = atCounter ? groupOf(atCounter.items[0].kind) : null;
  const scene = useMemo(() => catalogOf(handled, null, base, counterGroup ? { id: counterId, name: counterName, group: counterGroup } : null),
    [handled, base, counterId, counterName, counterGroup]);
  useEffect(() => { onScene(reactionOf(scene)); }, [scene, onScene]);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", firstDay && hand.available);

  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const draft = readCheckpoint(pack.id);
    if (!draft || (!hand.available && draft.seed === undefined)) return;
    const plan = hand.start(draft.seed !== undefined, draft.seed);
    const pending = new Set(plan.tickets.map((_, index) => index));
    const past: (Handled & { ticket: number })[] = [];
    if (!samePlan(draft, plan)) return hand.reset();
    for (const { ticket, route } of draft.moves) {
      if (ticket === undefined || !pending.delete(ticket)) return hand.reset();
      const piece = plan.tickets[ticket].items[0];
      const action = [...answersOf(piece), ...actionsFor(piece)].find(a => a.id === route);
      if (!action) return hand.reset();
      const result = hand.decide(ticket, piece, action.route, plan);
      past.push({ piece, ticket, route: action.route, action: action.id, correct: result.correct });
    }
    if (!pending.size) return hand.reset();
    setHandled(past);
    setHinted(new Set(draft.moves.flatMap(m => m.hinted ? [m.ticket!] : [])));
    setSelected([...pending][0]);
    setPhase("work");
  }, [hand]);

  function start(practice: boolean) {
    const plan = hand.start(practice);
    checkpoint(pack.id, plan, [], hand.practiceSeed.current, true);
    setHandled([]); setOutcome(null); setReview(null); setHinted(new Set()); setSelected(0); setBase(Date.now() % 1_000_000 * 100); setPhase("work");
  }

  function act(action: HandAction, label?: string) {
    const plan = hand.plan;
    if (!plan || selected === null) return;
    const piece = plan.tickets[selected].items[0];
    const result = hand.decide(selected, piece, action.route);
    rememberCase(pack.id, { concept: piece.kind, caseName: plan.tickets[selected].customer, choice: label ?? action.label, outcome: result.text });
    const next = [...handled, { piece, route: action.route, correct: result.correct, action: action.id, ticket: selected }];
    setHandled(next);
    const extra = !result.correct && action.id === "payloads" && groupOf(piece.kind) !== "table" ? "And the log now holds researchers' questions and source text, which the logging policy forbids." : undefined;
    setOutcome({ correct: result.correct, text: moveText(piece, action) ?? result.text, extra, skill: skillOf(piece.kind),
      note: result.correct ? rightNote(piece) : missNote(piece, action.route, action.id), who: pack.people.why(piece.kind).name.split(" ")[0] });
    const done = new Set(next.map(({ ticket }) => ticket));
    const remaining = plan.tickets.map((_, index) => index).filter((index) => !done.has(index));
    if (remaining.length) checkpoint(pack.id, plan, next.map(m => ({
      ticket: m.ticket, route: m.action!, hinted: hinted.has(m.ticket),
    })), hand.practiceSeed.current);
    if (boxLayout(workLayout()) === "talk") {
      // The same person stays at the counter while the room shows what the move did; Continue brings the next one.
      setReview({ choice: label ?? action.label, next: remaining[0] ?? null, watch: watchLine(piece, spotOf(piece, action.route), action.id, result.correct, piece.kind === "mixed" && (action.route === "hybrid" || action.route === "rerank")) });
      if (!remaining.length) hand.finish();
      return;
    }
    setSelected(remaining[0] ?? null);
    if (remaining.length) return;
    hand.finish();
    window.setTimeout(() => setPhase("done"), 900);
  }
  function proceed() {
    if (!review) return;
    if (review.next === null) setPhase("done"); else setSelected(review.next);
    setReview(null);
  }

  const plan = hand.plan;
  const done = new Set(handled.map(({ ticket }) => ticket));
  const ticket = plan && selected !== null ? plan.tickets[selected] : null;
  const piece = ticket?.items[0] ?? null;
  const record = hand.record;
  const readings = (() => {
    const missed = handled.filter(({ correct }) => !correct).length;
    return [
      ...(missed ? [{ label: "", value: `${missed} missed`, bad: true }] : []),
      slowLine(slowRoutine(handled.map(({ piece: item, route }) => queryWatch(item, route, undefined)))),
    ];
  })();
  const card = piece ? pack.card(piece) : null;
  const layout = workLayout();
  const skills = examSkills(hand.saved ?? shifts, handled);
  // A day left part-way through (back to the start) picks up where it was, not a new day.
  const dayUnderWay = phase === "brief" && !!hand.plan && !hand.record && selected !== null;
  const skillList = <ExamSkillList skills={skills} />;
  const metToday = handled.reduce((met, { piece: item, correct, ticket: at }) => {
    const code = objectiveOfKind(item.kind);
    const entry = met.get(code) ?? { right: 0, total: 0, hinted: 0 };
    return met.set(code, { right: entry.right + Number(correct), total: entry.total + 1, hinted: entry.hinted + Number(hinted.has(at)) });
  }, new Map<string, { right: number; total: number; hinted: number }>());
  const played = handled.reduce((map, { piece: item }) => {
    const code = objectiveOfKind(item.kind);
    return map.set(code, [...new Set([...(map.get(code) ?? []), item.kind])]);
  }, new Map<string, readonly Kind[]>());
  const recapSkills = (examOpen: boolean) => skills.map((skill) => {
    const kinds = played.get(skill.code);
    if (!kinds) return skill;
    return examOpen ? { ...skill, rule: undefined, hold: true, plain: kinds.map((kind) => clueOf[kind]) } : { ...skill, plain: kinds.map(rightRule) };
  });
  const planStage = stages.items.find(({ id }) => id === "plan");
  const next = hand.firstCounted || (planStage && !planStage.locked) ? { label: planned ? "Check the index plan" : "Write the index plan", onClick: onPlan } : undefined;
  const answers = piece ? answersFor(piece) : [];
  const work = useCaseWork(pack.id, piece, false, ticket?.id, handled.length - Number(!!review), hand.practiceSeed.current);
  useDeskWork(review ? { desk: pack.id, status: outcome?.correct ? "accepted" : "review", marks: [] } : undefined);
  const preview = (key: string) => {
    const answer = answers.find(a => a.key === key);
    const watch = piece && answer && queryWatch(piece,answer.route);
    if (!watch) return null;
    const total = watch.index + watch.rerank + watch.compose;
    return <div data-copy>Search {watch.index} + second pass {watch.rerank} + packing {watch.compose} = {total} ms
      <br/>p95 limit {timing.limit} ms · up to 5 in 100 may exceed it.</div>;
  };
  const pick = (key: string) => {
    if (!piece) return;
    const answer = answers.find((choice) => choice.key === key);
    const action = answer ? answersOf(piece).find(({ id }) => id === key) : actionsFor(piece).find(({ id }) => id === key);
    if (action) act(action, answer?.label);
  };
  // Proper names a "You chose …" line keeps as written.
  const names = useMemo(() => [...new Set([nolan.name, mei.name, ...(plan?.tickets.map(({ customer }) => customer) ?? [])].flatMap((name) => name.split(/\s+/)))], [plan]);
  const returning = [hand.available ? "Things are waiting at the table. Each time, someone tells you what's about to happen, and you decide what the search does." : "", unlockLine(shifts)].filter(Boolean).join(" ");
  const model: WorkModel | null = phase === "work" && plan && piece && ticket && card ? {
    intro: handled.length === 0 && !review ? "Someone tells you what's about to happen; you decide what the search does." : undefined,
    person: speakerOf(ticket.customer, piece),
    item: { ...evidenceOf(piece), id: `${selected}` },
    question: decisionOf(piece),
    // The world layout keeps every move in the room's places; the talk layout asks the three answers and nothing else.
    groups: layout === "world" ? groupsFor(piece) : [],
    answers,
    hints: hintsFor[piece.kind],
    onHint: () => { if (selected !== null) setHinted((before) => new Set([...before, selected])); },
    answerPlace: answerPlace[piece.kind],
    queue: { label: pack.copy.itemsLabel, current: selected, onPick: setSelected,
      items: plan.tickets.map((entry, index) => ({ key: entry.id, ...chipOf(entry.customer, entry.items[0]), done: done.has(index) })) },
    readings,
    outcome: outcome ? { correct: outcome.correct, text: outcome.extra ? `${outcome.text} ${outcome.extra}` : outcome.text,
      why: outcome.note && outcome.who ? { who: outcome.who, note: outcome.note } : undefined, skill: outcome.skill } : null,
    onPick: pick,
    review: review && plan ? { choice: review.choice, watch: review.watch, onContinue: proceed,
      next: review.next === null ? null : chipOf(plan.tickets[review.next].customer, plan.tickets[review.next].items[0]).name } : null,
    onBack: () => setPhase("brief"),
    skills,
    currentSkill: objectiveOfKind(piece.kind),
    onClose,
    title: "The cutting table",
    step: handled.length,
    names,
    guide: <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} />,
    job: anyPack.guide?.hand ? { goal: anyPack.guide.hand.goal, steps: anyPack.guide.hand.steps, onBriefing: briefing.show } : undefined,
  } : null;
  const openerLine = hand.available ? (firstDay ? pack.copy.first : returning) : practiceDayLine("Today's table is clear.");
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => hand.plan ? setPhase("work") : start(!hand.available)} onClose={briefing.hide} />}
    {phase === "brief" && boxLayout(layout) === "talk" && <TalkIntro title="The cutting table" stages={stages} onClose={onClose} about={orientationFor(pack.missionId)?.text}
      job={anyPack.guide?.hand ? { goal: anyPack.guide.hand.goal, steps: anyPack.guide.hand.steps, onBriefing: briefing.show } : undefined}
      skills={skills} person={{ name: nolan.name, role: nolan.role, portrait: nolan.portrait, line: openerLine }}
      start={dayUnderWay ? { label: "Back to the table", icon: <Scissors size={16} aria-hidden="true" />, onClick: () => setPhase("work"),
          note: `${handled.length} of ${hand.plan!.tickets.length} handled so far` }
        : hand.available ? { label: "Open the cutting table", icon: <Scissors size={16} aria-hidden="true" />, onClick: () => start(false) }
        : { label: practiceLabel(), icon: <RotateCcw size={16} aria-hidden="true" />, onClick: () => start(true) }}
      onBriefing={briefing.show} progress={progress?.(null, skillList)}
      prepare={<ExamPrimer skills={skills} today={firstDay ? firstDaySkills() : new Set(kit().objectives())} />} />}
    {phase === "brief" && boxLayout(layout) !== "talk" && <div className={styles.body}><div className={styles.side}>
      <Speaker person={nolan} styles={styles} text={openerLine} />
      <div className={styles.actions}>
        {hand.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}><Scissors size={16} aria-hidden="true" /> Open the cutting table</button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null, skillList)}
    </div></div>}

    {/* Prototype layouts A, B, C and D get the same model; the encounter and plain panels follow below. */}
    {phase !== "brief" && plan && model && layout === "talk" && <CaseContext.Provider value={{ ...work, preview }}><TalkWork model={model} /></CaseContext.Provider>}
    {phase !== "brief" && plan && model && layout === "world" && <WorldWork model={{ ...model, places }} />}
    {phase !== "brief" && plan && model && layout === "bench" && <BenchWork model={model} />}
    {phase !== "brief" && plan && model && layout === "desk" && <DeskWork model={model} />}

    {phase === "work" && plan && !(model && (layout === "talk" || layout === "world" || layout === "bench" || layout === "desk")) && <WorkSurface step={handled.length} readout={<WorkReadout readings={readings} />}>
      {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={false} />}
      {phase === "work" && <WorkQueue label={pack.copy.itemsLabel} current={selected} onPick={setSelected}
        items={plan.tickets.map((entry, index) => ({ key: entry.id, ...chipOf(entry.customer, entry.items[0]), done: done.has(index) }))} />}
      {outcome && <WorkOutcome correct={outcome.correct} text={outcome.extra ? `${outcome.text} ${outcome.extra}` : outcome.text}
        why={outcome.note && outcome.who ? { who: outcome.who, note: outcome.note } : undefined} />}
      {phase === "work" && piece && ticket && card && (plainWork() ? <>
        <WorkCard kind={evidenceOf(piece).kind} who={ticket.customer} quote={headlineOf(piece)} lines={card.lines}
          papers={evidenceOf(piece).papers} />
        <WorkChoices prompt={promptFor(piece, ticket.customer)} label={pack.copy.routesLabel}
          choices={actionsFor(piece).map((action) => ({ key: action.id, tag: verbs[action.verb], label: action.label, detail: action.detail }))}
          onPick={pick} />
      </> : <>
        {(() => { const who = speakerOf(ticket.customer, piece); return <WorkSpeaker name={who.name} role={who.role} portrait={who.portrait} line={who.line} />; })()}
        <WorkCard kind={evidenceOf(piece).kind} quote={headlineOf(piece)} lines={card.lines} papers={evidenceOf(piece).papers} />
        <WorkChoices prompt={decisionOf(piece)} label={pack.copy.routesLabel} groups={groupsFor(piece)} onPick={pick} />
      </>)}
    </WorkSurface>}

    {/* The day ends on the exam: what you did, then the exam questions on today's skills, then where you stand. */}
    {phase === "done" && plan && record && hand.saved && boxLayout(layout) === "talk" && <TalkDone title="The cutting table" stages={stages} skills={skills} onClose={onClose} practice={!!record.practice}
      person={{ name: nolan.name, role: nolan.role, portrait: nolan.portrait, line: closing(record.callbackMinutes, next ? (planned ? "check" : "write") : null) }}
      result={<>You handled <strong>{handled.filter(({ correct }) => correct).length} of {handled.length}</strong> right.{record.counts?.stake ? <> {pack.copy.stakeLabel}: <strong>{record.counts.stake}</strong>.</> : null}{missedToday(handled) ? <> Missed: {missedToday(handled)}.</> : null}</>}
      recap={(examOpen) => <DayRecap skills={recapSkills(examOpen)} met={metToday} lookFor={examOpen} />}
      exam={<ExamOffer pack={anyPack} plan={plan} shifts={hand.saved} record={record} onDone={hand.afterQuestions} noun="today's table" autoOpen />}
      examOpen={examQuestionsOpen(anyPack, plan, hand.saved, record)}
      next={next}
      again={{ label: pack.copy.back, onClick: () => { hand.reset(); setPhase("brief"); setHandled([]); setOutcome(null); setReview(null); } }}
      progress={progress?.(null, skillList)} />}
    {phase === "done" && plan && record && hand.saved && boxLayout(layout) !== "talk" && <div className={styles.body}><div className={styles.side}>
      <Speaker person={nolan} styles={styles} text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
      <p className={styles.daySummary}>You handled <strong>{handled.filter(({ correct }) => correct).length} of {handled.length}</strong> right.
        {record.counts?.stake ? <> {pack.copy.stakeLabel}: <strong>{record.counts.stake}</strong>.</> : null}</p>
      <DayRecap skills={skills} met={metToday} />
      <section className={styles.lastStep} aria-labelledby="catalog-last-step">
        <h3 id="catalog-last-step">Last step: exam questions on today's skills</h3>
        <p>The same skills, asked the way the exam asks. Each one you get right counts toward that skill below.</p>
        <ExamOffer pack={anyPack} plan={plan} shifts={hand.saved} record={record} onDone={hand.afterQuestions} noun="today's table" autoOpen />
      </section>
      {progress?.(null, skillList)}
      <div className={styles.actions}>
        {next && <button className="button button-primary" type="button" onClick={onPlan}>{next.label} <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { hand.reset(); setPhase("brief"); setHandled([]); setOutcome(null); }}>{pack.copy.back}</button>
      </div>
    </div></div>}
  </>;
}

// ---- A day played on the plan ----------------------------------------------------------------------------------------

function usePlanDay(steps: readonly DayStep<Piece>[] | null, pace: number, plan: Plan, onScene: (scene: RoomReaction | null) => void,
  options: { research?: boolean; view?: CatalogScene["view"] } = {}) {
  const playback = usePlayback(steps, pace);
  const [base] = useState(() => Date.now() % 1_000_000 * 100 + 50);
  const items = useMemo(() => playback.done.map(handledOfStep), [playback.done]);
  const { research, view } = options;
  const scene = useMemo(() => catalogOf(items, plan, base, null, { research: research && playback.finished, view }), [items, plan, base, research, view, playback.finished]);
  useEffect(() => { onScene(reactionOf(scene)); }, [scene, onScene]);
  return { ...playback, items };
}

function PlanSummary({ plan }: { plan: Plan }) {
  return <ul className={styles.planSummary} aria-label="Your index plan">
    {settings.map(({ id, label, options }) => <li key={id}><small>{label}</small>{options.find((option) => option.id === plan[id])?.label}</li>)}
  </ul>;
}

// ---- Stage 2: the index plan -----------------------------------------------------------------------------------------

/** Why each setting matters, in Mei's words: the constraint you need, never the answer. */
const settingLines: Record<string, string> = {
  approach: `The archive holds ${archiveSize.manuals} manuals, about ${archiveSize.pages.toLocaleString("en-US")} pages: roughly ${archiveSize.tokens / 1_000_000} million tokens. The largest prompt Claude takes is ${archiveSize.window / 1_000_000} million.`,
  cut: "Every manual back from revision gets split this way.",
  card: "Once a chunk is cut it travels alone. This is everything it knows about itself.",
  match: "Researchers send exact numbers, plain questions, and sometimes both on one slip.",
  rerank: `Our most accurate step, and our slowest: it adds ${timing.rerank} ms wherever it runs. The line: 95 in 100 searches under ${timing.limit} ms.`,
  revisions: "Retired revisions stay in the archive for the record. This decides whether they can still answer.",
  trace: "When a search is slow or wrong, this is all we'll have to go on. The logging policy forbids queries and source text in the logs.",
};
/** The part of the room each setting is about, so the camera turns to it. */
const settingView: Record<string, NonNullable<CatalogScene["view"]>> = { approach: "cabinet", cut: "table", card: "table", match: "cabinet", rerank: "cabinet", revisions: "bin", trace: "board" };
const settingNames = Object.fromEntries(settings.map(({ id, label }) => [id, label]));
/** What went the wrong way on a run, grouped by the setting that did it, in the plan's order. */
function issuesOf(steps: readonly DayStep<Piece>[], plan: Plan): PlanIssue[] {
  const grouped = new Map<string, PlanIssue>();
  for (const step of steps) {
    if (step.correct) continue;
    const piece = step.actions[0].item as Piece;
    const setting = settingOf(piece, plan);
    const because = planNote(piece, plan) ?? "";
    const entry = grouped.get(setting + because);
    if (entry) entry.count += 1; else grouped.set(setting + because, { setting, count: 1, what: stepText(step, plan), because });
  }
  const order = settings.map(({ id }) => id as string);
  return [...grouped.values()].sort((left, right) => order.indexOf(left.setting) - order.indexOf(right.setting));
}
const planJob = (stage: "setup" | "bigDay", onBriefing: () => void) => {
  const guide = anyPack.guide?.[stage];
  return guide ? { goal: guide.goal, steps: guide.steps, onBriefing } : undefined;
};

function IndexPlan({ initial, configured, replay, save, onScene, onDay, footer, stages, shifts, focus, onClose }: {
  initial: Plan;
  /** Whether a plan has been saved yet. */
  configured: boolean;
  /** A plan written on an earlier visit: the pages open on how the search runs today, the learner's last choice marked. */
  replay: boolean;
  save: (next: Plan, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onDay: () => void;
  footer?: ReactNode;
  stages: StageNav;
  shifts: ShiftState<string>;
  focus: string | null;
  onClose: () => void;
}) {
  const [draft, setDraft] = useSetupDraft<Plan>(pack.id, initial);
  const [ran, setRan] = useState<Plan | null>(null);
  const [steps, setSteps] = useState<readonly DayStep<Piece>[] | null>(null);
  const [view, setView] = useState<CatalogScene["view"]>(settingView[focus ?? "approach"] ?? "table");
  // A first visit opens on the search as it runs today, played on a normal morning, before any page: what goes wrong,
  // grouped by the setting behind it. The room plays it until the first page opens.
  const old = useMemo(() => configured ? null : playPlan(oldPlan, normalMorning()), [configured]);
  const [opening, setOpening] = useState<readonly DayStep<Piece>[] | null>(null);
  const playback = usePlanDay(steps ?? opening, 750, steps ? ran ?? draft : opening ? oldPlan : draft, onScene, { view });
  const briefing = useBriefing("setup", !configured);
  // The kinds met on any day; the reranking page shows a hard question first to anyone who hasn't met one.
  const met = useMemo(() => metKinds(shifts), [shifts]);

  function run() {
    const { result, run: saved } = workDay<Piece>(anyPack, "normal", normalMorning(), (customers, limits) => playPlan(draft, customers, limits));
    save(draft, saved);
    setRan(draft);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  if (boxLayout(workLayout()) === "talk") {
    const slow = slowRoutine(playback.items.map(({ piece, route }) => queryWatch(piece, route, ran ?? draft)));
    const missed = playback.done.filter(({ correct }) => !correct).length;
    const sampleOf = (kind: Kind) => ({ ...evidenceOf(pack.rules.kinds.find(({ id }) => id === kind)!.sample), concept: kind });
    // The kind each page decides that the day by hand may not have shown yet: an example, and a line saying so.
    const unmet: Partial<Record<string, { kind: Kind; what: string }>> = {
      match: { kind: "mixed", what: "a slip with a code and a question together" },
      rerank: { kind: "flagged", what: "a hard question the difficulty check flagged" },
      revisions: { kind: "notice", what: "a revision notice from collections" },
      trace: { kind: "latency", what: "a slow reading from the stopwatch" },
    };
    const oldWrong = old?.steps.filter(({ correct }) => !correct) ?? [];
    return <>
      {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
      <TalkPlan title="The index plan" stages={stages} job={planJob("setup", briefing.show)} skills={examSkills(shifts, [])} onClose={onClose}
        person={{ name: mei.name, role: mei.role, portrait: mei.portrait }} focus={focus} met={met} start={replay ? "old" : undefined}
        onView={(setting) => { setOpening(null); setView(settingView[setting] ?? "table"); }}
        opening={old ? { lines: [{ label: "", value: `${old.correct} of ${old.served} handled right` }, ...(oldWrong.length ? [{ label: "", value: `${oldWrong.length} went wrong`, bad: true }] : [])],
          issues: issuesOf(old.steps, oldPlan),
          before: "Now write down how the search should always work: the index plan. Each page is one decision you made at the table. First, run the search as it is today on a normal morning.",
          say: "That's the search as it runs today. Each thing that went wrong names the setting behind it: those are the pages to change.",
          onRun: () => setOpening(old.steps) } : undefined}
        words={{ old: "Run today's search", begin: "Start the plan" }}
        settings={settings.map(({ id, label, question, room, objective, options }) => ({ id, name: label, question, room, options,
          line: unmet[id] && !met.has(unmet[id]!.kind) ? `You haven't met one of these yet: ${unmet[id]!.what}. ${settingLines[id]}` : settingLines[id],
          ...(unmet[id] && { sample: sampleOf(unmet[id]!.kind), kinds: [unmet[id]!.kind] }),
          skill: kit().objective(objective), hints: settingHints[id], picked: draft[id], today: oldPlan[id] }))}
        onPick={(id, option) => setDraft((before) => ({ ...before, [id]: option }) as Plan)}
        run={steps && ran ? { finished: playback.finished, shown: playback.shown, total: steps.length, right: steps.length - wrong.length,
          lines: [...(slow === null ? [] : [slowLine(slow)]), ...(missed ? [{ label: "", value: `${missed} went wrong`, bad: true }] : [])],
          say: !playback.finished ? "The search is running a normal morning on your plan. Watch the room."
            : wrong.length ? `A normal morning: ${steps.length - wrong.length} of ${steps.length} handled right. Each thing that went wrong names the setting that did it.`
            : `A normal morning: all ${steps.length} handled right. Research day is when it counts: thirty things, a hard question among them, and the line on the whole day's searches.` } : null}
        issues={steps && ran && playback.finished ? issuesOf(steps, ran) : []}
        onRun={run} onSkip={playback.skip} onEdit={() => setSteps(null)} onNext={onDay} progress={footer} />
    </>;
  }
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <form className={styles.plan} onSubmit={(event) => { event.preventDefault(); run(); }}>
        <p className={styles.planTitle}>Index plan<small>It starts as the search runs today. Change what needs changing.</small></p>
        <ActionPrompt>For each of the seven settings, pick what the search does on research day.</ActionPrompt>
        {settings.map((setting) => <fieldset key={setting.id} className={styles.setting}>
          <legend><strong>{setting.label}</strong><small>{setting.question}</small></legend>
          <div className={styles.options}>
            {setting.options.map((option) => <label key={option.id} data-picked={draft[setting.id] === option.id || undefined}>
              <input type="radio" name={`plan-${setting.id}`} value={option.id} checked={draft[setting.id] === option.id} onChange={() => setDraft({ ...draft, [setting.id]: option.id } as Plan)} />
              <span><strong>{option.label}</strong><small>{option.detail}</small></span>
            </label>)}
          </div>
        </fieldset>)}
        <div className={styles.actions}>
          <button className="button button-primary" type="submit">Run a normal morning <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      </form>
      {footer}
    </>}
    {steps && ran && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal morning: ${steps.length - wrong.length} of ${steps.length} handled right.` : `The search is running on your plan… ${playback.shown} of ${steps.length}`}</p>
      <Readout items={playback.items} plan={ran} />
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole morning</button>}
      {playback.finished && <>
        {wrong.length > 0 && <ol className={styles.steps}>{wrong.map((step) => <StepLine key={(step.actions[0].item as Piece).id} step={step} plan={ran} />)}</ol>}
        <Speaker person={mei} styles={styles} text={wrong.length ? `${wrong.length === 1 ? "One thing" : `${wrong.length} things`} went the wrong way. Open each to see what the plan did to it, change the plan, and run the morning again.` : "Everything went the right way. Research day is when it counts: thirty things, a hard question among them, and the line on the whole day's searches."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the plan</button>
            : <button className="button button-primary" type="button" onClick={onDay}>Go to research day <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the plan</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

// ---- Stage 3: research day -------------------------------------------------------------------------------------------

/** The guess before research day: will the day's p95 hold? The answer a learner most often gets wrong is the second. */
const guesses = [
  { id: "fits", label: "Yes, it stays under", detail: "A few slow searches fit inside a p95" },
  { id: "breaks", label: "No, the hard one breaks it", detail: `Any search over ${timing.limit} ms breaks the line` },
  { id: "slows", label: "No, every search slows", detail: "The rerank adds time to every search" },
];
const guessPrompt = (plan: Plan) => plan.rerank === "flagged"
  ? `Before it runs: your plan reranks hard questions, and each takes ${reranked} ms. Will the day's p95 stay under ${timing.limit}?`
  : plan.rerank === "all" ? `Before it runs: your plan reranks every search. Will the day's p95 stay under ${timing.limit}?`
  : `Before it runs: your plan never reranks. Will the day's p95 stay under ${timing.limit}?`;

function ResearchDay({ plan, state, save, onScene, onPlan, footer, onHeld, stages, shifts, onClose }: {
  plan: Plan;
  state: MissionRulesState;
  save: (next: Plan, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onPlan: (setting?: string) => void;
  footer?: ReactNode;
  onHeld?: () => void;
  stages: StageNav;
  shifts: ShiftState<string>;
  onClose: () => void;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [result, setResult] = useState<DayResult<Piece> | null>(null);
  const [before, setBefore] = useState<DayResult<Piece> | null>(null);
  const playback = usePlanDay(result?.steps ?? null, 480, plan, onScene, { research: true });
  const record = useCallback((run: MissionRun) => save(plan, run), [save, plan]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const limits = pack.day.limits;

  function start() {
    const { result: day, old, run } = workDay<Piece>(anyPack, "big", researchDay(), (customers, dayLimits) => playPlan(plan, customers, dayLimits));
    pending.current = run;
    setBefore(old); setResult(day);
  }

  if (boxLayout(workLayout()) === "talk") {
    const shown = playback.done;
    const sum = (steps: readonly DayStep<Piece>[], pick: (step: DayStep<Piece>) => number) => steps.reduce((total, step) => total + pick(step), 0);
    const watches = (steps: readonly DayStep<Piece>[], on: Plan) => steps.map(handledOfStep).map(({ piece, route }) => queryWatch(piece, route, on));
    // While it runs, the routine searches over the line (a p95 over the first few searches is just the slowest one); the
    // day's p95 is given once all its searches are in.
    const lines = (steps: readonly DayStep<Piece>[], p95: number | null) => {
      const staff = sum(steps, (step) => step.staffMinutes), spend = sum(steps, (step) => step.spendCents), stake = sum(steps, (step) => step.stake);
      return [
        p95 === null ? slowLine(slowRoutine(watches(steps, plan))) : { label: "p95", value: `${p95} ms`, of: `${timing.limit} ms`, bad: p95 > timing.limit },
        { label: "Mei's time", value: `${staff}`, of: `${limits.staffMinutes} min`, bad: staff > limits.staffMinutes },
        { label: "spend", value: formatCents(spend), of: formatCents(limits.spendCents), bad: spend > limits.spendCents },
        ...(stake ? [{ label: "", value: `${stake} wrong or retired handed out`, bad: true }] : []),
      ];
    };
    const finished = result && playback.finished ? (() => {
      const p95 = p95Of(watches(result.steps, plan));
      const old = before ? p95Of(watches(before.steps, oldPlan)) : null;
      const searches = watches(result.steps, plan).filter(Boolean);
      const hard = searches.filter((watch) => watch?.hard).length;
      const right = p95 === null ? null : p95 <= timing.limit ? "fits" : plan.rerank === "all" ? "slows" : "breaks";
      const text = p95 === null ? `No search ran: the archive doesn't fit in one prompt.`
        : right === "fits" && hard ? `p95 ${p95} ms. The hard question took ${reranked} ms, but it was ${hard} of the day's ${searches.length} searches (the other ${result.served - searches.length} things were manuals, notices, readings and wrong answers): inside the 5 in 100 a p95 allows.`
        : right === "slows" ? `p95 ${p95} ms: with the rerank on every search, every search took ${reranked} ms.`
        : `p95 ${p95} ms against the ${timing.limit} ms line.`;
      return {
        passed: result.passed,
        headline: before && before.stake > result.stake && result.stake === 0
          ? <>The old search handed out {before.stake} wrong or retired procedures today. Yours handed out none.</>
          : <>Your plan held research day.</>,
        lines: [{ label: "", value: `${result.correct} of ${result.served} handled right` }, ...lines(result.steps, p95)],
        // The headline already gives the old search's wrong or retired count; this line adds its speed and Mei's time.
        // Both of the old search's counts, labelled so the difference shows: everything it got wrong, and how many of those
        // handed a researcher a wrong or retired procedure (the rest were slow, unlabelled or untraced).
        old: before ? `The old search on the same day: ${before.served - before.correct} of ${before.served} handled wrong${before.stake ? `, ${before.stake} of them by handing out a wrong or retired procedure` : ""}; p95 ${old ?? "—"} ms; ${before.staffMinutes} minutes of Mei's time.${old !== null && p95 !== null && old < p95 ? " Faster, and wrong." : ""}` : undefined,
        guess: guess ? { right: guess === right, text } : undefined,
        goals: [...result.goals.map((goal) => ({ ...goal, label: goalText(goal.label) })), { label: lineGoal, passed: p95 !== null && p95 <= timing.limit }],
        issues: issuesOf(result.steps, plan),
      };
    })() : null;
    return <>
      {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={briefing.hide} onClose={briefing.hide} />}
      <TalkDay title="Research day" stages={stages} job={planJob("bigDay", briefing.show)} skills={examSkills(shifts, [])} onClose={onClose} names={settingNames}
        words={{ guess: guessPrompt(plan), running: "The archive is open: twenty searches, one of them a hard question, and ten manuals, notices, readings and wrong answers. It all runs on your plan.", parts: "settings" }}
        day={{ who: "Mei" }}
        person={finished ? (finished.passed ? { name: mei.name, role: mei.role, portrait: mei.portrait, line: pack.day.held } : { name: nolan.name, role: nolan.role, portrait: nolan.portrait, line: pack.day.missed })
          // The limits are listed under "To hold the day", so Nolan only says what's coming.
          : { name: nolan.name, role: nolan.role, portrait: nolan.portrait, line: "Thirty things today: twenty searches, one of them a hard question, and ten manuals, notices, readings and wrong answers. Nobody's at the table: your index plan handles them all." }}
        before={result ? null : { goals: [...goalLabels(anyPack).map(goalText), lineGoal],
          plan: settings.map(({ id, label, options }) => ({ name: label, value: options.find((option) => option.id === plan[id])?.label ?? "" })),
          note: held ? `Your plan held research day on ${heldOn(held.date)}.` : undefined,
          guesses, onGuess: (id) => { setGuess(id); start(); } }}
        running={result && !playback.finished ? { lines: lines(shown, null), shown: playback.shown, total: result.served, latest: shown.at(-1) ? stepText(shown.at(-1)!, plan) : undefined } : null}
        done={finished} onSkip={playback.skip} onAgain={() => { setResult(null); setGuess(null); }} onPlan={onPlan} progress={footer} />
    </>;
  }
  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker person={nolan} styles={styles} text={pack.day.brief} />
    {held && <p className={styles.note}>Your plan held research day on {heldOn(held.date)}. Run it again any time you change the plan.</p>}
    <PlanSummary plan={plan} />
    <p className={styles.kicker}>To hold the day</p>
    <ul className={styles.goals}>{[...goalLabels(anyPack).map(goalText), lineGoal].map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open the archive <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={() => onPlan()}>Check the plan first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const staff = done.reduce((total, step) => total + step.staffMinutes, 0);
  const spend = done.reduce((total, step) => total + step.spendCents, 0);
  const stake = done.reduce((total, step) => total + step.stake, 0);
  const p95 = playback.finished ? p95Of(playback.items.map(({ piece, route }) => queryWatch(piece, route, plan))) : null;
  const oldItems = before?.steps.map(handledOfStep) ?? [];
  const oldP95 = p95Of(oldItems.map(({ piece, route }) => queryWatch(piece, route, oldPlan)));
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>On the table</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={p95 !== null && p95 > timing.limit || undefined}><dt>p95</dt><dd>{p95 ?? "—"} ms</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Mei's time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={stake > 0 || undefined}><dt>Wrong or retired</dt><dd>{stake}</dd></div>
    </dl>
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={(step.actions[0].item as Piece).id} step={step} plan={plan} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to closing time</button>
    </>}
    {playback.finished && <>
      <Goals goals={[...result.goals.map((goal) => ({ ...goal, label: goalText(goal.label) })), { label: lineGoal, passed: p95 !== null && p95 <= timing.limit }]} styles={styles} />
      <Speaker person={result.passed ? mei : nolan} styles={styles} text={result.passed ? pack.day.held : pack.day.missed} />
      {before && <div className={styles.compare}>
        <p className={styles.kicker}>Side by side on the same day</p>
        <dl>
          <div><dt>Your plan</dt><dd>{result.served - result.correct} wrong · {result.stake} wrong or retired handed out · p95 {p95 ?? "—"} ms · {result.staffMinutes} min</dd></div>
          <div data-old><dt>{pack.day.replacedName}</dt><dd>{before.served - before.correct} wrong · {before.stake} wrong or retired handed out · p95 {oldP95 ?? "—"} ms · {before.staffMinutes} min</dd></div>
        </dl>
        <p className={styles.muted}>The old search: semantic search only, a card per page with a title, no reranking, retired revisions left in, the total time only.</p>
      </div>}
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={(step.actions[0].item as Piece).id} step={step} plan={plan} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button>
          : <><button className="button button-primary" type="button" onClick={() => onPlan()}>Change the plan</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the day again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
