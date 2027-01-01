/** Fixed filter action with a themed fade over chips that slide underneath. */
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SlidersHorizontal } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { FilterControl, Space } from '../../theme';
import { Chip } from './Chip';

const FADE = Space.xl + Space.sm;
export const FILTER_BAR_END_INSET = FilterControl.touchSize + Space.xs + FADE;

export function FilterBarEnd({ label, active = false, onPress }: {
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.end} pointerEvents="box-none">
      <Svg pointerEvents="none" width={FADE} height={FilterControl.touchSize}>
        <Defs>
          <LinearGradient id="filter-fade" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={colors.bg} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.bg} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={FADE} height={FilterControl.touchSize} fill="url(#filter-fade)" />
      </Svg>
      <View style={[styles.back, { backgroundColor: colors.bg }]}>
        <Chip label={label} onPress={onPress} iconOnly selected={active} marked={active}
          icon={(foreground) => <SlidersHorizontal size={FilterControl.iconSize} color={foreground} weight="bold" />} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  end: { position: 'absolute', right: 0, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center' },
  back: { paddingLeft: Space.xs, height: FilterControl.touchSize, justifyContent: 'center' },
});
