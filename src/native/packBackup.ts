import { NativeModules } from 'react-native';

/** Result of "Packs wiederherstellen". */
export interface RestoreResult {
  imported: number;
  /** Packs in the file that could not be read. */
  skipped: number;
}

interface NativePackBackupModuleType {
  exportAll(): Promise<number>;
  importBackup(): Promise<RestoreResult | null>;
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

  /** Imports packs from a backup or a single pack file as new packs; null when cancelled. */
  importBackup(): Promise<RestoreResult | null> {
    return requireNative().importBackup();
  },
};
