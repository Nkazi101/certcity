import * as THREE from "three";
import type { Build } from "./people";
import { Region } from "./cloth-regions";

const region = (name: string) => {
  if (/^(Head|neck_01)$/.test(name) || /^(hand|index|middle|pinky|ring|thumb)_/.test(name)) return Region.Skin;
  if (/^(foot|ball)/.test(name)) return Region.Shoes;
  if (/^thigh/.test(name)) return Region.Thighs;
  if (/^calf/.test(name)) return Region.Calves;
  if (/^lowerarm/.test(name)) return Region.Sleeves;
  if (name === "pelvis") return -1;
  return Region.Top;
};

/**
 * How much to pull flesh toward each bone, as [across, front-to-back]. The free pack only ships "superhero" builds;
 * these turn them into ordinary, sturdy (soft middle, rounder shoulders) and slight adults. Unlisted bones keep shape.
 */
const builds: Record<Build, Record<string, [number, number]>> = {
  ordinary: {
    spine_03: [.83, .86], spine_02: [.86, .88], spine_01: [.93, .94], neck_01: [.9, .9],
    clavicle: [.8, .8], upperarm: [.76, .76], lowerarm: [.8, .8], thigh: [.9, .9], calf: [.9, .9],
  },
  sturdy: {
    spine_03: [.9, .95], spine_02: [1.0, 1.12], spine_01: [1.1, 1.28], pelvis: [1.04, 1.06], neck_01: [1.0, 1.0],
    clavicle: [.86, .9], upperarm: [.86, .86], lowerarm: [.86, .86], thigh: [1.0, 1.0], calf: [.94, .94],
  },
  slight: {
    spine_03: [.76, .8], spine_02: [.79, .82], spine_01: [.86, .88], neck_01: [.84, .84],
    clavicle: [.72, .72], upperarm: [.66, .66], lowerarm: [.72, .72], thigh: [.82, .82], calf: [.84, .84],
  },
};

/**
 * Irons out the sculpted muscle under clothes: Taubin smoothing (shrink, then re-inflate) over the welded surface, so
 * UV seams stay closed and limbs keep their thickness. Bare skin is left untouched.
 */
function smoothFabric(geometry: THREE.BufferGeometry, points: Float32Array, fabric: Float32Array, rounds = 8): Float32Array {
  const count = fabric.length;
  const weld = new Int32Array(count);
  const keys = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    const key = `${Math.round(points[i * 3] * 2000)},${Math.round(points[i * 3 + 1] * 2000)},${Math.round(points[i * 3 + 2] * 2000)}`;
    weld[i] = keys.get(key) ?? (keys.set(key, i), i);
  }
  const neighbours = new Map<number, Set<number>>();
  const link = (a: number, b: number) => {
    if (a === b) return;
    (neighbours.get(a) ?? neighbours.set(a, new Set()).get(a)!).add(b);
  };
  const triangles = geometry.index;
  const corners = triangles ? triangles.count : count;
  for (let t = 0; t < corners; t += 3) {
    const v = [0, 1, 2].map((c) => weld[triangles ? triangles.getX(t + c) : t + c]);
    for (let c = 0; c < 3; c++) {
      link(v[c], v[(c + 1) % 3]);
      link(v[(c + 1) % 3], v[c]);
    }
  }
  const step = new Float32Array(count * 3);
  for (let round = 0; round < rounds * 2; round++) {
    const lambda = round % 2 ? -.53 : .5;
    for (const [i, around] of neighbours) {
      let x = 0, y = 0, z = 0;
      for (const n of around) {
        x += points[n * 3];
        y += points[n * 3 + 1];
        z += points[n * 3 + 2];
      }
      const amount = lambda * fabric[i];
      step[i * 3] = (x / around.size - points[i * 3]) * amount;
      step[i * 3 + 1] = (y / around.size - points[i * 3 + 1]) * amount;
      step[i * 3 + 2] = (z / around.size - points[i * 3 + 2]) * amount;
    }
    for (const i of neighbours.keys()) {
      points[i * 3] += step[i * 3];
      points[i * 3 + 1] += step[i * 3 + 1];
      points[i * 3 + 2] += step[i * 3 + 2];
    }
  }
  for (let i = 0; i < count; i++) {
    const w = weld[i];
    if (w !== i) points.set(points.subarray(w * 3, w * 3 + 3), i * 3);
  }
  // Fresh normals for the new surface, so lighting stops drawing the old muscles.
  const normals = new Float32Array(count * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < corners; t += 3) {
    const v = [0, 1, 2].map((k) => weld[triangles ? triangles.getX(t + k) : t + k]);
    a.fromArray(points, v[0] * 3);
    b.fromArray(points, v[1] * 3).sub(a);
    c.fromArray(points, v[2] * 3).sub(a);
    b.cross(c);
    for (const i of v) {
      normals[i * 3] += b.x;
      normals[i * 3 + 1] += b.y;
      normals[i * 3 + 2] += b.z;
    }
  }
  for (let i = 0; i < count; i++) {
    const w = weld[i];
    if (w !== i) normals.set(normals.subarray(w * 3, w * 3 + 3), i * 3);
  }
  return normals;
}

