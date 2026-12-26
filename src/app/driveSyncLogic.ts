/** Google-Drive-Sync without React: when packs changed, and the texts under the switch. */
import type { DriveSyncSummary } from '../native/driveSync';
import type { StickerPackInfo } from '../types';

/** Changes whenever a pack is added, removed, renamed or gets other stickers. */
export function packsSignature(packs: Pick<StickerPackInfo, 'identifier' | 'name' | 'imageDataVersion'>[]): string {
  return packs.map((p) => `${p.identifier}:${p.imageDataVersion}:${p.name}`).join('|');
}

/** True when the sync changed packs on this device (the list has to be reloaded). */
export function changedHere(s: DriveSyncSummary | null): boolean {
  return !!s && s.downloaded + s.deleted + s.copies + s.merged > 0;
}

/** "gerade eben", "vor 5 Min.", "vor 3 Std.", "am 8.12." */
export function lastSyncLabel(lastSync: number, now: number): string {
  if (!lastSync) return 'noch nie';
  const min = Math.floor((now - lastSync) / 60_000);
  if (min < 1) return 'gerade eben';
  if (min < 60) return `vor ${min} Min.`;
  const h = Math.floor(min / 60);
  if (h < 24) return `vor ${h} Std.`;
  const d = new Date(lastSync);
  return `am ${d.getDate()}.${d.getMonth() + 1}.`;
}

/** "1 Pack nicht abgeglichen": the others went through; null when all did. */
export function skippedText(s: DriveSyncSummary | null): string | null {
  if (!s || s.failed === 0) return null;
  return s.failed === 1 ? '1 Pack nicht abgeglichen.' : `${s.failed} Packs nicht abgeglichen.`;
}

/** Text for a failed sync run, by the native error code. */
export function syncError(code: string | undefined): string {
  if (code === 'NEEDS_CONSENT') return NEEDS_CONSENT_TEXT;
  if (code === 'WAIT_WIFI') return 'Wartet auf WLAN.';
  return 'Abgleich gerade nicht möglich.';
}

/** Error text when Google wants a new OK ("Neu verbinden"). */
export const NEEDS_CONSENT_TEXT = 'Bitte neu verbinden.';

/** Subtitle of the sync row. */
export function syncSubtitle(
  state: { enabled: boolean; account: string | null; lastSync: number; busy: boolean; error: string | null },
  now: number,
): string {
  if (!state.enabled) return 'Packs auf all deinen Geräten gleich, gespeichert in deinem Google Drive.';
  if (state.busy) return 'Wird abgeglichen …';
  const who = state.account ? `${state.account} · ` : '';
  if (state.error) return `${who}${state.error}`;
  return `${who}zuletzt ${lastSyncLabel(state.lastSync, now)}`;
}
