/** Volume, "Gleich laut | Rauschen weg | Stimme klar" and the voice effects, in the columns of the Ton tab. */
import { StyleSheet, View } from 'react-native';
import { Equalizer, Sparkle, UserSound } from '../../../icons';
import { Control, FontSize, Space } from '../../../theme';
import { EditorButton, ScrubRuler } from '../../ui';
import { useControl } from '../../ui/controlSize';
import { useLabelSize } from '../../ui/narrow';
import { VOICE_STEPS, VOLUME_RULER } from '../editorOptions';
import type { StickerSound } from './useStickerSound';

/** Small enough that "Rauschen weg" still fits beside it in a 360 dp window. */
const ICON = 12;

export function VoiceRows({ sound }: { sound: StickerSound }) {
  const c = useControl();
  const fit = useLabelSize();
  const x = sound.extras;
  const on = sound.source !== 'off';
  return (
    <View style={[{ gap: c.rowGap }, !on && styles.off]} pointerEvents={on ? 'auto' : 'none'}>
      <ScrubRuler compact fieldLabel="Lautst." {...VOLUME_RULER} value={sound.volume} resetValue={VOLUME_RULER.reset}
        onChange={sound.setVolume} format={(v) => `${Math.round(v)} %`} accessibilityLabel="Lautstärke" />
      <View style={styles.row}>
        <EditorButton role="switch" label="Gleich laut" selected={x.normalize} style={styles.cell}
          icon={(color) => <Equalizer size={ICON} color={color} weight="bold" />} onPress={() => sound.setExtras({ normalize: !x.normalize })} />
        <EditorButton role="switch" label="Rauschen weg" selected={x.denoise} style={styles.cell}
          icon={(color) => <Sparkle size={ICON} color={color} weight="bold" />} onPress={() => sound.setExtras({ denoise: !x.denoise })} />
        <EditorButton role="switch" label="Stimme klar" selected={x.clear === true} style={styles.cell}
          icon={(color) => <UserSound size={ICON} color={color} weight="bold" />}
          onPress={() => sound.setExtras({ clear: x.clear ? undefined : true })} />
      </View>
      <View style={styles.row}>
        {VOICE_STEPS.map((v) => (
          <EditorButton key={v.label} label={v.label} selected={v.pitch === x.pitch && v.effect === x.effect}
            style={styles.cell} labelStyle={{ fontSize: fit(FontSize.xs) }} onPress={() => sound.setExtras({ pitch: v.pitch, effect: v.effect })} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Control.gap },
  cell: { flexBasis: 0, paddingHorizontal: Space.xxs },
  off: { opacity: 0.4 },
});
