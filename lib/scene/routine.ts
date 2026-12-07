// A person's working day in a room: a loop of places they go, what they do there and for how long, walked at an
// ordinary pace (about 1.1 units a second, an easy indoor walk for a figure 1.4 units tall). The room can call someone
// away to a spot (a visitor at the counter, a colleague to talk to) and release them back to their round. The only
// stillness is someone seated at their desk; everyone else is walking, working, browsing or talking.
import * as THREE from "three";
import type { RoomResident } from "./mission-rooms";

export type Activity = "stand" | "work" | "type" | "browse" | "talk" | "sit" | "sitTalk";
export type Stop = {
  /** Where on the floor (x, z). */
  at: THREE.Vector2;
  /** What they turn to face while there. */
  face: THREE.Vector2;
  /** Waypoints on the way in, to walk around furniture. */
  via?: readonly THREE.Vector2[];
  activity: Activity;
  /** How long they stay, between these two numbers of seconds. */
  seconds: readonly [number, number];
  /** Seat height for sit and sitTalk. */
  seat?: number;
  /** Only go here when this says so (a chat at a colleague's desk only while they're at it); otherwise skip it. */
  when?: () => boolean;
};

const walkSpeed = 1.1;

export class Routine {
  private index: number;
  private path: THREE.Vector2[] = [];
  private until = 0;
  private override: Stop | null = null;
  private arrivedAt = 0;
  private random: () => number;

  constructor(private readonly actor: RoomResident, private readonly stops: readonly Stop[], start = 0, seed = 1) {
    let state = seed >>> 0 || 1;
    this.random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 2 ** 32; };
    this.index = start;
    const first = stops[start];
    actor.person.position.set(first.at.x, actor.person.position.y, first.at.y);
    this.until = this.dwell(first);
  }

  /** Where they are bound right now. */
  get stop(): Stop { return this.override ?? this.stops[this.index]; }
  /** True once they have arrived where they were sent (or at their current round stop). */
  get settled() { return this.path.length === 0; }
  /** How long they've been where they are. */
  since(clock: number) { return clock - this.arrivedAt; }

  /** Send them to a spot now and keep them there until released. Sending them to the same spot again does nothing. */
  send(stop: Stop) {
    if (this.override && this.override.at.equals(stop.at)) { this.override = stop; return; }
    this.override = stop;
    const body = this.actor.person;
    const here = Math.hypot(stop.at.x - body.position.x, stop.at.y - body.position.z) < .15;
    // Already there (sent to the desk they're sitting at): stay put; otherwise walk over, round furniture if far.
    this.path = here ? [] : [...(stop.via ?? []).map((point) => point.clone()), stop.at.clone()];
  }
  /** Back to their round: on to the next place, after a short beat. */
  release(clock: number) {
    if (!this.override) return;
    this.override = null;
    this.until = clock + 1.5 + this.random() * 2;
  }

  private dwell(stop: Stop) { const [low, high] = stop.seconds; return low + this.random() * (high - low); }
  private turn(toward: THREE.Vector2, delta: number, rate = 5) {
    const body = this.actor.person;
    const want = Math.atan2(toward.x - body.position.x, toward.y - body.position.z);
    const turn = Math.atan2(Math.sin(want - body.rotation.y), Math.cos(want - body.rotation.y));
    body.rotation.y += turn * Math.min(1, delta * rate);
  }

  /**
   * Walk, or do what the place is for. `doing` replaces the place's activity for this frame (the room's own beats:
   * greeting a visitor, cutting at the table); return value says whether they're on the move.
   */
  update(delta: number, time: number, clock: number, doing?: Activity | ((actor: RoomResident) => void)) {
    const body = this.actor.person;
    if (!this.override && this.path.length === 0 && clock > this.until) {
      // On to the next place that makes sense right now (skip a chat at an empty desk).
      for (let tries = 0; tries < this.stops.length; tries += 1) {
        this.index = (this.index + 1) % this.stops.length;
        if (this.stops[this.index].when?.() ?? true) break;
      }
      const next = this.stops[this.index];
      this.path = [...(next.via ?? []).map((point) => point.clone()), next.at.clone()];
    }
    // Walk the route, straight through each waypoint (no pause or pose at the corners), until there.
    let budget = walkSpeed * delta;
    while (this.path.length > 0) {
      const target = this.path[0];
      const dx = target.x - body.position.x, dz = target.y - body.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > budget) {
        body.position.x += dx / distance * budget;
        body.position.z += dz / distance * budget;
        this.turn(target, delta, 7);
        this.actor.walk(time * 7.2 + body.id, 1);
        return true;
      }
      body.position.x = target.x;
      body.position.z = target.y;
      budget -= distance;
      this.path.shift();
      if (this.path.length === 0) { this.arrivedAt = clock; if (!this.override) this.until = clock + this.dwell(this.stop); }
    }
    const stop = this.stop;
    this.turn(stop.face, delta);
    if (typeof doing === "function") { doing(this.actor); return false; }
    const activity = doing ?? stop.activity;
    const seat = stop.seat ?? .6;
    switch (activity) {
      case "sit": this.actor.sit(seat); break;
      case "sitTalk": this.actor.sit(seat); this.actor.act("Sitting_Talking_Loop", seat); break;
      case "talk": this.actor.walk(0, 0); this.actor.act("Idle_Talking_Loop"); break;
      case "type": this.actor.work(time * 6.5, "type"); break;
      case "work": this.actor.work(time * 4.2, "general"); break;
      // Browsing a cabinet: reach in now and then, read what came out between.
      case "browse": if ((clock + body.id) % 4.5 < 1.3) { this.actor.walk(0, 0); this.actor.act("Interact"); } else this.actor.work(time * 3.4, "general"); break;
      default: this.actor.walk(0, 0);
    }
    return false;
  }
}
