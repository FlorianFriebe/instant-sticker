/** Pure rules for "Teilen": which files a choice shares, the sheet title and the ways a pack goes to each app. */
import type { PackShareMode, ShareDestination, ShareFormat, ShareSubject, StickerItemInfo } from '../../types';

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
 * Ways a whole pack can go to a target ("Erst Ziel, dann Art", Flori 2026-12-07); the first is
 * the default. The gallery takes single files only, so it has no choice.
 */
export function packModesFor(dest: ShareDestination): PackShareMode[] {
  switch (dest) {
    case 'whatsapp':
      return ['packFile', 'stickers'];
    case 'telegram':
      return ['telegram', 'stickers'];
    case 'gallery':
      return ['stickers'];
    default:
      return ['packFile', 'gifZip', 'stickers'];
  }
}

/** Keeps the chosen pack mode when the new target offers it, else that target's default. */
export function packModeAfterDest(mode: PackShareMode, dest: ShareDestination): PackShareMode {
  const modes = packModesFor(dest);
  return modes.includes(mode) ? mode : (modes[0] ?? 'stickers');
}

/**
 * Pack mode actually used: the gallery only takes single files, so choosing
 * "In Galerie speichern" turns a pack file or ZIP into single stickers.
 */
export function effectivePackMode(mode: PackShareMode, dest: ShareDestination): PackShareMode {
  return dest === 'gallery' ? 'stickers' : mode;
}

/** True when the sheet sends single sticker files (and so shows the format choice). */
export function sendsSingleFiles(subject: ShareSubject, mode: PackShareMode, dest: ShareDestination): boolean {
  return subject.kind !== 'pack' || effectivePackMode(mode, dest) === 'stickers';
}

/** Every selected sticker must have a validated sound before we offer the audio-video format. */
export function formatsFor(files: string[], stickers: StickerItemInfo[]): ShareFormat[] {
  const withSound = new Set(stickers.filter((s) => !s.isPlaceholder && s.hasSound).map((s) => s.fileName));
  return files.length > 0 && files.every((name) => withSound.has(name))
    ? ['sticker', 'gif', 'image', 'soundVideo'] : ['sticker', 'gif', 'image'];
}

const FORMAT_NAME: Record<ShareFormat, [string, string]> = {
  sticker: ['Sticker', 'Sticker'],
  gif: ['GIF', 'GIFs'],
  image: ['Bild', 'Bilder'],
  soundVideo: ['Video mit Ton', 'Videos mit Ton'],
};

/** Label of the one main button at the bottom of the sheet. */
export function mainLabel(dest: ShareDestination, count: number, packFile: boolean, telegramImport = false): string {
  if (telegramImport) return 'In Telegram übernehmen';
  switch (dest) {
    case 'gallery':
      return count === 1 ? 'In Galerie speichern' : `${count} in Galerie speichern`;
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
  if (packMode === 'packFile') return 'Freunde mit Instant Sticker übernehmen das ganze Pack mit einem Tipp.';
  if (packMode === 'telegram') {
    return 'Telegram legt daraus ein eigenes Sticker-Pack an. Animierte Sticker kommen als Standbild an.';
  }
  if (packMode === 'gifZip') return 'Alle Sticker als GIF in einer ZIP-Datei, für Telegram, Discord und andere Apps.';
  const name = FORMAT_NAME[format][count === 1 ? 0 : 1];
  if (dest === 'gallery') return `Als ${name} im Ordner „Instant-Sticker“ in deiner Galerie.`;
  if (format === 'gif') return 'Als GIF-Datei. Die Ziel-App entscheidet, ob sie animiert abspielt.';
  if (format === 'soundVideo') return 'Als kurzes Video (MP4) mit Ton. Es kommt als Video an, nicht als Sticker.';
  if (format === 'image') return count === 1 ? 'Das erste Bild als PNG.' : 'Jeweils das erste Bild als PNG.';
  if (dest === 'whatsapp') return 'Als WebP-Datei. Für den Sticker-Import das Pack zu WhatsApp hinzufügen.';
  return count === 1 ? 'Als WebP-Datei.' : 'Als einzelne WebP-Dateien.';
}

/** Toast after saving to the gallery. */
export function gallerySavedText(saved: number): string {
  return saved === 1 ? 'In der Galerie gespeichert' : `${saved} Sticker in der Galerie gespeichert`;
}
