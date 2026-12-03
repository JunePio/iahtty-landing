import { useCallback, useEffect, useRef, useState } from 'react';
import { TOTAL_SPREADS } from '../data/pages';

interface UseBookNavigationOptions {
  prefersReducedMotion: boolean;
  onSound?: (kind: 'flip' | 'cover') => void;
  disabled?: boolean;
}

export function useBookNavigation({
  prefersReducedMotion,
  onSound,
  disabled = false,
}: UseBookNavigationOptions) {
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev'>('next');

  const timerRef = useRef<number | null>(null);
  const wheelLockRef = useRef<number>(0);

  const goToSpread = useCallback(
    (target: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_SPREADS, target));
      setSpreadIndex((current) => {
        if (clamped === current) return current;

        const dir = clamped > current ? 'next' : 'prev';
        setFlipDirection(dir);

        const isCoverTransition = current === 0 || clamped === 0;
        onSound?.(isCoverTransition ? 'cover' : 'flip');

        if (!prefersReducedMotion) {
          setIsFlipping(true);
          if (timerRef.current) window.clearTimeout(timerRef.current);
          const steps = Math.abs(clamped - current);
          const settleMs = Math.min(920, 560 + (steps - 1) * 95);
          timerRef.current = window.setTimeout(() => {
            setIsFlipping(false);
          }, settleMs);
        }

        return clamped;
      });
    },
    [onSound, prefersReducedMotion]
  );

  const nextSpread = useCallback(() => {
    goToSpread(spreadIndex + 1);
  }, [goToSpread, spreadIndex]);

  const prevSpread = useCallback(() => {
    goToSpread(spreadIndex - 1);
  }, [goToSpread, spreadIndex]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Keyboard arrow navigation (automatically paused while editing form inputs)
  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextSpread();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevSpread();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, nextSpread, prevSpread]);

  // Throttled wheel navigation with inner-scroll guard
  useEffect(() => {
    if (disabled) return;
    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target) {
        const scrollable = target.closest('.book-scroll') as HTMLElement | null;
        if (scrollable && scrollable.scrollHeight > scrollable.clientHeight + 4) {
          const atTop = scrollable.scrollTop <= 1;
          const atBottom =
            scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 2;
          if ((e.deltaY < 0 && !atTop) || (e.deltaY > 0 && !atBottom)) {
            return;
          }
        }
      }

      const now = Date.now();
      if (now - wheelLockRef.current < 720) return;

      const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(dominant) < 36) return;

      wheelLockRef.current = now;
      if (dominant > 0) {
        nextSpread();
      } else {
        prevSpread();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [disabled, nextSpread, prevSpread]);

  return {
    spreadIndex,
    isFlipping,
    flipDirection,
    goToSpread,
    nextSpread,
    prevSpread,
    canPrev: spreadIndex > 0,
    canNext: spreadIndex < TOTAL_SPREADS,
  };
}
