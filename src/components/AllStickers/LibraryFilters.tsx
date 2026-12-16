/** A horizontally scrollable, softly clipped row of sticker-library filters. */
import { useEffect, useId, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { PressableScale, usePagerGesture } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space, StickerLibraryLayout } from '../../theme';
import { Text } from '../ui/Text';
import { STICKER_FILTERS, type StickerFilter } from './allStickers';

interface LibraryFiltersProps {
  filter: StickerFilter;
  hasDuplicates: boolean;
  onSelect: (filter: StickerFilter) => void;
}

export function LibraryFilters({ filter, hasDuplicates, onSelect }: LibraryFiltersProps) {
  const { colors } = useTheme();
  const pager = usePagerGesture();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [offset, setOffset] = useState(0);
  const [content, setContent] = useState(0);
  const [viewport, setViewport] = useState(0);
  const id = `library-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  useEffect(() => {
    if (filter === 'duplicates' && viewport > 0 && content > viewport) {
      scroll.current?.scrollToEnd({ animated: true });
    }
  }, [content, filter, viewport]);
  return (
    <View style={styles.root} onLayout={({ nativeEvent }) => setViewport(nativeEvent.layout.width)}>
      <ScrollView
        ref={scroll}
        horizontal
        block={pager}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.chips}
        onContentSizeChange={setContent}
        onScroll={({ nativeEvent }) => setOffset(nativeEvent.contentOffset.x)}
        scrollEventThrottle={32}
      >
        {STICKER_FILTERS.map(({ id: key, label }) => {
          if (key === 'duplicates' && !hasDuplicates) return null;
          const selected = filter === key;
          return (
            <PressableScale key={key} accessibilityRole="button" accessibilityState={{ selected }}
              onPress={() => onSelect(key)}
              style={[styles.chip, { backgroundColor: selected ? colors.controlOn : colors.card }]}
            >
              <Text numberOfLines={1} style={[styles.label, { color: selected ? colors.controlOnText : colors.textPrimary }]}>{label}</Text>
            </PressableScale>
          );
        })}
      </ScrollView>
      {([offset > 1, offset + viewport < content - 1] as const).map((visible, side) => visible && (
        <Svg key={side} pointerEvents="none" style={[styles.fade, side === 0 ? styles.left : styles.right]} width={Space.lg} height={StickerLibraryLayout.filterHeight}>
          <Defs><LinearGradient id={`${id}-${side}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0" stopColor={colors.bg} stopOpacity={side === 0 ? 1 : 0} />
            <Stop offset="1" stopColor={colors.bg} stopOpacity={side === 0 ? 0 : 1} />
          </LinearGradient></Defs>
          <Rect width="100%" height="100%" fill={`url(#${id}-${side})`} />
        </Svg>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { marginHorizontal: -Space.lg },
  chips: { alignItems: 'center', gap: Space.sm, paddingHorizontal: Space.lg },
  chip: { height: StickerLibraryLayout.filterHeight, borderRadius: Radii.pill, justifyContent: 'center', paddingHorizontal: Space.md },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  fade: { position: 'absolute', top: 0 },
  left: { left: 0 },
  right: { right: 0 },
});
