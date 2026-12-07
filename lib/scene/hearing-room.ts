// The Old Courthouse's hearing on the permit pilot (components/hearing-desk.tsx drives it through RoomReaction.hearing).
// Staged in the room's middle and right, clear of the courthouse counter (x ≤ 1.65, z −1.85…−0.55, top 1.51), the
// records shelf at the back and the gallery benches (z ≈ 2.4):
//   - the council bench: a dark-oak dais at the back (x 1.45…4.05) with six members seated behind green baize, one per
//     office, each with a vote light (green for, red against); the member whose office is asking talks; a gold gavel
//     strikes on each answer and a banner says whether it stands;
//   - the brief board high on the back wall: ADR-014 line by line, struck red where the record contradicts it, outlined
//     while stage 2 has that line open;
//   - the witness stand to the bench's right with the exhibit easel beside it: the easel draws the thing the speaker
//     brought as a picture (a log's two bars, a file with its ticks, a week's bar against the line), never the box's words;
//   - three people waiting on the gallery benches (a licensed reviewer, an applicant, an official) who walk up to the
//     stand when it's their turn, talk while their line is on screen, then go back and sit; Mae and Darius (the room's
//     residents) present from beside the easel, work the hold tray and the rollout map, and react to each answer;
//   - the hold tray on the counter: a wrong answer on a missing attachment drops a red "+2 DAYS" folder in; a right one
//     sends the folder back over the counter;
//   - the signing desk in front of the bench, where a licensed reviewer stamps a permit green, stamps four times for a
//     sign-off on every step, or watches it slide out unsigned (red);
//   - a card over the stand on a status question: the released stage, or the internal note in red when it leaked;
//   - the rollout map: six office lamps, green live, amber live with disputed applications back with staff, grey with
//     every application by hand, pulsing red live with the failing group.
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import type { RoomReaction } from "./room-reactions";
import { Routine } from "./routine";
import type { Stop } from "./routine";

export type HearingRow = { heading: string; text: string | null; state: "empty" | "entered" | "contradicted" | "viewing" };
/** The picture the easel draws (lib/missions/packs/permit-hearing.ts Exhibit, repeated here so the room has no pack import). */
export type HearingExhibit =
  | { picture: "log"; tray: number; drafting: string }
  | { picture: "file" } | { picture: "calendar" } | { picture: "searches" }
  | { picture: "record"; stage: string }
  | { picture: "costs"; a: number; b: number }
  | { picture: "cloud"; open: boolean }
  | { picture: "week"; accuracy: number }
  | { picture: "note" } | { picture: "draft" } | { picture: "promise" };
/** Who is speaking: a gallery figure walks to the stand; Mae and Darius present by the easel; a council member speaks from the bench. */
export type HearingLook = "reviewer" | "applicant" | "official" | "mae" | "darius" | { seat: number };
export type HearingOffice = "dark" | "live" | "stopped" | "off" | "failing";
export type HearingScene = {
  /** Who's speaking and the thing they brought; `id` changes with each item. */
  witness: { id: number; name: string; look: HearingLook; exhibit: HearingExhibit } | null;
  /** ADR-014 as the board shows it, one row per line. */
  brief: readonly HearingRow[];
  /** One vote light per office's council member, in office order. */
  votes: readonly ("for" | "against" | "idle")[];
  /** The latest answer: the gavel strikes and the banner says whether it stands. */
  ruling: { id: number; upheld: boolean } | null;
  /** The six offices on the rollout map, in office order. */
  offices: readonly HearingOffice[];
  officeNames: readonly string[];
  /** A line on the map, e.g. "WEEK 2 · DISPUTED 84% · BACK TO STAFF". */
  caption: string | null;
  /** The map is a preview (stage 2's rollout page): lamps burn low. */
  dim?: boolean;
  /** The council member (office index) asking right now. */
  asking?: number | null;
  /** The hold tray: folders in it, and the latest folder's move. */
  tray?: { held: number; latest: { id: number; held: boolean } | null };
  /** The latest permit at the signing desk. */
  stamp?: { id: number; kind: "signed" | "unsigned" | "every-step"; reviewer: string; label?: string } | null;
  /** The card over the stand on a status question. */
  bubble?: { id: number; text: string; leaked: boolean } | null;
  /** Where the camera comes in. */
  look?: "stand" | "map" | "tray" | "desk" | "board" | "bench" | null;
};

const serif = "Georgia, 'Times New Roman', serif";
const oak = "#3b2a1e";
const oakLight = "#5a4030";
const baize = "#2f5a3c";
const gold = "#c9a44a";
const floor = .31;
const bench = { x: 2.75, z: -2.42, width: 2.6 };
const seatX = (index: number) => 1.75 + index * .4;
const stand = { x: 5.35, z: -1.9 };
const easel = { x: 6.6, z: -1.3, angle: .3 };
const map = { x: 5.0, z: .6, width: 2.85, depth: 1.45, top: .95 };
const tray = { x: 1.15, y: 1.51, z: -.95 };
const desk = { x: 4.3, z: -.92 };
/** Where each office sits on the map (east is +x, north is the back wall), in the pack's office order. */
const officeSpots: readonly (readonly [number, number])[] = [[.8, .36], [.8, .74], [.17, .76], [.47, .72], [.3, .34], [.6, .16]];
const officeColors: Record<HearingOffice, string> = { dark: "#4a4744", live: "#3fbf6a", stopped: "#e0a030", off: "#8c8a86", failing: "#e0402b" };
const voteColors = { idle: "#3a3a3a", for: "#46c46e", against: "#e0402b" } as const;
const v2 = (x: number, z: number) => new THREE.Vector2(x, z);

function canvasTexture(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, texture };
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, line: number, maxLines: number) {
  const words = text.split(/\s+/);
  let current = "";
  let lines = 0;
  for (let index = 0; index < words.length; index += 1) {
    const next = current ? `${current} ${words[index]}` : words[index];
    if (g.measureText(next).width > width && current) {
      if (lines === maxLines - 1) { g.fillText(`${current}…`, x, y + lines * line); return; }
      g.fillText(current, x, y + lines * line);
      lines += 1;
      current = words[index];
    } else current = next;
  }
  if (current) g.fillText(current, x, y + lines * line);
}

