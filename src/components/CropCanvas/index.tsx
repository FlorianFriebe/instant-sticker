import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Colors, Radii } from '../../theme';
import type {
  BrushStroke,
  MemeTextBox,
  MemeTextStyle,
  AspectLock,
  BorderStyle,
  LoadedMedia,
  NormalizedCrop,
} from '../../types';
import { BrushLayer } from './BrushLayer';
import { CropFramePreview } from './CropFramePreview';
import { CropHandles } from './CropHandles';
import { CropMasks } from './CropMasks';
import { MemeTextLayer, type MemeTextField } from './MemeTextLayer';
import { SubjectOutline } from './SubjectOutline';
import { ZoomHud } from './ZoomHud';
import { useCropGestures } from './useCropGestures';

export { fitCropToAspectLock, getTargetPixelRatio } from './cropMath';
export type { MemeTextField } from './MemeTextLayer';

interface CropCanvasProps {
  media: LoadedMedia;
  crop: NormalizedCrop;
  aspectLock: AspectLock;
  onCommitCrop: (next: NormalizedCrop) => void;
  cornerRadiusRatio: number;
  borderStyle: BorderStyle;
  borderWidthPx: number;
  topText?: string;
  bottomText?: string;
  topBox: MemeTextBox;
  bottomBox: MemeTextBox;
  /** Text mode: texts get frames and can be dragged and resized. */
  textEditing?: boolean;
  onChangeTextBox: (field: MemeTextField, box: MemeTextBox) => void;
  /** Used when `borderStyle` is 'custom'. */
  borderColor?: string;
  textStyle: MemeTextStyle;
  /** Still images: show this cut-out PNG instead of the media. */
  cutoutUri?: string | null;
  /** Outline around the cut-out; radius is in 512-sticker pixels. */
  subjectOutline?: { color: string; radius512: number } | null;
  /** "Freistellen" brush: when set, touches paint instead of cropping. */
  brush?: {
    size: number;
    erase: boolean;
    pendingStrokes: BrushStroke[];
    onStroke: (stroke: BrushStroke) => void;
  } | null;
  videoRenderer?: (frameStyle: {
    width: number;
    height: number;
    left: number;
    top: number;
  }) => React.ReactNode;
}

export const CropCanvas: React.FC<CropCanvasProps> = ({
  media,
  crop,
  aspectLock,
  onCommitCrop,
  cornerRadiusRatio,
  borderStyle,
  borderWidthPx,
  topText = '',
  bottomText = '',
  topBox,
  bottomBox,
  textEditing = false,
  onChangeTextBox,
  borderColor = '#FFFFFF',
  textStyle,
  cutoutUri = null,
  subjectOutline = null,
  brush = null,
  videoRenderer,
}) => {
  const {
    onLayout,
    imgBox,
    activeCrop,
    viewZoom,
    zoomToCrop,
    resetZoom,
    responderProps,
  } = useCropGestures({ media, crop, aspectLock, onCommitCrop });

  const cropPx = {
    left: imgBox.left + activeCrop.x * imgBox.width,
    top: imgBox.top + activeCrop.y * imgBox.height,
    width: activeCrop.width * imgBox.width,
    height: activeCrop.height * imgBox.height,
  };

  // Screen size of one 512-sticker pixel, as used for the border preview.
  const stickerPx = Math.max(1, cropPx.width, cropPx.height) / 512;

  const pixelW = Math.round(activeCrop.width * media.width);
  const pixelH = Math.round(activeCrop.height * media.height);

  return (
    <View style={styles.root} onLayout={onLayout}>
      {imgBox.width > 0 && imgBox.height > 0 && (
        <>
          {media.kind === 'video' && videoRenderer ? (
            videoRenderer(imgBox)
          ) : (
            <>
              {cutoutUri && subjectOutline ? (
                <SubjectOutline
                  uri={cutoutUri}
                  imgBox={imgBox}
                  radius={subjectOutline.radius512 * stickerPx}
                  color={subjectOutline.color}
                />
              ) : null}
              <Image
                source={{ uri: cutoutUri ?? media.uri }}
                style={[
                  styles.media,
                  {
                    left: imgBox.left,
                    top: imgBox.top,
                    width: imgBox.width,
                    height: imgBox.height,
                  },
                ]}
                resizeMode="stretch"
              />
            </>
          )}

          <CropMasks imgBox={imgBox} cropPx={cropPx} />

          <CropFramePreview
            cropPx={cropPx}
            cornerRadiusRatio={cornerRadiusRatio}
            borderStyle={borderStyle}
            borderWidthPx={borderWidthPx}
            borderColor={borderColor}
          />

          <CropHandles cropPx={cropPx} />

          {/* Full Gesture Touch Capture Layer (1-finger crop/pan + 2-finger image zoom) */}
          <View style={StyleSheet.absoluteFill} {...responderProps} />

          {/* Above the crop gestures so the texts can be grabbed in text mode. */}
          <MemeTextLayer
            cropPx={cropPx}
            topText={topText}
            bottomText={bottomText}
            topBox={topBox}
            bottomBox={bottomBox}
            textStyle={textStyle}
            editing={textEditing}
            onChangeBox={onChangeTextBox}
          />

          {brush ? (
            <BrushLayer
              imgBox={imgBox}
              brushSize={brush.size}
              erase={brush.erase}
              pendingStrokes={brush.pendingStrokes}
              onStroke={brush.onStroke}
            />
          ) : null}

          <ZoomHud
            aspectLock={aspectLock}
            pixelW={pixelW}
            pixelH={pixelH}
            zoom={viewZoom}
            onZoomToCrop={zoomToCrop}
            onResetZoom={resetZoom}
          />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.canvasBg,
    borderRadius: Radii.card,
    overflow: 'hidden',
    position: 'relative',
  },
  media: {
    position: 'absolute',
  },
});
