import { BOOK_DATA } from '../../data/pages';
import { useBookStore } from '../../store/useBookStore';
import { EditorialDrawer } from '../drawers/EditorialDrawer';

interface IndexDrawerProps {
  reducedMotion: boolean;
}

export function IndexDrawer({ reducedMotion }: IndexDrawerProps) {
  const open = useBookStore((s) => s.activeDrawer === 'index');
  const lang = useBookStore((s) => s.lang);
  const currentPage = useBookStore((s) => s.currentPage);
  const goToPage = useBookStore((s) => s.goToPage);
  const closeDrawer = useBookStore((s) => s.closeDrawer);

  const copy = BOOK_DATA[lang];

  return (
    <EditorialDrawer
      open={open}
      eyebrow="iAhtti Studio Monograph"
      title={copy.hud.indexTitle}
      closeAriaLabel={copy.hud.indexCloseAria}
      reducedMotion={reducedMotion}
      onClose={closeDrawer}
      footer={
        <div className="text-xs text-book-muted">
          <p className="font-semibold text-book-ink">아이아띠 (iAhtti)</p>
          <p className="mt-1">contact@iahtti.com · 010-9591-0630</p>
        </div>
      }
    >
      <nav aria-label={copy.hud.indexTitle}>
        <ol className="divide-y divide-book-rule">
          {copy.toc.map((item) => {
            const isCurrent = item.spreadIndex === currentPage;
            return (
              <li key={item.spreadIndex}>
                <button
                  type="button"
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => {
                    goToPage(item.spreadIndex);
                    closeDrawer();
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
    </EditorialDrawer>
  );
}
