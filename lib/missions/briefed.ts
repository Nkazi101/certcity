// Which of a building mission's stage briefings the learner has heard, saved with their progress (so it follows a
// signed-in account, and `seen` merges across devices like other collections). A briefing opens by itself only the first
// time you reach its stage; after that the building's entry bar and the guide card replay it on request.
import { readProgressItem, writeProgressItem } from "../progress-storage";

export type BriefingStage = "hand" | "setup" | "bigDay";

export const briefingKey = (packId: string) => `certcity.shift.v1.${packId}-briefing`;

export function heardBriefings(packId: string): ReadonlySet<BriefingStage> {
  if (typeof window === "undefined") return new Set();
  try {
    const stored = JSON.parse(readProgressItem(briefingKey(packId)) ?? "null") as { seen?: unknown } | null;
    const seen = Array.isArray(stored?.seen) ? stored.seen : [];
    return new Set(seen.filter((stage): stage is BriefingStage => stage === "hand" || stage === "setup" || stage === "bigDay"));
  } catch {
    return new Set();
  }
}

export function markBriefingHeard(packId: string, stage: BriefingStage) {
  const seen = heardBriefings(packId);
  if (seen.has(stage)) return;
  try {
    writeProgressItem(briefingKey(packId), JSON.stringify({ version: 1, seen: [...seen, stage] }));
  } catch {
    // Not saved: the briefing may open by itself once more next time.
  }
}

/** The stage a learner is at, from where the mission stands (a day by hand, the setup, the big day); null once held. */
export function stageNow([day, setup, held]: readonly [boolean, boolean, boolean]): BriefingStage | null {
  return !day ? "hand" : !setup ? "setup" : !held ? "bigDay" : null;
}
