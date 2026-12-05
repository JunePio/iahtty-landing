import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { BOOK_DATA } from '../../data/pages';
import { getPropById } from '../../data/studioProps';
import { useBookStore } from '../../store/useBookStore';

interface PropCaptionCardProps {
  reducedMotion: boolean;
}

/**
 * Lightweight editorial caption card shown when the user clicks a 3D studio tabletop prop.
 * Includes a direct chapter-jump CTA when inspecting orbiting or off-page objects.
 */
export function PropCaptionCard({ reducedMotion }: PropCaptionCardProps) {
  const bookPresented = useBookStore((s) => s.bookPresented);
  const currentPage = useBookStore((s) => s.currentPage);
  const selectedPropId = useBookStore((s) => s.selectedPropId);
  const activeDrawer = useBookStore((s) => s.activeDrawer);
  const lang = useBookStore((s) => s.lang);
  const selectProp = useBookStore((s) => s.selectProp);
  const presentBook = useBookStore((s) => s.presentBook);
  const goToPage = useBookStore((s) => s.goToPage);

  const prop = activeDrawer === 'none' ? getPropById(selectedPropId) : null;
  const copy = BOOK_DATA[lang];
  const tocItem = prop
    ? copy.toc.find((item) => item.spreadIndex === prop.spreadIndex)
    : undefined;
  const showJumpCta = Boolean(prop && (!bookPresented || currentPage !== prop.spreadIndex));

  const handleJump = () => {
    if (!prop) return;
    if (prop.spreadIndex === 0) {
      presentBook();
    } else {
      goToPage(prop.spreadIndex);
    }
  };

  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-20 w-[min(92vw,390px)] -translate-x-1/2">
      <AnimatePresence mode="wait">
        {prop && (
          <motion.aside
            key={prop.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: reducedMotion ? 0 : 8, scale: reducedMotion ? 1 : 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reducedMotion ? 0 : 6, scale: reducedMotion ? 1 : 0.98 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="paper-surface pointer-events-auto rounded-lg border border-book-rule px-4 py-3.5 shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 font-display text-[11px] font-semibold uppercase tracking-wider text-book-accent-ink">
                  <Sparkles size={12} strokeWidth={1.7} aria-hidden="true" />
                  <span>{copy.hud.inspectObjectLabel}</span>
                </p>
                <h2 className="mt-0.5 font-serif text-sm font-bold text-book-ink">
                  {prop.label[lang]}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => selectProp(null)}
                aria-label={copy.hud.closeObjectCardAria}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-book-rule bg-white/80 text-book-ink transition-colors hover:bg-book-navy hover:text-book-paper"
              >
                <X size={14} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-book-muted">
              {prop.note[lang]}
            </p>
            {showJumpCta && (
              <button
                type="button"
                onClick={handleJump}
                className="mt-3 inline-flex min-h-[38px] w-full items-center justify-between gap-2 rounded bg-book-navy px-3.5 py-2 text-xs font-semibold text-book-paper transition-colors hover:bg-book-accent-ink"
              >
                <span className="truncate">
                  {prop.spreadIndex === 0
                    ? lang === 'ko'
                      ? '표지 들어올리기'
                      : 'Pick Up Book'
                    : lang === 'ko'
                      ? `${tocItem ? `${tocItem.label} · ${tocItem.title}` : `Ch.0${prop.spreadIndex}`} 펼치기`
                      : `Open ${tocItem ? `${tocItem.label} · ${tocItem.title}` : `Ch.0${prop.spreadIndex}`}`}
                </span>
                <ArrowRight size={14} strokeWidth={1.7} className="shrink-0" aria-hidden="true" />
              </button>
            )}
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
