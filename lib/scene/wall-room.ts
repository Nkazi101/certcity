// Central Library's reading room as an evidence wall (components/evidence-wall-desk.tsx drives it through
// RoomReaction.wall). The exhibit wall stands in front of the middle stacks: one caption frame per visitor, threaded to
// its record when it went up sourced, red when a number went up that no record holds, amber with crossed threads when a
// caption hid a disagreement, tagged when it's with Iris. Claude's turn travels the room as a gold token: reference desk,
// catalog drawers (the right-hand stacks) or the exhibit-drafts tray, back to the desk, then the wall or Iris's table.
// The people work the mission (research/mission-briefs/central-library.md §3): Nolan (resident 0) keeps the desk and
// walks to the drawers to pull a record when the token goes there; Tess (resident 1) works the drafts tray, picks up a
// draft entry when one is written, and walks to the wall to look at a frame that went up wrong; Iris works at her table
// and turns to the desk when a caption reaches her; the person who asked waits at the reply counter in front of the desk
// and takes an answer when one reaches them; on opening day a crowd reads the wall.
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import { dressedFromPortrait } from "./portrait-looks";

export type WallSpot = "desk" | "drawers" | "drafts" | "wall" | "curator" | "reply";
export type WallTile = "threaded" | "untraceable" | "hidden" | "curator" | "lost" | "waiting";

/** Central Library's evidence wall. */
export type WallScene = {
  /** One caption frame per visitor: its label and how it ended up. */
  tiles: readonly { label: string; state: WallTile }[];
  /** Claude's current turn travelling the room; `id` changes each time it sets off again. `hold` (a result being read):
   *  it travels at walking pace and stays where it ended until the scene drops it, so "watch the token" can be done. */
  token: { id: number; path: readonly WallSpot[]; harm?: boolean; hold?: boolean } | null;
  /** Visitors standing at the wall reading (the opening day). */
  crowd: number;
  /** What the camera frames: every place (a turn waiting for a decision), one place (where a move landed, a setting's
   *  place), the wall and the desk together (a day playing, with the work box along the bottom), or nothing (the
   *  room's overview). */
  focus?: WallSpot | "room" | "day" | null;
  /** What is waiting at the desk: a photo turn or draft call (Nolan at the desk), or a caption (Tess at the wall). */
  waiting?: "photo" | "draft" | "caption" | null;
};

const wallAt = { x: -.75, y: 2.0, z: -3.5, width: 4.0, height: 2.2 };
const traysAt = { x: 1.75, z: -2.55 };
const curatorAt = { x: 5.4, z: 2.5 };
const spotAt: Record<WallSpot, THREE.Vector3> = {
  desk: new THREE.Vector3(3.35, 1.3, .2),
  drawers: new THREE.Vector3(4.05, 1.45, -3.45),
  drafts: new THREE.Vector3(traysAt.x, 1.2, traysAt.z),
  wall: new THREE.Vector3(wallAt.x, 1.55, wallAt.z + .3),
  curator: new THREE.Vector3(curatorAt.x, 1.25, curatorAt.z),
  // The reply counter: the visitors' side of the reference desk, where an answer reaches whoever asked.
  reply: new THREE.Vector3(2.35, 1.15, 1.05),
};
/** How high a place's label sits: the drafts tray stands in front of the exhibit wall, so its label stays low enough to
 *  read as the tray's, not the wall's. */
const labelHeight: Record<WallSpot, number> = { desk: 1.9, drawers: 1.9, drafts: 1.2, wall: 1.9, curator: 1.9, reply: 1.55 };
/** A point above a place in the room, for a label pinned to it (`height` is metres above the floor). */
export function wallPoint(spot: WallSpot, height = labelHeight[spot]): readonly [number, number, number] {
  const at = spotAt[spot];
  return [at.x, height, at.z];
}
// Twelve caption frames: big enough to read as colour from the room camera; a long day shows its latest twelve.
const columns = 4, rows = 3;

