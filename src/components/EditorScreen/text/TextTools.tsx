import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { ArrowsOut, CaretLeft, Drop, Sparkle, TextAa } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import type { MemeTextBox, MemeTextItem, MemeTextStyle, TextShape } from '../../../types';
import { ScrubRuler, SegmentedTabs } from '../../ui';
import { ColorPanel } from '../color/ColorPanel';
import { FONT_OPTIONS, PALETTE, TEXT_ANIMS, TEXT_OUTLINE_RULER, TEXT_SHAPES } from '../editorOptions';
import { TextColorTools } from './TextColorTools';
import { TextChips } from './TextChips';
import { TextSizeTools } from './TextSizeTools';
import { TextStyleToggles } from './TextStyleToggles';
import { RingIcon } from '../ToolIcons';

export type TextTab = 'font' | 'color' | 'outline' | 'effect' | 'size';

interface TextToolsProps {
  texts: MemeTextItem[];
  selectedId: string | null;
  canAdd: boolean;
  onAdd: () => void;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
  tab: TextTab;
  onSelectTab: (tab: TextTab) => void;
  /** Look of the selected text, or of the next new text when none is selected. */
  textStyle: MemeTextStyle;
  onChangeTextStyle: (patch: Partial<MemeTextStyle>) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
  /** Photo: a moving text turns the sticker into an animated one (hint under "Effekt"). */
  stillSource: boolean;
  /** Width / height of the cropped sticker ("Größe" shows px on the 512 px sticker). */
  aspect: number;
  onChangeBox: (id: string, box: MemeTextBox) => void;
  onToggleLock: (id: string) => void;
}

const ICON = 15;
/** Outline colour: dots next to the back chip (text colour: TextColorTools). */
const OUTLINE_SWATCHES = PALETTE.slice(0, 6);
const COLOR_DOT = 24;

/**
 * "Text": chips for the texts, then Schrift / Farbe / Kontur as sub-tabs for
 * the selected text. Kontur is a px ruler whose "Farbe" button swaps in the
 * colour dots of the outline.
 */
