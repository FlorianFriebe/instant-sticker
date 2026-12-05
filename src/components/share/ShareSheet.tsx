import React from 'react';
import { Image, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { FileZip, Package, Stack, TelegramLogo } from 'phosphor-react-native';
import { toggleHaptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Radii, Space } from '../../theme';
import type { PackShareMode, ShareFormat, StickerPackInfo } from '../../types';
import { BottomSheet, Button, SegmentedTabs } from '../ui';
import { ShareDestinations } from './ShareDestinations';
import { effectivePackMode, mainLabel, sendsSingleFiles, shareHint, sheetTitle } from './shareLogic';
import type { ShareSheetState } from './useShareSheet';

const FORMATS: { value: ShareFormat; label: string }[] = [
  { value: 'sticker', label: 'Sticker' },
  { value: 'gif', label: 'GIF' },
  { value: 'image', label: 'Bild' },
];

/** At most this many stickers are fanned out in the header. */
const PREVIEW_COUNT = 3;
const THUMB = 56;

interface ShareSheetProps {
  pack: StickerPackInfo;
  state: ShareSheetState;
}

/**
 * The one share sheet for a sticker, a selection and a whole pack
 * (docs/Design-Regeln.md): preview, "ALS", "SENDEN AN", one main button.
 */
export const ShareSheet: React.FC<ShareSheetProps> = ({ pack, state }) => {
  const { colors } = useTheme();
  const { subject, files, dest } = state;
  if (!subject) return null;
  const count = files.length;
  const isPack = subject.kind === 'pack';
  const mode = effectivePackMode(state.packMode, dest);
  const single = sendsSingleFiles(subject, state.packMode, dest);
  const byName = new Map(pack.stickers.map((s) => [s.fileName, s]));
  const previews = files.slice(0, PREVIEW_COUNT).map((f) => byName.get(f)).filter((s) => s != null);

  const modes: { value: PackShareMode; title: string; icon: React.ReactNode }[] = [
    { value: 'packFile', title: 'Pack-Datei', icon: <Package size={20} color={colors.textPrimary} /> },
    { value: 'stickers', title: 'Einzeln', icon: <Stack size={20} color={colors.textPrimary} /> },
    { value: 'gifZip', title: 'GIF-ZIP', icon: <FileZip size={20} color={colors.textPrimary} /> },
    { value: 'telegram', title: 'Telegram', icon: <TelegramLogo size={20} color={colors.textPrimary} /> },
  ];

  const pickMode = (m: PackShareMode) => {
    if (m === mode) return;
    state.setPackMode(m);
    // A pack file or ZIP cannot go to the gallery: switch to the first real target.
    if (m !== 'stickers' && dest === 'gallery') state.setDest(state.installed[0] ?? 'more');
    // "Telegram" imports into Telegram only.
    if (m === 'telegram') state.setDest('telegram');
  };

  return (
    <BottomSheet onDismiss={state.close}>
      <View style={styles.head}>
        <View style={[styles.fan, { width: THUMB + (previews.length - 1) * Space.lg }]}>
          {previews.map((s, i) => (
            <View
              key={s.fileName}
              style={[styles.thumb, { left: i * Space.lg, backgroundColor: colors.thumb, borderColor: colors.sheet }]}
            >
              <Image source={{ uri: s.fileUri }} style={styles.thumbImg} />
            </View>
          ))}
        </View>
        <View style={styles.grow}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{sheetTitle(subject, count)}</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]} numberOfLines={1}>
            {isPack ? `${pack.name} · ${count} Sticker` : pack.name} · {pack.animated ? 'animiert' : 'statisch'}
          </Text>
        </View>
      </View>

      <Text style={[styles.label, { color: colors.textSecondary }]}>ALS</Text>
      {isPack && (
        <View style={styles.modes}>
          {modes.map((m) => {
            const on = mode === m.value;
            return (
              <Pressable
                key={m.value}
                onPress={() => pickMode(m.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[
                  styles.mode,
                  { backgroundColor: colors.segment, borderColor: on ? colors.accent : 'transparent' },
                ]}
              >
                {m.icon}
                <Text style={[styles.modeText, { color: colors.textPrimary }]}>{m.title}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {single && <SegmentedTabs options={FORMATS} value={state.format} onChange={state.setFormat} height={36} />}
      {isPack && mode === 'packFile' && (
        <View style={styles.toggleRow}>
          <Text style={[styles.modeText, styles.grow, { color: colors.textPrimary }]}>Tags und Icon mitgeben</Text>
          <Switch
            value={state.withExtras}
            onValueChange={(v) => {
              toggleHaptic(v);
              state.setWithExtras(v);
            }}
            trackColor={{ false: colors.segment, true: colors.accent }}
            thumbColor={Brand.white}
          />
        </View>
      )}
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        {shareHint(subject, state.packMode, state.format, dest, count)}
      </Text>
      {state.steps ? (
        <View style={[styles.steps, { backgroundColor: colors.accentSurface }]}>
          {state.steps.map((step, i) => (
            <Text key={step} style={[styles.step, { color: colors.textPrimary }]}>
              {`${i + 1}. ${step}`}
            </Text>
          ))}
        </View>
      ) : null}

      <Text style={[styles.label, { color: colors.textSecondary }]}>SENDEN AN</Text>
      <ShareDestinations value={dest} onChange={state.setDest} installed={state.installed} />

      <Button
        label={mainLabel(dest, count, isPack && mode === 'packFile', isPack && mode === 'telegram')}
        onPress={state.send}
        loading={state.busy}
        disabled={state.busy || count === 0}
      />
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  fan: { height: THUMB },
  thumb: {
    position: 'absolute',
    top: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: Radii.md,
    borderWidth: 2,
    padding: Space.xs,
  },
  thumbImg: { width: '100%', height: '100%' },
  grow: { flex: 1, gap: Space.xxs },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.body },
  label: { paddingHorizontal: Space.xs, fontFamily: Fonts.semibold, fontSize: FontSize.sm, letterSpacing: 0.5 },
  steps: { padding: Space.md, borderRadius: Radii.lg, gap: Space.xs },
  step: { fontFamily: Fonts.regular, fontSize: FontSize.sm, lineHeight: FontSize.sm * 1.4 },
  hint: { paddingHorizontal: Space.xs, fontFamily: Fonts.regular, fontSize: FontSize.sm, lineHeight: FontSize.sm * 1.4 },
  modes: { flexDirection: 'row', gap: Space.sm },
  mode: {
    flex: 1,
    alignItems: 'center',
    gap: Space.xs,
    paddingVertical: Space.md,
    borderRadius: Radii.lg,
    borderWidth: 2,
  },
  modeText: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingHorizontal: Space.xs },
});
