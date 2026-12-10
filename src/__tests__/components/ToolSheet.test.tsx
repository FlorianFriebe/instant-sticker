/** Rule (10.12.): every editor tab gets exactly the same tool height, so switching tabs never moves the sheet. */
import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import { Text } from '../../components/ui/Text';
import { GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import { ToolSheet } from '../../components/EditorScreen/ToolSheet';
import { EditorLayout } from '../../theme';
import { ThemeProvider } from '../../ThemeContext';

interface HarnessProps {
  mode: 'crop' | 'text';
  children: React.ReactNode;
  toolsHeight?: number;
}

function Harness({ mode, children, toolsHeight }: HarnessProps) {
  const drag = usePanGesture({});
  return (
    <GestureHandlerRootView>
      <ThemeProvider>
        <ToolSheet
          mode={mode}
          onSelectMode={() => {}}
          modes={['crop', 'text', 'look']}
          collapsed={false}
          onToggle={() => {}}
          onExpand={() => {}}
          drag={drag}
          sheetStyle={{}}
          toolsStyle={{}}
          onSheetHeight={() => {}}
          onToolsHeight={() => {}}
          direction={0}
          toolsHeight={toolsHeight}
        >
          {children}
        </ToolSheet>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

function sheet(mode: 'crop' | 'text', children: React.ReactNode, toolsHeight?: number) {
  return (
    <Harness mode={mode} toolsHeight={toolsHeight}>
      {children}
    </Harness>
  );
}

describe('ToolSheet', () => {
  it('gives every tab the same fixed height, never only a minimum', async () => {
    await render(sheet('crop', <Text>kurz</Text>));
    const style = StyleSheet.flatten(
      screen.getByTestId('tool-panel').props.style,
    );
    expect(style.height).toBe(EditorLayout.toolsHeight);
    expect(style.minHeight).toBeUndefined();
  });

  it('uses the height it is given (tablet upright)', async () => {
    await render(sheet('text', <Text>lang</Text>, 300));
    expect(
      StyleSheet.flatten(screen.getByTestId('tool-panel').props.style).height,
    ).toBe(300);
  });
});
