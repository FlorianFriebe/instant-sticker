/**
 * Where the sound comes from (#344): Aus · Original · Datei, small icon buttons side by side; a tap
 * chooses at once. Original only where the video has a sound of its own. Aufnahme and ⋯ follow in SoundRow.
 */
import { FileAudio, FilmStrip, Prohibit } from '../../../icons';
import { EditorButton } from '../../ui';
import type { StickerSound } from './useStickerSound';

interface SoundSourcesProps {
  sound: StickerSound;
  /** Video: "Original" is offered; still image: no own sound. */
  animated: boolean;
}

const ICON = 16;

export function SoundSources({ sound, animated }: SoundSourcesProps) {
  const on = (src: string) => sound.source === src;
  return (
    <>
      <EditorButton accessibilityLabel="Kein Ton" selected={on('off')}
        icon={(c) => <Prohibit size={ICON} color={c} weight="bold" />} onPress={() => void sound.choose('off')} />
      {animated ? (
        <EditorButton accessibilityLabel="Ton aus dem Video" selected={on('original')} disabled={!sound.hasOwnSound}
          icon={(c) => <FilmStrip size={ICON} color={c} weight="bold" />} onPress={() => void sound.choose('original')} />
      ) : null}
      <EditorButton accessibilityLabel="Ton aus einer Datei" selected={on('file')}
        icon={(c) => <FileAudio size={ICON} color={c} weight="bold" />} onPress={() => void sound.choose('file')} />
    </>
  );
}
