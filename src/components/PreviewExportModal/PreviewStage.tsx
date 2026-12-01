import React from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';

interface PreviewStageProps {
  frames: string[];
  /** From useFrameLoop. */
  activeFrameIdx: number;
  loading: boolean;
  isAnimated: boolean;
}

/**
 * Large 512×512 preview. Animated stickers loop by stacking all frames and
 * toggling opacity, which avoids image reload flicker.
 */
export const PreviewStage: React.FC<PreviewStageProps> = ({
  frames,
  activeFrameIdx,
  loading,
  isAnimated,
}) => {
  return (
    <View style={styles.stage}>
      {loading || frames.length === 0 ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={Colors.accent} size="large" />
          {isAnimated && (
            <Text style={styles.loadingText}>Rendere animierte Vorschau…</Text>
          )}
        </View>
      ) : (
        <View style={styles.previewStack}>
          {frames.map((uri, i) => (
            <Image
              key={`${uri}_${i}`}
              source={{ uri }}
              fadeDuration={0}
              style={[
                styles.previewImg,
                styles.previewLayer,
                { opacity: i === activeFrameIdx ? 1 : 0 },
              ]}
              resizeMode="contain"
            />
          ))}
        </View>
      )}
      <View style={styles.specTag}>
        <Text style={styles.specTagText}>
          512×512 WebP · {isAnimated ? 'Animiert ≤500 KB' : 'Statisch ≤100 KB'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  stage: {
    height: 256,
    borderRadius: Radii.lg,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    padding: 14,
  },
  previewStack: {
    width: 212,
    height: 212,
    position: 'relative',
  },
  previewImg: {
    width: 212,
    height: 212,
  },
  previewLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  loadingWrap: {
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  specTag: {
    position: 'absolute',
    bottom: 8,
    right: 10,
    backgroundColor: Colors.surface,
    paddingHorizontal: Space.sm,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  specTagText: {
    color: Colors.textSecondary,
    fontSize: FontSize.tiny,
    fontWeight: FontWeight.semibold,
  },
});
