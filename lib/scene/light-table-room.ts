// Maplewood School's front office as a light table (components/light-table-desk.tsx drives it through
// RoomReaction.lighttable). In the middle of the room stands a tilted, lit light table with the eight papers in the
// office's Claude Project spread on it (this year's bulletin, last year's bulletin, the newsletter draft, Claude's old
// drafts, the contractor's letter, the facilities email, the Late request policy, Felicia's decision notes), each with its
// header and stamp in one ink: the room never says which paper counts, only the stamp does. Claude's reply is a
// translucent sheet headed with the source Claude named; it arrives laid on that paper, and the paper's cell shows what
// laying it there looks like, line by line: the words lined up and glowing, a doubled ghost (May 19 over May 24), the
// paper's own "not set" line (SAYS NOT SET), nothing beneath, or the policy's rule (ONLY FELICIA DECIDES · SEE HER NOTES).
// Every paper the sheet has been tried on keeps a small tag of what it showed, so the comparison stays in the room.
// The people work the mission: by hand, Jordan walks from the counter to the table when a reply comes up, picks it up,
// leans in on each lay and steps back when you answer; for the checklist and enrollment week he goes back to the counter
// and two office aides work the table, taking each reply from Claude's tray, laying it and passing it on. Felicia walks
// to her desk when the desk opens; she picks up and reads each reply that lands in her stack, and turns to any family
// that comes to her desk with an answer she never gave. After each decision the family's day plays out: through the
// enrollment office door (right), to the shut door under a plate of the days they were told, to the inner
// doorway for a reopening nobody set, to Felicia's desk, or to the callback bench. Held replies stack on Felicia's desk
// (the stack's height is her minutes); replies sent back pile in Claude's tray. While a checklist page is open, the paper
// or place it is about is outlined.
// The school room's furniture (lib/scene/mission-interior.ts "school", room-scenes.ts reception()): the front office
// counter at (−3.55, −1.37) 4.2 × 1.4; record cabinets at x −6.75…−4.7 on the back wall; the notice wall at x .55–5.55,
// z −4.04; waiting benches at z 2.02 (x 1.8, 3.95) and z 2.65 (x ±2.7, ±4.5); the reactions' callback bench at (.25, −2.75)
// with its CALLBACKS post at (1.6, −2.75); the residents Jordan at (−4.35, −2.62) and Felicia at (−2.55, −2.7), whom this
// room walks itself (drivesResidents). Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { MissionRoom, RoomResident } from "./mission-rooms";
import { dressedFromPortrait } from "./portrait-looks";
import type { RoomReaction } from "./room-reactions";
import { Routine } from "./routine";
import type { Stop } from "./routine";
import type { LightTableScene, Overlay } from "../missions/light-table";
import { deskPapers, paperOf } from "../missions/packs/enrollment-table";

export type { LightTableScene };

const floor = .31;
const plum = "#2b2233";
const magenta = "#d6187a";
const lime = "#c8ff3a";
/** The light table: centre, lit surface size, tilt toward the camera. */
const tableAt = new THREE.Vector3(2.6, 1.15, -.95);
const surface = { width: 2.9, depth: 1.42, tilt: .55 };
/** Felicia's desk at the back right, between the table and the enrollment office door; she stands behind it facing the
 *  room. It sits behind the table's front edge so it stays above the conversation box at 1440×900, by hand (the camera on
 *  the table) and in the room's overview (results, the checklist, enrollment week). */
const desk = { x: 4.75, z: -2.6 };
/** The enrollment office door at the back right, turned toward the camera. */
const door = { x: 6.3, z: -3.1, turn: .45 };
/** The inner doorway where families wait on the back wall, left of the callback bench. */
const repairs = { x: -1.15, z: -4.75 };
/** Claude's tray for replies sent back, at the table's front left. */
const trayAt = { x: .45, z: -.25 };
const entry = new THREE.Vector2(-.6, 6.0);
const hall = new THREE.Vector2(-.6, 1.2);

/** Points in the room the desk pins labels to (where an answer would act). */
export const lightTablePoint = (place: "felicia" | "tray" | "table" | "door" | "repairs"): readonly [number, number, number] => {
  switch (place) {
    case "felicia": return [desk.x, 1.25, desk.z];
    case "tray": return [trayAt.x, 1.2, trayAt.z];
    case "table": return [tableAt.x, tableAt.y + .5, tableAt.z];
    case "door": return [door.x, 2.4, door.z];
    case "repairs": return [repairs.x, 2.4, repairs.z];
  }
};

function wrap(g: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > width && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function badgeTexture(symbol: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d")!;
  g.fillStyle = color;
  g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.fill();
  g.lineWidth = 8; g.strokeStyle = "#fffaf0"; g.stroke();
  g.fillStyle = "#fffaf0"; g.font = "bold 74px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(symbol, 64, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true });
}

/** A canvas on a plane in the scene, redrawn only when its key changes. */
function plate(scene: THREE.Object3D, width: number, height: number, pixels: [number, number], transparent = false) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = pixels;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, transparent, depthWrite: !transparent }));
  mesh.castShadow = false;
  scene.add(mesh);
  let drawn = "";
  return {
    mesh,
    draw(key: string, paint: (g: CanvasRenderingContext2D, width: number, height: number) => void) {
      if (key === drawn) return;
      drawn = key;
      const g = canvas.getContext("2d")!;
      g.clearRect(0, 0, canvas.width, canvas.height);
      paint(g, canvas.width, canvas.height);
      texture.needsUpdate = true;
    },
  };
}

/** Spots in front of something facing `turn` (0 faces +z): rows `from` and further out, spread sideways. */
function spotsBefore(x: number, z: number, turn: number, count: number, from = 1.0) {
  const out = new THREE.Vector2(Math.sin(turn), Math.cos(turn));
  const side = new THREE.Vector2(Math.cos(turn), -Math.sin(turn));
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / 3), column = index % 3 - 1;
    return new THREE.Vector2(x + out.x * (from + row * .6) + side.x * (column * .6 + row * .2), z + out.y * (from + row * .6) + side.y * (column * .6 + row * .2));
  });
}

