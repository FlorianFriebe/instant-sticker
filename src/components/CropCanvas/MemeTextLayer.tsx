import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import type { CornerRadii, MemeTextBox, MemeTextItem, MemeTextLayout } from '../../types';
import type { LayerDraft } from './useLayerGesture';
import { DraggableText, type Guides } from './DraggableText';
import { resolveRadii, roundedStyle, scaleRadii } from '../EditorScreen/crop/cornerRoundingMath';
import type { Box } from './cropMath';
import { estimateTextLayout, hasContent, textLayoutSize } from './memeTextMath';
import { isTextAnimated } from './textAnimMath';
import { TextContent } from './TextContent';
import { useTextAnimClock } from './useTextAnimClock';

interface MemeTextLayerProps {
  cropPx: Box;
  draft: LayerDraft;
  /** Rounding of the picture (share of the shorter side): layers with the scissor are cut there. */
  cornerRadiusRatio: number;
  cornerRadii?: CornerRadii;
  texts: MemeTextItem[];
  /** Native layouts by text id; missing ones are estimated. */
  layouts: Record<string, MemeTextLayout>;
  selectedId: string | null;
  /** Text mode: texts can be selected, moved, stretched and pinched. */
  editing: boolean;
  onSelect: (id: string) => void;
  /** Double tap: open the keyboard for this text. */
  onEdit: (id: string) => void;
  onChangeBox: (id: string, box: MemeTextBox) => void;
  /** "Entzerren": the text fills its box again without distortion. */
  onToggleLock: (id: string) => void;
  /**
   * "Stift" tab (#309): draws nothing and only lets the selected layer be moved, so the pen
   * keeps every other touch.
   */
  touchOnly?: boolean;
}

/** Neighbours with the same scissor setting, in draw order: each run is cut in its own frame. */
function runs(list: MemeTextItem[]): MemeTextItem[][] {
  const out: MemeTextItem[][] = [];
  for (const item of list) {
    const last = out[out.length - 1];
    if (last && !!last[0]!.clip === !!item.clip) last.push(item);
    else out.push([item]);
  }
  return out;
}

/** Position (dp) of a 1-dp help line at `at` (fraction), kept inside the picture at its edges. */
const guideAt = (at: number, size: number) => Math.min(size - 1, Math.max(0, at * size - 0.5));

/** Text outside the sticker: shown faintly in text mode, cut off in the sticker. */
const GHOST_OPACITY = 0.35;

/**
 * All meme texts over the crop. Each is drawn cut off as the sticker cuts it: with the
 * scissor at the picture's (rounded) edge, without it at the square sticker around the
 * picture. In text mode the parts outside show faintly and each text can be selected,
 * moved, stretched with its handles and pinched with two fingers.
 */
