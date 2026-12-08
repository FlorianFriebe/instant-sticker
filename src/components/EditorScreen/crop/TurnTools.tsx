import type React from 'react';
import { ArrowClockwise, FlipHorizontal } from '../../../icons';
import { EditorButton, ToolRow } from '../../ui';

interface TurnToolsProps {
  /** While the turned copy is made; both buttons wait. */
  busy: boolean;
  onTurn: () => void;
  onMirror: () => void;
}

const ICON = 15;

/** "Drehen" in "Zuschnitt": turn the photo 90° clockwise or mirror it left/right. */
export function TurnTools({ busy, onTurn, onMirror }: TurnToolsProps): React.JSX.Element {
  return (
    <ToolRow label="Drehen">
      <EditorButton
        label="90° drehen"
        icon={(c) => <ArrowClockwise size={ICON} color={c} weight="bold" />}
        onPress={onTurn}
        disabled={busy}
      />
      <EditorButton
        label="Spiegeln"
        icon={(c) => <FlipHorizontal size={ICON} color={c} weight="bold" />}
        onPress={onMirror}
        disabled={busy}
      />
    </ToolRow>
  );
}
