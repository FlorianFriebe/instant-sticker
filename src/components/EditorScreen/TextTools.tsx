import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Plus } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { MemeTextItem, MemeTextStyle, OutlineWidth } from '../../types';
import { SegmentedTabs } from '../ui';
import { ColorRow } from './ColorRow';
import { FONT_OPTIONS, MAX_MEME_TEXTS, OUTLINE_WIDTH_OPTIONS } from './editorOptions';
import { MemeTextRow } from './MemeTextRow';
import { TextStyleToggles } from './TextStyleToggles';
import { ToolSection } from './ToolSection';

interface TextToolsProps {
  texts: MemeTextItem[];
  selectedId: string | null;
  canAdd: boolean;
  onAdd: () => void;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
  /** Look of the selected text, or of the next new text when none is selected. */
  textStyle: MemeTextStyle;
  onChangeTextStyle: (patch: Partial<MemeTextStyle>) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

const ADD_HEIGHT = 46;

/** List of texts with "+ Text hinzufügen", then font, style toggles, colour and outline of the selected text. */
export const TextTools: React.FC<TextToolsProps> = ({
  texts,
  selectedId,
  canAdd,
  onAdd,
  onSelect,
  onEdit,
  onRemove,
  textStyle,
  onChangeTextStyle,
  recentColors,
  onRememberColor,
}) => {
  const { colors } = useTheme();
  const selectedIndex = texts.findIndex((t) => t.id === selectedId);
  const styleLabel =
    selectedIndex >= 0 ? `Stil für Text ${selectedIndex + 1}` : 'Stil für neuen Text';

  return (
    <View style={styles.stack}>
      <View style={styles.list}>
        {texts.map((item, i) => (
          <MemeTextRow
            key={item.id}
            item={item}
            index={i}
            selected={item.id === selectedId}
            onSelect={() => onSelect(item.id)}
            onEdit={() => onEdit(item.id)}
            onRemove={() => onRemove(item.id)}
          />
        ))}
        {canAdd ? (
          <Pressable
            onPress={onAdd}
            accessibilityRole="button"
            style={[styles.add, { borderColor: colors.line }]}
          >
            <Plus size={18} color={colors.accent} weight="bold" />
            <Text style={[styles.addText, { color: colors.textPrimary }]}>Text hinzufügen</Text>
          </Pressable>
        ) : (
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            Höchstens {MAX_MEME_TEXTS} Texte pro Sticker.
          </Text>
        )}
        {texts.length > 0 ? (
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            Im Bild ziehen zum Verschieben, doppelt tippen zum Schreiben. Seiten und Ecke ziehen ändert die Box.
          </Text>
        ) : null}
      </View>
      <Text style={[styles.styleLabel, { color: colors.textSecondary }]}>{styleLabel}</Text>
      <ToolSection label="Schrift">
        <SegmentedTabs
          height={36}
          options={FONT_OPTIONS}
          value={textStyle.font}
          onChange={(font) => onChangeTextStyle({ font })}
        />
        <TextStyleToggles
          style={textStyle}
          onToggle={(key) => onChangeTextStyle({ [key]: !textStyle[key] })}
        />
      </ToolSection>
      <ToolSection label="Farbe">
        <ColorRow
          id="text-color"
          value={textStyle.color}
          onSelect={(hex) => {
            if (hex) onChangeTextStyle({ color: hex });
          }}
          recent={recentColors}
          onRemember={onRememberColor}
        />
      </ToolSection>
      <ToolSection label="Kontur">
        <ColorRow
          id="outline-color"
          value={textStyle.outlineWidth === 'none' ? null : textStyle.outlineColor}
          allowNone
          onSelect={(hex) =>
            onChangeTextStyle(
              hex === null
                ? { outlineWidth: 'none' }
                : {
                    outlineColor: hex,
                    outlineWidth: textStyle.outlineWidth === 'none' ? 'thick' : textStyle.outlineWidth,
                  }
            )
          }
          recent={recentColors}
          onRemember={onRememberColor}
        />
        {textStyle.outlineWidth !== 'none' ? (
          <SegmentedTabs<OutlineWidth>
            height={36}
            options={OUTLINE_WIDTH_OPTIONS}
            value={textStyle.outlineWidth}
            onChange={(outlineWidth) => onChangeTextStyle({ outlineWidth })}
          />
        ) : null}
      </ToolSection>
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
  list: { gap: Space.sm },
  add: {
    height: ADD_HEIGHT,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  addText: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  styleLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, marginBottom: -Space.sm },
});
