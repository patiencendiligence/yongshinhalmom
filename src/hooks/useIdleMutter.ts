import { useCallback, useEffect, useRef } from "react";
import { createIdleScheduler, IdleScheduler } from "../lib/idleScheduler";
import { fetchMutter } from "../services/mutterService";
import type { MutterFace } from "../lib/mutterPicker";

interface UseIdleMutterOptions {
  /** Mutters are only scheduled while this is true (quiet home screen, bubble hidden). */
  enabled: boolean;
  lang: string;
  onMutter: (mutter: { face?: MutterFace }, text: string) => void;
}

const MIN_DELAY_MS = 12000;
const MAX_DELAY_MS = 25000;
const MAX_UNATTENDED = 5;

/**
 * Makes the NPC mutter a server-provided line after a quiet spell.
 * Returns `bump()`, to be called on user activity (restarts the countdown, resets the unattended count).
 */
export function useIdleMutter({ enabled, lang, onMutter }: UseIdleMutterOptions) {
  const latest = useRef({ enabled, lang, onMutter });
  latest.current = { enabled, lang, onMutter };

  const lastIndexRef = useRef(-1);
  const epochRef = useRef(0);
  const inflightRef = useRef(false);
  const serverDisabledRef = useRef(false);
  const schedulerRef = useRef<IdleScheduler | null>(null);

  if (!schedulerRef.current) {
    const isVisible = () => typeof document === "undefined" || document.visibilityState === "visible";
    schedulerRef.current = createIdleScheduler({
      isEnabled: () => latest.current.enabled && !serverDisabledRef.current,
      isVisible,
      fire: () => {
        if (inflightRef.current) return;
        inflightRef.current = true;
        const epoch = epochRef.current;
        void fetchMutter({ lang: latest.current.lang, last: lastIndexRef.current, hour: new Date().getHours() })
          .then((result) => {
            if (result.status === "disabled") {
              serverDisabledRef.current = true;
              return;
            }
            if (result.status === "error") {
              schedulerRef.current?.schedule();
              return;
            }
            const current = latest.current;
            if (!current.enabled || epoch !== epochRef.current) return;
            if (!isVisible()) {
              schedulerRef.current?.schedule();
              return;
            }
            lastIndexRef.current = result.mutter.index;
            current.onMutter({ face: result.mutter.face }, result.mutter.text);
          })
          .finally(() => {
            inflightRef.current = false;
          });
      },
      minDelayMs: MIN_DELAY_MS,
      maxDelayMs: MAX_DELAY_MS,
      maxUnattended: MAX_UNATTENDED,
    });
  }

  useEffect(() => {
    const scheduler = schedulerRef.current!;
    scheduler.schedule();
    return () => scheduler.clear();
  }, [enabled]);

  const bump = useCallback(() => {
    epochRef.current += 1;
    schedulerRef.current?.bump();
  }, []);

  return { bump };
}
