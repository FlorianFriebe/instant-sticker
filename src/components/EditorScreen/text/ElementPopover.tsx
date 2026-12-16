/**
 * Element menu of a text or sticker, opened by a long press on its chip in the strip: a card that
 * grows out of the chip over a light dimming. Quick buttons (Kopie, Ausblenden, Sperren, Löschen),
 * "Genau anpassen", aspect ratio and cut-off as whole rows that switch on and off, and the opacity.
 */
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import {
  Copy,
  Crosshair,
  DotsSixVertical,
  Eye,
  EyeSlash,
  FrameCorners,
  Gauge,
  LinkSimple,
  LinkSimpleBreak,
  Lock,
  LockOpen,
  Trash,
} from '../../../icons';
import { glide, quickGlide, type WindowRect } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Elevation, Motion, Radii, Space } from '../../../theme';
import type { MemeFont, MemeTextItem } from '../../../types';
import { ScrubRuler } from '../../ui';
import { OPACITY_RULER } from '../editorOptions';
import { ScissorIcon } from '../ToolIcons';
import { ChipFace } from './ElementChip';
import { Quick, Row } from './PopoverRows';
import type { CanvasElement } from './elementList';
import { STICKER_CHIP_WIDTH, TEXT_CHIP_WIDTH } from './stripDrag';

interface ElementPopoverProps {
  /** The layer the menu is open for; null = closed. */
  item: MemeTextItem | null;
  el: CanvasElement | null;
  /** Where its chip sits on screen; null = centred above the bottom. */
  anchor: WindowRect | null;
  font?: MemeFont;
  locked: boolean;
  canCopy: boolean;
  onClose: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onPrecise: () => void;
  onToggleLock: () => void;
  onToggleClip: () => void;
  onChange: (change: Pick<MemeTextItem, 'hidden' | 'pinned' | 'opacity'>) => void;
}

/** Width of the menu card. */
export const POPOVER_WIDTH = 262;
const ARROW = 9;
const ICON = 16;
const QUICK_ICON = 15;
/** How much the pressed chip stands out above the dimming. */
const LIFT_SCALE = 1.06;

/** Left edge of the card so it is centred over the chip but stays on screen. */
export function popoverLeft(anchor: WindowRect | null, screenWidth: number): number {
  const centre = anchor ? anchor.x + anchor.width / 2 : screenWidth / 2;
  return Math.max(Space.md, Math.min(screenWidth - POPOVER_WIDTH - Space.md, centre - POPOVER_WIDTH / 2));
}

export function ElementPopover(props: ElementPopoverProps) {
  const { item, el, anchor, font, onClose } = props;
  const { colors } = useTheme();
  const { width: sw, height: sh } = useWindowDimensions();
  const visible = item !== null && el !== null;
  const [mounted, setMounted] = useState(visible);
  // Keep the last content while the card fades out.
  const [shown, setShown] = useState<{ item: MemeTextItem; el: CanvasElement } | null>(null);
  if (visible && !mounted) setMounted(true);
  if (visible && (shown?.item !== item || shown?.el !== el)) setShown({ item: item!, el: el! });
  const open = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      open.set(glide(1));
      return;
    }
    open.set(
      quickGlide(0, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(setMounted, false);
      })
    );
  }, [visible, open]);

  const dim = useAnimatedStyle(() => ({ opacity: open.get() }));
  const card = useAnimatedStyle(() => ({
    opacity: open.get(),
    transform: [{ scale: interpolate(open.get(), [0, 1], [Motion.dialogFromScale, 1]) }],
  }));
  if (!mounted || !shown) return null;

  const left = popoverLeft(anchor, sw);
  const bottom = anchor ? sh - anchor.y + ARROW + Space.xs : sh / 3;
  const arrowLeft = (anchor ? anchor.x + anchor.width / 2 : sw / 2) - left - ARROW;
  const chipWidth = shown.el.kind === 'text' ? TEXT_CHIP_WIDTH : STICKER_CHIP_WIDTH;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.menuBackdrop }, dim]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Menü schließen" />
      </Animated.View>
      {anchor ? (
        <View
          pointerEvents="none"
          style={[
            styles.lifted,
            {
              left: anchor.x,
              top: anchor.y,
              width: chipWidth,
              backgroundColor: colors.sheet,
              borderColor: colors.selection,
            },
          ]}
        >
          <DotsSixVertical size={13} color={colors.textSecondary} weight="bold" />
          <ChipFace el={shown.el} font={font} />
        </View>
      ) : null}
      <Animated.View
        style={[styles.card, { left, bottom, backgroundColor: colors.card, transformOrigin: [arrowLeft + ARROW, '100%', 0] }, card]}
      >
        <MenuBody {...props} item={shown.item} />
        <View style={[styles.arrow, { left: arrowLeft, borderTopColor: colors.card }]} />
      </Animated.View>
    </Modal>
  );
}

