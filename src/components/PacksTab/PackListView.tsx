import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowsClockwise,
  CheckCircle,
  Package,
  Plus,
  X,
} from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { CreatePackCard } from './CreatePackCard';
import { PackCard } from './PackCard';
import { sharedStyles } from './sharedStyles';
import type { PacksTabState } from './usePacksTab';

interface PackListViewProps {
  packs: StickerPackInfo[];
  state: PacksTabState;
}

export const PackListView: React.FC<PackListViewProps> = ({ packs, state }) => {
  const { creating, refreshing, toastMsg } = state;

  return (
    <View style={sharedStyles.root}>
      <View style={sharedStyles.topBar}>
        <Text style={styles.screenTitle}>Packs</Text>
        <View style={sharedStyles.topRight}>
          <Pressable
            onPress={state.handleManualRefresh}
            disabled={refreshing}
            style={sharedStyles.iconBtn}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={Colors.accent} />
            ) : (
              <ArrowsClockwise
                size={18}
                color={Colors.textSecondary}
                weight="regular"
              />
            )}
          </Pressable>
          <Pressable onPress={state.toggleCreating} style={styles.newPackBtn}>
            {creating ? (
              <X size={15} color={Colors.accentOn} weight="bold" />
            ) : (
              <Plus size={15} color={Colors.accentOn} weight="bold" />
            )}
            <Text style={styles.newPackBtnText}>
              {creating ? 'Abbrechen' : 'Neues Pack'}
            </Text>
          </Pressable>
        </View>
      </View>

      {toastMsg && (
        <View style={styles.toastBanner}>
          <CheckCircle size={15} color={Colors.accent} weight="fill" />
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.listContent}>
        {creating && (
          <CreatePackCard
            name={state.newName}
            onChangeName={state.setNewName}
            animated={state.newAnimated}
            onChangeAnimated={state.setNewAnimated}
            onSave={state.handleSaveNewPack}
          />
        )}

        {packs.length === 0 ? (
          <View style={sharedStyles.emptyBox}>
            <Package size={28} color={Colors.textMuted} weight="regular" />
            <Text style={styles.emptyTitle}>Noch keine Packs</Text>
            <Text style={sharedStyles.emptyDesc}>
              Sobald du im Tab „Erstellen“ deinen ersten Sticker speicherst,
              wird dein erstes Pack automatisch angelegt.
            </Text>
          </View>
        ) : (
          packs.map((pack) => (
            <PackCard
              key={pack.identifier}
              pack={pack}
              onPress={() => state.openPack(pack.identifier)}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screenTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.display,
    fontWeight: FontWeight.bold,
    letterSpacing: -0.3,
  },
  newPackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.accent,
    paddingHorizontal: Space.md,
    height: 36,
    borderRadius: Radii.md,
  },
  newPackBtnText: {
    color: Colors.accentOn,
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
  listContent: {
    paddingHorizontal: Space.lg,
    paddingBottom: Space.xl,
    gap: Space.md,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginHorizontal: Space.lg,
    marginBottom: Space.sm,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentSurface,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  toastText: {
    color: Colors.accent,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
});
