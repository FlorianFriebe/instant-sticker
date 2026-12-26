/** A picture that changes without a flash: the old one stays until the new one is loaded, then they cross over. */
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, type ImageStyle, type StyleProp } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Motion } from '../../theme';

interface SwapImageProps {
  uri: string;
  style: StyleProp<ImageStyle>;
  testID?: string;
  /** The picture `uri` is on the screen now. */
  onShown?: (uri: string) => void;
  /** The crossfade is over: nothing of the old picture is left. */
  onSettled?: (uri: string) => void;
}

export function SwapImage({ uri, style, testID, onShown, onSettled }: SwapImageProps) {
  /** Fully visible picture; differs from `uri` while the next one loads or fades in. */
  const [base, setBase] = useState(uri);
  const [loaded, setLoaded] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const fade = useSharedValue(1);
  const swapping = base !== uri;
  const ready = loaded === uri;

  useEffect(() => {
    if (!swapping || !ready) return;
    fade.set(0);
    fade.set(reduceMotion ? 1 : withTiming(1, { duration: Motion.swapMs, easing: Easing.linear }));
    const timer = setTimeout(() => setBase(uri), reduceMotion ? 0 : Motion.swapMs);
    return () => clearTimeout(timer);
  }, [swapping, ready, uri, reduceMotion, fade]);

  const settled = useRef(onSettled);
  useEffect(() => { settled.current = onSettled; }, [onSettled]);
  useEffect(() => {
    if (ready && !swapping) settled.current?.(uri);
  }, [ready, swapping, uri]);

  // Both pictures are fully there in the middle, so what stays in the cut-out never gets see-through.
  const next = useAnimatedStyle(() => ({ opacity: Math.min(1, fade.get() * 2) }));
  const old = useAnimatedStyle(() => ({ opacity: Math.min(1, 2 - fade.get() * 2) }));

  const shown = (which: string) => {
    if (which !== uri) return;
    setLoaded(which);
    onShown?.(which);
  };

  return (
    <>
      {swapping ? (
        <Animated.View key={base} style={[StyleSheet.absoluteFill, ready ? old : null]}>
          <Image source={{ uri: base }} style={style} resizeMode="stretch" fadeDuration={0} />
        </Animated.View>
      ) : null}
      <Animated.View key={uri} style={[StyleSheet.absoluteFill, swapping ? (ready ? next : styles.waiting) : null]}>
        <Image
          source={{ uri }}
          testID={testID}
          style={style}
          resizeMode="stretch"
          fadeDuration={0}
          onLoad={() => shown(uri)}
          onError={() => shown(uri)}
        />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({ waiting: { opacity: 0 } });
