/**
 * "Ton" for a still image (#346): the same two sub-tabs as "Trimmen". "Zeitleiste" holds the sound
 * track, its length and the volume curve, "Ton" the source, recording and voice; two cards on tablets.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SpeakerHigh, Waveform } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control, ToolGrid } from '../../../theme';
import { SegmentedTabs, ToolCard, ToolCardGrid } from '../../ui';
import { useToolCards } from '../../ui/controlSize';
import { SoundTab } from './SoundTab';
import { MAX_SOUND_MS } from './soundTrackMath';
import { StillTimeline } from './StillTimeline';
import type { StickerSound } from './useStickerSound';

type SoundPage = 'timeline' | 'sound';

const ICON = 15;

export function StillSoundTools({ sound }: { sound: StickerSound }) {
  const { colors } = useTheme();
  const cards = useToolCards();
  // Without a sound only adding one makes sense, so file and microphone are open right away.
  const [tab, setTab] = useState<SoundPage>(sound.source === 'off' ? 'sound' : 'timeline');
  const [adding, setAdding] = useState(sound.source === 'off');
  const timeline = <StillTimeline sound={sound} onOwnSound={() => { setAdding(true); setTab('sound'); }} />;
  // A still image lasts as long as its sound, up to the longest WhatsApp plays.
  const source = <SoundTab sound={sound} stickerMs={MAX_SOUND_MS} adding={adding} onAdding={setAdding} />;
  if (cards) {
    return (
      <ToolCardGrid>
        <ToolCard title="Zeitleiste" icon={(c) => <Waveform size={ICON} color={c} weight="bold" />}>{timeline}</ToolCard>
        <ToolCard title="Ton" icon={(c) => <SpeakerHigh size={ICON} color={c} weight="bold" />}>{source}</ToolCard>
      </ToolCardGrid>
    );
  }
  const tint = (selected: boolean) => (selected ? colors.accent : colors.textSecondary);
  return (
    <View style={styles.stack}>
      <SegmentedTabs shape="control" height={ToolGrid.headHeight} value={tab} onChange={setTab} options={[
        { value: 'timeline', label: 'Zeitleiste', icon: (on) => <Waveform size={ICON} color={tint(on)} weight="bold" /> },
        { value: 'sound', label: 'Ton', icon: (on) => <SpeakerHigh size={ICON} color={tint(on)} weight="bold" /> },
      ]} />
      {tab === 'timeline' ? timeline : source}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
});
