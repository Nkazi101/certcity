// Jefferson Market Hall's cost-control room as a merchant's counter (components/scales-desk.tsx drives it through
// RoomReaction.scales). A long copper-topped counter runs across the front of the room. On it stands a big brass balance:
// the left pan carries the request (the sealed sack of the cached start, which glows when a request reuses it, and the
// loose weights riding after the breakpoint, each block sized by its tokens); the right pan carries the limits that hold
// the item in hand, each with a lamp. Left of the balance, a freestanding shelf holds what the request doesn't send.
// The beam tilts with the request's price: past the red chalk line on the slate post, the request is over $0.02; below
// the brass tick, it costs more than build 52's cached requests. A grade plate on the plinth names the model. Further
// along the counter sit the test tray of stamped weights with its slate card (a faulty build at 100% chalked red), three
// candidate files in front of it when a file is in hand, and CI's gauge with a lamp for build 52 and one for the faulty
// build. At the end stands the chalk price board.
// Inez (residents[0]) keeps to her limits and the tray; Cal (residents[1]) works the scale, the shelf, the gauge and the
// board. Each move travels from Cal's hands (or the chosen candidate) to where it lands, then the beam swings.
// While the weights card is being written (`pinned`) the room shows only what the card puts on the scale: no lamps, no
// scores, no figures against the limits; those come with the run.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import type { RoomReaction } from "./room-reactions";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Stop } from "./routine";
import { limits, money, parts, soundRequest } from "../missions/packs/market-scales";
import type { Part, TrayEntry } from "../missions/packs/market-scales";
import type { Concept, Place, Reading, ScalesScene } from "../missions/market-scales";

export type { ScalesScene };

const top = 1.3;                     // the counter's copper top
const counter = { x: 2.0, z: 3.2, width: 5.9 };
const scaleX = 1.0;
const pivotY = 2.62;
const arm = 1.3;
const hang = .66;
const panRadius = .48;
const trayX = 3.35;
const gaugeX = 4.5;
const board = { x: 6.35, z: 3.25, angle: .78, width: 2.3, height: 1.62, y: 2.08 };
const shelf = { x: -1.9, z: 3.0, width: .9, planks: [.86, 1.32] };
const candidateZ = counter.z + .39;
/** Where the part in hand waits on the counter, just behind the "On the counter" flag. */
const waitAt = { x: .4, z: counter.z + .2 };

/** Points in the room for the desk's markers (components/missions/room-answers.tsx) and the camera. */
const points: Record<Place, readonly [number, number, number]> = {
  sack: [-.5, 2.17, 3.12], pan: [-.12, 2.05, 3.25], shelf: [shelf.x, 1.5, shelf.z],
  "candidate-0": [trayX - .35, top + .25, candidateZ], "candidate-1": [trayX, top + .25, candidateZ], "candidate-2": [trayX + .35, top + .25, candidateZ],
  grade: [scaleX, top + .2, counter.z + .26], gauge: [gaugeX, 1.92, counter.z], counter: [.4, 1.35, 3.6],
  tray: [trayX, top + .3, counter.z + .05], board: [board.x, board.y + .2, board.z],
};
export function scalesPoint(place: Place, lift = 0): readonly [number, number, number] {
  const [x, y, z] = points[place];
  return [x, y + lift, z];
}
/** What the camera looks at for each place (lower than the markers, so the thing fills the frame). */
const look = (place: Place) => { const [x, y, z] = points[place]; return new THREE.Vector3(x, Math.max(.9, y - .4), z); };
/** By hand, for a part of the request: the middle of the scale, so the shelf, the sack, the pan and the lamps all show. */
const scaleView = new THREE.Vector3(.55, 1.6, 3.2);
/** March before it runs and after it ends: the counter and the board, the point dropped so they sit above the tall box. */
const overBox = new THREE.Vector3(-1.3, -2.6, 3.2);
/** Where the thing in hand sits before it's placed: the pans for a part of the request, the plate, tray, gauge or board. */
const homeOf = (kind: Concept): Place =>
  kind === "fit" ? "grade" : kind === "signed" || kind === "draft" ? "tray" : kind === "cache-field" ? "gauge" : kind === "lifecycle" ? "board" : "pan";

const partColor: Record<Part, string> = {
  policy: "#3f6b4f", rubric: "#4f7f7a", vendor: "#efe2c0", file: "#e6d3a6", records: "#b8733e",
  transcript: "#7d6b5a", summary: "#cfc3a4", folder: "#8a3f30", "old-policy": "#6f7d6a", note: "#e9d27a",
  rulebook: "#2f5a45", phone: "#d9d4c4", reference: "#efe2c0", copy: "#c99a6e",
};
const partWord: Record<Part, string> = {
  policy: "POLICY 3,800", rubric: "RUBRIC 900", vendor: "VENDOR ID", file: "FILE ID", records: "RECORDS 300",
  transcript: "TRANSCRIPT 6,000", summary: "SUMMARY 250", folder: "FOLDER 9,000", "old-policy": "OLD POLICY", note: "INEZ'S NOTE",
  rulebook: "RULEBOOK 5,600", phone: "OWNER'S MOBILE", reference: "DECISION REF", copy: "VENDOR'S COPY",
};
/** The parts every request is built from; the counter-variants (last year's policy, Inez's note) show only when in hand. */
const everyday: readonly Part[] = ["policy", "rubric", "vendor", "file", "records", "transcript", "summary", "folder"];
const kindColor: Partial<Record<Concept, string>> = { fit: "#e8c675", signed: "#c9a24a", draft: "#c9a24a", "cache-field": "#a3241b", lifecycle: "#f1ede0" };
const stampColor: Record<TrayEntry["stamp"], string> = { approved: "#3f9b5a", missing: "#c4452d", complete: "#7b8b8f" };
const blockHeight = (tokens: number) => .05 + .0028 * Math.sqrt(tokens);
/** Beam angle for a price: positive tips the request pan down. The red line is $0.02; level is about build 53's price. */
const tiltFor = (price: number) => THREE.MathUtils.clamp((price / limits.price - .72) * .45, -.24, .3);
const chalk = "'Chalkboard SE', 'Comic Sans MS', 'Segoe Print', sans-serif";
const shortModel = (id: string) => id.replace(/^claude-/, "").replace(/-5-5$/, " 5.5").toUpperCase();

