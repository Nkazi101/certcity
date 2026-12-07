// The Pageant's platform engineering bay as a live-sound mixing console (components/console-desk.tsx drives it through
// RoomReaction.console; the logic is lib/missions/fleet-console.ts). A matte-black mixing desk stands on the bay's right,
// its control surface tilted toward the camera: eight channel strips, one per agent of the fleet, each with an input
// knob, an insert button, a bus button in the strip's colour, a send knob, an automation button and a fader with a
// coloured cap; the control the strip is set to glows. On the right sits the master section (three managed-settings
// buttons and two white faders) with the talkback mic. Behind the surface a meter bridge carries green/amber/red LED
// meters that bounce with each strip's traffic, white scribble-strip names, and an incident lamp above every channel.
// Behind the console is the stage: a setlist screen showing the pull request queue against what people can read and the
// incidents so far; the live PA stack labelled PRODUCTION, which turns red when a migration plays through it; eight
// music stands for the fan-out agents, three knocked red when agents overwrite each other; and the stage door to the
// outside where leaked secrets pile up. In front of the console, crates stack up for work wrongly blocked or let through
// and for runaway runs; to its right the MCP rack shows servers waiting for review (amber) and unreviewed servers that
// joined (red). Static frames go into the room (batched); everything that changes goes into the scene.
// The two people work the mission (drivesResidents): Reese, the platform lead, walks to the operator's spot in front of
// the lit strip and reaches for the control chosen (the master to her right, the talkback mic, where she talks into it);
// Kai, the security engineer, walks to wherever a security harm lands (the PA, the stage door, the MCP rack) and looks it
// over; on the quiet weekend both leave the bay and the console runs alone. `consolePoint` gives the desk's places in room
// coordinates for the answer labels (components/missions/room-answers.tsx) and the camera.
// Clear of the workshop's furniture: the long desk (x ±3.05, z −0.05…1.55), the stations on it, the back-wall panels
// (z −4.02, x −3.81…3.51), the equipment block (x −2.44…1.98, z −3.72…−2.71), the shelf (x 4.05…6.35, z −2.91…−2.19),
// and Reese and Kai at (−1.6, 1.98) and (2.5, 1.8). Everything here sits at x ≥ 3.35.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import type { RoomReaction } from "./room-reactions";
import { Routine } from "./routine";
import type { Activity, Stop } from "./routine";
import type { ConsoleScene, Incident, Route } from "../missions/fleet-console";

export type { ConsoleScene };

const floor = .31;
const desk = { x: 5.3, y: 1.0, z: 1.25, width: 3.9, depth: 1.3, tilt: .2 };
const stripWidth = .35;
const stripX = (index: number) => -1.675 + index * stripWidth;
/** Rows of a strip, in the surface's local z (back is negative). */
const rows: Record<Exclude<Route, "master" | "talkback">, number> = { input: -.44, insert: -.3, bus: -.16, send: -.02, automation: .12 };
const fader = { back: .24, front: .52 };
const master = { x0: 1.05, x1: 1.85 };
const bridge = { z: .55, y0: 1.12, y1: 1.98 };
const stage = { x: 5.6, z: -1.2, width: 4.2, depth: 1.7, top: .76 };
const screen = { x: 5.9, y: 2.4, z: -1.9, width: 2.6, height: 1.4 };
const pa = { x: 3.95, z: -1.45 };
const door = { x: 7.58, z: -1.2 };
const rack = { x: 7.62, z: 1.25 };
const cases = { unread: 4.1, duplicates: 5.3, z: 2.78 };
const colours = { black: "#121315", panel: "#1b1d21", line: "#33363d", white: "#f2f2ee", green: "#38d36b", amber: "#ffb52e", red: "#ff3b30", dim: "#24272b" };
const segments = 12;

/** A control on the console in room coordinates, for the answer labels and the camera: a strip's control (channel 1–8),
 *  the master section or the talkback mic, `lift` metres above it. The deck is tilted toward the camera by `desk.tilt`. */
export function consolePoint(channel: number, route: Route, lift = .25): [number, number, number] {
  const local = route === "master" ? [1.45, .05, -.44] : route === "talkback" ? [1.0, .49, -.43]
    : [stripX(Math.min(8, Math.max(1, channel)) - 1) - .03, .05, rows[route]];
  const [x, y, z] = local, c = Math.cos(desk.tilt), s = Math.sin(desk.tilt);
  return [desk.x + x, desk.y + y * c - z * s + lift, desk.z + y * s + z * c];
}

function canvasPlane(width: number, height: number, pixelsWide: number, pixelsHigh: number) {
  const canvas = document.createElement("canvas");
  canvas.width = pixelsWide;
  canvas.height = pixelsHigh;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, transparent: true }));
  return { canvas, texture, mesh, g: canvas.getContext("2d")! };
}

const glowMaterial = (color: string) => new THREE.MeshStandardMaterial({ color: "#2a2c30", emissive: color, emissiveIntensity: 0, roughness: .5 });

