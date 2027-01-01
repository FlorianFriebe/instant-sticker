/**
 * The button rows under the timeline (#418, #460) in three equal columns: Feinschnitt, Alles zeigen and
 * Ablauf; below them Standbild, Kurven and the smoothness scale, or what the tapped track or line offers.
 */
import type React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowCounterClockwise, MagnifyingGlass, Microphone, SlidersHorizontal, Star, Trash, X } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control } from '../../../theme';
import { EditorButton } from '../../ui';
import { CurveIcon, CutIcon } from '../ToolIcons';
import type { StickerSound } from '../sound/useStickerSound';
import { FlowButton } from './FlowRows';
import type { Run } from './playbackMath';
import { cells } from './rowStyles';
import type { Edge } from './trimMath';
import type { Curves } from './useCurves';

const ICON = 15;
const CURVE_ICON = 18;

interface MainRowProps {
  onFine: () => void;
  /** The handles take in the whole recording: the button offers one run of the GIF instead. */
  whole: boolean;
  searching: boolean;
  onWhole: () => void;
  onOneRun: () => void;
  run: Run;
  onFlow: () => void;
}

export function MainRow({ onFine, whole, searching, onWhole, onOneRun, run, onFlow }: MainRowProps) {
  return (
    <View style={cells.row}>
      <EditorButton style={cells.one} label="Feinschnitt" accessibilityLabel="Feinschnitt, Bild für Bild" onPress={onFine}
        icon={(c) => <SlidersHorizontal size={ICON} color={c} weight="bold" />} />
      {searching ? (
        <EditorButton style={cells.one} label="Sucht …" accessibilityLabel="Durchlauf wird gesucht" disabled />
      ) : (
        <EditorButton style={cells.one} label={whole ? '1 Durchlauf' : 'Alles zeigen'} onPress={whole ? onOneRun : onWhole} />
      )}
      <FlowButton run={run} onPress={onFlow} />
    </View>
  );
}

interface HomeRowProps {
  onStill: () => void;
  stillBusy: boolean;
  curvesMarked: boolean;
  onCurves: () => void;
  gauge: React.ReactNode;
}

export function HomeRow({ onStill, stillBusy, curvesMarked, onCurves, gauge }: HomeRowProps) {
  return (
    <View style={cells.row}>
      <EditorButton style={cells.one} label="Standbild" accessibilityLabel="Dieses Bild als Standbild" disabled={stillBusy}
        icon={(c) => <Star size={ICON} color={c} weight="bold" />} onPress={onStill} />
      <EditorButton style={cells.one} label="Kurven" marked={curvesMarked}
        icon={(c) => <CurveIcon size={CURVE_ICON} color={c} />} onPress={onCurves} />
      {gauge}
    </View>
  );
}

/** "Kurven" is open: the scale moves up, so the points' effect on the length stays in sight. */
export function CurvesHead({ curves, onClose, gauge }: { curves: Curves; onClose: () => void; gauge: React.ReactNode }) {
  return (
    <View style={cells.row}>
      {gauge}
      <EditorButton style={cells.one} label="Zurücksetzen" accessibilityLabel="Tempo und Lautstärke zurücksetzen" disabled={!curves.changed}
        icon={(c) => <ArrowCounterClockwise size={ICON} color={c} weight="bold" />} onPress={curves.reset} />
      <EditorButton style={cells.one} label="Kurven" selected icon={(c) => <CurveIcon size={CURVE_ICON} color={c} />} onPress={onClose} />
    </View>
  );
}

interface CutRowProps {
  onCut: (edge: Edge) => void;
  onStill: () => void;
  stillBusy: boolean;
  onClose: () => void;
}

/** The white line stands still: what can happen there. */
export function CutRow({ onCut, onStill, stillBusy, onClose }: CutRowProps) {
  return (
    <View style={cells.row}>
      <EditorButton style={styles.tight} label="Anfang hierher" icon={(c) => <CutIcon edge="start" size={ICON} color={c} />} onPress={() => onCut('start')} />
      <EditorButton style={styles.tight} label="Ende hierher" icon={(c) => <CutIcon edge="end" size={ICON} color={c} />} onPress={() => onCut('end')} />
      <EditorButton square grow={false} accessibilityLabel="Dieses Bild als Standbild" disabled={stillBusy}
        icon={(c) => <Star size={ICON} color={c} weight="bold" />} onPress={onStill} />
      <EditorButton square grow={false} accessibilityLabel="Linie loslassen und abspielen"
        icon={(c) => <X size={ICON} color={c} weight="bold" />} onPress={onClose} />
    </View>
  );
}

interface SoundTrackRowProps {
  sound: StickerSound;
  onClose: () => void;
  onOwnSound: () => void;
}

export function SoundTrackRow({ sound, onClose, onOwnSound }: SoundTrackRowProps) {
  const { colors } = useTheme();
  return (
    <View style={cells.row}>
      <EditorButton square grow={false} accessibilityLabel="Ton löschen"
        icon={() => <Trash size={ICON} color={colors.danger} weight="bold" />}
        onPress={() => { void sound.choose('off'); onClose(); }} />
      <EditorButton style={cells.one} label="Einpassen" accessibilityLabel="Ton in die Länge des Stickers einpassen"
        disabled={!sound.canFit} onPress={sound.fit} />
      <EditorButton style={cells.one} label="Eigener Ton"
        icon={() => <Microphone size={ICON} color={colors.accent} weight="bold" />} onPress={onOwnSound} />
      <EditorButton square grow={false} accessibilityLabel="Ton-Spur schließen"
        icon={(c) => <X size={ICON} color={c} weight="bold" />} onPress={onClose} />
    </View>
  );
}

export function NoRunsRow({ onSearchHere, onKeep }: { onSearchHere: () => void; onKeep: () => void }) {
  return (
    <View style={cells.row}>
      <EditorButton style={cells.one} label="Ab der Linie suchen"
        icon={(c) => <MagnifyingGlass size={ICON} color={c} weight="bold" />} onPress={onSearchHere} />
      <EditorButton style={cells.one} label="Alles behalten" onPress={onKeep} />
    </View>
  );
}

const styles = StyleSheet.create({
  tight: { paddingHorizontal: Control.gap / 2 },
});
