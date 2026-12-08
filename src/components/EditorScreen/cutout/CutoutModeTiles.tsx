/** "Freistellen → Modus": Auto and Stift, each switched on and off on its own. */
import { Eye, PencilSimple, Sparkle } from '../../../icons';
import { EditorButton, ToolRow } from '../../ui';
import type { CutoutMethod } from './useCutout';

export type CutoutToolKey = 'auto' | 'pen';

interface CutoutModeTilesProps {
  method: CutoutMethod | null;
  /** Tool being prepared (ML or empty cut-out loading). */
  pending: CutoutToolKey | null;
  onToggle: (tool: CutoutToolKey) => void;
  /** Held down: the canvas shows the original ("Vorher"); null hides the button. */
  onPeek: ((on: boolean) => void) | null;
}

const ICON = 15;

const TOOLS: { key: CutoutToolKey; title: string; sub: string; Glyph: typeof Sparkle }[] = [
  { key: 'auto', title: 'Auto', sub: 'Motiv erkennen', Glyph: Sparkle },
  { key: 'pen', title: 'Stift', sub: 'selbst malen', Glyph: PencilSimple },
];

const isOn = (method: CutoutMethod | null, key: CutoutToolKey) =>
  key === 'auto' ? method === 'auto' || method === 'adjust' : method === 'adjust' || method === 'manual';

/**
 * Two big buttons, each switched on and off on its own: "Auto" finds the subject,
 * "Stift" paints it in or out. Both on = start from Auto and correct with the pen.
 */
export function CutoutModeTiles({ method, pending, onToggle, onPeek }: CutoutModeTilesProps) {
  return (
    <ToolRow label="Modus">
      {TOOLS.map(({ key, title, sub, Glyph }) => (
        <EditorButton
          key={key}
          label={title}
          role="switch"
          selected={isOn(method, key)}
          disabled={key === pending}
          accessibilityLabel={`${title}, ${sub}`}
          icon={(c) => <Glyph size={ICON} color={c} weight={key === 'auto' ? 'fill' : 'bold'} />}
          onPress={() => onToggle(key)}
        />
      ))}
      {onPeek ? <PeekButton onPeek={onPeek} /> : null}
    </ToolRow>
  );
}

/** Square eye button: hold to see the picture before cutting out (lies in the sheet, never on the picture). */
export function PeekButton({ onPeek }: { onPeek: (on: boolean) => void }) {
  return (
    <EditorButton
      square
      accessibilityLabel="Vorher, gedrückt halten"
      icon={(c) => <Eye size={ICON + 2} color={c} weight="bold" />}
      onPressIn={() => onPeek(true)}
      onPressOut={() => onPeek(false)}
    />
  );
}
