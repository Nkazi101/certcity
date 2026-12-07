// Maplewood School's family notice station as a pilot scoreboard (components/scoreboard-desk.tsx drives it through
// RoomReaction.scoreboard). A sports scoreboard stands on two posts in front of the notice wall, angled toward the room:
// matte black, amber LED digits, white lettering. It shows the stopwatch pair (minutes a reply before and after the
// rewrite, each split into drafting in amber and review in white), the drafts sent back, the families misinformed, the
// minutes before and after across every notice handled, the survey's responses by weekday with the weekend bars empty,
// and the headline line, lit green when the measurements support it and red when it's inflated, with a lamp bar under the
// board in the same colour. To the right stands the family notice window: each family walks up to it, then leaves
// satisfied or turns back, and the ones who turned back stay at the window (red: misinformed; amber: held up).
// The room's two residents work the mission (drivesResidents): Elena behind the window checks each draft, bends to
// correct one by hand (its slip lands on the SENT BACK tray) or sets a late request in Felicia's tray, and hands the
// reply over when the family reaches the window; Jordan works by the board, walks to its foot when a line goes up, turns
// to the room on a green one, and on a red one reaches up to take it down and goes to tell Elena. With the desk closed
// they work the front office counter on the left.
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { MissionRoom, RoomResident } from "./mission-rooms";
import { dressedFromPortrait } from "./portrait-looks";
import type { RoomReaction } from "./room-reactions";
import { Routine } from "./routine";
import type { Stop } from "./routine";
import type { ScoreboardScene } from "../missions/scoreboard";

export type { ScoreboardScene };

/** The board stands in front of the notice wall (x .55–5.55, z −4.04), clear of the callback bench and its post. */
const boardAt = { x: 3.55, z: -2.95, turn: .35 };
/** The family notice window, right of the board and the benches. */
const windowAt = { x: 6.2, z: -.3 };
const atWindow = new THREE.Vector2(6.2, .45);
const entry = new THREE.Vector2(6.9, 5.7);
const away = new THREE.Vector2(6.75, 3.3);
const exit = new THREE.Vector2(5.6, 6.2);
const crowdSpots = [[7.05, .95], [6.5, 1.25], [7.45, 1.55], [5.95, 1.55], [6.85, 1.95], [7.5, 2.45], [6.3, 2.3], [7.0, 2.85]]
  .map(([x, z]) => new THREE.Vector2(x, z));
const floor = .31;
const amber = "#ffb000";
const v = (x: number, z: number) => new THREE.Vector2(x, z);
/** Where the camera comes in: the board's face, or the notice window and its counter. */
const boardFocus = new THREE.Vector3(boardAt.x, 2.4, boardAt.z);
const windowFocus = new THREE.Vector3(windowAt.x, 1.3, windowAt.z);
/** The board framed higher for a day's or the week's summary, so its headline band clears the taller box below it. */
const summaryFocus = new THREE.Vector3(boardAt.x, 1.95, boardAt.z);
/** The window framed high while a result is read, so the family's walk to it and away shows above the box. */
const outcomeFocus = new THREE.Vector3(windowAt.x, .8, windowAt.z + .7);
/** How fast families walk (metres a second), and how long they stand at the window for the reply. */
const walkSpeed = 1.7;
const windowSeconds = 1.8;

/** A short label that floats over a tray for a moment when a slip lands on it ("+1 SENT BACK"). */
function flashTexture(text: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 128;
  const g = canvas.getContext("2d")!;
  g.fillStyle = color;
  g.beginPath(); g.roundRect(8, 16, 496, 96, 24); g.fill();
  g.fillStyle = "#fffaf0"; g.font = "800 58px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 256, 66);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true });
}

function badgeTexture(symbol: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d")!;
  g.fillStyle = color;
  g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.fill();
  g.lineWidth = 8; g.strokeStyle = "#fffaf0"; g.stroke();
  g.fillStyle = "#fffaf0"; g.font = "bold 74px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(symbol, 64, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true });
}

