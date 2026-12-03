import { Component, type ReactNode, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useBookStore } from '../../store/useBookStore';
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

export interface BookCanvasProps {
  reducedMotion: boolean;
  onWebGLFailure: () => void;
}

export default function BookCanvas({ reducedMotion, onWebGLFailure }: BookCanvasProps) {
  const dragStartXRef = useRef<number | null>(null);

  const currentPage = useBookStore((s) => s.currentPage);
  const delayedPage = useBookStore((s) => s.delayedPage);
  const lang = useBookStore((s) => s.lang);
  const fontsReady = useBookStore((s) => s.fontsReady);
  const zoomed = useBookStore((s) => s.zoomed);
  const openBook = useBookStore((s) => s.openBook);
  const nextPage = useBookStore((s) => s.nextPage);
  const prevPage = useBookStore((s) => s.prevPage);
  const setSceneReady = useBookStore((s) => s.setSceneReady);

  return (
    <WebGLErrorBoundary onFallback={onWebGLFailure}>
      <div
        className="fixed inset-0 z-10 select-none"
        onPointerDown={(e) => {
          dragStartXRef.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (dragStartXRef.current === null) return;
          const dx = e.clientX - dragStartXRef.current;
          dragStartXRef.current = null;
          if (Math.abs(dx) > 64) {
            if (dx < 0) nextPage();
            else prevPage();
          }
        }}
        onPointerCancel={() => {
          dragStartXRef.current = null;
        }}
      >
        <Canvas
          shadows
          dpr={[1.5, 2]}
          camera={{ position: [0, 0.03, 3.8], fov: 36, near: 0.1, far: 30 }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
        >
          <BookScene
            currentPage={currentPage}
            delayedPage={delayedPage}
            lang={lang}
            fontsReady={fontsReady}
            zoomed={zoomed}
            reducedMotion={reducedMotion}
            onOpenBook={openBook}
            onNextPage={nextPage}
            onPrevPage={prevPage}
            onSceneReady={() => setSceneReady(true)}
          />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
