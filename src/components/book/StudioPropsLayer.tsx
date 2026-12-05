import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';
import { STUDIO_PROPS, type StudioPropSpec } from '../../data/studioProps';
import { type PerformanceTier } from '../../hooks/usePerformanceTier';
import { useBookStore } from '../../store/useBookStore';
import { createSpringState, SPRING_PROP_HOVER, stepSpring1D } from '../../utils/springMath';
import { COVER_WIDTH, DRAG_DEADZONE_PX } from './bookConstants';
import { bookMotionState } from './bookMotionState';

// Verified C-infinity forward-elongated 3D elliptical orbit (0% 2D overlap with lying book cover)
const ORBIT_BASE_SPEED = 0.26; // rad/s (~24s per serene revolution)
const ORBIT_HOVER_FACTOR = 0.06;
const ORBIT_FRICTION = 2.8;
const ORBIT_CENTER_Y = -0.22;
const ORBIT_CENTER_Z = -0.5;
const ORBIT_RZ_FRONT = 1.78;
const ORBIT_RZ_BACK = 1.42;
const ORBIT_RZ_AVG = (ORBIT_RZ_FRONT + ORBIT_RZ_BACK) * 0.5;
const ORBIT_RZ_ASYM = (ORBIT_RZ_FRONT - ORBIT_RZ_BACK) * 0.5;
const ORBIT_TILT_FRONT_Y = 0.72;
const ORBIT_TILT_BACK_Y = 0.68;
const ORBIT_TILT_AVG_Y = (ORBIT_TILT_FRONT_Y + ORBIT_TILT_BACK_Y) * 0.5;
const ORBIT_TILT_ASYM_Y = (ORBIT_TILT_FRONT_Y - ORBIT_TILT_BACK_Y) * 0.5;

interface PropErrorBoundaryProps {
  children: ReactNode;
}

interface PropErrorBoundaryState {
  hasError: boolean;
}

class PropErrorBoundary extends Component<PropErrorBoundaryProps, PropErrorBoundaryState> {
  constructor(props: PropErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): PropErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

interface OrbitRingDriverProps {
  bookPresented: boolean;
  selectedPropId: string | null;
  drawerOpen: boolean;
  reducedMotion: boolean;
}

/**
 * Single lightweight driver mounted BEFORE the 12 SingleStudioProp instances so
 * bookMotionState.orbitAngle updates once per frame before props sample their orbital coordinates.
 */
function OrbitRingDriver({
  bookPresented,
  selectedPropId,
  drawerOpen,
  reducedMotion,
}: OrbitRingDriverProps) {
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    if (reducedMotion || drawerOpen) {
      bookMotionState.orbitAngularVel = 0;
      return;
    }

    if (bookMotionState.isOrbitDragging) {
      return;
    }

    const fullyPresented = bookPresented && bookMotionState.presentProgress >= 0.99;
    let targetSpeedFactor = 1;
    if (fullyPresented) {
      targetSpeedFactor = 0;
    } else if (!bookPresented && selectedPropId !== null) {
      targetSpeedFactor = 0;
    } else if (!bookPresented && bookMotionState.hoveredPropId !== null) {
      targetSpeedFactor = ORBIT_HOVER_FACTOR;
    }

    easing.damp(bookMotionState, 'orbitSpeedFactor', targetSpeedFactor, 0.16, delta);

    if (Math.abs(bookMotionState.orbitAngularVel) > 0.002) {
      bookMotionState.orbitAngularVel *= Math.exp(-ORBIT_FRICTION * delta);
    } else {
      bookMotionState.orbitAngularVel = 0;
    }

    const totalSpeed =
      ORBIT_BASE_SPEED * bookMotionState.orbitSpeedFactor + bookMotionState.orbitAngularVel;
    if (Math.abs(totalSpeed) > 1e-4) {
      bookMotionState.orbitAngle += totalSpeed * delta;
    }
  });

  return null;
}

interface SingleStudioPropProps {
  spec: StudioPropSpec;
  orbitIndex: number;
  totalOrbitCount: number;
  isOpen: boolean;
  isActiveStageProp: boolean;
  isSelected: boolean;
  zoomed: boolean;
  drawerOpen: boolean;
  reducedMotion: boolean;
  perfTier: PerformanceTier;
  onSelect: (spec: StudioPropSpec) => void;
}

