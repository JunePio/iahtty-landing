/**
 * Waits for Korean & English editorial webfonts (Noto Serif KR, Playfair Display, Pretendard)
 * before initial high-DPI canvas generation so canvas pages never render with system fallback fonts.
 * Kept zero-dependency (no Three.js import) so mobile (< 1024px) never preloads the 3D bundle.
 */
export async function waitForBookFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) {
    return;
  }

  try {
    const loads = [
      document.fonts.load('400 32px "Noto Serif KR"'),
      document.fonts.load('700 56px "Noto Serif KR"'),
      document.fonts.load('600 32px "Playfair Display"'),
      document.fonts.load('italic 500 28px "Playfair Display"'),
      document.fonts.load('400 30px "Pretendard Variable"'),
      document.fonts.load('600 30px "Pretendard Variable"'),
    ];
    await Promise.race([
      Promise.allSettled(loads).then(() => document.fonts.ready),
      new Promise<void>((resolve) => window.setTimeout(resolve, 2600)),
    ]);
  } catch {
    // Proceed cleanly even if external font CDN is unreachable offline
  }
}
