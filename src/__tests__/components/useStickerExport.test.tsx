/** Which pack the save sheet selects (#422): suggested, tapped, freshly created. */
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { useStickerExport } from '../../components/EditorScreen/useStickerExport';
import { WaStickerBridge } from '../../native/waSticker';
import type { StickerPackInfo } from '../../types';

const pack = (name: string, count: number, usedAt = 0) =>
  ({
    identifier: `id-${name}`,
    name,
    animated: true,
    realStickerCount: count,
    stickers: [{ fileName: `${name}.webp`, createdAt: usedAt, isPlaceholder: false }],
  }) as StickerPackInfo;

type Args = Parameters<typeof useStickerExport>[0];
const args = (packs: StickerPackInfo[], more: Partial<Args> = {}): Args =>
  ({
    media: { uri: 'file:///a.gif', kind: 'gif' },
    originalUri: 'file:///a.gif',
    editorId: 'e',
    packs,
    isAnimated: true,
    styleConfig: { texts: [] },
    onPacksUpdated: async () => {},
    project: {},
    ...more,
  }) as unknown as Args;

const FULL = pack('GIFs', 30, 9);
const NEXT = pack('GIFs 2', 6, 1);

afterEach(() => { jest.restoreAllMocks(); });

describe('useStickerExport pack choice', () => {
  it('starts in the follow-up of a full pack', async () => {
    const { result } = await renderHook(() => useStickerExport(args([FULL, NEXT])));
    expect(result.current.selectedPackId).toBe('id-GIFs 2');
  });

  it('keeps the full pack of a sticker that is edited again', async () => {
    const { result } = await renderHook(() =>
      useStickerExport(args([FULL, NEXT], { preferredPackId: 'id-GIFs', replaceFileName: 'GIFs.webp' }))
    );
    expect(result.current.selectedPackId).toBe('id-GIFs');
  });

  it('goes on in the pack with room when a full one is tapped', async () => {
    const save = jest.spyOn(WaStickerBridge, 'createAndAddSticker').mockRejectedValue({ code: 'EXPORT_CANCELLED' });
    const { result } = await renderHook(() => useStickerExport(args([FULL, NEXT])));
    await act(async () => result.current.pickPack('id-GIFs'));
    expect(result.current.target.fullPack?.name).toBe('GIFs');
    await act(async () => result.current.saveSticker());
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ targetPackIdentifier: 'id-GIFs 2' }));
  });

  it('replaces a sticker of the full pack', async () => {
    const save = jest.spyOn(WaStickerBridge, 'createAndAddSticker').mockRejectedValue({ code: 'EXPORT_CANCELLED' });
    const { result } = await renderHook(() => useStickerExport(args([FULL, NEXT])));
    await act(async () => result.current.pickPack('id-GIFs'));
    await act(async () => result.current.replaceAndSave('GIFs.webp'));
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ targetPackIdentifier: 'id-GIFs', replaceFileName: 'GIFs.webp' })
    );
    expect(result.current.savingInto).toMatchObject({ countBefore: 30, replaces: true });
  });

  it('makes the follow-up pack while saving when none has room', async () => {
    const made = pack('GIFs 2', 0);
    const create = jest.spyOn(WaStickerBridge, 'createPack').mockResolvedValue([FULL, made]);
    const save = jest.spyOn(WaStickerBridge, 'createAndAddSticker').mockRejectedValue({ code: 'EXPORT_CANCELLED' });
    const { result } = await renderHook(() => useStickerExport(args([FULL])));
    await act(async () => result.current.saveSticker());
    expect(create).toHaveBeenCalledWith('GIFs 2', true);
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ targetPackIdentifier: 'id-GIFs 2' }));
  });

  it('selects a pack right after creating it', async () => {
    const created = pack('Neu', 0);
    let packs = [NEXT];
    jest.spyOn(WaStickerBridge, 'createPack').mockImplementation(async () => [NEXT, created]);
    const { result } = await renderHook(() =>
      useStickerExport(args(packs, { onPacksUpdated: async () => void (packs = [NEXT, created]) }))
    );
    await act(async () => result.current.addPack('Neu'));
    expect(result.current.selectedPackId).toBe('id-Neu');
  });

  it('replaces the sticker saved a moment ago instead of making a second one', async () => {
    const saved = { packIdentifier: 'id-GIFs 2', stickerFileName: 'one.webp', packName: 'GIFs 2' };
    const save = jest.spyOn(WaStickerBridge, 'createAndAddSticker').mockResolvedValue(saved as never);
    const onStored = jest.fn();
    const { result } = await renderHook(() => useStickerExport(args([NEXT], { onStored })));
    await act(async () => result.current.saveSticker());
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ replaceFileName: undefined }));
    expect(onStored).toHaveBeenCalledTimes(1);
    save.mockResolvedValue({ ...saved, stickerFileName: 'two.webp' } as never);
    await act(async () => result.current.saveSticker());
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ replaceFileName: 'one.webp' }));
    expect(result.current.replacesFileName).toBe('two.webp');
  });
});
