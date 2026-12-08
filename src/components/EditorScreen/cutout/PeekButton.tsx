/** "Vorher": square eye button, held down the canvas shows the picture before cutting out. */
import { Eye } from "../../../icons";
import { EditorButton } from "../../ui";

const ICON = 17;

/** Lies in the sheet, never on the picture. */
export function PeekButton({ onPeek }: { onPeek: (on: boolean) => void }) {
  return (
    <EditorButton
      square
      accessibilityLabel="Vorher, gedrückt halten"
      icon={(c) => <Eye size={ICON} color={c} weight="bold" />}
      onPressIn={() => onPeek(true)}
      onPressOut={() => onPeek(false)}
    />
  );
}
