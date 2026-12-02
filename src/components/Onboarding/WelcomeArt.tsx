import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CaretRight } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Illustration } from '../../theme';
import { PhoneShot } from './PhoneShot';

/** Onboarding 1: a screenshot turns into a sticker. */
export function WelcomeArt() {
  const { colors } = useTheme();
  return (
    <View style={styles.art}>
      <View style={[styles.phone, styles.lifted]}>
        <PhoneShot />
      </View>
      <View style={styles.arrow}>
        <CaretRight size={40} color={colors.accent} weight="bold" />
      </View>
      <View style={[styles.stickerRing, styles.lifted]}>
        <View style={styles.sticker}>
          <View style={styles.zoom}>
            <PhoneShot />
          </View>
        </View>
      </View>
      <View style={[styles.smallRing, styles.lifted]}>
        <View style={styles.small} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  art: { width: 300, height: 300 },
  lifted: { elevation: 12 },
  phone: {
    position: 'absolute',
    left: 20,
    top: 40,
    width: 140,
    height: 240,
    borderRadius: 24,
    overflow: 'hidden',
    transform: [{ rotate: '-6deg' }],
  },
  arrow: { position: 'absolute', left: 150, top: 130 },
  stickerRing: {
    position: 'absolute',
    right: 14,
    top: 64,
    padding: 6,
    borderRadius: 34,
    backgroundColor: Illustration.stickerRing,
    transform: [{ rotate: '5deg' }],
  },
  sticker: { width: 120, height: 120, borderRadius: 28, overflow: 'hidden' },
  zoom: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, transform: [{ scale: 1.9 }, { translateY: 2 }] },
  smallRing: {
    position: 'absolute',
    right: 35,
    top: 200,
    padding: 5,
    borderRadius: 27,
    backgroundColor: Illustration.stickerRing,
    transform: [{ rotate: '-8deg' }],
  },
  small: { width: 84, height: 84, borderRadius: 22, backgroundColor: Illustration.peach },
});
