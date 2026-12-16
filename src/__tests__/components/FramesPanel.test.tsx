import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { FrameActions, FrameTimeline, useFrameSelection } from '../../components/EditorScreen/trim/FramesPanel';
import { Text } from '../../components/ui/Text';
import { ThemeProvider } from '../../ThemeContext';
import type { FrameDurationFactor, StripFrame } from '../../types';

const frames: StripFrame[] = [0, 80, 160].map((atMs) => ({ atMs, uri: `file:///f${atMs}.jpg` }));
type Toggle = (atMs: number) => void;

function FramesPanel(props: Parameters<typeof useFrameSelection>[0]) {
  const selection = useFrameSelection(props);
  return (
    <>
      <FrameTimeline selection={selection} />
      <Text>{selection.status}</Text>
      <FrameActions selection={selection} />
    </>
  );
}

async function show(drops: number[] = []) {
  const onToggleDrop = jest.fn<(selection: number[], available: number[]) => void>();
  const onSetFactor = jest.fn<(selection: number[], factor: FrameDurationFactor) => void>();
  const onShow = jest.fn<Toggle>();
  const onMakeStill = jest.fn<Toggle>();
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
        />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
  return { onToggleDrop, onSetFactor, onShow, onMakeStill };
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
    await show();
    expect(screen.getByText('Frame 1 von 3')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Frame 2' }));
    expect(screen.getByText('Frame 2 von 3')).toBeTruthy();
    await fireEvent(screen.getByRole('button', { name: 'Frame 3, Standbild' }), 'longPress');
    expect(screen.getByText('2 Frames gewählt')).toBeTruthy();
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
