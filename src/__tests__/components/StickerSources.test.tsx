import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StickerSources } from '../../components/EditorScreen/text/StickerSources';
import { ThemeProvider } from '../../ThemeContext';

async function show() {
  const onAddEmoji = jest.fn<(emoji: string) => void>();
  await render(
    <ThemeProvider>
      <StickerSources canAdd onAddEmoji={onAddEmoji} onAddImage={() => {}} />
    </ThemeProvider>
  );
  return { onAddEmoji };
}

describe('StickerSources (keyboard style)', () => {
  it('marks the tapped category in the bar', async () => {
    await show();
    expect(screen.getByRole('button', { name: 'Gesichter', selected: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tiere' }));
    expect(screen.getByRole('button', { name: 'Tiere', selected: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Gesichter', selected: false })).toBeTruthy();
  });

  it('turns the bar into the search field and shows the results', async () => {
    const { onAddEmoji } = await show();
    await fireEvent.press(screen.getByLabelText('Sticker suchen'));
    await fireEvent.changeText(screen.getByLabelText('Sticker suchen'), 'katze');
    expect(screen.queryByRole('button', { name: 'Tiere' })).toBeNull();
    const hits = screen.getAllByLabelText(/einfügen$/);
    expect(hits.length).toBeGreaterThan(0);
    await fireEvent.press(hits[0]!);
    expect(onAddEmoji).toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('Suche schließen'));
    expect(screen.getByRole('button', { name: 'Tiere' })).toBeTruthy();
  });

  it('hides the categories for the gallery', async () => {
    await show();
    await fireEvent.press(screen.getByLabelText('Galerie'));
    expect(screen.getByRole('button', { name: 'Galerie', selected: true })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Tiere' })).toBeNull();
    expect(screen.getByLabelText('Sticker suchen')).toBeTruthy();
  });
});
