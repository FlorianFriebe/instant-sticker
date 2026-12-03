import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowCounterClockwise, Eye, Minus, Plus } from 'phosphor-react-native';
import { haptic, PressableScale } from '../../motion';
import { Colors, Fonts, FontSize, Radii, Space } from '../../theme';
import type { BrushTool, CutoutState } from './useCutout';

interface CutoutCanvasBarProps {
  cutout: CutoutState;
}

const BAR_HEIGHT = 38;
const PEEK = 40;
const ICON = 14;

/**
 * Controls of "Freistellen" that sit on the picture: "Vorher" (hold to see the
 * original) and, while brushing, Behalten / Entfernen / Rückgängig.
 */
export function CutoutCanvasBar({ cutout }: CutoutCanvasBarProps) {
  const tool = (key: BrushTool, label: string, Glyph: typeof Plus) => {
    const on = cutout.brushTool === key;
    return (
      <PressableScale
        key={key}
        onPress={() => {
          if (on) return;
          haptic('select');
          cutout.setBrushTool(key);
        }}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        style={[styles.item, on ? styles.itemOn : null]}
      >
        <Glyph size={ICON} color={Colors.white} weight="bold" />
        <Text style={styles.label}>{label}</Text>
      </PressableScale>
    );
  };

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Pressable
        onPressIn={() => {
          haptic('select');
          cutout.setShowOriginal(true);
        }}
        onPressOut={() => cutout.setShowOriginal(false)}
        accessibilityRole="button"
        accessibilityLabel="Vorher"
        accessibilityHint="Gedrückt halten zeigt das Original"
        style={({ pressed }) => [styles.peek, pressed ? styles.itemOn : null]}
      >
        <Eye size={18} color={Colors.white} weight="bold" />
      </Pressable>
      {cutout.brushing ? (
        <View style={styles.bar}>
          {tool('keep', 'Behalten', Plus)}
          {tool('erase', 'Entfernen', Minus)}
          <PressableScale
            onPress={() => {
              if (cutout.strokes.length === 0) return;
              haptic('tick');
              cutout.undoStroke();
            }}
            disabled={cutout.strokes.length === 0}
            accessibilityRole="button"
            accessibilityLabel="Rückgängig"
            style={[styles.item, { opacity: cutout.strokes.length > 0 ? 1 : 0.4 }]}
          >
            <ArrowCounterClockwise size={ICON} color={Colors.white} weight="bold" />
          </PressableScale>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  peek: {
    position: 'absolute',
    top: Space.md,
    right: Space.md,
    width: PEEK,
    height: PEEK,
    borderRadius: Radii.pill,
    backgroundColor: Colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    position: 'absolute',
    bottom: Space.md,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: Space.xs,
    padding: Space.xs,
    borderRadius: Radii.pill,
    backgroundColor: Colors.overlayDense,
  },
  item: {
    height: BAR_HEIGHT,
    paddingHorizontal: Space.md,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  itemOn: { backgroundColor: Colors.accent },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.body, color: Colors.white },
});
