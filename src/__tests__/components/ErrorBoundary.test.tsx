import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { Text } from '../../components/ui/Text';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { ThemeProvider } from '../../ThemeContext';

let shouldThrow = true;

function Fragile() {
  if (shouldThrow) throw new Error('kaputt');
  return <Text>Alles gut</Text>;
}

function Counter() {
  const [n, setN] = useState(0);
  return (
    <Pressable onPress={() => setN(n + 1)}>
      <Text>Zähler {n}</Text>
    </Pressable>
  );
}

describe('ErrorBoundary', () => {
  it('shows its children when nothing fails', async () => {
    await render(
      <ThemeProvider>
        <ErrorBoundary>
          <Counter />
        </ErrorBoundary>
      </ThemeProvider>
    );
    await fireEvent.press(screen.getByText('Zähler 0'));
    expect(screen.getByText('Zähler 1')).toBeTruthy();
  });

  it('shows the fallback on a render error and recovers on retry', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    shouldThrow = true;
    await render(
      <ThemeProvider>
        <ErrorBoundary>
          <Fragile />
        </ErrorBoundary>
      </ThemeProvider>
    );
    expect(screen.getByText('Nochmal versuchen')).toBeTruthy();

    shouldThrow = false;
    await fireEvent.press(screen.getByText('Nochmal versuchen'));
    expect(screen.getByText('Alles gut')).toBeTruthy();
    spy.mockRestore();
  });
});
