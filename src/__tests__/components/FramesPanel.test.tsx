import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { FramesPanel } from '../../components/EditorScreen/trim/FramesPanel';
import { ThemeProvider } from '../../ThemeContext';
import type { FrameDurationFactor, StripFrame } from '../../types';

const frames: StripFrame[] = [0, 80, 160].map((atMs) => ({ atMs, uri: `file:///f${atMs}.jpg` }));
type Toggle = (atMs: number) => void;

async function show(drops: number[] = []) {
  const onToggleDrop = jest.fn<(selection: number[], available: number[]) => void>();
  const onSetFactor = jest.fn<(selection: number[], factor: FrameDurationFactor) => void>();
  const onShow = jest.fn<Toggle>();
  const onMakeStill = jest.fn<Toggle>();
  const onStatus = jest.fn<(status: string | null) => void>();
  await render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <FramesPanel
          frames={frames}
          drops={drops}
          factors={[]}
          onToggleDrop={onToggleDrop}
          onSetFactor={onSetFactor}
          onShow={onShow}
          onMakeStill={onMakeStill}
          stillFrameMs={160}
          stillBusy={false}
          onStatus={onStatus}
        />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
  return { onToggleDrop, onSetFactor, onShow, onMakeStill, onStatus };
}

describe('FramesPanel', () => {
  it('steps to the next frame and takes it out', async () => {
    const { onToggleDrop, onShow } = await show();
    expect(screen.getByRole('button', { name: 'Frame 1', selected: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Frame 2' }));
    expect(onShow).toHaveBeenCalledWith(80);
    expect(screen.getByRole('button', { name: 'Frame 2', selected: true })).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Frames weg'));
    expect(onToggleDrop).toHaveBeenCalledWith([80], [0, 80, 160]);
  });

  it('retimes selected frames and captures the most recently selected one', async () => {
    const { onSetFactor, onMakeStill } = await show([160]);
    await fireEvent(screen.getByRole('button', { name: 'Frame 1' }), 'longPress');
    await fireEvent.press(screen.getByRole('button', { name: 'Frame 2' }));
    await fireEvent.press(screen.getByText('½×'));
    expect(onSetFactor).toHaveBeenCalledWith([0, 80], 0.5);
    await fireEvent.press(screen.getByLabelText('Als Standbild'));
    expect(onMakeStill).toHaveBeenCalledWith(80);
    expect(screen.getByRole('button', { name: 'Frame 3, weg, Standbild' })).toBeTruthy();
  });

  it('reports the chosen frame for the time line', async () => {
    const { onStatus } = await show();
    expect(onStatus).toHaveBeenLastCalledWith('Frame 1 von 3');
    await fireEvent.press(screen.getByRole('button', { name: 'Frame 2' }));
    expect(onStatus).toHaveBeenLastCalledWith('Frame 2 von 3');
    await fireEvent(screen.getByRole('button', { name: 'Frame 3, Standbild' }), 'longPress');
    expect(onStatus).toHaveBeenLastCalledWith('2 Frames gewählt');
  });

  it('says when frames are loading', async () => {
    await render(
      <ThemeProvider>
        <FramesPanel frames={null} drops={[]} factors={[]} onToggleDrop={() => {}} onSetFactor={() => {}} onShow={() => {}} onMakeStill={() => {}} stillBusy={false} />
      </ThemeProvider>
    );
    expect(screen.getByText('Frames werden geladen …')).toBeTruthy();
  });
});
