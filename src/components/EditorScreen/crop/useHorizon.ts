/** Holds the manual horizon line and runs native automatic straightening. */
import { useEffect, useState } from 'react';
import type { LoadedMedia } from '../../../types';
import { haptic } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import type { Orientation } from './orientMath';
import { horizonCorrection, rotateHorizonPoint, type HorizonAxis, type HorizonPoint } from './horizonMath';
import { ANGLE_RULER } from '../editorOptions';
import type { TiltControl } from './TurnTools';

export function useHorizon(source: LoadedMedia, orientation: Orientation, tilt: TiltControl) {
  const [active, setActive] = useState(false);
  const [axis, setAxis] = useState<HorizonAxis>('horizontal');
  const [points, setPoints] = useState<HorizonPoint[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [hintSeen, setHintSeen] = useState(true);
  useEffect(() => {
    let current = true;
    WaStickerBridge.getAppValue('horizonHintSeen').then((value) => {
      if (current) setHintSeen(value === '1');
    }).catch(() => { if (current) setHintSeen(false); });
    return () => { current = false; };
  }, []);
  const applied = orientation.angle ?? 0;
  const limit = (angle: number) => Math.round(Math.max(ANGLE_RULER.min, Math.min(ANGLE_RULER.max, angle)) * 10) / 10;
  const align = (next: HorizonPoint[], target: HorizonAxis) => {
    const [a, b] = next;
    if (!a || !b || (a.x === b.x && a.y === b.y)) return;
    const correction = horizonCorrection(a, b, source.width, source.height, target);
    const angle = limit(applied + correction);
    const delta = angle - applied;
    setPoints(next.map((p) => rotateHorizonPoint(p, source.width, source.height, delta, source.width, source.height)));
    setNotice(`Linie ${(-correction).toFixed(1).replace('.', ',')}° → wird ${target === 'horizontal' ? 'waagrecht' : 'senkrecht'}`);
    if (!hintSeen) {
      setHintSeen(true);
      void WaStickerBridge.setAppValue('horizonHintSeen', '1').catch(() => undefined);
    }
    haptic('snap');
    tilt.onChangeEnd(angle);
  };
  return {
    active, points, axis, notice, detecting, hint: active && !hintSeen && !notice,
    toggle: () => { setActive(!active); setPoints([]); setNotice(null); },
    reset: () => { setPoints([]); setNotice(null); setActive(false); },
    toggleAxis: () => {
      const next = axis === 'horizontal' ? 'vertical' : 'horizontal';
      setAxis(next);
      if (active) align(points, next);
    },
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
          haptic('snap');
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
