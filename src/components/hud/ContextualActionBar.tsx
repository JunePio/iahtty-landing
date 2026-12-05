import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  ExternalLink,
  HelpCircle,
  Mail,
  RotateCcw,
} from 'lucide-react';
import { BOOK_DATA } from '../../data/pages';
import { useBookStore } from '../../store/useBookStore';

interface ContextualActionBarProps {
  reducedMotion: boolean;
}

/**
 * Floating contextual action pills rendered inline beside the compact pagination dock.
 * Fades in ONLY when the current 3D spread finishes flipping (isFlipping === false).
 */
export function ContextualActionBar({ reducedMotion }: ContextualActionBarProps) {
  const bookPresented = useBookStore((s) => s.bookPresented);
  const currentPage = useBookStore((s) => s.currentPage);
  const isFlipping = useBookStore((s) => s.isFlipping);
  const activeDrawer = useBookStore((s) => s.activeDrawer);
  const lang = useBookStore((s) => s.lang);
  const presentBook = useBookStore((s) => s.presentBook);
  const openBook = useBookStore((s) => s.openBook);
  const closeBook = useBookStore((s) => s.closeBook);
  const goToPage = useBookStore((s) => s.goToPage);
  const openDrawer = useBookStore((s) => s.openDrawer);

  const visible = !isFlipping && activeDrawer === 'none';
  const copy = BOOK_DATA[lang];

  const primaryPillClass =
    'pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full bg-book-accent-ink px-5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-book-accent-hover active:translate-y-px';
  const navyPillClass =
    'pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full bg-book-navy px-5 text-xs font-semibold text-book-paper shadow-sm transition-colors hover:bg-book-accent-ink active:translate-y-px';
  const secondaryPillClass =
    'pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full border border-book-ink/20 bg-book-paper/95 px-4 text-xs font-semibold text-book-ink shadow-sm transition-colors hover:border-book-navy hover:bg-book-navy hover:text-book-paper active:translate-y-px';

  return (
    <AnimatePresence mode="wait">
      {visible && (
        <motion.div
          key={`ctx-pills-${currentPage}-${bookPresented ? 'p' : 'r'}-${lang}`}
          role="region"
          aria-label={lang === 'ko' ? '현재 페이지 빠른 작업' : 'Current spread actions'}
          initial={{ opacity: 0, x: reducedMotion ? 0 : 8 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: reducedMotion ? 0 : 6 }}
          transition={{ duration: reducedMotion ? 0 : 0.2, ease: 'easeOut' }}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {currentPage === 0 && !bookPresented && (
            <button type="button" onClick={presentBook} className={primaryPillClass}>
              <BookOpen size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>{lang === 'ko' ? '책 들어올리기' : 'Pick Up Book'}</span>
            </button>
          )}

          {currentPage === 0 && bookPresented && (
            <button type="button" onClick={openBook} className={primaryPillClass}>
              <BookOpen size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>{copy.hud.openBook}</span>
            </button>
          )}

          {currentPage === 1 && (
            <>
              <button
                type="button"
                onClick={() => goToPage(2)}
                className={secondaryPillClass}
              >
                <span>{lang === 'ko' ? '제공 서비스 보기' : 'View Services'}</span>
              </button>
              <button
                type="button"
                onClick={() => openDrawer('contact')}
                className={primaryPillClass}
              >
                <Mail size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>{copy.spread6.pricingCta}</span>
              </button>
            </>
          )}

          {currentPage === 2 && (
            <button
              type="button"
              onClick={() => openDrawer('contact', 'app')}
              className={primaryPillClass}
            >
              <Mail size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>
                {lang === 'ko' ? '프로젝트 맞춤 견적 문의' : 'Request Project Quote'}
              </span>
            </button>
          )}

          {currentPage === 3 && (
            <button
              type="button"
              onClick={() => openDrawer('contact')}
              className={primaryPillClass}
            >
              <Mail size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>
                {lang === 'ko' ? '무료 초기 상담 시작하기' : 'Start Free Consultation'}
              </span>
            </button>
          )}

          {currentPage === 4 &&
            copy.spread4.apps.map((app) => (
              <a
                key={app.id}
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                className={navyPillClass}
              >
                <span>{app.cta}</span>
                <ExternalLink size={14} strokeWidth={1.5} aria-hidden="true" />
              </a>
            ))}

          {currentPage === 5 &&
            copy.spread5.games.map((game) => (
              <a
                key={game.id}
                href={game.url}
                target="_blank"
                rel="noopener noreferrer"
                className={primaryPillClass}
              >
                <span>{game.cta}</span>
                <ExternalLink size={14} strokeWidth={1.5} aria-hidden="true" />
              </a>
            ))}

          {currentPage === 6 && (
            <>
              <button
                type="button"
                onClick={() => openDrawer('faq')}
                className={secondaryPillClass}
              >
                <HelpCircle size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>
                  {lang === 'ko' ? 'FAQ 전체 답변 보기' : 'Read Full FAQ'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => openDrawer('contact')}
                className={primaryPillClass}
              >
                <Mail size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>{copy.spread6.pricingCta}</span>
              </button>
            </>
          )}

          {currentPage === 7 && (
            <>
              <button
                type="button"
                onClick={() => openDrawer('contact')}
                className={primaryPillClass}
              >
                <Mail size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>
                  {lang === 'ko' ? '간편 문의 작성하기' : 'Open Inquiry Form'}
                </span>
              </button>
              <button
                type="button"
                onClick={closeBook}
                className={secondaryPillClass}
              >
                <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>{copy.spread7.closeBookCta}</span>
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
