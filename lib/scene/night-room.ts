// Northline's war room during the migration night (components/night-desk.tsx drives it through RoomReaction.night):
// three server racks, one per lane, whose lights follow that lane's work (amber running, green done, red rework, dark
// when the 2:04 a.m. session dies); a wall screen that draws the night's timeline; a wall clock; an order shelf whose
// boxes disappear as orders are lost; a notes board for the handover file; and a helper strip on the billing rack.
// The two residents work the night: Priya stands at the wall screen while a task waits and approves plans there, walks to
// the notes board when the findings are written down, and turns to the order shelf when orders are lost; Omar works at
// his desk and walks to a lane's rack whenever a session is picked up, copied or replaced, and runs to the reconcile rack
// when it dies at 2:04. Every move has its own beat (research/mission-briefs/migration-review.md §3).
// Static frames are added to the room (batched); everything that changes is added to the scene directly so it can change.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Stop } from "./routine";

/** One bar on the wall: a task in its lane, minutes after 8 p.m. `beat` is the move that worked it (its look on the wall). */
export type NightBar = {
  lane: number; start: number; end: number; work: number; correct: boolean;
  /** Orders this bar loses once its work is done. */
  lost: number;
  beat?: string;
  /** The kind of task (stage 2 outlines one kind's bars). */
  kind?: string;
};
/** Northline's war room, as night-desk sends it under RoomReaction.night. */
export type NightScene = {
  /** Minutes after 8 p.m. the needle is heading for (the room runs it there). */
  now: number;
  /** Minutes the wall shows from 8 p.m. (a by-hand evening is shorter than the cutover). */
  span: number;
  /** The lanes on the wall (0 import, 1 reconcile, 2 billing). */
  rows: readonly number[];
  bars: readonly NightBar[];
  crash: boolean;
  /** Where the waiting task will start (a dashed outline). */
  due?: { lane: number; at: number } | null;
  /** The latest move, for the residents' beat and the props (a new `id` replays it). */
  last?: { id: number; beat: string; lane: number; correct: boolean; lost: boolean } | null;
  /** The handover notes: "Nearly there." until the findings are written down. */
  notes?: "nearly" | "filled";
  /** The kind whose bars the wall outlines (the runbook page that is open). */
  highlight?: string | null;
  /** Changes when a new night starts, so the needle jumps back instead of running backwards. */
  night?: number;
  /** By hand, a move's result is on screen: the camera and Omar stay with that move's place until the next task. */
  reviewing?: boolean;
  /** By hand, the lane whose time the panel reads (two lanes run side by side, so the clock names which one it shows,
   *  and shows the same time as the panel at once instead of running there). */
  clockLane?: number | null;
};

type LaneLight = "idle" | "working" | "rework" | "done" | "down" | "fresh";
const laneColors: Record<LaneLight, string> = { idle: "#3b4a57", working: "#f2b441", rework: "#ef6a4c", done: "#5cc58e", down: "#14191e", fresh: "#f4f7fb" };
const ordersPerBox = 5;
const ordersOnShelf = 120;
const laneNames = ["IMPORT", "RECONCILE", "BILLING"];

function canvasPlane(width: number, height: number, pixels: [number, number]) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = pixels;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  return { canvas, texture, mesh, context: canvas.getContext("2d")! };
}

