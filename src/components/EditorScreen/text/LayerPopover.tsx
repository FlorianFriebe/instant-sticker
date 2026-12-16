/** Opens the quick layer actions next to the chip that was held in the editor. */
import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polygon } from 'react-native-svg';
import { CaretRight, Copy, Eye, EyeSlash, FrameCorners, Gauge, LinkSimple, LinkSimpleBreak, Lock, LockOpen, Sliders, Trash } from '../../../icons';
import { glide, type WindowRect } from '../../../motion';
import { useBackLayer } from '../../../navigation/useBackLayer';
import { useTheme } from '../../../ThemeContext';
import { Control, Elevation, FontSize, LayerLayout, MemeFonts, Motion, Radii, Space } from '../../../theme';
import type { MemeTextItem } from '../../../types';
import { isRatioLocked } from '../../CropCanvas/memeTextMath';
import { EditorButton, ScrubRuler } from '../../ui';
import { Text } from '../../ui/Text';
import { OPACITY_RULER } from '../editorOptions';
import { ScissorIcon } from '../ToolIcons';
import type { CanvasElement } from './elementList';

interface LayerPopoverProps {
  item: MemeTextItem;
  layer: Exclude<CanvasElement, { kind: 'line' }>;
  anchor: WindowRect | null;
  canCopy: boolean;
  onClose: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onPrecise: () => void;
  onChange: (change: Pick<MemeTextItem, 'hidden' | 'pinned' | 'opacity'>) => void;
  onToggleRatio: () => void;
  onToggleClip: () => void;
}

export function LayerPopover(props: LayerPopoverProps) {
  useBackLayer(true, props.onClose);
  return (
    <Modal transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={props.onClose}>
      <SafeAreaProvider>
        <GestureHandlerRootView style={styles.fill}>
          <LayerPopoverContent {...props} />
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </Modal>
  );
}