/** Moves each vertex toward its bones' axes (blended by skin weight) in the rest pose, then writes it back. */
function reshape(mesh: THREE.SkinnedMesh, build: Record<string, [number, number]>) {
  const geometry = mesh.geometry;
  const position = geometry.attributes.position;
  const index = geometry.attributes.skinIndex;
  const weight = geometry.attributes.skinWeight;
  const toMesh = mesh.bindMatrixInverse;
  const factor = (name: string) => build[name] ?? build[name.replace(/_[lr]$/, "")];
  const axes = mesh.skeleton.bones.map((bone) => {
    const scale = factor(bone.name);
    if (!scale) return undefined;
    const head = bone.getWorldPosition(new THREE.Vector3()).applyMatrix4(toMesh);
    const child = bone.children.find((item) => (item as THREE.Bone).isBone);
    // Spine and neck bones squeeze around a vertical axis; limbs squeeze around the segment to their child bone.
    if (/^(spine|neck)/.test(bone.name) || !child) return { scale, head, tail: undefined };
    const tail = child.getWorldPosition(new THREE.Vector3()).applyMatrix4(toMesh);
    return { scale, head, tail };
  });
  // Rest-pose transform from stored (possibly quantized) positions to mesh space, used to map moves back.
  const boneMatrix = mesh.skeleton.bones[0].matrixWorld.clone().multiply(mesh.skeleton.boneInverses[0]);
  const rest = mesh.bindMatrixInverse.clone().multiply(boneMatrix).multiply(mesh.bindMatrix);
  const back = new THREE.Matrix3().setFromMatrix4(rest).invert();
  const raw = new THREE.Vector3();
  const at = new THREE.Vector3();
  const moved = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const along = new THREE.Vector3();
  const count = position.count;
  const before = new Float32Array(count * 3);
  const after = new Float32Array(count * 3);
  // How much of each vertex is under fabric: everything except head, neck, hands and feet.
  // Shoes count as fabric so the sculpted toes smooth away; head, neck and hands stay as sculpted.
  const bare = mesh.skeleton.bones.map((bone) => /^(Head|neck_01|hand|index|middle|pinky|ring|thumb)/.test(bone.name));
  const fabric = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    at.fromBufferAttribute(position, i);
    mesh.applyBoneTransform(i, at);
    at.toArray(before, i * 3);
    moved.set(0, 0, 0);
    let total = 0;
    let covered = 0;
    for (let k = 0; k < 4; k++) {
      const w = weight.getComponent(i, k);
      if (!w) continue;
      total += w;
      const bone = index.getComponent(i, k);
      if (!bare[bone]) covered += w;
      const axis = axes[bone];
      if (!axis) {
        moved.addScaledVector(at, w);
        continue;
      }
      offset.copy(at).sub(axis.head);
      if (axis.tail) {
        along.copy(axis.tail).sub(axis.head);
        const t = THREE.MathUtils.clamp(offset.dot(along) / along.lengthSq(), 0, 1);
        const centre = axis.head.clone().addScaledVector(along, t);
        offset.copy(at).sub(centre).multiplyScalar(axis.scale[0]);
        moved.addScaledVector(centre.add(offset), w);
      } else {
        moved.addScaledVector(new THREE.Vector3(axis.head.x + offset.x * axis.scale[0], at.y, axis.head.z + offset.z * axis.scale[1]), w);
      }
    }
    (total ? moved.divideScalar(total) : moved.copy(at)).toArray(after, i * 3);
    fabric[i] = total ? covered / total : 0;
  }
  const surface = smoothFabric(geometry, after, fabric);
  const normal = geometry.attributes.normal;
  // Normals go back to stored space with the transpose of the rest transform (the inverse-transpose of `back`).
  const toStored = new THREE.Matrix3().setFromMatrix4(rest).transpose();
  const fresh = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    raw.fromBufferAttribute(position, i);
    moved.fromArray(after, i * 3).sub(at.fromArray(before, i * 3)).applyMatrix3(back);
    raw.add(moved);
    position.setXYZ(i, raw.x, raw.y, raw.z);
    if (!normal || !fabric[i]) continue;
    fresh.fromArray(surface, i * 3);
    if (fresh.lengthSq() === 0) continue;
    fresh.applyMatrix3(toStored).normalize();
    at.fromBufferAttribute(normal, i).lerp(fresh, fabric[i]).normalize();
    normal.setXYZ(i, at.x, at.y, at.z);
  }
  if (normal) normal.needsUpdate = true;
  position.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

