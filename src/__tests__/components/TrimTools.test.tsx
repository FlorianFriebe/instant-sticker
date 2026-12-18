/** Checks the trim timeline and sound controls when a source is added or turned off. */
import { afterEach, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useStickerSound } from '../../components/EditorScreen/sound/useStickerSound';
import { TrimTools } from '../../components/EditorScreen/trim/TrimTools';
import { ControlSizeProvider } from '../../components/ui/controlSize';
import { ThemeProvider } from '../../ThemeContext';
import { WaStickerBridge } from '../../native/waSticker';
import { TrimLayout } from '../../theme';
import type { SoundInfo } from '../../types';

const durationMs = 3000;
const audio = { hasSound: true, durationMs, peaks: [0.5] };
const trackHeight = TrimLayout.trackHeight * 2 + TrimLayout.trackGap;
const noop = () => {};

function Timeline({ ownSoundUri = null, tablet = false }: { ownSoundUri?: string | null; tablet?: boolean }) {
  const sound = useStickerSound({
    videoDurationMs: durationMs, animated: true, trimStartMs: 0, trimEndMs: durationMs,
    speed: 1, playback: 'loop', reverse: false, playing: false, ownSoundUri,
  });
  return (
    <GestureHandlerRootView>
      <ThemeProvider>
        <ControlSizeProvider wide={tablet} cards={tablet}>
          <TrimTools durationMs={durationMs} trimStartMs={0} trimEndMs={durationMs} playheadMs={0}
            thumbnails={[]} onChangeRange={noop} onScrubChange={noop} speedMultiplier={1} onSelectSpeed={noop}
            playback="loop" onSelectPlayback={noop} reverse={false} onSelectReverse={noop} fine={null}
            onFineChange={noop} parkedMs={null} onPark={noop} onMakeStill={noop} stillBusy={false} sound={sound} />
        </ControlSizeProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

afterEach(() => { jest.restoreAllMocks(); });

it.each([false, true])('adds and removes audio controls without resizing the strip (tablet: %s)', async (tablet) => {
  jest.spyOn(WaStickerBridge, 'getSoundInfo').mockResolvedValue(audio);
  jest.spyOn(WaStickerBridge, 'pickAudioFile').mockResolvedValue('file:///test.wav');
  await render(<Timeline tablet={tablet} />);

  expect(screen.getByLabelText('Ausschnitt')).toHaveStyle({ height: trackHeight });
  expect(screen.getByLabelText('Ton aus dem Video')).toBeDisabled();
  expect(screen.getByLabelText('Aufnehmen (gedrückt halten)')).toBeOnTheScreen();
  expect(screen.getByLabelText('Ton-Einstellungen')).toBeDisabled();
  expect(screen.getByRole('adjustable', { name: 'Tempo' })).toBeOnTheScreen();
  expect(screen.queryByLabelText('Lautstärke')).toBeNull();
  expect(screen.queryByLabelText('Ton in der Vorschau aus')).toBeNull();

  await fireEvent.press(screen.getByLabelText('Ton aus einer Datei'));
  expect(await screen.findByLabelText('Lautstärke')).toBeOnTheScreen();
  expect(screen.getByLabelText('Ton vom Video lösen')).toBeOnTheScreen();
  expect(screen.getByLabelText('Ton in der Vorschau aus')).toBeEnabled();
  expect(screen.getByLabelText('Ausschnitt')).toHaveStyle({ height: trackHeight });

  await fireEvent.press(screen.getByLabelText('Kein Ton'));
  expect(screen.queryByLabelText('Lautstärke')).toBeNull();
  expect(screen.queryByLabelText('Ton vom Video lösen')).toBeNull();
  expect(screen.getByLabelText('Ausschnitt')).toHaveStyle({ height: trackHeight });
});

it('keeps the original audio layout when the video has sound and the user turns it off', async () => {
  const probe = Promise.withResolvers<SoundInfo>();
  jest.spyOn(WaStickerBridge, 'getSoundInfo').mockReturnValue(probe.promise);
  await render(<Timeline ownSoundUri="file:///video.mp4" />);

  expect(screen.getByLabelText('Ton in der Vorschau aus')).toBeDisabled();
  await act(() => { probe.resolve(audio); });
  expect(await screen.findByLabelText('Ton vom Video lösen')).toBeOnTheScreen();
  await fireEvent(screen.getByLabelText('Ausschnitt'), 'layout', { nativeEvent: { layout: { width: 320 } } });
  await fireEvent.press(screen.getByLabelText('Kein Ton'));

  expect(screen.getByText('Kein Ton')).toBeOnTheScreen();
  expect(screen.getByLabelText('Lautstärke')).toBeOnTheScreen();
  expect(screen.getByLabelText('Ton in der Vorschau aus')).toBeDisabled();
  expect(screen.getByLabelText('Ton aus dem Video')).toBeEnabled();
});

it('reveals the track when the recorder returns audio for a silent clip', async () => {
  jest.spyOn(WaStickerBridge, 'requestMicPermission').mockResolvedValue(true);
  jest.spyOn(WaStickerBridge, 'startSoundRecording').mockResolvedValue(undefined);
  const level = jest.spyOn(WaStickerBridge, 'getRecordingLevel').mockResolvedValue({ level: 0.25, elapsedMs: 1200 });
  jest.spyOn(WaStickerBridge, 'stopSoundRecording').mockResolvedValue('file:///recording.m4a');
  jest.spyOn(WaStickerBridge, 'getSoundInfo').mockResolvedValue(audio);
  await render(<Timeline />);

  const microphone = screen.getByLabelText('Aufnehmen (gedrückt halten)');
  const touch = { nativeEvent: { pageX: 0, pageY: 0 } };
  await fireEvent(microphone, 'responderGrant', touch);
  await fireEvent(microphone, 'responderGrant', touch);
  await waitFor(() => expect(level).toHaveBeenCalled());
  await fireEvent(microphone, 'responderRelease');

  expect(await screen.findByLabelText('Lautstärke')).toBeOnTheScreen();
  expect(screen.getByLabelText('Ton vom Video lösen')).toBeOnTheScreen();
  expect(screen.getByLabelText('Ausschnitt')).toHaveStyle({ height: trackHeight });
});
