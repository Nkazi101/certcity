import { isCorrect } from "./certification-progress";
import { missingExpertise, missionCompleted, missionFollowupQuestions, portfolio, unmetMissions } from "./claude/pathway";
import type { PortfolioRecords } from "./claude/pathway";
import type { Mission } from "./claude/missions";
import { tracks } from "./claude/blueprints";
import type { Track, TrackId } from "./claude/blueprints";
import { progressKey, readinessKey } from "./claude/progress-keys";

/**
 * How a place in the 3D city reflects the learner's saved work.
 * - locked: it hosts missions, but none can be entered yet
 * - available: at least one mission can be entered
 * - in-progress: a mission here has a saved draft, interview or study evidence but is not finished
 * - completed: a mission here passed
 * - mastered: completed, plus a passed delayed follow-up or the track's readiness benchmark
 */
export type PlaceProgress = "locked" | "available" | "in-progress" | "completed" | "mastered";

export type WorldProgress = {
  /** Only places that host at least one mission appear here. */
  places: Record<string, PlaceProgress>;
  /** The one place the learner should visit next, if any. */
  next: string | null;
  /** Tracks whose readiness benchmark (timed rehearsal + capstone + transfer) is met. */
  benchmarks: TrackId[];
};

export const emptyWorldProgress: WorldProgress = { places: {}, next: null, benchmarks: [] };

function followupPassed(mission: Mission, records: PortfolioRecords) {
  const followup = records[mission.id]?.followup;
  if (!followup) return false;
  const questions = missionFollowupQuestions(mission, followup.answers);
  return questions.length > 0 && questions.every((question) => isCorrect(question, followup.answers[question.id] ?? []));
}

function started(mission: Mission, records: PortfolioRecords) {
  const record = records[mission.id];
  if (!record) return false;
  return !!(record.draft || record.workDraft || record.caseDraft || record.interviewed?.length ||
    record.debriefSeen || record.lensItems?.length || record.check || record.practiced);
}

const rank: Record<PlaceProgress, number> = { locked: 0, available: 1, "in-progress": 2, completed: 3, mastered: 4 };

/** Storage keys whose change can move a readiness benchmark. */
export function benchmarkKeys() {
  return tracks.flatMap((track: Track) => [readinessKey(track), progressKey(track)]);
}

/** Mission saves also move the benchmark now that city cases count toward ready. */
export function movesBenchmark(key: string) {
  return key.startsWith("certcity.mission.v1.") || key.startsWith("certcity.city.") || key === "simza.city-dispatch.v1";
}

export function deriveWorldProgress(records: PortfolioRecords, legacy: ReadonlySet<string>, options: {
  track?: TrackId | null;
  next?: string | null;
  benchmarks?: readonly TrackId[];
} = {}): WorldProgress {
  const benchmarks = [...(options.benchmarks ?? [])];
  const places: Record<string, PlaceProgress> = {};
  for (const mission of portfolio) {
    let state: PlaceProgress;
    if (missionCompleted(mission, records, legacy)) {
      state = followupPassed(mission, records) || benchmarks.includes(mission.track) ? "mastered" : "completed";
    } else {
      // Nothing is locked any more: a case with unmet suggestions is still open, so its building reads as available.
      state = started(mission, records) ? "in-progress" : "available";
    }
    // When a track is chosen, its locked missions should not grey out a place another track has opened.
    const current = places[mission.place];
    if (!current || rank[state] > rank[current]) places[mission.place] = state;
  }
  if (options.track) {
    // Places that only host other tracks' locked work stay neutral rather than grey.
    const relevant = new Set(portfolio.filter((mission) => mission.track === options.track).map(({ place }) => place));
    for (const [place, state] of Object.entries(places)) {
      if (state === "locked" && !relevant.has(place as Mission["place"])) delete places[place];
    }
  }
  return { places, next: options.next ?? null, benchmarks };
}

/** Stable string so callers can skip identical updates. */
export function worldProgressKey(progress: WorldProgress) {
  return JSON.stringify([Object.entries(progress.places).sort(), progress.next, [...progress.benchmarks].sort()]);
}
