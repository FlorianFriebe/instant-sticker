/** Saved settings and system hooks: appearance, vibration, onboarding, Sticker-Magnet, quick tile, widgets. */
import type {
  AppVersion,
  AppearanceMode,
  InstalledApp,
  OverlaySettings,
  PlacedWidget,
  StorageUsage,
} from '../../types';
import { NativeWaSticker, requireNative } from './nativeModule';

export const settingsBridge = {
  async saveEditorDraft(json: string): Promise<void> {
    return requireNative().saveEditorDraft(json);
  },
  async loadEditorDraft(): Promise<string | null> {
    return requireNative().loadEditorDraft();
  },
  /** "Wieder bearbeiten": keeps the editor state of a saved sticker (false = not kept, e.g. too big). */
  async saveStickerProject(packId: string, fileName: string, json: string): Promise<boolean> {
    if (!NativeWaSticker) return false;
    return NativeWaSticker.saveStickerProject(packId, fileName, json);
  },
  /** Editor state of a pack sticker, or null (older sticker, or outside Android). */
  async loadStickerProject(packId: string, fileName: string): Promise<string | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.loadStickerProject(packId, fileName);
  },
  async discardEditorDraft(id: string): Promise<void> {
    return requireNative().discardEditorDraft(id);
  },
  async getOverlaySettings(): Promise<OverlaySettings> {
    if (!NativeWaSticker) {
      return { autoOpenEnabled: false };
    }
    return NativeWaSticker.getOverlaySettings();
  },

  async updateOverlaySettings(settings: OverlaySettings): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.updateOverlaySettings(settings.autoOpenEnabled);
  },

  /** Saved "Erscheinungsbild"; "system" outside Android or when nothing is saved. */
  async getAppearanceMode(): Promise<AppearanceMode> {
    if (!NativeWaSticker) return 'system';
    const mode = await NativeWaSticker.getAppearanceMode();
    return mode === 'light' || mode === 'dark' ? mode : 'system';
  },

  async setAppearanceMode(mode: AppearanceMode): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.setAppearanceMode(mode);
  },

  /** The emojis the phone's font cannot draw (they would show as a box); empty outside Android. */
  async missingEmojis(emojis: string[]): Promise<string[]> {
    if (!NativeWaSticker) return [];
    return NativeWaSticker.missingEmojis(emojis);
  },

  /** A small saved value (text, e.g. JSON); null outside Android or when nothing is saved. */
  async getAppValue(key: string): Promise<string | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.getAppValue(key);
  },

  /** Saves (or with null forgets) a small value on the phone. */
  async setAppValue(key: string, value: string | null): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.setAppValue(key, value);
  },

  /** The app's widgets on the home screen; [] outside Android. */
  async getPlacedWidgets(): Promise<PlacedWidget[]> {
    if (!NativeWaSticker) return [];
    return NativeWaSticker.getPlacedWidgets();
  },

  /** Opens "Widget anpassen" (native page) for one widget; no-op outside Android. */
  async openWidgetSettings(widgetId: number): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.openWidgetSettings(widgetId);
  },

  /** "Vibration" setting; true outside Android or when nothing is saved. */
  async isHapticsEnabled(): Promise<boolean> {
    if (!NativeWaSticker) return true;
    return NativeWaSticker.isHapticsEnabled();
  },

  async setHapticsEnabled(enabled: boolean): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.setHapticsEnabled(enabled);
  },

  /** Plays one haptic on the vibration motor; no-op outside Android. Use `haptic()` from src/motion. */
  haptic(kind: string): void {
    NativeWaSticker?.haptic(kind);
  },

  /**
   * Turns off Android's edge back gesture (left and right) in a band of the
   * screen, in measureInWindow dp; heightDp 0 gives it back. No-op outside Android.
   */
  setBackGestureGuard(topDp: number, heightDp: number): void {
    NativeWaSticker?.setBackGestureGuard(topDp, heightDp);
  },

  /** "Nur bestimmte Apps": app names from screenshots on the phone; [] outside Android. */
  async getScreenshotApps(): Promise<string[]> {
    if (!NativeWaSticker) return [];
    return NativeWaSticker.getScreenshotApps();
  },

  /** "Andere App suchen": apps with a launcher icon, sorted by name; [] outside Android. */
  async getLaunchableApps(): Promise<InstalledApp[]> {
    if (!NativeWaSticker) return [];
    return NativeWaSticker.getLaunchableApps();
  },

  async getManufacturer(): Promise<string> {
    return NativeWaSticker?.getManufacturer() ?? "";
  },

  /** Installed version; null outside Android. */
  async getAppVersion(): Promise<AppVersion | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.getAppVersion();
  },

  /** "Speicherplatz": bytes used by packs and cache; zeros outside Android. */
  async getStorageUsage(): Promise<StorageUsage> {
    if (!NativeWaSticker) return { packsBytes: 0, cacheBytes: 0 };
    return NativeWaSticker.getStorageUsage();
  },

  /** "Zwischenspeicher leeren": empties the app cache, resolves the bytes freed (0 outside Android). */
  async clearCache(): Promise<number> {
    if (!NativeWaSticker) return 0;
    return NativeWaSticker.clearCache();
  },

  /** True once the intro was finished or skipped; also true outside Android. */
  async isOnboardingDone(): Promise<boolean> {
    if (!NativeWaSticker) return true;
    return NativeWaSticker.isOnboardingDone();
  },

  async setOnboardingDone(done = true): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.setOnboardingDone(done);
  },

  async isWatcherRunning(): Promise<boolean> {
    if (!NativeWaSticker) return false;
    return NativeWaSticker.isWatcherRunning();
  },

  async setWatcherRunning(enabled: boolean): Promise<boolean> {
    return requireNative().setWatcherRunning(enabled);
  },

  async requestAddQuickTile(): Promise<
    'added' | 'already_added' | 'dismissed' | 'manual'
  > {
    return requireNative().requestAddQuickTile();
  },

  /** Whether the Sticker-Magnet tile already sits in the quick settings; false outside Android. */
  async isQuickTileAdded(): Promise<boolean> {
    if (!NativeWaSticker) return false;
    return NativeWaSticker.isQuickTileAdded();
  },

  /** Tab a homescreen-widget tap asked for ("create" / "packs"); cleared on read. */
  async consumePendingTab(): Promise<string | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.consumePendingTab();
  },
};