export function buildConsoleRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const matte = kit.material(colours.black);
  const panel = kit.material(colours.panel);
  const steel = kit.material("#3a3d43");
  const signWhite: [string, string] = [colours.black, colours.white];
  const signRed: [string, string] = ["#b3121b", "#fff4ee"];

  // ---- The console: pedestal, tilted surface, side cheeks ----------------------------------------------------------
  kit.box(room, [desk.x, .61, desk.z + .05], [desk.width, .6, 1.12], matte, true);
  for (const side of [-1, 1]) kit.box(room, [desk.x + side * (desk.width / 2 + .04), .95, desk.z], [.08, .34, 1.34], kit.material("#5a4632"), true);
  const deck = kit.group(room, [desk.x, desk.y, desk.z]);
  deck.rotation.x = desk.tilt;
  kit.box(deck, [0, 0, 0], [desk.width, .06, desk.depth], panel, true);
  // Fader tracks and strip dividers (static, batched).
  for (let index = 0; index < 8; index += 1) {
    kit.box(deck, [stripX(index), .034, (fader.back + fader.front) / 2], [.016, .01, fader.front - fader.back + .04], kit.material("#08090a"));
  }
  for (const x of [1.4, 1.6]) kit.box(deck, [x, .034, .27], [.018, .01, .54], kit.material("#08090a"));

  // Everything on the surface that changes lives in a twin group in the scene.
  const live = new THREE.Group();
  live.position.set(desk.x, desk.y, desk.z);
  live.rotation.x = desk.tilt;
  scene.add(live);

  // The surface's printing: strip panels, row labels, the master's legends.
  const surface = canvasPlane(desk.width - .1, desk.depth - .1, 2048, 648);
  surface.mesh.rotation.x = -Math.PI / 2;
  surface.mesh.position.y = .032;
  live.add(surface.mesh);
  {
    const { g, canvas } = surface;
    const px = (x: number) => (x + (desk.width - .1) / 2) / (desk.width - .1) * canvas.width;
    const py = (z: number) => (z + (desk.depth - .1) / 2) / (desk.depth - .1) * canvas.height;
    g.fillStyle = colours.black; g.fillRect(0, 0, canvas.width, canvas.height);
    for (let index = 0; index < 8; index += 1) {
      const left = px(stripX(index) - stripWidth / 2);
      g.fillStyle = index % 2 ? "#17191c" : "#1c1e22"; g.fillRect(left + 2, 0, px(stripWidth) - px(0) - 4, canvas.height);
      g.fillStyle = "#8c9098"; g.font = "bold 22px 'Arial Narrow', Arial, sans-serif"; g.textAlign = "center";
      for (const [name, z] of [["SIGN-IN", rows.input], ["GATE", rows.insert], ["OWN COPY", rows.bus], ["REVIEW", rows.send], ["AUTO JOBS", rows.automation]] as const) g.fillText(name, px(stripX(index)) + 62, py(z) + 8);
      g.fillStyle = colours.white; g.font = "bold 34px 'Arial Narrow', Arial, sans-serif";
      g.fillText(String(index + 1), px(stripX(index)) - 58, py(fader.front) - 6);
      // Fader scale ticks.
      g.fillStyle = "#5c6068";
      for (let tick = 0; tick <= 6; tick += 1) g.fillRect(px(stripX(index)) + 22, py(fader.back + tick * (fader.front - fader.back) / 6) - 1, 18, 3);
    }
    g.fillStyle = "#202329"; g.fillRect(px(master.x0), 0, px(master.x1) - px(master.x0), canvas.height);
    g.strokeStyle = colours.white; g.lineWidth = 3; g.strokeRect(px(master.x0) + 6, 6, px(master.x1) - px(master.x0) - 12, canvas.height - 12);
    g.fillStyle = colours.white; g.font = "bold 30px 'Arial Narrow', Arial, sans-serif"; g.textAlign = "center";
    g.fillText("MASTER · EVERY MACHINE", px((master.x0 + master.x1) / 2), py(-.55) + 4);
    g.font = "bold 22px 'Arial Narrow', Arial, sans-serif";
    g.fillText("SERVERS", px(1.28), py(-.36)); g.fillText("TELEMETRY", px(1.64), py(-.36));
    g.fillText("TALKBACK", px(1.22), py(-.02));
    g.fillText("L", px(1.4), py(.58)); g.fillText("R", px(1.6), py(.58));
    surface.texture.needsUpdate = true;
  }

  const knob = new THREE.CylinderGeometry(.04, .046, .05, 18);
  const button = new THREE.BoxGeometry(.075, .03, .055);
  const capGeometry = new THREE.BoxGeometry(.1, .05, .05);
  const ledGeometry = new THREE.SphereGeometry(.018, 10, 8);

  // Each strip's controls: two knobs and three buttons, the strip's fader cap and its status LED.
  const strips = Array.from({ length: 8 }, (_, index) => {
    const x = stripX(index);
    const controls = {} as Record<keyof typeof rows, THREE.Mesh>;
    for (const route of Object.keys(rows) as (keyof typeof rows)[]) {
      const isKnob = route === "input" || route === "send";
      const mesh = new THREE.Mesh(isKnob ? knob : button, glowMaterial(colours.white));
      mesh.position.set(x - .03, isKnob ? .06 : .05, rows[route]);
      live.add(mesh);
      controls[route] = mesh;
    }
    const cap = new THREE.Mesh(capGeometry, new THREE.MeshStandardMaterial({ color: "#cfd2d6", roughness: .45 }));
    cap.position.set(x, .06, fader.front);
    live.add(cap);
    const led = new THREE.Mesh(ledGeometry, glowMaterial(colours.green));
    led.position.set(x + .1, .05, -.56);
    live.add(led);
    return { x, controls, cap, led, faderAt: fader.front, faderTo: fader.front, level: 0, incident: false, flashUntil: 0 };
  });
  // Two lamps: the server allowlist and telemetry, the two things this fleet's managed settings carry.
  const masterLamps = [1.28, 1.64].map((x) => {
    const mesh = new THREE.Mesh(button, glowMaterial(colours.green));
    mesh.position.set(x, .05, -.44);
    live.add(mesh);
    return mesh;
  });
  const talkback = new THREE.Mesh(button, glowMaterial(colours.amber));
  talkback.position.set(1.22, .05, -.1);
  live.add(talkback);
  const masterCaps = [1.4, 1.6].map((x) => {
    const mesh = new THREE.Mesh(capGeometry, new THREE.MeshStandardMaterial({ color: "#f4f4f0", roughness: .4 }));
    mesh.position.set(x, .06, .2);
    live.add(mesh);
    return mesh;
  });
  // The talkback gooseneck mic (static).
  kit.cylinder(deck, [1.0, .1, -.3], .05, .14, steel);
  {
    const neck = kit.box(deck, [1.0, .3, -.36], [.025, .38, .025], steel);
    neck.rotation.x = -.35;
    kit.box(deck, [1.0, .49, -.43], [.06, .08, .06], matte, true);
  }

  // ---- The meter bridge: LED meters, scribble strips, incident lamps -------------------------------------------------
  kit.box(room, [desk.x, (bridge.y0 + bridge.y1) / 2, bridge.z], [desk.width, bridge.y1 - bridge.y0, .1], matte, true);
  const meterColumns = [...Array.from({ length: 8 }, (_, index) => desk.x + stripX(index)), desk.x + 1.4, desk.x + 1.6];
  const meter = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), meterColumns.length * segments);
  {
    const matrix = new THREE.Matrix4();
    const off = new THREE.Color(colours.dim);
    meterColumns.forEach((x, column) => {
      for (let segment = 0; segment < segments; segment += 1) {
        matrix.compose(new THREE.Vector3(x, bridge.y0 + .1 + segment * .042, bridge.z + .056), new THREE.Quaternion(), new THREE.Vector3(.13, .03, .01));
        meter.setMatrixAt(column * segments + segment, matrix);
        meter.setColorAt(column * segments + segment, off);
      }
    });
    meter.instanceMatrix.needsUpdate = true;
  }
  scene.add(meter);
  const segmentColour = Array.from({ length: segments }, (_, segment) => new THREE.Color(segment < 8 ? colours.green : segment < 10 ? colours.amber : colours.red));
  const offColour = new THREE.Color(colours.dim);

  const names = canvasPlane(desk.width - .1, .14, 2048, 74);
  names.mesh.position.set(desk.x, bridge.y1 - .1, bridge.z + .056);
  scene.add(names.mesh);
  let namesDrawn = "";
  function drawNames(list: readonly { name: string; colour: string }[]) {
    const key = list.map(({ name }) => name).join("|");
    if (key === namesDrawn) return;
    namesDrawn = key;
    const { g, canvas } = names;
    g.fillStyle = "#e9e7df"; g.fillRect(0, 0, canvas.width, canvas.height);
    const px = (x: number) => (x + (desk.width - .1) / 2) / (desk.width - .1) * canvas.width;
    g.textAlign = "center"; g.font = "bold 30px 'Arial Narrow', Arial, sans-serif";
    list.forEach(({ name, colour }, index) => {
      g.fillStyle = colour; g.fillRect(px(stripX(index) - stripWidth / 2) + 6, 0, px(stripWidth) - px(0) - 12, 10);
      g.fillStyle = "#141414"; g.fillText(name, px(stripX(index)), 54);
    });
    g.fillStyle = "#141414"; g.fillText("MASTER", px(1.5), 54);
    names.texture.needsUpdate = true;
  }
  drawNames(["SESSIONS", "TRIAGE", "BUILDS", "BIG CHANGES", "PULL REQUESTS", "NIGHT JOBS", "TEAM SETUPS", "LAPTOPS"].map((name, index) => ({ name, colour: ["#e5484d", "#f5a524", "#f2d03b", "#46c26f", "#33b5c9", "#4f7cff", "#a46bf0", "#ef5fa7"][index] })));

  const beaconGeometry = new THREE.SphereGeometry(.075, 14, 10);
  const beacons = Array.from({ length: 8 }, (_, index) => {
    const x = desk.x + stripX(index);
    kit.box(room, [x, bridge.y1 + .03, bridge.z], [.12, .06, .12], steel);
    const lamp = new THREE.Mesh(beaconGeometry, glowMaterial(colours.red));
    lamp.position.set(x, bridge.y1 + .13, bridge.z);
    lamp.castShadow = false;
    scene.add(lamp);
    return lamp;
  });
  kit.sign(room, "FLEET CONSOLE", [desk.x + 1.5, bridge.y1 + .2, bridge.z + .02], .8, signWhite);

  // ---- The stage, the setlist screen, the PA, the fan-out stands and the stage door -------------------------------
  kit.box(room, [stage.x, (floor + stage.top) / 2, stage.z], [stage.width, stage.top - floor, stage.depth], kit.material("#2a2420"), true);
  kit.box(room, [stage.x, stage.top - .01, stage.z], [stage.width - .06, .02, stage.depth - .06], kit.material("#3b3029"));
  kit.box(room, [stage.x, .5, stage.z + stage.depth / 2 + .01], [stage.width, .3, .02], matte);
  for (const x of [screen.x - screen.width / 2 - .05, screen.x + screen.width / 2 + .05]) kit.box(room, [x, (stage.top + screen.y + screen.height / 2) / 2, screen.z - .03], [.08, screen.y + screen.height / 2 - stage.top, .08], steel);
  kit.box(room, [screen.x, screen.y, screen.z - .05], [screen.width + .1, screen.height + .1, .05], matte);
  const setlist = canvasPlane(screen.width, screen.height, 1200, 646);
  setlist.mesh.position.set(screen.x, screen.y, screen.z);
  scene.add(setlist.mesh);

  // The live PA stack: PRODUCTION.
  for (const [y, h] of [[stage.top + .3, .6], [stage.top + .91, .6]] as const) kit.box(room, [pa.x, y, pa.z], [.66, h, .5], matte, true);
  const grilleMaterial = new THREE.MeshStandardMaterial({ color: "#2c2f33", emissive: colours.red, emissiveIntensity: 0, roughness: .8 });
  for (const y of [stage.top + .3, stage.top + .91]) {
    const grille = new THREE.Mesh(new THREE.PlaneGeometry(.56, .5), grilleMaterial);
    grille.position.set(pa.x, y, pa.z + .255);
    scene.add(grille);
  }
  const paBeacon = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, .16, 14), glowMaterial(colours.red));
  paBeacon.position.set(pa.x, stage.top + 1.31, pa.z);
  paBeacon.castShadow = false;
  scene.add(paBeacon);
  kit.sign(room, "LIVE PA · PRODUCTION", [pa.x, stage.top + 1.6, pa.z + .1], .95, signRed);

  // Eight music stands for the fan-out agents.
  const standGeometry = new THREE.BoxGeometry(.24, .17, .02);
  const stands = Array.from({ length: 8 }, (_, index) => {
    const x = 4.75 + index * .32;
    kit.box(room, [x, stage.top + .28, -.62], [.025, .56, .025], steel);
    kit.box(room, [x, stage.top + .01, -.62], [.18, .02, .18], steel);
    const sheet = new THREE.Mesh(standGeometry, new THREE.MeshStandardMaterial({ color: "#d8d2c2", emissive: "#000000", roughness: .7 }));
    sheet.position.set(x, stage.top + .62, -.6);
    sheet.rotation.x = -.45;
    scene.add(sheet);
    return sheet;
  });
  kit.sign(room, "BIG CHANGES · ONE SCORE EACH", [5.87, .5, stage.z + stage.depth / 2 + .025], 1.4, signWhite);

  // The stage door to the outside, facing the camera's side, and the pile of what leaked through it.
  for (const dz of [-.55, .55]) kit.box(room, [door.x, stage.top + .95, door.z + dz], [.1, 1.9, .1], steel);
  kit.box(room, [door.x, stage.top + 1.93, door.z], [.12, .1, 1.22], steel);
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.8), new THREE.MeshBasicMaterial({ color: "#f6efe0", toneMapped: false, transparent: true, opacity: .55 }));
  doorGlow.position.set(door.x + .02, stage.top + .92, door.z);
  doorGlow.rotation.y = Math.PI / 2;
  scene.add(doorGlow);
  const doorSign = kit.group(room, [door.x + .07, stage.top + 2.12, door.z], Math.PI / 2);
  kit.sign(doorSign, "OUTSIDE THE ORG", [0, 0, 0], 1.1, signRed);
  const leakGeometry = new THREE.BoxGeometry(.3, .012, .22);
  const leakMaterial = new THREE.MeshStandardMaterial({ color: "#e23b2e", emissive: "#ff3b24", emissiveIntensity: .4 });
  const leaks = Array.from({ length: 10 }, (_, index) => {
    const sheet = new THREE.Mesh(leakGeometry, leakMaterial);
    sheet.position.set(door.x - .25 + (index % 2) * .06, stage.top + .01 + index * .014, door.z - .15 + (index % 3) * .12);
    sheet.rotation.y = index * .7;
    sheet.visible = false;
    scene.add(sheet);
    return sheet;
  });

  // ---- In front of the console: road cases for unread and duplicate pull requests ----------------------------------
  const caseGeometry = new THREE.BoxGeometry(.56, .17, .38);
  const stacks = (["unread", "duplicates"] as const).map((which) => {
    const x = cases[which];
    kit.box(room, [x, floor + .02, cases.z], [.66, .04, .48], steel);
    kit.sign(room, which === "unread" ? "BLOCKED / LET THROUGH" : "RUNAWAY RUNS", [x, floor + .14, cases.z + .3], 1.0, signWhite);
    const material = new THREE.MeshStandardMaterial({ color: which === "unread" ? "#2b2e33" : "#3a2b2b", roughness: .6, emissive: "#ff3b24", emissiveIntensity: .12 });
    return Array.from({ length: 6 }, (_, index) => {
      const box = new THREE.Mesh(caseGeometry, material);
      box.position.set(x + (index % 2 ? .02 : -.02), floor + .13 + index * .18, cases.z);
      box.visible = false;
      scene.add(box);
      return box;
    });
  });

  // ---- The MCP rack to the console's right --------------------------------------------------------------------------
  kit.box(room, [rack.x, .86, rack.z], [.4, 1.1, .56], matte, true);
  const rackSign = kit.group(room, [rack.x + .205, 1.5, rack.z], Math.PI / 2);
  kit.sign(rackSign, "MCP RACK", [0, 0, 0], .55, signWhite);
  const unitGeometry = new THREE.BoxGeometry(.02, .1, .44);
  const units = Array.from({ length: 7 }, (_, index) => {
    const unit = new THREE.Mesh(unitGeometry, glowMaterial(colours.green));
    unit.position.set(rack.x + .205, .45 + index * .14, rack.z);
    scene.add(unit);
    return unit;
  });

  // ---- The flying token -----------------------------------------------------------------------------------------------
  const token = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, .12), new THREE.MeshBasicMaterial({ color: colours.white, toneMapped: false }));
  token.visible = false;
  token.castShadow = false;
  scene.add(token);
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const targets: Record<Incident, readonly [number, number, number]> = {
    production: [pa.x, stage.top + .7, pa.z + .3], leak: [door.x - .2, stage.top + .3, door.z], overwrite: [5.87, stage.top + .7, -.6],
    queue: [cases.unread, .9, cases.z], duplicates: [cases.duplicates, .9, cases.z], server: [rack.x + .2, 1.1, rack.z], dark: [desk.x + 1.0, bridge.y0 + .4, bridge.z + .1],
  };

  let state: ConsoleScene | null = null;
  let tokenId = -1;
  let along = 1;
  let last = 0;
  let screenDrawn = "";
  /** A new token arrived since the people last reacted to one. */
  let fresh = false;

  function drawScreen(current: ConsoleScene | null) {
    const key = JSON.stringify([current?.title, current?.queue, current?.incidents]);
    if (key === screenDrawn) return;
    screenDrawn = key;
    const { g, canvas } = setlist;
    g.fillStyle = "#07080a"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = colours.white; g.font = "bold 52px 'Arial Narrow', Arial, sans-serif"; g.textAlign = "left";
    g.fillText(current?.title ?? "SETLIST · THE FLEET", 36, 66);
    g.fillStyle = "#ffffff33"; g.fillRect(36, 84, canvas.width - 72, 3);
    // Left: the pull request queue against what people read.
    const queue = current?.queue;
    g.font = "bold 36px 'Arial Narrow', Arial, sans-serif"; g.fillStyle = "#c9ccd2";
    g.fillText("PULL REQUESTS", 36, 140);
    const barX = 36, barWidth = 520, scale = barWidth / 70;
    const opened = queue?.opened ?? 0, read = queue?.read ?? 0;
    g.fillStyle = "#24272b"; g.fillRect(barX, 165, barWidth, 56); g.fillRect(barX, 250, barWidth, 56);
    g.fillStyle = queue && queue.mode !== "advisory" && queue.mode !== "none" ? colours.red : colours.amber; g.fillRect(barX, 165, opened * scale, 56);
    g.fillStyle = colours.green; g.fillRect(barX, 250, read * scale, 56);
    g.fillStyle = colours.white; g.fillRect(barX + read * scale - 3, 150, 6, 170);
    g.font = "bold 34px 'Arial Narrow', Arial, sans-serif"; g.fillStyle = "#07080a";
    if (opened) g.fillText(`OPENED ${opened}`, barX + 12, 205);
    if (read) g.fillText(`READ ${read}`, barX + 12, 290);
    const mode = queue?.mode ?? "none";
    const [word, colour] = mode === "advisory" ? ["AI REVIEW ADVISORY · NOTHING MERGED UNREAD", colours.green]
      : mode === "blocked" ? ["REQUIRED CHECK · CORRECT PRs BLOCKED", colours.red]
      : mode === "unread" ? [`MERGED UNREAD · ${Math.max(0, opened - read)}`, colours.red] : ["NO QUEUE READING YET", "#8c9098"];
    g.fillStyle = colour; g.font = "bold 30px 'Arial Narrow', Arial, sans-serif"; g.fillText(word, 36, 360);
    // Right: the incidents so far, only those that happened (a clean board says so in two words).
    const incidents = current?.incidents;
    const lines = ([["PRODUCTION HIT", incidents?.production ?? 0], ["SECRETS OUT", incidents?.leak ?? 0], ["OVERWRITES", incidents?.overwrite ?? 0],
      ["BLOCKED / LET THROUGH", incidents?.queue ?? 0], ["RUNAWAY RUNS", incidents?.duplicates ?? 0], ["UNREVIEWED SERVERS", incidents?.server ?? 0], ["DARK LAPTOPS", incidents?.dark ?? 0]] as [string, number][])
      .filter(([, count]) => count > 0);
    g.font = "bold 34px 'Arial Narrow', Arial, sans-serif";
    if (!lines.length) {
      g.fillStyle = "#0f2416"; g.fillRect(640, 98, 524, 56);
      g.fillStyle = colours.green; g.fillText("NO INCIDENTS", 660, 140);
    }
    lines.forEach(([label, count], index) => {
      const y = 140 + index * 66;
      g.fillStyle = "#3a0f0f"; g.fillRect(640, y - 42, 524, 56);
      g.fillStyle = colours.red; g.fillText(label, 660, y);
      g.textAlign = "right"; g.fillStyle = "#ffffff"; g.fillText(String(count), 1148, y); g.textAlign = "left";
    });
    g.fillStyle = "#ffffff55"; g.font = "28px 'Arial Narrow', Arial, sans-serif";
    g.fillText("Every agent is a channel. The master covers every machine.", 36, 600);
    setlist.texture.needsUpdate = true;
  }

  function apply(next: ConsoleScene | null) {
    state = next;
    if (next) drawNames(next.strips.map(({ name, colour }) => ({ name, colour })));
    drawScreen(next);
    strips.forEach((strip, index) => {
      const data = next?.strips[index];
      for (const [route, mesh] of Object.entries(strip.controls)) {
        const material = mesh.material as THREE.MeshStandardMaterial;
        const on = data?.set === route;
        material.color.set(on ? "#3a3d42" : "#2a2c30");
        material.emissive.set(on ? (data?.lamp === "bad" ? colours.red : data?.colour ?? colours.white) : colours.white);
        material.emissiveIntensity = on ? 1.6 : .04;
      }
      (strip.cap.material as THREE.MeshStandardMaterial).color.set(data?.colour ?? "#cfd2d6");
      strip.level = data?.level ?? 0;
      strip.faderTo = fader.front - (data ? Math.max(.12, data.level) : .1) * (fader.front - fader.back);
      strip.incident = !!data?.incident;
    });
    const managed = !!next?.master.managed;
    // The servers lamp follows the team-setups strip, the telemetry lamp the laptops strip, when the master holds them.
    [6, 7].forEach((index, lamp) => {
      const data = next?.strips[index];
      (masterLamps[lamp].material as THREE.MeshStandardMaterial).emissiveIntensity = data?.set === "master" && data.lamp !== "bad" ? 1.6 : .05;
    });
    for (const cap of masterCaps) cap.position.z = managed ? .02 : .4;
    // The stands: coloured when each agent has its own bus, three red and knocked when agents overwrote each other.
    const fanout = next?.strips[3];
    const overwrote = (next?.incidents.overwrite ?? 0) > 0;
    stands.forEach((sheet, index) => {
      const material = sheet.material as THREE.MeshStandardMaterial;
      const knocked = overwrote && index >= 2 && index <= 4;
      material.color.set(knocked ? colours.red : fanout?.set === "bus" && fanout.lamp === "ok" ? ["#e5484d", "#f5a524", "#f2d03b", "#46c26f", "#33b5c9", "#4f7cff", "#a46bf0", "#ef5fa7"][index] : "#d8d2c2");
      material.emissive.set(knocked ? "#ff2a1a" : "#000000");
      material.emissiveIntensity = knocked ? .6 : 0;
      sheet.rotation.x = knocked ? -1.25 : -.45;
      sheet.rotation.z = knocked ? (index - 3) * .35 : 0;
    });
    const leaked = next?.incidents.leak ?? 0;
    leaks.forEach((sheet, index) => { sheet.visible = index < Math.min(10, leaked * 2); });
    stacks[0].forEach((box, index) => { box.visible = index < Math.min(6, (next?.incidents.queue ?? 0) * 2); });
    stacks[1].forEach((box, index) => { box.visible = index < Math.min(6, (next?.incidents.duplicates ?? 0) * 2); });
    const waiting = Math.min(3, next?.servers.waiting ?? 0);
    const unmanaged = Math.min(3, next?.servers.unmanaged ?? 0);
    units.forEach((unit, index) => {
      const material = unit.material as THREE.MeshStandardMaterial;
      const kind = index < 1 ? "approved" : index < 1 + waiting ? "waiting" : index < 1 + waiting + unmanaged ? "unmanaged" : "empty";
      unit.visible = kind !== "empty";
      material.emissive.set(kind === "approved" ? colours.green : kind === "waiting" ? colours.amber : colours.red);
      material.emissiveIntensity = 1.2;
    });
    // A new setting: the token leaves the strip for where it went.
    if (next?.last && next.last.token !== tokenId) {
      tokenId = next.last.token;
      const { channel, correct, incident } = next.last;
      const strip = strips[channel - 1];
      strip.flashUntil = performance.now() + 1600;
      live.updateMatrixWorld();
      const route = next.last.route;
      if (route === "master") from.set(1.45, .1, -.44);
      else if (route === "talkback") from.set(1.0, .49, -.43);
      else from.set(strip.x, .1, rows[route]);
      live.localToWorld(from);
      fresh = true;
      if (correct || !incident) to.set(desk.x + stripX(channel - 1), bridge.y1 + .13, bridge.z);
      else to.set(...targets[incident]);
      (token.material as THREE.MeshBasicMaterial).color.set(correct ? colours.green : colours.red);
      along = 0;
      token.position.copy(from);
      token.visible = true;
    }
    if (!next?.last) { tokenId = -1; token.visible = false; along = 1; }
  }
  apply(null);

  // ---- The people: Reese works the console, Kai goes where a security harm lands ----------------------------------------
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  /** In front of the console (its front edge is at z ≈ 1.9; the road cases start at z 2.59). */
  const frontZ = 2.3;
  const at = (x: number, activity: Activity = "work", seconds: readonly [number, number] = [6, 10]): Stop =>
    ({ at: v(x, frontZ), face: v(x, desk.z - .1), activity, seconds });
  // Round the console's left end, between it and the long desk (x ±3.05), to the floor left of the stage (x < 3.5). Kai
  // stops there, not behind the console: the meter bridge hid him from the camera (checked in the browser 2026-11-29).
  const behind = [v(3.2, 2.25)];
  const harmSpots: Partial<Record<Incident, Stop>> = {
    production: { at: v(3.15, -.3), face: v(pa.x, pa.z), via: behind, activity: "browse", seconds: [6, 6] },
    // The stage door is past the console's right end, where the rack leaves no way round: he looks from the front.
    leak: { at: v(7.0, 2.45), face: v(door.x, door.z), via: [v(3.3, 2.3)], activity: "browse", seconds: [6, 6] },
    server: { at: v(7.5, 2.2), face: v(rack.x, rack.z), via: [v(3.3, 2.3)], activity: "browse", seconds: [6, 6] },
  };
  /** Back out from beside the stage the way he went in, before his round takes him anywhere else. */
  const back: Stop = { at: v(3.2, 2.3), face: v(cases.unread, cases.z), activity: "browse", seconds: [2, 2] };
  /** Where a harm lands, for Reese to turn and look at when it isn't Kai's. */
  const harmFace: Record<Incident, THREE.Vector2> = {
    production: v(pa.x, pa.z), leak: v(door.x, door.z), overwrite: v(5.87, -.62), queue: v(cases.unread, cases.z),
    duplicates: v(cases.duplicates, cases.z), server: v(rack.x, rack.z), dark: v(desk.x + 1.0, bridge.z),
  };
  const exit: Stop = { at: v(-4.6, 2.35), face: v(-4.6, 3.2), activity: "stand", seconds: [30, 40] };
  const reeseRound: Stop[] = [
    at(desk.x + stripX(2), "work", [8, 12]),
    { at: v(6.3, frontZ), face: v(screen.x, screen.z), activity: "browse", seconds: [5, 8] },
    at(desk.x + 1.45, "work", [6, 9]),
    at(desk.x + stripX(0), "work", [6, 10]),
  ];
  const kaiRound: Stop[] = [
    { at: v(2.5, 1.8), face: v(2.5, .9), activity: "type", seconds: [9, 14] },
    { at: v(7.5, 2.2), face: v(rack.x, rack.z), activity: "browse", seconds: [6, 9] },
    // Beside the road cases, checking what has piled up (clear of Reese's spots along the console's front; in from the
    // rack along the front of the console, not through the cases).
    { at: v(2.95, 2.75), face: v(cases.unread, cases.z), via: [v(3.3, 2.3)], activity: "browse", seconds: [6, 9] },
  ];
  const reese = residents[0] ? new Routine(residents[0], reeseRound, 0, 7) : null;
  const kai = residents[1] ? new Routine(residents[1], kaiRound, 0, 19) : null;
  let clock = 0;
  /** What Reese is doing about the latest move, until when. The clock for it starts once she has walked there. */
  let beat: { kind: "reach" | "talk" | "look"; until: number; seconds: number; since: number; arrived: boolean; face?: THREE.Vector2; x: number } | null = null;
  let kaiUntil = 0;
  let kaiSince = 0;
  let kaiSpot: Stop | null = null;
  const reeseBody = residents[0]?.person;
  const kaiBody = residents[1]?.person;
  const near = (body: THREE.Object3D | undefined, x: number, z: number) => !body || Math.hypot(body.position.x - x, body.position.z - z) < .2;

  function people(delta: number, time: number) {
    clock += delta;
    if (fresh && state?.last) {
      fresh = false;
      const { channel, route, correct, incident } = state.last;
      const x = route === "master" ? desk.x + 1.45 : route === "talkback" ? desk.x + 1.0 : desk.x + stripX(channel - 1);
      const security = !correct && incident ? harmSpots[incident] : undefined;
      if (state.reviewing) {
        // By hand: she reaches for the control (at the mic she talks into it, "just telling them"), then turns to where the
        // token went; a security harm brings Kai over to look at it.
        const seconds = route === "talkback" ? 4 : 1.6;
        beat = { kind: route === "talkback" ? "talk" : "reach", until: clock + seconds, seconds, since: clock, arrived: false, x };
        if (security) { kaiSpot = security; kaiUntil = clock + 9; kaiSince = clock; }
        else if (!correct && incident) beat = { ...beat, face: harmFace[incident] };
      } else if (security && clock > kaiUntil) {
        // A day playing on the settings: Kai goes to the first security harm, and the next once he's back.
        kaiSpot = security; kaiUntil = clock + 9; kaiSince = clock;
      }
    }
    // The walk over doesn't eat the beat: it is timed from arrival (with a cap, so nobody is held forever).
    if (beat && !beat.arrived) {
      beat.until = clock + beat.seconds;
      if (near(reeseBody, beat.x, frontZ) || clock - beat.since > 8) beat.arrived = true;
    }
    if (kaiSpot && !near(kaiBody, kaiSpot.at.x, kaiSpot.at.y) && clock - kaiSince < 12) kaiUntil = Math.max(kaiUntil, clock + 6);
    const away = !!state?.away;
    const lit = state?.lit ?? null;
    if (reese) {
      if (away) reese.send(exit);
      else if (beat && (clock < beat.until || (beat.face && clock < beat.until + 4))) {
        const looking = clock >= beat.until && beat.face;
        reese.send({ at: v(beat.x, frontZ), face: looking ? beat.face! : v(beat.x, desk.z - .1), activity: "stand", seconds: [4, 4] });
      } else if (lit !== null) reese.send(at(desk.x + stripX(lit - 1), "work"));
      else if (state?.reviewing && state.last) reese.send(at(desk.x + stripX(state.last.channel - 1), "stand"));
      else { beat = null; reese.release(clock); }
      const acting = beat && clock < beat.until && reese.settled ? beat.kind : null;
      reese.update(delta, time, clock, acting === "talk" ? "talk" : acting === "reach" ? (actor) => { actor.walk(0, 0); actor.act("Interact"); } : undefined);
    }
    if (kai) {
      if (away) kai.send(exit);
      else if (kaiSpot && clock < kaiUntil) kai.send(kaiSpot);
      else if (kaiSpot && kaiSpot !== back && kaiSpot.via === behind) { kaiSpot = back; kaiSince = clock; kaiUntil = clock + 2; kai.send(back); }
      else { kaiSpot = null; kai.release(clock); }
      kai.update(delta, time, clock);
    }
  }

  /** Where the camera looks: the lit strip with the master beside it, then where the token went, the whole console else. */
  const focusPoint = new THREE.Vector3();
  function focus(): THREE.Vector3 {
    const current = state;
    if (!current) return focusPoint.set(desk.x, desk.y + .3, desk.z - .6);
    // Nobody's in: the console runs alone, and the camera follows the strip the latest event landed on.
    if (current.away) {
      if (current.lit === null) return focusPoint.set(desk.x, desk.y + .3, desk.z - .6);
      const [x, y, z] = consolePoint(current.lit, "insert", .15);
      return focusPoint.set((x + desk.x) / 2, y, z - .3);
    }
    if (current.reviewing && current.last) {
      const { channel, correct, incident } = current.last;
      const start = new THREE.Vector3(...consolePoint(channel, "insert", 0));
      const end = correct || !incident ? new THREE.Vector3(desk.x + stripX(channel - 1), bridge.y1, bridge.z) : new THREE.Vector3(...targets[incident]);
      return focusPoint.lerpVectors(start, end, .5);
    }
    if (current.lit !== null) {
      const [x, y, z] = consolePoint(current.lit, "insert", .15);
      return focusPoint.set((x + desk.x + 1.2) / 2, y, z);
    }
    return focusPoint.set(desk.x, desk.y + .3, desk.z - .2);
  }

  return {
    set(reaction: RoomReaction | null) {
      apply((reaction?.console as ConsoleScene | undefined) ?? null);
    },
    focus,
    zoom: 1.5,
    drivesResidents: residents.length >= 2,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      people(delta, time);
      const now = performance.now();
      const dark = !!state?.dark;
      strips.forEach((strip, index) => {
        // Faders glide to their level; meters bounce with the strip's traffic; dark machines show nothing.
        strip.faderAt += (strip.faderTo - strip.faderAt) * Math.min(1, delta * 4);
        strip.cap.position.z = strip.faderAt;
        const activity = dark && index >= 4 ? 0 : strip.incident ? .92 : Math.max(.12, strip.level);
        const bounce = activity * (.62 + .38 * Math.abs(Math.sin(time * (2.3 + index * .37) + index)));
        const lit = Math.round(bounce * segments);
        for (let segment = 0; segment < segments; segment += 1) meter.setColorAt(index * segments + segment, segment < lit ? segmentColour[segment] : offColour);
        const led = strip.led.material as THREE.MeshStandardMaterial;
        const data = state?.strips[index];
        const waiting = state?.lit === index + 1;
        led.emissive.set(waiting ? colours.amber : data?.lamp === "bad" ? colours.red : colours.green);
        led.emissiveIntensity = waiting ? 1.2 + Math.sin(time * 5) * .8 : data?.lamp && data.lamp !== "off" ? (now < strip.flashUntil ? 2.4 + Math.sin(time * 16) : 1.2) : 0;
        // The lamp above the strip's name: red while it has an incident; green, pulsing, while a move that held is read
        // (the desk's "Watch the lamp above …" points here).
        const beacon = beacons[index].material as THREE.MeshStandardMaterial;
        const held = !!state?.reviewing && !!state.last?.correct && state.last.channel === index + 1;
        beacon.emissive.set(held ? colours.green : colours.red);
        beacon.emissiveIntensity = held ? 2.2 + Math.sin(time * 6) * .8 : strip.incident ? 1.6 + Math.sin(time * 7 + index) * 1.2 : 0;
      });
      const managed = !!state?.master.managed;
      for (let column = 8; column < 10; column += 1) {
        const level = managed ? .55 + .2 * Math.abs(Math.sin(time * 1.7 + column)) : .15;
        const lit = Math.round(level * segments);
        for (let segment = 0; segment < segments; segment += 1) meter.setColorAt(column * segments + segment, segment < lit ? segmentColour[segment] : offColour);
      }
      if (meter.instanceColor) meter.instanceColor.needsUpdate = true;
      (talkback.material as THREE.MeshStandardMaterial).emissiveIntensity = state?.master.talkback ? 1.2 + Math.sin(time * 3) * .4 : .05;
      const production = (state?.incidents.production ?? 0) > 0;
      grilleMaterial.emissiveIntensity = production ? .8 + Math.sin(time * 9) * .5 : 0;
      (paBeacon.material as THREE.MeshStandardMaterial).emissiveIntensity = production ? 2 + Math.sin(time * 10) : 0;
      paBeacon.rotation.y += production ? delta * 6 : 0;
      (doorGlow.material as THREE.MeshBasicMaterial).color.set((state?.incidents.leak ?? 0) > 0 ? "#ff8a7a" : "#f6efe0");
      if (token.visible) {
        along = Math.min(1, along + delta * 1.1);
        token.position.lerpVectors(from, to, along);
        token.position.y += Math.sin(along * Math.PI) * .6;
        token.rotation.y += delta * 5;
        if (along >= 1) token.visible = false;
      }
    },
  };
}
