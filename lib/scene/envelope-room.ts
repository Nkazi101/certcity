// The support pilot's review room as a service envelope (components/envelope-desk.tsx drives it through
// RoomReaction.envelope; lib/missions/service-envelope.ts folds the scene). Staged in the office's middle and right, clear
// of its furniture (lib/scene/mission-interior.ts roomFeatures "office", lib/scene/room-scenes.ts operations): the
// operations wall at the back (front face z −4.42), the cabinets at x −4.62 and 5.72 (z −3.94…−3.17), the light bars
// overhead (y 3.39, z −2.25…−1.89), the release desk (x 0.6…3.8, z 0.97…2.42) with DeShawn on its stool at (2.23, 2.9),
// the back desk (x −2.63…0.67, z −1.55…−0.3) with Priya at (−1.08, −0.18), and the shelf (x 5.97…7.27, z 0.32…1.04).
//   · The envelope: a big floor-standing chart behind the release desk, turned a little toward the camera. Reply time
//     (p95) runs across, cost per resolution up. Candidates A, B and C are physical discs that sit at their trial numbers
//     and slide when review is added or the pilot month drifts; a pin marks the one piloted. Agreed box edges, dashed
//     edges that measure something else, red stop lines, and a notes column (pinned notes, red stop notes) are drawn on it.
//   · The stop lamp on a post at the chart's left: dark until a stop fires.
//   · The dispute lane at the chart's right: the incoming tray, a barrier arm (down = held for staff, half up = some slip
//     through, up = open), the CLOSED · NO DECISION bin that fills when disputes close undecided, and the held-disputes desk
//     in front where tickets pile while nobody owns them, and flow to a staffer and a decided tray when someone does.
//     Customers whose disputes went wrong or wait undecided stand in front of that desk.
//   · The weekly review table at the front middle: an ask card stands on it, the asker beside it; a chair and a person
//     appear for every owner a feedback loop names (DeShawn himself steps over from his stool), each with a cable from
//     the chart. A cable to the vendor ends in a letterbox on the cabinet.
// The chart draws what a choice is, never whether it's right: no colour on a marker until the pilot month, and then only
// against a box that was actually agreed.
// Static frames go into the room (batched); everything that changes goes into the scene. Nothing allocates per frame.
import * as THREE from "three";
import { makePerson } from "./actors";
import { dressedFromPortrait } from "./portrait-looks";
import type { ModelKit } from "./model-kit";
import type { RoomReaction } from "./room-reactions";
import type { EnvelopeScene, Owner } from "../missions/service-envelope";

export type { EnvelopeScene };

const board = { x: 3.0, z: -2.85, turn: .16, width: 3.6, height: 2.3, bottom: .95 };
const pixels = { width: 2048, height: 1308 };
const plot = { left: 190, right: 1370, top: 170, bottom: 1150 };
const range = { p95: [1, 3.2] as const, cost: [1, 3.6] as const };
const lamp = { x: .78, z: -2.35, top: 2.75 };
const gate = { x: 4.78, z: -1.85, y: 1.12 };
const bin = { x: 6.2, z: -1.85 };
const disputeDesk = { x: 5.05, z: -.65, top: .9 };
const table = { x: .2, z: 3.3, top: .78 };
const letterbox = { x: 5.62, y: 1.55, z: -3.06 };
const asker = { x: -.85, z: 2.45 };
const ink = "#241d45";
const paper = "#f4f1fb";
const teal = "#1f8a80";
const red = "#d2402e";
const violet = "#5b4aa8";
const font = "Inter, 'Helvetica Neue', Arial, sans-serif";
const markerColors: Record<string, string> = { A: "#e0862a", B: "#3a6fd0", C: "#9b4fc0" };
const cableColors: Record<Owner, string> = { deshawn: "#e0862a", priya: "#2a8fbf", sponsor: "#8a6ad0", finance: "#c9a227", vendor: "#7a7f8a", desk: "#e0862a" };
/** Who sits where at the review table, and the card in front of them. */
const seats: readonly { owner: Exclude<Owner, "vendor" | "desk">; x: number; z: number; card: string; look: string }[] = [
  { owner: "deshawn", x: .2, z: 2.32, card: "SUPPORT · DESHAWN", look: "DeShawn Price" },
  { owner: "priya", x: 1.18, z: 3.3, card: "ENGINEERING", look: "Engineer on Priya's team" },
  { owner: "sponsor", x: -.78, z: 3.3, card: "SPONSOR · MARTIN", look: "Martin Cole" },
  { owner: "finance", x: .2, z: 4.28, card: "FINANCE · INES", look: "Ines Romero" },
];
/** The stakeholders who walk up to the table with an ask (Priya and DeShawn ask from where they work). */
const askers = ["Martin Cole", "Ines Romero", "Rosa Alvarez", "Kim Nguyen", "Tom Reyes"] as const;
const waitingSpots: readonly (readonly [number, number])[] = [[4.55, .2], [5.3, .25], [4.4, .9], [5.05, .95], [5.6, 1.6], [4.65, 1.65]];

