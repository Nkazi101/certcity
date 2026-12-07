// Sam's Repair Shop as a locksmith's bench for the shared repair lookup (components/keys-desk.tsx drives it through
// RoomReaction.keys). In the middle right stands the key bench: a key cutter whose wheel spins when a key is cut or a
// tool comes off one, and a badge printer whose card rises in the shop colour the lookup will read. Behind it the key
// rack holds each assistant's brass key, one tooth per tool it holds (payroll teeth in red), and a red glowing slot where
// a tool its job needs was taken off. The back wall is the tool catalog: 19 steel drawers, lit amber for what an
// assistant is shown, sliding out green when a tool is used inside a job and red when it's used outside one. At the
// front, the lookup's three shop doors (OKAFOR REPAIR red, EASTSIDE BIKES blue, LUMEN PHONES green) have readers that
// light green or red; a caller walks up from the queue, and the folders handed out stack in each door's tray, glowing red
// when a caller got another shop's record. At the back right, the bulk loader's shutter rolls up for the nightly files;
// a file Claude reads lands on Claude's file desk as slips, red where dates were misread.
// The people work it: Gail at the key bench (to the cutter when a key changes, to the shutter with a file, to the parts
// shelf with a recall letter, to the Eastside door with her own report), Sam by the shop doors (to the door, alarmed,
// when a caller is handed another shop's record). Claude is not a person: its desk is a desk and a screen.
// Static frames go into the room (batched); everything that changes goes into the scene. Kept clear of the workshop's
// own furniture: the long desk (x ±3.05, z −0.05…1.55), the iron bench under the back-wall panels and the shelf at (5.2, −2.55).
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { MissionRoom, RoomResident } from "./mission-rooms";
import type { RoomReaction } from "./room-reactions";
import { Routine } from "./routine";
import type { Stop } from "./routine";
import type { Effect, KeysFocus } from "../missions/tenant-keys";

type Tenant = "okafor-repair" | "eastside-bikes" | "lumen-phones";

/** What the key bench shows (sent by the desk under `keys`). */
export type KeysScene = {
  /** Each assistant's key on the rack: its teeth (tool names), and the job tools missing from it (red slots). */
  keys: readonly { client: string; teeth: readonly string[]; missing?: readonly string[] }[];
  /** Drawers lit in the tool catalog (what an assistant is shown right now); empty leaves them dark. */
  lit: readonly string[];
  /** The latest move; a new `id` plays it. */
  event: { id: number; effect: Effect } | null;
  /** Callers still waiting in line at the doors. */
  waiting: number;
  /** Folders handed out so far: the door (whose record it was) and the caller's own shop (a different shop means it leaked). */
  handed: readonly { door: Tenant; shop: Tenant }[];
  /** The nightly files and letters so far and what read each. */
  files: readonly { name: string; rows: number; via: "freight" | "agent" | "held" | "wrap" | "rejected"; misread: number; letter?: boolean }[];
  /** Where the camera comes in (the thing the item at the bench, or the open setting, is about). */
  focus?: KeysFocus | null;
};

const tenantColor: Record<Tenant, string> = { "okafor-repair": "#c8402b", "eastside-bikes": "#2f6fb0", "lumen-phones": "#3f9a5a" };
const tenantSign: Record<Tenant, string> = { "okafor-repair": "OKAFOR REPAIR", "eastside-bikes": "EASTSIDE BIKES", "lumen-phones": "LUMEN PHONES" };
const doorX: Record<Tenant, number> = { "okafor-repair": 1.0, "eastside-bikes": 2.85, "lumen-phones": 4.7 };
const doorZ = 3.7;
const tenantList = Object.keys(doorX) as Tenant[];
const familyColor: Record<string, string> = { repair: "#b5852f", sla: "#8d7a52", billing: "#4f7fa8", schedule: "#3f9a8a", payroll: "#d23a26", customers: "#8a5aa6", warranty: "#e0b43a" };
const familyOf = (tool: string) => tool.split(".")[0];
const catalogOrder = ["repair.status", "repair.history", "repair.notes.read", "sla.read", "repair.update", "repair.close", "billing.invoice.read",
  "billing.invoice.list", "billing.refund.request", "billing.refund.approve", "schedule.slots.read", "schedule.book", "payroll.view", "payroll.export",
  "customers.search_all", "warranty.read", "warranty.quote", "warranty.draft", "warranty.approve"];
const rackOrder = ["triage", "billing", "scheduling", "renewals"];

const bench = { x: 4.5, z: .35, top: .95 };
const rack = { x: 4.5, z: -.22 };
const cabinet = { x: .35, y: 2.22, z: -3.8 };
const freight = { x: 6.6, z: -5.0 };
const agentDesk = { x: 6.6, z: -1.25 };

/** The room's places, for the camera (never for answers: stage 1 answers live in the box). */
export function keysPoint(name: KeysFocus | "cutter" | `door:${Tenant}`): readonly [number, number, number] {
  if (name.startsWith("door:")) return [doorX[name.slice(5) as Tenant], 1.2, doorZ];
  switch (name) {
    // Aimed below the rack's middle, so the whole rack (all four keys) sits in the strip above a box at the bottom.
    case "rack": return [rack.x, 1.55, rack.z];
    case "cutter": return [bench.x - .72, bench.top + .3, bench.z];
    case "door": return [doorX["eastside-bikes"], 1.2, doorZ];
    // Aimed a little high, so the loader's signs at the back wall clear the top controls.
    case "files": return [freight.x, 1.6, -3.1];
    case "catalog": return [cabinet.x, 2.2, cabinet.z];
    default: return [bench.x, bench.top, bench.z];
  }
}

