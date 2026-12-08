import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../ThemeContext";
import type { MemeTextBox, MemeTextItem, MemeTextLayout } from "../../types";
import { DraggableText, type Guides } from "./DraggableText";
import type { Box } from "./cropMath";
import { estimateTextLayout, hasContent, textLayoutSize } from "./memeTextMath";
import { isTextAnimated } from "./textAnimMath";
import { TextContent } from "./TextContent";
import { useTextAnimClock } from "./useTextAnimClock";

interface MemeTextLayerProps {
  cropPx: Box;
  /** Rounding of the picture (share of the shorter side): layers with the scissor are cut there. */
  cornerRadiusRatio: number;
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
}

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
  cornerRadiusRatio,
  texts,
  layouts,
  selectedId,
  editing,
  onSelect,
  onEdit,
  onChangeBox,
  onToggleLock,
}) => {
  const { colors } = useTheme();
  const [guides, setGuides] = useState<Guides | null>(null);
  const [touching, setTouching] = useState(false);
  const moving = texts.some(
    (t) => isTextAnimated(t.style.anim) && hasContent(t),
  );
  // The effects loop like in the sticker and pause while a finger is on a text.
  const progress = useTextAnimClock(moving && !touching);
  const aspect = cropPx.width / Math.max(1, cropPx.height);
  const diagonal = Math.hypot(cropPx.width, cropPx.height) * 2;
  const frame = {
    left: cropPx.left,
    top: cropPx.top,
    width: cropPx.width,
    height: cropPx.height,
  };
  const layoutOf = (item: MemeTextItem) =>
    layouts[item.id] ??
    estimateTextLayout(
      item.text,
      item.style.caps,
      { ...item.box, ...textLayoutSize(item) },
      aspect,
    );
  // The sticker is the square around the picture: unclipped layers are cut off only there.
  const side = Math.max(cropPx.width, cropPx.height);
  const square = {
    left: (cropPx.width - side) / 2,
    top: (cropPx.height - side) / 2,
    width: side,
    height: side,
  };
  const radius = Math.min(cropPx.width, cropPx.height) * cornerRadiusRatio;
  const content = (list: MemeTextItem[]) =>
    list.map((item) => (
      <TextContent
        key={item.id}
        item={item}
        layout={layoutOf(item)}
        cropW={cropPx.width}
        cropH={cropPx.height}
        progress={progress}
      />
    ));
  const whole = texts.filter((t) => !t.clip);
  const clipped = texts.filter((t) => t.clip);
  return (
    <>
      {editing ? (
        <View
          pointerEvents="none"
          style={[styles.layer, frame, { opacity: GHOST_OPACITY }]}
        >
          {content(texts)}
        </View>
      ) : null}
      <View pointerEvents="none" style={[styles.layer, frame]}>
        {/* Unclipped layers: frame of the whole sticker square, texts still placed in the picture. */}
        {whole.length > 0 ? (
          <View style={[styles.layer, styles.clip, square]}>
            <View
              style={[
                styles.layer,
                {
                  left: -square.left,
                  top: -square.top,
                  width: cropPx.width,
                  height: cropPx.height,
                },
              ]}
            >
              {content(whole)}
            </View>
          </View>
        ) : null}
        {clipped.length > 0 ? (
          <View
            style={[
              styles.layer,
              styles.clip,
              styles.fill,
              { borderRadius: radius },
            ]}
          >
            {content(clipped)}
          </View>
        ) : null}
      </View>
      {editing ? (
        <View pointerEvents="box-none" style={[styles.layer, frame]}>
          {texts.map((item) => {
            const selected = item.id === selectedId;
            if (!hasContent(item) && !selected) return null;
            return (
              <DraggableText
                key={item.id}
                item={item}
                cropW={cropPx.width}
                cropH={cropPx.height}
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
          {guides.midX ? (
            <View style={[styles.guideV, { backgroundColor: colors.accent }]} />
          ) : null}
          {guides.midY ? (
            <View style={[styles.guideH, { backgroundColor: colors.accent }]} />
          ) : null}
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
  layer: { position: "absolute" },
  clip: { overflow: "hidden" },
  fill: { left: 0, top: 0, right: 0, bottom: 0 },
  guideV: {
    position: "absolute",
    left: "50%",
    top: 0,
    bottom: 0,
    width: 1,
    marginLeft: -0.5,
  },
  guideH: {
    position: "absolute",
    top: "50%",
    left: 0,
    right: 0,
    height: 1,
    marginTop: -0.5,
  },
  guideAngle: { position: "absolute", height: 1, marginTop: -0.5 },
});
