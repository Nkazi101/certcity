"use client";

// Answering in the room, for missions where the answer is a place (a guard post on a floor plan, a station on a
// pipeline, a compartment on a shelf): each place is a marker pinned to its real object in the 3D room, and the same
// places are a row in the box for keyboards, screen readers and phones. Picking a place only selects it; the box then
// says what that place does and asks for a confirm, so nobody clicks around until something works. The room is the
// control here because the lesson is where a thing happens (research/mission-map.md, "a place").
import { fingerprint } from "../../lib/activity-drafts";
import { useActivityDraft, useDeskId } from "../use-activity-draft";
import { localDate } from "../../lib/shifts/engine";
import { ArrowRight, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CSSProperties } from "react";
import { holdPlace, roomLayer, useRoomLabelsInView } from "./room-held";
import { Glossed } from "./work-layouts";
import css from "./work-layouts.module.css";

export type RoomPlace = {
  key: string;
  /** What choosing it does, in plain words ("Check the approval"). This is what the marker says. */
  label: string;
  /** The real name for it, shown once it is selected ("the approval check"). */
  term?: string;
  /** Where it is, in the room's words ("at the job ledger"). */
  where?: string;
  /** What choosing it does. */
  detail: string;
  /** The point in the room it is pinned to. Leave out for an answer that is not a place ("Let it through"). */
  at?: readonly [number, number, number];
  side?: "up" | "down";
  lift?: number;
};

function usePendingChoice(choices: readonly { key: string; label: string }[], name?: string) {
  const id = useDeskId();
  return useActivityDraft<string | null>("pending-" + id, null, key => choices.some(c => c.key === key),
    fingerprint([localDate(), name, choices.map(({ key, label }) => [key, label])]));
}

export function RoomAnswers({ places, flag, onPick, confirm = "Choose this" }: {
  places: readonly RoomPlace[];
  /** A marker that is information, not a choice ("Comes in here"). */
  flag?: { label: string; at: readonly [number, number, number] };
  onPick: (key: string) => void;
  /** The confirm button's words for the selected place. */
  confirm?: string | ((place: RoomPlace) => string);
}) {
  const [selected, setSelected] = usePendingChoice(places);
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  useEffect(() => { setLayer(roomLayer()); }, []);
  useRoomLabelsInView();
  const chosen = places.find(({ key }) => key === selected) ?? null;
  const pick = (key: string) => setSelected(selected === key ? null : key);
  // The answer that isn't a place (letting it go ahead) leads, then the places under "or stop it": two groups, not six equals.
  const lead = places.filter(({ at }) => !at), spots = places.filter(({ at }) => at);
  const button = ({ key, label, where, at }: RoomPlace) => <button key={key} type="button" aria-pressed={selected === key} aria-label={where ? `${label}, ${where}` : label} onClick={() => pick(key)}>
    {at && <MapPin size={14} aria-hidden="true" />}{label}
  </button>;
  return <div className={css.roomAnswers} data-room-answers>
    <div className={css.placeRow} role="group" aria-label="Your answer">
      {lead.map(button)}
      {lead.length > 0 && spots.length > 0 && <span className={css.orStop}>or stop it:</span>}
      {spots.map(button)}
    </div>
    {/* The confirm appears only once something is selected: what it does, its real name, and one button. */}
    {chosen && <div className={css.confirm} aria-live="polite">
      <p><strong>{chosen.label}</strong>{(chosen.term || chosen.where) && <> ({[chosen.term, chosen.where].filter(Boolean).join(", ")})</>}. <Glossed text={chosen.detail} /></p>
      <button type="button" className="button button-primary" onClick={() => {
        setSelected(null);
        holdPlace(chosen.at ? { name: chosen.label, at: chosen.at, side: chosen.side, lift: chosen.lift } : null); onPick(chosen.key); }}>{typeof confirm === "function" ? confirm(chosen) : confirm}<ArrowRight size={16} aria-hidden="true" /></button>
    </div>}
    {layer && createPortal(<>
      {flag && <div className={css.place} data-world-at={flag.at.join(",")} data-flag data-room-label style={{ "--lift": "28px" } as CSSProperties}><span className={css.flagMarker}>{flag.label}</span></div>}
      {places.filter(({ at }) => at).map(({ key, label, at, side = "up", lift = 34 }) => <div key={key} className={css.place} data-world-at={at!.join(",")} data-room-label
        data-open={selected === key || undefined} data-side={side} style={{ "--lift": `${lift}px` } as CSSProperties}>
        <button type="button" className={css.placeMarker} aria-pressed={selected === key} onClick={() => pick(key)}>{label}</button>
      </div>)}
    </>, layer)}
  </div>;
}

