"use client";

// Stages 2 and 3 on A's anatomy (components/missions/work-layouts.tsx): the same slim top row, a person, one question
// and its answers, and the day's numbers as a line, in the conversation box over the room. Stage 2 asks one setting at
// a time (one thing per page, GOV.UK) instead of a six-part form two screens long; stage 3 opens with a prediction, so
// the learner decides something before watching, and ends on what the day proved (peak-end).
import { CaseReplay, PriorCase, Transfer } from "./field-work";
import { useDeskId } from "../use-activity-draft";
import { readDraft, saveDraft } from "../../lib/activity-drafts";
import { ArrowLeft, ArrowRight, Check, ChevronDown, FastForward, RotateCcw, X } from "lucide-react";
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { IllustratedPortrait } from "../illustrated-portrait";
import { StudyLink } from "./study-link";
import { ExamSkillStrip } from "./exam-skills";
import type { ExamSkill } from "./exam-skills";
import { Glossed, Hint, JobPeek, Slip, StageMenu, runOn } from "./work-layouts";
import type { StageNav, WorkModel } from "./work-layouts";
import css from "./work-layouts.module.css";
import plan from "./plan-layouts.module.css";
import { goalLabel } from "./day-kit";
import { useRoomLabelsInView } from "./room-held";
import type { DayWords as DayKitWords } from "./day-kit";

type Person = WorkModel["person"];
type Job = NonNullable<WorkModel["job"]>;

/** An example for a page: a slip, plus the kind it is an example of (checked against TalkPlan's `met`). */
export type PlanSample = WorkModel["item"] & { concept?: string };

export type PlanSetting = {
  id: string;
  name: string;
  question: string;
  /** The room's own name for it ("the cutting rule"). */
  room: string;
  /** Why it matters, in the engineer's words. */
  line: string;
  skill?: { code: string; name: string };
  /** What to remember from the day by hand (a pointer back to what the learner saw, never the option to pick). */
  hints?: readonly string[];
  /** `code` is the config line the option writes (`--max-retries 3`), shown in mono under the detail. */
  options: readonly { id: string; label: string; detail: string; code?: string }[];
  /** The option chosen, or "" while nothing is: the run waits for every blank page. A `custom` page reports "" until
   * every row on it is set (and anything else, such as "set", once it is). */
  picked: string;
  /** How it runs today (the option the old setup uses), if the mission has one. */
  today?: string;
  /** A setting that is not one choice (a board of tags, a set of teeth): the desk's own control, shown in place of the options. */
  custom?: ReactNode;
  /** An example of the kind of thing this setting decides, for kinds the day by hand hasn't shown yet (or several).
   * With TalkPlan's `met`, an example whose `concept` (or, without one, any of the page's `kinds`) was met is left out. */
  sample?: PlanSample | readonly PlanSample[];
  /** The kinds this page decides, for `met` when a sample doesn't name its own `concept`. */
  kinds?: readonly string[];
};

/**
 * The kinds a learner has met at this desk, for TalkPlan's `met`: every kind with a counted record, every kind on a
 * practice day's record (what it missed and what it played), and any sets the desk
 * adds (the kinds handled earlier this visit, which no record holds yet).
 */
export function metKinds(shifts: {
  concepts: Partial<Record<string, unknown>>;
  shifts: readonly { practice?: boolean; missed: readonly string[]; played?: readonly string[] }[];
}, ...also: readonly Iterable<string>[]): ReadonlySet<string> {
  const met = new Set<string>(Object.keys(shifts.concepts).filter((kind) => shifts.concepts[kind]));
  for (const { practice, missed, played } of shifts.shifts) if (practice) for (const kind of [...missed, ...played ?? []]) met.add(kind);
  for (const more of also) for (const kind of more) met.add(kind);
  return met;
}

/** The words that differ from desk to desk (the defaults are the cutting table's). */
export type PlanWords = { run?: string; rerun?: string; next?: string; skip?: string; today?: string; room?: string; change?: string;
  /** The opening's button ("Run the old import") and the way on from its result ("Start the plan"). */
  old?: string; begin?: string };
export type DayWords = { running?: string; skip?: string; guess?: string; guessNote?: string; again?: string; goals?: string; plan?: string; change?: string;
  /** What a long plan's fold counts ("Your binder: 8 pages"; default "parts"). */
  parts?: string };

/** Things one setting sent the wrong way on a run, grouped: how many, what happened to one of them, and why. */
export type PlanIssue = { setting: string; count: number; what: string; because: string };

export type RunLine = { label: string; value: string; of?: string; bad?: boolean };

/** A first visit's look at the old setup before any page: its numbers and what went wrong, grouped by setting. */
export type PlanOpening = {
  lines: readonly RunLine[];
  issues: readonly PlanIssue[];
  /** What the person says before it runs (default: run the old setup and see where it goes wrong). */
  before?: string;
  /** What the person says over the result. */
  say?: string;
  /** Told when the learner runs it, so the room can play the old setup. */
  onRun?: () => void;
};

