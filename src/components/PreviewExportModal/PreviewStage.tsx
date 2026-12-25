/** Large sticker preview that grows into the free space (freestanding preview of a cutout). */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { previewStageSize } from './previewStageMath';
import { StickerStage } from './StickerStage';

interface PreviewStageProps {
  frames: string[];
  /** From useFrameLoop. */
  activeFrameIdx: number;
  loading: boolean;
  isAnimated: boolean;
}

/** Sticker inside the stage. */
const STICKER_RATIO = 0.85;

export const PreviewStage: React.FC<PreviewStageProps> = (props) => {
  const { colors } = useTheme();
  const [area, setArea] = useState({ width: 0, height: 0 });
  const size = previewStageSize(area.width, area.height);
  return (
    <View style={styles.wrap} onLayout={(e) => setArea(e.nativeEvent.layout)}>
      {size > 0 && <StickerStage {...props} size={size} stickerRatio={STICKER_RATIO} backgroundColor={colors.segment} />}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
