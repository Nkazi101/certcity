// Washington Avenue Printworks' proof console as a ticker (components/ticker-desk.tsx drives it through
// RoomReaction.ticker). A black enamel teleprinter on a stand, in the middle of the floor where the evening press would
// stand, types the provider's stream onto cream tape in purple carbon; the tape runs right to the proof preview screen,
// each slice marked with where the network cut it, a buffer tray under the tape holding the pieces that are waiting for
// the rest of their event. The preview shows the proof as the customer sees it: whole words, gaps where words were lost,
// red garbled fields, and a bar that says LIVE, FILED FINAL, DRAFT or FILED · NOT FINISHED, with the DRAFT lamps above.
// Riley's proof rack stands left of the teleprinter: a green proof for each one filed, red for one filed unfinished, amber for a
// draft. To the right, past the bridge gate, three small browser screens on a rail (two signed in, one for whoever
// shouldn't get a proof): the gate lights green when the server checked, amber when the page did, red on a leak. On the
// back wall, the proof-test rule's board shows which files it loaded with, in whose session.
// Noel works the tape and the gate, Riley the rack; each acts out the latest move (research/mission-briefs/
// proof-stream.md §3). Static frames go into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import type { RoomReaction } from "./room-reactions";
import type { RoomResident } from "./mission-rooms";
import { barLabel, markLabel, ruleLabel, tickerScene } from "../missions/proof-ticker";
import type { Place, PreviewStatus, RackSheet, RuleState, TapeMark, TickerScene } from "../missions/proof-ticker";

export type { TickerScene };

const enamel = "#141316";
const cream = "#f4ead2";
const carbon = "#4b2a7a";
const signal = "#d23a2a";
const amber = "#ffb020";
const printer = { x: 1.3, z: -2.15 };
const tapeSpan = { from: 1.78, to: 2.96, y: 1.36, z: -1.93 };
const previewAt = { x: 3.6, y: 1.86, z: -2.12, width: 1.35, height: .95 };
const gateX = 4.75;
const railZ = -.12;
const screenX = [5.3, 6.0, 6.7] as const;
const ruleBoard = { x: 3.4, y: 2.62, z: -4.84, width: 2.2, height: 1.16 };
// Left of the teleprinter, clear of the printshop's own shelf (x 4.5–6.4) and in front of the press.
const rackAt = { x: .34, z: -1.42 };

const markTint: Record<TapeMark, { fill: string; ink: string }> = {
  held: { fill: "#f6d98a", ink: "#7a5200" },
  printed: { fill: cream, ink: "#2f6f4a" },
  dropped: { fill: "#ddd6c6", ink: "#5a5348" },
  final: { fill: "#d5ecd9", ink: "#2f6f4a" },
  provisional: { fill: "#f6d98a", ink: "#7a5200" },
  lost: { fill: "#f3c4bb", ink: "#a3261a" },
  garbled: { fill: "#f3c4bb", ink: "#a3261a" },
  stalled: { fill: "#d9dde3", ink: "#4a5563" },
};
const barTint: Record<PreviewStatus, string> = {
  idle: "#d9d4c8", live: "#2f6f4a", frozen: "#5b6472", final: "#2f6f4a", provisional: "#c98a12", "draft-cut": "#c98a12", draft: "#c98a12",
  "filed-wrong": signal, "filed-blank": signal,
};
const ruleTint: Record<RuleState, string> = { idle: "#b8ab8a", loaded: "#2f6f4a", missing: signal, clear: "#5f7d6a", leaked: signal, pasted: "#c98a12" };
const rackTint: Record<RackSheet, string> = { final: "#5fae73", wrong: "#d8402b", blank: "#f7f4ec", draft: "#e0a43a" };
const drafting = (status: PreviewStatus) => status === "provisional" || status === "draft-cut" || status === "draft";

function canvasPlane(width: number, height: number, pxWidth: number, pxHeight: number) {
  const canvas = document.createElement("canvas");
  canvas.width = pxWidth;
  canvas.height = pxHeight;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  mesh.castShadow = false;
  return { canvas, texture, mesh, g: canvas.getContext("2d")! };
}

function lamp(scene: THREE.Scene, position: [number, number, number], radius: number, color: string) {
  const material = new THREE.MeshStandardMaterial({ color: "#2a2626", emissive: color, emissiveIntensity: 0, roughness: .4 });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), material);
  mesh.position.set(...position);
  mesh.castShadow = false;
  scene.add(mesh);
  return { mesh, material };
}

