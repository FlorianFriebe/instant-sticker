/** Above the gallery while Android shares only single photos: says what is missing, and how to change it. */
import { StyleSheet } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { Button, Card } from '../ui';
import { Text } from '../ui/Text';

export function PartialAccessCard({ onAllowAll }: { onAllowAll: () => void }) {
  const { colors } = useTheme();
  return (
    <Card style={styles.card}>
      <Text style={[styles.text, { color: colors.textPrimary }]}>
        Du siehst nur freigegebene Fotos. Neue Screenshots fehlen hier.
      </Text>
      <Button label="Ändern" variant="secondary" height={40} onPress={onAllowAll} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', padding: Space.md, gap: Space.md },
  text: { flex: 1, fontFamily: Fonts.regular, fontSize: FontSize.body, lineHeight: FontSize.body * 1.4 },
});
