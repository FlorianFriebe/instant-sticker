/**
 * Card for an own ratio on one "Verhältnis" button (#299): opens with a long press, covers the
 * sub-tabs and the first row, Breite and Höhe −/+ (applied right away), "Zurück auf …" and "Fertig".
 */
import { StyleSheet, View } from 'react-native';
import { Check, Minus, Plus } from '../../../icons';
import { haptic } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Elevation, Radii, Space, ToolGrid } from '../../../theme';
import type { AspectLock } from '../../../types';
import { EditorButton } from '../../ui';
import { parseRatio, ratioLock, stepRatio, type Ratio } from './ratioMath';

interface RatioCardProps {
  /** Value of the button now (upright, e.g. "2:3"). */
  value: AspectLock;
  /** The button's own start value ("Zurück auf 3:4"). */
  fallback: AspectLock;
  onChange: (next: AspectLock) => void;
  onClose: () => void;
}

const ICON = 15;

export function RatioCard({ value, fallback, onChange, onClose }: RatioCardProps) {
  const { colors } = useTheme();
  const ratio: Ratio = parseRatio(value) ?? { w: 1, h: 1 };
  const step = (side: 'w' | 'h', delta: number) => {
    const next = stepRatio(ratio, side, delta);
    if (next[side] === ratio[side]) return;
    haptic('tick');
    onChange(ratioLock(next));
  };
  const stepper = (side: 'w' | 'h', name: string) => (
    <>
      <EditorButton
        accessibilityLabel={`${name} kleiner`}
        icon={(c) => <Minus size={ICON} color={c} weight="bold" />}
        onPress={() => step(side, -1)}
      />
      <EditorButton label={String(ratio[side])} accessibilityLabel={`${name} ${ratio[side]}`} />
      <EditorButton
        accessibilityLabel={`${name} größer`}
        icon={(c) => <Plus size={ICON} color={c} weight="bold" />}
        onPress={() => step(side, 1)}
      />
    </>
  );
  return (
    <View
      accessibilityLabel="Eigenes Verhältnis für diesen Knopf"
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.handle }]}
    >
      <View style={styles.row}>
        {stepper('w', 'Breite')}
        {stepper('h', 'Höhe')}
      </View>
      <View style={styles.row}>
        <EditorButton
          label={`Zurück auf ${fallback}`}
          disabled={value === fallback}
          onPress={() => onChange(fallback)}
        />
        <EditorButton
          label="Fertig"
          selected
          icon={(c) => <Check size={ICON} color={c} weight="bold" />}
          onPress={() => {
            haptic('success');
            onClose();
          }}
        />
      </View>
    </View>
  );
}

/** Covers the sub-tabs and the first row exactly, so the rows below stay where they are. */
const CARD_HEIGHT = ToolGrid.headHeight + Control.rowGap + Control.height;

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: CARD_HEIGHT,
    padding: Space.xs,
    gap: Control.gap,
    justifyContent: 'center',
    borderRadius: Radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: Elevation.layerLift,
  },
  row: { flexDirection: 'row', gap: Control.gap },
});