export type RoomChoice = {
  key: string;
  /** The answer, said as an answer to the question ("No. The repair server refuses it"). */
  label: string;
  /** Why someone would choose it, in one short line. */
  detail?: string;
  /** Where in the room it would act. Leave out for an answer that isn't a place ("Yes, do it"). */
  place?: { name: string; at: readonly [number, number, number]; side?: "up" | "down"; lift?: number };
};

/**
 * Direct answers with their places marked in the room (2026-11-28: five generic safeguards, shown once as pills and again
 * as markers, asked the learner to pick from a list nobody had taught them). The answers are about this request and live
 * in the box; one click answers. The room only shows where: a label on each place an answer would act, lit while that
 * answer is under the pointer or focused, and a flag where the request comes in. The labels are not controls.
 * Answers that act at the same place (same `place.name`) share one label, lit while any of them is; when every answer
 * acts at one place, that label stays lit (it says where; there is nothing to compare). Once an answer is picked its
 * place's label stays lit while the result is read (room-held.tsx), so "Watch the tray" points at a labelled place.
 */
export function RoomChoices({ choices, flag, onPick, name }: {
  choices: readonly RoomChoice[];
  flag?: { label: string; at: readonly [number, number, number] };
  onPick: (key: string) => void;
  /** The question, for the group's accessible name. */
  name: string;
}) {
  // Lit holds a place name, not an answer, so two answers at one place light the same label.
  const [pending, setPending] = usePendingChoice(choices, name);
  const chosen = choices.find(choice => choice.key === pending);
  const confirm = useRef<HTMLButtonElement>(null);
  const source = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (pending) confirm.current?.focus(); }, [pending]);
  const [lit, setLit] = useState<string | null>(null);
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  useEffect(() => { setLayer(roomLayer()); }, []);
  useRoomLabelsInView();
  // One label per place, pinned where the first answer at that place puts it.
  const labels = choices.flatMap(({ place }) => place ? [place] : []).filter((place, at, all) => all.findIndex(({ name }) => name === place.name) === at);
  const one = labels.length === 1 && choices.every(({ place }) => place);
  return <>
    <div className={css.movesCompact} role="group" aria-label={name} data-room-answers>
      {choices.map(({ key, label, detail, place }) => <button key={key} type="button" aria-pressed={chosen?.key === key} onClick={event => {
        source.current = event.currentTarget;
        setPending(chosen?.key === key ? null : key);
      }}
        onPointerEnter={() => setLit(place?.name ?? null)} onPointerLeave={() => setLit(null)} onFocus={() => setLit(place?.name ?? null)} onBlur={() => setLit(null)}>
        <strong>{label}</strong>{detail && <span><Glossed text={detail} inert /></span>}
        {place && <small className={css.choicePlace}><MapPin size={12} aria-hidden="true" />{place.name}</small>}
        {chosen?.key === key && <span className={css.picked}>✓ Selected</span>}
      </button>)}
      {chosen && <div className={css.answerConfirm}>
        <span>{chosen.label}</span>
        <button className="button button-text" type="button" onClick={() => { setPending(null); source.current?.focus(); }}>Undo</button>
        <button className="button button-primary" type="button" ref={confirm} onClick={() => {
          setPending(null); holdPlace(chosen.place ?? null); onPick(chosen.key);
        }}>Confirm</button>
      </div>}
    </div>
    {layer && createPortal(<>
      {flag && <div className={css.place} data-world-at={flag.at.join(",")} data-flag data-room-label style={{ "--lift": "28px" } as CSSProperties}><span className={css.flagMarker}>{flag.label}</span></div>}
      {labels.map((place) => <div key={place.name} className={css.place} data-world-at={place.at.join(",")} data-label data-room-label
        data-open={one || lit === place.name || undefined} data-side={place.side ?? "up"} style={{ "--lift": `${place.lift ?? 34}px` } as CSSProperties}>
        <span className={css.placeName}><MapPin size={13} aria-hidden="true" />{place.name}</span>
      </div>)}
    </>, layer)}
  </>;
}
