import { deskTicket } from "./desk-ticket";
import * as THREE from "three";
import { buildCity } from "./city";
import type { Environment } from "./sites";
import type { MissionRoom } from "./mission-interior";
import { ModelKit } from "./model-kit";
import { lightCity } from "./city-paint";
import { districtCamera } from "./districts";
import type { DistrictId } from "./districts";
import type { Landmark, MissionRoomReplay } from "./sites";
import { roomAtmosphere } from "./room-architecture";
import { createWorldFx } from "./world-fx";
import { createSkyState, localHour, orientSun, presetHours, realSecondsPerWorldHour, sampleSky, timeLabel } from "./sky";
import type { TimeMode } from "./sky";
import { createProgressMarkers, glowTexture } from "./progress-markers";
import type { SceneProgress } from "./progress-markers";
import { createAmbientLife } from "./ambient-life";

export type { TimeMode } from "./sky";
export type { SceneProgress, PlaceState } from "./progress-markers";
export type WorldAmbience = { mode: TimeMode; hour: number; night: number; label: string; district: DistrictId; calm: boolean };

export type { MissionRoomReplay } from "./sites";
export type SceneKind = "city" | "depot" | "mission";
export type Weather = "clear" | "rain" | "snow";
export type CityCamera = {
  district: DistrictId; portrait: boolean; x: number; y: number; z: number;
  angle: number; pitch: number; zoom: number; width: number;
};

export type WorldControls = {
  remember: () => CityCamera;
  restore: (position: CityCamera) => void;
  setWeather: (mode: Weather) => void;
  pan: (dx: number, dy: number) => void;
  zoom: (factor: number) => void;
  reset: () => void;
  rotate: () => void;
  focusDistrict: (id: DistrictId) => void;
  focusOliveStreet: () => void;
  setWorkload: (hours: number) => void;
  /**
   * Depot and rooms with a front desk (the school): the waiting line, ✓ walk-outs, "!" callbacks on the bench with its
   * lamp, and an optional held person. `frame: true` moves the camera onto the desk and bench on phones.
   */
  setRoomReaction: (state: import("./room-reactions").RoomReaction | null) => void;
  /** Any room: a ✓ ("passed") or "!" ("failed") badge over a station or its person; null clears it. Returns false if the room has no such station. */
  setStationOutcome: (stationId: string, outcome: import("./room-reactions").StationOutcome) => boolean;
  /** @deprecated Use setRoomReaction. */
  setShiftScene: (state: import("./room-reactions").RoomReaction | null) => void;
  setAssignmentComplete: (complete: boolean) => void;
  setMissionReplay: (replay: MissionRoomReplay | null, preview?: HTMLCanvasElement | null) => void;
  refreshMarkers: () => void;
  /** Re-frame a framed move for what the work box now covers (the scene's `data-covered`, set by world-scene.tsx). */
  refit: () => void;
  select: (id: string | null, fromMarker?: boolean) => void;
  /** City only: reflect saved learner progress on buildings and the skyline. */
  setProgress: (progress: SceneProgress) => void;
  /** City only: follow local time ("auto") or hold a preset light. */
  setTimeMode: (mode: TimeMode) => void;
  /** Ease the world into a quieter state while a panel or dialog holds the learner's attention. */
  setCalm: (calm: boolean) => void;
  ambience: () => WorldAmbience;
  dispose: () => void;
};

const toneMapping = THREE.NeutralToneMapping;

type MapPointer = { x: number; y: number; startX: number; startY: number; type: string; marker: HTMLButtonElement | null };
type Pinch = { x: number; y: number; span: number };

/** Phones, tablets and small or low-core machines get fewer particles, no flock and a smaller shadow map. */
function lowPowerDevice() {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return window.matchMedia("(pointer: coarse)").matches || (navigator.hardwareConcurrency || 8) <= 4 || memory <= 4 ||
    window.innerWidth < 700;
}

/** Longest the first view waits on its art after the first frame is drawn (ms). */
const firstViewWait = 1500;

export type RoomFactory = (kit: ModelKit, scene: THREE.Scene, onArt: (state: "ready" | "fallback") => void) => Environment;

