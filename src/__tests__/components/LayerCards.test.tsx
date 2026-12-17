/** 17c (10.12.): Text / Stift / Sticker on the tablet: one big card, two small ones that grow on tap. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { LayerCards } from '../../components/EditorScreen/text/LayerCards';
import type { LayerTab } from '../../components/EditorScreen/text/LayerTools';
import { Text } from '../../components/ui/Text';
import { ThemeProvider } from '../../ThemeContext';

const part = (word: string) => <Text>{word}</Text>;

function show(tab: LayerTab, onGrow: (t: LayerTab) => void) {
  return render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <LayerCards
          tab={tab}
          onGrow={onGrow}
          strip={part('Leiste')}
          bodies={{ text: part('Alles Text'), pen: part('Alles Stift'), sticker: part('Alles Sticker') }}
          minis={{ text: part('Klein Text'), pen: part('Klein Stift'), sticker: part('Klein Sticker') }}
        />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

describe('LayerCards', () => {
  it('shows the open part big and the other two small', async () => {
    await show('pen', () => {});
    expect(screen.getByText('Alles Stift')).toBeTruthy();
    expect(screen.queryByText('Alles Text')).toBeNull();
    expect(screen.getByText('Klein Text')).toBeTruthy();
    expect(screen.getByText('Klein Sticker')).toBeTruthy();
    expect(screen.queryByText('Klein Stift')).toBeNull();
  });

  it('a tap on a small card makes it the big one', async () => {
    const onGrow = jest.fn<(t: LayerTab) => void>();
    await show('text', onGrow);
    await fireEvent.press(screen.getByLabelText('Sticker groß öffnen'));
    expect(onGrow).toHaveBeenCalledWith('sticker');
    await fireEvent.press(screen.getByLabelText('Seite 2 von 3'));
    expect(onGrow).toHaveBeenCalledWith('pen');
  });
});
