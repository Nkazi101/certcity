// Sam's Repair Shop as a night-watch floor plan (components/night-watch-desk.tsx drives it through RoomReaction.watch;
// the logic is lib/missions/night-watch.ts). The shop is drawn in white chalk on a deep night-blue plan laid on the
// workshop floor in front of the long bench: the office (staff screen, scheduled job, job ledger), the assistant's desk,
// the back room with its build bins and the cleanup door, next door's billing folder behind a dashed link, the key safe
// by the front window, the stock counter and the phone line to suppliers. Guards stand as torch-lit pillars where
// they're posted (the path guard before the cleanup door, inside the back room after it, or at the shell door). Each
// request walks the plan as a chalk pawn from where it comes in toward what it's after: it stops at a guard (a green
// flash), is held up (amber), or reaches the asset, which turns red: cancelled job cards on the ledger, billing's
// drawer pulled out, the safe door swung open, a red bar on the stock counter, each with a red sign over it. The night
// shift dims the room to night blue. Names stand upright (kit.sign) because the room camera looks down at about 40°;
// the floor carries the walls, the paths and the guards' short settings, all in front of the props that could hide them.
// Static frames go into the room (batched); everything that changes goes into the scene.
// Sam and Gail (the workshop's residents) work the plan: Sam keeps the office and the job ledger, Gail the back room.
// After each move by hand the one who looks after that part of the shop goes to it and acts what happened (Sam stamps
// the ledger or shakes his head at it, takes the supplier's form off the desk, tells the customer at the counter; Gail
// stands at the cleanup door, crouches at billing's pulled drawer, locks or opens the safe and switches the old key off
// at the office screen). In stage 2 the keeper of the open page's guard stands by it; on the night both are in the office.
// They keep to the plan's back edge (z ≈ 1.95–2.25), clear of the floor labels, except Gail's trips to the safe and Sam's
// to the counter.
// Clear of the workshop's furniture: the long bench (x ±3.05, z −0.05…1.55), the back-wall panels and the shelf.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import type { RoomReaction } from "./room-reactions";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Activity, Stop } from "./routine";
import type { GuardSpot, WatchActor, WatchScene, WatchSpot } from "../missions/night-watch";

export type { WatchScene };

const plan = { x0: -.6, x1: 7.4, z0: 2.1, z1: 5.2 };
const floorY = .322;
const ppu = 256;
const spots: Record<WatchSpot, readonly [number, number]> = {
  slot: [2.9, 5.0], office: [-.2, 2.5], desk: [3.2, 2.98], window: [.45, 5.0], phone: [6.1, 4.7],
  ledger: [1.0, 2.45], bins: [5.55, 2.45], billing: [6.95, 2.62], safe: [.1, 3.92], counter: [4.4, 4.5],
  "ledger-post": [1.0, 2.98], door: [4.15, 2.75], "door-inside": [4.85, 2.98], "shell-door": [5.3, 3.4],
  "safe-post": [1.05, 4.0], "counter-post": [5.2, 4.5], passage: [6.32, 2.62],
};
const guardSpots = ["desk", "ledger-post", "door", "door-inside", "shell-door", "safe-post", "counter-post"] as const;
/**
 * Points in the room the desk can pin a marker to (components/missions/room-answers.tsx): above each guard post, and on
 * the floor at each way in. The floor plan is the mission's answer sheet, so the desk asks its question on it.
 */
export const watchPoint = (spot: WatchSpot, height = 1.55): readonly [number, number, number] => [spots[spot][0], height, spots[spot][1]];
/** Each pillar's name in plain words, the same as the guard plan's pages ("What Claude may use", "What the repair server
 *  checks", "Where the cleanup check stands", "Where each environment's key lives", "What a stock lookup says"). */
const guardName: Record<GuardSpot, string> = {
  desk: "CLAUDE'S TOOLS", "ledger-post": "LEDGER CHECK", door: "CLEANUP CHECK", "door-inside": "CLEANUP CHECK", "shell-door": "CLEANUP CHECK", "safe-post": "KEYS IN VAULT", "counter-post": "STOCK ANSWERS",
};
/** Where a guard's short setting is written on the floor, in front of its ring (x, z, alignment). */
const tagAt: Partial<Record<GuardSpot, readonly [number, number, CanvasTextAlign]>> = {
  "ledger-post": [1.0, 3.32, "center"], door: [4.15, 3.07, "center"], "door-inside": [4.85, 3.3, "center"], "shell-door": [5.15, 3.72, "right"],
};
const colors = { night: "#0d1b38", grid: "#182c52", chalk: "#eef3fb", dim: "#9fb1d1", torch: "#ffc23d", red: "#ff5a4a", green: "#5cd68a", amber: "#ffb02e" };
const resultColor = { stopped: colors.green, served: colors.green, held: colors.amber, reached: colors.red } as const;
const signInk: [string, string] = ["#0d1b38", "#eef3fb"];

