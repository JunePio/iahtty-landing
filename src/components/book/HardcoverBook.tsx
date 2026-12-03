import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { easing } from 'maath';
import * as THREE from 'three';
import { TOTAL_SPREADS, type Lang } from '../../data/pages';
import {
  renderCoverTexture,
  renderEndpaperTexture,
  renderPageTexture,
} from '../../utils/renderPageTexture';
import {
  COVER_HEIGHT,
  COVER_THICKNESS,
  COVER_WIDTH,
  EASING_FACTOR,
  PAGE_DEPTH,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  SHEET_Z_GAP,
  TOTAL_SHEETS,
} from './bookConstants';
import { BookSheet } from './BookSheet';

interface HardcoverBookProps {
  delayedPage: number;
  lang: Lang;
  fontsReady: boolean;
  zoomed: boolean;
  reducedMotion: boolean;
  onOpenBook: () => void;
  onNextPage: () => void;
  onPrevPage: () => void;
}

export function HardcoverBook({
  delayedPage,
  lang,
  fontsReady,
  zoomed,
  reducedMotion,
  onOpenBook,
  onNextPage,
  onPrevPage,
}: HardcoverBookProps) {
  const rigRef = useRef<THREE.Group>(null);
  const centerGroupRef = useRef<THREE.Group>(null);
  const frontCoverPivotRef = useRef<THREE.Group>(null);
  const spineMeshRef = useRef<THREE.Mesh>(null);
  const [coverHovered, setCoverHovered] = useState(false);

  const bookOpened = delayedPage > 0;

  useEffect(() => {
    if (!bookOpened && coverHovered) {
      document.body.style.cursor = 'pointer';
    } else if (!coverHovered) {
      document.body.style.cursor = '';
    }
    return () => {
      document.body.style.cursor = '';
    };
  }, [bookOpened, coverHovered]);

  // Regenerate textures once fonts are confirmed ready or language switches
  const frontCoverTex = useMemo(
    () => renderCoverTexture('front', lang),
    [lang, fontsReady]
  );
  const backCoverTex = useMemo(
    () => renderCoverTexture('back', lang),
    [lang, fontsReady]
  );
  const spineTex = useMemo(
    () => renderCoverTexture('spine', lang),
    [lang, fontsReady]
  );
  const endpaperTex = useMemo(() => renderEndpaperTexture(), [fontsReady]);

  // 8 SkinnedMesh sheets (0..7):
  // Sheet 0: Front = Endpaper, Back = Spread 1 Left (p.01)
  // Sheet k (1..6): Front = Spread k Right, Back = Spread k+1 Left
  // Sheet 7: Front = Spread 7 Right (p.14), Back = Endpaper
  const sheetTextures = useMemo(() => {
    return Array.from({ length: TOTAL_SHEETS }, (_, idx) => {
      if (idx === 0) {
        return {
          front: endpaperTex,
          back: renderPageTexture(1, 'left', lang),
        };
      }
      if (idx === TOTAL_SHEETS - 1) {
        return {
          front: renderPageTexture(TOTAL_SPREADS, 'right', lang),
          back: endpaperTex,
        };
      }
      return {
        front: renderPageTexture(idx, 'right', lang),
        back: renderPageTexture(idx + 1, 'left', lang),
      };
    });
  }, [lang, fontsReady, endpaperTex]);

  // Hardcover uses visibly higher roughness/matte bookcloth material than inner pages
  const frontCoverMaterials = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({
      color: '#171E2E',
      roughness: 0.9,
      metalness: 0.05,
    });
    const front = new THREE.MeshStandardMaterial({
      map: frontCoverTex,
      roughness: 0.88,
      metalness: 0.08,
    });
    const inside = new THREE.MeshStandardMaterial({
      color: '#222C42',
      roughness: 0.92,
      metalness: 0.03,
    });
    return [edge, edge, edge, edge, front, inside];
  }, [frontCoverTex]);

  const backCoverMaterials = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({
      color: '#171E2E',
      roughness: 0.9,
      metalness: 0.05,
    });
    const inside = new THREE.MeshStandardMaterial({
      color: '#222C42',
      roughness: 0.92,
      metalness: 0.03,
    });
    const back = new THREE.MeshStandardMaterial({
      map: backCoverTex,
      roughness: 0.88,
      metalness: 0.07,
    });
    return [edge, edge, edge, edge, inside, back];
  }, [backCoverTex]);

  useEffect(() => {
    return () => {
      frontCoverMaterials.forEach((m) => m.dispose());
      backCoverMaterials.forEach((m) => m.dispose());
    };
  }, [frontCoverMaterials, backCoverMaterials]);

  const targetEuler = useMemo(() => new THREE.Euler(), []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    // Smooth X centering shift between Closed Cover (offset = 0) and Open Spread (+PAGE_WIDTH / 2)
    if (centerGroupRef.current) {
      const targetShiftX = bookOpened ? PAGE_WIDTH / 2 : 0;
      const hoverLift = !bookOpened && coverHovered && !reducedMotion ? 0.04 : 0;
      const targetY = (bookOpened ? (zoomed ? 0.0 : 0.02) : 0.04) + hoverLift;

      if (reducedMotion) {
        centerGroupRef.current.position.x = targetShiftX;
        centerGroupRef.current.position.y = targetY;
      } else {
        easing.damp(centerGroupRef.current.position, 'x', targetShiftX, 0.24, delta);
        easing.damp(centerGroupRef.current.position, 'y', targetY, 0.22, delta);
      }
    }

    // Subtle pointer parallax via easing.dampE (calmed further when zoomed for effortless reading)
    if (rigRef.current) {
      const px = reducedMotion ? 0 : state.pointer.x;
      const py = reducedMotion ? 0 : state.pointer.y;

      const baseRotX = bookOpened ? (zoomed ? 0 : -0.015) : -0.055;
      const baseRotY = bookOpened ? 0 : coverHovered && !reducedMotion ? -0.05 : -0.12;
      const baseRotZ = bookOpened ? 0 : 0.012;

      const zoomDamp = zoomed ? 0.3 : 1;
      const tiltX = (bookOpened ? 0.022 : 0.06) * zoomDamp;
      const tiltY = (bookOpened ? 0.036 : 0.09) * zoomDamp;

      targetEuler.set(baseRotX - py * tiltX, baseRotY + px * tiltY, baseRotZ);

      if (reducedMotion) {
        rigRef.current.rotation.copy(targetEuler);
      } else {
        easing.dampE(rigRef.current.rotation, targetEuler, 0.24, delta);
      }
    }

    // Front Hardcover rigid board hinge rotation & anti-clipping Z offset
    if (frontCoverPivotRef.current) {
      const targetAngle = bookOpened ? -Math.PI : 0;
      const closedZ = TOTAL_SHEETS * SHEET_Z_GAP + COVER_THICKNESS * 0.5 + 0.002;
      const openZ = -SHEET_Z_GAP - COVER_THICKNESS * 0.5 - 0.002;
      const targetZ = bookOpened ? openZ : closedZ;

      if (reducedMotion) {
        frontCoverPivotRef.current.rotation.y = targetAngle;
        frontCoverPivotRef.current.position.z = targetZ;
      } else {
        const coverSmooth = bookOpened ? EASING_FACTOR * 0.92 : EASING_FACTOR * 1.08;
        easing.dampAngle(frontCoverPivotRef.current.rotation, 'y', targetAngle, coverSmooth, delta);
        easing.damp(frontCoverPivotRef.current.position, 'z', targetZ, 0.16, delta);
      }
    }

    // Tuck rigid spine smoothly behind the opened book gutter so it never pokes through the pages
    if (spineMeshRef.current) {
      const stackH = TOTAL_SHEETS * SHEET_Z_GAP;
      const closedSpineZ = stackH * 0.42;
      const openSpineZ = -SHEET_Z_GAP - COVER_THICKNESS * 0.9;
      const targetSpineZ = bookOpened ? openSpineZ : closedSpineZ;
      const targetScaleZ = bookOpened ? 0.34 : 1;

      if (reducedMotion) {
        spineMeshRef.current.position.z = targetSpineZ;
        spineMeshRef.current.scale.z = targetScaleZ;
      } else {
        easing.damp(spineMeshRef.current.position, 'z', targetSpineZ, 0.2, delta);
        easing.damp(spineMeshRef.current.scale, 'z', targetScaleZ, 0.2, delta);
      }
    }
  });

  const stackHeight = TOTAL_SHEETS * SHEET_Z_GAP;
  const backCoverZ = -SHEET_Z_GAP - COVER_THICKNESS * 0.5 - 0.002;

  const handleCoverClick = (e: ThreeEvent<MouseEvent>) => {
    if (bookOpened || e.delta > 8) return;
    e.stopPropagation();
    onOpenBook();
  };

  return (
    <group ref={rigRef}>
      {/* Inner shift group: spine starts at -PAGE_WIDTH/2 so closed cover is centered at x = 0 */}
      <group ref={centerGroupRef} position={[0, 0.04, 0]}>
        <group position={[-PAGE_WIDTH / 2, 0, 0]}>
          {/* Rigid Hardcover Spine */}
          <mesh
            ref={spineMeshRef}
            position={[-COVER_THICKNESS * 0.52, 0, stackHeight * 0.42]}
            castShadow
            receiveShadow
          >
            <boxGeometry
              args={[
                COVER_THICKNESS * 1.15,
                COVER_HEIGHT,
                stackHeight + COVER_THICKNESS * 2.2,
              ]}
            />
            <meshStandardMaterial map={spineTex} roughness={0.9} metalness={0.06} />
          </mesh>

          {/* Rigid Back Cover Board */}
          <mesh
            position={[COVER_WIDTH / 2 - 0.01, 0, backCoverZ]}
            material={backCoverMaterials}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[COVER_WIDTH, COVER_HEIGHT, COVER_THICKNESS]} />
          </mesh>

          {/* Terracotta Bookmark Ribbon peeking beneath bottom page edge */}
          <mesh
            position={[PAGE_WIDTH * 0.34, -PAGE_HEIGHT / 2 - 0.045, -PAGE_DEPTH * 0.4]}
            castShadow
          >
            <boxGeometry args={[0.062, 0.15, 0.0035]} />
            <meshStandardMaterial color="#E05A47" roughness={0.84} metalness={0.02} />
          </mesh>

          {/* 8 Subdivided 30-segment SkinnedMesh Sheets */}
          {sheetTextures.map((texPair, sheetIdx) => {
            const isOpened = sheetIdx < delayedPage;
            const isTopLeft = bookOpened && sheetIdx === delayedPage - 1;
            const isTopRight = bookOpened && sheetIdx === delayedPage && delayedPage < TOTAL_SPREADS;
            const isInteractive = isTopLeft || isTopRight;

            return (
              <BookSheet
                key={sheetIdx}
                sheetIndex={sheetIdx}
                opened={isOpened}
                bookOpened={bookOpened}
                interactive={isInteractive}
                frontTexture={texPair.front}
                backTexture={texPair.back}
                reducedMotion={reducedMotion}
                onClickSheet={() => {
                  if (isTopRight) onNextPage();
                  else if (isTopLeft) onPrevPage();
                }}
              />
            );
          })}

          {/* Rigid Front Hardcover Board */}
          <group
            ref={frontCoverPivotRef}
            position={[0, 0, TOTAL_SHEETS * SHEET_Z_GAP + COVER_THICKNESS * 0.5 + 0.002]}
          >
            <mesh
              position={[COVER_WIDTH / 2 - 0.01, 0, 0]}
              material={frontCoverMaterials}
              castShadow
              receiveShadow
              onClick={handleCoverClick}
              onPointerOver={(e) => {
                if (!bookOpened) {
                  e.stopPropagation();
                  setCoverHovered(true);
                }
              }}
              onPointerOut={() => {
                if (coverHovered) setCoverHovered(false);
              }}
            >
              <boxGeometry args={[COVER_WIDTH, COVER_HEIGHT, COVER_THICKNESS]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
