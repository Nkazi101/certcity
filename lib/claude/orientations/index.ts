// Orientation by mission id: shown first in the room briefing and at the top of every station.
import { orientations as batcha } from "./batch-a";
import { orientations as batchb } from "./batch-b";
import { orientations as batchc } from "./batch-c";
import { orientations as batchd } from "./batch-d";
import { orientations as batche } from "./batch-e";
import { orientations as batchf } from "./batch-f";
import type { Orientation } from "./types";

export type { Orientation } from "./types";

const all: Readonly<Record<string, Orientation>> = {
  ...batcha, ...batchb, ...batchc, ...batchd, ...batche, ...batchf,
};

export function orientationFor(missionId: string): Orientation | undefined {
  return Object.hasOwn(all, missionId) ? all[missionId] : undefined;
}
