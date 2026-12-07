// The Enterprise Center's event operations desk as the arena agent's engine room (components/engine-desk.tsx drives it
// through RoomReaction.engine). A riveted dark-steel frame stands along the back of the room, x −2.3 to 5.0 at z ≈ −2.75,
// carrying, left to right: the fan-out splitter (an intake pipe, a red manifold, three branch pipes to the seat, parking
// and accessibility workers, each with a lamp and a cream dial gauge), the journal (a ledger plate of payments; red coins
// stack in front when one is paid twice), the diverter (a brass wheel between the straight workflow pipe above and the
// agent's tank below, with a paddle that churns when work goes through it and the will-call bill dial), and the
// conversation tank (glass, its level rising through the hours, a drain valve, the memory flask beside it with its
// SATURDAY tag; it overflows into a puddle when the conversation fills). On the right, two pedestals: the rollout valve (a
// wheel, the transfers dial with a red tell-tale needle, the flag lever, a REDEPLOY 40 MIN sign) and the document search's
// ranking dial (1 to 20, the top 5 in green, an INDEXED lamp, a plate showing which policy answered). Guests the engine let
// down line up at Morgan's desk at the front left. Flows run as moving bands of colour; red where they do harm. Static
// frames go into the room (batched); everything that changes goes into the scene.
// The people work the engine (drivesResidents): Priyanka leaves her stool for the part each move went through, works it
// (the lever swings when she gets there) and goes back; Morgan talks to the front guest when a move let one down, looks
// up at the engine when one went right, and takes the desk phone when transfers double. The camera comes in on the part
// the item in front of the learner reaches, stays there while its result is read, and follows each arrival on a day.
// The office room's furniture (lib/scene/mission-interior.ts, case "office"; lib/scene/room-scenes.ts, operations): the
// station desk at (2.2, 1.7), 3.2 × 1.45, with its consoles; a desk with a monitor at (−0.98, −0.92), 3.3 × 1.25; a desk
// at (−4.95, 0.42); a shelf at (6.62, 0.68); the screen bank on the back wall (x −2.35 to 4.7, z −4.59); cabinets at
// x −4.62 and 5.72 (z −3.94 to −3.16); light bars at y 3.45, z −2.07; stools at (2.19, 2.87) and (−0.98, −0.39). Morgan
// stands at (−1.08, −0.18) and Priyanka sits at (2.23, 2.90). Everything here keeps clear of them, and Priyanka's walks
// go round the desks: left of the station desk and right of the monitor desk to the left half of the frame, right of the
// station desk to the right half.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Stop } from "./routine";
import { partPoint } from "../missions/arena-engine";
import type { Concept, Gauges, Part, Route, Worker } from "../missions/arena-engine";

/** What the desk sends under RoomReaction.engine. */
export type EngineScene = {
  /** The plate on the frame: "Today", "A normal event", "Event day". */
  day: string;
  gauges: Gauges;
  /** The arrival that just went through; `id` changes with each one. */
  latest: { id: number; part: Part; route: Route; harm: boolean; correct?: boolean; kind?: Concept; worker?: Worker; doubled?: boolean } | null;
  /** The part the item in front of the learner reaches (by hand, before the pick). */
  current?: Part | null;
  /** A move's result is being read. */
  reviewing?: boolean;
  /** The settings page open, by the part it sets. */
  view?: Part | null;
  /** A day plays by itself (a normal event, event day): the camera holds the whole frame instead of jumping to each
   *  arrival's part every half second. */
  overview?: boolean;
};

const steelDark = "#24282c";
const steel = "#3a4046";
const red = "#7a1a14";
const brass = "#b5893a";
const cream = "#f2e8cf";
const ink = "#1c1410";
const alarm = "#d8261b";
const good = "#2f8a4c";
const floor = .31;
const backZ = -2.75;

type Pipe = { texture: THREE.Texture; material: THREE.MeshStandardMaterial; speed: number; rate: number; harm: boolean };
type Face = { canvas: HTMLCanvasElement; texture: THREE.CanvasTexture; drawn: string; mesh: THREE.Mesh };
type Lamp = { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial; flashUntil: number; harm: boolean };

function stripes() {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 64;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#3b2f22"; g.fillRect(0, 0, 16, 64);
  g.fillStyle = "#f0c36a"; g.fillRect(0, 0, 16, 22);
  g.fillStyle = "#fff1cf"; g.fillRect(0, 22, 16, 8);
  return canvas;
}

const v = (x: number, z: number) => new THREE.Vector2(x, z);

