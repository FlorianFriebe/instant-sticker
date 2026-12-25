/**
 * "⋯ Ton-Einstellungen" (#347), the second page under the tracks: Ein- and Ausblenden side by
 * side, then −0,1 / +0,1 (sound a little earlier or later), Angleichen, Rauschen weg and Stimme.
 * "‹ Zurück" goes back to the first page.
 */
import { StyleSheet, View } from 'react-native';
import { CaretLeft, Equalizer, UserSound, Waveform } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space, TrimLayout } from '../../../theme';
import { EditorButton, ScrubRuler } from '../../ui';
import { Text } from '../../ui/Text';
import { FADE_RULER, SOUND_NUDGE_MS, VOICE_STEPS } from '../editorOptions';
import type { StickerSound } from './useStickerSound';

const ICON = 15;
const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;

/** Replaces the readout: title, page dots and "‹ Zurück". */
export function SoundExtrasHead({ onBack }: { onBack: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.head}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Ton-Einstellungen</Text>
      <View style={styles.dots}>
        <View style={[styles.dot, { backgroundColor: colors.handle }]} />
        <View style={[styles.dot, styles.dotOn, { backgroundColor: colors.accent }]} />
      </View>
      <EditorButton grow={false} label="Zurück" accessibilityLabel="Zurück zu Trimmen"
        icon={(c) => <CaretLeft size={ICON} color={c} weight="bold" />} onPress={onBack} />
    </View>
  );
}

/** The two rows of settings. */
export function SoundExtrasRows({ sound }: { sound: StickerSound }) {
  const { colors } = useTheme();
  const x = sound.extras;
  const voice = Math.max(0, VOICE_STEPS.findIndex((v) => v.pitch === x.pitch && v.effect === x.effect));
  const half = (label: string, value: number, onChange: (v: number) => void, a11y: string) => (
    <View style={styles.half}>
      <Text numberOfLines={1} style={[styles.halfLabel, { color: colors.textSecondary }]}>{label}</Text>
      <View style={styles.flex}>
        <ScrubRuler compact {...FADE_RULER} value={value} resetValue={FADE_RULER.reset}
          onChange={onChange} format={seconds} accessibilityLabel={a11y} />
      </View>
    </View>
  );
  return (
    <>
      <View style={styles.row}>
        {half('Ein', x.fadeInMs, (v) => sound.setExtras({ fadeInMs: v }), 'Einblenden')}
        {half('Aus', x.fadeOutMs, (v) => sound.setExtras({ fadeOutMs: v }), 'Ausblenden')}
      </View>
      <View style={styles.buttons}>
        <EditorButton label="−0,1" accessibilityLabel="Ton 0,1 Sekunden früher" onPress={() => sound.nudge(-SOUND_NUDGE_MS)} />
        <EditorButton label="+0,1" accessibilityLabel="Ton 0,1 Sekunden später" onPress={() => sound.nudge(SOUND_NUDGE_MS)} />
        <EditorButton role="switch" selected={x.normalize} accessibilityLabel="Lautstärke angleichen"
          icon={(c) => <Equalizer size={ICON} color={c} weight="bold" />} label="Gleich"
          onPress={() => sound.setExtras({ normalize: !x.normalize })} />
        <EditorButton role="switch" selected={x.denoise} accessibilityLabel="Rauschen weg"
          icon={(c) => <Waveform size={ICON} color={c} weight="bold" />} label="Ruhe"
          onPress={() => sound.setExtras({ denoise: !x.denoise })} />
        <EditorButton accessibilityLabel={`Stimme: ${VOICE_STEPS[voice]!.label}`} states={{ count: VOICE_STEPS.length, index: voice }}
          icon={(c) => <UserSound size={ICON} color={c} weight="bold" />}
          onPress={() => {
            const next = VOICE_STEPS[(voice + 1) % VOICE_STEPS.length]!;
            sound.setExtras({ pitch: next.pitch, effect: next.effect });
          }} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  head: { height: Control.height, flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  title: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  dots: { flexDirection: 'row', gap: Space.xxs, alignItems: 'center' },
  dot: { width: Space.xs + Space.xxs, height: Space.xs + Space.xxs, borderRadius: Radii.pill },
  dotOn: { width: Space.md },
  row: { flexDirection: 'row', gap: Space.md, height: Control.height },
  half: { flex: 1, flexDirection: 'row', alignItems: 'center', minWidth: 0 },
  halfLabel: { width: TrimLayout.halfLabel - Space.md, fontFamily: Fonts.medium, fontSize: FontSize.xs },
  flex: { flex: 1, minWidth: 0 },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: Control.gap, height: Control.height },
});
