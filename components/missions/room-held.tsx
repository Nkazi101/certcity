"use client";

// Two things every room label of the mission kit shares (room-answers.tsx, and the desks' own tags made with the kit's
// `.place` / `.flagMarker` styles): the picked answer's place, held lit while its result is read, and keeping every label
// inside the screen and above the work sheet. Kept apart from room-answers.tsx so work-layouts.tsx can use both without
// importing the file that imports it.
import { MapPin } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { CSSProperties } from "react";
import css from "./work-layouts.module.css";

/** The mission room's marker layer, where places are pinned (lib/scene/renderer.ts positions anything `data-world-at`). */
export const roomLayer = () => typeof document === "undefined" ? null
  : document.querySelector<HTMLElement>('.world-scene[data-scene="mission"] .world-markers');

export type HeldPlace = { name: string; at: readonly [number, number, number]; side?: "up" | "down"; lift?: number };

let held: HeldPlace | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

/** Hold a picked answer's place (or nothing) for the result about to be read. */
export function holdPlace(place: HeldPlace | null) {
  if (held === place) return;
  held = place;
  listeners.forEach((listener) => listener());
}

/**
 * The picked answer's place, lit while its result is read (2026-12-07: the labels went with the answers, so a result's
 * "Watch the tray" pointed at an unlabelled room). TalkWork shows it during a result and lets it go on Continue.
 */
export function HeldPlaceLabel() {
  const place = useSyncExternalStore(subscribe, () => held, () => null);
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  useEffect(() => { setLayer(roomLayer()); }, []);
  if (!layer || !place) return null;
  return createPortal(<div className={css.place} data-world-at={place.at.join(",")} data-label data-open data-held data-side={place.side ?? "up"}
    style={{ "--lift": `${place.lift ?? 34}px` } as CSSProperties}>
    <span className={css.placeName}><MapPin size={13} aria-hidden="true" />{place.name}</span>
  </div>, layer);
}

// The room and the sheet lead to the same record. Use the same disclosure
// and focus target as the keyboard path so edits survive a trip into the room.
export function inspectRecord() {
  const desk = document.querySelector<HTMLElement>("[data-case-desk]:not([data-review])");
  const details = desk?.querySelector<HTMLDetailsElement>("[data-papers], [data-record] details.work-aid");
  const target = details?.querySelector("summary") ?? desk?.querySelector<HTMLElement>("[data-record]");
  if (!target) return;
  if (details) details.open = true;
  else target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "start" });
}

const margin = 8;
/** Room for the city's own controls along the top of the screen (on a phone, the city buttons; the renderer's strip
 *  starts at 120px there too), which labels must not slide under. */
const topRoom = () => window.innerWidth <= 700 ? 120 : margin;
let users = 0;
let stop: (() => void) | null = null;

type Box = { left: number; right: number; top: number; bottom: number };
const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Nudge each label in the room so it stays on screen with a margin, and above the work sheet where it covers the room
 *  from the bottom (world-scene.tsx's `data-covered`); then step apart any two that a nudge left on top of each other.
 *  The renderer places the point; the label slides from it. The room's own buttons (world-scene.tsx's "Talk to …" people
 *  and the station, `.map-marker`) follow the same rule: one sat half under the sheet's top in a stage-2 view. */
