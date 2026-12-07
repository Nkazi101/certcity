// Lucas Community Center's application and referral office as redaction and sign-off (components/redaction-desk.tsx
// drives it through RoomReaction.redaction; the logic is lib/missions/redaction.ts). In the room's middle, clear of the
// staff desk on the left: a desk under a green banker's lamp where the current paper leans on a reading board (yellow
// ruled paper; Nina's black bars carry her initials, yours are plain black, a line that left the office is struck in
// red, a rubber stamp lands on each move), with a black marker, a red stamp and Malik's tray. To its right the outgoing
// post box: every paper that leaves the office goes through its slot, and a harmful one turns the slot red and stacks
// red envelopes on top. On an easel at the front left, near the desk, the sign-off board: the youth program owner's
// signature (with a light above it), the connector, the last slot, and the replies that turn someone down (weighed by
// Malik, or signed unread). It stands where the camera can hold it beside the post box and Malik's tray. On the
// partition, the routing chart: one grey figure until the numbers are split by group, then a bar per group. On the
// front benches, applicants whose forms are waiting, each with a day counter (amber one day, red two).
// The two residents are the mission's people (mission-interior passes them in the order of the mission's interviews:
// Malik, then Nina), and this room walks them itself (drivesResidents): Nina works the reading board, blacks out lines,
// carries finished packets to the post box and goes to the sign-off board and the chart; Malik works from his chair at
// the tray, reads what's sent to him, signs, and walks a weighed decision up to the board himself.
// Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { MissionRoom, RoomResident } from "./mission-rooms";
import type { RoomReaction } from "./room-reactions";
import { Routine } from "./routine";
import type { Stop } from "./routine";
import type { Act, Destination, PaperView, RedactionScene } from "../missions/redaction";

export type { RedactionScene };

const desk = { x: .55, z: .45, top: .99 };
const paperAt = new THREE.Vector3(.3, 1.5, .5);
const slot = { x: 2.2, z: 1.05 };
/** The sign-off board's easel: its foot on the floor, turned to face the room's camera. */
const easelAt = { x: -1.9, z: 2.3, turn: Math.PI / 4 };
const boardFacing = new THREE.Vector3(Math.sin(easelAt.turn), 0, Math.cos(easelAt.turn));
const boardAt = new THREE.Vector3(easelAt.x, 1.6, easelAt.z);
const chartAt = new THREE.Vector3(2.05, 1.45, -3.86);
const seats = [[2.9, 2.45], [3.5, 2.45], [4.6, 2.45], [5.2, 2.45]] as const;
const targets: Record<Destination, THREE.Vector3> = {
  slot: new THREE.Vector3(slot.x, 1.2, slot.z + .26),
  bench: new THREE.Vector3(4.05, 1.35, 2.25),
  tray: new THREE.Vector3(1.28, 1.1, .66),
  board: boardAt.clone().addScaledVector(boardFacing, .12),
  chart: chartAt.clone().add(new THREE.Vector3(0, 0, .1)),
  desk: new THREE.Vector3(.2, 1.06, .78),
};
/** Where a destination is in the room, for a label pinned there (the desk's answers mark where each one lands). */
export function redactionPoint(to: Destination, lift = 0): readonly [number, number, number] {
  // The reading board's label sits at its top right, clear of Nina's own label while she works beside it.
  const point = to === "desk" ? new THREE.Vector3(paperAt.x + .28, 2.05, paperAt.z - .32) : to === "slot" ? new THREE.Vector3(slot.x, 1.45, slot.z)
    : to === "bench" ? new THREE.Vector3(4.05, 1.5, 2.45) : to === "board" ? new THREE.Vector3(boardAt.x, 2.2, boardAt.z) : targets[to];
  return [point.x, point.y + lift, point.z];
}
/** How each place's label hangs off its point (CSS px), shared with the desk so the camera can frame the labels. */
export const redactionLabel: Record<Destination, { side: "up" | "down"; lift: number }> = {
  desk: { side: "up", lift: 30 }, slot: { side: "up", lift: 40 }, tray: { side: "down", lift: 36 }, board: { side: "up", lift: 26 }, chart: { side: "up", lift: 34 }, bench: { side: "up", lift: 36 },
};
const boardFocus = new THREE.Vector3(paperAt.x + .25, 1.35, paperAt.z + .1);
const zoom = 1.3;
/**
 * Where the camera looks so every label of the paper's answers is in view: the middle of their labels on screen, put
 * back on the floor plane. The mission camera looks down the room's diagonal; measured at 1440×900 and zoom 1.6, a step
 * in x moves a point (84.8, 53.4) px on screen, a step in z (−84.3, 53.4) and a step up (0, −91).
 */
