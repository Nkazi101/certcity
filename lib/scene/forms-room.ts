// Central Library's catalog research and connector lab as a drafting room of forms (components/forms-desk.tsx drives it
// through RoomReaction.forms). Three helper desks with typewriters stand in front of the middle stacks; each report leaves
// its desk as an envelope hung on a rail and rides to the editor's desk (the room's own work desk). Beside the rail a glass
// gauge fills with the packet's tokens against the 8,000-token budget, turns red and spills paper when it overflows. The
// editor's draft stands behind the desk as a ruled card: cited lines in blue ink, gaps in amber, false claims in red. At
// the front the catalog server is a cabinet with three windows (a glass case for documents, a service window with its
// form, a rack of template cards) that light as things are listed; a reader comes to the cabinet when the policy is asked
// for. The review Skill's binder lies open on a lectern.
// Reese (resident 0) works the editor's desk, the draft board and the binder; Ben (resident 1) works the cabinet. Before
// an answer the room shows what is arriving (a helper's lamp and lifted page, a reader, a district on the form, the binder
// blank or with a new checklist slip) and the camera goes there; after it, the one who looks after that place acts it out
// (Reese picks up the envelope, checks the gauge, writes the draft, walks over to re-run a helper; Ben goes to the window
// the answer used). On a spec page the camera and one of them go to the page's place.
// Everything sits in the middle and right of the room, clear of the stacks (z −4.05), the reading-room catalog (x < −3.6)
// and the work desk (3.35, 0.2; x 1.5–5.2, z −.475–.875). Static frames go into the room (batched); everything that
// changes goes into the scene.
import * as THREE from "three";
import { makePerson } from "./actors";
import type { ModelKit } from "./model-kit";
import type { RoomResident } from "./mission-rooms";
import type { RoomReaction } from "./room-reactions";
import { Routine } from "./routine";
import type { Activity, Stop } from "./routine";
import type { FormsScene, PageId, WindowId } from "../missions/catalog-forms";

const type = "\"Courier New\", Courier, monospace";
const ink = { blue: "#2747a8", red: "#c8322b", amber: "#b77a06", grey: "#6f716c", card: "#fbfaf4", rule: "#9fb6e0" };
const deskX = [-1.75, -.25, 1.25] as const;
const deskZ = -2.35;
const deskNames = ["REFERENCE", "MAPS", "SPECIAL COLL."] as const;
const rail = { y: 1.55, z: -1.85, endX: 2.45, endZ: -.6 };
const landing = new THREE.Vector3(2.55, 1.03, -.2);
const gaugeAt = { x: 1.8, z: -1.05, base: .43, height: 1.9, scale: 12000 };
const cabinet = { x: -.85, z: 1.55, width: 2.7, height: 1.7, depth: .55 };
const windowX = { resource: cabinet.x - .9, tool: cabinet.x, prompt: cabinet.x + .9 } as const;
const face = cabinet.z + cabinet.depth / 2;
const windowY = 1.28;
const boardAt = { x: 4.1, y: 1.85, z: -1.6, width: 2.6, height: 1.47 };
const lectern = { x: 6.15, z: -1.15, tilt: .5 };
/** Where a reader stands at the cabinet: in front of it, between the glass case and the service window. */
const readerAt = { x: (windowX.resource + windowX.tool) / 2, z: face + .85 };
const shortSteps = ["SCOPE AND OWNER", "CHANGED ACCESSIONS", "CHECK THE REGISTER", "PHOTOGRAPH CONDITION", "MARK PENDING", "SEND CITED FINDINGS"];

export type FormsPoint = WindowId | "reader" | "binder" | "gauge" | "draft" | "landing" | "cabinet" | "desk0" | "desk1" | "desk2";
/** A place in the room, for labels over it (the answers at the cabinet, the reader) and for the camera. */
export function formsPoint(id: FormsPoint, height = 1.55): readonly [number, number, number] {
  switch (id) {
    case "resource": case "tool": case "prompt": return [windowX[id], height, face + .1];
    case "reader": return [readerAt.x, height, readerAt.z];
    case "cabinet": return [cabinet.x, height, face + .1];
    case "binder": return [lectern.x, height, lectern.z];
    case "gauge": return [gaugeAt.x, height, gaugeAt.z];
    case "draft": return [boardAt.x, height, boardAt.z];
    case "landing": return [landing.x, height, landing.z];
    case "desk0": return [deskX[0], height, deskZ];
    case "desk1": return [deskX[1], height, deskZ];
    case "desk2": return [deskX[2], height, deskZ];
  }
}

function canvasPlane(scene: THREE.Scene, width: number, height: number, pixels: [number, number]) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = pixels;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  scene.add(mesh);
  return { canvas, texture, mesh, g: canvas.getContext("2d")! };
}

