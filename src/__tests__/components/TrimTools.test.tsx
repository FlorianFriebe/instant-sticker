/** Checks the two trim tabs: tracks, sound source, direction, the runs of a GIF and the seam check. */
import { useState } from 'react';
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useStickerSound } from '../../components/EditorScreen/sound/useStickerSound';
import type { Run } from '../../components/EditorScreen/trim/playbackMath';
import { TrimTools } from '../../components/EditorScreen/trim/TrimTools';
import type { LoopSearch } from '../../components/EditorScreen/trim/useAutoLoop';
import { ControlSizeProvider } from '../../components/ui/controlSize';
import { ThemeProvider } from '../../ThemeContext';
import { WaStickerBridge } from '../../native/waSticker';
import { TrimLayout } from '../../theme';
import type { LoadedMedia, SoundInfo } from '../../types';

const durationMs = 3000;
const audio = { hasSound: true, durationMs, peaks: [0.5] };
const trackHeight = TrimLayout.trackHeight * 2 + TrimLayout.trackGap;
const media = { kind: 'video', uri: 'file:///clip.mp4', durationMs } as LoadedMedia;
const search = jest.fn();
const onRange = jest.fn();
const onRun = jest.fn();
const noop = () => {};
const loops = (patch: Partial<LoopSearch> = {}): LoopSearch => ({ status: 'idle', loop: null, auto: false, search, ...patch });
const found = loops({ status: 'found', loop: { startMs: 0, endMs: 1000 } });

interface TimelineProps {
  ownSoundUri?: string | null;
  tablet?: boolean;
  loopSearch?: LoopSearch;
  start?: { from: number; to: number };
}

