// Stifel Theatre's box-office incident room (components/seats-desk.tsx drives it through RoomReaction.seats). In the
// room's middle and right stands a raked house of 400 seats (16 rows of 25, an aisle after the twelfth seat), a random 1
// in 100 of the sold-out night's conversations: dark velvet while nobody is looking, gold once the house is lit, red
// where the box-office agent gave a wrong seat, and dimmed outside the active slice. In front of the back wall, a small
// stage with a gold proscenium holds the projector screen, which plays what the board last touched: one log line or the
// spans, the wrong-seat rate against the alarm line, the groups compared, Claude's summary, the replayed trace, or prompt
// v10 at the release check. Beside the stage: the ON-CALL lamp (pulses while paged), the telemetry cabinet (card numbers
// pile up behind its glass when content leaks), the prompt switch (v9 from 19:10, back to v8 at the rollback) and the
// release gate with v10's crate, held or through.
// The two residents work the mission (drivesResidents): Marcus, on call, walks to where the latest move acts (the
// projector from stage left, the cabinet, the lamp from the gate, the switch, the house from its left aisle, the gate) and
// works there; between moves while the house is dark he sits at the station desk. Taylor watches the house from its
// front left once it is lit, and steps up to the front rows to talk to a guest when a move goes wrong.
// The office room's furniture (lib/scene/mission-interior.ts, case "office"; lib/scene/room-scenes.ts, operations):
// the station desk at (2.2, 1.7) 3.2 × 1.45 with its stool at (2.19, 2.87), a desk at (−0.98, −0.92) 3.3 × 1.25, a
// desk at (−4.95, .42), a shelf at x 6.62, the operations bank on the back wall (x −2.35 to 4.69, z ≤ −4.43), racks at
// x −4.62 and 5.72 (z −3.94 to −3.16) and light bars at y 3.45 (removed here). The house's risers run x .92–5.28, z −2.83 to .54, the
// stage x .9–5.1, z −4.25 to −3.15, the cabinet at (−2.3, −3.1), the switch at (−.7, −2.5), the gate at (.45, −2.3).
// People walk the gaps: east of the station desk and down the house's right side, or west of it, down the gap between
// the desk at (−0.98, −0.92) and the house (x ≈ .8), then along z ≈ −1.95 to −2.2 behind that desk, to the switch and the cabinet.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import type { RoomReaction } from "./room-reactions";
import { about, clockText, cohortOf, cohortsFor, house, promptAt, rate, rows, seatLook, seatsPerRow, traceSpans } from "../missions/theatre-seats";
import type { Concept, HouseView, Screen } from "../missions/theatre-seats";

/** What the desk sends under RoomReaction.seats. `hold`: the camera stays on where the latest move acts while its result
 *  is read (true), or goes back to the house (false); unset, it comes back after 2.5 s. `follow: "house"` keeps the camera
 *  on the house while a night plays through (a move every half second would whip it round the room). */
export type SeatsScene = HouseView & { hold?: boolean; follow?: "house" };

const floor = .31;
const crimson = "#6e1424";
const velvet = "#4a1119";
const gold = "#c9a24a";
const ivory = "#f6ecd6";
const serif = "Georgia, 'Times New Roman', serif";
const stage = { x: 3.0, z: -3.7, width: 4.2, depth: 1.1, top: .61 };
const screenAt = { x: 3.0, y: 1.78, z: -3.97, width: 2.8, height: 1.575 };
const lampAt = { x: .72, z: -3.0 };
// Spread along the camera's view (screen x follows x − z) so none stands behind another: the cabinet far left, then the
// switch, the gate, and the lamp just beyond the gate's right post.
const cabinetAt = { x: -2.3, z: -3.1 };
const gateAt = { x: .45, z: -2.3 };
const switchAt = { x: -.7, z: -2.5 };

const seatX = (col: number) => 1.08 + col * .165 + (col >= 12 ? .14 : 0);
const seatZ = (row: number) => -2.72 + row * .21;
const riserTop = (row: number) => floor + (row + 1) * .035;

const lookColors = { dark: new THREE.Color("#4b1a24"), ok: new THREE.Color("#f0cd6c"), wrong: new THREE.Color("#ff2b2b"), dim: new THREE.Color("#1c1216") } as const;

/** The room's places, as points to frame or pin a label to (a point just above each). */
export type SeatsSpot = "house" | "screen" | "lamp" | "cabinet" | "gate" | "switch";
const spots: Record<SeatsSpot, readonly [number, number, number]> = {
  house: [3.1, .75, -1.15], screen: [screenAt.x, screenAt.y, screenAt.z + .1], lamp: [lampAt.x, 2.3, lampAt.z],
  cabinet: [cabinetAt.x, 1.4, cabinetAt.z], gate: [gateAt.x, 1.1, gateAt.z], switch: [switchAt.x, .95, switchAt.z],
};
export function seatsPoint(spot: SeatsSpot, lift = 0): [number, number, number] {
  const [x, y, z] = spots[spot];
  return [x, y + lift, z];
}
/** Where each kind of move acts in the room. */
export const spotOfKind: Record<Concept, SeatsSpot> = {
  telemetry: "screen", privacy: "cabinet", alert: "lamp", mitigate: "switch", cohort: "house", trace: "screen", closeout: "gate",
};
/** Where the camera looks after a move: its spot, or a point part of the way to the house, so the lamp or the switch and
 *  the seats they change are in one frame. The box covers the lower half of the screen at 1440×900 and the place name
 *  the top, so the lamp is framed close (halfway put its bulb under the place name), and a comparison is framed on the
 *  house's back rows, where Marcus works it, rather than halfway to the projector (whose title went under the place name). */
