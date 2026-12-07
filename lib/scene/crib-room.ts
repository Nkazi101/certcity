// Sam's Repair Shop as a tool crib (components/tool-crib-desk.tsx drives it through RoomReaction.crib; the logic is
// lib/missions/tool-crib.ts). The back wall's tool panels become the three assistants' boards: each board is that
// assistant's tool list, each hung tag a tool in plain words, green when it's used inside the job and red outside it. A
// lamp over each station (front counter, parts desk, triage) pulses while that assistant's call is on screen. The repair
// bench at the right holds the day's phones: cracked red when an assistant used a tool outside its job, locked purple
// when customers' records reached the wrong assistant. A server whose settings are being decided stands as a card on the
// counter computer and slides to the TEAM SHELF (the shared project file, .mcp.json) or into GAIL'S DRAWER (her own
// settings), with a padlock that is red while a secret is written in it and green once ${VAR} replaces it.
// Sam (resident 0) and Gail (resident 1) work the room: after each answer by hand Sam carries a phone from the counter
// to the repair bench and sets it down (its colour lands then), and Gail walks round the long bench to the board whose
// tag changes, or to the shelf or her drawer, and reaches up to it. Between moves they keep their own rounds.
// Clear of the workshop's furniture: the long bench (x ±3.05, z −0.05…1.55), the back-wall panels (z −4.02), the back
// workbench (z −3.72…−2.76) and the shelf at (5.2, −2.55). Static frames go into the room (batched); everything that
// changes goes into the scene. Design: research/mission-briefs/repair-counter.md §3.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Activity, Stop } from "./routine";

type Station = "counter" | "parts" | "triage";
export type CribPhone = "waiting" | "ok" | "cracked" | "locked";
/** Places the desk can point at, and the camera can turn to ("room" is the whole workshop). */
export type CribSpot = "board-counter" | "board-parts" | "board-triage" | "shelf" | "drawer" | "computer" | "bench" | "room";
/** What the camera can look at: a place, or a board with the floor in front of it (where Gail stands to change it). */
/** "page-*": stage 2's views of what a page decides (a board; the card on the shelf or in the drawer), a little wider
 *  than the stage-1 views so it fits the strip of room above the taller conversation box. */
export type CribView = CribSpot | "wall-counter" | "wall-parts" | "wall-triage" | "page-counter" | "page-parts" | "page-triage" | "page-shelf" | "page-drawer" | "day";

/** Sam's Repair Shop's tool crib: each assistant's board, the tool being used, the bench, and what's being decided. */
export type CribScene = {
  /** The tags on each board, in the words printed on them. */
  boards: readonly { station: Station; tools: readonly string[] }[];
  /** The tool an assistant used last, as printed on its tag; `harm` when it shouldn't have been. */
  using: { station: Station; tool: string; harm?: boolean } | null;
  /** The day's phones on the repair bench, in order (the last twelve show). */
  phones: readonly CribPhone[];
  /** The station whose call is on screen now: its lamp pulses until the answer. */
  current?: Station | null;
  /** The board being looked at (a board page, or the board a request reaches into): a light frame round it. */
  board?: Station | null;
  /** Tags Sam's audit found no job needs, outlined red on their boards. */
  loose?: readonly { station: Station; tool: string }[];
  /** A server whose settings are being decided: where its card stands, and its padlock (a secret written in it is
   *  "red", replaced by ${VAR} is "green", none is no padlock). A new `id` puts the card back on the computer first. */
  card?: { id: number; server: string; at: "computer" | "shelf" | "drawer"; lock?: "red" | "green" } | null;
  /** Where the camera looks. */
  focus?: CribView | null;
  /** Someone acting out a result: who goes where (a new `id` starts it). `carry` has Sam bring the newest phone to the
   *  bench first, so its colour lands when he sets it down. */
  actor?: { id: number; who: "sam" | "gail"; to: CribSpot; mood: "ok" | "harm"; carry?: boolean } | null;
};

const stationX: Record<Station, number> = { counter: -2.2, parts: 0, triage: 2.15 };
const phoneColors: Record<CribPhone, string> = { waiting: "#7f8a92", ok: "#4f9a6a", cracked: "#c8402b", locked: "#7b4fa0" };
const bench = { x: 4.75, z: -.5 };
const shelfAt = { x: -5.0, z: -3.3 };
const drawerAt = { x: 2.15, z: 1.28 };
const boardZ = -3.85;

