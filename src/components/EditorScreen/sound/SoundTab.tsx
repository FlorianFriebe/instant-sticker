/** "Trimmen → Ton": where the sound comes from, its volume and its finer settings, without the tracks. */
import { StyleSheet, View } from 'react-native';
import { Control } from '../../../theme';
import { ScrubRuler, ToolRow } from '../../ui';
import { VOLUME_RULER } from '../editorOptions';
import { SoundExtrasRows } from './SoundExtras';
import { SoundRow } from './SoundRow';
import type { StickerSound } from './useStickerSound';

export function SoundTab({ sound }: { sound: StickerSound }) {
  const on = sound.source !== 'off';
  return (
    <View style={styles.stack}>
      <View style={styles.row}><SoundRow sound={sound} animated /></View>
      <View style={[styles.stack, !on && styles.off]} pointerEvents={on ? 'auto' : 'none'}>
        <ToolRow label="Lautst.">
          <ScrubRuler compact {...VOLUME_RULER} value={sound.volume} resetValue={VOLUME_RULER.reset}
            onChange={sound.setVolume} format={(v) => `${Math.round(v)} %`} accessibilityLabel="Lautstärke" />
        </ToolRow>
        <SoundExtrasRows sound={sound} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
  row: { flexDirection: 'row', alignItems: 'center', gap: Control.gap },
  off: { opacity: 0.4 },
});
