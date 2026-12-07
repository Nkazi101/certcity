// Northline's service handoff and incident room as a handover binder (components/handover-binder-desk.tsx drives it
// through RoomReaction.binder). In the room's middle and right, clear of the operations wall, the console desk and the
// shelf (lib/scene/mission-interior.ts roomFeatures "office", lib/scene/room-scenes.ts operations):
//   · a red ten-minute incident clock on a stand (right, in front of the server rack), its hand sweeping the minutes a
//     move takes, only for the three incident kinds; the lamps round the rim light green when the move settles the
//     matter, and run on to 10 in red when it doesn't; a beacon on top flashes while nobody is in charge;
//   · the Claude agent's cabinet beside it (W-19, later W-31), its lamp red while saves are refused, amber blinking
//     while someone chases the wrong cause (or a rollback runs, red again at minute 6), green once the cause is found;
//     five answer lamps under it for the agent's answers; the build server for the unattended run beside it;
//   · the handover desk (front right): an open ring binder on a lectern, white pages with coloured index tabs that light
//     as pages are written and turn when a page is opened; the pager; the import tray (half-written rows, a clean
//     resume, rows written twice); the findings spike (one ticket per defect, or one wrong); the sign-off tray of the
//     changes Claude wrote;
//   · the residents' door (front middle) under a STAFFED QUEUE light box: residents wait in front, walk in when staff
//     take requests, and stay under a red lamp when minute 10 passes with nobody to talk to;
//   · Priya (the room's first resident) walks to whatever lands on the desk and works it; Devon (the second) listens in
//     and speaks up, and from 18:00 works the evening and the night at the binder after Priya has gone.
// Static frames go into the room (batched); everything that changes goes into the scene. Nothing allocates per frame.
import * as THREE from "three";
import { makePerson } from "./actors";
import { dressedFromPortrait } from "./portrait-looks";
import type { ModelKit } from "./model-kit";
import type { RoomReaction } from "./room-reactions";
import type { RoomResident } from "./mission-rooms";
import { clockLimit, pages } from "../missions/handover-binder";
import type { BinderScene, Concept, TabState } from "../missions/handover-binder";

export type { BinderScene };

const desk = { x: 5.05, z: 3.0, top: 1.0, width: 3.4, depth: 1.0 };
const clock = { x: 6.35, z: -1.55, y: 2.45, turn: .3, radius: .78 };
const cabinet = { x: 5.05, z: -1.75 };
const door = { x: -1.15, z: 3.35 };
const binderAt = new THREE.Vector3(4.95, 1.56, 2.98);
const server = { x: 3.95, z: -1.75 };
const residentSpots = [[-1.75, 4.2], [-1.05, 4.32], [-.4, 4.15], [-1.45, 4.95], [-.72, 5.0]] as const;
/** Where people come in from and leave by (Devon at 18:00, Priya on her way out). */
const entrance = new THREE.Vector2(3.4, 6.5);
// The desk's left end, beside the binder's raised left page. The sign-off sheets sit at the front, where nothing hides
// them; the import tray sits behind, narrow and as far left as the desk goes, so the page hides at most its back corner.
const trayAt = { x: desk.x - 1.5, z: desk.z - .3 };
const signOffAt = { x: desk.x - 1.42, z: desk.z + .2 };
const spikeAt = { x: desk.x + 1.35, z: desk.z - .22 };
const pagerAt = { x: desk.x + 1.35, z: desk.z + .3 };

/** Where a person stands to work each thing on the desk, and what they face (the things it acts on). */
type Spot = "binder" | "pager" | "door" | "cabinet" | "tray" | "spike" | "server" | "signoff";
const v2 = (x: number, z: number) => new THREE.Vector2(x, z);
const stands: Record<Spot, { at: THREE.Vector2; face: THREE.Vector2; look: THREE.Vector3 }> = {
  binder: { at: v2(3.3, 2.25), face: v2(binderAt.x, binderAt.z), look: new THREE.Vector3(binderAt.x - .5, 1.4, binderAt.z) },
  // Out past the desk's corner, so whoever answers the pager (and their label) stands clear of it.
  pager: { at: v2(7.45, 3.95), face: v2(pagerAt.x, pagerAt.z), look: new THREE.Vector3(pagerAt.x, 1.2, pagerAt.z) },
  spike: { at: v2(7.25, 2.5), face: v2(spikeAt.x, spikeAt.z), look: new THREE.Vector3(spikeAt.x, 1.25, spikeAt.z) },
  tray: { at: v2(3.0, 2.55), face: v2(trayAt.x, trayAt.z), look: new THREE.Vector3(trayAt.x, 1.2, trayAt.z) },
  signoff: { at: v2(3.0, 3.45), face: v2(signOffAt.x, signOffAt.z), look: new THREE.Vector3(signOffAt.x, 1.15, signOffAt.z) },
  cabinet: { at: v2(cabinet.x - .2, -.75), face: v2(cabinet.x, cabinet.z), look: new THREE.Vector3(cabinet.x + .5, 1.5, cabinet.z) },
  // Beside the server, not in front of it: whoever works it never hides its lamp (or their label its sign).
  server: { at: v2(server.x - .7, -1.0), face: v2(server.x, server.z), look: new THREE.Vector3(server.x + .3, 1.3, server.z) },
  door: { at: v2(-.15, 3.75), face: v2(door.x, door.z + 1), look: new THREE.Vector3(door.x + .3, 1.4, door.z + .9) },
};
/** The thing each kind is about, in the room. */
const spotOf: Record<Concept, Spot> = {
  alert: "pager", stranded: "door", denied: "cabinet", packet: "binder", evidence: "binder", import: "tray", prompt: "cabinet",
  procedure: "binder", findings: "spike", config: "server", accountability: "signoff",
};
const ink = "#1d2330";
const red = "#c62828";