/** A point in the room for a place the desk names (a marker, a flag, the camera). */
export function cribPoint(spot: CribSpot, height?: number): readonly [number, number, number] {
  switch (spot) {
    case "board-counter": return [stationX.counter, height ?? 2.3, boardZ];
    case "board-parts": return [stationX.parts, height ?? 2.3, boardZ];
    case "board-triage": return [stationX.triage, height ?? 2.3, boardZ];
    case "shelf": return [shelfAt.x, height ?? 1.3, shelfAt.z + .2];
    case "drawer": return [drawerAt.x, height ?? .62, drawerAt.z + .35];
    case "computer": return [stationX.counter, height ?? 1.45, .45];
    case "bench": return [bench.x, height ?? 1.0, bench.z];
    case "room": return [.3, height ?? 1.0, -1.0];
  }
}
/** Where the camera looks for each place, and how close: a board with its station; the card with both its homes; the
 *  whole room while a result plays out (Gail at a board and Sam at the bench at once). */
const framing: Record<CribView, { at: readonly [number, number, number]; zoom: number }> = {
  "board-counter": { at: [-2.2, 2.3, -3.85], zoom: 3.2 },
  "board-parts": { at: [0, 2.3, -3.85], zoom: 3.2 },
  "board-triage": { at: [2.15, 2.3, -3.85], zoom: 3.2 },
  // A board and Gail in front of it, while she changes a tag (a result by hand).
  "wall-counter": { at: [-2.2, 1.85, -3.1], zoom: 2.4 },
  "wall-parts": { at: [0, 1.85, -3.1], zoom: 2.4 },
  "wall-triage": { at: [2.15, 1.85, -3.1], zoom: 2.4 },
  shelf: { at: [-4.5, 1.2, -2.5], zoom: 2.2 },
  drawer: { at: [2.0, .8, 1.4], zoom: 2.2 },
  computer: { at: [-1.4, 1.0, -.9], zoom: 1.4 },
  bench: { at: [3.4, 1.0, -.6], zoom: 1.6 },
  room: { at: [1.0, 1.2, -1.4], zoom: 1.45 },
  "page-counter": { at: [-2.2, 2.3, -3.85], zoom: 1.6 },
  "page-parts": { at: [0, 2.3, -3.85], zoom: 1.6 },
  "page-triage": { at: [2.15, 2.3, -3.85], zoom: 1.6 },
  "page-shelf": { at: [-4.6, 1.5, -3.0], zoom: 1.6 },
  "page-drawer": { at: [2.0, 1.0, 1.4], zoom: 1.6 },
  // A day playing out (stages 2 and 3): all three boards, whose tags light up, and the repair bench the phones land on.
  day: { at: [1.8, 3.7, -3.4], zoom: 1.15 },
};

// The boards' canvas: three columns of tags, three across and five down, each board centred over its station.
const canvasWidth = 1520, canvasHeight = 414;
const boardWidth = 6.6, boardHeight = boardWidth * canvasHeight / canvasWidth;
const boardCentre = -.025;
const column = (index: number) => 20 + index * 500;

