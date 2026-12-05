import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BOOK_DATA, STUDIO_BACKGROUNDS } from './data/pages';
import { useBookNavigation } from './hooks/useBookNavigation';
import { usePageSound } from './hooks/usePageSound';
import { useViewportMode } from './hooks/useViewportMode';
import { useBookStore } from './store/useBookStore';
import { waitForBookFonts } from './utils/waitForBookFonts';
import { ContactDrawer } from './components/drawers/ContactDrawer';
import { FaqDrawer } from './components/drawers/FaqDrawer';
import { BookHud } from './components/hud/BookHud';
import { IndexDrawer } from './components/hud/IndexDrawer';
import { PropCaptionCard } from './components/hud/PropCaptionCard';
import { MobileBookView } from './components/mobile/MobileBookView';

// Lazy-load R3F Canvas chunk so < 1024px devices never mount or parse WebGL/Three.js
const BookCanvas = lazy(() => import('./components/book/BookCanvas'));

export default function App() {
  const [webglFailed, setWebglFailed] = useState(false);

  const viewport = useViewportMode();
  const isDesktop3D = viewport.isDesktop3D && !webglFailed;

  const currentPage = useBookStore((s) => s.currentPage);
  const lang = useBookStore((s) => s.lang);
  const fontsReady = useBookStore((s) => s.fontsReady);
  const sceneReady = useBookStore((s) => s.sceneReady);
  const setFontsReady = useBookStore((s) => s.setFontsReady);
  const setSceneReady = useBookStore((s) => s.setSceneReady);

  const sound = usePageSound();
  useBookNavigation({
    prefersReducedMotion: viewport.prefersReducedMotion,
    isDesktop3D,
    onSound: sound.play,
  });

  const copy = BOOK_DATA[lang];

  // Wait for Korean & English webfonts before initial high-DPI canvas texture generation
  useEffect(() => {
    let active = true;
    void waitForBookFonts().then(() => {
      if (active) setFontsReady(true);
    });
    return () => {
      active = false;
    };
  }, [setFontsReady]);

  // Keep <html lang> and <title> synced with bilingual toggle
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = copy.meta.title;
  }, [lang, copy.meta.title]);

  const handleWebGLFailure = useCallback(() => {
    setWebglFailed(true);
    setSceneReady(true);
  }, [setSceneReady]);

  const handlePropSound = useCallback(() => {
    sound.play('prop');
  }, [sound]);

  const handleFlipSound = useCallback(
    (kind: 'cover' | 'flip') => {
      sound.play(kind, false);
    },
    [sound]
  );

  const studioBg = STUDIO_BACKGROUNDS[currentPage] ?? STUDIO_BACKGROUNDS[0];
  const showDesktopLoader = isDesktop3D && (!fontsReady || !sceneReady);

  return (
    <div
      className="relative min-h-[100dvh] w-full transition-colors duration-700"
      style={{ backgroundColor: studioBg }}
    >
      {/* Desktop (>= 1024px) Interactive 3D SkinnedMesh Book Stage */}
      {isDesktop3D ? (
        <main className="relative h-[100dvh] w-full overflow-hidden">
          <h1 className="sr-only">
            {copy.cover.title} ({copy.cover.titleEn}) - {copy.cover.subtitle}
          </h1>

          {/* Accessible loading state while webfonts & WebGL scene prepare */}
          <AnimatePresence>
            {showDesktopLoader && (
              <motion.div
                role="status"
                aria-live="polite"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: viewport.prefersReducedMotion ? 0 : 0.3 }}
                className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-studio-bg"
              >
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-book-rule border-t-book-accent-ink" />
                <p className="font-serif text-sm text-book-ink">{copy.hud.loadingBook}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mount 3D Canvas only after document.fonts.ready resolves */}
          {fontsReady && (
            <Suspense fallback={null}>
              <BookCanvas
                reducedMotion={viewport.prefersReducedMotion}
                onWebGLFailure={handleWebGLFailure}
                onPropSound={handlePropSound}
                onFlipSound={handleFlipSound}
              />
            </Suspense>
          )}

          {/* Editorial Mini Caption Card for clicked 3D Studio Props */}
          <PropCaptionCard reducedMotion={viewport.prefersReducedMotion} />
        </main>
      ) : (
        /* Mobile / Tablet (< 1024px) or WebGL Fallback: crisp 2D swipeable editorial card-book */
        <MobileBookView
          tier={viewport.tier}
          isWebGLFallback={viewport.tier === 'desktop' && (!viewport.webglSupported || webglFailed)}
          reducedMotion={viewport.prefersReducedMotion}
        />
      )}

      {/* Minimal Fixed Editorial HUD & Unified Single-Row Bottom Dock */}
      <BookHud
        isDesktop3D={isDesktop3D}
        reducedMotion={viewport.prefersReducedMotion}
        onToggleSound={sound.toggle}
      />

      {/* Refined Editorial Slide-Over Drawers */}
      <IndexDrawer reducedMotion={viewport.prefersReducedMotion} />
      <FaqDrawer reducedMotion={viewport.prefersReducedMotion} />
      <ContactDrawer reducedMotion={viewport.prefersReducedMotion} />
    </div>
  );
}
