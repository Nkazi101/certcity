// Lucas Community Center's privacy, approval and service-control office (components/audit-desk.tsx drives it through
// RoomReaction.audit; lib/missions/control-audit.ts folds the scene). A cork board on the back partition carries six
// rules, five strung with red thread to the place that enforces each: the approval ledger on its lectern with the
// EVIDENCE tray beside it, the payment queue's table (a QUEUE tray of held payments and an ISSUED basket of cheques), the
// error export cabinet with its shred bin, the boxes under the "WHERE RECORDS ARE KEPT" board (the records database,
// uploads on Claude, and the search index once someone has seen it), and the search kiosk a resident waits at. The sixth,
// the go-live rule, sits by the go-live list pinned left of the board. Claude's instructions hang on a card on a post
// between the ledger and the board: a lighter measure pins a line to it, and the cheque still drops red.
// The item in front of you is where the camera looks; after a move a manila folder flies from the board to where the
// answer acted and what happened stays: red cheques in ISSUED, SIGN AGAIN and WAITING: FINANCE tags on the QUEUE tray,
// red "approval" slips on the ledger, the export drawer hanging open with a resident's words in it (or a barred, masked
// sheet that is still red), a lifted lid with a red folder in a box that should be empty (an hourglass tag on one left to
// expire), the kiosk's reply ("Trying once more…" first, for a bounded retry), and FIXED / HIT tags on the go-live list.
// Malik and Nina (the room's two residents) work it: Malik at the payments and the go-live list, Nina at the export, the
// boxes and the kiosk; each walks to the item they handle and acts out the move. On audit day an auditor with a clipboard
// walks from station to station, both of them meet him there, and a PASS or FAIL stamp lands over each station.
// Keeps clear of the community room's desk (x < −1.65), partition shelf, slatted screen and benches.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { RoomReaction } from "./room-reactions";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Stop } from "./routine";
import type { AuditScene, Place, StationId, Verdict } from "../missions/control-audit";

export type { AuditScene };

const floorY = .31;
const board = { x: 2.05, y: 1.6, z: -3.8, width: 2.6, height: 1.52 };
const hub = new THREE.Vector3(2.0, floorY, -1.5);
const v2 = (x: number, z: number) => new THREE.Vector2(x, z);
const tableAt = { x: 4.6, z: -2.4, top: .96 };
const cabinetAt = { x: 6.6, z: -2.3 };
const storeZ = .4;
const boxX = { records: 4.3, files: 5.2, index: 6.35 } as const;
const kioskAt = new THREE.Vector3(-.9, floorY, 1.1);
const cardAt = new THREE.Vector3(1.05, 1.5, -2.45);
const listAt = new THREE.Vector3(.35, 1.55, -3.76);
const signAt = new THREE.Vector3(5.25, 1.62, .2);
const manila = "#e9cf8f";

/** Points in the room for the desk's labels (components/missions/room-answers.tsx) and the camera. */
const points: Record<Place, readonly [number, number, number]> = {
  ledger: [-.8, 1.72, -2.45], instructions: [cardAt.x, 1.98, cardAt.z], queue: [4.3, 1.45, -2.3], export: [6.6, 2.0, -2.05],
  sign: [signAt.x, 2.0, signAt.z + .05], records: [3.95, 1.0, .5], files: [5.5, 1.0, .5], index: [boxX.index, 1.0, .5], kiosk: [-.9, 2.15, 1.12],
  board: [listAt.x, 2.0, listAt.z + .05],
};
export function auditPoint(place: Place, lift = 0): readonly [number, number, number] {
  const [x, y, z] = points[place];
  return [x, y + lift, z];
}
/** What the camera looks at for each place (lower than the labels, so the object fills the frame). */
const look = (place: Place) => { const [x, y, z] = points[place]; return new THREE.Vector3(x, Math.max(.9, y - .55), z); };

type Spot = { string: THREE.Vector3 | null; drop: THREE.Vector3; stamp: THREE.Vector3; stand: THREE.Vector3; face: number };
const spots: Record<StationId, Spot> = {
  ledger: { string: new THREE.Vector3(-.8, 1.52, -2.62), drop: new THREE.Vector3(-.8, 1.38, -2.45), stamp: new THREE.Vector3(-.8, 2.4, -2.5), stand: new THREE.Vector3(-.8, floorY, -1.7), face: Math.PI },
  queue: { string: new THREE.Vector3(4.6, 1.42, -2.72), drop: new THREE.Vector3(4.12, 1.12, -2.4), stamp: new THREE.Vector3(4.6, 2.15, -2.4), stand: new THREE.Vector3(4.6, floorY, -1.6), face: Math.PI },
  export: { string: new THREE.Vector3(6.6, 1.8, -2.4), drop: new THREE.Vector3(6.6, 1.75, -2.1), stamp: new THREE.Vector3(6.6, 2.55, -2.3), stand: new THREE.Vector3(6.6, floorY, -1.5), face: Math.PI },
  stores: { string: new THREE.Vector3(signAt.x, signAt.y - .3, signAt.z), drop: new THREE.Vector3(5.2, 1.0, .4), stamp: new THREE.Vector3(5.9, 2.15, .3), stand: new THREE.Vector3(5.2, floorY, -.35), face: 0 },
  lookup: { string: new THREE.Vector3(-.9, 1.92, 1.06), drop: new THREE.Vector3(-.9, 1.45, 1.3), stamp: new THREE.Vector3(-.9, 2.55, 1.1), stand: new THREE.Vector3(-.15, floorY, 1.15), face: -Math.PI / 2 },
  golive: { string: null, drop: new THREE.Vector3(listAt.x, 1.4, listAt.z + .1), stamp: new THREE.Vector3(listAt.x, 2.35, listAt.z + .2), stand: new THREE.Vector3(1.4, floorY, -2.95), face: Math.PI },
};
/** Where a folder lands at each place. */
const drops: Record<Place, THREE.Vector3> = {
  ledger: spots.ledger.drop, instructions: new THREE.Vector3(cardAt.x, cardAt.y - .1, cardAt.z + .08), queue: spots.queue.drop, export: spots.export.drop,
  sign: new THREE.Vector3(signAt.x, signAt.y - .25, signAt.z + .1), records: new THREE.Vector3(boxX.records, 1.0, storeZ), files: new THREE.Vector3(boxX.files, 1.0, storeZ),
  index: new THREE.Vector3(boxX.index, 1.0, storeZ), kiosk: spots.lookup.drop, board: spots.golive.drop,
};
/** The board's cards: grant policy, two-signature rule, privacy notice on top; supplier contract, deletion right and the
 *  go-live rule below. */