/** White card stock with blue rules and a red margin, the drafting table's look. */
function ruledCard(g: CanvasRenderingContext2D, width: number, height: number, top: number, step: number) {
  g.fillStyle = ink.card; g.fillRect(0, 0, width, height);
  g.strokeStyle = ink.rule; g.lineWidth = 3;
  for (let y = top; y < height; y += step) { g.beginPath(); g.moveTo(0, y); g.lineTo(width, y); g.stroke(); }
  g.strokeStyle = "#e08a86"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(70, 0); g.lineTo(70, height); g.stroke();
}

function lamp(scene: THREE.Scene, position: [number, number, number], radius = .07) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), new THREE.MeshStandardMaterial({ color: "#333", emissive: "#5fe08a", emissiveIntensity: 0 }));
  mesh.position.set(...position);
  mesh.castShadow = false;
  scene.add(mesh);
  return mesh;
}

export function buildFormsRoom(kit: ModelKit, scene: THREE.Scene, room: THREE.Group, residents?: readonly RoomResident[]) {
  const wood = kit.material("#7a5a3e");
  const dark = kit.material("#3b3f44");
  const brass = kit.material("#b89357");
  const navy = kit.material("#2b3a55");

  // ---- Three helper desks with typewriters, in front of the middle stacks. The page in each typewriter rises while
  // that helper's report is about to be decided. ----
  const pageMaterial = new THREE.MeshStandardMaterial({ color: "#f4f1e6" });
  const pages = deskX.map((x, index) => {
    kit.box(room, [x, .78, deskZ], [1.0, .06, .62], wood, true);
    for (const dx of [-.43, .43]) for (const dz of [-.24, .24]) kit.box(room, [x + dx, .55, deskZ + dz], [.06, .46, .06], dark);
    kit.box(room, [x, .91, deskZ - .02], [.5, .16, .36], navy, true);
    kit.box(room, [x, .99, deskZ + .14], [.42, .03, .12], kit.material("#1f2733"));
    const roller = kit.cylinder(room, [x, 1.02, deskZ - .17], .1, .56, dark);
    roller.rotation.z = Math.PI / 2;
    kit.box(room, [x + .36, .83, deskZ + .1], [.2, .04, .26], kit.material("#d9c79f"), true);
    kit.sign(room, deskNames[index], [x, .62, deskZ + .33], .9, ["#2b3a55", "#fbfaf4"]);
    const page = new THREE.Mesh(new THREE.BoxGeometry(.34, .3, .012), pageMaterial);
    page.position.set(x, 1.17, deskZ - .2);
    page.rotation.x = -.18;
    page.castShadow = false;
    scene.add(page);
    return page;
  });
  const deskLamps = deskX.map((x) => lamp(scene, [x + .4, .9, deskZ + .2], .06));

  // ---- The envelope rail: up from the desks, along in front of them, then forward to the editor's desk. ----
  const railLength = rail.endX - deskX[0];
  kit.box(room, [(deskX[0] + rail.endX) / 2, rail.y, rail.z], [railLength + .1, .035, .035], brass);
  kit.box(room, [rail.endX, rail.y, (rail.z + rail.endZ) / 2], [.035, .035, rail.endZ - rail.z], brass);
  for (const [x, z] of [[deskX[0] - .05, rail.z], [rail.endX, rail.z], [rail.endX, rail.endZ]] as const) {
    kit.box(room, [x, (rail.y + .31) / 2, z], [.05, rail.y - .31, .05], dark);
    kit.box(room, [x, .34, z], [.22, .04, .22], dark);
  }
  for (const x of deskX) kit.box(room, [x, (rail.y + 1.05) / 2, rail.z], [.02, rail.y - 1.05, .02], brass);

  // ---- The packet gauge: a glass tube that fills with tokens; the red ring is the 8,000-token budget. ----
  kit.cylinder(room, [gaugeAt.x, .37, gaugeAt.z], .52, .12, dark);
  kit.cylinder(room, [gaugeAt.x, gaugeAt.base + gaugeAt.height + .04, gaugeAt.z], .4, .06, dark);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, gaugeAt.height, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: "#d8ecf5", transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.set(gaugeAt.x, gaugeAt.base + gaugeAt.height / 2, gaugeAt.z);
  glass.castShadow = false;
  scene.add(glass);
  const budgetY = gaugeAt.base + gaugeAt.height * 8000 / gaugeAt.scale;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.19, .018, 8, 28), new THREE.MeshBasicMaterial({ color: ink.red }));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(gaugeAt.x, budgetY, gaugeAt.z);
  scene.add(ring);
  kit.sign(room, "8,000", [gaugeAt.x + .34, budgetY, gaugeAt.z + .02], .42, ["#c8322b", "#fbfaf4"]);
  kit.sign(room, "PACKET TOKENS", [gaugeAt.x, .62, gaugeAt.z + .3], .95, ["#2b3a55", "#fbfaf4"]);
  const fillMaterial = new THREE.MeshStandardMaterial({ color: "#3a62c4", emissive: "#3a62c4", emissiveIntensity: .35 });
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, 1, 20), fillMaterial);
  fill.castShadow = false;
  scene.add(fill);
  // Paper that spills when the packet overflows.
  const spill = new THREE.Group();
  for (let sheet = 0; sheet < 9; sheet += 1) {
    const page = new THREE.Mesh(new THREE.BoxGeometry(.3, .012, .4), new THREE.MeshStandardMaterial({ color: sheet % 3 ? "#f4f1e6" : "#e9e4d2" }));
    page.position.set(gaugeAt.x - .55 + (sheet % 3) * .2, .33 + Math.floor(sheet / 3) * .014, gaugeAt.z + .05 + (sheet % 2) * .18 - Math.floor(sheet / 3) * .14);
    page.rotation.y = (sheet * 1.7) % 1.2 - .6;
    spill.add(page);
  }
  spill.visible = false;
  scene.add(spill);

  // ---- The editor's draft: a ruled card on a stand behind the editor's desk. ----
  kit.box(room, [boardAt.x, boardAt.y, boardAt.z - .05], [boardAt.width + .16, boardAt.height + .16, .07], dark, true);
  for (const dx of [-boardAt.width / 2 + .15, boardAt.width / 2 - .15]) kit.box(room, [boardAt.x + dx, (boardAt.y - boardAt.height / 2 + .31) / 2, boardAt.z - .05], [.08, boardAt.y - boardAt.height / 2 - .31, .08], dark);
  const draft = canvasPlane(scene, boardAt.width, boardAt.height, [1040, 588]);
  draft.mesh.position.set(boardAt.x, boardAt.y, boardAt.z);

  // ---- The catalog server: a cabinet with three windows facing the room. ----
  kit.box(room, [cabinet.x, .31 + cabinet.height / 2, cabinet.z], [cabinet.width, cabinet.height, cabinet.depth], kit.material("#5a4636"), true);
  kit.box(room, [cabinet.x, .31 + cabinet.height + .04, cabinet.z], [cabinet.width + .1, .08, cabinet.depth + .1], wood, true);
  kit.sign(room, "CATALOG SERVER", [cabinet.x, .31 + cabinet.height + .32, cabinet.z], 1.9, ["#2b3a55", "#fbfaf4"]);
  const windowSigns: Record<WindowId, string> = { resource: "GLASS CASE", tool: "SERVICE WINDOW", prompt: "TEMPLATES" };
  for (const [id, x] of Object.entries(windowX) as [WindowId, number][]) {
    kit.box(room, [x, windowY, face + .02], [.8, .92, .05], brass);
    kit.box(room, [x, windowY, face + .035], [.68, .8, .02], kit.material("#23272b"));
    kit.sign(room, windowSigns[id], [x, .66, face + .02], .76, ["#2b3a55", "#fbfaf4"]);
  }
  // The glass case, with the policy inside.
  const documentMaterial = new THREE.MeshStandardMaterial({ color: "#efe9d6", emissive: "#ffe3a3", emissiveIntensity: 0 });
  const policyDocument = new THREE.Mesh(new THREE.BoxGeometry(.4, .54, .01), documentMaterial);
  policyDocument.position.set(windowX.resource, windowY - .02, face + .055);
  scene.add(policyDocument);
  kit.sign(room, "policy://lending", [windowX.resource, windowY + .16, face + .065], .36, ["#efe9d6", "#2b3a55"]);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(.68, .8), new THREE.MeshStandardMaterial({ color: "#cfe8ff", transparent: true, opacity: .2, depthWrite: false }));
  pane.position.set(windowX.resource, windowY, face + .1);
  scene.add(pane);
  // The service window, with a ledge and its form.
  kit.box(room, [windowX.tool, windowY - .45, face + .1], [.8, .05, .2], wood);
  const form = canvasPlane(scene, .62, .5, [496, 400]);
  form.mesh.position.set(windowX.tool, windowY + .05, face + .055);
  // The rack of template cards.
  const cardMaterial = new THREE.MeshStandardMaterial({ color: "#f4f1e6", emissive: "#ffd27a", emissiveIntensity: 0 });
  for (let row = 0; row < 3; row += 1) for (let column = 0; column < 2; column += 1) {
    kit.box(room, [windowX.prompt - .15 + column * .3, windowY - .27 + row * .25, face + .05], [.26, .025, .06], brass);
    const card = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, .01), cardMaterial);
    card.position.set(windowX.prompt - .15 + column * .3, windowY - .17 + row * .25, face + .065);
    card.rotation.x = -.12;
    scene.add(card);
  }
  const windowLamps = { resource: lamp(scene, [windowX.resource, windowY + .55, face + .05]), tool: lamp(scene, [windowX.tool, windowY + .55, face + .05]), prompt: lamp(scene, [windowX.prompt, windowY + .55, face + .05]) };
  // A reader at the cabinet, facing it.
  const people = new THREE.Group();
  scene.add(people);
  const reader = makePerson(kit, people, ["#5f8f5b", "#c48b68", "#2a211c"], .95, 0);
  reader.person.position.set(readerAt.x, .31, readerAt.z);
  reader.person.rotation.y = Math.PI;
  reader.person.visible = false;
  const readerLamp = lamp(scene, [readerAt.x, 2.05, readerAt.z], .08);

  // ---- The review Skill's binder, open on a lectern, and the slip that says the checklist changed. ----
  kit.box(room, [lectern.x, .34, lectern.z], [.55, .06, .45], dark);
  kit.box(room, [lectern.x, .82, lectern.z], [.12, .96, .12], wood);
  kit.box(room, [lectern.x, 1.33, lectern.z], [.95, .05, .66], wood).rotation.x = lectern.tilt;
  kit.sign(room, "SKILL · collection-review", [lectern.x, .64, lectern.z + .2], 1.1, ["#2b3a55", "#fbfaf4"]);
  const binder = canvasPlane(scene, .86, .58, [688, 464]);
  binder.mesh.rotation.x = -(Math.PI / 2 - lectern.tilt);
  binder.mesh.position.set(lectern.x, 1.38, lectern.z + .02);
  const binderLamp = lamp(scene, [lectern.x + .52, 1.5, lectern.z], .07);
  const slip = canvasPlane(scene, .5, .16, [400, 128]);
  slip.g.fillStyle = "#fff3b0"; slip.g.fillRect(0, 0, 400, 128);
  slip.g.fillStyle = "#1f2733"; slip.g.font = `bold 44px ${type}`; slip.g.textAlign = "center";
  slip.g.fillText("checklist.md · 6", 200, 80);
  slip.texture.needsUpdate = true;
  slip.mesh.position.set(lectern.x - .12, 1.68, lectern.z - .22);
  slip.mesh.rotation.z = .08;
  slip.mesh.visible = false;

  // ---- The envelope on the rail. ----
  const envelopeMaterial = new THREE.MeshStandardMaterial({ color: "#f4f1e6", emissive: "#ffffff", emissiveIntensity: .15 });
  const envelope = new THREE.Mesh(new THREE.BoxGeometry(.28, .18, .04), envelopeMaterial);
  envelope.visible = false;
  envelope.castShadow = false;
  scene.add(envelope);

  let state: FormsScene | null = null;
  let drawnDraft = "", drawnForm = "", drawnBinder = "";
  let eventId = -1;
  let path: THREE.Vector3[] = [];
  let leg = 0, along = 0, speed = 4, restUntil = 0, last = 0;
  const flashes = { resource: 0, tool: 0, prompt: 0, binder: 0 };
  const harmful = { resource: false, tool: false, prompt: false, binder: false };

  function drawDraft(forms: FormsScene | null) {
    const { g, canvas } = draft;
    ruledCard(g, canvas.width, canvas.height, 110, 66);
    g.fillStyle = "#1f2733"; g.font = `bold 50px ${type}`;
    g.fillText("EDITOR'S DRAFT", 90, 70);
    const colors = { cited: ink.blue, gap: ink.amber, empty: ink.grey, wrong: ink.red } as const;
    const lines = forms?.draft ?? [];
    lines.forEach((line, index) => {
      const y = 160 + index * 66;
      // The newest line is what the last answer wrote: marked and larger, so it can be read from the camera.
      const newest = index === lines.length - 1;
      if (newest) { g.fillStyle = "#ffe8a3"; g.fillRect(70, y - 52, canvas.width - 120, 66); }
      g.fillStyle = colors[line.state]; g.font = `bold ${newest ? 50 : 40}px ${type}`;
      // Long lines shrink to stay clear of the status column at x 800.
      const fit = g.measureText(line.text).width;
      if (fit > 690) g.font = `bold ${Math.floor((newest ? 50 : 40) * 690 / fit)}px ${type}`;
      g.fillText(line.text, 90, y);
      if (line.state === "wrong") { g.strokeStyle = ink.red; g.lineWidth = 5; g.beginPath(); g.moveTo(84, y - 14); g.lineTo(90 + g.measureText(line.text).width + 6, y - 14); g.stroke(); }
      g.font = `bold 36px ${type}`;
      g.fillText(line.state === "cited" ? "✓ CITED" : line.state === "gap" ? "GAP" : line.state === "empty" ? "SEARCHED" : "✕", 800, y);
    });
    draft.texture.needsUpdate = true;
  }

  function drawForm(forms: FormsScene | null) {
    const { g, canvas } = form;
    const lit = !!forms?.windows.tool.lit;
    const waiting = forms?.search?.ok === null;
    ruledCard(g, canvas.width, canvas.height, 120, 70);
    if (!lit && !waiting) { g.fillStyle = "#00000066"; g.fillRect(0, 0, canvas.width, canvas.height); }
    g.fillStyle = "#1f2733"; g.font = `bold 40px ${type}`;
    g.fillText("search_holdings", 84, 74);
    g.font = `bold 34px ${type}`;
    // While a reader's question waits, the district they asked about stands on the form in pencil grey.
    g.fillStyle = waiting ? ink.grey : "#1f2733";
    g.fillText(`district: ${forms?.search?.district ?? "______"}`, 84, 160);
    g.fillStyle = "#1f2733";
    g.fillText("query:    ______", 84, 230);
    if (forms?.search && forms.search.ok !== null) {
      g.save(); g.translate(260, 320); g.rotate(-.12);
      g.strokeStyle = forms.search.ok ? ink.blue : ink.red; g.fillStyle = g.strokeStyle; g.lineWidth = 8;
      g.strokeRect(-150, -46, 300, 80); g.font = `bold 46px ${type}`; g.textAlign = "center";
      g.fillText(forms.search.ok ? "SENT" : "REJECTED", 0, 12);
      g.restore();
    }
    form.texture.needsUpdate = true;
  }

  function drawBinder(forms: FormsScene | null) {
    const { g, canvas } = binder;
    const info = forms?.binder;
    ruledCard(g, canvas.width, canvas.height, 100, 54);
    g.fillStyle = "#1f2733"; g.font = `bold 38px ${type}`;
    g.fillText(info?.filed ? "collection-review" : "(no skill loaded)", 84, 62);
    // A desk about to start its review: a blank page until the answer says how the steps reach it.
    const steps = !info || info.steps === 0 ? [] : info.steps === 6 ? shortSteps : shortSteps.filter((_, index) => index !== 3);
    steps.forEach((step, index) => {
      const y = 140 + index * 54;
      const stale = info?.run === "stale" && step === "PHOTOGRAPH CONDITION";
      const ran = info?.run === "current" || (info?.run === "stale" && !stale);
      g.fillStyle = stale ? ink.red : info?.run === "none" ? ink.grey : ink.blue;
      g.font = `bold 30px ${type}`;
      g.fillText(`${index + 1}. ${step}`, 84, y);
      if (ran || stale) g.fillText(stale ? "✕" : "✓", 600, y);
    });
    if (info?.run === "none") { g.fillStyle = ink.red; g.font = `bold 36px ${type}`; g.fillText("NOT LOADED", 360, 62); }
    binder.texture.needsUpdate = true;
  }

  function apply(forms: FormsScene | null) {
    state = forms;
    const draftKey = JSON.stringify(forms?.draft ?? []);
    if (draftKey !== drawnDraft) { drawnDraft = draftKey; drawDraft(forms); }
    const formKey = JSON.stringify([forms?.windows.tool.lit, forms?.search]);
    if (formKey !== drawnForm) { drawnForm = formKey; drawForm(forms); }
    const binderKey = JSON.stringify(forms?.binder ?? null);
    if (binderKey !== drawnBinder) { drawnBinder = binderKey; drawBinder(forms); }

    // The gauge: tokens against a tube that holds 12,000; past 8,000 the ink turns red, past the top it spills.
    const share = Math.min(1, (forms?.tokens ?? 0) / gaugeAt.scale);
    fill.visible = share > 0;
    fill.scale.y = Math.max(.001, share * gaugeAt.height);
    fill.position.set(gaugeAt.x, gaugeAt.base + fill.scale.y / 2, gaugeAt.z);
    const over = (forms?.tokens ?? 0) > (forms?.budget ?? 8000);
    fillMaterial.color.set(over ? ink.red : "#3a62c4");
    fillMaterial.emissive.set(over ? "#ff3b24" : "#3a62c4");
    fillMaterial.emissiveIntensity = .35;
    spill.visible = over;

    const arriving = forms?.arriving ?? null;
    const reportArriving = arriving && ["finding", "uncited", "empty", "unfinished", "failed"].includes(arriving.kind) ? arriving.desk : -1;
    documentMaterial.emissiveIntensity = forms?.windows.resource.lit ? .9 : 0;
    cardMaterial.emissiveIntensity = forms?.windows.prompt.lit ? .6 : arriving?.kind === "template" ? .35 : 0;
    deskLamps.forEach((mesh, index) => {
      const material = mesh.material as THREE.MeshStandardMaterial;
      const coming = index === reportArriving;
      material.emissive.set(coming ? "#ffb020" : "#ff3b24");
      material.emissiveIntensity = coming ? 2 : forms?.desks[index] ? 1.8 : 0;
    });
    pages.forEach((page, index) => { page.position.y = index === reportArriving ? 1.25 : 1.17; });
    slip.mesh.visible = arriving?.kind === "update" || (forms?.binder.steps === 6);
    const latest = forms?.latest ?? null;
    reader.person.visible = !!forms && (arriving?.kind === "policy" || (!arriving && latest?.kind === "policy") || forms.windows.resource.trouble);
    const readerMaterial = readerLamp.material as THREE.MeshStandardMaterial;
    readerMaterial.emissive.set(forms?.windows.resource.trouble || (latest?.kind === "policy" && latest.harm && !arriving) ? "#ff3b24" : "#5fe08a");
    readerMaterial.emissiveIntensity = reader.person.visible ? 1.6 : 0;

    if (latest && latest.id !== eventId) {
      eventId = latest.id;
      const now = performance.now();
      if (!latest.window && !latest.review) {
        const x = deskX[latest.desk];
        path = [new THREE.Vector3(x, 1.05, deskZ - .05), new THREE.Vector3(x, rail.y - .12, rail.z), new THREE.Vector3(rail.endX, rail.y - .12, rail.z),
          new THREE.Vector3(rail.endX, rail.y - .12, rail.endZ), landing.clone()];
        leg = 0; along = 0; restUntil = 0;
        speed = Math.max(3, path.slice(1).reduce((sum, point, index) => sum + point.distanceTo(path[index]), 0) / 1.4);
        envelope.position.copy(path[0]);
        envelope.visible = true;
        // A clipped-on log is a fat bundle; a stamped entry is a thin card.
        envelope.scale.set(1, 1, latest.route === "inline" ? 4 : 1);
        envelopeMaterial.color.set(latest.route === "verified" ? "#f4f1e6" : latest.route === "incomplete" ? "#f2c14e" : latest.route === "no-records" ? "#c9c9c0" : "#e7d7c9");
        envelopeMaterial.emissive.set(latest.harm ? "#ff3b24" : "#ffffff");
        envelopeMaterial.emissiveIntensity = latest.harm ? .7 : .15;
      } else {
        const target = latest.review ? "binder" : latest.window;
        if (target) { flashes[target] = now + 1800; harmful[target] = latest.harm; }
      }
    }
    if (!latest) { envelope.visible = false; eventId = -1; }
    staff.set(forms);
  }

  // ---- Reese and Ben at work ----
  const staff = labStaff(residents ?? []);
  apply(null);

  // The camera: on the spec page's place, on what is arriving, or on where the answer landed while it's read.
  const focusPoint = new THREE.Vector3();
  const at = (point: readonly [number, number, number]) => focusPoint.set(point[0], 1, point[2]);
  return {
    focus: () => {
      if (!state) return null;
      if (state.view) return at(viewPoint[state.view]);
      const arriving = state.arriving;
      if (arriving) {
        if (["finding", "uncited", "empty", "unfinished", "failed"].includes(arriving.kind)) return focusPoint.set(deskX[arriving.desk] + .6, 1, deskZ + .5);
        if (arriving.kind === "procedure" || arriving.kind === "update" || arriving.kind === "standing") return at(formsPoint("binder"));
        return at(formsPoint(arriving.kind === "policy" ? "reader" : "cabinet"));
      }
      const latest = state.latest;
      if (state.reviewing && latest) {
        if (latest.review) return at(formsPoint("binder"));
        if (latest.window) return at(formsPoint(latest.window));
        // A gap sends Reese back to that helper's desk to re-run it: frame the desk and the board together.
        if (latest.route === "incomplete") return focusPoint.set((deskX[latest.desk] + .3 + 4.1) / 2, 1, -1.45);
        // On the draft board, close enough to read the line the answer just wrote.
        return focusPoint.set(boardAt.x - .3, 1.2, boardAt.z + .4);
      }
      return null;
    },
    // Close in on the draft board while a report's result is read (its newest line is the consequence); otherwise wide.
    get zoom() { return state?.reviewing && state.latest && !state.latest.review && !state.latest.window ? state.latest.route === "incomplete" ? 1.9 : 2.3 : 1.6; },
    drivesResidents: (residents?.length ?? 0) > 0,
    set: (reaction: RoomReaction | null) => apply((reaction?.forms as FormsScene | undefined) ?? null),
    update(time: number) {
      const delta = Math.min(.1, last ? time - last : 0);
      last = time;
      const now = performance.now();
      staff.update(time);
      if (envelope.visible && path.length) {
        if (leg < path.length - 1) {
          const from = path[leg], to = path[leg + 1];
          along += delta * speed / Math.max(.01, from.distanceTo(to));
          if (along >= 1) { leg += 1; along = 0; if (leg >= path.length - 1) restUntil = now + 1600; }
          envelope.position.lerpVectors(from, to, Math.min(1, along));
        } else if (!restUntil) restUntil = now + 1600;
        else if (now > restUntil) envelope.visible = false;
      }
      const arrivingDesk = state?.arriving ? deskLamps[state.arriving.desk] : null;
      pages.forEach((page, index) => { if (page.position.y > 1.2) page.rotation.x = -.18 + Math.sin(time * 5 + index) * .05; else page.rotation.x = -.18; });
      if (arrivingDesk && pages.some((page) => page.position.y > 1.2)) (arrivingDesk.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 + Math.sin(time * 6) * .5;
      for (const id of ["resource", "tool", "prompt"] as const) {
        const material = windowLamps[id].material as THREE.MeshStandardMaterial;
        const flashing = now < flashes[id];
        const trouble = !!state?.windows[id].trouble;
        material.emissive.set(flashing ? (harmful[id] ? "#ff3b24" : "#5fe08a") : trouble ? "#ff3b24" : "#5fe08a");
        material.emissiveIntensity = flashing ? 2 + Math.sin(time * 14) : trouble ? 1.4 : state?.windows[id].lit ? .8 : 0;
      }
      const binderMaterial = binderLamp.material as THREE.MeshStandardMaterial;
      const binderFlash = now < flashes.binder;
      const binderTrouble = state?.binder.run === "stale" || state?.binder.run === "none";
      // Filed but not yet run: a plain reading lamp. Green (loaded) or red (not loaded, stale) only once a run reaches it.
      binderMaterial.emissive.set((binderFlash ? harmful.binder : binderTrouble) ? "#ff3b24" : binderFlash || state?.binder.run === "current" ? "#5fe08a" : "#f3e7c4");
      binderMaterial.emissiveIntensity = binderFlash ? 2 + Math.sin(time * 14) : binderTrouble ? 1.4 : state?.binder.filed ? .8 : 0;
      if (spill.visible) fillMaterial.emissiveIntensity = .5 + Math.sin(time * 6) * .3;
    },
  };
}