function frameOf(kind: Concept): [number, number, number] {
  const spot = seatsPoint(spotOfKind[kind]);
  const toward = (other: readonly [number, number, number], share: number): [number, number, number] =>
    [spot[0] + (other[0] - spot[0]) * share, spot[1] + (other[1] - spot[1]) * share, spot[2] + (other[2] - spot[2]) * share];
  if (kind === "alert") return toward(seatsPoint("house"), .3);
  if (kind === "mitigate") return toward(seatsPoint("house"), .5);
  // The whole house above the box: aim below and in front of it, so the rows rise into the strip above the result.
  if (kind === "cohort") return [spot[0] - .2, spot[1] - 1.1, spot[2] + .35];
  return spot;
}

// ---- Walking: a small tree of floor points, so every route keeps to the gaps between the furniture ---------------------

type Node = { at: THREE.Vector2; parent: string | null };
const v = (x: number, z: number) => new THREE.Vector2(x, z);
// Every working spot is on the room's far (west and back) side: at 1440×900 the conversation box covers the near half of
// the room, so a spot on the house's east side or in front of it hid Marcus while he worked (first played 2026-11-29).
const graph: Record<string, Node> = {
  desk: { at: v(2.19, 2.87), parent: null },
  e1: { at: v(3.95, 2.92), parent: "desk" },
  w1: { at: v(.35, 2.85), parent: "desk" },
  w2: { at: v(.35, .75), parent: "w1" },
  w3: { at: v(.8, .62), parent: "w2" },
  // The house's left aisle, past the end of the desk at (−0.98, −0.92): Marcus works the house from here, facing the seats.
  house: { at: v(.8, -1.62), parent: "w3" },
  gate: { at: v(.8, -1.95), parent: "house" },
  w4: { at: v(0, -1.95), parent: "gate" },
  switch: { at: v(-.7, -2.05), parent: "w4" },
  w5: { at: v(-1.6, -2.2), parent: "switch" },
  cabinet: { at: v(-2.3, -2.6), parent: "w5" },
  // Stage left, behind the lamp and right of it on screen (screen x follows x − z; at (.4, −3.45) the lamp's pole stood in
  // front of him): Marcus reads the projector from here, reached left of the gate's left post and round behind the lamp.
  w6: { at: v(-.15, -2.75), parent: "w4" },
  w7: { at: v(.22, -3.62), parent: "w6" },
  screen: { at: v(.78, -3.62), parent: "w7" },
  // Taylor's places: by the station desk talking to Marcus, at the house's front left once it's lit, and beside the
  // front rows, talking to a guest.
  chat: { at: v(3.05, 3.12), parent: "e1" },
  front: { at: v(1.75, .82), parent: "w3" },
  rowK: { at: v(.78, .28), parent: "w3" },
};
const lineage = (name: string) => { const list: string[] = []; for (let at: string | null = name; at; at = graph[at].parent) list.push(at); return list; };
/** What each place is faced toward. */
const faceOf: Record<string, THREE.Vector2> = {
  desk: v(2.2, 1.7), house: v(3.1, -1.4), screen: v(screenAt.x, screenAt.z), lamp: v(lampAt.x, lampAt.z), gate: v(gateAt.x, gateAt.z),
  switch: v(switchAt.x, switchAt.z), cabinet: v(cabinetAt.x, cabinetAt.z), chat: v(2.19, 2.87), front: v(3.1, -1.0), rowK: v(1.6, -.1),
};
/** Marcus works the lamp from the gate's spot (the lamp stands just beyond it). */
const nodeOf = (spot: SeatsSpot) => spot === "lamp" ? "gate" : spot;

/** `from`: the last place reached; `path`: the places still to walk through, in order (the first is the one being
 *  walked toward, so the walker is always on the line from `from` to it). */
type Walker = { actor: RoomResident; from: string; path: string[]; going: string; arrived: number };
function turnToward(body: THREE.Object3D, toward: THREE.Vector2, delta: number, rate = 5) {
  const want = Math.atan2(toward.x - body.position.x, toward.y - body.position.z);
  const turn = Math.atan2(Math.sin(want - body.rotation.y), Math.cos(want - body.rotation.y));
  body.rotation.y += turn * Math.min(1, delta * rate);
}
/** Walk toward the next waypoint; true once at the end of the path. */
function stride(walker: Walker, delta: number, time: number) {
  const body = walker.actor.person;
  let budget = 1.1 * delta;
  while (walker.path.length) {
    const next = graph[walker.path[0]].at;
    const dx = next.x - body.position.x, dz = next.y - body.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance > budget) {
      body.position.x += dx / distance * budget;
      body.position.z += dz / distance * budget;
      turnToward(body, next, delta, 7);
      walker.actor.walk(time * 7.2 + body.id, 1);
      return false;
    }
    body.position.x = next.x;
    body.position.z = next.y;
    budget -= distance;
    walker.from = walker.path.shift()!;
  }
  return true;
}
const names = (from: string, to: string) => {
  const up = lineage(from), down = lineage(to);
  const meet = up.find((name) => down.includes(name)) ?? "desk";
  return [...up.slice(1, up.indexOf(meet) + 1), ...down.slice(0, down.indexOf(meet)).reverse()];
};
const length = (start: THREE.Vector2, path: readonly string[]) =>
  path.reduce(({ total, at }, name) => ({ total: total + at.distanceTo(graph[name].at), at: graph[name].at }), { total: 0, at: start }).total;
