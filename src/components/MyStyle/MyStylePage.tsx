import React from 'react';
import { Platform, StatusBar, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { GestureHandlerRootView, ScrollView } from 'react-native-gesture-handler';
import { CaretLeft } from '../../icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { Button, buttonsColumn, contentColumn, GlassButton } from '../ui';
import type { MyStyle } from '../EditorScreen/myStyle/myStyle';
import { MyStyleRows, useStyleDraft } from './MyStyleRows';
import { StylePreview } from './StylePreview';
import { PageModal } from '../ui/PageModal';

/** The modal draws edge-to-edge behind the Android status bar; keep the header below it. */
const STATUS_BAR_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0;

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
  const style = useStyleDraft(initial);
  const { draft, setDraft } = style;

  return (
    <PageModal visible onRequestClose={onClose}>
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
              <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Mein Stil</Text>
            </View>
            {/* The sample stays in view while the settings below scroll. */}
            <StylePreview style={draft} />
            <ScrollView contentContainerStyle={styles.content}>
              <Text style={[styles.intro, { color: colors.textSecondary }]}>
                Eingeschaltetes legt „Anwenden“ auf den Sticker, Ausgeschaltetes bleibt, wie es ist. Zeile antippen
                ändert den Wert, die Vorschau oben zeigt das Ergebnis.
              </Text>
              <MyStyleRows style={style} recentColors={recentColors} onRememberColor={onRememberColor} />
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
    </PageModal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    ...contentColumn,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.lg,
    paddingBottom: Space.md,
  },
  title: { flex: 1, marginLeft: Space.xs, fontFamily: Fonts.bold, fontSize: FontSize.headline },
  content: { ...contentColumn, paddingHorizontal: Space.lg, paddingBottom: Space.xl, gap: Space.lg },
  intro: { fontFamily: Fonts.regular, fontSize: FontSize.sm, lineHeight: FontSize.sm * 1.45 },
  footer: { ...buttonsColumn, flexDirection: 'row', gap: Space.sm, paddingHorizontal: Space.lg, paddingVertical: Space.md },
  flex: { flex: 1 },
});
