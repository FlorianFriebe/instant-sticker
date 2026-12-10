import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { Button } from '../ui';
import { barIn, barOut } from '../../motion';
import Animated from 'react-native-reanimated';

interface PlaceBarProps {
  count: number;
  onAtEnd: () => void;
  onCancel: () => void;
  style?: StyleProp<ViewStyle>;
}

/** "Sortieren": tells where to tap and offers "Ans Ende" and "Abbrechen". */
export const PlaceBar: React.FC<PlaceBarProps> = ({ count, onAtEnd, onCancel, style }) => {
  const { colors } = useTheme();
  return (
    <Animated.View entering={barIn} exiting={barOut} style={[styles.bar, { backgroundColor: colors.nav }, style]}>
      <Text style={[styles.hint, { color: colors.navText }]}>
        {count === 1 ? 'Tippe den Sticker, vor den er soll' : `Tippe den Sticker, vor den die ${count} sollen`}
      </Text>
      <View style={styles.row}>
        <Button label="Abbrechen" variant="secondary" height={40} onPress={onCancel} style={styles.flex} />
        <Button label="Ans Ende" height={40} onPress={onAtEnd} style={styles.flex} />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  bar: { padding: Space.md, borderRadius: Radii.sheet, gap: Space.sm, elevation: 8 },
  hint: { textAlign: 'center', fontFamily: Fonts.semibold, fontSize: FontSize.md },
  row: { flexDirection: 'row', gap: Space.sm },
  flex: { flex: 1 },
});
