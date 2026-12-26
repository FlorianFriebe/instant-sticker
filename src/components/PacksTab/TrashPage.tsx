/**
 * "Mülleimer": full page with every deleted pack and sticker of the last 30 days. Each row puts
 * the item back ("Zurückholen") or deletes it for good; "Leeren" empties the whole trash.
 */
import React, { useState } from 'react';
import { Image, Platform, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../ui/Text';
import { ArrowCounterClockwise, CaretLeft, Trash } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { TrashItem } from '../../types';
import { Button, contentColumn, GlassButton } from '../ui';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { trashDeleteText, trashItemLabel } from './trashLabels';
import { PageModal } from '../ui/PageModal';

const STATUS_BAR_INSET = Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;
const PREVIEW = 56;

interface TrashPageProps {
  visible: boolean;
  items: TrashItem[];
  onClose: () => void;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  onEmpty: () => void;
}

export const TrashPage: React.FC<TrashPageProps> = ({ visible, items, onClose, onRestore, onDelete, onEmpty }) => {
  const { colors } = useTheme();
  /** What the question is about; stays filled while the dialog closes, so its text does not jump. */
  const [ask, setAsk] = useState<{ all: boolean; items: TrashItem[] } | null>(null);
  const [asking, setAsking] = useState(false);
  const text = trashDeleteText(ask?.items ?? []);
  const question = (next: { all: boolean; items: TrashItem[] }) => {
    setAsk(next);
    setAsking(true);
  };
  const confirm = () => {
    setAsking(false);
    const [first] = ask?.items ?? [];
    if (ask?.all) onEmpty();
    else if (first) onDelete(first.id);
  };
  return (
    <PageModal visible={visible} onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView edges={['bottom']} style={[styles.root, { backgroundColor: colors.bg }]}>
          <View style={styles.header}>
            <GlassButton
              icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
              onPress={onClose}
              accessibilityLabel="Zurück"
              size={44}
            />
            <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Mülleimer</Text>
            {items.length > 0 && <Button label="Leeren" variant="text" height={40} onPress={() => question({ all: true, items })} />}
          </View>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={[styles.hint, { color: colors.textSecondary }]}>
              Gelöschte Packs und Sticker bleiben 30 Tage hier, dann sind sie endgültig weg.
            </Text>
            {items.length === 0 && (
              <Text style={[styles.empty, { color: colors.textSecondary }]}>Der Mülleimer ist leer.</Text>
            )}
            {items.map((item) => {
              const label = trashItemLabel(item);
              return (
                <View key={item.id} style={[styles.row, { backgroundColor: colors.card }]}>
                  <View style={[styles.preview, { backgroundColor: colors.segment }]}>
                    {item.previewUri ? <Image source={{ uri: item.previewUri }} style={styles.image} /> : null}
                  </View>
                  <View style={styles.text}>
                    <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                      {label.title}
                    </Text>
                    <Text style={[styles.sub, { color: colors.textSecondary }]} numberOfLines={1}>
                      {label.subtitle}
                    </Text>
                  </View>
                  <GlassButton
                    icon={<ArrowCounterClockwise size={18} color={colors.textPrimary} weight="bold" />}
                    onPress={() => onRestore(item.id)}
                    accessibilityLabel="Zurückholen"
                    size={44}
                  />
                  <GlassButton
                    icon={<Trash size={18} color={colors.textSecondary} weight="bold" />}
                    onPress={() => question({ all: false, items: [item] })}
                    accessibilityLabel="Endgültig löschen"
                    size={44}
                  />
                </View>
              );
            })}
          </ScrollView>
          <ConfirmDialog
            visible={asking}
            danger
            icon={<Trash size={30} color={colors.danger} weight="bold" />}
            title={text.title}
            message={text.message}
            confirmLabel={text.confirm}
            onConfirm={confirm}
            onCancel={() => setAsking(false)}
          />
        </SafeAreaView>
      </SafeAreaProvider>
    </PageModal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    ...contentColumn,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.lg,
    paddingBottom: Space.md,
  },
  title: {
    flex: 1,
    marginLeft: Space.xs,
    fontFamily: Fonts.bold,
    fontSize: FontSize.headline,
    letterSpacing: -0.5,
  },
  content: {
    ...contentColumn,
    paddingHorizontal: Space.lg,
    paddingBottom: Space.xl,
    gap: Space.sm,
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    lineHeight: FontSize.sm * 1.35,
    marginBottom: Space.sm,
  },
  empty: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
    textAlign: 'center',
    marginTop: Space.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    padding: Space.sm,
    borderRadius: Radii.card,
  },
  preview: {
    width: PREVIEW,
    height: PREVIEW,
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  image: {
    width: PREVIEW,
    height: PREVIEW,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: Space.xxs,
    marginLeft: Space.xs,
  },
  name: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
  },
  sub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
  },
});
