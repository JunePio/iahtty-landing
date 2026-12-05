import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createSpringState, SPRING_RIBBON, stepSpring1D } from '../../utils/springMath';
import { PAGE_DEPTH, PAGE_HEIGHT, PAGE_WIDTH } from './bookConstants';
import { bookMotionState } from './bookMotionState';

const RIBBON_SEG_H = 0.056;
const RIBBON_W = 0.062;
const RIBBON_D = 0.0035;

interface BookmarkRibbonProps {
  reducedMotion: boolean;
  blockClicks?: boolean;
}

export function BookmarkRibbon({ reducedMotion, blockClicks = false }: BookmarkRibbonProps) {
  const seg0Ref = useRef<THREE.Group>(null);
  const seg1Ref = useRef<THREE.Group>(null);
  const seg2Ref = useRef<THREE.Group>(null);
  const swingSpringRef = useRef(createSpringState(0));
  const lastHandledFlipRef = useRef(0);
  const lastHandledPresentRef = useRef(0);

  const { geometry, material } = useMemo(() => {
    const geom = new THREE.BoxGeometry(RIBBON_W, RIBBON_SEG_H, RIBBON_D);
    const mat = new THREE.MeshStandardMaterial({
      color: '#E05A47',
      roughness: 0.84,
      metalness: 0.02,
    });
    return { geometry: geom, material: mat };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const s0 = seg0Ref.current;
    const s1 = seg1Ref.current;
    const s2 = seg2Ref.current;
    if (!s0 || !s1 || !s2) return;

    if (reducedMotion) {
      s0.rotation.set(0, 0, 0);
      s1.rotation.set(0, 0, 0);
      s2.rotation.set(0, 0, 0);
      swingSpringRef.current.value = 0;
      swingSpringRef.current.velocity = 0;
      return;
    }

    if (bookMotionState.lastFlipAt !== lastHandledFlipRef.current) {
      lastHandledFlipRef.current = bookMotionState.lastFlipAt;
      swingSpringRef.current.velocity = THREE.MathUtils.clamp(
        swingSpringRef.current.velocity + bookMotionState.lastFlipDir * 2.2,
        -5.0,
        5.0
      );
    }

    if (bookMotionState.lastPresentAt !== lastHandledPresentRef.current) {
      lastHandledPresentRef.current = bookMotionState.lastPresentAt;
      swingSpringRef.current.velocity = THREE.MathUtils.clamp(
        swingSpringRef.current.velocity + 1.8,
        -5.0,
        5.0
      );
    }

    const windTarget = THREE.MathUtils.clamp(
      bookMotionState.pointerVelX * 0.018 +
        Math.sin(state.clock.elapsedTime * 1.15) * 0.014,
      -0.22,
      0.22
    );

    const angle = stepSpring1D(
      swingSpringRef.current,
      windTarget,
      SPRING_RIBBON,
      delta
    );
    const absAngle = Math.abs(angle);

    s0.rotation.z = angle * 0.45;
    s0.rotation.x = absAngle * 0.14;
    s1.rotation.z = angle * 0.35;
    s1.rotation.x = absAngle * 0.18;
    s2.rotation.z = angle * 0.25;
    s2.rotation.x = absAngle * 0.22;
  });

  return (
    <group
      position={[PAGE_WIDTH * 0.34, -PAGE_HEIGHT / 2 + 0.015, -PAGE_DEPTH * 0.4]}
      onClick={blockClicks ? (e) => e.stopPropagation() : undefined}
    >
      <group ref={seg0Ref}>
        <mesh
          position={[0, -RIBBON_SEG_H / 2, 0]}
          geometry={geometry}
          material={material}
          castShadow
        />
        <group ref={seg1Ref} position={[0, -RIBBON_SEG_H, 0]}>
          <mesh
            position={[0, -RIBBON_SEG_H / 2, 0]}
            geometry={geometry}
            material={material}
            castShadow
          />
          <group ref={seg2Ref} position={[0, -RIBBON_SEG_H, 0]}>
            <mesh
              position={[0, -RIBBON_SEG_H / 2, 0]}
              geometry={geometry}
              material={material}
              castShadow
            />
          </group>
        </group>
      </group>
    </group>
  );
}
