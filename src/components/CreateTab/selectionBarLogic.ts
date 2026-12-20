/** Pure texts and modes of the gallery selection bar, plus the typed contract between CreateTab and the bottom nav. */
import type { MediaKind } from '../../types';
import { canMakeSlideshow, SLIDESHOW_MAX, SLIDESHOW_MIN } from './gallerySelection';

/** What the orange main button does. "edit" and "single" share one path (first medium in the editor, rest in the inbox). */
export type SelectionPrimary = 'edit' | 'animation' | 'single';

/** What the quiet "⋯" button offers: the single-sticker path, or why an animation is not possible. */
export type SelectionMore = 'single' | 'hint' | null;

export interface SelectionBarModel {
  count: number;
  /** Short count: "1 Foto", "1 Video", "1 GIF", "5 Fotos", "3 Medien". */
  label: string;
  primary: SelectionPrimary;
  primaryLabel: string;
  primaryA11yLabel: string;
  more: SelectionMore;
  /** Reason shown behind "⋯" when `more` is "hint". */
  hint: string;
}

/** Actions the bar triggers; the object stays the same for the whole life of the gallery. */
export interface SelectionBarHandlers {
  onCancel: () => void;
  /** First medium in the editor, the rest into the inbox ("Bearbeiten" / "Einzelsticker"). */
  onSingle: () => void;
  onAnimation: () => void;
}

/** The one state CreateTab reports upward; null = no selection, the nav shows its tabs. */
export interface SelectionBarState {
  model: SelectionBarModel;
  /** The animation is being built: main button is busy and does nothing. */
  busy: boolean;
  handlers: SelectionBarHandlers;
}

const SINGLE_LABEL: Record<MediaKind, string> = { static: '1 Foto', video: '1 Video', gif: '1 GIF' };

/** "1 Foto" / "1 Video" / "1 GIF"; several: "n Fotos" when all are photos, else "n Medien". */
export function selectionLabel(kinds: MediaKind[]): string {
  const [first] = kinds;
  if (first === undefined) return '';
  if (kinds.length === 1) return SINGLE_LABEL[first];
  return kinds.every((k) => k === 'static') ? `${kinds.length} Fotos` : `${kinds.length} Medien`;
}

/** Why an animation is not possible for this pick (shown behind "⋯"). */
function animationHint(kinds: MediaKind[]): string {
  const rule = `Animation: ${SLIDESHOW_MIN}–${SLIDESHOW_MAX} Fotos auswählen.`;
  if (kinds.some((k) => k !== 'static')) return `${rule} Videos und GIFs werden einzeln zu Stickern.`;
  return `${rule} Du hast ${kinds.length} gewählt.`;
}

/** Everything the bar shows for the picked kinds (in tap order). */
export function selectionBarModel(kinds: MediaKind[]): SelectionBarModel {
  const count = kinds.length;
  const label = selectionLabel(kinds);
  if (canMakeSlideshow(kinds)) {
    return {
      count,
      label,
      primary: 'animation',
      primaryLabel: 'Animation',
      primaryA11yLabel: `Animation aus ${count} Fotos erstellen`,
      more: 'single',
      hint: '',
    };
  }
  if (count === 1) {
    return { count, label, primary: 'edit', primaryLabel: 'Bearbeiten', primaryA11yLabel: 'Bearbeiten', more: null, hint: '' };
  }
  return {
    count,
    label,
    primary: 'single',
    primaryLabel: 'Einzelsticker',
    primaryA11yLabel: `Einzelsticker aus ${count} Medien erstellen`,
    more: 'hint',
    hint: animationHint(kinds),
  };
}
