import * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { followRoute, makePerson, makeVehicle } from "./actors";
import { compactModel, lightModel, modelLoader, releaseModels } from "./gltf";
import { landmark } from "./sites";
import { buildStLouisGround, delmarStop } from "./st-louis-ground";
import type { StreetActor, Tree } from "./st-louis-ground";
import { buildRegionalStreets } from "./st-louis-streets";
import { stLouisDistricts } from "./st-louis-layout";
import type { StLouisDistrict } from "./st-louis-layout";
import type { DistrictId } from "./districts";
import type { ModelKit } from "./model-kit";
import { waterRipples } from "./park-details";
import { artHillVisitors } from "./park-visitors";
import { followRoad } from "./streets";

const sites: Record<StLouisDistrict["id"], [id: string, x: number, z: number, w: number, d: number, h: number][]> = {
  enterprise: [["enterprise-center", 0, 1.3, 24, 17.4, 8.7], ["stifel-theatre", -1.5, -10.2, 21.6, 5.65, 5.3], ["kiel-garage", -17.2, 1.2, 8.2, 17.8, 4.2]],
  ballpark: [["busch-stadium", 1.8, 10.5, 28, 24, 5.6], ["ballpark-village", 5.18, -11.15, 18, 8, 6.7], ["loews", -16.1, -13.3, 7.8, 7.6, 8.6]],
  delmar: [["tivoli", 11.05, 7.6, 10.3, 6.7, 6.0], ["blueberry-hill", -9.25, 7.2, 6.75, 6.8, 4.4], ["moonrise", 20, -9, 6.8, 8, 10.05], ["pageant", 28.75, -9.65, 9.72, 9.68, 6.2]],
  "forest-park": [["saint-louis-art-museum", 0, 15.5, 25, 10, 8.7], ["grand-basin", 0, -14, 21.6, 18.7, 1.3], ["art-museum-east", 16.65, 16.9, 9.4, 8.3, 6.3]],
  washu: [["washu-brookings", -1.8, 0, 9.8, 30, 8.6], ["sumers", 20.6, 13.4, 10, 6.4, 2.9], ["kemper", 32.6, 11.55, 10.2, 8.2, 5.95]],
  umsl: [["umsl-touhill", 0, -.5, 20.5, 18, 8.9], ["millennium", 6.7, 20, 11.6, 8.5, 7.8], ["thomas-jefferson-library", -14.7, 19.8, 12.6, 8.2, 6.5]],
};

const movingModels = new Set(["riley", "jules", "sedan", "crossover", "trolley", "van", "bus"]);
const area = 46;
const reducedModels = new Set(["oak", "upright-tree", "sedan", "crossover", "van"]);

function shuttleRoute(path: StreetActor["path"], speed: number, phase: number) {
  return followRoute([...path, ...path.slice(1, -1).reverse()], speed, phase);
}

function trolleySchedule(path: StreetActor["path"], speed: number) {
  const [[start, z], [end]] = path;
  const before = (delmarStop.x - start) / speed;
  const after = (end - delmarStop.x) / speed;
  const run = before + delmarStop.wait + after;
  return (time: number) => {
    const phase = (time + before + 1.03) % (2 * run);
    const reverse = phase > run;
    const origin = reverse ? end : start;
    const destination = reverse ? start : end;
    const heading = reverse ? -1 : 1;
    const window = reverse ? after : before;
    const local = reverse ? phase - run : phase;
    const stopped = local >= window && local < window + delmarStop.wait;
    const distance = local < window
      ? Math.abs(delmarStop.x - origin) * THREE.MathUtils.smoothstep(local, 0, window)
      : Math.abs(delmarStop.x - origin) + Math.abs(destination - delmarStop.x)
        * THREE.MathUtils.smoothstep(local, window + delmarStop.wait, run);
    return { x: origin + heading * distance, z, heading, stopped, local: local - window };
  };
}

