/** Dark bar while stickers are selected in "Alle Sticker": Favorit, In Pack kopieren, Fertig. */
import React from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { Copy, Heart, X } from '../../icons';
import { barIn, barOut, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Radii, Space } from '../../theme';
import { Text } from '../ui/Text';

interface AllStickersBarProps {
  busy: boolean;
  allFavorite: boolean;
  onFavorite: () => void;
  onCopy: () => void;
  onDone: () => void;
}

const ICON = 22;
const BAR_MIN_HEIGHT = 64;

export const AllStickersBar: React.FC<AllStickersBarProps> = ({ busy, allFavorite, onFavorite, onCopy, onDone }) => {
  const { colors } = useTheme();
  const actions = [
    {
      key: 'fav',
      label: allFavorite ? 'Kein Favorit' : 'Favorit',
      icon: <Heart size={ICON} color={Brand.white} weight={allFavorite ? 'fill' : 'regular'} />,
      onPress: onFavorite,
    },
    { key: 'copy', label: 'In Pack kopieren', icon: <Copy size={ICON} color={Brand.white} />, onPress: onCopy },
    { key: 'done', label: 'Fertig', icon: <X size={ICON} color={Brand.white} />, onPress: onDone },
  ];
  return (
    <Animated.View entering={barIn} exiting={barOut} style={[styles.bar, { backgroundColor: colors.nav, opacity: busy ? 0.6 : 1 }]}>
      {actions.map((a) => (
        <PressableScale
          key={a.key}
          onPress={a.onPress}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={a.label}
          style={styles.action}
        >
          {a.icon}
          <Text style={[styles.label, { color: Brand.white }]} numberOfLines={1}>
            {a.label}
          </Text>
        </PressableScale>
      ))}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Space.sm,
    borderRadius: Radii.sheet,
    minHeight: BAR_MIN_HEIGHT,
    elevation: 8,
  },
  action: { flex: 1, alignItems: 'center', gap: Space.xs, paddingVertical: Space.sm },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
