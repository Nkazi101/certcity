import { fingerprint, clearDraft, migrateLocalDraft, readDraft, saveDraft } from "../../lib/activity-drafts";
import type { ShiftPlan } from "../../lib/shifts/engine";
import { localDate } from "../../lib/shifts/engine";

type Move = { edits?: import("../../lib/missions/case-work").Edits; route: string; hinted: boolean; ticket?: number; work?: unknown };
type Checkpoint = { date: string; moves: Move[]; tickets: string[]; signature?: string; seed?: number };

export function readCheckpoint(packId: string) {
  const activity = "hand-" + packId;
  migrateLocalDraft("certcity.hand-draft.v1.", activity, "." + packId, JSON.parse);
  return readDraft<Checkpoint>(activity, saved => saved.date === localDate() && Array.isArray(saved.tickets)
    && (saved.seed === undefined || Number.isSafeInteger(saved.seed))
    && Array.isArray(saved.moves) && saved.moves.length <= 500
    && saved.moves.every(m => m && typeof m.route === "string" && typeof m.hinted === "boolean"));
}

// Packs give each generated item a fresh display serial, even for the
// same seeded shift. Bind the draft to ticket order and decision content.
function signature<I>(plan: ShiftPlan<string, I>) {
  return fingerprint(plan.tickets.map(({ id, concept, kind, items }) => [id, concept, kind, items.length]));
}

export function samePlan<I>(draft: Checkpoint, plan: ShiftPlan<string, I>) {
  return JSON.stringify(tickets(plan)) === JSON.stringify(draft.tickets) &&
    (draft.signature === undefined || draft.signature === signature(plan));
}

export function tickets<I>(plan: ShiftPlan<string, I>) {
  return plan.tickets.map(t => t.id);
}

export function checkpoint<I>(packId: string, plan: ShiftPlan<string, I>, moves: Move[], seed?: number, started = false) {
  const activity = "hand-" + packId;
  return started || moves.length ? saveDraft(activity, { date: localDate(), tickets: tickets(plan), signature: signature(plan), moves, seed }) : clearDraft(activity);
}
