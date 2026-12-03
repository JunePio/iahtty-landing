import { useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BOOK_DATA, type Lang } from '../../data/pages';
import { getPropsForSpread } from '../../data/studioProps';
import { SpreadContent } from '../spreads/SpreadContent';

interface MobileBookViewProps {
  spreadIndex: number;
  flipDirection: 'next' | 'prev';
  lang: Lang;
  tier: 'mobile' | 'tablet' | 'desktop';
  isWebGLFallback: boolean;
  reducedMotion: boolean;
  onOpenBook: () => void;
  onGoToSpread: (index: number) => void;
  onNext: () => void;
  onPrev: () => void;
}

export function MobileBookView({
  spreadIndex,
  flipDirection,
  lang,
  tier,
  isWebGLFallback,
  reducedMotion,
  onOpenBook,
  onGoToSpread,
  onNext,
  onPrev,
}: MobileBookViewProps) {
  const copy = BOOK_DATA[lang];
  const touchStartX = useRef<number | null>(null);
  const spreadProps = getPropsForSpread(spreadIndex);

  const isTabletOrWide = tier !== 'mobile';

  return (
    <main
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 pb-24 pt-20 sm:px-6"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const dx = endX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(dx) > 54) {
          if (dx < 0) onNext();
          else onPrev();
        }
      }}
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
              ? 'max-w-[760px]'
              : 'max-w-[440px]'
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {spreadIndex === 0 ? (
            <motion.article
              key="mobile-cover"
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, rotateY: flipDirection === 'next' ? 16 : -16, scale: 0.97 }
              }
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, rotateY: -22, scale: 0.97 }
              }
              transition={{ duration: reducedMotion ? 0 : 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="hardcover-cloth relative mx-auto flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-r-xl rounded-l-[4px] border-l-[10px] border-[#111726] p-7 text-center shadow-2xl sm:p-9"
            >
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
                  <circle cx="36" cy="36" r="28" stroke="#F2D29B" strokeOpacity="0.65" strokeWidth="1.5" />
                  <path d="M23 45L36 20L49 45H23Z" stroke="#F2D29B" strokeOpacity="0.85" strokeWidth="1.5" />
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
                  onClick={onOpenBook}
                  className="inline-flex min-h-[46px] w-full max-w-[220px] items-center justify-center rounded bg-book-accent-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-book-accent-hover active:translate-y-px"
                >
                  {copy.cover.cta}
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
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, rotateY: flipDirection === 'next' ? 14 : -14, x: flipDirection === 'next' ? 18 : -18 }
              }
              animate={{ opacity: 1, rotateY: 0, x: 0 }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, rotateY: flipDirection === 'next' ? -14 : 14, x: flipDirection === 'next' ? -18 : 18 }
              }
              transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden rounded-lg border-2 border-book-navy/85 bg-book-navy p-1.5 shadow-xl"
            >
              {isTabletOrWide ? (
                <div className="h-[580px] w-full">
                  <SpreadContent
                    spreadIndex={spreadIndex}
                    lang={lang}
                    onGoToSpread={onGoToSpread}
                  />
                </div>
              ) : (
                <div className="flex flex-col divide-y-2 divide-book-rule overflow-hidden rounded-[4px] bg-book-paper">
                  <div>
                    <SpreadContent
                      spreadIndex={spreadIndex}
                      lang={lang}
                      onGoToSpread={onGoToSpread}
                      singleSide="left"
                    />
                  </div>
                  <div>
                    <SpreadContent
                      spreadIndex={spreadIndex}
                      lang={lang}
                      onGoToSpread={onGoToSpread}
                      singleSide="right"
                    />
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact studio object colophon note for mobile/tablet without loading heavy 3D .glb */}
        {spreadProps.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-center text-[11px] text-book-muted">
            {spreadProps.map((prop) => (
              <span
                key={prop.id}
                className="rounded border border-book-rule bg-book-paper/80 px-2.5 py-1"
              >
                <strong className="font-semibold text-book-ink">{prop.label[lang]}</strong>
                {' · '}
                {prop.note[lang]}
              </span>
            ))}
          </div>
        )}

        <p className="mt-2.5 text-center text-[11px] text-book-muted">
          {copy.hud.mobileSwipeHint}
        </p>
      </div>
    </main>
  );
}
