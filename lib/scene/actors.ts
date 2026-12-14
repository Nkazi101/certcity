import * as THREE from "three";
import { ModelKit } from "./model-kit";
import { characterFace, characterOutfit } from "./character-detail";
import type { HairStyle, Look } from "./people";

const trouserShades = ["#354d54", "#2f3b47", "#3b5675", "#3d3a35", "#a08a64", "#5b4a3a", "#26292f", "#4a5a6a"];
const shoeShades = ["#2e2925", "#1f1c1a", "#4a3022", "#e3ddd0", "#2b2f35", "#6e2e24"];
const shirtShades = ["#efe8da", "#dfe7ea", "#f1dfc4", "#2b2a2c", "#c9d6c3"];
const greys = ["#a39d96", "#cfcac2", "#7d7872"];

/**
 * A stable dressed look from a block figure's colours and look number. Looks 2 and 3 draw buns and long hair, 1 and 4
 * caps, 5 a backpack and 6 a shop apron; everything else (build, outfit cut, age, glasses, bags, gait) comes from a hash
 * so a crowd varies but each person always looks the same.
 */
function dressedLook([coat, skin, hair]: [string, string, string], look: number): Look {
  let seed = 2166136261;
  for (const char of coat + skin + hair + look) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0;
  const roll = (shift: number, sides: number) => (seed >>> shift) % sides;
  const woman = look === 2 || look === 3 || (look !== 1 && look !== 4 && roll(0, 3) === 0);
  const hairStyle: HairStyle = woman
    ? look === 2 ? "Hair_Buns" : look === 3 ? "Hair_Long" : (["Hair_Long", "Hair_Buns", "Hair_BuzzedFemale"] as const)[roll(1, 3)]
    : (["Hair_Buzzed", "Hair_SimpleParted"] as const)[roll(1, 2)];
  const older = roll(4, 6) === 0;
  // Cut: 0 a jacket open over a shirt, 1 a sweater, 2 a short-sleeved tee (sometimes with shorts), 3 a two-tone top.
  const cut = roll(7, 4);
  const shirt = shirtShades[roll(10, shirtShades.length)];
  const build = (["ordinary", "ordinary", "ordinary", "sturdy", "sturdy", "slight"] as const)[roll(13, 6)];
  return {
    body: woman ? "woman" : "man", build, skin, hairStyle,
    hair: older ? greys[roll(16, greys.length)] : hair,
    beard: !woman && roll(3, 4) === 0,
    top: coat,
    under: cut === 0 ? shirt : undefined,
    sleeves: cut === 2 ? "none" : cut === 3 ? shirt : undefined,
    shorts: cut === 2 && !woman && roll(18, 3) === 0,
    trousers: trouserShades[roll(5, trouserShades.length)],
    shoes: shoeShades[roll(8, shoeShades.length)],
    cap: look === 1 ? "#c67d51" : look === 4 ? "#476765" : undefined,
    glasses: older || roll(20, 5) === 0 ? (["#2a2522", "#7a4a32", "#9a8f80"] as const)[roll(22, 3)] : undefined,
    backpack: look === 5 ? "#b36749" : undefined,
    apron: look === 6 ? "#e3d6b8" : undefined,
    bag: look !== 5 && roll(24, 6) === 0 ? (["#6b4a33", "#2f3b47", "#8a3b2e"] as const)[roll(26, 3)] : undefined,
    brisk: roll(28, 3) === 0,
    // Habits draw on a second mix of the seed so they don't line up with outfit choices made from the same bits.
    carry: ([undefined, undefined, undefined, undefined, "phone", "coffee", "bag", "phone"] as const)[(Math.imul(seed ^ 0x9e3779b9, 2654435761) >>> 7) % 8],
    friendly: (Math.imul(seed ^ 0x85ebca6b, 2246822507) >>> 9) % 2 === 0,
  };
}

/**
 * Every actor uses the production rig in people.ts. The lightweight joints drive walk, sit, work and
 * prop placement. The meshes built on those joints are only shown if the rig files fail to load.
 */
