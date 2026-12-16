/** "Text → Sticker": the emoji or picture grid, with Emoji | Galerie | Eigene Sticker in the bar below (keyboard style). */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Images, Smiley, Sticker } from '../../../icons';
import { Control } from '../../../theme';
import { EditorButton } from '../../ui';
import { barStyles, StickerBar } from './StickerBar';
import { PictureGrid } from './PictureGrid';
import { StickerSearch } from './StickerSearch';
import { usePictureSources, type PictureSource } from './usePictureSources';

interface StickerSourcesProps {
  canAdd: boolean;
  onAddEmoji: (emoji: string) => void;
  /** Puts a photo or own sticker on the sticker as its own layer. */
  onAddImage: (uri: string) => void;
  /** Tablet: the source is chosen from the small card too (then kept by the caller). */
  source?: Source;
  onSource?: (source: Source) => void;
}

export type Source = 'emoji' | PictureSource;

const ICON = 16;

/** Emojis as before; "Galerie" and "Meine Sticker" place pictures the same way. */
export function StickerSources({ canAdd, onAddEmoji, onAddImage, source: shown, onSource }: StickerSourcesProps) {
  const [own, setOwn] = useState<Source>('emoji');
  const source = shown ?? own;
  const setSource = onSource ?? setOwn;
  const [searchOpen, setSearchOpen] = useState(false);
  const pictures = usePictureSources(source === 'emoji' ? null : source);
  const button = (value: Source, label: string, Glyph: typeof Smiley) => (
    <EditorButton
      square
      style={barStyles.button}
      accessibilityLabel={label}
      selected={source === value}
      icon={(c) => <Glyph size={ICON} color={c} weight="bold" />}
      onPress={() => setSource(value)}
    />
  );
  const sources = (
    <>
      {button('emoji', 'Emoji', Smiley)}
      {button('gallery', 'Galerie', Images)}
      {button('own', 'Eigene Sticker', Sticker)}
    </>
  );
  if (source === 'emoji') {
    return (
      <StickerSearch canAdd={canAdd} onAdd={onAddEmoji} sources={sources} searchOpen={searchOpen} onSearchOpen={setSearchOpen} />
    );
  }
  return (
    <View style={styles.stack}>
      <PictureGrid
        pictures={pictures}
        canAdd={canAdd}
        onPick={onAddImage}
        emptyText={source === 'gallery' ? 'Keine Fotos gefunden.' : 'Noch keine eigenen Sticker.'}
      />
      {/* The search finds emojis: the lens goes back to them with the field open. */}
      <StickerBar
        sources={sources}
        onSearch={() => {
          setSource('emoji');
          setSearchOpen(true);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { flex: 1, gap: Control.gap },
});