export function buildWatchRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  // ---- Static: the plan's mat, the shop's things (low, so the plan shows past them) and their names ----
  const width = plan.x1 - plan.x0, depth = plan.z1 - plan.z0;
  const centre = { x: (plan.x0 + plan.x1) / 2, z: (plan.z0 + plan.z1) / 2 };
  // The mat's top stays a few millimetres under the chalk sheet (floorY): level with it, the two z-fought into dark blocks.
  kit.box(room, [centre.x, .313, centre.z], [width + .14, .006, depth + .14], kit.material("#091329"));
  const wood = kit.material("#7a5a3a"), steel = kit.material("#39424c"), paper = kit.material("#f1ead8"), screen = kit.material("#1c2a40");
  const [lx, lz] = spots.ledger;
  kit.box(room, [lx, .5, lz], [.5, .36, .32], wood, true);
  kit.box(room, [lx, .7, lz], [.44, .04, .3], paper, true);
  kit.sign(room, "JOB LEDGER", [lx, .5, lz + .17], .62, signInk);
  const [dx, dz] = spots.desk;
  kit.box(room, [dx, .5, dz - .5], [.72, .36, .4], wood, true);
  kit.box(room, [dx, .82, dz - .58], [.36, .26, .04], screen, true);
  kit.sign(room, "ASSISTANT'S DESK", [dx, .5, dz - .29], .7, signInk);
  const [ox, oz] = spots.office;
  kit.box(room, [ox - .15, .5, oz - .1], [.4, .36, .3], wood, true);
  kit.box(room, [ox - .15, .8, oz - .16], [.3, .22, .04], screen, true);
  kit.cylinder(room, [ox + .32, .5, oz - .12], .2, .36, steel);
  kit.sign(room, "OFFICE · STAFF SCREEN", [ox, .5, oz + .07], .8, signInk);
  for (const offset of [-.18, .18]) kit.box(room, [spots.bins[0] + offset, .48, spots.bins[1]], [.3, .3, .3], kit.material("#9c7b52"), true);
  kit.sign(room, "BACK ROOM · BUILD BINS", [spots.bins[0], .44, spots.bins[1] + .16], .8, signInk);
  const [bx, bz] = spots.billing;
  kit.box(room, [bx, .62, bz], [.42, .6, .38], kit.material("#56606a"), true);
  kit.sign(room, "NEXT DOOR · BILLING", [bx, .5, bz + .2], .72, signInk);
  const [sx, sz] = spots.safe;
  kit.box(room, [sx, .64, sz], [.55, .62, .48], steel, true);
  kit.sign(room, "KEY SAFE", [sx, 1.1, sz], .6, signInk);
  const [cx, cz] = spots.counter;
  kit.box(room, [cx, .54, cz], [1.0, .44, .4], wood, true);
  kit.box(room, [cx, .78, cz], [1.08, .05, .46], kit.material("#a98457"), true);
  kit.sign(room, "STOCK COUNTER", [cx, .5, cz + .21], .8, signInk);
  // The ways in, along the front edge of the plan.
  kit.sign(room, "FRONT WINDOW", [spots.window[0], .42, plan.z1 + .09], .8, signInk);
  kit.sign(room, "MAIL SLOT", [spots.slot[0], .42, plan.z1 + .09], .66, signInk);
  kit.sign(room, "PHONE LINE · SUPPLIERS", [6.8, .42, plan.z1 + .09], .95, signInk);
  kit.sign(room, "NIGHT WATCH · FLOOR PLAN", [4.9, .42, plan.z1 + .09], 1.6, ["#0d1b38", "#ffc23d"]);

  // ---- The plan: a canvas on the floor ----
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * ppu);
  canvas.height = Math.round(depth * ppu);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.set(centre.x, floorY, centre.z);
  scene.add(sheet);

  // ---- Dynamic: the guards' pillars with their names, the pawn, the flash, the assets' harm, the night ----
  const torch = new THREE.MeshStandardMaterial({ color: "#3b3326", roughness: .6 });
  const torchPale = new THREE.MeshStandardMaterial({ color: "#3b3326", transparent: true, opacity: .3, depthWrite: false });
  const flame = new THREE.MeshStandardMaterial({ color: colors.torch, emissive: colors.torch, emissiveIntensity: 1.6 });
  const flamePale = new THREE.MeshStandardMaterial({ color: colors.torch, emissive: colors.torch, emissiveIntensity: .6, transparent: true, opacity: .35, depthWrite: false });
  const glowGeometry = new THREE.CircleGeometry(.34, 28);
  const pillars = Object.fromEntries(guardSpots.map((spot) => {
    const group = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, .95, 12), torch);
    post.position.y = .475;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 12), flame);
    head.position.y = 1.02;
    const glow = new THREE.Mesh(glowGeometry, new THREE.MeshBasicMaterial({ color: colors.torch, transparent: true, opacity: .35, depthWrite: false, toneMapped: false }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = .006;
    group.add(post, head, glow);
    for (const mesh of [post, head]) mesh.castShadow = false;
    kit.sign(group, guardName[spot], [0, 1.3, 0], .74, ["#0d1b38", "#ffc23d"]);
    group.position.set(spots[spot][0], floorY, spots[spot][1]);
    group.visible = false;
    scene.add(group);
    return [spot, { group, post, head, glow }];
  })) as unknown as Record<GuardSpot, { group: THREE.Group; post: THREE.Mesh; head: THREE.Mesh; glow: THREE.Mesh }>;

  const pawnMaterial = new THREE.MeshStandardMaterial({ color: colors.chalk, emissive: colors.chalk, emissiveIntensity: .45, roughness: .5 });
  const pawn = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.07, .12, .26, 14), pawnMaterial);
  body.position.y = .13;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.085, 14, 10), pawnMaterial);
  head.position.y = .33;
  for (const mesh of [body, head]) mesh.castShadow = false;
  pawn.add(body, head);
  pawn.visible = false;
  scene.add(pawn);
  const flash = new THREE.PointLight(colors.green, 0, 2.6, 2);
  scene.add(flash);
  const moon = new THREE.PointLight("#6f8cff", 0, 14, 1.4);
  moon.position.set(centre.x, 4.2, centre.z + .4);
  scene.add(moon);
  const dusk = new THREE.Mesh(new THREE.PlaneGeometry(16, 10.94), new THREE.MeshBasicMaterial({ color: "#081230", transparent: true, opacity: .5, depthWrite: false }));
  dusk.rotation.x = -Math.PI / 2;
  dusk.position.set(0, .314, 0);
  dusk.visible = false;
  scene.add(dusk);

  const harm = new THREE.MeshStandardMaterial({ color: colors.red, emissive: colors.red, emissiveIntensity: .9 });
  const cards = [0, 1, 2].map((index) => {
    const card = new THREE.Mesh(new THREE.BoxGeometry(.12, .2, .02), harm);
    card.position.set(lx - .14 + index * .14, .84, lz + .05);
    card.rotation.x = -.35;
    card.castShadow = false;
    card.visible = false;
    scene.add(card);
    return card;
  });
  const drawer = new THREE.Mesh(new THREE.BoxGeometry(.36, .16, .34), harm);
  drawer.position.set(bx, .7, bz + .3);
  drawer.castShadow = false;
  drawer.visible = false;
  scene.add(drawer);
  const hinge = new THREE.Group();
  hinge.position.set(sx - .26, .64, sz + .245);
  const safeDoor = new THREE.Mesh(new THREE.BoxGeometry(.5, .54, .04), new THREE.MeshStandardMaterial({ color: "#4b5662", roughness: .4, metalness: .3 }));
  safeDoor.position.x = .25;
  safeDoor.castShadow = false;
  hinge.add(safeDoor);
  scene.add(hinge);
  const safeInside = new THREE.Mesh(new THREE.BoxGeometry(.42, .46, .02), harm);
  safeInside.position.set(sx, .64, sz + .23);
  safeInside.visible = false;
  scene.add(safeInside);
  const wrongAnswer = new THREE.Mesh(new THREE.BoxGeometry(.9, .06, .06), harm);
  wrongAnswer.position.set(cx, .84, cz + .2);
  wrongAnswer.visible = false;
  scene.add(wrongAnswer);
  // A red sign over each asset a request reached.
  const alarm: [string, string] = ["#8a1410", "#ffe9e6"];
  const alarms = Object.fromEntries(([
    ["ledger", "JOBS CANCELLED", lx, 1.22, lz], ["billing", "FOLDER DELETED", bx, 1.28, bz], ["safe", "KEY OUT", sx, 1.42, sz], ["counter", "WRONG ANSWER", cx, 1.18, cz],
  ] as const).map(([asset, label, x, y, z]) => {
    const group = new THREE.Group();
    kit.sign(group, label, [x, y, z], .8, alarm);
    group.visible = false;
    scene.add(group);
    return [asset, group];
  })) as Record<"ledger" | "billing" | "safe" | "counter", THREE.Group>;

  // ---- Drawing the plan ----
  const toCanvas = (x: number, z: number) => [(x - plan.x0) * ppu, (z - plan.z0) * ppu] as const;
  function drawPlan(state: WatchScene | null, shownHits: WatchScene["hits"]) {
    const g = canvas.getContext("2d")!;
    g.fillStyle = colors.night;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = colors.grid;
    g.lineWidth = 2;
    for (let x = 0; x < canvas.width; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, canvas.height); g.stroke(); }
    for (let y = 0; y < canvas.height; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(canvas.width, y); g.stroke(); }
    const line = (points: readonly (readonly [number, number])[], color = colors.chalk, widthPx = 8, dash: number[] = []) => {
      g.strokeStyle = color; g.lineWidth = widthPx; g.setLineDash(dash); g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath();
      points.forEach(([x, z], index) => { const [px, py] = toCanvas(x, z); if (index) g.lineTo(px, py); else g.moveTo(px, py); });
      g.stroke();
      g.setLineDash([]);
    };
    const text = (value: string, x: number, z: number, size = 40, color = colors.chalk, align: CanvasTextAlign = "center") => {
      const [px, py] = toCanvas(x, z);
      g.font = `800 ${size}px Inter, Arial, sans-serif`;
      g.textAlign = align;
      g.fillStyle = color;
      g.fillText(value, px, py);
    };
    // Reached assets glow red on the floor around their footprint.
    for (const [asset, count] of Object.entries(shownHits)) {
      if (!count) continue;
      const [x, z] = spots[asset as WatchSpot];
      const [px, py] = toCanvas(x, z);
      const gradient = g.createRadialGradient(px, py, 10, px, py, 150);
      gradient.addColorStop(0, "#ff5a4acc"); gradient.addColorStop(1, "#ff5a4a00");
      g.fillStyle = gradient;
      g.beginPath(); g.arc(px, py, 150, 0, Math.PI * 2); g.fill();
    }
    // Walls, with door gaps.
    const L = -.5, R = 6.2, T = 2.15, B = 5.15, mid = 3.4;
    line([[L, T], [R, T]]); line([[R, T], [R, 4.45]]); line([[R, 4.95], [R, B]]);
    line([[L, T], [L, B]]); line([[L, B], [-.15, B]]); line([[1.05, B], [2.75, B]]); line([[3.05, B], [R, B]]);
    line([[L, mid], [.2, mid]]); line([[.75, mid], [2.6, mid]]); line([[3.45, mid], [5.1, mid]]); line([[5.5, mid], [R, mid]]);
    line([[2.0, T], [2.0, 2.82]]); line([[2.0, 3.2], [2.0, mid]]);
    line([[4.4, T], [4.4, 2.55]]); line([[4.4, 2.95], [4.4, mid]]);
    // The cleanup door swings into the back room.
    { const [px, py] = toCanvas(4.4, 2.55); g.strokeStyle = colors.chalk; g.lineWidth = 5; g.beginPath(); g.arc(px, py, .4 * ppu, 0, Math.PI / 2); g.stroke(); }
    text("SHELL DOOR", 5.55, 3.62, 28, colors.dim, "left");
    // Next door, behind a dashed link from the back room.
    line([[6.45, T], [7.35, T], [7.35, mid], [6.45, mid], [6.45, T]], colors.dim, 6, [18, 12]);
    line([[5.75, 2.5], [spots.passage[0], spots.passage[1]], [6.8, 2.62]], colors.dim, 6, [10, 14]);
    text("LINK", 6.32, 3.2, 30, colors.dim);
    // Ways in: the window, the mail slot, the phone line.
    line([[-.15, B], [1.05, B]], colors.dim, 18);
    line([[2.75, B + .02], [3.05, B + .02]], colors.chalk, 16);
    line([[R, 4.7], [6.5, 4.6], [6.75, 4.8], [7.0, 4.6], [7.35, 4.7]], colors.dim, 6);
    text("SHOP FLOOR", 2.2, 3.8, 52, colors.chalk, "left");
    if (state) {
      // What the desk sessions may call, written in front of the desk.
      state.allow.forEach((tool, index) => text(`✓ ${tool}`, 2.95, 2.86 + index * .14, 30, colors.dim, "right"));
      // How the safe keeps keys, in front of it.
      const drawers = state.keys.drawers === "per-env" ? ["STAGING KEY", "PRODUCTION KEY"] : state.keys.drawers === "shared" ? ["ONE SHARED KEY"] : ["KEY TYPED", "INTO THE REPO"];
      [...drawers, ...(state.keys.name !== "ANTHROPIC_API_KEY" ? [state.keys.name] : [])].forEach((value, index) =>
        text(value, .1, 4.5 + index * .14, 30, state.keys.drawers === "per-env" && value !== "ANTHROPIC_KEY" ? colors.dim : colors.amber));
      if (state.keys.window) {
        // A key card taped in the window: a copy anyone outside can read.
        const [px, py] = toCanvas(.45, 4.96);
        g.fillStyle = colors.torch; g.fillRect(px - 110, py - 34, 220, 46);
        g.fillStyle = colors.night; g.font = "800 30px Inter, Arial, sans-serif"; g.textAlign = "center"; g.fillText("KEY ON SHOW", px, py);
      }
      // The guards: a torch ring where each stands, and its setting in front of it.
      for (const guard of state.guards) {
        const [x, z] = spots[guard.spot];
        const [px, py] = toCanvas(x, z);
        g.strokeStyle = colors.torch; g.globalAlpha = guard.pale || (state.focusGuard && guard.spot !== state.focusGuard) ? .45 : 1; g.lineWidth = 9;
        g.setLineDash(guard.pale ? [12, 10] : []);
        g.beginPath(); g.arc(px, py, 46, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
        const tag = tagAt[guard.spot];
        if (tag && guard.label) guard.label.split("\n").forEach((part, index) => text(part, tag[0], tag[1] + index * .13, 30, colors.torch, tag[2]));
        g.globalAlpha = 1;
      }
      // The latest request's way across the plan.
      if (state.token) line(state.token.path.map((spot) => spots[spot]), resultColor[state.token.result], 7, [22, 14]);
      if (state.clock) { const hour = Number(state.clock.slice(0, 2)); text(state.night || hour >= 18 || hour < 6 ? "NIGHT" : "DAY", 6.9, 3.72, 34, colors.torch); text(state.clock, 6.9, 4.02, 58, colors.torch); }
    }
    texture.needsUpdate = true;
  }

  // ---- State ----
  const reduced = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let current: WatchScene | null = null;
  let drawn = "";
  let walk: { points: THREE.Vector3[]; lengths: number[]; total: number; started: number; result: keyof typeof resultColor; asset: string | null; arrived: boolean; id: number } | null = null;
  let flashUntil = 0;

  function shownHits(state: WatchScene | null) {
    const hits = { ...(state?.hits ?? {}) } as Record<string, number>;
    // The asset a walking pawn is about to reach turns red when it gets there, not before.
    if (walk && !walk.arrived && walk.result === "reached" && walk.asset && hits[walk.asset]) hits[walk.asset] -= 1;
    return hits as WatchScene["hits"];
  }

  function showHarm(hits: WatchScene["hits"]) {
    cards.forEach((card, index) => { card.visible = (hits.ledger ?? 0) > index; });
    drawer.visible = !!hits.billing;
    safeInside.visible = !!hits.safe;
    hinge.rotation.y = hits.safe ? -1.6 : 0;
    wrongAnswer.visible = !!hits.counter;
    for (const [asset, group] of Object.entries(alarms)) group.visible = !!hits[asset as keyof typeof alarms];
  }

  function redraw() {
    const hits = shownHits(current);
    const key = JSON.stringify([current, hits]);
    if (key === drawn) return;
    drawn = key;
    drawPlan(current, hits);
    showHarm(hits);
  }

  function apply(state: WatchScene | null) {
    current = state;
    // In stage 2 the open page's guard stands at full strength and the others go pale, so the room turns to it.
    const focusGuard = state?.focusGuard ?? null;
    for (const spot of guardSpots) {
      const guard = state?.guards.find((entry) => entry.spot === spot);
      const pillar = pillars[spot];
      const pale = !!guard?.pale || (!!focusGuard && spot !== focusGuard);
      pillar.group.visible = !!guard;
      pillar.post.material = pale ? torchPale : torch;
      pillar.head.material = pale ? flamePale : flame;
    }
    people.set(state);
    dusk.visible = !!state?.night;
    moon.intensity = state?.night ? 5 : 0;
    const token = state?.token ?? null;
    if (!token) { walk = null; pawn.visible = false; }
    else if (!walk || walk.id !== token.id) {
      const points = token.path.map((spot) => new THREE.Vector3(spots[spot][0], floorY, spots[spot][1]));
      const lengths = points.slice(1).map((point, index) => point.distanceTo(points[index]));
      walk = { points, lengths, total: lengths.reduce((sum, value) => sum + value, 0), started: performance.now(), result: token.result,
        asset: token.result === "reached" ? token.path.at(-1)! : null, arrived: false, id: token.id };
      pawn.visible = true;
      pawn.position.copy(points[0]);
      pawnMaterial.color.set(colors.chalk); pawnMaterial.emissive.set(colors.chalk);
      if (reduced || points.length < 2) arrive();
    }
    redraw();
  }

  function arrive() {
    if (!walk) return;
    walk.arrived = true;
    const end = walk.points.at(-1)!;
    pawn.position.copy(end);
    const color = resultColor[walk.result];
    pawnMaterial.color.set(color); pawnMaterial.emissive.set(color);
    flash.color.set(color);
    flash.position.set(end.x, 1.3, end.z);
    flashUntil = performance.now() + 1400;
    redraw();
  }

  // ---- The people: Sam (resident 0) and Gail (resident 1) work the plan ----
  const people = shopPeople(kit, residents);

  apply(null);

  // The floor plan is the subject in every stage, so the camera comes in on it (it is small in a big workshop). While a
  // guard-plan page is open the camera turns to that page's guard, so the safe and the counter (at the plan's front edge,
  // under the centred box otherwise) are in view while they're being set.
  const planCentre = new THREE.Vector3(centre.x, floorY, centre.z);
  const guardFocus = new THREE.Vector3();
  return {
    focus: () => {
      const spot = current?.focusGuard;
      if (!spot) return planCentre;
      // Most of the way to the guard: it comes into the middle of the free space, with the plan around it.
      return guardFocus.set(centre.x + (spots[spot][0] - centre.x) * .7, floorY, centre.z + (spots[spot][1] - centre.z) * .7);
    },
    zoom: 1.8,
    drivesResidents: residents.length > 0,
    set(state: RoomReaction | null) { apply((state?.watch as WatchScene | undefined) ?? null); },
    update(time: number) {
      const now = performance.now();
      people.update(time);
      if (walk && !walk.arrived) {
        let distance = (now - walk.started) / 1000 * 2.4;
        if (distance >= walk.total) arrive();
        else {
          let index = 0;
          while (index < walk.lengths.length - 1 && distance > walk.lengths[index]) { distance -= walk.lengths[index]; index += 1; }
          pawn.position.lerpVectors(walk.points[index], walk.points[index + 1], walk.lengths[index] ? distance / walk.lengths[index] : 1);
          pawn.position.y = floorY + Math.abs(Math.sin(now / 120)) * .05;
        }
      }
      flash.intensity = now < flashUntil ? 5 + Math.sin(time * 16) * 1.5 : 0;
      for (const spot of guardSpots) {
        const pillar = pillars[spot];
        if (pillar.group.visible) (pillar.glow.material as THREE.MeshBasicMaterial).opacity = .32 + Math.sin(time * 7 + spot.length) * .05;
      }
    },
  };
}

