/** The same filter surface and accessible selection/actions are used throughout media screens. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Chip } from '../../components/ui/Chip';
import { GalleryFilterBar } from '../../components/CreateTab/GalleryFilterBar';
import { PackFilterBar } from '../../components/PacksTab/PackFilterBar';
import { LibraryFilters } from '../../components/AllStickers/LibraryFilters';
import { ThemeProvider } from '../../ThemeContext';
import { FilterControl, Radii } from '../../theme';

function assertFilterShape(name: string) {
  const button = screen.getByRole('button', { name });
  const style = StyleSheet.flatten(button.props.style);
  expect(style.borderRadius).toBe(Radii.control);
  expect(style.height).toBe(FilterControl.height);
  expect(button.props.hitSlop.top + style.height + button.props.hitSlop.bottom).toBe(FilterControl.touchSize);
  return button;
}

describe('Shared filter controls (#378)', () => {
  it('keeps the accessible label, selection state and press action for icon-only filters', async () => {
    const onPress = jest.fn();
    await render(<ThemeProvider initialMode="dark">
      <Chip label="Filter (aktiv)" iconOnly selected marked onPress={onPress} />
    </ThemeProvider>);
    const button = assertFilterShape('Filter (aktiv)');
    expect(button.props.accessibilityState.selected).toBe(true);
    expect(screen.queryByText('Filter (aktiv)')).toBeNull();
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('uses the editor corners for all gallery filters and the fixed filter action', async () => {
    const select = jest.fn();
    const open = jest.fn();
    await render(<GestureHandlerRootView><ThemeProvider>
      <GalleryFilterBar filter="screenshots" onSelectFilter={select} sortAsc={false}
        onToggleSort={() => {}} onOpenFilters={open} filtersActive />
    </ThemeProvider></GestureHandlerRootView>);
    for (const label of ['Alle', 'Screens', 'Videos & GIFs', 'Favoriten', 'Filter (aktiv)']) assertFilterShape(label);
    expect(screen.getByRole('button', { name: 'Screens', selected: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Favoriten' }));
    expect(select).toHaveBeenCalledWith('favorites');
    await fireEvent.press(screen.getByRole('button', { name: 'Filter (aktiv)' }));
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('keeps all pack filters and layout/search/sort actions reachable', async () => {
    const select = jest.fn();
    const toggle = jest.fn();
    await render(<GestureHandlerRootView><ThemeProvider>
      <PackFilterBar kind="all" onKind={select} onSearch={() => {}} onSort={() => {}}
        layout="grid" onToggleLayout={toggle} />
    </ThemeProvider></GestureHandlerRootView>);
    for (const label of ['Alle', 'Animiert', 'Statisch', 'Sticker suchen', 'Packs sortieren', 'Als Liste zeigen']) {
      assertFilterShape(label);
    }
    await fireEvent.press(screen.getByRole('button', { name: 'Statisch' }));
    expect(select).toHaveBeenCalledWith('static');
    await fireEvent.press(screen.getByRole('button', { name: 'Als Liste zeigen' }));
    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it('shares the filter shape in the sticker library and keeps duplicates conditional', async () => {
    const select = jest.fn();
    const view = await render(<GestureHandlerRootView><ThemeProvider>
      <LibraryFilters filter="recent" hasDuplicates={false} onSelect={select} />
    </ThemeProvider></GestureHandlerRootView>);
    assertFilterShape('Zuletzt');
    expect(screen.queryByRole('button', { name: 'Doppelte' })).toBeNull();
    await view.rerender(<GestureHandlerRootView><ThemeProvider>
      <LibraryFilters filter="recent" hasDuplicates onSelect={select} />
    </ThemeProvider></GestureHandlerRootView>);
    await fireEvent.press(assertFilterShape('Doppelte'));
    expect(select).toHaveBeenCalledWith('duplicates');
  });
});
