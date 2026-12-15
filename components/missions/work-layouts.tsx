"use client";

// Three prototype layouts for one work step, fed the same model, so they can be compared on the same desk
// (`?work=talk|bench|desk` on the cutting table). A: the work happens in the conversation box over the room. B: a
// one-screen workbench beside the room. C: a first-person desk with the item in front of you and your tools below.
// In all three you pick what kind of thing to do first, then how (Hick's law), and the room follows each move.
import { Archive, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown, Eye, Lightbulb, Lock, MessagesSquare, RotateCcw, Scissors, Search, Target, Timer, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CaseControls, useCaseControls } from "./case-controls";
import { CaseReplay, FieldWork, SchoolHistory } from "./field-work";
import { StudyLink } from "./study-link";
import station from "./station.module.css";
import { Maximize2, Minimize2, Menu } from "lucide-react";
import { useDeskId } from "../use-activity-draft";
import { RoomChoices } from "./room-answers";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { Glossed as PeekGlossed, LessonPeekLink, TermLabel, peekStyles, usePeek } from "../glossary/peek";
import type { TrackId } from "../../lib/claude/blueprints";
import { IllustratedPortrait } from "../illustrated-portrait";
import type { Choice, ChoiceGroup, Paper, QueueItem, Reading } from "./work";
import { ExamSkillStrip } from "./exam-skills";
import type { ExamSkill } from "./exam-skills";
import { HeldPlaceLabel, holdPlace, useRoomLabelsInView } from "./room-held";
import css from "./work-layouts.module.css";

/**
 * Glossed copy that also shows `code` (between backticks) as code: a command or a config key in an answer reads as
 * the thing you'd type ("`importer resume --from parse`"), not as prose. Text without backticks is plain Glossed.
 */
