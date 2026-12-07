// The application release room's model rail yard (components/release-yard-desk.tsx drives it through
// RoomReaction.railyard; the logic is lib/missions/release-yard.ts). A layout table stands in the office's free middle,
// between the back operations wall and the release desk: three tracks (the test bench in front, the live group's line,
// the line every customer gets at the back), the release train on the bench with its three cars (its settings: model,
// prompt, test set; a pinned setting carries a brass version plate, one that can change is a hollow shell that drifts,
// one pinned to another release's version is solid with a red plate), the runs slate by the loco, the release gate at the
// end of the bench lit red or green per kind of message, the rollback lever at the live group's line, and on the right
// the routing points that send batches of messages to the OPUS or SONNET siding. Wrong-address letters pile up red at the
// line that sent them; an enamel yard board at the back carries the readings and the budget.
// The room shows each arrival before it is answered (`arriving`): the setting on the train, the runs on the slate, the
// gate's lamps lit with the aspect off, the live group's train and its alarm, a batch waiting at MESSAGES. Priya (resident
// 0) works the settings, the bench and the gate; Simon (resident 1) the live group and the batches (drivesResidents).
// Signs use the box's words (TEST BENCH, LIVE GROUP, ALL CUSTOMERS, RELEASE GATE), the real term in small type above.
// Kept clear of the office's furniture: the release desk at (2.2, 1.7), the back desk at (−0.98, −0.92), the cabinets
// at x 5.72 and the shelf at x 6.62 (lib/scene/mission-interior.ts, room-scenes.ts `operations`). Both people keep to the
// aisle between the table's front edge (z −0.5) and the release desk's (z 0.98), facing in; Priya reads a setting or a
// result from a step back, where she doesn't stand between the camera and the cars or the slate.
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import type { RoomReaction } from "./room-reactions";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Activity, Stop } from "./routine";
import type { CarName, Fixture, RailyardScene, Slate } from "../missions/release-yard";

const top = .97;
const table = { x: 3.5, z: -1.75, width: 5.2, depth: 2.5 };
const track = { eval: -1.1, cohort: -1.85, production: -2.6 } as const;
const trackFrom = 1.15, trackTo = 4.62;
const locoX = 2.02;
const carX: Record<CarName, number> = { model: 2.74, prompt: 3.47, eval: 4.2 };
const signalAt = { x: 4.62, z: -.72 };
const lever = { x: 1.0, z: -1.46 };
const points = { x: 5.45, z: -2.06 };
const siding = { opus: 5.05, sonnet: 5.85 } as const;
const sidingFront = -.62, sidingBack = -1.68;
const pileAt = { production: [4.86, track.production], cohort: [4.86, track.cohort], sonnet: [5.45, -.72] } as const;
const fixtureAt = { coupling: [3.2, track.eval], trials: [locoX, track.eval], signal: [signalAt.x, signalAt.z], switch: [lever.x, lever.z], points: [points.x, points.z] } as const;
const slateAt = { x: locoX - .05, z: -.78 };
/** The release gate's head and lamp heights above the table. The camera looks along (−1, −1) in x/z, so the head stands
 *  straight in front of the test-set car (x − z is the same): it is lifted clear of that car's plate. */
const gateHead = 1.52, gateLamp = 1.98;
const waitingAt = { x: points.x, z: -2.72 };

const enamel = { ink: "#161a18", plate: "#f4f1e8", frame: "#26302c", red: "#c8312b", green: "#2e9e57", amber: "#e3a21a", brass: "#c9a24a" };
const carColor: Record<CarName, string> = { model: "#2f5d73", prompt: "#7a4a2a", eval: "#3f6b46" };
const carName: Record<CarName, string> = { model: "MODEL", prompt: "PROMPT", eval: "TEST SET" };
const kindName: Record<string, string> = { routine: "ROUTINE", correction: "CORRECTIONS", po_box: "PO BOXES" };

export type RailyardPoint = "coupling" | "trials" | "signal" | "lever" | "cohort" | "opus" | "sonnet" | "messages";
/** Points in the room for the desk's labels (components/missions/room-answers.tsx) and the camera; `height` is the
 *  world height of the label's anchor. */
