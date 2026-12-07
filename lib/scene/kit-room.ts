// Lucas Branch Library's children's program preparation room as a prep table (components/kit-table-desk.tsx drives it through
// RoomReaction.kit; lib/missions/kit-table.ts computes what it shows). A low craft table covered in kraft paper stands in
// front of the middle stacks with crayon-coloured legs; on it, the pile of today's pieces, the ideas tray, the staff kit
// box and the summer kit Project binder, and at its right end the laptop where pieces go back to Claude. To its right
// stands the catalog loader, a slot machine with a lamp that lights green or red and a screen listing what the catalog has
// loaded (an unvoted program shows as a red row). In front of the right-hand stacks stand the readers: Quick, a fast
// stamping machine with an effort dial on its front, and Deep, a slow reading desk under an arched lamp. Over them hangs
// one board: while a batch is in hand (or just read) it shows that batch's own spot check in big numbers against the
// minimum, with today's run boxed in its reader's cell; otherwise last month's trial (three kinds of paper × three readers). At the table's left end, next week's screen: a new chat in the
// summer kit Project answers a parent from what the Project holds.
// Reese and Maya work the room (drivesResidents): whoever is speaking about a piece faces you at their corner; on a move,
// the one who works that place walks over and works it (Maya the box, tray, binder and laptop; Reese the loader and the
// readers, reaching to the dial for an effort move). At the launch's end both turn to next week's screen, where the parent
// and next week's team wait. The camera follows the question in front of you, then where the piece landed (focus, zoom).
// Layout A's box sits at the bottom of the screen; everything stands in the middle band, clear of the archive's stacks
// (z −4.05), the reading table (x < −3.6) and the reference desk at (3.35, 0.2).
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { RoomReaction } from "./room-reactions";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Stop } from "./routine";
import { trial } from "../missions/packs/activity-kit";
import { readerLabel, verdictOf } from "../missions/kit-table";
import type { BoardCheck, KitScene, Look, Readout, Route, Spot } from "../missions/kit-table";

const crayon = { red: "#e4572e", yellow: "#f3c843", blue: "#3b7dd8", green: "#4caf6a", purple: "#8e5cc4", orange: "#f08a24", teal: "#2f8f8a" };
const kraft = "#c9a27a";
const ink = "#3a2a1c";
const tableAt = { x: 0, z: -2.05, width: 3.6, depth: 1.3, top: .86 };
const loaderAt = { x: 2.6, z: -2.35 };
const quickAt = { x: 4.0, z: -2.75 };
const deepAt = { x: 5.3, z: -2.7 };
const trialAt = { x: 4.65, y: 2.5, z: -3.2 };
const nextAt = { x: -2.7, z: -2.25 };
const spotAt: Record<Spot, THREE.Vector3> = {
  pile: new THREE.Vector3(0, tableAt.top + .12, -1.62),
  tray: new THREE.Vector3(-1.3, tableAt.top + .1, -2.2),
  box: new THREE.Vector3(-.3, tableAt.top + .32, -2.25),
  project: new THREE.Vector3(.75, tableAt.top + .42, -2.25),
  claude: new THREE.Vector3(1.48, tableAt.top + .25, -2.0),
  loader: new THREE.Vector3(loaderAt.x, 1.66, loaderAt.z + .1),
  quick: new THREE.Vector3(quickAt.x - .1, 1.2, quickAt.z + .15),
  dial: new THREE.Vector3(quickAt.x + .26, .8, quickAt.z + .32),
  deep: new THREE.Vector3(deepAt.x, 1.25, deepAt.z + .2),
  screen: new THREE.Vector3(nextAt.x, 1.45, nextAt.z - .05),
};
/** A place in the room, for the desk's answer labels and flags. */
export const kitPoint = (spot: Spot, lift = .35): readonly [number, number, number] => [spotAt[spot].x, spotAt[spot].y + lift, spotAt[spot].z];
/** Where the camera looks for each corner of the work. */
const lookAt: Record<Exclude<Look, Spot>, THREE.Vector3> = {
  staff: new THREE.Vector3(-.3, 1.15, -2.1),
  // Left of the loader and toward you (along the screen's left), so "On the pile" stays clear of the box's right edge
  // when the catalog question's hints are open.
  catalog: new THREE.Vector3(loaderAt.x - .48, 1.8, loaderAt.z + .48),
  readers: new THREE.Vector3(trialAt.x, 1.75, -2.85),
  handoff: new THREE.Vector3(-1.0, 1.35, -2.3),
  end: new THREE.Vector3(nextAt.x + .3, 1.35, nextAt.z + .2),
  room: new THREE.Vector3(1.3, 1.5, -2.4),
};
const tones = { ok: "#f3c843", wrong: "#f08a24", harm: "#e4572e" } as const;

/** A canvas-textured plane facing +z, redrawn on demand. */
function board(scene: THREE.Scene, width: number, height: number, px: number, at: [number, number, number], turn = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = px;
  canvas.height = Math.round(px * height / width);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  mesh.position.set(...at);
  mesh.rotation.y = turn;
  scene.add(mesh);
  return { canvas, texture, mesh, g: canvas.getContext("2d")! };
}
const glow = (color: string) => new THREE.MeshStandardMaterial({ color: "#3a3a3a", emissive: color, emissiveIntensity: 0 });

