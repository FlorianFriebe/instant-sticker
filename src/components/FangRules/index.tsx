/** Sticker-Fang rules in the settings card: "Express-Fang" and "Nur bestimmte Apps". */
import React from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { Text } from '../ui/Text';
import { AppWindow, Lightning } from '../../icons';
import { PressableScale, toggleHaptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Radii, Space } from '../../theme';
import { SettingsRow } from '../SettingsRow';
import { appChoices, toggleApp } from './fangRules';
import { useFangRules } from './useFangRules';

interface FangRulesRowsProps {
  /** Settings are open: reload the rules and the seen apps. */
  visible: boolean;
}

/** Sticker-Fang: "Express-Fang" and "Nur bestimmte Apps" (with app chips), for the settings card. */
export const FangRulesRows: React.FC<FangRulesRowsProps> = ({ visible }) => {
  const { colors } = useTheme();
  const { rules, seen, update } = useFangRules(visible);
  const iconColor = colors.textPrimary;
  const choices = appChoices(seen, rules.apps);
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
        title="Express-Fang"
        subtitle="Screenshots werden sofort Sticker im Pack „Sticker-Fang“. Mitteilung mit Bearbeiten und Rückgängig."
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
        choices.length === 0 ? (
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            Keine App erkannt: Dein Handy schreibt den App-Namen nicht in den Dateinamen der Screenshots
            (z. B. Pixel). Dann fängt der Sticker-Fang alle Screenshots.
          </Text>
        ) : (
          <View style={styles.chips}>
            {choices.map((app) => {
              const on = rules.apps.some((a) => a.toLowerCase() === app.toLowerCase());
              return (
                <PressableScale
                  key={app}
                  onPress={() => update({ apps: toggleApp(rules.apps, app) })}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={[styles.chip, { backgroundColor: on ? colors.accent : colors.segment }]}
                >
                  <Text style={[styles.chipText, { color: on ? colors.accentOn : colors.textPrimary }]}>{app}</Text>
                </PressableScale>
              );
            })}
          </View>
        )
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  divider: { height: 1 },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, paddingBottom: Space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm, paddingBottom: Space.md },
  chip: { height: 32, paddingHorizontal: Space.md, borderRadius: Radii.pill, justifyContent: 'center' },
  chipText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
