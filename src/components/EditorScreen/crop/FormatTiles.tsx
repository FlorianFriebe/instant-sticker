/**
 * "Zuschnitt → Zuschnitt" (#299): four rows on the grid. Zuschnitt (Auto, Voll, Frei, Motiv),
 * Verhältnis (four buttons with own values per long press, Hoch/Quer switch), Rand (ruler in
 * source pixels) and Hilfe (Kanten-Magnet, Raster, Zoom) plus "Ecken".
 */
import { StyleSheet } from 'react-native';
import { GridFour, Magnet, MagnifyingGlassPlus, PaintBucket, Rectangle, Sparkle, UserFocus } from '../../../icons';
import { haptic } from '../../../motion';
import type { AspectLock, UnlockedCropMode } from '../../../types';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { CROP_INSET_RULER } from '../editorOptions';
import { lockOrientation, pillLock, pillMatches, swapLock } from './ratioMath';
import type { CropHelp, CropHelpKey } from './useCropHelp';

interface FormatTilesProps {
  aspectLock: AspectLock;
  unlockedCropMode: UnlockedCropMode;
  onSelectAspect: (next: AspectLock) => void;
  onAutoCrop: () => void;
  /** Areas of the recording "Auto" switches between (#462). */
  autoStates?: { count: number; index: number };
  onFull: () => void;
  onSubject: () => void;
  /** Values of the three ratio buttons (upright) and their start values. */
  pills: AspectLock[];
  defaults: AspectLock[];
  /** Long press on ratio button `index`: open its card. */
  onEditPill: (index: number) => void;
  /** "Quer" while no ratio is set: the next ratio button is turned. */
  landscape: boolean;
  onLandscape: (on: boolean) => void;
  inset: { pixels: number; min: number; max: number; set: (px: number) => void };
  help: CropHelp;
  /** Name of the chosen fill, shown on the button; null while off (#316). */
  cornerFillName: string | null;
  onOpenCornerFill: () => void;
}

const ICON = 15;

const HELP: { key: CropHelpKey; name: string; Glyph: typeof Magnet }[] = [
  { key: 'magnet', name: 'Kanten-Magnet', Glyph: Magnet },
  { key: 'grid', name: 'Raster', Glyph: GridFour },
  { key: 'zoom', name: 'Zoom', Glyph: MagnifyingGlassPlus },
];

const signedPx = (v: number) => `${v > 0 ? '+' : ''}${v} px`;

export function FormatTiles(p: FormatTilesProps) {
  const selected = p.unlockedCropMode === 'subject' ? 'subject' : p.aspectLock === 'free' ? p.unlockedCropMode : null;
  const orientation = lockOrientation(p.aspectLock);
  const landscape = orientation ? orientation === 'landscape' : p.landscape;
  // Square ratios have no Hoch/Quer.
  const square = p.aspectLock !== 'free' && orientation === null;

  const toggleOrientation = () => {
    p.onLandscape(!landscape);
    if (orientation) p.onSelectAspect(swapLock(p.aspectLock));
  };

  return (
    <ToolRows>
      <ToolRow label="Zuschnitt">
        <EditorButton
          label="Auto"
          selected={selected === 'auto'}
          icon={(c) => <Sparkle size={ICON} color={c} weight="fill" />}
          accessibilityLabel={p.autoStates ? `Auto, Bereich ${p.autoStates.index + 1} von ${p.autoStates.count}` : 'Auto'}
          states={p.autoStates}
          onPress={p.onAutoCrop}
        />
        <EditorButton label="Voll" selected={selected === 'full'} onPress={p.onFull} />
        <EditorButton label="Frei" selected={selected === 'free'} onPress={() => p.onSelectAspect('free')} />
        <EditorButton
          label="Motiv"
          accessibilityLabel="Motiv: eng um Person, Tier oder Gegenstand"
          selected={selected === 'subject'}
          icon={(c) => <UserFocus size={ICON} color={c} weight="bold" />}
          onPress={p.onSubject}
        />
      </ToolRow>
      <ToolRow label="Verhältnis">
        {p.pills.map((value, i) => (
          <EditorButton
            key={i}
            label={value}
            accessibilityLabel={`Verhältnis ${value}, lange drücken für ein eigenes`}
            selected={pillMatches(value, p.aspectLock)}
            marked={value !== p.defaults[i]}
            onPress={() => p.onSelectAspect(pillLock(value, landscape))}
            onLongPress={() => {
              haptic('dragStart');
              p.onEditPill(i);
            }}
          />
        ))}
        <EditorButton
          role="switch"
          label={landscape ? 'Quer' : 'Hoch'}
          accessibilityLabel={`Ausrichtung ${landscape ? 'Quer' : 'Hoch'}`}
          disabled={square}
          states={{ count: 2, index: landscape ? 1 : 0 }}
          icon={(c) => (
            <Rectangle size={ICON} color={c} weight="bold" style={landscape ? null : styles.upright} />
          )}
          onPress={toggleOrientation}
        />
      </ToolRow>
      <ToolRow label="Rand">
        <ScrubRuler
          compact
          value={p.inset.pixels}
          min={p.inset.min}
          max={Math.max(p.inset.max, p.inset.min + CROP_INSET_RULER.step)}
          step={CROP_INSET_RULER.step}
          stops={CROP_INSET_RULER.stops}
          resetValue={CROP_INSET_RULER.reset}
          onChange={p.inset.set}
          format={signedPx}
          accessibilityLabel="Rand nach innen oder außen"
        />
      </ToolRow>
      <ToolRow label="Hilfe">
        {HELP.map(({ key, name, Glyph }) => (
          <EditorButton
            key={key}
            role="switch"
            accessibilityLabel={key === 'grid' ? 'Raster, lange drücken für Zuschnitt-Hilfe' : name}
            selected={p.help[key]}
            icon={(c) => <Glyph size={ICON + 3} color={c} weight="bold" />}
            onPress={() => p.help.toggle(key)}
            onLongPress={key === 'grid' ? () => {
              haptic('dragStart');
              p.help.showTapHint();
            } : undefined}
          />
        ))}
        <EditorButton label="Ecken" accessibilityLabel={`Ecken füllen: ${p.cornerFillName ?? 'Aus'}`}
          selected={p.cornerFillName !== null}
          icon={(c) => <PaintBucket size={ICON} color={c} weight="bold" />} onPress={p.onOpenCornerFill} />
      </ToolRow>
    </ToolRows>
  );
}

const styles = StyleSheet.create({
  upright: { transform: [{ rotate: '90deg' }] },
});
