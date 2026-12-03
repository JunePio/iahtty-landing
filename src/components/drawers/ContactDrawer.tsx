import { Mail, Phone } from 'lucide-react';
import { BOOK_DATA } from '../../data/pages';
import { useBookStore } from '../../store/useBookStore';
import { ContactForm } from '../shared/ContactForm';
import { EditorialDrawer } from './EditorialDrawer';

interface ContactDrawerProps {
  reducedMotion: boolean;
}

export function ContactDrawer({ reducedMotion }: ContactDrawerProps) {
  const open = useBookStore((s) => s.activeDrawer === 'contact');
  const lang = useBookStore((s) => s.lang);
  const presetCategory = useBookStore((s) => s.contactPresetCategory);
  const closeDrawer = useBookStore((s) => s.closeDrawer);

  const s7 = BOOK_DATA[lang].spread7;

  return (
    <EditorialDrawer
      open={open}
      eyebrow="Chapter 07 · Direct Studio Inquiry"
      title={s7.formTitle}
      closeAriaLabel={lang === 'ko' ? '문의 서랍 닫기' : 'Close inquiry drawer'}
      reducedMotion={reducedMotion}
      onClose={closeDrawer}
      footer={
        <div className="space-y-1 text-xs text-book-muted">
          <p className="font-semibold text-book-ink">{s7.businessInfo}</p>
          <p>{s7.contactValues.hours}</p>
        </div>
      }
    >
      <div className="mb-5 grid grid-cols-2 gap-2">
        <a
          href="tel:010-9591-0630"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded border border-book-rule bg-white/80 px-3 text-xs font-semibold text-book-ink transition-colors hover:border-book-navy hover:bg-book-navy hover:text-book-paper"
        >
          <Phone size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>{s7.contactValues.phone}</span>
        </a>
        <a
          href="mailto:contact@iahtti.com"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded border border-book-rule bg-white/80 px-3 text-xs font-semibold text-book-ink transition-colors hover:border-book-navy hover:bg-book-navy hover:text-book-paper"
        >
          <Mail size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>{s7.contactLabels.email}</span>
        </a>
      </div>

      <ContactForm lang={lang} presetCategory={presetCategory} showHeading={false} />
    </EditorialDrawer>
  );
}
