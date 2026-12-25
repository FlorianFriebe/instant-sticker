/** Size of the save flow's window, unmoved by the keyboard, and the layout that follows from it. */
import { useState } from 'react';
import { Keyboard, type LayoutChangeEvent, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAX_FONT_SCALE } from '../../theme';
import { saveFlowLayout } from './saveFlowLayout';

export function useFlowArea() {
  const { fontScale: systemScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [area, setArea] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    // While typing, the card stays where it is and the keyboard covers its lower part.
    setArea((now) => (now.width === width && height < now.height && Keyboard.isVisible() ? now : { width, height }));
  };
  const fontScale = Math.min(systemScale, MAX_FONT_SCALE);
  const layout =
    area.width > 0 ? saveFlowLayout({ ...area, insetTop: insets.top, insetBottom: insets.bottom, fontScale }) : null;
  return { layout, fontScale, onLayout };
}
