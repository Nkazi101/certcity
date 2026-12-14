// A building mission's saved rules and the days Claude worked on them, under a shift key so they follow a signed-in account
// (lib/progress-storage.ts). `attempts` merges by id across devices (lib/progress-merge.ts); `rules` is the latest version.
import { clearDraft } from "../activity-drafts";
import { readProgressItem, writeProgressItem } from "../progress-storage";
import { parsePackRules } from "./kit";
import type { AnyPack, DayResult, Rules } from "./kit";

export const missionRulesKey = (pack: Pick<AnyPack, "id">) => `certcity.shift.v1.${pack.id}-rules`;

export type MissionTally = { served: number; correct: number; staffMinutes: number; spendCents: number; stake: number };
export type MissionRun = MissionTally & {
  id: string;
  day: "normal" | "big";
  date: string;
  passed: boolean;
  /** The system the learner replaced, on the same people. */
  baseline: MissionTally;
};
export type MissionRulesState = { version: 1; rules: Rules; attempts: MissionRun[] };

export const emptyMissionState = (): MissionRulesState => ({ version: 1, rules: {}, attempts: [] });

export const tallyOf = (result: DayResult): MissionTally => ({
  served: result.served, correct: result.correct, staffMinutes: result.staffMinutes, spendCents: result.spendCents, stake: result.stake,
});

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const tally = (value: Record<string, unknown>): MissionTally => ({
  served: Number(value.served) || 0, correct: Number(value.correct) || 0, staffMinutes: Number(value.staffMinutes) || 0,
  spendCents: Number(value.spendCents) || 0, stake: Number(value.stake) || 0,
});

function parseAttempts(value: unknown) {
  if (!isRecord(value) || value.version !== 1) return null;
  const attempts = (Array.isArray(value.attempts) ? value.attempts : []).filter(isRecord)
    .filter((run) => typeof run.id === "string" && (run.day === "normal" || run.day === "big") && typeof run.date === "string")
    .map((run): MissionRun => ({ ...tally(run), id: run.id as string, day: run.day as MissionRun["day"], date: run.date as string,
      passed: run.passed === true, baseline: tally(isRecord(run.baseline) ? run.baseline : {}) }))
    .sort((left, right) => left.date.localeCompare(right.date) || left.id.localeCompare(right.id));
  return attempts;
}

// City counters need the saved outcome only. Validating rules requires the full simulator.
export function readHeldDay(pack: Pick<AnyPack, "id">) {
  try {
    const raw = readProgressItem(missionRulesKey(pack));
    return raw ? parseAttempts(JSON.parse(raw))?.filter(run => run.day === "big" && run.passed).at(-1) : undefined;
  } catch { return undefined; }
}

export function parseMissionState(pack: AnyPack, value: unknown): MissionRulesState | null {
  const attempts = parseAttempts(value);
  if (!attempts || !isRecord(value)) return null;
  return { version: 1, rules: parsePackRules(pack, value.rules), attempts };
}

export function readMissionState(pack: AnyPack): MissionRulesState {
  if (typeof window === "undefined") return emptyMissionState();
  try {
    const stored = readProgressItem(missionRulesKey(pack));
    return (stored && parseMissionState(pack, JSON.parse(stored))) || emptyMissionState();
  } catch {
    return emptyMissionState();
  }
}

export function saveMissionState(pack: AnyPack, state: MissionRulesState) {
  try {
    const stored = writeProgressItem(missionRulesKey(pack), JSON.stringify(state));
    if (stored && state.attempts.at(-1)?.day === "normal") {
      clearDraft("setup-" + pack.id);
      clearDraft("page-" + pack.id);
    }
    return stored;
  } catch {
    return false;
  }
}

/** The latest big day the rules held, if any. */
export const heldDay = (state: MissionRulesState | null) => state?.attempts.filter(({ day, passed }) => day === "big" && passed).at(-1) ?? null;
