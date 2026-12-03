import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { easing } from 'maath';
import * as THREE from 'three';
import {
  EASING_FACTOR,
  EASING_FACTOR_BONE,
  EASING_FACTOR_FOLD,
  FOLD_CURVE_DEG,
  PAGE_DEPTH,
  PAGE_HEIGHT,
  PAGE_SEGMENTS,
  PAGE_WIDTH,
  SEGMENT_WIDTH,
  SHEET_Z_GAP,
  SPINE_ARCH_HEIGHT,
  TOTAL_SHEETS,
  TURNING_CURVE_STRENGTH,
} from './bookConstants';

interface BookSheetProps {
  sheetIndex: number; // 0..7
  opened: boolean;
  bookOpened: boolean;
  interactive: boolean;
  frontTexture: THREE.Texture;
  backTexture: THREE.Texture;
  reducedMotion: boolean;
  onClickSheet: () => void;
}

/**
 * Shared 30-segment subdivided page geometry with continuous bone skinning along X from spine (x = 0).
 */
function buildSkinnedPageGeometry(): THREE.BoxGeometry {
  const geom = new THREE.BoxGeometry(
    PAGE_WIDTH,
    PAGE_HEIGHT,
    PAGE_DEPTH,
    PAGE_SEGMENTS,
    2
  );
  geom.translate(PAGE_WIDTH / 2, 0, 0);

  const position = geom.attributes.position;
  const vertex = new THREE.Vector3();
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];

  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    const x = Math.max(0, vertex.x);

    if (x >= PAGE_WIDTH - 1e-5) {
      skinIndices.push(PAGE_SEGMENTS, 0, 0, 0);
      skinWeights.push(1, 0, 0, 0);
    } else {
      const skinIndex = Math.min(PAGE_SEGMENTS - 1, Math.floor(x / SEGMENT_WIDTH));
      const skinWeight = (x % SEGMENT_WIDTH) / SEGMENT_WIDTH;
      skinIndices.push(skinIndex, skinIndex + 1, 0, 0);
      skinWeights.push(1 - skinWeight, skinWeight, 0, 0);
    }
  }

  geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  return geom;
}

/**
 * Precompute resting spine arch local bone delta angles so an open sheet arches softly near
 * the central gutter and settles flush onto the page stack at the outer fore-edge (u = 1).
 */
function computeSpineCurveAngles(): number[] {
  const zAt = (u: number) =>
    SPINE_ARCH_HEIGHT * Math.pow(Math.sin(Math.PI * u), 1.35) * (1 - 0.32 * u);

  const segmentAngles: number[] = [];
  for (let i = 0; i < PAGE_SEGMENTS; i++) {
    const u0 = i / PAGE_SEGMENTS;
    const u1 = (i + 1) / PAGE_SEGMENTS;
    const dz = zAt(u1) - zAt(u0);
    segmentAngles.push(Math.atan2(dz, SEGMENT_WIDTH));
  }

  // Bone 0 takes initial slope; each child bone i takes delta from previous segment
  const deltas: number[] = [segmentAngles[0]];
  for (let i = 1; i < PAGE_SEGMENTS; i++) {
    deltas.push(segmentAngles[i] - segmentAngles[i - 1]);
  }
  deltas.push(0); // Terminal bone at x = PAGE_WIDTH
  return deltas;
}

const sharedGeometry = buildSkinnedPageGeometry();
const restingSpineDeltas = computeSpineCurveAngles();
const paperEdgeMaterial = new THREE.MeshStandardMaterial({
  color: '#EAE3D6',
  roughness: 0.9,
  metalness: 0.0,
});

