// Jefferson Market Hall's archive import as a loading dock (components/freight-desk.tsx drives it through
// RoomReaction.freight; the design is research/mission-briefs/night-freight.md §3). The market room keeps its stall desks
// and the shelf on the left; the dock fills the middle and right. At the front right stands the night truck, where
// labelled crates stack as they load (one that rides wrong is marked red). Beside it: the packing bench with the handbook,
// the resend pallet and a taped square for crates the truck or the batch refused. At the front left, the counter window:
// someone answered live walks off with a confirmation; someone sent to the truck stays standing. Along the back: the
// returns conveyor and the archive shelves, twelve rows at a time, each row's slot coloured by what landed on it (filed,
// the wrong row, twice, half an answer, a wrong status, left empty, waiting for tonight). Over the conveyor's end, a board
// counts the crates that rode with the handbook in front.
// The people work the mission: Inez keeps the counter and walks to the held bin and to the handbook (examples are her
// staff's knowledge); Dev packs at the bench at night and carries each crate to the truck, and in the morning takes the
// answers off the conveyor and walks each one to the row it went to, or to the pallet, or back to the bench.
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { FreightScene, SlotState, Spot } from "../missions/night-freight";
import type { RoomReaction } from "./room-reactions";
import type { RoomResident } from "./mission-rooms";

export type { FreightScene };

const floor = .31;
const truckAt = new THREE.Vector3(5.9, 0, 4.05);
const benchAt = new THREE.Vector3(2.3, 0, 4.25);
const counterAt = new THREE.Vector3(-1.55, 0, 1.95);
const heldAt = new THREE.Vector3(-.85, 0, 4.35);
const resendAt = new THREE.Vector3(3.75, 0, 2.95);
const refusedAt = new THREE.Vector3(7.3, 0, 2.7);
const conveyorZ = -3.15;
const conveyorLeft = -.5, conveyorRight = 4.7;
// Out from the back wall (its face is at z -5.07, the wainscot and sill stand to -4.89), so the slot board behind the
// rows is in front of them and can be read.
const shelfZ = -4.7;
const boardAt = new THREE.Vector3(5.35, 2.05, -5.02);
const slotX = [-.6, .6, 1.8, 3.0];
const slotY = [2.28, 1.58, .88];

/** Where each place is, for the answers' markers and the camera (a point just above the place). */
const spots: Record<Spot, THREE.Vector3> = {
  counter: new THREE.Vector3(counterAt.x, 1.55, counterAt.z + .2),
  truck: new THREE.Vector3(truckAt.x - .4, 1.55, truckAt.z),
  bench: new THREE.Vector3(benchAt.x, 1.3, benchAt.z),
  shelf: new THREE.Vector3(1.2, 1.7, shelfZ + .35),
  resend: new THREE.Vector3(resendAt.x, 1.0, resendAt.z),
  held: new THREE.Vector3(heldAt.x, 1.05, heldAt.z),
  refused: new THREE.Vector3(refusedAt.x, .7, refusedAt.z),
  returns: new THREE.Vector3(2.6, 1.15, conveyorZ),
};
/** A place in the room as [x, y, z], for the answers' markers. */
export const freightPoint = (spot: Spot): [number, number, number] => [spots[spot].x, spots[spot].y, spots[spot].z];
/** One of the twelve rows on the archive shelves (0 is the top left), as [x, y, z]. */
export const slotPoint = (slot: number): [number, number, number] => [slotX[slot % 4], slotY[Math.floor(slot / 4) % 3] + .12, shelfZ + .3];

const ink = "#141414", hiVis = "#ffd21f", kraft = "#c79a5b", kraftDark = "#a97c43", bad = "#d23a24", good = "#2f9a57", amber = "#e0a019";
const slotColor: Record<SlotState, string> = { empty: "#efe6d2", filed: "#3f9e5f", misfiled: "#d23a24", twice: "#e2672a", half: "#c2412c",
  "wrong-status": "#e0a019", left: "#8d6a5c", tonight: "#5f8fc9", staff: "#d9b04a" };
const slotWord: Record<SlotState, string> = { empty: "", filed: "FILED", misfiled: "WRONG ROW", twice: "TWICE", half: "HALF ANSWER",
  "wrong-status": "WRONG STATUS", left: "LEFT EMPTY", tonight: "TONIGHT", staff: "WITH STAFF" };
/** Rows with something on them: a crate sits in the slot. */
const holdsCrate = (state: SlotState) => state === "filed" || state === "misfiled" || state === "twice" || state === "half" || state === "wrong-status";

function canvasPlane(width: number, height: number, pixels: [number, number]) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = pixels;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  mesh.castShadow = false;
  return { canvas, texture, mesh, g: canvas.getContext("2d")! };
}

/** Yellow and black chevrons, the dock's hazard stripe. */
function chevronTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 64;
  const g = canvas.getContext("2d")!;
  g.fillStyle = hiVis; g.fillRect(0, 0, 256, 64);
  g.fillStyle = ink;
  for (let x = -64; x < 320; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 64, 64); g.lineTo(x + 32, 64); g.closePath(); g.fill(); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

