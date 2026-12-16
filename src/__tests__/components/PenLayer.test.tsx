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
  it('turns a drag into a closed rectangle from start to end', async () => {
    const s = await drag({ shape: 'rect' });
    expect(s.points).toEqual([0.1, 0.1, 0.9, 0.1, 0.9, 0.9, 0.1, 0.9, 0.1, 0.1]);
  });

  it('turns a drag into an ellipse inside the dragged box', async () => {
    const s = await drag({ shape: 'circle' });
    const xs = s.points.filter((_, i) => i % 2 === 0);
    expect(Math.min(...xs)).toBeCloseTo(0.1);
    expect(Math.max(...xs)).toBeCloseTo(0.9);
  });

  it('keeps freehand lines and marks marker lines see-through', async () => {
    const free = await drag({});
    expect(free.points.length).toBe(6);
    expect(free.opacity).toBeUndefined();
    const marker = await drag({ opacity: 0.5 });
    expect(marker.opacity).toBe(0.5);
  });
});