/** Where the camera looks while a spec page is open: the place the page sets. The cabinet's three listing pages look at
 *  the whole cabinet (one window would name the answer); the search form is on the service window. */
const viewPoint: Record<PageId, readonly [number, number, number]> = {
  packet: formsPoint("landing"), coverage: formsPoint("draft"), policy: formsPoint("cabinet"), search: formsPoint("cabinet"), form: formsPoint("tool"),
  notice: formsPoint("cabinet"), description: formsPoint("binder"), body: formsPoint("binder"), invocation: formsPoint("binder"),
};

// ---- Reese (resident 0) and Ben (resident 1) ---------------------------------------------------------------------------

const v = (x: number, z: number) => new THREE.Vector2(x, z);
type Place = { at: THREE.Vector2; face: THREE.Vector2; via?: readonly THREE.Vector2[] };
type Beat = Place & { doing: Activity | "pickup"; seconds: number };
const places = {
  // Reese: behind the editor's desk (clear of it: it ends at z −.475), the landing, the board, the gauge, the lectern.
  desk: { at: v(3.3, -.95), face: v(3.3, -.2) },
  landing: { at: v(2.75, -.85), face: v(2.55, -.2) },
  board: { at: v(4.1, -1.05), face: v(4.1, -1.6) },
  gauge: { at: v(2.35, -1.25), face: v(gaugeAt.x, gaugeAt.z) },
  lectern: { at: v(lectern.x, -.5), face: v(lectern.x, lectern.z), via: [v(5.55, -.95)] },
  // Ben: in front of the cabinet (its face is at z 1.825), beside the reader's spot.
  cabinet: { at: v(-.6, 2.45), face: v(-.6, face) },
  byReader: { at: v(-.55, 2.6), face: v(readerAt.x, readerAt.z) },
} satisfies Record<string, Place>;
/** A helper's desk, reached along z −1.5 between the rail's posts and the gauge (the rail's rods hang at each desk's x). */
const helperDesk = (desk: number): Place => ({ at: v(deskX[desk] + .3, -1.55), face: v(deskX[desk] + .3, deskZ), via: [v(2.35, -1.45)] });
const windowPlace = (id: WindowId): Place => ({ at: v(windowX[id] + (id === "resource" ? .32 : .3), 2.3), face: v(windowX[id], face) });
const reportKinds = new Set(["finding", "uncited", "empty", "unfinished", "failed"]);

