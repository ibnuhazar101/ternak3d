'use client';

import { Html } from '@react-three/drei';
import type { Paddock } from '@/lib/data';

const POST_SPACING = 2.2; // metres between fence posts

function Fence({ size }: { size: [number, number] }) {
  const [w, d] = size;
  const posts: [number, number][] = [];

  const nX = Math.max(2, Math.round(w / POST_SPACING));
  const nZ = Math.max(2, Math.round(d / POST_SPACING));
  for (let i = 0; i <= nX; i++) {
    posts.push([-w / 2 + (i * w) / nX, -d / 2]);
    posts.push([-w / 2 + (i * w) / nX, d / 2]);
  }
  for (let i = 1; i < nZ; i++) {
    posts.push([-w / 2, -d / 2 + (i * d) / nZ]);
    posts.push([w / 2, -d / 2 + (i * d) / nZ]);
  }

  return (
    <group>
      {posts.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.55, z]} castShadow>
          <boxGeometry args={[0.14, 1.1, 0.14]} />
          <meshStandardMaterial color="#8a6a45" roughness={0.95} />
        </mesh>
      ))}
      {[-d / 2, d / 2].map((z) => (
        <mesh key={'rz' + z} position={[0, 0.8, z]} castShadow>
          <boxGeometry args={[w, 0.08, 0.08]} />
          <meshStandardMaterial color="#9a7a52" roughness={0.95} />
        </mesh>
      ))}
      {[-w / 2, w / 2].map((x) => (
        <mesh key={'rx' + x} position={[x, 0.8, 0]} castShadow>
          <boxGeometry args={[0.08, 0.08, d]} />
          <meshStandardMaterial color="#9a7a52" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

export default function PaddockFloor({ paddock }: { paddock: Paddock }) {
  const [w, d] = paddock.size;
  return (
    <group position={[paddock.position[0], 0, paddock.position[1]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color="#5d7c4a" roughness={1} />
      </mesh>
      <Fence size={paddock.size} />
      <Html position={[0, 0.05, -d / 2 - 0.9]} center distanceFactor={26}>
        <div
          style={{
            color: '#e8f4dc',
            background: 'rgba(10,20,10,.82)',
            padding: '3px 9px',
            borderRadius: 6,
            fontSize: 11.5,
            fontFamily: 'ui-sans-serif, system-ui',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            border: '1px solid #2f4a28',
          }}
        >
          {paddock.name}
        </div>
      </Html>
    </group>
  );
}
