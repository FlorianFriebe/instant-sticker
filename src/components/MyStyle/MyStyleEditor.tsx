/** The control under an opened "Mein Stil" row: one per style part, built from the editor's own pieces. */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { LookSettings, MemeTextStyle } from '../../types';
import { Chip, ScrubRuler, SegmentedTabs } from '../ui';
import { ColorPanel } from '../EditorScreen/color/ColorPanel';
import { formatNumber } from '../EditorScreen/crop/editorFormat';
import {
  BORDER_RULER,
  CORNER_RULER,
  FONT_OPTIONS,
  PALETTE,
  TEXT_ANIMS,
  TEXT_OUTLINE_RULER,
} from '../EditorScreen/editorOptions';
import { LookTools, type LookTab } from '../EditorScreen/look/LookTools';
import { STYLE_FORMATS, type MyStyle, type StylePart } from '../EditorScreen/myStyle/myStyle';
import { TextStyleToggles } from '../EditorScreen/text/TextStyleToggles';

interface MyStyleEditorProps {
  part: StylePart;
  draft: MyStyle;
  onPatch: (p: Partial<MyStyle>) => void;
  onPatchText: (p: Partial<MemeTextStyle>) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

export const MyStyleEditor: React.FC<MyStyleEditorProps> = ({
  part,
  draft,
  onPatch,
  onPatchText,
  recentColors,
  onRememberColor,
}) => {
  const { colors } = useTheme();
  const [lookTab, setLookTab] = useState<LookTab>('filter');
  const text = draft.textStyle;

  const color = (id: string, value: string, onSelect: (hex: string) => void) => (
    <ColorPanel
      id={id}
      value={value}
      onSelect={(hex) => {
        if (hex) onSelect(hex);
      }}
      swatches={PALETTE}
      size={28}
      recent={recentColors}
      onRemember={onRememberColor}
    />
  );

  switch (part) {
    case 'format':
      return (
        <View style={styles.chips}>
          {STYLE_FORMATS.map((f) => (
            <Chip
              key={f.value}
              label={f.label}
              selected={draft.aspectLock === f.value}
              onPress={() => onPatch({ aspectLock: f.value })}
            />
          ))}
        </View>
      );
    case 'corner':
      return (
        <ScrubRuler
          value={Math.round(draft.cornerRadiusRatio * 1000) / 10}
          min={CORNER_RULER.min}
          max={CORNER_RULER.max}
          step={CORNER_RULER.step}
          stops={CORNER_RULER.stops}
          resetValue={CORNER_RULER.reset}
          onChange={(v) => onPatch({ cornerRadiusRatio: v / 100 })}
          format={(v) => `${formatNumber(v)} %`}
          caption="Rundung"
          accessibilityLabel="Rundung der Ecken"
        />
      );
    case 'border':
      return (
        <ScrubRuler
          value={draft.borderWidthPx}
          min={BORDER_RULER.min}
          max={BORDER_RULER.max}
          step={BORDER_RULER.step}
          stops={BORDER_RULER.stops}
          onChange={(v) => onPatch({ borderWidthPx: v })}
          format={(v) => (v === 0 ? 'Aus' : `${v} px`)}
          caption="Kontur"
          accessibilityLabel="Dicke der Kontur"
        />
      );
    case 'borderColor':
      return color('style-border', draft.borderColor, (hex) => onPatch({ borderColor: hex }));
    case 'font':
      return (
        <View style={styles.stack}>
          <SegmentedTabs
            height={36}
            inactiveTone="primary"
            options={FONT_OPTIONS}
            value={text.font}
            onChange={(font) => onPatchText({ font })}
          />
          <TextStyleToggles style={text} onToggle={(key) => onPatchText({ [key]: !text[key] })} />
        </View>
      );
    case 'textColor':
      return color('style-text', text.color, (hex) => onPatchText({ color: hex }));
    case 'textOutline':
      return (
        <View style={styles.stack}>
          <ScrubRuler
            value={text.outlinePx}
            min={TEXT_OUTLINE_RULER.min}
            max={TEXT_OUTLINE_RULER.max}
            step={TEXT_OUTLINE_RULER.step}
            stops={TEXT_OUTLINE_RULER.stops}
            resetValue={TEXT_OUTLINE_RULER.reset}
            onChange={(v) => onPatchText({ outlinePx: v })}
            format={(v) => (v <= 0 ? 'Aus' : `${v} px`)}
            caption="Textkontur"
            accessibilityLabel="Dicke der Textkontur"
          />
          {color('style-outline', text.outlineColor, (hex) => onPatchText({ outlineColor: hex }))}
        </View>
      );
    case 'effect':
      return (
        <View style={styles.effectRow}>
          {TEXT_ANIMS.map((a) => {
            const on = (text.anim ?? 'none') === a.value;
            return (
              <PressableScale
                key={a.value}
                onPress={() => onPatchText({ anim: a.value })}
                accessibilityRole="button"
                accessibilityLabel={`Effekt ${a.label}`}
                accessibilityState={{ selected: on }}
                style={[styles.effectTile, { backgroundColor: on ? colors.inverse : colors.segment }]}
              >
                <Text
                  numberOfLines={2}
                  style={[styles.effectLabel, { color: on ? colors.inverseText : colors.textPrimary }]}
                >
                  {a.label}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      );
    case 'look':
      return (
        <LookTools
          look={draft.look}
          onChange={(p: Partial<LookSettings>) => onPatch({ look: { ...draft.look, ...p } })}
          tab={lookTab}
          onSelectTab={setLookTab}
          thumbUri={null}
        />
      );
  }
};

const styles = StyleSheet.create({
  stack: { gap: Space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  effectRow: { flexDirection: 'row', gap: Space.xs },
  effectTile: {
    flex: 1,
    minHeight: 52,
    paddingHorizontal: Space.xs,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  effectLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.xs, textAlign: 'center' },
});
