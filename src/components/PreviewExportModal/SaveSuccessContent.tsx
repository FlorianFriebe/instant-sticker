import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { ChatCircle, Check, House, SquaresFour, Trash } from '../../icons';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { CreateStickerResult } from '../../types';
import { Button } from '../ui';
import { SavedHero } from './SavedHero';

interface SaveSuccessContentProps {
  result: CreateStickerResult;
  /** Stickers in the pack including the new one (drives the counter, E3). */
  countAfter: number;
  frames: string[];
  activeFrameIdx: number;
  canDeleteOriginal: boolean;
  originalDeleted: boolean;
  onOpenWhatsApp: () => void;
  /** Opens WhatsApp's "add pack" dialog; resolves true once WhatsApp confirms. */
  onAddToWhatsApp: () => Promise<boolean>;
  /** Closes the editor and goes back to the main screen. */
  onHome: () => void;
  /** Closes the editor and opens the pack the sticker went into. */
  onOpenPack: () => void;
  onDeleteOriginal: () => void;
}

type WaState = 'idle' | 'asking' | 'added' | 'declined';

/**
 * Steps 2 and 3 of the save sheet: the sticker large, then two numbered
 * buttons. ① sends the pack to WhatsApp (add or update) and always comes
 * first; ② "Zu WhatsApp" only lights up once WhatsApp has taken the pack.
 */
export const SaveSuccessContent: React.FC<SaveSuccessContentProps> = ({
  result,
  countAfter,
  frames,
  activeFrameIdx,
  canDeleteOriginal,
  originalDeleted,
  onOpenWhatsApp,
  onAddToWhatsApp,
  onHome,
  onOpenPack,
  onDeleteOriginal,
}) => {
  const { colors } = useTheme();
  // Even a pack WhatsApp already has is sent again first: WhatsApp often misses the new sticker otherwise.
  const [wa, setWa] = useState<WaState>('idle');
  const inWhatsApp = wa === 'added';
  const isNew = result.needsWhatsAppActivation;

  const add = async () => {
    setWa('asking');
    const ok = await onAddToWhatsApp().catch(() => false);
    if (ok) haptic('success');
    setWa(ok ? 'added' : 'declined');
  };

  return (
    <>
      <View style={styles.hero}>
        <SavedHero
          packName={result.packName}
          countAfter={countAfter}
          frames={frames}
          activeFrameIdx={activeFrameIdx}
        />
        {wa === 'declined' && (
          <Text style={[styles.caption, { color: colors.textSecondary }]}>
            WhatsApp hat das Pack nicht übernommen. Nochmal versuchen?
          </Text>
        )}
      </View>

      {inWhatsApp ? (
        <StepDone label={isNew ? 'In WhatsApp hinzugefügt' : 'In WhatsApp aktualisiert'} />
      ) : (
        <Button
          label={isNew ? 'In WhatsApp hinzufügen' : 'Pack aktualisieren'}
          onPress={add}
          loading={wa === 'asking'}
          disabled={wa === 'asking'}
          icon={<StepNumber n={1} active />}
        />
      )}
      <Button
        label="Zu WhatsApp"
        variant={inWhatsApp ? 'primary' : 'secondary'}
        onPress={onOpenWhatsApp}
        disabled={!inWhatsApp}
        icon={
          <View style={styles.row2}>
            <StepNumber n={2} active={inWhatsApp} />
            <ChatCircle size={20} color={inWhatsApp ? colors.accentOn : colors.textPrimary} weight="bold" />
          </View>
        }
      />
      <View style={styles.row}>
        <Button
          label="Home"
          variant="secondary"
          onPress={onHome}
          icon={<House size={14} color={colors.textPrimary} weight="bold" />}
          style={styles.flex}
        />
        <Button
          label="Zum Pack"
          variant="secondary"
          onPress={onOpenPack}
          icon={<SquaresFour size={14} color={colors.textPrimary} weight="bold" />}
          style={styles.flex}
        />
      </View>
      {canDeleteOriginal && (
        <Button
          label={originalDeleted ? 'Original gelöscht' : 'Original löschen'}
          variant="text"
          height={40}
          onPress={onDeleteOriginal}
          disabled={originalDeleted}
          icon={
            originalDeleted ? (
              <Check size={14} color={colors.textSecondary} weight="bold" />
            ) : (
              <Trash size={14} color={colors.textSecondary} />
            )
          }
        />
      )}
    </>
  );
};

/** Round step number in front of a button label; orange-on-white when its step is up, grey otherwise. */
const StepNumber: React.FC<{ n: number; active: boolean }> = ({ n, active }) => {
  const { colors } = useTheme();
  return (
    <View style={[styles.num, { backgroundColor: active ? colors.accentOn : colors.handle }]}>
      <Text style={[styles.numText, { color: active ? colors.accent : colors.textSecondary }]}>{n}</Text>
    </View>
  );
};

/** Step 1 once WhatsApp has the pack: a green bar in the place of the button. */
const StepDone: React.FC<{ label: string }> = ({ label }) => {
  const { colors } = useTheme();
  return (
    <View style={[styles.done, { backgroundColor: colors.successSurface }]} accessibilityRole="text">
      <View style={[styles.num, { backgroundColor: colors.success }]}>
        <Check size={14} color={colors.accentOn} weight="bold" />
      </View>
      <Text style={[styles.doneText, { color: colors.success }]}>{label}</Text>
    </View>
  );
};

const STEP = 24;
const DONE_H = 52;

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: Space.sm, paddingTop: Space.sm },
  caption: { marginTop: Space.xs, fontFamily: Fonts.regular, fontSize: FontSize.md, textAlign: 'center' },
  num: { width: STEP, height: STEP, borderRadius: STEP / 2, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
  row2: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  done: {
    height: DONE_H,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  doneText: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  row: { flexDirection: 'row', gap: Space.sm },
  flex: { flex: 1 },
});
