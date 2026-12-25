/** "Freistellen → Rand": outline, smoothness and what lies behind the subject. */
import { useState } from 'react';
import type { EditorDraftSettings } from '../../../types';
import { CUTOUT_BACKDROP_RULER, CUTOUT_OUTLINE_RULER, CUTOUT_SMOOTH_RULER } from '../editorOptions';

export type CutoutEdge = Pick<
  EditorDraftSettings['cutout'],
  'outlinePx' | 'outlineColor' | 'smooth' | 'clipAtEdge' | 'backdropOpacity' | 'backdropTint' | 'backdropInSticker'
>;

const START: CutoutEdge = {
  outlinePx: CUTOUT_OUTLINE_RULER.reset,
  outlineColor: '#FFFFFF',
  smooth: CUTOUT_SMOOTH_RULER.reset,
  clipAtEdge: true,
  // Editor only while `backdropInSticker` is off: how visible the removed background is, and its tint.
  backdropOpacity: CUTOUT_BACKDROP_RULER.reset / 100,
  backdropTint: '#111111',
  backdropInSticker: false,
};

export function useCutoutEdge(restored?: EditorDraftSettings['cutout']) {
  const [edge, setEdge] = useState<CutoutEdge>(() => ({
    outlinePx: restored?.outlinePx ?? START.outlinePx,
    outlineColor: restored?.outlineColor ?? START.outlineColor,
    smooth: restored?.smooth ?? START.smooth,
    clipAtEdge: restored?.clipAtEdge ?? START.clipAtEdge,
    backdropOpacity: restored?.backdropOpacity ?? START.backdropOpacity,
    backdropTint: restored ? restored.backdropTint : START.backdropTint,
    backdropInSticker: restored?.backdropInSticker ?? START.backdropInSticker,
  }));
  const patch = (next: Partial<CutoutEdge>) => setEdge((e) => ({ ...e, ...next }));
  return {
    edge,
    setEdge,
    setOutlinePx: (outlinePx: number) => patch({ outlinePx }),
    setOutlineColor: (outlineColor: string) => patch({ outlineColor }),
    setSmooth: (smooth: number) => patch({ smooth }),
    setClipAtEdge: (clipAtEdge: boolean) => patch({ clipAtEdge }),
    /** A colour filled behind the subject in the sticker, or null = transparent. */
    setBackground: (hex: string | null) =>
      patch(
        hex
          ? { backdropInSticker: true, backdropTint: hex, backdropOpacity: 1 }
          : { backdropInSticker: false, backdropOpacity: START.backdropOpacity }
      ),
  };
}