function MenuBody({
  item,
  locked,
  canCopy,
  onClose,
  onCopy,
  onDelete,
  onPrecise,
  onToggleLock,
  onToggleClip,
  onChange,
}: ElementPopoverProps & { item: MemeTextItem }) {
  const { colors } = useTheme();
  const hidden = item.hidden === true;
  const pinned = item.pinned === true;
  const clipped = item.clip === true;
  const close = (fn: () => void) => () => {
    fn();
    onClose();
  };
  return (
    <View style={styles.body}>
      <View style={styles.quick}>
        <Quick label="Kopie" icon={(c) => <Copy size={QUICK_ICON} color={c} weight="bold" />} disabled={!canCopy} onPress={close(onCopy)} />
        <Quick
          label={hidden ? 'Zeigen' : 'Ausblenden'}
          on={hidden}
          icon={(c) => (hidden ? <EyeSlash size={QUICK_ICON} color={c} weight="bold" /> : <Eye size={QUICK_ICON} color={c} weight="bold" />)}
          onPress={() => onChange({ hidden: !hidden })}
        />
        <Quick
          label={pinned ? 'Gesperrt' : 'Sperren'}
          on={pinned}
          icon={(c) => (pinned ? <Lock size={QUICK_ICON} color={c} weight="bold" /> : <LockOpen size={QUICK_ICON} color={c} weight="bold" />)}
          onPress={() => onChange({ pinned: !pinned })}
        />
        <Quick
          label="Löschen"
          color={colors.danger}
          icon={(c) => <Trash size={QUICK_ICON} color={c} weight="bold" />}
          onPress={close(onDelete)}
        />
      </View>
      <Row label="Genau anpassen" icon={(c) => <Crosshair size={ICON} color={c} weight="bold" />} more onPress={close(onPrecise)} />
      <Row
        label={locked ? 'Seitenverhältnis halten' : 'Seitenverhältnis frei'}
        on={locked}
        role="switch"
        icon={(c) => (locked ? <LinkSimple size={ICON} color={c} weight="bold" /> : <LinkSimpleBreak size={ICON} color={c} weight="bold" />)}
        onPress={onToggleLock}
      />
      <Row
        label={clipped ? 'Am Bildrand abschneiden' : 'Ganz zeigen'}
        on={clipped}
        role="switch"
        icon={(c) => (clipped ? <ScissorIcon size={ICON} color={c} /> : <FrameCorners size={ICON} color={c} weight="bold" />)}
        onPress={onToggleClip}
      />
      <View style={styles.opacity}>
        <Gauge size={ICON} color={colors.textPrimary} weight="bold" />
        <View style={styles.ruler}>
          <ScrubRuler
            compact
            value={Math.round((item.opacity ?? 1) * 100)}
            min={OPACITY_RULER.min}
            max={OPACITY_RULER.max}
            step={OPACITY_RULER.step}
            stops={OPACITY_RULER.stops}
            resetValue={OPACITY_RULER.reset}
            onChange={(v) => onChange({ opacity: v / 100 })}
            format={(v) => `${Math.round(v)} %`}
            accessibilityLabel="Deckkraft"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  lifted: {
    position: 'absolute',
    height: Control.chipHeight,
    borderRadius: Radii.control,
    borderWidth: 2,
    paddingLeft: Space.xxs,
    paddingRight: Space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xxs,
    overflow: 'hidden',
    transform: [{ scale: LIFT_SCALE }],
    boxShadow: Elevation.lifted,
  },
  card: {
    position: 'absolute',
    width: POPOVER_WIDTH,
    padding: Space.xs + Space.xxs,
    borderRadius: Radii.lg,
    boxShadow: Elevation.popover,
  },
  body: { gap: Space.xs },
  arrow: {
    position: 'absolute',
    bottom: -ARROW,
    width: 0,
    height: 0,
    borderLeftWidth: ARROW,
    borderRightWidth: ARROW,
    borderTopWidth: ARROW + 1,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  quick: { flexDirection: 'row', gap: Space.xs },
  opacity: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingLeft: Space.sm + Space.xxs },
  ruler: { flex: 1 },
});