export function buildCribRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  // ---- Static: the team shelf, Gail's drawer cabinet, the repair bench and their names ----
  const wood = kit.material("#7a5b3f"), dark = kit.material("#3f3a36"), paper = kit.material("#efe6d2");
  // The team shelf: a small open bookcase against the back-left wall, binders on it (everyone's copy of the code).
  kit.box(room, [shelfAt.x, .9, shelfAt.z - .2], [1.7, 1.8, .06], wood, true);
  for (const dx of [-.82, .82]) kit.box(room, [shelfAt.x + dx, .9, shelfAt.z], [.06, 1.8, .46], wood, true);
  for (const y of [.08, .62, 1.16, 1.74]) kit.box(room, [shelfAt.x, y, shelfAt.z], [1.7, .05, .46], wood, true);
  const binders = ["#4e7568", "#cb9c4f", "#9b4a3a", "#55657a", "#4e7568"];
  binders.forEach((color, at) => kit.box(room, [shelfAt.x - .6 + at * .14, .38, shelfAt.z], [.1, .5, .34], kit.material(color), true));
  kit.sign(room, "SHARED PROJECT FILE · .mcp.json", [shelfAt.x, 2.08, shelfAt.z + .02], 1.7, ["#2f4f46", "#f4ead2"]);
  // Gail's drawer: a cabinet under the triage end of the long bench, its front facing the floor.
  kit.box(room, [drawerAt.x, .38, drawerAt.z], [.9, .72, .5], dark, true);
  kit.sign(room, "GAIL'S OWN SETTINGS", [drawerAt.x, .78, drawerAt.z + .27], .9, ["#cb9c4f", "#2b2622"]);
  // The repair bench, into frame at the right, clear of the shelf behind it.
  kit.box(room, [bench.x, .92, bench.z], [2.3, .09, 1.2], kit.material("#6b5a49"), true);
  for (const dx of [-1.05, 1.05]) for (const dz of [-.5, .5]) kit.box(room, [bench.x + dx, .45, bench.z + dz], [.09, .9, .09], dark);
  kit.sign(room, "REPAIR BENCH", [bench.x, .62, bench.z + .63], 1.3, ["#3f3a36", "#f1e6d2"]);
  // A slot on the counter computer for the card.
  kit.box(room, [stationX.counter, 1.22, .45], [.6, .04, .12], paper);

  // ---- The boards: one canvas over the back wall's tool panels ----
  const canvas = document.createElement("canvas");
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(boardWidth, boardHeight), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  wall.position.set(boardCentre, 2.35, boardZ);
  scene.add(wall);

  // A lamp over each station.
  const lamps = (Object.keys(stationX) as Station[]).map((id) => {
    const light = new THREE.PointLight("#5cc58e", 0, 3.4, 2);
    light.position.set(stationX[id], 2.3, .45);
    scene.add(light);
    return { id, light };
  });

  // ---- The phones on the bench, and the one Sam carries ----
  const phoneMaterials = Object.fromEntries((Object.keys(phoneColors) as CribPhone[]).map((state) =>
    [state, new THREE.MeshStandardMaterial({ color: phoneColors[state], emissive: state === "cracked" || state === "locked" ? phoneColors[state] : "#000000", emissiveIntensity: .5, roughness: .4 })])) as unknown as Record<CribPhone, THREE.Material>;
  const phones: THREE.Mesh[] = [];
  for (let row = 0; row < 2; row += 1) for (let slot = 0; slot < 6; slot += 1) {
    const phone = new THREE.Mesh(new THREE.BoxGeometry(.2, .04, .36), phoneMaterials.waiting);
    phone.position.set(bench.x - .85 + slot * .34, .99, bench.z - .25 + row * .5);
    phone.visible = false;
    scene.add(phone);
    phones.push(phone);
  }
  const carried = new THREE.Mesh(new THREE.BoxGeometry(.09, .17, .02), phoneMaterials.waiting);
  carried.position.set(.12, .9, .22);
  carried.visible = false;
  const [sam, gail] = residents;
  if (sam) { sam.person.add(carried); sam.hold(carried); }

  // ---- The server card and its padlock ----
  const cardCanvas = document.createElement("canvas");
  cardCanvas.width = 320;
  cardCanvas.height = 200;
  const cardTexture = new THREE.CanvasTexture(cardCanvas);
  cardTexture.colorSpace = THREE.SRGBColorSpace;
  const card = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(.52, .325), new THREE.MeshBasicMaterial({ map: cardTexture, toneMapped: false, side: THREE.DoubleSide }));
  card.add(face);
  const lockMaterial = new THREE.MeshStandardMaterial({ color: "#d2412f", emissive: "#d2412f", emissiveIntensity: .6, roughness: .5 });
  const padlock = new THREE.Group();
  padlock.add(new THREE.Mesh(new THREE.BoxGeometry(.1, .08, .04), lockMaterial));
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(.032, .009, 6, 12, Math.PI), lockMaterial);
  shackle.position.y = .04;
  padlock.add(shackle);
  padlock.position.set(.2, -.12, .03);
  card.add(padlock);
  card.visible = false;
  scene.add(card);
  // Gail's drawer front slides out while her card goes in.
  const drawerFront = new THREE.Mesh(new THREE.BoxGeometry(.78, .22, .05), kit.material("#5a4a3c"));
  drawerFront.position.set(drawerAt.x, .5, drawerAt.z + .26);
  scene.add(drawerFront);
  const cardHome = {
    computer: new THREE.Vector3(stationX.counter, 1.42, .45),
    shelf: new THREE.Vector3(shelfAt.x + .25, 1.36, shelfAt.z + .05),
    drawer: new THREE.Vector3(drawerAt.x, .72, drawerAt.z + .5),
  };
  const cardMove = { from: cardHome.computer.clone(), to: cardHome.computer.clone(), started: 0, id: -1, at: "computer" as "computer" | "shelf" | "drawer" };

  function drawCard(server: string, lock: "red" | "green" | undefined) {
    const g = cardCanvas.getContext("2d")!;
    g.fillStyle = "#f6efe0";
    g.fillRect(0, 0, cardCanvas.width, cardCanvas.height);
    g.strokeStyle = "#3f3a36";
    g.lineWidth = 8;
    g.strokeRect(4, 4, cardCanvas.width - 8, cardCanvas.height - 8);
    g.fillStyle = "#4e7568";
    g.fillRect(4, 4, cardCanvas.width - 8, 48);
    g.fillStyle = "#f6efe0";
    g.font = "bold 26px Inter, Arial, sans-serif";
    g.fillText("MCP SERVER", 20, 38);
    g.fillStyle = "#2b2622";
    g.font = "bold 44px 'JetBrains Mono', Menlo, monospace";
    g.fillText(server.length > 12 ? server.slice(0, 11) + "…" : server, 20, 112);
    g.font = "24px Inter, Arial, sans-serif";
    g.fillText(lock === "red" ? "a secret written in" : lock === "green" ? "${VAR} for the secret" : "its settings", 20, 160);
    cardTexture.needsUpdate = true;
  }

  // ---- The boards' drawing ----
  let state: CribScene | null = null;
  let drawn = "";
  let flashUntil = 0;
  let phonesShown = 0;
  /** A phone Sam is carrying: its slot stays empty until he sets it down. */
  let pendingPhone = -1;

  function wrap(g: CanvasRenderingContext2D, text: string, width: number): string[] {
    const words = text.split(" ");
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width <= width || !line) line = next;
      else { lines.push(line); line = word; }
    }
    if (line) lines.push(line);
    return lines.slice(0, 2);
  }

  function draw(crib: CribScene | null) {
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#b98d5a";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#8a6438";
    for (let x = 12; x < canvas.width; x += 24) for (let y = 12; y < canvas.height; y += 24) { g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill(); }
    const names: Record<Station, string> = { counter: "FRONT COUNTER", parts: "PARTS DESK", triage: "TRIAGE" };
    (["counter", "parts", "triage"] as const).forEach((station, index) => {
      const x0 = column(index), width = 480;
      const lit = crib?.board === station;
      g.fillStyle = lit ? "#1d2b27ee" : "#2b2b2bcc";
      g.fillRect(x0, 10, width, 40);
      g.fillStyle = lit ? "#ffd76a" : "#f4e7c9";
      g.font = "bold 26px Inter, Arial, sans-serif";
      g.fillText(names[station], x0 + 14, 39);
      g.font = "16px Inter, Arial, sans-serif";
      const count = crib?.boards.find((board) => board.station === station)?.tools.length ?? 0;
      const tally = `${count} ${count === 1 ? "tool" : "tools"}`;
      g.fillText(tally, x0 + width - 14 - g.measureText(tally).width, 37);
      if (lit) { g.strokeStyle = "#ffd76a"; g.lineWidth = 6; g.strokeRect(x0 - 6, 4, width + 12, canvas.height - 10); }
      const hung = crib?.boards.find((board) => board.station === station)?.tools ?? [];
      hung.slice(0, 15).forEach((tool, slot) => {
        const tx = x0 + 6 + (slot % 3) * 158, ty = 62 + Math.floor(slot / 3) * 69;
        const using = crib?.using?.station === station && crib.using.tool === tool;
        const loose = crib?.loose?.some((entry) => entry.station === station && entry.tool === tool);
        g.fillStyle = using ? (crib?.using?.harm ? "#e0533a" : "#6fd39a") : "#f6c453";
        g.fillRect(tx, ty, 150, 58);
        // A hole for its peg, so it reads as a tag hung on the board.
        g.fillStyle = "#8a6438";
        g.beginPath(); g.arc(tx + 75, ty + 8, 4, 0, Math.PI * 2); g.fill();
        if (loose) { g.strokeStyle = "#c8402b"; g.lineWidth = 6; g.strokeRect(tx + 3, ty + 3, 144, 52); }
        g.fillStyle = "#2b2b2b";
        g.font = "bold 18px Inter, Arial, sans-serif";
        const lines = wrap(g, tool, 138);
        lines.forEach((line, at) => g.fillText(line, tx + 8, ty + (lines.length === 1 ? 38 : 30 + at * 20)));
      });
    });
    texture.needsUpdate = true;
  }

  function apply(crib: CribScene | null) {
    const before = state;
    state = crib;
    const key = crib ? JSON.stringify([crib.boards, crib.using, crib.board, crib.loose]) : "none";
    if (key !== drawn) {
      drawn = key;
      draw(crib);
      if (crib?.using) flashUntil = performance.now() + 1100;
    }
    // Phones: a new one Sam carries stays off the bench until he puts it down.
    const shown = crib?.phones.slice(-12) ?? [];
    const total = crib?.phones.length ?? 0;
    if (total < phonesShown || !crib) pendingPhone = -1;
    if (crib?.actor?.carry && sam && total === phonesShown + 1 && total > 0) pendingPhone = shown.length - 1;
    else if (total !== phonesShown) pendingPhone = -1;
    phonesShown = total;
    phones.forEach((phone, index) => {
      const phoneState = shown[index];
      phone.visible = !!phoneState && index !== pendingPhone;
      if (phoneState) phone.material = phoneMaterials[phoneState];
    });
    if (pendingPhone >= 0) carried.material = phoneMaterials[shown[pendingPhone]];
    // The card: shown while a server is being decided; a new one starts on the computer.
    const next = crib?.card ?? null;
    card.visible = !!next;
    if (next) {
      if (next.id !== cardMove.id) {
        cardMove.id = next.id;
        cardMove.from.copy(cardHome.computer);
        cardMove.to.copy(cardHome.computer);
        card.position.copy(cardHome.computer);
        cardMove.at = "computer";
        cardMove.started = performance.now();
      }
      if (next.at !== cardMove.at) {
        cardMove.from.copy(card.position);
        cardMove.to.copy(cardHome[next.at]);
        cardMove.at = next.at;
        cardMove.started = performance.now();
      }
      padlock.visible = !!next.lock;
      lockMaterial.color.set(next.lock === "green" ? "#3fa36a" : "#d2412f");
      lockMaterial.emissive.set(next.lock === "green" ? "#3fa36a" : "#d2412f");
      const cardKey = `${next.server}|${next.lock ?? ""}`;
      if (cardKey !== cardDrawn) { cardDrawn = cardKey; drawCard(next.server, next.lock); }
    }
    people.set(crib, before);
  }
  let cardDrawn = "";

  // ---- The people: Sam (resident 0) and Gail (resident 1) ----
  const people = shopPeople(sam, gail, () => {
    // Sam set the phone down: its colour lands on the bench.
    if (pendingPhone >= 0) phones[pendingPhone].visible = true;
    pendingPhone = -1;
  }, () => pendingPhone >= 0);

  apply(null);

  const look = new THREE.Vector3();
  // A view this room doesn't know (a desk newer than the room, mid-reload) falls back to the whole room.
  const view = () => framing[state?.focus ?? "room"] ?? framing.room;
  return {
    focus: () => look.set(...view().at),
    get zoom() { return view().zoom; },
    drivesResidents: residents.length > 0,
    set: (crib: CribScene | null) => apply(crib),
    update(time: number) {
      const now = performance.now();
      people.update(time);
      carried.visible = pendingPhone >= 0 && people.carrying();
      // A phone with nobody to carry it lands at once.
      if (pendingPhone >= 0 && !sam) { phones[pendingPhone].visible = true; pendingPhone = -1; }
      const lit = now < flashUntil ? state?.using ?? null : null;
      for (const { id, light } of lamps) {
        if (lit?.station === id) { light.intensity = 4 + Math.sin(time * 14); light.color.set(lit.harm ? "#e0533a" : "#5cc58e"); }
        else if (state?.current === id) { light.intensity = 2.2 + Math.sin(time * 4) * 1.2; light.color.set("#ffc857"); }
        else light.intensity = 0;
      }
      // The card slides home along a low arc.
      if (card.visible) {
        const t = Math.min(1, (now - cardMove.started) / 1400);
        const ease = t * t * (3 - 2 * t);
        card.position.lerpVectors(cardMove.from, cardMove.to, ease);
        card.position.y += Math.sin(Math.PI * t) * (cardMove.from.distanceTo(cardMove.to) > .1 ? .5 : 0);
        card.rotation.y = Math.sin(time * 1.5) * .04;
      }
      const drawerOut = card.visible && cardMove.at === "drawer" ? .32 : 0;
      drawerFront.position.z += (drawerAt.z + .26 + drawerOut - drawerFront.position.z) * .12;
    },
  };
}

