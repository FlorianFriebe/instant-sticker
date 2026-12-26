/** The one-screen save flow (#426): steps, still pictures, full packs and the WhatsApp buttons. */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { makeMutable } from 'react-native-reanimated';
import { SaveFlow } from '../../components/PreviewExportModal/SaveFlow';
import { ThemeProvider } from '../../ThemeContext';
import { Motion } from '../../theme';
import type { CreateStickerResult, StickerItemInfo, StickerPackInfo } from '../../types';

const stickers = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    fileName: `${i}.webp`,
    fileUri: `file:///live/${i}.webp`,
    stillUri: `file:///still/${i}.webp`,
    createdAt: 1,
    isPlaceholder: false,
  })) as StickerItemInfo[];
const pack = (name: string, count: number) =>
  ({ identifier: name, name, animated: true, realStickerCount: count, stickers: stickers(count) }) as StickerPackInfo;
const FULL = pack('GIFs', 30);
const NEXT = pack('GIFs 2', 6);
const RESULT = { packIdentifier: 'GIFs 2', packName: 'GIFs 2', needsWhatsAppActivation: false } as CreateStickerResult;

type Props = React.ComponentProps<typeof SaveFlow>;
const props = (over: Partial<Props> = {}): Props => ({
  visible: true,
  previewFrames: ['file:///s.webp'],
  previewFrameDurationMs: 0,
  loadingPreview: false,
  isAnimated: true,
  addsVersion: false,
  playback: 'loop',
  packs: [FULL, NEXT],
  target: { pack: NEXT, name: 'GIFs 2', fullPack: null },
  suggestedPackId: 'GIFs 2',
  ownPackId: null,
  savingInto: { pack: NEXT, name: 'GIFs 2', countBefore: 6, replaces: false },
  selectedEmoji: '😂',
  suggestedEmojis: [],
  saving: false,
  saveResult: null,
  canDeleteOriginal: true,
  originalDeleted: false,
  replacing: false,
  onReplacing: jest.fn(),
  onPickPack: jest.fn(),
  onCreatePack: jest.fn(),
  onSelectEmoji: jest.fn(),
  onSave: jest.fn<() => void>(),
  onReplace: jest.fn<() => void>(),
  onCancelSave: jest.fn(),
  onDeleteOriginal: jest.fn(),
  onOpenWhatsApp: jest.fn(),
  onActivatePack: jest.fn(async () => true),
  onDoneHome: jest.fn(),
  onOpenPack: jest.fn(),
  exit: { progress: makeMutable(0), active: false, place: null, flying: true },
  onAskHome: jest.fn(),
  onBack: jest.fn(),
  ...over,
});

async function show(over: Partial<Props> = {}) {
  const p = props(over);
  const ui = (more: Partial<Props>) => (
    <ThemeProvider>
      <GestureHandlerRootView testID="root">
        <SaveFlow {...p} {...more} />
      </GestureHandlerRootView>
    </ThemeProvider>
  );
  const view = await render(ui({}));
  await fireEvent(screen.getByTestId('save-flow'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 795 } } });
  return { p, update: (more: Partial<Props>) => view.rerender(ui(more)) };
}
const wait = (ms: number) => act(async () => { jest.advanceTimersByTime(ms); });

beforeEach(() => { jest.useFakeTimers(); });
afterEach(() => { jest.useRealTimers(); });

