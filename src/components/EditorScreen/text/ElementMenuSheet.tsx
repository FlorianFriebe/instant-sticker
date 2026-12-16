/** Edits a layer's exact position, size, angle, appearance, and stacking order. */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  AlignBottomSimple, AlignCenterHorizontalSimple, AlignCenterVerticalSimple, AlignLeftSimple, AlignRightSimple,
  AlignTopSimple, Angle, ArrowClockwise, Copy, Eye, EyeSlash, FlipHorizontal, FlipVertical,
  LinkSimple, LinkSimpleBreak, Lock, LockOpen, SquareHalf, StackMinus, StackPlus, type Icon,
} from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Space } from '../../../theme';
import type { MemeTextBox, MemeTextItem } from '../../../types';
import { BottomSheet, EditorButton, SheetModal } from '../../ui';
import { ScrubField } from '../../ui/ScrubField';
import { Text } from '../../ui/Text';
import { isRatioLocked, pinchTextBox } from '../../CropCanvas/memeTextMath';
import { ELEMENT_ANGLE_RULER, ELEMENT_POSITION_RULER, ELEMENT_SIZE_RULER, OPACITY_RULER } from '../editorOptions';
import { alignLayer, turnLayer, type Alignment } from './elementTransformMath';

interface ElementMenuSheetProps {
  item: MemeTextItem | null;
  isBack: boolean;
  isFront: boolean;
  canCopy: boolean;
  onClose: () => void;
  onMove: (dir: -1 | 1) => void;
  onCopy: () => void;
  onChange: (change: Pick<MemeTextItem, 'hidden' | 'pinned' | 'opacity' | 'flipX' | 'flipY'>) => void;
  onChangeBox: (box: MemeTextBox) => void;
  onToggleRatio: () => void;
  onBegin?: () => void;
  onEnd?: () => void;
  aspect: number;
}

const alignX = [
  ['left', 'Links ausrichten', AlignLeftSimple],
  ['centerX', 'Waagrecht mittig', AlignCenterHorizontalSimple],
  ['right', 'Rechts ausrichten', AlignRightSimple],
] as const;
const alignY = [
  ['top', 'Oben ausrichten', AlignTopSimple],
  ['centerY', 'Senkrecht mittig', AlignCenterVerticalSimple],
  ['bottom', 'Unten ausrichten', AlignBottomSimple],
] as const;

const percent = (v: number) => `${v} %`;
const degrees = (v: number) => `${v}°`;

function IconButton({ icon: Glyph, label, onPress, square, disabled, selected }: {
  icon: Icon; label: string; onPress: () => void; square?: boolean; disabled?: boolean; selected?: boolean;
}) {
  return <EditorButton accessibilityLabel={label} onPress={onPress} square={square} disabled={disabled}
    selected={selected} style={styles.iconButton} icon={(color) => <Glyph size={16} color={color} />} />;
}

function Pair({ left, right }: { left: ReactNode; right: ReactNode }) {
  return <View style={styles.row}><View style={styles.column}>{left}</View><View style={styles.column}>{right}</View></View>;
}

export function ElementMenuSheet(props: ElementMenuSheetProps) {
  const { item, onClose } = props;
  const { colors } = useTheme();
  return (
    <SheetModal visible={item !== null} onClose={onClose} avoidKeyboard>
      {item ? <BottomSheet onDismiss={onClose} style={{ backgroundColor: colors.card }}>
        <PreciseValues key={item.id} {...props} item={item} />
      </BottomSheet> : null}
    </SheetModal>
  );
}

