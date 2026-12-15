"use client";

// Answering in the room, for missions where the answer is a place (a guard post on a floor plan, a station on a
// pipeline, a compartment on a shelf): each place is a marker pinned to its real object in the 3D room, and the same
// places are a row in the box for keyboards, screen readers and phones. Picking a place only selects it; the box then
// says what that place does and asks for a confirm, so nobody clicks around until something works. The room is the
// control here because the lesson is where a thing happens (research/mission-map.md, "a place").
import type { Slip } from "../../lib/missions/packs/proof-stream";
import { useDeskWork } from "../use-desk-work";
import { useCaseControls, WorkRequirement, workMarks } from "./case-controls";
import { readyFor } from "../../lib/missions/case-work";
import { fingerprint, readDraft } from "../../lib/activity-drafts";
import { useActivityDraft, useDeskId } from "../use-activity-draft";
import { localDate } from "../../lib/shifts/engine";
import { ArrowRight, BookOpen, Check, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CSSProperties, ReactNode } from "react";
import { holdPlace, inspectRecord, roomLayer, useRoomLabelsInView } from "./room-held";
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

function usePendingChoice(choices: readonly { key: string; label: string }[], name?: string, original?: readonly { key: string; label: string }[]) {
  const id = useDeskId();
  const work = useCaseControls();
  const labels = (original ?? choices).map(({ key, label }) => [key, label]);
  const valid = (key: string | null) => choices.some(c => c.key === key);
  return useActivityDraft<string | null>("pending-" + id, null, valid,
    fingerprint([localDate(), work?.identity, name, labels]), true,
    () => readDraft("pending-" + id, valid, fingerprint([localDate(), name, labels])));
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

// The verb describes the commit, independently of the selected destination.
// Keeping drafts keyed by the original labels preserves work on another device.
const actions: Record<string, string> = {
  "market-bulletin": "Route strip", "reference-project": "Apply change", "notice-pilot": "Route notice",
  "activity-kit": "Route piece", "billing-audit": "Finish check", "applicant-protection": "Route form",
  "enrollment-table": "Route reply", "permit-intake": "Apply decision", "proof-stream": "Process slice",
  "night-freight": "Route shipment", "catalog-forms": "Apply handoff", "night-watch": "Apply guard",
  "release-yard": "Apply release decision", "supplier-ledger": "Route invoice", "central-library": "Route turn",
  printworks: "Apply rule", "room-booking": "Route booking", "archive-search": "Direct search",
  "migration-review": "Apply change", "repair-counter": "Set access", "market-close": "Route entry",
  "permit-hearing": "Record decision", "archive-index": "Apply search plan", "eval-glassware": "Record verdict",
  "market-scales": "Place item", "tenant-keys": "Apply access decision", "control-audit": "Record decision",
  "handover-binder": "Log action", "stadium-breakers": "Apply fallback", "arena-engine": "Run step",
  "theatre-seats": "Log decision", "plaza-race": "Apply change", "fleet-console": "Apply control",
};

export function RoomChoices({ choices, flag, onPick, name, selection, alternate, submit, inspect, original, preview }: {
  /** Multi-step activities save the choice alongside the physical work. */
  selection?: { value: string | null; change: (key: string | null) => void };
  submit?: string | ((key: string) => string);
  preview?: (key: string) => ReactNode;
  inspect?: () => void;
  original?: readonly RoomChoice[];
  choices: readonly RoomChoice[];
  alternate?: boolean;
  flag?: { label: string; at: readonly [number, number, number] };
  onPick: (key: string) => void;
  /** The question, for the group's accessible name. */
  name: string;
}) {
  // Lit holds a place name, not an answer, so two answers at one place light the same label.
  const desk = useDeskId();
  const [local, setLocal] = usePendingChoice(choices, name, original);
  const pending = selection ? selection.value : local;
  const setPending = selection ? selection.change : setLocal;
  const work = useCaseControls();
  const chosen = choices.find(choice => choice.key === pending);
  useDeskWork(work && (!alternate || chosen) ? {
    desk: work.id, status: chosen ? "routed" : "editing", marks: workMarks(work),
    at: chosen?.place?.at ?? flag?.at, lane: chosen ? choices.indexOf(chosen) : undefined,
  } : undefined);
  const confirm = useRef<HTMLButtonElement>(null);
  const source = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (pending && alternate && confirm.current) {
      const fold = confirm.current.closest("details");
      if (fold) fold.open = true;
    }
    if (pending && chosen) confirm.current?.scrollIntoView({ block: "nearest" });
  }, [pending, alternate, !!chosen]);
  const [lit, setLit] = useState<string | null>(null);
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  useEffect(() => { setLayer(roomLayer()); }, []);
  useRoomLabelsInView();
  // One label per place, pinned where the first answer at that place puts it.
  const labels = choices.flatMap(({ place }) => place ? [place] : []).filter((place, at, all) => all.findIndex(({ name }) => name === place.name) === at);
  const active = lit ?? chosen?.place?.name;
  return <>
    <div className={css.movesCompact} role="group" aria-label={name} data-room-answers={alternate ? undefined : ""} data-alternate={alternate || undefined}>
      {choices.map(({ key, label, detail, place }) => <button key={key} type="button" data-answer aria-pressed={chosen?.key === key} onClick={event => {
        source.current = event.currentTarget;
        setPending(chosen?.key === key ? null : key);
      }}
        onPointerMove={event => {
          // A dismissed dialog can put an answer under a stationary pointer.
          // Only a real hover or keyboard focus previews that destination.
          if (event.pointerType === "mouse" && window.matchMedia("(any-hover: hover)").matches) setLit(place?.name ?? null);
        }}
        onPointerLeave={() => setLit(null)}
        onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setLit(place?.name ?? null); }}
        onBlur={() => setLit(null)}>
        <strong>{chosen?.key === key && <Check size={15} aria-hidden="true" />} {label}</strong>{detail && <span><Glossed text={detail} inert /></span>}
      </button>)}
      {chosen && <div className={css.answerConfirm} data-confirm>
        {preview?.(chosen.key) ?? work?.preview?.(chosen.key)}
        {work?.id === "proof-stream" && <ProofPreview slip={work.item as Slip} route={chosen.key} />}
        <WorkRequirement route={chosen.key} />
        {work?.task?.mode === "signature" && work.edits.signature === chosen.key &&
          <button type="button" className="button button-text" onClick={() => work.save({ ...work.edits, signature: undefined })}>For Inez’s review · Undo</button>}
        <small aria-live="polite">{chosen.place && <>{chosen.place.name} · </>}{chosen.label}</small>
        <button className="button button-text" type="button" onClick={() => { setPending(null); source.current?.focus(); }}>Undo</button>
        <button className="button button-primary" type="button" ref={confirm} disabled={!!work && !readyFor(work.task,work.edits,chosen.key)} data-commit onClick={() => {
          setPending(null); holdPlace(chosen.place ?? null); onPick(chosen.key);
        }}>{typeof submit === "function" ? submit(chosen.key) : submit ?? actions[desk ?? ""] ?? "Apply decision"}</button>
      </div>}
    </div>
    {layer && createPortal(<>
      {flag && !active && <div className={css.place} data-world-at={flag.at.join(",")} data-flag data-room-label style={{ "--lift": "28px" } as CSSProperties}>
        <button type="button" className={css.placeMarker} onClick={inspect ?? inspectRecord}>
          {!inspect && <BookOpen size={15} aria-hidden="true" />}{flag.label}
        </button>
      </div>}
      {labels.map(place => <div key={place.name} className={css.place} data-world-at={place.at.join(",")} data-label data-room-label
        data-open={active === place.name || undefined} data-side={place.side ?? "up"} style={{ "--lift": `${place.lift ?? 34}px` } as CSSProperties}>
        <span className={css.placeName}><MapPin size={13} aria-hidden="true" />{place.name}</span>
      </div>)}
    </>, layer)}
  </>;
}

function ProofPreview({ slip, route }: { slip: Slip; route: string }) {
  if (slip.lane !== "tape") return null;
  const text = (slip.sofar ?? "") + (route === "print" ? slip.words ?? "" : "");
  return <div data-copy>Hana’s preview · {text || "Blank"}
    {route === "hold" && <details><summary>Waiting in the buffer</summary><code>{slip.buffer}{slip.tape}</code></details>}
  </div>;
}
