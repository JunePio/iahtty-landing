import { useEffect, useState } from 'react';

export type ViewportTier = 'mobile' | 'tablet' | 'desktop';

export interface ViewportState {
  tier: ViewportTier;
  width: number;
  height: number;
  isDesktop3D: boolean;
  prefersReducedMotion: boolean;
  webglSupported: boolean;
}

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function getTier(width: number): ViewportTier {
  if (width >= 1024) return 'desktop';
  if (width >= 640) return 'tablet';
  return 'mobile';
}

export function useViewportMode(): ViewportState {
  const [state, setState] = useState<ViewportState>(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const height = typeof window !== 'undefined' ? window.innerHeight : 900;
    const prefersReducedMotion =
      typeof window !== 'undefined'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;
    const webglSupported = detectWebGL();
    const tier = getTier(width);
    return {
      tier,
      width,
      height,
      isDesktop3D: tier === 'desktop' && webglSupported,
      prefersReducedMotion,
      webglSupported,
    };
  });

  useEffect(() => {
    const mediaMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const update = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const tier = getTier(width);
      const prefersReducedMotion = mediaMotion.matches;
      setState((prev) => ({
        ...prev,
        tier,
        width,
        height,
        prefersReducedMotion,
        isDesktop3D: tier === 'desktop' && prev.webglSupported,
      }));
    };

    window.addEventListener('resize', update, { passive: true });
    mediaMotion.addEventListener('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mediaMotion.removeEventListener('change', update);
    };
  }, []);

  return state;
}
