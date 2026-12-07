"use client";

import { BookOpen } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { TrackId } from "../../lib/claude/blueprints";
import { lessonHref } from "../../lib/claude/lessons/paths";
import { lessonPreviews, termLessons } from "../../lib/glossary/claude-lessons";
import { defineTerm, glossText } from "../../lib/glossary";
import type { FoundTerm } from "../../lib/glossary";
import styles from "./peek.module.css";

/** The definition card's styles, for other peeks that want the same card (exam skills). */
export const peekStyles = styles;

/**
 * Definitions where the work happens. Hover (mouse), focus (keyboard) or tap (touch) a dotted term to see what it means
 * without leaving the case. The card stays while the pointer moves onto it, closes with Escape or a tap elsewhere, and
 * links the lesson for the learner's track when there is one (WCAG 1.4.13: dismissible, hoverable, persistent).
 */

type GlossaryScope = { track?: TrackId; provider: string; current?: string; skip?: ReadonlySet<string> };
const GlossaryContext = createContext<GlossaryScope>({ provider: "anthropic" });

/** `current` is the lesson being read, if any, so definitions there don't link back to the same page. `skip`: glossary
 *  entry ids this screen uses in another sense, left unmarked (see glossText). An inner scope keeps an outer one's. */
export function GlossaryScope({ track, provider = "anthropic", current, skip, children }: { track?: TrackId; provider?: string; current?: string; skip?: readonly string[]; children: ReactNode }) {
  const outer = useContext(GlossaryContext).skip;
  const skipKey = skip?.join(" ") ?? "";
  const value = useMemo(() => ({ track, provider, current, skip: skipKey ? new Set(skipKey.split(" ")) : outer }), [track, provider, current, skipKey, outer]);
  return <GlossaryContext.Provider value={value}>{children}</GlossaryContext.Provider>;
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, Math.max(low, high)));

type Box = { left: number; top: number; right: number; bottom: number };
const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left))
  * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
const controls = "button, a[href], input, select, textarea, summary, [role=button], [role=radio], [role=tab]";

/**
 * Where the card goes. It never covers the term that opened it, and it keeps off the control the term sits in (an
 * answer button) and off other controls nearby (the next answer, the action button under a line of text): under the
 * term, else under or above its control, else (inside a group marked `data-peek-clear`, a list of answers) under or
 * above the whole group or beside it, else beside the control. The first spot that fits the window and covers no control
 * wins; if every spot covers something, the one that covers least. Null when no spot fits the window.
 */
function spotFor(trigger: HTMLElement, card: HTMLElement): readonly [number, number] | null {
  const term = trigger.getBoundingClientRect();
  const holder = trigger.parentElement?.closest<HTMLElement>(controls);
  const own = holder ? holder.getBoundingClientRect() : term;
  const group = trigger.closest<HTMLElement>("[data-peek-clear]")?.getBoundingClientRect();
  const width = card.offsetWidth, height = card.offsetHeight, gap = 6, edge = 8;
  const right = window.innerWidth - edge, bottom = window.innerHeight - edge;
  const across = clamp(term.left + term.width / 2 - width / 2, edge, right - width);
  const down = clamp(term.top - gap, edge, bottom - height);
  const spots: readonly (readonly [number, number])[] = [
    [across, term.bottom + gap], [across, own.bottom + gap], [across, own.top - height - gap],
    ...(group ? [[across, group.bottom + gap], [across, group.top - height - gap], [group.right + gap, down], [group.left - width - gap, down]] as const : []),
    [own.right + gap, down], [own.left - width - gap, down],
  ];
  // Other controls on screen (a modal dialog's own, when the term is in one). Dotted terms in running text don't count.
  const scope = trigger.closest("dialog[open]") ?? document;
  const others = Array.from(scope.querySelectorAll<HTMLElement>(controls))
    .filter((element) => !element.contains(trigger) && !card.contains(element) && !element.classList.contains(styles.term))
    .map((element) => element.getBoundingClientRect()).filter(({ width: w, height: h }) => w > 0 && h > 0);
  let best: { at: readonly [number, number]; cost: number } | null = null;
  for (const at of spots) {
    const [left, top] = at;
    const box = { left, top, right: left + width, bottom: top + height };
    if (left < edge || top < edge || box.right > right || box.bottom > bottom || overlap(box, term) > 0) continue;
    const cost = (holder ? overlap(box, own) * 2 : 0) + others.reduce((sum, other) => sum + overlap(box, other), 0);
    if (cost === 0) return at;
    if (!best || cost < best.cost) best = { at, cost };
  }
  return best?.at ?? null;
}

const supportsPopover = () => typeof HTMLElement !== "undefined" && "showPopover" in HTMLElement.prototype;

