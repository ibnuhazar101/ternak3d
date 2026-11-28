'use client';

import { Clone, Html, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimationMixer, Box3, LoopRepeat, Vector3 } from 'three';
import type { Group } from 'three';
import type { Animal, Paddock } from '@/lib/types';
import { SPECIES, monthsBetween, predictedLength } from '@/lib/growth';
import { createWanderState, stepWander } from '@/lib/wander';

const WALK_SPEED_REF = 0.55; // m/s at which the Walk clip plays at 1x

interface Props {
  animal: Animal;
  paddock: Paddock;
  position: [number, number];
  now: Date;
  selected: boolean;
  onSelect: (id: string) => void;
  paused?: boolean;
  reduced?: boolean;
}

function measure(object: any) {
  const box = new Box3().setFromObject(object);
  const size = new Vector3();
  box.getSize(size);
  const groundY = Number.isFinite(box.min.y) ? box.min.y : 0;
  return { length: Math.max(size.x, size.z) || 1, height: size.y || 1, groundY };
}

function longestAxis(object: any): 'x' | 'z' {
  const box = new Box3().setFromObject(object);
  const size = new Vector3();
  box.getSize(size);
  return size.x >= size.z ? 'x' : 'z';
}

export default function AnimalMesh({
  animal,
  paddock,
  position,
  now,
  selected,
  onSelect,
  paused = false,
}: Props) {
  const species = SPECIES[animal.species];
  const { scene, animations } = useGLTF(species.modelUrl) as any;
  const group = useRef<Group>(null);
  const [hovered, setHovered] = useState(false);

  const dims = useMemo(() => measure(scene), [scene]);
  const axis = useMemo(() => longestAxis(scene), [scene]);

  // rounded to 1 cm so trivial date drift does not retrigger effects
  const months = monthsBetween(animal.birth_date, now);
  const bodyLength = Math.round(predictedLength(species, months) * 100) / 100;
  const scale = bodyLength / dims.length;

  const halfBody = bodyLength / 2;
  const padRect = useMemo(
    () => ({ x: paddock.x, z: paddock.z, width: paddock.width, depth: paddock.depth }),
    [paddock.x, paddock.z, paddock.width, paddock.depth],
  );

  const wander = useRef(createWanderState(animal.id, padRect as any, halfBody));
  const pos = useRef(new Vector3(position[0], 0, position[1]));
  const next = useRef(new Vector3());
  const yaw = useRef(0);
  const applied = useRef(false);

  // Stable deps only: body length is rounded above, and the paddock is reduced
  // to a rect so a new object identity every render cannot retrigger this.
  useEffect(() => {
    wander.current = createWanderState(animal.id, padRect as any, halfBody);
  }, [animal.id, padRect, halfBody]);

  const mixer = useRef<AnimationMixer | null>(null);
  const actions = useRef<Record<string, any>>({});
  const currentAction = useRef('');

  useEffect(() => {
    if (!scene) return;
    const m = new AnimationMixer(scene);
    mixer.current = m;

    const map: Record<string, any> = {};
    (animations || []).forEach((clip: any) => {
      map[clip.name.toLowerCase()] = m.clipAction(clip);
    });
    actions.current = map;

    const idle = map['idle'] ?? map['walkslow'] ?? Object.values(map)[0];
    if (idle) {
      idle.reset().setLoop(LoopRepeat, Infinity).play();
      currentAction.current = (idle.getClip().name || 'idle').toLowerCase();
    }

    return () => {
      m.stopAllAction();
      mixer.current = null;
      actions.current = {};
      currentAction.current = '';
    };
  }, [scene, animations]);

  const play = (name: 'idle' | 'walk') => {
    if (currentAction.current === name) return;
    const target = actions.current[name];
    if (!target) return;
    const prev = actions.current[currentAction.current];

    target.reset();
    target.setLoop(LoopRepeat, Infinity);
    target.enabled = true;
    target.setEffectiveWeight(1);
    target.play();
    if (prev && prev !== target) prev.crossFadeTo(target, 0.25, false);
    currentAction.current = name;
  };

  useFrame((_state, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);

    if (!applied.current) {
      g.position.set(pos.current.x, 0, pos.current.z);
      applied.current = true;
    }

    if (!paused) {
      const speed = stepWander(wander.current, pos.current, padRect as any, halfBody, dt, next.current);
      pos.current.copy(next.current);

      if (speed > 0.01) {
        yaw.current = wander.current.heading;
        play('walk');
        const walk = actions.current['walk'];
        if (walk) walk.timeScale = Math.max(0.5, Math.min(2, speed / WALK_SPEED_REF));
      } else {
        play('idle');
      }

      if (mixer.current) mixer.current.update(dt);
    }

    g.position.set(pos.current.x, 0, pos.current.z);

    const base = axis === 'x' ? -Math.PI / 2 : 0;
    const targetYaw = yaw.current + base;
    let d = (targetYaw - g.rotation.y) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    g.rotation.y += Math.max(-dt * 3, Math.min(dt * 3, d));
  });

  return (
    <group
      ref={group}
      position={[position[0], 0, position[1]]}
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
      <group scale={scale} position={[0, -dims.groundY * scale, 0]}>
        <Clone object={scene} />
      </group>

      {(selected || hovered) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[bodyLength * 0.42, bodyLength * 0.5, 32]} />
          <meshBasicMaterial color={selected ? '#7dd3fc' : '#bbf7d0'} transparent opacity={0.7} side={2} />
        </mesh>
      )}

      {selected && (
        <Html position={[0, dims.height * scale + 0.45, 0]} center distanceFactor={12}>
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