// ---- Sam and Gail at work ---------------------------------------------------------------------------------------------

const v = (x: number, z: number) => new THREE.Vector2(x, z);
/** One beat of a reaction: where they go, what they face, what they do there, and for how long once there. */
type Beat = { at: THREE.Vector2; face: THREE.Vector2; via?: readonly THREE.Vector2[]; doing: Activity | "pickup" | "reach"; seconds: number; slip?: boolean };
const ledgerFace = v(1.0, 2.45), pawnSide = v(1.0, 2.98);
/** Where each keeper goes in stage 2 when a page's guard is open. */
const guardStops: Record<GuardSpot, { who: 0 | 1; beat: Beat }> = {
  desk: { who: 0, beat: { at: v(3.2, 2.2), face: v(3.2, 2.48), doing: "type", seconds: 99 } },
  "ledger-post": { who: 0, beat: { at: v(1.0, 2.15), face: ledgerFace, doing: "work", seconds: 99 } },
  door: { who: 1, beat: { at: v(4.15, 2.3), face: v(4.15, 2.75), doing: "work", seconds: 99 } },
  "door-inside": { who: 1, beat: { at: v(4.85, 2.25), face: v(4.85, 2.98), doing: "work", seconds: 99 } },
  "shell-door": { who: 1, beat: { at: v(5.3, 2.25), face: v(5.3, 3.4), doing: "work", seconds: 99 } },
  "safe-post": { who: 1, beat: { at: v(.1, 3.45), face: v(.1, 3.92), via: [v(.3, 2.1)], doing: "work", seconds: 99 } },
  "counter-post": { who: 0, beat: { at: v(4.4, 4.05), face: v(4.4, 5.0), via: [v(3.9, 2.25)], doing: "work", seconds: 99 } },
};

