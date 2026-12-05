import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { easing } from 'maath';
import * as THREE from 'three';
import { TOTAL_SPREADS, type Lang } from '../../data/pages';
import { useBookStore } from '../../store/useBookStore';
import {
  pruneInactiveLangTextures,
  renderCoverRoughnessMap,
  renderCoverTexture,
  renderEndpaperTexture,
  renderPageTexture,
} from '../../utils/renderPageTexture';
import {
  createSpringState,
  SPRING_BOOK_CENTER,
  stepSpring1D,
} from '../../utils/springMath';
import {
  COVER_HEIGHT,
  COVER_THICKNESS,
  COVER_WIDTH,
  DRAG_DEADZONE_PX,
  DRAG_FOLLOW_SMOOTH,
  EASING_FACTOR,
  PAGE_WIDTH,
  SHEET_Z_GAP,
  TOTAL_SHEETS,
} from './bookConstants';
import { BookmarkRibbon } from './BookmarkRibbon';
import { bookMotionState } from './bookMotionState';
import { BookSheet } from './BookSheet';

interface CoverMotionDriverProps {
  bookOpened: boolean;
  drawerOpen: boolean;
  reducedMotion: boolean;
  frontCoverPivotRef: RefObject<THREE.Group | null>;
  spineMeshRef: RefObject<THREE.Mesh | null>;
}

/**
 * Mounted BEFORE BookSheet[0..7] so its useFrame updates bookMotionState.coverProgress,
 * the rigid front cover hinge, and spine tuck on the exact same frame before Sheet 0 reads coverProgress.
 */
function CoverMotionDriver({
  bookOpened,
  drawerOpen,
  reducedMotion,
  frontCoverPivotRef,
  spineMeshRef,
}: CoverMotionDriverProps) {
  const coverProgressRef = useRef({ current: bookOpened ? 1 : 0 });

  useEffect(() => {
    bookMotionState.coverProgress = coverProgressRef.current.current;
  }, []);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    const isCoverDrag =
      !reducedMotion &&
      !drawerOpen &&
      bookMotionState.isDragging &&
      (bookMotionState.dragKind === 'cover-open' || bookMotionState.dragKind === 'cover-close');

    let targetCoverP = bookOpened ? 1 : 0;
    if (isCoverDrag) {
      targetCoverP =
        bookMotionState.dragKind === 'cover-open'
          ? bookMotionState.dragProgress
          : 1 - bookMotionState.dragProgress;
    }

    if (reducedMotion) {
      coverProgressRef.current.current = targetCoverP;
    } else {
      const coverSmooth = isCoverDrag
        ? DRAG_FOLLOW_SMOOTH
        : bookOpened
          ? EASING_FACTOR * 0.94
          : EASING_FACTOR * 1.04;
      easing.damp(
        coverProgressRef.current,
        'current',
        targetCoverP,
        coverSmooth,
        delta,
        Infinity,
        undefined,
        0.0002
      );
    }

    const coverP = THREE.MathUtils.clamp(coverProgressRef.current.current, 0, 1);
    bookMotionState.coverProgress = coverP;

    // Rigid front cover sweeps strictly through [-PI, 0] (+Z front), with outer hinge clearance
    if (frontCoverPivotRef.current) {
      const closedZ = TOTAL_SHEETS * SHEET_Z_GAP + COVER_THICKNESS * 0.5 + 0.002;
      const openZ = -SHEET_Z_GAP - COVER_THICKNESS * 0.5 - 0.002;
      const sinC = Math.sin(Math.PI * coverP);
      const zMix = Math.pow(1 - coverP, 1.2);

      frontCoverPivotRef.current.rotation.y = -Math.PI * coverP;
      frontCoverPivotRef.current.position.z = closedZ * zMix + openZ * (1 - zMix) + sinC * 0.016;
      frontCoverPivotRef.current.position.x = -sinC * (COVER_THICKNESS * 0.92);
    }

    // Tuck rigid spine behind the gutter in lockstep with coverP so it never pokes through Sheet 0
    if (spineMeshRef.current) {
      const stackH = TOTAL_SHEETS * SHEET_Z_GAP;
      const closedSpineZ = stackH * 0.42;
      const openSpineZ = -SHEET_Z_GAP - COVER_THICKNESS * 0.9;
      const spineT = THREE.MathUtils.smoothstep(coverP, 0.0, 0.35);

      spineMeshRef.current.position.z = THREE.MathUtils.lerp(closedSpineZ, openSpineZ, spineT);
      spineMeshRef.current.scale.z = THREE.MathUtils.lerp(1, 0.34, spineT);
    }
  });

  return null;
}

