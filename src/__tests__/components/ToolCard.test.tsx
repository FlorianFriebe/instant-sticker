/** 17a/b (10.12.): on the tablet every part of a tool tab stands in its own card; phones keep the dial. */
import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ControlSizeProvider } from '../../components/ui/controlSize';
import { ToolCard, ToolCardGrid } from '../../components/ui/ToolCard';
import { circularPage } from '../../components/EditorScreen/wide/CardPager';
import { Text } from '../../components/ui/Text';
import { ThemeProvider } from '../../ThemeContext';

function show(cards: boolean, columns: 1 | 2 = 2) {
  return render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <ControlSizeProvider wide={cards} columns={cards ? columns : 1} cards={cards}>
          <ToolCardGrid>
            <ToolCard title="Rundung" value="12 %">
              <Text>Regler A</Text>
            </ToolCard>
            <ToolCard title="Kontur" value="Aus">
              <Text>Regler B</Text>
            </ToolCard>
          </ToolCardGrid>
        </ControlSizeProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

describe('ToolCard', () => {
  it('cycles card pages in both directions', () => {
    expect(circularPage(0, -1, 3)).toBe(2);
    expect(circularPage(2, 1, 3)).toBe(0);
    expect(circularPage(0, -1, 2)).toBe(1);
    expect(circularPage(0, 1, 2)).toBe(1);
  });
  it('shows name and value of every card on the tablet', async () => {
    await show(true);
    expect(screen.getByText('Rundung')).toBeTruthy();
    expect(screen.getByText('12 %')).toBeTruthy();
    expect(screen.getByText('Kontur')).toBeTruthy();
    expect(screen.getByText('Regler B')).toBeTruthy();
    for (const card of screen.getAllByTestId('tool-card')) expect(card).toHaveStyle({ flex: 1 });
  });

  it('across (one column) shows the cards below each other', async () => {
    await show(true, 1);
    expect(screen.getByText('Rundung')).toBeTruthy();
    expect(screen.getByText('Kontur')).toBeTruthy();
    for (const card of screen.getAllByTestId('tool-card')) expect(card).toHaveStyle({ flex: 1 });
  });

  it('shows only the content on phones', async () => {
    await show(false);
    expect(screen.queryByText('Rundung')).toBeNull();
    expect(screen.getByText('Regler A')).toBeTruthy();
  });
});
