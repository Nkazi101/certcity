// Lucas Community Center's booking floor (components/booking-pipeline-desk.tsx drives it through RoomReaction.pipeline;
// the logic is lib/missions/booking-pipeline.ts). A track runs across the floor from the request point past five arches,
// in the order a booking meets them: the unclear-request arch, the time check beside the calendar lookup's kiosk, the
// papers gate with its tray, the clash check, and the arch to Sara's desk. Each arch shows what's fitted there (a solid
// arch for a check in code, a pale one for a line in Claude's instructions, a bare floor mark for nothing). A booking
// travels the track as a token and stops at the arch that catches it, its lamp flashing (red at the clash check); one
// that runs flies onto the room calendar on the back partition. A booking whose times are Unix timestamps travels purple
// and turns gold at the time check when they're converted. A question out to a resident hangs a "?" over the unclear
// arch; Sara's desk shows a short summary, a waiver alone, or the whole chat unrolled across it. At the front stand the
// building's doors (rooms, Annex, Hall): on graduation day the parties arrive, and two parties at one door is a double
// booking.
// Malik (resident 0) keeps the request point, the kiosk and the papers tray; Sara (resident 1) her desk, the calendar
// and the doors. After each move by hand the one who acts on it goes and does it (Malik puts a held booking in the tray,
// stands at the clash arch, types at the kiosk, rings the resident; Sara picks up a summary, reads the chat, checks the
// calendar, hurries to a door in trouble). In stage 2 the keeper of the open page's station stands by it; on the day
// Sara watches the doors. They walk between the arches, never through the low tables (z ≈ 2.45) or the main desk.
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Activity, Stop } from "./routine";

/** Lucas Community Center's booking floor. */
export type PipelineScene = {
  /** The latest booking travelling the floor; `id` changes with each one. `epoch`: its times are Unix timestamps (purple);
   *  `fixed`: they're converted at the time check (gold from there on). */
  token: { id: number; path: readonly string[]; harm?: boolean; epoch?: boolean; fixed?: boolean; route?: string } | null;
  /** What's fitted at each station: a check in code, a line in Claude's instructions, or nothing. */
  fitted: Readonly<Record<string, "enforced" | "soft" | "none">>;
  /** The calendar's latest entries. */
  calendar: readonly { label: string; state: string }[];
  /** Parties at each door on the day, and whether something is wrong there. */
  doors: Readonly<Record<"Hall" | "Annex" | "Rooms", { parties: number; alarm: "double" | "no-papers" | "no-keys" | null }>>;
  /** Bookings waiting in the papers tray. */
  held?: number;
  /** A question is out to a resident: a "?" over the unclear arch. */
  asking?: boolean;
  /** What's on Sara's desk: a short summary, a waiver alone, or the whole chat. */
  sara?: "summary" | "waiver" | "chat" | null;
  /** The station whose page is open in stage 2: the camera turns to it and its keeper stands by it. */
  focusStation?: string | null;
  /** Who acts on the latest move by hand: the route, and whether it went wrong. */
  actor?: { id: number; route: string; harm: boolean; stake?: boolean } | null;
  /** The big day: Sara watches the doors. */
  day?: boolean;
};

const trackZ = 1.05;
const stationX: Record<string, number> = { request: -1.4, unclear: 0, times: 1.1, papers: 2.2, calendar: 3.3, exceptions: 4.4, run: 5.5 };
const stationIds = ["unclear", "times", "papers", "calendar", "exceptions"] as const;
const stationColor: Record<string, string> = { unclear: "#c98a12", times: "#7b4fa0", papers: "#3f7fa8", calendar: "#c8402b", exceptions: "#2f8f6a" };
const stationName: Record<string, string> = { unclear: "UNCLEAR REQUEST", times: "TIME CHECK", papers: "PAPERS GATE", calendar: "CLASH CHECK", exceptions: "TO SARA" };
const calendarAt = new THREE.Vector3(3.15, 1.3, -3.86);
const kioskAt = new THREE.Vector3(1.1, 0, .2);
const trayAt = new THREE.Vector3(2.2, 0, .25);
const saraDesk = new THREE.Vector3(4.6, 0, -.35);
const doorX = { Rooms: 1.6, Annex: 3.4, Hall: 5.2 } as const;
const doorZ = 4.35;
type DoorId = keyof typeof doorX;

