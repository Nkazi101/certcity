// Jefferson Market Hall's closing floor as lanes against a clock (components/market-lanes-desk.tsx drives it through
// RoomReaction.lanes). Lanes are painted on the floor from the slip intake at the front to each place a slip can go:
// the counter (vendors queue along its lane), the batch cart, Claude's kiosk (and back), Paul's review table with a
// marker per slot, the docket cabinet and the example board. Each slip travels its lane as a paper token. Over the
// counter hangs the ledger board: Paul's clock running toward close, the latest ledger lines, and at close whether the
// books reconcile. Static frames go into the room (batched); everything that changes goes into the scene.
// The people work the mission (research/mission-briefs/market-close.md §3): Inez stands at the intake where the slips
// come in and walks to the example board to pin new examples; Paul walks to his table only when a slip is sent to him
// (only his table costs his time); a vendor who is answered (or turned away) leaves the counter for the door, with a
// confirmation in hand when one was given; the docket cabinet's drawer opens for a lookup and the kiosk lights for a re-read.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";

type Spot = "intake" | "counter" | "cart" | "claude" | "table" | "cabinet" | "board";

/** Jefferson Market Hall's closing floor. */
export type LanesScene = {
  /** How many slips have gone down each lane, by route. */
  sent: Readonly<Record<string, number>>;
  /** The latest slip travelling the floor; `id` changes with each one. */
  token: { id: number; path: readonly Spot[]; harm?: boolean } | null;
  /** Paul's review slots. */
  slots: { used: number; total: number };
  /** Vendors standing at the counter. */
  waiting: number;
  /** Paul's clock, in minutes after 6 p.m., and when the desk has to close. */
  clock: { minutes: number; limit: number };
  /** The ledger board: the latest lines, and whether it reconciled at close. */
  ledger: { rows: readonly { label: string; state: "matches" | "held" | "batch" | "off" | "late" }[]; closed: boolean };
  /** The latest move, for the people: which way it went (`id` changes with each), whether the vendor stood waiting. */
  move?: { id: number; route: string; waiting: boolean; harm: boolean;
    /** The vendor leaves the counter with this move (answered, or turned away); defaults to the line getting shorter. */
    leaves?: boolean } | null;
  /** A place to light and turn the camera toward (stage 2 shows the open setting's place). */
  view?: Spot | null;
};

// Every place must be in sight of the room camera, which looks in from the front right: the hall's awning (x 4.9–7.3,
// z -2.9 to -0.5), the VENDOR SERVICE sign (z -3.8) and the ledger board over the counter hide what stands behind them
// (checked 2026-11-29 by ray from the camera at 1440×900). So the cart stands in front of Paul's table, the docket
// cabinet in the gap behind the counter's right end, and the example board at the back left.
const at: Record<Spot, THREE.Vector2> = {
  intake: new THREE.Vector2(2.3, 3.7),
  counter: new THREE.Vector2(1.1, -.3),
  cart: new THREE.Vector2(4.1, -.1),
  claude: new THREE.Vector2(-1.4, .7),
  table: new THREE.Vector2(5.6, -1.45),
  cabinet: new THREE.Vector2(2.2, -3.4),
  board: new THREE.Vector2(-2.4, -3.0),
};
/** A point over one of the floor's places, in world coordinates, for the room's labels. */
export function lanesPoint(spot: Spot, height = 1.2): readonly [number, number, number] {
  return [at[spot].x, height, at[spot].y];
}
const laneColor: Record<Exclude<Spot, "intake">, string> = {
  counter: "#3f8f57", cart: "#3d5f8a", claude: "#7b4fa0", table: "#c98a12", cabinet: "#8a6a3a", board: "#2f8f86",
};
const floor = .318;
const routeSpot: Record<string, Spot> = { post: "counter", batch: "cart", repair: "claude", review: "table", docket: "cabinet", example: "board" };