export function makePerson(kit: ModelKit, parent: THREE.Object3D, colors: [string, string, string], size = 1, look = 0, build = 1, identity?: Partial<Look>) {
  const person = kit.group(parent, [0, 0, 0]);
  person.scale.setScalar(size);
  const [coat, skin, hair] = colors;
  const trousers = kit.material("#354d54");
  const shoes = kit.material("#494036");
  const chest = kit.group(person, [0, .56, 0]);
  const detailed = build !== 1 || look > 0 && size >= .94;
  const head = kit.group(chest, [0, .46, 0]);
  const neck = kit.material(skin);
  kit.box(chest, [0, .412, 0], [.161, .111, .166], neck, true);
  const clothes = detailed ? characterOutfit(kit, chest, coat, look, build) : undefined;
  if (detailed) {
    characterFace(kit, head, skin, hair, look);
    head.scale.setScalar(.98 + (look % 4) * .028);
  } else {
    kit.box(chest, [0, .19, 0], [.49, .55, .3], kit.material(coat), true);
    kit.sphere(head, [0, .15, .015], [.394, .428, .375], neck);
    kit.sphere(head, [0, .278, -.027], [.416, .241, .388], kit.material(hair));
    for (const x of [-.078, .078]) kit.sphere(head, [x, .165, .191], [.034, .037, .019], kit.material("#44302c"));
    if (look === 1 || look === 4) {
      const cap = kit.material(look === 1 ? "#c67d51" : "#476765");
      kit.sphere(head, [0, .314, -.011], [.435, .206, .399], cap);
      kit.box(head, [0, .283, .154], [.371, .047, .28], cap, true);
    }
    if (look === 2) kit.sphere(head, [0, .302, -.202], [.195, .2, .2], kit.material(hair));
    if (look === 3) {
      for (const x of [-.153, .153]) kit.sphere(head, [x, .123, -.044], [.131, .401, .281], kit.material(hair));
    }
    if (look === 5) kit.box(chest, [0, .196, -.201], [.35, .408, .209], kit.material("#b36749"), true);
    if (look === 6) kit.box(chest, [0, .173, .161], [.322, .323, .063], kit.material("#ae7e51"), true);
  }
  const arms: THREE.Group[] = [];
  const legs: THREE.Group[] = [];
  const knees: THREE.Group[] = [];
  const forearms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const leg = kit.group(person, [side * .13, .53, 0]);
    const knee = kit.group(leg, [0, -.237, .008]);
    kit.sphere(leg, [0, -.104, 0], [.18 * build, .29, .178], trousers);
    kit.sphere(knee, [0, -.096, 0], [.153, .26, .156], trousers);
    kit.box(knee, [0, -.225, .054], [.19, .125, .265], shoes, true);
    if (clothes) {
      kit.box(knee, [0, -.274, .057], [.197, .049, .274], kit.material("#c1ad92"), true);
      kit.box(knee, [0, -.167, .112], [.105, .020, .075], clothes.facing, true);
    }
    knees.push(knee);
    legs.push(leg);
    const arm = kit.group(chest, [side * (.245 * build + .032), .355, 0]);
    const elbow = kit.group(arm, [0, -.177, 0]);
    kit.sphere(arm, [0, -.074, 0], [.18, .236, .170], kit.material(coat));
    kit.sphere(elbow, [0, -.071, 0], [.139, .222, .139], kit.material(coat));
    if (clothes) kit.box(elbow, [0, -.159, 0], [.139, .057, .144], clothes.edge, true);
    kit.sphere(elbow, [0, -.205, .017], [.14, .133, .115], neck);
    if (clothes) kit.sphere(elbow, [-side*.052, -.185, .063], [.057, .074, .064], neck);
    forearms.push(elbow);
    arm.rotation.z = side * .09;
    arms.push(arm);
  }

  kit.actorShadow(person, .98, .63);
  kit.batchActor(person, [person, chest, head, ...arms, ...forearms, ...legs, ...knees]);
  const stand = person.children.filter((child) => child instanceof THREE.Mesh);
  // The rotations makePerson's own walk / sit set; anything a scene adds beyond them is a gesture the dressed body copies.
  const settled = new Map([head, chest, ...arms, ...forearms].map((joint) => [joint as THREE.Object3D, joint.rotation.clone()]));
  const settle = (joints: readonly THREE.Object3D[]) => joints.forEach((joint) => settled.get(joint)?.copy(joint.rotation));
  const dressed = kit.people.add(person, stand, { head, chest, arms, forearms, settled }, { ...dressedLook(colors, look), ...identity }, build);

  return {
    person,
    chest,
    head,
    arms,
    forearms,
    /** Loop a clip on the clock (e.g. "Idle_Talking_Loop") until walk / sit / work says otherwise. */
    act(clip: string, seat?: number) {
      dressed.pose(seat === undefined ? { clip } : { clip, seat: seat / size });
    },
    /** Runs when the rig is ready. */
    whenDressed(run: () => void) {
      dressed.whenDressed(run);
    },
    /** A prop attached to this figure that it carries (tray, parcel, print): it follows the dressed hands. */
    hold(object: THREE.Object3D) {
      dressed.hold(object);
    },
    /** A block-figure part (badge, apron box, hat) that the dressed body replaces; hidden once it is dressed. */
    wear(object: THREE.Object3D) {
      dressed.wear(object);
    },
    sit(height: number) {
      dressed.pose({ clip: "Sitting_Idle_Loop", seat: height / size });
      chest.position.y = height / size;
      for (const [i, leg] of legs.entries()) {
        leg.position.y = chest.position.y;
        leg.rotation.x = -Math.PI / 2;
        knees[i].rotation.x = Math.PI * .54;
      }
    },
    walk(phase: number, stride = 1) {
      dressed.pose(stride < .2 ? { clip: "Idle_Loop" } : { clip: "Walk_Loop", cycle: phase / (Math.PI * 2) });
      // Standing back up after sit(): the legs return to the hips.
      for (const leg of legs) leg.position.y = .53;
      const swing = Math.sin(phase) * .47 * stride;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
      arms[0].rotation.x = -swing * .66;
      arms[1].rotation.x = swing * .66;
      knees[0].rotation.x = Math.max(0, -swing) * .64;
      knees[1].rotation.x = Math.max(0, swing) * .64;
      forearms.forEach((elbow, i) => { elbow.rotation.x = -.09 * stride + Math.min(0, arms[i].rotation.x) * .38; });
      chest.position.y = .56 + Math.abs(Math.sin(phase)) * .026 * stride;
      if (kit.city) {
        chest.rotation.z = Math.cos(phase) * .026 * stride;
        chest.rotation.y = swing * .13;
      }
      settle([...arms, ...forearms]);
    },
    work(phase: number, task: "general" | "type" | "scan" | "pack" = "general") {
      // The task's own arm rhythm (typing, scanning, packing) plays on the dressed arms over a calm standing idle.
      dressed.pose({ clip: "Idle_Loop", busy: true });
      const wave = Math.sin(phase);
      const rhythm = {
        general: [-.55 + wave * .23, -.73 + Math.cos(phase * 1.1) * .20, wave * .065],
        type: [-.87 + wave * .074, -.92 + Math.cos(phase * 1.35) * .083, 0],
        scan: [-.36 + wave * .085, -.68 - Math.max(0, wave) * .61, .075 + wave * .11],
        pack: [-.66 + wave * .27, -.63 + wave * .31, Math.cos(phase * .5) * .14],
      }[task];
      arms[0].rotation.x = rhythm[0];
      arms[1].rotation.x = rhythm[1];
      chest.rotation.y = rhythm[2];
      forearms.forEach((elbow) => { elbow.rotation.x = -.21; });
    },
  };
}