/** Points in the room the desk can pin a label to: above a station on the track, the kiosk, the tray, Sara's desk or the
 *  calendar. */
export function pipelinePoint(stop: string, lift = 1.6): readonly [number, number, number] {
  if (stop === "calendar-board") return [calendarAt.x, calendarAt.y + .5 + (lift - 1.6), calendarAt.z + .05];
  if (stop === "sara") return [saraDesk.x, lift - .5, saraDesk.z];
  if (stop === "lookup") return [kioskAt.x, lift - .45, kioskAt.z];
  if (stop === "tray") return [trayAt.x, lift - .6, trayAt.z];
  return [stationX[stop] ?? stationX.run, lift, trackZ];
}

/** A plane with text drawn on it, for things that change (the "?", the station a page is on). */
function textPlane(text: string, width: number, colors: [string, string]) {
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 256;
  const g = canvas.getContext("2d")!;
  g.fillStyle = colors[0]; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
  g.fillStyle = colors[1]; g.font = "bold 170px Inter, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 128, 140);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, width), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }));
}

export function buildPipelineRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const dark = kit.material("#2f3d45");
  const ink: [string, string] = ["#2f3d45", "#eef4f8"];
  // ---- Static: the track, the request point, the kiosk, the tray table, Sara's desk ----
  kit.box(room, [(stationX.request + stationX.run) / 2, .34, trackZ], [stationX.run - stationX.request + .4, .05, .34], kit.material("#cfd8de"), true);
  kit.box(room, [stationX.request, .5, trackZ], [.5, .35, .5], kit.material("#e8dcc0"), true);
  kit.sign(room, "REQUESTS", [stationX.request, .45, trackZ + .28], .9, ink);
  kit.sign(room, "TO THE CALENDAR", [stationX.run, .45, trackZ + .22], 1.3, ink);
  // The calendar lookup's kiosk, behind the time check.
  kit.box(room, [kioskAt.x, .55, kioskAt.z], [.42, 1.1, .32], kit.material("#5a6b78"), true);
  kit.box(room, [kioskAt.x, 1.0, kioskAt.z + .17], [.34, .24, .02], kit.material("#9fd3f0"), true);
  kit.sign(room, "CALENDAR LOOKUP", [kioskAt.x, 1.28, kioskAt.z + .18], .8, ink);
  // The papers tray's table, beside the papers gate.
  kit.box(room, [trayAt.x, .4, trayAt.z], [.7, .08, .45], kit.material("#b48a62"), true);
  for (const dx of [-.3, .3]) for (const dz of [-.18, .18]) kit.box(room, [trayAt.x + dx, .2, trayAt.z + dz], [.05, .4, .05], dark, true);
  kit.box(room, [trayAt.x, .47, trayAt.z], [.42, .05, .3], kit.material("#7d8a96"), true);
  // Signs hang on the front of their tables, below the top, so they never hide the slips or papers from the camera.
  kit.sign(room, "HELD · PAPERS DUE", [trayAt.x, .26, trayAt.z + .24], .85, ink);
  // Sara's desk, behind the arch that leads to it.
  kit.box(room, [saraDesk.x, .72, saraDesk.z], [1.2, .06, .62], kit.material("#b48a62"), true);
  for (const dx of [-.55, .55]) for (const dz of [-.26, .26]) kit.box(room, [saraDesk.x + dx, .36, saraDesk.z + dz], [.05, .72, .05], dark, true);
  kit.sign(room, "SARA · FRONT DESK", [saraDesk.x, .55, saraDesk.z + .32], .95, ink);

  // ---- The arches: solid, pale or only a floor mark ----
  const gates = stationIds.map((id) => {
    const x = stationX[id];
    const solid = new THREE.MeshStandardMaterial({ color: stationColor[id], roughness: .6 });
    const pale = new THREE.MeshStandardMaterial({ color: stationColor[id], transparent: true, opacity: .28, depthWrite: false });
    const arch = new THREE.Group();
    for (const dz of [-.46, .46]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.09, 1.45, .09), solid); post.position.set(0, 1.03, dz); arch.add(post); }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(.12, .16, 1.04), solid);
    bar.position.set(0, 1.78, 0);
    arch.add(bar);
    arch.position.set(x, 0, trackZ);
    scene.add(arch);
    const mark = new THREE.Mesh(new THREE.BoxGeometry(.14, .02, 1.0), new THREE.MeshBasicMaterial({ color: stationColor[id] }));
    mark.position.set(x, .37, trackZ);
    scene.add(mark);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10), new THREE.MeshStandardMaterial({ color: "#333", emissive: "#ff5a45", emissiveIntensity: 0 }));
    lamp.position.set(x, 1.98, trackZ);
    scene.add(lamp);
    kit.sign(room, stationName[id], [x, 2.18, trackZ + .02], 1.05, ink);
    return { id, arch, solid, pale, lamp, flashUntil: 0, color: "#5fe08a" };
  });

  // ---- The "?" over the unclear arch, the tray's slips, Sara's desk's papers ----
  const question = textPlane("?", .42, ["#c98a12", "#ffffff"]);
  question.position.set(stationX.unclear, 2.55, trackZ);
  question.visible = false;
  scene.add(question);
  const paperMaterial = kit.material("#f4efe2");
  const slips = Array.from({ length: 6 }, (_, index) => {
    const slip = new THREE.Mesh(new THREE.BoxGeometry(.3, .012, .22), paperMaterial);
    slip.position.set(trayAt.x + (index % 2) * .03 - .015, .51 + index * .014, trayAt.z + (index % 3) * .02 - .02);
    slip.rotation.y = (index % 3 - 1) * .12;
    slip.visible = false;
    scene.add(slip);
    return slip;
  });
  const summary = new THREE.Mesh(new THREE.BoxGeometry(.3, .01, .22), paperMaterial);
  summary.position.set(saraDesk.x - .25, .76, saraDesk.z + .05);
  // The waiver: a gold sheet big enough to read from the camera, standing a little proud of the desk.
  const waiver = new THREE.Mesh(new THREE.BoxGeometry(.34, .02, .26), new THREE.MeshStandardMaterial({ color: "#f2c14e", emissive: "#f2c14e", emissiveIntensity: .45 }));
  waiver.position.set(saraDesk.x + .22, .77, saraDesk.z + .1);
  // The whole chat: a long strip off the desk's end and onto the floor.
  const chat = new THREE.Group();
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.25, .008, .16), paperMaterial);
  strip.position.set(saraDesk.x, .765, saraDesk.z + .1);
  const fall = new THREE.Mesh(new THREE.BoxGeometry(.008, .72, .16), paperMaterial);
  fall.position.set(saraDesk.x + .63, .4, saraDesk.z + .1);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(.7, .008, .16), paperMaterial);
  floor.position.set(saraDesk.x + .98, .33, saraDesk.z + .1);
  chat.add(strip, fall, floor);
  for (const part of [summary, waiver, chat]) { part.visible = false; scene.add(part); }

  // ---- The room calendar on the back partition ----
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 520;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const calendar = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.9), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  calendar.position.copy(calendarAt);
  scene.add(calendar);

  // ---- The doors at the front, each with a lamp, and the parties that arrive ----
  const people = new THREE.Group();
  scene.add(people);
  const doorLamps = {} as Record<DoorId, THREE.Mesh>;
  const parties = {} as Record<DoorId, THREE.Group[]>;
  const coats = ["#b0603e", "#5f8f5b", "#4f7fa3", "#8a6a3a", "#a34f6a", "#6f8f86"];
  for (const [door, x] of Object.entries(doorX) as [DoorId, number][]) {
    for (const dx of [-.5, .5]) kit.box(room, [x + dx, .95, doorZ], [.12, 1.3, .14], dark, true);
    kit.box(room, [x, 1.66, doorZ], [1.14, .14, .16], dark, true);
    kit.box(room, [x, .95, doorZ - .03], [.88, 1.28, .04], kit.material(door === "Hall" ? "#3f6f9a" : door === "Annex" ? "#4f84ad" : "#7d8a6a"), true);
    kit.sign(room, door === "Rooms" ? "ROOMS 4–17" : door.toUpperCase(), [x, 1.88, doorZ + .02], .95, ink);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), new THREE.MeshStandardMaterial({ color: "#333", emissive: "#ff5a45", emissiveIntensity: 0 }));
    lamp.position.set(x, 2.12, doorZ + .05);
    scene.add(lamp);
    doorLamps[door] = lamp;
    parties[door] = [0, 1].map((party) => {
      const group = new THREE.Group();
      people.add(group);
      for (let member = 0; member < 3; member += 1) {
        const actor = makePerson(kit, group, [coats[(party * 3 + member + Math.round(x * 2)) % coats.length], member % 2 ? "#e0b48f" : "#8a5a3c", "#2a211c"], .9 + member * .04, 0);
        actor.person.position.set(x - .3 + member * .3 + party * .35, .31, doorZ + .7 + party * .55 + (member % 2) * .15);
        actor.person.rotation.y = Math.PI;
      }
      group.visible = false;
      return group;
    });
  }

  const tokenMaterial = new THREE.MeshStandardMaterial({ color: "#f2c14e", emissive: "#f2c14e", emissiveIntensity: .7 });
  const token = new THREE.Mesh(new THREE.BoxGeometry(.26, .16, .2), tokenMaterial);
  token.visible = false;
  scene.add(token);

  let state: PipelineScene | null = null;
  let drawn = "";
  let tokenId = -1;
  let path: THREE.Vector3[] = [];
  let stops: string[] = [];
  let leg = 0, along = 0, speed = 5, restUntil = 0, last = 0;
  let tint = { epoch: false, fixed: false, harm: false };

  function draw(pipeline: PipelineScene | null) {
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#eef4f8";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#1d3047"; g.font = "bold 46px Inter, Arial, sans-serif";
    g.fillText("ROOM CALENDAR", 30, 62);
    // Five entries, large enough to read at 1440×900; the latest is the one the booking just landed on.
    const entries = (pipeline?.calendar ?? []).slice(-5);
    const colors: Record<string, string> = { booked: "#2f8f6a", double: "#d8402b", "no-papers": "#d8402b", "no-keys": "#d8402b", held: "#c98a12", blocked: "#7d8a96", asked: "#c98a12", "with-sara": "#3f7fa8", off: "#7b4fa0" };
    const words: Record<string, string> = { booked: "BOOKED", double: "TWO PARTIES", "no-papers": "NO INSURANCE", "no-keys": "NO KEY HOLDER", held: "HELD", blocked: "STOPPED", asked: "ASKED", "with-sara": "WITH SARA", off: "WRONG HOUR" };
    entries.forEach((entry, index) => {
      const y = 84 + index * 86;
      const latest = index === entries.length - 1;
      g.fillStyle = latest ? "#fff4d6" : index % 2 ? "#e2ebf1" : "#f6f9fb"; g.fillRect(20, y, 1160, 80);
      g.fillStyle = "#1d3047"; g.font = `${latest ? "bold " : ""}40px Inter, Arial, sans-serif`;
      g.fillText(entry.label, 36, y + 54);
      g.fillStyle = colors[entry.state] ?? "#1d3047"; g.fillRect(760, y + 8, 410, 64);
      g.fillStyle = "#fff"; g.font = "bold 40px Inter, Arial, sans-serif";
      g.fillText(words[entry.state] ?? entry.state.toUpperCase(), 778, y + 54);
    });
    texture.needsUpdate = true;
  }

  function apply(pipeline: PipelineScene | null) {
    state = pipeline;
    const key = pipeline ? JSON.stringify(pipeline.calendar.slice(-5)) : "none";
    if (key !== drawn) { drawn = key; draw(pipeline); }
    for (const gate of gates) {
      const fitted = pipeline?.fitted[gate.id] ?? "enforced";
      gate.arch.visible = fitted !== "none";
      gate.arch.children.forEach((part) => { (part as THREE.Mesh).material = fitted === "soft" ? gate.pale : gate.solid; });
    }
    for (const door of Object.keys(doorX) as DoorId[]) {
      const status = pipeline?.doors[door];
      parties[door].forEach((group, index) => { group.visible = index < (status?.parties ?? 0); });
      const material = doorLamps[door].material as THREE.MeshStandardMaterial;
      material.emissive.set(status?.alarm === "double" ? "#ff3b24" : "#ffb020");
      material.emissiveIntensity = status?.alarm ? 2 : 0;
    }
    question.visible = !!pipeline?.asking;
    slips.forEach((slip, index) => { slip.visible = index < Math.min(slips.length, pipeline?.held ?? 0); });
    summary.visible = pipeline?.sara === "summary";
    waiver.visible = pipeline?.sara === "waiver";
    chat.visible = pipeline?.sara === "chat";
    if (pipeline?.token && pipeline.token.id !== tokenId) {
      tokenId = pipeline.token.id;
      stops = [...pipeline.token.path];
      path = stops.map((stop) => new THREE.Vector3(stationX[stop] ?? stationX.run, .6, trackZ));
      if (stops.at(-1) === "run") path.push(calendarAt.clone().add(new THREE.Vector3(0, 0, .2)));
      if (stops.at(-1) === "exceptions") path.push(new THREE.Vector3(saraDesk.x, .85, saraDesk.z));
      leg = 0; along = 0; restUntil = 0;
      speed = Math.max(4, path.slice(1).reduce((sum, point, index) => sum + point.distanceTo(path[index]), 0) / .75);
      token.position.copy(path[0]);
      token.visible = true;
      tint = { epoch: !!pipeline.token.epoch, fixed: !!pipeline.token.fixed, harm: !!pipeline.token.harm };
      paint(tint.epoch ? "#9b6fd0" : tint.harm ? "#ff5a45" : "#f2c14e");
      // The station that caught it: red at the clash check, amber when the move was wrong, green otherwise.
      const end = [...stops].reverse().find((stop) => gates.some(({ id }) => id === stop));
      const caught = end && stops.at(-1) !== "run" ? gates.find(({ id }) => id === end) : null;
      if (caught) { caught.flashUntil = performance.now() + 2200; caught.color = caught.id === "calendar" ? "#ff3b24" : tint.harm ? "#ffb020" : "#5fe08a"; }
    }
    if (!pipeline?.token) { token.visible = false; tokenId = -1; }
  }
  function paint(color: string) { tokenMaterial.color.set(color); tokenMaterial.emissive.set(color); }

  const crew = bookingPeople(residents);
  apply(null);

  // The floor is the subject in every state: the camera comes in on the station a page is on, on where the latest
  // booking went (its arch, Sara's desk or the calendar), on the doors on the day, and on the middle of the track otherwise.
  const focusPoint = new THREE.Vector3();
  const trackCentre = new THREE.Vector3((stationX.request + stationX.run) / 2, .8, trackZ - .2);
  return {
    focus: () => {
      const station = state?.focusStation;
      if (station && stationX[station] !== undefined) return focusPoint.set(station === "exceptions" ? (stationX[station] + saraDesk.x) / 2 : stationX[station], .8, station === "exceptions" ? (trackZ + saraDesk.z) / 2 : trackZ);
      // On the day the camera stands back to hold the arches and the doors together (see zoom), leaning to a door in trouble.
      if (state?.day) {
        const alarm = (Object.keys(doorX) as DoorId[]).find((door) => state?.doors[door]?.alarm);
        return focusPoint.set(alarm ? (doorX[alarm] + trackCentre.x) / 2 : trackCentre.x + .6, .8, (trackZ + doorZ) / 2 - .2);
      }
      const end = state?.token?.path.at(-1);
      if (end === "run") return focusPoint.set(calendarAt.x, .9, -1.2);
      if (end === "exceptions") return focusPoint.set(saraDesk.x, .8, (trackZ + saraDesk.z) / 2);
      if (end && stationX[end] !== undefined) return focusPoint.set(stationX[end], .8, trackZ);
      return trackCentre;
    },
    get zoom() { return state?.day ? 1.15 : 1.5; },
    drivesResidents: residents.length > 0,
    set: (pipeline: PipelineScene | null) => { apply(pipeline); crew.set(pipeline); },
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      crew.update(time);
      const now = performance.now();
      if (token.visible && path.length) {
        if (leg < path.length - 1) {
          const from = path[leg], to = path[leg + 1];
          const length = Math.max(.01, from.distanceTo(to));
          along += delta * speed / length;
          const t = Math.min(1, along);
          if (along >= 1) {
            leg += 1; along = 0;
            // Converted at the time check: purple to gold from here on.
            if (tint.epoch && tint.fixed && stops[leg] === "times") paint("#f2c14e");
            if (leg >= path.length - 1) restUntil = now + 1600;
          }
          token.position.lerpVectors(from, to, t);
          token.position.y += Math.sin(t * Math.PI) * .25;
        } else if (!restUntil) restUntil = now + 1600;
        else if (now > restUntil) token.visible = false;
      }
      for (const gate of gates) {
        const material = gate.lamp.material as THREE.MeshStandardMaterial;
        const on = now < gate.flashUntil;
        const focused = state?.focusStation === gate.id;
        material.emissive.set(on ? gate.color : "#8fd0ff");
        material.emissiveIntensity = on ? 2 + Math.sin(time * 14) : focused ? 1.4 : 0;
      }
      question.position.y = 2.55 + Math.sin(time * 3) * .05;
      for (const door of Object.keys(doorX) as DoorId[]) {
        if (!state?.doors[door]?.alarm) continue;
        (doorLamps[door].material as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 + Math.sin(time * 9) * .8;
      }
    },
  };
}

