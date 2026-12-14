"use client";

// How a building mission tells you what you're doing, at the two moments you need it (research notes in
// docs/missions/mechanics.md, "Briefing and on-screen guide"):
//   · The briefing comes before the work: the stage's person talks with you in a few short beats you move on yourself
//     (why it matters, what's going wrong, what you'll handle), in the city's own conversation dialog. Conversational,
//     learner-paced, and the names of the parts before the task: supportive information.
//   · The guide card stays pinned above the work while you do it: the stage's goal in one sentence, and the steps, naming
//     the parts on screen. Procedural information, where and when it's used. Its Briefing button replays the conversation,
//     so nothing said there is ever out of reach.
import { CornerRightDown, MessagesSquare } from "lucide-react";
import type { ReactNode } from "react";
import { BriefingScope } from "./briefing-scope";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { heardBriefings, markBriefingHeard } from "../../lib/missions/briefed";
import type { BriefingStage } from "../../lib/missions/briefed";
import type { AnyPack, StageGuide } from "../../lib/missions/kit";
import { MissionOrientation } from "../academy/mission-orientation";
import { ConversationAction, ConversationFrame } from "../city-conversation";
import { GlossaryScope, Glossed } from "../glossary/peek";
import bar from "./briefing.module.css";

export type StageKey = BriefingStage;

const speakerOf = (pack: AnyPack, stage: StageKey) => stage === "hand" ? pack.people.brief : stage === "setup" ? pack.people.setup : pack.people.bigDay;

/**
 * Whether a stage's briefing is showing. It opens by itself the first time you ever reach a stage you haven't finished
 * (`auto`, and not heard before), so it's the first thing you meet on arriving; when the entry bar asks for it; and from
 * the guide card's Briefing button (`show`).
 */
export function useBriefing(stage: StageKey | null, auto: boolean) {
  const scope = useContext(BriefingScope);
  const [open, setOpen] = useState(false);
  const shown = useRef(new Set<StageKey>());
  const replay = !!scope?.replay;
  useEffect(() => {
    if (!stage) return;
    if (replay) { scope?.onReplayed(); setOpen(true); return; }
    if (!auto || shown.current.has(stage) || (scope && heardBriefings(scope.packId).has(stage))) return;
    shown.current.add(stage);
    setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, auto, replay]);
  return { open, show: useCallback(() => setOpen(true), []), hide: useCallback(() => setOpen(false), []) };
}

/**
 * The stage's briefing conversation. Its last reply starts the work (`onStart`) unless the work has already started
 * (`started`), when it simply returns you to it. Closing it any other way returns you to the room without starting.
 */
export function MissionBriefing({ pack, stage, started, onStart, onClose }: {
  pack: AnyPack;
  stage: StageKey;
  started: boolean;
  onStart: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const finishing = useRef(false);
  const [beat, setBeat] = useState(0);
  const [history, setHistory] = useState(false);
  const guide = pack.guide?.[stage];
  useEffect(() => { if (guide) markBriefingHeard(pack.id, stage); }, [guide, pack.id, stage]);
  if (!guide) return null;
  const person = speakerOf(pack, stage);
  const last = beat >= guide.talk.length - 1;
  const { line, reply } = guide.talk[Math.min(beat, guide.talk.length - 1)];
  const finish = () => { finishing.current = true; dialog.current?.close(); };
  // In a portal, so the desk's own theme (its button and text colours) doesn't restyle the city's conversation dialog.
  return createPortal(<GlossaryScope track={pack.track}>
    <ConversationFrame dialog={dialog} title={`Briefing · ${guide.name}`} name={person.name} role={person.role}
      portrait={person.portrait} speaking={line} step={beat}
      onClose={() => { const start = finishing.current && !started; finishing.current = false; onClose(); if (start) onStart(); }}>
      <p className="briefing-step">Stage {stage === "hand" ? 1 : stage === "setup" ? 2 : 3} of 3 · {started ? "Welcome back" : "Briefing"}</p>
      {history && <ol className="conversation-history">
        {guide.talk.slice(0, beat).map((entry, i) => <li key={i}><strong>{person.name}</strong>
          <p>{entry.line}</p><p><strong>You</strong> · {entry.reply}</p></li>)}
      </ol>}
      <p className="conversation-line" role="status" tabIndex={-1}><Glossed text={line} /></p>
      {stage === "hand" && <details className="mission-context"><summary>About this case</summary>
        <MissionOrientation missionId={pack.missionId} compact /></details>}
      <div className="conversation-actions">
        <ConversationAction primary onClick={finish}>{started ? "Back to the work" : last ? reply : "Start the task"}</ConversationAction>
        {!last && <button className="button button-outline" type="button" onClick={() => { setHistory(false); setBeat(beat + 1); }}>{reply}</button>}
        {beat > 0 && <button type="button" className="button button-text" aria-expanded={history} onClick={() => setHistory(!history)}>{history ? "Hide history" : "Conversation history"}</button>}
      </div>
      <p className={bar.beats} aria-label={`Part ${beat + 1} of ${guide.talk.length}`}>
        {guide.talk.map((_, index) => <span key={index} data-on={index <= beat || undefined} />)}
      </p>
    </ConversationFrame>
  </GlossaryScope>, document.body);
}

/**
 * The guide card pinned above the work: the stage's goal in one sentence, its steps one tap away, and the Briefing
 * button. The steps start folded on every visit: the briefing has just walked through them, and the decision should be
 * on screen before any more reading (the ~25-word budget in research/design-direction.md §1b; "bench must beat a
 * practice question"). `expanded` is kept for callers and only reopens the steps if a desk asks for it later.
 */
export function StageGuideCard({ guide, onBriefing }: { guide: StageGuide | undefined; onBriefing: () => void; expanded?: boolean }) {
  const [open, setOpen] = useState(false);
  if (!guide) return null;
  return <section className={bar.card} aria-label="What to do here" data-open={open || undefined}>
    <div className={bar.goal}>
      <p><strong>Your job</strong> <Glossed text={guide.goal} /></p>
      <button type="button" className={bar.replay} onClick={onBriefing}><MessagesSquare size={14} aria-hidden="true" /> Briefing</button>
    </div>
    <button type="button" className={bar.toggle} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide the steps" : "Show the steps"}</button>
    {open && <ol className={bar.steps}>{guide.steps.map((step) => <li key={step}><Glossed text={step} /></li>)}</ol>}
  </section>;
}

/** The question in front of you, right above the choices that answer it ("Where does Ahmed's turn go next?"). */
export function ActionPrompt({ children }: { children: ReactNode }) {
  return <p className={bar.prompt}><CornerRightDown size={15} aria-hidden="true" />{children}</p>;
}
