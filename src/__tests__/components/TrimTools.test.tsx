/** Checks the two trim tabs: tracks, sound source, direction, the runs of a GIF and the seam check. */
import { useEffect, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useStickerSound } from '../../components/EditorScreen/sound/useStickerSound';
import { timeMap } from '../../components/EditorScreen/trim/curveMath';
import { xOf, yOf } from '../../components/EditorScreen/trim/curveTouch';
import type { Run } from '../../components/EditorScreen/trim/playbackMath';
import type { FineHandle } from '../../components/EditorScreen/trim/trimMath';
import { TrimTools } from '../../components/EditorScreen/trim/TrimTools';
import type { LoopSearch } from '../../components/EditorScreen/trim/useAutoLoop';
import { ControlSizeProvider } from '../../components/ui/controlSize';
import { ThemeProvider } from '../../ThemeContext';
import { WaStickerBridge } from '../../native/waSticker';
import { Motion, TrimLayout } from '../../theme';
import type { CurvePoint, LoadedMedia, SoundInfo } from '../../types';

const durationMs = 3000;
const audio = { hasSound: true, durationMs, peaks: [0.5] };
const trackHeight = TrimLayout.trackHeight * 2 + TrimLayout.trackGap;
const media = { kind: 'video', uri: 'file:///clip.mp4', durationMs } as LoadedMedia;
const search = jest.fn();
const onRange = jest.fn();
const onRun = jest.fn();
const onPark = jest.fn();
const onScrub = jest.fn();
const onPoints = jest.fn<(points: { tempo: CurvePoint[]; volume: CurvePoint[] }) => void>();
const noop = () => {};
const loops = (patch: Partial<LoopSearch> = {}): LoopSearch => ({ status: 'idle', loop: null, search, ...patch });
const found = loops({ status: 'found', loop: { startMs: 0, endMs: 1000 } });

interface TimelineProps {
  ownSoundUri?: string | null;
  tablet?: boolean;
  loopSearch?: LoopSearch;
  start?: { from: number; to: number };
}

