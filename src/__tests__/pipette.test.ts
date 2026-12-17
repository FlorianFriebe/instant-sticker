/** The pipette ends when the finger lets go: the next colour needs a new tap on the pipette. */
import { afterEach, describe, expect, it } from '@jest/globals';
import { finishPipette, stopPipette, togglePipette, usePipetteOwner } from '../components/EditorScreen/color/pipette';
import { renderHook, act } from '@testing-library/react-native';

describe('pipette', () => {
  afterEach(() => stopPipette());

  it('turns off at once on release and hands the colour to the row afterwards', async () => {
    const picked: string[] = [];
    togglePipette('row', (hex) => picked.push(hex));
    let resolve: (hex: string) => void = () => undefined;
    const done = finishPipette(new Promise<string | null>((r) => { resolve = r; }));
    // Off before the colour is even read.
    const { result } = await renderHook(() => usePipetteOwner());
    expect(result.current).toBeNull();
    await act(async () => { resolve('#112233'); await done; });
    expect(picked).toEqual(['#112233']);
  });

  it('turns off without a colour when reading fails', async () => {
    const picked: string[] = [];
    togglePipette('row', (hex) => picked.push(hex));
    await finishPipette(Promise.reject(new Error('no frame')));
    await finishPipette(Promise.resolve(null));
    expect(picked).toEqual([]);
  });

  it('a second release without a new tap picks nothing', async () => {
    const picked: string[] = [];
    togglePipette('row', (hex) => picked.push(hex));
    await finishPipette(Promise.resolve('#AA0000'));
    await finishPipette(Promise.resolve('#00BB00'));
    expect(picked).toEqual(['#AA0000']);
  });
});
