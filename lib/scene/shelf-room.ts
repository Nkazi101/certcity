// Washington Avenue Printworks' proofing floor as two crews and one shelf (components/file-shelf-desk.tsx drives it
// through RoomReaction.shelf). The existing press at the back is the day crew's, on Riley's laptop; the evening crew's
// press stands beside it, on its own computer with a fresh copy of the shop's code. Between and above them, the shop's
// file shelf: six pigeonholes (the shop's CLAUDE.md, Riley's drawer, the rules folder, the Skills cabinet, the review's
// criteria and the CI job), with a note taped on each press (Riley's CLAUDE.local.md, Dana's own file) and a slip for the
// tests folders. A lamp hangs over each place a fix can reach (both presses, the billing desk, the CI kiosk) and lights
// where the latest one reached; in stage 2 they glow at half strength for the draft. The kiosk's screen shows the CI
// job's command and what it did. Sheets come off the floor green, amber when someone had to fix them up, or red into the
// reprint bin. The four people work it: the one whose card it is acts it out at their station, Riley files the fix,
// and a reprint is walked to the bin. On election week Riley walks out: his press is covered and his drawer goes dark.
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import { makePerson } from "./actors";
import { dressedFromPortrait } from "./portrait-looks";
import type { RoomResident } from "./mission-rooms";

type Station = "day" | "evening" | "billing" | "ci";
/** Every place a fix can live (lib/missions/file-shelf.ts places). */
export type ShelfPlace = "project" | "drawer" | "rules" | "skills" | "criteria" | "ci-job" | "riley-copy" | "dana-file" | "tests-folders";
export type ShelfCrew = "riley" | "lee" | "dana" | "noel";

/** The printworks proofing floor. */
export type ShelfScene = {
  /** How many fixes sit in each place. */
  filed: Readonly<Partial<Record<string, number>>>;
  /** The place the latest fix went into. */
  latest: string | null;
  /** Where the latest fix reached: the day press, the evening press, the billing desk, the CI review. */
  lit: readonly Station[];
  /** Stage 2: where the draft on the open page would reach (the lamps glow at half strength). */
  preview?: readonly Station[] | null;
  /** The sheet that just came off the floor; `id` changes with each one. */
  sheet: { id: number; station: Station; kind: "good" | "fixed" | "reprint" } | null;
  reprints: number;
  /** Election week after the handover: Riley's press is dark and his drawer has gone home with him. */
  night: boolean;
  /** The CI kiosk's screen: the job's command and what it did. */
  kiosk?: { command: string; status: string; tone: "good" | "bad" | null } | null;
  /** The card in front of the learner: where it comes up and who is acting it out. */
  current?: { station: Station; speaker: ShelfCrew } | null;
  /** What the camera frames: the card (the shelf and the press notes), a place, a station, the kiosk or the door. */
  focus?: "card" | "ci-card" | ShelfPlace | Station | "kiosk" | "door" | null;
  /** Riley is walking out for the night. */
  handover?: boolean;
  /** A day is playing on the shop's files: the crews work their presses. */
  running?: boolean;
};

