import type { TrackId } from "../claude/blueprints";
import { missionPacks } from "../missions/mission-index";

/** "dispatch", "front-office", or a building mission pack id (lib/missions/packs). */
export type ShiftId = string;

export type ShiftInfo = {
  id: ShiftId;
  track: TrackId;
  /** City place id (lib/world.ts) for the building that hosts the shift; City Dispatch is its own depot view. */
  place: string;
  building: string;
  title: string;
  /** About how long a counted shift takes. */
  minutes: number;
  openHref: `/?shift=${string}`;
};

export const shiftInfo: Readonly<Record<ShiftId, ShiftInfo>> = {
  dispatch: { id: "dispatch", track: "architect-foundations", place: "dispatch", building: "City Dispatch", title: "Support counter mission", minutes: 5, openHref: "/?shift=dispatch" },
  "front-office": { id: "front-office", track: "associate-foundations", place: "school", building: "Maplewood School", title: "Front office mission", minutes: 5, openHref: "/?shift=front-office" },
  // Each building mission's daily part (stage 1, by hand).
  ...Object.fromEntries(missionPacks.map((pack): [string, ShiftInfo] => [pack.id, {
    id: pack.id, track: pack.track, place: pack.place, building: pack.building, title: `${pack.building} mission`, minutes: 5, openHref: `/?shift=${pack.id}`,
  }])),
};

/** Shifts that practice a track's objectives, in the order a "today's work" list should offer them. */
export function shiftsForTrack(trackId: TrackId): ShiftInfo[] {
  return Object.values(shiftInfo).filter(({ track }) => track === trackId);
}
