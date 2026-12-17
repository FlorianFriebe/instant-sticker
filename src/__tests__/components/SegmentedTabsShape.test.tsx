/** Editor sub-tab bars take the corners of the editor buttons (#339). */
import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SegmentedTabs } from '../../components/ui/SegmentedTabs';
import { Radii } from '../../theme';
import { ThemeProvider } from '../../ThemeContext';

const options = [{ value: 'a', label: 'Eins' }, { value: 'b', label: 'Zwei' }];

async function radiusOf(shape?: 'pill' | 'control') {
  await render(
    <GestureHandlerRootView><ThemeProvider>
      <SegmentedTabs options={options} value="a" onChange={() => {}} shape={shape} />
    </ThemeProvider></GestureHandlerRootView>
  );
  return StyleSheet.flatten(screen.getAllByRole('tab')[0]!.props.style).borderRadius;
}

describe('SegmentedTabs shape', () => {
  it('uses the button corners with shape="control"', async () => {
    expect(await radiusOf('control')).toBe(Radii.control);
  });
  it('stays a pill by default', async () => {
    expect(await radiusOf()).toBe(Radii.pill);
  });
});