const pressZ = -2.89;
const eveningX = 2.85;
const shelfAt = { x: 1.95, y: 2.65, z: -4.74, width: 2.4, height: 1.3 };
/** The notes clipped above each press's feed tray (Riley's CLAUDE.local.md, Dana's own file). */
const notesY = 2.3;
const notesZ = -1.6;
const binAt = { x: .95, z: -1.3 };
const kioskAt = { x: 5.3, z: .6 };
/** The kiosk's screen faces the room camera, which looks in from angle .78 (renderer's mission framing). */
const kioskYaw = .78;
const stationAt: Record<Station, THREE.Vector3> = {
  day: new THREE.Vector3(-.94, 2.05, pressZ + .5),
  evening: new THREE.Vector3(eveningX, 2.05, pressZ + .5),
  billing: new THREE.Vector3(1.05, 1.15, 1.5),
  ci: new THREE.Vector3(kioskAt.x, 1.7, kioskAt.z),
};
const lampColor: Record<Station, string> = { day: "#ffcf6b", evening: "#7ab8ff", billing: "#ffcf6b", ci: "#8fe3c5" };
/** The six pigeonholes, top row then bottom row. */
const cells: readonly { place: ShelfPlace; label: string; term: string }[] = [
  { place: "project", label: "SHOP'S CLAUDE.md", term: "./CLAUDE.md · every copy" },
  { place: "drawer", label: "RILEY'S DRAWER", term: "~/.claude · his laptop" },
  { place: "rules", label: "RULES FOLDER", term: ".claude/rules · paths:" },
  { place: "skills", label: "SKILLS CABINET", term: ".claude/skills" },
  { place: "criteria", label: "REVIEW CRITERIA", term: "ci/criteria.md" },
  { place: "ci-job", label: "CI JOB", term: "ci/review.sh" },
];
const columns = [1.15, 1.95, 2.75];
const rows = [2.98, 2.33];
const points: Record<ShelfPlace, readonly [number, number, number]> = {
  project: [columns[0], rows[0], -4.7], drawer: [columns[1], rows[0], -4.7], rules: [columns[2], rows[0], -4.7],
  skills: [columns[0], rows[1], -4.7], criteria: [columns[1], rows[1], -4.7], "ci-job": [columns[2], rows[1], -4.7],
  "riley-copy": [-.94, notesY + .12, notesZ], "dana-file": [eveningX, notesY + .12, notesZ], "tests-folders": [.38, 3, -4.7],
};
/** Where a place's label is pinned in the room (for RoomChoices), and which way it stands off. */
export function shelfPoint(place: ShelfPlace): readonly [number, number, number] { return points[place]; }
export const shelfSide = (place: ShelfPlace): "up" | "down" => (place === "skills" || place === "criteria" || place === "ci-job" || place === "tests-folders") ? "down" : "up";

const sheetColor = { good: "#5fae73", fixed: "#e0a43a", reprint: "#d8402b" } as const;
const v2 = (x: number, z: number) => new THREE.Vector2(x, z);
/** Where each person stands to work, and what they face. */
const spots = {
  rileyHome: v2(-.94, -1.72), shelf: v2(.95, -1.95), danaHome: v2(eveningX, -1.72), besideEvening: v2(eveningX + .85, -1.72),
  leeHome: v2(1.05, .2), noelHome: v2(6.05, .1), bin: v2(binAt.x, -.5), door: v2(-.6, 6.1), besideDana: v2(eveningX - .8, -1.72),
};
const faces = {
  rileyHome: v2(-.94, -3), shelf: v2(shelfAt.x, shelfAt.z), danaHome: v2(eveningX, -3), besideEvening: v2(eveningX, -3),
  leeHome: v2(1.05, 1.5), noelHome: v2(kioskAt.x, kioskAt.z), bin: v2(binAt.x, binAt.z), besideDana: v2(eveningX, -3),
};
const camera = v2(.9, 6);
/** The bin is the one thing on the open floor anyone could walk through: paths go round it. */
const binBox = { minX: binAt.x - .7, maxX: binAt.x + .7, minZ: binAt.z - .55, maxZ: binAt.z + .55 };
const crosses = (from: THREE.Vector2, to: THREE.Vector2) => {
  for (let step = 1; step < 20; step += 1) {
    const x = from.x + (to.x - from.x) * step / 20, z = from.y + (to.y - from.y) * step / 20;
    if (x > binBox.minX && x < binBox.maxX && z > binBox.minZ && z < binBox.maxZ) return true;
  }
  return false;
};
function route(from: THREE.Vector2, to: THREE.Vector2): THREE.Vector2[] {
  // Riley's way out goes between the two desks.
  if (to.equals(spots.door)) return [v2(-1.45, -.5), v2(-1.45, 3.2), spots.door.clone()].filter((point, at, all) => at === all.length - 1 || point.y > from.y + .05);
  if (!crosses(from, to)) return [to.clone()];
  const corners = [v2(binBox.minX - .1, binBox.minZ - .1), v2(binBox.maxX + .1, binBox.minZ - .1), v2(binBox.minX - .1, binBox.maxZ + .1), v2(binBox.maxX + .1, binBox.maxZ + .1)];
  const clear = corners.filter((corner) => !crosses(from, corner) && !crosses(corner, to));
  const best = (clear.length ? clear : corners).sort((a, b) => a.distanceTo(from) + a.distanceTo(to) - b.distanceTo(from) - b.distanceTo(to))[0];
  return [best, to.clone()];
}

type Busy = "work" | "type" | "pack" | "talk" | "interact" | "pickup" | "wait";
type Mover = { actor: RoomResident; path: THREE.Vector2[]; goal: THREE.Vector2; look: THREE.Vector2; busy: Busy; phase: number; facing: number };

