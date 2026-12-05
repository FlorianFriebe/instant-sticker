import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Images } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { StickerFangIcon } from '../ui';
import { EmptyState } from './EmptyState';

const ICON_LG = 32;

interface GalleryListEmptyProps {
  loading: boolean;
  /** Nothing caught and nothing in the gallery at all (not just for this filter). */
  nothingAtAll: boolean;
  onOpenSystemPicker: () => void;
}

/** What the gallery grid shows without tiles: loading, the full empty state, or "nothing for this filter". */
export const GalleryListEmpty: React.FC<GalleryListEmptyProps> = ({ loading, nothingAtAll, onOpenSystemPicker }) => {
  const { colors } = useTheme();
  if (loading) {
    return (
      <View style={styles.loaderBox}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  if (nothingAtAll) {
    return (
      <EmptyState
        icon={<StickerFangIcon size={ICON_LG} color={colors.accent} strokeWidth={1.6} />}
        title="Noch keine Aufnahmen"
        text="Mach einen Screenshot oder eine Bildschirmaufnahme. Sticker-Fang legt sie hier ab."
        actionLabel="Aus Galerie wählen"
        actionIcon={<Images size={18} color={colors.accentOn} weight="regular" />}
        onAction={onOpenSystemPicker}
      />
    );
  }
  return (
    <Text style={[styles.noMatch, { color: colors.textSecondary }]}>
      Nichts für diesen Filter oder Zeitraum gefunden.
    </Text>
  );
};

const styles = StyleSheet.create({
  loaderBox: { paddingVertical: Space.xl * 2, alignItems: 'center' },
  noMatch: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
    textAlign: 'center',
    paddingVertical: Space.xl * 2,
  },
});
