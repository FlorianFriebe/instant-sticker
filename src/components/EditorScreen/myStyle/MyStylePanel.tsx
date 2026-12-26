/**
 * Tablet (M1): "Mein Stil" inside the settings card in place of the tools, with a back arrow and
 * "Speichern". The picture stays free and shows the draft live; "Auf diesen Sticker anwenden" keeps it.
 */
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { CaretLeft } from '../../../icons';
import { PressableScale } from '../../../motion';
import { BackLevels, useBackLayer } from '../../../navigation/useBackLayer';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import { MyStyleRows, useStyleDraft } from '../../MyStyle/MyStyleRows';
import { Button } from '../../ui';
import { Text } from '../../ui/Text';
import type { MyStyle } from './myStyle';
import type { MyStyleState } from './useMyStyle';

interface MyStylePanelProps {
  state: MyStyleState;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

export function MyStylePanel({ state, recentColors, onRememberColor }: MyStylePanelProps) {
  const { colors } = useTheme();
  const style = useStyleDraft(state.saved ?? state.fromSticker());
  const { draft, setDraft } = style;
  const { previewPanel } = state;
  // Back closes the card first (opened after the editor, so it is newer).
  useBackLayer(true, state.closePanel, BackLevels.editor);
  useEffect(() => {
    previewPanel(draft);
    // Only a new draft is shown; the callback changes with every editor render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);
  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <PressableScale
          onPress={state.closePanel}
          accessibilityRole="button"
          accessibilityLabel="Zurück zu den Werkzeugen"
          hitSlop={Space.sm}
          style={[styles.back, { backgroundColor: colors.control }]}
        >
          <CaretLeft size={18} color={colors.textPrimary} weight="bold" />
        </PressableScale>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Mein Stil</Text>
        <Button label="Speichern" height={40} wide={false} onPress={() => state.savePanel(draft)} />
      </View>
      <Text style={[styles.intro, { color: colors.textSecondary }]}>
        So starten neue Sticker. Das Bild zeigt Rundung, Kontur und Look gleich live.
      </Text>
      {/* Decided exception (M1, 2026-12-10): the style rows may scroll inside the card. */}
      {/* eslint-disable-next-line sheets/sheet-no-scroll */}
      <ScrollView style={styles.fill} contentContainerStyle={styles.rows}>
        <MyStyleRows cards={false} style={style} recentColors={recentColors} onRememberColor={onRememberColor} />
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label="Vom Sticker übernehmen"
          variant="secondary"
          height={40}
          onPress={() => setDraft({ ...state.fromSticker(), parts: draft.parts } satisfies MyStyle)}
          style={styles.fill}
        />
        <Button label="Auf diesen Sticker anwenden" variant="secondary" height={40} onPress={() => state.applyPanel(draft)} style={styles.fill} />
      </View>
    </View>
  );
}

const BACK = 36;

const styles = StyleSheet.create({
  root: { flex: 1, gap: Space.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  back: { width: BACK, height: BACK, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: Fonts.bold, fontSize: FontSize.xl },
  intro: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  fill: { flex: 1 },
  rows: { gap: Space.md, paddingBottom: Space.sm },
  footer: { flexDirection: 'row', gap: Space.sm },
});
