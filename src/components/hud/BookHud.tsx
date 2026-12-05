import {
  ChevronLeft,
  ChevronRight,
  List,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BOOK_DATA, TOTAL_SPREADS } from '../../data/pages';
import { useBookStore } from '../../store/useBookStore';
import { ContextualActionBar } from './ContextualActionBar';

interface BookHudProps {
  isDesktop3D: boolean;
  reducedMotion: boolean;
  onToggleSound: () => void;
}

export function BookHud({
  isDesktop3D,
  reducedMotion,
  onToggleSound,
}: BookHudProps) {
  const lang = useBookStore((s) => s.lang);
  const bookPresented = useBookStore((s) => s.bookPresented);
  const currentPage = useBookStore((s) => s.currentPage);
  const soundEnabled = useBookStore((s) => s.soundEnabled);
  const zoomed = useBookStore((s) => s.zoomed);
  const closeBook = useBookStore((s) => s.closeBook);
  const prevPage = useBookStore((s) => s.prevPage);
  const nextPage = useBookStore((s) => s.nextPage);
  const toggleLang = useBookStore((s) => s.toggleLang);
  const toggleZoom = useBookStore((s) => s.toggleZoom);
  const openDrawer = useBookStore((s) => s.openDrawer);

  const copy = BOOK_DATA[lang];
  const canPrev = currentPage > 0;
  const canNext = currentPage < TOTAL_SPREADS;

  const indicator =
    currentPage === 0
      ? copy.hud.coverIndicator
      : `${String(currentPage).padStart(2, '0')} / ${String(TOTAL_SPREADS).padStart(2, '0')}`;

  return (
    <>
      {/* Top Minimal Editorial HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-2.5 sm:px-6 sm:py-3">
        {/* Top Left Brand Wordmark */}
        <button
          type="button"
          onClick={closeBook}
          aria-label={
            currentPage === 0 && bookPresented
              ? lang === 'ko'
                ? '책 다시 눕히기'
                : 'Lay book back down'
              : copy.hud.returnToCoverAria
          }
          className="pointer-events-auto inline-flex min-h-[44px] items-baseline gap-2 rounded px-2.5 py-1.5 text-left text-book-ink transition-colors hover:bg-book-ink/5"
        >
          <span className="font-serif text-sm font-bold tracking-tight sm:text-base">
            아이아띠
          </span>
          <span className="font-display text-xs font-medium text-book-muted sm:text-sm">
            iAhtti
          </span>
        </button>

        {/* Top Right Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          {isDesktop3D && currentPage > 0 && (
            <button
              type="button"
              onClick={toggleZoom}
              aria-pressed={zoomed}
              aria-label={
                lang === 'ko'
                  ? zoomed
                    ? '책 기본 크기로 축소'
                    : '책 크게 확대해서 읽기'
                  : zoomed
                    ? 'Reset book zoom'
                    : 'Zoom in to read closer'
              }
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded border px-3 text-xs font-semibold transition-colors ${
                zoomed
                  ? 'border-book-navy bg-book-navy text-book-paper'
                  : 'border-book-ink/20 bg-book-paper/95 text-book-ink hover:border-book-navy'
              }`}
            >
              {zoomed ? (
                <ZoomOut size={15} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <ZoomIn size={15} strokeWidth={1.5} aria-hidden="true" />
              )}
              <span>{lang === 'ko' ? (zoomed ? '기본 크기' : '확대') : zoomed ? 'Reset' : 'Zoom'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={copy.hud.soundToggleAria}
            title={soundEnabled ? copy.hud.soundOn : copy.hud.soundOff}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded border px-2.5 text-xs font-medium transition-colors ${
              soundEnabled
                ? 'border-book-navy bg-book-navy text-book-paper'
                : 'border-book-ink/20 bg-book-paper/95 text-book-ink hover:border-book-navy'
            }`}
          >
            {soundEnabled ? (
              <Volume2 size={16} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <VolumeX size={16} strokeWidth={1.5} aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {soundEnabled ? 'SFX ON' : 'SFX OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleLang}
            aria-label={lang === 'ko' ? 'Switch language to English' : '한국어로 언어 전환'}
            className="inline-flex min-h-[44px] items-center rounded border border-book-ink/20 bg-book-paper/95 px-3 text-xs font-semibold text-book-ink transition-colors hover:border-book-navy"
          >
            <span className={lang === 'ko' ? 'text-book-accent-ink' : 'text-book-muted'}>
              KR
            </span>
            <span className="mx-1 text-book-rule">/</span>
            <span className={lang === 'en' ? 'text-book-accent-ink' : 'text-book-muted'}>
              EN
            </span>
          </button>

          <button
            type="button"
            onClick={() => openDrawer('index')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded border border-book-ink/20 bg-book-paper/95 px-3.5 text-xs font-semibold text-book-ink transition-colors hover:border-book-navy hover:bg-book-navy hover:text-book-paper"
          >
            <List size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>{copy.hud.indexLabel}</span>
          </button>
        </div>
      </header>

      {/* Bottom Unified Single-Row Dock (Desktop 3D) / Full Pagination Bar (Mobile) */}
      <nav
        aria-label={lang === 'ko' ? '책 페이지 이동' : 'Book page navigation'}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1rem,env(safe-area-inset-right))]"
      >
        {isDesktop3D ? (
          <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2.5">
            <div aria-hidden="true" />

            <div className="pointer-events-auto flex items-center gap-0.5 rounded border border-book-ink/15 bg-book-paper/95 px-1 py-0.5 shadow-sm">
              <button
                type="button"
                onClick={prevPage}
                disabled={!canPrev}
                aria-label={copy.hud.prevPage}
                title={copy.hud.prevPage}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded text-book-ink transition-colors hover:bg-book-ink/5 disabled:opacity-35"
              >
                <ChevronLeft size={17} strokeWidth={1.6} aria-hidden="true" />
              </button>

              <span
                aria-live="polite"
                className="w-[72px] shrink-0 whitespace-nowrap text-center font-display text-xs font-semibold tracking-wider tabular-nums text-book-ink"
              >
                {indicator}
              </span>

              <button
                type="button"
                onClick={nextPage}
                disabled={!canNext}
                aria-label={
                  !bookPresented
                    ? lang === 'ko'
                      ? '책 들어올리기'
                      : 'Pick up book'
                    : copy.hud.nextPage
                }
                title={
                  !bookPresented
                    ? lang === 'ko'
                      ? '책 들어올리기'
                      : 'Pick up book'
                    : copy.hud.nextPage
                }
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded text-book-ink transition-colors hover:bg-book-ink/5 disabled:opacity-35"
              >
                <ChevronRight size={17} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>

            <div className="flex min-h-[50px] min-w-0 items-center justify-start">
              <ContextualActionBar reducedMotion={reducedMotion} />
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <div className="pointer-events-auto flex items-center gap-1 rounded border border-book-ink/15 bg-book-paper/95 px-1.5 py-1 shadow-sm sm:gap-1.5 sm:px-2">
              <button
                type="button"
                onClick={prevPage}
                disabled={!canPrev}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap rounded px-2.5 text-xs font-semibold text-book-ink transition-colors hover:bg-book-ink/5 disabled:opacity-40 sm:gap-1.5 sm:px-3.5"
              >
                <ChevronLeft size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>{copy.hud.prevPage}</span>
              </button>

              <span
                aria-live="polite"
                className="w-[68px] shrink-0 whitespace-nowrap text-center font-display text-xs font-semibold tracking-wider tabular-nums text-book-ink sm:w-[76px]"
              >
                {indicator}
              </span>

              <button
                type="button"
                onClick={nextPage}
                disabled={!canNext}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap rounded px-2.5 text-xs font-semibold text-book-ink transition-colors hover:bg-book-ink/5 disabled:opacity-40 sm:gap-1.5 sm:px-3.5"
              >
                <span>{copy.hud.nextPage}</span>
                <ChevronRight size={15} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
