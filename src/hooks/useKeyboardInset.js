import { useEffect, useState } from "react";

/**
 * How far the on-screen keyboard covers the page from the bottom, in pixels,
 * while `active`. Null when there's no keyboard, so desktops change nothing.
 */
export function useKeyboardInset(active) {
  const [inset, setInset] = useState(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!active || !viewport) {
      setInset(null);
      return;
    }
    const measure = () => {
      const covered =
        window.innerHeight - (viewport.height + viewport.offsetTop);
      // Small differences are browser bars, not a keyboard
      setInset(covered > 120 ? Math.round(covered) : null);
    };
    measure();
    viewport.addEventListener("resize", measure);
    viewport.addEventListener("scroll", measure);
    return () => {
      viewport.removeEventListener("resize", measure);
      viewport.removeEventListener("scroll", measure);
    };
  }, [active]);

  return inset;
}
