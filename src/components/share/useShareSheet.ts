import { useEffect, useRef, useState } from 'react';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import type { PackShareMode, ShareDestination, ShareFormat, ShareSubject, StickerPackInfo } from '../../types';
import {
  effectivePackMode,
  type ExportShortcut,
  gallerySavedText,
  importSteps,
  shortcutPreset,
  stepsSeenKey,
  subjectFiles,
} from './shareLogic';

const TOAST_MS = 2200;

/**
 * State and native calls of the one share sheet (sticker, selection, pack).
 * `pack` is the pack the subject belongs to.
 */
export function useShareSheet(pack: StickerPackInfo | null) {
  const [subject, setSubject] = useState<ShareSubject | null>(null);
  const [format, setFormat] = useState<ShareFormat>('sticker');
  const [packMode, setPackMode] = useState<PackShareMode>('packFile');
  const [withExtras, setWithExtras] = useState(true);
  const [dest, setDest] = useState<ShareDestination>('whatsapp');
  const [installed, setInstalled] = useState<ShareDestination[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  /** Import steps shown the first time a pack goes to another app via a shortcut. */
  const [steps, setSteps] = useState<string[] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const toast = (text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(null), TOAST_MS);
  };

  /** Opens the sheet; a shortcut ("Telegram", "Galerie", "Andere") picks target and mode. */
  const open = (next: ShareSubject, shortcut?: ExportShortcut) => {
    const preset = shortcut ? shortcutPreset(shortcut) : null;
    setSubject(next);
    setFormat(preset?.format ?? 'sticker');
    setPackMode(preset?.packMode ?? 'packFile');
    setSteps(null);
    if (preset) setDest(preset.dest);
    WaStickerBridge.getShareTargets()
      .then((list) => {
        setInstalled(list);
        if (!preset) setDest(list[0] ?? 'more');
      })
      .catch(() => {
        if (!preset) setDest('more');
      });
    if (shortcut) {
      const key = stepsSeenKey(shortcut);
      WaStickerBridge.getAppValue(key)
        .then((seen) => {
          if (seen) return;
          setSteps(importSteps(shortcut));
          return WaStickerBridge.setAppValue(key, '1');
        })
        .catch(() => setSteps(importSteps(shortcut)));
    }
  };

  const close = () => setSubject(null);

  /** The gallery takes single files only, so a pack switches to "Einzeln". */
  const chooseDest = (d: ShareDestination) => {
    setDest(d);
    if (d === 'gallery') setPackMode('stickers');
    // The Telegram import only goes to Telegram.
    else if (d !== 'telegram' && packMode === 'telegram') setPackMode('packFile');
  };

  const packFiles = pack?.stickers.filter((s) => !s.isPlaceholder).map((s) => s.fileName) ?? [];
  const files = subject ? subjectFiles(subject, packFiles) : [];

  const send = async () => {
    if (!pack || !subject || busy || files.length === 0) return;
    const mode = subject.kind === 'pack' ? effectivePackMode(packMode, dest) : 'stickers';
    setBusy(true);
    try {
      if (dest === 'gallery') {
        const saved = await WaStickerBridge.saveStickersToGallery(pack.identifier, files, format);
        haptic('success');
        toast(gallerySavedText(saved));
      } else if (mode === 'stickers') {
        await WaStickerBridge.shareStickers(pack.identifier, files, format, dest);
      } else {
        await WaStickerBridge.sharePack(pack.identifier, mode, withExtras, dest);
      }
      setSubject(null);
    } catch (e) {
      toast(e instanceof Error && e.message ? e.message : 'Das hat nicht geklappt.');
    } finally {
      setBusy(false);
    }
  };

  return {
    subject,
    files,
    format,
    setFormat,
    packMode,
    setPackMode,
    withExtras,
    setWithExtras,
    dest,
    setDest: chooseDest,
    installed,
    steps,
    busy,
    message,
    open,
    close,
    send,
    toast,
  };
}

export type ShareSheetState = ReturnType<typeof useShareSheet>;
