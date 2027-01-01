/** Shared entry point to pack filters, sticker search, sorting and the layout switch. */
import { StyleSheet, View } from 'react-native';
import { ArrowsDownUp, MagnifyingGlass, Rows, SquaresFour } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { FilterControl, Fonts, FontSize } from '../../theme';
import { BottomSheet, Button, Chip, SheetModal } from '../ui';
import { Text } from '../ui/Text';
import { PACK_KINDS, type PackKind } from './packFilter';

interface PackDisplaySheetProps {
  visible: boolean;
  kind: PackKind;
  onKind: (kind: PackKind) => void;
  layout: 'list' | 'grid';
  onToggleLayout: () => void;
  onOpenSort?: () => void;
  onOpenSearch?: () => void;
  onClose: () => void;
}

export function PackDisplaySheet({
  visible, kind, onKind, layout, onToggleLayout, onOpenSort, onOpenSearch, onClose,
}: PackDisplaySheetProps) {
  const { colors } = useTheme();
  const LayoutIcon = layout === 'grid' ? Rows : SquaresFour;
  return (
    <SheetModal visible={visible} onClose={onClose}>
      <BottomSheet onDismiss={onClose}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Packs anzeigen</Text>
        <View style={styles.filters}>
          {PACK_KINDS.map((option) => (
            <Chip key={option.id} compact label={option.label}
              selected={option.id === kind} onPress={() => { onKind(option.id); onClose(); }} />
          ))}
        </View>
        {onOpenSearch && <Button variant="secondary" height={40} label="Sticker suchen" onPress={onOpenSearch}
          icon={<MagnifyingGlass size={FilterControl.iconSize} color={colors.textPrimary} weight="bold" />} />}
        {onOpenSort && <Button variant="secondary" height={40} label="Packs sortieren" onPress={onOpenSort}
          icon={<ArrowsDownUp size={FilterControl.iconSize} color={colors.textPrimary} weight="bold" />} />}
        <Button variant="secondary" height={40} label={layout === 'grid' ? 'Als Liste zeigen' : 'Als Raster zeigen'}
          onPress={onToggleLayout} icon={<LayoutIcon size={FilterControl.iconSize} color={colors.textPrimary} />} />
      </BottomSheet>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: FilterControl.gap },
});
