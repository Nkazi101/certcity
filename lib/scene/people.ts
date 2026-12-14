import * as THREE from "three";
import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { Region } from "./cloth-regions";
import { prepareBody } from "./prepare-body";
import { modelLoader } from "./gltf";

/**
 * Dressed city people: smooth rigged humans (Quaternius Universal Base Characters, CC0) reshaped from the pack's
 * "superhero" build into ordinary, sturdy or slight adults, clothed by painting regions of the body in the shader, and
 * animated with the Universal Animation Library (CC0), which shares their skeleton. Models: public/models/people/.
 *
 * makePerson registers every block figure here. Once the models arrive each figure gets a dressed body that plays the
 * clip for its walk / sit / work calls, plus whatever the scene does on top (turned heads, raised arms, leaning in),
 * read from the block figure's joints. Props the figure holds follow the dressed hands; worn block parts are hidden.
 */
export type HairStyle = "Hair_Buzzed" | "Hair_SimpleParted" | "Hair_BuzzedFemale" | "Hair_Long" | "Hair_Buns" | "none";
export type Build = "ordinary" | "sturdy" | "slight";
export type Look = {
  body: "man" | "woman";
  build?: Build;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  beard?: boolean;
  top: string;
  /** Sleeve colour; defaults to a shade of the top. "none" bares the forearms. */
  sleeves?: string;
  /** A shirt showing at the open front of the top (a jacket over a shirt). */
  under?: string;
  trousers: string;
  /** Shorts bare the calves. */
  shorts?: boolean;
  shoes: string;
  belt?: string;
  apron?: string;
  cap?: string;
  glasses?: string;
  backpack?: string;
  bag?: string;
  /** Walk with a brisk, upright gait instead of the relaxed one. */
  brisk?: boolean;
  /** Something in hand when not busy: a phone they glance at, a coffee, or a shopping bag. */
  carry?: "phone" | "coffee" | "bag";
  /** Waves at people they pass. */
  friendly?: boolean;
};

const path = "/models/people/";
// Average colours of the pack's light skin and grey hair textures, so a tint can be applied as a ratio.
const skinReference = new THREE.Color("#a77451");
const hairReference = new THREE.Color("#8a8881");
const ratio = (colour: string, reference: THREE.Color) =>
  new THREE.Color(colour).multiply(new THREE.Color(1 / reference.r, 1 / reference.g, 1 / reference.b));
/** Heads a touch larger than life, so faces read at city distance and the people sit with the toy-like buildings. */
const headScale = 1.16;

function outfit(look: Look) {
  const skin = new THREE.Vector4(0, 0, 0, 0);
  const tone = new THREE.Color(look.skin);
  const cloth = (colour: string | undefined, fallback?: THREE.Vector4) => {
    if (colour === "none") return skin;
    if (!colour) return fallback ?? skin;
    const c = new THREE.Color(colour);
    // Fabric close to the wearer's skin tone reads as bare skin; push it lighter or darker until it clearly differs.
    const near = Math.hypot(c.r - tone.r, c.g - tone.g, c.b - tone.b);
    if (near < .16) {
      const light = tone.r * .3 + tone.g * .59 + tone.b * .11 > .25;
      c.lerp(new THREE.Color(light ? "#22262b" : "#ece4d4"), .55);
    }
    return new THREE.Vector4(c.r, c.g, c.b, 1);
  };
  const top = cloth(look.top);
  const trousers = cloth(look.trousers);
  const colours: THREE.Vector4[] = [];
  colours[Region.Skin] = skin;
  colours[Region.Top] = top;
  colours[Region.Sleeves] = look.sleeves ? cloth(look.sleeves) : new THREE.Vector4(top.x * .86, top.y * .86, top.z * .86, 1);
  colours[Region.Thighs] = trousers;
  colours[Region.Shoes] = cloth(look.shoes);
  colours[Region.Belt] = cloth(look.belt ?? "#2b2420");
  colours[Region.Calves] = look.shorts ? skin : trousers;
  colours[Region.Under] = cloth(look.under);
  colours[Region.Apron] = cloth(look.apron);
  return colours;
}

