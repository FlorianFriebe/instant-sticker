/** Google-Drive-Sync: pack signature, reload decision and the texts under the switch. */
import { describe, expect, it } from '@jest/globals';
import { changedHere, lastSyncLabel, packsSignature, skippedText, syncError, syncSubtitle } from '../app/driveSyncLogic';

describe('driveSyncLogic', () => {
  it('changes the signature when a pack changes', () => {
    const p = { identifier: 'p1', name: 'Katzen', imageDataVersion: '3' };
    const a = [p];
    expect(packsSignature(a)).toBe(packsSignature([{ ...p }]));
    expect(packsSignature(a)).not.toBe(packsSignature([{ ...p, imageDataVersion: '4' }]));
    expect(packsSignature(a)).not.toBe(packsSignature([{ ...p, name: 'Hunde' }]));
    expect(packsSignature([])).toBe('');
  });

  it('reloads only when packs changed here', () => {
    expect(changedHere(null)).toBe(false);
    expect(changedHere({ uploaded: 3, downloaded: 0, deleted: 0, copies: 0, merged: 0, failed: 0 })).toBe(false);
    expect(changedHere({ uploaded: 0, downloaded: 1, deleted: 0, copies: 0, merged: 0, failed: 0 })).toBe(true);
    expect(changedHere({ uploaded: 0, downloaded: 0, deleted: 0, copies: 1, merged: 0, failed: 0 })).toBe(true);
    expect(changedHere({ uploaded: 1, downloaded: 0, deleted: 0, copies: 0, merged: 1, failed: 0 })).toBe(true);
  });

  it('labels the last sync', () => {
    const now = new Date(2026, 11, 9, 12, 0).getTime();
    expect(lastSyncLabel(0, now)).toBe('noch nie');
    expect(lastSyncLabel(now - 20_000, now)).toBe('gerade eben');
    expect(lastSyncLabel(now - 5 * 60_000, now)).toBe('vor 5 Min.');
    expect(lastSyncLabel(now - 3 * 3_600_000, now)).toBe('vor 3 Std.');
    expect(lastSyncLabel(new Date(2026, 11, 7, 9, 0).getTime(), now)).toBe('am 7.12.');
  });

  it('builds the row subtitle', () => {
    const base = { enabled: true, account: 'a@b.de', lastSync: 0, busy: false, error: null };
    expect(syncSubtitle({ ...base, enabled: false }, 0)).toContain('Google Drive');
    expect(syncSubtitle({ ...base, busy: true }, 0)).toBe('Wird abgeglichen …');
    expect(syncSubtitle(base, 0)).toBe('a@b.de · zuletzt noch nie');
    expect(syncSubtitle({ ...base, account: null, error: 'Kein Netz' }, 0)).toBe('Kein Netz');
  });
  it('names why a sync failed', () => {
    expect(syncError('NEEDS_CONSENT')).toBe('Bitte neu verbinden.');
    expect(syncError('WAIT_WIFI')).toBe('Wartet auf WLAN.');
    expect(syncError(undefined)).toBe('Abgleich gerade nicht möglich.');
  });
});

it('names packs the sync had to skip', () => {
  const run = { uploaded: 1, downloaded: 0, deleted: 0, copies: 0, merged: 0, failed: 0 };
  expect(skippedText(null)).toBeNull();
  expect(skippedText({ ...run, failed: 0 })).toBeNull();
  expect(skippedText({ ...run, failed: 1 })).toBe('1 Pack nicht abgeglichen.');
  expect(skippedText({ ...run, failed: 3 })).toBe('3 Packs nicht abgeglichen.');
});
