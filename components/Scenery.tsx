'use client';

import { Clone, useGLTF } from '@react-three/drei';
import { useMemo } from 'react';
import { Box3, Vector3 } from 'three';
import { PADDOCKS } from '@/lib/data';

/** Deterministic pseudo-random so the scenery looks the same on every render/build. */
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Real-world size we want each scenery type to be, in metres. */
const TARGET = {
  oak: { height: 7.5, count: 14 },
  pine: { height: 11, count: 12 },
  rock: { width: 1.4, count: 16 },
};

const CLEARANCE = 4.5; // metres kept clear around every paddock edge

function PaddockKeepOut(x: number, z: number): boolean {
  return PADDOCKS.some((p) => {
    const halfW = p.size[0] / 2 + CLEARANCE;
    const halfD = p.size[1] / 2 + CLEARANCE;
    return Math.abs(x - p.position[0]) < halfW && Math.abs(z - p.position[1]) < halfD;
  });
}

function modelMetrics(object: any) {
  const box = new Box3().setFromObject(object);
  const size = new Vector3();
  box.getSize(size);
  return { size, groundY: box.min.y };
}

interface Placement {
  x: number;
  z: number;
  rot: number;
  scale: number;
}

function scatter(
  seed: number,
  count: number,
  extent: number,
  scaleFor: (r: number) => number,
): Placement[] {
  const rand = mulberry32(seed);
  const out: Placement[] = [];
  let guard = 0;
  while (out.length < count && guard < count * 80) {
    guard++;
    const x = (rand() - 0.5) * extent * 2;
    const z = (rand() - 0.5) * extent * 2;
    // keep a ring of empty space in the middle where the pens are
    if (PaddockKeepOut(x, z)) continue;
    // avoid clustering: min distance between scenery items
    if (out.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 9)) continue;
    out.push({ x, z, rot: rand() * Math.PI * 2, scale: scaleFor(rand()) });
  }
  return out;
}

function Scatter({
  url,
  placements,
  targetSize,
  axis,
}: {
  url: string;
  placements: Placement[];
  targetSize: number;
  axis: 'height' | 'width';
}) {
  const { scene } = useGLTF(url) as any;
  const { baseScale, groundY } = useMemo(() => {
    const m = modelMetrics(scene);
    const raw = axis === 'height' ? m.size.y : Math.max(m.size.x, m.size.z);
    return { baseScale: targetSize / (raw || 1), groundY: m.groundY };
  }, [scene, targetSize, axis]);

  return (
    <group>
      {placements.map((p, i) => (
        <group
          key={i}
          position={[p.x, -groundY * baseScale * p.scale, p.z]}
          rotation={[0, p.rot, 0]}
          scale={baseScale * p.scale}
        >
          <Clone object={scene} />
        </group>
      ))}
    </group>
  );
}

/** Grass tufts: cheap cones, no model needed. */
function Grass() {
  const tufts = useMemo(() => scatter(917, 90, 42, (r) => 0.8 + r * 0.9), []);
  return (
    <group>
      {tufts.map((t, i) => (
        <mesh key={i} position={[t.x, 0.13 * t.scale, t.z]} rotation={[0, t.rot, 0]} scale={t.scale}>
          <coneGeometry args={[0.17, 0.26, 4]} />
          <meshStandardMaterial color={i % 3 === 0 ? '#6f8f45' : '#7f9c4e'} roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
}

export default function Scenery() {
  const oaks = useMemo(() => scatter(1337, TARGET.oak.count, 34, (r) => 0.8 + r * 0.5), []);
  const pines = useMemo(() => scatter(4242, TARGET.pine.count, 40, (r) => 0.85 + r * 0.4), []);
  const rocks = useMemo(() => scatter(777, TARGET.rock.count, 26, (r) => 0.5 + r * 0.9), []);

  return (
    <group>
      <Scatter url="/models/tree_oak.glb" placements={oaks} targetSize={TARGET.oak.height} axis="height" />
      <Scatter url="/models/tree_pine.glb" placements={pines} targetSize={TARGET.pine.height} axis="height" />
      <Scatter url="/models/rock_large.glb" placements={rocks} targetSize={TARGET.rock.width} axis="width" />
      <Grass />
    </group>
  );
}

useGLTF.preload('/models/tree_oak.glb');
useGLTF.preload('/models/tree_pine.glb');
useGLTF.preload('/models/rock_large.glb');
