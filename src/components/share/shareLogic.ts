/** Pure rules for "Teilen": which files a choice shares, the sheet title and the mode per app. */
import type { PackShareMode, ShareDestination, ShareFormat, ShareSubject } from '../../types';

/** File names a subject shares, given all real stickers of the pack. */
export function subjectFiles(subject: ShareSubject, packFiles: string[]): string[] {
  if (subject.kind === 'sticker') return [subject.fileName];
  if (subject.kind === 'selection') return subject.fileNames;
  return packFiles;
}

export function sheetTitle(subject: ShareSubject, count: number): string {
  if (subject.kind === 'pack') return 'Pack teilen';
  return count === 1 ? 'Sticker teilen' : `${count} Sticker teilen`;
}

/**
 * Pack mode actually used: the gallery only takes single files, so choosing
 * "In Galerie sichern" turns a pack file or ZIP into single stickers.
 */
export function effectivePackMode(mode: PackShareMode, dest: ShareDestination): PackShareMode {
  return dest === 'gallery' ? 'stickers' : mode;
}

/** True when the sheet sends single sticker files (and so shows the format choice). */
export function sendsSingleFiles(subject: ShareSubject, mode: PackShareMode, dest: ShareDestination): boolean {
  return subject.kind !== 'pack' || effectivePackMode(mode, dest) === 'stickers';
}

const FORMAT_NAME: Record<ShareFormat, [string, string]> = {
  sticker: ['Sticker', 'Sticker'],
  gif: ['GIF', 'GIFs'],
  image: ['Bild', 'Bilder'],
};

/** Label of the one main button at the bottom of the sheet. */
export function mainLabel(dest: ShareDestination, count: number, packFile: boolean, telegramImport = false): string {
  if (telegramImport) return 'In Telegram übernehmen';
  switch (dest) {
    case 'gallery':
      return count === 1 ? 'In Galerie sichern' : `${count} in Galerie sichern`;
    case 'whatsapp':
      return 'An WhatsApp senden';
    case 'telegram':
      return 'An Telegram senden';
    default:
      return packFile ? 'Pack-Datei teilen' : 'Mit anderer App teilen';
  }
}

/** One line under the choices that says what will arrive. */
export function shareHint(
  subject: ShareSubject,
  mode: PackShareMode,
  format: ShareFormat,
  dest: ShareDestination,
  count: number
): string {
  const packMode = subject.kind === 'pack' ? effectivePackMode(mode, dest) : 'stickers';
  if (packMode === 'packFile') return 'Freunde mit Instant-Sticker übernehmen das ganze Pack mit einem Tipp.';
  if (packMode === 'telegram') {
    return 'Telegram legt daraus ein eigenes Sticker-Pack an. Animierte Sticker kommen als Standbild an.';
  }
  if (packMode === 'gifZip') return 'Alle Sticker als GIF in einer ZIP-Datei, für Telegram, Discord und andere Apps.';
  const name = FORMAT_NAME[format][count === 1 ? 0 : 1];
  if (dest === 'gallery') return `Als ${name} im Ordner „Instant-Sticker“ in deiner Galerie.`;
  if (format === 'gif') return 'GIFs bleiben in jeder App animiert.';
  if (format === 'image') return count === 1 ? 'Das erste Bild als PNG.' : 'Jeweils das erste Bild als PNG.';
  if (count === 1) return 'Kommt in WhatsApp als Sticker an.';
  return 'Mehrere Sticker kommen als einzelne Bilder an. Als Sticker-Pack: das ganze Pack als Pack-Datei teilen.';
}

/** Toast after saving to the gallery. */
export function gallerySavedText(saved: number): string {
  return saved === 1 ? 'In der Galerie gesichert' : `${saved} Sticker in der Galerie gesichert`;
}

/** Shortcuts under "In WhatsApp aktivieren" in the pack detail: the pack for other apps. */
export type ExportShortcut = 'telegram' | 'gallery' | 'other';

/** How the share sheet opens for a shortcut. */
export function shortcutPreset(kind: ExportShortcut): { dest: ShareDestination; packMode: PackShareMode; format: ShareFormat } {
  switch (kind) {
    case 'telegram':
      return { dest: 'telegram', packMode: 'telegram', format: 'sticker' };
    case 'gallery':
      return { dest: 'gallery', packMode: 'stickers', format: 'sticker' };
    default:
      return { dest: 'more', packMode: 'stickers', format: 'gif' };
  }
}

/** Short steps shown the first time a pack goes to another app this way. */
export function importSteps(kind: ExportShortcut): string[] {
  switch (kind) {
    case 'telegram':
      return [
        'Telegram öffnet sich und zeigt die Sticker.',
        'Dort das Sticker-Set anlegen und einen Namen wählen.',
        'Fertig: das Pack ist in Telegram bei deinen Stickern.',
      ];
    case 'gallery':
      return [
        'Die Sticker landen im Ordner „Instant-Sticker“ in deiner Galerie.',
        'In Apps wie Signal, Instagram oder Discord fügst du sie von dort als Bild ein.',
      ];
    default:
      return [
        'Wähle die App, z. B. Signal, Discord oder Instagram.',
        'Die Sticker kommen als GIFs an und bleiben dort animiert.',
      ];
  }
}

/** App value that remembers the steps were shown for a shortcut. */
export function stepsSeenKey(kind: ExportShortcut): string {
  return `exportStepsSeen.${kind}`;
}
