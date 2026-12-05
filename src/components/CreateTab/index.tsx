import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Images } from "phosphor-react-native";
import { GestureDetector } from "react-native-gesture-handler";
import { useListIntro } from "../../motion";
import { useTheme } from "../../ThemeContext";
import { Fonts, FontSize, Space } from "../../theme";
import { BOTTOM_NAV_SPACE } from "../BottomNav";
import type { GalleryMediaItem, LoadedMedia } from "../../types";
import { StickerFangIcon, Toast } from "../ui";
import { CaptureInbox } from "./CaptureInbox";
import { EmptyState } from "./EmptyState";
import { NoAccessCard } from "./NoAccessCard";
import { GalleryFilterBar } from "./GalleryFilterBar";
import { GalleryTile } from "./GalleryTile";
import { MainHeader } from "./MainHeader";
import { newStickerSources, NewStickerSheet } from "./NewStickerSheet";
import { GALLERY_COLUMNS, TILE_GAP } from "./galleryLayout";
import { useGallery } from "./useGallery";
import { GallerySelectionBar } from "./GallerySelectionBar";
import { toggleSelected } from "./gallerySelection";
import { useGalleryDragSelect } from "./useGalleryDragSelect";
import { WaStickerBridge } from "../../native/waSticker";
import { logHandledError } from "../../native/crashLog";
import { BackLevels, useBackLayer } from "../../navigation";

interface CreateTabProps {
  capturedInbox: LoadedMedia[];
  watcherRunning: boolean;
  onSelectMedia: (media: LoadedMedia) => void;
  onToggleWatcher: () => void;
  onOpenSystemPicker: () => void;
  /** "Nur Text": opens the editor on an empty canvas. */
  onTextSticker: () => void;
  /** "Aus Zwischenablage": opens the copied image in the editor. */
  onClipboardSticker: () => void;
  onOpenSettings: () => void;
  onRefreshInbox: () => Promise<void>;
  onRemoveInboxItem: (uri: string) => void;
  onClearInbox: () => void;
}

const ICON_LG = 32;