// ---- Malik and Sara at work ---------------------------------------------------------------------------------------------

const v = (x: number, z: number) => new THREE.Vector2(x, z);
type Beat = { at: THREE.Vector2; face: THREE.Vector2; via?: readonly THREE.Vector2[]; doing: Activity | "pickup"; seconds: number };
// Malik's places: the main desk's screens, the request point, the kiosk, the tray, the arches (from behind the track).
const malikDesk: Beat = { at: v(-3.7, -.45), face: v(-3.7, -1.3), doing: "type", seconds: 3 };
const requestPoint: Beat = { at: v(-1.4, .4), face: v(-1.4, 1.05), doing: "work", seconds: 3 };
const atArch = (x: number, doing: Activity = "talk", seconds = 3.5): Beat => ({ at: v(x, .3), face: v(x, 1.05), doing, seconds });
// Sara's: her desk, the calendar, the doors (crossing the track between the arches, and the low tables by their gap).
const saraAtDesk: Beat = { at: v(saraDesk.x, -1.0), face: v(saraDesk.x, saraDesk.z), doing: "type", seconds: 3.5 };
const saraAtCalendar: Beat = { at: v(3.15, -3.25), face: v(3.15, -3.86), via: [v(3.85, -1.2)], doing: "browse", seconds: 3.5 };
const toDoors = [v(3.85, .2), v(4.05, 1.9), v(4.05, 3.1)];
const saraAtDoor = (door: DoorId, seconds = 4): Beat => ({ at: v(doorX[door], 3.6), face: v(doorX[door], doorZ), via: toDoors, doing: "talk", seconds });
const malikAtDoor = (door: DoorId): Beat => ({ at: v(doorX[door] - .55, 3.5), face: v(doorX[door], doorZ), via: [v(-.65, .3), v(-.65, 1.9), v(.4, 3.1)], doing: "talk", seconds: 4 });