/** A little canvas plane (a note on a press, a slip on the shelf, the kiosk's screen). */
function canvasPlane(scene: THREE.Scene, width: number, height: number, pixels: [number, number], at: readonly [number, number, number]) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = pixels;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  mesh.position.set(...at);
  scene.add(mesh);
  return { canvas, texture, mesh };
}

/** Wrap `text` to lines of the canvas's width. */
function wrapped(g: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > width && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export function buildShelfRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const iron = kit.material("#3f4b49");
  const wood = kit.material("#6f5136");
  // The evening crew's press, beside the day crew's (lib/scene/room-scenes.ts builds that one).
  const press = kit.group(room, [eveningX, .32, pressZ]);
  kit.box(press, [0, .67, 0], [3.04, 1.29, 1.54], iron, true);
  kit.box(press, [0, 1.42, 0], [3.24, .25, 1.68], kit.material("#3d5f8a"), true);
  kit.box(press, [0, 1.48, .8], [2.4, .105, 1.1], iron, true);
  for (const rollerZ of [-.39, -.04, .32, .67]) kit.cylinder(press, [0, 1.62, rollerZ], .24, 2.39, iron).rotation.z = Math.PI / 2;
  // The signs name each press the way the results do ("both presses", "Riley's press", "Dana's press").
  kit.sign(room, "RILEY'S PRESS · DAY CREW, HIS LAPTOP", [-.94, .62, pressZ + .79], 2.6, ["#5b4a22", "#fff1cf"]);
  kit.sign(room, "DANA'S PRESS · EVENING CREW, FRESH COPY", [eveningX, .62, pressZ + .79], 2.6, ["#23395b", "#e3efff"]);
  // The file shelf's frame on the back wall.
  kit.box(room, [shelfAt.x, shelfAt.y, shelfAt.z - .1], [shelfAt.width + .16, shelfAt.height + .16, .2], wood, true);
  kit.sign(room, "THE SHOP'S SHARED CODE", [shelfAt.x, shelfAt.y + shelfAt.height / 2 + .2, shelfAt.z], 1.9, ["#6f5136", "#fff1cf"]);
  // The reprint bin, the billing desk's sign and the CI kiosk.
  for (const [dx, dz, w, d] of [[0, -.3, .9, .06], [0, .3, .9, .06], [-.42, 0, .06, .6], [.42, 0, .06, .6]] as const) {
    kit.box(room, [binAt.x + dx, .62, binAt.z + dz], [w, .6, d], kit.material("#7a2a1d"), true);
  }
  kit.sign(room, "REPRINTS", [binAt.x, .62, binAt.z + .34], .8, ["#7a2a1d", "#ffe1d8"]);
  kit.sign(room, "BILLING DESK", [1.05, .62, 2.36], 1.2, ["#3f4b49", "#eef2df"]);
  kit.box(room, [kioskAt.x, .9, kioskAt.z], [.5, 1.2, .4], iron, true);
  // The kiosk's head turns toward the room camera, so its screen reads from across the floor.
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.14, .84, .08), new THREE.MeshStandardMaterial({ color: "#4c776a" }));
  head.position.set(kioskAt.x, 1.78, kioskAt.z + .05);
  head.rotation.y = kioskYaw;
  scene.add(head);
  kit.sign(room, "CI REVIEW", [kioskAt.x, .5, kioskAt.z + .22], .9, ["#3f4b49", "#eef2df"]);

  // The shelf's face, the notes on the presses, the tests-folder slip and the kiosk's screen.
  // Each sits a few centimetres proud of what it's fixed to: from the room camera, closer than that flickers into the
  // surface behind it (the shelf's face, the press notes and the kiosk's screen all did).
  const face = canvasPlane(scene, shelfAt.width, shelfAt.height, [960, 520], [shelfAt.x, shelfAt.y, shelfAt.z + .05]);
  // The press notes stand on a clip above each press's feed tray: lower down, on the press's face, the tray hides them
  // from the room camera.
  for (const x of [-.94, eveningX]) kit.box(room, [x, 2.0, notesZ - .03], [.04, .3, .04], iron);
  const rileyNote = canvasPlane(scene, .62, .36, [310, 180], [-.94, notesY, notesZ]);
  const danaNote = canvasPlane(scene, .62, .36, [310, 180], [eveningX, notesY, notesZ]);
  // Left of the shelf, above the proofs pinned on the wall.
  const slip = canvasPlane(scene, .5, .42, [250, 210], [.38, 3, shelfAt.z + .06]);
  const screen = canvasPlane(scene, 1.06, .76, [560, 400], [kioskAt.x + Math.sin(kioskYaw) * .07, 1.78, kioskAt.z + .05 + Math.cos(kioskYaw) * .07]);
  screen.mesh.rotation.y = kioskYaw;

  // A hanging lamp over each place a fix can reach.
  const lamps = (Object.keys(stationAt) as Station[]).map((id) => {
    const at = stationAt[id];
    const shade = new THREE.Mesh(new THREE.ConeGeometry(.26, .22, 18, 1, true), new THREE.MeshStandardMaterial({ color: "#2d3533", emissive: lampColor[id], emissiveIntensity: 0, side: THREE.DoubleSide }));
    shade.position.set(at.x, 3.05, at.z);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), new THREE.MeshStandardMaterial({ color: "#555", emissive: lampColor[id], emissiveIntensity: 0 }));
    bulb.position.set(at.x, 2.95, at.z);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1.1), new THREE.MeshStandardMaterial({ color: "#222" }));
    cord.position.set(at.x, 3.7, at.z);
    const light = new THREE.PointLight(lampColor[id], 0, 4.5, 1.6);
    light.position.set(at.x, 2.8, at.z);
    // A soft beam from the lamp down to the place it lights, so "it reached here" reads from across the room.
    const drop = 2.95 - (at.y - .55);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(.62, drop, 24, 1, true), new THREE.MeshBasicMaterial({ color: lampColor[id], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    beam.position.set(at.x, 2.95 - drop / 2, at.z);
    // Hanging lamps cast no floor shadows: from the room camera those read as floor lamps.
    for (const mesh of [shade, bulb, cord, beam]) { mesh.castShadow = false; mesh.receiveShadow = false; }
    scene.add(shade, bulb, cord, light, beam);
    return { id, shade, bulb, light, beam };
  });

  // Red sheets piling up in the bin, and the sheet in flight.
  const pile = new THREE.Mesh(new THREE.BoxGeometry(.76, 1, .5), new THREE.MeshStandardMaterial({ color: sheetColor.reprint, emissive: sheetColor.reprint, emissiveIntensity: .25 }));
  pile.position.set(binAt.x, .34, binAt.z);
  pile.visible = false;
  scene.add(pile);
  const sheetMaterial = new THREE.MeshStandardMaterial({ color: sheetColor.good, emissive: sheetColor.good, emissiveIntensity: .5, side: THREE.DoubleSide, transparent: true });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(.42, .3), sheetMaterial);
  sheet.rotation.x = -Math.PI / 2;
  sheet.visible = false;
  scene.add(sheet);

  // At night Riley's press is covered: the day crew has gone home.
  const cover = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.75, 1.85), new THREE.MeshStandardMaterial({ color: "#1b2236", roughness: .95 }));
  cover.position.set(-.94, .32 + .88, pressZ);
  cover.visible = false;
  scene.add(cover);

  // The people: Riley and Lee are the room's residents (the two you can talk to); Dana and Noel work here too.
  const people = new THREE.Group();
  scene.add(people);
  const dana = makePerson(kit, people, ["#2f4a6a", "#c48b68", "#2a211c"], .98, 3, 1, dressedFromPortrait(undefined, "Dana"));
  const noel = makePerson(kit, people, ["#5f6b3b", "#8a5a3c", "#1d1714"], 1.01, 5, 1, dressedFromPortrait(undefined, "Noel Park"));
  dana.person.position.set(spots.danaHome.x, .31, spots.danaHome.y);
  noel.person.position.set(spots.noelHome.x, .31, spots.noelHome.y);
  const mover = (actor: RoomResident, home: THREE.Vector2, look: THREE.Vector2, phase: number): Mover =>
    ({ actor, path: [], goal: home.clone(), look: look.clone(), busy: "work", phase, facing: 0 });
  const cast: Partial<Record<ShelfCrew, Mover>> = {
    dana: mover(dana, spots.danaHome, faces.danaHome, 2),
    noel: mover(noel, spots.noelHome, faces.noelHome, 3),
    ...(residents[0] ? { riley: mover(residents[0], spots.rileyHome, faces.rileyHome, 0) } : {}),
    ...(residents[1] ? { lee: mover(residents[1], spots.leeHome, faces.leeHome, 1) } : {}),
  };
  const homes: Record<ShelfCrew, keyof typeof spots> = { riley: "rileyHome", lee: "leeHome", dana: "danaHome", noel: "noelHome" };
  const owner: Record<Station, ShelfCrew> = { day: "riley", evening: "dana", billing: "lee", ci: "noel" };
  /** Send someone to a spot (by its name) to do something there once they arrive. */
  function send(who: ShelfCrew, at: keyof typeof spots | THREE.Vector2, busy: Busy, look?: THREE.Vector2) {
    const one = cast[who];
    if (!one) return;
    const goal = typeof at === "string" ? spots[at] : at;
    const facing = look ?? (typeof at === "string" ? (faces as Record<string, THREE.Vector2>)[at] : undefined) ?? camera;
    if (!one.goal.equals(goal)) { one.goal = goal.clone(); one.path = route(v2(one.actor.person.position.x, one.actor.person.position.z), goal); }
    one.look = facing.clone();
    one.busy = busy;
  }
  /** Where someone stands at a station: its owner at their own spot, anyone else beside them. */
  const standAt = (who: ShelfCrew, station: Station): keyof typeof spots => {
    if (owner[station] === who) return homes[who];
    if (station === "evening") return "besideEvening";
    return { day: "rileyHome", billing: "leeHome", ci: "noelHome", evening: "besideEvening" }[station] as keyof typeof spots;
  };
  /** Where Riley files a fix: at the shelf, at his own press (CLAUDE.local.md) or at Dana's (her own file). */
  const fileSpot = (place: string | null): keyof typeof spots => place === "riley-copy" ? "rileyHome" : place === "dana-file" ? "besideDana" : "shelf";

  let state: ShelfScene | null = null;
  let drawn = "";
  let notesDrawn = "";
  let screenDrawn = "";
  let sheetId = -1;
  let flight: { from: THREE.Vector3; to: THREE.Vector3; start: number; fade: boolean } | null = null;
  let clock = 0;
  let last = 0;
  // A beat after each sheet: who does what, and until when.
  let beat: { who: ShelfCrew | null; kind: "good" | "fixed" | "reprint"; until: number; filedAt: string | null; started: number } | null = null;
  let rileyGone = false;
  let focus: THREE.Vector3 | null = null;
  // When the lit lamps change, they flare for a moment, so a single lamp (Riley's press only) is seen at room distance.
  let litKey = "";
  let litAt = -10;

  function drawShelf(shelf: ShelfScene | null) {
    const g = face.canvas.getContext("2d")!;
    g.fillStyle = "#4a3726";
    g.fillRect(0, 0, face.canvas.width, face.canvas.height);
    const w = face.canvas.width / 3, h = face.canvas.height / 2;
    cells.forEach((cell, index) => {
      const x = (index % 3) * w + 10, y = Math.floor(index / 3) * h + 10;
      const gone = shelf?.night && !shelf.handover && cell.place === "drawer";
      g.fillStyle = gone ? "#1c1a18" : "#f3ead4";
      g.fillRect(x, y, w - 20, h - 20);
      if (shelf?.latest === cell.place) { g.strokeStyle = "#f2c14e"; g.lineWidth = 12; g.strokeRect(x + 6, y + 6, w - 32, h - 32); }
      g.fillStyle = gone ? "#8f8a80" : "#2b2620";
      g.font = "bold 30px Inter, Arial, sans-serif";
      g.fillText(cell.label, x + 18, y + 46);
      g.font = "24px Inter, Arial, sans-serif";
      g.fillStyle = gone ? "#8f8a80" : "#6b6050";
      g.fillText(gone ? "GONE HOME WITH RILEY" : cell.term, x + 18, y + 80);
      const count = Math.min(9, shelf?.filed[cell.place] ?? 0);
      for (let card = 0; card < count; card += 1) {
        g.fillStyle = gone ? "#3a3632" : ["#c2185b", "#00838f", "#e0a43a"][card % 3];
        g.fillRect(x + 18 + card * 30, y + h - 96, 24, 56);
      }
    });
    face.texture.needsUpdate = true;
  }

  function drawNote(target: ReturnType<typeof canvasPlane>, title: string, term: string, count: number, latest: boolean, dark: boolean) {
    const g = target.canvas.getContext("2d")!;
    const { width, height } = target.canvas;
    g.fillStyle = dark ? "#1c1a18" : "#fff4c2";
    g.fillRect(0, 0, width, height);
    if (latest && !dark) { g.strokeStyle = "#f2c14e"; g.lineWidth = 14; g.strokeRect(7, 7, width - 14, height - 14); }
    g.fillStyle = dark ? "#8f8a80" : "#2b2620";
    g.font = "bold 30px Inter, Arial, sans-serif";
    wrapped(g, dark ? "GONE HOME" : title, width - 36).slice(0, 2).forEach((line, at) => g.fillText(line, 18, 46 + at * 34));
    g.font = "22px Inter, Arial, sans-serif";
    g.fillStyle = dark ? "#6b665e" : "#6b6050";
    g.fillText(term, 18, height - 50);
    for (let card = 0; card < Math.min(6, count); card += 1) { g.fillStyle = dark ? "#3a3632" : ["#c2185b", "#00838f", "#e0a43a"][card % 3]; g.fillRect(18 + card * 26, height - 34, 20, 22); }
    target.texture.needsUpdate = true;
  }

  function drawScreen(kiosk: ShelfScene["kiosk"]) {
    const g = screen.canvas.getContext("2d")!;
    const { width, height } = screen.canvas;
    // From across the room the screen reads as its colour (red for a stuck or wrong review, green for a good one, amber
    // for one to look at), with the status in large type; the command line is for a closer look.
    const tone = kiosk ? kiosk.tone : null;
    g.fillStyle = !kiosk ? "#0e1715" : tone === "good" ? "#123d27" : tone === "bad" ? "#4a1612" : "#3d3112";
    g.fillRect(0, 0, width, height);
    g.fillStyle = "#8fe3c5";
    g.font = "bold 24px Inter, Arial, sans-serif";
    g.fillText("CI REVIEW · ci/review.sh", 20, 40);
    if (!kiosk) {
      g.fillStyle = "#5d7a70";
      g.font = "22px Menlo, monospace";
      g.fillText("idle", 20, 86);
    } else {
      g.fillStyle = "#d7e7e1";
      g.font = "22px Menlo, monospace";
      wrapped(g, `$ ${kiosk.command}`, width - 40).slice(0, 3).forEach((line, at) => g.fillText(line, 20, 82 + at * 28));
      g.fillStyle = tone === "good" ? "#7be39a" : tone === "bad" ? "#ff7a68" : "#f2c14e";
      g.font = "bold 44px Inter, Arial, sans-serif";
      wrapped(g, kiosk.status.toUpperCase(), width - 40).slice(0, 3).forEach((line, at, all) => g.fillText(line, 20, height - 24 - (all.length - 1 - at) * 50));
    }
    screen.texture.needsUpdate = true;
  }

  const focusAt = (key: NonNullable<ShelfScene["focus"]>): THREE.Vector3 => {
    switch (key) {
      case "card": return new THREE.Vector3(1.1, 2.05, -3.3);
      case "day": return new THREE.Vector3(-.6, 1.5, -1.9);
      case "evening": return new THREE.Vector3(2.5, 1.5, -1.9);
      case "billing": return new THREE.Vector3(1.05, 1.2, .6);
      case "ci": case "kiosk": return new THREE.Vector3(4.8, 1.55, .5);
      // A CI card: the CI job's cell on the shelf and the kiosk whose screen shows the job, both in frame.
      case "ci-card": return new THREE.Vector3(3.9, 1.9, -1.7);
      case "door": return new THREE.Vector3(-1.1, 1.4, 1.2);
      default: { const [x, y, z] = points[key]; return new THREE.Vector3(x, Math.min(y, 2.4), z + 1.4); }
    }
  };

  function apply(shelf: ShelfScene | null) {
    state = shelf;
    cover.visible = !!shelf?.night && !shelf.handover;
    const key = shelf ? JSON.stringify([shelf.filed, shelf.latest, shelf.night && !shelf.handover]) : "none";
    if (key !== drawn) { drawn = key; drawShelf(shelf); }
    const notes = shelf ? JSON.stringify([shelf.filed["riley-copy"], shelf.filed["dana-file"], shelf.filed["tests-folders"], shelf.latest, shelf.night && !shelf.handover]) : "none";
    if (notes !== notesDrawn) {
      notesDrawn = notes;
      drawNote(rileyNote, "RILEY'S COPY", "CLAUDE.local.md", shelf?.filed["riley-copy"] ?? 0, shelf?.latest === "riley-copy", !!shelf?.night && !shelf.handover);
      drawNote(danaNote, "DANA'S OWN FILE", "~/.claude/CLAUDE.md", shelf?.filed["dana-file"] ?? 0, shelf?.latest === "dana-file", false);
      drawNote(slip, "IN EACH TESTS FOLDER", "tests/CLAUDE.md", shelf?.filed["tests-folders"] ?? 0, shelf?.latest === "tests-folders", false);
    }
    const kiosk = JSON.stringify(shelf?.kiosk ?? null);
    if (kiosk !== screenDrawn) { screenDrawn = kiosk; drawScreen(shelf?.kiosk ?? null); }
    const reprints = Math.min(16, shelf?.reprints ?? 0);
    pile.visible = reprints > 0;
    pile.scale.y = Math.max(.02, reprints * .028);
    pile.position.y = .34 + pile.scale.y / 2;
    if (shelf?.sheet && shelf.sheet.id !== sheetId) {
      sheetId = shelf.sheet.id;
      const from = stationAt[shelf.sheet.station].clone();
      const kind = shelf.sheet.kind;
      sheetMaterial.color.set(sheetColor[kind]);
      sheetMaterial.emissive.set(sheetColor[kind]);
      const to = kind === "reprint" ? new THREE.Vector3(binAt.x, .34 + pile.scale.y + .05, binAt.z) : from.clone().add(new THREE.Vector3(0, .9, .4));
      flight = { from, to, start: performance.now(), fade: kind !== "reprint" };
      sheet.visible = true;
      // Whoever works that station handles the sheet (Dana covers Riley's press once he has gone home).
      const worker = owner[shelf.sheet.station] === "riley" && (shelf.night || rileyGone) ? "dana" : owner[shelf.sheet.station];
      beat = { who: worker, kind, until: clock + (kind === "reprint" ? 4.5 : 2.2), filedAt: shelf.running ? null : shelf.latest, started: clock };
    }
    if (!shelf?.sheet) { sheet.visible = false; sheetId = -1; flight = null; beat = null; }
    if (!shelf?.night) rileyGone = false;
    plan();
    focus = shelf ? focusAt(shelf.focus ?? (shelf.current ? "card" : shelf.sheet ? shelf.sheet.station : "card")) : null;
  }

  /** Decide where everyone should be and what they're doing, from the scene and the beat after the latest sheet. Each
   *  person gets one assignment per call, so someone mid-walk is never turned round by an earlier default. */
  function plan() {
    const shelf = state;
    const want: Partial<Record<ShelfCrew, [keyof typeof spots, Busy, THREE.Vector2?]>> = {};
    const assign = (who: ShelfCrew, at: keyof typeof spots, busy: Busy, look?: THREE.Vector2) => { want[who] = [at, busy, look]; };
    if (shelf?.current) {
      // The one whose card it is acts it out at its station; Riley comes to the shelf and waits, turned to you.
      const { speaker, station } = shelf.current;
      if (speaker !== "riley" && !shelf.night) assign("riley", "shelf", "wait", camera);
      assign(speaker, standAt(speaker, station), speaker === "riley" ? "talk" : speaker === "dana" ? "pack" : "type");
    } else if (shelf && beat && clock < beat.until) {
      // Riley files the fix where it went; the sheet's worker lifts it, fixes it up by hand, or walks it to the bin.
      if (beat.filedAt && !shelf.night) assign("riley", fileSpot(beat.filedAt), "interact");
      if (beat.who) assign(beat.who, beat.kind === "reprint" ? "bin" : homes[beat.who], beat.kind === "reprint" ? "interact" : beat.kind === "good" ? "pickup" : "pack");
    } else if (shelf?.sheet && !shelf.running && !shelf.night) {
      // While the result is read Riley stays by what he filed, turned to you.
      assign("riley", fileSpot(shelf.latest), "wait", camera);
    }
    // Riley's night: he walks out between the desks, and is gone until the night is over.
    if (shelf?.night) {
      if (!shelf.handover) rileyGone = true;
      assign("riley", "door", "wait", camera);
    }
    for (const who of Object.keys(cast) as ShelfCrew[]) {
      if (who === "riley" && rileyGone) continue;
      const [at, busy, look] = want[who] ?? [homes[who], "work"];
      send(who, at, busy, look);
    }
  }

  apply(null);

  function step(one: Mover, delta: number, time: number) {
    const body = one.actor.person;
    const at = v2(body.position.x, body.position.z);
    const target = one.path[0];
    if (target) {
      const dx = target.x - at.x, dz = target.y - at.y;
      const distance = Math.hypot(dx, dz);
      if (distance < .05) { one.path.shift(); return; }
      const move = Math.min(distance, 1.9 * delta);
      body.position.x += dx / distance * move;
      body.position.z += dz / distance * move;
      one.facing = Math.atan2(dx, dz);
      one.actor.walk(time * 9 + one.phase, 1);
    } else {
      one.facing = Math.atan2(one.look.x - at.x, one.look.y - at.y);
      const t = time * 2.6 + one.phase;
      switch (one.busy) {
        case "talk": one.actor.act("Idle_Talking_Loop"); break;
        case "interact": one.actor.act("Interact"); break;
        case "pickup": one.actor.act("PickUp_Table"); break;
        case "pack": one.actor.work(t * 1.4, "pack"); break;
        case "type": one.actor.work(t * 1.6, "type"); break;
        case "wait": if (Math.floor(time / 3.2 + one.phase) % 3 === 0) one.actor.act("Idle_Talking_Loop"); else one.actor.walk(0, 0); break;
        default:
          // Between moves everyone keeps working, looking up and chatting now and then.
          if (Math.floor(time / 4.1 + one.phase * 1.7) % 4 === 0) one.actor.act("Idle_Talking_Loop");
          else one.actor.work(t, one === cast.lee || one === cast.noel ? "type" : one === cast.dana ? "pack" : "general");
      }
    }
    const turn = Math.atan2(Math.sin(one.facing - body.rotation.y), Math.cos(one.facing - body.rotation.y));
    body.rotation.y += turn * Math.min(1, delta * 8);
  }

  return {
    set: (shelf: ShelfScene | null) => apply(shelf),
    focus: () => focus,
    zoom: 1.5,
    drivesResidents: residents.length > 0,
    // Riley steps out of the room for election night (the interior hides its own copy of him while he's gone).
    staging: () => rileyGone ? "Riley James" : null,
    update(time: number) {
      const delta = last ? Math.min(.1, time - last) : 0;
      last = time;
      clock = time;
      // A beat that has run its course hands everyone back to their plan.
      if (beat && time >= beat.until) { beat = null; plan(); }
      for (const one of Object.values(cast)) if (one) step(one, delta, time);
      // Riley reaches the door: he's gone for the night.
      const riley = cast.riley;
      if (riley && state?.night && state.handover && !rileyGone && !riley.path.length && riley.actor.person.position.distanceTo(new THREE.Vector3(spots.door.x, riley.actor.person.position.y, spots.door.y)) < .2) rileyGone = true;
      if (riley) {
        riley.actor.person.visible = !rileyGone;
        if (!rileyGone && !state?.night && riley.actor.person.position.z > 4) { riley.actor.person.position.set(spots.rileyHome.x, .31, spots.rileyHome.y); riley.path = []; }
      }
      const lit = JSON.stringify(state?.lit ?? []);
      if (lit !== litKey) { litKey = lit; litAt = time; }
      const flare = 1 + Math.max(0, 1 - (time - litAt) / 1.6) * .9;
      const single = (state?.lit.length ?? 0) === 1 ? 1.35 : 1;
      for (const lamp of lamps) {
        const dark = !!state?.night && lamp.id === "day";
        const on = !!state?.lit.includes(lamp.id) && !dark;
        const half = !on && !!state?.preview?.includes(lamp.id) && !dark;
        const level = on ? single * flare : half ? .45 : 0;
        const glow = level ? (1.6 + Math.sin(time * 5) * .2) * level : 0;
        (lamp.shade.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.1 * level;
        (lamp.bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = 2 * level;
        lamp.light.intensity = level ? 3.2 * level + glow : 0;
        (lamp.beam.material as THREE.MeshBasicMaterial).opacity = level ? (.16 + Math.sin(time * 5) * .03) * level : 0;
        (lamp.shade.material as THREE.MeshStandardMaterial).color.set(level ? lampColor[lamp.id] : "#2d3533");
      }
      if (flight) {
        const t = Math.min(1, (performance.now() - flight.start) / 800);
        sheet.position.lerpVectors(flight.from, flight.to, t);
        sheet.position.y += Math.sin(t * Math.PI) * .6;
        sheet.rotation.z = t * Math.PI * 1.5;
        sheetMaterial.opacity = flight.fade ? 1 - Math.max(0, t - .6) / .4 : 1;
        if (t >= 1) { flight = null; sheet.visible = false; }
      }
    },
  };
}
