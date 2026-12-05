import * as THREE from 'three';
import { BOOK_DATA, type Lang } from '../data/pages';

export const CANVAS_WIDTH = 1200;
export const CANVAS_HEIGHT = 1680;

const FONT_SERIF = '"Noto Serif KR", "Playfair Display", Georgia, serif';
const FONT_DISPLAY = '"Playfair Display", "Noto Serif KR", Georgia, serif';
const FONT_SANS = '"Pretendard Variable", "Pretendard", -apple-system, BlinkMacSystemFont, sans-serif';

const COLOR_PAPER = '#FAF7F2';
const COLOR_NAVY = '#1A2234';
const COLOR_GOLD = '#F2D29B';
const COLOR_INK = '#0B0D11';        // 18.20:1 on #FAF7F2
const COLOR_MUTED = '#1F252E';      // 14.42:1 on #FAF7F2 (high-clarity 3D body ink)
const COLOR_SUBTLE = '#3F4754';     //  8.77:1 on #FAF7F2 (running heads, folios, metadata)
const COLOR_ACCENT = '#E05A47';     // Graphic rules & display numerals
const COLOR_ACCENT_INK = '#9E2A19'; //  7.02:1 on #FAF7F2
const COLOR_RULE = '#C5BBA9';
const COLOR_STUDIO_CHIP = '#EAE4D8';

const textureCache = new Map<string, THREE.CanvasTexture>();
let paperGrainCanvas: HTMLCanvasElement | null = null;
let configuredAnisotropy = 8;

export function setBookTextureAnisotropy(value: number): void {
  const clamped = Math.max(1, Math.min(16, Math.floor(value)));
  if (configuredAnisotropy === clamped) return;
  configuredAnisotropy = clamped;
  textureCache.forEach((tex) => {
    tex.anisotropy = clamped;
    tex.needsUpdate = true;
  });
}

export function pruneInactiveLangTextures(activeLang: Lang): void {
  const inactiveSuffix = activeLang === 'ko' ? '-en' : '-ko';
  for (const [key, tex] of textureCache.entries()) {
    if (key.endsWith(inactiveSuffix)) {
      tex.dispose();
      textureCache.delete(key);
    }
  }
}

export function clearBookTextureCache(): void {
  textureCache.forEach((tex) => tex.dispose());
  textureCache.clear();
  paperGrainCanvas = null;
}

function createOffscreenCanvas(
  width: number,
  height: number
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D canvas context for book page rendering');
  }
  return [canvas, ctx];
}

function finalizeRoughnessTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(4, configuredAnisotropy);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function finalizeTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = configuredAnisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Deterministic warm cotton paper grain noise tile cached once and tiled via CanvasPattern.
 */
function getPaperGrainTile(): HTMLCanvasElement {
  if (paperGrainCanvas) return paperGrainCanvas;

  const size = 160;
  const [tile, ctx] = createOffscreenCanvas(size, size);
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  let seed = 48271;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < data.length; i += 4) {
    const r = nextRand();
    if (r > 0.72) {
      data[i] = 112;
      data[i + 1] = 98;
      data[i + 2] = 80;
      data[i + 3] = Math.floor((r - 0.72) * 32);
    } else if (r < 0.14) {
      data[i] = 255;
      data[i + 1] = 252;
      data[i + 2] = 246;
      data[i + 3] = Math.floor((0.14 - r) * 38);
    } else {
      data[i + 3] = 0;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  paperGrainCanvas = tile;
  return tile;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * CJK & English word-aware text wrapper with explicit newline support and safe long-token fallback.
 */
function wrapEditorialText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 20
): number {
  const paragraphs = text.split('\n');
  let y = startY;
  let rendered = 0;

  for (let p = 0; p < paragraphs.length; p++) {
    const words = paragraphs[p].split(' ').filter((w) => w.length > 0);
    let line = '';

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const testLine = line ? `${line} ${word}` : word;

      if (ctx.measureText(testLine).width <= maxWidth) {
        line = testLine;
        continue;
      }

      if (line) {
        ctx.fillText(line, x, y);
        y += lineHeight;
        rendered++;
        if (rendered >= maxLines) return y;
        line = '';
      }

      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            ctx.fillText(chunk, x, y);
            y += lineHeight;
            rendered++;
            if (rendered >= maxLines) return y;
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        line = chunk;
      } else {
        line = word;
      }
    }

    if (line && rendered < maxLines) {
      ctx.fillText(line, x, y);
      y += lineHeight;
      rendered++;
    }
    if (rendered >= maxLines) return y;
  }

  return y;
}

