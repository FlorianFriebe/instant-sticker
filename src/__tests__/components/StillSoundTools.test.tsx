/** Checks "Ton" of a still image: the same two tabs as "Trimmen", the 10-s window and the volume curve. */
import { useState } from 'react';
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StillSoundTools } from '../../components/EditorScreen/sound/StillSoundTools';
import { useStickerSound } from '../../components/EditorScreen/sound/useStickerSound';
import { xOf, yOf } from '../../components/EditorScreen/trim/curveTouch';
import { ControlSizeProvider } from '../../components/ui/controlSize';
import { WaStickerBridge } from '../../native/waSticker';
import { ThemeProvider } from '../../ThemeContext';
import { TrimLayout } from '../../theme';
import type { CurvePoint } from '../../types';

const build = jest.fn<typeof WaStickerBridge.buildStickerSound>();
const HEIGHT = 2 * TrimLayout.trackHeight + TrimLayout.trackGap;

function Still({ tablet = false }: { tablet?: boolean }) {
  const [volumePoints, setVolumePoints] = useState<CurvePoint[]>([]);
  const sound = useStickerSound({
    videoDurationMs: 0, animated: false, trimStartMs: 0, trimEndMs: 0, speed: 1, playback: 'loop', reverse: false,
    playing: false, ownSoundUri: null, volumePoints, onVolumePoints: setVolumePoints,
  });
  return (
    <GestureHandlerRootView>
      <ThemeProvider>
        <ControlSizeProvider wide={tablet} cards={tablet}><StillSoundTools sound={sound} /></ControlSizeProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const button = (name: string) => screen.getByRole('button', { name });
const openTab = (name: string) => fireEvent.press(screen.getByText(name));
const addFile = async (durationMs: number) => {
  jest.spyOn(WaStickerBridge, 'getSoundInfo').mockResolvedValue({ hasSound: true, durationMs, peaks: [0.5] });
  await render(<Still />);
  await fireEvent.press(button('Ton aus einer Datei'));
  await screen.findByLabelText('Eigenen Ton anhören');
};

beforeEach(() => {
  build.mockReset();
  jest.spyOn(WaStickerBridge, 'pickAudioFile').mockResolvedValue('file:///song.mp3');
  jest.spyOn(WaStickerBridge, 'buildStickerSound').mockImplementation(build.mockResolvedValue(null));
});
afterEach(() => { jest.restoreAllMocks(); });

it('opens with file and microphone, and with the same rows as "Trimmen" once there is a sound', async () => {
  await addFile(3200);
  for (const name of ['Gleich laut', 'Rauschen weg', 'Stimme klar']) expect(screen.getByRole('switch', { name })).toBeEnabled();
  expect(button('Telefon')).toBeEnabled();
  await openTab('Zeitleiste');
  expect(screen.getByLabelText('Ton-Spur')).toHaveStyle({ height: HEIGHT });
  expect(screen.getByText('3,2 s')).toBeOnTheScreen();
  // Nothing to move: the whole sound plays.
  expect(button('Ausschnitt 0,1 Sekunden später')).toBeDisabled();
  await fireEvent.press(screen.getByLabelText('Ton im Sticker aus'));
  expect(screen.getByLabelText('Ton im Sticker an')).toBeEnabled();
});

it('moves the 10 s that play inside a longer sound', async () => {
  await addFile(20_000);
  await openTab('Zeitleiste');
  expect(screen.getByText('10,0 s')).toBeOnTheScreen();
  await fireEvent.press(button('Ausschnitt 0,1 Sekunden später'));
  await waitFor(() => expect(build).toHaveBeenLastCalledWith(expect.objectContaining({ startMs: 100, endMs: 10_100 })));
  await fireEvent.press(button('Ausschnitt 0,1 Sekunden früher'));
  await waitFor(() => expect(build).toHaveBeenLastCalledWith(expect.objectContaining({ startMs: 0, endMs: 10_000 })));
});

it('sets and resets volume points over the whole height of the track', async () => {
  await addFile(4000);
  await openTab('Zeitleiste');
  await fireEvent.press(button('Kurven'));
  expect(screen.getByText('Tippen setzt einen Punkt')).toBeOnTheScreen();
  expect(screen.queryByRole('adjustable', { name: 'Tempo' })).toBeNull();
  const strip = screen.getByHintText(/Tippen setzt einen Punkt/);
  await fireEvent(strip, 'layout', { nativeEvent: { layout: { width: 320 } } });
  const at = { nativeEvent: { pageX: 0, pageY: 0, locationX: xOf({ startMs: 0, endMs: 4000, width: 320 }, 1000), locationY: yOf('volume', 50, HEIGHT) } };
  await fireEvent(strip, 'responderGrant', at);
  await fireEvent(strip, 'responderRelease', at);
  await waitFor(() => expect(build).toHaveBeenLastCalledWith(expect.objectContaining({ volumePoints: [{ ms: 1000, value: 50 }] })));
  await fireEvent.press(button('Lautstärke zurücksetzen'));
  await waitFor(() => expect(build.mock.lastCall![0]).not.toHaveProperty('volumePoints'));
});

it('deletes the sound and leads back to file and microphone', async () => {
  await addFile(3200);
  await openTab('Zeitleiste');
  await fireEvent.press(button('Ton löschen'));
  expect(button('Kurven')).toBeDisabled();
  await fireEvent.press(button('Eigenen Ton hinzufügen'));
  expect(button('Ton aus einer Datei')).toBeOnTheScreen();
});

it('shows both parts as cards on a tablet', async () => {
  await render(<Still tablet />);
  expect(button('Eigenen Ton hinzufügen')).toBeOnTheScreen();
  expect(button('Ton aus einer Datei')).toBeOnTheScreen();
});
