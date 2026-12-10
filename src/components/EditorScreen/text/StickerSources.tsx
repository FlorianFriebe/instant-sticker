/** "Text → Sticker": switch Emoji | Galerie | Meine Sticker, then the emoji search or the picture grid. */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Images, Smiley, Sticker } from '../../../icons';
import { Control } from '../../../theme';
import { EditorButton } from '../../ui';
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

const ICON = 15;

/** Emojis as before; "Galerie" and "Meine Sticker" place pictures the same way. */
export function StickerSources({ canAdd, onAddEmoji, onAddImage, source: shown, onSource }: StickerSourcesProps) {
  const [own, setOwn] = useState<Source>('emoji');
  const source = shown ?? own;
  const setSource = onSource ?? setOwn;
  const pictures = usePictureSources(source === 'emoji' ? null : source);
  const button = (value: Source, label: string, Glyph: typeof Smiley, a11y = label) => (
    <EditorButton
      label={label}
      accessibilityLabel={a11y}
      selected={source === value}
      icon={(c) => <Glyph size={ICON} color={c} weight="bold" />}
      onPress={() => setSource(value)}
    />
  );
  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        {button('emoji', 'Emoji', Smiley)}
        {button('gallery', 'Galerie', Images)}
        {button('own', 'Sticker', Sticker, 'Eigene Sticker')}
      </View>
      {source === 'emoji' ? (
        <StickerSearch canAdd={canAdd} onAdd={onAddEmoji} />
      ) : (
        <PictureGrid
          pictures={pictures}
          canAdd={canAdd}
          onPick={onAddImage}
          emptyText={source === 'gallery' ? 'Keine Fotos gefunden.' : 'Noch keine eigenen Sticker.'}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { flex: 1, gap: Control.rowGap },
  row: { flexDirection: 'row', gap: Control.gap },
});
