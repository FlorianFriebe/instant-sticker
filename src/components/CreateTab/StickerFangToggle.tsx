import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Broadcast } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';

interface StickerFangToggleProps {
  running: boolean;
  onToggle: () => void;
}

const HEIGHT = 60;
const BADGE = 44;

/**
 * Large pill in the header that switches "Sticker-Fang" on and off.
 * The whole pill is the switch: glass while off, solid white with orange content while on.
 */
export const StickerFangToggle: React.FC<StickerFangToggleProps> = ({ running, onToggle }) => {
  const { colors } = useTheme();
  const fg = running ? colors.accent : colors.headerText;
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: running }}
      accessibilityLabel="Sticker-Fang"
      style={({ pressed }) => [
        styles.pill,
        running
          ? { backgroundColor: colors.headerButton, borderColor: colors.headerButton }
          : { backgroundColor: colors.glassOnAccent, borderColor: colors.glassOnAccentBorder },
        { opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <View
        style={[
          styles.badge,
          running
            ? { backgroundColor: colors.accent }
            : { borderWidth: 1, borderColor: colors.glassOnAccentBorder },
        ]}
      >
        <Broadcast
          size={22}
          color={running ? colors.accentOn : colors.headerText}
          weight={running ? 'bold' : 'regular'}
        />
      </View>

      <View style={styles.texts}>
        <Text style={[styles.title, { color: fg }]} numberOfLines={1}>
          Sticker-Fang
        </Text>
        <Text style={[styles.state, { color: fg }]} numberOfLines={1}>
          {running ? 'AN · tippen zum Stoppen' : 'AUS · tippen zum Starten'}
        </Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pill: {
    flex: 1,
    height: HEIGHT,
    borderRadius: Radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.sm,
    paddingRight: Space.lg,
  },
  badge: {
    width: BADGE,
    height: BADGE,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1 },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.xl },
  state: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, opacity: 0.85 },
});
