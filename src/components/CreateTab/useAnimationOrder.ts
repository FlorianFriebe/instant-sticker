/** State of the "Animation erstellen" order sheet: open/close, reorder and remove on the selection, confirm. */
import { useState } from 'react';
import type { GalleryMediaItem } from '../../types';
import { removeById } from './animationOrder';
import { canMakeSlideshow } from './gallerySelection';

interface AnimationOrderInput {
  /** Picked items in selection order. */
  items: GalleryMediaItem[];
  /** Replaces the selection (ids in the new order). */
  setOrder: (ids: string[]) => void;
  /** Builds the animation from these URIs; true = the editor opened. */
  make: (uris: string[]) => Promise<boolean>;
  busy: boolean;
  /** Ends the selection after a successful build. */
  onDone: () => void;
}

export function useAnimationOrder({ items, setOrder, make, busy, onDone }: AnimationOrderInput) {
  const [requested, setRequested] = useState(false);
  // The sheet only exists for a selection that can become an animation (e.g. × took one away: it stays, with a hint).
  const open = requested && items.length > 0 && items.every((it) => it.kind === 'static');
  const ids = items.map((it) => it.id);
  return {
    open,
    show: () => {
      if (!busy && canMakeSlideshow(items.map((it) => it.kind))) setRequested(true);
    },
    close: () => setRequested(false),
    changeOrder: setOrder,
    remove: (id: string) => setOrder(removeById(ids, id)),
    /** Exactly the shown URI order goes to the slideshow builder. The sheet closes first, so errors show above the gallery. */
    confirm: async () => {
      if (busy || !canMakeSlideshow(items.map((it) => it.kind))) return;
      setRequested(false);
      if (await make(items.map((it) => it.uri))) onDone();
    },
  };
}
