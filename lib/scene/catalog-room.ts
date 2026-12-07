// Olive Street Central Library's archive search engineering room as scissors and a card catalog
// (components/catalog-desk.tsx drives it through RoomReaction.catalog). In front stands the cutting table: a green
// self-healing mat with steel rulers and orange-handled scissors, where manuals are cut into cards (sections with an
// orange header tab, bare strips, or one whole block), with a spike for query slips and an answer tray. Beside it is the
// retired bin. At the back, in front of the middle stacks, is the card-catalog cabinet: a LEXICAL bank and a SEMANTIC
// bank of drawers that slide open as slips reach them; a retired revision left live sticks out of a drawer with a red
// tab. On the right a stopwatch board shows each stage (find, rerank, pack) against the 160 ms line, or one grey
// total with question marks when nothing ties the stages together; a flagged hard question's rerank is drawn in the
// "allowed" colour, tagged as one of the few slow searches a p95 leaves room for. The board's corner shows the day's p95
// on research day and, over the handful of searches on the table or a normal morning, the routine searches over the line. Wrong answers come back as red cards with their
// label held over the tray: Q-381 for Q-318, M-027 R1, NO REVISION, NOTHING FOUND. A slip with a code and a question
// together opens both banks, and when both searches answer it a card comes back from each.
// The panel docks on the left, so everything sits in the middle and right of the room, clear of the archive's shelves
// (back wall), its reading desk (3.35, 0.2) and the reading room's card cabinet (left wall).
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import { makePerson } from "./actors";
import { dressedFromPortrait } from "./portrait-looks";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Stop } from "./routine";
import type { RoomReaction } from "./room-reactions";
import type { Fate, Group, Spot, Watch } from "../missions/archive-index";

/** What the catalog desk sends the room under RoomReaction.catalog. */
export type CatalogScene = {
  /** The last thing cut on the mat. */
  mat: "sections" | "strips" | "whole" | null;
  /** The thing just handled; a new id plays it. `pair`: a slip with a code and a question that both searches answered,
   *  so a card comes back from each bank. */
  latest: { id: number; group: Group; spot: Spot; fate: Fate; label: string; pair?: boolean } | null;
  /** Cards in the retired bin. */
  binned: number;
  /** A retired revision is still live in the drawers. */
  stale: boolean;
  /** Which banks answer queries (the plan's drawers; both by hand). */
  banks: "lexical" | "semantic" | "both";
  /** The stopwatch on the latest query or reading; today's p95 (research day only: over fewer than 20 searches a p95 is
   *  just the slowest one), or else the routine searches over the line so far. */
  watch: Watch | null;
  p95: number | null;
  slowRoutine?: number | null;
  limit: number;
  /** The latest answers in the tray, oldest first (at most eight). */
  tray: readonly ("right" | "slow" | "wrong")[];
  /** The thing in front of you now and who brought it: a researcher walks a slip or a reading up to the table;
   *  manuals and notices are Nolan's own (`group` "table"). Null between things and outside the day by hand. */
  current?: { id: string; name: string; group: Group } | null;
  /** The part of the room a plan page is about, so the camera turns to it while nothing is moving. */
  view?: "table" | "cabinet" | "bin" | "board" | null;
};

const table = { x: -.35, z: 2.3, width: 2.8, depth: 1.25, top: .95 };
const cabinet = { x: -.25, z: -2.6, width: 3.3, height: 1.6, depth: .6 };
const bin = { x: 1.75, z: 2.95 };
const board = { x: 5.55, y: 2.35, z: -2.3, width: 2.7, height: 1.65 };
const spikeAt = new THREE.Vector3(table.x + 1.0, table.top + .2, table.z - .38);
const trayAt = new THREE.Vector3(table.x + .95, table.top + .06, table.z + .3);
const binAt = new THREE.Vector3(bin.x, .7, bin.z);
const boardAt = new THREE.Vector3(board.x, board.y, board.z + .1);
/**
 * The room's places you can take things to, as points just above each (for markers pinned to the room): the cutting
 * table's mat, the retired bin, the top of the card cabinet and the stopwatch board.
 */
export const catalogPlaces = {
  table: [table.x, table.top + .35, table.z] as const,
  bin: [bin.x, 1.05, bin.z] as const,
  cabinet: [cabinet.x, cabinet.height + .35, cabinet.z] as const,
  board: [board.x, board.y + board.height / 2 + .2, board.z] as const,
};
const colors = { right: "#3aa86b", slow: "#e0a020", wrong: "#d8402b", paper: "#f4ecd8", tab: "#f07c1f", steel: "#c9ced3", mat: "#2f7d5b" };
const rows = 4, columns = 3;

function matTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 460;
  const g = canvas.getContext("2d")!;
  g.fillStyle = colors.mat;
  g.fillRect(0, 0, canvas.width, canvas.height);
  for (let x = 0; x <= canvas.width; x += 32) {
    g.strokeStyle = x % 160 === 0 ? "#7cc4a0" : "#4f9a78";
    g.lineWidth = x % 160 === 0 ? 3 : 1.5;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, canvas.height); g.stroke();
  }
  for (let y = 0; y <= canvas.height; y += 32) {
    g.strokeStyle = y % 160 === 0 ? "#7cc4a0" : "#4f9a78";
    g.lineWidth = y % 160 === 0 ? 3 : 1.5;
    g.beginPath(); g.moveTo(0, y); g.lineTo(canvas.width, y); g.stroke();
  }
  g.strokeStyle = "#a7dcc0"; g.lineWidth = 2;
  for (const angle of [Math.PI / 4, -Math.PI / 4]) {
    g.beginPath(); g.moveTo(512 - Math.cos(angle) * 300, 230 - Math.sin(angle) * 300); g.lineTo(512 + Math.cos(angle) * 300, 230 + Math.sin(angle) * 300); g.stroke();
  }
  g.fillStyle = "#cdeedd"; g.font = "bold 26px Inter, Arial, sans-serif";
  for (let x = 160, n = 5; x < canvas.width; x += 160, n += 5) g.fillText(String(n), x + 4, 28);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function buildCatalogRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const steel = kit.material(colors.steel);
  const darkSteel = kit.material("#5d666d");
  const oak = kit.material("#8a6440");
  const darkOak = kit.material("#5b3f27");
  const brass = kit.material("#c39a4f");
  const paper = new THREE.MeshStandardMaterial({ color: colors.paper, roughness: .9 });
  const tab = new THREE.MeshStandardMaterial({ color: colors.tab, roughness: .7 });

  // ---- The cutting table: steel legs, a green self-healing mat, steel rulers, orange scissors. ----
  for (const dx of [-table.width / 2 + .12, table.width / 2 - .12]) for (const dz of [-table.depth / 2 + .12, table.depth / 2 - .12]) {
    kit.box(room, [table.x + dx, table.top / 2, table.z + dz], [.09, table.top, .09], darkSteel, true);
  }
  kit.box(room, [table.x, .32, table.z], [table.width - .3, .05, table.depth - .3], darkSteel);
  kit.box(room, [table.x, table.top - .03, table.z], [table.width, .06, table.depth], kit.material("#3b4146"), true);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(table.width - .1, table.depth - .1), new THREE.MeshStandardMaterial({ map: matTexture(), roughness: .85 }));
  mat.rotation.x = -Math.PI / 2;
  mat.position.set(table.x, table.top + .002, table.z);
  mat.receiveShadow = true;
  scene.add(mat);
  // Steel rulers along the front and left edges, with ticks.
  kit.box(room, [table.x, table.top + .012, table.z + table.depth / 2 - .06], [table.width - .1, .018, .1], steel, true);
  kit.box(room, [table.x - table.width / 2 + .06, table.top + .012, table.z], [.1, .018, table.depth - .1], steel, true);
  for (let tick = 0; tick < 26; tick += 1) {
    kit.box(room, [table.x - table.width / 2 + .15 + tick * .1, table.top + .023, table.z + table.depth / 2 - .08], [.012, .004, tick % 5 ? .04 : .07], darkSteel);
  }
  kit.sign(room, "CUTTING TABLE", [table.x, .62, table.z + table.depth / 2 + .02], 1.5, ["#2f7d5b", "#f4ecd8"]);
  // The query spike and the answer tray.
  kit.cylinder(room, [spikeAt.x, table.top + .02, spikeAt.z], .09, .03, darkSteel);
  kit.cylinder(room, [spikeAt.x, table.top + .16, spikeAt.z], .012, .28, steel, true);
  kit.box(room, [trayAt.x, table.top + .02, trayAt.z], [.62, .03, .42], darkOak, true);
  for (const dx of [-.31, .31]) kit.box(room, [trayAt.x + dx, table.top + .05, trayAt.z], [.02, .06, .42], darkOak);
  kit.box(room, [trayAt.x, table.top + .05, trayAt.z + .2], [.62, .06, .02], darkOak);
  kit.sign(room, "ANSWERS", [trayAt.x, table.top + .2, trayAt.z - .24], .5, ["#5b3f27", "#f4ecd8"]);

  // Scissors: orange handle rings and steel blades that snip when something is cut.
  const scissors = new THREE.Group();
  scissors.position.set(table.x + .25, table.top + .025, table.z + .3);
  scissors.rotation.y = .5;
  const orange = new THREE.MeshStandardMaterial({ color: colors.tab, roughness: .45 });
  const blades = [0, 1].map((side) => {
    const half = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.07, .022, 8, 18), orange);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(-.16, 0, side ? .06 : -.06);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(.36, .012, .035), new THREE.MeshStandardMaterial({ color: "#dfe4e8", metalness: .6, roughness: .3 }));
    blade.position.set(.1, .008 * side, 0);
    half.add(ring, blade);
    scissors.add(half);
    return half;
  });
  scene.add(scissors);

  // What lies on the mat: an uncut manual, section cards with orange tabs, bare strips, or one whole block.
  const manual = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(.62, .13, .44), paper);
  block.position.set(table.x - .75, table.top + .07, table.z - .05);
  const blockFlag = new THREE.Mesh(new THREE.BoxGeometry(.64, .02, .46), new THREE.MeshStandardMaterial({ color: colors.wrong, emissive: colors.wrong, emissiveIntensity: .6 }));
  blockFlag.position.set(table.x - .75, table.top + .145, table.z - .05);
  manual.add(block, blockFlag);
  scene.add(manual);
  const sections = [0, 1, 2].map((index) => {
    const card = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(.34, .012, .26), paper);
    const header = new THREE.Mesh(new THREE.BoxGeometry(.34, .016, .06), tab);
    header.position.set(0, .002, -.11);
    card.add(body, header);
    card.position.set(table.x - 1.0 + index * .4, table.top + .012, table.z - .05 + (index % 2) * .04);
    card.rotation.y = (index - 1) * .06;
    scene.add(card);
    return card;
  });
  const strips = [0, 1, 2, 3, 4].map((index) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(.11, .01, .42), paper);
    strip.position.set(table.x - 1.05 + index * .16, table.top + .01, table.z - .05 + (index % 2) * .05);
    strip.rotation.y = (index - 2) * .09;
    scene.add(strip);
    return strip;
  });

  // ---- The retired bin. ----
  for (const [dx, dz, w, d] of [[0, .3, .9, .05], [0, -.3, .9, .05], [-.43, 0, .05, .6], [.43, 0, .05, .6]] as const) {
    kit.box(room, [bin.x + dx, .55, bin.z + dz], [w, .5, d], darkOak, true);
  }
  kit.box(room, [bin.x, .32, bin.z], [.9, .04, .6], darkOak);
  kit.sign(room, "RETIRED", [bin.x, .62, bin.z + .33], .8, ["#5b3f27", "#f4ecd8"]);
  const binCards = [0, 1, 2, 3].map((index) => {
    const card = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(.3, .012, .22), paper);
    const header = new THREE.Mesh(new THREE.BoxGeometry(.3, .016, .05), new THREE.MeshStandardMaterial({ color: "#7d8a96" }));
    header.position.set(0, .002, -.09);
    card.add(body, header);
    card.position.set(bin.x - .2 + index * .13, .4 + index * .03, bin.z - .05 + (index % 2) * .1);
    card.rotation.set(.1 * (index % 2 ? 1 : -1), index * .5, 0);
    card.visible = false;
    scene.add(card);
    return card;
  });

  // ---- The card-catalog cabinet: LEXICAL on the left, SEMANTIC on the right. ----
  const bankWidth = (cabinet.width - .3) / 2;
  const bankX = { lexical: cabinet.x - bankWidth / 2 - .075, semantic: cabinet.x + bankWidth / 2 + .075 };
  const baseY = .4;
  kit.box(room, [cabinet.x, baseY + cabinet.height / 2, cabinet.z - .04], [cabinet.width, cabinet.height, cabinet.depth - .08], oak, true);
  kit.box(room, [cabinet.x, baseY + cabinet.height + .04, cabinet.z], [cabinet.width + .12, .08, cabinet.depth + .06], darkOak, true);
  kit.box(room, [cabinet.x, .35, cabinet.z], [cabinet.width - .1, .1, cabinet.depth - .1], darkOak);
  for (const dx of [-cabinet.width / 2 + .08, cabinet.width / 2 - .08]) kit.box(room, [cabinet.x + dx, .2, cabinet.z], [.1, .3, cabinet.depth - .1], darkOak);
  kit.box(room, [cabinet.x, baseY + cabinet.height / 2, cabinet.z + cabinet.depth / 2 - .02], [.12, cabinet.height, .06], darkOak, true);
  kit.sign(room, "LEXICAL", [bankX.lexical, baseY + cabinet.height + .3, cabinet.z + .1], 1.25, ["#1f3b5a", "#f4ecd8"]);
  kit.sign(room, "SEMANTIC", [bankX.semantic, baseY + cabinet.height + .3, cabinet.z + .1], 1.25, ["#5a2f5a", "#f4ecd8"]);
  kit.sign(room, "CARD CATALOG", [cabinet.x, .22, cabinet.z + cabinet.depth / 2 + .02], 1.1, ["#5b3f27", "#f4ecd8"]);
  const live = new THREE.MeshStandardMaterial({ color: "#a77b4f", roughness: .7 });
  const dim = new THREE.MeshStandardMaterial({ color: "#4a3b2e", roughness: .9 });
  const lit = new THREE.MeshStandardMaterial({ color: "#a77b4f", emissive: "#ffd27a", emissiveIntensity: .45, roughness: .6 });
  const labelCard = new THREE.MeshStandardMaterial({ color: "#f6efdc" });
  const drawerW = (bankWidth - .1) / columns, drawerH = (cabinet.height - .16) / rows;
  type Drawer = { group: THREE.Group; front: THREE.Mesh; openUntil: number; open: number };
  const drawers: Record<"lexical" | "semantic", Drawer[]> = { lexical: [], semantic: [] };
  for (const bank of ["lexical", "semantic"] as const) {
    for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
      const group = new THREE.Group();
      const front = new THREE.Mesh(new THREE.BoxGeometry(drawerW - .04, drawerH - .04, .06), live);
      const body = new THREE.Mesh(new THREE.BoxGeometry(drawerW - .08, drawerH - .1, .4), dim);
      body.position.z = -.2;
      const pull = new THREE.Mesh(new THREE.BoxGeometry(.1, .025, .03), brass);
      pull.position.set(0, -.05, .04);
      const card = new THREE.Mesh(new THREE.BoxGeometry(.12, .06, .01), labelCard);
      card.position.set(0, .05, .035);
      const tabs = new THREE.Mesh(new THREE.BoxGeometry(drawerW - .12, .05, .3), paper);
      tabs.position.set(0, (drawerH - .1) / 2 - .02, -.2);
      group.add(front, body, pull, card, tabs);
      group.position.set(bankX[bank] - bankWidth / 2 + .05 + drawerW * (column + .5), baseY + .08 + drawerH * (rows - row - .5), cabinet.z + cabinet.depth / 2 - .03);
      scene.add(group);
      drawers[bank].push({ group, front, openUntil: 0, open: 0 });
    }
  }
  // A retired revision still live: a card with a red tab standing out of a SEMANTIC drawer.
  const stale = new THREE.Group();
  const staleCard = new THREE.Mesh(new THREE.BoxGeometry(.2, .26, .012), paper);
  const staleTab = new THREE.Mesh(new THREE.BoxGeometry(.2, .07, .016), new THREE.MeshStandardMaterial({ color: colors.wrong, emissive: colors.wrong, emissiveIntensity: .9 }));
  staleTab.position.y = .15;
  stale.add(staleCard, staleTab);
  const staleDrawer = drawers.semantic[1].group.position;
  stale.position.set(staleDrawer.x, staleDrawer.y + drawerH / 2 + .1, staleDrawer.z - .1);
  stale.visible = false;
  scene.add(stale);
  const staleLight = new THREE.PointLight("#ff3b24", 0, 3, 1.8);
  staleLight.position.set(stale.position.x, stale.position.y + .3, stale.position.z + .6);
  scene.add(staleLight);

  // ---- The stopwatch board. ----
  for (const dx of [-board.width / 2 + .1, board.width / 2 - .1]) kit.box(room, [board.x + dx, (board.y - board.height / 2) / 2 + .16, board.z - .05], [.08, board.y - board.height / 2 - .16, .08], darkSteel, true);
  kit.box(room, [board.x, board.y, board.z - .06], [board.width + .14, board.height + .14, .08], kit.material("#2a2f33"), true);
  const watchCanvas = document.createElement("canvas");
  watchCanvas.width = 1080;
  watchCanvas.height = 660;
  const watchTexture = new THREE.CanvasTexture(watchCanvas);
  watchTexture.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(board.width, board.height), new THREE.MeshBasicMaterial({ map: watchTexture, toneMapped: false }));
  face.position.set(board.x, board.y, board.z - .01);
  scene.add(face);
  const boardLight = new THREE.PointLight("#ff3b24", 0, 4, 1.6);
  boardLight.position.set(board.x, board.y, board.z + 1.1);
  scene.add(boardLight);

  // ---- The tray of answers and the label held over it. ----
  const trayMaterials = { right: new THREE.MeshStandardMaterial({ color: colors.right }), slow: new THREE.MeshStandardMaterial({ color: colors.slow }), wrong: new THREE.MeshStandardMaterial({ color: colors.wrong, emissive: colors.wrong, emissiveIntensity: .35 }) };
  const trayCards = Array.from({ length: 8 }, (_, index) => {
    const card = new THREE.Mesh(new THREE.BoxGeometry(.2, .01, .14), trayMaterials.right);
    card.position.set(trayAt.x - .2 + (index % 4) * .13, table.top + .045 + Math.floor(index / 4) * .012, trayAt.z - .08 + Math.floor(index / 4) * .17);
    card.rotation.y = (index % 3 - 1) * .12;
    card.visible = false;
    scene.add(card);
    return card;
  });
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 512;
  labelCanvas.height = 160;
  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture, depthTest: false, transparent: true }));
  label.scale.set(1.15, .36, 1);
  label.position.set(trayAt.x, table.top + .85, trayAt.z);
  label.visible = false;
  label.renderOrder = 10;
  scene.add(label);

  // ---- Things in flight: slips to the drawers, cards back to the tray or into the bin. ----
  type Flyer = { mesh: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; start: number; duration: number; land: (() => void) | null; active: boolean };
  const flyMaterials = { slip: new THREE.MeshStandardMaterial({ color: "#fffaf0", emissive: "#fff2c0", emissiveIntensity: .5 }), ...trayMaterials, card: paper };
  const flyers: Flyer[] = Array.from({ length: 8 }, () => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(.22, .014, .15), flyMaterials.slip);
    mesh.visible = false;
    mesh.castShadow = false;
    scene.add(mesh);
    return { mesh, from: new THREE.Vector3(), to: new THREE.Vector3(), start: 0, duration: 1, land: null, active: false };
  });
  let clock = 0;
  let last = 0;
  let snipUntil = 0;
  let flashUntil = 0;
  // Where the label floats (over the drawers, the bin, the board or the table) and, by hand, how long it stays: until the
  // next person comes to the counter, so it's still there while the result is read.
  const labelBase = new THREE.Vector3(trayAt.x, table.top + .85, trayAt.z);
  let labelHeld = false;
  let flashHarm = false;

  function fly(from: THREE.Vector3, to: THREE.Vector3, material: THREE.Material, delay: number, duration: number, land: (() => void) | null) {
    const flyer = flyers.find(({ active }) => !active) ?? flyers[0];
    flyer.from.copy(from); flyer.to.copy(to);
    flyer.start = clock + delay; flyer.duration = duration; flyer.land = land; flyer.active = true;
    flyer.mesh.material = material;
    flyer.mesh.visible = false;
  }
  const drawerFace = (drawer: Drawer) => new THREE.Vector3(drawer.group.position.x, drawer.group.position.y, drawer.group.position.z + .1);

  // ---- People: the room works the mission ------------------------------------------------------------------------------
  // Researchers walk in from the door with their slip, hand it over across the table and wait while you decide, then
  // leave once it's dealt with. Nolan (behind the table) greets them, handles each thing and acts on your move: snipping
  // at the mat, reaching toward the drawers, the bin or the stopwatch board. Mei, at the search bench, runs the searches.
  // Between moves both keep working, so the room is never a set of statues (People.live adds glances and chat on top).
  const people = new THREE.Group();
  scene.add(people);
  const door = new THREE.Vector2(-7.05, 3.45);
  const route = [new THREE.Vector2(-4.4, 2.72), new THREE.Vector2(-2.2, 3.55)];
  // The counter is the table's front-right corner, across the corner from Nolan's spot, so the hand-over is face to face.
  const counter = new THREE.Vector2(.7, 3.3);
  const benchAt = new THREE.Vector2(3.35, .2);
  const slipMaterial = new THREE.MeshStandardMaterial({ color: colors.paper, roughness: .9 });
  const visitorLooks = [["#5a6f8c", "#e9dcc5", "#2a211c"], ["#8c4f3a", "#2f3b47", "#151210"], ["#3d6b5a", "#d8c7a5", "#3a2a20"]] as const;
  type Visitor = { actor: RoomResident; path: THREE.Vector2[]; mode: "away" | "in" | "waiting" | "out"; id: string; arrived: number; slip: THREE.Object3D };
  const visitors: Visitor[] = visitorLooks.map((look, index) => {
    const actor = makePerson(kit, people, [...look], .97 + index * .03, 2 + index * 2, 1, dressedFromPortrait(undefined, `Researcher ${index}`));
    actor.person.position.set(door.x, .31, door.y);
    actor.person.visible = false;
    const slip = new THREE.Group();
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(.2, .006, .26), slipMaterial);
    slip.add(sheet);
    slip.position.set(.13, .92, .24);
    slip.rotation.x = -.6;
    actor.person.add(slip);
    actor.hold(slip);
    return { actor, path: [], mode: "away", id: "", arrived: 0, slip };
  });
  const nolan = residents[0];
  const mei = residents[1];
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  const tableFace = v(table.x, table.z);
  // Nolan's places: his spot at the cutting table, the card cabinet at the back, the drawers on the left wall, and Mei's
  // bench for a word with her. Mei's: her stool at the search bench, and the stopwatch board (round the bench's end).
  const nolanAtTable: Stop = { at: v(1.14, 1.34), face: tableFace, activity: "work", seconds: [10, 16] };
  // A word with Mei only while she's at her desk (meiDay is set just below; the check runs later, each time he picks).
  const nolanWithMei: Stop = { at: v(2.35, 2.15), face: v(3.08, 1.42), activity: "talk", seconds: [6, 9],
    when: () => !!meiDay && meiDay.stop.at.equals(meiSeat.at) && meiDay.settled };
  // Routes keep behind the cutting table (its back edge is at z ≈ 1.68), never through it.
  const nolanRound: Stop[] = [
    { ...nolanAtTable, via: [v(-2.2, 1.25)] },
    { at: v(-.25, -1.75), face: v(-.25, -2.6), activity: "browse", seconds: [7, 11] },
    { at: v(.55, 1.22), face: tableFace, activity: "work", seconds: [8, 12] },
    nolanWithMei,
    { at: v(-4.6, 2.05), face: v(-4.6, 1.3), via: [v(1.3, 1.25), v(-2.2, 1.25)], activity: "browse", seconds: [6, 9] },
  ];
  const meiSeat: Stop = { at: v(3.08, 1.42), face: v(3.08, .2), via: [v(1.25, -1.1), v(1.25, 1.2)], activity: "sit", seat: .62, seconds: [18, 28] };
  const meiRound: Stop[] = [
    meiSeat,
    { at: v(4.3, -1.55), face: v(board.x, board.z), via: [v(1.25, 1.2), v(1.25, -1.1)], activity: "work", seconds: [5, 8] },
  ];
  // Mei runs the index, so taking a revision out of the search is hers: she walks round to the bin, then back to her seat.
  const meiAtBin: Stop = { at: v(2.45, 2.85), face: v(bin.x, bin.z), activity: "work", seconds: [4, 6] };
  const meiSeatDirect: Stop = { ...meiSeat, via: [] };
  // Where a plan page sends them: Nolan reaching into the card cabinet or working the mat, Mei at the stopwatch board or
  // at the retired bin (from the board side, round the bench's end).
  const nolanAtCabinet = nolanRound[1];
  const nolanAtMat = nolanRound[2];
  const meiAtBoard = meiRound[1];
  const meiToBin: Stop = { ...meiAtBin, via: [v(1.25, -1.1), v(1.25, 1.2)] };
  let meiBinUntil = 0;
  let meiFromBin = false;
  const nolanDay = nolan ? new Routine(nolan, nolanRound, 0, 11) : null;
  const meiDay = mei ? new Routine(mei, meiRound, 0, 29) : null;
  /** What Nolan is doing right now, until when, and where he's facing. */
  let nolanBeat: { kind: "greet" | "pickup" | "cut" | "reach" | "handle" | "idle"; until: number; face: THREE.Vector2 } = { kind: "idle", until: 0, face: new THREE.Vector2(table.x, table.z) };
  let meiBusyUntil = 0;
  let currentId = "";

  const hashOf = (text: string) => Array.from(text).reduce((total, letter) => Math.imul(total, 31) + letter.charCodeAt(0), 7) >>> 0;
  /** Turn smoothly toward a point on the floor. */
  function turnToward(body: THREE.Object3D, toward: THREE.Vector2, delta: number) {
    const want = Math.atan2(toward.x - body.position.x, toward.y - body.position.z);
    let turn = want - body.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    body.rotation.y += turn * Math.min(1, delta * 6);
  }
  /** Walk along a path; true once there. */
  function stride(visitor: Visitor, delta: number, time: number) {
    const body = visitor.actor.person;
    const next = visitor.path[0];
    if (!next) return true;
    const dx = next.x - body.position.x, dz = next.y - body.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < .05) { visitor.path.shift(); return visitor.path.length === 0; }
    const step = Math.min(distance, 1.1 * delta);
    body.position.x += dx / distance * step;
    body.position.z += dz / distance * step;
    turnToward(body, next, delta * 2);
    visitor.actor.walk(time * 8.5 + body.id, 1);
    return false;
  }
  function arrive(current: NonNullable<CatalogScene["current"]>) {
    if (current.id === currentId) return;
    currentId = current.id;
    // Whoever was at the counter leaves; the new person walks in (a slip or a reading), or Nolan picks up his own thing.
    for (const visitor of visitors) if (visitor.mode !== "away" && visitor.id !== current.id) leave(visitor);
    // Manuals, notices and stopwatch readings are the archive's own: Nolan picks them up; only researchers walk in.
    if (current.group !== "slip") { nolanBeat = { kind: "pickup", until: clock + 1.7, face: new THREE.Vector2(table.x, table.z) }; return; }
    const free = visitors.filter(({ mode }) => mode === "away");
    const visitor = free[hashOf(current.name) % Math.max(1, free.length)] ?? visitors[0];
    visitor.id = current.id;
    visitor.mode = "in";
    visitor.slip.visible = true;
    visitor.actor.person.visible = true;
    visitor.actor.person.position.set(door.x, .31, door.y);
    visitor.path = [...route.map((point) => point.clone()), counter.clone()];
  }
  function leave(visitor: Visitor) {
    if (visitor.mode === "away" || visitor.mode === "out") return;
    visitor.mode = "out";
    visitor.slip.visible = false;
    visitor.path = [route[1].clone(), route[0].clone(), door.clone()];
  }
  /** Nolan's answer to your move: where it went decides what he does with it. */
  function react(latest: NonNullable<CatalogScene["latest"]>) {
    const until = clock + 1.4;
    if (latest.spot === "table" || latest.group === "table" && latest.spot !== "bin") nolanBeat = { kind: "cut", until, face: new THREE.Vector2(table.x, table.z) };
    else if (latest.spot === "bin") nolanBeat = { kind: "reach", until, face: new THREE.Vector2(bin.x, bin.z) };
    else if (latest.spot === "watch") nolanBeat = { kind: "reach", until, face: new THREE.Vector2(board.x, board.z) };
    else nolanBeat = { kind: "reach", until, face: new THREE.Vector2(cabinet.x, cabinet.z) };
    if (latest.spot === "lexical" || latest.spot === "semantic" || latest.spot === "both" || latest.spot === "watch") meiBusyUntil = clock + 2.2;
    if (latest.spot === "bin") { meiBinUntil = clock + 7; meiFromBin = true; }
  }

  let state: CatalogScene | null = null;
  let latestId = -1;
  let drawnBoard = "";
  let drawnLabel = "";

  function drawBoard(catalog: CatalogScene | null) {
    const g = watchCanvas.getContext("2d")!;
    const { width, height } = watchCanvas;
    g.fillStyle = "#14191c"; g.fillRect(0, 0, width, height);
    g.fillStyle = "#f4ecd8"; g.font = "bold 50px Inter, Arial, sans-serif";
    g.fillText("STOPWATCH", 36, 70);
    const limit = catalog?.limit ?? 160;
    const p95 = catalog?.p95 ?? null;
    const slow = catalog?.slowRoutine ?? null;
    g.textAlign = "right";
    g.font = "bold 46px Inter, Arial, sans-serif";
    if (p95 !== null) { g.fillStyle = p95 > limit ? "#ff5a45" : "#5fe08a"; g.fillText(`p95 ${p95} ms`, width - 36, 70); }
    else if (slow !== null) { g.fillStyle = slow > 0 ? "#ff5a45" : "#5fe08a"; g.font = "bold 36px Inter, Arial, sans-serif"; g.fillText(`ROUTINE OVER ${limit}: ${slow}`, width - 36, 68); }
    else { g.fillStyle = "#8a949b"; g.fillText(`LINE ${limit} ms`, width - 36, 70); }
    g.textAlign = "left";
    const scale = (ms: number) => 230 + ms * 3.2;
    const lineX = scale(limit);
    const watch = catalog?.watch ?? null;
    const rowsAt = [170, 290, 410];
    const names = ["FIND", "RERANK", "PACK"];
    g.font = "bold 40px Inter, Arial, sans-serif";
    if (!watch) {
      g.fillStyle = "#8a949b"; g.fillText("Waiting for a search", 36, 300);
    } else if (watch.linked) {
      const values = [watch.index, watch.rerank, watch.compose];
      let start = 0;
      values.forEach((value, index) => {
        g.fillStyle = "#cfd6db"; g.fillText(names[index], 36, rowsAt[index] + 40);
        g.fillStyle = "#2a3338"; g.fillRect(scale(0), rowsAt[index], scale(240) - scale(0), 60);
        const end = start + value;
        // A hard question's rerank is one of the few slow searches a p95 allows: drawn as allowed, not as a breach.
        g.fillStyle = end > limit && !watch.hard ? "#ff5a45" : end > limit ? "#e0a020" : index === 1 ? "#f07c1f" : "#4fb3d9";
        g.fillRect(scale(start), rowsAt[index], Math.max(4, scale(end) - scale(start)), 60);
        g.fillStyle = "#f4ecd8"; g.font = "bold 34px Inter, Arial, sans-serif";
        g.fillText(`${value} ms`, Math.min(scale(end) + 12, width - 150), rowsAt[index] + 44);
        g.font = "bold 40px Inter, Arial, sans-serif";
        start = end;
      });
      if (watch.hard) { g.fillStyle = "#e0a020"; g.font = "bold 34px Inter, Arial, sans-serif"; g.fillText("HARD QUESTION · FITS IN P95", 36, 560); }
    } else {
      const total = watch.index + watch.rerank + watch.compose;
      names.forEach((name, index) => {
        g.fillStyle = "#cfd6db"; g.fillText(name, 36, rowsAt[index] + 40);
        g.fillStyle = "#2a3338"; g.fillRect(scale(0), rowsAt[index], scale(240) - scale(0), 60);
        g.fillStyle = "#8a949b"; g.font = "bold 52px Inter, Arial, sans-serif";
        g.fillText("?", scale(0) + 20, rowsAt[index] + 50);
        g.font = "bold 40px Inter, Arial, sans-serif";
      });
      g.fillStyle = total > limit ? "#ff5a45" : "#8a949b";
      g.fillRect(scale(0), 530, scale(total) - scale(0), 60);
      g.fillStyle = "#f4ecd8"; g.fillText(`TOTAL ${total} ms`, 36, 640);
    }
    g.strokeStyle = "#ff5a45"; g.lineWidth = 6; g.setLineDash([18, 12]);
    g.beginPath(); g.moveTo(lineX, 130); g.lineTo(lineX, 600); g.stroke();
    g.setLineDash([]);
    g.fillStyle = "#ff5a45"; g.font = "bold 30px Inter, Arial, sans-serif";
    g.fillText(`${limit} ms`, lineX + 10, 124);
    watchTexture.needsUpdate = true;
  }

  function drawLabel(text: string, harm: "right" | "slow" | "wrong") {
    const g = labelCanvas.getContext("2d")!;
    g.clearRect(0, 0, labelCanvas.width, labelCanvas.height);
    g.fillStyle = harm === "wrong" ? colors.wrong : harm === "slow" ? colors.slow : colors.right;
    g.beginPath();
    g.roundRect(8, 16, labelCanvas.width - 16, labelCanvas.height - 32, 22);
    g.fill();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    const words = text.toUpperCase();
    let size = 64;
    do { g.font = `bold ${size}px Inter, Arial, sans-serif`; size -= 4; } while (size > 30 && g.measureText(words).width > labelCanvas.width - 60);
    g.fillText(words, labelCanvas.width / 2, labelCanvas.height / 2 + 2);
    labelTexture.needsUpdate = true;
  }

  const harmOf = (fate: Fate): "right" | "slow" | "wrong" => fate === "right" || fate === "binned" ? "right" : fate === "slow" ? "slow" : "wrong";
  const drawerFor = (bank: "lexical" | "semantic", id: number) => drawers[bank][Math.abs(id * 7 + (bank === "semantic" ? 5 : 0)) % drawers[bank].length];

  /** Between the table and where the latest move lands, so both stay in frame while the card flies. */
  const tableAt = new THREE.Vector3(table.x, table.top, table.z);
  const cabinetAt = new THREE.Vector3(cabinet.x, cabinet.height * .6, cabinet.z + cabinet.depth / 2);
  let focus: THREE.Vector3 | null = null;
  const viewAt = (view: NonNullable<CatalogScene["view"]>) => view === "cabinet" ? new THREE.Vector3().lerpVectors(tableAt, cabinetAt, .55)
    : view === "bin" ? new THREE.Vector3().lerpVectors(tableAt, binAt, .5) : view === "board" ? new THREE.Vector3().lerpVectors(tableAt, boardAt, .55) : tableAt.clone();
  // Toward the place a move lands, far enough that it sits clear of the box over the lower half of the screen: the
  // drawers and the board are what the watch line names, so they lead; the table stays at the edge of the frame.
  function focusOn(latest: NonNullable<CatalogScene["latest"]>) {
    const drawers = latest.spot === "lexical" || latest.spot === "semantic" || latest.spot === "both";
    const lands = latest.spot === "bin" ? binAt : latest.spot === "watch" ? boardAt : drawers ? cabinetAt : tableAt;
    focus = new THREE.Vector3().lerpVectors(tableAt, lands, latest.spot === "watch" ? .82 : drawers ? .74 : .5);
  }
  /** The label over the place the move landed: the drawers for a search, a manual or a notice; the bin; the board. */
  function placeLabel(latest: NonNullable<CatalogScene["latest"]>) {
    const drawers = latest.spot === "lexical" || latest.spot === "semantic" || latest.spot === "both";
    if (drawers) labelBase.set(cabinet.x, cabinet.height + .55, cabinet.z + cabinet.depth / 2 + .2);
    else if (latest.spot === "bin") labelBase.set(bin.x, 1.6, bin.z);
    else if (latest.spot === "watch") labelBase.set(board.x - board.width / 2 - .55, board.y + .35, board.z + .4);
    else labelBase.set(trayAt.x, table.top + .85, trayAt.z);
    label.position.copy(labelBase);
  }

  function play(latest: NonNullable<CatalogScene["latest"]>) {
    focusOn(latest);
    placeLabel(latest);
    labelHeld = !!state?.current;
    const harm = harmOf(latest.fate);
    const back = trayMaterials[harm];
    const showLabel = () => {
      if (!latest.label) return;
      const key = `${latest.id}|${latest.label}|${harm}`;
      if (key !== drawnLabel) { drawnLabel = key; drawLabel(latest.label, harm); }
      label.visible = true;
      flashUntil = clock + 2.4;
      flashHarm = harm === "wrong";
    };
    const banks: ("lexical" | "semantic")[] = latest.spot === "both" ? ["lexical", "semantic"] : latest.spot === "lexical" || latest.spot === "semantic" ? [latest.spot] : [];
    if (latest.group === "table") {
      snipUntil = clock + .9;
      if (latest.spot === "bin") { fly(new THREE.Vector3(table.x - .7, table.top + .1, table.z), binAt, flyMaterials.card, .5, .9, showLabel); return; }
      banks.forEach((bank, index) => {
        const drawer = drawerFor(bank, latest.id + index);
        for (let card = 0; card < 2; card += 1) fly(new THREE.Vector3(table.x - .8 + card * .3, table.top + .1, table.z), drawerFace(drawer), flyMaterials.card, .6 + card * .25 + index * .1, 1.1, () => {
          drawer.openUntil = clock + 1.2;
          // The label goes up once the last card lands (the result line points at it, right or wrong).
          if (card === 1 && index === banks.length - 1) showLabel();
        });
      });
      if (!banks.length) showLabel();
      return;
    }
    if (latest.group === "slip" && banks.length) {
      banks.forEach((bank, index) => {
        const drawer = drawerFor(bank, latest.id + index);
        fly(spikeAt, drawerFace(drawer), flyMaterials.slip, index * .12, 1.0, () => {
          drawer.openUntil = clock + 1.5;
          // One card comes back, or one from each bank when both searches answered a two-part slip.
          if (index === 0 || latest.pair) fly(drawerFace(drawer), trayAt, back, .7 + index * .25, 1.0, index === 0 ? showLabel : null);
        });
      });
      return;
    }
    // Readings and complaints go to the stopwatch board; anything misplaced just sits on the spike.
    if (latest.spot === "watch") fly(spikeAt, boardAt, flyMaterials.slip, 0, 1.1, showLabel);
    else showLabel();
  }

  function apply(next: CatalogScene | null) {
    state = next;
    const boardKey = next ? JSON.stringify([next.watch, next.p95, next.slowRoutine ?? null, next.limit]) : "none";
    if (boardKey !== drawnBoard) { drawnBoard = boardKey; drawBoard(next); }
    const matState = next?.mat ?? null;
    block.visible = matState === null || matState === "whole";
    blockFlag.visible = matState === "whole";
    sections.forEach((card) => { card.visible = matState === "sections"; });
    strips.forEach((strip) => { strip.visible = matState === "strips"; });
    binCards.forEach((card, index) => { card.visible = index < Math.min(binCards.length, next?.binned ?? 0); });
    stale.visible = !!next?.stale;
    staleLight.intensity = next?.stale ? 1.4 : 0;
    const banks = next?.banks ?? "both";
    for (const bank of ["lexical", "semantic"] as const) {
      const on = banks === "both" || banks === bank;
      for (const drawer of drawers[bank]) drawer.front.material = on ? live : dim;
    }
    const tray = (next?.tray ?? []).slice(-trayCards.length);
    trayCards.forEach((card, index) => {
      const kind = tray[index];
      card.visible = !!kind;
      if (kind) card.material = trayMaterials[kind];
    });
    const moved = !!next?.latest && next.latest.id !== latestId;
    if (next?.latest && moved) { latestId = next.latest.id; play(next.latest); react(next.latest); }
    if (!next?.latest) { latestId = -1; label.visible = false; }
    if (next?.current) {
      // Someone new at the counter: the view comes to the table (a reading, between the table and the stopwatch board).
      if (!moved && next.current.id !== currentId) {
        focus = next.current.group === "reading" ? new THREE.Vector3().lerpVectors(tableAt, boardAt, .5) : tableAt.clone();
        // The last result's label goes when the next person steps up.
        label.visible = false;
        labelHeld = false;
      }
      arrive(next.current);
    }
    else if (currentId) { currentId = ""; for (const visitor of visitors) leave(visitor); }
    // Nothing moving and nobody at the counter: the part of the room a plan page is about, or the table.
    if (!next) focus = null;
    else if (!next.latest && !next.current) focus = viewAt(next.view ?? "table");
    if (!next) for (const flyer of flyers) { flyer.active = false; flyer.mesh.visible = false; }
  }
  apply(null);

  function tickPeople(delta: number, time: number) {
    for (const visitor of visitors) {
      if (visitor.mode === "away") continue;
      const body = visitor.actor.person;
      if (visitor.mode === "in" || visitor.mode === "out") {
        if (stride(visitor, delta, time)) {
          if (visitor.mode === "out") { visitor.mode = "away"; body.visible = false; visitor.id = ""; continue; }
          visitor.mode = "waiting";
          visitor.arrived = clock;
          // Handing it over: both talk for a moment.
          nolanBeat = { kind: "greet", until: clock + 2.6, face: new THREE.Vector2(body.position.x, body.position.z) };
        }
        continue;
      }
      // Waiting at the counter: talk while handing it over, then stand with the slip and chip in now and then. When the
      // move is made the next thing comes up, and this person heads out as the next walks in (arrive → leave).
      turnToward(body, nolan ? new THREE.Vector2(nolan.person.position.x, nolan.person.position.z) : new THREE.Vector2(table.x, table.z), delta);
      const since = clock - visitor.arrived;
      if (since < 2.6) visitor.actor.act("Idle_Talking_Loop");
      else if ((Math.floor(since / 5) + visitor.actor.person.id) % 3 === 0) visitor.actor.act("Idle_Talking_Loop");
      else visitor.actor.walk(0, 0);
    }
    // While someone's at the counter (or Nolan has a thing of his own on the table), Nolan works the table and Mei stays
    // at her bench running the searches; between things and before the day, both go about their rounds.
    const busy = !!currentId;
    // On a plan page (nothing running, nobody at the counter) the person whose part of the room the setting is about goes
    // to it: Nolan to the drawers or the mat, Mei to the stopwatch board or the retired bin. The camera turns there too.
    const viewing = !busy && state?.view && !state.latest ? state.view : null;
    if (nolanDay) {
      const body = nolan?.person.position;
      if (busy) nolanDay.send(nolanAtTable);
      else if (viewing === "cabinet") nolanDay.send(nolanAtCabinet);
      // From the drawers on the left wall, round behind the table; from anywhere else, straight to the mat.
      else if (viewing === "table" || viewing === "bin") nolanDay.send(body && body.x < -1.8 ? nolanRound[0] : nolanAtMat);
      else nolanDay.release(clock);
      const beat = clock < nolanBeat.until ? nolanBeat.kind : "idle";
      nolanDay.update(delta, time, clock, !busy && beat === "idle" ? undefined : (actor) => {
        const body = actor.person;
        const look = beat === "idle" ? (visitorAtCounter() ?? tableFace) : nolanBeat.face;
        const want = Math.atan2(look.x - body.position.x, look.y - body.position.z);
        body.rotation.y += Math.atan2(Math.sin(want - body.rotation.y), Math.cos(want - body.rotation.y)) * Math.min(1, delta * 5);
        if (beat === "greet") { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
        else if (beat === "pickup") { actor.walk(0, 0); actor.act("PickUp_Table"); }
        else if (beat === "reach") { actor.walk(0, 0); actor.act("Interact"); }
        else if (beat === "cut") actor.work(time * 9, "pack");
        // Between moves he works the thing in front of him, then looks up at whoever brought it.
        else if (Math.floor(clock / 3.2) % 2 === 0) actor.work(time * 4.2, "general");
        else actor.walk(0, 0);
      });
    }
    if (meiDay) {
      const at = mei?.person.position;
      if (clock < meiBinUntil) meiDay.send(meiAtBin);
      else if (viewing === "board") meiDay.send(meiAtBoard);
      // The bin is round the front of her bench; from the board side she walks back round its end first.
      else if (viewing === "bin") meiDay.send(at && at.z < .5 ? meiToBin : meiAtBin);
      else if (meiFromBin) { meiFromBin = false; if (busy) meiDay.send(meiSeatDirect); else meiDay.release(clock); }
      else if (busy) meiDay.send(meiSeat); else meiDay.release(clock);
      // Seated: she reports a search's result when one runs, and turns to talk when Nolan stops by.
      const nolanVisiting = !!nolanDay && nolanDay.stop === nolanWithMei && nolanDay.settled;
      const seated = meiDay.stop.at.equals(meiSeat.at) && meiDay.settled;
      const atBin = meiDay.stop === meiAtBin && meiDay.settled;
      meiDay.update(delta, time, clock, atBin ? (actor) => { actor.walk(0, 0); actor.act("PickUp_Table"); }
        : seated && (clock < meiBusyUntil || nolanVisiting) ? "sitTalk" : undefined);
    }
  }
  function visitorAtCounter() {
    const visitor = visitors.find(({ mode }) => mode === "waiting");
    return visitor ? new THREE.Vector2(visitor.actor.person.position.x, visitor.actor.person.position.z) : null;
  }

  return {
    set(reaction: RoomReaction | null) { apply((reaction?.catalog as CatalogScene | undefined) ?? null); },
    focus: () => focus,
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      tickPeople(delta, time);
      for (const flyer of flyers) {
        if (!flyer.active) continue;
        const t = (clock - flyer.start) / flyer.duration;
        if (t < 0) continue;
        if (t >= 1) {
          flyer.active = false;
          flyer.mesh.visible = false;
          const land = flyer.land;
          flyer.land = null;
          land?.();
          continue;
        }
        flyer.mesh.visible = true;
        flyer.mesh.position.lerpVectors(flyer.from, flyer.to, t);
        flyer.mesh.position.y += Math.sin(t * Math.PI) * .9;
        flyer.mesh.rotation.set(Math.sin(t * 9) * .3, t * 4, 0);
      }
      for (const bank of ["lexical", "semantic"] as const) for (const drawer of drawers[bank]) {
        const target = clock < drawer.openUntil ? 1 : 0;
        if (drawer.open === target) continue;
        drawer.open += Math.sign(target - drawer.open) * Math.min(Math.abs(target - drawer.open), delta * 4);
        drawer.group.position.z = cabinet.z + cabinet.depth / 2 - .03 + drawer.open * .36;
        drawer.front.material = drawer.open > .05 ? lit : (state?.banks ?? "both") === "both" || state?.banks === bank ? live : dim;
      }
      const snipping = clock < snipUntil;
      const angle = snipping ? .22 + Math.sin(clock * 22) * .2 : .2;
      blades[0].rotation.y = angle; blades[1].rotation.y = -angle;
      if (label.visible && !labelHeld && clock > flashUntil) label.visible = false;
      label.position.y = labelBase.y + Math.sin(clock * 3) * .03;
      boardLight.intensity = flashHarm && clock < flashUntil ? 1.6 + Math.sin(clock * 10) * .6 : (state?.p95 ?? 0) > (state?.limit ?? 160) ? 1.2 : 0;
      if (state?.stale) staleLight.intensity = 1.1 + Math.sin(clock * 6) * .5;
    },
  };
}
