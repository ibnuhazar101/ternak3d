import { Vector3 } from 'three';
import type { Paddock } from './data';

/** Simple deterministic hash, 0..1 */
export function hash01(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/** Seeded RNG so every animal keeps the same wandering personality. */
function mulberry32(seed: number) {
  let s = seed;
  return function () {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Keep the animal's body well inside the fence. */
const MARGIN = 1.0;

/**
 * Wandering behaviour: pick a random point inside the paddock, walk there,
 * then rest for a while before choosing the next one.
 *
 * Mutates `state` in place so it can live in a ref without re-rendering.
 */
export interface WanderState {
  target: Vector3;
  heading: number;
  speed: number;
  pauseFor: number;
  rand: () => number;
  /** metres per second the animal is currently moving (0 while resting) */
  velocity: number;
}

export function createWanderState(animalId: string, paddock: Paddock, halfLength: number): WanderState {
  const rand = mulberry32(Math.floor(hash01(animalId) * 4294967295));
  const state: WanderState = {
    target: new Vector3(),
    heading: rand() * Math.PI * 2,
    // cattle plod, goats are skittish
    speed: 0.45 + rand() * 0.45,
    pauseFor: rand() * 4,
    rand,
    velocity: 0,
  };
  pickTarget(state, paddock, halfLength);
  return state;
}

function pickTarget(state: WanderState, paddock: Paddock, halfLength: number) {
  const halfW = paddock.size[0] / 2 - MARGIN - halfLength;
  const halfD = paddock.size[1] / 2 - MARGIN - halfLength;
  const w = Math.max(0.4, halfW);
  const d = Math.max(0.4, halfD);
  state.target.set(
    paddock.position[0] + (state.rand() * 2 - 1) * w,
    0,
    paddock.position[1] + (state.rand() * 2 - 1) * d,
  );
  state.pauseFor = 1.5 + state.rand() * 5;
}

/** Shortest signed angle difference, so turns never spin the long way round. */
function angleDelta(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Advances the wander state by `dt` seconds and writes the new position into
 * `out`. Returns the current ground speed in m/s (0 = standing still).
 */
export function stepWander(
  state: WanderState,
  pos: Vector3,
  paddock: Paddock,
  halfLength: number,
  dt: number,
  out: Vector3,
): number {
  // resting
  if (state.pauseFor > 0) {
    state.pauseFor -= dt;
    state.velocity = 0;
    out.copy(pos);
    if (state.pauseFor <= 0) pickTarget(state, paddock, halfLength);
    return 0;
  }

  const dx = state.target.x - pos.x;
  const dz = state.target.z - pos.z;
  const dist = Math.hypot(dx, dz);

  if (dist < 0.35) {
    state.velocity = 0;
    out.copy(pos);
    pickTarget(state, paddock, halfLength);
    return 0;
  }

  // steer gradually towards the target instead of snapping
  const desired = Math.atan2(dx, dz);
  const maxTurn = dt * 1.6;
  state.heading += Math.max(-maxTurn, Math.min(maxTurn, angleDelta(state.heading, desired)));

  const step = Math.min(state.speed * dt, dist);
  state.velocity = state.speed;

  out.set(
    pos.x + Math.sin(state.heading) * step,
    0,
    pos.z + Math.cos(state.heading) * step,
  );

  // hard clamp: never leave the paddock, even if steering overshoots
  const halfW = Math.max(0.4, paddock.size[0] / 2 - MARGIN - halfLength);
  const halfD = Math.max(0.4, paddock.size[1] / 2 - MARGIN - halfLength);
  out.x = Math.max(paddock.position[0] - halfW, Math.min(paddock.position[0] + halfW, out.x));
  out.z = Math.max(paddock.position[1] - halfD, Math.min(paddock.position[1] + halfD, out.z));

  return state.speed;
}
