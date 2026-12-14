import { describe, expect, it } from '@jest/globals';
import { applyLabel, choicesFor, packNote, resultMessage } from '../components/RestorePreview/restoreLogic';

describe('restore preview logic', () => {
  it('offers replacing only for a pack whose name exists', () => {
    expect(choicesFor('conflict').map((c) => c.value)).toEqual(['keep', 'replace', 'skip']);
    expect(choicesFor('new').map((c) => c.value)).toEqual(['keep', 'skip']);
    expect(choicesFor('same').map((c) => c.value)).toEqual(['keep', 'skip']);
  });

  it('describes each pack', () => {
    expect(packNote({ name: 'A', stickers: 12, animated: true, match: 'conflict', choice: 'keep' })).toBe(
      '12 Sticker · animiert · Name gibt es schon'
    );
    expect(packNote({ name: 'B', stickers: 3, animated: false, match: 'same', choice: 'skip' })).toContain('schon da');
  });

  it('names the main action', () => {
    expect(applyLabel(['keep', 'skip', 'replace'], false)).toBe('2 Packs wiederherstellen');
    expect(applyLabel(['keep'], true)).toBe('1 Pack wiederherstellen');
    expect(applyLabel(['skip'], true)).toBe('Nur Einstellungen übernehmen');
    expect(applyLabel(['skip'], false)).toBeNull();
  });

  it('sums up what happened', () => {
    expect(resultMessage({ added: 2, replaced: 1, settings: true }, 1)).toBe(
      '2 Packs hinzugefügt, 1 Pack ersetzt, Einstellungen übernommen. 1 Pack in der Datei ist nicht lesbar. Neue Packs fügst du in den Packs zu WhatsApp hinzu.'
    );
    expect(resultMessage({ added: 0, replaced: 0, settings: false }, 0)).toBe('Nichts geändert.');
  });
});
