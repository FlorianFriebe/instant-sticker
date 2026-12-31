/** Verifies Smart-Toast morphs, RemovedChip countdown stability, WhatsAppButton morphs, and Reduced Motion fallbacks. */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Toast } from '../../components/ui/Toast';
import { RemovedChip } from '../../components/EditorScreen/text/RemovedChip';
import { ElementStrip } from '../../components/EditorScreen/text/ElementStrip';
import { WhatsAppButton } from '../../components/PacksTab/PackDetailHero';
import { markPackSynced } from '../../app/waSynced';
import { ThemeProvider } from '../../ThemeContext';
import { Motion } from '../../theme';
import type { StickerPackInfo } from '../../types';

let mockReduceMotion = false;
const mockWithTiming = jest.fn((to: number, _config?: unknown) => to);
const mockCancelAnimation = jest.fn();

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual<Record<string, unknown>>('react-native-reanimated/mock');
  return {
    ...actual,
    useReducedMotion: () => mockReduceMotion,
    cancelAnimation: (sv: unknown) => mockCancelAnimation(sv),
    withTiming: (to: number, config: unknown) => {
      mockWithTiming(to, config);
      return to;
    },
  };
});

function makePack(overrides: Partial<StickerPackInfo> = {}): StickerPackInfo {
  return {
    identifier: 'p1',
    name: 'Katzen',
    animated: false,
    imageDataVersion: '1',
    addedToWhatsApp: true,
    realStickerCount: 1,
    totalStickerCount: 3,
    stickers: [
      {
        fileName: 's0.webp',
        fileUri: 'file:///s0.webp',
        emojis: ['😺'],
        isPlaceholder: false,
        sizeBytes: 1000,
        createdAt: 1,
      },
    ],
    ...overrides,
  };
}

