"use client";

// Stage 1 of any mission on layout A (components/missions/work-layouts.tsx), driven by the pack and a small per-desk
// "story": who speaks, what the thing is, the question in real-concept words, the answers (or the desk's own picker),
// hints, and what the room should show. The flow is the cutting table's (components/catalog-desk.tsx): arrival, one
// question, the result on its own screen with Continue, then the day's recap and exam questions. What differs between
// missions (research/mission-map.md) lives in the story, never here.
import { useDeskWork } from "../use-desk-work";
import { CaseContext, useCaseWork, workMarks } from "./case-controls";
import { assess, readyFor, taskFor, type Edits } from "../../lib/missions/case-work";
import { clearDraft } from "../../lib/activity-drafts";
import { rememberCase } from "../../lib/missions/field-notes";
import { RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { checkpoint, readCheckpoint, samePlan } from "./hand-checkpoint";
import { orientationFor } from "../../lib/claude/orientations";
import type { AnyPack, ItemCard } from "../../lib/missions/kit";
import type { RoomReaction } from "../../lib/scene/room-reactions";
import type { ShiftState, ShiftTicket } from "../../lib/shifts/engine";
import { MissionBriefing, useBriefing } from "./briefing";
import { DayRecap, ExamPrimer, ExamSkillList } from "./exam-skills";
import { ExamOffer, examQuestionsOpen, useHandDay } from "./mission-frame";
import { skillKit } from "./pack-skills";
import type { SkillCopy } from "./pack-skills";
import type { Choice, Reading } from "./work";
import { TalkDone, TalkIntro, TalkWork } from "./work-layouts";
import type { StageNav, WorkModel } from "./work-layouts";
import { practiceDayLine, practiceLabel } from "./practice-copy";

type Ticket<I> = ShiftTicket<string, I>;
export type Speaker = WorkModel["person"];
/** One move: the item it was on, the route it took and how that went. `entry` is the place in the day's queue it belongs to
 *  (a follow-up shares its entry with the item it came back from); the day counts entries, not moves. */
export type HandDone<I> = { edits?: Edits; item: I; concept: string; route: string; correct: boolean; ticket: number; entry: number };

export type HandStory<I> = {
  /** The stage's name ("The handover desk"). */
  title: string;
  /** The button that starts the day ("Open the handover desk"). */
  open: string;
  icon?: ReactNode;
  /** What you are doing at this stage, in one or two plain sentences: a quiet line above the speaker on the day's first
   *  item only (once a move is made it goes; "Your job" and the briefing keep it in reach). */
  intro?: string;
  /** What the queue holds, to name the unit the day is counted in ({ one: "invoice", many: "invoices" }): the footer, the
   *  headline and the recap all count the same entries in the queue (a follow-up belongs to its entry). */
  unit?: { one: string; many: string };
  /** What the opener says on a day after the first. */
  returning?: string;
  /** The kind of thing an item is, for skills, hints and notes (default: its ticket's concept). */
  conceptOf?: (item: I, ticket: Ticket<I>) => string;
  /** Who is asking, and what they say: the symptom, never the answer. */
  speaker: (item: I, ticket: Ticket<I>) => Speaker;
  /** The thing in the box (default: the pack's card and papers). `raw` shows the headline as machine text (stream
   * frames, a log); `body` is evidence bigger than a line, hidden while the result is read. */
  box?: (item: I, ticket: Ticket<I>, edits?: Edits) => WorkModel["item"];
  /** The question, in the words of the real concept. It never names the answer. */
  question: (item: I, ticket: Ticket<I>) => string;
  /** The direct answers: each is a route of the pack, worded as an answer to the question. */
  answers?: (item: I, ticket: Ticket<I>) => readonly (Choice & { route: string })[];
  /** Every other move, folded under "Something else" (default: none). */
  more?: (item: I, ticket: Ticket<I>) => readonly (Choice & { route: string })[];
  /** Optional physical arrangement needed to reconstruct a later turn, stored in the same revision as the route. */
  savedWork?: (item: I) => unknown;
  restoreWork?: (item: I, work: unknown, route: string) => void;
  replayRoute?: (item: I, route: string) => boolean;
  /** The desk's own picker in place of answer buttons (a floor plan, a pipeline, a rack). */
  preview?: (item: I, route: string) => ReactNode;
  custom?: (context: { done: readonly HandDone<I>[]; item: I; ticket: Ticket<I>; pick: (route: string, label: string) => void }) => ReactNode;
  /** The custom picker answers in the room, so the box steps aside and the room stays whole (per item, for desks
   * where only some items are answered in the room). */
  inRoom?: boolean | ((item: I) => boolean);
  /** Where to look in the room while the result is on screen ("Watch the plan: the pawn shows how far it got"), fixed
   * or per item and move. */
  watch?: string | ((item: I, route: string) => string | undefined);
  /** The Continue button's words, for desks whose items aren't named after people ("Next request"). */
  nextLabel?: string;
  /** A line added to the result, whichever way it went (what the request was really after). */
  resultNote?: (item: I, route: string) => string | undefined;
  /** Something shown under the result line, whichever way it went (a free second look at what the move did). */
  resultExtra?: (item: I, route: string, correct: boolean, done: readonly HandDone<I>[], final: boolean) => ReactNode;
  /** Where to look, then the rule. Never the answer. */
  hints?: (item: I, ticket: Ticket<I>) => readonly string[];
  /** The rule behind a right move, said after it. */
  rightRule?: (concept: string, item?: I) => string | undefined;
  /** Why a miss went wrong, about this item and the answer picked (`route`; default: the pack's concept note). */
  missNote?: (item: I, concept: string, route: string) => string | undefined;
  /** Who explains the result (default: the pack's `people.why(concept)`), so it can be whoever raised this item. */
  why?: (concept: string, item: I) => { name: string };
  /** The day's recap, before the exam questions are checked: what to look for on each kind played (never the rule, which
   *  would answer the questions beside it). Without it the recap shows only the scores until the questions are done. */
  clue?: (concept: string) => string | undefined;
  /** The day's numbers after "N of M done". */
  readings?: (done: readonly HandDone<I>[]) => readonly Reading[];
  /** What the room shows: everything done so far, who is at the desk, and whether a result is being read. */
  scene: (state: { edits: Edits; done: readonly HandDone<I>[]; current: { item: I; ticket: Ticket<I> } | null; reviewing: boolean; base: number }) => RoomReaction | null;
  /** The next stage, offered at the end of any day once that stage is open (the stage menu says which is). */
  next?: string;
  skills?: SkillCopy;
  /** Name the exam skill under the question and mark its chip before the pick (default off: where each kind of item has
   *  one right answer, the skill gives the answer away). The result names the skill after every pick either way. */
  skillBeforePick?: boolean;
};

type Entry<I> = { ticket: number; item: I; done: boolean };

const boxOf = (card: ItemCard, papers: readonly { title: string; text: string }[]): WorkModel["item"] =>
  ({ kind: card.heading, headline: card.quote ? `“${card.quote}”` : undefined, lines: card.lines ?? [], papers: papers.map(({ title, text }) => ({ title, text })) });

export function TalkHand<I>({ pack, story, shifts, onRecorded, onScene, progress, first, stages, onClose, onNext, currentGuide = false }: {
  pack: AnyPack;
  story: HandStory<I>;
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode;
  /** No day has counted yet: the briefing opens by itself and the opener's first line is used. */
  first: boolean;
  stages: StageNav;
  onClose: () => void;
  onNext?: () => void;
  currentGuide?: boolean;
}) {
  const hand = useHandDay<I>(pack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [entries, setEntries] = useState<readonly Entry<I>[]>([]);
  const [cursor, setCursor] = useState(0);
  const [done, setDone] = useState<readonly HandDone<I>[]>([]);
  const [base, setBase] = useState(0);
  // After a move the result has the box to itself until Continue (which brings a follow-up item, the next one, or the end).
  const [review, setReview] = useState<{ choice: string; route: string; correct: boolean; follow?: I; next: number | null } | null>(null);
  const [outcome, setOutcome] = useState<WorkModel["outcome"]>(null);
  // The moves a hint was opened for, by their place in `done` (the Hint resets for every item, follow-ups included).
  const [hinted, setHinted] = useState<ReadonlySet<number>>(new Set());
  const briefing = useBriefing("hand", first && hand.available);
  const kit = useMemo(() => skillKit(pack, story.skills ?? {}, currentGuide), [pack, story.skills, currentGuide]);

  const plan = hand.plan;
  const entry = phase === "work" ? entries[cursor] ?? null : null;
  const ticket = entry && plan ? plan.tickets[entry.ticket] as Ticket<I> : null;
  const conceptOf = (item: I, at: Ticket<I>) => story.conceptOf?.(item, at) ?? at.concept;

  const work = useCaseWork(pack.id, entry?.item, cursor === entries.length - 1, ticket?.id,
    done.length - Number(!!review), hand.practiceSeed.current);
  useDeskWork(review ? { desk: pack.id, status: review.correct ? "accepted" : "review", marks: workMarks(work) } : undefined);
  const scene = useMemo(() => story.scene({ edits: work.edits, done, current: entry && ticket ? { item: entry.item, ticket } : null, reviewing: !!review, base }),
    [story, done, entry, ticket, review, base, work.edits]);
  useEffect(() => { onScene(scene); }, [scene, onScene]);

  function start(practice: boolean) {
    const next = hand.start(practice);
    checkpoint(pack.id, next, [], hand.practiceSeed.current, true);
    setEntries(next.tickets.flatMap((at, index) => at.items.map((item) => ({ ticket: index, item: item as I, done: false }))));
    setCursor(0); setDone([]); setReview(null); setOutcome(null); setHinted(new Set()); setBase(Date.now() % 1_000_000 * 100); setPhase("work");
  }

  const restored = useRef(false);
  const [draftStatus, setDraftStatus] = useState("");
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const draft = readCheckpoint(pack.id);
    if (!draft || (!hand.available && draft.seed === undefined)) return;
    const next = hand.start(draft.seed !== undefined, draft.seed);
    try {
      if (!samePlan(draft, next)) throw Error("Day changed");
      const queue: Entry<I>[] = next.tickets.flatMap((at, ticket) => at.items.map(item => ({ ticket, item, done: false })));
      const past: HandDone<I>[] = [];
      let index = 0;
      for (const { route, work, edits } of draft.moves) {
        const current = queue[index];
        if (!current || !(story.replayRoute?.(current.item, route) ?? pack.routes.some(r => r.id === route))) throw Error("Unknown move");
        const { item, ticket } = current;
        story.restoreWork?.(item, work, route);
        // Moves from before evidence was graded retain their original route-only scoring.
        const task = taskFor(pack.id, item, index === queue.length - 1);
        const result = hand.decide(ticket, item, route, next, edits && task ? assess(task, edits, route) : undefined);
        past.push({ item, ticket, edits, entry: index, concept: conceptOf(item, next.tickets[ticket]), correct: result.correct, route });
        if (result.follow !== undefined) current.item = result.follow;
        else { current.done = true; index++; }
      }
      if (!queue[index]) throw Error("Day finished");
      setHinted(new Set(draft.moves.flatMap(({ hinted }, at) => hinted ? [at] : [])));
      setCursor(index); setDone(past); setEntries(queue); setPhase("work");
      setDraftStatus("Resumed on this device");
    } catch {
      hand.reset();
      checkpoint(pack.id, next, []);
    }
  }, [hand, pack, conceptOf]);

  function pick(route: string, label: string) {
    if (!entry || !ticket || review) return;
    const concept = conceptOf(entry.item, ticket);
    if (!readyFor(work.task, work.edits, route)) return;
    const edits = work.task ? work.edits : undefined;
    const assessment = work.task && edits ? assess(work.task, edits, route) : undefined;
    const result = hand.decide(entry.ticket, entry.item, route, plan, assessment);
    if (pack.id === "central-library") clearDraft("threads-" + pack.id);
    if (pack.id === "enrollment-table") clearDraft("papers-" + pack.id);
    clearDraft("notes-" + pack.id);
    rememberCase(pack.id, { concept, caseName: ticket.customer, choice: label, outcome: result.text });
    setDone([...done, { edits, item: entry.item, concept, route, correct: result.correct, ticket: entry.ticket, entry: cursor }]);
    const note = assessment && !assessment.correct ? undefined : result.correct ? story.rightRule?.(concept, entry.item)
      : story.missNote?.(entry.item, concept, route) ?? (pack.content.conceptNotes as Record<string, { note: string }>)[concept]?.note;
    const extra = story.resultNote?.(entry.item, route);
    const who = story.why?.(concept, entry.item) ?? pack.people.why(concept);
    setOutcome({ correct: result.correct, text: extra ? `${result.text} ${extra}` : result.text, skill: kit.tag(concept),
      why: note ? { who: who.name.split(" ")[0], note } : undefined });
    const remaining = entries.map((_, index) => index).filter((index) => index !== cursor && !entries[index].done);
    setReview({ choice: label, route, correct: result.correct, follow: result.follow as I | undefined, next: remaining[0] ?? null });
    const finished = result.follow === undefined && !remaining.length;
    if (plan && !finished) {
      const saved = checkpoint(pack.id, plan, [...done, { route, edits, item: entry.item }].map((move, index) =>
        ({ route: move.route, edits: move.edits, hinted: hinted.has(index), work: story.savedWork?.(move.item) })), hand.practiceSeed.current);
      setDraftStatus(saved ? "Saved on this device" : "Changes in memory only");
    }
    if (finished) hand.finish();
  }

  function proceed() {
    if (!review) return;
    if (review.follow !== undefined) {
      // The same person, with what the move brought back (a retry's result, a form returned complete).
      setEntries(entries.map((value, index) => index === cursor ? { ...value, item: review.follow as I } : value));
    } else {
      setEntries(entries.map((value, index) => index === cursor ? { ...value, done: true } : value));
      if (review.next === null) setPhase("done"); else setCursor(review.next);
    }
    setReview(null);
  }

  // A chip's key rule waits until its skill has been answered today (right or not): before that it would answer the item.
  const skills = kit.skills(hand.saved ?? shifts, done.filter(({ correct }) => correct).map(({ concept }) => concept), done.map(({ concept }) => concept));
  const skillList = <ExamSkillList skills={skills} />;
  const job = pack.guide?.hand ? { goal: pack.guide.hand.goal, steps: pack.guide.hand.steps, onBriefing: briefing.show } : undefined;
  const opener = pack.people.brief;
  // One unit everywhere: an entry in the queue. It is right when every move on it was (as the shift record counts a
  // ticket), and filed under the kind of its first item. The headline, the footer's count and its misses use it.
  const moves = done.map((move, index) => ({ ...move, index, hinted: hinted.has(index) }));
  const tally = entries.flatMap((_, at) => {
    const own = moves.filter(({ entry: place }) => place === at);
    return own.length ? [{ at, concept: own[0].concept, right: own.every(({ correct }) => correct), moves: own }] : [];
  });
  // The recap, per exam skill: each entry counts once under every skill its moves used (a follow-up of another kind
  // included, so its skill isn't listed as "still to come"), right when every move of that skill on it was, and hinted
  // where the hint was opened: on a move of that skill, so a hint is counted on the item that used it.
  const met = tally.reduce((map, { moves: own }) => {
    const bySkill = new Map<string, typeof own>();
    for (const move of own) { const code = kit.objectiveOf(move.concept); bySkill.set(code, [...bySkill.get(code) ?? [], move]); }
    for (const [code, list] of bySkill) {
      const value = map.get(code) ?? { right: 0, total: 0, hinted: 0, hintedMissed: 0 };
      const right = list.every(({ correct }) => correct), helped = list.some(({ hinted: used }) => used);
      map.set(code, { right: value.right + Number(right), total: value.total + 1, hinted: value.hinted + Number(helped), hintedMissed: value.hintedMissed + Number(helped && !right) });
    }
    return map;
  }, new Map<string, { right: number; total: number; hinted: number; hintedMissed: number }>());
  // The kinds played today under each skill met: the recap names only these.
  const played = moves.reduce((map, { concept }) => {
    const code = kit.objectiveOf(concept);
    return map.set(code, [...new Set([...(map.get(code) ?? []), concept])]);
  }, new Map<string, readonly string[]>());
  /** The recap's skills: before the exam questions are checked, what to look for (or nothing), never the rule beside an
   *  unanswered question; after, the rules of the kinds played today (the lesson's rule when the desk gives none). */
  const recapSkills = (examOpen: boolean) => skills.map((skill) => {
    const kinds = played.get(skill.code);
    if (!kinds) return skill;
    if (examOpen) return { ...skill, rule: undefined, hold: true, plain: [...new Set(kinds.flatMap((concept) => story.clue?.(concept) ?? []))] };
    return { ...skill, plain: [...new Set(kinds.flatMap((concept) => story.skills?.rule?.(concept) ?? []))] };
  });
  const wrong = tally.filter(({ right }) => !right).length;
  const unit = (count: number) => story.unit ? ` ${count === 1 ? story.unit.one : story.unit.many}` : "";
  // An entry is done once its last move is made (a result being read counts, unless a follow-up comes back).
  const finished = (value: Entry<I>, index: number) => value.done || (index === cursor && !!review && review.follow === undefined);
  const handled = entries.filter(finished).length;
  // The footer's misses are some of the done ones (a miss on an entry still coming back waits until it is done).
  const missed = tally.filter(({ at, right }) => !right && finished(entries[at], at)).length;
  // Proper names the "You chose …" line must keep as written: the mission's people and today's queue.
  const names = useMemo(() => [...new Set([pack.people.brief.name, pack.people.summary.name,
    ...Object.keys(pack.content.conceptNotes as Record<string, unknown>).map((concept) => pack.people.why(concept).name),
    ...(plan?.tickets.map(({ customer }) => customer) ?? [])].flatMap((name) => name.split(/\s+/)).filter((word) => /^\p{Lu}/u.test(word)))], [pack, plan]);

  const model: WorkModel | null = entry && ticket ? (() => {
    const concept = conceptOf(entry.item, ticket);
    const answers = story.answers?.(entry.item, ticket) ?? [];
    const more = story.more?.(entry.item, ticket) ?? [];
    const routeOf = (key: string) => [...answers, ...more].find((choice) => choice.key === key);
    // Each item shown (a follow-up included) is its own: its first move's place in `done`, so its folds start closed.
    const shown = done.length - (review ? 1 : 0);
    // Moves already made on this entry before the item in front of you (a follow-up), for the footer's "step 2".
    const again = done.slice(0, shown).filter(({ entry: place }) => place === cursor).length;
    return {
      intro: shown === 0 ? story.intro : undefined,
      person: story.speaker(entry.item, ticket),
      item: { ...story.box?.(entry.item, ticket, work.edits) ?? boxOf(pack.card(entry.item), pack.context?.({ ...ticket, items: [entry.item] } as never) ?? []), id: String(shown) },
      question: story.question(entry.item, ticket),
      groups: [],
      answers, more,
      custom: story.custom?.({ done, item: entry.item, ticket, pick }),
      inRoom: typeof story.inRoom === "function" ? story.inRoom(entry.item) : story.inRoom,
      hints: story.hints?.(entry.item, ticket),
      onHint: () => setHinted((before) => new Set([...before, done.length])),
      queue: { label: pack.copy.itemsLabel, unit: story.unit?.many, current: cursor, onPick: () => undefined, missed, again,
        items: entries.map((value, index) => ({ key: String(index), name: (plan!.tickets[value.ticket] as Ticket<I>).customer, done: finished(value, index) })) },
      readings: story.readings?.(done) ?? [],
      outcome,
      onPick: (key) => { const choice = routeOf(key); if (choice) pick(choice.route, choice.label); },
      review: review ? { choice: review.choice,
        next: review.follow !== undefined ? ticket.customer : review.next === null ? null : (plan!.tickets[entries[review.next].ticket] as Ticket<I>).customer,
        onContinue: proceed, nextLabel: story.nextLabel,
        watch: typeof story.watch === "function" ? story.watch(entry.item, review.route) : story.watch,
        extra: story.resultExtra?.(entry.item, review.route, review.correct, done, review.follow === undefined && review.next === null) } : null,
      draftStatus, onBack: () => setPhase("brief"),
      skills, currentSkill: kit.objectiveOf(concept), skillBeforePick: story.skillBeforePick,
      onClose, title: story.title, step: done.length, job, names,
    };
  })() : null;

  const underWay = phase === "brief" && !!plan && !hand.record && entries.length > 0;
  const record = hand.record;
  // The next stage is offered at the end of any day once it is open: the first counted day opens it (before the stage
  // menu has caught up with the record), and the menu says whether it is open on any later or practice day.
  const after = stages.items[stages.items.findIndex(({ id }) => id === stages.current) + 1];
  const next = story.next && onNext && (hand.firstCounted || (after && !after.locked)) ? { label: story.next, onClick: onNext } : undefined;
  const closing = (minutes: number) => {
    if (!minutes) return pack.copy.closingClean;
    const line = pack.copy.closingSome(minutes);
    // A closing line that says "come back tomorrow" contradicts the next-stage button beside it.
    return next ? line.replace(/\s*Come back tomorrow[^.]*\./, "") : line;
  };

  return <>
    {briefing.open && <MissionBriefing pack={pack} stage="hand" started={phase !== "brief"} onStart={() => underWay ? setPhase("work") : start(!hand.available)} onClose={briefing.hide} />}
    {phase === "brief" && <TalkIntro title={story.title} stages={stages} onClose={onClose} about={orientationFor(pack.missionId)?.text} job={job} skills={skills}
      person={{ name: opener.name, role: opener.role, portrait: opener.portrait,
        line: hand.available ? (first ? pack.copy.first : story.returning ?? pack.copy.first) : practiceDayLine("Today's work is done.") }}
      start={underWay ? { label: `Back to ${story.title.charAt(0).toLowerCase()}${story.title.slice(1)}`, icon: story.icon, onClick: () => setPhase("work"), note: `${handled} of ${entries.length}${unit(entries.length)} handled so far` }
        : hand.available ? { label: story.open, icon: story.icon, onClick: () => start(false) }
        : { label: practiceLabel(), icon: <RotateCcw size={16} aria-hidden="true" />, onClick: () => start(true) }}
      onBriefing={briefing.show} progress={progress?.(null, skillList)}
      prepare={<ExamPrimer skills={skills} today={first ? kit.firstDay() : new Set(kit.objectives())} />} />}
    {model && <CaseContext.Provider value={{ ...work, preview: key => entry && story.preview?.(entry.item,key) }}><TalkWork model={model} /></CaseContext.Provider>}
    {phase === "done" && plan && record && hand.saved && <TalkDone title={story.title} stages={stages} skills={skills} onClose={onClose} practice={!!record.practice}
      person={{ name: pack.people.summary.name, role: pack.people.summary.role, portrait: pack.people.summary.portrait, line: closing(record.callbackMinutes) }}
      result={<>You handled <strong>{tally.length - wrong} of {tally.length}{unit(tally.length)}</strong> right.{record.counts?.stake ? <> {pack.copy.stakeLabel}: <strong>{record.counts.stake}</strong>.</> : null}</>}
      recap={(examOpen) => <DayRecap skills={recapSkills(examOpen)} met={met} lookFor={examOpen} />}
      exam={<ExamOffer pack={pack} plan={plan} shifts={hand.saved} record={record} onDone={hand.afterQuestions} noun="today's work" autoOpen />}
      examOpen={examQuestionsOpen(pack, plan, hand.saved, record)}
      next={next}
      again={{ label: pack.copy.back, onClick: () => { hand.reset(); setPhase("brief"); setEntries([]); setDone([]); setOutcome(null); setReview(null); } }}
      progress={progress?.(null, skillList)} />}
  </>;
}
