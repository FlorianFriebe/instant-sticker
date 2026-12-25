/** Dims the save flow and shows "Zu groß für WhatsApp" on top. */
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { TooLargeSheet } from './TooLargeSheet';

export function TooLargeOverlay(props: React.ComponentProps<typeof TooLargeSheet>) {
  const { colors } = useTheme();
  return (
    <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
      <Pressable style={styles.free} onPress={props.onClose} accessibilityLabel="Schließen" />
      <TooLargeSheet {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  free: { flex: 1 },
});
