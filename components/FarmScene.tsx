'use client';

import { OrbitControls, Sky } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense, useMemo } from 'react';
import type { Animal, Paddock } from '@/lib/types';
import AnimalMesh from './AnimalMesh';
import PaddockFloor from './PaddockFloor';
import Scenery from './Scenery';

/** Spread each animal out inside its paddock so they do not spawn on top of each other. */
function startPositions(animals: Animal[], paddocks: Paddock[]) {
  const byPaddock: Record<string, Animal[]> = {};
  animals.forEach((a) => {
    if (!a.paddock_id) return;
    (byPaddock[a.paddock_id] ||= []).push(a);
  });

  const positions: Record<string, [number, number]> = {};
  for (const [pid, list] of Object.entries(byPaddock)) {
    const pad = paddocks.find((p) => p.id === pid);
    if (!pad) continue;
    const usableW = pad.width - 3;
    const usableD = pad.depth - 3;
    const cols = Math.ceil(Math.sqrt(list.length));
    const rows = Math.ceil(list.length / cols);
    const stepX = usableW / cols;
    const stepZ = usableD / rows;
    list.forEach((a, i) => {
      const cx = i % cols;
      const cz = Math.floor(i / cols);
      positions[a.id] = [
        pad.x - usableW / 2 + (cx + 0.5) * stepX,
        pad.z - usableD / 2 + (cz + 0.5) * stepZ,
      ];
    });
  }
  return positions;
}

interface Props {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  now: Date;
  paused?: boolean;
  isMobile?: boolean;
  animals: Animal[];
  paddocks: Paddock[];
}

export default function FarmScene({
  selectedId,
  onSelect,
  now,
  paused = false,
  isMobile = false,
  animals,
  paddocks,
}: Props) {
  const START = useMemo(() => startPositions(animals, paddocks), [animals, paddocks]);
  const placed = useMemo(() => animals.filter((a) => START[a.id]), [animals, START]);

  return (
    <Canvas
      shadows={!isMobile}
      camera={isMobile ? { position: [2, 20, 32], fov: 46 } : { position: [4, 18, 29], fov: 40 }}
      onPointerMissed={() => onSelect(null)}
      style={{ background: 'linear-gradient(#bde4ff 0%, #e9f5e1 60%, #cfe3c4 100%)' }}
      dpr={isMobile ? [1, 1.5] : [1, 1.75]}
    >
      <Sky distance={450000} sunPosition={[8, 18, 6]} inclination={0.52} azimuth={0.25} />
      <fog attach="fog" args={['#cfe3c4', 55, 115]} />
      <ambientLight intensity={0.8} />
      <hemisphereLight args={['#dff0ff', '#4a5f3a', 0.5]} />
      <directionalLight
        position={[12, 22, 10]}
        intensity={1.7}
        castShadow={!isMobile}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow={!isMobile}>
        <planeGeometry args={[220, 220]} />
        <meshStandardMaterial color="#6f8f57" roughness={1} />
      </mesh>

      <Suspense fallback={null}>
        <Scenery />
      </Suspense>

      {paddocks.map((p) => (
        <PaddockFloor key={p.id} paddock={p} />
      ))}

      <Suspense fallback={null}>
        {placed.map((a) => (
          <AnimalMesh
            key={a.id}
            animal={a}
            paddock={paddocks.find((p) => p.id === a.paddock_id)!}
            position={START[a.id]}
            now={now}
            selected={selectedId === a.id}
            onSelect={(id) => onSelect(id)}
            paused={paused}
            reduced={isMobile}
          />
        ))}
      </Suspense>

      <OrbitControls
        enablePan
        maxPolarAngle={Math.PI / 2.1}
        minDistance={6}
        maxDistance={90}
        target={[1, 0, 1]}
      />
    </Canvas>
  );
}