function placeTrees(source: THREE.Object3D, group: THREE.Group, positions: Tree[]) {
  const dummy = new THREE.Object3D();
  source.updateMatrixWorld(true);
  source.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.userData.fxSway = "height";
    const trees = new THREE.InstancedMesh(object.geometry, object.material, positions.length);
    const matrix = new THREE.Matrix4();
    positions.forEach(({ x, z, size }, i) => {
      dummy.position.set(x, .048, z);
      dummy.rotation.y = i * 2.4;
      const shape = i % 6;
      const width = [1.1, .82, .94, 1.07, .73, 1][shape];
      dummy.scale.set(size * width, size * [.91, 1.17, .88, 1.06, 1.28, 1][shape], size * (.5 + width * .5));
      dummy.updateMatrix();
      trees.setMatrixAt(i, matrix.multiplyMatrices(dummy.matrix, object.matrixWorld));
    });
    trees.computeBoundingSphere();
    trees.castShadow = true;
    trees.receiveShadow = true;
    group.add(trees);
  });
}

export function stLouisExpansion(kit: ModelKit, scene: THREE.Scene, invalidate: () => void) {
  const loader = modelLoader();
  const cache = new Map<string, Promise<GLTF>>();
  const resolved = new Set<GLTF>();
  const sharedTreeGroups = new Set<THREE.Group>();
  const owned = new THREE.Group();
  scene.add(owned);
  const mounted = new Map<DistrictId, { root: THREE.Group; motions: ((seconds: number) => void)[] }>();
  const residents = new Map<DistrictId, () => void>();
  const upgrades: { root: THREE.Object3D; update: (detail: boolean) => void }[] = [];
  const districtArt = new Map<DistrictId, (retry?: boolean) => void>();
  const districtEffects: (() => void)[] = [];
  const landmarks = [
    landmark("soldiers-memorial", 31, 46.8, 9.2, 3.6, 3.8),
    ...stLouisDistricts.flatMap((district) => sites[district.id].map(([id, x, z, w, d, h]) =>
      landmark(id, district.x + x, district.z + z, w, d, h))),
  ];
  for (const site of landmarks) {
    const { x, z } = site.anchor;
    if (site.id === "tivoli" || site.id === "blueberry-hill") {
      site.streetAnchor = new THREE.Vector3(x, site.id === "tivoli" ? 6.9 : 5.1, -44.22);
      site.entranceFacing = -1;
    }
    if (site.id === "saint-louis-art-museum") {
      site.streetAnchor = new THREE.Vector3(x, 8.65, z - 4.85);
      site.entranceFacing = -1;
    }
  }
  const ground = kit.material("#92ac61", "grass");
  const roads = new THREE.Group();
  owned.add(roads);
  // Batched with the streets so the regional lawn shares the city's grass draw.
  kit.ground(roads, -73, -19, 420, 380, ground, -.067);
  buildRegionalStreets(kit, roads);
  kit.batch(roads);
  let disposed = false;
  let elapsed = 0;
  const detailSpot = new THREE.Vector3();
  let viewX = 49.5, viewZ = 0;

  function load(name: string, full = false) {
    const key = full ? "full/" + name : name;
    const cached = cache.get(key);
    if (cached) return cached;
    const original = () => loader.loadAsync(`/models/st-louis/${name}.glb`);
    const source = !full && reducedModels.has(name)
      ? loader.loadAsync(`/models/city-view/${name}.glb`).catch(original) : original();
    const pending = source.then((asset) => {
      if (disposed) {
        releaseModels([asset]);
        throw new Error("Scene closed");
      }
      resolved.add(asset);
      // Shared sources are compacted once, before anything clones or instances them.
      if (name === "oak" || name === "upright-tree") compactModel(asset.scene, () => false);
      else if (name !== "delmar") {
        lightModel(asset.scene, !movingModels.has(name));
        compactModel(asset.scene);
      }
      return asset;
    }).catch((error: unknown) => {
      cache.delete(key);
      throw error;
    });
    cache.set(key, pending);
    return pending;
  }

  function addDetail(root: THREE.Object3D, base: THREE.Object3D, name: string, mount: (source: THREE.Group) => THREE.Object3D) {
    if (kit.lean || !reducedModels.has(name)) return;
    let high: THREE.Object3D | undefined;
    let requested = false, detailed = false;
    function show() {
      base.visible = !high || !detailed;
      if (high) high.visible = detailed;
    }
    upgrades.push({ root, update(next) {
      if (next === detailed) return;
      detailed = next;
      show();
      if (!next || requested) return;
      requested = true;
      void load(name, true).then(({ scene }) => {
        if (disposed || !base.parent) return;
        high = mount(scene);
        show();
        invalidate();
      }).catch(() => { requested = false; });
    } });
  }

  /** Resolves true once the model has replaced the stand-in (false when it could not load). */
  function upgradeCar(root: THREE.Object3D, name: "sedan" | "crossover" | "trolley" | "van", color?: string, parked = false) {
    return load(name).then(({ scene: model }) => {
      if (disposed) return false;
      function paint(source: THREE.Group) {
        const car = source.clone();
        root.add(car);

        lightModel(car, false);
        if (color) {
          car.traverse((object) => {
            if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.MeshStandardMaterial)) return;
            if (/^(Car|Utility) paint/.test(object.material.name)) {
              const paint = kit.material(color);
              paint.roughness = .36;
              paint.metalness = .08;
              object.material = paint;
            }
          });
        }
        return car;
      }
      const fallback = root.children.filter((child) => child.name !== "Vehicle lights" && child.name !== "Animated hubs" && child.name !== "Actor contact shadow");
      const car = paint(model);
      fallback.forEach((object) => { object.visible = false; });
      if (!parked) addDetail(root, car, name, paint);
      invalidate();
      return true;
    }).catch(() => false);
  }

  // Map order follows the last camera visit. Keep nearby districts even when the budget is full.
  function trimDistricts(pinned?: DistrictId) {
    for (const [id, release] of residents) {
      if (residents.size <= (kit.lean ? 2 : 3)) break;
      if (id === pinned) continue;
      const district = stLouisDistricts.find(candidate => candidate.id === id)!;
      if (Math.max(Math.abs(viewX - district.x), Math.abs(viewZ - district.z)) > 92) release();
    }
  }

  function mount(district: StLouisDistrict) {
    if (mounted.has(district.id)) return;
    const root = new THREE.Group();
    root.position.set(district.x, 0, district.z);
    root.name = district.name;
    const base = new THREE.Group();
    root.add(base);
    owned.add(root);
    const { trees, actors } = buildStLouisGround(kit, base, district);
    kit.batch(base);
    const trolley = actors.find((actor) => actor.model === "trolley");
    const timetable = trolley && trolleySchedule(trolley.path, trolley.speed);
    const motions = actors.map((actor, index) => {
      const { model, path, speed, phase, height = .103, shuttle } = actor;
      const walker = model === "riley" || model === "jules";
      const pedestrian = walker ? makePerson(kit, root, ["#8d624f", "#aa775a", "#48322c"]) : null;
      const object = pedestrian?.person ?? makeVehicle(kit, root, index % 2 === 0 ? "#ad5b47" : "#64858a", model === "trolley");
      object.position.y = height;
      if (!walker) void upgradeCar(object, model);
      const move = walker ? (shuttle ? shuttleRoute : followRoute)(path, speed, phase)
        : model === "trolley" ? null : followRoad(path, speed, phase);
      return (seconds: number) => {
        if (model === "trolley" && timetable) {
          const { x, z, heading } = timetable(seconds);
          object.position.x = x;
          object.position.z = z;
          object.rotation.y = heading * Math.PI / 2;
          return;
        }
        move?.(seconds, object);
        pedestrian?.walk(seconds * 6.6 + index);
      };
    });
    if (district.id === "ballpark" || district.id === "enterprise") {
      const arena = district.id === "enterprise";
      const jerseys = arena ? ["#2b5588", "#dba73e"] : ["#b52e39", "#f7e2bf"];
      for (let i = 0; i < (kit.lean ? 3 : 7); i++) {
        const fan = makePerson(kit, root, [jerseys[i % 2], i % 3 ? "#c4825a" : "#915b43", "#593c30"], .86 + .06 * (i % 3), i % 5);
        fan.person.position.set(-6 + i * .9, .105, (arena ? 10.4 : -1.75) + (i % 2) * .49);
        fan.person.rotation.y = (i % 2 ? -1 : 1) * 1.76;
        motions.push(time => {
          fan.head.rotation.y = .27 * Math.sin(time * .84 + i);
          fan.arms[0].rotation.x = -.22 - 1.38 * Math.max(0, Math.sin(time * 1.25 + i * .23)) ** 6;
        });
      }
    }
    if (district.id === "forest-park") {
      const reflections = waterRipples(kit, root,
        [-4.6,-1.7,1.7,4.6].flatMap((x) => [-15.4,-10.7].map((z): [number, number, number, number] => [x,.157,z,.95])));
      motions.push(reflections.update);
      motions.push(artHillVisitors(kit, root));
      districtEffects.push(reflections.dispose);
    }
    if (timetable) {
      const arriving = kit.group(root, [7.91, .079, 4.02], -Math.PI / 2);
      const casework = kit.material("#a65a45");
      kit.box(arriving, [0, .24, 0], [.39, .41, .27], casework, true);
      kit.box(arriving, [0, .476, 0], [.16, .085, .071], kit.material("#50463a"), true);
      const watcher = makePerson(kit, root, ["#a77345", "#c89066", "#58392c"], 1.17, 4, 1.08);
      watcher.person.position.set(7.88, .08, 3.50);
      watcher.person.rotation.y = Math.PI + .41;
      motions.push((time) => {
        const { x, stopped } = timetable(time);
        const towardTrolley = Math.atan2(x - 7.88, -3.50) - watcher.person.rotation.y;
        watcher.head.rotation.y = THREE.MathUtils.clamp(Math.atan2(Math.sin(towardTrolley), Math.cos(towardTrolley)), -.9, .9);
        watcher.head.rotation.x = stopped ? -.13 : .10;
        watcher.arms[1].rotation.x = stopped ? -1.12 - Math.sin(time * 5) * .12 : -.16;
        watcher.forearms[1].rotation.x = stopped ? -.46 : -.10;
      });
      for (const [i, clothes] of ([
        ["#ca6046", "#dca382", "#483a34"], ["#327d91", "#94604a", "#4d3328"],
      ] as [string, string, string][]).entries()) {
        const rider = makePerson(kit, root, clothes, 1.10 + i * .06, 1 + i, 1.02);
        motions.push((time) => {
          const { stopped, local, heading } = timetable(time);
          const boarding = stopped && heading === 1;
          const progress = boarding ? THREE.MathUtils.smoothstep(local - .87 * i, 0, 2.23) : 0;
          rider.person.position.set(delmarStop.x + .53 + i*.46, .082 + .23 * progress,
            THREE.MathUtils.lerp(delmarStop.z + i * .33, .57, progress));
          rider.person.rotation.y = Math.PI;
          rider.person.visible = heading === 1 ? local < 2.21 + .87 * i : local < -13.2 - i;
          rider.walk(time * 8 + i, progress > 0 && progress < 1 ? .8 : 0);
          rider.head.rotation.y = .21 * Math.sin(time * 1.4 + i);
        });
      }
    }
    motions.forEach((move) => move(elapsed));
    mounted.set(district.id, { root, motions });
    for (const tall of [false, true]) {
      const positions = trees.filter((tree) => Boolean(tree.tall) === tall);
      if (!positions.length) continue;
      void load(tall ? "upright-tree" : "oak").then(({ scene: model }) => {
        if (disposed) return;
        const canopy = kit.group(root, [0, 0, 0]);
        placeTrees(model, canopy, positions);
        addDetail(root, canopy, tall ? "upright-tree" : "oak", (tree) => {
          const high = kit.group(root, [0, 0, 0]);
          placeTrees(tree, high, positions);
          return high;
        });
        invalidate();
      }).catch(() => {
        if (disposed) return;
        const fallback = new THREE.Group();
        root.add(fallback);
        positions.forEach(({ x, z, size }, i) => kit.tree(fallback, x, z, size, i + 46));
        kit.batch(fallback);
        invalidate();
      });
    }
    let artState: "pending" | "ready" | "missing" | "failed" = "missing";
    let placeholder: THREE.Group | undefined;
    const loadArt = (retry = false) => {
      if (artState !== "missing" && !(retry && artState === "failed")) return;
      artState = "pending";
      void load(district.id).then((asset) => {
        if (disposed) return;
        artState = "ready";
        residents.set(district.id, () => {
          artState = "missing";
          cache.delete(district.id);
          resolved.delete(asset);
          releaseModels([asset]);
          residents.delete(district.id);
        });
        trimDistricts(district.id);
        placeholder?.removeFromParent();
        asset.scene.position.y = .052;
        root.add(asset.scene);
        lightModel(asset.scene);
        if (district.id === "delmar") {
          asset.scene.traverse((object) => {
            if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial &&
              /^(Bulb|Tivoli blade [A-Z])$/.test(object.material.name)) {
              object.material.emissive.set(object.material.name === "Bulb" ? "#df9c46" : "#df633d");
              object.material.emissiveIntensity = .32;
            }
          });
        }
        if (district.id === "delmar") compactModel(asset.scene);
        invalidate();
      }).catch(() => {
        if (disposed) return;
        artState = "failed";
        if (placeholder) return;
        placeholder = new THREE.Group();
        root.add(placeholder);
        for (const [id, x, z, w, d, h] of sites[district.id]) {
          if (id === "grand-basin") {
            const basin = kit.cylinder(placeholder, [x,.111,z], w, .13, kit.material("#7eaaac"));
            basin.scale.z = d / w;
          } else {
            kit.box(placeholder, [x,h*.47,z], [w,h*.94,d], kit.material("#c1a78c", "stone"));
            kit.box(placeholder, [x,h*.94,z], [w+.18,.22,d+.18], kit.material("#777e73","shingles"));
          }
        }
        kit.batch(placeholder);
        invalidate();
      });
    };
    districtArt.set(district.id, loadArt);
    loadArt();
    invalidate();
  }

  void load("civic").then((asset) => {
    asset.scene.position.y = .055;
    lightModel(asset.scene);
    owned.add(asset.scene);
    invalidate();
  }).catch(() => {});

  return {
    invalidate,
    landmarks,
    upgradeDowntownCar(root: THREE.Object3D, model: "sedan" | "crossover", color: string, parked = false) {
      return upgradeCar(root, model, color, parked);
    },
    upgradeDowntownVan(root: THREE.Object3D) {
      void upgradeCar(root, "van");
    },
    upgradeDowntownTrees(parent: THREE.Object3D, trees: Tree[]) {
      const fallback = new THREE.Group();
      trees.forEach(({ x, z, size }, i) => kit.tree(fallback, x, z, size, 20 + i));
      kit.batch(fallback);
      parent.add(fallback);
      void load("oak").then(({ scene: model }) => {
        if (disposed) return;
        fallback.visible = false;
        const group = new THREE.Group();
        parent.add(group);
        sharedTreeGroups.add(group);
        placeTrees(model, group, trees);
        addDetail(parent, group, "oak", (tree) => {
          const high = kit.group(parent, [0, 0, 0]);
          sharedTreeGroups.add(high);
          placeTrees(tree, high, trees);
          return high;
        });
        invalidate();
      }).catch(() => {});
      return fallback;
    },
    focus(id: DistrictId) {
      const district = stLouisDistricts.find((candidate) => candidate.id === id);
      if (!district) return;
      if (mounted.has(id)) districtArt.get(id)?.(true);
      else mount(district);
    },
    detail(pixels: number, x: number, z: number) {
      const spot = detailSpot;
      if (pixels > 48 || pixels < 39) for (const item of upgrades) {
        if (!item.root.parent && item.root !== scene) continue;
        item.root.getWorldPosition(spot);
        item.update(pixels > 48 && Math.abs(x - spot.x) < 63 && Math.abs(z - spot.z) < 63);
      }
    },
    near(x: number, z: number) {
      viewX = x;
      viewZ = z;
      for (const district of stLouisDistricts) {
        const dx = Math.abs(x - district.x), dz = Math.abs(z - district.z);
        if (dx < area && dz < area) {
          if (mounted.has(district.id)) districtArt.get(district.id)?.();
          else mount(district);
          const release = residents.get(district.id);
          if (release) {
            residents.delete(district.id);
            residents.set(district.id, release);
          }
        }
        const districtScene = mounted.get(district.id);
        if (districtScene) districtScene.root.visible = dx < 119 && dz < 119;
      }
      trimDistricts();
    },
    update(seconds: number) {
      elapsed = seconds;
      for (const { id, x, z } of stLouisDistricts) {
        if (Math.abs(x - viewX) < 65 && Math.abs(z - viewZ) < 58) {
          mounted.get(id)?.motions.forEach((move) => move(seconds));
        }
      }
    },
    dispose() {
      disposed = true;
      districtEffects.forEach((dispose) => dispose());
      releaseModels([...resolved]);
      for (const group of [owned, ...sharedTreeGroups]) {
        group.traverse((node) => { if (node instanceof THREE.InstancedMesh) node.dispose(); });
        group.removeFromParent();
      }
    },
  };
}
