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

export const SPINE_ARCH_HEIGHT = 0.042;

// 2-Mode sculptural paper turn curve bounds (strictly zero-clipping verified across all sheets & velocities)
export const PAGE_INNER_ARCH_DEG = 58; // convex peel-up / landing dome arch biased toward spine-to-mid
export const PAGE_OUTER_SWEEP_DEG = 48; // sweeping C-bow & S-wave curl persisting through mid-turn (p=0.5)
export const PAGE_CORNER_CURL_DEG = 11; // subtle vertical-grab diagonal corner peel (gated by sin^3(pi*p))
export const SHEET0_CURVE_SCALE = 0.32; // gentler curve for sheet 0 riding directly behind rigid front cover
export const SHEET_MID_LIFT_Z = 0.016; // quadratic Bezier mid-turn Z clearance
export const SHEET0_MID_LIFT_Z = 0.006; // gentler Z lift for sheet 0 behind front cover
export const COVER_LAG_SIN_FACTOR = 0.1; // keeps front cover strictly outside sheet 0 during open/close

// Direct 1:1 pointer drag interaction constants
export const DRAG_DEADZONE_PX = 6; // <= 6px movement counts as a crisp click
export const DRAG_COMMIT_THRESHOLD = 0.5; // commit past 50% (book spine), snap back otherwise
export const DRAG_FOLLOW_SMOOTH = 0.045; // responsive 1:1 cursor tracking without jitter
export const HOVER_PEEK_RAD = 0.024;
