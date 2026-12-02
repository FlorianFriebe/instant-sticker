import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Plus, Sparkle } from 'phosphor-react-native';
import { haptic, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { AspectLock, NormalizedCrop } from '../../types';
import { CUSTOM_ASPECT_MAX, FORMAT_PRESETS } from './editorOptions';

interface FormatTilesProps {
  aspectLock: AspectLock;
  crop: NormalizedCrop;
  customAspect: { w: number; h: number };
  onChangeCustomAspect: (next: { w: number; h: number }) => void;
  onSelectAspect: (next: AspectLock) => void;
  onAutoCrop: () => void;
  onFull: () => void;
}

const TILE = 50;
const AUTO_TILE = 56;
const STEPPER = 48;
const STEP_BUTTON = 30;

export const isFullCrop = (c: NormalizedCrop) => c.x < 0.002 && c.y < 0.002 && c.width > 0.996 && c.height > 0.996;
export const isCustomAspect = (lock: AspectLock) => lock !== 'free' && !FORMAT_PRESETS.some((p) => p.value === lock);

/**
 * Format tiles of "Zuschnitt": Auto (smart crop), Voll, Frei, 1:1, 4:5 and an
 * own format with width and height steppers that apply right away.
 */
export function FormatTiles({
  aspectLock,
  crop,
  customAspect,
  onChangeCustomAspect,
  onSelectAspect,
  onAutoCrop,
  onFull,
}: FormatTilesProps) {
  const { colors } = useTheme();
  const custom = isCustomAspect(aspectLock);
  const full = aspectLock === 'free' && isFullCrop(crop);
  const [editing, setEditing] = useState(false);

  const applyCustom = (next: { w: number; h: number }) => {
    onChangeCustomAspect(next);
    onSelectAspect(`${next.w}:${next.h}`);
  };
  const step = (side: 'w' | 'h', delta: number) => {
    const v = Math.min(CUSTOM_ASPECT_MAX, Math.max(1, customAspect[side] + delta));
    if (v === customAspect[side]) return;
    haptic('tick');
    applyCustom({ ...customAspect, [side]: v });
  };

  const tile = (key: string, label: string, on: boolean, onPress: () => void, glyph: React.ReactNode, dashed = false) => (
    <PressableScale
      key={key}
      onPress={() => {
        haptic('select');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Format ${label}`}
      accessibilityState={{ selected: on }}
      style={[
        styles.tile,
        { backgroundColor: on ? colors.inverse : colors.segment },
        dashed && !on ? [styles.dashed, { borderColor: colors.handle, backgroundColor: 'transparent' }] : null,
      ]}
    >
      {glyph}
      <Text style={[styles.tileLabel, { color: on ? colors.inverseText : colors.textPrimary }]}>{label}</Text>
    </PressableScale>
  );

  const frame = (w: number, h: number, on: boolean, dashed = false) => (
    <View
      style={[
        styles.frame,
        { width: w, height: h, borderColor: on ? colors.inverseText : colors.textPrimary },
        dashed ? styles.frameDashed : null,
      ]}
    />
  );

  const stepButton = (side: 'w' | 'h', label: string, delta: number) => (
    <PressableScale
      onPress={() => step(side, delta)}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${delta < 0 ? 'kleiner' : 'größer'}`}
      hitSlop={Space.xs}
      style={[styles.stepButton, { backgroundColor: colors.segmentOn }]}
    >
      <Text style={[styles.stepSign, { color: colors.textPrimary }]}>{delta < 0 ? '−' : '+'}</Text>
    </PressableScale>
  );

  const stepper = (side: 'w' | 'h', label: string) => (
    <View style={[styles.stepper, { backgroundColor: colors.segment }]}>
      {stepButton(side, label, -1)}
      <View style={styles.stepValue}>
        <Text style={[styles.stepLabel, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.stepNumber, { color: colors.textPrimary }]}>{customAspect[side]}</Text>
      </View>
      {stepButton(side, label, 1)}
    </View>
  );

  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        <PressableScale
          onPress={() => {
            haptic('select');
            setEditing(false);
            onAutoCrop();
          }}
          accessibilityRole="button"
          accessibilityLabel="Automatisch zuschneiden"
          style={[styles.auto, { backgroundColor: colors.accent }]}
        >
          <Sparkle size={16} color={colors.accentOn} weight="fill" />
          <Text style={[styles.autoLabel, { color: colors.accentOn }]}>Auto</Text>
        </PressableScale>
        {tile('full', 'Voll', full, () => {
          setEditing(false);
          onFull();
        }, frame(22, 22, full))}
        {FORMAT_PRESETS.map((p) => {
          const on = aspectLock === p.value && !(p.value === 'free' && full);
          return tile(p.value, p.label, on, () => {
            setEditing(false);
            onSelectAspect(p.value);
          }, frame(p.iconW, p.iconH, on, p.value === 'free'));
        })}
        {tile('custom', custom ? aspectLock : 'Eigenes', custom, () => {
          if (custom) setEditing((e) => !e);
          else {
            setEditing(true);
            applyCustom(customAspect);
          }
        }, <Plus size={16} color={custom ? colors.inverseText : colors.textPrimary} weight="bold" />, true)}
      </View>
      {custom && editing ? (
        <View style={[styles.row, styles.center]}>
          {stepper('w', 'Breite')}
          <Text style={[styles.colon, { color: colors.textSecondary }]}>:</Text>
          {stepper('h', 'Höhe')}
          <PressableScale
            onPress={() => {
              haptic('success');
              setEditing(false);
            }}
            accessibilityRole="button"
            style={[styles.keep, { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.keepLabel, { color: colors.accentOn }]}>Merken</Text>
          </PressableScale>
        </View>
      ) : (
        <Text style={[styles.hint, { color: colors.textSecondary }]}>Im Bild die Ecken ziehen · zwei Finger zoomen</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Space.md },
  row: { flexDirection: 'row', gap: Space.xs },
  center: { alignItems: 'center', gap: Space.sm },
  auto: {
    flex: 1.3,
    height: AUTO_TILE,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  autoLabel: { fontFamily: Fonts.bold, fontSize: FontSize.tiny },
  tile: {
    flex: 1,
    height: TILE,
    alignSelf: 'center',
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  dashed: { borderWidth: 1.5, borderStyle: 'dashed' },
  tileLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.tiny },
  frame: { borderWidth: 2, borderRadius: 3 },
  frameDashed: { borderStyle: 'dashed' },
  stepper: {
    flex: 1,
    height: STEPPER,
    borderRadius: Radii.lg,
    paddingHorizontal: Space.xs,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepButton: {
    width: STEP_BUTTON,
    height: STEP_BUTTON,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepSign: { fontFamily: Fonts.bold, fontSize: FontSize.xl },
  stepValue: { flex: 1, alignItems: 'center' },
  stepLabel: { fontFamily: Fonts.medium, fontSize: FontSize.tiny },
  stepNumber: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  colon: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  keep: { height: STEPPER, paddingHorizontal: Space.lg, borderRadius: Radii.lg, justifyContent: 'center' },
  keepLabel: { fontFamily: Fonts.bold, fontSize: FontSize.body },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
});
