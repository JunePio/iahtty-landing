import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';
import { STUDIO_BACKGROUNDS, type Lang } from '../../data/pages';
import { COVER_HEIGHT, COVER_WIDTH } from './bookConstants';
import { HardcoverBook } from './HardcoverBook';

interface BookSceneProps {
  currentPage: number;
  delayedPage: number;
  lang: Lang;
  fontsReady: boolean;
  zoomed: boolean;
  reducedMotion: boolean;
  onOpenBook: () => void;
  onNextPage: () => void;
  onPrevPage: () => void;
  onSceneReady: () => void;
}

export function BookScene({
  currentPage,
  delayedPage,
  lang,
  fontsReady,
  zoomed,
  reducedMotion,
  onOpenBook,
  onNextPage,
  onPrevPage,
  onSceneReady,
}: BookSceneProps) {
  const { camera, size } = useThree();
  const bgColorRef = useRef<THREE.Color>(null);
  const readySignaledRef = useRef(false);
  const targetBgColor = useMemo(() => new THREE.Color(STUDIO_BACKGROUNDS[0]), []);
  const lookAtVec = useMemo(() => new THREE.Vector3(0, 0.02, 0), []);

  const isOpen = delayedPage > 0;

  useEffect(() => {
    if (!readySignaledRef.current) {
      readySignaledRef.current = true;
      onSceneReady();
    }
  }, [onSceneReady]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    // Smoothly interpolate chapter background color
    const hex = STUDIO_BACKGROUNDS[currentPage] ?? STUDIO_BACKGROUNDS[0];
    targetBgColor.set(hex);
    if (bgColorRef.current) {
      if (reducedMotion) {
        bgColorRef.current.copy(targetBgColor);
      } else {
        easing.dampC(bgColorRef.current, targetBgColor, 0.35, delta);
      }
    }

    // Generous FOV-based framing so the 3D book fills 83% of viewport height (95% when zoomed)
    const persp = camera as THREE.PerspectiveCamera;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(persp.fov) / 2);
    const aspect = size.width / Math.max(1, size.height);

    const bookW = isOpen ? COVER_WIDTH * 2 : COVER_WIDTH;
    const bookH = COVER_HEIGHT;
    const heightFill = isOpen ? (zoomed ? 0.95 : 0.83) : 0.78;
    const widthFill = isOpen ? (zoomed ? 0.97 : 0.93) : 0.88;

    const distForHeight = bookH / (2 * tanHalfFov * heightFill);
    const distForWidth = bookW / (2 * tanHalfFov * aspect * widthFill);
    const targetZ = Math.max(distForHeight, distForWidth);

    const panX = reducedMotion ? 0 : state.pointer.x * (isOpen ? (zoomed ? 0.16 : 0.035) : 0.08);
    const panY = reducedMotion ? 0 : state.pointer.y * (isOpen ? (zoomed ? 0.14 : 0.025) : 0.045);
    const baseY = isOpen ? 0.01 : 0.03;

    const lookX = isOpen && zoomed && !reducedMotion ? state.pointer.x * 0.18 : 0;
    const lookY = baseY + (isOpen && zoomed && !reducedMotion ? state.pointer.y * 0.14 : 0.01);

    if (reducedMotion) {
      camera.position.set(0, baseY, targetZ);
      lookAtVec.set(0, baseY + 0.01, 0);
    } else {
      easing.damp(camera.position, 'x', panX, 0.28, delta);
      easing.damp(camera.position, 'y', baseY + panY, 0.28, delta);
      easing.damp(camera.position, 'z', targetZ, 0.26, delta);
      easing.damp(lookAtVec, 'x', lookX, 0.28, delta);
      easing.damp(lookAtVec, 'y', lookY, 0.28, delta);
    }
    camera.lookAt(lookAtVec);
  });

  return (
    <>
      <color ref={bgColorRef} attach="background" args={[STUDIO_BACKGROUNDS[0]]} />

      {/* Soft warm studio environment (isolated Suspense so HDR fetch never blocks first paint) */}
      <Suspense fallback={null}>
        <Environment preset="studio" environmentIntensity={0.28} />
      </Suspense>
      <ambientLight intensity={0.72} color="#FFFBF4" />
      <directionalLight
        position={[1.8, 3.2, 5.2]}
        intensity={0.96}
        color="#FFF8EC"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-normalBias={0.018}
        shadow-radius={4}
        shadow-camera-near={1}
        shadow-camera-far={14}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
      />

      <HardcoverBook
        delayedPage={delayedPage}
        lang={lang}
        fontsReady={fontsReady}
        zoomed={zoomed}
        reducedMotion={reducedMotion}
        onOpenBook={onOpenBook}
        onNextPage={onNextPage}
        onPrevPage={onPrevPage}
      />

      <ContactShadows
        position={[0, -COVER_HEIGHT / 2 - 0.09, 0]}
        opacity={0.32}
        scale={8.2}
        blur={2.5}
        far={2.8}
        color="#1A2234"
      />
    </>
  );
}
