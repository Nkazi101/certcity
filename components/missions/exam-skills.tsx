"use client";

// The exam skills a mission trains, and where you stand on each: done right at the desk (practice in the city) and
// answered right on an exam-style question. Two measures, kept apart (coverage and accuracy, research/design-direction.md
// §5 and §1b rule 5), on the unit the exam itself uses: its objectives. Shown compact in the work's top row and in full in
// the mission's progress card, so the mission always says which exam skills you're building and how far you've got.
import { ArrowUpRight, Check } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { LessonPeekLink, peekStyles, usePeek } from "../glossary/peek";
import type { TrackId } from "../../lib/claude/blueprints";
import { andList } from "./day-kit";
import css from "./exam-skills.module.css";

export type ExamSkill = {
  code: string;
  name: string;
  /** Done right at the desk at least once. */
  practised: boolean;
  /** Answered right on an exam-style question. */
  right: boolean;
  /** Met at the desk, right or not (today, on stage 1): its key rule may show in the chip without answering the item in
   *  front of you. Left out, practised decides. */
  answered?: boolean;
  lesson?: string;
  /** Exam questions are open beside the chip: its mission line and key rule wait until they're answered (both would
   *  answer them). */
  hold?: boolean;
  /** What the skill looks like in this mission ("lexical retrieval for identifiers"). */
  here?: readonly string[];
  /** The lesson's key rule, so the card teaches something on its own. */
  rule?: string;
  /** What to do here to practise it ("a manual back from revision or a revision notice"). */
  practise?: string;
  /** The mission's own rules for it, in plain words. */
  plain?: readonly string[];
  /** The lesson's objective in the guide its lessons follow, and its track, for an in-place preview of the lesson. */
  lessonObjective?: string;
  relatedLesson?: string;
  track?: TrackId;
  /** Which exam guide the code is from ("Exam guide v1.1 · Before December 7, 2026"), so nobody matches it to the wrong one. */
  guide?: string;
  /** Why there is no lesson link, when the learner's guide has no lessons of its own (the code, its name and its lesson
   *  always come from one guide; components/missions/pack-skills.ts). */
  noLesson?: string;
};

/**
 * One skill chip: hover, focus or tap to see what the objective is, what it means in this mission, the lesson's key rule
 * and where you stand, with the lesson one tap away. Nobody should have to guess what "3.6" means.
 */
