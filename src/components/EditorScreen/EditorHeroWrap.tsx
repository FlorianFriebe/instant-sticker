/** Wrappers around the editor's canvas, side panel and page that follow `useEditorHeroTransition`. */
import React, { useRef } from 'react';
import { type LayoutChangeEvent, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import type { ViewHandle } from '../../motion/measure';
import { Colors, Space } from '../../theme';
import { STATUS_BAR_INSET } from '../PacksTab/sharedStyles';
import type { EditorHeroTransition } from './useEditorHeroTransition';

interface EditorHeroCanvasProps {
  hero: EditorHeroTransition;
  contentPadding?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Clipped hero container around `EditorCanvas` keeping inner media un-squashed during flight. */
export function EditorHeroCanvas({ hero, contentPadding, children }: EditorHeroCanvasProps) {
  const boxRef = useRef<ViewHandle>(null);

  if (!hero.hasOrigin) {
    return (
      <View testID="editor-hero-canvas" style={[styles.fill, contentPadding]}>
        {children}
      </View>
    );
  }

  return (
    <View
      ref={boxRef}
      testID="editor-hero-canvas"
      style={styles.fill}
      onLayout={(e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        hero.onCanvasLayout(boxRef.current, width, height);
      }}
      collapsable={false}
    >
      <Animated.View style={[styles.clip, hero.clipStyle]}>
        <Animated.View style={[hero.contentStyle, contentPadding]}>{children}</Animated.View>
      </Animated.View>
    </View>
  );
}

interface EditorHeroRootProps {
  hero: EditorHeroTransition;
  backgroundColor: string;
  children: React.ReactNode;
}

/** The editor starts this far below the top edge of the window, under a dark strip behind the status bar. */
const EDITOR_TOP = STATUS_BAR_INSET > 0 ? STATUS_BAR_INSET + Space.xs : 0;

/**
 * Covers the whole window, status bar included, and locks touches on the way out. The ground (dark strip and page
 * colour) is a layer of its own: it fades while the picture flies, so the gallery shows through behind the picture.
 */
export function EditorHeroRoot({ hero, backgroundColor, children }: EditorHeroRootProps) {
  return (
    <Animated.View
      testID="editor-root"
      pointerEvents={hero.leaving ? 'none' : 'auto'}
      style={[styles.fill, hero.rootStyle]}
    >
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor }, hero.groundStyle]}>
        <View style={styles.statusStrip} />
      </Animated.View>
      <View style={styles.below}>{children}</View>
    </Animated.View>
  );
}

interface EditorHeroSideWrapProps {
  hero: EditorHeroTransition;
  collapsed: boolean;
  children: React.ReactNode;
}

/** Side-panel wrapper keeping absolute positioning intact when collapsed on tablet landscape. */
export function EditorHeroSideWrap({ hero, collapsed, children }: EditorHeroSideWrapProps) {
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[collapsed ? styles.sideCollapsedWrap : styles.sideWrap, hero.sideStyle]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  below: { flex: 1, marginTop: EDITOR_TOP },
  statusStrip: { height: EDITOR_TOP, backgroundColor: Colors.bg },
  clip: { position: 'absolute', overflow: 'hidden' },
  sideWrap: { flexDirection: 'row', zIndex: 2 },
  sideCollapsedWrap: { ...StyleSheet.absoluteFill, zIndex: 2 },
});