/** The words for "this is how it runs today", for the chip on Choices and Toggles inside a TalkPlan page. */
const TodayWords = createContext("How it runs today");

/** Where a TalkPlan's answers start (its `start`): "saved" opens each page on what is picked now (the default);
 * "old" opens each page on how it runs today, so a replay is decided again rather than run from a filled-in sheet. The
 * learner's saved pick is marked "Your last choice" only once they have picked on that page (to compare), or on a page
 * opened from a failed run's "Change …": shown before, it would hand back the answer. */
export type PlanStart = "saved" | "old";

/** An "old" start's rows: each row's saved pick, captured the first time the row shows, and whether it has been put back
 * to how it runs today yet. Keyed by page and row, so a row is reset once per visit to the stage, never again after the
 * learner picks. `shown`: whether the page shows "Your last choice" yet (the learner has picked on it, or opened it from a
 * failed run); `picked` tells the plan the learner picked on the page. Null when the pages open on the saved picks. */
type Fresh = { page: string; rows: Map<string, { last: string; done: boolean }>; shown: boolean; picked: () => void };
const FreshRows = createContext<Fresh | null>(null);

/** One row's saved pick on an "old" start, for the "Your last choice" tag (the empty string otherwise, and until the
 * page shows it), and the reset: the first time the row shows, a saved pick that isn't how it runs today is put back to
 * it (one call to the row's own onChange). `pick` is the learner's own choice on the row (never the reset). */
function useLastChoice<T extends string>(row: string, value: T | "", today: T | readonly T[] | undefined, onChange: (value: T) => void): { last: T | ""; pick: (value: T) => void } {
  const fresh = useContext(FreshRows);
  const key = fresh ? `${fresh.page}\u0000${row}` : "";
  // Captured during the first render of the row, before the reset, so it is the saved pick (idempotent: set once).
  if (fresh && !fresh.rows.has(key)) fresh.rows.set(key, { last: value, done: false });
  const entry = fresh?.rows.get(key);
  const change = useRef(onChange);
  useEffect(() => { change.current = onChange; });
  useEffect(() => {
    if (!entry || entry.done) return;
    entry.done = true;
    if (entry.last && typeof today === "string" && entry.last !== today) change.current(today as T);
    // Once per row per visit: the key names the row, and `done` keeps a remount (or Strict Mode) from resetting it twice.
  }, [key, entry, today]);
  const pick = (next: T) => { fresh?.picked(); onChange(next); };
  return { last: (fresh?.shown ? entry?.last ?? "" : "") as T | "", pick };
}

function isToday<T extends string>(today: T | readonly T[] | undefined, id: T) {
  return today === undefined ? false : typeof today === "string" ? today === id : (today as readonly T[]).includes(id);
}

/** A setting's name inside a sentence ("Change the cutting rule"), by the same rule as "You chose …" (runOn): a capital
 * that only starts the sentence drops; one that belongs to a name, an acronym or code stays ("Change Lina's ledger"). */
const inSentence = (name: string, names: readonly string[] = []) => runOn(name, names);
/** A person's name as words runOn keeps capitalised ("Devon Hale" → Devon, Hale), so "Change Devon notes" keeps its capital. */
const nameWords = (name?: string) => (name ?? "").split(/\s+/).filter(Boolean);

type Option<T extends string> = { id: T; label: string; detail?: string; code?: string };

/** An answer's name with "How it runs today" right after it: a tag of its own (never inside the name, so a long name
 * wraps whole and the tag moves as one piece), and part of the answer's description rather than its name (`${id}-t`). */
function AnswerName({ id, label, today, last }: { id: string; label: string; today: string | false; last?: boolean }) {
  return <span className={plan.head}>
    <strong id={id} className={plan.name}><Glossed text={label} inert /></strong>
    {today && <small id={`${id}-t`} className={plan.today}>{today}</small>}
    {last && <small id={`${id}-l`} className={`${plan.today} ${plan.last}`}>Your last choice</small>}
  </span>;
}
const described = (id: string, at: number, today: boolean, detail: boolean, last = false) =>
  [today && `${id}-${at}-t`, last && `${id}-${at}-l`, detail && `${id}-${at}-d`].filter(Boolean).join(" ") || undefined;

/** A choice of one: a radio group named by its visible label (`labelledBy`), arrow keys move the choice, Tab enters
 * and leaves it once, and each answer's name is its label (its detail and config line describe it). Ids come from
 * useId, so two groups never share a name, and a page's group is keyed by the page, so pages never share one. */
