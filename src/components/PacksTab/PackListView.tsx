import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { ArrowsClockwise, Plus } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import type { StickerPackInfo } from '../../types';
import { Toast } from '../ui';
import { CreatePackSheet } from './CreatePackSheet';
import { EmptyPacks } from './EmptyPacks';
import { PackCard } from './PackCard';
import { STATUS_BAR_INSET, sharedStyles } from './sharedStyles';
import type { PacksTabState } from './usePacksTab';

interface PackListViewProps {
  packs: StickerPackInfo[];
  state: PacksTabState;
  /** Adds or refreshes a pack in WhatsApp straight from its card. */
  onActivatePack: (packIdentifier: string) => void;
}

export const PackListView: React.FC<PackListViewProps> = ({ packs, state, onActivatePack }) => {
  const { colors } = useTheme();
  const { creating, refreshing, toastMsg } = state;

  return (
    <View style={[sharedStyles.root, { backgroundColor: colors.bg }]}>
      {/* Header colour runs behind the status bar, so its icons stay light. */}
      <StatusBar barStyle="light-content" />
      <View style={[styles.header, { backgroundColor: colors.header }]}>
        <Text style={[styles.title, { color: colors.headerText }]}>Packs</Text>
        <Pressable
          onPress={state.handleManualRefresh}
          disabled={refreshing}
          accessibilityRole="button"
          accessibilityLabel="Packs und WhatsApp-Status aktualisieren"
          style={[
            sharedStyles.pillBtn,
            styles.glass,
            { backgroundColor: colors.glassOnAccent, borderColor: colors.glassOnAccentBorder },
          ]}
        >
          {refreshing ? (
            <ActivityIndicator size="small" color={colors.headerText} />
          ) : (
            <ArrowsClockwise size={16} color={colors.headerText} weight="bold" />
          )}
          <Text style={[sharedStyles.pillBtnText, { color: colors.headerText }]}>Aktualisieren</Text>
        </Pressable>
        <Pressable
          onPress={state.toggleCreating}
          accessibilityRole="button"
          accessibilityLabel="Neues Pack"
          style={[sharedStyles.pillBtn, { backgroundColor: colors.headerButton }]}
        >
          <Plus size={16} color={colors.accent} weight="bold" />
          <Text style={[styles.newText, { color: colors.accent }]}>Neu</Text>
        </Pressable>
      </View>

      {packs.length === 0 ? (
        <EmptyPacks onCreate={state.toggleCreating} />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {packs.map((pack) => (
            <PackCard
              key={pack.identifier}
              pack={pack}
              onPress={() => state.openPack(pack.identifier)}
              onUpdate={() => onActivatePack(pack.identifier)}
            />
          ))}
        </ScrollView>
      )}

      {toastMsg && (
        <View style={styles.toast} pointerEvents="none">
          <Toast message={toastMsg} />
        </View>
      )}

      <CreatePackSheet
        visible={creating}
        name={state.newName}
        onChangeName={state.setNewName}
        animated={state.newAnimated}
        onChangeAnimated={state.setNewAnimated}
        onSave={state.handleSaveNewPack}
        onClose={state.toggleCreating}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.lg,
    paddingBottom: Space.lg,
    borderBottomLeftRadius: Radii.sheet,
    borderBottomRightRadius: Radii.sheet,
  },
  title: {
    flex: 1,
    marginLeft: Space.xs,
    fontFamily: Fonts.bold,
    fontSize: FontSize.headline,
    letterSpacing: -0.6,
  },
  glass: {
    borderWidth: 1,
  },
  newText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
  },
  list: {
    padding: Space.lg,
    paddingTop: Space.md,
    paddingBottom: BOTTOM_NAV_SPACE + Space.md,
    gap: Space.sm + 2,
  },
  toast: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: BOTTOM_NAV_SPACE + Space.sm,
  },
});
