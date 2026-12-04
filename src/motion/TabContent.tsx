import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { withTiming } from 'react-native-reanimated';
import { Motion } from '../theme';
import { glide } from './glide';

interface TabContentProps {
  /** Changing the key swaps the content and plays the entering animation. */
  tabKey: string;
  /** 1 = new tab is to the right (content slides in from the right), -1 = left, 0 = fade only. */
  direction: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Content of the active tab; slides in from the side the user moved towards. */
export function TabContent({ tabKey, direction, style, children }: TabContentProps) {
  const shift = direction * Motion.contentShift;
  const entering = () => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateX: shift }] },
      animations: {
        opacity: withTiming(1, { duration: Motion.fadeMs }),
        transform: [{ translateX: glide(0) }],
      },
    };
  };
  return (
    <Animated.View key={tabKey} entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}