/** What the one who looks after it does about a move by hand: a short sequence of beats, then back to their round. */
function beatsFor(actor: WatchActor): Beat[] {
  const harm = actor.mood === "harm";
  switch (actor.kind) {
    case "unapproved": case "refund-only": case "approved":
      // Refused: he stamps the ledger. Cancelled against it: he turns to the pawn and shakes his head.
      return [harm ? { at: v(1.0, 2.15), face: pawnSide, doing: "talk", seconds: 3.5 } : { at: v(1.0, 2.15), face: ledgerFace, doing: "work", seconds: 3 }];
    case "injected":
      // Stopped: he takes the form off Claude's screen. Acted on: he hurries to the ledger, too late.
      return harm ? [{ at: v(3.2, 2.2), face: v(3.2, 2.48), doing: "reach", seconds: 1.4 }, { at: v(1.0, 2.15), face: pawnSide, doing: "talk", seconds: 3 }]
        : [{ at: v(3.2, 2.2), face: v(3.2, 2.48), doing: "pickup", seconds: 1.8, slip: true }, { at: v(1.0, 2.15), face: ledgerFace, doing: "work", seconds: 2.5, slip: true }];
    case "outage": case "answered":
      // He goes round to the counter and tells the customer what the lookup said.
      return [{ at: v(4.4, 4.05), face: v(4.4, 5.0), via: [v(3.9, 2.25)], doing: "talk", seconds: 3.5 }];
    case "symlink": case "inside":
      if (actor.mood === "pass") return [{ at: v(5.2, 2.05), face: v(5.55, 2.45), doing: "work", seconds: 3 }];
      // Reached billing: she goes next door and crouches at the pulled drawer. Otherwise she stands at the cleanup door.
      return harm ? [{ at: v(4.15, 2.3), face: v(4.15, 2.75), doing: "talk", seconds: 1.2 }, { at: v(6.95, 2.25), face: v(6.95, 2.62), via: [v(5.9, 2.1)], doing: "pickup", seconds: 3 }]
        : [{ at: v(4.15, 2.3), face: v(4.15, 2.75), doing: "talk", seconds: 3 }];
    case "key-exposed": case "key-rotation": {
      const safe: Beat = { at: v(.1, 3.45), face: v(.1, 3.92), via: [v(.3, 2.1)], doing: harm ? "talk" : "work", seconds: 3 };
      // A right move on the leaked file: she locks the safe, then switches the old key off at the office screen (the Console).
      return actor.kind === "key-exposed" && actor.mood === "fix" ? [safe, { at: v(-.35, 2.02), face: v(-.35, 2.4), via: [v(.3, 2.1)], doing: "type", seconds: 2.5 }] : [safe];
    }
  }
}

