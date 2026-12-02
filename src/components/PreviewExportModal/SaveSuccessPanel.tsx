import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowsClockwise, ChatCircle, Check, House, Trash } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { CreateStickerResult } from '../../types';
import { BottomSheet, Button } from '../ui';
import { StickerFrames } from './StickerFrames';

interface SaveSuccessPanelProps {
  result: CreateStickerResult;
  frames: string[];
  activeFrameIdx: number;
  canDeleteOriginal: boolean;
  originalDeleted: boolean;
  onOpenWhatsApp: () => void;
  /** Opens WhatsApp's "add / update pack" dialog (as the refresh button on a pack card). */
  onUpdateWhatsApp: () => void;
  /** Closes the editor and goes back to the main screen. */
  onHome: () => void;
  onDeleteOriginal: () => void;
}

const THUMB = 150;
const BADGE = 46;

/** Shown after saving: sticker, pack, size, WhatsApp hint and follow-up actions. */
export const SaveSuccessPanel: React.FC<SaveSuccessPanelProps> = ({
  result,
  frames,
  activeFrameIdx,
  canDeleteOriginal,
  originalDeleted,
  onOpenWhatsApp,
  onUpdateWhatsApp,
  onHome,
  onDeleteOriginal,
}) => {
  const { colors } = useTheme();
  const sizeKb = Math.max(1, Math.round(result.sizeBytes / 1024));
  const resend = (label: string) => (
    <Pressable
      onPress={onUpdateWhatsApp}
      hitSlop={Space.xs}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.resend,
        { backgroundColor: colors.accentSurface, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <ArrowsClockwise size={14} color={colors.accent} weight="bold" />
      <Text style={[styles.pillText, { color: colors.accent }]}>{label}</Text>
    </Pressable>
  );
  return (
    <BottomSheet style={styles.sheet}>
      <View style={styles.hero}>
        <View>
          <View style={[styles.thumb, { backgroundColor: colors.segment }]}>
            <StickerFrames frames={frames} activeFrameIdx={activeFrameIdx} size={THUMB} />
          </View>
          <View style={[styles.badge, { backgroundColor: colors.accent, borderColor: colors.sheet }]}>
            <Check size={22} color={colors.accentOn} weight="bold" />
          </View>
        </View>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Sticker gespeichert</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          in „{result.packName}“ · {sizeKb} KB
          {result.animated ? ` · ${result.frameCount} Frames` : ''}
        </Text>
        {result.needsWhatsAppActivation ? (
          <>
            <Text style={[styles.note, { color: colors.textSecondary }]}>
              In WhatsApp kurz „Hinzufügen“ bestätigen
            </Text>
            {resend('Kein Dialog? Erneut an WhatsApp senden')}
          </>
        ) : (
          <>
            <View style={[styles.pill, { backgroundColor: colors.successSurface }]}>
              <Check size={12} color={colors.success} weight="bold" />
              <Text style={[styles.pillText, { color: colors.success }]}>In WhatsApp aktualisiert</Text>
            </View>
            {resend('Nicht sichtbar? Erneut an WhatsApp senden')}
          </>
        )}
      </View>

      <Button
        label="WhatsApp öffnen"
        onPress={onOpenWhatsApp}
        icon={<ChatCircle size={20} color={colors.accentOn} weight="bold" />}
      />
      <View style={styles.row}>
        <Button
          label="Home"
          variant="secondary"
          onPress={onHome}
          icon={<House size={14} color={colors.textPrimary} weight="bold" />}
          style={styles.flex}
        />
        {canDeleteOriginal && (
          <Button
            label={originalDeleted ? 'Original gelöscht' : 'Original löschen'}
            variant="secondary"
            onPress={onDeleteOriginal}
            disabled={originalDeleted}
            icon={
              originalDeleted ? (
                <Check size={14} color={colors.textPrimary} weight="bold" />
              ) : (
                <Trash size={14} color={colors.textPrimary} />
              )
            }
            style={styles.flex}
          />
        )}
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  sheet: {
    gap: Space.md + 2,
  },
  hero: {
    alignItems: 'center',
    gap: Space.sm,
    paddingTop: Space.sm,
  },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: Radii.card,
    overflow: 'hidden',
    transform: [{ rotate: '-4deg' }],
  },
  badge: {
    position: 'absolute',
    right: -Space.sm - 2,
    bottom: -Space.sm - 2,
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: Space.sm + 2,
    fontFamily: Fonts.bold,
    fontSize: FontSize.display,
  },
  sub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
    textAlign: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
    borderRadius: Radii.pill,
  },
  pillText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
  resend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.pill,
  },
  note: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: Space.sm + 2,
  },
  flex: {
    flex: 1,
  },
});
