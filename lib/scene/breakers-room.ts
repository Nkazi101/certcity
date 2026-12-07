// Busch Stadium's guest services control room as a breaker panel (components/breaker-panel-desk.tsx drives it through
// RoomReaction.breakers). An industrial electrical panel stands on a plinth in the middle of the room, clear of the
// operations desks: grey enamel, yellow-and-black hazard edging, one breaker per failure circuit (and one for the retry
// budget) with a lever, an amber-ringed lamp and a stamped plate naming the circuit and, under it, what it does (in the
// answers' words). Across the top, the dial reads model calls per question against the 1.5 agreed with ticketing, and the
// TICKETING beacon beside it spins red once our calls pass our part of that budget. Over the dial a backup sign lights
// while new questions start on claude-haiku-5-5 (a breaker is open). To the right the scoreboard counts fans answered
// against error pages, a wire tray in front of the panel fills with the error pages fans saw, and the guest-safety desk
// beside the scoreboard collects the declined questions passed to it. A wrong move trips its breaker: the lever drops and
// the lamp goes red. Static frames go into the room (batched); everything that changes goes into the scene.
// The two people work the mission (drivesResidents): Dev Okafor stands at the panel, faces the lit breaker, reaches for
// its lever on a move and turns to where the result shows (the dial, the tray, the backup sign); on a run he steps back
// with his hands off it. Alex Rivera keeps the fans' line by the scoreboard, talks a busy reply out, carries a declined
// question to the safety desk, and turns to the beacon to talk to ticketing when it spins.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import type { RoomReaction } from "./room-reactions";
import { Routine } from "./routine";
import type { Stop } from "./routine";

export type BreakersSeen = "answer" | "busy" | "safety" | "cut" | "error" | "left";
/** Where the result of a move shows: the lit breaker, the dial, the error-page tray, the safety desk or the backup sign. */
export type BreakersView = "lit" | "dial" | "tray" | "safety" | "sign";
export type BreakersScene = {
  /** Each breaker left to right: its stamped name, the handling it's wired or thrown to (null: not wired), its lamp. */
  breakers: readonly { id: string; plate: string; handling: string | null; lamp: "off" | "ok" | "bad" }[];
  /** The dial: model calls so far against questions so far (1.5 per question is the red line). */
  calls: number;
  questions: number;
  /** What fans ended up with, for the scoreboard; error pages also land in the tray. */
  seen: Readonly<Record<BreakersSeen, number>>;
  /** The latest question through the panel: its breaker flashes and the scoreboard names what the fan saw. */
  last: { token: number; breaker: string; id: string; correct: boolean; saw: BreakersSeen } | null;
  /** The breaker a question waiting by hand has lit (amber, slow pulse), if any. */
  lit?: string | null;
  /** Our calls have passed our part of the budget agreed with ticketing (the extra came out of ticketing's part). */
  ticketing: boolean;
  /** The scoreboard's heading ("SATURDAY · FIRST INNING"). */
  title: string;
  /** New questions start on the backup model (a breaker is open): the sign over the dial is lit. */
  backup?: boolean;
  /** Declined questions passed to the safety desk so far (papers in its tray). */
  safety?: number;
  /** A result is being read by hand, and where it shows (the camera and Dev turn to it). */
  reviewing?: boolean;
  view?: BreakersView | null;
  /** The panel runs on its wiring with nobody at it (a normal inning, game two): Dev stands back, hands off. */
  handsOff?: boolean;
};

const limit = 1.5;
const meterMax = 3;
const spacing = .47;
const breakerY = 1.86;
const plateY = 1.33;
const sawWords: Record<BreakersSeen, [string, string]> = {
  answer: ["ANSWERED", "#3fae6a"], busy: ["BUSY REPLY", "#d9a21b"], safety: ["SAFETY DESK", "#4f86c6"],
  cut: ["CUT OFF MID-SENTENCE", "#e0752b"], error: ["ERROR PAGE", "#d8402b"], left: ["LEFT WITHOUT AN ANSWER", "#8a8f94"],
};

function canvasTexture(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { canvas, texture, g: canvas.getContext("2d")! };
}