export function buildHearingRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const darkOak = kit.material(oak);
  const lightOak = kit.material(oakLight);
  const brass = kit.material(gold);

  // ---- The council bench ----------------------------------------------------------------------------------------------
  kit.box(room, [bench.x, .42, -2.9], [bench.width, .22, 1.15], lightOak, true);
  kit.box(room, [bench.x, .89, bench.z], [bench.width, .72, .2], darkOak, true);
  for (const side of [-1, 1]) kit.box(room, [bench.x + side * (bench.width / 2 - .06), .89, -2.62], [.12, .72, .5], darkOak, true);
  kit.box(room, [bench.x, 1.27, -2.58], [bench.width + .1, .06, .52], kit.material(baize), true);
  kit.box(room, [bench.x, 1.22, -2.31], [bench.width + .04, .05, .03], brass);
  kit.box(room, [bench.x, .56, -2.31], [bench.width + .04, .04, .03], brass);
  kit.cylinder(room, [bench.x, .9, -2.3], .38, .03, brass).rotation.x = Math.PI / 2;
  kit.cylinder(room, [bench.x, .9, -2.28], .26, .03, darkOak).rotation.x = Math.PI / 2;
  for (let index = 0; index < 6; index += 1) {
    const x = seatX(index);
    kit.box(room, [x, 1.16, -3.32], [.42, 1.22, .08], darkOak, true);
    kit.box(room, [x, 1.79, -3.32], [.46, .06, .1], brass);
    kit.box(room, [x, .97, -3.08], [.42, .07, .42], kit.material("#6b2c2c"), true);
    kit.cylinder(room, [x, 1.31, -2.4], .12, .03, brass);
  }
  kit.cylinder(room, [2.62, 1.315, -2.62], .2, .04, brass);
  kit.box(room, [3.92, 1.38, -2.62], [.04, .18, .04], brass);

  const members = new THREE.Group();
  scene.add(members);
  const robes = ["#2c3a4a", "#5a2d2d", "#2f4a3a", "#4a3a5a", "#3a3a3a", "#6a4a2a"];
  const skins = ["#c69572", "#8a5a3c", "#e0b48f", "#6e4a3c", "#d9a47c", "#a5714f"];
  const seated = Array.from({ length: 6 }, (_, index) => {
    const member = makePerson(kit, members, [robes[index], skins[index], index % 2 ? "#2a211c" : "#5d4636"], .95, index + 1, 1);
    member.person.position.set(seatX(index), .53, -3.08);
    member.sit(.44);
    return member;
  });
  const voteLights = Array.from({ length: 6 }, (_, index) => {
    const light = new THREE.Mesh(new THREE.SphereGeometry(.075, 14, 10), new THREE.MeshStandardMaterial({ color: "#2a2a2a", emissive: voteColors.idle, emissiveIntensity: 0, roughness: .4 }));
    light.position.set(seatX(index), 1.39, -2.4);
    scene.add(light);
    return light;
  });

  const gavel = new THREE.Group();
  gavel.position.set(2.92, 1.36, -2.62);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(.3, .028, .028), new THREE.MeshStandardMaterial({ color: "#7a5230", roughness: .5 }));
  handle.position.set(-.15, 0, 0);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .17, 14), new THREE.MeshStandardMaterial({ color: gold, metalness: .6, roughness: .35 }));
  head.rotation.x = Math.PI / 2;
  head.position.set(-.3, 0, 0);
  gavel.add(handle, head);
  scene.add(gavel);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.08, 14, 10), new THREE.MeshStandardMaterial({ color: "#3a2a2a", emissive: "#ff3b24", emissiveIntensity: 0 }));
  lamp.position.set(3.92, 1.52, -2.62);
  scene.add(lamp);
  const lampMaterial = lamp.material as THREE.MeshStandardMaterial;

  const bannerArt = canvasTexture(960, 180);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(2.1, .4), new THREE.MeshBasicMaterial({ map: bannerArt.texture, toneMapped: false, transparent: true }));
  banner.position.set(2.55, 2.05, -3.45);
  banner.visible = false;
  scene.add(banner);

  // ---- The brief board ------------------------------------------------------------------------------------------------
  const boardAt = { x: 3.75, y: 3.25, z: -3.96, width: 3.8, height: 1.5 };
  kit.box(room, [boardAt.x, boardAt.y + boardAt.height / 2 + .05, boardAt.z - .02], [boardAt.width + .2, .1, .08], darkOak, true);
  kit.box(room, [boardAt.x, boardAt.y - boardAt.height / 2 - .05, boardAt.z - .02], [boardAt.width + .2, .1, .08], darkOak, true);
  for (const side of [-1, 1]) kit.box(room, [boardAt.x + side * (boardAt.width / 2 + .05), boardAt.y, boardAt.z - .02], [.1, boardAt.height + .2, .08], darkOak, true);
  const boardArt = canvasTexture(1520, 600);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(boardAt.width, boardAt.height), new THREE.MeshBasicMaterial({ map: boardArt.texture, toneMapped: false }));
  board.position.set(boardAt.x, boardAt.y, boardAt.z);
  scene.add(board);

  // ---- The witness stand, the easel and the card over the stand ---------------------------------------------------------
  kit.box(room, [stand.x, .41, stand.z], [1.0, .2, .9], lightOak, true);
  kit.box(room, [stand.x, .88, stand.z + .43], [1.0, .75, .08], darkOak, true);
  for (const side of [-1, 1]) kit.box(room, [stand.x + side * .48, .88, stand.z + .05], [.08, .75, .8], darkOak, true);
  kit.box(room, [stand.x, 1.27, stand.z + .43], [1.06, .05, .1], brass);
  for (const side of [-1, 1]) kit.box(room, [stand.x + side * .48, 1.27, stand.z + .05], [.1, .05, .82], brass);
  kit.sign(room, "WITNESS", [stand.x, .78, stand.z + .475], .8, [oak, "#f3e7c9"]);

  const easelFrame = kit.group(room, [easel.x, 0, easel.z], easel.angle);
  for (const side of [-1, 1]) kit.box(easelFrame, [side * .62, 1.25, -.04], [.06, 1.9, .06], darkOak, true);
  kit.box(easelFrame, [0, 1.0, .02], [1.4, .05, .1], brass);
  const exhibitArt = canvasTexture(1024, 720);
  const exhibit = new THREE.Mesh(new THREE.PlaneGeometry(1.36, .96), new THREE.MeshBasicMaterial({ map: exhibitArt.texture, toneMapped: false }));
  exhibit.position.set(easel.x + Math.sin(easel.angle) * .03, 1.55, easel.z + Math.cos(easel.angle) * .03);
  exhibit.rotation.y = easel.angle;
  scene.add(exhibit);

  const bubbleArt = canvasTexture(900, 260);
  const bubble = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .49), new THREE.MeshBasicMaterial({ map: bubbleArt.texture, toneMapped: false, transparent: true }));
  bubble.position.set(stand.x - .2, 2.45, stand.z + .2);
  bubble.visible = false;
  scene.add(bubble);

  // ---- The hold tray on the counter -------------------------------------------------------------------------------------
  const wire = kit.material("#9aa3a6");
  kit.box(room, [tray.x, tray.y + .015, tray.z], [.62, .03, .42], wire, true);
  for (const side of [-1, 1]) {
    kit.box(room, [tray.x + side * .3, tray.y + .09, tray.z], [.02, .15, .42], wire, true);
    kit.box(room, [tray.x, tray.y + .09, tray.z + side * .2], [.62, .15, .02], wire, true);
  }
  kit.sign(room, "HOLD TRAY", [tray.x, tray.y + .3, tray.z - .24], .6, ["#6b2c2c", "#f3e7c9"]);
  const folderMaterial = new THREE.MeshStandardMaterial({ color: "#c8402f", roughness: .7 });
  const heldFolders = Array.from({ length: 6 }, (_, index) => {
    const folder = new THREE.Mesh(new THREE.BoxGeometry(.48, .025, .32), folderMaterial);
    folder.position.set(tray.x + (index % 2 ? .02 : -.02), tray.y + .045 + index * .028, tray.z + (index % 3 - 1) * .015);
    folder.rotation.y = (index % 3 - 1) * .08;
    folder.visible = false;
    scene.add(folder);
    return folder;
  });
  const tagArt = canvasTexture(320, 110);
  {
    const g = tagArt.canvas.getContext("2d")!;
    g.fillStyle = "#c8302b"; g.fillRect(0, 0, 320, 110);
    g.fillStyle = "#fff"; g.font = `bold 58px ${serif}`; g.fillText("+2 DAYS", 26, 76);
    tagArt.texture.needsUpdate = true;
  }
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(.42, .145), new THREE.MeshBasicMaterial({ map: tagArt.texture, toneMapped: false }));
  tag.position.set(tray.x, tray.y + .55, tray.z + .1);
  tag.visible = false;
  scene.add(tag);
  const moving = new THREE.Mesh(new THREE.BoxGeometry(.48, .025, .32), new THREE.MeshStandardMaterial({ color: "#d9c27a", roughness: .7 }));
  moving.visible = false;
  scene.add(moving);

  // ---- The signing desk -------------------------------------------------------------------------------------------------
  kit.box(room, [desk.x, .66 + floor / 2, desk.z], [.7, .06, .45], lightOak, true);
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) kit.box(room, [desk.x + dx * .3, (.66 + floor / 2) / 2 + floor / 2, desk.z + dz * .18], [.05, .66 + floor / 2 - floor, .05], darkOak, true);
  kit.sign(room, "SIGNING DESK", [desk.x, .55, desk.z + .24], .62, [oak, "#f3e7c9"]);
  const stampArt = canvasTexture(640, 400);
  // The card stands over the desk, turned toward the camera, big enough to read; it stays while the answer's result shows.
  const stampCard = new THREE.Mesh(new THREE.PlaneGeometry(.95, .59), new THREE.MeshBasicMaterial({ map: stampArt.texture, toneMapped: false }));
  stampCard.rotation.order = "YXZ";
  stampCard.rotation.y = .45;
  stampCard.rotation.x = -.2;
  stampCard.position.set(desk.x, 1.4, desk.z + .05);
  stampCard.visible = false;
  scene.add(stampCard);
  const people = new THREE.Group();
  scene.add(people);
  const signer = makePerson(kit, people, ["#2f4a6a", "#b98563", "#3a2a22"], .97, 3, 1, { body: "woman", top: "#2f4a6a", under: "#e8e2d4", trousers: "#2a2f3a", glasses: "#2a2a2a" });
  signer.person.position.set(desk.x, floor, desk.z - .45);

  // ---- The rollout map ------------------------------------------------------------------------------------------------
  kit.box(room, [map.x, map.top - .04, map.z], [map.width + .15, .08, map.depth + .15], darkOak, true);
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) kit.box(room, [map.x + dx * (map.width / 2 - .05), (map.top - .08) / 2 + .15, map.z + dz * (map.depth / 2 - .05)], [.08, map.top - .38, .08], darkOak, true);
  kit.sign(room, "ROLLOUT MAP", [map.x, .72, map.z + map.depth / 2 + .1], 1.1, [oak, "#f3e7c9"]);
  const mapArt = canvasTexture(1140, 580);
  const mapTop = new THREE.Mesh(new THREE.PlaneGeometry(map.width, map.depth), new THREE.MeshBasicMaterial({ map: mapArt.texture, toneMapped: false }));
  mapTop.rotation.x = -Math.PI / 2;
  mapTop.position.set(map.x, map.top + .005, map.z);
  scene.add(mapTop);
  const officeLamps = officeSpots.map(([u, v]) => {
    const x = map.x - map.width / 2 + u * map.width;
    const z = map.z - map.depth / 2 + v * map.depth;
    kit.cylinder(room, [x, map.top + .06, z], .16, .12, darkOak);
    const lampMesh = new THREE.Mesh(new THREE.CylinderGeometry(.065, .075, .26, 14), new THREE.MeshStandardMaterial({ color: "#2a2a2a", emissive: officeColors.dark, emissiveIntensity: 0, roughness: .4 }));
    lampMesh.position.set(x, map.top + .25, z);
    scene.add(lampMesh);
    return lampMesh;
  });

  // ---- The people who come to the stand -----------------------------------------------------------------------------------
  // Three people wait on the gallery benches and walk up when it's their turn: a licensed reviewer, an applicant, an official.
  const toStand = [v2(3.25, 1.7), v2(3.25, -.5), v2(3.9, -1.9), v2(4.6, -2.55), v2(5.35, -2.6)];
  const atStand: Stop = { at: v2(stand.x, stand.z - .1), face: v2(4.6, 2.4), via: toStand, activity: "stand", seconds: [9999, 9999] };
  const galleryStop = (x: number): Stop => ({ at: v2(x, 2.45), face: v2(x, -3), via: [...toStand].reverse().concat([v2(x, 1.75)]), activity: "sit", seconds: [9999, 9999], seat: .45 });
  const walkers = {
    reviewer: makePerson(kit, people, ["#2c4256", "#8a5a3c", "#1f1a17"], .98, 2, 1, { body: "man", top: "#2c4256", under: "#d9d4c8", trousers: "#24282f", glasses: "#2a2a2a", bag: "#5a3d2a" }),
    applicant: makePerson(kit, people, ["#b7643a", "#e0b48f", "#7a4a2a"], .96, 4, 1, { body: "woman", top: "#b7643a", trousers: "#3d4a5c", carry: "phone" }),
    official: makePerson(kit, people, ["#3d3d46", "#c69572", "#4a3a2c"], .98, 5, 1, { body: "woman", top: "#3d3d46", under: "#f0ece4", trousers: "#2e2e34" }),
  };
  const seats: Record<keyof typeof walkers, number> = { reviewer: 2.2, applicant: 3.75, official: 5.3 };
  const routines = Object.fromEntries((Object.keys(walkers) as (keyof typeof walkers)[]).map((key, index) => {
    walkers[key].person.position.y = floor;
    return [key, new Routine(walkers[key], [galleryStop(seats[key])], 0, 7 + index * 13)];
  })) as Record<keyof typeof walkers, Routine>;

  // Mae and Darius (the room's residents) work the room: Mae the hold tray and the counter, Darius the map and the board.
  const [darius, mae] = [residents[0] ?? null, residents[1] ?? null];
  const stop = (x: number, z: number, faceX: number, faceZ: number, activity: Stop["activity"], seconds: readonly [number, number] = [6, 10]): Stop =>
    ({ at: v2(x, z), face: v2(faceX, faceZ), activity, seconds });
  const spots = {
    tray: stop(tray.x, -.2, tray.x, -1.2, "work"), counter: stop(.1, -.2, .1, -1.2, "browse"),
    map: stop(3.2, .55, map.x, map.z, "browse"), board: stop(3.05, -1.5, 3.4, -3.9, "browse"),
    present: stop(4.95, -1.15, 4.8, 2.4, "talk"), presentDarius: stop(6.25, -.1, 4.8, 2.4, "talk"),
  };
  const maeRoutine = mae ? new Routine(mae, [spots.tray, spots.counter], 0, 31) : null;
  const dariusRoutine = darius ? new Routine(darius, [spots.map, spots.board], 0, 17) : null;
  type Beat = { clip: "Interact" | "PickUp_Table" | "Idle_Talking_Loop"; until: number };
  let maeBeat: Beat | null = null, dariusBeat: Beat | null = null, signerBeat: Beat | null = null;
  /** Mae takes the latest folder at the hold tray: she walks there (from presenting, if she was the speaker), then handles it. */
  let maeTask: { arrived: number | null } | null = null;
  let clock = 0, last = 0;

  // ---- Drawing --------------------------------------------------------------------------------------------------------
  function drawBoard(rows: readonly HearingRow[]) {
    const g = boardArt.canvas.getContext("2d")!;
    const { width, height } = boardArt.canvas;
    g.fillStyle = "#1e3a2a"; g.fillRect(0, 0, width, height);
    g.strokeStyle = gold; g.lineWidth = 6; g.strokeRect(14, 14, width - 28, height - 28);
    g.fillStyle = gold; g.font = `bold 42px ${serif}`;
    g.fillText("ADR-014 · THE PERMIT PILOT BRIEF", 40, 64);
    const top = 90;
    const rowHeight = (height - top - 24) / Math.max(1, rows.length);
    rows.forEach((row, index) => {
      const y = top + index * rowHeight;
      if (index % 2) { g.fillStyle = "#24442f"; g.fillRect(24, y, width - 48, rowHeight); }
      if (row.state === "viewing") { g.strokeStyle = gold; g.lineWidth = 5; g.strokeRect(26, y + 2, width - 52, rowHeight - 4); }
      g.fillStyle = row.state === "contradicted" ? "#ff8a73" : gold;
      g.font = `bold 27px ${serif}`;
      g.fillText(row.heading.toUpperCase(), 40, y + rowHeight * .68);
      g.font = `27px ${serif}`;
      const textX = 330;
      if (!row.text) { g.fillStyle = "#7f9a86"; g.fillText("—", textX, y + rowHeight * .68); return; }
      g.fillStyle = row.state === "contradicted" ? "#ffb3a3" : "#f3e7c9";
      const shown = row.text.length > 64 ? `${row.text.slice(0, 62)}…` : row.text;
      g.fillText(shown, textX, y + rowHeight * .68);
      if (row.state === "contradicted") {
        const end = Math.min(width - 260, textX + g.measureText(shown).width);
        g.strokeStyle = "#ff5a45"; g.lineWidth = 4;
        g.beginPath(); g.moveTo(textX, y + rowHeight * .55); g.lineTo(end, y + rowHeight * .55); g.stroke();
        g.fillStyle = "#c8302b"; g.fillRect(width - 250, y + 5, 216, rowHeight - 10);
        g.fillStyle = "#fff"; g.font = `bold 21px ${serif}`;
        g.fillText("DIDN'T STAND", width - 236, y + rowHeight * .66);
      }
    });
    boardArt.texture.needsUpdate = true;
  }

  /** The thing the speaker brought, as a picture with at most four words of label. */
  function drawExhibit(current: HearingScene["witness"]) {
    const g = exhibitArt.canvas.getContext("2d")!;
    const { width, height } = exhibitArt.canvas;
    g.fillStyle = "#f4ead2"; g.fillRect(0, 0, width, height);
    g.strokeStyle = oak; g.lineWidth = 10; g.strokeRect(10, 10, width - 20, height - 20);
    g.fillStyle = "#8a6a1f"; g.font = `bold 34px ${serif}`;
    if (!current) { g.fillText("THE STAND IS EMPTY", 44, 74); exhibitArt.texture.needsUpdate = true; return; }
    const ink = "#2a1d14";
    const label = (text: string, x: number, y: number, size = 40) => { g.fillStyle = ink; g.font = `bold ${size}px ${serif}`; g.fillText(text, x, y); };
    const item = current.exhibit;
    switch (item.picture) {
      case "log": {
        const longest = Math.max(item.tray, 3);
        const lettered = item.drafting !== "10 MIN";
        label(`HOLD TRAY · ${item.tray} DAYS`, 60, 170);
        g.fillStyle = "#c8402f"; g.fillRect(60, 190, Math.max(14, (width - 160) * item.tray / longest), 110);
        label(lettered ? `LETTER · ${item.drafting}` : "DRAFTING · 10 MIN", 60, 410);
        g.fillStyle = "#4a7a9a"; g.fillRect(60, 430, lettered ? (width - 160) : 22, 110);
        break;
      }
      case "file": {
        g.fillStyle = "#d9b866"; g.fillRect(140, 110, 740, 480);
        g.fillStyle = "#e8cf86"; g.fillRect(140, 80, 260, 50);
        for (let index = 0; index < 6; index += 1) {
          const x = 200 + (index % 3) * 220, y = 180 + Math.floor(index / 3) * 130;
          g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(x, y, 70, 70);
          g.strokeStyle = "#2f7a3e"; g.lineWidth = 12; g.beginPath(); g.moveTo(x + 12, y + 38); g.lineTo(x + 30, y + 58); g.lineTo(x + 62, y + 12); g.stroke();
        }
        g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.moveTo(240, 520); g.lineTo(780, 520); g.stroke();
        label("SIGNATURE", 240, 565, 32);
        break;
      }
      case "calendar": {
        label("INSPECTIONS THIS WEEK", 60, 110, 40);
        for (let day = 0; day < 5; day += 1) for (let slot = 0; slot < 3; slot += 1) {
          const x = 70 + day * 180, y = 150 + slot * 160;
          const open = day === 3 && slot === 1;
          g.fillStyle = open ? "#f8f1dc" : "#b9a98a"; g.fillRect(x, y, 160, 140);
          g.strokeStyle = open ? "#2f7a3e" : "#8a7a5a"; g.lineWidth = open ? 10 : 4; g.strokeRect(x, y, 160, 140);
        }
        label("ONE SLOT LEFT", 640, 680, 34);
        break;
      }
      case "searches": {
        for (let index = 0; index < 12; index += 1) {
          g.save(); g.translate(width / 2, height + 120); g.rotate(-.75 + index * .135);
          g.fillStyle = index % 2 ? "#fbf4e2" : "#efe2c2"; g.fillRect(-90, -620, 180, 260);
          g.strokeStyle = "#8a7a5a"; g.lineWidth = 3; g.strokeRect(-90, -620, 180, 260);
          const tabs = 1 + (index * 7) % 5;
          for (let tab = 0; tab < tabs; tab += 1) { g.fillStyle = ["#c8402f", "#4a7a9a", "#2f7a3e", "#c99a2a", "#6a4a8a"][tab]; g.fillRect(-80 + tab * 34, -650, 28, 34); }
          g.restore();
        }
        label("SEARCHES", 60, 90, 40);
        break;
      }
      case "record": {
        g.fillStyle = "#e8dcc0"; g.save(); g.translate(560, 330); g.rotate(.12); g.fillRect(-200, -150, 420, 330); g.restore();
        g.fillStyle = "#fffaf0"; g.fillRect(170, 150, 560, 380);
        g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(170, 150, 560, 380);
        label("STAGE", 210, 230, 34);
        g.font = `bold 58px ${serif}`; g.fillStyle = "#2f5a7a"; wrap(g, item.stage, 210, 320, 480, 64, 2);
        g.fillStyle = "#c9a44a"; g.fillRect(700, 130, 30, 120);
        break;
      }
      case "costs": {
        const coin = (x: number, y: number, dashed = false) => {
          g.beginPath(); g.ellipse(x, y, 90, 26, 0, 0, Math.PI * 2);
          if (dashed) { g.setLineDash([14, 10]); g.strokeStyle = "#8a6a1f"; g.lineWidth = 5; g.stroke(); g.setLineDash([]); }
          else { g.fillStyle = "#c9a44a"; g.fill(); g.strokeStyle = "#8a6a1f"; g.lineWidth = 3; g.stroke(); }
        };
        coin(300, 560);
        for (let index = 0; index < 3; index += 1) coin(300, 520 - index * 40, true);
        for (let index = 0; index < 3; index += 1) coin(720, 560 - index * 40);
        label("ROUTE A", 210, 160); label("1¢ + RETRY", 190, 220, 34);
        label("ROUTE B", 630, 160); label(`${item.b}¢`, 670, 220, 34);
        break;
      }
      case "cloud": {
        g.strokeStyle = ink; g.lineWidth = 8; g.setLineDash([24, 14]); g.strokeRect(80, 150, 420, 420); g.setLineDash([]);
        label("CITY AWS", 180, 130, 34);
        g.fillStyle = "#cfd8de";
        for (const [x, y, r] of [[700, 320, 90], [790, 290, 110], [880, 330, 85], [790, 370, 95]] as const) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = item.open ? "#fbf4e2" : "#e9dcc0"; g.fillRect(200, 260, 180, 230);
        g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(200, 260, 180, 230);
        if (!item.open) { g.fillStyle = "#6b5440"; g.fillRect(255, 350, 70, 60); g.strokeStyle = "#6b5440"; g.lineWidth = 10; g.beginPath(); g.arc(290, 350, 26, Math.PI, 0); g.stroke(); }
        label(item.open ? "PUBLIC RULES" : "RECORDS", item.open ? 150 : 210, 640, 40);
        break;
      }
      case "week": {
        const top = 140, bottom = 600, scale = (value: number) => bottom - (bottom - top) * (value - 70) / 30;
        g.fillStyle = item.accuracy < 90 ? "#c8402f" : "#2f7a3e";
        g.fillRect(380, scale(item.accuracy), 260, bottom - scale(item.accuracy));
        g.strokeStyle = ink; g.lineWidth = 6; g.setLineDash([22, 12]); g.beginPath(); g.moveTo(240, scale(90)); g.lineTo(820, scale(90)); g.stroke(); g.setLineDash([]);
        label("90%", 840, scale(90) + 14, 38);
        label(`DISPUTED · ${item.accuracy}%`, 330, 680, 42);
        break;
      }
      case "note": {
        g.fillStyle = "#fffaf0"; g.save(); g.translate(width / 2, height / 2); g.rotate(-.05); g.fillRect(-330, -230, 660, 440); g.restore();
        g.fillStyle = "#2f3a6a"; g.font = `italic bold 60px ${serif}`; wrap(g, "Why not my chatbot?", 230, 330, 600, 70, 2);
        label("RUTH", 640, 520, 36);
        break;
      }
      case "draft": {
        g.fillStyle = "#fffaf0"; g.fillRect(200, 90, 620, 560);
        g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(200, 90, 620, 560);
        label("ADR-014 · DRAFT", 250, 170, 40);
        g.fillStyle = "#b9a98a"; for (let line = 0; line < 6; line += 1) g.fillRect(250, 240 + line * 60, line === 2 ? 520 : 440 - line * 20, 18);
        g.fillStyle = "#c8402f55"; g.fillRect(240, 345, 540, 40);
        break;
      }
      case "promise": {
        g.fillStyle = "#fffaf0"; g.fillRect(220, 70, 580, 600);
        g.fillStyle = "#2f5a3c"; g.fillRect(220, 70, 580, 120);
        g.fillStyle = "#f3e7c9"; g.font = `bold 46px ${serif}`; g.fillText("NOTICE TO", 380, 125); g.fillText("THE PUBLIC", 370, 175);
        g.fillStyle = "#b9a98a"; for (let line = 0; line < 6; line += 1) g.fillRect(270, 250 + line * 62, 480 - (line % 3) * 60, 18);
        break;
      }
    }
    g.fillStyle = "#6b5440"; g.font = `italic 30px ${serif}`;
    g.fillText(current.name.slice(0, 40), 44, height - 30);
    exhibitArt.texture.needsUpdate = true;
  }

  function drawMap(names: readonly string[], states: readonly HearingOffice[], caption: string | null) {
    const g = mapArt.canvas.getContext("2d")!;
    const { width, height } = mapArt.canvas;
    g.fillStyle = "#efe3c4"; g.fillRect(0, 0, width, height);
    g.fillStyle = "#8fb3c4"; g.beginPath(); g.moveTo(width * .93, 0); g.bezierCurveTo(width * .88, height * .4, width * .99, height * .6, width * .92, height); g.lineTo(width, height); g.lineTo(width, 0); g.fill();
    g.strokeStyle = "#cdbb93"; g.lineWidth = 3;
    for (let x = 60; x < width * .9; x += 95) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 30, height); g.stroke(); }
    for (let y = 50; y < height; y += 90) { g.beginPath(); g.moveTo(0, y); g.lineTo(width * .9, y - 20); g.stroke(); }
    g.strokeStyle = oak; g.lineWidth = 8; g.strokeRect(4, 4, width - 8, height - 8);
    officeSpots.forEach(([u, v], index) => {
      const state = states[index] ?? "dark";
      const color = officeColors[state];
      g.fillStyle = state === "dark" ? "#d8c9a4" : `${color}55`;
      g.beginPath(); g.arc(u * width, v * height, 62, 0, Math.PI * 2); g.fill();
      g.strokeStyle = state === "dark" ? "#a08c64" : color; g.lineWidth = 5; g.stroke();
      g.fillStyle = "#2a1d14"; g.font = `bold 30px ${serif}`;
      const name = (names[index] ?? "").toUpperCase();
      const textWidth = g.measureText(name).width;
      g.fillText(name, Math.min(width - textWidth - 60, Math.max(14, u * width - textWidth / 2)), v * height + 98 > height - 10 ? v * height - 74 : v * height + 98);
    });
    if (caption) {
      g.font = `bold 34px ${serif}`;
      const captionWidth = g.measureText(caption).width;
      g.fillStyle = "#2a1d14cc"; g.fillRect(18, height - 70, captionWidth + 36, 54);
      g.fillStyle = "#f3e7c9"; g.fillText(caption, 36, height - 31);
    }
    mapArt.texture.needsUpdate = true;
  }

  function drawBanner(upheld: boolean) {
    const g = bannerArt.canvas.getContext("2d")!;
    const { width, height } = bannerArt.canvas;
    g.clearRect(0, 0, width, height);
    g.fillStyle = upheld ? "#2a1d14e6" : "#8c1f17e6";
    g.fillRect(0, 0, width, height);
    g.strokeStyle = gold; g.lineWidth = 8; g.strokeRect(6, 6, width - 12, height - 12);
    const text = upheld ? "IT STANDS" : "IT DOESN'T STAND";
    let size = 84;
    g.font = `bold ${size}px ${serif}`;
    while (g.measureText(text).width > width - 70 && size > 30) { size -= 4; g.font = `bold ${size}px ${serif}`; }
    g.fillStyle = upheld ? gold : "#ffffff";
    g.fillText(text, (width - g.measureText(text).width) / 2, height / 2 + size * .36);
    bannerArt.texture.needsUpdate = true;
  }

  function drawBubble(text: string, leaked: boolean) {
    const g = bubbleArt.canvas.getContext("2d")!;
    const { width, height } = bubbleArt.canvas;
    g.clearRect(0, 0, width, height);
    g.fillStyle = leaked ? "#8c1f17f0" : "#fffaf0f0";
    g.beginPath(); g.roundRect(8, 8, width - 16, height - 60, 28); g.fill();
    g.beginPath(); g.moveTo(width * .55, height - 54); g.lineTo(width * .62, height - 6); g.lineTo(width * .67, height - 54); g.fill();
    g.fillStyle = leaked ? "#ffffff" : "#2a1d14"; g.font = `bold 44px ${serif}`;
    wrap(g, `“${text}”`, 40, 76, width - 80, 52, 3);
    bubbleArt.texture.needsUpdate = true;
  }

  function drawStamp(kind: NonNullable<HearingScene["stamp"]>["kind"], reviewer: string, label?: string) {
    const g = stampArt.canvas.getContext("2d")!;
    const { width, height } = stampArt.canvas;
    g.fillStyle = "#fffaf0"; g.fillRect(0, 0, width, height);
    const color = kind === "signed" ? "#2f7a3e" : kind === "every-step" ? "#c99a2a" : "#c8302b";
    g.strokeStyle = color; g.lineWidth = 14; g.strokeRect(40, 70, width - 80, height - 140);
    g.fillStyle = color; g.font = `bold 66px ${serif}`;
    const text = label ?? (kind === "signed" ? "SIGNED" : kind === "every-step" ? "SIGNED ×4" : "NOT SIGNED");
    g.fillText(text, (width - g.measureText(text).width) / 2, 205);
    if (kind !== "unsigned") { g.font = `italic 40px ${serif}`; g.fillText(reviewer, (width - g.measureText(reviewer).width) / 2, 275); }
    stampArt.texture.needsUpdate = true;
  }

  // ---- State -----------------------------------------------------------------------------------------------------------
  let state: HearingScene | null = null;
  let boardKey = "", exhibitKey = "", mapKey = "";
  let rulingId = -1, strikeAt = -10, bannerUntil = 0, sustainedUntil = 0;
  let witnessId = -1, speakerSince = 0;
  let calledKey: keyof typeof walkers | null = null;
  let trayId = -1, trayMove: { held: boolean; from: number } | null = null;
  let stampId = -1, stampFrom = 0, stampKind: NonNullable<HearingScene["stamp"]>["kind"] = "signed";
  let bubbleId = -1;
  let askingSeat: number | null = null;

  const lookOf = (next: HearingScene | null) => next?.witness?.look ?? null;
  function apply(next: HearingScene | null) {
    state = next;
    const rows = next?.brief ?? [];
    const key = JSON.stringify(rows);
    if (key !== boardKey) { boardKey = key; drawBoard(rows); }
    const shown = next?.witness ?? null;
    const shownKey = shown ? `${shown.id}|${shown.name}|${JSON.stringify(shown.exhibit)}` : "none";
    if (shownKey !== exhibitKey) { exhibitKey = shownKey; drawExhibit(shown); }
    // A new speaker: the gallery figure for their role walks up; anyone else called goes back to sit.
    if ((shown?.id ?? -1) !== witnessId) {
      witnessId = shown?.id ?? -1;
      speakerSince = clock;
      const look = lookOf(next);
      const called = typeof look === "string" && look in walkers ? look as keyof typeof walkers : null;
      for (const name of Object.keys(walkers) as (keyof typeof walkers)[]) {
        if (name === called) routines[name].send(atStand); else routines[name].release(clock);
      }
      calledKey = called;
    }
    const officesKey = JSON.stringify([next?.offices ?? [], next?.officeNames ?? [], next?.caption ?? null]);
    if (officesKey !== mapKey) { mapKey = officesKey; drawMap(next?.officeNames ?? [], next?.offices ?? [], next?.caption ?? null); }
    officeLamps.forEach((lampMesh, index) => {
      const office = next?.offices[index] ?? "dark";
      const material = lampMesh.material as THREE.MeshStandardMaterial;
      material.emissive.set(officeColors[office]);
      material.emissiveIntensity = office === "dark" ? 0 : (office === "off" ? .5 : 1.6) * (next?.dim ? .45 : 1);
    });
    voteLights.forEach((light, index) => {
      const vote = next?.votes[index] ?? "idle";
      const material = light.material as THREE.MeshStandardMaterial;
      material.emissive.set(voteColors[vote]);
      material.emissiveIntensity = vote === "idle" ? 0 : 1.8;
    });
    // The member asking talks; the rest sit. A council member who is also the speaker (Ruth, Ben) talks too.
    const look = lookOf(next);
    const seat = next?.asking ?? (look && typeof look === "object" ? look.seat : null);
    if (seat !== askingSeat) {
      if (askingSeat !== null) seated[askingSeat].sit(.44);
      if (seat !== null && seat !== undefined) seated[seat].act("Sitting_Talking_Loop", .44);
      askingSeat = seat ?? null;
    }
    if (next?.ruling && next.ruling.id !== rulingId) {
      rulingId = next.ruling.id;
      const now = performance.now();
      strikeAt = now;
      bannerUntil = now + 2200;
      sustainedUntil = next.ruling.upheld ? 0 : now + 2600;
      lampMaterial.emissive.set(next.ruling.upheld ? gold : "#ff3b24");
      drawBanner(next.ruling.upheld);
      // A line of the brief decided it: Darius goes to read the board.
      if (next.look === "board") { dariusRoutine?.send(spots.board); dariusBeat = { clip: "Interact", until: clock + 2.4 }; }
    }
    if (!next?.ruling) { rulingId = -1; bannerUntil = 0; sustainedUntil = 0; }
    // The hold tray: the folders held so far, and the latest folder's move.
    const held = Math.min(heldFolders.length, next?.tray?.held ?? 0);
    heldFolders.forEach((folder, index) => { folder.visible = index < held - (trayMove?.held ? 1 : 0); });
    const latest = next?.tray?.latest ?? null;
    if (latest && latest.id !== trayId) {
      trayId = latest.id;
      // The folder moves a beat after the answer, once the camera has turned to the counter.
      trayMove = { held: latest.held, from: clock + 1 };
      maeRoutine?.send(spots.tray);
      maeTask = { arrived: null };
    }
    if (!latest) { trayId = -1; trayMove = null; }
    const stamp = next?.stamp ?? null;
    if (stamp && stamp.id !== stampId) {
      stampId = stamp.id;
      stampKind = stamp.kind;
      drawStamp(stamp.kind, stamp.reviewer, stamp.label);
      stampFrom = clock;
      signerBeat = { clip: "Interact", until: clock + (stamp.kind === "every-step" ? 4.8 : stamp.kind === "signed" ? 1.6 : 0) };
    }
    if (!stamp) stampId = -1;
    const card = next?.bubble ?? null;
    if (card && card.id !== bubbleId) { bubbleId = card.id; drawBubble(card.text, card.leaked); }
    bubble.visible = !!card;
    if (!card) bubbleId = -1;
    // The rollout answered: Darius goes to the map.
    if (next?.look === "map") dariusRoutine?.send(spots.map);
  }
  apply(null);

  const focusPoints = {
    stand: new THREE.Vector3(stand.x, 1.45, stand.z + .3), map: new THREE.Vector3(map.x, map.top + .2, map.z), tray: new THREE.Vector3(tray.x, tray.y + .1, tray.z + .2),
    desk: new THREE.Vector3(desk.x, 1.05, desk.z), board: new THREE.Vector3(boardAt.x, boardAt.y - .2, boardAt.z + .5), bench: new THREE.Vector3(bench.x, 1.35, bench.z),
  };

  return {
    set: (reaction: RoomReaction | null) => apply((reaction?.hearing as HearingScene | undefined) ?? null),
    focus: () => {
      if (!state) return null;
      if (state.look) return focusPoints[state.look];
      return state.witness ? focusPoints.stand : null;
    },
    zoom: 1.6,
    drivesResidents: residents.length > 0,
    staging: () => null,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      const now = performance.now();
      const since = (now - strikeAt) / 1000;
      gavel.rotation.z = since < .18 ? -.7 * (since / .18) : since < .3 ? -.7 * (1 - (since - .18) / .12) : 0;
      banner.visible = now < bannerUntil;
      lampMaterial.emissiveIntensity = now < sustainedUntil ? 2 + Math.sin(time * 12) : now < bannerUntil ? 1.4 : 0;

      // The people who come to the stand: walk up, talk while the line is fresh, stand, then walk back and sit.
      const fresh = clock - speakerSince < 3.2;
      for (const name of Object.keys(walkers) as (keyof typeof walkers)[]) {
        const routine = routines[name];
        const figure = walkers[name].person;
        const up = name === calledKey && routine.settled;
        const leaked = name === "applicant" && up && !!state?.bubble?.leaked;
        routine.update(delta, time, clock, up ? (actor: RoomResident) => {
          if (leaked) { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); figure.rotation.y += (Math.PI - .4 - figure.rotation.y) * Math.min(1, delta * 3); }
          else if (fresh || routine.since(clock) < 3) { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
          else actor.walk(0, 0);
        } : undefined);
        // Up on the stand's platform when in it; on the floor everywhere else.
        const inStand = Math.abs(figure.position.x - stand.x) < .45 && Math.abs(figure.position.z - stand.z) < .4;
        figure.position.y += ((inStand ? .51 : floor) - figure.position.y) * Math.min(1, delta * 8);
      }

      // Mae and Darius: present when it's theirs, react to answers, otherwise work their rounds.
      const look = lookOf(state);
      const beat = (current: Beat | null) => current && clock < current.until ? (actor: RoomResident) => { actor.walk(0, 0); actor.act(current.clip); } : undefined;
      if (maeRoutine) {
        if (maeTask) {
          maeRoutine.send(spots.tray);
          if (maeRoutine.settled && maeTask.arrived === null) { maeTask.arrived = clock; maeBeat = { clip: "PickUp_Table", until: clock + 2.6 }; }
          if (maeTask.arrived !== null && clock > maeTask.arrived + 2.6) maeTask = null;
        } else if (look === "mae") maeRoutine.send(spots.present);
        else if (!maeBeat || clock > maeBeat.until) maeRoutine.release(clock);
        maeRoutine.update(delta, time, clock, maeTask ? beat(maeBeat) : look === "mae" && maeRoutine.settled && clock - speakerSince < 3.4 ? "talk"
          : beat(maeBeat) ?? (look === "mae" ? "stand" : undefined));
      }
      if (dariusRoutine) {
        if (look === "darius") dariusRoutine.send(spots.presentDarius);
        else if (state?.look === "map") dariusRoutine.send(spots.map);
        else if (!dariusBeat || clock > dariusBeat.until) dariusRoutine.release(clock);
        const atMap = state?.look === "map" && dariusRoutine.settled;
        dariusRoutine.update(delta, time, clock, look === "darius" && dariusRoutine.settled && clock - speakerSince < 3.4 ? "talk"
          : atMap ? (actor: RoomResident) => { actor.walk(0, 0); actor.act("Interact"); } : beat(dariusBeat) ?? (look === "darius" ? "stand" : undefined));
      }

      // The reviewer at the signing desk works the files and stamps when a permit is decided.
      if (signerBeat && clock < signerBeat.until) { signer.walk(0, 0); signer.act("Interact"); }
      else signer.work(time * 5.5, "type");
      // The card comes up a beat after the answer and stays while its result is read; an unsigned permit slides away.
      stampCard.visible = stampId !== -1 && clock > stampFrom + .35;
      stampCard.position.z = desk.z + .05 + (stampKind === "unsigned" ? Math.min(.7, Math.max(0, clock - stampFrom - .8) * .5) : 0);

      // The latest folder: into the tray with a "+2 DAYS" tag, or back over the counter to the applicant.
      if (trayMove) {
        const t = Math.max(0, Math.min(1, (clock - trayMove.from) / 1.4));
        moving.visible = trayMove.held ? t < 1 : clock - trayMove.from < 2.8;
        if (trayMove.held) moving.position.set(tray.x, tray.y + .05 + Math.sin(t * Math.PI) * .35, tray.z + (1 - t) * .55);
        else moving.position.set(tray.x, tray.y + .06 + Math.sin(t * Math.PI) * .25, tray.z + t * 1.2);
        (moving.material as THREE.MeshStandardMaterial).color.set(trayMove.held ? "#c8402f" : "#d9c27a");
        tag.visible = trayMove.held && t > .5;
        if (trayMove.held && t >= 1) {
          const held = Math.min(heldFolders.length, state?.tray?.held ?? 0);
          heldFolders.forEach((folder, index) => { folder.visible = index < held; });
          moving.visible = false;
        }
      } else { moving.visible = false; tag.visible = false; }

      if (!state) return;
      for (let index = 0; index < officeLamps.length; index += 1) {
        if (state.offices[index] !== "failing") continue;
        (officeLamps[index].material as THREE.MeshStandardMaterial).emissiveIntensity = (1.5 + Math.sin(time * 8 + index) * .9) * (state.dim ? .45 : 1);
      }
      for (let index = 0; index < voteLights.length; index += 1) {
        if (state.votes[index] !== "against") continue;
        (voteLights[index].material as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 + Math.sin(time * 6) * .6;
      }
    },
  };
}
