/** Checks the two trim tabs: tracks, sound source, direction, the runs of a GIF and the seam check. */
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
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
  await fireEvent.press(button('Eigener Ton'));
  await fireEvent.press(button('Ton aus einer Datei'));
  expect(await screen.findByLabelText('Eigenen Ton anhören')).toBeOnTheScreen();

  await openTab('Zeitleiste');
  expect(await screen.findByLabelText('Ton vom Video lösen')).toBeOnTheScreen();
  expect(screen.getByLabelText('Ausschnitt')).toHaveStyle({ height: trackHeight });
});

it('shows both parts as cards on a tablet', async () => {
  await render(<Timeline tablet />);
  expect(screen.getByLabelText('Ausschnitt')).toBeOnTheScreen();
  expect(button('Eigener Ton')).toBeOnTheScreen();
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

describe('recording in the sound tab', () => {
  const touch = (pageX = 0, pageY = 0) => ({ nativeEvent: { pageX, pageY } });
  const mic = () => screen.getByLabelText('Aufnehmen (gedrückt halten)');
  const stop = jest.fn<() => Promise<string>>();
  const cancel = jest.fn<() => Promise<void>>();
  const startRecording = async (elapsedMs: number) => {
    jest.spyOn(WaStickerBridge, 'requestMicPermission').mockResolvedValue(true);
    jest.spyOn(WaStickerBridge, 'startSoundRecording').mockResolvedValue(undefined);
    jest.spyOn(WaStickerBridge, 'getRecordingLevel').mockResolvedValue({ level: 0.25, elapsedMs });
    jest.spyOn(WaStickerBridge, 'stopSoundRecording').mockImplementation(stop.mockResolvedValue('file:///recording.m4a'));
    jest.spyOn(WaStickerBridge, 'cancelSoundRecording').mockImplementation(cancel.mockResolvedValue(undefined));
    await render(<Timeline />);
    await openTab('Ton');
    await fireEvent.press(button('Eigener Ton'));
    // The first touch only asks for the permission.
    await fireEvent(mic(), 'responderGrant', touch());
    await fireEvent(mic(), 'responderGrant', touch());
    stop.mockClear();
    cancel.mockClear();
  };

  it('fills the track while holding and keeps the sound', async () => {
    await startRecording(1200);
    expect(await screen.findByText('1,2 s')).toBeOnTheScreen();
    expect(screen.getByText('von 3,0 s')).toBeOnTheScreen();
    expect(screen.queryByTestId('sticker-end')).toBeNull();
    await fireEvent(mic(), 'responderRelease');
    expect(await screen.findByLabelText('Eigenen Ton anhören')).toBeOnTheScreen();
    expect(screen.getByLabelText('Neu aufnehmen (gedrückt halten)')).toBeOnTheScreen();
    await openTab('Zeitleiste');
    expect(screen.getByLabelText('Ton vom Video lösen')).toBeOnTheScreen();
  });

  it('may be longer than the sticker and marks its end', async () => {
    await startRecording(4400);
    expect(await screen.findByText('1,4 s länger')).toBeOnTheScreen();
    expect(screen.getByTestId('sticker-end')).toBeOnTheScreen();
  });

  it('throws the recording away on a slide to the left', async () => {
    await startRecording(1200);
    await fireEvent(mic(), 'responderMove', touch(-140, 0));
    expect(cancel).toHaveBeenCalled();
    await fireEvent(mic(), 'responderRelease');
    expect(stop).not.toHaveBeenCalled();
    expect(button('Ton aus einer Datei')).toBeOnTheScreen();
  });

  it('keeps recording hands-free after a slide up until "Stopp"', async () => {
    await startRecording(1200);
    await fireEvent(mic(), 'responderMove', touch(0, -140));
    await fireEvent(mic(), 'responderRelease');
    expect(stop).not.toHaveBeenCalled();
    expect(button('Aufnahme verwerfen')).toBeOnTheScreen();
    await waitFor(() => expect(screen.getByText('1,2 s')).toBeOnTheScreen());
    await fireEvent.press(button('Aufnahme beenden'));
    expect(await screen.findByLabelText('Eigenen Ton anhören')).toBeOnTheScreen();
  });

  it('says so when the microphone is not allowed', async () => {
    jest.spyOn(WaStickerBridge, 'requestMicPermission').mockResolvedValue(false);
    await render(<Timeline />);
    await openTab('Ton');
    await fireEvent.press(button('Eigener Ton'));
    await fireEvent(mic(), 'responderGrant', touch());
    expect(await screen.findByText(/Ohne Mikrofon-Erlaubnis/)).toBeOnTheScreen();
  });
});

it('deletes an own sound, brings it back and keeps it while "Original" plays', async () => {
  jest.spyOn(WaStickerBridge, 'pickAudioFile').mockResolvedValue('file:///test.wav');
  await render(<Timeline ownSoundUri="file:///video.mp4" />);
  await openTab('Ton');
  await fireEvent.press(button('Eigener Ton'));
  await fireEvent.press(button('Ton aus einer Datei'));
  await fireEvent.press(await screen.findByLabelText('Eigenen Ton löschen'));
  expect(button('Ton aus einer Datei')).toBeOnTheScreen();
  await fireEvent.press(button('Löschen rückgängig machen'));
  expect(button('Eigenen Ton anhören')).toBeOnTheScreen();

  await fireEvent.press(button('Ton aus dem Video'));
  await fireEvent.press(button('Eigener Ton'));
  expect(button('Eigenen Ton anhören')).toBeOnTheScreen();
  await fireEvent.press(button('Eigenen Ton löschen'));
  await fireEvent.press(button('Ton aus dem Video'));
  await fireEvent.press(button('Eigener Ton'));
  expect(button('Ton aus einer Datei')).toBeOnTheScreen();
});

it('says when a chosen file has no sound', async () => {
  jest.spyOn(WaStickerBridge, 'pickAudioFile').mockResolvedValue('file:///silent.mp4');
  jest.spyOn(WaStickerBridge, 'getSoundInfo').mockResolvedValue({ hasSound: false, durationMs: 0, peaks: [] });
  await render(<Timeline />);
  await openTab('Ton');
  await fireEvent.press(button('Eigener Ton'));
  await fireEvent.press(button('Ton aus einer Datei'));
  expect(await screen.findByText('In dieser Datei ist kein Ton')).toBeOnTheScreen();
});

it('sets exactly one voice effect and the clear voice on its own', async () => {
  const build = jest.spyOn(WaStickerBridge, 'buildStickerSound').mockResolvedValue(null);
  await render(<Timeline ownSoundUri="file:///video.mp4" />);
  await openTab('Ton');
  await fireEvent.press(button('Hoch'));
  await fireEvent.press(button('Telefon'));
  await fireEvent.press(screen.getByRole('switch', { name: 'Stimme klar' }));
  await waitFor(() => expect(build).toHaveBeenCalledWith(expect.objectContaining({ pitch: 0, effect: 'phone', clear: true })));
  expect(button('Hoch')).not.toBeSelected();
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
