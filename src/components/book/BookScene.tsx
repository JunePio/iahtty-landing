import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { easing } from 'maath';
import * as THREE from 'three';
import { STUDIO_BACKGROUNDS, type Lang } from '../../data/pages';
import { type StudioPropSpec } from '../../data/studioProps';
import { FrameBudgetMonitor, type PerformanceConfig } from '../../hooks/usePerformanceTier';
import { useBookStore } from '../../store/useBookStore';
import { DRAG_DEADZONE_PX } from './bookConstants';
import { bookMotionState } from './bookMotionState';
import { CameraRig } from './CameraRig';
import { HardcoverBook } from './HardcoverBook';
import { SpatialAtmosphere } from './SpatialAtmosphere';
import { StudioLighting } from './StudioLighting';
import { StudioPropsLayer } from './StudioPropsLayer';

interface BookSceneProps {
  bookPresented: boolean;
  currentPage: number;
  delayedPage: number;
  isFlipping: boolean;
  lang: Lang;
  fontsReady: boolean;
  zoomed: boolean;
  drawerOpen: boolean;
  reducedMotion: boolean;
  perfConfig: PerformanceConfig;
  documentVisible: boolean;
  onDowngradeTier: () => void;
  onPresentBook: () => void;
  onRestBook: () => void;
  onOpenBook: () => void;
  onCloseBook: () => void;
  onNextPage: () => void;
  onPrevPage: () => void;
  onPropSound: () => void;
  onSceneReady: () => void;
}

export function BookScene({
  bookPresented,
  currentPage,
  delayedPage,
  isFlipping,
  lang,
  fontsReady,
  zoomed,
  drawerOpen,
  reducedMotion,
  perfConfig,
  documentVisible,
  onDowngradeTier,
  onPresentBook,
  onRestBook,
  onOpenBook,
  onCloseBook,
  onNextPage,
  onPrevPage,
  onPropSound,
  onSceneReady,
}: BookSceneProps) {
  const selectProp = useBookStore((s) => s.selectProp);
  const selectedPropId = useBookStore((s) => s.selectedPropId);

  const handleSelectProp = (spec: StudioPropSpec) => {
    onPropSound();
    selectProp(selectedPropId === spec.id ? null : spec.id);
  };

  const bgColorRef = useRef<THREE.Color>(null);
  const readySignaledRef = useRef(false);
  const targetBgColor = useMemo(() => new THREE.Color(STUDIO_BACKGROUNDS[0]), []);

  const isOpen = delayedPage > 0;
  const canReturnToCover = bookPresented && currentPage > 0 && !drawerOpen;
  const canDismissPresentedCover =
    bookPresented && currentPage === 0 && delayedPage === 0 && !drawerOpen;
  const canDismissPropCard = selectedPropId !== null && !drawerOpen;
  const showBackgroundCatcher =
    canReturnToCover || canDismissPresentedCover || canDismissPropCard;

  useEffect(() => {
    if (!readySignaledRef.current) {
      readySignaledRef.current = true;
      onSceneReady();
    }
  }, [onSceneReady]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    const hex = STUDIO_BACKGROUNDS[currentPage] ?? STUDIO_BACKGROUNDS[0];
    targetBgColor.set(hex);
    if (bgColorRef.current) {
      if (reducedMotion) {
        bgColorRef.current.copy(targetBgColor);
      } else {
        easing.dampC(bgColorRef.current, targetBgColor, 0.35, delta);
      }
    }
  });

  return (
    <>
      <color ref={bgColorRef} attach="background" args={[STUDIO_BACKGROUNDS[0]]} />

      <FrameBudgetMonitor
        tier={perfConfig.tier}
        documentVisible={documentVisible}
        onDowngrade={onDowngradeTier}
      />

      <CameraRig
        isOpen={isOpen}
        isFlipping={isFlipping}
        zoomed={zoomed}
        drawerOpen={drawerOpen}
        reducedMotion={reducedMotion}
      />

      <StudioLighting
        isOpen={isOpen}
        isFlipping={isFlipping}
        zoomed={zoomed}
        drawerOpen={drawerOpen}
        reducedMotion={reducedMotion}
        perfConfig={perfConfig}
      />

      <SpatialAtmosphere
        count={perfConfig.particleCount}
        zoomed={zoomed}
        drawerOpen={drawerOpen}
        reducedMotion={reducedMotion}
      />

      <HardcoverBook
        bookPresented={bookPresented}
        currentPage={currentPage}
        delayedPage={delayedPage}
        lang={lang}
        fontsReady={fontsReady}
        zoomed={zoomed}
        drawerOpen={drawerOpen}
        reducedMotion={reducedMotion}
        onPresentBook={onPresentBook}
        onOpenBook={onOpenBook}
        onNextPage={onNextPage}
        onPrevPage={onPrevPage}
      />

      {/* Transparent background catcher: closes prop card, returns open spreads to cover, or rests upright cover */}
      {showBackgroundCatcher && (
        <mesh
          position={[0, 0, -2.5]}
          onClick={(e) => {
            if (
              e.button !== 0 ||
              e.delta > DRAG_DEADZONE_PX ||
              bookMotionState.isDragging ||
              bookMotionState.isOrbitDragging ||
              performance.now() - bookMotionState.lastDragEndAt < 120
            ) {
              return;
            }
            if (canDismissPropCard) {
              e.stopPropagation();
              selectProp(null);
            } else if (canReturnToCover) {
              if (bookMotionState.presentProgress < 0.85) return;
              e.stopPropagation();
              onCloseBook();
            } else if (canDismissPresentedCover) {
              if (bookMotionState.presentProgress < 0.85) return;
              e.stopPropagation();
              onRestBook();
            }
          }}
        >
          <planeGeometry args={[32, 20]} />
          <meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false} />
        </mesh>
      )}

      <StudioPropsLayer
        bookPresented={bookPresented}
        spreadIndex={delayedPage}
        selectedPropId={selectedPropId}
        zoomed={zoomed}
        drawerOpen={drawerOpen}
        reducedMotion={reducedMotion}
        perfTier={perfConfig.tier}
        onSelectProp={handleSelectProp}
      />
    </>
  );
}
