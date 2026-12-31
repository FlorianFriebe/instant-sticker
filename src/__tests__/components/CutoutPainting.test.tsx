/** Painting in "Freistellen": no lens, the pen's circle at the finger, its size in the middle, strokes stay until the picture has them. */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { BrushLayer } from '../../components/CropCanvas/BrushLayer';
import { createLiveStroke } from '../../components/CropCanvas/liveStroke';
import { PenSizeHint } from '../../components/CropCanvas/PenSizeHint';
import { SwapImage } from '../../components/CropCanvas/SwapImage';
import { ThemeProvider } from '../../ThemeContext';
import { Motion } from '../../theme';

const BOX = { left: 0, top: 0, width: 200, height: 100 };
const touch = (x: number, y: number, fingers = 1) => ({
  nativeEvent: { pageX: x, pageY: y, locationX: x, locationY: y, touches: Array.from({ length: fingers }, () => ({})) },
});
const pinch = {
  onResponderGrant: jest.fn(), onResponderMove: jest.fn(), onResponderRelease: jest.fn(), onResponderTerminate: jest.fn(),
};

describe('painting', () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  it('shows the pen at the finger only while painting and hands the stroke over', async () => {
    const live = createLiveStroke();
    const onStroke = jest.fn();
    const onPainting = jest.fn();
    await render(<BrushLayer imgBox={BOX} brushSize={20} erase={false} ring={null} live={live}
      onStroke={onStroke} onPainting={onPainting} pinch={pinch} />);
    const layer = screen.getByTestId('cutout-brush');
    expect(screen.queryByTestId('cutout-pen')).toBeNull();
    await fireEvent(layer, 'responderGrant', touch(50, 50));
    expect(screen.getByTestId('cutout-pen')).toBeTruthy();
    expect(onPainting).toHaveBeenLastCalledWith(true);
    await fireEvent(layer, 'responderMove', touch(100, 50));
    expect(live.get()).toEqual({ erase: false, radius: 0.05, points: [0.25, 0.5, 0.5, 0.5] });
    await fireEvent(layer, 'responderRelease', touch(100, 50));
    expect(onStroke).toHaveBeenCalledWith({ erase: false, radius: 0.05, points: [0.25, 0.5, 0.5, 0.5] });
    expect(screen.queryByTestId('cutout-pen')).toBeNull();
    expect(onPainting).toHaveBeenLastCalledWith(false);
  });

  it('drops the stroke when a second finger starts to zoom', async () => {
    const live = createLiveStroke();
    const onStroke = jest.fn();
    await render(<BrushLayer imgBox={BOX} brushSize={20} erase ring={null} live={live} onStroke={onStroke} pinch={pinch} />);
    const layer = screen.getByTestId('cutout-brush');
    await fireEvent(layer, 'responderGrant', touch(50, 50));
    await fireEvent(layer, 'responderMove', touch(60, 50, 2));
    expect(live.get()).toBeNull();
    expect(pinch.onResponderGrant).toHaveBeenCalled();
    await fireEvent(layer, 'responderRelease', touch(60, 50, 0));
    expect(onStroke).not.toHaveBeenCalled();
  });

  it('draws the pen in its real size', async () => {
    await render(<ThemeProvider><PenSizeHint size={42} erase visible /></ThemeProvider>);
    expect(screen.getByTestId('pen-size-hint').children[0]).toHaveStyle({ width: 42, height: 42 });
  });

  it('reports a new picture only when nothing of the old one is left', async () => {
    const onSettled = jest.fn();
    const { rerender } = await render(<SwapImage uri="a" style={null} testID="p" onSettled={onSettled} />);
    await fireEvent(screen.getByTestId('p'), 'load');
    expect(onSettled).toHaveBeenLastCalledWith('a');
    await rerender(<SwapImage uri="b" style={null} testID="p" onSettled={onSettled} />);
    await fireEvent(screen.getByTestId('p'), 'load');
    expect(onSettled).not.toHaveBeenCalledWith('b');
    await act(async () => { jest.advanceTimersByTime(Motion.swapMs); });
    expect(onSettled).toHaveBeenLastCalledWith('b');
  });
});
