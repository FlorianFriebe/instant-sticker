/**
 * State of the tablet editor: which layout fits the window, the control side and the folded side
 * panel (folds itself while a text is typed).
 */
import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useHandSide } from '../../../app/handSide';
import { editorFrameFor, toolsStartFolded } from './editorFrame';

interface WideEditorOptions {
  /** A text is being typed (keyboard up). */
  typing: boolean;
}

export function useWideEditor({ typing }: WideEditorOptions) {
  const { width, height } = useWindowDimensions();
  const frame = editorFrameFor(width, height);
  const [side, setSide] = useHandSide();
  const [folded, setFolded] = useState(false);
  return {
    frame,
    low: toolsStartFolded(frame, height),
    side,
    switchSide: () => setSide(side === 'right' ? 'left' : 'right'),
    panelOpen: !folded && !typing,
    togglePanel: () => setFolded((f) => !f),
  };
}
