import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';
import { Text } from './Text';
import Animated from 'react-native-reanimated';
import { glide } from '../../motion';

interface RollingNumberProps {
  value: number;
  /** Height of one line; the number rolls by exactly this much. */
  lineHeight: number;
  style?: StyleProp<TextStyle>;
}

/** A number that rolls up to its new value like an odometer (E3 counter). */
export function RollingNumber({ value, lineHeight, style }: RollingNumberProps) {
  const rollIn = () => {
    'worklet';
    return {
      initialValues: { transform: [{ translateY: lineHeight }] },
      animations: { transform: [{ translateY: glide(0) }] },
    };
  };
  const rollOut = () => {
    'worklet';
    return {
      initialValues: { transform: [{ translateY: 0 }] },
      animations: { transform: [{ translateY: glide(-lineHeight) }] },
    };
  };
  return (
    <View style={[styles.clip, { height: lineHeight }]}>
      <Animated.View key={value} entering={rollIn} exiting={rollOut}>
        <Text style={[style, { lineHeight }]}>{value}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