export function buildLanesRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const dark = kit.material("#3f4b49");
  const wood = kit.material("#7a5a3a");
  // The intake mat and tray at the front.
  kit.box(room, [at.intake.x, .33, at.intake.y], [1.3, .03, .8], kit.material("#e8dcc0"), true);
  kit.box(room, [at.intake.x, .85, at.intake.y - .1], [.7, .08, .45], wood, true);
  kit.box(room, [at.intake.x, .55, at.intake.y - .1], [.08, .5, .08], dark);
  kit.sign(room, "SLIP INTAKE", [at.intake.x, .55, at.intake.y + .43], 1.1, ["#3f4b49", "#eef2df"]);
  // The batch cart.
  kit.box(room, [at.cart.x, .72, at.cart.y], [1.3, .08, .75], kit.material("#3d5f8a"), true);
  kit.box(room, [at.cart.x - .62, 1.05, at.cart.y], [.06, .7, .7], dark);
  for (const dx of [-.5, .5]) for (const dz of [-.3, .3]) kit.cylinder(room, [at.cart.x + dx, .42, at.cart.y + dz], .1, .06, dark).rotation.x = Math.PI / 2;
  kit.sign(room, "BATCH CART · BACK WITHIN 24 H", [at.cart.x, .5, at.cart.y + .42], 1.8, ["#23395b", "#e3efff"]);
  // Claude's kiosk.
  kit.box(room, [at.claude.x, .8, at.claude.y], [.45, 1.0, .35], dark, true);
  kit.sign(room, "CLAUDE · RE-READ", [at.claude.x, .55, at.claude.y + .2], .9, ["#4a2f63", "#f1e6ff"]);
  // Paul's review table.
  kit.box(room, [at.table.x, .86, at.table.y], [1.6, .08, .95], wood, true);
  for (const dx of [-.72, .72]) for (const dz of [-.4, .4]) kit.box(room, [at.table.x + dx, .43, at.table.y + dz], [.07, .86, .07], dark);
  kit.sign(room, "PAUL · REVIEW", [at.table.x, .58, at.table.y + .5], 1.1, ["#5b4a22", "#fff1cf"]);
  // The docket cabinet (its drawers are dynamic, so a lookup can open one) and the example board.
  kit.box(room, [at.cabinet.x, .95, at.cabinet.y], [.8, 1.3, .6], kit.material("#6b6f6a"), true);
  kit.sign(room, "SIGNED DOCKETS", [at.cabinet.x, 1.85, at.cabinet.y + .31], 1.1, ["#3f4b49", "#eef2df"]);
  kit.box(room, [at.board.x, 1.55, at.board.y], [1.3, 1.0, .08], kit.material("#b58a55"), true);
  for (const dx of [-.55, .55]) kit.box(room, [at.board.x + dx, .55, at.board.y], [.06, 1.1, .06], dark);
  kit.sign(room, "CLAUDE'S EXAMPLES", [at.board.x, 2.2, at.board.y + .05], 1.4, ["#1f5f59", "#e6fbf6"]);

  // The lanes, painted from the intake to each place.
  const lanes = (Object.keys(laneColor) as (keyof typeof laneColor)[]).map((spot) => {
    const from = at.intake, to = at[spot];
    const length = from.distanceTo(to);
    const material = new THREE.MeshBasicMaterial({ color: laneColor[spot], transparent: true, opacity: .45, depthWrite: false });
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(.26, length), material);
    strip.rotation.x = -Math.PI / 2;
    strip.rotation.z = Math.atan2(to.x - from.x, to.y - from.y) + Math.PI;
    strip.position.set((from.x + to.x) / 2, floor + .004 * (Object.keys(laneColor).indexOf(spot) + 1), (from.y + to.y) / 2);
    scene.add(strip);
    return { spot, material };
  });

  // Dynamic: the cabinet's drawers, a docket card, slips on the cart, pins on the board, Paul's slot markers, the kiosk
  // screen, the token.
  const drawerOff = new THREE.MeshStandardMaterial({ color: "#7d827c" });
  const drawerLit = new THREE.MeshStandardMaterial({ color: "#d9c58f", emissive: "#e8c45a", emissiveIntensity: .7 });
  const drawers = [.55, .95, 1.35].map((y) => {
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(.66, .3, .06), drawerOff);
    drawer.position.set(at.cabinet.x, y, at.cabinet.y + .31);
    scene.add(drawer);
    return drawer;
  });
  const docketCard = new THREE.Mesh(new THREE.BoxGeometry(.26, .02, .2), new THREE.MeshStandardMaterial({ color: "#fff6dc", emissive: "#f0d58a", emissiveIntensity: .4 }));
  docketCard.visible = false;
  scene.add(docketCard);
  const cartStack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1, .6), new THREE.MeshStandardMaterial({ color: "#f4ecd8" }));
  cartStack.position.set(at.cart.x, .78, at.cart.y);
  cartStack.visible = false;
  scene.add(cartStack);
  const pins = Array.from({ length: 8 }, (_, index) => {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(.22, .3, .02), new THREE.MeshStandardMaterial({ color: "#f4ecd8" }));
    pin.position.set(at.board.x - .45 + (index % 4) * .3, 1.75 - Math.floor(index / 4) * .4, at.board.y + .06);
    pin.visible = false;
    scene.add(pin);
    return pin;
  });
  const slotMaterials = { free: new THREE.MeshStandardMaterial({ color: "#e8dcc0" }), used: new THREE.MeshStandardMaterial({ color: "#c98a12", emissive: "#c98a12", emissiveIntensity: .35 }) };
  const slots = Array.from({ length: 12 }, (_, index) => {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(.22, .03, .16), slotMaterials.free);
    slot.position.set(at.table.x - .6 + (index % 6) * .24, .92, at.table.y - .15 + Math.floor(index / 6) * .3);
    slot.visible = false;
    scene.add(slot);
    return slot;
  });
  const screen = new THREE.Mesh(new THREE.BoxGeometry(.38, .26, .03), new THREE.MeshStandardMaterial({ color: "#2b2238", emissive: "#a77be0", emissiveIntensity: 0 }));
  screen.position.set(at.claude.x, 1.42, at.claude.y + .1);
  scene.add(screen);
  const token = new THREE.Mesh(new THREE.BoxGeometry(.3, .02, .22), new THREE.MeshStandardMaterial({ color: "#fffaf0", emissive: "#fff3c4", emissiveIntensity: .6 }));
  token.visible = false;
  scene.add(token);

  // ---- People ------------------------------------------------------------------------------------------------------------
  const people = new THREE.Group();
  scene.add(people);
  const coats = ["#b0603e", "#5f8f5b", "#4f7fa3", "#8a6a3a", "#a34f6a", "#6f8f86", "#9a7f3a", "#5c6f8f"];
  const queueDir = new THREE.Vector2().subVectors(at.intake, at.counter).normalize();
  const queueSpot = (index: number) => at.counter.clone().addScaledVector(queueDir, .7 + index * .52).add(new THREE.Vector2(index % 2 ? .12 : -.12, 0));
  const vendors = coats.map((coat, index) => {
    const actor = makePerson(kit, people, [coat, index % 3 ? "#e0b48f" : "#8a5a3c", index % 2 ? "#2a211c" : "#6b4a2f"], .96 + (index % 3) * .03, 0);
    const spot = queueSpot(index);
    actor.person.position.set(spot.x, .31, spot.y);
    actor.person.rotation.y = Math.atan2(-queueDir.x, -queueDir.y);
    actor.person.visible = false;
    return actor;
  });
  /** Vendors leaving the counter (answered or turned away): a small pool, so a quick run of moves doesn't cut one short. */
  const door = new THREE.Vector2(-.6, 6.4);
  const paperMaterial = new THREE.MeshStandardMaterial({ color: "#fffaf0", emissive: "#fff3c4", emissiveIntensity: .3 });
  type Leaver = { actor: RoomResident; path: THREE.Vector2[]; until: number; confirmed: boolean; paper: THREE.Mesh; active: boolean };
  const leavers: Leaver[] = ["#7f5a8f", "#4f8a7a", "#a0703a"].map((coat, index) => {
    const actor = makePerson(kit, people, [coat, index % 2 ? "#c48b68" : "#8a5a3c", "#2a211c"], .98, 3 + index);
    actor.person.visible = false;
    const paper = new THREE.Mesh(new THREE.BoxGeometry(.18, .006, .24), paperMaterial);
    paper.position.set(.14, .95, .26);
    paper.rotation.x = -.7;
    actor.person.add(paper);
    actor.hold(paper);
    return { actor, path: [], until: 0, confirmed: false, paper, active: false };
  });
  // Inez and Paul are the room's residents (the people you talk to); without them, the room makes its own.
  const inez = residents[0] ?? makePerson(kit, people, ["#a34f6a", "#c48b68", "#2a211c"], .98, 1);
  const paul = residents[1] ?? makePerson(kit, people, ["#5b4a22", "#c48b68", "#2a211c"], 1, 2);
  const inezHome = new THREE.Vector2(1.45, 3.35);
  const paulHome = new THREE.Vector2(3.05, -.85);
  const paulAtTable = new THREE.Vector2(at.table.x, at.table.y + .78);
  const inezAtBoard = new THREE.Vector2(at.board.x, at.board.y + .85);
  // Inez's way to the board and back: round the front of Claude's kiosk and the counter's left end, never through them.
  const toBoard = [new THREE.Vector2(.6, 1.2), new THREE.Vector2(-1.0, .1), inezAtBoard];
  const fromBoard = [new THREE.Vector2(-1.0, .1), new THREE.Vector2(.6, 1.2), inezHome];
  inez.person.position.set(inezHome.x, .31, inezHome.y);
  paul.person.position.set(paulHome.x, .31, paulHome.y);
  type Walk = { path: THREE.Vector2[]; then?: () => void };
  const walks = new Map<RoomResident, Walk>();
  /** What each resident is doing at their stop, until when. */
  let paulBeat: { kind: "scan" | "idle"; until: number } = { kind: "idle", until: 0 };
  let inezBeat: { kind: "pin" | "hand" | "idle"; until: number } = { kind: "idle", until: 0 };
  let pinsShown = 0;
  let pinsWanted = 0;
  let clock = 0;

  /** Turn smoothly toward a point on the floor. */
  function turnToward(body: THREE.Object3D, toward: THREE.Vector2, delta: number) {
    const want = Math.atan2(toward.x - body.position.x, toward.y - body.position.z);
    let turn = want - body.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    body.rotation.y += turn * Math.min(1, delta * 6);
  }
  /** One step along a path; true once the path is done. */
  function stride(actor: RoomResident, path: THREE.Vector2[], delta: number, time: number, speed = 1.25) {
    const body = actor.person;
    const next = path[0];
    if (!next) return true;
    const dx = next.x - body.position.x, dz = next.y - body.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < .05) { path.shift(); return path.length === 0; }
    const step = Math.min(distance, speed * delta);
    body.position.x += dx / distance * step;
    body.position.z += dz / distance * step;
    turnToward(body, next, delta * 2);
    actor.walk(time * 8.5 + body.id, 1);
    return false;
  }
  const send = (actor: RoomResident, path: THREE.Vector2[], then?: () => void) => walks.set(actor, { path: path.map((point) => point.clone()), then });

  // The ledger board, hanging over the counter.
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 560;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.4), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  // Behind the counter, clear of the hall's two pendant lamps (z -1.3), which hid its clock and its close line at z -2.
  board.position.set(1.1, 2.95, -2.6);
  scene.add(board);
  for (const dx of [-1.4, 1.4]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, 1.2), new THREE.MeshStandardMaterial({ color: "#222" }));
    wire.position.set(1.1 + dx, 4.25, -2.6);
    scene.add(wire);
  }

  let drawn = "";
  let tokenId = -1;
  let moveId = -1;
  let lastWaiting = 0;
  let primed = false;
  let path: THREE.Vector3[] = [];
  let leg = 0, along = 0, speed = 6, restUntil = 0, last = 0;
  let flash: Spot | null = null;
  let view: Spot | null = null;
  let closed = false;
  let lastEnd: Spot | null = null;
  let lastEndAt = -100;
  let drawerUntil = 0;
  let screenUntil = 0;

  function draw(lanesScene: LanesScene | null) {
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#1f2624";
    g.fillRect(0, 0, canvas.width, canvas.height);
    // Paul's clock.
    const clockState = lanesScene?.clock ?? { minutes: 0, limit: 48 };
    const cx = 200, cy = 250, r = 170;
    g.fillStyle = "#f4ecd8"; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    const share = Math.min(1.2, clockState.minutes / Math.max(1, clockState.limit));
    g.fillStyle = share > 1 ? "#d8402b" : "#c98a12";
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r - 14, -Math.PI / 2, -Math.PI / 2 + Math.min(1, share) * Math.PI * 2); g.closePath(); g.fill();
    g.strokeStyle = "#1f2624"; g.lineWidth = 10;
    g.beginPath(); g.moveTo(cx, cy); const hand = -Math.PI / 2 + Math.min(1.2, share) * Math.PI * 2; g.lineTo(cx + Math.cos(hand) * (r - 30), cy + Math.sin(hand) * (r - 30)); g.stroke();
    // The board is about 250 px wide on a 1440×900 screen, so a canvas pixel shows at about a fifth: text is drawn at
    // 60 px or more so it reads at about 12 px, and only the latest four lines fit.
    g.fillStyle = "#f4ecd8"; g.font = "bold 64px Inter, Arial, sans-serif"; g.textAlign = "center";
    g.fillText(`${clockState.minutes}/${clockState.limit} MIN`, cx, cy + r + 80);
    g.textAlign = "left";
    // The ledger.
    const rows = (lanesScene?.ledger.rows ?? []).slice(-4);
    const colors = { matches: "#5fae73", held: "#e0a43a", batch: "#7ab8ff", off: "#ff5a45", late: "#b9b2a4" } as const;
    const words = { matches: "MATCHES", held: "WITH PAUL", batch: "IN BATCH", off: "OFF", late: "FOLLOW-UP" } as const;
    if (!rows.length) { g.fillStyle = "#b9b2a4"; g.font = "bold 64px Inter, Arial, sans-serif"; g.fillText("LEDGER", 430, 120); }
    rows.forEach((row, index) => {
      const y = 20 + index * 100;
      g.fillStyle = "#f4ecd8"; g.font = "bold 62px Inter, Arial, sans-serif";
      g.fillText(row.label.length > 11 ? `${row.label.slice(0, 10)}…` : row.label, 430, y + 70);
      g.fillStyle = colors[row.state] ?? colors.late; g.font = "bold 60px Inter, Arial, sans-serif";
      g.fillText(words[row.state] ?? words.late, 880, y + 70);
    });
    if (lanesScene?.ledger.closed) {
      const off = lanesScene.ledger.rows.filter(({ state: line }) => line === "off").length;
      g.fillStyle = off ? "#ff5a45" : "#5fae73";
      g.fillRect(420, 430, 840, 110);
      g.fillStyle = "#1f2624"; g.font = `bold ${off ? 52 : 70}px Inter, Arial, sans-serif`;
      g.fillText(off ? `DOESN'T RECONCILE · ${off} OFF` : "RECONCILES", 445, 507);
    }
    texture.needsUpdate = true;
  }

  /** A vendor at the front of the line is answered (or turned away) and walks out of the hall. */
  function leave(confirmed: boolean) {
    const leaver = leavers.find(({ active }) => !active) ?? leavers[0];
    const front = queueSpot(0);
    leaver.active = true;
    leaver.confirmed = confirmed;
    leaver.paper.visible = confirmed;
    leaver.actor.person.visible = true;
    leaver.actor.person.position.set(front.x, .31, front.y);
    leaver.actor.person.rotation.y = Math.atan2(-queueDir.x, -queueDir.y);
    // A confirmation is handed over at the counter first; a turned-away vendor just goes.
    leaver.until = clock + (confirmed ? 1.3 : .4);
    leaver.path = [new THREE.Vector2(front.x - 1.1, front.y + .9), new THREE.Vector2(-.6, 2.6), door.clone()];
  }

  /** The people's answer to a move: where the slip went decides who acts. */
  function react(move: NonNullable<LanesScene["move"]>) {
    const spot = routeSpot[move.route];
    inezBeat = { kind: "hand", until: clock + .9 };
    if (move.route === "review") {
      send(paul, [paulAtTable], () => { paulBeat = { kind: "scan", until: clock + 4.2 }; });
    } else if (move.route === "example") {
      pinsWanted += 1;
      send(inez, toBoard, () => {
        inezBeat = { kind: "pin", until: clock + 1.4 };
        pinsShown = pinsWanted;
      });
    } else if (move.route === "docket") {
      drawerUntil = clock + 2.2;
    } else if (move.route === "repair") {
      screenUntil = clock + 2;
    }
    if (spot) { lastEnd = spot; lastEndAt = clock; }
  }

  function apply(lanesScene: LanesScene | null) {
    const key = lanesScene ? JSON.stringify([lanesScene.clock, lanesScene.ledger]) : "none";
    if (key !== drawn) { drawn = key; draw(lanesScene); }
    const batch = Math.min(20, lanesScene?.sent.batch ?? 0);
    cartStack.visible = batch > 0;
    cartStack.scale.y = Math.max(.02, batch * .035);
    cartStack.position.y = .76 + cartStack.scale.y / 2;
    // A pin appears when Inez gets to the board (a skip or a whole day at once shows them all).
    const examples = Math.min(8, lanesScene?.sent.example ?? 0);
    if (examples < pinsWanted || !lanesScene) { pinsWanted = examples; pinsShown = examples; }
    if (examples > pinsWanted + 1) { pinsWanted = examples; pinsShown = examples; }
    const total = Math.min(12, lanesScene?.slots.total ?? 0);
    slots.forEach((slot, index) => { slot.visible = index < total; slot.material = index < (lanesScene?.slots.used ?? 0) ? slotMaterials.used : slotMaterials.free; });
    const waiting = lanesScene?.waiting ?? 0;
    vendors.forEach((actor, index) => { actor.person.visible = index < waiting; });
    view = lanesScene?.view ?? null;
    closed = !!lanesScene?.ledger.closed;
    const move = lanesScene?.move ?? null;
    // Only moves made while the room is watching are acted out (not the state a stage opens on).
    const watching = primed;
    primed = !!lanesScene;
    if (move && move.id !== moveId) {
      moveId = move.id;
      if (watching) {
        react(move);
        // Someone left the line: answered at the counter when the slip posted, turned away otherwise.
        if (move.leaves ?? (waiting < lastWaiting && move.waiting)) leave(move.route === "post" && !move.harm);
      }
    }
    if (!move) moveId = -1;
    lastWaiting = waiting;
    if (lanesScene?.token && lanesScene.token.id !== tokenId) {
      tokenId = lanesScene.token.id;
      path = lanesScene.token.path.map((spot) => new THREE.Vector3(at[spot].x, 1.05, at[spot].y));
      leg = 0; along = 0; restUntil = 0;
      speed = Math.max(5, path.slice(1).reduce((sum, point, index) => sum + point.distanceTo(path[index]), 0) / .7);
      token.position.copy(path[0]);
      token.visible = true;
      (token.material as THREE.MeshStandardMaterial).emissive.set(lanesScene.token.harm ? "#ff5a45" : "#fff3c4");
      // The lane to light: where the slip ended up, or the kiosk when it went back to Claude and returned.
      const end = lanesScene.token.path.at(-1)!;
      flash = end !== "intake" ? end : lanesScene.token.path.includes("claude") ? "claude" : null;
    }
    if (!lanesScene?.token) { token.visible = false; tokenId = -1; flash = null; }
  }
  apply(null);

  // The camera frames the floor from the intake to the back wall, leaning toward where the latest move landed (or the
  // place a stage-2 page is about), so the token, the people and the place are in frame with the box at the bottom left.
  // Shifted left and back of the floor's middle so the intake, at the front left, stands clear of the conversation box.
  const centre = new THREE.Vector3(.55, .9, -.1);
  const focusAt = new THREE.Vector3();
  function focus() {
    focusAt.copy(centre);
    // A stage-2 page centres its own place: the plan box sits low and wide, and the camera's target shows just above it.
    if (view) return focusAt.set(at[view].x, .9, at[view].y);
    // At close the day ends on the ledger board over the counter, so the camera looks up at it.
    if (closed) return focusAt.set(board.position.x, 2.3, board.position.z);
    const lean = clock - lastEndAt < 6 ? lastEnd : null;
    if (lean) {
      const shift = new THREE.Vector3(at[lean].x, .9, at[lean].y).sub(centre).multiplyScalar(.3);
      // Only toward the front or back, never sideways: every place already fits between the box and the screen's right
      // edge, and a sideways turn slides the intake under the box or Paul's table off the edge while the next slip's
      // answers are up. (1, 0, -1) is screen right from this camera.
      const sideways = (shift.x - shift.z) / 2;
      shift.x -= sideways;
      shift.z += sideways;
      focusAt.add(shift);
    }
    return focusAt;
  }

  function tickPeople(delta: number, time: number) {
    // Paul: by the counter end with the vendors between moves; at his table, scanning, when a slip is sent to him.
    const paulWalk = walks.get(paul);
    if (paulWalk && stride(paul, paulWalk.path, delta, time)) { walks.delete(paul); paulWalk.then?.(); }
    if (!walks.has(paul)) {
      const atTable = paul.person.position.distanceTo(new THREE.Vector3(paulAtTable.x, paul.person.position.y, paulAtTable.y)) < .3;
      if (paulBeat.kind === "scan" && clock < paulBeat.until) {
        turnToward(paul.person, at.table, delta);
        paul.work(time * 6, "scan");
      } else if (atTable) {
        paulBeat = { kind: "idle", until: 0 };
        send(paul, [paulHome]);
      } else {
        turnToward(paul.person, queueSpot(0), delta);
        if ((Math.floor(clock / 4) % 3) === 0) paul.act("Idle_Talking_Loop"); else paul.work(time * 2.2, "general");
      }
    }
    // Inez: at the intake, taking each slip in and sending it down its lane; at the board to pin examples.
    const inezWalk = walks.get(inez);
    if (inezWalk && stride(inez, inezWalk.path, delta, time)) { walks.delete(inez); inezWalk.then?.(); }
    if (!walks.has(inez)) {
      const atBoard = inez.person.position.distanceTo(new THREE.Vector3(inezAtBoard.x, inez.person.position.y, inezAtBoard.y)) < .3;
      if (inezBeat.kind === "pin" && clock < inezBeat.until) { turnToward(inez.person, at.board, delta); inez.act("Interact"); }
      else if (atBoard) { inezBeat = { kind: "idle", until: 0 }; send(inez, fromBoard); }
      else if (inezBeat.kind === "hand" && clock < inezBeat.until) { turnToward(inez.person, at.counter, delta); inez.act("PickUp_Table"); }
      else { turnToward(inez.person, at.intake, delta); inez.work(time * 2.4, "pack"); }
    }
    // The line at the counter: standing, chatting now and then.
    for (const [index, actor] of vendors.entries()) if (actor.person.visible) {
      if ((Math.floor(clock / 5) + index) % 3 === 0) actor.act("Idle_Talking_Loop"); else actor.walk(0, 0);
    }
    for (const leaver of leavers) {
      if (!leaver.active) continue;
      if (clock < leaver.until) { if (leaver.confirmed) leaver.actor.act("Interact"); else leaver.actor.walk(0, 0); continue; }
      if (stride(leaver.actor, leaver.path, delta, time, 1.6)) { leaver.active = false; leaver.actor.person.visible = false; }
    }
  }

  return {
    set: (lanesScene: LanesScene | null) => apply(lanesScene),
    focus,
    zoom: 1.35,
    drivesResidents: true,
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
          if (along >= 1) { leg += 1; along = 0; if (leg >= path.length - 1) restUntil = now + 1400; }
          token.position.lerpVectors(from, to, t);
          token.position.y += Math.sin(t * Math.PI) * .35;
          token.rotation.y = time * 3;
        } else if (!restUntil) restUntil = now + 1400;
        else if (now > restUntil) token.visible = false;
      }
      for (const lane of lanes) lane.material.opacity = (token.visible && flash === lane.spot) || view === lane.spot ? .8 + Math.sin(time * 8) * .15 : .45;
      (screen.material as THREE.MeshStandardMaterial).emissiveIntensity = clock < screenUntil || view === "claude" ? 1.2 : .15;
      // A docket lookup: the middle drawer lights and slides open, and the signed docket comes out onto the floor's slip.
      const drawerOpen = clock < drawerUntil;
      drawers.forEach((drawer, index) => {
        drawer.material = drawerOpen && index === 1 || view === "cabinet" && index === 1 ? drawerLit : drawerOff;
        const want = at.cabinet.y + .31 + (drawerOpen && index === 1 ? .28 : 0);
        drawer.position.z += (want - drawer.position.z) * Math.min(1, delta * 6);
      });
      docketCard.visible = drawerOpen;
      if (drawerOpen) {
        const t = Math.min(1, (2.2 - (drawerUntil - clock)) / 1.2);
        docketCard.position.set(at.cabinet.x + t * .2, 1.0 + Math.sin(t * Math.PI) * .25, at.cabinet.y + .5 + t * .5);
        docketCard.rotation.y = t * 1.5;
      }
      pins.forEach((pin, index) => { pin.visible = index < pinsShown; });
      tickPeople(delta, time);
    },
  };
}
