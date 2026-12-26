/** Packs and Sticker-Magnet settings: a failed save is reported and never looks like a success. */
import { afterEach, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { usePacks } from '../app/usePacks';
import { useStickerCatch } from '../app/useStickerCatch';
import { useFangRules } from '../components/FangRules/useFangRules';
import { usePackSelection } from '../components/PacksTab/usePackSelection';
import { usePacksTab } from '../components/PacksTab/usePacksTab';
import { showDialog, showError } from '../components/ui/appDialog';
import { WaStickerBridge } from '../native/waSticker';
import type { StickerPackInfo } from '../types';

jest.mock('../components/ui/appDialog', () => ({ showDialog: jest.fn(), showError: jest.fn(), showInfo: jest.fn() }));

const fail = () => Promise.reject(new Error('Speicher voll'));
const pack = (identifier: string) =>
  ({
    identifier,
    name: identifier,
    realStickerCount: 1,
    animated: false,
    stickers: [{ fileName: `${identifier}.webp`, isPlaceholder: false }],
  }) as unknown as StickerPackInfo;

afterEach(() => {
  jest.restoreAllMocks();
  jest.mocked(showError).mockClear();
  jest.mocked(showDialog).mockClear();
});

it('pack changes answer whether they worked and name what failed', async () => {
  const { result } = await renderHook(() => usePacks());
  jest.spyOn(WaStickerBridge, 'deletePack').mockImplementation(fail);
  jest.spyOn(WaStickerBridge, 'renamePack').mockResolvedValue([pack('a')]);
  let deleted = true;
  let renamed = false;
  await act(async () => { deleted = await result.current.deletePack('a'); });
  await act(async () => { renamed = await result.current.renamePack('a', 'Neu'); });
  expect([deleted, renamed]).toEqual([false, true]);
  expect(showError).toHaveBeenCalledTimes(1);
  expect(showError).toHaveBeenCalledWith('Pack nicht gelöscht', expect.any(Error));
});

it('merging says nothing about success when the old pack could not be deleted', async () => {
  jest.spyOn(WaStickerBridge, 'copyStickerToPack').mockResolvedValue(undefined as never);
  const showToast = jest.fn();
  let works = false;
  const { result } = await renderHook(() =>
    usePackSelection({
      packs: [pack('a'), pack('b')],
      active: true,
      onDeletePack: async () => works,
      onRefresh: () => {},
      onShareOne: jest.fn(),
      showToast,
    })
  );
  await act(async () => result.current.start('a'));
  await act(async () => result.current.start('b'));
  const mergeNow = async () => {
    await act(async () => result.current.merge());
    await act(async () => jest.mocked(showDialog).mock.lastCall?.[0].buttons?.[0]?.onPress?.());
  };
  await mergeNow();
  expect(showToast).not.toHaveBeenCalled();
  works = true;
  await mergeNow();
  expect(showToast).toHaveBeenCalledTimes(1);
});

it('the new-pack sheet keeps the name until the pack exists', async () => {
  let works = false;
  const { result } = await renderHook(() =>
    usePacksTab({
      packs: [],
      onRefresh: () => {},
      onCreatePack: async () => works,
      onRenamePack: async () => true,
      onDeletePack: async () => true,
      onDeleteSticker: async () => true,
      onSetPackTrayIcon: async () => true,
      openRequest: null,
      createPackRequest: null,
    } as unknown as Parameters<typeof usePacksTab>[0])
  );
  await act(async () => result.current.setNewName('Katzen'));
  await act(async () => result.current.handleSaveNewPack());
  expect(result.current.newName).toBe('Katzen');
  works = true;
  await act(async () => result.current.handleSaveNewPack());
  expect(result.current.newName).toBe('');
});

it('Sticker-Magnet switches go back when saving fails', async () => {
  jest.spyOn(WaStickerBridge, 'updateOverlaySettings').mockImplementation(fail);
  jest.spyOn(WaStickerBridge, 'setAppValue').mockImplementation(fail);
  const { result } = await renderHook(() => ({ magnet: useStickerCatch(), rules: useFangRules(false) }));
  await act(async () => result.current.magnet.changeSettings({ autoOpenEnabled: true }));
  expect(result.current.magnet.overlaySettings.autoOpenEnabled).toBe(false);
  const before = result.current.rules.rules;
  await act(async () => result.current.rules.update({}));
  expect(result.current.rules.rules).toBe(before);
  expect(showError).toHaveBeenCalledTimes(2);
});

it('a capture that could not be removed is reported back', async () => {
  jest.spyOn(WaStickerBridge, 'removeCapturedItem').mockImplementation(fail);
  const { result } = await renderHook(() => useStickerCatch());
  let removed = true;
  await act(async () => { removed = await result.current.removeInboxItem('a'); });
  expect(removed).toBe(false);
  expect(showError).toHaveBeenCalledWith('Aufnahme nicht entfernt', expect.any(Error));
});
