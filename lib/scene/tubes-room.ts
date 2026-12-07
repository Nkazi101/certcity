// The Old Courthouse's permit counter as a pneumatic tube room (components/tubes-desk.tsx drives it through
// RoomReaction.tubes, built in lib/missions/permit-tubes.ts). A mahogany tube desk stands right of the long counter; glass
// tubes with brass collars rise from its manifold, run overhead and drop into three offices on the back wall (ADDRESS,
// ELIGIBILITY, FEE) and a fourth box marked CLAUDE. With each exchange the capsules fly up together and come back in
// landing order, each docking in the result rack's slot the counter put it in: the slot's cradle lights green when the
// capsule's tag matches the slot, red when it's crossed, and a red tab stands on a capsule sent up marked failed. A held
// set's last capsule lands later into the open slot, with an answer at 8 s or empty at 30 s. The set then goes up to
// Claude: it reads it, misreads it, calls a lookup again, or bounces it back with a 400. When Claude picks an
// application's lookups, the capsules go one at a time, the CLAUDE lamp blinking between them; when the counter's code
// runs them, they go together from the manifold. The acknowledgment drops into the outbox or onto the hold spike, and the
// FILES drawer slides out with whichever file was pulled, the wrong resident's under a red lamp (the two drawers swap
// places from file to file). Darius (residents[0]) works the long counter and walks to the spike, the outbox and the
// FILES cabinet when a move sends him; Imani (residents[1]) works the tube desk, racking and sending. Static frames go
// into the room (batched); everything that changes goes into the scene.
import * as THREE from "three";
import type { ModelKit } from "./model-kit";
import type { RoomReaction } from "./room-reactions";
import type { RoomResident } from "./mission-rooms";
import { Routine } from "./routine";
import type { Stop } from "./routine";
import type { DrawerOrder, Office, Status, TubeShot, TubesScene } from "../missions/permit-tubes";

export type { TubesScene };

const floor = .31;
const desk = { x: 3.55, z: -1.25, width: 2.7, depth: .8, height: 1.05 };
const top = floor + desk.height;
/** The offices on the back wall, between the pillars at x ±2.88: three lookups and Claude. */
const officeX = [-1.85, -.6, .65, 1.95] as const;
const officeY = 3.0;
const officeZ = -4.83;
const officeName = ["ADDRESS", "ELIGIBILITY", "FEE", "CLAUDE"] as const;
const officeIndex: Record<Office, number> = { address: 0, eligibility: 1, fee: 2 };
const riserX = (tube: number) => 2.45 + tube * .2;
const riserZ = -1.5;
const runY = (tube: number) => 3.68 + tube * .13;
const slotX = [2.62, 3.07, 3.52] as const;
const slotY = top + .64 + .1;
const rackZ = -1.12;
const spike = new THREE.Vector3(3.98, top + .2, -1.36);
const outbox = new THREE.Vector3(4.6, top + .05, -1.12);
const cabinet = { x: 5.6, z: -1.15 };
/** The FILES drawers' heights, top and bottom. */
const drawerY = [floor + .83, floor + .33] as const;
const colors = {
  mahogany: "#4a2418", wood: "#5d3020", brass: "#b8893b", brassLight: "#d8b061", cream: "#f3e7c9", ink: "#2b1a10",
  good: "#4fd07a", bad: "#ff4a36", amber: "#ffb43a", no: "#c8402b", empty: "#8d8a84",
};
const signPalette: [string, string] = [colors.mahogany, colors.cream];
const brassPalette: [string, string] = [colors.brass, colors.ink];

/** Timings (seconds at speed 1). */
const outTime = .7, returnStart = 1.0, stagger = .6, returnTime = .55, hopTime = .28;
/** A late capsule leaves its office this long after the rest have docked. */
const lateWait = .7;
/** When Claude picks the lookups: a beat at the CLAUDE lamp, then one capsule out and back, per lookup. */
const thinkTime = .55, serialGap = thinkTime + outTime + .25 + returnTime + .2;

/** The places an answer acts at, for labels pinned in the room (components/tubes-desk.tsx). The drawers follow the file's
 *  order: the first named in `order` is the top drawer. */
export type TubesPlace = "rack" | "outbox" | "spike" | "drawer-id" | "drawer-recent" | "claude" | "code";
export function tubesPoint(place: TubesPlace, order: DrawerOrder = ["id", "recent"]): readonly [number, number, number] {
  switch (place) {
    case "rack": return [slotX[1], top + .95, rackZ];
    case "outbox": return [outbox.x + .1, top + .3, outbox.z];
    case "spike": return [spike.x - .05, top + .5, spike.z];
    case "claude": return [officeX[3], officeY + .62, officeZ];
    case "code": return [riserX(1.5), top + .42, riserZ];
    case "drawer-id": case "drawer-recent": {
      const at = order.indexOf(place === "drawer-id" ? "id" : "recent");
      return [cabinet.x, drawerY[Math.max(0, at)] + .12, cabinet.z + .45];
    }
  }
}

