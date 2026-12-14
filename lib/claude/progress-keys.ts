import { readProgressItem } from "../progress-storage";
import { decemberBlueprint, decemberVersion } from "./december-blueprints";
import { blueprint } from "./blueprints";
import type { Track } from "./blueprints";

export function progressKey(track: Track) {
  return `certcity.practice.${track.code}.${blueprint}`;
}

export function readinessKey(track: Track) {
  return `certcity.practice.${track.code}.readiness.v1`;
}

// The world only needs the pinned guide before a learner opens the planner.
export function savedGuideVersion(track: Track) {
  try {
    const version = JSON.parse(readProgressItem(readinessKey(track)) ?? "null")?.version;
    if (version === "july-2026") return "july-2026" as const;
    if (version === decemberVersion && decemberBlueprint(track)) return decemberVersion;
  } catch { /* An unreadable record has no pinned version. */ }
}
