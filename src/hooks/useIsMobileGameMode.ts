import { useEffect, useState } from "react";

const MOBILE_MAX_WIDTH = 768;

function detectMobileOrNarrow(): boolean {
  if (typeof window === "undefined") return false;
  const isNarrow = window.matchMedia(`(max-width: ${MOBILE_MAX_WIDTH}px)`).matches;
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isIPadOS =
    typeof navigator !== "undefined" &&
    navigator.maxTouchPoints > 1 &&
    /Macintosh/i.test(ua);

  return isNarrow || isMobileUA || isIPadOS;
}

export function useIsMobileGameMode(): boolean {
  // Initialize to false so SSR HTML and initial client hydration always match.
  const [isMobileGameMode, setIsMobileGameMode] = useState(false);

  useEffect(() => {
    const update = () => {
      setIsMobileGameMode(detectMobileOrNarrow());
    };

    update();

    const mq = window.matchMedia(`(max-width: ${MOBILE_MAX_WIDTH}px)`);
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", update);
    } else if (typeof (mq as any).addListener === "function") {
      (mq as any).addListener(update);
    }
    window.addEventListener("resize", update);

    return () => {
      if (typeof mq.removeEventListener === "function") {
        mq.removeEventListener("change", update);
      } else if (typeof (mq as any).removeListener === "function") {
        (mq as any).removeListener(update);
      }
      window.removeEventListener("resize", update);
    };
  }, []);

  return isMobileGameMode;
}
