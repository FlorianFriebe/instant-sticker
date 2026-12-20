import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../ThemeContext';
import { FilterControl, Fonts, FontSize, Space } from '../../theme';
import { BottomSheet, Button, Chip, SheetModal } from '../ui';
import { type DateChoice, recentMonths, sameChoice, SHEET_RANGES } from './galleryDates';

interface GalleryFilterSheetProps {
  visible: boolean;
  date: DateChoice;
  sortAsc: boolean;
  onApply: (date: DateChoice, sortAsc: boolean) => void;
  onClose: () => void;
}

const ALL_TIMES: DateChoice = { kind: 'all' };

/** Filter button of the gallery: time range (quick ranges or one of the last 12 months) and order. */
export const GalleryFilterSheet: React.FC<GalleryFilterSheetProps> = ({ visible, ...rest }) => (
  <SheetModal visible={visible} onClose={rest.onClose}>
    {visible ? <SheetBody {...rest} /> : null}
  </SheetModal>
);

function SheetBody({ date, sortAsc, onApply, onClose }: Omit<GalleryFilterSheetProps, 'visible'>) {
  const { colors } = useTheme();
  const [draftDate, setDraftDate] = useState<DateChoice>(date);
  const [draftAsc, setDraftAsc] = useState(sortAsc);
  const months = recentMonths(new Date());
  const pick = (c: DateChoice) => setDraftDate((cur) => (sameChoice(cur, c) ? ALL_TIMES : c));
  const label = (t: string) => <Text style={[styles.label, { color: colors.textSecondary }]}>{t}</Text>;
  return (
    <BottomSheet onDismiss={onClose}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Filter</Text>
      {label('ZEITRAUM')}
      <View style={styles.wrap}>
        <Chip compact label="Alle Zeiten" selected={sameChoice(draftDate, ALL_TIMES)} onPress={() => setDraftDate(ALL_TIMES)} />
        {SHEET_RANGES.map((r) => (
          <Chip compact
            key={r.kind}
            label={r.label}
            selected={sameChoice(draftDate, { kind: r.kind })}
            onPress={() => pick({ kind: r.kind })}
          />
        ))}
      </View>
      {label('MONAT')}
      <View style={styles.wrap}>
        {months.map((m) => {
          const choice: DateChoice = { kind: 'month', year: m.year, month: m.month };
          return (
            <Chip compact key={m.label} label={m.label} selected={sameChoice(draftDate, choice)} onPress={() => pick(choice)} />
          );
        })}
      </View>
      {label('REIHENFOLGE')}
      <View style={styles.wrap}>
        <Chip compact label="Neueste zuerst" selected={!draftAsc} onPress={() => setDraftAsc(false)} />
        <Chip compact label="Älteste zuerst" selected={draftAsc} onPress={() => setDraftAsc(true)} />
      </View>
      <View style={styles.buttons}>
        <Button
          label="Zurücksetzen"
          variant="secondary"
          onPress={() => {
            setDraftDate(ALL_TIMES);
            setDraftAsc(false);
          }}
          style={styles.flex}
        />
        <Button label="Anzeigen" onPress={() => onApply(draftDate, draftAsc)} style={styles.flex} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, letterSpacing: 0.5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: FilterControl.gap },
  buttons: { flexDirection: 'row', gap: Space.sm, marginTop: Space.xs },
  flex: { flex: 1 },
});
