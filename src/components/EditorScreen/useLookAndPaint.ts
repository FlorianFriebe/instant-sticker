import { useState } from 'react';
import type { LookSettings, PaintStroke } from '../../types';
import { NEUTRAL_LOOK } from '../../look/lookMath';
import { PEN_RULER } from './editorOptions';
import type { LookTab } from './LookTools';
import type { PaintTab } from './PaintTools';

/** State of the "Look" and "Malen" tabs: colour look, drawn lines and the pen. */
export function useLookAndPaint() {
  const [look, setLook] = useState<LookSettings>(NEUTRAL_LOOK);
  const [lookTab, setLookTab] = useState<LookTab>('filter');
  const [strokes, setStrokes] = useState<PaintStroke[]>([]);
  const [paintTab, setPaintTab] = useState<PaintTab>('pen');
  const [penColor, setPenColor] = useState('#FF6117');
  /** Pen width in dp on screen. */
  const [penSize, setPenSize] = useState(PEN_RULER.reset);

  return {
    look,
    setLook,
    updateLook: (patch: Partial<LookSettings>) => setLook((prev) => ({ ...prev, ...patch })),
    lookTab,
    setLookTab,
    strokes,
    setStrokes,
    addStroke: (s: PaintStroke) => setStrokes((prev) => [...prev, s]),
    removeLastStroke: () => setStrokes((prev) => prev.slice(0, -1)),
    clearStrokes: () => setStrokes([]),
    paintTab,
    setPaintTab,
    penColor,
    setPenColor,
    penSize,
    setPenSize,
  };
}

export type LookAndPaint = ReturnType<typeof useLookAndPaint>;