export const CreateTab: React.FC<CreateTabProps> = ({
  capturedInbox,
  watcherRunning,
  onSelectMedia,
  onToggleWatcher,
  onOpenSystemPicker,
  onTextSticker,
  onClipboardSticker,
  onOpenSettings,
  onRefreshInbox,
  onRemoveInboxItem,
  onClearInbox,
}) => {
  const { colors } = useTheme();
  const g = useGallery({ onSelectMedia, onRefreshInbox });
  const [newOpen, setNewOpen] = useState(false);
  /** Multi-select (long press): picked gallery ids in tap order; null = not picking. */
  const [picked, setPicked] = useState<string[] | null>(null);
  /** Nothing left picked ends picking, so the numbers and the bar go away. */
  const updatePicked = (ids: string[]) =>
    setPicked(ids.length > 0 ? ids : null);
  const listRef = useRef<FlatList<GalleryMediaItem>>(null);
  const drag = useGalleryDragSelect({
    ids: g.items.map((it) => it.id),
    picked,
    onChange: updatePicked,
    listRef,
  });

  useBackLayer(picked != null, () => setPicked(null), BackLevels.screen);

  const makeFromPicked = async () => {
    const chosen = (picked ?? [])
      .map((id) => g.items.find((it) => it.id === id))
      .filter((it): it is NonNullable<typeof it> => it != null);
    setPicked(null);
    const [first, ...rest] = chosen;
    if (!first) return;
    if (rest.length > 0) {
      try {
        await WaStickerBridge.queueInInbox(rest.map((it) => it.uri));
        await onRefreshInbox();
      } catch (e) {
        logHandledError("Auswahl in die Inbox legen", e);
      }
    }
    await g.handleTapGalleryItem(first);
  };
  // C3: the gallery builds up diagonally once, when its first photos arrive.
  const intro = useListIntro(g.items.length > 0);

  // Nothing caught and nothing in the gallery: show the full empty state.
  const nothingAtAll =
    !g.loading &&
    g.items.length === 0 &&
    g.filter === "all" &&
    capturedInbox.length === 0;

  const galleryButton = {
    actionLabel: "Aus Galerie wählen",
    actionIcon: <Images size={18} color={colors.accentOn} weight="regular" />,
    onAction: onOpenSystemPicker,
  };

  const listHeader = (
    <View style={styles.listHeader} onLayout={drag.onHeaderLayout}>
      {capturedInbox.length > 0 && (
        <CaptureInbox
          items={capturedInbox}
          onSelectMedia={onSelectMedia}
          onRemoveItem={onRemoveInboxItem}
          onClear={onClearInbox}
        />
      )}
      {!nothingAtAll && (
        <GalleryFilterBar
          filter={g.filter}
          onSelectFilter={g.selectFilter}
          sortAsc={g.sortAsc}
          onToggleSort={g.toggleSort}
        />
      )}
    </View>
  );

  const listEmpty = g.loading ? (
    <View style={styles.loaderBox}>
      <ActivityIndicator color={colors.accent} />
    </View>
  ) : nothingAtAll ? (
    <EmptyState
      icon={
        <StickerFangIcon
          size={ICON_LG}
          color={colors.accent}
          strokeWidth={1.6}
        />
      }
      title="Noch keine Aufnahmen"
      text="Mach einen Screenshot oder eine Bildschirmaufnahme. Sticker-Fang legt sie hier ab."
      {...galleryButton}
    />
  ) : (
    <Text style={[styles.noMatch, { color: colors.textSecondary }]}>
      Nichts für diesen Filter gefunden.
    </Text>
  );

  return (
    // No background of its own: the shell's colour shows through, and with it
    // the orange header surface behind both tabs (HeaderMorph).
    <View style={styles.root}>
      <MainHeader
        watcherRunning={watcherRunning}
        onToggleWatcher={onToggleWatcher}
        onNewSticker={() => setNewOpen(true)}
        onOpenSettings={onOpenSettings}
      />
      <NewStickerSheet
        visible={newOpen}
        sources={newStickerSources(
          onOpenSystemPicker,
          onTextSticker,
          onClipboardSticker,
        )}
        onClose={() => setNewOpen(false)}
      />

      {g.permissionDenied ? (
        <View style={styles.content}>
          {listHeader}
          <NoAccessCard
            onAllow={g.retryPermission}
            onPickSelection={onOpenSystemPicker}
          />
        </View>
      ) : (
        <GestureDetector gesture={drag.gesture}>
          <FlatList
            ref={listRef}
            data={g.items}
            scrollEnabled={!drag.dragging}
            onScroll={drag.onScroll}
            scrollEventThrottle={16}
            onLayout={drag.onListLayout}
            keyExtractor={(item) => item.id}
            numColumns={GALLERY_COLUMNS}
            ListHeaderComponent={listHeader}
            contentContainerStyle={styles.content}
            columnWrapperStyle={styles.columnWrap}
            onEndReached={g.handleEndReached}
            onEndReachedThreshold={0.6}
            refreshControl={
              <RefreshControl
                refreshing={g.refreshing}
                onRefresh={g.handleManualRefresh}
                colors={[colors.accent]}
                progressBackgroundColor={colors.card}
              />
            }
            ListEmptyComponent={listEmpty}
            ListFooterComponent={
              g.loadingMore ? (
                <View style={styles.footerLoader}>
                  <ActivityIndicator color={colors.accent} size="small" />
                </View>
              ) : undefined
            }
            renderItem={({ item, index }) => (
              <GalleryTile
                item={item}
                introIndex={intro ? index : -1}
                pickedNumber={
                  picked && picked.includes(item.id)
                    ? picked.indexOf(item.id) + 1
                    : null
                }
                onPress={() =>
                  picked
                    ? updatePicked(toggleSelected(picked, item.id))
                    : g.handleTapGalleryItem(item)
                }
              />
            )}
          />
        </GestureDetector>
      )}

      {picked ? (
        <View style={styles.toastWrap}>
          <GallerySelectionBar
            count={picked.length}
            onCancel={() => setPicked(null)}
            onMake={makeFromPicked}
          />
        </View>
      ) : null}

      {g.toastMsg && (
        <View style={styles.toastWrap} pointerEvents="none">
          <Toast message={g.toastMsg} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: Space.lg,
    paddingTop: Space.md,
    paddingBottom: BOTTOM_NAV_SPACE + Space.md,
  },
  listHeader: { gap: Space.md, marginBottom: Space.md },
  columnWrap: { gap: TILE_GAP, marginBottom: TILE_GAP },
  loaderBox: { paddingVertical: Space.xl * 2, alignItems: "center" },
  footerLoader: { paddingVertical: Space.lg, alignItems: "center" },
  noMatch: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
    textAlign: "center",
    paddingVertical: Space.xl * 2,
  },
  toastWrap: {
    position: "absolute",
    left: Space.lg,
    right: Space.lg,
    bottom: BOTTOM_NAV_SPACE + Space.sm,
  },
});