export function mountWorld(
  host: HTMLElement,
  kind: SceneKind,
  initialDistrict: DistrictId,
  getMarkers: () => Map<string, HTMLButtonElement>,
  onSelect: (id: string, action?: "talk") => void,
  onContextState: (available: boolean) => void,
  missionRoom?: MissionRoom,
  onFirstView?: () => void,
  buildRoom?: RoomFactory,
): WorldControls {
  const city = kind === "city";
  const depot = kind === "depot";
  const atmosphere = kind === "mission" ? roomAtmosphere(missionRoom?.kind ?? "office") : undefined;
  const canvasRenderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const canvas = canvasRenderer.domElement;
  const inputSurface = host.parentElement ?? host;
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "world-canvas";
  canvasRenderer.outputColorSpace = THREE.SRGBColorSpace;
  canvasRenderer.toneMapping = toneMapping;
  const lowPower = lowPowerDevice();
  canvasRenderer.toneMappingExposure = city ? 1.04 : atmosphere ? 1.03 : 1.07;
  canvasRenderer.shadowMap.enabled = true;
  // Shadows are re-rendered on demand everywhere: the city when the light or view moves far enough, rooms when their
  // people move (at a reduced rate, since the room itself never changes).
  canvasRenderer.shadowMap.autoUpdate = false;
  canvasRenderer.shadowMap.type = THREE.PCFShadowMap;
  host.append(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#a4bd70");
  const ambient = new THREE.HemisphereLight(atmosphere?.sky ?? "#fff4de", atmosphere?.shade ?? "#90a28a", atmosphere ? 1.50 : 1.62);
  const sun = new THREE.DirectionalLight(atmosphere?.sky ?? "#ffe9c7", atmosphere ? 1.94 : 2.48);
  const bounce = new THREE.DirectionalLight("#c4e3ff", atmosphere ? .67 : .54);
  sun.position.set(-28, 42, 19);
  bounce.position.set(24, 16, -25);
  if (city) lightCity(scene, ambient, sun);
  const sunOffset = sun.position.clone();
  const sunBase = sun.position.clone();
  function setDistrictLight(district: DistrictId) {
    const northFacing = district === "delmar" || district === "forest-park";
    if (district === "riverfront") {
      sunBase.set(-42, 36, -22);
      sun.color.set("#ffd2a5");
    } else {
      sunBase.set(-37, 44, northFacing ? -36 : 29);
      sun.color.set(northFacing ? "#ffdeb3" : "#ffdcaa");
    }
    sunOffset.copy(sunBase);
    skyHour = NaN;
    shadowsDirty = true;
  }
  sun.castShadow = true;
  const shadowSize = city ? 38 : 16;
  sun.shadow.camera.left = -shadowSize;
  sun.shadow.camera.right = shadowSize;
  sun.shadow.camera.top = shadowSize;
  sun.shadow.camera.bottom = -shadowSize;
  sun.shadow.camera.far = 115;
  sun.shadow.mapSize.setScalar(lowPower ? 1024 : 2048);
  sun.shadow.normalBias = .026;
  sun.shadow.bias = -.00031;
  sun.shadow.radius = city ? 2.7 : 2.1;
  scene.add(ambient, sun, sun.target);
  if (!city) scene.add(bounce);

  const kit = new ModelKit(city);
  // Both device tiers use the same characters. Only geometry density, crowds and small props vary.
  kit.lean = lowPower;
  kit.people.onReady = () => invalidate();
  if (city) {
    // All moving actors' contact shadows share one instanced draw, re-placed after world matrices update.
    scene.add(kit.actorShadowLayer);
    scene.onBeforeRender = () => kit.syncActorShadows(scene);
  }
  let dirty = true;
  let shadowsDirty = true;
  // Time of day (city only). One curve drives sun, sky, fog, exposure and window glow.
  const sky = createSkyState();
  let timeMode: TimeMode = "auto";
  let weather: Weather = "clear";
  const clockStart = performance.now();
  const startHour = localHour();
  let shownHour = startHour;
  let skyHour = NaN;
  const lastShadowSun = new THREE.Vector3();
  let calm = false;
  let fxTime = 0;
  if (city) setDistrictLight(initialDistrict);
  let ready = false;
  let frameId = 0;
  let contextLost = false;
  function schedule() {
    if (ready && !frameId && !contextLost && !document.hidden) frameId = requestAnimationFrame(frame);
  }

  function invalidate(shadow = false) {
    dirty = true;
    shadowsDirty ||= shadow;
    schedule();
  }
  const artKey = city ? "oliveArt" : "depotArt";
  if (kind !== "mission") host.dataset[artKey] = "loading";
  // The first view is held back until it is worth showing: a real frame with the scene's own art in it, rather than an
  // empty canvas or placeholder shapes that models replace a moment later. Rooms have no separate art to wait for.
  let artSettled = kind === "mission";
  let compiling = 0;
  let firstFrameAt: number | null = null;
  let viewShown = false;
  const onArtState = (state: "ready" | "fallback") => {
    host.dataset[artKey] = state;
    artSettled = true;
    invalidate(true);
  };
  const fx = createWorldFx();
  let fxDirty = city;
  const environment = city ? buildCity(kit, scene, (state) => {
    fxDirty = city;
    onArtState(state);
  }, () => {
    fxDirty = true;
    invalidate(true);
  })
    : buildRoom!(kit, scene, onArtState);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, city ? 10 : .05, city ? 166 : 240);
  const ray = new THREE.Raycaster();
  const worldHit = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const occluderBounds = new THREE.Box3();
  const occluderHit = new THREE.Vector3();
  let portrait = host.clientWidth / Math.max(1, host.clientHeight) < .72;
  const startDistrict = districtCamera(initialDistrict, portrait);
  let district = initialDistrict;
  const target = new THREE.Vector3(city ? startDistrict.x : 0, city ? startDistrict.y : kind === "mission" ? .72 : .43, city ? startDistrict.z : .25);
  const cameraTarget = target.clone();
  const pointerPosition = new THREE.Vector2();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let widthMinimum = city ? startDistrict.width : kind === "mission" ? 19.5 : 21.5;
  const heightMinimum = city ? 35.5 : kind === "mission" ? 16.85 : 16.2;
  let pitch = city ? startDistrict.pitch : .695;
  let desiredPitch = pitch;
  const radius = 78;
  let desiredAngle = city ? startDistrict.angle : .78;
  let angle = desiredAngle;
  let desiredZoom = city ? startDistrict.zoom : 1;
  let zoom = desiredZoom;
  let beforePlace: CityCamera | undefined;
  let framing: "district" | "olive" | "place" | "free" = "district";
  let width = 0;
  let height = 0;
  let bufferDirty = true;
  let verticalSpan = heightMinimum;
  let selected: string | null = null;
  let missionReplay: MissionRoomReplay | null = null;
  let replayPreview: HTMLCanvasElement | null = null;
  let replayPreviewUntil = 0;
  let lastReplayPreview = 0;
  let capturedSettledReplay = false;
  let lastFrame = 0;
  let startTime: number | null = null;
  let lastActorTick = 0;
  let shadowTick = 0;
  const shadowCenter = new THREE.Vector2(Infinity, Infinity);
  let scale = 1;
  let frameCost = 0;
  let lastMovingFrame = 0;
  let slowFrames = 0;
  let quickFrames = 0;
  const coarsePointer = window.matchMedia("(pointer: coarse)");
  const pointers = new Map<number, MapPointer>();
  let gesturing = false;
  let directCamera = false;
  let pinch: Pinch | undefined;
  const markerOrigins = new Map<string, { x: number; y: number; visible: boolean }>();
  let restoreAt = 0;
  let markerSizes = new WeakMap<HTMLElement, { key: string; w: number; h: number }>();

  const outlineGeometry = new THREE.RingGeometry(.95, 1, 64).rotateX(-Math.PI / 2);
  const outlineMaterial = new THREE.MeshBasicMaterial({ color: "#ffdf83", transparent: true, opacity: .78, depthWrite: false });
  const outline = new THREE.Mesh(outlineGeometry, outlineMaterial);
  outline.visible = false;
  outline.renderOrder = 2;
  scene.add(outline);
  const markers = city ? createProgressMarkers(scene, environment.landmarks, fx) : null;
  // Warm pools of light under street lamps after dark: one additive instanced decal for the whole city.
  const poolMap = city ? glowTexture() : null;
  const poolGeometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const poolMaterial = new THREE.MeshBasicMaterial({ map: poolMap, color: "#ffb866", transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  const pools = city ? new THREE.InstancedMesh(poolGeometry, poolMaterial, 640) : null;
  if (pools) {
    pools.count = 0;
    pools.frustumCulled = false;
    pools.visible = false;
    pools.renderOrder = 1;
    scene.add(pools);
  }
  const poolMatrix = new THREE.Matrix4();
  // Wider storefront spill and a soft halo at glass height, with one instanced pass per layer.
  const shops = [
    [35.86, .10, 15.58, 6.9], [32.56, .11, 15.6, 3.1], [33.9, .64, -3.55, 6.2],
    [49.2, .14, -3.53, 7.6], [54.75, .14, -3.52, 4.55], [-14.3, .13, 11.94, 5.2],
    [-9.65, .14, 19.94, 4.1], [-105.95, .16, -44.3, 7.5], [-126.25, .16, -44.6, 5.4],
  ];
  const haloGeometry = new THREE.PlaneGeometry(1, 1);
  const haloMaterial = poolMaterial.clone();
  const halos = city ? new THREE.InstancedMesh(haloGeometry, haloMaterial, shops.length) : null;
  if (halos && pools) {
    shops.forEach(([x, y, z, w], i) => {
      pools.setMatrixAt(i, poolMatrix.makeScale(w * 1.42, 1, 4.75).setPosition(x, y, z));
      halos.setMatrixAt(i, poolMatrix.makeScale(w, 2.63, 1).setPosition(x, y + 1.1, z));
    });
    halos.visible = false;
    haloMaterial.side = THREE.DoubleSide;
    haloMaterial.forceSinglePass = true;
    pools.count = shops.length;
    scene.add(halos);
  }
  function syncPools() {
    if (!pools) return;
    const points = kit.lampPools;
    const count = Math.min(points.length + shops.length, 640);
    if (count === pools.count) return;
    for (let i = pools.count; i < count; i++) {
      const { x, y, z } = points[i - shops.length];
      pools.setMatrixAt(i, poolMatrix.makeScale(3.6, 1, 3.6).setPosition(x, y + .045, z));
    }
    pools.count = count;
    pools.instanceMatrix.needsUpdate = true;
  }
  const life = city ? createAmbientLife(scene, { birds: lowPower ? 0 : 12, leaves: lowPower ? 10 : 34 }) : null;
  const flockFocus = (id: DistrictId, immediate = false) => {
    const view = districtCamera(id, false);
    life?.setFlockCenter(view.x - 3, view.z - 4, immediate);
  };
  flockFocus(initialDistrict, true);

  function currentHour(now: number) {
    if (timeMode !== "auto") return presetHours[timeMode];
    return reducedMotion.matches ? startHour : startHour + (now - clockStart) / 1000 / realSecondsPerWorldHour;
  }

  function applySky(hour: number) {
    sampleSky(hour, sky);
    (scene.background as THREE.Color).copy(sky.background);
    (scene.fog as THREE.Fog).color.copy(sky.fog);
    ambient.color.copy(sky.sky);
    ambient.groundColor.copy(sky.ground);
    ambient.intensity = sky.ambient;
    sun.color.copy(sky.sun);
    sun.intensity = sky.sunIntensity;
    sun.shadow.intensity = sky.shadow;
    canvasRenderer.toneMappingExposure = sky.exposure;
    orientSun(sunBase, sky, sunOffset);
    fx.uniforms.fxNight.value = sky.night;
    fx.uniforms.fxOccupancy.value = sky.occupancy;
    markers?.setNight(sky.night);
    poolMaterial.opacity = THREE.MathUtils.smoothstep(sky.night, .3, .95) * .5;
    if (pools) pools.visible = poolMaterial.opacity > .01;
    if (halos) halos.visible = poolMaterial.opacity > .01;
    haloMaterial.opacity = poolMaterial.opacity * .52;
    if (weather !== "clear") {
      const cloud = weather === "rain" ? .56 : .34;
      sun.intensity *= 1 - cloud;
      ambient.intensity *= 1 + cloud * .21;
      sun.shadow.intensity *= 1 - cloud;
      (scene.fog as THREE.Fog).color.lerp(ambient.color, .42);
    }
    // Shadows are re-rendered on demand; refresh them once the light has moved a visible amount.
    if (lastShadowSun.lengthSq() === 0 || lastShadowSun.angleTo(sunOffset) > .011) {
      lastShadowSun.copy(sunOffset);
      shadowsDirty = true;
    }
  }

  function updateSky(now: number, delta: number) {
    if (!city) return false;
    const target = currentHour(now);
    let step = ((target - shownHour) % 24 + 36) % 24 - 12;
    if (reducedMotion.matches || Math.abs(step) < .002) shownHour = target;
    else shownHour += step * Math.min(1, delta * 2.6);
    step = Math.abs(((shownHour - skyHour) % 24 + 36) % 24 - 12);
    if (!(step > .015) && !Number.isNaN(skyHour)) return false;
    skyHour = shownHour;
    applySky(shownHour);
    return true;
  }

  let infoLogged = 0;
  function logRenderInfo(reason: string) {
    if (process.env.NODE_ENV === "production") return;
    const { render, memory, programs } = canvasRenderer.info;
    const summary = { reason, calls: render.calls, triangles: render.triangles, geometries: memory.geometries,
      textures: memory.textures, programs: programs?.length ?? 0, lowPower };
    (window as Window & { __certcityRender?: typeof summary }).__certcityRender = summary;
    (window as Window & { __certcityWorld?: unknown }).__certcityWorld = { scene, renderer: canvasRenderer, camera };
    console.info("[CertCity scene]", summary);
  }

  function fitCamera() {
    const ratio = width / height;
    verticalSpan = Math.max(heightMinimum, widthMinimum / ratio);
    const halfHeight = verticalSpan / 2;
    camera.left = -halfHeight * ratio;
    camera.right = halfHeight * ratio;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    invalidate();
  }

  function sizeBuffer() {
    const density = Math.min(window.devicePixelRatio || 1, coarsePointer.matches ? 1.35 : 1.65);
    const ratio = Math.min(density, Math.sqrt(2600000 / (width * height))) * scale;
    canvasRenderer.setDrawingBufferSize(width, height, ratio);
  }

  function resize() {
    const nextWidth = Math.max(1, host.clientWidth);
    const nextHeight = Math.max(1, host.clientHeight);
    if (nextWidth === width && nextHeight === height) return;
    markerSizes = new WeakMap();
    width = nextWidth;
    height = nextHeight;
    bufferDirty = true;
    const nextPortrait = width / height < .72;
    if (portrait !== nextPortrait) {
      portrait = nextPortrait;
      if (city && framing === "district") frameDistrict();
      if (city && framing === "olive") frameOliveStreet();
    }
    if (city && framing === "place") framePlace();
    if (kind === "mission") widthMinimum = portrait ? 17.35 : 19.5;
    fitCamera();
    if (kind === "depot") frameReaction();
    if (kind === "mission" && (selected || framing === "district")) frameMissionStation();
  }

  // While a shift panel drives the room on a phone, the bottom sheet covers most of the screen: bring the desk, line
  // and bench up close in the strip above it. Returns whether it framed.
  let reactionFrame = false;
  let reactionFramed = false;
  function frameReaction() {
    const focus = environment.reactionFocus;
    const world = host.closest<HTMLElement>(".game-world");
    // A phone is the screen's width, not the canvas's: a mission's canvas runs on past the screen's right edge.
    const phone = kind === "mission" ? (world?.clientWidth ?? window.innerWidth) <= 700 : width <= 700;
    // Wider screens follow the move only in rooms that report where each one lands (the work sits beside the room there;
    // the canvas is widened so its centre is the middle of the free space, globals.css "Mission workspace").
    const follow = kind === "mission" && !!environment.followsReaction && !phone;
    reactionFramed = reactionFrame && !!focus && (phone || follow);
    if (!reactionFramed || !focus) return false;
    if (host.parentElement?.hasAttribute("data-docked")) {
      // Fit the person as well as the destination, including the short landscape
      // opening above a phone keyboard. The sheet is outside the drawing buffer.
      desiredZoom = phone ? 1.42 : Math.min(environment.reactionZoom ?? 1.2, 1.38);
      target.copy(focus);
      invalidate();
      return true;
    }
    if (follow) {
      desiredZoom = environment.reactionZoom ?? 1.55;
      target.copy(focus);
      invalidate();
      return true;
    }
    // Centre the focus in the strip between the top controls and the sheet (which can take up to 62% of the screen).
    // While a shift is open the depot's scene is taller than the screen and lifted above the sheet (globals.css);
    // read that from layout sizes, since the lift animates as a transform.
    const screen = world?.clientHeight ?? window.innerHeight;
    const lifted = Math.max(0, height - screen);
    const stripTop = 120;
    // A mission's work box says how much of the screen it covers right now (world-scene.tsx `data-covered`): after a
    // move it lowers to one line, and the room takes the space it frees, framed closer.
    const covered = kind === "mission" ? Number(host.parentElement?.dataset.covered) : NaN;
    const measured = Number.isFinite(covered) && covered > 0;
    const stripBottom = measured ? Math.max(stripTop + 96, screen - covered - 8) : Math.max(stripTop, screen * .38);
    // The usual strip (the box at its tallest) is about 190px; a taller one (the box lowered) frames closer, up to a third again.
    desiredZoom = kind !== "mission" ? 1.95 : measured
      ? 1.85 * Math.min(1.35, Math.max(1, Math.sqrt((stripBottom - stripTop) / 190)))
      : 1.85;
    // A measured strip holds the focus a little below its middle: people and props stand up from the point framed.
    const focusY = stripTop + (stripBottom - stripTop) * (measured ? .55 : .5) + lifted;
    const units = verticalSpan / height / desiredZoom;
    const vertical = (height / 2 - focusY) * units;
    // The canvas may run on past the screen's edge (the mission canvas does): centre on the screen, not the canvas.
    const hostBox = host.getBoundingClientRect();
    const worldBox = world?.getBoundingClientRect();
    const horizontal = kind === "mission" && worldBox
      ? (hostBox.left + width / 2 - (worldBox.left + worldBox.width / 2)) * units : 0;
    target.copy(focus);
    target.x += Math.cos(angle) * horizontal + Math.sin(angle) * Math.sin(pitch) * vertical;
    target.y -= Math.cos(pitch) * vertical;
    target.z += -Math.sin(angle) * horizontal + Math.cos(angle) * Math.sin(pitch) * vertical;
    invalidate();
    return true;
  }

  function frameMissionStation() {
    if (kind !== "mission" || frameReaction()) return;
    if (host.parentElement?.hasAttribute("data-docked")) {
      const bench = environment.landmarks.find(({ id }) => id === "work");
      target.set((bench?.anchor.x ?? 0) * .35, .75, (bench?.anchor.z ?? 0) * .35);
      desiredZoom = 1.1;
      invalidate();
      return;
    }
    const open = host.parentElement?.dataset.stationOpen === "true";
    const point = open ? environment.landmarks.find(({ id }) => id === selected) : undefined;
    if (!point) {
      const station = environment.landmarks.find(({ id }) => id === "work");
      const focalX = portrait && station ? station.anchor.x * .37 : 0;
      const focalZ = portrait && station ? station.anchor.z * .28 : 0;
      target.set(focalX, portrait ? -.38 : .84, .28 + focalZ);
      desiredZoom = 1;
    } else {
      const mobile = width <= 800;
      const panelWidth = mobile ? width : Math.min(width * .7, 1200);
      const units = verticalSpan / height;
      desiredZoom = mobile ? 1.55 : 1.35;
      const horizontal = mobile ? 0 : (panelWidth / 2 + 6) * units / desiredZoom;
      const vertical = mobile ? Math.max(56, height * .36) * units / desiredZoom : 0;
      target.copy(point.anchor);
      target.x += Math.cos(angle) * horizontal + Math.sin(angle) * Math.sin(pitch) * vertical;
      target.y -= Math.cos(pitch) * vertical;
      target.z += -Math.sin(angle) * horizontal + Math.cos(angle) * Math.sin(pitch) * vertical;
    }
    invalidate();
  }

  function remember(): CityCamera {
    return beforePlace ?? { district, portrait, x: target.x, y: target.y, z: target.z, angle: desiredAngle, pitch: desiredPitch, zoom: desiredZoom, width: widthMinimum };
  }

  function restore(position: CityCamera) {
    if (!city || position.district !== district || position.portrait !== portrait) return;
    framing = "free";
    target.set(position.x, position.y, position.z);
    desiredAngle = position.angle;
    desiredPitch = position.pitch;
    desiredZoom = position.zoom;
    widthMinimum = position.width;
    fitCamera();
    environment.cameraNear?.(target.x, target.z);
    invalidate(true);
  }

  function frameDistrict() {
    beforePlace = undefined;
    const view = districtCamera(district, portrait);
    framing = "district";
    target.set(view.x, view.y, view.z);
    widthMinimum = view.width;
    desiredAngle = view.angle + Math.round((angle - view.angle) / (Math.PI * 2)) * Math.PI * 2;
    desiredZoom = view.zoom;
    desiredPitch = view.pitch;
    fitCamera();
  }

  function frameOliveStreet() {
    framing = "olive";
    const view = districtCamera("downtown", portrait);
    target.set(portrait ? 42 : 43.6, portrait ? 2.1 : 2.65, portrait ? 1.3 : 2.6);
    desiredAngle = view.angle + Math.round((angle - view.angle) / (Math.PI * 2)) * Math.PI * 2;
    desiredZoom = portrait ? 1.12 : 1.37;
    desiredPitch = portrait ? .46 : .38;
    widthMinimum = portrait ? 30 : 36;
    fitCamera();
  }

  function framePlace() {
    const site = environment.landmarks.find(({ id }) => id === selected);
    if (!site) return;
    framing = "place";
    const panel = host.closest(".game-world")?.querySelector(".inspection-panel")?.getBoundingClientRect();
    const bounds = host.getBoundingClientRect();
    const sheet = width <= 700;
    const coveredX = !sheet && panel ? Math.min(width * .55, bounds.right - panel.left) : 0;
    const topInset = sheet ? Math.min(68, height * .13) : 0;
    const coveredY = sheet && panel ? Math.min(height * .65, bounds.bottom - panel.top) : 0;
    const cafe = site.id === "olive-cafe";
    const view = districtCamera(district, false);
    const yaw = cafe ? -.61 : site.entranceFacing === 1 ? -.34 : site.entranceFacing === -1 ? 2.83 : view.angle;
    desiredPitch = cafe ? .45 : Math.min(.64, view.pitch);
    desiredAngle = yaw + Math.round((angle - yaw) / (2 * Math.PI)) * 2 * Math.PI;
    widthMinimum = 16;
    fitCamera();
    const size = site.bounds.getSize(new THREE.Vector3());
    const horizontal = Math.abs(Math.cos(yaw)) * size.x + Math.abs(Math.sin(yaw)) * size.z;
    const vertical = Math.cos(desiredPitch) * size.y + Math.sin(desiredPitch) *
      (Math.abs(Math.sin(yaw)) * size.x + Math.abs(Math.cos(yaw)) * size.z);
    const pixels = .77 * Math.min((width - coveredX) / horizontal, (height - coveredY - topInset) / vertical);
    desiredZoom = clampZoom(Math.min(cafe ? 2.98 : 2.8, pixels * verticalSpan / height));
    site.bounds.getCenter(target);
    if (cafe) target.set(sheet ? 35.85 : 36.45, 1.82, 13.1);
    // Move along the camera's right and down axes, keeping the building centred in the exposed viewport.
    const unit = verticalSpan / height / desiredZoom * .5;
    target.x += unit * (Math.cos(yaw) * coveredX + Math.sin(yaw) * Math.sin(desiredPitch) * (coveredY - topInset));
    target.z += unit * (-Math.sin(yaw) * coveredX + Math.cos(yaw) * Math.sin(desiredPitch) * (coveredY - topInset));
    target.y -= unit * Math.cos(desiredPitch) * (coveredY - topInset);
  }

  function pointCamera() {
    camera.position.set(
      cameraTarget.x + Math.sin(angle) * Math.cos(pitch) * radius,
      cameraTarget.y + Math.sin(pitch) * radius,
      cameraTarget.z + Math.cos(angle) * Math.cos(pitch) * radius,
    );
    camera.lookAt(cameraTarget);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function captureReplay(cameraChanged: boolean, now: number) {
    if (!missionReplay || !replayPreview?.isConnected || !canvas.width || !canvas.height) return;
    const settled = reducedMotion.matches || now >= replayPreviewUntil - 530;
    const finalCapture = settled && !capturedSettledReplay;
    if (!cameraChanged && replayPreview.dataset.live === "true" &&
      !finalCapture && (now > replayPreviewUntil || now - lastReplayPreview < 43)) return;
    const station = environment.landmarks.find(({ id }) => id === "work");
    const context = replayPreview.getContext("2d");
    if (!station || !context || !replayPreview.width || !replayPreview.height) return;
    projected.copy(station.anchor);
    projected.y -= .36;
    projected.project(camera);
    const ratio = replayPreview.width / replayPreview.height;
    const pixelRatio = canvasRenderer.getPixelRatio();
    const previewRatio = Math.min(2.15, Math.sqrt(1800000 / (width * height)));
    const sharpen = finalCapture && width <= 800 && previewRatio > pixelRatio;
    const updateShadows = canvasRenderer.shadowMap.autoUpdate;
    if (sharpen) {
      // The settled picture can be sharper than the moving view without raising ongoing phone GPU work.
      canvasRenderer.shadowMap.autoUpdate = false;
      canvasRenderer.setDrawingBufferSize(width, height, previewRatio);
      canvasRenderer.render(scene, camera);
    }
    try {
      const cropWidth = Math.min(canvas.width, canvas.height * ratio, canvas.height / verticalSpan * zoom * 5.35);
      const cropHeight = cropWidth / ratio;
      const x = THREE.MathUtils.clamp((projected.x + 1) * canvas.width * .5 - cropWidth / 2, 0, canvas.width - cropWidth);
      const y = THREE.MathUtils.clamp((1 - projected.y) * canvas.height * .5 - cropHeight * .51, 0, canvas.height - cropHeight);
      context.drawImage(canvas, x, y, cropWidth, cropHeight, 0, 0, replayPreview.width, replayPreview.height);
    } finally {
      if (sharpen) {
        canvasRenderer.setDrawingBufferSize(width, height, pixelRatio);
        canvasRenderer.render(scene, camera);
        canvasRenderer.shadowMap.autoUpdate = updateShadows;
      }
    }
    replayPreview.dataset.live = "true";
    lastReplayPreview = now;
    if (finalCapture) {
      capturedSettledReplay = true;
      replayPreviewUntil = now;
    }
  }

  function markerArea(origin: DOMRect) {
    const shell = host.closest(".game-world")?.parentElement;
    const hud = ".world-hud .wordmark, .world-hud .main-nav, .district-switcher, .city-route-actions, .city-utility-actions, .city-welcome, .city-next-assignment, .camera-hud, .inspection-panel";
    const openStation = kind === "mission" && host.parentElement?.dataset.stationOpen === "true";
    return [...(shell?.querySelectorAll(openStation ? hud : hud + ", .city-status-hud button, .building-work-dock") ?? [])]
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left - origin.left, top: rect.top - origin.top,
          right: rect.right - origin.left, bottom: rect.bottom - origin.top };
      }).filter((rect) => rect.right > rect.left && rect.bottom > rect.top);
  }

  function visibleAnchor({ anchor, streetAnchor, entranceFacing }: Landmark) {
    const facingStreet = !entranceFacing || Math.cos(angle) * entranceFacing > .13;
    return facingStreet && zoom >= .83 && streetAnchor ? streetAnchor : anchor;
  }

  /**
   * Places a panel has pinned to the room (`data-world-at="x,y,z"` inside the scene's marker layer, e.g. the cutting
   * table's places you take things to): each is moved to where its point is on screen, and hidden when it's off it.
   */
  function positionWorldSpots() {
    const spots = host.parentElement?.querySelectorAll<HTMLElement>("[data-world-at]");
    if (!spots?.length) return;
    for (const spot of spots) {
      const [x, y, z] = (spot.dataset.worldAt ?? "").split(",").map(Number);
      if (![x, y, z].every(Number.isFinite)) continue;
      projected.set(x, y, z).project(camera);
      const left = (projected.x + 1) * .5 * width, top = (1 - projected.y) * .5 * height;
      spot.style.setProperty("--spot-x", `${left}px`);
      spot.style.setProperty("--spot-y", `${top}px`);
      const off = projected.z > 1 || left < 0 || left > width || top < 0 || top > height;
      if (spot.dataset.off !== String(off)) spot.dataset.off = String(off);
    }
  }

  function positionMarkers() {
    positionWorldSpots();
    const elements = getMarkers();
    const compact = city && (width <= 700 || (height <= 500 && coarsePointer.matches));
    const origin = host.getBoundingClientRect();
    const obstructions = markerArea(origin);
    const candidates = [];
    for (const site of environment.landmarks) {
      const { id, anchor, bounds, streetAnchor } = site;
      const marker = elements.get(id);
      if (!marker) continue;
      if (city && framing === "place") { marker.hidden = true; continue; }
      const activeAnchor = visibleAnchor(site);
      projected.copy(activeAnchor).project(camera);
      const y = (1 - projected.y) * .5 * height;
      if (activeAnchor === anchor && compact && y < Math.min(122, height * .29) && bounds.max.y - bounds.min.y > 7) {
        projected.copy(anchor).setY(bounds.min.y + 4.5).project(camera);
      }
      const x = (projected.x + 1) * .5 * width;
      const labelY = (1 - projected.y) * .5 * height;
      markerOrigins.set(id, { x, y: labelY, visible: false });
      marker.style.setProperty("--marker-x", `${x}px`);
      marker.style.setProperty("--marker-y", `${labelY}px`);
      if (x < 12 || x > width - 12 || labelY < 12 || labelY > height + 35) {
        marker.hidden = true;
        continue;
      }
      const local = Math.hypot(activeAnchor.x - cameraTarget.x, activeAnchor.z - cameraTarget.z);
      const comfortablyInFrame = x > 70 && x < width - 70;
      const nearby = marker.dataset.nearby === "true";
      const label = id === selected || (nearby && (zoom > 1.18 || local < (compact ? 15 : 23) || marker.dataset.assignment === "true") && (activeAnchor === streetAnchor ? comfortablyInFrame || !compact
        : !compact || (comfortablyInFrame && local < 16)));
      if (city && marker.dataset.label !== String(label)) marker.dataset.label = String(label);
      if (marker.hidden) marker.hidden = false;
      candidates.push({ id, marker, x, y: labelY, priority: id === selected ? -100
        : local - (marker.dataset.assignment === "true" ? 10 : activeAnchor === streetAnchor ? 8 : 0) });
    }
    for (const { id, anchor } of environment.conversations ?? []) {
      const marker = elements.get(`talk:${id}`);
      if (!marker) continue;
      marker.hidden = true;
      if (zoom < .86) continue;
      projected.copy(anchor).project(camera);
      const x = (projected.x + 1) * .5 * width;
      const y = (1 - projected.y) * .5 * height;
      if (x < 34 || x > width - 34 || y < 60 || y > height) continue;
      pointerPosition.set(projected.x, projected.y);
      ray.setFromCamera(pointerPosition, camera);
      // Test the space just above the character so the marker respects facades and trees.
      if (occluded(ray.ray.origin.distanceTo(anchor))) continue;
      marker.style.setProperty("--marker-x", `${x}px`);
      marker.style.setProperty("--marker-y", `${y}px`);
      marker.hidden = false;
      candidates.push({ id: `talk:${id}`, marker, x, y, priority: -32 });
    }
    const shown = [...obstructions];
    const bounds = candidates.map((candidate) => {
      const { marker } = candidate;
      const key = marker.dataset.label + "/" + marker.getAttribute("aria-pressed") + "/" + marker.textContent;
      let size = markerSizes.get(marker);
      if (!size || size.key !== key || !size.w) {
        size = { key, w: marker.offsetWidth, h: marker.offsetHeight };
        markerSizes.set(marker, size);
      }
      return { ...candidate, w: size.w, h: size.h };
    });
    for (const candidate of bounds.sort((a, b) => a.priority - b.priority)) {
      const { id, marker, x, y, w, h } = candidate;
      const offsets = compact && id === "olive-library" ? [0, -47, -66]
        : city && (id === selected || id === "park-pacific" || (compact && (id === "gateway-arch" || y < 135))) ? [0, 46, 72] : [0];
      const rect = offsets.map((offset) => ({
        y: y + offset, left: x - w / 2, right: x + w / 2, top: y + offset - 1.18 * h, bottom: y + offset - .18 * h + 5,
      })).find(({ left, right, top, bottom }) => left >= 4 && right <= width - 4 && top >= 4 && bottom <= height - 4 &&
        !shown.some((other) => right + 4 > other.left && left - 4 < other.right &&
          bottom + 3 > other.top && top - 3 < other.bottom));
      marker.hidden = !rect;
      if (rect) {
        if (rect.y !== y) marker.style.setProperty("--marker-y", `${rect.y}px`);
        shown.push(rect);
        markerOrigins.set(id, { x, y: rect.y, visible: true });
      }
    }
  }

  function frame(now: number) {
    frameId = 0;
    applyPinch();
    if (startTime === null) startTime = now;
    const sinceFrame = now - lastFrame;
    const delta = lastFrame ? Math.min(sinceFrame / 1000, .06) : 1 / 60;
    lastFrame = now;
    const elapsed = (now - startTime) / 1000;
    const ease = directCamera || reducedMotion.matches ? 1 : 1 - Math.exp(-delta * 15);
    const moving = directCamera || Math.abs(zoom - desiredZoom) > .0003 || Math.abs(angle - desiredAngle) > .0003
      || Math.abs(pitch - desiredPitch) > .0003 || cameraTarget.distanceToSquared(target) > .00002;
    directCamera = false;
    if (moving) {
      cameraTarget.lerp(target, ease);
      zoom = THREE.MathUtils.lerp(zoom, desiredZoom, ease);
      angle = THREE.MathUtils.lerp(angle, desiredAngle, ease);
      pitch = THREE.MathUtils.lerp(pitch, desiredPitch, ease);
    }
    if (city && moving) restoreAt = now + 180;
    if (city && scale < 1 && (reducedMotion.matches || (!moving && now >= restoreAt))) {
      scale = 1;
      dirty = bufferDirty = true;
    }
    if (city && !reducedMotion.matches) {
      if (moving && lastMovingFrame) adaptResolution(now - lastMovingFrame);
      else if (!moving && lastMovingFrame) frameCost = slowFrames = quickFrames = 0;
      lastMovingFrame = moving ? now : 0;
    }
    // Calm mode pauses decorative motion; mission rooms keep animating because their replays are part of the lesson.
    const tickInterval = city ? (lowPower ? 1000 / 30 : 1000 / 60) : coarsePointer.matches ? 44 : 31;
    const animate = !reducedMotion.matches && (!calm || kind === "mission") && now - lastActorTick >= tickInterval - 1;
    if (moving) environment.cameraNear?.(cameraTarget.x, cameraTarget.z);
    if (fxDirty) {
      fxDirty = false;
      fx.patchScene(scene);
      syncPools();
    }
    if (updateSky(now, delta)) dirty = true;
    if (animate) {
      environment.update(elapsed);
      fxTime += Math.min(now - lastActorTick, 100) / 1000;
      fx.uniforms.fxTime.value = fxTime;
      markers?.update(fxTime);
      life?.update(fxTime, cameraTarget, sky.night);
      lastActorTick = now;
    }
    if (dirty || moving || animate) {
      // Resizing clears the canvas. Apply it in the same frame as the replacement draw.
      if (bufferDirty) {
        sizeBuffer();
        bufferDirty = false;
      }
      if (city && (shadowsDirty || (shadowCenter.x - cameraTarget.x) ** 2 + (shadowCenter.y - cameraTarget.z) ** 2 > 49)) {
        shadowCenter.set(Math.round(cameraTarget.x), Math.round(cameraTarget.z));
        sun.target.position.set(shadowCenter.x, 0, shadowCenter.y);
        sun.position.copy(sun.target.position).add(sunOffset);
        canvasRenderer.shadowMap.needsUpdate = true;
        shadowsDirty = false;
      } else if (!city && (shadowsDirty || (animate && ++shadowTick % (lowPower ? 3 : 2) === 0))) {
        canvasRenderer.shadowMap.needsUpdate = true;
        shadowsDirty = false;
      }
      const cameraChanged = dirty || moving;
      if (cameraChanged) {
        pointCamera();
        if (city) {
          const fog = scene.fog as THREE.Fog;
          const near = THREE.MathUtils.smoothstep(zoom, .8, 2.7);
          fog.near = 84 - 9 * near - (weather === "clear" ? 0 : 12);
          fog.far = 140 - 21 * near - (weather === "clear" ? 0 : 19);
          environment.detail?.(height * zoom / verticalSpan, cameraTarget.x, cameraTarget.z);
        }
        positionMarkers();
      } else if (animate && environment.followsResidents) positionMarkers();
      const poseTime = animate ? elapsed : lastActorTick ? (lastActorTick - startTime) / 1000 : 0;
      const density = coarsePointer.matches ? Math.min(1.35, window.devicePixelRatio || 1) : 1;
      kit.tickPeople(poseTime, camera, height * density * zoom / verticalSpan);
      dirty = false;
      canvasRenderer.render(scene, camera);
      captureReplay(cameraChanged, now);
      if (!viewShown) {
        if (firstFrameAt === null) {
          firstFrameAt = now;
          // Art that is slow or never arrives must not keep the city hidden: show what is there after a moment.
          window.setTimeout(() => invalidate(), firstViewWait + 20);
        }
        if ((artSettled && kit.people.ready && !compiling) || now - firstFrameAt >= firstViewWait) {
          viewShown = true;
          onFirstView?.();
        }
      }
      if (infoLogged < 2 && host.dataset[artKey] !== "loading" && elapsed > 2 + infoLogged * 6) {
        infoLogged++;
        logRenderInfo(infoLogged === 1 ? "ready" : "settled");
      }
    }
    if (moving || !reducedMotion.matches || dirty) schedule();
  }

  function adaptResolution(milliseconds: number) {
    frameCost = frameCost ? frameCost * .88 + milliseconds * .12 : milliseconds;
    slowFrames = frameCost > 24 ? slowFrames + 1 : 0;
    quickFrames = frameCost < 19 ? quickFrames + 1 : 0;
    const next = slowFrames >= 16 ? Math.max(.64, scale - .12)
      : quickFrames >= 55 ? Math.min(1, scale + .08) : scale;
    if (next !== scale) {
      scale = next;
      slowFrames = quickFrames = 0;
      bufferDirty = true;
    }
  }

  function hitTest(x: number, y: number): { href: string } | { id: string; action?: "talk" } | undefined {
    const bounds = canvas.getBoundingClientRect();
    if (x < bounds.left || x >= bounds.right || y < bounds.top || y >= bounds.bottom) return;
    pointerPosition.set((x - bounds.left) / bounds.width * 2 - 1, 1 - (y - bounds.top) / bounds.height * 2);
    ray.setFromCamera(pointerPosition, camera);
    const href = hitLink();
    if (href) return { href };
    for (const conversation of environment.conversations ?? []) {
      const hit = ray.ray.intersectBox(conversation.bounds, worldHit);
      if (hit && !occluded(hit.distanceTo(ray.ray.origin))) return { id: conversation.id, action: "talk" };
    }
    let match: string | undefined;
    let distance = Infinity;
    for (const site of environment.landmarks) {
      if (!ray.ray.intersectBox(site.bounds, worldHit)) continue;
      const hit = site.surface ? ray.intersectObject(site.surface, false)[0] : null;
      if (site.surface && !hit) continue;
      const to = (hit?.point ?? worldHit).distanceToSquared(ray.ray.origin);
      if (to < distance) {
        match = site.id;
        distance = to;
      }
    }
    if (match) return { id: match };
  }

  function hitLink() {
    let href: string | undefined;
    let distance = Infinity;
    for (const link of environment.links ?? []) {
      const hit = ray.intersectObject(link.surface, false)[0];
      if (hit && hit.distance < distance) {
        href = link.href;
        distance = hit.distance;
      }
    }
    if (!href) return;

    if (!occluded(distance)) return href;
  }

  function occluded(distance: number) {
    ray.far = distance - .001;
    let blocked = false;
    scene.traverseVisible((object) => {
      if (blocked || !(object instanceof THREE.Mesh)) return;
      const material = object.material;
      const opaque = (part: THREE.Material) => part.visible && part.depthWrite;
      if (Array.isArray(material) ? !material.some(opaque) : !opaque(material)) return;
      if (!(object instanceof THREE.SkinnedMesh)) {
        const geometry = object instanceof THREE.InstancedMesh || object instanceof THREE.BatchedMesh ? object : object.geometry;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        occluderBounds.copy(geometry.boundingBox!).applyMatrix4(object.matrixWorld);
        if (!occluderBounds.containsPoint(ray.ray.origin)) {
          const entry = ray.ray.intersectBox(occluderBounds, occluderHit);
          if (!entry || entry.distanceToSquared(ray.ray.origin) > ray.far * ray.far) return;
        }
      }
      blocked = ray.intersectObject(object, false).length > 0;
    });
    ray.far = Infinity;
    return blocked;
  }

  function clampZoom(value: number) {
    return THREE.MathUtils.clamp(value, city ? .68 : .74, city ? 3.5 : 2.8);
  }

  function setZoom(factor: number) {
    framing = "free";
    desiredZoom = clampZoom(desiredZoom * factor);
    invalidate();
  }

  function beginGesture() {
    // Start at the visible camera, including when a control-driven move is still easing.
    gesturing = true;
    framing = "free";
    target.copy(cameraTarget);
    desiredZoom = zoom;
    desiredAngle = angle;
    desiredPitch = pitch;
    canvas.style.cursor = "grabbing";
  }

  function panBy(dx: number, dy: number) {
    const units = verticalSpan / (desiredZoom * height);
    const horizontal = dx * units;
    const depth = dy * units / Math.sin(desiredPitch);
    const sinAngle = Math.sin(desiredAngle);
    const cosAngle = Math.cos(desiredAngle);
    target.x = THREE.MathUtils.clamp(target.x - horizontal * cosAngle - depth * sinAngle, city ? -202 : -12, city ? 153 : 12);
    target.z = THREE.MathUtils.clamp(target.z + horizontal * sinAngle - depth * cosAngle, city ? -130 : -12, city ? 106 : 12);
    directCamera = true;
  }

  function onDown(event: PointerEvent) {
    if (event.button !== 0 || !(event.target instanceof Element)) return;
    const marker = event.target.closest<HTMLButtonElement>(".world-markers .map-marker");
    if (event.target !== canvas && !marker) return;
    const first = pointers.values().next().value;
    if (first && (first.type !== "touch" || event.pointerType !== "touch")) return;
    const { clientX: x, clientY: y } = event;
    pointers.set(event.pointerId, { x, y, startX: x, startY: y, type: event.pointerType, marker });
    // Use the same capture target for gestures that start on the canvas or an overlaid marker.
    canvas.setPointerCapture(event.pointerId);
    if (pointers.size === 2) {
      if (!gesturing) beginGesture();
      pinch = samplePinch();
    }
  }

  function samplePinch(): Pinch | undefined {
    const [first, second] = pointers.values();
    if (!second) return;
    return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2,
      span: Math.max(5, Math.hypot(first.x - second.x, first.y - second.y)) };
  }

  function applyPinch() {
    if (!pinch) return;
    const next = samplePinch();
    if (!next || (next.x === pinch.x && next.y === pinch.y && next.span === pinch.span)) return;
    const previousZoom = desiredZoom;
    desiredZoom = clampZoom(previousZoom * next.span / pinch.span);
    const factor = desiredZoom / previousZoom;
    const bounds = canvas.getBoundingClientRect();
    const midpointX = pinch.x - (bounds.left + bounds.width / 2);
    const midpointY = pinch.y - (bounds.top + bounds.height / 2);
    // Keep the ground under the fingers as the pinch moves and changes scale.
    panBy(next.x - pinch.x + midpointX * (1 - factor), next.y - pinch.y + midpointY * (1 - factor));
    pinch = next;
  }

  function movePointer(pointer: MapPointer, x: number, y: number) {
    const dx = x - pointer.x;
    const dy = y - pointer.y;
    if (!dx && !dy) return;
    pointer.x = x;
    pointer.y = y;
    if (!gesturing) {
      const fromStartX = x - pointer.startX;
      const fromStartY = y - pointer.startY;
      if (Math.hypot(fromStartX, fromStartY) < (pointer.type === "touch" ? 6 : 4)) return;
      beginGesture();
      panBy(fromStartX, fromStartY);
    } else if (!pinch) panBy(dx, dy);
    schedule();
  }

  function onMove(event: PointerEvent) {
    const pointer = pointers.get(event.pointerId);
    if (pointer) {
      movePointer(pointer, event.clientX, event.clientY);
      return;
    }
    if (!pointers.size && event.target === canvas && event.pointerType === "mouse") {
      canvas.style.cursor = hitTest(event.clientX, event.clientY) ? "pointer" : "grab";
    }
  }

  function onUp(event: PointerEvent) {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    const released = event.type === "pointerup";
    if (released) movePointer(pointer, event.clientX, event.clientY);
    const tap = released && !gesturing;
    // Commit the last two-finger sample before changing which pointers are active.
    applyPinch();
    pointers.delete(event.pointerId);
    pinch = samplePinch();
    if (!pointers.size) endGesture();
    if (!tap) return;
    if (pointer.marker) {
      // Pointer capture routes the native click to the canvas. Forward taps to the original button.
      if (pointer.marker.contains(document.elementFromPoint(event.clientX, event.clientY))) pointer.marker.click();
      return;
    }
    const hit = hitTest(event.clientX, event.clientY);
    if (!hit) return;
    if ("href" in hit) window.open(hit.href, "_blank", "noopener,noreferrer");
    else {
      onSelect(hit.id, hit.action);
    }
  }

  function endGesture() {
    gesturing = false;
    pinch = undefined;
    canvas.style.cursor = "grab";
  }

  function cancelGesture() {
    for (const id of pointers.keys()) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    pointers.clear();
    endGesture();
  }

  function onWheel(event: WheelEvent) {
    event.preventDefault();
    setZoom(Math.exp(-THREE.MathUtils.clamp(event.deltaY, -90, 90) * .0021));
  }

  function onLost(event: Event) {
    event.preventDefault();
    cancelAnimationFrame(frameId);
    frameId = 0;
    contextLost = true;
    cancelGesture();
    if (replayPreview) delete replayPreview.dataset.live;
    onContextState(false);
  }

  function onRestored() {
    if (!contextLost) return;
    contextLost = false;
    onContextState(true);
    invalidate(true);
  }

  function onVisibility() {
    if (reducedMotion.matches && missionReplay) environment.setMissionReplay?.(missionReplay, true);
    if (document.hidden) {
      cancelAnimationFrame(frameId);
      frameId = 0;
      lastFrame = 0;
      lastMovingFrame = frameCost = slowFrames = quickFrames = 0;
      cancelGesture();
    } else invalidate();
  }

  const observer = new ResizeObserver(resize);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("blur", cancelGesture);
  reducedMotion.addEventListener("change", onVisibility);
  observer.observe(host);
  inputSurface.addEventListener("pointerdown", onDown);
  inputSurface.addEventListener("pointermove", onMove);
  inputSurface.addEventListener("pointerup", onUp);
  inputSurface.addEventListener("pointercancel", onUp);
  inputSurface.addEventListener("lostpointercapture", onUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  resize();
  pitch = desiredPitch;
  if (kind === "mission" && !reducedMotion.matches) {
    // Approach from the side door before settling on the work area.
    cameraTarget.copy(target).add(new THREE.Vector3(-2.8, -.26, 1.92));
    angle -= .15;
    zoom = 1.28;
  }
  environment.focusDistrict?.(initialDistrict);
  environment.cameraNear?.(target.x, target.z);
  environment.update(0);
  // Compile every shader before the first frame without blocking the main thread (KHR_parallel_shader_compile),
  // and do the same for art that arrives later, before it becomes visible.
  if (city) {
    fx.patchScene(scene);
    syncPools();
    fxDirty = false;
  }
  pointCamera();
  let disposed = false;
  const precompile = ({ child }: { child: THREE.Object3D }) => {
    // Wait for the code that added it to finish (it may still batch or hide parts) before hiding it to compile.
    if (ready) queueMicrotask(() => {
      if (disposed || child.parent !== scene || !child.visible) return;
      if (city) fx.patchScene(child);
      child.visible = false;
      compiling++;
      void canvasRenderer.compileAsync(child, camera, scene).catch(() => undefined).then(() => {
        compiling--;
        child.visible = true;
        invalidate(true);
      });
    });
  };
  const removeTicket = city ? undefined : deskTicket(scene, canvas,
    environment.landmarks.find(site => site.id === "work")?.anchor ?? new THREE.Vector3(), invalidate);
  scene.addEventListener("childadded", precompile);
  void canvasRenderer.compileAsync(scene, camera).catch(() => undefined).then(() => {
    if (disposed) return;
    ready = true;
    schedule();
  });

  function applyRoomReaction(state: import("./room-reactions").RoomReaction | null) {
    environment.setRoomReaction?.(state, reducedMotion.matches);
    const frame = !!state?.frame;
    // A room that reports where each move lands is re-framed on every move, not only when framing starts.
    if (frame && frame === reactionFrame && environment.followsReaction) {
      const wasFramed = reactionFramed;
      if (!frameReaction() && wasFramed && kind === "mission") frameMissionStation();
    }
    if (frame !== reactionFrame) {
      const wasFramed = reactionFramed;
      reactionFrame = frame;
      if (!frameReaction() && wasFramed) {
        if (kind === "mission") frameMissionStation();
        else {
          target.set(0, .43, .25);
          desiredZoom = 1;
        }
      }
    }
    invalidate(true);
  }

  return {
    remember, restore,
    pan(dx, dy) {
      framing = "free";
      panBy(dx, dy);
      invalidate();
    },
    zoom: setZoom,
    reset() {
      if (city) frameDistrict();
      else {
        desiredAngle = .78 + Math.round((angle - .78) / (Math.PI * 2)) * Math.PI * 2;
        if (kind === "mission") frameMissionStation();
        else {
          target.set(0, .43, .25);
          desiredZoom = 1;
        }
      }
      invalidate();
    },
    rotate() {
      framing = "free";
      desiredAngle += Math.PI / 2;
      invalidate();
    },
    focusDistrict(id) {
      if (!city) return;
      if (district !== id) {
        setDistrictLight(id);
        flockFocus(id);
      }
      if (district !== id) beforePlace = undefined;
      district = id;
      environment.focusDistrict?.(id);
      frameDistrict();
      invalidate();
    },
    focusOliveStreet() {
      if (!city) return;
      frameOliveStreet();
    },
    setWorkload(hours) {
      environment.setWorkload?.(hours);
      invalidate(true);
    },
    setRoomReaction: applyRoomReaction,
    setStationOutcome(stationId, outcome) {
      const shown = environment.setStationOutcome?.(stationId, outcome) ?? false;
      invalidate();
      return shown;
    },
    setShiftScene: applyRoomReaction,
    setAssignmentComplete(complete) {
      environment.setAssignmentComplete?.(complete);
      invalidate(true);
    },
    setMissionReplay(replay, preview = null) {
      if (!environment.setMissionReplay) return;
      if (replayPreview && (replayPreview !== preview || !replay)) delete replayPreview.dataset.live;
      if (replayPreview !== preview) capturedSettledReplay = false;
      replayPreview = preview;
      if (missionReplay?.kind !== replay?.kind || missionReplay?.token !== replay?.token) {
        missionReplay = replay;
        replayPreviewUntil = performance.now() + 1550;
        lastReplayPreview = 0;
        capturedSettledReplay = false;
        environment.setMissionReplay(replay, reducedMotion.matches);
      }
      invalidate(true);
    },
    refit() {
      if (kind === "mission") frameMissionStation();
      else if (kind === "depot") frameReaction();
    },
    refreshMarkers() {
      markerSizes = new WeakMap();
      if (city && framing === "place") framePlace();
      if (kind === "mission" && (selected || framing === "district")) frameMissionStation();
      invalidate();
    },
    select(id) {
      if (selected === id) {
        if (city && framing === "place") framePlace();
        return;
      }
      if (city && id && !selected) beforePlace = remember();
      selected = id;
      const site = environment.landmarks.find((landmark) => landmark.id === id);
      outline.visible = Boolean(site && !site.surface);
      if (kind === "mission") frameMissionStation();
      if (site) {
        outline.position.set(site.anchor.x, city ? .074 : .345, site.anchor.z);
        outline.scale.set((site.bounds.max.x - site.bounds.min.x) * .64, 1, (site.bounds.max.z - site.bounds.min.z) * .74);
        if (city) framePlace();
      } else if (city && !id && beforePlace) {
        const prior = beforePlace;
        beforePlace = undefined;
        if (prior.portrait === portrait && prior.district === district) restore(prior);
        else frameDistrict();
      } else if (city && framing === "place") frameDistrict();
      invalidate();
    },
    setProgress(progress) {
      if (markers?.set(progress)) {
        fxDirty = true;
        invalidate();
      }
    },
    setWeather(mode) {
      weather = mode;
      life?.setWeather(mode, cameraTarget);
      skyHour = NaN;
      invalidate(true);
    },
    setTimeMode(mode) {
      if (!city || mode === timeMode) return;
      timeMode = mode;
      invalidate(true);
    },
    setCalm(next) {
      if (calm === next) return;
      calm = next;
      markers?.setCalm(next);
      fx.uniforms.fxWind.value = next ? 0 : 1;
      canvas.style.transition = reducedMotion.matches ? "none" : "filter .7s ease";
      canvas.style.filter = next && !city ? "saturate(.58) brightness(.86) contrast(.94)" : "";
      invalidate();
    },
    ambience() {
      return { mode: timeMode, hour: ((shownHour % 24) + 24) % 24, night: sky.night, label: timeLabel(timeMode, shownHour), district, calm };
    },
    dispose() {
      ready = false;
      disposed = true;
      scene.removeEventListener("childadded", precompile);
      removeTicket?.();
      markers?.dispose();
      life?.dispose();
      halos?.dispose();
      pools?.dispose();
      haloGeometry.dispose();
      haloMaterial.dispose();
      poolGeometry.dispose();
      poolMaterial.dispose();
      poolMap?.dispose();
      if (replayPreview) delete replayPreview.dataset.live;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", cancelGesture);
      cancelGesture();
      reducedMotion.removeEventListener("change", onVisibility);
      inputSurface.removeEventListener("pointerdown", onDown);
      inputSurface.removeEventListener("pointermove", onMove);
      inputSurface.removeEventListener("pointerup", onUp);
      inputSurface.removeEventListener("pointercancel", onUp);
      inputSurface.removeEventListener("lostpointercapture", onUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      environment.dispose?.();
      kit.dispose();
      sun.shadow.dispose();
      outlineGeometry.dispose();
      outlineMaterial.dispose();
      canvasRenderer.dispose();
      canvasRenderer.forceContextLoss();
      canvas.remove();
    },
  };
}
