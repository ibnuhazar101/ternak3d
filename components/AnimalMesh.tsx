'use client';

import { Clone, Html, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Box3, Vector3 } from 'three';
import type { Group } from 'three';
import { AnimationMixer, LoopOnce, LoopRepeat } from 'three';
import { ANIMALS, PADDOCKS } from '@/lib/data';
import type { Animal } from '@/lib/data';
import { SPECIES, monthsBetween, predictedLength } from '@/lib/growth';
import { createWanderState, stepWander } from '@/lib/wander';

const WALK_SPEED_REF = 0.55; // m/s at which the Walk clip plays at 1x

interface Props {
  animal: Animal;
  position: [number, number];
  now: Date;
  selected: boolean;
  onSelect: (id: string) => void;
  /** global pause for the whole herd */
  paused?: boolean;
  /** slower on phones: fewer frames, same motion */
  reduced?: boolean;
}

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

/** Which way the model faces locally, worked out from its bounding box. */
function longestAxis(object: any): 'x' | 'z' {
  const box = new Box3().setFromObject(object);
  const size = new Vector3();
  box.getSize(size);
  return size.x >= size.z ? 'x' : 'z';
}

export default function AnimalMesh({
  animal,
  position,
  now,
  selected,
  onSelect,
  paused = false,
  reduced = false,
}: Props) {
  const species = SPECIES[animal.species];
  const { scene, animations } = useGLTF(species.modelUrl) as any;
  const group = useRef<Group>(null);
  const [hovered, setHovered] = useState(false);

  const dims = useMemo(() => measure(scene), [scene]);
  const axis = useMemo(() => longestAxis(scene), [scene]);

  // real-world body length for this animal at the simulated age
  const months = monthsBetween(animal.birthDate, now);
  const bodyLength = predictedLength(species, months);
  const scale = bodyLength / dims.length;

  const paddock = useMemo(
    () => PADDOCKS.find((p) => p.id === animal.paddockId) ?? PADDOCKS[0],
    [animal.paddockId],
  );

  /* ---------------- movement ---------------- */
  const wander = useRef(createWanderState(animal.id, paddock, bodyLength / 2));
  const pos = useRef(new Vector3(position[0], 0, position[1]));
  const next = useRef(new Vector3());
  const groupYaw = useRef(0);
  const started = useRef(false);

  // keep the wander radius in sync when the simulated age changes the body size
  useEffect(() => {
    wander.current = createWanderState(animal.id, paddock, bodyLength / 2);
    started.current = false;
  }, [paddock, animal.id, bodyLength]);

  /* ---------------- animation ---------------- */
  const mixer = useRef<AnimationMixer | null>(null);
  const actions = useRef<Record<string, any>>({});
  const current = useRef<string>('');

  useEffect(() => {
    if (!animations || animations.length === 0) return;
    const m = new AnimationMixer(scene);
    mixer.current = m;
    const map: Record<string, any> = {};
    animations.forEach((clip: any) => {
      const a = m.clipAction(clip);
      map[clip.name.toLowerCase()] = a;
    });
    actions.current = map;

    const idle = map['idle'] ?? map['walk'] ?? Object.values(map)[0];
    if (idle) {
      idle.reset().setLoop(LoopRepeat, Infinity).play();
      current.current = 'idle';
    }

    return () => {
      m.stopAllAction();
      mixer.current = null;
      actions.current = {};
      current.current = '';
    };
  }, [scene, animations]);

  const play = (name: 'idle' | 'walk') => {
    if (current.current === name) return;
    const target = actions.current[name] ?? actions.current['walk']; 
    const prev = actions.current[current.current];
    if (!target) return;
    target.reset();
    target.setLoop(LoopRepeat, Infinity);
    target.enabled = true;
    target.setEffectiveWeight(1);
    target.play();
    if (prev && prev !== target) prev.crossFadeTo(target, 0.25, false);
    current.current = name;
  };

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    // clamp delta so tab-away jumps do not teleport the herd
    const dt = Math.min(delta, 0.05);

    if (!started.current) {
      g.position.set(pos.current.x, 0, pos.current.z);
      started.current = true;
    }

    if (!paused) {
      const speed = stepWander(wander.current, pos.current, paddock, bodyLength / 2, dt, next.current);
      pos.current.copy(next.current);

      // face the direction of travel
      if (speed > 0.01) {
        groupYaw.current = wander.current.heading;
        play('walk');
        const walkAction = actions.current['walk'];
        if (walkAction) {
          // clip speed follows ground speed so hooves do not skate
          walkAction.timeScale = Math.max(0.5, Math.min(2, speed / WALK_SPEED_REF));
        }
      } else {
        play('idle');
      }
    }

    g.position.set(pos.current.x, 0, pos.current.z);

    // model's local forward axis -> world heading
    const base = axis === 'x' ? -Math.PI / 2 : 0;
    const targetYaw = groupYaw.current + base;
    let d = (targetYaw - g.rotation.y) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    g.rotation.y += Math.max(-dt * 3, Math.min(dt * 3, d));

    if (mixer.current) mixer.current.update(dt);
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
          <meshBasicMaterial
            color={selected ? '#7dd3fc' : '#bbf7d0'}
            transparent
            opacity={0.7}
            side={2}
          />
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
