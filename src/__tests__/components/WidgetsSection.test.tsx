/** Settings › Aussehen: the list of placed widgets and the way to each one's page. */
import { afterEach, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { WidgetsSection } from '../../components/Settings/WidgetsSection';
import { WaStickerBridge } from '../../native/waSticker';
import { ThemeProvider } from '../../ThemeContext';

afterEach(() => {
  jest.restoreAllMocks();
});

const show = () => render(<ThemeProvider><WidgetsSection /></ThemeProvider>);

it('lists every widget with its colour and opens its page', async () => {
  jest.spyOn(WaStickerBridge, 'getPlacedWidgets').mockResolvedValue([
    { id: 7, name: 'Neuer Sticker', color: '#22406B', colorName: 'Nachtblau' },
    { id: 9, name: 'Zuletzt gemacht', color: '#FF6117', colorName: 'Wie die App' },
  ]);
  const open = jest.spyOn(WaStickerBridge, 'openWidgetSettings').mockResolvedValue();
  const view = await show();
  expect(view.getByText('Farbe: Wie die App')).toBeTruthy();
  await fireEvent.press(view.getByText('Neuer Sticker'));
  expect(open).toHaveBeenCalledWith(7);
});

it('says how to add one when there is none', async () => {
  const view = await show();
  expect(view.getByText(/Noch kein Widget/)).toBeTruthy();
});
