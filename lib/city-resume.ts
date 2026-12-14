import { migrateLocalDraft, readDraft, saveDraft } from "./activity-drafts";
import type { Mission } from "./claude/missions";

export function rememberMission(mission: Mission) {
  saveDraft("resume", { mission: mission.id, opened: Date.now() });
}

export function lastMission() {
  migrateLocalDraft("certcity.resume.v1.", "resume", "", mission => ({ mission, opened: 0 }));
  return readDraft<{ mission: string }>("resume", item => typeof item.mission === "string")?.mission ?? null;
}
