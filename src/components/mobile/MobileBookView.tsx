import { useEffect, useRef, type MouseEvent, type TouchEvent } from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
} from 'framer-motion';
import { BOOK_DATA, TOTAL_SPREADS } from '../../data/pages';
import { useBookStore } from '../../store/useBookStore';
import { SpreadContent } from '../spreads/SpreadContent';

interface MobileBookViewProps {
  tier: 'mobile' | 'tablet' | 'desktop';
  isWebGLFallback: boolean;
  reducedMotion: boolean;
}

type GestureAxis = 'undecided' | 'horizontal' | 'vertical';

export function MobileBookView({
  tier,
  isWebGLFallback,
  reducedMotion,
}: MobileBookViewProps) {
  const bookPresented = useBookStore((s) => s.bookPresented);
  const spreadIndex = useBookStore((s) => s.currentPage);
  const flipDirection = useBookStore((s) => s.flipDirection);
  const activeDrawer = useBookStore((s) => s.activeDrawer);
  const lang = useBookStore((s) => s.lang);
  const presentBook = useBookStore((s) => s.presentBook);
  const restBook = useBookStore((s) => s.restBook);
  const openBook = useBookStore((s) => s.openBook);
  const closeBook = useBookStore((s) => s.closeBook);
  const goToPage = useBookStore((s) => s.goToPage);
  const nextPage = useBookStore((s) => s.nextPage);
  const prevPage = useBookStore((s) => s.prevPage);

  const copy = BOOK_DATA[lang];
  const isTabletOrWide = tier !== 'mobile';

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const lastTouchX = useRef(0);
  const lastTouchTime = useRef(0);
  const velocityX = useRef(0);
  const gestureAxis = useRef<GestureAxis>('undecided');
  const lastSwipeEndedAt = useRef(0);
  const coverRef = useRef<HTMLElement | null>(null);

  const dragX = useMotionValue(0);
  const dragRotateY = useTransform(dragX, (dx) =>
    reducedMotion ? 0 : Math.max(-20, Math.min(20, -dx * 0.075))
  );
  const dragScale = useTransform(dragX, (dx) =>
    reducedMotion ? 1 : 1 - Math.min(0.035, Math.abs(dx) * 0.00014)
  );
  const sheenOpacity = useMotionValue(0);

  useEffect(() => {
    dragX.set(0);
  }, [spreadIndex, dragX]);

  const updateCoverSheen = (clientX: number, clientY: number) => {
    const el = coverRef.current;
    if (!el || reducedMotion || spreadIndex !== 0) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const ux = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const uy = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    el.style.setProperty('--sheen-x', `${ux.toFixed(1)}%`);
    el.style.setProperty('--sheen-y', `${uy.toFixed(1)}%`);
  };

  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
    lastTouchX.current = touch.clientX;
    lastTouchTime.current = performance.now();
    velocityX.current = 0;
    gestureAxis.current = 'undecided';

    if (spreadIndex === 0 && !reducedMotion) {
      updateCoverSheen(touch.clientX, touch.clientY);
      animate(sheenOpacity, 1, { duration: 0.14 });
    }
  };

  const handleTouchMove = (e: TouchEvent<HTMLElement>) => {
    const touch = e.touches[0];
    if (!touch || touchStartX.current === null || touchStartY.current === null) return;

    if (spreadIndex === 0 && !reducedMotion) {
      updateCoverSheen(touch.clientX, touch.clientY);
    }

    const dx = touch.clientX - touchStartX.current;
    const dy = touch.clientY - touchStartY.current;

    if (gestureAxis.current === 'undecided') {
      if (Math.hypot(dx, dy) < 12) return;
      gestureAxis.current = Math.abs(dy) > Math.abs(dx) * 1.15 ? 'vertical' : 'horizontal';
    }

    if (gestureAxis.current === 'vertical') return;

    const now = performance.now();
    const dtMs = Math.max(1, now - lastTouchTime.current);
    velocityX.current = (touch.clientX - lastTouchX.current) / dtMs;
    lastTouchX.current = touch.clientX;
    lastTouchTime.current = now;

    if (!reducedMotion) {
      const pullingPastStart = spreadIndex === 0 && dx > 0;
      const pullingPastEnd = spreadIndex === TOTAL_SPREADS && dx < 0;
      const effectiveDx = pullingPastStart || pullingPastEnd ? dx * 0.22 : dx;
      dragX.set(effectiveDx);
    }
  };

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    if (spreadIndex === 0 && !reducedMotion) {
      animate(sheenOpacity, 0, { duration: 0.25 });
    }

    const startX = touchStartX.current;
    const axis = gestureAxis.current;
    const vx = velocityX.current;

    touchStartX.current = null;
    touchStartY.current = null;
    gestureAxis.current = 'undecided';

    if (startX === null || axis === 'vertical') {
      if (!reducedMotion) {
        animate(dragX, 0, { type: 'spring', stiffness: 380, damping: 32 });
      }
      return;
    }

    const endX = e.changedTouches[0]?.clientX ?? lastTouchX.current;
    const dx = endX - startX;
    if (Math.abs(dx) > 10) {
      lastSwipeEndedAt.current = performance.now();
    }

    const commitByDist = Math.abs(dx) > 52;
    const commitByFlick =
      !reducedMotion && Math.abs(vx) > 0.45 && Math.abs(dx) > 18;

    if (commitByDist || commitByFlick) {
      const dir = dx !== 0 ? dx : vx;
      if (dir < 0 && spreadIndex < TOTAL_SPREADS) {
        dragX.set(0);
        nextPage();
        return;
      }
      if (dir > 0 && spreadIndex > 0) {
        dragX.set(0);
        prevPage();
        return;
      }
    }

    if (!reducedMotion) {
      animate(dragX, 0, { type: 'spring', stiffness: 380, damping: 32 });
    }
  };

  const handleTouchCancel = () => {
    touchStartX.current = null;
    touchStartY.current = null;
    gestureAxis.current = 'undecided';
    if (!reducedMotion) {
      animate(sheenOpacity, 0, { duration: 0.2 });
      animate(dragX, 0, { type: 'spring', stiffness: 380, damping: 32 });
    }
  };

  const handleMainClick = (e: MouseEvent<HTMLElement>) => {
    if (activeDrawer !== 'none') return;
    if (performance.now() - lastSwipeEndedAt.current < 250) return;
    if (window.getSelection()?.toString()) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-book-surface], article, button, a, input, textarea, select, label')) {
      return;
    }
    if (spreadIndex > 0) {
      closeBook();
    } else if (bookPresented) {
      restBook();
    }
  };

  return (
    <main
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-20 sm:px-6"
      onClick={handleMainClick}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
    >
      {isWebGLFallback && (
        <p className="mb-3 rounded border border-book-rule bg-book-paper px-3 py-1.5 text-center text-xs text-book-muted">
          {copy.hud.fallbackBanner}
        </p>
      )}

      <div
        className={`w-full [perspective:1400px] ${
          spreadIndex === 0
            ? 'max-w-[380px] sm:max-w-[420px]'
            : isTabletOrWide
              ? 'max-w-[780px]'
              : 'max-w-[460px]'
        }`}
      >
        <motion.div
          style={
            reducedMotion
              ? undefined
              : {
                  rotateY: dragRotateY,
                  scale: dragScale,
                  transformStyle: 'preserve-3d',
                }
          }
        >
          <AnimatePresence mode="wait" initial={false}>
            {spreadIndex === 0 ? (
              <motion.article
                ref={coverRef}
                key="mobile-cover"
                data-book-surface="true"
                onClick={!bookPresented ? presentBook : undefined}
                initial={
                  reducedMotion
                    ? { opacity: 1 }
                    : bookPresented
                      ? { opacity: 0, rotateY: flipDirection === 'next' ? 16 : -16, scale: 0.97 }
                      : { opacity: 1, rotateX: 44, rotateY: 8, rotateZ: -7, scale: 0.84, y: 24 }
                }
                animate={
                  reducedMotion
                    ? { opacity: 1 }
                    : bookPresented
                      ? { opacity: 1, rotateX: 0, rotateY: 0, rotateZ: 0, scale: 1, y: 0 }
                      : { opacity: 1, rotateX: 44, rotateY: 8, rotateZ: -7, scale: 0.84, y: 24 }
                }
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, rotateY: -22, scale: 0.97 }
                }
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 165, damping: 20, mass: 0.9 }
                }
                className={`hardcover-cloth relative mx-auto flex aspect-[5/7] w-full flex-col justify-between overflow-hidden rounded-r-xl rounded-l-[4px] border-l-[10px] border-[#111726] p-7 text-center shadow-2xl sm:p-9 ${
                  !bookPresented ? 'cursor-pointer' : ''
                }`}
              >
                {/* Touch-following gold foil specular sheen overlay */}
                {!reducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20"
                    style={{
                      opacity: sheenOpacity,
                      background:
                        'radial-gradient(circle at var(--sheen-x, 50%) var(--sheen-y, 40%), rgba(242, 210, 155, 0.22), transparent 55%)',
                    }}
                  />
                )}

                {/* Gold foil inner frame */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-4 rounded-sm border border-book-gold/45"
                />

                <div className="relative z-10 flex flex-col items-center">
                  <div className="mb-3 h-[3px] w-8 bg-book-accent" />
                  <p className="text-xs font-medium tracking-wide text-book-gold">
                    {copy.cover.eyebrow}
                  </p>
                </div>

                <div className="relative z-10 flex flex-col items-center">
                  <svg
                    viewBox="0 0 72 72"
                    className="mb-4 h-12 w-12"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="36"
                      cy="36"
                      r="28"
                      stroke="#F2D29B"
                      strokeOpacity="0.65"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M23 45L36 20L49 45H23Z"
                      stroke="#F2D29B"
                      strokeOpacity="0.85"
                      strokeWidth="1.5"
                    />
                    <circle cx="36" cy="34" r="3" fill="#E05A47" />
                  </svg>
                  <h1 className="font-serif text-4xl font-bold tracking-tight text-book-paper sm:text-5xl">
                    {copy.cover.title}
                  </h1>
                  <p className="mt-1.5 font-display text-lg font-medium text-book-gold">
                    {copy.cover.titleEn}
                  </p>
                  <div className="my-4 h-px w-20 bg-book-gold/45" />
                  <p className="text-sm leading-relaxed text-book-paper/90">
                    {copy.cover.subtitle}
                  </p>
                </div>

                <div className="relative z-10 flex flex-col items-center gap-3">
                  <p className="text-xs text-book-gold/90">{copy.cover.footerLine}</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!bookPresented) presentBook();
                      else openBook();
                    }}
                    className="inline-flex min-h-[46px] w-full max-w-[220px] items-center justify-center rounded bg-book-accent-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-book-accent-hover active:translate-y-px"
                  >
                    {!bookPresented
                      ? lang === 'ko'
                        ? '책 들어올리기'
                        : 'Pick Up Book'
                      : copy.cover.cta}
                  </button>
                </div>

                {/* Terracotta bookmark ribbon */}
                <div
                  aria-hidden="true"
                  className="absolute bottom-0 right-10 h-6 w-3.5 bg-book-accent"
                />
              </motion.article>
            ) : (
              <motion.div
                key={`mobile-spread-${spreadIndex}`}
                data-book-surface="true"
                initial={
                  reducedMotion
                    ? { opacity: 1 }
                    : {
                        opacity: 0,
                        rotateY: flipDirection === 'next' ? 14 : -14,
                        x: flipDirection === 'next' ? 18 : -18,
                      }
                }
                animate={{ opacity: 1, rotateY: 0, x: 0 }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        rotateY: flipDirection === 'next' ? -14 : 14,
                        x: flipDirection === 'next' ? -18 : 18,
                      }
                }
                transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-lg border-2 border-book-navy/85 bg-book-navy p-1.5 shadow-xl"
              >
                {isTabletOrWide ? (
                  <div className="min-h-[540px] w-full">
                    <SpreadContent
                      spreadIndex={spreadIndex}
                      lang={lang}
                      onGoToSpread={goToPage}
                    />
                  </div>
                ) : (
                  <div className="flex flex-col divide-y-2 divide-book-rule overflow-hidden rounded-[4px] bg-book-paper">
                    <div>
                      <SpreadContent
                        spreadIndex={spreadIndex}
                        lang={lang}
                        onGoToSpread={goToPage}
                        singleSide="left"
                      />
                    </div>
                    <div>
                      <SpreadContent
                        spreadIndex={spreadIndex}
                        lang={lang}
                        onGoToSpread={goToPage}
                        singleSide="right"
                      />
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <p className="mt-3 text-center text-[11px] text-book-muted">
          {copy.hud.mobileSwipeHint}
        </p>
      </div>
    </main>
  );
}
