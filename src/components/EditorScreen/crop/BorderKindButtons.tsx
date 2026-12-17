/** Outline kind and spacing choices shared by the crop editor and saved style controls. */
import Svg, { Path } from 'react-native-svg';
import type { BorderKind } from '../../../types';
import { EditorButton } from '../../ui';

export const BORDER_KINDS: { value: BorderKind; label: string }[] = [
  { value: 'smooth', label: 'Glatt' }, { value: 'dash', label: 'Strich' },
  { value: 'dot', label: 'Punkte' }, { value: 'scribble', label: 'Kritzel' },
];

/** `value` null = outline off, no kind looks chosen; tapping the chosen kind again is handled by the caller (`tapBorderKind`). */
export function BorderKindButtons({ value, onChange }: { value: BorderKind | null; onChange: (value: BorderKind) => void }) {
  return BORDER_KINDS.map((kind) => (
    <EditorButton key={kind.value} label={kind.label} selected={value === kind.value} onPress={() => onChange(kind.value)}
      icon={(color) => <Svg width={12} height={14} viewBox="0 0 12 14">
        <Path d={kind.value === 'scribble' ? 'M1 11L4 3L6 10L8 4L11 10M1 9L3 5L7 12L10 3' : 'M1 7H11'}
          stroke={color} fill="none" strokeWidth={2} strokeLinecap="round"
          strokeDasharray={kind.value === 'dash' ? '3 3' : kind.value === 'dot' ? '0.1 3' : undefined} />
      </Svg>} />
  ));
}