/** What the one who looks after it does about a decided piece: a few beats, then back to their round. */
function beatsFor(latest: NonNullable<FormsScene["latest"]>): { who: 0 | 1; beats: Beat[] } {
  if (latest.review) return { who: 0, beats: [{ ...places.lectern, doing: latest.harm ? "talk" : "browse", seconds: 3.5 }] };
  if (latest.window) {
    const at: Beat = { ...windowPlace(latest.window), doing: "work", seconds: 2.8 };
    return { who: 1, beats: latest.harm ? [at, { ...places.byReader, doing: "talk", seconds: 2.6 }] : [at] };
  }
  const pickup: Beat = { ...places.landing, doing: "pickup", seconds: 2.4 };
  const board: Beat = { ...places.board, doing: "work", seconds: 2.6 };
  if (latest.route === "inline") return { who: 0, beats: [pickup, { ...places.gauge, doing: "talk", seconds: 2.4 }, board] };
  if (latest.route === "incomplete") return { who: 0, beats: [pickup, board, { ...helperDesk(latest.desk), doing: "type", seconds: 3 }] };
  return { who: 0, beats: [pickup, { ...board, doing: latest.harm ? "talk" : "work" }] };
}

/** Where one of them waits while something arrives or a spec page is open (never at the place that would name the answer). */
function holdFor(state: FormsScene | null): { who: 0 | 1; beat: Beat } | null {
  if (!state) return null;
  if (state.view) switch (state.view) {
    case "packet": return { who: 0, beat: { ...places.landing, doing: "work", seconds: 99 } };
    case "coverage": return { who: 0, beat: { ...places.board, doing: "work", seconds: 99 } };
    case "form": return { who: 1, beat: { ...windowPlace("tool"), doing: "work", seconds: 99 } };
    case "policy": case "search": case "notice": return { who: 1, beat: { ...places.cabinet, doing: "browse", seconds: 99 } };
    default: return { who: 0, beat: { ...places.lectern, doing: "browse", seconds: 99 } };
  }
  const arriving = state.arriving;
  if (!arriving) return null;
  // Reese turns to the helper whose page is up.
  if (reportKinds.has(arriving.kind)) return { who: 0, beat: { at: v(2.6, -1.35), face: v(deskX[arriving.desk], deskZ), doing: "stand", seconds: 99 } };
  if (arriving.kind === "procedure" || arriving.kind === "update" || arriving.kind === "standing") return { who: 0, beat: { ...places.lectern, doing: "browse", seconds: 99 } };
  return { who: 1, beat: { ...(arriving.kind === "policy" ? places.byReader : places.cabinet), doing: arriving.kind === "policy" ? "talk" : "stand", seconds: 99 } };
}

