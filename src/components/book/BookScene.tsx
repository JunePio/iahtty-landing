import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment } from '@react-three/drei';
import * as THREE from 'three';
import type { Lang } from '../../data/pages';
import type { StudioPropSpec } from '../../data/studioProps';
import { PAGE_HEIGHT, PAGE_WIDTH, type SpreadScreenBounds } from './bookConstants';
import { HardcoverBook } from './HardcoverBook';
import { StudioPropsLayer } from './StudioProps';

interface BookSceneProps {
  spreadIndex: number;
  lang: Lang;
  reducedMotion: boolean;
  onOpenBook: () => void;
  onSelectProp: (spec: StudioPropSpec) => void;
  onSpreadBoundsChange: (bounds: SpreadScreenBounds) => void;
  onSceneReady: () => void;
}

export function BookScene({
  spreadIndex,
  lang,
  reducedMotion,
  onOpenBook,
  onSelectProp,
  onSpreadBoundsChange,
  onSceneReady,
}: BookSceneProps) {
  const { camera, size } = useThree();
  const isOpen = spreadIndex > 0;
  const lastBoundsRef = useRef<SpreadScreenBounds | null>(null);
  const readySignaledRef = useRef(false);

  // Project resting open-spread corners to 2D viewport coordinates for razor-sharp DOM alignment
  const topLeftVec = useRef(new THREE.Vector3());
  const bottomRightVec = useRef(new THREE.Vector3());

  useEffect(() => {
    if (!readySignaledRef.current) {
      readySignaledRef.current = true;
      onSceneReady();
    }
  }, [onSceneReady]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const lerp = reducedMotion ? 1 : Math.min(1, delta * 4.8);

    // Responsive camera distance so both the hardcover book AND side 3D studio props fit cleanly inside the viewport
    const aspect = size.width / Math.max(1, size.height);
    const openDistance = aspect < 1.35 ? 5.65 : aspect < 1.55 ? 5.15 : 4.78;
    const closedDistance = aspect < 1.35 ? 5.55 : 5.05;

    const targetZ = isOpen ? openDistance : closedDistance;
    const targetY = isOpen ? 0.02 : 0.04;
    const px = reducedMotion ? 0 : state.pointer.x * (isOpen ? 0.03 : 0.1);
    const py = reducedMotion ? 0 : state.pointer.y * (isOpen ? 0.02 : 0.06);

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, px, lerp);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY + py, lerp);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, lerp);
    camera.lookAt(0, isOpen ? 0.04 : 0.04, 0);

    // Compute projected 2D pixel rectangle of the resting open double-page spread (centered at y = 0.06)
    if (isOpen) {
      const margin = 0.02;
      const bookOffsetY = 0.06;
      topLeftVec.current.set(-(PAGE_WIDTH - margin), bookOffsetY + PAGE_HEIGHT / 2 - margin, 0.045);
      bottomRightVec.current.set(PAGE_WIDTH - margin, bookOffsetY - (PAGE_HEIGHT / 2 - margin), 0.045);

      topLeftVec.current.project(camera);
      bottomRightVec.current.project(camera);

      const left = Math.round(((topLeftVec.current.x + 1) / 2) * size.width);
      const top = Math.round(((-topLeftVec.current.y + 1) / 2) * size.height);
      const right = Math.round(((bottomRightVec.current.x + 1) / 2) * size.width);
      const bottom = Math.round(((-bottomRightVec.current.y + 1) / 2) * size.height);

      const nextBounds: SpreadScreenBounds = {
        left,
        top,
        width: Math.max(320, right - left),
        height: Math.max(260, bottom - top),
      };

      const prev = lastBoundsRef.current;
      if (
        !prev ||
        Math.abs(prev.left - nextBounds.left) > 2 ||
        Math.abs(prev.top - nextBounds.top) > 2 ||
        Math.abs(prev.width - nextBounds.width) > 2 ||
        Math.abs(prev.height - nextBounds.height) > 2
      ) {
        lastBoundsRef.current = nextBounds;
        onSpreadBoundsChange(nextBounds);
      }
    }
  });

  return (
    <>
      {/* Studio soft three-point lighting */}
      <hemisphereLight args={['#FFFDF8', '#C9C1B4', 0.95]} />
      <directionalLight
        position={[3.4, 5.2, 4.6]}
        intensity={1.35}
        color="#FFF7EA"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />
      <directionalLight position={[-4.2, 2.6, 2.4]} intensity={0.48} color="#DCE6F5" />
      <pointLight position={[0, -1.8, 2.8]} intensity={0.22} color="#F2D29B" />

      {/* Subtle studio IBL for brass & PBR prop reflections */}
      <Environment preset="studio" environmentIntensity={0.35} />

      <HardcoverBook
        spreadIndex={spreadIndex}
        lang={lang}
        reducedMotion={reducedMotion}
        onOpenBook={onOpenBook}
      />

      <StudioPropsLayer
        spreadIndex={spreadIndex}
        reducedMotion={reducedMotion}
        onSelectProp={onSelectProp}
      />

      <ContactShadows
        position={[0, -1.24, 0]}
        opacity={0.36}
        scale={11}
        blur={2.4}
        far={3.5}
        color="#1A2234"
      />
    </>
  );
}
