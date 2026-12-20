/** Gallery options for media type, date range, filename and display order. */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Text';
import { useTheme } from '../../ThemeContext';
import { FilterControl, Fonts, FontSize, Radii, Space } from '../../theme';
import type { GalleryFilter } from '../../types';
import { BottomSheet, Button, Chip, SheetModal } from '../ui';
import { type DateChoice, recentMonths, SHEET_RANGES, sameChoice } from './galleryDates';
import { FILTERS } from './galleryLayout';

interface GalleryFilterSheetProps {
  visible: boolean;
  filter: GalleryFilter;
  date: DateChoice;
  sortAsc: boolean;
  fileNameQuery: string;
  onApply: (filter: GalleryFilter, date: DateChoice, sortAsc: boolean, fileNameQuery: string) => void;
  onClose: () => void;
}

const ALL_TIMES: DateChoice = { kind: 'all' };

export function GalleryFilterSheet({ visible, ...props }: GalleryFilterSheetProps) {
  return (
    <SheetModal visible={visible} onClose={props.onClose} avoidKeyboard>
      {visible && <SheetBody {...props} />}
    </SheetModal>
  );
}

function SheetBody({ filter, date, sortAsc, fileNameQuery, onApply, onClose }: Omit<GalleryFilterSheetProps, 'visible'>) {
  const { colors } = useTheme();
  const [draftFilter, setDraftFilter] = useState(filter);
  const [draftDate, setDraftDate] = useState(date);
  const [draftAsc, setDraftAsc] = useState(sortAsc);
  const [draftQuery, setDraftQuery] = useState(fileNameQuery);
  const [panel, setPanel] = useState<'options' | 'date' | 'search'>('options');
  const months = recentMonths(new Date());
  const apply = () => onApply(draftFilter, draftDate, draftAsc, draftQuery.trim());
  const pickDate = (choice: DateChoice) => setDraftDate((cur) => sameChoice(cur, choice) ? ALL_TIMES : choice);
  const label = (value: string) => <Text style={[styles.label, { color: colors.textSecondary }]}>{value}</Text>;

  return (
    <BottomSheet onDismiss={onClose}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        {panel === 'search' ? 'Medien suchen' : panel === 'date' ? 'Zeitraum' : 'Galerie anzeigen'}
      </Text>
      {panel === 'search' ? (
        <TextInput value={draftQuery} onChangeText={setDraftQuery} maxLength={128}
          accessibilityLabel="Dateiname" placeholder="Teil des Dateinamens"
          placeholderTextColor={colors.textSecondary} returnKeyType="search"
          onSubmitEditing={apply} autoFocus
          style={[styles.input, { backgroundColor: colors.card, color: colors.textPrimary }]} />
      ) : panel === 'date' ? (
        <>
          <View style={styles.wrap}>
            <Chip compact label="Alle Zeiten" selected={draftDate.kind === 'all'} onPress={() => setDraftDate(ALL_TIMES)} />
            {SHEET_RANGES.map(({ kind, label: name }) => (
              <Chip compact key={kind} label={name} selected={sameChoice(draftDate, { kind })}
                onPress={() => pickDate({ kind })} />
            ))}
          </View>
          {label('Monat')}
          <View style={styles.wrap}>
            {months.map(({ label: name, year, month }) => {
              const choice: DateChoice = { kind: 'month', year, month };
              return <Chip compact key={name} label={name} selected={sameChoice(draftDate, choice)}
                onPress={() => pickDate(choice)} />;
            })}
          </View>
        </>
      ) : (
        <>
          {label('Medienart')}
          <View style={styles.wrap}>
            {FILTERS.map(({ id, label: name }) => (
              <Chip compact key={id} label={name} selected={draftFilter === id} onPress={() => setDraftFilter(id)} />
            ))}
          </View>
          {label('Reihenfolge')}
          <View style={styles.wrap}>
            <Chip compact label="Neueste zuerst" selected={!draftAsc} onPress={() => setDraftAsc(false)} />
            <Chip compact label="Älteste zuerst" selected={draftAsc} onPress={() => setDraftAsc(true)} />
          </View>
          <View style={styles.buttons}>
            <Button label="Medien suchen" variant="secondary" height={40}
              onPress={() => setPanel('search')} style={styles.flex} />
            <Button label="Zeitraum" variant="secondary" height={40}
              onPress={() => setPanel('date')} style={styles.flex} />
          </View>
        </>
      )}
      <View style={styles.buttons}>
        {panel === 'options' ? (
          <Button label="Zurücksetzen" variant="secondary" style={styles.flex} onPress={() => {
            setDraftFilter('all');
            setDraftDate(ALL_TIMES);
            setDraftAsc(false);
            setDraftQuery('');
          }} />
        ) : (
          <Button label="Zurück" variant="secondary" style={styles.flex} onPress={() => setPanel('options')} />
        )}
        <Button label="Anzeigen" onPress={apply} style={styles.flex} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  input: { borderRadius: Radii.control, fontFamily: Fonts.medium, fontSize: FontSize.lg,
    paddingHorizontal: Space.md, paddingVertical: Space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: FilterControl.gap },
  buttons: { flexDirection: 'row', gap: Space.sm },
  flex: { flex: 1 },
});
