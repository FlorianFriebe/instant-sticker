import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { TabContent } from '../../motion';
import { Button, buttonsColumn, contentColumn } from '../ui';
import { CatchArt } from './CatchArt';
import { GalleryArt } from './GalleryArt';
import { useOnboardingActions } from './useOnboardingActions';
import { WelcomeArt } from './WelcomeArt';

interface OnboardingProps {
  /** Called after the last step or "Überspringen"; the flag is already saved. */
  onDone: () => void;
  onWatcherChanged: (running: boolean) => void;
}

interface Page {
  art: React.ReactNode;
  title: string;
  text: string;
  primary: string;
  secondary?: string;
}

const PAGES: Page[] = [
  {
    art: <WelcomeArt />,
    title: 'Sticker aus allem, was du siehst.',
    text: 'Screenshots, Bildschirmaufnahmen, GIFs und Videos werden zu WhatsApp-Stickern. Statisch oder animiert.',
    primary: 'Los geht’s',
  },
  {
    art: <GalleryArt />,
    title: 'Zugriff auf deine Galerie',
    text: 'Damit du Aufnahmen auswählen kannst und Sticker-Magnet neue Screenshots findet. Nichts verlässt dein Handy.',
    primary: 'Zugriff erlauben',
    secondary: 'Später',
  },
  {
    art: <CatchArt />,
    title: 'Sticker-Magnet einschalten',
    text: 'Neue Screenshots und Aufnahmen landen automatisch in der App. Über die Schnelleinstellungen schaltest du ihn jederzeit ein und aus.',
    primary: 'Einschalten',
    secondary: 'Kachel hinzufügen',
  },
];

/** Three intro screens shown once on first start. */
export const Onboarding: React.FC<OnboardingProps> = ({ onDone, onWatcherChanged }) => {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const actions = useOnboardingActions(onWatcherChanged);
  const page = PAGES[Math.min(index, PAGES.length - 1)]!;
  const last = index === PAGES.length - 1;

  const done = () => {
    void actions.finish();
    onDone();
  };
  const next = () => (last ? done() : setIndex(index + 1));

  const onPrimary = async () => {
    if (index === 1) await actions.requestGallery();
    if (index === 2) await actions.enableWatcher();
    next();
  };

  const onSecondary = async () => {
    if (index === 2) await actions.addQuickTile();
    else next();
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={styles.header}>
        <View style={styles.dots} accessibilityLabel={`Schritt ${index + 1} von ${PAGES.length}`}>
          {PAGES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === index && styles.dotActive,
                { backgroundColor: i === index ? colors.accent : colors.handle },
              ]}
            />
          ))}
        </View>
        <Pressable onPress={done} accessibilityRole="button" hitSlop={Space.md}>
          <Text style={[styles.skip, { color: colors.textSecondary }]}>Überspringen</Text>
        </Pressable>
      </View>

      <TabContent tabKey={String(index)} direction={index === 0 ? 0 : 1} style={styles.step}>
        <View style={styles.artArea}>{page.art}</View>

        <View style={styles.footer}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>{page.title}</Text>
          <Text style={[styles.text, { color: colors.textSecondary }]}>{page.text}</Text>
          <Button label={page.primary} onPress={onPrimary} style={styles.primary} />
          {page.secondary ? (
            <Button label={page.secondary} variant="text" height={40} onPress={onSecondary} />
          ) : (
            <View style={styles.spacer} />
          )}
        </View>
      </TabContent>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingTop: Space.xl,
    paddingHorizontal: Space.lg + Space.xs,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dots: { flexDirection: 'row', gap: Space.sm },
  dot: { width: 8, height: 8, borderRadius: Radii.pill },
  dotActive: { width: 22 },
  skip: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  step: { flex: 1 },
  artArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  // Tablets: text and button keep a phone's width, centred.
  footer: {
    ...contentColumn,
    paddingHorizontal: Space.xl,
    paddingBottom: Space.xl + Space.xs,
    gap: Space.md,
  },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.hero, lineHeight: FontSize.hero * 1.1 },
  text: { fontFamily: Fonts.regular, fontSize: FontSize.lg, lineHeight: FontSize.lg * 1.5 },
  primary: { ...buttonsColumn, marginTop: Space.sm + 2 },
  spacer: { height: 40 },
});