interface HardcoverBookProps {
  bookPresented: boolean;
  currentPage: number;
  delayedPage: number;
  lang: Lang;
  fontsReady: boolean;
  zoomed: boolean;
  drawerOpen: boolean;
  reducedMotion: boolean;
  onPresentBook: () => void;
  onOpenBook: () => void;
  onNextPage: () => void;
  onPrevPage: () => void;
}

const REST_POS_Y = -0.34;
const REST_POS_Z = -0.88;
const REST_ROT_X = -1.14;
const REST_ROT_Y = 0.16;
const REST_ROT_Z = -0.26;
const REST_SCALE = 0.75;
const FLY_IN_DURATION = 0.92;
const LAY_DOWN_DURATION = 0.72;

export function HardcoverBook({
  bookPresented,
  currentPage,
  delayedPage,
  lang,
  fontsReady,
  zoomed,
  drawerOpen,
  reducedMotion,
  onPresentBook,
  onOpenBook,
  onNextPage,
  onPrevPage,
}: HardcoverBookProps) {
  const rigRef = useRef<THREE.Group>(null);
  const centerGroupRef = useRef<THREE.Group>(null);
  const frontCoverPivotRef = useRef<THREE.Group>(null);
  const spineMeshRef = useRef<THREE.Mesh>(null);
  const centerXSpringRef = useRef(createSpringState(delayedPage > 0 ? PAGE_WIDTH / 2 : 0));
  const prevDelayedPageRef = useRef(delayedPage);
  const prevPresentedRef = useRef(bookPresented);
  const presentRawRef = useRef(bookPresented ? 1 : 0);
  const restHoverRef = useRef({ current: 0 });
  const [coverHovered, setCoverHovered] = useState(false);

  const bookOpened = delayedPage > 0;
  const isMultiFlip = Math.abs(currentPage - delayedPage) > 1;
  const canHoverResting = !bookPresented && !bookOpened && !drawerOpen;
  const canHoverCover = bookPresented && !bookOpened && !drawerOpen;
  const shouldBlockBookBodyClicks = bookPresented && !drawerOpen;

  useEffect(() => {
    bookMotionState.presentProgress = presentRawRef.current;
  }, []);

  useEffect(() => {
    if (prevPresentedRef.current !== bookPresented) {
      if (bookPresented) {
        bookMotionState.lastPresentAt = performance.now();
      }
      prevPresentedRef.current = bookPresented;
    }
  }, [bookPresented]);

  useEffect(() => {
    if (prevDelayedPageRef.current !== delayedPage) {
      bookMotionState.lastFlipAt = performance.now();
      bookMotionState.lastFlipDir = delayedPage > prevDelayedPageRef.current ? 1 : -1;
      prevDelayedPageRef.current = delayedPage;
    }
  }, [delayedPage]);

  useEffect(() => {
    if (!canHoverCover && !canHoverResting && coverHovered) {
      setCoverHovered(false);
      const store = useBookStore.getState();
      if (store.cursorHint === 'open') {
        store.setCursorHint('default');
      }
    }
  }, [canHoverCover, canHoverResting, coverHovered]);

  useEffect(() => {
    return () => {
      const store = useBookStore.getState();
      if (store.cursorHint === 'open') {
        store.setCursorHint('default');
      }
    };
  }, []);

  // Regenerate textures once fonts are confirmed ready or language switches
  const frontCoverTex = useMemo(
    () => renderCoverTexture('front', lang),
    [lang, fontsReady]
  );
  const backCoverTex = useMemo(
    () => renderCoverTexture('back', lang),
    [lang, fontsReady]
  );
  const spineTex = useMemo(
    () => renderCoverTexture('spine', lang),
    [lang, fontsReady]
  );
  const frontRoughMap = useMemo(
    () => renderCoverRoughnessMap('front', lang),
    [lang, fontsReady]
  );
  const backRoughMap = useMemo(
    () => renderCoverRoughnessMap('back', lang),
    [lang, fontsReady]
  );
  const spineRoughMap = useMemo(
    () => renderCoverRoughnessMap('spine', lang),
    [lang, fontsReady]
  );
  const endpaperTex = useMemo(() => renderEndpaperTexture(), [fontsReady]);

  // 8 SkinnedMesh sheets (0..7):
  // Sheet 0: Front = Endpaper, Back = Spread 1 Left (p.01)
  // Sheet k (1..6): Front = Spread k Right, Back = Spread k+1 Left
  // Sheet 7: Front = Spread 7 Right (p.14), Back = Endpaper
  const sheetTextures = useMemo(() => {
    return Array.from({ length: TOTAL_SHEETS }, (_, idx) => {
      if (idx === 0) {
        return {
          front: endpaperTex,
          back: renderPageTexture(1, 'left', lang),
        };
      }
      if (idx === TOTAL_SHEETS - 1) {
        return {
          front: renderPageTexture(TOTAL_SPREADS, 'right', lang),
          back: endpaperTex,
        };
      }
      return {
        front: renderPageTexture(idx, 'right', lang),
        back: renderPageTexture(idx + 1, 'left', lang),
      };
    });
  }, [lang, fontsReady, endpaperTex]);

  // Hardcover uses selective roughnessMap so navy cloth stays matte while gold foil catches specular sheen
  const frontCoverMaterials = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({
      color: '#171E2E',
      roughness: 0.9,
      metalness: 0.05,
    });
    const front = new THREE.MeshStandardMaterial({
      map: frontCoverTex,
      roughnessMap: frontRoughMap,
      roughness: 1.0,
      metalness: 0.16,
      envMapIntensity: 0.55,
    });
    const inside = new THREE.MeshStandardMaterial({
      color: '#222C42',
      roughness: 0.92,
      metalness: 0.03,
    });
    return [edge, edge, edge, edge, front, inside];
  }, [frontCoverTex, frontRoughMap]);

  const backCoverMaterials = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({
      color: '#171E2E',
      roughness: 0.9,
      metalness: 0.05,
    });
    const inside = new THREE.MeshStandardMaterial({
      color: '#222C42',
      roughness: 0.92,
      metalness: 0.03,
    });
    const back = new THREE.MeshStandardMaterial({
      map: backCoverTex,
      roughnessMap: backRoughMap,
      roughness: 1.0,
      metalness: 0.14,
      envMapIntensity: 0.45,
    });
    return [edge, edge, edge, edge, inside, back];
  }, [backCoverTex, backRoughMap]);

  const spineMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: spineTex,
        roughnessMap: spineRoughMap,
        roughness: 1.0,
        metalness: 0.16,
        envMapIntensity: 0.5,
      }),
    [spineTex, spineRoughMap]
  );

  useEffect(() => {
    return () => {
      frontCoverMaterials.forEach((m) => m.dispose());
      backCoverMaterials.forEach((m) => m.dispose());
      spineMaterial.dispose();
    };
  }, [frontCoverMaterials, backCoverMaterials, spineMaterial]);

  // Dispose previously cached language textures after materials rebind to active language
  useEffect(() => {
    pruneInactiveLangTextures(lang);
  }, [lang]);

  const targetEuler = useMemo(() => new THREE.Euler(), []);
  const initialRigPose = useMemo(
    () => ({
      position: [0, bookPresented ? 0 : REST_POS_Y, bookPresented ? 0 : REST_POS_Z] as [
        number,
        number,
        number,
      ],
      rotation: (bookPresented
        ? [-0.055, -0.12, 0.012]
        : [REST_ROT_X, REST_ROT_Y, REST_ROT_Z]) as [number, number, number],
      scale: bookPresented ? 1 : REST_SCALE,
    }),
    // Only capture initial mount pose so re-renders never snap rigRef mid-flight
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const coverP = bookMotionState.coverProgress;
    const isCoverDrag =
      bookMotionState.isDragging &&
      (bookMotionState.dragKind === 'cover-open' || bookMotionState.dragKind === 'cover-close');

    // Advance lying-to-upright fly-in presentation timeline (0 = resting on desk, 1 = hero cover)
    if (reducedMotion) {
      presentRawRef.current = bookPresented ? 1 : 0;
      restHoverRef.current.current = 0;
    } else {
      if (bookPresented && presentRawRef.current < 1) {
        presentRawRef.current = Math.min(1, presentRawRef.current + delta / FLY_IN_DURATION);
      } else if (!bookPresented && presentRawRef.current > 0) {
        presentRawRef.current = Math.max(0, presentRawRef.current - delta / LAY_DOWN_DURATION);
      }
      easing.damp(
        restHoverRef.current,
        'current',
        canHoverResting && coverHovered ? 1 : 0,
        0.16,
        delta
      );
    }

    const t = presentRawRef.current;
    const presentEase = bookPresented
      ? 1 - Math.pow(1 - t, 3)
      : t * t * (3 - 2 * t);
    const flightArc = reducedMotion ? 0 : Math.sin(Math.PI * t);
    const approachArc = reducedMotion ? 0 : Math.sin(Math.PI * Math.pow(t, 0.85));
    const restHover = restHoverRef.current.current;

    bookMotionState.presentProgress = presentEase;

    // Centering shift smoothly tracks live cover opening progress (0 when closed -> +PAGE_WIDTH/2 when open)
    if (centerGroupRef.current) {
      const targetShiftX = isCoverDrag
        ? coverP * (PAGE_WIDTH / 2)
        : bookOpened
          ? PAGE_WIDTH / 2
          : 0;
      const hoverLift =
        canHoverCover && coverHovered && !bookMotionState.isDragging && !reducedMotion && presentEase > 0.9
          ? 0.04
          : 0;
      const targetY = THREE.MathUtils.lerp(0.04, zoomed ? 0.0 : 0.02, coverP) + hoverLift;

      if (reducedMotion) {
        centerXSpringRef.current.value = targetShiftX;
        centerXSpringRef.current.velocity = 0;
        centerGroupRef.current.position.x = targetShiftX;
        centerGroupRef.current.position.y = targetY;
      } else if (isCoverDrag) {
        easing.damp(centerGroupRef.current.position, 'x', targetShiftX, 0.08, delta);
        centerXSpringRef.current.value = centerGroupRef.current.position.x;
        centerXSpringRef.current.velocity = 0;
        easing.damp(centerGroupRef.current.position, 'y', targetY, 0.18, delta);
      } else {
        centerGroupRef.current.position.x = stepSpring1D(
          centerXSpringRef.current,
          targetShiftX,
          SPRING_BOOK_CENTER,
          delta
        );
        easing.damp(centerGroupRef.current.position, 'y', targetY, 0.22, delta);
      }
    }

    // Rig transform: blends tabletop resting pose -> cinematic fly-in arc -> upright hero cover with parallax
    if (rigRef.current) {
      const motionMuted = reducedMotion || drawerOpen;
      const dragCalm = bookMotionState.isDragging ? 0.25 : 1;
      const parallaxScale = (0.22 + 0.78 * presentEase) * dragCalm;
      const px = motionMuted ? 0 : bookMotionState.pointerX * parallaxScale;
      const py = motionMuted ? 0 : bookMotionState.pointerY * parallaxScale;

      const closedRotY =
        canHoverCover && coverHovered && !bookMotionState.isDragging && !reducedMotion && presentEase > 0.9
          ? -0.05
          : -0.12;
      const heroRotX = THREE.MathUtils.lerp(-0.055, zoomed ? 0 : -0.015, coverP);
      const heroRotY = THREE.MathUtils.lerp(closedRotY, 0, coverP);
      const heroRotZ = THREE.MathUtils.lerp(0.012, 0, coverP);

      const zoomDamp = zoomed ? 0.3 : 1;
      const tiltX = THREE.MathUtils.lerp(0.06, 0.022, coverP) * zoomDamp;
      const tiltY = THREE.MathUtils.lerp(0.09, 0.036, coverP) * zoomDamp;

      const restRotX = REST_ROT_X + restHover * 0.09;
      const restPosY = REST_POS_Y + restHover * 0.07;
      const restPosZ = REST_POS_Z + restHover * 0.08;
      const restScale = REST_SCALE + restHover * 0.02;

      const targetPosY = THREE.MathUtils.lerp(restPosY, 0, presentEase) + flightArc * 0.14;
      const targetPosZ = THREE.MathUtils.lerp(restPosZ, 0, presentEase) + approachArc * 0.22;
      const targetScale = THREE.MathUtils.lerp(restScale, 1.0, presentEase);

      targetEuler.set(
        THREE.MathUtils.lerp(restRotX, heroRotX, presentEase) - py * tiltX,
        THREE.MathUtils.lerp(REST_ROT_Y, heroRotY, presentEase) - flightArc * 0.18 + px * tiltY,
        THREE.MathUtils.lerp(REST_ROT_Z, heroRotZ, presentEase)
      );

      if (reducedMotion) {
        rigRef.current.position.set(0, targetPosY, targetPosZ);
        rigRef.current.scale.setScalar(targetScale);
        rigRef.current.rotation.copy(targetEuler);
      } else {
        const isInFlight = t > 0.001 && t < 0.999;
        const posSmooth = isInFlight ? 0.05 : 0.16;
        const rotSmooth = isInFlight ? 0.06 : 0.22;
        easing.damp(rigRef.current.position, 'y', targetPosY, posSmooth, delta);
        easing.damp(rigRef.current.position, 'z', targetPosZ, posSmooth, delta);
        easing.damp(rigRef.current.scale, 'x', targetScale, posSmooth, delta);
        rigRef.current.scale.y = rigRef.current.scale.x;
        rigRef.current.scale.z = rigRef.current.scale.x;
        easing.dampE(rigRef.current.rotation, targetEuler, rotSmooth, delta);
      }
    }
  });

  const stackHeight = TOTAL_SHEETS * SHEET_Z_GAP;
  const backCoverZ = -SHEET_Z_GAP - COVER_THICKNESS * 0.5 - 0.002;

  const handleLyingBookClick = (e: ThreeEvent<MouseEvent>) => {
    if (
      !canHoverResting ||
      e.delta > DRAG_DEADZONE_PX ||
      bookMotionState.isOrbitDragging ||
      performance.now() - bookMotionState.lastDragEndAt < 120
    ) {
      return;
    }
    e.stopPropagation();
    setCoverHovered(false);
    onPresentBook();
  };

  const handleCoverClick = (e: ThreeEvent<MouseEvent>) => {
    if (
      !canHoverCover ||
      bookMotionState.presentProgress < 0.85 ||
      e.delta > DRAG_DEADZONE_PX ||
      bookMotionState.isDragging ||
      performance.now() - bookMotionState.lastDragEndAt < 120
    ) {
      return;
    }
    e.stopPropagation();
    onOpenBook();
  };

  const handleBookEdgeClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
  };

  return (
    <group
      ref={rigRef}
      position={initialRigPose.position}
      rotation={initialRigPose.rotation}
      scale={initialRigPose.scale}
    >
      {/* Update front cover progress, hinge, and spine BEFORE BookSheet[0..7] run their useFrame */}
      <CoverMotionDriver
        bookOpened={bookOpened}
        drawerOpen={drawerOpen}
        reducedMotion={reducedMotion}
        frontCoverPivotRef={frontCoverPivotRef}
        spineMeshRef={spineMeshRef}
      />

      {/* Inner shift group: spine starts at -PAGE_WIDTH/2 so closed cover is centered at x = 0 */}
      <group ref={centerGroupRef} position={[0, 0.04, 0]}>
        <group position={[-PAGE_WIDTH / 2, 0, 0]}>
          {/* Full-book clickable hit proxy while lying on the tabletop (cover, spine & page edges) */}
          {canHoverResting && (
            <mesh
              position={[COVER_WIDTH / 2 - 0.01, 0, stackHeight * 0.45]}
              onClick={handleLyingBookClick}
              onPointerOver={(e) => {
                e.stopPropagation();
                setCoverHovered(true);
                useBookStore.getState().setCursorHint('open');
              }}
              onPointerOut={() => {
                setCoverHovered(false);
                const store = useBookStore.getState();
                if (store.cursorHint === 'open') {
                  store.setCursorHint('default');
                }
              }}
            >
              <boxGeometry
                args={[
                  COVER_WIDTH + 0.1,
                  COVER_HEIGHT + 0.1,
                  stackHeight + COVER_THICKNESS * 3.0,
                ]}
              />
              <meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false} />
            </mesh>
          )}

          {/* Rigid Hardcover Spine (strictly behind x = 0 so it never clips Sheet 0) */}
          <mesh
            ref={spineMeshRef}
            position={[-COVER_THICKNESS * 0.58, 0, stackHeight * 0.42]}
            material={spineMaterial}
            castShadow
            receiveShadow
            onClick={shouldBlockBookBodyClicks ? handleBookEdgeClick : undefined}
          >
            <boxGeometry
              args={[
                COVER_THICKNESS * 1.05,
                COVER_HEIGHT,
                stackHeight + COVER_THICKNESS * 2.2,
              ]}
            />
          </mesh>

          {/* Rigid Back Cover Board */}
          <mesh
            position={[COVER_WIDTH / 2 - 0.01, 0, backCoverZ]}
            material={backCoverMaterials}
            castShadow
            receiveShadow
            onClick={shouldBlockBookBodyClicks ? handleBookEdgeClick : undefined}
          >
            <boxGeometry args={[COVER_WIDTH, COVER_HEIGHT, COVER_THICKNESS]} />
          </mesh>

          {/* Articulated 3-segment Terracotta Bookmark Ribbon */}
          <BookmarkRibbon
            reducedMotion={reducedMotion}
            blockClicks={shouldBlockBookBodyClicks}
          />

          {/* 8 Subdivided 30-segment SkinnedMesh Sheets */}
          {sheetTextures.map((texPair, sheetIdx) => {
            const isOpened = sheetIdx < delayedPage;
            const isTopLeft = bookOpened && sheetIdx === delayedPage - 1;
            const isTopRight = bookOpened && sheetIdx === delayedPage && delayedPage < TOTAL_SPREADS;
            const isInteractive = isTopLeft || isTopRight;

            return (
              <BookSheet
                key={sheetIdx}
                sheetIndex={sheetIdx}
                opened={isOpened}
                bookOpened={bookOpened}
                interactive={isInteractive}
                isTopLeft={isTopLeft}
                isTopRight={isTopRight}
                isMultiFlip={isMultiFlip}
                drawerOpen={drawerOpen}
                frontTexture={texPair.front}
                backTexture={texPair.back}
                reducedMotion={reducedMotion}
                onClickSheet={() => {
                  if (isTopRight) onNextPage();
                  else if (isTopLeft) onPrevPage();
                }}
              />
            );
          })}

          {/* Rigid Front Hardcover Board */}
          <group
            ref={frontCoverPivotRef}
            position={[0, 0, TOTAL_SHEETS * SHEET_Z_GAP + COVER_THICKNESS * 0.5 + 0.002]}
          >
            <mesh
              position={[COVER_WIDTH / 2 - 0.01, 0, 0]}
              material={frontCoverMaterials}
              castShadow
              receiveShadow
              onClick={
                canHoverCover
                  ? handleCoverClick
                  : shouldBlockBookBodyClicks
                    ? handleBookEdgeClick
                    : undefined
              }
              onPointerOver={
                canHoverCover
                  ? (e) => {
                      e.stopPropagation();
                      if (!bookMotionState.isDragging) {
                        setCoverHovered(true);
                        useBookStore.getState().setCursorHint('open');
                      }
                    }
                  : undefined
              }
              onPointerOut={
                canHoverCover
                  ? () => {
                      setCoverHovered(false);
                      const store = useBookStore.getState();
                      if (!bookMotionState.isDragging && store.cursorHint === 'open') {
                        store.setCursorHint('default');
                      }
                    }
                  : undefined
              }
            >
              <boxGeometry args={[COVER_WIDTH, COVER_HEIGHT, COVER_THICKNESS]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
