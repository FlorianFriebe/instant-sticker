/**
 * "Text → Sticker": the bar under the grid, as on a phone keyboard: source buttons, a divider,
 * the lens, then (for emojis) the category icons.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MagnifyingGlass } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control, StickerGridLayout } from '../../../theme';
import { EditorButton } from '../../ui';

interface StickerBarProps {
  /** Emoji / Galerie / Eigene Sticker as icon buttons (`StickerSources`). */
  sources: React.ReactNode;
  /** The lens: turns the whole bar into the search field. */
  onSearch: () => void;
  /** Category icons, filling the rest of the row. */
  children?: React.ReactNode;
}

const ICON = 16;

/** Hairline on top, then one row that never wraps. */
export function StickerBar({ sources, onSearch, children }: StickerBarProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.line, { backgroundColor: colors.control }]} />
      <View style={styles.row}>
        {sources}
        <View style={[styles.divider, { backgroundColor: colors.handle }]} />
        <EditorButton
          square
          style={styles.button}
          accessibilityLabel="Sticker suchen"
          icon={(c) => <MagnifyingGlass size={ICON} color={c} weight="bold" />}
          onPress={onSearch}
        />
        {children}
      </View>
    </View>
  );
}

/** The bar's line on top, alone (above the search field). */
export function StickerBarLine() {
  const { colors } = useTheme();
  return <View style={[styles.line, { backgroundColor: colors.control }]} />;
}

export const barStyles = StyleSheet.create({
  /** Source and lens buttons. */
  button: { width: StickerGridLayout.barButton },
});

const styles = StyleSheet.create({
  wrap: { gap: Control.gap },
  line: { height: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: Control.gap, height: Control.height },
  divider: { width: 1, height: StickerGridLayout.dividerHeight },
  button: barStyles.button,
});