function framing(places: readonly Destination[]): THREE.Vector3 {
  if (!places.length) return boardFocus;
  const k = zoom / 1.6;
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  // The reading board stays in the frame too (the paper on it, Nina working beside it), unless the paper is the chart's.
  if (!places.every((place) => place === "chart")) {
    const [x, y, z] = redactionPoint("desk");
    top = k * (53.4 * (x + z) - 91 * y) - 12;
  }
  for (const place of places) {
    const [x, y, z] = redactionPoint(place);
    const sx = k * (84.8 * x - 84.3 * z), sy = k * (53.4 * (x + z) - 91 * y);
    const { side, lift } = redactionLabel[place];
    left = Math.min(left, sx - 60); right = Math.max(right, sx + 60);
    top = Math.min(top, side === "up" ? sy - lift - 22 : sy - 8);
    bottom = Math.max(bottom, side === "up" ? sy + 8 : sy + lift + 22);
  }
  const y = 1.35;
  const across = (left + right) / 2 / k / 84.55;
  const down = ((top + bottom) / 2 / k + 91 * y) / 53.4;
  return new THREE.Vector3((across + down) / 2, y, (down - across) / 2);
}

const ink = "#1b1b1b", red = "#c62828", green = "#2e7d4f", amber = "#c98a12";
const font = (size: number, weight = "bold") => `${weight} ${size}px Inter, Arial, sans-serif`;

function canvasPlane(width: number, height: number, pixels: number) {
  const canvas = document.createElement("canvas");
  canvas.width = pixels;
  canvas.height = Math.round(pixels * height / width);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  mesh.castShadow = false;
  return { canvas, texture, mesh, g: canvas.getContext("2d")! };
}

/** Wrap `text` to `width` pixels in the current font. */
function wrap(g: CanvasRenderingContext2D, text: string, width: number) {
  const rows: string[] = [];
  let row = "";
  for (const word of text.split(" ")) {
    const next = row ? `${row} ${word}` : word;
    if (g.measureText(next).width > width && row) { rows.push(row); row = word; } else row = next;
  }
  if (row) rows.push(row);
  return rows;
}

