/** "Packs wiederherstellen" preview: choices per pack, the note under each pack and the result message. */
import type { RestoreApplied, RestoreChoice, RestoreMatch, RestorePackPreview } from '../../native/packBackup';

export interface ChoiceOption {
  value: RestoreChoice;
  label: string;
}

/** A pack with the same name can be replaced; any other pack is only added or left out. */
export function choicesFor(match: RestoreMatch): ChoiceOption[] {
  if (match === 'conflict') {
    return [
      { value: 'keep', label: 'Beide' },
      { value: 'replace', label: 'Ersetzen' },
      { value: 'skip', label: 'Weglassen' },
    ];
  }
  return [
    { value: 'keep', label: 'Hinzufügen' },
    { value: 'skip', label: 'Weglassen' },
  ];
}

/** "12 Sticker · animiert · gibt es schon". */
export function packNote(p: RestorePackPreview): string {
  const kind = p.animated ? 'animiert' : 'statisch';
  const state =
    p.match === 'same' ? 'genau so schon da' : p.match === 'conflict' ? 'Name gibt es schon' : 'neu';
  return `${p.stickers} Sticker · ${kind} · ${state}`;
}

const packs = (n: number) => (n === 1 ? '1 Pack' : `${n} Packs`);

/** Under the title when some packs in the file could not be read. */
export function unreadableNote(n: number): string {
  return n === 1 ? '1 Pack in der Datei ist nicht lesbar und fehlt hier.' : `${n} Packs in der Datei sind nicht lesbar und fehlen hier.`;
}

/** Label of the main button, or null when nothing would change. */
export function applyLabel(choices: RestoreChoice[], withSettings: boolean): string | null {
  const n = choices.filter((c) => c !== 'skip').length;
  if (n === 0) return withSettings ? 'Nur Einstellungen übernehmen' : null;
  return `${packs(n)} wiederherstellen`;
}

/** Message after restoring. */
export function resultMessage(r: RestoreApplied, unreadable: number): string {
  const parts: string[] = [];
  if (r.added > 0) parts.push(`${packs(r.added)} hinzugefügt`);
  if (r.replaced > 0) parts.push(`${packs(r.replaced)} ersetzt`);
  if (r.settings) parts.push('Einstellungen übernommen');
  const done = parts.length > 0 ? `${parts.join(', ')}.` : 'Nichts geändert.';
  const bad = unreadable > 0 ? ` ${unreadableNote(unreadable).replace(' und fehlt hier', '').replace(' und fehlen hier', '')}` : '';
  const wa = r.added > 0 ? ' Neue Packs fügst du in den Packs zu WhatsApp hinzu.' : '';
  return done + bad + wa;
}
