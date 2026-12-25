/** Plays "Freistellen" through with a fake native side: cut out, tap subjects, paint, undo, nothing found. */
import React from 'react';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { CutoutTools } from '../../components/EditorScreen/cutout/CutoutTools';
import { useCutout, type CutoutState } from '../../components/EditorScreen/cutout/useCutout';
import { WaStickerBridge } from '../../native/waSticker';
import { ThemeProvider } from '../../ThemeContext';
import type { BrushStroke, CutoutRecipe, CutoutSubject, LoadedMedia, NormalizedCrop, SubjectCutoutResult } from '../../types';

const PHOTO: LoadedMedia = {
  uri: 'file://photo.jpg', kind: 'static', width: 800, height: 800, durationMs: 0, mimeType: 'image/jpeg',
};
const subject = (n: number, x: number): CutoutSubject => ({
  cutoutUri: `file://subject-${n}.png`, x, y: 0.2, width: 0.3, height: 0.6,
  contour: [x, 0.2, x + 0.3, 0.2, x + 0.3, 0.8, x, 0.8],
});
const FOUND: SubjectCutoutResult = {
  cutoutUri: 'file://all.png', width: 800, height: 800, subjects: [subject(1, 0.1), subject(2, 0.6)],
};
const LINE: BrushStroke = { erase: true, radius: 0.05, points: [0.123456, 0.5, 0.3, 0.5] };

let cutout: CutoutState;
let tabOpen = true;
const crops: NormalizedCrop[] = [];

function Harness() {
  const [crop, setCrop] = React.useState<NormalizedCrop>({ x: 0, y: 0, width: 1, height: 1 });
  const state = useCutout({
    media: PHOTO, crop, open: tabOpen,
    onSubjectCrop: (next) => { crops.push(next); setCrop(next); },
  });
  React.useEffect(() => { cutout = state; });
  return <CutoutTools cutout={state} recentColors={[]} onRememberColor={jest.fn()} />;
}
const show = () => render(<GestureHandlerRootView><ThemeProvider><Harness /></ThemeProvider></GestureHandlerRootView>);

const refine = jest.fn((recipe: CutoutRecipe, full: boolean) =>
  Promise.resolve(`file://refined-${recipe.layers.length}-${recipe.strokes.length}-${full}.png`));
const find = jest.fn(() => Promise.resolve(FOUND));

