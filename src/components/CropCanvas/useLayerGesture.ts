/** Continuous layer manipulation on the UI thread; editor state is committed on release. */
import { GestureStateManager, useManualGesture } from 'react-native-gesture-handler';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../../motion';
import { Motion } from '../../theme';
import type { MemeTextBox } from '../../types';
import { moveTextBox, pinchTextBox, resizeRotatedTextBox, scaleTextBoxByCorner, snapAngle, type TextBoxHandle } from './memeTextMath';
import { snapMove } from './snapMath';
import type { Guides } from './DraggableText';

export type LayerDraft = SharedValue<{ id: string; box: MemeTextBox } | null>;

interface Touch {
  absoluteX: number;
  absoluteY: number;
}

function coordinates(a: Touch, b?: Touch) {
  'worklet';
  return b ? {
    x: (a.absoluteX + b.absoluteX) / 2,
    y: (a.absoluteY + b.absoluteY) / 2,
    distance: Math.max(1, Math.hypot(a.absoluteX - b.absoluteX, a.absoluteY - b.absoluteY)),
    angle: Math.atan2(b.absoluteY - a.absoluteY, b.absoluteX - a.absoluteX) * 180 / Math.PI,
  } : { x: a.absoluteX, y: a.absoluteY, distance: 0, angle: 0 };
}

interface Options {
  id: string;
  box: MemeTextBox;
  cropW: number;
  cropH: number;
  others: MemeTextBox[];
  draft: LayerDraft;
  pinned: boolean;
  locked: boolean;
  selected: boolean;
  hit: (x: number, y: number) => TextBoxHandle | 'body' | 'chain' | null;
  onSelect: () => void;
  onEdit: () => void;
  onChange: (box: MemeTextBox) => void;
  onGuides: (guides: Guides | null) => void;
  onTouch: (touching: boolean) => void;
}

export function useLayerGesture({ id, box, cropW, cropH, others, draft, pinned, locked, selected, hit, onSelect, onEdit, onChange, onGuides, onTouch }: Options) {
  const start = useSharedValue<{ box: MemeTextBox; point: ReturnType<typeof coordinates>; handle: TextBoxHandle | 'body' } | null>(null);
  const activeHandle = useSharedValue<TextBoxHandle | null>(null);
  const moved = useSharedValue(false);
  const snapKey = useSharedValue('');
  const lastTap = useSharedValue(0);
  const begin = () => {
    onTouch(true);
    if (!selected) onSelect();
  };
  const finish = (next: MemeTextBox | null, edit: boolean) => {
    if (next) onChange(next);
    if (edit) onEdit();
    onGuides(null);
    onTouch(false);
  };
  const gesture = useManualGesture({
    shouldCancelWhenOutside: false,
    onTouchesDown: (event) => {
      'worklet';
      const a = event.allTouches[0];
      if (!a) return;
      const b = event.allTouches[1];
      if (start.get()) {
        if (b) {
          activeHandle.set(null);
          start.set({ box: draft.get()?.box ?? box, point: coordinates(a, b), handle: 'body' });
          moved.set(true);
        }
        return;
      }
      const handle = hit(a.x, a.y);
      if (!handle || handle === 'chain') {
        GestureStateManager.fail(event.handlerTag);
        return;
      }
      start.set({ box, point: coordinates(a, b), handle });
      activeHandle.set(handle === 'body' ? null : handle);
      moved.set(false);
      snapKey.set('');
      GestureStateManager.activate(event.handlerTag);
      scheduleOnRN(begin);
      if (handle !== 'body') scheduleOnRN(haptic, 'dragStart');
    },
    onTouchesMove: (event) => {
      'worklet';
      const s = start.get();
      const a = event.allTouches[0];
      if (!s || !a || pinned) return;
      const point = coordinates(a, event.allTouches[1]);
      if (Boolean(point.distance) !== Boolean(s.point.distance)) {
        start.set({ box: draft.get()?.box ?? box, point, handle: 'body' });
        return;
      }
      const dx = point.x - s.point.x;
      const dy = point.y - s.point.y;
      if (!moved.get() && !point.distance && Math.hypot(dx, dy) < Motion.swipeActivate / 2) return;
      moved.set(true);
      let next: MemeTextBox;
      let guides: Guides | null = null;
      if (point.distance) {
        const scaled = pinchTextBox(s.box, point.distance / s.point.distance, dx, dy, cropW, cropH);
        const angle = snapAngle((s.box.r ?? 0) + point.angle - s.point.angle);
        next = { ...scaled, r: angle.angle };
        if (angle.snapped) guides = { x: [], y: [], angle: { deg: angle.angle, x: next.x, y: next.y } };
      } else if (s.handle === 'body') {
        const snapped = snapMove(moveTextBox(s.box, dx, dy, cropW, cropH), others, cropW, cropH);
        next = snapped.box;
        if (snapped.lines.x.length || snapped.lines.y.length) guides = { ...snapped.lines, angle: null };
      } else {
        next = s.handle === 'corner' && locked
          ? scaleTextBoxByCorner(s.box, dx, dy, cropW, cropH)
          : resizeRotatedTextBox(s.box, s.handle, dx, dy, cropW, cropH);
      }
      draft.set({ id, box: next });
      const key = guides ? `${guides.x.join()}|${guides.y.join()}|${guides.angle?.deg ?? ''}` : '';
      if (key !== snapKey.get()) {
        snapKey.set(key);
        if (guides) scheduleOnRN(haptic, 'snap');
        scheduleOnRN(onGuides, guides);
      }
    },
    onTouchesUp: (event) => {
      'worklet';
      const remaining = event.allTouches.filter((touch) => !event.changedTouches.some((changed) => changed.id === touch.id));
      if (!remaining.length) GestureStateManager.deactivate(event.handlerTag);
      else if (start.get()) start.set({ box: draft.get()?.box ?? box, point: coordinates(remaining[0]!, remaining[1]), handle: 'body' });
    },
    onFinalize: (event) => {
      'worklet';
      if (!start.get()) return;
      const next = !event.canceled && moved.get() && draft.get()?.id === id ? draft.get()?.box ?? null : null;
      const now = Date.now();
      const tapped = !event.canceled && !moved.get();
      const edit = tapped && now - lastTap.get() < Motion.doubleTapMs;
      if (tapped) lastTap.set(now);
      start.set(null);
      activeHandle.set(null);
      if (!next) draft.set(null);
      // The final draft stays visible until React receives the committed box.
      scheduleOnRN(finish, next, edit);
    },
  });
  return { gesture, activeHandle };
}
