export const PAGE_WIDTH = 1.44;
export const PAGE_HEIGHT = 2.016; // Exact 1200x1680 (5:7) ratio
export const PAGE_DEPTH = 0.004;
export const SHEET_Z_GAP = PAGE_DEPTH * 1.35; // Guarantees zero poke-through on curved spine slope
export const PAGE_SEGMENTS = 30;
export const SEGMENT_WIDTH = PAGE_WIDTH / PAGE_SEGMENTS;

// 8 flexible SkinnedMesh sheets (Sheets 0..7) cover all 14 inner faces + front/back endpapers
export const TOTAL_SHEETS = 8;

export const COVER_OVERHANG = 0.055;
export const COVER_THICKNESS = 0.024;
export const COVER_WIDTH = PAGE_WIDTH + COVER_OVERHANG;
export const COVER_HEIGHT = PAGE_HEIGHT + COVER_OVERHANG * 2;

export const EASING_FACTOR = 0.18;
export const EASING_FACTOR_BONE = 0.13;
export const EASING_FACTOR_FOLD = 0.14;

export const SPINE_ARCH_HEIGHT = 0.042;
export const TURNING_CURVE_STRENGTH = 0.072;
export const FOLD_CURVE_DEG = 3.4;