// ---- Sam and Gail at work ---------------------------------------------------------------------------------------------

const v = (x: number, z: number) => new THREE.Vector2(x, z);
type Beat = { at: THREE.Vector2; face: THREE.Vector2; doing: Activity | "reach" | "setDown"; seconds: number };
/** Where each person stands for each place, facing it. Boards are reached round the long bench's nearer end. */
const standAt: Record<Exclude<CribSpot, "room">, { at: THREE.Vector2; face: THREE.Vector2 }> = {
  "board-counter": { at: v(stationX.counter, -2.3), face: v(stationX.counter, -4) },
  "board-parts": { at: v(stationX.parts, -2.3), face: v(stationX.parts, -4) },
  "board-triage": { at: v(stationX.triage, -2.3), face: v(stationX.triage, -4) },
  shelf: { at: v(shelfAt.x, -2.45), face: v(shelfAt.x, shelfAt.z) },
  drawer: { at: v(drawerAt.x, 2.15), face: v(drawerAt.x, drawerAt.z) },
  computer: { at: v(stationX.counter, 2.1), face: v(stationX.counter, .45) },
  bench: { at: v(bench.x, .45), face: v(bench.x, bench.z) },
};
/** The way round the long bench from the floor in front of it to the back, by the end nearer the place. */
function routeTo(from: THREE.Vector3, to: THREE.Vector2): THREE.Vector2[] {
  const behind = (z: number) => z < -.1;
  const front = (z: number) => z > 1.6;
  const end = to.x < 0 ? -3.45 : 3.35;
  if (front(from.z) && behind(to.y)) return [v(end, 2.3), v(end, -1.4)];
  if (behind(from.z) && front(to.y)) return [v(from.x < 0 ? -3.45 : 3.35, -1.4), v(from.x < 0 ? -3.45 : 3.35, 2.3)];
  // To the repair bench from the front: past the bench's end, clear of its corner.
  if (front(from.z) && to.y < 1.6 && to.y > -1.5 && to.x > 3) return [v(3.35, 2.2)];
  if (from.z > -1.5 && from.z < 1.6 && from.x > 3 && front(to.y)) return [v(3.35, 2.2)];
  // Between the repair bench and the back wall: down the gap between the two benches, never across the repair bench.
  if (from.z > -.1 && from.z < 1.6 && from.x > 3 && behind(to.y)) return [v(3.35, .9), v(3.35, -1.4)];
  if (behind(from.z) && to.y > -.1 && to.y < 1.6 && to.x > 3) return [v(3.35, -1.4), v(3.35, .9)];
  return [];
}

