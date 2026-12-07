import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { WaStickerBridge } from '../native/waSticker';
import {
  DISMISSED_KEY,
  LATEST_RELEASE_URL,
  RECHECK_MS,
  parseLatestRelease,
  shouldOffer,
  type LatestRelease,
} from './updateLogic';

const TIMEOUT_MS = 8000;

async function fetchLatest(): Promise<LatestRelease | null> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(LATEST_RELEASE_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: abort.signal,
    });
    return res.ok ? parseLatestRelease(await res.json()) : null;
  } finally {
    clearTimeout(timer);
  }
}

interface UpdateFound {
  installedName: string;
  offer: LatestRelease;
}

/** Outcome of "Nach Update suchen" in the settings. */
export type ManualCheck = 'checking' | 'current' | 'found' | 'store' | 'offline';

/**
 * The newer release to offer, or null (no Android, Play Store install, offline, up to date, dismissed).
 * [ignoreDismissed]: asked by hand, so a version answered with "Später" is offered again.
 */
async function findUpdate(ignoreDismissed = false): Promise<UpdateFound | null> {
  try {
    const installed = await WaStickerBridge.getAppVersion();
    if (!installed || installed.fromStore || installed.code <= 1) return null;
    const [latest, dismissed] = await Promise.all([
      fetchLatest(),
      ignoreDismissed ? Promise.resolve(null) : WaStickerBridge.getAppValue(DISMISSED_KEY),
    ]);
    const dismissedCode = dismissed ? Number(dismissed) : null;
    const offer = shouldOffer(installed, latest, Number.isFinite(dismissedCode) ? dismissedCode : null);
    return offer && latest ? { installedName: installed.name, offer: latest } : null;
  } catch {
    return null;
  }
}

/** "Nach Update suchen": like the automatic check, but says why nothing is offered. */
async function checkByHand(): Promise<{ result: ManualCheck; found: UpdateFound | null }> {
  try {
    const installed = await WaStickerBridge.getAppVersion();
    if (installed?.fromStore) return { result: 'store', found: null };
    const latest = await fetchLatest();
    if (!latest) return { result: 'offline', found: null };
    const found = await findUpdate(true);
    return { result: found ? 'found' : 'current', found };
  } catch {
    return { result: 'offline', found: null };
  }
}

/**
 * Looks on GitHub for a newer release at start and when the app comes back after a few hours.
 * Silent when offline or anything fails; "Später" hides that version until the next one.
 * [checkNow] is the settings' "Nach Update suchen": the result lands in [manual].
 */
export function useUpdateCheck() {
  const [found, setFound] = useState<UpdateFound | null>(null);
  const lastCheck = useRef(0);

  useEffect(() => {
    let alive = true;
    const check = () => {
      lastCheck.current = Date.now();
      findUpdate().then((next) => {
        if (alive && next) setFound(next);
      });
    };
    check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && Date.now() - lastCheck.current >= RECHECK_MS) check();
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  const [manual, setManual] = useState<ManualCheck | null>(null);
  const checkNow = useCallback(() => {
    setManual('checking');
    checkByHand().then(({ result, found: next }) => {
      setManual(result);
      if (next) setFound(next);
    });
  }, []);

  const offer = found?.offer ?? null;

  const download = useCallback(() => {
    if (!offer) return;
    Linking.openURL(offer.url).catch(() => {});
    setFound(null);
  }, [offer]);

  const later = useCallback(() => {
    if (offer) WaStickerBridge.setAppValue(DISMISSED_KEY, String(offer.code)).catch(() => {});
    setFound(null);
  }, [offer]);

  return { offer, installedName: found?.installedName ?? null, download, later, manual, checkNow };
}