export function Glossed(props: ComponentProps<typeof PeekGlossed>) {
  const { text } = props;
  if (!text || !text.includes("`")) return <PeekGlossed {...props} />;
  // Odd parts are the code between a pair of backticks; an unpaired backtick stays as it is.
  const parts = text.split(/`([^`\n]+)`/);
  return <>{parts.map((part, at) => at % 2 ? <code key={at} className={css.code}>{part}</code> : part && <PeekGlossed key={at} {...props} text={part} />)}</>;
}

/** Words that start a sentence in lower case when it runs on after "You chose" or "here:" (a name or acronym never does). */
const commonLead = new Set(["a", "an", "the", "this", "that", "these", "those", "our", "your", "my", "his", "her", "its", "their", "every", "each",
  "all", "any", "some", "no", "yes", "one", "two", "three", "four", "both", "only", "nothing", "not", "it", "they", "we", "you"]);
/** Kept as written wherever they start the line. */
const properLead = new Set(["I", "Claude", "Anthropic", "Sonnet", "Opus", "Haiku", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
  "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]);
const everyday = new Set(["someone", "everyone", "anyone", "nobody", "everybody", "today", "tomorrow", "yesterday", "tonight", "each"]);

/**
 * A label run on into a sentence ("You chose cut it by section"): its first letter goes to lower case only when the first
 * word is an ordinary word. A name ("Felicia", "Arturo", one of `names`), an acronym or code ("API", "MCP", "JSON",
 * "PreToolUse", "p95", "429"), a day or month, and a possessive other than an everyday one ("Felicia's") stay as written.
 */
export function runOn(text: string, names: readonly string[] = []) {
  const word = text.match(/^[^\s,;:()]+/)?.[0] ?? "";
  const bare = word.replace(/(['’]s|['’])$/, "");
  if (!/^\p{Lu}\p{Ll}*(-\p{Ll}+)*$/u.test(bare)) return text;
  const lower = bare.toLowerCase();
  if (!commonLead.has(lower)) {
    if (bare !== word && !everyday.has(lower)) return text;
    if (properLead.has(bare) || names.includes(bare)) return text;
  }
  return text.charAt(0).toLowerCase() + text.slice(1);
}

export type WorkModel = {
  draftStatus?: string;
  person: { name: string; role?: string; portrait?: string; line: string };
  item: { kind: string; lines: readonly (readonly [string, string])[]; papers: readonly Paper[]; headline?: string;
    /** Which item this is: a new id starts its folds ("More details") closed and the box at its top. */
    id?: string;
    /** What the fold of papers is called when it shouldn't list their titles ("More details"). */
    papersLabel?: string;
    /** The headline is machine text (stream frames, a log): shown in mono, line breaks kept, long tokens wrapped. */
    raw?: boolean;
    /** The evidence itself when it is more than a line (a thread board, a frame list): shown after the headline, and
     * hidden while a result is read so the result has the box. */
    body?: ReactNode };
  question: string;
  groups: readonly ChoiceGroup[];
  queue: { label: string; items: readonly QueueItem[]; current: number | null; onPick: (index: number) => void;
    /** What the queue holds, in the plural ("invoices"), for "3 of 7 invoices done". */
    unit?: string;
    /** How many of the done ones were missed: said inside the same count ("3 of 7 done, 1 missed"), never as a rival number. */
    missed?: number;
    /** Moves already made on the one in front of you, when it came back as a follow-up: the counter counts whole entries,
     *  so this says the day moved on ("Grace's, step 2"). */
    again?: number };
  readings: readonly Reading[];
  outcome: { correct: boolean; text: string; why?: { who: string; note: string }; skill?: { code: string; name: string; here?: string; lesson?: string; track?: TrackId; lessonObjective?: string } } | null;
  onPick: (key: string) => void;
  /** Changes on every move: resets the chosen kind of move. */
  step: number;
  guide?: ReactNode;
  /** The stage's name and the way out, for layouts that drop the desk's full header (A). */
  title?: string;
  onClose?: () => void;
  /** The exam skills the mission trains and where you stand, and the one the item in front of you trains. */
  skills?: readonly ExamSkill[];
  currentSkill?: string;
  /** Name `currentSkill` under the question and mark its chip before the pick. Off by default: where each kind of item has
   *  one right answer the skill gives the answer away, so it is named only once the move is made (the result's tag). */
  skillBeforePick?: boolean;
  /** The stage's goal and steps, and the briefing, for layouts that keep them in the top row (A). */
  job?: { goal: string; steps: readonly string[]; onBriefing: () => void };
  /** Back to the arrival screen, keeping the day as it is. */
  onBack?: () => void;
  /** For the world layout: where in the room each kind of move is done (a point just above the place). */
  places?: readonly { group: string; name: string; does: string; at: readonly [number, number, number]; side?: "up" | "down"; lift?: number }[];
  /** What you are doing here, in a sentence, shown above the first thing of the day (nobody should start cold). */
  intro?: string;
  /** The desk's own way of answering, in place of the answer buttons: a floor plan, a pipeline, a rack. */
  custom?: ReactNode;
  /** The answer is given in the room (room-answers.tsx): the box steps aside to the bottom left and the room stays whole. */
  inRoom?: boolean;
  /** The pack's other moves, folded under "Something else" (a flat list; `groups` is the cutting table's grouped form). */
  more?: readonly Choice[];
  /** Hints for the thing in front of you: where to look first, then the rule. Never the answer. */
  hints?: readonly string[];
  /** Told once when the first hint is opened, so the recap can note it. */
  onHint?: () => void;
  /** After a move: what you chose and what it did have the box to themselves until you continue (`next` is who's next; null at the end of the day). */
  review?: { choice: string; next: string | null; /** The Continue button's words when the next thing's name says nothing ("Next request"). */ nextLabel?: string; onContinue: () => void; watch?: string;
    /** Shown under the result line (a free second look at what the move did). */
    extra?: ReactNode } | null;
  /** The real answers to the question, worded as answers to it; the table's other moves stay one step away. */
  answers?: readonly Choice[];
  /** The kind of move (and the room's place) the question is about. */
  answerPlace?: string;
  /** Proper names in this mission (people, places) that a label may start with, kept as written in "You chose …". */
  names?: readonly string[];
};

/** The skill in play as the strip marks it: after the pick only, unless the desk opts in to naming it before. */
const shownSkill = (model: WorkModel) => model.review || model.skillBeforePick ? model.currentSkill : undefined;

/** The question, and (only for desks that opt in) the exam skill it trains named under it. */
function Question({ model, after }: { model: WorkModel; after?: ReactNode }) {
  const skill = model.skillBeforePick ? model.skills?.find(({ code }) => code === model.currentSkill) : undefined;
  // One quiet line under the question carries the exam skill and the hint, so the question is the only loud thing here.
  return <div className={css.ask}>
    <p className={css.question}>{model.question}{after && <> {after}</>}</p>
    <div className={css.askMeta}>
      {skill && <p className={css.askSkill}>Exam skill {skill.code} · {skill.name}</p>}
      {model.hints && model.hints.length > 0 && <Hint key={model.step} hints={model.hints} onUse={model.onHint} />}
    </div>
  </div>;
}

/**
 * A hint, in reach before any answer and never after a failure only (nobody should have to get it wrong to be helped).
 * Its cost is said up front: free, and noted in the recap. The first hint says where to look; the last one states the
 * rule. It never names the answer, so the decision stays the learner's (hints on request help most when they point at
 * the evidence first: Shute 2008, "Focus on formative feedback").
 */
export function Hint({ hints, onUse }: { hints: readonly string[]; onUse?: () => void }) {
  const [shown, setShown] = useState(0);
  const more = () => { if (shown === 0) onUse?.(); setShown(shown + 1); };
  return <div className={css.hint} data-open={shown > 0 || undefined} title={shown === 0 ? "Free. Your recap notes that you used one." : undefined}>
    {shown > 0 && <ol aria-live="polite">{hints.slice(0, shown).map((hint, at) => <li key={hint}><Lightbulb size={14} aria-hidden="true" /><span>{hints.length > 1 && <small>Hint {at + 1} of {hints.length}{at === hints.length - 1 ? " · the rule" : ""}</small>}<Glossed text={hint} /></span></li>)}</ol>}
    {shown < hints.length && <button type="button" className={css.hintButton} onClick={more}>
      {shown === 0 && <Lightbulb size={14} aria-hidden="true" />}{shown === 0 ? "Hint" : "Another hint"}

    </button>}
  </div>;
}

const icons: Record<string, LucideIcon> = { Cut: Scissors, File: Archive, "Look it up": Search, Trace: Timer };

/** Which kind of move is open; closes again after every move. */
function useKind(step: number) {
  const [kind, setKind] = useState<string | null>(null);
  useEffect(() => setKind(null), [step]);
  return [kind, setKind] as const;
}

function Outcome({ outcome }: { outcome: WorkModel["outcome"] }) {
  if (!outcome) return null;
  return <p className={css.outcome} data-correct={outcome.correct} role="status">
    {outcome.correct ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}
    <span><strong>{outcome.correct ? "Right. " : "Not quite. "}</strong><Glossed text={outcome.text} />{outcome.why && <span className={css.why}>{outcome.why.who}: <Glossed text={outcome.why.note} /></span>}
      {/* The exam skill this move used, by its exam-guide name, with its lesson one tap away (a new tab keeps the day). */}
      {outcome.skill && <span className={css.skillTag}>Exam skill {outcome.skill.code} · {outcome.skill.name}{outcome.skill.here && <> · here: {runOn(outcome.skill.here)}</>}
        {/* Hover or focus previews the lesson's key rule right here; clicking opens the full lesson in a new tab. */}
        {outcome.skill.lesson && (outcome.skill.track
          ? <LessonPeekLink track={outcome.skill.track} objective={outcome.skill.lessonObjective ?? outcome.skill.code} href={outcome.skill.lesson}>Lesson<ArrowUpRight size={13} aria-hidden="true" /></LessonPeekLink>
          : <a href={outcome.skill.lesson} target="_blank" rel="noreferrer">Lesson<ArrowUpRight size={13} aria-hidden="true" /></a>)}</span>}
    </span>
  </p>;
}

/**
 * The kinds of move, each saying what it does and the exam idea it is (Cut · Chunking · "Split a new document..."), so
 * you can match the kind to what's in front of you without knowing the table's vocabulary.
 */
function Kinds({ groups, kind, setKind, tools = false, tabs = false }: { groups: WorkModel["groups"]; kind: string | null; setKind: (kind: string | null) => void; tools?: boolean; tabs?: boolean }) {
  return <div className={tools ? css.tools : tabs ? css.kindTabs : css.kinds} role="group" aria-label="What kind of job is it?">
    {groups.map(({ name, meaning, term }) => {
      const Icon = icons[name];
      return <button key={name} type="button" aria-pressed={kind === name} onClick={() => setKind(kind === name ? null : name)}>
        <span className={css.kindName}>{Icon && <Icon size={18} aria-hidden="true" />}{name}{term && <small><Glossed text={term} inert /></small>}</span>
        {!tabs && <span className={css.kindMeaning}><Glossed text={meaning} inert /></span>}
      </button>;
    })}
  </div>;
}

function Moves({ group, onPick, compact = false }: { group: ChoiceGroup | undefined; onPick: (key: string) => void; compact?: boolean }) {
  if (!group) return null;
  if (compact) return <RoomChoices alternate={group.name === "Something else"} name={group.meaning} choices={group.choices} onPick={onPick} />;
  return <div className={css.moves} role="group" aria-label={`${group.name}: ${group.meaning}`}>
    {group.choices.map(({ key, label, detail }) => <button key={key} type="button" onClick={() => onPick(key)}>
      <strong><Glossed text={label} inert /></strong>{detail && <span><Glossed text={detail} inert /></span>}
    </button>)}
  </div>;
}

/** Which item a slip shows, for its folds: the model's id, or what it says when a desk gives none. */
const slipKey = (item: WorkModel["item"]) => item.id ?? [item.kind, item.headline ?? "", ...item.lines.map(([field, value]) => `${field}=${value}`)].join("|");

/** An item's "More details" fold, in its slip: with the evidence, above the question and its answers, at every width.
 *  `facts`: the slip's fact lines, folded in too (a phone box too long for its answers). */
function Papers({ item, facts }: { item: WorkModel["item"]; facts?: { count: number; list: ReactNode } }) {
  if (!item.papers.length && !facts) return null;
  const papers = item.papers.length ? item.papersLabel ?? `Background: ${item.papers.map(({ title }) => title).join(" · ")}` : "";
  // Keyed by item: the next item's "More details" starts closed, not open where the last one was left.
  return <details key={slipKey(item)} data-papers className={css.papers} data-facts={facts ? "" : undefined}>
    <summary>{facts ? `${facts.count === 1 ? "1 fact" : `${facts.count} facts`}${papers ? ` · ${item.papersLabel ?? "background"}` : ""}` : papers}</summary>
    {/* Opened, its own scroll past a few lines, so it never pushes the question and answers off the box. */}
    <div className={css.papersBody}>
      {facts?.list}
      {/* Keyed by place too: two papers may share a title (two calls, each "The call"). */}
      {item.papers.map(({ title, text }, at) => <p key={`${at}-${title}`}><strong>{title}.</strong> <Glossed text={text} /></p>)}
    </div>
  </details>;
}

export function Slip({ item, large = false, fold = false, working = false }: { working?: boolean; item: WorkModel["item"]; large?: boolean;
  /** Fold the fact lines under the details (TalkWork on a phone, when they would push the answers below the box). */
  fold?: boolean }) {
  const work = useCaseControls();
  const inline = working && work?.task && ["permit-hearing","notice-pilot"].includes(work.id);
  const lines = item.lines.filter(([, value]) => value !== item.headline);
  const list = <dl>{lines.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd><Glossed text={value} /></dd></div>)}</dl>;
  const folded = fold && lines.length > 0;
  return <div data-record className={large ? css.slipLarge : css.slip}>
    <p className={css.slipKind}><Glossed text={item.kind} /></p>
    {inline ? <CaseControls inline /> : item.headline && <p className={css.slipHeadline} data-raw={item.raw || undefined}>{item.headline}</p>}
    {item.body && <div className={css.slipBody}>{item.body}</div>}
    {!folded && !(inline && work.id === "permit-hearing") && list}
    <Papers item={item} facts={folded ? { count: lines.length, list } : undefined} />
  </div>;
}

/** The day so far in one short line: how many done, any misses, and the search speed against its limit. */
function Readings({ readings, queue }: { readings: WorkModel["readings"]; queue: WorkModel["queue"] }) {
  const done = queue.items.filter(({ done }) => done).length;
  const current = queue.current !== null ? queue.items[queue.current] : undefined;
  return <p className={css.readings}>
    {/* Misses are some of the done ones, so they are said in the same breath. */}
    <span><strong>{done} of {queue.items.length}</strong>{queue.unit && <> {queue.unit}</>} done{queue.missed ? <>, <strong data-bad>{queue.missed} missed</strong></> : null}</span>
    {/* A follow-up keeps its entry's place in the count; this is the part of the count that moved. */}
    {!!queue.again && current && !current.done && <span>{current.name ? <>{/['’]s\b/.test(current.name) ? current.name : <>{current.name}&rsquo;s</>}, </> : "This one, "}step <strong>{queue.again + 1}</strong></span>}
    {readings.map(({ label, value, of, bad, hint }) => <span key={label + value} data-bad={bad || undefined}>
      {label && <><Glossed text={label} /> </>}<strong>{value}</strong>{of && <> of {of}</>}{hint && <> (<Glossed text={hint} />)</>}
    </span>)}
  </p>;
}

/**
 * "Your job" as a button in the top row: hover, focus or tap for the goal, the steps and the briefing. The guidance is
 * one tap away all the time without taking a row of the work (it was a ~100px card repeating what the briefing said).
 */
export function JobPeek({ job }: { job: NonNullable<WorkModel["job"]> }) {
  const id = useId();
  const peek = usePeek();
  return <>
    <button ref={(element) => { peek.trigger.current = element; }} type="button" className={css.jobButton} aria-expanded={peek.open} aria-controls={id}
      {...peek.triggerProps} onClick={() => { if (peek.open && peek.pinned.current) peek.hide(); else { peek.pinned.current = true; peek.show(); } }}>
      <Target size={15} aria-hidden="true" />Your job
    </button>
    <span ref={(element) => { peek.card.current = element; }} id={id} role="note" className={peekStyles.card} popover="manual" {...peek.cardProps}>
      <span className={peekStyles.kicker}>Your job</span>
      <span className={css.jobGoal}><Glossed text={job.goal} /></span>
      <ol className={css.jobSteps}>{job.steps.map((step) => <li key={step}><Glossed text={step} /></li>)}</ol>
      <button type="button" className={css.jobBriefing} onClick={() => { peek.hide(); job.onBriefing(); }}><MessagesSquare size={14} aria-hidden="true" />Hear the briefing again</button>
    </span>
  </>;
}

/**
 * After a move: what you chose, what it did and why, then Continue in the place the answers were (answer, feedback in
 * place, continue: research/design-direction.md §4 rule 8). The result isn't stacked on the next request, so it gets
 * read, and the last result of the day is shown like any other.
 */
function Review({ model }: { model: WorkModel }) {
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => { result.current?.focus({ preventScroll: true }); }, [model.step]);
  if (!model.review) return null;
  const { review, outcome } = model;
  return <div className={station.receipt} tabIndex={-1} ref={result}>
    <Outcome outcome={outcome && { correct: outcome.correct, text: outcome.text }} />
    <div className={station.advance}>
      <button type="button" className="button button-primary" onClick={review.onContinue}>
        {review.next ? review.nextLabel ?? `Next: ${review.next}` : "See how the day went"}<ArrowRight size={16} aria-hidden="true" />
      </button>
    </div>
    {review.extra && <div className={css.reviewExtra}>{review.extra}</div>}
    <details className={station.reason}>
      <summary>Review this decision</summary>
      <p><strong>You chose </strong><Glossed text={review.choice} /></p>
      {outcome?.why && <p><strong>{outcome.why.who} </strong><Glossed text={outcome.why.note} /></p>}
      {review.watch && <p>{review.watch}</p>}
      <Slip item={{ ...model.item, body: undefined }} />
      <Readings readings={model.readings} queue={model.queue} />
    </details>
    <CaseReplay />
  </div>;
}

/**
 * The answers to the question, then the table's other moves folded under "Something else": the question and the choices
 * now match (it asks which search; the choices are the searches), and a move of another kind is still possible, one
 * step away, for when the mistake is the lesson.
 */
function Answers({ model }: { model: WorkModel }) {
  const [kind, setKind] = useKind(model.step);
  const others = model.groups.filter(({ name, choices }) => name !== model.answerPlace && choices.length);
  const group = others.find(({ name }) => name === kind);
  return <>
    {model.custom ?? <Moves group={{ name: "Your answer", meaning: model.question, choices: model.answers ?? [] }} onPick={model.onPick} compact />}
    {model.more && model.more.length > 0 && <details key={`more-${model.step}`} className={css.elsewhere}>
      <summary>Something else <small>{model.more.length} more {model.more.length === 1 ? "move" : "moves"}</small></summary>
      <Moves group={{ name: "Something else", meaning: model.question, choices: model.more }} onPick={model.onPick} compact />
    </details>}
    {others.length > 0 && <details key={model.step} className={css.elsewhere}>
      <summary>Something else <small>{others.map(({ name }) => name.toLowerCase()).join(", ").replace(/, ([^,]*)$/, " or $1")}</small></summary>
      <Kinds groups={others} kind={kind} setKind={setKind} />
      <Moves group={group} onPick={model.onPick} compact />
    </details>}
  </>;
}

/**
 * The shared case desk. Anchor the request in the room when there is space.
 * In reading mode keep the request in the same scroll region as the evidence.
 */
export function TalkWork({ model }: { model: WorkModel }) {
  const [kind, setKind] = useKind(model.step);
  const group = model.groups.find(({ name }) => name === kind);
  const box = useRef<HTMLDivElement>(null);
  // A new item starts at the top of the box, not wherever the last one's details left it.
  const shown = slipKey(model.item);
  const deskId = useDeskId();
  const [expanded, expand] = useState(false);
  const lastControl = useRef<{ button: Element; step: number; reviewing: boolean } | null>(null);
  const reviewing = !!model.review;
  const paper = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const skill = model.skills?.find(s => s.code === model.currentSkill);
  const [overflow, setOverflow] = useState(0);
  const [room, setRoom] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const short = window.matchMedia("(max-width:700px) and (max-height:690px)");
    const placeCaption = () => setRoom(short.matches ? null : box.current?.closest<HTMLElement>(".game-world") ?? null);
    placeCaption();
    short.addEventListener("change", placeCaption);
    return () => short.removeEventListener("change", placeCaption);
  }, []);
  useLayoutEffect(() => {
    expand(false);
    box.current?.scrollTo({ top: 0 });
    if (!reviewing) box.current?.focus({ preventScroll: true });
  }, [shown, reviewing, model.step]);
  // Offer a jump only when the last alternative is actually below the fold.
  useLayoutEffect(() => {
    const root = box.current, content = paper.current;
    if (!root || !content || reviewing) { setOverflow(0); return; }
    const measure = () => {
      const options = content.querySelectorAll<HTMLButtonElement>("[data-room-answers] > button[aria-pressed]");
      const last = options[options.length - 1];
      setOverflow(last && last.getBoundingClientRect().bottom + root.scrollTop > root.getBoundingClientRect().bottom + 1 ? options.length : 0);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root); observer.observe(content);

    measure();
    return () => observer.disconnect();
  }, [reviewing, shown]);
  const request = <aside className={station.request} data-request>
    <strong>{model.person.name}</strong> <Glossed text={model.person.line} />
  </aside>;
  // The picked answer's place stays lit in the room while its result is read, and goes on Continue.
  useEffect(() => { if (!model.review) holdPlace(null); }, [model.review]);
  useEffect(() => () => holdPlace(null), []);
  useRoomLabelsInView();
  return <div ref={box} className={station.work} tabIndex={-1} data-case-desk={deskId} data-review={reviewing ? "" : undefined}
    data-expanded={expanded || undefined} aria-label={model.title}
    onKeyDown={event => {
      if (event.key === "Escape" && expanded && !event.currentTarget.querySelector("dialog[open], :popover-open")) {
        event.preventDefault(); event.stopPropagation(); expand(false);
      }
    }}
    onClickCapture={event => {
      const button = (event.target as Element).closest("button");
      if (!button) return;
      const last = lastControl.current;
      if (event.detail > 1 && last && (last.button === button || last.step !== model.step || last.reviewing !== reviewing)) {
        event.preventDefault(); event.stopPropagation();
        return;
      }
      lastControl.current = { button, step: model.step, reviewing };
    }}>
    <header className={station.bar}>
      <button type="button" popoverTarget={menuId} aria-label={`${model.title} · job and progress`}><Menu size={18} /></button>
      {skill ? <StudyLink skill={skill} related={model.skills} /> : <strong>{model.title}</strong>}
      <span className={station.count} aria-label="Current case">{(model.queue.current ?? 0) + 1} / {model.queue.items.length}</span>
      <button type="button" aria-label={expanded ? "Show room" : "Expand"} aria-pressed={expanded}
        title={expanded ? "Show room" : "Expand the work area"} onClick={() => expand(!expanded)}>
        {expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
      </button>
      {model.onClose && <button type="button" onClick={model.onClose} aria-label={`Close ${model.title ?? "the work"}`}><X size={19} /></button>}
    </header>
    <div popover="auto" id={menuId} className={station.menu}>
      <h3>{model.title}</h3>
      <Readings readings={model.readings} queue={model.queue} />
      <p>{model.intro ?? model.job?.goal}</p>
      {model.job && <><ol>{model.job.steps.map(step => <li key={step}>{step}</li>)}</ol>
        <button className="button button-outline" type="button" onClick={event => {
          event.currentTarget.parentElement?.hidePopover(); model.job?.onBriefing();
        }}>Hear the briefing</button></>}
      {model.onBack && <button type="button" className="button button-text" onClick={model.onBack}>Back to the start · keep my work</button>}
    </div>
    {reviewing ? <><Review model={model} /><HeldPlaceLabel /></> : <div ref={paper} className={station.paper} key={shown}>
      {room && !expanded ? createPortal(request, room) : request}
      <div className={station.task}>
        <h2>{model.question}</h2>
        {!!overflow && <button className={station.jump} aria-label={`See ${overflow} choices`} type="button" onClick={() => {
          const first = paper.current?.querySelector<HTMLButtonElement>("[data-room-answers] > button[aria-pressed]");
      first?.focus({ preventScroll: true });
      first?.scrollIntoView({ block: "start" });
    }}>Choices <ChevronDown size={15} /></button>}

        {!!model.hints?.length && <Hint key={model.step} hints={model.hints} onUse={model.onHint} />}
      </div>
      <Slip working item={deskId === "enrollment-table" ? { ...model.item, papers: [] } : model.item} />
      <FieldWork model={model} />
      {model.answers?.length || model.custom ? <Answers model={model} /> : <>
        <Kinds groups={model.groups} kind={kind} setKind={setKind} />
        <Moves group={group} onPick={model.onPick} compact />
      </>}
    </div>}
    {model.draftStatus && <small className={station.save} role="status">{model.draftStatus}</small>}
  </div>;
}

/** The mission's stages, for A's top row (which drops the desk's header and its stage tabs). */
export type StageNav = { items: readonly { id: string; name: string; locked?: string }[]; current: string; onStage: (id: string) => void };

/**
 * "Stage 1 of 3" as a small menu: where you are in the mission, and the way to the other stages once they open (a locked
 * one says what opens it). Without it, closing the box after stage 1 left no visible way to stage 2.
 */
export function StageMenu({ stages }: { stages: StageNav }) {
  const index = stages.items.findIndex(({ id }) => id === stages.current);
  return <details className={css.stageMenu} onKeyDown={(event) => { if (event.key === "Escape") event.currentTarget.open = false; }}>
    <summary aria-label={`Stage ${index + 1} of ${stages.items.length}: ${stages.items[index]?.name}. Show the stages`}>Stage {index + 1} of {stages.items.length}<ChevronDown size={14} aria-hidden="true" /></summary>
    <ol>
      {stages.items.map(({ id, name, locked }, at) => <li key={id}>
        <button type="button" disabled={!!locked} aria-current={id === stages.current ? "step" : undefined}
          onClick={(event) => { event.currentTarget.closest("details")!.open = false; if (id !== stages.current) stages.onStage(id); }}>
          <span className={css.stageNumber}>{locked ? <Lock size={11} aria-label="Locked" /> : at + 1}</span>
          <span>{name}{locked && <small>{locked}</small>}{id === stages.current && <small>You're here</small>}</span>
        </button>
      </li>)}
    </ol>
  </details>;
}

/**
 * D, the world: the room is the controls. Each kind of move is a place in the room (the cutting table, the retired bin,
 * the drawers, the stopwatch board), marked where it stands; picking a place opens a card there with what each move does
 * and costs, so the choice stays deliberate. The box keeps only who's asking, the thing itself and the question, plus the
 * same places as a row (for keyboards, and for anyone who'd rather not hunt the room). Diegetic UI: the controls belong
 * to the world (Fagerholt & Lorentzon 2009).
 */
export function WorldWork({ model }: { model: WorkModel }) {
  const [open, setOpen] = useKind(model.step);
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  useEffect(() => { setLayer(document.querySelector<HTMLElement>('.world-scene[data-scene="mission"] .world-markers')); }, []);
  const places = (model.places ?? []).flatMap((place) => {
    const group = model.groups.find(({ name }) => name === place.group);
    return group && group.choices.length ? [{ ...place, group }] : [];
  });
  // Where the question is answered: marked in the room, so you see where the work happens (and the people do it there).
  const here = places.find(({ group }) => group.name === model.answerPlace);
  return <div className={css.world} data-world-work>
    <div className={css.talkTop}>
      {model.onBack && <button type="button" className={css.back} onClick={model.onBack} aria-label="Back to the start of the mission (your day is kept)" title="Back to the start (your day is kept)"><ArrowLeft size={18} aria-hidden="true" /></button>}
      {model.title && <p className={css.talkTitle}>{model.title}</p>}
      {model.job && <JobPeek job={model.job} />}
      {model.skills && <ExamSkillStrip skills={model.skills} current={shownSkill(model)} />}
      <span className={css.spacer} />
      {model.onClose && <button type="button" className={css.close} onClick={model.onClose} aria-label={`Close ${model.title ?? "the work"}`}><X size={18} aria-hidden="true" /></button>}
    </div>
    <div className={css.worldRow}>
      <IllustratedPortrait className={css.worldPortrait} id={model.person.portrait} name={model.person.name} speaking={model.person.line} />
      <div className={css.talkMain}>
        <p className={css.who}>{model.person.name}{model.person.role && <small> · {model.person.role}</small>}</p>
        <p className={css.worldLine}><Glossed text={model.person.line} /></p>
      </div>
      <Slip item={model.item} />
    </div>
    {model.review ? <Review model={model} /> : <div className={css.worldAsk}>
      {model.answers?.length ? <>
        <Question model={model} after={here && <span>It happens at the {here.name.replace(/^The /, "").toLowerCase()}.</span>} />
        <Answers model={model} />
      </> : <>
        <Question model={model} after={<span>Pick a place in the room, or below.</span>} />
        <div className={css.placeRow} role="group" aria-label="Places in the room">
          {places.map(({ name, does, group }) => {
            const Icon = icons[group.name];
            return <button key={name} type="button" aria-pressed={open === group.name} onClick={() => setOpen(open === group.name ? null : group.name)}>
              {Icon && <Icon size={15} aria-hidden="true" />}<span>{does}<small>{name}</small></span>
            </button>;
          })}
        </div>
      </>}
    </div>}
    <div className={css.talkFoot}>
    {model.draftStatus && <small className={css.save} role="status">{model.draftStatus}</small>}
      <Readings readings={model.readings} queue={model.queue} /></div>
    {layer && !model.review && createPortal(places.map(({ name, does, group, at, side, lift }) => <WorldPlace key={name} name={name} does={does} group={group.name === model.answerPlace && model.answers?.length ? { ...group, meaning: model.question, choices: model.answers } : group} at={at} side={side} lift={lift} here={group.name === model.answerPlace}
      open={open === group.name} onOpen={() => setOpen(open === group.name ? null : group.name)} onClose={() => setOpen(null)} onPick={model.onPick} />), layer)}
  </div>;
}

/** One place in the room: its marker, and when open, a card of its moves beside it. */
function WorldPlace({ name, does, group, at, side = "up", lift = 36, here = false, open, onOpen, onClose, onPick }: {
  name: string; does: string; group: ChoiceGroup; at: readonly [number, number, number]; side?: "up" | "down"; lift?: number; here?: boolean; open: boolean;
  onOpen: () => void; onClose: () => void; onPick: (key: string) => void;
}) {
  const Icon = icons[group.name];
  const card = useRef<HTMLDivElement>(null);
  const id = useId();
  const [below, setBelow] = useState(false);
  // Keep the card on screen: above the place when there's room under the top bar, below it otherwise, and nudged in
  // from the sides. Focus goes to the first move (not the glossary term, which would open its definition).
  useLayoutEffect(() => {
    const element = card.current;
    if (!open || !element) { setBelow(false); return; }
    element.style.setProperty("--nudge", "0px");
    const marker = element.parentElement?.querySelector<HTMLElement>(`.${css.placeMarker}`)?.getBoundingClientRect();
    if (marker) setBelow(side === "down" || marker.top - element.offsetHeight - 8 < 72);
    const rect = element.getBoundingClientRect();
    const nudge = rect.left < 16 ? 16 - rect.left : rect.right > window.innerWidth - 16 ? window.innerWidth - 16 - rect.right : 0;
    element.style.setProperty("--nudge", `${nudge}px`);
    element.querySelector<HTMLElement>(`.${css.placeMoves} button`)?.focus({ preventScroll: true });
  }, [open]);
  return <div className={css.place} data-world-at={at.join(",")} data-open={open || undefined} data-below={below || undefined} data-side={side} data-here={here || undefined}
    style={{ "--lift": `${lift}px` } as CSSProperties} title={name}
    onKeyDown={(event) => { if (event.key === "Escape" && open) { event.stopPropagation(); onClose(); } }}>
    {open && <div ref={card} id={id} className={css.placeCard} role="group" aria-label={`${does} (${name}): ${group.meaning}`}>
      <div className={css.placeHead}>
        <p><strong>{does}</strong>{group.term && <small> · <Glossed text={group.term} /></small>}</p>
        <button type="button" className={css.placeClose} onClick={onClose} aria-label={`Close ${name}`}><X size={16} aria-hidden="true" /></button>
      </div>
      <p className={css.placeMeaning}><Glossed text={group.meaning} />.</p>
      <div className={css.placeMoves}>
        {group.choices.map(({ key, label, detail }) => <button key={key} type="button" onClick={() => onPick(key)}>
          <strong><Glossed text={label} inert /></strong>{detail && <span><Glossed text={detail} inert /></span>}
        </button>)}
      </div>
    </div>}
    <button type="button" className={css.placeMarker} aria-expanded={open} aria-controls={open ? id : undefined} onClick={onOpen}>
      {/* One line: the object is right there, so the room's name for it would only cover more of the room. */}
      {Icon && <Icon size={15} aria-hidden="true" />}<span>{does}<span className={css.visuallyHidden}> at the {name.replace(/^The /, "").toLowerCase()}</span></span>
    </button>
  </div>;
}

/**
 * A's arrival, before the work: the same anatomy as the work itself, so arriving and working feel like one place. The
 * slim top row (where you are, your job, the exam skills, the way out), the person and why you're here, one action row
 * (start; hear the briefing), and the progress toward the exam folded underneath rather than laid out as a dashboard.
 */
export function TalkIntro({ title, about, stages, job, skills, person, start, onBriefing, progress, onClose, prepare }: {
  title: string;
  /** What the mission is, in plain words (its orientation): where you are and what you're setting up, before anyone speaks. */
  about?: string;
  stages?: StageNav;
  job?: WorkModel["job"];
  skills?: readonly ExamSkill[];
  person: WorkModel["person"];
  start: { label: string; icon?: ReactNode; onClick: () => void; note?: string };
  onBriefing: () => void;
  progress?: ReactNode;
  onClose?: () => void;
  /** Optional reading before the work, behind its own quiet button: offered, never required. */
  prepare?: ReactNode;
}) {
  const [preparing, setPreparing] = useState(false);
  return <div className={css.talk}>
    <div className={css.talkTop}>
      <p className={css.talkTitle}>{title}</p>
      {stages && <StageMenu stages={stages} />}
      {job && <JobPeek job={job} />}
      {skills && <ExamSkillStrip skills={skills} />}
      <span className={css.spacer} />
      {onClose && <button type="button" className={css.close} onClick={onClose} aria-label={`Close ${title}`}><X size={18} aria-hidden="true" /></button>}
    </div>
    {about && <p className={css.about}><Glossed text={about} /></p>}
    <div className={css.introRow}>
      <IllustratedPortrait className={css.talkPortrait} id={person.portrait} name={person.name} speaking={person.line} />
      <div className={css.talkMain}>
        <p className={css.who}>{person.name}{person.role && <small> · {person.role}</small>}</p>
        <p className={css.line}><Glossed text={person.line} /></p>
        <div className={css.introActions}>
          <button type="button" className="button button-primary" onClick={start.onClick}>{start.icon}{start.label}</button>
          {start.note && <span className={css.startNote}>{start.note}</span>}
          <button type="button" className={css.textAction} onClick={onBriefing}><MessagesSquare size={15} aria-hidden="true" />Hear the briefing</button>
          {prepare && <button type="button" className={css.textAction} aria-expanded={preparing} onClick={() => setPreparing(!preparing)}>
            <BookOpen size={15} aria-hidden="true" />{preparing ? "Hide the prep" : "Prepare first (optional)"}</button>}
        </div>
      </div>
    </div>
    {prepare && preparing && prepare}
    {progress && <details className={css.introProgress}>
      <summary>Your progress toward the exam</summary>
      {progress}
    </details>}
  </div>;
}

/**
 * A's end of the day: the same anatomy again, so the day closes in the place it was worked. The slim top row (where you
 * are, the exam skills with today's marks, the way out); the person's closing line and the day's result in one sentence;
 * then two columns: what today taught on the left, the exam questions on the right one at a time. One next step: while
 * questions are open they are it (and the next stage waits as a quiet link); once answered, the next stage is the one
 * green button. Progress stays folded under one line (peak-end: the close is short, earned and points somewhere).
 */
function RelatedPractice() { return useDeskId() === "enrollment-table" ? <SchoolHistory /> : null; }

export function TalkDone({ title, stages, skills, person, result, recap, exam, examOpen, next, again, progress, onClose, practice }: {
  title: string;
  /** A practice day: said in the title row, so its result isn't read as a counted day. */
  practice?: boolean;
  stages?: StageNav;
  skills?: readonly ExamSkill[];
  person: WorkModel["person"];
  /** The day's result in a sentence ("You handled 5 of 7 right."). */
  result: ReactNode;
  /** What today taught. As a function it is told whether the exam questions are still open, so it can hold back the rules
   *  until they are checked; given as it is, its rule lists are hidden while the questions are open. */
  recap: ReactNode | ((examOpen: boolean) => ReactNode);
  exam: ReactNode;
  /** Exam questions still to answer: they come first, the next stage waits. */
  examOpen: boolean;
  next?: { label: string; onClick: () => void };
  again: { label: string; onClick: () => void };
  progress?: ReactNode;
  onClose?: () => void;
}) {
  const told = typeof recap === "function";
  const section = useRef<HTMLElement>(null);
  // After a question is checked only the picked options and the answer keep their explanation; the rest wait behind
  // "Why not the others" (2026-11-29: a choose-two question with five explanations open made the day's end scroll).
  const [others, setOthers] = useState(false);
  useEffect(() => {
    const element = section.current;
    if (!element) return;
    let prompt = element.querySelector("legend")?.textContent ?? "";
    const watch = new MutationObserver(() => {
      // A question not yet checked closes the others again; a new question brings its heading into view.
      if (!element.querySelector("fieldset label[data-state]")) setOthers(false);
      const legend = element.querySelector("legend");
      const now = legend?.textContent ?? "";
      if (legend && now !== prompt && prompt) requestAnimationFrame(() => legend.scrollIntoView({ block: "nearest",
        behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
      prompt = now;
    });
    watch.observe(element, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state"], characterData: true });
    return () => watch.disconnect();
  }, []);
  const recapped = <div className={css.doneRecap} data-hide-rules={examOpen && !told || undefined} data-recap-wide={!examOpen || undefined}>{typeof recap === "function" ? recap(examOpen) : recap}</div>;
  const questions = <section ref={section} className={css.doneExam} aria-labelledby="day-exam-title" data-others={others || undefined}>
    <h3 id="day-exam-title">{examOpen ? "Now the same skills, the exam's way" : "The exam's way"}</h3>
    {exam}
    {examOpen && <button type="button" className={css.whyOthers} aria-expanded={others} onClick={() => setOthers(!others)}>
      <ChevronDown size={14} aria-hidden="true" />{others ? "Hide the others" : "Why not the others"}</button>}
  </section>;
  // While questions are open they are the focus: one at a time across the box, the recap a one-line strip of today's
  // scores under the result, the person a caption, progress out of the way (the top row has the skills). Once answered,
  // the recap leads with its rules beside the answered questions.
  return <div className={css.talk} data-day-end data-talk-done data-exam-open={examOpen || undefined}>
    <div className={css.talkTop}>
      <p className={css.talkTitle}>{title}<small>{practice ? " · practice day, not counted" : " · day done"}</small></p>
      {stages && <StageMenu stages={stages} />}
      {/* Beside open exam questions a chip's key rule would answer them: it waits until they are checked, as the recap does. */}
      {skills && <ExamSkillStrip skills={examOpen ? skills.map((skill) => ({ ...skill, rule: undefined, hold: true })) : skills} />}
      <span className={css.spacer} />
      {onClose && <button type="button" className={css.close} onClick={onClose} aria-label={`Close ${title}`}><X size={18} aria-hidden="true" /></button>}
    </div>
    <div className={css.introRow}>
      <IllustratedPortrait className={css.talkPortrait} id={person.portrait} name={person.name} speaking={person.line} />
      <div className={css.talkMain}>
        <p className={css.who}>{person.name}{person.role && <small> · {person.role}</small>}</p>
        <p className={css.line}><Glossed text={person.line} /></p>
        <p className={css.result}>{result}</p>
        {examOpen && <div className={css.doneStrip} data-recap-strip>{recapped}</div>}
      </div>
    </div>
    {/* The questions keep their place in the tree when they are answered, so what was asked can still be read back. */}
    <div className={css.doneCols}>{!examOpen && recapped}{questions}</div>
    {!examOpen && <RelatedPractice />}
    {progress && !examOpen && <details className={css.introProgress}>
      <summary>Your progress toward the exam</summary>
      {progress}
    </details>}
    {/* Pinned to the foot of the box, so the next step never scrolls away. */}
    <div className={css.doneActions}>
      {next && (examOpen
        ? <button type="button" className={css.textAction} onClick={next.onClick} title={next.label}>Skip the questions<ArrowRight size={15} aria-hidden="true" /></button>
        : <button type="button" className="button button-primary" onClick={next.onClick}>{next.label}<ArrowRight size={16} aria-hidden="true" /></button>)}
      <button type="button" className={css.textAction} onClick={again.onClick}><RotateCcw size={15} aria-hidden="true" />{again.label}</button>
    </div>
  </div>;
}

/** B: a one-screen workbench beside the room. Nothing scrolls: person and slip on one row, kinds as tabs, a few moves. */
export function BenchWork({ model }: { model: WorkModel }) {
  const [kind, setKind] = useKind(model.step);
  const group = model.groups.find(({ name }) => name === (kind ?? model.groups[0]?.name));
  return <div className={css.bench}>
    {model.guide}
    <Outcome outcome={model.outcome} />
    <div className={css.benchRow}>
      <IllustratedPortrait className={css.benchPortrait} id={model.person.portrait} name={model.person.name} speaking={model.person.line} />
      <div>
        <p className={css.who}>{model.person.name}{model.person.role && <small> · {model.person.role}</small>}</p>
        <p className={css.line}><Glossed text={model.person.line} /></p>
      </div>
    </div>
    <Slip item={model.item} />
    <p className={css.question}>{model.question}</p>
    <Kinds groups={model.groups} kind={kind ?? model.groups[0]?.name ?? null} setKind={(next) => setKind(next ?? model.groups[0]?.name ?? null)} tabs />
    {group && <p className={css.kindHint}>{group.term && <strong>{group.term}. </strong>}{group.meaning}.</p>}
    <Moves group={group} onPick={model.onPick} />
    <div className={css.benchFoot}><Readings readings={model.readings} queue={model.queue} /></div>
  </div>;
}

/** C: the desk in first person. The slip lies in front of you; the person stands beside it; your tools sit below. */
export function DeskWork({ model }: { model: WorkModel }) {
  const [kind, setKind] = useKind(model.step);
  const group = model.groups.find(({ name }) => name === kind);
  return <div className={css.desk}>
    <div className={css.deskTop}><Readings readings={model.readings} queue={model.queue} /></div>
    <div className={css.deskStage}>
      <div className={css.deskPerson}>
        <IllustratedPortrait className={css.deskPortrait} id={model.person.portrait} name={model.person.name} speaking={model.person.line} />
        <div className={css.bubble}>
          <p className={css.who}>{model.person.name}{model.person.role && <small> · {model.person.role}</small>}</p>
          <p className={css.line}><Glossed text={model.person.line} /></p>
        </div>
      </div>
      <Slip item={model.item} large />
    </div>
    <div className={css.deskBottom}>
      <Outcome outcome={model.outcome} />
      <p className={css.question}>{model.question}</p>
      <Moves group={group} onPick={model.onPick} compact />
      <Kinds groups={model.groups} kind={kind} setKind={setKind} tools />
    </div>
  </div>;
}
