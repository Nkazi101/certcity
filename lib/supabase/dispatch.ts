import { FunctionsHttpError } from "@supabase/supabase-js";
import type { DispatchPolicy } from "../shift";
import type { DispatchRules } from "../shifts/dispatch-rules";
import { getSupabase } from "./client";

type Attempt = { id: string; revision: number };
export type DispatchCommand = { attempt: Attempt; id: string; policy: DispatchPolicy };

export async function openDispatchAttempt() {
  const client = getSupabase();
  if (!client) throw new Error("Cloud saves are unavailable.");
  const { data, error } = await client.functions.invoke<Attempt>("dispatch", { body: { action: "start" } });
  if (error || !data) throw new Error("Could not connect to your saved shift. Try again.");
  return data;
}

export async function saveDispatchRun(command: DispatchCommand) {
  const client = getSupabase();
  if (!client) return { error: "Cloud saves are unavailable.", conflict: false };
  const { error } = await client.functions.invoke("dispatch", {
    body: {
      action: "commit",
      attemptId: command.attempt.id,
      revision: command.attempt.revision,
      commandId: command.id,
      policy: command.policy,
    },
  });
  if (!error) return { error: null, conflict: false };
  if (error instanceof FunctionsHttpError) {
    const response: Response = error.context;
    const message = await response.json().catch(() => null);
    if (typeof message?.error === "string") return { error: message.error, conflict: response.status === 409 };
  }
  return { error: "Could not save your shift. Try again.", conflict: false };
}

/**
 * Records a peak day on the learner's account. The server replays the rules itself (supabase/functions/_shared/
 * dispatch-rules.ts) and, when they hold the day, accepts it as the City Dispatch outcome that opens the scored check.
 */
export async function savePeakRun(rules: Required<DispatchRules>) {
  const client = getSupabase();
  if (!client) return { passed: false, error: "Cloud saves are unavailable." };
  for (let tries = 0; tries < 2; tries += 1) {
    const attempt = await openDispatchAttempt().catch(() => null);
    if (!attempt) return { passed: false, error: "Could not connect to your saved shift. Try again." };
    const { data, error } = await client.functions.invoke<{ passed: boolean }>("dispatch", {
      body: { action: "peak", attemptId: attempt.id, revision: attempt.revision, commandId: crypto.randomUUID(), rules },
    });
    if (!error && data) return { passed: data.passed, error: null };
    // Another tab saved in between: reopen the attempt at its new revision and try once more.
    if (error instanceof FunctionsHttpError && error.context.status === 409) continue;
    return { passed: false, error: "Could not save your peak day to your account. Try again." };
  }
  return { passed: false, error: "Could not save your peak day to your account. Try again." };
}
