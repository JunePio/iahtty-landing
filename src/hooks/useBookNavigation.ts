import { useEffect, useRef } from 'react';
import { useBookStore } from '../store/useBookStore';
import type { SoundKind } from './usePageSound';

interface UseBookNavigationOptions {
  prefersReducedMotion: boolean;
  isDesktop3D: boolean;
  onSound?: (kind: SoundKind, rapid?: boolean) => void;
}

/**
 * Synchronizes cascading 3D page stepping (delayedPage -> currentPage),
 * flip settle detection (isFlipping === false), and keyboard/wheel navigation.
 */
export function useBookNavigation({
  prefersReducedMotion,
  isDesktop3D,
  onSound,
}: UseBookNavigationOptions) {
  const bookPresented = useBookStore((s) => s.bookPresented);
  const currentPage = useBookStore((s) => s.currentPage);
  const delayedPage = useBookStore((s) => s.delayedPage);
  const isFlipping = useBookStore((s) => s.isFlipping);
  const activeDrawer = useBookStore((s) => s.activeDrawer);
  const setDelayedPage = useBookStore((s) => s.setDelayedPage);
  const setIsFlipping = useBookStore((s) => s.setIsFlipping);
  const nextPage = useBookStore((s) => s.nextPage);
  const prevPage = useBookStore((s) => s.prevPage);

  const wheelLockRef = useRef(0);
  const prevMobilePageRef = useRef(currentPage);
  const prevPresentedRef = useRef(bookPresented);

  // Trigger subtle book lift sound whenever book rises from tabletop to upright hero cover
  useEffect(() => {
    if (prevPresentedRef.current !== bookPresented) {
      if (bookPresented) {
        onSound?.('lift', false);
      }
      prevPresentedRef.current = bookPresented;
    }
  }, [bookPresented, onSound]);

  // Step delayedPage sequentially toward currentPage for organic multi-page riffle
  useEffect(() => {
    if (prefersReducedMotion || !isDesktop3D) {
      if (delayedPage !== currentPage) {
        const crossingCover = delayedPage === 0 || currentPage === 0;
        if (prevMobilePageRef.current !== currentPage) {
          onSound?.(crossingCover ? 'cover' : 'flip', false);
          prevMobilePageRef.current = currentPage;
        }
        setDelayedPage(currentPage);
      }
      if (isFlipping) {
        setIsFlipping(false);
      }
      return;
    }

    if (currentPage === delayedPage) {
      if (!isFlipping) return;
      const settleTimer = window.setTimeout(() => {
        setIsFlipping(false);
      }, 640);
      return () => window.clearTimeout(settleTimer);
    }

    const distance = Math.abs(currentPage - delayedPage);
    const stepDelay = distance > 2 ? 78 : 135;
    const stepTimer = window.setTimeout(() => {
      const next = currentPage > delayedPage ? delayedPage + 1 : delayedPage - 1;
      const crossingCover = delayedPage === 0 || next === 0;
      onSound?.(crossingCover ? 'cover' : 'flip', distance > 1);
      setDelayedPage(next);
    }, stepDelay);

    return () => window.clearTimeout(stepTimer);
  }, [
    currentPage,
    delayedPage,
    isFlipping,
    isDesktop3D,
    prefersReducedMotion,
    onSound,
    setDelayedPage,
    setIsFlipping,
  ]);

  // Keyboard left/right arrow navigation (paused when a drawer is open or typing in form inputs)
  useEffect(() => {
    if (activeDrawer !== 'none') return;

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
        nextPage();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevPage();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDrawer, nextPage, prevPage]);

  // Throttled wheel navigation with inner-scroll guard
  useEffect(() => {
    if (activeDrawer !== 'none') return;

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
      if (now - wheelLockRef.current < 700) return;

      const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(dominant) < 36) return;

      wheelLockRef.current = now;
      if (dominant > 0) {
        nextPage();
      } else {
        prevPage();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [activeDrawer, nextPage, prevPage]);
}