function PreciseValues({
  item, isBack, isFront, canCopy, onClose, onMove, onCopy, onChange, onChangeBox, onToggleRatio, onBegin, onEnd, aspect,
}: Omit<ElementMenuSheetProps, 'item'> & { item: MemeTextItem }) {
  const { colors } = useTheme();
  const { box, pinned } = item;
  const locked = isRatioLocked(item);
  const Ratio = locked ? LinkSimple : LinkSimpleBreak;
  const ratioColor = locked ? colors.selection : colors.textSecondary;
  const section = [styles.sectionLabel, { color: colors.textSecondary }];
  const callbacks = { onBegin, onEnd };
  const change = (field: 'x' | 'y' | 'w' | 'h' | 'r', value: number) => {
    if ((field === 'w' || field === 'h') && locked) {
      const { w, h } = pinchTextBox(box, value / 100 / box[field], 0, 0, 1, 1);
      onChangeBox({ ...box, w, h });
    } else {
      onChangeBox({ ...box, [field]: field === 'r' ? value : value / 100 });
    }
  };
  const align = (target: Alignment) => onChangeBox(alignLayer(box, target, aspect));

  return (
    <>
      <View style={styles.row}>
        <Text numberOfLines={1} style={[styles.title, { color: colors.textPrimary }]}>
          {item.image ? 'Bild-Sticker' : item.text.trim() || 'Text'}
        </Text>
        <IconButton square label="Kopie" icon={Copy} disabled={!canCopy} onPress={() => { onCopy(); onClose(); }} />
        <IconButton square label="Ausblenden" icon={item.hidden ? EyeSlash : Eye} selected={item.hidden} onPress={() => onChange({ hidden: !item.hidden })} />
        <IconButton square label="Sperren" icon={pinned ? Lock : LockOpen} selected={pinned} onPress={() => onChange({ pinned: !pinned })} />
      </View>
      <Pair
        left={alignX.map(([target, label, icon]) => <IconButton key={target} label={label} icon={icon} disabled={pinned} onPress={() => align(target)} />)}
        right={alignY.map(([target, label, icon]) => <IconButton key={target} label={label} icon={icon} disabled={pinned} onPress={() => align(target)} />)}
      />
      <View style={styles.section}>
        <Text style={section}>Position</Text>
        <Pair
          left={<ScrubField {...ELEMENT_POSITION_RULER} {...callbacks} prefix="X" label="Horizontale Position" disabled={pinned} value={round(box.x * 100)} format={percent} onChange={(v) => change('x', v)} />}
          right={<ScrubField {...ELEMENT_POSITION_RULER} {...callbacks} prefix="Y" label="Vertikale Position" disabled={pinned} value={round(box.y * 100)} format={percent} onChange={(v) => change('y', v)} />}
        />
        <Pair
          left={<ScrubField {...ELEMENT_ANGLE_RULER} {...callbacks} prefix={<Angle size={14} color={colors.textSecondary} />} label="Winkel" disabled={pinned} value={round(box.r ?? 0)} format={degrees} onChange={(v) => change('r', v)} />}
          right={<>
            <IconButton label="Gerade" icon={Angle} disabled={pinned} onPress={() => change('r', 0)} />
            <IconButton label="90° drehen" icon={ArrowClockwise} disabled={pinned} onPress={() => onChangeBox(turnLayer(box))} />
            <IconButton label="Waagrecht spiegeln" icon={FlipHorizontal} disabled={pinned} selected={item.flipX} onPress={() => onChange({ flipX: !item.flipX })} />
            <IconButton label="Senkrecht spiegeln" icon={FlipVertical} disabled={pinned} selected={item.flipY} onPress={() => onChange({ flipY: !item.flipY })} />
          </>}
        />
      </View>
      <View style={styles.section}>
        <View style={styles.row}>
          <Text style={[section, styles.sectionTitle]}>Größe</Text>
          <EditorButton grow={false} role="switch" label={locked ? 'Verhältnis halten' : 'frei'} selected={locked}
            disabled={pinned} onPress={onToggleRatio} labelStyle={[styles.sectionLabel, { color: ratioColor }]}
            style={[styles.ratio, { backgroundColor: colors.card }]} icon={() => <Ratio size={14} color={ratioColor} />} />
        </View>
        <Pair
          left={<ScrubField {...ELEMENT_SIZE_RULER} {...callbacks} prefix="B" label="Breite" disabled={pinned} value={round(box.w * 100)} format={percent} resetValue={(item.stretch?.w ?? box.w) * 100} onChange={(v) => change('w', v)} />}
          right={<ScrubField {...ELEMENT_SIZE_RULER} {...callbacks} prefix="H" label="Höhe" disabled={pinned} value={round(box.h * 100)} format={percent} resetValue={(item.stretch?.h ?? box.h) * 100} onChange={(v) => change('h', v)} />}
        />
      </View>
      <Pair
        left={<ScrubField {...OPACITY_RULER} {...callbacks} resetValue={OPACITY_RULER.reset} prefix={<SquareHalf size={14} color={colors.textSecondary} />}
          label="Deckkraft" value={round((item.opacity ?? 1) * 100)} format={percent} onChange={(v) => onChange({ opacity: v / 100 })} />}
        right={<>
          <IconButton label="Nach hinten" icon={StackMinus} disabled={isBack} onPress={() => onMove(-1)} />
          <IconButton label="Nach vorn" icon={StackPlus} disabled={isFront} onPress={() => onMove(1)} />
        </>}
      />
    </>
  );
}

const round = (value: number) => Math.round(value * 100) / 100;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  column: { flex: 1, minWidth: 0, flexDirection: 'row', gap: Space.xxs },
  iconButton: { paddingHorizontal: 0 },
  title: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  section: { gap: Space.xs },
  sectionLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  sectionTitle: { flex: 1 },
  ratio: { height: Space.lg, paddingHorizontal: 0 },
});
