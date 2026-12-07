// Juniper Kitchen's pass and the shared card (components/recipe-desk.tsx drives it through RoomReaction.recipe; the logic
// is lib/missions/recipe-card.ts). The pass stands in the kitchen's middle-right, between the bookkeeping desk (front)
// and the receiving shelves (back wall): a white enamel counter with a steel top, three heat lamps and a ticket rail.
// Items land on the steel, rimmed green when right, red when sent back, amber when Arturo checks them; the item being
// decided waits under the middle lamp with no rim. Pinned on the board above is the shared card every clerk's new chat
// loads (a canvas): four lines, the line a move traced to, "FOR V4" on each line marked for the next version, and the
// week against Arturo's ledger with the bill. On the jar stand, the model menu placard says which model the clerks pick
// for each kind of batch, and the coin jar fills with the bill (red past the month's limit). On the right of the board,
// Arturo's sign-off clipboard says how a fix reaches the card. At the pass's left end, Arturo's tray holds what he checks.
// Lina and Arturo work the room (drivesResidents): Arturo between his tray, the board and his desk, Lina at the jar and
// the pass; whoever is speaking talks, and after each move the person it concerns walks to where it landed.
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import type { LineId, PassState, RecipePlace } from "../missions/recipe-card";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import type { RoomReaction } from "./room-reactions";
import { Routine } from "./routine";
import type { Stop } from "./routine";

type Mark = "changed" | "ok" | "bad";
/** What the recipe desk shows in the room, under RoomReaction.recipe. */
export type RecipeScene = {
  version: number;
  /** The card's four lines (refund, posting, format, no type), as the card says them now. */
  lines: readonly { id: LineId; label: string; text: string; mark?: Mark; v4?: boolean }[];
  /** "= Project instructions" under the card's header (after the first right answer about where an instruction goes). */
  projectNote: boolean;
  /** The model menu placard on the jar stand: what the clerks pick for each kind of batch. */
  menu: { text: string; mark?: Mark };
  /** Arturo's sign-off clipboard: how a fix reaches the card ("a|b" draws two rows). */
  signoff: { text: string; mark?: Mark; v4?: boolean };
  /** The latest items at the pass, oldest first. */
  plates: readonly PassState[];
  /** The item being decided, under the middle lamp (no rim yet). */
  current: "back" | "out" | null;
  /** Tickets still on the rail. */
  waiting: number;
  /** Items in Arturo's tray. */
  review: number;
  spendCents: number;
  limitCents: number | null;
  /** Dollars between the summary's week and Arturo's ledger. */
  weekOff: number;
  /** Who is speaking about the item in front of you. */
  speaker: "lina" | "arturo" | "clerk" | null;
  /** Arturo re-running one order as a test (the refund's follow-up). */
  testing?: boolean;
  /** Where the latest move landed, and how it went; the person it concerns walks there. */
  landed: { at: RecipePlace; state: PassState; token: number } | null;
  /** Where the camera looks. */
  look: RecipePlace | null;
  /** Framed close (the pass by hand, its box beside the room); the card and month-end runs keep the wider frame. */
  close?: boolean;
  /** Changes whenever an item lands. */
  token: number;
};

// Kitchen furniture to keep clear of (lib/scene/mission-interior.ts, room-scenes.ts `receiving`): the bookkeeping desk at
// (2.1, 1.0) 3.8 × 1.55, the receiving shelves along the back wall from x 0.9 to 6.4 (z −4.55 to −3.65), crates at x 4.1
// and 5.15 (z −3.8), the prep counter on the left (x −6.55 to −2.35, z −2.25 to −1.25). The pass sits between desk and
// shelves; people work in front of it (z −0.6 to −1.0).
const pass = { x: 2.45, z: -1.75, width: 3.7, depth: .8, top: 1.33 };
const floor = .31;
const plateSlots = 9;
const jar = { x: 4.95, z: -1.55, base: 1.2, height: .62, radius: .22 };
const tray = { x: pass.x - pass.width / 2 + .42, z: pass.z + .05 };
const lampY = 2.12;
const boardZ = pass.z - .4;
const cardY = 3.06;
const signoffAt = { x: 4.78, y: 3.2 };