/** A crate with a stencilled label on its front face; the label is redrawn only when it changes. */
function makeCrate(size: [number, number, number]) {
  const body = new THREE.MeshStandardMaterial({ color: kraft, roughness: .95 });
  const crate = new THREE.Mesh(new THREE.BoxGeometry(...size), body);
  crate.castShadow = true;
  const face = canvasPlane(size[0] * .9, size[1] * .55, [256, 96]);
  face.mesh.position.set(0, 0, size[2] / 2 + .003);
  crate.add(face.mesh);
  let drawn = "";
  return {
    crate, body,
    label(text: string, color: string, band: string | null) {
      const key = `${text}|${color}|${band}`;
      if (key === drawn) return;
      drawn = key;
      body.color.set(color);
      const g = face.g;
      g.fillStyle = color; g.fillRect(0, 0, 256, 96);
      if (band) { g.fillStyle = band; g.fillRect(0, 0, 256, 22); g.fillRect(0, 74, 256, 22); }
      g.fillStyle = ink; g.font = "bold 34px 'Arial Black', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(text.toUpperCase().slice(0, 13), 128, 49);
      face.texture.needsUpdate = true;
    },
  };
}

const v2 = (x: number, z: number) => new THREE.Vector2(x, z);

export function buildFreightRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  // Two pieces of the market room stand between the camera and the dock's back half (lib/scene/room-scenes.ts `market`):
  // the right-hand stall's striped awning (posts at x 6.06) hid the conveyor's end and Dev at it, and the VENDOR SERVICE
  // sign (1.2, 2.8, -3.8) hung across the archive rows. Take both down before the interior is batched, as
  // lib/scene/editions-room.ts does for the awning; the crates under the stall stay.
  for (const child of [...room.children]) {
    const { x, y, z } = child.position;
    const awning = Math.abs(x - 6.06) < .01 && y > 1.5 && z > -3.2 && z < -.3;
    const vendorSign = Math.abs(x - 1.2) < .01 && Math.abs(y - 2.8) < .01 && Math.abs(z + 3.8) < .01;
    if (awning || vendorSign) child.removeFromParent();
  }
  const dark = kit.material("#2c2f33");
  const steel = kit.material("#5d666b");
  const board = kit.material(kraftDark);
  const chevrons = new THREE.MeshStandardMaterial({ map: chevronTexture(), roughness: .8 });
  const stripe = (x: number, y: number, z: number, width: number, height: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), chevrons);
    mesh.position.set(x, y, z);
    (mesh.material as THREE.MeshStandardMaterial).map!.repeat.set(Math.max(1, Math.round(width / .5)), 1);
    scene.add(mesh);
    return mesh;
  };

  // ---- The night truck: a flatbed trailer with a headboard, wheels and a chevron skirt.
  kit.box(room, [truckAt.x, .88, truckAt.z], [3.1, .14, 1.6], kit.material("#3b4146"), true);
  kit.box(room, [truckAt.x, .66, truckAt.z - .55], [3.0, .2, .14], dark);
  kit.box(room, [truckAt.x, .66, truckAt.z + .55], [3.0, .2, .14], dark);
  kit.box(room, [truckAt.x + 1.5, 1.45, truckAt.z], [.1, 1.0, 1.55], steel, true);
  for (const dy of [.15, .45, .75]) kit.box(room, [truckAt.x + 1.47, 1.0 + dy, truckAt.z], [.06, .05, 1.5], dark);
  kit.box(room, [truckAt.x - 1.85, .62, truckAt.z], [.7, .08, .12], dark);
  for (const dx of [-.9, .9]) for (const dz of [-.72, .72]) {
    const wheel = kit.cylinder(room, [truckAt.x + dx, .55, truckAt.z + dz], .5, .22, kit.material("#1d1f21"));
    wheel.rotation.x = Math.PI / 2;
  }
  stripe(truckAt.x, .7, truckAt.z + .815, 3.1, .22);
  kit.sign(room, "NIGHT TRUCK · LEAVES AT TEN", [truckAt.x - .2, 1.2, truckAt.z + .83], 1.9, [ink, hiVis]);

  // ---- The packing bench and the handbook.
  kit.box(room, [benchAt.x, .9, benchAt.z], [1.7, .08, .8], board, true);
  for (const dx of [-.78, .78]) for (const dz of [-.34, .34]) kit.box(room, [benchAt.x + dx, .6, benchAt.z + dz], [.07, .6, .07], dark);
  kit.box(room, [benchAt.x - .35, 1.03, benchAt.z - .05], [.55, .16, .42], kit.material("#b3261e"), true);
  kit.box(room, [benchAt.x - .35, 1.12, benchAt.z - .05], [.5, .02, .38], kit.material("#f3ead6"));
  kit.sign(room, "HANDBOOK", [benchAt.x - .35, 1.3, benchAt.z - .27], .7, [ink, "#f3ead6"]);
  kit.sign(room, "PACKING BENCH", [benchAt.x, .62, benchAt.z + .42], 1.2, [kraft, ink]);
  // A page tucked into the handbook for each example added.
  const tabs = [0, 1, 2, 3].map((index) => {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(.06, .1, .02), new THREE.MeshStandardMaterial({ color: "#5f8fc9", emissive: "#5f8fc9", emissiveIntensity: .4 }));
    tab.position.set(benchAt.x - .55 + index * .12, 1.16, benchAt.z - .27);
    tab.visible = false;
    scene.add(tab);
    return tab;
  });

  // ---- The counter window.
  kit.box(room, [counterAt.x, .92, counterAt.z], [1.0, 1.22, .5], kit.material("#3a4a42"), true);
  kit.box(room, [counterAt.x, 1.22, counterAt.z + .26], [.72, .4, .03], kit.material("#1b2a24"));
  kit.box(room, [counterAt.x, 1.0, counterAt.z + .3], [1.05, .06, .22], board, true);
  kit.sign(room, "COUNTER · LIVE", [counterAt.x, 1.82, counterAt.z + .26], 1.15, [ink, hiVis]);
  const counterLamp = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10), new THREE.MeshStandardMaterial({ color: "#333", emissive: good, emissiveIntensity: 0 }));
  counterLamp.position.set(counterAt.x + .4, 1.62, counterAt.z + .2);
  scene.add(counterLamp);

  // ---- The held-for-staff bin.
  kit.box(room, [heldAt.x, .55, heldAt.z], [1.1, .5, .8], kit.material("#40484c"), true);
  stripe(heldAt.x, .72, heldAt.z + .405, 1.1, .16);
  kit.sign(room, "HELD FOR STAFF", [heldAt.x, 1.0, heldAt.z + .41], .95, [ink, hiVis]);

  // ---- The resend pallet and the refused square.
  kit.box(room, [resendAt.x, .39, resendAt.z], [.95, .14, .95], kit.material("#b48a55"), true);
  kit.sign(room, "RESEND TONIGHT", [resendAt.x, .52, resendAt.z + .5], 1.0, [ink, hiVis]);
  for (const [dx, dz, w, d] of [[0, -.5, 1.1, .06], [0, .5, 1.1, .06], [-.52, 0, .06, 1.0], [.52, 0, .06, 1.0]] as const)
    kit.box(room, [refusedAt.x + dx, floor + .01, refusedAt.z + dz], [w, .02, d], kit.material(bad));
  kit.sign(room, "REFUSED", [refusedAt.x, .45, refusedAt.z + .56], .8, [bad, "#fff4e8"]);

  // ---- The returns conveyor along the back.
  for (const dz of [-.36, .36]) kit.box(room, [(conveyorLeft + conveyorRight) / 2, .7, conveyorZ + dz], [conveyorRight - conveyorLeft, .1, .06], steel);
  for (let x = conveyorLeft + .15; x < conveyorRight; x += .32) {
    const roller = kit.cylinder(room, [x, .72, conveyorZ], .09, .68, kit.material("#9aa3a8"));
    roller.rotation.x = Math.PI / 2;
  }
  for (const x of [conveyorLeft + .2, (conveyorLeft + conveyorRight) / 2, conveyorRight - .2]) for (const dz of [-.33, .33])
    kit.box(room, [x, .5, conveyorZ + dz], [.06, .4, .06], dark);
  stripe((conveyorLeft + conveyorRight) / 2, .62, conveyorZ + .395, conveyorRight - conveyorLeft, .12);
  kit.sign(room, "ANSWERS · ANY ORDER", [conveyorRight - .9, 1.0, conveyorZ + .42], 1.4, [ink, hiVis]);

  // ---- The archive shelves on the back wall, with a slot board behind the twelve rows.
  // Shallow shelves, so the slot board just behind the rows shows past the uprights from the camera's slant.
  for (const x of [-1.2, 0, 1.2, 2.4, 3.6]) kit.box(room, [x, 1.6, shelfZ], [.08, 2.6, .3], board, true);
  for (const y of [.55, 1.25, 1.95, 2.65]) kit.box(room, [1.2, y, shelfZ], [4.85, .06, .3], board, true);
  kit.sign(room, "ARCHIVE ROWS", [1.2, 3.05, shelfZ + .05], 1.6, [ink, hiVis]);
  const slots = canvasPlane(4.8, 2.1, [1280, 560]);
  slots.mesh.position.set(1.2, 1.6, shelfZ - .16);
  scene.add(slots.mesh);

  // ---- The handbook board: crates that rode with the handbook in front.
  kit.box(room, [boardAt.x, boardAt.y, boardAt.z - .04], [1.6, 2.2, .08], dark, true);
  const shareBoard = canvasPlane(1.45, 2.05, [512, 724]);
  shareBoard.mesh.position.copy(boardAt);
  scene.add(shareBoard.mesh);

  // ---- Dynamic crates: on the truck, on the conveyor, on the shelves, on the pallet, in the bin, refused, at the bench.
  const pool = (count: number, size: [number, number, number]) => Array.from({ length: count }, () => {
    const made = makeCrate(size);
    made.crate.visible = false;
    scene.add(made.crate);
    return { ...made, target: new THREE.Vector3() };
  });
  const truckCrates = pool(12, [.6, .42, .5]);
  truckCrates.forEach(({ crate, target }, index) => {
    const layer = Math.floor(index / 8), spot = index % 8;
    target.set(truckAt.x - 1.15 + (spot % 4) * .68, 1.16 + layer * .44, truckAt.z - .33 + Math.floor(spot / 4) * .66);
    crate.position.copy(target);
  });
  const returnCrates = pool(8, [.52, .38, .46]);
  const shelfCrates = pool(12, [.7, .38, .4]);
  const shelfTwins = pool(12, [.7, .38, .4]);
  shelfCrates.forEach(({ crate, target }, index) => { target.set(slotX[index % 4], slotY[Math.floor(index / 4)] - .1, shelfZ + .05); crate.position.copy(target); });
  shelfTwins.forEach(({ crate, target }, index) => { target.set(slotX[index % 4] + .08, slotY[Math.floor(index / 4)] - .1, shelfZ + .38); crate.position.copy(target); crate.rotation.y = .12; });
  const resendCrates = pool(6, [.42, .3, .4]);
  resendCrates.forEach(({ crate, target }, index) => { target.set(resendAt.x - .22 + (index % 2) * .44, .62 + Math.floor(index / 2) * .31, resendAt.z); crate.position.copy(target); });
  const heldCrates = pool(6, [.32, .24, .3]);
  heldCrates.forEach(({ crate, target }, index) => { target.set(heldAt.x - .34 + (index % 3) * .34, .86 + Math.floor(index / 3) * .25, heldAt.z); crate.position.copy(target); });
  const refusedCrates = pool(4, [.42, .3, .4]);
  refusedCrates.forEach(({ crate, target }, index) => { target.set(refusedAt.x - .22 + (index % 2) * .44, .47 + Math.floor(index / 2) * .31, refusedAt.z); crate.position.copy(target); crate.rotation.y = (index % 2 ? .3 : -.2); });
  const benchCrates = pool(3, [.4, .28, .34]);
  benchCrates.forEach(({ crate, target }, index) => { target.set(benchAt.x + .3 + (index % 2) * .38, 1.08 + Math.floor(index / 2) * .29, benchAt.z + .05); crate.position.copy(target); });
  const mover = makeCrate([.5, .36, .44]);
  mover.crate.visible = false;
  scene.add(mover.crate);

  // ---- People: the two residents, the vendor at the counter, people left waiting, and people walking off.
  const people = new THREE.Group();
  scene.add(people);
  const inez = residents[0] ?? makePerson(kit, people, ["#a34f6a", "#c48b68", "#2a211c"], .98, 1);
  const dev = residents[1] ?? makePerson(kit, people, ["#35566f", "#8a5a3c", "#1d1714"], 1, 2);
  const inezHome = v2(counterAt.x, counterAt.z - .65);
  const devNight = v2(benchAt.x, benchAt.z - .8);
  const devMorning = v2(5.1, -2.6);
  inez.person.position.set(inezHome.x, floor, inezHome.y);
  dev.person.position.set(devNight.x, floor, devNight.y);
  // A small crate Dev carries to the truck or the shelves.
  const carried = makeCrate([.32, .22, .28]);
  carried.label("", kraft, null);
  carried.crate.position.set(0, .95, .3);
  carried.crate.visible = false;
  dev.person.add(carried.crate);
  dev.hold(carried.crate);
  const coats = ["#b0603e", "#4f7fa3", "#7d8a3a", "#6c4f8f"];
  const visitor = makePerson(kit, people, [coats[3], "#e0b48f", "#2a211c"], .94, 5);
  const visitorAt = v2(counterAt.x, counterAt.z + .8);
  visitor.person.position.set(visitorAt.x, floor, visitorAt.y);
  visitor.person.rotation.y = Math.PI;
  visitor.person.visible = false;
  const waiters = [0, 1, 2].map((index) => {
    const actor = makePerson(kit, people, [coats[index], index % 2 ? "#8a5a3c" : "#e0b48f", "#2a211c"], .92, 6 + index);
    actor.person.position.set(counterAt.x + .45 + index * .38, floor, counterAt.z + 1.35 + index * .45);
    actor.person.rotation.y = Math.PI + .5;
    actor.person.visible = false;
    return actor;
  });
  const door = v2(-1.2, 6.4);
  const paper = new THREE.MeshStandardMaterial({ color: "#fffaf0", emissive: "#fff3c4", emissiveIntensity: .3 });
  type Leaver = { actor: RoomResident; path: THREE.Vector2[]; until: number; answered: boolean; slip: THREE.Mesh; active: boolean };
  const leavers: Leaver[] = [0, 1].map((index) => {
    const actor = makePerson(kit, people, [coats[3 - index], "#c48b68", "#2a211c"], .94, 9 + index);
    actor.person.visible = false;
    const slip = new THREE.Mesh(new THREE.BoxGeometry(.18, .006, .24), paper);
    slip.position.set(.14, .95, .26);
    slip.rotation.x = -.7;
    actor.person.add(slip);
    actor.hold(slip);
    return { actor, path: [], until: 0, answered: false, slip, active: false };
  });

  type Walk = { path: THREE.Vector2[]; then?: () => void };
  const walks = new Map<RoomResident, Walk>();
  type Beat = { kind: "idle" | "hand" | "file" | "load" | "pack" | "pin" | "drop" | "talk"; until: number; toward?: THREE.Vector2 };
  let inezBeat: Beat = { kind: "idle", until: 0 };
  let devBeat: Beat = { kind: "idle", until: 0 };
  let clock = 0;
  let last = 0;

  function turnToward(body: THREE.Object3D, toward: THREE.Vector2, delta: number) {
    const want = Math.atan2(toward.x - body.position.x, toward.y - body.position.z);
    let turn = want - body.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    body.rotation.y += turn * Math.min(1, delta * 6);
  }
  /** One step along a path; true once the path is done. */
  function stride(actor: RoomResident, path: THREE.Vector2[], delta: number, time: number, speed = 1.5) {
    const body = actor.person;
    const next = path[0];
    if (!next) return true;
    const dx = next.x - body.position.x, dz = next.y - body.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < .05) { path.shift(); return path.length === 0; }
    const step = Math.min(distance, speed * delta);
    body.position.x += dx / distance * step;
    body.position.z += dz / distance * step;
    turnToward(body, next, delta * 2);
    actor.walk(time * 8.5 + body.id, 1);
    return false;
  }
  const send = (actor: RoomResident, path: readonly THREE.Vector2[], then?: () => void) => walks.set(actor, { path: path.map((point) => point.clone()), then });
  const near = (actor: RoomResident, point: THREE.Vector2, within = .35) => Math.hypot(actor.person.position.x - point.x, actor.person.position.z - point.y) < within;

  // Dev's ways round the dock: the bench to the truck in front of the pallet; the conveyor end to the shelves behind the
  // conveyor; the conveyor end to the front of the dock down the aisle at x 3.3.
  const benchToTruck = [v2(2.9, 2.2), v2(4.6, 2.2), v2(4.9, 2.9)];
  const truckToBench = [v2(4.6, 2.2), v2(2.9, 2.2), devNight];
  const toFront = [v2(3.3, -2.4), v2(3.3, 2.4)];
  const toBack = [v2(3.3, 2.4), v2(3.3, -2.4), devMorning];
  const shelfAisle = -4.0;
  // Inez's ways: round the counter's right end, to the held bin and to the handbook.
  const toHeld = [v2(-.6, 1.3), v2(-.6, 3.55), v2(heldAt.x, heldAt.z - .75)];
  const fromHeld = [v2(-.6, 3.55), v2(-.6, 1.3), inezHome];
  const toBinder = [v2(-.6, 1.3), v2(1.0, 2.9), v2(benchAt.x - .35, benchAt.z - .8)];
  const fromBinder = [v2(1.0, 2.9), v2(-.6, 1.3), inezHome];

  function leave(answered: boolean) {
    const leaver = leavers.find(({ active }) => !active) ?? leavers[0];
    leaver.active = true;
    leaver.answered = answered;
    leaver.slip.visible = answered;
    leaver.actor.person.visible = true;
    leaver.actor.person.position.set(visitorAt.x, floor, visitorAt.y);
    leaver.actor.person.rotation.y = Math.PI;
    leaver.until = clock + (answered ? 1.2 : .3);
    leaver.path = [v2(visitorAt.x + .9, visitorAt.y + 1.2), v2(-.9, 4.9), door.clone()];
  }

  // ---- Drawing the boards.
  let drawnSlots = "", drawnBoard = "";
  function drawSlots(shelf: FreightScene["shelf"]) {
    const key = JSON.stringify(shelf);
    if (key === drawnSlots) return;
    drawnSlots = key;
    const g = slots.g;
    g.fillStyle = "#3a2f24"; g.fillRect(0, 0, 1280, 560);
    for (let index = 0; index < 12; index += 1) {
      const slot = shelf[index];
      const x = (index % 4) * 320, y = Math.floor(index / 4) * 186;
      g.fillStyle = slot ? slotColor[slot.state] : "#5a4a38";
      g.fillRect(x + 10, y + 10, 300, 166);
      if (!slot) continue;
      g.fillStyle = slot.state === "empty" ? ink : "#ffffff";
      g.font = "bold 40px 'Arial Black', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic";
      g.fillText(slot.label, x + 160, y + 160);
      // The slot's word as large as the slot allows: it's what a result tells the learner to read on the shelves.
      if (slotWord[slot.state]) { g.font = "bold 40px 'Arial Black', Impact, sans-serif"; g.fillText(slotWord[slot.state], x + 160, y + 56, 288); }
    }
    slots.texture.needsUpdate = true;
  }
  function drawBoard(shared: FreightScene["shared"] | null) {
    const key = JSON.stringify(shared);
    if (key === drawnBoard) return;
    drawnBoard = key;
    const g = shareBoard.g;
    g.fillStyle = "#1e2226"; g.fillRect(0, 0, 512, 724);
    g.fillStyle = hiVis; g.font = "bold 50px 'Arial Black', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.fillText("HANDBOOK", 256, 80);
    g.fillText("SHARED", 256, 140);
    const of = shared?.of ?? 0;
    const share = of ? shared!.yes / of : 0;
    g.fillStyle = "#3a4046"; g.fillRect(176, 180, 160, 360);
    g.fillStyle = !of ? "#3a4046" : share === 1 ? "#47c26b" : share > 0 ? amber : bad;
    g.fillRect(176, 180 + 360 * (1 - share), 160, 360 * share);
    g.fillStyle = "#ffffff"; g.font = "bold 80px 'Arial Black', Impact, sans-serif";
    g.fillText(of ? `${shared!.yes} OF ${of}` : "—", 256, 640);
    g.font = "bold 28px Arial, sans-serif"; g.fillStyle = "#c9ced2";
    g.fillText("CRATES, HANDBOOK IN FRONT", 256, 696);
    shareBoard.texture.needsUpdate = true;
  }

  // ---- Applying a scene.
  let current: FreightScene | null = null;
  let moveId = -1;
  let primed = false;
  let moveStart = -1;
  let lastReact = -10;
  let lastLanding: THREE.Vector3 | null = null;
  let lastLandingAt = -100;
  let phase: "night" | "morning" = "night";
  const from = new THREE.Vector3(), to = new THREE.Vector3();
  const nightStart = new THREE.Vector3(benchAt.x, 1.25, benchAt.z);
  const morningStart = new THREE.Vector3(conveyorRight - .3, 1.05, conveyorZ);
  const landingOf = (move: NonNullable<FreightScene["move"]>) => move.slot !== null && move.spot === "shelf" ? new THREE.Vector3(...slotPoint(move.slot)) : spots[move.spot].clone();

  /** The people's answer to a move: who acts depends on where it went. */
  function react(move: NonNullable<FreightScene["move"]>, counterItem: boolean) {
    // Moves played back faster than people can walk (a whole night at once) are shown by the crates alone.
    const quick = clock - lastReact < 1.1;
    lastReact = clock;
    if (counterItem) {
      leave(move.spot === "counter");
      if (move.spot === "counter") inezBeat = { kind: "hand", until: clock + 1.2, toward: visitorAt };
    }
    if (quick) return;
    if (move.spot === "held") send(inez, toHeld, () => { inezBeat = { kind: "drop", until: clock + 1.3, toward: v2(heldAt.x, heldAt.z) }; });
    if (move.spot === "bench" && phase === "morning" && !move.bad && current?.examples) send(inez, toBinder, () => { inezBeat = { kind: "pin", until: clock + 1.5, toward: v2(benchAt.x - .35, benchAt.z) }; });
    if (phase === "night") {
      if (move.spot === "truck") { carried.crate.visible = true; send(dev, benchToTruck, () => { devBeat = { kind: "load", until: clock + .9, toward: v2(truckAt.x, truckAt.z) }; }); }
      else if (move.spot === "refused") { carried.crate.visible = true; send(dev, [...benchToTruck.slice(0, 2), v2(6.9, 2.0)], () => { devBeat = { kind: "drop", until: clock + .9, toward: v2(refusedAt.x, refusedAt.z) }; }); }
      else if (move.spot === "bench") devBeat = { kind: "pack", until: clock + 1.6, toward: v2(benchAt.x, benchAt.z) };
    } else {
      const atSlot = move.slot !== null && move.spot === "shelf" ? v2(slotX[move.slot % 4], shelfAisle) : null;
      if (atSlot) { carried.crate.visible = true; send(dev, [v2(devMorning.x, shelfAisle), atSlot], () => { devBeat = { kind: "file", until: clock + 1.1, toward: v2(atSlot.x, shelfZ) }; }); }
      else if (move.spot === "resend") { carried.crate.visible = true; send(dev, [...toFront, v2(resendAt.x, resendAt.z - .65)], () => { devBeat = { kind: "drop", until: clock + .9, toward: v2(resendAt.x, resendAt.z) }; }); }
      else if (move.spot === "refused") { carried.crate.visible = true; send(dev, [...toFront, v2(6.9, 2.0)], () => { devBeat = { kind: "drop", until: clock + .9, toward: v2(refusedAt.x, refusedAt.z) }; }); }
      else if (move.spot === "bench" && !current?.examples) send(dev, [...toFront, devNight], () => { devBeat = { kind: "pack", until: clock + 1.6, toward: v2(benchAt.x, benchAt.z) }; });
    }
  }

  function apply(state: FreightScene | null) {
    const before = current;
    current = state;
    const nextPhase = state?.phase ?? "night";
    if (nextPhase !== phase) {
      phase = nextPhase;
      // Dev changes post: the bench at night, the conveyor's end in the morning.
      if (!walks.has(dev)) send(dev, phase === "morning" ? [v2(2.9, 2.2), ...toBack] : [v2(3.3, -2.4), v2(3.3, 2.4), devNight]);
    }
    const truck = state?.truck ?? [];
    truckCrates.forEach((entry, index) => {
      const load = truck[index];
      entry.crate.visible = !!load;
      if (load) entry.label(load.label, load.bad ? "#d9826f" : kraft, load.bad ? bad : null);
    });
    const returns = state?.returns ?? [];
    returnCrates.forEach((entry, index) => {
      const back = returns[index];
      entry.crate.visible = !!back;
      entry.target.set(conveyorRight - .45 - index * .62, .99, conveyorZ);
      if (back) entry.label(back.label, kraft, back.tone === "error" ? bad : null);
    });
    const shelf = state?.shelf ?? [];
    shelfCrates.forEach((entry, index) => {
      const slot = shelf[index];
      const filled = !!slot && holdsCrate(slot.state);
      entry.crate.visible = filled;
      if (slot && filled) entry.label(slot.label, slot.state === "filed" ? kraft : slot.state === "wrong-status" ? "#e8c06a" : "#d9826f",
        slot.state === "filed" ? good : slot.state === "wrong-status" ? amber : bad);
      const twin = shelfTwins[index];
      twin.crate.visible = slot?.state === "twice";
      if (slot?.state === "twice") twin.label(`${slot.label} ×2`, "#e89a6a", bad);
    });
    resendCrates.forEach((entry, index) => { entry.crate.visible = index < Math.min(6, state?.resend ?? 0); if (entry.crate.visible) entry.label("RESEND", kraft, hiVis); });
    heldCrates.forEach((entry, index) => { entry.crate.visible = index < Math.min(6, state?.held ?? 0); if (entry.crate.visible) entry.label("STAFF", "#e8c06a", amber); });
    refusedCrates.forEach((entry, index) => { entry.crate.visible = index < Math.min(4, state?.refused ?? 0); if (entry.crate.visible) entry.label("REFUSED", "#d9826f", bad); });
    benchCrates.forEach((entry, index) => { entry.crate.visible = index < Math.min(3, state?.bench ?? 0); if (entry.crate.visible) entry.label("FIXED", kraft, "#5f8fc9"); });
    tabs.forEach((tab, index) => { tab.visible = index < Math.min(4, state?.examples ?? 0); });
    waiters.forEach((actor, index) => { actor.person.visible = index < Math.min(3, state?.waiting ?? 0); });
    visitor.person.visible = !!state?.asking?.counter && !state.reviewing;
    drawSlots(shelf);
    drawBoard(state?.shared ?? null);
    // Only moves made while the room is watching are acted out (not the state a stage opens on).
    const watching = primed;
    primed = !!state;
    const move = state?.move ?? null;
    if (move && move.id !== moveId) {
      moveId = move.id;
      lastLanding = landingOf(move);
      lastLandingAt = clock;
      if (watching) {
        from.copy(phase === "night" ? nightStart : morningStart);
        to.copy(lastLanding);
        moveStart = -1;
        mover.label(move.bad ? "!" : "✓", move.bad ? "#d9826f" : kraft, move.bad ? bad : good);
        mover.crate.position.copy(from);
        mover.crate.visible = true;
        react(move, !!before?.asking?.counter);
      }
    }
    if (!move) { mover.crate.visible = false; moveId = -1; lastLanding = null; }
  }
  apply(null);

  // ---- The camera: a point for every state. A stage-2 page looks at its own place; a result being read looks at where
  // the move landed; the thing being decided looks at where it is (the counter, the bench side, the conveyor and its row);
  // a night being played leans toward each landing; otherwise the middle of the dock.
  const centre = new THREE.Vector3(2.4, .9, .2);
  const nightFrame = new THREE.Vector3(.3, .9, 2.5);
  const morningFrame = new THREE.Vector3(1.4, .9, -.4);
  const focusAt = new THREE.Vector3();
  function focus() {
    const state = current;
    // The archive rows are tall: look at their middle row, so the top row's slots stay on screen above the box.
    if (state?.look) return focusAt.copy(state.look === "shelf" ? spots.shelf : spots[state.look]).setY(state.look === "shelf" ? 1.5 : .9);
    if (state?.reviewing && lastLanding) return focusAt.copy(lastLanding).lerp(centre, .25).setY(.9);
    if (state?.asking) {
      // At night every answer acts at the front of the dock (the counter window, the packing bench, the truck): one frame
      // holds all three, right of the conversation box, so no answer's place sits under the box or the top bar.
      if (state.asking.spot === "counter" || state.asking.spot === "bench") return focusAt.copy(nightFrame);
      // In the morning the answers reach from the archive rows at the back to the bench, the pallet and the held bin at
      // the front: a wider frame, centred right of the box.
      return focusAt.copy(morningFrame);
    }
    if (lastLanding && clock - lastLandingAt < 5) return focusAt.copy(lastLanding).lerp(centre, .5).setY(.9);
    return focusAt.copy(centre);
  }

  function tickPeople(delta: number, time: number) {
    // Inez: behind the counter, talking with whoever is there; at the bin or the handbook when a move sends her.
    const inezWalk = walks.get(inez);
    if (inezWalk && stride(inez, inezWalk.path, delta, time)) { walks.delete(inez); inezWalk.then?.(); }
    if (!walks.has(inez)) {
      if (clock < inezBeat.until && inezBeat.toward) {
        turnToward(inez.person, inezBeat.toward, delta);
        inez.act(inezBeat.kind === "hand" || inezBeat.kind === "pin" ? "Interact" : "PickUp_Table");
      } else if (!near(inez, inezHome)) {
        inezBeat = { kind: "idle", until: 0 };
        send(inez, near(inez, v2(heldAt.x, heldAt.z - .75), .6) ? fromHeld : fromBinder);
      } else {
        turnToward(inez.person, visitorAt, delta);
        if (current?.asking?.counter || (current?.waiting ?? 0) > 0) inez.act("Idle_Talking_Loop"); else inez.work(time * 2.2, "general");
      }
    }
    // Dev: packing at the bench at night, at the conveyor's end in the morning; carrying each crate where it went.
    const devWalk = walks.get(dev);
    if (devWalk && stride(dev, devWalk.path, delta, time)) { walks.delete(dev); devWalk.then?.(); }
    if (!walks.has(dev)) {
      const home = phase === "morning" ? devMorning : devNight;
      if (clock < devBeat.until && devBeat.toward) {
        turnToward(dev.person, devBeat.toward, delta);
        if (devBeat.kind === "pack") dev.work(time * 6, "pack"); else dev.act(devBeat.kind === "file" ? "Interact" : "PickUp_Table");
      } else if (!near(dev, home)) {
        carried.crate.visible = false;
        devBeat = { kind: "idle", until: 0 };
        const x = dev.person.position.x, z = dev.person.position.z;
        // Back the way he came: from the shelves along the aisle, from the front of the dock up the aisle at x 3.3.
        if (phase === "morning") send(dev, z < -3.6 ? [v2(x, shelfAisle), v2(devMorning.x, shelfAisle), devMorning] : toBack);
        else send(dev, x > 4 ? truckToBench : [devNight]);
      } else {
        carried.crate.visible = false;
        if (phase === "morning") { turnToward(dev.person, v2(conveyorLeft, conveyorZ), delta); dev.work(time * 2.4, "scan"); }
        else { turnToward(dev.person, v2(benchAt.x, benchAt.z), delta); dev.work(time * 2.4, "pack"); }
      }
    }
    // The vendor at the counter, and anyone left waiting.
    if (visitor.person.visible) { turnToward(visitor.person, v2(counterAt.x, counterAt.z), delta); visitor.act("Idle_Talking_Loop"); }
    for (const [index, actor] of waiters.entries()) if (actor.person.visible) {
      turnToward(actor.person, v2(counterAt.x, counterAt.z), delta);
      if ((Math.floor(clock / 5) + index) % 3 === 0) actor.act("Idle_Talking_Loop"); else actor.walk(0, 0);
    }
    for (const leaver of leavers) {
      if (!leaver.active) continue;
      if (clock < leaver.until) { if (leaver.answered) leaver.actor.act("Interact"); else leaver.actor.walk(0, 0); continue; }
      if (stride(leaver.actor, leaver.path, delta, time, 1.6)) { leaver.active = false; leaver.actor.person.visible = false; }
    }
  }

  return {
    set: (state: RoomReaction | null) => apply((state?.freight as FreightScene | undefined) ?? null),
    focus,
    // Closer while a result on one row of the shelves is read, so its slot's word can be read.
    // A little wider while a morning answer is decided, so the rows at the back and the bin at the front both show.
    get zoom() {
      if (current?.reviewing && current.move?.slot !== null && current?.move?.spot === "shelf") return 1.6;
      // A stage-2 page or a played night looking at the archive rows: wide enough for all three rows above the box.
      if (current?.look === "shelf") return 1.1;
      return current?.asking && !current.reviewing && current.asking.spot === "returns" ? 1.2 : 1.4;
    },
    drivesResidents: true,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      // The moving crate: up, across and down in about a second, then it rests where it went and fades out.
      if (mover.crate.visible) {
        if (moveStart < 0) moveStart = time;
        const t = Math.min(1, (time - moveStart) / 1.1);
        mover.crate.position.lerpVectors(from, to, t);
        mover.crate.position.y += Math.sin(t * Math.PI) * .9;
        if (time - moveStart > 2.4) mover.crate.visible = false;
      }
      for (const entry of returnCrates) if (entry.crate.visible) entry.crate.position.lerp(entry.target, .08);
      // The counter lamp: pulsing red while someone waits without an answer, steady green after a live reply.
      const lamp = counterLamp.material as THREE.MeshStandardMaterial;
      const waiting = current?.waiting ?? 0;
      lamp.emissive.set(waiting ? bad : good);
      lamp.emissiveIntensity = waiting ? 1.6 + Math.sin(time * 8) * .8 : (current?.live ?? 0) > 0 ? 1.4 : 0;
      tickPeople(delta, time);
    },
  };
}
