import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { FileZip, Gif, ImageSquare, Package, SpeakerHigh, SpeakerSlash, Stack, Sticker, TelegramLogo } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { PackShareMode, ShareFormat, StickerPackInfo } from '../../types';
import { BottomSheet, Button, SegmentedTabs } from '../ui';
import { ShareDestinations } from './ShareDestinations';
import { effectivePackMode, mainLabel, packModesFor, sendsSingleFiles, shareHint, sheetTitle } from './shareLogic';
import type { ShareSheetState } from './useShareSheet';
import { SettingsSwitch } from '../Settings/SettingsSection';

const FORMATS: { value: ShareFormat; label: string }[] = [
  { value: 'sticker', label: 'Sticker' },
  { value: 'gif', label: 'GIF' },
  { value: 'image', label: 'Bild' },
  { value: 'soundVideo', label: 'Video mit Ton' },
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
 * (docs/Design-Regeln.md): preview, "WOHIN" (the app), "ALS" (only the ways that app
 * takes), one line on what arrives, one main button.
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

  const icon = colors.textPrimary;
  const formatIcons = { sticker: Sticker, gif: Gif, image: ImageSquare, soundVideo: SpeakerHigh };
  const canSendVideo = state.formats.includes('soundVideo');
  const MODE_INFO: Record<PackShareMode, { title: string; icon: React.ReactNode }> = {
    packFile: { title: 'Pack-Datei', icon: <Package size={20} color={icon} /> },
    stickers: { title: 'Einzeln', icon: <Stack size={20} color={icon} /> },
    gifZip: { title: 'GIF-ZIP', icon: <FileZip size={20} color={icon} /> },
    telegram: { title: 'Telegram-Pack', icon: <TelegramLogo size={20} color={icon} /> },
  };
  // First the app, then only the ways that app takes (Flori 2026-12-07).
  const modes = isPack ? packModesFor(dest) : [];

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
            {isPack ? `${pack.name} · ${count} Sticker` : pack.name} · {pack.animated ? 'animiert' : 'statisch'}{canSendVideo ? ' · mit Ton' : ''}
          </Text>
        </View>
      </View>

      <Text style={[styles.label, { color: colors.textSecondary }]}>WOHIN</Text>
      <ShareDestinations value={dest} onChange={state.setDest} installed={state.installed} />

      {modes.length > 1 || single ? (
        <Text style={[styles.label, { color: colors.textSecondary }]}>ALS</Text>
      ) : null}
      {modes.length > 1 && (
        <View style={styles.modes}>
          {modes.map((m) => {
            const on = mode === m;
            return (
              <Pressable
                key={m}
                onPress={() => state.setPackMode(m)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[
                  styles.mode,
                  { backgroundColor: colors.segment, borderColor: on ? colors.accent : 'transparent' },
                ]}
              >
                {MODE_INFO[m].icon}
                <Text style={[styles.modeText, { color: colors.textPrimary }]}>{MODE_INFO[m].title}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {single && (canSendVideo ? (
        <View style={styles.modes}>
          {FORMATS.map((f) => {
            const on = f.value === state.format;
            const Icon = formatIcons[f.value];
            return (
              <Pressable key={f.value} onPress={() => state.setFormat(f.value)}
                accessibilityRole="radio" accessibilityState={{ selected: on }}
                style={[styles.mode, { backgroundColor: colors.segment, borderColor: on ? colors.accent : 'transparent' }]}>
                <Icon size={20} color={f.value === 'soundVideo' ? colors.accent : icon} />
                <Text style={[styles.formatText, { color: colors.textPrimary }]}>{f.label}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : <SegmentedTabs options={FORMATS.filter((f) => f.value !== 'soundVideo')} value={state.format} onChange={state.setFormat} height={36} />)}
      {isPack && mode === 'packFile' && (
        <View style={styles.toggleRow}>
          <Text style={[styles.modeText, styles.grow, { color: colors.textPrimary }]}>Tags und Icon mitgeben</Text>
          <SettingsSwitch value={state.withExtras} onChange={state.setWithExtras} />
        </View>
      )}
      {(dest !== 'telegram' || isPack) && (
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          {shareHint(subject, state.packMode, state.format, dest, count)}
        </Text>
      )}

      {dest === 'telegram' && (
        <View style={[styles.soundHint, { backgroundColor: colors.accentSurface }]}>
          <SpeakerSlash size={20} color={colors.accent} />
          <Text style={[styles.hint, styles.grow, { color: colors.textSecondary }]}>
            Telegram-Sticker haben keinen Ton.{canSendVideo ? ' Mit Ton geht es als „Video mit Ton“.' : ''}
          </Text>
        </View>
      )}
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
  soundHint: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, padding: Space.md, borderRadius: Radii.lg },
  formatText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, textAlign: 'center' },
  modeText: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingHorizontal: Space.xs },
});
