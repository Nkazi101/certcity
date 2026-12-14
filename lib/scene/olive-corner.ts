import * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { compactModel, lightModel, modelLoader, releaseModels } from "./gltf";
import type { ModelState } from "./gltf";


export function loadOliveCorner(
  world: THREE.Scene,
  fallback: THREE.Group,
  onState: (state: ModelState) => void,
  invalidate: () => void,
  lean = false,
) {
  const loader = modelLoader();
  const path = "/models/olive-corner/";
  const active: GLTF[] = [];
  const corner = new THREE.Group();
  world.add(corner);
  let overview: THREE.Group | undefined;
  let closeUp: THREE.Group | undefined;
  let requested = false;
  let detailed = false;
  function sync() {
    if (closeUp) closeUp.visible = detailed;
    if (overview) overview.visible = !closeUp || !detailed;
    invalidate();
  }
  let ended = false;

  const full = path + "olive-and-13th.glb";
  const reduced = "/models/city-view/olive-and-13th.glb";
  void loader.loadAsync(lean ? "/models/city-view/distant-olive-and-13th.glb" : reduced)
    .catch(() => {
      requested = true;
      return loader.loadAsync(full);
    }).then(model => {
      if (ended) { releaseModels([model]); return; }
      active.push(model);
      overview = model.scene;
      lightModel(overview);
      compactModel(overview);
      corner.add(overview);
      sync();
      fallback.visible = false;
      onState("ready");
    }).catch(() => { if (!ended) onState("fallback"); });

  return {
    detail(pixels: number, x: number, z: number) {
      const next = pixels > (detailed ? 42 : 49) && Math.abs(x - 43) < 34 && Math.abs(z) < 37;
      if (next === detailed) return;
      detailed = next;
      sync();
      if (!next || requested) return;
      requested = true;
      void loader.loadAsync(lean ? reduced : full).then((model) => {
        if (ended) { releaseModels([model]); return; }
        active.push(model);
        closeUp = model.scene;
        lightModel(closeUp);
        compactModel(closeUp);
        corner.add(closeUp);
        sync();
      }).catch(() => { requested = false; });
    },
    dispose() {
      ended = true;
      releaseModels(active);
      active.length = 0;
    },
  };
}
