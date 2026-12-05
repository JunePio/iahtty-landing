import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { easing } from 'maath';
import * as THREE from 'three';
import { useBookStore } from '../../store/useBookStore';
import {
  COVER_LAG_SIN_FACTOR,
  DRAG_DEADZONE_PX,
  DRAG_FOLLOW_SMOOTH,
  EASING_FACTOR,
  HOVER_PEEK_RAD,
  PAGE_CORNER_CURL_DEG,
  PAGE_DEPTH,
  PAGE_HEIGHT,
  PAGE_INNER_ARCH_DEG,
  PAGE_OUTER_SWEEP_DEG,
  PAGE_SEGMENTS,
  PAGE_WIDTH,
  SEGMENT_WIDTH,
  SHEET0_CURVE_SCALE,
  SHEET0_MID_LIFT_Z,
  SHEET_MID_LIFT_Z,
  SHEET_Z_GAP,
  SPINE_ARCH_HEIGHT,
  TOTAL_SHEETS,
} from './bookConstants';
import { bookMotionState } from './bookMotionState';

interface BookSheetProps {
  sheetIndex: number; // 0..7
  opened: boolean;
  bookOpened: boolean;
  interactive: boolean;
  isTopLeft: boolean;
  isTopRight: boolean;
  isMultiFlip: boolean;
  drawerOpen: boolean;
  frontTexture: THREE.Texture;
  backTexture: THREE.Texture;
  reducedMotion: boolean;
  onClickSheet: () => void;
}

/**
 * Shared 30-segment subdivided page geometry with float-safe continuous bone skinning
 * along X from spine (x = 0) to outer fore-edge (x = PAGE_WIDTH).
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
      const exact = THREE.MathUtils.clamp(x / SEGMENT_WIDTH, 0, PAGE_SEGMENTS);
      const skinIndex = Math.min(PAGE_SEGMENTS - 1, Math.floor(exact));
      const skinWeight = exact - skinIndex;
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

/**
 * Precompute normalized 2-mode bone weight profiles (zero per-frame allocations):
 * - innerWeights: biased toward spine-to-mid (u ~ 0.30) for convex peel-up & landing dome arch
 * - outerWeights: biased toward mid-to-fore-edge (u ~ 0.72) for sweeping C-bow & S-wave curl
 * - foldWeights: outer two-thirds corner peel distribution along local X
 */
function computeCurveWeightProfiles(): {
  innerWeights: number[];
  outerWeights: number[];
  foldWeights: number[];
} {
  const innerWeights = new Array<number>(PAGE_SEGMENTS + 1).fill(0);
  const outerWeights = new Array<number>(PAGE_SEGMENTS + 1).fill(0);
  const foldWeights = new Array<number>(PAGE_SEGMENTS + 1).fill(0);

  let innerSum = 0;
  let outerSum = 0;
  let foldSum = 0;

  for (let i = 1; i <= PAGE_SEGMENTS; i++) {
    const u = i / PAGE_SEGMENTS;
    const wi = Math.sin(Math.PI * u) * (1 - 0.55 * u);
    const wo = Math.sin(Math.PI * u) * Math.pow(u, 0.85);
    innerWeights[i] = wi;
    outerWeights[i] = wo;
    innerSum += wi;
    outerSum += wo;

    if (i >= 10) {
      const wf = Math.max(0, Math.sin(u * Math.PI - 0.35));
      foldWeights[i] = wf;
      foldSum += wf;
    }
  }

  for (let i = 1; i <= PAGE_SEGMENTS; i++) {
    innerWeights[i] /= innerSum;
    outerWeights[i] /= outerSum;
    foldWeights[i] /= foldSum;
  }

  return { innerWeights, outerWeights, foldWeights };
}

const sharedGeometry = buildSkinnedPageGeometry();
const restingSpineDeltas = computeSpineCurveAngles();
const { innerWeights, outerWeights, foldWeights } = computeCurveWeightProfiles();

