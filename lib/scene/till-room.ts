// Juniper Kitchen's bookkeeping counter (components/till-desk.tsx drives it through RoomReaction.till). Suppliers email a
// scan of every invoice; Claude reads it, and the reading comes out of the printer at the counter's left end. The paper
// copies arrive with the deliveries and are filed in a box file on the receiving shelves at the back. Along the counter,
// left to right: the printer (a stack of readings still waiting, and a fresh one sliding out after a request with a
// higher limit); the adding machine whose paper tape spools over the counter's edge and piles on the floor, longer with
// every line rung; the spike where held invoices pile up; the till, whose display reads how far the ledger is off the
// suppliers' papers and whose drawer opens at close, with the posting card on its easel behind it in stage 2; and the
// wire tray of readings going back to Claude. At the counter's right end the ledger lies open on a lectern, its lines in
// black ink when posted right, red when a wrong total went in, amber when both totals went in held. On the back wall
// hangs the suppliers' phone, its lamp lit while a supplier is being called; a supplier whose printed total was replaced
// walks in through the back door and stands waiting, their name over their head.
// The people work the mission: Arturo types at the adding machine while lines are rung, walks to the file and lays the
// paper copy on the spike when an invoice is held, drops a reading in the tray, takes a fresh one from the printer and
// phones the supplier; Lina writes each new ledger line and turns to a supplier at the back door. The camera follows the
// latest move to where it lands.
// The room shows what each choice physically does, never whether it was right before it's made.
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { TillScene } from "../missions/till";
import type { RoomReaction } from "./room-reactions";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Stop } from "./routine";

export type { TillScene };

// Kitchen furniture to keep clear of (lib/scene/mission-interior.ts `kitchen`, room-scenes.ts `receiving`): the bookkeeping
// desk at (2.1, 1.0) 3.8 × 1.55, the receiving shelves along the back wall from x 0.9 to 6.4 (z −4.55 to −3.65) with crates
// at x 4.1 and 5.15, the receiving door on the back wall from x −6.2 to −2.6, the prep counter and residents at x < −2.3.
const floor = .31;
const counter = { x: 1.85, z: -2.0, width: 4.0, depth: .8, top: 1.02 };
const front = counter.z + counter.depth / 2;
const printerX = .15, machineX = .95, spikeX = 1.75, tillX = 2.6, trayX = 3.42;
const lectern = { x: 4.95, z: -1.9 };
// The back wall's face is at z −5.075 (a 0.31 box centred on −5.23); the sill below the windows stands out to −4.89 at y 1.
const phone = { x: -.62, y: 1.62, z: -5.03 };
const door = new THREE.Vector3(-3.0, floor, -4.3);
const standing = [new THREE.Vector3(-1.05, floor, -3.0), new THREE.Vector3(-1.6, floor, -2.55), new THREE.Vector3(-.55, floor, -3.45)];
/** Tape per line rung, the drop from the machine to the floor, and how far it runs along the floor before it heaps. */
const perLine = .036, drop = counter.top + .14 - floor, run = 1.5;

/** The bin on the receiving shelves' first bay where the paper copies are filed (lib/scene/room-scenes.ts receiving). */
const file = { x: 1.48, y: 1.62, z: -3.9 };

/** The places an answer acts at, for labels pinned in the room (components/till-desk.tsx). */
export type TillPlace = "printer" | "machine" | "spike" | "tray" | "ledger" | "phone" | "till" | "file";
export function tillPoint(place: TillPlace): readonly [number, number, number] {
  const T = counter.top;
  switch (place) {
    case "printer": return [printerX, T + .28, counter.z - .05];
    case "machine": return [machineX, T + .43, counter.z - .1];
    case "spike": return [spikeX, T + .53, counter.z];
    case "till": return [tillX, T + .6, counter.z - .2];
    case "tray": return [trayX, T + .1, counter.z];
    case "ledger": return [lectern.x, 1.5, lectern.z];
    // Above the lamp (y 2.04), with the phone's sign below it.
    case "phone": return [phone.x, 2.25, phone.z + .05];
    case "file": return [file.x, file.y, file.z];
  }
}

const ink = "#1c1c1c", red = "#c62a1f", amber = "#c98a0c", green = "#2f8a4e", cream = "#fbf6e4";

function canvasPlane(width: number, height: number, pixels: [number, number]) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = pixels;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, transparent: true }));
  mesh.castShadow = false;
  return { canvas, texture, mesh, g: canvas.getContext("2d")! };
}