describe('choosing a pack', () => {
  it('shows packs with room as still pictures and saves into the suggested one', async () => {
    const { p } = await show();
    expect(screen.getByText('Wohin damit?')).toBeOnTheScreen();
    const tree = JSON.stringify(screen.toJSON());
    expect(tree).toContain('/still/0.webp');
    expect(tree).not.toContain('/live/');
    expect(screen.queryByLabelText(/^GIFs, Voll/)).toBeNull();
    await fireEvent.press(screen.getByLabelText('In „GIFs 2“ speichern'));
    expect(p.onSave).toHaveBeenCalledTimes(1);
  });

  it('shows full packs under "Alle" and leads to "Ersetzen"', async () => {
    const { p, update } = await show();
    await fireEvent.press(screen.getByLabelText('Alle'));
    await fireEvent.press(screen.getByLabelText('GIFs, Voll · 30 von 30'));
    expect(p.onPickPack).toHaveBeenCalledWith('GIFs');
    const target = { pack: NEXT, name: 'GIFs 2', fullPack: FULL };
    await update({ target });
    expect(screen.getByText('„GIFs“ ist voll, weiter in „GIFs 2“')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Ersetzen'));
    expect(p.onReplacing).toHaveBeenCalledWith(true);
  });

  it('replaces only once a sticker is chosen', async () => {
    const { p } = await show({ replacing: true, target: { pack: NEXT, name: 'GIFs 2', fullPack: FULL } });
    await fireEvent(screen.getByTestId('replace-grid'), 'layout', { nativeEvent: { layout: { width: 358, height: 300 } } });
    expect(screen.getByRole('button', { name: 'Ersetzen' })).toBeDisabled();
    await fireEvent.press(screen.getByLabelText('Sticker 10 ersetzen'));
    await fireEvent.press(screen.getByRole('button', { name: 'Ersetzen' }));
    expect(p.onReplace).toHaveBeenCalledWith('9.webp');
  });

  it('creates a pack by name', async () => {
    const { p } = await show();
    await fireEvent.press(screen.getByLabelText('Neues Pack'));
    await fireEvent.changeText(screen.getByLabelText('Name des Packs'), ' Katzen ');
    await fireEvent.press(screen.getByLabelText('Anlegen'));
    expect(p.onCreatePack).toHaveBeenCalledWith('Katzen');
  });
});

describe('making the sticker', () => {
  it('shows percent and "Abbrechen" only when it takes longer', async () => {
    const { p } = await show({ saving: true });
    expect(screen.getByText('Wird erstellt …')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Zur Startseite')).toBeNull();
    await wait(Motion.progressDetailsMs - 50);
    expect(screen.queryByText('Abbrechen')).toBeNull();
    await wait(100);
    await fireEvent.press(screen.getByText('Abbrechen'));
    expect(p.onCancelSave).toHaveBeenCalledTimes(1);
  });

  it('brings the buttons once the dots are clearing', async () => {
    const { update } = await show({ saving: true });
    await update({ saving: true, saveResult: RESULT });
    expect(screen.queryByLabelText('In WhatsApp aktualisieren')).toBeNull();
    await wait(Motion.progressClearMs);
    expect(screen.getByText('Gespeichert')).toBeOnTheScreen();
    expect(screen.getByLabelText('GIFs 2, 7 von 30')).toBeOnTheScreen();
  });
});

describe('after saving', () => {
  const saved = async (over: Partial<Props> = {}) => {
    const shown = await show({ saveResult: RESULT, ...over });
    await wait(Motion.progressClearMs);
    return shown;
  };

  it('unlocks WhatsApp only after it took the pack', async () => {
    const { p } = await saved();
    await fireEvent.press(screen.getByLabelText('Zu WhatsApp'));
    expect(p.onOpenWhatsApp).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('In WhatsApp aktualisieren'));
    expect(p.onActivatePack).toHaveBeenCalledWith('GIFs 2');
    expect(screen.getByLabelText('In WhatsApp aktuell')).toBeOnTheScreen();
    expect(screen.getByText('Fertig')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Zu WhatsApp'));
    expect(p.onOpenWhatsApp).toHaveBeenCalledTimes(1);
  });

  it('says so when WhatsApp declines, and can try again', async () => {
    await saved({ onActivatePack: async () => false });
    await fireEvent.press(screen.getByLabelText('In WhatsApp aktualisieren'));
    expect(screen.getByText(/nicht übernommen/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'In WhatsApp aktualisieren' })).toBeEnabled();
  });

  it('offers a new pack to WhatsApp, opens it and deletes the original', async () => {
    const { p } = await saved({ saveResult: { ...RESULT, needsWhatsAppActivation: true } });
    expect(screen.getByLabelText('Zu WhatsApp hinzufügen')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Zum Pack'));
    expect(p.onOpenPack).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByText('Original löschen'));
    expect(p.onDeleteOriginal).toHaveBeenCalledTimes(1);
  });

  it('keeps the count when a sticker was replaced', async () => {
    await saved({ savingInto: { pack: FULL, name: 'GIFs', countBefore: 30, replaces: true } });
    expect(screen.getByLabelText('GIFs 2, 30 von 30')).toBeOnTheScreen();
  });

  it('says that the old sticker stays when a version is added', async () => {
    await show({ addsVersion: true });
    expect(screen.getByText('Der alte Sticker bleibt, dieser kommt dazu.')).toBeTruthy();
  });
});
