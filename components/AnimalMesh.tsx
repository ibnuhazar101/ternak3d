'use client';

import { Clone, Html, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Group } from 'three';
import type { Animal } from '@/lib/data';
import { SPECIES, monthsBetween, visualScale } from '@/lib/growth';

interface Props {
  animal: Animal;
  position: [number, number];
  now: Date;
  selected: boolean;
  onSelect: (id: string) => void;
}

/** Deterministic pseudo-random from a string, so layout is stable across renders. */
function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export default function AnimalMesh({ animal, position, now, selected, onSelect }: Props) {
  const species = SPECIES[animal.species];
  const { scene, animations } = useGLTF(species.modelUrl) as any;
  const group = useRef<Group>(null);
  const mixerRef = useRef<any>(null);
  const [hovered, setHovered] = useState(false);

  const months = monthsBetween(animal.birthDate, now);
  const targetScale = visualScale(species, months);
  const scaleRef = useRef(targetScale * 0.6);
  const phase = useMemo(() => hash(animal.id) * Math.PI * 2, [animal.id]);

  // Animation: play an idle/walk clip if the GLB has one.
  useEffect(() => {
    if (!scene || !animations?.length) return;
    let mixer: any = null;
    let cancelled = false;
    import('three').then((THREE) => {
      if (cancelled || !group.current) return;
      const cloner = new (THREE as any).AnimationClip(); // just to ensure THREE loaded
      void cloner;
      const m = new (THREE as any).AnimationMixer(group.current);
      const clip =
        animations.find((a: any) => /idle/i.test(a.name)) ??
        animations.find((a: any) => /walk/i.test(a.name)) ??
        animations[0];
      const action = m.clipAction(clip);
      action.play();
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
    // grow smoothly toward the target scale (age advances, or data updates)
    scaleRef.current += (targetScale - scaleRef.current) * Math.min(1, delta * 2.5);
    if (group.current) {
      group.current.scale.setScalar(scaleRef.current);
      // gentle head-nod / grazing bob so it doesn't look frozen
      group.current.rotation.z = Math.sin(performance.now() / 1400 + phase) * 0.015;
    }
    if (mixerRef.current) mixerRef.current.update(delta);
  });

  return (
    <group
      ref={group}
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
      <Clone object={scene} />
      {(selected || hovered) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.55, 0.75, 32]} />
          <meshBasicMaterial color={selected ? '#7dd3fc' : '#bbf7d0'} transparent opacity={0.75} />
        </mesh>
      )}
      {selected && (
        <Html position={[0, 2.1, 0]} center distanceFactor={14} occlude={false}>
          <div
            style={{
              background: 'rgba(10,16,12,.88)',
              border: '1px solid #3f6b4a',
              borderRadius: 10,
              padding: '6px 10px',
              color: '#e7f5e9',
              fontSize: 12,
              fontFamily: 'ui-sans-serif, system-ui',
              whiteSpace: 'nowrap',
              boxShadow: '0 6px 20px rgba(0,0,0,.45)',
            }}
          >
            <strong>{animal.tag}</strong> · {species.label}
          </div>
        </Html>
      )}
    </group>
  );
}

useGLTF.preload('/models/cow.glb');
useGLTF.preload('/models/sheep.glb');