function canvasPlane(width: number, height: number, pixelsWide: number, pixelsHigh: number) {
  const canvas = document.createElement("canvas");
  canvas.width = pixelsWide;
  canvas.height = pixelsHigh;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  mesh.castShadow = false;
  return { canvas, texture, mesh, g: canvas.getContext("2d")! };
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lineHeight: number, maxLines = 6) {
  const words = text.split(" ");
  let line = "";
  let lines = 0;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > width && line) {
      g.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines >= maxLines) return;
    } else line = next;
  }
  if (line) g.fillText(line, x, y + lines * lineHeight);
}

const colors = {
  green: new THREE.Color("#5ff08a"), amber: new THREE.Color("#ffd36a"), alarm: new THREE.Color("#ff3b24"), white: new THREE.Color("#ffffff"),
  handGood: new THREE.Color("#9dffb9"), handLate: new THREE.Color("#ff6a5a"), found: new THREE.Color("#45e07a"), chasing: new THREE.Color("#ffb020"),
  grey: new THREE.Color("#c9c4ba"), bad: new THREE.Color("#5a0d0d"), badGlow: new THREE.Color("#ff2a1a"),
};
const lampMaterial = (color: string) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0, roughness: .5 });

export function buildBinderRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residentsInRoom: readonly RoomResident[] = []) {
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const steel = kit.material("#2b2f36");
  const laminate = kit.material("#f4f1ea");
  const edge = kit.material(red);

  // ---- Static frames -------------------------------------------------------------------------------------------------
  // The handover desk: white laminate, a red edge band, black steel legs.
  kit.box(room, [desk.x, desk.top - .04, desk.z], [desk.width, .08, desk.depth], laminate, true);
  kit.box(room, [desk.x, desk.top - .1, desk.z + desk.depth / 2 - .01], [desk.width, .07, .03], edge);
  for (const dx of [-desk.width / 2 + .12, desk.width / 2 - .12]) for (const dz of [-desk.depth / 2 + .1, desk.depth / 2 - .1]) {
    kit.box(room, [desk.x + dx, (desk.top + .31) / 2 - .04, desk.z + dz], [.07, desk.top - .39, .07], steel);
  }
  kit.sign(room, "HANDOVER DESK", [desk.x - .9, desk.top - .28, desk.z + desk.depth / 2 + .02], 1.3, [red, "#fff8f0"]);
  // The lectern the binder rests on.
  const lectern = new THREE.Group();
  lectern.position.copy(binderAt);
  lectern.rotation.x = -.75;
  room.add(lectern);
  kit.box(lectern, [0, 0, -.07], [2.2, 1.36, .06], steel);
  kit.box(room, [binderAt.x, desk.top + .14, binderAt.z - .32], [1.6, .28, .14], steel);
  // The clock stand and the worker cabinet.
  kit.cylinder(room, [clock.x, .36, clock.z], .7, .08, steel);
  kit.cylinder(room, [clock.x, (.36 + clock.y) / 2, clock.z], .1, clock.y - .36, steel);
  kit.box(room, [cabinet.x, 1.02, cabinet.z], [.72, 1.42, .58], kit.material("#353b44"), true);
  for (let slot = 0; slot < 5; slot += 1) kit.box(room, [cabinet.x, .5 + slot * .22, cabinet.z + .295], [.6, .1, .02], kit.material("#4c5562"));
  // The residents' door, freestanding, facing the front.
  for (const dx of [-.56, .56]) kit.box(room, [door.x + dx, 1.4, door.z], [.12, 2.2, .16], kit.material("#3d6374"), true);
  kit.box(room, [door.x, 2.53, door.z], [1.26, .14, .18], kit.material("#3d6374"), true);
  kit.box(room, [door.x, 1.38, door.z - .04], [1.0, 2.12, .05], kit.material("#5f8796"), true);
  kit.box(room, [door.x + .36, 1.36, door.z + .01], [.05, .2, .05], kit.material("#e8d9b0"));
  kit.ground(room, door.x, door.z + 1.1, 2.6, 2.0, kit.material("#b9c2c4", "stone"), .309);
  kit.sign(room, "RESIDENTS", [door.x, 2.08, door.z + .03], .9, ["#3d6374", "#f3f6f4"]);

  // ---- The incident clock ---------------------------------------------------------------------------------------------
  const dial = new THREE.Group();
  dial.position.set(clock.x, clock.y, clock.z);
  dial.rotation.y = clock.turn;
  scene.add(dial);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(clock.radius + .12, clock.radius + .12, .1, 40), new THREE.MeshStandardMaterial({ color: "#5b1010", roughness: .6 }));
  rim.rotation.x = Math.PI / 2;
  dial.add(rim);
  const face = canvasPlane(clock.radius * 2, clock.radius * 2, 512, 512);
  {
    const g = face.g;
    g.clearRect(0, 0, 512, 512);
    g.fillStyle = red; g.beginPath(); g.arc(256, 256, 254, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = 8; g.beginPath(); g.arc(256, 256, 238, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let minute = 0; minute < 10; minute += 1) {
      const angle = minute / 10 * Math.PI * 2;
      const [sx, sy] = [Math.sin(angle), -Math.cos(angle)];
      g.lineWidth = 10;
      g.beginPath(); g.moveTo(256 + sx * 236, 256 + sy * 236); g.lineTo(256 + sx * 206, 256 + sy * 206); g.stroke();
      g.font = "bold 58px Inter, Arial, sans-serif";
      g.fillText(minute === 0 ? "10" : String(minute), 256 + sx * 160, 256 + sy * 160);
    }
    g.font = "bold 30px Inter, Arial, sans-serif";
    g.fillText("INCIDENT", 256, 318);
    g.fillText("MINUTES", 256, 352);
  }
  face.texture.needsUpdate = true;
  face.mesh.geometry.dispose();
  const faceDisc = new THREE.Mesh(new THREE.CircleGeometry(clock.radius, 48), face.mesh.material);
  faceDisc.castShadow = false;
  faceDisc.position.z = .052;
  dial.add(faceDisc);
  const lamps = Array.from({ length: clockLimit }, (_, index) => {
    const angle = (index + 1) / clockLimit * Math.PI * 2;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 8), lampMaterial("#3a1414"));
    lamp.position.set(Math.sin(angle) * (clock.radius + .07), Math.cos(angle) * (clock.radius + .07), .07);
    lamp.castShadow = false;
    dial.add(lamp);
    return lamp;
  });
  const hand = new THREE.Group();
  hand.position.z = .07;
  dial.add(hand);
  const handMaterial = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: .4 });
  const needle = new THREE.Mesh(new THREE.BoxGeometry(.05, clock.radius * .86, .02), handMaterial);
  needle.position.y = clock.radius * .4;
  needle.castShadow = false;
  hand.add(needle);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .04, 16), handMaterial);
  hub.rotation.x = Math.PI / 2;
  hand.add(hub);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), lampMaterial("#ff3b24"));
  beacon.position.set(0, clock.radius + .26, 0);
  beacon.castShadow = false;
  dial.add(beacon);
  const clockSign = canvasPlane(1.2, .3, 512, 128);
  {
    const g = clockSign.g;
    g.fillStyle = "#5b1010"; g.fillRect(0, 0, 512, 128);
    g.fillStyle = "#fff"; g.font = "bold 50px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("10-MINUTE CLOCK", 256, 66);
    clockSign.texture.needsUpdate = true;
  }
  clockSign.mesh.position.set(0, -clock.radius - .3, .02);
  dial.add(clockSign.mesh);

  // ---- The worker cabinet --------------------------------------------------------------------------------------------
  const plate = canvasPlane(.6, .26, 400, 172);
  plate.mesh.position.set(cabinet.x, 1.86, cabinet.z + .3);
  scene.add(plate.mesh);
  const workerLamp = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10), lampMaterial("#ff3b24"));
  workerLamp.position.set(cabinet.x, 1.55, cabinet.z + .33);
  workerLamp.castShadow = false;
  scene.add(workerLamp);
  const workerMaterial = workerLamp.material as THREE.MeshStandardMaterial;

  // ---- The binder ----------------------------------------------------------------------------------------------------
  const binder = new THREE.Group();
  binder.position.copy(binderAt);
  binder.rotation.x = -.75;
  scene.add(binder);
  const cover = new THREE.Mesh(new THREE.BoxGeometry(2.16, 1.32, .04), new THREE.MeshStandardMaterial({ color: "#a8231b", roughness: .55 }));
  cover.position.z = -.02;
  binder.add(cover);
  const pageW = 1.0, pageH = 1.24;
  const left = canvasPlane(pageW, pageH, 512, 636);
  left.mesh.position.set(-pageW / 2 - .03, 0, .012);
  binder.add(left.mesh);
  const right = canvasPlane(pageW, pageH, 512, 636);
  right.mesh.position.set(pageW / 2 + .03, 0, .012);
  binder.add(right.mesh);
  const ringMaterial = new THREE.MeshStandardMaterial({ color: "#c9ccd2", metalness: .7, roughness: .3 });
  for (const y of [-.42, 0, .42]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.07, .014, 8, 20), ringMaterial);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0, y, .02);
    binder.add(ring);
  }
  const tabs = pages.map((page, index) => {
    const material = new THREE.MeshStandardMaterial({ color: page.tab, emissive: page.tab, emissiveIntensity: 0, roughness: .6 });
    const tab = new THREE.Mesh(new THREE.BoxGeometry(.14, .088, .012), material);
    tab.position.set(pageW + .1, pageH / 2 - .08 - index * .104, .006);
    tab.castShadow = false;
    binder.add(tab);
    return { tab, material, color: new THREE.Color(page.tab), state: "blank" as TabState };
  });
  // The page that turns when Devon (or Priya) opens a page.
  const flipPivot = new THREE.Group();
  flipPivot.position.z = .02;
  binder.add(flipPivot);
  const flipPage = new THREE.Mesh(new THREE.PlaneGeometry(pageW, pageH), new THREE.MeshStandardMaterial({ color: "#fbfaf6", side: THREE.DoubleSide, roughness: .9 }));
  flipPage.position.x = pageW / 2 + .03;
  flipPage.castShadow = false;
  flipPivot.add(flipPage);
  flipPivot.visible = false;
  const deskLight = new THREE.PointLight("#fff1d6", 3.2, 4.2, 1.6);
  deskLight.position.set(binderAt.x, 2.7, binderAt.z + .9);
  scene.add(deskLight);

  function ruled(g: CanvasRenderingContext2D) {
    g.fillStyle = "#fdfcf8"; g.fillRect(0, 0, 512, 636);
    g.strokeStyle = "#c9dcf2"; g.lineWidth = 2;
    for (let y = 120; y < 636; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    g.fillStyle = "#e9e4da";
    for (const y of [118, 318, 518]) { g.beginPath(); g.arc(30, y, 13, 0, Math.PI * 2); g.fill(); }
  }
  function drawLeft(state: BinderScene | null) {
    const g = left.g;
    ruled(g);
    g.strokeStyle = "#e0817a"; g.lineWidth = 3; g.beginPath(); g.moveTo(62, 0); g.lineTo(62, 636); g.stroke();
    g.fillStyle = ink; g.font = "bold 40px Inter, Arial, sans-serif"; g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.fillText("HANDOVER", 80, 62);
    g.font = "bold 28px Inter, Arial, sans-serif";
    g.fillStyle = "#5a6070";
    g.fillText(state?.mode === "night" ? "Devon's night · r23" : state?.mode === "evening" ? "Devon's evening · r17" : state?.mode === "writing" ? "For Devon, from 18:00" : "Priya's afternoon · r17", 80, 100);
    pages.forEach((page, index) => {
      const y = 146 + index * 44;
      const tab = state?.tabs[index] ?? "blank";
      g.fillStyle = page.tab; g.fillRect(80, y - 26, 22, 32);
      g.fillStyle = tab === "bad" ? red : ink;
      g.font = `${state?.open === index ? "bold " : ""}25px Inter, Arial, sans-serif`;
      g.fillText(page.title, 116, y);
      g.textAlign = "right";
      g.font = "bold 32px Inter, Arial, sans-serif";
      g.fillStyle = tab === "good" ? "#2f7d3a" : tab === "bad" ? red : "#9aa0aa";
      g.fillText(tab === "good" ? "✓" : tab === "bad" ? "✕" : tab === "written" ? "•" : "", 492, y);
      g.textAlign = "left";
    });
    left.texture.needsUpdate = true;
  }
  function drawRight(state: BinderScene | null) {
    const g = right.g;
    ruled(g);
    const index = state?.open ?? null;
    const page = index === null ? null : pages[index];
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    if (!page) {
      g.fillStyle = "#9aa0aa"; g.font = "bold 34px Inter, Arial, sans-serif";
      wrap(g, "Turn to a page", 70, 300, 400, 44);
      right.texture.needsUpdate = true;
      return;
    }
    g.fillStyle = page.tab; g.fillRect(0, 0, 512, 92);
    g.fillStyle = "#fff"; g.font = "bold 26px Inter, Arial, sans-serif";
    g.fillText(`PAGE ${index! + 1}`, 70, 36);
    g.font = "bold 34px Inter, Arial, sans-serif";
    g.fillText(page.title.toUpperCase(), 70, 76);
    g.fillStyle = "#5a6070"; g.font = "italic 27px Inter, Arial, sans-serif";
    wrap(g, `When ${page.when}`, 70, 154, 410, 42, 3);
    const tab = state?.tabs[index!] ?? "blank";
    g.fillStyle = tab === "bad" ? red : ink;
    g.font = "bold 36px Inter, Arial, sans-serif";
    wrap(g, state?.line ?? "(not written yet)", 70, 330, 410, 42, 6);
    right.texture.needsUpdate = true;
  }

  // ---- The agent's answers and the build server -----------------------------------------------------------------------
  const answerLamps = [0, 1, 2, 3, 4].map((index) => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), lampMaterial("#ffd36a"));
    lamp.position.set(cabinet.x - .24 + index * .12, 1.3, cabinet.z + .31);
    lamp.castShadow = false;
    scene.add(lamp);
    return lamp.material as THREE.MeshStandardMaterial;
  });
  kit.box(room, [server.x, .78, server.z], [.6, 1.56, .5], kit.material("#2c333c"), true);
  for (let slot = 0; slot < 4; slot += 1) kit.box(room, [server.x, .45 + slot * .26, server.z + .255], [.5, .12, .02], kit.material("#46505c"));
  kit.sign(room, "BUILD SERVER", [server.x, 1.72, server.z + .26], .56, [ink, "#f4f1ea"]);
  const serverLamp = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 10), lampMaterial("#59f08a"));
  serverLamp.position.set(server.x + .18, 1.42, server.z + .28);
  serverLamp.castShadow = false;
  scene.add(serverLamp);
  const serverMaterial = serverLamp.material as THREE.MeshStandardMaterial;

  // ---- Pager, import tray, findings spike, sign-off tray -----------------------------------------------------------------
  const pager = new THREE.Group();
  pager.position.set(pagerAt.x, desk.top + .04, pagerAt.z);
  scene.add(pager);
  const pagerBody = new THREE.Mesh(new THREE.BoxGeometry(.2, .07, .28), new THREE.MeshStandardMaterial({ color: "#1b1d22", roughness: .5 }));
  pager.add(pagerBody);
  const pagerScreen = new THREE.Mesh(new THREE.BoxGeometry(.14, .01, .1), lampMaterial("#59f08a"));
  pagerScreen.position.set(0, .04, -.04);
  pager.add(pagerScreen);
  const pagerMaterial = pagerScreen.material as THREE.MeshStandardMaterial;
  kit.sign(room, "PAGER", [pagerAt.x, desk.top + .02, desk.z + .47], .34, [ink, "#f4f1ea"]);

  kit.box(room, [trayAt.x, desk.top + .02, trayAt.z], [.42, .04, .5], kit.material("#3b4250"), true);
  kit.sign(room, "IMPORT ROWS", [trayAt.x, desk.top + .08, trayAt.z + .27], .4, [ink, "#f4f1ea"]);
  const rowColors = { half: "#e2a73a", clean: "#5db36a", doubled: "#d64032" } as const;
  const stackMaterial = new THREE.MeshStandardMaterial({ color: rowColors.half, roughness: .8 });
  const stack = new THREE.Mesh(new THREE.BoxGeometry(.32, 1, .4), stackMaterial);
  stack.position.set(trayAt.x, desk.top + .04, trayAt.z);
  scene.add(stack);
  const second = new THREE.Mesh(new THREE.BoxGeometry(.32, 1, .4), new THREE.MeshStandardMaterial({ color: rowColors.doubled, roughness: .8 }));
  second.position.set(trayAt.x, desk.top + .04, trayAt.z);
  scene.add(second);

  kit.cylinder(room, [spikeAt.x, desk.top + .02, spikeAt.z], .2, .04, steel);
  kit.cylinder(room, [spikeAt.x, desk.top + .2, spikeAt.z], .02, .36, kit.material("#9aa0aa"));
  kit.sign(room, "FINDINGS", [spikeAt.x, desk.top + .02, spikeAt.z + .13], .34, [ink, "#f4f1ea"]);
  const ticketPaper = new THREE.MeshStandardMaterial({ color: "#fbfaf6", side: THREE.DoubleSide, roughness: .9 });
  const ticketExtra = new THREE.MeshStandardMaterial({ color: "#e04a3c", emissive: "#e04a3c", emissiveIntensity: .3, side: THREE.DoubleSide });
  // Spaced so each ticket reads as one from the camera's height (the result says "one ticket per bug").
  const tickets = [0, 1, 2, 3].map((index) => {
    const ticket = new THREE.Mesh(new THREE.BoxGeometry(.26, .006, .18), ticketPaper);
    ticket.position.set(spikeAt.x, desk.top + .06 + index * .09, spikeAt.z);
    ticket.rotation.y = index * .5;
    ticket.castShadow = false;
    ticket.visible = false;
    scene.add(ticket);
    return ticket;
  });

  // The changes Claude wrote, waiting to merge: three sheets on a tray; each gets a green name tag once a named person has
  // read and approved it, or turns red when it merged with nobody's name on it.
  kit.box(room, [signOffAt.x, desk.top + .02, signOffAt.z], [.46, .04, .3], kit.material("#3b4250"), true);
  kit.sign(room, "SIGN-OFF", [signOffAt.x, desk.top + .05, signOffAt.z + .17], .4, [ink, "#f4f1ea"]);
  const sheetMaterial = new THREE.MeshStandardMaterial({ color: "#fbfaf6", emissive: "#000000", roughness: .9 });
  const tagMaterial = lampMaterial("#45e07a");
  const signTags = [0, 1, 2].map((index) => {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(.32, .012, .22), sheetMaterial);
    sheet.position.set(signOffAt.x + (index - 1) * .02, desk.top + .05 + index * .016, signOffAt.z + (index - 1) * .015);
    sheet.rotation.y = (index - 1) * .12;
    sheet.castShadow = false;
    scene.add(sheet);
    const tag = new THREE.Mesh(new THREE.BoxGeometry(.13, .014, .08), tagMaterial);
    tag.position.set(.08, .008, .05);
    sheet.add(tag);
    return tag;
  });

  // ---- The residents' door and the staffed-queue light box -----------------------------------------------------------
  const queueOff = canvasPlane(1.3, .36, 512, 142);
  const queueOn = canvasPlane(1.3, .36, 512, 142);
  for (const [panel, lit] of [[queueOff, false], [queueOn, true]] as const) {
    const g = panel.g;
    g.fillStyle = lit ? "#2fbf71" : "#26302f"; g.fillRect(0, 0, 512, 142);
    g.fillStyle = lit ? "#ffffff" : "#5b6866"; g.font = "bold 62px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("STAFFED QUEUE", 256, 74);
    panel.texture.needsUpdate = true;
    panel.mesh.position.set(door.x, 2.86, door.z + .06);
    scene.add(panel.mesh);
  }
  const queueGlow = new THREE.PointLight("#5ff0a0", 0, 3.4, 1.8);
  queueGlow.position.set(door.x, 2.7, door.z + .7);
  scene.add(queueGlow);
  const doorLamp = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10), lampMaterial("#ff3b24"));
  doorLamp.position.set(door.x + .78, 2.55, door.z + .1);
  doorLamp.castShadow = false;
  scene.add(doorLamp);
  const doorLampMaterial = doorLamp.material as THREE.MeshStandardMaterial;

  const people = new THREE.Group();
  scene.add(people);
  const coats = ["#b0603e", "#5f8f5b", "#4f7fa3", "#8a6a3a", "#a34f6a"];
  const residents = residentSpots.map(([x, z], index) => {
    const actor = makePerson(kit, people, [coats[index], index % 2 ? "#e0b48f" : "#8a5a3c", "#2a211c"], .93 + (index % 3) * .03, 1 + index);
    actor.person.position.set(x, .31, z);
    actor.person.rotation.y = Math.PI;
    actor.person.visible = false;
    return { actor, home: new THREE.Vector2(x, z), target: new THREE.Vector2(x, z), leaving: false, delay: 0 };
  });

  // ---- The two people who work here --------------------------------------------------------------------------------------
  // Priya and Devon are the room's residents (the people you can talk to). Without them (a preview with no interviews),
  // the room brings its own Devon for the evening and the night, and nobody works the afternoon.
  const priya = residentsInRoom[0] ?? null;
  const devon = residentsInRoom[1] ?? makePerson(kit, people, ["#2f4a6a", "#8a5a3c", "#1d1714"], 1.02, 4, 1, dressedFromPortrait(undefined, "Devon Hill"));
  const ownDevon = !residentsInRoom[1];
  if (ownDevon) devon.person.visible = false;
  type Walker = { actor: RoomResident; path: THREE.Vector2[]; face: THREE.Vector2; arrived: number; gone: boolean };
  const walker = (actor: RoomResident | null, start: Spot): Walker | null => {
    if (!actor) return null;
    actor.person.position.set(stands[start].at.x, .31, stands[start].at.y);
    return { actor, path: [], face: stands[start].face.clone(), arrived: 0, gone: false };
  };
  const priyaWalk = walker(priya, "binder");
  const devonWalk = walker(devon, "pager");
  /** Send someone to a spot by way of the floor in front of the desk (never through it). */
  function send(who: Walker | null, to: THREE.Vector2, face: THREE.Vector2) {
    if (!who) return;
    const last = who.path.at(-1);
    const body = who.actor.person.position;
    if ((last ?? new THREE.Vector2(body.x, body.z)).distanceTo(to) < .05) { who.face.copy(face); return; }
    const from = new THREE.Vector2(body.x, body.z);
    // The desk runs from x 3.35 to 6.75 between z 2.5 and 3.5: cross in front of it or behind it, whichever side we're on.
    const crosses = (from.x < 6.9 && to.x < 6.9) ? false : Math.sign(from.y - 3) !== Math.sign(to.y - 3);
    const via = crosses ? [new THREE.Vector2(7.35, from.y), new THREE.Vector2(7.35, to.y)] : [];
    who.path = [...via, to.clone()];
    who.face.copy(face);
  }
  /** Walk on, then turn to what's in front of them; true once there. */
  function step(who: Walker, delta: number, time: number) {
    const body = who.actor.person;
    let budget = 1.15 * delta;
    while (who.path.length) {
      const target = who.path[0];
      const dx = target.x - body.position.x, dz = target.y - body.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > budget) {
        body.position.x += dx / distance * budget;
        body.position.z += dz / distance * budget;
        turn(body, target, delta, 8);
        who.actor.walk(time * 7.2 + body.id, 1);
        return false;
      }
      body.position.x = target.x; body.position.z = target.y;
      budget -= distance;
      who.path.shift();
      if (!who.path.length) who.arrived = performance.now();
    }
    turn(body, who.face, delta, 5);
    return true;
  }
  function turn(body: THREE.Object3D, toward: THREE.Vector2, delta: number, rate: number) {
    const want = Math.atan2(toward.x - body.position.x, toward.y - body.position.z);
    body.rotation.y += Math.atan2(Math.sin(want - body.rotation.y), Math.cos(want - body.rotation.y)) * Math.min(1, delta * rate);
  }
  /** Behind the desk's pager end, across from whoever works it. */
  const behindEnd = v2(6.0, 1.9);
  /** Beside someone, a little to their right, facing them (for whoever is listening or answering). */
  const besideOf = (spot: Spot) => {
    const { at } = stands[spot];
    const side = at.x > 6.9 ? -1 : 1;
    return new THREE.Vector2(at.x + side * .05, at.y + .75);
  };

  // ---- State -----------------------------------------------------------------------------------------------------------
  let state: BinderScene | null = null;
  let drawnPages = "";
  let drawnWorker = "";
  let token = -1;
  let sweepStart = 0;
  let flipStart = -1;
  let gestureUntil = 0;
  let last = 0;

  function drawPlate(worker: string) {
    const g = plate.g;
    g.fillStyle = "#1d2330"; g.fillRect(0, 0, 400, 172);
    g.fillStyle = "#f4f1ea"; g.font = "bold 84px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(worker, 200, 72);
    g.font = "bold 28px Inter, Arial, sans-serif"; g.fillStyle = "#9aa6b8";
    g.fillText("CLAUDE AGENT", 200, 140);
    plate.texture.needsUpdate = true;
  }

  /** Where the work is right now: the thing being worked, or the binder. */
  const workSpot = (next: BinderScene | null): Spot => next?.kind ? spotOf[next.kind] : "binder";

  function apply(next: BinderScene | null) {
    const previous = state;
    state = next;
    const pagesKey = next ? `${next.mode}|${next.open}|${next.line}|${next.tabs.join()}` : "none";
    if (pagesKey !== drawnPages) { drawnPages = pagesKey; drawLeft(next); drawRight(next); }
    const worker = next?.worker ?? "W-19";
    if (worker !== drawnWorker) { drawnWorker = worker; drawPlate(worker); }
    tabs.forEach((tab, index) => {
      const value = next?.tabs[index] ?? "blank";
      tab.state = value;
      tab.material.color.copy(value === "blank" ? colors.grey : value === "bad" ? colors.bad : tab.color);
      tab.material.emissive.copy(value === "bad" ? colors.badGlow : tab.color);
      tab.material.emissiveIntensity = value === "good" ? .55 : value === "written" ? .12 : 0;
      tab.tab.position.x = pageW + (value === "blank" ? .06 : value === "bad" ? .16 : .1);
    });
    const fresh = !!next && next.token !== token;
    if (next && fresh) {
      token = next.token;
      sweepStart = reduced ? -1e9 : performance.now();
      if (next.open !== null && next.open !== previous?.open && !reduced) flipStart = performance.now();
      gestureUntil = performance.now() + 1600;
    }
    // The queue light box, the door lamp and the residents.
    queueOn.mesh.visible = !!next?.queueOpen;
    queueOff.mesh.visible = !next?.queueOpen;
    queueGlow.intensity = next?.queueOpen ? 5 : 0;
    const count = Math.min(residents.length, next?.residents.count ?? 0);
    const walkIn = fresh && next?.kind === "stranded" && next.residents.state === "served";
    residents.forEach((resident, index) => {
      const body = resident.actor.person;
      if (index >= count) { body.visible = false; resident.leaving = false; return; }
      if (next!.residents.state === "served" && !walkIn) return;
      body.position.set(resident.home.x, .31, resident.home.y);
      body.rotation.y = Math.PI;
      body.visible = !(walkIn && reduced);
      resident.leaving = walkIn;
      resident.delay = performance.now() + 500 + index * 450;
      resident.target.set(door.x, door.z + .3);
    });
    // The import tray, the findings spike, the answer lamps, the build server and the sign-off tray.
    const rows = next?.rows ?? "half";
    stackMaterial.color.set(rowColors[rows]);
    const height = rows === "half" ? .09 : .16;
    stack.scale.y = height;
    stack.position.y = desk.top + .04 + height / 2;
    second.visible = rows === "doubled";
    second.scale.y = .16;
    second.position.y = desk.top + .04 + .16 + .08;
    const shown = next?.findings.tickets ?? 0;
    tickets.forEach((ticket, index) => {
      ticket.visible = index < shown;
      ticket.material = next?.findings.extra && index === shown - 1 ? ticketExtra : ticketPaper;
    });
    const answers = next?.answers ?? "mixed";
    answerLamps.forEach((material, index) => {
      material.emissive.copy(answers === "good" ? colors.green : answers === "bad" ? (index ? colors.alarm : colors.green) : index % 2 ? colors.alarm : colors.amber);
      material.emissiveIntensity = 1.3;
    });
    const merges = next?.merges ?? "waiting";
    signTags.forEach((tag) => { tag.visible = merges === "owned"; });
    sheetMaterial.emissive.set(merges === "unowned" ? "#7a1410" : "#000000");
    // People: Priya and Devon go where the work is (the update loop walks them). From 18:00 Priya heads out and Devon
    // takes the binder.
    const evening = !!next && (next.mode === "evening" || next.mode === "night");
    if (evening) {
      if (priyaWalk && !priyaWalk.gone) send(priyaWalk, entrance, entrance);
      if (ownDevon && !devon.person.visible) {
        devon.person.visible = true;
        devon.person.position.set(entrance.x, .31, entrance.y);
        if (reduced) devon.person.position.set(stands.binder.at.x, .31, stands.binder.at.y);
      }
      send(devonWalk, stands.binder.at, stands.binder.face);
    } else {
      if (priyaWalk?.gone) { priyaWalk.gone = false; priyaWalk.actor.person.visible = true; priyaWalk.actor.person.position.set(entrance.x, .31, entrance.y); }
      if (ownDevon) devon.person.visible = false;
      const spot = workSpot(next);
      send(priyaWalk, stands[spot].at, stands[spot].face);
      // Devon comes over when the thing on the desk is his to raise; otherwise he reads the binder at the far end. The
      // pager and the spike sit at that end: for those he works from behind the desk, so neither he nor his label
      // stands between the camera and the thing.
      if (spot === "pager" || spot === "spike") send(devonWalk, behindEnd, v2(spikeAt.x, spikeAt.z));
      else if (next?.voice === "devon") send(devonWalk, besideOf(spot), stands[spot].at);
      else send(devonWalk, stands.pager.at, v2(binderAt.x, binderAt.z));
    }
  }
  apply(null);

  function sweep(now: number) {
    const reading = state?.clock;
    if (!reading) {
      hand.rotation.z = 0;
      lamps.forEach((lamp) => { (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity = 0; });
      return;
    }
    const perMinute = 320;
    const elapsed = now - sweepStart;
    const first = Math.min(reading.minutes, elapsed / perMinute);
    const overrun = reading.settled ? 0 : Math.max(0, Math.min(clockLimit - reading.minutes, (elapsed - reading.minutes * perMinute - 300) / (perMinute * .6)));
    const shown = first + overrun;
    hand.rotation.z = -shown / clockLimit * Math.PI * 2;
    const ranOut = !reading.settled && shown >= clockLimit - .001;
    handMaterial.emissive.copy(reading.settled ? colors.handGood : overrun > 0 ? colors.handLate : colors.white);
    lamps.forEach((lamp, index) => {
      const material = lamp.material as THREE.MeshStandardMaterial;
      const minute = index + 1;
      const lit = minute <= Math.floor(shown + .001);
      const late = minute > reading.minutes;
      material.emissive.copy(late || ranOut ? colors.alarm : reading.settled ? colors.green : colors.amber);
      material.emissiveIntensity = lit ? (ranOut ? 1.4 + Math.sin(now / 90) * .8 : 1.6) : 0;
    });
  }

  // The camera follows the work on every screen: the thing on the desk (or being read about), pulled toward the clock
  // when the incident clock is running on it; the door while residents wait or walk in; the binder while pages are
  // written; on Devon's evening and night, the thing his latest page sent him to.
  const focusAt = new THREE.Vector3();
  const clockAt = new THREE.Vector3(clock.x, 1.6, clock.z);
  const focusNow = (): THREE.Vector3 | null => {
    if (!state) return stands.binder.look;
    const spot = workSpot(state);
    if (state.mode === "writing") return stands.binder.look;
    const look = stands[spot].look;
    // The clock and the pager are far apart: while an alarm's result is read, frame both.
    if (state.clock && state.right !== null && spot === "pager") return focusAt.lerpVectors(look, clockAt, .62);
    if (state.clock && state.right !== null && spot === "cabinet") return focusAt.lerpVectors(look, clockAt, .4);
    return look;
  };

  return {
    set: (reaction: RoomReaction | null) => apply((reaction?.binder as BinderScene | undefined) ?? null),
    focus: focusNow,
    get zoom() {
      const spot = workSpot(state);
      if (state?.clock && state.right !== null && spot === "pager") return 1.05;
      // The small things on the desk (the pager, the spike's tickets, the import tray, the sign-off sheets) are what a
      // result points at, so the camera comes in close enough to read them.
      return spot === "door" ? 1.3 : spot === "binder" ? 1.45 : spot === "cabinet" ? 1.6 : spot === "server" ? 1.9 : 2.5;
    },
    drivesResidents: residentsInRoom.length > 0,
    // Once Priya has gone for the night, her resident copy stays out of the room.
    staging: () => priyaWalk?.gone ? "Priya Shah" : null,
    update(time: number) {
      const delta = last ? Math.min(.1, time - last) : 0;
      last = time;
      const now = performance.now();
      sweep(now);
      // The beacon flashes while nobody is in charge; the pager buzzes when it's answered.
      const beaconMaterial = beacon.material as THREE.MeshStandardMaterial;
      beaconMaterial.emissiveIntensity = state?.alarm ? 1.2 + Math.sin(time * 9) * 1 : 0;
      const buzzing = !!state?.paged && now - sweepStart < 2600;
      pagerMaterial.emissiveIntensity = state?.paged ? (buzzing ? 1.4 + Math.sin(time * 30) * .6 : .8) : 0;
      pager.position.x = pagerAt.x + (buzzing && !reduced ? Math.sin(time * 70) * .006 : 0);
      // The agent's lamp: red while saves are refused, amber blinking while the wrong cause is chased (or a rollback runs,
      // until minute 6, when the old release can't read the changed records), green once the cause is found.
      const cause = state?.cause ?? "open";
      const rolling = cause === "rollback" && now - sweepStart < 6 * 320;
      workerMaterial.emissive.copy(cause === "found" ? colors.found : cause === "chasing" || rolling ? colors.chasing : colors.alarm);
      workerMaterial.emissiveIntensity = cause === "chasing" || rolling ? 1 + Math.sin(time * 12) * .9 : 1.3;
      // The build server: green when the run went through, red blinking when it stopped or ran with every check off.
      const run = state?.server ?? "idle";
      serverMaterial.emissive.copy(run === "ran" ? colors.found : run === "idle" ? colors.amber : colors.alarm);
      serverMaterial.emissiveIntensity = run === "idle" ? .5 : run === "ran" ? 1.4 : 1 + Math.sin(time * 10) * .9;
      // Residents left at the door when minute 10 passed: a red lamp over the door.
      doorLampMaterial.emissiveIntensity = state?.residents.state === "stranded" && state.residents.count > 0 ? 1.4 + Math.sin(time * 8) * .8 : 0;
      // The page turning.
      if (flipStart >= 0) {
        const t = Math.min(1, (now - flipStart) / 650);
        flipPivot.visible = t < 1;
        flipPivot.rotation.y = -t * Math.PI;
        if (t >= 1) flipStart = -1;
      }
      // Residents walking in through the door once staff take requests.
      residents.forEach((resident, index) => {
        if (!resident.leaving || !resident.actor.person.visible || now < resident.delay) {
          if (resident.actor.person.visible) {
            // Waiting at the door: they talk among themselves and look about.
            if ((Math.floor(time / 3) + index) % 3 === 0) resident.actor.act("Idle_Talking_Loop"); else resident.actor.walk(0, 0);
          }
          return;
        }
        const body = resident.actor.person;
        const dx = resident.target.x - body.position.x, dz = resident.target.y - body.position.z;
        const distance = Math.hypot(dx, dz);
        if (distance > .05) {
          const stride = Math.min(distance, 1.6 * delta);
          body.position.x += dx / distance * stride;
          body.position.z += dz / distance * stride;
          body.rotation.y = Math.atan2(dx, dz);
          resident.actor.walk(time * 9 + index, 1);
        } else if (resident.target.y > door.z) resident.target.set(door.x, door.z - .5);
        else body.visible = false;
      });
      const gesture = now < gestureUntil;
      const evening = !!state && (state.mode === "evening" || state.mode === "night");
      // Priya works whatever is in front of her: at it while it's on the desk, a hand to it as the move is made, and a
      // word with whoever raised it while the result is read. On her way out at 18:00 she leaves the room.
      if (priyaWalk && !priyaWalk.gone) {
        const there = step(priyaWalk, delta, time);
        // Gone: hidden, and parked well outside the frame, because her "Talk to" label follows her body, not its visibility.
        if (there && evening) { priyaWalk.gone = true; priyaWalk.actor.person.visible = false; priyaWalk.actor.person.position.set(entrance.x - 40, .31, entrance.y); }
        else if (there) {
          const actor = priyaWalk.actor;
          if (state?.right !== null && state?.right !== undefined && gesture) { actor.walk(0, 0); actor.act(state.right ? "Interact" : "Idle_Talking_Loop"); }
          else if (state?.mode === "writing") actor.work(time * 6.5, "type");
          else if (state?.right !== null && state?.right !== undefined) { if (Math.floor(time / 2.6) % 2) actor.work(time * 4.2, "general"); else { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); } }
          else if (Math.floor(time / 3.4) % 3 === 2) { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
          else actor.work(time * 4.2, "general");
        }
      }
      // Devon: listening in (and speaking when it's his), reading the binder; from 18:00 turning to each page as it comes up.
      if (devonWalk && devon.person.visible) {
        const there = step(devonWalk, delta, time);
        if (there) {
          const actor = devonWalk.actor;
          if (evening) { if (gesture) actor.work(time * 6, "general"); else { actor.walk(0, 0); actor.act("Idle_Loop"); } }
          else if (state?.voice === "devon" && state.right === null) { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
          else if (Math.floor(time / 4.1) % 2) actor.work(time * 3.6, "general");
          else actor.walk(0, 0);
        }
      }
    },
  };
}
