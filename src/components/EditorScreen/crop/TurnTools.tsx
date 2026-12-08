import type React from 'react';
import { ArrowClockwise, FlipHorizontal } from '../../../icons';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { ANGLE_RULER } from '../editorOptions';

/** The "Winkel" ruler's value and callbacks (see `useTilt`). */
export interface TiltControl {
  angle: number;
  onChange: (deg: number) => void;
  onChangeEnd: (deg: number) => void;
}

interface TurnToolsProps {
  /** While the turned copy is made; both buttons wait. */
  busy: boolean;
  onTurn: () => void;
  onMirror: () => void;
  tilt: TiltControl;
}

const ICON = 15;

const formatAngle = (deg: number) => `${deg > 0 ? '+' : deg < 0 ? '−' : ''}${Math.abs(deg)}°`;

/**
 * "Drehen" in "Zuschnitt": turn the photo 90° clockwise or mirror it left/right, and
 * tilt it degree by degree with the "Winkel" ruler (zoomed in so no corners are empty).
 */
export function TurnTools({ busy, onTurn, onMirror, tilt }: TurnToolsProps): React.JSX.Element {
  return (
    <ToolRows>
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
      <ToolRow label="Winkel">
        <ScrubRuler
          compact
          value={tilt.angle}
          min={ANGLE_RULER.min}
          max={ANGLE_RULER.max}
          step={ANGLE_RULER.step}
          stops={ANGLE_RULER.stops}
          resetValue={ANGLE_RULER.reset}
          onChange={tilt.onChange}
          onChangeEnd={tilt.onChangeEnd}
          format={formatAngle}
          accessibilityLabel="Winkel"
        />
      </ToolRow>
    </ToolRows>
  );
}
