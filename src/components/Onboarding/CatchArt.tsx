import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { PlusSquare } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { StickerFangIcon } from '../ui';

/** Onboarding 3: notification for a new screenshot plus the two quick-settings tiles. */
export function CatchArt() {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.notice, { backgroundColor: colors.card }]}>
        <View style={[styles.noticeIcon, { backgroundColor: colors.accent }]}>
          <StickerFangIcon size={20} color={colors.accentOn} />
        </View>
        <View style={styles.noticeText}>
          <Text style={[styles.noticeTitle, { color: colors.textPrimary }]}>Neuer Screenshot</Text>
          <Text style={[styles.small, { color: colors.textSecondary }]}>
            Tippen, um einen Sticker zu machen
          </Text>
        </View>
      </View>
      <View style={styles.tiles}>
        <View style={[styles.tile, { backgroundColor: colors.accent }]}>
          <StickerFangIcon size={22} color={colors.accentOn} />
          <Text style={[styles.tileTitle, { color: colors.accentOn }]}>Sticker-Magnet</Text>
          <Text style={[styles.tiny, { color: colors.accentOn }]}>An</Text>
        </View>
        <View style={[styles.tile, { backgroundColor: colors.card }]}>
          <PlusSquare size={22} color={colors.textPrimary} weight="bold" />
          <Text style={[styles.tileTitle, { color: colors.textPrimary }]}>Andere</Text>
          <Text style={[styles.tiny, { color: colors.textSecondary }]}>Kachel</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: Space.lg + 2 },
  notice: {
    width: 280,
    paddingVertical: Space.md,
    paddingHorizontal: Space.md + 2,
    borderRadius: Radii.xl + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm + 2,
    elevation: 10,
  },
  noticeIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeText: { flex: 1, gap: 2 },
  noticeTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
  small: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  tiles: { width: 280, flexDirection: 'row', gap: Space.sm + 2 },
  tile: { flex: 1, padding: Space.md + 2, borderRadius: Radii.xl + 2, gap: Space.sm },
  tileTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
  tiny: { fontFamily: Fonts.medium, fontSize: FontSize.xs, opacity: 0.85 },
});
