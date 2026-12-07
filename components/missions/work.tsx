"use client";

// The work step every desk shares (research/design-direction.md §4 and §1b). One thing on the table at a time: what's
// waiting, the item in front of you as one card, the question, the moves, what happened, and a readout pinned at the
// bottom. No card inside a card, no uppercase labels, nothing repeated, and the decision reachable without scrolling.
// Each desk passes its own words and data; the anatomy and the look stay the same everywhere.
import { Check, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Glossed, TermLabel } from "../glossary/peek";
import { IllustratedPortrait } from "../illustrated-portrait";
import work from "./work.module.css";

export type QueueItem = { key: string; name: string; kind?: string; done?: boolean };

/** What's waiting. The current one is marked, finished ones stay visible (ticked) so progress shows. */
export function WorkQueue({ label, items, current, onPick }: {
  label: string;
  items: readonly QueueItem[];
  current: number | null;
  onPick: (index: number) => void;
}) {
  const left = items.filter(({ done }) => !done).length;
  return <nav className={work.queue} aria-label={label}>
    <p className={work.queueCount}><strong>{items.length - left} of {items.length}</strong> done</p>
    <ol>
      {items.map(({ key, name, kind, done }, index) => <li key={key}>
        <button type="button" disabled={done} aria-current={current === index ? "true" : undefined} onClick={() => onPick(index)}
          aria-label={`${name}${kind ? `, ${kind}` : ""}${done ? ", done" : ""}`}>
          {done ? <Check size={13} aria-hidden="true" /> : <span className={work.queueNumber}>{index + 1}</span>}
          <span>{name}</span>
        </button>
      </li>)}
    </ol>
  </nav>;
}

export type Paper = { title: string; text: string };

/** The item in front of you: what it is and whose, what it says, its details, and the papers that apply to it. */
export function WorkCard({ kind, who, quote, lines = [], papers = [], children }: {
  kind: string;
  who?: string;
  quote?: string;
  lines?: readonly (readonly [string, string])[];
  papers?: readonly Paper[];
  children?: ReactNode;
}) {
  // A detail that only repeats the quote says nothing new.
  const details = lines.filter(([, value]) => value !== quote);
  return <article className={work.card}>
    <p className={work.cardKind}>{kind}{who && <> · <strong>{who}</strong></>}</p>
    {quote && <p className={work.quote}>“{quote}”</p>}
    {details.length > 0 && <dl className={work.details}>
      {details.map(([field, value]) => <div key={field}><dt><TermLabel text={field} /></dt><dd><Glossed text={value} /></dd></div>)}
    </dl>}
    {children}
    {/* The papers that apply (limits, policies, timings) are reference: named, one tap away, not read before every move. */}
    {papers.length > 0 && <details className={work.papers}>
      <summary>{papers.map(({ title }) => title).join(" · ")}</summary>
      <dl>{papers.map(({ title, text }) => <div key={title}><dt>{title}</dt><dd><Glossed text={text} /></dd></div>)}</dl>
    </details>}
  </article>;
}

/**
 * Who brought this to you, and what they need, in their words. The work starts with a person (research/design-direction.md
 * §1b, "faces, not figures"): it's the focal point of the step, ahead of the paperwork.
 */
export function WorkSpeaker({ name, role, portrait, line, speaking }: { name: string; role?: string; portrait?: string; line: string; speaking?: string }) {
  return <div className={work.speaker}>
    <IllustratedPortrait className={work.speakerPortrait} id={portrait} name={name} speaking={speaking ?? line} />
    <div>
      <p className={work.speakerName}>{name}{role && <small> · {role}</small>}</p>
      <p className={work.speakerLine}><Glossed text={line} /></p>
    </div>
  </div>;
}

export type Choice = { key: string; label: string; detail?: string; tag?: string };
export type ChoiceGroup = { name: string; meaning: string; term?: string; choices: readonly Choice[] };

/**
 * The question, then the moves that answer it. With `groups`, the moves sit under what kind of thing you'd do (cut, file,
 * look up, trace): a few kinds to choose between first, then a few moves in each (Hick's law), always in the same places.
 */
export function WorkChoices({ prompt, label, choices = [], groups, onPick }: {
  prompt: string;
  label: string;
  choices?: readonly Choice[];
  groups?: readonly ChoiceGroup[];
  onPick: (key: string) => void;
}) {
  const button = ({ key, label: name, detail, tag }: Choice) => <button key={key} type="button" className={work.choice} onClick={() => onPick(key)}>
    {tag && <small>{tag}</small>}
    <strong>{name}</strong>
    {/* Inert: a term inside the move's button opens on hover, since a button can't sit inside another. */}
    {detail && <span><Glossed text={detail} inert /></span>}
  </button>;
  return <section className={work.decide} aria-label={label}>
    <h3 className={work.prompt}><Glossed text={prompt} /></h3>
    {groups
      ? <div className={work.groups}>{groups.map(({ name, meaning, choices: moves }) => <div key={name} className={work.group} role="group" aria-label={name}>
        <p className={work.groupName}><strong>{name}</strong> {meaning}</p>
        {moves.map(button)}
      </div>)}</div>
      : <div className={work.choices}>{choices.map(button)}</div>}
  </section>;
}

/** What your last move did. Plain words either way; a miss says why, in the person's voice, without a joke. */
export function WorkOutcome({ correct, text, why }: { correct: boolean; text: string; why?: { who: string; note: string } }) {
  return <p className={work.outcome} data-correct={correct} role="status">
    {correct ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}
    <span><Glossed text={text} />{why && <span className={work.why}>{why.who}: <Glossed text={why.note} /></span>}</span>
  </p>;
}

export type Reading = { label: string; value: string; of?: string; bad?: boolean; hint?: string };

/** The day's numbers, pinned to the bottom of the workspace so the effect of each move is always in view. */
export function WorkReadout({ readings }: { readings: readonly Reading[] }) {
  return <dl className={work.readout}>
    {readings.map(({ label, value, of, bad }) => <div key={label} data-bad={bad || undefined}>
      <dt>{label}</dt><dd>{value}{of && <small> / {of}</small>}</dd>
    </div>)}
  </dl>;
}

/**
 * The scrolling work area and its pinned readout, on the quiet work surface. When `step` changes (a move was made), the
 * area goes back to the top, so what happened and who's next are what you see, not the previous item's moves.
 */
export function WorkSurface({ children, readout, step }: { children: ReactNode; readout?: ReactNode; step?: string | number }) {
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (step === undefined) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroll.current?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [step]);
  return <div className={work.surface}>
    <div className={work.scroll} ref={scroll}>{children}</div>
    {readout}
  </div>;
}
