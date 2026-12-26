/** Preview navigation and contrast under Android's light status bar icons. */
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CaretLeft, House } from '../../icons';
import { DarkColors, FontSize, Fonts, Space } from '../../theme';
import { useTheme } from '../../ThemeContext';
import { GlassButton } from '../ui';
import { Text } from '../ui/Text';

const HEADER_BTN = 44;

export function PreviewStatusBackdrop() {
  const { isDark } = useTheme();
  const { top } = useSafeAreaInsets();
  if (Platform.OS !== 'android' || isDark || top <= 0) return null;
  return <View pointerEvents="none" style={[styles.statusBarBackdrop, { height: top }]} />;
}

interface PreviewHeaderProps {
  title: string;
  onBack: () => void;
  /** Left out once the sticker is being made. */
  onHome?: () => void;
}

export function PreviewHeader({ title, onBack, onHome }: PreviewHeaderProps) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: top + Space.md }]}>
      <GlassButton
        icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
        onPress={onBack}
        accessibilityLabel="Zurück"
        size={HEADER_BTN}
      />
      <Text accessibilityRole="header" accessibilityLiveRegion="polite" numberOfLines={1} style={[styles.title, { color: colors.textPrimary }]}>
        {title}
      </Text>
      {onHome ? (
        <GlassButton
          icon={<House size={20} color={colors.textPrimary} weight="bold" />}
          onPress={onHome}
          accessibilityLabel="Zur Startseite"
          size={HEADER_BTN}
        />
      ) : (
        <View style={styles.noHome} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  statusBarBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: DarkColors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingBottom: Space.md,
  },
  noHome: { width: HEADER_BTN },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: Fonts.semibold,
    fontSize: FontSize.xl,
  },
});