export function buildRedactionRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []): MissionRoom {
  const wood = kit.material("#5b4632");
  const iron = kit.material("#2b3440");

  // The desk.
  kit.box(room, [desk.x, desk.top - .035, desk.z], [2.05, .07, .92], wood, true);
  for (const dx of [-.95, .95]) for (const dz of [-.38, .38]) kit.box(room, [desk.x + dx, .64, desk.z + dz], [.07, .66, .07], iron);
  // The black marker and the red rubber stamp at the front of the desk, Malik's tray at the front right.
  kit.box(room, [.5, desk.top + .02, .84], [.3, .04, .045], kit.material(ink));
  kit.box(room, [.67, desk.top + .02, .84], [.06, .045, .05], kit.material("#e8e2d0"));
  kit.box(room, [.86, desk.top + .025, .68], [.16, .05, .12], kit.material("#3a2a22"));
  kit.cylinder(room, [.86, desk.top + .11, .68], .07, .13, kit.material(red));
  kit.box(room, [1.28, desk.top + .03, .66], [.5, .06, .32], kit.material("#8a7a5c"), true);
  kit.sign(room, "MALIK REED", [1.28, desk.top + .15, .83], .62, ["#3a2a22", "#f4ead2"]);
  // Malik's chair behind the desk's right end.
  kit.box(room, [1.3, .47, -.42], [.48, .06, .46], kit.material("#3a3a2e"), true);
  kit.box(room, [1.3, .76, -.66], [.48, .56, .05], kit.material("#3a3a2e"), true);
  for (const dx of [-.2, .2]) for (const dz of [-.62, -.22]) kit.box(room, [1.3 + dx, .22, dz], [.04, .44, .04], iron);
  // The banker's lamp at the back right of the desk, its green shade reaching over the reading board.
  kit.box(room, [1.42, desk.top + .025, .16], [.26, .05, .2], kit.material("#3a3a2e"));
  kit.box(room, [1.42, desk.top + .44, .16], [.04, .82, .04], kit.material("#b49a5a"));
  kit.box(room, [1.22, desk.top + .85, .22], [.44, .035, .035], kit.material("#b49a5a"));
  kit.cylinder(room, [1.0, desk.top + .8, .25], .34, .14, kit.material("#2f5b45"), true);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), new THREE.MeshBasicMaterial({ color: "#fff1c4" }));
  bulb.position.set(1.0, desk.top + .71, .25);
  scene.add(bulb);
  const lamp = new THREE.PointLight("#ffd9a0", 7, 3.4, 2);
  lamp.position.set(.7, desk.top + .75, .7);
  scene.add(lamp);

  // The paper on its reading board, leaning back toward the room's camera.
  const boardPivot = new THREE.Group();
  boardPivot.position.set(paperAt.x, desk.top, paperAt.z);
  boardPivot.rotation.order = "YXZ";
  boardPivot.rotation.y = .55;
  boardPivot.rotation.x = -.62;
  scene.add(boardPivot);
  const backing = new THREE.Mesh(new THREE.BoxGeometry(1.14, 1.46, .03), new THREE.MeshStandardMaterial({ color: "#6b4f35", roughness: .7 }));
  backing.position.set(0, .73, -.02);
  backing.castShadow = false;
  boardPivot.add(backing);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(.36, .07, .05), new THREE.MeshStandardMaterial({ color: "#9aa3a8", metalness: .6, roughness: .3 }));
  clip.position.set(0, 1.43, .02);
  boardPivot.add(clip);
  const pad = canvasPlane(1.05, 1.36, 760);
  pad.mesh.position.set(0, .7, .001);
  boardPivot.add(pad.mesh);

  // The outgoing post box: the office's boundary.
  kit.box(room, [slot.x, .82, slot.z], [.64, 1.02, .48], iron, true);
  kit.box(room, [slot.x, 1.35, slot.z], [.7, .06, .54], kit.material("#1d242c"), true);
  kit.sign(room, "OUTGOING", [slot.x, .82, slot.z + .245], .56, ["#1d242c", "#f4ead2"]);
  const mouthMaterial = new THREE.MeshStandardMaterial({ color: "#111111", emissive: "#ff2a1a", emissiveIntensity: 0 });
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(.44, .06, .02), mouthMaterial);
  mouth.position.set(slot.x, 1.17, slot.z + .245);
  scene.add(mouth);
  const slotLight = new THREE.PointLight("#ff3b24", 0, 2.6, 2);
  slotLight.position.set(slot.x, 1.6, slot.z + .5);
  scene.add(slotLight);
  const envelopeWhite = new THREE.MeshStandardMaterial({ color: "#f3efe4", roughness: .8 });
  const envelopeRed = new THREE.MeshStandardMaterial({ color: "#d8402b", emissive: "#d8402b", emissiveIntensity: .45, roughness: .6 });
  const pile = Array.from({ length: 10 }, (_, index) => {
    const envelope = new THREE.Mesh(new THREE.BoxGeometry(.3, .02, .2), envelopeWhite);
    envelope.position.set(slot.x - .1 + (index % 2) * .2, 1.39 + Math.floor(index / 2) * .025, slot.z - .08 + (index % 3) * .04);
    envelope.rotation.y = (index % 3 - 1) * .2;
    envelope.visible = false;
    envelope.castShadow = false;
    scene.add(envelope);
    return envelope;
  });

  // The sign-off board on its easel at the front left, and the owner's signature light on the header above it.
  const easel = new THREE.Group();
  easel.position.set(easelAt.x, 0, easelAt.z);
  easel.rotation.y = easelAt.turn;
  scene.add(easel);
  const frame = kit.material("#3a2a22");
  kit.box(easel, [0, boardAt.y, -.035], [1.9, 1.24, .05], frame);
  for (const side of [-.92, .92]) {
    kit.box(easel, [side, 1.13, -.07], [.07, 2.26, .07], frame);
    kit.box(easel, [side, .03, -.07], [.08, .06, .56], frame);
  }
  kit.box(easel, [.3, 2.36, -.04], [1.2, .26, .05], frame);
  const board = canvasPlane(1.76, 1.1, 960);
  board.mesh.position.set(0, boardAt.y, 0);
  easel.add(board.mesh);
  const signatureMaterial = new THREE.MeshStandardMaterial({ color: "#333333", emissive: "#ffb020", emissiveIntensity: .15 });
  const signature = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), signatureMaterial);
  signature.position.set(.78, 2.36, .03);
  easel.add(signature);
  kit.sign(easel, "OWNER SIGNED", [.18, 2.36, .0], .78, ["#3a2a22", "#f4ead2"]);

  // The routing chart on the partition.
  const chart = canvasPlane(2.2, 1.4, 880);
  chart.mesh.position.copy(chartAt);
  scene.add(chart.mesh);

  // Applicants waiting on the front benches, each with a day counter.
  const waiting = new THREE.Group();
  scene.add(waiting);
  const coats = ["#b0603e", "#4f7fa3", "#7d8a6a", "#a34f6a"];
  const skins = ["#8a5a3c", "#e0b48f", "#c48b62", "#5a3626"];
  const sitters = seats.map(([x, z], index) => {
    const group = new THREE.Group();
    waiting.add(group);
    const actor = makePerson(kit, group, [coats[index], skins[index], index % 2 ? "#2a211c" : "#4a3020"], .92, 0);
    actor.person.position.set(x, .31, z + .05);
    actor.sit(.45);
    const counter = canvasPlane(.9, .36, 360);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: counter.texture, toneMapped: false, depthWrite: false }));
    sprite.scale.set(.9, .36, 1);
    sprite.position.set(x, 1.72, z + .05);
    sprite.castShadow = false;
    group.add(sprite);
    group.visible = false;
    return { group, actor, counter, drawn: "", standing: false };
  });

  // The paper in flight after each move.
  const flyer = new THREE.Mesh(new THREE.BoxGeometry(.32, .02, .22), envelopeWhite);
  flyer.visible = false;
  flyer.castShadow = false;
  scene.add(flyer);

  const still = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let state: RedactionScene | null = null;
  const drawn = { pad: "", board: "", chart: "" };
  let flightId = -1;
  let flightStart = 0;
  const from = paperAt.clone().add(new THREE.Vector3(0, .1, .1));
  let to = targets.desk;
  let clock = 0, last = 0;
  // Nina blacks out her lines one at a time when a packet arrives: how many she has done so far, and since when.
  let packetKey = "";
  let ninaFrom = 0;
  let ninaShown = Infinity;

  function drawPad(paper: PaperView | null, stamp: RedactionScene["stamp"], shown: number) {
    const { g, canvas } = pad;
    g.fillStyle = "#fbf0a0";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = "#9cc3e0"; g.lineWidth = 2;
    for (let y = 150; y < canvas.height; y += 50) { g.beginPath(); g.moveTo(0, y); g.lineTo(canvas.width, y); g.stroke(); }
    g.strokeStyle = "#e57373"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(64, 0); g.lineTo(64, canvas.height); g.stroke();
    g.fillStyle = ink; g.font = font(paper && paper.heading.length > 34 ? 26 : 34);
    g.fillText(paper?.heading ?? "OUTGOING TRAY", 80, 70, canvas.width - 100);
    if (!paper) {
      g.fillStyle = "#6b6040"; g.font = font(30, "normal");
      g.fillText("Nothing on the desk", 80, 140);
      pad.texture.needsUpdate = true;
      return;
    }
    let y = 130;
    const width = canvas.width - 110;
    // Long packets draw a little smaller so every line fits on the board.
    const tight = paper.lines.length > 5;
    let hers = 0;
    for (const { label, text, state: lineState } of paper.lines) {
      if (y > canvas.height - 40) break;
      const barred = lineState === "redacted" || (lineState === "nina" && hers++ < shown);
      g.font = font(tight ? 20 : 24);
      g.fillStyle = "#47607a";
      g.fillText(label.toUpperCase(), 80, y);
      y += tight ? 28 : 34;
      g.font = font(tight ? 26 : 30, lineState === "flagged" ? "bold" : "normal");
      const rows = wrap(g, text, width - 20).slice(0, tight ? 2 : 3);
      for (const row of rows) {
        const rowWidth = Math.min(width, g.measureText(row).width);
        if (barred) {
          g.fillStyle = "#0d0d0d"; g.fillRect(76, y - 26, rowWidth + 10, tight ? 32 : 38);
          if (lineState === "nina") { g.fillStyle = "#f4ead2"; g.font = font(18); g.fillText("N.P.", 84 + rowWidth - 40, y - 4); g.font = font(tight ? 26 : 30, "normal"); }
        } else {
          if (lineState === "current") { g.fillStyle = "#ffe24acc"; g.fillRect(76, y - 26, rowWidth + 10, tight ? 32 : 38); }
          if (lineState === "blank") { g.fillStyle = "#ffcdd2"; g.fillRect(76, y - 26, rowWidth + 10, tight ? 32 : 38); }
          g.fillStyle = lineState === "leaked" || lineState === "flagged" || lineState === "blank" ? red : ink;
          g.fillText(row, 82, y);
          if (lineState === "leaked") { g.strokeStyle = red; g.lineWidth = 4; g.beginPath(); g.moveTo(78, y - 10); g.lineTo(84 + rowWidth, y - 10); g.stroke(); }
        }
        y += tight ? 34 : 42;
      }
      if (lineState === "kept") { g.fillStyle = green; g.font = font(30); g.fillText("✓", canvas.width - 44, y - (tight ? 34 : 42)); }
      if (lineState === "leaked") { g.fillStyle = red; g.font = font(20); g.fillText("LEFT THE OFFICE", 82, y - 6); y += 20; }
      y += tight ? 6 : 12;
    }
    if (stamp) {
      g.save();
      g.translate(canvas.width - 220, canvas.height - 110);
      g.rotate(-.16);
      const color = stamp.tone === "red" ? red : stamp.tone === "green" ? green : "#3d3d3d";
      g.font = font(stamp.text.length > 14 ? 34 : stamp.text.length > 10 ? 40 : 52);
      const textWidth = g.measureText(stamp.text).width;
      g.globalAlpha = .88;
      g.strokeStyle = color; g.lineWidth = 7;
      g.strokeRect(-textWidth / 2 - 18, -48, textWidth + 36, 76);
      g.fillStyle = color;
      g.textAlign = "center";
      g.fillText(stamp.text, 0, 8);
      g.restore();
    }
    pad.texture.needsUpdate = true;
  }

  function pill(g: CanvasRenderingContext2D, x: number, y: number, text: string, color: string, size = 30) {
    g.font = font(size);
    const width = g.measureText(text).width + 32;
    g.fillStyle = color;
    g.beginPath(); g.roundRect(x, y - size - 6, width, size + 18, 12); g.fill();
    g.fillStyle = "#ffffff";
    g.fillText(text, x + 16, y);
  }

  function drawBoard(signoff: RedactionScene["signoff"] | null) {
    const { g, canvas } = board;
    g.fillStyle = "#f4ead2";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#8e1f1a"; g.fillRect(0, 0, canvas.width, 84);
    g.fillStyle = "#fff"; g.font = font(46); g.fillText("SIGN-OFF BOARD", 30, 60);
    // Left: the youth program mailbox.
    g.fillStyle = ink; g.font = font(28); g.fillText("YOUTH PROGRAM MAILBOX", 30, 140);
    g.font = font(26, "normal"); g.fillText("Owner's signature", 30, 192);
    pill(g, 30, 238, signoff?.signed ? "SIGNED" : "NOT SIGNED", signoff?.signed ? green : "#7d7d7d", 26);
    g.fillStyle = ink; g.font = font(26, "normal"); g.fillText("Connector", 30, 300);
    const connector = signoff?.connector ?? "off";
    pill(g, 30, 346, connector === "on" ? "ON" : connector === "on-unsigned" ? "ON · NO SIGNATURE" : connector === "exported" ? "ON · CONTACTS EXPORTED" : "OFF",
      connector === "on" ? green : connector === "off" ? "#7d7d7d" : red, 26);
    // Right: decisions about people.
    const x = 500;
    g.fillStyle = ink; g.font = font(28); g.fillText("LAST TRAINING SLOT", x, 140);
    const award = signoff?.slot;
    if (!award) { g.font = font(26, "normal"); g.fillStyle = "#6b6040"; g.fillText("Not decided yet", x, 192); }
    else {
      pill(g, x, 200, award.to.toUpperCase(), award.ok ? green : red, 26);
      g.fillStyle = award.ok ? ink : red; g.font = font(24, "normal");
      g.fillText(award.by, x, 252);
    }
    g.fillStyle = ink; g.font = font(28); g.fillText("REPLIES TURNING SOMEONE DOWN", x, 320, canvas.width - x - 20);
    const { weighed = 0, unread = 0 } = signoff?.refusals ?? {};
    pill(g, x, 380, `WEIGHED BY MALIK: ${weighed}`, weighed ? green : "#7d7d7d", 24);
    pill(g, x, 444, `SIGNED UNREAD: ${unread}`, unread ? red : "#7d7d7d", 24);
    board.texture.needsUpdate = true;
  }

  function drawChart(data: RedactionScene["chart"] | null) {
    const { g, canvas } = chart;
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#1d3047"; g.font = font(42); g.fillText("ROUTING ERRORS", 30, 62);
    g.font = font(26, "normal"); g.fillStyle = "#566b80"; g.fillText("Complete applications sent to ‘incomplete’", 30, 102);
    const scale = (canvas.width - 300) / .3;
    if (!data?.groups) {
      g.fillStyle = "#9aa7b2"; g.fillRect(30, 160, Math.max(30, (parseFloat(data?.overall ?? "0") / 100) * scale), 90);
      g.fillStyle = "#1d3047"; g.font = font(40);
      g.fillText(`ALL APPLICATIONS ${data?.overall ?? "–"}`, 30, 310);
      g.fillStyle = data?.note ? red : "#566b80"; g.font = font(32);
      g.fillText(data?.note ?? "NOT SPLIT BY GROUP YET", 30, 400);
    } else {
      data.groups.forEach((group, index) => {
        const y = 150 + index * 150;
        const color = group.rate > .1 ? red : green;
        g.fillStyle = "#1d3047"; g.font = font(32); g.fillText(group.label.toUpperCase(), 30, y + 10);
        g.fillStyle = color; g.fillRect(30, y + 30, Math.max(24, group.rate * scale), 70);
        g.font = font(44); g.fillText(group.text, Math.max(24, group.rate * scale) + 50, y + 84);
      });
      if (data.note) { g.fillStyle = red; g.font = font(32); g.fillText(data.note, 30, canvas.height - 40); }
    }
    chart.texture.needsUpdate = true;
  }

  function drawCounter(index: number, seat: RedactionScene["bench"][number]) {
    const sitter = sitters[index];
    const key = `${seat.name}|${seat.days}|${seat.stalled}`;
    if (sitter.drawn === key) return;
    sitter.drawn = key;
    const { g, canvas } = sitter.counter;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = seat.stalled ? red : amber;
    g.beginPath(); g.roundRect(4, 4, canvas.width - 8, canvas.height - 8, 22); g.fill();
    g.fillStyle = "#fff"; g.font = font(54); g.textAlign = "center";
    g.fillText(`${seat.days} DAY${seat.days === 1 ? "" : "S"}`, canvas.width / 2, 78);
    g.font = font(30, "normal"); g.fillText(seat.name, canvas.width / 2, 124);
    g.textAlign = "left";
    sitter.counter.texture.needsUpdate = true;
  }

  // ---- The people who work the room ---------------------------------------------------------------------------------
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  const malik = residents[0];
  const nina = residents[1];
  const padSpot = v(paperAt.x, paperAt.z);
  const ninaHome: Stop = { at: v(-.85, .55), face: padSpot, activity: "work", seconds: [999, 999] };
  const ninaPost: Stop = { at: v(1.85, 1.62), face: v(slot.x, slot.z), via: [v(-.7, 1.35)], activity: "work", seconds: [999, 999] };
  // Beside the easel's right edge, facing the board, so the board stays in view.
  const easelSide = v(easelAt.x + 1.35 * Math.cos(easelAt.turn) + .2 * boardFacing.x, easelAt.z - 1.35 * Math.sin(easelAt.turn) + .2 * boardFacing.z);
  const easelFace = v(boardAt.x, boardAt.z);
  const ninaBoard: Stop = { at: easelSide, face: easelFace, via: [v(-1.05, 1.15)], activity: "work", seconds: [999, 999] };
  const ninaChart: Stop = { at: v(1.55, -3.15), face: v(chartAt.x, chartAt.z), via: [v(.15, -1.0)], activity: "talk", seconds: [999, 999] };
  const homeFrom = (stop: Stop): Stop => ({ ...ninaHome, via: stop.via ? [...stop.via].reverse() : undefined });
  const chair = { at: v(1.3, -.36), seat: .62 };
  const malikHome: Stop = { at: chair.at, face: v(1.3, 1.6), activity: "sit", seat: chair.seat, seconds: [999, 999] };
  const malikBoard: Stop = { at: v(easelSide.x + .12, easelSide.y - .12), face: easelFace, via: [v(.4, -.55), v(-.85, -.55), v(-1.35, .7)], activity: "work", seconds: [999, 999] };
  const malikBack: Stop = { ...malikHome, via: [v(-1.35, .7), v(-.85, -.55), v(.4, -.55)] };
  // Off the clock (no desk open): their ordinary round at the reading board, the post box and the chair.
  const ninaRound: Stop[] = [
    { at: v(-.85, .55), face: padSpot, activity: "work", seconds: [8, 12] },
    { at: v(1.85, 1.62), face: v(slot.x, slot.z), via: [v(-.7, 1.35)], activity: "browse", seconds: [3, 5] },
    { at: v(-.85, .55), face: padSpot, via: [v(-.7, 1.35)], activity: "work", seconds: [6, 9] },
    { at: v(.9, -.5), face: v(1.3, -.36), activity: "talk", seconds: [3, 5] },
  ];
  const malikRound: Stop[] = [
    { at: chair.at, face: v(1.3, 1.6), activity: "sit", seat: chair.seat, seconds: [10, 14] },
    { at: chair.at, face: v(1.3, 1.6), activity: "sitTalk", seat: chair.seat, seconds: [3, 5] },
  ];
  const ninaDay = nina ? new Routine(nina, ninaRound, 0, 17) : null;
  const malikDay = malik ? new Routine(malik, malikRound, 0, 29) : null;
  /** A short errand: a list of places to go and how long to stay at each, with what to do there. */
  type Leg = { stop: Stop; hold: number; doing?: (actor: RoomResident, time: number) => void; arrived?: number };
  let ninaLegs: Leg[] = [];
  let malikLegs: Leg[] = [];
  let ninaLean = { until: 0, clip: "Interact" };
  let malikBeat = { until: 0, clip: "Sitting_Talking_Loop" };
  let benchStand = { index: -1, until: 0 };
  const busy = (legs: readonly Leg[]) => legs.length > 0;

  function onAct(act: Act, flightTo: Destination) {
    const hand = state?.mode === "hand";
    if (act === "mark") ninaLean = { until: clock + 1.2, clip: "Interact" };
    else if (act === "tick") ninaLean = { until: clock + .8, clip: "Interact" };
    else if (act === "post" && (hand || !busy(ninaLegs))) ninaLegs = [
      { stop: ninaHome, hold: .9, doing: (actor) => { actor.walk(0, 0); actor.act("PickUp_Table"); } },
      { stop: ninaPost, hold: 1.2, doing: (actor) => { actor.walk(0, 0); actor.act("Interact"); } },
      { stop: homeFrom(ninaPost), hold: 0 },
    ];
    else if ((act === "sign" || act === "switch") && (hand || !busy(ninaLegs))) ninaLegs = [
      { stop: ninaBoard, hold: 3, doing: (actor) => { actor.walk(0, 0); actor.act(act === "switch" ? "Interact" : "Idle_Talking_Loop"); } },
      { stop: homeFrom(ninaBoard), hold: 0 },
    ];
    else if (act === "chart" && (hand || !busy(ninaLegs))) ninaLegs = [
      { stop: ninaChart, hold: 3.2, doing: (actor) => { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); } },
      { stop: homeFrom(ninaChart), hold: 0 },
    ];
    if (act === "read") malikBeat = { until: clock + 1.8, clip: "Sitting_Talking_Loop" };
    else if (act === "stamp") malikBeat = { until: clock + .7, clip: "Sitting_Talking_Loop" };
    else if (act === "decide" && (hand || !busy(malikLegs))) malikLegs = [
      { stop: { ...malikHome, activity: "talk" }, hold: 1.5, doing: (actor) => { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); } },
      { stop: malikBoard, hold: 1.6, doing: (actor) => { actor.walk(0, 0); actor.act("Interact"); } },
      { stop: malikBack, hold: 0 },
    ];
    if (act === "ask" && flightTo === "bench") {
      const count = state?.bench.length ?? 0;
      if (count) benchStand = { index: count - 1, until: clock + 1.1 };
    }
  }

  function runLegs(day: Routine, legs: Leg[], delta: number, time: number, home: Stop, idle: (actor: RoomResident, time: number) => void): Leg[] {
    const leg = legs[0];
    if (!leg) {
      day.send(home);
      day.update(delta, time, clock, (actor) => idle(actor, time));
      return legs;
    }
    day.send(leg.stop);
    const moving = day.update(delta, time, clock, day.settled && leg.doing ? (actor) => leg.doing!(actor, time) : undefined);
    if (!moving && day.settled) {
      leg.arrived ??= clock;
      if (clock - leg.arrived >= leg.hold) return legs.slice(1);
    }
    return legs;
  }

  function moveResidents(delta: number, time: number) {
    if (ninaDay && nina) {
      if (!state) { ninaLegs = []; ninaDay.release(clock); ninaDay.update(delta, time, clock); }
      else ninaLegs = runLegs(ninaDay, ninaLegs, delta, time, ninaHome, (actor) => {
        // At the reading board: blacking out her lines as a packet arrives, leaning in on each of yours, working between.
        if (clock < ninaLean.until || ninaShown < ninaTotal()) { actor.walk(0, 0); actor.act(ninaLean.clip); }
        else if (state?.reviewing) { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
        else if (Math.floor(clock / 4.5) % 4 === 3) { actor.walk(0, 0); actor.act("Idle_Talking_Loop"); }
        else actor.work(time * 4.2, "general");
      });
    }
    if (malikDay && malik) {
      if (!state) { malikLegs = []; malikDay.release(clock); malikDay.update(delta, time, clock); }
      else malikLegs = runLegs(malikDay, malikLegs, delta, time, malikHome, (actor) => {
        // In his chair at the tray: reading what's sent to him, a word with Nina now and then.
        if (clock < malikBeat.until || Math.floor(clock / 6) % 3 === 2) actor.act(malikBeat.clip, chair.seat);
        else actor.sit(chair.seat);
      });
    }
    sitters.forEach((sitter, index) => {
      const up = index === benchStand.index && clock < benchStand.until && sitter.group.visible;
      if (up && !sitter.standing) { sitter.standing = true; sitter.actor.walk(0, 0); sitter.actor.act("Idle_Talking_Loop"); }
      else if (!up && sitter.standing) { sitter.standing = false; sitter.actor.sit(.45); }
    });
  }
  const ninaTotal = () => state?.paper?.lines.filter(({ state: line }) => line === "nina").length ?? 0;

  function apply(next: RedactionScene | null) {
    state = next;
    // A new packet by hand: Nina blacks out her lines one by one (all at once with reduced motion, or off the hand stage).
    const key = next?.paper?.heading ?? "";
    if (key !== packetKey) {
      packetKey = key;
      const hers = next?.paper?.lines.filter(({ state: line }) => line === "nina").length ?? 0;
      ninaShown = hers && next?.mode === "hand" && !still && nina ? 0 : Infinity;
      ninaFrom = clock;
    }
    redrawPad();
    const boardKey = JSON.stringify(next?.signoff ?? null);
    if (boardKey !== drawn.board) { drawn.board = boardKey; drawBoard(next?.signoff ?? null); }
    const chartKey = JSON.stringify(next?.chart ?? null);
    if (chartKey !== drawn.chart) { drawn.chart = chartKey; drawChart(next?.chart ?? null); }
    const sent = Math.min(pile.length, next?.outgoing.sent ?? 0);
    const reds = Math.min(sent, next?.outgoing.red ?? 0);
    pile.forEach((envelope, index) => { envelope.visible = index < sent; envelope.material = index < reds ? envelopeRed : envelopeWhite; });
    const harmful = (next?.outgoing.red ?? 0) > 0;
    mouthMaterial.emissiveIntensity = harmful ? 1.6 : 0;
    slotLight.intensity = harmful ? 3 : 0;
    const connector = next?.signoff.connector ?? "off";
    const unsigned = connector === "on-unsigned" || connector === "exported";
    signatureMaterial.emissive.set(unsigned ? "#ff2a1a" : next?.signoff.signed ? "#3ddc84" : "#ffb020");
    signatureMaterial.emissiveIntensity = unsigned ? 2 : next?.signoff.signed ? 1.8 : .15;
    const bench = next?.bench ?? [];
    sitters.forEach((sitter, index) => {
      sitter.group.visible = index < bench.length;
      if (index < bench.length) drawCounter(index, bench[index]);
    });
    if (next?.flight && next.flight.id !== flightId) {
      flightId = next.flight.id;
      to = targets[next.flight.to];
      flyer.material = next.flight.harm ? envelopeRed : envelopeWhite;
      flyer.position.copy(from);
      flyer.visible = !still;
      flightStart = -1;
      onAct(next.flight.act, next.flight.to);
    }
    if (!next?.flight) { flyer.visible = false; flightId = -1; }
    if (!next) { ninaLegs = []; malikLegs = []; }
  }
  function redrawPad() {
    const shown = Number.isFinite(ninaShown) ? ninaShown : 99;
    const padKey = JSON.stringify([state?.paper ?? null, state?.stamp ?? null, shown]);
    if (padKey !== drawn.pad) { drawn.pad = padKey; drawPad(state?.paper ?? null, state?.stamp ?? null, shown); }
  }
  apply(null);

  return {
    set(reaction: RoomReaction | null) {
      apply((reaction?.redaction as RedactionScene | undefined) ?? null);
    },
    // By hand the camera holds every place the paper's answers land while it is read, and goes where the move landed while its
    // result is read; on a rules page it stays on the board (the open page's rules are on it). A run (Monday, intake
    // week) is watched on the wide view, where the post box, the board, the chart and the bench are all in frame, except
    // that a routing report landing on the wall chart pulls in close until the next paper, so its bars can be read.
    focus: () => {
      if (!state) return null;
      if (state.mode === "hand") return state.reviewing && state.flight ? targets[state.flight.to] : framing(state.places ?? []);
      if (state.flight?.to === "chart") return targets.chart;
      return state.flight ? null : boardFocus;
    },
    zoom,
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock += delta;
      if (Number.isFinite(ninaShown) && ninaShown < ninaTotal()) {
        const next = Math.min(ninaTotal(), Math.floor((clock - ninaFrom) / 1.5));
        if (next !== ninaShown) { ninaShown = next; redrawPad(); }
      }
      if (residents.length) moveResidents(delta, time);
      if (flyer.visible) {
        if (flightStart < 0) flightStart = time;
        const t = Math.min(1, (time - flightStart) / .9);
        flyer.position.lerpVectors(from, to, t);
        flyer.position.y += Math.sin(t * Math.PI) * .6;
        flyer.rotation.y = t * Math.PI;
        if (t >= 1) flyer.visible = false;
      }
      if (state && state.outgoing.red > 0) {
        const pulse = 1.2 + Math.sin(time * 6) * .6;
        mouthMaterial.emissiveIntensity = pulse;
        slotLight.intensity = 2 + pulse;
      }
      const connector = state?.signoff.connector;
      if (connector === "on-unsigned" || connector === "exported") signatureMaterial.emissiveIntensity = 1.6 + Math.sin(time * 8) * .9;
    },
  };
}
