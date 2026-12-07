// Lucas Branch Library's coordination room during a research request (components/command-map-desk.tsx drives it through
// RoomReaction.map, registered in lib/scene/mission-rooms.ts): a map table with the current request's ward map laid on
// it, its squares colouring as results come back (a square written up "no records" unsearched is stamped so in red); the
// map searcher and the register searcher walking from the table to their own stacks and back, searching the shelf when
// they're out; Reese and Mina, the two residents, walking to wherever the thing in front of the learner is (the table
// for the report and the notes, the map stacks for a timeout, the asking searcher's stack for a tool request); a red lamp
// over the map stacks when the map server is down, flickering once on a second timeout; and a purple glow at a stack a
// searcher shouldn't be in. Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";

/** A place in the room: the map table, or one of the two collections' stacks. */
export type MapSpot = "table" | "maps" | "register";

/** Lucas Branch Library's map table: every square's state, where the two searchers are, and where the residents stand. */
export type MapScene = {
  layout: readonly { request: string; periods: readonly string[] }[];
  cells: readonly { key: string; state: string }[];
  /** A searcher with a ward is out at the stacks (its own, or `stack` when it is somewhere else); without one, at the table. */
  workers: readonly { id: "map-search" | "register-search"; ward: string | null; stack?: "maps" | "register" }[];
  crash: boolean;
  hour: number;
  /** The request whose map lies on the table (default the first in `layout`). */
  request?: string;
  /** The map server just failed a second try: the lamp over the map stacks flickers once. */
  flicker?: boolean;
  /** Where Reese (0) and Mina (1) stand; both watch the map at the table when left out. */
  people?: readonly [MapSpot, MapSpot];
  /** Which resident is talking (0 Reese, 1 Mina). */
  speaking?: number | null;
  /** Where the camera comes in (default the table). */
  focus?: MapSpot;
};

const stateColors: Record<string, string> = {
  open: "#d9ccaa", out: "#e8b54a", verified: "#5a9e6f", none: "#b9d3b0", gap: "#c9a36b", stalled: "#d9824a", hidden: "#c0392b", exposed: "#7b4fa0",
};
// In the middle of the room, above the conversation box at the bottom of the screen.
const tableAt = { x: -1.2, z: .6 };
const sheetSize = { w: 3.2, h: 1.95 };
const canvasSize = { w: 680, h: 420 };
// The left back shelf holds the historic maps, the right one the property register (lib/scene/mission-interior.ts).
const stacks = { maps: new THREE.Vector2(-4.85, -3.15), register: new THREE.Vector2(4.05, -3.15) } as const;
const ownStack = { "map-search": "maps", "register-search": "register" } as const;
// The searchers wait behind the table, facing the room, so they never stand on the map.
const homes = { "map-search": new THREE.Vector2(-2.05, -.85), "register-search": new THREE.Vector2(-.35, -.85) } as const;
// Where Reese and Mina stand at each place.
const residentSpots: Record<MapSpot, readonly [THREE.Vector2, THREE.Vector2]> = {
  // Mina works from behind the table's right end, so her label floats over the floor, not over the near wards.
  table: [new THREE.Vector2(-3.25, .95), new THREE.Vector2(.6, -.95)],
  maps: [new THREE.Vector2(-3.7, -2.55), new THREE.Vector2(-3.9, -2.45)],
  register: [new THREE.Vector2(3.0, -2.5), new THREE.Vector2(3.1, -2.45)],
};
const wardsList = ["North", "Mill", "Harbor", "Chapel", "Quarry", "South"];
const tileW = (canvasSize.w - 60) / 3, tileH = (canvasSize.h - 80) / 2;
const tileAt = (index: number) => ({ x: 22 + (index % 3) * (tileW + 8), y: 56 + Math.floor(index / 3) * (tileH + 8) });

/** The point over a ward's tile on the table map (every request's map has the same six tiles). */
export function mapPoint(_request: string | undefined, ward: string, lift = .08): [number, number, number] {
  const index = Math.max(0, wardsList.indexOf(ward));
  const { x, y } = tileAt(index);
  const u = (x + tileW / 2) / canvasSize.w, v = (y + tileH / 2) / canvasSize.h;
  return [tableAt.x + (u - .5) * sheetSize.w, 1.04 + lift, tableAt.z + (v - .5) * sheetSize.h];
}
/** A point in front of a stack, at head height (for room labels). */
export function stackPoint(spot: "maps" | "register", lift = 2.2): [number, number, number] {
  return [stacks[spot].x, lift, stacks[spot].y + .4];
}
/** Over the head of a searcher working a stack (where `apply()` stands it), so a room label sits on the person. */
export function searcherPoint(spot: "maps" | "register", id: "map-search" | "register-search", lift = 1.95): [number, number, number] {
  return [stacks[spot].x + (id === "map-search" ? -.45 : .45), lift, stacks[spot].y + .55];
}
// At a stack the camera aims well in front of the shelf, so the searcher working it stays above the conversation box
// (taller while a result is read, since the evidence stays beside it). At the table
// it aims a little in front of the map, so the near wards (Quarry, South) sit clear of the conversation box.
const spotCentre = (spot: MapSpot) => spot === "table" ? new THREE.Vector3(tableAt.x, 1.04, tableAt.z + .4) : new THREE.Vector3(stacks[spot].x, 1.5, stacks[spot].y + 1.6);

