/**
 * Google-Drive-Sync for the whole app: status, connect / switch off for the settings, and the
 * automatic sync (on start, when the app comes back, and a few seconds after packs changed).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { DriveSyncBridge, type DriveSyncStatus } from '../native/driveSync';
import type { StickerPackInfo } from '../types';
import { changedHere, packsSignature, skippedText, syncError } from './driveSyncLogic';
import { showError } from '../components/ui/appDialog';

/** Wait after the last pack change before syncing, so a burst of edits is one upload. */
const CHANGE_DELAY_MS = 8_000;
/** Coming back to the app syncs at most this often. */
const FOREGROUND_GAP_MS = 60_000;

export interface DriveSync extends DriveSyncStatus {
  busy: boolean;
  /** Google's sign-in is open or the account is being read ("Wird verbunden …"). */
  connecting: boolean;
  error: string | null;
  /** Packs on this device, for "14 Packs" on the status card. */
  packCount: number;
  setWifiOnly: (on: boolean) => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  syncNow: () => Promise<void>;
}

export function useDriveSync(packs: StickerPackInfo[], onPacksChanged: () => void): DriveSync {
  const [status, setStatus] = useState<DriveSyncStatus>({ enabled: false, account: null, lastSync: 0, wifiOnly: false });
  const [busy, setBusy] = useState(false);
  const [connecting, setConnecting] = useState(false);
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
      setError(skippedText(summary));
      if (changedHere(summary)) reload.current();
    } catch (e) {
      setError(syncError((e as { code?: string }).code));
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

  // Only the sign-in waits here; the first sync then runs in the background like every other one.
  const connect = useCallback(async () => {
    setConnecting(true);
    let next: DriveSyncStatus | null = null;
    try {
      next = await DriveSyncBridge.connect();
    } catch (e) {
      showError('Abgleich hat nicht geklappt', e, 'Prüf deine Verbindung und versuch es nochmal.');
    } finally {
      setConnecting(false);
    }
    if (next) {
      setStatus(next);
      setError(null);
      void run();
    }
  }, [run]);

  const setWifiOnly = useCallback(async (on: boolean) => {
    try {
      setStatus(await DriveSyncBridge.setWifiOnly(on));
    } catch {
      // Outside Android there is no sync.
    }
  }, []);

  const disconnect = useCallback(async () => {
    setStatus(await DriveSyncBridge.disconnect());
    setError(null);
  }, []);

  return { ...status, busy, connecting, error, packCount: packs.length, setWifiOnly, connect, disconnect, syncNow: run };
}
