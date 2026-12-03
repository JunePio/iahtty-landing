import { useState } from 'react';
import { Plus } from 'lucide-react';
import { BOOK_DATA, type Lang } from '../../data/pages';

interface FaqAccordionProps {
  lang: Lang;
  showHeading?: boolean;
}

export function FaqAccordion({ lang, showHeading = true }: FaqAccordionProps) {
  const s6 = BOOK_DATA[lang].spread6;
  const [openId, setOpenId] = useState<string | null>(s6.faqs[0]?.id ?? null);

  return (
    <div className="flex flex-col">
      {showHeading && (
        <div className="mb-3">
          <div className="mb-1.5 h-[3px] w-8 bg-book-accent" />
          <h2 className="font-serif text-lg font-bold tracking-tight text-book-ink lg:text-xl">
            {s6.faqTitle}
          </h2>
        </div>
      )}

      <div className="divide-y divide-book-rule border-y border-book-rule">
        {s6.faqs.map((faq) => {
          const isOpen = openId === faq.id;
          const panelId = `faq-panel-${faq.id}`;
          return (
            <div key={faq.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="flex min-h-[46px] w-full items-center justify-between gap-3 py-3 text-left text-xs font-semibold text-book-ink transition-colors hover:text-book-accent-ink sm:text-[13px]"
              >
                <span>{faq.question}</span>
                <Plus
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className={`shrink-0 text-book-accent-ink transition-transform duration-200 ${
                    isOpen ? 'rotate-45' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div
                  id={panelId}
                  className="pb-3.5 pr-4 text-xs leading-relaxed text-book-muted sm:text-[13px]"
                >
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
