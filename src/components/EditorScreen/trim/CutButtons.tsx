/**
 * "Anfang" and "Ende" at the stopped playhead: two small round icon buttons floating above the
 * strip (below it when there is no room above), so the frames stay visible. Like Samsung Studio.
 */
import { StyleSheet, View } from 'react-native';
import { ArrowLineLeft, ArrowLineRight } from '../../../icons';
import { EditorButton } from '../../ui';
import { Control, Elevation, Radii, Space } from '../../../theme';
import { useTheme } from '../../../ThemeContext';
import type { Edge } from './trimMath';
import { cutBoxLeft } from './trimMath';

const SIZE = Control.height;
const BOX_W = SIZE * 2 + Control.gap;
const ICON = 16;

interface CutButtonsProps {
  /** Playhead on the strip. */
  x: number;
  width: number;
  /** Height of the strip the buttons float over or under. */
  stripHeight: number;
  /** No room above the strip: the buttons go below it. */
  below: boolean;
  onCut: (edge: Edge) => void;
}

/** Two round buttons centred on the playhead line, above (or below) the strip. */
export function CutButtons({ x, width, stripHeight, below, onCut }: CutButtonsProps) {
  const { colors } = useTheme();
  const left = cutBoxLeft(x, BOX_W, width);
  const top = below ? stripHeight + Space.xs : -(SIZE + Space.xs);
  const round = [styles.button, { backgroundColor: colors.sheet, boxShadow: Elevation.floating }];
  return (
    <View pointerEvents="box-none" style={[styles.box, { left, top }]}>
      <EditorButton
        square
        grow={false}
        style={round}
        accessibilityLabel="Anfang hierhin"
        icon={(c) => <ArrowLineLeft size={ICON} color={c} weight="bold" />}
        onPress={() => onCut('start')}
      />
      <EditorButton
        square
        grow={false}
        style={round}
        accessibilityLabel="Ende hierhin"
        icon={(c) => <ArrowLineRight size={ICON} color={c} weight="bold" />}
        onPress={() => onCut('end')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', width: BOX_W, flexDirection: 'row', gap: Control.gap, zIndex: 3 },
  button: { width: SIZE, height: SIZE, borderRadius: Radii.pill },
});
