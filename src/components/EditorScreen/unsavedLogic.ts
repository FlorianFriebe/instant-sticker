/** What counts as a change to the sticker: everything that ends up in it, not which tab is open. */
import type { EditorDraftSettings, EditorSoundDraft, LoadedMedia } from '../../types';

/** Same text = same sticker, so nothing would be lost by leaving. */
export function contentKey(settings: EditorDraftSettings, sound: EditorSoundDraft | undefined): string {
  const { picture, aspectLock, style, frameCutout, frameBackground, frameOutlinePx, frameOutlineColor, cutout } = settings;
  return JSON.stringify([
    picture, aspectLock, style, frameCutout, frameBackground, frameOutlinePx, frameOutlineColor, cutout,
    sound && sound.source !== 'off' ? sound : null,
  ]);
}

/** A camera photo, a copied or shared picture: it lies nowhere but in the app until the sticker is saved. */
export function existsOnlyHere(media: LoadedMedia): boolean {
  return media.uri.startsWith('file:') && media.textOnly !== true;
}
