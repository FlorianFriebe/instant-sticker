import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SaveSuccessContent } from '../../components/PreviewExportModal/SaveSuccessContent';
import { ThemeProvider } from '../../ThemeContext';
import type { CreateStickerResult } from '../../types';

const result: CreateStickerResult = {
  packIdentifier: 'p1',
  packName: 'Katzen',
  animated: false,
  stickerFileName: 's.webp',
  stickerUri: 'file:///s.webp',
  sizeBytes: 1000,
  frameCount: 1,
  needsWhatsAppActivation: false,
  whatsAppPromptLaunched: false,
};

async function setup(addResult: boolean) {
  const onAdd = jest.fn(async () => addResult);
  const onOpenWhatsApp = jest.fn();
  const onOpenPack = jest.fn();
  await render(
    <ThemeProvider>
      <SaveSuccessContent
        result={result}
        countAfter={13}
        frames={[]}
        activeFrameIdx={0}
        canDeleteOriginal={false}
        originalDeleted={false}
        onOpenWhatsApp={onOpenWhatsApp}
        onAddToWhatsApp={onAdd}
        onHome={() => {}}
        onOpenPack={onOpenPack}
        onDeleteOriginal={() => {}}
      />
    </ThemeProvider>
  );
  return { onAdd, onOpenWhatsApp, onOpenPack };
}

describe('SaveSuccessContent', () => {
  it('asks to update the pack first, even when WhatsApp already has it', async () => {
    const { onOpenWhatsApp } = await setup(true);
    expect(screen.getByLabelText('Pack aktualisieren')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Zu WhatsApp'));
    expect(onOpenWhatsApp).not.toHaveBeenCalled();
  });

  it('enables "Zu WhatsApp" once the update went through', async () => {
    const { onAdd, onOpenWhatsApp } = await setup(true);
    await fireEvent.press(screen.getByLabelText('Pack aktualisieren'));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('In WhatsApp aktualisiert')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Zu WhatsApp'));
    expect(onOpenWhatsApp).toHaveBeenCalledTimes(1);
  });

  it('keeps step 1 when WhatsApp declines', async () => {
    await setup(false);
    await fireEvent.press(screen.getByLabelText('Pack aktualisieren'));
    expect(await screen.findByText(/nicht übernommen/)).toBeTruthy();
    expect(screen.getByLabelText('Pack aktualisieren')).toBeTruthy();
  });

  it('"Zum Pack" opens the pack', async () => {
    const { onOpenPack } = await setup(true);
    await fireEvent.press(screen.getByLabelText('Zum Pack'));
    expect(onOpenPack).toHaveBeenCalledTimes(1);
  });
});
