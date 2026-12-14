/** Bridge to PackBackupModule.kt: back up, restore and share packs as a file. */
import { NativeModules } from 'react-native';

/** How a pack in a backup relates to the packs on the phone (RestorePlan.kt). */
export type RestoreMatch = 'new' | 'same' | 'conflict';

/** "Beide behalten" (add as its own pack), replace the pack with the same name, or leave it out. */
export type RestoreChoice = 'keep' | 'replace' | 'skip';

export interface RestorePackPreview {
  name: string;
  stickers: number;
  animated: boolean;
  match: RestoreMatch;
  /** What happens unless the person chooses otherwise. */
  choice: RestoreChoice;
}

/** What a backup holds, read before anything on the phone changes. */
export interface RestorePreview {
  packs: RestorePackPreview[];
  /** Packs in the file that could not be read. */
  skipped: number;
  /** The backup also carries settings (Mein Stil, colour slots, name …). */
  hasSettings: boolean;
}

/** Result of "Wiederherstellen" after the preview. */
export interface RestoreApplied {
  added: number;
  replaced: number;
  /** The settings were taken over. */
  settings: boolean;
}

interface NativePackBackupModuleType {
  exportAll(): Promise<number>;
  exportPacks(ids: string[]): Promise<number>;
  sharePacks(ids: string[]): Promise<number>;
  importBackup(): Promise<RestorePreview | null>;
  applyRestore(choices: RestoreChoice[], withSettings: boolean): Promise<RestoreApplied>;
  discardRestore(): Promise<boolean>;
}

const NativePackBackup: NativePackBackupModuleType | undefined = NativeModules.PackBackupModule;

function requireNative(): NativePackBackupModuleType {
  if (!NativePackBackup) throw new Error('Sichern geht nur in der Android-App.');
  return NativePackBackup;
}

/** Typed bridge to PackBackupModule.kt (system "Speichern unter" / file picker). */
export const PackBackupBridge = {
  /** Saves every pack with stickers into one file; 0 when the person cancelled. */
  exportAll(): Promise<number> {
    return requireNative().exportAll();
  },

  /** Saves only these packs into one file ("Sichern" in the pack selection); 0 when cancelled. */
  exportPacks(ids: string[]): Promise<number> {
    return requireNative().exportPacks(ids);
  },

  /** Shares these packs as one backup file through the share sheet; resolves the pack count. */
  sharePacks(ids: string[]): Promise<number> {
    return requireNative().sharePacks(ids);
  },

  /** Reads a backup or a single pack file for the preview, changing nothing; null when cancelled. */
  importBackup(): Promise<RestorePreview | null> {
    return requireNative().importBackup();
  },

  /** Restores the backup read by importBackup: one choice per pack of the preview, in order. */
  applyRestore(choices: RestoreChoice[], withSettings: boolean): Promise<RestoreApplied> {
    return requireNative().applyRestore(choices, withSettings);
  },

  /** The preview was closed without restoring. */
  async discardRestore(): Promise<void> {
    if (!NativePackBackup) return;
    await NativePackBackup.discardRestore();
  },
};
