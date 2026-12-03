import { useState, type FormEvent } from 'react';
import emailjs from '@emailjs/browser';
import { BOOK_DATA, type Lang } from '../../data/pages';
import {
  ArcadeCartridgePlate,
  LumioDiagramPlate,
  PosePikDiagramPlate,
  SketchbookIdeaPlate,
} from './EditorialIllustrations';
import { PageFrame } from './SpreadLayout';

export interface SpreadContentProps {
  spreadIndex: number; // 1..7
  lang: Lang;
  onGoToSpread: (index: number) => void;
  /** When rendering single-page mobile view, render only left or right page */
  singleSide?: 'left' | 'right';
}

const EMAILJS_PUBLIC_KEY =
  import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'GsD57EKnoebwgXhiD';
const EMAILJS_SERVICE_ID =
  import.meta.env.VITE_EMAILJS_SERVICE_ID || 'service_d4bywpv';
const EMAILJS_TEMPLATE_ID =
  import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'template_uz3ip24';

function ExternalLinkMark() {
  return (
    <svg
      className="h-3.5 w-3.5 shrink-0"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 11L11 5M11 5H6.5M11 5V9.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ContactFormBlock({
  lang,
  onGoToSpread,
}: {
  lang: Lang;
  onGoToSpread: (index: number) => void;
}) {
  const s7 = BOOK_DATA[lang].spread7;
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [category, setCategory] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [validationMsg, setValidationMsg] = useState('');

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

  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <div>
        <div className="mb-1.5 h-[3px] w-8 bg-book-accent" />
        <h2 className="font-serif text-lg font-bold tracking-tight text-book-ink lg:text-xl">
          {s7.formTitle}
        </h2>
      </div>

      {status === 'success' ? (
        <div
          role="status"
          aria-live="polite"
          className="my-auto rounded-md border border-book-navy/20 bg-white/80 p-5 text-left"
        >
          <p className="font-serif text-base font-bold text-book-ink">{s7.successTitle}</p>
          <p className="mt-2 text-xs leading-relaxed text-book-muted lg:text-[13px]">
            {s7.successBody}
          </p>
          <button
            type="button"
            onClick={() => setStatus('idle')}
            className="mt-4 inline-flex min-h-[44px] items-center rounded border border-book-ink/25 px-4 text-xs font-semibold text-book-ink transition-colors hover:bg-book-ink hover:text-book-paper"
          >
            {s7.sendAnother}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col gap-2.5">
          <div>
            <label
              htmlFor="iahtti-name"
              className="mb-1 block text-[11px] font-semibold text-book-ink"
            >
              {s7.fields.nameLabel}
            </label>
            <input
              id="iahtti-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={s7.fields.namePlaceholder}
              className="w-full rounded border border-book-rule bg-white/85 px-3 py-2 text-xs text-book-ink placeholder:text-book-muted/80 focus:border-book-accent-ink focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="iahtti-contact"
              className="mb-1 block text-[11px] font-semibold text-book-ink"
            >
              {s7.fields.contactLabel}
            </label>
            <input
              id="iahtti-contact"
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder={s7.fields.contactPlaceholder}
              className="w-full rounded border border-book-rule bg-white/85 px-3 py-2 text-xs text-book-ink placeholder:text-book-muted/80 focus:border-book-accent-ink focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="iahtti-category"
              className="mb-1 block text-[11px] font-semibold text-book-ink"
            >
              {s7.fields.categoryLabel}
            </label>
            <select
              id="iahtti-category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded border border-book-rule bg-white/85 px-3 py-2 text-xs text-book-ink focus:border-book-accent-ink focus:outline-none"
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

          <div className="flex flex-1 flex-col">
            <label
              htmlFor="iahtti-message"
              className="mb-1 block text-[11px] font-semibold text-book-ink"
            >
              {s7.fields.messageLabel}
            </label>
            <textarea
              id="iahtti-message"
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={s7.fields.messagePlaceholder}
              className="min-h-[68px] w-full flex-1 resize-none rounded border border-book-rule bg-white/85 px-3 py-2 text-xs leading-relaxed text-book-ink placeholder:text-book-muted/80 focus:border-book-accent-ink focus:outline-none"
            />
          </div>

          {validationMsg && (
            <p
              role="alert"
              className="rounded border border-book-accent-ink/40 bg-[#B83B28]/10 px-2.5 py-1.5 text-[11px] font-medium text-book-accent-ink"
            >
              {validationMsg}
            </p>
          )}

          {status === 'error' && (
            <div
              role="alert"
              className="rounded border border-book-accent-ink/40 bg-[#B83B28]/10 p-2.5 text-[11px] text-book-ink"
            >
              <p>{s7.fallbackNotice}</p>
              <a
                href={buildMailtoHref()}
                className="mt-1.5 inline-flex items-center gap-1 font-semibold text-book-accent-ink underline underline-offset-2"
              >
                {s7.openMailClient}
                <ExternalLinkMark />
              </a>
            </div>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={status === 'submitting'}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded bg-book-accent-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-book-accent-hover active:translate-y-px disabled:opacity-60"
            >
              {status === 'submitting' ? s7.submittingLabel : s7.submitCta}
            </button>
            <button
              type="button"
              onClick={() => onGoToSpread(0)}
              className="inline-flex min-h-[44px] items-center justify-center rounded border border-book-ink/25 bg-transparent px-3.5 text-xs font-medium text-book-ink transition-colors hover:bg-book-navy hover:text-book-paper"
            >
              {s7.closeBookCta}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function FaqAccordionBlock({ lang }: { lang: Lang }) {
  const s6 = BOOK_DATA[lang].spread6;
  const [openId, setOpenId] = useState<string | null>(s6.faqs[0]?.id ?? null);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3">
        <div className="mb-1.5 h-[3px] w-8 bg-book-accent" />
        <h2 className="font-serif text-lg font-bold tracking-tight text-book-ink lg:text-xl">
          {s6.faqTitle}
        </h2>
      </div>

      <div className="divide-y divide-book-rule border-y border-book-rule">
        {s6.faqs.map((faq) => {
          const isOpen = openId === faq.id;
          const panelId = `panel-${faq.id}`;
          return (
            <div key={faq.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 py-2.5 text-left text-xs font-semibold text-book-ink transition-colors hover:text-book-accent-ink lg:text-[13px]"
              >
                <span>{faq.question}</span>
                <span
                  aria-hidden="true"
                  className={`shrink-0 font-display text-sm text-book-accent-ink transition-transform duration-200 ${
                    isOpen ? 'rotate-45' : ''
                  }`}
                >
                  +
                </span>
              </button>
              {isOpen && (
                <div
                  id={panelId}
                  className="pb-3 pr-4 text-[11.5px] leading-relaxed text-book-muted lg:text-xs"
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

export function SpreadContent({
  spreadIndex,
  lang,
  onGoToSpread,
  singleSide,
}: SpreadContentProps) {
  const data = BOOK_DATA[lang];
  const leftNum = String(spreadIndex * 2 - 1).padStart(2, '0');
  const rightNum = String(spreadIndex * 2).padStart(2, '0');

  let leftPage: React.ReactNode = null;
  let rightPage: React.ReactNode = null;

  if (spreadIndex === 1) {
    const s = data.spread1;
    leftPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={leftNum}
        side="left"
        compact={Boolean(singleSide)}
      >
        <div className="flex h-full flex-col justify-between gap-4">
          <div>
            <div className="mb-3 h-[3px] w-9 bg-book-accent" />
            <h1 className="whitespace-pre-line font-serif text-xl font-bold leading-snug tracking-tight text-book-ink lg:text-[23px]">
              {s.title}
            </h1>
            <p className="mt-4 text-xs leading-[1.8] text-book-muted lg:text-[13px]">
              {s.description}
            </p>
          </div>
          <div className="pt-2">
            <SketchbookIdeaPlate />
          </div>
        </div>
      </PageFrame>
    );

    rightPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={rightNum}
        side="right"
        compact={Boolean(singleSide)}
      >
        <div className="flex h-full flex-col justify-center">
          <h2 className="mb-4 font-serif text-lg font-bold text-book-ink lg:text-xl">
            {s.rightTitle}
          </h2>
          <ol className="divide-y divide-book-rule border-y border-book-rule">
            {s.painPoints.map((item) => (
              <li key={item.number} className="flex gap-3.5 py-3.5">
                <span className="font-display text-lg font-bold leading-none text-book-accent">
                  {item.number}
                </span>
                <div>
                  <h3 className="text-[13px] font-bold text-book-ink lg:text-sm">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-book-muted">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </PageFrame>
    );
  } else if (spreadIndex === 2) {
    const s = data.spread2;
    leftPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={leftNum}
        side="left"
        compact={Boolean(singleSide)}
      >
        <div className="flex h-full flex-col justify-between gap-3">
          <div>
            <div className="mb-2 h-[3px] w-9 bg-book-accent" />
            <h1 className="font-serif text-xl font-bold text-book-ink lg:text-2xl">
              {s.title}
            </h1>
            <p className="mt-1.5 text-xs text-book-muted">{s.subtitle}</p>
          </div>

          <div className="flex flex-col gap-3">
            {s.servicesLeft.map((svc, idx) => (
              <article
                key={svc.id}
                className={
                  idx === 0
                    ? 'rounded-md border border-book-navy/15 bg-book-navy p-4 text-book-paper'
                    : 'rounded-md border border-book-rule bg-white/75 p-4'
                }
              >
                <h2
                  className={`font-serif text-sm font-bold lg:text-[15px] ${
                    idx === 0 ? 'text-book-paper' : 'text-book-ink'
                  }`}
                >
                  {svc.title}
                </h2>
                <p
                  className={`mt-1.5 text-xs leading-relaxed ${
                    idx === 0 ? 'text-book-paper/85' : 'text-book-muted'
                  }`}
                >
                  {svc.description}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {svc.tags.map((tag) => (
                    <span
                      key={tag}
                      className={`rounded-sm px-2 py-0.5 text-[10.5px] font-medium ${
                        idx === 0
                          ? 'bg-white/10 text-book-gold'
                          : 'bg-studio-bg text-book-ink'
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </PageFrame>
    );

    rightPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={rightNum}
        side="right"
        compact={Boolean(singleSide)}
      >
        <div className="flex h-full flex-col justify-center gap-4">
          {s.servicesRight.map((svc) => (
            <article
              key={svc.id}
              className={
                svc.comingSoon
                  ? 'rounded-md border border-dashed border-book-ink/30 bg-[#F4EFE6]/70 p-4'
                  : 'rounded-md border border-book-rule bg-white/80 p-4'
              }
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-serif text-sm font-bold text-book-ink lg:text-[15px]">
                  {svc.title}
                </h2>
                {svc.badge && (
                  <span className="shrink-0 rounded-sm border border-book-accent-ink/40 bg-book-accent-ink/10 px-2 py-0.5 text-[10px] font-semibold text-book-accent-ink">
                    {svc.badge}
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-book-muted">
                {svc.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {svc.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-sm bg-studio-bg px-2 py-0.5 text-[10.5px] font-medium text-book-ink"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </PageFrame>
    );
  } else if (spreadIndex === 3) {
    const s = data.spread3;
    leftPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={leftNum}
        side="left"
        compact={Boolean(singleSide)}
      >
        <div className="flex h-full flex-col justify-between">
          <div>
            <div className="mb-3 h-[3px] w-9 bg-book-accent" />
            <h1 className="whitespace-pre-line font-serif text-xl font-bold leading-snug text-book-ink lg:text-2xl">
              {s.title}
            </h1>
          </div>

          <blockquote className="my-4 border-t border-b border-book-rule py-4 font-serif text-sm leading-relaxed text-book-ink lg:text-[15px]">
            {s.lead}
          </blockquote>

          <p className="text-xs leading-relaxed text-book-muted">{s.note}</p>
        </div>
      </PageFrame>
    );

    rightPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={rightNum}
        side="right"
        compact={Boolean(singleSide)}
      >
        <div className="flex h-full flex-col justify-center">
          <ol className="relative space-y-4 pl-6 before:absolute before:bottom-2 before:left-[9px] before:top-2 before:w-px before:bg-book-rule">
            {s.steps.map((step) => (
              <li key={step.step} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-6 top-1 flex h-[19px] w-[19px] items-center justify-center rounded-full border border-book-accent-ink bg-book-paper font-display text-[9px] font-bold text-book-accent-ink"
                >
                  {step.step}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-xs font-semibold text-book-accent-ink">
                    {step.step}
                  </span>
                  <h2 className="font-serif text-sm font-bold text-book-ink lg:text-[15px]">
                    {step.title}
                  </h2>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-book-muted">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </PageFrame>
    );
  } else if (spreadIndex === 4) {
    const s = data.spread4;
    const [lumio, posepik] = s.apps;

    leftPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={leftNum}
        side="left"
        compact={Boolean(singleSide)}
      >
        <div className="flex h-full flex-col justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-book-accent-ink">{lumio.badge}</p>
            <h1 className="mt-1 font-serif text-xl font-bold text-book-ink lg:text-2xl">
              {lumio.name}
            </h1>
            {lumio.quote && (
              <p className="mt-1.5 font-serif text-xs italic text-book-ink/85">
                &ldquo;{lumio.quote}&rdquo;
              </p>
            )}
          </div>

          <LumioDiagramPlate />

          <div className="space-y-2.5">
            <p className="text-xs leading-relaxed text-book-muted">{lumio.description}</p>
            <div className="flex flex-wrap gap-1.5">
              {lumio.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-sm border border-book-rule bg-white/75 px-2 py-0.5 text-[10.5px] font-medium text-book-ink"
                >
                  {tag}
                </span>
              ))}
            </div>
            <a
              href={lumio.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-book-navy px-4 text-xs font-semibold text-book-paper transition-colors hover:bg-book-accent-ink"
            >
              <span>{lumio.cta}</span>
              <ExternalLinkMark />
            </a>
          </div>
        </div>
      </PageFrame>
    );

    rightPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={rightNum}
        side="right"
        compact={Boolean(singleSide)}
      >
        <div className="flex h-full flex-col justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-book-accent-ink">{posepik.badge}</p>
            <h2 className="mt-1 font-serif text-xl font-bold text-book-ink lg:text-2xl">
              {posepik.name}
            </h2>
          </div>

          <PosePikDiagramPlate />

          <div className="space-y-2.5">
            <p className="text-xs leading-relaxed text-book-muted">{posepik.description}</p>
            <div className="flex flex-wrap gap-1.5">
              {posepik.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-sm border border-book-rule bg-white/75 px-2 py-0.5 text-[10.5px] font-medium text-book-ink"
                >
                  {tag}
                </span>
              ))}
            </div>
            <a
              href={posepik.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-book-navy px-4 text-xs font-semibold text-book-paper transition-colors hover:bg-book-accent-ink"
            >
              <span>{posepik.cta}</span>
              <ExternalLinkMark />
            </a>
          </div>
        </div>
      </PageFrame>
    );
  } else if (spreadIndex === 5) {
    const s = data.spread5;
    leftPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={leftNum}
        side="left"
        compact={Boolean(singleSide)}
      >
        <div className="flex h-full flex-col justify-between gap-4">
          <div>
            <div className="mb-3 h-[3px] w-9 bg-book-accent" />
            <h1 className="whitespace-pre-line font-serif text-xl font-bold leading-snug text-book-ink lg:text-2xl">
              {s.title}
            </h1>
            <p className="mt-3 text-xs leading-relaxed text-book-muted lg:text-[13px]">
              {s.description}
            </p>
          </div>
          <div className="space-y-3">
            <ArcadeCartridgePlate />
            <p className="text-[11px] text-book-muted">{s.note}</p>
          </div>
        </div>
      </PageFrame>
    );

    rightPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={rightNum}
        side="right"
        compact={Boolean(singleSide)}
      >
        <div className="flex h-full flex-col justify-center gap-4">
          {s.games.map((game, idx) => (
            <article
              key={game.id}
              className="rounded-md border border-book-rule bg-white/80 p-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-serif text-base font-bold text-book-ink">{game.name}</h2>
                <span className="font-display text-xs text-book-muted">
                  Edition 0{idx + 1}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-book-muted">{game.description}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {game.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-sm bg-studio-bg px-2 py-0.5 text-[10.5px] font-medium text-book-ink"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <a
                  href={game.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-book-accent-ink px-3.5 text-xs font-semibold text-white transition-colors hover:bg-book-accent-hover"
                >
                  <span>{game.cta}</span>
                  <ExternalLinkMark />
                </a>
              </div>
            </article>
          ))}
        </div>
      </PageFrame>
    );
  } else if (spreadIndex === 6) {
    const s = data.spread6;
    leftPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={leftNum}
        side="left"
        compact={Boolean(singleSide)}
      >
        <div className="flex h-full flex-col justify-between gap-3">
          <div>
            <div className="mb-2 h-[3px] w-9 bg-book-accent" />
            <h1 className="font-serif text-lg font-bold text-book-ink lg:text-xl">
              {s.pricingTitle}
            </h1>
            <div className="mt-3 border-y border-book-rule py-3">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-bold tracking-tight text-book-ink lg:text-[34px]">
                  {s.priceValue}
                </span>
                <span className="font-display text-sm font-semibold text-book-accent-ink">
                  {s.priceCurrency}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-book-muted">{s.priceCaption}</p>
            </div>
          </div>

          <ul className="space-y-2 text-xs leading-snug text-book-ink">
            {s.checklist.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-0.5 font-bold text-book-accent-ink"
                >
                  ✓
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => onGoToSpread(7)}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded bg-book-accent-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-book-accent-hover active:translate-y-px"
          >
            {s.pricingCta}
          </button>
        </div>
      </PageFrame>
    );

    rightPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={rightNum}
        side="right"
        compact={Boolean(singleSide)}
      >
        <FaqAccordionBlock lang={lang} />
      </PageFrame>
    );
  } else {
    const s = data.spread7;
    leftPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={leftNum}
        side="left"
        compact={Boolean(singleSide)}
      >
        <div className="flex h-full flex-col justify-between gap-3">
          <div>
            <div className="mb-2 h-[3px] w-9 bg-book-accent" />
            <h1 className="whitespace-pre-line font-serif text-lg font-bold leading-snug text-book-ink lg:text-xl">
              {s.title}
            </h1>
          </div>

          <dl className="divide-y divide-book-rule border-y border-book-rule text-xs">
            <div className="py-2.5">
              <dt className="text-[10.5px] font-semibold text-book-muted">
                {s.contactLabels.phone}
              </dt>
              <dd className="mt-0.5 font-semibold text-book-ink">
                <a
                  href="tel:010-9591-0630"
                  className="underline decoration-book-rule underline-offset-2 hover:text-book-accent-ink"
                >
                  {s.contactValues.phone}
                </a>
              </dd>
            </div>
            <div className="py-2.5">
              <dt className="text-[10.5px] font-semibold text-book-muted">
                {s.contactLabels.email}
              </dt>
              <dd className="mt-0.5 font-semibold text-book-ink">
                <a
                  href="mailto:contact@iahtti.com"
                  className="underline decoration-book-rule underline-offset-2 hover:text-book-accent-ink"
                >
                  {s.contactValues.email}
                </a>
              </dd>
            </div>
            <div className="py-2.5">
              <dt className="text-[10.5px] font-semibold text-book-muted">
                {s.contactLabels.hours}
              </dt>
              <dd className="mt-0.5 text-book-ink">{s.contactValues.hours}</dd>
            </div>
            <div className="py-2.5">
              <dt className="text-[10.5px] font-semibold text-book-muted">
                {s.contactLabels.address}
              </dt>
              <dd className="mt-0.5 leading-relaxed text-book-ink">
                {s.contactValues.address}
              </dd>
            </div>
          </dl>

          <div className="space-y-1 text-[10.5px] leading-relaxed text-book-muted">
            <p>{s.businessInfo}</p>
            <p>{s.copyright}</p>
          </div>
        </div>
      </PageFrame>
    );

    rightPage = (
      <PageFrame
        chapter={s.chapter}
        runningHead={s.runningHead}
        pageNumber={rightNum}
        side="right"
        compact={Boolean(singleSide)}
      >
        <ContactFormBlock lang={lang} onGoToSpread={onGoToSpread} />
      </PageFrame>
    );
  }

  if (singleSide === 'left') return <>{leftPage}</>;
  if (singleSide === 'right') return <>{rightPage}</>;

  return (
    <div className="grid h-full w-full grid-cols-2 overflow-hidden rounded-[2px] border border-book-rule/80 shadow-sm">
      <div className="min-w-0 h-full overflow-hidden border-r border-book-ink/10">
        {leftPage}
      </div>
      <div className="min-w-0 h-full overflow-hidden">{rightPage}</div>
    </div>
  );
}
