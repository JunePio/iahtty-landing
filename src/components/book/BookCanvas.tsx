import { Component, type ReactNode, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { Lang } from '../../data/pages';
import type { StudioPropSpec } from '../../data/studioProps';
import type { SpreadScreenBounds } from './bookConstants';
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

interface BookCanvasProps {
  spreadIndex: number;
  lang: Lang;
  reducedMotion: boolean;
  onOpenBook: () => void;
  onNextSpread: () => void;
  onPrevSpread: () => void;
  onSelectProp: (spec: StudioPropSpec) => void;
  onSpreadBoundsChange: (bounds: SpreadScreenBounds) => void;
  onSceneReady: () => void;
  onWebGLFailure: () => void;
}

export function BookCanvas({
  spreadIndex,
  lang,
  reducedMotion,
  onOpenBook,
  onNextSpread,
  onPrevSpread,
  onSelectProp,
  onSpreadBoundsChange,
  onSceneReady,
  onWebGLFailure,
}: BookCanvasProps) {
  const dragStartXRef = useRef<number | null>(null);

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
            if (dx < 0) onNextSpread();
            else onPrevSpread();
          }
        }}
        onPointerCancel={() => {
          dragStartXRef.current = null;
        }}
      >
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 0.05, 4.25], fov: 38, near: 0.1, far: 40 }}
          gl={{
            antialias: true,
            alpha: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
        >
          <BookScene
            spreadIndex={spreadIndex}
            lang={lang}
            reducedMotion={reducedMotion}
            onOpenBook={onOpenBook}
            onSelectProp={onSelectProp}
            onSpreadBoundsChange={onSpreadBoundsChange}
            onSceneReady={onSceneReady}
          />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
