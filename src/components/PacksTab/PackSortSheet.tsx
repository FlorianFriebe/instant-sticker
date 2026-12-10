/** Sheet behind the sort button of the pack list: last edited first, as created, or by name. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { BottomSheet, SheetModal } from '../ui';
import { Text } from '../ui/Text';
import { PACK_SORTS, type PackSort } from './packSort';
import { PressableScale } from '../../motion';

interface PackSortSheetProps {
  visible: boolean;
  sort: PackSort;
  onChange: (sort: PackSort) => void;
  onClose: () => void;
}

export const PackSortSheet: React.FC<PackSortSheetProps> = ({ visible, sort, onChange, onClose }) => {
  const { colors } = useTheme();
  return (
    <SheetModal visible={visible} onClose={onClose}>
      <BottomSheet onDismiss={onClose}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Packs sortieren</Text>
        <View style={styles.rows}>
          {PACK_SORTS.map(({ id, label }) => {
            const on = id === sort;
            return (
              <PressableScale
                key={id}
                onPress={() => {
                  onChange(id);
                  onClose();
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[
                  styles.row,
                  { backgroundColor: on ? colors.accentSurface : 'transparent' },
                ]}
              >
                <Text style={[styles.label, { color: on ? colors.accent : colors.textPrimary }]}>{label}</Text>
                {on && <Check size={18} color={colors.accent} weight="bold" />}
              </PressableScale>
            );
          })}
        </View>
      </BottomSheet>
    </SheetModal>
  );
};

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title, paddingHorizontal: Space.lg, paddingBottom: Space.sm },
  rows: { paddingHorizontal: Space.md, paddingBottom: Space.lg, gap: Space.xxs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingHorizontal: Space.md,
    paddingVertical: Space.md,
    borderRadius: Radii.lg,
  },
  label: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.lg },
});