const v = (x: number, z: number) => new THREE.Vector2(x, z);

export function buildKeysRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []): MissionRoom {
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const steel = kit.material("#9aa4aa");
  const darkSteel = kit.material("#434b51");
  const brassColor = "#c9a33a";
  const brass = new THREE.MeshStandardMaterial({ color: brassColor, metalness: .75, roughness: .32 });
  const glow = (color: string) => new THREE.MeshStandardMaterial({ color: "#2a2f33", emissive: color, emissiveIntensity: 0, roughness: .5 });
  const live = new THREE.Group();
  scene.add(live);
  const box = (parent: THREE.Object3D, size: [number, number, number], material: THREE.Material, at: [number, number, number]) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...at);
    parent.add(mesh);
    return mesh;
  };

  // ---- The key bench: brushed steel top, the key cutter on the left, the badge printer on the right --------------------
  kit.box(room, [bench.x, bench.top, bench.z], [2.5, .08, .86], kit.material("#b9c2c7"), true);
  for (const dx of [-1.15, 1.15]) for (const dz of [-.36, .36]) kit.box(room, [bench.x + dx, bench.top / 2, bench.z + dz], [.08, bench.top, .08], darkSteel);
  kit.box(room, [bench.x, .32, bench.z], [2.2, .05, .7], darkSteel);
  kit.sign(room, "KEY BENCH", [bench.x, .66, bench.z + .45], 1.3, ["#2b3236", "#f1d88a"]);
  const machineX = bench.x - .72;
  kit.box(room, [machineX, bench.top + .16, bench.z], [.74, .24, .5], steel, true);
  kit.box(room, [machineX - .18, bench.top + .42, bench.z - .08], [.26, .3, .26], darkSteel, true);
  kit.box(room, [machineX + .2, bench.top + .33, bench.z + .1], [.22, .1, .2], darkSteel, true);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .04, 24), new THREE.MeshStandardMaterial({ color: "#c7ccd0", metalness: .8, roughness: .25 }));
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(machineX - .18, bench.top + .44, bench.z + .1);
  live.add(wheel);
  box(wheel, [.3, .045, .03], darkSteel, [0, 0, 0]);
  const blank = box(live, [.3, .02, .06], brass, [machineX + .2, bench.top + .4, bench.z + .1]);
  blank.visible = false;
  const spark = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffd36b" }));
  spark.position.set(machineX + .02, bench.top + .42, bench.z + .12);
  spark.visible = false;
  live.add(spark);
  kit.sign(room, "KEY CUTTER", [machineX, bench.top + .02, bench.z + .44], .62, ["#2b3236", "#e9edf0"]);
  const printerX = bench.x + .72;
  kit.box(room, [printerX, bench.top + .18, bench.z], [.6, .3, .44], kit.material("#e3e6e8"), true);
  kit.box(room, [printerX, bench.top + .34, bench.z], [.36, .03, .06], darkSteel);
  kit.sign(room, "BADGE PRINTER", [printerX, bench.top + .02, bench.z + .44], .66, ["#2b3236", "#e9edf0"]);
  const cardMaterial = new THREE.MeshStandardMaterial({ color: "#f3f3f0", roughness: .5 });
  const card = new THREE.Group();
  card.position.set(printerX, bench.top + .2, bench.z);
  live.add(card);
  box(card, [.26, .34, .02], cardMaterial, [0, 0, 0]);
  const cardBand = box(card, [.26, .08, .025], new THREE.MeshStandardMaterial({ color: "#888", roughness: .5 }), [0, .12, 0]);
  const cardStrap = box(card, [.04, .3, .02], cardBand.material as THREE.Material, [0, .31, 0]);
  card.visible = false;

  // ---- The key rack behind the bench: each assistant's brass key, one tooth per tool ----------------------------------
  kit.box(room, [rack.x, 1.95, rack.z], [2.45, 1.22, .06], kit.material("#5a646b"), true);
  for (const dx of [-1.15, 1.15]) kit.box(room, [rack.x + dx, 1.0, rack.z], [.07, 2.0, .07], darkSteel);
  kit.sign(room, "KEY RACK", [rack.x, 2.7, rack.z + .04], 1.0, ["#2b3236", "#f1d88a"]);
  const toothMaterials = Object.fromEntries(Object.entries(familyColor).map(([family, color]) =>
    [family, new THREE.MeshStandardMaterial({ color, roughness: .45, metalness: family === "payroll" ? 0 : .4, emissive: family === "payroll" ? color : "#000", emissiveIntensity: family === "payroll" ? .35 : 0 })])) as Record<string, THREE.Material>;
  // A job tool taken off the key: an empty notch that glows red.
  const missingMaterial = new THREE.MeshStandardMaterial({ color: "#3a1612", emissive: "#ff3b24", emissiveIntensity: .8, roughness: .5 });
  const keyRows = rackOrder.map((client, row) => {
    const y = 2.36 - row * .29;
    kit.sign(room, client.toUpperCase(), [rack.x - .88, y, rack.z + .04], .6, ["#e9edf0", "#2b3236"]);
    kit.cylinder(room, [rack.x - .5, y, rack.z + .06], .04, .06, darkSteel);
    const key = new THREE.Group();
    key.position.set(rack.x - .42, y, rack.z + .07);
    live.add(key);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(.065, .022, 8, 18), brass);
    key.add(bow);
    const blade = box(key, [1, .045, .02], brass, [0, 0, 0]);
    const teeth = catalogOrder.map(() => {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(.05, .07, .022), toothMaterials.repair);
      tooth.visible = false;
      key.add(tooth);
      return tooth;
    });
    return { client, key, blade, teeth, drawn: "", hasMissing: false };
  });

  // ---- The tool catalog on the back wall: 19 drawers, lit for what an assistant is shown, pulled when a tool is used ---
  kit.box(room, [cabinet.x, cabinet.y, cabinet.z - .02], [5.5, 1.5, .14], kit.material("#7d878d"), true);
  kit.sign(room, "THE TOOL CATALOG · 19 TOOLS", [cabinet.x, cabinet.y + .9, cabinet.z + .06], 2.4, ["#2b3236", "#f1d88a"]);
  const drawers = catalogOrder.map((tool, index) => {
    const column = index % 5, row = Math.floor(index / 5);
    const group = new THREE.Group();
    group.position.set(cabinet.x - 2.12 + column * 1.06, cabinet.y + .51 - row * .34, cabinet.z + .1);
    live.add(group);
    const face = new THREE.MeshStandardMaterial({ color: "#c3cace", emissive: "#ffb020", emissiveIntensity: 0, metalness: .35, roughness: .45 });
    box(group, [.98, .29, .06], face, [0, 0, 0]);
    box(group, [.9, .22, .34], darkSteel, [0, 0, -.2]);
    box(group, [.05, .24, .07], toothMaterials[familyOf(tool)] ?? toothMaterials.repair, [-.45, 0, .005]);
    kit.sign(group, tool, [.03, .02, .036], .8, ["#eef1f3", "#1f262b"]);
    return { tool, group, face, out: 0, target: 0, state: "idle" as "idle" | "open" | "harm" | "refused", until: 0, lit: false };
  });

  // ---- The lookup's doors at the front, with readers, trays and the callers' line --------------------------------------
  kit.sign(room, "THE LOOKUP · ONE DOOR PER SHOP", [doorX["eastside-bikes"], 2.86, doorZ], 2.8, ["#2b3236", "#f1d88a"]);
  const folderMaterials = Object.fromEntries(tenantList.map((tenant) => [tenant, {
    own: new THREE.MeshStandardMaterial({ color: tenantColor[tenant], roughness: .7 }),
    leak: new THREE.MeshStandardMaterial({ color: tenantColor[tenant], emissive: "#ff2a10", emissiveIntensity: .9, roughness: .7 }),
  }])) as unknown as Record<Tenant, { own: THREE.Material; leak: THREE.Material }>;
  const doors = tenantList.map((tenant) => {
    const x = doorX[tenant];
    for (const dx of [-.5, .5]) kit.box(room, [x + dx, 1.19, doorZ], [.1, 1.76, .16], darkSteel, true);
    kit.box(room, [x, 2.12, doorZ], [1.12, .16, .2], kit.material(tenantColor[tenant]), true);
    kit.sign(room, tenantSign[tenant], [x, 2.4, doorZ + .02], 1.25, [tenantColor[tenant], "#ffffff"]);
    kit.box(room, [x, 1.12, doorZ - .2], [.92, 1.6, .04], kit.material("#2b3134"));
    kit.box(room, [x + .66, 1.25, doorZ + .02], [.16, .26, .1], darkSteel, true);
    kit.box(room, [x - .8, .78, doorZ + .2], [.38, .06, .3], steel, true);
    kit.box(room, [x - .8, .42, doorZ + .2], [.05, .72, .05], darkSteel);
    const hinge = new THREE.Group();
    hinge.position.set(x - .44, .31, doorZ + .04);
    live.add(hinge);
    box(hinge, [.86, 1.62, .05], new THREE.MeshStandardMaterial({ color: "#a9b2b8", metalness: .4, roughness: .45 }), [.43, .81, 0]);
    box(hinge, [.05, .14, .06], brass, [.76, .8, .04]);
    const reader = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 8), glow("#5fe08a"));
    reader.position.set(x + .66, 1.33, doorZ + .08);
    live.add(reader);
    const slotCard = box(live, [.1, .14, .015], new THREE.MeshStandardMaterial({ color: "#fff", roughness: .6 }), [x + .66, 1.17, doorZ + .08]);
    slotCard.visible = false;
    const alarm = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10), glow("#ff3b24"));
    alarm.position.set(x + .48, 2.62, doorZ + .02);
    live.add(alarm);
    const tray = Array.from({ length: 8 }, (_, index) => {
      const folder = box(live, [.28, .03, .22], folderMaterials[tenant].own, [x - .8, .83 + index * .036, doorZ + .2]);
      folder.visible = false;
      return folder;
    });
    return { tenant, x, hinge, angle: 0, target: 0, reader, slotCard, alarm, alarmColor: "#ff3b24", tray, until: 0, ok: true };
  });

  const skin = ["#e0b48f", "#8a5a3c", "#c68e64", "#f0c9a6"];
  const queue = Array.from({ length: 6 }, (_, index) => {
    const group = new THREE.Group();
    live.add(group);
    const actor = makePerson(kit, group, [["#6f7d86", "#8a6a3a", "#5f6f5b", "#7b6a8a", "#4f6f7f", "#8a7d6a"][index], skin[index % skin.length], "#2a211c"], .9 + (index % 3) * .03, 0);
    actor.person.position.set(.4 + index * .95, .31, 5.05 + (index % 2) * .18);
    actor.person.rotation.y = Math.PI;
    actor.person.traverse((part) => { part.castShadow = false; });
    group.visible = false;
    return { group, actor };
  });
  const callers = Object.fromEntries(tenantList.map((tenant, index) => {
    const group = new THREE.Group();
    live.add(group);
    const actor = makePerson(kit, group, [tenantColor[tenant], skin[(index + 1) % skin.length], "#2a211c"], .95, 0);
    actor.person.rotation.y = Math.PI;
    actor.person.traverse((part) => { part.castShadow = false; });
    group.visible = false;
    return [tenant, { group, actor }];
  })) as unknown as Record<Tenant, { group: THREE.Group; actor: RoomResident }>;
  const lanyardMaterial = new THREE.MeshStandardMaterial({ color: "#888", roughness: .6 });
  const lanyard = box(live, [.3, .05, .26], lanyardMaterial, [0, 1.38, 0]);
  lanyard.visible = false;
  const heldFolder = box(live, [.3, .04, .24], folderMaterials["okafor-repair"].own, [0, 0, 0]);
  heldFolder.visible = false;

  // ---- The bulk loader (POST /v2/parts/bulk) and Claude's file desk ----------------------------------------------------
  kit.box(room, [freight.x, 1.31, freight.z - .06], [1.26, 2.0, .05], kit.material("#1f2427"));
  for (const dx of [-.68, .68]) kit.box(room, [freight.x + dx, 1.42, freight.z], [.14, 2.22, .2], kit.material("#c98a12"), true);
  kit.box(room, [freight.x, 2.5, freight.z], [1.5, .16, .22], kit.material("#c98a12"), true);
  kit.sign(room, "BULK LOADER", [freight.x, 2.82, freight.z + .02], 1.3, ["#2b3236", "#f1d88a"]);
  kit.sign(room, "POST /v2/parts/bulk", [freight.x, 3.18, freight.z + .02], 1.5, ["#f1d88a", "#2b3236"]);
  kit.box(room, [freight.x, .37, freight.z + .78], [1.1, .09, .8], kit.material("#a57c48"), true);
  const shutter = new THREE.Group();
  shutter.position.set(freight.x, 1.31, freight.z + .02);
  live.add(shutter);
  const slatMaterial = new THREE.MeshStandardMaterial({ color: "#8f999f", metalness: .5, roughness: .4 });
  for (let slat = 0; slat < 8; slat += 1) box(shutter, [1.18, .23, .05], slatMaterial, [0, -.88 + slat * .25, 0]);
  const freightLamp = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 8), glow("#5fe08a"));
  freightLamp.position.set(freight.x + .62, 2.68, freight.z + .14);
  live.add(freightLamp);
  const crateMaterial = new THREE.MeshStandardMaterial({ color: "#c9a36b", roughness: .85 });
  const crates = [-.3, 0, .3].map((dx, index) => {
    const crate = box(live, [.26, .22, .3], crateMaterial, [freight.x + dx, .53 + (index === 1 ? .22 : 0), freight.z + .78]);
    crate.visible = false;
    return { crate, home: new THREE.Vector3(freight.x + dx, .53 + (index === 1 ? .22 : 0), freight.z + .78) };
  });
  // Claude's file desk (since March): a desk, a screen with the night's files, and the slips it read row by row.
  kit.box(room, [agentDesk.x, .78, agentDesk.z], [1.3, .07, .7], kit.material("#7a6a58"), true);
  for (const dx of [-.58, .58]) for (const dz of [-.28, .28]) kit.box(room, [agentDesk.x + dx, .42, agentDesk.z + dz], [.06, .74, .06], darkSteel);
  kit.box(room, [agentDesk.x, 1.12, agentDesk.z - .24], [.08, .55, .08], darkSteel);
  kit.sign(room, "CLAUDE READS THE FILES · SINCE MARCH", [agentDesk.x, .58, agentDesk.z + .37], 1.5, ["#2b3236", "#e9edf0"]);
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 600;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .88), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  board.position.set(agentDesk.x, 1.78, agentDesk.z - .2);
  live.add(board);
  const slipOk = new THREE.MeshStandardMaterial({ color: "#f4efe2", roughness: .8 });
  const slipBad = new THREE.MeshStandardMaterial({ color: "#f2b8a8", emissive: "#d8402b", emissiveIntensity: .45, roughness: .8 });
  const slips = Array.from({ length: 12 }, (_, index) => {
    const slip = box(live, [.24, .012, .17], slipOk, [agentDesk.x - .35 + (index % 4) * .23, .83 + Math.floor(index / 4) * .016, agentDesk.z + .05 + (index % 2) * .05]);
    slip.rotation.y = (index % 3 - 1) * .2;
    slip.visible = false;
    return slip;
  });

  // ---- The people: Sam by the shop doors, Gail at the key bench ---------------------------------------------------------
  const [samActor, gailActor] = residents;
  const samRound: Stop[] = [
    { at: v(5.9, 4.35), face: v(4.7, 3.7), activity: "stand", seconds: [5, 8] },
    { at: v(5.3, 4.95), face: v(3.2, 5.2), activity: "talk", seconds: [4, 6] },
    { at: v(6.3, 2.7), face: v(4.5, 1.2), activity: "browse", seconds: [4, 6] },
  ];
  const gailRound: Stop[] = [
    { at: v(4.5, 1.2), face: v(4.5, .35), activity: "work", seconds: [7, 11] },
    { at: v(3.95, 1.15), face: v(3.78, .35), activity: "work", seconds: [4, 6] },
    { at: v(5.95, .95), face: v(4.9, -.2), activity: "browse", seconds: [4, 6] },
  ];
  const sam = samActor ? new Routine(samActor, samRound, 0, 7) : null;
  const gail = gailActor ? new Routine(gailActor, gailRound, 0, 11) : null;
  /** Gail's errand for the latest move, and Sam's. */
  let gailBeat: { kind: "cut" | "shutter" | "shelf" | "door"; stop: Stop; until: number; door?: Tenant } | null = null;
  let samBeat: { stop: Stop; until: number } | null = null;
  const alongside = (x: number) => [v(5.9, 1.0), v(5.85, -1.9), v(x, -3.4)] as const;

  // ---- The pointer: an amber arrow over the small thing a result's "Watch…" line names (a drawer, a key, the loader) ----
  const pointer = new THREE.Group();
  live.add(pointer);
  const pointerMaterial = new THREE.MeshStandardMaterial({ color: "#ffb020", emissive: "#ffb020", emissiveIntensity: .9, roughness: .4 });
  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(.13, .26, 16), pointerMaterial);
  arrowHead.rotation.x = Math.PI;
  pointer.add(arrowHead);
  const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .3, 10), pointerMaterial);
  arrowShaft.position.y = .26;
  pointer.add(arrowShaft);
  pointer.visible = false;
  let pointerUntil = 0;
  const pointerAt = new THREE.Vector3();

  // ---- State --------------------------------------------------------------------------------------------------------
  let state: KeysScene | null = null;
  let eventId = -1;
  let filesDrawn = "";
  let clock = 0;
  let cutUntil = 0, printUntil = 0, callerUntil = 0, folderHideAt = 0, freightUntil = 0, freightOpen = 0, crateUntil = 0, rejectUntil = 0;
  let crateTarget: THREE.Vector3 | null = null;
  let crateStart = 0;
  let last = 0;
  const target = new THREE.Vector3();
  // A caller walking up from the queue to a door; the door answers when they arrive.
  let walking: { who: RoomResident; group: THREE.Group | null; from: THREE.Vector3; to: THREE.Vector3; start: number; arrive: number; effect: NonNullable<Effect["caller"]>; done: boolean } | null = null;

  function drawFiles(files: KeysScene["files"]) {
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#14191c";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#f1d88a";
    g.font = "bold 50px Inter, Arial, sans-serif";
    g.fillText("TONIGHT'S FILES", 30, 66);
    const shown = files.slice(-5);
    if (!shown.length) { g.fillStyle = "#8b979e"; g.font = "36px Inter, Arial, sans-serif"; g.fillText("Waiting for tonight's files", 30, 150); }
    shown.forEach((file, index) => {
      const y = 100 + index * 98;
      g.fillStyle = index % 2 ? "#1d2428" : "#232b30";
      g.fillRect(16, y, 992, 90);
      g.fillStyle = "#eef1f3";
      g.font = "bold 36px 'Commit Mono', Menlo, monospace";
      g.fillText(file.name, 32, y + 40);
      g.font = "30px Inter, Arial, sans-serif";
      g.fillStyle = "#aab5bb";
      g.fillText(file.letter ? "a letter" : `${file.rows} rows`, 32, y + 78);
      const [label, color] = file.via === "freight" ? ["BULK LOADER · NO MODEL", "#2f8f5a"] : file.via === "held" ? ["HELD FOR GAIL", "#c98a12"]
        : file.via === "wrap" ? ["CLAUDE CALLED THE LOADER", "#b26a1a"] : file.via === "rejected" ? ["REJECTED · NO COLUMNS", "#d8402b"]
        : file.letter ? ["CLAUDE READ IT · LIST FOR GAIL", "#2f8f5a"]
        : file.misread ? [`CLAUDE · ${file.misread} DATES WRONG`, "#d8402b"] : ["CLAUDE · MODEL TIME", "#b26a1a"];
      g.fillStyle = color;
      g.fillRect(500, y + 14, 492, 62);
      g.fillStyle = "#fff";
      g.font = "bold 28px Inter, Arial, sans-serif";
      g.fillText(label, 516, y + 56);
    });
    texture.needsUpdate = true;
  }
  drawFiles([]);

  function drawKeys(keys: KeysScene["keys"]) {
    for (const row of keyRows) {
      const entry = keys.find(({ client }) => client === row.client);
      const teeth = entry?.teeth ?? [], missing = entry?.missing ?? [];
      const signature = `${teeth.join(",")}|${missing.join(",")}`;
      if (signature === row.drawn) continue;
      row.drawn = signature;
      row.key.visible = teeth.length + missing.length > 0;
      row.hasMissing = missing.length > 0;
      const ordered = catalogOrder.filter((tool) => teeth.includes(tool) || missing.includes(tool));
      const length = Math.max(.25, ordered.length * .072 + .12);
      row.blade.scale.x = length;
      row.blade.position.x = .065 + length / 2;
      row.teeth.forEach((tooth, index) => {
        const tool = ordered[index];
        tooth.visible = !!tool;
        if (!tool) return;
        const gone = missing.includes(tool);
        tooth.material = gone ? missingMaterial : toothMaterials[familyOf(tool)] ?? toothMaterials.repair;
        tooth.scale.y = gone ? .45 : 1;
        tooth.position.set(.13 + index * .072, gone ? -.035 : -.05, 0);
      });
    }
  }

  /** The door answers a caller who has arrived: the reader, the leaf, the alarm and the folder. */
  function answerAt(effect: NonNullable<Effect["caller"]>, now: number) {
    const { badge, door, result } = effect;
    const at = doors.find(({ tenant }) => tenant === door)!;
    at.until = now + 3000;
    at.ok = result === "own";
    at.target = result === "shut" ? 0 : 1.15;
    ((at.slotCard.material as THREE.MeshStandardMaterial).color).set(tenantColor[badge]);
    at.slotCard.visible = true;
    at.alarmColor = result === "hidden" ? "#ffb020" : "#ff3b24";
    (at.alarm.material as THREE.MeshStandardMaterial).emissive.set(at.alarmColor);
    if (result === "own" || result === "leak" || result === "hidden") {
      heldFolder.material = result === "own" ? folderMaterials[door].own : folderMaterials[door].leak;
      heldFolder.position.set(at.x + .38, .98, doorZ + .52);
      heldFolder.visible = true;
      // Fetch, then hide: the folder is shown, then taken away. The record still left the shop.
      folderHideAt = result === "hidden" ? now + 1300 : now + 3400;
    } else heldFolder.visible = false;
    if (result === "leak" && sam) samBeat = { stop: { at: v(at.x + .9, doorZ + .85), face: v(at.x, doorZ), activity: "stand", seconds: [1, 1] }, until: clock + 3.2 };
  }

  /** Where the arrow goes for a move, in the order the desk's "Watch…" line names it: what was shown, a key, a door,
   *  a file, a drawer. Doors and the files' screen are big enough on their own. */
  function aim(effect: Effect): THREE.Vector3 | null {
    const row = effect.cut && keyRows.find(({ client }) => client === effect.cut!.client);
    const onKey = () => pointerAt.set(row!.key.position.x + .55, row!.key.position.y + .3, row!.key.position.z + .12);
    if (row && effect.onRack) return onKey();
    if (effect.listed?.length) return pointerAt.set(cabinet.x, cabinet.y + 1.3, cabinet.z + .25);
    if (row) return onKey();
    if (effect.caller) return null;
    if (effect.file) return effect.file.via === "freight" || effect.file.via === "wrap" || effect.file.via === "rejected" ? pointerAt.set(freight.x, 3.55, freight.z + .3) : null;
    if (effect.drawer) {
      const drawer = drawers.find(({ tool }) => tool === effect.drawer!.tool);
      if (drawer) return pointerAt.set(drawer.group.position.x, drawer.group.position.y + .4, drawer.group.position.z + .3);
    }
    return null;
  }

  function play(effect: Effect, now: number) {
    const aimed = aim(effect);
    pointer.visible = !!aimed;
    if (aimed) { pointer.position.copy(aimed); pointerUntil = now + 7000; }
    if (effect.cut) {
      cutUntil = now + 1800;
      if (gail) gailBeat = { kind: "cut", stop: { at: v(3.95, 1.15), face: v(3.78, .35), activity: "work", seconds: [1, 1] }, until: clock + 2.6 };
    }
    if (effect.drawer) {
      const drawer = drawers.find(({ tool }) => tool === effect.drawer!.tool);
      if (drawer) { drawer.state = effect.drawer.state; drawer.until = now + 2600; drawer.target = effect.drawer.state === "refused" ? 0 : .34; }
    }
    if (effect.caller) {
      const { shop, badge, door, staff } = effect.caller;
      printUntil = now + 1400;
      (cardBand.material as THREE.MeshStandardMaterial).color.set(tenantColor[badge]);
      lanyardMaterial.color.set(tenantColor[badge]);
      for (const tenant of tenantList) callers[tenant].group.visible = false;
      const at = doors.find(({ tenant }) => tenant === door)!;
      const to = new THREE.Vector3(at.x + .1, .31, doorZ + .62);
      // Gail's own report: she walks to the door herself; anyone else walks up from the queue.
      const who = staff && gailActor ? gailActor : callers[shop].actor;
      const group = staff && gailActor ? null : callers[shop].group;
      if (group) group.visible = true;
      if (staff && gail) gailBeat = { kind: "door", door, stop: { at: v(to.x, to.z), face: v(at.x, doorZ), via: [v(3.8, 3.0), v(3.8, 4.45)], activity: "stand", seconds: [1, 1] }, until: clock + 8 };
      const from = staff ? to.clone() : new THREE.Vector3(at.x - .9, .31, 5.25);
      const walk = reduced || staff ? 0 : 1200;
      if (!staff) who.person.position.copy(from);
      walking = { who, group, from, to, start: now, arrive: now + (staff ? 4200 : walk), effect: effect.caller, done: false };
      lanyard.visible = true;
      callerUntil = now + (staff ? 4200 : walk) + 3400;
    }
    if (effect.file) {
      crateStart = now;
      crateUntil = now + 1500;
      for (const { crate, home } of crates) { crate.visible = true; crate.position.copy(home); }
      const via = effect.file.via;
      if (via === "freight" || via === "wrap") {
        crateTarget = target.set(freight.x, .53, freight.z - .4); freightUntil = now + 2600;
        if (gail) gailBeat = { kind: "shutter", stop: { at: v(5.85, -3.4), face: v(freight.x, freight.z), via: alongside(5.85), activity: "work", seconds: [1, 1] }, until: clock + 7 };
      } else if (via === "agent") {
        crateTarget = target.set(agentDesk.x, .9, agentDesk.z);
        slips.forEach((slip, index) => { slip.visible = effect.file!.letter ? index === 0 : true; slip.material = effect.file!.misread && index % 3 !== 2 ? slipBad : slipOk; });
        // A recall letter Claude read: Gail goes to the parts shelf and pulls the batteries.
        if (effect.file.letter && gail) gailBeat = { kind: "shelf", stop: { at: v(5.75, -1.95), face: v(5.2, -2.55), via: [v(5.9, 1.0)], activity: "browse", seconds: [1, 1] }, until: clock + 7 };
      } else if (via === "rejected") { crateTarget = null; rejectUntil = now + 2400; }
      else crateTarget = null;
    }
  }

  function apply(next: KeysScene | null) {
    state = next;
    drawKeys(next?.keys ?? []);
    const lit = new Set(next?.lit ?? []);
    for (const drawer of drawers) drawer.lit = lit.has(drawer.tool);
    for (const [index, { group }] of queue.entries()) group.visible = index < (next?.waiting ?? 0);
    for (const door of doors) {
      const handed = (next?.handed ?? []).filter(({ door: at }) => at === door.tenant).slice(-door.tray.length);
      door.tray.forEach((folder, index) => {
        const entry = handed[index];
        folder.visible = !!entry;
        if (entry) folder.material = entry.shop === door.tenant ? folderMaterials[door.tenant].own : folderMaterials[door.tenant].leak;
      });
    }
    const files = next?.files ?? [];
    const signature = JSON.stringify(files.slice(-5));
    if (signature !== filesDrawn) { filesDrawn = signature; drawFiles(files); }
    if (!files.some(({ via }) => via === "agent")) slips.forEach((slip) => { slip.visible = false; });
    if (next?.event && next.event.id !== eventId) { eventId = next.event.id; play(next.event.effect, performance.now()); }
    if (!next?.event) eventId = -1;
    if (!next) {
      for (const tenant of tenantList) callers[tenant].group.visible = false;
      lanyard.visible = false; heldFolder.visible = false; card.visible = false; walking = null; pointer.visible = false;
    }
  }
  apply(null);

  const point = (name: Parameters<typeof keysPoint>[0]) => new THREE.Vector3(...keysPoint(name));
  /** The camera: what the desk says the work is about; else where the latest move landed; else the bench. */
  function focusNow(): THREE.Vector3 | null {
    if (!state) return null;
    if (state.focus) return point(state.focus);
    const effect = state.event?.effect;
    if (effect?.caller) return point(`door:${effect.caller.door}`);
    if (effect?.file) return point("files");
    if (effect?.onRack) return point("rack");
    if (effect?.listed) return point("catalog");
    if (effect?.cut || effect?.drawer) return point("rack");
    return point("bench");
  }

  function moveResidents(delta: number, time: number) {
    if (gail) {
      if (gailBeat && clock > gailBeat.until) { gailBeat = null; gail.release(clock); }
      if (gailBeat) gail.send(gailBeat.stop);
      gail.update(delta, time, clock, gailBeat && gail.settled ? (actor) => {
        if (gailBeat!.kind === "cut") actor.work(time * 6, "general");
        else if (gailBeat!.kind === "shelf") { actor.walk(0, 0); actor.act("PickUp_Table"); }
        else if (gailBeat!.kind === "shutter") actor.work(time * 4.2, "pack");
        else { actor.walk(0, 0); actor.act("Interact"); }
      } : state ? undefined : "stand");
    }
    if (sam) {
      if (samBeat && clock > samBeat.until) { samBeat = null; sam.release(clock); }
      if (samBeat) sam.send(samBeat.stop);
      sam.update(delta, time, clock, samBeat && sam.settled ? (actor) => { actor.walk(0, 0); actor.act("Interact"); } : undefined);
    }
  }

  return {
    set: (reaction: RoomReaction | null) => apply((reaction?.keys as KeysScene | undefined) ?? null),
    focus: focusNow,
    zoom: 1.4,
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      const now = performance.now();
      moveResidents(delta, time);
      // A caller walking up from the queue; the door answers when they reach it.
      if (walking) {
        const t = Math.min(1, (now - walking.start) / Math.max(1, walking.arrive - walking.start));
        if (walking.group) {
          walking.who.person.position.lerpVectors(walking.from, walking.to, t);
          walking.who.person.rotation.y = t >= 1 ? Math.PI : Math.atan2(walking.to.x - walking.from.x, walking.to.z - walking.from.z);
          if (t < 1) walking.who.walk(time * 9, 1); else walking.who.walk(0, 0);
        }
        const body = walking.who.person.position;
        lanyard.position.set(body.x, 1.4, body.z);
        if (!walking.done && now >= walking.arrive) { walking.done = true; answerAt(walking.effect, now); }
      }
      // The key cutter and the badge printer.
      const cutting = now < cutUntil;
      if (cutting && !reduced) wheel.rotation.y += delta * 30;
      blank.visible = cutting;
      spark.visible = cutting && Math.sin(time * 40) > 0;
      const printing = now < printUntil;
      card.visible = printing || now < callerUntil;
      card.position.y = bench.top + .2 + (printing ? Math.min(1, 1 - (printUntil - now) / 1400) * .32 : .32);
      cardStrap.visible = card.visible;
      missingMaterial.emissiveIntensity = reduced ? .8 : .55 + Math.sin(time * 3) * .3;
      // Drawers: lit amber when shown, out and green inside a job, out and red outside one, a red blink when refused.
      for (const drawer of drawers) {
        const active = now < drawer.until;
        if (!active) { drawer.state = "idle"; drawer.target = 0; }
        drawer.out += (drawer.target - drawer.out) * Math.min(1, delta * 6);
        drawer.group.position.z = cabinet.z + .1 + drawer.out;
        const tone = drawer.state === "open" ? "#5fe08a" : drawer.state === "harm" || drawer.state === "refused" ? "#ff3b24" : "#ffb020";
        drawer.face.emissive.set(tone);
        drawer.face.emissiveIntensity = drawer.state === "harm" ? .9 + Math.sin(time * 12) * .4 : drawer.state === "refused" ? (Math.sin(time * 16) > 0 ? .9 : 0)
          : drawer.state === "open" ? .7 : drawer.lit ? .4 : 0;
      }
      // Doors: the reader lights green or red; the leaf swings open; the alarm flashes when another shop's record crossed.
      for (const door of doors) {
        const active = now < door.until;
        if (!active) { door.target = 0; door.slotCard.visible = false; }
        door.angle += (door.target - door.angle) * Math.min(1, delta * 5);
        door.hinge.rotation.y = -door.angle;
        const reader = door.reader.material as THREE.MeshStandardMaterial;
        reader.emissive.set(door.ok ? "#5fe08a" : "#ff3b24");
        reader.emissiveIntensity = active ? 2.2 : .15;
        const alarm = door.alarm.material as THREE.MeshStandardMaterial;
        const leaked = (state?.handed ?? []).some(({ door: at, shop }) => at === door.tenant && shop !== door.tenant);
        alarm.emissiveIntensity = active && !door.ok && door.target > 0 ? 2 + Math.sin(time * 12) : leaked ? .5 + Math.sin(time * 3) * .3 : 0;
      }
      if (now > callerUntil) {
        for (const tenant of tenantList) callers[tenant].group.visible = false;
        lanyard.visible = false;
        walking = null;
      }
      if (now > folderHideAt) heldFolder.visible = false;
      // The arrow bobs over its target for a few seconds after a move, then goes.
      if (pointer.visible) {
        if (now > pointerUntil) pointer.visible = false;
        else pointer.position.y = pointerAt.y + (reduced ? 0 : Math.sin(time * 5) * .07);
      }
      // Files: crates leave the pallet for the bulk loader or Claude's desk; the shutter rolls up for the loader. A letter
      // sent to the loader is rejected: the lamp blinks red and the crates stay put.
      freightOpen += ((now < freightUntil ? 1 : 0) - freightOpen) * Math.min(1, delta * 4);
      shutter.position.y = 1.31 + freightOpen * 1.7;
      const lamp = freightLamp.material as THREE.MeshStandardMaterial;
      const rejecting = now < rejectUntil;
      lamp.emissive.set(rejecting ? "#ff3b24" : "#5fe08a");
      lamp.emissiveIntensity = now < freightUntil ? 1.8 + Math.sin(time * 10) * .6 : rejecting ? (Math.sin(time * 14) > 0 ? 2 : 0) : 0;
      if (crateUntil) {
        const t = Math.min(1, (now - crateStart) / 1500);
        for (const { crate, home } of crates) {
          if (crateTarget) crate.position.lerpVectors(home, crateTarget, t);
          if (crateTarget && t >= 1) crate.visible = false;
        }
        if (t >= 1 && crateTarget) crateUntil = 0;
        if (!crateTarget && !rejecting && now > crateStart + 2400) { for (const { crate } of crates) crate.visible = false; crateUntil = 0; }
      }
    },
  };
}