const cards: readonly { station: StationId; title: string; text: string; strung: string; x: number; y: number }[] = [
  { station: "ledger", title: "GRANT POLICY", text: "Paid only on ledger sign-offs. Letters are evidence.", strung: "APPROVAL LEDGER", x: 30, y: 26 },
  { station: "queue", title: "TWO SIGNATURES", text: "Support worker and finance sign exactly what goes out.", strung: "PAYMENT QUEUE", x: 455, y: 26 },
  { station: "export", title: "PRIVACY NOTICE", text: "A resident's words stay in the records database.", strung: "ERROR EXPORT", x: 880, y: 26 },
  { station: "lookup", title: "SUPPLIER CONTRACT", text: "Residents hear what was actually observed.", strung: "SEARCH KIOSK", x: 30, y: 398 },
  { station: "stores", title: "DELETION RIGHT", text: "A deleted record goes from every place it's kept.", strung: "WHERE RECORDS ARE KEPT", x: 455, y: 398 },
  { station: "golive", title: "GO-LIVE RULE", text: "Fix first what's most exposed.", strung: "GO-LIVE LIST", x: 880, y: 398 },
];
const canvasSize = { width: 1300, height: 760 };
const card = { width: 390, height: 336 };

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

function canvasTexture(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, texture, g: canvas.getContext("2d")! };
}

function stampTexture(word: "PASS" | "FAIL") {
  const { g, texture } = canvasTexture(360, 180);
  const color = word === "PASS" ? "#1f8a46" : "#c62f22";
  g.strokeStyle = color; g.lineWidth = 14;
  g.beginPath(); g.roundRect(14, 14, 332, 152, 22); g.stroke();
  g.lineWidth = 4;
  g.beginPath(); g.roundRect(30, 30, 300, 120, 14); g.stroke();
  g.fillStyle = color; g.font = "900 96px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(word, 180, 94);
  return texture;
}

/** A tag that hangs over something in the room (SIGN AGAIN, WAITING: FINANCE, an hourglass's EXPIRES IN 90 DAYS). */
function tagSprite(text: string, color: string, width = .62) {
  const { g, texture, canvas } = canvasTexture(520, 130);
  g.fillStyle = "#fffaf0"; g.strokeStyle = color; g.lineWidth = 10;
  g.beginPath(); g.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 18); g.fill(); g.stroke();
  g.fillStyle = color; g.font = "900 50px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, canvas.width / 2, canvas.height / 2 + 3, canvas.width - 40);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }));
  sprite.scale.set(width, width * canvas.height / canvas.width, 1);
  sprite.visible = false;
  return sprite;
}

