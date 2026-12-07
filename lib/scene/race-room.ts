// Ballpark Village's plaza assistant review table as a ballpark (components/race-desk.tsx drives it through
// RoomReaction.race, typed RaceScene in lib/missions/plaza-race.ts). Behind the review table (the market desk at
// (1.1, −1.2)) stands the plaza's big screen on a steel frame: deep navy, white block numerals, ballpark red. It shows a
// race between two versions (an A/B test) as two lines (the live version in white, the new one in red) whose lead wobbles
// day by day, with the weekend's field-green band and a checkered line at the planned size on Sunday; or a release test as
// a line score, topic by topic. In front of the review table: the judges' table, eight answers with the grading model's
// paddle raised behind the staff's (they match or clash), an agreement bar on its front edge with the agreed level
// notched, and a balance that leans toward LONG answers (or, side by side, toward the answer shown FIRST); a grading model
// measured on its old model carries an OLD MODEL tag and an empty bar for the new one. Front right: the prompt rail (time,
// venue guide, the reuse mark, question as blocks that slide into their new order), the sealed cache crate that lights
// when the guide is reused, and the overnight batch bin beside the live tray. Front left: the stopwatch tower (red over
// 2 s) and the guest kiosk. A siren on the screen frame flashes when a worse change reaches guests.
// The people work the mission (drivesResidents): Jordan (residents[0]) brings the races, slow first words and guests, Ana
// (residents[1]) the release tests, grading models, the bill and the overnight reports. Whoever brings a plan walks to its
// instrument and works it; the other keeps working at their desk. A right call earns a nod to the camera; a worse change
// turns both to the siren, and a guest walks up to the kiosk, gets a long wrong answer and walks off. A guest at the
// kiosk walks up and waits, leans in while the words stream, or walks off from a blank screen. On game weekend two more
// guests queue there.
// The market room's furniture (lib/scene/mission-interior.ts, case "market"): desks at (−4.3, −1.2), (1.1, −1.2) and
// (4.7, 1.55), each 3.2 × 1.35; a shelf at (−4.9, −4.02); stall awnings on posts at x −5.85 and 6.06 (z −2.88 to −0.66),
// their canvas reaching x 4.87 to 7.25 at y 3.1 to 3.45 (this room takes the right-hand one down: it hid the screen's
// lower right); crates at (5.86, −.13) and (4.96, −.39). Jordan starts at
// (−1.37, −.47) and Ana at (2.45, .13); every walk goes round the desks and tables by waypoints.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import type { RoomReaction } from "./room-reactions";
import { Routine } from "./routine";
import type { Activity, Stop } from "./routine";
import type { Block, Board, Instrument, RaceScene } from "../missions/plaza-race";

export type { RaceScene };

const navy = "#0d1b3d";
const navyDeep = "#07112a";
const chalk = "#f5f3ea";
const red = "#d0202f";
const green = "#2f8f4e";
const amber = "#f2b134";
const turn = .2;
const floor = .31;

const screenAt = new THREE.Vector3(2.6, 2.55, -3.75);
const screenSize = { w: 4.4, h: 2.5 };
const table = { x: .7, z: 2.0, w: 3.4, d: .8, top: .98 };
const rail = { x: 4.65, z: 3.55, y: 1.12, from: 3.45, to: 5.95 };
const crateAt = new THREE.Vector3(6.85, 0, 3.35);
const bins = { x: 2.85, z: 3.75 };
const watchAt = new THREE.Vector3(-1.95, 0, 3.4);
const kioskAt = new THREE.Vector3(-.55, 0, 3.95);

/** Where the light sits over each instrument. */
const lightPoints: Record<Instrument, THREE.Vector3> = {
  box: new THREE.Vector3(2.6, 3.4, -2.6), race: new THREE.Vector3(2.6, 3.4, -2.6), table: new THREE.Vector3(.7, 2.6, 2.6),
  layout: new THREE.Vector3(5.2, 2.5, 4.1), bins: new THREE.Vector3(2.85, 2.2, 4.2), watch: new THREE.Vector3(-1.6, 3.0, 4.2), kiosk: new THREE.Vector3(-.5, 2.4, 4.6),
};
/** Where the camera looks for each instrument: its middle, with whoever works it. */
const cameraPoints: Record<Instrument, THREE.Vector3> = {
  // The screen stands tall at the back: look a little above its middle, so its header row clears the place label at the
  // top of the view and the whole board sits in the room's strip.
  box: new THREE.Vector3(2.4, 2.8, -3.5), race: new THREE.Vector3(2.4, 2.8, -3.5), table: new THREE.Vector3(.5, 1.3, 1.9),
  // Between the rail and the cache crate's REUSED gauge, so both sit in the room's strip above the box.
  layout: new THREE.Vector3(5.5, 1.1, 3.5), bins: new THREE.Vector3(3.3, 1.0, 3.5), watch: new THREE.Vector3(-1.6, 2.0, 3.3), kiosk: new THREE.Vector3(-.6, 1.4, 4.2),
};
const overview = new THREE.Vector3(1.6, 1.5, .2);

/** A point just above each instrument, for the label that names where a plan lands (components/race-desk.tsx). */
export function raceFlagPoint(at: Instrument): [number, number, number] {
  switch (at) {
    // Beside the frame's left leg, half way up: above the screen the label would leave the top of the view.
    case "box": case "race": return [screenAt.x - Math.cos(turn) * (screenSize.w / 2 + .3), screenAt.y - .3, screenAt.z + Math.sin(turn) * (screenSize.w / 2 + .3) + .2];
    case "table": return [table.x - .6, table.top + 1.1, table.z - .1];
    case "layout": return [rail.x, rail.y + 1.0, rail.z];
    case "bins": return [bins.x, 1.25, bins.z];
    // Left of the dial, not above it, where the label would meet the top of the view.
    case "watch": return [watchAt.x - .75, 3.0, watchAt.z];
    case "kiosk": return [kioskAt.x, 2.7, kioskAt.z];
  }
}

function canvasPlane(width: number, height: number, px: number, py: number) {
  const canvas = document.createElement("canvas");
  canvas.width = px;
  canvas.height = py;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, transparent: true }));
  return { canvas, texture, mesh, g: canvas.getContext("2d")! };
}

const lamp = (radius: number, emissive: string) =>
  new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), new THREE.MeshStandardMaterial({ color: "#2a2a2a", emissive, emissiveIntensity: 0 }));

