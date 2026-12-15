"use client";

import { useCallback } from "react";
import type { ReactNode } from "react";
import {
  closings, conceptNotes, consequence, depotWorkload, dispatchContent, openings, parcelFields, reactions, replacedRoute, routes,
} from "../lib/shifts/dispatch";
import type { Concept, Lookup, Route } from "../lib/shifts/dispatch";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { ShiftPanel } from "./shift-panel";
import type { ShiftDesk } from "./shift-panel";
import styles from "./shift-panel.module.css";

const dispatchDesk: ShiftDesk<Concept, Lookup, Route> = {
  id: "dispatch",
  track: "architect-foundations",
  content: dispatchContent,
  building: "City Dispatch",
  routes,
  routesLabel: "Send this result",
  itemsLabel: "Lookup results",
  people: {
    brief: { name: "Nia Brooks", role: "Support lead", portrait: "nia" },
    summary: { name: "Jo Rivera", role: "Operations lead", portrait: "jo" },
    why: () => ({ name: "Arun Mehta", role: "Integration engineer", portrait: "arun" }),
  },
  itemKey: (lookup) => lookup.callId + lookup.attempt,
  itemLabel: (lookup, ticket) => `Tool result ${lookup.callId}${ticket.kind === "pair" ? "" : ` for ${lookup.orderId}`}`,
  renderItem: (lookup, ticket) => <>
    <span className={styles.parcelId}>{ticket.kind === "pair" ? `tool_use_id ${lookup.callId}` : `Order ${lookup.orderId} · ${lookup.outcome}`}</span>
    <dl>
      {ticket.kind === "pair" && <div><dt>Response</dt><dd>{lookup.outcome}</dd></div>}
      {parcelFields(lookup).map(([field, value]) => <div key={field}><dt>{field}</dt><dd>{value}</dd></div>)}
      <div><dt>Still unknown</dt><dd>{{ found: "Changes since this lookup", empty: "Orders outside this search", denied: "Order details", timeout: "Whether a match exists", invalid: "Results for a valid request", ambiguous: "Which order the customer means" }[lookup.outcome]}</dd></div></dl>
  </>,
  fieldTerms: (items, ticket) => items.flatMap((lookup) => parcelFields(lookup).map(([field]) => field)).concat(ticket.kind === "pair" ? ["tool_use_id"] : []),
  renderTicket: (ticket) => <p className={styles.orders}>{ticket.items.map(({ orderId }) => <code key={orderId}>{orderId}</code>)}</p>,
  reveal: { label: (ticket) => ticket.kind === "pair" ? "Run both lookups" : "Run the lookup", busy: "Looking up…" },
  consequence(lookup, route) {
    const result = consequence(lookup, route);
    // What the depot shows: a status sent (✓ out), a case handed to support with context (→ out), a false "no order
    // found" (✕ to the bench, and the real parcel tagged in the corner), details given to someone who isn't the account
    // holder (a lock at the counter), anything else owed a call ("!" to the bench). A retry lights the lookup terminal.
    const scene = result.correct ? route === "handoff" ? "handed-off" as const : "served" as const
      : result.falseNotFound ? "told-not-found" as const : route === "status" && lookup.outcome === "denied" ? "exposed" as const : "callback" as const;
    const flash = route === "retry" ? { station: "lookup", mark: "retry" as const } : scene === "exposed" ? { station: "support", mark: "alert" as const } : undefined;
    return { correct: result.correct, text: result.text, cost: result.callbackMinutes, counts: { falseNotFound: Number(result.falseNotFound) }, follow: result.follow, scene, flash };
  },
  // The lookup the learner is replacing answered every result that wasn't a plain hit with "no order found"
  // (the same single fallback as the original lookup mission's baseline in lib/shift.ts).
  baseline(lookup) {
    const result = consequence(lookup, replacedRoute(lookup));
    return { correct: result.correct, text: result.text, cost: result.callbackMinutes, counts: { falseNotFound: Number(result.falseNotFound) } };
  },
  pair: {
    help: "The results came back in a different order from the calls. Pick a result, then the call it answers.",
    slots: (ticket) => ticket.items.map(({ orderId, callId }) => ({ id: orderId, title: `Where is ${orderId}?`, detail: `tool_use · id ${callId}` })),
    slotOf: (lookup) => lookup.orderId,
    outcome: (ticket, wrong) => wrong ? `${ticket.customer.split(" ")[0]} was told ${wrong.orderId}'s status for the other order.` : "Both statuses reached the right order.",
  },
  reactions,
  copy: {
    opening(state, number, introduces) {
      const last = completedShifts(state).at(-1);
      if (!last) return openings.first;
      const base = last.callbackMinutes ? openings.callbacks(number, last.callbackMinutes) : openings.clean(number);
      return [base, ...introduces.map((concept) => openings.unlock[concept])].filter(Boolean).join(" ");
    },
    done: "That's today's mission done. The next customers arrive tomorrow.",
    howto: "Run each customer's lookup, read the parcel's label, then drag it to a chute or tap the chute.",
    retrying: "Retrying while there's still time…",
    person: "Customer",
    meter: (minutes) => minutes ? `${minutes} min of callbacks` : "No callbacks",
    cost: (outcome) => `${outcome.cost} min callback added${outcome.counts?.falseNotFound ? " · a false “not found”" : ""}`,
    summary: (record) => [
      ["Customers sent the right way", `${record.correct}/${record.served}`],
      ["False “no order found”", String(record.counts?.falseNotFound ?? 0)],
      ["Callbacks owed", `${record.callbackMinutes} min`],
      ...(record.baseline ? [["The old lookup, same customers", `${record.baseline.minutes} min of callbacks · ${record.baseline.counts.falseNotFound ?? 0} false “no order found”`] as const] : []),
    ],
    closing: (record) => record.callbackMinutes ? closings.some(record.callbackMinutes) : closings.clean,
    back: "Back to the depot",
  },
};

export function DispatchShift({ onClose, onWorkload, onScene, note, tabs, intro, footer, onRecorded }: {
  tabs?: ReactNode;
  intro?: ReactNode;
  footer?: (bridge: ReactNode | null) => ReactNode;
  onRecorded?: (state: ShiftState<Concept>) => void;
  onClose: () => void;
  onWorkload: (hours: number | null) => void;
  /** Drives the 3D depot: the customer line, the callback bench and each routing outcome. */
  onScene: (scene: RoomReaction | null) => void;
  /** An extra line under Nia's brief, e.g. about the learner's saved lookup design. */
  note?: string | null;
}) {
  // The depot's trays and wall queue follow the open work: tickets left plus callbacks owed.
  const onProgress = useCallback((left: number | null, callbacks: number) => onWorkload(left === null ? null : depotWorkload(left, callbacks)), [onWorkload]);
  return <ShiftPanel desk={dispatchDesk} note={note} onClose={onClose} onScene={onScene} onProgress={onProgress} tabs={tabs} intro={intro} footer={footer} onRecorded={onRecorded} />;
}

export { conceptNotes };
export type { Concept };
