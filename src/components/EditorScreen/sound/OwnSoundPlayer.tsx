/** "Eigener Ton" once there is one: the dark button plays it and shows its wave and length. */
import { StyleSheet, View } from 'react-native';
import { Play } from '../../../icons';
import { PressableScale } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, SoundLayout, Space } from '../../../theme';
import { useControl } from '../../ui/controlSize';
import { Text } from '../../ui/Text';
import { seconds } from './recordMath';
import type { StickerSound } from './useStickerSound';

const BARS = 10;

export function OwnSoundPlayer({ sound }: { sound: StickerSound }) {
  const { colors } = useTheme();
  const c = useControl();
  const uri = sound.draft.uri;
  const peaks = sound.info?.peaks ?? [];
  const bars = Array.from({ length: BARS }, (_, i) => peaks[Math.floor((i * peaks.length) / BARS)] ?? 0);
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel="Eigenen Ton anhören"
      onPress={() => { if (uri) void WaStickerBridge.playSoundPreview(uri, false, 1).catch(() => {}); }}
      style={[styles.player, { height: c.height, backgroundColor: colors.controlOn }]}>
      <Play size={13} color={colors.controlOnText} weight="fill" />
      <View style={styles.wave} pointerEvents="none">
        {bars.map((v, i) => (
          <View key={i} style={[styles.bar, { height: Math.max(SoundLayout.waveBar, v * SoundLayout.waveHeight), backgroundColor: colors.accent }]} />
        ))}
      </View>
      <Text numberOfLines={1} style={[styles.time, { color: colors.controlOnText }]}>{seconds(sound.info?.durationMs ?? 0)}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  player: {
    flex: 1, minWidth: 0, borderRadius: Radii.control, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Space.xs, paddingHorizontal: Space.xs,
  },
  wave: { flexShrink: 1, height: SoundLayout.waveHeight, flexDirection: 'row', alignItems: 'center', gap: SoundLayout.waveGap, overflow: 'hidden' },
  bar: { width: SoundLayout.waveBar, borderRadius: Radii.hair },
  time: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, fontVariant: ['tabular-nums'] },
});
