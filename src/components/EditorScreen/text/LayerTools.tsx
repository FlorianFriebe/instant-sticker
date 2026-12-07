import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PencilSimple, Smiley, TextT } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Space } from '../../../theme';
import { SegmentedTabs } from '../../ui';

/** Sub-tabs of "Text": texts, drawing with the pen, emoji stickers. */
export type LayerTab = 'text' | 'pen' | 'sticker';

interface LayerToolsProps {
  tab: LayerTab;
  onSelectTab: (tab: LayerTab) => void;
  text: React.ReactNode;
  pen: React.ReactNode;
  sticker: React.ReactNode;
}

const ICON = 15;

/** "Text" tab: everything that goes on top of the picture, as Text / Stift / Sticker. */
export const LayerTools: React.FC<LayerToolsProps> = ({ tab, onSelectTab, text, pen, sticker }) => {
  const { colors } = useTheme();
  const tone = (on: boolean) => (on ? colors.accent : colors.textSecondary);
  return (
    <View style={styles.stack}>
      <SegmentedTabs<LayerTab>
        height={36}
        options={[
          { value: 'text', label: 'Text', icon: (on) => <TextT size={ICON} color={tone(on)} weight="bold" /> },
          { value: 'pen', label: 'Stift', icon: (on) => <PencilSimple size={ICON} color={tone(on)} weight="bold" /> },
          { value: 'sticker', label: 'Sticker', icon: (on) => <Smiley size={ICON} color={tone(on)} weight="bold" /> },
        ]}
        value={tab}
        onChange={onSelectTab}
      />
      {tab === 'text' ? text : tab === 'pen' ? pen : sticker}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
});
