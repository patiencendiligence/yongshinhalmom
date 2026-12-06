/**
 * Small timer state machine for "speak when idle" behaviour.
 * - Fires `fire()` once after a random delay, only while `isEnabled()` is true.
 * - If the tab is hidden when the timer elapses, it waits another round instead of firing.
 * - Stops after `maxUnattended` consecutive fires; `bump()` (user activity) resets that
 *   counter and restarts the countdown.
 */
export interface IdleSchedulerDeps {
  isEnabled: () => boolean;
  isVisible: () => boolean;
  fire: () => void;
  minDelayMs: number;
  maxDelayMs: number;
  maxUnattended: number;
  random?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

export interface IdleScheduler {
  schedule: () => void;
  clear: () => void;
  bump: () => void;
  readonly unattended: number;
}

export function createIdleScheduler(deps: IdleSchedulerDeps): IdleScheduler {
  const random = deps.random ?? Math.random;
  const setTimer = deps.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = deps.clearTimer ?? ((h) => clearTimeout(h as ReturnType<typeof setTimeout>));
  let handle: unknown = null;
  let unattended = 0;

  const clear = () => {
    if (handle !== null) {
      clearTimer(handle);
      handle = null;
    }
  };

  const schedule = () => {
    clear();
    if (!deps.isEnabled() || unattended >= deps.maxUnattended) return;
    const delay = deps.minDelayMs + random() * (deps.maxDelayMs - deps.minDelayMs);
    handle = setTimer(() => {
      handle = null;
      if (!deps.isEnabled()) return;
      if (!deps.isVisible()) {
        schedule();
        return;
      }
      unattended += 1;
      deps.fire();
    }, delay);
  };

  const bump = () => {
    unattended = 0;
    schedule();
  };

  return {
    schedule,
    clear,
    bump,
    get unattended() {
      return unattended;
    },
  };
}
