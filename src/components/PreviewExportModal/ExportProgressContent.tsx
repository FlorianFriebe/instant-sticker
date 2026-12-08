import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Space } from '../../theme';
import { Button } from '../ui';
import { ProgressRing } from './ProgressRing';
import { StickerFrames } from './StickerFrames';
import { progressText, useExportProgress } from './useExportProgress';

const RING = 216;
const ART = 170;
/** Without progress events (static stickers) the ring glides to here while saving. */
const STATIC_TARGET = 0.9;

interface ExportProgressContentProps {
  isAnimated: boolean;
  frames: string[];
  activeFrameIdx: number;
  /** Shown for animated stickers only: static ones are done in a moment. */
  onCancel: () => void;
}

/** Step 1 of the save sheet: the sticker inside a ring that shows real progress. */
export const ExportProgressContent: React.FC<ExportProgressContentProps> = ({ isAnimated, frames, activeFrameIdx, onCancel }) => {
  const { colors } = useTheme();
  const progress = useExportProgress();
  const value = progress?.fraction ?? (isAnimated ? 0 : STATIC_TARGET);
  const duration = progress ? Motion.progressStepMs : Motion.minProgressMs;
  return (
    <View style={styles.box}>
      <ProgressRing size={RING} progress={value} durationMs={duration}>
        <StickerFrames frames={frames} activeFrameIdx={activeFrameIdx} size={ART} />
      </ProgressRing>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Sticker wird erstellt …</Text>
      <Text style={[styles.sub, { color: colors.textSecondary }]}>{progressText(progress, isAnimated)}</Text>
      {isAnimated && (
        <>
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            Du kannst die App verlassen, wir melden uns, wenn er fertig ist.
          </Text>
          <Button label="Abbrechen" variant="secondary" onPress={onCancel} style={styles.cancel} />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: Space.sm, paddingVertical: Space.sm },
  title: { marginTop: Space.sm, fontFamily: Fonts.bold, fontSize: FontSize.title },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.body },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center', paddingHorizontal: Space.lg },
  cancel: { alignSelf: 'stretch', marginTop: Space.sm },
});
