/** Dark pill just above the card: a full pack with "Ersetzen", or that WhatsApp said no. */
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { barIn, barOut, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, SheetLayout, Space } from '../../theme';
import { Text } from '../ui/Text';
import { NOTICE_HEIGHT } from './saveFlowLayout';

const ACTION = 30;

interface FlowNoticeProps {
  text: string;
  /** Upper edge of the card below it. */
  cardTop: number;
  action?: { label: string; onPress: () => void };
}

export function FlowNotice({ text, cardTop, action }: FlowNoticeProps) {
  const { colors } = useTheme();
  return (
    <Animated.View
      pointerEvents="box-none"
      entering={barIn}
      exiting={barOut}
      style={[styles.place, { top: cardTop - NOTICE_HEIGHT - Space.md }]}
    >
      <View
        accessibilityLiveRegion="polite"
        style={[styles.pill, action && styles.withAction, { backgroundColor: colors.inverse }]}
      >
        <Text numberOfLines={1} ellipsizeMode="middle" style={[styles.text, { color: colors.inverseText }]}>{text}</Text>
        {action && (
          <PressableScale
            onPress={action.onPress}
            hitSlop={Space.sm}
            accessibilityRole="button"
            style={[styles.action, { backgroundColor: colors.inverseAction }]}
          >
            <Text style={[styles.label, { color: colors.inverseText }]}>{action.label}</Text>
          </PressableScale>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: Space.lg, right: Space.lg, alignItems: 'center' },
  pill: {
    height: NOTICE_HEIGHT,
    maxWidth: SheetLayout.maxWidth,
    borderRadius: Radii.pill,
    paddingHorizontal: Space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  withAction: { paddingRight: Space.xs },
  text: { flexShrink: 1, fontFamily: Fonts.medium, fontSize: FontSize.body },
  action: { height: ACTION, borderRadius: Radii.pill, paddingHorizontal: Space.md, justifyContent: 'center' },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
});