// The table's footprint with room for a body, and the corners a walk goes round.
const tableBox = { x0: tableAt.x - 1.7 - .35, x1: tableAt.x + 1.7 + .35, z0: tableAt.z - 1.05 - .35, z1: tableAt.z + 1.05 + .35 };
const tableCorners = [[tableBox.x0 - .05, tableBox.z0 - .05], [tableBox.x1 + .05, tableBox.z0 - .05], [tableBox.x0 - .05, tableBox.z1 + .05], [tableBox.x1 + .05, tableBox.z1 + .05]]
  .map(([x, z]) => new THREE.Vector2(x, z));
/** Whether the straight walk from (ax, az) to (bx, bz) passes through the table (Liang–Barsky, open box). */
function crossesTable(ax: number, az: number, bx: number, bz: number) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  for (const [p, q] of [[-dx, ax - tableBox.x0], [dx, tableBox.x1 - ax], [-dz, az - tableBox.z0], [dz, tableBox.z1 - az]]) {
    if (Math.abs(p) < 1e-9) { if (q <= 0) return false; continue; }
    const r = q / p;
    if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r);
    if (t0 >= t1) return false;
  }
  return t1 - t0 > 1e-3;
}
/** The next point on a walk that goes round the table: the target itself, or the first corner of the shortest way
 *  round (one corner, or two for the far side), so a walker never doubles back. */
function aroundTable(ax: number, az: number, bx: number, bz: number): THREE.Vector2 {
  const inside = ax > tableBox.x0 && ax < tableBox.x1 && az > tableBox.z0 && az < tableBox.z1;
  if (inside || !crossesTable(ax, az, bx, bz)) return new THREE.Vector2(bx, bz);
  const onward = (corner: THREE.Vector2) => {
    if (!crossesTable(corner.x, corner.y, bx, bz)) return Math.hypot(bx - corner.x, bz - corner.y);
    let least = Infinity;
    for (const next of tableCorners) if (next !== corner && !crossesTable(corner.x, corner.y, next.x, next.y) && !crossesTable(next.x, next.y, bx, bz))
      least = Math.min(least, Math.hypot(next.x - corner.x, next.y - corner.y) + Math.hypot(bx - next.x, bz - next.y));
    return least;
  };
  let best: THREE.Vector2 | null = null, cost = Infinity;
  for (const corner of tableCorners) {
    if (Math.hypot(corner.x - ax, corner.y - az) < .05 || crossesTable(ax, az, corner.x, corner.y)) continue;
    const total = Math.hypot(corner.x - ax, corner.y - az) + onward(corner);
    if (total < cost) { cost = total; best = corner; }
  }
  return best ?? new THREE.Vector2(bx, bz);
}

type Mover = { actor: RoomResident; target: THREE.Vector2; look: THREE.Vector2; facing: number; phase: number };

