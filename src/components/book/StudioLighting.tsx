import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { ContactShadows, Environment } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';
import { type PerformanceConfig } from '../../hooks/usePerformanceTier';
import { COVER_HEIGHT } from './bookConstants';
import { bookMotionState } from './bookMotionState';

interface StudioLightingProps {
  isOpen: boolean;
  isFlipping: boolean;
  zoomed: boolean;
  drawerOpen: boolean;
  reducedMotion: boolean;
  perfConfig: PerformanceConfig;
}

function createRadialGlowTexture(
  innerColor: string,
  outerColor: string
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.55, outerColor);
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function StudioLighting({
  isOpen,
  isFlipping,
  zoomed,
  drawerOpen,
  reducedMotion,
  perfConfig,
}: StudioLightingProps) {
  const sheenLightRef = useRef<THREE.PointLight>(null);
  const [shadowActive, setShadowActive] = useState(true);
  const activeUntilRef = useRef<number>(performance.now() + 900);

  const lightPoolTex = useMemo(
    () => createRadialGlowTexture('rgba(255, 250, 241, 0.58)', 'rgba(242, 210, 155, 0.14)'),
    []
  );
  const fallbackShadowTex = useMemo(
    () => createRadialGlowTexture('rgba(26, 34, 52, 0.34)', 'rgba(26, 34, 52, 0.08)'),
    []
  );

  useEffect(() => {
    return () => {
      lightPoolTex?.dispose();
      fallbackShadowTex?.dispose();
    };
  }, [lightPoolTex, fallbackShadowTex]);

  // Wake ContactShadows briefly on page flips or open/close transitions, then freeze idle rebakes
  useEffect(() => {
    activeUntilRef.current = performance.now() + 850;
    setShadowActive(true);
  }, [isOpen, isFlipping]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const now = performance.now();

    // Pointer-driven Specular Sheen PointLight for hardcover gold foil highlights
    const sheen = sheenLightRef.current;
    if (sheen) {
      const motionMuted = reducedMotion || drawerOpen;
      const px = motionMuted ? 0 : bookMotionState.pointerX;
      const py = motionMuted ? 0 : bookMotionState.pointerY;

      const presentP = bookMotionState.presentProgress;
      const targetX = px * 1.65;
      const targetY = py * 1.15 + THREE.MathUtils.lerp(0.68, 0.18, presentP);
      const targetZ = isOpen ? 1.55 : THREE.MathUtils.lerp(0.95, 1.35, presentP);

      const baseIntensity = !isOpen ? THREE.MathUtils.lerp(0.72, 0.58, presentP) : zoomed ? 0.16 : 0.3;
      const shimmer = motionMuted
        ? 0
        : 0.14 * Math.min(1, bookMotionState.pointerSpeed / 3.5);
      const targetIntensity = baseIntensity + shimmer;

      if (reducedMotion) {
        sheen.position.set(targetX, targetY, targetZ);
        sheen.intensity = baseIntensity;
      } else {
        easing.damp3(sheen.position, [targetX, targetY, targetZ], 0.16, delta);
        easing.damp(sheen, 'intensity', targetIntensity, 0.18, delta);
      }
    }

    if (perfConfig.enableContactShadows) {
      const isPresenting =
        bookMotionState.presentProgress > 0.002 && bookMotionState.presentProgress < 0.998;
      const needsDynamicBake =
        isFlipping ||
        isPresenting ||
        bookMotionState.isDragging ||
        now < bookMotionState.propTransitionUntil;
      if (needsDynamicBake) {
        activeUntilRef.current = now + 750;
        if (!shadowActive) setShadowActive(true);
      } else if (shadowActive && now > activeUntilRef.current) {
        setShadowActive(false);
      }
    }
  });

  return (
    <>
      {/* Soft warm studio environment (isolated Suspense so HDR fetch never blocks first paint) */}
      <Suspense fallback={null}>
        <Environment preset="studio" environmentIntensity={0.28} />
      </Suspense>

      <ambientLight intensity={0.7} color="#FFFBF4" />

      <directionalLight
        position={[1.8, 3.2, 5.2]}
        intensity={0.94}
        color="#FFF8EC"
        castShadow
        shadow-mapSize-width={perfConfig.shadowMapSize}
        shadow-mapSize-height={perfConfig.shadowMapSize}
        shadow-bias={-0.0002}
        shadow-normalBias={0.022}
        shadow-radius={4}
        shadow-camera-near={1}
        shadow-camera-far={14}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
      />

      {/* Pointer-following warm specular highlight light */}
      <pointLight
        ref={sheenLightRef}
        position={[0, 0.18, 1.35]}
        intensity={0.58}
        color="#FFF1D6"
        distance={5.2}
        decay={1.8}
        castShadow={false}
      />

      {/* Subtle warm rim backlight for depth separation */}
      <directionalLight
        position={[-2.5, 1.9, -2.8]}
        intensity={0.26}
        color="#F2D29B"
        castShadow={false}
      />

      {/* Soft studio backdrop warm pool (positioned cleanly behind lying book & 12-object orbit ring) */}
      {lightPoolTex && (
        <mesh position={[0, -0.05, -2.8]} scale={[10.0, 7.0, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={lightPoolTex}
            transparent
            opacity={0.24}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Adaptive ContactShadows (rebakes only while active, freezes cleanly when settled) */}
      {perfConfig.enableContactShadows ? (
        <ContactShadows
          position={[0, -COVER_HEIGHT / 2 - 0.09, 0]}
          frames={shadowActive ? Infinity : 1}
          opacity={0.32}
          scale={8.2}
          blur={2.5}
          far={2.8}
          color="#1A2234"
        />
      ) : (
        fallbackShadowTex && (
          <mesh
            position={[0, -COVER_HEIGHT / 2 - 0.09, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[isOpen ? 4.4 : 2.6, 1.8, 1]}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={fallbackShadowTex}
              transparent
              opacity={0.52}
              depthWrite={false}
            />
          </mesh>
        )
      )}
    </>
  );
}