/** Hover, focus or tap to open a card beside its trigger; shared by terms, lesson links and exam skills. */
export function usePeek() {
  const trigger = useRef<HTMLElement | null>(null);
  const card = useRef<HTMLSpanElement | null>(null);
  const [open, setOpen] = useState(false);
  const pinned = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const place = useCallback(() => {
    const anchor = trigger.current?.getBoundingClientRect();
    const element = card.current;
    if (!anchor || !element) return;
    const width = Math.min(320, window.innerWidth - 16);
    element.style.width = `${width}px`;
    const left = Math.min(Math.max(8, anchor.left + anchor.width / 2 - width / 2), window.innerWidth - width - 8);
    const height = element.offsetHeight;
    const below = window.innerHeight - anchor.bottom;
    const top = below >= height + 12 || anchor.top < height + 12 ? anchor.bottom + 6 : anchor.top - height - 6;
    const spot = trigger.current ? spotFor(trigger.current, element) : null;
    element.style.left = `${spot?.[0] ?? left}px`;
    element.style.top = `${spot?.[1] ?? Math.max(8, top)}px`;
  }, []);

  const show = useCallback(() => {
    window.clearTimeout(timer.current);
    const element = card.current;
    if (!element) return;
    if (supportsPopover()) {
      if (!element.matches(":popover-open")) element.showPopover();
    } else element.dataset.open = "";
    place();
    setOpen(true);
  }, [place]);

  const hide = useCallback(() => {
    window.clearTimeout(timer.current);
    pinned.current = false;
    const element = card.current;
    if (element) {
      if (supportsPopover()) {
        if (element.matches(":popover-open")) element.hidePopover();
      } else delete element.dataset.open;
    }
    setOpen(false);
  }, []);

  const later = useCallback((action: () => void, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(action, ms);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      event.preventDefault();
      hide();
      trigger.current?.focus();
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !card.current?.contains(target)) hide();
    };
    const onMove = () => place();
    // A card opened by hover closes once the mouse is on neither the term nor the card, even when a leave event never
    // came (the page changed under a still pointer, a fast move, the pointer left the window). A click-pinned card and a
    // keyboard-focused term keep it open.
    let stale: number | undefined;
    const keep = () => pinned.current || !!trigger.current?.matches(":focus-visible") || !!card.current?.matches(":focus-within");
    const away = () => {
      if (stale === undefined && !keep()) stale = window.setTimeout(() => { stale = undefined; if (!keep()) hide(); }, 200);
    };
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const target = event.target as Node;
      if (trigger.current?.contains(target) || card.current?.contains(target)) {
        window.clearTimeout(stale);
        stale = undefined;
      } else away();
    };
    const onOut = (event: MouseEvent) => { if (!event.relatedTarget) away(); };
    // Capture so Escape closes the card before a surrounding dialog sees it.
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointermove", onPointer, true);
    document.addEventListener("mouseout", onOut);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      window.clearTimeout(stale);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointermove", onPointer, true);
      document.removeEventListener("mouseout", onOut);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open, hide, place]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const triggerProps = {
    onPointerEnter: (event: React.PointerEvent) => { if (event.pointerType === "mouse") later(show, 120); },
    onPointerLeave: (event: React.PointerEvent) => { if (event.pointerType === "mouse" && !pinned.current) later(hide, 160); },
    onFocus: () => show(),
    onBlur: (event: React.FocusEvent) => {
      if (!pinned.current && !card.current?.contains(event.relatedTarget as Node | null)) later(hide, 80);
    },
  };
  const cardProps = {
    onPointerEnter: () => window.clearTimeout(timer.current),
    onPointerLeave: (event: React.PointerEvent) => { if (event.pointerType === "mouse" && !pinned.current) later(hide, 160); },
    onBlur: (event: React.FocusEvent) => {
      if (!pinned.current && !trigger.current?.contains(event.relatedTarget as Node | null)
        && !card.current?.contains(event.relatedTarget as Node | null)) later(hide, 80);
    },
  };
  return { trigger, card, open, show, hide, pinned, triggerProps, cardProps };
}

function LessonLine({ id }: { id: string }) {
  const { track, current } = useContext(GlossaryContext);
  const objective = track ? termLessons[id]?.[track] : undefined;
  if (!track || !objective || objective === current) return null;
  const preview = lessonPreviews[track]?.[objective];
  return <a className={styles.lesson} href={lessonHref({ id: track }, objective)} target="_blank" rel="noreferrer">
    <BookOpen size={13} aria-hidden="true" />Lesson {objective}{preview ? ` · ${preview[0]}` : ""}
  </a>;
}

/**
 * One defined term: a quiet dotted underline that opens a short definition card. `inert` is for terms inside a button
 * (a move, a kind of job): the term is a span that opens on hover, the card has no links, and clicks on the card don't
 * reach the button, so reading a definition never makes the move. In a group of such buttons marked `data-peek-clear`, the
 * card keeps off the other buttons (spotFor).
 */