function OneOf<T extends string>({ labelledBy, value, options, onChange, today, words, compact, row }: {
  labelledBy: string; value: T | ""; options: readonly Option<T>[]; onChange: (value: T) => void; today?: T | readonly T[]; words: string;
  /** A row inside Fields: each answer's name and detail share a line. */
  compact?: boolean;
  /** The row's name on its page, for an "old" start ("" for a page that is one choice). */
  row: string;
}) {
  const id = useId();
  const { last, pick } = useLastChoice(row, value, today, onChange);
  const focusable = Math.max(0, options.findIndex((option) => option.id === value));
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const radios = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(":scope > [role=\"radio\"]"));
    const at = radios.indexOf(document.activeElement as HTMLButtonElement);
    const step = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number>)[event.key];
    const to = at < 0 ? -1 : event.key === "Home" ? 0 : event.key === "End" ? radios.length - 1 : step ? (at + step + radios.length) % radios.length : -1;
    if (to < 0) return;
    event.preventDefault();
    radios[to].focus();
    radios[to].click();
  };
  return <div data-peek-clear="" data-compact={compact || undefined} className={css.options} role="radiogroup" aria-labelledby={labelledBy} onKeyDown={keys}>
    {options.map((option, at) => <button key={option.id} type="button" role="radio" aria-checked={value === option.id} tabIndex={at === focusable ? 0 : -1}
      aria-labelledby={`${id}-${at}`} aria-describedby={described(id, at, isToday(today, option.id), !!(option.detail || option.code), last === option.id)} onClick={() => pick(option.id)}>
      <AnswerName id={`${id}-${at}`} label={option.label} today={isToday(today, option.id) && words} last={last === option.id} />
      {(option.detail || option.code) && <span id={`${id}-${at}-d`} className={`${plan.described} ${plan.detail}`}>
        {option.detail && <span><Glossed text={option.detail} inert /></span>}
        {option.code && <code className={css.optionCode}>{option.code}</code>}
      </span>}
    </button>)}
  </div>;
}

function Top({ title, note, stages, job, skills, current, onBack, onClose }: {
  title: string; note?: string; stages?: StageNav; job?: Job; skills?: readonly ExamSkill[]; current?: string; onBack?: () => void; onClose?: () => void;
}) {
  const skill = skills?.find(s => s.code === current);
  const [expanded, expand] = useState(false);
  return <div className={css.talkTop} data-plan-desk data-expanded={expanded || undefined}>
    {onBack && <button type="button" className={css.back} onClick={onBack} aria-label="Back" title="Back"><ArrowLeft size={18} aria-hidden="true" /></button>}
    <p className={css.talkTitle}>{title}{note && <small> · {note}</small>}</p>
    {stages && <StageMenu stages={stages} />}
    {job && <JobPeek job={job} />}
    {skills && (skill ? <StudyLink skill={skill} related={skills}/> : <ExamSkillStrip skills={skills} current={current} />)}
    <button type="button" className={css.textAction} onClick={() => expand(!expanded)}>{expanded ? "Show room" : "Expand"}</button>
    <span className={css.spacer} />
    {onClose && <button type="button" className={css.close} onClick={onClose} aria-label={`Close ${title}`}><X size={18} aria-hidden="true" /></button>}
  </div>;
}

function Said({ person, children }: { person: Person; children?: ReactNode }) {
  return <div className={css.introRow}>
    <IllustratedPortrait className={css.talkPortrait} id={person.portrait} name={person.name} speaking={person.line} />
    <div className={css.talkMain}>
      <p className={css.who}>{person.name}{person.role && <small> · {person.role}</small>}</p>
      <p className={css.line}><Glossed text={person.line} /></p>
      {children}
    </div>
  </div>;
}

/** The run's numbers in one line (never tiles): what's true now, with its limit beside it. */
function RunLines({ lines }: { lines: readonly RunLine[] }) {
  return <p className={css.readings} aria-live="polite">
    {lines.map(({ label, value, of, bad }, at) => <span key={at} data-bad={bad || undefined}>{label && <>{label} </>}<strong>{value}</strong>{of && <> of {of}</>}</span>)}
  </p>;
}

/** A list of what went wrong longer than this folds into a <details>, open when it shows (it only shows on a failure). */
const foldAfter = 3;

function Issues({ issues, names, people = [], onChange }: { issues: readonly PlanIssue[]; names: Readonly<Record<string, string>>;
  /** People's names that keep their capital in "Change …" (the person speaking). */
  people?: readonly string[]; onChange: (setting: string) => void }) {
  if (!issues.length) return null;
  const list = <ul className={css.issues}>
    {issues.map(({ setting, count, what, because }) => <li key={setting + because}>
      <p className={css.issueWhat}><strong>{names[setting]}{count > 1 && <> · {count} times</>}</strong> <Glossed text={what} /></p>
      {because && because !== what && <p className={css.issueWhy}><Glossed text={because} /></p>}
      <button type="button" className={css.textAction} onClick={() => onChange(setting)}>Change {inSentence(names[setting], people)}<ArrowRight size={15} aria-hidden="true" /></button>
    </li>)}
  </ul>;
  if (issues.length <= foldAfter) return list;
  const pages = new Set(issues.map(({ setting }) => setting)).size;
  return <details className={plan.outcomes} open>
    <summary>What went wrong: {pages} {pages === 1 ? "page" : "pages"} to change</summary>
    {list}
  </details>;
}

