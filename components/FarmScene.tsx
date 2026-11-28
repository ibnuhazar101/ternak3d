'use client';

import { OrbitControls, Sky } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense, useMemo } from 'react';
import { ANIMALS, PADDOCKS } from '@/lib/data';
import AnimalMesh from './AnimalMesh';
import PaddockFloor from './PaddockFloor';

function layout() {
  // Spread animals inside their paddock deterministically.
  const byPaddock: Record<string, typeof ANIMALS> = {};
  ANIMALS.forEach((a) => {
    (byPaddock[a.paddockId] ||= []).push(a);
  });
  const positions: Record<string, [number, number]> = {};
  for (const [pid, list] of Object.entries(byPaddock)) {
    const pad = PADDOCKS.find((p) => p.id === pid)!;
    const cols = Math.ceil(Math.sqrt(list.length));
    list.forEach((a, i) => {
      const cx = i % cols;
      const cz = Math.floor(i / cols);
      const x = pad.position[0] - pad.size[0] / 2 + ((cx + 0.5) * pad.size[0]) / cols;
      const z = pad.position[1] - pad.size[1] / 2 + ((cz + 0.5) * pad.size[1]) / Math.ceil(list.length / cols);
      positions[a.id] = [x, z];
    });
  }
  return positions;
}

interface Props {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  now: Date;
}

export default function FarmScene({ selectedId, onSelect, now }: Props) {
  const positions = useMemo(layout, []);

  return (
    <Canvas
      shadows
      camera={{ position: [0, 14, 20], fov: 42 }}
      onPointerMissed={() => onSelect(null)}
      style={{ background: 'linear-gradient(#bde4ff 0%, #e9f5e1 60%, #cfe3c4 100%)' }}
      dpr={[1, 1.75]}
    >
      <Sky distance={450000} sunPosition={[8, 18, 6]} inclination={0.52} azimuth={0.25} />
      <ambientLight intensity={0.75} />
      <directionalLight
        position={[10, 20, 8]}
        intensity={1.6}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#6f8f57" roughness={1} />
      </mesh>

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
        maxPolarAngle={Math.PI / 2.15}
        minDistance={8}
        maxDistance={45}
        target={[0, 0, 1]}
      />
    </Canvas>
  );
}