function labStaff(residents: readonly RoomResident[]) {
  const [reese, ben] = residents;
  const reeseRound: Stop[] = [
    { ...places.desk, activity: "work", seconds: [8, 12] },
    { ...places.board, activity: "browse", seconds: [5, 8] },
    { ...places.desk, activity: "type", seconds: [6, 9] },
    { ...places.lectern, activity: "browse", seconds: [5, 7] },
  ];
  const benRound: Stop[] = [
    { ...places.cabinet, activity: "work", seconds: [7, 10] },
    { ...windowPlace("tool"), activity: "browse", seconds: [5, 8] },
    { ...windowPlace("prompt"), activity: "work", seconds: [4, 6] },
    { ...windowPlace("resource"), activity: "browse", seconds: [4, 6] },
  ];
  const routines = [reese ? new Routine(reese, reeseRound, 0, 17) : null, ben ? new Routine(ben, benRound, 0, 29) : null];
  let clock = 0, last = 0;
  let state: FormsScene | null = null;
  let seen = -1;
  let play: { who: 0 | 1; beats: Beat[]; index: number; until: number | null } | null = null;

  const stopOf = (beat: Beat): Stop => ({ at: beat.at, face: beat.face, via: beat.via, activity: beat.doing === "pickup" ? "stand" : beat.doing, seconds: [beat.seconds, beat.seconds] });
  function set(next: FormsScene | null) {
    state = next;
    const latest = next?.latest ?? null;
    if (!latest) { seen = -1; return; }
    if (latest.id === seen) return;
    seen = latest.id;
    // By hand every answer is acted out; on a run only the pieces that went wrong (a right one every second would have
    // them running back and forth).
    if (!next!.reviewing && !latest.harm) return;
    const reaction = beatsFor(latest);
    if (play && play.who !== reaction.who) routines[play.who]?.release(clock);
    play = { ...reaction, index: 0, until: null };
  }
  function update(time: number) {
    const delta = Math.min(.1, last ? time - last : 0);
    last = time;
    clock += delta;
    const hold = holdFor(state);
    // Something new arriving, or a page opened, ends a reaction still under way.
    if (hold && play) { routines[play.who]?.release(clock); play = null; }
    routines.forEach((routine, index) => {
      if (!routine) return;
      const mine = play && play.who === index ? play : null;
      if (mine) {
        const beat = mine.beats[mine.index];
        routine.send(stopOf(beat));
        if (routine.settled && mine.until === null) mine.until = clock + beat.seconds;
        if (mine.until !== null && clock > mine.until) {
          mine.index += 1;
          mine.until = null;
          if (mine.index >= mine.beats.length) { play = null; routine.release(clock); }
        }
        const doing = beat.doing === "pickup" ? (actor: RoomResident) => { actor.walk(0, 0); actor.act("PickUp_Table"); } : undefined;
        routine.update(delta, time, clock, routine.settled ? doing : undefined);
        return;
      }
      if (hold && hold.who === index) { routine.send(stopOf(hold.beat)); routine.update(delta, time, clock); return; }
      routine.release(clock);
      routine.update(delta, time, clock);
    });
  }
  return { set, update };
}
