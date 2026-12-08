/**
 * State of the tablet editor: which layout fits the window, the control side, the folded side
 * panel (folds itself while a text is typed) and the floating chat preview.
 */
import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useHandSide } from '../../../app/handSide';
import type { LoadedMedia, StickerStyleConfig } from '../../../types';
import { editorFrameFor, LOW_WINDOW } from './editorFrame';
import { useChatPreview } from './useChatPreview';

interface WideEditorOptions {
  media: LoadedMedia;
  config: StickerStyleConfig;
  animated: boolean;
  /** A text is being typed (keyboard up). */
  typing: boolean;
  /** The export preview is open: no chat preview renders meanwhile. */
  exporting: boolean;
  /** Tab with many settings: the preview is a line there (side panel). */
  fullTab: boolean;
}

export function useWideEditor({ media, config, animated, typing, exporting, fullTab }: WideEditorOptions) {
  const { width, height } = useWindowDimensions();
  const frame = editorFrameFor(width, height);
  const [side, setSide] = useHandSide();
  const [folded, setFolded] = useState(false);
  const [popup, setPopup] = useState(false);
  const panelOpen = !folded && !typing;
  const previewShown = frame === 'side' ? popup || (panelOpen && !fullTab) : frame === 'tall' && popup;
  const preview = useChatPreview(media, config, animated, previewShown && !exporting);
  return {
    frame,
    low: height < LOW_WINDOW,
    side,
    switchSide: () => setSide(side === 'right' ? 'left' : 'right'),
    panelOpen,
    togglePanel: () => setFolded((f) => !f),
    popup,
    openPopup: () => setPopup(true),
    closePopup: () => setPopup(false),
    preview,
  };
}
