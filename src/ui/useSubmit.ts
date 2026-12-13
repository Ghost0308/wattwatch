import { useCallback, useRef, useState } from "react";

/**
 * Runs a save at most once at a time. A double tap lands before React has
 * re-rendered the button as disabled, so the guard is a ref, not just state.
 */
export function useSubmit() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async (task: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await task();
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  return { busy, run };
}