function drawTagChips(
  ctx: CanvasRenderingContext2D,
  tags: string[],
  startX: number,
  startY: number,
  maxWidth: number,
  theme: 'light' | 'navy' | 'outlined'
): number {
  ctx.font = `600 27px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  let x = startX;
  let y = startY;
  const chipH = 48;
  const padX = 20;
  const gapX = 12;
  const gapY = 12;

  for (const tag of tags) {
    const textW = ctx.measureText(tag).width;
    const chipW = textW + padX * 2;
    if (x + chipW > startX + maxWidth && x > startX) {
      x = startX;
      y += chipH + gapY;
    }

    drawRoundedRect(ctx, x, y, chipW, chipH, 6);
    if (theme === 'navy') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fill();
      ctx.fillStyle = COLOR_GOLD;
    } else if (theme === 'outlined') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = COLOR_INK;
    } else {
      ctx.fillStyle = COLOR_STUDIO_CHIP;
      ctx.fill();
      ctx.fillStyle = COLOR_INK;
    }

    ctx.fillText(tag, x + padX, y + chipH / 2 + 1);
    x += chipW + gapX;
  }

  ctx.textBaseline = 'alphabetic';
  return y + chipH;
}

function drawClothWeave(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = COLOR_NAVY;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
  for (let x = 0; x < w; x += 6) {
    ctx.fillRect(x, 0, 1.5, h);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.085)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 1.5);
  }

  const spineGrad = ctx.createLinearGradient(0, 0, 88, 0);
  spineGrad.addColorStop(0, 'rgba(0, 0, 0, 0.44)');
  spineGrad.addColorStop(0.32, 'rgba(255, 255, 255, 0.06)');
  spineGrad.addColorStop(0.52, 'rgba(0, 0, 0, 0.24)');
  spineGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, 88, h);
}

function drawPaperBaseAndFrame(
  ctx: CanvasRenderingContext2D,
  side: 'left' | 'right',
  chapter: string,
  runningHead: string,
  pageNumber: string
): { left: number; right: number; width: number } {
  const w = CANVAS_WIDTH;
  const h = CANVAS_HEIGHT;

  // Warm ivory paper background
  ctx.fillStyle = COLOR_PAPER;
  ctx.fillRect(0, 0, w, h);

  // Gentle vertical paper warmth
  const wash = ctx.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  wash.addColorStop(1, 'rgba(229, 220, 203, 0.22)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);

  // Subtle tactile cotton fiber grain
  const pattern = ctx.createPattern(getPaperGrainTile(), 'repeat');
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w, h);
  }

  // Spine gutter shadow gradient
  const gutterW = 112;
  if (side === 'left') {
    const grad = ctx.createLinearGradient(w - gutterW, 0, w, 0);
    grad.addColorStop(0, 'rgba(26, 34, 52, 0)');
    grad.addColorStop(0.65, 'rgba(26, 34, 52, 0.05)');
    grad.addColorStop(0.92, 'rgba(26, 34, 52, 0.14)');
    grad.addColorStop(1, 'rgba(26, 34, 52, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(w - gutterW, 0, gutterW, h);
  } else {
    const grad = ctx.createLinearGradient(0, 0, gutterW, 0);
    grad.addColorStop(0, 'rgba(26, 34, 52, 0.22)');
    grad.addColorStop(0.08, 'rgba(26, 34, 52, 0.14)');
    grad.addColorStop(0.35, 'rgba(26, 34, 52, 0.05)');
    grad.addColorStop(1, 'rgba(26, 34, 52, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, gutterW, h);
  }

  // Tighter editorial margins maximize usable width (1032px) for larger legible typography
  const left = side === 'left' ? 72 : 96;
  const right = side === 'left' ? w - 96 : w - 72;
  const width = right - left;

  // Editorial Running Head
  ctx.fillStyle = COLOR_SUBTLE;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 28px ${FONT_DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.fillText(chapter, left, 86);

  ctx.font = `italic 600 28px ${FONT_DISPLAY}`;
  ctx.textAlign = 'right';
  ctx.fillText(runningHead, right, 86);

  ctx.strokeStyle = COLOR_RULE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(left, 112);
  ctx.lineTo(right, 112);
  ctx.stroke();

  // Editorial Folio Footer
  ctx.strokeStyle = COLOR_RULE;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(left, h - 108);
  ctx.lineTo(right, h - 108);
  ctx.stroke();

  ctx.fillStyle = COLOR_SUBTLE;
  ctx.font = `600 28px ${FONT_DISPLAY}`;
  ctx.textAlign = side === 'left' ? 'left' : 'right';
  ctx.fillText(pageNumber, side === 'left' ? left : right, h - 62);
  ctx.textAlign = 'left';

  return { left, right, width };
}

/* ---------- Custom Editorial Vector Plates (Canvas2D) ---------- */

function drawSketchbookVector(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.strokeStyle = COLOR_INK;
  ctx.lineWidth = 2.8;
  ctx.fillStyle = COLOR_PAPER;
  ctx.beginPath();
  ctx.moveTo(28, 138);
  ctx.lineTo(176, 126);
  ctx.lineTo(176, 30);
  ctx.lineTo(28, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F2ECE1';
  ctx.beginPath();
  ctx.moveTo(176, 126);
  ctx.lineTo(324, 138);
  ctx.lineTo(324, 42);
  ctx.lineTo(176, 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = COLOR_SUBTLE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(56, 68);
  ctx.lineTo(148, 62);
  ctx.moveTo(56, 90);
  ctx.lineTo(136, 84);
  ctx.moveTo(206, 62);
  ctx.lineTo(294, 68);
  ctx.stroke();

  ctx.strokeStyle = COLOR_ACCENT;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(206, 84, 78, 28);

  ctx.fillStyle = COLOR_PAPER;
  ctx.strokeStyle = COLOR_INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(408, 72, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = COLOR_ACCENT;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(394, 114);
  ctx.lineTo(422, 114);
  ctx.moveTo(398, 125);
  ctx.lineTo(418, 125);
  ctx.moveTo(408, 52);
  ctx.lineTo(408, 78);
  ctx.moveTo(396, 66);
  ctx.lineTo(408, 78);
  ctx.lineTo(420, 66);
  ctx.moveTo(408, 14);
  ctx.lineTo(408, 24);
  ctx.moveTo(456, 72);
  ctx.lineTo(466, 72);
  ctx.moveTo(442, 38);
  ctx.lineTo(450, 30);
  ctx.moveTo(374, 38);
  ctx.lineTo(366, 30);
  ctx.stroke();

  ctx.restore();
}

function drawLumioVector(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = '#F2EDE3';
  ctx.fill();
  ctx.strokeStyle = COLOR_RULE;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  const sx = x + w / 2 - 220;
  const sy = y + h / 2 - 115;

  drawRoundedRect(ctx, sx, sy, 148, 230, 24);
  ctx.fillStyle = COLOR_NAVY;
  ctx.fill();
  drawRoundedRect(ctx, sx + 12, sy + 16, 124, 198, 14);
  ctx.fillStyle = COLOR_PAPER;
  ctx.fill();

  drawRoundedRect(ctx, sx + 26, sy + 40, 96, 58, 8);
  ctx.strokeStyle = COLOR_ACCENT;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.strokeStyle = COLOR_INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(sx + 40, sy + 64);
  ctx.lineTo(sx + 106, sy + 64);
  ctx.stroke();
  ctx.strokeStyle = COLOR_SUBTLE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(sx + 40, sy + 80);
  ctx.lineTo(sx + 90, sy + 80);
  ctx.stroke();

  ctx.strokeStyle = COLOR_RULE;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(sx + 28, sy + 128);
  ctx.lineTo(sx + 118, sy + 128);
  ctx.moveTo(sx + 28, sy + 152);
  ctx.lineTo(sx + 100, sy + 152);
  ctx.moveTo(sx + 28, sy + 176);
  ctx.lineTo(sx + 86, sy + 176);
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = COLOR_ACCENT;
  ctx.lineWidth = 3.2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(sx + 172, sy + 118);
  ctx.bezierCurveTo(sx + 208, sy + 74, sx + 260, sy + 74, sx + 296, sy + 118);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = COLOR_ACCENT;
  ctx.beginPath();
  ctx.arc(sx + 234, sy + 84, 7.5, 0, Math.PI * 2);
  ctx.fill();

  const wx = sx + 320;
  const wy = sy + 40;
  ctx.fillStyle = COLOR_RULE;
  ctx.strokeStyle = COLOR_INK;
  ctx.lineWidth = 2.4;
  ctx.fillRect(wx + 28, wy - 26, 56, 28);
  ctx.strokeRect(wx + 28, wy - 26, 56, 28);
  ctx.fillRect(wx + 28, wy + 146, 56, 28);
  ctx.strokeRect(wx + 28, wy + 146, 56, 28);

  drawRoundedRect(ctx, wx, wy, 112, 148, 26);
  ctx.fillStyle = COLOR_NAVY;
  ctx.fill();
  drawRoundedRect(ctx, wx + 112, wy + 38, 10, 32, 4);
  ctx.fillStyle = COLOR_INK;
  ctx.fill();

  drawRoundedRect(ctx, wx + 13, wy + 14, 86, 120, 18);
  ctx.fillStyle = COLOR_PAPER;
  ctx.fill();

  ctx.fillStyle = COLOR_MUTED;
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('09:41', wx + 56, wy + 52);

  drawRoundedRect(ctx, wx + 24, wy + 68, 64, 44, 6);
  ctx.strokeStyle = COLOR_ACCENT;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = COLOR_INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(wx + 36, wy + 90);
  ctx.lineTo(wx + 76, wy + 90);
  ctx.stroke();

  ctx.restore();
}

function drawPosePikVector(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = '#F2EDE3';
  ctx.fill();
  ctx.strokeStyle = COLOR_INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  const pad = 34;
  const br = 36;
  ctx.strokeStyle = COLOR_ACCENT;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'square';
  ctx.beginPath();
  ctx.moveTo(x + pad, y + pad + br);
  ctx.lineTo(x + pad, y + pad);
  ctx.lineTo(x + pad + br, y + pad);
  ctx.moveTo(x + w - pad - br, y + pad);
  ctx.lineTo(x + w - pad, y + pad);
  ctx.lineTo(x + w - pad, y + pad + br);
  ctx.moveTo(x + pad, y + h - pad - br);
  ctx.lineTo(x + pad, y + h - pad);
  ctx.lineTo(x + pad + br, y + h - pad);
  ctx.moveTo(x + w - pad - br, y + h - pad);
  ctx.lineTo(x + w - pad, y + h - pad);
  ctx.lineTo(x + w - pad, y + h - pad - br);
  ctx.stroke();

  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.strokeStyle = COLOR_RULE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx, y + 26);
  ctx.lineTo(cx, y + h - 26);
  ctx.moveTo(x + 26, cy);
  ctx.lineTo(x + w - 26, cy);
  ctx.stroke();

  ctx.strokeStyle = COLOR_ACCENT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = COLOR_INK;
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx - 72, cy - 34, 25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 114, cy + 74);
  ctx.bezierCurveTo(cx - 110, cy + 18, cx - 96, cy + 2, cx - 72, cy + 2);
  ctx.bezierCurveTo(cx - 48, cy + 2, cx - 34, cy + 18, cx - 30, cy + 74);
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = COLOR_SUBTLE;
  ctx.lineWidth = 3.2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(cx + 68, cy - 24, 23, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 28, cy + 74);
  ctx.bezierCurveTo(cx + 32, cy + 24, cx + 44, cy + 10, cx + 68, cy + 10);
  ctx.bezierCurveTo(cx + 92, cy + 10, cx + 104, cy + 24, cx + 108, cy + 74);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawArcadeVector(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 24);
  ctx.fillStyle = '#F2EDE3';
  ctx.fill();
  ctx.strokeStyle = COLOR_INK;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  const cy = y + h / 2;
  const dx = x + 132;
  ctx.strokeStyle = COLOR_INK;
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(dx, cy - 40);
  ctx.lineTo(dx, cy + 40);
  ctx.moveTo(dx - 40, cy);
  ctx.lineTo(dx + 40, cy);
  ctx.stroke();

  const sx = x + w / 2 - 145;
  const sy = y + 44;
  const sw = 290;
  const sh = h - 88;
  drawRoundedRect(ctx, sx, sy, sw, sh, 12);
  ctx.fillStyle = COLOR_NAVY;
  ctx.fill();

  ctx.fillStyle = COLOR_GOLD;
  ctx.beginPath();
  ctx.moveTo(sx + 68, sy + sh - 48);
  ctx.lineTo(sx + 98, sy + sh - 96);
  ctx.lineTo(sx + 128, sy + sh - 48);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = COLOR_ACCENT;
  ctx.beginPath();
  ctx.arc(sx + 206, sy + 64, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLOR_PAPER;
  ctx.beginPath();
  ctx.arc(sx + 230, sy + 120, 10, 0, Math.PI * 2);
  ctx.arc(sx + 158, sy + 50, 6, 0, Math.PI * 2);
  ctx.fill();

  const bx = x + w - 150;
  ctx.fillStyle = COLOR_ACCENT;
  ctx.beginPath();
  ctx.arc(bx, cy + 20, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLOR_PAPER;
  ctx.strokeStyle = COLOR_INK;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(bx + 54, cy - 20, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawProcessDiagram(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.save();
  const nodes = ['01', '02', '03', '04'];
  const step = w / 4;
  const cy = y + 54;

  ctx.strokeStyle = COLOR_RULE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + step * 0.5, cy);
  ctx.lineTo(x + step * 3.5, cy);
  ctx.stroke();

  nodes.forEach((label, idx) => {
    const cx = x + step * (idx + 0.5);
    ctx.fillStyle = idx === 3 ? COLOR_NAVY : COLOR_PAPER;
    ctx.strokeStyle = idx === 3 ? COLOR_NAVY : COLOR_ACCENT_INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = idx === 3 ? COLOR_GOLD : COLOR_ACCENT_INK;
    ctx.font = `700 28px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy + 1);
  });

  ctx.restore();
}

