/** The main tabs of the bottom nav: their order, names and icons, and the label drawn for one of them. */
import { StyleSheet } from 'react-native';
import { PlusSquare, Stack } from '../icons';
import { useTheme } from '../ThemeContext';
import { Fonts, FontSize } from '../theme';
import { PlusSquareSolid } from './PlusSquareSolid';
import { LabelText } from './ui/Text';

export type MainTab = 'create' | 'packs';

const TABS: Record<MainTab, { label: string; Icon: typeof PlusSquare }> = {
  create: { label: 'Erstellen', Icon: PlusSquare },
  packs: { label: 'Packs', Icon: Stack },
};
/** Left-to-right order of the main tabs (also used for the content slide direction). */
export const MAIN_TABS: MainTab[] = ['create', 'packs'];

const ICON_SIZE = 20;

/** Icon and name of a tab: solid on the chosen colour inside the marker, a grey line outside. */
export function NavTabLabel({ tab, on }: { tab: MainTab; on: boolean }) {
  const { colors } = useTheme();
  const { label, Icon } = TABS[tab];
  const color = on ? colors.navAccentOn : colors.navText;
  return (
    <>
      {on && tab === 'create' ? (
        <PlusSquareSolid size={ICON_SIZE} color={color} />
      ) : (
        <Icon size={ICON_SIZE} color={color} weight={on ? 'fill' : 'bold'} />
      )}
      <LabelText style={[styles.label, { color, fontFamily: on ? Fonts.semibold : Fonts.medium }]}>{label}</LabelText>
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: FontSize.lg },
});