export function makeVehicle(kit: ModelKit, parent: THREE.Object3D, color: string, van = false) {
  const vehicle = kit.group(parent, [0, .025, 0]);
  const painted = kit.material(color);
  const windows = kit.material("#587d85");
  const rubber = kit.material("#343738");
  const trim = kit.material("#e6dcc0");
  const length = van ? 3.43 : 2.72;
  kit.box(vehicle, [0, .53, 0], [1.38, .55, length], painted, true);
  kit.box(vehicle, [0, .81, -.24], [1.3, .29, length * .87], painted, true);
  kit.box(vehicle, [0, 1.02, van ? .34 : -.14], [1.21, .45, 1.24], windows, true);
  kit.box(vehicle, [0, 1.265, van ? .34 : -.14], [1.24, .12, 1.29], painted, true);
  if (van) kit.box(vehicle, [0, 1.075, -.78], [1.38, .87, 1.73], painted, true);
  for (const z of [-length * .31, length * .31]) {
    for (const x of [-.64, .64]) {
      const tire = kit.cylinder(vehicle, [x, .27, z], .48, .21, rubber);
      tire.rotation.z = Math.PI / 2;
      const hub = kit.cylinder(vehicle, [x * 1.16, .27, z], .22, .023, trim);
      hub.rotation.z = Math.PI / 2;
    }
  }
  for (const x of [-.46, .46]) {
    kit.box(vehicle, [x, .56, length / 2 + .014], [.25, .14, .055], kit.material("#f9e8b1"), true);
    kit.box(vehicle, [x, .55, -length / 2 - .012], [.19, .12, .04], kit.material("#b54a3c"), true);
  }
  kit.batchActor(vehicle);
  kit.actorShadow(vehicle, 1.76, length * 1.05);
  return vehicle;
}

