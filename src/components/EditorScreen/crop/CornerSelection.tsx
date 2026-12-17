/** The all-corners and individual-corner selection shared by rounding controls. */
import { View } from 'react-native';
import { EditorButton, ToolRow } from '../../ui';
import { CornerIcon } from '../ToolIcons';
import { ALL_CORNERS } from './cornerRoundingMath';

const CORNERS = [{ label: 'Oben links', bit: 0 }, { label: 'Oben rechts', bit: 1 }, { label: 'Unten links', bit: 3 }, { label: 'Unten rechts', bit: 2 }];
const ICON = 18;

interface CornerSelectionProps {
  value: number;
  onChange: (mask: number) => void;
}

export function CornerSelection({ value, onChange }: CornerSelectionProps) {
  return (
    <ToolRow label="Ecken">
      <EditorButton label="Alle" selected={value === ALL_CORNERS} onPress={() => onChange(ALL_CORNERS)} />
      {CORNERS.map(({ label, bit }) => (
        <EditorButton key={bit} accessibilityLabel={label} selected={value !== ALL_CORNERS && Boolean(value & (1 << bit))}
          onPress={() => {
            const next = value === ALL_CORNERS ? 1 << bit : value ^ (1 << bit);
            onChange(next || ALL_CORNERS);
          }}
          icon={(color) => <View style={{ transform: [{ rotate: `${bit * 90}deg` }] }}><CornerIcon size={ICON} color={color} /></View>} />
      ))}
    </ToolRow>
  );
}
