/** Foreground playback with elapsed time for the selected sticker in the full-screen viewer. */
import { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Pause, Play } from '../../icons';
import { IconSwap, PressableScale } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import { Control, Fonts, FontSize, Radii, Space } from '../../theme';
import { useTheme } from '../../ThemeContext';
import { Text } from '../ui/Text';

export function StickerSoundPlayer({ packId, fileName }: { packId: string; fileName: string }) {
  const [sound, setSound] = useState<{ uri: string; durationMs: number } | null>(null);
  useEffect(() => {
    let live = true;
    void WaStickerBridge.stickerSound(packId, fileName).then((value) => {
      if (live) setSound(value);
    }).catch(() => {});
    return () => { live = false; };
  }, [packId, fileName]);
  return sound ? <Player sound={sound} /> : null;
}

function seconds(value: number) {
  return `${value.toFixed(1).replace('.', ',')} s`;
}

function Player({ sound }: { sound: { uri: string; durationMs: number } }) {
  const { colors } = useTheme();
  const player = useAudioPlayer(sound.uri, { updateInterval: 100 });
  const status = useAudioPlayerStatus(player);
  const playbackRequest = useRef(0);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        playbackRequest.current += 1;
        player.pause();
      }
    });
    return () => {
      playbackRequest.current += 1;
      sub.remove();
    };
  }, [player]);

  const total = sound.durationMs / 1000;
  const elapsed = Math.max(0, Math.min(total, status.currentTime || 0));
  const progress = total > 0 ? Math.round(elapsed / total * 100) : 0;
  const label = status.playing ? 'Ton anhalten' : 'Ton abspielen';
  const Icon = status.playing ? Pause : Play;

  const toggle = async () => {
    const request = ++playbackRequest.current;
    if (player.playing) {
      player.pause();
      return;
    }
    if (status.didJustFinish || status.playbackState === 'ended') await player.seekTo(0);
    if (request === playbackRequest.current) player.play();
  };

  return (
    <View style={[styles.player, { backgroundColor: colors.card }]}>
      <PressableScale
        onPress={() => void toggle().catch(() => {})}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[styles.play, { backgroundColor: colors.controlOn }]}
      >
        <IconSwap iconKey={status.playing ? 'pause' : 'play'} effect="spin">
          <Icon size={18} color={colors.controlOnText} weight="fill" />
        </IconSwap>
      </PressableScale>
      <View style={styles.readout}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Wiedergabefortschritt"
          accessibilityValue={{ min: 0, max: 100, now: progress, text: `${seconds(elapsed)} von ${seconds(total)}` }}
          style={[styles.track, { backgroundColor: colors.segment }]}
        >
          <View style={[styles.progress, { width: `${progress}%`, backgroundColor: colors.accent }]} />
        </View>
        <Text style={[styles.time, { color: colors.textSecondary }]}>{seconds(elapsed)} / {seconds(total)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  player: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: Space.md,
    marginTop: Space.sm, paddingHorizontal: Space.md, paddingVertical: Space.xs, borderRadius: Radii.card },
  play: { width: Control.height + Space.lg, height: Control.height + Space.lg,
    alignItems: 'center', justifyContent: 'center', borderRadius: Radii.pill },
  readout: { gap: Space.xs, minWidth: 112, flexShrink: 1 },
  track: { height: Space.xs, borderRadius: Radii.pill, overflow: 'hidden' },
  progress: { height: '100%', borderRadius: Radii.pill },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  time: { fontFamily: Fonts.regular, fontSize: FontSize.xs, fontVariant: ['tabular-nums'] },
});
