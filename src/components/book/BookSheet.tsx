import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BONE_COUNT,
  PAGE_DEPTH,
  PAGE_HEIGHT,
  PAGE_SEGMENTS,
  PAGE_WIDTH,
} from './bookConstants';

interface BookSheetProps {
  leafIndex: number; // 1..6
  totalLeaves: number;
  turned: boolean;
  frontTexture: THREE.Texture;
  backTexture: THREE.Texture;
  reducedMotion: boolean;
}

function buildSkinnedPageGeometry(): THREE.BoxGeometry {
  const geom = new THREE.BoxGeometry(
    PAGE_WIDTH,
    PAGE_HEIGHT,
    PAGE_DEPTH,
    PAGE_SEGMENTS,
    2,
    1
  );
  // Shift hinge edge to x = 0 so bones rotate cleanly from spine
  geom.translate(PAGE_WIDTH / 2, 0, 0);

  const pos = geom.attributes.position;
  const vertex = new THREE.Vector3();
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const segmentWidth = PAGE_WIDTH / BONE_COUNT;

  for (let i = 0; i < pos.count; i++) {
    vertex.fromBufferAttribute(pos, i);
    const x = Math.max(0, vertex.x);
    const rawIndex = Math.floor(x / segmentWidth);
    const skinIndex = Math.min(BONE_COUNT - 1, rawIndex);
    const nextIndex = Math.min(BONE_COUNT - 1, skinIndex + 1);
    const weight = (x % segmentWidth) / segmentWidth;

    if (skinIndex === BONE_COUNT - 1) {
      skinIndices.push(skinIndex, skinIndex, 0, 0);
      skinWeights.push(1, 0, 0, 0);
    } else {
      skinIndices.push(skinIndex, nextIndex, 0, 0);
      skinWeights.push(1 - weight, weight, 0, 0);
    }
  }

  geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  return geom;
}

const sharedGeometry = buildSkinnedPageGeometry();
const paperEdgeMaterial = new THREE.MeshStandardMaterial({
  color: '#EAE3D6',
  roughness: 0.92,
  metalness: 0.0,
});

export function BookSheet({
  leafIndex,
  totalLeaves,
  turned,
  frontTexture,
  backTexture,
  reducedMotion,
}: BookSheetProps) {
  const groupRef = useRef<THREE.Group>(null);
  const progressRef = useRef(turned ? 1 : 0);
  const animRef = useRef({
    from: turned ? 1 : 0,
    to: turned ? 1 : 0,
    startMs: 0,
  });

  useEffect(() => {
    const target = turned ? 1 : 0;
    if (animRef.current.to !== target) {
      animRef.current = {
        from: progressRef.current,
        to: target,
        startMs: performance.now(),
      };
    }
  }, [turned]);

  const { mesh, bones, materials } = useMemo(() => {
    const createdBones: THREE.Bone[] = [];
    const segW = PAGE_WIDTH / BONE_COUNT;

    for (let i = 0; i < BONE_COUNT; i++) {
      const bone = new THREE.Bone();
      bone.position.x = i === 0 ? 0 : segW;
      if (i > 0) {
        createdBones[i - 1].add(bone);
      }
      createdBones.push(bone);
    }

    const skeleton = new THREE.Skeleton(createdBones);

    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTexture,
      roughness: 0.86,
      metalness: 0.02,
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: backTexture,
      roughness: 0.86,
      metalness: 0.02,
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

  useFrame(() => {
    const target = turned ? 1 : 0;

    if (reducedMotion) {
      progressRef.current = target;
    } else if (progressRef.current !== target) {
      const durationMs = 500;
      const t = Math.min(1, (performance.now() - animRef.current.startMs) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      progressRef.current = THREE.MathUtils.lerp(animRef.current.from, target, eased);
      if (t >= 1) progressRef.current = target;
    }

    const p = progressRef.current;
    // Parabolic arch intensity peaks mid-flip (p = 0.5) and settles strictly to 0 at rest
    const archIntensity = Math.sin(p * Math.PI);

    // Base rotation of the whole leaf at the spine bone
    const spineAngle = -p * Math.PI;
    bones[0].rotation.y = spineAngle;

    // Progressive bending along outer bones for natural arched paper curl
    for (let i = 1; i < bones.length; i++) {
      const curlWeight = i === 1 ? 0.22 : i === 2 ? 0.16 : i === 3 ? 0.1 : 0.05;
      const directionSign = p < 0.5 ? 1 : -1;
      bones[i].rotation.y = archIntensity * curlWeight * (0.65 + 0.35 * directionSign);
      bones[i].rotation.z = 0;
    }

    if (groupRef.current) {
      // Smoothly transition stacking order from right page block to left page block
      const rightZ = (totalLeaves - leafIndex) * PAGE_DEPTH;
      const leftZ = leafIndex * PAGE_DEPTH;
      groupRef.current.position.z = THREE.MathUtils.lerp(rightZ, leftZ, p) + archIntensity * 0.04;
    }
  });

  return (
    <group ref={groupRef}>
      <primitive object={mesh} />
    </group>
  );
}
