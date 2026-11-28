'use client';

import { Html } from '@react-three/drei';
import type { Paddock } from '@/lib/data';

function Fence({ size, color }: { size: [number, number]; color: string }) {
  const [w, d] = size;
  const postGeo = { width: 0.12, height: 0.9, depth: 0.12 };
  const posts: [number, number][] = [];
  const stepX = w / 6;
  const stepZ = d / 6;
  for (let i = 0; i <= 6; i++) {
    posts.push([-w / 2 + i * stepX, -d / 2]);
    posts.push([-w / 2 + i * stepX, d / 2]);
  }
  for (let i = 1; i < 6; i++) {
    posts.push([-w / 2, -d / 2 + i * stepZ]);
    posts.push([w / 2, -d / 2 + i * stepZ]);
  }
  return (
    <group>
      {posts.map(([x, z], i) => (
        <mesh key={i} position={[x, postGeo.height / 2, z]} castShadow>
          <boxGeometry args={[postGeo.width, postGeo.height, postGeo.depth]} />
          <meshStandardMaterial color={color} roughness={0.9} />
        </mesh>
      ))}
      {/* rails */}
      {[-d / 2, d / 2].map((z) => (
        <mesh key={`rz${z}`} position={[0, 0.62, z]} castShadow>
          <boxGeometry args={[w, 0.07, 0.07]} />
          <meshStandardMaterial color={color} roughness={0.9} />
        </mesh>
      ))}
      {[-w / 2, w / 2].map((x) => (
        <mesh key={`rx${x}`} position={[x, 0.62, 0]} castShadow>
          <boxGeometry args={[0.07, 0.07, d]} />
          <meshStandardMaterial color={color} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

export default function PaddockFloor({ paddock }: { paddock: Paddock }) {
  const [w, d] = paddock.size;
  return (
    <group position={[paddock.position[0], 0, paddock.position[1]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color="#5d7c4a" roughness={1} />
      </mesh>
      <Fence size={paddock.size} color="#8a6a45" />
      <Html position={[0, 0.1, -d / 2 - 0.6]} center distanceFactor={22}>
        <div
          style={{
            color: '#dff0d4',
            background: 'rgba(10,18,10,.8)',
            padding: '3px 9px',
            borderRadius: 6,
            fontSize: 12,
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