export function buildKitRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const paper = kit.material(kraft);
  const cream = kit.material("#f6ecd6");
  const dark = kit.material("#4a3b2e");

  // ---- The prep table: kraft paper, crayon legs, a rug under it -----------------------------------------------------------
  kit.ground(room, tableAt.x, tableAt.z + .15, tableAt.width + 1.2, tableAt.depth + 1.3, kit.material("#e9d9b4"), .312);
  kit.ground(room, tableAt.x, tableAt.z + .15, tableAt.width + .9, tableAt.depth + 1.0, kit.material("#f1e6cb"), .313);
  kit.box(room, [tableAt.x, tableAt.top - .05, tableAt.z], [tableAt.width, .08, tableAt.depth], kit.material("#e8dcc4"), true);
  kit.box(room, [tableAt.x, tableAt.top - .005, tableAt.z], [tableAt.width - .1, .012, tableAt.depth - .1], paper);
  const legColors = [crayon.red, crayon.blue, crayon.yellow, crayon.green];
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], index) => {
    const x = tableAt.x + sx * (tableAt.width / 2 - .2), z = tableAt.z + sz * (tableAt.depth / 2 - .18);
    kit.cylinder(room, [x, (tableAt.top - .09) / 2 + .15, z], .14, tableAt.top - .4, kit.material(legColors[index]));
    kit.cylinder(room, [x, tableAt.top - .2, z], .1, .12, cream, true);
  });
  // Crayon scribbles and loose crayons on the kraft paper.
  for (const [x, z, w, turn, color] of [[-1.55, -1.55, .5, .3, crayon.purple], [1.15, -2.55, .42, -.5, crayon.green], [-.9, -2.6, .36, .9, crayon.orange], [.35, -1.5, .3, -.2, crayon.blue]] as const) {
    kit.box(room, [x, tableAt.top + .004, z], [w, .006, .035], kit.material(color)).rotation.y = turn;
  }
  for (const [x, z, color] of [[-.95, -1.55, crayon.red], [-.82, -1.6, crayon.blue], [1.2, -1.55, crayon.yellow]] as const) {
    const stick = kit.cylinder(room, [x, tableAt.top + .02, z], .035, .24, kit.material(color));
    stick.rotation.z = Math.PI / 2;
    stick.rotation.y = x * 2;
  }
  kit.box(room, [tableAt.x, tableAt.top - .22, tableAt.z + tableAt.depth / 2 - .05], [1.5, .26, .03], cream);
  kit.sign(room, "PREP TABLE", [tableAt.x, tableAt.top - .22, tableAt.z + tableAt.depth / 2 - .03], 1.0, [crayon.purple, "#fff8e6"]);

  // The ideas tray: a shallow yellow tray.
  kit.box(room, [spotAt.tray.x, tableAt.top + .03, spotAt.tray.z], [.72, .06, .52], kit.material(crayon.yellow), true);
  kit.box(room, [spotAt.tray.x, tableAt.top + .05, spotAt.tray.z], [.62, .02, .42], kit.material("#fbe79a"));
  kit.sign(room, "IDEAS", [spotAt.tray.x, tableAt.top + .14, spotAt.tray.z + .28], .55, ["#b88a12", "#fff8e6"]);
  // The staff kit box: an open craft box.
  const boxX = spotAt.box.x, boxZ = spotAt.box.z;
  kit.box(room, [boxX, tableAt.top + .02, boxZ], [.8, .04, .55], kit.material(crayon.red), true);
  kit.box(room, [boxX, tableAt.top + .17, boxZ + .26], [.8, .3, .04], kit.material(crayon.red), true);
  kit.box(room, [boxX, tableAt.top + .17, boxZ - .26], [.8, .3, .04], kit.material(crayon.red), true);
  for (const dx of [-.39, .39]) kit.box(room, [boxX + dx, tableAt.top + .17, boxZ], [.04, .3, .55], kit.material(crayon.red), true);
  kit.sign(room, "STAFF KIT", [boxX, tableAt.top + .2, boxZ + .285], .7, ["#ffffff", crayon.red]);
  // The summer kit Project: a big blue ring binder standing open-edged, its tabs the pieces it holds.
  const binderX = spotAt.project.x, binderZ = spotAt.project.z;
  kit.box(room, [binderX, tableAt.top + .03, binderZ], [.66, .06, .34], dark, true);
  kit.box(room, [binderX, tableAt.top + .3, binderZ - .1], [.6, .52, .06], kit.material(crayon.blue), true);
  kit.box(room, [binderX, tableAt.top + .3, binderZ + .1], [.6, .52, .06], kit.material(crayon.blue), true);
  kit.box(room, [binderX - .3, tableAt.top + .3, binderZ], [.05, .52, .26], kit.material("#2b5ea8"), true);
  kit.box(room, [binderX, tableAt.top + .3, binderZ], [.56, .48, .14], cream);
  kit.sign(room, "SUMMER KIT PROJECT", [binderX, tableAt.top + .32, binderZ + .135], .56, ["#ffffff", "#2b5ea8"]);
  // Back to Claude: a laptop at the table's right end.
  const lapX = spotAt.claude.x, lapZ = spotAt.claude.z;
  kit.box(room, [lapX, tableAt.top + .02, lapZ], [.5, .03, .36], kit.material("#5a5f66"), true);
  const lid = kit.box(room, [lapX, tableAt.top + .2, lapZ - .17], [.5, .34, .025], kit.material("#5a5f66"), true);
  lid.rotation.x = -.18;
  const lapScreen = new THREE.Mesh(new THREE.PlaneGeometry(.44, .28), new THREE.MeshStandardMaterial({ color: "#f4e4d4", emissive: "#d97757", emissiveIntensity: .25 }));
  lapScreen.position.set(lapX, tableAt.top + .2, lapZ - .155);
  lapScreen.rotation.x = -.18;
  scene.add(lapScreen);
  kit.sign(room, "BACK TO CLAUDE", [lapX, tableAt.top + .48, lapZ - .2], .75, ["#d97757", "#fff8e6"]);

  // ---- The catalog loader: a slot machine with a lamp and a screen ------------------------------------------------------
  const teal = kit.material(crayon.teal);
  kit.box(room, [loaderAt.x, .31 + .6, loaderAt.z], [.85, 1.2, .62], teal, true);
  kit.box(room, [loaderAt.x, 1.53, loaderAt.z + .1], [.5, .05, .12], dark, true);
  kit.box(room, [loaderAt.x, .62, loaderAt.z + .3], [.6, .16, .1], dark, true);
  kit.cylinder(room, [loaderAt.x + .32, 1.62, loaderAt.z - .1], .07, .2, dark);
  kit.sign(room, "CATALOG LOADER", [loaderAt.x, 1.02, loaderAt.z + .315], .8, ["#ffffff", "#226b67"]);
  const loaderLamp = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), glow("#5fe08a"));
  loaderLamp.position.set(loaderAt.x + .32, 1.8, loaderAt.z - .1);
  scene.add(loaderLamp);
  const catalog = board(scene, 1.5, 1.0, 900, [loaderAt.x, 2.35, loaderAt.z - .05]);
  kit.box(room, [loaderAt.x, 2.35, loaderAt.z - .09], [1.6, 1.1, .05], dark, true);
  kit.box(room, [loaderAt.x, 1.78, loaderAt.z - .1], [.06, .3, .06], dark);

  // ---- The readers: Quick stamps (its effort dial on the front), Deep reads under a lamp ----------------------------------
  kit.box(room, [quickAt.x, .31 + .35, quickAt.z], [.9, .7, .6], kit.material(crayon.blue), true);
  kit.box(room, [quickAt.x, 1.04, quickAt.z + .05], [.95, .06, .5], kit.material("#d9dde2"), true);
  kit.box(room, [quickAt.x, 1.45, quickAt.z - .22], [.14, .85, .14], kit.material(crayon.yellow), true);
  kit.box(room, [quickAt.x, 1.82, quickAt.z - .07], [.2, .1, .4], kit.material(crayon.yellow), true);
  const stamp = new THREE.Group();
  stamp.position.set(quickAt.x, 1.45, quickAt.z + .08);
  scene.add(stamp);
  const stampRod = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .3, 10), new THREE.MeshStandardMaterial({ color: "#9aa3ad" }));
  stampRod.position.y = .15;
  const stampHead = new THREE.Mesh(new THREE.BoxGeometry(.34, .1, .26), new THREE.MeshStandardMaterial({ color: crayon.red }));
  stamp.add(stampRod, stampHead);
  kit.sign(room, "QUICK", [quickAt.x - .17, .8, quickAt.z + .305], .45, ["#ffffff", crayon.blue]);
  // The effort dial: a white face with a red needle that sweeps up for an effort move.
  const dialAt = spotAt.dial;
  const dialFace = kit.cylinder(room, [dialAt.x, dialAt.y, quickAt.z + .3], .14, .03, kit.material("#fff8e6"));
  dialFace.rotation.x = Math.PI / 2;
  for (const [angle, color] of [[-1.1, "#4caf6a"], [0, "#f3c843"], [1.1, "#e4572e"]] as const) {
    const tick = kit.box(room, [dialAt.x + Math.sin(angle) * .1, dialAt.y + Math.cos(angle) * .1, quickAt.z + .32], [.025, .05, .01], kit.material(color));
    tick.rotation.z = -angle;
  }
  const needle = new THREE.Group();
  needle.position.set(dialAt.x, dialAt.y, quickAt.z + .33);
  const needleBar = new THREE.Mesh(new THREE.BoxGeometry(.018, .11, .012), new THREE.MeshStandardMaterial({ color: "#c43a1f" }));
  needleBar.position.y = .05;
  needle.add(needleBar);
  scene.add(needle);
  kit.sign(room, "EFFORT", [dialAt.x, dialAt.y - .2, quickAt.z + .305], .3, [crayon.blue, "#fff8e6"]);
  // Deep: a slanted reading desk with an open book and an arched lamp.
  const plum = kit.material(crayon.purple);
  kit.box(room, [deepAt.x, .31 + .32, deepAt.z], [.95, .64, .62], plum, true);
  const slope = kit.box(room, [deepAt.x, 1.02, deepAt.z + .03], [.9, .05, .55], kit.material("#7a4fa8"), true);
  slope.rotation.x = .28;
  kit.box(room, [deepAt.x - .15, 1.06, deepAt.z + .05], [.3, .02, .38], cream).rotation.x = .28;
  const page = new THREE.Mesh(new THREE.BoxGeometry(.3, .012, .38), new THREE.MeshStandardMaterial({ color: "#fbf4e2" }));
  const pageHinge = new THREE.Group();
  pageHinge.position.set(deepAt.x, 1.075, deepAt.z + .05);
  pageHinge.rotation.x = .28;
  const pagePivot = new THREE.Group();
  page.position.x = .15;
  pagePivot.add(page);
  pageHinge.add(pagePivot);
  scene.add(pageHinge);
  kit.box(room, [deepAt.x + .38, 1.4, deepAt.z - .22], [.06, .8, .06], kit.material(crayon.green), true);
  const arm = kit.box(room, [deepAt.x + .2, 1.83, deepAt.z - .08], [.06, .06, .5], kit.material(crayon.green), true);
  arm.rotation.y = .6;
  const shade = kit.box(room, [deepAt.x, 1.78, deepAt.z + .05], [.36, .14, .26], kit.material("#2e6b45"), true);
  shade.rotation.x = .2;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 10), glow("#ffd77a"));
  bulb.position.set(deepAt.x, 1.69, deepAt.z + .08);
  scene.add(bulb);
  const deepLight = new THREE.PointLight("#ffd77a", 0, 2.2, 2);
  deepLight.position.set(deepAt.x, 1.6, deepAt.z + .15);
  scene.add(deepLight);
  kit.sign(room, "DEEP", [deepAt.x, .78, deepAt.z + .315], .6, ["#ffffff", crayon.purple]);
  // Last month's trial, one board over both readers.
  const trialBoard = board(scene, 2.4, 1.05, 1400, [trialAt.x, trialAt.y, trialAt.z]);
  kit.box(room, [trialAt.x, trialAt.y, trialAt.z - .04], [2.52, 1.16, .05], dark, true);
  for (const dx of [-1.0, 1.0]) kit.box(room, [trialAt.x + dx, (trialAt.y - .58 + .31) / 2, trialAt.z - .04], [.06, trialAt.y - .58 - .31, .06], dark);

  // ---- Next week's screen: a new chat in the summer kit Project, and (at the launch's end) a parent waiting -------------
  kit.cylinder(room, [nextAt.x, .31 + .72, nextAt.z], .55, .05, kit.material("#e8dcc4"));
  kit.cylinder(room, [nextAt.x, .31 + .36, nextAt.z], .08, .72, kit.material(crayon.blue));
  kit.cylinder(room, [nextAt.x, .33, nextAt.z], .4, .04, kit.material(crayon.blue));
  kit.box(room, [nextAt.x, 1.12, nextAt.z - .12], [.06, .16, .06], dark);
  kit.box(room, [nextAt.x, .31 + .6, nextAt.z + .5], [.9, .16, .03], cream);
  kit.sign(room, "NEXT WEEK'S CHAT", [nextAt.x, .31 + .6, nextAt.z + .52], .85, [crayon.blue, "#fff8e6"]);
  const chatScreen = board(scene, 1.2, .72, 760, [spotAt.screen.x, spotAt.screen.y, spotAt.screen.z]);
  kit.box(room, [spotAt.screen.x, spotAt.screen.y, spotAt.screen.z - .04], [1.28, .8, .05], dark, true);
  const chatLamp = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 10), glow("#5fe08a"));
  chatLamp.position.set(spotAt.screen.x + .7, spotAt.screen.y + .32, spotAt.screen.z);
  scene.add(chatLamp);
  const visitors = new THREE.Group();
  scene.add(visitors);
  const facing = (x: number, z: number) => Math.atan2(nextAt.x - x, nextAt.z - z);
  const parent = makePerson(kit, visitors, ["#5f8f5b", "#c68e64", "#3a2a1c"], .95, 2);
  parent.person.position.set(nextAt.x - .45, .31, nextAt.z + 1.0);
  parent.person.rotation.y = facing(nextAt.x - .45, nextAt.z + 1.0);
  const child = makePerson(kit, visitors, [crayon.orange, "#c68e64", "#2a211c"], .62, 4);
  child.person.position.set(nextAt.x - .05, .31, nextAt.z + 1.2);
  child.person.rotation.y = facing(nextAt.x - .05, nextAt.z + 1.2);
  const teamMember = makePerson(kit, visitors, ["#4f7fa3", "#8a5a3c", "#2a211c"], .96, 3);
  teamMember.person.position.set(nextAt.x + .55, .31, nextAt.z + .95);
  teamMember.person.rotation.y = facing(nextAt.x + .55, nextAt.z + .95);
  visitors.traverse((part) => { part.castShadow = false; });
  visitors.visible = false;

  // ---- What changes: the pile, the cards in the containers, the binder's tabs, the token ---------------------------------
  const sheetColors = [crayon.yellow, crayon.blue, crayon.green, crayon.orange, crayon.purple, "#f6ecd6"];
  const pile = Array.from({ length: 8 }, (_, index) => {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(.42, .03, .3), new THREE.MeshStandardMaterial({ color: sheetColors[index % sheetColors.length] }));
    sheet.position.set(spotAt.pile.x + (index % 3 - 1) * .02, tableAt.top + .02 + index * .032, spotAt.pile.z);
    sheet.rotation.y = (index % 4 - 1.5) * .12;
    scene.add(sheet);
    return sheet;
  });
  const cardTone = { ok: [crayon.green, crayon.blue, crayon.yellow, crayon.orange], unvoted: [crayon.red], unusable: ["#9aa0a6"] } as const;
  const kitCards = Array.from({ length: 8 }, (_, index) => {
    const card = new THREE.Mesh(new THREE.BoxGeometry(.07, .42, .4), new THREE.MeshStandardMaterial({ color: crayon.green }));
    card.position.set(boxX - .32 + index * .09, tableAt.top + .24, boxZ);
    scene.add(card);
    const flag = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .32, 6), new THREE.MeshStandardMaterial({ color: "#5a4a3a" }));
    pole.position.y = .16;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(.16, .1, .01), new THREE.MeshStandardMaterial({ color: crayon.red, emissive: crayon.red, emissiveIntensity: .5 }));
    cloth.position.set(.08, .27, 0);
    flag.add(pole, cloth);
    flag.position.set(card.position.x, tableAt.top + .42, boxZ + .05);
    scene.add(flag);
    return { card, flag };
  });
  const ideaCards = Array.from({ length: 8 }, (_, index) => {
    const note = new THREE.Mesh(new THREE.BoxGeometry(.18, .012, .18), new THREE.MeshStandardMaterial({ color: index % 2 ? "#fff07a" : "#ffd36e" }));
    note.position.set(spotAt.tray.x - .2 + (index % 4) * .13, tableAt.top + .07 + Math.floor(index / 4) * .014, spotAt.tray.z - .1 + Math.floor(index / 4) * .17);
    note.rotation.y = (index % 3 - 1) * .2;
    scene.add(note);
    return note;
  });
  // The binder's tabs: green for confirmed dates, red for anything unconfirmed, purple for a prompt in its instructions.
  const projectTabs = Array.from({ length: 6 }, (_, index) => {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(.08, .1, .1), new THREE.MeshStandardMaterial({ color: "#f6ecd6" }));
    tab.position.set(binderX - .22 + index * .09, tableAt.top + .6, binderZ);
    scene.add(tab);
    return tab;
  });
  const token = new THREE.Mesh(new THREE.BoxGeometry(.3, .05, .22), new THREE.MeshStandardMaterial({ color: tones.ok, emissive: tones.ok, emissiveIntensity: .7 }));
  token.visible = false;
  scene.add(token);

  // ---- Drawing the boards -------------------------------------------------------------------------------------------------
  const font = (size: number, weight = "bold") => `${weight} ${size}px "Comic Sans MS", "Chalkboard SE", Inter, Arial, sans-serif`;
  function drawCatalog(state: KitScene | null) {
    const { g, canvas, texture } = catalog;
    g.fillStyle = "#fff8e6"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#226b67"; g.fillRect(0, 0, canvas.width, 110);
    g.fillStyle = "#ffffff"; g.font = font(60); g.fillText("CATALOG", 30, 78);
    const table = state?.table;
    const rows = table?.catalog ?? [];
    if (!rows.length) { g.fillStyle = "#8a7a66"; g.font = font(44, "normal"); g.fillText(table?.rejected ? "Nothing loaded" : "Waiting for a list", 40, 210); }
    rows.slice(0, 4).forEach((row, index) => {
      const y = 130 + index * 92;
      g.fillStyle = row.voted ? "#e3f2e3" : "#f9d6cc"; g.fillRect(24, y, canvas.width - 48, 80);
      g.fillStyle = row.voted ? "#2f7a3e" : "#c43a1f"; g.font = font(48);
      g.fillText(`${row.voted ? "✓" : "✕"} ${row.id}`, 40, y + 56);
      g.fillStyle = ink; g.font = font(40, "normal");
      g.fillText(row.voted ? row.name : `${row.name} · NOT VOTED`, 250, y + 56);
    });
    if (table?.rejected) {
      g.fillStyle = "#c43a1f"; g.fillRect(24, canvas.height - 96, canvas.width - 48, 76);
      g.fillStyle = "#ffffff"; g.font = font(44);
      g.fillText(`REJECTED ×${table.rejected}: not a JSON list`, 44, canvas.height - 42);
    }
    texture.needsUpdate = true;
  }
  const trialRows = [["routine", "Ticked boxes", trial.routine], ["notes", "Own words", trial.notes], ["conflicts", "Records that disagree", trial.conflicts]] as const;
  const trialCols = [["quick", "QUICK", crayon.blue], ["effort", "QUICK + EFFORT", crayon.teal], ["deep", "DEEP", crayon.purple]] as const;
  /** The batch in front of you (or just read): its own spot check, big enough to read at the readers' zoom, with today's
   *  run boxed in its reader's cell. With no batch about, last month's trial, today's run marked in its cell. */
  function drawTrial(row: string | null, run: Readout | null, check: BoardCheck | null) {
    if (check) { drawCheck(check, run && run.check?.label === check.label ? run : null); return; }
    const { g, canvas, texture } = trialBoard;
    const w = canvas.width, h = canvas.height;
    g.fillStyle = "#fff8e6"; g.fillRect(0, 0, w, h);
    g.fillStyle = ink; g.fillRect(0, 0, w, 74);
    g.fillStyle = "#ffffff"; g.font = font(46); g.fillText("LAST MONTH'S TRIAL", 24, 54);
    g.font = font(30, "normal"); g.textAlign = "right"; g.fillText("right of each batch · seconds", w - 24, 50); g.textAlign = "left";
    const left = 430, col = (w - left - 20) / 3, top = 84, head = 62, rowH = 112;
    trialCols.forEach(([, name, color], at) => {
      g.fillStyle = color; g.fillRect(left + at * col + 6, top, col - 12, head - 8);
      g.fillStyle = "#ffffff"; g.font = font(34); g.textAlign = "center"; g.fillText(name, left + at * col + col / 2, top + 42); g.textAlign = "left";
    });
    trialRows.forEach(([id, name, data], index) => {
      const y = top + head + index * rowH;
      const lit = row === id;
      g.fillStyle = lit ? "#fde48a" : index % 2 ? "#f6ecd6" : "#fff8e6"; g.fillRect(12, y, w - 24, rowH - 8);
      g.fillStyle = ink; g.font = font(38); g.fillText(name, 26, y + 46);
      g.font = font(28, "normal"); g.fillStyle = "#6a5a46"; g.fillText(`needed ${data.minimum} of ${data.per}`, 26, y + 86);
      trialCols.forEach(([reader], at) => {
        const cell = data[reader];
        const met = cell.right >= data.minimum;
        g.fillStyle = met ? "#2f7a3e" : "#c43a1f"; g.font = font(46); g.textAlign = "center";
        g.fillText(`${cell.right}/${data.per}`, left + at * col + col / 2 - 50, y + 64);
        g.fillStyle = "#6a5a46"; g.font = font(32, "normal"); g.fillText(`${cell.seconds} s`, left + at * col + col / 2 + 90, y + 62);
        g.textAlign = "left";
      });
    });
    texture.needsUpdate = true;
  }
  /** One batch's spot check: three big scores against the minimum. */
  function drawCheck(check: BoardCheck, run: Readout | null) {
    const { g, canvas, texture } = trialBoard;
    const w = canvas.width, h = canvas.height;
    g.fillStyle = "#fff8e6"; g.fillRect(0, 0, w, h);
    g.fillStyle = ink; g.fillRect(0, 0, w, 74);
    g.fillStyle = "#ffffff"; g.font = font(44);
    const title = `SPOT CHECK · ${check.per} of ${check.label}`;
    g.fillText(title.length > 52 ? `${title.slice(0, 50)}…` : title, 24, 53);
    const col = (w - 40) / 3, top = 90, head = 64, cell = 210;
    trialCols.forEach(([reader, name, color], at) => {
      const x = 20 + at * col;
      g.fillStyle = color; g.fillRect(x + 6, top, col - 12, head - 8);
      g.fillStyle = "#ffffff"; g.font = font(36); g.textAlign = "center"; g.fillText(name, x + col / 2, top + 43);
      const right = check[reader];
      g.fillStyle = right >= check.minimum ? "#2f7a3e" : "#c43a1f"; g.font = font(120);
      g.fillText(`${right}`, x + col / 2 - 40, top + head + 140);
      g.fillStyle = "#6a5a46"; g.font = font(48, "normal"); g.fillText(`/${check.per}`, x + col / 2 + 70, top + head + 140);
      g.textAlign = "left";
      if (run && run.reader === reader) {
        g.strokeStyle = run.tone === "ok" ? "#2f7a3e" : run.tone === "slow" ? "#c46a12" : "#c43a1f"; g.lineWidth = 12;
        g.strokeRect(x + 10, top + head, col - 20, cell - 10);
      }
    });
    const foot = top + head + cell;
    if (run) {
      g.fillStyle = run.tone === "ok" ? "#2f7a3e" : run.tone === "slow" ? "#c46a12" : "#c43a1f"; g.fillRect(12, foot, w - 24, h - foot - 10);
      g.fillStyle = "#ffffff"; g.font = font(44); g.textAlign = "center";
      g.fillText(`TODAY · ${readerLabel[run.reader].toUpperCase()}: ${verdictOf(run)}`, w / 2, foot + (h - foot) / 2 + 14);
    } else {
      g.fillStyle = "#fde48a"; g.fillRect(12, foot, w - 24, h - foot - 10);
      g.fillStyle = ink; g.font = font(50); g.textAlign = "center";
      g.fillText(`NEEDED ${check.minimum} OF ${check.per}`, w / 2, foot + (h - foot) / 2 + 16);
    }
    g.textAlign = "left";
    texture.needsUpdate = true;
  }
  function drawChat(state: KitScene | null) {
    const { g, canvas, texture } = chatScreen;
    g.fillStyle = "#fbfaf7"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#d97757"; g.fillRect(0, 0, canvas.width, 70);
    g.fillStyle = "#ffffff"; g.font = font(36); g.fillText("New chat · Summer kit Project", 24, 50);
    const chat = state?.chat;
    if (!chat) { g.fillStyle = "#8a7a66"; g.font = font(34, "normal"); g.fillText("Next week's team starts here", 30, 230); texture.needsUpdate = true; return; }
    g.fillStyle = "#e6eef8"; g.fillRect(canvas.width - 520, 92, 496, 70);
    g.fillStyle = ink; g.font = font(32, "normal"); g.fillText("Which events are confirmed?", canvas.width - 504, 138);
    const color = chat.tone === "ok" ? "#2f7a3e" : chat.tone === "wrong" ? "#c43a1f" : "#c46a12";
    g.fillStyle = chat.tone === "ok" ? "#e3f2e3" : chat.tone === "wrong" ? "#f9d6cc" : "#fbe6c8";
    g.fillRect(24, 186, canvas.width - 48, canvas.height - 210);
    g.fillStyle = color; g.font = font(34);
    let line = "", y = 236;
    for (const word of chat.answer.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width > canvas.width - 90) { g.fillText(line, 44, y); line = word; y += 44; }
      else line = next;
    }
    if (line) g.fillText(line, 44, y);
    texture.needsUpdate = true;
  }

  // ---- The people at the table ----------------------------------------------------------------------------------------
  // residents[] follows the mission's interviews: Reese (index 0) works the loader and the readers; Maya (index 1) the
  // table (the box, the tray, the binder and the laptop).
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  const front = (x: number) => v(x, 1.6);
  const flat = (spot: Spot) => v(spotAt[spot].x, spotAt[spot].z);
  const mayaPost: Stop = { at: v(0, -1.15), face: flat("pile"), activity: "work", seconds: [8, 12] };
  const mayaRound: Stop[] = [
    mayaPost,
    { at: v(-1.2, -1.15), face: flat("tray"), activity: "work", seconds: [5, 8] },
    { at: v(.7, -1.15), face: flat("project"), activity: "stand", seconds: [4, 6] },
  ];
  const reesePost: Stop = { at: v(2.55, -1.6), face: flat("loader"), activity: "work", seconds: [8, 12] };
  const reeseRound: Stop[] = [
    reesePost,
    { at: v(4.6, -1.95), face: v(trialAt.x, trialAt.z), activity: "stand", seconds: [5, 7] },
    { at: v(1.75, -1.15), face: flat("claude"), activity: "type", seconds: [4, 6] },
  ];
  const reese = residents[0] ? new Routine(residents[0], reeseRound, 0, 17) : null;
  const maya = residents[1] ? new Routine(residents[1], mayaRound, 0, 23) : null;
  type Who = "maya" | "reese";
  type Clip = "Interact" | "PickUp_Table" | "Idle_Talking_Loop";
  type Beat = { stop: Stop; clip: Clip; seconds: number; started: number | null };
  const beats: Record<Who, Beat | null> = { maya: null, reese: null };
  /** Who works each place, where they stand to do it, and how. */
  const standFor = (route: Route): { who: Who; stop: Stop; clip: Clip } => {
    const stop = (x: number, z: number, spot: Spot): Stop => ({ at: v(x, z), face: flat(spot), activity: "stand", seconds: [3, 4] });
    switch (route) {
      case "kit": return { who: "maya", stop: stop(-.3, -1.15, "box"), clip: "PickUp_Table" };
      case "ideas": return { who: "maya", stop: stop(-1.3, -1.15, "tray"), clip: "PickUp_Table" };
      case "handoff": return { who: "maya", stop: stop(.75, -1.15, "project"), clip: "Interact" };
      case "redo": return { who: "maya", stop: stop(1.45, -1.15, "claude"), clip: "Interact" };
      case "catalog": return { who: "reese", stop: stop(2.6, -1.6, "loader"), clip: "Interact" };
      case "quick": return { who: "reese", stop: stop(3.95, -1.95, "quick"), clip: "Interact" };
      case "effort": return { who: "reese", stop: stop(4.3, -1.9, "dial"), clip: "Interact" };
      case "deep": return { who: "reese", stop: stop(5.3, -1.9, "deep"), clip: "Interact" };
    }
  };
  /** Where each of them speaks from about the piece in front of you: their corner, turned to the room. */
  const speakAt = (who: Who): Stop => {
    if (who === "maya") return { ...mayaPost, face: front(0) };
    const look = state?.look;
    const at = look === "catalog" ? v(2.6, -1.6) : look === "readers" ? v(4.6, -1.95) : v(1.95, -1.15);
    return { at, face: front(at.x), activity: "talk", seconds: [4, 6] };
  };
  const endAt: Record<Who, Stop> = {
    maya: { at: v(-1.95, -1.2), face: flat("screen"), activity: "stand", seconds: [6, 8] },
    reese: { at: v(-1.45, -.95), face: flat("screen"), activity: "stand", seconds: [6, 8] },
  };
  function cue(who: Who, stop: Stop, clip: Clip, seconds: number) {
    beats[who] = { stop, clip, seconds, started: null };
    (who === "maya" ? maya : reese)?.send(stop);
  }
  let clock = 0;
  let last = 0;
  function tickPerson(who: Who, day: Routine | null, delta: number, time: number) {
    if (!day) return;
    const beat = beats[who];
    if (beat) {
      if (day.settled && beat.started === null) beat.started = clock;
      if (beat.started !== null && clock > beat.started + beat.seconds) { beats[who] = null; day.release(clock); }
      day.update(delta, time, clock, beat.started !== null ? (actor) => { actor.walk(0, 0); actor.act(beat.clip); } : undefined);
      return;
    }
    if (state?.end) { day.send(endAt[who]); day.update(delta, time, clock, day.settled ? "stand" : undefined); return; }
    const speaking = state?.speaker === who;
    if (speaking) day.send(speakAt(who));
    else day.release(clock);
    day.update(delta, time, clock, speaking && day.settled ? "talk" : undefined);
  }

  // ---- Applying a scene ---------------------------------------------------------------------------------------------------
  let state: KitScene | null = null;
  const drawn = { catalog: "", trial: "", chat: "" };
  let tokenId = -1;
  const path: THREE.Vector3[] = [];
  let stops: Spot[] = [];
  let leg = 0, along = 0, speed = 5, restUntil = 0;
  let loaderFlash = 0, quickBusy = 0, deepBusy = 0, claudeBusy = 0, needleAngle = -1.1;
  const still = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  function arrive(spot: Spot) {
    const now = performance.now();
    if (spot === "loader") loaderFlash = now + 1200;
    if (spot === "quick") quickBusy = now + 700;
    if (spot === "dial") quickBusy = now + 1400;
    if (spot === "deep") deepBusy = now + 1400;
    if (spot === "claude") claudeBusy = now + 900;
  }

  function apply(next: KitScene | null) {
    state = next;
    const table = next?.table;
    const catalogKey = table ? JSON.stringify([table.catalog, table.rejected]) : "none";
    if (catalogKey !== drawn.catalog) { drawn.catalog = catalogKey; drawCatalog(next); }
    const check = next?.check ?? table?.run?.check ?? null;
    const trialKey = JSON.stringify([next?.row ?? null, table?.run ?? null, check]);
    if (trialKey !== drawn.trial) { drawn.trial = trialKey; drawTrial(next?.row ?? null, table?.run ?? null, check); }
    const chatKey = JSON.stringify(next?.chat ?? null);
    if (chatKey !== drawn.chat) { drawn.chat = chatKey; drawChat(next); }
    pile.forEach((sheet, index) => { sheet.visible = index < Math.min(pile.length, next?.pile ?? 0); });
    const shown = (table?.kit ?? []).slice(-kitCards.length);
    kitCards.forEach(({ card, flag }, index) => {
      const entry = shown[index];
      card.visible = !!entry;
      flag.visible = entry?.tone === "unvoted";
      if (entry) (card.material as THREE.MeshStandardMaterial).color.set(cardTone[entry.tone][index % cardTone[entry.tone].length]);
    });
    ideaCards.forEach((note, index) => { note.visible = index < (table?.ideas ?? 0); });
    const held = (table?.project ?? []).slice(-projectTabs.length);
    projectTabs.forEach((tab, index) => {
      const piece = held[index];
      tab.visible = !!piece;
      if (!piece) return;
      const stale = piece.kind === "idea" || piece.kind === "unvoted-ids" || (piece.kind === "chat-handoff" && piece.format !== "One line");
      (tab.material as THREE.MeshStandardMaterial).color.set(piece.kind === "dated-note" ? crayon.green : piece.kind === "weekly-prompt" ? crayon.purple : stale ? crayon.red : "#b9b2a6");
      tab.scale.y = piece.kind === "chat-handoff" && piece.format !== "One line" ? 2.2 : 1;
    });
    (loaderLamp.material as THREE.MeshStandardMaterial).emissive.set(table?.lamp === "red" ? "#ff3b24" : "#5fe08a");
    const chat = next?.chat ?? null;
    visitors.visible = !!next?.end;
    (chatLamp.material as THREE.MeshStandardMaterial).emissive.set(chat?.tone === "ok" ? "#5fe08a" : chat?.tone === "wrong" ? "#ff3b24" : "#ffb020");
    (chatLamp.material as THREE.MeshStandardMaterial).emissiveIntensity = chat ? 1.8 : 0;

    if (next?.token && next.token.id !== tokenId) {
      tokenId = next.token.id;
      stops = [...next.token.path];
      path.length = 0;
      for (const stop of stops) path.push(spotAt[stop]);
      leg = 0; along = 0; restUntil = 0;
      const length = path.slice(1).reduce((sum, point, index) => sum + point.distanceTo(path[index]), 0);
      speed = Math.max(3, length / .6);
      const color = tones[next.token.tone];
      const material = token.material as THREE.MeshStandardMaterial;
      material.color.set(color); material.emissive.set(color);
      if (still || path.length < 2) {
        token.position.copy(path.at(-1) ?? spotAt.pile);
        token.visible = true;
        leg = path.length - 1;
        stops.slice(1).forEach(arrive);
      } else {
        token.position.copy(path[0]);
        token.visible = true;
      }
      // Whoever works that place goes to work it.
      const { who, stop, clip } = standFor(next.token.route);
      cue(who, stop, clip, 2.4);
    }
    if (!next?.token) { token.visible = false; tokenId = -1; }
    if (!next) { beats.maya = null; beats.reese = null; }
  }
  apply(null);

  const point = (look: Look) => look in lookAt ? lookAt[look as keyof typeof lookAt] : spotAt[look as Spot];
  // Above a centred box the strip is about a third of the screen: frame a little wider there, so a whole corner fits.
  // The readers' corner is tall (machines and the trial board over them), so it widens most.
  const zoomFor = (look: Look | null | undefined, raised = false) => {
    const readers = look === "readers" || look === "quick" || look === "dial" || look === "deep";
    return (readers ? 1.75 : look === "end" || look === "screen" ? 1.35 : look === "room" ? 1.15 : 1.6) * (!raised ? 1 : readers ? .72 : .82);
  };
  /** With the box centred over the screen's lower half, the follow camera (which centres its focus on the canvas) can put
   *  the thing being talked about behind the box. Move the target down the screen until the focus sits in the middle of
   *  the strip between the top controls and the box. The offset is the renderer's own (renderer.ts frameReaction) for its
   *  desktop camera (angle .78, pitch .695, a mission's 16.85-unit minimum height and 19.5-unit minimum width), measured
   *  against the canvas and the box as they are now. Phones frame the strip above their sheet themselves. */
  const raise = (at: THREE.Vector3, zoom: number, right = 0) => {
    if (typeof document === "undefined" || window.innerWidth <= 700) return at;
    const canvas = document.querySelector(".world-canvas")?.getBoundingClientRect();
    const box = document.querySelector('[data-shift-panel][data-dock="talk"]')?.getBoundingClientRect();
    if (!canvas || !box || canvas.height <= 0 || box.height <= 0) return at;
    const pixels = canvas.top + canvas.height / 2 - (72 + box.top) / 2;
    if (pixels <= 0) return at;
    const span = Math.max(16.85, 19.5 / (canvas.width / canvas.height));
    const lift = pixels * span / canvas.height / zoom;
    // `right` (pixels) moves what's framed to the right: the trial board's title clears the place name at the top centre.
    const aside = right * span / canvas.height / zoom;
    const angle = .78, pitch = .695;
    at.x += Math.sin(angle) * Math.sin(pitch) * lift - Math.cos(angle) * aside;
    at.y -= Math.cos(pitch) * lift;
    at.z += Math.cos(angle) * Math.sin(pitch) * lift + Math.sin(angle) * aside;
    return at;
  };
  return {
    set(reaction: RoomReaction | null) {
      apply((reaction?.kit as KitScene | undefined) ?? null);
    },
    // The camera follows the question in front of you, then where the piece landed; at the launch's end, the screen.
    focus: () => {
      if (!state?.look) return null;
      const at = point(state.look).clone();
      return state.raised ? raise(at, zoomFor(state.look, true), state.look === "readers" ? 150 : 0) : at;
    },
    get zoom() {
      return zoomFor(state?.look, !!state?.raised);
    },
    drivesResidents: residents.length > 0,
    // Reese and Maya never leave the room; the parent and next week's team are the room's own figures.
    staging: () => null,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      const now = performance.now();
      if (token.visible && path.length) {
        if (leg < path.length - 1) {
          const from = path[leg], to = path[leg + 1];
          along += delta * speed / Math.max(.01, from.distanceTo(to));
          const t = Math.min(1, along);
          token.position.lerpVectors(from, to, t);
          token.position.y += Math.sin(t * Math.PI) * .35;
          token.rotation.y = t * Math.PI;
          if (along >= 1) { leg += 1; along = 0; arrive(stops[leg]); if (leg >= path.length - 1) restUntil = now + 900; }
        } else if (!restUntil) restUntil = now + 900;
        else if (now > restUntil) token.visible = false;
      }
      // Quick stamps while busy (longer with its dial up); Deep's lamp glows and its page turns slowly.
      const stamping = now < quickBusy && !still;
      stamp.position.y = 1.45 - (stamping ? Math.abs(Math.sin(time * 22)) * .3 : 0);
      const reading = now < deepBusy;
      (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = reading ? 2.2 : .35;
      deepLight.intensity = reading ? 2.4 : 0;
      pagePivot.rotation.z = reading && !still ? -Math.PI * ((1 - (deepBusy - now) / 1400) % 1) : 0;
      // The dial's needle sweeps up for a batch read with more effort and rests low otherwise.
      const wanted = state?.table.run?.reader === "effort" ? 1.1 : -1.1;
      needleAngle += (wanted - needleAngle) * (still ? 1 : Math.min(1, delta * 3));
      needle.rotation.z = -needleAngle;
      const loaderMaterial = loaderLamp.material as THREE.MeshStandardMaterial;
      loaderMaterial.emissiveIntensity = !state?.table.lamp ? 0 : now < loaderFlash ? 2.4 + Math.sin(time * 16) : 1.1;
      (lapScreen.material as THREE.MeshStandardMaterial).emissiveIntensity = now < claudeBusy ? .9 + Math.sin(time * 10) * .3 : .25;
      for (const { flag } of kitCards) if (flag.visible) flag.rotation.y = Math.sin(time * 3) * .25;
      if (state?.chat?.tone === "wrong") (chatLamp.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 + Math.sin(time * 9) * .8;
      tickPerson("maya", maya, delta, time);
      tickPerson("reese", reese, delta, time);
    },
  };
}
