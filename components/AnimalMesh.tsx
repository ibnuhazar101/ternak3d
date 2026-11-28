'use client';

import { Clone, Html, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Box3, Vector3 } from 'three';
import type { Group } from 'three';
import type { Animal } from '@/lib/data';
import { SPECIES, monthsBetween, predictedLength } from '@/lib/growth';

interface Props {
  animal: Animal;
  position: [number, number];
  now: Date;
  selected: boolean;
  onSelect: (id: string) => void;
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/**
 * Measures the source model once so we can map it to real-world metres.
 * Returns the model's longest horizontal extent, its height, and the y offset
 * needed to put its feet on the ground.
 */
function measure(object: any) {
  const box = new Box3().setFromObject(object);
  const size = new Vector3();
  box.getSize(size);
  const groundY = Number.isFinite(box.min.y) ? box.min.y : 0;
  return {
    length: Math.max(size.x, size.z) || 1,
    height: size.y || 1,
    groundY,
  };
}

export default function AnimalMesh({ animal, position, now, selected, onSelect }: Props) {
  const species = SPECIES[animal.species];
  const { scene, animations } = useGLTF(species.modelUrl) as any;
  const group = useRef<Group>(null);
  const mixerRef = useRef<any>(null);
  const [hovered, setHovered] = useState(false);

  const dims = useMemo(() => measure(scene), [scene]);

  const months = monthsBetween(animal.birthDate, now);
  // Real body length in metres -> scale factor that makes the model that long.
  const targetScale = predictedLength(species, months) / dims.length;

  const scaleRef = useRef(targetScale);
  const phase = useMemo(() => hash(animal.id) * Math.PI * 2, [animal.id]);
  const radius = (dims.length * targetScale) / 2;

  useEffect(() => {
    if (!scene || !animations?.length) return;
    let mixer: any = null;
    let cancelled = false;
    import('three').then((THREE: any) => {
      if (cancelled || !group.current) return;
      const m = new THREE.AnimationMixer(group.current);
      const clip =
        animations.find((a: any) => /idle/i.test(a.name)) ??
        animations.find((a: any) => /walk/i.test(a.name)) ??
        animations[0];
      m.clipAction(clip).play();
      mixer = m;
      mixerRef.current = m;
    });
    return () => {
      cancelled = true;
      if (mixer) mixer.stopAllAction();
      mixerRef.current = null;
    };
  }, [scene, animations]);

  useFrame((_, delta) => {
    scaleRef.current += (targetScale - scaleRef.current) * Math.min(1, delta * 2.5);
    if (group.current) {
      const s = scaleRef.current;
      group.current.scale.setScalar(s);
      // keep feet on the ground as it grows
      group.current.position.y = -dims.groundY * s;
      group.current.rotation.z = Math.sin(performance.now() / 1400 + phase) * 0.012;
    }
    if (mixerRef.current) mixerRef.current.update(delta);
  });

  return (
    <group
      position={[position[0], 0, position[1]]}
      rotation={[0, phase * 2, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(animal.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <group ref={group}>
        <Clone object={scene} />
      </group>

      {(selected || hovered) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <ringGeometry args={[radius * 1.05, radius * 1.35, 32]} />
          <meshBasicMaterial color={selected ? '#7dd3fc' : '#bbf7d0'} transparent opacity={0.7} />
        </mesh>
      )}

      {selected && (
        <Html position={[0, dims.height * scaleRef.current + 0.45, 0]} center distanceFactor={12}>
          <div
            style={{
              background: 'rgba(10,16,12,.88)',
              border: '1px solid #3f6b4a',
              borderRadius: 10,
              padding: '5px 9px',
              color: '#e7f5e9',
              fontSize: 12,
              fontFamily: 'ui-sans-serif, system-ui',
              whiteSpace: 'nowrap',
              boxShadow: '0 6px 20px rgba(0,0,0,.45)',
            }}
          >
            <strong>{animal.tag}</strong> - {species.label}
          </div>
        </Html>
      )}
    </group>
  );
}

useGLTF.preload('/models/cow.glb');
useGLTF.preload('/models/sheep.glb');
