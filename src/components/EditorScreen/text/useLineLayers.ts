/** "Stift" on line layers (#307): new lines, the eraser, "Letzte weg" and "Alles löschen". */
import type { MemeTextItem, NormalizedCrop, PaintStroke } from '../../../types';
import type { EraserMode } from '../look/eraseMath';
import { eraseLineLayers, isLine, strokeToLayer } from './lineMath';
import { LINE_STYLE, type useMemeTexts } from './useMemeTexts';

type MemeTexts = ReturnType<typeof useMemeTexts>;

export function useLineLayers(
  texts: MemeTexts,
  crop: NormalizedCrop,
  src: { width: number; height: number },
  eraser: EraserMode | null
) {
  const lines = texts.texts.filter(isLine);
  const lastLine: MemeTextItem | undefined = lines[lines.length - 1];
  return {
    count: lines.length,
    /** A finished pen stroke becomes a layer on top; nothing stays selected, so the pen draws on. */
    addStroke: (stroke: PaintStroke) => {
      texts.addLine((id) => strokeToLayer(stroke, crop, src, id, LINE_STYLE));
      texts.select(null);
    },
    /** One eraser stroke; `aspect` = width / height of the picture. */
    eraseWith: (path: PaintStroke, aspect: number) =>
      texts.updateLayers((list, newId) => eraseLineLayers(list, path, aspect, eraser ?? 'stroke', crop, src, newId)),
    removeLast: () => {
      if (lastLine) texts.remove(lastLine.id);
    },
    clear: () => texts.updateLayers((list) => list.filter((t) => !isLine(t))),
  };
}
