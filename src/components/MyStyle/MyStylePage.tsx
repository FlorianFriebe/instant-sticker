import React, { useState } from 'react';
import { Modal, Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView, ScrollView } from 'react-native-gesture-handler';
import { CaretLeft } from '../../icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { Button, GlassButton, ScrubRuler } from '../ui';
import { ColorPanel } from '../EditorScreen/color/ColorPanel';
import { BORDER_RULER, CORNER_RULER, PALETTE, TEXT_OUTLINE_RULER } from '../EditorScreen/editorOptions';
import { formatNumber } from '../EditorScreen/crop/editorFormat';
import { describePart, STYLE_GROUPS, STYLE_PART_LABELS, type MyStyle, type StylePart } from '../EditorScreen/myStyle/myStyle';
import { MyStyleRow } from './MyStyleRow';
import { StylePreview } from './StylePreview';

/** The modal draws edge-to-edge behind the Android status bar; keep the header below it. */
const STATUS_BAR_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0;
/** Rows whose value can change here; the others take the sticker's value ("Vom Sticker übernehmen"). */
const EDITABLE: StylePart[] = ['corner', 'border', 'borderColor', 'textColor', 'textOutline'];

interface MyStylePageProps {
  visible: boolean;
  /** Saved style, or the sticker's values when nothing is saved yet. */
  initial: MyStyle;
  /** The sticker's current values; left out in the settings, where no sticker is open. */
  fromSticker?: () => MyStyle;
  /** Settings only: forget the saved style ("Löschen"). */
  onDelete?: () => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
  onSave: (style: MyStyle) => void;
  onClose: () => void;
}

/** "Stil anpassen": every setting a style can carry, with its value and a switch. */
export const MyStylePage: React.FC<MyStylePageProps> = ({ visible, initial, ...rest }) =>
  visible ? <PageBody initial={initial} {...rest} /> : null;

function PageBody({
  initial,
  fromSticker,
  onDelete,
  recentColors,
  onRememberColor,
  onSave,
  onClose,
}: Omit<MyStylePageProps, 'visible'>) {
  const { colors } = useTheme();
  const [draft, setDraft] = useState<MyStyle>(initial);
  const [open, setOpen] = useState<StylePart | null>(null);
  const patch = (p: Partial<MyStyle>) => setDraft((d) => ({ ...d, ...p }));
  const patchText = (p: Partial<MyStyle['textStyle']>) =>
    setDraft((d) => ({ ...d, textStyle: { ...d.textStyle, ...p } }));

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

  const editor = (part: StylePart): React.ReactNode => {
    switch (part) {
      case 'corner':
        return (
          <ScrubRuler
            value={Math.round(draft.cornerRadiusRatio * 1000) / 10}
            min={CORNER_RULER.min}
            max={CORNER_RULER.max}
            step={CORNER_RULER.step}
            stops={CORNER_RULER.stops}
            resetValue={CORNER_RULER.reset}
            onChange={(v) => patch({ cornerRadiusRatio: v / 100 })}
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
            onChange={(v) => patch({ borderWidthPx: v })}
            format={(v) => (v === 0 ? 'Aus' : `${v} px`)}
            caption="Kontur"
            accessibilityLabel="Dicke der Kontur"
          />
        );
      case 'textOutline':
        return (
          <ScrubRuler
            value={draft.textStyle.outlinePx}
            min={TEXT_OUTLINE_RULER.min}
            max={TEXT_OUTLINE_RULER.max}
            step={TEXT_OUTLINE_RULER.step}
            stops={TEXT_OUTLINE_RULER.stops}
            resetValue={TEXT_OUTLINE_RULER.reset}
            onChange={(v) => patchText({ outlinePx: v })}
            format={(v) => `${v} px`}
            caption="Textkontur"
            accessibilityLabel="Dicke der Textkontur"
          />
        );
      case 'borderColor':
        return color('style-border', draft.borderColor, (hex) => patch({ borderColor: hex }));
      case 'textColor':
        return color('style-text', draft.textStyle.color, (hex) => patchText({ color: hex }));
      default:
        return null;
    }
  };

  return (
    <Modal visible animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      {/* Without this root the rulers (gesture handler) get no touches inside the modal. */}
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <SafeAreaView edges={['bottom']} style={[styles.root, { backgroundColor: colors.bg }]}>
            <View style={styles.header}>
              <GlassButton
                icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
                onPress={onClose}
                accessibilityLabel="Zurück"
                size={44}
              />
              <Text style={[styles.title, { color: colors.textPrimary }]}>Mein Stil</Text>
            </View>
            {/* The sample stays in view while the settings below scroll. */}
            <StylePreview style={draft} />
            <ScrollView contentContainerStyle={styles.content}>
              <Text style={[styles.intro, { color: colors.textSecondary }]}>
                Eingeschaltetes legt „Anwenden“ auf den Sticker, Ausgeschaltetes bleibt, wie es ist. Zeile antippen
                ändert den Wert.
              </Text>
              {STYLE_GROUPS.map((g) => (
                <View key={g.title}>
                  <Text style={[styles.group, { color: colors.textSecondary }]}>{g.title}</Text>
                  {g.parts.map((part) => (
                    <MyStyleRow
                      key={part}
                      label={STYLE_PART_LABELS[part]}
                      value={describePart(part, draft)}
                      on={draft.parts[part]}
                      onToggle={(on) => patch({ parts: { ...draft.parts, [part]: on } })}
                      expandable={EDITABLE.includes(part)}
                      expanded={open === part}
                      onPress={() => setOpen((cur) => (cur === part ? null : part))}
                    >
                      {editor(part)}
                    </MyStyleRow>
                  ))}
                </View>
              ))}
            </ScrollView>
            <View style={styles.footer}>
              {fromSticker ? (
                <Button
                  label="Vom Sticker übernehmen"
                  variant="secondary"
                  onPress={() => setDraft({ ...fromSticker(), parts: draft.parts })}
                  style={styles.flex}
                />
              ) : onDelete ? (
                <Button label="Löschen" variant="secondary" onPress={onDelete} style={styles.flex} />
              ) : null}
              <Button label="Speichern" onPress={() => onSave(draft)} style={styles.flex} />
            </View>
          </SafeAreaView>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.lg,
    paddingBottom: Space.md,
  },
  title: { flex: 1, marginLeft: Space.xs, fontFamily: Fonts.bold, fontSize: FontSize.headline },
  content: { paddingHorizontal: Space.lg, paddingBottom: Space.xl, gap: Space.lg },
  intro: { fontFamily: Fonts.regular, fontSize: FontSize.sm, lineHeight: FontSize.sm * 1.45 },
  group: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, letterSpacing: 0.5 },
  footer: { flexDirection: 'row', gap: Space.sm, paddingHorizontal: Space.lg, paddingVertical: Space.md },
  flex: { flex: 1 },
});
