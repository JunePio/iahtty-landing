export type ActiveDragKind =
  | 'none'
  | 'cover-open'
  | 'cover-close'
  | 'sheet-next'
  | 'sheet-prev';

export interface BookMotionState {
  pointerX: number;
  pointerY: number;
  pointerVelX: number;
  pointerVelY: number;
  pointerSpeed: number;
  /** Active drag mode locked once horizontal movement exceeds DRAG_DEADZONE_PX */
  dragKind: ActiveDragKind;
  /** Sheet index (0..7) owned by the active drag, or -1 when idle */
  dragSheetIndex: number;
  /** Normalized live drag progress in [0, 1]: 0 = start side, 0.5 = book spine (90°), 1 = opposite side (180°) */
  dragProgress: number;
  /** Vertical grab bias in [-1, 1] (-1 = bottom corner, +1 = top corner) driving subtle corner peel */
  dragGrabY: number;
  isDragging: boolean;
  lastDragEndAt: number;
  /** Live visual front cover opening progress in [0, 1] shared across HardcoverBook, BookSheet, and CameraRig */
  coverProgress: number;
  /** Live visual intro presentation progress in [0, 1]: 0 = lying on tabletop, 1 = upright hero cover */
  presentProgress: number;
  /** Timestamp (performance.now()) when book launches from tabletop for ribbon / bokeh impulses */
  lastPresentAt: number;
  /** Live angle (rad) of the 12-object elliptical tabletop orbit ring */
  orbitAngle: number;
  /** Inertial angular velocity (rad/s) imparted by horizontal background drag */
  orbitAngularVel: number;
  /** Smoothed auto-orbit speed factor in [0, 1] (slows on hover, pauses on inspect) */
  orbitSpeedFactor: number;
  /** True while user drags horizontally to spin the 12-object orbit ring */
  isOrbitDragging: boolean;
  /** Non-null while pointer hovers an interactive 3D studio prop so canvas drag never hijacks prop clicks */
  hoveredPropId: string | null;
  /** Timestamp (performance.now()) & direction (+1 next / -1 prev) of last flip step for air-gust / ribbon impulses */
  lastFlipAt: number;
  lastFlipDir: 1 | -1;
  /** Timestamp until which dynamic ContactShadows should continue rebaking */
  propTransitionUntil: number;
  /** Shared responsive framing metrics updated each frame by CameraRig */
  cameraBaseZ: number;
  visibleHalfWidth: number;
}

export const bookMotionState: BookMotionState = {
  pointerX: 0,
  pointerY: 0,
  pointerVelX: 0,
  pointerVelY: 0,
  pointerSpeed: 0,
  dragKind: 'none',
  dragSheetIndex: -1,
  dragProgress: 0,
  dragGrabY: -0.6,
  isDragging: false,
  lastDragEndAt: 0,
  coverProgress: 0,
  presentProgress: 0,
  lastPresentAt: 0,
  orbitAngle: 0.35,
  orbitAngularVel: 0,
  orbitSpeedFactor: 1,
  isOrbitDragging: false,
  hoveredPropId: null,
  lastFlipAt: 0,
  lastFlipDir: 1,
  propTransitionUntil: 0,
  cameraBaseZ: 3.8,
  visibleHalfWidth: 2.2,
};

export function resetBookMotionState(): void {
  bookMotionState.pointerX = 0;
  bookMotionState.pointerY = 0;
  bookMotionState.pointerVelX = 0;
  bookMotionState.pointerVelY = 0;
  bookMotionState.pointerSpeed = 0;
  bookMotionState.dragKind = 'none';
  bookMotionState.dragSheetIndex = -1;
  bookMotionState.dragProgress = 0;
  bookMotionState.dragGrabY = -0.6;
  bookMotionState.isDragging = false;
  bookMotionState.lastDragEndAt = 0;
  bookMotionState.coverProgress = 0;
  bookMotionState.presentProgress = 0;
  bookMotionState.lastPresentAt = 0;
  bookMotionState.orbitAngle = 0.35;
  bookMotionState.orbitAngularVel = 0;
  bookMotionState.orbitSpeedFactor = 1;
  bookMotionState.isOrbitDragging = false;
  bookMotionState.hoveredPropId = null;
  bookMotionState.lastFlipAt = 0;
  bookMotionState.lastFlipDir = 1;
  bookMotionState.propTransitionUntil = 0;
  bookMotionState.cameraBaseZ = 3.8;
  bookMotionState.visibleHalfWidth = 2.2;
}
