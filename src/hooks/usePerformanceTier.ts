import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';

export type PerformanceTier = 'high' | 'balanced' | 'low';

export interface PerformanceConfig {
  tier: PerformanceTier;
  dpr: [number, number];
  shadowMapSize: number;
  maxAnisotropy: number;
  particleCount: number;
  enableContactShadows: boolean;
}

function detectInitialTier(): PerformanceTier {
  if (typeof navigator === 'undefined') return 'balanced';
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (cores <= 4 || memory <= 4) return 'low';
  if (cores <= 8) return 'balanced';
  return 'high';
}

function buildConfig(tier: PerformanceTier, reducedMotion: boolean): PerformanceConfig {
  const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

  let base: PerformanceConfig;
  if (tier === 'high') {
    base = {
      tier,
      dpr: [1, Math.min(rawDpr, 2.0)],
      shadowMapSize: 2048,
      maxAnisotropy: 8,
      particleCount: 48,
      enableContactShadows: true,
    };
  } else if (tier === 'balanced') {
    base = {
      tier,
      dpr: [1, Math.min(rawDpr, 1.5)],
      shadowMapSize: 1024,
      maxAnisotropy: 4,
      particleCount: 32,
      enableContactShadows: true,
    };
  } else {
    base = {
      tier,
      dpr: [1, Math.min(rawDpr, 1.25)],
      shadowMapSize: 1024,
      maxAnisotropy: 2,
      particleCount: 16,
      enableContactShadows: false,
    };
  }

  if (reducedMotion) {
    return {
      ...base,
      shadowMapSize: 1024,
      particleCount: 0,
      enableContactShadows: false,
    };
  }
  return base;
}

export function usePerformanceTier(reducedMotion: boolean) {
  const [tier, setTier] = useState<PerformanceTier>(detectInitialTier);
  const [documentVisible, setDocumentVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? !document.hidden : true
  );

  useEffect(() => {
    const onVisibilityChange = () => {
      setDocumentVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const downgradeTier = useCallback(() => {
    setTier((prev) => {
      if (prev === 'high') return 'balanced';
      if (prev === 'balanced') return 'low';
      return prev;
    });
  }, []);

  const config = useMemo(() => buildConfig(tier, reducedMotion), [tier, reducedMotion]);

  return { config, documentVisible, downgradeTier };
}

interface FrameBudgetMonitorProps {
  tier: PerformanceTier;
  documentVisible: boolean;
  onDowngrade: () => void;
}

/**
 * Monitors rolling 90-frame average frame delta after a 1.5s warmup and triggers
 * monotonic tier downgrade when sustained framerate drops below 45fps.
 */
export function FrameBudgetMonitor({
  tier,
  documentVisible,
  onDowngrade,
}: FrameBudgetMonitorProps) {
  const warmupRef = useRef(0);
  const frameCountRef = useRef(0);
  const deltaSumRef = useRef(0);

  useEffect(() => {
    warmupRef.current = 0;
    frameCountRef.current = 0;
    deltaSumRef.current = 0;
  }, [tier, documentVisible]);

  useFrame((_, rawDelta) => {
    if (tier === 'low' || !documentVisible) return;

    // Ignore giant spike frames (e.g. tab resume or first shader compile)
    const clamped = Math.min(rawDelta, 0.1);
    if (warmupRef.current < 1.5) {
      warmupRef.current += clamped;
      return;
    }

    frameCountRef.current += 1;
    deltaSumRef.current += clamped;

    if (frameCountRef.current >= 90) {
      const avgDelta = deltaSumRef.current / frameCountRef.current;
      frameCountRef.current = 0;
      deltaSumRef.current = 0;
      if (avgDelta > 0.0222) {
        onDowngrade();
      }
    }
  });

  return null;
}
