import { Component, type ReactNode, useCallback, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { BOOK_DATA, TOTAL_SPREADS } from '../../data/pages';
import { usePerformanceTier } from '../../hooks/usePerformanceTier';
import { useBookStore, type CanvasCursorHint } from '../../store/useBookStore';
import {
  clearBookTextureCache,
  setBookTextureAnisotropy,
} from '../../utils/renderPageTexture';
import {
  DRAG_COMMIT_THRESHOLD,
  DRAG_DEADZONE_PX,
  PAGE_HEIGHT,
  PAGE_WIDTH,
} from './bookConstants';
import {
  bookMotionState,
  resetBookMotionState,
  type ActiveDragKind,
} from './bookMotionState';
import { BookScene } from './BookScene';

interface WebGLErrorBoundaryProps {
  onFallback: () => void;
  children: ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<WebGLErrorBoundaryProps, WebGLErrorBoundaryState> {
  constructor(props: WebGLErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onFallback();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

interface DragSession {
  pointerId: number;
  startX: number;
  grabY: number;
  spineScreenX: number;
  pxPerWorldUnit: number;
  startPage: number;
  dragKind: ActiveDragKind;
  dragSheetIndex: number;
  anchorWorldX: number;
  useSymmetricSpineMapping: boolean;
  captured: boolean;
}

interface OrbitDragSession {
  pointerId: number;
  startX: number;
  lastX: number;
  lastTime: number;
  captured: boolean;
}

const ORBIT_DRAG_RAD_PER_PX = 0.0065;

/**
 * Odd-symmetric, strictly monotonic mapping from linear screen drag ratio u in [0, 1]
 * to normalized page turn progress p in [0, 1]. Preserves exact 0 -> 0, 0.5 -> 0.5 (spine), 1 -> 1
 * while compensating for circular projection foreshortening without abrupt jump at drag start.
 */
function mapDragLinearToProgress(u: number): number {
  const clamped = THREE.MathUtils.clamp(u, 0, 1);
  const acosP = Math.acos(THREE.MathUtils.clamp(1 - 2 * clamped, -1, 1)) / Math.PI;
  return 0.45 * clamped + 0.55 * acosP;
}

function computeSessionLinearU(session: DragSession, clientX: number): number {
  const { dragKind, startX, spineScreenX, pxPerWorldUnit, anchorWorldX, useSymmetricSpineMapping } =
    session;

  if (dragKind === 'cover-open') {
    const spanPx = Math.max(180, PAGE_WIDTH * 1.45 * pxPerWorldUnit);
    return THREE.MathUtils.clamp((startX - clientX) / spanPx, 0, 1);
  }

  const worldX = (clientX - spineScreenX) / pxPerWorldUnit;

  if (dragKind === 'sheet-next') {
    if (useSymmetricSpineMapping) {
      return THREE.MathUtils.clamp((anchorWorldX - worldX) / (2 * anchorWorldX), 0, 1);
    }
    const spanPx = Math.max(180, 2 * anchorWorldX * pxPerWorldUnit);
    return THREE.MathUtils.clamp((startX - clientX) / spanPx, 0, 1);
  }

  if (dragKind === 'sheet-prev' || dragKind === 'cover-close') {
    if (useSymmetricSpineMapping) {
      return THREE.MathUtils.clamp((worldX + anchorWorldX) / (2 * anchorWorldX), 0, 1);
    }
    const spanPx = Math.max(180, 2 * anchorWorldX * pxPerWorldUnit);
    return THREE.MathUtils.clamp((clientX - startX) / spanPx, 0, 1);
  }

  return 0;
}

function mapCursorHintToCss(hint: CanvasCursorHint): string {
  switch (hint) {
    case 'grabbing':
      return 'grabbing';
    case 'open':
    case 'next':
    case 'prev':
    case 'inspect':
      return 'pointer';
    default:
      return 'auto';
  }
}

export interface BookCanvasProps {
  reducedMotion: boolean;
  onWebGLFailure: () => void;
  onPropSound: () => void;
  onFlipSound: (kind: 'cover' | 'flip') => void;
}

export default function BookCanvas({
  reducedMotion,
  onWebGLFailure,
  onPropSound,
  onFlipSound,
}: BookCanvasProps) {
  const dragSessionRef = useRef<DragSession | null>(null);
  const orbitDragRef = useRef<OrbitDragSession | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);

  const bookPresented = useBookStore((s) => s.bookPresented);
  const currentPage = useBookStore((s) => s.currentPage);
  const delayedPage = useBookStore((s) => s.delayedPage);
  const isFlipping = useBookStore((s) => s.isFlipping);
  const lang = useBookStore((s) => s.lang);
  const fontsReady = useBookStore((s) => s.fontsReady);
  const zoomed = useBookStore((s) => s.zoomed);
  const activeDrawer = useBookStore((s) => s.activeDrawer);
  const cursorHint = useBookStore((s) => s.cursorHint);
  const presentBook = useBookStore((s) => s.presentBook);
  const restBook = useBookStore((s) => s.restBook);
  const openBook = useBookStore((s) => s.openBook);
  const closeBook = useBookStore((s) => s.closeBook);
  const nextPage = useBookStore((s) => s.nextPage);
  const prevPage = useBookStore((s) => s.prevPage);
  const commitDraggedPage = useBookStore((s) => s.commitDraggedPage);
  const setSceneReady = useBookStore((s) => s.setSceneReady);
  const setCursorHint = useBookStore((s) => s.setCursorHint);

  const drawerOpen = activeDrawer !== 'none';
  const { config: perfConfig, documentVisible, downgradeTier } =
    usePerformanceTier(reducedMotion);

  const maxGpuAnisotropyRef = useRef<number>(16);
  const onWebGLFailureRef = useRef(onWebGLFailure);
  onWebGLFailureRef.current = onWebGLFailure;

  const handleCanvasContextLost = useCallback((e: Event) => {
    e.preventDefault();
    onWebGLFailureRef.current();
  }, []);

  useEffect(() => {
    setBookTextureAnisotropy(
      Math.min(perfConfig.maxAnisotropy, maxGpuAnisotropyRef.current)
    );
  }, [perfConfig.maxAnisotropy]);

  useEffect(() => {
    return () => {
      const target = canvasElRef.current;
      if (target) {
        target.removeEventListener('webglcontextlost', handleCanvasContextLost);
      }
      clearBookTextureCache();
      resetBookMotionState();
    };
  }, [handleCanvasContextLost]);

  const finishDrag = useCallback(
    (
      shouldEvaluateCommit: boolean,
      clientX: number | null,
      containerEl?: HTMLDivElement | null
    ) => {
      const session = dragSessionRef.current;
      if (!session) return;

      dragSessionRef.current = null;

      if (containerEl && session.captured) {
        try {
          if (containerEl.hasPointerCapture(session.pointerId)) {
            containerEl.releasePointerCapture(session.pointerId);
          }
        } catch {
          // Ignore if capture was already released by the browser
        }
      }

      const wasDragging = bookMotionState.isDragging;
      const finalProgress =
        shouldEvaluateCommit && clientX !== null && session.dragKind !== 'none'
          ? mapDragLinearToProgress(computeSessionLinearU(session, clientX))
          : bookMotionState.dragProgress;

      bookMotionState.dragKind = 'none';
      bookMotionState.dragSheetIndex = -1;
      bookMotionState.dragProgress = 0;
      bookMotionState.dragGrabY = -0.6;
      bookMotionState.isDragging = false;

      if (wasDragging) {
        bookMotionState.lastDragEndAt = performance.now();
        setCursorHint('default');
      }

      if (!shouldEvaluateCommit || session.dragKind === 'none') return;
      if (finalProgress < DRAG_COMMIT_THRESHOLD) return;

      const storeState = useBookStore.getState();
      if (storeState.currentPage !== session.startPage) return;

      let targetPage: number | null = null;
      if (
        (session.dragKind === 'cover-open' || session.dragKind === 'sheet-next') &&
        session.startPage < TOTAL_SPREADS
      ) {
        targetPage = session.startPage + 1;
      } else if (
        (session.dragKind === 'cover-close' || session.dragKind === 'sheet-prev') &&
        session.startPage > 0
      ) {
        targetPage = session.startPage - 1;
      }

      if (targetPage !== null) {
        const crossingCover = session.startPage === 0 || targetPage === 0;
        onFlipSound(crossingCover ? 'cover' : 'flip');
        commitDraggedPage(targetPage);
      }
    },
    [commitDraggedPage, onFlipSound, setCursorHint]
  );

  const finishOrbitDrag = useCallback(
    (cancelled: boolean, containerEl?: HTMLDivElement | null) => {
      const orbit = orbitDragRef.current;
      if (!orbit) return;

      orbitDragRef.current = null;

      if (containerEl && orbit.captured) {
        try {
          if (containerEl.hasPointerCapture(orbit.pointerId)) {
            containerEl.releasePointerCapture(orbit.pointerId);
          }
        } catch {
          // Ignore if capture was already released by the browser
        }
      }

      const wasOrbitDragging = bookMotionState.isOrbitDragging;
      bookMotionState.isOrbitDragging = false;
      if (cancelled) {
        bookMotionState.orbitAngularVel = 0;
      }
      if (wasOrbitDragging) {
        bookMotionState.lastDragEndAt = performance.now();
        setCursorHint('default');
      }
    },
    [setCursorHint]
  );

  // Cancel any in-progress page or orbit drag cleanly if a drawer opens or book lifts mid-gesture
  useEffect(() => {
    if (drawerOpen && dragSessionRef.current) {
      finishDrag(false, null);
    }
    if ((drawerOpen || bookPresented) && orbitDragRef.current) {
      finishOrbitDrag(true);
    }
  }, [drawerOpen, bookPresented, finishDrag, finishOrbitDrag]);

  const currentTocTitle = BOOK_DATA[lang].toc[currentPage]?.title ?? '';
  const regionLabel =
    lang === 'ko'
      ? `3D 인터랙티브 양장본 — ${currentTocTitle}`
      : `3D Interactive Hardcover Book — ${currentTocTitle}`;

  return (
    <WebGLErrorBoundary onFallback={onWebGLFailure}>
      <div
        role="region"
        aria-label={regionLabel}
        className={`fixed inset-0 z-10 select-none ${
          drawerOpen ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
        style={{
          cursor: drawerOpen ? 'auto' : mapCursorHintToCss(cursorHint),
          touchAction: 'none',
          WebkitUserSelect: 'none',
          userSelect: 'none',
        }}
        onPointerDown={(e) => {
          if (
            drawerOpen ||
            e.button !== 0 ||
            dragSessionRef.current !== null ||
            orbitDragRef.current !== null
          ) {
            return;
          }

          const state = useBookStore.getState();

          // While book rests on the tabletop, horizontal drag spins the 12-object orbital ring
          if (!state.bookPresented) {
            if (reducedMotion || bookMotionState.presentProgress > 0.15) return;
            orbitDragRef.current = {
              pointerId: e.pointerId,
              startX: e.clientX,
              lastX: e.clientX,
              lastTime: performance.now(),
              captured: false,
            };
            return;
          }

          // Upright book page-turn drag requires not hovering a 3D prop & settled single-page state
          if (
            bookMotionState.hoveredPropId !== null ||
            bookMotionState.presentProgress < 0.85 ||
            state.currentPage !== state.delayedPage
          ) {
            return;
          }

          const rect = e.currentTarget.getBoundingClientRect();
          const visibleHalfWidth = Math.max(0.5, bookMotionState.visibleHalfWidth);
          const pxPerWorldUnit = rect.width / (2 * visibleHalfWidth);
          const spineScreenX = rect.left + rect.width * 0.5;
          const centerY = rect.top + rect.height * 0.5;
          const halfBookH = Math.max(100, PAGE_HEIGHT * 0.5 * pxPerWorldUnit);
          const grabY = THREE.MathUtils.clamp((centerY - e.clientY) / halfBookH, -1, 1);

          dragSessionRef.current = {
            pointerId: e.pointerId,
            startX: e.clientX,
            grabY,
            spineScreenX,
            pxPerWorldUnit,
            startPage: state.currentPage,
            dragKind: 'none',
            dragSheetIndex: -1,
            anchorWorldX: PAGE_WIDTH * 0.75,
            useSymmetricSpineMapping: false,
            captured: false,
          };
        }}
        onPointerMove={(e) => {
          const orbit = orbitDragRef.current;
          if (orbit && orbit.pointerId === e.pointerId) {
            if (drawerOpen || reducedMotion || useBookStore.getState().bookPresented) {
              finishOrbitDrag(true, e.currentTarget);
              return;
            }
            if (!bookMotionState.isOrbitDragging) {
              if (Math.abs(e.clientX - orbit.startX) <= DRAG_DEADZONE_PX) return;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
                orbit.captured = true;
              } catch {
                orbit.captured = false;
              }
              bookMotionState.isOrbitDragging = true;
              bookMotionState.orbitAngularVel = 0;
              orbit.lastX = e.clientX;
              orbit.lastTime = performance.now();
              setCursorHint('grabbing');
              return;
            }

            const now = performance.now();
            const dtSec = Math.max(0.008, (now - orbit.lastTime) / 1000);
            const stepDx = e.clientX - orbit.lastX;
            // Negative deltaAngle moves foreground orbit objects (sin(phi) > 0) right when dragging right
            const deltaAngle = -stepDx * ORBIT_DRAG_RAD_PER_PX;
            bookMotionState.orbitAngle += deltaAngle;

            const instVel = THREE.MathUtils.clamp(deltaAngle / dtSec, -4.5, 4.5);
            bookMotionState.orbitAngularVel = THREE.MathUtils.lerp(
              bookMotionState.orbitAngularVel,
              instVel,
              0.45
            );
            orbit.lastX = e.clientX;
            orbit.lastTime = now;
            return;
          }

          const session = dragSessionRef.current;
          if (drawerOpen || !session || session.pointerId !== e.pointerId) return;

          const dx = e.clientX - session.startX;

          if (!bookMotionState.isDragging) {
            if (Math.abs(dx) <= DRAG_DEADZONE_PX) return;

            // Lock drag kind and owning sheet once horizontal movement exceeds click deadzone
            let kind: ActiveDragKind = 'none';
            let sheetIdx = -1;
            const startWorldX = (session.startX - session.spineScreenX) / session.pxPerWorldUnit;

            if (dx < 0) {
              if (session.startPage === 0) {
                kind = 'cover-open';
                sheetIdx = 0;
              } else if (session.startPage < TOTAL_SPREADS) {
                kind = 'sheet-next';
                sheetIdx = session.startPage;
                if (startWorldX >= PAGE_WIDTH * 0.35 && startWorldX <= PAGE_WIDTH) {
                  session.anchorWorldX = startWorldX;
                  session.useSymmetricSpineMapping = true;
                }
              }
            } else if (dx > 0) {
              if (session.startPage === 1) {
                kind = 'cover-close';
                sheetIdx = 0;
                if (startWorldX <= -PAGE_WIDTH * 0.35 && startWorldX >= -PAGE_WIDTH) {
                  session.anchorWorldX = -startWorldX;
                  session.useSymmetricSpineMapping = true;
                }
              } else if (session.startPage > 1) {
                kind = 'sheet-prev';
                sheetIdx = session.startPage - 1;
                if (startWorldX <= -PAGE_WIDTH * 0.35 && startWorldX >= -PAGE_WIDTH) {
                  session.anchorWorldX = -startWorldX;
                  session.useSymmetricSpineMapping = true;
                }
              }
            }

            if (kind === 'none') {
              return;
            }

            session.dragKind = kind;
            session.dragSheetIndex = sheetIdx;

            try {
              e.currentTarget.setPointerCapture(e.pointerId);
              session.captured = true;
            } catch {
              session.captured = false;
            }

            bookMotionState.isDragging = true;
            bookMotionState.dragKind = kind;
            bookMotionState.dragSheetIndex = sheetIdx;
            bookMotionState.dragGrabY = session.grabY;
            setCursorHint('grabbing');
          }

          const linearU = computeSessionLinearU(session, e.clientX);
          const progress = mapDragLinearToProgress(linearU);
          bookMotionState.dragProgress = reducedMotion ? 0 : progress;
        }}
        onPointerUp={(e) => {
          const orbit = orbitDragRef.current;
          if (orbit && orbit.pointerId === e.pointerId) {
            finishOrbitDrag(drawerOpen, e.currentTarget);
            return;
          }
          const session = dragSessionRef.current;
          if (!session || session.pointerId !== e.pointerId) return;
          if (drawerOpen) {
            finishDrag(false, null, e.currentTarget);
            return;
          }
          finishDrag(true, e.clientX, e.currentTarget);
        }}
        onPointerCancel={(e) => {
          const orbit = orbitDragRef.current;
          if (orbit && orbit.pointerId === e.pointerId) {
            finishOrbitDrag(true, e.currentTarget);
            return;
          }
          const session = dragSessionRef.current;
          if (!session || session.pointerId !== e.pointerId) return;
          finishDrag(false, null, e.currentTarget);
        }}
        onLostPointerCapture={(e) => {
          const orbit = orbitDragRef.current;
          if (orbit && orbit.pointerId === e.pointerId) {
            finishOrbitDrag(true, e.currentTarget);
            return;
          }
          const session = dragSessionRef.current;
          if (!session || session.pointerId !== e.pointerId) return;
          finishDrag(false, null, e.currentTarget);
        }}
      >
        <Canvas
          shadows
          frameloop={documentVisible ? 'always' : 'never'}
          dpr={perfConfig.dpr}
          camera={{ position: [0, 0.5, 4.55], fov: 36, near: 0.1, far: 30 }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
          onCreated={({ gl }) => {
            if (canvasElRef.current && canvasElRef.current !== gl.domElement) {
              canvasElRef.current.removeEventListener('webglcontextlost', handleCanvasContextLost);
            }
            canvasElRef.current = gl.domElement;
            maxGpuAnisotropyRef.current = gl.capabilities.getMaxAnisotropy();
            setBookTextureAnisotropy(
              Math.min(perfConfig.maxAnisotropy, maxGpuAnisotropyRef.current)
            );
            gl.domElement.removeEventListener('webglcontextlost', handleCanvasContextLost);
            gl.domElement.addEventListener('webglcontextlost', handleCanvasContextLost);
          }}
        >
          <BookScene
            bookPresented={bookPresented}
            currentPage={currentPage}
            delayedPage={delayedPage}
            isFlipping={isFlipping}
            lang={lang}
            fontsReady={fontsReady}
            zoomed={zoomed}
            drawerOpen={drawerOpen}
            reducedMotion={reducedMotion}
            perfConfig={perfConfig}
            documentVisible={documentVisible}
            onDowngradeTier={downgradeTier}
            onPresentBook={presentBook}
            onRestBook={restBook}
            onOpenBook={openBook}
            onCloseBook={closeBook}
            onNextPage={nextPage}
            onPrevPage={prevPage}
            onPropSound={onPropSound}
            onSceneReady={() => setSceneReady(true)}
          />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
