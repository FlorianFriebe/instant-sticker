/** Both curves of the timeline (#420) behind one door: their points, the selected one, and what the ruler sets. */
import { useLayoutEffect, useRef, useState } from 'react';
import { haptic } from '../../../motion';
import type { StickerSound } from '../sound/useStickerSound';
import type { CurveKind, CurvePoint } from './curveMath';
import { setPointValue } from './curveTouch';

export interface CurveSelection {
  kind: CurveKind;
  index: number;
}

interface CurvesInput {
  speed: number;
  onSpeed: (speed: number) => void;
  tempoPoints: CurvePoint[];
  onTempoPoints: (points: CurvePoint[]) => void;
  sound: StickerSound;
}

export function useCurves({ speed, onSpeed, tempoPoints, onTempoPoints, sound }: CurvesInput) {
  const [picked, setPicked] = useState<CurveSelection | null>(null);
  // Several finger events may come before the next render, so gestures read the newest points here.
  const latest = useRef({ tempo: tempoPoints, volume: sound.volumePoints });
  useLayoutEffect(() => {
    latest.current = { tempo: tempoPoints, volume: sound.volumePoints };
  }, [tempoPoints, sound.volumePoints]);

  const shown = { tempo: tempoPoints, volume: sound.volumePoints };
  const base = (kind: CurveKind) => (kind === 'tempo' ? speed : sound.volume);
  // Undo or another sound may have taken the selected point away.
  const selected = picked && shown[picked.kind][picked.index] && (picked.kind === 'tempo' || sound.source !== 'off') ? picked : null;
  const kind = selected?.kind ?? 'tempo';

  const setPoints = (which: CurveKind, points: CurvePoint[]) => {
    const first = latest.current[which].length === 0 && points.length > 0;
    latest.current = { ...latest.current, [which]: points };
    if (which === 'tempo') {
      onTempoPoints(points);
      return;
    }
    // The points say how loud it is; the volume of the whole sound would come on top.
    if (first) sound.setVolume(100);
    sound.setVolumePoints(points);
  };

  return {
    points: (which: CurveKind) => latest.current[which],
    shown,
    base,
    selected,
    select: setPicked,
    setPoints,
    /** The curve the ruler belongs to, its value, and whether it may change it. */
    kind,
    value: selected ? shown[kind][selected.index]!.value : base(kind),
    needsPoint: !selected && shown[kind].length > 0,
    setValue: (value: number) => {
      if (selected) setPoints(selected.kind, setPointValue(latest.current[selected.kind], selected.index, value));
      else onSpeed(value);
    },
    removeSelected: () => {
      if (!selected) return;
      haptic('snap');
      setPoints(selected.kind, latest.current[selected.kind].filter((_, i) => i !== selected.index));
      setPicked(null);
    },
    changed: tempoPoints.length > 0 || speed !== 1 || (sound.source !== 'off' && (sound.volumePoints.length > 0 || sound.volume !== 100)),
    /** Dot on the button: something here deviates from a plain clip. */
    marked: tempoPoints.length > 0 || speed !== 1 || (sound.source !== 'off' && sound.volumePoints.length > 0),
    reset: () => {
      haptic('snap');
      setPicked(null);
      onSpeed(1);
      setPoints('tempo', []);
      if (sound.source !== 'off') {
        sound.setVolume(100);
        setPoints('volume', []);
      }
    },
  };
}

export type Curves = ReturnType<typeof useCurves>;
