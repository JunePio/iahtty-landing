import * as THREE from 'three';
import { BOOK_DATA, type Lang } from '../../data/pages';

const textureCache = new Map<string, THREE.CanvasTexture>();

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D canvas context for book textures');
  }
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawClothWeave(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#1A2234';
  ctx.fillRect(0, 0, w, h);

  // Subtle tactile bookcloth crosshatch grain
  ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
  for (let x = 0; x < w; x += 6) {
    ctx.fillRect(x, 0, 1.5, h);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 1.5);
  }

  // Spine crease indentation on the left edge
  const spineGrad = ctx.createLinearGradient(0, 0, 74, 0);
  spineGrad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
  spineGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.06)');
  spineGrad.addColorStop(0.52, 'rgba(0, 0, 0, 0.25)');
  spineGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, 74, h);
}

export function getFrontCoverTexture(lang: Lang): THREE.CanvasTexture {
  const key = `cover-front-${lang}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const w = 1024;
  const h = 1368;
  const [canvas, ctx] = createCanvas(w, h);
  const copy = BOOK_DATA[lang].cover;

  drawClothWeave(ctx, w, h);

  // Outer gold foil frame
  ctx.strokeStyle = 'rgba(242, 210, 155, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(86, 68, w - 140, h - 136);

  ctx.strokeStyle = 'rgba(242, 210, 155, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(102, 84, w - 172, h - 168);

  // Corner editorial ticks
  ctx.fillStyle = '#E05A47';
  ctx.fillRect(w / 2 + 12 - 22, 162, 44, 4);

  const cx = w / 2 + 16;

  // Top label
  ctx.fillStyle = '#F2D29B';
  ctx.textAlign = 'center';
  ctx.font = '500 26px "Pretendard Variable", "Pretendard", sans-serif';
  ctx.fillText(copy.eyebrow, cx, 232);

  // Subtle geometric colophon emblem
  ctx.save();
  ctx.translate(cx, 380);
  ctx.strokeStyle = 'rgba(242, 210, 155, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-26, 18);
  ctx.lineTo(0, -32);
  ctx.lineTo(26, 18);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#E05A47';
  ctx.beginPath();
  ctx.arc(0, -4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Main title
  ctx.fillStyle = '#FAF7F2';
  ctx.font = '700 104px "Noto Serif KR", "Playfair Display", Georgia, serif';
  ctx.fillText(copy.title, cx, 575);

  ctx.fillStyle = '#F2D29B';
  ctx.font = '500 44px "Playfair Display", "Noto Serif KR", Georgia, serif';
  ctx.fillText(copy.titleEn, cx, 646);

  // Hairline divider
  ctx.strokeStyle = 'rgba(242, 210, 155, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 110, 712);
  ctx.lineTo(cx + 110, 712);
  ctx.stroke();

  // Subtitle
  ctx.fillStyle = 'rgba(250, 247, 242, 0.9)';
  ctx.font = '400 32px "Pretendard Variable", "Pretendard", sans-serif';
  ctx.fillText(copy.subtitle, cx, 786);

  // Edition stamp
  ctx.fillStyle = 'rgba(242, 210, 155, 0.72)';
  ctx.font = '500 22px "Playfair Display", Georgia, serif';
  ctx.fillText(copy.edition, cx, 1140);

  // Bottom studio line
  ctx.fillStyle = '#FAF7F2';
  ctx.font = '500 27px "Pretendard Variable", "Pretendard", sans-serif';
  ctx.fillText(copy.footerLine, cx, 1218);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export function getBackCoverTexture(): THREE.CanvasTexture {
  const key = 'cover-back';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const w = 1024;
  const h = 1368;
  const [canvas, ctx] = createCanvas(w, h);
  drawClothWeave(ctx, w, h);

  ctx.strokeStyle = 'rgba(242, 210, 155, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, w - 144, h - 144);

  ctx.fillStyle = 'rgba(242, 210, 155, 0.78)';
  ctx.textAlign = 'center';
  ctx.font = '500 28px "Playfair Display", Georgia, serif';
  ctx.fillText('iAhtti Studio Monograph', w / 2, h - 190);
  ctx.fillStyle = 'rgba(250, 247, 242, 0.65)';
  ctx.font = '400 22px "Pretendard Variable", sans-serif';
  ctx.fillText('contact@iahtti.com  ·  iahtti.com', w / 2, h - 140);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export function getSpineTexture(): THREE.CanvasTexture {
  const key = 'cover-spine';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const w = 160;
  const h = 1368;
  const [canvas, ctx] = createCanvas(w, h);

  ctx.fillStyle = '#151C2B';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(242, 210, 155, 0.55)';
  ctx.fillRect(28, 120, w - 56, 3);
  ctx.fillRect(28, h - 120, w - 56, 3);

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#F2D29B';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 42px "Playfair Display", Georgia, serif';
  ctx.fillText('iAhtti · 2026', 0, 0);
  ctx.restore();

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export interface PageFaceDescriptor {
  spreadNumber: number;
  side: 'left' | 'right';
  chapter: string;
  runningHead: string;
  headline: string;
  subline: string;
  pageNumber: string;
}

function getDescriptor(spreadNumber: number, side: 'left' | 'right', lang: Lang): PageFaceDescriptor {
  const data = BOOK_DATA[lang];
  const pageNum = side === 'left' ? spreadNumber * 2 - 1 : spreadNumber * 2;
  const pageNumber = String(pageNum).padStart(2, '0');

  switch (spreadNumber) {
    case 1:
      return {
        spreadNumber,
        side,
        chapter: data.spread1.chapter,
        runningHead: data.spread1.runningHead,
        headline: side === 'left' ? data.spread1.title.replace('\n', ' ') : data.spread1.rightTitle,
        subline:
          side === 'left'
            ? data.spread1.description.slice(0, 68)
            : data.spread1.painPoints.map((p) => `${p.number}. ${p.title}`).join('  /  '),
        pageNumber,
      };
    case 2:
      return {
        spreadNumber,
        side,
        chapter: data.spread2.chapter,
        runningHead: data.spread2.runningHead,
        headline:
          side === 'left' ? data.spread2.title : data.spread2.servicesRight[0].title,
        subline:
          side === 'left'
            ? data.spread2.servicesLeft.map((s) => s.title).join('  ·  ')
            : data.spread2.servicesRight.map((s) => s.title).join('  ·  '),
        pageNumber,
      };
    case 3:
      return {
        spreadNumber,
        side,
        chapter: data.spread3.chapter,
        runningHead: data.spread3.runningHead,
        headline:
          side === 'left' ? data.spread3.title.replace('\n', ' ') : '01  ·  02  ·  03  ·  04',
        subline:
          side === 'left'
            ? data.spread3.lead
            : data.spread3.steps.map((s) => `${s.step} ${s.title}`).join('  /  '),
        pageNumber,
      };
    case 4:
      return {
        spreadNumber,
        side,
        chapter: data.spread4.chapter,
        runningHead: data.spread4.runningHead,
        headline: side === 'left' ? data.spread4.apps[0].name : data.spread4.apps[1].name,
        subline: side === 'left' ? data.spread4.apps[0].badge : data.spread4.apps[1].badge,
        pageNumber,
      };
    case 5:
      return {
        spreadNumber,
        side,
        chapter: data.spread5.chapter,
        runningHead: data.spread5.runningHead,
        headline:
          side === 'left'
            ? data.spread5.title.replace('\n', ' ')
            : data.spread5.games.map((g) => g.name).join(' · '),
        subline: data.spread5.description,
        pageNumber,
      };
    case 6:
      return {
        spreadNumber,
        side,
        chapter: data.spread6.chapter,
        runningHead: data.spread6.runningHead,
        headline:
          side === 'left'
            ? `${data.spread6.priceValue} ${data.spread6.priceCurrency}`
            : data.spread6.faqTitle,
        subline:
          side === 'left'
            ? data.spread6.pricingTitle
            : data.spread6.faqs.slice(0, 2).map((f) => f.question).join(' / '),
        pageNumber,
      };
    default:
      return {
        spreadNumber: 7,
        side,
        chapter: data.spread7.chapter,
        runningHead: data.spread7.runningHead,
        headline:
          side === 'left' ? data.spread7.title.replace('\n', ' ') : data.spread7.formTitle,
        subline:
          side === 'left' ? data.spread7.contactValues.email : data.spread7.businessInfo,
        pageNumber,
      };
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
) {
  const words = text.split(' ');
  let line = '';
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y + lineCount * lineHeight);
      line = words[i];
      lineCount++;
      if (lineCount >= maxLines) return;
    } else {
      line = testLine;
    }
  }
  if (line && lineCount < maxLines) {
    ctx.fillText(line, x, y + lineCount * lineHeight);
  }
}

/**
 * High-DPI warm-paper editorial page texture shown on the 3D SkinnedMesh while turning.
 */
export function getPageFaceTexture(
  spreadNumber: number,
  side: 'left' | 'right',
  lang: Lang
): THREE.CanvasTexture {
  const key = `page-${spreadNumber}-${side}-${lang}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const w = 1024;
  const h = 1368;
  const [canvas, ctx] = createCanvas(w, h);
  const desc = getDescriptor(spreadNumber, side, lang);

  // Warm paper base
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, w, h);

  // Subtle paper fiber dots
  ctx.fillStyle = 'rgba(31, 35, 41, 0.025)';
  for (let y = 18; y < h; y += 28) {
    for (let x = 18; x < w; x += 28) {
      if ((x + y) % 56 === 0) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Spine gutter shading
  const gutterGrad =
    side === 'left'
      ? ctx.createLinearGradient(w - 110, 0, w, 0)
      : ctx.createLinearGradient(0, 0, 110, 0);
  if (side === 'left') {
    gutterGrad.addColorStop(0, 'rgba(26, 34, 52, 0)');
    gutterGrad.addColorStop(1, 'rgba(26, 34, 52, 0.14)');
    ctx.fillStyle = gutterGrad;
    ctx.fillRect(w - 110, 0, 110, h);
  } else {
    gutterGrad.addColorStop(0, 'rgba(26, 34, 52, 0.14)');
    gutterGrad.addColorStop(1, 'rgba(26, 34, 52, 0)');
    ctx.fillStyle = gutterGrad;
    ctx.fillRect(0, 0, 110, h);
  }

  // Running head
  const marginX = 94;
  ctx.fillStyle = '#5C6470';
  ctx.font = '500 22px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(desc.chapter, marginX, 92);

  ctx.textAlign = 'right';
  ctx.fillText(desc.runningHead, w - marginX, 92);

  ctx.strokeStyle = '#DCD5C9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(marginX, 118);
  ctx.lineTo(w - marginX, 118);
  ctx.stroke();

  // Accent rule
  ctx.fillStyle = '#E05A47';
  ctx.fillRect(marginX, 186, 56, 4);

  // Editorial headline preview
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1F2329';
  ctx.font = '700 48px "Noto Serif KR", "Playfair Display", Georgia, serif';
  wrapText(ctx, desc.headline, marginX, 266, w - marginX * 2, 66, 3);

  // Subline preview
  ctx.fillStyle = '#5C6470';
  ctx.font = '400 26px "Pretendard Variable", sans-serif';
  wrapText(ctx, desc.subline, marginX, 495, w - marginX * 2, 42, 4);

  // Subtle editorial skeleton lines so flipping pages look authentically typeset
  ctx.fillStyle = 'rgba(31, 35, 41, 0.08)';
  const lineWidths = [0.84, 0.92, 0.76, 0.88, 0.62];
  lineWidths.forEach((ratio, idx) => {
    ctx.fillRect(marginX, 710 + idx * 42, (w - marginX * 2) * ratio, 10);
  });

  // Hairline box preview
  ctx.strokeStyle = 'rgba(220, 213, 201, 0.9)';
  ctx.lineWidth = 2;
  ctx.strokeRect(marginX, 960, w - marginX * 2, 210);
  ctx.fillStyle = 'rgba(224, 90, 71, 0.14)';
  ctx.fillRect(marginX + 32, 996, 120, 14);
  ctx.fillStyle = 'rgba(31, 35, 41, 0.09)';
  ctx.fillRect(marginX + 32, 1034, (w - marginX * 2) * 0.72, 12);
  ctx.fillRect(marginX + 32, 1068, (w - marginX * 2) * 0.56, 12);

  // Page folio number at footer
  ctx.fillStyle = '#5C6470';
  ctx.font = '500 22px "Playfair Display", Georgia, serif';
  ctx.textAlign = side === 'left' ? 'left' : 'right';
  ctx.fillText(desc.pageNumber, side === 'left' ? marginX : w - marginX, h - 66);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}
