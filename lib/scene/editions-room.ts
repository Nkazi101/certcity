// Jefferson Market Hall's composing bench, with the bulletin's two editions (components/editions-desk.tsx drives it
// through RoomReaction.editions; brief research/mission-briefs/market-bulletin.md §3). The composing bench is the market
// desk at (1.1, −1.2). To its right, on stands facing the camera, stand two newsprint notice boards, VENDORS and STAFF,
// each showing the strips posted on it (a red stamp on a strip that does harm there). In front of the bench: Inez's tray
// on a small stand, with a lamp that lights while anything waits for her; the CUT basket; the request card on its
// lectern; and the outbox with its clock at 6 p.m. Each placed strip flies from the bench to where it went; a strip sent
// back to Claude returns to the bench's left end and a fresh copy prints out, the same words again. On the big day, at
// 6 p.m., the outbox holds the editions for Inez or sends them unsigned; on Monday morning vendors arrive where and when
// their edition told them: through the open bay of the market gate on time, outside its shut bay early or late, or at
// Dock B among the employees. Static frames go into the room (batched); everything that changes goes into the scene.
//
// The people work the mission (drivesResidents). Marta posts the editions: she walks round the bench to the board a strip
// went to and pins it, or drops it in the CUT basket. Inez owns the approval and the request: she reads what reaches her
// tray (and writes in the form signed late), rewrites the request card at its lectern, and reads a redone strip at the
// bench. At 6 p.m. Inez signs at the outbox (or is on the phone when it went out unsigned), and on Monday Marta walks to
// where the trouble is and waves people through. Between moves both keep working.
//
// The market room's furniture (lib/scene/mission-interior.ts, case "market"): desks at (−4.3, −1.2), (1.1, −1.2) and
// (4.7, 1.55), each 3.2 × 1.35; a shelf at (−4.9, −4.02); stall awnings on posts at x −5.85 and 6.06 (z −2.88 to −0.66);
// crates on the floor at (5.86, −.13) and (4.96, −.39). Inez starts at (−1.37, −.47) and Marta at (2.45, .13).
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Stop } from "./routine";
import type { Arrivals, PostedStrip } from "../missions/bulletin-request";

/** Points in the room the desk pins labels to (where each answer acts), and the camera's points. */
export const editionsPoint = {
  bench: [1.1, 1.3, -1.0], redo: [-.25, 1.3, -1.1], vendor: [3.3, 2.95, -2.4], staff: [5.0, 2.95, -2.05], both: [4.15, 2.4, -2.2],
  tray: [-.15, 1.45, .85], cut: [2.55, 1.05, 1.25], card: [-1.55, 1.55, 1.95], outbox: [1.05, 1.35, 2.45], gate: [2.6, 1.2, 4.0],
  // A camera point only: a little right of the bench, so a phone keeps the bench and both boards' labels in frame.
  readers: [1.6, 1.3, -1.1],
} as const satisfies Record<string, readonly [number, number, number]>;
export type EditionsLook = keyof typeof editionsPoint;
export type EditionsMove = "vendor" | "staff" | "both" | "inez" | "cut" | "request" | "redo";
/** Where each move lands, as a point name. */
export const landingOf: Record<EditionsMove, EditionsLook> = { vendor: "vendor", staff: "staff", both: "both", inez: "tray", cut: "cut", request: "card", redo: "redo" };

/** What the desk sends under RoomReaction.editions. */
export type EditionsScene = {
  /** The masthead's day: "Friday" or "Holiday Monday". */
  day: string;
  vendor: readonly PostedStrip[];
  staff: readonly PostedStrip[];
  /** Strips waiting in Inez's tray. */
  tray: number;
  cut: number;
  sentBack: number;
  redone?: number;
  /** The strip that just left the bench; `id` changes with each one. `via: "outbox"` routes it past the outbox first (a
   *  day composed on the card); `writes` has Inez write on it at her tray (the form signed after the drafts). */
  latest: { id: number; to: EditionsMove; harm: boolean; via?: "outbox"; writes?: boolean } | null;
  /** The outbox at 6 p.m.: still waiting, held for Inez's signature, or sent with no sign-off. */
  outbox: "waiting" | "held" | "unsigned";
  /** Monday morning on the big day: where vendors and staff are. */
  arrivals: Arrivals | null;
  /** Where the camera looks (default: where the latest strip landed, else the bench). */
  look?: EditionsLook;
};

