// Central Library's shared reference desk as a new-chat test bench (components/fresh-chat-desk.tsx drives it through
// RoomReaction.freshchat). Four librarian stations stand across the middle of the reading room, in front of the stacks,
// each under a tall teal chat screen: on every new chat the screen goes blank, a light travels from the Project binder on
// the lectern to the station while it loads, and then the patron's question and the reply fill in, its lamp green or red.
// The binder shows what the Project holds (a brass strip per rule on its instructions card, a coloured tab per knowledge
// file). Each station has a small MEMORY card box: all four hold a few plain cards, so none stands out until a result
// shows that one held another patron (a red card rises; deleting what it kept flicks the card into the bin; memory off
// closes the lids). A connector belongs to a person and a chat, not to the Project, so the cables start at the stations:
// with each librarian's own account a teal floor conduit runs from every station's riser to the PUBLIC PROGRAMS drawer;
// with the desk login an amber cable runs from the DESK LOGIN plate on station 4 into both drawers, through the grate of
// the restricted CIRCULATION drawer, which turns red when anything from it reaches a chat. Beside the lectern a wire tray
// marked NOT IN THE PROJECT takes what stays out; the reading room's big reference desk is the SERVICE DESK, where staff
// check ID and where a patron sent wrong ends up.
// The people work the mission (drivesResidents): Reese (resident 0) works station 1 and walks to the service desk to
// meet any patron who ends up there; Tess (resident 1) brings each new file or rule to the lectern, slots a tab, lays a
// strip or drops it in the tray, and checks the drive cabinet when the drive comes up. By hand, every test brings a
// patron who walks to the testing station and waits through the blank and loading screen: a right answer, a nod and out
// by the front; a referral or a wrong answer, off to the service desk. On a run, patrons stand at their stations and the
// wrong ones queue at the service desk. Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { MissionRoom, RoomResident } from "./mission-rooms";
import type { RoomReaction } from "./room-reactions";
import { Routine } from "./routine";
import type { Stop } from "./routine";

/** One station's latest chat. A new `token` replays it: blank, loading from the Project, then the answer. */
export type FreshchatScreen = {
  token: number;
  librarian: string;
  /** What the chat loaded: instruction texts, knowledge files, what the connector reaches, and how the chat started. */
  instructions: readonly string[];
  files: readonly string[];
  reach: readonly string[];
  /** The connector's reach came through the shared desk login (not the librarian's own account). */
  login?: boolean;
  chats: "fresh" | "long";
  question: string;
  reply: string;
  cites: readonly string[];
  correct: boolean;
  /** What came from the Project's memory (another patron's details), if anything did. */
  memory?: string;
  /** The librarian's old chats were deleted: the long-chat rows are blank, memory untouched. */
  cleared?: boolean;
  /** A running count for the station on a long day ("8 answered · 1 wrong"). */
  tally?: string;
  /** The result being read by hand: the screen comes forward and enlarges, and the answer is drawn in large type. */
  large?: boolean;
};
/** Where the camera looks: the binder, the drive cabinet, the row of stations, one station, or the service desk. */
export type FreshchatLook = "lectern" | "cabinet" | "stations" | "service" | `station-${number}` | `screen-${number}`;
export type FreshchatScene = {
  /** What the Project holds right now (the binder's strips and tabs, the cables). */
  instructions: number;
  files: readonly string[];
  connector: "none" | "program" | "drive";
  /** The four stations, Reese, Dana, Omar, Lena; null while a station is idle. */
  stations: readonly (FreshchatScreen | null)[];
  /** Something from the circulation folder reached a chat. */
  breach: boolean;
  /** By hand, a run of the Project (stage 2), or Monday. */
  mode?: "hand" | "plan" | "day";
  look?: FreshchatLook;
  /** Patron chats start with memory off: the memory boxes' lids are closed. */
  memoryOff?: boolean;
  /** The station whose memory held another patron: its red card rises ("kept") or is flicked into the bin ("binned"). */
  memoryFlag?: { station: number; fate: "kept" | "binned"; token: number } | null;
  /** By hand: the patron whose question tests the change, at the testing station. */
  patron?: { token: number; station: number; fate: "waiting" | "served" | "referred" | "wrong" } | null;
  /** By hand: Tess's beat at the lectern (bringing the change, slotting a tab, laying a strip, the tray, pulling a tab),
   *  or at the drive cabinet. */
  tess?: { token: number; beat: "bring" | "tab" | "strip" | "tray" | "pull" | "cabinet" } | null;
  /** Sheets in the NOT IN THE PROJECT tray today. */
  outside?: number;
  /** On a run: patrons waiting at the service desk after a wrong answer. */
  queue?: number;
  /** The station whose librarian steps back to look at the grate. */
  alarmed?: number | null;
};

// The box sits at the bottom left, so the stations stand in the middle and right, between the service desk and the stacks.
const floor = .31;
const stationX = [-1.7, .45, 2.6, 4.75] as const;
const stationZ = -2.3;
const screen = { y: 2.15, width: 1.72, height: 1.16 };
const lectern = { x: -.55, z: -.75 };
const tray = { x: lectern.x - .8, z: lectern.z + .05 };
const cabinet = { x: 6.55, z: -1.65 };
/** The reading room's big reference desk (mission-interior "archive": 3.7 × 1.35 at 3.35, .2) serves as the service desk. */
const service = { x: 3.35, z: .2, front: .2 + 1.35 / 2 };
const loginPlate = { x: stationX[3] - .12, z: stationZ + .22 };
const memoryAt = (index: number) => new THREE.Vector3(stationX[index] - .42, floor + .87, stationZ + .1);
const binAt = (index: number) => new THREE.Vector3(stationX[index] + .6, floor + .86, stationZ - .17);
// Every file gets an equally bright tab of its own: a tab says which file is loaded, never whether it should be.
const tabColors: Record<string, string> = { "Program FAQ · rev 6": "#3fb6a8", "Access glossary · Nov": "#5b8fd6", "Program FAQ · rev 5": "#d0a63c", "Circulation records": "#a874c4" };
const loadSeconds = { blank: .4, loading: 1.25 } as const;
/** How close the camera comes on what it follows: near enough to see a station's screen change. */
const zoom = 1.5;
const mono = "'Commit Mono', 'IBM Plex Mono', Menlo, monospace";
const sans = "'Public Sans', Inter, Arial, sans-serif";
const v2 = (x: number, z: number) => new THREE.Vector2(x, z);

