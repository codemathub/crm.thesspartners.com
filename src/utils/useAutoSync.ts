import { useEffect, useRef } from 'react';

/**
 * Keeps Web Admin views synced automatically with mobile & backend changes:
 * - Refreshes immediately when the browser tab regains focus or visibility
 * - Silently polls at a gentle interval while the tab is visible
 */
export function useAutoSync(syncFn: () => void, intervalMs = 15000) {
  const fnRef = useRef(syncFn);
  fnRef.current = syncFn;

  useEffect(() => {
    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        fnRef.current();
      }
    };

    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fnRef.current();
      }
    }, intervalMs);

    return () => {
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
      window.clearInterval(timer);
    };
  }, [intervalMs]);
}