describe('Freistellen', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    crops.length = 0;
    tabOpen = true;
    jest.spyOn(WaStickerBridge, 'refineCutout').mockImplementation(refine);
    jest.spyOn(WaStickerBridge, 'findSubjects').mockImplementation(find);
  });

  it('recognises nothing while another tab is open', async () => {
    tabOpen = false;
    await show();
    await act(async () => { await new Promise((done) => setTimeout(done, 1000)); });
    expect(find).not.toHaveBeenCalled();
  });

  it('finds the subjects when the tab opens and cuts both out with one tap, without computing again', async () => {
    await show();
    const button = await screen.findByLabelText('Beide Motive ausschneiden', undefined, { timeout: 3000 });
    expect(cutout.glow).toHaveLength(2);
    expect(cutout.hint).toBe('Tippe an, was bleiben soll');
    await fireEvent.press(button);
    await waitFor(() => expect(cutout.activeUri).toBe('file://all.png'));
    expect(find).toHaveBeenCalledTimes(1);
    expect(refine).not.toHaveBeenCalled();
    expect(cutout.settled).toBe(true);
    expect(screen.getByLabelText('Motiv 1').props.accessibilityState).toMatchObject({ checked: true });
    expect(crops).toHaveLength(1);
  });

  it('takes subjects in and out and goes back to the photo with the last one', async () => {
    await show();
    await screen.findByLabelText('Beide Motive ausschneiden', undefined, { timeout: 3000 });
    await act(async () => cutout.tapAt({ x: 0.7, y: 0.5 }));
    expect(cutout.chosen).toEqual([1]);
    await waitFor(() => expect(cutout.activeUri).toBe('file://refined-1-0-false.png'));
    await waitFor(() => expect(cutout.activeUri).toBe('file://refined-1-0-true.png'), { timeout: 3000 });
    // Beside every subject: nothing changes.
    await act(async () => cutout.tapAt({ x: 0.5, y: 0.1 }));
    expect(cutout.chosen).toEqual([1]);
    await fireEvent.press(screen.getByLabelText('Motiv 2'));
    expect(cutout.on).toBe(false);
    expect(crops.at(-1)).toEqual({ x: 0, y: 0, width: 1, height: 1 });
    expect(screen.getByLabelText('Beide Motive ausschneiden')).toBeTruthy();
  });

  it('keeps strokes when a subject changes, and undo brings every step back', async () => {
    await show();
    await fireEvent.press(await screen.findByLabelText('Beide Motive ausschneiden', undefined, { timeout: 3000 }));
    await waitFor(() => expect(cutout.active).toBe(true));
    await fireEvent.press(screen.getByLabelText('Entfernen'));
    expect(cutout.pen).toBe('erase');
    expect(cutout.hint).toBe('Male über alles, was weg soll');
    const before = cutout.snapshot;
    await act(async () => cutout.addStroke(LINE));
    // Drawn on the canvas until the picture that has it is loaded there.
    expect(cutout.pendingStrokes).toHaveLength(1);
    expect(cutout.pendingStrokes[0]!.points[0]).toBe(0.1235);
    await waitFor(() => expect(cutout.activeUri).toBe('file://refined-2-1-false.png'));
    expect(cutout.pendingStrokes).toHaveLength(1);
    await act(async () => cutout.markShown('file://refined-2-1-false.png'));
    expect(cutout.pendingStrokes).toHaveLength(0);
    await act(async () => cutout.toggleSubject(0));
    await waitFor(() => expect(refine).toHaveBeenLastCalledWith(expect.objectContaining({ strokes: [expect.objectContaining({ erase: true })] }), false));
    await act(async () => cutout.restore(before));
    expect(cutout.chosen).toEqual([0, 1]);
    expect(cutout.draft.strokes).toEqual([]);
    await waitFor(() => expect(cutout.activeUri).toBe('file://all.png'));
  });

  it('offers the ring when nothing was found and keeps it in the hand', async () => {
    find.mockImplementationOnce(() => Promise.reject(Object.assign(new Error('Kein Motiv erkannt.'), { code: 'CUTOUT_EMPTY' })));
    await show();
    await screen.findByLabelText('Kein Motiv erkannt', undefined, { timeout: 3000 });
    expect(cutout.pen).toBe('keep');
    expect(cutout.shape).toBe('ring');
    await act(async () => cutout.addStroke({ ...LINE, erase: false, mode: 'subject' }));
    await waitFor(() => expect(cutout.activeUri).toBe('file://refined-0-1-false.png'));
    expect(cutout.pen).toBe('keep');
    expect(cutout.draft.method).toBe('manual');
    expect(cutout.revealFrom).toBeNull();
    await fireEvent.press(screen.getByLabelText('Von vorn anfangen'));
    expect(cutout.on).toBe(false);
  });

  it('says what went wrong and tries again on the next tap', async () => {
    find.mockImplementationOnce(() => Promise.reject(new Error('Erkennung wird geladen.')));
    await show();
    await waitFor(() => expect(cutout.error).toBe('Erkennung wird geladen.'), { timeout: 3000 });
    await fireEvent.press(screen.getByLabelText('Motiv ausschneiden'));
    await waitFor(() => expect(cutout.activeUri).toBe('file://all.png'));
    expect(cutout.error).toBeNull();
  });

  it('puts the pen down under "Rand"', async () => {
    await show();
    await fireEvent.press(await screen.findByLabelText('Umkreisen', undefined, { timeout: 3000 }));
    expect(cutout.on).toBe(true);
    expect(cutout.shape).toBe('ring');
    expect(screen.getByLabelText('Ganze Fläche')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Rand' }));
    expect(cutout.pen).toBeNull();
    expect(screen.getByLabelText('Glätte der Schnittkante')).toBeTruthy();
  });
});
