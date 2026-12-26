import { useEffect, useState } from 'react';
import { AppState, Dimensions } from 'react-native';
import { preloadGalleryColumns } from '../components/CreateTab/galleryColumnsStore';
import { loadHapticsSetting } from '../motion';
import { showDialog } from '../components/ui/appDialog';
import { logHandledError } from '../native/crashLog';
import { WaStickerBridge, waStickerEmitter } from '../native/waSticker';
import type { LoadedMedia } from '../types';
import { loadNoticeTimes } from './noticeTime';

interface AppBootstrapArgs {
  refreshPacks: () => Promise<void>;
  refreshInboxAndSettings: () => Promise<void>;
  /** Shared or captured media to open in the editor. */
  onSharedMedia: (media: LoadedMedia) => void;
  restoreEditor: () => Promise<void>;
  onWatcherChanged: (running: boolean) => void;
}

/** Title of the dialog when a shared, dropped or caught file could not be opened. */
export const SHARED_MEDIA_FAILED_TITLE = 'Datei nicht geöffnet';

/** Shows why a file could not be opened; the native side keeps it until read once. */
function showSharedMediaError(message: string): void {
  showDialog({ title: SHARED_MEDIA_FAILED_TITLE, message, tone: 'error' });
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
      void loadNoticeTimes();
      const win = Dimensions.get('window');
      // Resolve onboarding, saved gallery columns, and inbox/magnet state together so the first
      // visible frame of CreateTab already has its final column count, header state and filter Y.
      const soundSupport = WaStickerBridge.refreshWhatsAppSoundSupport().catch((e) =>
        logHandledError('WhatsApp-Ton aktualisieren', e)
      );
      const packsReady = refreshPacks();
      const [onboardingDone] = await Promise.all([
        WaStickerBridge.isOnboardingDone().catch(() => true),
        preloadGalleryColumns(win.width, win.height),
        refreshInboxAndSettings(),
      ]);
      if (mounted) setShowOnboarding(!onboardingDone);
      await Promise.all([soundSupport, packsReady]);
      try {
        const shared = await WaStickerBridge.getInitialSharedMedia();
        if (shared && mounted) {
          // Work from before the app was closed comes back first, then the new picture asks for its place.
          await restoreEditor();
          onSharedMedia(shared);
          await WaStickerBridge.clearSharedMedia();
          return;
        }
      } catch (e) {
        logHandledError('Geteiltes Bild öffnen', e);
      }
      const failure = await WaStickerBridge.takeSharedMediaError().catch(() => null);
      if (failure && mounted) showSharedMediaError(failure);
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

    const failedSub = waStickerEmitter?.addListener('onSharedMediaFailed', (raw: unknown) => {
      if (typeof raw !== 'string' || !raw) return;
      showSharedMediaError(raw);
      WaStickerBridge.takeSharedMediaError().catch(() => {});
    });

    const watcherSub = waStickerEmitter?.addListener(
      'onWatcherStateChanged',
      (running: unknown) => {
        onWatcherChanged(Boolean(running));
        refreshInboxAndSettings();
      }
    );

    // Refresh packs, inbox & settings whenever returning from TikTok / WhatsApp,
    // and stop any playing sound preview as soon as the app leaves the foreground.
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void loadNoticeTimes();
        refreshPacks();
        refreshInboxAndSettings();
      } else {
        WaStickerBridge.stopSoundPreview().catch(() => {});
      }
    });

    return () => {
      mounted = false;
      shareSub?.remove();
      failedSub?.remove();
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