/** A run's progress while it plays: "Running 4 of 14…" and a thin bar, so a step-through never looks stalled. */
function Running({ shown, total }: { shown: number; total: number }) {
  return <div className={plan.running}>
    <p>Running <strong>{Math.min(shown, total)} of {total}</strong>…</p>
    <progress max={Math.max(1, total)} value={Math.min(shown, total)} aria-hidden="true" />
  </div>;
}

/** A setting made of several small choices: they share one page, because they only work together. */
export function Fields({ children }: { children: ReactNode }) { return <div className={css.fields}>{children}</div>; }

/** One small choice inside a setting that is several (a hook's when, which tool, which path): a labelled row of options.
 * On a TalkPlan "old" start, a row whose saved value isn't `today` (one option) is put back to it the first time its page
 * shows; the saved value is marked "Your last choice" once the learner picks on the page (or opened it from a failed run). Every row on a page resets in the same tick, so the desk's
 * onChange must use a functional update (`setDraft((before) => …)`). Rows are told apart by `label`. */
export function Choices<T extends string>({ label, value, options, onChange, today }: { label: string; value: T; options: readonly { id: T; label: string; detail?: string }[]; onChange: (value: T) => void;
  /** How the old setup has it: marked on that option. */
  today?: T | readonly T[] }) {
  const words = useContext(TodayWords);
  const id = useId();
  return <div className={css.field}>
    <p id={id} className={css.fieldName}><Glossed text={label} /></p>
    <OneOf labelledBy={id} value={value} options={options} onChange={onChange} today={today} words={words} compact row={label} />
  </div>;
}

/** A setting that is a set (the tools on an allowlist, the tags on a board): any number may be on. */
export function Toggles<T extends string>({ label, on, options, onToggle, today }: { label: string; on: readonly T[]; options: readonly { id: T; label: string; detail?: string }[]; onToggle: (value: T) => void;
  /** What the old setup has on: marked on those options. */
  today?: T | readonly T[] }) {
  const words = useContext(TodayWords);
  const id = useId();
  return <div className={css.field}>
    <p id={id} className={css.fieldName}><Glossed text={label} /></p>
    <div data-peek-clear="" data-compact="" className={css.options} role="group" aria-labelledby={id}>
      {options.map((option, at) => <button key={option.id} type="button" role="checkbox" aria-checked={on.includes(option.id)} onClick={() => onToggle(option.id)}
        aria-labelledby={`${id}-${at}`} aria-describedby={described(id, at, isToday(today, option.id), !!option.detail)}>
        <AnswerName id={`${id}-${at}`} label={option.label} today={isToday(today, option.id) && words} />
        {option.detail && <span id={`${id}-${at}-d`} className={plan.detail}><Glossed text={option.detail} inert /></span>}
      </button>)}
    </div>
  </div>;
}

/**
 * Stage 2. Editing: one setting at a time, its question in the real terms with the exam skill under it, the options as
 * answers (today's marked), and Next in a fixed place. Running: a line of numbers while the room plays the morning.
 * Done: what went wrong, grouped by the setting that caused it, each one a tap from its fix. A first visit can open on
 * the old setup's run (`opening`), so the learner sees what goes wrong before deciding anything.
 */