function dressedMaterial(source: THREE.MeshStandardMaterial, look: Look, inflate: number) {
  const material = source.clone();
  const colours = outfit(look);
  const skinTint = ratio(look.skin, skinReference);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.skinTint = { value: skinTint };
    shader.uniforms.clothInflate = { value: inflate };
    shader.uniforms.clothColours = { value: colours };
    // The fabric colour is chosen per vertex, so region edges blend over one triangle instead of stair-stepping.
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
attribute float cloth;
attribute float clothOver;
attribute float clothEdge;
varying vec4 vFabric;
uniform float clothInflate;
uniform vec4 clothColours[${Region.Count}];`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
vFabric = clothColours[int(cloth + .5)];
vec4 fabricOver = clothColours[int(clothOver + .5)];
if (clothOver > .5 && fabricOver.a > .5) vFabric = fabricOver;
vFabric.rgb *= 1.0 - clothEdge * .42;
float region = floor(cloth + .5);
float loft = region == ${Region.Shoes}.0 ? 2.2 : region == ${Region.Top}.0 || region == ${Region.Belt}.0 ? 1.6 : 1.0;
transformed += objectNormal * vFabric.a * clothInflate * loft;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec4 vFabric;
uniform vec3 skinTint;`)
      .replace("#include <map_fragment>", `#include <map_fragment>
float covered = smoothstep(.35, .65, vFabric.a);
vec3 fabric = vFabric.rgb / max(vFabric.a, .001);
// A fine knit speckle so cloth reads as cloth, not painted skin; it averages out to the plain colour at a distance.
vec2 knit = floor(vNormalMapUv * 384.0);
fabric *= .93 + .1 * fract(sin(dot(knit, vec2(12.9898, 78.233))) * 43758.5453);
diffuseColor.rgb = mix(diffuseColor.rgb * skinTint, fabric, covered);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .96, covered);")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, covered * .82));");
  };
  material.customProgramCacheKey = () => "dressed-person-4";
  return material;
}

type Kind = { scene: THREE.Object3D; inflate: number; height: number };
type Assets = {
  models: { man: GLTF; woman: GLTF };
  baked?: ArrayBuffer;
  levels: Map<THREE.BufferGeometry, THREE.BufferGeometry[]>;
  pristine: Map<string, THREE.BufferGeometry>;
  kinds: Map<string, Kind>;
  hair: Map<string, THREE.SkinnedMesh>;
  clips: Map<string, THREE.AnimationClip>;
  seat: number;
};
let assets: Promise<Assets> | undefined;

// The six builds share the source rig, UVs and skin weights. Only the deformed attributes
// travel in this sidecar. Version and vertex counts guard against obsolete cached artifacts.
function readBody(data: ArrayBuffer | undefined, mesh: THREE.SkinnedMesh, build: Build, body: "man" | "woman") {
  if (!data || data.byteLength < 16) return;
  const header = new Uint32Array(data, 0, 4);
  const count = mesh.geometry.attributes.position.count;
  if (header[0] !== 0x43435402 || header[body === "man" ? 1 : 2] !== count || data.byteLength !== header[3]) return;
  const size = (vertices: number) => 8 + Math.ceil(vertices * 18 / 4) * 4;
  const start = 16 + (body === "woman" ? 3 * size(header[1]) : 0)
    + ["ordinary", "sturdy", "slight"].indexOf(build) * size(count);
  if (start + size(count) > data.byteLength) return;
  const [inflate, height] = new Float32Array(data, start, 2);
  const geometry = mesh.geometry;
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(data, start + 8, count * 3), 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(data, start + 8 + count * 12, count * 3), 3, true));
  for (const [i, name] of ["cloth", "clothOver", "clothEdge"].entries()) {
    geometry.setAttribute(name, new THREE.BufferAttribute(new Uint8Array(data, start + 8 + count * (15 + i), count), 1));
  }
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return { inflate, height };
}

// Keep one skeleton and one set of vertex attributes per build. The distant meshes are
// subsets of the same production assets and use exactly the same animations and wardrobe.
function registerLevels(loaded: Assets) {
  const data = loaded.baked;
  if (!data || data.byteLength < 16) return;
  const header = new Uint32Array(data, 0, 4);
  if (header[0] !== 0x43435402 || data.byteLength !== header[3]) return;
  const size = (n: number) => 8 + Math.ceil(n * 18 / 4) * 4;
  let offset = 16 + 3 * (size(header[1]) + size(header[2]));
  const view = new DataView(data);
  const sources = [...loaded.pristine.values(), ...Array.from(loaded.hair.values(), mesh => mesh.geometry)];
  for (const source of sources) {
    const levels: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 2; i++) {
      if (offset + 8 > data.byteLength) return;
      // A mesh with an odd number of triangles ends on a 16-bit boundary.
      const vertices = view.getUint32(offset, true), count = view.getUint32(offset + 4, true);
      offset += 8;
      if (vertices !== source.attributes.position.count || offset + count * 2 > data.byteLength) return;
      const geometry = new THREE.BufferGeometry();
      geometry.attributes = source.attributes;
      geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(data, offset, count), 1));
      offset += count * 2;
      levels.push(geometry);
    }
    loaded.levels.set(source, levels);
  }
}

/** One prepared body per sex and build, made on first use; every person of that kind clones it and shares geometry. */
function kindOf(loaded: Assets, body: "man" | "woman", build: Build): Kind {
  const key = `${body}/${build}`;
  const known = loaded.kinds.get(key);
  if (known) return known;
  const scene = cloneSkeleton(loaded.models[body].scene);
  scene.updateMatrixWorld(true);
  let prepared = { inflate: 0, height: 1.8 };
  scene.traverse((object) => {
    if (!(object instanceof THREE.SkinnedMesh)) return;
    object.skeleton.update();
    if (/Superhero/i.test((object.material as THREE.Material).name)) {
      const source = loaded.pristine.get(body)!;
      object.geometry = source.clone();
      prepared = readBody(loaded.baked, object, build, body) ?? prepareBody(object, build, body);
      const levels = loaded.levels.get(source);
      if (levels) loaded.levels.set(object.geometry, levels.map(level => {
        const geometry = new THREE.BufferGeometry();
        geometry.attributes = object.geometry.attributes;
        geometry.setIndex(level.index);
        return geometry;
      }));
    }
  });
  const kind = { scene, ...prepared };
  loaded.kinds.set(key, kind);
  return kind;
}

function loadAssets() {
  const loader = modelLoader();
  assets ??= Promise.all([
    Promise.all(["man", "woman", "hair", "motion"].map((name) => loader.loadAsync(`${path}${name}.glb`))),
    fetch("/models/city-view/bodies.bin").then(response => response.ok ? response.arrayBuffer() : undefined).catch(() => undefined),
  ]).then(([[man, woman, hair, motion], baked]) => {
      const pristine = new Map<string, THREE.BufferGeometry>();
      for (const [name, model] of [["man", man], ["woman", woman]] as const) {
        model.scene.traverse((object) => {
          if (object instanceof THREE.SkinnedMesh && /Superhero/i.test((object.material as THREE.Material).name)) pristine.set(name, object.geometry);
        });
      }
      const hairs = new Map<string, THREE.SkinnedMesh>();
      hair.scene.updateMatrixWorld(true);
      hair.scene.traverse((object) => { if (object instanceof THREE.SkinnedMesh) hairs.set(object.name, object); });
      const clips = new Map(motion.animations.map((clip) => [clip.name, clip]));
      const loaded: Assets = { baked, levels: new Map(), models: { man, woman }, pristine, kinds: new Map(), hair: hairs, clips, seat: .46 };
      // Corrupt optional LOD data must never displace the production GLBs.
      try { registerLevels(loaded); } catch { loaded.levels.clear(); }
      const ordinary = kindOf(loaded, "man", "ordinary");
      // How high the hips sit in the seated clip, so seated people land on their seat.
      const sitting = clips.get("Sitting_Idle_Loop");
      if (sitting) {
        const probe = cloneSkeleton(ordinary.scene);
        const mixer = new THREE.AnimationMixer(probe);
        mixer.clipAction(sitting).play();
        mixer.update(0);
        probe.updateMatrixWorld(true);
        const pelvis = probe.getObjectByName("pelvis");
        if (pelvis) loaded.seat = pelvis.getWorldPosition(new THREE.Vector3()).y / ordinary.height;
        mixer.uncacheRoot(probe);
      }
      return loaded;
    });
  return assets;
}

const shared = {
  crown: new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  brim: new THREE.CylinderGeometry(1, 1, 1, 16, 1, false, -Math.PI / 2, Math.PI),
  lens: new THREE.TorusGeometry(1, .16, 6, 16),
  box: new THREE.BoxGeometry(1, 1, 1),
};

/** Fix an accessory to a bone, placed from a model-space (rest pose, metres) position. */
function fasten(bone: THREE.Bone, object: THREE.Object3D, at: THREE.Vector3) {
  bone.add(object);
  object.position.copy(bone.worldToLocal(at.clone()));
  object.quaternion.copy(bone.getWorldQuaternion(scratch.world).invert());
}

/** The block figure's joints, and the rotations its own walk / sit / work calls last set on them. */
export type Rig = {
  head: THREE.Object3D;
  chest: THREE.Object3D;
  arms: THREE.Object3D[];
  forearms: THREE.Object3D[];
  settled: Map<THREE.Object3D, THREE.Euler>;
};

/** `cycle` plays the clip by fraction (1 = one full loop); without it the clip runs on the clock. */
export type Pose = { clip: string; cycle?: number; seat?: number; busy?: boolean };
type Held = { object: THREE.Object3D; base: THREE.Vector3; applied: THREE.Vector3 };
type Dressed = {
  root: THREE.Group;
  level: number;
  parts: { mesh: THREE.SkinnedMesh; levels: THREE.BufferGeometry[] }[];
  details: THREE.Object3D[];
  mixer: THREE.AnimationMixer;
  action?: THREE.AnimationAction;
  clip?: string;
  materials: THREE.Material[];
  head?: THREE.Bone;
  /** Dressed bones that follow the block figure's joints: [joint, bone]. */
  follow: [THREE.Object3D, THREE.Bone][];
  hands: THREE.Bone[];
  /** The person's own right and left arm (the body faces +z, so its right side is -x). */
  right?: Limb;
  left?: Limb;
  phone?: THREE.Object3D;
  coffee?: THREE.Object3D;
  bag?: THREE.Object3D;
};
type Limb = { upper: THREE.Bone; lower: THREE.Bone; hand: THREE.Bone; side: number };
type Entry = {
  spot: THREE.Vector3;
  anchor: THREE.Group;
  stand: THREE.Object3D[];
  rig: Rig;
  look: Look;
  build: number;
  phase: number;
  pose: Pose;
  held: Held[];
  worn: THREE.Object3D[];
  dressed?: Dressed;
  ready: (() => void)[];
  gone: boolean;
  /** Social state, updated each tick: who is nearest, where the head is turned, when a wave runs. */
  social: { near?: Entry; distance: number; before: number; yaw: number; pitch: number; waveAt: number; waveAgain: number;
    /** The scene moved this person's arms last frame (a game move, a wave of its own): leave the hands to it. */
    scripted: boolean };
};

/** In city units (a block figure stands about 1.4 tall): how close someone must be to be looked at, talked to, waved at. */
const glanceRange = 3.4, chatRange = 1.85, waveRange = 1.8;

const propMaterials = {
  phone: new THREE.MeshStandardMaterial({ color: "#1d2024", roughness: .35 }),
  screen: new THREE.MeshStandardMaterial({ color: "#9fd3e6", emissive: "#5aa8c4", emissiveIntensity: .6, roughness: .3 }),
  cup: new THREE.MeshStandardMaterial({ color: "#f3ead8", roughness: .7 }),
  sleeve: new THREE.MeshStandardMaterial({ color: "#a8743f", roughness: .9 }),
  lid: new THREE.MeshStandardMaterial({ color: "#3a2d26", roughness: .6 }),
  bag: new THREE.MeshStandardMaterial({ color: "#c9a26a", roughness: .95 }),
};
const cylinder = new THREE.CylinderGeometry(1, .82, 1, 12);
/** Hand props in the body's own metres. */
const props = {
  phone() {
    const phone = new THREE.Group();
    const body = new THREE.Mesh(shared.box, propMaterials.phone);
    body.scale.set(.075, .15, .012);
    const screen = new THREE.Mesh(shared.box, propMaterials.screen);
    screen.scale.set(.064, .13, .002);
    screen.position.z = .007;
    phone.add(body, screen);
    return phone;
  },
  coffee() {
    const cup = new THREE.Group();
    const paper = new THREE.Mesh(cylinder, propMaterials.cup);
    paper.scale.set(.04, .12, .04);
    const band = new THREE.Mesh(cylinder, propMaterials.sleeve);
    band.scale.set(.043, .045, .043);
    const lid = new THREE.Mesh(cylinder, propMaterials.lid);
    lid.scale.set(.044, .014, .044);
    lid.position.y = .066;
    cup.add(paper, band, lid);
    return cup;
  },
  bag() {
    const bag = new THREE.Group();
    const sack = new THREE.Mesh(shared.box, propMaterials.bag);
    sack.scale.set(.1, .32, .3);
    sack.position.y = -.16;
    const handle = new THREE.Mesh(shared.box, propMaterials.lid);
    handle.scale.set(.012, .1, .012);
    bag.add(sack, handle);
    return bag;
  },
};

const handOffset = new THREE.Vector3(0, -.205, .017);
const scratch = {
  a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), d: new THREE.Vector3(),
  world: new THREE.Quaternion(), q: new THREE.Quaternion(), body: new THREE.Quaternion(), parent: new THREE.Quaternion(), e: new THREE.Euler(),
};

/** One per ModelKit. Spawns dressed bodies for visible actors and poses them each tick. */
export class People {
  constructor(private readonly city = false) {}
  private readonly entries: Entry[] = [];
  private readonly visiblePeople: Entry[] = [];
  private readonly neighbors = new Map<number, Entry[]>();
  private readonly screen = new THREE.Vector3();
  private loading = false;
  private failed = false;
  get ready() { return !this.loading || !!this.loaded || this.failed; }
  private loaded?: Assets;
  private disposed = false;
  private time = 0;
  /** Called when dressed bodies first appear, so an on-demand renderer draws them. */
  onReady?: () => void;

  add(anchor: THREE.Group, stand: THREE.Object3D[], rig: Rig, look: Look, build: number) {
    const entry: Entry = { spot: new THREE.Vector3(), anchor, stand, rig, look, build, phase: (anchor.id * 1.618) % 7, pose: { clip: "Idle_Loop" },
      held: [], worn: [], ready: [], gone: false,
      social: { distance: Infinity, before: Infinity, yaw: 0, pitch: 0, waveAt: -Infinity, waveAgain: 0, scripted: false } };
    this.entries.push(entry);
    if (!this.failed) {
      for (const object of stand) {
        object.userData.actorFallback = true;
        object.visible = false;
      }
      if (!this.loaded) this.requestBodies();
      else if (!this.city) this.spawn(entry);
    }
    return {
      pose: (pose: Pose) => { entry.pose = pose; },
      /** A prop the person carries: it keeps its place relative to the hands. */
      hold: (object: THREE.Object3D) => {
        entry.held.push({ object, base: object.position.clone(), applied: new THREE.Vector3(NaN, NaN, NaN) });
      },
      /** A block-figure part (badge, apron, hat) that the dressed body replaces with its own. */
      wear: (object: THREE.Object3D) => {
        entry.worn.push(object);
        if (!this.failed) object.visible = false;
      },
      /** Runs once the dressed body has replaced the block figure (immediately if it already has). */
      whenDressed: (run: () => void) => { if (entry.dressed) run(); else entry.ready.push(run); },
    };
  }

  private requestBodies() {
    if (this.loading) return;
    this.loading = true;
    void loadAssets().then((loaded) => {
      if (this.disposed) return;
      this.loaded = loaded;
      if (!this.city) for (const item of this.entries) if (!item.dressed && !item.gone) this.spawn(item);
      this.onReady?.();
    }).catch((error: unknown) => {
      if (this.disposed) return;
      this.failed = true;
      for (const item of this.entries) {
        if (!item.dressed) for (const object of [...item.stand, ...item.worn]) object.visible = true;
      }
      console.warn("[CertCity] Character assets unavailable. Showing fallback figures.", error);
      this.onReady?.();
    });
  }

  private spawn(entry: Entry) {
    const loaded = this.loaded!;
    const { look } = entry;
    const kind = kindOf(loaded, look.body, look.build ?? "ordinary");
    const scene = cloneSkeleton(kind.scene);
    scene.updateMatrixWorld(true);
    const materials: THREE.Material[] = [];
    const parts: Dressed["parts"] = [];
    const details: THREE.Object3D[] = [];
    const hairTint = ratio(look.hair, hairReference);
    let skeleton: THREE.Skeleton | undefined;
    scene.traverse((object) => {
      if (!(object instanceof THREE.SkinnedMesh)) return;
      const source = object.material as THREE.MeshStandardMaterial;
      if (/Superhero/i.test(source.name)) {
        object.material = dressedMaterial(source, look, kind.inflate);
        skeleton = object.skeleton;
      } else if (/Hair/i.test(source.name)) {
        object.material = source.clone();
        (object.material as THREE.MeshStandardMaterial).color.copy(hairTint);
      }
      materials.push(object.material as THREE.Material);
    });
    const bones = new Map(skeleton?.bones.map((bone) => [bone.name, bone]));
    const body = scene.getObjectByProperty("isSkinnedMesh", true);
    const hairMaterial = new THREE.MeshStandardMaterial();
    let hairUsed = false;
    for (const style of [look.hairStyle, look.beard ? "Hair_Beard" : "none"]) {
      const source = loaded.hair.get(style);
      if (!source || !body?.parent) continue;
      if (!hairUsed) {
        hairMaterial.copy(source.material as THREE.MeshStandardMaterial);
        hairMaterial.color.copy(hairTint);
        materials.push(hairMaterial);
        hairUsed = true;
      }
      const strands = new THREE.SkinnedMesh(source.geometry, hairMaterial);
      const rig = new THREE.Skeleton(source.skeleton.bones.map((bone) => bones.get(bone.name)!), source.skeleton.boneInverses);
      strands.bind(rig, source.bindMatrix);
      body.parent.add(strands);
    }
    const woman = look.body === "woman";
    const top = kind.height;
    const paint = (colour: string, roughness = .85) => {
      const material = new THREE.MeshStandardMaterial({ color: colour, roughness });
      materials.push(material);
      return material;
    };
    const head = bones.get("Head");
    const chest = bones.get("spine_03");
    if (head && look.cap) {
      const fabric = paint(look.cap, .9);
      const cap = new THREE.Group();
      const crown = new THREE.Mesh(shared.crown, fabric);
      crown.scale.set(.112, .1, .118);
      const brim = new THREE.Mesh(shared.brim, fabric);
      brim.scale.set(.1, .012, .13);
      brim.position.set(0, 0, .03);
      cap.add(crown, brim);
      fasten(head, cap, new THREE.Vector3(0, top * .955, .005));
    }
    if (head && look.glasses) {
      const frame = paint(look.glasses, .4);
      const glasses = new THREE.Group();
      for (const side of [-1, 1]) {
        const lens = new THREE.Mesh(shared.lens, frame);
        lens.scale.setScalar(.019);
        lens.position.x = side * .031;
        glasses.add(lens);
      }
      const bridge = new THREE.Mesh(shared.box, frame);
      bridge.scale.set(.024, .004, .004);
      glasses.add(bridge);
      details.push(glasses);
      fasten(head, glasses, new THREE.Vector3(0, top * (woman ? .935 : .94), woman ? .098 : .104));
    }
    if (chest && look.backpack) {
      const pack = new THREE.Mesh(shared.box, paint(look.backpack));
      pack.scale.set(.3, .36, .13);
      fasten(chest, pack, new THREE.Vector3(0, top * .7, woman ? -.19 : -.2));
    }
    if (chest && look.bag) {
      const bag = new THREE.Mesh(shared.box, paint(look.bag));
      bag.scale.set(.07, .22, .26);
      const hip = bones.get("pelvis");
      if (hip) fasten(hip, bag, new THREE.Vector3(woman ? .2 : .22, top * .52, -.02));
    }
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.castShadow = false;
      object.receiveShadow = true;
      if (object instanceof THREE.SkinnedMesh) {
        object.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.25);
        const levels = loaded.levels.get(object.geometry);
        if (levels) parts.push({ mesh: object, levels: [...levels, object.geometry] });
        else if (!/Superhero/i.test(object.material.name) && object.material !== hairMaterial) details.push(object);
      }
    });
    // Which dressed arm matches which block arm: both face +z, so match the side they sit on.
    const side = (name: string) => Math.sign(bones.get(name)?.getWorldPosition(scratch.a).x ?? 0);
    const follow: [THREE.Object3D, THREE.Bone][] = [];
    const add = (joint: THREE.Object3D | undefined, name: string) => {
      const bone = bones.get(name);
      if (joint && bone) follow.push([joint, bone]);
    };
    add(entry.rig.chest, "spine_02");
    add(entry.rig.head, "Head");
    for (const [i, arm] of entry.rig.arms.entries()) {
      const suffix = Math.sign(arm.position.x) === side("upperarm_l") ? "l" : "r";
      add(arm, `upperarm_${suffix}`);
      add(entry.rig.forearms[i], `lowerarm_${suffix}`);
    }
    const root = new THREE.Group();
    root.name = "Dressed person";
    // Block figures stand about 1.41 units tall before their size; match that, and keep their build.
    const scale = 1.41 / kind.height;
    root.scale.set(scale * entry.build, scale, scale * entry.build);
    root.add(scene);
    entry.anchor.add(root);
    const mixer = new THREE.AnimationMixer(scene);
    const limb = (suffix: "l" | "r"): Limb | undefined => {
      const [upper, lower, hand] = ["upperarm", "lowerarm", "hand"].map((name) => bones.get(`${name}_${suffix}`));
      return upper && lower && hand ? { upper, lower, hand, side: side(`upperarm_${suffix}`) } : undefined;
    };
    const [armL, armR] = [limb("l"), limb("r")];
    const [right, left] = (armL?.side ?? 1) < 0 ? [armL, armR] : [armR, armL];
    entry.dressed = { root, level: 2, parts, details, mixer, materials, head, follow, hands: ["hand_l", "hand_r"].map((name) => bones.get(name)!).filter(Boolean), right, left };
    // Everyday things in hand, unless the scene already gave this person something to carry.
    if (look.carry && !entry.held.length) {
      const prop = props[look.carry]();
      prop.visible = false;
      root.add(prop);
      entry.dressed[look.carry] = prop;
    }
    for (const object of entry.stand) object.visible = false;
    for (const object of entry.worn) object.visible = false;
    this.apply(entry, 0);
    entry.ready.splice(0).forEach((run) => run());
  }

  private apply(entry: Entry, time: number) {
    const dressed = entry.dressed!;
    const { clip: name, cycle, seat, busy } = entry.pose;
    const clips = this.loaded!.clips;
    // Standing or sitting near someone (and not working) becomes a conversation.
    const chatting = !busy && cycle === undefined && entry.social.distance < chatRange && !entry.held.length && !entry.social.scripted;
    const wanted = name === "Walk_Loop" && entry.look.brisk ? "Walk_Formal_Loop"
      : chatting && name === "Idle_Loop" ? "Idle_Talking_Loop"
      : chatting && name === "Sitting_Idle_Loop" ? "Sitting_Talking_Loop" : name;
    const clip = clips.get(wanted) ?? clips.get(name) ?? clips.get("Idle_Loop");
    if (!clip) return;
    if (dressed.clip !== clip.name) {
      dressed.action?.stop();
      dressed.action = dressed.mixer.clipAction(clip);
      dressed.action.play();
      dressed.clip = clip.name;
    }
    const length = clip.duration || 1;
    const t = cycle === undefined ? time + entry.phase : cycle * length;
    dressed.action!.time = ((t % length) + length) % length;
    dressed.mixer.update(0);
    dressed.head?.scale.setScalar(headScale);
    // Seated poses: lift or lower the body so the hips meet the seat the scene asked for.
    dressed.root.position.y = seat === undefined ? 0 : seat - this.loaded!.seat * 1.41;
    entry.anchor.updateWorldMatrix(true, true);
    const scripted = this.gesture(entry);
    entry.social.scripted = scripted.arms;
    this.live(entry, time, chatting, scripted.head);
    this.carry(entry);
  }

  /** Apply a rotation given in the person's own frame to a bone, about the bone's pivot. */
  private nudge(entry: Entry, bone: THREE.Bone | undefined, x: number, y: number, z: number) {
    if (!bone || Math.abs(x) + Math.abs(y) + Math.abs(z) < .002) return;
    entry.anchor.getWorldQuaternion(scratch.body);
    scratch.q.setFromEuler(scratch.e.set(x, y, z)).premultiply(scratch.body).multiply(scratch.parent.copy(scratch.body).invert());
    const world = bone.getWorldQuaternion(scratch.world).premultiply(scratch.q);
    bone.parent!.getWorldQuaternion(scratch.parent);
    bone.quaternion.copy(scratch.parent.invert().multiply(world));
    bone.updateMatrixWorld(true);
  }

  /** The small social life on top of each clip: glances, phones and coffees, waves. */
  private live(entry: Entry, time: number, chatting: boolean, gestured: boolean) {
    const dressed = entry.dressed!;
    const { social, look, pose } = entry;
    const walking = pose.clip === "Walk_Loop";
    const seated = pose.seat !== undefined;
    const free = !pose.busy && !entry.held.length && !social.scripted;
    const dt = Math.min(.1, Math.max(0, time - this.time));
    // Phones come out when standing alone, and now and then mid-walk; a nearby person pulls the eyes up.
    const phoneOut = dressed.level > 0 && Boolean(dressed.phone) && free && !chatting && social.distance > 1.3 &&
      (!walking || Math.sin(time * .23 + entry.phase * 3) > .2);
    // Head: towards the nearest person in front of them, down at a phone, or a slow look around.
    let yaw = .32 * Math.sin(time * .29 + entry.phase * 2.1), pitch = .05 * Math.sin(time * .41 + entry.phase);
    if (phoneOut) {
      yaw = 0;
      pitch = .5;
    } else if (social.near && social.distance < glanceRange) {
      const other = social.near.anchor.getWorldPosition(scratch.c);
      const local = entry.anchor.worldToLocal(other);
      const angle = Math.atan2(local.x, local.z);
      if (Math.abs(angle) < 1.7) yaw = THREE.MathUtils.clamp(angle, -1.05, 1.05);
    }
    if (pose.busy) yaw *= .35;
    const ease = Math.min(1, dt * 3.2);
    social.yaw += (yaw - social.yaw) * ease;
    social.pitch += (pitch - social.pitch) * ease;
    if (!gestured) {
      this.nudge(entry, dressed.head, social.pitch * .6, social.yaw * .7, 0);
      this.nudge(entry, dressed.head?.parent as THREE.Bone | undefined, social.pitch * .3, social.yaw * .3, 0);
    }
    const { right, left } = dressed;
    // A wave when a friendly walker meets someone: up, two wags, down.
    const wave = (time - social.waveAt) / 1.6;
    if (right && wave >= 0 && wave < 1) {
      const lift = THREE.MathUtils.smoothstep(wave, 0, .22) * (1 - THREE.MathUtils.smoothstep(wave, .78, 1));
      // Raise the arm out to its own side (about the body's forward axis), forearm up and wagging.
      const out = Math.sign(right.side || -1);
      this.nudge(entry, right.upper, -.35 * lift, 0, 2.25 * lift * out);
      this.nudge(entry, right.lower, 0, 0, (.9 - .45 * Math.sin(time * 13)) * lift * out);
    } else if (right && phoneOut) {
      this.nudge(entry, right.upper, -.42, 0, -.12 * Math.sign(right.side || -1));
      this.nudge(entry, right.lower, -1.75, 0, 0);
    }
    if (left && dressed.level > 0 && dressed.coffee && free && !seated) {
      this.nudge(entry, left.upper, -.18, 0, 0);
      this.nudge(entry, left.lower, -1.25, 0, 0);
    }
    if (dressed.phone) dressed.phone.visible = phoneOut;
    if (dressed.coffee) dressed.coffee.visible = dressed.level > 0 && free;
    if (dressed.bag) dressed.bag.visible = dressed.level > 0 && free && !seated;
    this.place(dressed, dressed.phone, right?.hand, 0, .03, .04, -2.2);
    this.place(dressed, dressed.coffee, left?.hand, 0, .06, .02, 0);
    this.place(dressed, dressed.bag, right?.hand, 0, -.2, 0, 0);
  }

  /** Keep a hand prop at the hand, upright in the person's frame (tilted by `tilt` about the side axis). */
  private place(dressed: Dressed, prop: THREE.Object3D | undefined, hand: THREE.Bone | undefined, x: number, y: number, z: number, tilt: number) {
    if (!prop?.visible || !hand) return;
    dressed.root.worldToLocal(hand.getWorldPosition(prop.position));
    prop.position.x += x;
    prop.position.y += y;
    prop.position.z += z;
    prop.rotation.set(tilt, 0, 0);
  }

  /**
   * Layer what the scene did to the block figure's joints (beyond walk / sit / work) onto the dressed bones. Reports
   * whether the scene moved the head or arms, so automatic glances, chat and hand props leave scripted motion alone.
   */
  private gesture(entry: Entry): { head: boolean; arms: boolean } {
    const dressed = entry.dressed!;
    const { settled } = entry.rig;
    let moved = false;
    for (const [joint] of dressed.follow) {
      const rest = settled.get(joint);
      if (rest && (Math.abs(joint.rotation.x - rest.x) + Math.abs(joint.rotation.y - rest.y) + Math.abs(joint.rotation.z - rest.z)) > .002) moved = true;
    }
    if (!moved) return { head: false, arms: false };
    let headMoved = false, armsMoved = false;
    entry.anchor.getWorldQuaternion(scratch.body);
    for (const [joint, bone] of dressed.follow) {
      const rest = settled.get(joint);
      if (!rest) continue;
      // A realistic neck turns a big block head's nod into a slump; heads follow at a little over half strength.
      const gain = bone === dressed.head ? .55 : 1;
      const dx = (joint.rotation.x - rest.x) * gain, dy = (joint.rotation.y - rest.y) * gain, dz = (joint.rotation.z - rest.z) * gain;
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) < .002) continue;
      // The change, expressed in the person's frame, applied to the bone in world space about its own pivot.
      scratch.q.setFromEuler(scratch.e.set(dx, dy, dz)).premultiply(scratch.body).multiply(scratch.parent.copy(scratch.body).invert());
      const world = bone.getWorldQuaternion(scratch.world).premultiply(scratch.q);
      bone.parent!.getWorldQuaternion(scratch.parent);
      bone.quaternion.copy(scratch.parent.invert().multiply(world));
      bone.updateMatrixWorld(true);
      if (bone === dressed.head) headMoved = true;
      else if (/arm_/.test(bone.name)) armsMoved = true;
    }
    return { head: headMoved, arms: armsMoved };
  }

  /** Move held props so they sit in the dressed hands where they sat in the block hands. */
  private carry(entry: Entry) {
    const dressed = entry.dressed!;
    if (!entry.held.length || dressed.hands.length < 2 || entry.rig.forearms.length < 2) return;
    const block = scratch.a.set(0, 0, 0);
    for (const forearm of entry.rig.forearms) block.add(forearm.localToWorld(scratch.d.copy(handOffset)));
    block.multiplyScalar(1 / entry.rig.forearms.length);
    const hands = scratch.b.set(0, 0, 0);
    for (const hand of dressed.hands) hands.add(hand.getWorldPosition(scratch.d));
    hands.multiplyScalar(1 / dressed.hands.length);
    const shift = hands.sub(block);
    for (const held of entry.held) {
      const { object } = held;
      const parent = object.parent;
      if (!parent) continue;
      // The scene may reposition a prop every frame; anything it set since our last move is the new resting place.
      if (!object.position.equals(held.applied)) held.base.copy(object.position);
      const target = parent.localToWorld(scratch.c.copy(held.base)).add(shift);
      object.position.copy(parent.worldToLocal(target));
      held.applied.copy(object.position);
    }
  }

  /** Pose every dressed body for this frame. */
  tick(time: number, camera?: THREE.Camera, pixelsPerUnit = Infinity) {
    const { visiblePeople: live, neighbors, screen } = this;
    live.length = 0;
    for (const bucket of neighbors.values()) bucket.length = 0;
    const cell = (x: number, z: number) => Math.floor(x / glanceRange) * 4096 + Math.floor(z / glanceRange);
    for (const entry of this.entries) {
      if (!entry.anchor.visible || !entry.anchor.parent) continue;
      const spot = entry.anchor.getWorldPosition(entry.spot);
      if (this.city && camera) {
        screen.copy(spot).project(camera);
        if (Math.abs(screen.x) > 1.22 || Math.abs(screen.y) > 1.36 || Math.abs(screen.z) > 1) continue;
        if (this.loaded && !entry.dressed) this.spawn(entry);
      }
      if (!entry.dressed) continue;
      const dressed = entry.dressed;
      const pixels = pixelsPerUnit * 1.41 * entry.anchor.scale.y;
      const level = pixels >= (dressed.level === 2 ? 70 : 81) ? 2
        : pixels >= (dressed.level >= 1 ? 39 : 46) ? 1 : 0;
      if (level !== dressed.level) {
        dressed.level = level;
        for (const { mesh, levels } of dressed.parts) mesh.geometry = levels[level];
        for (const detail of dressed.details) detail.visible = level > 0;
      }
      live.push(entry);
      const key = cell(spot.x, spot.z);
      if (!neighbors.has(key)) neighbors.set(key, []);
      neighbors.get(key)!.push(entry);
    }
    for (const entry of live) {
      const { social, spot } = entry;
      social.before = social.distance;
      social.distance = Infinity;
      social.near = undefined;
      const center = cell(spot.x, spot.z);
      for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) {
        const bucket = neighbors.get(center + x * 4096 + z);
        if (!bucket) continue;
        for (const other of bucket) {
          if (other === entry || Math.abs(spot.y - other.spot.y) >= 1) continue;
          const gap = Math.hypot(spot.x - other.spot.x, spot.z - other.spot.z);
          if (gap < glanceRange && gap < social.distance) {
            social.distance = gap;
            social.near = other;
          }
        }
      }
      // Friendly walkers wave as they come within reach of someone, at most every so often.
      if (entry.look.friendly && entry.pose.clip === "Walk_Loop" && !entry.held.length && !social.scripted && social.distance < waveRange &&
        social.before >= waveRange && time > social.waveAgain) {
        social.waveAt = time;
        social.waveAgain = time + 9;
      }
    }
    for (const entry of live) this.apply(entry, time);
    this.time = time;
  }

  dispose() {
    this.disposed = true;
    for (const entry of this.entries) {
      entry.gone = true;
      if (!entry.dressed) continue;
      entry.dressed.mixer.stopAllAction();
      entry.dressed.mixer.uncacheRoot(entry.dressed.mixer.getRoot());
      entry.dressed.materials.forEach((material) => material.dispose());
      entry.dressed.root.traverse(node => {
        if (node instanceof THREE.SkinnedMesh) node.skeleton.dispose();
      });
      entry.dressed.root.removeFromParent();
    }
    this.entries.length = 0;
  }
}