export function railyardPoint(id: RailyardPoint, height = 1.55): readonly [number, number, number] {
  switch (id) {
    case "coupling": return [3.2, height, track.eval];
    case "trials": return [locoX, height, track.eval];
    case "signal": return [signalAt.x, height, signalAt.z];
    case "lever": return [lever.x, height, lever.z];
    case "cohort": return [2.6, height, track.cohort];
    case "opus": return [siding.opus, height, -1.0];
    case "sonnet": return [siding.sonnet, height, -1.0];
    case "messages": return [points.x, height, -2.94];
  }
}
/** Where the camera looks for each fixture (the thing, not the floor). */
const focusOf: Record<Fixture, THREE.Vector3> = {
  coupling: new THREE.Vector3(3.2, top + .3, track.eval), trials: new THREE.Vector3(locoX + .2, top + .35, -.95), signal: new THREE.Vector3(signalAt.x, top + .95, signalAt.z),
  switch: new THREE.Vector3(1.8, top + .3, track.cohort + .2), points: new THREE.Vector3(points.x, top + .2, -1.6),
};
const centre = new THREE.Vector3(table.x, top, table.z);

type PlateState = "pinned" | "floating" | "bad" | "wrong";
type Plate = { draw: (text: string, state: PlateState) => void; mesh: THREE.Mesh };

/** A placard standing over a car: brass with black lettering when pinned, a dashed hollow outline when it can change,
 *  red when it's pinned to the wrong version (or carries wrong addresses). */
function makePlate(parent: THREE.Object3D, width: number): Plate {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 128;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), material);
  parent.add(mesh);
  let drawn = "";
  return {
    mesh,
    draw(text, state) {
      const key = `${text}|${state}`;
      if (key === drawn) return;
      drawn = key;
      const g = canvas.getContext("2d")!;
      g.clearRect(0, 0, 512, 128);
      const red = state === "bad" || state === "wrong";
      if (state === "floating") {
        g.fillStyle = "#f4f1e826"; g.fillRect(6, 6, 500, 116);
        g.setLineDash([22, 14]); g.lineWidth = 8; g.strokeStyle = "#f4f1e8"; g.strokeRect(8, 8, 496, 112); g.setLineDash([]);
        g.fillStyle = "#f4f1e8";
      } else {
        g.fillStyle = red ? enamel.red : enamel.brass; g.fillRect(0, 0, 512, 128);
        g.lineWidth = 8; g.strokeStyle = enamel.ink; g.strokeRect(6, 6, 500, 116);
        g.fillStyle = red ? "#fff" : enamel.ink;
      }
      const label = text.replace(/^evals\/address-cases(-\d+)?\.jsonl/, "test set");
      let size = 64;
      g.font = `bold ${size}px Inter, Arial, sans-serif`;
      while (g.measureText(label).width > 470 && size > 30) { size -= 4; g.font = `bold ${size}px Inter, Arial, sans-serif`; }
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(label, 256, 68);
      texture.needsUpdate = true;
    },
  };
}

function canvasPlane(width: number, height: number, pixels: [number, number]) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = pixels;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  return { canvas, texture, mesh };
}

