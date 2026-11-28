import { Vector3 } from 'three';
import type { Paddock } from './types';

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

export interface WanderState {
  target: Vector3;
  heading: number;
  speed: number;
  pauseFor: number;
  rand: () => number;
  velocity: number;
}

/** Usable half-extent inside the fence for a body of the given length. */
function usableHalf(paddock: Paddock, halfLength: number) {
  return {
    w: Math.max(0.4, paddock.width / 2 - MARGIN - halfLength),
    d: Math.max(0.4, paddock.depth / 2 - MARGIN - halfLength),
  };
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
  const { w, d } = usableHalf(paddock, halfLength);
  state.target.set(
    paddock.x + (state.rand() * 2 - 1) * w,
    0,
    paddock.z + (state.rand() * 2 - 1) * d,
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

  out.set(pos.x + Math.sin(state.heading) * step, 0, pos.z + Math.cos(state.heading) * step);

  // hard clamp: never leave the paddock, even if steering overshoots
  const { w, d } = usableHalf(paddock, halfLength);
  out.x = Math.max(paddock.x - w, Math.min(paddock.x + w, out.x));
  out.z = Math.max(paddock.z - d, Math.min(paddock.z + d, out.z));

  return state.speed;
}
