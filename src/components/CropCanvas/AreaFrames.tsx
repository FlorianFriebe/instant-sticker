/** Dashed frames around the other moving areas of a recording (#462): a tap on one puts the crop there. */
import { StyleSheet, View } from 'react-native';
import type { NormalizedCrop } from '../../types';
import { Colors, Radii } from '../../theme';
import type { Box } from './cropMath';

export function AreaFrames({ areas, imgBox }: { areas: NormalizedCrop[]; imgBox: Box }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {areas.map((area) => (
        <View key={`${area.x}_${area.y}`} testID="gif-area" style={[styles.frame, {
          left: imgBox.left + area.x * imgBox.width,
          top: imgBox.top + area.y * imgBox.height,
          width: area.width * imgBox.width,
          height: area.height * imgBox.height,
        }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'absolute', borderWidth: 2, borderStyle: 'dashed', borderColor: Colors.white, borderRadius: Radii.control,
  },
});
