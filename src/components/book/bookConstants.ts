export const PAGE_WIDTH = 1.66;
export const PAGE_HEIGHT = 2.22;
export const PAGE_DEPTH = 0.0055;
export const PAGE_SEGMENTS = 30;
export const BONE_COUNT = 5;

export const COVER_OVERHANG = 0.06;
export const COVER_THICKNESS = 0.028;
export const COVER_WIDTH = PAGE_WIDTH + COVER_OVERHANG;
export const COVER_HEIGHT = PAGE_HEIGHT + COVER_OVERHANG * 2;

export const INNER_LEAVES_COUNT = 6; // Leaves 1..6 flip between Spreads 1..7

export interface SpreadScreenBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}
