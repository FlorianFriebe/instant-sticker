/** Sticker packs: create/edit/delete, WhatsApp, sharing, received packs. */
import type {
  IncomingPackInfo,
  PackShareMode,
  ShareFormat,
  ShareTarget,
  StickerDuplicateGroup,
  StickerPackInfo,
  TrashItem,
} from '../../types';
import { NativeWaSticker, requireNative } from './nativeModule';

export const packsBridge = {
  async getPacks(): Promise<StickerPackInfo[]> {
    if (!NativeWaSticker) return [];
    return NativeWaSticker.getPacks();
  },

  async isStickerDragMultiWindow(): Promise<boolean> {
    return NativeWaSticker?.isStickerDragMultiWindow?.() ?? false;
  },

  async startStickerDrag(viewTag: number, packId: string, fileName: string, multiWindowOnly: boolean): Promise<boolean> {
    return NativeWaSticker?.startStickerDrag?.(viewTag, packId, fileName, multiWindowOnly) ?? false;
  },

  async findDuplicateStickers(): Promise<StickerDuplicateGroup[]> {
    return NativeWaSticker?.findDuplicateStickers?.() ?? [];
  },

  async createPack(name: string, animated: boolean): Promise<StickerPackInfo[]> {
    return requireNative().createPack(name, animated);
  },

  async renamePack(
    packIdentifier: string,
    newName: string
  ): Promise<StickerPackInfo[]> {
    return requireNative().renamePack(packIdentifier, newName);
  },

  async setPackTrayIcon(
    packIdentifier: string,
    fileName: string
  ): Promise<StickerPackInfo[]> {
    return requireNative().setPackTrayIcon(packIdentifier, fileName);
  },

  /** Replaces a sticker's emoji tags (1–3); returns all packs. */
  async setStickerEmojis(packIdentifier: string, fileName: string, emojis: string[]): Promise<StickerPackInfo[]> {
    return requireNative().setStickerEmojis(packIdentifier, fileName, emojis);
  },

  async deletePack(packIdentifier: string): Promise<StickerPackInfo[]> {
    return requireNative().deletePack(packIdentifier);
  },

  async activatePackInWhatsApp(packIdentifier: string): Promise<boolean> {
    return requireNative().activatePackInWhatsApp(packIdentifier);
  },

  /** "Ohne Ton hinzufügen": WhatsApp gets this pack without sounds; the stickers keep them in the app. */
  async setPackSoundsMuted(packIdentifier: string, muted: boolean): Promise<boolean> {
    return requireNative().setPackSoundsMuted(packIdentifier, muted);
  },

  /** "Reihenfolge": the pack's stickers in this order (placeholders stay last). */
  async reorderStickers(packIdentifier: string, fileNames: string[]): Promise<StickerPackInfo[]> {
    return requireNative().reorderStickers(packIdentifier, fileNames);
  },

  async deleteSticker(
    packIdentifier: string,
    fileName: string
  ): Promise<StickerPackInfo[]> {
    return requireNative().deleteSticker(packIdentifier, fileName);
  },

  /** "Mülleimer": deleted packs and stickers of the last 30 days, newest first. */
  async getTrash(): Promise<TrashItem[]> {
    return requireNative().getTrash();
  },

  /** Puts a trash item back (into its pack, or a new pack); returns all packs. */
  async restoreFromTrash(id: string): Promise<StickerPackInfo[]> {
    return requireNative().restoreFromTrash(id);
  },

  /** Deletes one trash item for good; returns the trash. */
  async deleteFromTrash(id: string): Promise<TrashItem[]> {
    return requireNative().deleteFromTrash(id);
  },

  async emptyTrash(): Promise<TrashItem[]> {
    return requireNative().emptyTrash();
  },

  async openWhatsApp(): Promise<boolean> {
    return requireNative().openWhatsApp();
  },

  /** True outside Android so no "WhatsApp nicht gefunden" shows in development. */
  async isWhatsAppInstalled(): Promise<boolean> {
    if (!NativeWaSticker) return true;
    return NativeWaSticker.isWhatsAppInstalled();
  },

  /** Exports the stickers in [format] and opens [target] (or the share sheet). */
  async shareStickers(
    packIdentifier: string,
    fileNames: string[],
    format: ShareFormat,
    target: ShareTarget,
    background: string
  ): Promise<boolean> {
    return requireNative().shareStickers(packIdentifier, fileNames, format, target, background);
  },

  /** Saves the stickers to Pictures/Instant-Sticker; returns how many were saved. */
  async saveStickersToGallery(
    packIdentifier: string,
    fileNames: string[],
    format: ShareFormat,
    background: string
  ): Promise<number> {
    return requireNative().saveStickersToGallery(packIdentifier, fileNames, format, background);
  },

  /** Copies a sticker into another pack; the original stays. Returns all packs. */
  async copyStickerToPack(
    packIdentifier: string,
    fileName: string,
    targetPackIdentifier: string
  ): Promise<StickerPackInfo[]> {
    return requireNative().copyStickerToPack(packIdentifier, fileName, targetPackIdentifier);
  },

  /** Moves a sticker into another pack (not into the trash). Returns all packs. */
  async moveStickerToPack(
    packIdentifier: string,
    fileName: string,
    targetPackIdentifier: string
  ): Promise<StickerPackInfo[]> {
    return requireNative().moveStickerToPack(packIdentifier, fileName, targetPackIdentifier);
  },

  /** Exports the whole pack in [mode] and opens [target] (or the share sheet). */
  async sharePack(
    packIdentifier: string,
    mode: PackShareMode,
    withExtras: boolean,
    target: ShareTarget
  ): Promise<boolean> {
    return requireNative().sharePack(packIdentifier, mode, withExtras, target);
  },

  /** Received pack file (or the reason it was rejected); null if none. */
  async getIncomingPack(): Promise<IncomingPackInfo | { error: string } | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.getIncomingPack();
  },

  /** Imports the received pack as a new pack; returns its identifier. */
  async acceptIncomingPack(): Promise<string> {
    return requireNative().acceptIncomingPack();
  },

  async discardIncomingPack(): Promise<boolean> {
    if (!NativeWaSticker) return true;
    return NativeWaSticker.discardIncomingPack();
  },

  /** Installed direct targets (WhatsApp, Telegram); off Android none. */
  async getShareTargets(): Promise<ShareTarget[]> {
    if (!NativeWaSticker) return [];
    return NativeWaSticker.getShareTargets();
  },
};
