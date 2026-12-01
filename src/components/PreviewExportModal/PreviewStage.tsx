import React from 'react';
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

const STAGE = 250;
const STICKER = 212;

/** Large 512×512 preview with two info pills underneath. */
export const PreviewStage: React.FC<PreviewStageProps> = ({
  frames,
  activeFrameIdx,
  loading,
  isAnimated,
}) => {
  const { colors } = useTheme();
  const pill = [styles.pill, { backgroundColor: colors.card }];
  const pillText = [styles.pillText, { color: colors.textPrimary }];
  return (
    <View style={styles.wrap}>
      <View style={[styles.stage, { backgroundColor: colors.segment }]}>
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
          <StickerFrames frames={frames} activeFrameIdx={activeFrameIdx} size={STICKER} />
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
    alignItems: 'center',
    gap: Space.sm + 2,
  },
  stage: {
    width: STAGE,
    height: STAGE,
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