/** Words wrapped into lines no wider than `width`, as drawn pieces with their own colours. */
function flow(g: CanvasRenderingContext2D, pieces: readonly { text: string; state: "ok" | "lost" | "garbled" }[], x0: number, y0: number, width: number, line: number) {
  let x = x0, y = y0;
  for (const piece of pieces) {
    const words = piece.text.split(/(\s+)/).filter(Boolean);
    for (const word of words) {
      const measured = g.measureText(word).width;
      if (x + measured > x0 + width && x > x0) { x = x0; y += line; }
      if (/^\s+$/.test(word)) { x += measured; continue; }
      if (piece.state === "lost") {
        g.fillStyle = "#f3c4bb"; g.fillRect(x - 2, y - line * .72, measured + 4, line * .86);
        g.strokeStyle = "#a3261a"; g.lineWidth = 3; g.setLineDash([10, 7]); g.strokeRect(x - 2, y - line * .72, measured + 4, line * .86); g.setLineDash([]);
      } else if (piece.state === "garbled") {
        g.fillStyle = "#a3261a"; g.fillRect(x - 3, y - line * .74, measured + 6, line * .9);
        g.fillStyle = "#fff"; g.fillText(word, x, y);
      } else {
        g.fillStyle = "#1c1a20"; g.fillText(word, x, y);
      }
      x += measured;
    }
  }
}

/** A slice with an ending in it, as the strip can show it: each event's name, and the stop reason message_delta carries
 *  ("message_delta · end_turn | message_stop"). The raw tail would cut the stop reason off. */
function eventLines(text: string): string[] | null {
  if (!/message_delta|message_stop|content_block_stop|"error"/.test(text)) return null;
  const names = [...text.matchAll(/event: ([a-z_]+)/g)].map(([, name]) => name);
  if (!names.length) return null;
  const reason = /"stop_reason":"([a-z_]+)"/.exec(text)?.[1];
  return names.map((name) => name === "message_delta" && reason ? `message_delta · ${reason}` : name);
}

const v2 = (x: number, z: number) => new THREE.Vector2(x, z);
/** Where each person stands to work, and what they face. */
// Noel works the tape and the tray from a step back (z ≈ −0.9): any nearer, and at the camera's pitch his head covers the
// tray and the tape he is working on. Riley stands behind her rack, facing the room, so the sheets stay in view.
const spots = {
  noelTape: v2(1.95, -.9), tray: v2(2.45, -.92), keys: v2(1.3, -1.48), gate: v2(4.3, .78), board: v2(2.85, -3.45),
  rileyRack: v2(rackAt.x, -1.88), rileyKeys: v2(.84, -1.3),
};
const faces = {
  noelTape: v2(2.3, -1.93), tray: v2(2.37, -1.9), keys: v2(printer.x, printer.z), gate: v2(screenX[1], railZ), board: v2(ruleBoard.x, ruleBoard.z),
  rileyRack: v2(rackAt.x, rackAt.z), rileyKeys: v2(printer.x, printer.z), preview: v2(previewAt.x, previewAt.z),
};
const camera = v2(.9, 6);
/** The aisle between the tray and the preview, the one way to the back wall; and the open floor in front of the rig. */
const aisleX = 2.78;
const frontZ = -.85;
function route(from: THREE.Vector2, to: THREE.Vector2): THREE.Vector2[] {
  // From where the residents start, behind the two front desks (z ≈ 2.6): out round the nearer end of the desks first.
  if (from.y > 2.0) {
    const side = v2(from.x < 1.05 ? -1.45 : 3.4, frontZ);
    return [v2(side.x, from.y), side, ...route(side, to)];
  }
  const back = (point: THREE.Vector2) => point.y < -2.5;
  if (back(from) !== back(to)) {
    const front = back(from) ? to : from;
    const path = [v2(aisleX, back(from) ? from.y : -1.45), v2(aisleX, back(from) ? -1.45 : to.y)];
    if (Math.abs(front.x - aisleX) > 1.2) path.splice(back(from) ? 2 : 0, 0, ...(back(from) ? [v2(aisleX, frontZ), v2(to.x, frontZ)] : [v2(from.x, frontZ), v2(aisleX, frontZ)]));
    return [...path, to.clone()];
  }
  // Along the rig, out in front of it, so nobody walks through the tray or the other person.
  if (Math.abs(to.x - from.x) > 1.2) return [v2(from.x, frontZ), v2(to.x, frontZ), to.clone()];
  return [to.clone()];
}

