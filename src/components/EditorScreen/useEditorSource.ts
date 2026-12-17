import { useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import type { EditorDraftSettings, LoadedMedia } from '../../types';
import { isOriented, NO_ORIENTATION, type Orientation } from './crop/orientMath';

/**
 * The picture the editor works on. Starts as the opened media; "Drehen" swaps in
 * a turned copy of the photo, "Als Standbild" one frame of a video or GIF.
 * `base` is the unturned photo that turned copies are always made from.
 */
export function useEditorSource(media: LoadedMedia, restored?: EditorDraftSettings['picture']) {
  const [base, setBase] = useState<LoadedMedia>(restored?.base ?? media);
  const [source, setSource] = useState<LoadedMedia>(restored?.source ?? media);
  const [orientation, setOrientation] = useState<Orientation>(() => {
    if (!restored) return NO_ORIENTATION;
    const { corners: _legacy, ...clean } = restored.orientation;
    return clean;
  });
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  /** Newest swap asked for while one was running (e.g. the "Winkel" ruler); runs next. */
  const queued = useRef<(() => Promise<void>) | null>(null);

  /** Keeps the name and origin of the opened media on a derived picture. */
  const derived = (next: LoadedMedia): LoadedMedia => ({
    ...next,
    displayName: media.displayName,
    fromShareIntent: media.fromShareIntent,
  });

  /**
   * Runs one swap at a time; `onApplied` gets the new picture. Errors keep the old one.
   * A swap asked for meanwhile waits, and only the newest one waiting runs.
   */
  const swap = async (load: () => Promise<LoadedMedia>, apply: (next: LoadedMedia) => void): Promise<void> => {
    if (running.current) {
      queued.current = () => swap(load, apply);
      return;
    }
    running.current = true;
    setBusy(true);
    try {
      apply(derived(await load()));
    } catch {
      // Outside Android or unreadable media: keep the picture as it is.
    } finally {
      running.current = false;
      setBusy(false);
      const next = queued.current;
      queued.current = null;
      if (next) void next();
    }
  };

  /** Turns or mirrors the photo to `next`. */
  const orient = (next: Orientation, onApplied: (next: LoadedMedia) => void) =>
    swap(
      () =>
        isOriented(next)
          ? WaStickerBridge.orientImage(base.uri, next.turns, next.flipH, next.angle ?? 0, 'empty')
          : Promise.resolve(base),
      (picture) => {
        setOrientation({ ...next, transparentCorners: true });
        setSource(picture);
        onApplied(picture);
      }
    );

  const needsMigration = !!restored?.orientation.angle && !restored.orientation.transparentCorners;
  useEffect(() => {
    if (needsMigration) void orient(orientation, () => {});
    // Restore legacy tilted drafts once from their original image.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** "Als Standbild": the frame at `atMs` becomes the (static) picture. */
  const makeStill = (atMs: number, onApplied: (next: LoadedMedia) => void) =>
    swap(
      () => WaStickerBridge.extractStillFrame(source.uri, source.kind, atMs),
      (picture) => {
        setBase(picture);
        setOrientation(NO_ORIENTATION);
        setSource(picture);
        onApplied(picture);
      }
    );

  /** "Zurück zum Video": back to the opened video or GIF after "Als Standbild". */
  const restoreOriginal = () => {
    if (running.current) return;
    setBase(media);
    setOrientation(NO_ORIENTATION);
    setSource(media);
  };

  return { base, source, orientation, busy, orient, makeStill, restoreOriginal };
}
