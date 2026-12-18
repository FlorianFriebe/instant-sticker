/** A claimed warning opens the sound dialog; missing and failed native checks stay quiet. */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { WaStickerBridge } from '../native/waSticker';
import { currentDialog, resetDialogsForTest } from '../components/ui/appDialog';
import { warnAboutStickerSound } from '../app/stickerSoundWarning';

jest.mock('../native/waSticker', () => ({
  WaStickerBridge: { claimStickerSoundWarning: jest.fn() },
}));

const claim = jest.mocked(WaStickerBridge.claimStickerSoundWarning);

beforeEach(() => {
  claim.mockReset();
  resetDialogsForTest();
});

describe('sticker sound warning', () => {
  it('only displays a claimed warning', async () => {
    claim.mockResolvedValueOnce('com.whatsapp').mockResolvedValueOnce(null);
    await warnAboutStickerSound('pack');
    expect(claim).toHaveBeenCalledWith('pack', false);
    expect(currentDialog()).toMatchObject({
      title: 'WhatsApp spielt den Ton noch nicht',
      tone: 'sound',
      buttons: [{ label: 'WhatsApp aktualisieren' }, { label: 'OK' }],
    });
    resetDialogsForTest();
    await warnAboutStickerSound('pack');
    expect(currentDialog()).toBeNull();
  });

  it('shows only OK for the Business warning after activation', async () => {
    claim.mockResolvedValueOnce('com.whatsapp.w4b');
    await warnAboutStickerSound('pack', true);
    expect(claim).toHaveBeenCalledWith('pack', true);
    expect(currentDialog()).toMatchObject({
      title: 'WhatsApp Business spielt den Ton noch nicht',
      message: 'Das Pack kommt ohne Ton an. Mit dem normalen WhatsApp hörst du den Ton.',
      tone: 'sound',
      buttons: [{ label: 'OK' }],
    });
  });

  it('does not interrupt saving on native failure', async () => {
    claim.mockRejectedValue(new Error('unavailable'));
    await warnAboutStickerSound('pack');
    expect(currentDialog()).toBeNull();
  });
});