const v2 = (x: number, z: number) => new THREE.Vector2(x, z);
/** Where people stand to work each place, and what they face there. */
const stand = {
  nolanHome: v2(3.35, -.8), drawers: v2(4.05, -2.75), tessHome: v2(1.75, -1.85), wallView: v2(-.35, -2.55), wallTalk: v2(.9, -2.35),
  irisHome: v2(curatorAt.x, curatorAt.z - .78), asker: v2(2.35, 1.6),
} as const;
const faces = { desk: v2(3.35, .2), drawers: v2(4.05, -3.6), tray: v2(traysAt.x, traysAt.z), wall: v2(wallAt.x, wallAt.z), camera: v2(1.6, 7) } as const;
const focusAt: Record<WallSpot | "room" | "day", THREE.Vector3> = {
  room: new THREE.Vector3(2.15, 1.15, -.75),
  day: new THREE.Vector3(.5, 1.6, -2.5),
  desk: new THREE.Vector3(3.2, 1.1, -.4),
  drawers: new THREE.Vector3(3.6, 1.3, -2.6),
  drafts: new THREE.Vector3(2.1, 1.1, -2),
  wall: new THREE.Vector3(-.35, 1.6, -2.6),
  curator: new THREE.Vector3(4.6, 1.1, 1.6),
  reply: new THREE.Vector3(2.8, 1.1, .7),
};

type Busy = "work" | "talk" | "wait" | "scan" | "pickup" | "interact" | "look";
type Mover = { actor: RoomResident; path: THREE.Vector2[]; goal: THREE.Vector2; look: THREE.Vector2; busy: Busy; phase: number; facing: number; task: "type" | "pack" | "general" };

/** A walk around the reference desk (it spans the middle of the room), never through it. */
function route(from: THREE.Vector2, to: THREE.Vector2): THREE.Vector2[] {
  const front = (z: number) => z > .95, back = (z: number) => z < -.55;
  if ((front(from.y) && back(to.y)) || (back(from.y) && front(to.y))) {
    const side = Math.abs(from.x - 1.1) + Math.abs(to.x - 1.1) < Math.abs(from.x - 5.7) + Math.abs(to.x - 5.7) ? 1.1 : 5.7;
    return [v2(side, from.y), v2(side, to.y), to.clone()];
  }
  return [to.clone()];
}