/** What the one who acts on it does about a move by hand: Malik for what stops on the track, Sara for what reaches her
 *  desk or the calendar (and the doors, when a booking runs into trouble). */
function beatsFor(actor: NonNullable<PipelineScene["actor"]>, scene: PipelineScene): { who: 0 | 1; beats: Beat[] } {
  switch (actor.route) {
    case "hold": return { who: 0, beats: [{ at: v(trayAt.x, -.3), face: v(trayAt.x, trayAt.z), doing: "pickup", seconds: 1.6 }, { at: v(trayAt.x, -.3), face: v(trayAt.x, trayAt.z), doing: "work", seconds: 2.5 }] };
    case "block": return { who: 0, beats: [atArch(stationX.calendar)] };
    case "fix": return { who: 0, beats: [{ at: v(kioskAt.x, -.3), face: v(kioskAt.x, kioskAt.z), doing: "type", seconds: 3.5 }] };
    case "ask": return { who: 0, beats: [atArch(stationX.unclear, "talk", 4)] };
    case "staff": return { who: 1, beats: [{ ...saraAtDesk, doing: "pickup", seconds: 1.6 }, { ...saraAtDesk, doing: "work", seconds: 3 }] };
    case "log": return { who: 1, beats: [{ ...saraAtDesk, doing: "browse", seconds: 6 }] };
    case "split": return { who: 1, beats: [{ ...saraAtDesk, doing: "pickup", seconds: 1.6 }, saraAtCalendar] };
    default: {
      const alarm = (Object.keys(doorX) as DoorId[]).find((door) => scene.doors[door]?.alarm);
      if (actor.stake && alarm) return { who: 1, beats: [saraAtDoor(alarm)] };
      return { who: 1, beats: [{ ...saraAtCalendar, doing: actor.harm ? "talk" : "browse" }] };
    }
  }
}
/** Where each station's keeper stands while its page is open in stage 2. */
const keeperOf = (station: string): { who: 0 | 1; beat: Beat } => station === "exceptions" ? { who: 1, beat: { ...saraAtDesk, seconds: 99 } }
  : { who: 0, beat: { ...atArch(stationX[station] ?? 0, "work", 99) } };

