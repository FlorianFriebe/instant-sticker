import { useCallback, useState } from 'react';
import { haptic, loadHapticsSetting } from '../motion';
import { PackBackupBridge, type RestoreChoice, type RestorePreview } from '../native/packBackup';
import { WaStickerBridge } from '../native/waSticker';
import { useTheme } from '../ThemeContext';
import { resultMessage } from './RestorePreview/restoreLogic';
import { showError, showSuccess } from './ui/appDialog';

/** German count: "1 Pack" / "3 Packs". */
export function packCount(n: number): string {
  return n === 1 ? '1 Pack' : `${n} Packs`;
}

/**
 * "Alle Packs sichern" and "Packs wiederherstellen": restoring first reads the file into a
 * preview (`preview`), and only `apply` changes packs and settings.
 */
export function usePackBackup(onRestored: () => void) {
  const { setMode } = useTheme();
  const [busy, setBusy] = useState<'export' | 'import' | 'apply' | null>(null);
  const [preview, setPreview] = useState<RestorePreview | null>(null);

  const exportAll = useCallback(async () => {
    setBusy('export');
    try {
      const saved = await PackBackupBridge.exportAll();
      if (saved > 0) {
        haptic('success');
        showSuccess('Gesichert', `${packCount(saved)} in einer Datei gespeichert. Mit „Packs wiederherstellen“ holst du sie auf jedes Handy zurück.`);
      }
    } catch (e) {
      showError('Sichern fehlgeschlagen', e);
    } finally {
      setBusy(null);
    }
  }, []);

  const restore = useCallback(async () => {
    setBusy('import');
    try {
      setPreview(await PackBackupBridge.importBackup());
    } catch (e) {
      showError('Wiederherstellen fehlgeschlagen', e);
    } finally {
      setBusy(null);
    }
  }, []);

  const apply = useCallback(
    async (choices: RestoreChoice[], withSettings: boolean) => {
      const unreadable = preview?.skipped ?? 0;
      setBusy('apply');
      try {
        const result = await PackBackupBridge.applyRestore(choices, withSettings);
        setPreview(null);
        onRestored();
        if (result.settings) {
          loadHapticsSetting();
          WaStickerBridge.getAppearanceMode().then(setMode).catch(() => undefined);
        }
        haptic('success');
        showSuccess('Wiederhergestellt', resultMessage(result, unreadable));
      } catch (e) {
        setPreview(null);
        showError('Wiederherstellen fehlgeschlagen', e);
      } finally {
        setBusy(null);
      }
    },
    [onRestored, preview, setMode]
  );

  const closePreview = useCallback(() => {
    setPreview(null);
    PackBackupBridge.discardRestore().catch(() => undefined);
  }, []);

  return { busy, exportAll, restore, preview, apply, closePreview };
}