/** A sign that can be shown and hidden (kit.sign adds its panel as the parent's last child). */
function toggledSign(kit: ModelKit, parent: THREE.Object3D, text: string, position: [number, number, number], width: number, palette: [string, string]) {
  kit.sign(parent, text, position, width, palette);
  return parent.children[parent.children.length - 1];
}

export function buildRaceRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  // The market's right-hand stall (lib/scene/room-scenes.ts `market`: two posts at x 6.06, its striped awning and valance
  // at y 3.1–3.45) stands between the camera and the big screen's lower right, where the race's weekend and the release
  // test's scores are drawn. Take it down before the interior is batched; the left-hand stall stays.
  for (const child of [...room.children]) {
    const { x, y, z } = child.position;
    if (Math.abs(x - 6.06) < .01 && y > 1.5 && z > -3.2 && z < -.3) child.removeFromParent();
  }
  const steel = kit.material("#2c3440");
  const navyMat = kit.material(navy);
  const wood = kit.material("#7a5636");
  const sod = kit.material("#2f6b3f");
  const signNavy: [string, string] = [navy, chalk];
  const signRed: [string, string] = [red, chalk];
  const signGreen: [string, string] = [green, chalk];

  // ---- The big screen on its frame ----------------------------------------------------------------------------------
  const frame = kit.group(room, [screenAt.x, 0, screenAt.z], turn);
  for (const dx of [-screenSize.w / 2 - .22, screenSize.w / 2 + .22]) {
    kit.box(frame, [dx, 1.95, -.05], [.2, 3.9, .2], steel);
    kit.box(frame, [dx, floor + .03, .15], [.5, .06, .7], steel);
  }
  kit.box(frame, [0, screenAt.y, -.12], [screenSize.w + .3, screenSize.h + .3, .14], navyMat, true);
  kit.box(frame, [0, screenAt.y + screenSize.h / 2 + .38, -.08], [screenSize.w + .64, .46, .16], kit.material(red), true);
  kit.sign(frame, "BALLPARK VILLAGE · PLAZA SCREEN", [0, screenAt.y + screenSize.h / 2 + .38, .01], 3.4, signRed);
  const screen = canvasPlane(screenSize.w, screenSize.h, 1024, 580);
  screen.mesh.position.set(screenAt.x + Math.sin(turn) * .01, screenAt.y, screenAt.z + Math.cos(turn) * .01);
  screen.mesh.rotation.y = turn;
  scene.add(screen.mesh);
  const siren = lamp(.16, "#ff2a2a");
  siren.position.set(screenAt.x + Math.cos(turn) * (screenSize.w / 2 + .22), 4.02, screenAt.z - Math.sin(turn) * (screenSize.w / 2 + .22));
  scene.add(siren);

  // ---- The judges' table ----------------------------------------------------------------------------------------------
  kit.box(room, [table.x, table.top, table.z], [table.w, .08, table.d], wood, true);
  for (const dx of [-table.w / 2 + .12, table.w / 2 - .12]) for (const dz of [-table.d / 2 + .1, table.d / 2 - .1]) kit.box(room, [table.x + dx, (table.top + floor) / 2, table.z + dz], [.08, table.top - floor, .08], steel);
  kit.box(room, [table.x, table.top - .2, table.z + table.d / 2 - .01], [table.w, .34, .03], navyMat);
  kit.sign(room, "JUDGE", [table.x - table.w / 2 - .02, 1.75, table.z - .2], .7, signNavy);
  kit.sign(room, "STAFF", [table.x - table.w / 2 - .02, 1.28, table.z + .25], .7, signGreen);
  const paddleXs = Array.from({ length: 8 }, (_, index) => table.x - 1.4 + index * .4);
  const paddles = paddleXs.map((x) => {
    const make = (z: number, y: number) => {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, y - table.top, 6), new THREE.MeshStandardMaterial({ color: "#c9b48a" }));
      stick.position.set(x, (y + table.top) / 2, z);
      scene.add(stick);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .03, 20), new THREE.MeshStandardMaterial({ color: chalk, emissive: "#000000", emissiveIntensity: .35 }));
      disc.rotation.x = Math.PI / 2;
      disc.position.set(x, y, z);
      scene.add(disc);
      return disc;
    };
    const judge = make(table.z - .2, 1.62);
    const staff = make(table.z + .22, 1.28);
    const clash = new THREE.Mesh(new THREE.BoxGeometry(.04, .3, .04), new THREE.MeshStandardMaterial({ color: red, emissive: red, emissiveIntensity: 1.2 }));
    clash.position.set(x, 1.45, table.z + .01);
    clash.rotation.x = .9;
    clash.visible = false;
    scene.add(clash);
    return { judge, staff, clash };
  });
  // The agreement bar along the table's front edge, with the agreed level notched.
  const barLength = table.w - .3;
  const barLeft = table.x - barLength / 2;
  const barY = table.top - .2;
  const barZ = table.z + table.d / 2 + .02;
  const agreeFill = new THREE.Mesh(new THREE.BoxGeometry(1, .18, .02), new THREE.MeshStandardMaterial({ color: red, emissive: red, emissiveIntensity: .6 }));
  agreeFill.position.set(barLeft, barY, barZ);
  scene.add(agreeFill);
  kit.box(room, [barLeft + barLength * .85, barY, barZ + .02], [.04, .3, .02], kit.material(amber));
  kit.sign(room, "AGREEMENT", [table.x + table.w / 2 - .5, barY - .27, barZ], .7, signNavy);
  // Measured on the old model: a tag on the bar, and an empty bar under it for the new model nobody has measured.
  const drift = new THREE.Group();
  scene.add(drift);
  toggledSign(kit, drift, "MEASURED ON OLD MODEL", [barLeft + .75, barY + .22, barZ + .03], 1.3, [amber, navy]);
  const emptyBar = new THREE.Mesh(new THREE.BoxGeometry(barLength, .14, .02), new THREE.MeshStandardMaterial({ color: "#1d2433", emissive: "#000", emissiveIntensity: 0 }));
  emptyBar.position.set(table.x, barY - .48, barZ + .01);
  drift.add(emptyBar);
  toggledSign(kit, drift, "NEW MODEL: NOT MEASURED", [table.x - .6, barY - .48, barZ + .03], 1.5, signRed);
  drift.visible = false;
  // The gate lamp: green while the grading model decides, amber while it advises, red when it decides unchecked.
  kit.box(room, [table.x + table.w / 2 - .22, table.top + .25, table.z - .25], [.06, .45, .06], steel);
  const gateLamp = lamp(.11, amber);
  gateLamp.position.set(table.x + table.w / 2 - .22, table.top + .52, table.z - .25);
  scene.add(gateLamp);
  kit.sign(room, "GATE", [table.x + table.w / 2 - .22, table.top + .75, table.z - .22], .5, signNavy);
  // The balance, left of the table: it leans toward LONG answers, or side by side toward the answer shown FIRST.
  const balanceAt = new THREE.Vector3(-1.55, 0, 2.05);
  kit.box(room, [balanceAt.x, .9, balanceAt.z], [.08, 1.2, .08], steel);
  kit.box(room, [balanceAt.x, floor + .03, balanceAt.z], [.5, .06, .5], steel);
  const beam = new THREE.Group();
  beam.position.set(balanceAt.x, 1.55, balanceAt.z);
  scene.add(beam);
  beam.add(new THREE.Mesh(new THREE.BoxGeometry(1.0, .05, .06), new THREE.MeshStandardMaterial({ color: "#b8bcc4" })));
  const pans = [-.48, .48].map((dx, index) => {
    const pan = new THREE.Group();
    pan.position.set(dx, -.25, 0);
    beam.add(pan);
    pan.add(new THREE.Mesh(new THREE.CylinderGeometry(.16, .12, .05, 16), new THREE.MeshStandardMaterial({ color: index ? red : "#d7d9de" })));
    const length = toggledSign(kit, pan, index ? "LONG" : "SHORT", [0, -.14, .17], .4, index ? signRed : signNavy);
    const order = toggledSign(kit, pan, index ? "FIRST" : "SECOND", [0, -.14, .17], .4, index ? signRed : signNavy);
    order.visible = false;
    return { pan, length, order };
  });

  // ---- The prompt rail, the sealed crate and the bins ------------------------------------------------------------------
  kit.box(room, [rail.x, rail.y - .05, rail.z], [rail.to - rail.from + .4, .06, .42], steel, true);
  for (const dx of [rail.from - .1, rail.to + .1]) kit.box(room, [dx, (rail.y + floor) / 2, rail.z], [.08, rail.y - floor, .08], steel);
  kit.sign(room, "PROMPT · IN ORDER SENT", [rail.x, rail.y - .3, rail.z + .23], 1.6, signNavy);
  const blockSpec: Record<Block, { width: number; color: string; text: string; palette: [string, string]; height: number }> = {
    timestamp: { width: .42, color: amber, text: "TIME", palette: [amber, navy], height: .32 },
    guide: { width: 1.1, color: navy, text: "VENUE GUIDE 12,000", palette: signNavy, height: .42 },
    breakpoint: { width: .1, color: red, text: "", palette: signRed, height: .8 },
    question: { width: .42, color: chalk, text: "GUEST Q", palette: [chalk, navy], height: .32 },
  };
  const blocks = (Object.keys(blockSpec) as Block[]).map((id) => {
    const spec = blockSpec[id];
    const group = new THREE.Group();
    scene.add(group);
    const body = new THREE.Mesh(new THREE.BoxGeometry(spec.width, spec.height, .3), new THREE.MeshStandardMaterial({ color: spec.color, roughness: .6 }));
    body.position.y = spec.height / 2;
    group.add(body);
    if (spec.text) kit.sign(group, spec.text, [0, spec.height / 2, .16], Math.min(spec.width - .04, 1.0), spec.palette);
    else {
      // The reuse mark (the cache breakpoint): a red post with a flag that says what it is.
      const flag = new THREE.Mesh(new THREE.BoxGeometry(.4, .2, .02), new THREE.MeshStandardMaterial({ color: red }));
      flag.position.set(.21, spec.height - .1, 0);
      group.add(flag);
      kit.sign(group, "REUSE", [.21, spec.height - .1, .02], .36, signRed);
    }
    group.position.set(rail.from, rail.y, rail.z);
    return { id, group, body, width: spec.width, x: rail.from };
  });
  // The sealed cache crate and its reuse gauge.
  kit.box(room, [crateAt.x, .62, crateAt.z], [.9, .62, .7], kit.material("#8a6a44"), true);
  kit.box(room, [crateAt.x, .96, crateAt.z], [.96, .06, .76], kit.material("#6c5034"));
  kit.sign(room, "CACHE", [crateAt.x, .62, crateAt.z + .36], .7, signNavy);
  const seal = new THREE.Mesh(new THREE.BoxGeometry(.98, .07, .08), new THREE.MeshStandardMaterial({ color: "#333", emissive: "#5fe08a", emissiveIntensity: 0 }));
  seal.position.set(crateAt.x, 1.0, crateAt.z + .34);
  scene.add(seal);
  kit.box(room, [crateAt.x + .62, 1.0, crateAt.z], [.1, 1.4, .1], steel);
  const reuseFill = new THREE.Mesh(new THREE.BoxGeometry(.14, 1, .14), new THREE.MeshStandardMaterial({ color: green, emissive: green, emissiveIntensity: .8 }));
  reuseFill.position.set(crateAt.x + .62, .35, crateAt.z + .02);
  scene.add(reuseFill);
  kit.sign(room, "REUSED", [crateAt.x + .62, 1.85, crateAt.z + .05], .55, signGreen);
  // The overnight batch bin and the live tray.
  kit.box(room, [bins.x - .45, .5, bins.z], [.75, .38, .55], navyMat, true);
  kit.box(room, [bins.x + .45, .5, bins.z], [.75, .38, .55], kit.material("#5a2026"), true);
  kit.sign(room, "BATCH · ½", [bins.x - .45, .5, bins.z + .29], .7, signNavy);
  kit.sign(room, "LIVE · FULL", [bins.x + .45, .5, bins.z + .29], .7, signRed);
  const envelope = new THREE.BoxGeometry(.5, .05, .34);
  const stacks = [0, 1].map((side) => Array.from({ length: 5 }, (_, index) => {
    const mesh = new THREE.Mesh(envelope, new THREE.MeshStandardMaterial({ color: side ? "#ffd9d4" : "#dfe6f7" }));
    mesh.position.set(bins.x + (side ? .45 : -.45), .72 + index * .06, bins.z);
    mesh.rotation.y = (index % 2 ? .1 : -.08);
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  }));

  // ---- The stopwatch tower and the kiosk ---------------------------------------------------------------------------
  kit.box(room, [watchAt.x, 1.55, watchAt.z], [.18, 2.5, .18], steel);
  kit.box(room, [watchAt.x, floor + .03, watchAt.z], [.7, .06, .7], steel);
  kit.box(room, [watchAt.x, 3.0, watchAt.z - .06], [1.25, 1.25, .1], navyMat, true);
  const dial = canvasPlane(1.1, 1.1, 512, 512);
  dial.mesh.position.set(watchAt.x, 3.0, watchAt.z + .01);
  dial.mesh.rotation.y = .35;
  scene.add(dial.mesh);
  kit.sign(room, "FIRST WORDS", [watchAt.x, 2.2, watchAt.z + .1], .9, signNavy);
  kit.box(room, [kioskAt.x, .85, kioskAt.z], [.5, 1.1, .4], navyMat, true);
  // The screen is what the guest sees, so it is big enough to read from the camera.
  kit.box(room, [kioskAt.x, 1.75, kioskAt.z - .05], [1.22, .82, .12], kit.material("#1b2a4f"), true);
  const kiosk = canvasPlane(1.1, .69, 512, 320);
  kiosk.mesh.position.set(kioskAt.x, 1.75, kioskAt.z + .02);
  scene.add(kiosk.mesh);
  kit.sign(room, "ASK THE PLAZA", [kioskAt.x, 2.3, kioskAt.z - .02], 1.0, signRed);
  // A strip of turf under the instruments' front zone, so the room reads as a ballpark plaza.
  kit.ground(room, 2.3, 3.75, 9.2, 1.9, sod, .309);

  const focusLight = new THREE.PointLight("#ffffff", 0, 6, 2);
  scene.add(focusLight);
  const lightColors = { plain: new THREE.Color("#ffffff"), good: new THREE.Color("#9dffb8"), harm: new THREE.Color("#ff4a4a") };

  // ---- Drawing --------------------------------------------------------------------------------------------------------
  let drawnScreen = "";
  let drawnDial = "";
  let drawnKiosk = "";

  function drawScreen(state: RaceScene | null) {
    const board: Board = state?.board ?? { mode: "idle" };
    const key = JSON.stringify([board, state?.when, state?.bad, state?.right, state?.handled]);
    if (key === drawnScreen) return;
    drawnScreen = key;
    const g = screen.g;
    const W = 1024, H = 580;
    g.clearRect(0, 0, W, H);
    g.fillStyle = navyDeep; g.fillRect(0, 0, W, H);
    g.fillStyle = "#0f2350"; for (let x = 0; x < W; x += 8) for (let y = 0; y < H; y += 8) g.fillRect(x, y, 3, 3);
    // The header and the line-score footer.
    g.fillStyle = red; g.fillRect(0, 0, W, 62);
    g.fillStyle = chalk; g.font = "900 40px 'Arial Black', Impact, sans-serif"; g.textAlign = "left";
    g.fillText(board.mode === "race" ? "A/B RACE" : board.mode === "box" ? "RELEASE TEST" : "PLAZA ASSISTANT", 24, 46);
    g.textAlign = "right"; g.font = "700 32px Arial, sans-serif";
    g.fillText(state?.when ?? "REVIEW TABLE", W - 24, 44);
    g.fillStyle = "#091634"; g.fillRect(0, H - 70, W, 70);
    g.fillStyle = chalk; g.textAlign = "left"; g.font = "900 38px 'Arial Black', Impact, sans-serif";
    g.fillText(`CALLS ${state?.right ?? 0}/${state?.handled ?? 0}`, 24, H - 22);
    g.fillStyle = (state?.bad ?? 0) > 0 ? red : chalk; g.textAlign = "right";
    g.fillText(`WORSE ${state?.bad ?? 0}`, W - 24, H - 22);
    g.textAlign = "left";
    if (board.mode === "idle") {
      g.fillStyle = chalk; g.font = "900 76px 'Arial Black', Impact, sans-serif"; g.textAlign = "center";
      g.fillText("PLAY BALL", W / 2, 280);
      g.font = "700 34px Arial, sans-serif"; g.fillStyle = "#9fb3dd";
      g.fillText("Plans arrive at the review table", W / 2, 340);
    } else if (board.mode === "box") {
      g.font = "900 42px 'Arial Black', Impact, sans-serif"; g.fillStyle = chalk;
      g.fillText(board.candidate.toUpperCase(), 30, 120);
      g.font = "700 24px Arial, sans-serif"; g.fillStyle = "#9fb3dd";
      g.fillText("TOPIC", 30, 160); g.textAlign = "right"; g.fillText("SCORE", 760, 160); g.fillText("PASS MARK", 920, 160); g.textAlign = "left";
      board.rows.slice(0, 5).forEach((row, index) => {
        const y = 205 + index * 52;
        const fails = row.floor !== null && row.score < row.floor;
        g.fillStyle = index % 2 ? "#12285a" : "#0d1f48"; g.fillRect(20, y - 36, W - 40, 48);
        g.fillStyle = chalk; g.font = "700 30px Arial, sans-serif"; g.fillText(row.name, 30, y);
        g.textAlign = "right"; g.font = "900 36px 'Arial Black', Impact, sans-serif";
        g.fillStyle = fails ? "#ff5a5f" : chalk; g.fillText(`${row.score}`, 760, y);
        g.fillStyle = "#9fb3dd"; g.font = "700 30px Arial, sans-serif"; g.fillText(row.floor === null ? "—" : `${row.floor}`, 900, y);
        g.fillStyle = fails ? "#ff5a5f" : "#5fe08a"; g.font = "900 34px Arial, sans-serif"; g.fillText(row.floor === null ? "" : fails ? "✕" : "✓", 990, y);
        g.textAlign = "left";
      });
      const stamp = board.stamp === "stopped" ? ["TEST STOPPED " + board.candidate.toUpperCase(), green] : board.stamp === "shipped" ? ["SHIPPED · EVENT-DAY WORSE", red]
        : board.stamp === "cleared" ? ["SHIPPED · EVERY TOPIC PASSED", green] : board.stamp === "held" ? ["HELD · IT HAD PASSED", amber] : ["AWAITING THE CALL", "#31457a"];
      g.fillStyle = stamp[1]; g.fillRect(560, 82, 440, 52);
      g.fillStyle = chalk; g.font = "900 28px 'Arial Black', Impact, sans-serif"; g.textAlign = "center"; g.fillText(stamp[0], 780, 118); g.textAlign = "left";
    } else {
      const left = 110, right = 900, top = 120, bottom = 440;
      const all = [...board.series.a, ...board.series.b];
      const low = Math.floor(Math.min(...all) - .6), high = Math.ceil(Math.max(...all) + .6);
      const xOf = (day: number) => left + day / 6 * (right - left);
      const yOf = (value: number) => bottom - (value - low) / (high - low) * (bottom - top);
      // The weekend band and the line at the planned size.
      g.fillStyle = "#1c5a33"; g.fillRect(xOf(4.5), top - 10, xOf(6) - xOf(4.5) + 30, bottom - top + 20);
      g.fillStyle = "#9fdcae"; g.font = "700 22px Arial, sans-serif"; g.textAlign = "center"; g.fillText("WEEKEND", (xOf(4.5) + xOf(6)) / 2 + 15, top + 12);
      for (let row = 0; row < 16; row += 1) { g.fillStyle = row % 2 ? chalk : "#111"; g.fillRect(xOf(6) + 12, top + row * 20, 14, 20); }
      g.fillStyle = chalk; g.font = "700 20px Arial, sans-serif"; const [noteTop, noteBottom] = board.sizeNote ?? ["PLANNED", "SIZE"];
      g.fillText(noteTop, xOf(6) + 19, bottom + 28); g.fillText(noteBottom, xOf(6) + 19, bottom + 50);
      ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].forEach((day, index) => { g.fillStyle = index < board.shown ? chalk : "#4a5e8f"; g.fillText(day, xOf(index), bottom + 30); });
      g.textAlign = "right"; g.fillStyle = "#9fb3dd"; g.font = "700 22px Arial, sans-serif";
      g.fillText(`${high}%`, left - 14, top + 8); g.fillText(`${low}%`, left - 14, bottom);
      g.textAlign = "left";
      const line = (values: readonly number[], color: string) => {
        g.strokeStyle = color; g.lineWidth = 9; g.lineJoin = "round"; g.beginPath();
        values.slice(0, board.shown).forEach((value, index) => index ? g.lineTo(xOf(index), yOf(value)) : g.moveTo(xOf(index), yOf(value)));
        g.stroke();
        const last = Math.min(board.shown, values.length) - 1;
        g.fillStyle = color; g.beginPath(); g.arc(xOf(last), yOf(values[last]), 13, 0, Math.PI * 2); g.fill();
      };
      line(board.series.a, chalk);
      line(board.series.b, "#ff4455");
      if (board.shippedAt !== null) {
        const x = xOf(board.shippedAt);
        g.fillStyle = amber; g.fillRect(x - 3, top - 6, 6, bottom - top + 12);
        g.fillRect(x, top - 6, 120, 34); g.fillStyle = navy; g.font = "900 22px Arial, sans-serif"; g.fillText("SHIPPED", x + 10, top + 19);
      }
      // The legend: the live version in white, the new one in red, with today's rates.
      const day = Math.max(0, board.shown - 1);
      g.font = "900 30px 'Arial Black', Impact, sans-serif";
      g.fillStyle = chalk; g.fillText(`${board.a} ${board.series.a[day].toFixed(1)}`, 30, 104);
      g.fillStyle = "#ff4455"; g.fillText(`${board.b} ${board.series.b[day].toFixed(1)}`, 270, 104);
      // A race at its planned size with no call yet keeps the same neutral plate as a race still running; green comes
      // with a decision.
      const decided = board.winner === board.b ? `${board.b} SHIPS · DECIDED` : `${board.a} STAYS · DECIDED`;
      const stamp = board.stamp === "running" ? [`RACE ON · DAY ${board.shown} OF 7`, "#31457a"] : board.stamp === "line" ? (board.winner ? [`AT THE LINE: ${board.winner} LEADS`, green] : ["AT THE LINE · DAY 7 OF 7", "#31457a"])
        : board.stamp === "decided" ? [decided, green] : board.stamp === "reversed" ? ["LEAD REVERSED AFTER SHIP", red] : ["SHIPPED EARLY", amber];
      g.fillStyle = stamp[1]; g.fillRect(560, 72, 440, 46);
      g.fillStyle = chalk; g.font = "900 26px 'Arial Black', Impact, sans-serif"; g.textAlign = "center"; g.fillText(stamp[0], 780, 105); g.textAlign = "left";
    }
    screen.texture.needsUpdate = true;
  }

  function drawDial(state: RaceScene | null) {
    const watch = state?.watch ?? { seconds: 6.1, streaming: false, offDial: false };
    const key = JSON.stringify(watch);
    if (key === drawnDial) return;
    drawnDial = key;
    const g = dial.g;
    g.clearRect(0, 0, 512, 512);
    g.fillStyle = chalk; g.beginPath(); g.arc(256, 256, 240, 0, Math.PI * 2); g.fill();
    g.lineWidth = 18; g.strokeStyle = navy; g.stroke();
    // 0 to 8 seconds around the face; red from 2 s.
    const angle = (seconds: number) => -Math.PI / 2 + Math.min(8, seconds) / 8 * Math.PI * 2;
    g.lineWidth = 34; g.strokeStyle = "#f6c9cc"; g.beginPath(); g.arc(256, 256, 200, angle(2), angle(8)); g.stroke();
    g.strokeStyle = "#bfe3c9"; g.beginPath(); g.arc(256, 256, 200, angle(0), angle(2)); g.stroke();
    for (let tick = 0; tick < 8; tick += 1) {
      const a = angle(tick);
      g.fillStyle = navy; g.font = "900 34px Arial, sans-serif"; g.textAlign = "center";
      g.fillText(`${tick}`, 256 + Math.cos(a) * 150, 268 + Math.sin(a) * 150);
    }
    const over = watch.offDial || watch.seconds > 2;
    const a = watch.offDial ? angle(7.9) : angle(watch.seconds);
    g.strokeStyle = over ? red : green; g.lineWidth = 14; g.lineCap = "round";
    g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190); g.stroke();
    g.fillStyle = navy; g.beginPath(); g.arc(256, 256, 20, 0, Math.PI * 2); g.fill();
    g.fillStyle = over ? red : green; g.font = "900 64px 'Arial Black', Impact, sans-serif";
    g.fillText(watch.offDial ? "60+ s" : `${watch.seconds.toFixed(1)} s`, 256, 360);
    g.fillStyle = navy; g.font = "800 30px Arial, sans-serif";
    g.fillText(watch.streaming ? "STREAMING" : "WHOLE REPLY", 256, 405);
    dial.texture.needsUpdate = true;
  }

  /** `wrong`: a worse change just reached a guest, so the kiosk shows a long, wrong answer with a red ✕. */
  function drawKiosk(state: RaceScene | null, wrong: boolean) {
    const k = state?.kiosk ?? { guest: null, state: "idle" as const };
    const key = JSON.stringify([k, wrong]);
    if (key === drawnKiosk) return;
    drawnKiosk = key;
    const g = kiosk.g;
    g.clearRect(0, 0, 512, 320);
    g.fillStyle = k.state === "blank" || k.state === "slow" ? "#f4f4f4" : navyDeep; g.fillRect(0, 0, 512, 320);
    g.textAlign = "center";
    const say = (text: string, color: string, size: number, y: number) => { g.fillStyle = color; g.font = `800 ${size}px Arial, sans-serif`; g.fillText(text, 256, y); };
    if (wrong) {
      g.fillStyle = navyDeep; g.fillRect(0, 0, 512, 320);
      g.textAlign = "left";
      ["Bag check for tonight is at", "Gate C, past the north", "entrance and the rooftop", "deck stairs, then left at…"].forEach((text, index) => {
        g.fillStyle = chalk; g.font = "700 30px Arial, sans-serif"; g.fillText(text, 26, 62 + index * 40);
      });
      g.strokeStyle = "#ff3b45"; g.lineWidth = 16; g.lineCap = "round";
      g.beginPath(); g.moveTo(330, 190); g.lineTo(470, 300); g.moveTo(470, 190); g.lineTo(330, 300); g.stroke();
      g.textAlign = "center";
    } else {
      if (k.state === "idle") say("Ask the plaza", chalk, 48, 175);
      if (k.state === "waiting") say("…", chalk, 110, 190);
      const blankFor = (fallback: number) => { const seconds = k.seconds ?? fallback; return `(blank for ${Number.isInteger(seconds) ? seconds : seconds.toFixed(1)} s)`; };
      if (k.state === "blank") say(blankFor(6), "#9a9a9a", 40, 175);
      if (k.state === "slow") say(blankFor(5), "#9a9a9a", 40, 175);
      if (k.state === "streaming") { say("Words arriving…", chalk, 44, 130); say("first words in 1.4 s", "#7fe3a0", 36, 190); }
      if (k.state === "queued") { say("Queued in a batch", amber, 42, 150); say("most back within an hour", chalk, 30, 200); say("some up to 24", chalk, 30, 240); }
      if (k.state === "left") say("(no one waiting)", "#6b7aa6", 40, 175);
    }
    kiosk.texture.needsUpdate = true;
  }

  // ---- The people ---------------------------------------------------------------------------------------------------
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  const sirenAt = v(siren.position.x, siren.position.z);
  /** A place someone works, with the waypoints in (from the open floor) and out (back to it). */
  type Spot = { at: THREE.Vector2; face: THREE.Vector2; via: readonly THREE.Vector2[]; exit: readonly THREE.Vector2[]; activity: Activity };
  const spot = (at: THREE.Vector2, face: THREE.Vector2, via: readonly THREE.Vector2[] = [], activity: Activity = "work"): Spot =>
    ({ at, face, via, exit: [...via].reverse(), activity });
  const toScreen = v(screenAt.x, screenAt.z);
  const anaSpots = {
    home: spot(v(2.45, .13), v(1.1, -1.2), [], "type"),
    box: spot(v(2.2, -2.85), toScreen, [v(2.95, -.3), v(2.95, -2.5)]),
    table: spot(v(.7, 1.25), v(.7, 2.2)),
    // At the rail's left end, not behind its middle, where she (and her label) would cover the blocks and the reuse mark.
    layout: spot(v(2.95, 2.95), v(4.2, rail.z), [v(2.85, 1.3), v(2.85, 2.6)]),
    bins: spot(v(2.85, 3.1), v(bins.x, bins.z), [v(2.85, 1.3)]),
  };
  const jordanSpots = {
    home: spot(v(-1.37, -.47), v(1.1, -1.2), [], "work"),
    race: spot(v(1.3, -2.8), toScreen, [v(-.75, -.3), v(-.75, -2.5)]),
    // Left of the tower and a step forward, clear of the kiosk, so the camera sees Jordan at the dial.
    watch: spot(v(-2.6, 3.65), v(watchAt.x, watchAt.z), [v(-2.2, 1.5), v(-2.6, 2.6)]),
    // Right of the kiosk, facing the guest at its left, so the camera sees guest, screen and Jordan side by side.
    kiosk: spot(v(.25, 3.5), v(kioskAt.x - .6, kioskAt.z + .5), [v(-2.2, 1.5), v(-2.2, 2.6), v(-1.2, 2.95)]),
  };
  /** Someone the room moves from spot to spot, round the furniture. */
  function worker(actor: RoomResident | undefined, home: Spot, seed: number) {
    if (!actor) return null;
    const routine = new Routine(actor, [{ at: home.at, face: home.face, activity: home.activity, seconds: [8, 12] }], 0, seed);
    let here: Spot = home;
    let look: { face: THREE.Vector2; activity: Activity; until: number } | null = null;
    return {
      go(next: Spot) {
        if (next !== here) { routine.send({ at: next.at, face: next.face, via: [...here.exit, ...next.via], activity: next.activity, seconds: [4, 4] }); here = next; }
      },
      /** Turn to something for a moment, wherever they're headed (the siren, the camera). */
      glance(face: THREE.Vector2, activity: Activity, until: number) { look = { face, activity, until }; },
      update(delta: number, time: number, clock: number, talking: boolean) {
        const glancing = look && clock < look.until ? look : null;
        routine.send({ at: here.at, face: glancing?.face ?? here.face, via: [], activity: here.activity, seconds: [4, 4] });
        routine.update(delta, time, clock, glancing ? glancing.activity : talking && routine.settled ? "talk" : undefined);
      },
      get spot() { return here; },
    };
  }
  const jordan = worker(residents[0], jordanSpots.home, 11);
  const ana = worker(residents[1], anaSpots.home, 23);
  /** Who brings what lands on each instrument, and where they stand to work it. */
  const bringer = (at: Instrument) => at === "race" || at === "watch" || at === "kiosk" ? "jordan" : "ana";
  const spotFor = (at: Instrument): Spot => {
    switch (at) {
      case "box": return anaSpots.box;
      case "table": return anaSpots.table;
      case "layout": return anaSpots.layout;
      case "bins": return anaSpots.bins;
      case "race": return jordanSpots.race;
      case "watch": return jordanSpots.watch;
      case "kiosk": return jordanSpots.kiosk;
    }
  };

  /** Guests: the one at the kiosk, the one a worse change reaches, and two more on game weekend. */
  const guestColours: readonly [string, string, string][] = [["#c2412f", "#e0b48f", "#2a211c"], ["#3f6fa8", "#8a5a3c", "#1d1714"], ["#6a8f3c", "#c69572", "#493830"], ["#8a4fa0", "#e0b48f", "#503932"]];
  const guests = guestColours.map((colours, index) => {
    const actor = makePerson(kit, scene, colours, .94 + index * .02, 1 + index * 2);
    actor.person.position.set(-.55 + index * .4, floor, 5.6);
    actor.person.visible = false;
    return { actor, routine: new Routine(actor, [{ at: v(-.55 + index * .4, 5.6), face: v(kioskAt.x, kioskAt.z), activity: "stand", seconds: [6, 9] }], 0, 31 + index) };
  });
  // The guest stands at the kiosk's left, not in front of its screen, so the camera reads both.
  const atKiosk = v(kioskAt.x - .6, kioskAt.z + .5);
  const kioskFace = v(kioskAt.x, kioskAt.z);
  const entrance = v(-.55, 5.6);
  const away = v(-2.4, 5.6);
  const queueSpots = [v(-.15, 5.05), v(.35, 5.4)];
  const stand = (at: THREE.Vector2, face: THREE.Vector2, activity: Activity = "stand"): Stop => ({ at, face, activity, seconds: [4, 4] });
  /** The kiosk guest's part: arriving, waiting, leaning in, or leaving. */
  let kioskGuest: { name: string; leaving: boolean } | null = null;
  /** The guest a worse change reached: walks up, reads, shakes their head, walks off. */
  let harmGuest: { phase: "in" | "read" | "out"; until: number } | null = null;

  // ---- Applying a scene ---------------------------------------------------------------------------------------------
  let state: RaceScene | null = null;
  let latestId = -1;
  let flashUntil = 0;
  let flashHarm = false;
  let fresh = false;
  let last = 0;
  let clock = 0;
  /** When the plan in front of the learner arrived (its bringer talks for a moment once there). */
  let arrivedAt = 0;
  let lastFocus: Instrument | null = null;

  function apply(next: RaceScene | null) {
    state = next;
    drawScreen(next);
    drawDial(next);
    drawKiosk(next, harmGuest?.phase === "read");
    const view = next?.table;
    paddles.forEach((paddle, index) => {
      const p = view?.paddles[index];
      const judgeMat = paddle.judge.material as THREE.MeshStandardMaterial;
      const staffMat = paddle.staff.material as THREE.MeshStandardMaterial;
      judgeMat.color.set(!p ? chalk : p.judge ? "#3cbf63" : "#e0303d");
      staffMat.color.set(!p ? chalk : p.staff ? "#3cbf63" : "#e0303d");
      judgeMat.emissive.set(judgeMat.color); staffMat.emissive.set(staffMat.color);
      paddle.judge.scale.set(p?.long ? 1.25 : 1, 1, p?.long ? 1.25 : 1);
      paddle.clash.visible = !!p && p.judge !== p.staff;
    });
    const agreement = view?.agreement ?? 58;
    agreeFill.scale.x = Math.max(.01, barLength * agreement / 100);
    agreeFill.position.x = barLeft + agreeFill.scale.x / 2;
    // While a plan for the grading model waits for the call the bar stays neutral: its length against the notch is the
    // reading, and the colour (meets the agreed level or not) only shows once the call is made.
    const status = view?.status ?? "idle";
    const meets = agreement >= (view?.target ?? 85) && !view?.drift;
    const barColor = status === "idle" || status === "proposed" ? chalk : meets ? green : red;
    (agreeFill.material as THREE.MeshStandardMaterial).color.set(barColor);
    (agreeFill.material as THREE.MeshStandardMaterial).emissive.set(barColor);
    (gateLamp.material as THREE.MeshStandardMaterial).emissive.set(status === "gating" ? "#4be07a" : status === "gating-blind" ? "#ff2a2a" : amber);
    const pairs = view?.mode === "pairs";
    for (const { length, order } of pans) { length.visible = !pairs; order.visible = pairs; }
    drift.visible = !!view?.drift && status !== "idle";
    const layout = next?.layout;
    const blockOrder = layout?.blocks ?? ["timestamp", "guide", "breakpoint", "question"];
    let x = rail.from;
    for (const id of blockOrder) {
      const block = blocks.find((entry) => entry.id === id)!;
      const width = block.width * (id === "guide" && layout?.guide === "half" ? .5 : 1);
      block.group.scale.x = width / block.width;
      block.x = x + width / 2;
      x += width + .12;
    }
    const reuse = layout?.reuse ?? 0;
    reuseFill.scale.y = Math.max(.02, reuse * 1.3);
    reuseFill.position.y = .35 + reuseFill.scale.y / 2;
    [layout?.batched ?? 0, layout?.live ?? 0].forEach((count, side) => stacks[side].forEach((mesh, index) => { mesh.visible = index < count; }));
    // The guest at the kiosk: a new one walks up; one who got nothing in time walks off.
    const k = next?.kiosk;
    if (k?.guest && k.state === "waiting" && kioskGuest?.name !== k.guest) {
      kioskGuest = { name: k.guest, leaving: false };
      const { actor, routine } = guests[0];
      actor.person.position.set(entrance.x, floor, entrance.y);
      actor.person.visible = true;
      routine.send(stand(atKiosk, kioskFace));
    }
    if (kioskGuest && (k?.state === "blank" || k?.state === "slow" || k?.state === "queued" || k?.state === "left" || (next?.focus && next.focus !== "kiosk" && next.focus !== "watch"))) kioskGuest.leaving = true;
    if (!next) { kioskGuest = null; guests[0].actor.person.visible = false; }
    if (next?.latest && next.latest.id !== latestId) {
      latestId = next.latest.id;
      flashUntil = performance.now() + 1600;
      flashHarm = next.latest.harm;
      fresh = true;
    }
    if (!next) latestId = -1;
    const focus = next?.focus ?? null;
    if (focus !== lastFocus) { lastFocus = focus; arrivedAt = clock; }
    if (focus) focusLight.position.copy(lightPoints[focus]);
    focusLight.intensity = focus ? 6 : 0;
  }
  apply(null);

  function people(delta: number, time: number) {
    clock += delta;
    const current = state;    // The latest call: a right one earns its bringer a nod to the camera; a worse change turns both to the siren and sends
    // a guest to the kiosk to get it.
    if (fresh && current?.latest) {
      fresh = false;
      const who = bringer(current.latest.at) === "jordan" ? jordan : ana;
      if (current.latest.harm) {
        jordan?.glance(sirenAt, "stand", clock + 1.6);
        ana?.glance(sirenAt, "stand", clock + 1.6);
        if (!harmGuest) {
          harmGuest = { phase: "in", until: clock + 8 };
          const { actor, routine } = guests[1];
          actor.person.position.set(entrance.x + .8, floor, entrance.y);
          actor.person.visible = true;
          routine.send(stand(v(kioskAt.x - .25, kioskAt.z + .8), kioskFace));
        }
      } else if (current.latest.correct && current.reviewing) {
        const spotHere = who?.spot;
        if (spotHere) who?.glance(v(spotHere.at.x + 7, spotHere.at.y + 7), "talk", clock + 1.5);
      }
    }
    // Whoever brings the plan in front of you works its instrument; the other works at their desk. While a day plays on
    // the scorecard, nobody is at the table: both stay at their desks.
    const at = current && !current.running && current.current ? current.focus : null;
    const busy = at ? bringer(at) : null;
    jordan?.go(busy === "jordan" && at ? spotFor(at) : jordanSpots.home);
    ana?.go(busy === "ana" && at ? spotFor(at) : anaSpots.home);
    const talking = !!at && !current?.reviewing && clock - arrivedAt < 4;
    jordan?.update(delta, time, clock, busy === "jordan" && talking);
    ana?.update(delta, time, clock, busy === "ana" && talking);

    // The kiosk guest.
    const first = guests[0];
    if (kioskGuest) {
      if (kioskGuest.leaving) {
        first.routine.send(stand(away, away.clone().add(v(-1, 0))));
        if (first.routine.settled) { first.actor.person.visible = false; kioskGuest = null; }
      } else first.routine.send(stand(atKiosk, kioskFace, current?.kiosk.state === "streaming" ? "talk" : "stand"));
    }
    if (first.actor.person.visible) first.routine.update(delta, time, clock);

    // The guest a worse change reached: up to the kiosk, the wrong answer on it, a shake of the head, and off.
    const second = guests[1];
    if (harmGuest) {
      if (harmGuest.phase === "in" && second.routine.settled) { harmGuest = { phase: "read", until: clock + 2.6 }; drawKiosk(state, true); }
      else if (harmGuest.phase === "read" && clock > harmGuest.until) {
        harmGuest = { phase: "out", until: clock + 8 };
        drawKiosk(state, false);
        second.routine.send(stand(away, away.clone().add(v(-1, 0))));
      } else if (harmGuest.phase === "out" && second.routine.settled) { second.actor.person.visible = false; harmGuest = null; }
      else if (harmGuest.phase === "in" && clock > harmGuest.until) { harmGuest = { phase: "read", until: clock + 2.6 }; drawKiosk(state, true); }
    }
    if (second.actor.person.visible) {
      const reading = harmGuest?.phase === "read";
      // Reading the wrong answer: a shake of the head, turned to the screen (talking to it, for a beat).
      second.routine.update(delta, time, clock, reading ? (clock % 1.2 < .7 ? "talk" : "stand") : undefined);
    }

    // Game weekend: two more guests queue at the kiosk.
    const game = !!current?.when?.startsWith("Game");
    guests.slice(2).forEach(({ actor, routine }, index) => {
      if (game && !actor.person.visible) { actor.person.position.set(entrance.x + (index ? 1.2 : -.6), floor, entrance.y + .3); actor.person.visible = true; }
      if (!game && actor.person.visible) { actor.person.visible = false; return; }
      if (!actor.person.visible) return;
      routine.send(stand(queueSpots[index], kioskFace, index ? "browse" : "stand"));
      routine.update(delta, time, clock);
    });
  }

  /** Where the camera looks: the instrument the plan lands on (with whoever works it), between it and the kiosk while a
   *  worse change reaches a guest near it, and the middle of the room when nothing is in hand. */
  const focusPoint = new THREE.Vector3();
  function focus(): THREE.Vector3 | null {
    const current = state;
    if (!current) return null;
    const at = current.focus;
    if (!at) return focusPoint.copy(overview);
    if (current.reviewing && current.latest?.harm && (at === "table" || at === "watch")) return focusPoint.lerpVectors(cameraPoints[at], cameraPoints.kiosk, .5);
    return focusPoint.copy(cameraPoints[at]);
  }

  return {
    set: (reaction: RoomReaction | null) => apply((reaction?.race as RaceScene | undefined) ?? null),
    focus,
    zoom: 1.6,
    drivesResidents: residents.length >= 2,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      const now = performance.now();
      for (const block of blocks) {
        block.group.position.x += (block.x - block.group.position.x) * Math.min(1, delta * 4);
        block.group.position.y = Math.abs(block.x - block.group.position.x) > .05 ? rail.y + .2 : rail.y;
      }
      const reuse = state?.layout.reuse ?? 0;
      (seal.material as THREE.MeshStandardMaterial).emissiveIntensity = reuse > .5 ? 1.4 + Math.sin(time * 2) * .3 : 0;
      const status = state?.table.status ?? "idle";
      (gateLamp.material as THREE.MeshStandardMaterial).emissiveIntensity = status === "idle" ? 0 : status === "gating-blind" ? 1.6 + Math.sin(time * 9) * .8 : 1.4;
      const flashing = now < flashUntil;
      (siren.material as THREE.MeshStandardMaterial).emissiveIntensity = (state?.bad ?? 0) > 0 && (flashing && flashHarm) ? 2.2 + Math.sin(time * 16) * 1.2 : (state?.bad ?? 0) > 0 ? .5 : 0;
      focusLight.color.copy(flashing ? (flashHarm ? lightColors.harm : lightColors.good) : lightColors.plain);
      // The balance leans as far as the grading model's preference (for long answers, or for the answer shown first).
      const tilt = state?.table.tilt ?? 0;
      beam.rotation.z += (-tilt * .35 - beam.rotation.z) * Math.min(1, delta * 3);
      for (const { pan } of pans) pan.rotation.z = -beam.rotation.z;
      for (const paddle of paddles) if (paddle.clash.visible) paddle.staff.rotation.z = Math.sin(time * 6) * .15; else paddle.staff.rotation.z = 0;
      (emptyBar.material as THREE.MeshStandardMaterial).emissiveIntensity = drift.visible ? .2 + Math.sin(time * 3) * .1 : 0;
      people(delta, time);
    },
  };
}
