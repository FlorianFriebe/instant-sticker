/** Dark bar while stickers are selected in "Alle Sticker": Favorit, In Pack kopieren, Fertig. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Copy, Heart, X } from '../../icons';
import { barIn, barOut, IconSwap, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Elevation, Fonts, FontSize, Radii, Space } from '../../theme';
import { NAV_ITEM_HEIGHT, NAV_PILL_HEIGHT, NAV_PILL_PADDING } from '../navMetrics';
import { LabelText } from '../ui/Text';

interface AllStickersBarProps {
  busy: boolean;
  allFavorite: boolean;
  onFavorite: () => void;
  onCopy: () => void;
  onDone: () => void;
  /** True when rendered inside the morphing BottomNav capsule. */
  embedded?: boolean;
}

const ICON = 20;

export const AllStickersBar: React.FC<AllStickersBarProps> = ({
  busy,
  allFavorite,
  onFavorite,
  onCopy,
  onDone,
  embedded = false,
}) => {
  const { colors } = useTheme();
  const actions = [
    {
      key: 'fav',
      label: allFavorite ? 'Kein Favorit' : 'Favorit',
      icon: (
        <IconSwap iconKey={allFavorite ? 'fill' : 'outline'} effect="pop">
          <Heart size={ICON} color={Brand.white} weight={allFavorite ? 'fill' : 'bold'} />
        </IconSwap>
      ),
      onPress: onFavorite,
    },
    { key: 'copy', label: 'In Pack kopieren', icon: <Copy size={ICON} color={Brand.white} weight="bold" />, onPress: onCopy },
    { key: 'done', label: 'Fertig', icon: <X size={ICON} color={Brand.white} weight="bold" />, onPress: onDone },
  ];
  const inner = actions.map((a) => (
    <PressableScale
      key={a.key}
      onPress={a.onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={a.label}
      style={styles.action}
    >
      {a.icon}
      <LabelText style={[styles.label, { color: Brand.white }]}>
        {a.label}
      </LabelText>
    </PressableScale>
  ));
  if (embedded) {
    return <View style={[styles.embedded, { opacity: busy ? 0.6 : 1 }]}>{inner}</View>;
  }
  return (
    <Animated.View
      entering={barIn}
      exiting={barOut}
      style={[styles.bar, { backgroundColor: colors.nav, borderColor: colors.navBorder, opacity: busy ? 0.6 : 1 }]}
    >
      {inner}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  embedded: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: NAV_ITEM_HEIGHT,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: NAV_PILL_PADDING,
    borderRadius: Radii.pill,
    borderWidth: 1,
    height: NAV_PILL_HEIGHT,
    boxShadow: Elevation.navPill,
    elevation: 12,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: NAV_ITEM_HEIGHT,
    gap: Space.xxs,
  },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