function LayerPopoverContent({
  item, layer, anchor, canCopy, onClose, onCopy, onDelete, onPrecise, onChange, onToggleRatio, onToggleClip,
}: LayerPopoverProps) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const [menuHeight, setMenuHeight] = useState(0);
  const progress = useSharedValue(0);
  useEffect(() => {
    if (menuHeight > 0) progress.set(glide(1));
  }, [menuHeight, progress]);
  const backdrop = useAnimatedStyle(() => ({ opacity: progress.get() * LayerLayout.backdropOpacity }));
  const card = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: interpolate(progress.get(), [0, 1], [Motion.dialogFromScale, 1]) }],
  }));
  const menuWidth = Math.min(LayerLayout.menuWidth, width - Space.lg * 2);
  const anchorCenter = anchor ? anchor.x + anchor.width / 2 : width / 2;
  const left = Math.max(Space.sm, Math.min(width - menuWidth - Space.sm, anchorCenter - menuWidth / 2));
  const above = Boolean(anchor && anchor.y - menuHeight - LayerLayout.arrowHeight >= top);
  const wantedTop = anchor ? (above ? anchor.y - menuHeight - LayerLayout.arrowHeight : anchor.y + anchor.height + LayerLayout.arrowHeight) : (height - menuHeight) / 2;
  const menuTop = Math.max(top, Math.min(height - bottom - menuHeight, wantedTop));
  const arrowLeft = Math.min(menuWidth - LayerLayout.arrowWidth - Radii.sm, Math.max(Radii.sm, anchorCenter - left - LayerLayout.arrowWidth / 2));
  const ratio = isRatioLocked(item);
  const Visibility = item.hidden ? EyeSlash : Eye;
  const Pin = item.pinned ? Lock : LockOpen;
  const Chain = ratio ? LinkSimple : LinkSimpleBreak;
  const action = { fontSize: FontSize.tiny };
  return (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, backdrop]} />
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Ebenenmenü schließen" />
      {anchor ? (
        <Animated.View pointerEvents="none" accessible={false} style={[styles.lifted, card, { left: anchor.x, top: anchor.y, width: anchor.width, height: anchor.height }, { backgroundColor: colors.card, borderColor: colors.selection }]}>
          {layer.kind === 'image' ? (
            <Image source={{ uri: layer.uri }} resizeMode="contain" style={styles.thumbnail} />
          ) : (
            <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: layer.kind === 'text' ? MemeFonts[layer.font ?? 'meme'] : undefined }}>
              {layer.kind === 'text' ? `${layer.num}  ${layer.label}` : layer.label}
            </Text>
          )}
        </Animated.View>
      ) : null}
      <Animated.View
        onLayout={({ nativeEvent }) => setMenuHeight(nativeEvent.layout.height)}
        style={[styles.menu, card, { top: menuTop, left, width: menuWidth, backgroundColor: colors.card }]}
        accessibilityViewIsModal
      >
        {anchor && menuTop === wantedTop ? (
          <Svg width={LayerLayout.arrowWidth} height={LayerLayout.arrowHeight} viewBox="0 0 18 10"
            style={[styles.arrow, { left: arrowLeft, top: above ? menuHeight : -LayerLayout.arrowHeight }]}>
            <Polygon points={above ? '0,0 18,0 9,10' : '0,10 18,10 9,0'} fill={colors.card} />
          </Svg>
        ) : null}
        <View style={styles.actions}>
          <EditorButton stacked grow={false} label="Kopie" disabled={!canCopy} onPress={onCopy}
            style={styles.action} labelStyle={action} icon={(c) => <Copy size={15} color={c} />} />
          <EditorButton stacked grow={false} label="Ausblenden" role="switch" selected={item.hidden === true} onPress={() => onChange({ hidden: !item.hidden })}
            style={styles.action} labelStyle={action} icon={(c) => <Visibility size={15} color={c} />} />
          <EditorButton stacked grow={false} label="Sperren" role="switch" selected={item.pinned === true} onPress={() => onChange({ pinned: !item.pinned })}
            style={styles.action} labelStyle={action} icon={(c) => <Pin size={15} color={c} />} />
          <EditorButton stacked grow={false} label="Löschen" onPress={onDelete}
            style={styles.action} labelStyle={[action, { color: colors.danger }]} icon={() => <Trash size={15} color={colors.danger} />} />
        </View>
        <EditorButton label="Genau anpassen" onPress={onPrecise} style={styles.nav}
          icon={(c) => <><Sliders size={16} color={c} /><CaretRight size={14} color={c} style={styles.caret} /></>} />
        <EditorButton
          label={ratio ? 'Seitenverhältnis halten' : 'Seitenverhältnis frei'}
          role="switch" selected={ratio} onPress={onToggleRatio}
          style={[styles.nav, { backgroundColor: ratio ? colors.accentSurface : colors.card }]}
          labelStyle={ratio ? { color: colors.selection } : { color: colors.textPrimary }}
          icon={() => <Chain size={16} color={ratio ? colors.selection : colors.textPrimary} />}
        />
        <EditorButton
          label={item.clip ? 'Am Bildrand abschneiden' : 'Ganz zeigen'}
          role="switch" selected={item.clip === true} onPress={onToggleClip}
          style={[styles.nav, { backgroundColor: item.clip ? colors.accentSurface : colors.card }]}
          labelStyle={{ color: item.clip ? colors.selection : colors.textPrimary }}
          icon={() => item.clip ? <ScissorIcon size={16} color={colors.selection} /> : <FrameCorners size={16} color={colors.textPrimary} />}
        />
        <View style={styles.opacity}>
          <Gauge size={16} color={colors.textSecondary} />
          <ScrubRuler compact {...OPACITY_RULER} resetValue={OPACITY_RULER.reset}
            compactHeight={LayerLayout.rulerHeight} compactValueWidth={LayerLayout.rulerValueWidth} compactRadius={Radii.sm}
            accessibilityLabel="Deckkraft" value={Math.round((item.opacity ?? 1) * 100)}
            onChange={(v) => onChange({ opacity: v / 100 })} format={(v) => `${v} %`} />
        </View>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { backgroundColor: LayerLayout.backdropColor },
  menu: { position: 'absolute', borderRadius: Radii.lg, padding: LayerLayout.gap, gap: Space.xs, boxShadow: Elevation.layerMenu },
  arrow: { position: 'absolute' },
  actions: { flexDirection: 'row', gap: Space.xs },
  action: { height: LayerLayout.actionHeight, paddingHorizontal: Space.xs, flexGrow: 1, flexShrink: 1 },
  nav: { flex: 0, height: Control.chipHeight, justifyContent: 'flex-start', paddingHorizontal: Space.sm },
  caret: { position: 'absolute', right: Space.sm },
  opacity: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingHorizontal: Space.xs },
  lifted: {
    position: 'absolute', alignItems: 'center', justifyContent: 'center', borderRadius: Radii.control,
    borderWidth: 2, paddingHorizontal: Space.xs, boxShadow: Elevation.layerLift,
  },
  thumbnail: { width: Space.xl, height: Space.xl, borderRadius: Radii.swatch },
});
