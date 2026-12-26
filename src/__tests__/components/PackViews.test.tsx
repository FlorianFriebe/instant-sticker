import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React, { useRef } from 'react';
import type { ScrollViewInstance } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PackViewPanes, PackViewSwitch, usePackViews } from '../../components/PacksTab/PackViews';
import { Text } from '../../components/ui/Text';
import { Motion } from '../../theme';
import { ThemeProvider } from '../../ThemeContext';

const scrollTo = jest.fn();

function Views({ available = true }: { available?: boolean }) {
  const views = usePackViews(available);
  const list = useRef({ scrollTo } as unknown as ScrollViewInstance);
  return (
    <PackViewPanes
      views={views}
      packs={
        <>
          <PackViewSwitch views={views} of="packs" onChange={(next) => views.choose(next, 30, list)} />
          <Text>Meine Packs</Text>
        </>
      }
      stickers={
        views.stickersMounted ? (
          <>
            <PackViewSwitch views={views} of="stickers" onChange={(next) => views.choose(next, 12, list)} />
            <Text>{`Alle ab ${views.startOffset}`}</Text>
          </>
        ) : null
      }
    />
  );
}

const wrap = (node: React.ReactNode) => (
  <GestureHandlerRootView>
    <ThemeProvider>{node}</ThemeProvider>
  </GestureHandlerRootView>
);

describe('PackViews', () => {
  it('opens the other list at the same height and removes it only after it slid out', async () => {
    jest.useFakeTimers();
    await render(wrap(<Views />));
    expect(screen.queryByText(/Alle ab/)).toBeNull();

    await fireEvent.press(screen.getByRole('tab', { name: 'Alle Sticker' }));
    expect(screen.getByText('Alle ab 30')).toBeTruthy();
    // The pack list stays, but nobody can touch or hear it.
    expect(screen.queryByText('Meine Packs')).toBeNull();
    expect(screen.getByText('Meine Packs', { includeHiddenElements: true })).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(Motion.glide.duration + 100));

    await fireEvent.press(screen.getByRole('tab', { name: 'Pack-Liste' }));
    expect(scrollTo).toHaveBeenCalledWith({ y: 12, animated: false });
    expect(screen.getByText('Alle ab 30', { includeHiddenElements: true })).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(Motion.glide.duration + 100));
    expect(screen.queryByText('Alle ab 30', { includeHiddenElements: true })).toBeNull();
    jest.useRealTimers();
  });

  it('goes back to the pack list when there are no stickers left', async () => {
    await render(wrap(<Views />));
    await fireEvent.press(screen.getByRole('tab', { name: 'Alle Sticker' }));
    await screen.rerender(wrap(<Views available={false} />));
    expect(screen.getByText('Meine Packs')).toBeTruthy();
  });
});
