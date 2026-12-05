export interface SpringPreset {
  readonly omega: number;
  readonly zeta: number;
}

export interface SpringState {
  value: number;
  velocity: number;
}

/** Heavy hardcover center shift with gentle settle */
export const SPRING_BOOK_CENTER: SpringPreset = { omega: 15.0, zeta: 0.82 };

/** Snappy studio prop hover lift and magnetic tilt */
export const SPRING_PROP_HOVER: SpringPreset = { omega: 22.0, zeta: 0.68 };

/** Articulated bookmark ribbon pendulum sway */
export const SPRING_RIBBON: SpringPreset = { omega: 18.0, zeta: 0.42 };

export function createSpringState(initial = 0): SpringState {
  return { value: initial, velocity: 0 };
}

/**
 * Deterministic semi-implicit Euler 2nd-order damped harmonic oscillator step.
 */
export function stepSpring1D(
  state: SpringState,
  target: number,
  preset: SpringPreset,
  delta: number
): number {
  const dt = Math.min(delta, 0.033);
  const diff = target - state.value;
  if (Math.abs(diff) < 1e-4 && Math.abs(state.velocity) < 1e-4) {
    state.value = target;
    state.velocity = 0;
    return target;
  }

  const acc =
    preset.omega * preset.omega * diff - 2 * preset.zeta * preset.omega * state.velocity;
  state.velocity += acc * dt;
  state.value += state.velocity * dt;
  return state.value;
}
