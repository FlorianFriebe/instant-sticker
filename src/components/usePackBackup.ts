import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { haptic } from '../motion';
import { PackBackupBridge } from '../native/packBackup';
import { errorMessage } from '../errorMessage';

/** German count: "1 Pack" / "3 Packs". */
export function packCount(n: number): string {
  return n === 1 ? '1 Pack' : `${n} Packs`;
}

/** "Alle Packs sichern" and "Packs wiederherstellen" with their result messages. */
export function usePackBackup(onRestored: () => void) {
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);

  const exportAll = useCallback(async () => {
    setBusy('export');
    try {
      const saved = await PackBackupBridge.exportAll();
      if (saved > 0) {
        haptic('success');
        Alert.alert('Gesichert', `${packCount(saved)} in einer Datei gespeichert. Mit „Packs wiederherstellen“ holst du sie auf jedes Handy zurück.`);
      }
    } catch (e) {
      Alert.alert('Sichern fehlgeschlagen', errorMessage(e));
    } finally {
      setBusy(null);
    }
  }, []);

  const restore = useCallback(async () => {
    setBusy('import');
    try {
      const result = await PackBackupBridge.importBackup();
      if (!result) return;
      onRestored();
      haptic('success');
      const skipped = result.skipped > 0 ? ` ${packCount(result.skipped)} konnte nicht gelesen werden.` : '';
      Alert.alert('Wiederhergestellt', `${packCount(result.imported)} hinzugefügt.${skipped} Füge sie in den Packs wieder zu WhatsApp hinzu.`);
    } catch (e) {
      Alert.alert('Wiederherstellen fehlgeschlagen', errorMessage(e));
    } finally {
      setBusy(null);
    }
  }, [onRestored]);

  return { busy, exportAll, restore };
}
