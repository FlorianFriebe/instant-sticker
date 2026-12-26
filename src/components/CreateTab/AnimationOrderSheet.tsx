/** "Animation erstellen" sheet: the picked photos as a numbered strip, reorderable, before the slideshow is built. */
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import type { GalleryMediaItem } from '../../types';
import { BottomSheet, Button, SheetModal } from '../ui';
import { Text } from '../ui/Text';
import { moveById, moveByOffset, orderBlockedHint } from './animationOrder';
import { OrderThumb } from './OrderThumb';

interface AnimationOrderSheetProps {
  visible: boolean;
  /** Picked photos in the order the animation will use. */
  items: GalleryMediaItem[];
  /** The animation is being built. */
  busy: boolean;
  /** New order as ids (the gallery selection takes it over). */
  onChangeOrder: (ids: string[]) => void;
  onRemove: (id: string) => void;
  /** "Zurück", backdrop, back button: the selection and its order stay. */
  onClose: () => void;
  onConfirm: () => void;
}

export const AnimationOrderSheet: React.FC<AnimationOrderSheetProps> = ({ visible, ...rest }) => (
  <SheetModal visible={visible} onClose={rest.onClose}>
    {visible ? <SheetBody {...rest} /> : null}
  </SheetModal>
);

function SheetBody({ items, busy, onChangeOrder, onRemove, onClose, onConfirm }: Omit<AnimationOrderSheetProps, 'visible'>) {
  const { colors } = useTheme();
  const [dragging, setDragging] = useState(false);
  const ids = items.map((it) => it.id);
  const hint = orderBlockedHint(items.length);
  return (
    <BottomSheet onDismiss={onClose}>
      <View style={styles.head}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Animation erstellen</Text>
        <Text style={[styles.count, { color: colors.textSecondary }]}>{items.length} Fotos</Text>
      </View>
      <Text style={[styles.info, { color: colors.textSecondary }]}>{hint ?? 'Fotos in dieser Reihenfolge'}</Text>
      <ScrollView horizontal scrollEnabled={!dragging} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
        {items.map((it, i) => (
          <OrderThumb
            key={it.id}
            uri={it.uri}
            index={i}
            count={items.length}
            onLift={() => setDragging(true)}
            onRelease={() => setDragging(false)}
            onDrop={(to) => onChangeOrder(moveById(ids, it.id, to))}
            onMove={(delta) => onChangeOrder(moveByOffset(ids, it.id, delta))}
            onRemove={() => onRemove(it.id)}
          />
        ))}
      </ScrollView>
      <View style={styles.buttons}>
        <Button label="Zurück" variant="secondary" onPress={onClose} style={styles.flex} />
        <Button label="Animation erstellen" onPress={onConfirm} loading={busy} disabled={hint !== null} style={styles.flex} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  count: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  info: { fontFamily: Fonts.medium, fontSize: FontSize.md },
  strip: { gap: Space.sm, paddingVertical: Space.xs },
  buttons: { flexDirection: 'row', gap: Space.sm, marginTop: Space.xs },
  flex: { flex: 1 },
});
