import { AnimatePresence, motion } from 'framer-motion';
import { BOOK_DATA, TOTAL_SPREADS, type Lang } from '../../data/pages';
import { getPropsForSpread, type StudioPropSpec } from '../../data/studioProps';

interface BookHudProps {
  lang: Lang;
  spreadIndex: number;
  isDesktop3D: boolean;
  soundEnabled: boolean;
  canPrev: boolean;
  canNext: boolean;
  selectedProp: StudioPropSpec | null;
  reducedMotion: boolean;
  onReturnCover: () => void;
  onOpenBook: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenIndex: () => void;
  onToggleLang: () => void;
  onToggleSound: () => void;
  onInspectCurrentProp: (prop: StudioPropSpec) => void;
  onClosePropCard: () => void;
}

export function BookHud({
  lang,
  spreadIndex,
  isDesktop3D,
  soundEnabled,
  canPrev,
  canNext,
  selectedProp,
  reducedMotion,
  onReturnCover,
  onOpenBook,
  onPrev,
  onNext,
  onOpenIndex,
  onToggleLang,
  onToggleSound,
  onInspectCurrentProp,
  onClosePropCard,
}: BookHudProps) {
  const copy = BOOK_DATA[lang];
  const spreadProps = getPropsForSpread(spreadIndex);
  const indicator =
    spreadIndex === 0
      ? copy.hud.coverIndicator
      : `${String(spreadIndex).padStart(2, '0')} / ${String(TOTAL_SPREADS).padStart(2, '0')}`;

  return (
    <>
      {/* Top Minimal Editorial HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
        {/* Top Left Brand Wordmark */}
        <button
          type="button"
          onClick={onReturnCover}
          aria-label={copy.hud.returnToCoverAria}
          className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded px-2.5 py-1.5 text-left text-book-ink transition-colors hover:bg-book-ink/5"
        >
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full bg-book-accent"
          />
          <span className="font-serif text-sm font-bold tracking-tight sm:text-base">
            아이아띠
          </span>
          <span className="font-display text-xs font-medium text-book-muted sm:text-sm">
            iAhtti
          </span>
        </button>

        {/* Top Right Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          {isDesktop3D && spreadProps.length > 0 && (
            <button
              type="button"
              onClick={() => onInspectCurrentProp(spreadProps[0])}
              className="hidden min-h-[44px] items-center gap-1.5 rounded border border-book-ink/20 bg-book-paper/90 px-3 text-xs font-medium text-book-ink transition-colors hover:border-book-navy hover:bg-book-navy hover:text-book-paper lg:inline-flex"
            >
              <span>{copy.hud.inspectObjectLabel}</span>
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
                : 'border-book-ink/20 bg-book-paper/90 text-book-ink hover:border-book-navy'
            }`}
          >
            {soundEnabled ? (
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M3.5 8H6.8L11 4.5V15.5L6.8 12H3.5V8Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M14 7.5C15.1 8.6 15.1 11.4 14 12.5M16.2 5.5C18.2 7.8 18.2 12.2 16.2 14.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M3.5 8H6.8L11 4.5V15.5L6.8 12H3.5V8Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M14 8L17.5 11.5M17.5 8L14 11.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            )}
            <span className="hidden sm:inline">
              {soundEnabled ? 'SFX ON' : 'SFX OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            aria-label={lang === 'ko' ? 'Switch language to English' : '한국어로 언어 전환'}
            className="inline-flex min-h-[44px] items-center rounded border border-book-ink/20 bg-book-paper/90 px-3 text-xs font-semibold text-book-ink transition-colors hover:border-book-navy"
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
            onClick={onOpenIndex}
            className="inline-flex min-h-[44px] items-center gap-2 rounded border border-book-ink/20 bg-book-paper/90 px-3.5 text-xs font-semibold text-book-ink transition-colors hover:border-book-navy hover:bg-book-navy hover:text-book-paper"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M2 4H14M2 8H14M2 12H10"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span>{copy.hud.indexLabel}</span>
          </button>
        </div>
      </header>

      {/* Studio 3D Prop Note Card (Bottom Right, non-obstructive) */}
      <AnimatePresence>
        {selectedProp && isDesktop3D && (
          <motion.aside
            role="region"
            aria-label={selectedProp.label[lang]}
            initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reducedMotion ? 0 : 8 }}
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
            className="paper-surface fixed bottom-20 right-6 z-40 w-72 rounded-md border border-book-rule p-4 shadow-lg"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-[10.5px] italic text-book-accent-ink">
                  Studio Object
                </p>
                <h3 className="mt-0.5 font-serif text-sm font-bold text-book-ink">
                  {selectedProp.label[lang]}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClosePropCard}
                aria-label={copy.hud.closeObjectCardAria}
                className="inline-flex h-8 w-8 items-center justify-center rounded text-book-muted transition-colors hover:bg-book-ink/10 hover:text-book-ink"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M4 4L12 12M12 4L4 12"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-book-muted">
              {selectedProp.note[lang]}
            </p>
            {spreadProps.length > 1 && (
              <div className="mt-3 flex gap-1.5 border-t border-book-rule pt-2.5">
                {spreadProps.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onInspectCurrentProp(p)}
                    className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                      p.id === selectedProp.id
                        ? 'bg-book-navy text-book-paper'
                        : 'bg-studio-bg text-book-ink hover:bg-book-ink/10'
                    }`}
                  >
                    {p.label[lang]}
                  </button>
                ))}
              </div>
            )}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Bottom Center Navigation HUD */}
      <nav
        aria-label="Book page navigation"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 px-4 pb-4 sm:pb-5"
      >
        {spreadIndex === 0 && isDesktop3D && (
          <div className="pointer-events-auto flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenBook}
              className="inline-flex min-h-[46px] items-center justify-center rounded bg-book-accent-ink px-7 text-sm font-semibold text-white shadow-md transition-colors hover:bg-book-accent-hover active:translate-y-px"
            >
              {copy.hud.openBook}
            </button>
            <p className="text-[11px] text-book-muted">{copy.hud.keyboardHint}</p>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2 rounded-md border border-book-ink/15 bg-book-paper/95 px-2 py-1 shadow-sm">
          <button
            type="button"
            onClick={onPrev}
            disabled={!canPrev}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded px-3.5 text-xs font-semibold text-book-ink transition-colors hover:bg-book-ink/5 disabled:opacity-40"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M10 3.5L5.5 8L10 12.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>{copy.hud.prevPage}</span>
          </button>

          <span
            aria-live="polite"
            className="min-w-[74px] text-center font-display text-xs font-semibold tracking-wider text-book-ink"
          >
            {indicator}
          </span>

          <button
            type="button"
            onClick={onNext}
            disabled={!canNext}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded px-3.5 text-xs font-semibold text-book-ink transition-colors hover:bg-book-ink/5 disabled:opacity-40"
          >
            <span>{copy.hud.nextPage}</span>
            <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M6 3.5L10.5 8L6 12.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </nav>
    </>
  );
}
