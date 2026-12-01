import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ArrowLeft,
  ArrowSquareOut,
  ArrowsClockwise,
  CaretRight,
  CheckCircle,
  CheckSquare,
  FilmStrip,
  Image as ImageIcon,
  Package,
  PencilSimple,
  Plus,
  Stack,
  Star,
  Trash,
  X,
} from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../theme';
import type { StickerItemInfo, StickerPackInfo } from '../types';

interface PacksTabProps {
  packs: StickerPackInfo[];
  onRefresh: () => Promise<void> | void;
  onCreatePack: (name: string, animated: boolean) => void;
  onRenamePack: (packIdentifier: string, newName: string) => void;
  onDeletePack: (packIdentifier: string) => void;
  onDeleteSticker: (packIdentifier: string, fileName: string) => Promise<void> | void;
  onSetPackTrayIcon: (packIdentifier: string, fileName: string) => void;
  onActivatePack: (packIdentifier: string) => void;
  onOpenWhatsApp: () => void;
}

export const PacksTab: React.FC<PacksTabProps> = ({
  packs,
  onRefresh,
  onCreatePack,
  onRenamePack,
  onDeletePack,
  onDeleteSticker,
  onSetPackTrayIcon,
  onActivatePack,
  onOpenWhatsApp,
}) => {
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAnimated, setNewAnimated] = useState(false);

  const [renaming, setRenaming] = useState(false);
  const [renameText, setRenameText] = useState('');
  const [selectedSticker, setSelectedSticker] =
    useState<StickerItemInfo | null>(null);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedFileNames, setSelectedFileNames] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const activePack = packs.find((p) => p.identifier === selectedPackId) ?? null;

  const handleManualRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
      setToastMsg('Packs & WhatsApp-Status aktualisiert');
      setTimeout(() => setToastMsg(null), 2000);
    } finally {
      setRefreshing(false);
    }
  };

  const toggleMultiFile = (fileName: string) => {
    setSelectedFileNames((prev) =>
      prev.includes(fileName)
        ? prev.filter((f) => f !== fileName)
        : [...prev, fileName]
    );
  };

  const confirmDeleteSelectedStickers = (packId: string) => {
    if (selectedFileNames.length === 0) return;
    const count = selectedFileNames.length;
    Alert.alert(
      `${count} Sticker löschen?`,
      `Die ${count} markierten Sticker dauerhaft aus diesem Pack entfernen?`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: `${count} löschen`,
          style: 'destructive',
          onPress: async () => {
            const toDelete = [...selectedFileNames];
            setSelectedFileNames([]);
            setMultiSelectMode(false);
            for (const fn of toDelete) {
              await onDeleteSticker(packId, fn);
            }
          },
        },
      ]
    );
  };

  const handleSaveNewPack = () => {
    const clean = newName.trim();
    if (!clean) return;
    onCreatePack(clean, newAnimated);
    setNewName('');
    setCreating(false);
  };

  const confirmDeletePack = (pack: StickerPackInfo) => {
    Alert.alert(
      'Pack löschen?',
      `„${pack.name}“ inklusive aller ${pack.realStickerCount} Sticker dauerhaft entfernen?`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Löschen',
          style: 'destructive',
          onPress: () => {
            setSelectedPackId(null);
            onDeletePack(pack.identifier);
          },
        },
      ]
    );
  };

  // --- PACK DETAIL SCREEN ---
  if (activePack) {
    const realStickers = activePack.stickers.filter((s) => !s.isPlaceholder);

    return (
      <View style={styles.root}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => {
              setSelectedPackId(null);
              setRenaming(false);
              setSelectedSticker(null);
              setMultiSelectMode(false);
              setSelectedFileNames([]);
            }}
            style={styles.backBtn}
          >
            <ArrowLeft size={18} color={Colors.textPrimary} weight="regular" />
            <Text style={styles.backText}>Packs</Text>
          </Pressable>

          <View style={styles.topRight}>
            {realStickers.length > 0 && (
              <Pressable
                onPress={() => {
                  setMultiSelectMode((v) => !v);
                  setSelectedFileNames([]);
                  setSelectedSticker(null);
                }}
                style={[
                  styles.selectModeBtn,
                  multiSelectMode && styles.selectModeBtnActive,
                ]}
              >
                <CheckSquare
                  size={15}
                  color={multiSelectMode ? Colors.accent : Colors.textSecondary}
                  weight={multiSelectMode ? 'bold' : 'regular'}
                />
                <Text
                  style={[
                    styles.selectModeText,
                    multiSelectMode && styles.selectModeTextActive,
                  ]}
                >
                  {multiSelectMode ? 'Fertig' : 'Auswählen'}
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => {
                setRenaming((v) => !v);
                setRenameText(activePack.name);
              }}
              style={styles.iconBtn}
            >
              <PencilSimple
                size={16}
                color={Colors.textSecondary}
                weight="regular"
              />
            </Pressable>
            <Pressable
              onPress={() => confirmDeletePack(activePack)}
              style={styles.iconBtn}
            >
              <Trash size={16} color={Colors.danger} weight="regular" />
            </Pressable>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.detailContent}>
          {/* Pack Title & Live WhatsApp Status */}
          <View style={styles.detailHero}>
            {renaming ? (
              <View style={styles.renameRow}>
                <TextInput
                  value={renameText}
                  onChangeText={setRenameText}
                  style={styles.input}
                  maxLength={32}
                  autoFocus
                />
                <Pressable
                  onPress={() => {
                    onRenamePack(activePack.identifier, renameText);
                    setRenaming(false);
                  }}
                  style={styles.saveSmallBtn}
                >
                  <Text style={styles.saveSmallText}>Speichern</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.detailTitle}>{activePack.name}</Text>
            )}

            <View style={styles.statusMetaRow}>
              <View style={styles.badgePill}>
                {activePack.animated ? (
                  <FilmStrip
                    size={13}
                    color={Colors.textSecondary}
                    weight="regular"
                  />
                ) : (
                  <ImageIcon
                    size={13}
                    color={Colors.textSecondary}
                    weight="regular"
                  />
                )}
                <Text style={styles.badgePillText}>
                  {activePack.animated ? 'Animierte GIFs' : 'Statische Bilder'}
                </Text>
              </View>
              <View style={styles.badgePill}>
                <Text style={styles.badgePillText}>
                  {activePack.realStickerCount} / 30 Sticker
                </Text>
              </View>
              <View
                style={[
                  styles.statusDotPill,
                  activePack.addedToWhatsApp
                    ? styles.statusPillActive
                    : styles.statusPillPending,
                ]}
              >
                <View
                  style={[
                    styles.dot,
                    {
                      backgroundColor: activePack.addedToWhatsApp
                        ? Colors.accent
                        : Colors.warning,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.statusDotText,
                    {
                      color: activePack.addedToWhatsApp
                        ? Colors.accent
                        : Colors.warning,
                    },
                  ]}
                >
                  {activePack.addedToWhatsApp ? 'Aktiv in WA' : 'Ausstehend'}
                </Text>
              </View>
            </View>

            {/* Primary WhatsApp Sync / Activate Action */}
            <View style={styles.detailActionRow}>
              <Pressable
                onPress={() => onActivatePack(activePack.identifier)}
                style={[
                  styles.waPrimaryBtn,
                  activePack.addedToWhatsApp && styles.waSecondaryBtn,
                ]}
              >
                {activePack.addedToWhatsApp ? (
                  <ArrowsClockwise
                    size={16}
                    color={Colors.textPrimary}
                    weight="bold"
                  />
                ) : (
                  <Plus size={16} color={Colors.accentOn} weight="bold" />
                )}
                <Text
                  style={[
                    styles.waPrimaryText,
                    activePack.addedToWhatsApp && styles.waSecondaryText,
                  ]}
                >
                  {activePack.addedToWhatsApp
                    ? 'Mit WhatsApp synchronisieren'
                    : 'In WhatsApp aktivieren'}
                </Text>
              </Pressable>

              <Pressable onPress={onOpenWhatsApp} style={styles.openWaBtn}>
                <ArrowSquareOut
                  size={16}
                  color={Colors.textPrimary}
                  weight="regular"
                />
              </Pressable>
            </View>

            <Text style={styles.syncTip}>
              Tipp: Zeigt WhatsApp einen neuen Sticker im offenen Chat nicht
              sofort an, tippe im WhatsApp-Sticker-Menü kurz auf „+“ – dann lädt
              WhatsApp das Pack sofort neu.
            </Text>
          </View>

          {/* Selected Sticker Quick Actions Bar (single mode) */}
          {!multiSelectMode && selectedSticker && (
            <View style={styles.selectedBar}>
              <Text style={styles.selectedBarText}>
                Sticker ausgewählt ({Math.max(1, Math.round(selectedSticker.sizeBytes / 1024))} KB)
              </Text>
              <View style={styles.selectedBarBtns}>
                <Pressable
                  onPress={() => {
                    onSetPackTrayIcon(
                      activePack.identifier,
                      selectedSticker.fileName
                    );
                    setSelectedSticker(null);
                    Alert.alert(
                      'Pack-Icon aktualisiert',
                      'Dieser Sticker ist jetzt das neue Icon für dieses Pack in WhatsApp.'
                    );
                  }}
                  style={styles.trayIconBtn}
                >
                  <Star size={14} color={Colors.accent} weight="fill" />
                  <Text style={styles.trayIconBtnText}>Als Pack-Icon</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    onDeleteSticker(
                      activePack.identifier,
                      selectedSticker.fileName
                    );
                    setSelectedSticker(null);
                  }}
                  style={styles.delStickerBtn}
                >
                  <Trash size={14} color={Colors.danger} weight="bold" />
                  <Text style={styles.delStickerBtnText}>Löschen</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Large 3-Column Sticker Grid */}
          {realStickers.length === 0 ? (
            <View style={styles.emptyBox}>
              <Stack size={26} color={Colors.textMuted} weight="regular" />
              <Text style={styles.emptyDesc}>
                Noch keine eigenen Sticker in diesem Pack.
              </Text>
            </View>
          ) : (
            <View style={styles.stickerGrid}>
              {realStickers.map((st) => {
                const isMultiSel = selectedFileNames.includes(st.fileName);
                const isSel = multiSelectMode
                  ? isMultiSel
                  : selectedSticker?.fileName === st.fileName;
                return (
                  <Pressable
                    key={st.fileName}
                    onPress={() => {
                      if (multiSelectMode) {
                        toggleMultiFile(st.fileName);
                      } else {
                        setSelectedSticker(isSel ? null : st);
                      }
                    }}
                    onLongPress={() => {
                      if (!multiSelectMode) {
                        setMultiSelectMode(true);
                        setSelectedSticker(null);
                        setSelectedFileNames([st.fileName]);
                      }
                    }}
                    style={[
                      styles.stickerTile,
                      isSel && styles.stickerTileSelected,
                    ]}
                  >
                    <Image
                      source={{ uri: `${st.fileUri}?v=${st.createdAt}` }}
                      style={styles.stickerImg}
                      resizeMode="contain"
                    />
                    {multiSelectMode && (
                      <View style={styles.multiCheckBadge}>
                        {isMultiSel ? (
                          <CheckCircle
                            size={18}
                            color={Colors.accent}
                            weight="fill"
                          />
                        ) : (
                          <View style={styles.multiUncheckedCircle} />
                        )}
                      </View>
                    )}
                    <Text style={styles.stickerMeta}>
                      {Math.max(1, Math.round(st.sizeBytes / 1024))} KB
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </ScrollView>

        {/* Bottom Sticky Multi-Delete Bar */}
        {multiSelectMode && (
          <View style={styles.multiActionBar}>
            <Text style={styles.multiActionCount}>
              {selectedFileNames.length} ausgewählt
            </Text>
            <Pressable
              onPress={() =>
                confirmDeleteSelectedStickers(activePack.identifier)
              }
              disabled={selectedFileNames.length === 0}
              style={[
                styles.multiDeleteBtn,
                selectedFileNames.length === 0 && { opacity: 0.45 },
              ]}
            >
              <Trash size={15} color={Colors.white} weight="bold" />
              <Text style={styles.multiDeleteBtnText}>
                {selectedFileNames.length > 0
                  ? `${selectedFileNames.length} Sticker löschen`
                  : 'Sticker antippen'}
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  }

  // --- PACK LIST VIEW ---
  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <Text style={styles.screenTitle}>Packs</Text>
        <View style={styles.topRight}>
          <Pressable
            onPress={handleManualRefresh}
            disabled={refreshing}
            style={styles.iconBtn}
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
          <Pressable
            onPress={() => setCreating((v) => !v)}
            style={styles.newPackBtn}
          >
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
          <View style={styles.createCard}>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="Pack-Name (z. B. TikTok Memes)"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
              maxLength={32}
            />
            <View style={styles.createTypeRow}>
              <Pressable
                onPress={() => setNewAnimated(false)}
                style={[styles.typeChip, !newAnimated && styles.typeChipActive]}
              >
                <ImageIcon
                  size={14}
                  color={!newAnimated ? Colors.accent : Colors.textSecondary}
                  weight={!newAnimated ? 'bold' : 'regular'}
                />
                <Text
                  style={[
                    styles.typeChipText,
                    !newAnimated && styles.typeChipTextActive,
                  ]}
                >
                  Bilder
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setNewAnimated(true)}
                style={[styles.typeChip, newAnimated && styles.typeChipActive]}
              >
                <FilmStrip
                  size={14}
                  color={newAnimated ? Colors.accent : Colors.textSecondary}
                  weight={newAnimated ? 'bold' : 'regular'}
                />
                <Text
                  style={[
                    styles.typeChipText,
                    newAnimated && styles.typeChipTextActive,
                  ]}
                >
                  GIFs
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSaveNewPack}
                style={styles.saveSmallBtn}
              >
                <Text style={styles.saveSmallText}>Anlegen</Text>
              </Pressable>
            </View>
          </View>
        )}

        {packs.length === 0 ? (
          <View style={styles.emptyBox}>
            <Package size={28} color={Colors.textMuted} weight="regular" />
            <Text style={styles.emptyTitle}>Noch keine Packs</Text>
            <Text style={styles.emptyDesc}>
              Sobald du im Tab „Erstellen“ deinen ersten Sticker speicherst,
              wird dein erstes Pack automatisch angelegt.
            </Text>
          </View>
        ) : (
          packs.map((pack) => {
            const previews = pack.stickers
              .filter((s) => !s.isPlaceholder)
              .slice(0, 4);
            return (
              <Pressable
                key={pack.identifier}
                onPress={() => setSelectedPackId(pack.identifier)}
                style={({ pressed }) => [
                  styles.packCard,
                  pressed && { backgroundColor: Colors.elevated },
                ]}
              >
                <View style={styles.packCardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.packName} numberOfLines={1}>
                      {pack.name}
                    </Text>
                    <View style={styles.packSubRow}>
                      <Text style={styles.packSub}>
                        {pack.animated ? 'GIFs' : 'Bilder'} ·{' '}
                        {pack.realStickerCount}/30
                      </Text>
                      <View style={styles.inlineStatus}>
                        <View
                          style={[
                            styles.dot,
                            {
                              backgroundColor: pack.addedToWhatsApp
                                ? Colors.accent
                                : Colors.warning,
                            },
                          ]}
                        />
                        <Text
                          style={[
                            styles.inlineStatusText,
                            {
                              color: pack.addedToWhatsApp
                                ? Colors.accent
                                : Colors.warning,
                            },
                          ]}
                        >
                          {pack.addedToWhatsApp ? 'Aktiv' : 'Ausstehend'}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <CaretRight
                    size={18}
                    color={Colors.textMuted}
                    weight="regular"
                  />
                </View>

                {previews.length > 0 && (
                  <View style={styles.previewRow}>
                    {previews.map((st) => (
                      <View key={st.fileName} style={styles.previewMiniTile}>
                        <Image
                          source={{ uri: `${st.fileUri}?v=${st.createdAt}` }}
                          style={styles.previewMiniImg}
                          resizeMode="contain"
                        />
                      </View>
                    ))}
                  </View>
                )}
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.lg,
    paddingTop: Space.sm,
    paddingBottom: Space.md,
  },
  screenTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.display,
    fontWeight: FontWeight.bold,
    letterSpacing: -0.3,
  },
  topRight: {
    flexDirection: 'row',
    gap: Space.sm,
    alignItems: 'center',
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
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
  createCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Space.sm,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.bg,
    color: Colors.textPrimary,
    borderRadius: Radii.md,
    paddingHorizontal: Space.md,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: FontSize.md,
  },
  createTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.elevated,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  typeChipActive: {
    backgroundColor: Colors.accentSurface,
    borderColor: Colors.accent,
  },
  typeChipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  typeChipTextActive: {
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },
  saveSmallBtn: {
    marginLeft: 'auto',
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  saveSmallText: {
    color: Colors.accentOn,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  packCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Space.md,
  },
  packCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  packName: {
    color: Colors.textPrimary,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
  },
  packSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 3,
  },
  packSub: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  inlineStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  inlineStatusText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  previewRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  previewMiniTile: {
    width: 62,
    height: 62,
    borderRadius: Radii.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewMiniImg: {
    width: '100%',
    height: '100%',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  backText: {
    color: Colors.textPrimary,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.semibold,
  },
  detailContent: {
    paddingHorizontal: Space.lg,
    paddingBottom: 28,
    gap: Space.md,
  },
  detailHero: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Space.md,
  },
  detailTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.title,
    fontWeight: FontWeight.bold,
  },
  renameRow: {
    flexDirection: 'row',
    gap: Space.sm,
    alignItems: 'center',
  },
  statusMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.elevated,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  badgePillText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  statusDotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  statusPillActive: {
    backgroundColor: Colors.accentSurface,
  },
  statusPillPending: {
    backgroundColor: Colors.warningSurface,
  },
  statusDotText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  detailActionRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  waPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.accent,
    paddingVertical: 11,
    borderRadius: Radii.md,
  },
  waSecondaryBtn: {
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  waPrimaryText: {
    color: Colors.accentOn,
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
  waSecondaryText: {
    color: Colors.textPrimary,
  },
  openWaBtn: {
    width: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncTip: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    lineHeight: 16,
  },
  selectedBar: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.sm,
  },
  selectedBarText: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    flex: 1,
  },
  selectedBarBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  trayIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.accentSurface,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  trayIconBtnText: {
    color: Colors.accent,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  delStickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.dangerSurface,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  delStickerBtnText: {
    color: Colors.danger,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  stickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.sm,
  },
  stickerTile: {
    width: '31.4%',
    aspectRatio: 0.9,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Space.sm,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stickerTileSelected: {
    borderColor: Colors.accent,
    backgroundColor: Colors.elevated,
  },
  stickerImg: {
    width: '100%',
    flex: 1,
  },
  stickerMeta: {
    color: Colors.textMuted,
    fontSize: FontSize.tiny,
    marginTop: Space.xs,
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Space.xl,
    alignItems: 'center',
    gap: Space.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  emptyDesc: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    textAlign: 'center',
    lineHeight: 18,
  },
  selectModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selectModeBtnActive: {
    backgroundColor: Colors.accentSurface,
    borderColor: Colors.accent,
  },
  selectModeText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  selectModeTextActive: {
    color: Colors.accent,
  },
  multiCheckBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  multiUncheckedCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: Colors.textMuted,
    backgroundColor: Colors.overlaySoft,
  },
  multiActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  multiActionCount: {
    color: Colors.textPrimary,
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
  multiDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.danger,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  multiDeleteBtnText: {
    color: Colors.white,
    fontSize: FontSize.body,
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
