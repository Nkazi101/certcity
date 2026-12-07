// Where a building mission stands, read from what's saved (so it survives a reload and follows a signed-in account):
// a day worked by hand that counted, the setup written, the big day held.
import { completedShifts } from "../shifts/engine";
import { readShiftState } from "../shifts/storage";
import { rulesComplete } from "./kit";
import type { AnyPack } from "./kit";
import { heldDay, readMissionState } from "./storage";

export type MissionStages = readonly [day: boolean, setup: boolean, held: boolean];

export function missionStagesOf(pack: AnyPack): MissionStages {
  const state = readMissionState(pack);
  const held = !!heldDay(state);
  const setup = held || rulesComplete(pack, state.rules) || state.attempts.some(({ day }) => day === "normal");
  const day = setup || completedShifts(readShiftState(pack.id)).length > 0;
  return [day, setup, held];
}
