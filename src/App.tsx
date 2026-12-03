import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BOOK_DATA, STUDIO_BACKGROUNDS, type Lang } from './data/pages';
import type { StudioPropSpec } from './data/studioProps';
import { useBookNavigation } from './hooks/useBookNavigation';
import { usePageSound } from './hooks/usePageSound';
import { useViewportMode } from './hooks/useViewportMode';
import { BookCanvas } from './components/book/BookCanvas';
import type { SpreadScreenBounds } from './components/book/bookConstants';
import { BookHud } from './components/hud/BookHud';
import { IndexDrawer } from './components/hud/IndexDrawer';
import { MobileBookView } from './components/mobile/MobileBookView';
import { SpreadContent } from './components/spreads/SpreadContent';

export default function App() {
  const [lang, setLang] = useState<Lang>('ko');
  const [indexOpen, setIndexOpen] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [selectedProp, setSelectedProp] = useState<StudioPropSpec | null>(null);
  const [spreadBounds, setSpreadBounds] = useState<SpreadScreenBounds | null>(null);

  const viewport = useViewportMode();
  const isDesktop3D = viewport.isDesktop3D && !webglFailed;

  const sound = usePageSound();
  const nav = useBookNavigation({
    prefersReducedMotion: viewport.prefersReducedMotion,
    onSound: sound.play,
    disabled: indexOpen,
  });

  const copy = BOOK_DATA[lang];

  // Keep <html lang> and <title> synced with bilingual toggle
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = copy.meta.title;
  }, [lang, copy.meta.title]);

  // Dismiss prop tooltip when turning pages
  useEffect(() => {
    setSelectedProp(null);
  }, [nav.spreadIndex]);

  // Escape dismisses studio prop card when index drawer is closed
  useEffect(() => {
    if (!selectedProp || indexOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedProp(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProp, indexOpen]);

  const handleOpenBook = useCallback(() => {
    nav.goToSpread(1);
  }, [nav]);

  const handleReturnCover = useCallback(() => {
    nav.goToSpread(0);
  }, [nav]);

  const handleToggleLang = useCallback(() => {
    setLang((prev) => (prev === 'ko' ? 'en' : 'ko'));
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleWebGLFailure = useCallback(() => {
    setWebglFailed(true);
    setSceneReady(true);
  }, []);

  const studioBg = STUDIO_BACKGROUNDS[nav.spreadIndex] ?? STUDIO_BACKGROUNDS[0];
  const showInteractiveSpread = isDesktop3D && nav.spreadIndex > 0 && !nav.isFlipping;

  // Fallback centered bounds before first camera projection frame completes
  const overlayStyle = spreadBounds
    ? {
        left: `${spreadBounds.left}px`,
        top: `${spreadBounds.top}px`,
        width: `${spreadBounds.width}px`,
        height: `${spreadBounds.height}px`,
      }
    : {
        left: '50%',
        top: '50%',
        width: 'min(76vw, 940px)',
        height: 'min(68vh, 630px)',
        transform: 'translate(-50%, -50%)',
      };

  return (
    <div
      className="relative min-h-[100dvh] w-full transition-colors duration-700"
      style={{ backgroundColor: studioBg }}
    >
      {/* Desktop Full 3D Interactive Book Stage */}
      {isDesktop3D ? (
        <main className="relative h-[100dvh] w-full overflow-hidden">
          {/* Initial 3D Loading Indicator (R-27) */}
          <AnimatePresence>
            {!sceneReady && (
              <motion.div
                role="status"
                aria-live="polite"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: viewport.prefersReducedMotion ? 0 : 0.35 }}
                className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-studio-bg"
              >
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-book-rule border-t-book-accent-ink" />
                <p className="font-serif text-sm text-book-ink">{copy.hud.loadingBook}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 3D WebGL Book + 12 Studio Props */}
          <BookCanvas
            spreadIndex={nav.spreadIndex}
            lang={lang}
            reducedMotion={viewport.prefersReducedMotion}
            onOpenBook={handleOpenBook}
            onNextSpread={nav.nextSpread}
            onPrevSpread={nav.prevSpread}
            onSelectProp={setSelectedProp}
            onSpreadBoundsChange={setSpreadBounds}
            onSceneReady={handleSceneReady}
            onWebGLFailure={handleWebGLFailure}
          />

          {/* Visually hidden H1 on desktop cover state for clean document outline (R-39) */}
          {nav.spreadIndex === 0 && (
            <h1 className="sr-only">
              {copy.cover.title} ({copy.cover.titleEn}) - {copy.cover.subtitle}
            </h1>
          )}

          {/* Precision-Synced Crisp 2D DOM Spread Overlay (fades cleanly out during 3D page curl) */}
          <AnimatePresence mode="wait">
            {showInteractiveSpread && (
              <motion.div
                key={`spread-overlay-${nav.spreadIndex}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: viewport.prefersReducedMotion ? 0 : 0.16,
                  ease: 'easeOut',
                }}
                style={overlayStyle}
                className="fixed z-20 overflow-hidden"
              >
                <SpreadContent
                  spreadIndex={nav.spreadIndex}
                  lang={lang}
                  onGoToSpread={nav.goToSpread}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      ) : (
        <MobileBookView
          spreadIndex={nav.spreadIndex}
          flipDirection={nav.flipDirection}
          lang={lang}
          tier={viewport.tier}
          isWebGLFallback={viewport.tier === 'desktop' && (!viewport.webglSupported || webglFailed)}
          reducedMotion={viewport.prefersReducedMotion}
          onOpenBook={handleOpenBook}
          onGoToSpread={nav.goToSpread}
          onNext={nav.nextSpread}
          onPrev={nav.prevSpread}
        />
      )}

      {/* Minimal Fixed HUD */}
      <BookHud
        lang={lang}
        spreadIndex={nav.spreadIndex}
        isDesktop3D={isDesktop3D}
        soundEnabled={sound.enabled}
        canPrev={nav.canPrev}
        canNext={nav.canNext}
        selectedProp={selectedProp}
        reducedMotion={viewport.prefersReducedMotion}
        onReturnCover={handleReturnCover}
        onOpenBook={handleOpenBook}
        onPrev={nav.prevSpread}
        onNext={nav.nextSpread}
        onOpenIndex={() => setIndexOpen(true)}
        onToggleLang={handleToggleLang}
        onToggleSound={sound.toggle}
        onInspectCurrentProp={setSelectedProp}
        onClosePropCard={() => setSelectedProp(null)}
      />

      {/* Slide-over Table of Contents Drawer */}
      <IndexDrawer
        open={indexOpen}
        lang={lang}
        currentSpread={nav.spreadIndex}
        reducedMotion={viewport.prefersReducedMotion}
        onSelectSpread={nav.goToSpread}
        onClose={() => setIndexOpen(false)}
      />
    </div>
  );
}
