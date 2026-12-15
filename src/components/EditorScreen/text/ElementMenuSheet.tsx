/**
 * Element menu of a text or sticker on the canvas (⋯ next to the selected chip in the strip):
 * one step to the front or back, a copy, hide, lock in place, and opacity.
 */
import { StyleSheet } from 'react-native';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize } from '../../../theme';
import type { MemeTextItem } from '../../../types';
import { BottomSheet, EditorButton, ScrubRuler, SheetModal, ToolRow, ToolRows } from '../../ui';
import { Text } from '../../ui/Text';
import { OPACITY_RULER } from '../editorOptions';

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
}

const percent = (v: number) => `${Math.round(v)} %`;

export function ElementMenuSheet({ item, isBack, isFront, canCopy, onClose, onMove, onCopy, onChange }: ElementMenuSheetProps) {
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
          </ToolRows>
        </BottomSheet>
      ) : null}
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
});