export const TextTools: React.FC<TextToolsProps> = ({
  texts,
  selectedId,
  canAdd,
  onAdd,
  onSelect,
  onEdit,
  onRemove,
  tab,
  onSelectTab,
  textStyle,
  onChangeTextStyle,
  recentColors,
  onRememberColor,
  stillSource,
  aspect,
  onChangeBox,
  onToggleLock,
}) => {
  const { colors } = useTheme();
  const [outlineColorOpen, setOutlineColorOpen] = useState(false);
  const px = textStyle.outlinePx;

  const icon = (Glyph: typeof TextAa) =>
    function TabIcon(on: boolean) {
      return <Glyph size={ICON} color={on ? colors.accent : colors.textSecondary} weight="bold" />;
    };

  return (
    <View style={styles.stack}>
      <TextChips
        texts={texts}
        selectedId={selectedId}
        canAdd={canAdd}
        onAdd={onAdd}
        onSelect={onSelect}
        onEdit={onEdit}
        onRemove={onRemove}
      />
      <SegmentedTabs<TextTab>
        height={36}
        options={[
          { value: 'font', label: 'Schrift', icon: icon(TextAa) },
          { value: 'color', label: 'Farbe', icon: icon(Drop) },
          {
            value: 'outline',
            label: 'Kontur',
            icon: (on: boolean) => <RingIcon size={ICON} color={on ? colors.accent : colors.textSecondary} />,
          },
          { value: 'effect', label: 'Effekt', icon: icon(Sparkle) },
          { value: 'size', label: 'Größe', icon: icon(ArrowsOut) },
        ]}
        value={tab}
        onChange={(t) => {
          setOutlineColorOpen(false);
          onSelectTab(t);
        }}
      />

      {tab === 'font' ? (
        <>
          <SegmentedTabs
            height={36}
            inactiveTone="primary"
            options={FONT_OPTIONS}
            value={textStyle.font}
            onChange={(font) => onChangeTextStyle({ font })}
          />
          <TextStyleToggles
            style={textStyle}
            onToggle={(key) => onChangeTextStyle({ [key]: !textStyle[key] })}
          />
          <SegmentedTabs<TextShape>
            height={36}
            inactiveTone="primary"
            options={TEXT_SHAPES.map((s) => ({ value: s.value, label: s.label }))}
            value={textStyle.shape ?? 'none'}
            onChange={(shape) => {
              const look = TEXT_SHAPES.find((s) => s.value === shape)?.look ?? {};
              onChangeTextStyle({ ...look, shape });
            }}
          />
        </>
      ) : null}

      {tab === 'color' ? (
        <TextColorTools
          textStyle={textStyle}
          onChangeTextStyle={onChangeTextStyle}
          recentColors={recentColors}
          onRememberColor={onRememberColor}
        />
      ) : null}

      {tab === 'outline' && !outlineColorOpen ? (
        <ScrubRuler
          value={px}
          min={TEXT_OUTLINE_RULER.min}
          max={TEXT_OUTLINE_RULER.max}
          step={TEXT_OUTLINE_RULER.step}
          stops={TEXT_OUTLINE_RULER.stops}
          resetValue={TEXT_OUTLINE_RULER.reset}
          onChange={(outlinePx) => onChangeTextStyle({ outlinePx })}
          format={(v) => (v <= 0 ? 'Aus' : `${v} px`)}
          caption="Kontur"
          accessibilityLabel="Dicke der Textkontur"
          accessory={
            <PressableScale
              onPress={() => {
                setOutlineColorOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Farbe der Kontur"
              style={[styles.colorButton, { backgroundColor: colors.segment }]}
            >
              <View
                style={[styles.colorDot, { backgroundColor: textStyle.outlineColor, borderColor: colors.segmentOn }]}
              />
              <Text style={[styles.colorLabel, { color: colors.textPrimary }]}>Farbe</Text>
            </PressableScale>
          }
        />
      ) : null}

      {tab === 'size' ? (
        <TextSizeTools
          item={texts.find((t) => t.id === selectedId) ?? null}
          aspect={aspect}
          onChangeBox={onChangeBox}
          onToggleLock={onToggleLock}
        />
      ) : null}

      {tab === 'effect' ? (
        <View style={styles.effects}>
          <View style={styles.effectRow}>
            {TEXT_ANIMS.map((a) => {
              const on = (textStyle.anim ?? 'none') === a.value;
              return (
                <PressableScale
                  key={a.value}
                  onPress={() => onChangeTextStyle({ anim: a.value })}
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
          {stillSource ? (
            <Text style={[styles.hint, { color: colors.textSecondary }]}>
              Mit Effekt wird der Sticker animiert und kommt in ein Pack für animierte Sticker.
            </Text>
          ) : null}
        </View>
      ) : null}

      {tab === 'outline' && outlineColorOpen ? (
        <ColorPanel
          id="outline-color"
          value={textStyle.outlineColor}
          onSelect={(hex) => {
            if (!hex) return;
            // Picking a colour for a text without outline gives it the default one.
            onChangeTextStyle(px > 0 ? { outlineColor: hex } : { outlineColor: hex, outlinePx: TEXT_OUTLINE_RULER.reset });
          }}
          swatches={OUTLINE_SWATCHES}
          size={26}
          recent={recentColors}
          onRemember={onRememberColor}
          leading={
            <PressableScale
              onPress={() => {
                setOutlineColorOpen(false);
              }}
              accessibilityRole="button"
              accessibilityLabel="Zurück zur Dicke"
              style={[styles.back, { backgroundColor: colors.segment }]}
            >
              <CaretLeft size={14} color={colors.textPrimary} weight="bold" />
              <Text style={[styles.colorLabel, { color: colors.textPrimary }]}>{px <= 0 ? 'Aus' : `${px} px`}</Text>
            </PressableScale>
          }
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
  effects: { gap: Space.md },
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
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
  colorButton: {
    height: 32,
    paddingLeft: Space.xs,
    paddingRight: Space.md,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  colorDot: { width: COLOR_DOT, height: COLOR_DOT, borderRadius: Radii.pill, borderWidth: 2 },
  colorLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  back: {
    height: 32,
    paddingLeft: Space.sm,
    paddingRight: Space.md,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
});
