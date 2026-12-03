import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowsClockwise, ChatCircle, Check, House, Trash } from 'phosphor-react-native';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { CreateStickerResult } from '../../types';
import { Button } from '../ui';
import { StickerFrames } from './StickerFrames';

interface SaveSuccessContentProps {
  result: CreateStickerResult;
  frames: string[];
  activeFrameIdx: number;
  canDeleteOriginal: boolean;
  originalDeleted: boolean;
  onOpenWhatsApp: () => void;
  /** Opens WhatsApp's "add pack" dialog; resolves true once WhatsApp confirms. */
  onAddToWhatsApp: () => Promise<boolean>;
  /** Closes the editor and goes back to the main screen. */
  onHome: () => void;
  onDeleteOriginal: () => void;
}

type WaState = 'idle' | 'asking' | 'added' | 'declined';

const ART = 200;
const BADGE = 46;

/**
 * Steps 2 and 3 of the save sheet: the sticker large, then "In WhatsApp
 * hinzufügen"; "WhatsApp öffnen" only once WhatsApp has the pack.
 */
export const SaveSuccessContent: React.FC<SaveSuccessContentProps> = ({
  result,
  frames,
  activeFrameIdx,
  canDeleteOriginal,
  originalDeleted,
  onOpenWhatsApp,
  onAddToWhatsApp,
  onHome,
  onDeleteOriginal,
}) => {
  const { colors } = useTheme();
  // A pack WhatsApp already has picks the new sticker up by itself.
  const [wa, setWa] = useState<WaState>(result.needsWhatsAppActivation ? 'idle' : 'added');
  const inWhatsApp = wa === 'added';

  const add = async () => {
    setWa('asking');
    const ok = await onAddToWhatsApp().catch(() => false);
    if (ok) haptic('success');
    setWa(ok ? 'added' : 'declined');
  };

  return (
    <>
      <View style={styles.hero}>
        <View>
          <View style={[styles.art, { backgroundColor: colors.segment }]}>
            <StickerFrames frames={frames} activeFrameIdx={activeFrameIdx} size={ART} />
          </View>
          <View style={[styles.badge, { backgroundColor: colors.accent, borderColor: colors.sheet }]}>
            <Check size={22} color={colors.accentOn} weight="bold" />
          </View>
        </View>
        <Text style={[styles.caption, { color: colors.textSecondary }]}>In „{result.packName}“ gespeichert</Text>
        {inWhatsApp && (
          <View style={[styles.pill, { backgroundColor: colors.successSurface }]}>
            <Check size={14} color={colors.success} weight="bold" />
            <Text style={[styles.pillText, { color: colors.success }]}>
              {result.needsWhatsAppActivation ? 'In WhatsApp hinzugefügt' : 'In WhatsApp aktualisiert'}
            </Text>
          </View>
        )}
        {wa === 'declined' && (
          <Text style={[styles.caption, { color: colors.textSecondary }]}>
            WhatsApp hat das Pack nicht übernommen. Nochmal versuchen?
          </Text>
        )}
      </View>

      {inWhatsApp ? (
        <Button
          label="WhatsApp öffnen"
          onPress={onOpenWhatsApp}
          icon={<ChatCircle size={20} color={colors.accentOn} weight="bold" />}
        />
      ) : (
        <Button
          label="In WhatsApp hinzufügen"
          onPress={add}
          loading={wa === 'asking'}
          disabled={wa === 'asking'}
          icon={<ArrowsClockwise size={20} color={colors.accentOn} weight="bold" />}
        />
      )}
      {inWhatsApp && !result.needsWhatsAppActivation && (
        <Pressable onPress={add} accessibilityRole="button" hitSlop={Space.sm} style={styles.link}>
          <Text style={[styles.linkText, { color: colors.textSecondary }]}>Nicht sichtbar? Erneut senden</Text>
        </Pressable>
      )}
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
    </>
  );
};

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: Space.sm, paddingTop: Space.sm },
  art: { width: ART, height: ART, borderRadius: Radii.card, overflow: 'hidden' },
  badge: {
    position: 'absolute',
    right: -Space.sm,
    bottom: -Space.sm,
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: { marginTop: Space.xs, fontFamily: Fonts.regular, fontSize: FontSize.md, textAlign: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
    borderRadius: Radii.pill,
  },
  pillText: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
  link: { alignSelf: 'center' },
  linkText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, textDecorationLine: 'underline' },
  row: { flexDirection: 'row', gap: Space.sm },
  flex: { flex: 1 },
});