describe('Toast, RemovedChip, WhatsAppButton & ElementStrip motion', () => {
  beforeEach(() => {
    mockReduceMotion = false;
    mockWithTiming.mockClear();
    mockCancelAnimation.mockClear();
  });

  it('Toast cross-glides text opacity on message change and skips under reduced motion', async () => {
    const onAction = jest.fn();
    const { rerender } = await render(
      <ThemeProvider>
        <Toast message="Gespeichert" tone="success" actionLabel="Rückgängig" onAction={onAction} />
      </ThemeProvider>
    );
    expect(screen.getByText('Gespeichert')).toBeTruthy();
    expect(mockWithTiming).not.toHaveBeenCalled();

    await rerender(
      <ThemeProvider>
        <Toast message="Pack aktualisiert" tone="info" actionLabel="Rückgängig" onAction={onAction} />
      </ThemeProvider>
    );
    expect(screen.getByText('Pack aktualisiert')).toBeTruthy();
    expect(mockWithTiming).toHaveBeenCalledWith(1, expect.objectContaining({ duration: Motion.quickGlideMs }));
    await fireEvent.press(screen.getByRole('button', { name: 'Rückgängig' }));
    expect(onAction).toHaveBeenCalledTimes(1);

    mockWithTiming.mockClear();
    mockReduceMotion = true;
    await rerender(
      <ThemeProvider>
        <Toast message="Noch eine Meldung" tone="success" />
      </ThemeProvider>
    );
    expect(screen.getByText('Noch eine Meldung')).toBeTruthy();
    expect(mockWithTiming).not.toHaveBeenCalled();
  });

  it('RemovedChip drains progress over durationMs, ignores onUndo identity changes, and restarts on label/duration change', async () => {
    const onUndo1 = jest.fn();
    const onUndo2 = jest.fn();
    const { rerender } = await render(<ThemeProvider><RemovedChip onUndo={onUndo1} /></ThemeProvider>);

    expect(screen.getByTestId('removed-chip-progress')).toBeTruthy();
    expect(mockWithTiming).toHaveBeenCalledTimes(1);
    expect(mockWithTiming).toHaveBeenCalledWith(0, expect.objectContaining({ duration: 4000 }));

    mockWithTiming.mockClear();
    await rerender(<ThemeProvider><RemovedChip onUndo={onUndo2} /></ThemeProvider>);
    expect(mockWithTiming).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button'));
    expect(onUndo2).toHaveBeenCalledTimes(1);
    expect(onUndo1).not.toHaveBeenCalled();

    await rerender(<ThemeProvider><RemovedChip onUndo={onUndo2} label="Ecken gefüllt" durationMs={2500} /></ThemeProvider>);
    expect(mockWithTiming).toHaveBeenCalledTimes(1);
    expect(mockWithTiming).toHaveBeenCalledWith(0, expect.objectContaining({ duration: 2500 }));
  });

  it('RemovedChip omits countdown bar when action is set (default duration 0) or under reduced motion', async () => {
    const { rerender } = await render(<ThemeProvider><RemovedChip onUndo={jest.fn()} label="2 helle Ecken" action="Füllen" top /></ThemeProvider>);
    expect(screen.queryByTestId('removed-chip-progress')).toBeNull();
    expect(mockWithTiming).not.toHaveBeenCalled();

    mockReduceMotion = true;
    await rerender(<ThemeProvider><RemovedChip onUndo={jest.fn()} /></ThemeProvider>);
    expect(screen.queryByTestId('removed-chip-progress')).toBeNull();
    expect(mockWithTiming).not.toHaveBeenCalled();
  });

  it('WhatsAppButton morphs when pack becomes upToDate and stays calm under reduced motion', async () => {
    const pack = makePack({ identifier: 'morph-pack', addedToWhatsApp: false });
    const { rerender } = await render(
      <ThemeProvider>
        <WhatsAppButton pack={pack} onActivate={jest.fn()} />
      </ThemeProvider>
    );
    expect(screen.getByText('Zu WhatsApp hinzufügen')).toBeTruthy();
    mockWithTiming.mockClear();

    const syncedPack = makePack({ identifier: 'morph-pack', addedToWhatsApp: true });
    await act(() => {
      markPackSynced(syncedPack);
    });
    await rerender(
      <ThemeProvider>
        <WhatsAppButton pack={syncedPack} onActivate={jest.fn()} />
      </ThemeProvider>
    );
    expect(screen.getByText('In WhatsApp aktuell')).toBeTruthy();
    expect(mockWithTiming).toHaveBeenCalledWith(1, expect.objectContaining({ duration: Motion.quickGlideMs }));

    mockWithTiming.mockClear();
    mockReduceMotion = true;
    const updatedPack = makePack({
      identifier: 'morph-pack',
      addedToWhatsApp: true,
      stickers: [
        ...syncedPack.stickers,
        {
          fileName: 's1.webp',
          fileUri: 'file:///s1.webp',
          emojis: ['🎉'],
          isPlaceholder: false,
          sizeBytes: 1000,
          createdAt: 2,
        },
      ],
    });
    await rerender(
      <ThemeProvider>
        <WhatsAppButton pack={updatedPack} onActivate={jest.fn()} />
      </ThemeProvider>
    );
    expect(screen.getByText('In WhatsApp aktualisieren')).toBeTruthy();
    expect(mockWithTiming).not.toHaveBeenCalled();
  });

  it('ElementStrip renders layers cleanly under normal and reduced motion', async () => {
    const elements = [
      { kind: 'text' as const, id: 't1', label: 'HI', num: 1 },
      { kind: 'emoji' as const, id: 'e1', label: '🔥' },
    ];
    const { rerender } = await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <ElementStrip
            elements={elements}
            selectedId="t1"
            onSelect={jest.fn()}
            onRemove={jest.fn()}
            onMenu={jest.fn()}
            onReorder={jest.fn()}
          />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    expect(screen.getByLabelText('Text 1: HI')).toBeTruthy();

    mockReduceMotion = true;
    await rerender(
      <GestureHandlerRootView>
        <ThemeProvider>
          <ElementStrip
            elements={elements}
            selectedId={null}
            onSelect={jest.fn()}
            onRemove={jest.fn()}
            onMenu={jest.fn()}
            onReorder={jest.fn()}
          />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    expect(screen.getByLabelText('Sticker 🔥')).toBeTruthy();
  });

  it('WhatsAppButton rests while the pack is empty', async () => {
    const onActivate = jest.fn();
    const pack = makePack({ addedToWhatsApp: false, realStickerCount: 0, stickers: [] });
    await render(<ThemeProvider><WhatsAppButton pack={pack} onActivate={onActivate} /></ThemeProvider>);
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onActivate).not.toHaveBeenCalled();
  });
});
