/** Top row of "Wohin damit?": filter chips, or in their place the search or the name of a new pack. */
import { StyleSheet, View } from 'react-native';
import { MagnifyingGlass, X } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Control, FilterControl, Fonts, FontSize, Radii, Space } from '../../theme';
import { Chip } from '../ui';
import { TextInput } from '../ui/Text';
import { PACK_FILTERS, type PackFilter } from './packFilter';

export type FilterRowMode = 'filter' | 'search' | 'new';

/** Longest pack name (StickerPackStore). */
const MAX_NAME = 32;

interface PackFilterRowProps {
  mode: FilterRowMode;
  filter: PackFilter;
  /** Search text or name of the new pack. */
  text: string;
  onFilter: (filter: PackFilter) => void;
  onMode: (mode: FilterRowMode) => void;
  onText: (text: string) => void;
  onCreate: () => void;
}

export function PackFilterRow({ mode, filter, text, onFilter, onMode, onText, onCreate }: PackFilterRowProps) {
  const { colors } = useTheme();
  if (mode === 'filter') {
    return (
      <View style={styles.row}>
        {PACK_FILTERS.map((f) => (
          <Chip key={f.id} compact label={f.label} selected={filter === f.id} onPress={() => onFilter(f.id)} />
        ))}
        <View style={styles.grow} />
        <Chip
          compact
          iconOnly
          label="Pack suchen"
          onPress={() => onMode('search')}
          icon={(color) => <MagnifyingGlass size={FilterControl.iconSize} color={color} weight="bold" />}
        />
      </View>
    );
  }
  const creating = mode === 'new';
  return (
    <View style={styles.row}>
      <TextInput
        key={mode}
        autoFocus
        value={text}
        onChangeText={onText}
        onSubmitEditing={creating ? onCreate : undefined}
        returnKeyType={creating ? 'done' : 'search'}
        maxLength={MAX_NAME}
        placeholder={creating ? 'Name des Packs' : 'Pack suchen'}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={creating ? 'Name des Packs' : 'Pack suchen'}
        style={[styles.input, { backgroundColor: colors.control, color: colors.textPrimary }]}
      />
      {creating && <Chip compact selected label="Anlegen" onPress={text.trim() ? onCreate : undefined} />}
      <Chip
        compact
        iconOnly
        label="Schließen"
        onPress={() => onMode('filter')}
        icon={(color) => <X size={FilterControl.iconSize} color={color} weight="bold" />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: FilterControl.gap },
  grow: { flex: 1 },
  input: {
    flex: 1,
    height: Control.height,
    borderRadius: Radii.control,
    paddingHorizontal: Space.md,
    paddingVertical: 0,
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
  },
});
