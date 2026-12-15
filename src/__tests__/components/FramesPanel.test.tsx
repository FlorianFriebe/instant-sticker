import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { FramesPanel } from '../../components/EditorScreen/trim/FramesPanel';
import { ThemeProvider } from '../../ThemeContext';
import type { StripFrame } from '../../types';

const frames: StripFrame[] = [0, 80, 160].map((atMs) => ({ atMs, uri: `file:///f${atMs}.jpg` }));
type Toggle = (atMs: number) => void;

async function show(drops: number[] = []) {
  const onToggleDrop = jest.fn<Toggle>();
  const onToggleHold = jest.fn<Toggle>();
  const onShow = jest.fn<Toggle>();
  await render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <FramesPanel
          frames={frames}
          drops={drops}
          holds={[]}
          onToggleDrop={onToggleDrop}
          onToggleHold={onToggleHold}
          onShow={onShow}
        />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
  return { onToggleDrop, onToggleHold, onShow };
}

describe('FramesPanel', () => {
  it('steps to the next frame and takes it out', async () => {
    const { onToggleDrop, onShow } = await show();
    expect(screen.getByText('Frame 1 von 3')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Frame 1', selected: true })).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Ein Frame weiter'));
    expect(onShow).toHaveBeenCalledWith(80);
    expect(screen.getByText('Frame 2 von 3')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Frame 2', selected: true })).toBeTruthy();
    await fireEvent.press(screen.getByText('Weg'));
    expect(onToggleDrop).toHaveBeenCalledWith(80);
  });

  it('shows how many frames are out and makes a frame longer', async () => {
    const { onToggleHold } = await show([160]);
    expect(screen.getByText('Frame 1 von 3 · 1 weg')).toBeTruthy();
    await fireEvent.press(screen.getByText('Länger'));
    expect(onToggleHold).toHaveBeenCalledWith(0);
  });

  it('says when frames are loading', async () => {
    await render(
      <ThemeProvider>
        <FramesPanel frames={null} drops={[]} holds={[]} onToggleDrop={() => {}} onToggleHold={() => {}} onShow={() => {}} />
      </ThemeProvider>
    );
    expect(screen.getByText('Frames werden geladen …')).toBeTruthy();
  });
});