export function rollingHubs(kit: ModelKit, car: THREE.Object3D, van = false) {
  // Spinning hubs are a close-up detail; the lean city tier keeps the model's own wheels.
  if (kit.city && kit.lean) return (_travel: number, _steering: number) => {};
  const wheels = kit.group(car, [0, 0, 0]);
  wheels.name = "Animated hubs";
  const steel = kit.material("#aebdc2");
  const dark = kit.material("#434e52");
  const front: THREE.Group[] = [];
  const hubs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    for (const z of van ? [-.60, .90] : [-.70, .76]) {
      const knuckle = kit.group(wheels, [side * (van ? .807 : .829), .255, z]);
      const hub = kit.group(knuckle, [0, 0, 0]);
      const rim = kit.cylinder(hub, [0, 0, 0], .285, .019, dark);
      rim.rotation.z = Math.PI / 2;
      for (let i = 0; i < 5; i++) {
        const spoke = kit.group(hub, [0, 0, 0]);
        spoke.rotation.x = (i * Math.PI * 2) / 5;
        kit.box(spoke, [side*.017, .071, 0], [.021, .125, .031], steel, true);
      }
      kit.sphere(hub, [side*.027, 0, 0], [.026, .088, .088], steel);
      hubs.push(hub);
      if (z > 0) front.push(knuckle);
    }
  }
  const knuckles = wheels.children.filter((child): child is THREE.Group => child instanceof THREE.Group);
  // One skinned draw per wheel material instead of 28 meshes per car; the knuckles and hubs become joints.
  kit.batchActor(wheels, [wheels, ...knuckles, ...hubs]);
  wheels.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow = false;
    if (object instanceof THREE.SkinnedMesh) object.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .26, .03), 1.35);
  });
  let rotation = 0;
  return (travel: number, steering: number) => {
    rotation += travel / (.244 * car.scale.x);
    hubs.forEach((hub) => { hub.rotation.x = rotation; });
    front.forEach((wheel) => { wheel.rotation.y = steering; });
  };
}

export function followRoute(points: [number, number][], speed: number, phase: number) {
  const legs = points.map(([x, z], index) => {
    const [nextX, nextZ] = points[(index + 1) % points.length];
    return { x, z, dx: nextX - x, dz: nextZ - z, length: Math.hypot(nextX - x, nextZ - z) };
  });
  const total = legs.reduce((sum, leg) => sum + leg.length, 0);
  return (time: number, actor: THREE.Object3D) => {
    let distance = (time * speed + phase) % total;
    for (const leg of legs) {
      if (distance <= leg.length) {
        actor.position.x = leg.x + leg.dx * distance / leg.length;
        actor.position.z = leg.z + leg.dz * distance / leg.length;
        actor.rotation.y = Math.atan2(leg.dx, leg.dz);
        return;
      }
      distance -= leg.length;
    }
  };
}
