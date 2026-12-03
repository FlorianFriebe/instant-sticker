import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { StickerFrames } from './StickerFrames';

interface PreviewStageProps {
  frames: string[];
  /** From useFrameLoop. */
  activeFrameIdx: number;
  loading: boolean;
  isAnimated: boolean;
}

/** Stage size limits (dp); in between it fills the free space above the sheet. */
const STAGE_MIN = 200;
const STAGE_MAX = 420;
/** Sticker inside the stage, as before (212 in 250). */
const STICKER_RATIO = 0.85;
/** Room kept for the info pills under the stage. */
const PILLS_SPACE = 44;

/** Large 512×512 preview with two info pills underneath; grows into the free space. */
export const PreviewStage: React.FC<PreviewStageProps> = ({
  frames,
  activeFrameIdx,
  loading,
  isAnimated,
}) => {
  const { colors } = useTheme();
  const pill = [styles.pill, { backgroundColor: colors.card }];
  const pillText = [styles.pillText, { color: colors.textPrimary }];
  const [area, setArea] = useState({ width: 0, height: 0 });
  const stage = Math.round(
    Math.min(STAGE_MAX, Math.max(STAGE_MIN, Math.min(area.width - 2 * Space.lg, area.height - PILLS_SPACE - Space.lg)))
  );
  return (
    <View style={styles.wrap} onLayout={(e) => setArea(e.nativeEvent.layout)}>
      <View style={[styles.stage, { width: stage, height: stage, backgroundColor: colors.segment }]}>
        {loading || frames.length === 0 ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={colors.accent} size="large" />
            {isAnimated && (
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Rendere Vorschau…
              </Text>
            )}
          </View>
        ) : (
          <StickerFrames frames={frames} activeFrameIdx={activeFrameIdx} size={Math.round(stage * STICKER_RATIO)} />
        )}
      </View>
      <View style={styles.pills}>
        <View style={pill}>
          <Text style={pillText}>{isAnimated ? '▶ Animiert' : 'Statisch'}</Text>
        </View>
        <View style={pill}>
          <Text style={pillText}>
            512×512 WebP · {isAnimated ? '≤500 KB' : '≤100 KB'}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm + 2,
  },
  stage: {
    borderRadius: Radii.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingWrap: {
    alignItems: 'center',
    gap: Space.sm + 2,
  },
  loadingText: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.sm,
  },
  pills: {
    flexDirection: 'row',
    gap: Space.xs + 2,
  },
  pill: {
    paddingHorizontal: Space.sm + 2,
    paddingVertical: Space.xs,
    borderRadius: Radii.pill,
  },
  pillText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
});
