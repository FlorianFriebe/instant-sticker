import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { PencilSimple, Sparkle } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import type { CutoutMethod } from './useCutout';

export type CutoutToolKey = 'auto' | 'pen';

interface CutoutModeTilesProps {
  method: CutoutMethod | null;
  /** Tool being prepared (ML or empty cut-out loading). */
  pending: CutoutToolKey | null;
  onToggle: (tool: CutoutToolKey) => void;
}

const TILE = 64;
const ICON = 16;

const TOOLS: { key: CutoutToolKey; title: string; sub: string; Glyph: typeof Sparkle }[] = [
  { key: 'auto', title: 'Auto', sub: 'Motiv erkennen', Glyph: Sparkle },
  { key: 'pen', title: 'Stift', sub: 'selbst malen', Glyph: PencilSimple },
];

const isOn = (method: CutoutMethod | null, key: CutoutToolKey) =>
  key === 'auto' ? method === 'auto' || method === 'adjust' : method === 'adjust' || method === 'manual';

/**
 * Two big buttons, each switched on and off on its own: "Auto" finds the subject,
 * "Stift" paints it in or out. Both on = start from Auto and correct with the pen.
 */
export function CutoutModeTiles({ method, pending, onToggle }: CutoutModeTilesProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {TOOLS.map(({ key, title, sub, Glyph }) => {
        const on = isOn(method, key);
        const busy = key === pending;
        const iconColor = on ? colors.inverseText : colors.accent;
        return (
          <PressableScale
            key={key}
            onPress={() => {
              onToggle(key);
            }}
            accessibilityRole="switch"
            accessibilityLabel={`${title}, ${sub}`}
            accessibilityState={{ checked: on, busy }}
            style={[
              styles.tile,
              { backgroundColor: on ? colors.inverse : colors.segment, opacity: busy ? 0.6 : 1 },
            ]}
          >
            <Glyph size={ICON} color={iconColor} weight={key === 'auto' ? 'fill' : 'bold'} />
            <Text style={[styles.title, { color: on ? colors.inverseText : colors.textPrimary }]}>{title}</Text>
            <Text style={[styles.sub, { color: on ? colors.inverseText : colors.textSecondary }]}>{sub}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Space.xs },
  tile: {
    flex: 1,
    height: TILE,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xxs,
  },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.body },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.tiny },
});