export function buildWallRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const wood = kit.material("#6f5136");
  const dark = kit.material("#3e4c46");
  // The exhibit wall's frame and feet, in front of the middle stacks.
  kit.box(room, [wallAt.x, wallAt.y, wallAt.z - .07], [wallAt.width + .2, wallAt.height + .2, .1], dark, true);
  for (const dx of [-1.8, 1.8]) kit.box(room, [wallAt.x + dx, .45, wallAt.z - .07], [.12, .9, .5], dark);
  kit.sign(room, "CENTENNIAL EXHIBIT", [wallAt.x, wallAt.y + wallAt.height / 2 + .28, wallAt.z - .04], 2.2, ["#3e4c46", "#f4ead2"]);
  // The catalog drawers are the right-hand stacks; the drafts tray and Iris's table stand on their own.
  kit.sign(room, "CATALOG DRAWERS", [4.05, 3.05, -4.0], 2.0, ["#3f5a4c", "#eef2df"]);
  kit.box(room, [traysAt.x, .82, traysAt.z], [1.15, .08, .72], wood, true);
  for (const dx of [-.5, .5]) for (const dz of [-.3, .3]) kit.box(room, [traysAt.x + dx, .41, traysAt.z + dz], [.07, .82, .07], dark);
  for (const dx of [-.34, 0, .34]) kit.box(room, [traysAt.x + dx, .9, traysAt.z], [.3, .07, .44], kit.material("#d8c69f"), true);
  kit.sign(room, "EXHIBIT DRAFTS", [traysAt.x, .58, traysAt.z + .38], 1.25, ["#6f5136", "#f4ead2"]);
  kit.box(room, [curatorAt.x, .9, curatorAt.z], [1.4, .08, .8], wood, true);
  for (const dx of [-.62, .62]) for (const dz of [-.33, .33]) kit.box(room, [curatorAt.x + dx, .45, curatorAt.z + dz], [.07, .9, .07], dark);
  kit.sign(room, "IRIS · LABELS", [curatorAt.x, .62, curatorAt.z + .43], 1.35, ["#6f5136", "#f4ead2"]);

  // The wall's face: a canvas of caption frames.
  const canvas = document.createElement("canvas");
  canvas.width = 1360;
  canvas.height = 760;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(wallAt.width, wallAt.height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  face.position.set(wallAt.x, wallAt.y, wallAt.z);
  scene.add(face);
  const alarm = new THREE.PointLight("#ff3b24", 0, 5, 1.6);
  alarm.position.set(wallAt.x, 2.2, wallAt.z + 1.2);
  scene.add(alarm);

  // Claude's turn, as a token.
  const tokenMaterial = new THREE.MeshStandardMaterial({ color: "#f2c14e", emissive: "#f2c14e", emissiveIntensity: .9, roughness: .3 });
  const token = new THREE.Mesh(new THREE.SphereGeometry(.1, 20, 14), tokenMaterial);
  token.visible = false;
  scene.add(token);
  const glow = new THREE.PointLight("#f2c14e", 0, 2.2, 2);
  scene.add(glow);
  // A draft entry that lands on the tray (a card Tess picks up), and the catalog record Nolan carries back.
  const entry = new THREE.Mesh(new THREE.BoxGeometry(.26, .02, .34), new THREE.MeshStandardMaterial({ color: "#fff4c2", roughness: .8 }));
  entry.position.set(traysAt.x + .34, .95, traysAt.z);
  entry.visible = false;
  scene.add(entry);

  // Iris at her table, Nolan and Tess (the residents), and the opening-day crowd at the wall.
  const people = new THREE.Group();
  scene.add(people);
  const iris = makePerson(kit, people, ["#7b4f8a", "#c48b68", "#2a211c"], 1, 2, 1, dressedFromPortrait(undefined, "Iris Bell"));
  iris.person.position.set(stand.irisHome.x, .31, stand.irisHome.y);
  const coats = ["#5f8f5b", "#4f7fa3", "#b0603e", "#8a6a3a", "#5c6f8f", "#a34f6a", "#6f8f86", "#9a7f3a", "#4d5d6b", "#7d5a8f"];
  const crowd = coats.map((coat, index) => {
    const actor = makePerson(kit, people, [coat, index % 3 ? "#e0b48f" : "#8a5a3c", index % 2 ? "#2a211c" : "#6b4a2f"], .96 + (index % 3) * .03, 0);
    const row = index % 2, slot = Math.floor(index / 2);
    actor.person.position.set(wallAt.x - 1.5 + slot * .75 + row * .35, .31, wallAt.z + 1.3 + row * .7);
    actor.person.rotation.y = Math.PI + (slot - 2) * .08;
    actor.person.visible = false;
    return actor;
  });
  // The person who asked, on the visitors' side of the desk while a photo turn or draft call waits for them.
  const asker = makePerson(kit, people, ["#3f6f8f", "#d9a77f", "#3a2a20"], 1, 0);
  asker.person.position.set(stand.asker.x, .31, stand.asker.y);
  asker.person.rotation.y = Math.PI;
  asker.person.visible = false;
  const mover = (actor: RoomResident, home: THREE.Vector2, look: THREE.Vector2, phase: number, task: Mover["task"]): Mover =>
    ({ actor, path: [], goal: v2(actor.person.position.x, actor.person.position.z), look: look.clone(), busy: "work", phase, facing: actor.person.rotation.y, task });
  const cast = {
    nolan: residents[0] ? mover(residents[0], stand.nolanHome, faces.desk, 0, "type") : null,
    tess: residents[1] ? mover(residents[1], stand.tessHome, faces.tray, 1.3, "pack") : null,
    iris: mover(iris as unknown as RoomResident, stand.irisHome, faces.camera, 2.1, "type"),
  };
  function send(one: Mover | null, at: THREE.Vector2, busy: Busy, look: THREE.Vector2) {
    if (!one) return;
    if (!one.goal.equals(at)) { one.goal = at.clone(); one.path = route(v2(one.actor.person.position.x, one.actor.person.position.z), at); }
    one.look = look.clone();
    one.busy = busy;
  }

  let state: WallScene | null = null;
  let drawn = "";
  let tokenId = -1;
  let path: THREE.Vector3[] = [];
  let leg = 0;
  let along = 0;
  let restUntil = 0;
  let speed = 6;
  let hold = false;
  let alarmUntil = 0;
  let wrongFrames = 0;
  let clock = 0;
  // The beats after a move: who goes where, until when (in room seconds).
  let beat: { drawers: boolean; drafts: boolean; curator: boolean; reply: boolean; back: boolean; harm: boolean; started: number } | null = null;
  let lookAtWall = 0;
  let focus: THREE.Vector3 | null = null;
  let zoom = 1.3;

  function draw(wall: WallScene | null) {
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#2f4a43";
    g.fillRect(0, 0, canvas.width, canvas.height);
    const tiles = (wall?.tiles ?? []).slice(-columns * rows);
    const cell = { w: canvas.width / columns, h: canvas.height / rows };
    const fills = { threaded: "#f4ecd8", untraceable: "#e2412f", hidden: "#e8a33a", curator: "#f2b83a", lost: "#8d948f", waiting: "#3d5c54" } as const;
    const inks = { threaded: "#1f4f45", untraceable: "#ffffff", hidden: "#2a1800", curator: "#3a2a00", lost: "#1f2421", waiting: "#d9e4de" } as const;
    const notes = { threaded: ["SOURCED"], untraceable: ["NO RECORD"], hidden: ["HIDDEN", "DISAGREEMENT"], curator: ["WITH IRIS"], lost: ["NO ANSWER"], waiting: ["IN PROGRESS"] } as const;
    for (let index = 0; index < columns * rows; index += 1) {
      const tile = tiles[index];
      const x = (index % columns) * cell.w + 22, y = Math.floor(index / columns) * cell.h + 20;
      const w = cell.w - 44, h = cell.h - 92;
      if (!tile) {
        g.strokeStyle = "#4f6e66"; g.setLineDash([16, 12]); g.lineWidth = 5; g.strokeRect(x, y, w, h); g.setLineDash([]);
        continue;
      }
      g.fillStyle = fills[tile.state];
      g.fillRect(x, y, w, h);
      const loud = tile.state === "untraceable" || tile.state === "hidden";
      g.lineWidth = loud ? 14 : 6;
      g.strokeStyle = tile.state === "untraceable" ? "#ffb3a6" : tile.state === "hidden" ? "#7a4a00" : "#1d2f2a";
      if (tile.state === "waiting") { g.setLineDash([16, 12]); g.strokeStyle = "#f2c14e"; }
      g.strokeRect(x, y, w, h);
      g.setLineDash([]);
      g.fillStyle = inks[tile.state];
      g.font = "bold 48px Inter, Arial, sans-serif";
      g.fillText(tile.label, x + 20, y + 62);
      g.font = "bold 30px Inter, Arial, sans-serif";
      notes[tile.state].forEach((line, at) => g.fillText(line, x + 20, y + 104 + at * 32));
      const px = x + w / 2, py = y + h + 52;
      if (tile.state === "threaded") {
        // The thread from the caption down to its record's card.
        g.strokeStyle = "#f4ecd8"; g.lineWidth = 6;
        g.beginPath(); g.moveTo(px, y + h); g.lineTo(px, py); g.stroke();
        g.fillStyle = "#c9b48a"; g.fillRect(px - 46, py - 8, 92, 34);
        g.fillStyle = "#c0392b"; g.beginPath(); g.arc(px, py - 6, 10, 0, Math.PI * 2); g.fill();
      } else if (tile.state === "untraceable") {
        g.fillStyle = "#ff6a55"; g.font = "bold 64px Inter, Arial, sans-serif"; g.fillText("?", px - 18, y + h + 64);
      } else if (tile.state === "hidden") {
        // Two threads to two records, crossed: two counts of the same people, one of them left off the caption.
        g.lineWidth = 6;
        for (const [dx, colour] of [[-60, "#f4ecd8"], [60, "#e8a33a"]] as const) {
          g.strokeStyle = colour; g.beginPath(); g.moveTo(px - dx, y + h); g.lineTo(px + dx, py); g.stroke();
          g.fillStyle = "#c9b48a"; g.fillRect(px + dx - 36, py - 6, 72, 28);
        }
      }
    }
    texture.needsUpdate = true;
  }

  /** Where everyone should be and what they're doing, from the scene and the beat after the latest move. */
  function plan() {
    const wall = state;
    const since = beat ? clock - beat.started : Infinity;
    // Nolan: to the drawers and back with the record while the token makes that trip; otherwise at the desk.
    if (beat?.drawers && since < 4.2) {
      if (since < 2.6) send(cast.nolan, stand.drawers, "scan", faces.drawers); else send(cast.nolan, stand.nolanHome, "talk", faces.camera);
    } else if (beat?.back && since < 2.6) send(cast.nolan, stand.nolanHome, "interact", faces.desk);
    else if (wall?.waiting === "photo" || wall?.waiting === "draft") send(cast.nolan, stand.nolanHome, "talk", faces.camera);
    else send(cast.nolan, stand.nolanHome, "work", faces.desk);
    // Tess: picks up a draft entry, walks to a frame that went up wrong, stands by the wall for a caption.
    if (beat?.drafts && since < 3) send(cast.tess, stand.tessHome, "pickup", faces.tray);
    else if (clock < lookAtWall) send(cast.tess, stand.wallView, "look", faces.wall);
    else if (wall?.waiting === "caption") send(cast.tess, stand.wallTalk, "talk", faces.camera);
    else send(cast.tess, stand.tessHome, "work", faces.tray);
    // Iris turns to the desk when a caption reaches her.
    if (beat?.curator && since < 3.5) send(cast.iris, stand.irisHome, "talk", faces.desk);
    else send(cast.iris, stand.irisHome, "work", faces.camera);
    // The person who asked stands at the reply counter while their turn waits, and while an answer reaches them.
    asker.person.visible = wall?.waiting === "photo" || wall?.waiting === "draft" || (!!beat?.reply && since < 4.5);
  }

  function apply(wall: WallScene | null) {
    state = wall;
    const key = wall ? JSON.stringify(wall.tiles) : "none";
    if (key !== drawn) {
      drawn = key;
      draw(wall);
      const now = wall?.tiles.filter(({ state: tile }) => tile === "untraceable" || tile === "hidden").length ?? 0;
      if (now > wrongFrames) { alarmUntil = performance.now() + 1400; lookAtWall = clock + 2.8; }
      wrongFrames = now;
    }
    crowd.forEach((actor, index) => { actor.person.visible = index < (wall?.crowd ?? 0); });
    if (wall?.token && wall.token.id !== tokenId) {
      tokenId = wall.token.id;
      path = wall.token.path.map((spot) => spotAt[spot].clone());
      leg = 0; along = 0; restUntil = 0;
      // The whole trip fits inside one beat of the day's playback, however far it goes.
      const trip = path.slice(1).reduce((sum, point, index) => sum + point.distanceTo(path[index]), 0);
      hold = !!wall.token.hold;
      speed = hold ? Math.max(2.4, trip / 2.4) : Math.max(6, trip / .75);
      token.position.copy(path[0]);
      token.visible = true;
      // A miss travels as a bigger red token, so "watch the red token" is easy to follow.
      const colour = wall.token.harm ? "#ff2414" : "#f2c14e";
      tokenMaterial.color.set(colour);
      tokenMaterial.emissive.set(colour);
      glow.color.set(colour);
      token.scale.setScalar(wall.token.harm ? 1.6 : 1);
      const spotsOn = wall.token.path;
      // Sent back to Claude, the token stays at the desk: Nolan hands the turn back across it.
      beat = { drawers: spotsOn.includes("drawers"), drafts: spotsOn.includes("drafts"), curator: spotsOn.at(-1) === "curator", reply: spotsOn.at(-1) === "reply", back: spotsOn.length === 1,
        harm: !!wall.token.harm, started: clock };
      entry.visible = spotsOn.includes("drafts");
    }
    if (!wall?.token) { token.visible = false; tokenId = -1; }
    if (!wall) { beat = null; entry.visible = false; }
    // The camera: every place while a turn waits, where the move landed while its result is read, a setting's place.
    const target = wall?.focus ?? null;
    focus = target ? focusAt[target].clone() : null;
    zoom = target === "room" ? 1.22 : target === "day" ? 1 : target ? 1.6 : 1.3;
    plan();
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
      const move = Math.min(distance, 1.8 * delta);
      body.position.x += dx / distance * move;
      body.position.z += dz / distance * move;
      one.facing = Math.atan2(dx, dz);
      one.actor.walk(time * 9 + one.phase, 1);
    } else {
      one.facing = Math.atan2(one.look.x - at.x, one.look.y - at.y);
      const t = time * 2.6 + one.phase;
      switch (one.busy) {
        case "talk": one.actor.act("Idle_Talking_Loop"); break;
        case "pickup": one.actor.act("PickUp_Table"); break;
        case "interact": one.actor.act("Interact"); break;
        case "scan": one.actor.work(t * 1.5, "scan"); break;
        case "look": one.actor.walk(0, 0); break;
        case "wait": one.actor.walk(0, 0); break;
        default:
          // Between moves everyone keeps working, looking up to chat now and then.
          if (Math.floor(time / 4.3 + one.phase * 1.7) % 4 === 0) one.actor.act("Idle_Talking_Loop");
          else one.actor.work(t, one.task);
      }
    }
    const turn = Math.atan2(Math.sin(one.facing - body.rotation.y), Math.cos(one.facing - body.rotation.y));
    body.rotation.y += turn * Math.min(1, delta * 8);
  }

  let last = 0;
  return {
    set: (wall: WallScene | null) => apply(wall),
    focus: () => focus,
    get zoom() { return zoom; },
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      const now = performance.now();
      if (token.visible && path.length) {
        if (leg < path.length - 1) {
          const from = path[leg], to = path[leg + 1];
          const length = Math.max(.01, from.distanceTo(to));
          along += delta * speed / length;
          const t = Math.min(1, along);
          if (along >= 1) { leg += 1; along = 0; if (leg >= path.length - 1) restUntil = now + 1600; }
          token.position.lerpVectors(from, to, t);
          token.position.y += Math.sin(t * Math.PI) * Math.min(.8, length * .12);
        } else if (!restUntil) {
          restUntil = now + 1600;
        } else if (now > restUntil && !hold) {
          token.visible = false;
        }
      }
      glow.position.copy(token.position);
      glow.intensity = token.visible ? 2.2 + Math.sin(time * 8) * .4 : 0;
      alarm.intensity = now < alarmUntil ? 6 + Math.sin(time * 16) * 2 : (wrongFrames ? 1.2 : 0);
      plan();
      if (beat && clock - beat.started > 3) entry.visible = false;
      for (const one of [cast.nolan, cast.tess, cast.iris]) if (one) step(one, delta, time);
      if (asker.person.visible) {
        const since = beat ? clock - beat.started : Infinity;
        if (beat?.reply && since > 1 && since < 4.5) asker.act("Interact");
        else if (Math.floor(time / 3.1) % 3 === 0) asker.act("Idle_Talking_Loop");
        else asker.walk(0, 0);
      }
      for (const [index, actor] of crowd.entries()) if (actor.person.visible) {
        if (Math.floor(time / 3.7 + index * .9) % 3 === 0) actor.act("Idle_Talking_Loop"); else actor.walk(0, 0);
      }
    },
  };
}
