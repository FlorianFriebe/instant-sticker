/** Bridge to DriveSyncModule.kt: Google-Drive-Sync of all packs (connect, switch off, status, sync now). */
import { NativeModules } from 'react-native';

/** State of the sync on this device. */
export interface DriveSyncStatus {
  enabled: boolean;
  /** The Google account's e-mail, when known. */
  account: string | null;
  /** Time of the last successful sync in ms, 0 = never. */
  lastSync: number;
  /** "Nur im WLAN": with mobile data the sync waits (rejects with WAIT_WIFI). */
  wifiOnly: boolean;
}

/** What one sync run changed. */
export interface DriveSyncSummary {
  uploaded: number;
  downloaded: number;
  deleted: number;
  /** Second packs for stickers that did not fit when merging. */
  copies: number;
  /** Packs changed on two devices whose stickers were merged. */
  merged: number;
  /** Packs skipped because something was wrong with them; the others are up to date. */
  failed: number;
}

interface NativeDriveSyncModuleType {
  status(): Promise<DriveSyncStatus>;
  connect(): Promise<DriveSyncStatus | null>;
  disconnect(): Promise<DriveSyncStatus>;
  syncNow(): Promise<DriveSyncSummary | null>;
  setWifiOnly(on: boolean): Promise<DriveSyncStatus>;
}

const NativeDriveSync: NativeDriveSyncModuleType | undefined = NativeModules.DriveSyncModule;

function requireNative(): NativeDriveSyncModuleType {
  if (!NativeDriveSync) throw new Error('Der Abgleich geht nur in der Android-App.');
  return NativeDriveSync;
}

/** Typed bridge to DriveSyncModule.kt. */
export const DriveSyncBridge = {
  status(): Promise<DriveSyncStatus> {
    return requireNative().status();
  },

  /** Google's consent dialog (first time); resolves once the account is known (the first sync runs after); null when cancelled. */
  connect(): Promise<DriveSyncStatus | null> {
    return requireNative().connect();
  },

  /** Switches the sync off on this device; packs and the Drive copy stay. */
  disconnect(): Promise<DriveSyncStatus> {
    return requireNative().disconnect();
  },

  /** "Nur im WLAN" on or off. */
  setWifiOnly(on: boolean): Promise<DriveSyncStatus> {
    return requireNative().setWifiOnly(on);
  },

  /**
   * One sync run; null when the sync is off. Rejects with code NEEDS_CONSENT when Google wants a new OK,
   * WAIT_WIFI when only WLAN is allowed and the phone is on mobile data.
   */
  syncNow(): Promise<DriveSyncSummary | null> {
    return requireNative().syncNow();
  },
};
