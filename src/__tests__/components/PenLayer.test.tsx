import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PenLayer } from '../../components/CropCanvas/PaintLayer';
import { ThemeProvider } from '../../ThemeContext';
import type { PaintStroke } from '../../types';

const box = { left: 0, top: 0, width: 200, height: 100 };
const touch = (x: number, y: number) => ({ nativeEvent: { pageX: x, pageY: y, locationX: x, locationY: y } });

async function drag(props: Partial<React.ComponentProps<typeof PenLayer>>) {
  const onStroke = jest.fn<(s: PaintStroke) => void>();
  await render(
    <ThemeProvider>
      <PenLayer imgBox={box} color="#FF0000" size={10} onStroke={onStroke} {...props} />
    </ThemeProvider>
  );
  const layer = screen.getByLabelText('Malfläche');
  await fireEvent(layer, 'responderGrant', touch(20, 10));
  await fireEvent(layer, 'responderMove', touch(100, 50));
  await fireEvent(layer, 'responderMove', touch(180, 90));
  await fireEvent(layer, 'responderRelease', touch(180, 90));
  return onStroke.mock.calls[0]![0];
}

describe('PenLayer shapes and marker (#278)', () => {
  it('stores a rectangle as its two bounds and shape type', async () => {
    const s = await drag({ shape: 'rect' });
    expect(s.shape).toBe("rect");
    expect(s.points).toEqual([0.1, 0.1, 0.9, 0.9]);
  });

  it('stores an actual circle with square pixel bounds', async () => {
    const s = await drag({ shape: 'circle' });
    const xs = s.points.filter((_, i) => i % 2 === 0);
    expect(Math.min(...xs)).toBeCloseTo(0.1);
    expect(Math.max(...xs)).toBeCloseTo(0.9);
    expect(s.shape).toBe("circle");
    expect((s.points[3]! - s.points[1]!) * box.height).toBeCloseTo((s.points[2]! - s.points[0]!) * box.width);
  });

  it('deselects on a tap without adding a stroke', async () => {
    const onStroke = jest.fn();
    const onEmptyTap = jest.fn();
    await render(<ThemeProvider><PenLayer imgBox={box} color="#FF0000" size={10} onStroke={onStroke} onEmptyTap={onEmptyTap} /></ThemeProvider>);
    const layer = screen.getByLabelText('Malfläche');
    await fireEvent(layer, 'responderGrant', touch(20, 10));
    await fireEvent(layer, 'responderRelease', touch(20, 10));
    expect(onEmptyTap).toHaveBeenCalledTimes(1);
    expect(onStroke).not.toHaveBeenCalled();
  });

  it('keeps freehand lines and marks marker lines see-through', async () => {
    const free = await drag({});
    expect(free.points.length).toBe(6);
    expect(free.smooth).toBe(true);
    expect(free.opacity).toBeUndefined();
    const marker = await drag({ opacity: 0.5 });
    expect(marker.opacity).toBe(0.5);
  });
});
