import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { easing } from 'maath';
import * as THREE from 'three';
import { COVER_HEIGHT, COVER_WIDTH } from './bookConstants';
import { bookMotionState } from './bookMotionState';

interface CameraRigProps {
  isOpen: boolean;
  isFlipping: boolean;
  zoomed: boolean;
  drawerOpen: boolean;
  reducedMotion: boolean;
}

export function CameraRig({
  isOpen,
  isFlipping,
  zoomed,
  drawerOpen,
  reducedMotion,
}: CameraRigProps) {
  const { camera, size } = useThree();
  const lookAtVec = useMemo(() => new THREE.Vector3(0, 0.02, 0), []);
  const prevRawPointerRef = useRef({ x: 0, y: 0 });
  const rollZRef = useRef(0);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const motionMuted = reducedMotion || drawerOpen;

    // 1. Compute smoothed pointer position & velocity kinematics once per frame
    const rawPx = motionMuted ? 0 : state.pointer.x;
    const rawPy = motionMuted ? 0 : state.pointer.y;

    const dtSafe = Math.max(delta, 0.008);
    const rawVx = motionMuted
      ? 0
      : THREE.MathUtils.clamp((rawPx - prevRawPointerRef.current.x) / dtSafe, -6.0, 6.0);
    const rawVy = motionMuted
      ? 0
      : THREE.MathUtils.clamp((rawPy - prevRawPointerRef.current.y) / dtSafe, -6.0, 6.0);

    prevRawPointerRef.current.x = rawPx;
    prevRawPointerRef.current.y = rawPy;

    if (reducedMotion) {
      bookMotionState.pointerX = 0;
      bookMotionState.pointerY = 0;
      bookMotionState.pointerVelX = 0;
      bookMotionState.pointerVelY = 0;
      bookMotionState.pointerSpeed = 0;
    } else {
      easing.damp(bookMotionState, 'pointerX', rawPx, 0.14, delta);
      easing.damp(bookMotionState, 'pointerY', rawPy, 0.14, delta);
      easing.damp(bookMotionState, 'pointerVelX', rawVx, 0.14, delta);
      easing.damp(bookMotionState, 'pointerVelY', rawVy, 0.14, delta);
      bookMotionState.pointerSpeed = Math.hypot(
        bookMotionState.pointerVelX,
        bookMotionState.pointerVelY
      );
    }

    // 2. Responsive FOV framing smoothly tracking live cover open/drag progress
    const persp = camera as THREE.PerspectiveCamera;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(persp.fov) / 2);
    const aspect = size.width / Math.max(1, size.height);

    const openFrac = reducedMotion ? (isOpen ? 1 : 0) : bookMotionState.coverProgress;
    const presentP = bookMotionState.presentProgress;
    const bookW = COVER_WIDTH * (1 + openFrac);
    const bookH = COVER_HEIGHT;
    const heightFill = THREE.MathUtils.lerp(0.78, zoomed ? 0.95 : 0.83, openFrac);
    const widthFill = THREE.MathUtils.lerp(0.88, zoomed ? 0.97 : 0.93, openFrac);

    const distForHeight = bookH / (2 * tanHalfFov * heightFill);
    const distForWidth = bookW / (2 * tanHalfFov * aspect * widthFill);
    const restingZBoost = THREE.MathUtils.lerp(0.32, 0, presentP);
    const flightBreatheZ = reducedMotion ? 0 : Math.sin(Math.PI * presentP) * 0.18;
    const targetZBase = Math.max(distForHeight, distForWidth) + restingZBoost;

    bookMotionState.cameraBaseZ = targetZBase;
    bookMotionState.visibleHalfWidth = targetZBase * tanHalfFov * aspect;

    // 3. Inertial velocity micro-dolly + page-turn & fly-in breathing (calmed during active drag)
    const dragCalm = bookMotionState.isDragging ? 0.2 : 1;
    const velDolly =
      motionMuted || bookMotionState.isDragging
        ? 0
        : 0.035 * Math.min(1, bookMotionState.pointerSpeed / 4.0);
    const flipDolly = reducedMotion || !isFlipping || bookMotionState.isDragging ? 0 : 0.065;
    const targetZ = targetZBase + velDolly + flipDolly + flightBreatheZ;

    const px = bookMotionState.pointerX * dragCalm;
    const py = bookMotionState.pointerY * dragCalm;
    const vx = bookMotionState.pointerVelX * dragCalm;
    const vy = bookMotionState.pointerVelY * dragCalm;
    const uprightBaseY = THREE.MathUtils.lerp(0.03, 0.01, openFrac);
    const baseY = THREE.MathUtils.lerp(0.44, uprightBaseY, presentP);

    let panX = 0;
    let panY = 0;
    let lookX = 0;
    let lookY = THREE.MathUtils.lerp(-0.24, uprightBaseY + 0.01, presentP);

    if (!motionMuted) {
      if (openFrac < 0.5 && !isOpen) {
        const restScale = 0.55 + 0.45 * presentP;
        panX = (px * 0.095 + vx * 0.012) * restScale;
        panY = (py * 0.055 + vy * 0.008) * restScale;
      } else if (zoomed) {
        panX = px * 0.22;
        panY = py * 0.16;
        lookX = px * 0.2;
        lookY = baseY + py * 0.15;
      } else {
        panX = px * 0.048 + vx * 0.008;
        panY = py * 0.032 + vy * 0.006;
      }
    }

    if (reducedMotion) {
      camera.position.set(0, baseY, targetZBase);
      lookAtVec.set(0, lookY, 0);
      rollZRef.current = 0;
    } else {
      const camSmooth = presentP > 0.005 && presentP < 0.995 ? 0.16 : 0.26;
      easing.damp(camera.position, 'x', panX, camSmooth, delta);
      easing.damp(camera.position, 'y', baseY + panY, camSmooth, delta);
      easing.damp(camera.position, 'z', targetZ, camSmooth, delta);
      easing.damp(lookAtVec, 'x', lookX, 0.24, delta);
      easing.damp(lookAtVec, 'y', lookY, camSmooth, delta);

      const targetRollZ =
        motionMuted || zoomed || bookMotionState.isDragging
          ? 0
          : THREE.MathUtils.clamp(-vx * 0.0075, -0.03, 0.03);
      easing.damp(rollZRef, 'current', targetRollZ, 0.2, delta);
    }

    camera.lookAt(lookAtVec);
    if (Math.abs(rollZRef.current) > 1e-5) {
      camera.rotateZ(rollZRef.current);
    }
  });

  return null;
}
