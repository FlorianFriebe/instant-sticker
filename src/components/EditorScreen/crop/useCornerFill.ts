/**
 * "Ecken füllen" state (#316): the fill, its window, the detection after each crop with the chip
 * "2 helle Ecken gefunden · Füllen", and "Ecken gefüllt · Rückgängig" for a moment after "Fertig".
 */
import { useRef, useState } from 'react';
import { useNoticeTimeout } from '../../../app/noticeTime';
import type { CornerFill, CornerRadii, LoadedMedia, NormalizedCrop } from '../../../types';
import { CORNER_FILL_NAMES, foundLabel, normalizeCornerFill, openedCornerFill } from './cornerFillMath';
import { useCornerRepairPreview } from './useCornerRepairPreview';

interface Rounding {
  radii: CornerRadii;
  restore: (ratio: number, corners?: CornerRadii) => void;
  update: (mask: number, ratio: number) => void;
}

interface UseCornerFillArgs {
  media: LoadedMedia;
  crop: NormalizedCrop;
  saved: unknown;
  angle: number;
  /** The crop tab is open (detection runs). */
  cropTab: boolean;
  /** Video/GIF position the window shows. */
  atMs: number;
  rounding: Rounding;
}

export function useCornerFill({ media, crop, saved, cropTab, atMs, rounding, angle }: UseCornerFillArgs) {
  const [cornerFill, setCornerFill] = useState<CornerFill>(() => normalizeCornerFill(saved));
  const [cornerFillOpen, setCornerFillOpen] = useState(false);
  const [cornerFillAt, setCornerFillAt] = useState(0);
  const [cornerFillNotice, setCornerFillNotice] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ fill: CornerFill; radii: CornerRadii } | null>(null);
  const [hiddenFor, setHiddenFor] = useState<string | null>(null);
  const before = useRef<{ fill: CornerFill; radii: CornerRadii } | null>(null);
  const { preview, found } = useCornerRepairPreview(
    media, crop, cornerFill, cornerFillOpen && cropTab, cropTab, cornerFillOpen ? cornerFillAt : 0
  );

  useNoticeTimeout(cornerFillNotice, () => setCornerFillNotice(null), 'short');
  useNoticeTimeout(undo, () => setUndo(null), 'long');

  // The found chip belongs to one crop: it goes after a while and when the window opens.
  const cropKey = JSON.stringify({ crop, uri: media.uri });
  const label = found && cornerFill.mode === 'off' ? (angle !== 0 && found.corners ? 'Leere Ecken nach dem Drehen' : foundLabel(found.corners, found.sides)) : null;
  const foundChip = label && hiddenFor !== cropKey && !cornerFillOpen ? label : null;
  useNoticeTimeout(foundChip && `${foundChip} ${cropKey}`, () => setHiddenFor(cropKey), 'long');

  const change = (value: CornerFill) => {
    if (value.mode !== cornerFill.mode) setCornerFillNotice(CORNER_FILL_NAMES[value.mode]);
    setCornerFill(value);
    // Filled corners are square: a rounding there would cut the fill away again.
    if (value.mode !== 'off') rounding.update(value.corners, 0);
  };

  const openCornerFill = () => {
    before.current = { fill: cornerFill, radii: rounding.radii };
    setUndo(null);
    setHiddenFor(cropKey);
    setCornerFillAt(atMs);
    setCornerFillOpen(true);
    const opened = openedCornerFill(cornerFill, found?.corners ?? 0, found?.sides ?? false);
    if (opened !== cornerFill) change(opened);
  };

  const doneCornerFill = () => {
    setCornerFillOpen(false);
    const was = before.current;
    before.current = null;
    if (was && cornerFill.mode !== 'off' && JSON.stringify(was.fill) !== JSON.stringify(cornerFill)) setUndo(was);
  };

  const undoCornerFill = () => {
    if (!undo) return;
    setCornerFill(undo.fill);
    rounding.restore(undo.radii[0], undo.radii);
    setUndo(null);
  };

  return {
    cornerFill,
    setCornerFill: (value: CornerFill) => setCornerFill(normalizeCornerFill(value)),
    changeCornerFill: change,
    cornerFillOpen,
    closeCornerFill: () => setCornerFillOpen(false),
    openCornerFill,
    doneCornerFill,
    cornerRepairPreview: preview,
    cornerFound: found,
    cornerFoundChip: foundChip,
    cornerFillUndo: undo ? undoCornerFill : null,
    cornerFillNotice,
  };
}