/* ---------- Public Cover, Spine, Endpaper & Page Renderers ---------- */

export function renderCoverTexture(
  kind: 'front' | 'back' | 'spine',
  lang: Lang
): THREE.CanvasTexture {
  const key = `cover-${kind}-${lang}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  if (kind === 'spine') {
    const w = 200;
    const h = CANVAS_HEIGHT;
    const [canvas, ctx] = createOffscreenCanvas(w, h);
    ctx.fillStyle = '#151C2B';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(242, 210, 155, 0.58)';
    ctx.fillRect(34, 145, w - 68, 4);
    ctx.fillRect(34, h - 145, w - 68, 4);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = COLOR_GOLD;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 46px ${FONT_DISPLAY}`;
    ctx.fillText('iAhtti · 2026', 0, 0);
    ctx.restore();

    const tex = finalizeTexture(canvas);
    textureCache.set(key, tex);
    return tex;
  }

  const w = CANVAS_WIDTH;
  const h = CANVAS_HEIGHT;
  const [canvas, ctx] = createOffscreenCanvas(w, h);
  drawClothWeave(ctx, w, h);

  if (kind === 'back') {
    ctx.strokeStyle = 'rgba(242, 210, 155, 0.36)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(86, 86, w - 172, h - 172);

    ctx.fillStyle = 'rgba(242, 210, 155, 0.88)';
    ctx.textAlign = 'center';
    ctx.font = `600 34px ${FONT_DISPLAY}`;
    ctx.fillText('iAhtti Studio Monograph', w / 2, h - 220);

    ctx.fillStyle = 'rgba(250, 247, 242, 0.78)';
    ctx.font = `500 28px ${FONT_SANS}`;
    ctx.fillText('contact@iahtti.com  ·  iahtti.com', w / 2, h - 165);

    const tex = finalizeTexture(canvas);
    textureCache.set(key, tex);
    return tex;
  }

  // Front Hardcover
  const copy = BOOK_DATA[lang].cover;
  const cx = w / 2 + 18;

  ctx.strokeStyle = 'rgba(242, 210, 155, 0.58)';
  ctx.lineWidth = 3;
  ctx.strokeRect(100, 78, w - 160, h - 156);

  ctx.strokeStyle = 'rgba(242, 210, 155, 0.26)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(118, 96, w - 196, h - 192);

  ctx.fillStyle = COLOR_ACCENT;
  ctx.fillRect(cx - 30, 194, 60, 6);

  ctx.fillStyle = COLOR_GOLD;
  ctx.textAlign = 'center';
  ctx.font = `600 33px ${FONT_SANS}`;
  ctx.fillText(copy.eyebrow, cx, 282);

  ctx.save();
  ctx.translate(cx, 456);
  ctx.strokeStyle = 'rgba(242, 210, 155, 0.78)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-34, 24);
  ctx.lineTo(0, -42);
  ctx.lineTo(34, 24);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = COLOR_ACCENT;
  ctx.beginPath();
  ctx.arc(0, -4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = COLOR_PAPER;
  ctx.font = `700 132px ${FONT_SERIF}`;
  ctx.fillText(copy.title, cx, 704);

  ctx.fillStyle = COLOR_GOLD;
  ctx.font = `600 56px ${FONT_DISPLAY}`;
  ctx.fillText(copy.titleEn, cx, 792);

  ctx.strokeStyle = 'rgba(242, 210, 155, 0.52)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 140, 870);
  ctx.lineTo(cx + 140, 870);
  ctx.stroke();

  ctx.fillStyle = '#FAF7F2';
  ctx.font = `500 42px ${FONT_SANS}`;
  ctx.fillText(copy.subtitle, cx, 966);

  ctx.fillStyle = 'rgba(242, 210, 155, 0.86)';
  ctx.font = `600 28px ${FONT_DISPLAY}`;
  ctx.fillText(copy.edition, cx, 1378);

  ctx.fillStyle = COLOR_PAPER;
  ctx.font = `600 36px ${FONT_SANS}`;
  ctx.fillText(copy.footerLine, cx, 1470);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Half-resolution selective roughness map for hardcover bookcloth vs specular gold foil accents.
 * Matte navy cloth (~0.886) stays calm while #F2D29B foil (~0.22) catches pointer sheen highlights.
 */
export function renderCoverRoughnessMap(
  kind: 'front' | 'back' | 'spine',
  lang: Lang
): THREE.CanvasTexture {
  const key = `cover-rough-${kind}-${lang}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const scale = 0.5;
  const fullW = kind === 'spine' ? 200 : CANVAS_WIDTH;
  const fullH = CANVAS_HEIGHT;
  const [canvas, ctx] = createOffscreenCanvas(
    Math.round(fullW * scale),
    Math.round(fullH * scale)
  );
  ctx.scale(scale, scale);

  // Matte woven bookcloth baseline
  ctx.fillStyle = '#E2E2E2';
  ctx.fillRect(0, 0, fullW, fullH);

  ctx.fillStyle = '#D8D8D8';
  for (let x = 0; x < fullW; x += 6) {
    ctx.fillRect(x, 0, 1.5, fullH);
  }
  ctx.fillStyle = '#EAEAEA';
  for (let y = 0; y < fullH; y += 6) {
    ctx.fillRect(0, y, fullW, 1.5);
  }

  const FOIL_ROUGHNESS = '#383838';

  if (kind === 'spine') {
    ctx.fillStyle = FOIL_ROUGHNESS;
    ctx.fillRect(34, 145, fullW - 68, 4);
    ctx.fillRect(34, fullH - 145, fullW - 68, 4);

    ctx.save();
    ctx.translate(fullW / 2, fullH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 46px ${FONT_DISPLAY}`;
    ctx.fillText('iAhtti · 2026', 0, 0);
    ctx.restore();

    const tex = finalizeRoughnessTexture(canvas);
    textureCache.set(key, tex);
    return tex;
  }

  if (kind === 'back') {
    ctx.strokeStyle = FOIL_ROUGHNESS;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(86, 86, fullW - 172, fullH - 172);

    ctx.fillStyle = FOIL_ROUGHNESS;
    ctx.textAlign = 'center';
    ctx.font = `600 34px ${FONT_DISPLAY}`;
    ctx.fillText('iAhtti Studio Monograph', fullW / 2, fullH - 220);

    const tex = finalizeRoughnessTexture(canvas);
    textureCache.set(key, tex);
    return tex;
  }

  // Front hardcover gold foil elements
  const copy = BOOK_DATA[lang].cover;
  const cx = fullW / 2 + 18;

  ctx.strokeStyle = FOIL_ROUGHNESS;
  ctx.lineWidth = 3;
  ctx.strokeRect(100, 78, fullW - 160, fullH - 156);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(118, 96, fullW - 196, fullH - 192);

  ctx.fillStyle = FOIL_ROUGHNESS;
  ctx.textAlign = 'center';
  ctx.font = `600 33px ${FONT_SANS}`;
  ctx.fillText(copy.eyebrow, cx, 282);

  ctx.save();
  ctx.translate(cx, 456);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-34, 24);
  ctx.lineTo(0, -42);
  ctx.lineTo(34, 24);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  ctx.font = `700 132px ${FONT_SERIF}`;
  ctx.fillText(copy.title, cx, 704);
  ctx.font = `600 56px ${FONT_DISPLAY}`;
  ctx.fillText(copy.titleEn, cx, 792);

  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 140, 870);
  ctx.lineTo(cx + 140, 870);
  ctx.stroke();

  ctx.font = `600 28px ${FONT_DISPLAY}`;
  ctx.fillText(copy.edition, cx, 1378);

  const tex = finalizeRoughnessTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export function renderEndpaperTexture(): THREE.CanvasTexture {
  const key = 'endpaper';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const w = CANVAS_WIDTH;
  const h = CANVAS_HEIGHT;
  const [canvas, ctx] = createOffscreenCanvas(w, h);

  ctx.fillStyle = '#F2ECE1';
  ctx.fillRect(0, 0, w, h);

  const pattern = ctx.createPattern(getPaperGrainTile(), 'repeat');
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.strokeStyle = 'rgba(158, 42, 25, 0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(110, 110, w - 220, h - 220);

  ctx.fillStyle = 'rgba(63, 71, 84, 0.65)';
  ctx.textAlign = 'center';
  ctx.font = `italic 600 32px ${FONT_DISPLAY}`;
  ctx.fillText('Ex Libris · iAhtti Studio', w / 2, h / 2);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export function renderPageTexture(
  spreadNumber: number,
  side: 'left' | 'right',
  lang: Lang
): THREE.CanvasTexture {
  const key = `page-${spreadNumber}-${side}-${lang}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = createOffscreenCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
  const data = BOOK_DATA[lang];
  const pageNum = String(side === 'left' ? spreadNumber * 2 - 1 : spreadNumber * 2).padStart(2, '0');

  // Spread 1: Why iAhtti & Pain Points
  if (spreadNumber === 1) {
    const s = data.spread1;
    const { left, width } = drawPaperBaseAndFrame(ctx, side, s.chapter, s.runningHead, pageNum);

    if (side === 'left') {
      ctx.fillStyle = COLOR_ACCENT;
      ctx.fillRect(left, 174, 80, 7);

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 68px ${FONT_SERIF}`;
      const afterTitle = wrapEditorialText(ctx, s.title, left, 274, width, 96, 3);

      ctx.fillStyle = COLOR_MUTED;
      ctx.font = `500 39px ${FONT_SANS}`;
      wrapEditorialText(ctx, s.description, left, afterTitle + 36, width, 64, 7);

      drawSketchbookVector(ctx, left + 26, 1085, 1.9);
    } else {
      ctx.fillStyle = COLOR_ACCENT;
      ctx.fillRect(left, 174, 80, 7);

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 58px ${FONT_SERIF}`;
      ctx.fillText(s.rightTitle, left, 268);

      let y = 328;
      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(left + width, y);
      ctx.stroke();

      s.painPoints.forEach((item) => {
        y += 96;
        ctx.fillStyle = COLOR_ACCENT;
        ctx.font = `700 66px ${FONT_DISPLAY}`;
        ctx.fillText(item.number, left, y);

        const textX = left + 114;
        const textW = width - 114;

        ctx.fillStyle = COLOR_INK;
        ctx.font = `700 42px ${FONT_SANS}`;
        const afterItemTitle = wrapEditorialText(ctx, item.title, textX, y - 8, textW, 54, 2);

        ctx.fillStyle = COLOR_MUTED;
        ctx.font = `500 36px ${FONT_SANS}`;
        const afterDesc = wrapEditorialText(
          ctx,
          item.description,
          textX,
          afterItemTitle + 16,
          textW,
          56,
          3
        );

        y = Math.max(y + 210, afterDesc + 36);
        ctx.strokeStyle = COLOR_RULE;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(left + width, y);
        ctx.stroke();
      });
    }
  } else if (spreadNumber === 2) {
    // Spread 2: Services
    const s = data.spread2;
    const { left, width } = drawPaperBaseAndFrame(ctx, side, s.chapter, s.runningHead, pageNum);

    if (side === 'left') {
      ctx.fillStyle = COLOR_ACCENT;
      ctx.fillRect(left, 162, 80, 7);

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 62px ${FONT_SERIF}`;
      ctx.fillText(s.title, left, 246);

      ctx.fillStyle = COLOR_MUTED;
      ctx.font = `500 34px ${FONT_SANS}`;
      wrapEditorialText(ctx, s.subtitle, left, 304, width, 46, 2);

      // Card 1: Dark Navy Flagship (Visual Hierarchy Variation - R-14)
      const [svc1, svc2] = s.servicesLeft;
      const c1Y = 382;
      const c1H = 544;
      drawRoundedRect(ctx, left, c1Y, width, c1H, 12);
      ctx.fillStyle = COLOR_NAVY;
      ctx.fill();

      ctx.fillStyle = COLOR_PAPER;
      ctx.font = `700 46px ${FONT_SERIF}`;
      const after1T = wrapEditorialText(ctx, svc1.title, left + 44, c1Y + 86, width - 88, 60, 2);

      ctx.fillStyle = 'rgba(250, 247, 242, 0.94)';
      ctx.font = `500 36px ${FONT_SANS}`;
      wrapEditorialText(ctx, svc1.description, left + 44, after1T + 22, width - 88, 56, 4);

      drawTagChips(ctx, svc1.tags, left + 44, c1Y + c1H - 88, width - 88, 'navy');

      // Card 2: Crisp White Editorial Card
      const c2Y = 964;
      const c2H = 544;
      drawRoundedRect(ctx, left, c2Y, width, c2H, 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 46px ${FONT_SERIF}`;
      const after2T = wrapEditorialText(ctx, svc2.title, left + 44, c2Y + 86, width - 88, 60, 2);

      ctx.fillStyle = COLOR_MUTED;
      ctx.font = `500 36px ${FONT_SANS}`;
      wrapEditorialText(ctx, svc2.description, left + 44, after2T + 22, width - 88, 56, 4);

      drawTagChips(ctx, svc2.tags, left + 44, c2Y + c2H - 88, width - 88, 'light');
    } else {
      const [svc3, svc4] = s.servicesRight;

      const c3Y = 232;
      const c3H = 590;
      drawRoundedRect(ctx, left, c3Y, width, c3H, 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 46px ${FONT_SERIF}`;
      const after3T = wrapEditorialText(ctx, svc3.title, left + 44, c3Y + 92, width - 88, 60, 2);

      ctx.fillStyle = COLOR_MUTED;
      ctx.font = `500 37px ${FONT_SANS}`;
      wrapEditorialText(ctx, svc3.description, left + 44, after3T + 26, width - 88, 58, 4);

      drawTagChips(ctx, svc3.tags, left + 44, c3Y + c3H - 92, width - 88, 'light');

      const c4Y = 868;
      const c4H = 600;
      ctx.save();
      drawRoundedRect(ctx, left, c4Y, width, c4H, 12);
      ctx.fillStyle = '#F5EFE5';
      ctx.fill();
      ctx.strokeStyle = 'rgba(11, 13, 17, 0.36)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([12, 8]);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 46px ${FONT_SERIF}`;
      ctx.fillText(svc4.title, left + 44, c4Y + 94);

      if (svc4.badge) {
        ctx.font = `700 26px ${FONT_SANS}`;
        const bw = ctx.measureText(svc4.badge).width + 36;
        const bx = left + width - 44 - bw;
        const by = c4Y + 54;
        drawRoundedRect(ctx, bx, by, bw, 48, 6);
        ctx.fillStyle = 'rgba(158, 42, 25, 0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(158, 42, 25, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = COLOR_ACCENT_INK;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(svc4.badge, bx + bw / 2, by + 25);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      }

      ctx.fillStyle = COLOR_MUTED;
      ctx.font = `500 37px ${FONT_SANS}`;
      wrapEditorialText(ctx, svc4.description, left + 44, c4Y + 178, width - 88, 58, 4);

      drawTagChips(ctx, svc4.tags, left + 44, c4Y + c4H - 92, width - 88, 'light');
    }
  } else if (spreadNumber === 3) {
    // Spread 3: 4-Step Process
    const s = data.spread3;
    const { left, width } = drawPaperBaseAndFrame(ctx, side, s.chapter, s.runningHead, pageNum);

    if (side === 'left') {
      ctx.fillStyle = COLOR_ACCENT;
      ctx.fillRect(left, 178, 80, 7);

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 68px ${FONT_SERIF}`;
      const afterTitle = wrapEditorialText(ctx, s.title, left, 276, width, 94, 3);

      const qTop = afterTitle + 54;
      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(left, qTop);
      ctx.lineTo(left + width, qTop);
      ctx.stroke();

      ctx.fillStyle = COLOR_INK;
      ctx.font = `600 44px ${FONT_SERIF}`;
      const afterQuote = wrapEditorialText(ctx, s.lead, left, qTop + 78, width, 68, 4);

      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(left, afterQuote + 24);
      ctx.lineTo(left + width, afterQuote + 24);
      ctx.stroke();

      drawProcessDiagram(ctx, left, afterQuote + 104, width);

      ctx.fillStyle = COLOR_MUTED;
      ctx.font = `500 36px ${FONT_SANS}`;
      wrapEditorialText(ctx, s.note, left, 1292, width, 58, 4);
    } else {
      const trackX = left + 40;
      const startY = 250;
      const rowGap = 330;

      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(trackX, startY);
      ctx.lineTo(trackX, startY + rowGap * 3);
      ctx.stroke();

      s.steps.forEach((step, idx) => {
        const cy = startY + idx * rowGap;

        ctx.fillStyle = COLOR_PAPER;
        ctx.strokeStyle = COLOR_ACCENT_INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(trackX, cy, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = COLOR_ACCENT_INK;
        ctx.font = `700 28px ${FONT_DISPLAY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(step.step, trackX, cy + 1);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        const textX = left + 114;
        const textW = width - 114;

        ctx.fillStyle = COLOR_ACCENT_INK;
        ctx.font = `700 28px ${FONT_DISPLAY}`;
        ctx.fillText(`STEP ${step.step}`, textX, cy - 12);

        ctx.fillStyle = COLOR_INK;
        ctx.font = `700 46px ${FONT_SERIF}`;
        ctx.fillText(step.title, textX, cy + 44);

        ctx.fillStyle = COLOR_MUTED;
        ctx.font = `500 36px ${FONT_SANS}`;
        wrapEditorialText(ctx, step.description, textX, cy + 108, textW, 56, 3);
      });
    }
  } else if (spreadNumber === 4) {
    // Spread 4: Featured Apps (Lumio & PosePik)
    const s = data.spread4;
    const app = side === 'left' ? s.apps[0] : s.apps[1];
    const { left, width } = drawPaperBaseAndFrame(ctx, side, s.chapter, s.runningHead, pageNum);

    ctx.fillStyle = COLOR_ACCENT_INK;
    ctx.font = `700 31px ${FONT_SANS}`;
    ctx.fillText(app.badge, left, 192);

    ctx.fillStyle = COLOR_INK;
    ctx.font = `700 64px ${FONT_SERIF}`;
    ctx.fillText(app.name, left, 274);

    let plateY = 324;
    if (app.quote) {
      ctx.fillStyle = COLOR_MUTED;
      ctx.font = `italic 600 36px ${FONT_SERIF}`;
      ctx.fillText(`"${app.quote}"`, left, 336);
      plateY = 378;
    }

    const plateH = 342;
    if (app.id === 'lumio') {
      drawLumioVector(ctx, left, plateY, width, plateH);
    } else {
      drawPosePikVector(ctx, left, plateY, width, plateH);
    }

    ctx.fillStyle = COLOR_MUTED;
    ctx.font = `500 36px ${FONT_SANS}`;
    const afterDesc = wrapEditorialText(ctx, app.description, left, plateY + plateH + 62, width, 56, 5);

    drawTagChips(ctx, app.tags, left, afterDesc + 24, width, 'outlined');

    const urlText = app.url.replace(/^https?:\/\//, '');
    ctx.strokeStyle = COLOR_RULE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, 1462);
    ctx.lineTo(left + width, 1462);
    ctx.stroke();

    ctx.fillStyle = COLOR_NAVY;
    ctx.font = `700 30px ${FONT_DISPLAY}`;
    ctx.fillText(urlText, left, 1516);

    ctx.fillStyle = COLOR_ACCENT_INK;
    ctx.font = `700 30px ${FONT_SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText(app.cta, left + width, 1516);
    ctx.textAlign = 'left';
  } else if (spreadNumber === 5) {
    // Spread 5: Original Web Games
    const s = data.spread5;
    const { left, width } = drawPaperBaseAndFrame(ctx, side, s.chapter, s.runningHead, pageNum);

    if (side === 'left') {
      ctx.fillStyle = COLOR_ACCENT;
      ctx.fillRect(left, 178, 80, 7);

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 68px ${FONT_SERIF}`;
      const afterTitle = wrapEditorialText(ctx, s.title, left, 276, width, 94, 3);

      ctx.fillStyle = COLOR_MUTED;
      ctx.font = `500 38px ${FONT_SANS}`;
      wrapEditorialText(ctx, s.description, left, afterTitle + 34, width, 62, 4);

      drawArcadeVector(ctx, left, 764, width, 376);

      ctx.fillStyle = COLOR_MUTED;
      ctx.font = `500 35px ${FONT_SANS}`;
      wrapEditorialText(ctx, s.note, left, 1236, width, 54, 3);
    } else {
      s.games.forEach((game, idx) => {
        const cardY = idx === 0 ? 196 : 864;
        const cardH = 626;

        drawRoundedRect(ctx, left, cardY, width, cardH, 14);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = COLOR_RULE;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.fillStyle = COLOR_SUBTLE;
        ctx.font = `600 28px ${FONT_DISPLAY}`;
        ctx.textAlign = 'right';
        ctx.fillText(`Edition 0${idx + 1}`, left + width - 44, cardY + 78);
        ctx.textAlign = 'left';

        ctx.fillStyle = COLOR_INK;
        ctx.font = `700 48px ${FONT_SERIF}`;
        ctx.fillText(game.name, left + 44, cardY + 84);

        ctx.fillStyle = COLOR_MUTED;
        ctx.font = `500 36px ${FONT_SANS}`;
        wrapEditorialText(ctx, game.description, left + 44, cardY + 168, width - 88, 56, 4);

        drawTagChips(ctx, game.tags, left + 44, cardY + 412, width - 88, 'light');

        ctx.strokeStyle = COLOR_RULE;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(left + 44, cardY + 516);
        ctx.lineTo(left + width - 44, cardY + 516);
        ctx.stroke();

        ctx.fillStyle = COLOR_ACCENT_INK;
        ctx.font = `700 32px ${FONT_SANS}`;
        ctx.fillText(game.cta, left + 44, cardY + 576);
      });
    }
  } else if (spreadNumber === 6) {
    // Spread 6: Honest Pricing & FAQ Index
    const s = data.spread6;
    const { left, width } = drawPaperBaseAndFrame(ctx, side, s.chapter, s.runningHead, pageNum);

    if (side === 'left') {
      ctx.fillStyle = COLOR_ACCENT;
      ctx.fillRect(left, 168, 80, 7);

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 58px ${FONT_SERIF}`;
      ctx.fillText(s.pricingTitle, left, 256);

      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(left, 310);
      ctx.lineTo(left + width, 310);
      ctx.stroke();

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 112px ${FONT_DISPLAY}`;
      ctx.fillText(s.priceValue, left, 444);
      const valW = ctx.measureText(s.priceValue).width;

      ctx.fillStyle = COLOR_ACCENT_INK;
      ctx.font = `700 46px ${FONT_DISPLAY}`;
      ctx.fillText(s.priceCurrency, left + valW + 22, 444);

      ctx.fillStyle = COLOR_SUBTLE;
      ctx.font = `600 34px ${FONT_SANS}`;
      ctx.fillText(s.priceCaption, left, 508);

      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(left, 548);
      ctx.lineTo(left + width, 548);
      ctx.stroke();

      let y = 630;
      s.checklist.forEach((line) => {
        ctx.fillStyle = COLOR_ACCENT_INK;
        ctx.font = `700 36px ${FONT_SANS}`;
        ctx.fillText('✓', left, y);

        ctx.fillStyle = COLOR_INK;
        ctx.font = `500 35px ${FONT_SANS}`;
        const nextY = wrapEditorialText(ctx, line, left + 48, y, width - 48, 52, 2);
        y = nextY + 34;
      });

      drawRoundedRect(ctx, left, 1408, width, 102, 10);
      ctx.fillStyle = COLOR_NAVY;
      ctx.fill();
      ctx.fillStyle = COLOR_PAPER;
      ctx.font = `700 34px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.pricingCta, left + width / 2, 1460);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    } else {
      ctx.fillStyle = COLOR_ACCENT;
      ctx.fillRect(left, 168, 80, 7);

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 56px ${FONT_SERIF}`;
      ctx.fillText(s.faqTitle, left, 254);

      let y = 304;
      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(left + width, y);
      ctx.stroke();

      s.faqs.forEach((faq, idx) => {
        y += 58;
        ctx.fillStyle = COLOR_ACCENT_INK;
        ctx.font = `700 28px ${FONT_DISPLAY}`;
        ctx.fillText(`Q0${idx + 1}`, left, y);

        ctx.fillStyle = COLOR_INK;
        ctx.font = `700 34px ${FONT_SANS}`;
        const afterQ = wrapEditorialText(ctx, faq.question, left + 82, y, width - 82, 46, 2);

        ctx.fillStyle = COLOR_MUTED;
        ctx.font = `500 29px ${FONT_SANS}`;
        const afterA = wrapEditorialText(ctx, faq.answer, left + 82, afterQ + 8, width - 82, 42, 2);

        y = Math.max(y + 168, afterA + 18);
        ctx.strokeStyle = COLOR_RULE;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(left + width, y);
        ctx.stroke();
      });

      ctx.fillStyle = COLOR_SUBTLE;
      ctx.font = `600 28px ${FONT_SANS}`;
      ctx.fillText(
        lang === 'ko'
          ? '하단 FAQ 버튼에서 전체 답변을 펼쳐 보실 수 있습니다.'
          : 'Open the FAQ button below to inspect all full answers.',
        left,
        1518
      );
    }
  } else {
    // Spread 7: Contact Directory & Inquiry Stationery
    const s = data.spread7;
    const { left, width } = drawPaperBaseAndFrame(ctx, side, s.chapter, s.runningHead, pageNum);

    if (side === 'left') {
      ctx.fillStyle = COLOR_ACCENT;
      ctx.fillRect(left, 168, 80, 7);

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 58px ${FONT_SERIF}`;
      const afterTitle = wrapEditorialText(ctx, s.title, left, 258, width, 82, 3);

      const rows = [
        { label: s.contactLabels.email, value: s.contactValues.email },
        { label: s.contactLabels.hours, value: s.contactValues.hours },
        { label: s.contactLabels.address, value: s.contactValues.address },
      ];

      let y = afterTitle + 44;
      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(left + width, y);
      ctx.stroke();

      rows.forEach((row) => {
        y += 72;
        ctx.fillStyle = COLOR_SUBTLE;
        ctx.font = `700 28px ${FONT_SANS}`;
        ctx.fillText(row.label, left, y);

        ctx.fillStyle = COLOR_INK;
        ctx.font = `600 36px ${FONT_SANS}`;
        const afterVal = wrapEditorialText(ctx, row.value, left, y + 52, width, 50, 3);

        y = afterVal + 32;
        ctx.strokeStyle = COLOR_RULE;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(left + width, y);
        ctx.stroke();
      });

      ctx.fillStyle = COLOR_SUBTLE;
      ctx.font = `500 28px ${FONT_SANS}`;
      const afterBiz = wrapEditorialText(ctx, s.businessInfo, left, 1390, width, 42, 2);
      ctx.fillText(s.copyright, left, afterBiz + 14);
    } else {
      ctx.fillStyle = COLOR_ACCENT;
      ctx.fillRect(left, 168, 80, 7);

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 58px ${FONT_SERIF}`;
      ctx.fillText(s.formTitle, left, 258);

      const boxY = 316;
      const boxH = 880;
      drawRoundedRect(ctx, left, boxY, width, boxH, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = COLOR_SUBTLE;
      ctx.font = `700 28px ${FONT_SANS}`;
      ctx.fillText(s.fields.categoryLabel, left + 44, boxY + 76);

      let catY = boxY + 128;
      s.fields.categories.forEach((cat, idx) => {
        drawRoundedRect(ctx, left + 44, catY, width - 88, 96, 8);
        ctx.fillStyle = idx === 0 ? COLOR_STUDIO_CHIP : COLOR_PAPER;
        ctx.fill();
        ctx.strokeStyle = COLOR_RULE;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = COLOR_ACCENT_INK;
        ctx.font = `700 28px ${FONT_DISPLAY}`;
        ctx.fillText(`0${idx + 1}`, left + 74, catY + 58);

        ctx.fillStyle = COLOR_INK;
        ctx.font = `700 35px ${FONT_SANS}`;
        ctx.fillText(cat.label, left + 146, catY + 59);

        catY += 116;
      });

      ctx.strokeStyle = COLOR_RULE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(left + 44, boxY + 640);
      ctx.lineTo(left + width - 44, boxY + 640);
      ctx.stroke();

      ctx.fillStyle = COLOR_INK;
      ctx.font = `700 34px ${FONT_SERIF}`;
      ctx.fillText(
        lang === 'ko'
          ? '이름 · 연락처 · 프로젝트 내용만 알려 주세요'
          : 'Share your name, contact, and project scope',
        left + 44,
        boxY + 712
      );

      ctx.fillStyle = COLOR_MUTED;
      ctx.font = `500 31px ${FONT_SANS}`;
      wrapEditorialText(
        ctx,
        lang === 'ko'
          ? '접수된 문의는 1인 개발자가 직접 확인 후 평일 기준 24시간 내에 답변드립니다.'
          : 'Every inquiry is reviewed directly by the studio founder with a reply within 24h on weekdays.',
        left + 44,
        boxY + 770,
        width - 88,
        48,
        2
      );

      drawRoundedRect(ctx, left, 1254, width, 118, 12);
      ctx.fillStyle = COLOR_ACCENT_INK;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 38px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.submitCta, left + width / 2, 1314);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      ctx.fillStyle = COLOR_SUBTLE;
      ctx.font = `600 29px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(
        lang === 'ko'
          ? '하단의 "간편 문의 작성하기" 버튼을 눌러 바로 접수하세요'
          : 'Click "Open Inquiry Form" below to send your inquiry directly',
        left + width / 2,
        1446
      );
      ctx.textAlign = 'left';
    }
  }

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}
