import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BOOK_DATA, type Lang } from '../../data/pages';

interface IndexDrawerProps {
  open: boolean;
  lang: Lang;
  currentSpread: number;
  reducedMotion: boolean;
  onSelectSpread: (spreadIndex: number) => void;
  onClose: () => void;
}

export function IndexDrawer({
  open,
  lang,
  currentSpread,
  reducedMotion,
  onSelectSpread,
  onClose,
}: IndexDrawerProps) {
  const copy = BOOK_DATA[lang];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
            className="absolute inset-0 bg-book-navy/35"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={copy.hud.indexTitle}
            initial={{ x: reducedMotion ? 0 : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: reducedMotion ? 0 : '100%' }}
            transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="paper-surface relative z-10 flex h-full w-full max-w-sm flex-col border-l border-book-rule shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-book-rule px-6 py-4">
              <div>
                <p className="font-display text-xs italic text-book-muted">
                  iAhtti Studio Monograph
                </p>
                <h2 className="font-serif text-lg font-bold text-book-ink">
                  {copy.hud.indexTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={copy.hud.indexCloseAria}
                className="inline-flex h-11 w-11 items-center justify-center rounded border border-book-rule bg-white/75 text-book-ink transition-colors hover:bg-book-navy hover:text-book-paper"
              >
                <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <nav aria-label={copy.hud.indexTitle} className="book-scroll flex-1 overflow-y-auto px-4 py-4">
              <ol className="divide-y divide-book-rule">
                {copy.toc.map((item) => {
                  const isCurrent = item.spreadIndex === currentSpread;
                  return (
                    <li key={item.spreadIndex}>
                      <button
                        type="button"
                        aria-current={isCurrent ? 'page' : undefined}
                        onClick={() => {
                          onSelectSpread(item.spreadIndex);
                          onClose();
                        }}
                        className={`flex min-h-[48px] w-full items-center gap-3.5 rounded px-3 py-2.5 text-left transition-colors ${
                          isCurrent
                            ? 'bg-book-navy text-book-paper'
                            : 'text-book-ink hover:bg-book-ink/5'
                        }`}
                      >
                        <span
                          className={`w-12 shrink-0 font-display text-xs font-semibold ${
                            isCurrent ? 'text-book-gold' : 'text-book-accent-ink'
                          }`}
                        >
                          {item.label}
                        </span>
                        <span className="text-sm font-medium">{item.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            <div className="border-t border-book-rule px-6 py-4 text-xs text-book-muted">
              <p className="font-semibold text-book-ink">아이아띠 (iAhtti)</p>
              <p className="mt-1">contact@iahtti.com · 010-9591-0630</p>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
