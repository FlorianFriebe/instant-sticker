import type React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowClockwise, FlipHorizontal } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Space } from '../../../theme';
import { Button } from '../../ui';

interface TurnToolsProps {
  /** While the turned copy is made; both buttons wait. */
  busy: boolean;
  onTurn: () => void;
  onMirror: () => void;
}

const ICON = 20;

/** "Drehen" in "Zuschnitt": turn the photo 90° clockwise or mirror it left/right. */
export function TurnTools({ busy, onTurn, onMirror }: TurnToolsProps): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Button
        label="90° drehen"
        variant="secondary"
        icon={<ArrowClockwise size={ICON} color={colors.textPrimary} weight="bold" />}
        onPress={onTurn}
        disabled={busy}
        style={styles.flex}
      />
      <Button
        label="Spiegeln"
        variant="secondary"
        icon={<FlipHorizontal size={ICON} color={colors.textPrimary} weight="bold" />}
        onPress={onMirror}
        disabled={busy}
        style={styles.flex}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Space.md },
  flex: { flex: 1 },
});
