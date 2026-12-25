/**
 * "Trimmen → Ton" (#419): where the sound comes from and how it sounds, in three equal columns in
 * every state. "Eigener Ton" without a sound shows the recorder. A finished recording stays in it, already
 * playing in the sticker, until "Übernehmen" leads to its settings or "Löschen" brings back what was there.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowCounterClockwise, FilmStrip, Microphone, SpeakerSlash, Trash } from '../../../icons';
import { haptic } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space } from '../../../theme';
import { EditorButton } from '../../ui';
import { useControl } from '../../ui/controlSize';
import { Text } from '../../ui/Text';
import { HoldMic } from './HoldMic';
import { OwnSoundPlayer } from './OwnSoundPlayer';
import { columnWidth, micMiddle, micRect, sideReach, sideSize, surfaceHeight, type MicPlace } from './ownSoundLayout';
import { RecordSurface } from './RecordSurface';
import { useHoldToRecord } from './useHoldToRecord';
import type { StickerSound } from './useStickerSound';
import { VoiceRows } from './VoiceRows';

interface SoundTabProps {
  sound: StickerSound;
  /** Length of the trimmed range: the recording's track is this long. */
  stickerMs: number;
  /** "Eigener Ton" was tapped and there is none yet. */
  adding: boolean;
  onAdding: (adding: boolean) => void;
}

const ICON = 15;
const HINT_MS = 2000;
const UNDO_MS = 4000;

export function SoundTab({ sound, stickerMs, adding, onAdding }: SoundTabProps) {
  const { colors } = useTheme();
  const c = useControl();
  const [width, setWidth] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [undo, setUndo] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const grid = { width, row: c.height, gap: Control.gap, rowGap: c.rowGap };
  const hold = useHoldToRecord({
    onRecorded: async (uri) => {
      setUndo(false);
      const result = await sound.choose('recording', uri);
      if (result === 'silent') setHint('Es war nichts zu hören');
      else {
        setReviewing(true);
        onAdding(false);
      }
    },
    onProblem: setHint,
  }, sideReach(grid));
  useEffect(() => {
    if (!hint) return;
    const t = setTimeout(() => setHint(null), HINT_MS);
    return () => clearTimeout(t);
  }, [hint]);
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(false), UNDO_MS);
    return () => clearTimeout(t);
  }, [undo]);

  const own = sound.source === 'file' || sound.source === 'recording';
  /** The recorder is busy: the row above waits. */
  const recording = hold.rec.phase !== 'idle' || reviewing;
  const picking = adding && !own;
  const place: MicPlace | null = reviewing ? null : recording || picking ? 'big' : own ? 'ready' : null;
  const mic = place ? micRect(place, grid) : null;

  const pickFile = async () => {
    const result = await sound.choose('file');
    if (result === 'ok') onAdding(false);
    if (result === 'silent') setHint('In dieser Datei ist kein Ton');
  };
  const choose = (source: 'original' | 'off') => {
    onAdding(false);
    void sound.choose(source);
  };
  const chooseOwn = () => {
    if (sound.canRestoreOwn) sound.restoreOwn();
    else onAdding(true);
  };

  const listen = () => {
    if (sound.draft.uri) void WaStickerBridge.playSoundPreview(sound.draft.uri, false, 1).catch(() => {});
  };
  const keepRecording = () => {
    haptic('success');
    setReviewing(false);
  };
  const deleteRecording = () => {
    setReviewing(false);
    onAdding(!sound.takeBackRecording());
  };

  return (
    <View style={{ height: c.height + c.rowGap + surfaceHeight(grid), gap: c.rowGap }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={[styles.row, recording && styles.off]} pointerEvents={recording ? 'none' : 'auto'}>
        <EditorButton style={styles.cell} label="Original" accessibilityLabel="Ton aus dem Video"
          selected={sound.source === 'original' && !picking} disabled={!sound.hasOwnSound}
          icon={(color) => <FilmStrip size={ICON} color={color} weight="bold" />} onPress={() => choose('original')} />
        {own && !recording ? <OwnSoundPlayer sound={sound} /> : (
          <EditorButton style={styles.cell} label="Eigener Ton" selected={picking || recording}
            icon={(color) => <Microphone size={ICON} color={color} weight="bold" />} onPress={chooseOwn} />
        )}
        {own && !recording ? (
          <View style={styles.pair}>
            <View style={styles.half} />
            <EditorButton style={styles.half} accessibilityLabel="Eigenen Ton löschen"
              icon={() => <Trash size={ICON} color={colors.danger} weight="bold" />}
              onPress={() => { sound.removeOwn(); setUndo(true); onAdding(true); }} />
          </View>
        ) : undo ? (
          <EditorButton style={styles.cell} label="Rückgängig" accessibilityLabel="Löschen rückgängig machen"
            icon={(color) => <ArrowCounterClockwise size={ICON} color={color} weight="bold" />}
            onPress={() => { setUndo(false); onAdding(false); sound.restoreOwn(); }} />
        ) : (
          <EditorButton style={styles.cell} label="Kein Ton" selected={sound.source === 'off' && !picking}
            icon={(color) => <SpeakerSlash size={ICON} color={color} weight="bold" />} onPress={() => choose('off')} />
        )}
      </View>
      {recording || picking ? (
        <RecordSurface hold={hold} reviewing={reviewing} stickerMs={stickerMs} sideSize={sideSize(grid)} reach={sideReach(grid)} middle={micMiddle(grid)} hint={hint}
          onFile={() => void pickFile()} onDelete={deleteRecording} onListen={listen} onKeep={keepRecording} />
      ) : <VoiceRows sound={sound} />}
      {place && mic ? <HoldMic hold={hold} place={place} rect={mic} /> : null}
      {hint && !picking ? (
        <View pointerEvents="none" style={styles.hintWrap}>
          <View accessibilityLiveRegion="polite" style={[styles.hint, { backgroundColor: colors.inverse, maxWidth: columnWidth(grid) * 3 }]}>
            <Text numberOfLines={3} style={[styles.hintText, { color: colors.inverseText }]}>{hint}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Control.gap },
  cell: { flexBasis: 0 },
  /** As wide as a cell, whose padding counts too. */
  pair: { flexGrow: 1, flexShrink: 1, flexBasis: 2 * Space.xs, flexDirection: 'row', gap: Control.gap },
  /** Without padding, so the trash is exactly as wide as the microphone beside it. */
  half: { flex: 1, paddingHorizontal: 0 },
  off: { opacity: 0.4 },
  hintWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  hint: { borderRadius: Radii.control, paddingHorizontal: Space.md, paddingVertical: Space.sm },
  hintText: { textAlign: 'center', fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
