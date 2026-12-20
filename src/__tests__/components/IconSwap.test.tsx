/** Verifies IconSwap and AnimatedCount render cleanly and update on key/value changes. */
import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from '../../components/ui/Text';
import { AnimatedCount, IconSwap } from '../../motion';

it('renders the latest icon when IconSwap key changes', async () => {
  const { rerender } = await render(
    <IconSwap iconKey="play" effect="spin">
      <Text>PLAY</Text>
    </IconSwap>
  );
  expect(screen.getByText('PLAY')).toBeTruthy();

  await rerender(
    <IconSwap iconKey="pause" effect="spin">
      <Text>PAUSE</Text>
    </IconSwap>
  );
  expect(screen.getByText('PAUSE')).toBeTruthy();
});

it('renders updated counter text in AnimatedCount', async () => {
  const { rerender } = await render(<AnimatedCount value={1} text="1 ausgewählt" />);
  expect(screen.getByText('1 ausgewählt')).toBeTruthy();

  await rerender(<AnimatedCount value={3} text="3 ausgewählt" />);
  expect(screen.getByText('3 ausgewählt')).toBeTruthy();
});
