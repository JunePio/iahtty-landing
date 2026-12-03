import type { ReactNode } from 'react';

interface PageFrameProps {
  chapter: string;
  runningHead: string;
  pageNumber: string;
  side: 'left' | 'right';
  children: ReactNode;
  compact?: boolean;
}

export function PageFrame({
  chapter,
  runningHead,
  pageNumber,
  side,
  children,
  compact = false,
}: PageFrameProps) {
  const gutterClass = side === 'left' ? 'gutter-left' : 'gutter-right';

  return (
    <section
      className={`paper-surface ${gutterClass} relative flex h-full w-full flex-col justify-between overflow-hidden ${
        compact ? 'px-5 py-5 sm:px-7 sm:py-6' : 'px-6 py-5 lg:px-8 lg:py-6'
      }`}
    >
      {/* Editorial Running Head */}
      <header className="flex shrink-0 items-center justify-between border-b border-book-rule pb-2 text-[11px] tracking-[0.06em] text-book-muted">
        <span className="font-display font-medium">{chapter}</span>
        <span className="font-display italic">{runningHead}</span>
      </header>

      {/* Scroll-safe page body */}
      <div className="book-scroll my-3 flex-1 overflow-y-auto pr-1">{children}</div>

      {/* Editorial Folio Number */}
      <footer
        className={`flex shrink-0 items-center border-t border-book-rule/70 pt-2 text-[11px] font-display text-book-muted ${
          side === 'left' ? 'justify-start' : 'justify-end'
        }`}
      >
        <span>{pageNumber}</span>
      </footer>
    </section>
  );
}
