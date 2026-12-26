/** Only single photos shared: the Magnet says what it misses, the gallery shows the card. */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { askForAllPhotos, warnAboutSinglePhotos } from '../app/photoAccess';
import { PartialAccessCard } from '../components/CreateTab/PartialAccessCard';
import { usePartialAccess } from '../components/CreateTab/usePartialAccess';
import { currentDialog, resetDialogsForTest } from '../components/ui/appDialog';
import { WaStickerBridge } from '../native/waSticker';
import { ThemeProvider } from '../ThemeContext';

describe('single photos only', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    resetDialogsForTest();
  });

  it('warns when the Magnet goes on, and not with full access', async () => {
    const access = jest.spyOn(WaStickerBridge, 'getMediaAccess').mockResolvedValue('full');
    await warnAboutSinglePhotos();
    expect(currentDialog()).toBeNull();
    access.mockResolvedValue('partial');
    await warnAboutSinglePhotos();
    expect(currentDialog()?.buttons.map((b) => b.label)).toEqual(['Alle Fotos erlauben', 'Später']);
  });

  it('opens the app settings when Android shows no dialog', async () => {
    const settings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    const ask = jest.spyOn(WaStickerBridge, 'requestAllMedia').mockResolvedValue('partial');
    expect(await askForAllPhotos()).toBe('partial');
    expect(settings).toHaveBeenCalledTimes(1);
    ask.mockResolvedValue('full');
    expect(await askForAllPhotos()).toBe('full');
    expect(settings).toHaveBeenCalledTimes(1);
  });

  it('shows the card only while single photos are shared', async () => {
    jest.spyOn(WaStickerBridge, 'getMediaAccess').mockResolvedValue('partial');
    jest.spyOn(WaStickerBridge, 'requestAllMedia').mockResolvedValue('full');
    const { result } = await renderHook(() => usePartialAccess(true));
    await waitFor(() => expect(result.current.shown).toBe(true));
    await act(() => result.current.allowAll());
    expect(result.current.shown).toBe(false);
  });

  it('the card has one way on', async () => {
    const onAllowAll = jest.fn();
    await render(<ThemeProvider><PartialAccessCard onAllowAll={onAllowAll} /></ThemeProvider>);
    await fireEvent.press(screen.getByRole('button', { name: 'Ändern' }));
    expect(onAllowAll).toHaveBeenCalledTimes(1);
  });
});
