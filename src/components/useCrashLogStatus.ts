import { useCallback, useEffect, useState } from 'react';
import { CrashLogBridge, type CrashLogStatus } from '../native/crashLog';

/** Crash-log status, re-read whenever [active] turns true (e.g. Settings opened). */
export function useCrashLogStatus(active: boolean) {
  const [status, setStatus] = useState<CrashLogStatus>({ count: 0, unseen: false });

  const refresh = useCallback(() => {
    // Status is only a hint: on failure keep the last known value.
    CrashLogBridge.getStatus().then(setStatus, () => {});
  }, []);

  useEffect(() => {
    if (!active) return;
    let alive = true;
    CrashLogBridge.getStatus().then(
      (next) => {
        if (alive) setStatus(next);
      },
      () => {}
    );
    return () => {
      alive = false;
    };
  }, [active]);

  const share = useCallback(async () => {
    try {
      return await CrashLogBridge.share();
    } catch {
      return false;
    } finally {
      refresh();
    }
  }, [refresh]);

  const dismiss = useCallback(async () => {
    try {
      await CrashLogBridge.markSeen();
    } finally {
      refresh();
    }
  }, [refresh]);

  return { status, share, dismiss };
}
