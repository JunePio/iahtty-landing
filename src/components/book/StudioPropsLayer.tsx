import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';
import { TOTAL_SPREADS } from '../../data/pages';
import { getPropsForSpread, type StudioPropSpec } from '../../data/studioProps';
import { useBookStore } from '../../store/useBookStore';
import { createSpringState, SPRING_PROP_HOVER, stepSpring1D } from '../../utils/springMath';
import { COVER_WIDTH } from './bookConstants';
import { bookMotionState } from './bookMotionState';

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

interface SingleStudioPropProps {
  spec: StudioPropSpec;
  isOpen: boolean;
  zoomed: boolean;
  drawerOpen: boolean;
  reducedMotion: boolean;
  onSelect: (spec: StudioPropSpec) => void;
}

function SingleStudioProp({
  spec,
  isOpen,
  zoomed,
  drawerOpen,
  reducedMotion,
  onSelect,
}: SingleStudioPropProps) {
  const { scene } = useGLTF(spec.modelPath);
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const entryRef = useRef(0);
  const visibilityScaleRef = useRef(0);
  const spinRemainingRef = useRef(0);
  const liftSpringRef = useRef(createSpringState(0));
  const phaseOffset = useMemo(
    () => (spec.side === 'left' ? 0.4 : 2.1) + spec.spreadIndex * 0.7,
    [spec.side, spec.spreadIndex]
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

    const bookHalfW = isOpen ? COVER_WIDTH : COVER_WIDTH * 0.5;
    const margin = bookMotionState.visibleHalfWidth - bookHalfW;
    const shouldShow = !zoomed && !drawerOpen && margin >= 0.46;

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

    if (reducedMotion) {
      entryRef.current = 1;
    } else {
      entryRef.current = Math.min(1, entryRef.current + delta * 2.5);
    }

    const ease = 1 - Math.pow(1 - entryRef.current, 3);
    const marginScale = THREE.MathUtils.clamp(margin / 0.72, 0.68, 1.0);
    const maxSafeScale = (margin * 0.82) / Math.max(0.01, spec.baseScale);
    const targetScale = shouldShow
      ? Math.min(marginScale, maxSafeScale) * (0.86 + 0.14 * ease)
      : 0;

    if (reducedMotion) {
      visibilityScaleRef.current = targetScale;
    } else {
      easing.damp(visibilityScaleRef, 'current', targetScale, 0.16, delta);
    }

    if (visibilityScaleRef.current <= 0.01) {
      group.visible = false;
      return;
    }

    group.visible = true;
    group.scale.setScalar(visibilityScaleRef.current);

    const targetX =
      sideSign * (bookHalfW + THREE.MathUtils.clamp(margin * 0.52, 0.34, 0.78));
    if (reducedMotion) {
      group.position.x = targetX;
    } else {
      easing.damp(group.position, 'x', targetX, 0.22, delta);
    }

    const hoverTarget = hovered && !reducedMotion ? 0.072 : 0;
    const springLift = reducedMotion
      ? 0
      : stepSpring1D(liftSpringRef.current, hoverTarget, SPRING_PROP_HOVER, delta);
    const idleFloat = reducedMotion
      ? 0
      : 0.012 * Math.sin(state.clock.elapsedTime * 1.4 + phaseOffset);

    group.position.y = spec.yOffset + springLift + idleFloat;
    group.position.z = spec.side === 'left' ? 0.04 : 0.08;

    // Magnetic pointer tilt on hover + damped spin impulse on click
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
      } else {
        const hoverYaw = hovered ? 0.22 : 0;
        easing.damp(group.rotation, 'y', spec.baseRotation[1] + hoverYaw, 0.18, delta);
      }
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    if (zoomed || drawerOpen || !groupRef.current?.visible) return;
    e.stopPropagation();
    setHovered(true);
    bookMotionState.hoveredPropId = spec.id;
    if (!bookMotionState.isDragging) {
      useBookStore.getState().setCursorHint('inspect');
    }
  };

  const handleOut = () => {
    setHovered(false);
    if (bookMotionState.hoveredPropId === spec.id) {
      bookMotionState.hoveredPropId = null;
    }
    const store = useBookStore.getState();
    if (!bookMotionState.isDragging && store.cursorHint === 'inspect') {
      store.setCursorHint('default');
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (zoomed || drawerOpen || e.delta > 8 || bookMotionState.isDragging) return;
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
      position={[sideSign * 1.9, spec.yOffset, spec.side === 'left' ? 0.04 : 0.08]}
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
  spreadIndex: number;
  zoomed: boolean;
  drawerOpen: boolean;
  reducedMotion: boolean;
  onSelectProp: (spec: StudioPropSpec) => void;
}

export function StudioPropsLayer({
  spreadIndex,
  zoomed,
  drawerOpen,
  reducedMotion,
  onSelectProp,
}: StudioPropsLayerProps) {
  const activeProps = useMemo(() => getPropsForSpread(spreadIndex), [spreadIndex]);
  const isOpen = spreadIndex > 0;

  useEffect(() => {
    bookMotionState.propTransitionUntil = performance.now() + 900;

    // Lazy prefetch ONLY the immediate next spread's prop(s)
    const nextSpread = Math.min(TOTAL_SPREADS, spreadIndex + 1);
    if (nextSpread !== spreadIndex) {
      const upcoming = getPropsForSpread(nextSpread);
      upcoming.forEach((p) => {
        try {
          useGLTF.preload(p.modelPath);
        } catch {
          // Ignore preload issues cleanly
        }
      });
    }
  }, [spreadIndex]);

  return (
    <group>
      {activeProps.map((propSpec) => (
        <PropErrorBoundary key={propSpec.id}>
          <Suspense fallback={null}>
            <SingleStudioProp
              spec={propSpec}
              isOpen={isOpen}
              zoomed={zoomed}
              drawerOpen={drawerOpen}
              reducedMotion={reducedMotion}
              onSelect={onSelectProp}
            />
          </Suspense>
        </PropErrorBoundary>
      ))}
    </group>
  );
}