/** Reshape the body and record, per vertex, which cloth region covers it and which overlay (shirt front, apron) may. */
export function prepareBody(mesh: THREE.SkinnedMesh, build: Build, body: "man" | "woman") {
  // Fabric drapes over the chest rather than shrink-wrapping it.
  const shape = { ...builds[build] };
  if (body === "woman") shape.spine_03 = [shape.spine_03[0], shape.spine_03[1] * .86];
  reshape(mesh, shape);
  const geometry = mesh.geometry;
  const count = geometry.attributes.position.count;
  const index = geometry.attributes.skinIndex;
  const weight = geometry.attributes.skinWeight;
  const bones = mesh.skeleton.bones.map((bone) => region(bone.name));
  const rest = new THREE.Vector3();
  const points = new Float32Array(count * 3);
  let low = Infinity, high = -Infinity, rawLow = Infinity, rawHigh = -Infinity;
  for (let i = 0; i < count; i++) {
    rest.fromBufferAttribute(geometry.attributes.position, i);
    rawLow = Math.min(rawLow, rest.y);
    rawHigh = Math.max(rawHigh, rest.y);
    mesh.applyBoneTransform(i, rest);
    rest.toArray(points, i * 3);
    low = Math.min(low, rest.y);
    high = Math.max(high, rest.y);
  }
  const span = high - low;
  const cloth = new Float32Array(count);
  const over = new Float32Array(count);
  const dominant = new Int32Array(count);
  // The hips belong to the trousers; the waistband runs along the top of the pelvis's own region, wherever it sits
  // on this body (it sits higher on the woman than the man).
  let waist = 0;
  for (let i = 0; i < count; i++) {
    let best = 0;
    for (let k = 1; k < 4; k++) if (weight.getComponent(i, k) > weight.getComponent(i, best)) best = k;
    dominant[i] = index.getComponent(i, best);
    if (bones[dominant[i]] === -1 && Math.abs(points[i * 3 + 2]) < .2) waist = Math.max(waist, (points[i * 3 + 1] - low) / span);
  }
  for (let i = 0; i < count; i++) {
    let part = bones[dominant[i]];
    const x = points[i * 3] / span, h = (points[i * 3 + 1] - low) / span, z = points[i * 3 + 2] / span;
    if (part === -1) part = h > waist - .018 ? Region.Belt : Region.Thighs;
    if (part === Region.Calves && h < .055) part = Region.Shoes;
    cloth[i] = part;
    // A shirt under the top shows as a collar round the neckline. An apron: the front from chest to knee.
    if (part === Region.Top && h > .795 && Math.abs(x) < .042 && z > -.03) over[i] = Region.Under;
    if ((part === Region.Top || part === Region.Belt || part === Region.Thighs) && z > .01 && h > .36 && h < .72 &&
      Math.abs(x) < .1) over[i] = Region.Apron;
  }
  geometry.setAttribute("cloth", new THREE.BufferAttribute(cloth, 1));
  geometry.setAttribute("clothOver", new THREE.BufferAttribute(over, 1));
  // Hems: vertices where one region meets another (collar, cuffs, waistband, shoe tops) are shaded as a stitched edge.
  const edge = new Float32Array(count);
  const triangles = geometry.index;
  const corners = triangles ? triangles.count : count;
  const at = (k: number) => triangles ? triangles.getX(k) : k;
  for (let t = 0; t < corners; t += 3) {
    const [a, b, c] = [at(t), at(t + 1), at(t + 2)];
    const region = (v: number) => over[v] || cloth[v];
    if (region(a) !== region(b) || region(b) !== region(c) || region(a) !== region(c)) {
      for (const v of [a, b, c]) edge[v] = 1;
    }
  }
  geometry.setAttribute("clothEdge", new THREE.BufferAttribute(edge, 1));
  // Fabric sits 1.2 cm proud of the body; geometry may be quantized, so convert into the mesh's own units.
  return { inflate: .012 * (rawHigh - rawLow) / span, height: span };
}
