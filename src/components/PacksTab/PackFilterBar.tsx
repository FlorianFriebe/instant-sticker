/**
 * Filter row of "Packs", like the one on the home tab: kind chips on the left, small round
 * buttons on the right for searching stickers, the order and list or grid.
 */
import { StyleSheet, View } from 'react-native';
import { ArrowsDownUp, MagnifyingGlass, Rows, SquaresFour } from '../../icons';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Radii, Space } from '../../theme';
import { Chip } from '../ui';
import { PACK_KINDS, type PackKind } from './packFilter';

/** Same height as the chips. */
const BUTTON = 34;
const ICON = 18;

interface PackFilterBarProps {
  kind: PackKind;
  onKind: (kind: PackKind) => void;
  /** Hidden while there is nothing to search. */
  onSearch?: () => void;
  /** Hidden with fewer than two packs. */
  onSort?: () => void;
  layout: 'list' | 'grid';
  onToggleLayout: () => void;
}

export function PackFilterBar({ kind, onKind, onSearch, onSort, layout, onToggleLayout }: PackFilterBarProps) {
  const { colors } = useTheme();
  const grid = layout === 'grid';
  const button = (label: string, icon: React.ReactNode, onPress: () => void, on = false) => (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      style={[styles.button, { backgroundColor: on ? colors.inverse : colors.card }]}
    >
      {icon}
    </PressableScale>
  );
  return (
    <View style={styles.bar}>
      <View style={styles.chips}>
        {PACK_KINDS.map((k) => (
          <Chip key={k.id} label={k.label} selected={kind === k.id} onPress={() => onKind(k.id)} />
        ))}
      </View>
      <View style={styles.buttons}>
        {onSearch
          ? button('Sticker suchen', <MagnifyingGlass size={ICON} color={colors.textPrimary} />, onSearch)
          : null}
        {onSort ? button('Packs sortieren', <ArrowsDownUp size={ICON} color={colors.textPrimary} />, onSort) : null}
        {button(
          grid ? 'Als Liste zeigen' : 'Als Raster zeigen',
          grid ? (
            <SquaresFour size={ICON} color={colors.inverseText} weight="fill" />
          ) : (
            <Rows size={ICON} color={colors.textPrimary} />
          ),
          onToggleLayout,
          grid
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  chips: { flex: 1, flexDirection: 'row', gap: Space.xs + 2 },
  buttons: { flexDirection: 'row', gap: Space.xs },
  button: { width: BUTTON, height: BUTTON, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
});
