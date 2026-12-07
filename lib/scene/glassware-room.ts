// The office's evaluation and rollout room as a lab (components/glassware-desk.tsx drives it through
// RoomReaction.glassware, lib/missions/eval-glassware.ts folds the scene). A white lab bench stands behind the work desk,
// in the middle and right of the room. On it, left to right: the canary feed comes up a pipe from the floor, through a
// red stop valve, into a dosing funnel that splits the stream into a small beaker for pilot-v2 and a large one for the
// current version; a rack of five test tubes, one per slice (liquid level = coverage, cloudy = failures found, with a tag
// under each saying how many, the cap orange for a sound move and red for a wrong one); and two trays for disputes, held
// for staff or closed with no decision, with routine replies sliding off the front edge as they go out. Behind the bench
// a board carries the gauges (or last month's single blended dial), with orange cables from the gauges wired to the
// valve and grey ones to a bell; a cable can run to a gauge that isn't on the board at all.
// Before you decide, the place the item will act on is marked: its tube lifts and is ringed orange, the funnel or the
// pilot-v2 beaker is ringed, the board goes dark and is framed ("READING…") so its numbers aren't shown twice, or a slip
// hovers over the trays. The camera comes in on that place (and on each stage-2 setting's place).
// The two people in the room work the bench (drivesResidents): one at the rack, packing and capping tubes; the other
// at the valve and the trays, turning the wheel on a stop, taking a held slip, nodding a routine reply out.
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import type { RoomReaction } from "./room-reactions";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Stop } from "./routine";
import { baseScene, gaugeValue } from "../missions/eval-glassware";
import type { GaugeId, GlasswareScene, Place } from "../missions/eval-glassware";
import type { SliceId } from "../missions/packs/eval-glassware";

export type { GlasswareScene };

const benchTop = 1.0;
const bench = { x: 3.7, z: -1.55, width: 4.8, depth: 1.0 };
const feedX = 2.3;
const valveAt = new THREE.Vector3(feedX, 2.4, -1.55);
const tubeX = (index: number) => 3.45 + index * .34;
const tubeZ = -1.5;
const tubeHeight = .78;
const sliceOrder: readonly SliceId[] = ["routine", "appeals", "new-layout", "small-org", "grounding"];
const sliceName: Record<SliceId, string> = { routine: "ROUTINE", appeals: "APPEALS", "new-layout": "NEW FORM", "small-org": "SMALL ORG", grounding: "HANDOFFS" };
const board = { x: 4.4, y: 2.45, z: -2.62, width: 3.0, height: 1.3 };
const gaugeName: Record<GaugeId, string> = { appeals: "APPEALS, SO FAR", closures: "NO DECISION", handle: "HANDLE TIME", p95: "REPLY TIME", cost: "COST", score: "SCORE", accuracy: "ACCURACY" };
const candidateX = feedX - .45;
const orange = "#f26a1b";
const red = "#d6322a";
const blue = "#2f8fe0";
const ink = "#1f2b36";

/** Points in the room for the desk's labels (components/missions/room-answers.tsx) and the camera. */
export function glasswarePoint(at: Place, slice?: SliceId): readonly [number, number, number] {
  switch (at) {
    case "tubes": return [tubeX(slice ? sliceOrder.indexOf(slice) : 2), benchTop + tubeHeight + .25, tubeZ];
    case "funnel": return [feedX, 2.1, -1.5];
    case "valve": return [feedX, valveAt.y + .25, -1.4];
    case "board": return [board.x, board.y + board.height / 2 + .12, board.z + .05];
    case "tray": return [5.56, benchTop + .45, -1.45];
    case "candidate": return [candidateX, benchTop + .55, -1.45];
  }
}

function canvasPlane(width: number, height: number, pixels: [number, number]) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = pixels;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  mesh.castShadow = false;
  return { canvas, texture, mesh, g: canvas.getContext("2d")! };
}

/** A label strip on the bench's front face: one word per column, big enough to read from the room camera. */
function frontLabels(scene: THREE.Object3D, words: readonly string[], x: number, width: number, colors: readonly string[] = []) {
  const label = canvasPlane(width, .24, [Math.round(width * 600), 144]);
  const { g, canvas } = label;
  g.fillStyle = "#f7f9fa"; g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = orange; g.fillRect(0, 0, canvas.width, 10);
  const column = canvas.width / words.length;
  words.forEach((word, index) => {
    g.fillStyle = colors[index] ?? ink; g.font = "bold 40px Inter, Arial, sans-serif"; g.textAlign = "center";
    const parts = word.split("\n");
    parts.forEach((part, line) => g.fillText(part, column * (index + .5), parts.length > 1 ? 66 + line * 44 : 92));
  });
  label.texture.needsUpdate = true;
  label.mesh.position.set(x, .74, bench.z + bench.depth / 2 + .025);
  scene.add(label.mesh);
}