type Busy = "work" | "type" | "pack" | "talk" | "interact" | "pickup" | "shake" | "wait";
type Mover = { actor: RoomResident; path: THREE.Vector2[]; goal: THREE.Vector2; look: THREE.Vector2; busy: Busy; phase: number; facing: number };
type Who = "riley" | "noel";

/** Where the camera looks for each place in the room, and how close (the box docks at the bottom, so the room has the
 *  strip above it: close enough that the tape's marks and the preview read, wide enough to keep Riley's rack in view). */
const focusAt: Record<Place, THREE.Vector3> = {
  tape: new THREE.Vector3(2.2, 1.35, -1.8),
  tray: new THREE.Vector3(2.5, 1.2, -1.8),
  preview: new THREE.Vector3(3.7, 1.7, -2.0),
  screens: new THREE.Vector3(5.5, 1.3, -.2),
  board: new THREE.Vector3(3.3, 2.45, -4.3),
};
const overview = new THREE.Vector3(3.4, 1.5, -1.6);
const zoomAt: Record<Place, number> = { tape: 2.2, tray: 2.2, preview: 2.1, screens: 2.0, board: 1.9 };

export function buildTickerRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const black = kit.material(enamel);
  const iron = kit.material("#3a3638");
  const paper = kit.material(cream);
  const brass = kit.material("#b08a4a");

  // ---- The teleprinter on its stand ----------------------------------------------------------------------------------
  kit.box(room, [printer.x, 1.0, printer.z], [1.08, .08, .78], kit.material("#5a4636"), true);
  for (const dx of [-.46, .46]) for (const dz of [-.31, .31]) kit.box(room, [printer.x + dx, .66, printer.z + dz], [.07, .66, .07], iron);
  kit.box(room, [printer.x, .5, printer.z], [.92, .05, .62], iron);
  kit.box(room, [printer.x, 1.22, printer.z + .02], [.94, .36, .68], black, true);
  kit.box(room, [printer.x, 1.45, printer.z - .14], [.84, .2, .42], black, true);
  // The keyboard: a slanted plate with rows of cream keys.
  const keys = kit.group(room, [printer.x, 1.38, printer.z + .3]);
  keys.rotation.x = -.42;
  kit.box(keys, [0, 0, 0], [.78, .04, .2], iron);
  for (let row = 0; row < 3; row += 1) for (let key = 0; key < 9 - row; key += 1)
    kit.cylinder(keys, [-.3 + row * .035 + key * .075, .035, -.06 + row * .06], .045, .03, paper);
  // The paper roll on top and the tape guide on the right.
  const roll = kit.cylinder(room, [printer.x - .05, 1.66, printer.z - .3], .2, .52, paper);
  roll.rotation.z = Math.PI / 2;
  kit.cylinder(room, [printer.x - .05, 1.66, printer.z - .3], .06, .6, brass).rotation.z = Math.PI / 2;
  kit.box(room, [tapeSpan.from - .03, tapeSpan.y, tapeSpan.z - .02], [.08, .3, .1], brass);
  kit.sign(room, "TELEPRINTER", [printer.x, 1.03, printer.z + .4], .9, [enamel, cream]);
  // The print head shuttles across the hood while a slice types.
  const head = new THREE.Mesh(new THREE.BoxGeometry(.12, .08, .1), new THREE.MeshStandardMaterial({ color: "#8f8a86", metalness: .5, roughness: .35 }));
  head.position.set(printer.x, 1.58, printer.z - .02);
  scene.add(head);
  const signalLamp = lamp(scene, [printer.x + .36, 1.62, printer.z + .06], .055, signal);

  // ---- The tape and the buffer tray ----------------------------------------------------------------------------------
  const tapeLength = tapeSpan.to - tapeSpan.from;
  const tape = canvasPlane(tapeLength, .24, 1536, 256);
  tape.mesh.position.set((tapeSpan.from + tapeSpan.to) / 2, tapeSpan.y, tapeSpan.z);
  tape.texture.wrapS = THREE.RepeatWrapping;
  scene.add(tape.mesh);
  kit.box(room, [2.37, .97, -1.9], [.5, .05, .32], iron, true);
  for (const dx of [-.2, .2]) kit.box(room, [2.37 + dx, .65, -1.9], [.04, .62, .04], iron);
  kit.sign(room, "BUFFER TRAY", [2.37, .86, -1.735], .5, [enamel, "#f6d98a"]);
  const held = [0, 1, 2].map((index) => {
    const card = new THREE.Mesh(new THREE.BoxGeometry(.38, .012, .2), new THREE.MeshStandardMaterial({ color: "#f6d98a", roughness: .8 }));
    card.position.set(2.37 + (index - 1) * .03, 1.01 + index * .02, -1.9 + (index - 1) * .02);
    card.rotation.y = (index - 1) * .12;
    card.visible = false;
    card.castShadow = false;
    scene.add(card);
    return card;
  });

  // ---- The proof preview and its DRAFT lamps -------------------------------------------------------------------------
  kit.box(room, [previewAt.x, previewAt.y, previewAt.z - .06], [previewAt.width + .12, previewAt.height + .12, .08], black, true);
  kit.box(room, [previewAt.x, .87, previewAt.z - .08], [.1, 1.1, .1], iron);
  kit.box(room, [previewAt.x, .34, previewAt.z - .08], [.6, .06, .4], iron);
  const preview = canvasPlane(previewAt.width, previewAt.height, 1080, 760);
  preview.mesh.position.set(previewAt.x, previewAt.y, previewAt.z);
  scene.add(preview.mesh);
  kit.sign(room, "PROOF PREVIEW", [previewAt.x, previewAt.y - previewAt.height / 2 - .2, previewAt.z], 1.0, [enamel, cream]);
  kit.sign(room, "DRAFT · NOT FILED", [previewAt.x, previewAt.y + previewAt.height / 2 + .17, previewAt.z], .9, ["#6b4a00", "#f6d98a"]);
  const draftLamps = [-.6, .6].map((dx) => lamp(scene, [previewAt.x + dx, previewAt.y + previewAt.height / 2 + .17, previewAt.z + .02], .07, amber));

  // ---- Riley's proof rack: a wire rack of four shelves, a sheet laid on it for each proof filed or drafted ---------------
  for (const dx of [-.34, .34]) for (const dz of [-.16, .16]) kit.box(room, [rackAt.x + dx, .78, rackAt.z + dz], [.03, 1.3, .03], iron);
  const shelves = [.5, .82, 1.14, 1.46];
  for (const y of shelves) kit.box(room, [rackAt.x, y, rackAt.z], [.72, .02, .36], iron);
  kit.sign(room, "RILEY'S PROOFS", [rackAt.x, 1.62, rackAt.z + .2], .62, [enamel, cream]);
  const sheets = Array.from({ length: 8 }, (_, index) => {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(.28, .01, .3), new THREE.MeshStandardMaterial({ color: cream, roughness: .85 }));
    sheet.position.set(rackAt.x + (index % 2 ? .16 : -.16), shelves[Math.floor(index / 2)] + .02, rackAt.z);
    sheet.visible = false;
    sheet.castShadow = false;
    scene.add(sheet);
    return sheet;
  });

  // ---- The bridge gate and the browser screens -------------------------------------------------------------------------
  kit.box(room, [(previewAt.x + gateX) / 2 + .2, .33, railZ - .3], [gateX - previewAt.x + .8, .02, .05], iron);
  for (const dz of [-.62, .42]) kit.box(room, [gateX, 1.15, railZ + dz], [.12, 1.7, .12], black, true);
  kit.box(room, [gateX, 2.04, railZ - .1], [.16, .14, 1.2], black, true);
  const gateMaterial = new THREE.MeshStandardMaterial({ color: "#2a2626", emissive: "#5fe08a", emissiveIntensity: 0 });
  const gateStrip = new THREE.Mesh(new THREE.BoxGeometry(.06, .05, 1.1), gateMaterial);
  gateStrip.position.set(gateX + .09, 2.04, railZ - .1);
  scene.add(gateStrip);
  // The gate's sign says where the check happened, facing the room.
  const gateSign = canvasPlane(1.2, .3, 640, 160);
  gateSign.mesh.position.set(gateX, 2.36, railZ - .1);
  gateSign.mesh.rotation.y = -.45;
  scene.add(gateSign.mesh);
  kit.box(room, [(screenX[0] + screenX[2]) / 2, 1.0, railZ - .08], [screenX[2] - screenX[0] + .8, .05, .05], iron);
  for (const x of [screenX[0] - .38, screenX[2] + .38]) kit.box(room, [x, .66, railZ - .08], [.06, .7, .06], iron);
  const screens = screenX.map((x, index) => {
    kit.box(room, [x, 1.43, railZ - .04], [.64, .48, .05], kit.material(index === 2 ? "#4a3a3a" : "#2c2f36"), true);
    kit.box(room, [x, 1.1, railZ - .06], [.06, .2, .04], iron);
    const plane = canvasPlane(.58, .42, 512, 372);
    plane.mesh.position.set(x, 1.43, railZ - .01);
    scene.add(plane.mesh);
    kit.sign(room, index === 2 ? "ANYONE ELSE" : "SIGNED IN", [x, .82, railZ + .02], .55, index === 2 ? ["#4a3a3a", "#f1e6d2"] : [enamel, cream]);
    return plane;
  });

  // ---- The proof-test rule board on the back wall ----------------------------------------------------------------------
  kit.box(room, [ruleBoard.x, ruleBoard.y, ruleBoard.z - .04], [ruleBoard.width + .1, ruleBoard.height + .1, .05], kit.material("#5a4636"), true);
  const board = canvasPlane(ruleBoard.width, ruleBoard.height, 1100, 580);
  board.mesh.position.set(ruleBoard.x, ruleBoard.y, ruleBoard.z);
  scene.add(board.mesh);

  // ---- Drawing --------------------------------------------------------------------------------------------------------
  function drawTape(state: TickerScene) {
    const { g, canvas } = tape;
    g.fillStyle = cream; g.fillRect(0, 0, canvas.width, canvas.height);
    // Feed holes along both edges.
    g.fillStyle = "#d8cbab";
    for (let x = 14; x < canvas.width; x += 30) { g.beginPath(); g.arc(x, 14, 6, 0, Math.PI * 2); g.arc(x, canvas.height - 14, 6, 0, Math.PI * 2); g.fill(); }
    const slices = [...state.tape].reverse().slice(0, 4);
    const width = canvas.width / 4;
    slices.forEach((slice, index) => {
      const x = index * width;
      const tint = markTint[slice.mark];
      g.fillStyle = tint.fill; g.fillRect(x + 4, 30, width - 8, canvas.height - 60);
      g.fillStyle = carbon;
      const events = eventLines(slice.text);
      if (events) {
        g.font = "bold 23px 'Courier New', monospace";
        events.slice(-3).forEach((line, at) => g.fillText(line, x + 16, 70 + at * 32));
      } else {
        g.font = "bold 30px 'Courier New', monospace";
        const raw = slice.text.replace(/\n/g, "⏎");
        const tail = raw.length > 38 ? "…" + raw.slice(-37) : raw;
        g.fillText(tail.slice(0, 19), x + 18, 84);
        g.fillText(tail.slice(19, 38), x + 18, 124);
      }
      g.fillStyle = tint.ink; g.font = "bold 36px Inter, Arial, sans-serif";
      g.fillText(markLabel[slice.mark], x + 18, 196);
      // The cut: a red scissor line at the right end of each slice.
      g.strokeStyle = signal; g.lineWidth = 6; g.setLineDash([14, 10]);
      g.beginPath(); g.moveTo(x + width - 3, 20); g.lineTo(x + width - 3, canvas.height - 20); g.stroke(); g.setLineDash([]);
    });
    if (!slices.length) { g.fillStyle = "#b8ab8a"; g.font = "bold 40px 'Courier New', monospace"; g.fillText("— waiting for the stream —", 420, 142); }
    tape.texture.needsUpdate = true;
  }

  function drawPreview(state: TickerScene) {
    const { g, canvas } = preview;
    const { status, parts, who, job, note } = state.preview;
    g.fillStyle = "#fbf8f1"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#26222b"; g.fillRect(0, 0, canvas.width, 96);
    g.fillStyle = cream; g.font = "bold 40px Inter, Arial, sans-serif";
    g.fillText(who ? `${who.toUpperCase()} · ${job.toUpperCase()}` : "PROOF PREVIEW", 34, 62);
    g.font = "54px Georgia, 'Times New Roman', serif";
    if (parts.length && status !== "filed-blank") flow(g, parts, 46, 200, canvas.width - 92, 78);
    else { g.fillStyle = "#a39c8f"; g.fillText(status === "idle" ? "Nothing streaming yet" : status === "filed-blank" ? "(blank)" : "…", 46, 200); }
    g.fillStyle = barTint[status]; g.fillRect(0, canvas.height - 110, canvas.width, 110);
    g.fillStyle = "#fff"; g.font = `bold ${note ? 40 : 50}px Inter, Arial, sans-serif`;
    g.fillText(note ? `${barLabel[status]} · ${note}` : barLabel[status], 34, canvas.height - 38);
    preview.texture.needsUpdate = true;
  }

  function drawScreens(state: TickerScene) {
    state.screens.forEach((screen, index) => {
      const { g, canvas, texture } = screens[index];
      const leak = screen.state === "leak";
      g.fillStyle = screen.state === "off" ? "#1d2026" : leak ? "#fde6e1" : "#f7f5f0"; g.fillRect(0, 0, canvas.width, canvas.height);
      g.fillStyle = leak ? signal : screen.visitor ? "#6a5a5a" : "#3d4a63"; g.fillRect(0, 0, canvas.width, 72);
      g.fillStyle = "#fff"; g.font = `bold ${leak ? 28 : 34}px Inter, Arial, sans-serif`;
      const title = leak ? screen.leak ?? "GOT THE PROOF" : screen.visitor ? (screen.label === "Visitor" ? "VISITOR · NO SESSION" : `${screen.label.toUpperCase()} · NOT THEIR PROOF`) : screen.label.toUpperCase();
      g.fillText(title, 20, 48);
      g.font = "bold 36px Inter, Arial, sans-serif";
      if (screen.state === "live" || leak) {
        g.font = "38px Georgia, serif";
        flow(g, state.preview.parts.slice(-3), 22, 140, canvas.width - 44, 52);
      } else {
        const words: Record<string, [string, string]> = { off: ["#5b6472", "No connection"], waiting: ["#5b6472", "Waiting for the whole proof…"], refused: ["#3d4a63", "Sign in to watch proofs"] };
        const [ink, text] = words[screen.state] ?? words.off;
        g.fillStyle = ink; g.fillText(text, 22, 200);
      }
      if (leak) { g.strokeStyle = signal; g.lineWidth = 18; g.strokeRect(9, 9, canvas.width - 18, canvas.height - 18); }
      texture.needsUpdate = true;
    });
  }

  function drawGate(state: TickerScene) {
    const { g, canvas, texture } = gateSign;
    const [fill, ink, line] = state.gate === "page" ? [amber, "#3a2600", "CHECKED IN THE PAGE"] : state.gate === "leak" ? [signal, "#fff", "SENT WITHOUT A CHECK"]
      : state.gate === "ok" ? ["#2f6f4a", "#fff", "CHECKED ON OUR SERVER"] : [enamel, cream, "WAITING"];
    g.fillStyle = enamel; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = cream; g.font = "bold 44px Inter, Arial, sans-serif"; g.fillText("BRIDGE", 24, 56);
    g.fillStyle = fill; g.fillRect(16, 76, canvas.width - 32, 68);
    g.fillStyle = ink; g.font = "bold 38px Inter, Arial, sans-serif"; g.fillText(line, 32, 124);
    texture.needsUpdate = true;
  }

  function drawRules(state: TickerScene) {
    const { g, canvas, texture } = board;
    g.fillStyle = "#efe6cf"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#26222b"; g.font = "bold 44px Inter, Arial, sans-serif"; g.fillText("PROOF-TEST RULE · LOADS WITH", 30, 62);
    state.rules.forEach((rule, index) => {
      const y = 90 + index * 120;
      g.fillStyle = index % 2 ? "#f7f1e2" : "#e6dcc2"; g.fillRect(20, y, canvas.width - 40, 108);
      g.fillStyle = carbon; g.font = "bold 27px 'Courier New', monospace";
      g.fillText(rule.path.replace("packages/", ""), 36, y + 46);
      // Whose session it was, so "only on Noel's laptop" can be seen.
      if (rule.who) {
        g.fillStyle = "#3d4a63"; g.fillRect(36, y + 62, 150, 36);
        g.fillStyle = "#fff"; g.font = "bold 24px Inter, Arial, sans-serif"; g.fillText(rule.who.toUpperCase(), 48, y + 89);
      }
      if (rule.stopped) { g.fillStyle = signal; g.font = "bold 26px Inter, Arial, sans-serif"; g.fillText("NOEL STOPPED IT", 206, y + 90); }
      g.fillStyle = ruleTint[rule.state]; g.fillRect(canvas.width - 420, y + 20, 380, 68);
      g.fillStyle = "#fff"; g.font = `bold ${ruleLabel[rule.state].length > 12 ? 28 : 32}px Inter, Arial, sans-serif`; g.fillText(ruleLabel[rule.state], canvas.width - 400, y + 66);
    });
    texture.needsUpdate = true;
  }

  // ---- The people: Riley at the rack, Noel at the tape and the gate ----------------------------------------------------
  // Each starts where the interior stood them (their desk), so the first send walks them to the rig.
  const mover = (actor: RoomResident, look: THREE.Vector2, phase: number): Mover =>
    ({ actor, path: [], goal: v2(actor.person.position.x, actor.person.position.z), look: look.clone(), busy: "work", phase, facing: 0 });
  const cast: Partial<Record<Who, Mover>> = {
    ...(residents[0] ? { riley: mover(residents[0], faces.rileyRack, 0) } : {}),
    ...(residents[1] ? { noel: mover(residents[1], faces.keys, 1) } : {}),
  };
  function send(who: Who, at: THREE.Vector2, busy: Busy, look: THREE.Vector2) {
    const one = cast[who];
    if (!one) return;
    if (!one.goal.equals(at)) { one.goal = at.clone(); one.path = route(v2(one.actor.person.position.x, one.actor.person.position.z), at); }
    one.look = look.clone();
    one.busy = busy;
  }

  // ---- State and animation ---------------------------------------------------------------------------------------------
  let current: TickerScene = tickerScene([]);
  let drawn = "";
  let pulse = -1;
  let typedAt = -10;
  let flashUntil = 0;
  let flashBad = false;
  let last = 0;
  // A beat after each move: who acts it out, and until when.
  let beat: { latest: NonNullable<TickerScene["latest"]>; until: number } | null = null;
  let focus = overview.clone();
  let zoom = 1.6;

  /** Where everyone should be, from the slip waiting at the desk or the beat after the latest move. */
  function plan() {
    const state = current;
    const want: Partial<Record<Who, [THREE.Vector2, Busy, THREE.Vector2]>> = {};
    if (state.waiting && state.asking) {
      // Whoever raised the slip acts it out where it happens, turned to you; the other keeps working.
      if (state.asking === "riley") want.riley = [spots.rileyRack, "talk", camera];
      else want.noel = state.waiting === "socket" ? [spots.gate, "talk", camera] : state.waiting === "file" ? [spots.board, "talk", camera] : [spots.noelTape, "talk", camera];
    } else if (beat && last < beat.until) {
      const { lane, mark, status, route: moved } = beat.latest;
      if (lane === "tape") {
        if (mark === "held") want.noel = [spots.tray, "pack", faces.tray];
        else if (mark === "printed") want.noel = [spots.noelTape, "interact", faces.preview];
        else if (mark === "lost" || mark === "garbled" || mark === "stalled") want.noel = [spots.noelTape, "shake", faces.preview];
        if (status === "final" && moved === "final") want.riley = [spots.rileyRack, "pickup", faces.rileyRack];
        else if (status === "filed-blank" || status === "filed-wrong") want.riley = [spots.rileyRack, status === "filed-blank" ? "pickup" : "wait", status === "filed-blank" ? faces.rileyRack : camera];
        else if (drafting(status) && moved === "provisional") want.riley = [spots.rileyKeys, "interact", faces.rileyKeys];
      } else if (lane === "socket") want.noel = [spots.gate, "talk", faces.gate];
      else want.noel = [spots.board, "interact", faces.board];
    }
    // Between items: Noel types at the teleprinter's keys, Riley browses her rack.
    const [noelAt, noelBusy, noelLook] = want.noel ?? [spots.keys, "type", faces.keys];
    const [rileyAt, rileyBusy, rileyLook] = want.riley ?? [spots.rileyRack, "work", faces.rileyRack];
    send("noel", noelAt, noelBusy, noelLook);
    send("riley", rileyAt, rileyBusy, rileyLook);
  }

  function apply(next: TickerScene) {
    current = next;
    const key = JSON.stringify([next.tape, next.preview, next.screens, next.rules, next.gate]);
    if (key !== drawn) { drawn = key; drawTape(next); drawPreview(next); drawScreens(next); drawRules(next); drawGate(next); }
    held.forEach((card, index) => { card.visible = index < next.buffer; });
    sheets.forEach((sheet, index) => {
      const kind = next.rack[index];
      sheet.visible = !!kind;
      if (kind) (sheet.material as THREE.MeshStandardMaterial).color.set(rackTint[kind]);
    });
    if (next.pulse !== pulse) {
      const fresh = pulse >= 0 && next.pulse > pulse;
      pulse = next.pulse;
      if (fresh && next.latest) {
        flashBad = !next.latest.correct;
        flashUntil = last + 1.6;
        beat = { latest: next.latest, until: last + 3.2 };
        if (next.latest.lane === "tape") { typedAt = last; tape.texture.offset.x = .25; }
      }
      if (!fresh) beat = null;
    }
    gateMaterial.emissive.set(next.gate === "leak" ? signal : next.gate === "page" ? amber : "#5fe08a");
    gateMaterial.emissiveIntensity = next.gate === "idle" ? 0 : 1.4;
    for (const { material } of draftLamps) material.emissiveIntensity = drafting(next.preview.status) ? 2 : 0;
    focus = next.focus ? focusAt[next.focus] : overview;
    zoom = next.focus ? zoomAt[next.focus] : 1.6;
    plan();
  }
  apply(current);

  function step(one: Mover, delta: number, time: number) {
    const body = one.actor.person;
    const at = v2(body.position.x, body.position.z);
    const target = one.path[0];
    if (target) {
      const dx = target.x - at.x, dz = target.y - at.y;
      const distance = Math.hypot(dx, dz);
      if (distance < .05) { one.path.shift(); return; }
      const move = Math.min(distance, 1.9 * delta);
      body.position.x += dx / distance * move;
      body.position.z += dz / distance * move;
      one.facing = Math.atan2(dx, dz);
      one.actor.walk(time * 9 + one.phase, 1);
    } else {
      one.facing = Math.atan2(one.look.x - at.x, one.look.y - at.y);
      const t = time * 2.6 + one.phase;
      switch (one.busy) {
        case "talk": one.actor.act("Idle_Talking_Loop"); break;
        case "interact": one.actor.act("Interact"); break;
        case "pickup": one.actor.act("PickUp_Table"); break;
        case "pack": one.actor.work(t * 1.4, "pack"); break;
        case "type": one.actor.work(t * 1.6, "type"); break;
        // A step back and a shake of the head: the words didn't make it.
        case "shake": one.actor.walk(0, 0); one.facing += Math.sin(time * 9) * .35; break;
        case "wait": if (Math.floor(time / 3.2 + one.phase) % 3 === 0) one.actor.act("Idle_Talking_Loop"); else one.actor.walk(0, 0); break;
        default:
          if (Math.floor(time / 4.1 + one.phase * 1.7) % 4 === 0) one.actor.act("Idle_Talking_Loop");
          else one.actor.work(t, "general");
      }
    }
    const turn = Math.atan2(Math.sin(one.facing - body.rotation.y), Math.cos(one.facing - body.rotation.y));
    body.rotation.y += turn * Math.min(1, delta * 8);
  }

  return {
    set(state: RoomReaction | null) {
      apply((state?.ticker as TickerScene | undefined) ?? tickerScene([]));
    },
    focus: () => focus,
    get zoom() { return zoom; },
    drivesResidents: residents.length > 0,
    update(time: number) {
      const delta = last ? Math.min(.1, time - last) : 0;
      last = time;
      // A beat that has run its course hands everyone back to their work.
      if (beat && time >= beat.until) { beat = null; plan(); }
      for (const one of Object.values(cast)) if (one) step(one, delta, time);
      // The tape slides out of the teleprinter after each new slice, and the head shuttles while it types.
      if (tape.texture.offset.x > 0) tape.texture.offset.x = Math.max(0, .25 - (time - typedAt) * .35);
      const typing = time - typedAt < .8;
      head.position.x = printer.x + (typing ? Math.sin(time * 26) * .3 : 0);
      signalLamp.material.emissiveIntensity = time < flashUntil && flashBad ? 2.2 + Math.sin(time * 16) : typing ? .5 : .12;
      if (current.gate === "leak") gateMaterial.emissiveIntensity = 1.2 + Math.sin(time * 7) * .8;
      if (drafting(current.preview.status)) for (const { material } of draftLamps) material.emissiveIntensity = 1.6 + Math.sin(time * 5) * .6;
    },
  };
}
