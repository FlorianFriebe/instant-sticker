/**
 * Element menu of a text or sticker on the canvas (⋯ next to the selected chip in the strip):
 * one step to the front or back, a copy, hide, lock in place, and opacity.
 */
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize } from '../../../theme';
import type { MemeTextBox, MemeTextItem } from '../../../types';
import { BottomSheet, EditorButton, ScrubRuler, SheetModal, ToolRow, ToolRows } from '../../ui';
import { Text } from '../../ui/Text';
import { isRatioLocked, pinchTextBox } from '../../CropCanvas/memeTextMath';
import { ELEMENT_ANGLE_RULER, ELEMENT_POSITION_RULER, ELEMENT_SIZE_RULER, OPACITY_RULER } from '../editorOptions';

interface ElementMenuSheetProps {
  /** The element the menu is open for; null = closed. */
  item: MemeTextItem | null;
  /** Its place in the drawing order: first = at the back, last = at the front. */
  isBack: boolean;
  isFront: boolean;
  canCopy: boolean;
  onClose: () => void;
  onMove: (dir: -1 | 1) => void;
  onCopy: () => void;
  onChange: (change: Pick<MemeTextItem, 'hidden' | 'pinned' | 'opacity'>) => void;
  onChangeBox: (box: MemeTextBox) => void;
}

const percent = (v: number) => `${Math.round(v)} %`;

export function ElementMenuSheet({
  item,
  isBack,
  isFront,
  canCopy,
  onClose,
  onMove,
  onCopy,
  onChange,
  onChangeBox,
}: ElementMenuSheetProps) {
  const { colors } = useTheme();
  const visible = item !== null;
  return (
    <SheetModal visible={visible} onClose={onClose}>
      {item ? (
        <BottomSheet onDismiss={onClose}>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {item.image ? 'Bild-Sticker' : item.text.trim() || 'Text'}
          </Text>
          <ToolRows>
            <ToolRow label="Ebene">
              <EditorButton label="Nach hinten" disabled={isBack} onPress={() => onMove(-1)} />
              <EditorButton label="Nach vorn" disabled={isFront} onPress={() => onMove(1)} />
            </ToolRow>
            <ToolRow label="Element">
              <EditorButton
                label="Kopie"
                disabled={!canCopy}
                onPress={() => {
                  onCopy();
                  onClose();
                }}
              />
              <EditorButton
                label="Ausblenden"
                role="switch"
                selected={item.hidden === true}
                onPress={() => onChange({ hidden: !item.hidden })}
              />
              <EditorButton
                label="Sperren"
                role="switch"
                selected={item.pinned === true}
                onPress={() => onChange({ pinned: !item.pinned })}
              />
            </ToolRow>
            <ToolRow label="Deckkraft">
              <ScrubRuler
                compact
                value={Math.round((item.opacity ?? 1) * 100)}
                min={OPACITY_RULER.min}
                max={OPACITY_RULER.max}
                step={OPACITY_RULER.step}
                stops={OPACITY_RULER.stops}
                resetValue={OPACITY_RULER.reset}
                onChange={(v) => onChange({ opacity: v / 100 })}
                format={percent}
                accessibilityLabel="Deckkraft"
              />
            </ToolRow>
            {!item.pinned ? <ElementTransform key={item.id} item={item} onChangeBox={onChangeBox} /> : null}
          </ToolRows>
        </BottomSheet>
      ) : null}
    </SheetModal>
  );
}

const transforms = [
  { field: 'x', label: 'X', name: 'Horizontale Position', range: ELEMENT_POSITION_RULER },
  { field: 'y', label: 'Y', name: 'Vertikale Position', range: ELEMENT_POSITION_RULER },
  { field: 'w', label: 'Breite', name: 'Breite', range: ELEMENT_SIZE_RULER },
  { field: 'h', label: 'Höhe', name: 'Höhe', range: ELEMENT_SIZE_RULER },
  { field: 'r', label: 'Winkel', name: 'Winkel', range: ELEMENT_ANGLE_RULER },
] as const;

function ElementTransform({ item, onChangeBox }: { item: MemeTextItem; onChangeBox: (box: MemeTextBox) => void }) {
  const [selected, setSelected] = useState<(typeof transforms)[number] | null>(null);
  const { box } = item;
  const field = selected?.field;
  const change = (value: number) => {
    if (!field) return;
    if ((field === 'w' || field === 'h') && isRatioLocked(item)) {
      const { w, h } = pinchTextBox(box, value / 100 / box[field], 0, 0, 1, 1);
      onChangeBox({ ...box, w, h });
    } else {
      onChangeBox({ ...box, [field]: field === 'r' ? value : value / 100 });
    }
  };
  return (
    <>
      <ToolRow label="Maße">
        {transforms.map((option) => (
          <EditorButton
            key={option.field}
            label={option.label}
            accessibilityLabel={option.name}
            selected={option === selected}
            onPress={() => setSelected(option === selected ? null : option)}
          />
        ))}
      </ToolRow>
      {selected && field ? (
        <ToolRow label={selected.label}>
          <ScrubRuler
            key={field}
            compact
            {...selected.range}
            value={Math.round(field === 'r' ? box.r ?? 0 : box[field] * 100)}
            onChange={change}
            format={field === 'r' ? (v) => `${v}°` : percent}
            accessibilityLabel={selected.name}
          />
        </ToolRow>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
});