/** Adding-machine paper: cream with a faint printed figure every few centimetres, repeated along the strip. */
function tapeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64; canvas.height = 128;
  const g = canvas.getContext("2d")!;
  g.fillStyle = cream; g.fillRect(0, 0, 64, 128);
  g.fillStyle = "#8d8a7e";
  for (const y of [18, 50, 82, 114]) { g.fillRect(20, y, 30, 6); g.fillRect(8, y, 6, 6); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function buildTillRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const walnut = kit.material("#6b4a32");
  const oak = kit.material("#b48a5c");
  const iron = kit.material("#3c4246");
  const putty = kit.material("#cfc6b4");
  const keyCap = kit.material("#f1ead8");
  const label: [string, string] = ["#26402f", "#f3ecd6"];
  const T = counter.top;

  // ---- The bookkeeper's counter.
  kit.box(room, [counter.x, (T - .04 + floor) / 2, counter.z], [counter.width, T - .04 - floor, counter.depth], walnut, true);
  kit.box(room, [counter.x, T - .02, counter.z], [counter.width + .1, .04, counter.depth + .1], oak, true);
  kit.box(room, [counter.x, floor + .06, front + .005], [counter.width - .1, .12, .02], iron);

  // ---- The printer Claude's readings come out of.
  kit.box(room, [printerX, T + .1, counter.z - .05], [.4, .2, .38], kit.material("#e9e4d6"), true);
  kit.box(room, [printerX, T + .21, counter.z - .12], [.3, .03, .05], iron);
  kit.box(room, [printerX + .02, T + .015, counter.z + .23], [.3, .02, .16], iron);
  kit.sign(room, "CLAUDE'S READINGS", [printerX + .05, .86, front + .015], .9, label);

  // ---- The adding machine: putty body, a sloped key deck, a red Total bar, the paper roll on its back.
  kit.box(room, [machineX, T + .07, counter.z - .02], [.56, .14, .52], putty, true);
  const deck = kit.box(room, [machineX, T + .15, counter.z + .07], [.52, .04, .3], putty, true);
  deck.rotation.x = .28;
  for (let row = 0; row < 3; row += 1) for (let col = 0; col < 4; col += 1)
    kit.box(room, [machineX - .17 + col * .09, T + .18 - row * .03, counter.z + .16 - row * .08], [.07, .03, .06], keyCap, true);
  kit.box(room, [machineX + .2, T + .17, counter.z + .08], [.07, .04, .2], kit.material("#b8322a"), true);
  const roll = kit.cylinder(room, [machineX, T + .26, counter.z - .2], .2, .2, kit.material(cream));
  roll.rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) kit.box(room, [machineX + side * .13, T + .2, counter.z - .2], [.02, .14, .06], iron);
  // The tape's fixed run over the machine to the counter's edge.
  kit.box(room, [machineX, T + .145, counter.z + .12], [.12, .006, .56], kit.material(cream));
  kit.sign(room, "ADDING MACHINE", [machineX, .86, front + .015], .8, label);

  // ---- The spike for held invoices.
  kit.cylinder(room, [spikeX, T + .02, counter.z], .2, .04, iron);
  kit.cylinder(room, [spikeX, T + .25, counter.z], .016, .46, kit.material("#9aa3a8"), true);
  kit.sign(room, "HELD", [spikeX, .86, front + .015], .5, ["#7a5a0c", "#fff1c8"]);

  // ---- The till: body, display post, and the drawer below (in the scene, it opens at close).
  kit.box(room, [tillX, T + .14, counter.z - .06], [.62, .26, .5], kit.material("#3f5a4a"), true);
  kit.box(room, [tillX, T + .34, counter.z - .2], [.08, .16, .08], iron);
  kit.box(room, [tillX, T + .46, counter.z - .2], [.56, .2, .06], iron, true);
  kit.sign(room, "TILL", [tillX, .86, front + .015], .45, label);

  // ---- The wire tray back to Claude.
  for (const [dx, dz, w, d] of [[0, -.17, .44, .02], [0, .17, .44, .02], [-.21, 0, .02, .34], [.21, 0, .02, .34]] as const)
    kit.box(room, [trayX + dx, T + .05, counter.z + dz], [w, .08, d], iron);
  kit.box(room, [trayX, T + .012, counter.z], [.44, .01, .34], iron);
  kit.sign(room, "BACK TO CLAUDE", [trayX, .86, front + .015], .8, label);

  // ---- The ledger lectern: a post and base, and a slanted board turned toward the room.
  kit.box(room, [lectern.x, .34, lectern.z], [.62, .05, .5], iron, true);
  kit.box(room, [lectern.x, .75, lectern.z], [.12, .8, .12], walnut);
  const stand = kit.group(room, [lectern.x, 1.2, lectern.z], .55);
  const board = kit.box(stand, [0, 0, 0], [1.42, .05, .98], walnut, true);
  board.rotation.x = .82;
  kit.sign(room, "LEDGER", [lectern.x + .05, .62, lectern.z + .27], .55, label);

  // ---- The suppliers' phone on the back wall, between the receiving door and the shelves.
  kit.box(room, [phone.x, phone.y, phone.z], [.3, .44, .08], kit.material("#2e3a34"), true);
  kit.box(room, [phone.x - .08, phone.y + .02, phone.z + .07], [.07, .36, .07], iron, true);
  kit.cylinder(room, [phone.x + .07, phone.y + .06, phone.z + .05], .12, .03, kit.material("#d9d1bd")).rotation.x = Math.PI / 2;
  kit.box(room, [phone.x, phone.y + .42, phone.z + .01], [.16, .1, .08], iron);
  kit.sign(room, "SUPPLIERS' PHONE", [phone.x, phone.y - .4, phone.z - .015], .85, label);

  // ---- The paper copies, filed in the first bin of the receiving shelves (its top edge of papers, and a label).
  kit.box(room, [file.x, 1.815, -4.07], [.46, .03, .5], kit.material(cream));
  kit.sign(room, "PAPER COPIES", [file.x, 1.5, -3.735], .52, ["#7a5a0c", "#fff1c8"]);

  // ---- Dynamic: the tape hanging from the counter, running along the floor, heaped at its end.
  const tapeMap = tapeTexture();
  const tapeMaterial = new THREE.MeshStandardMaterial({ map: tapeMap, roughness: .9, side: THREE.DoubleSide });
  const hanging = new THREE.Mesh(new THREE.PlaneGeometry(.12, 1), tapeMaterial);
  hanging.castShadow = false;
  hanging.position.set(machineX, T + .14, front + .03);
  scene.add(hanging);
  const runMap = tapeTexture();
  const runMaterial = new THREE.MeshStandardMaterial({ map: runMap, roughness: .9 });
  const lying = new THREE.Mesh(new THREE.PlaneGeometry(.12, 1), runMaterial);
  lying.rotation.x = -Math.PI / 2;
  lying.castShadow = false;
  scene.add(lying);
  const heap = new THREE.Mesh(new THREE.SphereGeometry(.5, 14, 10), new THREE.MeshStandardMaterial({ color: cream, roughness: .95 }));
  heap.castShadow = true;
  scene.add(heap);

  // The tape head: the last figure the tape printed, big enough to read from across the room.
  const head = canvasPlane(.46, .2, [320, 140]);
  head.mesh.position.set(machineX, T + .4, counter.z - .12);
  head.mesh.rotation.x = -.25;
  scene.add(head.mesh);
  kit.box(room, [machineX, T + .4, counter.z - .135], [.5, .23, .02], iron);
  kit.box(room, [machineX, T + .3, counter.z - .15], [.04, .2, .04], iron);

  // Slips: waiting at the printer, in hand on the counter, on the spike, in the tray back to Claude.
  const slipMaterial = new THREE.MeshStandardMaterial({ color: "#fffdf3", roughness: .9 });
  const slip = (width: number, depth: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, .012, depth), slipMaterial);
    mesh.castShadow = true;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  };
  const waiting = Array.from({ length: 8 }, (_, index) => { const mesh = slip(.24, .14); mesh.position.set(printerX + .02, T + .035 + index * .014, counter.z + .23); mesh.rotation.y = (index % 3 - 1) * .06; return mesh; });
  const spiked = Array.from({ length: 16 }, (_, index) => { const mesh = slip(.2, .26); mesh.position.set(spikeX, T + .05 + index * .022, counter.z); mesh.rotation.y = ((index * 37) % 11 - 5) * .06; return mesh; });
  const tray = Array.from({ length: 10 }, (_, index) => { const mesh = slip(.36, .26); mesh.position.set(trayX, T + .025 + index * .014, counter.z); mesh.rotation.y = (index % 2 ? .05 : -.04); return mesh; });
  const inHand = canvasPlane(.3, .2, [240, 160]);
  inHand.mesh.rotation.x = -Math.PI / 2;
  inHand.mesh.position.set(machineX + .52, T + .012, counter.z + .12);
  scene.add(inHand.mesh);

  // The till's display and its drawer.
  const display = canvasPlane(.52, .17, [420, 136]);
  display.mesh.position.set(tillX, T + .46, counter.z - .165);
  scene.add(display.mesh);
  const drawer = new THREE.Group();
  scene.add(drawer);
  kit.box(drawer, [0, 0, 0], [.58, .1, .46], kit.material("#334a3d"), true);
  const drawerCard = canvasPlane(.44, .2, [360, 164]);
  drawerCard.mesh.rotation.x = -Math.PI / 2;
  drawerCard.mesh.position.set(0, .056, .02);
  drawer.add(drawerCard.mesh);
  const drawerShut = new THREE.Vector3(tillX, T + .06, counter.z + .02), drawerOpen = new THREE.Vector3(tillX, T + .06, counter.z + .36);
  drawer.position.copy(drawerShut);

  // The ledger page.
  const ledger = canvasPlane(1.34, .9, [1024, 688]);
  ledger.mesh.position.set(0, .032, 0);
  ledger.mesh.rotation.x = -Math.PI / 2;
  const page = new THREE.Group();
  page.rotation.x = .82;
  page.add(ledger.mesh);
  const pageHolder = new THREE.Group();
  pageHolder.position.set(lectern.x, 1.2, lectern.z);
  pageHolder.rotation.y = .55;
  pageHolder.add(page);
  scene.add(pageHolder);

  // The phone lamp.
  const lampMaterial = new THREE.MeshStandardMaterial({ color: "#5a4a2a", emissive: "#ffb21f", emissiveIntensity: 0 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10), lampMaterial);
  lamp.position.set(phone.x, phone.y + .42, phone.z + .07);
  scene.add(lamp);

  // A fresh reading sliding out of the printer after a request with a higher limit.
  const fresh = slip(.24, .3);
  fresh.position.set(printerX + .02, T + .03, counter.z - .05);
  // The paper copy Arturo pulled from the file, on the counter while the result is read.
  const paperCard = canvasPlane(.34, .24, [340, 240]);
  paperCard.mesh.rotation.x = -Math.PI / 2;
  paperCard.mesh.position.set(2.15, T + .012, counter.z + .22);
  paperCard.mesh.visible = false;
  scene.add(paperCard.mesh);
  // The posting card on its easel behind the till (stage 2): one row per part of the card, the open one lit amber.
  const easel = new THREE.Group();
  easel.position.set(2.17, T + .34, counter.z - .36);
  easel.rotation.x = -.12;
  scene.add(easel);
  kit.box(easel, [0, -.02, -.012], [.4, .56, .02], walnut, true);
  const postingCard = canvasPlane(.36, .5, [360, 500]);
  postingCard.mesh.position.set(0, -.02, .002);
  easel.add(postingCard.mesh);
  easel.visible = false;

  // Suppliers at the back door, each with their name over their head.
  const people = new THREE.Group();
  scene.add(people);
  const coats = ["#8a4b2f", "#3f6a8a", "#6b7a32"];
  const visitors = standing.map((spot, index) => {
    const actor = makePerson(kit, people, [coats[index], index === 1 ? "#8a5a3c" : "#d9a882", "#2a211c"], .95, index + 2);
    actor.person.visible = false;
    const tag = canvasPlane(.9, .26, [360, 104]);
    tag.mesh.position.set(0, 2.05, 0);
    actor.person.add(tag.mesh);
    return { ...actor, tag, spot, name: "", arrived: -1 };
  });

  // ---- Drawing.
  const drawn = { head: "", hand: "", display: "", drawer: "", ledger: "", paper: "", card: "" };
  function drawHead(text: string | null) {
    const key = text ?? "";
    if (key === drawn.head) return;
    drawn.head = key;
    const g = head.g;
    g.fillStyle = cream; g.fillRect(0, 0, 320, 140);
    g.fillStyle = "#c9c3ae"; g.fillRect(0, 0, 320, 8);
    g.fillStyle = ink; g.font = "bold 64px 'Courier New', monospace"; g.textAlign = "right"; g.textBaseline = "middle";
    g.fillText(text ? `${text} ∗` : "0.00 ∗", 300, 76);
    head.texture.needsUpdate = true;
  }
  function drawHand(id: string | null) {
    inHand.mesh.visible = !!id;
    const key = id ?? "";
    if (!id || key === drawn.hand) return;
    drawn.hand = key;
    const g = inHand.g;
    g.fillStyle = "#fffdf3"; g.fillRect(0, 0, 240, 160);
    g.fillStyle = ink; g.font = "bold 30px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("INVOICE", 120, 50);
    g.font = "bold 58px 'Courier New', monospace";
    g.fillText(id, 120, 108);
    inHand.texture.needsUpdate = true;
  }
  function drawDisplay(off: number, any: boolean) {
    const key = `${off}|${any}`;
    if (key === drawn.display) return;
    drawn.display = key;
    const g = display.g;
    g.fillStyle = "#101512"; g.fillRect(0, 0, 420, 136);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = !any ? "#9fb3a6" : off ? "#ff5a45" : "#5fe08a";
    g.font = "bold 30px 'Courier New', monospace";
    g.fillText(!any ? "TILL OPEN" : off ? "LEDGER OFF BY" : "LEDGER MATCHES", 210, 38);
    g.font = "bold 54px 'Courier New', monospace";
    g.fillText(`$${(off / 100).toFixed(2)}`, 210, 96);
    display.texture.needsUpdate = true;
  }
  function drawDrawer(off: number) {
    const key = String(off);
    if (key === drawn.drawer) return;
    drawn.drawer = key;
    const g = drawerCard.g;
    g.fillStyle = off ? "#fbe1dc" : "#e2f2e5"; g.fillRect(0, 0, 360, 164);
    g.fillStyle = off ? red : green; g.font = "bold 46px 'Arial Black', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(off ? "SHORT" : "COUNTS", 180, 56);
    g.font = "bold 44px 'Courier New', monospace";
    g.fillText(off ? `$${(off / 100).toFixed(2)}` : "$0.00", 180, 118);
    drawerCard.texture.needsUpdate = true;
  }
  function drawLedger(lines: TillScene["ledger"]) {
    const key = JSON.stringify(lines);
    if (key === drawn.ledger) return;
    drawn.ledger = key;
    const g = ledger.g;
    g.fillStyle = "#f5efdc"; g.fillRect(0, 0, 1024, 688);
    g.fillStyle = "#d8ccb0"; g.fillRect(508, 0, 8, 688);
    g.fillStyle = "#b9cfe0";
    for (let y = 120; y < 688; y += 56) { g.fillRect(20, y, 470, 2); g.fillRect(534, y, 470, 2); }
    g.fillStyle = "#e6a8a0"; g.fillRect(350, 70, 2, 618); g.fillRect(864, 70, 2, 618);
    g.fillStyle = ink; g.font = "bold 40px Georgia, serif"; g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.fillText("LINA'S LEDGER", 28, 56);
    g.font = "28px Georgia, serif"; g.fillStyle = "#6a5f48";
    g.fillText("Supplier invoices", 548, 56);
    if (!lines.length) { g.fillStyle = "#8a8068"; g.font = "italic 30px Georgia, serif"; g.fillText("Nothing posted yet.", 40, 166); }
    lines.forEach((line, index) => {
      const left = index < 5 ? 0 : 514;
      const y = 166 + (index % 5) * 112;
      const color = line.mark === "posted" ? ink : line.mark === "wrong" ? red : amber;
      if (line.mark === "flagged") { g.fillStyle = "#fbe7b4"; g.fillRect(left + 22, y - 44, 468, 100); }
      if (line.mark === "wrong") { g.fillStyle = "#fbe1dc"; g.fillRect(left + 22, y - 44, 468, 100); }
      g.fillStyle = color; g.font = "bold 34px Georgia, serif"; g.textAlign = "left";
      g.fillText(line.label.slice(0, 22), left + 32, y);
      g.font = "bold 36px 'Courier New', monospace"; g.textAlign = "right";
      g.fillText(line.amount, left + 482, y + 44);
      if (line.mark === "flagged") {
        g.fillRect(left + 34, y + 12, 6, 36); g.beginPath(); g.moveTo(left + 40, y + 12); g.lineTo(left + 74, y + 22); g.lineTo(left + 40, y + 32); g.closePath(); g.fill();
      }
      if (line.mark === "wrong") { g.fillRect(left + 32, y + 50, 450, 4); }
    });
    ledger.texture.needsUpdate = true;
  }

  function drawPaper(paper: TillScene["paper"]) {
    const key = JSON.stringify(paper);
    if (!paper || key === drawn.paper) return;
    drawn.paper = key;
    const g = paperCard.g;
    g.fillStyle = "#f7f0da"; g.fillRect(0, 0, 340, 240);
    g.fillStyle = "#c9b98f"; g.fillRect(0, 0, 340, 6);
    g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 24px Georgia, serif"; g.fillText(paper.title.slice(0, 26), 170, 44);
    g.font = "bold 36px 'Courier New', monospace";
    g.fillText(paper.lines, 170, 116);
    g.fillStyle = paper.printed.includes("▒") ? "#7a6a5a" : red;
    g.fillText(paper.printed, 170, 180);
    paperCard.texture.needsUpdate = true;
  }
  function drawCard(card: TillScene["card"]) {
    const key = JSON.stringify(card);
    if (!card || key === drawn.card) return;
    drawn.card = key;
    const g = postingCard.g;
    g.fillStyle = cream; g.fillRect(0, 0, 360, 500);
    g.fillStyle = "#26402f"; g.fillRect(0, 0, 360, 64);
    g.fillStyle = "#f3ecd6"; g.font = "bold 30px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("POSTING CARD", 180, 34);
    const rowHeight = Math.min(60, 420 / Math.max(1, card.rows.length));
    card.rows.forEach((row, index) => {
      const y = 80 + index * rowHeight;
      if (index === card.open) { g.fillStyle = "#fbe7b4"; g.fillRect(8, y, 344, rowHeight - 6); g.fillStyle = amber; g.fillRect(8, y, 8, rowHeight - 6); }
      g.fillStyle = ink; g.textAlign = "left"; g.font = `${index === card.open ? "bold " : ""}21px Georgia, serif`;
      g.fillText(row.slice(0, 30), 24, y + (rowHeight - 6) / 2);
    });
    postingCard.texture.needsUpdate = true;
  }

  // ---- Applying a scene.
  let current: TillScene | null = null;
  let shownTape = 0;
  let callId = -1, callSince = -1, closedSince = -1;
  // The latest move and when it happened; the tape's last length and when it grew (Arturo types while it does).
  let latestAt = -1, latestSince = -100, latestRoute: NonNullable<TillScene["latest"]>["route"] = "post";
  let tapeSeen = 0, tapeSince = -100, printedSeen = 0, freshSince = -100, ledgerSeen = 0, ledgerSince = -100, disputesSeen = 0, disputeSince = -100;
  let clock = 0;
  const target = new THREE.Vector3();

  function layTape(length: number) {
    const hang = Math.max(.001, Math.min(drop, length));
    hanging.visible = length > .001;
    hanging.scale.y = hang;
    hanging.position.y = T + .14 - hang / 2;
    tapeMap.repeat.set(1, hang / .12);
    const along = Math.max(0, Math.min(run, length - drop));
    lying.visible = along > .001;
    lying.scale.y = Math.max(.001, along);
    lying.position.set(machineX, floor + .004, front + .03 + along / 2);
    runMap.repeat.set(1, Math.max(.001, along) / .12);
    const rest = Math.max(0, length - drop - run);
    heap.visible = rest > .001;
    const size = Math.min(.55, .08 + Math.sqrt(rest) * .22);
    heap.scale.set(size, size * .35, size);
    heap.position.set(machineX, floor + size * .12, front + .03 + run + size * .3);
  }

  function apply(state: TillScene | null) {
    current = state;
    if (reduced || !state) shownTape = (state?.tape ?? 0) * perLine;
    layTape(shownTape);
    drawHead(state?.lastTape ?? null);
    drawHand(state?.inHand ?? null);
    waiting.forEach((mesh, index) => { mesh.visible = index < Math.min(8, state?.waiting ?? 0); });
    spiked.forEach((mesh, index) => { mesh.visible = index < Math.min(16, state?.spike ?? 0); });
    tray.forEach((mesh, index) => { mesh.visible = index < Math.min(10, state?.backToClaude ?? 0); });
    const any = !!state && (state.ledger.length > 0 || state.offCents > 0);
    drawDisplay(state?.offCents ?? 0, any);
    drawDrawer(state?.offCents ?? 0);
    drawLedger(state?.ledger ?? []);
    if (state?.call && state.call.id !== callId) { callId = state.call.id; callSince = clock; }
    if (!state?.call) { callId = -1; callSince = -1; }
    if (state?.closed && closedSince < 0) closedSince = clock;
    if (!state?.closed) closedSince = -1;
    // The moves, for the people and the camera: a new move (counted, so the same route twice is still new), the tape
    // growing, a fresh reading printed, a new ledger line, a new supplier at the back door.
    const latest = state?.latest ?? null;
    if (!latest) { latestAt = -1; }
    else if (latest.at !== latestAt) { latestAt = latest.at; latestSince = clock; latestRoute = latest.route; }
    const tapeNow = state?.tape ?? 0;
    if (tapeNow > tapeSeen) tapeSince = clock;
    tapeSeen = tapeNow;
    const printedNow = state?.printed ?? 0;
    if (printedNow > printedSeen) freshSince = clock;
    printedSeen = printedNow;
    const ledgerNow = state?.ledger.length ?? 0;
    if (ledgerNow !== ledgerSeen && ledgerNow > 0) ledgerSince = clock;
    ledgerSeen = ledgerNow;
    const disputesNow = state?.disputes.length ?? 0;
    if (disputesNow > disputesSeen) disputeSince = clock;
    disputesSeen = disputesNow;
    drawPaper(state?.paper ?? null);
    drawCard(state?.card ?? null);
    easel.visible = !!state?.card;
    const names = state?.disputes ?? [];
    visitors.forEach((visitor, index) => {
      const name = names[index];
      if (!name) { visitor.person.visible = false; visitor.name = ""; visitor.arrived = -1; return; }
      if (visitor.name !== name) {
        visitor.name = name;
        visitor.arrived = clock;
        const g = visitor.tag.g;
        g.clearRect(0, 0, 360, 104);
        g.fillStyle = red; g.fillRect(0, 0, 360, 104);
        g.fillStyle = "#fff6ee"; g.font = "bold 40px 'Arial Black', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(name.toUpperCase().slice(0, 15), 180, 54);
        visitor.tag.texture.needsUpdate = true;
        visitor.person.position.copy(reduced ? visitor.spot : door);
      }
      visitor.person.visible = true;
    });
  }
  apply(null);

  // ---- The people. residents[0] is Lina and residents[1] Arturo (mission-experiences.ts, supplier-invoices).
  const lina = residents[0], arturo = residents[1];
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  const roomward = (x: number) => v(x, front + 1.2);
  // Arturo behind the counter: the machine is his place; the file, the spike, the tray, the printer and the phone are
  // where moves send him. The walk to the file is the three minutes a hold costs him.
  const behind = -2.75;
  const atMachine: Stop = { at: v(machineX, behind), face: roomward(machineX), activity: "work", seconds: [9, 14] };
  const arturoRound: Stop[] = [
    atMachine,
    { at: v(file.x, -3.35), face: v(file.x, -4.2), via: [v(1.2, -3.1)], activity: "browse", seconds: [5, 8] },
    { at: v(2.2, behind), face: roomward(2.2), activity: "work", seconds: [6, 9] },
  ];
  const spot = {
    file: { at: v(file.x, -3.35), face: v(file.x, -4.2) },
    spike: { at: v(spikeX, behind), face: v(spikeX, counter.z) },
    tray: { at: v(trayX, behind), face: v(trayX, counter.z) },
    printer: { at: v(printerX, behind), face: v(printerX, counter.z) },
    phone: { at: v(phone.x, -4.55), face: v(phone.x, phone.z) },
    easel: { at: v(2.17, behind), face: roomward(2.17) },
  };
  const stopAt = (where: keyof typeof spot, via?: readonly THREE.Vector2[]): Stop => ({ ...spot[where], via, activity: "stand", seconds: [1, 1] });
  // Lina at the ledger lectern, and a look at the crates now and then.
  const atLectern: Stop = { at: v(5.45, -2.4), face: v(lectern.x, lectern.z), activity: "work", seconds: [10, 16] };
  const linaRound: Stop[] = [atLectern, { at: v(4.6, -3.2), face: v(4.6, -4.1), activity: "browse", seconds: [5, 7] }];
  const arturoDay = arturo ? new Routine(arturo, arturoRound, 0, 7) : null;
  const linaDay = lina ? new Routine(lina, linaRound, 0, 13) : null;
  /** Arturo's errand for the latest move: the places he goes, in order, and what he does at each. */
  type Errand = { at: number; legs: readonly { stop: Stop; act: "pickup" | "interact" | "talk" | "type"; seconds: number }[]; leg: number; arrived: number };
  let errand: Errand | null = null;
  function errandFor(route: NonNullable<TillScene["latest"]>["route"]): Errand["legs"] {
    switch (route) {
      case "flag": return [{ stop: stopAt("file", [v(1.2, -3.1)]), act: "pickup", seconds: 1.3 }, { stop: stopAt("spike"), act: "interact", seconds: 1 }];
      case "retry": return [{ stop: stopAt("tray"), act: "interact", seconds: 1.2 }];
      case "rerequest": return [{ stop: stopAt("printer"), act: "interact", seconds: 1.4 }];
      case "call": return [{ stop: stopAt("phone", [v(.3, -3.2)]), act: "talk", seconds: 5 }];
      default: return [{ stop: atMachine, act: "type", seconds: 1 }];
    }
  }
  /** When the paper copy can lie on the counter: after Arturo has fetched it on a hold, at once otherwise. */
  let paperFrom = -1;

  // ---- The camera: where the latest move lands, for a while after it; the counter while a reading is open.
  const counterCentre = new THREE.Vector3(2.2, 1.2, counter.z);
  // Stage 2's box sits low in the middle of the screen, so the camera aims a little in front of and below the counter:
  // that lifts the counter and the posting card clear of the box's top edge (a screen-up step at the room's pitch,
  // about 0.695, and angle, about 0.78; a full unit pushed the counter under the top bar at 1440 x 900).
  const cardView = counterCentre.clone().add(new THREE.Vector3(.18, -.3, .18));
  const landing = (route: NonNullable<TillScene["latest"]>["route"]): THREE.Vector3 => {
    const [x, y, z] = tillPoint(route === "post" || route === "overwrite" ? "ledger" : route === "flag" ? "spike" : route === "retry" ? "tray" : route === "rerequest" ? "printer" : "phone");
    return new THREE.Vector3(x, Math.min(y, 1.6), z);
  };
  // Read when the renderer re-frames, which is right after a scene is applied: so this is worked out from the scene and
  // the clock here, never from a value update() would only refresh a frame later (the camera would lag one move behind).
  const focusNow = (): THREE.Vector3 | null => {
    const following = !!current?.followMoves;
    if (following && latestAt >= 0 && clock - latestSince < 2.5) return landing(latestRoute);
    if (following && current?.inHand) return counterCentre;
    if (current?.card) return cardView;
    return null;
  };

  let last = 0;
  return {
    set: (state: RoomReaction | null) => apply((state?.till as TillScene | undefined) ?? null),
    focus: focusNow,
    zoom: 1.35,
    drivesResidents: residents.length > 1,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock = time;
      // The tape spools out toward its length.
      const want = (current?.tape ?? 0) * perLine;
      if (!reduced && Math.abs(want - shownTape) > .0005) {
        shownTape += (want - shownTape) * .06;
        layTape(shownTape);
      }
      // The phone lamp: lit for eight seconds after a supplier is called (pulsing, or steady under reduced motion).
      const lit = callSince >= 0 && time - callSince < 8;
      lampMaterial.emissiveIntensity = lit ? (reduced ? 1.8 : 1.4 + Math.sin(time * 9) * .9) : 0;
      // The drawer slides open at close.
      const open = closedSince >= 0 ? (reduced ? 1 : Math.min(1, (time - closedSince) / .8)) : 0;
      drawer.position.lerpVectors(drawerShut, drawerOpen, open);
      // A fresh reading slides out of the printer, and lies there a while.
      const out = time - freshSince;
      fresh.visible = out < 7;
      if (fresh.visible) fresh.position.z = counter.z - .05 + (reduced ? 1 : Math.min(1, out / 1.1)) * .3;
      // Suppliers walk from the back door to stand by the till.
      for (const visitor of visitors) {
        if (!visitor.person.visible) continue;
        const t = reduced ? 1 : Math.min(1, (time - visitor.arrived) / 3.2);
        target.lerpVectors(door, visitor.spot, t);
        visitor.person.position.copy(target);
        const facing = t < 1 ? Math.atan2(visitor.spot.x - door.x, visitor.spot.z - door.z) : Math.atan2(tillX - visitor.spot.x, counter.z - visitor.spot.z);
        visitor.person.rotation.y = facing;
        visitor.walk(t < 1 ? time * 7 : 0, t < 1 ? 1 : 0);
        visitor.tag.mesh.quaternion.copy(visitor.person.quaternion).invert();
        visitor.tag.mesh.rotateY(.78);
      }

      // Arturo: a new move sends him on its errand; otherwise he stays at the machine while a reading is open (typing
      // while the tape grows), by the easel while the card is up, and goes about his round between.
      // A played day moves faster than he walks: there he takes the next errand only once the last is done.
      const busy = !!errand && errand.leg < errand.legs.length;
      if (latestAt >= 0 && (!errand || errand.at !== latestAt) && time - latestSince < 1 && (current?.followMoves || !busy)) {
        errand = { at: latestAt, legs: errandFor(latestRoute), leg: 0, arrived: -1 };
        paperFrom = latestRoute === "flag" && arturoDay ? Number.POSITIVE_INFINITY : time;
      }
      if (arturoDay) {
        const leg = errand ? errand.legs[errand.leg] : null;
        if (errand && leg) {
          arturoDay.send(leg.stop);
          if (arturoDay.settled && errand.arrived < 0) errand.arrived = time;
          if (errand.arrived >= 0 && time - errand.arrived > leg.seconds) {
            // The paper copy is on the spike once he has walked it there.
            if (latestRoute === "flag" && errand.leg === errand.legs.length - 1) paperFrom = time;
            errand.leg += 1; errand.arrived = -1;
          }
        } else if (current?.inHand || current?.card) arturoDay.send(current.card ? { ...stopAt("easel"), activity: "work" } : atMachine);
        else arturoDay.release(time);
        const doing = leg && errand && errand.arrived >= 0 ? leg.act : null;
        const typing = time - tapeSince < 1.2;
        arturoDay.update(delta, time, time, doing ? (actor) => {
          if (doing === "pickup") { actor.walk(0, 0); actor.act("PickUp_Table"); }
          else if (doing === "interact") { actor.walk(0, 0); actor.act("Interact"); }
          else if (doing === "talk") { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
          else actor.work(time * 6, "type");
        } : typing && current?.inHand ? (actor) => actor.work(time * 6, "type") : undefined);
      }
      // Lina writes each new ledger line, and turns to talk to a supplier who has come to the back door.
      if (linaDay) {
        const writing = time - ledgerSince < 1.6;
        const talking = time - disputeSince < 5 && disputeSince > 0;
        if (writing || talking || current?.inHand) linaDay.send(atLectern); else linaDay.release(time);
        linaDay.update(delta, time, time, talking ? (actor) => {
          const visitor = visitors.find(({ person }) => person.visible);
          if (visitor) {
            const body = actor.person;
            const turn = Math.atan2(visitor.person.position.x - body.position.x, visitor.person.position.z - body.position.z) - body.rotation.y;
            body.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, delta * 5);
          }
          actor.walk(0, 0); actor.act("Idle_Talking_Loop");
        } : writing ? (actor) => { actor.walk(0, 0); actor.act("Interact"); } : undefined);
      }

      // The paper copy lies on the counter while the result is read, once Arturo has it.
      paperCard.mesh.visible = !!current?.paper && time >= paperFrom;
    },
  };
}