export function TalkPlan({ title, stages, job, skills, person, settings, onPick, run, issues, onRun, onSkip, onEdit, onNext, focus, onAllPages, start: opensOn, opening, onView, met, progress, onClose, words = {} }: {
  words?: PlanWords;
  title: string;
  stages?: StageNav;
  job?: Job;
  skills?: readonly ExamSkill[];
  person: Omit<Person, "line">;
  settings: readonly PlanSetting[];
  onPick: (setting: string, option: string) => void;
  /** null while editing. */
  run: { finished: boolean; shown: number; total: number; right: number; lines: readonly RunLine[]; say: string } | null;
  issues: readonly PlanIssue[];
  onRun: () => void;
  onSkip: () => void;
  /** Back to editing (from a finished run). */
  onEdit: () => void;
  /** On to the next stage, once a run went right. */
  onNext: () => void;
  /** A setting to open on (sent from another stage's "Change …"). With a focus nothing is reset by an "old" start: the
   * run that failed was the learner's own plan, so it stays theirs to fix. */
  focus?: string | null;
  /** Leaves focus mode, for a desk that shows only the focused page: a small "See every page" link while there is a
   * focus. Left out, no link (a desk that passes every page already shows them all in the page list). */
  onAllPages?: () => void;
  /** Where the stage opens. A number is the page to open on when there is no focus (default the first, even when it is
   * pre-filled). "saved" (the default) opens every page on what is picked now; "old" opens each page on how it runs
   * today (`today`), so a replay is decided again rather than run from a filled-in sheet; the learner's saved pick is
   * marked "Your last choice" once they pick on that page, or on a page opened from a failed run's "Change …". Pass "old" only when the stage opens fresh on a replay, not when the learner comes back
   * mid-attempt. A page is reset the first time it shows (one onPick call for a page that is one choice; each Choices row
   * on a custom page resets itself), a blank page stays blank, and a page with no `today` keeps its pick. Toggles are
   * not reset. `{ page, picks }` sets both. */
  start?: number | PlanStart | { page?: number; picks?: PlanStart };
  /** The old setup's run, shown once before the first page (left out when there is a focus). */
  opening?: PlanOpening;
  /** Told which setting is open, so the room can turn to it (a page of the binder, a station on the floor). */
  onView?: (setting: string) => void;
  /** The kinds the learner has met, on any day (practice too) and earlier this visit (`metKinds` builds it): a page
   * leaves out its examples of those. Left out, every example a page passes is offered. */
  met?: ReadonlySet<string> | readonly string[];
  progress?: ReactNode;
  onClose?: () => void;
}) {
  useRoomLabelsInView();
  const opensAt = typeof opensOn === "number" ? opensOn : typeof opensOn === "object" ? opensOn.page : undefined;
  const picksFrom = typeof opensOn === "string" ? opensOn : typeof opensOn === "object" ? opensOn.picks ?? "saved" : "saved";
  const first = Math.min(Math.max(0, opensAt ?? 0), settings.length - 1);
  const focused = focus ? settings.findIndex(({ id }) => id === focus) : -1;
  const desk = useDeskId();
  const [resume] = useState(() => desk && readDraft("setup-" + desk, () => true, null)
    ? readDraft<number>("page-" + desk, n => Number.isInteger(n) && n >= 0 && n < settings.length) ?? first : undefined);
  const start = focused >= 0 ? focused : resume ?? first;
  // An "old" start, decided when the stage opens: the rows' saved picks, kept for this visit (see useLastChoice).
  const [freshRows] = useState(() => resume === undefined && picksFrom === "old" && focused < 0 ? new Map<string, { last: string; done: boolean }>() : null);
  // The pages that show "Your last choice": picked on by the learner this visit, or opened from a failed run.
  const [compared, setCompared] = useState<ReadonlySet<string>>(() => new Set());
  const compare = (id: string) => setCompared((before) => before.has(id) ? before : new Set([...before, id]));
  const [index, setIndex] = useState(start);
  // The opening: "before" until the old setup is run, "after" while its result is read, then the pages.
  const [opened, setOpened] = useState<"before" | "after" | null>(() => opening && !focus && resume === undefined ? "before" : null);
  // Once every setting has been seen (or a run has happened), running is the main action from any setting.
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([start]));
  const [ranOnce, setRanOnce] = useState(false);
  const heading = useRef<HTMLParagraphElement>(null);
  // On a phone the page names fold to "Page 2 of 6", so the person's line and the first answer stay in view.
  const [pagesOpen, setPagesOpen] = useState(false);
  const pagesId = useId();
  const questionId = useId();
  const go = (next: number) => { if (desk) saveDraft("page-" + desk, next); setOpened(null); setPagesOpen(false); setIndex(next); setSeen((before) => new Set([...before, next])); };
  useEffect(() => { if (run) setRanOnce(true); }, [run]);
  const setting = settings[index];
  const viewing = run || (opening && opened) ? null : setting.id;
  useEffect(() => { if (viewing) onView?.(viewing); }, [viewing, onView]);
  // A setting with nothing chosen yet (a setup that starts blank): the run waits for it.
  const blank = settings.findIndex(({ picked }) => !picked);
  const names = Object.fromEntries(settings.map(({ id, name }) => [id, name]));
  const change = (id: string) => { go(Math.max(0, settings.findIndex((entry) => entry.id === id))); onEdit(); };
  // "Change …" from the learner's own failed run: the page shows their last choice beside the reset, to compare.
  const fix = (id: string) => { compare(id); change(id); };
  const ready = ranOnce || seen.size === settings.length;
  const last = index === settings.length - 1;
  // Not yet ready means some page is still unseen, so this is always a real page then.
  const unseen = Math.max(0, settings.findIndex((_, at) => !seen.has(at)));

  if (opening && opened && !run) return <div className={`${css.talk} ${plan.box}`} data-day-end={opened === "after" && opening.issues.length > 0 || undefined}>
    <Top title={title} stages={stages} job={job} skills={skills} onClose={onClose} />
    {opened === "before" ? <Said person={{ ...person, line: opening.before ?? "Here's how it runs today. Run the old setup on a normal day and see where it goes wrong." }} />
      : <Said person={{ ...person, line: opening.say ?? "That's the old setup on a normal day. Each thing that went wrong names the setting behind it." }}>
        <RunLines lines={opening.lines} />
      </Said>}
    {opened === "after" && <Issues issues={opening.issues} names={names} people={nameWords(person.name)} onChange={change} />}
    <div className={css.doneActions}>
      {opened === "before"
        ? <button type="button" className="button button-primary" onClick={() => { setOpened("after"); opening.onRun?.(); }}>{words.old ?? "Run the old setup"}<ArrowRight size={16} aria-hidden="true" /></button>
        : <button type="button" className="button button-primary" onClick={() => go(start)}>{words.begin ?? "Start the plan"}<ArrowRight size={16} aria-hidden="true" /></button>}
      {opened === "before" && <button type="button" className={css.textAction} onClick={() => go(start)}>Skip to the plan</button>}
    </div>
  </div>;

  if (run) return <div className={`${css.talk} ${plan.box}`} data-day-end={run.finished && issues.length > 0 || undefined}>
    <Top title={title} stages={stages} job={job} skills={skills} onClose={onClose} />
    <Said person={{ ...person, line: run.say }}>
      {!run.finished && <Running shown={run.shown} total={run.total} />}
      {run.finished ? <RunLines lines={[{ label: "", value: `${run.shown} of ${run.total}`, of: undefined }, ...run.lines]} />
        : run.lines.length > 0 && <RunLines lines={run.lines} />}
    </Said>
    {run.finished && <Issues issues={issues} names={names} people={nameWords(person.name)} onChange={fix} />}
    <div className={css.doneActions}>
      {!run.finished && <button type="button" className={css.textAction} onClick={onSkip}><FastForward size={15} aria-hidden="true" />{words.skip ?? "Show the whole morning"}</button>}
      {run.finished && (issues.length
        ? <button type="button" className="button button-primary" onClick={() => fix(issues[0].setting)}>{words.change ?? "Change the plan"}<ArrowRight size={16} aria-hidden="true" /></button>
        : <button type="button" className="button button-primary" onClick={onNext}>{words.next ?? "Go to research day"}<ArrowRight size={16} aria-hidden="true" /></button>)}
      {run.finished && !issues.length && <button type="button" className={css.textAction} onClick={onEdit}>{words.change ?? "Change the plan"}</button>}
    </div>
  </div>;

  const known = met === undefined ? null : new Set<string>(met);
  const unmet = (sample: PlanSample) => !known || !(sample.concept ? [sample.concept] : setting.kinds ?? []).some((kind) => known.has(kind));
  const samples = (!setting.sample ? [] : "kind" in setting.sample ? [setting.sample] : setting.sample).filter(unmet);
  const fresh = freshRows && { page: setting.id, rows: freshRows, shown: compared.has(setting.id), picked: () => compare(setting.id) };
  // The last page's main action is the run (or what still stops it), even before every other page has been opened. On an
  // "old" start a page is put back to how it runs today only when it shows, so there the run waits until every page has.
  const runnable = ready || (last && !freshRows);
  return <TodayWords.Provider value={words.today ?? "How it runs today"}><FreshRows.Provider value={fresh}><div className={`${css.talk} ${plan.box}`}>
    <Top title={title} stages={stages} job={job} skills={skills} current={setting.skill?.code} onClose={onClose} />
    {settings.length > 1 && <button type="button" className={plan.pageToggle} aria-expanded={pagesOpen} aria-controls={pagesId} onClick={() => setPagesOpen((open) => !open)}>
      <span>Page {index + 1} of {settings.length} ·</span><span className={plan.pageName}>{setting.name}</span><ChevronDown size={16} aria-hidden="true" />
    </button>}
    <ol id={pagesId} className={`${css.stepper} ${plan.pages}`} data-open={pagesOpen || undefined} aria-label="The plan's settings">
      {settings.map(({ id, name, picked, today }, at) => <li key={id}>
        <button type="button" aria-current={at === index ? "step" : undefined} data-changed={(today !== undefined && picked !== today) || undefined} onClick={() => go(at)}
          title={today === undefined ? undefined : picked !== today ? "Changed from how it runs today" : "As it runs today"}>
          <span>{at + 1}</span>{name}
        </button>
      </li>)}
    </ol>
    <Said person={{ ...person, line: setting.line }} />
    <PriorCase key={setting.id} kinds={setting.kinds ?? [setting.id]} />
    <div className={css.ask}>
      <p ref={heading} id={questionId} className={css.question}>{setting.question}</p>
      <p className={css.askSkill}>{words.room ?? "In this room"}: {setting.room}</p>
      {setting.hints && setting.hints.length > 0 && <Hint key={setting.id} hints={setting.hints} />}
    </div>
    {/* A kind the day by hand hasn't shown yet: one example, a tap away, so the setting isn't decided blind. */}
    {/* Several examples sit side by side on a wide screen (stacked, two ran a page 280px past the box). */}
    {samples.length > 0 && <details key={`sample-${setting.id}`} className={samples.length > 1 ? `${css.sample} ${plan.samples}` : css.sample}>
      <summary>{samples.length > 1 ? <>You haven&apos;t met these yet. See {samples.length} examples</> : <>You haven&apos;t met this yet. See an example</>}</summary>
      {samples.length > 1 ? <div className={plan.sampleRow}>{samples.map((sample, at) => <Slip key={at} item={sample} />)}</div>
        : <Slip item={samples[0]} />}
    </details>}
    {setting.custom ?? <OneOf key={`answers-${setting.id}`} labelledBy={questionId} value={setting.picked} options={setting.options} onChange={(option) => onPick(setting.id, option)}
      today={setting.today} words={words.today ?? "How it runs today"} row="" />}
    <div className={css.doneActions}>
      {runnable && blank >= 0 && blank !== index
        ? <button type="button" className="button button-primary" onClick={() => go(blank)}>Still blank: {settings[blank].name}<ArrowRight size={16} aria-hidden="true" /></button>
        : runnable && blank === index ? <span className={css.startNote}>Pick one to finish the setup.</span>
        : runnable
        ? <button type="button" className="button button-primary" onClick={onRun}>{ranOnce ? words.rerun ?? "Run the morning again" : words.run ?? "Run a normal morning"}<ArrowRight size={16} aria-hidden="true" /></button>
        : last
        ? <button type="button" className="button button-primary" onClick={() => go(unseen)}>Not opened yet: {settings[unseen].name}<ArrowRight size={16} aria-hidden="true" /></button>
        : <button type="button" className="button button-primary" onClick={() => go(index + 1)}>Next: {settings[index + 1].name}<ArrowRight size={16} aria-hidden="true" /></button>}
      {ready && !last && <button type="button" className={css.textAction} onClick={() => go(index + 1)}>Next: {settings[index + 1].name}</button>}
      {/* The last page before every page has been seen: the first one not yet opened, a tap away beside the run (the back
          link already is, when that is the page before). */}
      {runnable && !ready && last && unseen !== index - 1 && <button type="button" className={css.textAction} onClick={() => go(unseen)}>Not opened yet: {settings[unseen].name}</button>}
      {index > 0 && <button type="button" className={css.textAction} onClick={() => go(index - 1)}><ArrowLeft size={15} aria-hidden="true" />{settings[index - 1].name}</button>}
      {focused >= 0 && onAllPages && <button type="button" className={`${css.textAction} ${plan.allPages}`} onClick={onAllPages}>See every page</button>}
      <span className={`${css.startNote} ${plan.count}`}>Page {index + 1} of {settings.length}</span>
    </div>
  </div></FreshRows.Provider></TodayWords.Provider>;
}