const boardPlaces: ReadonlySet<RecipePlace> = new Set(["refund", "posting", "format", "unreadable", "card", "signoff"]);
const lineY: Record<"refund" | "posting" | "format" | "unreadable", number> = { refund: 3.465, posting: 3.17, format: 2.88, unreadable: 2.59 };
/** Where each place is in the room, for the desk's labels and the camera. */
export function recipePoint(at: RecipePlace): readonly [number, number, number] {
  switch (at) {
    case "refund": case "posting": case "format": case "unreadable": return [3.9, lineY[at], -2.1];
    case "card": return [2.45, 3.72, -2.1];
    case "menu": return [jar.x, 1.0, -1.2];
    case "signoff": return [signoffAt.x, signoffAt.y, -2.08];
    case "tray": return [tray.x, 1.53, -1.7];
    case "jar": return [jar.x, 2.0, jar.z];
    case "plate": return [pass.x, 1.43, -1.6];
  }
}

export function buildRecipeRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const enamel = kit.material("#eef0ec");
  const steel = kit.material("#aab3b8");
  const darkSteel = kit.material("#5d676d");
  const red = kit.material("#c8322a");

  // The pass: white enamel body, brushed steel top and kick plate.
  kit.box(room, [pass.x, floor + (pass.top - floor) / 2 - .03, pass.z], [pass.width, pass.top - floor - .06, pass.depth], enamel, true);
  kit.box(room, [pass.x, pass.top, pass.z], [pass.width + .12, .06, pass.depth + .1], steel, true);
  kit.box(room, [pass.x, floor + .07, pass.z + pass.depth / 2 + .005], [pass.width, .14, .02], darkSteel);
  kit.box(room, [pass.x, pass.top - .22, pass.z + pass.depth / 2 + .01], [pass.width - .1, .05, .02], red);
  kit.sign(room, "THE PASS", [pass.x + .6, .78, pass.z + pass.depth / 2 + .03], 1.3, ["#c8322a", "#fdf7ee"]);

  // Two posts carry the heat lamps, the ticket rail and the board the card is pinned to.
  for (const dx of [-pass.width / 2 + .1, pass.width / 2 - .1]) kit.box(room, [pass.x + dx, 2.57, pass.z - .34], [.08, 2.48, .08], darkSteel);
  kit.box(room, [pass.x, lampY + .1, pass.z - .2], [pass.width, .1, .34], steel, true);
  for (const dx of [-1.15, 0, 1.15]) kit.box(room, [pass.x + dx, lampY - .02, pass.z - .12], [.7, .12, .22], darkSteel, true);
  const rail = kit.box(room, [pass.x, lampY - .16, pass.z + .02], [pass.width - .2, .04, .05], steel);
  rail.castShadow = false;
  kit.box(room, [pass.x, cardY, boardZ], [3.72, 1.62, .06], kit.material("#3a4246"), true);
  kit.sign(room, "THE SHARED CARD", [pass.x - 1.2, 4.0, boardZ + .04], 1.2, ["#1d1f20", "#f4f1ea"]);
  // Arturo's sign-off clipboard hangs from an arm off the right post.
  kit.box(room, [4.46, signoffAt.y + .5, boardZ + .02], [.5, .05, .05], darkSteel);
  kit.box(room, [signoffAt.x, signoffAt.y, boardZ + .01], [.8, 1.0, .04], kit.material("#8a5a2b"), true);

  // The heat lamps' glow and light (flashes green or red when an item lands).
  const glowMaterial = new THREE.MeshStandardMaterial({ color: "#ffb15c", emissive: "#ff8a2a", emissiveIntensity: 1.4 });
  for (const dx of [-1.15, 0, 1.15]) {
    const glow = new THREE.Mesh(new THREE.BoxGeometry(.6, .02, .16), glowMaterial);
    glow.position.set(pass.x + dx, lampY - .085, pass.z - .12);
    scene.add(glow);
  }
  const lamp = new THREE.PointLight("#ff9a45", 3, 3.4, 2);
  lamp.position.set(pass.x, lampY - .3, pass.z + .1);
  scene.add(lamp);

  // Order tickets on the rail: one red ticket per item still to come.
  const ticketMaterial = new THREE.MeshStandardMaterial({ color: "#d9382e", roughness: .7 });
  const ticketGeometry = new THREE.BoxGeometry(.2, .3, .01);
  const tickets = Array.from({ length: 12 }, (_, index) => {
    const ticket = new THREE.Mesh(ticketGeometry, ticketMaterial);
    ticket.position.set(pass.x - pass.width / 2 + .32 + index * .28, lampY - .33, pass.z + .05);
    ticket.castShadow = false;
    ticket.visible = false;
    scene.add(ticket);
    return ticket;
  });

  // Items on the steel: a white dish with a rim that glows green (right), red (sent back) or amber (with Arturo), along
  // the back of the pass; the one being decided sits at the front under the middle lamp, with a ticket and no rim.
  const rims = { right: "#3fbf6a", back: "#e0392b", review: "#e8a52a" } as const;
  const rimMaterials = Object.fromEntries(Object.entries(rims).map(([key, color]) =>
    [key, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .8 })])) as Record<PassState, THREE.MeshStandardMaterial>;
  const china = new THREE.MeshStandardMaterial({ color: "#fbfaf6", roughness: .35 });
  const rimGeometry = new THREE.CylinderGeometry(.14, .14, .03, 24);
  const dishGeometry = new THREE.CylinderGeometry(.115, .09, .035, 24);
  const slotStart = tray.x + .55;
  const slotStep = (pass.x + pass.width / 2 - .2 - slotStart) / (plateSlots - 1);
  const dishes = Array.from({ length: plateSlots }, (_, index) => {
    const group = new THREE.Group();
    const rim = new THREE.Mesh(rimGeometry, rimMaterials.right);
    const dish = new THREE.Mesh(dishGeometry, china);
    dish.position.y = .03;
    group.add(rim, dish);
    group.position.set(slotStart + index * slotStep, pass.top + .045, pass.z - .1);
    group.visible = false;
    scene.add(group);
    return { group, rim };
  });
  const current = new THREE.Group();
  const currentDish = new THREE.Mesh(dishGeometry, china);
  currentDish.position.y = .03;
  const currentTicket = new THREE.Mesh(new THREE.BoxGeometry(.13, .17, .008), new THREE.MeshStandardMaterial({ color: "#fff8e6", roughness: .8 }));
  currentTicket.position.set(0, .14, -.06);
  currentTicket.rotation.x = -.25;
  current.add(currentDish, currentTicket);
  current.position.set(pass.x, pass.top + .045, pass.z + .25);
  current.visible = false;
  scene.add(current);

  // Arturo's tray at the left end of the pass, with a slip per item he checks.
  kit.box(room, [tray.x, pass.top + .05, tray.z], [.62, .05, .48], kit.material("#e8a52a"), true);
  kit.sign(room, "ARTURO'S TRAY", [tray.x, pass.top + .2, tray.z + .27], .62, ["#7a4d0b", "#fff4dc"]);
  const slipMaterial = new THREE.MeshStandardMaterial({ color: "#fff8e6", roughness: .8 });
  const slips = Array.from({ length: 6 }, (_, index) => {
    const slip = new THREE.Mesh(new THREE.BoxGeometry(.44, .012, .32), slipMaterial);
    slip.position.set(tray.x + (index % 2 ? .02 : -.02), pass.top + .085 + index * .014, tray.z + (index % 3) * .01);
    slip.rotation.y = (index % 3 - 1) * .12;
    slip.visible = false;
    scene.add(slip);
    return slip;
  });

  // The coin jar on its stand: gold coins rise with the bill; past the limit the jar glows red and coins spill.
  kit.box(room, [jar.x, floor + (jar.base - floor) / 2, jar.z], [.62, jar.base - floor, .62], enamel, true);
  kit.box(room, [jar.x, jar.base + .01, jar.z], [.66, .03, .66], steel, true);
  kit.sign(room, "CLAUDE BILL", [jar.x, .46, jar.z + .32], .62, ["#1d1f20", "#f4f1ea"]);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(jar.radius, jar.radius, jar.height, 28, 1, true),
    new THREE.MeshStandardMaterial({ color: "#d6eef2", transparent: true, opacity: .28, roughness: .1, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.set(jar.x, jar.base + .03 + jar.height / 2, jar.z);
  scene.add(glass);
  const limitRing = new THREE.Mesh(new THREE.TorusGeometry(jar.radius + .01, .012, 6, 28), new THREE.MeshBasicMaterial({ color: "#c8322a" }));
  limitRing.rotation.x = Math.PI / 2;
  limitRing.position.set(jar.x, jar.base + .03 + jar.height * .85, jar.z);
  scene.add(limitRing);
  const coinMaterial = new THREE.MeshStandardMaterial({ color: "#e2b23c", metalness: .6, roughness: .35, emissive: "#000000" });
  const coins = new THREE.Mesh(new THREE.CylinderGeometry(jar.radius - .025, jar.radius - .025, 1, 24), coinMaterial);
  coins.position.set(jar.x, jar.base + .03, jar.z);
  coins.visible = false;
  scene.add(coins);
  const spilled = Array.from({ length: 5 }, (_, index) => {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .012, 14), coinMaterial);
    coin.position.set(jar.x - .25 + index * .12, jar.base + .035, jar.z + .22 - (index % 2) * .08);
    coin.visible = false;
    scene.add(coin);
    return coin;
  });

  // Canvases: the card on the board, the model menu placard on the jar stand's front, the sign-off clipboard.
  function panel(width: number, height: number, size: readonly [number, number], at: readonly [number, number, number]) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    mesh.position.set(at[0], at[1], at[2]);
    scene.add(mesh);
    return { canvas, texture, g: canvas.getContext("2d")! };
  }
  const card = panel(1400, 600, [3.5, 1.5], [pass.x, cardY, -2.115]);
  const menuPanel = panel(512, 288, [.6, .34], [jar.x, .92, jar.z + .315]);
  const signoff = panel(320, 400, [.72, .9], [signoffAt.x, signoffAt.y, boardZ + .035]);

  function wrap(g: CanvasRenderingContext2D, text: string, width: number, lines = 2) {
    const out: string[] = [];
    let row = "";
    for (const word of text.split(" ")) {
      const next = row ? `${row} ${word}` : word;
      if (g.measureText(next).width > width && row) { out.push(row); row = word; } else row = next;
    }
    if (row) out.push(row);
    return out.slice(0, lines);
  }
  const markFill = (mark: Mark | undefined, index: number) => mark === "bad" ? "#f6c9c2" : mark === "ok" ? "#cdeccf" : mark === "changed" ? "#fbe8a6" : index % 2 ? "#f1ede4" : "#fbf8f1";
  const markBar = (mark: Mark) => mark === "bad" ? "#c8322a" : mark === "ok" ? "#2f8f4e" : "#c98a12";
  const sans = "Inter, Arial, sans-serif";
  const condensed = "Impact, 'Arial Narrow', Arial, sans-serif";

  function drawCard(recipe: RecipeScene | null) {
    const { g, canvas, texture } = card;
    g.fillStyle = "#fbf8f1"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#c8322a"; g.fillRect(0, 0, canvas.width, 70);
    g.fillStyle = "#fdf7ee"; g.font = `bold 44px ${condensed}`; g.textAlign = "left";
    g.fillText(`THE SHARED CARD · VERSION ${recipe?.version ?? 3}`, 26, 52);
    g.textAlign = "right";
    g.font = `bold 24px ${sans}`;
    g.fillText("LOADED BY EVERY CLERK'S NEW CHAT", canvas.width - 26, recipe?.projectNote ? 32 : 45);
    if (recipe?.projectNote) { g.fillStyle = "#ffe08a"; g.fillText("= PROJECT INSTRUCTIONS", canvas.width - 26, 61); }
    g.textAlign = "left";
    const rowHeight = 117;
    (recipe?.lines ?? []).forEach((entry, index) => {
      const y = 80 + index * rowHeight;
      g.fillStyle = markFill(entry.mark, index); g.fillRect(12, y, canvas.width - 24, rowHeight - 6);
      if (entry.mark) { g.fillStyle = markBar(entry.mark); g.fillRect(12, y, 14, rowHeight - 6); }
      g.fillStyle = "#c8322a"; g.font = `bold 34px ${condensed}`;
      wrap(g, entry.label.toUpperCase(), 260).forEach((part, row, all) => g.fillText(part, 40, y + (all.length > 1 ? 46 + row * 36 : 66)));
      g.fillStyle = "#1d1f20"; g.font = `33px ${sans}`;
      const text = wrap(g, entry.text, canvas.width - 330 - 190);
      text.forEach((part, row) => g.fillText(part, 330, y + (text.length > 1 ? 46 + row * 40 : 66)));
      if (entry.v4) {
        g.fillStyle = "#c98a12"; g.fillRect(canvas.width - 172, y + 34, 148, 46);
        g.fillStyle = "#fff"; g.font = `bold 30px ${condensed}`; g.textAlign = "center";
        g.fillText("FOR V4", canvas.width - 98, y + 68); g.textAlign = "left";
      }
    });
    const off = recipe?.weekOff ?? 0;
    const footY = 550;
    g.fillStyle = off ? "#c8322a" : "#2f8f4e"; g.fillRect(12, footY, 760, 46);
    g.fillStyle = "#fff"; g.font = `bold 32px ${condensed}`;
    g.fillText(off ? `WEEK OFF ARTURO'S LEDGER BY $${off.toFixed(2)}` : "WEEK MATCHES ARTURO'S LEDGER", 30, footY + 35);
    const over = !!recipe?.limitCents && recipe.spendCents > recipe.limitCents;
    g.fillStyle = over ? "#c8322a" : "#1d1f20"; g.fillRect(790, footY, canvas.width - 802, 46);
    g.fillStyle = "#fff";
    const bill = `$${((recipe?.spendCents ?? 0) / 100).toFixed(2)}`;
    g.fillText(recipe?.limitCents ? `CLAUDE BILL ${bill} / $${(recipe.limitCents / 100).toFixed(2)}` : `CLAUDE BILL ${bill}`, 808, footY + 35);
    texture.needsUpdate = true;
  }
  function drawMenu(recipe: RecipeScene | null) {
    const { g, canvas, texture } = menuPanel;
    const mark = recipe?.menu.mark;
    g.fillStyle = mark ? markFill(mark, 0) : "#fbf8f1"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#1d1f20"; g.fillRect(0, 0, canvas.width, 64);
    g.fillStyle = "#fdf7ee"; g.font = `bold 40px ${condensed}`; g.textAlign = "center";
    g.fillText("MODEL MENU", canvas.width / 2, 48);
    g.fillStyle = "#1d1f20"; g.font = `bold 38px ${sans}`;
    (recipe?.menu.text ?? "").split(" · ").slice(0, 2).forEach((part, row) => g.fillText(part, canvas.width / 2, 132 + row * 76));
    if (mark) { g.fillStyle = markBar(mark); g.fillRect(0, canvas.height - 14, canvas.width, 14); }
    g.textAlign = "left";
    texture.needsUpdate = true;
  }
  function drawSignoff(recipe: RecipeScene | null) {
    const { g, canvas, texture } = signoff;
    const mark = recipe?.signoff.mark;
    g.fillStyle = mark ? markFill(mark, 0) : "#fbf8f1"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#5d676d"; g.fillRect(110, 0, 100, 26);
    g.fillStyle = "#c8322a"; g.font = `bold 34px ${condensed}`; g.textAlign = "center";
    ["ARTURO SIGNS", "OFF EACH CHANGE"].forEach((part, row) => g.fillText(part, canvas.width / 2, 74 + row * 38));
    g.fillStyle = "#1d1f20"; g.font = `30px ${sans}`;
    const rows = (recipe?.signoff.text ?? "").split("|");
    let y = 176;
    for (const row of rows) for (const part of wrap(g, row, canvas.width - 40, 3)) { g.fillText(part, canvas.width / 2, y); y += 38; }
    if (recipe?.signoff.v4) {
      g.fillStyle = "#c98a12"; g.fillRect(canvas.width / 2 - 70, canvas.height - 62, 140, 44);
      g.fillStyle = "#fff"; g.font = `bold 28px ${condensed}`; g.fillText("FOR V4", canvas.width / 2, canvas.height - 30);
    }
    g.textAlign = "left";
    texture.needsUpdate = true;
  }

  // ---- The people at the pass -------------------------------------------------------------------------------------
  // residents[] follows the mission's interviews: Lina (index 0) owns the bill and the model menu; Arturo (index 1) is
  // the bookkeeper, between his tray, the board and his desk.
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  const front = (x: number) => v(x, 1.6);
  const arturoPost: Stop = { at: v(1.02, -.95), face: v(tray.x, tray.z), activity: "work", seconds: [8, 12] };
  const arturoRound: Stop[] = [
    arturoPost,
    { at: v(2.0, -.92), face: v(2.0, boardZ), activity: "stand", seconds: [4, 6] },
    { at: v(1.5, -.25), face: v(1.5, 1.0), activity: "type", seconds: [6, 9] },
  ];
  const linaPost: Stop = { at: v(5.42, -.85), face: v(jar.x, jar.z), activity: "work", seconds: [8, 12] };
  const linaRound: Stop[] = [
    linaPost,
    { at: v(4.05, -.95), face: v(4.05, pass.z), activity: "stand", seconds: [4, 6] },
    { at: v(1.9, -.55), face: v(1.02, -.95), activity: "talk", seconds: [4, 6], when: () => !!arturo && arturo.stop === arturoPost && arturo.settled },
  ];
  const lina = residents[0] ? new Routine(residents[0], linaRound, 0, 29) : null;
  const arturo = residents[1] ? new Routine(residents[1], arturoRound, 0, 11) : null;
  type Clip = "Interact" | "PickUp_Table" | "Idle_Talking_Loop";
  type Beat = { stop: Stop; clip: Clip; seconds: number; started: number | null };
  const beats: { lina: Beat | null; arturo: Beat | null } = { lina: null, arturo: null };
  // Where each place is worked from: the line's end of the board, the jar stand, the tray, the lamp.
  const standFor = (at: RecipePlace): { who: "lina" | "arturo"; stop: Stop; clip: Clip } => {
    const stop = (x: number, z: number, face: THREE.Vector2): Stop => ({ at: v(x, z), face, activity: "stand", seconds: [3, 4] });
    switch (at) {
      case "tray": return { who: "arturo", stop: stop(1.02, -.95, v(tray.x, tray.z)), clip: "PickUp_Table" };
      case "menu": case "jar": return { who: "lina", stop: stop(4.95, -.82, v(jar.x, jar.z)), clip: "Interact" };
      case "plate": return { who: "arturo", stop: stop(2.45, -.95, v(pass.x, pass.z)), clip: "Interact" };
      case "signoff": return { who: "arturo", stop: stop(3.95, -.95, v(signoffAt.x, boardZ)), clip: "Interact" };
      default: return { who: "arturo", stop: stop(3.3, -.95, v(3.9, boardZ)), clip: "Interact" };
    }
  };
  function cue(who: "lina" | "arturo", stop: Stop, clip: Clip, seconds: number) {
    beats[who] = { stop, clip, seconds, started: null };
    (who === "lina" ? lina : arturo)?.send(stop);
  }
  let clock = 0;
  let last = 0;

  function tickPerson(who: "lina" | "arturo", day: Routine | null, post: Stop, delta: number, time: number) {
    if (!day) return;
    const beat = beats[who];
    if (beat) {
      if (day.settled && beat.started === null) beat.started = clock;
      if (beat.started !== null && clock > beat.started + beat.seconds) { beats[who] = null; day.release(clock); }
      day.update(delta, time, clock, beat.started !== null ? (actor) => { actor.walk(0, 0); actor.act(beat.clip); } : undefined);
      return;
    }
    // Speaking about the item in front of you: at their post, turned to the room, talking.
    const speaking = state?.speaker === who && !state.landed;
    const testing = who === "arturo" && !!state?.testing && !state.landed;
    if (testing) { day.send({ at: v(2.45, -.95), face: v(pass.x, pass.z), activity: "work", seconds: [3, 4] }); }
    else if (speaking) day.send({ ...post, face: front(post.at.x) });
    else day.release(clock);
    day.update(delta, time, clock, testing ? (actor) => { actor.walk(0, 0); actor.act("Interact"); } : speaking && day.settled ? "talk" : undefined);
  }

  let state: RecipeScene | null = null;
  let drawn = "";
  let drawnMenu = "";
  let drawnSignoff = "";
  let token = -1;
  let landedToken = -1;
  let spent = 0;
  let flashUntil = 0;
  let flashBad = false;

  function apply(recipe: RecipeScene | null) {
    state = recipe;
    const key = recipe ? JSON.stringify([recipe.version, recipe.lines, recipe.projectNote, recipe.weekOff, recipe.spendCents, recipe.limitCents]) : "none";
    if (key !== drawn) { drawn = key; drawCard(recipe); }
    const menuKey = JSON.stringify(recipe?.menu ?? null);
    if (menuKey !== drawnMenu) { drawnMenu = menuKey; drawMenu(recipe); }
    const signoffKey = JSON.stringify(recipe?.signoff ?? null);
    if (signoffKey !== drawnSignoff) { drawnSignoff = signoffKey; drawSignoff(recipe); }
    const shown = (recipe?.plates ?? []).slice(-plateSlots);
    dishes.forEach(({ group, rim }, index) => {
      const dish = shown[index];
      group.visible = !!dish;
      if (dish) rim.material = rimMaterials[dish];
    });
    current.visible = !!recipe?.current;
    (currentTicket.material as THREE.MeshStandardMaterial).color.set(recipe?.current === "back" ? "#e0392b" : "#fff8e6");
    tickets.forEach((ticket, index) => { ticket.visible = index < Math.min(tickets.length, recipe?.waiting ?? 0); });
    slips.forEach((slip, index) => { slip.visible = index < Math.min(slips.length, recipe?.review ?? 0); });
    const limit = recipe?.limitCents || 900;
    const fill = Math.min(1.12, (recipe?.spendCents ?? 0) / limit);
    const over = !!recipe?.limitCents && recipe.spendCents > recipe.limitCents;
    coins.visible = fill > 0;
    coins.scale.y = Math.max(.001, fill * jar.height * .85);
    coins.position.y = jar.base + .03 + coins.scale.y / 2;
    coinMaterial.emissive.set(over ? "#8a1208" : "#000000");
    spilled.forEach((coin) => { coin.visible = over; });
    if (recipe && recipe.token !== token) {
      token = recipe.token;
      const latest = recipe.landed?.state ?? shown.at(-1);
      if (latest) { flashUntil = performance.now() + 900; flashBad = latest === "back"; }
    }
    // The person a move concerns walks to where it landed and works it there; the bill rising brings Lina to the jar.
    if (recipe?.landed && recipe.landed.token !== landedToken) {
      landedToken = recipe.landed.token;
      const { who, stop, clip } = standFor(recipe.landed.at);
      cue(who, stop, recipe.landed.state === "back" && who === "arturo" ? "Interact" : clip, 2.6);
    } else if (recipe && recipe.spendCents > spent && !beats.lina) {
      const { stop } = standFor("jar");
      cue("lina", stop, "Interact", 1.8);
    }
    spent = recipe?.spendCents ?? 0;
    if (!recipe) { token = -1; landedToken = -1; }
  }
  apply(null);

  return {
    set(reaction: RoomReaction | null) { apply((reaction?.recipe as RecipeScene | undefined) ?? null); },
    // The camera comes in on what the desk is looking at: the card while an item is open, the jar for a batch, the line
    // a stage-2 page sets, or where the last move landed.
    focus: () => state?.look ? new THREE.Vector3(...recipePoint(state.look)) : null,
    // By hand: closer on the board (its lines are the answer), a little wider on the pass, the tray and the jar. Stages 2
    // and 3 sit under the room, so the whole board and pass share a wider frame.
    get zoom() { return !state?.close ? 1.35 : state.look && boardPlaces.has(state.look) ? 1.8 : 1.5; },
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      const now = performance.now();
      if (now < flashUntil) {
        lamp.color.set(flashBad ? "#ff3b2a" : "#5fe08a");
        lamp.intensity = 5 + Math.sin(time * 16) * 1.5;
      } else {
        lamp.color.set("#ff9a45");
        lamp.intensity = 3 + Math.sin(time * 2.1) * .25;
      }
      const over = !!state?.limitCents && state.spendCents > state.limitCents;
      (limitRing.material as THREE.MeshBasicMaterial).color.set(over && Math.sin(time * 8) > 0 ? "#ff6a50" : "#c8322a");
      if (current.visible) current.position.y = pass.top + .045 + Math.max(0, Math.sin(time * 2.2)) * .015;
      tickPerson("arturo", arturo, arturoPost, delta, time);
      tickPerson("lina", lina, linaPost, delta, time);
    },
  };
}