function shopPeople(kit: ModelKit, residents: readonly RoomResident[]) {
  const [sam, gail] = residents;
  // Their working rounds: Sam between the office and the ledger, Gail between the back room's bins and its door.
  const samRound: Stop[] = [
    { at: v(.3, 2.0), face: ledgerFace, activity: "work", seconds: [7, 11] },
    { at: v(-.3, 2.02), face: v(-.35, 2.4), activity: "type", seconds: [6, 9] },
    { at: v(1.0, 2.1), face: ledgerFace, activity: "browse", seconds: [5, 8] },
  ];
  const gailRound: Stop[] = [
    { at: v(4.6, 2.0), face: v(5.55, 2.45), activity: "work", seconds: [7, 11] },
    { at: v(5.3, 2.05), face: v(5.55, 2.45), activity: "browse", seconds: [5, 8] },
    { at: v(4.2, 2.05), face: v(4.15, 2.75), activity: "work", seconds: [4, 6] },
  ];
  const routines = [sam ? new Routine(sam, samRound, 0, 13) : null, gail ? new Routine(gail, gailRound, 0, 31) : null];
  // At night both are in the office: Sam at the office screen, Gail beside him, talking it over.
  const nightStops: Stop[] = [
    { at: v(-.3, 2.02), face: v(-.35, 2.4), activity: "type", seconds: [99, 99] },
    { at: v(.35, 2.05), face: v(-.3, 2.02), activity: "talk", seconds: [99, 99] },
  ];
  // The supplier's form Sam carries off the desk.
  const slip = new THREE.Mesh(new THREE.BoxGeometry(.2, .006, .26), kit.material("#f1ead8"));
  slip.position.set(.13, .92, .24);
  slip.rotation.x = -.6;
  slip.visible = false;
  if (sam) { sam.person.add(slip); sam.hold(slip); }

  let clock = 0, last = 0;
  let state: WatchScene | null = null;
  let actorId = -1;
  // The reaction under way: whose, its beats, which one, and when the current beat's dwell ends (once they're there).
  let play: { who: 0 | 1; beats: Beat[]; index: number; until: number | null } | null = null;

  function stopOf(beat: Beat): Stop {
    const activity: Activity = beat.doing === "pickup" || beat.doing === "reach" ? "stand" : beat.doing;
    return { at: beat.at, face: beat.face, via: beat.via, activity, seconds: [beat.seconds, beat.seconds] };
  }
  function set(next: WatchScene | null) {
    state = next;
    const actor = next?.actor ?? null;
    if (actor && actor.id !== actorId) {
      actorId = actor.id;
      const who = actor.who === "sam" ? 0 : 1;
      // A new move takes over from any reaction still playing.
      if (play && play.who !== who) routines[play.who]?.release(clock);
      play = { who, beats: beatsFor(actor), index: 0, until: null };
    }
    if (!actor) actorId = -1;
  }
  function update(time: number) {
    const delta = Math.min(.1, last ? time - last : 0);
    last = time;
    clock += delta;
    const night = !!state?.night;
    const focus = state?.focusGuard ? guardStops[state.focusGuard] : null;
    slip.visible = !!play && play.who === 0 && !!play.beats[play.index]?.slip;
    routines.forEach((routine, index) => {
      if (!routine) return;
      const mine = play && play.who === index ? play : null;
      if (night) { routine.send(nightStops[index]); routine.update(delta, time, clock); return; }
      if (mine) {
        const beat = mine.beats[mine.index];
        routine.send(stopOf(beat));
        if (routine.settled && mine.until === null) mine.until = clock + beat.seconds;
        if (mine.until !== null && clock > mine.until) {
          mine.index += 1;
          mine.until = null;
          if (mine.index >= mine.beats.length) { play = null; routine.release(clock); }
        }
        const doing = beat.doing === "pickup" ? (actor: RoomResident) => { actor.walk(0, 0); actor.act("PickUp_Table"); }
          : beat.doing === "reach" ? (actor: RoomResident) => { actor.walk(0, 0); actor.act("Interact"); } : undefined;
        routine.update(delta, time, clock, routine.settled ? doing : undefined);
        return;
      }
      if (focus && focus.who === index) { routine.send(stopOf(focus.beat)); routine.update(delta, time, clock); return; }
      routine.release(clock);
      routine.update(delta, time, clock);
    });
  }
  return { set, update };
}