const tagWord: Record<Overlay, string> = { same: "LINES UP", different: "DOUBLED", unset: "NOT SET", silent: "NOTHING", rule: "RULE" };

export function buildLightTableRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []): MissionRoom {
  const frame = kit.material(plum);
  const steel = kit.material("#4a4452");
  const wood = kit.material("#b08b64");
  const signPlum: [string, string] = [plum, "#f6f1ff"];
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const v = (x: number, z: number) => new THREE.Vector2(x, z);

  // ---- The light table: legs, a plum frame tilted toward the room, and the lit surface. ----------------------------
  const slope = new THREE.Vector3(0, Math.sin(surface.tilt), -Math.cos(surface.tilt));
  const backY = tableAt.y + slope.y * surface.depth / 2, frontY = tableAt.y - slope.y * surface.depth / 2;
  const backZ = tableAt.z + slope.z * surface.depth / 2, frontZ = tableAt.z - slope.z * surface.depth / 2;
  for (const dx of [-1.42, 1.42]) {
    kit.box(room, [tableAt.x + dx, (floor + frontY) / 2, frontZ - .05], [.09, frontY - floor, .09], steel);
    kit.box(room, [tableAt.x + dx, (floor + backY) / 2, backZ + .05], [.09, backY - floor, .09], steel);
    kit.box(room, [tableAt.x + dx, floor + .25, tableAt.z], [.07, .07, frontZ - backZ], steel);
  }
  const tilted = kit.group(room, [tableAt.x, tableAt.y, tableAt.z]);
  tilted.rotation.x = -Math.PI / 2 + surface.tilt;
  kit.box(tilted, [0, 0, -.06], [surface.width + .2, surface.depth + .2, .1], frame, true);
  kit.box(tilted, [0, -surface.depth / 2 - .07, .02], [surface.width + .1, .05, .06], kit.material("#d9d2e6"));
  kit.sign(room, "LIGHT TABLE", [tableAt.x, frontY - .2, frontZ + .06], 1.1, signPlum);
  // The lit surface and the sheet ride the same tilt, in the scene (they change).
  const lit = new THREE.Group();
  lit.position.copy(tableAt);
  lit.rotation.x = tilted.rotation.x;
  scene.add(lit);
  const tableFace = plate(lit, surface.width, surface.depth, [2048, 1004]);
  tableFace.mesh.position.z = .005;
  // A soft glow off the table onto the frame and the people near it.
  const glow = new THREE.PointLight("#f2f6ff", 3, 3.2, 2);
  glow.position.set(tableAt.x, tableAt.y + .9, tableAt.z + .2);
  scene.add(glow);
  const columns = 4, rows = 2;
  const cellOf = (index: number) => ({ col: index % columns, row: Math.floor(index / columns) });
  const cellCentre = (index: number) => {
    const { col, row } = cellOf(index);
    return new THREE.Vector3(-surface.width / 2 + (col + .5) * surface.width / columns, surface.depth / 2 - (row + .5) * surface.depth / rows, .02);
  };
  const sheetFace = plate(lit, .64, .6, [512, 480], true);
  sheetFace.mesh.visible = false;
  const hover = new THREE.Vector3(0, 0, .38);
  const sheetTarget = hover.clone();
  // While the sheet hovers (not yet laid), its shadow on the table and a slow bob say it is lifted, not lying on the
  // papers it happens to be over.
  const sheetShadow = new THREE.Mesh(new THREE.PlaneGeometry(.64, .6), new THREE.MeshBasicMaterial({ color: "#1d1a24", transparent: true, opacity: .22, depthWrite: false, toneMapped: false }));
  sheetShadow.position.set(hover.x + .05, hover.y - .07, .012);
  sheetShadow.visible = false;
  lit.add(sheetShadow);
  let hovering = false;

  // ---- Felicia's desk, her stack and its minutes. --------------------------------------------------------------------
  kit.box(room, [desk.x, .69, desk.z], [1.45, .08, .72], wood, true);
  for (const dx of [-.64, .64]) kit.box(room, [desk.x + dx, .5, desk.z], [.08, .38, .64], wood);
  kit.box(room, [desk.x - .45, .78, desk.z - .1], [.34, .06, .26], kit.material("#e9c46a"), true);
  kit.sign(room, "FELICIA GRANT · TO DECIDE", [desk.x, .5, desk.z + .37], 1.25, signPlum);
  const stack = new THREE.Mesh(new THREE.BoxGeometry(.42, 1, .3), new THREE.MeshStandardMaterial({ color: "#f7f4ee" }));
  stack.position.set(desk.x + .2, .73, desk.z);
  stack.visible = false;
  scene.add(stack);
  const stackEdge = new THREE.Mesh(new THREE.BoxGeometry(.43, 1, .02), new THREE.MeshStandardMaterial({ color: magenta }));
  stackEdge.position.set(desk.x + .2, .73, desk.z + .15);
  stackEdge.visible = false;
  scene.add(stackEdge);
  const stackPlate = plate(scene, .9, .3, [384, 128]);
  stackPlate.mesh.position.set(desk.x + .2, 1.1, desk.z + .42);
  const people = new THREE.Group();
  scene.add(people);

  // ---- The enrollment office door, back right: a frame, a door leaf on its hinge, a lamp, the plate of shut days. ------
  const doorGroup = kit.group(room, [door.x, 0, door.z], door.turn);
  for (const dx of [-.7, .7]) kit.box(doorGroup, [dx, 1.3, 0], [.16, 2.0, .2], steel, true);
  kit.box(doorGroup, [0, 2.38, 0], [1.56, .18, .22], steel, true);
  kit.box(doorGroup, [0, 1.3, -.12], [1.4, 2.0, .04], kit.material("#3a3442"));
  kit.sign(doorGroup, "ENROLLMENT OFFICE", [0, 2.66, .02], 1.5, signPlum);
  const hinge = new THREE.Group();
  hinge.position.set(door.x + Math.cos(door.turn) * -.6, 0, door.z - Math.sin(door.turn) * -.6);
  hinge.rotation.y = door.turn;
  scene.add(hinge);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.94, .06), new THREE.MeshStandardMaterial({ color: "#7d6b8f" }));
  leaf.position.set(.6, 1.28, .02);
  hinge.add(leaf);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshStandardMaterial({ color: "#d9c27a" }));
  knob.position.set(1.08, 1.2, .07);
  hinge.add(knob);
  const doorLamp = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), new THREE.MeshStandardMaterial({ color: "#333", emissive: "#ff3b24", emissiveIntensity: 0 }));
  doorLamp.position.set(door.x + Math.cos(door.turn) * .85, 2.2, door.z - Math.sin(door.turn) * .85 + .1);
  scene.add(doorLamp);
  const shutPlate = plate(scene, 1.5, .5, [600, 200]);
  shutPlate.mesh.position.set(door.x + Math.sin(door.turn) * .14, 3.15, door.z + Math.cos(door.turn) * .14);
  shutPlate.mesh.rotation.y = door.turn;
  const doorFront = new THREE.Vector2(door.x + Math.sin(door.turn) * .9, door.z + Math.cos(door.turn) * .9);
  const doorThrough = new THREE.Vector2(door.x - Math.sin(door.turn) * .8, door.z - Math.cos(door.turn) * .8);

  // ---- The inner doorway where families wait for a day nobody set. It carries no sign of its own (a sign naming it
  // would name an answer while the learner decides); the plate beside it shows only once a family is waiting there, with
  // what they were told. Families wait here whatever they asked about (a repair, picture day, orientation).
  kit.box(room, [repairs.x - .65, 1.3, repairs.z], [.16, 2.0, .2], steel, true);
  kit.box(room, [repairs.x + .65, 1.3, repairs.z], [.16, 2.0, .2], steel, true);
  kit.box(room, [repairs.x, 2.38, repairs.z], [1.46, .18, .22], steel, true);
  kit.box(room, [repairs.x, 1.3, repairs.z - .12], [1.2, 2.0, .04], kit.material("#5b5560"));
  const waitPlate = plate(scene, 1.3, .5, [520, 200]);
  waitPlate.mesh.position.set(repairs.x + 1.25, 1.75, repairs.z + .2);

  // ---- Claude's tray, for replies sent back. ---------------------------------------------------------------------------
  kit.box(room, [trayAt.x, .62, trayAt.z], [.08, .62, .08], steel);
  kit.box(room, [trayAt.x, floor + .02, trayAt.z], [.42, .04, .42], steel);
  kit.box(room, [trayAt.x, .95, trayAt.z], [.62, .05, .46], frame, true);
  kit.sign(room, "BACK TO CLAUDE", [trayAt.x, .74, trayAt.z + .25], .85, signPlum);
  const redraftPile = new THREE.Mesh(new THREE.BoxGeometry(.46, 1, .32), new THREE.MeshStandardMaterial({ color: "#dbe9ff", transparent: true, opacity: .85 }));
  redraftPile.position.set(trayAt.x, 1.0, trayAt.z);
  redraftPile.visible = false;
  scene.add(redraftPile);

  // ---- The place an open checklist page is about, ringed on the floor (papers are outlined on the table). --------------
  const ring = new THREE.Mesh(new THREE.RingGeometry(.55, .7, 40), new THREE.MeshBasicMaterial({ color: "#f2c500", transparent: true, opacity: .8, side: THREE.DoubleSide, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  scene.add(ring);
  const ringAt: Record<string, THREE.Vector2> = { repairs: v(repairs.x, repairs.z + .9), felicia: v(desk.x, desk.z), tray: v(trayAt.x, trayAt.z) };

  // ---- Families: crowds where they ended up, and walkers on their way. -----------------------------------------------
  const coats = ["#b0603e", "#5f8f5b", "#4f7fa3", "#8a6a3a", "#a34f6a", "#6f8f86", "#9a7f3a", "#5c6f8f", "#7a5c8f", "#c98a4a", "#4f8a7a"];
  const skins = ["#e0b48f", "#8a5a3c", "#c48b68", "#f0c9a6", "#a8714f"];
  const hairs = ["#2a211c", "#6b4a2f", "#1f1a17", "#8a5a2b"];
  let figures = 0;
  const figure = () => { const index = figures++; return makePerson(kit, people, [coats[index % coats.length], skins[index % skins.length], hairs[index % hairs.length]], .92 + (index % 3) * .04, index % 7); };
  const marks = { red: badgeTexture("!", "#d8402b"), amber: badgeTexture("?", "#c98a12"), wait: badgeTexture("…", "#7a5c8f") };
  const crowd = (spots: THREE.Vector2[], face: THREE.Vector2, mark: THREE.SpriteMaterial) => spots.map((spot) => {
    const actor = figure();
    actor.person.position.set(spot.x, floor, spot.y);
    actor.person.rotation.y = Math.atan2(face.x - spot.x, face.y - spot.y);
    actor.person.visible = false;
    const badge = new THREE.Sprite(mark);
    badge.scale.set(.34, .34, 1);
    badge.position.set(spot.x, 2.05, spot.y);
    badge.visible = false;
    scene.add(badge);
    return { actor, badge, spot };
  });
  const crowds = {
    shut: crowd(spotsBefore(door.x, door.z, door.turn, 6, 1.0), new THREE.Vector2(door.x, door.z), marks.red),
    waiting: crowd(spotsBefore(repairs.x, repairs.z, 0, 5, 1.05), new THREE.Vector2(repairs.x, repairs.z), marks.wait),
    // In front of the desk and a little to its right, clear of the table's back corner.
    unwound: crowd(spotsBefore(desk.x + .45, desk.z, 0, 4, .85), new THREE.Vector2(desk.x, desk.z), marks.red),
    callback: crowd([[-.45, -2.2], [.15, -2.2], [.75, -2.2], [-.15, -1.6], [.45, -1.6]].map(([x, z]) => new THREE.Vector2(x, z)), new THREE.Vector2(.25, -2.75), marks.amber),
  };
  type Place = keyof typeof crowds;
  type Walker = { actor: ReturnType<typeof makePerson>; path: THREE.Vector2[]; leg: number; along: number; place: Place | "through"; slot: number; active: boolean };
  const walkers: Walker[] = [0, 1].map(() => {
    const actor = figure();
    actor.person.visible = false;
    return { actor, path: [], leg: 0, along: 0, place: "through", slot: -1, active: false };
  });
  const routesTo: Record<Place | "through", THREE.Vector2[]> = {
    through: [new THREE.Vector2(2.6, .9), new THREE.Vector2(4.55, .05), doorFront, doorThrough],
    shut: [new THREE.Vector2(2.6, .9), new THREE.Vector2(4.55, .05)],
    unwound: [new THREE.Vector2(2.6, .9), new THREE.Vector2(4.55, .05), new THREE.Vector2(4.6, -1.05)],
    waiting: [new THREE.Vector2(-1.1, .4), new THREE.Vector2(-1.1, -2.6)],
    callback: [new THREE.Vector2(-.3, -.6)],
  };

  // ---- The people who work the room. ------------------------------------------------------------------------------------
  // Jordan and Felicia are the room's residents (the ones you can talk to); if the interior gives none, the room makes them.
  const jordan = residents[0] ?? makePerson(kit, people, ["#d9a441", "#f0c3a0", "#a4532c"], 1, 2, 1, dressedFromPortrait("jordan", "Jordan Chen"));
  const felicia = residents[1] ?? makePerson(kit, people, ["#7a4a6e", "#8a5a3c", "#1f1a17"], 1.0, 3, 1, dressedFromPortrait(undefined, "Felicia Grant"));
  const tableFront = v(tableAt.x, frontZ);
  // Jordan's day at the counter: typing replies, a file from the cabinets, a word across the counter.
  const jordanRound: Stop[] = [
    { at: v(-4.35, -2.62), face: v(-4.35, -1.2), activity: "type", seconds: [8, 12] },
    { at: v(-5.7, -3.7), face: v(-5.7, -4.6), activity: "browse", seconds: [5, 8] },
    { at: v(-3.3, -2.55), face: v(-3.3, -1.0), activity: "work", seconds: [6, 9] },
  ];
  // By hand he works at the table's left end, beside Claude's tray, where the box never covers him.
  const toTable = [v(-1.25, -2.4), v(0, -1.0)];
  const jordanAtTable: Stop = { at: v(.75, -.95), face: v(2.0, -.95), via: toTable, activity: "work", seconds: [999, 999] };
  const jordanAtTableNear: Stop = { ...jordanAtTable, via: undefined };
  const jordanBack: Stop = { at: v(1.1, .35), face: v(2.6, frontZ), activity: "talk", seconds: [999, 999] };
  const jordanHome: Stop = { at: v(-4.35, -2.62), face: v(-4.35, -1.2), via: [v(0, -1.0), v(-1.25, -2.4)], activity: "type", seconds: [999, 999] };
  // Felicia's: at her place behind the counter, until a desk opens; then at her own desk by the table.
  const feliciaRound: Stop[] = [
    { at: v(-2.55, -2.7), face: v(-2.55, -1.2), activity: "type", seconds: [10, 14] },
    { at: v(-2.1, -3.4), face: v(-1.2, -3.4), activity: "work", seconds: [5, 7] },
  ];
  // Behind the table (in view above the box) and round the desk's left end (it stands between the table and the door).
  const toDesk = [v(-1.3, -2.4), v(1.0, -1.95), v(3.75, -2.1), v(3.75, desk.z - .65)];
  const feliciaDesk: Stop = { at: v(desk.x, desk.z - .65), face: v(desk.x, desk.z + 1.5), via: toDesk, activity: "type", seconds: [999, 999] };
  const feliciaDeskNear: Stop = { ...feliciaDesk, via: undefined };
  const feliciaHome: Stop = { at: v(-2.55, -2.7), face: v(-2.55, -1.2), via: [...toDesk].reverse().slice(1), activity: "type", seconds: [999, 999] };
  const jordanDay = new Routine(jordan, jordanRound, 0, 13);
  const feliciaDay = new Routine(felicia, feliciaRound, 0, 31);
  // The two office aides who check replies by the learner's checklist (stages 2 and 3): school staff, at the table's
  // front, one by Claude's tray and one toward Felicia's desk.
  const aides = [0, 1].map((index) => {
    const actor = makePerson(kit, people, index ? ["#4f7fa3", "#c48b68", "#2a211c"] : ["#6f8f86", "#f0c9a6", "#6b4a2f"], .97 + index * .03, 3 + index * 2, 1,
      dressedFromPortrait(undefined, `Office aide ${index + 1}`));
    actor.person.visible = false;
    const post: Stop = index === 0
      ? { at: v(1.55, .4), face: v(1.9, frontZ), activity: "work", seconds: [6, 9] }
      : { at: v(3.7, .4), face: v(3.3, frontZ), activity: "work", seconds: [6, 9] };
    const aside: Stop = index === 0
      ? { at: v(.95, .35), face: v(trayAt.x, trayAt.z), activity: "browse", seconds: [3, 5] }
      : { at: v(4.5, -.2), face: v(desk.x, desk.z), activity: "talk", seconds: [3, 5] };
    return { actor, post, day: new Routine(actor, [post, aside], 0, 41 + index * 17), beat: { until: 0, start: 0, face: tableFront.clone() } };
  });
  let jordanAway = false, feliciaAway = false;
  let jordanBeat = { kind: "idle" as "idle" | "pickup" | "lean", until: 0 };
  let feliciaBeat = { kind: "idle" as "idle" | "pickup" | "talk", until: 0 };
  let lastSheet = "", lastPaper: string | null = null;
  let nextAide = 0;

  let state: LightTableScene | null = null;
  let latestId = -1;
  let nextWalker = 0;
  let doorOpenUntil = 0;
  let last = 0;
  let clock = 0;

  const placeOf = (fate: string): Place | "through" | null =>
    fate === "through" ? "through" : fate === "shut" || fate === "waiting" || fate === "unwound" || fate === "callback" ? fate : null;
  const countOf = (scene: LightTableScene | null, place: Place) =>
    !scene ? 0 : place === "shut" ? scene.shut.length : place === "waiting" ? scene.waiting.length : scene[place];
  const destinationOf = (fate: string) => fate === "held" || fate === "unwound" ? v(desk.x, desk.z) : fate === "redraft" ? v(trayAt.x, trayAt.z)
    : fate === "waiting" ? v(repairs.x, repairs.z) : fate === "callback" ? v(.25, -2.75) : v(door.x, door.z);

  function showCrowds() {
    for (const place of Object.keys(crowds) as Place[]) {
      const count = countOf(state, place);
      crowds[place].forEach(({ actor, badge }, index) => {
        const coming = walkers.some((walker) => walker.active && walker.place === place && walker.slot === index);
        actor.person.visible = index < count && !coming;
        badge.visible = actor.person.visible;
      });
    }
  }

  function startWalker(place: Place | "through") {
    const walker = walkers[nextWalker];
    nextWalker = (nextWalker + 1) % walkers.length;
    const slot = place === "through" ? -1 : Math.max(0, Math.min(crowds[place].length - 1, countOf(state, place) - 1));
    walker.place = place;
    walker.slot = slot;
    walker.path = [entry, hall, ...routesTo[place], ...(place === "through" ? [] : [crowds[place][slot].spot])];
    walker.leg = 0; walker.along = 0; walker.active = true;
    walker.actor.person.position.set(entry.x, floor, entry.y);
    walker.actor.person.visible = true;
  }
  function finishWalker(walker: Walker) {
    walker.active = false;
    walker.actor.person.visible = false;
  }

  function band(g: CanvasRenderingContext2D, claim: NonNullable<LightTableScene["sheet"]>["lines"][number], x: number, y: number, w: number, h: number, small: boolean) {
    const big = small ? 36 : 50, label = small ? 20 : 24, labelY = small ? h - 12 : h - 14;
    if (claim.overlay === "same") {
      g.save(); g.shadowColor = lime; g.shadowBlur = 40; g.fillStyle = "#efffb8"; g.fillRect(x, y, w, h); g.restore();
      g.fillStyle = "#1d2a00"; g.font = `bold ${big}px Georgia, serif`; g.fillText(claim.value, x + 16, y + big + 6, w - 32);
      g.font = `bold ${label}px Inter, Arial, sans-serif`; g.fillText("LINES UP", x + 16, y + labelY);
    } else if (claim.overlay === "different") {
      g.fillStyle = "#fde3f1"; g.fillRect(x, y, w, h);
      g.save(); g.globalAlpha = .7; g.fillStyle = magenta; g.shadowColor = magenta; g.shadowBlur = 10; g.font = `bold ${big}px Georgia, serif`;
      g.fillText(claim.ghost ?? "", x + 26, y + big + 16, w - 44); g.restore();
      g.fillStyle = "#1f1a26"; g.font = `bold ${big}px Georgia, serif`; g.fillText(claim.value, x + 16, y + big + 4, w - 32);
      g.fillStyle = magenta; g.font = `bold ${label}px Inter, Arial, sans-serif`; g.fillText("DOUBLED", x + 16, y + labelY);
    } else if (claim.overlay === "unset") {
      // The paper speaks of it and says no day is set: its own words, quoted small.
      g.fillStyle = "#e9e2cf"; g.fillRect(x, y, w, h);
      g.fillStyle = "#5c5238"; g.font = `bold ${small ? 26 : 30}px Inter, Arial, sans-serif`; g.fillText("SAYS NOT SET", x + 16, y + (small ? 30 : 40));
      g.font = `${small ? 17 : 21}px Inter, Arial, sans-serif`;
      wrap(g, (claim.beneath ?? "").toUpperCase(), w - 32).slice(0, small ? 1 : 2).forEach((text, row) => g.fillText(text, x + 16, y + (small ? 56 : 72) + row * 26));
    } else if (claim.overlay === "rule") {
      g.fillStyle = "#ffe7b3"; g.fillRect(x, y, w, h);
      g.fillStyle = "#5a3a00"; g.font = `bold ${small ? 28 : 36}px Georgia, serif`; g.fillText("ONLY FELICIA DECIDES", x + 16, y + (small ? 36 : 58), w - 32);
      g.font = `bold ${label}px Inter, Arial, sans-serif`; g.fillText("SEE HER NOTES", x + 16, y + labelY);
    } else {
      g.fillStyle = "#2a2633"; g.fillRect(x, y, w, h);
      g.fillStyle = "#a49cb3"; g.font = `bold ${small ? 24 : 30}px Inter, Arial, sans-serif`; g.fillText("NOTHING BENEATH", x + 16, y + h / 2 + 10);
    }
  }

  function drawTable(scene: LightTableScene | null) {
    const sheet = scene?.sheet ?? null;
    const view = scene?.view ?? null;
    const key = JSON.stringify([sheet ? [sheet.id, sheet.paper, sheet.lines.map(({ overlay }) => overlay), sheet.tried] : null, view]);
    tableFace.draw(key, (g, width, height) => {
      // The lit surface: cool white with a faint grid, brightest in the middle.
      const light = g.createRadialGradient(width / 2, height / 2, 80, width / 2, height / 2, width * .7);
      light.addColorStop(0, "#ffffff"); light.addColorStop(1, "#dfe6f2");
      g.fillStyle = light; g.fillRect(0, 0, width, height);
      g.fillStyle = "#c9d2e2"; for (let x = 0; x < width; x += 64) g.fillRect(x, 0, 1, height); for (let y = 0; y < height; y += 64) g.fillRect(0, y, width, 1);
      const cellW = width / columns, cellH = height / rows;
      const tints: Record<string, string> = { bulletin: "#ffffff", template: "#f4ead0", newsletter: "#eeeeee", "last-term": "#ece6f6", contractor: "#fbf6ea", email: "#f7f9fb", policy: "#ffffff", notes: "#eef6e6" };
      deskPapers.forEach((paper, index) => {
        const { col, row } = cellOf(index);
        const x = col * cellW + 18, y = row * cellH + 18, w = cellW - 36, h = cellH - 36;
        g.save();
        g.shadowColor = "#8d97ab"; g.shadowBlur = 14;
        g.fillStyle = tints[paper.id] ?? "#ffffff"; g.fillRect(x, y, w, h);
        g.restore();
        g.fillStyle = "#1f1a26"; g.font = "bold 40px Georgia, 'Times New Roman', serif"; g.textAlign = "left";
        wrap(g, paper.title, w - 36).slice(0, 2).forEach((text, line) => g.fillText(text, x + 18, y + 52 + line * 44));
        // The stamp, as the paper bears it. One ink for every stamp: the words say who signed, the colour never does.
        g.font = "bold 26px Inter, Arial, sans-serif";
        const stamp = paper.stamp.toUpperCase();
        const stampW = Math.min(w - 36, g.measureText(stamp).width + 24);
        const ink = "#6a3e7c";
        g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(x + 18, y + 120, stampW, 42);
        g.fillStyle = ink; g.fillText(stamp, x + 30, y + 150, stampW - 24);
        g.fillStyle = "#3d3647"; g.font = "28px Georgia, 'Times New Roman', serif";
        const words = paper.rule ? [paper.rule] : paper.lines.map(({ text }) => text);
        const printed = words.flatMap((text) => wrap(g, text, w - 36)).slice(0, 8);
        printed.forEach((text, line) => g.fillText(text, x + 18, y + 200 + line * 32));
        // A checklist page about this paper: a gold dashed outline.
        if (view === paper.id) {
          // Thick enough to read at the table's size on screen (a thin dashed line vanished at 1440×900).
          g.save(); g.shadowColor = "#f2c500"; g.shadowBlur = 24; g.strokeStyle = "#e0a800"; g.lineWidth = 20; g.strokeRect(x - 10, y - 10, w + 20, h + 20); g.restore();
        }
        // Papers this sheet has been tried on keep a tag of what they showed.
        const tried = sheet?.tried.find((entry) => entry.paper === paper.id);
        if (tried && sheet?.paper !== paper.id) {
          g.font = "bold 24px Inter, Arial, sans-serif";
          const word = tagWord[tried.overlay];
          const tagW = g.measureText(word).width + 24;
          g.fillStyle = tried.overlay === "same" ? "#efffb8" : tried.overlay === "different" ? "#fde3f1" : tried.overlay === "rule" ? "#ffe7b3" : tried.overlay === "unset" ? "#e9e2cf" : "#2a2633";
          g.fillRect(x + w - tagW - 10, y + 10, tagW, 38);
          g.fillStyle = tried.overlay === "silent" ? "#d8d2e4" : tried.overlay === "different" ? magenta : "#2a2633";
          g.fillText(word, x + w - tagW + 2, y + 38);
        }
        if (sheet?.paper === paper.id) {
          // Under the laid sheet: what this paper shows beneath each claim (three-line sheets get slimmer bands).
          g.strokeStyle = "#7b5bd6"; g.lineWidth = 8; g.strokeRect(x - 4, y - 4, w + 8, h + 8);
          const three = sheet.lines.length > 2;
          const bandH = three ? 76 : 116, step = three ? 84 : 128;
          const count = Math.min(3, sheet.lines.length);
          sheet.lines.slice(0, 3).forEach((claim, line) => band(g, claim, x + 8, y + h - step * (count - line) - 6, w - 16, bandH, three));
        }
      });
    });
  }

  function drawSheet(sheet: LightTableScene["sheet"]) {
    sheetFace.mesh.visible = !!sheet;
    if (!sheet) return;
    const source = sheet.sources.length > 1 ? `SOURCES: ${sheet.sources.length} PAPERS` : `SOURCE: ${paperOf(sheet.sources[0]).short.toUpperCase()}`;
    sheetFace.draw(JSON.stringify([sheet.id, sheet.lines.map(({ text }) => text), source]), (g, width, height) => {
      g.fillStyle = "rgba(196, 226, 255, .34)"; g.fillRect(0, 0, width, height);
      g.strokeStyle = "rgba(90, 120, 170, .8)"; g.lineWidth = 6; g.strokeRect(3, 3, width - 6, height - 6);
      g.fillStyle = "#1f2a44"; g.font = "bold 32px Inter, Arial, sans-serif"; g.textAlign = "left";
      g.fillText(`CLAUDE → ${sheet.to.toUpperCase()}`, 22, 46, width - 44);
      // Claude's citation: where it looked, on the sheet itself.
      g.fillStyle = "#3b4f7a"; g.font = "bold 22px Inter, Arial, sans-serif";
      g.fillText(source, 22, 80, width - 44);
      g.fillStyle = "#1f2a44"; g.font = "28px Georgia, 'Times New Roman', serif";
      const lines = sheet.lines.flatMap(({ text }) => wrap(g, text, width - 44)).slice(0, 8);
      lines.forEach((text, row) => g.fillText(text, 22, 126 + row * 38));
    });
  }

  function drawPlates(scene: LightTableScene | null) {
    const shut = scene?.shut ?? [], waiting = scene?.waiting ?? [];
    shutPlate.mesh.visible = shut.length > 0 || (scene?.through ?? 0) > 0;
    shutPlate.draw(`${shut.join("|")}#${scene?.through ?? 0}`, (g, width, height) => {
      g.fillStyle = plum; g.fillRect(0, 0, width, height);
      g.fillStyle = "#b9f0c8"; g.font = "bold 40px Inter, Arial, sans-serif"; g.textAlign = "center";
      g.fillText(`IN ON THE RIGHT DAY · ${scene?.through ?? 0}`, width / 2, 62);
      if (shut.length) {
        g.fillStyle = "#ff6b5a"; g.font = "bold 34px Inter, Arial, sans-serif";
        g.fillText("SHUT WHEN THEY CAME:", width / 2, 118);
        g.fillText(shut.slice(-3).join(" · ").toUpperCase(), width / 2, 166, width - 30);
      }
    });
    waitPlate.mesh.visible = waiting.length > 0;
    waitPlate.draw(waiting.join("|"), (g, width, height) => {
      g.fillStyle = "#1d1a14"; g.fillRect(0, 0, width, height);
      g.fillStyle = "#f2c500"; g.font = "bold 38px Inter, Arial, sans-serif"; g.textAlign = "center";
      g.fillText("WAITING · NO DAY SET:", width / 2, 64, width - 30);
      g.font = "bold 34px Inter, Arial, sans-serif";
      g.fillText(waiting.slice(-3).join(" · ").toUpperCase(), width / 2, 128, width - 30);
    });
    const minutes = scene?.heldMinutes ?? 0;
    stackPlate.mesh.visible = (scene?.held ?? 0) > 0;
    stackPlate.draw(String(minutes), (g, width, height) => {
      g.fillStyle = plum; g.fillRect(0, 0, width, height);
      g.fillStyle = "#ffd6ec"; g.font = "bold 46px Inter, Arial, sans-serif"; g.textAlign = "center";
      g.fillText(`STACK · ${minutes} MIN`, width / 2, 82);
    });
  }

  function apply(next: LightTableScene | null) {
    state = next;
    drawTable(next);
    drawSheet(next?.sheet ?? null);
    drawPlates(next);
    const paperIndex = next?.sheet?.paper ? deskPapers.findIndex(({ id }) => id === next.sheet!.paper) : -1;
    sheetTarget.copy(paperIndex >= 0 ? cellCentre(paperIndex) : hover);
    hovering = !!next?.sheet && paperIndex < 0;
    sheetShadow.visible = hovering;
    if (reduced) sheetFace.mesh.position.copy(sheetTarget);
    // Felicia's stack: its height is her minutes on it.
    const minutes = next?.heldMinutes ?? 0;
    stack.visible = stackEdge.visible = minutes > 0;
    stack.scale.y = stackEdge.scale.y = Math.min(1.1, minutes * .02);
    stack.position.y = stackEdge.position.y = .73 + stack.scale.y / 2;
    stackPlate.mesh.position.y = Math.max(1.1, .85 + stack.scale.y + .2);
    redraftPile.visible = (next?.redraft ?? 0) > 0;
    redraftPile.scale.y = Math.min(.5, .03 + (next?.redraft ?? 0) * .05);
    redraftPile.position.y = .98 + redraftPile.scale.y / 2;
    // The place an open checklist page is about.
    const spot = next?.view ? ringAt[next.view] : undefined;
    ring.visible = !!spot;
    if (spot) ring.position.set(spot.x, floor + .02, spot.y);
    // Jordan's beats by hand: a new reply comes up (he picks it up), it's laid somewhere new (he leans in).
    const sheet = next?.mode === "hand" ? next.sheet : null;
    if (sheet && sheet.id !== lastSheet) jordanBeat = { kind: "pickup", until: clock + 1.3 };
    else if (sheet && sheet.paper !== lastPaper) jordanBeat = { kind: "lean", until: clock + 1.2 };
    lastSheet = sheet?.id ?? ""; lastPaper = sheet?.paper ?? null;
    if (next?.latest && next.latest.id !== latestId) {
      latestId = next.latest.id;
      const fate = next.latest.fate;
      const place = placeOf(fate);
      if (place && !reduced) startWalker(place);
      // Felicia reads what lands in her stack, and turns to a family sent to her with an answer she never gave.
      if (fate === "held") feliciaBeat = { kind: "pickup", until: clock + 3.2 };
      if (fate === "unwound") feliciaBeat = { kind: "talk", until: clock + 3.5 };
      // An office aide takes the reply from the tray, lays it and passes it on toward where it went.
      if (next.mode !== "hand") {
        const aide = aides[nextAide];
        nextAide = (nextAide + 1) % aides.length;
        aide.beat = { start: clock, until: clock + 3, face: destinationOf(fate) };
      }
    }
    if (!next?.latest) latestId = -1;
    if (!next) for (const walker of walkers) finishWalker(walker);
    for (const aide of aides) aide.actor.person.visible = !!next && next.mode !== "hand";
    showCrowds();
  }
  apply(null);

  const from = new THREE.Vector2();
  const to = new THREE.Vector2();
  const focusPoint = new THREE.Vector3(tableAt.x, tableAt.y - .1, tableAt.z + .25);
  // While a checklist page is open, the camera comes in on what it's about (a paper on the table, or a place).
  const viewPoint = (view: NonNullable<LightTableScene["view"]>) => view === "felicia" ? new THREE.Vector3(desk.x - .6, .9, desk.z + .6)
    : view === "repairs" ? new THREE.Vector3(repairs.x + .4, 1.1, repairs.z + 1.2) : view === "tray" ? new THREE.Vector3(trayAt.x + .9, .9, trayAt.z - .2) : focusPoint;
  const faceToward = (body: THREE.Object3D, target: THREE.Vector2, delta: number) => {
    const want = Math.atan2(target.x - body.position.x, target.y - body.position.z);
    body.rotation.y += Math.atan2(Math.sin(want - body.rotation.y), Math.cos(want - body.rotation.y)) * Math.min(1, delta * 5);
  };

  function moveResidents(delta: number, time: number) {
    // Jordan: at the table while a reply is up by hand (a step back while you read the result), at the counter otherwise.
    const byHand = state?.mode === "hand" && (!!state.sheet || state.reviewing);
    if (byHand) { jordanDay.send(state!.reviewing ? jordanBack : jordan.person.position.x > 0 ? jordanAtTableNear : jordanAtTable); jordanAway = true; }
    else if (jordanAway) {
      jordanDay.send(jordanHome);
      if (jordanDay.settled) { jordanDay.release(clock); jordanAway = false; }
    }
    const jordanBeatNow = byHand && clock < jordanBeat.until ? jordanBeat.kind : "idle";
    jordanDay.update(delta, time, clock, !byHand ? undefined : (actor) => {
      if (state?.reviewing) { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); return; }
      if (jordanBeatNow === "pickup") { actor.walk(0, 0); actor.act("PickUp_Table"); }
      else if (jordanBeatNow === "lean") { actor.walk(0, 0); actor.act("Interact"); }
      else if (Math.floor(clock / 3.4) % 3 === 2) { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
      else actor.work(time * 4.2, "general");
    });
    // Felicia: at her desk while the desk is open.
    if (state) { feliciaDay.send(felicia.person.position.x > 3 ? feliciaDeskNear : feliciaDesk); feliciaAway = true; }
    else if (feliciaAway) {
      feliciaDay.send(feliciaHome);
      if (feliciaDay.settled) { feliciaDay.release(clock); feliciaAway = false; }
    }
    const atDesk = !!state && feliciaDay.settled;
    const beat = atDesk && clock < feliciaBeat.until ? feliciaBeat.kind : "idle";
    feliciaDay.update(delta, time, clock, !atDesk ? undefined : (actor) => {
      if (beat === "pickup") {
        actor.walk(0, 0);
        if (feliciaBeat.until - clock > 2) actor.act("PickUp_Table"); else actor.work(time * 3, "general");
      } else if (beat === "talk") {
        faceToward(actor.person, v(desk.x, desk.z + 1.5), delta);
        actor.walk(0, 0); actor.act("Idle_Talking_Loop");
      } else if (Math.floor(clock / 4) % 3 === 2) actor.work(time * 3.4, "general");
      else actor.work(time * 6.5, "type");
    });
    // The aides: their own round at the table, and a beat for each reply they check.
    for (const aide of aides) {
      if (!aide.actor.person.visible) continue;
      const busy = clock < aide.beat.until;
      if (busy) aide.day.send(aide.post); else aide.day.release(clock);
      const since = clock - aide.beat.start;
      aide.day.update(delta, time, clock, !busy ? undefined : (actor) => {
        const body = actor.person;
        if (since < 1) { faceToward(body, v(trayAt.x, trayAt.z), delta); actor.walk(0, 0); actor.act("PickUp_Table"); }
        else if (since < 2.1) { faceToward(body, tableFront, delta); actor.walk(0, 0); actor.act("Interact"); }
        else { faceToward(body, aide.beat.face, delta); actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
      });
    }
  }

  return {
    set: (reaction: RoomReaction | null) => apply((reaction?.lighttable as LightTableScene | undefined) ?? null),
    // By hand, the camera comes in on the table while a reply is on it, and lets go while the result is read so the
    // family's walk is in frame. On the checklist it comes in on what the open page is about, and lets go for the run.
    focus: () => state?.mode === "hand" && state.sheet && !state.reviewing ? focusPoint
      : state?.mode === "checklist" && state.view && !state.latest ? viewPoint(state.view) : null,
    zoom: 1.5,
    drivesResidents: true,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      // The sheet glides to the paper it's laid on, or lifts to hover.
      if (hovering && !reduced) sheetTarget.z = hover.z + Math.sin(time * 1.8) * .04;
      sheetFace.mesh.position.lerp(sheetTarget, reduced ? 1 : Math.min(1, delta * 6));
      moveResidents(delta, time);
      if (ring.visible && !reduced) (ring.material as THREE.MeshBasicMaterial).opacity = .55 + Math.sin(time * 3) * .25;
      for (const walker of walkers) {
        if (!walker.active) continue;
        const person = walker.actor.person;
        if (walker.leg >= walker.path.length - 1) { finishWalker(walker); showCrowds(); continue; }
        from.copy(walker.path[walker.leg]);
        to.copy(walker.path[walker.leg + 1]);
        walker.along += delta * 2.6 / Math.max(.01, from.distanceTo(to));
        const t = Math.min(1, walker.along);
        person.position.set(from.x + (to.x - from.x) * t, floor, from.y + (to.y - from.y) * t);
        person.rotation.y = Math.atan2(to.x - from.x, to.y - from.y);
        walker.actor.walk(time * 9, 1);
        if (walker.place === "through" && walker.leg >= walker.path.length - 3) doorOpenUntil = time + .8;
        if (walker.along >= 1) { walker.leg += 1; walker.along = 0; }
      }
      // The door swings open for a family going through, and stays shut otherwise; its lamp is red while anyone stands
      // outside it on a day it was shut.
      const open = time < doorOpenUntil ? 1.35 : 0;
      hinge.rotation.y += (door.turn + open - hinge.rotation.y) * (reduced ? 1 : Math.min(1, delta * 5));
      const shut = state?.shut.length ?? 0;
      (doorLamp.material as THREE.MeshStandardMaterial).emissiveIntensity = shut ? 1.5 + (reduced ? 0 : Math.sin(time * 6) * .6) : 0;
    },
  };
}
