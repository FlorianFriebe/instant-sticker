/**
 * "Andere App suchen": search the installed apps by name and tick the ones Sticker-Magnet should
 * catch. Like every sheet it never scrolls: at most eight hits, typing narrows them down.
 */
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Check } from '../../icons';
import { WaStickerBridge } from '../../native/waSticker';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { InstalledApp } from '../../types';
import { BottomSheet, SheetModal } from '../ui';
import { Text, TextInput } from '../ui/Text';
import { SEARCH_HITS, searchApps } from './appPickerMath';
import { PressableScale } from '../../motion';

interface AppSearchSheetProps {
  visible: boolean;
  /** Installed apps (loaded by the caller, shared with the chips' icons). */
  apps: InstalledApp[];
  isChosen: (name: string) => boolean;
  onToggle: (name: string) => void;
  onClose: () => void;
}

const ICON = 32;

export const AppSearchSheet: React.FC<AppSearchSheetProps> = ({ visible, onClose, ...rest }) => (
  <SheetModal visible={visible} onClose={onClose} avoidKeyboard>
    {visible && <SearchBody onClose={onClose} {...rest} />}
  </SheetModal>
);

function SearchBody({ apps, isChosen, onToggle, onClose }: Omit<AppSearchSheetProps, 'visible'>) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const hits = searchApps(apps, query);
  const more = query.trim() ? apps.filter((a) => a.label.toLowerCase().includes(query.trim().toLowerCase())).length : apps.length;

  return (
    <BottomSheet onDismiss={onClose}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>App suchen</Text>
      <View style={[styles.field, { backgroundColor: colors.card, borderColor: colors.accent }]}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          autoFocus
          placeholder="Name der App, z. B. Insta"
          placeholderTextColor={colors.textSecondary}
          returnKeyType="search"
          style={[styles.input, { color: colors.textPrimary }]}
        />
      </View>
      <View style={styles.rows}>
        {hits.map((app) => {
          const on = isChosen(app.label);
          return (
            <PressableScale
              key={app.packageName}
              onPress={() => onToggle(app.label)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={[
                styles.row,
                { backgroundColor: on ? colors.accentSurface : 'transparent' },
              ]}
            >
              {app.iconUri ? (
                <Image source={{ uri: app.iconUri }} style={styles.icon} />
              ) : (
                <View style={[styles.icon, { backgroundColor: colors.segment }]} />
              )}
              <Text style={[styles.label, { color: on ? colors.accent : colors.textPrimary }]} numberOfLines={1}>
                {app.label}
              </Text>
              {on ? <Check size={18} color={colors.accent} weight="bold" /> : null}
            </PressableScale>
          );
        })}
      </View>
      <Text style={[styles.count, { color: colors.textSecondary }]}>
        {apps.length === 0
          ? 'Apps werden geladen …'
          : hits.length === 0
            ? 'Keine App gefunden.'
            : more > SEARCH_HITS
              ? 'Weiter tippen für die übrigen Apps.'
              : ' '}
      </Text>
    </BottomSheet>
  );
}

/** Installed apps, loaded once while [on]; [] outside Android. */
export function useInstalledApps(on: boolean): InstalledApp[] {
  const [apps, setApps] = useState<InstalledApp[]>([]);
  useEffect(() => {
    if (!on) return;
    let active = true;
    WaStickerBridge.getLaunchableApps()
      .then((list) => {
        if (active) setApps(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [on]);
  return apps;
}

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  field: { borderWidth: 2, borderRadius: Radii.lg, paddingHorizontal: Space.md },
  input: { fontFamily: Fonts.medium, fontSize: FontSize.lg, paddingVertical: Space.sm },
  rows: { gap: Space.xxs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
    borderRadius: Radii.md,
  },
  icon: { width: ICON, height: ICON, borderRadius: Radii.sm },
  label: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.md },
  count: { fontFamily: Fonts.medium, fontSize: FontSize.sm },
});
