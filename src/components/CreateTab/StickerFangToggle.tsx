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
const TRACK_W = 52;
const TRACK_H = 32;
const KNOB = 26;
/** Gap around the knob inside the 1px track border. */
const KNOB_INSET = (TRACK_H - 2 - KNOB) / 2;

/** Large glass pill in the header that switches "Sticker-Fang" on and off. */
export const StickerFangToggle: React.FC<StickerFangToggleProps> = ({ running, onToggle }) => {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: running }}
      accessibilityLabel="Sticker-Fang"
      style={({ pressed }) => [
        styles.pill,
        {
          backgroundColor: colors.glassOnAccent,
          borderColor: colors.glassOnAccentBorder,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.badge,
          running
            ? { backgroundColor: colors.accentOn }
            : { borderWidth: 1, borderColor: colors.glassOnAccentBorder },
        ]}
      >
        <Broadcast
          size={22}
          color={running ? colors.accent : colors.headerText}
          weight={running ? 'bold' : 'regular'}
        />
      </View>

      <View style={styles.texts}>
        <Text style={[styles.title, { color: colors.headerText }]} numberOfLines={1}>
          Sticker-Fang
        </Text>
        <Text style={[styles.state, { color: colors.headerText }]}>{running ? 'AN' : 'AUS'}</Text>
      </View>

      <View
        style={[
          styles.track,
          running
            ? { backgroundColor: colors.accentOn, borderColor: colors.accentOn }
            : { backgroundColor: colors.glassOnAccent, borderColor: colors.glassOnAccentBorder },
        ]}
      >
        <View
          style={[
            styles.knob,
            running
              ? { right: KNOB_INSET, backgroundColor: colors.accent }
              : { left: KNOB_INSET, backgroundColor: colors.headerText },
          ]}
        />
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
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  knob: {
    position: 'absolute',
    top: KNOB_INSET,
    width: KNOB,
    height: KNOB,
    borderRadius: Radii.pill,
  },
});