function clampAll(layer: HTMLElement) {
  const scene = layer.closest<HTMLElement>(".world-scene");
  const screen = (scene?.hasAttribute("data-docked") ? scene : scene?.parentElement ?? scene)?.getBoundingClientRect();
  if (!screen) return;
  const covered = Number(scene?.dataset.covered) || 0;
  const left = Math.max(0, screen.left) + margin, right = Math.min(window.innerWidth, screen.right) - margin;
  const caption = window.innerWidth <= 700 ? scene?.parentElement?.querySelector("[data-request]") : null;
  const top = Math.max(0, screen.top) + (scene?.hasAttribute("data-docked") ? 62 : topRoom());
  const bottom = Math.min(window.innerHeight, screen.bottom, caption?.getBoundingClientRect().top ?? Infinity) - covered - margin;
  // `button`: a room button, which slides itself (globals.css gives `.map-marker` no `translate` of its own).
  const placed: { spot: HTMLElement; was: readonly number[]; dx: number; dy: number; box: Box | null; button?: boolean }[] = [];
  // Where the thing would sit without its current nudge, and the nudge that brings it inside.
  const nudge = (rect: DOMRect, was: readonly number[]) => {
    const [x0, x1, y0, y1] = [rect.left - was[0], rect.right - was[0], rect.top - was[1], rect.bottom - was[1]];
    const dx = x0 < left ? left - x0 : x1 > right ? Math.max(left - x0, right - x1) : 0;
    const dy = y1 > bottom ? Math.max(top - y0, bottom - y1) : y0 < top ? top - y0 : 0;
    return { dx, dy, box: { left: x0 + dx, right: x1 + dx, top: y0 + dy, bottom: y1 + dy } as Box | null };
  };
  const offset = (element: HTMLElement) => [Number.parseFloat(element.style.getPropertyValue("--clamp-x")) || 0, Number.parseFloat(element.style.getPropertyValue("--clamp-y")) || 0];
  for (const button of layer.querySelectorAll<HTMLElement>(":scope > .map-marker")) {
    const was = offset(button);
    const rect = button.getBoundingClientRect();
    if (button.hidden || !rect.width) { placed.push({ spot: button, was, dx: 0, dy: 0, box: null, button: true }); continue; }
    placed.push({ spot: button, was, ...nudge(rect, was), button: true });
  }
  for (const spot of layer.querySelectorAll<HTMLElement>("[data-world-at]")) {
    const was = offset(spot);
    // A place with its card open (WorldWork) nudges its own card.
    if (spot.querySelector(`.${css.placeCard}`)) { placed.push({ spot, was, dx: 0, dy: 0, box: null }); continue; }
    const label = spot.querySelector<HTMLElement>(`:scope > .${css.placeName}, :scope > .${css.flagMarker}, :scope > .${css.placeMarker}`);
    const rect = label?.getBoundingClientRect();
    if (!rect || !rect.width || spot.dataset.off === "true") { placed.push({ spot, was, dx: 0, dy: 0, box: null }); continue; }
    placed.push({ spot, was, ...nudge(rect, was) });
  }
  // Only labels a nudge moved step aside, so labels the desk laid out by hand keep their places.
  const boxes = placed.filter(({ box }) => box).sort((a, b) => a.box!.top - b.box!.top);
  for (const [at, entry] of boxes.entries()) {
    if (!entry.dx && !entry.dy) continue;
    for (const other of boxes.slice(0, at).concat(boxes.slice(at + 1).filter(({ dx, dy }) => !dx && !dy))) {
      const a = entry.box!, b = other.box!;
      if (!overlaps(a, b)) continue;
      const height = a.bottom - a.top;
      const shift = b.bottom + 4 + height <= bottom ? b.bottom + 4 - a.top : b.top - 4 - height >= top ? b.top - 4 - height - a.top : 0;
      entry.dy += shift;
      entry.box = { ...a, top: a.top + shift, bottom: a.bottom + shift };
    }
  }
  // Keep the actionable labels first. An annotation can yield when the
  // available strip is too narrow. Its destination also appears in the sheet.
  const occupied: Box[] = [];
  for (const { spot, box } of [...boxes].sort((a, b) => Number(a.spot.hasAttribute("data-label")) - Number(b.spot.hasAttribute("data-label")))) {
    const secondary = spot.hasAttribute("data-label") && !spot.hasAttribute("data-open");
    const hide = secondary && (box!.bottom > bottom || occupied.some(other => overlaps(box!, other)));
    if (hide !== spot.hasAttribute("data-crowded")) spot.toggleAttribute("data-crowded", hide);
    if (!hide) occupied.push(box!);
  }
  for (const { spot, was, dx, dy, button } of placed) {
    const next = [Math.round(dx), Math.round(dy)];
    if (next[0] === Math.round(was[0]) && next[1] === Math.round(was[1])) continue;
    if (next[0] || next[1]) {
      spot.style.setProperty("--clamp-x", `${next[0]}px`);
      spot.style.setProperty("--clamp-y", `${next[1]}px`);
      if (button) spot.style.setProperty("translate", "var(--clamp-x) var(--clamp-y)");
    } else {
      spot.style.removeProperty("--clamp-x");
      spot.style.removeProperty("--clamp-y");
      if (button) spot.style.removeProperty("translate");
    }
  }
}

function start() {
  let layer: HTMLElement | null = null;
  let frame = 0;
  // Coalesce renderer writes. Discard only records made synchronously by our own
  // positioning pass: a rounded translate must never trigger another layout pass.
  const run = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!layer?.isConnected) { watch.disconnect(); attach(); }
    if (layer) { clampAll(layer); watch.takeRecords(); }
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(run); };
  const watch = new MutationObserver(queue);
  // The layer may mount after the box (or a new room's after the last): look again until it's there.
  function attach() {
    layer = roomLayer();
    if (!layer) return false;
    watch.observe(layer, { subtree: true, childList: true, attributes: true, attributeFilter: ["style", "data-off", "hidden", "data-open"] });
    const scene = layer.closest(".world-scene");
    if (scene) watch.observe(scene, { attributes: true, attributeFilter: ["data-covered", "data-docked", "style"] });
    queue();
    return true;
  }
  let retry = 0;
  if (!attach()) retry = window.setInterval(() => { if (attach()) window.clearInterval(retry); }, 500);
  window.addEventListener("resize", queue);
  return () => { watch.disconnect(); window.clearInterval(retry); cancelAnimationFrame(frame); window.removeEventListener("resize", queue); };
}

/** Keep the room's labels and buttons in view while this component is mounted (shared: one watcher however many ask).
 *  world-scene.tsx holds it for every mission room (`on`), so the people's buttons keep the rule with no desk open. */
export function useRoomLabelsInView(on = true) {
  useEffect(() => {
    if (!on) return;
    users += 1;
    if (users === 1) stop = start();
    return () => { users -= 1; if (!users) { stop?.(); stop = null; } };
  }, [on]);
}