export function buildRailyardRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const frame = kit.material(enamel.frame);
  const ink = kit.material(enamel.ink);
  const rail = kit.material("#4b4f52");
  const ballast = kit.material("#8d877c");
  const signPalette: [string, string] = [enamel.plate, enamel.ink];
  const smallPalette: [string, string] = [enamel.frame, enamel.plate];

  // ---- The layout table and its static track ------------------------------------------------------------------------
  kit.box(room, [table.x, top - .045, table.z], [table.width, .09, table.depth], frame, true);
  kit.box(room, [table.x, top - .002, table.z], [table.width - .12, .012, table.depth - .12], kit.material("#4c6650"));
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) kit.box(room, [table.x + dx * (table.width / 2 - .12), (top + .31) / 2 - .05, table.z + dz * (table.depth / 2 - .12)], [.1, top - .41, .1], frame, true);
  kit.box(room, [table.x, top - .2, table.z + table.depth / 2 - .02], [table.width - .2, .14, .04], frame, true);
  const straight = (x1: number, z1: number, x2: number, z2: number) => {
    const length = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(-(z2 - z1), x2 - x1);
    const group = kit.group(room, [(x1 + x2) / 2, top, (z1 + z2) / 2], angle);
    kit.box(group, [0, .012, 0], [length, .024, .24], ballast);
    for (const side of [-.055, .055]) kit.box(group, [0, .04, side], [length, .026, .022], rail);
    for (let at = -length / 2 + .06; at < length / 2; at += .16) kit.box(group, [at, .026, 0], [.05, .012, .19], kit.material("#5a4a3c"));
  };
  for (const z of Object.values(track)) {
    straight(trackFrom, z, trackTo, z);
    kit.box(room, [trackTo + .03, top + .07, z], [.06, .14, .26], kit.material(enamel.red), true);
  }
  // Each line's sign in the box's words, with the real term in small type above it.
  const lineSign = (text: string, term: string, z: number) => {
    kit.sign(room, text, [1.42, top + .21, z + .02], .8, signPalette);
    kit.sign(room, term, [1.42, top + .37, z + .02], .52, smallPalette);
  };
  lineSign("TEST BENCH", "eval track", track.eval);
  lineSign("LIVE GROUP", "canary cohort", track.cohort);
  lineSign("ALL CUSTOMERS", "production", track.production);
  // The routing points: messages come in from the back and split to two sidings.
  straight(points.x, -2.98, points.x, points.z);
  for (const [name, x] of Object.entries(siding) as [keyof typeof siding, number][]) {
    straight(points.x, points.z, x, sidingBack);
    straight(x, sidingBack, x, sidingFront);
    kit.box(room, [x, top + .07, sidingFront + .04], [.26, .14, .06], kit.material(enamel.red), true);
    kit.sign(room, name.toUpperCase(), [x, top + .36, -.5], name === "opus" ? .56 : .72, [enamel.frame, enamel.plate]);
  }
  kit.sign(room, "MESSAGES", [points.x, top + .22, -2.94], .64, signPalette);
  // The gate's post and the lever's base.
  kit.cylinder(room, [signalAt.x, top + (gateHead - .34) / 2, signalAt.z], .05, gateHead - .34, ink);
  kit.box(room, [signalAt.x, top + .02, signalAt.z], [.22, .04, .22], frame, true);
  kit.box(room, [lever.x, top + .04, lever.z], [.2, .08, .2], frame, true);
  kit.sign(room, "ROLLBACK → v17", [lever.x + .08, top + .64, lever.z + .02], .66, [enamel.red, enamel.plate]);
  // The yard board's posts at the back of the table, and the runs slate's easel by the loco.
  for (const dx of [-1.6, 1.6]) kit.box(room, [3.0 + dx, top + .2, -3.0], [.06, .4, .06], ink, true);
  kit.box(room, [slateAt.x, top + .03, slateAt.z - .04], [.6, .06, .1], frame, true);

  // ---- What changes --------------------------------------------------------------------------------------------------
  const dynamic = new THREE.Group();
  scene.add(dynamic);

  function loco(parent: THREE.Object3D, x: number) {
    const group = kit.group(parent, [x, 0, 0]);
    kit.box(group, [0, top + .2, 0], [.6, .3, .3], kit.material("#1c2120"), true);
    kit.box(group, [.12, top + .4, 0], [.2, .12, .26], kit.material("#1c2120"), true);
    kit.box(group, [-.31, top + .12, 0], [.03, .08, .32], kit.material(enamel.red), true);
    kit.cylinder(group, [-.16, top + .42, 0], .08, .14, kit.material("#1c2120"));
    return group;
  }
  function wheels(parent: THREE.Object3D) {
    for (const dx of [-.22, .22]) kit.box(parent, [dx, top + .045, 0], [.14, .07, .26], kit.material("#2a2d2c"));
  }

  // The release train on the bench: a loco and three cars, each solid with a plate or a hollow shell.
  const release = kit.group(dynamic, [0, 0, track.eval]);
  loco(release, locoX);
  const cars = (Object.keys(carX) as CarName[]).map((name) => {
    const group = kit.group(release, [carX[name], 0, 0]);
    wheels(group);
    const solid = new THREE.MeshStandardMaterial({ color: carColor[name], roughness: .55 });
    const ghost = new THREE.MeshStandardMaterial({ color: carColor[name], transparent: true, opacity: .18, depthWrite: false });
    const body = new THREE.Mesh(new THREE.BoxGeometry(.66, .26, .3), solid);
    body.position.set(0, top + .2, 0);
    body.castShadow = true;
    group.add(body);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), new THREE.LineBasicMaterial({ color: "#e9e2cf" }));
    edges.position.copy(body.position);
    group.add(edges);
    kit.sign(group, carName[name], [0, top + .2, .152], .52, signPalette);
    const plate = makePlate(group, .7);
    plate.mesh.position.set(0, top + .46, 0);
    group.visible = false;
    return { name, group, body, edges, solid, ghost, plate, floating: false, phase: carX[name] * 3 };
  });

  // The train every customer gets and the live group's train: a loco and the prompt car each line runs.
  function lineTrain(z: number) {
    const group = kit.group(dynamic, [0, 0, z]);
    loco(group, locoX);
    const carGroup = kit.group(group, [carX.model, 0, 0]);
    wheels(carGroup);
    kit.box(carGroup, [0, top + .2, 0], [.66, .26, .3], kit.material(carColor.prompt), true);
    kit.sign(carGroup, "PROMPT", [0, top + .2, .152], .52, signPalette);
    const plate = makePlate(carGroup, .7);
    plate.mesh.position.set(0, top + .46, 0);
    return { group, plate };
  }
  const production = lineTrain(track.production);
  const cohort = lineTrain(track.cohort);

  // The live group's alarm lamp on its buffer stop.
  kit.cylinder(room, [trackTo - .14, top + .2, track.cohort - .17], .03, .4, ink);
  const alarm = new THREE.Mesh(new THREE.SphereGeometry(.07, 14, 10), new THREE.MeshStandardMaterial({ color: "#3a1512", emissive: "#ff3b24", emissiveIntensity: 0 }));
  alarm.position.set(trackTo - .14, top + .44, track.cohort - .17);
  dynamic.add(alarm);

  // The rollback lever: leaning left in normal, right when thrown.
  const arm = kit.group(dynamic, [lever.x, top + .08, lever.z]);
  kit.cylinder(arm, [0, .2, 0], .035, .4, kit.material("#8d9396"));
  const handle = new THREE.Mesh(new THREE.SphereGeometry(.06, 14, 10), new THREE.MeshStandardMaterial({ color: enamel.red, emissive: enamel.red, emissiveIntensity: .15 }));
  handle.position.set(0, .42, 0);
  arm.add(handle);
  arm.rotation.z = .55;

  // The release gate's head: an enamel board lit per kind of message, and the aspect lamp on top.
  const signal = canvasPlane(.64, .64, [512, 512]);
  signal.mesh.position.set(signalAt.x, top + gateHead, signalAt.z + .03);
  dynamic.add(signal.mesh);
  kit.box(room, [signalAt.x, top + gateHead, signalAt.z - .01], [.7, .7, .04], ink, true);
  const aspect = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 12), new THREE.MeshStandardMaterial({ color: "#222", emissive: enamel.green, emissiveIntensity: 0 }));
  aspect.position.set(signalAt.x, top + gateLamp, signalAt.z + .02);
  dynamic.add(aspect);

  // The runs slate by the loco: runs per example, one bar per run for each kind, a tick at 8 of 10.
  const slate = canvasPlane(.72, .49, [620, 420]);
  slate.mesh.position.set(slateAt.x, top + .34, slateAt.z);
  slate.mesh.rotation.x = -.18;
  slate.mesh.visible = false;
  dynamic.add(slate.mesh);

  // The routing points' blade, the batches on each siding, and one waiting at MESSAGES.
  const blade = kit.group(dynamic, [points.x, top + .07, points.z]);
  kit.box(blade, [0, 0, .17], [.05, .03, .34], kit.material(enamel.amber));
  const wagonMaterial = { routine: new THREE.MeshStandardMaterial({ color: "#ece8dc", roughness: .6 }), flagged: new THREE.MeshStandardMaterial({ color: enamel.amber, roughness: .5 }) };
  const wagonGeometry = new THREE.BoxGeometry(.2, .16, .26);
  const wagons = { opus: [] as THREE.Mesh[], sonnet: [] as THREE.Mesh[] };
  for (const name of ["opus", "sonnet"] as const) for (let index = 0; index < 4; index += 1) {
    const wagon = new THREE.Mesh(wagonGeometry, wagonMaterial.routine);
    wagon.position.set(siding[name], top + .13, sidingFront - .14 - index * .28);
    wagon.castShadow = true;
    wagon.visible = false;
    dynamic.add(wagon);
    wagons[name].push(wagon);
  }
  const waiting = new THREE.Mesh(wagonGeometry, wagonMaterial.routine);
  waiting.position.set(waitingAt.x, top + .13, waitingAt.z);
  waiting.rotation.y = Math.PI / 2;
  waiting.castShadow = true;
  waiting.visible = false;
  dynamic.add(waiting);

  // Wrong-address letters: a red stack at each line that sent them.
  const letterGeometry = new THREE.BoxGeometry(.2, .035, .14);
  const letterMaterial = new THREE.MeshStandardMaterial({ color: enamel.red, emissive: "#5a0c08", emissiveIntensity: .4 });
  const piles = Object.fromEntries((Object.keys(pileAt) as (keyof typeof pileAt)[]).map((line) => [line, Array.from({ length: 6 }, (_, index) => {
    const letter = new THREE.Mesh(letterGeometry, letterMaterial);
    letter.position.set(pileAt[line][0] + (index % 2 ? .02 : -.02), top + .02 + index * .04, pileAt[line][1]);
    letter.rotation.y = (index % 3 - 1) * .25;
    letter.visible = false;
    dynamic.add(letter);
    return letter;
  })])) as unknown as Record<keyof typeof pileAt, THREE.Mesh[]>;

  // The pulse ring under the fixture that just acted, and the amber ring under what is waiting for an answer.
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.3, .025, 8, 40), new THREE.MeshBasicMaterial({ color: enamel.green, transparent: true, opacity: 0, toneMapped: false }));
  ring.rotation.x = Math.PI / 2;
  ring.visible = false;
  dynamic.add(ring);
  const pending = new THREE.Mesh(new THREE.TorusGeometry(.3, .02, 8, 40), new THREE.MeshBasicMaterial({ color: enamel.amber, transparent: true, opacity: .85, toneMapped: false }));
  pending.rotation.x = Math.PI / 2;
  pending.visible = false;
  dynamic.add(pending);

  // The yard board at the back of the table.
  const board = canvasPlane(3.4, 1.19, [1200, 420]);
  board.mesh.position.set(3.0, top + 1.0, -3.0);
  dynamic.add(board.mesh);

  let state: RailyardScene | null = null;
  let boardKey = "", signalKey = "", slateKey = "";
  let leverTarget = .55;
  let departing = 0;
  let lastTrain: string | null = null;
  let lastAt: RailyardScene["trainAt"] = "eval";
  let pulseId = -1, pulseStart = 0, pulseHarm = false;

  function drawSignal(slices: readonly { slice: string; value: number }[]) {
    const key = JSON.stringify(slices);
    if (key === signalKey) return;
    signalKey = key;
    const g = signal.canvas.getContext("2d")!;
    g.fillStyle = enamel.frame; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = enamel.plate; g.lineWidth = 10; g.strokeRect(10, 10, 492, 492);
    g.fillStyle = enamel.plate; g.font = "bold 50px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.fillText("RELEASE GATE", 256, 78);
    (slices.length ? slices : [null, null]).forEach((entry, index) => {
      const y = 166 + index * 112;
      g.beginPath(); g.arc(78, y, 36, 0, Math.PI * 2);
      g.fillStyle = !entry ? "#3a443f" : entry.value >= .8 ? "#3fd27a" : "#ff4a3a"; g.fill();
      g.textAlign = "left"; g.fillStyle = enamel.plate; g.font = "bold 36px Inter, Arial, sans-serif";
      g.fillText(entry ? kindName[entry.slice] ?? entry.slice : "—", 132, y - 4);
      g.font = "bold 38px Inter, Arial, sans-serif";
      g.fillText(entry ? `${Math.round(entry.value * 100)}%` : "", 132, y + 36);
    });
    signal.texture.needsUpdate = true;
  }

  function drawSlate(shown: Slate | null) {
    const key = JSON.stringify(shown);
    if (key === slateKey) return;
    slateKey = key;
    slate.mesh.visible = !!shown;
    if (!shown) return;
    const g = slate.canvas.getContext("2d")!;
    g.fillStyle = "#1d2422"; g.fillRect(0, 0, 620, 420);
    g.strokeStyle = "#b9a988"; g.lineWidth = 12; g.strokeRect(6, 6, 608, 408);
    g.fillStyle = shown.heading === "REJECTED" ? "#ff8a7d" : "#f4f1e8"; g.font = "bold 58px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(shown.heading, 310, 60);
    if (shown.heading === "REJECTED") {
      g.font = "bold 38px Inter, Arial, sans-serif"; g.fillStyle = "#f4f1e8";
      g.fillText("400 · nothing measured", 310, 210);
    }
    // One row per kind: its name, then a bar per run (out of 10), with a tick at 8.
    const rows = shown.kinds.length;
    shown.kinds.forEach(({ slice, runs }, row) => {
      const y = 130 + row * (rows > 2 ? 92 : 120);
      g.textAlign = "left"; g.fillStyle = "#e9e5d8"; g.font = "bold 30px Inter, Arial, sans-serif";
      g.fillText(kindName[slice] ?? slice, 30, y + 30);
      const left = 250, width = 330, bar = Math.min(22, 60 / runs.length);
      runs.forEach((value, at) => {
        const by = y + 8 + at * (bar + 6);
        g.fillStyle = "#3a443f"; g.fillRect(left, by, width, bar);
        g.fillStyle = value >= 8 ? "#3fd27a" : "#ff4a3a"; g.fillRect(left, by, width * value / 10, bar);
      });
      g.fillStyle = "#f4f1e8"; g.fillRect(left + width * .8 - 2, y, 4, runs.length * (bar + 6) + 10);
    });
    slate.texture.needsUpdate = true;
  }

  function drawBoard(yard: RailyardScene | null) {
    const arrivingCohort = yard?.arriving?.cohort;
    const key = yard ? JSON.stringify([yard.train, yard.trainAt, yard.signal.aspect, yard.cohort, arrivingCohort, yard.production, yard.spend, yard.budget]) : "none";
    if (key === boardKey) return;
    boardKey = key;
    const g = board.canvas.getContext("2d")!;
    g.fillStyle = enamel.frame; g.fillRect(0, 0, 1200, 420);
    g.strokeStyle = enamel.plate; g.lineWidth = 10; g.strokeRect(10, 10, 1180, 400);
    g.textAlign = "left"; g.textBaseline = "middle";
    const row = (y: number, label: string, value: string, tone?: string) => {
      g.fillStyle = enamel.plate; g.fillRect(36, y - 30, 300, 60);
      g.fillStyle = enamel.ink; g.font = "bold 30px Inter, Arial, sans-serif"; g.fillText(label, 50, y + 2);
      g.fillStyle = tone ?? enamel.plate; g.font = "bold 38px Inter, Arial, sans-serif"; g.fillText(value, 360, y + 2);
    };
    const at = !yard?.train ? "empty" : yard.trainAt === "held" ? `${yard.train} · HELD` : yard.trainAt === "production" ? `${yard.train} · TO EVERY CUSTOMER` : `${yard.train} · BEING TESTED`;
    row(62, "TEST BENCH", at, yard?.trainAt === "held" ? "#ff8a7d" : undefined);
    const live = arrivingCohort ?? (yard?.cohort.prompt ? { prompt: yard.cohort.prompt, reading: yard.cohort.reading, alarm: yard.cohort.alarm } : null);
    row(152, "LIVE GROUP", live ? `${live.prompt} · ${live.reading}` : "no check yet", live?.alarm ? "#ff8a7d" : yard?.cohort.thrown && !arrivingCohort ? "#f2c14e" : undefined);
    row(242, "ALL CUSTOMERS", yard ? `${yard.production.prompt}${yard.production.bad ? " · WRONG ADDRESSES" : ""}` : "address-v17", yard?.production.bad ? "#ff8a7d" : undefined);
    // The budget: spend against the budget for the batches seen.
    g.fillStyle = enamel.plate; g.fillRect(36, 302, 300, 60);
    g.fillStyle = enamel.ink; g.font = "bold 30px Inter, Arial, sans-serif"; g.fillText("BUDGET", 50, 334);
    const budget = yard?.budget ?? 0, spend = yard?.spend ?? 0;
    const over = budget > 0 && spend > budget;
    g.fillStyle = "#3a443f"; g.fillRect(360, 306, 500, 52);
    if (budget > 0) {
      g.fillStyle = over ? "#ff4a3a" : "#3fd27a";
      g.fillRect(360, 306, Math.min(500, 500 * spend / Math.max(budget, spend)), 52);
      if (over) { g.fillStyle = enamel.plate; g.fillRect(360 + 500 * budget / spend - 3, 296, 6, 72); }
    }
    g.fillStyle = over ? "#ff8a7d" : enamel.plate; g.font = "bold 38px Inter, Arial, sans-serif";
    g.fillText(budget ? `$${(spend / 100).toFixed(2)} / $${(budget / 100).toFixed(2)}` : "no batches yet", 880, 334);
    board.texture.needsUpdate = true;
  }

  function apply(yard: RailyardScene | null) {
    state = yard;
    const arriving = yard?.arriving ?? null;
    drawBoard(yard);
    drawSignal(arriving?.at === "signal" && arriving.slices ? arriving.slices : yard?.signal.slices ?? []);
    drawSlate(yard?.slate ?? null);
    // The release train: a new release rolls in; one sent to every customer departs.
    if (yard?.train !== lastTrain) { lastTrain = yard?.train ?? null; departing = 0; release.position.x = 0; release.visible = !!yard?.train; }
    if (yard?.trainAt === "production" && lastAt !== "production") departing = performance.now();
    if (yard?.trainAt !== "production") { departing = 0; release.position.x = 0; release.visible = !!yard?.train; }
    lastAt = yard?.trainAt ?? "eval";
    for (const car of cars) {
      // A setting waiting for an answer shows as it reads; the others as they were left.
      const entry = arriving?.car?.name === car.name ? { state: arriving.car.state, plate: arriving.car.plate } : yard?.cars[car.name];
      car.group.visible = !!entry && entry.state !== "empty";
      if (!entry || entry.state === "empty") continue;
      car.floating = entry.state === "floating";
      car.body.material = car.floating ? car.ghost : car.solid;
      car.edges.visible = car.floating;
      car.plate.draw(entry.plate, entry.state);
      if (!car.floating) { car.group.position.x = carX[car.name]; car.group.rotation.y = 0; }
    }
    production.plate.draw(yard?.production.prompt ?? "address-v17", yard?.production.bad ? "bad" : "pinned");
    const live = arriving?.cohort ?? (yard?.cohort.prompt ? yard.cohort : null);
    cohort.group.visible = !!live;
    cohort.plate.draw(live?.prompt ?? "", live?.alarm ? "bad" : "pinned");
    leverTarget = !arriving?.cohort && yard?.cohort.thrown ? -.55 : .55;
    // The gate's aspect stays off while a scorecard waits for an answer.
    const lamp = aspect.material as THREE.MeshStandardMaterial;
    const shown = arriving?.at === "signal" ? "off" : yard?.signal.aspect ?? "off";
    lamp.emissive.set(shown === "red" ? "#ff3b24" : "#3fd27a");
    lamp.emissiveIntensity = shown !== "off" ? 1.8 : 0;
    // The points and the sidings, and a batch waiting at MESSAGES.
    blade.visible = !!yard?.points && !arriving?.wagon;
    blade.rotation.y = yard?.points === "opus" ? -Math.atan2(points.x - siding.opus, sidingBack - points.z) : Math.atan2(siding.sonnet - points.x, sidingBack - points.z);
    for (const name of ["opus", "sonnet"] as const) {
      const list = (yard?.sidings[name] ?? []).slice(-4).reverse();
      wagons[name].forEach((wagon, index) => {
        wagon.visible = index < list.length;
        if (index < list.length) wagon.material = wagonMaterial[list[index]];
      });
    }
    waiting.visible = !!arriving?.wagon;
    if (arriving?.wagon) waiting.material = wagonMaterial[arriving.wagon];
    for (const line of Object.keys(piles) as (keyof typeof piles)[]) piles[line].forEach((letter, index) => { letter.visible = index < Math.min(6, (yard?.harm[line] ?? 0) * 2); });
    // What is waiting for an answer: an amber ring under it.
    pending.visible = !!arriving;
    if (arriving) {
      const [x, z] = arriving.at === "coupling" && arriving.car ? [carX[arriving.car.name], track.eval] : arriving.at === "points" ? [waitingAt.x, waitingAt.z]
        : arriving.at === "switch" ? [2.6, track.cohort] : fixtureAt[arriving.at];
      pending.position.set(x, top + .03, z);
    }
    // A new action pulses at its fixture, and the person there acts on it.
    if (yard?.pulse && yard.pulse.id !== pulseId) {
      pulseId = yard.pulse.id;
      pulseStart = performance.now();
      pulseHarm = yard.pulse.harm;
      const [x, z] = fixtureAt[yard.pulse.at];
      ring.position.set(x, top + .03, z);
      (ring.material as THREE.MeshBasicMaterial).color.set(pulseHarm ? "#ff4a3a" : "#3fd27a");
      ring.visible = true;
      cue(yard);
    }
    if (!yard?.pulse) { pulseId = -1; ring.visible = false; }
  }

  // ---- The people at the yard -----------------------------------------------------------------------------------------
  // Priya (resident 0) works the settings, the bench and the gate; Simon (resident 1) the live group and the batches.
  // Both rest in the aisle between the table and the release desk, and walk to the fixture an arrival waits at.
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  const stop = (x: number, z: number, face: THREE.Vector2, activity: Activity, seconds: readonly [number, number] = [6, 10]): Stop => ({ at: v(x, z), face, activity, seconds });
  const priyaRound: Stop[] = [stop(1.5, .72, v(2.5, -1.1), "work", [6, 10]), stop(2.9, -.25, v(2.9, -1.1), "work", [5, 8]), stop(4.0, -.22, v(3.0, -3.0), "stand", [3, 5])];
  const simonRound: Stop[] = [stop(3.05, .72, v(3.05, 1.7), "type", [8, 12]), stop(4.8, .35, v(5.45, -1.2), "stand", [3, 5])];
  const post: Record<Fixture, Stop> = {
    // A step back from the bench's left half: the camera looks along (−1, −1), so at the table's edge in front of the cars
    // or the slate she would stand between them and the camera (x − z under 2.4 keeps her clear of both).
    coupling: stop(2.0, .2, v(3.2, -1.1), "stand"), trials: stop(1.7, .05, v(slateAt.x, slateAt.z), "stand"), signal: stop(4.15, -.2, v(signalAt.x, signalAt.z), "stand"),
    // Beside, not under, the labels the room pins on the lever and the sidings.
    switch: stop(1.35, -.22, v(lever.x, lever.z), "stand"), points: stop(4.65, -.22, v(points.x, -1.4), "stand"),
  };
  const ownerOf = (at: Fixture) => at === "switch" || at === "points" ? 1 : 0;
  const days = [residents[0] ? new Routine(residents[0], priyaRound, 0, 23) : null, residents[1] ? new Routine(residents[1], simonRound, 0, 41) : null];
  type Beat = { until: number; at: Stop; doing: Activity };
  const beats: (Beat | null)[] = [null, null];
  let clock = 0, lastTime = 0;
  let harmSeen = 0;

  /** What the person at the fixture does once a move lands there: works the control for a move that changes something,
   *  turns to watch a release leave, or walks to the letters and phones the customers when wrong addresses went out. */
  function cue(yard: RailyardScene) {
    const pulse = yard.pulse!;
    const who = ownerOf(pulse.at);
    const harm = yard.harm.production + yard.harm.cohort + yard.harm.sonnet;
    const grew = harm > harmSeen;
    harmSeen = harm;
    if (grew) {
      const line = pulse.at === "signal" ? "production" : pulse.at === "switch" ? "cohort" : "sonnet";
      beats[who] = { until: clock + 4.5, at: stop(pileAt[line][0], -.25, v(pileAt[line][0], pileAt[line][1]), "talk"), doing: "talk" };
      return;
    }
    const acts = pulse.route === "pin" || pulse.route === "rollback" || pulse.at === "points" || pulse.route === "trials";
    if (pulse.at === "signal" && pulse.route === "green") { beats[who] = { until: clock + 2.4, at: { ...post.signal, face: v(6.0, -1.1) }, doing: "stand" }; return; }
    if (pulse.route === "red") { beats[who] = { until: clock + 2.2, at: { ...post[pulse.at], face: v(2.2, 1.7) }, doing: "talk" }; return; }
    beats[who] = { until: clock + (acts ? 2.6 : 1.6), at: post[pulse.at], doing: acts ? "work" : "stand" };
  }

  function tickPeople(delta: number, time: number) {
    const arriving = state?.arriving ?? null;
    days.forEach((day, who) => {
      if (!day) return;
      const beat = beats[who] && clock < beats[who]!.until ? beats[who] : null;
      if (!beat) beats[who] = null;
      // Waiting for an answer at this person's fixture: they stand there reading it.
      const waitingHere = arriving && ownerOf(arriving.at) === who ? post[arriving.at] : null;
      const target = beat?.at ?? waitingHere;
      if (target) day.send(target); else day.release(clock);
      day.update(delta, time, clock, beat ? beat.doing : waitingHere ? "stand" : undefined);
    });
  }

  apply(null);

  return {
    set(reaction: RoomReaction | null) {
      apply((reaction?.railyard as RailyardScene | undefined) ?? null);
    },
    // The camera comes in on what waits for an answer, the stage-2 page's fixture, or where the last move landed (also
    // while its result is read); with nothing yet, the table's middle.
    focus: () => {
      if (!state) return centre;
      if (state.arriving) return focusOf[state.arriving.at];
      if (state.view) return focusOf[state.view];
      if (state.pulse) return focusOf[state.pulse.at];
      return centre;
    },
    zoom: 1.7,
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = Math.min(.1, lastTime ? time - lastTime : 0);
      lastTime = time;
      clock += delta;
      const now = performance.now();
      const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      tickPeople(delta, time);
      // Settings that can change drift on their couplings; pinned ones sit square.
      for (const car of cars) {
        if (!car.floating || !car.group.visible) continue;
        car.group.position.x = carX[car.name] + (still ? 0 : Math.sin(time * 2.1 + car.phase) * .05);
        car.group.rotation.y = still ? .06 : Math.sin(time * 1.7 + car.phase) * .08;
      }
      if (departing) {
        const t = Math.min(1, (now - departing) / 900);
        release.position.x = t * 1.1;
        if (t >= 1) release.visible = false;
      }
      arm.rotation.z += (leverTarget - arm.rotation.z) * (still ? 1 : .12);
      const alarmMaterial = alarm.material as THREE.MeshStandardMaterial;
      const alarmed = state?.arriving?.cohort ? state.arriving.cohort.alarm : !!state?.cohort.alarm;
      alarmMaterial.emissiveIntensity = alarmed ? 1.6 + (still ? 0 : Math.sin(time * 9) * .8) : 0;
      if (state?.signal.aspect && state.signal.aspect !== "off" && state.arriving?.at !== "signal") (aspect.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 + (still ? 0 : Math.sin(time * 4) * .3);
      if (pending.visible) (pending.material as THREE.MeshBasicMaterial).opacity = still ? .85 : .55 + Math.sin(time * 3) * .3;
      if (ring.visible) {
        const t = (now - pulseStart) / 1600;
        if (t >= 1) ring.visible = false;
        else {
          const scale = 1 + (still ? 0 : t * .6);
          ring.scale.set(scale, scale, scale);
          (ring.material as THREE.MeshBasicMaterial).opacity = (1 - t) * .95;
        }
      }
    },
  };
}
