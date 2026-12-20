/** Scrollable pack filters with the same fixed options button as the gallery. */
import { StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { usePagerGesture } from '../../motion';
import { FilterControl } from '../../theme';
import { Chip } from '../ui';
import { FILTER_BAR_END_INSET, FilterBarEnd } from '../ui/FilterBarEnd';
import { PACK_KINDS, type PackKind } from './packFilter';

interface PackFilterBarProps {
  kind: PackKind;
  onKind: (kind: PackKind) => void;
  onOpenOptions: () => void;
}

export function PackFilterBar({ kind, onKind, onOpenOptions }: PackFilterBarProps) {
  const pager = usePagerGesture();

  return (
    <View style={styles.bar}>
      <ScrollView horizontal block={pager} showsHorizontalScrollIndicator={false}
        style={styles.chips} contentContainerStyle={styles.chipRow}>
        {PACK_KINDS.map((k) => (
          <Chip key={k.id} label={k.label} selected={kind === k.id} onPress={() => onKind(k.id)} />
        ))}
      </ScrollView>
      <FilterBarEnd label="Pack-Anzeige" onPress={onOpenOptions} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { width: '100%', flexDirection: 'row', alignItems: 'center' },
  chips: { flex: 1, minWidth: 0 },
  chipRow: { minHeight: FilterControl.touchSize, alignItems: 'center', gap: FilterControl.gap,
    paddingRight: FILTER_BAR_END_INSET },
});
