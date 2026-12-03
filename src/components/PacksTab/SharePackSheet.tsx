import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { ChatsCircle, FileZip, Package } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Radii, Space } from '../../theme';
import type { PackShareMode, StickerPackInfo } from '../../types';
import { BottomSheet, Button } from '../ui';
import { formatMb } from './format';
import { ShareTargets } from './ShareTargets';
import { sharedStyles } from './sharedStyles';
import type { SharePackState } from './useSharePack';

interface SharePackSheetProps {
  pack: StickerPackInfo;
  state: SharePackState;
}

/** "Pack teilen": pack file, all stickers into one chat, or GIF collection (ZIP). */
export const SharePackSheet: React.FC<SharePackSheetProps> = ({ pack, state }) => {
  const { colors } = useTheme();
  const stickers = pack.stickers.filter((s) => !s.isPlaceholder);
  const totalBytes = stickers.reduce((sum, s) => sum + s.sizeBytes, 0);

  const modes: { value: PackShareMode; title: string; sub: string; icon: React.ReactNode }[] = [
    {
      value: 'packFile',
      title: 'Pack-Datei',
      sub: 'Freunde mit Instant-Sticker übernehmen das ganze Pack mit einem Tipp.',
      icon: <Package size={20} color={colors.textPrimary} />,
    },
    {
      value: 'stickers',
      title: 'Als Bilder in einen Chat',
      sub: `Kommen als ${stickers.length} einzelne Bilder an, nicht als Sticker. Als Sticker: Pack-Datei teilen.`,
      icon: <ChatsCircle size={20} color={colors.textPrimary} />,
    },
    {
      value: 'gifZip',
      title: 'GIF-Sammlung (ZIP)',
      sub: 'Für Telegram, Discord und alle anderen Apps.',
      icon: <FileZip size={20} color={colors.textPrimary} />,
    },
  ];

  return (
    <BottomSheet onDismiss={state.close}>
      <View style={styles.headText}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Pack teilen</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          {pack.name} · {stickers.length} Sticker · {pack.animated ? 'animiert' : 'statisch'}
        </Text>
      </View>

      <Text style={[sharedStyles.sectionLabel, { color: colors.textSecondary }]}>ALS</Text>
      {modes.map((m) => {
        const on = state.mode === m.value;
        return (
          <Pressable
            key={m.value}
            onPress={() => state.setMode(m.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={[
              styles.option,
              { backgroundColor: colors.segment, borderColor: on ? colors.accent : 'transparent' },
            ]}
          >
            <View style={[styles.optionIcon, { backgroundColor: colors.card }]}>{m.icon}</View>
            <View style={styles.headText}>
              <Text style={[styles.optionTitle, { color: colors.textPrimary }]}>{m.title}</Text>
              <Text style={[styles.small, { color: colors.textSecondary }]}>{m.sub}</Text>
            </View>
          </Pressable>
        );
      })}

      {state.mode === 'packFile' && (
        <View style={styles.toggleRow}>
          <Text style={[styles.optionTitle, styles.grow, { color: colors.textPrimary }]}>
            Tags und Icon mitgeben
          </Text>
          <Text style={[styles.small, { color: colors.textSecondary }]}>{formatMb(totalBytes)} MB</Text>
          <Switch
            value={state.withExtras}
            onValueChange={state.setWithExtras}
            trackColor={{ false: colors.segment, true: colors.accent }}
            thumbColor={Brand.white}
          />
        </View>
      )}

      <Text style={[sharedStyles.sectionLabel, { color: colors.textSecondary }]}>SENDEN AN</Text>
      <ShareTargets value={state.target} onChange={state.setTarget} installed={state.installed} />

      <Button label="Pack teilen" onPress={state.share} loading={state.busy} disabled={state.busy} />
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  headText: { flex: 1, gap: 2 },
  grow: { flex: 1 },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.body },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    borderRadius: Radii.xl,
    borderWidth: 2,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  small: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingHorizontal: Space.xs },
});