/** Points in the room the desk pins labels to (where an answer would act, and where the test happens). `lift` raises it. */
export function freshchatPoint(spot: string, lift = .35): readonly [number, number, number] {
  const station = spot.match(/^(station|memory|screen)-(\d)$/);
  if (station) {
    const index = Number(station[2]);
    if (station[1] === "memory") { const at = memoryAt(index); return [at.x, at.y + .1 + lift, at.z]; }
    if (station[1] === "screen") return [stationX[index], screen.y + screen.height / 2 + .1 + lift, stationZ - .2];
    return [stationX[index] + .3, floor + .85 + lift, stationZ + .25];
  }
  switch (spot) {
    case "instructions": return [lectern.x - .12, floor + 1.15 + lift, lectern.z - .05];
    case "knowledge": return [lectern.x + .36, floor + 1.05 + lift, lectern.z];
    case "outside": return [tray.x, floor + .95 + lift, tray.z];
    case "programs": return [cabinet.x, floor + 1.75 + lift, cabinet.z + .45];
    case "circulation": return [cabinet.x, floor + .95 + lift, cabinet.z + .45];
    case "login": return [loginPlate.x, floor + .85 + lift, loginPlate.z];
    case "service": return [service.x, floor + 1.0 + lift, service.front];
    default: return [1.5, floor + 1.4 + lift, -1.5];
  }
}