export function buildScoreboardRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []): MissionRoom {
  const black = kit.material("#151515");
  const steel = kit.material("#2a2a2a");
  // ---- The scoreboard: posts, base plates, the cabinet and its header. ----
  const stand = kit.group(room, [boardAt.x, 0, boardAt.z], boardAt.turn);
  for (const x of [-1.2, 1.2]) {
    kit.box(stand, [x, .93, 0], [.14, 1.24, .14], steel, true);
    kit.box(stand, [x, .34, 0], [.5, .06, .42], steel, true);
  }
  kit.box(stand, [0, 2.5, -.07], [3.72, 2.14, .2], black, true);
  kit.box(stand, [0, 3.66, -.05], [2.5, .2, .16], black, true);
  kit.sign(stand, "PILOT SCOREBOARD", [0, 3.86, .04], 2.0, ["#151515", "#f4f4f0"]);

  // The face: the canvas display and the lamp bar under it.
  const face = new THREE.Group();
  face.position.set(boardAt.x, 0, boardAt.z);
  face.rotation.y = boardAt.turn;
  scene.add(face);
  const canvas = document.createElement("canvas");
  canvas.width = 1360;
  canvas.height = 760;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const display = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.956), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  display.position.set(0, 2.5, .04);
  face.add(display);
  const lampMaterial = new THREE.MeshStandardMaterial({ color: "#202020", emissive: "#2fd46a", emissiveIntensity: 0 });
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(3.3, .1, .08), lampMaterial);
  lamp.position.set(0, 1.36, .04);
  lamp.castShadow = false;
  face.add(lamp);

  // ---- The family notice window. ----
  // An open counter window: a waist-high front, two tall posts and a slim header under the sign, so Elena behind it is
  // seen from the waist up by the room's high camera (a closed upper panel hid her completely).
  const trim = kit.material("#607e87");
  const wood = kit.material("#b08b64");
  const { x: wx, z: wz } = windowAt;
  kit.box(room, [wx, .66, wz], [1.9, .7, .16], trim, true);
  kit.box(room, [wx, 1.05, wz + .13], [1.95, .07, .46], wood, true);
  for (const dx of [-.88, .88]) kit.box(room, [wx + dx, 1.75, wz], [.14, 1.4, .16], trim, true);
  kit.box(room, [wx, 2.42, wz], [1.9, .14, .16], trim, true);
  for (const dx of [-.88, .88]) kit.box(room, [wx + dx, .9, wz - .55], [.08, 1.2, .08], trim);
  kit.sign(room, "FAMILY NOTICES", [wx, 2.72, wz], 1.6, ["#151515", amber]);
  // Two trays on the counter: SENT BACK (a slip per draft Elena corrected by hand) and FELICIA (a slip per late request
  // passed to her), up to ten and eight.
  const tray = (dx: number, label: string) => {
    kit.box(room, [wx + dx, 1.11, wz + .2], [.5, .05, .36], kit.material("#3a3a3a"), true);
    kit.sign(room, label, [wx + dx, 1.22, wz + .39], .5, ["#151515", "#f4f4f0"]);
  };
  tray(.55, "SENT BACK");
  tray(-.55, "FELICIA");
  const slipMaterial = new THREE.MeshStandardMaterial({ color: "#f4ecd8" });
  const slipsOn = (dx: number, edgeColor: string, count: number) => {
    const edgeMaterial = new THREE.MeshStandardMaterial({ color: edgeColor });
    return Array.from({ length: count }, (_, index) => {
      const slip = new THREE.Group();
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(.46, .016, .32), slipMaterial);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(.46, .018, .05), edgeMaterial);
      edge.position.z = .135;
      slip.add(sheet, edge);
      slip.position.set(wx + dx + (index % 2 ? .02 : -.02), 1.15 + index * .02, wz + .2);
      slip.rotation.y = (index % 3 - 1) * .08;
      slip.visible = false;
      scene.add(slip);
      return slip;
    });
  };
  const slips = slipsOn(.55, "#d8402b", 10);
  const feliciaSlips = slipsOn(-.55, "#4f7fa3", 8);
  // "+1" over a tray for a moment when a slip lands on it, so the catch reads from the room's high camera.
  const flashOver = (dx: number, text: string, color: string) => {
    const sprite = new THREE.Sprite(flashTexture(text, color));
    sprite.scale.set(1.0, .25, 1);
    sprite.position.set(wx + dx, 1.62, wz + .3);
    sprite.visible = false;
    scene.add(sprite);
    return sprite;
  };
  const flashes = { sentBack: flashOver(.55, "+1 SENT BACK", "#d8402b"), felicia: flashOver(-.55, "+1 FELICIA", "#4f7fa3") };
  let flashUntil = 0;

  // ---- Families: walkers to the window, and the ones who came back. ----
  const people = new THREE.Group();
  scene.add(people);
  const coats = ["#b0603e", "#5f8f5b", "#4f7fa3", "#8a6a3a", "#a34f6a", "#6f8f86", "#9a7f3a", "#5c6f8f", "#7a5c8f", "#c98a4a", "#4f8a7a"];
  const skins = ["#e0b48f", "#8a5a3c", "#c48b68", "#f0c9a6", "#a8714f"];
  const hairs = ["#2a211c", "#6b4a2f", "#1f1a17", "#8a5a2b"];
  const figure = (index: number) => makePerson(kit, people, [coats[index % coats.length], skins[index % skins.length], hairs[index % hairs.length]], .92 + (index % 3) * .04, index % 7);
  const badges = { satisfied: badgeTexture("✓", "#2f8f4a"), misinformed: badgeTexture("!", "#d8402b"), delayed: badgeTexture("?", "#c98a12") };
  const badge = (material: THREE.SpriteMaterial) => {
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(.36, .36, 1);
    sprite.visible = false;
    scene.add(sprite);
    return sprite;
  };
  const crowd = crowdSpots.map((spot, index) => {
    const actor = figure(index + 6);
    actor.person.position.set(spot.x, floor, spot.y);
    actor.person.rotation.y = Math.atan2(atWindow.x - spot.x, wz - spot.y);
    actor.person.visible = false;
    const mark = badge(badges.misinformed);
    mark.position.set(spot.x, 2.05, spot.y);
    return { actor, mark };
  });
  type Walker = { actor: ReturnType<typeof makePerson>; mark: THREE.Sprite; path: THREE.Vector2[]; leg: number; along: number; waitUntil: number; outcome: string; slot: number; active: boolean };
  const walkers: Walker[] = [0, 1, 2, 3, 4, 5].map((index) => {
    const actor = figure(index);
    actor.person.visible = false;
    return { actor, mark: badge(badges.satisfied), path: [], leg: 0, along: 0, waitUntil: 0, outcome: "satisfied", slot: -1, active: false };
  });

  // ---- The people who work the room: Jordan by the board, Elena behind the window. ----
  // They are the room's residents (the ones you can talk to); if the interior gives none, the room makes them.
  const jordan = residents[0] ?? makePerson(kit, people, ["#d9a441", "#f0c3a0", "#a4532c"], 1, 2, 1, dressedFromPortrait("jordan", "Jordan Chen"));
  const elena = residents[1] ?? makePerson(kit, people, ["#5f8f5b", "#c48b68", "#2a211c"], 1, 3, 1, dressedFromPortrait(undefined, "Elena Brooks"));
  // With the desk closed: the front office counter on the left, as the school's office runs any day.
  const jordanHomeRound: Stop[] = [
    { at: v(-4.35, -2.62), face: v(-4.35, -1.2), activity: "type", seconds: [8, 12] },
    { at: v(-3.3, -2.55), face: v(-3.3, -1.0), activity: "work", seconds: [6, 9] },
  ];
  const elenaHomeRound: Stop[] = [
    { at: v(-2.55, -2.7), face: v(-2.55, -1.2), activity: "type", seconds: [10, 14] },
    { at: v(-2.1, -3.4), face: v(-1.2, -3.4), activity: "work", seconds: [5, 7] },
  ];
  // With the desk open: Jordan between the board and the notice wall, Elena behind the window counter.
  const toBoard = [v(-1.3, -2.4), v(1.0, -1.95)];
  const toWindow = [v(-1.3, -2.4), v(1.0, -1.95), v(4.4, -1.25), v(5.75, -1.15)];
  const jordanPost: Stop = { at: v(2.2, -1.9), face: v(boardAt.x, boardAt.z), via: toBoard, activity: "work", seconds: [5, 8] };
  const jordanRound: Stop[] = [
    { ...jordanPost, via: undefined },
    { at: v(1.5, -2.3), face: v(1.5, -4.0), activity: "browse", seconds: [4, 6] },
  ];
  // Left of the board's face, so his name tag above him stays clear of the headline band he is reading.
  const boardFoot: Stop = { at: v(1.55, -1.75), face: v(boardAt.x, boardAt.z), activity: "work", seconds: [999, 999] };
  const besideElena: Stop = { at: v(5.25, -1.2), face: v(6.2, -.62), activity: "talk", seconds: [999, 999] };
  const counter: Stop = { at: v(6.2, -.62), face: v(6.2, 1.0), via: toWindow, activity: "type", seconds: [6, 9] };
  const elenaRound: Stop[] = [
    { ...counter, via: undefined },
    { at: v(6.5, -.62), face: v(6.75, .2), activity: "work", seconds: [3, 5] },
    { at: v(5.8, -.62), face: v(5.65, .2), activity: "browse", seconds: [2, 4] },
  ];
  const counterNear: Stop = { ...counter, via: undefined, seconds: [999, 999] };
  const homeOf = (round: readonly Stop[], via: readonly THREE.Vector2[]): Stop => ({ ...round[0], via: [...via].reverse(), seconds: [999, 999] });
  let jordanDay = new Routine(jordan, jordanHomeRound, 0, 13);
  let elenaDay = new Routine(elena, elenaHomeRound, 0, 31);
  let posted = false;
  let going: "home" | "posts" | null = null;
  // Jordan's beat on a posted line: walk to the board's foot, then (green) turn to the room and talk, or (red) reach up
  // and take it down, then go and tell Elena.
  let jordanBeat: { kind: "none" | "walk" | "green" | "red" | "tell"; until: number } = { kind: "none", until: 0 };
  let pendingLine: "supported" | "inflated" | null = null;
  // Elena's beat on a draft: correct it by hand (it lands on the tray), set it in Felicia's tray, or hand it over.
  let elenaBeat: { kind: "none" | "fix" | "file" | "hand"; until: number } = { kind: "none", until: 0 };

  let state: ScoreboardScene | null = null;
  let drawn = "";
  let eventId = -1;
  let nextWalker = 0;
  let last = 0;
  let clock = 0;
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  function fit(g: CanvasRenderingContext2D, text: string, max: number, size: number, min: number) {
    let font = size;
    g.font = `bold ${font}px Inter, Arial, sans-serif`;
    while (font > min && g.measureText(text).width > max) { font -= 2; g.font = `bold ${font}px Inter, Arial, sans-serif`; }
    return font;
  }
  function wrap(g: CanvasRenderingContext2D, text: string, max: number) {
    const words = text.split(" ");
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width > max && line) { lines.push(line); line = word; } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }
  function led(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color = amber, align: CanvasTextAlign = "center") {
    g.font = `bold ${size}px "Courier New", ui-monospace, monospace`;
    g.textAlign = align;
    g.fillStyle = "#2a1d00";
    g.fillText("8".repeat(Math.max(1, text.length)), x, y);
    g.shadowColor = color; g.shadowBlur = 18;
    g.fillStyle = color;
    g.fillText(text, x, y);
    g.shadowBlur = 0;
  }
  function label(g: CanvasRenderingContext2D, text: string, x: number, y: number, size = 30, align: CanvasTextAlign = "center", color = "#f4f4f0") {
    g.font = `800 ${size}px Inter, Arial, sans-serif`;
    g.textAlign = align;
    g.fillStyle = color;
    g.fillText(text, x, y);
  }

  function draw(board: ScoreboardScene | null) {
    const g = canvas.getContext("2d")!;
    g.textBaseline = "alphabetic";
    g.fillStyle = "#0d0d0d";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#1a1a1a";
    for (let x = 6; x < canvas.width; x += 12) for (let y = 6; y < canvas.height; y += 12) g.fillRect(x, y, 3, 3);
    const b = board ?? { title: "NOTICE PILOT", replies: 0, before: 14, after: 11, split: { before: [12, 2], after: [5, 6] }, followUp: 0, sentBack: 0, misinformed: 0,
      survey: [7, 6, 5, 7, 5, 0, 0], headline: { text: "The new prompt saves 7 minutes a reply.", state: "inflated" as const } };
    // Header band.
    g.fillStyle = "#202020"; g.fillRect(0, 0, canvas.width, 74);
    label(g, b.title.toUpperCase(), 28, 54, 40, "left");
    label(g, "REPLIES", 1120, 54, 30, "right");
    led(g, String(b.replies).padStart(2, "0"), 1250, 58, 56);

    // The stopwatch pair: minutes a reply, before and after, each arc drafting (amber) then review (white).
    const watch = (cx: number, title: string, [drafting, review]: readonly [number, number]) => {
      const cy = 235, r = 88, full = 14;
      const top = -Math.PI / 2;
      const draftEnd = top + Math.PI * 2 * Math.min(1, drafting / full);
      const reviewEnd = top + Math.PI * 2 * Math.min(1, (drafting + review) / full);
      label(g, title, cx, 112, 30);
      g.lineWidth = 12; g.strokeStyle = "#2c2c2c";
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = amber; g.shadowColor = amber; g.shadowBlur = 10;
      g.beginPath(); g.arc(cx, cy, r, top, draftEnd); g.stroke();
      g.strokeStyle = "#f4f4f0"; g.shadowColor = "#f4f4f0";
      g.beginPath(); g.arc(cx, cy, r, draftEnd + .04, reviewEnd); g.stroke();
      g.shadowBlur = 0;
      g.fillStyle = "#3a3a3a"; g.fillRect(cx - 12, cy - r - 30, 24, 16);
      led(g, String(drafting + review), cx, cy + 28, 84);
      label(g, "MIN A REPLY", cx, cy + r + 38, 24);
      // "12 + 2": drafting in amber, review in white.
      g.font = "800 30px Inter, Arial, sans-serif";
      const left = `${drafting}`, plus = " + ", right = `${review}`;
      const width = g.measureText(left + plus + right).width;
      let x = cx - width / 2;
      for (const [text, color] of [[left, amber], [plus, "#9a9a9a"], [right, "#f4f4f0"]] as const) {
        label(g, text, x, cy + r + 76, 30, "left", color);
        x += g.measureText(text).width;
      }
    };
    watch(140, "BEFORE", b.split.before);
    watch(380, "AFTER", b.split.after);

    // The tallies.
    label(g, "SENT BACK", 640, 132, 32);
    led(g, String(b.sentBack), 640, 250, 104);
    label(g, "MISINFORMED", 640, 300, 30);
    led(g, String(b.misinformed), 640, 392, 84, b.misinformed ? "#ff4b3a" : amber);

    // The survey by weekday: the weekend columns empty.
    const baseY = 380, left = 820, step = 74;
    label(g, "SURVEY · 30 ANSWERS", 1075, 118, 30);
    b.survey.forEach((count, index) => {
      const x = left + index * step;
      const height = count / 7 * 210;
      if (count) {
        g.fillStyle = amber; g.shadowColor = amber; g.shadowBlur = 8;
        g.fillRect(x, baseY - height, 46, height);
        g.shadowBlur = 0;
      } else {
        g.setLineDash([8, 6]); g.lineWidth = 3; g.strokeStyle = "#6a6a6a";
        g.strokeRect(x, baseY - 210, 46, 210);
        g.setLineDash([]);
        label(g, "0", x + 23, baseY - 96, 30);
      }
      label(g, "MTWTFSS"[index], x + 23, baseY + 36, 30);
    });

    // Minutes across everything handled.
    g.fillStyle = "#1c1c1c"; g.fillRect(0, 444, canvas.width, 104);
    label(g, "MINUTES", 28, 510, 30, "left");
    label(g, "BEFORE", 330, 510, 30, "right");
    led(g, String(b.replies * b.before), 450, 516, 58);
    label(g, "AFTER", 700, 510, 30, "right");
    led(g, String(b.replies * b.after + b.followUp), 820, 516, 58);
    label(g, "FOLLOW-UP", 1130, 510, 30, "right");
    led(g, String(b.followUp), 1240, 516, 58);

    // The headline line on the board.
    const lit = b.headline.state;
    g.fillStyle = lit === "supported" ? "#1f8f4a" : lit === "inflated" ? "#c62f24" : "#262626";
    g.fillRect(16, 566, canvas.width - 32, 178);
    label(g, lit === "supported" ? "MEASURED" : lit === "inflated" ? "NOT WHAT WAS MEASURED" : "THE BOARD SAYS", 40, 606, 28, "left");
    const text = b.headline.text.toUpperCase();
    const size = fit(g, text, (canvas.width - 80) * 2, 50, 30);
    g.font = `bold ${size}px Inter, Arial, sans-serif`;
    const lines = wrap(g, text, canvas.width - 80).slice(0, 2);
    g.fillStyle = lit === "none" ? "#9a9a9a" : "#ffffff";
    g.textAlign = "left";
    lines.forEach((line, index) => g.fillText(line, 40, (lines.length === 1 ? 690 : 662) + index * (size + 8)));
    texture.needsUpdate = true;
  }

  function startWalker(outcome: string, slot: number) {
    const walker = walkers[nextWalker];
    nextWalker = (nextWalker + 1) % walkers.length;
    walker.outcome = outcome;
    walker.slot = slot;
    walker.path = outcome === "satisfied" ? [entry, atWindow, exit] : [entry, atWindow, away, crowdSpots[Math.max(0, slot)]];
    walker.leg = 0; walker.along = 0; walker.waitUntil = 0; walker.active = true;
    walker.actor.person.position.set(entry.x, floor, entry.y);
    walker.actor.person.visible = true;
    walker.mark.visible = false;
    walker.mark.material = outcome === "satisfied" ? badges.satisfied : outcome === "misinformed" ? badges.misinformed : badges.delayed;
  }
  function finishWalker(walker: Walker) {
    walker.active = false;
    walker.actor.person.visible = false;
    walker.mark.visible = false;
    walker.slot = -1;
    showCrowd();
  }
  function showCrowd() {
    const returned = state?.returned ?? [];
    crowd.forEach(({ actor, mark }, index) => {
      const kind = returned[index];
      const coming = walkers.some((walker) => walker.active && walker.slot === index);
      actor.person.visible = !!kind && !coming;
      mark.visible = !!kind && !coming;
      if (kind) mark.material = kind === "misinformed" ? badges.misinformed : badges.delayed;
    });
  }

  function apply(next: ScoreboardScene | null) {
    state = next;
    const key = next ? JSON.stringify([next.title, next.replies, next.followUp, next.sentBack, next.misinformed, next.headline, next.after, next.split]) : "none";
    if (key !== drawn) { drawn = key; draw(next); }
    const lit = next?.headline.state ?? "none";
    lampMaterial.emissive.set(lit === "inflated" ? "#ff3b24" : "#2fd46a");
    lampMaterial.emissiveIntensity = lit === "none" ? 0 : 2;
    slips.forEach((slip, index) => { slip.visible = index < Math.min(slips.length, next?.sentBack ?? 0); });
    feliciaSlips.forEach((slip, index) => { slip.visible = index < Math.min(feliciaSlips.length, next?.felicia ?? 0); });
    const event = next?.event ?? null;
    if (event && event.id !== eventId) {
      eventId = event.id;
      if (event.family) {
        const slot = event.family.outcome === "satisfied" ? -1 : Math.min(crowdSpots.length - 1, next!.returned.length - 1);
        if (!reduced) startWalker(event.family.outcome, slot);
        // Elena works the draft before the family reaches her window.
        elenaBeat = event.family.caught ? { kind: "fix", until: clock + 1.5 } : event.family.felicia ? { kind: "file", until: clock + 1.1 } : elenaBeat;
        flashes.sentBack.visible = event.family.caught;
        flashes.felicia.visible = event.family.felicia;
        flashUntil = clock + 3;
      }
      if (event.posted) { pendingLine = event.posted; jordanBeat = { kind: "walk", until: clock + 6 }; }
    }
    if (!event) eventId = -1;
    if (!next) {
      for (const walker of walkers) finishWalker(walker);
      jordanBeat = { kind: "none", until: 0 }; elenaBeat = { kind: "none", until: 0 }; pendingLine = null;
      flashes.sentBack.visible = flashes.felicia.visible = false;
    }
    showCrowd();
  }
  apply(null);

  const faceToward = (body: THREE.Object3D, target: THREE.Vector2, delta: number) => {
    const want = Math.atan2(target.x - body.position.x, target.y - body.position.z);
    body.rotation.y += Math.atan2(Math.sin(want - body.rotation.y), Math.cos(want - body.rotation.y)) * Math.min(1, delta * 5);
  };

  function moveResidents(delta: number, time: number) {
    // The desk opened or closed: walk to the posts, or back to the front office counter, then take up that round.
    const open = !!state;
    if (open !== posted) {
      posted = open;
      going = open ? "posts" : "home";
      jordanDay.send(open ? jordanPost : homeOf(jordanHomeRound, toBoard));
      elenaDay.send(open ? counter : homeOf(elenaHomeRound, toWindow));
    }
    if (going && jordanDay.settled && elenaDay.settled) {
      jordanDay = new Routine(jordan, going === "posts" ? jordanRound : jordanHomeRound, 0, 13);
      elenaDay = new Routine(elena, going === "posts" ? elenaRound : elenaHomeRound, 0, 31);
      going = null;
    }
    if (going || !open) { jordanDay.update(delta, time, clock); elenaDay.update(delta, time, clock); return; }

    // Jordan: a line going up takes him to the board's foot; a board line in front of you keeps him there reading it.
    if (jordanBeat.kind === "walk") {
      jordanDay.send(boardFoot);
      if (jordanDay.settled) jordanBeat = pendingLine === "inflated" ? { kind: "red", until: clock + 1.3 } : { kind: "green", until: clock + 2 };
      else if (clock > jordanBeat.until) jordanBeat = { kind: "none", until: 0 };
    } else if (jordanBeat.kind === "red" && clock > jordanBeat.until) jordanBeat = { kind: "tell", until: clock + 6 };
    else if (jordanBeat.kind === "tell") {
      jordanDay.send(besideElena);
      if (jordanDay.settled && jordanBeat.until - clock > 1.5) jordanBeat.until = clock + 1.5;
      if (clock > jordanBeat.until) { jordanBeat = { kind: "none", until: 0 }; jordanDay.release(clock); }
    } else if (jordanBeat.kind === "green" && clock > jordanBeat.until) { jordanBeat = { kind: "none", until: 0 }; jordanDay.release(clock); }
    else if (jordanBeat.kind === "none") { if (state?.atBoard) jordanDay.send(boardFoot); else jordanDay.release(clock); }
    const beat = jordanBeat.kind;
    jordanDay.update(delta, time, clock, beat === "green" ? (actor) => { faceToward(actor.person, v(3.0, 2.0), delta); actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
      : beat === "red" ? (actor) => { actor.walk(0, 0); actor.act("Interact"); }
      : beat === "tell" && jordanDay.settled ? "talk"
      : beat === "none" && state?.atBoard && jordanDay.settled ? (actor) => { if (Math.floor(clock / 3) % 3 === 2) { actor.walk(0, 0); actor.act("Interact"); } else actor.work(time * 3.4, "general"); }
      : undefined);

    // Elena: a beat holds her at the counter; between beats she types, sorts the trays and reads the next draft.
    const busy = elenaBeat.kind !== "none" && clock < elenaBeat.until;
    if (!busy && elenaBeat.kind !== "none") elenaBeat = { kind: "none", until: 0 };
    if (busy) elenaDay.send(counterNear); else elenaDay.release(clock);
    const doing = elenaBeat.kind;
    elenaDay.update(delta, time, clock, !busy || !elenaDay.settled ? undefined
      : doing === "fix" ? (actor) => { faceToward(actor.person, v(6.75, .2), delta); actor.walk(0, 0); actor.act("PickUp_Table"); }
      : doing === "file" ? (actor) => { faceToward(actor.person, v(5.65, .2), delta); actor.walk(0, 0); actor.act("Interact"); }
      : (actor) => { faceToward(actor.person, atWindow, delta); actor.walk(0, 0); actor.act("Interact"); });
  }

  const from = new THREE.Vector2();
  const to = new THREE.Vector2();
  return {
    set: (reaction: RoomReaction | null) => apply((reaction?.scoreboard as ScoreboardScene | undefined) ?? null),
    // Always a point while the desk is open (a result being read included): the board for a board line and the end of a
    // run, the window otherwise.
    focus: () => !state ? null : state.focus === "board" ? boardFocus : state.focus === "summary" ? summaryFocus : state.focus === "outcome" ? outcomeFocus : windowFocus,
    zoom: 1.6,
    drivesResidents: true,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      for (const walker of walkers) {
        if (!walker.active) continue;
        const person = walker.actor.person;
        if (walker.waitUntil) {
          walker.actor.walk(0, 0);
          if (time < walker.waitUntil) continue;
          walker.waitUntil = 0;
          walker.mark.visible = true;
        }
        if (walker.leg >= walker.path.length - 1) { finishWalker(walker); continue; }
        from.copy(walker.path[walker.leg]);
        to.copy(walker.path[walker.leg + 1]);
        const length = Math.max(.01, from.distanceTo(to));
        walker.along += delta * walkSpeed / length;
        const t = Math.min(1, walker.along);
        person.position.set(from.x + (to.x - from.x) * t, floor, from.y + (to.y - from.y) * t);
        person.rotation.y = Math.atan2(to.x - from.x, to.y - from.y);
        walker.actor.walk(time * 9, 1);
        walker.mark.position.set(person.position.x, 2.05, person.position.z);
        if (walker.along >= 1) {
          walker.leg += 1;
          walker.along = 0;
          // At the window: face it, and Elena hands the reply over before they go.
          if (walker.leg === 1) {
            person.rotation.y = Math.PI; walker.waitUntil = time + windowSeconds;
            if (elenaBeat.kind === "none" || clock > elenaBeat.until) elenaBeat = { kind: "hand", until: clock + windowSeconds };
          }
        }
      }
      if (flashUntil && clock > flashUntil) { flashUntil = 0; flashes.sentBack.visible = flashes.felicia.visible = false; }
      else if (flashUntil) for (const sprite of [flashes.sentBack, flashes.felicia]) sprite.position.y = 1.62 + Math.min(.25, (3 - (flashUntil - clock)) * .2);
      if (state?.headline.state === "inflated") lampMaterial.emissiveIntensity = 1.6 + Math.sin(time * 6) * .7;
      moveResidents(delta, time);
    },
  };
}