/** Yellow-and-black hazard stripes, tiled along a strip. */
function hazard(length: number, vertical: boolean) {
  const { canvas, texture, g } = canvasTexture(128, 32);
  g.fillStyle = "#f2c230";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = "#1d1d1b";
  for (let x = -32; x < canvas.width + 32; x += 32) {
    g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.closePath(); g.fill();
  }
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(length / .4, 1);
  if (vertical) { texture.center.set(.5, .5); texture.rotation = Math.PI / 2; }
  return new THREE.MeshStandardMaterial({ map: texture, roughness: .7 });
}

function wrapWords(g: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > width && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** The panel's place and turn in the room, and a point on its face (local x along the panel, y up, z out of its face) in
 *  room coordinates. The control room hangs light bars at y 3.45 over z -2.07 (room-scenes.ts `operations`); from the
 *  mission camera a panel behind them (z -2.55, as first built) had its dial and the TICKETING beacon hidden by the bars,
 *  so it stands in front of them, clear of the left desk (x 0.67) and with the scoreboard moved right to make room. */
const panelAt = { x: 3.0, z: -1.6, turn: .1 };
/** The scoreboard, right of the panel and clear of its end. */
const boardAt = { x: 6.35, z: -1.95, turn: .22 };
function onPanel(x: number, y: number, z: number): [number, number, number] {
  const cos = Math.cos(panelAt.turn), sin = Math.sin(panelAt.turn);
  return [panelAt.x + x * cos + z * sin, y, panelAt.z - x * sin + z * cos];
}
/** A breaker's lamp and lever (index 0-7, left to right), for the room's labels and the camera. */
export const breakerPoint = (index: number, lift = 0): [number, number, number] => onPanel((index - 3.5) * spacing, breakerY + lift, .26);
/** The dial at the top of the panel. */
export const dialPoint: [number, number, number] = onPanel(0, 2.9, .05);
/** The backup sign over the dial. */
export const signPoint: [number, number, number] = onPanel(0, 3.46, .05);
/** The error-page tray in front of the panel's right end, out of Dev's way along the breakers. */
export const trayPoint: [number, number, number] = [4.55, .95, -.2];
/** The guest-safety desk in front of the scoreboard (clear of the room's shelf at x 5.97), and the fans' screen (the
 *  scoreboard) where Alex keeps the line. */
export const safetyPoint: [number, number, number] = [4.9, 1.0, .75];
export const screenPoint: [number, number, number] = [boardAt.x, 1.75, boardAt.z + .05];

export function buildBreakersRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  // ---- The panel on its plinth, in the middle of the room, turned a little toward the camera ----
  const at = panelAt;
  const frame = kit.group(room, [at.x, 0, at.z], at.turn);
  const live = new THREE.Group();
  live.position.set(at.x, 0, at.z);
  live.rotation.y = at.turn;
  scene.add(live);

  const enamel = kit.material("#8e979b");
  const enamelDark = kit.material("#6c767b");
  const steel = kit.material("#40474b");
  kit.box(frame, [0, .4, 0], [4.3, .18, .62], steel, true);
  for (const x of [-1.9, 1.9]) kit.box(frame, [x, .6, 0], [.16, .3, .42], steel, true);
  kit.box(frame, [0, 1.62, 0], [4.1, 1.75, .3], enamel, true);
  kit.box(frame, [0, 1.6, .155], [3.84, 1.5, .02], enamelDark);
  // Hazard edging round the door.
  const across = hazard(4.1, false), down = hazard(1.75, true);
  for (const y of [2.455, .785]) { const strip = new THREE.Mesh(new THREE.BoxGeometry(4.1, .08, .02), across); strip.position.set(0, y, .162); frame.add(strip); }
  for (const x of [-2.01, 2.01]) { const strip = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.75, .02), down); strip.position.set(x, 1.62, .162); frame.add(strip); }
  // The top rail: the meter's backplate, the panel's name and the ticketing beacon's bracket.
  kit.box(frame, [0, 2.9, -.02], [1.42, .78, .07], steel, true);
  kit.box(frame, [0, 2.53, -.02], [.22, .1, .1], steel);
  kit.sign(frame, "GAME-DAY BREAKERS", [-1.35, 2.7, .02], 1.25, ["#3b4246", "#f2c230"]);
  kit.box(frame, [1.38, 2.6, 0], [.5, .12, .3], steel, true);
  kit.sign(frame, "TICKETING", [1.38, 2.47, .16], .62, ["#3b4246", "#f3efe6"]);

  // The breakers: a housing, a slot, a lever, a lamp and a stamped plate each.
  const housing = kit.material("#2f3538");
  const slot = kit.material("#121516");
  const levers: { pivot: THREE.Group; angle: number; target: number }[] = [];
  const lamps: { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial; flashUntil: number; state: "off" | "ok" | "bad" }[] = [];
  const plates: { canvas: HTMLCanvasElement; texture: THREE.CanvasTexture; g: CanvasRenderingContext2D; drawn: string }[] = [];
  const leverGeometry = new THREE.BoxGeometry(.07, .22, .07);
  const tipGeometry = new THREE.BoxGeometry(.1, .06, .1);
  const leverMaterial = new THREE.MeshStandardMaterial({ color: "#1b1b1b", roughness: .5 });
  const tipMaterial = new THREE.MeshStandardMaterial({ color: "#f2c230", roughness: .5 });
  const lampGeometry = new THREE.SphereGeometry(.055, 14, 10);
  for (let index = 0; index < 8; index += 1) {
    const x = (index - 3.5) * spacing;
    kit.box(frame, [x, breakerY, .19], [.34, .5, .08], housing, true);
    kit.box(frame, [x, breakerY, .232], [.07, .28, .01], slot);
    kit.box(frame, [x, breakerY + .36, .175], [.15, .15, .04], housing, true);
    const pivot = new THREE.Group();
    pivot.position.set(x, breakerY, .24);
    const lever = new THREE.Mesh(leverGeometry, leverMaterial);
    lever.position.y = .11;
    const tip = new THREE.Mesh(tipGeometry, tipMaterial);
    tip.position.y = .23;
    pivot.add(lever, tip);
    live.add(pivot);
    levers.push({ pivot, angle: Math.PI - .5, target: Math.PI - .5 });
    const material = new THREE.MeshStandardMaterial({ color: "#3a3a36", emissive: "#000000", emissiveIntensity: 0, roughness: .3 });
    const mesh = new THREE.Mesh(lampGeometry, material);
    mesh.position.set(x, breakerY + .36, .21);
    live.add(mesh);
    lamps.push({ mesh, material, flashUntil: 0, state: "off" });
    const plate = canvasTexture(256, 200);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.44, .344), new THREE.MeshBasicMaterial({ map: plate.texture, toneMapped: false }));
    face.position.set(x, plateY, .168);
    live.add(face);
    plates.push({ ...plate, drawn: "" });
  }

  // The capacity meter: a dial across the top, green to amber to the red line at 1.5 calls per question.
  const dial = canvasTexture(512, 280);
  const dialFace = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .71), new THREE.MeshBasicMaterial({ map: dial.texture, toneMapped: false }));
  dialFace.position.set(0, 2.9, .02);
  live.add(dialFace);
  const needle = new THREE.Group();
  needle.position.set(0, 2.6, .04);
  const needleBar = new THREE.Mesh(new THREE.BoxGeometry(.025, .5, .015), new THREE.MeshStandardMaterial({ color: "#1d1d1b", emissive: "#c8402b", emissiveIntensity: .25 }));
  needleBar.position.y = .25;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .03, 16), new THREE.MeshStandardMaterial({ color: "#1d1d1b" }));
  hub.rotation.x = Math.PI / 2;
  needle.add(needleBar, hub);
  live.add(needle);
  let needleValue = 0, needleTarget = 0;

  // The ticketing beacon: dark until the assistant spends ticketing's share, then a spinning red light.
  const beaconMaterial = new THREE.MeshStandardMaterial({ color: "#5a1d16", emissive: "#ff3b24", emissiveIntensity: 0, transparent: true, opacity: .92 });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(.11, .13, .22, 18), beaconMaterial);
  beacon.position.set(1.38, 2.77, 0);
  live.add(beacon);
  const beaconLight = new THREE.PointLight("#ff3b24", 0, 3.5, 2);
  beaconLight.position.set(1.38, 2.9, .3);
  live.add(beaconLight);

  // ---- The scoreboard to the right: fans answered against error pages ----
  const board = kit.group(room, [boardAt.x, 0, boardAt.z], boardAt.turn);
  for (const x of [-.85, .85]) kit.box(board, [x, 1.3, -.04], [.1, 2.0, .1], steel, true);
  kit.box(board, [0, 2.05, -.06], [2.12, 1.2, .1], kit.material("#1e2a24"), true);
  const score = canvasTexture(1024, 580);
  const scoreFace = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.13), new THREE.MeshBasicMaterial({ map: score.texture, toneMapped: false }));
  scoreFace.position.set(boardAt.x + Math.sin(boardAt.turn) * .005, 2.05, boardAt.z + Math.cos(boardAt.turn) * .005);
  scoreFace.rotation.y = boardAt.turn;
  scene.add(scoreFace);

  // ---- The error-page tray in front of the panel ----
  const tray = { x: trayPoint[0], z: trayPoint[2] };
  kit.box(room, [tray.x, .84, tray.z], [.9, .05, .62], steel, true);
  for (const dx of [-.4, .4]) for (const dz of [-.26, .26]) kit.box(room, [tray.x + dx, .58, tray.z + dz], [.05, .52, .05], steel);
  kit.box(room, [tray.x, .9, tray.z], [.6, .06, .44], kit.material("#9aa3a6"));
  kit.sign(room, "ERROR PAGES", [tray.x, .62, tray.z + .33], .8, ["#3b4246", "#ff9b85"]);
  const pageGeometry = new THREE.BoxGeometry(.42, .012, .3);
  const bandGeometry = new THREE.BoxGeometry(.42, .014, .07);
  const paper = new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: .9 });
  const red = new THREE.MeshStandardMaterial({ color: "#d8402b", emissive: "#d8402b", emissiveIntensity: .25, roughness: .8 });
  const pages: THREE.Group[] = [];
  for (let index = 0; index < 28; index += 1) {
    const page = new THREE.Group();
    page.add(new THREE.Mesh(pageGeometry, paper));
    const band = new THREE.Mesh(bandGeometry, red);
    band.position.z = -.115;
    page.add(band);
    page.position.set(tray.x + ((index * 37) % 7 - 3) * .006, .94 + index * .013, tray.z + ((index * 53) % 5 - 2) * .006);
    page.rotation.y = ((index * 29) % 9 - 4) * .03;
    page.visible = false;
    scene.add(page);
    pages.push(page);
  }

  // ---- The backup sign over the dial: lit while new questions start on the backup model ----
  kit.box(frame, [0, 3.46, -.03], [1.72, .3, .06], steel, true);
  const sign = canvasTexture(1024, 160);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.64, .256), new THREE.MeshBasicMaterial({ map: sign.texture, toneMapped: false }));
  signFace.position.set(0, 3.46, .01);
  live.add(signFace);
  const signLight = new THREE.PointLight("#ffb020", 0, 3, 2);
  signLight.position.set(0, 3.4, .5);
  live.add(signLight);
  let signDrawn: boolean | null = null;
  function drawSign(on: boolean) {
    if (signDrawn === on) return;
    signDrawn = on;
    const { g, canvas, texture } = sign;
    g.fillStyle = on ? "#3a2a08" : "#24282a";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = on ? "#ffb020" : "#4a5054"; g.lineWidth = 8; g.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
    g.fillStyle = on ? "#ffc547" : "#5d6468";
    g.font = "bold 58px Inter, Arial, sans-serif"; g.textAlign = "center";
    g.fillText("NEW QUESTIONS → claude-haiku-5-5", canvas.width / 2, 100);
    g.textAlign = "start";
    texture.needsUpdate = true;
  }
  drawSign(false);

  // ---- The guest-safety desk beside the scoreboard: a declined question lands in its in-tray ----
  const desk = { x: safetyPoint[0], z: safetyPoint[2] };
  const wood = kit.material("#9b7a55");
  kit.box(room, [desk.x, .78, desk.z], [1.0, .06, .6], wood, true);
  for (const dx of [-.44, .44]) for (const dz of [-.24, .24]) kit.box(room, [desk.x + dx, .45, desk.z + dz], [.05, .64, .05], steel);
  kit.box(room, [desk.x + .18, .84, desk.z], [.44, .06, .34], kit.material("#5d7fa8"));
  kit.sign(room, "SAFETY DESK", [desk.x, .55, desk.z + .31], .9, ["#24476e", "#eaf2fb"]);
  const slipGeometry = new THREE.BoxGeometry(.34, .01, .24);
  const slipMaterial = new THREE.MeshStandardMaterial({ color: "#eaf2fb", emissive: "#4f86c6", emissiveIntensity: .25, roughness: .85 });
  const slips: THREE.Mesh[] = [];
  for (let index = 0; index < 14; index += 1) {
    const slip = new THREE.Mesh(slipGeometry, slipMaterial);
    slip.position.set(desk.x + .18 + ((index * 31) % 5 - 2) * .006, .88 + index * .012, desk.z + ((index * 17) % 5 - 2) * .006);
    slip.rotation.y = ((index * 23) % 7 - 3) * .04;
    slip.visible = false;
    scene.add(slip);
    slips.push(slip);
  }

  let state: BreakersScene | null = null;
  let litIndex = -1;
  /** The latest move, until the people have reacted to it. */
  let fresh: { breaker: number; saw: BreakersSeen; reviewing: boolean; view: BreakersView | null } | null = null;
  let lastToken = -1;
  let dialDrawn = "";
  let scoreDrawn = "";

  function drawPlate(index: number, plate: string, handling: string | null, lamp: string) {
    const target = plates[index];
    const key = `${plate}|${handling}|${lamp}`;
    if (target.drawn === key) return;
    target.drawn = key;
    const { g, canvas, texture } = target;
    g.fillStyle = "#c9ced0";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = "#7b8488"; g.lineWidth = 6; g.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
    g.fillStyle = lamp === "bad" ? "#8f2318" : "#2f3538";
    g.fillRect(10, 10, canvas.width - 20, 64);
    g.fillStyle = "#f3efe6";
    g.font = "bold 30px Inter, Arial, sans-serif";
    g.textAlign = "center";
    const titleLines = wrapWords(g, plate, canvas.width - 30);
    if (titleLines.length > 1) { g.font = "bold 25px Inter, Arial, sans-serif"; titleLines.forEach((line, row) => g.fillText(line, canvas.width / 2, 38 + row * 26)); }
    else g.fillText(plate, canvas.width / 2, 53);
    g.fillStyle = handling ? "#1d1d1b" : "#6c767b";
    g.font = "bold 28px Inter, Arial, sans-serif";
    const lines = wrapWords(g, handling ?? "NOT WIRED", canvas.width - 28).slice(0, 3);
    lines.forEach((line, row) => g.fillText(line, canvas.width / 2, 112 + row * 32 - (lines.length - 1) * 10));
    g.textAlign = "start";
    texture.needsUpdate = true;
  }

  function drawDial(calls: number, questions: number) {
    const ratio = questions ? calls / questions : 0;
    const key = `${calls}|${questions}`;
    if (key === dialDrawn) return;
    dialDrawn = key;
    const { g, canvas, texture } = dial;
    g.fillStyle = "#e8e4d8";
    g.fillRect(0, 0, canvas.width, canvas.height);
    const cx = 256, cy = 260, radius = 210;
    const angle = (value: number) => Math.PI + (value / meterMax) * Math.PI;
    for (const [from, to, color] of [[0, 1, "#3fae6a"], [1, limit, "#e0a21b"], [limit, meterMax, "#d8402b"]] as const) {
      g.beginPath(); g.arc(cx, cy, radius, angle(from), angle(to)); g.lineWidth = 34; g.strokeStyle = color; g.stroke();
    }
    g.fillStyle = "#1d1d1b"; g.font = "bold 26px Inter, Arial, sans-serif"; g.textAlign = "center";
    for (const value of [0, 1, limit, 2, 3]) {
      const a = angle(value);
      g.fillText(value === limit ? "1.5" : String(value), cx + Math.cos(a) * (radius - 52), cy + Math.sin(a) * (radius - 52) + 9);
    }
    g.font = "bold 24px Inter, Arial, sans-serif";
    g.fillText("CALLS PER QUESTION", cx, 132);
    // The reading itself, large enough to read at the mission camera's distance (not only by the needle's colour).
    g.font = "bold 84px Inter, Arial, sans-serif";
    g.fillStyle = ratio > limit + 1e-9 ? "#b3261e" : "#1d1d1b";
    g.fillText(questions ? ratio.toFixed(2) : "–", cx, 222);
    g.textAlign = "start";
    texture.needsUpdate = true;
  }

  function drawScore(breakers: BreakersScene | null) {
    const seen = breakers?.seen;
    const key = breakers ? JSON.stringify([breakers.title, seen, breakers.last?.token, breakers.calls, breakers.questions]) : "none";
    if (key === scoreDrawn) return;
    scoreDrawn = key;
    const { g, canvas, texture } = score;
    g.fillStyle = "#14201a";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#f2c230"; g.font = "bold 40px Inter, Arial, sans-serif";
    g.fillText(`GUEST ASSISTANT · ${breakers?.title ?? "GAME DAY"}`.slice(0, 44), 30, 58);
    const cells: [string, number, string][] = [["FANS ANSWERED", seen?.answer ?? 0, "#5fe08a"], ["ERROR PAGES", seen?.error ?? 0, "#ff5a45"]];
    cells.forEach(([label, value, color], index) => {
      const x = 30 + index * 500;
      g.fillStyle = "#c9d6cc"; g.font = "bold 34px Inter, Arial, sans-serif"; g.fillText(label, x, 120);
      g.fillStyle = color; g.font = "bold 150px Inter, Arial, sans-serif"; g.fillText(String(value), x, 270);
    });
    g.fillStyle = "#c9d6cc"; g.font = "bold 30px Inter, Arial, sans-serif";
    g.fillText(`busy reply ${seen?.busy ?? 0} · safety desk ${seen?.safety ?? 0} · cut off ${seen?.cut ?? 0} · left ${seen?.left ?? 0}`, 30, 340);
    g.fillText(`calls ${breakers?.calls ?? 0} for ${breakers?.questions ?? 0} questions`, 30, 388);
    const last = breakers?.last;
    if (last) {
      const [word, color] = sawWords[last.saw];
      g.fillStyle = color; g.fillRect(20, 420, canvas.width - 40, 130);
      g.fillStyle = "#ffffff"; g.font = "bold 30px Inter, Arial, sans-serif"; g.fillText(`LAST FAN · ${last.id}`, 44, 465);
      g.font = "bold 56px Inter, Arial, sans-serif"; g.fillText(word, 44, 528);
    }
    texture.needsUpdate = true;
  }

  function apply(breakers: BreakersScene | null) {
    state = breakers;
    (breakers?.breakers ?? []).slice(0, 8).forEach((breaker, index) => {
      drawPlate(index, breaker.plate, breaker.handling, breaker.lamp);
      levers[index].target = breaker.handling && breaker.lamp !== "bad" ? .5 : Math.PI - .5;
      lamps[index].state = breaker.lamp;
    });
    if (!breakers) for (let index = 0; index < 8; index += 1) { levers[index].target = Math.PI - .5; lamps[index].state = "off"; }
    drawDial(breakers?.calls ?? 0, breakers?.questions ?? 0);
    drawScore(breakers);
    needleTarget = breakers?.questions ? Math.min(meterMax, breakers.calls / breakers.questions) : 0;
    const errors = breakers?.seen.error ?? 0;
    pages.forEach((page, index) => { page.visible = index < errors; });
    if (breakers?.last && breakers.last.token !== lastToken) {
      lastToken = breakers.last.token;
      const index = breakers.breakers.findIndex(({ id }) => id === breakers.last!.breaker);
      if (index >= 0) lamps[index].flashUntil = performance.now() + 1300;
      fresh = { breaker: Math.max(0, index), saw: breakers.last.saw, reviewing: !!breakers.reviewing, view: breakers.view ?? null };
    }
    if (!breakers?.last) lastToken = -1;
    litIndex = breakers?.lit ? breakers.breakers.findIndex(({ id }) => id === breakers.lit) : -1;
    drawSign(!!breakers?.backup);
    const papers = breakers?.safety ?? 0;
    slips.forEach((slip, index) => { slip.visible = index < papers; });
  }
  apply(null);

  // ---- The people: Dev at the panel, Alex at the fans' line ----------------------------------------------------------
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  const flat = ([x, , z]: readonly [number, number, number]) => v(x, z);
  /** Where Dev stands to work a breaker: in front of it, facing the panel. */
  const atBreaker = (index: number, seconds: readonly [number, number] = [6, 9]): Stop => {
    const [x, , z] = onPanel((index - 3.5) * spacing, 0, .66);
    const [fx, , fz] = onPanel((index - 3.5) * spacing, 0, 0);
    return { at: v(x, z), face: v(fx, fz), activity: "work", seconds };
  };
  // Dev steps back between the panel and the front desk (z 0.98). Alex keeps the fans' line under the scoreboard and
  // works the safety desk from its front: from the mission camera the room's tall shelf (x 5.97-7.27, z 0.32-1.04)
  // hides anyone standing between it and the panel, so she never stops there, and walks round it by the gap at x 5.7.
  const stepBack: Stop = { at: v(3.2, -.35), face: flat(dialPoint), activity: "stand", seconds: [20, 30] };
  const devRound: Stop[] = [atBreaker(2, [7, 10]), { ...atBreaker(4), face: flat(dialPoint), activity: "stand", seconds: [3, 5] }, atBreaker(6, [6, 9]), atBreaker(1, [5, 8])];
  const fansLine: Stop = { at: v(6.25, -.95), face: v(6.0, .5), activity: "talk", seconds: [6, 9] };
  // The safety desk from its front right corner, reached through the gap between the desk (x 5.4) and the shelf.
  const atSafety: Stop = { at: v(5.55, 1.4), face: v(desk.x, desk.z), via: [v(5.7, -.1)], activity: "browse", seconds: [5, 5] };
  const alexRound: Stop[] = [
    fansLine,
    { at: v(6.9, -1.15), face: flat(screenPoint), activity: "stand", seconds: [4, 6] },
    { ...atSafety, seconds: [4, 6] },
  ];
  const toBeacon: Stop = { at: v(6.3, -1.1), face: flat(onPanel(1.38, 2.77, 0)), activity: "talk", seconds: [6, 6] };
  const dev = residents[1] ? new Routine(residents[1], devRound, 0, 11) : null;
  const alex = residents[0] ? new Routine(residents[0], alexRound, 0, 23) : null;
  const devBody = residents[1]?.person;
  const near = (body: THREE.Object3D | undefined, stop: Stop) => !body || Math.hypot(body.position.x - stop.at.x, body.position.z - stop.at.y) < .25;
  let clock = 0;
  /** Dev's beat on the latest move: reach for the lever, then turn to where it shows. Timed from when he gets there. */
  let devBeat: { index: number; reachUntil: number; lookUntil: number; face: THREE.Vector2 | null; since: number; arrived: boolean } | null = null;
  /** Alex's errand: the safety desk, a busy reply talked out, or ticketing on the phone. */
  let alexErrand: { stop: Stop; until: number } | null = null;
  let ticketingSeen = false;
  let backupWas = false;
  let glanceUntil = 0;
  const viewFace = (view: BreakersView | null): THREE.Vector2 | null => view === "dial" ? flat(dialPoint) : view === "tray" ? v(trayPoint[0], trayPoint[2])
    : view === "sign" ? flat(signPoint) : view === "safety" ? v(desk.x, desk.z) : null;

  function people(delta: number, time: number) {
    clock += delta;
    if (fresh) {
      const move = fresh;
      fresh = null;
      if (move.reviewing) devBeat = { index: move.breaker, reachUntil: 0, lookUntil: 0, face: viewFace(move.view), since: clock, arrived: false };
      if (move.saw === "safety") alexErrand = { stop: atSafety, until: clock + 8 };
      else if (move.saw === "busy" && move.reviewing) alexErrand = { stop: fansLine, until: clock + 5 };
    }
    if (state?.ticketing && !ticketingSeen) { ticketingSeen = true; if (!alexErrand) alexErrand = { stop: toBeacon, until: clock + 7 }; }
    if (!state?.ticketing) ticketingSeen = false;
    const backup = !!state?.backup;
    if (backupWas && !backup && state?.handsOff) glanceUntil = clock + 3;
    backupWas = backup;
    if (devBeat && !devBeat.arrived) {
      const spot = atBreaker(devBeat.index);
      if (near(devBody, spot) || clock - devBeat.since > 6) { devBeat.arrived = true; devBeat.reachUntil = clock + 1.4; devBeat.lookUntil = clock + 1.4 + 5; }
    }
    if (dev) {
      const lit = litIndex >= 0 ? litIndex : null;
      let doing: "reach" | undefined;
      if (state?.handsOff) dev.send(clock < glanceUntil ? { ...stepBack, face: flat(signPoint) } : stepBack);
      else if (devBeat && (!devBeat.arrived || clock < devBeat.lookUntil)) {
        const spot = atBreaker(devBeat.index);
        const reaching = devBeat.arrived && clock < devBeat.reachUntil;
        dev.send({ ...spot, face: reaching || !devBeat.face ? spot.face : devBeat.face, activity: "stand" });
        if (reaching) doing = "reach";
      } else if (lit !== null) { devBeat = null; dev.send(atBreaker(lit)); }
      else if (state?.reviewing && devBeat) dev.send({ ...atBreaker(devBeat.index), face: devBeat.face ?? atBreaker(devBeat.index).face, activity: "stand" });
      else { devBeat = null; dev.release(clock); }
      dev.update(delta, time, clock, doing === "reach" && dev.settled ? (actor) => { actor.walk(0, 0); actor.act("Interact"); } : undefined);
    }
    if (alex) {
      if (alexErrand && clock < alexErrand.until) alex.send(alexErrand.stop);
      else { alexErrand = null; alex.release(clock); }
      alex.update(delta, time, clock);
    }
  }

  /** Where the camera looks: the lit breaker while a question waits, where the result shows while it is read, the dial
   *  while a day plays on the wiring, the whole panel otherwise. */
  const focusPoint = new THREE.Vector3();
  function focus(): THREE.Vector3 {
    const current = state;
    if (!current) return focusPoint.set(panelAt.x + .6, 1.9, panelAt.z + .4);
    if (current.reviewing && current.view) {
      const index = current.last ? current.breakers.findIndex(({ id }) => id === current.last!.breaker) : -1;
      const from = new THREE.Vector3(...breakerPoint(Math.max(0, index)));
      const to = current.view === "dial" ? new THREE.Vector3(...dialPoint) : current.view === "sign" ? new THREE.Vector3(...signPoint)
        : current.view === "tray" ? new THREE.Vector3(...trayPoint) : current.view === "safety" ? new THREE.Vector3(...safetyPoint) : from.clone();
      // The dial and the backup sign sit high on the panel: frame them squarely so the reading is legible.
      return focusPoint.lerpVectors(from, to, current.view === "lit" ? 0 : current.view === "dial" || current.view === "sign" ? .85 : .6);
    }
    if (litIndex >= 0) {
      const [x, y, z] = breakerPoint(litIndex, -.15);
      return focusPoint.set((x * 2 + dialPoint[0]) / 3, y, z);
    }
    return focusPoint.set(dialPoint[0], 2.3, dialPoint[2] + .3);
  }

  const lampColor = { ok: new THREE.Color("#4fe08a"), bad: new THREE.Color("#ff3b24"), amber: new THREE.Color("#ffb020") };
  let previous = 0;
  return {
    set(reaction: RoomReaction | null) {
      apply((reaction?.breakers as BreakersScene | undefined) ?? null);
    },
    focus,
    zoom: 1.6,
    drivesResidents: residents.length >= 2,
    update(time: number) {
      const delta = Math.min(.1, previous ? time - previous : 0);
      previous = time;
      people(delta, time);
      signLight.intensity = state?.backup ? 2.2 + Math.sin(time * 3) * .4 : 0;
      const now = performance.now();
      const ease = Math.min(1, delta * 9);
      for (const lever of levers) {
        lever.angle += (lever.target - lever.angle) * ease;
        lever.pivot.rotation.x = lever.angle;
      }
      for (let index = 0; index < lamps.length; index += 1) {
        const lamp = lamps[index];
        if (now < lamp.flashUntil || index === litIndex) {
          lamp.material.emissive.copy(lampColor.amber);
          lamp.material.emissiveIntensity = index === litIndex && now >= lamp.flashUntil ? 1.3 + Math.sin(time * 5) * .7 : 1.2 + Math.sin(time * 18) * .9;
        } else if (lamp.state === "off") lamp.material.emissiveIntensity = 0;
        else {
          lamp.material.emissive.copy(lamp.state === "bad" ? lampColor.bad : lampColor.ok);
          lamp.material.emissiveIntensity = lamp.state === "bad" ? 1.4 + Math.sin(time * 7) * .5 : 1.1;
        }
      }
      needleValue += (needleTarget - needleValue) * Math.min(1, delta * 4);
      needle.rotation.z = Math.PI / 2 - (needleValue / meterMax) * Math.PI + (needleValue > limit ? Math.sin(time * 40) * .02 : 0);
      const alarm = !!state?.ticketing;
      beaconMaterial.emissiveIntensity = alarm ? 1.2 + Math.max(0, Math.sin(time * 9)) * 1.6 : 0;
      beaconLight.intensity = alarm ? 2 + Math.max(0, Math.sin(time * 9)) * 4 : 0;
      beacon.rotation.y = alarm ? time * 6 : 0;
    },
  };
}