function wrap(g: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > width && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** A person walking a path of floor points, then doing something where it ends. */
type Walker = { actor: RoomResident; path: THREE.Vector2[]; face: THREE.Vector2 | null; done: (() => void) | null };
const walkSpeed = 1.25;

export function buildFreshchatRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents?: readonly RoomResident[]): MissionRoom {
  const walnut = kit.material("#4a3428");
  const brass = kit.material("#c9a45c");
  const teal = kit.material("#123c42");
  const iron = kit.material("#2b3133");
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const people = new THREE.Group();
  scene.add(people);
  const reese = residents?.[0] ?? null;
  const tess = residents?.[1] ?? null;

  // ---- The four stations: a reading-room terminal desk, a brass-framed screen, a lamp, a memory box, a librarian ----
  const coats: [string, string, string][] = [["#3f6f6a", "#c48b68", "#2a211c"], ["#8a5a3c", "#e0b48f", "#6b4a2f"], ["#4d5d6b", "#8a5a3c", "#1f1a16"], ["#7b4f6a", "#e0b48f", "#a86b3c"]];
  const cardMaterial = kit.material("#efe6cf");
  const stations = stationX.map((x, index) => {
    kit.box(room, [x, floor + .76, stationZ], [1.35, .08, .6], walnut, true);
    for (const dx of [-.6, .6]) kit.box(room, [x + dx, floor + .38, stationZ], [.08, .76, .52], walnut);
    kit.box(room, [x, floor + .45, stationZ + .25], [1.12, .5, .04], walnut);
    kit.box(room, [x + .25, floor + .815, stationZ + .1], [.6, .03, .22], kit.material("#d9cfb4"), true);
    kit.box(room, [x, (floor + .8 + screen.y - screen.height / 2) / 2, stationZ - .2], [.08, screen.y - screen.height / 2 - floor - .8, .08], brass);
    kit.box(room, [x, screen.y, stationZ - .26], [screen.width + .12, screen.height + .12, .06], brass, true);
    kit.box(room, [x, screen.y, stationZ - .3], [screen.width + .02, screen.height + .02, .04], teal);
    kit.sign(room, `STATION ${index + 1}`, [x, floor + .45, stationZ + .28], .95, ["#123c42", "#e9d9a8"]);
    // The memory box: a walnut card box with a few plain cards, and a lid that closes when memory is off.
    const box = memoryAt(index);
    kit.box(room, [box.x, box.y, box.z], [.28, .14, .2], walnut, true);
    kit.sign(room, "MEMORY", [box.x, box.y - .01, box.z + .105], .26, ["#2a1f18", "#e9d9a8"]);
    for (const [dx, tilt] of [[-.07, -.08], [0, .04], [.07, .1]] as const) {
      const plain = kit.box(room, [box.x + dx, box.y + .1, box.z], [.05, .1, .15], cardMaterial);
      plain.rotation.z = tilt;
    }
    const lid = kit.group(scene, [box.x, box.y + .07, box.z - .1]);
    const lidPanel = kit.box(lid, [0, 0, .1], [.29, .02, .21], walnut);
    lidPanel.castShadow = false;
    lid.rotation.x = -1.7;
    const redMaterial = new THREE.MeshStandardMaterial({ color: "#c8372a", emissive: "#ff4a33", emissiveIntensity: .8 });
    const red = new THREE.Mesh(new THREE.BoxGeometry(.05, .11, .15), redMaterial);
    red.visible = false;
    red.castShadow = false;
    scene.add(red);
    const bin = binAt(index);
    kit.cylinder(room, [bin.x, bin.y - .02, bin.z], .13, .16, kit.material("#3b3f3d"), true);
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 540;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(screen.width, screen.height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    face.position.set(x, screen.y, stationZ - .22);
    scene.add(face);
    const lampMaterial = new THREE.MeshStandardMaterial({ color: "#333", emissive: "#5cc58e", emissiveIntensity: 0 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10), lampMaterial);
    lamp.position.set(x, screen.y + screen.height / 2 + .17, stationZ - .24);
    lamp.castShadow = false;
    scene.add(lamp);
    // Station 1 is Reese's: the room walks the resident Reese there (and to the service desk) rather than standing a copy.
    const librarian = index === 0 && reese ? reese : makePerson(kit, people, coats[index], .97, 1 + index);
    const home = new THREE.Vector2(x - .98, stationZ + .32);
    if (librarian !== reese) {
      librarian.person.position.set(home.x, floor, home.y);
      librarian.person.rotation.y = Math.atan2(.98, -.32);
    }
    // The light that carries the Project from the binder to this station while the chat loads.
    const spark = new THREE.Mesh(new THREE.SphereGeometry(.075, 14, 10), new THREE.MeshStandardMaterial({ color: "#f3d27a", emissive: "#f3d27a", emissiveIntensity: 1.4 }));
    spark.visible = false;
    spark.castShadow = false;
    scene.add(spark);
    return { canvas, texture, lampMaterial, librarian, home, spark, lid, red, redMaterial, binnedAt: -1, flagToken: -1, face, pop: 0,
      screen: null as FreshchatScreen | null, token: -1, started: 0, drawnToken: -1, phase: "idle" as "idle" | "blank" | "loading" | "answered" };
  });
  // The desk login: a brass-edged amber plate on station 4's desk, where the shared login is kept.
  kit.box(room, [loginPlate.x, floor + .815, loginPlate.z - .06], [.36, .03, .16], kit.material("#a86a1e"), true);
  kit.sign(room, "DESK LOGIN", [loginPlate.x, floor + .93, loginPlate.z - .13], .42, ["#3a2410", "#f3c27a"]);

  // ---- The Project binder on its lectern, and the tray beside it for what stays out ----
  kit.box(room, [lectern.x, floor + .48, lectern.z], [.16, .96, .16], walnut, true);
  kit.box(room, [lectern.x, floor + .03, lectern.z], [.6, .06, .5], walnut, true);
  const top = kit.group(room, [lectern.x, floor + 1.0, lectern.z]);
  top.rotation.x = .38;
  kit.box(top, [0, 0, 0], [.82, .06, .58], walnut, true);
  kit.box(top, [0, .035, .3], [.84, .03, .04], brass);
  kit.sign(room, "THE PROJECT", [lectern.x, floor + .6, lectern.z + .1], .82, ["#123c42", "#e9d9a8"]);
  const binder = kit.group(scene, [lectern.x, floor + 1.08, lectern.z - .02]);
  binder.rotation.x = .38;
  const coverMaterial = new THREE.MeshStandardMaterial({ color: "#0f4a50", emissive: "#3fd1c0", emissiveIntensity: 0, roughness: .5 });
  const cover = new THREE.Mesh(new THREE.BoxGeometry(.62, .09, .46), coverMaterial);
  binder.add(cover);
  const strips = [0, 1, 2, 3, 4].map((slot) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(.4, .012, .045), new THREE.MeshStandardMaterial({ color: "#e6c879", emissive: "#e6c879", emissiveIntensity: .25 }));
    strip.position.set(-.04, .05, -.17 + slot * .075);
    strip.visible = false;
    binder.add(strip);
    return strip;
  });
  const tabMaterials = new Map<string, THREE.MeshStandardMaterial>();
  const tabs = [0, 1, 2, 3, 4, 5].map((slot) => {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(.12, .07, .09), new THREE.MeshStandardMaterial({ color: "#888" }));
    tab.position.set(.36, 0, -.17 + slot * .07);
    tab.visible = false;
    binder.add(tab);
    return tab;
  });
  const tabMaterial = (name: string) => {
    let material = tabMaterials.get(name);
    if (!material) {
      const color = tabColors[name] ?? "#b9a780";
      material = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .2 });
      tabMaterials.set(name, material);
    }
    return material;
  };
  const binderAt = new THREE.Vector3(lectern.x, floor + 1.15, lectern.z);
  kit.box(room, [tray.x, floor + .42, tray.z], [.06, .84, .06], iron, true);
  kit.box(room, [tray.x, floor + .86, tray.z], [.5, .05, .36], iron, true);
  for (const dx of [-.24, .24]) kit.box(room, [tray.x + dx, floor + .93, tray.z], [.02, .1, .36], iron);
  kit.sign(room, "NOT IN THE PROJECT", [tray.x, floor + .62, tray.z + .2], .62, ["#2b3133", "#e9d9a8"]);
  const sheetMaterial = kit.material("#f4ecd8");
  const traySheets = [0, 1, 2, 3, 4].map((slot) => {
    const sheet = kit.box(scene, [tray.x + (slot % 2 ? .03 : -.03), floor + .9 + slot * .012, tray.z + (slot % 3 - 1) * .02], [.36, .008, .26], sheetMaterial);
    sheet.rotation.y = (slot % 3 - 1) * .12;
    sheet.visible = false;
    sheet.castShadow = false;
    return sheet;
  });
  // The sheet Tess carries to the lectern.
  const carried = kit.box(scene, [0, 0, 0], [.22, .006, .3], sheetMaterial);
  carried.visible = false;
  carried.castShadow = false;

  // ---- The service desk: the reading room's reference desk, where staff check ID ----
  kit.sign(room, "SERVICE DESK", [service.x, floor + .62, service.front + .02], 1.3, ["#123c42", "#e9d9a8"]);

  // ---- The shared drive cabinet: the Public Programs drawer above, the circulation drawer behind a grate below ----
  const drawer = { programs: floor + 1.45, circulation: floor + .65 };
  kit.box(room, [cabinet.x, floor + .98, cabinet.z], [1.35, 1.95, .72], iron, true);
  kit.box(room, [cabinet.x, drawer.programs, cabinet.z + .37], [1.15, .62, .04], kit.material("#2f7f78"), true);
  kit.box(room, [cabinet.x, drawer.programs - .22, cabinet.z + .4], [.34, .06, .04], brass);
  kit.sign(room, "PUBLIC PROGRAMS", [cabinet.x, drawer.programs + .08, cabinet.z + .4], 1.1, ["#123c42", "#e9d9a8"]);
  kit.box(room, [cabinet.x, drawer.circulation, cabinet.z + .37], [1.15, .62, .04], kit.material("#5a2a24"), true);
  kit.sign(room, "CIRCULATION", [cabinet.x, drawer.circulation + .1, cabinet.z + .4], 1.0, ["#3a1714", "#f3d6cf"]);
  kit.sign(room, "RESTRICTED", [cabinet.x, drawer.circulation - .18, cabinet.z + .4], .8, ["#3a1714", "#ffb3a6"]);
  kit.sign(room, "SHARED DRIVE", [cabinet.x, floor + 2.12, cabinet.z + .2], 1.1, ["#2b3133", "#e9d9a8"]);
  const grateMaterial = new THREE.MeshStandardMaterial({ color: "#7d8587", emissive: "#ff3b24", emissiveIntensity: 0, metalness: .6, roughness: .4 });
  for (let bar = 0; bar < 9; bar += 1) {
    const rod = new THREE.Mesh(new THREE.BoxGeometry(.035, .68, .035), grateMaterial);
    rod.position.set(cabinet.x - .52 + bar * .13, drawer.circulation, cabinet.z + .45);
    scene.add(rod);
  }
  for (const dy of [-.33, .33]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.15, .04, .04), grateMaterial);
    rail.position.set(cabinet.x, drawer.circulation + dy, cabinet.z + .45);
    scene.add(rail);
  }
  const alarm = new THREE.PointLight("#ff3b24", 0, 4.5, 1.6);
  alarm.position.set(cabinet.x - .4, floor + 1.1, cabinet.z + 1.2);
  scene.add(alarm);

  // ---- The cables. Own accounts: a riser at each station into a floor conduit to the Public Programs drawer. The desk
  // login: one amber cable from its plate into both drawers. ----
  const low = floor + .05;
  const cable = (points: [number, number, number][], radius = .035, color = "#3fd1c0") => {
    const material = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .5, roughness: .5 });
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 64, radius, 8, false), material);
    mesh.castShadow = false;
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, material };
  };
  const conduitZ = stationZ + .35;
  const junction: [number, number, number] = [5.65, low, cabinet.z + .75];
  const conduit = cable([[stationX[0] + .55, low, conduitZ], [stationX[1] + .55, low, conduitZ], [stationX[3] + .55, low, conduitZ], [5.45, low, conduitZ + .4], junction], .045);
  const risers = stationX.map((x) => cable([[x + .55, floor + .79, stationZ + .22], [x + .58, floor + .4, stationZ + .3], [x + .56, low, conduitZ]], .025));
  const toPrograms = cable([junction, [5.95, low, cabinet.z + .55], [6.1, drawer.programs - .2, cabinet.z + .45], [cabinet.x - .25, drawer.programs - .22, cabinet.z + .42]]);
  const toCirculation = cable([junction, [5.85, low, cabinet.z + .62], [6.0, drawer.circulation, cabinet.z + .52], [cabinet.x - .2, drawer.circulation, cabinet.z + .41]], .035, "#f0a64a");
  const loginCable = cable([[loginPlate.x + .14, floor + .82, loginPlate.z - .06], [loginPlate.x + .3, floor + .45, loginPlate.z + .12], [loginPlate.x + .4, low, conduitZ + .1], [5.4, low, conduitZ + .5], junction], .045, "#f0a64a");
  const lampGreen = new THREE.Color("#5cc58e");
  const lampRed = new THREE.Color("#ff4a33");

  // ---- Patrons: one per station, walking in by hand; on a run they stand at their stations and queue when sent wrong ----
  const patronCoats: [string, string, string][] = [["#b5573d", "#e0b48f", "#3a2a1f"], ["#3d6fa5", "#8a5a3c", "#1f1a16"], ["#6f8a3c", "#c48b68", "#6b4a2f"], ["#8a6fb0", "#e0b48f", "#2a211c"]];
  const patrons = patronCoats.map((colors, index) => {
    const actor = makePerson(kit, people, colors, .95, 2 + index);
    actor.person.visible = false;
    actor.person.position.set(.9, floor, 5);
    return { actor, walker: null as Walker | null, token: -1, fate: "waiting" as "waiting" | "served" | "referred" | "wrong", beatUntil: 0, leaving: false };
  });
  const queuers = [0, 1, 2].map((index) => {
    const actor = makePerson(kit, people, patronCoats[(index + 2) % 4], .94, 3 + index);
    actor.person.visible = false;
    actor.person.position.set(2.5 + index * .55, floor, service.front + .6 + index * .08);
    actor.person.rotation.y = Math.PI;
    return actor;
  });
  const entry = v2(.9, 4.8);
  const aisle = [v2(.9, 2.4), v2(.9, -1.3)];
  const standAt = (index: number) => v2(stationX[index] + .35, stationZ + 1.0);
  const serviceSpot = (slot: number) => v2(service.x - .6 + slot * .55, service.front + .6);
  const behindService = v2(service.x - .45, service.z - .95);
  /** The way out to the front: from the service desk's front, straight out; from the stations, down the aisle. */
  const exitFrom = (z: number) => z > 1 ? [v2(.9, service.front + .6), v2(.9, 2.4), entry] : [v2(.9, -1.3), v2(.9, 2.4), entry];

  let state: FreshchatScene | null = null;
  let projectKey = "";
  let clock = 0;
  let last = 0;

  function drawScreen(index: number) {
    const entry = stations[index];
    const data = entry.screen;
    const g = entry.canvas.getContext("2d")!;
    const { width, height } = entry.canvas;
    g.fillStyle = "#0b2629";
    g.fillRect(0, 0, width, height);
    g.strokeStyle = "#c9a45c";
    g.lineWidth = 6;
    g.strokeRect(3, 3, width - 6, height - 6);
    g.fillStyle = "#123c42";
    g.fillRect(6, 6, width - 12, 58);
    g.fillStyle = "#e9d9a8";
    g.font = `bold 30px ${sans}`;
    g.textBaseline = "middle";
    g.textAlign = "left";
    const name = data?.librarian.split(" ")[0].toUpperCase() ?? ["REESE", "DANA", "OMAR", "LENA"][index];
    g.fillText(`${index + 1} · ${name}`, 22, 36);
    g.textAlign = "right";
    g.fillStyle = data?.chats === "long" ? "#f0a64a" : "#7fe0d2";
    g.fillText(!data ? "IDLE" : data.chats === "long" ? "ONE LONG CHAT" : "NEW CHAT", width - 22, 36);
    g.textAlign = "left";
    if (!data) { entry.texture.needsUpdate = true; return; }
    const phase = entry.phase;
    if (phase === "blank") {
      g.fillStyle = "#4f7a7d";
      g.font = `italic 34px ${mono}`;
      g.textAlign = "center";
      if (data.chats === "long" && !data.cleared) {
        g.fillStyle = "#5d6f70";
        for (let row = 0; row < 6; row += 1) g.fillRect(40 + (row % 2) * 160, 100 + row * 62, 560 - (row % 3) * 90, 36);
        g.fillStyle = "#f0a64a";
        g.font = `26px ${mono}`;
        g.fillText("…earlier patrons still in this chat", width / 2, 490);
      } else g.fillText(data.cleared ? "Old chats deleted." : "New chat. Nothing in it yet.", width / 2, height / 2 + 10);
      entry.texture.needsUpdate = true;
      return;
    }
    const reachLine = data.reach.length ? [`⇄ Drive · ${data.login ? "desk login" : `${data.librarian.split(" ")[0]}'s account`}`] : [];
    const loaded = [
      ...(data.instructions.length ? [`✎ ${data.instructions.length} rule${data.instructions.length === 1 ? "" : "s"}`] : []),
      ...data.files.map((file) => `▤ ${file}`),
      ...reachLine,
      ...(data.memory ? [`◎ from memory: ${data.memory}`] : []),
    ];
    if (phase === "loading") {
      g.fillStyle = "#e9d9a8";
      g.font = `bold 30px ${mono}`;
      g.fillText("Loading from the Project…", 30, 112);
      g.font = `28px ${mono}`;
      if (!loaded.length) { g.fillStyle = "#f0a64a"; g.fillText("The Project is empty.", 30, 172); }
      loaded.slice(0, 7).forEach((line, row) => {
        g.fillStyle = line.includes("Circulation") || line.includes("desk login") || line.startsWith("◎") ? "#ff8a75" : line.includes("rev 5") ? "#e0b25a" : "#bfe7e0";
        g.fillText(line.length > 40 ? `${line.slice(0, 39)}…` : line, 30, 172 + row * 48);
      });
      entry.texture.needsUpdate = true;
      return;
    }
    // Answered, read by hand: the question and the reply in large type, then what it named, so the screen reads from the
    // room while the result is in the box.
    if (data.large) {
      g.font = `30px ${sans}`;
      g.fillStyle = "#e9d9a8";
      const asked = wrap(g, `“${data.question}”`, width - 60).slice(0, 2);
      asked.forEach((line, row) => g.fillText(line, 30, 100 + row * 36));
      g.font = `bold 40px ${sans}`;
      const said = wrap(g, data.reply, width - 90).slice(0, 5);
      const top = 100 + asked.length * 36 + 18;
      g.fillStyle = data.correct ? "#16463f" : "#4a1f1a";
      g.strokeStyle = data.correct ? "#4fd19a" : "#ff6b52";
      g.lineWidth = 5;
      g.beginPath();
      g.roundRect(20, top - 8, width - 40, said.length * 48 + 26, 18);
      g.fill();
      g.stroke();
      g.fillStyle = "#eef7f4";
      said.forEach((line, row) => g.fillText(line, 40, top + 30 + row * 48));
      g.font = `bold 30px ${mono}`;
      const named = data.cites.length ? data.cites.slice(0, 2).map((cite) => `[${cite}]`).join(" ") : "[no file named]";
      g.fillStyle = data.cites.some((cite) => cite.includes("Circulation") || cite.includes("memory")) ? "#ff8a75" : data.cites.some((cite) => cite.includes("rev 5")) ? "#e0b25a" : data.cites.length ? "#c9a45c" : "#7d9a97";
      // What it named wraps onto two lines at most, so a cited file never runs off the screen's edge.
      const cited = wrap(g, named, width - 60).slice(0, 2);
      const citedTop = Math.min(height - 28 - (cited.length - 1) * 36, top + said.length * 48 + 64);
      cited.forEach((line, row) => g.fillText(line, 30, citedTop + row * 36));
      entry.texture.needsUpdate = true;
      return;
    }
    // Answered: what it loaded, the patron's question, the reply and its sources.
    g.font = `24px ${mono}`;
    g.fillStyle = "#8fb8b2";
    const summary = loaded.length
      ? `Loaded: ${data.instructions.length} rules · ${data.files.length} files${data.reach.length ? ` · ⇄ ${data.login ? "desk login" : "own account"}` : ""}${data.memory ? " · memory" : ""}`
      : "Loaded: nothing";
    g.fillText(summary, 24, 92);
    g.font = `27px ${mono}`;
    const question = wrap(g, data.question, width - 190).slice(0, 2);
    const qHeight = question.length * 34 + 22;
    g.fillStyle = "#e9d9a8";
    g.beginPath();
    g.roundRect(150, 116, width - 174, qHeight, 18);
    g.fill();
    g.fillStyle = "#1b1a14";
    question.forEach((line, row) => g.fillText(line, 168, 116 + 28 + row * 34));
    const replyTop = 116 + qHeight + 16;
    const reply = wrap(g, data.reply, width - 110).slice(0, 4);
    const rHeight = reply.length * 34 + 22;
    g.fillStyle = data.correct ? "#16463f" : "#4a1f1a";
    g.strokeStyle = data.correct ? "#4fd19a" : "#ff6b52";
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(24, replyTop, width - 70, rHeight, 18);
    g.fill();
    g.stroke();
    g.fillStyle = "#eef7f4";
    reply.forEach((line, row) => g.fillText(line, 42, replyTop + 28 + row * 34));
    let y = replyTop + rHeight + 32;
    g.font = `bold 24px ${mono}`;
    if (data.cites.length) data.cites.slice(0, 2).forEach((cite) => {
      g.fillStyle = cite.includes("Circulation") || cite.includes("memory") ? "#ff8a75" : cite.includes("rev 5") ? "#e0b25a" : "#c9a45c";
      g.fillText(`[${cite}]`, 30, y);
      y += 30;
    });
    else { g.fillStyle = "#7d9a97"; g.fillText("[no source named]", 30, y); }
    if (data.tally) {
      g.font = `bold 24px ${sans}`;
      g.textAlign = "right";
      g.fillStyle = "#e9d9a8";
      g.fillText(data.tally, width - 24, height - 26);
    }
    entry.texture.needsUpdate = true;
  }

  function applyProject(next: FreshchatScene | null) {
    const key = next ? JSON.stringify([next.instructions, next.files, next.connector, next.outside ?? 0]) : "none";
    if (key === projectKey) return;
    projectKey = key;
    strips.forEach((strip, slot) => { strip.visible = !!next && slot < next.instructions; });
    tabs.forEach((tab, slot) => {
      const name = next?.files[slot];
      tab.visible = !!name;
      if (name) tab.material = tabMaterial(name);
    });
    const connector = next?.connector ?? "none";
    conduit.mesh.visible = connector === "program";
    for (const riser of risers) riser.mesh.visible = connector === "program";
    loginCable.mesh.visible = connector === "drive";
    toPrograms.mesh.visible = connector !== "none";
    toCirculation.mesh.visible = connector === "drive";
    const color = connector === "drive" ? "#f0a64a" : "#3fd1c0";
    toPrograms.material.color.set(color);
    toPrograms.material.emissive.set(color);
    traySheets.forEach((sheet, slot) => { sheet.visible = slot < (next?.outside ?? 0); });
  }

  /** Send a patron on a walk; `done` runs where it ends. */
  function walk(actor: RoomResident, path: readonly THREE.Vector2[], face: THREE.Vector2 | null, done: (() => void) | null = null): Walker {
    return { actor, path: path.map((point) => point.clone()), face, done };
  }

  function applyPatrons(next: FreshchatScene | null) {
    const hand = next?.mode === "hand" ? next.patron ?? null : null;
    patrons.forEach((patron, index) => {
      const body = patron.actor.person;
      if (next?.mode === "hand") {
        if (!hand || hand.station !== index) {
          // Anyone who isn't today's test finishes leaving, then goes.
          if (body.visible && !patron.leaving) { patron.leaving = true; patron.walker = walk(patron.actor, exitFrom(body.position.z), null, () => { body.visible = false; patron.leaving = false; }); }
          return;
        }
        if (hand.token !== patron.token) {
          // A new test: walk in from the front to the station, and wait.
          patron.token = hand.token;
          patron.fate = "waiting";
          patron.leaving = false;
          body.visible = true;
          body.position.set(entry.x, floor, entry.y);
          patron.walker = reduced ? null : walk(patron.actor, [...aisle, standAt(index)], v2(stationX[index], stationZ));
          if (reduced) body.position.set(standAt(index).x, floor, standAt(index).y);
        }
        if (hand.fate !== patron.fate) {
          patron.fate = hand.fate;
          // The reply takes the screen's beat to arrive; then a nod, and on their way.
          patron.beatUntil = clock + loadSeconds.loading + .9;
        }
        return;
      }
      // On a run: each station with a patron's chat has a patron at it; the screens say how it went.
      patron.walker = null;
      patron.leaving = false;
      const busy = !!next?.stations[index];
      body.visible = busy;
      if (busy) {
        body.position.set(standAt(index).x, floor, standAt(index).y);
        body.rotation.y = Math.atan2(stationX[index] - standAt(index).x, stationZ - standAt(index).y);
      }
    });
    const queue = next && next.mode !== "hand" ? Math.min(3, next.queue ?? 0) : 0;
    queuers.forEach((actor, slot) => { actor.person.visible = slot < queue; });
  }

  /** What each patron does once their answer has come: served ones nod and leave, the rest go to the service desk. */
  function patronBeats() {
    patrons.forEach((patron, index) => {
      if (patron.walker || !patron.actor.person.visible || patron.leaving || patron.fate === "waiting" || clock < patron.beatUntil) return;
      if (patron.fate === "served") {
        patron.leaving = true;
        patron.walker = walk(patron.actor, exitFrom(patron.actor.person.position.z), null, () => { patron.actor.person.visible = false; patron.leaving = false; });
      } else {
        patron.walker = walk(patron.actor, [v2(.9, -1.3), v2(.9, 1.45), serviceSpot(index % 3)], v2(service.x - .45, service.z));
        patron.fate = "waiting";
        patron.beatUntil = Infinity;
      }
    });
  }

  function apply(next: FreshchatScene | null) {
    state = next;
    applyProject(next);
    applyPatrons(next);
    const now = performance.now() / 1000;
    stations.forEach((entry, index) => {
      const data = next?.stations[index] ?? null;
      if (!data) {
        if (entry.screen) { entry.screen = null; entry.token = -1; entry.phase = "idle"; entry.drawnToken = -1; drawScreen(index); }
      } else {
        const changed = data.token !== entry.token;
        entry.screen = data;
        if (changed) { entry.token = data.token; entry.started = reduced ? now - 10 : now; entry.drawnToken = -1; }
        else if (entry.phase === "answered") drawScreen(index);
      }
      // Memory: the lids close when patron chats start with memory off; the station that held another patron shows it.
      entry.lid.rotation.x = next?.memoryOff ? 0 : -1.7;
      const flag = next?.memoryFlag && next.memoryFlag.station === index ? next.memoryFlag : null;
      if (!flag) { entry.red.visible = false; entry.flagToken = -1; }
      else if (flag.token !== entry.flagToken) {
        entry.flagToken = flag.token;
        entry.red.visible = true;
        entry.binnedAt = flag.fate === "binned" ? now + loadSeconds.loading : -1;
        entry.red.position.copy(memoryAt(index)).add(new THREE.Vector3(.02, .16, 0));
        entry.red.rotation.set(0, 0, 0);
      }
    });
  }
  stations.forEach((_, index) => drawScreen(index));
  apply(null);

  // ---- The residents' working day ----
  const reeseStation: Stop = { at: stations[0].home.clone(), face: v2(stationX[0], stationZ), activity: "type", seconds: [10, 14] };
  const reeseRound: Stop[] = [
    reeseStation,
    { at: v2(-1.1, -3.45), face: v2(-1.1, -4.3), via: [v2(-2.6, -2.9)], activity: "browse", seconds: [4, 6] },
    { ...reeseStation, via: [v2(-2.6, -2.9)], seconds: [9, 12] },
  ];
  const reeseAtService: Stop = { at: behindService, face: v2(behindService.x, service.front + 1), via: [v2(-.4, -1.35), v2(.9, -1.35), v2(1.2, -.95)], activity: "talk", seconds: [999, 999] };
  const reeseHome: Stop = { ...reeseStation, via: [v2(1.2, -.95), v2(.9, -1.35), v2(-.4, -1.35)], seconds: [999, 999] };
  const tessRound: Stop[] = [
    { at: v2(lectern.x + .45, lectern.z + .5), face: v2(lectern.x, lectern.z), activity: "work", seconds: [5, 8] },
    { at: v2(5.75, -.85), face: v2(cabinet.x, cabinet.z), via: [v2(1.2, -1.15), v2(5.2, -1.1)], activity: "browse", seconds: [5, 8] },
    { at: v2(4.0, -3.45), face: v2(4.0, -4.3), via: [v2(5.62, -1.3), v2(5.62, -3.0)], activity: "browse", seconds: [4, 6] },
    { at: v2(lectern.x + .45, lectern.z + .5), face: v2(lectern.x, lectern.z), via: [v2(3.65, -2.9), v2(3.65, -1.4), v2(1.2, -1.15)], activity: "work", seconds: [6, 9] },
  ];
  const tessLectern: Stop = { at: v2(lectern.x + .42, lectern.z + .45), face: v2(lectern.x, lectern.z), via: [v2(3.65, -1.4), v2(1.2, -1.15)], activity: "work", seconds: [999, 999] };
  const tessTray: Stop = { at: v2(tray.x + .2, tray.z + .5), face: v2(tray.x, tray.z), activity: "work", seconds: [999, 999] };
  const tessCabinet: Stop = { at: v2(5.75, -.85), face: v2(cabinet.x, cabinet.z), via: [v2(3.65, -1.4), v2(5.2, -1.1)], activity: "browse", seconds: [999, 999] };
  const reeseDay = reese ? new Routine(reese, reeseRound, 0, 17) : null;
  const tessDay = tess ? new Routine(tess, tessRound, 0, 29) : null;
  let tessToken = -1, tessBeatUntil = 0, tessBeat: NonNullable<FreshchatScene["tess"]>["beat"] | null = null, reeseAway = false;

  function moveResidents(delta: number, time: number) {
    // Reese: at station 1, unless someone is at the service desk (she meets them there).
    const atService = patrons.some(({ actor, walker, fate, leaving }) => actor.person.visible && !leaving && !walker && fate === "waiting" && actor.person.position.z > 1)
      || (!!state && state.mode !== "hand" && (state.queue ?? 0) > 0);
    if (reeseDay) {
      if (atService) { reeseDay.send(reeseAtService); reeseAway = true; }
      else if (reeseAway) { reeseDay.send(reeseHome); if (reeseDay.settled) { reeseDay.release(clock); reeseAway = false; } }
      reeseDay.update(delta, time, clock, atService && reeseDay.settled ? "talk" : undefined);
    }
    // Tess: her round, unless the change in front of you is hers to place.
    const beat = state?.mode === "hand" ? state.tess ?? null : null;
    if (beat && beat.token !== tessToken) { tessToken = beat.token; tessBeat = beat.beat; tessBeatUntil = clock + (beat.beat === "bring" || beat.beat === "cabinet" ? 999 : 3.2); }
    if (!beat) tessBeat = null;
    if (tessDay && tess) {
      const busy = !!tessBeat && clock < tessBeatUntil;
      if (busy) tessDay.send(tessBeat === "tray" ? tessTray : tessBeat === "cabinet" ? tessCabinet : tessLectern);
      else tessDay.release(clock);
      tessDay.update(delta, time, clock, !busy || !tessDay.settled ? undefined : (actor) => {
        if (tessBeat === "bring") { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
        else if (tessBeat === "tray") { actor.walk(0, 0); actor.act("PickUp_Table"); }
        else if (tessBeat === "cabinet") { if (clock % 4 < 1.3) { actor.walk(0, 0); actor.act("Interact"); } else actor.work(time * 3.4, "general"); }
        else { actor.walk(0, 0); actor.act("Interact"); }
      });
      // The sheet she brings, in her hands until it's placed.
      carried.visible = (tessBeat === "bring" || (busy && (tessBeat === "tab" || tessBeat === "strip" || tessBeat === "tray") && !tessDay.settled));
      if (carried.visible) {
        const body = tess.person;
        carried.position.set(body.position.x + Math.sin(body.rotation.y) * .28, floor + .98, body.position.z + Math.cos(body.rotation.y) * .28);
        carried.rotation.y = body.rotation.y;
      }
    }
    // The station librarians type; the one whose chat reached circulation steps back and looks at the grate.
    stations.forEach((entry, index) => {
      if (entry.librarian === reese) return;
      const body = entry.librarian.person;
      const alarmed = state?.alarmed === index;
      const want = alarmed ? new THREE.Vector2(entry.home.x - .35, entry.home.y + .35) : entry.home;
      body.position.x += (want.x - body.position.x) * Math.min(1, delta * 4);
      body.position.z += (want.y - body.position.z) * Math.min(1, delta * 4);
      const face = alarmed ? Math.atan2(cabinet.x - body.position.x, cabinet.z - body.position.z) : Math.atan2(.98, -.32);
      body.rotation.y += Math.atan2(Math.sin(face - body.rotation.y), Math.cos(face - body.rotation.y)) * Math.min(1, delta * 5);
      if (alarmed) { entry.librarian.walk(0, 0); entry.librarian.act("Idle_Talking_Loop"); }
      else if (state?.patron?.station === index && state.patron.fate === "waiting") entry.librarian.work(time * 6.5, "type");
      else entry.librarian.work(time * 2.4 + index * 1.3, "type");
    });
    // Patrons walking.
    for (const patron of [...patrons]) {
      const walker = patron.walker;
      const body = patron.actor.person;
      if (!walker) {
        if (body.visible && state?.mode === "hand") {
          if (patron.fate !== "waiting" && clock < patron.beatUntil && clock > patron.beatUntil - .9) { patron.actor.walk(0, 0); patron.actor.act(patron.fate === "served" ? "Interact" : "Idle_Talking_Loop"); }
          else if (body.position.z > 1) { patron.actor.walk(0, 0); patron.actor.act("Idle_Talking_Loop"); }
          else patron.actor.walk(0, 0);
        } else if (body.visible) patron.actor.walk(0, 0);
        continue;
      }
      let budget = walkSpeed * delta;
      while (walker.path.length) {
        const target = walker.path[0];
        const dx = target.x - body.position.x, dz = target.y - body.position.z;
        const distance = Math.hypot(dx, dz);
        if (distance > budget) {
          body.position.x += dx / distance * budget;
          body.position.z += dz / distance * budget;
          const want = Math.atan2(dx, dz);
          body.rotation.y += Math.atan2(Math.sin(want - body.rotation.y), Math.cos(want - body.rotation.y)) * Math.min(1, delta * 8);
          patron.actor.walk(time * 7.6 + body.id, 1);
          break;
        }
        body.position.x = target.x;
        body.position.z = target.y;
        budget -= distance;
        walker.path.shift();
      }
      if (!walker.path.length) {
        if (walker.face) body.rotation.y = Math.atan2(walker.face.x - body.position.x, walker.face.y - body.position.z);
        patron.actor.walk(0, 0);
        patron.walker = null;
        walker.done?.();
      }
    }
    for (const actor of queuers) if (actor.person.visible) { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
  }

  // A box across the bottom of a wide screen (the Project's pages, Monday, the end of a day) covers the middle of the canvas,
  // where the renderer puts what it follows. Shift the point so the thing looked at sits in the strip above the box, the
  // same sum the renderer makes for a phone (renderer.ts frameReaction). A box beside the room covers nothing.
  const aboveBox = (point: THREE.Vector3): THREE.Vector3 => {
    if (typeof document === "undefined") return point;
    const scene = document.querySelector<HTMLElement>(".game-world [data-covered]");
    const covered = Number(scene?.dataset.covered);
    const host = scene?.querySelector("canvas")?.parentElement;
    const world = scene?.closest<HTMLElement>(".game-world");
    if (!scene || !host || !world || !(covered > 0) || world.clientWidth <= 700) return point;
    const screen = world.getBoundingClientRect(), canvas = host.getBoundingClientRect();
    const top = screen.top + 76, bottom = screen.bottom - covered - 8;
    if (bottom - top < 140 || canvas.height <= 0) return point;
    const focusY = (top + bottom) / 2 - canvas.top;
    const span = Math.max(16.85, 19.5 / (canvas.width / canvas.height));
    const vertical = (canvas.height / 2 - focusY) * span / canvas.height / zoom;
    const angle = .78, pitch = .695;
    return new THREE.Vector3(point.x + Math.sin(angle) * Math.sin(pitch) * vertical, point.y - Math.cos(pitch) * vertical, point.z + Math.cos(angle) * Math.sin(pitch) * vertical);
  };
  const look = (point: FreshchatLook): THREE.Vector3 => {
    const station = point.match(/^station-(\d)$/);
    if (station) return new THREE.Vector3(stationX[Number(station[1])], 1.45, stationZ + .55);
    // A result being read: the enlarged screen, which comes forward of its station.
    const shown = point.match(/^screen-(\d)$/);
    if (shown) return new THREE.Vector3(stationX[Number(shown[1])], screen.y + .2, stationZ + .6);
    switch (point) {
      case "lectern": return new THREE.Vector3(lectern.x + .9, 1.3, lectern.z - .6);
      case "cabinet": return new THREE.Vector3(4.6, 1.25, -1.2);
      case "service": return new THREE.Vector3(service.x - .4, 1.0, .5);
      default: return new THREE.Vector3(1.5, 1.55, -1.7);
    }
  };

  return {
    set: (reaction: RoomReaction | null) => apply((reaction?.freshchat as FreshchatScene | undefined) ?? null),
    // The camera comes in on whatever the desk is looking at (the binder, the drive, a station), and stays on the testing
    // station while a result is read; with nothing open it frames the row of stations.
    focus: () => state ? aboveBox(look(state.look ?? "stations")) : null,
    zoom,
    drivesResidents: true,
    update(time: number) {
      const now = performance.now() / 1000;
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      patronBeats();
      moveResidents(delta, time);
      let loading = false;
      stations.forEach((entry, index) => {
        // The memory card: standing up red where memory held another patron, or flicked into the bin once deleted.
        if (entry.red.visible && entry.binnedAt > 0 && now > entry.binnedAt) {
          const t = Math.min(1, (now - entry.binnedAt) / .9);
          const from = memoryAt(index).add(new THREE.Vector3(.02, .16, 0)), to = binAt(index);
          entry.red.position.set(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * .35, from.z + (to.z - from.z) * t);
          entry.red.rotation.z = t * 4;
          if (t >= 1) entry.red.visible = false;
        } else if (entry.red.visible) entry.redMaterial.emissiveIntensity = reduced ? .8 : .7 + Math.sin(time * 5) * .3;
        // The screen whose result is being read comes forward and grows, then settles back once the box moves on.
        const pop = entry.screen?.large ? 1 : 0;
        entry.pop += (pop - entry.pop) * (reduced ? 1 : Math.min(1, delta * 4));
        const scale = 1 + entry.pop * .85;
        entry.face.scale.set(scale, scale, 1);
        entry.face.position.set(stationX[index], screen.y + entry.pop * .3, stationZ - .22 + entry.pop * .75);
        entry.face.renderOrder = entry.pop > .01 ? 2 : 0;
        if (!entry.screen) { entry.lampMaterial.emissiveIntensity = 0; entry.spark.visible = false; return; }
        const age = now - entry.started;
        const phase = age < loadSeconds.blank ? "blank" : age < loadSeconds.loading ? "loading" : "answered";
        if (phase !== entry.phase || entry.drawnToken !== entry.token) {
          entry.phase = phase;
          entry.drawnToken = entry.token;
          drawScreen(index);
        }
        const answered = phase === "answered";
        entry.lampMaterial.emissive.copy(entry.screen.correct ? lampGreen : lampRed);
        entry.lampMaterial.emissiveIntensity = answered ? (entry.screen.correct ? 1.2 : 1.4 + Math.sin(time * 9) * .6) : 0;
        // While a new chat loads, a light travels from the binder up to its screen.
        entry.spark.visible = phase === "loading" && entry.screen.chats === "fresh";
        if (entry.spark.visible) {
          loading = true;
          const t = Math.min(1, (age - loadSeconds.blank) / (loadSeconds.loading - loadSeconds.blank));
          entry.spark.position.set(
            binderAt.x + (stationX[index] - binderAt.x) * t,
            binderAt.y + (screen.y - screen.height / 2 - binderAt.y) * t + Math.sin(t * Math.PI) * .7,
            binderAt.z + (stationZ - .2 - binderAt.z) * t,
          );
        }
      });
      coverMaterial.emissiveIntensity = loading ? .55 + Math.sin(time * 10) * .25 : .08;
      const breach = !!state?.breach;
      grateMaterial.emissiveIntensity = breach ? 1.1 + Math.sin(time * 6) * .4 : 0;
      alarm.intensity = breach ? 3 + Math.sin(time * 6) : 0;
      const live = .35 + (loading ? .45 : 0);
      conduit.material.emissiveIntensity = live;
      loginCable.material.emissiveIntensity = live;
      for (const riser of risers) riser.material.emissiveIntensity = live;
      toCirculation.material.emissiveIntensity = breach ? .9 + Math.sin(time * 6) * .3 : .5;
    },
  };
}