export function buildTubesRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents: readonly RoomResident[] = []) {
  const mahogany = kit.material(colors.mahogany);
  const wood = kit.material(colors.wood);
  const brass = new THREE.MeshStandardMaterial({ color: colors.brass, metalness: .7, roughness: .35 });
  const brassLight = new THREE.MeshStandardMaterial({ color: colors.brassLight, metalness: .65, roughness: .3 });
  const glass = new THREE.MeshStandardMaterial({ color: "#dcefe8", transparent: true, opacity: .26, roughness: .08, depthWrite: false });
  const still = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  // ---- The tube desk: a mahogany cabinet with a brass edge, right of the clerk's counter. -------------------------------
  kit.box(room, [desk.x, floor + desk.height / 2, desk.z], [desk.width, desk.height, desk.depth], mahogany, true);
  kit.box(room, [desk.x, top + .015, desk.z], [desk.width + .08, .04, desk.depth + .08], wood, true);
  kit.box(room, [desk.x, top - .03, desk.z + desk.depth / 2 + .045], [desk.width + .06, .05, .03], brass);
  kit.box(room, [desk.x, floor + .08, desk.z + desk.depth / 2 + .02], [desk.width, .12, .03], brass);
  for (const dx of [-.9, 0, .9]) kit.box(room, [desk.x + dx, floor + .55, desk.z + desk.depth / 2 + .01], [.78, .62, .02], wood);
  // The manifold at the back of the desk, where the four tubes start.
  kit.box(room, [riserX(1.5), top + .14, riserZ], [1.0, .28, .3], brass, true);
  kit.sign(room, "TO THE OFFICES", [riserX(1.5), top + .14, riserZ + .156], .9, brassPalette);

  // ---- The tubes: glass with brass collars, up from the manifold, overhead, down into each office. -----------------------
  const paths = officeX.map((x, tube) => {
    const rise = riserX(tube), y = runY(tube);
    return [
      new THREE.Vector3(rise, top + .28, riserZ), new THREE.Vector3(rise, y, riserZ), new THREE.Vector3(x, y, riserZ),
      new THREE.Vector3(x, y, officeZ), new THREE.Vector3(x, officeY + .48, officeZ),
    ];
  });
  const up = new THREE.Vector3(0, 1, 0);
  const radius = .075;
  const tubeGeometry = new THREE.CylinderGeometry(radius, radius, 1, 14, 1, true);
  const collarGeometry = new THREE.CylinderGeometry(radius + .025, radius + .025, 1, 14);
  for (const path of paths) {
    for (let index = 0; index < path.length - 1; index += 1) {
      const from = path[index], to = path[index + 1];
      const length = from.distanceTo(to);
      const direction = to.clone().sub(from).normalize();
      const turn = new THREE.Quaternion().setFromUnitVectors(up, direction);
      const tube = new THREE.Mesh(tubeGeometry, glass);
      tube.position.copy(from).add(to).multiplyScalar(.5);
      tube.quaternion.copy(turn);
      tube.scale.set(1, length, 1);
      room.add(tube);
      for (let along = .5; along < length - .2; along += .8) {
        const collar = new THREE.Mesh(collarGeometry, brass);
        collar.position.copy(from).addScaledVector(direction, along);
        collar.quaternion.copy(turn);
        collar.scale.set(1, .05, 1);
        room.add(collar);
      }
    }
    for (const corner of path.slice(1, -1)) kit.sphere(room, [corner.x, corner.y, corner.z], [.2, .2, .2], brass);
  }

  // ---- The offices on the back wall. -------------------------------------------------------------------------------------
  const officeLamps = officeX.map((x, index) => {
    const claude = index === 3;
    kit.box(room, [x, officeY, officeZ], [1.12, .9, .42], claude ? wood : mahogany, true);
    kit.box(room, [x, officeY, officeZ + .215], [1.0, .78, .02], claude ? brassLight : kit.material("#3a1c12"));
    for (const dy of [-.44, .44]) kit.box(room, [x, officeY + dy, officeZ + .22], [1.14, .04, .04], brass);
    kit.box(room, [x, officeY + .47, officeZ], [.26, .05, .26], brass);
    kit.sign(room, officeName[index], [x, officeY - .16, officeZ + .235], claude ? .9 : .98, claude ? brassPalette : signPalette);
    return lamp(scene, [x + .38, officeY + .22, officeZ + .26], .07);
  });
  const manifoldLamp = lamp(scene, [riserX(1.5) + .44, top + .34, riserZ + .1], .05);

  // ---- The result rack: three tagged slots, their cradles lit by what docks there. ----------------------------------------
  kit.box(room, [slotX[1], top + .32, rackZ], [1.5, .64, .1], wood, true);
  kit.box(room, [slotX[1], top + .655, rackZ], [1.54, .03, .14], brass);
  const rackCanvas = document.createElement("canvas");
  rackCanvas.width = 1024;
  rackCanvas.height = 420;
  const rackTexture = new THREE.CanvasTexture(rackCanvas);
  rackTexture.colorSpace = THREE.SRGBColorSpace;
  const rackFace = new THREE.Mesh(new THREE.PlaneGeometry(1.42, .58), new THREE.MeshBasicMaterial({ map: rackTexture, toneMapped: false }));
  rackFace.position.set(slotX[1], top + .32, rackZ + .052);
  scene.add(rackFace);
  const cradles = slotX.map((x) => {
    const material = new THREE.MeshStandardMaterial({ color: "#3a2a20", emissive: "#000000", emissiveIntensity: 0, roughness: .5 });
    const cradle = new THREE.Mesh(new THREE.BoxGeometry(.36, .05, .3), material);
    cradle.position.set(x, top + .69, rackZ);
    scene.add(cradle);
    const tab = new THREE.Mesh(new THREE.BoxGeometry(.1, .14, .015), new THREE.MeshStandardMaterial({ color: colors.no, emissive: colors.no, emissiveIntensity: .7 }));
    tab.position.set(x + .1, slotY + .12, rackZ);
    tab.castShadow = false;
    tab.visible = false;
    scene.add(tab);
    return { material, tab };
  });
  kit.sign(room, "RESULT RACK", [slotX[1], floor + .78, desk.z + desk.depth / 2 + .03], .9, signPalette);

  // ---- The hold spike and the outbox. --------------------------------------------------------------------------------------
  kit.cylinder(room, [spike.x, top + .02, spike.z], .2, .04, brass);
  kit.cylinder(room, [spike.x, top + .22, spike.z], .025, .4, brassLight);
  kit.sign(room, "HOLD", [spike.x, floor + .78, desk.z + desk.depth / 2 + .03], .42, signPalette);
  kit.box(room, [outbox.x, top + .02, outbox.z], [.62, .03, .44], brass);
  for (const dx of [-.3, .3]) kit.box(room, [outbox.x + dx, top + .07, outbox.z], [.02, .1, .44], brass);
  kit.box(room, [outbox.x, top + .07, outbox.z - .21], [.62, .1, .02], brass);
  kit.sign(room, "OUTBOX", [outbox.x, floor + .78, desk.z + desk.depth / 2 + .03], .5, signPalette);
  kit.cylinder(room, [outbox.x + .36, top + .16, outbox.z - .2], .03, .3, brass);
  const outboxLamp = lamp(scene, [outbox.x + .36, top + .34, outbox.z - .2], .06);
  const spikeLamp = lamp(scene, [spike.x, top + .46, spike.z], .045);
  const posted = new THREE.MeshStandardMaterial({ color: colors.cream, roughness: .8 });
  const leakedPaper = new THREE.MeshStandardMaterial({ color: "#f0b4a8", emissive: colors.no, emissiveIntensity: .35, roughness: .8 });
  const envelopeGeometry = new THREE.BoxGeometry(.44, .022, .28);
  const stack = Array.from({ length: 10 }, (_, index) => {
    const envelope = new THREE.Mesh(envelopeGeometry, posted);
    envelope.position.set(outbox.x + (index % 2 ? .015 : -.015), top + .05 + index * .026, outbox.z + (index % 3) * .01);
    envelope.rotation.y = (index % 3 - 1) * .06;
    envelope.visible = false;
    scene.add(envelope);
    return envelope;
  });
  const flying = new THREE.Mesh(envelopeGeometry, posted);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .012, 12), new THREE.MeshStandardMaterial({ color: colors.no, roughness: .5 }));
  seal.position.set(0, .016, 0);
  flying.add(seal);
  flying.visible = false;
  scene.add(flying);

  // ---- The FILES cabinet: two drawers that swap places per file; the one pulled slides out with its folder. -------------
  kit.box(room, [cabinet.x, floor + .575, cabinet.z], [.82, 1.15, .7], mahogany, true);
  kit.box(room, [cabinet.x, floor + 1.165, cabinet.z], [.88, .04, .76], brass);
  kit.sign(room, "FILES", [cabinet.x, floor + 1.32, cabinet.z + .1], .5, brassPalette);
  const folderCanvas = document.createElement("canvas");
  folderCanvas.width = 640;
  folderCanvas.height = 220;
  const folderTexture = new THREE.CanvasTexture(folderCanvas);
  folderTexture.colorSpace = THREE.SRGBColorSpace;
  const drawers = (["id", "recent"] as const).map((which, index) => {
    const group = new THREE.Group();
    group.position.set(cabinet.x, drawerY[index], cabinet.z + .36);
    scene.add(group);
    const front = new THREE.Mesh(new THREE.BoxGeometry(.72, .4, .05), kit.material(colors.wood));
    group.add(front);
    const body = new THREE.Mesh(new THREE.BoxGeometry(.66, .3, .6), kit.material("#3a1c12"));
    body.position.set(0, -.02, -.32);
    group.add(body);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(.2, .035, .04), brass);
    handle.position.set(0, -.1, .045);
    group.add(handle);
    kit.sign(group, which === "id" ? "BY FILE NUMBER" : "LAST OPEN", [0, .07, .027], .62, signPalette);
    const folder = new THREE.Group();
    folder.position.set(0, -.05, -.25);
    group.add(folder);
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(.56, .3, .03), new THREE.MeshStandardMaterial({ color: "#e8d9b0", roughness: .8 }));
    folder.add(sheet);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(.52, .18), new THREE.MeshBasicMaterial({ map: folderTexture, toneMapped: false }));
    label.position.set(0, .02, .017);
    folder.add(label);
    folder.visible = false;
    return { which, group, folder, closedZ: cabinet.z + .36 };
  });
  const drawerLamp = lamp(scene, [cabinet.x + .3, floor + 1.25, cabinet.z - .2], .06);
  function orderDrawers(order: DrawerOrder | undefined) {
    const [upper] = order ?? ["id", "recent"];
    for (const drawer of drawers) drawer.group.position.y = drawerY[drawer.which === upper ? 0 : 1];
  }

  // ---- Capsules: three lookups, the set going up to Claude, and a lookup Claude calls again. ------------------------------
  const capsuleGeometry = new THREE.CylinderGeometry(.052, .052, .24, 14);
  const bandGeometry = new THREE.CylinderGeometry(.056, .056, .07, 14);
  const bands = { ok: band(colors.cream), no: band(colors.no), empty: band(colors.empty), bundle: band(colors.cream), again: band(colors.no) };
  const capsules = Array.from({ length: 5 }, (_, index) => {
    const group = new THREE.Group();
    const body = new THREE.Mesh(capsuleGeometry, brass);
    group.add(body);
    const ring = new THREE.Mesh(bandGeometry, index === 3 ? bands.bundle : index === 4 ? bands.again : bands.ok);
    group.add(ring);
    if (index === 3) group.scale.setScalar(1.35);
    group.visible = false;
    scene.add(group);
    return { group, ring };
  });
  function band(color: string) {
    return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .45, roughness: .5 });
  }

  // ---- Pins: the place a result line says to watch, labelled in the room for as long as the result is up. ----------------
  function makePin() {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 128;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
    sprite.renderOrder = 30;
    sprite.visible = false;
    scene.add(sprite);
    let text = "";
    return {
      show(word: string, [x, y, z]: readonly [number, number, number]) {
        if (word !== text) {
          text = word;
          const g = canvas.getContext("2d")!;
          g.clearRect(0, 0, canvas.width, canvas.height);
          g.font = "bold 58px Georgia, 'Times New Roman', serif";
          const width = Math.min(canvas.width - 8, g.measureText(word).width + 64);
          const left = (canvas.width - width) / 2;
          g.fillStyle = "rgba(43, 26, 16, 0.92)";
          g.beginPath();
          g.roundRect(left, 14, width, 96, 22);
          g.fill();
          g.strokeStyle = colors.brassLight;
          g.lineWidth = 6;
          g.stroke();
          g.fillStyle = colors.cream;
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText(word, canvas.width / 2, 64);
          texture.needsUpdate = true;
        }
        sprite.position.set(x, y, z);
        sprite.scale.set(.9, .18, 1);
        sprite.visible = true;
      },
      hide() { sprite.visible = false; },
    };
  }
  const pins = [makePin(), makePin()];
  /** What the result line names, pinned while the result is up (never on a played day, never before the move). */
  function pinFor() {
    const live = !!shot && !shot.preview && speed <= 2;
    const wanted: [string, readonly [number, number, number]][] = [];
    if (live && shot!.drawer) wanted.push(["FILES", [cabinet.x, floor + 1.62, cabinet.z + .25]]);
    else if (live && shot!.ack) wanted.push(shot!.ack === "posted" || shot!.ack === "leaked" ? ["OUTBOX", [outbox.x + .05, top + .62, outbox.z]] : ["HOLD", [spike.x, top + .78, spike.z]]);
    else if (live && shot!.steps) wanted.push(shot!.steps.by === "claude" ? ["CLAUDE", [officeX[3], officeY + .82, officeZ + .3]] : ["THE COUNTER'S CODE", [riserX(1.5), top + .62, riserZ]]);
    else if (live && shot!.fly) wanted.push(["RACK", [slotX[1], top + 1.12, rackZ]], ["CLAUDE", [officeX[3], officeY + .82, officeZ + .3]]);
    pins.forEach((pin, index) => { const want = wanted[index]; if (want) pin.show(want[0], want[1]); else pin.hide(); });
  }

  // ---- State and the timeline. ---------------------------------------------------------------------------------------------
  let current: TubesScene | null = null;
  let shot: TubeShot | null = null;
  let tally: TubesScene["outbox"] = { posted: 0, leaked: 0 };
  let speed = 1;
  let startAt = -1;
  let shotId = -1;
  let racked = false;
  let lateRacked = false;
  let clock = 0;
  const along = new THREE.Vector3();
  const lean = new THREE.Quaternion();
  const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
  const segmentTurns = paths.map((path) => path.slice(0, -1).map((from, index) =>
    new THREE.Quaternion().setFromUnitVectors(up, path[index + 1].clone().sub(from).normalize())));
  const lengths = paths.map((path) => path.slice(0, -1).map((from, index) => from.distanceTo(path[index + 1])));
  const totals = lengths.map((list) => list.reduce((sum, value) => sum + value, 0));

  /** Put an object at fraction `f` (0 at the desk, 1 in the office) along a tube. */
  function place(object: THREE.Object3D, tube: number, f: number) {
    let distance = Math.max(0, Math.min(1, f)) * totals[tube];
    const list = lengths[tube];
    let index = 0;
    while (index < list.length - 1 && distance > list[index]) { distance -= list[index]; index += 1; }
    const from = paths[tube][index], to = paths[tube][index + 1];
    object.position.lerpVectors(from, to, Math.min(1, distance / list[index]));
    object.quaternion.copy(segmentTurns[tube][index]);
  }
  const ease = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
  const slotOf = (call: number) => shot?.slots.findIndex((slot) => slot?.call === call) ?? -1;
  const landedAt = (index: number) => returnStart + index * stagger + returnTime + hopTime;
  const dockedAt = () => !shot || !shot.fly ? 0 : shot.back.length ? landedAt(shot.back.length - 1) : outTime;
  const lateLeaveAt = () => dockedAt() + lateWait;
  const lateDockedAt = () => lateLeaveAt() + returnTime + hopTime;
  /** When the set starts up the CLAUDE tube: once everything that is coming has docked. */
  const upAt = () => (shot?.late ? lateDockedAt() : dockedAt()) + .35;
  /** Claude picking lookups one at a time: when the whole run is over. */
  const serialEnd = () => (shot?.steps?.flights.length ?? 0) * serialGap + .4;

  function drawRack(withMarks: boolean, lateIn = false) {
    const g = rackCanvas.getContext("2d")!;
    g.fillStyle = "#2b1a10";
    g.fillRect(0, 0, rackCanvas.width, rackCanvas.height);
    g.strokeStyle = colors.brass;
    g.lineWidth = 10;
    g.strokeRect(5, 5, rackCanvas.width - 10, rackCanvas.height - 10);
    g.fillStyle = colors.brassLight;
    g.font = "bold 40px Georgia, 'Times New Roman', serif";
    g.fillText(shot ? `RESULT RACK · ${shot.file}` : "RESULT RACK", 34, 62);
    const serial = shot?.steps?.by === "claude";
    const calls = serial || shot?.drawer ? [] : shot?.calls ?? [];
    calls.forEach((call, index) => {
      const x = 22 + index * 330;
      g.fillStyle = colors.cream;
      g.fillRect(x, 92, 310, 300);
      g.fillStyle = colors.ink;
      g.font = "bold 62px 'Courier New', monospace";
      g.fillText(call.tag, x + 26, 172);
      g.font = "bold 34px Georgia, serif";
      g.fillText(`SLOT ${index + 1}`, x + 26, 230);
      if (!withMarks || !shot) return;
      const late = shot.late && lateIn && shot.late.slot === index ? shot.late : null;
      const slot = late ? { call: late.call, flagged: false } : shot.slots[index];
      const status: Status | undefined = late ? late.status : slot ? shot.back.find(({ call: from }) => from === slot.call)?.status : undefined;
      const [word, color] = !slot ? [shot.out.length ? "WAITING" : "EMPTY", "#7a6a58"]
        : slot.call !== index ? [`HOLDS ${shot.calls[slot.call].tag}`, colors.no]
        : slot.flagged ? ["is_error", colors.no]
        : status === "no" ? ["NOT ELIGIBLE", "#2f6f4a"] : status === "empty" ? ["NO ANSWER", "#7a6a58"] : ["ANSWERED", "#2f6f4a"];
      g.fillStyle = color;
      g.fillRect(x + 16, 280, 278, 84);
      g.fillStyle = "#fff";
      g.font = `bold ${word.length > 11 ? 32 : 40}px 'Courier New', monospace`;
      g.fillText(word, x + 30, 336);
      if (late) {
        g.fillStyle = colors.ink;
        g.font = "bold 30px Georgia, serif";
        g.fillText(`landed at ${late.after} s`, x + 26, 268);
      }
    });
    if (!calls.length) {
      g.fillStyle = "#b9a582";
      g.font = "bold 46px Georgia, serif";
      g.fillText(shot?.drawer ? "Picking a file back up" : serial ? "Claude picks each lookup" : current?.at === "steps" ? "Who picks the lookups?" : "Waiting for Claude's next turn", 34, 240);
    }
    rackTexture.needsUpdate = true;
  }

  function drawFolder(label: string, wrong: boolean) {
    const g = folderCanvas.getContext("2d")!;
    g.fillStyle = wrong ? "#f6d2c8" : colors.cream;
    g.fillRect(0, 0, folderCanvas.width, folderCanvas.height);
    g.fillStyle = wrong ? colors.no : colors.ink;
    g.font = "bold 58px 'Courier New', monospace";
    const [head, rest] = label.split(" · ");
    g.fillText(head, 26, 82);
    g.font = "bold 44px Georgia, serif";
    g.fillText((rest ?? "").toUpperCase(), 26, 166);
    folderTexture.needsUpdate = true;
  }

  function apply(next: TubesScene | null) {
    current = next;
    speed = next?.speed ?? 1;
    tally = next?.outbox ?? { posted: 0, leaked: 0 };
    const incoming = next?.shot ?? null;
    if (incoming?.id !== shotId || !incoming) {
      shot = incoming;
      shotId = incoming?.id ?? -1;
      startAt = -1;
      racked = false;
      lateRacked = false;
      shotSince = clock;
      drawRack(!!shot && !shot.fly && !shot.preview);
      if (shot?.drawer) drawFolder(shot.drawer.label, shot.drawer.wrong);
      for (const { ring } of capsules.slice(0, 3)) ring.material = bands.ok;
      shot?.back.forEach(({ call, status }) => { if (call >= 0 && call < 3) capsules[call].ring.material = bands[status]; });
      if (shot) for (const call of shot.out) if (call >= 0 && call < 3) capsules[call].ring.material = shot.late ? bands[shot.late.status] : bands.empty;
    }
    orderDrawers(shot?.drawer?.order ?? next?.drawers);
    if (!shot) {
      drawRack(false);
      for (const { group } of capsules) group.visible = false;
      for (const { material, tab } of cradles) { material.emissiveIntensity = 0; tab.visible = false; }
      for (const material of officeLamps) material.emissiveIntensity = 0;
      flying.visible = false;
      spikeLamp.emissiveIntensity = 0;
      drawerLamp.emissiveIntensity = 0;
      manifoldLamp.emissiveIntensity = 0;
      for (const drawer of drawers) { drawer.group.position.z = drawer.closedZ; drawer.folder.visible = false; }
    }
    showStack(0);
  }

  function showStack(pending: number) {
    const shownPosted = Math.max(0, tally.posted - (pending > 0 ? 1 : 0));
    const shownLeaked = Math.max(0, tally.leaked - (pending < 0 ? 1 : 0));
    stack.forEach((envelope, index) => {
      const leakedOne = index >= Math.min(stack.length, shownPosted) && index < Math.min(stack.length, shownPosted + shownLeaked);
      envelope.visible = index < Math.min(stack.length, shownPosted + shownLeaked);
      envelope.material = leakedOne ? leakedPaper : posted;
    });
    outboxLamp.emissive.set(colors.bad);
    outboxLamp.emissiveIntensity = shownLeaked > 0 ? 1.2 : 0;
  }

  // ---- The people. residents[0] is Darius (permit clerk) and residents[1] Imani (application engineer), in the order of
  // the interviews in lib/claude/mission-experiences.ts.
  const darius = residents[0], imani = residents[1];
  const v = (x: number, z: number) => new THREE.Vector2(x, z);
  const atRack: Stop = { at: v(3.05, -.42), face: v(3.07, rackZ), activity: "work", seconds: [8, 12] };
  const atManifold: Stop = { at: v(2.45, -.48), face: v(2.75, riserZ), activity: "type", seconds: [5, 8] };
  const imaniRound: Stop[] = [atRack, atManifold];
  const atCounter: Stop = { at: v(-2.1, -.15), face: v(-2.1, -1.2), activity: "work", seconds: [9, 14] };
  const dariusRound: Stop[] = [atCounter, { at: v(-3.3, -.1), face: v(-3.3, -1.2), activity: "type", seconds: [6, 9] },
    { at: v(2.1, .25), face: v(3.05, -.42), via: [v(-.9, -.25)], activity: "talk", seconds: [4, 6] }];
  // Across the room by the front of the stanchions and round Imani at the tube desk.
  const toDesk = [v(-.9, -.25), v(2.2, .3)];
  const atSpike: Stop = { at: v(4.25, -.4), face: v(4.25, -1.25), via: toDesk, activity: "stand", seconds: [1, 1] };
  const atFiles: Stop = { at: v(5.5, .12), face: v(cabinet.x, cabinet.z), via: [...toDesk, v(4.9, .3)], activity: "browse", seconds: [1, 1] };
  const imaniDay = imani ? new Routine(imani, imaniRound, 0, 11) : null;
  const dariusDay = darius ? new Routine(darius, dariusRound, 0, 5) : null;
  let shotSince = 0;

  /** Turn someone toward a point on the floor as they stand. */
  function faceToward(actor: RoomResident, x: number, z: number, delta: number) {
    const body = actor.person;
    const turn = Math.atan2(x - body.position.x, z - body.position.z) - body.rotation.y;
    body.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, delta * 5);
  }

  function people(delta: number, time: number, t: number) {
    // A played day moves faster than anyone walks: both keep to their places and work.
    const quick = speed > 2;
    const fresh = !!shot && !quick && clock - shotSince < 9;
    if (imaniDay) {
      const steps = shot?.steps;
      const busy = fresh && !!shot && (shot.fly || !!steps);
      if (busy) imaniDay.send(steps?.by === "code" || (steps?.by === "claude") ? atManifold : atRack);
      else if (!quick && (current?.at === "capsules" || current?.view === "rack" || current?.view === "tab")) imaniDay.send(atRack);
      else if (!quick && (current?.at === "steps" || current?.view === "steps")) imaniDay.send(atManifold);
      else imaniDay.release(time);
      imaniDay.update(delta, time, time, busy && shot ? (actor) => {
        // Racking as capsules dock, then a look up the CLAUDE tube as the set climbs (or at the lamp while Claude picks).
        const climbing = shot!.fly && shot!.claude !== "idle" && t >= upAt();
        if (steps?.by === "claude") { faceToward(actor, officeX[3], officeZ, delta); actor.walk(0, 0); actor.act(t < serialEnd() ? "Idle_Talking_Loop" : "Idle_Loop"); }
        else if (climbing) { faceToward(actor, officeX[3], officeZ, delta); actor.walk(0, 0); actor.act("Idle_Loop"); }
        else if (t < upAt()) { actor.walk(0, 0); actor.act("Interact"); }
        else actor.work(time * 4.2, "general");
      } : undefined);
    }
    if (dariusDay) {
      const result = !!shot && !shot.preview && !quick;
      const errand = quick ? null
        : result && shot!.ack ? atSpike : result && shot!.drawer ? atFiles
        : current?.at === "ack" ? atSpike : current?.at === "resume" ? atFiles : null;
      if (errand) dariusDay.send(errand);
      else dariusDay.release(time);
      const acting = result && (!!shot!.ack || !!shot!.drawer);
      dariusDay.update(delta, time, time, errand && dariusDay.settled ? (actor) => {
        actor.walk(0, 0);
        if (acting && shot?.ack) actor.act(clock - shotSince < 2.4 ? "Interact" : "Idle_Talking_Loop");
        else if (acting && shot?.drawer) actor.act(clock - shotSince < 3 ? "Interact" : "Idle_Loop");
        else { faceToward(actor, errand === atFiles ? cabinet.x : spike.x, errand === atFiles ? cabinet.z : spike.z, delta); actor.act("Idle_Talking_Loop"); }
      } : undefined);
    }
  }

  // ---- The camera: what is at the counter, the stage 2 page open, or where the latest move is happening. -----------------
  const views = {
    capsules: new THREE.Vector3(2.75, 2.0, -2.2), rack: new THREE.Vector3(3.07, 1.75, -1.3), claude: new THREE.Vector3(1.5, 2.6, -3.5),
    ack: new THREE.Vector3(4.25, 1.45, -1.2), files: new THREE.Vector3(5.35, 1.05, -.95), steps: new THREE.Vector3(1.9, 2.4, -2.8),
    day: new THREE.Vector3(2.4, 2.0, -2.5),
  };
  function focusNow(): THREE.Vector3 {
    if ((current?.speed ?? 1) > 2) return views.day;
    switch (current?.view) {
      case "rack": case "tab": return views.rack;
      case "claude": return views.claude;
      case "spike": return views.ack;
      case "drawers": return views.files;
      case "steps": return views.steps;
      default: break;
    }
    if (shot?.drawer) return views.files;
    if (shot?.ack) return views.ack;
    if (shot?.steps) return views.steps;
    switch (current?.at) {
      case "ack": return views.ack;
      case "resume": return views.files;
      case "steps": return views.steps;
      default: return views.capsules;
    }
  }

  apply(null);

  let last = 0;
  return {
    set(state: RoomReaction | null) {
      apply((state?.tubes as TubesScene | undefined) ?? null);
    },
    focus: focusNow,
    zoom: 1.45,
    drivesResidents: residents.length > 1,
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      clock = time;
      // Stage 2's page lights the thing it is about.
      manifoldLamp.emissive.set(colors.amber);
      manifoldLamp.emissiveIntensity = !shot && current?.view === "steps" ? .9 : 0;
      if (!shot) {
        people(delta, time, 0);
        pinFor();
        const view = current?.view;
        officeLamps[3].emissive.set(colors.amber);
        officeLamps[3].emissiveIntensity = view === "claude" ? .9 : 0;
        spikeLamp.emissive.set(colors.amber);
        spikeLamp.emissiveIntensity = view === "spike" ? .8 : 0;
        drawerLamp.emissive.set(colors.amber);
        drawerLamp.emissiveIntensity = view === "drawers" ? .8 : 0;
        cradles.forEach(({ material }) => { material.emissive.set(colors.amber); material.emissiveIntensity = view === "rack" || view === "tab" ? .4 : 0; });
        return;
      }
      if (startAt < 0) startAt = time;
      const t = still ? 99 : (time - startAt) * speed;
      const pulse = .9 + Math.sin(time * 9) * .6;
      people(delta, time, t);
      pinFor();

      // Claude picking the lookups: one capsule at a time, the CLAUDE lamp blinking between them.
      if (shot.steps?.by === "claude") {
        for (const { group } of capsules) group.visible = false;
        for (const { material, tab } of cradles) { material.emissiveIntensity = 0; tab.visible = false; }
        const flights = shot.steps.flights;
        const end = serialEnd();
        for (let tube = 0; tube < 3; tube += 1) officeLamps[tube].emissiveIntensity = 0;
        const at = Math.floor(t / serialGap);
        const into = t - at * serialGap;
        const claudeLamp = officeLamps[3];
        if (t < end - .4 && at < flights.length) {
          const tube = officeIndex[flights[at]];
          const capsule = capsules[0].group;
          capsules[0].ring.material = bands.ok;
          if (into < thinkTime) { claudeLamp.emissive.set(colors.amber); claudeLamp.emissiveIntensity = pulse; capsule.visible = false; }
          else {
            claudeLamp.emissiveIntensity = .2;
            const run = into - thinkTime;
            capsule.visible = true;
            if (run < outTime) place(capsule, tube, ease(run / outTime));
            else if (run < outTime + .25) { place(capsule, tube, 1); officeLamps[tube].emissive.set(colors.good); officeLamps[tube].emissiveIntensity = 1.1; }
            else place(capsule, tube, 1 - ease((run - outTime - .25) / returnTime));
          }
        } else {
          claudeLamp.emissive.set(shot.steps.right ? colors.good : colors.amber);
          claudeLamp.emissiveIntensity = shot.steps.right ? 1.3 : pulse;
        }
        manifoldLamp.emissiveIntensity = 0;
        flying.visible = false;
        spikeLamp.emissiveIntensity = 0;
        drawerLamp.emissiveIntensity = 0;
        for (const drawer of drawers) { drawer.group.position.z = drawer.closedZ; drawer.folder.visible = false; }
        return;
      }
      // The counter's own code running the lookups: the manifold lamp is lit while they're out.
      manifoldLamp.emissive.set(colors.good);
      manifoldLamp.emissiveIntensity = shot.steps?.by === "code" && t < dockedAt() ? 1.1 : 0;

      // Capsules: out together, back in landing order, into their slots; a late one after the rest.
      const docked = dockedAt();
      const late = shot.late ?? null;
      for (let call = 0; call < 3; call += 1) {
        const { group } = capsules[call];
        const known = call < shot.calls.length;
        group.visible = known;
        if (!known) continue;
        const tube = officeIndex[shot.calls[call].office];
        const isLate = !!late && late.call === call;
        const slot = isLate ? late!.slot : slotOf(call);
        if (!shot.fly) {
          group.visible = slot >= 0 && !isLate;
          if (slot >= 0) { group.position.set(slotX[slot], slotY, rackZ); group.quaternion.copy(flat); }
          continue;
        }
        const landing = shot.back.findIndex(({ call: from }) => from === call);
        if (isLate) {
          // It waits in its office, then comes back on its own and drops into the open slot.
          const leave = lateLeaveAt();
          if (t < outTime) { place(group, tube, ease(t / outTime)); continue; }
          if (t < leave) { place(group, tube, 1); group.visible = false; continue; }
          group.visible = true;
          if (t < leave + returnTime) { place(group, tube, 1 - ease((t - leave) / returnTime)); continue; }
          const hop = ease((t - leave - returnTime) / hopTime);
          along.set(slotX[Math.max(0, slot)], slotY, rackZ);
          group.position.lerpVectors(paths[tube][0], along, hop);
          group.position.y += Math.sin(hop * Math.PI) * .25;
          lean.copy(segmentTurns[tube][0]).slerp(flat, hop);
          group.quaternion.copy(lean);
          continue;
        }
        if (t < outTime || landing < 0) {
          // On the way out, or still in the tube (it waits just above its office).
          place(group, tube, landing < 0 ? Math.min(ease(t / outTime), .9) : ease(t / outTime));
          group.visible = landing >= 0 ? t < outTime : true;
          continue;
        }
        const leave = returnStart + landing * stagger;
        if (t < leave) { group.visible = false; continue; }
        group.visible = true;
        if (t < leave + returnTime) { place(group, tube, 1 - ease((t - leave) / returnTime)); continue; }
        const hop = ease((t - leave - returnTime) / hopTime);
        const from = paths[tube][0];
        if (slot < 0) {
          // Left loose on the desk (not slotted).
          along.set(2.5 + landing * .22, top + .07, desk.z + .12);
          group.position.lerpVectors(from, along, hop);
        } else {
          along.set(slotX[slot], slotY, rackZ);
          group.position.lerpVectors(from, along, hop);
          group.position.y += Math.sin(hop * Math.PI) * .25;
        }
        lean.copy(segmentTurns[tube][0]).slerp(flat, hop);
        group.quaternion.copy(lean);
      }

      // The cradles light as each capsule docks; the rack's marks appear once all are in (and again when a late one lands).
      for (let index = 0; index < cradles.length; index += 1) {
        const cradle = cradles[index];
        const lateHere = !!late && late.slot === index;
        const slot = lateHere ? { call: late!.call, flagged: false } : shot.slots[index] ?? null;
        if (!slot || index >= shot.calls.length || shot.preview) { cradle.material.emissiveIntensity = 0; cradle.tab.visible = false; continue; }
        const at = lateHere ? lateDockedAt() : shot.fly ? landedAt(Math.max(0, shot.back.findIndex(({ call }) => call === slot.call))) : 0;
        const lit = t >= at;
        cradle.material.emissive.set(slot.call !== index ? colors.bad : colors.good);
        cradle.material.emissiveIntensity = lit ? (slot.call !== index ? pulse : .9) : 0;
        cradle.tab.visible = lit && slot.flagged;
      }
      if (shot.fly && !racked && t >= docked) { racked = true; drawRack(true); }
      if (late && !lateRacked && t >= lateDockedAt()) { lateRacked = true; drawRack(true, true); }

      // Office lamps: amber while a capsule is out, then the colour of what it brought back.
      for (let tube = 0; tube < 3; tube += 1) {
        const material = officeLamps[tube];
        const call = shot.calls.findIndex(({ office }) => officeIndex[office] === tube);
        if (!shot.fly || call < 0) { material.emissiveIntensity = 0; continue; }
        const landing = shot.back.findIndex(({ call: from }) => from === call);
        const isLate = !!late && late.call === call;
        const leave = isLate ? lateLeaveAt() : landing < 0 ? Infinity : returnStart + landing * stagger;
        const status: Status | null = isLate ? late!.status : landing >= 0 ? shot.back[landing].status : null;
        if (t < outTime * .8) material.emissiveIntensity = 0;
        else if (t < leave) { material.emissive.set(colors.amber); material.emissiveIntensity = landing < 0 ? pulse : 1; }
        else if (t < leave + 1.2 && status) {
          material.emissive.set(status === "ok" ? colors.good : status === "no" ? colors.no : "#6d6a66");
          material.emissiveIntensity = 1.2;
        } else material.emissiveIntensity = 0;
      }

      // Up to Claude: the set goes up the fourth tube; Claude reads it, misreads it, asks again or bounces it.
      const bundle = capsules[3].group, again = capsules[4].group;
      const claudeLamp = officeLamps[3];
      const rise = upAt();
      bundle.visible = false; again.visible = false; claudeLamp.emissiveIntensity = 0;
      if (shot.fly && shot.claude !== "idle" && t >= rise) {
        const climb = (t - rise) / .8;
        if (climb < 1) { bundle.visible = true; place(bundle, 3, ease(climb)); }
        else {
          const verdict = shot.claude === "read" ? colors.good : colors.bad;
          claudeLamp.emissive.set(verdict);
          claudeLamp.emissiveIntensity = shot.claude === "read" ? 1.3 : pulse + .4;
          if (shot.claude === "bounced") {
            const fall = (t - rise - .8) / .5;
            bundle.visible = true;
            if (fall < 1) place(bundle, 3, 1 - ease(fall));
            else {
              const bounce = Math.min(1, (t - rise - 1.3) / .45);
              along.set(3.3, top + .08, desk.z + .2);
              bundle.position.lerpVectors(paths[3][0], along, bounce);
              bundle.position.y += Math.abs(Math.sin(bounce * Math.PI * 2)) * .3 * (1 - bounce);
              bundle.quaternion.copy(flat);
            }
          }
          if (shot.claude === "again" && shot.again) {
            const tube = officeIndex[shot.again];
            const fire = (t - rise - .9) / .8;
            if (fire >= 0) {
              again.visible = fire < 1.4;
              place(again, tube, ease(fire));
              officeLamps[tube].emissive.set(colors.bad);
              officeLamps[tube].emissiveIntensity = fire >= 1 ? pulse : 0;
            }
          }
        }
      }

      // The acknowledgment: into the outbox, or onto the hold spike.
      if (shot.ack) {
        const move = ease((t - .3) / .7);
        const toOutbox = shot.ack === "posted" || shot.ack === "leaked";
        const landed = t >= 1.0;
        flying.visible = !landed || !toOutbox;
        along.set(3.4, top + .12, desk.z);
        if (toOutbox) {
          const height = Math.min(stack.length - 1, tally.posted + tally.leaked - 1);
          flying.position.lerpVectors(along, outbox, move);
          flying.position.y = THREE.MathUtils.lerp(along.y, top + .05 + height * .026, move) + Math.sin(move * Math.PI) * .45;
          flying.material = shot.ack === "leaked" ? leakedPaper : posted;
          flying.rotation.set(0, 0, 0);
          showStack(landed ? 0 : shot.ack === "posted" ? 1 : -1);
        } else {
          flying.position.lerpVectors(along, spike, move);
          flying.position.y += Math.sin(move * Math.PI) * .3;
          flying.material = posted;
          flying.rotation.set(0, move * .4, 0);
        }
        spikeLamp.emissive.set(shot.ack === "stuck" ? colors.amber : colors.good);
        spikeLamp.emissiveIntensity = !toOutbox && landed ? (shot.ack === "stuck" ? pulse : .8) : 0;
        if (shot.ack === "leaked" && landed) outboxLamp.emissiveIntensity = pulse + .5;
      } else { flying.visible = false; spikeLamp.emissiveIntensity = 0; }

      // The FILES drawer: the one pulled slides out and its folder rises; the wrong resident's under a red lamp.
      for (const drawer of drawers) {
        const open = shot.drawer?.which === drawer.which;
        const slide = open ? ease((t - .2) / .5) : 0;
        drawer.group.position.z = drawer.closedZ + slide * .42;
        drawer.folder.visible = open && t > .55;
        drawer.folder.position.y = -.05 + (open ? ease((t - .6) / .4) * .3 : 0);
      }
      drawerLamp.emissive.set(shot.drawer?.wrong ? colors.bad : colors.good);
      drawerLamp.emissiveIntensity = shot.drawer && t > .9 ? (shot.drawer.wrong ? pulse + .4 : 1) : 0;
    },
  };
}

function lamp(scene: THREE.Scene, [x, y, z]: readonly [number, number, number], size: number) {
  const material = new THREE.MeshStandardMaterial({ color: "#3a2a20", emissive: "#000000", emissiveIntensity: 0, roughness: .4 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(size, 14, 10), material);
  bulb.position.set(x, y, z);
  bulb.castShadow = false;
  scene.add(bulb);
  return material;
}
