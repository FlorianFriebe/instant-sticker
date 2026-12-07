import { useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import type { LoadedMedia } from '../../types';
import { isOriented, NO_ORIENTATION, type Orientation } from './crop/orientMath';

/**
 * The picture the editor works on. Starts as the opened media; "Drehen" swaps in
 * a turned copy of the photo, "Als Standbild" one frame of a video or GIF.
 * `base` is the unturned photo that turned copies are always made from.
 */
export function useEditorSource(media: LoadedMedia) {
  const [base, setBase] = useState<LoadedMedia>(media);
  const [source, setSource] = useState<LoadedMedia>(media);
  const [orientation, setOrientation] = useState<Orientation>(NO_ORIENTATION);
  const [busy, setBusy] = useState(false);

  /** Keeps the name and origin of the opened media on a derived picture. */
  const derived = (next: LoadedMedia): LoadedMedia => ({
    ...next,
    displayName: media.displayName,
    fromShareIntent: media.fromShareIntent,
  });

  /** Runs one swap at a time; `onApplied` gets the new picture. Errors keep the old one. */
  const swap = async (load: () => Promise<LoadedMedia>, apply: (next: LoadedMedia) => void) => {
    if (busy) return;
    setBusy(true);
    try {
      apply(derived(await load()));
    } catch {
      // Outside Android or unreadable media: keep the picture as it is.
    } finally {
      setBusy(false);
    }
  };

  /** Turns or mirrors the photo to `next`. */
  const orient = (next: Orientation, onApplied: (next: LoadedMedia) => void) =>
    swap(
      () => (isOriented(next) ? WaStickerBridge.orientImage(base.uri, next.turns, next.flipH) : Promise.resolve(base)),
      (picture) => {
        setOrientation(next);
        setSource(picture);
        onApplied(picture);
      }
    );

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
    if (busy) return;
    setBase(media);
    setOrientation(NO_ORIENTATION);
    setSource(media);
  };

  return { source, orientation, busy, orient, makeStill, restoreOriginal };
}
