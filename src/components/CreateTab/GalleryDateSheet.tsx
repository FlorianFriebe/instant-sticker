import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import type { GalleryFilter } from '../../types';
import { BottomSheet, Button, Chip, SheetModal } from '../ui';
import { type DateChoice, recentMonths, sameChoice, SHEET_RANGES } from './galleryDates';
import { FILTERS } from './galleryLayout';

interface GalleryDateSheetProps {
  visible: boolean;
  date: DateChoice;
  filter: GalleryFilter;
  onApply: (date: DateChoice, filter: GalleryFilter) => void;
  onClose: () => void;
}

/** "Zeitraum …": quick ranges, one of the last 12 months, and the kind of media. */
export const GalleryDateSheet: React.FC<GalleryDateSheetProps> = ({ visible, ...rest }) => (
  <SheetModal visible={visible} onClose={rest.onClose}>
    {visible ? <SheetBody {...rest} /> : null}
  </SheetModal>
);

function SheetBody({ date, filter, onApply, onClose }: Omit<GalleryDateSheetProps, 'visible'>) {
  const { colors } = useTheme();
  const [draftDate, setDraftDate] = useState<DateChoice>(date);
  const [draftFilter, setDraftFilter] = useState<GalleryFilter>(filter);
  const months = recentMonths(new Date());
  const pick = (c: DateChoice) => setDraftDate((cur) => (sameChoice(cur, c) ? { kind: 'all' } : c));
  const label = (t: string) => <Text style={[styles.label, { color: colors.textSecondary }]}>{t}</Text>;
  return (
    <BottomSheet onDismiss={onClose}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Zeitraum</Text>
      <View style={styles.wrap}>
        {SHEET_RANGES.map((r) => (
          <Chip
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
            <Chip key={m.label} label={m.label} selected={sameChoice(draftDate, choice)} onPress={() => pick(choice)} />
          );
        })}
      </View>
      {label('ART')}
      <View style={styles.wrap}>
        {FILTERS.map((f) => (
          <Chip key={f.id} label={f.label} selected={draftFilter === f.id} onPress={() => setDraftFilter(f.id)} />
        ))}
      </View>
      <View style={styles.buttons}>
        <Button
          label="Zurücksetzen"
          variant="secondary"
          onPress={() => {
            setDraftDate({ kind: 'all' });
            setDraftFilter('all');
          }}
          style={styles.flex}
        />
        <Button label="Anzeigen" onPress={() => onApply(draftDate, draftFilter)} style={styles.flex} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, letterSpacing: 0.5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.xs + 2 },
  buttons: { flexDirection: 'row', gap: Space.sm, marginTop: Space.xs },
  flex: { flex: 1 },
});