function Timeline({ ownSoundUri = null, tablet = false, loopSearch = loops(), start = { from: 0, to: durationMs } }: TimelineProps) {
  const [trim, setTrim] = useState(start);
  const [fine, setFine] = useState<FineHandle | null>(null);
  const [parkedMs, setParkedMs] = useState<number | null>(null);
  const [run, setRun] = useState<Run>({ playback: 'loop', reverse: false });
  const [speed, setSpeed] = useState(1);
  const [tempoPoints, setTempoPoints] = useState<CurvePoint[]>([]);
  const [volumePoints, setVolumePoints] = useState<CurvePoint[]>([]);
  useEffect(() => { onPoints({ tempo: tempoPoints, volume: volumePoints }); }, [tempoPoints, volumePoints]);
  const sound = useStickerSound({
    videoDurationMs: durationMs, animated: true, trimStartMs: trim.from, trimEndMs: trim.to,
    speed, tempoPoints, volumePoints, onVolumePoints: setVolumePoints, ...run, playing: false, ownSoundUri,
  });
  return (
    <GestureHandlerRootView>
      <ThemeProvider>
        <ControlSizeProvider wide={tablet} cards={tablet}>
          <TrimTools media={media} durationMs={durationMs} trimStartMs={trim.from} trimEndMs={trim.to} playheadMs={1200}
            thumbnails={[]} onChangeRange={(from, to) => { onRange(from, to); setTrim({ from, to }); }} onScrubChange={onScrub}
            speedMultiplier={speed} onSelectSpeed={setSpeed} meanSpeed={timeMap(tempoPoints, speed, trim.from, trim.to).speed}
            tempoPoints={tempoPoints} onTempoPoints={setTempoPoints} playback={run.playback} reverse={run.reverse}
            onChangeRun={(next) => { onRun(next); setRun(next); }} fine={fine} onFineChange={setFine} parkedMs={parkedMs} onPark={(ms) => { onPark(ms); setParkedMs(ms); }}
            onMakeStill={noop} stillBusy={false} loops={loopSearch} sound={sound} />
        </ControlSizeProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const button = (name: string) => screen.getByRole('button', { name });
const openTab = (name: string) => fireEvent.press(screen.getByText(name));
/** A touch on a track that starts at the screen's left edge. */
const touchAt = (x: number, y: number) => ({ nativeEvent: { locationX: x, locationY: y, pageX: x, pageY: y } });
const layoutStrip = async () => {
  for (const node of [screen.getByLabelText('Ausschnitt')]) await fireEvent(node, 'layout', { nativeEvent: { layout: { width: 320 } } });
};
const tapStrip = async (locationY: number) => {
  const strip = screen.getByLabelText('Ausschnitt');
  await fireEvent(strip, 'responderGrant', touchAt(160, locationY));
  await fireEvent(strip, 'responderRelease', touchAt(160, locationY));
};
const ON_PICTURE = 10;
const FINE = 'Feinschnitt, Bild für Bild';
const ON_SOUND = TrimLayout.trackHeight + 10;

beforeEach(() => {
  search.mockClear();
  onRange.mockClear();
  onRun.mockClear();
  onScrub.mockClear();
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
  // The tap on the pictures left the white line there.
  expect(screen.getByText('Ende hierher')).toBeOnTheScreen();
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
  const mic = () => screen.getByLabelText('Aufnehmen');
  const stop = jest.fn<() => Promise<string>>();
  const cancel = jest.fn<() => Promise<void>>();
  const heldLongEnough = () => act(() => new Promise<void>((done) => { setTimeout(done, Motion.recordTapMs); }));
  const startRecording = async (elapsedMs: number) => {
    jest.spyOn(WaStickerBridge, 'requestMicPermission').mockResolvedValue(true);
    jest.spyOn(WaStickerBridge, 'startSoundRecording').mockResolvedValue(undefined);
    jest.spyOn(WaStickerBridge, 'getRecordingLevel').mockResolvedValue({ level: 0.25, elapsedMs });
    jest.spyOn(WaStickerBridge, 'stopSoundRecording').mockImplementation(stop.mockResolvedValue('file:///recording.m4a'));
    jest.spyOn(WaStickerBridge, 'cancelSoundRecording').mockImplementation(cancel.mockResolvedValue(undefined));
    await render(<Timeline />);
    await openTab('Ton');
    await fireEvent.press(button('Eigener Ton'));
    await fireEvent(mic(), 'responderGrant', touch());
    stop.mockClear();
    cancel.mockClear();
  };

  it('fills the track while holding, then waits for "Übernehmen"', async () => {
    await startRecording(1200);
    expect(await screen.findByText('1,2 s')).toBeOnTheScreen();
    expect(screen.getByText('von 3,0 s')).toBeOnTheScreen();
    expect(screen.queryByTestId('sticker-end')).toBeNull();
    await heldLongEnough();
    await fireEvent(mic(), 'responderRelease');
    const play = jest.spyOn(WaStickerBridge, 'playSoundPreview').mockResolvedValue(undefined);
    await fireEvent.press(await screen.findByLabelText('Aufnahme anhören'));
    expect(play).toHaveBeenCalledWith('file:///recording.m4a', false, 1);
    // The recording stays big, its settings come with "Übernehmen".
    expect(screen.getByText('1,2 s')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Eigenen Ton anhören')).toBeNull();
    await fireEvent.press(button('Aufnahme übernehmen'));
    expect(button('Eigenen Ton anhören')).toBeOnTheScreen();
    expect(screen.getByLabelText('Neu aufnehmen')).toBeOnTheScreen();
    await openTab('Zeitleiste');
    expect(screen.getByLabelText('Ton vom Video lösen')).toBeOnTheScreen();
  });

  it('deletes a finished recording and is ready for the next one', async () => {
    await startRecording(1200);
    await heldLongEnough();
    await fireEvent(mic(), 'responderRelease');
    await fireEvent.press(await screen.findByLabelText('Aufnahme löschen'));
    expect(screen.getByText('Gedrückt halten und sprechen')).toBeOnTheScreen();
    expect(button('Ton aus einer Datei')).toBeOnTheScreen();
    // The video's own sound is back.
    await openTab('Zeitleiste');
    expect(screen.getByLabelText('Ton im Sticker aus')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Ton vom Video lösen')).toBeNull();
  });

  it('brings the sound from before back when a new recording is deleted', async () => {
    await startRecording(1200);
    await heldLongEnough();
    await fireEvent(mic(), 'responderRelease');
    await fireEvent.press(await screen.findByLabelText('Aufnahme übernehmen'));
    stop.mockResolvedValue('file:///second.m4a');
    await fireEvent(screen.getByLabelText('Neu aufnehmen'), 'responderGrant', touch());
    await heldLongEnough();
    await fireEvent(mic(), 'responderRelease');
    await fireEvent.press(await screen.findByLabelText('Aufnahme löschen'));
    const play = jest.spyOn(WaStickerBridge, 'playSoundPreview').mockResolvedValue(undefined);
    await fireEvent.press(button('Eigenen Ton anhören'));
    expect(play).toHaveBeenCalledWith('file:///recording.m4a', false, 1);
  });

  it('may be longer than the sticker and marks its end', async () => {
    await startRecording(4400);
    expect(await screen.findByText('1,4 s länger')).toBeOnTheScreen();
    expect(screen.getByTestId('sticker-end')).toBeOnTheScreen();
  });

  it('throws the recording away only when it is let go over the trash', async () => {
    await startRecording(1200);
    await fireEvent(mic(), 'responderMove', touch(-140, 0));
    expect(screen.getByText('Loslassen löscht')).toBeOnTheScreen();
    expect(cancel).not.toHaveBeenCalled();
    await fireEvent(mic(), 'responderMove', touch(-20, 0));
    expect(screen.queryByText('Loslassen löscht')).toBeNull();
    await fireEvent(mic(), 'responderMove', touch(-140, 0));
    await fireEvent(mic(), 'responderRelease');
    expect(cancel).toHaveBeenCalled();
    expect(stop).not.toHaveBeenCalled();
    expect(button('Ton aus einer Datei')).toBeOnTheScreen();
  });

  it('keeps the recording when Android takes the finger away over the trash', async () => {
    await startRecording(1200);
    await fireEvent(mic(), 'responderMove', touch(-140, 0));
    await fireEvent(mic(), 'responderTerminate');
    expect(cancel).not.toHaveBeenCalled();
  });

  it.each([['right', touch(140, 0)], ['up', touch(0, -140)]])('keeps recording hands-free after a slide %s until "Stopp"', async (_way, to) => {
    await startRecording(1200);
    await fireEvent(mic(), 'responderMove', to);
    expect(screen.getByText('Loslassen: läuft weiter')).toBeOnTheScreen();
    await heldLongEnough();
    await fireEvent(mic(), 'responderRelease');
    expect(stop).not.toHaveBeenCalled();
    expect(button('Aufnahme verwerfen')).toBeOnTheScreen();
    await waitFor(() => expect(screen.getByText('1,2 s')).toBeOnTheScreen());
    await fireEvent.press(button('Aufnahme beenden'));
    expect(await screen.findByLabelText('Aufnahme übernehmen')).toBeOnTheScreen();
  });

  it('goes on hands-free after a short tap or with its own button', async () => {
    await startRecording(1200);
    await fireEvent(mic(), 'responderRelease');
    expect(stop).not.toHaveBeenCalled();
    await fireEvent.press(button('Aufnahme verwerfen'));
    await fireEvent.press(button('Freihändig aufnehmen'));
    expect(button('Freihändig aufnehmen')).toBeSelected();
    await fireEvent.press(button('Aufnahme beenden'));
    expect(await screen.findByLabelText('Aufnahme übernehmen')).toBeOnTheScreen();
  });

  it('says so when the microphone is not allowed', async () => {
    jest.spyOn(WaStickerBridge, 'requestMicPermission').mockResolvedValue(false);
    await render(<Timeline />);
    await openTab('Ton');
    await fireEvent.press(button('Eigener Ton'));
    await fireEvent(mic(), 'responderGrant', touch());
    expect(await screen.findByText(/Mikrofon in den Android-Einstellungen/)).toBeOnTheScreen();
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
  await fireEvent.press(button('Ablauf: Vorwärts, endlos'));
  await fireEvent.press(screen.getByText('Hin & her'));
  expect(onRun).toHaveBeenLastCalledWith({ playback: 'bounce', reverse: false });
  await fireEvent.press(screen.getByText('Endlos'));
  expect(onRun).toHaveBeenLastCalledWith({ playback: 'bounceOnce', reverse: false });
  await fireEvent.press(screen.getByText('Rückwärts'));
  expect(onRun).toHaveBeenLastCalledWith({ playback: 'once', reverse: true });
  await fireEvent.press(button('Fertig'));
  expect(button('Ablauf: Rückwärts')).toBeOnTheScreen();
});

describe('Kurven', () => {
  const axis = { startMs: 0, endMs: durationMs, width: 320 };
  const height = TrimLayout.trackHeight;
  const soundTop = TrimLayout.trackHeight + TrimLayout.trackGap;
  const at = (ms: number, y: number) => touchAt(xOf(axis, ms), y);
  const strip = () => screen.getByHintText(/Tippen setzt einen Punkt/);
  const tap = async (ms: number, y: number) => {
    await fireEvent(strip(), 'responderGrant', at(ms, y));
    await fireEvent(strip(), 'responderRelease', at(ms, y));
  };
  const points = () => onPoints.mock.lastCall![0];
  const open = async (ownSoundUri: string | null = 'file:///video.mp4') => {
    await render(<Timeline ownSoundUri={ownSoundUri} />);
    if (ownSoundUri) await screen.findByLabelText('Ton vom Video lösen');
    await fireEvent.press(button('Kurven'));
    await fireEvent(strip(), 'layout', { nativeEvent: { layout: { width: 320 } } });
  };

  it('shows the tempo of the whole clip first and goes back', async () => {
    await open();
    expect(screen.getByRole('adjustable', { name: 'Tempo' })).toBeOnTheScreen();
    expect(screen.getByText('Tippen setzt einen Punkt')).toBeOnTheScreen();
    expect(screen.queryByText('Standbild')).toBeNull();
    expect(button('Tempo und Lautstärke zurücksetzen')).toBeDisabled();
    await fireEvent.press(button('Kurven'));
    expect(screen.getByText('Standbild')).toBeOnTheScreen();
  });

  it('sets a tempo point on the pictures and a volume point on the sound', async () => {
    await open();
    await tap(1000, yOf('tempo', 2, height));
    expect(points()).toEqual({ tempo: [{ ms: 1000, value: 2 }], volume: [] });
    expect(screen.getByText('1,5 s')).toBeOnTheScreen();
    await tap(2000, soundTop + yOf('volume', 50, height));
    expect(points().volume).toEqual([{ ms: 2000, value: 50 }]);
    expect(screen.getByRole('adjustable', { name: 'Lautstärke' })).toBeOnTheScreen();
  });

  it('moves a point with the finger and deletes it', async () => {
    await open();
    await tap(1000, yOf('tempo', 2, height));
    await fireEvent(strip(), 'responderGrant', at(1000, yOf('tempo', 2, height)));
    await fireEvent(strip(), 'responderMove', at(1500, yOf('tempo', 0.5, height)));
    await fireEvent(strip(), 'responderRelease', at(1500, yOf('tempo', 0.5, height)));
    expect(points().tempo).toEqual([{ ms: 1500, value: 0.5 }]);
    await fireEvent.press(button('Punkt löschen'));
    expect(points().tempo).toEqual([]);
    expect(screen.queryByLabelText('Punkt löschen')).toBeNull();
  });

  it('switches between "Kurve" and "Hart" on a long press', async () => {
    await open();
    const y = yOf('tempo', 2, height);
    await tap(1000, y);
    for (const [text, hard] of [['Hart', true], ['Kurve', undefined]] as const) {
      await fireEvent(strip(), 'responderGrant', at(1000, y));
      expect(await screen.findByText(text)).toBeOnTheScreen();
      await fireEvent(strip(), 'responderMove', at(2000, y));
      await fireEvent(strip(), 'responderRelease', at(2000, y));
      expect(points().tempo).toEqual([{ ms: 1000, value: 2, ...(hard ? { hard } : {}) }]);
    }
  });

  it('only moves the playhead when dragged beside the points', async () => {
    await open();
    await fireEvent(strip(), 'responderGrant', at(500, 5));
    await fireEvent(strip(), 'responderMove', at(1500, 5));
    await fireEvent(strip(), 'responderRelease', at(1500, 5));
    expect(onPark).toHaveBeenLastCalledWith(1500);
    expect(points().tempo).toEqual([]);
  });

  it('gives the pictures the whole height when there is no sound, and resets', async () => {
    await open(null);
    expect(screen.queryByLabelText(/Ton im Sticker/)).toBeNull();
    expect(screen.getByText('0,5×')).toBeOnTheScreen();
    await tap(1000, yOf('tempo', 0.5, trackHeight));
    expect(points().tempo).toEqual([{ ms: 1000, value: 0.5 }]);
    await fireEvent.press(button('Tempo und Lautstärke zurücksetzen'));
    expect(points().tempo).toEqual([]);
    expect(screen.getByText('3,0 s')).toBeOnTheScreen();
  });

  it('drops the volume points with the sound', async () => {
    await open();
    await tap(2000, soundTop + yOf('volume', 50, height));
    await openTab('Ton');
    await fireEvent.press(button('Kein Ton'));
    expect(points().volume).toEqual([]);
  });
});

it('shows everything and goes back to one run', async () => {
  await render(<Timeline loopSearch={found} start={{ from: 0, to: 1000 }} />);
  await fireEvent.press(button('Alles zeigen'));
  expect(onRange).toHaveBeenLastCalledWith(0, 3000);
  await fireEvent.press(button('1 Durchlauf'));
  expect(onRange).toHaveBeenLastCalledWith(0, 1000);
  expect(search).not.toHaveBeenCalled();
});

it('sets the handles to one, two or three runs in "Ablauf"', async () => {
  await render(<Timeline loopSearch={found} />);
  await fireEvent.press(button('Ablauf: Vorwärts, endlos'));
  await fireEvent.press(button('2 Durchläufe'));
  expect(onRange).toHaveBeenLastCalledWith(0, 2000);
  await fireEvent.press(button('3 Durchläufe'));
  expect(onRange).toHaveBeenLastCalledWith(0, 3000);
  await fireEvent.press(button('Ein Durchlauf'));
  expect(onRange).toHaveBeenLastCalledWith(0, 1000);
});

it('moves the seam by one frame and says when the runs no longer fit', async () => {
  const frame = jest.spyOn(WaStickerBridge, 'getCropLoupeFrame').mockResolvedValue('file:///frame.png');
  await render(<Timeline loopSearch={found} start={{ from: 0, to: 1000 }} />);
  await fireEvent.press(button(FINE));
  await fireEvent.press(button('Naht prüfen'));
  expect(screen.getByText('Ende passt zum Anfang')).toBeOnTheScreen();
  await waitFor(() => expect(frame).toHaveBeenCalledTimes(2));

  await fireEvent.press(button('Ende ein Bild vor'));
  expect(onRange.mock.lastCall?.[1]).toBeGreaterThan(1030);
  expect(screen.queryByText('Ende passt zum Anfang')).toBeNull();
  await fireEvent.press(button('Fertig'));
  expect(button('Anfang')).toBeSelected();
});

describe('Griffe', () => {
  const strip = () => screen.getByLabelText('Ausschnitt');
  const frame = 1000 / 30;

  it('keeps following the finger when it leaves the track', async () => {
    await render(<Timeline />);
    await layoutStrip();
    await fireEvent(strip(), 'responderGrant', touchAt(318, ON_PICTURE));
    // Below the track React Native counts from the button under the finger.
    const outside = { nativeEvent: { locationX: 4, locationY: 6, pageX: 211 + 1 / 3, pageY: 240 } };
    await fireEvent(strip(), 'responderMove', outside);
    await fireEvent(strip(), 'responderRelease', outside);
    expect(onRange.mock.lastCall?.[1]).toBeCloseTo(2000);
    expect(onScrub).toHaveBeenLastCalledWith(null);
  });

  it('sets the picture frame by frame with the buttons and other handles with a tap', async () => {
    await render(<Timeline />);
    await layoutStrip();
    await fireEvent.press(button(FINE));
    expect(button('Anfang')).toBeSelected();
    await fireEvent.press(button('Ein Bild vor'));
    expect(onRange.mock.lastCall?.[0]).toBeCloseTo(frame);

    await fireEvent(strip(), 'responderGrant', touchAt(318, ON_PICTURE));
    await fireEvent(strip(), 'responderRelease', touchAt(318, ON_PICTURE));
    expect(button('Ende')).toBeSelected();
    await fireEvent.press(button('Ein Bild zurück'));
    expect(onRange.mock.lastCall?.[1]).toBeCloseTo(3000 - frame);
    await fireEvent.press(button('Fertig'));
    expect(button('Ablauf: Vorwärts, endlos')).toBeOnTheScreen();
  });

  it('opens "Feinschnitt" when a handle is held and then moves it slowly', async () => {
    await render(<Timeline />);
    await layoutStrip();
    await fireEvent(strip(), 'responderGrant', touchAt(318, ON_PICTURE));
    expect(await screen.findByLabelText('Ein Bild vor')).toBeOnTheScreen();
    await fireEvent(strip(), 'responderMove', touchAt(218, ON_PICTURE));
    await fireEvent(strip(), 'responderRelease', touchAt(218, ON_PICTURE));
    expect(onRange.mock.lastCall?.[1]).toBeGreaterThan(2800);
    expect(onRange.mock.lastCall?.[1]).toBeLessThan(2900);
    expect(button('Ende')).toBeSelected();
  });

  it('cuts at the parked line and lets it go again', async () => {
    await render(<Timeline />);
    await layoutStrip();
    await tapStrip(ON_PICTURE);
    expect(onPark).toHaveBeenLastCalledWith(1500);
    expect(button('Dieses Bild als Standbild')).toBeEnabled();
    await fireEvent.press(button('Ende hierher'));
    expect(onRange).toHaveBeenLastCalledWith(0, 1500);
    expect(onPark).toHaveBeenLastCalledWith(null);
    await fireEvent(strip(), 'responderGrant', touchAt(80, ON_PICTURE));
    await fireEvent(strip(), 'responderRelease', touchAt(80, ON_PICTURE));
    await fireEvent.press(button('Linie loslassen und abspielen'));
    expect(button('Kurven')).toBeOnTheScreen();
  });

  it('gives an unlinked sound handles of its own inside the clip', async () => {
    await render(<Timeline ownSoundUri="file:///video.mp4" start={{ from: 0, to: 1500 }} />);
    await fireEvent.press(await screen.findByLabelText('Ton vom Video lösen'));
    await layoutStrip();
    const lane = screen.getByLabelText('Ton-Spur');
    await fireEvent(lane, 'layout', { nativeEvent: { layout: { width: 320 } } });
    await fireEvent.press(button(FINE));
    await fireEvent(lane, 'responderGrant', touchAt(158, 10));
    await fireEvent(lane, 'responderRelease', touchAt(158, 10));
    expect(button('Griffe vom Ton, wechseln zum Bild')).toBeOnTheScreen();
    expect(button('Ende')).toBeSelected();
    expect(onScrub).toHaveBeenLastCalledWith(1500);
    await fireEvent.press(button('Ein Bild zurück'));
    expect(onScrub.mock.lastCall?.[0]).toBeCloseTo(1500 - frame);
    // Back at the clip's edge the sound can go no further.
    await fireEvent.press(button('Ein Bild vor'));
    await fireEvent.press(button('Ein Bild vor'));
    expect(onScrub).toHaveBeenLastCalledWith(1500);
    await fireEvent.press(screen.getByLabelText('Ton an das Video koppeln'));
    expect(button('Ende')).toBeSelected();
    expect(screen.queryByLabelText('Ton-Spur')).toBeNull();
  });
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
  expect(screen.getByText('Standbild')).toBeOnTheScreen();
});
