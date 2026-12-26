import { useEffect, useRef, useState } from 'react';
import { noticeMs, type NoticeKind } from '../../app/noticeTime';
import { useTheme } from '../../ThemeContext';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import type { PackShareMode, ShareDestination, ShareFormat, ShareSubject, StickerPackInfo } from '../../types';
import { effectivePackMode, formatsFor, gallerySavedText, packModeAfterDest, subjectFiles } from './shareLogic';

/**
 * State and native calls of the one share sheet (sticker, selection, pack).
 * `pack` is the pack the subject belongs to.
 */
export function useShareSheet(pack: StickerPackInfo | null) {
  const { colors } = useTheme();
  const [subject, setSubject] = useState<ShareSubject | null>(null);
  const [chosenFormat, setFormat] = useState<ShareFormat>('sticker');
  const [packMode, setPackMode] = useState<PackShareMode>('packFile');
  const [withExtras, setWithExtras] = useState(true);
  const [dest, setDest] = useState<ShareDestination>('whatsapp');
  const [installed, setInstalled] = useState<ShareDestination[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  /** Shows `text` above the bottom bar; `kind` 'long' for errors. */
  const toast = (text: string, kind: NoticeKind = 'short') => {
    if (timer.current) clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(null), noticeMs(kind));
  };

  /** Opens the sheet on the first installed app, with that app's default way to send a pack. */
  const open = (next: ShareSubject) => {
    setSubject(next);
    setFormat('sticker');
    setDest('whatsapp');
    setPackMode(packModeAfterDest('packFile', 'whatsapp'));
    WaStickerBridge.getShareTargets()
      .then((list) => {
        const first = list[0] ?? 'more';
        setInstalled(list);
        setDest(first);
        setPackMode(packModeAfterDest('packFile', first));
      })
      .catch(() => {
        setDest('more');
        setPackMode(packModeAfterDest('packFile', 'more'));
      });
  };

  const close = () => setSubject(null);

  /** A new target keeps the pack mode when it offers it (gallery: single files only). */
  const chooseDest = (d: ShareDestination) => {
    setDest(d);
    setPackMode((m) => packModeAfterDest(m, d));
  };

  const packFiles = pack?.stickers.filter((s) => !s.isPlaceholder).map((s) => s.fileName) ?? [];
  const files = subject ? subjectFiles(subject, packFiles) : [];

  const formats = formatsFor(files, pack?.stickers ?? []);
  const format = formats.includes(chosenFormat) ? chosenFormat : 'sticker';

  const send = async () => {
    if (!pack || !subject || busy || files.length === 0) return;
    const mode = subject.kind === 'pack' ? effectivePackMode(packMode, dest) : 'stickers';
    setBusy(true);
    try {
      if (dest === 'gallery') {
        const saved = await WaStickerBridge.saveStickersToGallery(pack.identifier, files, format, colors.thumb);
        haptic('success');
        toast(gallerySavedText(saved));
      } else if (mode === 'stickers') {
        await WaStickerBridge.shareStickers(pack.identifier, files, format, dest, colors.thumb);
      } else {
        await WaStickerBridge.sharePack(pack.identifier, mode, withExtras, dest);
      }
      setSubject(null);
    } catch (e) {
      toast(e instanceof Error && e.message ? e.message : 'Das hat nicht geklappt.', 'long');
    } finally {
      setBusy(false);
    }
  };

  return {
    subject,
    files,
    format,
    formats,
    setFormat,
    packMode,
    setPackMode,
    withExtras,
    setWithExtras,
    dest,
    setDest: chooseDest,
    installed,
    busy,
    message,
    open,
    close,
    send,
    toast,
  };
}

export type ShareSheetState = ReturnType<typeof useShareSheet>;