export function Term({ found, children, inert = false }: { found: FoundTerm; children?: ReactNode; inert?: boolean }) {
  const id = useId();
  const peek = usePeek();
  if (inert) return <>
    <span ref={(element) => { peek.trigger.current = element; }} className={styles.term} data-inert=""
      onPointerEnter={peek.triggerProps.onPointerEnter} onPointerLeave={peek.triggerProps.onPointerLeave}>{children ?? found.text}</span>
    <span ref={(element) => { peek.card.current = element; }} id={id} role="tooltip" className={styles.card} popover="manual"
      {...peek.cardProps} onClick={(event) => event.stopPropagation()} onPointerDown={(event) => event.stopPropagation()}>
      {found.note && <span className={styles.kicker}>{found.note}</span>}
      <strong className={styles.title}>{found.term}</strong>
      <span className={styles.plain}>{found.plain}</span>
      {found.example && <span className={styles.example}>{found.example}</span>}
    </span>
  </>;
  return <>
    <button ref={(element) => { peek.trigger.current = element; }} type="button" className={styles.term}
      aria-expanded={peek.open} aria-controls={id} {...peek.triggerProps}
      onClick={() => {
        if (peek.open && peek.pinned.current) peek.hide();
        else { peek.pinned.current = true; peek.show(); }
      }}>
      {children ?? found.text}
    </button>
    <span ref={(element) => { peek.card.current = element; }} id={id} role="note" className={styles.card}
      popover="manual" {...peek.cardProps}>
      {found.note && <span className={styles.kicker}>{found.note}</span>}
      <strong className={styles.title}>{found.term}</strong>
      <span className={styles.plain}>{found.plain}</span>
      {found.example && <span className={styles.example}>{found.example}</span>}
      <LessonLine id={found.id} />
    </span>
  </>;
}

const leading = /[(\[“‘"'«]+$/u;
const trailing = /^(?:['’]s\b|[.,;:!?)\]”’"'»…%])+/u;

/**
 * Plain text with its defined terms marked. Each term is marked on its first appearance in the block. Inside a button
 * or link, pass `inert` (a button can't sit inside another): its terms open on hover instead.
 */
export function Glossed({ text, track, inert = false }: { text: string | undefined | null; track?: TrackId; inert?: boolean }) {
  const scope = useContext(GlossaryContext);
  const segments = useMemo(() => text ? glossText(text, scope.provider, new Set(), scope.skip) : [], [text, scope.provider, scope.skip]);
  if (!text) return null;
  // A term is a button (laid out as an inline block), so a line could break between it and the punctuation touching it
  // ("chatbot" then "." alone on the next line): each term is glued to the punctuation on either side.
  const parts = [...segments];
  const nodes: ReactNode[] = [];
  parts.forEach((segment, index) => {
    if (typeof segment === "string") return void nodes.push(segment);
    const previous = nodes.at(-1);
    const before = typeof previous === "string" ? previous.match(leading)?.[0] ?? "" : "";
    if (before) nodes[nodes.length - 1] = (previous as string).slice(0, -before.length);
    const next = parts[index + 1];
    const after = typeof next === "string" ? next.match(trailing)?.[0] ?? "" : "";
    if (after) parts[index + 1] = (next as string).slice(after.length);
    const term = <Term key={index} found={segment} inert={inert} />;
    nodes.push(before || after ? <span key={index} className={styles.glue}>{before}{term}{after}</span> : term);
  });
  const marked = <>{nodes}</>;
  // A one-off track lets a single block link lessons without wrapping its whole screen in a scope.
  return track && track !== scope.track ? <GlossaryScope track={track} provider={scope.provider}>{marked}</GlossaryScope> : marked;
}

/** A single term labelled on purpose, such as a field name on a parcel; plain text when the glossary doesn't know it. */
export function TermLabel({ text }: { text: string }) {
  const { provider } = useContext(GlossaryContext);
  const found = useMemo(() => defineTerm(text, provider), [text, provider]);
  return found ? <Term found={found} /> : <>{text}</>;
}

/**
 * A link to a lesson that previews the lesson's key rule on hover or focus, so a learner can often get what they need
 * at a glance and stay in the case. Clicking opens the full lesson in a new tab.
 */
export function LessonPeekLink({ track, objective, href, className, children }: {
  track: TrackId; objective: string; href: string; className?: string; children: ReactNode;
}) {
  const id = useId();
  const peek = usePeek();
  const touch = useRef(false);
  const preview = lessonPreviews[track]?.[objective];
  if (!preview) return <a className={className} href={href} target="_blank" rel="noreferrer">{children}</a>;
  return <>
    <a ref={(element) => { peek.trigger.current = element; }} className={className} href={href} target="_blank" rel="noreferrer"
      aria-describedby={peek.open ? id : undefined} {...peek.triggerProps}
      onPointerDown={(event) => { touch.current = event.pointerType !== "mouse"; }}
      onClick={(event) => {
        // Touch has no hover: the first tap shows the key rule (often enough), the card's link opens the lesson.
        if (touch.current && !peek.open) { event.preventDefault(); peek.pinned.current = true; peek.show(); }
      }}>{children}</a>
    <span ref={(element) => { peek.card.current = element; }} id={id} role="tooltip" className={styles.card}
      popover="manual" {...peek.cardProps}>
      <span className={styles.kicker}>Lesson {objective} · key rule</span>
      <strong className={styles.title}>{preview[0]}</strong>
      <span className={styles.plain}>{preview[1].replace(/`([^`]+)`/g, "$1")}</span>
      <a className={styles.lesson} href={href} target="_blank" rel="noreferrer">Open the lesson</a>
    </span>
  </>;
}
