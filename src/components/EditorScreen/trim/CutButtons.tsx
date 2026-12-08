/** "Anfang | Ende" buttons at the stopped playhead: cut the clip right there (like Samsung Studio). */
import { StyleSheet, View } from 'react-native';
import { ArrowLineLeft, ArrowLineRight } from '../../../icons';
import { EditorButton } from '../../ui';
import { Control } from '../../../theme';
import type { Edge } from './trimMath';
import { cutBoxLeft } from './trimMath';

/** Width of one cut button; two of them plus the gap sit on the strip. */
const CUT_W = 92;
const BOX_W = CUT_W * 2 + Control.gap;
const ICON = 15;

interface CutButtonsProps {
  /** Playhead on the strip. */
  x: number;
  width: number;
  /** Height of the strip the buttons sit on. */
  stripHeight: number;
  onCut: (edge: Edge) => void;
}

/** Two buttons centred on the playhead line, inside the strip. */
export function CutButtons({ x, width, stripHeight, onCut }: CutButtonsProps) {
  const left = cutBoxLeft(x, BOX_W, width);
  return (
    <View pointerEvents="box-none" style={[styles.box, { left, top: (stripHeight - Control.height) / 2 }]}>
      <EditorButton
        grow={false}
        style={styles.button}
        label="Anfang"
        accessibilityLabel="Anfang hierhin"
        icon={(c) => <ArrowLineLeft size={ICON} color={c} weight="bold" />}
        onPress={() => onCut('start')}
      />
      <EditorButton
        grow={false}
        style={styles.button}
        label="Ende"
        accessibilityLabel="Ende hierhin"
        icon={(c) => <ArrowLineRight size={ICON} color={c} weight="bold" />}
        onPress={() => onCut('end')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', width: BOX_W, flexDirection: 'row', gap: Control.gap },
  button: { width: CUT_W },
});
