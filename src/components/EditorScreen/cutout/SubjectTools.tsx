/**
 * "Freistellen → Motiv": first one big button (or painting yourself), afterwards the found subjects
 * to switch on and off, and the pen with "Behalten" and "Entfernen".
 */
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Eraser, Lasso, PaintBrush, Plus, Sparkle, Trash } from '../../../icons';
import { Control } from '../../../theme';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { useControl, useToolCards } from '../../ui/controlSize';
import { BRUSH_RULER } from '../editorOptions';
import { CutButton } from './CutButton';
import { cutLabel } from './cutoutMath';
import { PeekButton } from './PeekButton';
import type { CutoutState } from './useCutout';

const ICON = 15;
/** With more subjects than this the buttons show only the picture. */
const NAMED = 2;

export function SubjectTools({ cutout }: { cutout: CutoutState }) {
  const [waiting, setWaiting] = useState(false);
  const cutAll = () => {
    setWaiting(true);
    void cutout.cutAll().finally(() => setWaiting(false));
  };
  return cutout.on ? (
    <ChangeTools cutout={cutout} waiting={waiting} onSearch={cutAll} />
  ) : (
    <StartTools cutout={cutout} waiting={waiting} onCut={cutAll} />
  );
}

/** Before anything is cut out. */
function StartTools({ cutout, waiting, onCut }: { cutout: CutoutState; waiting: boolean; onCut: () => void }) {
  const c = useControl();
  const cards = useToolCards();
  const none = cutout.searchState === 'none';
  return (
    <View style={[{ gap: c.rowGap }, cards && styles.fill]}>
      <CutButton
        rows={3}
        busy={waiting}
        disabled={none}
        label={none ? 'Kein Motiv erkannt' : waiting ? 'Motiv wird gesucht …' : cutLabel(cutout.subjects.length)}
        hint={none ? 'Kreise es im Bild selbst ein' : 'Oder tippe im Bild an, was bleiben soll'}
        onPress={onCut}
      />
      <ToolRow label="Selbst" grid>
        <EditorButton
          label="Ausmalen"
          disabled={waiting}
          icon={(color) => <PaintBrush size={ICON} color={color} weight="bold" />}
          onPress={() => cutout.pickPen('keep', 'brush')}
        />
        <EditorButton
          label="Umkreisen"
          selected={none}
          disabled={waiting}
          icon={(color) => <Lasso size={ICON} color={color} weight="bold" />}
          onPress={() => cutout.pickPen('keep', 'ring')}
        />
      </ToolRow>
    </View>
  );
}

/** Something is cut out: change what stays. */
function ChangeTools({ cutout, waiting, onSearch }: { cutout: CutoutState; waiting: boolean; onSearch: () => void }) {
  const { subjects, chosen, pen, shape, ringKind } = cutout;
  const ring = shape === 'ring';
  return (
    <ToolRows>
      <ToolRow label={subjects.length > 1 ? 'Motive' : 'Motiv'}>
        {subjects.length === 0 ? (
          <EditorButton
            label={waiting ? 'Wird gesucht …' : cutout.searchState === 'none' ? 'Keins erkannt' : 'Motiv suchen'}
            disabled={waiting || cutout.searchState === 'none'}
            icon={(color) => <Sparkle size={ICON} color={color} weight="bold" />}
            onPress={onSearch}
          />
        ) : null}
        {subjects.map((subject, i) => (
          <EditorButton
            key={subject.cutoutUri}
            role="switch"
            selected={chosen.includes(i)}
            label={subjects.length <= NAMED ? `Motiv ${i + 1}` : undefined}
            accessibilityLabel={`Motiv ${i + 1}`}
            icon={() => <Image source={{ uri: subject.cutoutUri }} style={styles.thumb} resizeMode="contain" />}
            onPress={() => cutout.toggleSubject(i)}
          />
        ))}
        <PeekButton onPeek={cutout.setShowOriginal} />
        <EditorButton
          square
          accessibilityLabel="Von vorn anfangen"
          icon={(color) => <Trash size={ICON} color={color} weight="bold" />}
          onPress={cutout.startOver}
        />
      </ToolRow>
      <ToolRow label="Stift">
        <EditorButton
          label="Behalten"
          selected={pen === 'keep'}
          icon={(color) => <Plus size={ICON} color={color} weight="bold" />}
          onPress={() => cutout.pickPen('keep')}
        />
        <EditorButton
          label="Entfernen"
          selected={pen === 'erase'}
          icon={(color) => <Eraser size={ICON} color={color} weight="bold" />}
          onPress={() => cutout.pickPen('erase')}
        />
      </ToolRow>
      <ToolRow label="Form">
        <EditorButton
          label="Pinsel"
          selected={pen !== null && !ring}
          icon={(color) => <PaintBrush size={ICON} color={color} weight="bold" />}
          onPress={() => cutout.setShape('brush')}
        />
        <EditorButton
          label="Umkreisen"
          selected={pen !== null && ring}
          icon={(color) => <Lasso size={ICON} color={color} weight="bold" />}
          onPress={() => cutout.setShape('ring')}
        />
      </ToolRow>
      {ring ? (
        <ToolRow label="Innen">
          <EditorButton label="Nur Motiv" selected={ringKind === 'subject'} onPress={() => cutout.setRingKind('subject')} />
          <EditorButton label="Ganze Fläche" selected={ringKind === 'area'} onPress={() => cutout.setRingKind('area')} />
        </ToolRow>
      ) : (
        <SizeRow cutout={cutout} />
      )}
    </ToolRows>
  );
}

/** Pen size; while it changes the canvas shows how big that is. */
function SizeRow({ cutout }: { cutout: CutoutState }) {
  const { brushSize, setBrushSize, setSizing } = cutout;
  // Gone in the middle of a drag (other tab, "Umkreisen"): the ruler can no longer say that it stopped.
  useEffect(() => () => setSizing(false), [setSizing]);
  return (
    <ToolRow label="Größe">
      <ScrubRuler
        compact
        value={brushSize}
        min={BRUSH_RULER.min}
        max={BRUSH_RULER.max}
        step={BRUSH_RULER.step}
        stops={BRUSH_RULER.stops}
        resetValue={BRUSH_RULER.reset}
        onChange={(v) => {
          setSizing(true);
          setBrushSize(v);
        }}
        onChangeEnd={() => setSizing(false)}
        format={(v) => `${v} px`}
        accessibilityLabel="Pinselgröße"
      />
    </ToolRow>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  thumb: { width: Control.swatch, height: Control.swatch },
});