function Timeline({ ownSoundUri = null, tablet = false, loopSearch = loops(), start = { from: 0, to: durationMs } }: TimelineProps) {
  const [trim, setTrim] = useState(start);
  const [run, setRun] = useState<Run>({ playback: 'loop', reverse: false });
  const [speed, setSpeed] = useState(1);
  const sound = useStickerSound({
    videoDurationMs: durationMs, animated: true, trimStartMs: trim.from, trimEndMs: trim.to,
    speed, ...run, playing: false, ownSoundUri,
  });
  return (
    <GestureHandlerRootView>
      <ThemeProvider>
        <ControlSizeProvider wide={tablet} cards={tablet}>
          <TrimTools media={media} durationMs={durationMs} trimStartMs={trim.from} trimEndMs={trim.to} playheadMs={1200}
            thumbnails={[]} onChangeRange={(from, to) => { onRange(from, to); setTrim({ from, to }); }} onScrubChange={noop}
            speedMultiplier={speed} onSelectSpeed={setSpeed} playback={run.playback} reverse={run.reverse}
            onChangeRun={(next) => { onRun(next); setRun(next); }} fine={null} onFineChange={noop} parkedMs={null} onPark={noop}
            onMakeStill={noop} stillBusy={false} loops={loopSearch} sound={sound} />
        </ControlSizeProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const button = (name: string) => screen.getByRole('button', { name });
const openTab = (name: string) => fireEvent.press(screen.getByText(name));
const layoutStrip = async () => {
  for (const node of [screen.getByLabelText('Ausschnitt')]) await fireEvent(node, 'layout', { nativeEvent: { layout: { width: 320 } } });
};
const tapStrip = async (locationY: number) => {
  const strip = screen.getByLabelText('Ausschnitt');
  await fireEvent(strip, 'responderGrant', { nativeEvent: { locationX: 160, locationY } });
  await fireEvent(strip, 'responderRelease', { nativeEvent: { locationX: 160, locationY } });
};
const ON_PICTURE = 10;
const ON_SOUND = TrimLayout.trackHeight + 10;

beforeEach(() => {
  search.mockClear();
  onRange.mockClear();
  onRun.mockClear();
  jest.spyOn(WaStickerBridge, 'getSoundInfo').mockResolvedValue(audio);
});
afterEach(() => { jest.restoreAllMocks(); });

it('keeps the tracks the same size with and without sound', async () => {
  jest.spyOn(WaStickerBridge, 'pickAudioFile').mockResolvedValue('file:///test.wav');
  await render(<Timeline />);
  expect(screen.getByLabelText('Ausschnitt')).toHaveStyle({ height: trackHeight });
  expect(screen.getByLabelText('Ton im Sticker aus')).toBeDisabled();
  expect(screen.queryByLabelText('Ton vom Video lösen')).toBeNull();

  await openTab('Ton');
  expect(screen.queryByLabelText('Ausschnitt')).toBeNull();
  expect(screen.getByLabelText('Ton aus dem Video')).toBeDisabled();
  await fireEvent.press(screen.getByLabelText('Ton aus einer Datei'));

  await openTab('Zeitleiste');
  expect(await screen.findByLabelText('Ton vom Video lösen')).toBeOnTheScreen();
  expect(screen.getByLabelText('Ausschnitt')).toHaveStyle({ height: trackHeight });
});

it('shows both parts as cards on a tablet', async () => {
  await render(<Timeline tablet />);
  expect(screen.getByLabelText('Ausschnitt')).toBeOnTheScreen();
  expect(screen.getByLabelText('Ton aus einer Datei')).toBeOnTheScreen();
});

it('opens the sound tab from the empty sound track', async () => {
  await render(<Timeline />);
  await layoutStrip();
  expect(screen.getByText('Eigenen Ton hinzufügen')).toBeOnTheScreen();
  await tapStrip(ON_SOUND);
  expect(screen.getByLabelText('Ton aus einer Datei')).toBeOnTheScreen();
});

it('shows the sound buttons after a tap on the sound track and removes the sound', async () => {
  const probe = Promise.withResolvers<SoundInfo>();
  jest.spyOn(WaStickerBridge, 'getSoundInfo').mockReturnValue(probe.promise);
  await render(<Timeline ownSoundUri="file:///video.mp4" />);
  await act(() => { probe.resolve(audio); });
  expect(await screen.findByLabelText('Ton vom Video lösen')).toBeOnTheScreen();
  await layoutStrip();

  await tapStrip(ON_SOUND);
  expect(screen.getByLabelText('Ton in die Länge des Stickers einpassen')).toBeDisabled();
  await tapStrip(ON_PICTURE);
  expect(screen.queryByLabelText('Ton löschen')).toBeNull();
  await tapStrip(ON_SOUND);
  await fireEvent.press(button('Ton löschen'));
  expect(screen.queryByLabelText('Ton vom Video lösen')).toBeNull();
  expect(screen.getByText('Vorwärts')).toBeOnTheScreen();
});

it('switches the sound of the sticker off and on at the speaker', async () => {
  await render(<Timeline ownSoundUri="file:///video.mp4" />);
  await waitFor(() => expect(screen.getByLabelText('Ton im Sticker aus')).toBeEnabled());
  await fireEvent.press(screen.getByLabelText('Ton im Sticker aus'));
  expect(screen.getByLabelText('Ton im Sticker an')).toBeEnabled();
  expect(screen.getByLabelText('Ton vom Video lösen')).toBeOnTheScreen();
});

it('takes a recording over into the timeline', async () => {
  jest.spyOn(WaStickerBridge, 'requestMicPermission').mockResolvedValue(true);
  jest.spyOn(WaStickerBridge, 'startSoundRecording').mockResolvedValue(undefined);
  const level = jest.spyOn(WaStickerBridge, 'getRecordingLevel').mockResolvedValue({ level: 0.25, elapsedMs: 1200 });
  jest.spyOn(WaStickerBridge, 'stopSoundRecording').mockResolvedValue('file:///recording.m4a');
  await render(<Timeline />);
  await openTab('Ton');

  const microphone = screen.getByLabelText('Aufnehmen (gedrückt halten)');
  const touch = { nativeEvent: { pageX: 0, pageY: 0 } };
  await fireEvent(microphone, 'responderGrant', touch);
  await fireEvent(microphone, 'responderGrant', touch);
  await waitFor(() => expect(level).toHaveBeenCalled());
  await fireEvent(microphone, 'responderRelease');
  await waitFor(() => expect(WaStickerBridge.getSoundInfo).toHaveBeenCalled());

  await openTab('Zeitleiste');
  expect(await screen.findByLabelText('Ton vom Video lösen')).toBeOnTheScreen();
});

it('sets direction and "Endlos" on their own', async () => {
  await render(<Timeline />);
  await fireEvent.press(screen.getByText('Hin & her'));
  expect(onRun).toHaveBeenLastCalledWith({ playback: 'bounce', reverse: false });
  expect(screen.getByText('3,0 → 6,0 s')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Endlos'));
  expect(onRun).toHaveBeenLastCalledWith({ playback: 'bounceOnce', reverse: false });
  await fireEvent.press(screen.getByText('Rückwärts'));
  expect(onRun).toHaveBeenLastCalledWith({ playback: 'once', reverse: true });
});

it('swaps the lower row for the tempo ruler and back', async () => {
  await render(<Timeline />);
  await fireEvent.press(screen.getByText('Tempo'));
  expect(screen.getByRole('adjustable', { name: 'Tempo' })).toBeOnTheScreen();
  await fireEvent.press(button('Tempo'));
  expect(screen.getByText('Vorwärts')).toBeOnTheScreen();
});

it('sets the handles to one, two or three runs', async () => {
  await render(<Timeline loopSearch={found} />);
  await fireEvent.press(button('1 Durchlauf'));
  expect(onRange).toHaveBeenLastCalledWith(0, 1000);
  await fireEvent.press(button('2 Durchläufe'));
  expect(onRange).toHaveBeenLastCalledWith(0, 2000);
  await fireEvent.press(button('3 Durchläufe'));
  expect(onRange).toHaveBeenLastCalledWith(0, 3000);
  expect(search).not.toHaveBeenCalled();
});

it('moves the seam by one frame and says when the runs no longer fit', async () => {
  const frame = jest.spyOn(WaStickerBridge, 'getCropLoupeFrame').mockResolvedValue('file:///frame.png');
  await render(<Timeline loopSearch={found} start={{ from: 0, to: 1000 }} />);
  await fireEvent.press(button('1 Durchlauf'));
  await fireEvent.press(button('Naht prüfen'));
  expect(screen.getByText('Ende passt zum Anfang')).toBeOnTheScreen();
  await waitFor(() => expect(frame).toHaveBeenCalledTimes(2));

  await fireEvent.press(button('Ende ein Bild vor'));
  expect(onRange.mock.lastCall?.[1]).toBeGreaterThan(1030);
  expect(screen.queryByText('Ende passt zum Anfang')).toBeNull();
  await fireEvent.press(button('Fertig'));
  expect(button('1 Durchlauf')).toBeOnTheScreen();
});

it('searches again from the line when the GIF has no loop', async () => {
  const { rerender } = await render(<Timeline />);
  await fireEvent.press(button('1 Durchlauf'));
  expect(search).toHaveBeenLastCalledWith();
  await rerender(<Timeline loopSearch={loops({ status: 'none' })} />);
  expect(screen.getByText('Keine Wiederholung gefunden')).toBeOnTheScreen();
  await fireEvent.press(button('Ab der Linie suchen'));
  expect(search).toHaveBeenLastCalledWith(1200);
  await fireEvent.press(button('Alles behalten'));
  expect(screen.getByText('Vorwärts')).toBeOnTheScreen();
});
