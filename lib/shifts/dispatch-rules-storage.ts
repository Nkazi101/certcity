// The assistant's rules and the days it worked on them, saved through progress storage under a shift key so they follow a
// signed-in account. `attempts` is a collection merged by id (see lib/progress-merge.ts); `rules` is the latest version.
import { clearDraft } from "../activity-drafts";
import { readProgressItem, writeProgressItem } from "../progress-storage";
import { parseRules } from "./dispatch-rules";
import type { DispatchRules } from "./dispatch-rules";

export const dispatchRulesKey = "certcity.shift.v1.dispatch-rules";

export type DayTally = { served: number; correct: number; staffMinutes: number; spendCents: number; falseNotFound: number };
export type DayRun = DayTally & {
  id: string;
  day: "normal" | "peak";
  date: string;
  passed: boolean;
  /** The lookup the learner replaced, on the same customers. */
  baseline: DayTally;
};
export type DispatchRulesState = { version: 1; rules: DispatchRules; attempts: DayRun[] };

export const emptyRulesState = (): DispatchRulesState => ({ version: 1, rules: {}, attempts: [] });

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const tally = (value: Record<string, unknown>): DayTally => ({
  served: Number(value.served) || 0, correct: Number(value.correct) || 0, staffMinutes: Number(value.staffMinutes) || 0,
  spendCents: Number(value.spendCents) || 0, falseNotFound: Number(value.falseNotFound) || 0,
});

export function parseRulesState(value: unknown): DispatchRulesState | null {
  if (!isRecord(value) || value.version !== 1) return null;
  const rules = parseRules(value.rules);
  const attempts = (Array.isArray(value.attempts) ? value.attempts : []).filter(isRecord)
    .filter((run) => typeof run.id === "string" && (run.day === "normal" || run.day === "peak") && typeof run.date === "string")
    .map((run): DayRun => ({ ...tally(run), id: run.id as string, day: run.day as DayRun["day"], date: run.date as string, passed: run.passed === true,
      baseline: tally(isRecord(run.baseline) ? run.baseline : {}) }))
    .sort((left, right) => left.date.localeCompare(right.date) || left.id.localeCompare(right.id));
  return { version: 1, rules, attempts };
}

export function readRulesState(): DispatchRulesState {
  if (typeof window === "undefined") return emptyRulesState();
  try {
    const stored = readProgressItem(dispatchRulesKey);
    return (stored && parseRulesState(JSON.parse(stored))) || emptyRulesState();
  } catch {
    return emptyRulesState();
  }
}

export function saveRulesState(state: DispatchRulesState) {
  try {
    const stored = writeProgressItem(dispatchRulesKey, JSON.stringify(state));
    if (stored && state.attempts.at(-1)?.day === "normal") {
      clearDraft("setup-" + "dispatch");
      clearDraft("page-" + "dispatch");
    }
    return stored;
  } catch {
    return false;
  }
}

/** The latest peak-day run that met every goal, if any. */
export const passedPeak = (state: DispatchRulesState | null) => state?.attempts.filter(({ day, passed }) => day === "peak" && passed).at(-1) ?? null;
