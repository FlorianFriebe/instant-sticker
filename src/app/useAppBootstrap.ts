import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { loadHapticsSetting } from '../motion';
import { logHandledError } from '../native/crashLog';
import { WaStickerBridge, waStickerEmitter } from '../native/waSticker';
import type { LoadedMedia } from '../types';

interface AppBootstrapArgs {
  refreshPacks: () => Promise<void>;
  refreshInboxAndSettings: () => Promise<void>;
  /** Shared or captured media to open in the editor. */
  onSharedMedia: (media: LoadedMedia) => void;
  restoreEditor: () => Promise<void>;
  onWatcherChanged: (running: boolean) => void;
}

/**
 * Start-up and app-wide native events: loads settings and data, opens media shared to the app,
 * follows the Sticker-Magnet state and refreshes when the app comes back to the front.
 * Returns whether the intro should show (null until the saved flag is read).
 */
export function useAppBootstrap({
  refreshPacks,
  refreshInboxAndSettings,
  onSharedMedia,
  restoreEditor,
  onWatcherChanged,
}: AppBootstrapArgs) {
  /** Null until the saved flag is read, so the intro never flashes for returning users. */
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      loadHapticsSetting();
      WaStickerBridge.isOnboardingDone()
        .then((done) => mounted && setShowOnboarding(!done))
        .catch(() => mounted && setShowOnboarding(false));
      await Promise.all([refreshPacks(), refreshInboxAndSettings()]);
      try {
        const shared = await WaStickerBridge.getInitialSharedMedia();
        if (shared && mounted) {
          onSharedMedia(shared);
          await WaStickerBridge.clearSharedMedia();
          return;
        }
      } catch (e) {
        logHandledError('Geteiltes Bild öffnen', e);
      }
      if (mounted) await restoreEditor();
    };

    bootstrap();

    const shareSub = waStickerEmitter?.addListener(
      'onSharedMedia',
      (raw: unknown) => {
        const incoming = raw as LoadedMedia | null;
        if (incoming?.uri) {
          onSharedMedia(incoming);
          WaStickerBridge.clearSharedMedia().catch(() => {});
        }
      }
    );

    const watcherSub = waStickerEmitter?.addListener(
      'onWatcherStateChanged',
      (running: unknown) => {
        onWatcherChanged(Boolean(running));
        refreshInboxAndSettings();
      }
    );

    // Refresh packs, inbox & settings whenever returning from TikTok / WhatsApp!
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshPacks();
        refreshInboxAndSettings();
      }
    });

    return () => {
      mounted = false;
      shareSub?.remove();
      watcherSub?.remove();
      appStateSub.remove();
    };
    // Runs once per refresh-function identity, like before the split; the callbacks only set state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshPacks, refreshInboxAndSettings]);

  return {
    showOnboarding,
    finishOnboarding: () => setShowOnboarding(false),
    /** "Einführung ansehen" in the settings. */
    replayOnboarding: () => setShowOnboarding(true),
  };
}
