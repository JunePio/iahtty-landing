import { BOOK_DATA } from '../../data/pages';
import { useBookStore } from '../../store/useBookStore';
import { FaqAccordion } from '../shared/FaqAccordion';
import { EditorialDrawer } from './EditorialDrawer';

interface FaqDrawerProps {
  reducedMotion: boolean;
}

export function FaqDrawer({ reducedMotion }: FaqDrawerProps) {
  const open = useBookStore((s) => s.activeDrawer === 'faq');
  const lang = useBookStore((s) => s.lang);
  const closeDrawer = useBookStore((s) => s.closeDrawer);
  const openDrawer = useBookStore((s) => s.openDrawer);

  const s6 = BOOK_DATA[lang].spread6;

  return (
    <EditorialDrawer
      open={open}
      eyebrow="Chapter 06 · Pricing & FAQ"
      title={s6.faqTitle}
      closeAriaLabel={lang === 'ko' ? '자주 묻는 질문 닫기' : 'Close FAQ drawer'}
      reducedMotion={reducedMotion}
      onClose={closeDrawer}
      footer={
        <div className="flex flex-col gap-2">
          <p className="text-xs text-book-muted">
            {lang === 'ko'
              ? '찾으시는 답변이 없다면 편하게 직접 문의해 주세요.'
              : 'Have a specific scope question? Send a direct inquiry.'}
          </p>
          <button
            type="button"
            onClick={() => openDrawer('contact')}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded bg-book-accent-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-book-accent-hover active:translate-y-px"
          >
            {s6.pricingCta}
          </button>
        </div>
      }
    >
      <FaqAccordion lang={lang} showHeading={false} />
    </EditorialDrawer>
  );
}
