/**
 * "Trimmen" (#418, #460): the sub-tabs "Zeitleiste" and "Ton"; on tablets both stand one below the
 * other as cards.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FilmStrip, SpeakerHigh } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control, ToolGrid } from '../../../theme';
import { SegmentedTabs, ToolCard, ToolCardGrid } from '../../ui';
import { useToolCards } from '../../ui/controlSize';
import { SoundTab } from '../sound/SoundTab';
import { Timeline, type TimelineToolsProps } from './Timeline';

type TrimTab = 'timeline' | 'sound';

const ICON = 15;

export function TrimTools(props: Omit<TimelineToolsProps, 'onOwnSound'>) {
  const { colors } = useTheme();
  const cards = useToolCards();
  const [tab, setTab] = useState<TrimTab>('timeline');
  /** "Eigener Ton" is open without a sound yet; also asked for from the timeline. */
  const [adding, setAdding] = useState(false);
  const timeline = <Timeline {...props} onOwnSound={() => { setAdding(true); setTab('sound'); }} />;
  const sound = <SoundTab sound={props.sound} stickerMs={props.trimEndMs - props.trimStartMs} adding={adding} onAdding={setAdding} />;
  if (cards) {
    return (
      <ToolCardGrid>
        <ToolCard title="Zeitleiste" icon={(c) => <FilmStrip size={ICON} color={c} weight="bold" />}>{timeline}</ToolCard>
        <ToolCard title="Ton" icon={(c) => <SpeakerHigh size={ICON} color={c} weight="bold" />}>{sound}</ToolCard>
      </ToolCardGrid>
    );
  }
  const tint = (selected: boolean) => (selected ? colors.accent : colors.textSecondary);
  return (
    <View style={styles.stack}>
      <SegmentedTabs shape="control" height={ToolGrid.headHeight} value={tab} onChange={setTab} options={[
        { value: 'timeline', label: 'Zeitleiste', icon: (on) => <FilmStrip size={ICON} color={tint(on)} weight="bold" /> },
        { value: 'sound', label: 'Ton', icon: (on) => <SpeakerHigh size={ICON} color={tint(on)} weight="bold" /> },
      ]} />
      {tab === 'timeline' ? timeline : sound}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
});