function canvasPlane(width: number, height: number, pixels: [number, number], transparent = false) {
  const canvas = document.createElement("canvas");
  canvas.width = pixels[0];
  canvas.height = pixels[1];
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, transparent }));
  mesh.castShadow = false;
  return { canvas, texture, mesh, g: canvas.getContext("2d")! };
}

function rod(parent: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, radius: number, material: THREE.Material) {
  const length = from.distanceTo(to);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 6), material);
  mesh.position.copy(from).lerp(to, .5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  mesh.castShadow = false;
  parent.add(mesh);
  return mesh;
}

export function buildScalesRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const walnut = kit.material("#5a3a26");
  const copper = kit.material("#b8733e");
  const brassStatic = kit.material("#c9a24a");
  const slate = kit.material("#2c3436");
  const chalkWhite: [string, string] = ["#2c3436", "#f1ede0"];

  // ---- Static: the counter, the plinth and pillar, the price-line post, the shelf, the tray, the gauge stand, the easel.
  kit.box(room, [counter.x, (top - .05 + .31) / 2, counter.z], [counter.width, top - .05 - .31, .78], walnut, true);
  kit.box(room, [counter.x, top - .025, counter.z], [counter.width + .12, .05, .9], copper, true);
  for (let panel = 0; panel < 6; panel += 1) kit.box(room, [counter.x - counter.width / 2 + .5 + panel * .98, .78, counter.z + .395], [.82, .62, .02], kit.material("#6b4630"), true);
  kit.sign(room, "JEFFERSON MARKET · WEIGHTS & MEASURES", [counter.x - .4, 1.12, counter.z + .41], 2.6, ["#5a3a26", "#f3d9a4"]);
  kit.box(room, [scaleX, top + .05, counter.z], [.8, .1, .5], brassStatic, true);
  kit.cylinder(room, [scaleX, top + .62, counter.z], .14, 1.15, brassStatic);
  kit.box(room, [scaleX, pivotY - .05, counter.z], [.18, .12, .22], brassStatic, true);
  // The slate post at the request pan's side: a red chalk line at $0.02 and a brass tick at build 52's cached price.
  const postX = scaleX - arm - panRadius - .14;
  kit.box(room, [postX, top + .62, counter.z], [.1, 1.2, .3], slate, true);
  const lineY = pivotY - hang - Math.sin(tiltFor(limits.price)) * arm;
  const tickY = pivotY - hang - Math.sin(tiltFor(.0036)) * arm;
  kit.box(room, [postX + .02, lineY, counter.z], [.16, .028, .34], kit.material("#e2553f"));
  kit.box(room, [postX + .02, tickY, counter.z], [.16, .022, .34], brassStatic);
  kit.sign(room, "$0.02 LINE", [postX - .02, lineY + .07, counter.z + .16], .46, ["#2c3436", "#ff8a73"]);
  kit.sign(room, "BUILD 52", [postX - .02, tickY + .07, counter.z + .16], .46, ["#2c3436", "#e8c675"]);
  // The shelf: two planks on four posts, freestanding left of the post. What the request doesn't send stands on it.
  for (const dx of [-shelf.width / 2 + .03, shelf.width / 2 - .03]) for (const dz of [-.14, .14]) kit.box(room, [shelf.x + dx, (.31 + 1.62) / 2, shelf.z + dz], [.05, 1.62 - .31, .05], walnut);
  for (const y of shelf.planks) kit.box(room, [shelf.x, y, shelf.z], [shelf.width, .04, .34], kit.material("#7a5636"), true);
  kit.sign(room, "SHELF · NOT SENT", [shelf.x, 1.72, shelf.z + .16], .82, ["#5a3a26", "#f3d9a4"]);
  // A slate mat on the counter where the part in hand waits (so a copper-coloured block still stands out).
  kit.box(room, [waitAt.x, top + .006, waitAt.z], [.4, .012, .32], slate, true);
  // The test tray and its slate card.
  kit.box(room, [trayX, top + .03, counter.z + .05], [.95, .06, .55], kit.material("#8a6440"), true);
  for (const dz of [-.26, .26]) kit.box(room, [trayX, top + .07, counter.z + .05 + dz], [.95, .06, .03], kit.material("#7a5636"));
  kit.sign(room, "TEST FILES · HOLDOUT", [trayX, top - .1, counter.z + .41], 1.0, chalkWhite);
  kit.box(room, [trayX, top + .3, counter.z - .3], [.98, .5, .04], kit.material("#7a5636"), true);
  // CI's gauge on its stand.
  kit.box(room, [gaugeX, top + .25, counter.z - .05], [.1, .5, .1], kit.material("#3b3f40"));
  kit.cylinder(room, [gaugeX, top + .62, counter.z], .62, .06, brassStatic).rotation.x = Math.PI / 2;
  kit.sign(room, "CI GAUGE", [gaugeX, top - .1, counter.z + .41], .7, chalkWhite);
  // The price board on its easel.
  const easel = kit.group(room, [board.x, 0, board.z], board.angle);
  for (const dx of [-board.width / 2 - .02, board.width / 2 + .02]) kit.box(easel, [dx, board.y - .3, -.04], [.08, board.y + .3, .08], walnut);
  kit.box(easel, [0, board.y, -.04], [board.width + .16, board.height + .16, .06], walnut, true);
  kit.box(easel, [0, board.y - board.height / 2 - .12, .02], [board.width + .1, .05, .12], walnut);
  kit.sign(easel, "PRICE BOARD", [0, board.y + board.height / 2 + .2, -.01], 1.1, ["#5a3a26", "#f3d9a4"]);

  // ---- Dynamic: the beam and pans, the sack, the weights, the lamps, the grade plate, the tray, the gauge, the board. --
  const brass = new THREE.MeshStandardMaterial({ color: "#c9a24a", metalness: .55, roughness: .38 });
  const chain = new THREE.MeshStandardMaterial({ color: "#8d7a52", metalness: .5, roughness: .5 });
  const beam = new THREE.Group();
  beam.position.set(scaleX, pivotY, counter.z);
  scene.add(beam);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(arm * 2 + .12, .07, .09), brass);
  bar.castShadow = true;
  beam.add(bar);
  const pointer = new THREE.Mesh(new THREE.ConeGeometry(.045, .38, 8), brass);
  pointer.position.set(0, .22, 0);
  beam.add(pointer);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .5, 8), new THREE.MeshStandardMaterial({ color: "#7b2d22" }));
  pin.rotation.x = Math.PI / 2;
  pin.position.set(-.3, 0, 0);
  pin.visible = false;
  beam.add(pin);

  function hanger(x: number) {
    const group = new THREE.Group();
    group.position.set(x, 0, 0);
    beam.add(group);
    const knot = new THREE.Vector3(0, -.22, 0);
    rod(group, new THREE.Vector3(0, 0, 0), knot, .012, chain);
    for (let index = 0; index < 3; index += 1) {
      const angle = Math.PI / 2 + index * Math.PI * 2 / 3;
      rod(group, knot, new THREE.Vector3(Math.cos(angle) * panRadius * .92, -hang + .02, Math.sin(angle) * panRadius * .92), .01, chain);
    }
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(panRadius, panRadius * .86, .05, 28), brass);
    pan.position.y = -hang;
    pan.receiveShadow = true;
    group.add(pan);
    const load = new THREE.Group();
    load.position.y = -hang + .025;
    group.add(load);
    return { group, load };
  }
  const left = hanger(-arm);
  const right = hanger(arm);

  // The sealed sack: burlap, tied, with a wax seal. Glows gold when a request reuses it.
  const sackMaterial = new THREE.MeshStandardMaterial({ color: "#c9a46a", roughness: .95, emissive: "#ffcc55", emissiveIntensity: 0 });
  const sack = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), sackMaterial);
  body.scale.set(1.15, 1, 1);
  body.position.y = .19;
  sack.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, .1, 10), sackMaterial);
  neck.position.y = .41;
  sack.add(neck);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .02, 14), new THREE.MeshStandardMaterial({ color: "#a3241b" }));
  seal.rotation.x = Math.PI / 2;
  seal.position.set(0, .2, .2);
  sack.add(seal);
  kit.sign(sack, "SEALED", [0, .42 + .1, .02], .34, ["#5a3a26", "#f3d9a4"]);
  sack.position.set(-.2, 0, -.08);
  left.load.add(sack);

  // A block per part of a request, sized by its tokens: one on the pan when the request carries it loose, and a dimmed
  // twin on the shelf when the request doesn't carry it at all.
  function partBlock(part: Part, dim: boolean) {
    const height = blockHeight(parts[part].tokens);
    const group = new THREE.Group();
    const color = new THREE.Color(partColor[part]);
    if (dim) color.lerp(new THREE.Color("#6f6a60"), .45);
    const block = new THREE.Mesh(new THREE.BoxGeometry(.28, height, .24), new THREE.MeshStandardMaterial({ color, roughness: .8 }));
    block.position.y = height / 2;
    block.castShadow = true;
    group.add(block);
    kit.sign(group, partWord[part], [0, height / 2, .125], .27, dim ? ["#3a3e40", "#bdb8aa"] : ["#2c3436", "#f1ede0"]);
    group.userData.height = height;
    group.visible = false;
    return group;
  }
  const blocks = new Map<Part, THREE.Group>();
  const shelved = new Map<Part, THREE.Group>();
  // The part in hand waits on the counter, where the "On the counter" flag points, until it's placed (then Cal picks it
  // up and it travels to the sack, the pan or the shelf).
  const waiting = new Map<Part, THREE.Group>();
  for (const part of Object.keys(parts) as Part[]) {
    const onPan = partBlock(part, false);
    left.load.add(onPan);
    blocks.set(part, onPan);
    const onShelf = partBlock(part, true);
    onShelf.scale.setScalar(.72);
    scene.add(onShelf);
    shelved.set(part, onShelf);
    const onCounter = partBlock(part, false);
    onCounter.position.set(waitAt.x, top + .012, waitAt.z);
    scene.add(onCounter);
    waiting.set(part, onCounter);
  }

  // The limits on the other pan, each with a lamp; the labels follow the item's limits.
  const lamps = [0, 1, 2].map((index) => {
    const x = (index - 1) * .28;
    const weight = new THREE.Mesh(new THREE.CylinderGeometry(.1, .11, .2, 16), brass);
    weight.position.set(x, .1, 0);
    weight.castShadow = true;
    right.load.add(weight);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), brass);
    knob.position.set(x, .23, 0);
    right.load.add(knob);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 10), new THREE.MeshStandardMaterial({ color: "#2a2a2a", emissive: "#5fe08a", emissiveIntensity: 0 }));
    lamp.position.set(x, .32, 0);
    right.load.add(lamp);
    return lamp;
  });
  const limitLabels = canvasPlane(.86, .12, [512, 72]);
  limitLabels.mesh.position.set(0, .09, .14);
  right.load.add(limitLabels.mesh);
  kit.sign(right.load, "SIGNED LIMITS", [0, .5, 0], .6, ["#5a3a26", "#f3d9a4"]);

  // The grade plate on the plinth.
  const grade = canvasPlane(.78, .24, [512, 160]);
  grade.mesh.position.set(scaleX, top + .2, counter.z + .26);
  scene.add(grade.mesh);

  // A stamped test weight: brass, with a band in its stamp's colour.
  function testWeight() {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({ color: "#7b8b8f", roughness: .6 });
    const weight = new THREE.Mesh(new THREE.CylinderGeometry(.06, .065, .18, 14), brass);
    weight.position.y = .09;
    group.add(weight);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(.067, .067, .05, 14), material);
    band.position.y = .1;
    group.add(band);
    group.visible = false;
    scene.add(group);
    return { group, material };
  }
  const testWeights = Array.from({ length: 5 }, (_, index) => {
    const entry = testWeight();
    entry.group.position.set(trayX - .34 + index * .17, top + .06, counter.z + .05);
    return entry;
  });
  const trayCard = canvasPlane(.92, .46, [512, 256]);
  trayCard.mesh.position.set(trayX, top + .3, counter.z - .27);
  scene.add(trayCard.mesh);
  const trayLabel = canvasPlane(.9, .14, [512, 80]);
  trayLabel.mesh.position.set(trayX, top + .03, counter.z + .335);
  scene.add(trayLabel.mesh);

  // The three candidate files in front of the tray, each with its number chalked on a tag (no stamp until it's chosen).
  const candidates = [0, 1, 2].map((index) => {
    const entry = testWeight();
    entry.group.position.set(trayX - .35 + index * .35, top, candidateZ);
    entry.material.color.set("#d9c9a0");
    const tag = canvasPlane(.26, .09, [256, 88]);
    tag.mesh.position.set(0, .24, .02);
    entry.group.add(tag.mesh);
    return { ...entry, tag, drawn: "" };
  });

  // CI's gauge: a dial with a needle, and a lamp for build 52 and for the faulty build, each with its verdict chalked.
  const dial = canvasPlane(.5, .5, [256, 256], true);
  dial.mesh.position.set(gaugeX, top + .62, counter.z + .035);
  scene.add(dial.mesh);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(.018, .2, .01), new THREE.MeshStandardMaterial({ color: "#a3241b" }));
  needle.geometry.translate(0, .1, 0);
  needle.position.set(gaugeX, top + .62, counter.z + .05);
  scene.add(needle);
  const buildLamps = [0, 1].map((index) => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 10), new THREE.MeshStandardMaterial({ color: "#2a2a2a", emissive: "#5fe08a", emissiveIntensity: 0 }));
    lamp.position.set(gaugeX - .22 + index * .44, top + .06, counter.z + .2);
    scene.add(lamp);
    return lamp;
  });
  const lampWords = canvasPlane(.9, .16, [512, 92]);
  lampWords.mesh.position.set(gaugeX, top + .24, counter.z + .27);
  scene.add(lampWords.mesh);

  // The chalk price board.
  const slateBoard = canvasPlane(board.width, board.height, [1024, 720]);
  const boardAnchor = kit.group(scene, [board.x, 0, board.z], board.angle);
  slateBoard.mesh.position.set(0, board.y, 0);
  boardAnchor.add(slateBoard.mesh);

  // What travels when something is placed: a block from Cal's hands (or the chosen candidate) to where it lands.
  const travellerMaterial = new THREE.MeshStandardMaterial({ color: "#c9a24a", roughness: .6, emissive: "#000000" });
  const traveller = new THREE.Mesh(new THREE.BoxGeometry(.2, .12, .16), travellerMaterial);
  traveller.visible = false;
  scene.add(traveller);

  // ---- Drawing -------------------------------------------------------------------------------------------------------
  /** `undefined`: nothing on the scale yet. */
  function drawGrade(value: Reading["grade"] | undefined) {
    const { g, canvas, texture } = grade;
    g.fillStyle = "#3a2a1c"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = "#e8c675"; g.lineWidth = 6; g.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#cfc3a4"; g.font = `bold 30px ${chalk}`;
    g.fillText(value ? `GRADE FOR ${value.route.toUpperCase()}` : "THE SCALE'S GRADE", canvas.width / 2, 44);
    g.fillStyle = value && !value.model ? "#ff8a73" : "#f3d9a4"; g.font = `bold 50px ${chalk}`;
    g.fillText(!value ? "—" : value.model ? shortModel(value.model) : "NO MODEL", canvas.width / 2, 108);
    texture.needsUpdate = true;
  }
  function drawLimits(labels: readonly string[]) {
    const { g, canvas, texture } = limitLabels;
    g.fillStyle = "#5a3a26"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#f3d9a4"; g.font = `bold 38px ${chalk}`; g.textAlign = "center"; g.textBaseline = "middle";
    labels.forEach((label, index) => g.fillText(label, canvas.width / 2 + (index - 1) * .28 / .86 * canvas.width, canvas.height / 2 + 2));
    texture.needsUpdate = true;
  }
  /** `pinned`: the card is still being written, so the faulty builds are named but not scored yet. */
  function drawTray(tray: Reading["tray"] | null, pinned: boolean) {
    const { g, canvas, texture } = trayCard;
    g.fillStyle = "#2c3436"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.textBaseline = "middle"; g.textAlign = "left";
    g.fillStyle = "#f4d35e"; g.font = `bold 38px ${chalk}`; g.fillText("FAULTY BUILDS", 24, 44);
    const scores = tray?.scores ?? [];
    const step = scores.length > 2 ? 56 : 72;
    scores.forEach(({ name, score }, index) => {
      const blind = score === 1;
      g.fillStyle = pinned ? "#cfc9b8" : blind ? "#ff7b6b" : "#9be29b"; g.font = `bold ${scores.length > 2 ? 36 : 40}px ${chalk}`;
      g.fillText(pinned ? `${name.toUpperCase()}  · NOT SCORED YET` : `${name.toUpperCase()}  ${Math.round(score * 100)}%  ${blind ? "PASSES ✗" : "FAILS ✓"}`, 24, (scores.length > 2 ? 104 : 116) + index * step);
    });
    texture.needsUpdate = true;
    const label = trayLabel;
    label.g.fillStyle = "#3a2a1c"; label.g.fillRect(0, 0, label.canvas.width, label.canvas.height);
    label.g.font = `bold 40px ${chalk}`; label.g.textAlign = "center"; label.g.textBaseline = "middle";
    (tray?.files ?? []).slice(0, 5).forEach(({ id, stamp }, index) => {
      label.g.fillStyle = stamp === "complete" ? "#e6e1d3" : stampColor[stamp];
      label.g.fillText(`${id}${stamp[0].toUpperCase()}`, 512 * (.5 + (index - 2) * .17 / .9), 42);
    });
    label.texture.needsUpdate = true;
  }
  const fields = ["cache-read", "input", "bill", "latency"];
  function drawDial(field: string | null | undefined) {
    const { g, canvas, texture } = dial;
    const c = canvas.width / 2;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#f1ede0"; g.beginPath(); g.arc(c, c, c - 4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#5a3a26"; g.lineWidth = 8; g.stroke();
    g.font = `bold 24px ${chalk}`; g.textAlign = "center"; g.textBaseline = "middle";
    ["CACHE", "INPUT", "BILL", "LATENCY"].forEach((mark, index) => {
      const angle = Math.PI * (.85 + index * .433);
      g.fillStyle = field === fields[index] ? "#a3241b" : "#2c3436";
      g.fillText(mark, c + Math.cos(angle) * 78, c + Math.sin(angle) * 78);
    });
    g.fillStyle = field === null ? "#a3241b" : "#2c3436"; g.font = `bold 22px ${chalk}`;
    g.fillText(field === undefined ? "CI GAUGE" : field ? "CI READS" : "READS NOTHING", c, c + 70);
    texture.needsUpdate = true;
  }
  /** Under each lamp: the build, and (once lit) what CI did to it. */
  function drawLampWords(faulty: string, verdicts: readonly [string, string] | null) {
    const { g, canvas, texture } = lampWords;
    g.fillStyle = "#2c3436"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.textAlign = "center"; g.textBaseline = "middle";
    [["BUILD 52", verdicts?.[0]], [faulty.toUpperCase(), verdicts?.[1]]].forEach(([name, verdict], index) => {
      const x = canvas.width / 2 + (index ? 1 : -1) * canvas.width / 4;
      g.fillStyle = "#f1ede0"; g.font = `bold 30px ${chalk}`; g.fillText(name ?? "", x, verdict ? 26 : canvas.height / 2);
      if (verdict) { g.fillStyle = verdict === "PASSES" || verdict === "STOPPED" ? "#9be29b" : "#ff7b6b"; g.font = `bold 32px ${chalk}`; g.fillText(verdict, x, 66); }
    });
    texture.needsUpdate = true;
  }
  function drawCandidate(index: number, id: string | null) {
    const entry = candidates[index];
    const key = id ?? "";
    if (entry.drawn === key) return;
    entry.drawn = key;
    const { g, canvas, texture } = entry.tag;
    g.fillStyle = "#2c3436"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#f1ede0"; g.font = `bold 50px ${chalk}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(id ? `FILE ${id}` : "", canvas.width / 2, canvas.height / 2 + 2);
    texture.needsUpdate = true;
  }
  function drawBoard(state: ScalesScene | null) {
    const { g, canvas, texture } = slateBoard;
    g.fillStyle = "#283033"; g.fillRect(0, 0, canvas.width, canvas.height);
    // A faint chalk haze, so the slate reads as slate.
    g.fillStyle = "#ffffff08";
    for (let index = 0; index < 18; index += 1) g.fillRect((index * 157) % canvas.width, (index * 89) % canvas.height, 220, 40);
    g.textBaseline = "alphabetic";
    g.textAlign = "left";
    g.fillStyle = "#f4d35e"; g.font = `bold 50px ${chalk}`;
    g.fillText((state?.board.heading ?? "TODAY AT THE SCALES").toUpperCase(), 36, 66);
    g.fillStyle = "#cfc9b8"; g.font = `30px ${chalk}`;
    const labels = state?.reading?.lamps?.labels ?? ["≥94%", "≤$0.02", "<2 S"];
    g.fillText(`LIMITS  ${labels.join("  ·  ")}`, 36, 112);
    const w = state?.reading?.weighing;
    if (state?.pinned && state.reading) {
      // The card is still being written: say what sits on the pan, not what it weighs against the limits.
      g.fillStyle = "#cfc9b8"; g.font = `30px ${chalk}`;
      g.fillText(w ? `${w.sealed ? "A SEALED SACK" : "NO SACK SEALED"} · WEIGHED WHEN THE DAY RUNS` : "NO GRADE ON THE SCALE", 36, 168);
    } else if (w) {
      const figures = [[money(w.price), w.within.price], [`${w.p95.toFixed(2)} S`, w.within.p95], [`${Math.round(w.accuracy * 100)}%`, w.within.accuracy]] as const;
      let x = 36;
      g.font = `bold 46px ${chalk}`;
      for (const [text, ok] of figures) { g.fillStyle = ok ? "#9be29b" : "#ff7b6b"; g.fillText(text, x, 172); x += g.measureText(text).width + 40; }
      g.fillStyle = w.sealed ? w.reused ? "#f4d35e" : "#ff7b6b" : "#cfc9b8"; g.font = `30px ${chalk}`;
      g.fillText(w.sealed ? w.reused ? "SACK REUSED" : "SACK NEVER REUSED" : "NO SACK SEALED", x, 168);
    } else if (state?.reading) {
      g.fillStyle = "#ff7b6b"; g.font = `bold 42px ${chalk}`; g.fillText("NO MODEL ON THE SCALE", 36, 172);
    }
    g.strokeStyle = "#f1ede066"; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 196); g.lineTo(canvas.width - 30, 196); g.stroke();
    const rows = (state?.board.rows ?? []).slice(-7);
    rows.forEach((row, index) => {
      const y = 246 + index * 52;
      g.font = `34px ${chalk}`;
      g.fillStyle = row.bad && !state?.pinned ? "#ff7b6b" : "#f1ede0";
      g.textAlign = "left";
      let label = `${state?.pinned ? "· " : row.bad ? "✗ " : "✓ "}${row.label}`;
      while (g.measureText(label).width > 610 && label.length > 8) label = `${label.slice(0, -2)}…`;
      g.fillText(label, 36, y);
      g.textAlign = "right";
      g.fillText(row.value, canvas.width - 36, y);
    });
    const total = state?.board.total;
    if (total) {
      const y = canvas.height - 30;
      g.textAlign = "left"; g.font = `bold 42px ${chalk}`;
      const over = total.limit !== null && total.cents > total.limit;
      g.fillStyle = over ? "#ff7b6b" : "#f4d35e";
      g.fillText(`${total.label} $${(total.cents / 100).toFixed(2)}${total.limit !== null ? ` / $${(total.limit / 100).toFixed(0)}` : ""}`, 36, y);
      const beside = state?.board.beside;
      if (beside) { g.textAlign = "right"; g.fillStyle = "#cfc9b8"; g.font = `34px ${chalk}`; g.fillText(`${beside.label} $${(beside.cents / 100).toFixed(2)}`, canvas.width - 36, y); }
    }
    texture.needsUpdate = true;
  }

  // ---- The people: Inez at her limits and the tray, Cal at the scale, the shelf, the gauge and the board. -------------
  const inez = residents[0] ?? null;
  const cal = residents[1] ?? null;
  const v2 = (x: number, z: number) => new THREE.Vector2(x, z);
  const stop = (x: number, z: number, faceX: number, faceZ: number, activity: Stop["activity"], seconds: readonly [number, number] = [6, 10]): Stop =>
    ({ at: v2(x, z), face: v2(faceX, faceZ), activity, seconds });
  // Behind the counter (its back edge is at z 2.75) everyone walks along z 2.45; the board's face is on the far side of
  // its easel, so the way there runs round the counter's right end.
  // At the scale they stand a step back from the counter (z about 2), clear of the pillar and the right pan, so the camera
  // sees them over the beam (at z 2.45 the pillar and the beam hid Cal, and the limits pan Inez, at 1440×900).
  const at = {
    calCounter: stop(.4, 1.95, .4, 3.2, "work", [8, 12]),
    calGrade: stop(1.45, 2.0, scaleX, 3.2, "browse", [4, 7]),
    calShelf: stop(-1.42, 2.45, shelf.x, shelf.z, "work", [3, 5]),
    calGauge: stop(gaugeX, 2.45, gaugeX, 3.2, "work", [4, 6]),
    calBoard: stop(5.45, 4.45, 5.9, 3.72, "browse", [4, 6]),
    inezLimits: stop(2.45, 2.0, scaleX + arm, 3.2, "browse", [6, 10]),
    inezTray: stop(trayX, 2.45, trayX, 3.2, "work", [5, 8]),
    inezBoard: stop(5.85, 4.25, 5.95, 3.75, "work", [4, 6]),
  };
  const calRoutine = cal ? new Routine(cal, [at.calCounter, at.calGrade], 0, 13) : null;
  const inezRoutine = inez ? new Routine(inez, [at.inezLimits, { ...at.inezTray, activity: "browse", seconds: [3, 5] }], 0, 31) : null;
  const inFront = (x: number, z: number) => z > 3.75 || x > 5.05;
  /** Send someone to a stop, round the counter's end when the stop is on the other side of it. */
  function go(routine: Routine, actor: RoomResident, there: Stop) {
    const { x, z } = actor.person.position;
    const from = inFront(x, z), to = inFront(there.at.x, there.at.y);
    routine.send(from === to ? there : { ...there, via: from ? [v2(5.2, 4.3), v2(5.2, 2.5)] : [v2(5.2, 2.5), v2(5.2, 4.3)] });
  }
  /** Back to the round, from the counter's own side. */
  function settle(routine: Routine, actor: RoomResident, home: Stop) {
    const { x, z } = actor.person.position;
    if (inFront(x, z)) go(routine, actor, home); else routine.release(clock);
  }
  // Cal carries the thing in hand to the counter: a block he holds until it's placed.
  const heldMaterial = new THREE.MeshStandardMaterial({ color: "#c9a24a", roughness: .7 });
  const held = new THREE.Mesh(new THREE.BoxGeometry(.2, .12, .16), heldMaterial);
  held.position.set(.13, .92, .3);
  held.visible = false;
  if (cal) { cal.person.add(held); cal.hold(held); }

  type Clip = "Interact" | "PickUp_Table" | "talk" | "pack" | "chalk";
  /** A move acted out: where they go, what they do once there and for how long (counted from arrival). */
  type Beat = { stop: Stop; clip: Clip; seconds: number; issued: number; started: number | null; then?: Beat };
  let calBeat: Beat | null = null, inezBeat: Beat | null = null;
  const beat = (there: Stop, clip: Clip, seconds: number, then?: Beat): Beat => ({ stop: there, clip, seconds, issued: clock, started: null, then });
  /** The beat still running (moving on to its follow-up when it ends); a beat nobody reached in 8 s is dropped. */
  function live(current: Beat | null, routine: Routine): Beat | null {
    let entry = current;
    while (entry) {
      if (entry.started === null && routine.settled && routine.stop.at.equals(entry.stop.at)) entry.started = clock;
      const over = entry.started !== null ? clock > entry.started + entry.seconds : clock > entry.issued + 8;
      if (!over) return entry;
      entry = entry.then ? { ...entry.then, issued: clock, started: null } : null;
    }
    return null;
  }
  const doing = (clip: Clip, time: number) => (actor: RoomResident) => {
    if (clip === "pack") { actor.work(time * 9, "pack"); return; }
    if (clip === "chalk") { actor.work(time * 5, "general"); return; }
    actor.walk(0, 0);
    actor.act(clip === "talk" ? "Idle_Talking_Loop" : clip);
  };
  const calKinds = new Set<Concept>(["stable", "label", "records", "bulk", "fit", "cache-field"]);
  const files = (kind: Concept) => kind === "signed" || kind === "draft";

  /** After a move: who goes where and acts it out. In a run (stage 2 and 3) only a wrong step sends Inez to the board. */
  function cue(next: ScalesScene) {
    const placed = next.placed!;
    const reading = next.reading;
    const run = !!next.board.total;
    if (run) {
      if (!placed.correct && !inezBeat) inezBeat = beat(at.inezBoard, "chalk", 3);
      return;
    }
    if (files(placed.kind)) {
      // Inez slides the chosen file into the tray and stamps it, then reads the slate: still a build at 100%, she shakes her head.
      inezBeat = beat(at.inezTray, "pack", 1.8, reading?.tray.blind ? beat(at.inezTray, "talk", 2.2) : undefined);
      return;
    }
    if (placed.kind === "cache-field") calBeat = beat(at.calGauge, "Interact", 2.4);
    else if (placed.kind === "fit") calBeat = beat(at.calGrade, "Interact", 2);
    else if (placed.kind === "lifecycle") calBeat = beat(at.calBoard, "chalk", 2.6);
    else calBeat = beat(placed.at === "shelf" ? at.calShelf : at.calCounter, "PickUp_Table", 1.6);
    // A limit lamp gone red: Inez leans in and taps it. Any other miss: she turns to Cal about it.
    if (reading?.lamps?.bad.some(Boolean)) inezBeat = beat(at.inezLimits, "Interact", 2.4);
    else if (!placed.correct) inezBeat = beat(at.inezLimits, "talk", 2);
  }

  function tickPeople(delta: number, time: number) {
    const current = state?.current ?? null;
    const view = state?.view ?? null;
    const run = !!state?.board.total;
    if (cal && calRoutine) {
      calBeat = live(calBeat, calRoutine);
      const mine = current && calKinds.has(current.kind) ? current : null;
      let want: Stop | null = null;
      if (calBeat) want = calBeat.stop;
      else if (current?.kind === "lifecycle") want = at.calBoard;
      else if (mine) want = mine.kind === "cache-field" ? at.calGauge : mine.kind === "fit" ? at.calGrade : at.calCounter;
      else if (view) want = view === "gauge" ? at.calGauge : view === "board" ? at.calBoard : view === "grade" ? at.calGrade : view === "tray" ? null : at.calCounter;
      // In a run nobody places anything by hand: Cal shuttles between the counter and the board.
      else if (run) want = Math.floor(clock / 9) % 2 ? at.calBoard : at.calCounter;
      if (want) go(calRoutine, cal, want); else settle(calRoutine, cal, at.calCounter);
      // A part of the request waits on the counter instead (where the flag points); the rest he holds out.
      held.visible = !!mine && !calBeat && !mine.part;
      if (mine) heldMaterial.color.set(mine.part ? partColor[mine.part] : kindColor[mine.kind] ?? "#c9a24a");
      // Holding it out while his line shows; then acting the move out.
      const act = calBeat ? doing(calBeat.clip, time) : (mine || current?.kind === "lifecycle") ? doing("talk", time) : undefined;
      calRoutine.update(delta, time, clock, act);
    }
    if (inez && inezRoutine) {
      inezBeat = live(inezBeat, inezRoutine);
      const lampsBad = !!state?.reading?.lamps?.bad.some(Boolean) && !state?.pinned && !run;
      let want: Stop = at.inezLimits;
      let act: ((actor: RoomResident) => void) | undefined;
      if (inezBeat) { want = inezBeat.stop; act = doing(inezBeat.clip, time); }
      else if (current && files(current.kind)) { want = at.inezTray; act = doing("talk", time); }
      else if (view === "tray") want = at.inezTray;
      else if (current?.kind === "records") act = doing("talk", time);
      else if (lampsBad && clock % 5 < 1.4) act = doing("Interact", time);
      // Between items, and through a run, she stays by her limits.
      if (state) go(inezRoutine, inez, want); else settle(inezRoutine, inez, at.inezLimits);
      inezRoutine.update(delta, time, clock, act);
    }
  }

  // ---- State ---------------------------------------------------------------------------------------------------------
  let state: ScalesScene | null = null;
  let drawn = "", drawnGrade = "", drawnLimits = "", drawnTray = "", drawnDial = "", drawnLamps = "";
  let target = 0, angle = 0, velocity = 0, last = 0, token = -1, pulseUntil = 0, clock = 0;
  let pending: number | null = null;
  let travel: { from: THREE.Vector3; to: THREE.Vector3; start: number } | null = null;
  let gaugeLit = false;
  const scratch = new THREE.Vector3();

  function stack(sealedParts: readonly Part[], pan: readonly Part[], sealed: boolean) {
    const loose = sealed ? pan : [...sealedParts, ...pan];
    for (const [part, group] of blocks) group.visible = loose.includes(part);
    // Lay the loose weights in two columns on the pan's right half, tallest at the back column.
    const heights = [0, 0];
    loose.forEach((part, index) => {
      const group = blocks.get(part)!;
      const column = index % 2;
      group.position.set(.08 + column * .2, heights[column], column ? .1 : -.1);
      heights[column] += group.userData.height as number;
    });
    // Everything the request doesn't carry stands on the shelf, four to a plank (a counter-variant only while it's in play).
    const inPlay = state?.placed?.part ?? state?.current?.part;
    // The part still in hand waits on the counter, never on the shelf: standing there before the move would give the answer away.
    const inHand = !state?.placed ? state?.current?.part : undefined;
    const off = (Object.keys(parts) as Part[]).filter((part) => (everyday.includes(part) || part === inPlay) && part !== inHand && !sealedParts.includes(part) && !pan.includes(part)).slice(0, 8);
    for (const [part, group] of shelved) {
      const index = off.indexOf(part);
      group.visible = index >= 0;
      if (index < 0) continue;
      const plank = Math.floor(index / 4), slot = index % 4;
      group.position.set(shelf.x - .3 + slot * .2, shelf.planks[1 - plank] + .02, shelf.z + (slot % 2 ? .05 : -.05));
    }
  }

  /** Start the beam swinging to `next` (after the travelling block lands, when one is in the air). */
  function swing(next: number) {
    target = next;
    if (!reduced) velocity += .9 * Math.sign(target - angle || 1);
  }

  function apply(next: ScalesScene | null) {
    state = next;
    const reading = next?.reading ?? null;
    const w = reading?.weighing ?? null;
    const goal = next?.pinned || !w ? 0 : tiltFor(w.price);
    pin.visible = !!next?.pinned;
    if (next && next.token !== token) {
      token = next.token;
      pulseUntil = performance.now() + 1800;
      if (next.placed && !next.pinned && !reduced) {
        // From the chosen candidate, the counter (a part of the request) or Cal's hands.
        const from = next.placed.from ? new THREE.Vector3(...points[next.placed.from])
          : next.placed.part ? new THREE.Vector3(waitAt.x, top + .12, waitAt.z)
          : cal ? held.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(.4, 1.55, 2.9);
        travel = { from, to: new THREE.Vector3(...points[next.placed.at]).add(new THREE.Vector3(0, -.08, 0)), start: performance.now() };
        travellerMaterial.color.set(next.placed.part ? partColor[next.placed.part] : kindColor[next.placed.kind] ?? "#c9a24a");
        traveller.position.copy(from);
        traveller.visible = true;
        pending = goal;
      } else if (!next.pinned) { travel = null; traveller.visible = false; pending = null; swing(goal); }
      else target = goal;
      if (next.placed) cue(next);
    } else if (travel) pending = goal;
    else target = goal;
    if (reduced) { angle = target = goal; velocity = 0; pending = null; }
    // The request pan and the shelf.
    const request = reading?.request;
    sack.visible = !!w && w.sealed;
    // Only a weighed request shows whether the sack is reused; while the card is written it is just a sack.
    sackMaterial.color.set(w && w.sealed && !w.reused && !next?.pinned ? "#a8875a" : "#c9a46a");
    sack.scale.setScalar(w ? .75 + .35 * Math.min(1, w.sackTokens / 11000) : 1);
    if (request) stack(request.sack, request.pan, !!w?.sealed); else stack(soundRequest.sack, soundRequest.pan, false);
    if (!request) for (const group of blocks.values()) group.visible = false;
    const inHand = next && !next.placed ? next.current?.part ?? null : null;
    for (const [part, group] of waiting) group.visible = part === inHand;
    // The limits on the right pan: the item's own, lit once weighed.
    const lampsOn = !!reading?.lamps && !next?.pinned;
    lamps.forEach((lamp, index) => {
      const material = lamp.material as THREE.MeshStandardMaterial;
      material.emissive.set(reading?.lamps?.bad[index] ? "#ff4a35" : "#5fe08a");
      material.emissiveIntensity = lampsOn ? 1.8 : 0;
    });
    const labels = reading?.lamps?.labels ?? ["≥94%", "≤$0.02", "<2 S"];
    if (labels.join("|") !== drawnLimits) { drawnLimits = labels.join("|"); drawLimits(labels); }
    // The tray, and the candidates in front of it while a file is in hand.
    const trayFiles = reading?.tray.files ?? [];
    testWeights.forEach(({ group, material }, index) => {
      const entry = trayFiles[index];
      group.visible = !!entry;
      if (entry) material.color.set(stampColor[entry.stamp]);
    });
    const offered = next?.current?.candidates ?? null;
    candidates.forEach((entry, index) => {
      const file = offered?.[index];
      entry.group.visible = !!file;
      drawCandidate(index, file?.id ?? null);
    });
    // The gauge: the needle on the field CI reads; the lamps lit for a CI item by hand and on every run.
    const field = reading?.gauge.field ?? null;
    needle.rotation.z = field ? -(Math.PI * (.85 + fields.indexOf(field) * .433)) - Math.PI / 2 : Math.PI;
    gaugeLit = !!reading && !next?.pinned && (next?.placed?.kind === "cache-field" || !!next?.board.total);
    const gauge = reading?.gauge;
    buildLamps.forEach((lamp, index) => {
      const material = lamp.material as THREE.MeshStandardMaterial;
      const passes = index === 0 ? gauge?.passesGood : gauge?.passesFaulty;
      // Build 52 passing is right (green); the faulty build passing is the failure (red).
      material.emissive.set((index === 0) === !!passes ? "#5fe08a" : "#ff4a35");
      material.emissiveIntensity = gaugeLit ? 1.7 : 0;
    });
    const verdicts = gaugeLit && gauge ? [gauge.passesGood ? "PASSES" : "STOPPED ✗", gauge.passesFaulty ? "LET THROUGH" : "STOPPED"] as const : null;
    const lampKey = JSON.stringify([gauge?.faulty ?? "build 53", verdicts]);
    if (lampKey !== drawnLamps) { drawnLamps = lampKey; drawLampWords(gauge?.faulty ?? "build 53", verdicts); }
    const boardKey = JSON.stringify([next?.board, w && [w.price, w.p95, w.accuracy, w.sealed, w.reused], reading?.lamps?.labels, next?.reading ? 1 : 0, !!next?.pinned]);
    if (boardKey !== drawn) { drawn = boardKey; drawBoard(next); }
    const gradeKey = JSON.stringify(reading?.grade ?? null);
    if (gradeKey !== drawnGrade) { drawnGrade = gradeKey; drawGrade(reading?.grade); }
    const trayKey = JSON.stringify([reading?.tray ?? null, !!next?.pinned]);
    if (trayKey !== drawnTray) { drawnTray = trayKey; drawTray(reading?.tray ?? null, !!next?.pinned); }
    const dialKey = reading ? String(field) : "none";
    if (dialKey !== drawnDial) { drawnDial = dialKey; drawDial(reading ? field : undefined); }
  }
  apply(null);

  return {
    set: (reaction: RoomReaction | null) => apply((reaction?.scales as ScalesScene | undefined) ?? null),
    // The camera comes in on where the latest move landed, the thing in hand, or the line of the card being written; on a
    // run it stands back to take in the scale and the board.
    focus: () => {
      if (!state) return null;
      // March before it runs and once it's over: the box is tall, so the scale and the board are framed above it.
      if (state.end) return overBox.clone();
      if (state.board.total) return new THREE.Vector3(2.4, 1.6, counter.z);
      // A part of the request: the whole scale, from the shelf to the limits pan, with Cal between them.
      const onScale = (place: Place) => place === "sack" || place === "pan" || place === "shelf";
      if (state.placed) return onScale(state.placed.at) ? scaleView.clone() : look(state.placed.at);
      if (state.current) return onScale(homeOf(state.current.kind)) ? scaleView.clone() : look(homeOf(state.current.kind));
      if (state.view) return look(state.view === "sack" ? "pan" : state.view);
      return null;
    },
    // By hand the camera comes in close, so the sack, the slate, the lamps and the two people read at 1440×900; writing
    // the card it stands back a little (the box sits under the room); a run takes in the counter and the board.
    // A test file or CI's lamps are small, so the camera comes closer still for those.
    get zoom() {
      if (state?.end) return .8;
      if (state?.board.total) return 1.2;
      if (state?.pinned) return 1.6;
      const kind = state?.placed?.kind ?? state?.current?.kind;
      return kind && (files(kind) || kind === "cache-field") ? 2.7 : 2.2;
    },
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      const now = performance.now();
      if (travel) {
        const t = Math.min(1, (now - travel.start) / 800);
        traveller.position.lerpVectors(travel.from, travel.to, t);
        traveller.position.y += Math.sin(t * Math.PI) * .45;
        traveller.rotation.y = t * Math.PI;
        if (t >= 1) {
          travel = null;
          traveller.visible = false;
          if (pending !== null) { swing(pending); pending = null; }
        }
      }
      if (!reduced) {
        velocity += (target - angle) * 26 * delta;
        velocity *= Math.exp(-3.2 * delta);
        angle += velocity * delta;
      } else angle = target;
      beam.rotation.z = angle;
      left.group.rotation.z = -angle;
      right.group.rotation.z = -angle;
      const glowing = !!state?.reading?.weighing?.reused && !state.pinned;
      sackMaterial.emissiveIntensity = glowing ? (reduced ? .45 : .35 + Math.sin(time * 3) * .15 + (now < pulseUntil ? .4 : 0)) : 0;
      const bad = state?.reading?.lamps?.bad;
      if (bad && !state?.pinned) lamps.forEach((lamp, index) => {
        if (bad[index]) (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity = reduced ? 1.8 : 1.4 + Math.sin(time * 9) * .6;
      });
      // The faulty build let through: its lamp pulses red.
      if (gaugeLit && state?.reading?.gauge.passesFaulty) (buildLamps[1].material as THREE.MeshStandardMaterial).emissiveIntensity = reduced ? 1.7 : 1.2 + Math.sin(time * 8) * .6;
      if (cal) scratch.set(0, 0, 0);
      tickPeople(delta, time);
    },
  };
}
