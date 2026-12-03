import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Lang } from '../../data/pages';
import {
  COVER_HEIGHT,
  COVER_OVERHANG,
  COVER_THICKNESS,
  COVER_WIDTH,
  INNER_LEAVES_COUNT,
  PAGE_DEPTH,
  PAGE_HEIGHT,
  PAGE_WIDTH,
} from './bookConstants';
import { BookSheet } from './BookSheet';
import {
  getBackCoverTexture,
  getFrontCoverTexture,
  getPageFaceTexture,
  getSpineTexture,
} from './pageTextureGenerator';

interface HardcoverBookProps {
  spreadIndex: number;
  lang: Lang;
  reducedMotion: boolean;
  onOpenBook: () => void;
}

export function HardcoverBook({
  spreadIndex,
  lang,
  reducedMotion,
  onOpenBook,
}: HardcoverBookProps) {
  const rootRef = useRef<THREE.Group>(null);
  const frontCoverPivotRef = useRef<THREE.Group>(null);
  const ribbonRef = useRef<THREE.Mesh>(null);
  const [coverHovered, setCoverHovered] = useState(false);
  const coverProgressRef = useRef(spreadIndex > 0 ? 1 : 0);
  const coverAnimRef = useRef({
    from: spreadIndex > 0 ? 1 : 0,
    to: spreadIndex > 0 ? 1 : 0,
    startMs: 0,
  });

  const isOpen = spreadIndex > 0;

  useEffect(() => {
    const target = isOpen ? 1 : 0;
    if (coverAnimRef.current.to !== target) {
      coverAnimRef.current = {
        from: coverProgressRef.current,
        to: target,
        startMs: performance.now(),
      };
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen && coverHovered) {
      document.body.style.cursor = 'pointer';
    } else {
      document.body.style.cursor = '';
    }
    return () => {
      document.body.style.cursor = '';
    };
  }, [isOpen, coverHovered]);

  const frontCoverTex = useMemo(() => getFrontCoverTexture(lang), [lang]);
  const backCoverTex = useMemo(() => getBackCoverTexture(), []);
  const spineTex = useMemo(() => getSpineTexture(), []);

  // Spread 1 Left sits on the inside of the Front Cover paste-down
  const spread1LeftTex = useMemo(() => getPageFaceTexture(1, 'left', lang), [lang]);
  // Spread 7 Right sits on the final fixed leaf above the Back Cover
  const spread7RightTex = useMemo(() => getPageFaceTexture(7, 'right', lang), [lang]);

  // Precompute textures for flexible leaves 1..6
  const leafTextures = useMemo(() => {
    return Array.from({ length: INNER_LEAVES_COUNT }, (_, idx) => {
      const leafNum = idx + 1; // 1..6
      return {
        front: getPageFaceTexture(leafNum, 'right', lang),
        back: getPageFaceTexture(leafNum + 1, 'left', lang),
      };
    });
  }, [lang]);

  const frontCoverMaterials = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({
      color: '#171E2E',
      roughness: 0.78,
      metalness: 0.08,
    });
    const front = new THREE.MeshStandardMaterial({
      map: frontCoverTex,
      roughness: 0.72,
      metalness: 0.14,
    });
    const inside = new THREE.MeshStandardMaterial({
      color: '#222C42',
      roughness: 0.85,
      metalness: 0.04,
    });
    return [edge, edge, edge, edge, front, inside];
  }, [frontCoverTex]);

  const backCoverMaterials = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({
      color: '#171E2E',
      roughness: 0.78,
      metalness: 0.08,
    });
    const inside = new THREE.MeshStandardMaterial({
      color: '#222C42',
      roughness: 0.85,
      metalness: 0.04,
    });
    const back = new THREE.MeshStandardMaterial({
      map: backCoverTex,
      roughness: 0.76,
      metalness: 0.1,
    });
    return [edge, edge, edge, edge, inside, back];
  }, [backCoverTex]);

  useEffect(() => {
    return () => {
      frontCoverMaterials.forEach((m) => m.dispose());
      backCoverMaterials.forEach((m) => m.dispose());
    };
  }, [frontCoverMaterials, backCoverMaterials]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const parallaxLerp = reducedMotion ? 1 : Math.min(1, delta * 8);

    const target = isOpen ? 1 : 0;
    if (reducedMotion) {
      coverProgressRef.current = target;
    } else if (coverProgressRef.current !== target) {
      const durationMs = 520;
      const t = Math.min(1, (performance.now() - coverAnimRef.current.startMs) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      coverProgressRef.current = THREE.MathUtils.lerp(coverAnimRef.current.from, target, eased);
      if (t >= 1) coverProgressRef.current = target;
    }

    const openProgress = coverProgressRef.current;

    if (rootRef.current) {
      // Deterministic slide from centered closed cover (-PAGE_WIDTH/2) to centered open spine (0)
      const baseX = THREE.MathUtils.lerp(-PAGE_WIDTH / 2, 0, openProgress);
      const hoverLift = !isOpen && coverHovered && !reducedMotion ? 0.06 : 0;
      const baseY = THREE.MathUtils.lerp(0.18 + hoverLift, 0.06, openProgress);
      const baseRotX = THREE.MathUtils.lerp(-0.14, 0, openProgress);
      const baseRotY = THREE.MathUtils.lerp(
        coverHovered && !reducedMotion ? -0.05 : -0.12,
        0,
        openProgress
      );
      const baseRotZ = THREE.MathUtils.lerp(0.02, 0, openProgress);

      const px = reducedMotion ? 0 : state.pointer.x;
      const py = reducedMotion ? 0 : state.pointer.y;
      const parallaxScale = THREE.MathUtils.lerp(0.07, 0.012, openProgress);

      rootRef.current.position.x = baseX;
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, baseY, parallaxLerp);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        baseRotX - py * parallaxScale * 0.6,
        parallaxLerp
      );
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        baseRotY + px * parallaxScale,
        parallaxLerp
      );
      rootRef.current.rotation.z = baseRotZ;
    }

    if (frontCoverPivotRef.current) {
      frontCoverPivotRef.current.rotation.y = -openProgress * Math.PI;
      const closedZ = (INNER_LEAVES_COUNT + 1) * PAGE_DEPTH + COVER_THICKNESS * 0.52;
      const openZ = -COVER_THICKNESS * 0.55;
      frontCoverPivotRef.current.position.z = THREE.MathUtils.lerp(closedZ, openZ, openProgress);
    }

    if (ribbonRef.current && !reducedMotion) {
      ribbonRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.4) * 0.025;
    }
  });

  const pageStackHeight = (INNER_LEAVES_COUNT + 2) * PAGE_DEPTH;

  return (
    <group ref={rootRef} position={[-PAGE_WIDTH / 2, 0, 0]}>
      {/* Rigid Spine */}
      <mesh
        position={[-COVER_THICKNESS * 0.55, 0, pageStackHeight * 0.35]}
        castShadow
        receiveShadow
      >
        <boxGeometry
          args={[
            COVER_THICKNESS * 1.15,
            COVER_HEIGHT,
            pageStackHeight + COVER_THICKNESS * 2.1,
          ]}
        />
        <meshStandardMaterial map={spineTex} roughness={0.78} metalness={0.12} />
      </mesh>

      {/* Rigid Back Cover Board */}
      <mesh
        position={[COVER_WIDTH / 2 - COVER_OVERHANG * 0.15, 0, -COVER_THICKNESS * 0.65]}
        material={backCoverMaterials}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[COVER_WIDTH, COVER_HEIGHT, COVER_THICKNESS]} />
      </mesh>

      {/* Base Cream Paper Block backing (right side physical thickness) */}
      <mesh position={[PAGE_WIDTH / 2, 0, -PAGE_DEPTH * 0.8]} receiveShadow>
        <boxGeometry args={[PAGE_WIDTH - 0.01, PAGE_HEIGHT - 0.01, PAGE_DEPTH * 2.2]} />
        <meshStandardMaterial color="#EFE8DC" roughness={0.92} />
      </mesh>

      {/* Final Resting Sheet (Spread 7 Right Face) */}
      <mesh position={[PAGE_WIDTH / 2, 0, PAGE_DEPTH * 0.5]} receiveShadow>
        <planeGeometry args={[PAGE_WIDTH, PAGE_HEIGHT]} />
        <meshStandardMaterial map={spread7RightTex} roughness={0.86} metalness={0.02} />
      </mesh>

      {/* Terracotta Ribbon Bookmark peeking beneath bottom edge */}
      <mesh
        ref={ribbonRef}
        position={[PAGE_WIDTH * 0.32, -PAGE_HEIGHT / 2 - 0.12, PAGE_DEPTH * 0.3]}
        castShadow
      >
        <boxGeometry args={[0.075, 0.36, 0.004]} />
        <meshStandardMaterial color="#E05A47" roughness={0.78} metalness={0.04} />
      </mesh>

      {/* 6 Curving 5-Bone SkinnedMesh Leaves (Spreads 1..7) */}
      {leafTextures.map((texPair, idx) => {
        const leafNum = idx + 1;
        return (
          <BookSheet
            key={leafNum}
            leafIndex={leafNum}
            totalLeaves={INNER_LEAVES_COUNT + 1}
            turned={spreadIndex >= leafNum + 1}
            frontTexture={texPair.front}
            backTexture={texPair.back}
            reducedMotion={reducedMotion}
          />
        );
      })}

      {/* Rigid Front Hardcover Board + Inside Spread 1 Left Paste-Down */}
      <group
        ref={frontCoverPivotRef}
        position={[0, 0, (INNER_LEAVES_COUNT + 1) * PAGE_DEPTH + COVER_THICKNESS * 0.52]}
      >
        <mesh
          position={[COVER_WIDTH / 2 - COVER_OVERHANG * 0.15, 0, 0]}
          material={frontCoverMaterials}
          castShadow
          receiveShadow
          onClick={(e) => {
            if (!isOpen) {
              e.stopPropagation();
              onOpenBook();
            }
          }}
          onPointerOver={(e) => {
            if (!isOpen) {
              e.stopPropagation();
              setCoverHovered(true);
            }
          }}
          onPointerOut={() => setCoverHovered(false)}
        >
          <boxGeometry args={[COVER_WIDTH, COVER_HEIGHT, COVER_THICKNESS]} />
        </mesh>

        {/* Inside Front Cover Paste-Down Paper (Spread 1 Left) */}
        <mesh
          position={[PAGE_WIDTH / 2, 0, -COVER_THICKNESS * 0.515]}
          rotation={[0, Math.PI, 0]}
          receiveShadow
        >
          <planeGeometry args={[PAGE_WIDTH, PAGE_HEIGHT]} />
          <meshStandardMaterial map={spread1LeftTex} roughness={0.86} metalness={0.02} />
        </mesh>
      </group>
    </group>
  );
}
