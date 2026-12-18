/** Foreground playback of the selected sticker’s validated sound in the full-screen viewer. */
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Play, Stop } from '../../icons';
import { PressableScale } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import { Brand, LightColors, Fonts, FontSize, Radii, Space } from '../../theme';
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

function Player({ sound }: { sound: { uri: string; durationMs: number } }) {
  const player = useAudioPlayer(sound.uri);
  const status = useAudioPlayerStatus(player);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') player.pause();
    });
    return () => sub.remove();
  }, [player]);
  const toggle = async () => {
    if (status.playing) {
      player.pause();
      await player.seekTo(0);
    } else {
      await player.seekTo(0);
      player.play();
    }
  };
  return (
    <PressableScale
      onPress={() => void toggle().catch(() => {})}
      accessibilityRole="button"
      style={styles.pill}
    >
      <View style={styles.playIcon}>
        {status.playing ? <Stop size={18} color={Brand.white} weight="fill" /> : <Play size={18} color={Brand.white} weight="fill" />}
      </View>
      <Text style={styles.label}>{status.playing ? 'Ton stoppen' : 'Ton abspielen'}</Text>
      <Text style={styles.duration}>{(sound.durationMs / 1000).toFixed(1).replace('.', ',')} s</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: Space.sm,
    marginTop: Space.md, paddingHorizontal: Space.md, paddingVertical: Space.xs,
    borderRadius: Radii.pill, backgroundColor: Brand.white },
  playIcon: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: Radii.pill, backgroundColor: Brand.orange },
  label: { color: Brand.anthracite, fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  duration: { color: LightColors.textSecondary, fontFamily: Fonts.regular, fontSize: FontSize.sm },
});
