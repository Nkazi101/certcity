"use client";

import { useDeskWork } from "./use-desk-work";
import { lessonSkill, StudyLink } from "./missions/study-link";
import { Maximize2, Minimize2 } from "lucide-react";
import { CaseReplay, DispatchExample, SchoolHistory, Transfer } from "./missions/field-work";
import { readProof, saveProof } from "../lib/shifts/proof-draft";
import { fingerprint, clearDraft, readDraft, saveDraft } from "../lib/activity-drafts";
import { ArrowRight, Check, PhoneCall, RotateCcw, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import type { TrackId } from "../lib/claude/blueprints";
import { lessonHref, lessonObjectiveFor } from "../lib/claude/lessons/paths";
import {
  chooseLine, completedShifts, isMultiResponse, localDate, nextShiftNumber, planShift, proofFor, proofKeys, proofReady, proofRight,
  proofSelect, recordShift, shiftAvailableToday, streak, togglePick,
} from "../lib/shifts/engine";
import type { Decision, ProofQuestion, ShiftContent, ShiftPlan, ShiftRecord, ShiftState, ShiftTicket } from "../lib/shifts/engine";
import { readShiftState, saveShiftState } from "../lib/shifts/storage";
import type { ReactionKind, RoomReaction, StationMark } from "../lib/scene/room-reactions";
import { QuestionReport } from "./academy/question-report";
import { IllustratedPortrait } from "./illustrated-portrait";
import styles from "./shift-panel.module.css";
import { practiceLabel } from "./missions/practice-copy";
import { Glossed, GlossaryScope, LessonPeekLink, TermLabel } from "./glossary/peek";
import { defineTerm } from "../lib/glossary";

export type Speaker = { name: string; role: string; portrait?: string };
export type DeskOutcome<I> = {
  correct: boolean; text: string; cost: number; counts?: Record<string, number>; follow?: I;
  /** How the room shows this resolution (defaults from `correct`): see ReactionKind. */
  scene?: ReactionKind;
  /** A brief mark over a station in the room, e.g. the lookup terminal on a retry. */
  flash?: { station: string; mark: StationMark };
};

/** How one building's shift looks and judges its work; the panel runs the shared day around it. */
export type ShiftDesk<C extends string, I, R extends string> = {
  /** Storage id for the daily missions (lib/shifts/storage.ts). */
  id: string;
  track: TrackId;
  content: ShiftContent<C, I>;
  building: string;
  routes: readonly { id: R; label: string; hint: string }[];
  routesLabel: string;
  itemsLabel: string;
  people: { brief: Speaker; summary: Speaker; why: (concept: C) => Speaker };
  itemKey: (item: I) => string;
  itemLabel: (item: I, ticket: ShiftTicket<C, I>) => string;
  renderItem: (item: I, ticket: ShiftTicket<C, I>) => ReactNode;
  /** Field names on the items that the glossary can define. */
  fieldTerms?: (items: readonly I[], ticket: ShiftTicket<C, I>) => string[];
  /** Shown under the person's line: order numbers, the papers on the desk… */
  renderTicket: (ticket: ShiftTicket<C, I>) => ReactNode;
  /** When set, items arrive after a button press (e.g. "Run the lookup"). */
  reveal?: { label: (ticket: ShiftTicket<C, I>) => string; busy: string };
  consequence: (item: I, route: R) => DeskOutcome<I>;
  /** What the system the learner replaced would have done with an item that just arrived (retries excluded). Recorded
   *  beside the learner's result so the city impact can say what changed. */
  baseline?: (item: I) => DeskOutcome<I>;
  /** Pair tickets: match each item to the request it answers. */
  pair?: {
    help: string;
    slots: (ticket: ShiftTicket<C, I>) => { id: string; title: string; detail: string }[];
    slotOf: (item: I) => string;
    outcome: (ticket: ShiftTicket<C, I>, wrong: I | undefined) => string;
  };
  reactions: { happy: readonly string[]; unhappy: readonly string[] };
  copy: {
    opening: (state: ShiftState<C>, number: number, introduces: readonly C[]) => string;
    done: string;
    howto: string;
    retrying?: string;
    person: string;
    meter: (minutes: number) => string;
    cost: (outcome: DeskOutcome<I>) => string;
    summary: (record: ShiftRecord<C>) => readonly (readonly [label: string, value: string])[];
    closing: (record: ShiftRecord<C>) => string;
    back: string;
  };
};

type Phase = "brief" | "work" | "proof" | "done";
type Shown<I> = DeskOutcome<I> & { ticketId: string; reaction: string };

export function ShiftPanel<C extends string, I, R extends string>({ desk, note, onClose, onScene, onProgress, tabs, intro, footer, onRecorded }: {
  desk: ShiftDesk<C, I, R>;
  /** Shown under the header, e.g. a building's stages. */
  tabs?: ReactNode;
  /** Shown first in the brief, e.g. what this place is for a first visit. */
  intro?: ReactNode;
  /** Shown at the end of the brief and the summary: the module's progress. Given the optional exam-question offer after a
   *  shift (null in the brief), so progress is where a shift connects to exam practice. */
  footer?: (bridge: ReactNode | null) => ReactNode;
  /** After a shift is saved. */
  onRecorded?: (state: ShiftState<C>) => void;
  /** An extra line in the brief (for example, about the learner's own saved work). */
  note?: string | null;
  onClose: () => void;
  /** Drives the room: the waiting line, the callback bench and each routing outcome. */
  onScene: (scene: RoomReaction | null) => void;
  /** Tickets left (null outside work) and callbacks owed, for buildings with other live props. */
  onProgress?: (ticketsLeft: number | null, callbacks: number) => void;
}) {
  const { content } = desk;
  const [state, setState] = useState<ShiftState<C> | null>(null);
  const [expanded, expand] = useState(false);
  const [practice, setPractice] = useState(false);
  const [phase, setPhase] = useState<Phase>("brief");
  const [plan, setPlan] = useState<ShiftPlan<C, I> | null>(null);
  const [ticketIndex, setTicketIndex] = useState(0);
  const [queue, setQueue] = useState<I[]>([]);
  const [looking, setLooking] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [paired, setPaired] = useState<Record<string, string>>({});
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [outcome, setOutcome] = useState<Shown<I> | null>(null);
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (outcome && !outcome.follow) {
      feedback.current?.focus({ preventScroll: true });
      feedback.current?.scrollIntoView({ block: "nearest" });
    }
  }, [outcome]);
  const [pending, setPending] = useState<R | null>(null);
  const send = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (pending) send.current?.scrollIntoView({ block: "nearest" }); }, [pending]);
  const [proof, setProof] = useState<ProofQuestion<C>[]>([]);
  const [proofIndex, setProofIndex] = useState(0);
  const [proofPicks, setProofPicks] = useState<string[]>([]);
  const [proofChecked, setProofChecked] = useState(false);
  const [proofResults, setProofResults] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<ShiftState<C> | null>(null);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const [serial, setSerial] = useState(0);
  const [kinds, setKinds] = useState<Record<string, ReactionKind>>({});
  const [flash, setFlash] = useState<RoomReaction["flash"]>(null);
  /** Items that came from a retry: the replaced system never retried, so they carry no baseline of their own. */
  const followed = useRef(new Set<string>());
  const heading = useRef<HTMLHeadingElement>(null);

  const prior = useRef<string[][]>([]);
  const counterKey = "counter-" + desk.id;
  type Move = { ticket: number; route: string } | { ticket: number; item: string; slot: string };
  const moves = useRef<Move[]>([]);
  const seed = useRef<number | undefined>(undefined);
  function persist(advanced: boolean, preview?: R, pairing = false) {
    if (!plan) return;
    saveDraft(counterKey, { date: localDate(), seed: seed.current, signature: fingerprint(plan.tickets), moves: moves.current, advanced, preview, pairing });
  }
  function remember(move: Move) {
    if (!plan) return;
    moves.current.push(move);
    persist(false);
  }
  function rememberProof(picks: string[], checked: boolean) {
    if (recordId) saveProof(desk.id, recordId, proof, prior.current, picks, checked);
  }

  useEffect(() => {
    const saved = readShiftState<C>(desk.id);
    setState(saved);
    const review = readProof(desk.id, saved, content.proofQuestions);
    if (review) {
      prior.current = review.prior;
      setProof(review.questions); setProofIndex(review.index); setProofPicks(review.picks);
      setProofChecked(review.checked); setProofResults(review.results); setSaved(saved);
      setRecordId(review.record.id); setPractice(!!review.record.practice); setPhase("proof");
      return;
    }
    const draft = readDraft<{ date: string; seed?: number; signature: string; moves: Move[]; advanced?: boolean; preview?: R; pairing?: boolean }>(counterKey,
      d => d.date === localDate() && (d.seed === undefined ? shiftAvailableToday(saved) : Number.isSafeInteger(d.seed))
        && Array.isArray(d.moves) && (d.moves.length > 0 || !!d.preview || !!d.pairing) && d.moves.length <= 500);
    if (!draft) return;
    const n = nextShiftNumber(saved);
    const number = draft.seed === undefined ? n : Math.max(content.unlockOrder.length, n);
    const next = planShift(content, saved, number, draft.seed ?? n);
    if (draft.signature !== fingerprint(next.tickets)) return;
    const made: Decision[] = [];
    const scenes: Record<string, ReactionKind> = {};
    let at = 0;
    let follow: I | undefined;
    let result: Shown<I> | null = null;
    let pairs: Record<string, string> = {};
    const repeats = new Set<string>();
    for (const move of draft.moves) {
      if (result) { at++; result = null; pairs = {}; }
      const ticket = next.tickets[at];
      if (!ticket || !move || typeof move !== "object" || move.ticket !== at) return;
      if ("route" in move) {
        const route = desk.routes.find(r => r.id === move.route);
        if (!route || ticket.kind === "pair") return;
        const item = follow ?? ticket.items[0];
        const answer = routeResult(ticket, item, route.id, repeats, made.length);
        made.push(answer.decision);
        scenes[ticket.id] = answer.kind;
        follow = answer.outcome.follow;
        if (follow) repeats.add(desk.itemKey(follow));
        else result = answer.outcome;
      } else {
        if (!desk.pair || ticket.kind !== "pair" || !ticket.items.some(i => desk.itemKey(i) === move.item)
          || !desk.pair.slots(ticket).some(s => s.id === move.slot)) return;
        if (pairs[move.item] || Object.values(pairs).includes(move.slot)) return;
        pairs[move.item] = move.slot;
        if (Object.keys(pairs).length < ticket.items.length || (draft.pairing && move === draft.moves.at(-1))) continue;
        const answer = pairResult(ticket, [...ticket.items].reverse(), pairs, made.length);
        made.push(...answer.decisions);
        result = answer.outcome;
        scenes[ticket.id] = result.correct ? "served" : "callback";
      }
    }
    if (draft.advanced && result && at + 1 < next.tickets.length) {
      at++; result = null; pairs = {};
    }
    const preview = desk.routes.find(r => r.id === draft.preview);
    setPending(preview?.id ?? null);
    const queue = follow ? [follow] : next.tickets[at].kind === "pair" && (Object.keys(pairs).length || draft.pairing)
      ? [...next.tickets[at].items].reverse() : (!desk.reveal || preview) && !result ? [...next.tickets[at].items] : [];
    moves.current = draft.moves; seed.current = draft.seed; followed.current = repeats;
    setPlan(next); setTicketIndex(at); setQueue(queue); setPaired(pairs); setPractice(draft.seed !== undefined);
    setSelected(queue.map(desk.itemKey).find(key => !pairs[key]) ?? null);
    setOutcome(result); setKinds(scenes); setDecisions(made); setPhase("work");
  }, [desk.id]);

  const ticket = plan?.tickets[ticketIndex] ?? null;
  const owed = (made: readonly Decision[]) => made.reduce((sum, { cost }) => sum + cost, 0);
  const callbackMinutes = owed(decisions);
  const wrongTickets = (upTo: number) => plan ? plan.tickets.slice(0, upTo).filter(({ id }) => decisions.some((decision) => decision.ticketId === id && !decision.correct)).length : 0;

  // Customers resolved so far: the one at the desk leaves as soon as their routing is final.
  const resolved = !plan ? 0 : phase === "work" ? ticketIndex + (outcome && !outcome.follow ? 1 : 0) : phase === "brief" ? 0 : plan.tickets.length;
  const lastResolved = plan && resolved > 0 ? plan.tickets[resolved - 1] : null;
  const owedTickets = wrongTickets(resolved);
  const lastCorrect = lastResolved ? decisions.filter(({ ticketId }) => ticketId === lastResolved.id).every(({ correct }) => correct) : true;
  useDeskWork(phase === "work" ? { desk: desk.id, status: outcome ? outcome.correct ? "accepted" : "review" : pending || Object.keys(paired).length ? "routed" : "editing",
    lane: pending ? desk.routes.findIndex(r => r.id === pending) : undefined, marks: ticket?.kind === "pair" && desk.pair ? Object.values(paired).map(slot => desk.pair!.slots(ticket).findIndex(s => s.id === slot)) : decisions.slice(-6).map(d => Number(d.correct)) } : undefined);
  const previewSize = state ? content.size(nextShiftNumber(state)) : 5;

  useEffect(() => {
    if (!onProgress) return;
    if (!plan || phase === "brief") return onProgress(null, 0);
    onProgress(phase === "work" ? plan.tickets.length - ticketIndex : 0, wrongTickets(plan.tickets.length));
  }, [plan, phase, ticketIndex, decisions, onProgress]);
  useEffect(() => () => onProgress?.(null, 0), [onProgress]);

  useEffect(() => {
    if (!state) return;
    const waiting = phase === "brief" ? (shiftAvailableToday(state) ? previewSize : 0) : plan ? Math.max(0, plan.tickets.length - resolved) : 0;
    // What the room shows: who leaves and how, the mark on each person owed a call, and parcels left stranded by a
    // false "no order found".
    const done = plan ? plan.tickets.slice(0, resolved) : [];
    const benchKinds = done.filter(({ id }) => decisions.some((decision) => decision.ticketId === id && !decision.correct)).map(({ id }) => kinds[id] ?? "callback");
    const stranded = decisions.filter(({ ticketId }) => done.some(({ id }) => id === ticketId)).reduce((sum, { counts }) => sum + (counts?.falseNotFound ?? 0), 0);
    onScene({ waiting, callbacks: owedTickets, benchKinds, stranded, flash,
      event: lastResolved ? { token: serial * 100 + resolved, correct: lastCorrect, kind: kinds[lastResolved.id] } : null, frame: true });
  }, [state, phase, plan, resolved, owedTickets, lastResolved, lastCorrect, serial, previewSize, onScene, decisions, kinds, flash]);
  useEffect(() => () => onScene(null), [onScene]);

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [phase, ticketIndex]);

  const shiftNumber = state ? nextShiftNumber(state) : 1;
  const available = state ? shiftAvailableToday(state) : true;
  const opening = useMemo(() => {
    if (!state) return "";
    return desk.copy.opening(state, shiftNumber, planShift(content, state, shiftNumber).introduces);
  }, [state, shiftNumber, desk, content]);

  function start(asPractice: boolean) {
    if (!state) return;
    const number = asPractice ? Math.max(content.unlockOrder.length, shiftNumber) : shiftNumber;
    setPractice(asPractice);
    setSerial((value) => value + 1);
    moves.current = [];
    seed.current = asPractice ? Date.now() % 100_000 : undefined;
    const next = planShift(content, state, number, seed.current ?? number);
    setPlan(next);
    setKinds({});
    followed.current = new Set();
    setTicketIndex(0);
    arrive(next.tickets[0]);
    setDecisions([]);
    setOutcome(null);
    setPaired({});
    setPhase("work");
  }

  /** Without a reveal step, the ticket's items are on the counter as soon as the person steps up. */
  function arrive(next: ShiftTicket<C, I> | undefined) {
    if (!next || desk.reveal) {
      setQueue([]);
      return;
    }
    setQueue([...next.items]);
    setSelected(next.kind === "pair" ? null : desk.itemKey(next.items[0]));
  }

  function reveal() {
    if (!ticket) return;
    setLooking(true);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
      // Parallel results come back in reverse order, so arrival order is a trap.
      setQueue(ticket.kind === "pair" ? [...ticket.items].reverse() : [...ticket.items]);
      setSelected(ticket.kind === "pair" ? null : desk.itemKey(ticket.items[0]));
      setLooking(false);
    }, reduce ? 0 : 650);
  }

  function routeResult(ticket: ShiftTicket<C, I>, item: I, choice: R, repeats: Set<string>, count: number) {
    const result = desk.consequence(item, choice);
    const before = desk.baseline && !repeats.has(desk.itemKey(item)) ? desk.baseline(item) : undefined;
    const decision: Decision = { ticketId: ticket.id, correct: result.correct, cost: result.cost, counts: result.counts,
      ...(before && { baseline: { cost: before.cost, counts: before.counts } }) };
    const reaction = result.follow ? "" : pick(result.correct ? desk.reactions.happy : desk.reactions.unhappy, count);
    return { decision, kind: result.scene ?? (result.correct ? "served" : "callback") as ReactionKind,
      outcome: { ...result, ticketId: ticket.id, reaction } };
  }

  function choose(choice: R | null) {
    const next = pending === choice ? null : choice;
    setPending(next);
    persist(false, next ?? undefined);
  }
  function route(choice: R) {
    setPending(null);
    if (!ticket || outcome || ticket.kind === "pair") return;
    const item = queue[0];
    if (!item) return;
    const { outcome: result, kind, decision } = routeResult(ticket, item, choice, followed.current, decisions.length);
    remember({ ticket: ticketIndex, route: choice });
    setDecisions((current) => [...current, decision]);
    setKinds((current) => ({ ...current, [ticket.id]: kind }));
    if (result.flash) setFlash({ token: Date.now(), ...result.flash });
    if (result.follow) {
      followed.current.add(desk.itemKey(result.follow));
      setOutcome({ ...result, ticketId: ticket.id, reaction: "" });
      return;
    }
    setQueue([]);
    setOutcome(result);

  }

  function pairTo(slotId: string) {
    const pair = desk.pair;
    if (!pair || !ticket || ticket.kind !== "pair" || !selected || outcome) return;
    const item = queue.find((entry) => desk.itemKey(entry) === selected);
    if (!item || paired[selected] || Object.values(paired).includes(slotId)) return;
    const next = { ...paired, [selected]: slotId };
    moves.current.push({ ticket: ticketIndex, item: selected, slot: slotId });
    persist(false, undefined, true);
    setPaired(next);
    setSelected(queue.map(desk.itemKey).find((key) => !next[key]) ?? null);
  }
  function undoPair() {
    const move = moves.current.at(-1);
    if (!move || move.ticket !== ticketIndex || !("item" in move)) return;
    moves.current.pop();
    const next = { ...paired };
    delete next[move.item];
    setPaired(next);
    setSelected(move.item);
    persist(false, undefined, true);
  }
  function sendPairs() {
    if (!ticket || outcome || ticket.kind !== "pair" || Object.keys(paired).length !== queue.length) return;
    persist(false);
    const answer = pairResult(ticket, queue, paired, decisions.length);
    setKinds((current) => ({ ...current, [ticket.id]: answer.outcome.correct ? "served" : "callback" }));
    setDecisions((current) => [...current, ...answer.decisions]);
    setOutcome(answer.outcome);

  }

  function pairResult(ticket: ShiftTicket<C, I>, queue: I[], next: Record<string, string>, count: number) {
    const pair = desk.pair!;
    const wrong = queue.find((entry) => next[desk.itemKey(entry)] !== pair.slotOf(entry));
    // The replaced system paired results by arrival order: the first result to the first call, and so on.
    const slots = pair.slots(ticket);
    const pairDecisions = queue.map((entry, index): Decision => {
      const correct = next[desk.itemKey(entry)] === pair.slotOf(entry);
      return { ticketId: ticket.id, correct, cost: correct ? 0 : 3,
        ...(desk.baseline && { baseline: { cost: slots[index]?.id === pair.slotOf(entry) ? 0 : 3 } }) };
    });
    return { decisions: pairDecisions, outcome: {
      ticketId: ticket.id, correct: !wrong, cost: owed(pairDecisions), text: pair.outcome(ticket, wrong),
      reaction: pick(!wrong ? desk.reactions.happy : desk.reactions.unhappy, count),
    } };

  }

  function nextTicket() {
    expand(false);
    if (!plan) return;
    setOutcome(null);
    setPaired({});
    if (ticketIndex + 1 < plan.tickets.length) {
      persist(true);
      setTicketIndex(ticketIndex + 1);
      arrive(plan.tickets[ticketIndex + 1]);
      return;
    }
    setQueue([]);
    const missed = [...new Set(plan.tickets.filter((entry) => decisions.some((decision) => decision.ticketId === entry.id && !decision.correct)).map(({ concept }) => concept))];
    setProof(proofFor(content, state!, plan, missed));
    setProofResults({});
    // The shift is recorded as soon as the last customer leaves; the exam-style questions are an optional follow-on.
    // Re-read before saving so a shift finished on another device (or tab) today isn't counted twice.
    const latest = readShiftState<C>(desk.id);
    const counted = !practice && shiftAvailableToday(latest);
    const next = recordShift(latest, plan, decisions, {}, localDate(), !counted);
    if (saveShiftState(desk.id, next)) clearDraft(counterKey);
    if (!counted) setPractice(true);
    setRecordId(next.shifts.at(-1)!.id);
    setSaved(next);
    setState(next);
    setPhase("done");
    onRecorded?.(next);
  }

  function startProof() {
    prior.current = [];
    setProofIndex(0);
    setProofPicks([]);
    setProofChecked(false);
    setProofResults({});
    setPhase("proof");
  }

  function checkProof() {
    const question = proof[proofIndex];
    if (!question || !proofReady(question, proofPicks)) return;
    rememberProof(proofPicks, true);
    setProofResults((current) => ({ ...current, [question.id]: proofRight(question, proofPicks) }));
    setProofChecked(true);
  }

  function nextProof() {
    if (proofIndex + 1 < proof.length) {
      prior.current.push(proofPicks);
      rememberProof([], false);
      setProofIndex(proofIndex + 1);
      setProofPicks([]);
      setProofChecked(false);
      return;
    }
    // Add the answers to the shift's saved record.
    const latest = readShiftState<C>(desk.id);
    const next = { ...latest, shifts: latest.shifts.map((record) => record.id === recordId ? { ...record, proof: { ...record.proof, ...proofResults } } : record) };
    if (saveShiftState(desk.id, next)) clearDraft("proof-" + desk.id);
    setSaved(next);
    setState(next);
    setPhase(plan ? "done" : "brief");
  }

  // Pointer drag: pick up an item and drop it on a target (tapping a target works too).
  function startDrag(event: ReactPointerEvent<HTMLElement>, id: string) {
    if (outcome || event.button > 0) return;
    setSelected(id);
    setDrag({ id, x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function moveDrag(event: ReactPointerEvent<HTMLElement>) {
    if (drag) setDrag({ ...drag, x: event.clientX, y: event.clientY });
  }
  function endDrag(event: ReactPointerEvent<HTMLElement>) {
    if (!drag) return;
    const target = document.elementsFromPoint(event.clientX, event.clientY).map((element) => element.closest<HTMLElement>("[data-route],[data-slot]")).find(Boolean);
    setDrag(null);
    if (target?.dataset.route) choose(target.dataset.route as R);
    else if (target?.dataset.slot) pairTo(target.dataset.slot);
  }

  if (!state) return null;
  const missedToday = outcome && !outcome.correct ? plan?.tickets.find(({ id }) => id === outcome.ticketId)?.concept : undefined;
  const whyNote = missedToday ? content.conceptNotes[missedToday] : null;
  const whySpeaker = missedToday ? desk.people.why(missedToday) : null;
  const lessonObjective = whyNote ? lessonObjectiveFor({ id: desk.track }, undefined, whyNote.objective) : null;
  const topic = ticket && content.conceptNotes[ticket.concept];
  const titleId = `shift-title-${desk.id}`;
  const terms = ticket && queue.length && desk.fieldTerms ? [...new Set(desk.fieldTerms(queue, ticket))].filter((field) => defineTerm(field)) : [];

  return (
    <GlossaryScope track={desk.track}><aside className={styles.shift} aria-labelledby={titleId} data-phase={phase} data-shift-panel={desk.id} data-dock="side"
      data-case-desk={phase === "work" ? desk.id : undefined} data-review={outcome && !outcome.follow ? "" : undefined}
      data-expanded={expanded && phase === "work" && !outcome || undefined}>
      <header className={styles.header}>
        <div>
          <p className={styles.kicker}>{desk.building} · {practice ? "Practice mission" : `Mission ${plan?.number ?? shiftNumber}`}</p>
          <h2 id={titleId} ref={heading} tabIndex={-1}>
            {phase === "brief" ? desk.id === "front-office" ? "School counter · 5 quick checks" : "Today's mission" : phase === "work" ? `${desk.copy.person} ${ticketIndex + 1} of ${plan?.tickets.length}` : phase === "proof" ? "Exam-style questions" : "Mission done"}
          </h2>
        </div>
        {phase === "work" && <p className={styles.meter} aria-live="polite"><PhoneCall size={15} aria-hidden="true" /> {desk.copy.meter(callbackMinutes)}</p>}
        {phase === "work" && !outcome && <button type="button" aria-label={expanded ? "Show room" : "Expand"} className={styles.close} onClick={() => expand(!expanded)}>
          {expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}</button>}
        <button className={styles.close} type="button" onClick={onClose} aria-label="Close the mission"><X size={18} aria-hidden="true" /></button>
      </header>
      {phase === "work" && topic && <div className={styles.study}><StudyLink skill={lessonSkill(desk.track, topic.objective, topic.title)} /></div>}
      {tabs && phase !== "work" && tabs}

      {phase === "brief" && <div className={styles.body}>
        {intro}
        <SpeakerLine speaker={desk.people.brief} text={available ? opening : desk.copy.done} />
        {available && note && <p className={styles.note}>{note}</p>}
        {desk.id === "front-office" && <SchoolHistory counter />}
        {state.shifts.length > 0 && <p className={styles.streak}>{streak(state)} {streak(state) === 1 ? "day" : "days"} in a row · {completedShifts(state).length} {completedShifts(state).length === 1 ? "mission" : "missions"} done</p>}
        <div className={styles.actions}>
          {available
            ? <button className="button button-primary" type="button" onClick={() => start(false)}>Start mission {shiftNumber} <ArrowRight size={16} aria-hidden="true" /></button>
            : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel("mission")}</button>}
          <p className={styles.howto}>{desk.copy.howto}</p>
        </div>
        {footer?.(null)}
      </div>}

      {phase === "work" && ticket && <div className={styles.body}>
        {(!outcome || outcome.follow) && <>
        <div className={styles.customer}>
          <div className={styles.customerHead}>
            <strong>{ticket.customer}</strong>
            {ticket.returning && <span className={styles.returning}>Back from yesterday</span>}
          </div>
          <p><Glossed text={ticket.line} /></p>
          {(!desk.reveal || !queue.length || ticket.kind === "pair") && desk.renderTicket(ticket)}
          {desk.reveal && !queue.length && !outcome && <button className="button button-primary" type="button" data-reveal onClick={reveal} disabled={looking}>
            {looking ? desk.reveal.busy : desk.reveal.label(ticket)}
          </button>}
        </div>

        {queue.length > 0 && <div className={styles.parcels} aria-label={desk.itemsLabel}>
          {queue.map((item) => {
            const key = desk.itemKey(item);
            const placed = paired[key];
            return <button key={key} type="button" data-parcel className={styles.parcel} aria-pressed={selected === key}
              data-dragging={drag?.id === key || undefined} disabled={!!placed || !!outcome}
              style={drag?.id === key ? { position: "fixed", left: drag.x - 110, top: drag.y - 30, zIndex: 20, pointerEvents: "none", width: 220 } : undefined}
              onClick={() => setSelected(key)} onPointerDown={(event) => startDrag(event, key)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={() => setDrag(null)}
              aria-label={desk.itemLabel(item, ticket)}>
              {desk.renderItem(item, ticket)}
              {placed && <span className={styles.placed}>→ {placed}</span>}
            </button>;
          })}
        </div>}

        {terms.length > 0 && <p className={styles.fieldGuide}>
          <span>What the fields mean:</span>
          {terms.map((field) => <span key={field}><TermLabel text={field} /></span>)}
        </p>}

        {queue.length > 0 && ticket.kind === "single" && !outcome && <div className={styles.chutes} role="group" aria-label={desk.routesLabel}>
          {desk.routes.map(({ id, label, hint }) => <button key={id} type="button" className={styles.chute} data-route={id} aria-pressed={pending === id} onClick={() => choose(id)}>
            <strong>{label}</strong><small>{hint}</small>
          </button>)}
        </div>}

        {ticket.kind === "single" && pending && !outcome && <div className="decision-actions">
          <strong>{desk.routes.find(r => r.id === pending)?.label}</strong>
          <button className="button button-text" type="button" onClick={() => choose(null)}>Undo</button>
          <button ref={send} type="button" className="button button-primary" data-commit onClick={() => route(pending)}>{desk.id === "dispatch" ? "Route order" : "Route reply"}</button>
        </div>}
        {queue.length > 0 && ticket.kind === "pair" && desk.pair && !outcome && <div className={styles.slots} role="group" aria-label="Match each result to the request it answers">
          <p className={styles.howto}>{desk.pair.help}</p>
          {desk.pair.slots(ticket).map(({ id, title, detail }) => <button key={id} type="button" className={styles.slot} data-slot={id} disabled={!selected || Object.values(paired).includes(id)} onClick={() => pairTo(id)}>
            <strong>{title}</strong><small>{detail}</small>
          </button>)}
        </div>}

        {ticket.kind === "pair" && !outcome && !!Object.keys(paired).length && <div className="decision-actions">
          <button className="button button-text" type="button" onClick={undoPair}>Undo last match</button>
          <button type="button" className="button button-primary" data-commit disabled={Object.keys(paired).length !== queue.length} onClick={sendPairs}>Confirm matches</button>
        </div>}
        {desk.id === "dispatch" && queue.length > 0 && !outcome && <DispatchExample />}
        {tabs && <details className="work-aid"><summary>Mission stages</summary>{tabs}</details>}
        </>}
        {outcome && !outcome.follow && <div tabIndex={-1} ref={feedback} className={styles.outcome} data-correct={outcome.correct} role="status">
          <p className={styles.outcomeHead}>{outcome.correct ? <Check size={18} aria-hidden="true" /> : <PhoneCall size={18} aria-hidden="true" />}<span><Glossed text={outcome.text} /></span></p>
          {outcome.reaction && <p className={styles.reaction}>{ticket.customer}: {outcome.reaction}</p>}
          {!outcome.correct && <p className={styles.cost}>{desk.copy.cost(outcome)}</p>}
          {!outcome.correct && whyNote && whySpeaker && <details><summary>Review the rule</summary><div className={styles.why}>
                <Portrait speaker={whySpeaker} small />
                <div><strong>{whySpeaker.name.split(" ")[0]}: {whyNote.title}</strong><p><Glossed text={whyNote.note} /></p>
                  <p className={styles.term}>On the exam: {whyNote.examTerm}{lessonObjective && <> · <LessonPeekLink track={desk.track} objective={lessonObjective} href={lessonHref({ id: desk.track }, lessonObjective)}>lesson {lessonObjective}</LessonPeekLink></>}</p></div>
              </div></details>}
          <button className="button button-primary" type="button" onClick={nextTicket}>{ticketIndex + 1 < (plan?.tickets.length ?? 0) ? `Next ${desk.copy.person.toLowerCase()}` : "Finish the mission"} <ArrowRight size={16} aria-hidden="true" /></button>
        </div>}
        {outcome && !outcome.follow && <CaseReplay assignment={desk.id} />}
        {outcome?.follow && <div className={styles.retrying}>
          <p role="status">{outcome.text}</p>
          <button type="button" className="button button-primary" data-follow onClick={() => {
            setQueue([outcome.follow!]); setSelected(desk.itemKey(outcome.follow!)); setOutcome(null);
          }}>Inspect the returned result</button>
        </div>}
      </div>}

      {phase === "proof" && proof[proofIndex] && <div className={styles.body}>
        <p className={styles.howto}>The exam asks about what you just did. Question {proofIndex + 1} of {proof.length}.</p>
        <fieldset className={styles.question}>
          <legend>{renderCode(proof[proofIndex].prompt)}{chooseLine(proof[proofIndex]) && <span className={styles.choose}> {chooseLine(proof[proofIndex])}</span>}</legend>
          <ProofChoices question={proof[proofIndex]} picks={proofPicks} checked={proofChecked} name={`proof-${desk.id}`} optionClass={styles.option} onPicks={values => { setProofPicks(values); rememberProof(values, false); }} />
        </fieldset>
        {proofChecked && isMultiResponse(proof[proofIndex]) && <p className={styles.howto}>{proofRight(proof[proofIndex], proofPicks) ? "Right: you picked every answer." : "Not quite: the green ones are the answers. It counts only with all of them."}</p>}
        {proofChecked && <p className={styles.explain}>{renderCode(proof[proofIndex].explanation)}</p>}
        {proofChecked && <QuestionReport trackId={desk.track} version="july-2026" itemId={`shift.${desk.id}.${proof[proofIndex].id}`} />}
        <div className={styles.actions}>
          {proofChecked
            ? <button className="button button-primary" type="button" onClick={nextProof}>{proofIndex + 1 < proof.length ? "Next question" : "Back to today's results"} <ArrowRight size={16} aria-hidden="true" /></button>
            : <button className="button button-primary" type="button" disabled={!proofReady(proof[proofIndex], proofPicks)} onClick={checkProof}>Check</button>}
        </div>
      </div>}

      {phase === "done" && saved && plan && <Summary desk={desk} state={saved} recordId={recordId} practice={practice} onClose={onClose} footer={footer}
        bridge={proof.length > 0 ? <ExamBridge record={saved.shifts.find(({ id }) => id === recordId)} count={proof.length} onStart={startProof} /> : null} />}
    </aside></GlossaryScope>
  );
}

/** The optional offer after a shift: a couple of exam-style questions on the same skills, or how they went. */
function ExamBridge<C extends string>({ record, count, onStart }: { record: ShiftRecord<C> | undefined; count: number; onStart: () => void }) {
  const answered = Object.values(record?.proof ?? {});
  return <div className={styles.bridge}>
    <span><strong>{answered.length ? `Exam-style questions: ${answered.filter(Boolean).length} of ${answered.length} right` : `${count} exam-style questions on today's work`}</strong>
      <small>{answered.length ? "A quick review of today's customers. Your scored check is the practice questions in Progress." : "Optional, not scored: today's customers, asked the way the exam asks. Your scored check is the practice questions in Progress."}</small></span>
    {!answered.length && <button className="button button-outline" type="button" onClick={onStart}>Try them</button>}
  </div>;
}

function Summary<C extends string, I, R extends string>({ desk, state, recordId, practice, onClose, footer, bridge }: {
  desk: ShiftDesk<C, I, R>; state: ShiftState<C>; recordId: string | null; practice: boolean; onClose: () => void;
  footer?: (bridge: ReactNode | null) => ReactNode; bridge: ReactNode | null;
}) {
  const record = state.shifts.find(({ id }) => id === recordId) ?? state.shifts.at(-1)!;
  const returning = record.missed.map((concept) => desk.content.conceptNotes[concept].title.toLowerCase());
  return <div className={styles.body}>
    <dl className={styles.summary}>
      {desk.copy.summary(record).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <SpeakerLine speaker={desk.people.summary} text={desk.copy.closing(record)} />
    <Transfer assignment={desk.id} />
    <p className={styles.tomorrow}>{practice ? "Practice missions don't change tomorrow's line."
      : returning.length ? `Tomorrow, people come back for ${listOf(returning)}.` : "Tomorrow brings new people. Skills you've shown stay on a slower review schedule."}</p>
    {footer ? footer(bridge) : bridge}
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={onClose}>{desk.copy.back}</button>
    </div>
  </div>;
}

export function SpeakerLine({ speaker, text }: { speaker: Speaker; text: string }) {
  return <div className={styles.speaker}>
    <Portrait speaker={speaker} />
    <div><strong>{speaker.name}</strong><small>{speaker.role}</small><p>{text}</p></div>
  </div>;
}

export function Portrait({ speaker, small = false }: { speaker: Speaker; small?: boolean }) {
  const className = small ? styles.portraitSmall : styles.portrait;
  return <IllustratedPortrait id={speaker.portrait} name={speaker.name} className={className} />;
}

function listOf(items: string[]) {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

function pick<T>(items: readonly T[], index: number) {
  return items[index % items.length];
}

/**
 * A proof item's options: radios for a single-answer item, checkboxes for a multi-response one ("Choose two.": once
 * that many are ticked the rest wait until one is unticked). Once checked, every option shows its rationale, the right
 * keys are marked `data-state="key"` and wrong picks `"wrong"`. Score with `proofRight(question, picks)`.
 */
export function ProofChoices({ question, picks, checked, name, optionClass, onPicks }: {
  question: ProofQuestion<string>;
  picks: readonly string[];
  checked: boolean;
  /** The radio group's name (unique on the page). */
  name: string;
  optionClass?: string;
  onPicks: (picks: string[]) => void;
}) {
  const multi = isMultiResponse(question);
  const keys = proofKeys(question);
  const full = picks.length >= proofSelect(question);
  return <>{question.options.map(([key, text, rationale]) => {
    const picked = picks.includes(key);
    return <label key={key} className={optionClass} data-state={checked ? keys.includes(key) ? "key" : picked ? "wrong" : undefined : undefined}>
      <input type={multi ? "checkbox" : "radio"} name={name} value={key} checked={picked}
        disabled={checked || (multi && full && !picked)} onChange={() => onPicks(togglePick(question, picks, key))} />
      <span>{renderCode(text)}{checked && <small>{rationale}</small>}</span>
    </label>;
  })}</>;
}

export function renderCode(text: string) {
  return text.split(/(`[^`]+`)/g).map((part, index) => part.startsWith("`") ? <code key={index}>{part.slice(1, -1)}</code> : part);
}
