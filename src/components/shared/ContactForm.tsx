import { useEffect, useId, useState, type FormEvent } from 'react';
import emailjs from '@emailjs/browser';
import { ExternalLink } from 'lucide-react';
import { BOOK_DATA, type Lang } from '../../data/pages';

const EMAILJS_PUBLIC_KEY =
  import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'GsD57EKnoebwgXhiD';
const EMAILJS_SERVICE_ID =
  import.meta.env.VITE_EMAILJS_SERVICE_ID || 'service_d4bywpv';
const EMAILJS_TEMPLATE_ID =
  import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'template_uz3ip24';

interface ContactFormProps {
  lang: Lang;
  presetCategory?: string;
  showHeading?: boolean;
  onCloseBook?: () => void;
}

export function ContactForm({
  lang,
  presetCategory = '',
  showHeading = true,
  onCloseBook,
}: ContactFormProps) {
  const s7 = BOOK_DATA[lang].spread7;
  const idPrefix = useId();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [category, setCategory] = useState(presetCategory);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [validationMsg, setValidationMsg] = useState('');

  useEffect(() => {
    if (presetCategory) {
      setCategory(presetCategory);
    }
  }, [presetCategory]);

  const buildMailtoHref = () => {
    const selectedLabel =
      s7.fields.categories.find((c) => c.value === category)?.label || category || '-';
    const subject = encodeURIComponent(`[iAhtti 문의] ${name} (${selectedLabel})`);
    const body = encodeURIComponent(
      `이름/업체명: ${name}\n연락처/이메일: ${contact}\n관심 분야: ${selectedLabel}\n\n${message}`
    );
    return `mailto:contact@iahtti.com?subject=${subject}&body=${body}`;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim() || !category || !message.trim()) {
      setValidationMsg(s7.validationError);
      return;
    }

    setValidationMsg('');
    setStatus('submitting');

    try {
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          from_name: name.trim(),
          from_email: contact.trim(),
          service: category,
          message: message.trim(),
        },
        { publicKey: EMAILJS_PUBLIC_KEY }
      );
      setStatus('success');
      setName('');
      setContact('');
      setCategory('');
      setMessage('');
    } catch {
      setStatus('error');
    }
  };

  const inputClass =
    'w-full min-h-[44px] rounded border border-book-rule bg-white/90 px-3 py-2 text-xs text-book-ink placeholder:text-book-muted/85 focus:border-book-accent-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-book-accent-ink sm:text-[13px]';

  return (
    <div className="flex flex-col gap-3">
      {showHeading && (
        <div>
          <div className="mb-1.5 h-[3px] w-8 bg-book-accent" />
          <h2 className="font-serif text-lg font-bold tracking-tight text-book-ink lg:text-xl">
            {s7.formTitle}
          </h2>
        </div>
      )}

      {status === 'success' ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-md border border-book-navy/20 bg-white/85 p-5 text-left"
        >
          <p className="font-serif text-base font-bold text-book-ink">{s7.successTitle}</p>
          <p className="mt-2 text-xs leading-relaxed text-book-muted sm:text-[13px]">
            {s7.successBody}
          </p>
          <button
            type="button"
            onClick={() => setStatus('idle')}
            className="mt-4 inline-flex min-h-[44px] items-center rounded border border-book-ink/30 px-4 text-xs font-semibold text-book-ink transition-colors hover:bg-book-navy hover:text-book-paper"
          >
            {s7.sendAnother}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          <div>
            <label
              htmlFor={`${idPrefix}-name`}
              className="mb-1 block text-xs font-semibold text-book-ink"
            >
              {s7.fields.nameLabel}
            </label>
            <input
              id={`${idPrefix}-name`}
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={s7.fields.namePlaceholder}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-contact`}
              className="mb-1 block text-xs font-semibold text-book-ink"
            >
              {s7.fields.contactLabel}
            </label>
            <input
              id={`${idPrefix}-contact`}
              type="text"
              required
              autoComplete="email"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder={s7.fields.contactPlaceholder}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-category`}
              className="mb-1 block text-xs font-semibold text-book-ink"
            >
              {s7.fields.categoryLabel}
            </label>
            <select
              id={`${idPrefix}-category`}
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            >
              <option value="" disabled>
                {s7.fields.categoryPlaceholder}
              </option>
              {s7.fields.categories.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-message`}
              className="mb-1 block text-xs font-semibold text-book-ink"
            >
              {s7.fields.messageLabel}
            </label>
            <textarea
              id={`${idPrefix}-message`}
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={s7.fields.messagePlaceholder}
              className="min-h-[96px] w-full resize-y rounded border border-book-rule bg-white/90 px-3 py-2.5 text-xs leading-relaxed text-book-ink placeholder:text-book-muted/85 focus:border-book-accent-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-book-accent-ink sm:text-[13px]"
            />
          </div>

          {validationMsg && (
            <p
              role="alert"
              className="rounded border border-book-accent-ink/40 bg-[#B83B28]/10 px-3 py-2 text-xs font-medium text-book-accent-ink"
            >
              {validationMsg}
            </p>
          )}

          {status === 'error' && (
            <div
              role="alert"
              className="rounded border border-book-accent-ink/40 bg-[#B83B28]/10 p-3 text-xs text-book-ink"
            >
              <p>{s7.fallbackNotice}</p>
              <a
                href={buildMailtoHref()}
                className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-book-accent-ink underline underline-offset-2"
              >
                <span>{s7.openMailClient}</span>
                <ExternalLink size={14} strokeWidth={1.5} aria-hidden="true" />
              </a>
            </div>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={status === 'submitting'}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded bg-book-accent-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-book-accent-hover active:translate-y-px disabled:opacity-60 sm:text-[13px]"
            >
              {status === 'submitting' ? s7.submittingLabel : s7.submitCta}
            </button>
            {onCloseBook && (
              <button
                type="button"
                onClick={onCloseBook}
                className="inline-flex min-h-[46px] items-center justify-center rounded border border-book-ink/25 bg-transparent px-4 text-xs font-medium text-book-ink transition-colors hover:bg-book-navy hover:text-book-paper"
              >
                {s7.closeBookCta}
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