/** Send a walker somewhere. Mid-walk, the new route starts from one end of the line it is on (whichever is shorter),
 *  never from where it was going: a new move every half second used to send Marcus straight across the seats. */
function send(walker: Walker, to: string, clock: number) {
  if (walker.going === to) return;
  const body = walker.actor.person;
  const here = new THREE.Vector2(body.position.x, body.position.z);
  const ahead = walker.path[0];
  const back = [walker.from, ...names(walker.from, to)];
  const on = ahead ? [ahead, ...names(ahead, to)] : back;
  walker.path = length(here, on) <= length(here, back) ? on : back;
  if (walker.path[0] === walker.from && here.distanceTo(graph[walker.from].at) < .01) walker.path.shift();
  walker.going = to;
  walker.arrived = clock + 1e9;
}

export function buildSeatsRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const goldLeaf = kit.material(gold);
  const red = kit.material(crimson);
  const carpet = kit.material(velvet);
  const black = kit.material("#141012");
  const signGold: [string, string] = [crimson, "#f7e3a8"];
  const signDark: [string, string] = ["#1b1416", ivory];

  // ---- The raked house: a riser per row, then the seats (instanced, coloured per seat) -------------------------------
  for (let row = 0; row < rows; row += 1) {
    const height = (row + 1) * .035;
    kit.box(room, [3.1, floor + height / 2, seatZ(row)], [4.36, height, .21], carpet);
  }
  kit.box(room, [3.1, floor + .02, -2.92], [4.36, .04, .06], goldLeaf);
  kit.sign(room, "THE HOUSE · 1 IN 100 OF TONIGHT'S CONVERSATIONS", [3.1, .5, .66], 2.8, signGold);
  const count = house.length;
  const cushions = new THREE.InstancedMesh(new THREE.BoxGeometry(.13, .04, .11), new THREE.MeshStandardMaterial({ roughness: .75 }), count);
  const backs = new THREE.InstancedMesh(new THREE.BoxGeometry(.13, .17, .035), new THREE.MeshStandardMaterial({ roughness: .7 }), count);
  {
    const place = new THREE.Object3D();
    for (const seat of house) {
      const top = riserTop(seat.row);
      place.position.set(seatX(seat.col), top + .08, seatZ(seat.row) - .01);
      place.updateMatrix();
      cushions.setMatrixAt(seat.index, place.matrix);
      place.position.set(seatX(seat.col), top + .17, seatZ(seat.row) + .06);
      place.updateMatrix();
      backs.setMatrixAt(seat.index, place.matrix);
      cushions.setColorAt(seat.index, lookColors.dark);
      backs.setColorAt(seat.index, lookColors.dark);
    }
  }
  for (const mesh of [cushions, backs]) {
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
  }
  // Gold armrest rails at the row ends and the aisle.
  for (let row = 0; row < rows; row += 1) for (const x of [seatX(0) - .1, seatX(11) + .1, seatX(12) - .1, seatX(seatsPerRow - 1) + .1]) {
    kit.box(room, [x, riserTop(row) + .12, seatZ(row)], [.025, .14, .16], goldLeaf);
  }

  // ---- The stage, the proscenium and the projector screen ------------------------------------------------------------
  kit.box(room, [stage.x, floor + .15, stage.z], [stage.width, .3, stage.depth], kit.material("#3a2418"), true);
  kit.box(room, [stage.x, stage.top - .03, stage.z + stage.depth / 2 + .01], [stage.width, .06, .04], goldLeaf);
  for (const side of [-1, 1]) {
    const x = stage.x + side * (stage.width / 2 - .1);
    kit.box(room, [x, 1.75, -4.1], [.2, 2.3, .2], red, true);
    kit.box(room, [x, 1.75, -3.995], [.05, 2.3, .02], goldLeaf);
    kit.box(room, [stage.x + side * 1.72, 1.85, -4.05], [.5, 2.5, .1], kit.material("#7d1528"));
  }
  kit.box(room, [stage.x, 3.05, -4.1], [stage.width, .32, .22], red, true);
  kit.box(room, [stage.x, 2.88, -3.98], [stage.width, .04, .02], goldLeaf);
  kit.box(room, [stage.x, 3.22, -3.98], [stage.width, .04, .02], goldLeaf);
  kit.sign(room, "STIFEL THEATRE", [stage.x, 3.05, -3.985], 1.9, signGold);
  kit.box(room, [screenAt.x, screenAt.y, screenAt.z - .03], [screenAt.width + .14, screenAt.height + .14, .04], black);
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 1024;
  screenCanvas.height = 576;
  const screenTexture = new THREE.CanvasTexture(screenCanvas);
  screenTexture.colorSpace = THREE.SRGBColorSpace;
  const screenFace = new THREE.Mesh(new THREE.PlaneGeometry(screenAt.width, screenAt.height), new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false }));
  screenFace.position.set(screenAt.x, screenAt.y, screenAt.z);
  scene.add(screenFace);
  const screenRim = new THREE.Mesh(new THREE.BoxGeometry(screenAt.width + .22, .05, .05), new THREE.MeshStandardMaterial({ color: "#2a2022", emissive: "#ffd36a", emissiveIntensity: 0 }));
  screenRim.position.set(screenAt.x, screenAt.y - screenAt.height / 2 - .1, screenAt.z + .02);
  scene.add(screenRim);

  // ---- The ON-CALL lamp --------------------------------------------------------------------------------------------
  kit.cylinder(room, [lampAt.x, floor + .03, lampAt.z], .34, .06, black);
  kit.cylinder(room, [lampAt.x, 1.3, lampAt.z], .06, 2.0, goldLeaf);
  // The sign hangs under the bulb, so it stays in frame when the camera takes in the lamp and the house together.
  kit.sign(room, "ON-CALL", [lampAt.x, 1.98, lampAt.z + .08], .7, signDark);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.16, 18, 12), new THREE.MeshStandardMaterial({ color: "#3a1a1a", emissive: "#ff2a1a", emissiveIntensity: 0 }));
  lamp.position.set(lampAt.x, 2.38, lampAt.z);
  lamp.castShadow = false;
  scene.add(lamp);

  // ---- The trace service cabinet: card numbers pile up behind the glass when content leaks -----------------------------
  // Open-fronted (a back, two sides, a base): a solid body would hide the shelves and the cards behind the glass.
  const cabinetBody = kit.material("#2c2a2e");
  kit.box(room, [cabinetAt.x, floor + .8, cabinetAt.z - .2], [.9, 1.6, .1], cabinetBody, true);
  for (const side of [-1, 1]) kit.box(room, [cabinetAt.x + side * .43, floor + .8, cabinetAt.z], [.04, 1.6, .5], cabinetBody);
  kit.box(room, [cabinetAt.x, floor + .06, cabinetAt.z], [.9, .12, .5], cabinetBody);
  kit.box(room, [cabinetAt.x, floor + 1.62, cabinetAt.z + .02], [.94, .06, .54], goldLeaf);
  kit.sign(room, "TRACE SERVICE", [cabinetAt.x, floor + 1.85, cabinetAt.z + .1], .9, signDark);
  for (let shelf = 0; shelf < 3; shelf += 1) kit.box(room, [cabinetAt.x, floor + .35 + shelf * .42, cabinetAt.z + .05], [.78, .03, .36], kit.material("#47444b"));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1.4), new THREE.MeshStandardMaterial({ color: "#9fc3d6", transparent: true, opacity: .18, roughness: .1 }));
  glass.position.set(cabinetAt.x, floor + .82, cabinetAt.z + .26);
  scene.add(glass);
  const cards: THREE.Mesh[] = [];
  for (let index = 0; index < 9; index += 1) {
    // Cards stand on the shelves, leaning back against the glass's view, so they read from the camera.
    const card = new THREE.Mesh(new THREE.BoxGeometry(.2, .13, .012), new THREE.MeshStandardMaterial({ color: index % 2 ? "#d9b54a" : "#4a78c9", emissive: "#ff3a2a", emissiveIntensity: .25 }));
    card.position.set(cabinetAt.x - .22 + (index % 3) * .22, floor + .44 + Math.floor(index / 3) * .42, cabinetAt.z + .1);
    card.rotation.set(-.3, (index % 3 - 1) * .2, 0);
    card.visible = false;
    cards.push(card);
    scene.add(card);
  }
  const leakLamp = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 10), new THREE.MeshStandardMaterial({ color: "#331818", emissive: "#ff3a2a", emissiveIntensity: 0 }));
  leakLamp.position.set(cabinetAt.x + .34, floor + 1.72, cabinetAt.z + .16);
  scene.add(leakLamp);

  // ---- The prompt switch: a two-position lever, v8 on the left, v9 on the right ---------------------------------------
  kit.box(room, [switchAt.x, floor + .3, switchAt.z], [.34, .6, .22], kit.material("#2c2a2e"), true);
  kit.box(room, [switchAt.x, floor + .61, switchAt.z], [.38, .03, .26], goldLeaf);
  kit.sign(room, "PROMPT  v8 · v9", [switchAt.x, floor + 1.05, switchAt.z + .02], .62, signDark);
  const lever = new THREE.Group();
  lever.position.set(switchAt.x, floor + .63, switchAt.z + .02);
  const leverArm = new THREE.Mesh(new THREE.BoxGeometry(.035, .3, .035), new THREE.MeshStandardMaterial({ color: "#d8d0c0" }));
  leverArm.position.y = .15;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 10), new THREE.MeshStandardMaterial({ color: crimson, emissive: "#ff3a2a", emissiveIntensity: .2 }));
  knob.position.y = .3;
  lever.add(leverArm, knob);
  scene.add(lever);
  const promptLamps = (["v8", "v9"] as const).map((name, index) => {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), new THREE.MeshStandardMaterial({ color: "#2a2422", emissive: name === "v8" ? "#5fe08a" : "#ffb02a", emissiveIntensity: 0 }));
    bulb.position.set(switchAt.x + (index ? .11 : -.11), floor + .52, switchAt.z + .115);
    scene.add(bulb);
    return bulb;
  });
  let leverAngle = .5;

  // ---- The release gate and prompt v10's crate ------------------------------------------------------------------------
  for (const dx of [-.32, .32]) kit.box(room, [gateAt.x + dx, floor + .55, gateAt.z], [.08, 1.1, .08], goldLeaf, true);
  kit.sign(room, "RELEASE CHECK", [gateAt.x, floor + 1.32, gateAt.z + .02], .9, signGold);
  const arm = new THREE.Group();
  arm.position.set(gateAt.x - .3, floor + .85, gateAt.z + .06);
  const armBar = new THREE.Mesh(new THREE.BoxGeometry(.62, .06, .05), new THREE.MeshStandardMaterial({ color: "#d8d0c0", emissive: "#ff3a2a", emissiveIntensity: 0 }));
  armBar.position.x = .31;
  arm.add(armBar);
  scene.add(arm);
  const crate = new THREE.Group();
  const crateBox = new THREE.Mesh(new THREE.BoxGeometry(.36, .3, .3), new THREE.MeshStandardMaterial({ color: "#8a6a3e", roughness: .8 }));
  crate.add(crateBox);
  {
    const canvas = document.createElement("canvas");
    canvas.width = 128; canvas.height = 96;
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#f3e6c8"; g.fillRect(0, 0, 128, 96);
    g.fillStyle = crimson; g.font = `bold 52px ${serif}`; g.textAlign = "center"; g.fillText("v10", 64, 66);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(.3, .22), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    label.position.set(0, 0, .152);
    crate.add(label);
  }
  crate.visible = false;
  scene.add(crate);
  // Held: in front of the gate, left of centre, clear of Marcus at the gate's spot (.8, −1.95).
  const heldAt = new THREE.Vector3(gateAt.x - .2, floor + .15, gateAt.z + .5);
  const shippedAt = new THREE.Vector3(1.45, stage.top + .15, stage.z + .2);

  // ---- Drawing ---------------------------------------------------------------------------------------------------------
  let view: SeatsScene | null = null;
  let looks = "";
  let screenKey = "";
  let latestId = -1;
  let flashUntil = 0;
  let flashHarm = false;
  let movedAt = -1e9;
  let last = 0;
  let clock = 0;
  const wrongSeats: number[] = [];
  const pulse = new THREE.Color();

  function paintSeats(next: string) {
    if (next === looks) return;
    looks = next;
    wrongSeats.length = 0;
    for (let index = 0; index < count; index += 1) {
      const look = next[index] === "x" ? "wrong" : next[index] === "o" ? "ok" : next[index] === "-" ? "dim" : "dark";
      if (look === "wrong") wrongSeats.push(index);
      cushions.setColorAt(index, lookColors[look]);
      backs.setColorAt(index, lookColors[look]);
    }
    cushions.instanceColor!.needsUpdate = true;
    backs.instanceColor!.needsUpdate = true;
  }

  function drawScreen(state: HouseView | null) {
    const screenState: Screen = state?.screen ?? { mode: "idle" };
    const key = JSON.stringify([screenState, state ? clockText(state.clock) : ""]);
    if (key === screenKey) return;
    screenKey = key;
    const g = screenCanvas.getContext("2d")!;
    const { width, height } = screenCanvas;
    g.fillStyle = "#14090c"; g.fillRect(0, 0, width, height);
    g.fillStyle = crimson; g.fillRect(0, 0, width, 70);
    g.fillStyle = gold; g.fillRect(0, 70, width, 5);
    g.fillStyle = "#f7e3a8"; g.font = `bold 38px ${serif}`; g.textAlign = "left";
    const titles: Record<Screen["mode"], string> = { idle: "Tonight's house", log: "The log", spans: "The trace", burn: "Wrong seats", cohort: "Compared by group", summary: "Claude's summary", waterfall: "The replay", gate: "Release check" };
    g.fillText(titles[screenState.mode].toUpperCase(), 28, 50);
    g.textAlign = "right"; g.fillText(state ? clockText(state.clock) : "", width - 28, 50);
    g.textAlign = "left";
    const body = (text: string, x: number, y: number, size = 34, color = ivory, font = serif) => { g.fillStyle = color; g.font = `${size}px ${font}`; g.fillText(text, x, y); };
    const stamp = (text: string, color: string) => {
      g.save(); g.translate(width - 230, height - 90); g.rotate(-.1);
      g.strokeStyle = color; g.lineWidth = 7; g.font = `bold 40px ${serif}`;
      const w = g.measureText(text).width + 40;
      g.strokeRect(-w / 2, -38, w, 64); g.fillStyle = color; g.textAlign = "center"; g.fillText(text, 0, 8); g.restore();
    };
    switch (screenState.mode) {
      case "idle":
        g.textAlign = "center"; body("Every seat is a conversation", width / 2, 250, 54, "#f7e3a8");
        body("400 of tonight's conversations, picked at random", width / 2, 330, 32);
        body("Dark until someone is looking", width / 2, 390, 30, "#bdb3a8");
        body("gold: a right seat sent · red: a wrong seat sent", width / 2, 450, 30, "#f7e3a8"); g.textAlign = "left";
        break;
      case "log":
        body("19:42  conversation 18233  reply: “Row K is accessible”", 40, 210, 30, "#bdb3a8", "monospace");
        body("One line per conversation", 40, 320, 40, "#f7e3a8");
        body("nothing links the seat tool to the reply · no token counts", 40, 385, 30, "#bdb3a8");
        break;
      case "spans": {
        const bars = traceSpans("K").filter(({ tone }) => tone !== "harness");
        bars.forEach((span, index) => {
          const y = 120 + index * 80;
          g.fillStyle = index ? "#d9a441" : "#7d6b5a"; g.fillRect(330 + span.start * 6.5, y, (span.end - span.start) * 6.5, 44);
          body(span.label, 24, y + 32, 28);
        });
        body("a span for each step: timings and token counts", 24, 470, 30, "#bdb3a8");
        if (screenState.cards) stamp("CARD NUMBERS SENT OUT", "#ff3b30");
        break;
      }
      case "burn": {
        // The judged wrong-seat rate from 19:00 to 22:05: 0.4%, 2.1% while v9 is live, 0.4% again once v8 is back.
        const left = 80, right = 980, top = 130, bottom = 450;
        const x = (minute: number) => left + Math.max(0, Math.min(185, minute)) / 185 * (right - left);
        const y = (percent: number) => bottom - percent / 3 * (bottom - top);
        g.strokeStyle = "#5a4a40"; g.lineWidth = 2;
        for (const percent of [0, 1, 2, 3]) { g.beginPath(); g.moveTo(left, y(percent)); g.lineTo(right, y(percent)); g.stroke(); }
        g.setLineDash([16, 12]); g.strokeStyle = "#f7e3a8"; g.lineWidth = 3;
        g.beginPath(); g.moveTo(left, y(1.5)); g.lineTo(right, y(1.5)); g.stroke(); g.setLineDash([]);
        body("alarm line 1.5%", right - 230, y(1.5) - 12, 26, "#f7e3a8");
        const shown = Math.min(185, state ? Math.max(state.clock, 10) : 185);
        const back = screenState.back;
        g.strokeStyle = "#ff3b30"; g.lineWidth = 8; g.beginPath();
        g.moveTo(x(0), y(.4)); g.lineTo(x(10), y(.4)); g.lineTo(x(10), y(2.1));
        if (back !== null && back <= shown) { g.lineTo(x(back), y(2.1)); g.lineTo(x(back), y(.4)); g.lineTo(x(shown), y(.4)); }
        else g.lineTo(x(shown), y(2.1));
        g.stroke();
        if (screenState.daily) {
          g.strokeStyle = "#8a8078"; g.lineWidth = 5; g.beginPath(); g.moveTo(x(0), y(.45)); g.lineTo(x(shown), y(.8)); g.stroke();
          body("day average", x(shown) - 170, y(.8) - 14, 24, "#bdb3a8");
        }
        body("Wrong seats, judged: 0.4% → 2.1%", 90, 112, 32);
        body("API errors 0.1%", 90, 510, 28, "#bdb3a8");
        if (back !== null) body(`BACK ON v8 · ${clockText(back)}`, 360, 510, 28, "#5fe08a");
        stamp(screenState.paged !== null ? `PAGED ${clockText(screenState.paged)}` : "NO PAGE", screenState.paged !== null ? "#ff3b30" : "#8a8078");
        break;
      }
      case "cohort": {
        const slice = screenState.slice;
        const caption = screenState.rollback !== null && screenState.rollback <= screenState.end ? `19:10 to the ${clockText(screenState.end)} rollback` : `19:00 to ${clockText(screenState.end)}`;
        if (!slice) { body("Not compared", 40, 260, 44, "#bdb3a8"); break; }
        if (slice.by === "random") {
          body(slice.count === 4 ? "1% of traces, kept at random" : `${slice.count} random traces`, 40, 220, 48, "#f7e3a8");
          body("0 failing · nothing stands out", 40, 300, 38, "#bdb3a8");
          break;
        }
        const table = cohortsFor(screenState.end, screenState.rollback);
        const cohort = cohortOf(slice.by, table);
        body(`by ${cohort.label.toLowerCase()} · ${caption}`, 40, 130, 30, "#bdb3a8");
        const share = (row: { failed: number; conversations: number }) => row.conversations ? row.failed / row.conversations : 0;
        const top = Math.max(...cohort.rows.map(share), .05);
        cohort.rows.forEach((row, index) => {
          const y = 170 + index * 105;
          const bar = Math.max(8, share(row) / top * 520);
          g.fillStyle = row.value === slice.value ? "#ff3b30" : "#d9a441";
          g.fillRect(330, y, bar, 64);
          body(row.label, 30, y + 44, 30);
          body(`${rate(row.failed, row.conversations)} of ${about(row.conversations).toLocaleString("en-US")}`, 345 + bar, y + 46, 30, "#f7e3a8");
        });
        break;
      }
      case "summary":
        body("What the failing traces share:", 40, 190, 36, "#bdb3a8");
        body("“Guests asking about accessible seats.”", 40, 270, 44, "#f7e3a8");
        body("Compared with: nothing", 40, 370, 34);
        body("Thousands of conversations that went fine ask the same.", 40, 430, 28, "#bdb3a8");
        break;
      case "waterfall": {
        const spans = traceSpans(screenState.row, screenState.harness);
        spans.forEach((span, index) => {
          const y = 96 + index * 64;
          g.fillStyle = span.tone === "bad" ? "#ff3b30" : span.tone === "tool" ? "#4fb37a" : span.tone === "root" ? "#7d6b5a" : "#d9a441";
          g.fillRect(400 + span.start * 5.6, y, Math.max(10, (span.end - span.start) * 5.6), 38);
          body(`${span.source} · ${span.label}`, 20, y + 28, 24);
        });
        const verdict = screenState.verdict === "isolated" ? ["Same v4 answer, five replays:", "v9 wrong 4 of 5 · v8 wrong 0 of 5"]
          : screenState.verdict === "unchanged" ? ["The fix changed the data or the model:", "the seat tool says the same, the agent is still wrong"]
          : screenState.verdict === "patched" ? ["A new prompt line, untested:", "nobody knows which layer was wrong"]
          : screenState.verdict === "harness" ? ["Same v3 answer, five replays:", "v9 wrong 5 of 5 · v8 wrong 5 of 5 · the harness cut it"]
          : ["Not replayed:", "nobody knows which layer changed it"];
        body(verdict[0], 20, 450, 30, "#f7e3a8"); body(verdict[1], 20, 494, 30, "#f7e3a8");
        if (screenState.verdict === "isolated") stamp("PROMPT v9 × TOOL v4", "#4fb37a");
        if (screenState.verdict === "harness") stamp("HARNESS CUT THE ANSWER", "#4fb37a");
        break;
      }
      case "gate":
        body("Prompt v10 · reads seat answers like v9", 40, 200, 38, "#f7e3a8");
        body(screenState.v10 === "held" ? "Tonight's seat conversations: FAILED" : "Seat conversations in the check: none", 40, 280, 36);
        stamp(screenState.v10 === "held" ? "HELD" : "SHIPPED", screenState.v10 === "held" ? "#4fb37a" : "#ff3b30");
        break;
    }
    screenTexture.needsUpdate = true;
  }

  // ---- The people: Marcus works where the latest move acts; Taylor watches the house ---------------------------------
  const marcus = residents[1] ? { actor: residents[1], from: "desk", path: [], going: "desk", arrived: 0 } as Walker : null;
  const taylor = residents[0] ? { actor: residents[0], from: "chat", path: [], going: "chat", arrived: 0 } as Walker : null;
  // The office's overhead light bars (room-scenes.ts, operations) hang between the camera and the stage, the lamp and the
  // cabinet; the house and the screen light this room, so they come down here, before the interior is batched.
  for (const child of [...room.children]) {
    const { x, y, z } = child.position;
    if (Math.abs(z + 2.07) < .01 && (Math.abs(y - 3.45) < .01 || Math.abs(y - 3.372) < .01) && [-1.77, 1.85, 4.4].some((at) => Math.abs(x - at) < .01)) room.remove(child);
  }
  if (marcus) marcus.actor.person.position.set(graph.desk.at.x, marcus.actor.person.position.y, graph.desk.at.y);
  if (taylor) { taylor.actor.person.position.set(graph.chat.at.x, taylor.actor.person.position.y, graph.chat.at.y); taylor.actor.walk(0, 0); }
  let marcusSpot: SeatsSpot | null = null;
  let taylorTalkUntil = 0;
  const lit = () => !!view && view.litFrom !== null && view.clock >= view.litFrom;

  function react(state: HouseView) {
    const latest = state.latest!;
    marcusSpot = spotOfKind[latest.kind];
    if (marcus) send(marcus, nodeOf(marcusSpot), clock);
    // A move that hurt guests: Taylor goes to row K's end to talk to one of them.
    if (latest.harm && taylor) { send(taylor, "rowK", clock); taylorTalkUntil = 0; }
  }

  function tickPeople(delta: number, time: number) {
    if (marcus) {
      const body = marcus.actor.person;
      // With the house dark and the move done a while ago, Marcus goes back to his desk.
      if (marcusSpot && !lit() && clock - marcus.arrived > 9) { marcusSpot = null; send(marcus, "desk", clock); }
      if (stride(marcus, delta, time)) {
        if (marcus.arrived > clock) marcus.arrived = clock;
        const since = clock - marcus.arrived;
        const node = marcus.going;
        turnToward(body, marcusSpot === "lamp" ? faceOf.lamp : faceOf[node] ?? faceOf.desk, delta);
        if (node === "desk") {
          // Seated, typing; now and then he turns to Taylor when she's beside him.
          if (taylor && taylor.going === "chat" && !taylor.path.length && Math.floor(clock / 6) % 2 === 0) marcus.actor.act("Sitting_Talking_Loop", .67);
          else marcus.actor.sit(.67);
        } else if (node === "switch" && since < 1.6) marcus.actor.work(time * 7, "general");
        else if ((node === "cabinet" || node === "gate") && since < 1.6) { marcus.actor.walk(0, 0); marcus.actor.act("Interact"); }
        else if (node === "screen" || node === "house") { if (Math.floor((clock + body.id) / 3.4) % 3 === 2) marcus.actor.walk(0, 0); else marcus.actor.work(time * 4.2, "general"); }
        else if (Math.floor(clock / 3) % 2 === 0) marcus.actor.work(time * 5.6, "type");
        else marcus.actor.walk(0, 0);
      }
    }
    if (taylor) {
      const home = lit() ? "front" : "chat";
      if (taylor.going !== "rowK" && taylor.going !== home && !taylor.path.length) send(taylor, home, clock);
      if (stride(taylor, delta, time)) {
        if (taylor.arrived > clock) { taylor.arrived = clock; if (taylor.going === "rowK") taylorTalkUntil = clock + 2.4; }
        turnToward(taylor.actor.person, faceOf[taylor.going] ?? faceOf.front, delta);
        if (taylor.going === "rowK") {
          taylor.actor.walk(0, 0); taylor.actor.act("Idle_Talking_Loop");
          if (clock > taylorTalkUntil) send(taylor, home, clock);
        } else if (taylor.going === "chat") { taylor.actor.walk(0, 0); if (Math.floor(clock / 6) % 2 === 0) taylor.actor.act("Idle_Talking_Loop"); }
        // Watching the house from the back: still for a moment, then a word into her radio.
        else { taylor.actor.walk(0, 0); if (Math.floor((clock + 2) / 5) % 3 === 0) taylor.actor.act("Idle_Talking_Loop"); }
      }
    }
  }

  function apply(state: SeatsScene | null) {
    view = state;
    paintSeats(state ? house.map((seat) => ({ dark: ".", ok: "o", wrong: "x", dim: "-" } as const)[seatLook(seat, state)]).join("") : ".".repeat(count));
    drawScreen(state);
    const exposed = state?.exposed ?? 0;
    cards.forEach((card, index) => { card.visible = index < exposed * 3; });
    crate.visible = !!state?.v10;
    if (state?.v10) crate.position.copy(state.v10 === "held" ? heldAt : shippedAt);
    arm.rotation.z = state?.v10 === "shipped" ? Math.PI / 2 : 0;
    (armBar.material as THREE.MeshStandardMaterial).emissive.set(state?.v10 === "held" ? "#ff3a2a" : "#5fe08a");
    (armBar.material as THREE.MeshStandardMaterial).emissiveIntensity = state?.v10 ? 1.2 : 0;
    if (state?.latest && state.latest.id !== latestId) {
      latestId = state.latest.id;
      flashUntil = performance.now() + 1400;
      flashHarm = state.latest.harm;
      movedAt = performance.now();
      react(state);
    }
    if (!state?.latest) { latestId = -1; marcusSpot = null; }
  }
  apply(null);

  return {
    set(state: RoomReaction | null) { apply((state?.seats as SeatsScene | undefined) ?? null); },
    // The camera comes in on where the latest move acts, then settles back on the house.
    focus: () => {
      if (view?.follow === "house") return new THREE.Vector3(...seatsPoint("house"));
      if (!view?.latest) return null;
      const near = view.hold ?? performance.now() - movedAt < 2500;
      return new THREE.Vector3(...(near ? frameOf(view.latest.kind) : seatsPoint("house")));
    },
    zoom: 1.6,
    drivesResidents: residents.length >= 2,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      const now = performance.now();
      tickPeople(delta, time);
      const lampMaterial = lamp.material as THREE.MeshStandardMaterial;
      lampMaterial.emissiveIntensity = view?.alarm ? 1.8 + Math.sin(time * 8) * 1.2 : 0;
      (leakLamp.material as THREE.MeshStandardMaterial).emissiveIntensity = view?.exposed ? 1.4 + Math.sin(time * 6) * .6 : 0;
      // The switch eases to the prompt that's live at the board's clock.
      const live = view ? promptAt(view, view.clock) : "v8";
      leverAngle += ((live === "v9" ? -.5 : .5) - leverAngle) * Math.min(1, delta * 3);
      lever.rotation.z = leverAngle;
      (promptLamps[0].material as THREE.MeshStandardMaterial).emissiveIntensity = live === "v8" ? 1.6 : 0;
      (promptLamps[1].material as THREE.MeshStandardMaterial).emissiveIntensity = live === "v9" ? 1.6 : 0;
      const rim = screenRim.material as THREE.MeshStandardMaterial;
      rim.emissive.set(flashHarm ? "#ff3a2a" : "#ffd36a");
      rim.emissiveIntensity = now < flashUntil ? 2 + Math.sin(time * 14) : 0;
      if (wrongSeats.length) {
        // Wrong seats throb so a handful of red seats reads across the room.
        const glow = .72 + Math.sin(last * 5) * .28;
        pulse.copy(lookColors.wrong).multiplyScalar(glow);
        for (const index of wrongSeats) {
          if (looks[index] !== "x") continue;
          cushions.setColorAt(index, pulse);
          backs.setColorAt(index, pulse);
        }
        cushions.instanceColor!.needsUpdate = true;
        backs.instanceColor!.needsUpdate = true;
      }
    },
  };
}
