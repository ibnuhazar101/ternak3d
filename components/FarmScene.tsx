'use client';

import { OrbitControls, Sky } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense, useMemo } from 'react';
import { ANIMALS, PADDOCKS } from '@/lib/data';
import AnimalMesh from './AnimalMesh';
import PaddockFloor from './PaddockFloor';
import Scenery from './Scenery';

const SPACING = { sapi: 3.4, kambing: 1.9 } as const;

function layout() {
  const byPaddock: Record<string, typeof ANIMALS> = {};
  ANIMALS.forEach((a) => {
    (byPaddock[a.paddockId] ||= []).push(a);
  });

  const positions: Record<string, [number, number]> = {};
  for (const [pid, list] of Object.entries(byPaddock)) {
    const pad = PADDOCKS.find((p) => p.id === pid)!;
    const spacing = SPACING[list[0].species];
    const usableW = pad.size[0] - 2.2;
    const usableD = pad.size[1] - 2.2;
    const cols = Math.max(1, Math.floor(usableW / spacing));
    const rows = Math.ceil(list.length / cols);

    list.forEach((a, i) => {
      const cx = i % cols;
      const cz = Math.floor(i / cols);
      const stepX = usableW / cols;
      const stepZ = rows > 1 ? usableD / rows : 0;
      const x = pad.position[0] - usableW / 2 + (cx + 0.5) * stepX;
      const z = pad.position[1] - usableD / 2 + (cz + 0.5) * stepZ;
      positions[a.id] = [x, z];
    });
  }
  return positions;
}

interface Props {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  now: Date;
  isMobile?: boolean;
}

export default function FarmScene({ selectedId, onSelect, now, isMobile = false }: Props) {
  const positions = useMemo(layout, []);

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

      {PADDOCKS.map((p) => (
        <PaddockFloor key={p.id} paddock={p} />
      ))}

      <Suspense fallback={null}>
        {ANIMALS.map((a) => (
          <AnimalMesh
            key={a.id}
            animal={a}
            position={positions[a.id]}
            now={now}
            selected={selectedId === a.id}
            onSelect={(id) => onSelect(id)}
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
