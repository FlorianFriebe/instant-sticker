/**
 * Small cards of Text / Stift / Sticker on the tablet (W1): a few live settings each, so the part
 * that is not open can still be used. Text: "+ Text" and 3 text colours; Stift: thickness and
 * 3 colours; Sticker: the source and the 3 emojis used last.
 */
import { StyleSheet, View } from 'react-native';
import { Images, Plus, Smiley, Sticker } from '../../../icons';
import { Control, FontSize } from '../../../theme';
import { EditorButton, ScrubRuler } from '../../ui';
import { Text } from '../../ui/Text';
import { ColorPanel } from '../color/ColorPanel';
import { PEN_RULER } from '../editorOptions';
import type { Source as StickerSource } from './StickerSources';

const ICON = 15;
const QUICK = 3;

interface ColorProps {
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

export function TextMini({
  canAdd,
  onAdd,
  color,
  onSelectColor,
  recentColors,
  onRememberColor,
}: ColorProps & { canAdd: boolean; onAdd: () => void; color: string; onSelectColor: (hex: string) => void }) {
  return (
    <View style={styles.stack}>
      {/* Grows sideways: in the column itself it would get no height and slide over the title. */}
      <View style={styles.row}>
        <EditorButton
          label="Text"
          disabled={!canAdd}
          icon={(c) => <Plus size={ICON} color={c} weight="bold" />}
          accessibilityLabel="Text hinzufügen"
          onPress={onAdd}
        />
      </View>
      <View style={styles.row}>
        <ColorPanel
          id="mini-text-color"
          value={color}
          onSelect={(hex) => {
            if (hex) onSelectColor(hex);
          }}
          slots={QUICK}
          size={Control.swatch}
          recent={recentColors}
          onRemember={onRememberColor}
        />
      </View>
    </View>
  );
}

export function PenMini({
  size,
  onChangeSize,
  color,
  onSelectColor,
  recentColors,
  onRememberColor,
}: ColorProps & { size: number; onChangeSize: (v: number) => void; color: string; onSelectColor: (hex: string) => void }) {
  return (
    <View style={styles.stack}>
      <View style={styles.row}>
      <ScrubRuler
        compact
        value={size}
        min={PEN_RULER.min}
        max={PEN_RULER.max}
        step={PEN_RULER.step}
        stops={PEN_RULER.stops}
        resetValue={PEN_RULER.reset}
        onChange={onChangeSize}
        format={(v) => `${v} px`}
        accessibilityLabel="Stiftdicke"
      />
      </View>
      <View style={styles.row}>
        <ColorPanel
          id="mini-pen-color"
          value={color}
          onSelect={(hex) => {
            if (hex) onSelectColor(hex);
          }}
          slots={QUICK}
          size={Control.swatch}
          recent={recentColors}
          onRemember={onRememberColor}
        />
      </View>
    </View>
  );
}


export function StickerMini({
  onSource,
  recent,
  canAdd,
  onAddEmoji,
}: {
  /** Opens the big Sticker card on this source. */
  onSource: (source: StickerSource) => void;
  recent: string[];
  canAdd: boolean;
  onAddEmoji: (emoji: string) => void;
}) {
  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        <EditorButton square icon={(c) => <Smiley size={ICON} color={c} weight="bold" />} accessibilityLabel="Emoji" onPress={() => onSource('emoji')} />
        <EditorButton square icon={(c) => <Images size={ICON} color={c} weight="bold" />} accessibilityLabel="Galerie" onPress={() => onSource('gallery')} />
        <EditorButton square icon={(c) => <Sticker size={ICON} color={c} weight="bold" />} accessibilityLabel="Eigene Sticker" onPress={() => onSource('own')} />
      </View>
      <View style={styles.row}>
        {recent.slice(0, QUICK).map((e) => (
          <EditorButton
            key={e}
            square
            disabled={!canAdd}
            accessibilityLabel={`${e} hinzufügen`}
            icon={() => <Text style={styles.emoji}>{e}</Text>}
            onPress={() => onAddEmoji(e)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
  row: { flexDirection: 'row', gap: Control.gap },
  emoji: { fontSize: FontSize.xl, lineHeight: FontSize.xl * 1.25 },
});
