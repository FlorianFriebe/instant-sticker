/** Frame of "Freistellen" for photos and clips: sub-tabs "Motiv" and "Rand", on tablets two cards side by side. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { UserFocus } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control, ToolGrid } from '../../../theme';
import { SegmentedTabs, ToolCard, ToolCardGrid } from '../../ui';
import { useToolCards } from '../../ui/controlSize';
import { RingIcon } from '../ToolIcons';

export type CutoutTab = 'subject' | 'edge';

const ICON = 15;

interface CutoutTabsProps {
  tab: CutoutTab;
  onTab: (tab: CutoutTab) => void;
  subject: React.ReactNode;
  edge: React.ReactNode;
}

export function CutoutTabs({ tab, onTab, subject, edge }: CutoutTabsProps) {
  const { colors } = useTheme();
  const cards = useToolCards();
  if (cards) {
    return (
      <ToolCardGrid>
        <ToolCard title="Motiv" icon={(c) => <UserFocus size={ICON} color={c} weight="bold" />}>{subject}</ToolCard>
        <ToolCard title="Rand" icon={(c) => <RingIcon size={ICON} color={c} />}>{edge}</ToolCard>
      </ToolCardGrid>
    );
  }
  const tint = (on: boolean) => (on ? colors.accent : colors.textSecondary);
  return (
    <View style={styles.stack}>
      <SegmentedTabs<CutoutTab>
        shape="control"
        height={ToolGrid.headHeight}
        options={[
          { value: 'subject', label: 'Motiv', icon: (on: boolean) => <UserFocus size={ICON} color={tint(on)} weight="bold" /> },
          { value: 'edge', label: 'Rand', icon: (on: boolean) => <RingIcon size={ICON} color={tint(on)} /> },
        ]}
        value={tab}
        onChange={onTab}
      />
      {tab === 'subject' ? subject : edge}
    </View>
  );
}

const styles = StyleSheet.create({ stack: { gap: Control.rowGap } });