const ink = "#141414";
const newsprint = "#f1ece0";
const red = "#c3141b";
const turn = .22;
const zoomNear = 1.4;
const zoomGate = 1.15;
const v3 = (point: readonly [number, number, number]) => new THREE.Vector3(point[0], point[1], point[2]);
const v2 = (x: number, z: number) => new THREE.Vector2(x, z);
const bench = new THREE.Vector3(1.1, 1.2, -1.0);
const boards = { vendor: new THREE.Vector3(3.3, 1.78, -2.45), staff: new THREE.Vector3(5.0, 1.78, -2.1) } as const;
const trayAt = new THREE.Vector3(-.15, 0, .85);
const cutAt = new THREE.Vector3(2.55, 0, 1.25);
const cardAt = new THREE.Vector3(-1.55, 0, 1.95);
const outboxAt = new THREE.Vector3(1.05, 0, 2.45);
const gate = { x: 1.9, z: 4.35, open: 1.05, shut: 2.75 };
const dock = { x: 4.85, z: 4.15 };
const floor = .31;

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

// ---- The residents' errands --------------------------------------------------------------------------------------------

type Doing = "pin" | "drop" | "read" | "write" | "sign" | "phone" | "wave" | "sort";
type Beat = { stop: Stop; hold: number; doing: Doing };
/** A resident's errand: a few stops in order, each held for a while once reached, then back to their round. */
class Errand {
  private queue: Beat[] = [];
  private reachedAt: number | null = null;
  constructor(private readonly day: Routine) {}
  /** Replace whatever they were doing with these stops (an empty list sends them back to their round). */
  start(beats: readonly Beat[], clock: number) {
    this.queue = [...beats];
    this.reachedAt = null;
    if (this.queue.length) this.day.send(this.queue[0].stop); else this.day.release(clock);
  }
  get busy() { return this.queue.length > 0; }
  /** Walk, hold, move on; returns what they do this frame where they are (undefined: walking or on their round). */
  step(clock: number): Doing | undefined {
    const beat = this.queue[0];
    if (!beat) return undefined;
    this.day.send(beat.stop);
    if (!this.day.settled) { this.reachedAt = null; return undefined; }
    this.reachedAt ??= clock;
    if (clock - this.reachedAt < beat.hold) return beat.doing;
    this.queue.shift();
    this.reachedAt = null;
    if (this.queue.length) this.day.send(this.queue[0].stop); else this.day.release(clock);
    return undefined;
  }
}

