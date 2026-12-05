import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { easing } from 'maath';
import * as THREE from 'three';
import { bookMotionState } from './bookMotionState';

interface SpatialAtmosphereProps {
  count: number;
  zoomed: boolean;
  drawerOpen: boolean;
  reducedMotion: boolean;
}

interface ParticleMeta {
  phases: Float32Array;
  depthFactors: Float32Array;
}

function createSoftBokehTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.35, 'rgba(255, 249, 238, 0.72)');
  grad.addColorStop(0.75, 'rgba(242, 210, 155, 0.18)');
  grad.addColorStop(1, 'rgba(242, 210, 155, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Single-DrawCall ambient editorial bokeh motes framing the studio book.
 * Responds gently to pointer velocity and page-flip air gusts while keeping
 * the central reading safe zone unobstructed.
 */
export function SpatialAtmosphere({
  count,
  zoomed,
  drawerOpen,
  reducedMotion,
}: SpatialAtmosphereProps) {
  const materialRef = useRef<THREE.PointsMaterial>(null);

  const bokehTex = useMemo(() => createSoftBokehTexture(), []);

  const { geometry, meta } = useMemo(() => {
    const safeCount = Math.max(0, count);
    const positions = new Float32Array(safeCount * 3);
    const colors = new Float32Array(safeCount * 3);
    const phases = new Float32Array(safeCount);
    const depthFactors = new Float32Array(safeCount);

    const warmCream = new THREE.Color('#FFF9EE');
    const warmGold = new THREE.Color('#F2D29B');
    const c = new THREE.Color();

    let seed = 73913;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < safeCount; i++) {
      let x = (nextRand() * 2 - 1) * 2.8;
      const y = (nextRand() * 2 - 1) * 1.5;
      let z = -0.85 + nextRand() * 2.1;

      // Push particles out of the central foreground reading safe zone
      if (z > 0.12 && Math.abs(x) < 1.48 && Math.abs(y) < 0.98) {
        if (nextRand() > 0.45) {
          x = (x >= 0 ? 1 : -1) * (1.52 + nextRand() * 1.25);
        } else {
          z = -0.35 - nextRand() * 0.5;
        }
      }

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      phases[i] = nextRand() * Math.PI * 2;
      depthFactors[i] = 0.45 + nextRand() * 0.75;

      c.copy(nextRand() > 0.45 ? warmGold : warmCream);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particleMeta: ParticleMeta = { phases, depthFactors };
    return { geometry: geom, meta: particleMeta };
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      bokehTex?.dispose();
    };
  }, [bokehTex]);

  useFrame((state, rawDelta) => {
    if (reducedMotion || count <= 0) return;

    const delta = Math.min(rawDelta, 0.05);
    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const t = state.clock.elapsedTime;
    const motionMuted = drawerOpen;

    const velX = motionMuted ? 0 : bookMotionState.pointerVelX;
    const velY = motionMuted ? 0 : bookMotionState.pointerVelY;

    const flipElapsed = performance.now() - bookMotionState.lastFlipAt;
    const flipBell =
      flipElapsed >= 0 && flipElapsed < 480
        ? bookMotionState.lastFlipDir *
          0.32 *
          Math.sin((flipElapsed / 480) * Math.PI)
        : 0;

    const presentElapsed = performance.now() - bookMotionState.lastPresentAt;
    const presentLift =
      bookMotionState.lastPresentAt > 0 && presentElapsed >= 0 && presentElapsed < 760
        ? 0.24 * Math.sin((presentElapsed / 760) * Math.PI)
        : 0;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      let x = arr[idx];
      let y = arr[idx + 1];
      const z = arr[idx + 2];

      const phase = meta.phases[i];
      const df = meta.depthFactors[i];
      const flipGust = flipBell * Math.exp(-Math.abs(x));

      x += (0.018 * Math.sin(0.7 * t + phase) + 0.14 * velX * df + flipGust) * delta;
      y +=
        (0.024 + 0.012 * Math.cos(0.9 * t + phase) + 0.1 * velY * df + presentLift * df) *
        delta;

      if (x > 2.85) x = -2.85;
      else if (x < -2.85) x = 2.85;
      if (y > 1.55) y = -1.55;
      else if (y < -1.55) y = 1.55;

      // Gently nudge foreground drift clear of central reading face
      if (z > 0.15 && Math.abs(x) < 1.42 && Math.abs(y) < 0.94) {
        x += (x >= 0 ? 1 : -1) * 0.45 * delta;
      }

      arr[idx] = x;
      arr[idx + 1] = y;
    }

    posAttr.needsUpdate = true;

    if (materialRef.current) {
      const targetOpacity = drawerOpen ? 0.08 : zoomed ? 0.11 : 0.28;
      easing.damp(materialRef.current, 'opacity', targetOpacity, 0.25, delta);
    }
  });

  if (count <= 0 || reducedMotion || !bokehTex) {
    return null;
  }

  return (
    <points geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        ref={materialRef}
        map={bokehTex}
        size={0.072}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.28}
        depthWrite={false}
      />
    </points>
  );
}