export function buildGlasswareRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const white = kit.material("#f3f5f6");
  const panel = kit.material("#e6eaed");
  const steel = kit.material("#9aa7b1");
  const accent = kit.material(orange);
  const glass = new THREE.MeshStandardMaterial({ color: "#dfeef8", transparent: true, opacity: .28, roughness: .08, metalness: 0, depthWrite: false, side: THREE.DoubleSide });

  // The bench: white top, legs, a lower shelf and an orange edge along the front.
  const { x: bx, z: bz, width: bw, depth: bd } = bench;
  kit.box(room, [bx, benchTop - .035, bz], [bw, .07, bd], white, true);
  for (const dx of [-bw / 2 + .12, bw / 2 - .12]) for (const dz of [-bd / 2 + .1, bd / 2 - .1]) kit.box(room, [bx + dx, (benchTop + .31) / 2, bz + dz], [.08, benchTop - .31, .08], steel, true);
  kit.box(room, [bx, .62, bz + bd / 2 - .02], [bw - .1, .5, .04], panel, true);
  kit.box(room, [bx, benchTop - .02, bz + bd / 2 + .01], [bw, .035, .035], accent);
  kit.box(room, [bx, .42, bz], [bw - .3, .04, bd - .15], panel);

  // The feed: up from the floor behind the bench, over, and down through the valve into the funnel.
  const pipe = kit.material("#c8d0d6");
  kit.box(room, [feedX, 1.53, -2.35], [.09, 2.44, .09], pipe);
  kit.box(room, [feedX, 2.75, -1.95], [.09, .09, .89], pipe);
  kit.box(room, [feedX, 2.4, -1.55], [.09, .7, .09], pipe);
  kit.box(room, [feedX, 2.4, -1.5], [.2, .2, .16], kit.material("#7c8a95"), true);
  kit.sign(room, "CANARY FEED", [feedX, 1.2, -2.29], .75, [ink, "#f7f9fa"]);
  kit.sign(room, "STOP VALVE", [feedX + .62, 2.62, -1.48], .7, [red, "#fff4ee"]);
  // The funnel on a ring stand, the splitter, and the two beakers.
  kit.box(room, [feedX + .5, 1.45, -1.78], [.04, .9, .04], steel);
  kit.box(room, [feedX + .25, 1.86, -1.68], [.5, .03, .03], steel);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(.3, .05, .34, 28, 1, true), glass);
  funnel.position.set(feedX, 1.86, -1.55);
  scene.add(funnel);
  kit.box(room, [feedX, 1.64, -1.55], [.5, .04, .06], kit.material("#cfd6db"));
  const beaker = (x: number, radius: number, height: number) => {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 28, 1, true), glass);
    shell.position.set(x, benchTop + height / 2, -1.5);
    scene.add(shell);
    for (let tick = 1; tick <= 4; tick += 1) kit.box(room, [x, benchTop + tick * height / 5, -1.5 + radius + .004], [.08, .01, .006], kit.material("#56697a"));
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(radius * .9, radius * .9, 1, 24), new THREE.MeshStandardMaterial({ color: blue, transparent: true, opacity: .82, roughness: .2 }));
    liquid.position.set(x, benchTop, -1.5);
    scene.add(liquid);
    return { liquid, height, level: 0, target: 0 };
  };
  const candidateBeaker = beaker(candidateX, .15, .34);
  const currentBeaker = beaker(feedX + .48, .22, .44);
  const stream = (x: number, top: number, bottom: number, width: number) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(width, width, top - bottom, 8), new THREE.MeshStandardMaterial({ color: blue, emissive: blue, emissiveIntensity: .35, transparent: true, opacity: .85 }));
    mesh.position.set(x, (top + bottom) / 2, -1.5);
    mesh.castShadow = false;
    scene.add(mesh);
    return mesh;
  };
  const feedStream = stream(feedX, 2.02, 1.72, .025);
  const candidateStream = stream(candidateX, 1.62, benchTop + .3, .014);
  const currentStream = stream(feedX + .48, 1.62, benchTop + .42, .03);
  const candidateLabel = canvasPlane(.95, .3, [600, 190]);
  candidateLabel.mesh.position.set(feedX - .32, .74, bz + bd / 2 + .025);
  scene.add(candidateLabel.mesh);
  const currentLabel = canvasPlane(.7, .3, [440, 190]);
  currentLabel.mesh.position.set(feedX + .55, .74, bz + bd / 2 + .025);
  scene.add(currentLabel.mesh);

  // The valve: a red handwheel that turns a quarter when a stop fires, and a lamp over it.
  const wheel = new THREE.Group();
  const wheelMaterial = new THREE.MeshStandardMaterial({ color: red, roughness: .5 });
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.17, .028, 10, 28), wheelMaterial));
  for (const angle of [0, Math.PI / 2]) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(.32, .025, .025), wheelMaterial);
    spoke.rotation.z = angle;
    wheel.add(spoke);
  }
  wheel.position.set(feedX, valveAt.y, -1.38);
  scene.add(wheel);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.08, 14, 10), new THREE.MeshStandardMaterial({ color: "#5a2a24", emissive: "#ff3b24", emissiveIntensity: 0 }));
  lamp.position.set(feedX, 2.86, -1.95);
  scene.add(lamp);

  // The rack of test tubes, one per slice, with graduated ticks.
  kit.box(room, [tubeX(2), benchTop + .03, tubeZ], [1.7, .06, .36], white, true);
  kit.box(room, [tubeX(2), benchTop + .5, tubeZ - .2], [1.7, .05, .06], white);
  for (const end of [-1, 1]) kit.box(room, [tubeX(2) + end * .85, benchTop + .27, tubeZ - .2], [.05, .5, .06], white);
  const tubes = sliceOrder.map((slice, index) => {
    const x = tubeX(index);
    // Shell, ticks, liquid and cap ride in one group, so the tube in front of you can lift out of the rack.
    const group = new THREE.Group();
    group.position.set(x, 0, tubeZ);
    scene.add(group);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, tubeHeight, 24, 1, true), glass);
    shell.position.set(0, benchTop + .06 + tubeHeight / 2, 0);
    group.add(shell);
    const bottom = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glass);
    bottom.position.set(0, benchTop + .06, 0);
    group.add(bottom);
    const tickMaterial = new THREE.MeshStandardMaterial({ color: "#56697a" });
    for (let tick = 1; tick <= 6; tick += 1) {
      const mark = new THREE.Mesh(new THREE.BoxGeometry(tick % 2 ? .06 : .1, .01, .006), tickMaterial);
      mark.position.set(0, benchTop + .06 + tick * tubeHeight / 7, .102);
      group.add(mark);
    }
    const material = new THREE.MeshStandardMaterial({ color: blue, transparent: true, opacity: .85, roughness: .25, emissive: blue, emissiveIntensity: .12 });
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, 1, 20), material);
    liquid.position.set(0, benchTop + .06, 0);
    group.add(liquid);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .07, 20), new THREE.MeshStandardMaterial({ color: "#e9edf0", roughness: .6 }));
    cap.position.set(0, benchTop + .06 + tubeHeight + .035, 0);
    group.add(cap);
    return { slice, group, liquid, material, cap, level: 0, target: 0, lift: 0 };
  });
  // The rack's label strip: each slice's name, and what its tube has found, so a cloudy tube reads as "failures found".
  const tubeLabel = canvasPlane(1.75, .3, [1050, 180]);
  tubeLabel.mesh.position.set(tubeX(2), .74, bench.z + bench.depth / 2 + .025);
  scene.add(tubeLabel.mesh);

  // Dispute trays: held for staff (white slips), closed with no decision (red slips in a red bin).
  kit.box(room, [5.3, benchTop + .03, -1.5], [.46, .06, .36], white, true);
  kit.box(room, [5.3, benchTop + .07, -1.33], [.46, .03, .02], accent);
  kit.box(room, [5.82, benchTop + .13, -1.5], [.42, .26, .36], kit.material("#c43a2c"), true);
  frontLabels(scene, ["HELD FOR\nSTAFF", "CLOSED,\nNO DECISION"], 5.56, .98, [ink, red]);
  const slips = (x: number, y: number, color: string) => Array.from({ length: 8 }, (_, index) => {
    const slip = new THREE.Mesh(new THREE.BoxGeometry(.3, .018, .22), new THREE.MeshStandardMaterial({ color, roughness: .9 }));
    slip.position.set(x + (index % 2 ? .015 : -.015), y + index * .024, -1.5 + (index % 3 - 1) * .01);
    slip.rotation.y = (index % 3 - 1) * .08;
    slip.visible = false;
    scene.add(slip);
    return slip;
  });
  const heldSlips = slips(5.3, benchTop + .075, "#fbfaf4");
  const closedSlips = slips(5.82, benchTop + .27, "#f3b2a6");
  // The reply about to go out hovers over the trays; a routine one sent straight out slides off the front edge.
  const slipMaterial = new THREE.MeshStandardMaterial({ color: "#fbfaf4", roughness: .9, transparent: true, opacity: 1 });
  const floating = new THREE.Mesh(new THREE.BoxGeometry(.3, .018, .22), slipMaterial);
  floating.visible = false;
  scene.add(floating);
  let slide: { started: number } | null = null;

  // The board behind the bench, on two posts, with a bell at its right end.
  kit.box(room, [board.x, board.y, board.z - .04], [board.width + .1, board.height + .1, .05], white, true);
  kit.box(room, [board.x, board.y - board.height / 2 - .06, board.z - .01], [board.width + .1, .04, .04], accent);
  for (const dx of [-board.width / 2 + .2, board.width / 2 - .2]) kit.box(room, [board.x + dx, (.31 + board.y - board.height / 2) / 2, board.z - .06], [.06, board.y - board.height / 2 - .31, .06], steel);
  const boardFace = canvasPlane(board.width, board.height, [1500, 650]);
  boardFace.mesh.position.set(board.x, board.y, board.z);
  scene.add(boardFace.mesh);
  const bellAt = new THREE.Vector3(board.x + board.width / 2 + .12, board.y + .45, board.z + .05);
  kit.box(room, [bellAt.x - .06, bellAt.y + .1, bellAt.z - .02], [.12, .03, .04], steel);
  const bell = new THREE.Mesh(new THREE.ConeGeometry(.09, .13, 16, 1, true), new THREE.MeshStandardMaterial({ color: "#c9a246", metalness: .4, roughness: .4, side: THREE.DoubleSide }));
  bell.position.copy(bellAt);
  scene.add(bell);
  // Cables: orange to the valve for a halt, grey to the bell for an alert.
  const cables = Array.from({ length: 4 }, () => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 6), new THREE.MeshStandardMaterial({ color: orange }));
    cable.visible = false;
    cable.castShadow = false;
    scene.add(cable);
    return cable;
  });

  // Where the item in front of you will act: an orange ring (tube, funnel, beaker) or an orange frame (the board).
  const ringMaterial = new THREE.MeshBasicMaterial({ color: orange, transparent: true, opacity: .9, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 8, 40), ringMaterial);
  ring.rotation.x = Math.PI / 2;
  ring.visible = false;
  scene.add(ring);
  const frame = new THREE.Group();
  for (const [dx, dy, w, h] of [[0, board.height / 2 + .07, board.width + .2, .035], [0, -board.height / 2 - .07, board.width + .2, .035], [-board.width / 2 - .1, 0, .035, board.height + .17], [board.width / 2 + .1, 0, .035, board.height + .17]] as const) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, .02), ringMaterial);
    bar.position.set(board.x + dx, board.y + dy, board.z + .02);
    frame.add(bar);
  }
  frame.visible = false;
  scene.add(frame);

  // A brief glow where the latest action landed.
  const glowMaterial = new THREE.MeshBasicMaterial({ color: orange, transparent: true, opacity: 0, depthWrite: false });
  const glow = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), glowMaterial);
  glow.visible = false;
  scene.add(glow);
  const glowAt: Record<Place, THREE.Vector3> = {
    tubes: new THREE.Vector3(tubeX(2), benchTop + .95, tubeZ + .1), funnel: new THREE.Vector3(feedX, 1.86, -1.45),
    valve: new THREE.Vector3(feedX, valveAt.y, -1.35), board: new THREE.Vector3(board.x, board.y + .75, board.z + .1), tray: new THREE.Vector3(5.56, benchTop + .3, -1.4),
    candidate: new THREE.Vector3(candidateX, benchTop + .4, -1.4),
  };
  // Where the camera centres for each place: low enough that what shows the result (a tube's tag on the bench's front
  // strip, the beakers' labels, the trays' slips) stays above the conversation box, high enough for the board and valve.
  const lookAt: Record<Place, THREE.Vector3> = {
    tubes: new THREE.Vector3(tubeX(2), benchTop + .3, tubeZ + .25), funnel: new THREE.Vector3(feedX + .15, benchTop + .5, -1.5),
    candidate: new THREE.Vector3(candidateX + .25, benchTop + .25, -1.45), valve: new THREE.Vector3(feedX + .35, 1.95, -1.6),
    board: new THREE.Vector3(board.x - .55, 1.75, -2.0), tray: new THREE.Vector3(5.45, benchTop + .1, -1.4),
  };
  const placeAt = (at: Place, slice?: SliceId) => at === "tubes" && slice ? new THREE.Vector3(tubeX(sliceOrder.indexOf(slice)), benchTop + .3, tubeZ + .25) : lookAt[at].clone();

  const gaugeSlots = (count: number) => Array.from({ length: count }, (_, index) => (index + .5) / count);
  function drawBoard(state: GlasswareScene) {
    const { g, canvas } = boardFace;
    // Dark while a reading is waiting on your decision: the box has the numbers; the board shows what they did after.
    if (state.pending?.at === "board") {
      g.fillStyle = "#3a4650"; g.fillRect(0, 0, canvas.width, canvas.height);
      g.fillStyle = "#c9d3da"; g.font = "bold 92px Inter, Arial, sans-serif"; g.textAlign = "center";
      g.fillText("READING…", canvas.width / 2, canvas.height / 2 + 30);
      boardFace.texture.needsUpdate = true;
      return;
    }
    g.fillStyle = "#fbfcfc"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = ink; g.font = "bold 46px Inter, Arial, sans-serif"; g.textAlign = "left";
    g.fillText(state.gauges.length === 1 && state.gauges[0] === "score" ? "RELEASE SCORE" : "READINGS", 36, 66);
    g.textAlign = "right"; g.fillStyle = "#56697a"; g.font = "bold 36px Inter, Arial, sans-serif";
    g.fillText(state.reading ? `CANARY DAY ${state.reading.day}` : "NO READING YET", canvas.width - 36, 64);
    const slots = gaugeSlots(state.gauges.length);
    const big = state.gauges.length <= 2;
    state.gauges.forEach((gauge, index) => {
      const cx = slots[index] * canvas.width;
      const cy = big ? 360 : 330;
      const radius = big ? 190 : 120;
      const value = gaugeValue(gauge, state.reading);
      const tone = !state.reading ? "#9aa7b1" : value.bad ? red : gauge === "score" ? "#2f9e5b" : blue;
      g.lineWidth = big ? 26 : 18; g.lineCap = "round";
      g.strokeStyle = "#e3e8ec"; g.beginPath(); g.arc(cx, cy, radius, Math.PI, 0); g.stroke();
      g.strokeStyle = tone; g.beginPath(); g.arc(cx, cy, radius, Math.PI, Math.PI + Math.PI * Math.max(.02, Math.min(1, value.fraction))); g.stroke();
      const angle = Math.PI + Math.PI * Math.min(1, value.fraction);
      g.strokeStyle = ink; g.lineWidth = 8; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(angle) * radius * .82, cy + Math.sin(angle) * radius * .82); g.stroke();
      g.fillStyle = ink; g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.fill();
      g.textAlign = "center"; g.fillStyle = tone; g.font = `bold ${big ? 70 : 46}px Inter, Arial, sans-serif`;
      g.fillText(value.text, cx, cy + (big ? 90 : 70));
      g.fillStyle = ink; g.font = `bold ${big ? 44 : 27}px Inter, Arial, sans-serif`;
      g.fillText(gaugeName[gauge], cx, cy + (big ? 150 : 116));
      const wire = state.wires.find(({ from }) => from === gauge);
      if (wire) {
        g.fillStyle = wire.action === "halt" ? orange : "#7c8a95";
        g.fillRect(cx - 95, cy + (big ? 178 : 148), 190, 52);
        g.fillStyle = "#fff"; g.font = "bold 32px Inter, Arial, sans-serif";
        g.fillText(wire.action === "halt" ? "→ STOP" : "→ BELL", cx, cy + (big ? 216 : 186));
      }
    });
    boardFace.texture.needsUpdate = true;
  }
  function gaugePoint(state: GlasswareScene, gauge: GaugeId) {
    const index = state.gauges.indexOf(gauge);
    const fraction = index < 0 ? 1.04 : gaugeSlots(state.gauges.length)[index];
    return new THREE.Vector3(board.x - board.width / 2 + fraction * board.width, board.y - board.height / 2 - .02, board.z + .03);
  }
  function placeCable(cable: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3) {
    const mid = from.clone().add(to).multiplyScalar(.5);
    const along = to.clone().sub(from);
    cable.position.copy(mid);
    cable.scale.set(1, along.length(), 1);
    cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize());
  }
  function drawLabels(state: GlasswareScene) {
    const write = (label: ReturnType<typeof canvasPlane>, title: string, line: string, tone: string) => {
      const { g, canvas } = label;
      g.fillStyle = "#f7f9fa"; g.fillRect(0, 0, canvas.width, canvas.height);
      g.fillStyle = tone; g.fillRect(0, 0, canvas.width, 12);
      g.textAlign = "center"; g.fillStyle = ink; g.font = "bold 46px Inter, Arial, sans-serif";
      g.fillText(title, canvas.width / 2, 78);
      g.fillStyle = tone; g.font = "bold 38px Inter, Arial, sans-serif";
      g.fillText(line, canvas.width / 2, 142);
      label.texture.needsUpdate = true;
    };
    const split = { idle: "NOT SET", random: "5% · LOTTERY", biased: "HAND-PICKED", thin: "1% · TRICKLE" }[state.funnel];
    const id = state.candidate.id;
    const asking = state.pending?.at === "candidate" ? state.pending.candidate : undefined;
    write(candidateLabel, id ? `PILOT-V2 · MODEL ${id}` : "PILOT-V2", asking ? `MODEL ${asking}?` : state.candidate.over ? "OVER A LIMIT" : split,
      asking ? orange : state.candidate.over || state.funnel === "biased" ? red : orange);
    write(currentLabel, "CURRENT", state.funnel === "biased" ? "OTHER WORK" : "THE REST", state.funnel === "biased" ? red : blue);
  }
  function drawTubeLabels(state: GlasswareScene) {
    const { g, canvas } = tubeLabel;
    g.fillStyle = "#f7f9fa"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = orange; g.fillRect(0, 0, canvas.width, 10);
    const column = canvas.width / sliceOrder.length;
    sliceOrder.forEach((slice, index) => {
      const tube = state.tubes[slice];
      const x = column * (index + .5);
      g.textAlign = "center"; g.fillStyle = ink; g.font = "bold 30px Inter, Arial, sans-serif";
      sliceName[slice].split(" ").forEach((part, line) => g.fillText(part, x, 50 + line * 32));
      const tag = tube.found > 0 ? `${tube.found} FOUND` : tube.level > .05 ? "NOTHING FOUND" : "EMPTY";
      g.fillStyle = tube.found > 0 ? orange : tube.mark === "bad" ? red : "#56697a"; g.font = "bold 24px Inter, Arial, sans-serif";
      g.fillText(tag, x, 150);
    });
    tubeLabel.texture.needsUpdate = true;
  }

  // ---- The people at the bench --------------------------------------------------------------------------------------
  // The rack is Frank's side of the bench, the valve and the trays Priya's. Both stay in front of the bench (z > −1),
  // to either side of the tubes and the funnel, so neither hides the gauges from the room camera.
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  const rackStand: Stop = { at: v(3.12, -.74), face: v(3.9, -1.5), activity: "work", seconds: [9, 14] };
  // While a tube is asked about, this person packs it from beside it (right of the first two, left of the others), far
  // enough to one side that their body doesn't hide that tube's tag on the bench's front strip from the room camera.
  const tubeStands = new Map(sliceOrder.map((slice, index) =>
    [slice, { at: v(tubeX(index) + (index < 2 ? .85 : -.32), -.8), face: v(tubeX(index), -1.5), activity: "work", seconds: [9, 14] } as Stop]));
  const rackRound: Stop[] = [
    rackStand,
    { at: v(5.0, -.8), face: v(4.6, -1.5), activity: "work", seconds: [6, 9] },
    { at: v(4.55, -.95), face: v(board.x, board.z), activity: "stand", seconds: [3, 5] },
  ];
  const valveStand: Stop = { at: v(1.58, -.86), face: v(feedX, -1.5), activity: "work", seconds: [8, 12] };
  // The trays and the beakers are worked from the bench's ends: from the front, the camera looks across a person's
  // shoulders straight at them, and the "Talk to" label over the head lands on the slips or the beaker.
  const trayStand: Stop = { at: v(6.55, -1.5), face: v(5.6, -1.5), activity: "work", seconds: [6, 9] };
  const feedStand: Stop = { at: v(1.0, -1.45), face: v(candidateX, -1.5), activity: "work", seconds: [6, 9] };
  const valveRound: Stop[] = [valveStand, { at: v(2.9, -.9), face: v(feedX, -1.5), activity: "talk", seconds: [4, 6], when: () => !!rackDay && rackDay.stop === rackStand && rackDay.settled }, trayStand];
  // residents[] follows the mission's interviews: Priya (who runs the canary) works the valve and the trays, Frank (who
  // looks after the test items) the rack.
  const rackDay = residents[1] ? new Routine(residents[1], rackRound, 0, 13) : null;
  const valveDay = residents[0] ? new Routine(residents[0], valveRound, 0, 37) : null;
  type Beat = { clip: "Interact" | "PickUp_Table" | "Idle_Talking_Loop" | "still"; until: number; face: THREE.Vector2 };
  let rackBeat: Beat | null = null;
  let valveBeat: Beat | null = null;
  let clock = 0;

  function cue(pulse: NonNullable<GlasswareScene["pulse"]>) {
    const at = (clip: Beat["clip"], seconds: number, face: THREE.Vector2): Beat => ({ clip, until: clock + seconds, face });
    if (pulse.at === "tubes") { if (!pulse.harm) rackBeat = at("Interact", 1.6, v(3.9, -1.5)); else rackBeat = at("still", 1.6, v(3.9, -1.5)); return; }
    if (pulse.at === "tray") {
      if (pulse.harm && pulse.route !== "staff" && pulse.route !== "stop") valveBeat = at("still", 2, v(5.82, -1.5));
      else if (pulse.route === "staff" || pulse.route === "stop") valveBeat = at("PickUp_Table", 1.8, v(5.3, -1.5));
      else valveBeat = at("Idle_Talking_Loop", 1.5, v(5.56, -1.0));
      return;
    }
    if (pulse.route === "stop") valveBeat = at("Interact", 1.8, v(feedX, -1.5));
    else valveBeat = at("Idle_Talking_Loop", 1.4, v(feedX, -1.5));
  }

  function tickPeople(delta: number, time: number) {
    const pending = state.pending;
    if (rackDay) {
      // While the other person works the funnel or the beaker from the rack's left end, this one works the far end of
      // the rack, so the two never stand in one spot.
      if (pending?.at === "tubes") rackDay.send(tubeStands.get(pending.slice ?? "routine") ?? rackStand);
      else if (pending?.at === "candidate" || pending?.at === "funnel") rackDay.send(rackRound[1]);
      else if (!rackBeat || clock > rackBeat.until) rackDay.release(clock);
      const beat = rackBeat && clock < rackBeat.until ? rackBeat : null;
      rackDay.update(delta, time, clock, beat ? (actor) => { if (beat.clip === "still") actor.walk(0, 0); else { actor.walk(0, 0); actor.act(beat.clip); } }
        : pending?.at === "tubes" ? (actor) => actor.work(time * 5, "pack") : undefined);
    }
    if (valveDay) {
      const post = pending?.at === "tray" ? trayStand : pending?.at === "candidate" || pending?.at === "funnel" ? feedStand
        : pending ? (pending.at === "tubes" ? null : valveStand) : null;
      if (post) valveDay.send(post); else if (!valveBeat || clock > valveBeat.until) valveDay.release(clock);
      const beat = valveBeat && clock < valveBeat.until ? valveBeat : null;
      valveDay.update(delta, time, clock, beat ? (actor) => { if (beat.clip === "still") actor.walk(0, 0); else { actor.walk(0, 0); actor.act(beat.clip); } }
        : post ? (actor) => actor.work(time * 4.2, "general") : undefined);
    }
  }

  let state: GlasswareScene = baseScene(null);
  let drawnBoard = "";
  let drawnLabels = "";
  let drawnTubes = "";
  let pulseId = -1;
  let glowUntil = 0;
  let wheelAngle = 0;
  let last = 0;
  let sent = 0;

  function apply(next: GlasswareScene) {
    state = next;
    const boardKey = JSON.stringify([next.gauges, next.wires, next.reading, next.pending?.at === "board"]);
    if (boardKey !== drawnBoard) { drawnBoard = boardKey; drawBoard(next); }
    const labelKey = JSON.stringify([next.funnel, next.candidate, next.pending?.at === "candidate" ? next.pending.candidate : null]);
    if (labelKey !== drawnLabels) { drawnLabels = labelKey; drawLabels(next); }
    const tubeKey = JSON.stringify(next.tubes);
    if (tubeKey !== drawnTubes) { drawnTubes = tubeKey; drawTubeLabels(next); }
    tubes.forEach((tube) => {
      const { level, cloudy, mark } = next.tubes[tube.slice];
      tube.target = level;
      tube.material.color.set(cloudy ? "#c7d2da" : blue);
      tube.material.emissive.set(cloudy ? "#8fa1ae" : blue);
      tube.material.opacity = cloudy ? .96 : .82;
      (tube.cap.material as THREE.MeshStandardMaterial).color.set(mark === "ok" ? orange : mark === "bad" ? red : "#e9edf0");
    });
    const running = next.flowing && next.valve === "open" && next.funnel !== "idle";
    feedStream.visible = running;
    candidateStream.visible = running;
    currentStream.visible = running;
    const hand = next.funnel === "biased" || next.candidate.over;
    (candidateStream.material as THREE.MeshStandardMaterial).color.set(hand ? "#f0a830" : blue);
    (candidateStream.material as THREE.MeshStandardMaterial).emissive.set(hand ? "#f0a830" : blue);
    candidateStream.scale.set(next.funnel === "thin" ? .4 : 1, 1, next.funnel === "thin" ? .4 : 1);
    candidateBeaker.target = next.funnel === "idle" ? 0 : next.funnel === "thin" ? .15 : .55;
    currentBeaker.target = next.funnel === "idle" ? .2 : .7;
    const candidateLiquid = candidateBeaker.liquid.material as THREE.MeshStandardMaterial;
    candidateLiquid.color.set(hand ? "#f0a830" : blue);
    heldSlips.forEach((slip, index) => { slip.visible = index < next.disputes.held; });
    closedSlips.forEach((slip, index) => { slip.visible = index < next.disputes.closed; });
    cables.forEach((cable, index) => {
      const wire = next.wires[index];
      cable.visible = !!wire;
      if (!wire) return;
      (cable.material as THREE.MeshStandardMaterial).color.set(wire.action === "halt" ? orange : "#8d99a3");
      placeCable(cable, gaugePoint(next, wire.from), wire.action === "halt" ? valveAt.clone().add(new THREE.Vector3(.12, .12, .1)) : bellAt.clone().add(new THREE.Vector3(0, -.05, 0)));
    });
    // The pending mark: a ring at the tube, funnel or beaker; a frame round the dark board; a slip over the trays.
    const pending = next.pending;
    ring.visible = !!pending && (pending.at === "tubes" || pending.at === "funnel" || pending.at === "candidate");
    frame.visible = pending?.at === "board";
    if (pending && ring.visible) {
      const radius = pending.at === "tubes" ? .15 : pending.at === "funnel" ? .36 : .2;
      ring.scale.set(radius, radius, radius);
      const at = pending.at === "tubes" ? new THREE.Vector3(tubeX(sliceOrder.indexOf(pending.slice ?? "routine")), benchTop + tubeHeight + .12, tubeZ)
        : pending.at === "funnel" ? new THREE.Vector3(feedX, 2.04, -1.55) : new THREE.Vector3(candidateX, benchTop + .36, -1.5);
      ring.position.copy(at);
    }
    tubes.forEach((tube) => { tube.lift = pending?.at === "tubes" && pending.slice === tube.slice ? .04 : 0; });
    floating.visible = pending?.at === "tray" && !slide;
    if (next.disputes.sent > sent && !pending) { slide = { started: performance.now() }; floating.visible = true; }
    sent = next.disputes.sent;
    if (next.pulse && next.pulse.id !== pulseId) {
      pulseId = next.pulse.id;
      glow.position.copy(glowAt[next.pulse.at]);
      glowMaterial.color.set(next.pulse.harm ? "#ff3b24" : orange);
      glow.visible = true;
      glowUntil = performance.now() + 1300;
      cue(next.pulse);
    }
    if (!next.pulse) pulseId = -1;
  }
  apply(state);

  return {
    set(reaction: RoomReaction | null) {
      const next = reaction?.glassware as GlasswareScene | undefined;
      apply(next ?? baseScene(null));
    },
    // The camera comes in on where the item in front of you will act, the setting a stage-2 page wires up, or (by hand,
    // while a result is read) where the last move landed.
    focus: () => state.pending ? placeAt(state.pending.at, state.pending.slice) : state.view ? placeAt(state.view)
      : state.follow && state.pulse ? placeAt(state.pulse.at) : null,
    zoom: 1.8,
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      const ease = 1 - Math.exp(-delta * 4);
      for (const tube of tubes) {
        tube.level += (tube.target - tube.level) * ease;
        const height = Math.max(.001, tube.level * (tubeHeight - .04));
        tube.liquid.scale.set(1, height, 1);
        tube.liquid.position.y = benchTop + .06 + height / 2;
        tube.liquid.visible = tube.level > .01;
        tube.group.position.y += (tube.lift - tube.group.position.y) * ease;
      }
      for (const cup of [candidateBeaker, currentBeaker]) {
        cup.level += (cup.target - cup.level) * ease;
        const height = Math.max(.001, cup.level * (cup.height - .03));
        cup.liquid.scale.set(1, height, 1);
        cup.liquid.position.y = benchTop + height / 2;
        cup.liquid.visible = cup.level > .01;
      }
      const shut = state.valve === "shut";
      wheelAngle += ((shut ? Math.PI / 2 : 0) - wheelAngle) * ease;
      wheel.rotation.z = wheelAngle;
      const lampMaterial = lamp.material as THREE.MeshStandardMaterial;
      lampMaterial.emissiveIntensity = shut ? 1.6 + Math.sin(time * 7) * .7 : 0;
      if (feedStream.visible) {
        const ripple = 1 + Math.sin(time * 18) * .12;
        feedStream.scale.x = ripple; feedStream.scale.z = ripple;
        currentStream.scale.x = 2 - ripple; currentStream.scale.z = 2 - ripple;
      }
      ringMaterial.opacity = .55 + Math.sin(time * 4) * .35;
      // The slip waiting over the trays bobs; a routine reply sent out slides off the bench's front edge and fades.
      if (slide) {
        const t = Math.min(1, (performance.now() - slide.started) / 1300);
        floating.position.set(5.3, benchTop + .3 - t * .35, -1.45 + t * .6);
        slipMaterial.opacity = 1 - Math.max(0, t - .6) / .4;
        if (t >= 1) { slide = null; floating.visible = false; slipMaterial.opacity = 1; }
      } else if (floating.visible) {
        floating.position.set(5.3, benchTop + .42 + Math.sin(time * 2.4) * .03, -1.45);
        floating.rotation.y = Math.sin(time * 1.3) * .12;
      }
      if (glow.visible) {
        const left = glowUntil - performance.now();
        if (left <= 0) { glow.visible = false; glowMaterial.opacity = 0; }
        else { glowMaterial.opacity = .45 * Math.min(1, left / 600); glow.scale.setScalar(1 + (1300 - left) / 1300 * .6); }
      }
      tickPeople(delta, time);
    },
  };
}