export const MemeTextLayer: React.FC<MemeTextLayerProps> = ({
  cropPx,
  draft,
  cornerRadiusRatio,
  cornerRadii,
  texts,
  layouts,
  selectedId,
  editing,
  onSelect,
  onEdit,
  onChangeBox,
  onToggleLock,
  touchOnly = false,
}) => {
  const { colors } = useTheme();
  const [guides, setGuides] = useState<Guides | null>(null);
  const [touching, setTouching] = useState(false);
  const moving = texts.some((t) => isTextAnimated(t.style.anim) && hasContent(t));
  // The effects loop like in the sticker and pause while a finger is on a text.
  const progress = useTextAnimClock(moving && !touching);
  const aspect = cropPx.width / Math.max(1, cropPx.height);
  const diagonal = Math.hypot(cropPx.width, cropPx.height) * 2;
  const frame = { left: cropPx.left, top: cropPx.top, width: cropPx.width, height: cropPx.height };
  const layoutOf = (item: MemeTextItem) =>
    layouts[item.id] ??
    estimateTextLayout(item.text, item.style.caps, { ...item.box, ...textLayoutSize(item) }, aspect);
  // The sticker is the square around the picture: unclipped layers are cut off only there.
  const side = Math.max(cropPx.width, cropPx.height);
  const square = { left: (cropPx.width - side) / 2, top: (cropPx.height - side) / 2, width: side, height: side };
  const radii = scaleRadii(resolveRadii(cornerRadiusRatio, cornerRadii), Math.min(cropPx.width, cropPx.height));
  const content = (list: MemeTextItem[]) =>
    list.map((item) => (
      <TextContent
        key={item.id}
        item={item}
        draft={draft}
        layout={layoutOf(item)}
        cropW={cropPx.width}
        cropH={cropPx.height}
        progress={progress}
      />
    ));
  return (
    <>
      {editing && !touchOnly ? (
        <View pointerEvents="none" style={[styles.layer, frame, { opacity: GHOST_OPACITY }]}>
          {content(texts)}
        </View>
      ) : null}
      {touchOnly ? null : (
        <View pointerEvents="none" style={[styles.layer, frame]}>
          {/* Strip order = draw order (#307): unclipped runs are cut at the sticker square, clipped ones at the picture. */}
          {runs(texts).map((run) =>
            run[0]!.clip ? (
              <View key={run[0]!.id} style={[styles.layer, styles.clip, styles.fill, roundedStyle(radii)]}>
                {content(run)}
              </View>
            ) : (
              <View key={run[0]!.id} style={[styles.layer, styles.clip, square]}>
                <View style={[styles.layer, { left: -square.left, top: -square.top, width: cropPx.width, height: cropPx.height }]}>
                  {content(run)}
                </View>
              </View>
            )
          )}
        </View>
      )}
      {editing ? (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          {texts.map((item) => {
            const selected = item.id === selectedId;
            if ((!hasContent(item) || item.hidden) && !selected) return null;
            if (touchOnly && !selected) return null;
            return (
              <DraggableText
                key={item.id}
                item={item}
                draft={draft}
                cropLeft={cropPx.left}
                cropTop={cropPx.top}
                cropW={cropPx.width}
                cropH={cropPx.height}
                others={texts.filter((t) => t.id !== item.id && hasContent(t)).map((t) => t.box)}
                selected={selected}
                onSelect={() => onSelect(item.id)}
                onEdit={() => onEdit(item.id)}
                onChange={(box) => onChangeBox(item.id, box)}
                onToggleLock={() => onToggleLock(item.id)}
                onGuides={setGuides}
                onTouch={setTouching}
              />
            );
          })}
        </View>
      ) : null}
      {editing && guides ? (
        <View pointerEvents="none" style={[styles.layer, styles.clip, frame]}>
          {guides.x.map((x) => (
            <View
              key={`x${x}`}
              style={[styles.guideV, { backgroundColor: colors.accent, left: guideAt(x, cropPx.width) }]}
            />
          ))}
          {guides.y.map((y) => (
            <View
              key={`y${y}`}
              style={[styles.guideH, { backgroundColor: colors.accent, top: guideAt(y, cropPx.height) }]}
            />
          ))}
          {guides.angle ? (
            <View
              style={[
                styles.guideAngle,
                {
                  backgroundColor: colors.accent,
                  width: diagonal,
                  left: guides.angle.x * cropPx.width - diagonal / 2,
                  top: guides.angle.y * cropPx.height,
                  transform: [{ rotate: `${guides.angle.deg}deg` }],
                },
              ]}
            />
          ) : null}
        </View>
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  layer: { position: 'absolute' },
  clip: { overflow: 'hidden' },
  fill: { left: 0, top: 0, right: 0, bottom: 0 },
  guideV: { position: 'absolute', top: 0, bottom: 0, width: 1 },
  guideH: { position: 'absolute', left: 0, right: 0, height: 1 },
  guideAngle: { position: 'absolute', height: 1, marginTop: -0.5 },
});