function shopPeople(sam: RoomResident | undefined, gail: RoomResident | undefined, onSetDown: () => void, hasPhone: () => boolean) {
  // Their rounds: Sam between the counter computer, the middle of the bench and the repair bench; Gail at triage and the
  // parts desk.
  const samRound: Stop[] = [
    { at: v(-2.2, 2.1), face: v(-2.2, .45), activity: "talk", seconds: [6, 9] },
    { at: v(-.9, 2.15), face: v(-.9, .9), activity: "work", seconds: [4, 6] },
    { at: v(bench.x, .45), face: v(bench.x, bench.z), via: [v(3.35, 2.2)], activity: "work", seconds: [5, 8] },
    { at: v(-2.2, 2.1), face: v(-2.2, .45), via: [v(3.35, 2.2)], activity: "type", seconds: [5, 8] },
  ];
  const gailRound: Stop[] = [
    { at: v(2.15, 2.1), face: v(2.15, .68), activity: "type", seconds: [6, 9] },
    { at: v(.9, 2.15), face: v(0, .68), activity: "browse", seconds: [4, 6] },
    { at: v(0, 2.1), face: v(0, .68), activity: "type", seconds: [5, 7] },
  ];
  const routines = [sam ? new Routine(sam, samRound, 0, 17) : null, gail ? new Routine(gail, gailRound, 0, 29) : null];
  const bodies = [sam, gail];
  let clock = 0, last = 0;
  let actorId = -1;
  // A reaction under way per person: its beats, which one, and when the current beat's dwell ends (once there).
  const plays: ({ beats: Beat[]; index: number; until: number | null } | null)[] = [null, null];

  function beatsFor(to: CribSpot, mood: "ok" | "harm"): Beat[] {
    if (to === "room") return [];
    const place = standAt[to];
    const doing: Beat["doing"] = to === "bench" ? "setDown" : to === "computer" ? "type" : to === "drawer" ? "setDown" : "reach";
    const beats: Beat[] = [{ at: place.at, face: place.face, doing, seconds: to === "bench" ? 1.6 : 2.6 }];
    // A wrong move: they turn round and say so before going back to their round.
    if (mood === "harm") beats.push({ at: place.at, face: v(place.at.x, place.at.y + 4), doing: "talk", seconds: 2.4 });
    return beats;
  }
  function start(who: 0 | 1, beats: Beat[]) {
    if (!routines[who] || !beats.length) return;
    plays[who] = { beats, index: 0, until: null };
  }
  function set(next: CribScene | null, before: CribScene | null) {
    const actor = next?.actor ?? null;
    if (actor && actor.id !== actorId) {
      actorId = actor.id;
      const who = actor.who === "sam" ? 0 : 1;
      start(who, beatsFor(actor.to, actor.mood));
      // Sam carries the newest phone to the bench at the same time, unless he is the one acting it out.
      if (actor.carry && who === 1) start(0, beatsFor("bench", "ok"));
    }
    if (!actor) actorId = -1;
    // A new phone on a day that plays itself: Sam goes over to the bench now and then (he can't carry every one).
    if (!actor && next && before && next.phones.length > before.phones.length && !plays[0] && (next.phones.length % 4 === 1)) start(0, beatsFor("bench", "ok"));
  }
  function update(time: number) {
    const delta = Math.min(.1, last ? time - last : 0);
    last = time;
    clock += delta;
    routines.forEach((routine, index) => {
      if (!routine) return;
      const mine = plays[index];
      if (!mine) { routine.update(delta, time, clock); return; }
      const beat = mine.beats[mine.index];
      const body = bodies[index]!.person.position;
      routine.send({ at: beat.at, face: beat.face, via: routeTo(body, beat.at), activity: "stand", seconds: [beat.seconds, beat.seconds] });
      if (routine.settled && mine.until === null) mine.until = clock + beat.seconds;
      if (mine.until !== null && clock > mine.until) {
        if (beat.doing === "setDown" && index === 0) onSetDown();
        mine.index += 1;
        mine.until = null;
        if (mine.index >= mine.beats.length) { plays[index] = null; routine.release(clock); }
      }
      const doing = !routine.settled ? undefined
        : beat.doing === "reach" ? (actor: RoomResident) => { actor.walk(0, 0); actor.act("Interact"); }
        : beat.doing === "setDown" ? (actor: RoomResident) => { actor.walk(0, 0); actor.act("PickUp_Table"); }
        : beat.doing;
      routine.update(delta, time, clock, doing);
    });
  }
  return { set, update, carrying: () => hasPhone() && !!plays[0] && plays[0].beats[plays[0].index]?.doing === "setDown" };
}