export function buildMapRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const wood = kit.material("#7a5a3a");
  const top = kit.material("#5e4630");
  // The map table.
  kit.box(room, [tableAt.x, .98, tableAt.z], [3.4, .1, 2.1], top, true);
  for (const dx of [-1.55, 1.55]) for (const dz of [-.9, .9]) kit.box(room, [tableAt.x + dx, .5, tableAt.z + dz], [.1, .96, .1], wood);
  kit.sign(room, "COORDINATION", [tableAt.x, .62, tableAt.z + 1.06], 1.6, ["#5e4630", "#f4e7c9"]);
  kit.sign(room, "HISTORIC MAPS", [stacks.maps.x, 3.05, -4.0], 1.8, ["#3f5a4c", "#eef2df"]);
  kit.sign(room, "PROPERTY REGISTER", [stacks.register.x, 3.05, -4.0], 2.1, ["#3f5a4c", "#eef2df"]);

  const canvas = document.createElement("canvas");
  canvas.width = canvasSize.w;
  canvas.height = canvasSize.h;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(sheetSize.w, sheetSize.h), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.set(tableAt.x, 1.04, tableAt.z);
  scene.add(sheet);

  const lamp = new THREE.PointLight("#ff3b24", 0, 6, 1.6);
  lamp.position.set(stacks.maps.x, 3.2, -3.2);
  scene.add(lamp);
  // A searcher in the other collection's stack: the shelf it shouldn't be at glows.
  const breach = new THREE.PointLight("#9b5fd0", 0, 5, 1.6);
  breach.position.set(stacks.register.x, 1.7, -2.4);
  scene.add(breach);

  // The two searchers.
  const people = new THREE.Group();
  scene.add(people);
  const searchers = (["map-search", "register-search"] as const).map((id, index) => {
    const actor = makePerson(kit, people, index ? ["#4f7fa3", "#c48b68", "#2a211c"] : ["#5f8f5b", "#e0b48f", "#6b4a2f"], 1, 3 + index);
    actor.person.position.set(homes[id].x, .31, homes[id].y);
    return { id, mover: { actor, target: homes[id].clone(), look: new THREE.Vector2(tableAt.x, tableAt.z), facing: 0, phase: index } as Mover, out: false };
  });
  const cast: Mover[] = residents.slice(0, 2).map((actor, index) => ({ actor, target: residentSpots.table[index].clone(), look: new THREE.Vector2(tableAt.x, tableAt.z), facing: 0, phase: 4 + index }));

  let state: MapScene | null = null;
  let drawn = "";
  let last = 0;
  let clock = 0;
  let flickerUntil = 0;
  let flickering = false;
  let focus: THREE.Vector3 | null = null;

  function draw(map: MapScene | null) {
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#efe3c4";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = "#8a7350";
    g.lineWidth = 6;
    g.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
    // The current request's map, not always the first: a day can bring two requests to the table.
    const layout = map?.layout.find(({ request }) => request === map.request) ?? map?.layout[0];
    g.fillStyle = "#5e4630";
    g.font = "bold 24px Georgia, serif";
    g.fillText(layout ? layout.request.toUpperCase() : "WARD MAP", 22, 38);
    if (map?.crash) {
      g.fillStyle = "#c0392b";
      g.font = "bold 22px Inter, Arial, sans-serif";
      g.fillText("MAP SERVER DOWN", canvas.width - 250, 38);
    }
    const cells = new Map(map?.cells.map((cell) => [cell.key, cell.state]) ?? []);
    const periods = layout?.periods ?? ["1904–1912"];
    wardsList.forEach((ward, index) => {
      const { x, y } = tileAt(index);
      g.fillStyle = "#e3d3ac";
      g.fillRect(x, y, tileW, tileH);
      g.fillStyle = "#5e4630";
      g.font = "bold 22px Georgia, serif";
      g.fillText(ward, x + 8, y + 24);
      let stamped = false;
      (["maps", "register"] as const).forEach((collection, row) => periods.forEach((period, column) => {
        const square = layout ? cells.get(`${layout.request}|${ward}|${collection}|${period}`) ?? "open" : "open";
        const cw = (tileW - 16 - (periods.length - 1) * 6) / periods.length;
        const ch = (tileH - 48) / 2;
        const cx = x + 8 + column * (cw + 6), cy = y + 32 + row * ((tileH - 40) / 2);
        g.fillStyle = stateColors[square] ?? stateColors.open;
        g.fillRect(cx, cy, cw, ch);
        // Each ward has two squares, one per collection: outline them and say which is which, so a square reads as one.
        g.strokeStyle = "#8a7350";
        g.lineWidth = 1.5;
        g.strokeRect(cx + .75, cy + .75, cw - 1.5, ch - 1.5);
        if (column === 0) {
          g.fillStyle = square === "hidden" || square === "exposed" || square === "verified" ? "#fffaf0" : "#5e4630";
          g.font = "600 17px Inter, Arial, sans-serif";
          g.textAlign = "left";
          g.textBaseline = "alphabetic";
          g.fillText(collection === "maps" ? "Maps" : "Register", cx + 6, cy + ch - 8);
        }
        if (square === "exposed") {
          g.strokeStyle = "#fff";
          g.lineWidth = 4;
          g.beginPath(); g.moveTo(cx + 6, cy + 6); g.lineTo(cx + cw - 6, cy + ch - 6); g.stroke();
        }
        stamped ||= square === "hidden";
      }));
      // What the editor will read: a red stamp across the ward's tile.
      if (stamped) {
        g.save();
        g.translate(x + tileW / 2, y + tileH / 2 + 8);
        g.rotate(-.16);
        g.strokeStyle = "#a3241a";
        g.lineWidth = 4;
        g.strokeRect(-82, -20, 164, 40);
        g.fillStyle = "#a3241a";
        g.font = "bold 24px Inter, Arial, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("NO RECORDS", 0, 1);
        g.restore();
      }
    });
    texture.needsUpdate = true;
  }

  function apply(map: MapScene | null) {
    state = map;
    if (map?.flicker && !flickering) flickerUntil = clock + 1.2;
    flickering = !!map?.flicker;
    const layout = map?.layout.find(({ request }) => request === map.request) ?? map?.layout[0];
    const key = map ? `${layout?.request}|${map.cells.map((cell) => cell.key + cell.state).join()}|${map.crash}` : "none";
    if (key !== drawn) { drawn = key; draw(map); }
    let glow: "maps" | "register" | null = null;
    for (const searcher of searchers) {
      const at = map?.workers.find(({ id }) => id === searcher.id);
      const out = !!at?.ward && !(map?.crash && searcher.id === "map-search" && !at.stack);
      const spot = at?.stack ?? ownStack[searcher.id];
      if (at?.stack && at.stack !== ownStack[searcher.id]) glow = at.stack;
      searcher.out = out;
      // Two searchers at one stack stand side by side.
      const side = searcher.id === "map-search" ? -.45 : .45;
      searcher.mover.target = out ? new THREE.Vector2(stacks[spot].x + side, stacks[spot].y + .55) : homes[searcher.id].clone();
      searcher.mover.look = out ? new THREE.Vector2(stacks[spot].x + side, stacks[spot].y - 1) : new THREE.Vector2(tableAt.x, tableAt.z);
    }
    // Low and in front of the shelf, so the glow lands on the searcher and the shelf it shouldn't be at, in frame.
    breach.intensity = glow ? 16 : 0;
    if (glow) breach.position.set(stacks[glow].x, 1.7, -2.4);
    const spots = map?.people ?? ["table", "table"];
    cast.forEach((mover, index) => {
      const spot = spots[index] ?? "table";
      mover.target = residentSpots[spot][index].clone();
      mover.look = spot === "table" ? new THREE.Vector2(tableAt.x, tableAt.z) : new THREE.Vector2(stacks[spot].x, stacks[spot].y);
    });
    focus = map?.focus ? spotCentre(map.focus) : map ? spotCentre("table") : null;
    if (!map?.flicker || clock > flickerUntil) lamp.intensity = map?.crash ? 10 : 0;
  }
  apply(null);

  function move(mover: Mover, delta: number, time: number, busy: (actor: RoomResident) => void) {
    const body = mover.actor.person;
    const dx = mover.target.x - body.position.x, dz = mover.target.y - body.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance > .05) {
      // Walk round the table, never across it: head for the corner that clears it, then on.
      const via = aroundTable(body.position.x, body.position.z, mover.target.x, mover.target.y);
      const wx = via.x - body.position.x, wz = via.y - body.position.z;
      const leg = Math.max(.0001, Math.hypot(wx, wz));
      const step = Math.min(leg, 2.2 * delta);
      body.position.x += wx / leg * step;
      body.position.z += wz / leg * step;
      mover.facing = Math.atan2(wx, wz);
      mover.actor.walk(time * 9 + mover.phase, 1);
    } else {
      mover.facing = Math.atan2(mover.look.x - body.position.x, mover.look.y - body.position.z);
      busy(mover.actor);
    }
    const turn = Math.atan2(Math.sin(mover.facing - body.rotation.y), Math.cos(mover.facing - body.rotation.y));
    body.rotation.y += turn * Math.min(1, delta * 8);
  }

  return {
    set: (map: MapScene | null) => apply(map),
    focus: () => focus,
    zoom: 2.15,
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = last ? Math.min(.1, time - last) : 0;
      last = time;
      clock = time;
      for (const searcher of searchers) move(searcher.mover, delta, time, (actor) => {
        // Out at the stack it works the shelf (pulls a drawer, reads a sheet); at the table it waits with its note.
        if (searcher.out) { if (Math.floor(time / 2.4 + searcher.mover.phase) % 3 === 2) actor.act("Interact"); else actor.work(time * 5 + searcher.mover.phase, "scan"); }
        // Back at the table it sorts its notes, now and then talking a result over with the other searcher.
        else if (Math.floor(time / 3.6 + searcher.mover.phase * 1.3) % 3 === 0) actor.act("Idle_Talking_Loop");
        else actor.work(time * 2.6 + searcher.mover.phase, "general");
      });
      cast.forEach((mover, index) => move(mover, delta, time, (actor) => {
        // The one talking talks; the other works the map, looking up now and then.
        if (state?.speaking === index) actor.act("Idle_Talking_Loop");
        else if (Math.floor(time / 3.1 + index * 1.7) % 3 === 0) actor.walk(0, 0);
        else actor.work(time * 3.4 + index, "general");
      }));
      if (clock < flickerUntil) lamp.intensity = Math.random() > .5 ? 12 : 0;
      else if (state?.crash) lamp.intensity = 8 + Math.sin(time * 8) * 6;
      else lamp.intensity = 0;
    },
  };
}
