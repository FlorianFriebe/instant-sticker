/** Solid "Erstellen" icon of the open tab: a square with a cut-out plus, whose plus is as thick as the other icons' lines. */
import Svg, { Path } from 'react-native-svg';

/** On the 256 grid; same square as Phosphor's line icon `PlusSquare`, the plus is 28 thick with round ends. */
const SHAPE =
  'M68 32H188a36 36 0 0 1 36 36V188a36 36 0 0 1-36 36H68a36 36 0 0 1-36-36V68a36 36 0 0 1 36-36z' +
  'M114 86v28H86a14 14 0 0 0 0 28h28v28a14 14 0 0 0 28 0v-28h28a14 14 0 0 0 0-28h-28V86a14 14 0 0 0-28 0z';

export function PlusSquareSolid({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256">
      <Path d={SHAPE} fill={color} fillRule="evenodd" />
    </Svg>
  );
}
