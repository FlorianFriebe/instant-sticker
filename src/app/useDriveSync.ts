/**
 * Google-Drive-Sync for the whole app: status, connect / switch off for the settings, and the
 * automatic sync (on start, when the app comes back, and a few seconds after packs changed).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Platform } from 'react-native';
import { errorMessage } from '../errorMessage';
import { DriveSyncBridge, type DriveSyncStatus } from '../native/driveSync';
import type { StickerPackInfo } from '../types';
import { changedHere, packsSignature } from './driveSyncLogic';

/** Wait after the last pack change before syncing, so a burst of edits is one upload. */
const CHANGE_DELAY_MS = 8_000;
/** Coming back to the app syncs at most this often. */
const FOREGROUND_GAP_MS = 60_000;

export interface DriveSync extends DriveSyncStatus {
  busy: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  syncNow: () => Promise<void>;
}

export function useDriveSync(packs: StickerPackInfo[], onPacksChanged: () => void): DriveSync {
  const [status, setStatus] = useState<DriveSyncStatus>({ enabled: false, account: null, lastSync: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);
  const lastRun = useRef(0);
  const reload = useRef(onPacksChanged);
  useEffect(() => {
    reload.current = onPacksChanged;
  }, [onPacksChanged]);

  const refreshStatus = useCallback(async () => {
    try {
      setStatus(await DriveSyncBridge.status());
    } catch {
      // Outside Android there is no sync.
    }
  }, []);

  const run = useCallback(async () => {
    if (running.current || Platform.OS !== 'android') return;
    running.current = true;
    lastRun.current = Date.now();
    setBusy(true);
    try {
      const summary = await DriveSyncBridge.syncNow();
      setError(null);
      if (changedHere(summary)) reload.current();
    } catch (e) {
      const code = (e as { code?: string }).code;
      setError(code === 'NEEDS_CONSENT' ? 'Bitte neu verbinden.' : 'Abgleich gerade nicht möglich.');
    } finally {
      running.current = false;
      setBusy(false);
      await refreshStatus();
    }
  }, [refreshStatus]);

  // Start and coming back to the app.
  useEffect(() => {
    DriveSyncBridge.status()
      .then(setStatus)
      .catch(() => {})
      .then(() => run());
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && Date.now() - lastRun.current > FOREGROUND_GAP_MS) void run();
    });
    return () => sub.remove();
  }, [refreshStatus, run]);

  // Packs changed here: sync a little later.
  const signature = packsSignature(packs);
  const seen = useRef<string | null>(null);
  useEffect(() => {
    if (!status.enabled) return;
    if (seen.current === null || seen.current === signature) {
      seen.current = signature;
      return;
    }
    seen.current = signature;
    const t = setTimeout(() => void run(), CHANGE_DELAY_MS);
    return () => clearTimeout(t);
  }, [signature, status.enabled, run]);

  const connect = useCallback(async () => {
    setBusy(true);
    try {
      const next = await DriveSyncBridge.connect();
      if (next) {
        setStatus(next);
        setError(null);
        reload.current();
      }
    } catch (e) {
      Alert.alert('Google Drive', errorMessage(e));
    } finally {
      setBusy(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    setStatus(await DriveSyncBridge.disconnect());
    setError(null);
  }, []);

  return { ...status, busy, error, connect, disconnect, syncNow: run };
}