export function BookSheet({
  sheetIndex,
  opened,
  bookOpened,
  interactive,
  frontTexture,
  backTexture,
  reducedMotion,
  onClickSheet,
}: BookSheetProps) {
  const groupRef = useRef<THREE.Group>(null);
  const lastOpenedRef = useRef(opened);
  const turnedAtRef = useRef(0);
  const [hovered, setHovered] = useState(false);

  const { mesh, bones, materials } = useMemo(() => {
    const createdBones: THREE.Bone[] = [];
    for (let i = 0; i <= PAGE_SEGMENTS; i++) {
      const bone = new THREE.Bone();
      bone.position.x = i === 0 ? 0 : SEGMENT_WIDTH;
      if (i > 0) {
        createdBones[i - 1].add(bone);
      }
      createdBones.push(bone);
    }

    const skeleton = new THREE.Skeleton(createdBones);

    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTexture,
      roughness: 0.98,
      metalness: 0.0,
      envMapIntensity: 0.08,
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: backTexture,
      roughness: 0.98,
      metalness: 0.0,
      envMapIntensity: 0.08,
    });

    const pageMaterials = [
      paperEdgeMaterial,
      paperEdgeMaterial,
      paperEdgeMaterial,
      paperEdgeMaterial,
      frontMat,
      backMat,
    ];

    const skinned = new THREE.SkinnedMesh(sharedGeometry, pageMaterials);
    skinned.castShadow = true;
    skinned.receiveShadow = true;
    skinned.frustumCulled = false;
    skinned.add(createdBones[0]);
    skinned.bind(skeleton);

    return { mesh: skinned, bones: createdBones, materials: [frontMat, backMat] };
  }, []);

  useEffect(() => {
    materials[0].map = frontTexture;
    materials[0].needsUpdate = true;
    materials[1].map = backTexture;
    materials[1].needsUpdate = true;
  }, [frontTexture, backTexture, materials]);

  useEffect(() => {
    return () => {
      materials[0].dispose();
      materials[1].dispose();
    };
  }, [materials]);

  useEffect(() => {
    if (interactive && hovered) {
      document.body.style.cursor = 'pointer';
    } else if (!hovered) {
      document.body.style.cursor = '';
    }
    return () => {
      document.body.style.cursor = '';
    };
  }, [interactive, hovered]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    if (lastOpenedRef.current !== opened) {
      turnedAtRef.current = Date.now();
      lastOpenedRef.current = opened;
    }

    // Dynamic turning curve intensity (smooth sine bell peaking mid-flip, strictly 0 at rest)
    const elapsedMs = Date.now() - turnedAtRef.current;
    const normalizedTurn = Math.min(440, elapsedMs) / 440;
    const turningSin = reducedMotion ? 0 : Math.sin(normalizedTurn * Math.PI);

    // Base rotation of the whole sheet at spine bone 0
    const baseRotation = opened ? -Math.PI : 0;
    // Right-hand rule around +Y: right sheet arches to +Z with negative Y angle, left sheet with positive Y angle
    const sideSign = opened ? 1 : -1;
    const archScale = bookOpened ? 1 : 0;

    // Slight air-resistance trail during turn + gentle outer-corner fold twist
    const turnSign = opened ? 1 : -1;
    const foldSign = opened ? -1 : 1;

    for (let i = 0; i < bones.length; i++) {
      const bone = bones[i];
      const u = i / PAGE_SEGMENTS;

      const spineCurve = sideSign * restingSpineDeltas[i] * archScale;
      const turningCurve =
        i === 0 ? 0 : turnSign * TURNING_CURVE_STRENGTH * Math.sin(u * Math.PI) * turningSin;

      const targetY = (i === 0 ? baseRotation : 0) + spineCurve + turningCurve;

      const foldIntensity =
        i > 8 ? Math.max(0, Math.sin(u * Math.PI - 0.35)) * turningSin : 0;
      const targetX = THREE.MathUtils.degToRad(foldSign * FOLD_CURVE_DEG) * foldIntensity;

      if (reducedMotion) {
        bone.rotation.y = targetY;
        bone.rotation.x = targetX;
      } else {
        // Sheet 0 opens slightly behind the front cover and closes slightly ahead of it to prevent overlap
        const rootSmooth =
          sheetIndex === 0
            ? opened
              ? EASING_FACTOR * 1.05
              : EASING_FACTOR * 0.92
            : EASING_FACTOR;
        easing.dampAngle(bone.rotation, 'y', targetY, i === 0 ? rootSmooth : EASING_FACTOR_BONE, delta);
        easing.dampAngle(bone.rotation, 'x', targetX, EASING_FACTOR_FOLD, delta);
      }
    }

    if (groupRef.current) {
      // Dynamic anti-Z-fighting sheet stacking across right stack & left stack
      const rightZ = (TOTAL_SHEETS - 1 - sheetIndex) * SHEET_Z_GAP;
      const leftZ = sheetIndex * SHEET_Z_GAP;
      const targetZ = (opened ? leftZ : rightZ) + turningSin * 0.012;

      if (reducedMotion) {
        groupRef.current.position.z = targetZ;
      } else {
        easing.damp(groupRef.current.position, 'z', targetZ, 0.18, delta);
      }
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive || e.delta > 8) return;
    e.stopPropagation();
    onClickSheet();
  };

  return (
    <group
      ref={groupRef}
      position={[0, 0, (TOTAL_SHEETS - 1 - sheetIndex) * SHEET_Z_GAP]}
      onClick={handleClick}
      onPointerOver={(e) => {
        if (!interactive) return;
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => {
        if (hovered) setHovered(false);
      }}
    >
      <primitive object={mesh} />
    </group>
  );
}
