/** Photo rotation, manual/automatic alignment and the treatment of empty corners. */
import type React from 'react';
import Svg, { Line } from 'react-native-svg';
import { useTheme } from '../../../ThemeContext';
import { ArrowClockwise, ArrowCounterClockwise, FlipHorizontal, FlipVertical, Sparkle } from '../../../icons';
import type { TiltCorners } from '../../../types';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { ANGLE_RULER } from '../editorOptions';
import type { useHorizon } from './useHorizon';

export interface TiltControl {
  angle: number;
  onChange: (deg: number) => void;
  onChangeEnd: (deg: number) => void;
}

interface TurnToolsProps {
  busy: boolean;
  onTurn: () => void;
  onTurnLeft: () => void;
  onMirror: () => void;
  onFlip: () => void;
  tilt: TiltControl;
  horizon: ReturnType<typeof useHorizon>;
  corners: TiltCorners;
  onCorners: (value: TiltCorners) => void;
}

const ICON = 18;
const formatAngle = (deg: number) => `${deg > 0 ? '+' : deg < 0 ? '−' : ''}${Math.abs(deg).toString().replace('.', ',')}°`;
const CORNERS: { value: TiltCorners; label: string }[] = [
  { value: 'zoom', label: 'Zoomen' }, { value: 'fill', label: 'Füllen' }, { value: 'empty', label: 'Leer' },
];

export function TurnTools({ busy, onTurn, onTurnLeft, onMirror, onFlip, tilt, horizon, corners, onCorners }: TurnToolsProps): React.JSX.Element {
  const { colors } = useTheme();
  const blocked = busy || horizon.detecting;
  return (
    <ToolRows>
      <ToolRow label="Drehen">
        <EditorButton accessibilityLabel="90 Grad links drehen" icon={(c) => <ArrowCounterClockwise size={ICON} color={c} weight="bold" />} onPress={onTurnLeft} disabled={blocked} />
        <EditorButton accessibilityLabel="90 Grad rechts drehen" icon={(c) => <ArrowClockwise size={ICON} color={c} weight="bold" />} onPress={onTurn} disabled={blocked} />
        <EditorButton accessibilityLabel="Spiegeln" icon={(c) => <FlipHorizontal size={ICON} color={c} weight="bold" />} onPress={onMirror} disabled={blocked} />
        <EditorButton accessibilityLabel="Kippen" icon={(c) => <FlipVertical size={ICON} color={c} weight="bold" />} onPress={onFlip} disabled={blocked} />
      </ToolRow>
      <ToolRow label="Winkel">
        <ScrubRuler compact value={tilt.angle} min={ANGLE_RULER.min} max={ANGLE_RULER.max} step={ANGLE_RULER.step}
          stops={ANGLE_RULER.stops} resetValue={ANGLE_RULER.reset} onChange={(v) => { if (!horizon.detecting) tilt.onChange(v); }}
          onChangeEnd={(v) => { if (!horizon.detecting) { horizon.reset(); tilt.onChangeEnd(v); } }} format={formatAngle} accessibilityLabel="Winkel" />
      </ToolRow>
      <ToolRow label="Horizont">
        <EditorButton label="Linie" selected={horizon.active} onPress={horizon.toggle} disabled={blocked} />
        <EditorButton icon={(c) => <Svg width={28} height={ICON} viewBox="0 0 28 18">
          <Line x1={2} y1={9} x2={13} y2={9} stroke={horizon.axis === 'horizontal' ? c : colors.textSecondary} strokeWidth={horizon.axis === 'horizontal' ? 3 : 1.5} strokeLinecap="round" />
          <Line x1={22} y1={3} x2={22} y2={15} stroke={horizon.axis === 'vertical' ? c : colors.textSecondary} strokeWidth={horizon.axis === 'vertical' ? 3 : 1.5} strokeLinecap="round" />
        </Svg>} accessibilityLabel={horizon.axis === 'horizontal' ? 'Waagrecht' : 'Senkrecht'} onPress={horizon.toggleAxis} disabled={blocked} />
        <EditorButton label="Auto" icon={(c) => <Sparkle size={ICON} color={c} />} onPress={() => void horizon.auto()} disabled={blocked} />
      </ToolRow>
      <ToolRow label="Ecken">
        {CORNERS.map((corner) => <EditorButton key={corner.value} label={corner.label} selected={corners === corner.value} onPress={() => onCorners(corner.value)} disabled={blocked} />)}
      </ToolRow>
    </ToolRows>
  );
}
