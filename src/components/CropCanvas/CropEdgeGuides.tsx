/** Draws the nearby image-edge guides during a free-crop drag. */
import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { useTheme } from '../../ThemeContext';
import { Colors, Space } from '../../theme';
import type { CropGuides } from './cropMagnetMath';
import type { Box } from './cropMath';

export function CropEdgeGuides({ guides, box }: { guides: CropGuides; box: Box }) {
  const { colors } = useTheme();
  const { x, y } = guides;
  if (!x && !y) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        {x ? <Line x1={box.left + x.position * box.width} x2={box.left + x.position * box.width}
          y1={box.top} y2={box.top + box.height} stroke={x.snapped ? colors.selection : Colors.white}
          strokeWidth={1} strokeDasharray={[Space.xs, Space.xs]} /> : null}
        {y ? <Line x1={box.left} x2={box.left + box.width}
          y1={box.top + y.position * box.height} y2={box.top + y.position * box.height}
          stroke={y.snapped ? colors.selection : Colors.white} strokeWidth={1}
          strokeDasharray={[Space.xs, Space.xs]} /> : null}
      </Svg>
    </View>
  );
}