/** "8:36 PM": the panel's own clock format, so the wall clock and the readings show the same thing. */
function clockText(minutes: number) {
  const total = (20 * 60 + Math.round(minutes)) % (24 * 60);
  const hours = Math.floor(total / 60);
  return `${hours % 12 || 12}:${String(total % 60).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

/** The racks' centres along the back wall. The office's own equipment bank stands at x 5.2–6.25 in front of the wall
 *  (lib/scene/room-scenes.ts), so the racks start right of it, narrow, and keep their lights on their right-hand side,
 *  where the camera (from the front right) can see them past that bank. */
const rackX = [6.35, 7.15, 7.95];
const rackWidth = .74;
/** The room's points, for the camera and the desk's watch lines. */
export const nightPoints = {
  screen: new THREE.Vector3(1.17, 1.93, -4.27),
  racks: rackX.map((x) => new THREE.Vector3(x, 1.4, -4.35)),
  notes: new THREE.Vector3(4.78, 1.5, -3.25),
  shelf: new THREE.Vector3(8.6, 1.2, .6),
};

export function buildNightRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const frame = kit.material("#222b33");
  const steel = kit.material("#56616b");

  // Three racks along the back wall, right of centre: import, reconcile, billing.
  // Right of the office's equipment bank (lib/scene/room-scenes.ts), which would otherwise hide the import rack.
  const rackZ = -4.35;
  const leds: THREE.Mesh[][] = [];
  const beacons: THREE.PointLight[] = [];
  const ledMaterials = Object.fromEntries(Object.entries(laneColors).map(([state, color]) =>
    [state, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: state === "down" || state === "idle" ? .1 : 1.4 })])) as unknown as Record<LaneLight, THREE.Material>;
  // The COPY panel across a rack's top: dark, lit blue while a copy of that lane's session runs, red after a copy in the
  // same files went wrong. One canvas per look, shared by the three racks.
  const copyLook = (back: string, ink: string, glow: boolean) => {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [256, 72];
    const g = canvas.getContext("2d")!;
    g.fillStyle = back; g.fillRect(0, 0, 256, 72);
    g.fillStyle = ink; g.font = "bold 50px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("COPY", 128, 38);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return glow ? new THREE.MeshBasicMaterial({ map, toneMapped: false }) : new THREE.MeshStandardMaterial({ map, roughness: .8 });
  };
  const copyOff = copyLook("#1c242b", "#3d4a55", false);
  const copyOn = copyLook("#7fd4ff", "#06202e", true);
  const copyRed = copyLook("#ef6a4c", "#2a0a04", true);
  const copies: THREE.Mesh[] = [];
  for (const [index, x] of rackX.entries()) {
    kit.box(room, [x, 1.1, rackZ], [rackWidth, 2.2, .8], frame, true);
    kit.box(room, [x, 2.24, rackZ], [rackWidth + .05, .08, .85], steel);
    for (let row = 0; row < 7; row += 1) kit.box(room, [x, .35 + row * .26, rackZ + .41], [rackWidth - .14, .04, .02], steel);
    const lights: THREE.Mesh[] = [];
    for (let row = 0; row < 7; row += 1) for (let column = 0; column < 3; column += 1) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(.07, .05, .02), ledMaterials.idle);
      led.position.set(x - .1 + column * .09, .45 + row * .26, rackZ + .42);
      scene.add(led);
      lights.push(led);
    }
    leds.push(lights);
    // The COPY panel across the top of the rack, above its lights: a copy of this lane's session is running.
    const copy = new THREE.Mesh(new THREE.PlaneGeometry(rackWidth - .1, .15), copyOff);
    copy.position.set(x, 2.12, rackZ + .44);
    scene.add(copy);
    copies.push(copy);
    const beacon = new THREE.PointLight(laneColors.idle, 0, 3.2, 2);
    beacon.position.set(x, 1.4, rackZ + 1.1);
    scene.add(beacon);
    beacons.push(beacon);
    kit.sign(room, laneNames[index], [x, 2.55, rackZ + .42], rackWidth, ["#222b33", "#cfe3f2"]);
  }
  // The helper strip on top of the billing rack: blue while a helper Claude does the reading somewhere else.
  const helperOff = new THREE.MeshStandardMaterial({ color: "#1c2730", emissive: "#1c2730", emissiveIntensity: .1 });
  const helperOn = new THREE.MeshStandardMaterial({ color: "#3b8cff", emissive: "#3b8cff", emissiveIntensity: 2.2 });
  const helper = new THREE.Mesh(new THREE.BoxGeometry(rackWidth, .06, .06), helperOff);
  helper.position.set(rackX[2], 2.31, rackZ + .44);
  scene.add(helper);
  kit.sign(room, "HELPER", [rackX[2], 2.42, rackZ + .45], .34, ["#1c2730", "#9fc4ff"]);
  // Its own copy of the files: a crate on the floor between Omar's spot and the rack, with a cable to the rack.
  const ownFiles = new THREE.Group();
  scene.add(ownFiles);
  kit.box(ownFiles, [0, .28, 0], [.6, .5, .42], kit.material("#c69a5b"), true);
  kit.sign(ownFiles, "OWN FILES", [0, .62, .22], .62, ["#5b3b17", "#fbe7d8"]);
  const line = new THREE.Mesh(new THREE.BoxGeometry(.04, .01, .36), new THREE.MeshBasicMaterial({ color: "#7fd4ff", toneMapped: false }));
  line.position.set(0, .45, -.39);
  ownFiles.add(line);
  ownFiles.visible = false;

  // The office's operations wall becomes the night's timeline: the screen covers its three panels, and the night's own
  // sign covers the office's "SERVICE REVIEW" above it.
  const screen = canvasPlane(6.5, 1.3, [1300, 260]);
  screen.mesh.position.copy(nightPoints.screen);
  scene.add(screen.mesh);
  kit.sign(room, "THE MIGRATION WALL", [1.17, 3.19, -4.39], 4.4, ["#466475", "#d9e7d5"]);
  // The clock above the racks: by hand, the lane it reads above the time.
  const wallClock = canvasPlane(1.3, .48, [260, 96]);
  wallClock.mesh.position.set(rackX[1], 3.15, -4.9);
  scene.add(wallClock.mesh);
  kit.box(room, [rackX[1], 3.15, -4.95], [1.42, .58, .05], frame);
  // The notes board beside the racks: the handover file, as whoever picks the session up will read it.
  const board = canvasPlane(.8, .62, [400, 310]);
  board.mesh.position.copy(nightPoints.notes);
  board.mesh.rotation.y = -.22;
  scene.add(board.mesh);
  kit.box(room, [nightPoints.notes.x, nightPoints.notes.y, nightPoints.notes.z - .03], [.9, .72, .04], frame);
  kit.box(room, [nightPoints.notes.x, .58, nightPoints.notes.z - .05], [.06, 1.16, .06], steel);

  // The order shelf on the right wall: 24 boxes of five orders each.
  const shelfX = 8.6;
  for (let level = 0; level < 4; level += 1) kit.box(room, [shelfX, .35 + level * .55, .6], [.6, .05, 3.2], steel);
  for (const z of [-1, 2.2]) kit.box(room, [shelfX, 1.1, z], [.62, 2.2, .05], steel);
  kit.sign(room, "ORDERS", [shelfX - .32, 2.55, .6], 1.4, ["#7a2f1c", "#fbe7d8"]);
  const boxMaterial = kit.material("#c69a5b") as THREE.Material;
  const boxes: THREE.Mesh[] = [];
  for (let level = 0; level < 4; level += 1) for (let slot = 0; slot < 6; slot += 1) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(.42, .34, .42), boxMaterial);
    box.position.set(shelfX, .55 + level * .55, -.65 + slot * .5);
    scene.add(box);
    boxes.push(box);
  }
  // A sheet Priya holds up at the wall while a plan waits for her approval.
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(.22, .3), new THREE.MeshStandardMaterial({ color: "#fff6e0", side: THREE.DoubleSide }));
  sheet.position.set(.16, 1.02, .28);
  sheet.rotation.x = -.5;
  sheet.visible = false;

  // An alarm light for the crash.
  const alarm = new THREE.PointLight("#ff3b24", 0, 9, 1.6);
  alarm.position.set(rackX[1], 3.4, -3.4);
  scene.add(alarm);

  // ---- The people ----------------------------------------------------------------------------------------------------
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  const priya = residents[0];
  const omar = residents[1];
  if (priya) { priya.person.add(sheet); priya.hold(sheet); }
  const screenFace = v(nightPoints.screen.x, nightPoints.screen.z);
  // Routes keep south of the front desk (it spans z -1.55…-0.3 to x 0.67) and east of the back desk (x 0.6…3.8).
  const seatSide = v(4.3, 2.9), aisle = v(4.5, -2.2);
  const priyaAtWall: Stop = { at: v(1.6, -3.35), face: screenFace, activity: "work", seconds: [10, 16] };
  const priyaAtBoard: Stop = { at: v(4.6, -2.55), face: v(nightPoints.notes.x, nightPoints.notes.z), activity: "browse", seconds: [4, 6] };
  const priyaRound: Stop[] = [priyaAtWall, priyaAtBoard, { at: v(.4, -3.1), face: screenFace, activity: "work", seconds: [6, 9] }];
  const at = (routine: Routine, stop: Stop) => routine.stop.at.equals(stop.at);
  const omarSeat: Stop = { at: v(2.23, 2.9), face: v(2.2, 1.7), via: [aisle, seatSide], activity: "sit", seat: .67, seconds: [16, 24] };
  const rackStop = (lane: number): Stop => ({ at: v(rackX[lane], -2.75), face: v(rackX[lane], rackZ), via: [seatSide, aisle], activity: "type", seconds: [5, 8] });
  const omarRound: Stop[] = [omarSeat, { ...rackStop(2), activity: "browse" }, omarSeat, { ...rackStop(0), activity: "browse" }];
  const priyaDay = priya ? new Routine(priya, priyaRound, 0, 13) : null;
  const omarDay = omar ? new Routine(omar, omarRound, 0, 31) : null;

  let state: NightScene | null = null;
  let shown = 0;
  let night = -1;
  let drawnKey = "";
  let clock = 0;
  let last = 0;
  /** The latest move's beat and when it started (the room's clock). */
  let beat: { kind: string; lane: number; correct: boolean; lost: boolean; at: number } | null = null;
  let beatId = -1;
  const since = () => beat ? clock - beat.at : Infinity;

  function laneLight(lane: number, now: number): LaneLight {
    if (state?.crash && lane === 1) return "down";
    if (beat?.kind === "fresh" && beat.lane === lane && since() < 2.4) return since() < 1 ? "down" : "fresh";
    // A session picked back up: its rack runs again (by hand, while the result is read).
    if (beat?.kind === "resume" && beat.lane === lane && (state?.reviewing && !state.due || since() < 4)) return "working";
    const bars = state?.bars.filter((bar) => bar.lane === lane) ?? [];
    const bar = bars.find((entry) => entry.start <= now && now < entry.end);
    if (!bar) return bars.some((entry) => entry.end <= now) ? "done" : "idle";
    return now >= bar.start + bar.work ? "rework" : "working";
  }

  function drawScreen(now: number) {
    const { context: g, canvas } = screen;
    const span = state?.span ?? 660;
    const rows = state?.rows ?? [0, 1, 2];
    g.fillStyle = "#0e151c";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#9aa8b5";
    g.font = "bold 22px Inter, Arial, sans-serif";
    g.textAlign = "left";
    g.fillText("ORDER-SYSTEM CUTOVER", 22, 30);
    const left = 150, top = 44, width = canvas.width - left - 22, height = 180;
    const rowHeight = height / rows.length;
    const x = (minute: number) => left + Math.max(0, Math.min(span, minute)) / span * width;
    g.font = "18px Inter, Arial, sans-serif";
    for (let hour = 0; hour * 60 <= span; hour += 1) {
      g.fillStyle = "#223040";
      g.fillRect(x(hour * 60), top, 2, height);
      g.fillStyle = "#6f7f8e";
      g.fillText(String((20 + hour) % 24).padStart(2, "0"), x(hour * 60) - 10, top + height + 22);
    }
    rows.forEach((lane, row) => {
      g.fillStyle = "#6f7f8e";
      g.font = "bold 17px Inter, Arial, sans-serif";
      g.fillText(laneNames[lane], 22, top + row * rowHeight + rowHeight / 2 + 6);
    });
    if (span >= 600) {
      g.fillStyle = "#f2b441";
      g.fillRect(x(600), top, 3, height);
      g.font = "bold 15px Inter, Arial, sans-serif";
      g.fillText("06:00", x(600) + 6, top + 16);
    }
    if (state) {
      for (const bar of state.bars) {
        if (bar.start > now) continue;
        const row = rows.indexOf(bar.lane);
        if (row < 0) continue;
        const y = top + row * rowHeight + rowHeight * .22, h = rowHeight * .56;
        const workEnd = Math.min(now, bar.start + bar.work);
        const end = Math.min(now, bar.end);
        g.fillStyle = bar.correct ? "#4fb582" : "#f2b441";
        g.fillRect(x(bar.start), y, Math.max(3, x(workEnd) - x(bar.start)), h);
        // Each move's own look: a plan's grey wait for approval, stages with a check at the end, tests turning green.
        if (bar.beat === "plan") {
          g.fillStyle = "#8a96a3";
          g.fillRect(x(bar.start), y, Math.max(2, x(Math.min(workEnd, bar.start + 8)) - x(bar.start)), h);
        } else if (bar.beat === "split") {
          g.fillStyle = "#0e151c";
          for (const part of [1, 2]) if (bar.start + bar.work * part / 3.4 < workEnd) g.fillRect(x(bar.start + bar.work * part / 3.4), y, 3, h);
          if (now > bar.start + bar.work - 4) { g.fillStyle = "#b9f5d2"; g.fillRect(x(bar.start + bar.work - 4), y, Math.max(2, x(workEnd) - x(bar.start + bar.work - 4)), h); }
        } else if (bar.beat === "refine") {
          for (const dot of [0, 1, 2]) {
            g.fillStyle = now > bar.start + bar.work * (dot + 1) / 3.2 ? "#5fe08a" : "#ef6a4c";
            g.beginPath(); g.arc(x(bar.start) + 10 + dot * 14, y - 7, 5, 0, Math.PI * 2); g.fill();
          }
        }
        if (end > workEnd) {
          g.fillStyle = "#ef6a4c";
          g.fillRect(x(workEnd), y, x(end) - x(workEnd), h);
        }
        if (bar.lost && now >= bar.start + bar.work) {
          g.fillStyle = "#ffd2c4";
          g.font = "bold 16px Inter, Arial, sans-serif";
          g.fillText(`−${bar.lost}`, x(end) + 4, y + h - 4);
        }
        if (state.highlight && bar.kind === state.highlight) {
          g.strokeStyle = "#9fd8ff";
          g.lineWidth = 3;
          g.strokeRect(x(bar.start) - 3, y - 3, x(bar.end) - x(bar.start) + 6, h + 6);
        }
      }
      if (state.due) {
        const row = rows.indexOf(state.due.lane);
        if (row >= 0) {
          g.strokeStyle = "#9fd8ff";
          g.lineWidth = 2;
          g.setLineDash([8, 6]);
          g.strokeRect(x(state.due.at), top + row * rowHeight + rowHeight * .22, x(state.due.at + 26) - x(state.due.at), rowHeight * .56);
          g.setLineDash([]);
        }
      }
      g.fillStyle = "#9fd8ff";
      g.fillRect(x(now), top - 6, 4, height + 12);
      if (state.crash) {
        g.fillStyle = "#ef6a4ccc";
        g.fillRect(0, 0, canvas.width, 40);
        g.fillStyle = "#fff";
        g.font = "bold 24px Inter, Arial, sans-serif";
        g.fillText("02:04  SESSION LOST · reconcile-trace", 22, 29);
      }
    }
    screen.texture.needsUpdate = true;

    const c = wallClock.context;
    c.fillStyle = "#0b1015";
    c.fillRect(0, 0, 260, 96);
    c.fillStyle = state?.crash ? "#ff5a3c" : "#9fd8ff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    const lane = state?.clockLane;
    if (lane !== undefined && lane !== null && laneNames[lane]) {
      // By hand: which lane, then that lane's time, exactly as the panel reads it.
      c.font = "bold 22px Inter, Arial, sans-serif";
      c.fillText(laneNames[lane], 130, 20);
      c.font = "bold 46px 'Commit Mono', Menlo, monospace";
      c.fillText(clockText(state!.now), 130, 62);
    } else {
      c.font = "bold 50px 'Commit Mono', Menlo, monospace";
      c.fillText(clockText(now), 130, 50);
    }
    wallClock.texture.needsUpdate = true;
  }

  function drawBoard(filled: boolean) {
    const g = board.context;
    const { width, height } = board.canvas;
    g.fillStyle = "#f4efe2"; g.fillRect(0, 0, width, height);
    g.fillStyle = "#2a333b"; g.font = "bold 24px Inter, Arial, sans-serif"; g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.fillText("NOTES", 22, 40);
    g.fillStyle = "#6a7480"; g.font = "18px Inter, Arial, sans-serif";
    g.fillText("migration-handoff.md", 110, 40);
    g.fillStyle = "#c9c1ad"; g.fillRect(22, 54, width - 44, 2);
    if (!filled) {
      g.fillStyle = "#4a535c"; g.font = "italic 26px Inter, Arial, sans-serif";
      g.fillText("“Nearly there.”", 22, 120);
    } else {
      const lines: readonly [string, string, string][] = [["Verified", "two paths through the cleaner", "#2f7d52"], ["Ruled out", "the timezone theory", "#a2402b"], ["Still open", "three files to check", "#2d5f8f"]];
      lines.forEach(([head, text, color], at) => {
        g.fillStyle = color; g.font = "bold 22px Inter, Arial, sans-serif"; g.fillText(head, 22, 102 + at * 68);
        g.fillStyle = "#2a333b"; g.font = "20px Inter, Arial, sans-serif"; g.fillText(text, 22, 130 + at * 68);
      });
    }
    board.texture.needsUpdate = true;
  }
  let boardFilled: boolean | null = null;

  function redraw() {
    const now = shown;
    const key = state ? `${Math.round(now)}|${state.now}|${state.clockLane ?? ""}|${state.bars.length}|${state.crash}|${state.due?.at ?? ""}|${state.highlight ?? ""}|${state.span}|${beat?.kind ?? ""}${since() < 2.4 ? "~" : ""}` : "none";
    if (key !== drawnKey) {
      drawnKey = key;
      drawScreen(now);
      const lost = (state?.bars ?? []).filter((bar) => bar.start + bar.work <= now).reduce((sum, bar) => sum + bar.lost, 0);
      const keep = Math.ceil(Math.max(0, ordersOnShelf - lost) / ordersPerBox);
      boxes.forEach((box, index) => { box.visible = index < keep; });
    }
    const filled = state?.notes === "filled";
    if (filled !== boardFilled) { boardFilled = filled; drawBoard(filled); }
  }

  function apply(next: NightScene | null) {
    const fresh = !!next && next.night !== undefined && next.night !== night;
    state = next;
    if (next && (fresh || next.now < shown - 1 && !next.last)) shown = next.now;
    if (next?.night !== undefined) night = next.night;
    if (next?.last && next.last.id !== beatId) {
      beatId = next.last.id;
      beat = { kind: next.last.beat, lane: next.last.lane, correct: next.last.correct, lost: next.last.lost, at: clock };
    }
    if (!next) { beat = null; beatId = -1; shown = 0; }
    drawnKey = "";
    redraw();
  }
  apply(null);

  // ---- The camera: the wall, unless something happens elsewhere ------------------------------------------------------
  const focusAt = new THREE.Vector3();
  const sessionBeats = new Set(["resume", "fork", "fork-shared", "fresh", "rename"]);
  // Where a move happens, framed so the box over the bottom of the screen doesn't cover it: a rack and Omar in front of
  // it, the notes board and Priya at it, the helper strip, the order shelf.
  const rackSpot = (lane: number) => new THREE.Vector3(rackX[lane] ?? rackX[1], 1.45, -3.6);
  const boardSpot = new THREE.Vector3(4.7, 1.2, -2.95);
  const shelfSpot = new THREE.Vector3(8.2, 1.1, .2);
  function placeOf(kind: string, lane: number): THREE.Vector3 | null {
    if (kind === "notes") return boardSpot;
    if (sessionBeats.has(kind)) return rackSpot(lane);
    if (kind === "subagent") return rackSpot(2);
    return null;
  }
  function focus() {
    if (state?.crash) return focusAt.lerpVectors(nightPoints.screen, rackSpot(1), .85);
    if (beat && state?.reviewing && !state.due) {
      // By hand, while the result is read (the room is framed once per state, so this holds until the next task): the
      // order shelf when orders were lost, else the move's own place, else the wall.
      if (beat.lost) return focusAt.copy(shelfSpot);
      // A miss shows on the wall as red rework; only a copy in the same files has its own look (the rack flashing red).
      if (!beat.correct && beat.kind !== "fork-shared") return focusAt.copy(nightPoints.screen);
      const place = placeOf(beat.kind, beat.lane);
      return place ? focusAt.copy(place) : focusAt.copy(nightPoints.screen);
    }
    // A night playing on its own: glance toward a move's place and back, so the wall stays in view.
    if (beat && beat.kind === "notes" && since() < 4) return focusAt.lerpVectors(nightPoints.screen, boardSpot, .6);
    if (beat && sessionBeats.has(beat.kind) && since() < 7) return focusAt.lerpVectors(nightPoints.screen, rackSpot(beat.lane), .45);
    if (beat?.kind === "subagent" && since() < 5) return focusAt.lerpVectors(nightPoints.screen, rackSpot(2), .45);
    return focusAt.copy(nightPoints.screen);
  }

  function residentsUpdate(delta: number, time: number) {
    const waiting = !!state?.due;
    const t = since();
    if (priyaDay && priya) {
      // Notes written: she walks to the board and writes them up. Otherwise, while a task waits or a move runs, she's at the wall.
      if (beat?.kind === "notes" && beat.correct && t < 7) priyaDay.send(priyaAtBoard);
      else if (state && (waiting || t < 6)) priyaDay.send(priyaAtWall);
      else priyaDay.release(clock);
      const approving = beat && (beat.kind === "plan" || beat.kind === "split" || beat.kind === "refine") && t < 2.4 && at(priyaDay, priyaAtWall) && priyaDay.settled;
      sheet.visible = !!approving && beat?.kind === "plan";
      priyaDay.update(delta, time, clock, (() => {
        if (approving) return "talk" as const;
        if (beat?.lost && t < 2.6 && priyaDay.settled) return (actor: RoomResident) => {
          const body = actor.person;
          const want = Math.atan2(nightPoints.shelf.x - body.position.x, nightPoints.shelf.z - body.position.z);
          body.rotation.y += Math.atan2(Math.sin(want - body.rotation.y), Math.cos(want - body.rotation.y)) * Math.min(1, delta * 5);
          actor.walk(0, 0); actor.act("Interact");
        };
        if (beat?.kind === "notes" && at(priyaDay, priyaAtBoard) && priyaDay.settled) return (actor: RoomResident) => { actor.walk(0, 0); actor.act("Interact"); };
        return undefined;
      })());
    }
    if (omarDay && omar) {
      const here = omar.person.position;
      const viaFrom = (stop: Stop): Stop => ({ ...stop, via: here.z > .5 ? [seatSide, aisle] : [] });
      // The crash: he goes to the reconcile rack and stays until the recovery is done.
      const recovering = !!state?.crash || (state?.bars.some((bar) => bar.lane === 1 && bar.beat === "resume" && bar.start <= shown && shown < bar.end && bar.start > 360) ?? false);
      if (recovering) omarDay.send(viaFrom(rackStop(1)));
      // A session move: he walks to that lane's rack and works it. By hand he stays there while the result is read (the walk
      // from his desk takes about nine seconds); on a night playing by itself, until the next move sends him elsewhere.
      else if (beat && sessionBeats.has(beat.kind) && (state?.reviewing && !state.due || t < 12)) omarDay.send(viaFrom(rackStop(beat.lane)));
      else if (state) omarDay.send({ ...omarSeat, via: here.z < 0 ? [aisle, seatSide] : [] });
      else omarDay.release(clock);
      const seated = at(omarDay, omarSeat);
      const atRack = !seated && omarDay.settled && here.z < -2;
      omarDay.update(delta, time, clock, atRack ? "type" : !omarDay.settled ? undefined   : seated ? (state?.last?.correct === false && t < 2.5 ? "sitTalk" : "sit") : undefined);
    }
  }

  return {
    set: (next: NightScene | null) => apply(next),
    focus,
    zoom: 1.3,
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      if (state) {
        // The needle runs to where the desk says the night is, at a pace you can follow (faster when far behind).
        const gap = state.now - shown;
        const rate = Math.max(90, Math.abs(gap) * 3) * delta;
        shown = Math.abs(gap) <= rate ? state.now : shown + Math.sign(gap) * rate;
      }
      redraw();
      const held = !!state?.reviewing && !state.due;
      const sharedMissHeld = (index: number) => held && beat?.kind === "fork-shared" && !beat.correct && beat.lane === index;
      // Racks: lights follow each lane; working racks flicker; the crash pulses the alarm.
      for (const [index, lights] of leds.entries()) {
        const lane = laneLight(index, shown);
        const sharedMiss = beat?.kind === "fork-shared" && !beat.correct && beat.lane === index && since() < 5;
        const flash = sharedMiss && Math.sin(clock * 14) > 0;
        lights.forEach((led, position) => {
          led.material = flash ? ledMaterials.rework : ledMaterials[lane];
          led.visible = lane === "working" || lane === "rework" ? Math.sin(time * 9 + position * 1.7 + index) > -.6 : true;
        });
        beacons[index].color.set(laneColors[flash ? "rework" : lane]);
        beacons[index].intensity = lane === "working" ? 2.2 : lane === "rework" || flash ? 3.4 : lane === "done" ? 1.2 : lane === "fresh" ? 2.6 : 0;
        // By hand the copy light (red after a copy in the same files), the crate and the helper strip stay while the result is read.
        const copying = (beat?.kind === "fork" || beat?.kind === "fork-shared") && beat.lane === index && (held || since() < 8);
        copies[index].material = copying ? (flash || sharedMissHeld(index) ? copyRed : copyOn) : copyOff;
      }
      const ownCopy = beat?.kind === "fork" && (held || since() < 8);
      ownFiles.visible = !!ownCopy;
      if (ownCopy && beat) ownFiles.position.set((rackX[beat.lane] ?? rackX[1]) + .15, 0, -3.4);
      helper.material = beat?.kind === "subagent" && (held || since() < 5) ? (Math.sin(clock * 8) > -.3 ? helperOn : helperOff) : helperOff;
      alarm.intensity = state?.crash ? 14 + Math.sin(time * 10) * 10 : 0;
      residentsUpdate(delta, time);
    },
  };
}
