/** Sticker-Magnet rules in the settings card: "Express-Magnet" and "Nur bestimmte Apps". */
import React, { useState } from 'react';
import { Image, StyleSheet, Switch, View } from 'react-native';
import { Text } from '../ui/Text';
import { AppWindow, Lightning, MagnifyingGlass } from '../../icons';
import { PressableScale, toggleHaptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Radii, Space } from '../../theme';
import { SettingsRow } from '../SettingsRow';
import { AppSearchSheet, useInstalledApps } from './AppSearchSheet';
import { iconFor, suggestedApps } from './appPickerMath';
import { toggleApp } from './fangRules';
import { useFangRules } from './useFangRules';

interface FangRulesRowsProps {
  /** Settings are open: reload the rules and the seen apps. */
  visible: boolean;
}

/** Sticker-Magnet: "Express-Magnet" and "Nur bestimmte Apps" (with app chips), for the settings card. */
export const FangRulesRows: React.FC<FangRulesRowsProps> = ({ visible }) => {
  const { colors } = useTheme();
  const { rules, seen, update } = useFangRules(visible);
  const iconColor = colors.textPrimary;
  const [searching, setSearching] = useState(false);
  const installed = useInstalledApps(visible && rules.onlyApps);
  // Chosen apps first, then the apps with the most screenshots lately: six chips at most.
  const choices = suggestedApps(seen, rules.apps);
  const isChosen = (app: string) => rules.apps.some((a) => a.toLowerCase() === app.toLowerCase());
  const toggleOne = (app: string) => update({ apps: toggleApp(rules.apps, app) });
  const divider = <View style={[styles.divider, { backgroundColor: colors.line }]} />;
  const toggle = (value: boolean, onChange: (v: boolean) => void) => (
    <Switch
      value={value}
      onValueChange={(v) => {
        toggleHaptic(v);
        onChange(v);
      }}
      trackColor={{ false: colors.segment, true: colors.accent }}
      thumbColor={Brand.white}
    />
  );

  return (
    <>
      {divider}
      <SettingsRow
        icon={<Lightning size={18} color={iconColor} weight="fill" />}
        title="Express-Magnet"
        subtitle="Screenshots werden sofort Sticker im Pack „Sticker-Magnet“. Mitteilung mit Bearbeiten und Rückgängig."
        right={toggle(rules.express, (express) => update({ express }))}
      />
      {divider}
      <SettingsRow
        icon={<AppWindow size={18} color={iconColor} weight="bold" />}
        title="Nur bestimmte Apps"
        subtitle="Fängt nur Screenshots aus den gewählten Apps. Der App-Name steht im Dateinamen (z. B. Samsung, Xiaomi)."
        right={toggle(rules.onlyApps, (onlyApps) => update({ onlyApps }))}
      />
      {rules.onlyApps ? (
        <>
          {choices.length === 0 ? (
            <Text style={[styles.hint, { color: colors.textSecondary }]}>
              Keine App in deinen Screenshots erkannt (manche Handys, z. B. Pixel, schreiben den App-Namen nicht in den
              Dateinamen). Dann fängt der Sticker-Magnet alle Screenshots.
            </Text>
          ) : (
            <Text style={[styles.label, { color: colors.textSecondary }]}>Meiste Screenshots der letzten 30 Tage</Text>
          )}
          <View style={styles.chips}>
            {choices.map((app) => {
              const on = isChosen(app);
              const icon = iconFor(installed, app);
              return (
                <PressableScale
                  key={app}
                  onPress={() => toggleOne(app)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={[styles.chip, { backgroundColor: on ? colors.accent : colors.segment }]}
                >
                  {icon ? <Image source={{ uri: icon }} style={styles.chipIcon} /> : null}
                  <Text style={[styles.chipText, { color: on ? colors.accentOn : colors.textPrimary }]}>{app}</Text>
                </PressableScale>
              );
            })}
            <PressableScale
              onPress={() => setSearching(true)}
              accessibilityRole="button"
              style={[styles.chip, styles.searchChip, { borderColor: colors.handle }]}
            >
              <MagnifyingGlass size={14} color={colors.textPrimary} weight="bold" />
              <Text style={[styles.chipText, { color: colors.textPrimary }]}>Andere App suchen</Text>
            </PressableScale>
          </View>
          <AppSearchSheet
            visible={searching}
            apps={installed}
            isChosen={isChosen}
            onToggle={toggleOne}
            onClose={() => setSearching(false)}
          />
        </>
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  divider: { height: 1 },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, paddingBottom: Space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm, paddingBottom: Space.md },
  label: { fontFamily: Fonts.medium, fontSize: FontSize.xs, paddingBottom: Space.xs },
  chip: {
    height: 32,
    paddingHorizontal: Space.md,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  chipIcon: { width: 18, height: 18, borderRadius: Radii.xs },
  searchChip: { borderWidth: 1, borderStyle: 'dashed' },
  chipText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