function SkillChip({ skill, current }: { skill: ExamSkill; current: boolean }) {
  const id = useId();
  const peek = usePeek();
  const { code, name, practised, right, lesson, here, practise, guide, noLesson } = skill;
  // The key rule is the answer to the skill's items: it waits until you've handled one (the recap holds it the same way).
  const met = skill.answered ?? practised;
  const held = !!skill.hold;
  const rule = met && !held ? skill.rule : undefined;
  // What it means here is a mission's own rule on many desks ("an SSE event ends at a blank line"): it waits the same way.
  const shownHere = met && !held && here && here.length > 0 ? here : undefined;
  return <li data-current={current || undefined}>
    <button ref={(element) => { peek.trigger.current = element; }} type="button" className={css.chip} aria-expanded={peek.open} aria-controls={id}
      aria-label={`Exam skill ${code}, ${name}: ${practised ? "practised" : "not practised yet"}, ${right ? "exam question right" : "no exam question right yet"}`}
      {...peek.triggerProps} onClick={() => { if (peek.open && peek.pinned.current) peek.hide(); else { peek.pinned.current = true; peek.show(); } }}>
      <span className={css.code}>{code}</span>
      <span className={css.marks} aria-hidden="true"><i data-on={practised || undefined} /><i data-on={right || undefined} data-kind="exam" /></span>
    </button>
    <span ref={(element) => { peek.card.current = element; }} id={id} role="note" className={peekStyles.card} popover="manual" {...peek.cardProps}>
      <span className={peekStyles.kicker}>Exam skill {code}{current ? " · the one in play" : ""}</span>
      <strong className={peekStyles.title}>{name}</strong>
      {shownHere && <span className={peekStyles.plain}>In this mission: {shownHere.join("; ")}.</span>}
      {rule ? <span className={css.rule}><strong>Key rule.</strong> {rule}</span>
        : held && met ? <span className={css.guideNote}>What it means here comes back once you&apos;ve answered the exam questions.</span>
        : !met && (skill.rule || (here && here.length > 0)) && <span className={css.guideNote}>Its key rule shows here once you've handled one{practised ? " today" : " in this mission"}.</span>}
      {/* Where you stand, and how to earn each mark: never just "not yet". */}
      <span className={css.cardMarks}>
        <span data-on={practised || undefined}>{practised ? <><Check size={13} aria-hidden="true" />Practised in this mission</>
          : here && here.length > 0 ? <>To practise it: handle {practise ?? (shownHere ? "one of these" : "one of its items")} right in this mission.</> : <>Only the exam questions train this one.</>}</span>
        <span data-on={right || undefined} data-kind="exam">{right ? <><Check size={13} aria-hidden="true" />Exam question right</>
          : <>Exam questions on it come at the end of a mission day.</>}</span>
      </span>
      {lesson && <a className={peekStyles.lesson} href={lesson} target="_blank" rel="noreferrer">Open the lesson</a>}
      {guide && <span className={css.guideNote}>{guide}</span>}
      {!lesson && noLesson && <span className={css.guideNote}>{noLesson}</span>}
    </span>
  </li>;
}

/** Compact: one chip per skill with its two marks; `current` (the skill in play, which the work screens pass only once
 *  the move is made, unless a desk opts in) is highlighted. */
export function ExamSkillStrip({ skills, current }: { skills: readonly ExamSkill[]; current?: string }) {
  // One row, always (2026-11-29: a practice day's longer title wrapped the chips to two rows and pushed the work down).
  // The chips that fit are shown; the rest are a "+N" chip that opens the whole list. The one in play is always shown.
  const list = useRef<HTMLOListElement>(null);
  const [fit, setFit] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const [measure, setMeasure] = useState(0);
  useEffect(() => {
    const row = list.current?.parentElement?.parentElement;
    if (!row || typeof ResizeObserver === "undefined") return;
    const again = () => { setFit(null); setMeasure((value) => value + 1); };
    const watch = new ResizeObserver(again);
    watch.observe(row);
    document.fonts?.ready.then(again).catch(() => undefined);
    return () => watch.disconnect();
  }, []);
  useLayoutEffect(() => {
    const element = list.current;
    if (!element || fit !== null || all) return;
    if (element.scrollWidth <= element.clientWidth + 1) return;
    // Room for the "+N" chip (about 44px) after the last chip shown.
    const room = element.clientWidth - 48;
    const start = element.getBoundingClientRect().left;
    const fits = [...element.children].filter((chip) => chip.getBoundingClientRect().right - start <= room).length;
    setFit(Math.max(1, fits));
  }, [fit, all, measure, skills.length]);
  const hidden = fit === null || all ? 0 : skills.length - fit;
  // The skill in play stays in view: it takes the last shown place when it would otherwise be folded away.
  const at = skills.findIndex(({ code }) => code === current);
  const shown = hidden ? skills.filter((_, index) => index < fit! - (at >= fit! ? 1 : 0) || index === at) : skills;
  // Labelled in words: a row of bare numbers ("3.3 3.4 …") doesn't say it's the exam, or that you can open each one.
  return <div className={css.stripWrap} data-all={all || undefined}>
    <span className={css.stripLabel} aria-hidden="true">Exam skills</span>
    <ol ref={list} className={css.strip} aria-label="Exam skills this mission trains">
      {shown.map((skill) => <SkillChip key={skill.code} skill={skill} current={current === skill.code} />)}
      {hidden > 0 && <li><button type="button" className={css.chip} aria-expanded={false} aria-label={`Show ${hidden} more exam ${hidden === 1 ? "skill" : "skills"}`}
        title={skills.filter((skill) => !shown.includes(skill)).map(({ code, name }) => `${code} ${name}`).join("\n")}
        onClick={() => setAll(true)}>+{hidden}</button></li>}
      {all && fit !== null && <li><button type="button" className={css.chip} aria-expanded aria-label="Show fewer exam skills"
        onClick={() => { setAll(false); setFit(null); setMeasure((value) => value + 1); }}>Fewer</button></li>}
    </ol>
  </div>;
}

/** Full: every skill with its name, both marks in words, and its lesson. */
export function ExamSkillList({ skills, current }: { skills: readonly ExamSkill[]; current?: string }) {
  const practised = skills.filter(({ practised: done }) => done).length;
  const right = skills.filter(({ right: done }) => done).length;
  return <section className={css.list} aria-label="Exam skills this mission trains">
    <p className={css.summary}>This mission trains <strong>{skills.length} exam skills</strong>. Practised: <strong>{practised}</strong>. Exam question right: <strong>{right}</strong>.</p>
    <ul>
      {skills.map(({ code, name, practised: done, right: answered, lesson }) => <li key={code} data-current={current === code || undefined}>
        <span className={css.code} title={`Exam skill ${code}: ${name}`}>{code}</span>
        <span className={css.name}>{name}</span>
        <span className={css.state} data-on={done || undefined}>{done && <Check size={13} aria-hidden="true" />}Practised</span>
        <span className={css.state} data-on={answered || undefined} data-kind="exam">{answered && <Check size={13} aria-hidden="true" />}Exam question</span>
        {lesson && <a className={css.lesson} href={lesson} target="_blank" rel="noreferrer">Lesson<ArrowUpRight size={13} aria-hidden="true" /></a>}
      </li>)}
    </ul>
  </section>;
}

/**
 * Before you start (optional): the skills the mission trains, each with its key rule in a line and its full lesson, and
 * which of them today covers. Reading is offered, never required: the mission teaches as you go (expertise reversal:
 * newcomers gain from a little instruction first, people who already know it don't).
 */

/** An objective name inside a sentence: a sentence-case name drops its capital ("break complex work into steps"); a
 * title-case name, or one led by a name or acronym, keeps its own ("Trace Analysis at Scale", "Claude Code configuration
 * and workflows", "LLM-as-Judge Engineering"). */
const inSentence = (name: string) => {
  const long = name.split(/\s+/).filter((word) => word.length > 3);
  const title = long.length > 1 && long.every((word) => /^[A-Z]/.test(word));
  return /^[A-Z][a-z]/.test(name) && !title && !/^Claude\b/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name;
};
export function ExamPrimer({ skills, today }: { skills: readonly ExamSkill[]; today: ReadonlySet<string> }) {
  const later = skills.filter(({ code }) => !today.has(code));
  return <section className={css.primer} aria-label="Prepare for the mission">
    <p className={css.primerLead}>Optional, about a minute. Skip it if you like: the mission teaches as you go.</p>
    <ol>
      {skills.filter(({ code }) => today.has(code)).map((skill) => <li key={skill.code}>
        <p className={css.primerName}><span className={css.code}>{skill.code}</span> {skill.name}</p>
        <Rules skill={skill} />
        <FullLesson skill={skill} />
      </li>)}
    </ol>
    {later.length > 0 && <p className={css.primerLater}>Later days add {andList(later.map(({ code, name }) => `${code} ${inSentence(name)}`))}.</p>}
  </section>;
}

/**
 * What the day taught, at its end: each skill you met today, whether your moves on it were right, and its rule, then
 * what's still to come. The peak-end moment ties the work back to the exam before the exam questions.
 */
/** `lookFor`: the skills' plain lines are clues to look for (beside open exam questions), not rules, and say so. */
/** A skill's score in words: how many were right, and whether the hinted ones were right or still missed (a bare "1 with a
 *  hint" didn't say). `hinted` counts every hinted one; `hintedMissed` those of them missed. */
const scoreWords = ({ right, total, hinted = 0, hintedMissed = 0 }: DayScore) => {
  const helped = hinted - hintedMissed;
  return `${right} of ${total} right${helped ? `, ${helped} of them with a hint` : ""}${hintedMissed ? `, ${hintedMissed} missed even with a hint` : ""}`;
};
export type DayScore = { right: number; total: number; hinted?: number; hintedMissed?: number };
export function DayRecap({ met, skills, lookFor }: { met: ReadonlyMap<string, DayScore>; skills: readonly ExamSkill[]; lookFor?: boolean }) {
  const later = skills.filter(({ code }) => !met.has(code));
  return <section className={css.recap} aria-labelledby="day-recap-title">
    <h3 id="day-recap-title">What today taught</h3>
    <ul>
      {skills.filter(({ code }) => met.has(code)).map((skill) => {
        const score = met.get(skill.code)!;
        const { right, total } = score;
        return <li key={skill.code}>
          {/* The code, the name (whole, wrapping in its own space), then the score and the lesson. */}
          <p className={`${css.primerName} ${css.recapRow}`}><span className={css.code} title={`Exam skill ${skill.code}: ${skill.name}`}>{skill.code}</span><span className={css.recapName}>{skill.name}</span>
            <span className={css.recapScore} data-all={right === total || undefined}>
              {/* The strip (beside open exam questions) shows the short form; the words stay for screen readers. */}
              <span className={css.scoreLong}>{scoreWords(score)}</span><span className={css.scoreShort} aria-hidden="true">{right}/{total}</span></span><FullLesson skill={skill} /></p>
          <Rules skill={skill} lookFor={lookFor} />
        </li>;
      })}
    </ul>
    {later.length > 0 && <p className={css.primerLater}>Still to come on later days: {andList(later.map(({ code, name }) => `${code} ${inSentence(name)}`))}.</p>}
  </section>;
}

/** A skill's rules in the mission's plain words (falling back to the lesson's rule). */
function Rules({ skill, lookFor }: { skill: ExamSkill; lookFor?: boolean }) {
  const lines = skill.plain?.length ? skill.plain : skill.rule ? [skill.rule] : [];
  if (!lines.length) return null;
  const list = <ul className={css.rules}>{lines.map((line) => <li key={line}>{line}</li>)}</ul>;
  return lookFor ? <div className={css.lookFor}><p className={css.lookForLabel}>Look for:</p>{list}</div> : list;
}

/** The full lesson: hover or focus previews its key rule in place, click opens it in a new tab. */
function FullLesson({ skill }: { skill: ExamSkill }) {
  if (!skill.lesson) return null;
  const label = <>Full lesson<ArrowUpRight size={13} aria-hidden="true" /></>;
  return skill.track && skill.lessonObjective
    ? <LessonPeekLink track={skill.track} objective={skill.lessonObjective} href={skill.lesson} className={css.lesson}>{label}</LessonPeekLink>
    : <a className={css.lesson} href={skill.lesson} target="_blank" rel="noreferrer">{label}</a>;
}
