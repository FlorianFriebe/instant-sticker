import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { Minus, Plus } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import type { MemeTextBox, MemeTextItem } from '../../../types';
import { boxSizePx, isRatioLocked, stepBoxSize } from '../../CropCanvas/memeTextMath';
import { ChainButton } from '../../ui';
import { TEXT_SIZE_STEP_PX } from '../editorOptions';

interface TextSizeToolsProps {
  /** Selected text or emoji layer; null shows a hint. */
  item: MemeTextItem | null;
  /** Width / height of the cropped sticker. */
  aspect: number;
  onChangeBox: (id: string, box: MemeTextBox) => void;
  onToggleLock: (id: string) => void;
}

const STEP_BTN = 36;
const CHAIN = 40;

/** "Größe": Breite · Kette · Höhe in px on the 512 px sticker, with − and + steps. */
export const TextSizeTools: React.FC<TextSizeToolsProps> = ({ item, aspect, onChangeBox, onToggleLock }) => {
  const { colors } = useTheme();
  if (!item) {
    return (
      <Text style={[styles.hint, { color: colors.textSecondary }]}>Tippe einen Text oder ein Emoji an.</Text>
    );
  }
  const locked = isRatioLocked(item);
  const px = boxSizePx(item.box, aspect);
  const step = (side: 'w' | 'h', sign: 1 | -1) =>
    onChangeBox(item.id, stepBoxSize(item.box, side, sign * TEXT_SIZE_STEP_PX, aspect, locked));

  const stepper = (side: 'w' | 'h', label: string) => (
    <View style={styles.stepper}>
      <Text style={[styles.caption, { color: colors.textSecondary }]}>{label}</Text>
      <View style={styles.stepRow}>
        <PressableScale
          onPress={() => step(side, -1)}
          accessibilityRole="button"
          accessibilityLabel={`${label} kleiner`}
          style={[styles.stepBtn, { backgroundColor: colors.segment }]}
        >
          <Minus size={16} color={colors.textPrimary} weight="bold" />
        </PressableScale>
        <Text style={[styles.value, { color: colors.textPrimary }]}>{side === 'w' ? px.w : px.h}</Text>
        <PressableScale
          onPress={() => step(side, 1)}
          accessibilityRole="button"
          accessibilityLabel={`${label} größer`}
          style={[styles.stepBtn, { backgroundColor: colors.segment }]}
        >
          <Plus size={16} color={colors.textPrimary} weight="bold" />
        </PressableScale>
      </View>
    </View>
  );

  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        {stepper('w', 'BREITE')}
        <ChainButton locked={locked} onToggle={() => onToggleLock(item.id)} size={CHAIN} />
        {stepper('h', 'HÖHE')}
      </View>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        {locked
          ? 'Kette zu: wächst nur im Verhältnis, nichts wird gestaucht.'
          : 'Kette auf: Breite und Höhe einzeln ziehen.'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.md },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: Space.sm },
  stepper: { flex: 1, alignItems: 'center', gap: Space.xs },
  caption: { fontFamily: Fonts.semibold, fontSize: FontSize.tiny, letterSpacing: 0.6 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  stepBtn: {
    width: STEP_BTN,
    height: STEP_BTN,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { minWidth: STEP_BTN + Space.md, textAlign: 'center', fontFamily: Fonts.bold, fontSize: FontSize.title },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
});