const INNER_ARCH_MAX_RAD = THREE.MathUtils.degToRad(PAGE_INNER_ARCH_DEG);
const OUTER_SWEEP_MAX_RAD = THREE.MathUtils.degToRad(PAGE_OUTER_SWEEP_DEG);
const CORNER_CURL_MAX_RAD = THREE.MathUtils.degToRad(PAGE_CORNER_CURL_DEG);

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
  isMultiFlip,
  drawerOpen,
  frontTexture,
  backTexture,
  reducedMotion,
  onClickSheet,
}: BookSheetProps) {
  const groupRef = useRef<THREE.Group>(null);
  const progressRef = useRef({ current: opened ? 1 : 0 });
  const turnDirRef = useRef({ current: opened ? 1 : -1 });
  const grabBiasYRef = useRef({ current: -0.6 });
  const hoverBlendRef = useRef({ current: 0 });
  const lastArchScaleRef = useRef(bookOpened ? 1 : 0);
  const wasDraggingRef = useRef(false);
  const isSettledRef = useRef(false);
  const [hovered, setHovered] = useState(false);

  const canInteract = interactive && !drawerOpen;
  const cursorHintForSide = opened ? 'prev' : 'next';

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
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.11,
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: backTexture,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.11,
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
    // Bypass CPU bone-skinning raycast on 30-segment geometry; 2-tri hit proxy handles pointer input
    skinned.raycast = () => {};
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

  // Wake bones whenever sheet state or interactivity changes
  useEffect(() => {
    isSettledRef.current = false;
    if (!canInteract && hovered) {
      setHovered(false);
      const store = useBookStore.getState();
      if (store.cursorHint === 'prev' || store.cursorHint === 'next') {
        store.setCursorHint('default');
      }
    }
  }, [opened, bookOpened, canInteract, hovered, reducedMotion]);

  useEffect(() => {
    return () => {
      const store = useBookStore.getState();
      if (store.cursorHint === 'prev' || store.cursorHint === 'next') {
        store.setCursorHint('default');
      }
    };
  }, []);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    const dragKind = bookMotionState.dragKind;
    const isCoverDrag = dragKind === 'cover-open' || dragKind === 'cover-close';
    const dragOwnsThisSheet =
      !reducedMotion &&
      !drawerOpen &&
      bookMotionState.isDragging &&
      ((sheetIndex === 0 && isCoverDrag) ||
        (sheetIndex === bookMotionState.dragSheetIndex &&
          (dragKind === 'sheet-next' || dragKind === 'sheet-prev')));

    if (bookMotionState.isDragging && hovered) {
      setHovered(false);
    }

    const coverP = bookMotionState.coverProgress;
    const archScale = reducedMotion
      ? bookOpened
        ? 1
        : 0
      : THREE.MathUtils.smoothstep(coverP, 0.15, 0.85);

    // Determine unified continuous progress target p in [0, 1] (0 = right stack, 1 = left stack)
    let targetP = opened ? 1 : 0;
    if (sheetIndex === 0) {
      // Sheet 0 always rides strictly behind the rigid front cover hinge during open/close/drag
      targetP = THREE.MathUtils.clamp(
        coverP - COVER_LAG_SIN_FACTOR * Math.sin(Math.PI * coverP),
        0,
        1
      );
    } else if (dragOwnsThisSheet) {
      targetP =
        dragKind === 'sheet-next'
          ? bookMotionState.dragProgress
          : 1 - bookMotionState.dragProgress;
    }

    const archChanged = Math.abs(archScale - lastArchScaleRef.current) > 1e-4;
    const progressDiff = Math.abs(targetP - progressRef.current.current);
    const hoverActive =
      !reducedMotion &&
      canInteract &&
      hovered &&
      !bookMotionState.isDragging &&
      progressDiff < 0.01 &&
      (progressRef.current.current < 0.01 || progressRef.current.current > 0.99);

    // Wake immediately on drag start, drag release, cover motion, arch swell, or hover
    if (
      dragOwnsThisSheet ||
      wasDraggingRef.current ||
      archChanged ||
      progressDiff > 1e-4 ||
      hoverActive ||
      hoverBlendRef.current.current > 1e-4
    ) {
      isSettledRef.current = false;
    }
    wasDraggingRef.current = dragOwnsThisSheet;

    if (isSettledRef.current) {
      return;
    }

    const prevP = progressRef.current.current;
    let pMoving = false;
    let hoverMoving = false;

    if (reducedMotion) {
      progressRef.current.current = targetP;
      turnDirRef.current.current = opened ? 1 : -1;
      grabBiasYRef.current.current = -0.6;
      hoverBlendRef.current.current = 0;
    } else if (sheetIndex === 0) {
      // Sheet 0 follows CoverMotionDriver's already-damped coverProgress on the exact same frame
      progressRef.current.current = targetP;
      pMoving = Math.abs(targetP - prevP) > 1e-5;
    } else {
      const smoothTime = dragOwnsThisSheet ? DRAG_FOLLOW_SMOOTH : EASING_FACTOR;
      pMoving = easing.damp(
        progressRef.current,
        'current',
        targetP,
        smoothTime,
        delta,
        Infinity,
        undefined,
        0.0002
      );
    }

    const p = THREE.MathUtils.clamp(progressRef.current.current, 0, 1);

    // Smoothly track turning direction (+1 right->left, -1 left->right) and vertical grab bias
    if (!reducedMotion) {
      let targetTurnDir = turnDirRef.current.current;
      let targetGrabY = -0.6;

      if (dragOwnsThisSheet) {
        targetTurnDir =
          dragKind === 'sheet-next' || dragKind === 'cover-open' ? 1 : -1;
        targetGrabY = bookMotionState.dragGrabY;
      } else if (sheetIndex === 0) {
        targetTurnDir = bookOpened ? 1 : -1;
      } else if (progressDiff > 0.005) {
        targetTurnDir = targetP > p ? 1 : -1;
      }

      easing.damp(turnDirRef.current, 'current', targetTurnDir, 0.14, delta);
      easing.damp(
        grabBiasYRef.current,
        'current',
        targetGrabY,
        dragOwnsThisSheet ? 0.08 : 0.18,
        delta
      );
      hoverMoving = easing.damp(
        hoverBlendRef.current,
        'current',
        hoverActive ? 1 : 0,
        0.14,
        delta,
        Infinity,
        undefined,
        0.0005
      );
    }

    const turnDir = THREE.MathUtils.clamp(turnDirRef.current.current, -1, 1);
    const grabBiasY = THREE.MathUtils.clamp(grabBiasYRef.current.current, -1, 1);
    const hoverBlend = hoverBlendRef.current.current;

    const sinP = Math.sin(Math.PI * p);
    const sinP2 = sinP * sinP;
    const sinP3 = sinP2 * sinP;
    const cosP = Math.cos(Math.PI * p);

    // Resting spine arch blends smoothly: -1 on right (p=0), 0 in mid-air (p=0.5), +1 on left (p=1)
    const restWeight = -cosP * Math.abs(cosP);

    // 2-Mode Sculptural Paper Curve (zero curvature when reducedMotion is enabled):
    // Mode 1: Inner convex peel/dome arch (always curves UPWARD away from whichever stack is below)
    // Mode 2: Outer sweeping C-bow / S-wave persisting across mid-turn (p=0.5)
    const curveScale = reducedMotion
      ? 0
      : sheetIndex === 0
        ? SHEET0_CURVE_SCALE
        : isMultiFlip && !dragOwnsThisSheet
          ? 1.08
          : 1.0;

    const peelEnv = Math.sin(2 * Math.PI * p); // +1 at p=0.25 (right peel), -1 at p=0.75 (left dome)
    const innerBendRad = -INNER_ARCH_MAX_RAD * curveScale * peelEnv;
    const outerBendRad = -OUTER_SWEEP_MAX_RAD * curveScale * sinP2 * turnDir;

    // Compensate spine root so page midpoint & tip track -PI * p cleanly during 1:1 mouse drag
    const rootComp = -0.58 * innerBendRad - 0.38 * outerBendRad;
    const rawRoot = -Math.PI * p + rootComp;
    const rootAngle = THREE.MathUtils.clamp(rawRoot, -Math.PI + 0.02 * sinP, -0.02 * sinP);

    // Subtle vertical-grab diagonal corner curl strictly gated by sin^3(pi*p) -> zero stack dip
    const cornerSign = turnDir * grabBiasY;
    const cornerCurlRad = CORNER_CURL_MAX_RAD * curveScale * cornerSign * sinP3;

    const hoverSideSign = p >= 0.5 ? 1 : -1;

    for (let i = 0; i < bones.length; i++) {
      const bone = bones[i];
      const spineCurve = restWeight * restingSpineDeltas[i] * archScale;
      const localBend =
        i === 0 ? 0 : innerWeights[i] * innerBendRad + outerWeights[i] * outerBendRad;

      let hoverPeekY = 0;
      if (hoverBlend > 1e-4 && i >= 18) {
        const t = (i - 18) / (PAGE_SEGMENTS - 18);
        hoverPeekY = hoverSideSign * HOVER_PEEK_RAD * t * t * hoverBlend;
      }

      bone.rotation.y = (i === 0 ? rootAngle : 0) + spineCurve + localBend + hoverPeekY;
      bone.rotation.x = i >= 10 ? foldWeights[i] * cornerCurlRad : 0;
    }

    // Exact quadratic Bezier Z stacking synchronized directly to angle progress p
    if (groupRef.current) {
      const rightZ = (TOTAL_SHEETS - 1 - sheetIndex) * SHEET_Z_GAP;
      const leftZ = sheetIndex * SHEET_Z_GAP;
      const midLift = sheetIndex === 0 ? SHEET0_MID_LIFT_Z : SHEET_MID_LIFT_Z;
      const peakZ = Math.max(rightZ, leftZ) + midLift;
      const omp = 1 - p;
      groupRef.current.position.z =
        omp * omp * rightZ + 2 * omp * p * peakZ + p * p * leftZ;
    }

    lastArchScaleRef.current = archScale;

    if (
      !dragOwnsThisSheet &&
      !pMoving &&
      !hoverMoving &&
      !archChanged &&
      Math.abs(targetP - p) < 1e-4 &&
      hoverBlend < 1e-4 &&
      !hoverActive
    ) {
      isSettledRef.current = true;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (
      !canInteract ||
      e.delta > DRAG_DEADZONE_PX ||
      bookMotionState.isDragging ||
      performance.now() - bookMotionState.lastDragEndAt < 120
    ) {
      return;
    }
    e.stopPropagation();
    onClickSheet();
  };

  return (
    <group
      ref={groupRef}
      position={[0, 0, (TOTAL_SHEETS - 1 - sheetIndex) * SHEET_Z_GAP]}
    >
      <primitive object={mesh} />
      {canInteract && (
        <mesh
          position={[opened ? -PAGE_WIDTH / 2 : PAGE_WIDTH / 2, 0, SPINE_ARCH_HEIGHT + 0.01]}
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            if (!bookMotionState.isDragging) {
              setHovered(true);
              useBookStore.getState().setCursorHint(cursorHintForSide);
            }
          }}
          onPointerOut={() => {
            setHovered(false);
            const store = useBookStore.getState();
            if (!bookMotionState.isDragging && store.cursorHint === cursorHintForSide) {
              store.setCursorHint('default');
            }
          }}
        >
          <planeGeometry args={[PAGE_WIDTH, PAGE_HEIGHT]} />
          <meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
