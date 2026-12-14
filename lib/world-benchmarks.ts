import { portfolioEvidence, readPortfolio } from "./claude/pathway";
import { tracks } from "./claude/blueprints";
import type { TrackId } from "./claude/blueprints";
import { cityEvidenceFor, readReadiness } from "./claude/readiness";
import { benchmarkEvidence } from "./claude/benchmark";
import { readProgress } from "./claude/progress";
import { decemberBlueprint, decemberVersion } from "./claude/december-blueprints";
import type { ExamVersion } from "./claude/december-blueprints";

/** Reads only from storage through the existing readiness/progress readers. Safe to call often; it never writes. */
export function readBenchmarks(now = Date.now(), legacy: ReadonlySet<string> = new Set()): TrackId[] {
  const met: TrackId[] = [];
  const records = readPortfolio();
  for (const track of tracks) {
    try {
      const readiness = readReadiness(track);
      if (!readiness) continue;
      const attempts = readProgress(track)?.attempts ?? [];
      const versions: ExamVersion[] = decemberBlueprint(track) ? [decemberVersion, "july-2026"] : ["july-2026"];
      const { applied, covered } = portfolioEvidence(track, records, legacy);
      if (versions.some((version) => benchmarkEvidence(track, version, readiness, attempts, now, { city: cityEvidenceFor(track, version, applied, covered) }).met)) met.push(track.id);
    } catch {
      // A malformed save simply leaves the skyline unlit.
    }
  }
  return met;
}