export function buildEditionsRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  // The market's right-hand stall (lib/scene/room-scenes.ts `market`: posts at x 6.06, its striped awning and valance at
  // y 3.1–3.45) stands between the camera and the STAFF board, so one of the two audiences' boards was hidden. Take it
  // down before the interior is batched (as lib/scene/race-room.ts does); the crates under it stay.
  for (const child of [...room.children]) {
    const { x, y, z } = child.position;
    if (Math.abs(x - 6.06) < .01 && y > 1.5 && z > -3.2 && z < -.3) child.removeFromParent();
  }
  const iron = kit.material("#2b2b2b");
  const wood = kit.material("#6e5136");
  const paper = kit.material(newsprint);
  const signInk: [string, string] = [ink, newsprint];
  const signRed: [string, string] = [red, "#fff6ee"];

  // ---- The two notice boards on stands ------------------------------------------------------------------------------
  const boardFaces = (["vendor", "staff"] as const).map((which) => {
    const at = boards[which];
    const stand = kit.group(room, [at.x, 0, at.z], turn);
    for (const dx of [-.7, .7]) {
      kit.box(stand, [dx, floor + .02, 0], [.12, .04, .6], iron);
      kit.box(stand, [dx, 1.3, -.04], [.07, 2.0, .07], iron);
    }
    kit.box(stand, [0, at.y, -.06], [1.62, 2.12, .06], wood, true);
    kit.sign(stand, which === "vendor" ? "VENDORS" : "STAFF", [0, at.y + 1.28, 0], 1.3, which === "vendor" ? signRed : signInk);
    const canvas = document.createElement("canvas");
    canvas.width = 760;
    canvas.height = 990;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.95), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    face.position.set(at.x + Math.sin(turn) * .01, at.y, at.z + Math.cos(turn) * .01);
    face.rotation.y = turn;
    scene.add(face);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 10), new THREE.MeshStandardMaterial({ color: "#333", emissive: "#ffcf4a", emissiveIntensity: 0 }));
    lamp.position.set(at.x, at.y + 1.12, at.z + .05);
    scene.add(lamp);
    return { which, canvas, texture, lamp, flashUntil: 0, harm: false, drawn: "" };
  });

  // ---- Inez's tray on its stand, with the lamp that lights while something waits ------------------------------------
  kit.box(room, [trayAt.x, .62, trayAt.z], [.08, .62, .08], iron);
  kit.box(room, [trayAt.x, .3 + .02, trayAt.z], [.5, .04, .5], iron);
  kit.box(room, [trayAt.x, .95, trayAt.z], [.7, .05, .5], wood, true);
  kit.box(room, [trayAt.x, 1.0, trayAt.z], [.56, .05, .4], kit.material("#9a7a4a"), true);
  kit.box(room, [trayAt.x + .3, 1.35, trayAt.z - .18], [.04, .75, .04], iron);
  kit.sign(room, "INEZ · TO SIGN", [trayAt.x, .7, trayAt.z + .27], .9, signInk);
  const trayStack = new THREE.Mesh(new THREE.BoxGeometry(.44, 1, .3), new THREE.MeshStandardMaterial({ color: "#fbf8ef" }));
  trayStack.position.set(trayAt.x, 1.03, trayAt.z);
  trayStack.visible = false;
  scene.add(trayStack);
  const trayLamp = new THREE.Mesh(new THREE.SphereGeometry(.11, 14, 10), new THREE.MeshStandardMaterial({ color: "#3a3226", emissive: "#ffb020", emissiveIntensity: 0 }));
  trayLamp.position.set(trayAt.x + .3, 1.78, trayAt.z - .18);
  scene.add(trayLamp);

  // ---- The CUT basket -----------------------------------------------------------------------------------------------
  kit.cylinder(room, [cutAt.x, .55, cutAt.z], .42, .48, kit.material("#4a4a46"));
  kit.sign(room, "CUT", [cutAt.x, .55, cutAt.z + .23], .5, signInk);
  const cutPile = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 1, 12), new THREE.MeshStandardMaterial({ color: "#e6dfcd" }));
  cutPile.position.set(cutAt.x, .8, cutAt.z);
  cutPile.visible = false;
  scene.add(cutPile);

  // ---- The request card on its lectern ------------------------------------------------------------------------------
  kit.box(room, [cardAt.x, .7, cardAt.z], [.08, .8, .08], iron);
  const lectern = kit.group(room, [cardAt.x, 1.15, cardAt.z]);
  lectern.rotation.x = -.5;
  kit.box(lectern, [0, 0, 0], [.7, .05, .5], wood, true);
  kit.box(lectern, [0, .035, 0], [.6, .02, .42], paper, true);
  for (let row = 0; row < 4; row += 1) kit.box(lectern, [0, .05, -.14 + row * .09], [.5, .005, .012], kit.material(row ? "#8aa0b8" : red));
  kit.sign(room, "REQUEST CARD", [cardAt.x, .52, cardAt.z + .1], .9, signInk);
  const cardGlow = new THREE.Mesh(new THREE.BoxGeometry(.66, .03, .48), new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#5b8cff", emissiveIntensity: 0, transparent: true, opacity: .5 }));
  cardGlow.position.set(cardAt.x, 1.2, cardAt.z);
  cardGlow.rotation.x = -.5;
  scene.add(cardGlow);

  // ---- Claude's end of the bench: where a redone strip prints ---------------------------------------------------------
  const redoAt = v3(editionsPoint.redo);
  kit.box(room, [redoAt.x, 1.0, redoAt.z - .1], [.5, .14, .32], kit.material("#3c3f44"), true);
  kit.sign(room, "BACK TO CLAUDE", [redoAt.x, .84, redoAt.z + .08], .9, signInk);
  const redoLamp = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 10), new THREE.MeshStandardMaterial({ color: "#333", emissive: "#d97757", emissiveIntensity: 0 }));
  redoLamp.position.set(redoAt.x + .2, 1.12, redoAt.z - .1);
  scene.add(redoLamp);

  // ---- The outbox and its clock at 6 p.m. ---------------------------------------------------------------------------
  kit.box(room, [outboxAt.x, .62, outboxAt.z], [.9, .62, .6], kit.material("#3c3f44"), true);
  kit.box(room, [outboxAt.x, .96, outboxAt.z + .05], [.7, .06, .4], kit.material("#23262a"));
  kit.box(room, [outboxAt.x + .38, 1.55, outboxAt.z - .2], [.06, 1.3, .06], iron);
  kit.sign(room, "OUTBOX · SENDS 6 P.M.", [outboxAt.x, .55, outboxAt.z + .31], 1.2, signInk);
  {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const g = canvas.getContext("2d")!;
    g.fillStyle = newsprint; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
    g.lineWidth = 12; g.strokeStyle = ink; g.stroke();
    for (let tick = 0; tick < 12; tick += 1) {
      const angle = tick / 12 * Math.PI * 2;
      g.fillStyle = tick % 3 ? ink : red;
      g.fillRect(128 + Math.sin(angle) * 96 - 5, 128 - Math.cos(angle) * 96 - 5, 10, 10);
    }
    g.strokeStyle = ink; g.lineCap = "round";
    g.lineWidth = 14; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 190); g.stroke();
    g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 42); g.stroke();
    g.fillStyle = red; g.beginPath(); g.arc(128, 128, 12, 0, Math.PI * 2); g.fill();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.CircleGeometry(.36, 32), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    face.position.set(outboxAt.x + .38, 2.3, outboxAt.z - .15);
    scene.add(face);
  }
  const outboxLamp = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10), new THREE.MeshStandardMaterial({ color: "#333", emissive: "#5fe08a", emissiveIntensity: 0 }));
  outboxLamp.position.set(outboxAt.x - .3, 1.1, outboxAt.z);
  scene.add(outboxLamp);

  // ---- The market gate at the front: an open bay and a shut bay ----------------------------------------------------
  const gateFrame = kit.material("#2f3a33");
  for (const x of [gate.x - 1.75, gate.x, gate.x + 1.75]) kit.box(room, [x, 1.3, gate.z], [.16, 2.0, .16], gateFrame, true);
  kit.box(room, [gate.x, 2.36, gate.z], [3.7, .18, .2], gateFrame, true);
  kit.sign(room, "MARKET GATE", [gate.x, 2.62, gate.z + .02], 1.6, signRed);
  for (let rib = 0; rib < 9; rib += 1) kit.box(room, [gate.shut, .45 + rib * .2, gate.z - .02], [1.55, .16, .04], kit.material(rib % 2 ? "#8b8f8c" : "#9ea29f"));
  kit.box(room, [gate.open, 2.16, gate.z - .02], [1.55, .2, .2], kit.material("#8b8f8c"), true);
  const gateLamp = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 10), new THREE.MeshStandardMaterial({ color: "#333", emissive: "#ff3b24", emissiveIntensity: 0 }));
  gateLamp.position.set(gate.shut, 2.2, gate.z + .14);
  scene.add(gateLamp);
  const timeSign = document.createElement("canvas");
  timeSign.width = 512;
  timeSign.height = 128;
  const timeTexture = new THREE.CanvasTexture(timeSign);
  timeTexture.colorSpace = THREE.SRGBColorSpace;
  const timePlate = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .35), new THREE.MeshBasicMaterial({ map: timeTexture, toneMapped: false }));
  timePlate.position.set(gate.shut, 1.95, gate.z + .1);
  timePlate.visible = false;
  scene.add(timePlate);

  // ---- Dock B: a loading platform, employees only ------------------------------------------------------------------
  kit.box(room, [dock.x, .5, dock.z], [2.3, .4, 1.3], kit.material("#7a7f84"), true);
  kit.box(room, [dock.x, .72, dock.z + .66], [2.3, .06, .06], kit.material("#e2b52c"));
  for (const dx of [-1.05, 1.05]) kit.box(room, [dock.x + dx, 1.5, dock.z - .62], [.14, 1.6, .14], gateFrame, true);
  kit.box(room, [dock.x, 2.36, dock.z - .62], [2.3, .18, .18], gateFrame, true);
  kit.sign(room, "DOCK B · EMPLOYEES ONLY", [dock.x, 2.62, dock.z - .6], 2.0, signInk);
  const dockLamp = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 10), new THREE.MeshStandardMaterial({ color: "#333", emissive: "#ff3b24", emissiveIntensity: 0 }));
  dockLamp.position.set(dock.x + .9, 2.2, dock.z - .5);
  scene.add(dockLamp);
  const stock = new THREE.Group();
  for (const [dx, dz, y] of [[-.6, .95, .5], [-.2, 1.0, .5], [-.4, .98, .86], [.5, 1.05, .5]] as const) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(.36, .36, .36), new THREE.MeshStandardMaterial({ color: "#a8743f", roughness: .8 }));
    crate.position.set(dock.x + dx, y, dock.z + dz);
    stock.add(crate);
  }
  stock.visible = false;
  scene.add(stock);

  // ---- Monday's crowds: vendors at the gate (on time inside, wrong time outside), vendors and employees at Dock B ------
  const people = new THREE.Group();
  scene.add(people);
  const coats = ["#b0603e", "#5f8f5b", "#4f7fa3", "#8a6a3a", "#a34f6a", "#6f8f86", "#9a7f3a", "#5c6f8f"];
  type Crowd = { actor: ReturnType<typeof makePerson>; phase: number }[];
  const crowd = (count: number, at: (index: number) => [number, number], facing: number, coat: (index: number) => string): Crowd =>
    Array.from({ length: count }, (_, index) => {
      const actor = makePerson(kit, people, [coat(index), index % 3 ? "#e0b48f" : "#8a5a3c", index % 2 ? "#2a211c" : "#6b4a2f"], .92 + (index % 3) * .03, 0);
      const [x, z] = at(index);
      actor.person.position.set(x, floor, z);
      actor.person.rotation.y = facing;
      actor.person.visible = false;
      return { actor, phase: index * 1.7 };
    });
  const onTime = crowd(6, (index) => [gate.open - .55 + (index % 3) * .55, gate.z - .7 - Math.floor(index / 3) * .55], Math.PI, (index) => coats[index]);
  const wrongTime = crowd(6, (index) => [gate.shut - .55 + (index % 3) * .55, gate.z + .6 + Math.floor(index / 3) * .5], Math.PI, (index) => coats[(index + 3) % coats.length]);
  const atDock = crowd(6, (index) => [dock.x - .8 + (index % 3) * .4, dock.z + .1 - Math.floor(index / 3) * .4], Math.PI, (index) => coats[(index + 5) % coats.length]);
  const crew = crowd(3, (index) => [dock.x + .5 + (index % 2) * .35, dock.z - .25 + index * .15], Math.PI + .4, () => "#2f6b45");
  for (const { actor } of [...atDock, ...crew]) actor.person.position.y = .7;

  const token = new THREE.Mesh(new THREE.BoxGeometry(.36, .02, .13), new THREE.MeshStandardMaterial({ color: "#fbf8ef", emissive: "#fff3c4", emissiveIntensity: .6 }));
  token.visible = false;
  scene.add(token);

  // ---- The residents: Inez (resident 0) and Marta (resident 1) -------------------------------------------------------
  const inez = residents[0] ?? null;
  const marta = residents[1] ?? null;
  const inezBench: Stop = { at: v2(.2, -.2), face: v2(.2, -1.0), activity: "work", seconds: [7, 11] };
  const inezRound: Stop[] = [
    inezBench,
    { at: v2(-.15, .3), face: v2(-.15, .85), activity: "work", seconds: [3, 5] },
    { ...inezBench, seconds: [6, 9] },
    { at: v2(-1.55, 1.45), face: v2(-1.55, 1.95), activity: "work", seconds: [3, 5] },
  ];
  const inezAt = {
    tray: { at: v2(-.15, .3), face: v2(-.15, .85), activity: "work", seconds: [999, 999] } as Stop,
    card: { at: v2(-1.55, 1.45), face: v2(-1.55, 1.95), activity: "work", seconds: [999, 999] } as Stop,
    bench: { ...inezBench, seconds: [999, 999] } as Stop,
    outbox: { at: v2(1.05, 1.85), face: v2(1.05, 2.45), activity: "stand", seconds: [999, 999] } as Stop,
  };
  const martaHome: Stop = { at: v2(2.45, .13), face: v2(1.6, -1.0), activity: "work", seconds: [6, 9] };
  // Round the bench's right end (it spans x −.5 to 2.7) to the boards, clear of the crates at (4.96, −.39).
  const toBoards = [v2(3.0, -.3)];
  const martaRound: Stop[] = [
    martaHome,
    { at: v2(4.7, .7), face: v2(4.7, 1.55), activity: "work", seconds: [6, 9] },
    { ...martaHome, seconds: [5, 8] },
  ];
  const martaAt = {
    vendor: { at: v2(3.4, -1.85), face: v2(3.3, -2.45), via: toBoards, activity: "stand", seconds: [999, 999] } as Stop,
    staff: { at: v2(5.0, -1.55), face: v2(5.0, -2.1), via: toBoards, activity: "stand", seconds: [999, 999] } as Stop,
    home: { ...martaHome, via: toBoards, seconds: [999, 999] } as Stop,
    cut: { at: v2(2.55, .75), face: v2(2.55, 1.25), activity: "stand", seconds: [999, 999] } as Stop,
    // Monday morning, round the left of the CUT basket and the desk at (4.7, 1.55).
    shut: { at: v2(2.75, 3.45), face: v2(2.75, 4.35), via: [v2(1.9, .7), v2(1.9, 2.0)], activity: "talk", seconds: [999, 999] } as Stop,
    dock: { at: v2(4.2, 3.2), face: v2(4.2, 4.15), via: [v2(1.9, .7), v2(1.9, 2.0), v2(2.9, 2.9)], activity: "talk", seconds: [999, 999] } as Stop,
    open: { at: v2(1.05, 3.55), face: v2(1.05, 4.35), via: [v2(1.9, .7), v2(1.9, 2.0)], activity: "talk", seconds: [999, 999] } as Stop,
  };
  const inezDay = inez ? new Routine(inez, inezRound, 0, 23) : null;
  const martaDay = marta ? new Routine(marta, martaRound, 0, 41) : null;
  const inezErrand = inezDay ? new Errand(inezDay) : null;
  const martaErrand = martaDay ? new Errand(martaDay) : null;
  let errandToken = -1;
  let eveningKey = "";

  let state: EditionsScene | null = null;
  let tokenId = -1;
  let path: THREE.Vector3[] = [];
  let leg = 0, along = 0, restUntil = 0, last = 0, landed = false, clock = 0, printUntil = 0;
  let target: { flashUntil: number; harm: boolean } | null = null;
  const trayFlash = { flashUntil: 0, harm: false };
  const cardFlash = { flashUntil: 0, harm: false };
  const cutFlash = { flashUntil: 0, harm: false };
  const redoFlash = { flashUntil: 0, harm: false };
  let timeDrawn = "";

  function drawBoard(face: (typeof boardFaces)[number], editions: EditionsScene | null) {
    const strips = (face.which === "vendor" ? editions?.vendor : editions?.staff) ?? [];
    const key = `${editions?.day}|${JSON.stringify(strips.slice(-6))}`;
    if (key === face.drawn) return;
    face.drawn = key;
    const g = face.canvas.getContext("2d")!;
    const { width, height } = face.canvas;
    g.fillStyle = newsprint; g.fillRect(0, 0, width, height);
    g.fillStyle = "#e6dfcd"; for (let y = 0; y < height; y += 6) g.fillRect(0, y, width, 1);
    g.fillStyle = ink; g.font = "bold 64px Georgia, 'Times New Roman', serif"; g.textAlign = "center";
    g.fillText(face.which === "vendor" ? "VENDOR EDITION" : "STAFF EDITION", width / 2, 80);
    g.fillStyle = red; g.fillRect(30, 102, width - 60, 10);
    g.fillStyle = ink; g.font = "italic 30px Georgia, 'Times New Roman', serif";
    g.fillText(`${editions?.day ?? "Friday"} · Jefferson Market`, width / 2, 150);
    g.fillRect(30, 168, width - 60, 3);
    g.textAlign = "left";
    const shown = strips.slice(-6);
    if (!shown.length) {
      g.fillStyle = "#8a8578"; g.font = "italic 34px Georgia, serif"; g.textAlign = "center";
      g.fillText("Nothing posted yet", width / 2, 300);
      g.textAlign = "left";
    }
    shown.forEach((strip, index) => {
      const y = 190 + index * 132;
      g.save();
      g.translate(width / 2, y + 60);
      g.rotate((index % 2 ? 1 : -1) * .012);
      g.fillStyle = "#fbf8ef"; g.fillRect(-335, -58, 670, 118);
      g.strokeStyle = strip.mark ? red : "#b9b19c"; g.lineWidth = strip.mark ? 5 : 2; g.strokeRect(-335, -58, 670, 118);
      g.fillStyle = ink; g.font = "30px Georgia, 'Times New Roman', serif";
      wrap(g, strip.text, 620).slice(0, 2).forEach((line, row) => g.fillText(line, -315, -14 + row * 40));
      if (strip.mark) {
        g.rotate(-.18);
        g.strokeStyle = red; g.lineWidth = 5; g.fillStyle = red; g.font = "bold 34px Georgia, serif";
        const word = strip.mark === "unsigned" ? "UNSIGNED" : strip.mark === "dock" ? "DOCK B!" : "WRONG";
        const w = g.measureText(word).width + 26;
        g.strokeRect(190 - w / 2, -24, w, 48);
        g.textAlign = "center"; g.fillText(word, 190, 12); g.textAlign = "left";
      }
      g.restore();
    });
    face.texture.needsUpdate = true;
  }

  function drawTime(arrivals: Arrivals | null) {
    const word = !arrivals || !(arrivals.early + arrivals.late) ? "" : arrivals.early && arrivals.late ? "EARLY · LATE" : arrivals.early ? "EARLY · SHUT" : "LATE · SHUT";
    if (word === timeDrawn) return;
    timeDrawn = word;
    const g = timeSign.getContext("2d")!;
    g.clearRect(0, 0, 512, 128);
    if (word) {
      g.fillStyle = red; g.fillRect(0, 0, 512, 128);
      g.fillStyle = "#fff6ee"; g.font = "bold 64px Georgia, serif"; g.textAlign = "center"; g.fillText(word, 256, 86);
    }
    timePlate.visible = !!word;
    timeTexture.needsUpdate = true;
  }

  const show = (group: Crowd, count: number) => group.forEach(({ actor }, index) => { actor.person.visible = index < count; });

  /** The errands a strip sets off: Marta posts or cuts it, Inez takes what comes to her. */
  function sendResidents(latest: NonNullable<EditionsScene["latest"]>) {
    const { to } = latest;
    if (martaErrand) {
      const pin = (stop: Stop): Beat => ({ stop, hold: 1.2, doing: "pin" });
      const home: Beat = { stop: martaAt.home, hold: .1, doing: "sort" };
      martaErrand.start(to === "vendor" ? [pin(martaAt.vendor), home] : to === "staff" ? [pin(martaAt.staff), home]
        : to === "both" ? [pin(martaAt.vendor), pin(martaAt.staff), home] : to === "cut" ? [{ stop: martaAt.cut, hold: 1.2, doing: "drop" }] : [], clock);
    }
    if (inezErrand) {
      inezErrand.start(to === "inez" ? [{ stop: inezAt.tray, hold: 4.5, doing: latest.writes ? "write" : "read" }]
        : to === "request" ? [{ stop: inezAt.card, hold: 4.5, doing: "write" }]
        : to === "redo" ? [{ stop: inezAt.bench, hold: 3.5, doing: "read" }] : [], clock);
    }
  }

  /** At 6 p.m. and on Monday morning: Inez at the outbox, Marta where the trouble is. */
  function sendEvening(editions: EditionsScene) {
    const arrivals = editions.arrivals;
    const key = `${editions.outbox}|${arrivals ? `${arrivals.early + arrivals.late}|${arrivals.dock}|${arrivals.crew}` : "-"}`;
    if (key === eveningKey) return;
    eveningKey = key;
    if (editions.outbox === "waiting" && !arrivals) { inezErrand?.start([], clock); martaErrand?.start([], clock); return; }
    inezErrand?.start([{ stop: inezAt.outbox, hold: Infinity, doing: editions.outbox === "unsigned" ? "phone" : "sign" }], clock);
    if (!arrivals) return;
    const spot = arrivals.early + arrivals.late ? martaAt.shut : arrivals.dock || !arrivals.crew ? martaAt.dock : martaAt.open;
    martaErrand?.start([{ stop: spot, hold: Infinity, doing: "wave" }], clock);
  }

  function apply(editions: EditionsScene | null) {
    state = editions;
    for (const face of boardFaces) drawBoard(face, editions);
    const tray = editions?.tray ?? 0;
    trayStack.visible = tray > 0;
    trayStack.scale.y = Math.min(.4, .02 + tray * .03);
    trayStack.position.y = 1.03 + trayStack.scale.y / 2;
    const cut = editions?.cut ?? 0;
    cutPile.visible = cut > 0;
    cutPile.scale.y = Math.min(.42, .03 + cut * .04);
    cutPile.position.y = .32 + cutPile.scale.y / 2 + .05;
    const arrivals = editions?.arrivals ?? null;
    show(onTime, arrivals ? Math.min(6, arrivals.onTime ? Math.max(3, arrivals.onTime) : 0) : 0);
    show(wrongTime, arrivals ? Math.min(6, (arrivals.early + arrivals.late) * 2) : 0);
    show(atDock, arrivals ? Math.min(6, arrivals.dock * 2) : 0);
    show(crew, arrivals ? (arrivals.crew ? 3 : 0) : 0);
    stock.visible = !!arrivals && !arrivals.crew;
    drawTime(arrivals);
    if (editions?.latest && editions.latest.id !== tokenId) {
      tokenId = editions.latest.id;
      const { to, harm, via } = editions.latest;
      const front = (which: "vendor" | "staff") => boards[which].clone().add(new THREE.Vector3(Math.sin(turn) * .12, -.2, Math.cos(turn) * .12));
      const ends: Record<EditionsMove, THREE.Vector3[]> = {
        vendor: [front("vendor")], staff: [front("staff")], both: [front("vendor"), front("staff")],
        inez: [trayAt.clone().setY(1.15)], cut: [cutAt.clone().setY(.85)], request: [cardAt.clone().setY(1.3)], redo: [redoAt.clone().setY(1.12)],
      };
      path = [bench.clone(), ...(via === "outbox" && to !== "redo" ? [outboxAt.clone().setY(1.1)] : []), ...ends[to]];
      leg = 0; along = 0; restUntil = 0; landed = false; printUntil = 0;
      token.position.copy(path[0]);
      token.scale.set(1, 1, 1);
      token.visible = true;
      (token.material as THREE.MeshStandardMaterial).emissive.set(harm ? "#ff5a45" : "#fff3c4");
      const face = to === "vendor" || to === "staff" ? boardFaces.find(({ which }) => which === to)! : to === "both" ? boardFaces[1] : null;
      target = face ?? (to === "inez" ? trayFlash : to === "request" ? cardFlash : to === "cut" ? cutFlash : to === "redo" ? redoFlash : null);
      if (target) target.harm = harm;
      if (!editions.arrivals && editions.outbox === "waiting") { sendResidents(editions.latest); errandToken = tokenId; }
    }
    if (!editions?.latest) { token.visible = false; tokenId = -1; }
    if (editions) sendEvening(editions);
    else { eveningKey = ""; if (errandToken !== -1) { inezErrand?.start([], clock); martaErrand?.start([], clock); errandToken = -1; } }
  }
  apply(null);

  function moveResidents(delta: number, time: number) {
    const perform = (actor: RoomResident, doing: Doing | undefined) => {
      switch (doing) {
        case "pin": case "sign": actor.walk(0, 0); actor.act("Interact"); break;
        case "drop": actor.walk(0, 0); actor.act("PickUp_Table"); break;
        case "phone": case "wave": actor.walk(0, 0); actor.act("Idle_Talking_Loop"); break;
        case "read": actor.work(time * 2, "type"); break;
        case "write": actor.work(time * 3, "general"); break;
        default: actor.work(time * 2.6, "pack");
      }
    };
    if (inezDay && inez) {
      const doing = inezErrand?.step(clock);
      inezDay.update(delta, time, clock, doing ? (actor) => perform(actor, doing) : undefined);
    }
    if (martaDay && marta) {
      const doing = martaErrand?.step(clock);
      martaDay.update(delta, time, clock, doing ? (actor) => perform(actor, doing) : undefined);
    }
    // Monday's crowds: the ones at the shut bay and on Dock B talk among themselves; the ones inside set up.
    for (const { actor, phase } of onTime) if (actor.person.visible) actor.work(time * 2.2 + phase, "pack");
    for (const { actor } of [...wrongTime, ...atDock]) if (actor.person.visible) { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
    for (const { actor, phase } of crew) if (actor.person.visible) actor.work(time * 2.4 + phase, "pack");
  }

  /** Where the camera looks: the gate on Monday morning, otherwise the desk's look, otherwise where the latest strip landed. */
  const focusPoint = (): THREE.Vector3 | null => {
    if (!state) return null;
    if (state.arrivals) return v3(editionsPoint.gate);
    if (state.look) return v3(editionsPoint[state.look]);
    return state.latest ? v3(editionsPoint[landingOf[state.latest.to]]) : v3(editionsPoint.bench);
  };

  return {
    set: (editions: EditionsScene | null) => apply(editions),
    focus: focusPoint,
    get zoom() { return state?.arrivals || state?.look === "gate" ? zoomGate : zoomNear; },
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      const now = performance.now();
      if (token.visible && path.length) {
        if (leg < path.length - 1) {
          const from = path[leg], to = path[leg + 1];
          along += delta * 5 / Math.max(.01, from.distanceTo(to));
          const t = Math.min(1, along);
          token.position.lerpVectors(from, to, t);
          token.position.y += Math.sin(t * Math.PI) * .45;
          token.rotation.y = t * Math.PI;
          if (along >= 1) { leg += 1; along = 0; }
        } else if (!landed) {
          landed = true;
          restUntil = now + (state?.latest?.to === "redo" ? 1600 : 900);
          if (state?.latest?.to === "redo") printUntil = now + 700;
          if (target) target.flashUntil = now + 1500;
          for (const face of boardFaces) if (state?.latest?.to === "both" && face.which === "vendor") face.flashUntil = now + 1500;
        } else if (printUntil > now) {
          // A fresh copy prints out of Claude's end of the bench: the same strip again.
          token.scale.x = Math.max(.05, 1 - (printUntil - now) / 700);
        } else if (now > restUntil) token.visible = false;
      }
      for (const face of boardFaces) {
        const material = face.lamp.material as THREE.MeshStandardMaterial;
        material.emissive.set(face.harm ? "#ff3b24" : "#ffcf4a");
        material.emissiveIntensity = now < face.flashUntil ? 2 + Math.sin(time * 14) : 0;
      }
      const tray = state?.tray ?? 0;
      const trayMaterial = trayLamp.material as THREE.MeshStandardMaterial;
      trayMaterial.emissive.set(now < trayFlash.flashUntil && trayFlash.harm ? "#ff3b24" : "#ffb020");
      trayMaterial.emissiveIntensity = now < trayFlash.flashUntil ? 2.4 + Math.sin(time * 14) * .6 : tray ? 1.3 + Math.sin(time * 2) * .2 : 0;
      (cardGlow.material as THREE.MeshStandardMaterial).emissive.set(cardFlash.harm ? "#ff3b24" : "#5b8cff");
      (cardGlow.material as THREE.MeshStandardMaterial).emissiveIntensity = now < cardFlash.flashUntil ? 1.6 + Math.sin(time * 12) * .6 : 0;
      (redoLamp.material as THREE.MeshStandardMaterial).emissive.set(redoFlash.harm ? "#ff3b24" : "#d97757");
      (redoLamp.material as THREE.MeshStandardMaterial).emissiveIntensity = now < redoFlash.flashUntil ? 1.8 + Math.sin(time * 12) * .6 : 0;
      if (now < cutFlash.flashUntil) cutPile.rotation.y += delta * 6;
      const outbox = state?.outbox ?? "waiting";
      const outboxMaterial = outboxLamp.material as THREE.MeshStandardMaterial;
      outboxMaterial.emissive.set(outbox === "unsigned" ? "#ff3b24" : "#5fe08a");
      outboxMaterial.emissiveIntensity = outbox === "unsigned" ? 1.8 + Math.sin(time * 9) * .8 : outbox === "held" ? 1.4 : 0;
      const arrivals = state?.arrivals;
      (gateLamp.material as THREE.MeshStandardMaterial).emissiveIntensity = arrivals && arrivals.early + arrivals.late ? 1.6 + Math.sin(time * 9) * .8 : 0;
      (dockLamp.material as THREE.MeshStandardMaterial).emissiveIntensity = arrivals && (arrivals.dock || !arrivals.crew) ? 1.6 + Math.sin(time * 9) * .8 : 0;
      moveResidents(delta, time);
    },
  };
}
