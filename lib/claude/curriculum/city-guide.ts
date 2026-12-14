import type { TrackId } from "../blueprints";
import { associateStudy } from "./associate";
import { developerStudy } from "./developer";
import { professionalStudy } from "./professional";
import type { GuideActivity } from "./types";

import { guideObjectives } from "./city-placements";
export { guideMissionId, guideCityHref } from "./city-placements";

const activities: Partial<Record<TrackId, readonly GuideActivity[]>> = {
  "associate-foundations": associateStudy,
  "developer-foundations": developerStudy,
  "architect-professional": professionalStudy,
};

export function missionGuideCases(track: TrackId, mission: string) {
  const objectives = new Set(guideObjectives(track, mission));
  return activities[track]?.filter(([id]) => objectives.has(id)) ?? [];
}