/**
 * Stage 3. Before: what has to hold, and one decision of the learner's own (which limit will the plan come closest to),
 * which starts the day. Running: a line of numbers and the latest thing. Done: what the day proved against the old
 * search, said once and large; the guess checked; then the way on. A day that didn't hold lists what the plan did, each
 * a tap from its setting.
 * `day` is the desk's day-kit words (the same object it passes to dayLines, limitGuesses and closestLimit). TalkDay only
 * reads `day.spend`: when it is false, a spend guess or spend reading that slipped through is left out, so a day with
 * no spend to judge never shows one. Leave it out and nothing changes.
 */
export function TalkDay({ title, stages, job, skills, person, before: given, running: run, done: end, onSkip, onAgain, onPlan, names, progress, onClose, words = {}, day = {} }: {
  words?: DayWords;
  day?: DayKitWords;
  title: string;
  stages?: StageNav;
  job?: Job;
  skills?: readonly ExamSkill[];
  person: Person;
  /** Shown until the day starts. */
  before: { goals: readonly string[]; plan: readonly { name: string; value: string }[]; note?: string; guesses: readonly { id: string; label: string; detail: string }[]; onGuess: (id: string) => void } | null;
  running: { lines: readonly RunLine[]; shown: number; total: number; latest?: string } | null;
  done: {
    passed: boolean;
    /** What the day proved, in one sentence. */
    headline: ReactNode;
    lines: readonly RunLine[];
    old?: string;
    guess?: { right: boolean; text: string };
    goals: readonly { label: string; passed: boolean }[];
    issues: readonly PlanIssue[];
  } | null;
  onSkip: () => void;
  onAgain: () => void;
  onPlan: (setting?: string) => void;
  names: Readonly<Record<string, string>>;
  progress?: ReactNode;
  onClose?: () => void;
}) {
  useRoomLabelsInView();
  const spendLabel = typeof day.spend === "string" ? day.spend : "spend";
  const keep = (lines: readonly RunLine[]) => day.spend === false ? lines.filter(({ label }) => label !== spendLabel) : lines;
  const before = given && day.spend === false ? { ...given, guesses: given.guesses.filter(({ id }) => id !== "spend") } : given;
  const running = run && { ...run, lines: keep(run.lines) };
  const done = end && { ...end, lines: keep(end.lines), goals: end.goals.map((goal) => ({ ...goal, label: goalLabel(goal.label, day) })) };
  const guessId = useId();
  if (done) return <div className={css.talk} data-day-end>
    <Top title={title} note={done.passed ? "passed" : "not passed yet"} stages={stages} skills={skills} onClose={onClose} />
    {done.passed && <p className={css.held}><span className={css.seal} aria-hidden="true"><Check size={18} /></span>{done.headline}</p>}
    <Said person={person}>
      <RunLines lines={done.lines} />
      {done.old && <p className={css.result}>{done.old}</p>}
      {done.guess && <p className={css.result}><strong>{done.guess.right ? "You called it." : "Your guess was off."}</strong> {done.guess.text}</p>}
    </Said>
    {!done.passed && <ul className={css.goalList}>
      {done.goals.map(({ label, passed }) => <li key={label} data-passed={passed}>{passed ? <Check size={14} aria-label="Met" /> : <X size={14} aria-label="Missed" />}<span>{label}</span></li>)}
    </ul>}
    {!done.passed && <Issues issues={done.issues} names={names} people={nameWords(person.name)} onChange={onPlan} />}
    <CaseReplay />
    {done.passed && <Transfer />}
    {/* A passed day ends on the way forward: the next step toward the exam, open, not folded. */}
    {done.passed ? progress : progress && <details className={css.introProgress}><summary>Your progress toward the exam</summary>{progress}</details>}
    <div className={css.doneActions}>
      {!done.passed && <button type="button" className="button button-primary" onClick={() => onPlan(done.issues[0]?.setting)}>{words.change ?? "Change the plan"}<ArrowRight size={16} aria-hidden="true" /></button>}
      <button type="button" className={css.textAction} onClick={onAgain}><RotateCcw size={15} aria-hidden="true" />{words.again ?? "Run the day again"}</button>
    </div>
  </div>;

  if (running) return <div className={css.talk}>
    <Top title={title} stages={stages} job={job} skills={skills} onClose={onClose} />
    <Said person={{ ...person, line: words.running ?? "The archive is open. The search is running on your plan." }}>
      <Running shown={running.shown} total={running.total} />
      {running.lines.length > 0 && <RunLines lines={running.lines} />}
      {running.latest && <p className={css.result} aria-live="polite"><Glossed text={running.latest} /></p>}
    </Said>
    <div className={css.doneActions}>
      <button type="button" className={css.textAction} onClick={onSkip}><FastForward size={15} aria-hidden="true" />{words.skip ?? "Skip to closing time"}</button>
    </div>
  </div>;

  if (!before) return null;
  return <div className={css.talk}>
    <Top title={title} stages={stages} job={job} skills={skills} onClose={onClose} />
    <Said person={person}>
      {before.note && <p className={css.result}>{before.note}</p>}
    </Said>
    <div className={css.dayFacts}>
      <div>
        <p className={css.factsTitle}>{words.goals ?? "To hold the day"}</p>
        <ul className={css.goalList}>{before.goals.map((goal) => goalLabel(goal, day)).map((goal) => <li key={goal}><span><Glossed text={goal} /></span></li>)}</ul>
      </div>
      <div>
        {/* A long setup folds to one line, so the guess stays in view. */}
        {before.plan.length > 6
          ? <details className={css.planFold}><summary>{words.plan ?? "Your plan"}: {before.plan.length} {words.parts ?? "parts"}</summary>
            <ul className={css.planList}>{before.plan.map(({ name, value }) => <li key={name}><span>{name}</span>{value}</li>)}</ul></details>
          : <><p className={css.factsTitle}>{words.plan ?? "Your plan"}</p>
            <ul className={css.planList}>{before.plan.map(({ name, value }) => <li key={name}><span>{name}</span>{value}</li>)}</ul></>}
        <button type="button" className={css.textAction} onClick={() => onPlan()}>{words.change ?? "Change the plan"}</button>
      </div>
    </div>
    <div className={css.ask}>
      <p id={guessId} className={css.question}>{words.guess ?? "Before it runs: which limit will your plan come closest to?"}</p>
      <p className={css.askSkill}>{words.guessNote ?? "A guess, not a score. Picking one opens the archive."}</p>
    </div>
    <div data-peek-clear="" className={css.options} role="group" aria-labelledby={guessId}>
      {before.guesses.map(({ id, label, detail }) => <button key={id} type="button" onClick={() => before.onGuess(id)}>
        <strong>{label}</strong><span><Glossed text={detail} inert /></span>
      </button>)}
    </div>
  </div>;
}
