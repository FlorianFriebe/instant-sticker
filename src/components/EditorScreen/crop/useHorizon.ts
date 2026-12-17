/** Holds the manual horizon line and runs native automatic straightening. */
import { useState } from 'react';
import type { LoadedMedia } from '../../../types';
import { haptic } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import { fillScale, type Orientation } from './orientMath';
import { horizonCorrection, rotateHorizonPoint, type HorizonAxis, type HorizonPoint } from './horizonMath';
import { ANGLE_RULER } from '../editorOptions';
import type { TiltControl } from './TurnTools';

export function useHorizon(source: LoadedMedia, orientation: Orientation, tilt: TiltControl) {
  const [active, setActive] = useState(false);
  const [axis, setAxis] = useState<HorizonAxis>('horizontal');
  const [points, setPoints] = useState<HorizonPoint[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [detecting, setDetecting] = useState(false);
  const applied = orientation.angle ?? 0;
  const limit = (angle: number) => Math.round(Math.max(ANGLE_RULER.min, Math.min(ANGLE_RULER.max, angle)) * 10) / 10;
  const align = (next: HorizonPoint[], target: HorizonAxis) => {
    const [a, b] = next;
    if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) < 0.01) return;
    const correction = horizonCorrection(a, b, source.width, source.height, target);
    const angle = limit(applied + correction);
    const delta = angle - applied;
    const oldScale = orientation.corners === undefined || orientation.corners === 'zoom' ? fillScale(source.width, source.height, applied) : 1;
    const newScale = orientation.corners === undefined || orientation.corners === 'zoom' ? fillScale(source.width, source.height, angle) : 1;
    setPoints(next.map((p) => rotateHorizonPoint(p, source.width, source.height, delta, source.width * oldScale / newScale, source.height * oldScale / newScale)));
    setNotice(`Linie ${(-correction).toFixed(1).replace('.', ',')}° → wird ${target === 'horizontal' ? 'waagrecht' : 'senkrecht'}`);
    if (angle === 0) haptic('snap');
    tilt.onChangeEnd(angle);
  };
  return {
    active, points, axis, notice, detecting,
    toggle: () => { setActive(!active); setPoints([]); setNotice(null); },
    reset: () => { setPoints([]); setNotice(null); setActive(false); },
    toggleAxis: () => {
      const next = axis === 'horizontal' ? 'vertical' : 'horizontal';
      setAxis(next);
      if (active) align(points, next);
    },
    changePoints: setPoints,
    commitPoints: (next: HorizonPoint[]) => { setPoints(next); align(next, axis); },
    auto: async () => {
      if (detecting) return;
      setDetecting(true);
      setActive(false);
      setPoints([]);
      try {
        const correction = await WaStickerBridge.detectStraightenAngle(source.uri);
        if (correction === null) setNotice('Keine Kante gefunden');
        else {
          const angle = limit(applied + correction);
          setNotice(`Auto · ${angle.toFixed(1).replace('.', ',')}°`);
          if (angle === 0) haptic('snap');
          tilt.onChangeEnd(angle);
        }
      } catch {
        setNotice('Keine Kante gefunden');
      } finally {
        setDetecting(false);
      }
    },
  };
}
