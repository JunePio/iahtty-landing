import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getPropsForSpread, type StudioPropSpec } from '../../data/studioProps';
import { TOTAL_SPREADS } from '../../data/pages';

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
  reducedMotion: boolean;
  onSelect: (spec: StudioPropSpec) => void;
}

function SingleStudioProp({ spec, reducedMotion, onSelect }: SingleStudioPropProps) {
  const { scene } = useGLTF(spec.modelPath);
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const entryRef = useRef(0);
  const spinRemainingRef = useRef(0);

  const normalizedScene = useMemo(() => {
    const cloned = scene.clone(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = spec.targetScale / maxDim;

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
  }, [scene, spec.targetScale]);

  useEffect(() => {
    if (hovered) {
      document.body.style.cursor = 'pointer';
    } else {
      document.body.style.cursor = '';
    }
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (!groupRef.current) return;

    if (reducedMotion) {
      entryRef.current = 1;
    } else {
      entryRef.current = Math.min(1, entryRef.current + delta * 2.4);
    }

    // Smooth ease-out scale entrance
    const ease = 1 - Math.pow(1 - entryRef.current, 3);
    const hoverLift = hovered && !reducedMotion ? 0.08 : 0;
    const subtleFloat =
      !reducedMotion && hovered
        ? Math.sin(state.clock.elapsedTime * 2.8) * 0.018
        : 0;

    groupRef.current.scale.setScalar(0.86 + 0.14 * ease);
    groupRef.current.position.x = spec.position[0];
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      spec.position[1] + hoverLift + subtleFloat,
      reducedMotion ? 1 : Math.min(1, delta * 8)
    );
    groupRef.current.position.z = spec.position[2];

    if (spinRemainingRef.current > 0.005) {
      const step = reducedMotion
        ? spinRemainingRef.current
        : Math.min(spinRemainingRef.current, delta * 6.5);
      spinRemainingRef.current -= step;
      groupRef.current.rotation.y += step;
    } else {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        spec.rotation[1] + (hovered ? 0.22 : 0),
        reducedMotion ? 1 : Math.min(1, delta * 5)
      );
    }
  });

  return (
    <group
      ref={groupRef}
      position={[spec.position[0], spec.position[1] - 0.18, spec.position[2]]}
      rotation={spec.rotation}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      onClick={(e) => {
        e.stopPropagation();
        if (!reducedMotion) {
          spinRemainingRef.current = Math.PI * 2;
        }
        onSelect(spec);
      }}
    >
      <primitive object={normalizedScene} />
    </group>
  );
}

interface StudioPropsLayerProps {
  spreadIndex: number;
  reducedMotion: boolean;
  onSelectProp: (spec: StudioPropSpec) => void;
}

export function StudioPropsLayer({
  spreadIndex,
  reducedMotion,
  onSelectProp,
}: StudioPropsLayerProps) {
  const activeProps = useMemo(() => getPropsForSpread(spreadIndex), [spreadIndex]);

  // Gently prefetch the next spread's 3D prop(s) in the background
  useEffect(() => {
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
              reducedMotion={reducedMotion}
              onSelect={onSelectProp}
            />
          </Suspense>
        </PropErrorBoundary>
      ))}
    </group>
  );
}
