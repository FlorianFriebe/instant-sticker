/**
 * Filter row of "Packs", like the one on the home tab: scrollable kind chips and aligned search, sort and layout actions.
 */
import { StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { ArrowsDownUp, MagnifyingGlass, Rows, SquaresFour } from '../../icons';
import { usePagerGesture } from '../../motion';
import { FilterControl } from '../../theme';
import { Chip } from '../ui';
import { PACK_KINDS, type PackKind } from './packFilter';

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
  const grid = layout === 'grid';
  const pager = usePagerGesture();

  return (
    <View style={styles.bar}>
      <ScrollView
        horizontal
        block={pager}
        showsHorizontalScrollIndicator={false}
        style={styles.chips}
        contentContainerStyle={styles.chipRow}
      >
        {PACK_KINDS.map((k) => (
          <Chip key={k.id} label={k.label} selected={kind === k.id} onPress={() => onKind(k.id)} />
        ))}
      </ScrollView>
      <View style={styles.buttons}>
        {onSearch && (
          <Chip label="Sticker suchen" iconOnly onPress={onSearch}
            icon={(foreground) => <MagnifyingGlass size={FilterControl.iconSize} color={foreground}/>} />
        )}
        {onSort && (
          <Chip label="Packs sortieren" iconOnly onPress={onSort}
            icon={(foreground) => <ArrowsDownUp size={FilterControl.iconSize} color={foreground}/>} />
        )}
        <Chip
          label={grid ? 'Als Liste zeigen' : 'Als Raster zeigen'}
          iconOnly
          selected={grid}
          onPress={onToggleLayout}
          icon={(foreground) => grid
            ? <SquaresFour size={FilterControl.iconSize} color={foreground} weight="fill" />
            : <Rows size={FilterControl.iconSize} color={foreground} />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: FilterControl.gap },
  chips: { flex: 1, minWidth: 0 },
  chipRow: { minHeight: FilterControl.touchSize, alignItems: 'center', gap: FilterControl.gap },
  buttons: { height: FilterControl.touchSize, flexDirection: 'row', alignItems: 'center', gap: FilterControl.gap },
});