export function buildEngineRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const darkSteel = kit.material(steelDark);
  const plateSteel = kit.material(steel);
  const redPaint = kit.material(red);
  const brassMetal = kit.material(brass);
  const rivet = kit.material("#6b7076");
  const signBrass: [string, string] = [brass, ink];
  const signRed: [string, string] = [red, cream];
  const signDark: [string, string] = [steelDark, cream];
  const band = stripes();
  const pipes: Pipe[] = [];
  const lamps: Lamp[] = [];

  // ---- Helpers --------------------------------------------------------------------------------------------------------
  const up = new THREE.Vector3(0, 1, 0);
  function pipe(from: [number, number, number], to: [number, number, number], radius = .07, speed = 1.2): Pipe {
    const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to);
    const length = start.distanceTo(end);
    const texture = new THREE.CanvasTexture(band);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, Math.max(1, length * 2.4));
    const material = new THREE.MeshStandardMaterial({ map: texture, color: "#ffffff", emissive: "#ffb347", emissiveIntensity: .18, roughness: .45, metalness: .2 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 14, 1), material);
    mesh.position.copy(start).add(end).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(up, end.clone().sub(start).normalize());
    scene.add(mesh);
    // Brass flanges at both ends, batched with the room.
    for (const at of [start, end]) {
      const flange = kit.cylinder(room, [at.x, at.y, at.z], radius * 2 + .05, .05, brassMetal);
      flange.quaternion.copy(mesh.quaternion);
    }
    const made = { texture, material, speed, rate: 1, harm: false };
    pipes.push(made);
    return made;
  }
  function lamp(x: number, y: number, z: number, size = .08): Lamp {
    const material = new THREE.MeshStandardMaterial({ color: "#3a2e24", emissive: "#ffb020", emissiveIntensity: 0 });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 14, 10), material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    kit.cylinder(room, [x, y - size * .9, z], size * 2.2, .05, brassMetal);
    const made = { mesh, material, flashUntil: 0, harm: false };
    lamps.push(made);
    return made;
  }
  function face(width: number, height: number, size: [number, number], at: [number, number, number], round = false, turn = 0, backed = true): Face {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const geometry = round ? new THREE.CircleGeometry(size[0] / 2, 36) : new THREE.PlaneGeometry(size[0], size[1]);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    mesh.position.set(...at);
    mesh.rotation.y = turn;
    scene.add(mesh);
    if (backed) {
      if (round) kit.cylinder(room, [at[0], at[1], at[2] - .03], size[0] + .08, .05, brassMetal).rotation.x = Math.PI / 2;
      else kit.box(room, [at[0], at[1], at[2] - .03], [size[0] + .08, size[1] + .08, .04], brassMetal);
    }
    return { canvas, texture, drawn: "", mesh };
  }
  function dialBase(g: CanvasRenderingContext2D, size: number) {
    g.clearRect(0, 0, size, size);
    g.fillStyle = cream; g.beginPath(); g.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2); g.fill();
    g.lineWidth = 10; g.strokeStyle = ink; g.stroke();
  }
  function rivets(x0: number, x1: number, y: number, z: number) {
    for (let x = x0; x <= x1 + 1e-6; x += .42) kit.sphere(room, [x, y, z], [.035, .035, .02], rivet);
  }

  // ---- The frame ------------------------------------------------------------------------------------------------------
  kit.ground(room, 1.35, backZ + .05, 7.7, 1.7, kit.material("#2e3236", "stone"), .313);
  for (const x of [-2.3, 1.35, 5.0]) {
    kit.box(room, [x, 1.66, -3.25], [.14, 2.7, .14], darkSteel, true);
    kit.box(room, [x, floor + .03, -3.25], [.4, .06, .4], darkSteel);
  }
  kit.box(room, [1.35, 3.0, -3.25], [7.5, .18, .16], darkSteel, true);
  kit.box(room, [1.35, .52, -3.25], [7.5, .1, .12], darkSteel);
  rivets(-2.1, 4.8, 3.0, -3.16);
  // The frame's plate: the engine's name and the day it is running.
  const framePlate = face(1024, 112, [2.6, .28], [1.35, 2.68, -3.13]);

  // ---- The fan-out splitter ---------------------------------------------------------------------------------------------
  const splitX = -1.5;
  kit.box(room, [splitX, 1.0, backZ], [1.25, .36, .36], redPaint, true);
  rivets(splitX - .5, splitX + .5, 1.0, backZ + .185);
  const intake = pipe([-2.3, 1.0, backZ], [splitX - .63, 1.0, backZ], .09, 1.4);
  const workerAt: Record<Worker, number> = { seat: splitX - .45, parking: splitX, accessibility: splitX + .45 };
  const branches = {} as Record<Worker, { pipe: Pipe; lamp: Lamp; dial: Face }>;
  for (const worker of ["seat", "parking", "accessibility"] as const) {
    const x = workerAt[worker];
    branches[worker] = {
      pipe: pipe([x, 1.18, backZ], [x, 2.2, backZ], .06, 1.6),
      lamp: lamp(x, 2.32, backZ),
      dial: face(256, 256, [.38, .38], [x, 1.62, backZ + .2], true),
    };
    kit.box(room, [x, 1.62, backZ + .1], [.06, .06, .2], darkSteel);
    kit.sign(room, worker === "accessibility" ? "ACCESS" : worker.toUpperCase(), [x, 2.55, backZ], .46, signBrass);
  }
  kit.sign(room, "FAN-OUT SPLITTER", [splitX, .7, backZ + .2], 1.1, signDark);

  // ---- The journal ----------------------------------------------------------------------------------------------------
  const journalX = .1;
  kit.cylinder(room, [journalX, floor + .85, backZ], .84, 1.7, plateSteel);
  for (const y of [.62, 1.18, 1.74]) kit.cylinder(room, [journalX, y, backZ], .9, .05, brassMetal);
  kit.cylinder(room, [journalX, floor + 1.72, backZ], .6, .08, redPaint);
  const toJournal = pipe([splitX + .63, 1.0, backZ], [journalX - .43, 1.0, backZ], .08, 1.2);
  const ledger = face(512, 384, [.8, .6], [journalX, 1.3, backZ + .48]);
  kit.box(room, [journalX, 1.3, backZ + .44], [.04, .04, .06], darkSteel);
  const journalLamp = lamp(journalX, 2.2, backZ);
  kit.sign(room, "JOURNAL", [journalX, .7, backZ + .45], .7, signDark);
  // Payments made twice: red coins stacking on a tray in front of the tank.
  kit.box(room, [journalX + .55, .62, backZ + .55], [.08, .62, .08], darkSteel);
  kit.box(room, [journalX + .55, .95, backZ + .55], [.42, .04, .32], brassMetal);
  const coins = Array.from({ length: 8 }, (_, index) => {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .022, 18), new THREE.MeshStandardMaterial({ color: alarm, emissive: "#801010", emissiveIntensity: .4, metalness: .4 }));
    coin.position.set(journalX + .47 + (index % 2) * .16, .985 + Math.floor(index / 2) * .026, backZ + .55);
    coin.visible = false;
    scene.add(coin);
    return coin;
  });

  // ---- The diverter: the workflow pipe above, the agent's tank below ------------------------------------------------
  const divX = 1.25, tankX = 2.4, joinX = 3.45;
  pipe([journalX + .43, 1.0, backZ], [divX - .22, 1.0, backZ], .08, 1.2);
  kit.box(room, [divX, 1.0, backZ], [.4, .5, .4], redPaint, true);
  const wheel = new THREE.Group();
  wheel.position.set(divX, 1.0, backZ + .25);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.2, .03, 8, 24), new THREE.MeshStandardMaterial({ color: brass, metalness: .6, roughness: .35 })));
  for (const angle of [0, Math.PI / 3, Math.PI * 2 / 3]) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(.4, .03, .03), new THREE.MeshStandardMaterial({ color: brass, metalness: .6, roughness: .35 }));
    spoke.rotation.z = angle;
    wheel.add(spoke);
  }
  scene.add(wheel);
  const riser = pipe([divX, 1.22, backZ], [divX, 1.8, backZ], .08, 1.6);
  const workflowPipe = pipe([divX, 1.8, backZ], [joinX, 1.8, backZ], .08, 1.6);
  kit.sign(room, "WORKFLOW PIPE", [(divX + joinX) / 2, 2.02, backZ], .9, signBrass);
  const toTank = pipe([divX + .2, .9, backZ], [tankX - .46, .9, backZ], .08, .7);
  kit.cylinder(room, [tankX, floor + .55, backZ], .92, 1.1, redPaint);
  kit.cylinder(room, [tankX, floor + 1.12, backZ], .98, .06, brassMetal);
  rivets(tankX - .3, tankX + .3, .55, backZ + .47);
  kit.sign(room, "AGENT", [tankX, .92, backZ + .47], .6, signDark);
  const paddle = new THREE.Group();
  paddle.position.set(tankX, floor + 1.15, backZ);
  paddle.add(new THREE.Mesh(new THREE.BoxGeometry(.04, .5, .04), new THREE.MeshStandardMaterial({ color: brass, metalness: .5 })));
  const blade = new THREE.Mesh(new THREE.BoxGeometry(.6, .05, .1), new THREE.MeshStandardMaterial({ color: brass, metalness: .5 }));
  blade.position.y = .25;
  paddle.add(blade);
  scene.add(paddle);
  const fromTank = pipe([tankX + .46, .9, backZ], [joinX, .9, backZ], .08, .7);
  const collector = pipe([joinX, .9, backZ], [joinX, 1.8, backZ], .08, 1.2);
  const stuckLamp = lamp(joinX, 2.0, backZ + .12, .07);
  const bill = face(256, 256, [.5, .5], [tankX, 2.42, backZ + .1], true);
  kit.box(room, [tankX, 2.1, backZ], [.06, .2, .06], darkSteel);
  kit.sign(room, "WILL-CALL BILL", [tankX, 2.78, backZ + .1], .8, signBrass);
  const diverterLamp = lamp(divX, 1.42, backZ + .2, .06);

  // ---- The conversation tank, its drain and the memory flask --------------------------------------------------------
  const ctxX = 4.25, tankBottom = .42, tankHeight = 2.0;
  const toContext = pipe([joinX, 1.4, backZ], [ctxX - .47, 1.4, backZ], .08, 1.0);
  kit.cylinder(room, [ctxX, floor + .05, backZ], 1.04, .1, darkSteel);
  kit.cylinder(room, [ctxX, tankBottom + tankHeight + .05, backZ], 1.04, .1, darkSteel);
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) kit.box(room, [ctxX + Math.cos(angle) * .49, tankBottom + tankHeight / 2, backZ + Math.sin(angle) * .49], [.05, tankHeight, .05], brassMetal);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.46, .46, tankHeight, 28, 1, true), new THREE.MeshStandardMaterial({ color: "#cfe3e6", transparent: true, opacity: .22, roughness: .1, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.set(ctxX, tankBottom + tankHeight / 2, backZ);
  scene.add(glass);
  const liquidMaterial = new THREE.MeshStandardMaterial({ color: "#8f9a72", emissive: "#3c4a2a", emissiveIntensity: .35, roughness: .3 });
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 1, 28), liquidMaterial);
  liquid.position.set(ctxX, tankBottom, backZ);
  scene.add(liquid);
  const contextPlate = face(512, 160, [.9, .28], [ctxX, 2.75, backZ + .1]);
  const spill = new THREE.Mesh(new THREE.BoxGeometry(.5, 1, .02), liquidMaterial);
  spill.position.set(ctxX, 1.4, backZ + .48);
  spill.visible = false;
  scene.add(spill);
  const puddle = new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, .015, 32), liquidMaterial);
  puddle.position.set(ctxX - .1, floor + .02, backZ + 1.0);
  puddle.visible = false;
  scene.add(puddle);
  // The drain valve low on the right, and its pipe to the floor.
  kit.box(room, [ctxX + .55, .6, backZ + .1], [.2, .2, .2], redPaint);
  const drainWheel = kit.cylinder(room, [ctxX + .55, .6, backZ + .23], .26, .04, brassMetal);
  drainWheel.rotation.x = Math.PI / 2;
  const drainPipe = pipe([ctxX + .55, .5, backZ + .1], [ctxX + .55, floor + .05, backZ + .1], .05, 2.4);
  kit.sign(room, "DRAIN", [ctxX + .55, .82, backZ + .22], .4, signRed);
  const contextLamp = lamp(ctxX - .62, 2.4, backZ + .05, .07);
  // The memory flask on its bracket, its SATURDAY tag above.
  const flaskX = ctxX + .82, flaskY = 1.62;
  kit.box(room, [flaskX, flaskY - .32, backZ], [.3, .04, .3], brassMetal);
  kit.box(room, [flaskX, flaskY - .9, backZ], [.06, 1.18, .06], darkSteel);
  const flaskGlass = new THREE.Mesh(new THREE.SphereGeometry(.24, 20, 14), new THREE.MeshStandardMaterial({ color: "#dfeef0", transparent: true, opacity: .28, roughness: .1, depthWrite: false }));
  flaskGlass.position.set(flaskX, flaskY - .05, backZ);
  scene.add(flaskGlass);
  kit.cylinder(room, [flaskX, flaskY + .24, backZ], .1, .18, kit.material("#cfe3e6"));
  const memoryMaterial = new THREE.MeshStandardMaterial({ color: "#f3c24d", emissive: "#e0a020", emissiveIntensity: 0 });
  const memory = new THREE.Mesh(new THREE.SphereGeometry(.19, 18, 12), memoryMaterial);
  memory.position.set(flaskX, flaskY - .08, backZ);
  memory.visible = false;
  scene.add(memory);
  const flaskLamp = lamp(flaskX, flaskY + .45, backZ, .06);
  kit.sign(room, "MEMORY", [flaskX, flaskY - .55, backZ + .16], .5, signBrass);
  const saturdayTag = face(256, 72, [.46, .13], [flaskX, flaskY + .7, backZ + .04]);
  pipe([ctxX + .47, 1.9, backZ], [flaskX - .1, flaskY + .3, backZ], .04, 1.4);
  const hoseFromTank = pipes[pipes.length - 1];

  // ---- The rollout valve on its pedestal ----------------------------------------------------------------------------
  const rollX = 4.7, rollZ = -.9;
  kit.box(room, [rollX, floor + .6, rollZ], [.55, 1.2, .5], darkSteel, true);
  kit.box(room, [rollX, floor + 1.22, rollZ], [.65, .06, .6], brassMetal);
  rivets(rollX - .2, rollX + .2, .6, rollZ + .26);
  const rollWheel = new THREE.Group();
  rollWheel.position.set(rollX, 1.12, rollZ + .3);
  rollWheel.add(new THREE.Mesh(new THREE.TorusGeometry(.24, .035, 8, 28), new THREE.MeshStandardMaterial({ color: alarm, metalness: .3, roughness: .4 })));
  for (const angle of [0, Math.PI / 4, Math.PI / 2, Math.PI * 3 / 4]) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(.48, .03, .03), new THREE.MeshStandardMaterial({ color: alarm, metalness: .3 }));
    spoke.rotation.z = angle;
    rollWheel.add(spoke);
  }
  scene.add(rollWheel);
  kit.box(room, [rollX, 1.82, rollZ], [.06, .62, .06], darkSteel);
  const transferDial = face(256, 256, [.56, .56], [rollX, 2.2, rollZ + .08], true);
  const releasePlate = face(512, 128, [.8, .2], [rollX, .62, rollZ + .26]);
  const redeploySign = face(512, 112, [.62, .14], [rollX, 1.52, rollZ + .12], false, 0, false);
  const lever = new THREE.Group();
  lever.position.set(rollX + .3, 1.2, rollZ + .05);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(.04, .42, .04), new THREE.MeshStandardMaterial({ color: brass, metalness: .5 }));
  arm.position.y = .21;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), new THREE.MeshStandardMaterial({ color: ink }));
  knob.position.y = .44;
  lever.add(arm, knob);
  scene.add(lever);
  kit.sign(room, "FLAG", [rollX + .3, .95, rollZ + .27], .3, signBrass);
  kit.sign(room, "ROLLOUT VALVE", [rollX, 2.62, rollZ + .08], .9, signRed);
  const rolloutLamp = lamp(rollX - .3, 1.36, rollZ + .2, .06);

  // ---- The document search and its ranking dial -----------------------------------------------------------------------
  const feedX = 4.7, feedZ = .45;
  kit.box(room, [feedX, floor + .5, feedZ], [.55, 1.0, .45], darkSteel, true);
  kit.box(room, [feedX, floor + 1.05, feedZ], [.7, .1, .55], redPaint, true);
  const feedPipe = pipe([feedX, 3.2, feedZ - .05], [feedX, 1.42, feedZ - .05], .07, 1.0);
  const rankDial = face(256, 256, [.62, .62], [feedX, 1.9, feedZ + .12], true);
  const docPlate = face(512, 192, [.72, .27], [feedX, .78, feedZ + .24]);
  kit.sign(room, "RANKING DIAL", [feedX, 2.35, feedZ + .12], .8, signBrass);
  const feedLamp = lamp(feedX - .3, 1.5, feedZ + .2, .06);
  // The INDEXED lamp: dark until a policy has changed; green once the new one is in the index.
  const indexedMaterial = new THREE.MeshStandardMaterial({ color: "#26302a", emissive: "#3cd070", emissiveIntensity: 0 });
  const indexedLamp = new THREE.Mesh(new THREE.SphereGeometry(.055, 14, 10), indexedMaterial);
  indexedLamp.position.set(feedX + .42, 1.9, feedZ + .14);
  scene.add(indexedLamp);
  kit.cylinder(room, [feedX + .42, 1.85, feedZ + .14], .12, .04, brassMetal);
  kit.sign(room, "INDEXED", [feedX + .42, 1.74, feedZ + .14], .3, signDark);

  // ---- Guests at Morgan's desk ---------------------------------------------------------------------------------------
  kit.box(room, [.3, 1.1, .5], [.06, 1.6, .06], darkSteel);
  kit.sign(room, "GUEST DESK · TRANSFERS", [.3, 2.0, .53], 1.2, signRed);
  const people = new THREE.Group();
  scene.add(people);
  const coats = ["#6f3f2c", "#3f5f7a", "#7a6a3a", "#4f6f4a", "#7a3f5a", "#5a5a6f", "#8a5a2c", "#2f5f5f", "#6a4a7a"];
  const slotOf = (index: number) => v(-.35 + (index % 2) * .18, .85 + index * .5);
  const queue = coats.map((coat, index) => {
    const actor = makePerson(kit, people, [coat, index % 3 ? "#e0b48f" : "#8a5a3c", index % 2 ? "#2a211c" : "#6b4a2f"], .9 + (index % 3) * .03, 0);
    actor.person.position.set(slotOf(index).x, floor, slotOf(index).y + 2.2);
    actor.person.rotation.y = Math.PI + .25;
    actor.person.visible = false;
    return { actor, shown: false };
  });

  // ---- Drawing ----------------------------------------------------------------------------------------------------------
  function drawFrame(day: string) {
    const key = day;
    if (key === framePlate.drawn) return;
    framePlate.drawn = key;
    const g = framePlate.canvas.getContext("2d")!;
    g.fillStyle = red; g.fillRect(0, 0, 1024, 112);
    g.fillStyle = cream; g.font = "bold 58px Georgia, serif"; g.textAlign = "center";
    g.fillText(`GUEST AGENT ENGINE · ${day.toUpperCase()}`, 512, 76, 980);
    framePlate.texture.needsUpdate = true;
  }
  function drawWorker(dial: Face, worker: Worker, text: string, harm: boolean) {
    const key = `${text}|${harm}`;
    if (key === dial.drawn) return;
    dial.drawn = key;
    const g = dial.canvas.getContext("2d")!;
    dialBase(g, 256);
    for (let tick = 0; tick < 9; tick += 1) {
      const angle = Math.PI * .8 + tick / 8 * Math.PI * 1.4;
      g.fillStyle = ink; g.fillRect(128 + Math.cos(angle) * 100 - 4, 128 + Math.sin(angle) * 100 - 4, 8, 8);
    }
    g.textAlign = "center";
    g.fillStyle = "#5b4a36"; g.font = "bold 30px Georgia, serif";
    g.fillText(worker === "accessibility" ? "ACCESS" : worker.toUpperCase(), 128, 92);
    g.fillStyle = harm ? alarm : text === "FAILED" ? "#9a6406" : good;
    g.font = `bold ${text.length > 4 ? 54 : 64}px Georgia, serif`;
    g.fillText(text, 128, 162);
    dial.texture.needsUpdate = true;
  }
  function drawLedger(keyed: number, doubled: number) {
    const key = `${keyed}|${doubled}`;
    if (key === ledger.drawn) return;
    ledger.drawn = key;
    const g = ledger.canvas.getContext("2d")!;
    g.fillStyle = cream; g.fillRect(0, 0, 512, 384);
    g.fillStyle = ink; g.font = "bold 46px Georgia, serif"; g.textAlign = "center";
    g.fillText("JOURNAL", 256, 58);
    g.fillRect(30, 76, 452, 4);
    g.textAlign = "left"; g.font = "bold 36px Georgia, serif";
    g.fillStyle = good;
    g.fillText(`PAID ONCE  ${keyed}`, 40, 140);
    for (let tick = 0; tick < Math.min(10, keyed); tick += 1) g.fillRect(44 + tick * 42, 162, 28, 40);
    g.fillStyle = doubled ? alarm : "#8a7d68";
    g.fillText(`PAID TWICE  ${doubled}`, 40, 270);
    if (doubled) { g.lineWidth = 8; g.strokeStyle = alarm; g.strokeRect(24, 226, 464, 66); g.font = "bold 40px Georgia, serif"; g.fillText("PAYMENT ×2", 140, 350); }
    ledger.texture.needsUpdate = true;
  }
  function drawBill(ratio: number) {
    const key = ratio.toFixed(1);
    if (key === bill.drawn) return;
    bill.drawn = key;
    const g = bill.canvas.getContext("2d")!;
    dialBase(g, 256);
    g.lineWidth = 16; g.lineCap = "butt";
    g.strokeStyle = good; g.beginPath(); g.arc(128, 128, 96, Math.PI * .8, Math.PI * 1.2); g.stroke();
    g.strokeStyle = alarm; g.beginPath(); g.arc(128, 128, 96, Math.PI * 1.8, Math.PI * 2.2); g.stroke();
    const angle = Math.PI * .8 + Math.min(1, (ratio - 1) / 5) * Math.PI * 1.4;
    g.strokeStyle = ink; g.lineWidth = 8; g.lineCap = "round";
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(angle) * 84, 128 + Math.sin(angle) * 84); g.stroke();
    g.fillStyle = ratio > 1.5 ? alarm : ink; g.font = "bold 60px Georgia, serif"; g.textAlign = "center";
    g.fillText(`×${key}`, 128, 210);
    bill.texture.needsUpdate = true;
  }
  function drawContext(level: number, overflow: boolean, flask: string) {
    const key = `${Math.round(level * 100)}|${overflow}|${flask}`;
    if (key === contextPlate.drawn) return;
    contextPlate.drawn = key;
    const g = contextPlate.canvas.getContext("2d")!;
    g.fillStyle = overflow ? alarm : steelDark; g.fillRect(0, 0, 512, 160);
    g.fillStyle = cream; g.font = "bold 58px Georgia, serif"; g.textAlign = "center";
    g.fillText(overflow ? "OVERFLOW" : `CONTEXT ${Math.round(level * 100)}%`, 256, 74);
    g.font = "bold 34px Georgia, serif"; g.fillStyle = flask === "lost" ? "#ffd2c8" : flask === "held" ? "#f3c24d" : "#c9bfa8";
    g.fillText(flask === "lost" ? "WISHES LOST" : flask === "held" ? "WISHES IN MEMORY" : "WISHES IN THE CHAT", 256, 132);
    contextPlate.texture.needsUpdate = true;
  }
  function drawSaturday(saturday: "kept" | "lost" | null) {
    const key = `${saturday}`;
    if (key === saturdayTag.drawn) return;
    saturdayTag.drawn = key;
    const g = saturdayTag.canvas.getContext("2d")!;
    g.fillStyle = saturday === "kept" ? good : saturday === "lost" ? alarm : steelDark; g.fillRect(0, 0, 256, 72);
    g.fillStyle = cream; g.font = "bold 40px Georgia, serif"; g.textAlign = "center";
    g.fillText(saturday === "kept" ? "SATURDAY ✓" : saturday === "lost" ? "SATURDAY ✗" : "SATURDAY", 128, 50);
    saturdayTag.texture.needsUpdate = true;
  }
  function drawTransfers(now: number, peak: number) {
    const key = `${now}|${peak}`;
    if (key === transferDial.drawn) return;
    transferDial.drawn = key;
    const g = transferDial.canvas.getContext("2d")!;
    dialBase(g, 256);
    const at = (value: number) => Math.PI * .8 + Math.min(1, (value - .5) / 2) * Math.PI * 1.4;
    g.lineWidth = 16;
    g.strokeStyle = good; g.beginPath(); g.arc(128, 128, 96, at(.5), at(1.3)); g.stroke();
    g.strokeStyle = alarm; g.beginPath(); g.arc(128, 128, 96, at(1.7), at(2.5)); g.stroke();
    g.lineCap = "round";
    if (peak > now) { g.strokeStyle = alarm; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(at(peak)) * 88, 128 + Math.sin(at(peak)) * 88); g.stroke(); }
    g.strokeStyle = ink; g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(at(now)) * 84, 128 + Math.sin(at(now)) * 84); g.stroke();
    g.textAlign = "center"; g.fillStyle = "#5b4a36"; g.font = "bold 28px Georgia, serif"; g.fillText("TRANSFERS", 128, 186);
    g.fillStyle = Math.max(now, peak) >= 2 ? alarm : ink; g.font = "bold 44px Georgia, serif"; g.fillText(`×${now.toFixed(1)}`, 128, 232);
    transferDial.texture.needsUpdate = true;
  }
  function drawRelease(version: string | null, percent: number, flag: string) {
    const key = `${version}|${percent}|${flag}`;
    if (key === releasePlate.drawn) return;
    releasePlate.drawn = key;
    const g = releasePlate.canvas.getContext("2d")!;
    g.fillStyle = flag === "back" ? "#9a6406" : percent >= 95 && version ? red : steelDark; g.fillRect(0, 0, 512, 128);
    g.fillStyle = cream; g.font = "bold 50px Georgia, serif"; g.textAlign = "center";
    g.fillText(!version ? "NO RELEASE" : flag === "back" ? `${version} · SWITCHED BACK` : `${version} · ${percent}%`, 256, 84, 490);
    releasePlate.texture.needsUpdate = true;
  }
  function drawRedeploy() {
    if (redeploySign.drawn) return;
    redeploySign.drawn = "drawn";
    const g = redeploySign.canvas.getContext("2d")!;
    g.fillStyle = alarm; g.fillRect(0, 0, 512, 112);
    g.fillStyle = cream; g.font = "bold 64px Georgia, serif"; g.textAlign = "center";
    g.fillText("REDEPLOY 40 MIN", 256, 78, 490);
    redeploySign.texture.needsUpdate = true;
  }
  drawRedeploy();
  function drawRank(rank: number | null, missing: boolean) {
    const key = `${rank}|${missing}`;
    if (key === rankDial.drawn) return;
    rankDial.drawn = key;
    const g = rankDial.canvas.getContext("2d")!;
    dialBase(g, 256);
    const at = (value: number) => Math.PI * .75 + (value - 1) / 19 * Math.PI * 1.5;
    g.lineWidth = 14; g.strokeStyle = good; g.beginPath(); g.arc(128, 128, 98, at(.6), at(5.4)); g.stroke();
    g.fillStyle = ink; g.font = "bold 26px Georgia, serif"; g.textAlign = "center";
    for (const value of [1, 5, 10, 15, 20]) g.fillText(String(value), 128 + Math.cos(at(value)) * 70, 128 + Math.sin(at(value)) * 70 + 9);
    if (rank || missing) {
      // Not in the results: the needle parks past 20, off the scale.
      const value = missing ? 22.5 : Math.min(rank!, 22.5);
      g.strokeStyle = value > 5 ? alarm : ink; g.lineWidth = 8; g.lineCap = "round";
      g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(at(value)) * 92, 128 + Math.sin(at(value)) * 92); g.stroke();
      g.fillStyle = value > 5 ? alarm : good; g.font = `bold ${missing ? 30 : 40}px Georgia, serif`; g.fillText(missing ? "NOT FOUND" : `#${rank}`, 128, 214);
    } else { g.fillStyle = "#8a7d68"; g.font = "bold 30px Georgia, serif"; g.fillText("TOP 5", 128, 214); }
    rankDial.texture.needsUpdate = true;
  }
  function drawDoc(doc: string | null, answer: string | null) {
    const key = `${doc}|${answer}`;
    if (key === docPlate.drawn) return;
    docPlate.drawn = key;
    const g = docPlate.canvas.getContext("2d")!;
    g.fillStyle = cream; g.fillRect(0, 0, 512, 192);
    g.fillStyle = ink; g.font = "bold 34px Georgia, serif"; g.textAlign = "center";
    g.fillText(doc ? `ANSWERED: ${doc.toUpperCase()}` : "POLICIES ON FILE", 256, 70, 490);
    if (doc && answer) {
      const bad = answer !== "current";
      g.fillStyle = bad ? alarm : good; g.font = "bold 52px Georgia, serif";
      g.fillText(answer === "current" ? "CURRENT" : answer === "none" ? "NO ANSWER" : "OLD VERSION", 256, 150);
      if (bad) { g.lineWidth = 7; g.strokeStyle = alarm; g.strokeRect(60, 100, 392, 70); }
    }
    docPlate.texture.needsUpdate = true;
  }

  // ---- The people ---------------------------------------------------------------------------------------------------
  // Morgan's spot by the guest desk, facing the line; Priyanka's stool at the station desk.
  const morganSpot = v(-1.08, -.18);
  const queueFace = v(-.3, .9);
  const deskFace = v(-1.08, -.95);
  const stool = v(2.23, 2.90);
  const left = [v(.3, 2.8), v(.3, .8), v(.95, .2), v(.95, -1.75)];
  const right = [v(3.95, 2.75), v(3.95, -.1)];
  /** Where Priyanka stands to work each part, what she faces, and the way there from her stool. */
  const workSpots: Record<Part, { at: THREE.Vector2; face: THREE.Vector2; via: readonly THREE.Vector2[] }> = {
    splitter: { at: v(-1.5, -1.95), face: v(-1.5, backZ), via: [...left, v(-.4, -1.9)] },
    journal: { at: v(.1, -1.9), face: v(.1, backZ), via: left },
    diverter: { at: v(1.25, -2.0), face: v(1.25, backZ), via: left },
    context: { at: v(4.6, -1.85), face: v(4.8, backZ), via: [...right, v(3.95, -1.45)] },
    rollout: { at: v(5.15, -.3), face: v(5.0, rollZ), via: right },
    feed: { at: v(4.7, 1.1), face: v(feedX, feedZ), via: [right[0]] },
  };
  const seat: Stop = { at: stool, face: v(2.23, 1.9), activity: "sit", seconds: [30, 50], seat: .67 };
  const morganRound: Stop[] = [
    { at: morganSpot, face: queueFace, activity: "stand", seconds: [8, 14] },
    { at: morganSpot, face: deskFace, activity: "type", seconds: [5, 8] },
  ];
  const morgan = residents[0] ? new Routine(residents[0], morganRound, 0, 11) : null;
  const priyanka = residents[1] ? new Routine(residents[1], [seat], 0, 23) : null;
  const priyankaBody = residents[1]?.person;
  let clock = 0;
  /** Priyanka's errand: out to a part, work it, back to her stool. */
  let errand: { part: Part; phase: "out" | "work" | "back"; until: number; since: number } | null = null;
  /** Morgan's beat about the latest move: talk to the front guest, look up at the engine, or take the desk phone. */
  let beat: { kind: "talk" | "look" | "phone"; until: number; face: THREE.Vector2 } | null = null;
  const near = (body: THREE.Object3D | undefined, at: THREE.Vector2) => !body || Math.hypot(body.position.x - at.x, body.position.z - at.y) < .2;
  /** A part's swing (the rollout lever) waits until she is there to pull it. */
  let leverPending: number | null = null;

  function startErrand(part: Part) {
    errand = { part, phase: "out", until: clock + 14, since: clock };
  }

  // ---- State ----------------------------------------------------------------------------------------------------------
  let state: EngineScene | null = null;
  let latestId = -1;
  let wheelTarget = 0, rollTarget = 0, leverTarget = .5, drainUntil = 0, last = 0;
  let talkFor = 0;
  const partLamp = (part: Part, worker?: Worker): Lamp => part === "splitter" ? branches[worker ?? "parking"].lamp
    : ({ journal: journalLamp, diverter: diverterLamp, context: contextLamp, rollout: rolloutLamp, feed: feedLamp } as Record<Exclude<Part, "splitter">, Lamp>)[part];

  function apply(next: EngineScene | null) {
    state = next;
    const gauges = next?.gauges;
    drawFrame(next?.day ?? "Idle");
    for (const worker of ["seat", "parking", "accessibility"] as const) {
      const reading = gauges?.workers[worker] ?? { text: "OPEN" as const, harm: false };
      drawWorker(branches[worker].dial, worker, reading.text, reading.harm);
      branches[worker].pipe.harm = reading.harm;
      branches[worker].pipe.rate = reading.text === "FAILED" ? .25 : reading.text === "WAIT" ? .1 : 1;
      branches[worker].lamp.harm = reading.harm;
    }
    intake.harm = Object.values(gauges?.workers ?? {}).some(({ harm }) => harm);
    drawLedger(gauges?.journal.keyed ?? 0, gauges?.journal.doubled ?? 0);
    coins.forEach((coin, index) => { coin.visible = index < Math.min(8, (gauges?.journal.doubled ?? 0) * 2); });
    toJournal.harm = !!gauges?.journal.doubled;
    const diverter = gauges?.diverter;
    drawBill(diverter?.bill ?? 1);
    const share = diverter && diverter.workflow + diverter.agent ? diverter.agent / (diverter.workflow + diverter.agent) : 0;
    toTank.rate = fromTank.rate = diverter?.agent ? .4 + share : 0;
    riser.rate = workflowPipe.rate = diverter?.workflow ? 1 : 0;
    toTank.harm = fromTank.harm = (diverter?.bill ?? 1) > 1.5;
    workflowPipe.harm = riser.harm = !!diverter?.stuck;
    collector.rate = diverter && diverter.workflow + diverter.agent ? 1 : .2;
    const context = gauges?.context;
    drawContext(context?.level ?? .18, !!context?.overflow, context?.flask ?? "empty");
    drawSaturday(context?.saturday ?? null);
    liquid.scale.y = Math.max(.02, (context?.level ?? .18) * tankHeight);
    liquid.position.y = tankBottom + liquid.scale.y / 2;
    liquidMaterial.color.set(context?.overflow ? "#7d6a4a" : "#8f9a72");
    spill.visible = puddle.visible = !!context?.overflow;
    toContext.harm = !!context?.overflow;
    memory.visible = context?.flask === "held";
    flaskLamp.harm = context?.flask === "lost" || context?.saturday === "lost";
    hoseFromTank.rate = context?.flask === "held" ? .5 : 0;
    const rollout = gauges?.rollout;
    drawTransfers(rollout?.transfers ?? 1, rollout?.peak ?? 1);
    drawRelease(rollout?.version ?? null, rollout?.percent ?? 0, rollout?.flag ?? "live");
    redeploySign.mesh.visible = !!rollout?.redeploy;
    rollTarget = (rollout?.percent ?? 0) / 100 * Math.PI * 3;
    const lever = rollout?.flag === "back" ? -1.1 : .5;
    rolloutLamp.harm = (rollout?.transfers ?? 1) >= 2;
    const feed = gauges?.feed;
    drawRank(feed?.rank ?? null, !!feed?.doc && feed.rank === null);
    drawDoc(feed?.doc ?? null, feed?.answer ?? null);
    feedPipe.harm = !!feed && (feed.answer === "old" || feed.answer === "none");
    indexedMaterial.emissiveIntensity = feed?.indexed ? 1.6 : 0;
    indexedMaterial.color.set(feed?.indexed ? "#3cd070" : "#26302a");
    const latest = next?.latest;
    if (latest && latest.id !== latestId) {
      const first = latestId === -1 && !next?.reviewing && (next?.day ?? "") !== "Today";
      latestId = latest.id;
      const target = partLamp(latest.part, latest.worker);
      target.flashUntil = performance.now() + 1600;
      target.harm = latest.harm;
      if (latest.part === "diverter") wheelTarget = latest.route === "workflow" ? -.9 : latest.route === "agent" || latest.route === "rollout" ? .9 : 0;
      if (latest.part === "context" && (latest.route === "drain" || latest.route === "status")) drainUntil = performance.now() + 2400;
      // The people: by hand every move sends Priyanka to its part; on a day she takes the next one once she is back.
      if (!first && (next?.reviewing || !errand)) startErrand(latest.part);
      if (latest.doubled) beat = { kind: "phone", until: clock + 6, face: deskFace };
      else if (latest.harm) { beat = { kind: "talk", until: clock + 6, face: queueFace }; talkFor = clock + 6; }
      else if (latest.correct) beat = { kind: "look", until: clock + 2.5, face: v(partPoint[latest.part][0], partPoint[latest.part][2]) };
      if (latest.part === "rollout" && lever !== leverTarget) leverPending = lever;
      else leverTarget = lever;
    } else if (!latest) {
      latestId = -1;
      leverTarget = lever;
      leverPending = null;
    } else if (leverPending === null) leverTarget = lever;
    const shown = Math.min(queue.length, gauges?.queue ?? 0);
    queue.forEach((guest, index) => {
      const show = index < shown;
      if (show && !guest.shown) guest.actor.person.position.set(slotOf(index).x, floor, slotOf(index).y + 2.2);
      guest.shown = show;
      guest.actor.person.visible = show;
    });
  }
  apply(null);

  function peopleUpdate(delta: number, time: number) {
    clock += delta;
    // Priyanka: out to the part, work it (the lever swings once she's there), back to her stool.
    if (priyanka) {
      if (errand) {
        const spot = workSpots[errand.part];
        if (errand.phase === "out") {
          priyanka.send({ at: spot.at, face: spot.face, via: spot.via, activity: "work", seconds: [3, 3] });
          if (near(priyankaBody, spot.at) || clock - errand.since > 12) { errand.phase = "work"; errand.until = clock + 3.2; }
        } else if (errand.phase === "work") {
          if (leverPending !== null && errand.part === "rollout") { leverTarget = leverPending; leverPending = null; }
          if (errand.part === "context") drainUntil = Math.max(drainUntil, performance.now() + 300);
          if (clock > errand.until) { errand.phase = "back"; errand.since = clock; }
        } else {
          priyanka.send({ ...seat, via: [...spot.via].reverse() });
          if (near(priyankaBody, stool) || clock - errand.since > 14) { errand = null; priyanka.release(clock); }
        }
      } else priyanka.send(seat);
      const working = errand?.phase === "work" && priyanka.settled;
      priyanka.update(delta, time, clock, working ? (actor) => { actor.walk(0, 0); if (errand!.part === "journal") actor.work(time * 3.4, "general"); else actor.act("Interact"); } : undefined);
    } else if (leverPending !== null) { leverTarget = leverPending; leverPending = null; }
    // Morgan: talk to the front guest, look up at the engine, or take the desk phone.
    if (morgan) {
      if (beat && clock < beat.until) morgan.send({ at: morganSpot, face: beat.face, activity: beat.kind === "talk" ? "talk" : beat.kind === "phone" ? "type" : "stand", seconds: [4, 4] });
      else { beat = null; morgan.release(clock); }
      morgan.update(delta, time, clock, beat && clock < beat.until ? (beat.kind === "talk" ? "talk" : beat.kind === "phone" ? "type" : "stand") : undefined);
    }
    // The line: each guest walks to their place; the front one steps up to Morgan while she talks to them.
    queue.forEach((guest, index) => {
      if (!guest.shown) return;
      const body = guest.actor.person;
      const target = index === 0 && clock < talkFor ? v(-.72, .32) : slotOf(index);
      const dx = target.x - body.position.x, dz = target.y - body.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > .03) {
        const step = Math.min(distance, delta * .9);
        body.position.x += dx / distance * step;
        body.position.z += dz / distance * step;
        body.rotation.y = Math.atan2(dx, dz);
        guest.actor.walk(time * 6.5 + index, 1);
      } else {
        const want = index === 0 && clock < talkFor ? Math.atan2(morganSpot.x - body.position.x, morganSpot.y - body.position.z) : Math.PI + .25;
        body.rotation.y += Math.atan2(Math.sin(want - body.rotation.y), Math.cos(want - body.rotation.y)) * Math.min(1, delta * 4);
        if (index === 0 && clock < talkFor) guest.actor.act("Idle_Talking_Loop"); else guest.actor.walk(0, 0);
      }
    });
  }

  /** Where the camera looks: the settings page's part, the part the item in front of the learner reaches, the part the
   *  latest move went through (while its result is read, and on a day), else the whole frame. */
  const focusPoint = new THREE.Vector3();
  const overview = new THREE.Vector3(1.35, 1.6, -2.75);
  const focusPart = (): Part | null => state?.view
    ?? (state?.overview ? null : (state?.current && !state.reviewing ? state.current : null) ?? state?.latest?.part ?? state?.current ?? null);
  function focus(): THREE.Vector3 {
    const part = focusPart();
    return part ? focusPoint.set(...partPoint[part]) : focusPoint.copy(overview);
  }

  return {
    set: (next: EngineScene | null) => apply(next),
    focus,
    // Closer while a move's result is read by hand, so the part and the tag held over it fill the freed space.
    // Closer while a result is read, so the part's dial and its tag are legible; not on a phone, where the tag would leave the frame.
    get zoom() { return focusPart() ? (state?.reviewing && !state.overview && !state.view && (typeof window === "undefined" || window.innerWidth > 700) ? 2.1 : 1.6) : 1.05; },
    drivesResidents: residents.length >= 2,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      peopleUpdate(delta, time);
      const now = performance.now();
      const running = !!state;
      for (const flow of pipes) {
        const rate = running ? flow.rate : .15;
        flow.texture.offset.y -= delta * flow.speed * rate;
        flow.material.color.set(flow.harm ? "#ff7a6a" : rate < .05 ? "#7d7368" : "#ffffff");
        flow.material.emissive.set(flow.harm ? alarm : "#ffb347");
        flow.material.emissiveIntensity = flow.harm ? .55 + Math.sin(time * 6) * .2 : .18;
      }
      drainPipe.rate = now < drainUntil ? 1.5 : 0;
      drainWheel.rotation.z += now < drainUntil ? delta * 4 : 0;
      for (const item of lamps) {
        const flashing = now < item.flashUntil;
        item.material.emissive.set(item.harm ? "#ff3b24" : flashing ? "#ffe08a" : "#ffb020");
        item.material.emissiveIntensity = flashing ? 2.2 + Math.sin(time * 14) * .6 : item.harm ? 1.4 + Math.sin(time * 7) * .6 : running ? .55 : .15;
      }
      stuckLamp.harm = !!state?.gauges.diverter.stuck;
      wheel.rotation.z += (wheelTarget - wheel.rotation.z) * Math.min(1, delta * 4);
      rollWheel.rotation.z += (rollTarget - rollWheel.rotation.z) * Math.min(1, delta * 2);
      lever.rotation.z += (leverTarget - lever.rotation.z) * Math.min(1, delta * 5);
      const agent = state?.gauges.diverter.agent ?? 0;
      paddle.rotation.y += delta * (agent ? 2 + Math.min(6, agent / 40) : .2);
      memoryMaterial.emissiveIntensity = memory.visible ? .6 + Math.sin(time * 2) * .2 : 0;
      if (spill.visible) spill.scale.y = 1.9 + Math.sin(time * 5) * .05;
      if (redeploySign.mesh.visible) (redeploySign.mesh.material as THREE.MeshBasicMaterial).color.setScalar(.75 + Math.sin(time * 5) * .25);
    },
  };
}