function canvasPlane(width: number, height: number, size: readonly [number, number], transparent = false) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = size;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, transparent }));
  mesh.castShadow = false;
  return { canvas, texture, mesh, g: canvas.getContext("2d")! };
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, line: number, maxLines: number) {
  const words = text.split(/\s+/);
  let current = "";
  let lines = 0;
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (g.measureText(next).width > width && current) {
      if (lines === maxLines - 1) { g.fillText(`${current}…`, x, y + lines * line); return lines + 1; }
      g.fillText(current, x, y + lines * line);
      lines += 1;
      current = word;
    } else current = next;
  }
  if (current) g.fillText(current, x, y + lines * line);
  return lines + 1;
}

const px = (p95: number) => plot.left + (p95 - range.p95[0]) / (range.p95[1] - range.p95[0]) * (plot.right - plot.left);
const py = (cost: number) => plot.bottom - (cost - range.cost[0]) / (range.cost[1] - range.cost[0]) * (plot.bottom - plot.top);
/** A canvas pixel on the chart, in the board's own coordinates (its face is z = 0). */
const local = (x: number, y: number) => [-board.width / 2 + x / pixels.width * board.width, board.bottom + board.height - y / pixels.height * board.height] as const;

export function buildEnvelopeRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group) {
  const frame = kit.material("#3a3352");
  const steel = kit.material("#8d8aa0");
  const wood = kit.material("#b9a27e");
  const dark = kit.material("#2b2638");

  // ---- The envelope chart ---------------------------------------------------------------------------------------------
  const stand = kit.group(room, [board.x, 0, board.z], board.turn);
  const { width: bw, height: bh, bottom } = board;
  kit.box(stand, [0, bottom + bh / 2, -.04], [bw + .16, bh + .16, .06], frame, true);
  for (const side of [-1, 1]) {
    kit.box(stand, [side * (bw / 2 - .1), (bottom + .31) / 2, -.04], [.09, bottom - .31, .09], frame, true);
    kit.box(stand, [side * (bw / 2 - .1), .34, -.04], [.12, .05, .7], frame, true);
  }
  kit.box(stand, [0, bottom - .06, .03], [bw, .05, .1], steel);
  const face = kit.group(scene, [board.x, 0, board.z], board.turn);
  const chart = canvasPlane(bw, bh, [pixels.width, pixels.height]);
  chart.mesh.position.set(0, bottom + bh / 2, .005);
  face.add(chart.mesh);

  // The candidates: discs with their letter, sliding on the chart's face.
  const discs = (["A", "B", "C"] as const).map((id) => {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({ color: markerColors[id], roughness: .45, emissive: "#ff2a1a", emissiveIntensity: 0 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .05, 28), material);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = false;
    group.add(disc);
    const letter = canvasPlane(.19, .19, [128, 128], true);
    letter.g.fillStyle = "#ffffff"; letter.g.font = `900 104px ${font}`; letter.g.textAlign = "center"; letter.g.textBaseline = "middle";
    letter.g.fillText(id, 64, 70);
    letter.texture.needsUpdate = true;
    letter.mesh.position.z = .03;
    group.add(letter.mesh);
    const [x, y] = local(px(1), py(1));
    group.position.set(x, y, .03);
    face.add(group);
    return { id, group, material, x, y, tx: x, ty: y };
  });
  // The pilot pin: a needle, a head and a little PILOT flag, over whichever disc is piloted.
  const pin = new THREE.Group();
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .2, 8), new THREE.MeshStandardMaterial({ color: "#c9c6d6", metalness: .7, roughness: .3 }));
  needle.position.y = .12;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.055, 16, 12), new THREE.MeshStandardMaterial({ color: ink, roughness: .35 }));
  head.position.y = .24;
  const flag = canvasPlane(.3, .12, [256, 104]);
  flag.g.fillStyle = ink; flag.g.fillRect(0, 0, 256, 104);
  flag.g.fillStyle = "#ffffff"; flag.g.font = `800 64px ${font}`; flag.g.textAlign = "center"; flag.g.fillText("PILOT", 128, 76);
  flag.texture.needsUpdate = true;
  flag.mesh.position.set(.2, .26, 0);
  pin.add(needle, head, flag.mesh);
  for (const part of [needle, head]) part.castShadow = false;
  pin.visible = false;
  face.add(pin);

  // ---- The stop lamp --------------------------------------------------------------------------------------------------
  kit.cylinder(room, [lamp.x, .33, lamp.z], .42, .05, dark);
  kit.cylinder(room, [lamp.x, (lamp.top + .31) / 2, lamp.z], .07, lamp.top - .31, steel);
  kit.cylinder(room, [lamp.x, lamp.top + .02, lamp.z], .3, .06, dark);
  kit.sign(room, "STOP LAMP", [lamp.x, 1.25, lamp.z + .06], .7, [red, "#fff4ee"]);
  const beaconMaterial = new THREE.MeshStandardMaterial({ color: "#5a2622", emissive: "#ff3b24", emissiveIntensity: 0, transparent: true, opacity: .92 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.17, 20, 14), beaconMaterial);
  beacon.position.set(lamp.x, lamp.top + .18, lamp.z);
  beacon.castShadow = false;
  scene.add(beacon);
  const glow = new THREE.PointLight("#ff4a2a", 0, 4, 2);
  glow.position.set(lamp.x, lamp.top + .2, lamp.z + .3);
  scene.add(glow);

  // ---- The dispute lane -----------------------------------------------------------------------------------------------
  const sheet = kit.material("#fbf8ef");
  // The incoming tray on its stand, behind the gate.
  kit.box(room, [5.2, .66, -2.55], [.08, .7, .08], steel);
  kit.box(room, [5.2, 1.03, -2.55], [.62, .06, .44], frame, true);
  for (let index = 0; index < 4; index += 1) kit.box(room, [5.2, 1.08 + index * .035, -2.55], [.42, .025, .3], sheet);
  kit.sign(room, "DISPUTES IN", [5.2, 1.3, -2.32], .7, [violet, "#ffffff"]);
  // The gate post and its arm.
  kit.box(room, [gate.x, .33, gate.z], [.34, .05, .34], dark);
  kit.box(room, [gate.x, (gate.y + .31) / 2, gate.z], [.12, gate.y - .31, .12], frame, true);
  const laneSign = canvasPlane(.72, .3, [480, 200]);
  laneSign.mesh.position.set(gate.x, .72, gate.z + .07);
  scene.add(laneSign.mesh);
  const arm = new THREE.Group();
  arm.position.set(gate.x, gate.y, gate.z + .02);
  for (let index = 0; index < 5; index += 1) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(.22, .07, .06), new THREE.MeshStandardMaterial({ color: index % 2 ? "#ffffff" : violet, roughness: .5 }));
    stripe.position.x = .14 + index * .22;
    stripe.castShadow = false;
    arm.add(stripe);
  }
  scene.add(arm);
  // The bin where disputes land when they close with no decision.
  const binMaterial = kit.material("#7c2f26");
  kit.box(room, [bin.x, .58, bin.z], [.74, .55, .62], binMaterial, true);
  kit.box(room, [bin.x, .87, bin.z], [.8, .04, .68], dark);
  kit.sign(room, "CLOSED · NO DECISION", [bin.x, .62, bin.z + .32], .74, ["#7c2f26", "#fff2ea"]);
  const binSheets = Array.from({ length: 12 }, (_, index) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(.48, .03, .36), new THREE.MeshStandardMaterial({ color: "#fbf3e4" }));
    mesh.position.set(bin.x + (index % 2 ? .03 : -.03), .46 + index * .045, bin.z + (index % 3 - 1) * .03);
    mesh.rotation.y = (index * .37) % .4 - .2;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });
  // The held-disputes desk, its chair, the pile and the decided tray.
  const { x: dx, z: dz, top } = disputeDesk;
  for (const ox of [-.66, .66]) for (const oz of [-.32, .32]) kit.box(room, [dx + ox, (top + .31) / 2, dz + oz], [.07, top - .31, .07], steel);
  kit.box(room, [dx, top, dz], [1.5, .06, .8], wood, true);
  kit.sign(room, "HELD DISPUTES", [dx, .66, dz + .41], 1.1, [violet, "#ffffff"]);
  kit.box(room, [dx + .5, top + .05, dz], [.46, .04, .36], frame, true);
  kit.box(room, [dx, .74, dz - .62], [.46, .05, .44], dark, true);
  kit.box(room, [dx, 1.0, dz - .83], [.46, .52, .05], dark, true);
  for (const ox of [-.2, .2]) kit.box(room, [dx + ox, .52, dz - .62], [.04, .42, .38], steel);
  const pile = Array.from({ length: 10 }, (_, index) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(.36, .04, .27), new THREE.MeshStandardMaterial({ color: index % 2 ? "#fbf3e4" : "#f2ead6" }));
    mesh.position.set(dx - .38 + (index % 2) * .02, top + .05 + index * .044, dz + (index % 3 - 1) * .015);
    mesh.rotation.y = (index * .29) % .3 - .15;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });
  const decided = Array.from({ length: 10 }, (_, index) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(.38, .018, .28), new THREE.MeshStandardMaterial({ color: "#eef0ff" }));
    mesh.position.set(dx + .5, top + .08 + index * .022, dz);
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });
  const ownerCard = canvasPlane(.62, .16, [400, 104]);
  ownerCard.g.fillStyle = violet; ownerCard.g.fillRect(0, 0, 400, 104);
  ownerCard.g.fillStyle = "#ffffff"; ownerCard.g.font = `800 44px ${font}`; ownerCard.g.textAlign = "center"; ownerCard.g.fillText("DESHAWN'S TEAM", 200, 68);
  ownerCard.texture.needsUpdate = true;
  ownerCard.mesh.position.set(dx, top + .12, dz + .36);
  ownerCard.mesh.rotation.x = -.35;
  ownerCard.mesh.visible = false;
  scene.add(ownerCard.mesh);

  // ---- The weekly review table and the vendor's letterbox -------------------------------------------------------------
  kit.cylinder(room, [table.x, table.top - .03, table.z], 1.42, .06, wood);
  kit.cylinder(room, [table.x, (table.top + .31) / 2, table.z], .14, table.top - .31, steel);
  kit.cylinder(room, [table.x, .335, table.z], .62, .05, dark);
  // A tent card on the table, toward the back, so it reads over the tabletop.
  kit.box(room, [table.x - .25, table.top + .1, table.z - .32], [.82, .2, .04], dark);
  kit.sign(room, "WEEKLY REVIEW", [table.x - .25, table.top + .1, table.z - .295], .8, [violet, "#ffffff"]);
  kit.box(room, [letterbox.x, letterbox.y, letterbox.z], [.5, .36, .14], kit.material("#6f7480"), true);
  kit.box(room, [letterbox.x, letterbox.y + .07, letterbox.z + .075], [.3, .03, .01], dark);
  kit.sign(room, "VENDOR · MONTHLY", [letterbox.x, letterbox.y - .3, letterbox.z + .02], .62, ["#4a4f5c", "#ffffff"]);

  const people = new THREE.Group();
  scene.add(people);
  const seated = seats.map((seat, index) => {
    const chair = new THREE.Group();
    const chairMaterial = new THREE.MeshStandardMaterial({ color: "#3a3352", roughness: .6 });
    const seatBox = new THREE.Mesh(new THREE.BoxGeometry(.46, .05, .44), chairMaterial);
    seatBox.position.y = .74;
    const back = new THREE.Mesh(new THREE.BoxGeometry(.46, .52, .05), chairMaterial);
    back.position.set(0, 1.0, -.22);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(.06, .42, .06), chairMaterial);
    leg.position.y = .52;
    chair.add(seatBox, back, leg);
    const angle = Math.atan2(table.x - seat.x, table.z - seat.z);
    chair.position.set(seat.x, 0, seat.z);
    chair.rotation.y = angle;
    chair.visible = false;
    scene.add(chair);
    const person = makePerson(kit, people, [["#2f4a6a", "#8a5a3c", "#1d1714"], ["#3d5a4a", "#e0b48f", "#3a2a22"], ["#4a3a5a", "#c69572", "#2a211c"], ["#6a4a2a", "#a5714f", "#1d1714"]][index] as [string, string, string],
      .98, index + 2, 1, dressedFromPortrait(undefined, seat.look));
    person.person.position.set(seat.x, .31, seat.z);
    person.person.rotation.y = angle;
    person.sit(.45);
    person.person.visible = false;
    const card = canvasPlane(.5, .13, [420, 108]);
    card.g.fillStyle = "#ffffff"; card.g.fillRect(0, 0, 420, 108);
    card.g.strokeStyle = cableColors[seat.owner]; card.g.lineWidth = 10; card.g.strokeRect(5, 5, 410, 98);
    card.g.fillStyle = ink; card.g.font = `800 40px ${font}`; card.g.textAlign = "center"; card.g.fillText(seat.card, 210, 68);
    card.texture.needsUpdate = true;
    card.mesh.position.set(table.x + (seat.x - table.x) * .5, table.top + .09, table.z + (seat.z - table.z) * .5);
    card.mesh.rotation.y = .5;
    card.mesh.visible = false;
    scene.add(card.mesh);
    return { ...seat, chair, person, card: card.mesh };
  });
  const staffer = makePerson(kit, people, ["#5b4aa8", "#c69572", "#2a211c"], .97, 3, 1, dressedFromPortrait(undefined, "Support agent on shift"));
  staffer.person.position.set(dx, .31, dz - .62);
  staffer.sit(.45);
  staffer.person.visible = false;
  const standing = askers.map((name, index) => {
    const figure = makePerson(kit, people, [["#3b3f5c", "#c69572", "#2a211c"], ["#7a4a3a", "#8a5a3c", "#1d1714"], ["#5b4aa8", "#e0b48f", "#5d4636"], ["#2f5a5a", "#a5714f", "#2a211c"], ["#4a4a4a", "#d9a47c", "#3a2a22"]][index] as [string, string, string],
      .99, index + 1, 1, dressedFromPortrait(undefined, name));
    figure.person.position.set(asker.x, .31, asker.z);
    figure.person.rotation.y = Math.atan2(table.x - asker.x, table.z - asker.z);
    figure.person.visible = false;
    return { name, figure };
  });
  const customers = waitingSpots.map(([x, z], index) => {
    const figure = makePerson(kit, people, [["#8a6a4a", "#c69572", "#2a211c"], ["#4a6a8a", "#8a5a3c", "#1d1714"], ["#7a3a4a", "#e0b48f", "#5d4636"], ["#5a6a3a", "#a5714f", "#2a211c"], ["#6a5a7a", "#d9a47c", "#3a2a22"], ["#3a5a5a", "#6e4a3c", "#1d1714"]][index] as [string, string, string],
      .95 + (index % 3) * .03, index + 1);
    figure.person.position.set(x, .31, z);
    figure.person.rotation.y = Math.atan2(dx - x, dz - z);
    figure.person.visible = false;
    return figure;
  });
  const askCard = canvasPlane(.98, .62, [1040, 660]);
  askCard.mesh.position.set(table.x + .48, table.top + .36, table.z + .3);
  askCard.mesh.rotation.y = .55;
  askCard.mesh.visible = false;
  scene.add(askCard.mesh);
  const cardStand = new THREE.Mesh(new THREE.BoxGeometry(.5, .05, .14), new THREE.MeshStandardMaterial({ color: "#3a3352" }));
  cardStand.position.set(table.x + .48, table.top + .03, table.z + .3);
  cardStand.rotation.y = .55;
  cardStand.visible = false;
  scene.add(cardStand);

  // ---- Cables from the chart to whoever watches it -------------------------------------------------------------------
  /** A point in the board's own coordinates, in the room. */
  const onBoard = (x: number, y: number, z = .04) => new THREE.Vector3(
    board.x + x * Math.cos(board.turn) + z * Math.sin(board.turn), y, board.z - x * Math.sin(board.turn) + z * Math.cos(board.turn));
  const start = onBoard(local(plot.left, plot.bottom)[0] - .05, local(plot.left, plot.bottom)[1] - .1);
  const right = onBoard(board.width / 2 - .05, board.bottom + .25);
  const cablePath = (owner: Owner): THREE.Vector3[] => {
    if (owner === "desk") return [right.clone(), new THREE.Vector3(4.5, .34, -2.9), new THREE.Vector3(4.42, .34, -1.6), new THREE.Vector3(4.42, .34, -.95),
      new THREE.Vector3(4.5, top + .03, -.75), new THREE.Vector3(dx - .1, top + .05, -.6)];
    if (owner === "vendor") return [onBoard(board.width / 2 - .05, letterbox.y + .05), new THREE.Vector3(5.05, letterbox.y + .05, -3.12), new THREE.Vector3(letterbox.x - .25, letterbox.y, letterbox.z + .02)];
    const seat = seats.find((entry) => entry.owner === owner)!;
    const offset = { deshawn: -.09, priya: -.03, sponsor: .03, finance: .09 }[owner];
    return [
      start.clone(), new THREE.Vector3(start.x - .05, .34, start.z + .2), new THREE.Vector3(1.0 + offset, .34, -1.0),
      new THREE.Vector3(.35 + offset, .34, .6), new THREE.Vector3(-.3 + offset, .34, 1.9), new THREE.Vector3(-.25 + offset, .34, 2.9), new THREE.Vector3(table.x - .1 + offset, .34, table.z),
      new THREE.Vector3(table.x + offset, table.top - .1, table.z), new THREE.Vector3(table.x + (seat.x - table.x) * .42, table.top + .02, table.z + (seat.z - table.z) * .42),
    ];
  };
  const cables = (["deshawn", "priya", "sponsor", "finance", "vendor", "desk"] as const).map((owner) => {
    const curve = new THREE.CatmullRomCurve3(cablePath(owner), false, "centripetal", .3);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, .022, 8, false), new THREE.MeshStandardMaterial({ color: cableColors[owner], roughness: .55 }));
    mesh.castShadow = false;
    mesh.visible = false;
    scene.add(mesh);
    return { owner, mesh };
  });

  // ---- Drawing --------------------------------------------------------------------------------------------------------
  function drawChart(state: EnvelopeScene | null) {
    const { g } = chart;
    const { width, height } = pixels;
    g.fillStyle = paper; g.fillRect(0, 0, width, height);
    // Graph paper.
    g.strokeStyle = "#e1dbf1"; g.lineWidth = 2;
    for (let x = plot.left; x <= plot.right; x += 26.8) { g.beginPath(); g.moveTo(x, plot.top); g.lineTo(x, plot.bottom); g.stroke(); }
    for (let y = plot.bottom; y >= plot.top; y -= 25.1) { g.beginPath(); g.moveTo(plot.left, y); g.lineTo(plot.right, y); g.stroke(); }
    // Title bar, and the week when the pilot month runs.
    g.fillStyle = ink; g.fillRect(0, 0, width, 112);
    g.fillStyle = "#ffffff"; g.font = `800 52px ${font}`; g.textAlign = "left";
    g.fillText("THE SERVICE ENVELOPE · SUPPORT PILOT", 40, 76);
    if (state?.caption) {
      g.font = `800 40px ${font}`; g.textAlign = "right"; g.fillStyle = "#ffd76a";
      g.fillText(state.caption, width - 36, 74);
    }
    // Axes and ticks.
    g.strokeStyle = ink; g.lineWidth = 6;
    g.beginPath(); g.moveTo(plot.left, plot.top - 10); g.lineTo(plot.left, plot.bottom); g.lineTo(plot.right + 10, plot.bottom); g.stroke();
    g.fillStyle = ink; g.font = `700 32px ${font}`; g.textAlign = "center";
    for (const tick of [1, 1.5, 2, 2.5, 3]) { g.fillText(`${tick.toFixed(1)} s`, px(tick), plot.bottom + 46); g.fillRect(px(tick) - 2, plot.bottom, 4, 14); }
    g.textAlign = "right";
    for (const tick of [1, 1.5, 2, 2.5, 3, 3.5]) { g.fillText(`${tick.toFixed(1)}¢`, plot.left - 18, py(tick) + 11); g.fillRect(plot.left - 14, py(tick) - 2, 14, 4); }
    g.font = `800 34px ${font}`; g.textAlign = "center";
    g.fillText("REPLY TIME · P95", (plot.left + plot.right) / 2, height - 44);
    g.save(); g.translate(46, (plot.top + plot.bottom) / 2); g.rotate(-Math.PI / 2); g.fillText("COST PER RESOLUTION", 0, 0); g.restore();
    if (!state) { chart.texture.needsUpdate = true; return; }

    // The agreed box: shaded under the solid edges, from the axes out.
    const solid95 = state.edges.find(({ axis, dashed }) => axis === "p95" && !dashed);
    const solidCost = state.edges.find(({ axis, dashed }) => axis === "cost" && !dashed);
    if (solid95 || solidCost) {
      const right95 = solid95 ? px(solid95.at) : plot.right;
      const topCost = solidCost ? py(solidCost.at) : plot.top;
      g.fillStyle = `${teal}2e`;
      g.fillRect(plot.left, topCost, right95 - plot.left, plot.bottom - topCost);
    }
    // Edges, each labelled with what it measures.
    let dashedRow = 0;
    for (const edge of state.edges) {
      g.strokeStyle = edge.dashed ? "#7b6fa8" : teal;
      g.lineWidth = edge.dashed ? 7 : 12;
      g.setLineDash(edge.dashed ? [26, 18] : []);
      g.beginPath();
      if (edge.axis === "p95") { g.moveTo(px(edge.at), plot.top); g.lineTo(px(edge.at), plot.bottom); }
      else { g.moveTo(plot.left, py(edge.at)); g.lineTo(plot.right, py(edge.at)); }
      g.stroke();
      g.setLineDash([]);
      g.font = `800 30px ${font}`;
      const label = edge.label;
      const labelWidth = g.measureText(label).width + 24;
      if (edge.axis === "p95") {
        const y = plot.top + 18 + (edge.dashed ? 52 * (++dashedRow) : 0);
        const x = Math.min(plot.right - labelWidth, px(edge.at) + 10);
        g.fillStyle = edge.dashed ? "#7b6fa8" : teal; g.fillRect(x, y, labelWidth, 44);
        g.fillStyle = "#ffffff"; g.textAlign = "left"; g.fillText(label, x + 12, y + 32);
      } else {
        const y = py(edge.at) - 52 - (edge.dashed ? 52 : 0);
        const x = plot.right - labelWidth;
        g.fillStyle = edge.dashed ? "#7b6fa8" : teal; g.fillRect(x, y, labelWidth, 44);
        g.fillStyle = "#ffffff"; g.textAlign = "left"; g.fillText(label, x + 12, y + 32);
      }
    }
    // Stop lines on the axes: red, labelled at the far end from the edges' labels.
    let stopRow = 0;
    for (const stop of state.stops) {
      if (stop.axis !== "p95" && stop.axis !== "cost") continue;
      g.strokeStyle = red; g.lineWidth = 8; g.setLineDash([10, 10]);
      g.beginPath();
      const offset = 10 + stopRow * 8;
      if (stop.axis === "p95") { g.moveTo(px(stop.at) + offset, plot.top); g.lineTo(px(stop.at) + offset, plot.bottom); }
      else { g.moveTo(plot.left, py(stop.at) - offset); g.lineTo(plot.right, py(stop.at) - offset); }
      g.stroke(); g.setLineDash([]);
      g.font = `800 30px ${font}`;
      const labelWidth = g.measureText(stop.label).width + 24;
      const x = stop.axis === "p95" ? Math.min(plot.right - labelWidth, px(stop.at) + 22) : plot.left + 16;
      const y = stop.axis === "p95" ? plot.bottom - 66 - stopRow * 52 : py(stop.at) - 66 - stopRow * 52;
      g.fillStyle = red; g.fillRect(x, y, labelWidth, 44);
      g.fillStyle = "#ffffff"; g.textAlign = "left"; g.fillText(stop.label, x + 12, y + 32);
      stopRow += 1;
    }
    // Where review moved the discs from: a dotted ring at the trial numbers and an arrow.
    for (const marker of state.markers) {
      const [bx, by] = [px(marker.base[0]), py(marker.base[1])];
      if (Math.abs(marker.at[0] - marker.base[0]) < .01 && Math.abs(marker.at[1] - marker.base[1]) < .01) continue;
      g.strokeStyle = markerColors[marker.id]; g.lineWidth = 5; g.setLineDash([8, 8]);
      g.beginPath(); g.arc(bx, by, 40, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      const [ax, ay] = [px(marker.at[0]), py(marker.at[1])];
      const angle = Math.atan2(ay - by, ax - bx);
      const length = Math.hypot(ax - bx, ay - by);
      if (length > 90) {
        g.beginPath(); g.moveTo(bx + Math.cos(angle) * 44, by + Math.sin(angle) * 44); g.lineTo(ax - Math.cos(angle) * 48, ay - Math.sin(angle) * 48); g.stroke();
        g.beginPath(); g.moveTo(ax - Math.cos(angle) * 48, ay - Math.sin(angle) * 48);
        g.lineTo(ax - Math.cos(angle - .4) * 74, ay - Math.sin(angle - .4) * 74); g.lineTo(ax - Math.cos(angle + .4) * 74, ay - Math.sin(angle + .4) * 74); g.closePath();
        g.fillStyle = markerColors[marker.id]; g.fill();
      }
      g.fillStyle = markerColors[marker.id]; g.font = `700 26px ${font}`; g.textAlign = "center";
      g.fillText("TRIAL", bx, by + 70);
    }
    // The notes column: pinned notes, then red stop notes.
    const columnX = plot.right + 46;
    g.fillStyle = ink; g.font = `800 34px ${font}`; g.textAlign = "left";
    g.fillText("NOTES & STOPS", columnX, plot.top + 8);
    const notes = [
      ...state.tags.map((text) => ({ text, stop: false })),
      ...state.stops.filter(({ axis }) => axis === "lane" || axis === "note").map(({ label }) => ({ text: label, stop: true })),
    ];
    let y = plot.top + 34;
    for (const note of notes.slice(0, 8)) {
      const noteWidth = width - columnX - 34;
      g.fillStyle = note.stop ? "#fde3de" : "#ffe27a";
      g.fillRect(columnX, y, noteWidth, 108);
      if (note.stop) { g.fillStyle = red; g.fillRect(columnX, y, 14, 108); }
      g.fillStyle = note.stop ? "#8c1f16" : ink; g.font = `800 30px ${font}`;
      wrap(g, note.text, columnX + 26, y + 44, noteWidth - 40, 36, 2);
      y += 118;
    }
    if (notes.length > 8) { g.fillStyle = "#5d5680"; g.font = `700 28px ${font}`; g.fillText(`+${notes.length - 8} more`, columnX, y + 30); }
    // The rollback stamp when the pilot hands back to staff.
    if (state.rolledBack) {
      g.save(); g.translate((plot.left + plot.right) / 2, (plot.top + plot.bottom) / 2); g.rotate(-.12);
      g.strokeStyle = red; g.lineWidth = 12; g.strokeRect(-430, -70, 860, 140);
      g.fillStyle = `${red}e6`; g.font = `900 64px ${font}`; g.textAlign = "center"; g.fillText("ROLLED BACK · STAFF HANDLING", 0, 24);
      g.restore();
    }
    chart.texture.needsUpdate = true;
  }

  const laneWords: Record<EnvelopeScene["lane"], [string, string]> = {
    unset: ["NOTHING", "AGREED"], held: ["HELD FOR", "STAFF"], share: ["95% HELD", "5% CLOSE"], open: ["OPEN:", "CLAUDE CLOSES"],
  };
  function drawLane(lane: EnvelopeScene["lane"]) {
    const { g, canvas } = laneSign;
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = violet; g.fillRect(0, 0, canvas.width, 16);
    g.fillStyle = ink; g.font = `800 56px ${font}`; g.textAlign = "center";
    const [first, second] = laneWords[lane];
    g.fillText(first, canvas.width / 2, 92); g.fillText(second, canvas.width / 2, 164);
    laneSign.texture.needsUpdate = true;
  }

  function drawAsk(ask: NonNullable<EnvelopeScene["ask"]>) {
    const { g, canvas } = askCard;
    g.fillStyle = "#fffdf6"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = violet; g.fillRect(0, 0, canvas.width, 96);
    g.fillStyle = "#ffffff"; g.font = `800 44px ${font}`; g.textAlign = "left";
    g.fillText("THE ASK", 36, 64);
    g.fillStyle = ink; g.font = `800 42px ${font}`;
    wrap(g, `${ask.from}, ${ask.role}`, 36, 160, canvas.width - 72, 48, 1);
    g.font = `600 40px ${font}`; g.fillStyle = "#3b3360";
    wrap(g, `“${ask.text}”`, 36, 238, canvas.width - 72, 52, 8);
    askCard.texture.needsUpdate = true;
  }

  // ---- Applying a scene -----------------------------------------------------------------------------------------------
  const still = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let state: EnvelopeScene | null = null;
  let chartKey = "", laneKey = "", askKey = "";
  let armTarget = 0;
  let pinned = -1;
  let deshawnSeated = false;

  function apply(next: EnvelopeScene | null) {
    state = next;
    const key = next ? JSON.stringify([next.edges, next.stops, next.tags, next.markers.map(({ base, at }) => [base, at]), next.caption, next.rolledBack]) : "none";
    if (key !== chartKey) { chartKey = key; drawChart(next); }
    const lane = next?.lane ?? "unset";
    if (lane !== laneKey) { laneKey = lane; drawLane(lane); }
    armTarget = lane === "open" ? Math.PI * .47 : lane === "share" ? .5 : lane === "held" ? 0 : .2;
    pinned = -1;
    discs.forEach((disc, index) => {
      const marker = next?.markers.find(({ id }) => id === disc.id);
      const [x, y] = local(px(marker?.at[0] ?? 1), py(marker?.at[1] ?? 1));
      disc.tx = x; disc.ty = y;
      disc.group.visible = !!marker;
      disc.material.emissiveIntensity = marker?.breach ? .9 : 0;
      if (marker?.pinned) pinned = index;
      if (still) { disc.x = x; disc.y = y; disc.group.position.set(x, y, .03); }
    });
    pin.visible = pinned >= 0;
    // The dispute desk, the decided tray, the bin, and the customers in the room.
    const disputes = next?.disputes ?? { pile: 0, decided: 0, closed: 0 };
    pile.forEach((mesh, index) => { mesh.visible = index < Math.ceil(disputes.pile / 4); });
    decided.forEach((mesh, index) => { mesh.visible = index < Math.ceil(disputes.decided / 4); });
    binSheets.forEach((mesh, index) => { mesh.visible = index < Math.ceil(disputes.closed / 4); });
    customers.forEach((figure, index) => { figure.person.visible = index < (next?.waiting ?? 0); });
    staffer.person.visible = !!next?.owned;
    ownerCard.mesh.visible = !!next?.owned;
    // Owners at the review table, and the cables to them.
    const owners = new Set((next?.loops ?? []).map(({ to }) => to));
    for (const seat of seated) {
      const on = owners.has(seat.owner);
      seat.chair.visible = on; seat.person.person.visible = on; seat.card.visible = on;
    }
    deshawnSeated = owners.has("deshawn");
    for (const cable of cables) cable.mesh.visible = owners.has(cable.owner);
    // The ask on the table, and the asker beside it.
    const ask = next?.ask ?? null;
    askCard.mesh.visible = !!ask; cardStand.visible = !!ask;
    if (ask && ask.id !== askKey) { askKey = ask.id; drawAsk(ask); }
    if (!ask) askKey = "";
    for (const { name, figure } of standing) figure.person.visible = !!ask && !ask.resident && ask.from === name;
  }
  apply(null);

  return {
    set: (reaction: RoomReaction | null) => apply((reaction?.envelope as EnvelopeScene | undefined) ?? null),
    /** DeShawn steps over from his stool to take his seat at the review table. */
    staging: () => deshawnSeated ? "DeShawn Price" : null,
    update(time: number) {
      for (const disc of discs) {
        if (!still) {
          disc.x += (disc.tx - disc.x) * .08;
          disc.y += (disc.ty - disc.y) * .08;
        }
        disc.group.position.set(disc.x, disc.y, .03);
      }
      if (pinned >= 0) pin.position.set(discs[pinned].x, discs[pinned].y, .06);
      arm.rotation.z = still ? armTarget : arm.rotation.z + (armTarget - arm.rotation.z) * .1;
      const lit = !!state?.lamp;
      beaconMaterial.emissiveIntensity = lit ? (still ? 2.2 : 1.8 + Math.sin(time * 9) * .9) : 0;
      glow.intensity = lit ? (still ? 3 : 2.4 + Math.sin(time * 9) * 1.2) : 0;
      if (staffer.person.visible) staffer.work(time * 2.4, "type");
      for (const { figure } of standing) if (figure.person.visible) figure.work(time * 2.1 + 1, "general");
    },
  };
}