function bookingPeople(residents: readonly RoomResident[]) {
  const [malik, sara] = residents;
  const stopOf = (beat: Beat): Stop => ({ at: beat.at, face: beat.face, via: beat.via, activity: beat.doing === "pickup" ? "stand" : beat.doing, seconds: [beat.seconds, beat.seconds] });
  // Their working rounds: Malik between his screens, the request point and the tray; Sara between her desk and the calendar.
  const malikRound: Stop[] = [
    { ...stopOf(malikDesk), seconds: [7, 11] },
    { ...stopOf(requestPoint), seconds: [5, 8] },
    { at: v(trayAt.x, -.3), face: v(trayAt.x, trayAt.z), activity: "browse", seconds: [4, 6] },
  ];
  const saraRound: Stop[] = [
    { ...stopOf(saraAtDesk), seconds: [8, 12] },
    { ...stopOf(saraAtCalendar), seconds: [5, 7] },
    { at: v(5.3, -.2), face: v(4.4, 1.05), activity: "work", seconds: [4, 6] },
  ];
  const routines = [malik ? new Routine(malik, malikRound, 0, 17) : null, sara ? new Routine(sara, saraRound, 0, 41) : null];
  let clock = 0, last = 0;
  let scene: PipelineScene | null = null;
  let actorId = -1;
  let play: { who: 0 | 1; beats: Beat[]; index: number; until: number | null } | null = null;

  function set(next: PipelineScene | null) {
    scene = next;
    const actor = next?.actor ?? null;
    if (actor && next && actor.id !== actorId) {
      actorId = actor.id;
      const { who, beats } = beatsFor(actor, next);
      if (play && play.who !== who) routines[play.who]?.release(clock);
      play = { who, beats, index: 0, until: null };
    }
    if (!actor) actorId = -1;
  }
  function update(time: number) {
    const delta = Math.min(.1, last ? time - last : 0);
    last = time;
    clock += delta;
    const keeper = scene?.focusStation ? keeperOf(scene.focusStation) : null;
    const alarm = scene?.day ? (Object.keys(doorX) as DoorId[]).find((door) => scene?.doors[door]?.alarm) : undefined;
    routines.forEach((routine, index) => {
      if (!routine) return;
      const mine = play && play.who === index ? play : null;
      if (mine) {
        const beat = mine.beats[mine.index];
        routine.send(stopOf(beat));
        if (routine.settled && mine.until === null) mine.until = clock + beat.seconds;
        if (mine.until !== null && clock > mine.until) {
          mine.index += 1;
          mine.until = null;
          if (mine.index >= mine.beats.length) { play = null; routine.release(clock); }
        }
        const doing = beat.doing === "pickup" ? (actor: RoomResident) => { actor.walk(0, 0); actor.act("PickUp_Table"); } : undefined;
        routine.update(delta, time, clock, routine.settled ? doing : undefined);
        return;
      }
      if (keeper && keeper.who === index) { routine.send(stopOf(keeper.beat)); routine.update(delta, time, clock); return; }
      // On the day: a door in trouble brings both of them; otherwise Sara watches the doors and Malik keeps his round.
      if (scene?.day && (alarm || index === 1)) {
        routine.send(stopOf(alarm ? (index === 1 ? saraAtDoor(alarm, 99) : malikAtDoor(alarm)) : { ...saraAtDoor("Annex", 99), at: v(4.05, 3.3), doing: "browse" }));
        routine.update(delta, time, clock);
        return;
      }
      routine.release(clock);
      routine.update(delta, time, clock);
    });
  }
  return { set, update };
}