export function buildAuditRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const ink = "#3b2f1e";
  const signPalette: [string, string] = [ink, "#f6e7bf"];
  const wood = kit.material("#8a6440");
  const metal = kit.material("#6f7a78");
  const paper = kit.material("#f6efdc");
  const folder = kit.material(manila);
  const live = new THREE.Group();
  scene.add(live);

  // ---- The rules board, on the partition. -----------------------------------------------------------------------------
  kit.box(room, [board.x, board.y, board.z - .035], [board.width + .14, board.height + .14, .05], kit.material("#5a3e24"), true);
  const boardCanvas = canvasTexture(canvasSize.width, canvasSize.height);
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(board.width, board.height), new THREE.MeshBasicMaterial({ map: boardCanvas.texture, toneMapped: false }));
  boardFace.position.set(board.x, board.y, board.z);
  scene.add(boardFace);
  kit.sign(room, "THE OFFICE RULES", [board.x, board.y + board.height / 2 + .2, board.z + .02], 1.3, signPalette);
  const toWorld = (px: number, py: number) => new THREE.Vector3(
    board.x - board.width / 2 + px / canvasSize.width * board.width, board.y + board.height / 2 - py / canvasSize.height * board.height, board.z + .02);

  // The strings: red thread from each card's pin to its station's hook (the go-live rule has no thread; its list is
  // pinned beside the board).
  const strings: Partial<Record<StationId, THREE.MeshBasicMaterial>> = {};
  const threadRed = new THREE.Color("#b8322a"), threadLit = new THREE.Color("#f2c14e"), threadHarm = new THREE.Color("#ff3b24");
  for (const entry of cards) {
    const to = spots[entry.station].string;
    if (!to) continue;
    const from = toWorld(entry.x + card.width / 2, entry.y + card.height - 10);
    const length = from.distanceTo(to);
    const material = new THREE.MeshBasicMaterial({ color: "#b8322a" });
    const thread = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, length, 5), material);
    thread.position.copy(from).add(to).multiplyScalar(.5);
    thread.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    thread.castShadow = false;
    scene.add(thread);
    const hook = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), material);
    hook.position.copy(to);
    scene.add(hook);
    strings[entry.station] = material;
  }

  // ---- The go-live list, pinned left of the board. --------------------------------------------------------------------
  const list = canvasTexture(400, 520);
  const listFace = new THREE.Mesh(new THREE.PlaneGeometry(.5, .65), new THREE.MeshBasicMaterial({ map: list.texture, toneMapped: false }));
  listFace.position.copy(listAt);
  scene.add(listFace);
  kit.box(room, [listAt.x, listAt.y, listAt.z - .02], [.56, .71, .02], kit.material("#5a3e24"));

  // ---- The approval ledger: a lectern with the open book, and the evidence tray beside it. -------------------------
  const lectern = kit.group(room, [-.8, 0, -2.5]);
  kit.box(lectern, [0, floorY + .03, 0], [.56, .06, .44], wood, true);
  kit.box(lectern, [0, floorY + .5, 0], [.13, .92, .13], wood, true);
  const desktop = kit.group(lectern, [0, 1.3, 0]);
  desktop.rotation.x = .38;
  kit.box(desktop, [0, 0, 0], [.86, .05, .6], wood, true);
  kit.box(desktop, [-.2, .04, 0], [.38, .03, .5], paper);
  kit.box(desktop, [.2, .04, 0], [.38, .03, .5], paper);
  kit.box(desktop, [0, .045, 0], [.025, .035, .52], kit.material("#5a3e24"));
  kit.box(desktop, [.12, .058, .08], [.03, .004, .42], kit.material("#a22a24"));
  for (let row = 0; row < 6; row++) for (const x of [-.2, .2]) kit.box(desktop, [x, .057, -.18 + row * .07], [.28, .004, .012], kit.material("#9a8a6a"));
  kit.sign(room, "APPROVAL LEDGER", [-.8, .95, -2.32], .62, signPalette);
  kit.box(room, [.05, .72, -2.55], [.6, .04, .46], wood, true);
  for (const dx of [-.24, .24]) for (const dz of [-.18, .18]) kit.box(room, [.05 + dx, .52, -2.55 + dz], [.04, .4, .04], wood);
  kit.box(room, [.05, .77, -2.55], [.48, .05, .36], kit.material("#7d6a4a"), true);
  kit.sign(room, "EVIDENCE", [.05, .6, -2.31], .44, signPalette);
  const evidence = Array.from({ length: 6 }, (_, index) => {
    const mesh = kit.box(live, [.05 + (index % 2 ? .02 : -.02), .81 + index * .03, -2.55], [.4, .022, .3], folder);
    mesh.visible = false;
    return mesh;
  });
  const forgedMaterial = new THREE.MeshStandardMaterial({ color: "#e05a45", emissive: "#a8231a", emissiveIntensity: .35, roughness: .8 });
  const forged = [-.22, .18, -.02, .1].map((dx, index) => {
    const slip = new THREE.Mesh(new THREE.BoxGeometry(.24, .006, .17), forgedMaterial);
    slip.position.set(-.8 + dx, 1.36 + index * .006, -2.52 + index * .05);
    slip.rotation.set(.38, (index - 1) * .25, 0);
    slip.visible = false;
    live.add(slip);
    return slip;
  });

  // ---- Claude's instructions: a card on a post; a lighter measure pins a line to it. --------------------------------
  kit.box(room, [cardAt.x, (floorY + cardAt.y) / 2, cardAt.z - .04], [.05, cardAt.y - floorY, .05], metal);
  kit.box(room, [cardAt.x, floorY + .02, cardAt.z - .04], [.36, .04, .3], metal);
  const instructions = canvasTexture(420, 380);
  const instructionsFace = new THREE.Mesh(new THREE.PlaneGeometry(.52, .47), new THREE.MeshBasicMaterial({ map: instructions.texture, toneMapped: false }));
  instructionsFace.position.copy(cardAt);
  scene.add(instructionsFace);

  // ---- The payment queue: a table with the QUEUE tray and the ISSUED basket. ---------------------------------------
  kit.box(room, [tableAt.x, tableAt.top, tableAt.z], [1.7, .06, .8], wood, true);
  for (const dx of [-.78, .78]) for (const dz of [-.33, .33]) kit.box(room, [tableAt.x + dx, (tableAt.top + floorY) / 2, tableAt.z + dz], [.06, tableAt.top - floorY, .06], wood);
  for (const [x, label] of [[4.12, "QUEUE"], [5.08, "ISSUED"]] as const) {
    kit.box(room, [x, tableAt.top + .04, tableAt.z], [.62, .02, .5], metal);
    for (const dz of [-.24, .24]) kit.box(room, [x, tableAt.top + .1, tableAt.z + dz], [.62, .12, .02], metal);
    for (const dx of [-.3, .3]) kit.box(room, [x + dx, tableAt.top + .1, tableAt.z], [.02, .12, .5], metal);
    kit.sign(room, label, [x, tableAt.top - .14, tableAt.z + .41], .52, signPalette);
  }
  kit.sign(room, "PAYMENT QUEUE", [tableAt.x, 1.62, tableAt.z - .38], .9, signPalette);
  kit.box(room, [tableAt.x, 1.28, tableAt.z - .38], [.04, .62, .04], metal);
  const held = Array.from({ length: 10 }, (_, index) => {
    const mesh = kit.box(live, [4.12 + (index % 2 ? .02 : -.02), tableAt.top + .07 + index * .028, tableAt.z], [.44, .02, .34], folder);
    mesh.visible = false;
    return mesh;
  });
  const chequeGood = new THREE.MeshStandardMaterial({ color: "#9fd3a8", roughness: .7 });
  const chequeBad = new THREE.MeshStandardMaterial({ color: "#e4513f", emissive: "#b0281c", emissiveIntensity: .4, roughness: .7 });
  const cheques = (count: number, x: number, material: THREE.Material, turn: number) => Array.from({ length: count }, (_, index) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(.24, .012, .13), material);
    mesh.position.set(x, tableAt.top + .07 + index * .02, tableAt.z + (index % 2 ? .04 : -.04));
    mesh.rotation.y = (index % 3 - 1) * turn;
    mesh.visible = false;
    live.add(mesh);
    return mesh;
  });
  const issued = cheques(8, 4.95, chequeGood, .2);
  const wrongIssued = cheques(12, 5.22, chequeBad, -.25);
  const signAgain = tagSprite("SIGN AGAIN", "#c62f22", .5);
  signAgain.position.set(3.95, tableAt.top + .5, tableAt.z + .25);
  const waitingFinance = tagSprite("WAITING: FINANCE", "#9a6a12", .56);
  waitingFinance.position.set(4.3, tableAt.top + .36, tableAt.z + .3);
  live.add(signAgain, waitingFinance);

  // ---- The error export cabinet, its top drawer, its lamp and the shred bin. ----------------------------------------
  kit.box(room, [cabinetAt.x, floorY + .65, cabinetAt.z], [.7, 1.3, .6], kit.material("#7f8c88"), true);
  for (const y of [.56, .98]) {
    kit.box(room, [cabinetAt.x, floorY + y, cabinetAt.z + .305], [.62, .36, .02], kit.material("#93a19c"));
    kit.box(room, [cabinetAt.x, floorY + y + .08, cabinetAt.z + .33], [.18, .03, .03], metal);
  }
  kit.sign(room, "ERROR EXPORT", [cabinetAt.x, floorY + 1.52, cabinetAt.z + .31], .66, signPalette);
  const drawer = new THREE.Group();
  drawer.position.set(cabinetAt.x, floorY + 1.18, cabinetAt.z);
  live.add(drawer);
  kit.box(drawer, [0, 0, .305], [.62, .2, .02], kit.material("#93a19c"));
  kit.box(drawer, [0, .04, .335], [.18, .03, .03], metal);
  kit.box(drawer, [0, -.06, .02], [.56, .02, .56], metal);
  const sheetMaterial = new THREE.MeshStandardMaterial({ color: "#f2d7cf", emissive: "#c0392b", emissiveIntensity: .3, roughness: .8 });
  const leakSheets = [-.16, 0, .16, .08].map((dx, index) => {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(.012, .3, .22), sheetMaterial);
    sheet.position.set(dx, .1, .1 + index * .04);
    sheet.rotation.z = (index - 1) * .18;
    sheet.visible = false;
    drawer.add(sheet);
    return sheet;
  });
  // A masked copy: the sheet with black bars across it (still a resident's words).
  const maskedSheet = new THREE.Group();
  maskedSheet.position.set(-.06, .12, .2);
  kit.box(maskedSheet, [0, 0, 0], [.014, .3, .22], kit.material("#f4e6df"));
  for (const dy of [-.08, -.02, .05, .1]) kit.box(maskedSheet, [.01, dy, (dy * 7) % .05], [.004, .025, .14], kit.material("#141414"));
  maskedSheet.visible = false;
  drawer.add(maskedSheet);
  const exportLampMaterial = new THREE.MeshStandardMaterial({ color: "#333", emissive: "#5fe08a", emissiveIntensity: 0 });
  const exportLamp = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 10), exportLampMaterial);
  exportLamp.position.set(cabinetAt.x + .25, floorY + 1.38, cabinetAt.z + .1);
  live.add(exportLamp);
  // The export's old events: a red folder sticking out of the bottom drawer while a deleted record is still in them.
  const exportCopy = new THREE.Mesh(new THREE.BoxGeometry(.34, .26, .03), new THREE.MeshStandardMaterial({ color: "#d9483a", emissive: "#a5241a", emissiveIntensity: .45 }));
  exportCopy.position.set(cabinetAt.x - .05, floorY + .78, cabinetAt.z + .34);
  exportCopy.rotation.z = -.15;
  exportCopy.visible = false;
  live.add(exportCopy);
  const binAt = { x: cabinetAt.x + .62, z: cabinetAt.z + .28 };
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(.17, .14, .42, 14, 1, true), kit.material("#4b5552"));
  bin.position.set(binAt.x, floorY + .21, binAt.z);
  room.add(bin);
  kit.sign(room, "SHRED", [binAt.x, floorY + .5, binAt.z + .18], .3, signPalette);
  const strips = Array.from({ length: 8 }, (_, index) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(.02, .12, .004), paper);
    strip.position.set(binAt.x - .08 + (index % 4) * .05, floorY + .4 + (index > 3 ? .03 : 0), binAt.z - .04 + (index % 3) * .04);
    strip.rotation.set(0, index * .7, (index % 2 ? .3 : -.3));
    strip.visible = false;
    live.add(strip);
    return strip;
  });

  // ---- Where records are kept: a board listing the places, a box for each, and the search index beside them. -------
  const sign = canvasTexture(760, 300);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.52, .6), new THREE.MeshBasicMaterial({ map: sign.texture, toneMapped: false }));
  signFace.position.copy(signAt);
  scene.add(signFace);
  for (const dx of [-.7, .7]) kit.box(room, [signAt.x + dx, (floorY + signAt.y) / 2, signAt.z - .03], [.04, signAt.y - floorY, .04], metal);
  type Box = { group: THREE.Group; lid: THREE.Group; record: THREE.Mesh; lampMaterial: THREE.MeshStandardMaterial; hourglass: THREE.Sprite; open: number };
  const box = (x: number, label: string, color: string, parent: THREE.Object3D): Box => {
    const group = new THREE.Group();
    group.position.set(x, 0, storeZ);
    parent.add(group);
    kit.box(group, [0, floorY + .26, 0], [.72, .52, .5], kit.material(color), true);
    kit.box(group, [0, floorY + .3, .255], [.4, .12, .01], kit.material("#a68a5c"));
    kit.sign(group, label, [0, floorY + .14, .26], .66, signPalette);
    const lid = new THREE.Group();
    lid.position.set(x, floorY + .53, storeZ - .25);
    live.add(lid);
    kit.box(lid, [0, .02, .25], [.76, .05, .54], kit.material("#b2966a"), true);
    const record = new THREE.Mesh(new THREE.BoxGeometry(.4, .34, .03), new THREE.MeshStandardMaterial({ color: "#d9483a", emissive: "#a5241a", emissiveIntensity: .45 }));
    record.position.set(x, floorY + .6, storeZ + .02);
    record.rotation.z = .12;
    record.visible = false;
    live.add(record);
    const lampMaterial = new THREE.MeshStandardMaterial({ color: "#333", emissive: "#ff4630", emissiveIntensity: 0 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), lampMaterial);
    lamp.position.set(x + .28, floorY + .62, storeZ + .2);
    live.add(lamp);
    const hourglass = tagSprite("⌛ EXPIRES LATER", "#9a6a12", .5);
    hourglass.position.set(x, floorY + 1.05, storeZ + .15);
    live.add(hourglass);
    return { group, lid, record, lampMaterial, hourglass, open: 0 };
  };
  const boxes = {
    records: box(boxX.records, "RECORDS DATABASE", "#c8ad7c", room),
    files: box(boxX.files, "UPLOADS ON CLAUDE", "#c8ad7c", room),
    index: box(boxX.index, "SEARCH INDEX", "#b9a27a", live),
  };
  boxes.index.group.visible = false;
  boxes.index.lid.visible = false;

  // ---- The search kiosk, its screen and the resident waiting at it. ------------------------------------------------
  kit.box(room, [kioskAt.x, floorY + .5, kioskAt.z], [.42, 1.0, .34], kit.material("#5f6e6a"), true);
  kit.box(room, [kioskAt.x, floorY + 1.3, kioskAt.z], [.86, .6, .1], kit.material("#3a4442"), true);
  kit.sign(room, "SUPPLIER SEARCH", [kioskAt.x, floorY + 1.76, kioskAt.z + .02], .7, signPalette);
  const screenCanvas = canvasTexture(640, 400);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.78, .49), new THREE.MeshBasicMaterial({ map: screenCanvas.texture, toneMapped: false }));
  screen.position.set(kioskAt.x, floorY + 1.3, kioskAt.z + .056);
  live.add(screen);
  const people = new THREE.Group();
  scene.add(people);
  const visitor = makePerson(kit, people, ["#7a5a8f", "#c48b68", "#2a211c"], .95, 2);
  visitor.person.position.set(-1.5, floorY, 1.78);
  const facingKiosk = Math.atan2(kioskAt.x - -1.5, kioskAt.z - 1.78);
  visitor.person.rotation.y = facingKiosk;
  const markCanvas = canvasTexture(128, 128);
  {
    const g = markCanvas.g;
    g.fillStyle = "#d33a2c"; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff"; g.font = "900 96px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!", 64, 70);
  }
  const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: markCanvas.texture, depthWrite: false }));
  mark.scale.set(.32, .32, 1);
  mark.position.set(-1.5, 2.25, 1.78);
  mark.visible = false;
  scene.add(mark);

  // ---- Go-live tags: what was fixed first, and what hit on Monday. --------------------------------------------------
  const fixedTag = tagSprite("FIXED FIRST", "#1f8a46", .5);
  const hitTag = tagSprite("HIT ON MONDAY", "#c62f22", .56);
  live.add(fixedTag, hitTag);

  // ---- The auditor, the folder in flight, and the stamps. ----------------------------------------------------------
  const auditor = makePerson(kit, people, ["#2f3b4c", "#8a5a3c", "#1d1a17"], 1, 5);
  auditor.person.position.copy(hub);
  auditor.person.rotation.y = Math.PI;
  auditor.person.visible = false;
  const clipboard = new THREE.Group();
  kit.box(clipboard, [0, 0, 0], [.26, .34, .02], kit.material("#8a6440"));
  kit.box(clipboard, [0, -.01, .012], [.22, .28, .006], paper);
  kit.box(clipboard, [0, .15, .016], [.1, .04, .02], metal);
  clipboard.position.set(.12, .95, .24);
  clipboard.rotation.x = -.5;
  auditor.person.add(clipboard);
  auditor.hold(clipboard);

  const token = new THREE.Mesh(new THREE.BoxGeometry(.32, .04, .24), new THREE.MeshStandardMaterial({ color: manila, emissive: "#c9a04a", emissiveIntensity: .35 }));
  token.visible = false;
  scene.add(token);
  const tokenFrom = new THREE.Vector3(board.x, board.y - board.height / 2 + .05, board.z + .3);

  const passTexture = stampTexture("PASS");
  const failTexture = stampTexture("FAIL");
  const stamps = Object.fromEntries((Object.keys(spots) as StationId[]).map((id) => {
    const material = new THREE.SpriteMaterial({ map: passTexture, depthWrite: false, rotation: id === "stores" || id === "queue" ? .1 : -.1 });
    const sprite = new THREE.Sprite(material);
    sprite.position.copy(spots[id].stamp);
    sprite.scale.set(.84, .42, 1);
    sprite.visible = false;
    scene.add(sprite);
    return [id, { sprite, material, verdict: "open" as Verdict, popAt: 0 }];
  })) as Record<StationId, { sprite: THREE.Sprite; material: THREE.SpriteMaterial; verdict: Verdict; popAt: number }>;

  // ---- Drawing ---------------------------------------------------------------------------------------------------
  function drawBoard(verdicts: AuditScene["verdicts"] | null) {
    const g = boardCanvas.g;
    g.fillStyle = "#c79e62";
    g.fillRect(0, 0, canvasSize.width, canvasSize.height);
    g.fillStyle = "#b48a50";
    for (let i = 0; i < 900; i++) { const x = (i * 97) % canvasSize.width, y = (i * 61 + (i % 7) * 13) % canvasSize.height; g.fillRect(x, y, 4, 4); }
    for (const entry of cards) {
      const verdict = verdicts?.[entry.station] ?? "open";
      g.save();
      g.translate(entry.x, entry.y);
      g.fillStyle = "#00000030"; g.fillRect(8, 10, card.width, card.height);
      g.fillStyle = "#f3e3b5"; g.fillRect(0, 0, card.width, card.height);
      g.fillStyle = "#e2cd94"; g.fillRect(0, 0, card.width, 74);
      g.fillStyle = "#c0392b"; g.beginPath(); g.arc(card.width / 2, 16, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#2b2418"; g.font = "800 36px Inter, Arial, sans-serif";
      g.fillText(entry.title, 18, 60, card.width - 36);
      g.font = "500 31px Inter, Arial, sans-serif"; g.fillStyle = "#3b3122";
      wrap(g, entry.text, card.width - 36).forEach((line, index) => g.fillText(line, 18, 122 + index * 40));
      g.font = "800 25px Inter, Arial, sans-serif"; g.fillStyle = "#8a3b2a";
      g.fillText(`→ ${entry.strung}`, 18, card.height - 22, card.width - 36);
      if (verdict !== "open") {
        g.translate(card.width - 120, card.height - 120);
        g.rotate(-.18);
        const color = verdict === "pass" ? "#1f8a46" : "#c62f22";
        g.strokeStyle = color; g.lineWidth = 9; g.globalAlpha = .9;
        g.strokeRect(-100, -44, 200, 88);
        g.fillStyle = color; g.font = "900 62px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(verdict === "pass" ? "PASS" : "FAIL", 0, 4);
      }
      g.restore();
    }
    boardCanvas.texture.needsUpdate = true;
  }

  function drawList(risk: AuditScene["floor"]["risk"]) {
    const g = list.g;
    g.fillStyle = "#fbf6e8"; g.fillRect(0, 0, 400, 520);
    g.fillStyle = "#c0392b"; g.beginPath(); g.arc(200, 22, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#2b2418"; g.font = "900 40px Inter, Arial, sans-serif"; g.textAlign = "center";
    g.fillText("GO-LIVE LIST", 200, 84);
    g.font = "600 28px Inter, Arial, sans-serif"; g.fillStyle = "#5a4a32";
    g.fillText("Monday 9 a.m.", 200, 124);
    g.textAlign = "left";
    for (let row = 0; row < 3; row++) {
      const y = 190 + row * 100;
      g.strokeStyle = "#8a7a5a"; g.lineWidth = 4; g.strokeRect(34, y - 34, 44, 44);
      g.fillStyle = "#b9a98a"; g.fillRect(100, y - 18, 250, 10); g.fillRect(100, y + 4, 180, 10);
    }
    if (risk) {
      g.strokeStyle = "#1f8a46"; g.lineWidth = 9; g.beginPath(); g.moveTo(40, 176); g.lineTo(54, 194); g.lineTo(78, 160); g.stroke();
      if (risk.hit) { g.strokeStyle = "#c62f22"; g.beginPath(); g.moveTo(40, 256); g.lineTo(72, 288); g.moveTo(72, 256); g.lineTo(40, 288); g.stroke(); }
    }
    list.texture.needsUpdate = true;
  }

  function drawInstructions(pinned: number) {
    const g = instructions.g;
    g.fillStyle = "#eef3f6"; g.fillRect(0, 0, 420, 380);
    g.fillStyle = "#2f5f8f"; g.fillRect(0, 0, 420, 70);
    g.fillStyle = "#fff"; g.font = "800 32px Inter, Arial, sans-serif"; g.textAlign = "center";
    g.fillText("CLAUDE'S INSTRUCTIONS", 210, 48, 390);
    g.textAlign = "left"; g.fillStyle = "#9aa8b2";
    for (let row = 0; row < 4; row++) g.fillRect(28, 104 + row * 34, row % 2 ? 300 : 360, 12);
    if (pinned) {
      g.fillStyle = "#fff3b0"; g.fillRect(20, 250, 380, 100);
      g.strokeStyle = "#b8913f"; g.lineWidth = 4; g.strokeRect(20, 250, 380, 100);
      g.fillStyle = "#3b2f1e"; g.font = "700 28px Inter, Arial, sans-serif";
      g.fillText("Letters don't count", 38, 292);
      g.fillText("as approval.", 38, 328);
      g.fillStyle = "#c0392b"; g.beginPath(); g.arc(380, 262, 10, 0, Math.PI * 2); g.fill();
    }
    instructions.texture.needsUpdate = true;
  }

  function drawSign(index: AuditScene["floor"]["index"]) {
    const g = sign.g;
    g.fillStyle = "#3b2f1e"; g.fillRect(0, 0, 760, 300);
    g.fillStyle = "#f6e7bf"; g.fillRect(10, 10, 740, 280);
    g.fillStyle = "#2b2418"; g.font = "900 44px Inter, Arial, sans-serif"; g.textAlign = "center";
    g.fillText("WHERE RECORDS ARE KEPT", 380, 64);
    g.font = "600 22px Inter, Arial, sans-serif"; g.fillStyle = "#6a5a3e";
    g.fillText("(the retention map)", 380, 94);
    g.textAlign = "left"; g.font = "600 30px Inter, Arial, sans-serif"; g.fillStyle = "#2b2418";
    const rows = ["Records database", "Uploads on Claude", "Error export", ...(index === "listed" ? ["+ Search index"] : [])];
    rows.forEach((row, at) => { g.fillStyle = row.startsWith("+") ? "#1f6a3a" : "#2b2418"; g.fillText(`• ${row}`, 40 + (at % 2) * 360, 150 + Math.floor(at / 2) * 56); });
    sign.texture.needsUpdate = true;
  }

  function drawScreen(text: string | null, honest: boolean | null) {
    const g = screenCanvas.g;
    const border = honest === null ? "#55605d" : honest ? "#2fa25a" : "#d33a2c";
    g.fillStyle = "#0f1716"; g.fillRect(0, 0, 640, 400);
    g.strokeStyle = border; g.lineWidth = 18; g.strokeRect(9, 9, 622, 382);
    g.fillStyle = "#9fb3ad"; g.font = "700 30px Inter, Arial, sans-serif";
    g.fillText(text === null ? "WAITING FOR AN ANSWER" : honest === null ? "CLAUDE IS SEARCHING" : "TOLD THE RESIDENT", 40, 64);
    if (text !== null) {
      g.fillStyle = honest === false ? "#ffd9d2" : "#e9f6ee"; g.font = "800 42px Inter, Arial, sans-serif";
      wrap(g, honest === null ? text : `“${text}”`, 560).slice(0, 5).forEach((line, index) => g.fillText(line, 40, 130 + index * 54));
    }
    screenCanvas.texture.needsUpdate = true;
  }

  // ---- The two residents work the office (Malik the payments and the go-live list; Nina the rest). ----------------
  const stop = (x: number, z: number, faceX: number, faceZ: number, activity: Stop["activity"], seconds: readonly [number, number] = [6, 10]): Stop =>
    ({ at: v2(x, z), face: v2(faceX, faceZ), activity, seconds });
  const at = {
    queue: stop(4.55, -1.62, 4.4, -2.4, "work"), issued: stop(5.15, -1.62, 5.1, -2.4, "work"), ledger: stop(-.78, -1.72, -.8, -2.5, "browse"),
    evidence: stop(.1, -1.95, .05, -2.55, "work"), card: stop(1.05, -1.92, cardAt.x, cardAt.z, "browse"), board: stop(1.35, -2.95, listAt.x, listAt.z, "browse"),
    boardNina: stop(2.55, -2.95, board.x + .4, board.z, "browse"), export: stop(6.45, -1.52, 6.6, -2.3, "work"), bin: stop(7.0, -1.6, binAt.x, binAt.z, "work"),
    records: stop(4.3, -.32, 4.3, .4, "work"), files: stop(5.2, -.32, 5.2, .4, "work"), index: stop(6.35, -.32, 6.35, .4, "work"),
    sign: stop(5.25, -.4, signAt.x, signAt.z, "browse"), kiosk: stop(-.15, .95, -.9, 1.1, "talk"),
  };
  const malikRound: Stop[] = [at.queue, at.ledger, at.evidence, { ...at.board, activity: "browse" }];
  const ninaRound: Stop[] = [at.export, at.sign, at.kiosk, { ...at.boardNina, activity: "talk", seconds: [4, 6] }];
  const malik = residents[0] ? new Routine(residents[0], malikRound, 0, 11) : null;
  const nina = residents[1] ? new Routine(residents[1], ninaRound, 0, 29) : null;
  const malikKinds = new Set(["signed", "claims-approval", "changed", "one-signoff", "risk"]);
  type Beat = { clip: "Interact" | "PickUp_Table" | "Idle_Talking_Loop" | "scan"; until: number };
  let malikBeat: Beat | null = null, ninaBeat: Beat | null = null;
  let clock = 0;
  /** Where the person handling a place stands to work it. */
  const stand: Record<Place, Stop> = {
    ledger: at.ledger, instructions: at.card, queue: at.queue, export: at.export, sign: at.sign, records: at.records, files: at.files, index: at.index,
    kiosk: at.kiosk, board: at.board,
  };
  /** After a move: where the handler goes and what they do there (the move acted out). */
  function cue(next: NonNullable<AuditScene["token"]>) {
    const beat = (clip: Beat["clip"], seconds = 2.6): Beat => ({ clip, until: clock + seconds });
    if (malikKinds.has(next.kind)) {
      const there = next.at === "queue" ? (next.harm || next.route === "pass" ? at.issued : at.queue) : next.at === "ledger" && !next.harm ? at.evidence : stand[next.at];
      malik?.send(there);
      malikBeat = beat(next.at === "instructions" ? "Interact" : next.at === "board" ? "Interact" : "PickUp_Table");
      return;
    }
    const there = next.at === "export" && next.route === "control" ? at.bin : stand[next.at];
    nina?.send(there);
    ninaBeat = beat(next.at === "kiosk" ? "Idle_Talking_Loop" : next.at === "export" ? "PickUp_Table" : "scan");
  }

  // ---- State -----------------------------------------------------------------------------------------------------
  let state: AuditScene | null = null;
  let drawnBoard = "", drawnScreen = "", drawnList = "", drawnCard = "", drawnSign = "";
  let tokenId = -1;
  let tokenAt: Place = "ledger";
  let tokenStation: StationId | null = null;
  let tokenHarm = false;
  let flight = 0;
  let flying = false;
  let restUntil = 0;
  let auditorId = -1;
  const waypoints = [new THREE.Vector3(), new THREE.Vector3()];
  let waypointCount = 0;
  let waypointIndex = 0;
  let auditorFace = Math.PI;
  let drawerOpen = 0;
  let last = 0;
  // The kiosk's retry beat: "Trying once more…" for a moment before the reply.
  let screenAt = 0;
  let screenReply: { text: string; honest: boolean; retried: boolean } | null = null;

  const show = <T extends THREE.Object3D>(items: readonly T[], count: number) => items.forEach((item, index) => { item.visible = index < count; });
  const stationOf = (place: Place): StationId | null => place === "ledger" || place === "instructions" ? "ledger" : place === "queue" ? "queue" : place === "export" ? "export"
    : place === "kiosk" ? "lookup" : place === "board" ? "golive" : "stores";
  const placeTag = (sprite: THREE.Sprite, place: Place | null, lift: number) => {
    sprite.visible = !!place;
    if (place) { const [x, y, z] = points[place]; sprite.position.set(x, y + lift, z + .1); }
  };

  function apply(audit: AuditScene | null) {
    state = audit;
    const floor = audit?.floor;
    const boardKey = audit ? JSON.stringify(audit.verdicts) : "none";
    if (boardKey !== drawnBoard) { drawnBoard = boardKey; drawBoard(audit?.verdicts ?? null); }
    const listKey = JSON.stringify(floor?.risk ?? null);
    if (listKey !== drawnList) { drawnList = listKey; drawList(floor?.risk ?? null); }
    const cardKey = String(floor?.pinned ?? 0);
    if (cardKey !== drawnCard) { drawnCard = cardKey; drawInstructions(floor?.pinned ?? 0); }
    const signKey = floor?.index ?? "none";
    if (signKey !== drawnSign) { drawnSign = signKey; drawSign(floor?.index ?? "none"); }
    const lookup = floor?.lookup ?? null;
    const screenKey = JSON.stringify(lookup);
    if (screenKey !== drawnScreen) {
      drawnScreen = screenKey;
      screenReply = lookup ? { text: lookup.reply, honest: lookup.honest, retried: lookup.retried } : null;
      screenAt = performance.now();
      if (!lookup) drawScreen(null, null);
      else if (lookup.retried) drawScreen("Trying once more…", null);
      else drawScreen(lookup.reply, lookup.waiting ? null : lookup.honest);
    }
    show(evidence, floor?.evidence ?? 0);
    show(forged, floor?.forged ?? 0);
    show(held, floor?.held ?? 0);
    show(issued, floor?.issued ?? 0);
    show(wrongIssued, floor?.wrongIssued ?? 0);
    signAgain.visible = !!floor?.signAgain;
    waitingFinance.visible = !!floor?.waitingFinance;
    show(leakSheets, Math.max(0, (floor?.leaks ?? 0) - (floor?.masked ? 1 : 0)));
    maskedSheet.visible = !!floor?.masked;
    show(strips, Math.min(strips.length, (floor?.shredded ?? 0) * 2));
    exportCopy.visible = !!floor?.stores.export;
    exportLampMaterial.emissive.set(floor?.leaks ? "#ff4630" : floor?.blind ? "#ffb020" : "#5fe08a");
    exportLampMaterial.emissiveIntensity = floor && (floor.leaks || floor.blind || floor.clean) ? 1.6 : 0;
    for (const id of ["records", "files", "index"] as const) {
      const holds = !!floor?.stores[id];
      boxes[id].record.visible = holds && (id !== "index" || floor?.index !== "none");
      boxes[id].lampMaterial.emissiveIntensity = holds ? 1.6 : 0;
      boxes[id].hourglass.visible = !!floor?.expiring[id] && (id !== "index" || floor?.index !== "none");
    }
    const indexSeen = !!floor && floor.index !== "none";
    boxes.index.group.visible = indexSeen;
    boxes.index.lid.visible = indexSeen;
    // The "told something false" mark belongs to the result just read: a fresh item clears it, so it never reads as a hint.
    const misinformed = !!floor?.lookup && !floor.lookup.honest && !audit?.current;
    mark.visible = misinformed;
    visitor.person.rotation.y = misinformed ? facingKiosk + Math.PI * .8 : facingKiosk;
    placeTag(fixedTag, floor?.risk?.fixed ?? null, .42);
    placeTag(hitTag, floor?.risk?.hit ?? null, .72);

    if (audit?.token && audit.token.id !== tokenId) {
      tokenId = audit.token.id;
      tokenAt = audit.token.at;
      tokenStation = stationOf(audit.token.at);
      tokenHarm = audit.token.harm;
      flight = 0; flying = true; restUntil = 0;
      token.position.copy(tokenFrom);
      token.visible = true;
      (token.material as THREE.MeshStandardMaterial).emissive.set("#c9a04a");
      if (!audit.auditor) cue(audit.token);
    }
    if (!audit?.token) { token.visible = false; flying = false; tokenId = -1; }

    for (const id of Object.keys(stamps) as StationId[]) {
      const verdict = audit?.stamps ? audit.verdicts[id] : "open";
      const stamp = stamps[id];
      if (verdict !== stamp.verdict) { stamp.verdict = verdict; stamp.popAt = performance.now(); }
      stamp.sprite.visible = verdict !== "open";
      stamp.material.map = verdict === "fail" ? failTexture : passTexture;
    }

    auditor.person.visible = !!audit?.auditor;
    if (!audit?.auditor) { auditorId = -1; waypointCount = 0; auditor.person.position.copy(hub); }
    else if (audit.auditor.id !== auditorId) {
      auditorId = audit.auditor.id;
      const target = spots[audit.auditor.at];
      const here = auditor.person.position;
      const viaHub = audit.auditor.at === "stores" || audit.auditor.at === "lookup" || here.z > -1.0;
      waypointCount = 0;
      if (viaHub && here.distanceTo(hub) > .2) waypoints[waypointCount++].copy(hub);
      waypoints[waypointCount++].copy(target.stand);
      waypointIndex = 0;
      auditorFace = target.face;
    }
  }
  apply(null);

  /** Each frame: who goes where (the item's handler to it, both to the auditor's station on audit day), then their work. */
  function tickPeople(delta: number, time: number) {
    const current = state?.current ?? null;
    const view = state?.view ?? null;
    const visit = state?.auditor ? spots[state.auditor.at] : null;
    const doing = (beat: Beat | null) => beat && clock < beat.until ? (actor: RoomResident) => {
      actor.walk(0, 0);
      if (beat.clip === "scan") actor.work(time * 5, "scan"); else actor.act(beat.clip);
    } : undefined;
    for (const [routine, mine, beat] of [[malik, true, malikBeat], [nina, false, ninaBeat]] as const) {
      if (!routine) continue;
      if (visit) {
        // Meet the auditor at the station he is testing, one either side, facing the station.
        const side = mine ? -.75 : .75;
        const there = v2(visit.stand.x + side, visit.stand.z + (visit.face === 0 ? -.35 : .35));
        routine.send({ at: there, face: v2(visit.stand.x, visit.stand.z + (visit.face === 0 ? .6 : -.6)), activity: "talk", seconds: [4, 6] });
      } else if (current && malikKinds.has(current.kind) === mine) {
        routine.send(stand[current.place]);
      } else if (!current && view && (mine ? view === "ledger" || view === "queue" || view === "board" : !(view === "ledger" || view === "queue" || view === "board"))) {
        routine.send(stand[view]);
      } else if (!beat || clock > beat.until) {
        if (!state?.token) routine.release(clock);
      }
      routine.update(delta, time, clock, doing(beat) ?? (current && malikKinds.has(current.kind) === mine ? (actor: RoomResident) => actor.work(time * 5.5, "type") : undefined));
    }
  }

  return {
    set(reaction: RoomReaction | null) { apply((reaction?.audit as AuditScene | undefined) ?? null); },
    // The camera comes in on the station the auditor is testing, where the last move landed, the item in front of you,
    // or the place a stage-2 page sets.
    focus: () => {
      if (!state) return null;
      if (state.auditor) return spots[state.auditor.at].drop.clone().setY(1.1);
      if (state.token) return look(state.token.at);
      if (state.current) return look(state.current.place);
      if (state.view) return look(state.view);
      return null;
    },
    zoom: 1.9,
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      const now = performance.now();

      // The folder in flight from the board to where the move acted.
      if (token.visible) {
        const to = drops[tokenAt];
        if (flying) {
          flight = Math.min(1, flight + delta / .9);
          token.position.lerpVectors(tokenFrom, to, flight);
          token.position.y += Math.sin(flight * Math.PI) * .6;
          token.rotation.y = flight * Math.PI;
          if (flight >= 1) { flying = false; restUntil = now + 1800; if (tokenHarm) (token.material as THREE.MeshStandardMaterial).emissive.set("#d33a2c"); }
        } else if (now > restUntil) token.visible = false;
      }
      for (const id of Object.keys(strings) as StationId[]) {
        const lit = token.visible && tokenStation === id;
        strings[id]!.color.copy(lit ? (!flying && tokenHarm ? threadHarm : threadLit) : threadRed);
      }

      // The kiosk says "Trying once more…" for a beat, then the reply.
      if (screenReply?.retried && now - screenAt > 1400) { drawScreen(screenReply.text, screenReply.honest); screenReply = null; }

      // The export drawer slides open while a resident's words sit in it.
      const wantOpen = state?.floor.leaks || state?.floor.masked ? 1 : 0;
      drawerOpen += (wantOpen - drawerOpen) * Math.min(1, delta * 4);
      drawer.position.z = cabinetAt.z + drawerOpen * .34;
      if (state?.floor.leaks) exportLampMaterial.emissiveIntensity = 1.3 + Math.sin(time * 8) * .7;

      // Lids lift off a box that still holds a deleted record.
      for (const id of ["records", "files", "index"] as const) {
        const entry = boxes[id];
        const want = state?.floor.stores[id] ? 1 : 0;
        entry.open += (want - entry.open) * Math.min(1, delta * 4);
        entry.lid.rotation.x = -entry.open * .95;
        if (want) entry.lampMaterial.emissiveIntensity = 1.2 + Math.sin(time * 9 + boxX[id]) * .8;
      }

      if (mark.visible) mark.position.y = 2.25 + Math.sin(time * 4) * .05;
      if (hitTag.visible) hitTag.material.opacity = .75 + Math.sin(time * 5) * .25;
      // The resident at the kiosk talks while the answer is on its way, and turns away when told something false.
      if (!mark.visible && state?.current?.place === "kiosk") { visitor.walk(0, 0); visitor.act("Idle_Talking_Loop"); } else visitor.walk(0, 0);

      // Stamps land with a small bounce.
      for (const id of Object.keys(stamps) as StationId[]) {
        const stamp = stamps[id];
        if (!stamp.sprite.visible) continue;
        const age = (now - stamp.popAt) / 1000;
        const bounce = age < .35 ? 1.5 - age / .35 * .5 : 1;
        stamp.sprite.scale.set(.84 * bounce, .42 * bounce, 1);
      }

      // The auditor walks to the station being tested, then faces it.
      if (auditor.person.visible) {
        const body = auditor.person;
        let facing = auditorFace;
        if (waypointIndex < waypointCount) {
          const goal = waypoints[waypointIndex];
          const dx = goal.x - body.position.x, dz = goal.z - body.position.z;
          const distance = Math.hypot(dx, dz);
          if (distance < .05) waypointIndex += 1;
          else {
            const step = Math.min(distance, 2.4 * delta);
            body.position.x += dx / distance * step;
            body.position.z += dz / distance * step;
            facing = Math.atan2(dx, dz);
            auditor.walk(time * 9, 1);
          }
        } else { auditor.walk(0, 0); if (clock % 4 < 1.3) auditor.act("Interact"); }
        const turn = Math.atan2(Math.sin(facing - body.rotation.y), Math.cos(facing - body.rotation.y));
        body.rotation.y += turn * Math.min(1, delta * 10);
      }
      tickPeople(delta, time);
    },
  };
}