function SingleStudioProp({
  spec,
  orbitIndex,
  totalOrbitCount,
  isOpen,
  isActiveStageProp,
  isSelected,
  zoomed,
  drawerOpen,
  reducedMotion,
  perfTier,
  onSelect,
}: SingleStudioPropProps) {
  const { scene } = useGLTF(spec.modelPath);
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const entryRef = useRef(0);
  const visibilityScaleRef = useRef(0);
  const spinRemainingRef = useRef(0);
  const orbitSelfSpinRef = useRef(0);
  const liftSpringRef = useRef(createSpringState(0));
  const hasPlacedRef = useRef(false);

  const phaseOffset = useMemo(
    () => (spec.side === 'left' ? 0.4 : 2.1) + orbitIndex * 0.55,
    [spec.side, orbitIndex]
  );

  // Clone cached GLTF scene without disposing shared cached geometries/materials
  const normalizedScene = useMemo(() => {
    const cloned = scene.clone(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = spec.baseScale / maxDim;

    cloned.scale.setScalar(scale);
    cloned.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });

    return cloned;
  }, [scene, spec.baseScale]);

  // Conserve shadow map cost on low-tier devices for non-active orbiting props
  useEffect(() => {
    const allowShadow = isActiveStageProp || perfTier !== 'low';
    normalizedScene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = allowShadow;
      }
    });
  }, [normalizedScene, isActiveStageProp, perfTier]);

  const sideSign = spec.side === 'left' ? -1 : 1;

  useEffect(() => {
    return () => {
      if (bookMotionState.hoveredPropId === spec.id) {
        bookMotionState.hoveredPropId = null;
      }
      const store = useBookStore.getState();
      if (store.cursorHint === 'inspect') {
        store.setCursorHint('default');
      }
    };
  }, [spec.id]);

  useEffect(() => {
    if ((zoomed || drawerOpen) && hovered) {
      setHovered(false);
      if (bookMotionState.hoveredPropId === spec.id) {
        bookMotionState.hoveredPropId = null;
      }
      const store = useBookStore.getState();
      if (store.cursorHint === 'inspect') {
        store.setCursorHint('default');
      }
    }
  }, [zoomed, drawerOpen, hovered, spec.id]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const group = groupRef.current;
    if (!group) return;

    const presentP = THREE.MathUtils.clamp(bookMotionState.presentProgress, 0, 1);
    const morphT = presentP * presentP * (3 - 2 * presentP);
    const inOrbitPhase = presentP < 0.995;

    // 1. Compute C-infinity forward-elongated 3D elliptical orbital pose framing the lying book
    const phi = bookMotionState.orbitAngle + (orbitIndex / totalOrbitCount) * Math.PI * 2;
    const sinPhi = Math.sin(phi); // +1 front, -1 back
    const sinPhi2 = sinPhi * sinPhi;
    const cosPhi = Math.cos(phi);
    const depthFrac = (sinPhi + 1) * 0.5;
    const visHalfW = Math.max(1.5, bookMotionState.visibleHalfWidth);
    const rx = THREE.MathUtils.clamp(visHalfW * 0.85, 1.68, 2.3);

    const orbitX = cosPhi * rx;
    const orbitZ = ORBIT_CENTER_Z + ORBIT_RZ_AVG * sinPhi + ORBIT_RZ_ASYM * sinPhi2;
    const orbitY = ORBIT_CENTER_Y - ORBIT_TILT_AVG_Y * sinPhi - ORBIT_TILT_ASYM_Y * sinPhi2;
    const vpScale = THREE.MathUtils.clamp(visHalfW / 2.2, 0.82, 1.0);
    const orbitBaseScale = THREE.MathUtils.lerp(0.52, 0.6, depthFrac) * vpScale;

    // 2. Compute settled stage side-margin pose (for active cover / spread props once book rises)
    const bookHalfW = isOpen ? COVER_WIDTH : COVER_WIDTH * 0.5;
    const margin = visHalfW - bookHalfW;
    const canShowStage = !zoomed && !drawerOpen && margin >= 0.46;
    const stageX = sideSign * (bookHalfW + THREE.MathUtils.clamp(margin * 0.52, 0.34, 0.78));
    const stageY = spec.yOffset;
    const stageZ = spec.side === 'left' ? 0.04 : 0.08;
    const marginScale = THREE.MathUtils.clamp(margin / 0.72, 0.68, 1.0);
    const maxSafeScale = (margin * 0.82) / Math.max(0.01, spec.baseScale);
    const stageScale = canShowStage ? Math.min(marginScale, maxSafeScale) : 0;

    // 3. Smoothly morph between orbital halo (presentP=0) and stage slot / radial disperse (presentP=1)
    if (reducedMotion) {
      entryRef.current = 1;
    } else {
      entryRef.current = Math.min(1, entryRef.current + delta * 2.4);
    }
    const entryEase = 1 - Math.pow(1 - entryRef.current, 3);

    let targetX: number;
    let targetY: number;
    let targetZ: number;
    let baseScale: number;
    let shouldShow: boolean;

    if (isActiveStageProp) {
      shouldShow = !drawerOpen && (inOrbitPhase || canShowStage);
      targetX = THREE.MathUtils.lerp(orbitX, stageX, morphT);
      targetY = THREE.MathUtils.lerp(orbitY, stageY, morphT);
      targetZ = THREE.MathUtils.lerp(orbitZ, stageZ, morphT);
      baseScale = shouldShow
        ? THREE.MathUtils.lerp(orbitBaseScale, stageScale, morphT) * (0.82 + 0.18 * entryEase)
        : 0;
    } else {
      // Non-active props disperse gracefully outward like parting curtains as the book rises
      const disperseExpand = 1 + morphT * 0.78;
      const fadeOut = Math.max(0, 1 - morphT * 1.45);
      shouldShow = !drawerOpen && fadeOut > 0.01;
      targetX = orbitX * disperseExpand;
      targetY = orbitY + morphT * 0.28;
      targetZ = orbitZ + (orbitZ - ORBIT_CENTER_Z) * morphT * 0.35;
      baseScale = shouldShow ? orbitBaseScale * fadeOut * (0.82 + 0.18 * entryEase) : 0;
    }

    if (!shouldShow && hovered) {
      setHovered(false);
      if (bookMotionState.hoveredPropId === spec.id) {
        bookMotionState.hoveredPropId = null;
      }
      const store = useBookStore.getState();
      if (store.cursorHint === 'inspect') {
        store.setCursorHint('default');
      }
    }

    // Hover & click-inspect emphasis
    const isOrbitFocus = inOrbitPhase && !bookMotionState.isOrbitDragging;
    const emphasisMult =
      shouldShow && isSelected && isOrbitFocus
        ? 1.28
        : shouldShow && hovered && isOrbitFocus
          ? 1.22
          : 1.0;
    const targetScale = baseScale * emphasisMult;

    if (reducedMotion) {
      visibilityScaleRef.current = targetScale;
    } else {
      easing.damp(visibilityScaleRef, 'current', targetScale, 0.15, delta);
    }

    if (visibilityScaleRef.current <= 0.01) {
      group.visible = false;
      return;
    }

    group.visible = true;
    group.scale.setScalar(visibilityScaleRef.current);

    const liftTarget =
      !shouldShow || reducedMotion
        ? 0
        : isSelected && isOrbitFocus
          ? 0.15
          : hovered
            ? isOrbitFocus
              ? 0.11
              : 0.072
            : 0;
    const springLift = reducedMotion
      ? 0
      : stepSpring1D(liftSpringRef.current, liftTarget, SPRING_PROP_HOVER, delta);
    const idleFloat = reducedMotion
      ? 0
      : (inOrbitPhase ? 0.022 : 0.012) * Math.sin(state.clock.elapsedTime * 1.45 + phaseOffset);

    const finalY = targetY + springLift + idleFloat;

    if (reducedMotion || !hasPlacedRef.current) {
      group.position.set(targetX, finalY, targetZ);
      hasPlacedRef.current = true;
    } else {
      const posSmooth = inOrbitPhase ? 0.065 : 0.18;
      easing.damp(group.position, 'x', targetX, posSmooth, delta);
      easing.damp(group.position, 'y', finalY, posSmooth, delta);
      easing.damp(group.position, 'z', targetZ, posSmooth, delta);
    }

    // Magnetic tilt on hover + turntable self-spin while orbiting / showcase spin when selected
    const tiltX =
      hovered && !reducedMotion
        ? THREE.MathUtils.clamp(-bookMotionState.pointerY * 0.14, -0.14, 0.14)
        : 0;
    const tiltZ =
      hovered && !reducedMotion
        ? THREE.MathUtils.clamp(-bookMotionState.pointerX * 0.12, -0.14, 0.14)
        : 0;

    if (reducedMotion) {
      group.rotation.set(spec.baseRotation[0], spec.baseRotation[1], spec.baseRotation[2]);
      spinRemainingRef.current = 0;
    } else {
      easing.damp(group.rotation, 'x', spec.baseRotation[0] + tiltX, 0.18, delta);
      easing.damp(group.rotation, 'z', spec.baseRotation[2] + tiltZ, 0.18, delta);

      if (spinRemainingRef.current > 0.005) {
        const step = Math.min(spinRemainingRef.current, delta * 7.2);
        spinRemainingRef.current -= step;
        group.rotation.y += step;
      } else if (inOrbitPhase) {
        // Gentle self-rotation in orbital showcase; smooth showcase turn while selected
        const selfRate = isSelected ? 0.72 : hovered ? 0.42 : 0.28;
        orbitSelfSpinRef.current = (orbitSelfSpinRef.current + selfRate * delta) % (Math.PI * 2);
        const orbitYaw = spec.baseRotation[1] + orbitSelfSpinRef.current;
        easing.dampAngle(group.rotation, 'y', orbitYaw, 0.14, delta);
      } else {
        const hoverYaw = hovered ? 0.22 : 0;
        easing.dampAngle(group.rotation, 'y', spec.baseRotation[1] + hoverYaw, 0.18, delta);
      }
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    if (
      drawerOpen ||
      !groupRef.current?.visible ||
      bookMotionState.isDragging ||
      bookMotionState.isOrbitDragging
    ) {
      return;
    }
    e.stopPropagation();
    setHovered(true);
    bookMotionState.hoveredPropId = spec.id;
    useBookStore.getState().setCursorHint('inspect');
  };

  const handleOut = () => {
    setHovered(false);
    if (bookMotionState.hoveredPropId === spec.id) {
      bookMotionState.hoveredPropId = null;
    }
    const store = useBookStore.getState();
    if (
      !bookMotionState.isDragging &&
      !bookMotionState.isOrbitDragging &&
      store.cursorHint === 'inspect'
    ) {
      store.setCursorHint('default');
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (
      drawerOpen ||
      !groupRef.current?.visible ||
      e.delta > DRAG_DEADZONE_PX ||
      bookMotionState.isDragging ||
      bookMotionState.isOrbitDragging ||
      performance.now() - bookMotionState.lastDragEndAt < 120
    ) {
      return;
    }
    e.stopPropagation();
    if (!reducedMotion) {
      spinRemainingRef.current = Math.PI * 2;
    }
    bookMotionState.propTransitionUntil = performance.now() + 900;
    onSelect(spec);
  };

  return (
    <group
      ref={groupRef}
      position={[sideSign * 1.9, ORBIT_CENTER_Y, ORBIT_CENTER_Z]}
      rotation={spec.baseRotation}
      visible={false}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      <primitive object={normalizedScene} />
    </group>
  );
}

interface StudioPropsLayerProps {
  bookPresented: boolean;
  spreadIndex: number;
  selectedPropId: string | null;
  zoomed: boolean;
  drawerOpen: boolean;
  reducedMotion: boolean;
  perfTier: PerformanceTier;
  onSelectProp: (spec: StudioPropSpec) => void;
}

export function StudioPropsLayer({
  bookPresented,
  spreadIndex,
  selectedPropId,
  zoomed,
  drawerOpen,
  reducedMotion,
  perfTier,
  onSelectProp,
}: StudioPropsLayerProps) {
  const isOpen = spreadIndex > 0;

  useEffect(() => {
    bookMotionState.propTransitionUntil = performance.now() + 900;
  }, [spreadIndex, bookPresented]);

  return (
    <group>
      <OrbitRingDriver
        bookPresented={bookPresented}
        selectedPropId={selectedPropId}
        drawerOpen={drawerOpen}
        reducedMotion={reducedMotion}
      />

      {STUDIO_PROPS.map((propSpec, orbitIndex) => (
        <PropErrorBoundary key={propSpec.id}>
          <Suspense fallback={null}>
            <SingleStudioProp
              spec={propSpec}
              orbitIndex={orbitIndex}
              totalOrbitCount={STUDIO_PROPS.length}
              isOpen={isOpen}
              isActiveStageProp={propSpec.spreadIndex === spreadIndex}
              isSelected={selectedPropId === propSpec.id}
              zoomed={zoomed}
              drawerOpen={drawerOpen}
              reducedMotion={reducedMotion}
              perfTier={perfTier}
              onSelect={onSelectProp}
            />
          </Suspense>
        </PropErrorBoundary>
      ))}
    </group>
  );
}
