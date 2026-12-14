// The 3D staging of building missions registered by shape (lib/missions/packs/*: scene.shape). Each builder adds its set
// pieces to the room when the mission's pack is the interior's, and reads its own scene back from RoomReaction under the
// key that equals its shape (a desk for shape "tubes" sends `{ …, tubes: scene }`). A room whose `set` takes only its own
// scene is wrapped in `keyed`, which still hands it the residents and passes its camera and staging hooks on.
import type * as THREE from "three";
import type { ModelKit } from "./model-kit";
import type { RoomReaction } from "./room-reactions";
import type { EditionsScene } from "./editions-room";

export type MissionRoom = {
  set: (state: RoomReaction | null) => void;
  update: (time: number) => void;
  /** The interviewees this room is staging itself right now (e.g. walking in at a set hour), by name or id, so the room's
   *  resident copy of each steps out instead of appearing twice; the other resident stays. null while nobody is staged. */
  staging?: () => string | readonly string[] | null;
  /** Where the latest move is happening (from the table to where it lands), so the camera can follow the work on every
   *  screen size; null while nothing has moved. */
  focus?: () => THREE.Vector3 | null;
  /** How close the camera comes when it follows `focus` (default 1.55). A room whose subject is small on the floor asks for more.
   *  Read each frame, so a getter can change it with the room's state. */
  zoom?: number;
  /** The room moves the two residents itself (they work its set and react to each move), so the interior's generic
   *  working loop leaves them alone. */
  drivesResidents?: boolean;
};
/** The two people who work in the room (mission-interior's residents, the ones you can talk to). */
export type RoomResident = ReturnType<typeof import("./actors").makePerson>;
export type MissionRoomBuilder = (kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents?: readonly RoomResident[]) => MissionRoom;

import type { EngineScene } from "./engine-room";

// The CCAR-F mechanics: each desk sends its scene under the key that equals its shape.
import type { NightScene } from "./night-room";
import type { MapScene } from "./map-room";
import type { CribScene } from "./crib-room";
import type { WallScene } from "./wall-room";
import type { ShelfScene } from "./shelf-room";
import type { LanesScene } from "./lanes-room";
import type { PipelineScene } from "./pipeline-room";

/** What a room built around its own scene returns: `set` takes that scene, and the optional hooks mean what they mean on
 *  MissionRoom. */
type KeyedRoom<T> = Omit<MissionRoom, "set"> & { set: (scene: T | null) => void };

/** For a room whose `set` takes its own scene: read that scene from the reaction under its key. The residents reach the
 *  builder, and its focus, zoom, staging and drivesResidents reach the interior. */
function keyed<T>(key: string, build: (kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents?: readonly RoomResident[]) => KeyedRoom<T>): MissionRoomBuilder {
  return (kit, scene, room, residents) => {
    const built = build(kit, scene, room, residents);
    const forwarded: MissionRoom = { set: (state) => built.set((state?.[key] as T | undefined) ?? null), update: (time) => built.update(time) };
    if (built.focus) forwarded.focus = () => built.focus?.() ?? null;
    if (built.staging) forwarded.staging = () => built.staging?.() ?? null;
    // A getter, so a room whose zoom follows its state is read each frame (a plain number reads the same).
    if (built.zoom !== undefined) Object.defineProperty(forwarded, "zoom", { get: () => built.zoom, enumerable: true });
    if (built.drivesResidents !== undefined) forwarded.drivesResidents = built.drivesResidents;
    return forwarded;
  };
}

export const missionRooms: Readonly<Record<string, () => Promise<MissionRoomBuilder>>> = {
  editions: () => import("./editions-room").then(m => keyed<EditionsScene>("editions", m.buildEditionsRoom)),
  recipe: () => import("./recipe-room").then(m => m.buildRecipeRoom),
  redaction: () => import("./redaction-room").then(m => m.buildRedactionRoom),
  kit: () => import("./kit-room").then(m => m.buildKitRoom),
  scoreboard: () => import("./scoreboard-room").then(m => m.buildScoreboardRoom),
  freshchat: () => import("./freshchat-room").then(m => m.buildFreshchatRoom),
  ticker: () => import("./ticker-room").then(m => m.buildTickerRoom),
  forms: () => import("./forms-room").then(m => m.buildFormsRoom),
  railyard: () => import("./railyard-room").then(m => m.buildRailyardRoom),
  breakers: () => import("./breakers-room").then(m => m.buildBreakersRoom),
  hearing: () => import("./hearing-room").then(m => m.buildHearingRoom),
  catalog: () => import("./catalog-room").then(m => m.buildCatalogRoom),
  binder: () => import("./binder-room").then(m => m.buildBinderRoom),
  glassware: () => import("./glassware-room").then(m => m.buildGlasswareRoom),
  audit: () => import("./audit-room").then(m => m.buildAuditRoom),
  watch: () => import("./watch-room").then(m => m.buildWatchRoom),
  tubes: () => import("./tubes-room").then(m => m.buildTubesRoom),
  keys: () => import("./keys-room").then(m => m.buildKeysRoom),
  freight: () => import("./freight-room").then(m => m.buildFreightRoom),
  scales: () => import("./scales-room").then(m => m.buildScalesRoom),
  engine: () => import("./engine-room").then(m => keyed<EngineScene>("engine", m.buildEngineRoom)),
  console: () => import("./console-room").then(m => m.buildConsoleRoom),
  race: () => import("./race-room").then(m => m.buildRaceRoom),
  seats: () => import("./seats-room").then(m => m.buildSeatsRoom),
  till: () => import("./till-room").then(m => m.buildTillRoom),
  lighttable: () => import("./light-table-room").then(m => m.buildLightTableRoom),
  // Northline's war room: a night on a timeline.
  night: () => import("./night-room").then(m => keyed<NightScene>("night", m.buildNightRoom)),
  // Lucas Branch Library: a ward map on a table, workers walking to the stacks.
  map: () => import("./map-room").then(m => keyed<MapScene>("map", m.buildMapRoom)),
  // Sam's Repair Shop: pegboards on the back wall, a lamp per station, phones on the repair bench.
  crib: () => import("./crib-room").then(m => keyed<CribScene>("crib", m.buildCribRoom)),
  // Central Library's reading room: caption frames, Claude's turn as a token, a crowd on opening day.
  wall: () => import("./wall-room").then(m => keyed<WallScene>("wall", m.buildWallRoom)),
  // The printworks: a second press, the shop's file shelf, lamps where each card loads.
  shelf: () => import("./shelf-room").then(m => keyed<ShelfScene>("shelf", m.buildShelfRoom)),
  // Market Hall's closing: lanes on the floor, Paul's slots, the ledger board over the counter.
  lanes: () => import("./lanes-room").then(m => keyed<LanesScene>("lanes", m.buildLanesRoom)),
  // The community center's bookings: gates on a track, the room calendar, the doors on the day.
  pipeline: () => import("./pipeline-room").then(m => keyed<PipelineScene>("pipeline", m.buildPipelineRoom)),
};
