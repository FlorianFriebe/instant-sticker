/** Columns of the button rows under the timeline: three equal ones, whatever stands in them. */
import { StyleSheet, type ViewStyle } from 'react-native';
import { Control } from '../../../theme';

const one: ViewStyle = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, paddingHorizontal: Control.gap };

export const cells = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Control.gap },
  one,
  /** Two columns: both paddings and the gap between them wider. */
  two: { ...one, flexGrow: 2, flexBasis: Control.gap },
});
